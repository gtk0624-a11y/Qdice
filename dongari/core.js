/* 동아리줍줍: 저장, 암호, 자료 계산 */
const RDB = 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app/rooms/';
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LS = { get(k) { try { return JSON.parse(localStorage.getItem('dj.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('dj.' + k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem('dj.' + k); } catch { } } };
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const wd = d => '일월화수목금토'[new Date(d + 'T00:00').getDay()];
const dS = d => { const [, m, x] = d.split('-'); return `${+m}.${+x}.`; };
const dL = d => { const [y, m, x] = d.split('-'); return `${y}. ${+m}. ${+x}.(${wd(d)})`; };
const term = d => { const [, m, x] = d.split('-').map(Number); return (m > 2 && m < 8) || (m === 8 && x < 16) ? 1 : 2; };
const byD = (a, b) => (a.d + (a.p || '')).localeCompare(b.d + (b.p || '')) || a.id.localeCompare(b.id);
const AB = 'abcdefghjkmnpqrstuvwxyz23456789';
const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => AB[x % AB.length]).join('');

/* ---------- 저장소: 서버(Firebase REST) 또는 연습판(이 기기) ---------- */
let CODE = '';
const parts = p => p.split('/').filter(Boolean);
function treeSet(t, path, v) { const k = parts(path); if (!k.length) return v; let o = t = t || {}; for (const x of k.slice(0, -1)) o = o[x] = o[x] || {}; const l = k[k.length - 1]; if (v == null) delete o[l]; else o[l] = v && v['.sv'] ? Date.now() : v; return t; }
const treeGet = (t, path) => parts(path).reduce((o, k) => o == null ? null : o[k], t) ?? null;
async function req(method, path, body, img) {
  if (CODE === 'DEMO') {
    let t = LS.get('demo') || {}; const full = (img ? 'i/' : 'd/') + path;
    if (method === 'GET') return treeGet(t, full);
    if (method === 'PATCH') for (const k in body) t = treeSet(t, full + '/' + k, body[k]); else t = treeSet(t, full, method === 'DELETE' ? null : body);
    if (!LS.set('demo', t)) throw new Error('연습판 저장 공간이 찼습니다. 사진을 지워 주세요.'); return body;
  }
  let r; try { r = await fetch(`${RDB}DONGARI${img ? '_IMG' : ''}/${CODE}/${path}.json`, { method, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new Error('인터넷 연결을 확인해 주세요. 저장되지 않았습니다.'); }
  if (!r.ok) throw new Error('서버에 저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요. (' + r.status + ')');
  return r.json();
}
const get = p => req('GET', p), patch = (p, b) => req('PATCH', p, b);
const NOW = { '.sv': 'timestamp' };

/* ---------- 암호 ---------- */
const te = new TextEncoder(), td = new TextDecoder(), CS = crypto.subtle, AL = 'AES-GCM', EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const impK = s => CS.importKey('raw', un64(s), AL, false, ['encrypt', 'decrypt']);
async function bits(pass, salt) { const k = await CS.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveBits']); return b64(await CS.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 200000, salt: te.encode('dongari|' + salt) }, k, 512)); }
const kdf = async (pass, salt) => impK(b64(un64(await bits(pass, salt)).slice(0, 32)));
async function enc(key, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await CS.encrypt({ name: AL, iv }, key, te.encode(JSON.stringify(o)))); }
async function dec(key, s) { const [a, b] = s.split('.'); return JSON.parse(td.decode(await CS.decrypt({ name: AL, iv: un64(a) }, key, un64(b)))); }
const decOr = async (key, s, d) => { if (!s) return d; try { return await dec(key, s); } catch { return d; } };
const ecdh = (prv, pub) => CS.deriveKey({ name: 'ECDH', public: pub }, prv, { name: AL, length: 256 }, false, ['encrypt', 'decrypt']);
const pubK = p => CS.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y }, EC, false, []);
const prvK = p => CS.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, d: p.d }, EC, false, ['deriveKey']);
/* 학생 글은 학교 공개열쇠로 잠근다. 푸는 열쇠는 교사만 갖는다. */
async function seal(pub, o) { const e = await CS.generateKey(EC, true, ['deriveKey']), j = await CS.exportKey('jwk', e.publicKey); return j.x + '.' + j.y + '.' + await enc(await ecdh(e.privateKey, await pubK(pub)), o); }
const seen = new Map();
async function unseal(prv, s) { if (seen.has(s)) return seen.get(s); const [x, y, a, b] = s.split('.'); let o; try { o = await dec(await ecdh(prv, await pubK({ x, y })), a + '.' + b); } catch { o = null; } seen.set(s, o); return o; }

/* ---------- 학번과 명단 ---------- */
const mkNo = (g, c, n) => `${+g}${pad(+c)}${pad(+n)}`;
const noP = no => { const s = String(no); return s.length === 5 ? [+s[0], +s.slice(1, 3), +s.slice(3)] : s.length === 4 ? [+s[0], +s[1], +s.slice(2)] : ['', '', '']; };
/* 붙여넣은 명단 읽기. 학번 이름 / 학년 반 번호 이름 / 동아리 학년 반 번호 이름 */
function readRoster(txt) {
  const ok = [], bad = [];
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.trim(); if (!l || (/이름|성명/.test(l) && /학번|번호/.test(l))) continue;
    const c = l.split(/\t|,/).map(x => x.trim()).filter(Boolean); let m, club = '', no, name;
    const s = c.join(' ').replace(/(\d)\s*학년/g, '$1 ').replace(/(\d)\s*반/g, '$1 ').replace(/(\d)\s*번(?!호)/g, '$1 ').replace(/(\d)\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})/, '$1 $2 $3').replace(/\s+/g, ' ').trim();
    if ((m = s.match(/^(.*?)\s*\b([1-6]) (\d{1,2}) (\d{1,2}) ([가-힣A-Za-z][가-힣A-Za-z ]*)$/))) { club = m[1]; no = mkNo(m[2], m[3], m[4]); name = m[5]; }
    else if ((m = s.match(/^(.*?)\s*\b(\d{4,5}) ?([가-힣A-Za-z][가-힣A-Za-z ]*)$/))) { club = m[1]; no = m[2]; name = m[3]; }
    else if ((m = s.match(/^([가-힣A-Za-z]+) ?(\d{4,5})$/))) { no = m[2]; name = m[1]; }
    if (!no) { bad.push(l); continue; }
    if (/^\d{1,3}$/.test(club)) club = ''; // 맨 앞 연번
    if (ok.some(x => x.no === no && x.club === club)) continue;
    ok.push({ club, no, name: name.trim() });
  }
  return { ok, bad };
}
const newMem = (x, from) => ({ id: rid(6), no: x.no, name: x.name, ...(from ? { from } : {}) });
const inOn = (m, d) => (!m.from || m.from <= d) && (!m.to || d < m.to);
const sortM = a => a.sort((x, y) => x.no.localeCompare(y.no));
/* 활동일 붙여넣기: 4/2 1~2교시 메모 */
function readDays(txt, yr) {
  const ok = [], bad = [];
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.trim(); if (!l) continue;
    const m = l.match(/^(?:(20\d\d)\s*[.\-\/년]\s*)?(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})\s*[.일]?\s*(?:\([^)]*\))?\s*(.*)$/); if (!m) { bad.push(l); continue; }
    const mo = +m[2], da = +m[3], y = m[1] ? +m[1] : mo < 3 ? yr + 1 : yr, d = `${y}-${pad(mo)}-${pad(da)}`, t = new Date(d + 'T00:00');
    if (t.getMonth() + 1 !== mo || t.getDate() !== da) { bad.push(l); continue; }
    const pm = m[4].match(/^([\d\s,~\-]*\d)\s*교시\s*(.*)$/); let ps = new Set();
    if (pm) for (const x of pm[1].split(',')) { const [a, b] = x.split(/[~\-]/).map(v => +v.trim()); if (a) for (let i = a; i <= (b || a) && i < 10; i++) ps.add(i); }
    if (!ps.size) { bad.push(l); continue; }
    ok.push({ d, p: pm[1].replace(/\s/g, '').replace('-', '~') + '교시', h: ps.size, note: pm[2] || '' });
  }
  return { ok, bad };
}

