/**
 * 우리 반 항해일지 — 학급별 변화 프로젝트 (구글 시트에 붙이는 코드)
 *
 * 반마다 배 한 척. 1학기 학사일정이 항로이고, 3월 기준선보다 나아진 만큼만 해리가 쌓입니다.
 * 점수는 깎지 않습니다. 학생 이름은 어디에도 저장하지 않습니다(반 + 번호만).
 * 모니터·교사·학생 화면은 https://gtk0624-a11y.github.io/Qdice/hanghae/ 에 있고,
 * 이 코드는 시트를 읽고 써서 "반 단위 합계"만 화면으로 내보냅니다.
 *
 * 처음 한 번: 시트 위 메뉴 [항해일지 → ① 처음 설정] → [배포 → 새 배포 → 웹 앱] → [항해일지 → ② 링크 만들기]
 *
 * © 김정환 · M.A.D.T (Moral And Digital Teacher)
 */
var SITE_URL = 'https://gtk0624-a11y.github.io/Qdice/hanghae/';
var TZ = 'Asia/Seoul';
var DEFAULT_PIN = '0624';

var T = {
  CFG:   { name: '설정',     head: ['항목', '값', '설명'] },
  CLS:   { name: '반',       head: ['학년', '반', '배 이름', '깃발 색', '재적', '미션1', '미션2', '미션3'] },
  HAR:   { name: '항로',     head: ['순서', '항구 이름', '학사일정', '날짜', '목표 해리', '보상'] },
  STAR:  { name: '별기록',   head: ['시각', '날짜', '반', '교사', '과목', '별', '상태'] },
  MIS:   { name: '미션기록', head: ['시각', '날짜', '반', '미션', '입력자'] },
  EXAM:  { name: '형성평가', head: ['시각', '날짜', '반', '과목', '평가명', '번호', '점수', '입력자'] },
  PRA:   { name: '칭찬',     head: ['시각', '날짜', '받는 반', '보낸 반', '보낸 번호', '내용', '상태', '처리자', 'ID'] },
  AWD:   { name: '시상설정', head: ['부문', '점수 출처', '꿈송이 덕목', '설명', '수상 반 수', '보너스 해리'] },
  EVT:   { name: '월간이벤트', head: ['월', '이벤트 이름', '가산 부문', '배수', '우승 추가 해리', '학사일정', '안내 문구'] },
  REC:   { name: '인성추천', head: ['시각', '날짜', '반', '교사', '부문', '사유', '상태'] }
};
var SRC_KEYS = { '학업': 'a', '태도': 't', '생활': 'l', '관계': 'r' };

var CFG_ROWS = [
  ['학교 이름', '꿈결중학교', '모니터 맨 위에 나옵니다.'],
  ['학기 시작일', '2027-03-02', '이 날이 든 주가 1주차입니다. (예: 2027-03-02)'],
  ['학기 끝일', '2027-07-16', '방학식 날.'],
  ['기준선 주차', '2-3', '이 주차의 기록으로 반마다 출발선을 잽니다. 이 기간에는 해리가 쌓이지 않습니다.'],
  ['쉬는 주차', '8', '시험 주·수학여행 주처럼 계산하지 않을 주차. 쉼표로 여러 개 (예: 8,17)'],
  ['비중 학업', '40', '형성평가 자기 최고점 경신 학생 비율 × 이 값'],
  ['비중 태도', '30', '수업 별(기준선보다 높은 만큼) 만점'],
  ['비중 생활', '20', '생활 미션 달성 만점'],
  ['비중 관계', '10', '승인된 칭찬 카드 만점'],
  ['태도 만점 수업 수', '15', '한 주에 기준선 위로 별을 받은 수업이 이만큼이면 태도 만점'],
  ['주간 학교 일수', '5', '생활 미션 만점 계산용'],
  ['칭찬 주간 상한', '10', '한 반이 한 주에 칭찬으로 받을 수 있는 최대 장수'],
  ['칭찬 하루 한도', '3', '학생 한 명이 하루에 보낼 수 있는 칭찬 카드 수'],
  ['최고 경신 배수', '1.5', '그 반의 역대 최고 주간 해리를 넘으면 그 주 해리 × 이 값'],
  ['전교 목표(%)', '80', '전교 해리 합계가 (반 수 × 마지막 항구 해리)의 이 비율을 넘으면 학교 보상'],
  ['전교 보상', '방학식 날 학교 전체 이벤트', '모니터에 나오는 문구'],
  ['인성 추천 하루 한도', '3', '교사 한 명이 하루에 보낼 수 있는 인성 추천 수'],
  ['꿈송이 단계(수상 횟수)', '1,3,6,10', '시상을 이만큼 받으면 꿈송이가 자랍니다: 알 → 새싹 → 꿈송이 → 날개 → 별']
];

// 월간 시상 부문 (점수 출처: 학업·태도·생활·관계 = 바람 점수, 추천 = 선생님 인성 추천 건수)
var AWD_ROWS = [
  ['예절', '생활', '예의 꿈송이', '인사·공손한 말·약속 지키기 같은 생활 미션을 가장 꾸준히 해낸 반', 1, 10],
  ['인성', '추천', '마음 꿈송이', '선생님이 추천한 꿈송이 덕목 실천 사례(배려·정직·책임)가 가장 많이 쌓인 반', 1, 10],
  ['상호존중', '관계', '존중 꿈송이', '승인된 칭찬 카드를 가장 많이 받은 반', 1, 10],
  ['수업태도', '태도', '열정 꿈송이', '수업 별이 우리 반 기준선보다 가장 많이 오른 반', 1, 10]
];

