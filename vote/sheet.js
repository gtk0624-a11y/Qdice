/* 학급 선거 앱 · 선거 결과 기록과 당선증 (A4) */
'use strict';
const headOf = H => H.kind === 'item' ? H.en : `${H.en || '학급 임원'} 선거`;
function recordHTML(H) {
  const row = l => `<tr><td>${esc(l.t)}</td><td>${l.c.map(c => `${esc(c[0])} ${c[1]}표 (${pct(c[1], l.n)}%)`).join('<br>')}</td><td>${l.ab}</td><td>${l.n} / ${l.V}</td><td><b>${esc(l.r)}</b></td></tr>`;
  return `<div class="a4"><h1>${esc(headOf(H))} 결과 기록</h1><table><tr><th>학교</th><td>${esc(H.sch)}</td><th>학급·모임</th><td>${esc(H.ti)}</td></tr><tr><th>선거일</th><td>${kdate(H.at)}</td><th>뽑는 방식</th><td>${H.kind === 'item' ? '안건 투표' : H.way === 'both' ? '한 번 투표 (득표 순으로 자리 결정)' : '자리마다 따로 투표'}</td></tr></table>
<table><tr><th>선거</th><th>후보별 득표</th><th>기권</th><th>투표 / 투표권</th><th>결과</th></tr>${H.log.map(row).join('')}</table>
<table><tr><th>자리</th><th>${H.kind === 'item' ? '결정' : '당선자'}</th></tr>${H.win.map(w => `<tr><td>${esc(w[0])}</td><td><b>${esc(w[1])}</b></td></tr>`).join('') || '<tr><td colspan="2">없음</td></tr>'}</table>
<p>위와 같이 비밀투표로 선거를 하고 개표한 결과를 확인합니다.</p>
<table class="sg"><tr><th>개표 참관${H.who === 'adult' ? '인' : ' 학생'}</th><td></td><td></td><th>${H.kind === 'class' || !H.kind ? '담임' : '담당'}</th><td>${esc(H.tn)}</td></tr></table></div>`;
}
async function printOut(H, k, list) { const p = $('#print'); p.innerHTML = (list || [recordHTML(H)]).join(''); await Promise.all($$('img', p).map(i => i.decode().catch(() => { }))); await document.fonts.ready; print(); }
async function pdfOut(H, k, list) { toast('PDF를 만들고 있습니다'); try { save(`${H.ti} ${k === 'r' ? `${H.en || '학급 임원'} 선거 결과 기록` : '당선증'}.pdf`, await PDF.make(list || [recordHTML(H)])); toast('PDF를 저장했습니다'); } catch (e) { toast('PDF를 만들지 못했습니다. 인쇄에서 PDF로 저장을 골라 주세요.'); } }
const textOut = H => copy(`${H.ti} ${headOf(H)} 결과 (${kdate(H.at)})\n${H.win.map(w => `${w[0]}: ${w[1]}`).join('\n')}`, '당선 결과를 복사했습니다');