/* ---------- 교사용 자료 ---------- */
const AT = ['출석', '결석', '지각', '공결'], MK = ['○', '/', '△', '공'];
const T = { role: '', K: null, prv: null, meta: null, cal: {}, clubs: {}, ses: {}, ent: {} };
async function openSchool(rawK, role) {
  T.K = await impK(rawK); T.role = role; T.meta = await get('meta'); if (!T.meta) throw new Error('이 주소의 학교 판이 없습니다.');
  T.prv = await prvK(await dec(T.K, T.meta.prv)); await loadBase();
}
async function login(pass) {
  const m = await get('meta'); if (!m) throw new Error('이 주소의 학교 판이 없습니다. 주소를 다시 확인해 주세요.');
  const k = await kdf(pass, CODE);
  for (const r of ['ka', 'kt']) { const o = await decOr(k, m[r], null); if (o) { await openSchool(o.k, r === 'ka' ? 'admin' : 'teacher'); return o.k; } }
  throw new Error('번호가 맞지 않습니다.');
}
async function createSchool(name, yr, tp, ap) {
  const k = newKey(), K = await impK(k), kp = await CS.generateKey(EC, true, ['deriveKey']), j = await CS.exportKey('jwk', kp.privateKey);
  const meta = { name, yr, pub: { x: j.x, y: j.y }, prv: await enc(K, { x: j.x, y: j.y, d: j.d }), kt: await enc(await kdf(tp, CODE), { k }), ka: await enc(await kdf(ap, CODE), { k }), at: Date.now(), cfg: { apply: true, sign: '' } };
  await req('PUT', 'meta', meta); return k;
}
async function loadBase() {
  const [cal, cl] = await Promise.all([get('cal'), get('clubs')]); T.cal = cal || {};
  const o = {}; await Promise.all(Object.entries(cl || {}).map(async ([id, c]) => { try { o[id] = await openClub(id, c); } catch (e) { console.warn('동아리를 읽지 못함', id); } })); T.clubs = o;
}
async function openClub(id, c) { const { ck } = await dec(T.K, c.k), key = await impK(ck); return { id, ck, key, ...(await dec(key, c.i)), mem: await dec(key, c.m), rec: await decOr(T.K, c.t, {}), v: c.v || {} }; }
const clubI = c => ({ name: c.name, type: c.type, tea: c.tea || '', place: c.place || '', ras: c.ras || '', intro: c.intro || '' });
async function saveClub(c, what = 'imt') {
  const b = {}; if (!c.id) { c.id = rid(8); c.ck = newKey(); c.key = await impK(c.ck); c.rec = c.rec || {}; c.v = c.v || {}; b.k = await enc(T.K, { ck: c.ck }); what = 'imt'; }
  if (what.includes('i')) b.i = await enc(c.key, clubI(c)); if (what.includes('m')) b.m = await enc(c.key, sortM(c.mem)); if (what.includes('t')) b.t = await enc(T.K, c.rec);
  await patch('clubs/' + c.id, b); T.clubs[c.id] = c; T.ses[c.id] = T.ses[c.id] || {}; return c;
}
const loadSes = async cid => { T.ses[cid] = await openSess(T.clubs[cid], await get('ses/' + cid)); };
async function openSess(c, raw) { const o = {}; await Promise.all(Object.entries(raw || {}).map(async ([id, s]) => { o[id] = await openSes(c, s); })); return o; }
async function openSes(c, s) { return { i: await decOr(c.key, s.i, null), r: await decOr(c.key, s.r, null), ret: await decOr(c.key, s.ret, ''), tk: await decOr(c.key, s.tk, ''), t: await decOr(T.K, s.t, {}), st: s.st || '', n: s.n || 0, rt: s.t || '' }; }
async function openEnt(raw) { const o = {}; await Promise.all(Object.entries(raw || {}).map(async ([m, e]) => { const x = await unseal(T.prv, e.s); if (x) o[m] = { a: x.a || '', b: x.b || '', at: e.at || 0 }; })); return o; }
const loadEnt = async cid => { const raw = await get('ent/' + cid) || {}, o = {}; for (const s in raw) o[s] = await openEnt(raw[s]); T.ent[cid] = o; };
/* 활동 목록: 학교가 정한 날(창체) + 동아리가 만든 날 */
function mergeSes(type, cal, ses) {
  const L = [];
  if (type === 'c') for (const id in cal) L.push({ id, ...cal[id], ...(ses[id]?.i || {}), s: ses[id] });
  for (const id in ses) if (ses[id].i && !(type === 'c' && cal[id])) L.push({ id, ...ses[id].i, s: ses[id] });
  return L.sort(byD);
}
const sesOf = cid => mergeSes(T.clubs[cid].type, T.cal, T.ses[cid] || {});
const stOf = x => x.s?.st || '';
const due = x => x.d <= today() && stOf(x) !== 'skip';
const memOn = (c, x) => sortM(c.mem.filter(m => inOn(m, x.d)));
const atOf = (x, mid) => x.s?.t?.at?.[mid] ?? x.s?.r?.at?.[mid] ?? 0;
const entOf = (cid, sid) => Object.entries(T.ent[cid]?.[sid] || {}).sort((a, b) => a[1].at - b[1].at);
/* 고르지 않아도 먼저 낸 다섯 명의 글은 일지에 들어간다 */
function picks(c, x) { const p = x.s?.t?.pick || {}; return entOf(c.id, x.id).filter(([m], i) => c.mem.some(k => k.id === m) && (p[m] ?? (i < 5 ? 1 : 0))); }
const nameOf = (c, mid) => c.mem.find(m => m.id === mid)?.name || '';
const bodyAuto = (c, x) => c.type === 'z' ? x.s?.r?.body || '' : picks(c, x).filter(e => e[1].a).map(e => '· ' + e[1].a).join('\n');
const feelAuto = (c, x) => picks(c, x).filter(e => e[1].b).map(e => `· ${e[1].b} (${nameOf(c, e[0])})`).join('\n');
const bodyOf = (c, x) => x.s?.t?.body ?? bodyAuto(c, x), feelOf = (c, x) => x.s?.t?.feel ?? feelAuto(c, x);
function sumAt(c, L) { let a = 0, n = 0; for (const x of L) for (const m of memOn(c, x)) { n++; if (atOf(x, m.id) !== 1) a++; } return n ? Math.round(a / n * 100) : 0; }
async function savT(cid, sid, extra = {}) {
  const c = T.clubs[cid], x = sesOf(cid).find(y => y.id === sid), s = T.ses[cid][sid] = T.ses[cid][sid] || { t: {}, st: '', n: 0 };
  const b = { ...extra, t: await enc(T.K, s.t) }; if (!s.i && x) { s.i = { d: x.d, p: x.p, h: x.h, place: x.place || c.place || '', note: x.note || '' }; b.i = await enc(c.key, s.i); }
  s.rt = b.t; await patch(`ses/${cid}/${sid}`, b); if ('st' in extra) s.st = extra.st || '';
}
const base = () => location.origin + location.pathname;
const clubURL = c => `${base()}#c=${CODE}.${c.id}.${c.ck}`;