// 달마다 포인트 이벤트 (학사일정에 맞춤). 배수는 점수 출처가 학업·태도·생활·관계인 부문에 적용, 추천 부문은 '우승 추가 해리'로.
var EVT_ROWS = [
  ['3', '새 학기 첫인사 달', '예절', 1.5, 10, '입학식 · 학급 세우기', '만나면 먼저 인사해요! 생활 미션 해리 ×1.5'],
  ['4', '서로 응원 달', '상호존중', 1.5, 10, '학부모총회 · 1차 지필평가', '시험 보는 친구에게 응원 카드를 보내요. 칭찬 해리 ×1.5'],
  ['5', '하나 되는 체육대회 달', '인성', 1, 15, '체육대회 · 현장체험', '응원과 배려를 실천한 사례를 선생님이 추천해요. 우승 반 +15해리'],
  ['6', '안개 속 집중 달', '수업태도', 1.5, 10, '모의평가 · 수행평가', '수업에 집중한 별이 ×1.5로 쌓여요'],
  ['7', '귀항 감사 달', '상호존중', 1.5, 10, '2차 지필 · 방학식', '고마운 반에 감사 카드를 보내요. 칭찬 해리 ×1.5']
];

var HAR_ROWS = [
  [1, '출항', '입학식 · 기준선 측정', '2027-03-02', 0, '반 배 이름·깃발 정하기, 항해 약속 3개'],
  [2, '첫 등대', '학부모총회', '2027-04-08', 60, '총회 날 교실 앞에 우리 반 항해일지 게시'],
  [3, '시험의 섬', '1차 지필평가', '2027-04-30', 120, '시험 끝난 날 반별 간식 또는 영화 1교시'],
  [4, '바람의 섬', '체육대회 · 현장체험', '2027-05-21', 200, '체육대회 응원 소품 지원'],
  [5, '안개 해협', '모의평가 · 수행평가', '2027-06-25', 280, '점심 우선 배식 1주'],
  [6, '귀항', '2차 지필 · 방학식', '2027-07-16', 360, '방학식 날 항해 영상 상영, 반별 항해 증서']
];

var COLORS = ['#e4572e', '#ffd428', '#4fc3f7', '#7bd389', '#b388ff', '#ff8fab', '#ffa94d', '#63e6be', '#a5d8ff', '#ffe066', '#f783ac', '#c0eb75'];
var SHIPS = ['푸른고래호', '반짝별호', '꿈송이호', '노을새호', '바람개비호', '은하수호', '해바라기호', '파도꽃호', '구름배호', '등불호', '무지개호', '새벽호'];

/* ───────────── 시트 메뉴 ───────────── */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('항해일지')
    .addItem('① 처음 설정 (탭 만들기·암호)', 'firstSetup')
    .addItem('② 링크 만들기 (모니터·교사·학생)', 'makeLinks')
    .addSeparator()
    .addItem('반 목록 다시 만들기 (학년·반 수 입력)', 'rebuildClasses')
    .addItem('탭 보강 (프로그램을 새로 붙여넣은 뒤)', 'updateTabs')
    .addToUi();
}

function firstSetup() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('항해일지 처음 설정 — 교사 암호',
    '선생님들이 입력 화면에 들어갈 때 쓰는 암호(숫자 4자리 이상).\n비워 두면 0624 입니다.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var pin = String(r.getResponseText()).trim() || DEFAULT_PIN;
  if (pin.length < 4) { ui.alert('암호는 4자 이상이어야 합니다. 메뉴에서 다시 해 주세요.'); return; }
  PropertiesService.getScriptProperties().setProperty('PIN', pin);
  setup();
  var g = ui.prompt('반 목록 만들기',
    '학년별 반 수를 쉼표로 적어 주세요. (예: 1학년 8반, 2학년 8반, 3학년 7반 → 8,8,7)\n나중에 [반] 탭에서 직접 고쳐도 됩니다.', ui.ButtonSet.OK_CANCEL);
  if (g.getSelectedButton() === ui.Button.OK && String(g.getResponseText()).trim()) buildClasses_(String(g.getResponseText()));
  ui.alert('① 처음 설정 완료',
    '탭(설정·반·항로·시상설정·월간이벤트 + 기록 탭들)을 만들었습니다.\n' +
    '[설정] 탭의 학기 시작일, [항로]·[월간이벤트] 탭의 날짜·달을 우리 학교 학사일정으로 고쳐 주세요.\n\n' +
    '다음 할 일 — 웹 앱 배포(한 번만)\n' +
    '1) 위쪽 메뉴 [확장 프로그램 → Apps Script]\n' +
    '2) 오른쪽 위 파란 단추 [배포 → 새 배포]\n' +
    '3) 톱니바퀴 → [웹 앱]\n' +
    '4) 실행: 나 / 액세스 권한: 모든 사용자 → [배포] → 권한 허용\n' +
    '5) 이 시트로 돌아와 [항해일지 → ② 링크 만들기]', ui.ButtonSet.OK);
}

function updateTabs() {
  setup();
  SpreadsheetApp.getUi().alert('탭을 보강했습니다.', '새로 생긴 탭(시상설정·월간이벤트·인성추천)과 빠진 [설정] 항목만 채웠습니다. 이미 있는 내용은 건드리지 않았습니다.\n웹 앱은 [배포 → 배포 관리 → ✏ → 새 버전 → 배포]를 한 번 해 주세요.', SpreadsheetApp.getUi().ButtonSet.OK);
}

