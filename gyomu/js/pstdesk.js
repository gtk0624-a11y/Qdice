/* pstdesk.js — 바탕화면 포스트잇(선택식). 일정줍줍의 같은 기능을 업무파탈에 옮김.
   - 📌(달력 카드)는 화면 포스트잇만. 포스트잇의 🖥(또는 일정 창의 「🖥 바탕화면」)를 누른 것만 크롬·엣지의 '항상 위' 작은 창에 같은 모양으로 붙는다.
   - 데이터: S.postits[i].d = true  → 바탕화면 창에 표시(창이 열려 있는 동안 화면 포스트잇에서는 숨김)
   - 바탕화면 카드: ↩ 화면으로 돌리기, ✓ 내리기, 글 누르면 그 일정/기록 열기, 📅 달력 열기
   - 한계: 웹사이트는 진짜 바탕화면에 그릴 수 없고, 업무파탈 탭을 닫으면 창도 닫힘. 크롬·엣지 외엔 화면 포스트잇으로 대신. */
let PIPW = null;
const pipOk = () => 'documentPictureInPicture' in window;
function pstDeskList() { return pstList().filter(x => x.d && !x.done); }
function pstDeskCard(x) {
  const late = x.date && dd(x.date) < 0, bg = PST_COL[x.color] || PST_COL['노랑'];
  return `<div class="pst dsk ${late ? 'late' : ''}" data-id="${x.id}" style="background:${bg}"><div class="ph"><b>${x.date ? esc(md(x.date)) + ' · ' + pstDday(x) : '메모'}</b><span><button data-pback="${x.id}" type="button" title="화면 포스트잇으로 돌리기" aria-label="화면으로">↩</button><button data-pdone="${x.id}" type="button" title="내리기" aria-label="내리기">✓</button></span></div><div class="pt" data-pgo="${x.id}" style="cursor:pointer" title="누르면 그 일정으로 이동">${esc(x.text)}</div></div>`;
}
function pstDeskRender() {
  if (!PIPW || PIPW.closed) return; const root = PIPW.document.getElementById('pipRoot'); if (!root) return;
  const L = pstDeskList().sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  root.innerHTML = L.length ? `<div class="pcs1">${L.map(pstDeskCard).join('')}</div><button type="button" class="pgo" data-pfull title="업무파탈 달력 열기">📅 달력</button>` : '<p class="hint">화면 포스트잇의 🖥를 누르면 여기 바탕화면에 붙어요.</p><button type="button" class="pgo" data-pfull>📅 달력</button>';
  try { const h = Math.min(screen.availHeight - 80, Math.max(90, root.scrollHeight + 24)); PIPW.resizeTo(176 + 36, h); } catch (e) { }
}
function pstGoX(x) {
  try { window.focus(); } catch (e) { }
  if (x && x.item && S.items.some(i => i.id === x.item)) { const i = S.items.find(i => i.id === x.item); if (i.date) { UI.cal = i.date.slice(0, 7); UI.day = i.date; } if (location.hash !== '#/cal') location.hash = '#/cal'; render(); setTimeout(() => { try { ncPeek(x.item); } catch (e) { } }, 150); }
  else if (x && x.note) location.hash = '#/note/' + x.note;
  else { UI.cal = today().slice(0, 7); UI.day = today(); location.hash = '#/cal'; render(); }
}
async function pstDeskOpen() {
  if (!pipOk()) { toast('이 브라우저는 바탕화면(항상 위) 창을 지원하지 않습니다. 크롬·엣지에서 써 보세요. 화면 포스트잇으로 붙어 있습니다.'); return false; }
  if (PIPW && !PIPW.closed) { try { PIPW.focus(); } catch (e) { } pstDeskRender(); return true; }
  try { PIPW = await documentPictureInPicture.requestWindow({ width: 212, height: 140, disallowReturnToOpener: true }); } catch (e) { PIPW = null; toast('항상 위 창을 열지 못했습니다. 화면 포스트잇으로 남겨 둡니다.'); return false; }
  document.querySelectorAll('style').forEach(st => PIPW.document.head.appendChild(st.cloneNode(true)));
  document.querySelectorAll('link[rel=stylesheet]').forEach(l => PIPW.document.head.appendChild(l.cloneNode(true)));
  const sx = PIPW.document.createElement('style'); sx.textContent = 'body{margin:0;background:#f4efe3;font-family:system-ui,sans-serif}#pipRoot{padding:8px}.pcs1{display:flex;flex-direction:column;gap:8px}.pst.dsk{position:relative!important;left:auto!important;top:auto!important;right:auto!important;transform:none!important;width:176px!important;margin:0!important;display:block!important}.pst.dsk .pt{padding:6px 8px 0}.pgo{margin-top:8px;border:1px solid #bbb;background:#fff;border-radius:8px;padding:5px 10px;font-size:12px;cursor:pointer;width:176px}.hint{width:176px;font-size:12.5px;color:#555;line-height:1.5}'; PIPW.document.head.appendChild(sx);
  PIPW.document.body.innerHTML = '<div id="pipRoot"></div>';
  PIPW.document.addEventListener('click', e => {
    const back = e.target.closest('[data-pback]'), dn = e.target.closest('[data-pdone]'), go = e.target.closest('[data-pgo]'), full = e.target.closest('[data-pfull]');
    if (back) { const x = pstList().find(n => n.id === back.dataset.pback); if (x) { x.d = false; commit(); } return; }
    if (dn) { const x = pstList().find(n => n.id === dn.dataset.pdone); if (x) { x.done = true; commit(); } return; }
    if (go) { pstGoX(pstList().find(n => n.id === go.dataset.pgo)); return; }
    if (full) pstGoX(null);
  });
  PIPW.addEventListener('pagehide', () => { PIPW = null; try { pstDraw(); } catch (e) { } });
  pstDeskRender(); try { pstDraw(); } catch (e) { }
  return true;
}
/* 화면 포스트잇: 🖥 버튼 달기 + 바탕화면 창에 가 있는 것은 숨기기 */
(function () {
  const _d = pstDraw;
  pstDraw = function () {
    const r = _d.apply(this, arguments); const L = document.getElementById('pstLayer'); if (!L) return r;
    const open = PIPW && !PIPW.closed;
    L.querySelectorAll('.pst').forEach(el => {
      const x = pstList().find(n => n.id === el.dataset.id); if (!x) return;
      if (x.d && open) { el.remove(); return; }
      const sp = el.querySelector('.ph span'); if (sp && !sp.querySelector('[data-act=pstDesk]')) sp.insertAdjacentHTML('afterbegin', `<button data-act="pstDesk" data-id="${x.id}" aria-label="바탕화면에 붙이기" title="바탕화면에 붙이기(항상 위 창)">🖥</button>`);
    });
    pstDeskRender(); return r;
  };
  const _r = TF.render; TF.render = function () { const v = _r.apply(this, arguments); try { pstDeskRender(); } catch (e) { } return v; };
})();
Object.assign(A, {
  async pstDesk(el) { const x = pstList().find(n => n.id === el.dataset.id); if (!x) return; x.d = true; save(); const ok = await pstDeskOpen(); if (!ok) { x.d = false; save(); } pstDraw(); if (ok) toast('바탕화면에 붙였습니다. 눌러서 일정으로 이동하고, ↩로 화면에 돌릴 수 있어요.'); },
  async ncDesk(el) {
    const i = S.items.find(z => z.id === el.dataset.id); if (!i) return; if (!i.title) return toast('제목을 먼저 적어 주세요.');
    let x = pstList().find(n => n.item === i.id && !n.done); if (!x) { x = { id: pstId(), text: i.title, date: i.date, color: '노랑', done: false, item: i.id }; pstList().push(x); }
    x.d = true; S.profile.pstDown = false; commit(); const ok = await pstDeskOpen(); if (!ok) { x.d = false; commit(); } else toast('바탕화면에 붙였습니다.');
  }
});
