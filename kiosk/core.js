/* 꿈카드 키오스크 · 저장소와 점수 처리. 저장 구조는 STRUCTURE.md 참고 */
'use strict';
const FB = {
  apiKey: "AIzaSyAPJAMUITr6w0H63Ze1L1eViCsuq3zXlbE", authDomain: "nation-game-cf684.firebaseapp.com",
  databaseURL: "https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app", projectId: "nation-game-cf684",
  storageBucket: "nation-game-cf684.firebasestorage.app", messagingSenderId: "947361689624", appId: "1:947361689624:web:9f09cd27fbd2334ae0136d"
};
const ROOT = 'rooms/KCARD', PROOT = 'rooms/KCARDP', DOW = '일월화수목금토';
/* ---------- 작은 도구 ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = escH;
const rid = (n = 6, A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') => { let s = ''; for (const x of crypto.getRandomValues(new Uint8Array(n))) s += A[x % A.length]; return s; };
const pid = () => Date.now().toString(36) + rid(4, 'abcdefghijkmnpqrstuvwxyz23456789');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const md = s => s ? `${+s.slice(5, 7)}/${+s.slice(8, 10)}` : '';
const dt = t => `${md(ymd(new Date(t)))} ${hm(t)}`;
const weekOf = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return ymd(x); };
const schoolYear = () => { const d = new Date(); return d.getMonth() >= 2 ? d.getFullYear() : d.getFullYear() - 1; };
const ent = o => Object.entries(o || {}).map(([id, v]) => Object.assign({}, v, { id }));
const byO = (a, b) => (a.o || 0) - (b.o || 0);
const num = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00, k = c >= 0 && c < 11172 ? c % 28 : 0; return w + (k && !(a === '으로' && k === 8) ? a : b); };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ub64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function deriveKey(room, pass) {
  const e = new TextEncoder(), base = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: e.encode('kcard:' + room), iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const rawKey = s => crypto.subtle.importKey('raw', ub64(s), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function encT(key, t) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(t)); return b64(iv) + '.' + b64(new Uint8Array(c)); }
async function decT(key, s) { const [a, b] = String(s).split('.'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(a) }, key, ub64(b))); }
let tT; function toast(m, act, label) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(m)}</span>` + (act ? `<button>${esc(label || '되돌리기')}</button>` : ''); t.classList.add('on'); clearTimeout(tT);
  if (act) t.querySelector('button').onclick = () => { t.classList.remove('on'); act(); };
  tT = setTimeout(() => t.classList.remove('on'), act ? 7000 : 2800);
}
function fail(e) { const c = String((e && (e.code || e.message)) || ''); console.warn(e); toast(/permission/i.test(c) ? '서버가 저장을 허락하지 않았습니다.' : /network|offline|unavailable/i.test(c) ? '인터넷 연결을 확인해 주세요.' : '처리하지 못했습니다. 잠시 뒤 다시 해 주세요.'); }
async function copy(t) { try { await navigator.clipboard.writeText(t); } catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); } toast('복사했습니다.'); }
function download(name, text, type = 'text/csv') { const b = new Blob([type === 'text/csv' ? '\ufeff' + text : text], { type: type + ';charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const csv = rows => rows.map(r => r.map(s => { s = String(s ?? ''); if (/^[=+\-@]/.test(s) && !/^-?\d+$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }).join(',')).join('\r\n');
/* 입력창. 결과는 Promise 로 돌려준다 (취소하면 null) */
function ask(title, fields = [], { ok = '저장', hint = '', danger = false, extra = '' } = {}) {
  return new Promise(res => {
    const d = document.createElement('dialog'); d.className = 'ask';
    const inp = f => {
      const v = f.val ?? '';
      if (f.type === 'select') return `<select name="${f.k}">${f.opts.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`; }).join('')}</select>`;
      if (f.type === 'textarea') return `<textarea name="${f.k}" rows="${f.rows || 5}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>`;
      if (f.type === 'check') return `<input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}>`;
      return `<input name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.req ? 'required' : ''} ${f.type === 'number' ? 'inputmode="numeric"' : ''} ${f.max ? `maxlength="${f.max}"` : ''} autocomplete="off">`;
    };
    d.innerHTML = `<form method="dialog"><h3>${esc(title)}</h3>${hint ? `<p class="hint">${hint}</p>` : ''}${fields.map(f => f.type === 'check' ? `<label class="ck">${inp(f)}<span>${esc(f.label)}</span></label>` : `<label>${esc(f.label)}${inp(f)}</label>`).join('')}${extra}
      <div class="row end"><button value="no" formnovalidate class="btn">취소</button><button value="ok" class="btn ${danger ? 'red' : 'dk'}">${esc(ok)}</button></div></form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => { let o = null; if (d.returnValue === 'ok') { o = {}; fields.forEach(f => { const el = d.querySelector(`[name="${f.k}"]`); o[f.k] = f.type === 'check' ? el.checked : f.type === 'number' ? (el.value === '' ? null : num(el.value)) : el.value.trim(); }); } d.remove(); res(o); });
    d.showModal(); const f = d.querySelector('input:not([type=checkbox]),textarea'); if (f && !('ontouchstart' in window)) f.focus();
  });
}
const sure = (msg, hint, ok = '확인', danger) => ask(msg, [], { ok, hint, danger });

/* ---------- 저장소: 서버(Firebase) 또는 체험판(이 기기) ---------- */
let DB = null; const INC = n => ({ __inc: n });
async function initDB(demo) {
  if (DB && DB.demo === demo) return; if (demo) { DB = localDB(); return; }
  const A = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'), D = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js');
  const db = D.getDatabase(A.initializeApp(FB, 'kcard')), r = p => D.ref(db, p);
  const clean = v => { if (v === undefined) return null; if (v && typeof v === 'object') { if ('__inc' in v) return D.increment(v.__inc); const o = Array.isArray(v) ? [] : {}; for (const k in v) if (v[k] !== undefined) o[k] = clean(v[k]); return o; } return v; };
  DB = { demo: false, get: p => D.get(r(p)).then(s => s.val()), set: (p, v) => D.set(r(p), clean(v)), update: m => D.update(D.ref(db), Object.fromEntries(Object.entries(m).map(([k, v]) => [k, clean(v)]))),
    on: (p, cb) => D.onValue(r(p), s => cb(s.val()), fail), tx: async (p, fn) => { const x = await D.runTransaction(r(p), fn); return x.committed ? { v: x.snapshot.val() } : null; }, conn: cb => D.onValue(r('.info/connected'), s => cb(!!s.val())) };
}
function localDB() {
  const KEY = 'kcard.demo.v1'; let root = {}; const load = s => { try { root = JSON.parse(s || '{}') || {}; } catch (e) { root = {}; } }; load(localStorage.getItem(KEY));
  const L = new Set(), seg = p => p.split('/').filter(Boolean), cl = v => v == null ? null : JSON.parse(JSON.stringify(v)), get = p => seg(p).reduce((o, k) => o == null ? undefined : o[k], root);
  const setv = (p, v) => { const s = seg(p); let o = root; for (let i = 0; i < s.length - 1; i++) { if (o[s[i]] == null || typeof o[s[i]] !== 'object') o[s[i]] = {}; o = o[s[i]]; } const k = s.at(-1); if (v && typeof v === 'object' && '__inc' in v) o[k] = (o[k] || 0) + v.__inc; else if (v == null) delete o[k]; else o[k] = cl(v); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(root)); } catch (e) { toast('이 기기 저장 공간이 부족합니다.'); } }, fire = ps => { L.forEach(l => { if (!ps || ps.some(p => p.startsWith(l.p) || l.p.startsWith(p))) l.cb(cl(get(l.p))); }); };
  addEventListener('storage', e => { if (e.key === KEY) { load(e.newValue); fire(); } });
  return { demo: true, get: async p => cl(get(p)), set: async (p, v) => { setv(p, v); save(); fire([p]); }, update: async m => { for (const k in m) setv(k, m[k]); save(); fire(Object.keys(m)); },
    on: (p, cb) => { const l = { p, cb }; L.add(l); setTimeout(() => cb(cl(get(p)))); return () => L.delete(l); }, tx: async (p, fn) => { const v = fn(cl(get(p))); if (v === undefined) return null; setv(p, v); save(); fire([p]); return { v: cl(v) }; }, conn: cb => cb(true) };
}

/* ---------- 상태 ---------- */
const S = { code: null, demo: false, role: null, key: null, kraw: null, nm: {}, online: true, tab: 'give', cls: null, sel: new Set(), day: null, d: { meta: null, cfg: {}, st: {}, items: {}, ev: {}, evs: {}, evp: {}, cl: {}, pot: {}, od: {}, jobs: {}, mk: {}, tx: {}, mood: {}, tc: {} } };
const P = (...a) => [ROOT, S.code, ...a].join('/');
const meta = () => S.d.meta || {}, cfg = () => S.d.cfg || {}, set = k => { const v = (cfg().set || {})[k]; return v === undefined ? DEF_SET[k] : v; };
const DEF_SET = { from: '07:30', to: '08:50', attP: 1, hp: 40, mood: true, pick: true, skin: 'a', skinPick: true, jobAuto: true, mkAuto: false, boss: 'auto', fest: 5, lateTxt: true };
const stu = id => { const s = S.d.st[id]; if (s) s.id = id; return s; }, nameOf = id => S.nm[id] || '이름 없음', cid = s => `${s.g}-${s.c}`;
const studs = () => ent(S.d.st).sort((a, b) => a.g - b.g || a.c - b.c || a.n - b.n);
const classes = () => [...new Set(studs().map(cid))];
const inClass = c => studs().filter(s => cid(s) === c);
const tag = s => `${s.g}-${s.c} ${s.n}번`;
const rsList = () => ent(cfg().rs).sort(byO), itemList = () => ent(S.d.items).sort(byO), jobList = () => ent(S.d.jobs).sort(byO), goalList = () => ent(cfg().goals).sort(byO);
const curBoss = () => { const b = set('boss'); if (b !== 'auto' && BOSSES[b]) return b; const m = new Date().getMonth() + 1; return Object.keys(BOSSES).find(k => BOSSES[k].months.includes(m)); };
const seasonId = () => schoolYear() + '_' + curBoss();
const hpOf = (c, lv = 0) => Math.round(Math.max(3, inClass(c).length) * set('hp') * (1 + lv * .3));
const clOf = c => ((S.d.cl[seasonId()] || {})[c]) || { dmg: 0, lv: 0 };
const evOn = e => e.on === 'on' || (e.on === 'auto' && e.from && e.from <= today() && today() <= (e.to || e.from));
const activeEv = () => ent(S.d.ev).filter(evOn).sort(byO);
const evRs = e => ent(e.rs).sort(byO), isDouble = () => cfg().dbl === today();
const wkOf = s => ((s.w || {})[weekOf()]) || {};
const badgesOf = s => Object.keys(s.win || {}).map(k => k.split('_')[1]).filter((v, i, a) => BOSSES[v] && a.indexOf(v) === i);
const cardObj = s => ({ name: nameOf(s.id), g: s.g, c: s.c, n: s.n, kind: s.kind, cum: s.cum, card: s.card, school: meta().school, badges: badgesOf(s), url: BASE() + '#c=' + meta().pub + '.' + s.card });
const skinOf = s => (set('skinPick') && s.sk) || set('skin');
const BASE = () => location.origin + location.pathname;

/* 이름 풀기: 암호문이 바뀐 학생만 다시 푼다 */
const DEC = new Map();
async function decNames() { await Promise.all(Object.entries(S.d.st).map(async ([id, s]) => { if (!s.nm) return; if (!DEC.has(s.nm)) { try { DEC.set(s.nm, await decT(S.key, s.nm)); } catch (e) { DEC.set(s.nm, '이름 확인 불가'); } } S.nm[id] = DEC.get(s.nm); })); }

let unsubs = [];
function subscribe(paths, cb) {
  unsubs.forEach(f => f()); unsubs = []; let left = paths.length, ready = false;
  return new Promise(res => paths.forEach(k => {
    let first = true; const name = k.split('/')[0];
    unsubs.push(DB.on(P(k), async v => { S.d[name] = v || {}; if (name === 'st') await decNames(); if (first) { first = false; if (!--left) { ready = true; res(); } } if (ready) cb(name); }));
  }));
}

/* ---------- 점수 처리 ---------- */
const actor = () => S.role === 'kiosk' ? '키오스크' : (localStorage.getItem('kcard.name') || '교사');
/* 기록 한 건: k 종류, a 쓸 수 있는 점수 변화, u 누적 변화 */
function logTo(m, sid, k, a, r, x = {}) { const id = pid(), t = { s: sid, k, a, r, by: actor(), ts: Date.now(), ...x }; m[P('tx', today(), id)] = t; m[P('h', sid, id)] = { k, a, r, ts: t.ts }; return id; }
function mirror(ids) { // 학생 휴대폰용 사본: 이름은 넣지 않는다
  const m = {}; [].concat(ids).forEach(id => { const s = stu(id); if (!s) return; const b = `${PROOT}/${meta().pub}/${s.card}`; m[b] = { t: tag(s), k: s.kind, cum: s.cum || 0, bal: s.bal || 0, sav: s.sav || 0, pn: s.pp || null, sc: meta().school, ts: Date.now() }; });
  const go = async () => { for (const id of [].concat(ids)) { const s = stu(id); if (!s) continue; const h = await DB.get(P('h', id)); const L = ent(h).sort((a, b) => b.ts - a.ts).slice(0, 20); m[`${PROOT}/${meta().pub}/${s.card}`].h = L.map(x => ({ a: x.a, r: x.r, ts: x.ts })); } if (Object.keys(m).length) await DB.update(m); };
  go().catch(e => console.warn('사본', e));
}
/* 학생 여러 명에게 점수 주기 */
async function give(ids, r, { ev = null, k = 'earn', noBoss = false, dbl = true } = {}) {
  ids = ids.filter(stu); if (!ids.length) return null; const p = r.p * (dbl && k === 'earn' && isDouble() ? 2 : 1), m = {}, undo = [], wk = weekOf(), boss = curBoss(), sea = seasonId(), up = [], cd = {};
  ids.forEach(id => {
    const s = stu(id), c = cid(s), b = P('st', id); m[b + '/cum'] = INC(p); m[b + '/bal'] = INC(p);
    if (r.cat) { m[`${b}/w/${wk}/c_${r.cat}`] = INC(1); m[`${b}/v/${r.cat}`] = INC(1); }
    let dmg = 0; if (!noBoss && p > 0) { dmg = p * (r.cat === BOSSES[boss].weak ? 2 : 1); cd[c] = (cd[c] || 0) + dmg; }
    const t = logTo(m, id, k, p, r.n, { u: p, ...(r.cat ? { cat: r.cat } : {}), ...(dmg ? { dmg, sea } : {}), ...(ev ? { ev } : {}) });
    undo.push(t); if (stageOf((s.cum || 0) + p) > stageOf(s.cum)) up.push(id);
  });
  if (ev) { const by = {}; ids.forEach(id => { const c = cid(stu(id)); by[c] = (by[c] || 0) + p; }); for (const c in by) m[P('evs', ev, c)] = INC(by[c]); }
  for (const c in cd) m[P('cl', sea, c, 'dmg')] = INC(cd[c]);
  await DB.update(m); await wait(0);
  if (k === 'earn' || k === 'att' || k === 'job') for (const id of ids) await checkMissions(id);
  for (const c in cd) await checkBoss(c, sea); mirror(ids);
  return { p, up, day: today(), undo };
}
async function checkMissions(id) {
  const s = stu(id); if (!s) return []; const w = wkOf(s), done = [];
  for (const M of MISSIONS) {
    if (w['d_' + M.id]) continue; const v = missionVal(w, M); if (v < M.goal) continue;
    const r = await DB.tx(P('st', id, 'w', weekOf(), 'd_' + M.id), x => x ? undefined : 1); if (!r) continue;
    await give([id], { n: `미션 달성: ${M.n}`, p: M.p }, { k: 'mission' }); done.push(M);
  } return done;
}
const missionVal = (w, M) => M.k === 'mix' ? Object.keys(w).filter(k => k.startsWith('c_')).length : (w[M.k] || 0);
async function checkBoss(c, sea) {
  const cur = ((S.d.cl[sea] || {})[c]) || {}, hp = hpOf(c, cur.lv || 0); if ((cur.dmg || 0) < hp) return;
  const r = await DB.tx(P('cl', sea, c), x => { if (!x) return x; const h = hpOf(c, x.lv || 0); if ((x.dmg || 0) < h) return undefined; x.dmg -= h; x.lv = (x.lv || 0) + 1; x.at = Date.now(); return x; });
  if (!r || !r.v || !r.v.lv) return; const ids = inClass(c).map(s => s.id), m = { [P('pot', c)]: INC(50) }; ids.forEach(id => m[P('st', id, 'win', sea)] = r.v.lv); await DB.update(m);
  await give(ids, { n: `${BOSSES[sea.split('_')[1]].n} 격파 (${r.v.lv}단계)`, p: 10 }, { k: 'boss', noBoss: true });
}
/* 되돌리기 */
async function undoTx(day, id) {
  const r = await DB.tx(P('tx', day, id), t => { if (!t) return t; if (t.x) return undefined; t.x = 1; return t; }); if (!r || !r.v) return false; const t = r.v, m = {}, s = stu(t.s); if (!s) return false;
  if (t.k === 'pen') m[P('st', t.s, 'pen')] = INC(-t.pn); else { m[P('st', t.s, 'bal')] = INC(-t.a); if (t.u) m[P('st', t.s, 'cum')] = INC(-t.u); }
  if (t.cat && t.k === 'earn') { m[P('st', t.s, 'v', t.cat)] = INC(-1); if (weekOf(new Date(t.ts)) === weekOf()) m[P('st', t.s, 'w', weekOf(), 'c_' + t.cat)] = INC(-1); }
  if (t.dmg) m[P('cl', t.sea, cid(s), 'dmg')] = INC(-t.dmg); if (t.ev) m[P('evs', t.ev, cid(s))] = INC(-t.a);
  if (t.k === 'buy') { if (t.it && S.d.items[t.it] && S.d.items[t.it].q != null) m[P('items', t.it, 'q')] = INC(1); if (t.od) m[P('od', t.od)] = null; if (t.mk && S.d.mk[t.mk]) { m[P('mk', t.mk, 'q')] = INC(1); if (t.sel) m[P('st', t.sel, 'bal')] = INC(t.a); } }
  m[P('h', t.s, id)] = null; await DB.update(m); mirror(t.sel ? [t.s, t.sel] : t.s); return true;
}
async function undoMany(res) { for (const id of res.undo) await undoTx(res.day, id); toast('방금 준 점수를 되돌렸습니다.'); }
/* 점수 쓰기: 잔액이 모자라면 서버에서 거절한다 */
async function pay(id, p, fn) { const r = await DB.tx(P('st', id), s => { if (!s) return s; if ((s.bal || 0) < p) return undefined; if (fn && fn(s) === false) return undefined; s.bal = (s.bal || 0) - p; return s; }); return !!(r && r.v); }
async function buyItem(id, it) {
  const mon = today().slice(0, 7), s = stu(id), used = ((s.lim || {})[it.id] || '').split(':'), cnt = used[0] === mon ? num(used[1]) : 0;
  if (it.lim && cnt >= it.lim) return { err: `한 달에 ${it.lim}번까지 살 수 있습니다.` }; if ((s.bal || 0) < it.p) return { err: `${it.p - (s.bal || 0)}점이 모자랍니다.` };
  const path = P('items', it.id, 'q'), lim = it.q != null; if (lim) { const r = await DB.tx(path, q => q == null ? q : q <= 0 ? undefined : q - 1); if (!r || r.v == null) return { err: '방금 다 팔렸습니다.' }; }
  const ok = await pay(id, it.p, x => { x.lim = x.lim || {}; x.lim[it.id] = `${mon}:${cnt + 1}`; }); if (!ok) { if (lim) await DB.update({ [path]: INC(1) }); return { err: '점수가 모자랍니다.' }; }
  return order(id, it, { src: 'shop' });
}
async function order(id, it, x) { const m = {}, od = pid(), no = pad(new Date().getDate()) + '-' + rid(3, '23456789'); logTo(m, id, 'buy', -it.p, it.n, x.src === 'shop' ? { it: it.id, od } : { mk: it.id, od, sel: it.by }); m[P('od', od)] = { s: id, n: it.n, p: it.p, no, ts: Date.now(), ...x }; await DB.update(m); mirror(id); return { no }; }
async function buyMk(id, g) {
  if (g.by === id) return { err: '내 물건은 살 수 없습니다.' }; if ((stu(id).bal || 0) < g.p) return { err: `${g.p - (stu(id).bal || 0)}점이 모자랍니다.` };
  const r = await DB.tx(P('mk', g.id, 'q'), q => q == null ? q : q <= 0 ? undefined : q - 1); if (!r || r.v == null) return { err: '방금 다 팔렸습니다.' };
  if (!await pay(id, g.p)) { await DB.update({ [P('mk', g.id, 'q')]: INC(1) }); return { err: '점수가 모자랍니다.' }; }
  const m = { [P('st', g.by, 'bal')]: INC(g.p) }; logTo(m, g.by, 'sell', g.p, `판매: ${g.n}`); await DB.update(m); mirror(g.by); return order(id, g, { src: 'mk', sel: g.by });
}
/* 저축: 한 주 동안 계속 들어 있던 금액의 5% (최대 100점분) 를 주마다 자동으로 */
async function settleSaving(id) {
  const s = stu(id); if (!s || !s.sav || !s.sat) return 0; const w = Math.min(4, Math.floor((Date.now() - s.sat) / 6048e5)); if (w < 1) return 0; let got = 0;
  const r = await DB.tx(P('st', id), x => { if (!x) return x; const n = Math.min(4, Math.floor((Date.now() - (x.sat || 0)) / 6048e5)); if (!x.sav || n < 1) return undefined; got = Math.max(0, Math.round(Math.min(100, x.sm || 0) * .05) + (n - 1) * Math.round(Math.min(100, x.sav) * .05)); x.sav += got; x.sm = x.sav; x.sat = Date.now(); return x; });
  if (!r || !got) return 0; const m = {}; logTo(m, id, 'int', 0, `저축 이자 +${got}점`); await DB.update(m); mirror(id); return got;
}
async function moveSaving(id, a) { // a>0 넣기, a<0 찾기
  await settleSaving(id); const r = await DB.tx(P('st', id), x => { if (!x) return x; if (a > 0 && (x.bal || 0) < a) return undefined; if (a < 0 && (x.sav || 0) < -a) return undefined; const was = x.sav || 0; x.bal = (x.bal || 0) - a; x.sav = was + a; if (!was) { x.sat = Date.now(); x.sm = x.sav; } else x.sm = Math.min(x.sm ?? was, x.sav); return x; });
  if (!r || !r.v) return false; const m = {}; logTo(m, id, a > 0 ? 'save' : 'draw', -a, a > 0 ? '저축하기' : '저축 찾기'); if (a > 0) m[P('st', id, 'w', weekOf(), 'save')] = INC(a); else m[P('st', id, 'w', weekOf(), 'save')] = INC(Math.max(a, -num(wkOf(stu(id)).save))); await DB.update(m); mirror(id); await checkMissions(id); return true;
}
/* 출석: 하루 한 번 */
async function attend(id) {
  const d = today(), r = await DB.tx(P('st', id, 'att'), x => x && x.d === d ? undefined : { d, ts: Date.now() }); if (!r) return null;
  const now = hm(Date.now()), day = new Date().getDay(), ok = (S.demo || (day > 0 && day < 6)) && now >= set('from') && now <= set('to'), late = day > 0 && day < 6 && now > set('to') && now <= '12:00', st = ok ? 'ok' : late ? 'late' : 'etc', m = { [P('st', id, 'att', 'st')]: st }, wk = weekOf();
  Object.keys(stu(id).w || {}).forEach(k => { if (k < wk) m[P('st', id, 'w', k)] = null; }); if (ok) m[P('st', id, 'w', wk, 'att')] = INC(1); await DB.update(m);
  if (ok && set('attP')) await give([id], { n: '제시간에 도착', p: set('attP'), cat: null }, { k: 'att' }); else if (ok) await checkMissions(id); return st;
}
/* 하루 한 번만 되는 일 (직업, 행사 참가, 자리 전용 적립) */
async function once(id, key) { return !!(await DB.tx(P('st', id, 't', key), x => x === today() ? undefined : today())); }
const didToday = (s, key) => (s.t || {})[key] === today();
async function doJob(id, j) { if (!await once(id, 'job')) return false; await DB.update({ [P('st', id, 'w', weekOf(), 'job')]: INC(1) }); return give([id], { n: `급여: ${j.n}`, p: j.p, cat: null }, { k: 'job' }); }
async function thank(from, to, i) {
  if (!await once(from, 'thank')) return false; const [msg, cat] = THANKS[i], m = { [P('st', from, 'w', weekOf(), 'thank')]: INC(1), [P('st', to, 'box', pid())]: { f: from, m: i } }; await DB.update(m);
  const n = await DB.tx(P('tc', today(), to), x => (x || 0) >= 2 ? undefined : (x || 0) + 1); if (n) await give([to], { n: `칭찬 카드: ${msg}`, p: 2, cat }, { dbl: false }); await give([from], { n: '칭찬 카드 보냄', p: 1 }, { k: 'thank' }); await checkMissions(from); return true;
}
/* ---------- 카드 찾기: QR, USB 리더, 휴대폰 NFC ---------- */
function idForms(raw) {
  const s = String(raw).trim().toUpperCase(), out = new Set([s.replace(/[^A-Z0-9]/g, '')]), h = s.replace(/[^0-9A-F]/g, '');
  const addHex = x => { const b = x.match(/../g); if (!b) return; const r = [...b].reverse().join(''); out.add(x); out.add(r); [x, r].forEach(v => { const n = BigInt('0x' + v).toString(); out.add(n); out.add(n.padStart(10, '0')); }); };
  if (/^([0-9A-F]{2}[:\- ]?){4,10}$/.test(s) && (/[A-F:\-]/.test(s) || h.length !== 10)) addHex(h); if (/^\d{8,10}$/.test(s)) { let x = BigInt(s).toString(16).toUpperCase(); if (x.length <= 8) addHex(x.padStart(8, '0')); } return out;
}
function findCard(raw) {
  const t = String(raw).trim(), m = t.match(/#c=[A-Z0-9]+\.([A-Z0-9]{6})/i) || t.match(/^KC:([A-Z0-9]{6})$/i) || t.match(/^([A-HJ-NP-Z2-9]{6})$/i); const L = studs();
  if (m) { const s = L.find(x => x.card === m[1].toUpperCase()); if (s) return { s }; if (/kc:|#c=/i.test(t)) return { err: L.some(x => (x.old || {})[m[1].toUpperCase()]) ? '분실 신고된 예전 카드입니다. 새 카드를 써 주세요.' : '우리 학교 카드가 아닙니다.' }; }
  const F = idForms(t), s = L.find(x => x.nfc && [...idForms(x.nfc)].some(v => F.has(v))); return s ? { s } : { err: '등록되지 않은 카드입니다.', raw: t };
}
let onScan = null, kbuf = '', kt = 0;
addEventListener('keydown', e => { // USB 리더는 아주 빠르게 글자를 치고 Enter 를 누른다
  if (!onScan || e.isComposing) return; const el = document.activeElement; if (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName)) return; const now = Date.now(); if (now - kt > 120) kbuf = ''; kt = now;
  if (e.key === 'Enter') { if (kbuf.length >= 6) { e.preventDefault(); const v = kbuf; kbuf = ''; onScan(v); } kbuf = ''; return; } if (e.key.length === 1) kbuf += e.key;
});
const CAM = { on: false, stream: null, last: '', lt: 0, det: null, face: 'user' };
async function camStart(face) {
  CAM.face = face; CAM.want = true; if (CAM.on) return true; if (!navigator.mediaDevices) return false;
  try { CAM.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); } catch (e) { CAM.err = e.name; return false; }
  if (!CAM.want) { CAM.stream.getTracks().forEach(t => t.stop()); return false; } const v = $('#vid'); v.srcObject = CAM.stream; v.style.transform = face === 'user' ? 'scaleX(-1)' : ''; try { await v.play(); } catch (e) { } CAM.on = true; CAM.err = null;
  if (!CAM.det) { try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) CAM.det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { } if (!CAM.det && !window.jsQR) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = r; s.onerror = j; document.head.appendChild(s); }).catch(() => { }); }
  loopCam(); return true;
}
function camStop() { CAM.want = false; CAM.on = false; if (CAM.stream) CAM.stream.getTracks().forEach(t => t.stop()); CAM.stream = null; }
const cv = document.createElement('canvas');
async function loopCam() {
  while (CAM.on) {
    const v = $('#vid'); if (v.readyState >= 2 && !document.hidden && onScan && !$('#cam').hidden) {
      let t = null; try { if (CAM.det) { const r = await CAM.det.detect(v); t = r[0] && r[0].rawValue; } else if (window.jsQR) { // 한 번은 화면 전체를 줄여서, 한 번은 가운데만 원래 크기로 읽는다(작은 QR 대비)
        const mid = CAM.mid = !CAM.mid, W = v.videoWidth, H = v.videoHeight, sw = mid ? Math.min(W, 640) : W, sh = mid ? Math.min(H, 640) : H, k = mid ? 1 : Math.min(1, 800 / W);
        cv.width = sw * k; cv.height = sh * k; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(v, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, cv.width, cv.height); const r = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }); t = r && r.data; } } catch (e) { }
      if (t && (t !== CAM.last || Date.now() - CAM.lt > 4000)) { CAM.last = t; CAM.lt = Date.now(); if (onScan) onScan(t); } else if (t) CAM.lt = Date.now();
    } await wait(CAM.det ? 130 : 200);
  }
}
let nfcOn = false;
async function nfcStart() { if (!('NDEFReader' in window)) return false; if (nfcOn) return true; try { const r = new NDEFReader(); await r.scan(); r.onreading = e => onScan && onScan(e.serialNumber); nfcOn = true; return true; } catch (e) { toast('이 기기의 NFC 사용을 허용해 주세요.'); return false; } }
let AC; function beep(ok = true) { try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination); o.type = 'triangle'; const t = AC.currentTime; if (ok) { o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(990, t + .08); } else o.frequency.setValueAtTime(190, t); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.start(t); o.stop(t + .3); } catch (e) { } }

/* ---------- 학교판 만들기, 체험판 ---------- */
const listObj = (L, f) => Object.fromEntries(L.map((x, i) => ['i' + pad(i) + rid(2, 'abcdefghjk'), { ...f(x), o: i }]));
const mkEv = (e, i) => ({ n: e.n, m: e.m, on: 'off', o: i, rs: listObj(e.rs, r => ({ n: r[0], p: r[1], cat: r[2] })) });
async function makeRoom(o, code) {
  const raw = b64(crypto.getRandomValues(new Uint8Array(32))), ev = {}, items = listObj(DEF_ITEMS, x => ({ n: x[0], p: x[1], t: x[2], q: x[3], lim: x[4], on: true }));
  EVENTS.forEach((e, i) => { const id = 'e' + i; ev[id] = mkEv(e, i); e.items.forEach((x, j) => items[`${id}i${j}`] = { n: x[0], p: x[1], q: x[2], t: 'goods', lim: 3, on: true, ev: id, o: 100 + i * 10 + j }); });
  return { raw, d: { meta: { school: o.school, apin: await sha(code + ':a:' + o.pw), tpin: await sha(code + ':t:' + o.tno), ka: await encT(await deriveKey(code, 'A:' + o.pw), raw), kt: await encT(await deriveKey(code, 'T:' + o.tno), raw), pub: rid(8), cre: Date.now() },
    cfg: { rs: listObj(DEF_RS, x => ({ n: x[0], p: x[1], cat: x[2] })), goals: listObj(DEF_GOALS, x => ({ n: x[0], p: x[1] })), set: { ...DEF_SET } }, items, ev, jobs: listObj(DEF_JOBS, x => ({ n: x[0], p: x[1], cap: x[2], d: x[3] })) } };
}
async function newStudent(key, code, x, i, used) { let card; do card = rid(6); while (used.has(card)); used.add(card); return { g: x.g, c: x.c, n: x.n, nm: await encT(key, x.name), card, kind: KIND_KEYS[i % 4], cum: 0, bal: 0, cre: Date.now() }; }
async function pinHash(sid, p) { return sha(`${S.code}:${sid}:${p}`); }
/* 명단 읽기: 엑셀 복사, 1-3 12 이름, 10312 이름 모두 */
function parseRoster(txt, defC) {
  const out = [], bad = []; txt.split(/\r?\n/).forEach(line => {
    const t = line.replace(/[,\t|]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!t || (/이름|성명/.test(t) && !/\d/.test(t))) return; let m, r;
    if (m = t.match(/^([1-6])\s*(?:학년|-)?\s*(\d{1,2})\s*(?:반|-)?\s*(\d{1,2})\s*번?\s+(.+)$/)) r = [m[1], m[2], m[3], m[4]]; else if (m = t.match(/^([1-6])(\d{2})(\d{2})\s+(.+)$/)) r = [m[1], m[2], m[3], m[4]]; else if (m = t.match(/^([1-6])(\d)(\d{2})\s+(.+)$/)) r = [m[1], m[2], m[3], m[4]]; else if (defC && (m = t.match(/^(\d{1,2})\s*번?\s+(.+)$/))) r = [...defC.split('-'), m[1], m[2]];
    if (!r) { bad.push(t); return; } const name = r[3].replace(/\s*(남|여)$/, '').trim().slice(0, 12); if (!name || /^\d+$/.test(name)) { bad.push(t); return; } out.push({ g: +r[0], c: +r[1], n: +r[2], name });
  }); return { out, bad };
}
async function addRoster(L) { // 같은 학년·반·번호는 이름만 고치고 점수는 그대로 둔다
  const ex = new Map(studs().map(s => [`${s.g}-${s.c}-${s.n}`, s])), used = new Set(studs().flatMap(s => [s.card, ...Object.keys(s.old || {})])), m = {}; let add = 0, fix = 0, i = studs().length;
  for (const x of L) { const e = ex.get(`${x.g}-${x.c}-${x.n}`); if (e) { if (nameOf(e.id) !== x.name) { m[P('st', e.id, 'nm')] = await encT(S.key, x.name); fix++; } } else { const id = 's' + rid(8, 'abcdefghjkmnpqrstuvwxyz23456789'), s = await newStudent(S.key, S.code, x, i++, used); m[P('st', id)] = s; ex.set(`${x.g}-${x.c}-${x.n}`, { ...s, id }); S.nm[id] = x.name; add++; } }
  if (Object.keys(m).length) await DB.update(m); return { add, fix };
}
async function demoSeed() {
  const R = await makeRoom({ school: '구름섬중학교', pw: '0000', tno: '1111' }, 'DEMO'); R.d.meta.pub = 'DEMOPUB2'; R.d.cfg.set.from = '00:00'; R.d.cfg.set.to = '23:59'; const key = await rawKey(R.raw), used = new Set(), fam = '김이박최정강조윤장임한오서신권황안송류홍', giv = ['하늘', '도윤', '서아', '지호', '바다', '은우', '수아', '이안', '나래', '준서', '다온', '시우'], st = {}, h = {}, tx = {}, now = Date.now(), wk = weekOf(); let k = 0;
  for (const [g, c] of [[1, 1], [1, 2], [2, 1], [3, 1]]) for (let n = 1; n <= 12; n++, k++) {
    const id = 'd' + pad(k), s = await newStudent(key, 'DEMO', { g, c, n, name: fam[k * 7 % 20] + giv[(k * 5 + g) % 12] }, k * 3 + c, used); if (!k) { s.kind = 'otter'; s.card = 'GSDEMA'; } else s.card = 'GSDE' + 'ABCDEFGHJK'[k / 10 | 0] + 'ABCDEFGHJK'[k % 10]; /* 시험 인쇄한 카드가 어느 기기의 연습판에서도 열리도록 고정 */ s.cum = [12, 64, 170, 320, 38, 96, 205, 46, 148, 71, 27, 340][(k * 5) % 12]; s.bal = Math.round(s.cum * .55); if (k % 3 === 0) { s.sav = 40; s.sm = 40; s.sat = now - 8 * 864e5; } s.pin = await sha(`DEMO:${id}:1234`); s.pp = await sha(`${s.card}:1234`); s.seen = stageOf(s.cum); s.pick = 1; s.w = { [wk]: { att: 2 + k % 3, c_배려: 1, c_책임: k % 2, thank: k % 3 } }; s.v = { 배려: 3 + k % 9, 책임: 2 + k % 12, 예의: k % 7, 협동: k % 5, 도전: k % 11, 환경: k % 4 }; st[id] = s;
    h[id] = { a1: { k: 'earn', a: 3, r: '친구를 도왔어요', ts: now - 864e5 }, a2: { k: 'buy', a: -10, r: '간식 한 개', ts: now - 2 * 864e5 }, a3: { k: 'earn', a: 2, r: '모둠을 도왔어요', ts: now - 3 * 864e5 } };
  }
  const jobs = Object.keys(R.d.jobs); st.d00.job = jobs[6]; st.d03.job = jobs[0]; st.d05.job = jobs[3]; st.d00.box = { x1: { f: 'd03', m: 1 } }; R.d.ev.e2.on = 'on'; R.d.evs = { e2: { '1-1': 86, '1-2': 74, '2-1': 95, '3-1': 61 } };
  R.d.cl = { [schoolYear() + '_' + curBoss()]: { '1-1': { dmg: 452, lv: 0 }, '1-2': { dmg: 310, lv: 0 }, '2-1': { dmg: 120, lv: 1 }, '3-1': { dmg: 205, lv: 0 } } }; R.d.pot = { '1-1': 180, '2-1': 260 };
  R.d.mk = { m1: { by: 'd05', c: '1-1', n: '이름 캘리그라피 써 주기', p: 12, q: 5, st: 'on', ts: now }, m2: { by: 'd08', c: '1-1', n: '손뜨개 책갈피', p: 18, q: 3, st: 'on', ts: now }, m3: { by: 'd02', c: '1-1', n: '수학 문제 한 개 같이 풀기', p: 8, q: 10, st: 'wait', ts: now } };
  R.d.od = { o1: { s: 'd04', n: '시원한 이온 음료', p: 10, no: '05-347', ts: now - 6e5, src: 'shop' } };
  const pub = {}; Object.values(st).forEach((s, i) => pub[s.card] = { t: `${s.g}-${s.c} ${s.n}번`, k: s.kind, cum: s.cum, bal: s.bal, sav: s.sav || 0, pn: s.pp, sc: '구름섬중학교', h: Object.values(h['d' + pad(i)]) });
  await DB.set(`${ROOT}/DEMO`, { ...R.d, st, h, tx }); await DB.set(`${PROOT}/${R.d.meta.pub}`, pub); localStorage.setItem('kcard.demo.key', R.raw);
}
