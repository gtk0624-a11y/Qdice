/* 도디쌤의 동의줍줍(../dongui/) 연결
   동의줍줍이 이 브라우저에 적어 두는 `dongui.cal`(마감일·파기일)을 읽어 캘린더에 '동의서'로 넣고, 「동의줍줍」 메뉴에서 회수판을 바로 엽니다. 학생 이름과 답은 읽지 않습니다. */
const dgCal = () => { if (window.TF_DEMO) return []; try { return (JSON.parse(localStorage.getItem('dongui.cal') || '[]') || []).filter(x => x && x.d && x.t); } catch (e) { return []; } };
const dgUrl = id => (/^http/.test(location.protocol) && /\/gyomu\//.test(location.pathname) ? new URL(location.pathname.replace(/\/gyomu\/.*$/, '/dongui/'), location.origin).href : 'https://gtk0624-a11y.github.io/Qdice/dongui/') + (window.TF_DEMO ? '?demo=1' : '') + (id ? '#o=' + id : '');
function dgView() {
  const L = dgCal().filter(x => x.d >= today()).sort((a, b) => a.d.localeCompare(b.d));
  return `<section class="block"><h2>동의줍줍</h2><p class="mu">동의서와 확인서를 학생별 QR이나 문자 링크로 받아 한곳에 모읍니다.</p><div class="tools"><a class="btn pri" href="${dgUrl()}" target="_blank" rel="noopener">동의줍줍 열기</a></div>
  <h3 class="h3">다가오는 마감과 파기</h3>${L.length ? L.map(x => `<p><b>${md(x.d)}</b> ${x.id ? `<a href="${dgUrl(encodeURIComponent(x.id))}" target="_blank" rel="noopener">${esc(x.t)}</a>` : esc(x.t)}</p>`).join('') : '<p class="mu">받고 있는 동의서가 없습니다. 동의줍줍에서 만들면 마감일이 여기와 캘린더에 저절로 들어옵니다.</p>'}</section>`;
}
(function () {
  if (typeof ORD_NAV !== 'undefined' && !ORD_NAV.some(x => x[0] === 'dg')) ORD_NAV.push(['dg', '동의줍줍']);
  if (typeof CAL_KINDS !== 'undefined') CAL_KINDS['동의서'] = '#f8bfcb';
  const _ae = allEvents;
  allEvents = function () { const e = _ae.apply(this, arguments); dgCal().forEach(x => e.push({ date: x.d, t: x.t, kind: '동의서', done: false })); return e; };
  window.addEventListener('storage', e => { if (e.key === 'dongui.cal' && /^#\/(dg|cal|today)?$/.test(location.hash || '#/') && !document.querySelector('dialog[open]')) try { TF.render(); } catch (x) { } });
})();