/* ---------- 화면 도구 ---------- */
let tt; function toast(s) { const t = $('#toast'); const d = document.querySelector('dialog[open]'); (d || document.body).append(t); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('on'); document.body.append(t); }, 3200); }
function ask(html, yes = '확인', no = '취소') { return new Promise(ok => { const d = $('#dg'); d.innerHTML = `<form method="dialog">${html}<div class="row" style="margin-top:16px;justify-content:flex-end">${no ? `<button type="button" class="b" onclick="this.closest('dialog').close('')">${no}</button>` : ''}<button class="b p" value="y">${yes}</button></div></form>`; d.returnValue = ''; d.onclose = () => { const o = {}; d.querySelectorAll('[name]').forEach(i => o[i.name] = i.type === 'checkbox' ? i.checked : i.value); const y = d.returnValue === 'y'; document.body.append($('#toast')); d.innerHTML = ''; ok(y ? o : null); }; d.showModal(); }); }
async function copy(s, msg = '복사했습니다. 붙여넣으세요.') { try { await navigator.clipboard.writeText(s); toast(msg); } catch { await ask(`<h3>복사가 막힌 브라우저입니다</h3><p class="mut">아래 글을 길게 눌러 복사하세요.</p><textarea rows="8" readonly>${E(s)}</textarea>`, '닫기', ''); } }
function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]/g, ' '); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
function qrSVG(t) { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let p = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + 4} ${r + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR 코드" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${p}"/></svg>`; }
const ACT = {}, INP = {}; let paint = () => { }, later = false;
const typing = () => { const a = document.activeElement; return a && $('#app').contains(a) && /TEXTAREA|SELECT|INPUT/.test(a.tagName) && a.type !== 'checkbox'; };
/* 글을 쓰는 중에는 화면을 다시 그리지 않고, 다 쓴 뒤 그린다 */
function repaint() { if (typing()) { later = true; return; } later = false; const f = document.activeElement?.id; paint(); if (f) document.getElementById(f)?.focus({ preventScroll: true }); }
document.addEventListener('focusout', () => setTimeout(() => { if (later) repaint(); }, 400));
let busy = false;
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || busy) return; e.preventDefault(); busy = true; try { await ACT[b.dataset.a](b, e); } catch (x) { console.error(x); toast(x.message || '잠시 뒤 다시 눌러 주세요.'); } finally { busy = false; } });
for (const ev of ['input', 'change']) document.addEventListener(ev, async e => { const k = e.target.dataset?.[ev === 'input' ? 'i' : 'c']; if (k) try { await INP[k](e.target); } catch (x) { console.error(x); toast(x.message); } });
document.addEventListener('submit', e => { const k = e.target.dataset?.f; if (!k) return; e.preventDefault(); if (busy) return; busy = true; const b = e.submitter; if (b) b.disabled = true; const o = Object.fromEntries(new FormData(e.target)); ACT[k](o, e.target).catch(x => { console.error(x); toast(x.message); }).finally(() => { busy = false; if (b) b.disabled = false; }); });
