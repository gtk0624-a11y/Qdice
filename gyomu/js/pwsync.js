/* 비밀번호 연동(v85): 구글 로그인 없이 「같은 비밀번호」를 넣은 기기끼리 폰·태블릿·PC가 같은 내용을 씁니다.
   내용은 이 기기에서 비밀번호로 암호화(AES-GCM)한 뒤 올라가므로 저장소에서는 읽을 수 없습니다. 비밀번호는 저장하지 않고 암호 열쇠 조각만 이 기기에 둡니다.
   저장소 주소(Firebase 실시간 DB)는 코드에 넣지 않고 localStorage 'tf.db'에 둡니다(링크 ?sync=이름 으로 한 번 넣음). 대상: 일정·예산·수업·업무 등 S 전체와 꿈송이 대화 기록·비서 열쇠(잠금 노트·올린 문서 원본 제외). */
(function () {
  const K_DB = 'tf.db', K_KEY = 'tf.pwk', K_MK = 'tf.pwm', enc = new TextEncoder(), dec = new TextDecoder();
  window.TF_PW_ON = () => on();
  const st = { msg: '', busy: false }; let timer = 0, applying = false;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const mk = () => get(K_MK, { base: 0, rseen: 0, h: null }), setMk = m => localStorage.setItem(K_MK, JSON.stringify(m));
  const dbUrl = () => (localStorage.getItem(K_DB) || '').replace(/\/+$/, ''), key = () => get(K_KEY, null), on = () => !!(dbUrl() && key());
  const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), hex = u => [...new Uint8Array(u)].map(x => x.toString(16).padStart(2, '0')).join('');
  /* v253: 「📅 구글 캘린더로 함께 저장」 연결 정보(S.gcal)가 기기 연동 때 사라지던 문제.
     연동은 서버(다른 기기) 내용을 기준으로 삼기 때문에, 연결을 켠 기기(컴)와 아직 그 내용을 못 받은 기기(태블릿)가
     엇갈리면 S.gcal 이 빠진 내용이 올라가고 그 뒤로는 어느 기기에서도 「아직 연결하지 않았습니다」가 되었습니다.
     이제 ① 마지막으로 알던 연결 정보를 이 기기에 따로 남겨 두고(localStorage tf.gcalBak)
          ② 연동으로 받은 내용에 연결 정보가 없으면 이 기기에 있던 것을 채워 넣고
          ③ 연결을 끊은 시각(S.gcalOffAt)이 켠 시각(S.gcalAt)보다 나중이면 되살리지 않습니다(끈 상태가 다른 기기에도 퍼짐). */
  const K_GBAK = 'tf.gcalBak';
  const gcOk = g => !!(g && typeof g === 'object' && g.url && g.token);
  const gcAt = v => +v || 0;
  const gcBak = () => { try { const g = JSON.parse(localStorage.getItem(K_GBAK) || 'null'); return gcOk(g) ? g : null; } catch (e) { return null; } };
  const gcKeep = g => { if (!gcOk(g)) return; try { localStorage.setItem(K_GBAK, JSON.stringify(g)); } catch (e) { } };
  const gcLocal = () => gcOk(S.gcal) ? S.gcal : gcBak();
  function gcHeal(o) { /* o = 연동으로 받은(또는 올릴) 내용. 연결 정보를 채우거나, 끈 상태를 지킵니다 */
    if (!o || typeof o !== 'object') return;
    const off = Math.max(gcAt(o.gcalOffAt), gcAt(S.gcalOffAt)), onat = Math.max(gcAt(o.gcalAt), gcAt(S.gcalAt));
    if (off > onat) { if (gcOk(o.gcal)) delete o.gcal; if (!gcAt(o.gcalOffAt)) o.gcalOffAt = off; if (gcOk(S.gcal)) delete S.gcal; if (!gcAt(S.gcalOffAt)) S.gcalOffAt = off; return; }
    if (gcOk(o.gcal)) { gcKeep(o.gcal); if (!gcAt(o.gcalAt)) o.gcalAt = onat || Date.now(); if (!gcAt(S.gcalAt)) S.gcalAt = o.gcalAt; return; }
    const loc = gcLocal(); if (!loc) return;
    o.gcal = JSON.parse(JSON.stringify(loc)); o.gcalAt = onat || Date.now(); S.gcalAt = o.gcalAt;
  }
  async function derive(pw) { const m = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('travail-fatal-sync-v1'), iterations: 200000, hash: 'SHA-256' }, m, 384)); return { id: hex(bits.slice(0, 16)), k: b64(bits.slice(16, 48)) }; }
  const aes = (k = key()) => crypto.subtle.importKey('raw', unb64(k.k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const url = (k = key()) => `${dbUrl()}/rooms/tfsync_${k.id}.json`;
  const hsh = () => { const t = payload().replace(/"updatedAt":\d+/, ''); let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0; return x; };
  const payload = () => { gcHeal(S); const c = JSON.parse(JSON.stringify(S)); c.notes = (c.notes || []).filter(n => !n.lock); c.pages = (c.pages || []).filter(n => !n.lock); const ck = localStorage.getItem('tf.claudeKey') || '', cm = localStorage.getItem('tf.botModel') || ''; if (ck || cm) c.__sec = { k: ck, m: cm }; /* v209: 꿈송이 비서 열쇠·모델도 같은 암호로 함께 맞춤(암호화되어 올라가며 S에는 저장되지 않음) */ return JSON.stringify(c); };
  /* v205: 삭제가 되살아나지 않게 — 마지막으로 맞춘 시점의 항목 id 목록(mk.ids)을 기준으로 3자 합치기 */
  const isO = x => x && typeof x === 'object' && !Array.isArray(x), SEP = '\u0001';
  function idMap(o) { const m = {}, ids = v => v.filter(i => isO(i) && i.id != null).map(i => String(i.id)); Object.keys(o || {}).forEach(k => { const v = o[k]; if (Array.isArray(v)) { const a = ids(v); if (a.length) m[k] = a; } else if (isO(v)) Object.keys(v).forEach(j => { if (Array.isArray(v[j])) { const a = ids(v[j]); if (a.length) m[k + SEP + j] = a; } }); }); return m; }
  const arrAt = (o, p) => { const q = p.split(SEP), v = q.length > 1 ? (o && o[q[0]] && o[q[0]][q[1]]) : (o && o[q[0]]); return Array.isArray(v) ? v : null; };
  const nowIds = () => idMap(JSON.parse(payload()));
  function pureDel(o) { const bs = mk().ids; if (!bs) return false; const lm = nowIds(), rm = idMap(o); return Object.keys(lm).every(p => { const rs = new Set(rm[p] || []), b = new Set(bs[p] || []); return lm[p].every(i => rs.has(i) || b.has(i)); }); }
  function twMerge(o, loc, base) {
    if (!base) return rsMerge(o, loc);
    const rm = idMap(o), lm = idMap(loc), cut = (arr, gone) => { for (let i = arr.length - 1; i >= 0; i--) { const x = arr[i]; if (isO(x) && x.id != null && gone(String(x.id))) arr.splice(i, 1); } };
    Object.keys(base).forEach(p => { const la = arrAt(loc, p), ra = arrAt(o, p); if (!la || !ra) return; const bs = new Set(base[p]), rs = new Set(rm[p] || []); cut(la, id => bs.has(id) && !rs.has(id)); }); /* 다른 기기에서 지운 것은 이 기기에서도 뺌 */
    rsMerge(o, loc);
    Object.keys(base).forEach(p => { const la = arrAt(loc, p), ra = arrAt(o, p); if (!la || !ra) return; const bs = new Set(base[p]), ls = new Set(lm[p] || []); cut(ra, id => bs.has(id) && !ls.has(id)); }); /* 이 기기에서 지운 것은 되살리지 않음 */
    return o;
  }
  /* v248: 설정(profile) 3자 합치기 — 연동 합치기 때 지금까지는 같은 설정 칸이면 다른 기기(서버) 값이 이겨서, 이 기기에서 방금 바꾼
     학년별 시간표 색(gcol)·일과표 같은 설정이 다른 기기의 옛 값으로 되돌아갔습니다. 마지막으로 맞춘 시점의 값(mk.pf)과 비교해
     이 기기만 바꾼 칸은 이 기기 값을, 서버만 바꾼 칸은 서버 값을 씁니다. 둘 다 바꾼 칸은 서버 값(예전과 같음).
     단, gcol 처럼 바꾼 시각(키+'At')이 함께 있는 칸은 더 나중에 바꾼 쪽이 이깁니다(처음 맞출 때도 적용). */
  const PF_TS = ['gcol'], pfH = v => { const t = v === undefined ? '\u2205' : JSON.stringify(v); let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0; return x; };
  const pfSig = pf => { const m = {}; Object.keys(pf || {}).forEach(k => { m[k] = pfH(pf[k]); }); return m; };
  function pfKeep(o, loc, base, r0) { /* r0 = 합치기 전 서버 설정(합치기가 이 기기 값을 채워 넣기 전 원본) */
    const lo = isO(loc && loc.profile) ? loc.profile : null; if (!lo) return; if (!isO(o.profile)) o.profile = {}; const ro = o.profile, rp = isO(r0) ? r0 : {};
    const put = (src, k) => { if (src[k] === undefined) delete ro[k]; else ro[k] = JSON.parse(JSON.stringify(src[k])); };
    if (base) new Set(Object.keys(lo).concat(Object.keys(rp), Object.keys(base))).forEach(k => { const bh = k in base ? base[k] : pfH(undefined), lc = pfH(lo[k]) !== bh, rc = pfH(rp[k]) !== bh; if (lc && !rc) put(lo, k); else if (rc && !lc) put(rp, k); });
    PF_TS.forEach(k => { const la = +lo[k + 'At'] || 0, ra = +rp[k + 'At'] || 0; if (la || ra) { const w = la > ra ? lo : rp; put(w, k); put(w, k + 'At'); } });
  }
  async function seal() { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(), enc.encode(payload())); return { u: Date.now(), iv: b64(iv), d: b64(d) }; }
  async function open(r, k) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(r.iv) }, await aes(k), unb64(r.d)))); }
  async function remote(k) { const r = await fetch(url(k), { cache: 'no-store' }); if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? '저장소가 쓰기를 막았습니다(보안 규칙 확인)' : '저장소 응답 오류 ' + r.status); return r.json(); }
  async function push(over) { if (!over) { const ru = await remoteU(); if (typeof ru === 'number' && ru !== mk().rseen) { const e = new Error('다른 기기에서 방금 바뀌어 다시 맞춥니다'); e.race = true; throw e; } } /* v212: 올리기 직전에 서버가 그새 바뀌었으면 덮어쓰지 않고 먼저 받아 합칩니다 */ const body = await seal(), r = await fetch(url(), { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? '저장소가 쓰기를 막았습니다(보안 규칙 확인)' : '올리기 실패 ' + r.status); setMk({ base: S.updatedAt || 0, rseen: body.u, h: hsh(), w: tfWeight(S), ids: nowIds(), pf: pfSig(S.profile) }); }
  async function applyRemote(r, k, merge) {
    const o = await open(r, k), sec = o.__sec; delete o.__sec; const gBefore = gcOk(o.gcal) ? o.gcal.url + '|' + o.gcal.token : ''; const keep = (S.notes || []).filter(n => n.lock), keepP = (S.pages || []).filter(n => n.lock);
    { const lw = tfWeight(S), rw = tfWeight(o); if (lw >= 8 && rw < lw * 0.6 && !pureDel(o)) { const ch = await askLoss(lw, rw); if (ch === 'cancel') throw new Error('연동을 취소했습니다(이 기기 자료는 그대로입니다)'); if (ch === 'push') { await push(true); return; } merge = ch !== 'replace'; } }
    applying = true;
    try { if (typeof snapPush === 'function') snapPush(merge ? '연동 직전(이 기기 내용)' : '다른 기기 내용 불러오기 직전', JSON.stringify(snapPick())); if (typeof idb !== 'undefined') idb.set('prelink', { t: Date.now(), s: JSON.stringify(S) }).catch(() => { }); } catch (e) { }
    if (merge) { /* 처음 연결할 때는 이 기기에 있던 내용을 버리지 않고 합칩니다(같은 id는 연동된 쪽 기준) */
      { const lc = JSON.parse(payload()); delete lc.__sec; const rp0 = isO(o.profile) ? JSON.parse(JSON.stringify(o.profile)) : {}; twMerge(o, lc, mk().ids); pfKeep(o, lc, mk().pf, rp0); } /* 모든 항목을 id 기준으로 합집합: 연동본 기준 + 이 기기에만 있던 것 추가 */
    }
    gcHeal(o); /* v253: 받은 내용에 구글 캘린더 연결 정보가 없어도 이 기기의 연결을 잃지 않게 */
    if (sec) { if (sec.k) localStorage.setItem('tf.claudeKey', sec.k); if (sec.m) localStorage.setItem('tf.botModel', sec.m); } Object.assign(S, o); S.notes = (o.notes || []).concat(keep); S.pages = (o.pages || []).concat(keepP); if (gcOk(S.gcal)) gcKeep(S.gcal); save(true); applying = false; setMk({ base: S.updatedAt || 0, rseen: r.u, h: hsh(), w: tfWeight(S), ids: nowIds(), pf: pfSig(S.profile) }); { const gNow = gcOk(S.gcal) ? S.gcal.url + '|' + S.gcal.token : ''; if (gNow !== gBefore) { try { await push(true); } catch (e) { } } } /* v253: 이 기기에만 있던(또는 끈) 연결 정보를 연동본에도 바로 반영 */ TF.render && TF.render(); toast('다른 기기의 최신 내용을 불러왔습니다.');
  }
  async function bakRemote(r) { const d = today(); if (localStorage.getItem('tf.bakd') === d) return; localStorage.setItem('tf.bakd', d); try { await fetch(`${dbUrl()}/rooms/tfsync_${key().id}_bak${Math.floor(Date.now() / 864e5) % 7}.json`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r) }); } catch (e) { localStorage.removeItem('tf.bakd'); } }
  /* v218: 이 기기에 꿈송이 열쇠가 없으면 서버 자료에서 열쇠만 꺼내 옵니다(다른 내용은 건드리지 않음). 컴이 열쇠를 올려 두었다면 폰·태블릿이 스스로 받습니다 */
  let keyAt = 0;
  window.tfKeyFetch = async function (force) {
    if (!on() || localStorage.getItem('tf.claudeKey')) return false; if (!force && Date.now() - keyAt < 20000) return false; keyAt = Date.now();
    try { const r = await remote(); if (!r || !r.d) return false; const sec = (await open(r, key())).__sec; if (sec && sec.k) { localStorage.setItem('tf.claudeKey', sec.k); if (sec.m) localStorage.setItem('tf.botModel', sec.m); toast('🔑 컴의 꿈송이 열쇠를 받았습니다.'); return true; } } catch (e) { }
    return false;
  };
  async function safePush(f) { const m = mk(), w = tfWeight(S); if (!f && m.w >= 15 && w < m.w * 0.4) throw new Error('이 기기 자료가 평소의 40% 미만이라 올리지 않았습니다. 설정의 「🛟 자료 복구」를 확인하세요(일부러 많이 지우셨다면 「지금 맞추기」를 누르세요)'); return push(); }
  window.tfPwBackups = async () => { const out = []; for (let n = 0; n < 7; n++) { try { const r = await (await fetch(`${dbUrl()}/rooms/tfsync_${key().id}_bak${n}.json`, { cache: 'no-store' })).json(); if (r && r.d) out.push({ u: r.u, o: await open(r) }); } catch (e) { } } return out.sort((a, b) => b.u - a.u); };
  function askLoss(lw, rw) { return new Promise(res => { const d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = `<h3>⚠ 자료가 크게 줄어듭니다</h3><p>이 기기: <b>${lw}</b>건 · 연동본: <b>${rw}</b>건. 연동본이 훨씬 적습니다. 그대로 바꾸면 이 기기의 자료가 줄어듭니다.</p><div class="tfm"><button class="btn pri" data-c="merge">🔀 합치기 (추천 · 양쪽 자료를 모두 살립니다)</button><button class="btn" data-c="push">⬆ 이 기기 내용으로 연동본을 덮어쓰기</button><button class="btn" data-c="replace">⬇ 연동본으로 바꾸기 (이 기기 자료는 🛟 보관본에 남습니다)</button><button class="btn" data-c="cancel">취소</button></div>`; document.body.appendChild(d); d.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (!c) return; d.close(); d.remove(); res(c.dataset.c); }); d.addEventListener('cancel', () => { res('cancel'); d.remove(); }); d.showModal(); }); }
  const busyUI = () => { const a = document.activeElement, typing = !!(a && ((/^(INPUT|TEXTAREA)$/.test(a.tagName) && String(a.value || '').length) || a.isContentEditable)); if (!typing) { st.deferAt = 0; return false; } st.deferAt = st.deferAt || Date.now(); return Date.now() - st.deferAt < 20000; }; /* 입력 중이면 최대 20초만 미룸 — 열려 있는 창 때문에 영영 못 받는 일이 없게 */
  async function remoteU() { try { const r = await fetch(`${dbUrl()}/rooms/tfsync_${key().id}/u.json`, { cache: 'no-store' }); if (!r.ok) return undefined; const v = await r.json(); return typeof v === 'number' ? v : (v === null ? null : undefined); } catch (e) { return undefined; } }
  const syLabel = () => !on() ? '🔄 연동 꺼짐' : st.err ? '🔄 연동 ⚠' : !st.done ? '🔄 연동…' : '🔄 연동 ✓';
  window.TF_SYLABEL = syLabel;
  /* v236: 어느 기기가 같은 연동 방에 있는지 눈으로 비교하도록 방 번호(끝 4자)와 마지막 맞춤 시각을 맨 아래 버전 줄에 보여 줍니다 */
  window.TF_SYINFO = () => window.TF_DEMO ? '체험판(연동 안 됨)' : !on() ? '연동 꺼짐(이 기기에만 저장)' : (st.err ? '연동 ⚠ ' : '연동 ✓ ') + '방 ' + key().id.slice(-4) + (st.msg ? ' · ' + st.msg : '');
  function paintSy() { const fi = document.getElementById('tfSyInfo'); if (fi && window.TF_SYINFO) fi.textContent = TF_SYINFO(); const b = document.getElementById('tfSy'); if (b) { b.textContent = syLabel(); b.title = st.msg || ''; b.dataset.s = !on() ? 'off' : st.err ? 'err' : 'ok'; } }
  async function tick(force) {
    if (!on() || st.busy || applying || window.TF_SYNC_HOLD) { paintSy(); return; } st.busy = true;
    try {
      const m = mk(), dirty = hsh() !== m.h, at = () => new Date().toLocaleTimeString('ko-KR'), ru = await remoteU();
      /* 8초마다 확인하므로 평소엔 변경 시각(숫자 하나)만 봅니다. 바뀐 게 있을 때만 전체를 받습니다 */
      const need = force || ru === undefined || ru === null || ru !== m.rseen || localStorage.getItem('tf.bakd') !== today(), r = need ? await remote() : { u: ru };
      if (r && r.d) bakRemote(r);
      if (!localStorage.getItem('tf.claudeKey')) window.tfKeyFetch().then(ok => { if (ok && typeof renderChat === 'function' && typeof chatOpen !== 'undefined' && chatOpen) renderChat(); });
      if (!r) { await push(); st.msg = '올렸습니다 ' + at(); }
      else if (r.u !== m.rseen && !force && busyUI()) { st.msg = '입력 중이라 잠시 뒤 맞춥니다'; setTimeout(() => tick(), 2500); }
      else if (r.u !== m.rseen && dirty) { await applyRemote(r, key(), true); await safePush(force); st.msg = '두 기기 내용을 합쳤습니다 ' + at(); } /* 양쪽 다 바뀐 경우: 삭제는 지키고 나머지는 합침 */
      else if (r.u !== m.rseen) { await applyRemote(r, key()); st.msg = '불러왔습니다 ' + at(); }
      else if (dirty || force) { await safePush(force); st.msg = '올렸습니다 ' + at(); }
      else st.msg = '최신입니다 ' + at();
      st.err = false; st.done = true;
    } catch (e) { if (e && e.race) { st.msg = e.message; setTimeout(() => tick(), 800); } else { st.msg = '⚠ ' + e.message; st.err = true; } }
    st.busy = false; paintSy();
  }
  const _p = TF.sync && TF.sync.push; if (TF.sync) TF.sync.push = function () { if (_p) _p.apply(this, arguments); if (on()) { clearTimeout(timer); timer = setTimeout(() => tick(), 2000); } };
  setInterval(() => { if (!document.hidden) tick(); }, 8000); window.addEventListener('focus', () => tick()); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); window.addEventListener('online', () => tick()); setTimeout(() => tick(), 2500);
  /* v248: 앱을 닫거나 다른 앱으로 넘어갈 때 아직 안 올린 변경이 있으면 바로 올립니다(폰은 닫히면 2초 대기 타이머가 멈춰서, 다음에 열 때 합치기로 넘어가며 방금 바꾼 설정이 밀릴 수 있었음) */
  const flush = () => { try { if (on() && !st.busy && !applying && !window.TF_SYNC_HOLD && hsh() !== mk().h) { clearTimeout(timer); tick(); } } catch (e) { } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); window.addEventListener('pagehide', flush);
  Object.assign(A, {
    pwOn() {
      if (!dbUrl()) { toast('연동 주소가 아직 없습니다. 아래 「연동 주소 넣기」를 먼저 하세요.'); return; }
      ask('연동 비밀번호 정하기', [{ k: 'pw', label: '비밀번호 (8자 이상 · 폰과 PC에 똑같이 넣으세요. 잊으면 복구할 수 없습니다)', type: 'password', req: 1 }], async o => {
        if (o.pw.length < 8) { toast('8자 이상으로 정해 주세요.'); return; }
        try {
          const d = await derive(o.pw), r = await remote(d), turnOn = () => { localStorage.setItem(K_KEY, JSON.stringify(d)); setMk({ base: 0, rseen: 0, h: null }); };
          if (r) sure('이 비밀번호로 저장된 내용이 있습니다. 이 기기의 내용과 합칠까요? (양쪽 자료를 모두 살립니다. 자료가 크게 다르면 한 번 더 물어봅니다. 취소하면 연동을 켜지 않습니다)', async () => { try { await open(r, d); turnOn(); await applyRemote(r, d, true); st.msg = '연동 켜짐 · 불러왔습니다'; } catch (e) { toast('불러오지 못했습니다: ' + e.message); } render(); });
          else sure('이 비밀번호로 저장된 내용이 없습니다. 새로 만들까요? (이미 다른 기기에서 연동했다면 그 비밀번호와 똑같은지 확인하세요. 다르면 따로따로 저장됩니다)', async () => { try { turnOn(); await push(); st.msg = '연동 켜짐 · 처음 올렸습니다'; toast('연동을 켰습니다. 폰에서도 같은 비밀번호를 넣으세요.'); } catch (e) { localStorage.removeItem(K_KEY); toast('연동 실패: ' + e.message); } render(); });
        } catch (e) { toast('연동 실패: ' + e.message); }
      }, '연동 켜기');
    },
    pwNow() { tick(true).then(() => { render(); toast(st.msg || '완료'); }); },
    pwOff() { sure('이 기기의 연동을 끌까요? (저장소의 내용은 그대로 남습니다)', () => { localStorage.removeItem(K_KEY); localStorage.removeItem(K_MK); st.msg = ''; render(); }); },
    pwUrl() { ask('연동 주소 넣기', [{ k: 'u', label: 'Firebase 실시간 DB 주소 (https://….firebasedatabase.app)', val: dbUrl(), req: 1 }], o => { if (!/^https:\/\/[\w.-]+\.(firebasedatabase\.app|firebaseio\.com)\/?$/.test(o.u.trim())) { toast('주소 형식이 아닙니다.'); return; } localStorage.setItem(K_DB, o.u.trim()); render(); }); },
    async pwTest() { const u = dbUrl(); if (!u) { toast('연동 주소를 먼저 넣으세요.'); return; } try { const r = await fetch(`${u}/rooms/tfsync__probe.json`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: Date.now() }) }); if (r.ok) { fetch(`${u}/rooms/tfsync__probe.json`, { method: "DELETE" }); toast('✅ 저장소에 쓸 수 있습니다.'); } else toast(`⚠ 저장소가 막았습니다(${r.status}). 저장소 쓰기 규칙을 확인해야 합니다.`); } catch (e) { toast('⚠ 저장소에 닿지 못했습니다: ' + e.message); } }
  });
  { const _m = masthead; masthead = function () { const h = _m.apply(this, arguments); return window.TF_DEMO ? h : h.replace('</div><div class="mast2">', `<button class="btn sm" id="tfSy" data-act="syBtn" data-s="${!on() ? 'off' : st.err ? 'err' : 'ok'}">${syLabel()}</button></div><div class="mast2">`); }; }
  Object.assign(A, { syBtn() { if (on()) tick(true).then(() => toast(st.msg || '완료')); else A.pwPaste(); } });
  { const _s = setView; setView = function () {
    const h = _s.apply(this, arguments), mark = '<h3 class="h3">여러 기기 동기화</h3>'; if (h.indexOf(mark) < 0) return h; const k = key();
    return h.replace(mark, `<h3 class="h3">📱 비밀번호로 폰·PC 연동</h3><p class="mu">같은 비밀번호를 넣은 기기끼리 일정·예산·업무가 같아집니다(암호화되어 올라갑니다).</p><p>${!dbUrl() ? '연동 주소가 없습니다.' : !k ? '주소 준비됨 · 비밀번호를 정하면 켜집니다.' : '✅ 연동 켜짐'} ${esc(st.msg)}</p><div class="tools">${k ? '<button class="btn pri" data-act="pwNow">지금 동기화</button><button class="btn" data-act="pwOff">연동 끄기</button>' : '<button class="btn pri" data-act="pwOn">비밀번호 정하고 연동 켜기</button>'}<button class="btn sm" data-act="pwUrl">연동 주소 넣기</button><button class="btn sm" data-act="pwTest">연결 시험</button></div>${mark}`);
  }; }
  (async () => { try { const n = new URLSearchParams(location.search).get('sync'); if (!n || !/^[\w-]{3,40}$/.test(n)) return; const r = await fetch('kits/' + n + '.json', { cache: 'no-store' }); if (!r.ok) throw new Error('연동 정보를 찾지 못했습니다'); const j = await r.json(); if (j.tf !== 'sync' || !/^https:\/\//.test(j.db || '')) throw new Error('형식이 아닙니다'); localStorage.setItem(K_DB, j.db); history.replaceState(null, '', location.pathname + '#/set'); toast('연동 주소를 넣었습니다. 설정에서 비밀번호를 정하세요.'); location.hash = '#/set'; TF.render && TF.render(); } catch (e) { toast('연동 링크 실패: ' + e.message); } })();

  /* v103: 비밀번호를 다시 치지 않고 한 번에 연결 — 연결 링크(주소 뒤 # 부분은 서버로 가지 않음)를 카톡 나에게 보내기 등으로 다른 기기에서 열면 끝 */
  const b64u = t => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb64u = t => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));
  async function joinWith(j) {
    try {
      localStorage.setItem(K_DB, j.db.replace(/\/+$/, '')); localStorage.setItem(K_KEY, JSON.stringify(j.k)); setMk({ base: 0, rseen: 0, h: null });
      const r = await remote(j.k); if (r) { await applyRemote(r, j.k, true); st.msg = '연동 켜짐 · 불러왔습니다'; } else { await push(); st.msg = '연동 켜짐 · 처음 올렸습니다'; }
      render();
    } catch (e) { localStorage.removeItem(K_KEY); toast('연동 실패: ' + e.message); }
  }
  Object.assign(A, {
    /* v215: 태블릿 등 새 기기 — 컴에서 만든 「연결 링크」를 카톡 등으로 받아 여기에 붙여 넣으면 비밀번호·저장소 주소를 따로 안 넣어도 바로 연동됩니다 */
    pwPaste() {
      ask('이 기기 연동하기', [{ k: 'l', label: '컴에서 만든 「연결 링크」를 붙여 넣으세요 (컴: 설정 → 🔗 다른 기기 연결 링크). 링크 속에 ‘#join=’이 있어야 합니다', req: 1 }], o => {
        const m = /#join=([\w-]+)/.exec(o.l); if (!m) { toast('연결 링크가 아닙니다. 컴에서 「🔗 다른 기기 연결 링크」를 눌러 복사한 글을 붙여 넣어 주세요.'); return; }
        let j; try { j = JSON.parse(unb64u(m[1])); if (!/^https:\/\/[\w.-]+\.(firebasedatabase\.app|firebaseio\.com)\/?$/.test(j.db) || !j.k || !j.k.id || !j.k.k) throw 0; } catch (e) { toast('연결 링크가 중간에 잘렸습니다. 다시 복사해 주세요.'); return; }
        joinWith(j);
      }, '연결하기');
    },
    pwLink() {
      if (!on()) { toast('먼저 이 기기에서 비밀번호로 연동을 켜 주세요.'); return; }
      const link = location.href.split('#')[0].split('?')[0] + '#join=' + b64u(JSON.stringify({ db: dbUrl(), k: key() })), msg = '업무파탈 연결 링크입니다. 다른 기기에서 열면 바로 연동됩니다(남에게 보내지 마세요).\n' + link;
      const d = document.createElement('dialog'); d.className = 'dlg';
      d.innerHTML = `<form method="dialog"><h3>🔗 다른 기기 연결 링크</h3><p class="mu">폰·태블릿에서 이 링크를 한 번 열면 비밀번호 없이 바로 연동됩니다. <b>링크가 곧 열쇠</b>이므로 카톡 나에게 보내기 등으로 본인만 받으세요. 연결 뒤 메시지는 지우세요.</p><textarea readonly rows="4" style="width:100%">${esc(link)}</textarea><div class="btns"><button type="button" class="pri" data-x="share">📤 보내기·공유</button><button type="button" data-x="copy">복사</button><button value="ok">닫기</button></div></form>`;
      document.body.appendChild(d); d.addEventListener('click', async e => { const x = e.target.dataset && e.target.dataset.x; if (x === 'copy') { try { await navigator.clipboard.writeText(link); toast('복사했습니다.'); } catch (er) { d.querySelector('textarea').select(); toast('길게 눌러 복사하세요.'); } } if (x === 'share') { if (navigator.share) { try { await navigator.share({ title: '업무파탈 연결', text: msg }); } catch (er) { } } else { try { await navigator.clipboard.writeText(msg); toast('복사했습니다. 카톡 나에게 보내기에 붙여넣으세요.'); } catch (er) { toast('복사 버튼을 눌러 주세요.'); } } } });
      d.addEventListener('close', () => d.remove()); d.showModal();
    }
  });
  { const _s2 = setView; setView = function () { const h = _s2.apply(this, arguments), m = '<h3 class="h3">📱 비밀번호로 폰·PC 연동</h3>'; return h.indexOf(m) < 0 ? h : h.replace(m, m + (on() ? '<div class="tools"><button class="btn pri" data-act="pwLink">🔗 다른 기기 연결 링크 만들기 (한 번에 연동)</button></div>' : '')); }; }
  setTimeout(() => {
    const m = /^#join=([\w-]+)$/.exec(location.hash); if (!m) return;
    let j; try { j = JSON.parse(unb64u(m[1])); if (!/^https:\/\/[\w.-]+\.(firebasedatabase\.app|firebaseio\.com)\/?$/.test(j.db) || !j.k || !j.k.id || !j.k.k) throw 0; } catch (e) { history.replaceState(null, '', location.pathname + location.search + '#/today'); toast('연결 링크가 올바르지 않습니다.'); return; }
    history.replaceState(null, '', location.pathname + location.search + '#/today');
    sure('이 기기를 연동할까요? 이 기기의 내용과 연동된 내용을 합칩니다(양쪽 자료를 모두 살립니다).', () => joinWith(j), '연동하기');
  }, 1200);
  /* v237: 옛 「기기 연동」(cloud.js)은 통째로 덮어쓰는 방식이라 폰이 열리기만 해도 컴 내용을 지울 수 있었습니다.
     옛 연동 암호가 있는 기기는 같은 암호로 이 새 방식(항목별 합치기 · 지운 것도 반영)으로 자동 이전합니다. 같은 암호를 쓴 기기끼리는 같은 방으로 모입니다. */
  (async () => {
    try {
      if (window.TF_DEMO || on()) return; const cp = localStorage.getItem('tf.cloudPass'); if (!cp || typeof CLOUD_URL !== 'string' || !CLOUD_URL) return;
      const d = await derive(cp); localStorage.setItem(K_DB, CLOUD_URL); localStorage.setItem(K_KEY, JSON.stringify(d)); setMk({ base: 0, rseen: 0, h: null });
      st.msg = '옛 연동을 새 합치기 방식으로 옮겼습니다'; paintSy(); setTimeout(() => tick(true), 1500);
    } catch (e) { }
  })();
})();