function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(T).forEach(function (k) {
    var t = T[k], sh = ss.getSheetByName(t.name);
    if (!sh) sh = ss.insertSheet(t.name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, t.head.length).setValues([t.head]).setFontWeight('bold').setBackground('#0b1f4b').setFontColor('#ffd428');
      sh.setFrozenRows(1);
    }
  });
  var cfg = ss.getSheetByName(T.CFG.name);
  var haveKeys = {}, firstCfg = cfg.getLastRow() < 2;
  values_('CFG').forEach(function (r) { haveKeys[String(r[0]).trim()] = 1; });
  var miss = CFG_ROWS.filter(function (r) { return !haveKeys[r[0]]; });
  if (miss.length) {
    var n0 = cfg.getLastRow();
    cfg.getRange(n0 + 1, 2, miss.length, 1).setNumberFormat('@');
    cfg.getRange(n0 + 1, 1, miss.length, 3).setValues(miss.map(function (r) { return [r[0], String(r[1]), r[2]]; }));
  }
  if (firstCfg) { cfg.setColumnWidth(1, 170); cfg.setColumnWidth(2, 200); cfg.setColumnWidth(3, 520); }
  var awd = ss.getSheetByName(T.AWD.name);
  if (awd.getLastRow() < 2) { awd.getRange(2, 1, AWD_ROWS.length, 6).setValues(AWD_ROWS); awd.setColumnWidth(4, 420); }
  var evt = ss.getSheetByName(T.EVT.name);
  if (evt.getLastRow() < 2) {
    evt.getRange(2, 1, EVT_ROWS.length, 1).setNumberFormat('@');
    evt.getRange(2, 1, EVT_ROWS.length, 7).setValues(EVT_ROWS);
    evt.setColumnWidth(2, 170); evt.setColumnWidth(6, 200); evt.setColumnWidth(7, 420);
  }
  var har = ss.getSheetByName(T.HAR.name);
  if (har.getLastRow() < 2) {
    har.getRange(2, 4, HAR_ROWS.length, 1).setNumberFormat('@');
    har.getRange(2, 1, HAR_ROWS.length, 6).setValues(HAR_ROWS);
    har.setColumnWidth(2, 120); har.setColumnWidth(3, 170); har.setColumnWidth(6, 320);
  }
  var cls = ss.getSheetByName(T.CLS.name);
  if (cls.getLastRow() < 2) buildClasses_('6,6,6');
  ['STAR', 'MIS', 'EXAM', 'PRA', 'REC'].forEach(function (k) {
    var sh = ss.getSheetByName(T[k].name);
    sh.getRange('A:C').setNumberFormat('@');
    if (k === 'PRA') sh.getRange('D:D').setNumberFormat('@');
  });
  var s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('시트1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
}

function rebuildClasses() {
  var ui = SpreadsheetApp.getUi();
  var g = ui.prompt('반 목록 다시 만들기', '학년별 반 수를 쉼표로 (예: 8,8,7). 지금 [반] 탭 내용은 지워집니다.', ui.ButtonSet.OK_CANCEL);
  if (g.getSelectedButton() !== ui.Button.OK) return;
  buildClasses_(String(g.getResponseText()));
  ui.alert('[반] 탭을 새로 만들었습니다. 배 이름·재적·미션을 고쳐 주세요.');
}

function buildClasses_(spec) {
  var counts = String(spec).split(/[,\s]+/).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0 && x < 30; });
  if (!counts.length) return;
  var sh = sheet_('CLS');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, T.CLS.head.length).clearContent();
  var rows = [], n = 0;
  counts.forEach(function (c, gi) {
    for (var i = 1; i <= c; i++) {
      rows.push([gi + 1, i, SHIPS[n % SHIPS.length], COLORS[n % COLORS.length], 25, '지각 없는 날', '청소 통과', '잔반 줄이기']);
      n++;
    }
  });
  sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

function makeLinks() {
  var ui = SpreadsheetApp.getUi(), url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  if (!/\/exec$/.test(url)) {
    var r = ui.prompt('웹 앱 주소 넣기',
      '웹 앱 주소를 자동으로 찾지 못했습니다.\nApps Script [배포 → 배포 관리]에 보이는 웹 앱 URL(…/exec 로 끝남)을 붙여 넣어 주세요.', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return;
    url = String(r.getResponseText()).trim();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) { ui.alert('주소가 맞지 않습니다. https://script.google.com/ 으로 시작하고 /exec 로 끝나야 합니다.'); return; }
  }
  var h = '#api=' + encodeURIComponent(url);
  var links = [
    ['학생부 앞 모니터', SITE_URL + h, '모니터 PC에서 열고 F11(전체 화면)'],
    ['교사 입력 (휴대폰)', SITE_URL + '?mode=teacher' + h, '선생님들께 보내기. 암호는 따로 알려 주세요.'],
    ['학생 칭찬 카드', SITE_URL + '?mode=praise' + h, 'QR은 모니터 화면에도 나옵니다.'],
    ['우리 반 화면 (교실 TV)', SITE_URL + '?class=1-1' + h, '1-1 자리에 반을 바꿔 쓰세요 (예: 2-3)']
  ];
  var sh = SpreadsheetApp.getActive().getSheetByName('링크') || SpreadsheetApp.getActive().insertSheet('링크');
  sh.clear();
  sh.getRange(1, 1, 1, 3).setValues([['용도', '주소', '안내']]).setFontWeight('bold').setBackground('#0b1f4b').setFontColor('#ffd428');
  sh.getRange(2, 1, links.length, 3).setValues(links);
  sh.setColumnWidth(1, 160); sh.setColumnWidth(2, 600); sh.setColumnWidth(3, 320);
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
  var html = '<div style="font-family:sans-serif;font-size:14px;line-height:1.6">' + links.map(function (l) {
    return '<p><b>' + l[0] + '</b><br><a href="' + esc(l[1]) + '" target="_blank">열기</a> · <input style="width:100%" value="' + esc(l[1]) + '" onclick="this.select()"><br><span style="color:#666">' + l[2] + '</span></p>';
  }).join('') + '<p style="color:#888">[링크] 탭에도 적어 두었습니다.</p></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(480), '항해일지 링크');
}

/* ───────────── 웹 앱 (화면이 부르는 곳) ───────────── */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try {
    if (p.action === 'data') out = publicData_();
    else if (p.action === 'ping') out = { ok: true, school: cfg_()['학교 이름'] || '' };
    else return ContentService.createTextOutput('우리 반 항해일지 시트가 작동 중입니다. 화면은 ' + SITE_URL + ' 에서 보세요.');
  } catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
  return json_(out, p.callback);
}

