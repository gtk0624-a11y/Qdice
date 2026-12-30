/* 학급 선거 앱 · 선거 결과 기록과 당선증 (A4) */
'use strict';
function recordHTML(H) {
  const row = l => `<tr><td>${esc(l.t)}</td><td>${l.c.map(c => `${esc(c[0])} ${c[1]}표 (${pct(c[1], l.n)}%)`).join('<br>')}</td><td>${l.ab}</td><td>${l.n} / ${l.V}</td><td><b>${esc(l.r)}</b></td></tr>`;
  return `<div class="a4"><h1>학급 임원 선거 결과 기록</h1><table><tr><th>학교</th><td>${esc(H.sch)}</td><th>학급</th><td>${esc(H.ti)}</td></tr><tr><th>선거일</th><td>${kdate(H.at)}</td><th>뽑는 방식</th><td>${H.way === 'both' ? '한 번 투표 (최다 득표 반장, 차점자 부반장)' : '반장, 부반장 각각 투표'}</td></tr></table>
<table><tr><th>선거</th><th>후보별 득표</th><th>기권</th><th>투표 / 투표권</th><th>결과</th></tr>${H.log.map(row).join('')}</table>
<table><tr><th>자리</th><th>당선자</th></tr>${H.win.map(w => `<tr><td>${esc(w[0])}</td><td><b>${esc(w[1])}</b></td></tr>`).join('') || '<tr><td colspan="2">없음</td></tr>'}</table>
<p>위와 같이 비밀투표로 선거를 하고 개표한 결과를 확인합니다.</p>
<table class="sg"><tr><th>개표 참관 학생</th><td></td><td></td><th>담임</th><td>${esc(H.tn)}</td></tr></table></div>`;
}
const awardHTML = (H, w) => `<div class="a4 aw"><div class="o"><div class="i"><img src="kkum.png" alt=""><h1>당선증</h1><p class="nm">${esc(H.ti)}</p><p class="nm big2">${esc(w[1])}</p><p>위 학생은 학급 임원 선거에서<br>${esc(w[0])}으로 당선되었기에<br>이 증서를 드립니다.</p><p>${kdate(H.at)}</p><p class="nm">${H.sch ? esc(H.sch) + ' ' : ''}${esc(H.ti)} 담임${H.tn ? ' ' + esc(H.tn) : ''}</p></div></div></div>`;
const sheets = (H, k) => k === 'r' ? [recordHTML(H)] : H.win.map(w => awardHTML(H, w));
async function printOut(H, k) { const p = $('#print'); p.innerHTML = sheets(H, k).join(''); await Promise.all($$('img', p).map(i => i.decode().catch(() => { }))); await document.fonts.ready; print(); }
async function pdfOut(H, k) { toast('PDF를 만들고 있습니다'); try { save(`${H.ti} ${k === 'r' ? '학급 임원 선거 결과 기록' : '당선증'}.pdf`, await PDF.make(sheets(H, k))); toast('PDF를 저장했습니다'); } catch (e) { toast('PDF를 만들지 못했습니다. 인쇄에서 PDF로 저장을 골라 주세요.'); } }
const textOut = H => copy(`${H.ti} 학급 임원 선거 결과 (${kdate(H.at)})\n${H.win.map(w => `${w[0]}: ${w[1]}`).join('\n')}`, '당선 결과를 복사했습니다');
