/* 도디쌤의 교복 핏체크 — 교복 담당교사 1년 업무 도우미
   © 김정환 · M.A.D.T (Moral And Digital Teacher)
   구조 설명은 STRUCTURE.md */
'use strict';

/* ───────── 기본 도구 ───────── */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DB0 = 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app';
const QS = new URLSearchParams(location.search);
const DEMO = QS.get('demo') === '1';
const DB = (localStorage.getItem('gb.db') || DB0).replace(/\/+$/, '');
const BASE = location.origin + location.pathname;
const WD = '일월화수목금토';
const FOOT = '<footer class="ft">© 김정환 · M.A.D.T (Moral And Digital Teacher) · 도디쌤의 교복 핏체크</footer>';
const LOGO = '<span class="logo" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 64 64"><path d="M22 14l10 6 10-6 10 8-5 8-4-2v22H21V28l-4 2-5-8z" fill="#FFFDF9"/><path d="M32 20v32" stroke="#B6452C" stroke-width="3"/></svg></span>';
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const rid = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); };
const RCODE = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join(''); };
const num = v => { const n = Number(String(v ?? '').replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };
const won = n => Math.round(n).toLocaleString('ko-KR');
const r1 = n => Math.round(n * 10) / 10;
function toast(m, ms = 2600) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms); }
async function copy(text, done = '복사했습니다') {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) { } ta.remove(); }
  toast(done);
}
function download(name, data, type = 'text/plain;charset=utf-8') { const b = data instanceof Blob ? data : new Blob([data], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function dlg(html, buttons) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.innerHTML = html + `<div class="acts">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}" type="button">${esc(b.t)}</button>`).join('')}</div>`;
    document.body.appendChild(d);
    let done = false;
    d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const f = buttons[+b.dataset.i].val; const v = typeof f === 'function' ? f(d) : f; if (v === false) return; done = true; d.close(); res(v); } });
    d.addEventListener('close', () => { setTimeout(() => d.remove(), 50); if (!done) res(null); });
    d.showModal();
    const first = d.querySelector('input,select,textarea'); if (first) first.focus();
  });
}
const confirmBox = (title, body, ok = '확인', cls = 'pri') => dlg(`<h3>${esc(title)}</h3><p>${body}</p>`, [{ t: '그만두기', val: null }, { t: ok, cls, val: true }]);

/* 날짜 */
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const ymd = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const fd = s => { if (!s) return ''; const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]})`; };
const fdl = s => { if (!s) return ''; const d = pd(s); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.(${WD[d.getDay()]})`; };
const fdot = s => { if (!s) return ''; const d = pd(s); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
const dday = s => Math.round((pd(s) - pd(today())) / 864e5);
const ddTxt = s => { if (!s) return ''; const n = dday(s); return n === 0 ? 'D-day' : n > 0 ? `D-${n}` : `D+${-n}`; };
const lastDay = (y, m) => ymd(new Date(y, m, 0));
const fdt = ms => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function daysBetween(a, b) { const out = []; if (!a || !b) return out; for (let d = pd(a); d <= pd(b); d.setDate(d.getDate() + 1)) out.push(ymd(d)); return out; }

/* ───────── 암호 ─────────
   담당교사 자료(학생 이름 등)는 관리 열쇠로 잠가서 서버에 올립니다. 서버에는 읽을 수 없는 글자만 남습니다.
   학부모·위원·설문 응답은 담당교사의 공개 열쇠로 잠가서 올리므로 담당교사만 풀 수 있습니다.
   담임에게는 자기 반 명단만 반별 열쇠로 잠가서 보여 줍니다. */
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = u8 => { u8 = new Uint8Array(u8); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64u = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const impPub = p => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, ext: true }, EC, true, []);
const impPriv = p => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, d: p.d, ext: true }, EC, false, ['deriveKey']);
async function newKeys() { const k = await crypto.subtle.generateKey(EC, true, ['deriveKey']); const j = await crypto.subtle.exportKey('jwk', k.privateKey); return { x: j.x, y: j.y, d: j.d }; }
async function sealTo(pk, obj) {
  const e = await crypto.subtle.generateKey(EC, true, ['deriveKey']), ej = await crypto.subtle.exportKey('jwk', e.publicKey);
  const k = await crypto.subtle.deriveKey({ name: 'ECDH', public: await impPub(pk) }, e.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(obj)));
  return { x: ej.x, y: ej.y, iv: b64u(iv), d: b64u(ct) };
}
async function openFrom(priv, s) {
  const k = await crypto.subtle.deriveKey({ name: 'ECDH', public: await impPub(s) }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64u(s.iv) }, k, ub64u(s.d))));
}
async function symKey(secret, label) { const h = await crypto.subtle.digest('SHA-256', enc.encode(`gyobok|${label}|${secret}`)); return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function sealSym(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))); return b64u(iv) + '.' + b64u(ct); }
async function openSym(key, s) { const [a, b] = String(s).split('.'); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64u(a) }, key, ub64u(b)))); }
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s))).slice(0, 22);

/* ───────── 서버 ─────────
   학교 하나 = rooms/gyobok_<코드>
   meta  공개 열쇠·학교 이름     s   담당교사 자료(잠금)     pub  링크 화면용 공개 설정(이름 없음)
   in/p/<해시>  학부모 신청(잠금)    in/j/<심사>/<위원표>  위원 채점(잠금)    in/s/<설문>/<번호>  설문 응답(잠금)
   hd/<반>  담임용 반 명단(반 열쇠 잠금)    hr/<반>/<학생>/<품목>  담임이 누른 수령 표시 */
const DEMO_KEY = 'gb_demo_db';
const demoDb = { get() { return LS.get(DEMO_KEY, {}); }, set(v) { LS.set(DEMO_KEY, v); } };
function walk(obj, parts, make) { let o = obj; for (const p of parts) { if (o[p] == null || typeof o[p] !== 'object') { if (!make) return undefined; o[p] = {}; } o = o[p]; } return o; }
async function api(path, method = 'GET', body) {
  if (DEMO) {
    await new Promise(r => setTimeout(r, 40));
    const all = demoDb.get(); const parts = path.split('/').filter(Boolean);
    const last = parts.pop();
    if (method === 'GET') { const o = walk(all, parts, false); const v = o ? o[last] : undefined; return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
    const o = walk(all, parts, true);
    if (method === 'PUT') { if (body === null) delete o[last]; else o[last] = body; }
    else if (method === 'PATCH') { o[last] = Object.assign(o[last] && typeof o[last] === 'object' ? o[last] : {}, body); Object.keys(body).forEach(k => { if (body[k] === null) delete o[last][k]; }); }
    else if (method === 'POST') { const k = 'k' + Date.now().toString(36) + rid(4); o[last] = o[last] && typeof o[last] === 'object' ? o[last] : {}; o[last][k] = body; demoDb.set(all); return { name: k }; }
    else if (method === 'DELETE') delete o[last];
    demoDb.set(all); return body ?? null;
  }
  let r;
  try { r = await fetch(`${DB}/${path}.json`, { method, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch (e) { throw new Error('인터넷 연결을 확인해 주세요. (학교망이 막으면 휴대폰 데이터로 열어 보세요)'); }
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? '서버가 요청을 막았습니다. 잠시 뒤 다시 해 주세요.' : `서버 응답 오류(${r.status})입니다. 잠시 뒤 다시 해 주세요.`);
  return r.json();
}
const RP = c => `rooms/gyobok_${c}`;

/* QR */
function qrCanvas(text, px = 6) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 3, c = document.createElement('canvas'); c.width = c.height = (n + m * 2) * px;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * px, (r + m) * px, px, px);
  return c;
}
const qrUrl = (text, px = 5) => qrCanvas(text, px).toDataURL('image/png');

/* ───────── 업무 기준(곡선중 2026학년도 학교주관구매 계획 기준) ───────── */
/* 16단계 기본 일정: y=-1이면 직전 해(입찰 해), 0이면 입학 해. m=월. menu=관련 메뉴 */
const STEP_DEF = [
  { t: '교복선정위원회 구성', who: '교복담당', y: -1, m: 3, menu: 'com', tip: '교감 위원장, 학생 50% 이상, 업계 이해관계 없음 확인서' },
  { t: '교복 학교주관구매 계획 수립', who: '교복선정위원회', y: -1, m: 5, menu: 'docs', doc: 'plan', tip: '상한가·품목·일정 반영' },
  { t: '구매 계획 학교운영위원회 심의', who: '교복담당', y: -1, m: 5, menu: 'docs', doc: 'plan', tip: '국공립은 반드시 심의, 결과는 홈페이지·가정통신문 공개' },
  { t: '사전규격 공개(추정가격 5천만원 이상)', who: '행정실', y: -1, m: 7, tip: 'G2B 6일(공개 5일+게시 1일)' },
  { t: '입찰 공고 게시', who: '행정실', y: -1, m: 8, tip: '학교 홈페이지·지정정보처리장치' },
  { t: '규격 심사(1단계)', who: '교복선정위원회', y: -1, m: 8, menu: 'judge', doc: 'judge', tip: '블라인드·비밀평가, 80점 이상 적격' },
  { t: '가격 입찰서 개찰(2단계)', who: '행정실', y: -1, m: 8, tip: '적격업체 중 최저가 낙찰' },
  { t: '낙찰자 발표', who: '행정실', y: -1, m: 8, menu: 'set', tip: '업체·단가를 설정에 넣어 두면 모든 서식에 들어갑니다' },
  { t: '신입생 대상 세부 계획 안내 및 동의서 수합', who: '교복선정위원회', y: 0, m: 1, menu: 'stu', doc: 'letter', tip: '예비소집일 제출, 가정 링크 QR 쪽지' },
  { t: '최종 학교주관구매 참여 대상자 파악', who: '교복선정위원회', y: 0, m: 1, menu: 'stu', doc: 'vendor', tip: '동의한 학생만 업체에 전달, 처리대장 기록' },
  { t: '교복 치수 측정', who: '교복선정위원회', y: 0, m: 1, menu: 'stu', tip: '주말 포함 최소 5일, 남학생은 남성이·여학생은 여성이 측정' },
  { t: '신입생 교복(동복) 배부', who: '교복선정위원회', y: 0, m: 2, menu: 'dlv', tip: '3월 2일부터 착용' },
  { t: '동복 체육복 배부', who: '교복선정위원회', y: 0, m: 2, menu: 'dlv' },
  { t: '신입생 교복(하복) 배부', who: '교복선정위원회', y: 0, m: 4, menu: 'dlv', tip: '5월 중 하복 착용' },
  { t: '교복 검사·검수 및 대금 지급', who: '행정실', y: 0, m: 5, menu: 'dlv', doc: 'inspect', tip: '검사 후 청구일부터 5일 이내 지급' },
  { t: '교복 만족도 조사 및 평가·환류', who: '교복선정위원회', y: 0, m: 6, menu: 'sv', doc: 'sat', tip: '항목별·전체 평균, 다음 심사 가감점' }
];
/* 규격심사 평가표 */
const CRIT = {
  u: { name: '교복', obj: [
      { k: 'exp', t: '수행경험(최근 3년 납품 실적)', g: [[10, '8건 이상'], [7, '4~7.5건'], [5, '3.5건 이하']] },
      { k: 'q', t: '공인인증기관 품질인증', g: [[10, '전품목 Q마크'], [8, '전품목 시험성적서·기준 통과'], [6, '일부 Q마크'], [4, '일부 시험성적서'], [0, '미인증']] },
      { k: 'kr', t: '국산 섬유제품 인증', g: [[5, '전품목 사용계약서'], [3, '일부 품목'], [0, '미제출']] },
      { k: 'dist', t: '거리적 접근성', g: [[10, '2km 미만'], [8, '2~7km'], [6, '7~12km'], [4, '12~17km'], [0, '17km 이상']] },
      { k: 'price', t: '가격의 적정성(품목별 초과율 합산)', g: [[15, '2% 이하'], [10, '2% 초과'], [5, '4% 초과'], [3, '6% 초과'], [0, '7% 초과']] }],
    subj: [
      { k: 'mat', t: '옷감의 재질', g: [[15, '매우 우수'], [12, '우수'], [9, '보통'], [6, '미흡'], [3, '매우 미흡']] },
      { k: 'fin', t: '교복의 완성도', g: [[10, '매우 우수'], [8, '우수'], [6, '보통'], [4, '미흡'], [2, '매우 미흡']] },
      { k: 'as', t: 'A/S 계획', g: [[5, '매우 우수'], [4, '우수'], [3, '보통'], [2, '미흡'], [1, '매우 미흡']] },
      { k: 'cs', t: '소비자 불만 처리 계획', g: [[10, '우수'], [7, '보통'], [5, '미흡']] },
      { k: 'bl', t: '블라인드 심사 적절성', g: [[10, '우수'], [3, '미흡']] }],
    sat: [[80, 5], [75, 3], [60.0001, 0], [50.0001, -3], [-1, -5]] },
  s: { name: '체육복', obj: [
      { k: 'q', t: '공인인증기관 품질인증', g: [[20, '전품목 Q마크'], [10, '일부 Q마크'], [0, '미인증']] },
      { k: 'kr', t: '국산 섬유제품 인증', g: [[10, '전품목 사용계약서'], [5, '일부 품목'], [0, '미제출']] }],
    subj: [
      { k: 'mat', t: '옷감의 재질', g: [[20, '매우 우수'], [15, '우수'], [10, '보통'], [9, '미흡'], [5, '매우 미흡']] },
      { k: 'fin', t: '제품의 완성도', g: [[20, '매우 우수'], [15, '우수'], [10, '보통'], [5, '미흡'], [2, '매우 미흡']] },
      { k: 'as', t: 'A/S 계획', g: [[10, '매우 우수'], [7, '우수'], [5, '보통'], [3, '미흡'], [1, '매우 미흡']] },
      { k: 'cs', t: '소비자 불만 처리 계획', g: [[10, '우수'], [7, '보통'], [5, '미흡']] },
      { k: 'bl', t: '블라인드 심사 적절성', g: [[10, '우수'], [3, '미흡']] }],
    sat: [[60.0001, 0], [50.0001, -3], [-1, -5]] }
};
const ADJ = [
  { k: 'buy', t: '추가구매 판매거부', g: [[0, '없음'], [-1, '1~2건'], [-3, '3~4건'], [-5, '5건 이상']] },
  { k: 'cart', t: '담합 행정처분(최근 1년)', g: [[0, '없음'], [-10, '해당']] },
  { k: 'mix', t: '견본 혼용률 차이', g: [[0, '±10 미만'], [-5, '±10 이상'], ['X', '±15 이상(부적격)']] }
];
const satAdj = (type, score) => { if (score == null || score === '') return 0; for (const [min, pt] of CRIT[type].sat) if (score >= min) return pt; return 0; };
/* 만족도 설문(서식 6) */
const SAT_Q = [
  ['가격', '1인당 교복 지원가격에 만족한다.'], ['가격', '교복 품목별 가격에 만족한다.'],
  ['치수 및 품질', '교복의 색상 및 디자인에 만족한다.'], ['치수 및 품질', '옷감의 착용감, 신축성, 구김방지 등 품질에 만족한다.'], ['치수 및 품질', '바느질이나 마감처리에 만족한다.'], ['치수 및 품질', '교복 안쪽에 부착된 라벨정보(제조년월, 섬유혼용률, 취급상 주의사항 등)에 만족한다.'],
  ['구매절차 및 사후관리', '교복 수령 방식(구매 장소 등)에 만족한다.'], ['구매절차 및 사후관리', '교복 수령 시기에 만족한다.'], ['구매절차 및 사후관리', '불량 상품 교환이나 A/S에 만족한다.'],
  ['친절도', '교복을 판매하는 업체의 친절도에 만족한다.']
];
const SAT_G = [[10, '매우 만족'], [8, '만족'], [6, '보통'], [4, '불만'], [2, '매우 불만']];
const SAT_CATS = ['동복', '하복', '체육복·생활복'];
/* 검사·검수 체크리스트 */
const INSPECT = [
  '납품된 교복이 학교에 제출했던 견본품과 동일한지?',
  '납품된 교복에 라벨이 부착되어 있는지?',
  '라벨에 생산년도 혹은 제조년월이 표시되어 있는지?',
  '계약일 이후에 생산된 제품인지?',
  '라벨에 기재된 혼용률이 학교 교복 규격과 일치하는지?',
  '라벨에 기재된 혼용률이 업체에서 제출한 시험성적서의 혼용률과 일치하는지?',
  'Q마크가 부착되어 있는지? (제안서 제출 시 인증서류를 낸 업체만)',
  '국산 섬유제품 인증마크가 있는지? (제안서 제출 시 인증서류를 낸 업체만)',
  '학년/반, 성명이 적힌 개별 포장으로 납품되었는지?',
  '교복을 수령한 학생 명단과 학생 수는 이상 없는지?'
];
const BATCH = [{ k: 'w', t: '동복' }, { k: 'pe', t: '동복 체육복' }, { k: 's', t: '하복·생활복' }];
const KIND = ['동복', '하복', '생활복', '체육복(동복)', '체육복(하복)', '기타'];

function defaultState(school, year) {
  const steps = STEP_DEF.map((d, i) => ({ id: 'st' + (i + 1), no: i + 1, t: d.t, who: d.who, due: lastDay(year + d.y, d.m), done: false, menu: d.menu || '', doc: d.doc || '', tip: d.tip || '' }));
  return {
    v: 1, school: school || '', year, head: '', teacher: '', office: '', city: '', level: '중', found: '공립', coed: '남녀공학', rule: 'O', noUni: 'X',
    support: 400000, first: 0,
    caps: { w: 245393, s: 99168, pew: 63941, pes: 46135 }, capYear: year - 2,
    vendor: { n: '', tel: '', addr: '', asShop: '', asFrom: '', asTo: '', exFrom: '', exTo: '', contract: '' },
    items: [
      { id: 'i1', n: '동복 자켓', kind: '동복', sex: '공통', price: 0 }, { id: 'i2', n: '셔츠/블라우스', kind: '동복', sex: '공통', price: 0 },
      { id: 'i3', n: '니트 조끼', kind: '동복', sex: '공통', price: 0 }, { id: 'i4', n: '바지/치마', kind: '동복', sex: '공통', price: 0 },
      { id: 'i5', n: '넥타이', kind: '동복', sex: '공통', price: 0 }, { id: 'i6', n: '하복 상의', kind: '하복', sex: '공통', price: 0 },
      { id: 'i7', n: '하복 하의', kind: '하복', sex: '공통', price: 0 }, { id: 'i8', n: '생활복(상·하)', kind: '생활복', sex: '공통', price: 0 },
      { id: 'i9', n: '동복 체육복(상·하)', kind: '체육복(동복)', sex: '공통', price: 0 }
    ],
    choice: { summer: true, bottom: true, calc: false },
    measure: { from: '', to: '', place: '', time: '', plan: [] },
    wear: { w: `${year}-03-02`, s: `${year}-05-15` },
    steps,
    members: [],
    meetings: [],
    rounds: [{ id: 'ru', type: 'u', title: '교복', samples: ['A', 'B', 'C'], obj: {}, adj: {}, sat: {}, open: false, manual: {} }, { id: 'rs', type: 's', title: '체육복', samples: ['A', 'B'], obj: {}, adj: {}, sat: {}, open: false, manual: {} }],
    scores: {},
    students: [],
    hk: {},
    dlv: { w: { cnt: '', date: '', chk: {} }, pe: { cnt: '', date: '', chk: {} }, s: { cnt: '', date: '', chk: {} } },
    claims: [],
    surveys: [],
    resp: {},
    hist: [],
    plog: [],
    seen: {},
    memo: ''
  };
}

/* ───────── 담당교사 세션 ───────── */
let R = null;      /* { code, secret, K(상태 열쇠), priv, pk } */
let S = null;      /* 담당교사 자료 */
let TAB = 'todo';
let saveH = 0, lastHd = {}, lastPub = '', syncing = false;
const myRooms = () => LS.get('gb.rooms', []);
function rememberRoom(code, secret, school, year) {
  const a = myRooms().filter(r => r.code !== code); a.unshift({ code, secret, school, year, at: Date.now() }); LS.set('gb.rooms', a.slice(0, 8));
}
const adminLink = () => `${BASE}${DEMO ? '?demo=1' : ''}#t=${R.code}.${R.secret}`;
const linkOf = (q) => `${BASE}?${DEMO ? 'demo=1&' : ''}s=${R.code}&${q}`;
const parentLink = st => linkOf('p=' + st.code);
const parentLinkAll = () => linkOf('p=');
const judgeLink = m => linkOf('j=' + m.tok);
const surveyLink = sv => linkOf('v=' + sv.id);
const homeLink = cls => `${BASE}?${DEMO ? 'demo=1&' : ''}s=${R.code}#h=${encodeURIComponent(cls)}.${S.hk[cls]}`;

async function createRoom(school, year) {
  const code = DEMO ? 'DEMO27' : RCODE(6);
  const secret = DEMO ? 'demo-secret-key-27' : b64u(crypto.getRandomValues(new Uint8Array(24)));
  if (!DEMO) { const ex = await api(RP(code) + '/meta'); if (ex) return createRoom(school, year); }
  const keys = await newKeys();
  const st = defaultState(school, year); st.priv = keys;
  R = { code, secret, K: await symKey(secret, 'state'), priv: await impPriv(keys), pk: { x: keys.x, y: keys.y } };
  S = st;
  await api(RP(code) + '/meta', 'PUT', { pk: R.pk, school, year, at: Date.now() });
  await saveNow();
  rememberRoom(code, secret, school, year);
  history.replaceState(null, '', BASE + (DEMO ? '?demo=1' : '') + '#t=' + code + '.' + secret);
}
async function openRoom(code, secret) {
  R = { code, secret, K: await symKey(secret, 'state') };
  let blob = null;
  try { blob = await api(RP(code) + '/s'); } catch (e) { blob = LS.get('gb.cache.' + code, null); if (!blob) throw e; toast('인터넷이 안 되어 이 기기에 남은 자료로 엽니다', 3500); }
  if (!blob) throw new Error('이 링크의 교복 핏체크를 찾지 못했습니다. 링크를 다시 확인해 주세요.');
  try { S = await openSym(R.K, blob.d); } catch (e) { throw new Error('관리 링크의 열쇠가 맞지 않습니다. 처음 받은 관리 링크 전체를 그대로 붙여넣어 주세요.'); }
  S.v = S.v || 1;
  R.priv = await impPriv(S.priv); R.pk = { x: S.priv.x, y: S.priv.y };
  LS.set('gb.cache.' + code, blob);
  rememberRoom(code, secret, S.school, S.year);
}
function paintSave(m) { const el = $('#savest'); if (el) el.textContent = m; }
function save(rerender) { paintSave('저장 중…'); clearTimeout(saveH); saveH = setTimeout(saveNow, 700); if (rerender) render(); }
async function saveNow() {
  clearTimeout(saveH);
  try {
    const blob = { d: await sealSym(R.K, S), at: Date.now() };
    await api(RP(R.code) + '/s', 'PUT', blob);
    LS.set('gb.cache.' + R.code, blob);
    await publish();
    paintSave('저장됨 ' + fdt(Date.now()));
  } catch (e) { paintSave('저장 안 됨'); toast(e.message, 4000); }
}
/* 링크 화면에 필요한 공개 설정(이름·연락처 없음) */
function pubOf() {
  const rounds = {}; S.rounds.forEach(r => { rounds[r.id] = { title: r.title, type: r.type, samples: r.samples, open: !!r.open }; });
  const judges = {}; S.members.forEach(m => { if (m.tok) judges[m.tok] = { label: (m.role || '위원') + (m.kind ? ' · ' + m.kind : '') }; });
  const surveys = {}; S.surveys.forEach(v => { surveys[v.id] = { title: v.title, kind: v.kind, qs: v.qs || [], open: !!v.open, cats: v.cats || SAT_CATS, who: v.who || ['학생', '학부모'] }; });
  return {
    school: S.school, year: S.year, support: S.support, choice: S.choice,
    items: S.items.map(i => ({ n: i.n, kind: i.kind, sex: i.sex, price: num(i.price) })),
    measure: { from: S.measure.from, to: S.measure.to, place: S.measure.place, time: S.measure.time, plan: S.measure.plan || [] },
    vendor: { n: S.vendor.n, tel: S.vendor.tel, addr: S.vendor.addr, asShop: S.vendor.asShop, asFrom: S.vendor.asFrom, asTo: S.vendor.asTo, exFrom: S.vendor.exFrom, exTo: S.vendor.exTo },
    wear: S.wear, rounds, judges, surveys, open: S.pOpen !== false
  };
}
async function publish() {
  const pub = pubOf(); pub.cs = []; for (const st of S.students) if (!st.left) pub.cs.push((await sha(R.code + '|' + st.code)).slice(0, 10)); const js = JSON.stringify(pub);
  if (js !== lastPub) { await api(RP(R.code) + '/pub', 'PUT', pub); lastPub = js; }
  const classes = classList();
  for (const c of classes) {
    if (!S.hk[c]) S.hk[c] = b64u(crypto.getRandomValues(new Uint8Array(18)));
    const list = S.students.filter(s => s.cls === c && !s.left).sort(byNum).map(s => ({ id: s.id, num: s.num, name: s.name, apply: s.apply || '', consent: consentOk(s), meas: !!s.meas, rcv: s.rcv || {} }));
    const body = JSON.stringify({ list, school: S.school, year: S.year, vendor: S.vendor.n, tel: S.vendor.tel, measure: { from: S.measure.from, to: S.measure.to, place: S.measure.place }, plan: (S.measure.plan || []).filter(p => (p.cls || '').split(/[,\s]+/).includes(c)) });
    if (lastHd[c] === body) continue;
    const key = await symKey(S.hk[c], 'class');
    await api(RP(R.code) + '/hd/' + encodeURIComponent(c), 'PUT', { d: await sealSym(key, JSON.parse(body)), at: Date.now() });
    lastHd[c] = body;
  }
}
/* 학부모·위원·설문·담임 응답 받아오기 */
async function sync(quiet) {
  if (syncing || !R) return; syncing = true;
  let changed = 0;
  try {
    const box = await api(RP(R.code) + '/in') || {};
    S.seen = S.seen || {};
    /* 학부모 신청 */
    const hmap = {};
    for (const s of S.students) hmap[await sha(R.code + '|' + s.code)] = s;
    for (const [h, v] of Object.entries(box.p || {})) {
      if (!v || S.seen['p' + h] === v.at) continue;
      try {
        const o = await openFrom(R.priv, v); const s = hmap[h];
        if (!s) { S.seen['p' + h] = v.at; continue; }
        Object.assign(s, { apply: o.apply || s.apply, cA: !!o.cA, cB: !!o.cB, cIn: 'online', guardian: o.guardian || '', tel: o.tel || '', transfer: o.transfer || null, summer: o.summer || s.summer || '', bottom: o.bottom || s.bottom || '', typed: o.name || '', pAt: v.at, pick: o.pick || null });
        if (o.name && s.name && o.name.replace(/\s/g, '') !== s.name.replace(/\s/g, '')) s.warn = `학부모가 적은 이름(${o.name})이 명단과 다릅니다`; else delete s.warn;
        S.seen['p' + h] = v.at; changed++;
      } catch (e) { S.seen['p' + h] = v.at; }
    }
    /* 위원 채점 */
    for (const [rid_, per] of Object.entries(box.j || {})) {
      for (const [tok, v] of Object.entries(per || {})) {
        if (!v || S.seen['j' + rid_ + tok] === v.at) continue;
        try { const o = await openFrom(R.priv, v); S.scores[rid_] = S.scores[rid_] || {}; S.scores[rid_][tok] = { sc: o.sc || {}, at: v.at }; S.seen['j' + rid_ + tok] = v.at; changed++; } catch (e) { S.seen['j' + rid_ + tok] = v.at; }
      }
    }
    /* 설문 */
    for (const [sid, per] of Object.entries(box.s || {})) {
      S.resp[sid] = S.resp[sid] || {};
      for (const [k, v] of Object.entries(per || {})) {
        if (!v || S.resp[sid][k]) continue;
        try { S.resp[sid][k] = await openFrom(R.priv, v); changed++; } catch (e) { S.resp[sid][k] = { bad: 1 }; }
      }
    }
    /* 담임 수령 표시 */
    const hr = await api(RP(R.code) + '/hr') || {};
    for (const [, per] of Object.entries(hr)) for (const [sidk, items] of Object.entries(per || {})) {
      const s = S.students.find(x => x.id === sidk); if (!s) continue; s.rcv = s.rcv || {};
      for (const [b, ts] of Object.entries(items || {})) { if (ts && !s.rcv[b]) { s.rcv[b] = ts; changed++; } }
    }
    if (changed) { save(); render(); if (!quiet) toast(`새 응답 ${changed}건을 받아왔습니다`); }
    else if (!quiet) toast('새로 들어온 응답이 없습니다');
  } catch (e) { if (!quiet) toast(e.message, 4000); }
  syncing = false;
}

/* 명단 도우미 */
const byNum = (a, b) => (String(a.cls).localeCompare(String(b.cls), 'ko', { numeric: true })) || (num(a.num) - num(b.num)) || String(a.no).localeCompare(String(b.no), 'ko', { numeric: true });
const classList = () => Array.from(new Set(S.students.filter(s => s.cls && !s.left).map(s => String(s.cls)))).sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));
const active = () => S.students.filter(s => !s.left);
const consentOk = s => !!(s.cA && s.cB);
const isApply = s => s.apply === '희망';
const target = () => active().filter(s => isApply(s) && consentOk(s));
const stuLabel = s => (s.cls ? `${s.cls}반 ${s.num || ''}번` : (s.no ? `배정 ${s.no}` : '')).trim();
const stuName = s => s.name || '(이름 없음)';
function parseRoster(text) {
  const out = [];
  String(text || '').split(/\r?\n/).forEach(line => {
    const raw = line.trim(); if (!raw) return;
    if (/^(반|학년|번호|이름|성명|성별|배정)/.test(raw)) return;
    let cls = '', no = '', numb = '', name = '', sex = '';
    const m = raw.match(/(\d+)\s*-\s*(\d+)\s*-\s*(\d+)/);
    const toks = raw.replace(/(\d+)\s*반/g, '$1 ').replace(/(\d+)\s*번/g, '$1 ').split(/[\t,]+|\s{1,}/).map(t => t.trim()).filter(Boolean);
    const nums = [];
    toks.forEach(t => {
      if (/^(남|여|남자|여자)$/.test(t)) sex = t[0];
      else if (/^[가-힣]{2,6}$/.test(t) && !name) name = t;
      else if (/^\d+$/.test(t)) nums.push(t);
    });
    if (m) { cls = String(+m[2]); numb = String(+m[3]); }
    else if (nums.length >= 3) { cls = String(+nums[1]); numb = String(+nums[2]); }
    else if (nums.length === 2) { if (nums[0].length >= 4) { no = nums[0]; numb = ''; } else { cls = String(+nums[0]); numb = String(+nums[1]); } }
    else if (nums.length === 1) { if (nums[0].length >= 4) no = nums[0]; else numb = String(+nums[0]); }
    if (!name) return;
    out.push({ cls, num: numb, no, name, sex });
  });
  return out;
}
function newStudent(o) {
  const used = new Set(S.students.map(s => s.code));
  let code; do { code = RCODE(6); } while (used.has(code));
  return Object.assign({ id: 's' + rid(7), code, cls: '', num: '', no: '', name: '', sex: '', apply: '', cA: false, cB: false, cIn: '', guardian: '', tel: '', summer: '', bottom: '', size: { w: '', s: '' }, meas: false, rcv: {}, memo: '', moveIn: false, left: false }, o);
}
/* 처리대장 자동 기록 */
function plog(what, who, cnt) { S.plog = S.plog || []; S.plog.push({ id: 'l' + rid(6), d: today(), what, who: who || '', cnt: cnt || 0, how: '파일 전달', keep: '', end: '', del: '' }); }

