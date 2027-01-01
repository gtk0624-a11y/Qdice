/* 도디쌤의 규정줍줍 — 법령 중계 (구글 Apps Script 웹 앱)
   © 김정환 · M.A.D.T
   하는 일: 규정줍줍 화면이 국가법령정보센터 Open API(www.law.go.kr/DRF)를 부를 수 있게 대신 전달만 합니다.
   · 브라우저는 법제처 서버를 바로 부를 수 없어서(다른 사이트 호출 막힘, 법제처가 Referer를 요구) 이 중계가 필요합니다.
   · 인증키(OC)는 규정줍줍 화면에서 받아 넘기기만 합니다. 이 코드는 키를 저장하지 않습니다.
   · 법제처의 검색(lawSearch.do)·본문(lawService.do)만, 정해진 항목만 넘깁니다. 다른 주소로는 가지 않습니다.
   · 헤더·안티봇 처리는 korean-law-mcp(MIT, chrisryugj)를 참고했습니다.
   배포: [배포] → [새 배포] → 유형 '웹 앱' → 실행 사용자 '나', 액세스 권한 '모든 사용자' → [배포] → 웹 앱 URL 복사 */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.ping) return out_({ ok: true, name: 'gyujeong-law', via: 'apps-script' });
  var ep = p.ep, oc = p.OC || '', target = p.target || '';
  if (ep !== 'search' && ep !== 'service') return out_({ error: 'ep' });
  if (!/^[A-Za-z0-9_.@\-]{2,64}$/.test(oc)) return out_({ error: 'oc' });
  if (['law', 'eflaw', 'ordin', 'admrul'].indexOf(target) < 0) return out_({ error: 'target' });
  var q = ['OC=' + encodeURIComponent(oc), 'target=' + target, 'type=JSON'];
  ['query', 'display', 'page', 'MST', 'ID', 'JO', 'search', 'knd', 'nw', 'efYd', 'sort'].forEach(function (k) {
    if (p[k] != null && String(p[k]).length <= 200) q.push(k + '=' + encodeURIComponent(p[k]));
  });
  var url = 'https://www.law.go.kr/DRF/' + (ep === 'search' ? 'lawSearch.do' : 'lawService.do') + '?' + q.join('&');
  try {
    return ContentService.createTextOutput(fetchLaw_(url)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return out_({ error: 'upstream', detail: String(err && err.message || err).slice(0, 120) });
  }
}
function fetchLaw_(url) {
  var opt = { muteHttpExceptions: true, followRedirects: true, headers: { Referer: 'https://www.law.go.kr/', Accept: 'application/json, text/plain, */*' } };
  var cur = url;
  for (var hop = 0; hop < 4; hop++) {
    var text = UrlFetchApp.fetch(cur, opt).getContentText('UTF-8');
    if (text.indexOf('location.assign') < 0) return text;
    var path = antibot_(text);
    if (!path) return text;
    cur = path.charAt(0) === '/' ? 'https://www.law.go.kr' + path : path;
    if (!/^https:\/\/www\.law\.go\.kr\//.test(cur)) return JSON.stringify({ error: 'bad-redirect' });
  }
  return JSON.stringify({ error: 'antibot' });
}
function antibot_(html) {
  var a = html.match(/t:'([^']*)',h:'([^']*)'/);
  if (a) { var o = html.match(/o:'([^']*)'/); if (o) return a[1] + a[2] + o[1]; }
  var b = html.match(/o:'([^']*)',c:(\d+)},z=(\d+)/);
  if (b) { var s = b[1], c = +b[2], z = +b[3]; return s.slice(0, c) + s.slice(c + z); }
  return null;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