function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents || '{}'); } catch (x) { return json_({ ok: false, error: '요청 형식 오류' }); }
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var out = route_(b);
    if (out && out.ok && b.action !== 'login' && b.action !== 'status' && b.action !== 'praiseList' && b.action !== 'myStars' && b.action !== 'getMission' && b.action !== 'myRecs') {
      CacheService.getScriptCache().remove('pub');
    }
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally { try { lock.releaseLock(); } catch (x) {} }
}

function json_(o, cb) {
  var s = JSON.stringify(o);
  if (cb && /^[A-Za-z_$][\w$]*$/.test(cb)) return ContentService.createTextOutput(cb + '(' + s + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function pin_() { return PropertiesService.getScriptProperties().getProperty('PIN') || DEFAULT_PIN; }

function route_(b) {
  var a = b.action;
  if (a === 'praise') return addPraise_(b);
  if (String(b.pin || '') !== pin_()) return { ok: false, error: '암호가 맞지 않습니다.', auth: false };
  var who = String(b.teacher || '').slice(0, 20) || '선생님';
  switch (a) {
    case 'login': {
      var c = classes_();
      return { ok: true, today: today_(), classes: c.map(function (x) { return { id: x.id, name: x.name, grade: x.grade, cls: x.cls, ship: x.ship, color: x.color, size: x.size, missions: x.missions }; }),
        awardCats: awardCats_().map(function (a) { return { name: a.name, source: a.source, virtue: a.virtue }; }) };
    }
    case 'star': {
      var cls = cleanCls_(b.cls), st = parseInt(b.star, 10);
      if (!cls || !(st >= 0 && st <= 3)) return { ok: false, error: '반 또는 별 값이 이상합니다.' };
      var ts = stamp_();
      sheet_('STAR').appendRow([ts, today_(), cls, who, String(b.subject || '').slice(0, 20), st, '']);
      return { ok: true, ts: ts };
    }
    case 'undoStar': {
      var sh = sheet_('STAR'), v = values_('STAR');
      for (var i = v.length - 1; i >= 0; i--) {
        if (String(v[i][0]) === String(b.ts) && String(v[i][3]) === who) { sh.getRange(i + 2, 7).setValue('취소'); return { ok: true }; }
      }
      return { ok: false, error: '취소할 기록을 찾지 못했습니다.' };
    }
    case 'myStars': {
      var td = today_();
      var list = values_('STAR').filter(function (r) { return ds_(r[1]) === td && String(r[3]) === who; })
        .map(function (r) { return { ts: String(r[0]), cls: String(r[2]), subject: String(r[4]), star: Number(r[5]), cancel: String(r[6]) === '취소' }; });
      return { ok: true, list: list.reverse() };
    }
    case 'getMission': {
      var c2 = cleanCls_(b.cls), d2 = cleanDate_(b.date) || today_();
      var done = values_('MIS').filter(function (r) { return ds_(r[1]) === d2 && String(r[2]) === c2; }).map(function (r) { return String(r[3]); });
      return { ok: true, done: done, date: d2 };
    }
    case 'mission': {
      var c3 = cleanCls_(b.cls), d3 = cleanDate_(b.date) || today_();
      if (!c3) return { ok: false, error: '반을 골라 주세요.' };
      if (weekOf_(d3) !== weekOf_(today_())) return { ok: false, error: '이번 주 날짜만 고칠 수 있습니다.' };
      var known = (classById_(c3) || {}).missions || [];
      var want = (b.done || []).map(String).filter(function (m) { return known.indexOf(m) >= 0; });
      var shm = sheet_('MIS'), vm = values_('MIS');
      for (var j = vm.length - 1; j >= 0; j--) if (ds_(vm[j][1]) === d3 && String(vm[j][2]) === c3) shm.deleteRow(j + 2);
      var ts3 = stamp_();
      if (want.length) shm.getRange(shm.getLastRow() + 1, 1, want.length, 5).setValues(want.map(function (m) { return [ts3, d3, c3, m, who]; }));
      return { ok: true, saved: want.length };
    }
    case 'exam': {
      var c4 = cleanCls_(b.cls), subj = String(b.subject || '').trim().slice(0, 20), nm = String(b.name || '').trim().slice(0, 30) || '형성평가';
      var rows = (b.rows || []).map(function (r) { return [parseInt(r[0], 10), Number(r[1])]; }).filter(function (r) { return r[0] > 0 && r[0] < 100 && isFinite(r[1]) && r[1] >= 0 && r[1] <= 1000; });
      if (!c4 || !subj || !rows.length) return { ok: false, error: '반·과목·점수를 확인해 주세요.' };
      var prev = {};
      values_('EXAM').forEach(function (r) {
        if (String(r[2]) !== c4 || String(r[3]) !== subj) return;
        var k = String(r[5]); prev[k] = Math.max(prev[k] == null ? -1 : prev[k], Number(r[6]));
      });
      var br = 0, first = 0;
      rows.forEach(function (r) { var p = prev[String(r[0])]; if (p == null) first++; else if (r[1] > p) br++; });
      var ts4 = stamp_(), d4 = today_(), she = sheet_('EXAM');
      she.getRange(she.getLastRow() + 1, 1, rows.length, 8).setValues(rows.map(function (r) { return [ts4, d4, c4, subj, nm, r[0], r[1], who]; }));
      return { ok: true, count: rows.length, breaks: br, first: first, base: weekOf_(d4) <= baseRange_(cfg_())[1] };
    }
    case 'praiseList': {
      var f = cleanCls_(b.cls);
      var pl = values_('PRA').filter(function (r) { return String(r[6]) === '대기' && (!f || String(r[2]) === f); })
        .map(function (r) { return { id: String(r[8]), date: ds_(r[1]), to: String(r[2]), from: String(r[3]), text: String(r[5]) }; });
      return { ok: true, list: pl };
    }
    case 'praiseSet': {
      var shp = sheet_('PRA'), vp = values_('PRA'), stt = b.status === '승인' ? '승인' : '반려';
      for (var k = 0; k < vp.length; k++) if (String(vp[k][8]) === String(b.id)) {
        if (String(vp[k][6]) !== '대기') return { ok: false, error: '이미 처리된 카드입니다.' };
        shp.getRange(k + 2, 7, 1, 2).setValues([[stt, who]]);
        return { ok: true };
      }
      return { ok: false, error: '카드를 찾지 못했습니다.' };
    }
    case 'rec': {
      var rc = cleanCls_(b.cls), cat = String(b.cat || '').trim();
      var acat = awardCats_().filter(function (x) { return x.name === cat && x.source === '추천'; })[0];
      var txt = String(b.text || '').replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim();
      if (!rc || !classById_(rc)) return { ok: false, error: '반을 골라 주세요.' };
      if (!acat) return { ok: false, error: '추천할 수 있는 부문이 아닙니다. (시상설정 탭의 점수 출처가 추천인 부문)' };
      if (txt.length < 5) return { ok: false, error: '사유를 5자 이상 써 주세요. 학생 이름 대신 한 일을 적어 주세요.' };
      if (txt.length > 60) txt = txt.slice(0, 60);
      var limR = num_(cfg_()['인성 추천 하루 한도'], 3), tdR = today_();
      var sentR = values_('REC').filter(function (r) { return ds_(r[1]) === tdR && String(r[3]) === who && String(r[6]) !== '취소'; }).length;
      if (sentR >= limR) return { ok: false, error: '오늘은 인성 추천을 ' + limR + '건까지 보낼 수 있어요.' };
      var tsR = stamp_();
      sheet_('REC').appendRow([tsR, tdR, rc, who, cat, txt, '']);
      return { ok: true, ts: tsR };
    }
    case 'myRecs': {
      var tdM = today_();
      var lr = values_('REC').filter(function (r) { return ds_(r[1]) === tdM && String(r[3]) === who; })
        .map(function (r) { return { ts: String(r[0]), cls: String(r[2]), cat: String(r[4]), text: String(r[5]), cancel: String(r[6]) === '취소' }; });
      return { ok: true, list: lr.reverse() };
    }
    case 'undoRec': {
      var shr = sheet_('REC'), vr = values_('REC');
      for (var q = vr.length - 1; q >= 0; q--) {
        if (String(vr[q][0]) === String(b.ts) && String(vr[q][3]) === who) { shr.getRange(q + 2, 7).setValue('취소'); return { ok: true }; }
      }
      return { ok: false, error: '취소할 추천을 찾지 못했습니다.' };
    }
    case 'status': {
      var all = compute_();
      return { ok: true, data: all.pub, detail: all.detail, scores: all.scores };
    }
  }
  return { ok: false, error: '알 수 없는 요청' };
}

function addPraise_(b) {
  var c = cfg_(), to = cleanCls_(b.to), from = cleanCls_(b.fromCls), num = parseInt(b.fromNum, 10);
  var text = String(b.text || '').replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim();
  if (!to || !classById_(to)) return { ok: false, error: '받는 반을 골라 주세요.' };
  if (!from || !classById_(from) || !(num > 0 && num < 60)) return { ok: false, error: '내 반과 번호를 확인해 주세요.' };
  if (text.length < 5) return { ok: false, error: '칭찬을 5자 이상 써 주세요.' };
  if (text.length > 80) text = text.slice(0, 80);
  var td = today_(), lim = num_(c['칭찬 하루 한도'], 3);
  var sent = values_('PRA').filter(function (r) { return ds_(r[1]) === td && String(r[3]) === from && String(r[4]) === String(num); }).length;
  if (sent >= lim) return { ok: false, error: '오늘은 칭찬 카드를 ' + lim + '장까지 보낼 수 있어요. 내일 또 보내 주세요!' };
  var id = Utilities.getUuid().slice(0, 8);
  sheet_('PRA').appendRow([stamp_(), td, to, from, num, text, '대기', '', id]);
  return { ok: true };
}

/* ───────────── 계산 (점수는 쌓이기만 함) ───────────── */
function publicData_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('pub');
  if (hit) return JSON.parse(hit);
  var d = compute_().pub;
  try { cache.put('pub', JSON.stringify(d), 60); } catch (e) {}
  return d;
}

function compute_() {
  var c = cfg_(), classes = classes_(), harbors = harbors_();
  var td = today_(), cur = weekOf_(td), totalW = Math.max(1, weekOf_(ds_(c['학기 끝일']) || td));
  var base = baseRange_(c), rest = {};
  String(c['쉬는 주차'] || '').split(/[,\s]+/).forEach(function (x) { var n = parseInt(x, 10); if (n > 0) rest[n] = true; });
  var W = { a: num_(c['비중 학업'], 40), t: num_(c['비중 태도'], 30), l: num_(c['비중 생활'], 20), r: num_(c['비중 관계'], 10) };
  var L = Math.max(1, num_(c['태도 만점 수업 수'], 15)), days = Math.max(1, num_(c['주간 학교 일수'], 5));
  var cap = Math.max(1, num_(c['칭찬 주간 상한'], 10)), mult = num_(c['최고 경신 배수'], 1.5);
  var lastW = Math.min(cur, totalW);
  var by = {};
  classes.forEach(function (k) { by[k.id] = { k: k, baseSum: 0, baseN: 0, stars: {}, mis: {}, pra: {}, brk: {}, brkSubj: {}, today: false, todayMis: 0 }; });

  values_('STAR').forEach(function (r) {
    var o = by[String(r[2])]; if (!o || String(r[6]) === '취소') return;
    var d = ds_(r[1]), w = weekOf_(d), s = Number(r[5]);
    if (!(s >= 0)) return;
    if (w >= base[0] && w <= base[1]) { o.baseSum += s; o.baseN++; }
    (o.stars[w] = o.stars[w] || []).push({ s: s, d: d });
  });
  values_('MIS').forEach(function (r) {
    var o = by[String(r[2])]; if (!o) return;
    var d = ds_(r[1]), w = weekOf_(d), key = d + '|' + String(r[3]);
    o.mis[w] = o.mis[w] || {}; o.mis[w][key] = 1;
    if (d === td) o.todayMis++;
  });
  var praiseNews = [];
  values_('PRA').forEach(function (r) {
    var o = by[String(r[2])]; if (!o || String(r[6]) !== '승인') return;
    var d = ds_(r[1]), w = weekOf_(d);
    o.pra[w] = (o.pra[w] || 0) + 1;
    if (d === td) o.today = true;
    praiseNews.push({ d: String(r[0]), to: String(r[2]), text: String(r[5]) });
  });
  var ex = values_('EXAM').map(function (r) { return { ts: String(r[0]), d: ds_(r[1]), c: String(r[2]), s: String(r[3]), n: String(r[5]), v: Number(r[6]) }; })
    .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0); });
  var mx = {};
  ex.forEach(function (e) {
    var o = by[e.c]; if (!o || !isFinite(e.v)) return;
    var k = e.c + '|' + e.s + '|' + e.n, w = weekOf_(e.d);
    if (mx[k] != null && e.v > mx[k] && w > base[1]) {
      o.brk[w] = o.brk[w] || {}; o.brk[w][e.n] = 1;
      var sk = w + '|' + e.s; o.brkSubj[sk] = o.brkSubj[sk] || {}; o.brkSubj[sk][e.n] = 1;
      if (e.d === td) o.today = true;
    }
    mx[k] = mx[k] == null ? e.v : Math.max(mx[k], e.v);
  });

  var finalT = harbors.length ? harbors[harbors.length - 1].target : 360;
  var awc = awardCats_(), evByMon = eventsByMonth_(), catByName = {};
  awc.forEach(function (x) { catByName[x.name] = x; });
  var out = [], detail = [], news = [];
  Object.keys(by).forEach(function (id) {
    var o = by[id], k = o.k;
    var bAvg = o.baseN ? o.baseSum / o.baseN : 2;
    var weeks = [], total = 0, best = 0, curW = { a: 0, t: 0, l: 0, r: 0, e: 0, sum: 0, bonus: false };
    o.comp = {};
    var nm = k.missions.length;
    for (var w = 1; w <= lastW; w++) {
      if (w <= base[1] || rest[w]) { weeks.push(null); continue; }
      var st = o.stars[w] || [], tp = 0;
      st.forEach(function (x) { tp += bAvg >= 3 ? (x.s >= 3 ? 1 : 0) : Math.max(0, Math.min(1, (x.s - bAvg) / (3 - bAvg))); if (x.d === td && x.s > bAvg) o.today = true; });
      var a = Math.min(1, Object.keys(o.brk[w] || {}).length / Math.max(1, k.size)) * W.a;
      var t = Math.min(1, tp / L) * W.t;
      var l = nm ? Math.min(1, Object.keys(o.mis[w] || {}).length / (nm * days)) * W.l : 0;
      var r = Math.min(cap, o.pra[w] || 0) / cap * W.r;
      var raw = a + t + l + r, bonus = best > 0 && raw > best, pts = bonus ? raw * mult : raw;
      best = Math.max(best, raw);
      o.comp[w] = { a: a, t: t, l: l, r: r };
      var evm = evByMon[parseInt(weekMonthKey_(w).slice(5), 10)], eb = 0;
      if (evm && evm.mult > 1) { var eac = catByName[evm.cat]; if (eac && SRC_KEYS[eac.source]) eb = o.comp[w][SRC_KEYS[eac.source]] * (evm.mult - 1); }
      pts = Math.round((pts + eb) * 10) / 10;
      weeks.push(pts); total += pts;
      if (w === cur) curW = { a: r1_(a), t: r1_(t), l: r1_(l), r: r1_(r), e: r1_(eb), sum: pts, bonus: bonus };
      if (w === cur && bonus) news.push({ p: 3, t: k.name + ' 역대 최고 주간 기록 경신 중! 이번 주 ×' + mult });
      if (w === cur) Object.keys(o.brkSubj).forEach(function (sk) {
        var sp = sk.split('|'); if (Number(sp[0]) !== w) return;
        var n = Object.keys(o.brkSubj[sk]).length;
        if (n >= 3) news.push({ p: 2, t: k.name + ' ' + sp[1] + ' 형성평가 자기 최고점 경신 ' + n + '명' });
      });
    }
    if (o.todayMis > 0) o.today = true;
    if (nm && o.todayMis >= nm) news.push({ p: 2, t: k.name + ' 오늘 생활 미션 ' + nm + '개 모두 달성' });
    total = Math.round(total * 10) / 10;
    out.push({ id: id, grade: k.grade, cls: k.cls, name: k.name, ship: k.ship, color: k.color, total: total, week: curW.sum, winds: curW, weeks: weeks, best: r1_(best), harbor: -1, wind: o.today });
    var cs = o.stars[cur] || [];
    detail.push({ id: id, base: o.baseN ? r1_(bAvg) : null, baseN: o.baseN, starsN: cs.length, starsAvg: cs.length ? r1_(cs.reduce(function (s, x) { return s + x.s; }, 0) / cs.length) : null,
      mis: Object.keys(o.mis[cur] || {}).length, missionMax: nm * days, praise: o.pra[cur] || 0, breakers: Object.keys(o.brk[cur] || {}).length, size: k.size });
  });
  var seen = {};
  praiseNews.sort(function (a, b) { return a.d < b.d ? 1 : -1; }).filter(function (p) { var key = p.to + '|' + p.text; if (seen[key]) return false; seen[key] = 1; return true; }).slice(0, 12).forEach(function (p) {
    var k = by[p.to] ? by[p.to].k.name : p.to; news.push({ p: 0, t: '💌 ' + k + '에게 · ' + p.text });
  });
  var gw = cur;
  var ranked = out.filter(function (x) { return (x.weeks[gw - 1] || 0) > 0; });
  if (!ranked.length && gw > 1) { gw = cur - 1; ranked = out.filter(function (x) { return (x.weeks[gw - 1] || 0) > 0; }); }
  ranked.sort(function (a, b) { return (b.weeks[gw - 1] || 0) - (a.weeks[gw - 1] || 0); });
  var gusts = ranked.slice(0, 3).map(function (x) { return { id: x.id, pts: x.weeks[gw - 1] }; });

  // ── 월간 시상: 주의 목요일이 든 달로 묶어서 부문마다 그 달 점수가 가장 높은 반(들)을 뽑는다. 달이 끝나면 확정, 보너스 해리는 쌓이기만 한다.
  var recCnt = {};
  values_('REC').forEach(function (r) {
    if (String(r[6]) === '취소') return;
    var wk = weekOf_(ds_(r[1])); if (wk < 1) return;
    var key = weekMonthKey_(wk) + '|' + String(r[4]) + '|' + String(r[2]);
    recCnt[key] = (recCnt[key] || 0) + 1;
  });
  var monthKeys = [], seenM = {};
  for (var wm = 1; wm <= totalW; wm++) { var mk0 = weekMonthKey_(wm); if (!seenM[mk0]) { seenM[mk0] = 1; monthKeys.push(mk0); } }
  var curKey = cur >= 1 && cur <= totalW ? weekMonthKey_(cur) : '';
  var termEnd = ds_(c['학기 끝일']), wins = {}, bonusAdd = {}, months = [], scores = {}, lastClosed = null;
  var outBy = {}; out.forEach(function (x) { outBy[x.id] = x; });
  monthKeys.forEach(function (mk, mi) {
    var weeksIn = []; for (var w2 = 1; w2 <= totalW; w2++) if (weekMonthKey_(w2) === mk) weeksIn.push(w2);
    var fw = weeksIn[0], lw = weeksIn[weeksIn.length - 1];
    var endD = ds_(new Date(weekMonday_(lw).getTime() + 6 * 86400000));
    var closed = td > endD || (mi === monthKeys.length - 1 && !!termEnd && td >= termEnd);
    var started = cur >= fw, mnum = parseInt(mk.slice(5), 10), ev = evByMon[mnum] || null;
    scores[mk] = {};
    var cats = awc.map(function (ac) {
      var sc = {};
      out.forEach(function (x) {
        var sv = 0;
        if (ac.source === '추천') sv = recCnt[mk + '|' + ac.name + '|' + x.id] || 0;
        else weeksIn.forEach(function (w3) { var cp = by[x.id].comp[w3]; if (cp) sv += cp[SRC_KEYS[ac.source]]; });
        sc[x.id] = r1_(sv);
      });
      scores[mk][ac.name] = sc;
      var order = out.map(function (x) { return { id: x.id, score: sc[x.id] }; }).filter(function (x) { return x.score > 0; }).sort(function (a, b) { return b.score - a.score; });
      var winners = [];
      if (started && order.length) { var cut = order[Math.min(ac.n, order.length) - 1].score; winners = order.filter(function (x) { return x.score >= cut; }); }
      if (closed) winners.forEach(function (wn) {
        var add = ac.bonus + (ev && ev.cat === ac.name ? ev.bonus : 0);
        bonusAdd[wn.id] = (bonusAdd[wn.id] || 0) + add;
        wins[wn.id] = wins[wn.id] || {}; wins[wn.id][ac.name] = (wins[wn.id][ac.name] || 0) + 1;
        var xo = outBy[wn.id];
        if (xo && lw >= 1 && lw <= xo.weeks.length) xo.weeks[lw - 1] = r1_((xo.weeks[lw - 1] || 0) + add);
      });
      return { name: ac.name, source: ac.source, virtue: ac.virtue, desc: ac.desc, n: ac.n, bonus: ac.bonus, winners: winners };
    });
    if (closed) lastClosed = { m: mnum, cats: cats };
    months.push({ key: mk, m: mnum, label: mnum + '월', closed: !!closed, current: mk === curKey, started: started,
      event: ev ? { name: ev.name, cat: ev.cat, mult: ev.mult, bonus: ev.bonus, when: ev.when, note: ev.note } : null, cats: cats });
  });
  if (lastClosed) lastClosed.cats.forEach(function (ct) {
    if (ct.winners.length) news.push({ p: 3, t: '🏅 ' + lastClosed.m + '월 ' + ct.name + ' 시상 · ' + ct.winners.map(function (wn) { return by[wn.id].k.name; }).join(', ') });
  });

  // ── 합계·항구·꿈송이 단계 (시상 보너스까지 더한 뒤)
  var th = String(c['꿈송이 단계(수상 횟수)'] || '1,3,6,10').split(/[,\s]+/).map(Number).filter(function (n) { return n > 0; });
  var STAGE = ['꿈송이 알', '새싹 꿈송이', '꿈송이', '날개 꿈송이', '별 꿈송이'];
  out.forEach(function (x) {
    x.total = r1_(x.total + (bonusAdd[x.id] || 0));
    var hi = -1; harbors.forEach(function (h, i) { if (x.total >= h.target) hi = i; });
    x.harbor = hi;
    var k = by[x.id].k;
    if (hi > 0) news.push({ p: 1, t: k.name + ' ' + k.ship + ', \'' + harbors[hi].name + '\' 도착' });
    var wmap = wins[x.id] || {}, cnt = 0; Object.keys(wmap).forEach(function (n) { cnt += wmap[n]; });
    var si = 0; th.forEach(function (t2, i) { if (cnt >= t2) si = i + 1; });
    x.wins = wmap; x.badges = cnt; x.stage = { n: si, name: STAGE[Math.min(si, STAGE.length - 1)] };
  });
  news.sort(function (a, b) { return b.p - a.p; });

  var sum = out.reduce(function (s, x) { return s + x.total; }, 0), ratio = num_(c['전교 목표(%)'], 80);
  var phase = cur < 1 ? 'before' : cur < base[0] ? 'ready' : cur <= base[1] ? 'baseline' : cur > totalW ? 'after' : 'sailing';
  var pub = {
    ok: true, school: String(c['학교 이름'] || ''), updated: stamp_(), today: td,
    week: cur, totalWeeks: totalW, base: base, rest: !!rest[cur], phase: phase, gustWeek: gw,
    weights: W, harbors: harbors, classes: out, gusts: gusts, news: news.slice(0, 24).map(function (n) { return n.t; }),
    awards: { months: months, cats: awc, cur: curKey, stages: STAGE.slice(0, th.length + 1), thresholds: th },
    goal: { sum: Math.round(sum), target: Math.round(out.length * finalT * ratio / 100), ratio: ratio, reward: String(c['전교 보상'] || '') }
  };
  return { pub: pub, detail: detail, scores: scores };
}

