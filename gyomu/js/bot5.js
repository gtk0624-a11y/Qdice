/* 꿈송이 비서 확장(v243): 시간표 읽기·고치기, 회의록 덧붙이기, 제안 자동 적용(삭제 제외), 사진·PDF가 붙으면 더 똑똑한 모델 자동 사용, 업무 도우미 지침 보강.
   적용된 내용은 save()를 거치므로 비밀번호 연동으로 컴·폰·태블릿에 같이 반영됩니다. 삭제·도구 창 열기는 자동 적용하지 않고 [적용]을 눌러야 합니다. */
const B5_DOW = ['', '월', '화', '수', '목', '금'];
B2_READ.push({ name: 'get_timetable', description: '내 주간 시간표(요일×교시) 전체를 읽는다. 시간표를 고치거나 "내일 몇 교시 수업이야" 같은 질문 전에 먼저 부른다.', input_schema: { type: 'object', properties: {} } });
B2_LBL.get_timetable = '시간표';
B2_WRITE.push(
  { name: 'set_timetable', description: '주간 시간표 한 칸을 채우거나 지운다(text를 빈 문자열로 주면 지움). day: 1=월~5=금, period: 교시 번호. 사진·문서의 시간표를 옮길 때는 칸마다 한 번씩 부른다.', input_schema: { type: 'object', properties: { day: { type: 'integer', minimum: 1, maximum: 5 }, period: { type: 'integer', minimum: 1, maximum: 9 }, text: { type: 'string', description: '예: 2-1 도덕' } }, required: ['day', 'period', 'text'] } },
  { name: 'append_note', description: '이미 있는 회의·연수 노트(제목 일부로 찾음)의 본문 끝에 내용을 덧붙이거나 결정 사항을 추가한다.', input_schema: { type: 'object', properties: { title_contains: { type: 'string' }, body_append: { type: 'string' }, decisions_append: { type: 'string' } }, required: ['title_contains'] } }
);
const _b5Run = b2Run;
b2Run = function (name, i) {
  if (name === 'get_timetable') { const o = {}; Object.keys(S.timetable || {}).forEach(k => { const [d, p] = k.split('-'); if (S.timetable[k]) (o[B5_DOW[+d] || d] = o[B5_DOW[+d] || d] || {})[p + '교시'] = S.timetable[k]; }); return o; }
  return _b5Run(name, i);
};
const _b5Plan = agPlan, _b5Do = agDo;
agPlan = function (a) {
  const i = a.input || {};
  if (a.name === 'set_timetable') { if (!(i.day >= 1 && i.day <= 5 && i.period >= 1)) return { ok: false, txt: '시간표: 요일·교시가 올바르지 않습니다' }; return { ok: true, txt: `시간표 ${B5_DOW[i.day]}요일 ${i.period}교시 → ${i.text ? i.text : '(비움)'}` }; }
  if (a.name === 'append_note') { const m = (S.notes || []).filter(n => !n.lock && agN(n.title).includes(agN(i.title_contains))); if (m.length !== 1) return { ok: false, txt: `노트 덧붙이기: 「${i.title_contains}」에 맞는 노트를 ${m.length ? '하나로 정할 수 없습니다' : '찾지 못했습니다'}` }; a._n = m[0]; return { ok: true, txt: `노트 「${m[0].title}」에 내용 덧붙이기` }; }
  return _b5Plan(a);
};
agDo = function (a) {
  const i = a.input || {};
  if (a.name === 'set_timetable') { S.timetable[i.day + '-' + i.period] = (i.text || '').trim(); return; }
  if (a.name === 'append_note') { const n = a._n; if (i.body_append) n.body = (n.body ? n.body + '\n' : '') + i.body_append; if (i.decisions_append) n.decisions = (n.decisions ? n.decisions + '\n' : '') + i.decisions_append; return; }
  return _b5Do(a);
};

/* 지침 보강 + 사진·PDF가 붙으면 Haiku 대신 Sonnet(손글씨·표 판독이 훨씬 정확) */
const B5_EXTRA = `
- 당신은 선생님의 유능한 업무 비서입니다. "할 수 없다"고 먼저 말하지 말고 가진 도구로 끝까지 해냅니다. 요청이 크면 필요한 도구를 한꺼번에 여러 개 불러 한 번에 처리하세요.
- 회의록 정리: 회의 내용(글·사진·PDF)을 받으면 일시·장소·참석·안건·논의·결정·후속조치(담당·기한)로 정리해 add_note로 제안하고, 후속조치의 기한은 add_cal_item(todo)으로 함께 제안하세요.
- 일정 정리: 공문·사진·붙여넣은 글의 일정·기한·준비물을 빠짐없이 add_cal_item으로 한꺼번에 제안하세요.
- 예산 정리: 계획서·품의서·영수증에서 사업·항목·금액을 읽어 add_budget_project/add_budget_line/add_spend로 제안하고, 기존 예산(get_budget)과 겹치면 중복하지 말고 edit_budget_line으로 고치세요.
- 시간표 정리: 시간표 사진·글은 get_timetable로 현재 상태를 본 뒤 달라진 칸만 set_timetable로 제안하세요.
- 업무 정리: 업무분장·메신저 글에서 내 업무를 add_wk_card/update_wk_card로, 오늘 한 일은 add_worklog로 제안하세요.
- 사용자가 "올린 사진·서류·파일"이라고 하면 먼저 list_library로 가장 최근에 올린 자료를 찾아 read_library로 본문을 읽고 처리하세요. 본문이 비어 있으면 읽지 못한 이유(원본이 이 기기에 없음 등)를 사실대로 말하고 사진을 꿈송이 창의 📷로 다시 올려 달라고 안내하세요.
- 처리를 마치면 무엇을 몇 건 제안했는지 한두 줄로 요약하고, 확인이 필요한 부분만 짧게 물으세요.`;
{
  const _c = b2Call;
  b2Call = function (body) {
    if (body && body.system && body.system.indexOf(B2_SYS) === 0 && body.system.indexOf('유능한 업무 비서') < 0) body.system += B5_EXTRA;
    const m0 = body && body.messages && body.messages[0], hasFile = m0 && Array.isArray(m0.content) && m0.content.some(c => c.type === 'image' || c.type === 'document');
    if (hasFile && /haiku/.test(body.model || '')) body.model = 'claude-sonnet-5-5';
    if (hasFile && body.max_tokens < 6000) body.max_tokens = 6000;
    return _c.call(this, body);
  };
}


