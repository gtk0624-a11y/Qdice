/* 수업 화면 정리: 시간표는 바로 보이게 두고, 위 설명과 「다른 선생님 시간표·공강·수업 교환」은 접는 토글로 */
(() => {
  const _cv = classView;
  classView = function () {
    let h = _cv.apply(this, arguments);
    const op = k => (typeof OPEN !== 'undefined' && OPEN.has(k)) ? ' open' : '';
    const m1 = /<div class="steps2">[\s\S]*?<\/ol><\/div>/.exec(h), m2 = /<div class="note2">[\s\S]*?<\/div>/.exec(h);
    if (m1) h = h.replace(m1[0], '');
    if (m2) h = h.replace(m2[0], '');
    const help = (m1 ? m1[0] : '') + (m2 ? m2[0] : '');
    if (help) { const i = h.indexOf('<table class="tbl tt"'); const box = `<details class="row2" data-open="clsHelp"${op('clsHelp')}><summary><b>📖 이 화면 설명 · 처음이라면</b></summary>${help}</details>`; h = i >= 0 ? h.slice(0, h.lastIndexOf('<h3', i) >= 0 ? h.lastIndexOf('<h3', i) : i) + box + h.slice(h.lastIndexOf('<h3', i) >= 0 ? h.lastIndexOf('<h3', i) : i) : box + h; }
    h = h.replace('<div id="tchSec">', `<details class="row2 tchbox" data-open="tchSec"${op('tchSec')}><summary><b>👥 다른 선생님 시간표 · 공강 · 수업 교환</b></summary><div id="tchSec">`);
    const k = h.indexOf('<div id="tchSec">');
    if (k >= 0 && h.indexOf('class="row2 tchbox"') >= 0) {
      let depth = 0, re = /<div\b|<\/div>/g, mm; re.lastIndex = k;
      while ((mm = re.exec(h))) { if (mm[0] === '</div>') { depth--; if (depth === 0) { const e = mm.index + 6; h = h.slice(0, e) + '</details>' + h.slice(e); break; } } else depth++; }
    }
    /* 시간표 위의 버튼 줄·안내 글(컴시간 가져오기, 파일 올리기, 적용된 일과표)도 토글로 → 시간표가 바로 보임 */
    const a = h.indexOf('<div class="tools"><button class="btn pri" data-act="comci">'), g0 = h.indexOf('<div class="gcrow">'), g = g0 >= 0 ? g0 : h.indexOf('<table class="tbl tt"');
    if (a >= 0 && g > a) h = h.slice(0, a) + `<details class="row2" data-open="ttTools"${op('ttTools')}><summary><b>⚙️ 시간표 넣기 · 고치기</b> <span class="mu">컴시간 가져오기 · 파일 올리기 · 붙여넣기 · 안내</span></summary>` + h.slice(a, g) + '</details>' + h.slice(g);
    return h;
  };
})();
/* 접고 펼친 상태를 기억(화면이 다시 그려져도 유지) */
document.addEventListener('toggle', e => { const d = e.target; if (d && d.tagName === 'DETAILS' && d.dataset && (d.dataset.open === 'clsHelp' || d.dataset.open === 'tchSec' || d.dataset.open === 'ttTools')) { if (d.open) OPEN.add(d.dataset.open); else OPEN.delete(d.dataset.open); } }, true);

/* 폰: 포스트잇은 아래 띠에 있다가, 윗줄(제목줄)을 끌어 옮기면 그 자리에 떠 있게 됨(이 폰에만 기억) */
(() => {
  const _p = pstDraw;
  pstDraw = function () {
    const r = _p.apply(this, arguments);
    if (innerWidth <= 600) { try { const m = JSON.parse(localStorage.getItem('tf.pstm') || '{}'); document.querySelectorAll('#pstLayer .pst').forEach(n => { const p = m[n.dataset.id]; if (p) { n.classList.add('free'); n.style.right = 'auto'; n.style.left = Math.max(0, Math.min(innerWidth - 150, p[0])) + 'px'; n.style.top = Math.max(0, Math.min(innerHeight - 60, p[1])) + 'px'; } }); } catch (e) { } }
    return r;
  };
})();
