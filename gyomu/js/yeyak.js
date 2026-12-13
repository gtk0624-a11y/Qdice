/* 특별실·기자재 예약(../yeyak/) 연결 — 그 앱에서 이름을 정하면 내 예약이 캘린더에 「예약」으로 저절로 보입니다.
   - 예약 앱이 같은 사이트 주소의 브라우저 저장소에 'yeyak.link'(학교 코드·내 열쇠)와 'yeyak.cache'(내 예약 목록)를 남깁니다.
   - 여기서는 그 값을 S.profile.yeyak 에 옮겨 두어(기기 연동을 켰다면 다른 기기 수첩에도 따라감) 서버에서 내 예약만 다시 받아 옵니다.
   - 예약은 S 에 저장하지 않고 화면에만 덧붙입니다(지우거나 고치는 것은 예약 앱에서). */
(function () {
  const LK = 'yeyak.link', CK = 'yeyak.cache';
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  let list = [];
  function link() {
    const l = rd(LK), p = (typeof S !== 'undefined' && S.profile) ? S.profile : null;
    if (l && l.off) { if (p && p.yeyak) { delete p.yeyak; try { save(true); } catch (e) { } } return null; }
    if (l && l.code && l.key) { if (p && (!p.yeyak || p.yeyak.code !== l.code || p.yeyak.key !== l.key)) { p.yeyak = { db: l.db, code: l.code, key: l.key, name: l.name, school: l.school }; try { save(true); } catch (e) { } } return l; }
    return p && p.yeyak && p.yeyak.code ? p.yeyak : null;
  }
  function fromCache() { const l = link(), c = rd(CK); list = l && c && c.code === l.code && c.key === l.key && Array.isArray(c.list) ? c.list : list; }
  async function refresh() {
    const l = link(); if (!l || !/^https:\/\//.test(l.db || '')) { list = []; return; }
    try {
      const r = await fetch(`${l.db.replace(/\/+$/, '')}/rooms/yeyak_${encodeURIComponent(l.code)}/m/${encodeURIComponent(l.key)}.json`, { cache: 'no-store' });
      if (!r.ok) return; const v = await r.json(), nl = v ? Object.values(v) : [];
      const changed = JSON.stringify(nl) !== JSON.stringify(list); list = nl;
      try { localStorage.setItem(CK, JSON.stringify({ code: l.code, key: l.key, at: Date.now(), list: nl })); } catch (e) { }
      if (changed && TF.render && !document.querySelector('dialog[open],.modal.open,#dlg:not(.hide)') && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '')) TF.render();
    } catch (e) { /* 인터넷이 없으면 저장해 둔 목록으로 보여 줌 */ }
  }
  function events() {
    const G = {}; list.forEach(m => { if (!m || !m.d) return; const k = m.d + '|' + (m.rid || m.rn); (G[k] = G[k] || []).push(m); });
    return Object.values(G).map(g => {
      g.sort((a, b) => (a.p || 0) - (b.p || 0)); const ns = g.map(x => x.pn || '');
      const pj = ns.every(n => /^\d+교시$/.test(n)) ? ns.map(n => n.replace('교시', '')).join('·') + '교시' : ns.join(', ');
      return { date: g[0].d, t: `[예약] ${g[0].rn} ${pj}${g[0].what ? ' · ' + g[0].what : ''}`, kind: '예약', done: false };
    });
  }
  if (typeof CAL_KINDS !== 'undefined' && !CAL_KINDS['예약']) CAL_KINDS['예약'] = '#d9ebe4';
  if (typeof allEvents === 'function') { const _ae = allEvents; allEvents = function () { const e = _ae.apply(this, arguments); try { return e.concat(events()); } catch (x) { return e; } }; }
  fromCache();
  setTimeout(refresh, 1500); setInterval(refresh, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { fromCache(); refresh(); } });
  addEventListener('storage', e => { if (e.key === CK || e.key === LK) { fromCache(); TF.render && TF.render(); } });
  window.tfYeyak = { refresh, events, link };
})();