/* ───────────── 도우미 ───────────── */
function sheet_(k) { var sh = SpreadsheetApp.getActive().getSheetByName(T[k].name); if (!sh) { setup(); sh = SpreadsheetApp.getActive().getSheetByName(T[k].name); } return sh; }
function values_(k) { var sh = sheet_(k), n = sh.getLastRow() - 1; return n > 0 ? sh.getRange(2, 1, n, T[k].head.length).getValues() : []; }
function cfg_() { var o = {}; values_('CFG').forEach(function (r) { if (r[0]) o[String(r[0]).trim()] = r[1] instanceof Date ? ds_(r[1]) : String(r[1]).trim(); }); return o; }
function classes_() {
  return values_('CLS').filter(function (r) { return r[0] !== '' && r[1] !== ''; }).map(function (r, i) {
    var g = parseInt(r[0], 10), c = parseInt(r[1], 10);
    return { id: g + '-' + c, grade: g, cls: c, name: g + '학년 ' + c + '반', ship: String(r[2] || SHIPS[i % SHIPS.length]), color: /^#[0-9a-f]{3,6}$/i.test(String(r[3])) ? String(r[3]) : COLORS[i % COLORS.length],
      size: Math.max(1, parseInt(r[4], 10) || 25), missions: [r[5], r[6], r[7]].map(function (m) { return String(m || '').trim(); }).filter(String) };
  });
}
function awardCats_() {
  return values_('AWD').filter(function (r) { return String(r[0]).trim() !== ''; }).map(function (r) {
    var src = String(r[1] || '').trim();
    return { name: String(r[0]).trim(), source: (SRC_KEYS[src] || src === '추천') ? src : '', virtue: String(r[2] || '').trim(), desc: String(r[3] || '').trim(),
      n: Math.max(1, parseInt(r[4], 10) || 1), bonus: Math.max(0, num_(r[5], 10)) };
  }).filter(function (x) { return x.source; });
}
function eventsByMonth_() {
  var o = {};
  values_('EVT').forEach(function (r) {
    var m = parseInt(r[0], 10); if (!(m >= 1 && m <= 12)) return;
    o[m] = { month: m, name: String(r[1] || ''), cat: String(r[2] || '').trim(), mult: Math.max(1, num_(r[3], 1)), bonus: Math.max(0, num_(r[4], 0)), when: String(r[5] || ''), note: String(r[6] || '') };
  });
  return o;
}
function weekMonday_(w) {
  var s = ds_(cfg_cached_()['학기 시작일']), a = new Date(s + 'T00:00:00Z');
  var mon = new Date(a.getTime() - ((a.getUTCDay() + 6) % 7) * 86400000);
  return new Date(mon.getTime() + (w - 1) * 7 * 86400000);
}
function weekMonthKey_(w) {
  var th = new Date(weekMonday_(w).getTime() + 3 * 86400000);
  return th.getUTCFullYear() + '-' + ('0' + (th.getUTCMonth() + 1)).slice(-2);
}
function classById_(id) { var l = classes_(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function harbors_() {
  return values_('HAR').filter(function (r) { return r[1] !== ''; }).map(function (r) { return { order: Number(r[0]) || 0, name: String(r[1]), event: String(r[2] || ''), date: ds_(r[3]), target: Number(r[4]) || 0, reward: String(r[5] || '') }; })
    .sort(function (a, b) { return a.target - b.target || a.order - b.order; });
}
function baseRange_(c) { var m = String(c['기준선 주차'] || '2-3').match(/(\d+)\s*[-~]\s*(\d+)/); if (m) return [Number(m[1]), Number(m[2])]; var n = parseInt(c['기준선 주차'], 10) || 2; return [n, n]; }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function stamp_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss.SSS'); }
function ds_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var m = String(v || '').match(/(\d{4})[-.\/]\s*(\d{1,2})[-.\/]\s*(\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}
function weekOf_(d) {
  var s = ds_(cfg_cached_()['학기 시작일']); if (!s || !d) return 0;
  var a = new Date(s + 'T00:00:00Z'), b = new Date(d + 'T00:00:00Z');
  var mon = new Date(a.getTime() - ((a.getUTCDay() + 6) % 7) * 86400000);
  return Math.floor((b - mon) / (7 * 86400000)) + 1;
}
var CFG_CACHE_ = null;
function cfg_cached_() { if (!CFG_CACHE_) CFG_CACHE_ = cfg_(); return CFG_CACHE_; }
function cleanCls_(v) { var m = String(v || '').match(/^(\d{1,2})-(\d{1,2})$/); return m ? Number(m[1]) + '-' + Number(m[2]) : ''; }
function cleanDate_(v) { return ds_(v); }
function num_(v, d) { var n = Number(v); return isFinite(n) && String(v).trim() !== '' ? n : d; }
function r1_(x) { return Math.round(x * 10) / 10; }