/* ───────── 화면 틀 ───────── */
const TABS = [['todo', '올해 할 일'], ['com', '위원회'], ['judge', '업체 선정 심사'], ['stu', '신입생 명단'], ['bud', '예산·수량'], ['dlv', '배부·검수'], ['sv', '설문·만족도'], ['docs', '문서함'], ['set', '설정']];
const VIEWS = {};
const ACT = {};
function render() {
  if (!S) return;
  const y = window.scrollY;
  const badge = { stu: active().filter(s => !s.apply || (isApply(s) && !consentOk(s))).length || '', todo: S.steps.filter(s => !s.done && s.due && dday(s.due) < 0).length || '' };
  $('#app').innerHTML = `
  <div class="top">${LOGO}<h1>교복 핏체크<small>${esc(S.school || '학교 이름을 설정에서 넣어 주세요')} · ${S.year}학년도 신입생</small></h1><span class="sp"></span>
   <span class="save noprint" id="savest">저장됨</span>
   <button class="btn s noprint" data-a="sync" type="button">응답 받아오기</button></div>
  ${DEMO ? '<div class="demo noprint">체험판입니다. 이 브라우저에만 저장되고 서버에는 올라가지 않습니다. 학부모·위원·담임 링크도 이 브라우저 안에서 눌러 볼 수 있습니다. <button class="btn xs" data-a="demoReset" type="button">처음 상태로</button></div>' : ''}
  <nav class="tabs noprint" aria-label="메뉴">${TABS.map(([k, t]) => `<a href="#" data-a="go" data-v="${k}" ${TAB === k ? 'aria-current="page"' : ''}>${t}${badge[k] ? `<b>${badge[k]}</b>` : ''}</a>`).join('')}</nav>
  <main id="view">${(VIEWS[TAB] || VIEWS.todo)()}</main>${FOOT}`;
  window.scrollTo(0, y);
  afterRender();
}
function afterRender() { $$('[data-qr]').forEach(el => { if (el.dataset.done) return; el.dataset.done = 1; el.appendChild(qrCanvas(el.dataset.qr, 5)); }); }
function go(t) { TAB = t; LS.set('gb.tab', t); render(); window.scrollTo(0, 0); }
ACT.go = el => go(el.dataset.v);
ACT.sync = () => sync(false);
ACT.demoReset = async () => { if (!await confirmBox('체험판을 처음 상태로', '체험판에서 바꾼 내용이 모두 지워지고 예시 자료로 돌아갑니다.', '처음으로', 'alt')) return; LS.del(DEMO_KEY); LS.del('gb.rooms'); location.href = BASE + '?demo=1'; };

/* 입력칸 연결: data-b="경로" (예: vendor.n, students.#s123.name) */
function setPath(obj, path, val) {
  const parts = path.split('.'); let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    let p = parts[i];
    if (p[0] === '#') { o = o.find(x => x.id === p.slice(1)); }
    else { if (o[p] == null) o[p] = /^\d+$/.test(parts[i + 1]) ? [] : {}; o = o[p]; }
    if (!o) return;
  }
  const last = parts[parts.length - 1]; o[last] = val;
}
function getPath(obj, path) { let o = obj; for (const p of path.split('.')) { if (o == null) return undefined; o = p[0] === '#' ? o.find(x => x.id === p.slice(1)) : o[p]; } return o; }
document.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'); if (!a) return;
  if (a.tagName === 'A') e.preventDefault();
  const f = ACT[a.dataset.a]; if (f) f(a, e);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.b && S) {
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.dataset.num ? (el.value === '' ? '' : num(el.value)) : el.value;
    setPath(S, el.dataset.b, v); save(!!el.dataset.r);
  }
  if (el.dataset.c && ACT[el.dataset.c]) ACT[el.dataset.c](el, e);
});
const inp = (path, opt = {}) => { const v = getPath(S, path); return `<input type="${opt.type || 'text'}" data-b="${path}" ${opt.r ? 'data-r="1"' : ''} ${opt.n ? 'data-num="1" inputmode="numeric"' : ''} value="${esc(v ?? '')}" ${opt.ph ? `placeholder="${esc(opt.ph)}"` : ''} ${opt.id ? `id="${opt.id}"` : ''} aria-label="${esc(opt.label || opt.ph || path)}">`; };
const sel = (path, opts, opt = {}) => { const v = getPath(S, path) ?? ''; return `<select data-b="${path}" ${opt.r ? 'data-r="1"' : ''} aria-label="${esc(opt.label || path)}">${opts.map(o => { const [val, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`; };
const chk = (path, label, opt = {}) => `<label class="chk"><input type="checkbox" data-b="${path}" ${opt.r !== false ? 'data-r="1"' : ''} ${getPath(S, path) ? 'checked' : ''}>${label}</label>`;
const field = (label, html, hint) => `<div><label class="f">${label}${hint ? ` <span>${hint}</span>` : ''}</label>${html}</div>`;

