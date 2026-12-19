/***** S.V.S → 안전줍줍 방문자 수 보내기 (Anjeon.gs) *****
 * S.V.S Apps Script 프로젝트에 이 파일을 「새 스크립트 파일」로 추가합니다. 기존 코드는 고치지 않습니다.
 * 1) S.V.S 시트 「설정」 탭 맨 아래에  안전줍줍코드 | (안전줍줍 학교 코드 6자리)  한 줄을 넣습니다.
 * 2) 함수 목록에서 anjeonSetup 을 한 번 실행합니다(외부 연결 권한 허용).
 *    → 5분마다 pushAnjeon 이 돌며 방문 중·체류 초과·오늘 방문 숫자만 보냅니다. 이름·연락처는 보내지 않습니다.
 */
const ANJEON_DB = 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app/rooms/ANJEON/';

function pushAnjeon() {
  const code = String(settings()['안전줍줍코드'] || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return;
  const t = now(), today = fmt(t, 'yyyyMMdd');
  const L = rows(SH.LOG);
  const inside = L.filter(r => !r['퇴실시각'] && r['방문일'] && fmt(r['방문일'], 'yyyyMMdd') === today);
  const over = inside.filter(r => r['상태'] === '경고' || r['상태'] === '보고완료' || (r['기한시각'] && t > new Date(r['기한시각'])));
  const todayN = L.filter(r => r['방문일'] && fmt(r['방문일'], 'yyyyMMdd') === today).length;
  UrlFetchApp.fetch(ANJEON_DB + code + '/svs.json', {
    method: 'put', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ in: inside.length, over: over.length, today: todayN, ts: t.getTime() })
  });
}

function anjeonSetup() {
  ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === 'pushAnjeon').forEach(x => ScriptApp.deleteTrigger(x));
  ScriptApp.newTrigger('pushAnjeon').timeBased().everyMinutes(5).create();
  pushAnjeon();
}
