/* 참석줍줍 · 공통 부품 (주소, 서버, 잠그기, QR, 알림창)
   © 김정환 · M.A.D.T (Moral And Digital Teacher)
   저장 짜임은 STRUCTURE.md 에 있습니다. */
'use strict';
const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const QS = new URLSearchParams(location.search), DEMO = QS.has('demo'), BASE = location.origin + location.pathname.replace(/index\.html$/, '');
const DB = 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app/rooms/';
const FOOT = '<footer>© 김정환 · M.A.D.T (Moral And Digital Teacher)</footer>';
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const K = n => (DEMO ? 'chamseok.demo.' : 'chamseok.') + n;
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = () => ymd(new Date());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const kday = s => { if (!s) return ''; const d = pd(s); return `${d.getMonth() + 1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]})`; };
const kfull = s => s ? `${s.slice(0, 4)}년 ${kday(s)}` : '';
const when = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/* 학년도 끝날(이듬해 2월 말) */
const syEnd = y => ymd(new Date(y + 1, 2, 0));
/* 새로 만들 때의 학년도. 11월부터는 다음 학년도 준비로 봅니다(내용 화면에서 바꿀 수 있음) */
const syNext = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() > 9 ? 1 : 0); };
const syear = d => { d = d ? pd(d) : new Date(); return d.getFullYear() - (d.getMonth() < 2 ? 1 : 0); };

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3000); }
async function copy(t, m) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; ($('dialog[open]') || document.body).appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } toast(m || '복사했습니다'); }
function save(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]/g, ' '); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 900); }
/* 창 띄우기. 단추의 value로 닫히며, 그 값을 돌려줍니다(그냥 닫으면 '') */
function box(html, on) {
  return new Promise(res => {
    const d = document.createElement('dialog'); d.innerHTML = html; document.body.appendChild(d); let v = '';
    d.addEventListener('click', e => { const b = e.target.closest('button[value]'); if (b) { v = b.value; d.close(); } else if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });
    d.onclose = () => { d.remove(); res(v); }; if (on) on(d); d.showModal();
  });
}
const ask = (t, b, ok, del) => box(`<h2>${esc(t)}</h2><p>${esc(b)}</p><div class="row end"><button class="btn" value="">그만두기</button><button class="btn ${del ? 'red' : 'pri'}" value="1">${esc(ok)}</button></div>`);
const tell = (t, b) => box(`<h2>${esc(t)}</h2><p style="white-space:pre-line">${esc(b)}</p><div class="row end"><button class="btn pri" value="">확인</button></div>`);

/* ── 서버. 체험판은 이 브라우저 안에만 저장합니다 ── */
function demoApi(path, method, body) {
  const all = LS.get('chamseok.demo.db', {}), now = Date.now();
  const fix = v => v && typeof v === 'object' ? (v['.sv'] ? now : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]))) : v;
  const at = (p, make) => { let o = all; for (const k of p) { if (o[k] == null || typeof o[k] !== 'object') { if (!make) return; o[k] = {}; } o = o[k]; } return o; };
  const put = (p, v) => { const a = p.split('/').filter(Boolean), k = a.pop(), o = at(a, 1); if (v === null) delete o[k]; else o[k] = v; };
  if (method === 'GET') { const a = path.split('/'), k = a.pop(), o = at(a); return (o && o[k]) ?? null; }
  body = method === 'DELETE' ? null : fix(body);
  if (method === 'PATCH') Object.entries(body).forEach(([k, v]) => put(path + '/' + k, v)); else put(path, body);
  LS.set('chamseok.demo.db', all); return body;
}
async function api(path, method = 'GET', body) {
  if (DEMO) return demoApi(path, method, body);
  let r; try { r = await fetch(DB + path + '.json', { method, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) }); } catch (e) { throw new Error('인터넷 연결을 확인해 주세요.'); }
  if (!r.ok) throw new Error('서버가 잠시 응답하지 않습니다. 조금 뒤 다시 눌러 주세요.');
  return r.json();
}
const ROOM = c => 'chamseok_' + c, SV = { '.sv': 'timestamp' };
/* 기기마다 시계가 달라 서버 시각에 맞춥니다 */
let skew = 0; const now = () => Date.now() + skew;
async function clock(c) { try { const t = await api(ROOM(c) + '/z', 'PUT', SV); if (t > 1e12) skew = t - Date.now(); } catch (e) { } }

/* ── 잠그기 ──
   seal/unseal   반 공개 열쇠로 잠그고 반 비밀 열쇠로 풂(학부모 제출)
   lock/unlock   같은 비밀 글로 잠그고 풂(보관함, 반 명단, 학생 표시, 종이 기록) */
const te = new TextEncoder(), td = new TextDecoder(), EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const pubOf = p => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y }, EC, false, []);
const prvOf = p => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, d: p.d }, EC, false, ['deriveKey']);
const dh = (prv, pub) => crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, prv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function pair() { const k = await crypto.subtle.generateKey(EC, true, ['deriveKey']), j = await crypto.subtle.exportKey('jwk', k.privateKey); return { x: j.x, y: j.y, d: j.d }; }
async function seal(pk, o) {
  const e = await crypto.subtle.generateKey(EC, true, ['deriveKey']), j = await crypto.subtle.exportKey('jwk', e.publicKey), iv = crypto.getRandomValues(new Uint8Array(12));
  return { x: j.x, y: j.y, iv: b64(iv), d: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await dh(e.privateKey, await pubOf(pk)), te.encode(JSON.stringify(o)))) };
}
const unseal = async (k, s) => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(s.iv) }, await dh(await prvOf(k), await pubOf(s)), un64(s.d))));
const sym = async (sec, tag, app = 'chamseok') => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode(`${app}|${tag}|${sec}`)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lock(sec, tag, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sym(sec, tag), te.encode(JSON.stringify(o)))); }
async function unlock(sec, tag, s, app) { const [a, b] = String(s).split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(a) }, await sym(sec, tag, app), un64(b)))); }
const sha = async s => b64(await crypto.subtle.digest('SHA-256', te.encode('chamseok|' + s))).slice(0, 20);

