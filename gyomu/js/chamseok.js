/* 도디쌤의 참석줍줍(../chamseok/) 연결
   참석줍줍이 이 브라우저에 적어 두는 `chamseok.cal`(행사 날짜·회신 마감·자료 정리일)을 읽어 캘린더에 '참석'으로 넣고, 「참석줍줍」 메뉴에서 현황판을 바로 엽니다. 이름과 서명은 읽지 않습니다. */
const csCal = () => { if (window.TF_DEMO) return []; try { return (JSON.parse(localStorage.getItem('chamseok.cal') || '[]') || []).filter(x => x && x.d && x.t); } catch (e) { return []; } };
const csUrl = id => (/^http/.test(location.protocol) && /\/gyomu\//.test(location.pathname) ? new URL(location.pathname.replace(/\/gyomu\/.*$/, '/chamseok/'), location.origin).href : 'https://gtk0624-a11y.github.io/Qdice/chamseok/') + (window.TF_DEMO ? '?demo=1' : '') + (id ? '#o=' + id : '');
function csView() {
  const L = csCal().filter(x => x.d >= today()).sort((a, b) => a.d.localeCompare(b.d));
  return `<section class="block"><h2>참석줍줍</h2><p class="mu">총회, 공개수업, 설명회, 연수의 참석 여부를 미리 받고 당일 서명으로 등록부를 만듭니다.</p><div class="tools"><a class="btn pri" href="${csUrl()}" target="_blank" rel="noopener">참석줍줍 열기</a></div>
  <h3 class="h3">다가오는 행사와 회신 마감</h3>${L.length ? L.map(x => `<p><b>${md(x.d)}</b> ${x.id ? `<a href="${csUrl(encodeURIComponent(x.id))}" target="_blank" rel="noopener">${esc(x.t)}</a>` : esc(x.t)}</p>`).join('') : '<p class="mu">준비 중인 행사가 없습니다. 참석줍줍에서 만들면 행사 날짜와 회신 마감일이 여기와 캘린더에 저절로 들어옵니다.</p>'}</section>`;
}
(function () {
  if (typeof ORD_NAV !== 'undefined' && !ORD_NAV.some(x => x[0] === 'cs')) ORD_NAV.push(['cs', '참석줍줍']);
  if (typeof CAL_KINDS !== 'undefined') CAL_KINDS['참석'] = '#ffd84d';
  const _ae = allEvents;
  allEvents = function () { const e = _ae.apply(this, arguments); csCal().forEach(x => e.push({ date: x.d, t: x.t, kind: '참석', done: false })); return e; };
  window.addEventListener('storage', e => { if (e.key === 'chamseok.cal' && /^#\/(cs|cal|today)?$/.test(location.hash || '#/') && !document.querySelector('dialog[open]')) try { TF.render(); } catch (x) { } });
})();
