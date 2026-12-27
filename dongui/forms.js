/* 동의줍줍 · 준비된 동의서
   항목 하나 = { t 이름, s 짧은 이름(회수판 단추), p 목적, c 수집 항목, k 보유 기간, o 선택 동의(1), z 민감정보(1), j 답 방식(0 동의, 1 참가, 2 신청, 3 확인만),
                to 제공받는 곳, tp 제공받는 곳의 이용 목적, tk 제공받는 곳의 보유 기간, no 동의하지 않을 때, f [적을 칸 이름] }
   보유 기간은 서울특별시교육청 「학교 개인정보 동의서 예시」의 값입니다. 만들 때 고칠 수 있습니다. */
const FORMS = [
  { id: 'photo', n: '활동사진·영상', sh: '사진', d: '홈페이지와 소식지 게시, 언론 보도', items: [
    { t: '활동사진·영상 촬영과 게시', s: '활동사진', p: '학교 홈페이지, 소식지, 게시판에 교육활동 안내', c: '학년, 반, 이름, 활동 사진과 영상', k: '1년', o: 1, no: '동의하지 않아도 불이익이 없습니다.' },
    { t: '활동사진·영상 언론 제공', s: '언론 제공', p: '학교 교육활동 보도', c: '학년, 이름, 활동 사진과 영상', k: '1년', o: 1, to: '언론사', tp: '교육활동 보도', tk: '1년', no: '동의하지 않아도 불이익이 없습니다.' }] },
  { id: 'sms', n: '문자·앱 알림', d: '학교 소식을 보낼 연락처', items: [
    { t: '학교 알림 문자·앱 발송', s: '문자 알림', p: '가정통신문, 출결, 학교 행사 안내', c: '학년, 반, 번호, 이름, 보호자 이름·연락처', k: '1년', no: '동의하지 않으면 알림을 받지 못합니다.' }] },
  { id: 'club', n: '자율동아리', sh: '동아리', d: '참여 동의와 명단 관리', items: [
    { t: '자율동아리 참가', s: '참가', j: 1, p: '자율동아리 활동 참가', c: '동아리 이름, 참여 학생', k: '5년', o: 1, no: '참가하지 않아도 불이익이 없습니다.', f: ['동아리 이름'] },
    { t: '자율동아리 운영을 위한 개인정보', s: '개인정보', p: '동아리 편성, 출석과 활동 관리', c: '학년, 반, 번호, 이름', k: '5년', no: '동의하지 않으면 동아리 명단에 넣을 수 없습니다.' }] },
  { id: 'after', n: '방과후학교', sh: '방과후', d: '수강 신청과 개인정보 동의', items: [
    { t: '방과후학교 수강 신청', s: '수강', j: 2, p: '방과후학교 강좌 편성', c: '강좌 이름, 수강 학생', k: '5년', o: 1, no: '신청하지 않아도 불이익이 없습니다.', f: ['신청 강좌'] },
    { t: '방과후학교 운영을 위한 개인정보', s: '개인정보', p: '수강 관리, 수강료 안내, 귀가 지도', c: '학년, 반, 번호, 이름, 보호자 이름·연락처', k: '5년', no: '동의하지 않으면 수강 등록을 할 수 없습니다.' }] },
  { id: 'trip', n: '현장체험학습', sh: '체험', d: '참가 신청, 개인정보, 업체 제공', items: [
    { t: '현장체험학습 참가', s: '참가', j: 1, p: '현장체험학습 참가', c: '참가 여부', k: '5년', o: 1, no: '참가하지 않는 학생은 학교에서 따로 활동합니다.' },
    { t: '현장체험학습 운영을 위한 개인정보', s: '개인정보', p: '참가자 관리와 안전 지도', c: '학년, 반, 번호, 이름, 보호자 연락처', k: '5년', no: '동의하지 않으면 참가가 어렵습니다.' },
    { t: '체험 장소·보험사 제공', s: '제공', p: '입장 확인, 여행자 보험 가입', c: '학년, 이름, 생년월일', k: '행사 종료 후 5년', to: '체험 장소, 보험사', tp: '입장 확인, 보험 가입', tk: '행사 종료까지', no: '동의하지 않으면 입장과 보험 가입이 어렵습니다.' }] },
  { id: 'album', n: '졸업앨범', sh: '앨범', d: '사진 촬영과 앨범 수록', items: [
    { t: '졸업앨범 제작', s: '앨범', p: '졸업앨범 제작과 배부', c: '학년, 반, 번호, 이름, 사진', k: '제작과 배부가 끝날 때까지', o: 1, to: '졸업생과 그 가족', tp: '졸업앨범 배부', tk: '배부 후 각자 보관', no: '동의하지 않으면 앨범에 사진이 실리지 않습니다.' }] },
  { id: 'check', n: '확인서', d: '읽고 「확인했습니다」와 서명만 받습니다', items: [{ t: '안내 사항 확인', s: '확인', j: 3, p: '', c: '', k: '', no: '' }] }
];
/* 민감정보와 기초조사는 여기서 받지 않고 종이로 따로 받습니다(도디쌤 결정 2026-12-27).
   제목이나 항목에 있으면 만들기를 막고, 본문에만 나오면 알려 주기만 합니다 */
