/* 포스트잇: 중요한 일정을 화면 가장자리에 포스트잇 모양으로 붙여 두고, 화면을 가리면 내리기(접기·모두 내리기). 관리는 오늘 화면의 「오늘 메모」 안에서 합니다. */
const PST_COL = { 노랑: '#fff176', 분홍: '#ffb3c7', 하늘: '#a7d8ff', 초록: '#b9f0b1', 주황: '#ffcc80' };
const pstList = () => (S.postits = Array.isArray(S.postits) ? S.postits : []);
const pstDown = () => !!S.profile.pstDown;
function pstDday(x) { if (!x.date) return ''; const n = dd(x.date); return n === 0 ? '오늘' : n > 0 ? 'D-' + n : 'D+' + (-n); }
function pstSorted() { return pstList().filter(x => !x.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')); }
/* v210: 달력 일정(item)에서 붙인 포스트잇은 그 일정과 함께 움직입니다 — 일정을 지우면(다른 기기에서 지워 연동돼 온 경우 포함) 포스트잇도 사라지고, 제목·날짜를 고치면 따라 바뀝니다 */
function pstSync() {
  const L = pstList(); let ch = false;
  for (let i = L.length - 1; i >= 0; i--) {
    const x = L[i]; if (!x.item) continue;
    const it = (S.items || []).find(v => v.id === x.item);
    if (!it) { L.splice(i, 1); ch = true; continue; }
    if (it.title && x.text !== it.title) { x.text = it.title; ch = true; }
    if (it.date && x.date !== it.date) { x.date = it.date; ch = true; }
  }
  if (ch) save();
}
function pstDraw() {
  if (window.__pstDrag) return;
  pstSync();
  let L = document.getElementById('pstLayer'); if (!S.setup) { if (L) L.remove(); return; }
  if (!L) { L = document.createElement('div'); L.id = 'pstLayer'; document.body.appendChild(L); }
  const N = pstSorted(), down = pstDown(); let _i = 0; L.className = down ? 'down' : '';
  if (!N.length) { L.innerHTML = ''; return; }
  let slot = 0; const nv = document.querySelector('nav.nav'), base = innerWidth >= 1540 ? 190 : Math.max(190, ...[...document.querySelectorAll('nav.nav, .nvx')].map(e => Math.round(e.getBoundingClientRect().bottom + 26)));
  L.innerHTML = `<button class="pst-tray" data-act="pstToggle" aria-label="${down ? '포스트잇 올리기' : '포스트잇 모두 내리기'}" aria-expanded="${!down}" title="${down ? '포스트잇 올리기' : '포스트잇 모두 내리기'}" style="top:${Math.max(60, base - 36)}px">📌${N.length}${down ? '▲' : '▼'}</button>` + (down ? '' : N.map(x => {
    const idx = _i++, mini = x.min || (!x.open && idx >= 3); x = Object.assign({}, x, { min: mini });
    const late = x.date && dd(x.date) < 0, pos = x.x != null ? `left:${Math.max(0, Math.min(+x.x || 0, innerWidth - (x.min ? 120 : 176)))}px;top:${Math.max(0, Math.min(+x.y || 0, innerHeight - 70))}px;` : `right:12px;top:${base + slot++ * (x.min ? 34 : 100)}px;`;
    return `<div class="pst ${x.min ? 'min' : ''} ${late ? 'late' : ''}" data-id="${x.id}" style="${pos}background:${PST_COL[x.color] || PST_COL['노랑']};--rot:${((x.id.charCodeAt(x.id.length - 1) % 5) - 2)}deg"><div class="ph" title="끌어서 옮길 수 있어요"><b>${x.date ? esc(md(x.date)) + ' · ' + pstDday(x) : '메모'}</b><span><button data-act="pstMin" data-id="${x.id}" aria-label="${x.min ? '펼치기' : '접기'}">${x.min ? '▢' : '–'}</button><button data-act="pstDone" data-id="${x.id}" aria-label="내리기" title="내리기(오늘 메모에서 다시 붙일 수 있어요)">✕</button></span></div>${x.min ? '' : `<div class="pt" ${x.note ? `data-pnote="${esc(x.note)}"` : x.item ? `data-pitem="${esc(x.item)}"` : ''} ${x.note || x.item ? 'style="cursor:pointer;text-decoration:underline dotted" title="누르면 원래 기록·일정으로 이동"' : ''}>${esc(x.text)}</div>`}</div>`;
  }).join(''));
}
function pstDateSel() { const t = new Date(), y = t.getFullYear(), m = t.getMonth() + 1, d = t.getDate(); return `<span class="pdsel"><select name="py" aria-label="연도">${[y - 1, y, y + 1, y + 2].map(v => `<option value="${v}" ${v === y ? 'selected' : ''}>${v}년</option>`).join('')}</select><select name="pm" aria-label="월">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i + 1 === m ? 'selected' : ''}>${i + 1}월</option>`).join('')}</select><select name="pd" aria-label="일">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${i + 1 === d ? 'selected' : ''}>${i + 1}일</option>`).join('')}</select></span>`; }
function pstDateOf(o) { const y = +o.py, m = +o.pm, last = new Date(y, m, 0).getDate(), d = Math.min(+o.pd, last); return `${y}-${pad(m)}-${pad(d)}`; }
function pstManage() {
  const all = pstList(), ev = allEvents().filter(e => !e.note && e.date >= today() && !e.done).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 25);
  return `<div class="pstm"><b>📌 포스트잇</b> <span class="mu">중요한 일정을 화면에 바로 붙여 두세요. 가리면 [내리기]를 누르면 됩니다.</span>
  <form class="inl" data-form="pstAdd"><input name="text" placeholder="붙일 내용 (예: 4교시 후 학폭위 자료 제출)" required aria-label="포스트잇 내용">${pstDateSel()}<select name="color" aria-label="색">${Object.keys(PST_COL).map(c => `<option>${c}</option>`).join('')}</select><button class="btn pri">붙이기</button></form>
  ${ev.length ? `<form class="inl" data-form="pstFromEv"><select name="ev" aria-label="일정에서 고르기">${ev.map((e, i) => `<option value="${i}">${md(e.date)} · ${esc(e.t)} (${esc(e.kind)})</option>`).join('')}</select><button class="btn">일정에서 포스트잇 만들기</button></form>` : ''}
  <div class="tools"><button class="btn sm" data-act="pstToggle">${pstDown() ? '⬆ 포스트잇 올리기' : '⬇ 포스트잇 모두 내리기'}</button>${all.some(x => x.done) ? '<button class="btn sm" data-act="pstClear">완료한 것 비우기</button>' : ''}</div>
  ${all.map(x => `<p class="fbl ${x.done ? 'dn' : ''}"><span class="pst-dot" style="background:${PST_COL[x.color] || PST_COL['노랑']}"></span>${x.date ? esc(md(x.date)) + ' ' + pstDday(x) + ' · ' : ''}${esc(x.text)} ${x.done ? '<button class="x" data-act="pstUndo" data-id="' + x.id + '">다시 붙이기</button>' : ''}<button class="x" data-act="pstDel" data-id="${x.id}">삭제</button></p>`).join('')}</div>`;
}
const _pmemo0 = pageMemo;
pageMemo = function (page) { const h = _pmemo0(page); if (page !== 'today') return h; return h.replace('<small>', '<span class="pstbadge">📌 포스트잇 기능 있어요</span> <small>').replace(/<\/details>\s*$/, pstManage() + '</details>').replace('<details class="pmemo" ', pstList().length ? '<details class="pmemo" open ' : '<details class="pmemo" '); };
const pstId = () => uid();
Object.assign(A, {
  pstToggle() { S.profile.pstDown = !pstDown(); save(); pstDraw(); const b = document.querySelector('.pstm [data-act=pstToggle]'); if (b) b.textContent = pstDown() ? '⬆ 포스트잇 올리기' : '⬇ 포스트잇 모두 내리기'; },
  pstMin(el) { const x = pstList().find(n => n.id === el.dataset.id), isMin = el.closest('.pst').classList.contains('min'); if (x) { x.min = !isMin; x.open = isMin; save(); pstDraw(); } },
  pstDone(el) { const x = pstList().find(n => n.id === el.dataset.id); if (x) { x.done = true; commit(); toast('포스트잇을 내렸습니다. (오늘 메모 안에서 다시 붙일 수 있어요)'); } },
  pstUndo(el) { const x = pstList().find(n => n.id === el.dataset.id); if (x) { x.done = false; S.profile.pstDown = false; commit(); } },
  pstDel(el) { S.postits = pstList().filter(n => n.id !== el.dataset.id); commit(); },
  pstClear() { S.postits = pstList().filter(n => !n.done); commit(); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('form[data-form]'); if (!f) return; const k = f.dataset.form;
  if (k === 'pstAdd') { e.preventDefault(); const o = Object.fromEntries(new FormData(f)); pstList().push({ id: pstId(), text: o.text.trim(), date: pstDateOf(o), color: o.color, done: false }); S.profile.pstDown = false; commit(); }
  else if (k === 'pstFromEv') { e.preventDefault(); const ev = allEvents().filter(x => !x.note && x.date >= today() && !x.done).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 25)[+new FormData(f).get('ev')]; if (ev) { pstList().push({ id: pstId(), text: ev.t, date: ev.date, color: '노랑', done: false }); S.profile.pstDown = false; commit(); toast('포스트잇으로 붙였습니다.'); } }
}, true);
/* 끌어서 옮기기 */
let _pd = null;
document.addEventListener('pointerdown', e => { const h = e.target.closest && e.target.closest('.pst'); if (!h || e.target.closest('button')) return; const PH = innerWidth <= 600; if (PH && !e.target.closest('.ph')) return; const n = h, r = n.getBoundingClientRect(); _pd = { n, dx: e.clientX - r.left, dy: e.clientY - r.top, PH }; window.__pstDrag = true; n.setPointerCapture && n.setPointerCapture(e.pointerId); if (PH) n.classList.add('free'); n.style.right = 'auto'; n.style.left = r.left + 'px'; n.style.top = r.top + 'px'; e.preventDefault(); });
document.addEventListener('pointermove', e => { if (!_pd) return; const w = _pd.n.offsetWidth, hh = _pd.n.offsetHeight; _pd.n.style.left = Math.max(0, Math.min(innerWidth - w, e.clientX - _pd.dx)) + 'px'; _pd.n.style.top = Math.max(0, Math.min(innerHeight - hh, e.clientY - _pd.dy)) + 'px'; });
document.addEventListener('pointerup', () => { if (!_pd) return; if (_pd.PH) { try { const m = JSON.parse(localStorage.getItem('tf.pstm') || '{}'); m[_pd.n.dataset.id] = [parseInt(_pd.n.style.left), parseInt(_pd.n.style.top)]; localStorage.setItem('tf.pstm', JSON.stringify(m)); } catch (er) { } window.__pstDrag = false; _pd = null; return; } const x = pstList().find(n => n.id === _pd.n.dataset.id); if (x) { x.x = parseInt(_pd.n.style.left); x.y = parseInt(_pd.n.style.top); save(); } window.__pstDrag = false; _pd = null; });
const _r1 = TF.render; TF.render = function () { const v = _r1.apply(this, arguments); pstDraw(); return v; };
if (S.setup) pstDraw();
let _pstT; const pstLater = () => { clearTimeout(_pstT); _pstT = setTimeout(pstDraw, 250); }; window.addEventListener('resize', pstLater); window.addEventListener('load', pstLater); setTimeout(pstDraw, 900);