/* ── QR ── */
function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; p += `M${x + 2} ${y + 2}h${w}v1h-${w}z`; x += w; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path fill="#111" d="${p}"/></svg>`;
}
/* 링크는 모두 # 뒤에 적어, 여는 순간 서버 접속 기록에 남지 않게 합니다 */
const HOME = BASE + (DEMO ? '?demo=1' : '');
const stuUrl = (code, k) => `${HOME}#d=${code}&s=${k}`, comUrl = code => `${HOME}#e=${code}`, gateUrl = (code, g, s) => `${HOME}#g=${code}.${g}${s ? '.' + s : ''}`, tryUrl = (code, g, s) => gateUrl(code, g, s).replace('#g=', '#x='), deskUrl = (code, s) => `${HOME}#w=${code}.${s}`;
const need = (src, has) => has() ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('부품을 받지 못했습니다. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); });

const telOf = s => { s = String(s || '').replace(/\D/g, '').replace(/^82/, '0'); if (/^1\d{8,9}$/.test(s)) s = '0' + s; return /^01\d{8,9}$/.test(s) ? s : ''; }, telShow = s => s.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
const smsHref = (t, m) => `sms:${t}${/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(m)}`;
const clsOf = c => c.gu ? '명단에 없는 분' : `${c.g ? c.g + '학년 ' : ''}${c.c ? c.c + '반' : ''}`.trim() || '전체', clsS = c => c.gu ? '' : c.g ? `${c.g}-${c.c}` : c.c ? c.c + '반' : '';
const whoOf = (c, s) => c.gu ? `${s.gg ? s.gg + ' ' : ''}${s.nm}` : `${c.g ? c.g + '학년 ' : ''}${c.c ? c.c + '반 ' : ''}${s.n && c.g ? s.n + '번 ' : ''}${s.nm}`;
const hide = nm => nm.length < 2 ? nm : nm.length === 2 ? nm[0] + '○' : nm[0] + '○'.repeat(nm.length - 2) + nm.slice(-1);

/* ── 행사 종류 ── */
const TY = {
  meet: { n: '학부모총회', d: '참석 여부, 안건 사전투표, 입구 서명, 성원 확인', ti: '학부모총회', rv: 1, ag: 1, st: '14:00', en: '16:00', pl: '강당' },
  open: { n: '학부모 공개수업', d: '보러 갈 수업 고르기, 교실별 서명과 등록부, 한 줄 소감', ti: '학부모 공개수업', rv: 1, ses: 1, fb: 1, st: '09:00', en: '12:30', pl: '각 교실' },
  info: { n: '학교설명회', d: '명단 없이 누구나 신청, 초등학교별 인원', ti: '신입생 학교설명회', rv: 1, any: 1, st: '10:00', en: '12:00', pl: '강당' },
  edu: { n: '학부모 연수', d: '참석 여부, 강사에게 궁금한 점, 끝나고 만족도', ti: '학부모 연수', rv: 1, fb: 2, q: '강사에게 궁금한 점', st: '10:00', en: '12:00', pl: '시청각실' },
  staff: { n: '교직원 회의·연수', d: '교직원 명단으로 서명만 받고 출장·조퇴를 표시', ti: '교직원 연수', rv: 0, staff: 1, st: '15:30', en: '16:40', pl: '교무실' }
};
/* 서명 받는 때: 시작 30분 전부터 끝날 때까지. op: a 저절로, o 지금 열기, x 닫기 */
const tm = (d, t) => { const x = pd(d), [h, m] = (t || '00:00').split(':'); x.setHours(+h, +m, 0, 0); return x.getTime(); };
const win = P => { const a = tm(P.date, P.st) - 18e5, b = tm(P.date, P.en), t = now(); return DEMO || P.op === 'o' ? 0 : P.op === 'x' ? 1 : t < a ? -1 : t > b ? 1 : 0; };
const ktime = t => { const [h, m] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ' ' + m + '분' : ''}`; };
const kwhen = P => `${kday(P.date)} ${ktime(P.st)}`;

/* ── 공용 QR에서 학생 찾기 ──
   반과 이름을 느린 계산(PBKDF2)에 넣어 나온 자리(id)와 열쇠(key)로만 학생 표시를 엽니다. 서버에는 이름이 남지 않습니다. */
const norm = s => String(s || '').normalize('NFC').replace(/\s/g, '').toLowerCase();
async function seek(code, g, c, nm, n) {
  const k = await crypto.subtle.importKey('raw', te.encode([g || 0, c || 0, norm(nm), n || ''].join('|')), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('chamseok|' + code), iterations: DEMO ? 1000 : 120000 }, k, 376), u = new Uint8Array(b);
  return { id: b64(u.slice(0, 15)), key: b64(u.slice(15)) };
}
/* 답이나 서명 하나 보내기. cl: 받을 반의 공개 열쇠 {id|c, x, y} */
async function post(code, cl, o) { const id = Date.now().toString(36) + rid(7), c = cl.c && !cl.id ? cl.c : cl.id; await api(ROOM(code), 'PATCH', { [`r/${c}/${id}`]: { ...await seal(cl, o), at: SV }, [`q/${id}`]: c }); }