const SENS = /기초\s*조사|민감\s*정보|건강\s*조사|질병|병력|건강|알레르기|복용|투약|장애|종교|가정\s*형편|가정환경|기초생활|수급자?|한부모|차상위|저소득|소득/;
const sensItem = x => SENS.test([x.t, x.c, ...(x.f || [])].join(' ')), sensDoc = D => D.items.some(sensItem) || SENS.test((D.b || []).map(b => b.r ? b.r.join(' ') : b.s).join(' '));
/* 원본 동의서 글에서 항목을 찾아냅니다. 못 찾으면 제목 하나짜리로 두고 선생님이 채웁니다 */
const KEYS = [['tp', /제공받는\s*(자|곳|기관).{0,6}(이용\s*)?목적/], ['tk', /제공받는\s*(자|곳|기관).{0,6}기간/], ['to', /제공받는\s*(자|곳|기관)/], ['p', /목적/], ['k', /(보유|보관|이용).{0,8}기간|기간/], ['c', /(수집|제공|이용).{0,10}항목|^항목$/]];
const keyOf = s => { s = (s || '').replace(/\s+/g, ' ').trim(); if (!s || s.length > 28) return ''; const m = KEYS.find(x => x[1].test(s)); return m ? m[0] : ''; };
function guess(lines) {
  const title = ((lines.find(l => /동의서|신청서/.test(l.s) && l.s.length < 60) || lines.find(l => l.s.length < 60) || lines[0] || { s: '' }).s).replace(/\s*│.*$/, '').trim(), items = []; let head = null, cur = null, cap = '';
  const clean = s => (s || '').replace(/□.*$/, '').replace(/^(\d{1,2}[.)]|[가-하][.)]|[\s·•\-○◦▪])+/, '').trim();
  const nm = s => clean(s).replace(/[<>\[\]【】〈〉]/g, '').replace(/\s*(에 대한|에 관한)?\s*(동의서?|안내|내역|여부)\s*$/, '').replace(/\s*(안내\s*)?(및|와|과)\s*$/, '').trim().slice(0, 40);
  const push = o => { if (o && (o.p || o.c)) { o.t = o.t || o.p || '개인정보 수집·이용'; o.s = o.t.replace(/개인정보|수집|이용|제공|및|·|제3자/g, ' ').trim().split(/\s+/).slice(0, 2).join(' ').slice(0, 8) || '동의'; if (/민감/.test(o.t)) o.z = 1; if (/선택/.test(o.t)) o.o = 1; items.push(o); } };
  lines.forEach(l => {
    if (l.cells && l.cells.length > 1) {
      const ks = l.cells.map(keyOf); if (ks.filter(Boolean).length > 1) { push(cur); cur = null; head = ks; return; }
      if (head && l.cells.length === head.length) { const o = {}; head.forEach((k, i) => { if (k) o[k] = clean(l.cells[i]); }); const fr = head.findIndex(k => !k); o.t = nm(fr >= 0 ? l.cells[fr] : '') || nm(cap); push(o); return; }
      head = null; const k = ks[0]; if (k) { if (cur && cur[k]) { push(cur); cur = null; } cur = cur || { t: nm(cap) }; cur[k] = clean(l.cells.slice(1).join(' ')); return; }
    }
    head = null; const m = /^(.{2,28}?)\s*[:：]\s*(.+)$/.exec(l.s), k = m && keyOf(clean(m[1]));
    if (k) { if (cur && cur[k]) { push(cur); cur = null; } cur = cur || { t: nm(cap) }; cur[k] = clean(m[2]); return; }
    if (/동의|수집|제공/.test(l.s) && l.s.length < 50 && !/□|합니다|습니까|하십니까/.test(l.s) && l.s !== title) { push(cur); cur = null; cap = l.s; }
  });
  push(cur);
  const all = lines.map(l => l.s).join(' '), j = /동의/.test(all) ? 0 : /참가/.test(title) ? 1 : /신청/.test(title) ? 2 : 3;
  return { ti: title, items: items.length ? items.slice(0, 12) : [{ t: j === 3 ? '안내 사항 확인' : nm(title) || '동의', s: ANS[j][0], j, k: '' }] };
}
/* 인쇄 전에 빠진 것 찾기: [항목 번호 또는 -1, 문장, 꼭 고칠 것인지] */
function lint(D) {
  const L = []; if (!D.ti.trim()) L.push([-1, '동의서 제목을 적어 주세요.', 1]); if (!D.sc.trim()) L.push([-1, '학교 이름을 적어 주세요.', 1]);
  if (!D.due) L.push([-1, '언제까지 받을지 정해 주세요.', 1]); if (!D.items.length) L.push([-1, '받을 항목이 하나는 있어야 합니다.', 1]);
  D.items.forEach((x, i) => {
    const hard = D.mode === 'form' ? 1 : 0; if (!x.t) L.push([i, '항목 이름이 비었습니다.', 1]);
    if (x.j === 3) { if (!x.c && hard && !(D.b || []).length) L.push([i, `「${x.t}」에 확인할 내용을 적어 주세요.`, 1]); return; }
    [['p', '목적을'], ['c', '받는 내용을'], ['k', '보유 기간을']].forEach(([k, n]) => { if (!x[k] && hard) L.push([i, `「${x.t || i + 1 + '번'}」에 ${n} 적어 주세요.`, 1]); });
    if (x.to && (!x.tp || !x.tk)) L.push([i, `「${x.t}」에 제공받는 곳의 이용 목적과 보유 기간을 적어 주세요.`, hard]);
    if (/주민\s*등록|주민\s*번호/.test([x.t, x.c, ...(x.f || [])].join(' '))) L.push([i, '주민등록번호는 동의를 받아도 모을 수 없습니다. 생년월일로 바꿔 주세요.', 1]);
  });
  if (SENS.test(D.ti)) L.unshift([-1, '민감정보와 기초조사는 여기서 받지 않습니다. 이 동의서는 종이로 따로 받아 주세요.', 1]);
  else D.items.forEach((x, i) => { if (sensItem(x)) L.unshift([i, `「${x.t}」 항목은 건강이나 가정 형편 같은 민감정보라 여기서 받지 않습니다. 「지우기」로 빼고 종이로 따로 받아 주세요.`, 1]); });
  if (!L.some(x => /민감정보/.test(x[1])) && sensDoc(D)) L.push([-1, '본문에 건강이나 가정 형편 이야기가 있습니다. 그 내용을 적어 받는 칸은 종이로 따로 받아 주세요. 여기서는 동의 여부와 서명만 저장됩니다.', 0]);
  return L;
}