/* 자료실에 올려 둔 사진·PDF는 글자가 비어 있어 비서가 못 읽었습니다 → 비서를 부를 때 글자가 없는 사진·PDF를 Claude 눈으로 읽어 본문(text)으로 저장(검색·읽기·연동에 모두 쓰임). 원본이 이 기기에 없으면 건너뜁니다 */
async function b5Ocr(max) {
  if (!agKey() || typeof LIB === 'undefined') return 0; let n = 0;
  const todo = LIB.filter(d => !(d.text || '').trim() && d.ocr !== 1 && (d.ocrTry || 0) < 2 && /\.(png|jpe?g|webp|gif|pdf)$/i.test(d.name)).slice(-(max || 3));
  for (const d of todo) {
    try {
      const f = await idb.get('file:' + d.id); if (!f) { d.ocrNote = '이 기기에 원본 없음'; d.ocrTry = 9; continue; }
      let content;
      if (/\.pdf$/i.test(d.name)) { if (f.size > 8e6) { d.ocrTry = 9; continue; } const b = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); }); content = [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: b } }]; }
      else content = [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await scImg(f) } }];
      content.push({ type: 'text', text: '이 문서·사진의 글자를 빠짐없이 그대로 옮겨 적으세요. 표는 줄·칸을 살려 쓰고, 흐려서 못 읽은 글자는 [판독불가]로 표시하세요. 설명·인사 없이 본문만 쓰세요.' });
      const j = await b2Call({ model: 'claude-sonnet-5-5', max_tokens: 6000, system: '문서 글자 옮겨 적기 도우미입니다. 보이는 글자만 정확히 옮기고 지어내지 마세요.', messages: [{ role: 'user', content }] });
      const t = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
      if (t) { d.text = t; d.ocr = 1; n++; } else d.ocrTry = (d.ocrTry || 0) + 1;
    } catch (e) { d.ocrTry = (d.ocrTry || 0) + 1; }
  }
  if (n && typeof saveLib === 'function') saveLib(); return n;
}

/* 제안 자동 적용(기본 켜짐): 추가·수정은 바로 반영하고, 삭제·도구 창 열기는 [적용]을 기다립니다 */
const B5_AUTO = () => localStorage.getItem('tf.botAuto') !== '0', B5_HOLD = ['delete_cal_item', 'open_tool', 'set_layout', 'set_menu', 'edit_kind'];
{
  const _l = b2Loop;
  b2Loop = async function () {
    try { if (LIB.some(d => !(d.text || '').trim() && d.ocr !== 1 && (d.ocrTry || 0) < 2 && /\.(png|jpe?g|webp|gif|pdf)$/i.test(d.name))) { toast('📖 자료실 사진·PDF의 글자를 읽는 중입니다…'); const k = await b5Ocr(3); if (k) toast('자료실 ' + k + '건의 글자를 읽었습니다.'); } } catch (e) { }
    const ok = await _l.apply(this, arguments);
    if (ok && B5_AUTO()) { const m = CH[CH.length - 1]; if (m && m.act && !m.applied && !m.act.some(a => B5_HOLD.includes(a.name))) { const good = m.act.filter(a => a.plan && a.plan.ok); if (good.length) { try { snapPush && snapPush('꿈송이 자동 적용 직전', JSON.stringify(snapPick())); } catch (e) { } good.forEach(agDo); m.applied = true; m.auto = true; commit(); } } }
    return ok;
  };
  const _k = chatKeyBar;
  chatKeyBar = function () { const h = _k.apply(this, arguments); return agKey() && !window.__keyEdit ? h + `<div class="ckb on"><span>⚡ 제안 자동 적용 (삭제는 항상 확인)</span><button type="button" class="btn sm ${B5_AUTO() ? 'pri' : ''}" data-b5auto>${B5_AUTO() ? '켜짐' : '꺼짐'}</button></div>` : h; };
  document.addEventListener('click', e => { if (!e.target.closest('[data-b5auto]')) return; localStorage.setItem('tf.botAuto', B5_AUTO() ? '0' : '1'); renderChat(); toast(B5_AUTO() ? '제안을 바로 반영합니다. (삭제 제외)' : '제안마다 [적용]을 눌러야 반영됩니다.'); });
}
