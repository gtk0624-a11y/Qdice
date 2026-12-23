/* 꿈카드 · 시작과 화면 전환 */
'use strict';
let rq = 0; const render = () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; if (!S.d.meta || !S.role) return; if (S.role === 'kiosk') { if (K.v === 'sell') keepSn(); kioskView(); } else if (S.role === 'board') boardView(); else teacherView(); }); };
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
const recent = () => store.get('kcard.recent') || [];
function homePage() {
  const L = recent(); $('#app').innerHTML = `<div class="ks land"><section class="hero"><div><h1>찍고, 모으고,<br>함께 키우는 학생 카드</h1><p>학생은 태블릿에 카드를 대고, 선생님은 휴대폰으로 점수를 줍니다. 출석, 매점, 저축, 직업, 반 대항 보스전이 한 번에 이어집니다.</p><div class="row"><button class="kb gold big" data-a="demo">연습판으로 둘러보기</button><button class="kb big" data-a="make">우리 학교 것 만들기</button></div></div><div class="hc" style="--u:var(--pa)">${cardFront({ name: '김하늘', g: 1, c: 1, n: 1, kind: 'otter', cum: 320, card: 'GSDEMA', school: '구름섬중학교', badges: ['late', 'trash'] }, 'a')}</div></section>
  <section class="pn"><h2>이미 만든 학교판 열기</h2><div class="row"><input id="code" maxlength="6" placeholder="학교 코드 6자리" autocapitalize="characters" autocomplete="off"><button class="kb" data-a="open">열기</button></div>${L.length ? `<div class="row">${L.map(x => `<a class="kb sm" href="#s=${esc(x.c)}">${esc(x.n)}</a>`).join('')}</div>` : ''}</section></div>`;
}
const HA = {
  async demo() { await initDB(true); if (!await DB.get(`${ROOT}/DEMO/meta`)) await demoSeed(); const o = await ask('연습판', [{ k: 'v', label: '어떤 화면을 볼까요', type: 'select', opts: [['t', '선생님 화면'], ['k', '학생 키오스크'], ['b', '전광판']] }, { k: 'r', label: '처음 상태로 되돌리고 시작', type: 'check' }], { ok: '열기', hint: '이 기기에만 저장됩니다. 교사 번호 1111, 관리 비밀번호 0000, 학생 비밀번호는 모두 1234입니다. 창을 두 개 열면 선생님 화면과 키오스크가 이어지는 걸 볼 수 있습니다.' }); if (!o) return; if (o.r) await demoSeed(); const raw = localStorage.getItem('kcard.demo.key'); store.set('kcard.r.DEMO', { r: 'admin', k: raw }); location.hash = 's=DEMO' + (o.v === 'k' ? '&v=kiosk' : o.v === 'b' ? '&v=board' : ''); },
  async make() {
    const o = await ask('우리 학교 것 만들기', [{ k: 'school', label: '학교 이름', ph: '예: 곡선중학교', req: true, max: 20 }, { k: 'pw', label: '관리 비밀번호 (담당 선생님만, 6자 이상)', type: 'password', req: true }, { k: 'tno', label: '교사 번호 (선생님들께 알려 줄 번호, 4자 이상)', req: true }], { ok: '만들기', hint: '점수표, 매점, 직업, 행사는 기본값이 들어가 있어 명단만 넣으면 바로 씁니다.' }); if (!o) return;
    if (!o.school || o.pw.length < 6 || o.tno.length < 4) return toast('관리 비밀번호는 6자, 교사 번호는 4자 이상이어야 합니다.'); if (o.pw === o.tno) return toast('두 번호는 서로 다르게 정해 주세요.');
    try { await initDB(false); let c; for (let i = 0; i < 6; i++) { c = rid(6); if (!await DB.get(`${ROOT}/${c}/meta/cre`)) break; } const R = await makeRoom(o, c); await DB.set(`${ROOT}/${c}`, R.d); store.set('kcard.r.' + c, { r: 'admin', k: R.raw }); S.tab = 'people'; location.hash = 's=' + c; toast(`만들었습니다. 학교 코드는 ${c}입니다.`); } catch (e) { fail(e); }
  },
  open() { const c = $('#code').value.trim().toUpperCase(); if (c.length < 4) return toast('학교 코드를 넣어 주세요.'); location.hash = 's=' + c; }
};
function loginPage() {
  $('#app').innerHTML = `<div class="ks ph1"><div class="pn ct"><h2>${esc(meta().school)} 꿈카드</h2><p>교사 번호나 관리 비밀번호를 넣어 주세요.</p><form id="lf"><input id="li" type="password" autocomplete="off"><input id="ln" placeholder="선생님 이름 (장부에 남습니다)" maxlength="10" value="${esc(localStorage.getItem('kcard.name') || '')}" autocomplete="off"><button class="kb gold">들어가기</button></form></div></div>`;
  $('#lf').onsubmit = async e => { e.preventDefault(); const v = $('#li').value, m = meta(); let r = null, raw; try { if (await sha(S.code + ':a:' + v) === m.apin) { r = 'admin'; raw = await decT(await deriveKey(S.code, 'A:' + v), m.ka); } else if (await sha(S.code + ':t:' + v) === m.tpin) { r = 'teacher'; raw = await decT(await deriveKey(S.code, 'T:' + v), m.kt); } } catch (x) { } if (!r) return toast('번호가 맞지 않습니다.'); localStorage.setItem('kcard.name', $('#ln').value.trim()); store.set('kcard.r.' + S.code, { r, k: raw }); start(); };
}
let dayT = null;
async function start() {
  const H = Object.fromEntries(new URLSearchParams(location.hash.slice(1))); unsubs.forEach(f => f()); unsubs = []; onScan = null; camStop(); $('#cam').hidden = true; S.role = null; S.nm = {}; S.d.meta = null; document.body.className = '';
  if (H.c) { const [a, b] = H.c.toUpperCase().split('.'); if (/^[A-Z0-9]{8}$/.test(a) && /^[A-Z0-9]{6}$/.test(b || '')) return phoneView(a, b).catch(e => { fail(e); $('#app').innerHTML = '<p class="boot">서버에 연결하지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.</p>'; }); }
  if (!H.s) { const L = store.get('kcard.last'); if (L && matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches) { location.hash = `s=${L.c}${L.v ? '&v=' + L.v : ''}`; return; } return homePage(); }
  S.code = H.s.toUpperCase().replace(/[^A-Z0-9]/g, ''); S.demo = S.code === 'DEMO'; $('#app').innerHTML = '<p class="boot">불러오는 중입니다.</p>';
  try { await initDB(S.demo); if (S.demo && !await DB.get(`${ROOT}/DEMO/meta`)) await demoSeed(); if (S.demo && !store.get('kcard.r.DEMO')) store.set('kcard.r.DEMO', { r: 'admin', k: localStorage.getItem('kcard.demo.key') }); S.d.meta = await DB.get(P('meta')); } catch (e) { fail(e); $('#app').innerHTML = '<p class="boot">서버에 연결하지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.</p>'; return; }
  if (!S.d.meta) { $('#app').innerHTML = `<div class="ks ph1"><div class="pn ct"><h2>학교 코드 ${esc(S.code)}를 찾지 못했습니다</h2><p>코드를 다시 확인해 주세요.</p><a class="kb" href="#">처음으로</a></div></div>`; return; }
  if (H.k && H.v) { store.set('kcard.k.' + S.code, H.k); history.replaceState(null, '', `#s=${S.code}&v=${H.v}`); } const sv = store.get('kcard.r.' + S.code), kk = store.get('kcard.k.' + S.code), dev = H.v === 'kiosk' || H.v === 'board'; S.kraw = dev ? (kk || (sv && sv.k)) : sv && sv.k;
  if (!S.kraw) return loginPage(); try { S.key = await rawKey(S.kraw); } catch (e) { localStorage.removeItem('kcard.r.' + S.code); localStorage.removeItem('kcard.k.' + S.code); return loginPage(); }
  const role = dev ? H.v : sv.r, base = ['meta', 'cfg', 'st', 'items', 'ev', 'evs', 'cl', 'pot', 'od', 'jobs', 'mk']; S.day = today(); const cb = async n => { if (n === 'mood') await decMood(); if (S.role === 'kiosk' && ['sell', 'pin', 'choose', 'num'].includes(K.v)) return; render(); };
  await subscribe(role === 'board' ? ['meta', 'cfg', 'st', 'ev', 'evs', 'cl'] : role === 'kiosk' ? [...base, 'evp'] : [...base, 'tx/' + S.day, 'mood/' + S.day], cb); await decMood(); S.role = role;
  DB.conn(v => { if (S.online !== v) { S.online = v; if (S.role !== 'kiosk' || K.v === 'home') render(); if (S.role === 'kiosk' && !v) toast('인터넷이 끊겼습니다. 다시 이어지면 자동으로 저장됩니다.'); } });
  if (!S.demo) { const L = recent().filter(x => x.c !== S.code); L.unshift({ c: S.code, n: meta().school }); store.set('kcard.recent', L.slice(0, 5)); store.set('kcard.last', { c: S.code, v: dev ? role : '' }); }
  document.body.classList.add(role === 'kiosk' ? 'kiosk' : role === 'board' ? 'board' : 'teacher'); onScan = role === 'kiosk' ? kioskScan : role === 'board' ? null : teacherScan; if (role === 'kiosk') { goHome(); if (navigator.wakeLock) { const w = () => navigator.wakeLock.request('screen').catch(() => { }); w(); document.addEventListener('visibilitychange', () => document.hidden || w()); } }
  if (role === 'admin' && !studs().length) S.tab = 'people'; render(); clearInterval(dayT); dayT = setInterval(() => { if (today() !== S.day) start(); else if (S.role === 'board') render(); }, 15000);
}
async function decMood() { const o = {}; await Promise.all(Object.entries(S.d.mood || {}).map(async ([id, v]) => { try { o[id] = { v: await decT(S.key, v) }; } catch (e) { } })); S.moods = o; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || b.tagName === 'INPUT') return; const f = HA[b.dataset.a] || (S.role === 'kiosk' ? KA : TA)[b.dataset.a]; if (f) Promise.resolve(f.call(TA, { ...b.dataset }, b)).catch(fail); if (S.role === 'kiosk') idle(); });
document.addEventListener('change', e => { const b = e.target.closest('input[data-a]'); if (b && TA[b.dataset.a]) TA[b.dataset.a]({ ...b.dataset }, b); });
addEventListener('hashchange', start); addEventListener('contextmenu', e => { if (S.role === 'kiosk') e.preventDefault(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
start();
