/* 동의줍줍 · 공통 부품 (주소, 서버, 잠그기, QR, 알림창)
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
const K = n => (DEMO ? 'dongui.demo.' : 'dongui.') + n;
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
  const all = LS.get('dongui.demo.db', {}), now = Date.now();
  const fix = v => v && typeof v === 'object' ? (v['.sv'] ? now : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]))) : v;
  const at = (p, make) => { let o = all; for (const k of p) { if (o[k] == null || typeof o[k] !== 'object') { if (!make) return; o[k] = {}; } o = o[k]; } return o; };
  const put = (p, v) => { const a = p.split('/').filter(Boolean), k = a.pop(), o = at(a, 1); if (v === null) delete o[k]; else o[k] = v; };
  if (method === 'GET') { const a = path.split('/'), k = a.pop(), o = at(a); return (o && o[k]) ?? null; }
  body = method === 'DELETE' ? null : fix(body);
  if (method === 'PATCH') Object.entries(body).forEach(([k, v]) => put(path + '/' + k, v)); else put(path, body);
  LS.set('dongui.demo.db', all); return body;
}
async function api(path, method = 'GET', body) {
  if (DEMO) return demoApi(path, method, body);
  let r; try { r = await fetch(DB + path + '.json', { method, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) }); } catch (e) { throw new Error('인터넷 연결을 확인해 주세요.'); }
  if (!r.ok) throw new Error('서버가 잠시 응답하지 않습니다. 조금 뒤 다시 눌러 주세요.');
  return r.json();
}
const ROOM = c => 'dongui_' + c, SV = { '.sv': 'timestamp' };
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
const sym = async (sec, tag) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode(`dongui|${tag}|${sec}`)), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lock(sec, tag, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sym(sec, tag), te.encode(JSON.stringify(o)))); }
async function unlock(sec, tag, s) { const [a, b] = String(s).split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(a) }, await sym(sec, tag), un64(b)))); }
const sha = async s => b64(await crypto.subtle.digest('SHA-256', te.encode('dongui|' + s))).slice(0, 20);

/* ── QR ── */
function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; p += `M${x + 2} ${y + 2}h${w}v1h-${w}z`; x += w; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path fill="#111" d="${p}"/></svg>`;
}
/* 학생 링크는 # 뒤에 적어, 여는 순간 다른 회사 서버의 접속 기록에 남지 않게 합니다. 전에 나눠 준 ?d= 링크도 그대로 열립니다 */
const stuUrl = (code, k) => `${BASE}${DEMO ? '?demo=1' : ''}#d=${code}&s=${k}`;
const stuOf = u => { const h = new URLSearchParams(u.hash.slice(1)), q = h.get('d') ? h : u.searchParams; return q.get('d') && q.get('s') ? { d: q.get('d'), s: q.get('s') } : null; };
const need = (src, has) => has() ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('부품을 받지 못했습니다. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); });

/* 답 이름 */
const ANS = [['동의', '동의 안 함'], ['참가', '참가 안 함'], ['신청', '신청 안 함'], ['확인', '']], YES = i => ANS[i.j || 0][0], NO = i => ANS[i.j || 0][1];
const telOf = s => { s = String(s || '').replace(/\D/g, '').replace(/^82/, '0'); if (/^1\d{8,9}$/.test(s)) s = '0' + s; return /^01\d{8,9}$/.test(s) ? s : ''; }, telShow = s => s.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
const smsHref = (t, m) => `sms:${t}${/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(m)}`;
const whoOf = (c, s) => `${c.g ? c.g + '학년 ' : ''}${c.c ? c.c + '반 ' : ''}${s.n ? s.n + '번 ' : ''}${s.nm}`, clsOf = c => `${c.g ? c.g + '학년 ' : ''}${c.c ? c.c + '반' : ''}`.trim() || '전체';
const hide = nm => nm.length < 2 ? nm : nm.length === 2 ? nm[0] + '○' : nm[0] + '○'.repeat(nm.length - 2) + nm.slice(-1);
