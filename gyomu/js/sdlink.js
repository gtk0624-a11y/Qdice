/* v247 상담주간 예약 연결: 「도디쌤의 상담주간 예약」(../sangdam/)에서 받은 예약을 캘린더에 "내 상담 예약"으로 저절로 넣습니다.
   - 같은 주소(github.io)에서 상담 예약 앱을 쓰면 그 앱의 담임 열쇠(localStorage 'sd.rooms')를 읽어 S.sdLinks 에 옮겨 둡니다 → 비밀번호 연동으로 폰·태블릿도 따라옴.
   - 서버의 예약 내용(번호·방식·하고 싶은 말)은 담임 열쇠로만 풀립니다. 학생 이름은 상담 앱의 명렬표(이 기기)에서 가져옵니다.
   - 일정 id = sd_<방>_<칸> 이라 기기끼리 겹치지 않습니다. 예약이 옮겨지거나 취소되면 같이 바뀌고, 사용자가 지운 일정은 예약이 바뀌기 전까지 다시 넣지 않습니다(S.sdSeen). */
(function () {
  if (window.TF_DEMO) return;
  const SD_DB = () => (localStorage.getItem('sd.db') || (typeof CLOUD_URL !== 'undefined' ? CLOUD_URL : 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app')).replace(/\/+$/, '');
  const EC = { name: 'ECDH', namedCurve: 'P-256' }, dec = new TextDecoder();
  const ub = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  const pub = p => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, ext: true }, EC, true, []);
  async function open(priv, s) { const k = await crypto.subtle.deriveKey({ name: 'ECDH', public: await pub(s) }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(s.iv) }, k, ub(s.d)))); }
  const lsj = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const pad = n => String(n).padStart(2, '0');
  let busy = false, last = 0;
  function adopt() { /* 상담 앱에서 만든 방을 S 로 옮김 */
    const loc = lsj('sd.rooms', []); if (!Array.isArray(loc) || !loc.length) return false;
    S.sdLinks = Array.isArray(S.sdLinks) ? S.sdLinks : []; let ch = false;
    loc.forEach(x => {
      if (!x || !x.id || !x.k || !x.k.d) return;
      const ro = lsj('sd.roster.' + x.id, null);
      let me = S.sdLinks.find(y => y.r === x.id);
      if (!me) { me = { id: 'sdl_' + x.id, r: x.id, k: x.k, title: x.title || '', on: x.tf !== false }; S.sdLinks.push(me); ch = true; }
      if (me.on !== (x.tf !== false)) { me.on = x.tf !== false; ch = true; }
      if (x.title && me.title !== x.title) { me.title = x.title; ch = true; }
      if (ro && JSON.stringify(ro) !== JSON.stringify(me.ro || {})) { me.ro = ro; ch = true; }
    });
    return ch;
  }
  async function pull(link) {
    const r = await fetch(`${SD_DB()}/rooms/sdc_${link.r}.json`, { cache: 'no-store' }); if (!r.ok) throw new Error('net');
    const d = await r.json(); if (!d || !d.cfg) return { gone: true, items: [] };
    const priv = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: link.k.x, y: link.k.y, d: link.k.d, ext: true }, EC, false, ['deriveKey']);
    const c = d.cfg, bk = d.bk || {}, sec = d.sec || {}, ro = link.ro || {}, items = [];
    for (const sid of Object.keys(bk)) {
      let v = {}; if (sec[sid]) { try { v = await open(priv, sec[sid]); } catch (e) { v = {}; } }
      const date = `${sid.slice(0, 4)}-${sid.slice(4, 6)}-${sid.slice(6, 8)}`, t = `${sid.slice(8, 10)}:${sid.slice(10, 12)}`;
      const em = (+sid.slice(8, 10)) * 60 + (+sid.slice(10, 12)) + (+c.len || 20), end = `${pad(Math.floor(em / 60))}:${pad(em % 60)}`;
      const m = bk[sid].m || v.m || '', who = v.n ? `${v.n}번${ro[v.n] ? ' ' + ro[v.n] : ''}` : '';
      const memo = [`${t}~${end} ${m} 상담${m === '대면' && c.place ? ' · ' + c.place : ''}`, v.rel ? '상담하시는 분: ' + v.rel : '', (v.tp || []).length ? '주제: ' + v.tp.join(', ') : '', v.memo ? '하고 싶은 말: ' + v.memo : '', `(${c.title} 상담주간 예약에서 자동으로 들어온 일정)`].filter(Boolean).join('\n');
      items.push({ id: `sd_${link.r}_${sid}`, title: `${t} [상담] ${who}${m ? ' · ' + m : ''}`.replace(/\s+/g, ' ').trim(), date, end: '', cat: 'event', tag: '상담', src: 'sangdam', memo, done: false });
    }
    return { items };
  }
  async function run(force) {
    if (busy || typeof S === 'undefined') return; if (!force && Date.now() - last < 60000) return; busy = true; last = Date.now();
    try {
      let ch = adopt(); const links = (S.sdLinks || []).filter(x => x && x.r && x.k);
      if (!links.length) { if (ch) save(true); return; }
      S.sdSeen = S.sdSeen && typeof S.sdSeen === 'object' ? S.sdSeen : {};
      let added = 0;
      for (const L of links) {
        const pre = `sd_${L.r}_`;
        if (L.on === false) { const n0 = S.items.length; S.items = S.items.filter(i => !String(i.id).startsWith(pre)); if (S.items.length !== n0) ch = true; continue; }
        let res; try { res = await pull(L); } catch (e) { continue; }
        const want = new Map(res.items.map(i => [i.id, i]));
        /* 사라진 예약 → 일정도 뺌 */
        const n0 = S.items.length; S.items = S.items.filter(i => !String(i.id).startsWith(pre) || want.has(i.id)); if (S.items.length !== n0) ch = true;
        Object.keys(S.sdSeen).forEach(k => { if (k.startsWith(pre) && !want.has(k)) { delete S.sdSeen[k]; ch = true; } });
        for (const [id, it] of want) {
          const sig = it.title + '|' + it.memo, cur = S.items.find(i => i.id === id);
          if (cur) { if (cur.title !== it.title || cur.memo !== it.memo || cur.date !== it.date) { Object.assign(cur, { title: it.title, memo: it.memo, date: it.date, tag: '상담', src: 'sangdam' }); ch = true; } if (S.sdSeen[id] !== sig) { S.sdSeen[id] = sig; ch = true; } }
          else if (S.sdSeen[id] !== sig) { S.items.push(it); S.sdSeen[id] = sig; added++; ch = true; } /* 같은 내용인데 없으면 사용자가 지운 것 → 다시 넣지 않음 */
        }
      }
      if (ch) { save(true); if (TF.render && !document.querySelector('dialog[open]') && !(document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))) TF.render(); }
      if (added) toast(`🗓 상담 예약 ${added}건을 캘린더에 넣었습니다`);
    } catch (e) { } finally { busy = false; }
  }
  window.tfSdSync = run;
  setTimeout(() => run(true), 2500);
  setInterval(() => { if (!document.hidden) run(); }, 90000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('sd.')) run(true); });
})();
