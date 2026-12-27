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
/* ---------- 자료 ---------- */
const AT = ['출석', '결석', '지각', '공결'], MK = ['○', '/', '△', '공'];
const MON = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const T = { role: '', K: null, prv: null, meta: null, clubs: {}, ses: {} };
/* 학교 기준. 기재요령에는 출석률·시간 숫자가 없고 입력 대상 범위를 학업성적관리위원회가 정한다 */
const CFG = { apply: true, sign: '', rate: 80, hr: 0, ex: 'in', late: 0, due: '', com: '' };
const cfg = () => ({ ...CFG, ...(T.meta?.cfg || {}) });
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
  await req('PUT', 'meta', { name, yr, pub: { x: j.x, y: j.y }, prv: await enc(K, { x: j.x, y: j.y, d: j.d }), kt: await enc(await kdf(tp, CODE), { k }), ka: await enc(await kdf(ap, CODE), { k }), at: Date.now(), cfg: { ...CFG, due: `${yr}-11-30` } }); return k;
}
async function loadBase() {
  const cl = await get('clubs') || {}, o = {}; await Promise.all(Object.entries(cl).map(async ([id, c]) => { try { o[id] = await openClub(id, c); } catch (e) { console.warn('동아리를 읽지 못함', id); } })); T.clubs = o;
}
async function openV(key, v) { const o = {}; for (const t in v || {}) o[t] = v[t] === true ? { ok: 1 } : await decOr(key, v[t], { ok: 1 }); return o; }
async function openClub(id, c) { const { ck } = await dec(T.K, c.k), key = await impK(ck); return { id, ck, key, ...(await dec(key, c.i)), mem: await dec(key, c.m), rec: await decOr(T.K, c.t, {}), v: await openV(key, c.v) }; }
const clubI = c => ({ name: c.name, tea: c.tea || '', place: c.place || '', when: c.when || '', ras: c.ras || '', intro: c.intro || '', plan: c.plan || '', mon: c.mon || {}, ok: c.ok || '', mid: c.mid ? 1 : 0 });
async function saveClub(c, what = 'imt') {
  const b = {}; if (!c.id) { c.id = rid(8); c.ck = newKey(); c.key = await impK(c.ck); c.rec = c.rec || {}; c.v = {}; b.k = await enc(T.K, { ck: c.ck }); what = 'imt'; }
  if (what.includes('i')) b.i = await enc(c.key, clubI(c)); if (what.includes('m')) b.m = await enc(c.key, sortM(c.mem)); if (what.includes('t')) b.t = await enc(T.K, c.rec);
  await patch('clubs/' + c.id, b); T.clubs[c.id] = c; T.ses[c.id] = T.ses[c.id] || {}; return c;
}
/* 회장 링크를 새로 만들면 열쇠를 바꾸고 기록을 모두 새 열쇠로 다시 잠근다. 옛 링크로는 열 수 없다 */
async function rekey(id) {
  await loadSes(id); const c = T.clubs[id]; if (!c) throw new Error('지워진 동아리입니다.'); const ck = newKey(), key = await impK(ck), b = { [`clubs/${c.id}/k`]: await enc(T.K, { ck }), [`clubs/${c.id}/i`]: await enc(key, clubI(c)), [`clubs/${c.id}/m`]: await enc(key, c.mem) }, S = T.ses[c.id];
  for (const t in c.v) if (c.v[t].u) b[`clubs/${c.id}/v/${t}`] = await enc(key, c.v[t]);
  for (const x in S) for (const k of ['i', 'r', 'ret']) if (S[x][k]) b[`ses/${id}/${x}/${k}`] = await enc(key, S[x][k]);
  const im = await req('GET', c.id, undefined, true) || {}, o = {}; for (const s in im) for (const k in im[s]) { const v = await decOr(c.key, im[s][k], null); if (v) o[`${s}/${k}`] = await enc(key, v); }
  await patch('', b); if (Object.keys(o).length) await req('PATCH', c.id, o, true); c.ck = ck; c.key = key; await loadSes(c.id);
}
/* 회장이나 다른 선생님이 바꾼 것까지 새로 받는다 */
const loadSes = async cid => { const [cr, sr] = await Promise.all([get('clubs/' + cid), get('ses/' + cid)]), raw = sr || {}, o = {}; if (!cr) { delete T.clubs[cid]; delete T.ses[cid]; return; } const c = T.clubs[cid] = await openClub(cid, cr); await Promise.all(Object.entries(raw).map(async ([id, s]) => { o[id] = await openSes(c, s); })); T.ses[cid] = o; };
const loadAll = async () => { await loadBase(); await Promise.all(Object.keys(T.clubs).map(loadSes)); };
async function openSes(c, s) { return { i: await decOr(c.key, s.i, null), r: await decOr(c.key, s.r, null), ret: await decOr(c.key, s.ret, ''), st: s.st || '', p: s.p || 0, rr: s.r || '' }; }
const listSes = ses => Object.entries(ses || {}).filter(([, s]) => s.i).map(([id, s]) => ({ id, ...s.i, s })).sort((a, b) => (a.d + a.p).localeCompare(b.d + b.p));
const sesOf = cid => listSes(T.ses[cid]);
const stOf = x => x.s?.st || '';
/* 확인을 마친 날에 기록이 없는 학생은 그날 부원이 아니었던 것으로 본다 (나중에 넣은 학생이 출석으로 잡히지 않게) */
const on = (m, x) => inOn(m, x.d) && !(stOf(x) === 'done' && x.s.r?.at && !(m.id in x.s.r.at));
const memOn = (c, x) => sortM(c.mem.filter(m => on(m, x)));
const atOf = (x, mid) => x.s?.r?.at?.[mid] ?? 0;
const hr1 = n => Math.round(n * 10) / 10;
/* 한 학생의 출결. 담당교사가 확인한 활동만 센다 */
function tally(m, L, g) {
  const my = L.filter(x => on(m, x)), n = k => my.filter(x => atOf(x, m.id) === k).length, N = [0, 1, 2, 3].map(n), den = my.length - (g.ex === 'out' ? N[3] : 0);
  const ok = Math.max(0, N[0] + N[2] + (g.ex === 'in' ? N[3] : 0) - (g.late > 0 ? Math.floor(N[2] / g.late) : 0));
  return { my: my.length, N, den, ok, rate: den ? ok / den * 100 : 0, h: hr1(my.filter(x => { const a = atOf(x, m.id); return a !== 1 && (a !== 3 || g.ex === 'in'); }).reduce((a, x) => a + x.h, 0)) };
}
/* 생기부 입력 대상 판정: y 대상, n 아님, q 선생님이 정해야 함, d 다른 동아리와 겹침 */
function judge(c) {
  const g = cfg(), L = sesOf(c.id).filter(x => stOf(x) === 'done');
  return sortM([...c.mem]).map(m => {
    const t = tally(m, L, g), ov = c.rec?.ov?.[m.id]; let s, why;
    if (ov) [s, why] = [ov.v, '직접 정함' + (ov.w ? ': ' + ov.w : '')];
    else if (c.mid) [s, why] = ['n', '학기 중에 구성한 동아리'];
    else if (!t.den) [s, why] = ['q', '확인한 활동이 없음'];
    else if (m.to) [s, why] = ['q', '중간에 나감'];
    else if (t.rate < g.rate) [s, why] = ['n', `출석률 ${g.rate}% 미만`];
    else if (g.hr && t.h < g.hr) [s, why] = ['n', `${g.hr}시간 미만`];
    else if (m.from) [s, why] = ['q', '중간에 들어옴'];
    else [s, why] = ['y', ''];
    return { m, c, ...t, s, why };
  });
}
function judgeAll() { const A = Object.values(T.clubs).flatMap(judge), k = {}; for (const r of A) if (r.s === 'y') (k[r.m.no] = k[r.m.no] || []).push(r); for (const no in k) if (k[no].length > 1) for (const r of k[no]) { r.s = 'd'; r.why = '동아리 두 곳 이상: ' + k[no].map(x => x.c.name).join(', '); } return A; }
const SN = { y: ['입력 대상', 'd'], n: ['대상 아님', 'n'], q: ['정해 주세요', 'z'], d: ['하나만 고르세요', 'r'] };
const introS = c => `(${c.name}: 자율동아리)${c.intro ? ' ' + c.intro : ''}`, introN = c => [...introS(c)].length;
const base = () => location.origin + location.pathname;
const clubURL = c => `${base()}#c=${CODE}.${c.id}.${c.ck}`;
/* 사진: 동아리 열쇠로 잠가 따로 둔다 */
async function shrink(f) { const u = URL.createObjectURL(f), i = new Image(); i.src = u; try { await i.decode(); } catch { throw new Error('이 사진은 열 수 없습니다. JPG나 PNG 사진으로 넣어 주세요.'); } const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c.toDataURL('image/jpeg', .72); }
const PIC = {};
async function pics(cid, key, x) { if (!x.s?.p) return PIC[x.id] = []; const r = await req('GET', `${cid}/${x.id}`, undefined, true) || {}, o = []; for (const k of Object.keys(r).sort()) { const v = await decOr(key, r[k], null); if (v) o.push({ k, u: v.u }); } return PIC[x.id] = o; }
async function picAdd(cid, key, sid, f) { const P = PIC[sid] || [], u = await shrink(f), k = P.some(p => p.k === 'a') ? 'b' : 'a'; await req('PUT', `${cid}/${sid}/${k}`, await enc(key, { u }), true); PIC[sid] = [...P, { k, u }]; await patch(`ses/${cid}/${sid}`, { p: PIC[sid].length }); return PIC[sid].length; }
async function picDel(cid, sid, k) { await req('DELETE', `${cid}/${sid}/${k}`, undefined, true); PIC[sid] = PIC[sid].filter(p => p.k !== k); await patch(`ses/${cid}/${sid}`, { p: PIC[sid].length }); return PIC[sid].length; }
const picBox = (sid, ed) => { const P = PIC[sid] || []; return `<div class="ph">${P.map(p => `<figure><img src="${p.u}" alt="활동 사진">${ed ? `<button type="button" class="b s" data-a="picDel" data-s="${sid}" data-k="${p.k}">빼기</button>` : ''}</figure>`).join('')}</div>${ed && P.length < 2 ? `<label class="b" style="margin-top:8px">사진 넣기 (두 장까지)<input type="file" accept="image/*" data-c="pic" data-s="${sid}" hidden></label>` : ''}`; };
const timeF = (place, i) => { const [a, b] = (i?.p || '16:00~17:00').split('~'); return `<label class="f">날짜<input type="date" name="d" required max="${today()}" value="${i?.d || today()}"></label><div class="g2"><label class="f">시작<input type="time" name="t1" required value="${a}"></label><label class="f">끝<input type="time" name="t2" required value="${b}"></label></div><label class="f">장소<input name="place" maxlength="30" value="${E(i?.place || place)}"></label>`; };
function readTime(o) { const m = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }, n = m(o.t2) - m(o.t1); if (n <= 0) throw new Error('끝나는 시간을 시작보다 늦게 넣어 주세요.'); if (o.d > today()) throw new Error('앞으로 할 활동은 그날 기록하세요.'); return { d: o.d, p: `${o.t1}~${o.t2}`, h: hr1(n / 60), place: o.place.trim() }; }
const planF = c => `<label class="f">활동 목적과 내용<textarea name="plan" rows="4" required maxlength="800" placeholder="왜 모였고 무엇을 하려는지 쓰세요.">${E(c.plan)}</textarea></label><p style="margin:14px 0 4px"><b>월별 계획</b> <span class="mut">활동하지 않는 달은 비워 두세요.</span></p>${MON.map(m => `<label class="mon"><span>${m}월</span><input name="mon${m}" maxlength="80" aria-label="${m}월 계획" value="${E(c.mon?.[m])}"></label>`).join('')}`;
const readMon = o => Object.fromEntries(MON.filter(m => (o['mon' + m] || '').trim()).map(m => [m, o['mon' + m].trim()]));
const dday = d => { if (!d) return ''; const n = Math.round((new Date(d + 'T00:00') - new Date(today() + 'T00:00')) / 864e5); return n > 0 ? `${n}일 남음` : n ? `${-n}일 지남` : '오늘까지'; };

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