/* ───────── 처음 화면(학교 만들기·열기) ───────── */
function homeScreen(err) {
  const rooms = myRooms();
  const y = new Date().getMonth() >= 6 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  $('#app').innerHTML = `
  <div class="top">${LOGO}<h1>도디쌤의 교복 핏체크<small>교복 담당교사의 1년을 한 화면에</small></h1></div>
  ${err ? `<div class="note w">${esc(err)}</div>` : ''}
  <div class="g2">
   <div class="card hl"><h2>우리 학교 교복 핏체크 만들기</h2>
    <p class="sm mu">학교 이름과 학년도만 넣으면 계획서 16단계 일정이 깔립니다. 만든 뒤 나오는 <b>관리 링크</b>가 열쇠입니다. 즐겨찾기해 두세요.</p>
    <div class="g2">${`<div><label class="f" for="nsch">학교 이름</label><input type="text" id="nsch" placeholder="예: 곡선중학교"></div><div><label class="f" for="nyr">신입생 학년도</label><input type="number" id="nyr" value="${y}"></div>`}</div>
    <div class="row" style="margin-top:12px"><button class="btn pri" data-a="mk" type="button">만들기</button></div></div>
   <div class="card"><h2>이미 만든 핏체크 열기</h2>
    ${rooms.length ? rooms.map(r => `<div class="row" style="margin-bottom:8px"><button class="btn s" data-a="openSaved" data-c2="${esc(r.code)}" type="button">${esc(r.school || r.code)} · ${esc(r.year)}학년도</button></div>`).join('') : '<p class="sm mu">이 기기에서 연 적이 없습니다.</p>'}
    <label class="f" for="olink" style="margin-top:10px">관리 링크 붙여넣기</label><input type="text" id="olink" placeholder="https://…#t=…">
    <div class="row" style="margin-top:8px"><button class="btn s" data-a="openLink" type="button">열기</button></div></div>
  </div>
  <div class="card flat"><h3>처음이면 체험판부터</h3><p class="sm">곡선중 계획서 기준 예시 자료(신입생 85명, 위원 8명, 견본 3개)가 들어 있는 체험판에서 메뉴를 먼저 눌러 보세요.</p><a class="btn s" href="${BASE}?demo=1">체험판 열기</a></div>
  ${FOOT}`;
}
ACT.mk = async () => {
  const school = $('#nsch').value.trim(), year = num($('#nyr').value);
  if (!school) return toast('학교 이름을 넣어 주세요');
  if (year < 2020 || year > 2100) return toast('학년도를 확인해 주세요');
  try { await createRoom(school, year); TAB = 'todo'; render(); toast('만들었습니다. 관리 링크를 설정에서 꼭 보관해 주세요', 4500); } catch (e) { toast(e.message, 4000); }
};
ACT.openSaved = async el => { const r = myRooms().find(x => x.code === el.dataset.c2); if (r) location.hash = 't=' + r.code + '.' + r.secret; };
ACT.openLink = () => { const v = $('#olink').value.trim(); const m = v.match(/#t=([A-Z0-9]+)\.([\w-]+)/); if (!m) return toast('관리 링크가 아닙니다. #t= 가 들어 있는 링크를 붙여넣어 주세요'); location.hash = 't=' + m[1] + '.' + m[2]; };

/* ───────── 올해 할 일 ───────── */
VIEWS.todo = () => {
  const st = S.steps.slice().sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const main = S.steps.filter(s => s.no);
  const doneN = main.filter(s => s.done).length;
  const next = st.filter(s => !s.done).slice(0, 5);
  const a = active(), tg = target();
  const meas = tg.filter(s => s.meas).length, rw = tg.filter(s => s.rcv && s.rcv.w).length;
  const notYet = a.filter(s => !s.apply || (isApply(s) && !consentOk(s))).length;
  return `
  <div class="stats">
   <div class="stat"><b>${a.length}</b><span>신입생(전출 제외)</span></div>
   <div class="stat"><b>${a.filter(isApply).length}</b><span>지원 희망</span></div>
   <div class="stat ${notYet ? 'hot' : ''}"><b>${notYet}</b><span>신청·동의 덜 됨</span></div>
   <div class="stat"><b>${meas}/${tg.length}</b><span>치수 측정</span></div>
   <div class="stat"><b>${rw}/${tg.length}</b><span>동복 수령</span></div>
  </div>
  <div class="card">
   <div class="step-h"><h2>지금 할 일</h2><span class="mu sm">16단계 중 ${doneN}단계 끝</span></div>
   <div class="prog">${main.map(s => `<i class="${s.done ? 'd' : next[0] && next[0].id === s.id ? 'n' : ''}" title="${esc(s.t)}"></i>`).join('')}</div>
   ${next.length ? `<div class="tbl" style="margin-top:10px"><table><tbody>${next.map(s => `<tr class="${s.due && dday(s.due) < 0 ? 'late' : ''}"><td style="width:72px"><span class="dd ${s.due && dday(s.due) < 0 ? 'late' : ''}">${ddTxt(s.due)}</span></td><td><b>${s.no ? s.no + '. ' : ''}${esc(s.t)}</b>${s.tip ? `<div class="xs mu">${esc(s.tip)}</div>` : ''}</td><td class="hide-m xs mu">${esc(s.who)}</td><td style="text-align:right;white-space:nowrap">${s.menu ? `<button class="btn xs" data-a="go" data-v="${s.menu}" type="button">열기</button> ` : ''}${s.doc ? `<button class="btn xs" data-a="docOpen" data-d="${s.doc}" type="button">문서</button> ` : ''}<button class="btn xs ok" data-a="stepDone" data-id="${s.id}" type="button">끝</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="mu">모든 단계를 마쳤습니다. 설정에서 다음 학년도로 넘길 수 있습니다.</p>'}
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">학교주관구매 기본 일정</h2><span class="sp"></span><button class="btn s" data-a="icsOut" type="button">달력 파일(.ics)</button><button class="btn s" data-a="docOpen" data-d="sched" type="button">일정표 문서</button></div>
   <p class="sm mu" style="margin-top:6px">계획서의 "○월 중"은 그달 말일로 깔아 두었습니다. 날짜를 바꾸면 할 일 순서와 D-day가 따라 바뀝니다.</p>
   <div class="tbl"><table><thead><tr><th class="c">단계</th><th>추진 내용</th><th class="hide-m">주체</th><th>기한</th><th class="c">끝</th><th></th></tr></thead><tbody>
   ${S.steps.slice().sort((a, b) => (a.no || 99) - (b.no || 99) || (a.due || '').localeCompare(b.due || '')).map(s => `<tr class="${s.done ? 'done' : s.due && dday(s.due) < 0 ? 'late' : ''}"><td class="c">${s.no || '수시'}</td><td><span class="tt">${s.no ? esc(s.t) : `<input type="text" data-b="steps.#${s.id}.t" value="${esc(s.t)}" aria-label="할 일">`}</span></td><td class="hide-m xs">${s.no ? esc(s.who) : `<input type="text" data-b="steps.#${s.id}.who" value="${esc(s.who)}" aria-label="주체">`}</td><td style="width:150px"><input type="date" data-b="steps.#${s.id}.due" data-r="1" value="${esc(s.due)}" aria-label="기한"></td><td class="c"><input type="checkbox" data-b="steps.#${s.id}.done" data-r="1" ${s.done ? 'checked' : ''} aria-label="끝"></td><td style="white-space:nowrap">${s.menu ? `<button class="btn xs" data-a="go" data-v="${s.menu}" type="button">열기</button>` : ''}${!s.no ? `<button class="btn xs danger" data-a="stepDel" data-id="${s.id}" type="button">지우기</button>` : ''}</td></tr>`).join('')}
   </tbody></table></div>
   <div class="row" style="margin-top:10px"><button class="btn s" data-a="stepAdd" type="button">수시 업무 더하기</button><span class="xs mu">예: 2차 예산 소요액 신청, 임시 위원회, 전입생 교복 지원</span></div>
  </div>`;
};
ACT.stepDone = el => { const s = S.steps.find(x => x.id === el.dataset.id); if (s) { s.done = true; save(true); toast('끝낸 일로 표시했습니다'); } };
ACT.stepAdd = () => { S.steps.push({ id: 'x' + rid(6), no: 0, t: '새 업무', who: '교복담당', due: today(), done: false }); save(true); };
ACT.stepDel = el => { S.steps = S.steps.filter(s => s.id !== el.dataset.id); save(true); };
ACT.icsOut = () => {
  const z = n => String(n).padStart(2, '0'), now = new Date(), stamp = `${now.getUTCFullYear()}${z(now.getUTCMonth() + 1)}${z(now.getUTCDate())}T000000Z`;
  const fx = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//dodi//gyobok//KO', 'CALSCALE:GREGORIAN'];
  S.steps.filter(s => s.due).forEach(s => { const d = s.due.replace(/-/g, ''); const e = ymd(new Date(pd(s.due).getTime() + 864e5)).replace(/-/g, ''); L.push('BEGIN:VEVENT', `UID:${s.id}-${S.year}@gyobok`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${e}`, `SUMMARY:${fx('[교복] ' + s.t)}`, `DESCRIPTION:${fx(s.who + (s.tip ? ' · ' + s.tip : ''))}`, 'END:VEVENT'); });
  L.push('END:VCALENDAR'); download(`교복업무일정_${S.year}.ics`, L.join('\r\n'), 'text/calendar;charset=utf-8'); toast('달력 파일을 저장했습니다. 구글·네이버 달력에서 가져오기 하세요');
};

/* ───────── 위원회 ───────── */
const ROLES = ['위원장', '부위원장', '위원', '간사'], MKIND = ['교감', '교사', '학부모', '학생'];
function comCheck() {
  const ms = S.members.filter(m => m.role !== '간사');
  const stu = ms.filter(m => m.kind === '학생').length;
  const ratio = ms.length ? stu / ms.length : 0;
  return { n: ms.length, stu, ratio, head: S.members.some(m => m.role === '위원장'), conf: S.members.filter(m => m.kind !== '학생' && m.role !== '간사' && !m.conf).length };
}
VIEWS.com = () => {
  const c = comCheck();
  const mt = S.meetings.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `
  <div class="card">
   <div class="row"><h2 style="margin:0">교복선정위원회 명부</h2><span class="sp"></span><button class="btn s" data-a="memAdd" type="button">위원 더하기</button><button class="btn s" data-a="docOpen" data-d="members" type="button">명부 문서</button></div>
   <div class="row" style="margin:10px 0">
    <span class="pill ${c.n === 8 ? 'ok' : 'y'}">위원 ${c.n}명${c.n === 8 ? '' : ' (규정 8명)'}</span>
    <span class="pill ${c.ratio >= .5 ? 'ok' : 'no'}">학생 ${c.stu}명 · ${Math.round(c.ratio * 100)}% ${c.ratio >= .5 ? '충족' : '50% 미만'}</span>
    <span class="pill ${c.head ? 'ok' : 'no'}">${c.head ? '위원장 있음' : '위원장 없음'}</span>
    <span class="pill ${c.conf ? 'no' : 'ok'}">이해관계 확인서 ${c.conf ? c.conf + '명 미제출' : '모두 받음'}</span>
   </div>
   ${S.members.length ? `<div class="tbl"><table class="memtbl"><thead><tr><th>직책</th><th>이름</th><th>구분</th><th class="hide-m">소속·비고</th><th class="c">확인서</th><th class="c">심사</th><th></th></tr></thead><tbody>
   ${S.members.map(m => `<tr><td class="m-role">${sel(`members.#${m.id}.role`, ROLES, { r: 1, label: '직책' })}</td><td class="m-name">${inp(`members.#${m.id}.name`, { ph: '이름', label: '이름' })}</td><td class="m-kind">${sel(`members.#${m.id}.kind`, MKIND, { r: 1, label: '구분' })}</td><td class="hide-m m-pos">${inp(`members.#${m.id}.pos`, { ph: '예: 학부모(1-3), 학생(3-1)', label: '소속' })}</td><td class="c m-conf"><label class="mconf"><input type="checkbox" data-b="members.#${m.id}.conf" data-r="1" ${m.conf ? 'checked' : ''} aria-label="확인서"><span class="m-only">확인서</span></label></td><td class="c m-link">${m.role === '간사' ? '<span class="xs mu">간사</span>' : `<button class="btn xs" data-a="judgeQr" data-id="${m.id}" type="button">링크</button>`}</td><td class="m-del"><button class="btn xs danger" data-a="memDel" data-id="${m.id}" type="button">빼기</button></td></tr>`).join('')}
   </tbody></table></div>` : '<p class="mu">아직 위원이 없습니다. "위원 더하기"를 누르거나 아래에 한꺼번에 붙여넣으세요.</p>'}
   <details style="margin-top:10px"><summary class="sm">한꺼번에 붙여넣기</summary>
    <p class="xs mu">한 줄에 한 명: 직책 이름 구분 비고. 예) 위원장 이OO 교감 / 위원 박OO 학부모 1-3 / 위원 이OO 학생 3-1</p>
    <textarea id="mempaste"></textarea><div class="row" style="margin-top:6px"><button class="btn s" data-a="memPaste" type="button">명부에 넣기</button></div></details>
   <p class="xs mu" style="margin-top:8px">운영 규정: 학부모 2·학생대표 4(학생 50% 이상)·교사 2, 교감이 당연직 위원장, 부위원장은 호선, 임기 1년. 간사는 교복 담당교사. 교복 업계 이해관계자는 위원이 될 수 없어 후보자에게 확인서를 받습니다.</p>
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">회의·협의록</h2><span class="sp"></span><button class="btn s pri" data-a="mtAdd" type="button">회의 열기</button></div>
   <p class="sm mu" style="margin-top:6px">정기회는 입찰 공고 전·후 연 2회, 품질 심사·가격·A/S·하자 등 협의할 일이 있으면 임시회. 재적 과반 출석에 출석 과반 찬성으로 의결하고 협의록을 학교장에게 서면 보고합니다.</p>
   ${mt.length ? mt.map(m => meetingCard(m)).join('') : '<p class="mu">아직 기록한 회의가 없습니다.</p>'}
  </div>`;
};
function meetingCard(m) {
  const n = S.members.filter(x => x.role !== '간사').length, at = (m.att || []).filter(id => S.members.some(x => x.id === id && x.role !== '간사')).length;
  const ok = at > n / 2;
  if (!m.edit) return `<div class="card flat" style="margin:10px 0 0"><div class="row"><b>제${m.no}회</b><span>${fdl(m.date)}</span><span class="pill ${ok ? 'ok' : 'no'}">출석 ${at}/${n}</span><span class="sm mu">${esc((m.agenda || '').split('\n')[0])}</span><span class="sp"></span><button class="btn xs" data-a="mtEdit" data-id="${m.id}" type="button">고치기</button><button class="btn xs" data-a="mtCall" data-id="${m.id}" type="button">소집 문자</button><button class="btn xs pri" data-a="docOpen" data-d="minutes" data-id="${m.id}" type="button">협의록</button></div></div>`;
  return `<div class="card hl" style="margin:10px 0 0">
   <div class="g3">${field('회차', `<input type="number" data-b="meetings.#${m.id}.no" value="${esc(m.no)}">`)}${field('날짜', `<input type="date" data-b="meetings.#${m.id}.date" value="${esc(m.date)}">`)}${field('시작', `<input type="time" data-b="meetings.#${m.id}.s" value="${esc(m.s)}">`)}${field('끝', `<input type="time" data-b="meetings.#${m.id}.e" value="${esc(m.e)}">`)}${field('장소', `<input type="text" data-b="meetings.#${m.id}.place" value="${esc(m.place)}" placeholder="예: 교무실 협의실">`)}</div>
   <div style="margin-top:10px">${field('회의 주제(안건)', `<textarea data-b="meetings.#${m.id}.agenda" placeholder="한 줄에 하나씩">${esc(m.agenda)}</textarea>`, '한 줄에 하나')}</div>
   <label class="f" style="margin-top:10px">참석 위원 <span>(출석 ${at}/${n}, ${ok ? '개회 성원' : '과반 미달'})</span></label>
   <div>${S.members.map(x => `<label class="chk"><input type="checkbox" data-a="mtAtt" data-id="${m.id}" data-m="${x.id}" ${(m.att || []).includes(x.id) ? 'checked' : ''}>${esc(x.name || '(이름)')} <span class="xs mu">${esc(x.role)}·${esc(x.kind)}</span></label>`).join('')}</div>
   <div class="g2" style="margin-top:10px">${field('회의 내용', `<textarea data-b="meetings.#${m.id}.body" style="min-height:140px" placeholder="논의한 내용을 메모하듯 적으세요">${esc(m.body)}</textarea>`)}${field('협의 결과', `<textarea data-b="meetings.#${m.id}.result" style="min-height:140px" placeholder="결정된 내용, 의결 결과(찬성 ○명) 등">${esc(m.result)}</textarea>`)}</div>
   <div class="row end" style="margin-top:10px"><button class="btn s danger" data-a="mtDel" data-id="${m.id}" type="button">지우기</button><button class="btn s" data-a="mtCall" data-id="${m.id}" type="button">소집 문자 복사</button><button class="btn s" data-a="docOpen" data-d="minutes" data-id="${m.id}" type="button">협의록</button><button class="btn s" data-a="docOpen" data-d="report" data-id="${m.id}" type="button">학교장 보고</button><button class="btn s pri" data-a="mtEdit" data-id="${m.id}" type="button">다 적었어요</button></div>
  </div>`;
}
ACT.memAdd = () => { S.members.push({ id: 'm' + rid(6), role: '위원', name: '', kind: '학부모', pos: '', conf: false, tok: rid(10) }); save(true); };
ACT.memDel = async el => { const m = S.members.find(x => x.id === el.dataset.id); if (!await confirmBox('위원 빼기', `${esc(m.name || '이 위원')}을 명부에서 뺍니다. 이 위원의 심사 링크도 더 쓸 수 없습니다.`, '빼기', 'alt')) return; S.members = S.members.filter(x => x.id !== el.dataset.id); save(true); };
ACT.memPaste = () => {
  const lines = $('#mempaste').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean); let n = 0;
  lines.forEach(l => { const t = l.split(/[\t,]+|\s+/); const role = ROLES.find(r => t.includes(r)) || '위원'; const kind = MKIND.find(k => t.some(x => x.startsWith(k))) || (/교사|부장/.test(l) ? '교사' : '학부모'); const name = t.find(x => /^[가-힣]{2,4}$|^[가-힣]O{1,2}$|^[가-힣]○{1,2}$/i.test(x) && !ROLES.includes(x) && !MKIND.includes(x)) || ''; const pos = l.replace(role, '').replace(name, '').trim(); S.members.push({ id: 'm' + rid(6), role, name, kind, pos, conf: false, tok: rid(10) }); n++; });
  save(true); toast(`${n}명을 넣었습니다. 구분과 직책을 확인해 주세요`);
};
ACT.mtAdd = () => { const no = S.meetings.reduce((a, m) => Math.max(a, num(m.no)), 0) + 1; S.meetings.push({ id: 'mt' + rid(6), no, date: today(), s: '15:30', e: '16:30', place: '', agenda: '', att: S.members.map(m => m.id), body: '', result: '', edit: true }); save(true); };
ACT.mtEdit = el => { const m = S.meetings.find(x => x.id === el.dataset.id); m.edit = !m.edit; save(true); };
ACT.mtDel = async el => { if (!await confirmBox('회의 기록 지우기', '이 회의 기록을 지웁니다.', '지우기', 'alt')) return; S.meetings = S.meetings.filter(x => x.id !== el.dataset.id); save(true); };
ACT.mtAtt = el => { const m = S.meetings.find(x => x.id === el.dataset.id); m.att = m.att || []; if (el.checked) { if (!m.att.includes(el.dataset.m)) m.att.push(el.dataset.m); } else m.att = m.att.filter(x => x !== el.dataset.m); save(true); };
ACT.mtCall = el => { const m = S.meetings.find(x => x.id === el.dataset.id); const ag = (m.agenda || '').split('\n').filter(Boolean); copy(`[${S.school} 교복선정위원회 소집 안내]\n안녕하세요. ${S.school} 교복선정위원회 제${m.no}회 회의를 아래와 같이 엽니다.\n- 일시: ${fdl(m.date)} ${m.s || ''}${m.e ? '~' + m.e : ''}\n- 장소: ${m.place || '(장소)'}\n- 안건: ${ag.length ? ag.map((a, i) => (ag.length > 1 ? (i + 1) + ') ' : '') + a).join(' ') : '(안건)'}\n바쁘시더라도 참석 부탁드립니다. 참석이 어려우시면 미리 알려 주세요.\n${S.school} 교복 담당 ${S.teacher || ''} 드림`, '소집 안내 문자를 복사했습니다'); };
ACT.judgeQr = el => { const m = S.members.find(x => x.id === el.dataset.id); if (!m.tok) { m.tok = rid(10); save(); } const url = judgeLink(m); dlg(`<h3>${esc(m.name || '위원')} 위원 심사 링크</h3><p class="sm mu">이 위원만 쓰는 링크입니다. 휴대폰으로 QR을 찍으면 채점 화면이 열리고, 다른 위원 점수는 보이지 않습니다. 업체 선정 심사 메뉴에서 "채점 받기"를 켜야 채점할 수 있습니다.</p><div class="qrbox" data-qr="${esc(url)}" style="text-align:center"></div><p class="xs mono" style="word-break:break-all">${esc(url)}</p>`, [{ t: '링크 복사', val: () => { copy(url); return false; } }, { t: '닫기', cls: 'pri', val: true }]); setTimeout(afterRender, 30); };

/* ───────── 업체 선정 심사 ───────── */
let RD = 'ru';
const curRound = () => S.rounds.find(r => r.id === RD) || S.rounds[0];
const judgesOf = () => S.members.filter(m => m.role !== '간사');
function subjOf(r, m, smp) {
  const man = r.manual && r.manual[m.id] && r.manual[m.id][smp];
  if (man !== undefined && man !== '' && man !== null) return { v: num(man), src: '수기' };
  const sc = S.scores[r.id] && S.scores[r.id][m.tok]; if (!sc || !sc.sc || !sc.sc[smp]) return null;
  const crit = CRIT[r.type].subj; const o = sc.sc[smp]; if (crit.some(c => o[c.k] === undefined || o[c.k] === null || o[c.k] === '')) return null;
  return { v: crit.reduce((a, c) => a + num(o[c.k]), 0), src: '휴대폰' };
}
function trimAvg(arr) { if (!arr.length) return null; if (arr.length < 3) return arr.reduce((a, b) => a + b, 0) / arr.length; const s = arr.slice().sort((a, b) => a - b); s.shift(); s.pop(); return s.reduce((a, b) => a + b, 0) / s.length; }
function roundResult(r) {
  const js = judgesOf();
  return r.samples.map(smp => {
    const vals = js.map(m => subjOf(r, m, smp)).filter(Boolean).map(x => x.v);
    const avg = trimAvg(vals);
    const o = (r.obj && r.obj[smp]) || {};
    const objT = CRIT[r.type].obj.reduce((a, c) => a + (o[c.k] === undefined || o[c.k] === '' ? 0 : num(o[c.k])), 0);
    const objDone = CRIT[r.type].obj.every(c => o[c.k] !== undefined && o[c.k] !== '');
    const a = (r.adj && r.adj[smp]) || {};
    const satScore = r.sat && r.sat[smp];
    const sa = satAdj(r.type, satScore === '' || satScore == null ? null : num(satScore));
    const out = a.mix === 'X';
    const adjT = sa + (num(a.buy) || 0) + (num(a.cart) || 0) + (a.mix && a.mix !== 'X' ? num(a.mix) : 0);
    const total = avg == null ? null : r1(objT + avg + adjT);
    return { smp, n: vals.length, vals, avg, objT, objDone, adjT, sa, total, out, pass: !out && total != null && total >= 80 };
  });
}
VIEWS.judge = () => {
  const r = curRound(); const crit = CRIT[r.type]; const js = judgesOf(); const res = roundResult(r);
  const submitted = js.filter(m => r.samples.every(s => subjOf(r, m, s))).length;
  return `
  <div class="row" style="margin-bottom:12px"><div class="seg">${S.rounds.map(x => `<button class="${x.id === r.id ? 'on' : ''}" data-a="rdPick" data-id="${x.id}" type="button">${esc(x.title)} 심사</button>`).join('')}</div><span class="sp"></span><button class="btn s" data-a="sync" type="button">채점 받아오기</button><button class="btn s pri" data-a="docOpen" data-d="judge" type="button">종합일람표</button></div>
  <div class="card">
   <div class="row"><h2 style="margin:0">${esc(r.title)} 규격 심사(1단계)</h2><span class="sp"></span>${chk(`rounds.#${r.id}.open`, r.open ? '<b>채점 받는 중</b>' : '채점 받기 켜기')}</div>
   <div class="g2" style="margin-top:8px">${field('견본 이름', `<input type="text" value="${esc(r.samples.join(', '))}" data-c="rdSamples" aria-label="견본">`, '쉼표로 구분. 블라인드라 업체명 대신 A, B, C')}
   <div class="note" style="margin:0">객관 ${crit.obj.reduce((a, c) => a + c.g[0][0], 0)}점은 계약담당이 서류로, 주관 ${crit.subj.reduce((a, c) => a + c.g[0][0], 0)}점은 위원이 휴대폰으로 비밀 채점합니다. 위원 점수 중 최고·최저를 하나씩 빼고 평균하며, 합계 80점 이상이 적격입니다.</div></div>
  </div>
  <div class="card">
   <div class="row"><h3 style="margin:0">위원 채점 현황</h3><span class="pill ${submitted === js.length && js.length ? 'ok' : 'y'}">${submitted}/${js.length}명 제출</span><span class="sp"></span><button class="btn s" data-a="judgeSheet" type="button">위원 QR 한 장에 인쇄</button></div>
   ${js.length ? `<div class="tbl" style="margin-top:8px"><table><thead><tr><th>위원</th>${r.samples.map(s => `<th class="c">견본 ${esc(s)}</th>`).join('')}<th class="c">링크</th></tr></thead><tbody>
   ${js.map(m => `<tr><td><b>${esc(m.name || '(이름)')}</b> <span class="xs mu">${esc(m.kind)}</span></td>${r.samples.map(s => { const v = subjOf(r, m, s); const man = r.manual && r.manual[m.id] ? r.manual[m.id][s] : ''; return `<td class="c">${v && v.src === '휴대폰' ? `<b>${v.v}</b>` : `<input type="number" style="width:76px" value="${esc(man ?? '')}" data-c="rdManual" data-m="${m.id}" data-s="${esc(s)}" placeholder="수기" aria-label="수기 점수">`}</td>`; }).join('')}<td class="c"><button class="btn xs" data-a="judgeQr" data-id="${m.id}" type="button">QR</button></td></tr>`).join('')}
   </tbody></table></div><p class="xs mu" style="margin-top:6px">종이 평가표로 받은 위원은 칸에 주관 점수 합계를 직접 적으면 됩니다. 휴대폰으로 낸 점수는 굵게 보입니다.</p>` : '<p class="mu">위원회 메뉴에서 위원을 먼저 넣어 주세요.</p>'}
  </div>
  <div class="card">
   <h3>객관적 평가 · 가감점 <span class="xs mu">(계약담당 입력)</span></h3>
   <div class="tbl"><table><thead><tr><th>항목</th>${r.samples.map(s => `<th>견본 ${esc(s)}</th>`).join('')}</tr></thead><tbody>
   ${crit.obj.map(c => `<tr><td>${esc(c.t)} <span class="xs mu">${c.g[0][0]}점</span></td>${r.samples.map(s => `<td>${gradeSel(`rounds.#${r.id}.obj.${s}.${c.k}`, c.g)}</td>`).join('')}</tr>`).join('')}
   <tr><td>우리 학교 만족도 점수<br><span class="xs mu">최근 납품 업체만, 100점 환산</span></td>${r.samples.map(s => `<td><input type="number" data-b="rounds.#${r.id}.sat.${s}" data-r="1" value="${esc((r.sat || {})[s] ?? '')}" placeholder="해당 없음" aria-label="만족도"></td>`).join('')}</tr>
   ${ADJ.map(c => `<tr><td>${esc(c.t)}</td>${r.samples.map(s => `<td>${gradeSel(`rounds.#${r.id}.adj.${s}.${c.k}`, c.g, '0')}</td>`).join('')}</tr>`).join('')}
   </tbody></table></div>
   ${S.hist.length ? `<p class="xs mu" style="margin-top:6px">지난 만족도: ${S.hist.map(h => `${h.year}학년도 ${esc(h.vendor || '')} ${h.score}점`).join(' · ')}</p>` : ''}
  </div>
  <div class="card">
   <h3>결과</h3>
   <div class="tbl"><table><thead><tr><th>견본</th><th class="n">채점 위원</th><th class="n">주관(최고·최저 제외 평균)</th><th class="n">객관</th><th class="n">가감</th><th class="n">합계</th><th class="c">판정</th></tr></thead><tbody>
   ${res.map(x => `<tr><td><b>${esc(x.smp)}</b></td><td class="n">${x.n}</td><td class="n">${x.avg == null ? '-' : r1(x.avg)}</td><td class="n">${x.objT}${x.objDone ? '' : ' <span class="xs mu">(덜 넣음)</span>'}</td><td class="n">${x.adjT > 0 ? '+' : ''}${x.adjT}</td><td class="n"><b>${x.total ?? '-'}</b></td><td class="c">${x.out ? '<span class="pill no">부적격</span>' : x.total == null ? '<span class="pill">대기</span>' : x.pass ? '<span class="pill ok">적격</span>' : '<span class="pill no">부적격</span>'}</td></tr>`).join('')}
   </tbody></table></div>
   <p class="xs mu" style="margin-top:6px">적격 업체만 2단계 가격 입찰(G2B 최저가)로 갑니다. 낙찰 업체와 단가는 설정에 넣어 두세요.</p>
  </div>`;
};
function gradeSel(path, g, def) { const v = getPath(S, path); const cur = v === undefined || v === null ? (def ?? '') : String(v); return `<select data-b="${path}" data-r="1" aria-label="등급"><option value="" ${cur === '' ? 'selected' : ''}>선택</option>${g.map(([p, t]) => `<option value="${p}" ${cur === String(p) ? 'selected' : ''}>${p === 'X' ? '부적격' : p + '점'} · ${esc(t)}</option>`).join('')}</select>`; }
ACT.rdPick = el => { RD = el.dataset.id; render(); };
ACT.rdSamples = el => { const r = curRound(); const a = el.value.split(/[,\s]+/).map(s => s.trim().replace(/[.#/]/g, '')).filter(Boolean); if (!a.length) return; r.samples = Array.from(new Set(a)); save(true); };
ACT.rdManual = el => { const r = curRound(); r.manual = r.manual || {}; r.manual[el.dataset.m] = r.manual[el.dataset.m] || {}; r.manual[el.dataset.m][el.dataset.s] = el.value === '' ? '' : num(el.value); save(true); };
ACT.judgeSheet = () => { const js = judgesOf(); js.forEach(m => { if (!m.tok) m.tok = rid(10); }); save(); printHtml('위원 심사 링크', `<h2 style="text-align:center">${esc(S.school)} 교복선정위원회 규격 심사 채점 링크</h2><p style="text-align:center">휴대폰 카메라로 자기 이름의 QR을 찍으세요. 다른 위원의 점수는 보이지 않습니다.</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${js.map(m => `<div style="border:1px dashed #999;padding:10px;text-align:center;break-inside:avoid"><img src="${qrUrl(judgeLink(m), 4)}" style="width:130px;height:130px"><div style="font-weight:700">${esc(m.name || '위원')}</div><div style="font-size:12px;color:#555">${esc(m.role)} · ${esc(m.kind)}</div></div>`).join('')}</div>`); };

/* ───────── 신입생 명단 ───────── */
let FIL = 'all', Q = '';
const FILTERS = [['all', '전체'], ['none', '신청 안 냄'], ['nocon', '동의 덜 됨'], ['yes', '지원 희망'], ['no', '비희망·전학'], ['nomeas', '측정 안 함'], ['warn', '확인 필요'], ['left', '전출']];
function filtered() {
  let a = FIL === 'left' ? S.students.filter(s => s.left) : active();
  const f = { none: s => !s.apply, nocon: s => isApply(s) && !consentOk(s), yes: isApply, no: s => s.apply === '비희망' || s.apply === '전학예정', nomeas: s => isApply(s) && consentOk(s) && !s.meas, warn: s => !!s.warn }[FIL];
  if (f) a = a.filter(f);
  if (Q) a = a.filter(s => (s.name || '').includes(Q) || (s.no || '').includes(Q));
  return a.sort(byNum);
}
VIEWS.stu = () => {
  const a = active(), list = filtered();
  const days = daysBetween(S.measure.from, S.measure.to), wk = days.some(d => [0, 6].includes(pd(d).getDay()));
  const cnt = k => ({ none: a.filter(s => !s.apply).length, nocon: a.filter(s => isApply(s) && !consentOk(s)).length, nomeas: target().filter(s => !s.meas).length, warn: a.filter(s => s.warn).length })[k];
  return `
  <div class="stats">
   <div class="stat"><b>${a.length}</b><span>신입생</span></div><div class="stat"><b>${a.filter(isApply).length}</b><span>지원 희망</span></div>
   <div class="stat"><b>${a.filter(s => s.apply === '비희망').length}</b><span>비희망</span></div><div class="stat"><b>${a.filter(s => s.apply === '전학예정').length}</b><span>전학 예정</span></div>
   <div class="stat ${cnt('none') ? 'hot' : ''}"><b>${cnt('none')}</b><span>신청서 안 냄</span></div><div class="stat"><b>${target().length}</b><span>지급 대상(동의 완료)</span></div>
  </div>
  ${S.students.length ? '' : `<div class="card hl"><h2>신입생 명단부터 넣어 주세요</h2><p class="sm">나이스나 배정 명단 엑셀에서 반·번호·이름·성별 칸을 복사해 그대로 붙여넣으면 됩니다. 반 편성 전이면 배정번호와 이름만 넣어도 됩니다.</p></div>`}
  <div class="card">
   <div class="row"><h2 style="margin:0">명단</h2><span class="sp"></span><button class="btn s" data-a="stuPasteOpen" type="button">명단 붙여넣기</button><button class="btn s" data-a="stuAdd" type="button">전입생 더하기</button><button class="btn s" data-a="slips" type="button">가정 QR 쪽지 인쇄</button><button class="btn s" data-a="parentMsg" type="button">학부모 안내 문구</button></div>
   <div class="row" style="margin:10px 0">${FILTERS.map(([k, t]) => `<button class="chip ${FIL === k ? 'on' : ''}" data-a="fil" data-v="${k}" type="button">${t}${cnt(k) ? ' ' + cnt(k) : ''}</button>`).join('')}<span class="sp"></span><input type="text" id="qsearch" value="${esc(Q)}" placeholder="이름·배정번호 찾기" style="max-width:200px" aria-label="찾기"></div>
   ${list.length ? `<div class="tbl"><table><thead><tr><th>반</th><th>번호</th><th>이름</th><th class="hide-m">성별</th><th>지원 신청</th><th class="c">수집 동의</th><th class="c">제3자 동의</th><th class="hide-m">하복 선택</th><th class="hide-m">하의</th><th class="c">측정</th><th class="hide-m">사이즈 동/하</th><th></th></tr></thead><tbody>
   ${list.map(s => `<tr ${s.warn ? 'style="background:#FFF7E0"' : ''}>
    <td style="width:62px"><input type="text" data-b="students.#${s.id}.cls" data-r="1" value="${esc(s.cls)}" aria-label="반"></td>
    <td style="width:76px"><input type="text" data-b="students.#${s.id}.num" value="${esc(s.num || s.no)}" aria-label="번호" ${s.no && !s.num ? `data-c="stuNo" data-id="${s.id}"` : ''}></td>
    <td><input type="text" data-b="students.#${s.id}.name" value="${esc(s.name)}" aria-label="이름">${s.warn ? `<div class="xs" style="color:var(--warn)">${esc(s.warn)}</div>` : ''}${s.cIn === 'online' ? '<span class="pill ac" style="margin-top:2px">온라인</span>' : ''}${s.moveIn ? ' <span class="pill y">전입</span>' : ''}</td>
    <td class="hide-m" style="width:68px">${sel(`students.#${s.id}.sex`, [['', '-'], '남', '여'], { label: '성별' })}</td>
    <td style="width:120px">${sel(`students.#${s.id}.apply`, [['', '안 냄'], '희망', '비희망', '전학예정'], { r: 1, label: '신청' })}</td>
    <td class="c"><input type="checkbox" data-b="students.#${s.id}.cA" data-r="1" ${s.cA ? 'checked' : ''} aria-label="수집 동의"></td>
    <td class="c"><input type="checkbox" data-b="students.#${s.id}.cB" data-r="1" ${s.cB ? 'checked' : ''} aria-label="제3자 동의"></td>
    <td class="hide-m" style="width:104px">${sel(`students.#${s.id}.summer`, [['', '-'], '하복', '생활복', '둘 다'], { label: '하복 선택' })}</td>
    <td class="hide-m" style="width:84px">${sel(`students.#${s.id}.bottom`, [['', '-'], '바지', '치마'], { label: '하의' })}</td>
    <td class="c"><input type="checkbox" data-b="students.#${s.id}.meas" data-r="1" ${s.meas ? 'checked' : ''} aria-label="측정"></td>
    <td class="hide-m" style="width:140px"><div class="row" style="gap:4px;flex-wrap:nowrap"><input type="text" data-b="students.#${s.id}.size.w" value="${esc((s.size || {}).w)}" placeholder="동" aria-label="동복 사이즈"><input type="text" data-b="students.#${s.id}.size.s" value="${esc((s.size || {}).s)}" placeholder="하" aria-label="하복 사이즈"></div></td>
    <td><button class="btn xs" data-a="stuMore" data-id="${s.id}" type="button">더보기</button></td></tr>`).join('')}
   </tbody></table></div>` : `<p class="mu">${S.students.length ? '이 조건에 맞는 학생이 없습니다.' : ''}</p>`}
   <p class="xs mu" style="margin-top:6px">종이 신청서는 칸만 눌러 체크하면 되고, 가정 링크로 낸 신청은 "응답 받아오기"를 누르면 저절로 채워집니다(온라인 표시). 두 동의가 모두 있어야 지급 대상이 됩니다.</p>
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">치수 측정 일정</h2><span class="sp"></span><button class="btn s" data-a="measSpread" type="button">반별로 날짜 나누기</button><button class="btn s" data-a="measMsg" type="button">안내 문구 복사</button></div>
   <div class="g3" style="margin-top:8px">${field('시작일', inp('measure.from', { type: 'date', r: 1 }))}${field('끝날', inp('measure.to', { type: 'date', r: 1 }))}${field('장소', inp('measure.place', { ph: '예: 본교 시청각실 / 교복점 매장' }))}${field('시간', inp('measure.time', { ph: '예: 평일 15:00~20:00, 주말 10:00~18:00' }))}</div>
   ${S.measure.from && S.measure.to ? `<div class="row" style="margin-top:8px"><span class="pill ${days.length >= 5 ? 'ok' : 'no'}">${days.length}일 ${days.length >= 5 ? '(5일 이상)' : '(5일 미만: 계약 특수조건 위반)'}</span><span class="pill ${wk ? 'ok' : 'no'}">${wk ? '주말 포함' : '주말 없음'}</span></div>` : ''}
   ${(S.measure.plan || []).length ? `<div class="tbl" style="margin-top:10px"><table><thead><tr><th>날짜</th><th>반</th><th>시간</th><th></th></tr></thead><tbody>${S.measure.plan.map((p, i) => `<tr><td style="width:170px"><input type="date" data-b="measure.plan.${i}.d" value="${esc(p.d)}" aria-label="날짜"></td><td><input type="text" data-b="measure.plan.${i}.cls" value="${esc(p.cls)}" placeholder="예: 1, 2" aria-label="반"></td><td><input type="text" data-b="measure.plan.${i}.t" value="${esc(p.t)}" aria-label="시간"></td><td><button class="btn xs danger" data-a="planDel" data-i="${i}" type="button">빼기</button></td></tr>`).join('')}</tbody></table></div>` : ''}
   <div class="row" style="margin-top:8px"><button class="btn xs" data-a="planAdd" type="button">날짜 줄 더하기</button></div>
   <p class="xs mu" style="margin-top:6px">계약 특수조건: 측정 기간은 주말 포함 최소 5일, 교직원이나 보호자 동반, 공개된 장소, 남학생은 남성이·여학생은 여성이 측정. 동복과 하복 사이즈를 다르게 주문할 수 있습니다.</p>
  </div>`;
};
ACT.fil = el => { FIL = el.dataset.v; render(); };
document.addEventListener('input', e => { if (e.target.id === 'qsearch') { Q = e.target.value.trim(); clearTimeout(document.qh); document.qh = setTimeout(() => { const pos = e.target.selectionStart; render(); const q = $('#qsearch'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }, 300); } });
ACT.stuPasteOpen = async () => {
  const v = await dlg(`<h3>명단 붙여넣기</h3><p class="sm mu">엑셀에서 반·번호·이름·성별(또는 배정번호·이름) 칸을 복사해 붙여넣으세요. 한 줄에 한 명입니다. 이미 있는 학생(같은 반·번호·이름)은 건너뜁니다.</p><textarea id="rp" style="min-height:220px" placeholder="1	1	김민준	남&#10;1	2	이서연	여&#10;또는&#10;2027001	김민준"></textarea>`, [{ t: '그만두기', val: null }, { t: '넣기', cls: 'pri', val: d => d.querySelector('#rp').value }]);
  if (!v) return;
  const rows = parseRoster(v); if (!rows.length) return toast('이름을 찾지 못했습니다. 한 줄에 반 번호 이름 순서로 넣어 주세요', 4000);
  let n = 0; rows.forEach(r => { if (S.students.some(s => s.name === r.name && String(s.cls) === String(r.cls) && String(s.num) === String(r.num) && String(s.no) === String(r.no))) return; S.students.push(newStudent(r)); n++; });
  save(true); toast(`${n}명을 넣었습니다${rows.length - n ? ` (겹친 ${rows.length - n}명 건너뜀)` : ''}`);
};
ACT.stuNo = el => { const s = S.students.find(x => x.id === el.dataset.id); s.no = el.value; s.num = ''; save(); };
ACT.stuAdd = () => { S.students.push(newStudent({ moveIn: true, memo: '전입 ' + today() })); FIL = 'all'; save(true); toast('맨 아래에 빈 줄을 만들었습니다. 이름과 반을 넣어 주세요'); };
ACT.stuMore = async el => {
  const s = S.students.find(x => x.id === el.dataset.id);
  const url = parentLink(s);
  const r = await dlg(`<h3>${esc(stuName(s))} <span class="mu sm">${esc(stuLabel(s))}</span></h3>
   <div class="g2"><div><dl class="kv"><dt>개인코드</dt><dd class="mono">${esc(s.code)}</dd><dt>보호자</dt><dd>${esc(s.guardian || '-')} ${esc(s.tel || '')}</dd>${s.transfer ? `<dt>전학 예정</dt><dd>${esc(s.transfer.when || '')} ${esc(s.transfer.where || '')}</dd>` : ''}${s.pick ? `<dt>고른 품목</dt><dd>${esc(s.pick.join(', '))}</dd>` : ''}<dt>낸 방법</dt><dd>${s.cIn === 'online' ? '가정 링크 ' + (s.pAt ? fdt(s.pAt) : '') : s.apply ? '종이' : '-'}</dd><dt>수령</dt><dd>${BATCH.map(b => `${b.t} ${(s.rcv || {})[b.k] ? '✓' : '-'}`).join(' · ')}</dd></dl>
   <label class="f" style="margin-top:10px">메모</label><textarea id="smemo">${esc(s.memo)}</textarea></div>
   <div style="text-align:center"><div class="qrbox" data-qr="${esc(url)}"></div><p class="xs mu">이 학생 가정 링크</p></div></div>`,
    [{ t: s.left ? '전출 취소' : '전출 처리', cls: 'danger', val: 'left' }, { t: '명단에서 지우기', cls: 'danger', val: 'del' }, { t: '링크 복사', val: () => { copy(url); return false; } }, { t: '저장', cls: 'pri', val: d => ({ memo: d.querySelector('#smemo').value }) }]);
  setTimeout(afterRender, 30);
  if (!r) return;
  if (r === 'left') { s.left = !s.left; if (s.left) s.memo = (s.memo ? s.memo + '\n' : '') + '전출 ' + today(); }
  else if (r === 'del') { if (!await confirmBox('명단에서 지우기', `${esc(stuName(s))} 학생을 명단에서 완전히 지웁니다. 전학 간 학생이면 "전출 처리"를 쓰세요.`, '지우기', 'alt')) return; S.students = S.students.filter(x => x.id !== s.id); }
  else s.memo = r.memo;
  save(true);
};
ACT.parentMsg = () => copy(`[${S.school} 신입생 교복 지원 신청 안내]\n${S.year}학년도 신입생 교복 지원 사전신청과 개인정보 동의를 휴대폰으로 하실 수 있습니다.\n가정통신문의 QR을 찍거나 아래 링크에 들어가 개인코드 6자리를 넣어 주세요.\n${parentLinkAll()}\n${S.measure.from ? `치수 측정: ${fdl(S.measure.from)} ~ ${fdl(S.measure.to)} ${S.measure.place || ''}\n` : ''}문의: ${S.school} 교복 담당 ${S.teacher || ''}`, '학부모 안내 문구를 복사했습니다');
ACT.slips = () => {
  const list = active().sort(byNum); if (!list.length) return toast('명단을 먼저 넣어 주세요');
  printHtml('가정 QR 쪽지', `<style>.sl{display:grid;grid-template-columns:1fr 1fr;gap:0}.s{border:1px dashed #888;padding:12px 14px;display:grid;grid-template-columns:120px 1fr;gap:12px;align-items:center;break-inside:avoid;height:66mm}.s img{width:116px;height:116px}.s b{font-size:17px}.s .c{font-family:Consolas,monospace;font-size:20px;letter-spacing:.12em;font-weight:700}.s p{margin:3px 0;font-size:12.5px;line-height:1.45}</style>
  <div class="sl">${list.map(s => `<div class="s"><img src="${qrUrl(parentLink(s), 4)}" alt=""><div><b>${esc(s.name)}</b> <span style="font-size:13px">${esc(stuLabel(s))}</span><p>${esc(S.school)} ${S.year}학년도 신입생 교복 지원 신청</p><p>휴대폰 카메라로 QR을 찍어 지원 신청과 개인정보 동의를 해 주세요.</p><p>개인코드 <span class="c">${esc(s.code)}</span></p></div></div>`).join('')}</div>`);
};
ACT.planAdd = () => { S.measure.plan = S.measure.plan || []; S.measure.plan.push({ d: S.measure.from || today(), cls: '', t: S.measure.time || '' }); save(true); };
ACT.planDel = el => { S.measure.plan.splice(+el.dataset.i, 1); save(true); };
ACT.measSpread = () => {
  const days = daysBetween(S.measure.from, S.measure.to); const cls = classList();
  if (!days.length) return toast('측정 시작일과 끝날을 먼저 넣어 주세요');
  if (!cls.length) return toast('명단에 반이 없습니다. 반 편성 전이면 날짜 줄을 직접 더하세요');
  const wd = days.filter(d => ![0, 6].includes(pd(d).getDay())); const use = wd.length ? wd : days;
  const per = Math.ceil(cls.length / use.length);
  S.measure.plan = use.map((d, i) => ({ d, cls: cls.slice(i * per, i * per + per).join(', '), t: S.measure.time || '' })).filter(p => p.cls);
  days.filter(d => [0, 6].includes(pd(d).getDay())).forEach(d => S.measure.plan.push({ d, cls: '못 온 학생 누구나', t: S.measure.time || '' }));
  S.measure.plan.sort((a, b) => a.d.localeCompare(b.d)); save(true); toast('평일은 반별로, 주말은 못 온 학생용으로 나눴습니다');
};
ACT.measMsg = () => copy(`[${S.school} 신입생 교복 치수 측정 안내]\n- 기간: ${fdl(S.measure.from)} ~ ${fdl(S.measure.to)}\n- 장소: ${S.measure.place || ''}\n- 시간: ${S.measure.time || ''}\n${(S.measure.plan || []).map(p => `· ${fd(p.d)} ${p.cls}${/^\d/.test(p.cls) ? '반' : ''} ${p.t || ''}`).join('\n')}\n- 업체: ${S.vendor.n || ''} ${S.vendor.tel || ''}\n보호자와 함께 와 주세요. 동복과 하복 사이즈를 다르게 주문할 수 있습니다.`, '측정 안내 문구를 복사했습니다');

/* ───────── 예산·수량 ───────── */
function budget() {
  const n = S.budN !== '' && S.budN != null ? num(S.budN) : target().length;
  const per = num(S.support), tot = n * per, edu = tot * .5, pro = tot * .25, city = tot * .25, first = num(S.first);
  const sub = edu + pro - first, all = sub + city;
  return { n, per, tot, edu, pro, city, first, sub, all, ok: Math.round(all + first) === Math.round(tot) };
}
VIEWS.bud = () => {
  const b = budget(), tg = target();
  const cnt = (f) => tg.filter(f).length;
  const sizeCount = k => { const m = {}; tg.forEach(s => { const v = ((s.size || {})[k] || '').trim() || '미정'; m[v] = (m[v] || 0) + 1; }); return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0], 'ko', { numeric: true })); };
  return `
  <div class="card">
   <div class="row"><h2 style="margin:0">교복 지원 예산 소요액</h2><span class="sp"></span><button class="btn s pri" data-a="budCopy" type="button">교육청 서식 한 줄 복사</button></div>
   <p class="sm mu" style="margin-top:6px">학생수는 지급 대상(희망 + 두 동의)에서 저절로 셉니다. 제출일 기준 확정 인원으로 고치려면 학생수 칸에 직접 넣으세요(예측에 따른 과다계상 금지).</p>
   <div class="g3">${field('교육지원청', inp('office', { ph: '예: 수원' }))}${field('시·군', inp('city', { ph: '예: 수원' }))}${field('급별', sel('level', ['중', '고', '특수(중)', '특수(고)']))}${field('설립별', sel('found', ['공립', '사립', '국립']))}${field('남녀공학 구분', sel('coed', ['남녀공학', '남', '여']))}${field('학칙에 교복 규정', sel('rule', ['O', 'X']))}${field('교복 미착용교', sel('noUni', ['X', 'O']))}${field('1인당 지원액', inp('support', { n: 1, r: 1 }))}${field('1차(선금) 지급액', inp('first', { n: 1, r: 1, ph: '0' }))}${field('학생수', `<input type="text" inputmode="numeric" data-b="budN" data-num="1" data-r="1" value="${esc(S.budN ?? '')}" placeholder="자동 ${tg.length}">`, '비우면 자동')}</div>
   <div class="tbl" style="margin-top:12px"><table><tbody>
    <tr><td>① 학생수 × ② 1인당</td><td class="n">${b.n}명 × ${won(b.per)}원</td></tr>
    <tr><td><b>③ 총소요액</b></td><td class="n"><b>${won(b.tot)}원</b></td></tr>
    <tr><td>④ 교육청 (③×50%)</td><td class="n">${won(b.edu)}원</td></tr>
    <tr><td>⑤ 도청 (③×25%)</td><td class="n">${won(b.pro)}원</td></tr>
    <tr><td>⑥ 소계 75% (④+⑤−1차 선금)</td><td class="n">${won(b.sub)}원</td></tr>
    <tr><td>⑦ 시·군 (③×25%)</td><td class="n">${won(b.city)}원</td></tr>
    <tr><td><b>⑧ 소계 100% (⑥+⑦)</b></td><td class="n"><b>${won(b.all)}원</b></td></tr>
    <tr><td>검증 (⑧+1차 선금 = ③)</td><td class="n">${b.ok ? '<span class="pill ok">맞음</span>' : '<span class="pill no">다름</span>'}</td></tr>
   </tbody></table></div>
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">품목별 수량</h2><span class="sp"></span><button class="btn s" data-a="qtyCsv" type="button">수량표 엑셀(CSV)</button><button class="btn s pri" data-a="vendorCsv" type="button">업체 전달 명단</button></div>
   <p class="sm mu" style="margin-top:6px">지급 대상 ${tg.length}명 기준입니다. 업체 전달 명단은 두 동의를 모두 한 학생만 들어가며, 내려받으면 개인정보 처리대장에 저절로 기록됩니다.</p>
   <div class="g3">
    <div class="card flat" style="margin:0"><h3>품목 선택</h3><dl class="kv"><dt>동복·동복 체육복</dt><dd>${tg.length}벌</dd><dt>하복만</dt><dd>${cnt(s => s.summer === '하복')}명</dd><dt>생활복만</dt><dd>${cnt(s => s.summer === '생활복')}명</dd><dt>하복+생활복</dt><dd>${cnt(s => s.summer === '둘 다')}명</dd><dt>하복 선택 안 함</dt><dd>${cnt(s => !s.summer)}명</dd><dt>여학생 치마/바지</dt><dd>${cnt(s => s.bottom === '치마')} / ${cnt(s => s.bottom === '바지')}</dd></dl></div>
    <div class="card flat" style="margin:0"><h3>동복 사이즈</h3><dl class="kv">${sizeCount('w').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}명</dd>`).join('')}</dl></div>
    <div class="card flat" style="margin:0"><h3>하복 사이즈</h3><dl class="kv">${sizeCount('s').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}명</dd>`).join('')}</dl></div>
   </div>
  </div>`;
};
ACT.budCopy = () => { const b = budget(); copy([S.office, S.city, S.level, S.found, S.school, S.coed, S.rule, S.noUni, b.n, b.per, b.tot, b.first || '', b.edu, b.pro, b.sub, b.city, b.all].join('\t'), '복사했습니다. 교육청 엑셀의 "2)교육지원청별" 칸을 누르고 붙여넣기 하세요'); };
const csv = rows => '\ufeff' + rows.map(r => r.map(c => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
ACT.vendorCsv = async () => {
  const tg = target().sort(byNum); if (!tg.length) return toast('지급 대상(희망 + 두 동의)이 없습니다');
  if (!await confirmBox('업체 전달 명단 내려받기', `개인정보 제3자 제공에 동의한 ${tg.length}명만 들어갑니다. 내려받으면 개인정보 처리대장에 "${S.vendor.n || '교복 업체'} 제공"으로 기록됩니다. 전달 후 파일은 지워 주세요.`, '내려받기')) return;
  download(`${S.school}_${S.year}_교복업체전달명단.csv`, csv([['배정학교', '반', '번호', '배정번호', '학생명', '성별', '보호자', '보호자 전화', '하복 선택', '하의', '동복 사이즈', '하복 사이즈']].concat(tg.map(s => [S.school, s.cls, s.num, s.no, s.name, s.sex, s.guardian, s.tel, s.summer, s.bottom, (s.size || {}).w, (s.size || {}).s]))), 'text/csv;charset=utf-8');
  plog(`${S.year}학년도 신입생 교복 현물 지급(업체 전달)`, S.vendor.n || '교복 업체', tg.length); save(); toast('내려받고 처리대장에 기록했습니다');
};
ACT.qtyCsv = () => { const tg = target().sort(byNum); download(`${S.school}_${S.year}_교복수량표.csv`, csv([['반', '번호', '성별', '하복 선택', '하의', '동복 사이즈', '하복 사이즈', '측정']].concat(tg.map(s => [s.cls, s.num || s.no, s.sex, s.summer, s.bottom, (s.size || {}).w, (s.size || {}).s, s.meas ? 'O' : '']))), 'text/csv;charset=utf-8'); toast('이름 없는 수량표를 저장했습니다'); };

/* ───────── 배부·검수 ───────── */
let BT = 'w';
const CLAIM_ST = ['접수', '업체 전달', '처리 완료'];
VIEWS.dlv = () => {
  const b = BATCH.find(x => x.k === BT), d = S.dlv[BT] = S.dlv[BT] || { cnt: '', date: '', chk: {} };
  const tg = target().sort(byNum), got = tg.filter(s => (s.rcv || {})[BT]), miss = tg.filter(s => !(s.rcv || {})[BT]);
  const diff = d.cnt === '' ? null : num(d.cnt) - got.length;
  const cls = classList();
  const ins = INSPECT.map((t, i) => (d.chk || {})[i] || {});
  const bad = ins.filter(x => x.v === '이상').length, undone = ins.filter(x => !x.v).length;
  return `
  <div class="row" style="margin-bottom:12px"><div class="seg">${BATCH.map(x => `<button class="${x.k === BT ? 'on' : ''}" data-a="btPick" data-v="${x.k}" type="button">${x.t}</button>`).join('')}</div><span class="sp"></span><button class="btn s" data-a="sync" type="button">담임 표시 받아오기</button><button class="btn s" data-a="docOpen" data-d="sign" type="button">반별 배부 확인서</button><button class="btn s pri" data-a="docOpen" data-d="inspect" type="button">검사·검수 결과</button></div>
  <div class="stats"><div class="stat"><b>${tg.length}</b><span>지급 대상</span></div><div class="stat"><b>${got.length}</b><span>${b.t} 수령</span></div><div class="stat ${miss.length ? 'hot' : ''}"><b>${miss.length}</b><span>아직 안 받음</span></div><div class="stat ${diff ? 'hot' : ''}"><b>${diff == null ? '-' : (diff > 0 ? '+' : '') + diff}</b><span>납품 수량 − 수령</span></div></div>
  <div class="card">
   <h2>${b.t} 납품·수령</h2>
   <div class="g3">${field('납품일', `<input type="date" data-b="dlv.${BT}.date" value="${esc(d.date)}">`)}${field('납품 수량(최종납품확인서)', `<input type="text" inputmode="numeric" data-b="dlv.${BT}.cnt" data-num="1" data-r="1" value="${esc(d.cnt)}" placeholder="예: ${tg.length}">`)}</div>
   ${cls.length ? `<div class="tbl" style="margin-top:12px"><table><thead><tr><th>반</th><th class="n">대상</th><th class="n">수령</th><th>안 받은 학생</th><th></th></tr></thead><tbody>${cls.map(c => { const t = tg.filter(s => s.cls === c), m = t.filter(s => !(s.rcv || {})[BT]); return `<tr><td><b>${esc(c)}반</b></td><td class="n">${t.length}</td><td class="n">${t.length - m.length}</td><td>${m.map(s => `<label class="chk" style="margin-right:6px"><input type="checkbox" data-a="rcv" data-id="${s.id}">${esc(s.num)} ${esc(s.name)}</label>`).join('') || '<span class="pill ok">모두 받음</span>'}</td><td>${m.length ? `<button class="btn xs" data-a="rcvAll" data-v="${esc(c)}" type="button">반 전체 받음</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`
    : `<div style="margin-top:10px">${miss.map(s => `<label class="chk"><input type="checkbox" data-a="rcv" data-id="${s.id}">${esc(s.no || s.num)} ${esc(s.name)}</label>`).join('') || '<span class="pill ok">모두 받음</span>'}</div>`}
   ${got.length ? `<details style="margin-top:8px"><summary class="sm">받은 학생 ${got.length}명 (잘못 누른 경우 풀기)</summary><div style="margin-top:6px">${got.map(s => `<label class="chk"><input type="checkbox" checked data-a="rcv" data-id="${s.id}">${esc(stuLabel(s))} ${esc(s.name)}</label>`).join('')}</div></details>` : ''}
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">담임 링크</h2><span class="xs mu">담임은 자기 반 명단만 보고 수령·동의서 미제출을 확인합니다. 누른 수령 표시는 여기로 들어옵니다.</span></div>
   ${cls.length ? `<div class="row" style="margin-top:8px">${cls.map(c => `<button class="btn s" data-a="homeQr" data-v="${esc(c)}" type="button">${esc(c)}반</button>`).join('')}<button class="btn s" data-a="homeSheet" type="button">담임 QR 한 장에 인쇄</button></div>` : '<p class="sm mu" style="margin-top:6px">명단에 반이 들어가면 반별 링크가 생깁니다.</p>'}
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">검사·검수 체크리스트</h2><span class="pill ${bad ? 'no' : undone ? 'y' : 'ok'}">${bad ? `이상 ${bad}건` : undone ? `${undone}개 남음` : '이상 없음'}</span></div>
   <div class="tbl" style="margin-top:8px"><table><thead><tr><th>점검 사항</th><th style="width:150px">이상 유무</th><th>조치</th></tr></thead><tbody>
   ${INSPECT.map((t, i) => `<tr><td class="sm">${esc(t)}</td><td>${sel(`dlv.${BT}.chk.${i}.v`, [['', '선택'], ['없음', '이상 없음'], ['이상', '이상 있음'], ['해당 없음', '해당 없음']], { r: 1, label: '이상 유무' })}</td><td><input type="text" data-b="dlv.${BT}.chk.${i}.m" value="${esc(ins[i].m)}" placeholder="${i === 9 && diff ? `납품 ${d.cnt} / 수령 ${got.length}` : ''}" aria-label="조치"></td></tr>`).join('')}
   </tbody></table></div>
   <p class="xs mu" style="margin-top:6px">이상이 있으면 계약사항에 따라 교환 요구, 견본과 다르면 공인시험기관 혼용률 검사 의뢰, 계약 위반 시 부정당업자 제재 요청.</p>
  </div>
  <div class="card">
   <div class="row"><h2 style="margin:0">하자·교환 접수</h2><span class="sp"></span><button class="btn s" data-a="claimAdd" type="button">접수 더하기</button></div>
   ${S.claims.length ? `<div class="tbl" style="margin-top:8px"><table><thead><tr><th>접수일</th><th>학생</th><th>품목</th><th>내용</th><th>상태</th><th></th></tr></thead><tbody>${S.claims.map(c => `<tr><td style="width:150px"><input type="date" data-b="claims.#${c.id}.d" value="${esc(c.d)}" aria-label="접수일"></td><td style="width:180px"><select data-b="claims.#${c.id}.sid" aria-label="학생"><option value="">선택</option>${active().sort(byNum).map(s => `<option value="${s.id}" ${c.sid === s.id ? 'selected' : ''}>${esc(stuLabel(s))} ${esc(s.name)}</option>`).join('')}</select></td><td style="width:120px"><input type="text" data-b="claims.#${c.id}.item" value="${esc(c.item)}" placeholder="예: 동복 바지" aria-label="품목"></td><td><input type="text" data-b="claims.#${c.id}.what" value="${esc(c.what)}" placeholder="예: 사이즈 교환 76→79" aria-label="내용"></td><td style="width:130px">${sel(`claims.#${c.id}.st`, CLAIM_ST, { r: 1, label: '상태' })}</td><td><button class="btn xs danger" data-a="claimDel" data-id="${c.id}" type="button">빼기</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="sm mu" style="margin-top:6px">사이즈가 측정과 다르게 나온 경우 업체가 지체 없이 무상 교환해야 합니다(계약 특수조건 제7조).</p>'}
  </div>`;
};
ACT.btPick = el => { BT = el.dataset.v; render(); };
ACT.rcv = el => { const s = S.students.find(x => x.id === el.dataset.id); s.rcv = s.rcv || {}; if (el.checked) s.rcv[BT] = Date.now(); else { delete s.rcv[BT]; if (s.cls) api(RP(R.code) + `/hr/${encodeURIComponent(s.cls)}/${s.id}/${BT}`, 'DELETE').catch(() => { }); } save(true); };
ACT.rcvAll = el => { const now = Date.now(); target().filter(s => s.cls === el.dataset.v).forEach(s => { s.rcv = s.rcv || {}; if (!s.rcv[BT]) s.rcv[BT] = now; }); save(true); toast(el.dataset.v + '반 전체를 받음으로 표시했습니다'); };
ACT.claimAdd = () => { S.claims.push({ id: 'c' + rid(6), d: today(), sid: '', item: '', what: '', st: '접수' }); save(true); };
ACT.claimDel = el => { S.claims = S.claims.filter(c => c.id !== el.dataset.id); save(true); };
ACT.homeQr = async el => { await publish(); const c = el.dataset.v, url = homeLink(c); dlg(`<h3>${esc(c)}반 담임 링크</h3><p class="sm mu">${esc(c)}반 명단만 열리는 링크입니다. 담임 선생님께 메신저로 보내 주세요.</p><div class="qrbox" data-qr="${esc(url)}" style="text-align:center"></div>`, [{ t: '링크 복사', val: () => { copy(url); return false; } }, { t: '닫기', cls: 'pri', val: true }]); setTimeout(afterRender, 30); };
ACT.homeSheet = async () => { await publish(); printHtml('담임 링크', `<h2 style="text-align:center">${esc(S.school)} 신입생 교복 · 담임 확인 링크</h2><p style="text-align:center">자기 반 QR을 찍으면 신청서·동의서 미제출 학생과 교복 수령 체크 화면이 열립니다.</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${classList().map(c => `<div style="border:1px dashed #999;padding:10px;text-align:center"><img src="${qrUrl(homeLink(c), 4)}" style="width:130px;height:130px"><div style="font-weight:700;font-size:18px">${esc(c)}반</div></div>`).join('')}</div>`); };

/* ───────── 설문·만족도 ───────── */
let SV = '';
function satStats(sv) {
  const rs = Object.values(S.resp[sv.id] || {}).filter(r => !r.bad);
  const byWho = {}; const cats = sv.cats || SAT_CATS;
  const qAvg = SAT_Q.map((q, qi) => cats.map(c => { const v = rs.map(r => r.a && r.a[qi] && r.a[qi][c]).filter(x => x); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }));
  const person = r => { const v = []; SAT_Q.forEach((q, qi) => cats.forEach(c => { const x = r.a && r.a[qi] && r.a[qi][c]; if (x) v.push(x); })); return v.length ? v.reduce((a, b) => a + b, 0) / v.length * 10 : null; };
  rs.forEach(r => { const p = person(r); if (p == null) return; (byWho[r.who || '기타'] = byWho[r.who || '기타'] || []).push(p); });
  const all = Object.values(byWho).flat();
  const grp = {}; SAT_Q.forEach((q, qi) => { (grp[q[0]] = grp[q[0]] || []).push(qi); });
  const grpAvg = Object.fromEntries(Object.entries(grp).map(([g, qs]) => { const v = []; rs.forEach(r => qs.forEach(qi => cats.forEach(c => { const x = r.a && r.a[qi] && r.a[qi][c]; if (x) v.push(x); }))); return [g, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null]; }));
  const catAvg = Object.fromEntries(cats.map(c => { const v = []; rs.forEach(r => SAT_Q.forEach((q, qi) => { const x = r.a && r.a[qi] && r.a[qi][c]; if (x) v.push(x); })); return [c, v.length ? v.reduce((a, b) => a + b, 0) / v.length * 10 : null]; }));
  return { n: rs.length, rs, qAvg, byWho: Object.fromEntries(Object.entries(byWho).map(([k, v]) => [k, { n: v.length, avg: v.reduce((a, b) => a + b, 0) / v.length }])), all: all.length ? all.reduce((a, b) => a + b, 0) / all.length : null, grpAvg, catAvg, cats, texts: rs.map(r => ({ who: r.who, t: (r.etc || '').trim() })).filter(x => x.t) };
}
function freeStats(sv) {
  const rs = Object.values(S.resp[sv.id] || {}).filter(r => !r.bad);
  return { n: rs.length, rs, qs: (sv.qs || []).map((q, i) => {
    if (q.t === 'text') return { q, texts: rs.map(r => ({ who: r.who, t: String((r.a || {})[i] || '').trim() })).filter(x => x.t) };
    const c = {}; (q.o || []).forEach(o => c[o] = 0); rs.forEach(r => { const v = (r.a || {})[i]; (Array.isArray(v) ? v : v ? [v] : []).forEach(x => { c[x] = (c[x] || 0) + 1; }); });
    return { q, c, n: rs.filter(r => (r.a || {})[i] && (!Array.isArray(r.a[i]) || r.a[i].length)).length };
  }) };
}
function keywords(texts) { const stop = new Set(['교복', '좋겠어요', '좋겠습니다', '있으면', '너무', '그냥', '정말', '진짜', '학교', '우리', '저희', '해주세요', '주세요', '같아요', '좋을', '것', '수', '더', '좀', '안', '잘']); const c = {}; texts.forEach(x => x.t.replace(/[^\w가-힣\s]/g, ' ').split(/\s+/).map(w => w.replace(/(은|는|이|가|을|를|도|로|으로|에|의|과|와|요|게)$/, '')).filter(w => w.length >= 2 && !stop.has(w)).forEach(w => c[w] = (c[w] || 0) + 1)); return Object.entries(c).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 15); }
VIEWS.sv = () => {
  const sv = S.surveys.find(v => v.id === SV) || S.surveys[S.surveys.length - 1];
  if (sv) SV = sv.id;
  return `
  <div class="row" style="margin-bottom:12px">${S.surveys.length ? `<div class="seg">${S.surveys.map(v => `<button class="${sv && v.id === sv.id ? 'on' : ''}" data-a="svPick" data-id="${v.id}" type="button">${esc(v.title)}</button>`).join('')}</div>` : ''}<span class="sp"></span><button class="btn s" data-a="svNew" data-v="sat" type="button">만족도 조사 만들기</button><button class="btn s" data-a="svNew" data-v="free" type="button">의견 수렴 설문 만들기</button></div>
  ${sv ? (sv.kind === 'sat' ? satView(sv) : freeView(sv)) : `<div class="card"><h2>설문</h2><p>교복 만족도 조사(서식 6)와 디자인 변경 같은 의견 수렴 설문을 QR 하나로 받고 바로 집계합니다. 응답은 담당교사만 열어 볼 수 있게 잠겨서 올라옵니다.</p></div>`}`;
};
function svHead(sv, n) {
  const url = surveyLink(sv);
  return `<div class="card"><div class="row"><h2 style="margin:0">${esc(sv.title)}</h2><span class="pill ${sv.open ? 'ok' : ''}">${sv.open ? '받는 중' : '닫힘'}</span><span class="pill ac">응답 ${n}</span><span class="sp"></span>${chk(`surveys.#${sv.id}.open`, '응답 받기')}<button class="btn s" data-a="sync" type="button">응답 받아오기</button></div>
   <div class="g2" style="margin-top:8px">${field('설문 제목', `<input type="text" data-b="surveys.#${sv.id}.title" data-r="1" value="${esc(sv.title)}">`)}<div class="row"><div class="qrbox" data-qr="${esc(url)}"></div><div><button class="btn s" data-a="svCopy" data-id="${sv.id}" type="button">링크 복사</button><p class="xs mu" style="margin-top:6px">아이엠스쿨 가정통신문·학급 단톡에 링크를 붙이거나 QR을 인쇄해 붙이세요.</p><button class="btn xs danger" data-a="svDel" data-id="${sv.id}" type="button">설문 지우기</button></div></div></div></div>`;
}
function satView(sv) {
  const st = satStats(sv);
  return svHead(sv, st.n) + `
  <div class="stats"><div class="stat"><b>${st.all == null ? '-' : r1(st.all)}</b><span>전체 평균(100점)</span></div>${Object.entries(st.byWho).map(([k, v]) => `<div class="stat"><b>${r1(v.avg)}</b><span>${esc(k)} ${v.n}명 (10점 환산 ${r1(v.avg / 10)})</span></div>`).join('')}</div>
  <div class="card"><h3>항목별 평균 (10점 만점)</h3>
   <div class="tbl"><table><thead><tr><th>영역</th><th>문항</th>${st.cats.map(c => `<th class="n">${esc(c)}</th>`).join('')}</tr></thead><tbody>${SAT_Q.map((q, i) => `<tr><td class="xs mu">${esc(q[0])}</td><td class="sm">${i + 1}) ${esc(q[1])}</td>${st.qAvg[i].map(v => `<td class="n">${v == null ? '-' : r1(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:10px">${Object.entries(st.grpAvg).map(([g, v]) => `<span class="pill">${esc(g)} ${v == null ? '-' : r1(v)}</span>`).join('')}${Object.entries(st.catAvg).map(([c, v]) => `<span class="pill ac">${esc(c)} ${v == null ? '-' : r1(v)}점</span>`).join('')}</div>
  </div>
  <div class="card"><div class="row"><h3 style="margin:0">기타 의견 ${st.texts.length}건</h3><span class="sp"></span>${keywords(st.texts).map(([w, n]) => `<span class="pill">${esc(w)} ${n}</span>`).join('')}</div>
   <div style="max-height:320px;overflow:auto;margin-top:8px">${st.texts.map(x => `<p class="sm" style="border-bottom:1px solid var(--line);padding:6px 0;margin:0"><span class="pill">${esc(x.who || '')}</span> ${esc(x.t)}</p>`).join('') || '<p class="mu sm">아직 없습니다.</p>'}</div></div>
  <div class="card flat"><div class="row"><div><h3 style="margin:0">다음 업체 심사에 쓰기</h3><p class="sm mu" style="margin:4px 0 0">전체 평균을 "${esc(S.vendor.n || '현재 업체')}" ${S.year}학년도 만족도로 저장하면, 다음 규격심사에서 가감점(80점 이상 +5 … 50점 이하 −5)을 고를 때 참고로 보입니다.</p></div><span class="sp"></span><button class="btn s pri" data-a="svHist" data-id="${sv.id}" type="button" ${st.all == null ? 'disabled' : ''}>만족도 점수 저장</button><button class="btn s" data-a="docOpen" data-d="sat" data-id="${sv.id}" type="button">결과 보고 문서</button><button class="btn s" data-a="svCsv" data-id="${sv.id}" type="button">응답 엑셀</button></div></div>`;
}
function freeView(sv) {
  const st = freeStats(sv);
  return svHead(sv, st.n) + `
  <div class="card"><div class="row"><h3 style="margin:0">문항</h3><span class="sp"></span><button class="btn s" data-a="qAdd" data-id="${sv.id}" data-t="one" type="button">하나 고르기</button><button class="btn s" data-a="qAdd" data-id="${sv.id}" data-t="multi" type="button">여러 개 고르기</button><button class="btn s" data-a="qAdd" data-id="${sv.id}" data-t="text" type="button">글로 쓰기</button></div>
   <div style="margin-top:8px">${chkWho(sv)}</div>
   ${(sv.qs || []).map((q, i) => `<div class="card flat" style="margin:8px 0 0"><div class="row"><b>${i + 1}.</b><span class="pill">${{ one: '하나 고르기', multi: '여러 개', text: '글' }[q.t]}</span><span class="sp"></span><button class="btn xs danger" data-a="qDel" data-id="${sv.id}" data-i="${i}" type="button">빼기</button></div>
    <input type="text" data-b="surveys.#${sv.id}.qs.${i}.q" value="${esc(q.q)}" placeholder="질문" style="margin-top:6px" aria-label="질문">
    ${q.t !== 'text' ? `<textarea data-b2="surveys.#${sv.id}.qs.${i}.o" data-c="qOpts" data-id="${sv.id}" data-i="${i}" placeholder="보기를 한 줄에 하나씩" style="margin-top:6px;min-height:80px" aria-label="보기">${esc((q.o || []).join('\n'))}</textarea>` : ''}</div>`).join('')}
  </div>
  <div class="card"><h3>결과</h3>${st.qs.map((x, i) => `<div style="margin-bottom:14px"><b>${i + 1}. ${esc(x.q.q)}</b>${x.texts ? `<div class="row" style="margin:4px 0">${keywords(x.texts).map(([w, n]) => `<span class="pill">${esc(w)} ${n}</span>`).join('')}</div><div style="max-height:220px;overflow:auto">${x.texts.map(t => `<p class="sm" style="margin:0;padding:4px 0;border-bottom:1px solid var(--line)"><span class="pill">${esc(t.who || '')}</span> ${esc(t.t)}</p>`).join('') || '<p class="mu sm">없음</p>'}</div>` : Object.entries(x.c).sort((a, b) => b[1] - a[1]).map(([o, n]) => `<div class="row" style="margin:4px 0;flex-wrap:nowrap"><span style="width:38%" class="sm">${esc(o)}</span><div class="bar" style="flex:1"><i style="width:${x.n ? n / x.n * 100 : 0}%"></i></div><span class="sm" style="width:90px;text-align:right">${n}명 ${x.n ? Math.round(n / x.n * 100) : 0}%</span></div>`).join('')}</div>`).join('') || '<p class="mu">문항을 먼저 만들어 주세요.</p>'}
   <div class="row end"><button class="btn s" data-a="svCsv" data-id="${sv.id}" type="button">응답 엑셀</button><button class="btn s pri" data-a="docOpen" data-d="free" data-id="${sv.id}" type="button">결과 보고 문서</button></div></div>`;
}
function chkWho(sv) { const w = sv.who || ['학생', '학부모']; return `<span class="sm">응답자 구분:</span> ${['학생', '학부모', '교직원'].map(k => `<label class="chk"><input type="checkbox" data-a="svWho" data-id="${sv.id}" data-v="${k}" ${w.includes(k) ? 'checked' : ''}>${k}</label>`).join('')}`; }
ACT.svPick = el => { SV = el.dataset.id; render(); };
ACT.svNew = el => {
  const id = 'v' + rid(6);
  if (el.dataset.v === 'sat') S.surveys.push({ id, kind: 'sat', title: `${S.year}학년도 교복 만족도 조사`, open: true, cats: SAT_CATS.slice(), who: ['학생', '학부모'] });
  else S.surveys.push({ id, kind: 'free', title: '교복 디자인 변경 의견 수렴', open: true, who: ['학생', '학부모', '교직원'], qs: [{ t: 'one', q: '교복 디자인 변경에 대한 의견', o: ['변경 찬성', '변경 반대', '잘 모르겠다'] }, { t: 'multi', q: '바뀐다면 원하는 품목', o: ['후드집업', '맨투맨', '야구점퍼', '현재 자켓 유지'] }, { t: 'text', q: '교복에 대한 자유 의견' }] });
  SV = id; save(true);
};
ACT.svDel = async el => { if (!await confirmBox('설문 지우기', '이 설문과 받은 응답 집계를 이 화면에서 지웁니다.', '지우기', 'alt')) return; S.surveys = S.surveys.filter(v => v.id !== el.dataset.id); delete S.resp[el.dataset.id]; api(RP(R.code) + '/in/s/' + el.dataset.id, 'DELETE').catch(() => { }); SV = ''; save(true); };
ACT.svCopy = el => copy(surveyLink(S.surveys.find(v => v.id === el.dataset.id)), '설문 링크를 복사했습니다');
ACT.svWho = el => { const sv = S.surveys.find(v => v.id === el.dataset.id); sv.who = sv.who || []; if (el.checked) sv.who.push(el.dataset.v); else sv.who = sv.who.filter(x => x !== el.dataset.v); save(true); };
ACT.qAdd = el => { const sv = S.surveys.find(v => v.id === el.dataset.id); sv.qs = sv.qs || []; sv.qs.push({ t: el.dataset.t, q: '', o: el.dataset.t === 'text' ? undefined : ['', ''] }); save(true); };
ACT.qDel = el => { const sv = S.surveys.find(v => v.id === el.dataset.id); sv.qs.splice(+el.dataset.i, 1); save(true); };
ACT.qOpts = el => { const sv = S.surveys.find(v => v.id === el.dataset.id); sv.qs[+el.dataset.i].o = el.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean); save(); };
ACT.svHist = el => { const sv = S.surveys.find(v => v.id === el.dataset.id); const st = satStats(sv); S.hist = (S.hist || []).filter(h => !(h.year === S.year && h.vendor === S.vendor.n)); S.hist.push({ year: S.year, vendor: S.vendor.n, score: r1(st.all) }); save(true); toast(`만족도 ${r1(st.all)}점을 저장했습니다`); };
ACT.svCsv = el => {
  const sv = S.surveys.find(v => v.id === el.dataset.id); const rs = Object.values(S.resp[sv.id] || {}).filter(r => !r.bad);
  let rows;
  if (sv.kind === 'sat') { const cats = sv.cats || SAT_CATS; rows = [['응답자'].concat(...SAT_Q.map((q, i) => cats.map(c => `${i + 1}) ${c}`)), ['기타 의견'])].concat(rs.map(r => [r.who].concat(...SAT_Q.map((q, i) => cats.map(c => (r.a && r.a[i] && r.a[i][c]) || ''))).concat([r.etc || '']))); }
  else rows = [['응답자'].concat((sv.qs || []).map((q, i) => `${i + 1}. ${q.q}`))].concat(rs.map(r => [r.who].concat((sv.qs || []).map((q, i) => { const v = (r.a || {})[i]; return Array.isArray(v) ? v.join(' / ') : v || ''; }))));
  download(`${sv.title}_응답.csv`, csv(rows), 'text/csv;charset=utf-8');
};

/* ───────── 설정 ───────── */
VIEWS.set = () => `
  <div class="card hl"><h2>관리 링크</h2><p class="sm">이 링크가 담당교사 열쇠입니다. 학교 컴퓨터·집 컴퓨터 어디서든 이 링크로 같은 자료가 열립니다. <b>잃어버리면 되찾을 수 없으니</b> 즐겨찾기하고, 업무 인계 때 다음 담당자에게 넘겨 주세요. 다른 사람에게는 보내지 마세요.</p>
   <div class="row"><input type="text" readonly value="${esc(adminLink())}" style="flex:1" aria-label="관리 링크"><button class="btn s pri" data-a="adminCopy" type="button">복사</button></div></div>
  <div class="card"><h2>학교·담당</h2><div class="g3">${field('학교 이름', inp('school', { r: 1 }))}${field('신입생 학년도', `<input type="number" value="${S.year}" readonly aria-label="학년도">`, '바꾸려면 아래 "다음 학년도로"')}${field('학교장', inp('head', { ph: '문서 서명란용' }))}${field('교복 담당교사(간사)', inp('teacher', { ph: '이름' }))}</div></div>
  <div class="card"><h2>낙찰 업체·A/S</h2><div class="g3">${field('업체 이름', inp('vendor.n', { ph: '예: ○○학생복' }))}${field('전화', inp('vendor.tel'))}${field('주소', inp('vendor.addr'))}${field('계약일', inp('vendor.contract', { type: 'date' }))}${field('A/S 지정 수선점', inp('vendor.asShop'))}${field('무상 A/S 시작', inp('vendor.asFrom', { type: 'date' }))}${field('무상 A/S 끝', inp('vendor.asTo', { type: 'date' }))}${field('사이즈 교환 시작', inp('vendor.exFrom', { type: 'date' }))}${field('사이즈 교환 끝', inp('vendor.exTo', { type: 'date' }))}</div>
   <p class="xs mu" style="margin-top:6px">계약 특수조건: 납품 후 1년 무상 A/S, 3년 품질보증. 수선점이 폐업하면 업체가 1주일 안에 다시 지정합니다.</p></div>
  <div class="card"><div class="row"><h2 style="margin:0">지원 품목·계약 단가</h2><span class="sp"></span><button class="btn s" data-a="itemAdd" type="button">품목 더하기</button><button class="btn s" data-a="itemEasy" type="button">편한교복 품목으로 바꾸기</button></div>
   <div class="tbl" style="margin-top:8px"><table><thead><tr><th>품목</th><th>구분</th><th>성별</th><th class="n">계약 단가(원)</th><th></th></tr></thead><tbody>${S.items.map(i => `<tr><td>${inp(`items.#${i.id}.n`, { label: '품목' })}</td><td style="width:150px">${sel(`items.#${i.id}.kind`, KIND, { label: '구분' })}</td><td style="width:100px">${sel(`items.#${i.id}.sex`, ['공통', '남', '여'], { label: '성별' })}</td><td style="width:150px">${inp(`items.#${i.id}.price`, { n: 1, r: 1, label: '단가' })}</td><td><button class="btn xs danger" data-a="itemDel" data-id="${i.id}" type="button">빼기</button></td></tr>`).join('')}</tbody></table></div>
   <p class="xs mu" style="margin-top:6px">동복 합계 ${won(S.items.filter(i => i.kind === '동복').reduce((a, i) => a + num(i.price), 0))}원 · 하복 합계 ${won(S.items.filter(i => i.kind === '하복').reduce((a, i) => a + num(i.price), 0))}원 · 전체 ${won(S.items.reduce((a, i) => a + num(i.price), 0))}원 / 1인당 지원 ${won(S.support)}원</p>
   <h3 style="margin-top:14px">교육청 상한가 <span class="xs mu">(정장형 기준, 편한교복·생활복에는 적용 안 함)</span></h3>
   <div class="g3">${field('기준 연도', inp('capYear', { n: 1 }))}${field('동복', inp('caps.w', { n: 1 }))}${field('하복', inp('caps.s', { n: 1 }))}${field('동복 체육복', inp('caps.pew', { n: 1 }))}${field('하복 체육복', inp('caps.pes', { n: 1 }))}</div>
   <h3 style="margin-top:14px">착용 시기</h3><div class="g3">${field('동복·체육복 착용', inp('wear.w', { type: 'date' }))}${field('하복·생활복 착용', inp('wear.s', { type: 'date' }))}</div></div>
  <div class="card"><h2>학부모 신청 화면</h2>
   <label class="chk"><input type="checkbox" data-c="pOpen" ${S.pOpen === false ? '' : 'checked'}>${S.pOpen === false ? '신청 받기 꺼짐' : '<b>신청 받는 중</b>'}</label>
   ${chk('choice.summer', '하복·생활복 중 고르게 하기 (둘 다도 가능)')} ${chk('choice.bottom', '여학생 치마·바지 고르게 하기')} ${chk('choice.calc', '"지원금 안에서 품목 골라 사기" 계산기 보이기 (계약 단가를 넣어야 보입니다)')}
   <p class="xs mu">학부모 화면에는 학교 이름, 업체, 측정 일정, 품목과 단가만 보입니다. 학생 이름은 서버에 잠긴 상태로만 있어 학부모·업체 누구도 다른 학생 정보를 볼 수 없습니다.</p></div>
  <div class="card"><h2>학년도 마무리</h2>
   <div class="row"><button class="btn s" data-a="backup" type="button">백업 파일 내려받기</button><label class="btn s">백업 불러오기<input type="file" accept=".json" data-c="restore" style="display:none"></label><button class="btn s danger" data-a="wipe" type="button">학생 개인정보 일괄 파기</button><button class="btn s alt" data-a="rollover" type="button">다음 학년도로 넘기기</button></div>
   <p class="xs mu" style="margin-top:8px">개인정보 파기: 학생 이름·보호자 연락처·사이즈를 지우고 수량 통계만 남깁니다. 처리대장의 파기 일시가 오늘로 채워집니다. 다음 학년도로 넘기기: 위원 명단·품목·업체·만족도 기록은 그대로 두고, 명단·심사·설문·회의를 비우고 일정을 한 해 뒤로 옮깁니다.</p></div>`;
ACT.adminCopy = () => copy(adminLink(), '관리 링크를 복사했습니다. 안전한 곳에 보관하세요');
ACT.itemAdd = () => { S.items.push({ id: 'i' + rid(6), n: '', kind: '동복', sex: '공통', price: 0 }); save(true); };
ACT.itemDel = el => { S.items = S.items.filter(i => i.id !== el.dataset.id); save(true); };
ACT.itemEasy = async () => {
  if (!await confirmBox('편한교복 품목으로 바꾸기', '품목표를 2027 곡선중 편한교복 사양서 구성(후드집업, 맨투맨, 스커트·바지, 하복, 생활복, 체육복)으로 바꿉니다. 단가는 다시 넣어야 합니다.', '바꾸기')) return;
  S.items = [['편한교복 후드집업', '동복', '공통'], ['편한교복 맨투맨', '동복', '공통'], ['스커트', '동복', '여'], ['바지', '동복', '공통'], ['하복 상의', '하복', '공통'], ['하복 하의', '하복', '공통'], ['생활복(상·하)', '생활복', '공통'], ['동복 체육복(상·하)', '체육복(동복)', '공통']].map(([n, kind, sex]) => ({ id: 'i' + rid(6), n, kind, sex, price: 0 }));
  save(true);
};
ACT.pOpen = el => { S.pOpen = el.checked; save(true); };
ACT.backup = () => { download(`교복핏체크_${S.school}_${S.year}_백업_${today()}.json`, JSON.stringify({ app: 'gyobok', code: R.code, S }, null, 1), 'application/json'); toast('백업했습니다. 학생 개인정보가 들어 있으니 학교 PC에만 보관하세요', 4000); };
ACT.restore = async el => { const f = el.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (o.app !== 'gyobok' || !o.S) throw 0; if (!await confirmBox('백업 불러오기', `${esc(o.S.school)} ${o.S.year}학년도 백업으로 지금 자료를 바꿉니다.`, '불러오기', 'alt')) return; const keep = S.priv; S = o.S; S.priv = keep; save(true); toast('불러왔습니다'); } catch (e) { toast('교복 핏체크 백업 파일이 아닙니다'); } };
ACT.wipe = async () => {
  if (!await confirmBox('학생 개인정보 일괄 파기', `신입생 ${S.students.length}명의 이름·보호자 연락처·사이즈·학부모 응답을 지웁니다. 되돌릴 수 없습니다. 필요하면 먼저 백업하세요.`, '파기', 'alt')) return;
  const n = S.students.length;
  S.stat = { year: S.year, n, target: target().length, at: today() };
  S.students = []; S.claims = []; S.seen = {}; S.hk = {};
  (S.plog || []).forEach(l => { if (!l.del) l.del = today(); });
  try { await api(RP(R.code) + '/in/p', 'DELETE'); await api(RP(R.code) + '/hd', 'DELETE'); await api(RP(R.code) + '/hr', 'DELETE'); } catch (e) { }
  lastHd = {}; save(true); toast(`${n}명의 개인정보를 파기했습니다`);
};
ACT.rollover = async () => {
  if (!await confirmBox('다음 학년도로 넘기기', `${S.year + 1}학년도 신입생 업무로 넘어갑니다. 위원 명단·품목·업체·만족도 기록은 남기고, 명단·심사 점수·설문·회의 기록은 비웁니다. 먼저 백업 파일을 내려받아 두기를 권합니다.`, '넘기기', 'alt')) return;
  const n = defaultState(S.school, S.year + 1);
  ['head', 'teacher', 'office', 'city', 'level', 'found', 'coed', 'rule', 'noUni', 'support', 'caps', 'capYear', 'items', 'choice', 'members', 'hist', 'priv', 'vendor'].forEach(k => n[k] = S[k]);
  n.plogOld = (S.plogOld || []).concat((S.plog || []).map(l => Object.assign({ year: S.year }, l)));
  S = n;
  try { await api(RP(R.code) + '/in', 'DELETE'); await api(RP(R.code) + '/hd', 'DELETE'); await api(RP(R.code) + '/hr', 'DELETE'); } catch (e) { }
  lastHd = {}; lastPub = ''; TAB = 'todo'; save(true); toast(`${S.year}학년도로 넘어왔습니다`);
};

/* ───────── 문서 ───────── */
const Bk = { title: x => ({ k: 'title', x }), h: x => ({ k: 'h', x }), p: x => ({ k: 'p', x }), item: x => ({ k: 'item', x }), sub: x => ({ k: 'sub', x }), small: x => ({ k: 'small', x }), blank: () => ({ k: 'blank' }), center: x => ({ k: 'center', x }), bold: x => ({ k: 'bold', x }), warn: x => ({ k: 'warn', x }), table: (w, rows, head = 1) => ({ k: 'table', w, rows, head }) };
const yr = () => S.year, py = () => S.year - 1;
const sch = () => S.school || '○○중학교';
const vnd = () => S.vendor.n || '○○학생복';
const DOCS = [
  { k: 'plan', t: '교복 학교주관구매 계획', d: '추진 근거·위원 구성·기본 일정·품목·측정·배부·검수·평가를 올해 값으로 채운 계획서', g: '계획' },
  { k: 'sched', t: '학교주관구매 기본 일정표', d: '16단계 일정을 표 한 장으로', g: '계획' },
  { k: 'members', t: '교복선정위원회 위원 명단', d: '직책·구분·소속 명단', g: '위원회' },
  { k: 'minutes', t: '교복선정위원회 협의록', d: '위원회 메뉴의 회의 기록에서 만듭니다', g: '위원회', need: 'meet' },
  { k: 'judge', t: '규격 심사 종합일람표', d: '객관·주관(최고·최저 제외 평균)·가감·판정', g: '업체 선정' },
  { k: 'letter', t: '[서식 1] 교복 지원 사전신청 안내문·동의서', d: '신청서와 개인정보 수집·이용 및 제3자 제공 동의서', g: '신입생' },
  { k: 'buy', t: '[서식 2] 신입생 교복 구매 안내문', d: '업체·품목·단가·측정 기간·교환·A/S', g: '신입생' },
  { k: 'draft', t: '가정통신문 발송 기안 본문', d: '내부결재 본문 문구', g: '신입생' },
  { k: 'inspect', t: '교복 검사·검수 결과', d: '동복·체육복·하복 체크리스트와 수량 대조', g: '배부·검수' },
  { k: 'sign', t: '반별 교복 배부 확인서', d: '반별 서명란 명단', g: '배부·검수' },
  { k: 'claims', t: '하자·교환 처리 대장', d: '접수·처리 현황', g: '배부·검수' },
  { k: 'sat', t: '교복 만족도 조사 결과', d: '항목별·영역별·전체 평균과 기타 의견', g: '평가', need: 'sat' },
  { k: 'free', t: '의견 수렴 결과', d: '의견 수렴 설문 결과', g: '평가', need: 'free' },
  { k: 'plog', t: '[서식 7] 개인정보 처리대장', d: '업체 제공·파기 기록', g: '개인정보' },
  { k: 'pledge', t: '[서식 8] 개인정보 파기 서약서', d: '업체에 받을 서약서', g: '개인정보' }
];
VIEWS.docs = () => {
  const groups = Array.from(new Set(DOCS.map(d => d.g)));
  return `<div class="card flat"><p class="sm" style="margin:0">학교 이름, 학년도, 업체, 단가, 상한가, 위원, 측정 기간은 <b>설정·각 메뉴에 한 번만</b> 넣으면 아래 모든 문서에 같이 들어갑니다. "한글 파일"은 바로 한글에서 열리는 .hwpx로 저장되고, "복사"는 한글 문서에 붙여넣을 글자만 복사합니다.</p></div>
  ${groups.map(g => `<div class="card"><h2>${esc(g)}</h2>${DOCS.filter(d => d.g === g).map(d => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><div style="flex:1;min-width:200px"><b>${esc(d.t)}</b><div class="xs mu">${esc(d.d)}</div></div>${docPicker(d)}</div>`).join('')}</div>`).join('')}`;
};
function docPicker(d) {
  if (d.need === 'meet') return S.meetings.length ? S.meetings.map(m => `<button class="btn xs" data-a="docOpen" data-d="${d.k}" data-id="${m.id}" type="button">제${esc(m.no)}회</button>`).join('') : '<span class="xs mu">회의 기록 없음</span>';
  if (d.need) { const vs = S.surveys.filter(v => v.kind === d.need); return vs.length ? vs.map(v => `<button class="btn xs" data-a="docOpen" data-d="${d.k}" data-id="${v.id}" type="button">${esc(v.title)}</button>`).join('') : '<span class="xs mu">설문 없음</span>'; }
  return `<button class="btn s" data-a="docOpen" data-d="${d.k}" type="button">열기</button>`;
}
function blocksText(blocks) { return blocks.map(b => b.k === 'table' ? b.rows.map(r => r.map(c => String(c ?? '').replace(/\n/g, ' / ')).join('\t')).join('\n') : b.k === 'blank' ? '' : (b.x || '')).join('\n'); }
function blocksHtml(blocks) { return blocks.map(b => b.k === 'table' ? `<table>${b.rows.map((r, i) => `<tr>${r.map(c => i < (b.head || 0) ? `<th>${esc(c).replace(/\n/g, '<br>')}</th>` : `<td>${esc(c).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('')}</table>` : b.k === 'blank' ? '<div style="height:10px"></div>' : `<div class="${b.k}">${esc(b.x)}</div>`).join(''); }
const DOC_CSS = 'body{font-family:"Malgun Gothic",Pretendard,sans-serif;font-size:14px;line-height:1.7;color:#111;margin:24px}table{border-collapse:collapse;width:100%;margin:6px 0 12px;font-size:13px}td,th{border:1px solid #777;padding:5px 7px;vertical-align:middle}th{background:#E8EDF3}.title{text-align:center;font-size:21px;font-weight:800;margin:6px 0 16px}.h{font-weight:800;color:#1F3A5F;margin:14px 0 4px;font-size:15.5px}.item{padding-left:1.4em;text-indent:-1.1em}.sub{padding-left:2.6em;text-indent:-1em}.small{color:#555;font-size:12px;text-align:center}.center,.right{text-align:center}.bold{font-weight:700}.warn{font-weight:700;color:#B03A2E}@page{size:A4;margin:15mm}';
function printHtml(title, inner) {
  const w = window.open('', '_blank'); if (!w) return toast('팝업이 막혔습니다. 주소창 오른쪽에서 팝업을 허용해 주세요', 4000);
  w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOC_CSS}</style></head><body>${inner}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`); w.document.close();
}
ACT.docOpen = async el => {
  const k = el.dataset.d, id = el.dataset.id;
  if (k === 'vendor') return ACT.vendorCsv();
  const def = DOCS.find(d => d.k === k); const B = DOCB[k]; if (!B) return;
  if (def && def.need === 'sat' && !id) { const v = S.surveys.find(x => x.kind === 'sat'); if (!v) return toast('만족도 조사를 먼저 만들어 주세요'); el.dataset.id = v.id; return ACT.docOpen(el); }
  let doc; try { doc = B(id); } catch (e) { console.error(e); return toast('문서를 만들지 못했습니다: ' + e.message, 4000); }
  const r = await dlg(`<h3>${esc(doc.title)}</h3><div class="doc">${blocksHtml(doc.blocks)}</div>`, [{ t: '닫기', val: null }, { t: '인쇄', val: 'print' }, { t: '글자 복사', val: 'copy' }, { t: '한글 파일(.hwpx)', cls: 'pri', val: 'hwp' }]);
  if (r === 'copy') copy(blocksText(doc.blocks), '복사했습니다. 한글 문서에 붙여넣으세요');
  if (r === 'print') printHtml(doc.title, blocksHtml(doc.blocks));
  if (r === 'hwp') { try { download(`${doc.file || doc.title}.hwpx`, await HWPX.build(doc.title, doc.blocks)); toast('한글 파일로 저장했습니다', 3000); } catch (e) { toast(e.message, 4000); } }
};

/* 문서 만들기: 각 함수는 { title, file, blocks } */
const memName = m => `${m.name || ''}`;
const DOCB = {
  sched() {
    return { title: `${yr()}학년도 교복 학교주관구매 기본 일정`, blocks: [Bk.title(`${yr()}학년도 교복 학교주관구매 기본 일정`), Bk.table([1, 6, 2.4, 2], [['단계', '추진 내용', '주체', '시기(까지)']].concat(S.steps.filter(s => s.no).sort((a, b) => a.no - b.no).map(s => [s.no, s.t, s.who, fdot(s.due)]))), Bk.p('※ 원활한 사업 추진을 위해 필요한 경우 교복선정위원회를 거쳐 일정이 변경될 수 있음.')] };
  },
  members() {
    const ms = S.members;
    return { title: `${yr()}학년도 교복선정위원회 위원 명단`, blocks: [Bk.title(`${yr()}학년도 ${sch()} 교복선정위원회 위원 명단`), Bk.table([1, 2, 2, 3], [['연번', '직책', '위원명', '비고']].concat(ms.map((m, i) => [i + 1, m.role, memName(m), m.pos || m.kind]))), Bk.p(`○ 구성원칙: 교감을 위원장으로 하고 교사, 학부모, 학생대표로 구성(학생 비율 50% 이상)`), Bk.p(`○ 위원 ${ms.filter(m => m.role !== '간사').length}명(간사 포함 ${ms.length}명), 학생 위원 ${ms.filter(m => m.kind === '학생').length}명`)] };
  },
  plan() {
    const ms = S.members, it = S.items;
    const kinds = Array.from(new Set(it.map(i => i.kind)));
    const last = (S.hist || []).slice(-1)[0];
    const B = [Bk.title(`${yr()}학년도 교복 학교주관구매 계획`), Bk.center(sch()), Bk.blank(),
      Bk.h('Ⅰ. 추진 근거'), Bk.item('○ 「교육비 부담 경감을 위한 교복가격 안정화 방안」(’13.7., 교육부)'), Bk.item('○ 「교복구매 운영요령」(’17.6., 교육부)'), Bk.item('○ 「교복 학교주관구매 가이드북」(경기도교육청)'),
      Bk.h('Ⅱ. 목적'), Bk.item('○ 교복의 세부사양 제시, 적정 품질 및 가격 입찰을 통한 양질의 교복 제공'), Bk.item('○ 수요자 중심 교복구매 실현 및 품질의 보장과 사후 수선 등의 용이성 확보'), Bk.item('○ 학교 주관구매로 교복 업체의 불공정 거래행위의 견제 역할 수행'),
      Bk.h('Ⅲ. 기본 방향'), Bk.item('○ 교복과 관련된 사항의 전반은 학교운영위원회에서 심의하고, 학교주관구매는 교사와 학부모, 학생대표로 구성된 「교복선정위원회」를 주체로 함'),
      Bk.item(`○ ${yr()}학년도에 입학하는 신입생 교복(${kinds.join('/')})부터 시행`), Bk.item('○ 교복 디자인, 구매절차 등은 「학생 교복 및 체육복에 관한 규정」, 「교복 학교주관구매 가이드북」에 따름'),
      Bk.item(`○ 교복가격 안정을 위한 상한가격 기준(${S.capYear}년 기준) 동복: ${won(S.caps.w)}원, 하복: ${won(S.caps.s)}원, 동복 체육복: ${won(S.caps.pew)}원, 하복 체육복: ${won(S.caps.pes)}원 적용 (상한가 기준은 정장형이므로 편한교복, 생활복의 상한가와는 무관함)`),
      Bk.h('Ⅳ. 기본 절차'), Bk.table([1, 3, 6], [['순', '추진 단계', '주요 추진 사항'], [1, '교복 디자인 선정·공개', '학교 구성원 의견수렴 후 디자인 선정'], [2, '교복 구매 계획 수립', '교육청이 정한 상한가격을 반영하여 교복 구매 계획 수립'], [3, '학교운영위원회 심의', '교복 구매 계획을 학교운영위원회에 심의'], [4, '사전규격 공개 및 입찰 공고', '사전규격 공개대상: 추정가격 5천만원 이상\n입찰 공고 시 관련 법령과 규정을 준수'], [5, '교복 납품 사업자 선정', '1단계: 규격 심사, 2단계: 가격 경쟁(규격·가격 분리 동시입찰)'], [6, '신입생 대상 세부계획 안내', '교복 업체 및 치수 측정 방법 안내, 개인정보 이용 동의서 수합'], [7, '교복 구매 및 검사·검수', '수량 및 사양서 등 계약 내용 확인 후 검사·검수'], [8, '대금 지급 및 사후 평가', '학교회계 절차에 따라 처리, 교복 만족도 조사 등 구매 결과 평가']]),
      Bk.h('Ⅴ. 교복선정위원회'), Bk.p('1. 교복선정위원 구성'), Bk.item('○ 구성원칙: 교감을 위원장으로 하고 교사, 학부모, 학생대표로 구성(단, 학생 비율 50% 이상)'),
      ms.length ? Bk.table([1, 2, 2, 3], [['연번', '직책', '위원명', '비고']].concat(ms.map((m, i) => [i + 1, m.role, memName(m), m.pos || m.kind]))) : Bk.item('○ 위원 명단: (위원회 메뉴에서 입력)'),
      Bk.p('2. 교복선정위원회의 역할'), Bk.item('○ 업체 선정 평가 시 규격심사(제안서 평가) 중 주관적 평가 실시: 교복 규격 일치 여부, 완성도, A/S, 품목별 단가 비율의 적정성, 소비자 불만 처리방안의 적정성 등 심사'), Bk.item('○ 계약 후 수시로 제작 상황 확인(샘플검사, 원단검사 등), 납품 시 검사·검수단 구성, 전 품목 납품 후 만족도 조사 등 구매 결과 평가'),
      Bk.p('3. 학교 주관구매 기본 일정'), Bk.table([1, 6, 2.4, 2], [['단계', '추진 내용', '주체', '시기(까지)']].concat(S.steps.filter(s => s.no).sort((a, b) => a.no - b.no).map(s => [s.no, s.t, s.who, fdot(s.due)]))),
      Bk.h('Ⅵ. 세부 추진 계획'), Bk.p('1. 교복 구매 계획'), Bk.item('○ 교복 지원 품목'),
      ...kinds.map(k => Bk.sub(`- ${k}: ${it.filter(i => i.kind === k).map(i => i.n + (i.sex !== '공통' ? `(${i.sex})` : '')).join(', ')}`)),
      Bk.item(`○ 지원 예산 내에서 학교 제규정에 규정되어 있는 교복 지원 가능(1인당 ${won(S.support)}원 상당 현물 지원). 학생 1인당 교복 지원 예산 초과 시 수익자 부담으로 징수하되, 학부모 동의 후에 추진`),
      last ? Bk.item(`○ ${last.year}학년도 교복 만족도 조사 결과: ${last.score}점(100점 만점)${last.vendor ? `, 납품 업체 ${last.vendor}` : ''}`) : Bk.blank(),
      Bk.p('2. 교복 납품 사업자 선정'), Bk.item('○ 1단계 규격 심사(제안서 평가): 본교 합격 기준 점수 80점 이상 업체 모두 가격 입찰 참가, 블라인드 심사 의무 실시'), Bk.item('○ 평가위원 간 협의·대화 금지, 비밀평가 실시. 위원별 평가점수 중 최고점 및 최저점을 제외한 점수를 합산하여 산술평균'), Bk.item('○ 2단계 가격 경쟁: 1단계 규격적격자 중 최저가로 입찰한 자를 낙찰자로 결정'),
      Bk.p('3. 교복, 체육복 구매 인원 최종 확정 및 치수 측정'), Bk.item('○ 학생의 성장속도를 고려하여 가급적 동복과 하복의 측정시기를 달리하여 측정'), Bk.item(`○ 치수측정기간은 주말 포함 최소 5일 이상 확보${S.measure.from ? ` (${fdot(S.measure.from)} ~ ${fdot(S.measure.to)}, ${S.measure.place || ''})` : ''}`), Bk.item('○ 남학생은 남성이, 여학생은 여성이 치수 측정(가급적 보호자 동반)'),
      Bk.p('4. 교복, 체육복 배부 및 착용 시기'), Bk.item(`○ 동복·체육복 착용 시기: ${fdot(S.wear.w)}부터, 하복 및 생활복 착용 시기: ${fdot(S.wear.s)}경`), Bk.item('○ 동복 및 하복 착용 시기 전에 모든 학생에게 배부되도록 함'),
      Bk.p('5. 검사 및 검수'), Bk.item('○ 수량, 규격서 등 계약 내용 및 제조년월 표시 여부 등 라벨 불량 여부, 품질 표시 등 확인하여 검사 및 검수(교복 검사검수 체크리스트 활용)'),
      Bk.p('6. 대금 지급'), Bk.item('○ 검사를 완료한 후 계약상대자의 청구를 받은 날로부터 5일 이내 지급(공휴일, 토요일 제외)'),
      Bk.p('7. 평가·환류 및 만족도 조사'), Bk.item('○ 동복과 하복 납품 완료 후 만족도 조사 실시, 조사 항목별 평균점수와 전체 평균점수 산출, 교복 구매 가격을 학교정보공시 자료로 등록'),
      Bk.h('Ⅶ. 유의 사항'), Bk.item('○ 본 계획에 포함되지 않은 사항은 교육부 및 경기도교육청 관련 지침 및 교복 학교주관구매 가이드북을 바탕으로 교복선정위원회의 협의를 거쳐 결정함')];
    return { title: `${yr()}학년도 교복 학교주관구매 계획`, blocks: B.filter(b => b.k !== 'blank' || true) };
  },
  minutes(id) {
    const m = S.meetings.find(x => x.id === id); if (!m) throw new Error('회의 기록이 없습니다');
    const att = S.members.filter(x => (m.att || []).includes(x.id));
    const n = S.members.filter(x => x.role !== '간사').length, an = att.filter(x => x.role !== '간사').length;
    const ag = (m.agenda || '').split('\n').filter(Boolean);
    return { title: `${schoolYearOf(m.date)}학년도 제${m.no}회 교복선정위원회 협의록`, blocks: [Bk.title(`<${schoolYearOf(m.date)}학년도 제${m.no}회 교복선정위원회>`), Bk.table([1.3, 5], [
      ['회의일시', `${fdl(m.date)} (${m.s || ''} ~ ${m.e || ''})`], ['장소', m.place || ''],
      ['참석위원', `${att.map(x => `${x.role === '위원' ? '' : x.role + ' '}${x.name}(${x.pos || x.kind})`).join(', ')}\n재적 ${n}명 중 ${an}명 출석${an > n / 2 ? '(성원)' : '(과반 미달)'}`],
      ['회의주제', ag.map((a, i) => (ag.length > 1 ? `${i + 1}. ` : '') + a).join('\n')], ['회의내용', m.body || ''], ['협의결과', m.result || '']], 0),
      Bk.blank(), Bk.center(`위원장 ${S.members.find(x => x.role === '위원장')?.name || ''} (서명)          간사 ${S.teacher || S.members.find(x => x.role === '간사')?.name || ''} (서명)`)] };
  },
  report(id) {
    const m = S.meetings.find(x => x.id === id); if (!m) throw new Error('회의 기록이 없습니다');
    const ag = (m.agenda || '').split('\n').filter(Boolean);
    const an = S.members.filter(x => (m.att || []).includes(x.id) && x.role !== '간사').length;
    return { title: `제${m.no}회 교복선정위원회 회의 결과 보고`, blocks: [Bk.title(`제${m.no}회 교복선정위원회 회의 결과 보고`), Bk.p(`1. 관련: ${sch()} 교복선정위원회 운영 규정 제8조(회의록 작성)`), Bk.p(`2. ${fdl(m.date)} 개최한 제${m.no}회 교복선정위원회 회의 결과를 아래와 같이 보고합니다.`), Bk.item(`가. 일시·장소: ${fdl(m.date)} ${m.s || ''}~${m.e || ''}, ${m.place || ''}`), Bk.item(`나. 참석: 위원 ${an}명`), Bk.item(`다. 안건: ${ag.join(', ')}`), Bk.item('라. 협의 결과'), ...(m.result || '').split('\n').filter(Boolean).map(l => Bk.sub(l)), Bk.blank(), Bk.p('붙임  교복선정위원회 협의록 1부.  끝.')] };
  },
  judge() {
    const B = [Bk.title(`${yr()}학년도 교복 학교주관구매 규격 심사 종합일람표`), Bk.center(sch())];
    S.rounds.forEach(r => {
      const res = roundResult(r), js = judgesOf(), crit = CRIT[r.type];
      B.push(Bk.h(`${r.title} (객관 ${crit.obj.reduce((a, c) => a + c.g[0][0], 0)}점 + 주관 ${crit.subj.reduce((a, c) => a + c.g[0][0], 0)}점)`));
      B.push(Bk.p('1) 객관적 평가 및 가감점'));
      B.push(Bk.table([3].concat(r.samples.map(() => 1)), [['평가 항목'].concat(r.samples.map(s => `견본 ${s}`))].concat(crit.obj.map(c => [`${c.t}(${c.g[0][0]})`].concat(r.samples.map(s => { const v = ((r.obj || {})[s] || {})[c.k]; return v === undefined || v === '' ? '' : v; })))).concat([['가감점 합계'].concat(res.map(x => x.adjT))])));
      B.push(Bk.p('2) 주관적 평가(위원별 합계)'));
      B.push(Bk.table([2.4].concat(r.samples.map(() => 1)), [['평가위원'].concat(r.samples.map(s => `견본 ${s}`))].concat(js.map((m, i) => [`위원 ${i + 1}`].concat(r.samples.map(s => { const v = subjOf(r, m, s); return v ? v.v : ''; })))).concat([['최고·최저 제외 평균'].concat(res.map(x => x.avg == null ? '' : r1(x.avg)))])));
      B.push(Bk.p('3) 종합'));
      B.push(Bk.table([1.4, 1, 1, 1, 1, 1.2], [['견본', '객관', '주관', '가감', '합계', '판정']].concat(res.map(x => [x.smp, x.objT, x.avg == null ? '' : r1(x.avg), x.adjT, x.total ?? '', x.out ? '부적격(혼용률)' : x.total == null ? '' : x.pass ? '적격' : '부적격']))));
    });
    B.push(Bk.p('※ 객관적 평가는 계약담당자가 심사기준에 따라 평가, 주관적 평가는 교복선정위원회 평가위원들이 평가'), Bk.p('※ 위원별 평가점수 중 최고점 및 최저점을 제외한 점수를 합산하여 산술평균(최고점 또는 최저점이 2개 이상인 경우는 하나만 제외), 80점 이상 적격'), Bk.blank(), Bk.center(`${fdl(today())}    교복선정위원회 위원장 ${S.members.find(x => x.role === '위원장')?.name || ''} (서명)`));
    return { title: `${yr()}학년도 규격 심사 종합일람표`, blocks: B };
  },
  letter() {
    const L = parentLinkAll();
    return { title: `${yr()}학년도 신입생 교복 지원 사전신청 안내문`, blocks: [Bk.title(`${yr()}학년도 중학교 신입생 교복 지원 사전신청 안내문`),
      Bk.p(`안녕하십니까? 중학교 입학을 진심으로 축하드리며 ${yr()}학년도 신입생 교복 지원 사전신청에 대하여 안내해 드립니다.`),
      Bk.p(`학생 간 교육격차 해소로 평등한 교육 환경을 조성하기 위해 「경기도 학교 교복 지원 조례」에 따라 경기도교육청(50%)-경기도(25%)-시·군(25%)이 함께 재원을 분담하여 중·고등학교 1학년 신입생(타시도 및 국외에서 전입한 1학년생 포함)에게 ${won(S.support / 10000)}만원 상당의 교복을 현물로 지원하고 있습니다.`),
      Bk.p('교복은 일정 기간의 제작 기간이 필요하여 사전에 신청을 받아 주문에 들어갑니다. 입학일 기준 지원 대상이 아니면 교복을 신청할 수 없으며, 전출(전학/국외 유학)이 예정된 경우에는 반드시 사전에 학교에 알려 주시고, 사전 통보 없이 교복을 구매하는 일이 없도록 유의하여 주시기 바랍니다.'),
      Bk.p('교복 착용 시기, 치수 측정 및 수령 등 세부사항은 학교 안내를 통해 반드시 확인하시고, 학교의 안내 없이 교복을 개별적으로 구매하여 지원받지 못하는 일이 없도록 유의하시기 바랍니다. (※ 개별구매 시 교복지원 불가)'),
      Bk.p(`정확한 물량 파악을 위하여 아래 〈교복 지원 신청서〉와 〈개인정보 수집·이용 및 제3자 제공 동의서〉를 작성하여 제출하여 주시기 바랍니다. 휴대폰으로도 신청할 수 있습니다(개인 QR 쪽지 또는 ${L} 에서 개인코드 입력).`),
      Bk.blank(), Bk.center(`${yr()}년 1월   일`), Bk.center(`${sch()}장`), Bk.blank(),
      Bk.h('교복 지원 신청서'), Bk.p('※ 아래 희망하는 곳의 (  )에 "○"표 하시기 바랍니다.'),
      Bk.table([1, 1], [[`${sch()}에서 교복 지원 희망`, '교복 지원을 비희망(전학 간 학교에서 교복 지원)'], ['(    )', '(    )\n전학/유학 예정 시기:    월\n전학/유학 예정 학교:      지역       학교']]),
      Bk.p('학생: 졸업(예정) (        )초등학교 6학년 (   )반 (   )번 이름(          )'), Bk.p(`배정학교 ${sch()} 신입생 배정번호(          ) 전화번호(              )`), Bk.p('보호자(법정대리인):              (서명)   전화번호(              )'),
      Bk.h('개인정보 수집·이용 및 제3자 정보 제공 동의서'), Bk.p('○ 수집되는 개인정보는 「개인정보보호법」에 따라 보호되며, 동 법률에 따라 수집·이용 동의가 필요합니다.'),
      Bk.item(`1. 수집·이용 목적: ${yr()}년 중학교 신입생 교복비 현물 지원에 사용`), Bk.item('2. 수집 항목: 학생(졸업학교명, 학년, 반, 번호, 성명, 신입생 배정번호, 전학 예정 시기, 전학 지역, 전학 학교명), 전화번호, 보호자(성명, 전화번호)'), Bk.item('3. 이용 및 보유 기간: 신청 학생의 학교 입학 및 전학 등 후 6개월간'), Bk.item('4. 동의를 거부할 수 있으며, 동의 거부 시 교복 지원을 받을 수 없습니다.'), Bk.bold('개인정보 수집·이용 동의   □ 예   □ 아니요'),
      Bk.p('○ 수집되는 개인정보는 「개인정보보호법」에 따라 보호되며, 동 법률에 따라 제3자 제공 동의가 필요합니다.'),
      Bk.item(`1. 제공 기관: ${yr()}년도 학교주관구매 교복 선정 업체${S.vendor.n ? `(${S.vendor.n})` : ''}`), Bk.item(`2. 제공받는 자의 이용 목적: ${yr()}년도 중학교 신입생 교복 현물 지급`), Bk.item('3. 제공 항목: 학생(배정 중학교명, 학생명, 신입생 배정번호), 보호자(성명, 전화번호)'), Bk.item('4. 이용 및 보유 기간: 해당 중학교 신청 학생의 교복 지급 기간'), Bk.item('5. 동의를 거부할 수 있으며, 동의 거부 시 교복 지원을 받을 수 없습니다.'), Bk.bold('개인정보 제3자 제공 동의   □ 예   □ 아니요'),
      Bk.blank(), Bk.center(`${sch()}장 귀하`)] };
  },
  buy() {
    const it = S.items, w = it.filter(i => i.kind === '동복'), s = it.filter(i => i.kind === '하복' || i.kind === '생활복'), e = it.filter(i => !['동복', '하복', '생활복'].includes(i.kind));
    const rows = [['구분', '품목', '단가(원)']].concat(w.map(i => ['동복', i.n + (i.sex !== '공통' ? `(${i.sex})` : ''), i.price ? won(i.price) : ''])).concat([['동복 소계', '', won(w.reduce((a, i) => a + num(i.price), 0))]]).concat(s.map(i => [i.kind, i.n, i.price ? won(i.price) : ''])).concat(e.map(i => [i.kind, i.n, i.price ? won(i.price) : '']));
    return { title: `${yr()}학년도 신입생 교복 구매 안내문`, blocks: [Bk.title(`${yr()}학년도 중학교 신입생 교복 구매 안내문`),
      Bk.p(`경기도교육청-경기도-시·군이 재원을 분담하여 ${yr()}년도 중학교 1학년 신입생(타시·도 및 국외에서 전입한 1학년생 포함)에게 교복을 현물로 지원합니다. 본교는 교복선정위원회와 공개경쟁입찰을 거쳐 아래 업체를 교복 납품 업체로 선정하였습니다.`),
      Bk.p(`학생들은 선정된 교복 업체에서 교복을 현물로 지급받게 되며, 교복 착용은 ${fdot(S.wear.w)}부터이오니 아래 업체와 측정 기간을 참고하시어 치수 측정을 완료하여 주시기 바랍니다.`),
      Bk.warn('※ 전출이 예정되어 있음에도 학교에 사전 통보 없이 교복을 구입하고 타시도 및 국외로 전출하는 일이 없도록 유의'),
      Bk.item(`○ 본교 교복 납품 업체: ${vnd()} (☎ ${S.vendor.tel || ''}, ${S.vendor.addr || ''})`),
      Bk.item(`○ 치수 측정 및 구매 기간: ${fdl(S.measure.from)} ~ ${fdl(S.measure.to)}${S.measure.place ? ', ' + S.measure.place : ''}${S.measure.time ? ', ' + S.measure.time : ''}`),
      ...(S.measure.plan || []).map(p => Bk.sub(`- ${fd(p.d)} ${p.cls}${/^\d/.test(p.cls) ? '반' : ''} ${p.t || ''}`)),
      Bk.item('○ 지급 품목 및 단가'), Bk.table([1.2, 3, 1.4], rows),
      Bk.item('○ 교복 사이즈 교환 및 A/S 안내'), Bk.sub(`- 무상 A/S 기간: ${fdot(S.vendor.asFrom)} ~ ${fdot(S.vendor.asTo)}`), Bk.sub(`- 사이즈 교환 가능 기간: ${fdot(S.vendor.exFrom)} ~ ${fdot(S.vendor.exTo)}`), Bk.sub(`- A/S 지정 업체: ${S.vendor.asShop || vnd()}`), Bk.sub('- A/S 내용: 기장 수선, 허리 수선, 해진 부위 수선, 단추, 지퍼, 바느질 등'),
      Bk.blank(), Bk.center(`${yr()}년   월   일`), Bk.center(`${sch()}장`)] };
  },
  draft() {
    return { title: '가정통신문 발송 기안 본문', blocks: [Bk.p(`제목  가정통신문 발송(${yr()}학년도 신입생 교복 지원 및 치수(사이즈) 측정 안내)`), Bk.blank(), Bk.p('1. 관련: (교육지원청 공문 번호·날짜)'), Bk.p(`2. ${yr()}학년도 신입생 교복 지원 및 치수(사이즈) 측정 안내에 대한 가정통신문을 아래와 같이 발송하고자 합니다.`), Bk.item(`가. 발송 대상: ${yr()}학년도 신입생 및 학부모`), Bk.item('나. 발송 방법'), Bk.sub('1) 학교 홈페이지 탑재(  .  .  .)'), Bk.sub('2) 신입생 예비소집일 학생 편으로 서면 배부(  .  .  .)'), Bk.sub('3) 개인별 QR 쪽지로 휴대폰 신청 안내'), Bk.blank(), Bk.p(`붙임  (가정통신문) ${yr()}학년도 신입생 교복 지원 및 치수(사이즈) 측정 안내 1부.  끝.`)] };
  },
  inspect() {
    const tg = target();
    const B = [Bk.title(`${yr()}학년도 교복 검사·검수 결과`), Bk.center(`${sch()} · 납품 업체 ${vnd()}`)];
    BATCH.forEach(b => {
      const d = S.dlv[b.k] || { chk: {} }; const got = tg.filter(s => (s.rcv || {})[b.k]).length;
      B.push(Bk.h(`${b.t}${d.date ? ` (납품일 ${fdot(d.date)})` : ''}`), Bk.p(`납품 수량 ${d.cnt === '' || d.cnt == null ? '-' : d.cnt}  /  지급 대상 ${tg.length}명  /  수령 확인 ${got}명`));
      B.push(Bk.table([5, 1.4, 2.6], [['점검 사항', '이상 유무', '조치']].concat(INSPECT.map((t, i) => { const c = (d.chk || {})[i] || {}; return [t, c.v === '없음' ? '이상 없음' : c.v === '이상' ? '이상 있음' : c.v || '', c.m || '']; }))));
    });
    B.push(Bk.blank(), Bk.center(`${fdl(today())}   검사·검수자            (서명)`));
    return { title: `${yr()}학년도 교복 검사검수 결과`, blocks: B };
  },
  sign() {
    const tg = target().sort(byNum); const cls = classList();
    const B = [];
    const groups = cls.length ? cls.map(c => [c + '반', tg.filter(s => s.cls === c)]) : [['전체', tg]];
    groups.forEach(([g, list], gi) => {
      B.push(Bk.title(`${yr()}학년도 신입생 교복 배부 확인서 (${g})`), Bk.center(`${sch()} · ${vnd()}`));
      B.push(Bk.table([1, 2.2, 1.6, 1.6, 2, 2], [['번호', '이름', '하복 선택', '하의', '동복·체육복 수령', '하복·생활복 수령']].concat(list.map(s => [s.num || s.no, s.name, s.summer, s.bottom, (s.rcv || {}).w ? '✓' : '', (s.rcv || {}).s ? '✓' : '']))));
      B.push(Bk.p(`담임 확인:            (서명)        계 ${list.length}명`)); if (gi < groups.length - 1) B.push(Bk.blank());
    });
    return { title: `${yr()}학년도 교복 배부 확인서`, blocks: B };
  },
  claims() {
    return { title: '교복 하자·교환 처리 대장', blocks: [Bk.title(`${yr()}학년도 교복 하자·교환 처리 대장`), Bk.table([1.4, 2, 1.6, 3.4, 1.3], [['접수일', '학생', '품목', '내용', '상태']].concat(S.claims.map(c => { const s = S.students.find(x => x.id === c.sid); return [fdot(c.d), s ? `${stuLabel(s)} ${s.name}` : '', c.item, c.what, c.st]; })))] };
  },
  sat(id) {
    const sv = S.surveys.find(v => v.id === id); if (!sv) throw new Error('설문이 없습니다'); const st = satStats(sv);
    const B = [Bk.title(`${sv.title} 결과`), Bk.center(sch()), Bk.h('1. 개요'), Bk.item(`○ 응답: ${st.n}명 (${Object.entries(st.byWho).map(([k, v]) => `${k} ${v.n}명`).join(', ')})`), Bk.item(`○ 납품 업체: ${vnd()}`),
      Bk.h('2. 결과'), Bk.item(`○ 전체 평균: ${st.all == null ? '-' : r1(st.all)}점(100점 만점)`), ...Object.entries(st.byWho).map(([k, v]) => Bk.sub(`- ${k}: ${r1(v.avg)}점 (10점 만점 ${r1(v.avg / 10)}점)`)),
      Bk.item('○ 영역별 평균(10점 만점): ' + Object.entries(st.grpAvg).map(([g, v]) => `${g} ${v == null ? '-' : r1(v)}`).join(', ')),
      Bk.table([1.4, 4].concat(st.cats.map(() => 1)), [['영역', '문항'].concat(st.cats)].concat(SAT_Q.map((q, i) => [q[0], `${i + 1}) ${q[1]}`].concat(st.qAvg[i].map(v => v == null ? '-' : r1(v)))))),
      Bk.h('3. 기타 의견'), ...(keywords(st.texts).length ? [Bk.item('○ 자주 나온 말: ' + keywords(st.texts).map(([w, n]) => `${w}(${n})`).join(', '))] : []), ...st.texts.slice(0, 60).map(x => Bk.sub(`- ${x.t}${x.who ? ` (${x.who})` : ''}`)),
      Bk.h('4. 환류'), Bk.item('○ 결과를 교복선정위원회에서 검토하여 다음 학년도 규격 심사의 만족도 가감점 및 품질 기준에 반영')];
    return { title: `${sv.title} 결과`, blocks: B };
  },
  free(id) {
    const sv = S.surveys.find(v => v.id === id); if (!sv) throw new Error('설문이 없습니다'); const st = freeStats(sv);
    const who = {}; st.rs.forEach(r => who[r.who || '기타'] = (who[r.who || '기타'] || 0) + 1);
    const B = [Bk.title(`<${sv.title} 결과>`), Bk.item(`○ 참여 인원: ${st.n}명(${Object.entries(who).map(([k, v]) => `${k} ${v}명`).join(', ')})`)];
    st.qs.forEach((x, i) => {
      B.push(Bk.h(`${i + 1}. ${x.q.q}`));
      if (x.texts) { const kw = keywords(x.texts); if (kw.length) B.push(Bk.item('○ 자주 나온 말: ' + kw.map(([w, n]) => `${w}(${n})`).join(', '))); x.texts.slice(0, 80).forEach(t => B.push(Bk.sub(`- ${t.t}`))); }
      else B.push(Bk.table([3, 1, 1], [['보기', '응답 수', '비율']].concat(Object.entries(x.c).sort((a, b) => b[1] - a[1]).map(([o, n]) => [o, n, x.n ? Math.round(n / x.n * 100) + '%' : '-']))));
    });
    return { title: `${sv.title} 결과`, blocks: B };
  },
  plog() {
    const all = (S.plogOld || []).concat((S.plog || []).map(l => Object.assign({ year: S.year }, l)));
    return { title: '교복 지원 관련 개인정보 처리대장', blocks: [Bk.title('교복 지원 관련 개인정보 처리대장'), Bk.p('1. 관련: 「개인정보 보호법」 제21조(개인정보의 파기), 교복 학교주관구매 가이드북 「개인정보 보호 관련 유의사항」'), Bk.table([1.5, 1, 2.6, 1.4, 1.4, 1.6, 1.4], [['일자', '학년', '제3자 제공 내역', '인원', '보관 방법', '사업자 회수·파기', '파기 일시']].concat(all.map(l => [fdot(l.d), '1학년', `${l.who} / ${l.what}`, l.cnt ? l.cnt + '명' : '', l.how || '', l.end || '', l.del ? fdot(l.del) : '']))), Bk.p('※ 교복 사업자에게 개인정보 취급 전 서약서를 받아 처리대장에 첨부')] };
  },
  pledge() {
    return { title: '개인정보 파기 서약서', blocks: [Bk.title('개인정보 파기 서약서'), Bk.blank(), Bk.p(`당사는 교복 지원사업을 위한 공급자로서 교복 지원 과정에서 취득한 학생 및 학부모의 개인정보의 사용이 불필요할 경우 지체 없이 그 개인정보를 파기할 것이며, 추후 당사의 고의 또는 과실로 인하여 파기되어야 할 개인정보가 유출되었을 경우, 「개인정보 보호법」 제39조의2(손해배상의 청구)와 관련하여 이의를 제기하지 않을 것을 서약합니다.`), Bk.blank(), Bk.center('20   년   월   일'), Bk.blank(), Bk.p(`소    속 : ${S.vendor.n || ''}`), Bk.p('직    위 :'), Bk.p('서 약 인 :                    (서명)'), Bk.blank(), Bk.center(`${sch()}장 귀하`)] };
  }
};
const schoolYearOf = d => { if (!d) return yr(); const x = pd(d); return x.getMonth() >= 2 ? x.getFullYear() : x.getFullYear() - 1; };

/* ───────── 링크 화면 공통 ───────── */
const shell = (title, sub, body) => { $('#app').innerHTML = `<div style="max-width:720px;margin:0 auto"><div class="top">${LOGO}<h1>${esc(title)}<small>${esc(sub)}</small></h1></div>${body}${FOOT}</div>`; };
async function loadPub(code) { const [pub, meta] = await Promise.all([api(RP(code) + '/pub'), api(RP(code) + '/meta')]); if (!pub || !meta) throw new Error('링크가 맞지 않거나 담당 선생님이 아직 준비 중입니다.'); return { pub, pk: meta.pk }; }
const radios = (name, opts, cur) => `<div class="seg" role="radiogroup">${opts.map(o => `<button type="button" class="${cur === o ? 'on' : ''}" data-a="pick" data-n="${name}" data-v="${esc(o)}" role="radio" aria-checked="${cur === o}">${esc(o)}</button>`).join('')}</div>`;

/* ───────── 학부모: 지원 신청·동의 ───────── */
let PP = null;
async function parentPage(code, pc) {
  shell('교복 지원 신청', '불러오는 중…', '<div class="empty">불러오는 중…</div>');
  try { const { pub, pk } = await loadPub(code); PP = { code, pub, pk, f: LS.get(`gb.p.${code}.${pc}`, null) || { code: (pc || '').toUpperCase(), name: '', apply: '', cA: '', cB: '', guardian: '', tel: '', summer: '', bottom: '', tw: '', tp: '', pick: [] }, done: !!LS.get(`gb.pd.${code}.${pc}`, 0) }; if (!PP.f.code) PP.f.code = (pc || '').toUpperCase(); pRender(); }
  catch (e) { shell('교복 지원 신청', '', `<div class="card"><p>${esc(e.message)}</p></div>`); }
}
function pRender() {
  const { pub, f } = PP; const y = pub.year, sch_ = pub.school;
  if (pub.open === false) return shell(`${sch_} 교복 지원 신청`, `${y}학년도 신입생`, '<div class="card"><h2>신청 기간이 끝났습니다</h2><p>바뀐 내용이 있으면 학교 교복 담당 선생님께 연락해 주세요.</p></div>');
  if (PP.done) return shell(`${sch_} 교복 지원 신청`, `${y}학년도 신입생`, `<div class="card hl"><h2>신청을 받았습니다</h2><dl class="kv"><dt>학생</dt><dd>${esc(f.name)}</dd><dt>지원</dt><dd>${esc(f.apply)}</dd><dt>개인정보 동의</dt><dd>수집·이용 ${esc(f.cA)}, 제3자 제공 ${esc(f.cB)}</dd>${f.summer ? `<dt>하복 선택</dt><dd>${esc(f.summer)}</dd>` : ''}</dl><p class="sm mu" style="margin-top:10px">내용은 담당 선생님만 열어 볼 수 있게 잠겨서 전달됩니다. 바꾸려면 아래 버튼으로 다시 내면 마지막 것만 남습니다.</p><button class="btn s" data-a="pAgain" type="button">다시 고치기</button></div>${pInfo(pub)}`);
  const v = pub.vendor || {}, items = pub.items || [];
  const total = items.filter(i => (f.pick || []).includes(i.n)).reduce((a, i) => a + num(i.price), 0);
  shell(`${sch_} 교복 지원 신청`, `${y}학년도 신입생 · 휴대폰으로 신청`, `
  <div class="card"><p class="sm">경기도교육청·경기도·시군이 함께 신입생에게 <b>${won(pub.support / 10000)}만원 상당의 교복을 현물로</b> 지원합니다. 아래 신청과 개인정보 동의를 해 주셔야 교복을 주문할 수 있습니다. 개별 구매하면 지원받지 못하니 학교 안내를 기다려 주세요.</p></div>
  <div class="card"><h3>1. 학생 확인</h3><div class="g2">${pf('개인코드', `<input type="text" id="f_code" value="${esc(f.code)}" maxlength="6" class="mono" autocapitalize="characters" placeholder="가정통신문 쪽지 6자리">`)}${pf('학생 이름', `<input type="text" id="f_name" value="${esc(f.name)}" placeholder="예: 홍길동">`)}</div></div>
  <div class="card"><h3>2. 교복 지원 신청</h3>${radios('apply', ['희망', '비희망', '전학예정'], f.apply)}
   <p class="xs mu" style="margin-top:6px">비희망은 전학 간 학교에서 지원받는 경우입니다. 전학·유학이 예정되어 있으면 꼭 알려 주세요.</p>
   ${f.apply === '전학예정' || f.apply === '비희망' ? `<div class="g2" style="margin-top:8px">${pf('전학·유학 예정 시기', `<input type="text" id="f_tw" value="${esc(f.tw)}" placeholder="예: 3월">`)}${pf('예정 지역·학교', `<input type="text" id="f_tp" value="${esc(f.tp)}" placeholder="예: 서울 ○○중">`)}</div>` : ''}</div>
  <div class="card"><h3>3. 개인정보 동의</h3>
   <details open><summary class="sm"><b>개인정보 수집·이용</b></summary><p class="xs">1. 목적: ${y}년 신입생 교복비 현물 지원 2. 항목: 학생(졸업학교, 학년, 반, 번호, 성명, 배정번호, 전학 예정 시기·지역·학교), 전화번호, 보호자(성명, 전화번호) 3. 보유: 입학 및 전학 등 후 6개월 4. 동의를 거부할 수 있으며, 거부 시 교복 지원을 받을 수 없습니다.</p></details>
   ${radios('cA', ['동의', '동의 안 함'], f.cA)}
   <details open style="margin-top:12px"><summary class="sm"><b>개인정보 제3자 제공</b></summary><p class="xs">1. 제공 기관: ${y}년도 학교주관구매 교복 선정 업체${v.n ? `(${esc(v.n)})` : ''} 2. 목적: 신입생 교복 현물 지급 3. 항목: 학생(배정 학교명, 학생명, 배정번호), 보호자(성명, 전화번호) 4. 보유: 교복 지급 기간 5. 동의를 거부할 수 있으며, 거부 시 교복 지원을 받을 수 없습니다.</p></details>
   ${radios('cB', ['동의', '동의 안 함'], f.cB)}
   <div class="g2" style="margin-top:12px">${pf('보호자 성명', `<input type="text" id="f_g" value="${esc(f.guardian)}">`)}${pf('보호자 전화', `<input type="tel" id="f_t" value="${esc(f.tel)}" placeholder="010-">`)}</div></div>
  ${f.apply === '희망' && (pub.choice || {}).summer ? `<div class="card"><h3>4. 하복 고르기</h3>${radios('summer', ['하복', '생활복', '둘 다'], f.summer)}<p class="xs mu" style="margin-top:6px">둘 다 고르면 지원액을 넘는 금액은 직접 부담할 수 있습니다.</p></div>` : ''}
  ${f.apply === '희망' && (pub.choice || {}).bottom ? `<div class="card"><h3>${(pub.choice || {}).summer ? '5' : '4'}. 하의 (여학생)</h3>${radios('bottom', ['치마', '바지', '해당 없음'], f.bottom)}</div>` : ''}
  ${f.apply === '희망' && (pub.choice || {}).calc && items.some(i => i.price) ? `<div class="card"><h3>지원금 안에서 품목 골라 보기</h3><p class="xs mu">계약 단가 기준 계산입니다. 최종 품목은 학교 안내를 따릅니다.</p>${items.filter(i => i.price).map(i => `<label class="chk" style="display:flex"><input type="checkbox" data-a="pickItem" data-v="${esc(i.n)}" ${(f.pick || []).includes(i.n) ? 'checked' : ''}><span style="flex:1">${esc(i.n)} <span class="xs mu">${esc(i.kind)}</span></span><b>${won(i.price)}원</b></label>`).join('')}<div class="row" style="margin-top:8px"><span>합계 <b>${won(total)}원</b></span><span class="sp"></span>${total <= pub.support ? `<span class="pill ok">지원금 안 · ${won(pub.support - total)}원 남음</span>` : `<span class="pill no">${won(total - pub.support)}원 자부담</span>`}</div></div>` : ''}
  <button class="btn pri wide" data-a="pSend" type="button" style="min-height:52px;font-size:17px">신청 내기</button>
  ${pInfo(pub)}`);
}
const pf = (l, h) => `<div><label class="f">${l}</label>${h}</div>`;
function pInfo(pub) {
  const v = pub.vendor || {}, m = pub.measure || {};
  return `<div class="card flat"><h3>치수 측정·업체 안내</h3><dl class="kv">${v.n ? `<dt>업체</dt><dd>${esc(v.n)} ${esc(v.tel || '')}</dd>` : ''}${v.addr ? `<dt>주소</dt><dd>${esc(v.addr)}</dd>` : ''}${m.from ? `<dt>측정 기간</dt><dd>${fdl(m.from)} ~ ${fdl(m.to)}</dd>` : ''}${m.place ? `<dt>장소</dt><dd>${esc(m.place)}</dd>` : ''}${m.time ? `<dt>시간</dt><dd>${esc(m.time)}</dd>` : ''}${(m.plan || []).map(p => `<dt>${fd(p.d)}</dt><dd>${esc(p.cls)}${/^\d/.test(p.cls) ? '반' : ''} ${esc(p.t || '')}</dd>`).join('')}${pub.wear && pub.wear.w ? `<dt>착용</dt><dd>동복 ${fdot(pub.wear.w)}부터${pub.wear.s ? `, 하복 ${fdot(pub.wear.s)}경` : ''}</dd>` : ''}${v.exFrom ? `<dt>사이즈 교환</dt><dd>${fdot(v.exFrom)} ~ ${fdot(v.exTo)}</dd>` : ''}${v.asFrom ? `<dt>무상 A/S</dt><dd>${fdot(v.asFrom)} ~ ${fdot(v.asTo)} ${esc(v.asShop || '')}</dd>` : ''}</dl><p class="xs mu" style="margin-top:8px">보호자와 함께 측정해 주세요. 동복과 하복 사이즈를 다르게 주문할 수 있습니다.</p></div>`;
}
function pGrab() { if (!PP) return; const f = PP.f; const g = (id, k) => { const el = $('#' + id); if (el) f[k] = el.value.trim(); }; g('f_code', 'code'); g('f_name', 'name'); g('f_tw', 'tw'); g('f_tp', 'tp'); g('f_g', 'guardian'); g('f_t', 'tel'); f.code = (f.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
ACT.pick = el => { if (PP) { pGrab(); PP.f[el.dataset.n] = el.dataset.v; pRender(); } else if (SVP) { svGrab(); SVP.who = el.dataset.v; svRender(); } };
ACT.pickItem = el => { pGrab(); const a = PP.f.pick || []; PP.f.pick = el.checked ? a.concat(el.dataset.v) : a.filter(x => x !== el.dataset.v); pRender(); };
ACT.pAgain = () => { PP.done = false; pRender(); };
ACT.pSend = async el => {
  pGrab(); const f = PP.f;
  if (f.code.length !== 6) return toast('개인코드 6자리를 넣어 주세요');
  if (PP.pub.cs && PP.pub.cs.length) { const h = (await sha(PP.code + '|' + f.code)).slice(0, 10); if (!PP.pub.cs.includes(h)) return toast('개인코드가 맞지 않습니다. 쪽지의 6자리를 다시 확인해 주세요', 4000); }
  if (!f.name) return toast('학생 이름을 넣어 주세요');
  if (!f.apply) return toast('지원 신청(희망·비희망·전학예정)을 골라 주세요');
  if (!f.cA || !f.cB) return toast('개인정보 동의 두 가지를 골라 주세요');
  if (f.apply === '희망' && (f.cA !== '동의' || f.cB !== '동의') && !await confirmBox('동의하지 않으면', '개인정보에 동의하지 않으면 교복 지원을 받을 수 없습니다. 이대로 낼까요?', '그래도 내기', 'alt')) return;
  if (f.apply === '희망' && !f.guardian) return toast('보호자 성명을 넣어 주세요');
  el.disabled = true;
  try {
    const body = { name: f.name, apply: f.apply, cA: f.cA === '동의', cB: f.cB === '동의', guardian: f.guardian, tel: f.tel, summer: f.apply === '희망' ? f.summer : '', bottom: f.apply === '희망' && f.bottom !== '해당 없음' ? f.bottom : '', transfer: f.tw || f.tp ? { when: f.tw, where: f.tp } : null, pick: f.pick && f.pick.length ? f.pick : null };
    const sealed = await sealTo(PP.pk, body); sealed.at = Date.now();
    await api(RP(PP.code) + '/in/p/' + await sha(PP.code + '|' + f.code), 'PUT', sealed);
    LS.set(`gb.p.${PP.code}.${f.code}`, f); LS.set(`gb.pd.${PP.code}.${f.code}`, 1); PP.done = true; pRender(); window.scrollTo(0, 0);
  } catch (e) { toast(e.message, 4000); el.disabled = false; }
};

/* ───────── 위원: 규격 심사 비밀 채점 ───────── */
let JP = null;
async function judgePage(code, tok) {
  shell('규격 심사 채점', '불러오는 중…', '<div class="empty">불러오는 중…</div>');
  try { const { pub, pk } = await loadPub(code); if (!pub.judges || !pub.judges[tok]) throw new Error('이 채점 링크는 쓸 수 없습니다. 담당 선생님께 새 링크를 받아 주세요.'); const open = Object.entries(pub.rounds || {}).filter(([, r]) => r.open); JP = { code, tok, pub, pk, rid: (open[0] || Object.entries(pub.rounds)[0] || [])[0], smp: 0 }; jRender(); }
  catch (e) { shell('규격 심사 채점', '', `<div class="card"><p>${esc(e.message)}</p></div>`); }
}
const jKey = () => `gb.j.${JP.code}.${JP.tok}.${JP.rid}`;
function jRender() {
  const { pub } = JP; const r = pub.rounds[JP.rid]; const me = pub.judges[JP.tok];
  if (!r) return shell('규격 심사 채점', pub.school, '<div class="card"><p>준비된 심사가 없습니다.</p></div>');
  const sc = LS.get(jKey(), {}); const crit = CRIT[r.type].subj; const sent = LS.get(jKey() + '.sent', 0);
  const smp = r.samples[JP.smp] || r.samples[0];
  const tot = s => crit.reduce((a, c) => a + (sc[s] && sc[s][c.k] != null ? num(sc[s][c.k]) : 0), 0);
  const full = s => crit.every(c => sc[s] && sc[s][c.k] != null);
  shell(`${pub.school} 규격 심사`, `${me.label} · 주관적 평가 ${crit.reduce((a, c) => a + c.g[0][0], 0)}점`, `
  <div class="row" style="margin-bottom:10px">${Object.entries(pub.rounds).map(([id, x]) => `<button class="chip ${id === JP.rid ? 'on' : ''}" data-a="jRound" data-v="${id}" type="button">${esc(x.title)}${x.open ? '' : ' (닫힘)'}</button>`).join('')}</div>
  ${!r.open ? '<div class="note w">지금은 채점을 받지 않습니다. 담당 선생님이 채점 받기를 켜면 낼 수 있습니다. 미리 적어 둘 수는 있습니다.</div>' : ''}
  <div class="note">다른 위원의 점수는 보이지 않고, 낸 점수는 담당 선생님만 열어 볼 수 있게 잠겨서 갑니다. 위원끼리 협의·대화 없이 블라인드 견본의 품질만 보고 매겨 주세요.</div>
  <div class="row" style="margin:10px 0">${r.samples.map((s, i) => `<button class="chip ${i === JP.smp ? 'on' : ''}" data-a="jSmp" data-v="${i}" type="button">견본 ${esc(s)} ${full(s) ? `· ${tot(s)}점` : ''}</button>`).join('')}</div>
  <div class="card"><h2>견본 ${esc(smp)}</h2>
   ${crit.map(c => `<div style="margin-bottom:14px"><label class="f">${esc(c.t)} <span>${c.g[0][0]}점</span></label><div class="grade">${c.g.map(([p, t]) => `<button type="button" class="${sc[smp] && String(sc[smp][c.k]) === String(p) ? 'on' : ''}" data-a="jPick" data-k="${c.k}" data-v="${p}">${p}<small>${esc(t)}</small></button>`).join('')}</div></div>`).join('')}
   <div class="row"><span class="big">${tot(smp)}</span><span class="mu">/ ${crit.reduce((a, c) => a + c.g[0][0], 0)}점</span><span class="sp"></span>${JP.smp < r.samples.length - 1 ? `<button class="btn" data-a="jSmp" data-v="${JP.smp + 1}" type="button">다음 견본</button>` : ''}</div>
  </div>
  <button class="btn pri wide" data-a="jSend" type="button" style="min-height:52px;font-size:17px" ${r.open ? '' : 'disabled'}>${sent ? '고친 점수로 다시 내기' : '모든 견본 점수 내기'}</button>
  ${sent ? `<p class="sm mu" style="text-align:center;margin-top:8px">${fdt(sent)}에 냈습니다. 채점이 닫히기 전까지 고쳐서 다시 낼 수 있습니다.</p>` : ''}`);
}
ACT.jRound = el => { JP.rid = el.dataset.v; JP.smp = 0; jRender(); };
ACT.jSmp = el => { JP.smp = +el.dataset.v; jRender(); window.scrollTo(0, 0); };
ACT.jPick = el => { const r = JP.pub.rounds[JP.rid]; const smp = r.samples[JP.smp]; const sc = LS.get(jKey(), {}); sc[smp] = sc[smp] || {}; sc[smp][el.dataset.k] = num(el.dataset.v); LS.set(jKey(), sc); jRender(); };
ACT.jSend = async el => {
  const r = JP.pub.rounds[JP.rid]; const sc = LS.get(jKey(), {}); const crit = CRIT[r.type].subj;
  const miss = r.samples.filter(s => !crit.every(c => sc[s] && sc[s][c.k] != null));
  if (miss.length) return toast(`견본 ${miss.join(', ')}의 점수를 다 매겨 주세요`, 3500);
  el.disabled = true;
  try { const fresh = await api(RP(JP.code) + '/pub/rounds/' + JP.rid); if (!fresh || !fresh.open) { el.disabled = false; return toast('채점이 닫혔습니다. 담당 선생님께 알려 주세요', 4000); } const sealed = await sealTo(JP.pk, { sc }); sealed.at = Date.now(); await api(RP(JP.code) + `/in/j/${JP.rid}/${JP.tok}`, 'PUT', sealed); LS.set(jKey() + '.sent', sealed.at); toast('냈습니다. 수고하셨습니다'); jRender(); }
  catch (e) { toast(e.message, 4000); el.disabled = false; }
};

/* ───────── 설문 응답 ───────── */
let SVP = null;
async function surveyPage(code, sid) {
  shell('설문', '불러오는 중…', '<div class="empty">불러오는 중…</div>');
  try { const { pub, pk } = await loadPub(code); const sv = (pub.surveys || {})[sid]; if (!sv) throw new Error('설문을 찾지 못했습니다.'); SVP = { code, sid, pub, pk, sv, who: '', a: {}, cats: (sv.cats || SAT_CATS).slice(), etc: '', done: LS.get(`gb.sv.${code}.${sid}`, 0) }; svRender(); }
  catch (e) { shell('설문', '', `<div class="card"><p>${esc(e.message)}</p></div>`); }
}
function svGrab() { if (!SVP) return; const e = $('#sv_etc'); if (e) SVP.etc = e.value; $$('[data-svt]').forEach(t => { SVP.a[t.dataset.svt] = t.value; }); }
function svRender() {
  const { pub, sv } = SVP;
  if (!sv.open) return shell(sv.title, pub.school, '<div class="card"><h2>설문이 닫혔습니다</h2><p>참여해 주셔서 감사합니다.</p></div>');
  if (SVP.done) return shell(sv.title, pub.school, `<div class="card hl"><h2>응답을 받았습니다</h2><p>소중한 의견 고맙습니다. 결과는 교복선정위원회에서 검토해 다음 교복에 반영합니다.</p><button class="btn s" data-a="svMore" type="button">이 기기로 한 명 더 응답하기</button></div>`);
  const whoH = `<div class="card"><h3>누구신가요?</h3>${radios('who', sv.who || ['학생', '학부모'], SVP.who)}</div>`;
  let body = '';
  if (sv.kind === 'sat') {
    const cats = sv.cats || SAT_CATS;
    body = `<div class="card"><h3>받은 교복</h3><p class="xs mu">받은 것만 골라 주세요. 고른 것만 묻습니다.</p>${cats.map(c => `<label class="chk"><input type="checkbox" data-a="svCat" data-v="${esc(c)}" ${SVP.cats.includes(c) ? 'checked' : ''}>${esc(c)}</label>`).join('')}</div>` +
      SVP.cats.map(c => `<div class="card"><h2>${esc(c)}</h2>${SAT_Q.map((q, i) => `<div style="margin-bottom:12px"><label class="f">${i + 1}) ${esc(q[1])}</label><div class="grade">${SAT_G.map(([p, t]) => `<button type="button" class="${SVP.a[i] && SVP.a[i][c] === p ? 'on' : ''}" data-a="svPick" data-q="${i}" data-c="${esc(c)}" data-v="${p}">${p}<small>${t}</small></button>`).join('')}</div></div>`).join('')}</div>`).join('') +
      `<div class="card"><h3>기타 의견</h3><p class="xs mu">구체적인 불만 사항, 개선 사항, 교복에 대한 의견을 자유롭게 적어 주세요.</p><textarea id="sv_etc">${esc(SVP.etc)}</textarea></div>`;
  } else {
    body = (sv.qs || []).map((q, i) => `<div class="card"><h3>${i + 1}. ${esc(q.q)}</h3>${q.t === 'text' ? `<textarea data-svt="${i}">${esc(SVP.a[i] || '')}</textarea>` : q.t === 'one' ? `<div class="grade" style="flex-direction:column">${(q.o || []).map(o => `<button type="button" style="text-align:left;padding:8px 14px" class="${SVP.a[i] === o ? 'on' : ''}" data-a="svOne" data-q="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : `${(q.o || []).map(o => `<label class="chk" style="display:flex"><input type="checkbox" data-a="svMulti" data-q="${i}" data-v="${esc(o)}" ${(SVP.a[i] || []).includes(o) ? 'checked' : ''}>${esc(o)}</label>`).join('')}`}</div>`).join('');
  }
  shell(sv.title, `${pub.school} · 응답은 담당 선생님만 볼 수 있게 잠겨서 갑니다`, whoH + body + `<button class="btn pri wide" data-a="svSend" type="button" style="min-height:52px;font-size:17px">응답 내기</button>`);
}
ACT.svCat = el => { svGrab(); SVP.cats = el.checked ? SVP.cats.concat(el.dataset.v) : SVP.cats.filter(c => c !== el.dataset.v); svRender(); };
ACT.svPick = el => { svGrab(); const q = +el.dataset.q; SVP.a[q] = SVP.a[q] || {}; SVP.a[q][el.dataset.c] = num(el.dataset.v); el.closest('.grade').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); };
ACT.svOne = el => { svGrab(); SVP.a[el.dataset.q] = el.dataset.v; el.closest('.grade').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); };
ACT.svMulti = el => { const q = el.dataset.q; const a = SVP.a[q] || []; SVP.a[q] = el.checked ? a.concat(el.dataset.v) : a.filter(x => x !== el.dataset.v); };
ACT.svMore = () => { SVP.done = 0; SVP.a = {}; SVP.etc = ''; SVP.who = ''; svRender(); window.scrollTo(0, 0); };
ACT.svSend = async el => {
  svGrab(); const { sv } = SVP;
  if (!SVP.who) return toast('누구신지(학생·학부모 등) 골라 주세요');
  let body;
  if (sv.kind === 'sat') {
    if (!SVP.cats.length) return toast('받은 교복을 하나 이상 골라 주세요');
    const miss = []; SAT_Q.forEach((q, i) => SVP.cats.forEach(c => { if (!(SVP.a[i] && SVP.a[i][c])) miss.push(i + 1); }));
    if (miss.length) return toast(`${Array.from(new Set(miss)).slice(0, 5).join(', ')}번 문항을 골라 주세요`, 3500);
    const a = {}; SAT_Q.forEach((q, i) => { a[i] = {}; SVP.cats.forEach(c => a[i][c] = SVP.a[i][c]); });
    body = { who: SVP.who, a, etc: SVP.etc.trim() };
  } else {
    const empty = (sv.qs || []).findIndex((q, i) => q.t !== 'text' && (!SVP.a[i] || (Array.isArray(SVP.a[i]) && !SVP.a[i].length)));
    if (empty >= 0) return toast(`${empty + 1}번 문항에 답해 주세요`);
    body = { who: SVP.who, a: SVP.a };
  }
  el.disabled = true;
  try { const sealed = await sealTo(SVP.pk, body); sealed.at = Date.now(); await api(RP(SVP.code) + '/in/s/' + SVP.sid, 'POST', sealed); LS.set(`gb.sv.${SVP.code}.${SVP.sid}`, Date.now()); SVP.done = 1; svRender(); window.scrollTo(0, 0); }
  catch (e) { toast(e.message, 4000); el.disabled = false; }
};

/* ───────── 담임: 우리 반 ───────── */
let HP = null;
async function homePage(code, cls, key) {
  shell(`${cls}반 교복 확인`, '불러오는 중…', '<div class="empty">불러오는 중…</div>');
  try {
    const box = await api(RP(code) + '/hd/' + encodeURIComponent(cls)); if (!box) throw new Error('아직 이 반 명단이 올라오지 않았습니다. 담당 선생님께 알려 주세요.');
    const o = await openSym(await symKey(key, 'class'), box.d).catch(() => { throw new Error('링크의 열쇠가 맞지 않습니다. 담당 선생님께 새 링크를 받아 주세요.'); });
    const hr = await api(RP(code) + '/hr/' + encodeURIComponent(cls)) || {};
    HP = { code, cls, key, o, hr, bt: 'w', at: box.at }; hRender();
  } catch (e) { shell(`${cls}반 교복 확인`, '', `<div class="card"><p>${esc(e.message)}</p></div>`); }
}
function hRender() {
  const { o, cls, hr } = HP; const L = o.list;
  const got = s => (s.rcv || {})[HP.bt] || (hr[s.id] || {})[HP.bt];
  const none = L.filter(s => !s.apply), nocon = L.filter(s => s.apply === '희망' && !s.consent), tg = L.filter(s => s.apply === '희망' && s.consent), nomeas = tg.filter(s => !s.meas);
  const names = a => a.map(s => `${s.num}번 ${s.name}`).join(', ');
  shell(`${o.school} ${cls}반 교복 확인`, `${o.year}학년도 신입생 · 담임용 · ${fdt(HP.at)} 기준`, `
  <div class="stats"><div class="stat"><b>${L.length}</b><span>우리 반</span></div><div class="stat ${none.length ? 'hot' : ''}"><b>${none.length}</b><span>신청서 안 냄</span></div><div class="stat ${nocon.length ? 'hot' : ''}"><b>${nocon.length}</b><span>동의 덜 됨</span></div><div class="stat"><b>${tg.length - nomeas.length}/${tg.length}</b><span>치수 측정</span></div></div>
  ${none.length || nocon.length || nomeas.length ? `<div class="card"><h3>챙길 학생</h3>${none.length ? `<p><b>신청서 안 냄</b> ${esc(names(none))}</p>` : ''}${nocon.length ? `<p><b>동의 덜 됨</b> ${esc(names(nocon))}</p>` : ''}${nomeas.length ? `<p><b>측정 안 함</b> ${esc(names(nomeas))}</p>` : ''}<button class="btn s" data-a="hMsg" type="button">학급 안내 문구 복사</button></div>` : '<div class="card"><p><span class="pill ok">신청·동의·측정 모두 끝</span></p></div>'}
  <div class="card"><div class="row"><h3 style="margin:0">교복 수령 체크</h3><span class="sp"></span><div class="seg">${BATCH.map(b => `<button class="${b.k === HP.bt ? 'on' : ''}" data-a="hBt" data-v="${b.k}" type="button">${b.t}</button>`).join('')}</div></div>
   <p class="xs mu" style="margin:6px 0">받은 학생을 누르면 담당 선생님께 바로 전달됩니다.</p>
   ${tg.map(s => `<label class="chk" style="display:flex;border-bottom:1px solid var(--line);padding:4px 0"><input type="checkbox" data-a="hRcv" data-id="${s.id}" ${got(s) ? 'checked' : ''} ${(s.rcv || {})[HP.bt] && !(hr[s.id] || {})[HP.bt] ? 'disabled title="담당 선생님이 표시함"' : ''}><span style="flex:1">${esc(s.num)}번 ${esc(s.name)}</span>${got(s) ? '<span class="pill ok">받음</span>' : ''}</label>`).join('') || '<p class="mu">지급 대상 학생이 없습니다.</p>'}
  </div>
  ${o.measure && o.measure.from ? `<div class="card flat"><h3>측정 안내</h3><p class="sm">${fdl(o.measure.from)} ~ ${fdl(o.measure.to)} ${esc(o.measure.place || '')}${(o.plan || []).map(p => `<br>· ${fd(p.d)} ${esc(p.t || '')}`).join('')}<br>업체 ${esc(o.vendor || '')} ${esc(o.tel || '')}</p></div>` : ''}`);
}
ACT.hBt = el => { HP.bt = el.dataset.v; hRender(); };
ACT.hRcv = async el => {
  const p = RP(HP.code) + `/hr/${encodeURIComponent(HP.cls)}/${el.dataset.id}/${HP.bt}`;
  try { if (el.checked) { const ts = Date.now(); await api(p, 'PUT', ts); (HP.hr[el.dataset.id] = HP.hr[el.dataset.id] || {})[HP.bt] = ts; } else { await api(p, 'DELETE'); if (HP.hr[el.dataset.id]) delete HP.hr[el.dataset.id][HP.bt]; const s = HP.o.list.find(x => x.id === el.dataset.id); if (s && s.rcv) delete s.rcv[HP.bt]; } hRender(); }
  catch (e) { toast(e.message, 4000); el.checked = !el.checked; }
};
ACT.hMsg = () => { const L = HP.o.list; const none = L.filter(s => !s.apply).map(s => s.num + '번'), nocon = L.filter(s => s.apply === '희망' && !s.consent).map(s => s.num + '번'); copy(`[교복 지원 신청 안내] 아직 교복 지원 신청서${nocon.length ? '·개인정보 동의서' : ''}가 확인되지 않은 학생이 있습니다.\n${none.length ? '신청서: ' + none.join(', ') + '\n' : ''}${nocon.length ? '동의서: ' + nocon.join(', ') + '\n' : ''}가정통신문의 QR로 휴대폰 신청하거나 종이 신청서를 담임에게 내 주세요. 신청하지 않으면 교복을 주문할 수 없습니다.`, '안내 문구를 복사했습니다'); };

/* ───────── 체험판 예시 자료(곡선중 서류 기준, 이름은 지어낸 것) ───────── */
async function seedDemo() {
  await createRoom('곡선중학교', 2027);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const F = '김이박최정강조윤장임한오서신권황안송류홍', G1 = '민서지하도예시주유수채은준현우연윤건태', G2 = '준윤우서원아린호진율빈영현은후성희결';
  Object.assign(S, { teacher: '강OO', head: '', office: '수원', city: '수원', support: 400000 });
  S.vendor = { n: '○○학생복', tel: '031-000-0000', addr: '경기도 수원시 권선구 ○○로 123', asShop: '○○학생복 권선점 수선실', asFrom: '2027-03-02', asTo: '2028-03-01', exFrom: '2027-03-02', exTo: '2027-03-31', contract: '2026-09-10' };
  S.items = [['편한교복 후드집업', '동복', '공통', 89000], ['편한교복 맨투맨', '동복', '공통', 52000], ['스커트', '동복', '여', 68000], ['바지', '동복', '공통', 68000], ['하복 상의', '하복', '공통', 38000], ['하복 하의', '하복', '공통', 42000], ['생활복(상·하)', '생활복', '공통', 52000], ['동복 체육복(상·하)', '체육복(동복)', '공통', 64000]].map(([n, kind, sex, price]) => ({ id: 'i' + rid(6), n, kind, sex, price }));
  S.choice = { summer: true, bottom: true, calc: true };
  S.measure = { from: '2027-01-12', to: '2027-01-18', place: '본교 시청각실', time: '평일 15:00~19:00, 주말 10:00~17:00', plan: [{ d: '2027-01-12', cls: '1', t: '15:00~19:00' }, { d: '2027-01-13', cls: '2', t: '15:00~19:00' }, { d: '2027-01-14', cls: '3', t: '15:00~19:00' }, { d: '2027-01-16', cls: '못 온 학생 누구나', t: '10:00~17:00' }, { d: '2027-01-17', cls: '못 온 학생 누구나', t: '10:00~17:00' }, { d: '2027-01-18', cls: '못 온 학생 누구나', t: '15:00~19:00' }] };
  S.steps.forEach(s => { if (s.no <= 8) s.done = true; });
  S.steps.find(s => s.no === 9).due = '2027-01-12'; S.steps.find(s => s.no === 10).due = '2027-01-20'; S.steps.find(s => s.no === 11).due = '2027-01-18';
  S.steps.push({ id: 'x' + rid(6), no: 0, t: '신입생 교복지원 2차 예산 소요액 신청', who: '교복담당', due: '2027-01-30', done: false });
  const M = [['위원장', '이OO', '교감', '교감', true], ['부위원장', '박OO', '학부모', '학부모(1-3)', true], ['위원', '김OO', '교사', '교사(학생인권부장)', true], ['위원', '황OO', '학부모', '학부모(1-1)', true], ['위원', '이OO', '학생', '학생(3-1)', false], ['위원', '박OO', '학생', '학생(3-4)', false], ['위원', '김OO', '학생', '학생(2-1)', false], ['위원', '이OO', '학생', '학생(1-3)', false], ['간사', '강OO', '교사', '교사(교복담당)', false]];
  S.members = M.map(([role, name, kind, pos, conf]) => ({ id: 'm' + rid(6), role, name, kind, pos, conf, tok: rid(10) }));
  const all = S.members.map(m => m.id);
  S.meetings = [
    { id: 'mt' + rid(6), no: 1, date: '2026-05-13', s: '15:30', e: '16:20', place: '교무실 협의실', agenda: '2027학년도 교복 학교주관구매 계획 수립\n교복 디자인 변경 수요 확인', att: all.slice(0, 8), body: '2026학년도 만족도 조사 결과(학생 7.2점, 학부모 6.6점)를 검토함. 편한 교복에 대한 요구가 많아 디자인 변경 의견 수렴을 하기로 함.', result: '2027학년도 학교주관구매 계획(안) 원안 가결(출석 8명 중 찬성 8명). 학교운영위원회 심의에 부치기로 함.', edit: false },
    { id: 'mt' + rid(6), no: 2, date: '2026-09-05', s: '15:30', e: '16:40', place: '교무실 협의실', agenda: '교복 디자인 변경을 위한 교육공동체 의견 수렴 방안 협의\n2027학년도 교복 학교주관구매 적격업체 선정을 위한 1단계 규격심사', att: all.filter((x, i) => i !== 3), body: '디자인 변경 절차: 수요 발생 → 학교공동체 의견수렴 → 교복선정위원회 → 학교운영위원회 심의 → 변경된 디자인 공개. 야구점퍼와 후드집업의 장단점을 비교함. 자켓 대신 다른 품목을 고를 수 있는지 업체와 협의 필요.', result: '1. 학생 대의원회의에서 설문 선택지 의견을 모으고 전체 가정통신문으로 의견 수렴\n2. 1단계 규격심사 결과는 종합일람표 참고', edit: false }
  ];
  const ru = S.rounds[0], rs = S.rounds[1];
  ru.obj = { A: { exp: '10', q: '6', kr: '3', dist: '8', price: '10' }, B: { exp: '7', q: '10', kr: '5', dist: '10', price: '10' }, C: { exp: '10', q: '8', kr: '5', dist: '8', price: '15' } };
  rs.obj = { A: { q: '20', kr: '5' }, B: { q: '10', kr: '10' } };
  ru.sat = { A: '', B: '69', C: '' };
  const jm = S.members.filter(m => m.role !== '간사');
  const base = { A: [9, 6, 3, 5, 10], B: [12, 8, 4, 7, 10], C: [12, 8, 4, 10, 10] };
  const pickG = (g, v) => { const ps = g.map(x => x[0]); return ps.reduce((b, p) => Math.abs(p - v) < Math.abs(b - v) ? p : b, ps[0]); };
  jm.forEach((m, i) => {
    if (i === 7) { ru.manual[m.id] = { A: 33, B: 41, C: 43 }; return; }
    const sc = {}; ['A', 'B', 'C'].forEach(sm => { sc[sm] = {}; CRIT.u.subj.forEach((c, k) => { sc[sm][c.k] = pickG(c.g, base[sm][k] + (Math.random() < .35 ? (Math.random() < .5 ? -3 : 3) : 0)); }); });
    S.scores.ru = S.scores.ru || {}; S.scores.ru[m.tok] = { sc, at: Date.now() };
    const ss = {}; ['A', 'B'].forEach(sm => { ss[sm] = {}; CRIT.s.subj.forEach(c => { ss[sm][c.k] = pick(c.g.slice(0, 3))[0]; }); });
    S.scores.rs = S.scores.rs || {}; S.scores.rs[m.tok] = { sc: ss, at: Date.now() };
  });
  const used = new Set();
  for (let c = 1; c <= 3; c++) for (let n = 1; n <= (c === 3 ? 29 : 28); n++) {
    let name; do { name = pick(F) + pick(G1) + pick(G2); } while (used.has(name)); used.add(name);
    const st = newStudent({ cls: String(c), num: String(n), no: `2027${String(c * 100 + n).padStart(4, '0')}`, name, sex: Math.random() < .5 ? '남' : '여' });
    S.students.push(st);
  }
  S.students.forEach((s, i) => {
    if (i % 21 === 5) return;
    if (i === 17 || i === 60) { s.apply = '비희망'; s.cA = true; s.cB = true; s.transfer = { when: '3월', where: '서울' }; return; }
    if (i === 44) { s.apply = '전학예정'; s.cA = true; s.cB = false; return; }
    s.apply = '희망'; s.cA = true; s.cB = i % 37 !== 3; s.guardian = s.name[0] + 'OO'; s.tel = '010-0000-' + String(1000 + i).slice(-4);
    s.cIn = i % 3 === 0 ? 'online' : 'paper'; s.summer = pick(['하복', '생활복', '생활복', '둘 다']); s.bottom = s.sex === '여' ? pick(['치마', '바지', '치마']) : '';
    if (i % 4 !== 1) { s.meas = true; const t = s.sex === '남' ? pick([90, 95, 95, 100, 105]) : pick([85, 90, 90, 95]); s.size = { w: String(t), s: String(t + (Math.random() < .3 ? 5 : 0)) }; }
  });
  const fv = { id: 'v' + rid(6), kind: 'free', title: '교복 디자인 변경 의견 수렴', open: false, who: ['학생', '학부모', '교직원'], qs: [{ t: 'one', q: '교복 디자인 변경에 대한 의견', o: ['변경 찬성', '변경 반대', '잘 모르겠다'] }, { t: 'multi', q: '바뀐다면 원하는 품목', o: ['후드집업', '맨투맨', '야구점퍼', '현재 자켓 유지'] }, { t: 'text', q: '교복에 대한 자유 의견' }] };
  const sv = { id: 'v' + rid(6), kind: 'sat', title: '2026학년도 교복 만족도 조사', open: false, cats: SAT_CATS.slice(), who: ['학생', '학부모'] };
  S.surveys = [sv, fv]; S.resp[fv.id] = {}; S.resp[sv.id] = {};
  const free = ['후드집업이면 활동하기 편할 것 같아요', '지금 치마 색은 유지했으면 좋겠습니다', '단색으로 해 주세요', '바지 재질이 더 두꺼우면 좋겠어요', '겨울에 입을 패딩도 있었으면 해요', '학교 마크를 크게 달아 주세요', '체육복도 지원 품목에 넣어 주세요', '지원금 안에서 품목을 고를 수 있으면 좋겠습니다', '지금 교복도 예뻐요', '후드집업 찬성', '', '', ''];
  for (let i = 0; i < 64; i++) S.resp[fv.id]['k' + i] = { who: pick(['학생', '학생', '학부모', '교직원']), a: { 0: pick(['변경 찬성', '변경 찬성', '변경 반대', '잘 모르겠다']), 1: [pick(['후드집업', '맨투맨', '야구점퍼', '현재 자켓 유지'])].concat(Math.random() < .4 ? ['맨투맨'] : []), 2: pick(free) } };
  const etc = ['교환이 빨라서 좋았어요', '바지 길이가 측정과 달랐어요', '하복 수령이 늦었습니다', '가격 대비 품질이 아쉬워요', '친절하게 응대해 주셨어요', '', '', ''];
  for (let i = 0; i < 42; i++) { const who = i < 26 ? '학생' : '학부모'; const a = {}; SAT_Q.forEach((q, qi) => { a[qi] = {}; SAT_CATS.forEach(c => { a[qi][c] = pick(who === '학생' ? [10, 8, 8, 6, 6, 4] : [8, 8, 6, 6, 4, 2]); }); }); S.resp[sv.id]['k' + i] = { who, a, etc: pick(etc) }; }
  S.hist = [{ year: 2026, vendor: '○○학생복', score: 69 }];
  S.dlv.w.chk = {};
  await saveNow();
}

/* ───────── 시작 ───────── */
(async function boot() {
  const code = QS.get('s');
  try {
    if (code && QS.has('p')) return parentPage(code, QS.get('p'));
    if (code && QS.get('j')) return judgePage(code, QS.get('j'));
    if (code && QS.get('v')) return surveyPage(code, QS.get('v'));
    const hm = location.hash.match(/^#h=([^.]+)\.([\w-]+)/);
    if (code && hm) return homePage(code, decodeURIComponent(hm[1]), hm[2]);
    const tm = location.hash.match(/^#t=([A-Z0-9]+)\.([\w-]+)/);
    if (tm) { await openRoom(tm[1], tm[2]); }
    else if (DEMO) { const db = demoDb.get(); if (db.rooms && db.rooms.gyobok_DEMO27) await openRoom('DEMO27', 'demo-secret-key-27'); else await seedDemo(); history.replaceState(null, '', BASE + '?demo=1#t=DEMO27.demo-secret-key-27'); }
    else return homeScreen();
    TAB = LS.get('gb.tab', 'todo'); if (!VIEWS[TAB]) TAB = 'todo';
    render(); paintSave('저장됨');
    await publish().catch(() => { });
    sync(true);
    setInterval(() => { if (document.visibilityState === 'visible') sync(true); }, 90000);
  } catch (e) { console.error(e); homeScreen(e.message); }
})();
window.addEventListener('hashchange', () => { if (/^#[th]=/.test(location.hash)) location.reload(); });
