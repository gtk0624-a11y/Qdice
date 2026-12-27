/* 동아리줍줍: 담당교사 화면 */
let V = { tab: 'clubs' };
function go(v, rep) { flush(); V = v; history[rep ? 'replaceState' : 'pushState']({ v }, ''); paint(); scrollTo(0, 0); }
const mine = () => LS.get('mine.' + CODE) || [], isM = id => mine().includes(id);
const club = () => T.clubs[V.cid], cur = () => sesOf(V.cid).find(x => x.id === V.sid);
const stag = x => { const [t, k] = { done: ['확인 완료', 'd'], sent: ['확인할 차례', 'r'], ret: ['돌려보냄', 'z'] }[stOf(x)] || ['회장이 쓰는 중', 'n']; return `<span class="tag ${k}">${t}</span>`; };
const clubL = () => Object.values(T.clubs).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
const tag = (t, k = '') => `<span class="tag ${k}">${t}</span>`;

function teacherView() {
  const ad = T.role === 'admin', tabs = [['clubs', '동아리'], ['sg', '생기부 입력 대상'], ...(ad ? [['all', '전체 현황'], ['apply', '개설 신청']] : []), ['rule', '기록 기준'], ...(ad ? [['set', '설정']] : []), ['help', '쓰는 법']];
  $('#app').innerHTML = `<header class="top"><button class="fd" data-a="tab" data-t="clubs">동아리줍줍</button><span>${E(T.meta.name)} · ${ad ? '업무 담당' : '담당교사'}</span><button class="q" data-a="logout">나가기</button></header><nav class="tabs" aria-label="메뉴">${tabs.map(([k, n]) => `<button data-a="tab" data-t="${k}" aria-pressed="${V.tab === k}">${n}</button>`).join('')}</nav><main class="w">${CODE === 'DEMO' ? '<p class="say">연습판입니다. 이 기기에만 저장되고 날이 바뀌면 처음으로 돌아갑니다.</p>' : ''}${(V.sid && cur() ? vSes : V.cid && club() ? vClub : { sg: vSg, all: vAll, apply: vApply, rule: vRule, set: vSet, help: vHelp }[V.tab] || vClubs)()}</main>`;
}
ACT.tab = async b => { await flush(); const t = b.dataset.t; if (t === 'all' || t === 'sg') await loadAll(); if (t === 'clubs') { await loadBase(); await Promise.all(mine().filter(id => T.clubs[id]).map(loadSes)); } if (t === 'apply') await loadApply(); go({ tab: t }); };
ACT.logout = async () => { await flush(); LS.del('key.' + CODE); sessionStorage.removeItem('dj.' + CODE); location.hash = ''; location.reload(); };

/* ---------- 동아리 목록 ---------- */
function vClubs() {
  const L = clubL(), my = L.filter(c => isM(c.id)), ot = L.filter(c => !isM(c.id));
  const card = c => { const at = `<button class="b s" data-a="clubAtt" data-id="${c.id}">출석부</button>`; const w = T.ses[c.id] ? sesOf(c.id).filter(x => stOf(x) === 'sent').length : -1; return `<div class="cw"><button class="card" data-a="club" data-id="${c.id}"><b>${E(c.name)}</b><br><span class="mut">${E(c.tea || '담당교사 미정')} · ${c.mem.filter(m => !m.to).length}명${leadN(c) ? ` · 회장 ${E(leadN(c))}` : ''}</span>${w < 0 ? '' : `<br>${w ? tag(`확인할 일지 ${w}개`, 'r') : tag('확인할 일지 없음')}`}</button>${at}</div>`; };
  return `<div class="row sp" style="margin-bottom:14px"><h2>내 동아리</h2><button class="b" data-a="clubNew">동아리 만들기</button></div>${dropBox('동아리 명단 파일을 여기에 끌어다 놓으세요', '눌러서 고를 수도 있습니다. 엑셀, 한글, 워드, PDF. 동아리 이름 칸이 있으면 여러 동아리를 한 번에 만듭니다.')}${my.length ? `<div class="cards">${my.map(card).join('')}</div>` : `<p class="box">${ot.length ? '아래에서 맡은 동아리를 누르면 「내 동아리」로 담을 수 있습니다.' : '아직 동아리가 없습니다. 「동아리 만들기」를 누르거나, 업무 담당 선생님이 「개설 신청」 링크로 신청을 받아 승인하면 생깁니다.'}</p>`}${ot.length ? `<h3 style="margin:26px 0 10px">학교 전체 자율동아리</h3><div class="cards">${ot.map(card).join('')}</div>` : ''}`;
}
ACT.club = async b => { const id = b.dataset.id; await loadSes(id); go({ tab: 'clubs', cid: id, sub: 'log' }); };
ACT.clubAtt = async b => { const id = b.dataset.id; await loadSes(id); go({ tab: 'clubs', cid: id, sub: 'att' }); };
const clubF = c => `<label class="f">동아리 이름<input name="name" required maxlength="20" value="${E(c.name)}"></label><div class="g2"><label class="f">담당교사<input name="tea" maxlength="20" value="${E(c.tea)}"></label><label class="f">라스(RAS) 영역<select name="ras"><option value="">표시 안 함</option>${Object.entries(RAS).map(([k, n]) => `<option value="${k}" ${c.ras === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><div class="g2"><label class="f">모이는 때<input name="when" maxlength="40" placeholder="목요일 방과 후" value="${E(c.when)}"></label><label class="f">모이는 곳<input name="place" maxlength="30" value="${E(c.place)}"></label></div><div class="g2"><label class="f">학교장 승인일<input type="date" name="ok" value="${c.ok || ''}"></label><label class="f">구성한 때<select name="mid"><option value="">학기 초</option><option value="1" ${c.mid ? 'selected' : ''}>학기 중 (생기부 입력 안 됨)</option></select></label></div>`;
const readClub = o => ({ name: o.name.trim(), tea: o.tea.trim(), ras: o.ras, when: o.when.trim(), place: o.place.trim(), ok: o.ok, mid: o.mid ? 1 : 0 });
ACT.clubNew = async () => clubNew();
async function clubNew(txt = '', name = '') {
  const o = await ask(`<h2>동아리 만들기</h2>${clubF({ name })}${dropBox('부원 명단 파일을 여기에 끌어다 놓으세요')}<label class="f">부원 명단 (맨 윗줄이 회장)<textarea name="txt" rows="6" placeholder="30105 강민재&#10;3 1 12 신유나">${E(txt)}</textarea></label><p class="mut">엑셀에서 학번과 이름을 복사해 그대로 붙여넣으세요.</p>`, '만들기'); if (!o) return;
  const r = readRoster(o.txt), c = await saveClub({ ...readClub(o), mem: r.ok.map((x, i) => ({ ...newMem(x), ...(i ? {} : { role: '회장' }) })) });
  LS.set('mine.' + CODE, [...mine(), c.id]); go({ tab: 'clubs', cid: c.id, sub: 'mem' }); toast(r.bad.length ? `${r.ok.length}명을 넣었습니다. 읽지 못한 줄 ${r.bad.length}개: ${r.bad[0]}` : `만들었습니다. 부원 ${r.ok.length}명`);
}

/* ---------- 동아리 한 곳 ---------- */
function vClub() {
  const c = club(), subs = [['log', '활동일지'], ['att', '출석부'], ['mem', '부원·회장 링크'], ['jud', '출결·생기부'], ['plan', '계획·소개'], ['out', '출력']];
  return `<div class="row sp"><div class="row"><h2>${E(c.name)}</h2><span class="mut">${E(c.tea)}</span></div><div class="row"><button class="b s" data-a="star">${isM(c.id) ? '내 동아리에서 빼기' : '내 동아리로 담기'}</button><button class="b s" data-a="clubEdit">정보 고치기</button></div></div><div class="row" style="margin:14px 0">${subs.map(([k, n]) => `<button class="b s ${V.sub === k ? 'p' : ''}" data-a="sub" data-s="${k}" aria-pressed="${V.sub === k}">${n}</button>`).join('')}</div>${{ log: cLog, att: attBox, mem: cMem, jud: cJud, plan: cPlan, out: cOut }[V.sub](c)}`;
}
ACT.sub = async b => { if (b.dataset.s === 'jud') await loadAll(); go({ ...V, sub: b.dataset.s }, true); };
ACT.star = async () => { const id = V.cid; LS.set('mine.' + CODE, isM(id) ? mine().filter(x => x !== id) : [...mine(), id]); paint(); };
ACT.clubEdit = async () => {
  const c = club(), o = await ask(`<h2>동아리 정보</h2>${clubF(c)}${T.role === 'admin' ? '<label class="row" style="margin-top:16px"><input type="checkbox" name="del"> 이 동아리와 모든 기록 지우기</label>' : ''}`, '저장'); if (!o) return;
  if (o.del) { if (!await ask(`<h3>「${E(c.name)}」를 정말 지울까요?</h3><p>명단, 일지, 사진이 모두 없어지고 되돌릴 수 없습니다.</p>`, '지우기')) return; await patch('', { ['clubs/' + c.id]: null, ['ses/' + c.id]: null }); await req('DELETE', c.id, undefined, true); delete T.clubs[c.id]; go({ tab: 'clubs' }); return; }
  Object.assign(c, readClub(o)); await saveClub(c, 'i'); paint(); toast('저장했습니다.');
};
function cLog(c) {
  const L = sesOf(c.id).reverse(), D = done(c), g = cfg();
  return `<div class="box"><div class="big3"><span><b>${D.length}회</b>확인한 활동</span><span><b>${hr1(D.reduce((a, x) => a + x.h, 0))}시간</b>활동 시간</span><span><b>${D.length ? avg(c, D) + '%' : '없음'}</b>평균 출석률</span></div>${g.due ? `<p class="mut" style="margin:12px 0 0">출석부·활동일지 제출 ${dL(g.due)}, ${dday(g.due)}</p>` : ''}</div><div class="box"><div class="row sp"><h3>활동한 날</h3><button class="b s" data-a="sesNew">선생님이 직접 추가</button></div>${L.map(x => `<button class="ls" data-a="ses" data-id="${x.id}"><b>${dL(x.d).slice(6)}</b><span>${E(x.p)} <span class="mut">${E((x.s.r?.body || '').slice(0, 40))}</span></span>${stag(x)}</button>`).join('') || '<p class="mut">회장이 폰에서 「오늘 활동 시작」을 누르면 여기에 나타납니다. 회장 링크는 「부원·회장 링크」에 있습니다.</p>'}</div>`;
}
ACT.sesNew = async () => { const c = club(), o = await ask(`<h2>활동 추가</h2>${timeF(c.place)}`, '추가'); if (!o) return; const i = readTime(o), id = rid(8); await patch(`ses/${c.id}/${id}`, { i: await enc(c.key, i) }); await loadSes(c.id); go({ ...V, sid: id }); };
ACT.ses = async b => { go({ ...V, sid: b.dataset.id }); loadPics().catch(() => toast('사진을 불러오지 못했습니다.')); };

/* ---------- 하루치 일지 ---------- */
let dirty = null, tmr = 0;
const rRec = () => { const s = T.ses[V.cid][V.sid]; return s.r = s.r || { at: {}, body: '', feel: '', next: '' }; };
/* 회장이 그사이 새로 보냈으면 회장 글 위에 선생님이 고친 칸만 얹는다 */
async function saveR(cid, sid, extra = {}) {
  const s = T.ses[cid][sid], key = T.clubs[cid].key, now = await get(`ses/${cid}/${sid}`), J = JSON.stringify; if (!now) throw new Error('지워진 활동입니다. 목록으로 돌아가 주세요.');
  if ((now.r || '') !== s.rr) {
    const e = { at: {}, body: '', feel: '', next: '' }, was = { ...e, ...await decOr(key, s.rr, {}) }, srv = { ...e, ...await decOr(key, now.r, {}) }; for (const k in s.r) if (J(s.r[k]) !== J(was[k]) && !(extra.st && ['by', 'on'].includes(k))) srv[k] = s.r[k];
    s.r = srv; s.rr = now.r || ''; s.st = now.st || ''; if (extra.st) { dirty = [cid, sid]; later = false; paint(); throw new Error('회장이 방금 새로 보냈습니다. 바뀐 내용을 읽고 다시 눌러 주세요.'); }
  }
  const b = { ...extra, r: await enc(key, s.r) }; await patch(`ses/${cid}/${sid}`, b); s.rr = b.r; if ('st' in extra) s.st = extra.st || '';
}
function keep() { dirty = [V.cid, V.sid]; clearTimeout(tmr); tmr = setTimeout(flush, 700); }
async function flush() { if (!dirty) return; const d = dirty; dirty = null; clearTimeout(tmr); try { await saveR(...d); } catch (e) { dirty = dirty || d; toast(e.message); } }
addEventListener('pagehide', () => flush()); document.addEventListener('visibilitychange', () => document.hidden && flush());
async function loadPics() { const x = cur(), c = club(); if (x) { await pics(c.id, c.key, x); if (V.sid === x.id) repaint(); } }
function vSes() {
  const c = club(), x = cur(), r = x.s.r || {}, M = memOn(c, x), N = [0, 1, 2, 3].map(k => M.filter(m => atOf(x, m.id) === k).length), dn = stOf(x) === 'done', ro = dn ? 'readonly' : '', tw = sesOf(c.id).filter(y => y.d === x.d).length > 1;
  return `<button class="b s" data-a="back">← ${E(c.name)}</button><div class="row sp" style="margin:12px 0"><div><h2>${dL(x.d)}</h2><span class="mut">${E(x.p)} (${hN(x.h)}) · ${E(x.place || c.place)}</span> ${dn ? '' : '<button class="b s" data-a="sesTime">고치기</button>'}</div>${stag(x)}</div>${tw ? '<p class="ret">같은 날 기록이 두 개 이상 있습니다. 겹친 기록이면 하나를 지워 주세요.</p>' : ''}${stOf(x) === 'ret' ? `<p class="ret">회장에게 돌려보낸 말: ${E(x.s.ret)}</p>` : ''}<div class="g2"><div>
<div class="box"><h3>출석 ${N[0]} · 결석 ${N[1]} · 지각 ${N[2]} · 공결 ${N[3]}</h3><p class="mut">다르면 이름을 눌러 고치세요. 출석, 결석, 지각, 공결 순으로 바뀝니다.</p><div class="mem">${M.map(m => `<button id="m${m.id}" class="a${atOf(x, m.id)}" data-a="att" data-id="${m.id}" ${dn ? 'disabled' : ''}><span>${E(m.name)}</span><b>${AT[atOf(x, m.id)]}</b></button>`).join('') || '<p class="mut">이날 부원이 없습니다. 「부원·회장 링크」에서 명단을 넣으세요.</p>'}</div></div><div class="box"><h3>활동 사진</h3>${picBox(x.id, !dn)}</div>
</div><div><div class="box">${stOf(x) ? '' : '<p class="say">회장이 아직 보내지 않았습니다. 선생님이 바로 써도 됩니다.</p>'}<label class="f" style="margin:0">활동 내용<textarea id="body" data-i="rf" rows="7" ${ro}>${E(r.body)}</textarea></label><label class="f">소감<textarea id="feel" data-i="rf" rows="3" ${ro}>${E(r.feel)}</textarea></label><label class="f">다음 활동<input id="next" data-i="rf" value="${E(r.next)}" ${ro}></label></div>
<div class="box">${dn ? `<p>${E(r.by)} 선생님이 ${r.on ? dL(r.on) : ''} 확인했습니다.${r.im ? ' 임장 지도함.' : ''}</p><div class="row"><button class="b p" data-a="onePV">일지 보기 · 인쇄</button><button class="b" data-a="undo">확인 취소하고 고치기</button></div>` : `<label class="row" style="margin-bottom:12px"><input type="checkbox" id="im" data-c="im" ${r.im ? 'checked' : ''}><b>이날 임장 지도했음</b></label><button class="b r big w100" data-a="done">확인하고 일지 완성</button><div class="row" style="margin-top:10px"><button class="b s" data-a="onePV">미리보기</button>${stOf(x) ? '<button class="b s" data-a="giveBack">회장에게 돌려보내기</button>' : ''}<button class="b s bad" data-a="sesDel">이 활동 지우기</button></div>`}</div></div></div>`;
}
ACT.back = async () => { await flush(); go({ tab: 'clubs', cid: V.cid, sub: V.sub === 'att' ? 'att' : 'log' }); };
ACT.att = async b => { const x = cur(), id = b.dataset.id, n = (atOf(x, id) + 1) % 4, r = rRec(); r.at = { ...r.at, [id]: n }; keep(); paint(); $('#m' + id)?.focus({ preventScroll: true }); };
INP.rf = async el => { rRec()[el.id] = el.value; keep(); }; INP.im = async el => { rRec().im = +el.checked; keep(); };
ACT.sesTime = async () => { const c = club(), x = cur(), o = await ask(`<h2>날짜와 시간</h2>${timeF(c.place, x)}`, '저장'); if (!o) return; const i = readTime(o); await patch(`ses/${c.id}/${x.id}`, { i: await enc(c.key, i) }); T.ses[c.id][x.id].i = i; paint(); };
ACT.done = async () => { const c = club(), x = cur(), r = rRec(); if (!(r.body || '').trim() && !await ask('<h3>활동 내용이 비어 있습니다</h3><p>그래도 완성할까요?</p>', '완성하기')) return; Object.assign(r, { at: Object.fromEntries(memOn(c, x).map(m => [m.id, atOf(x, m.id)])), by: c.tea || '담당교사', on: today() }); dirty = null; clearTimeout(tmr); await saveR(c.id, x.id, { st: 'done', ret: null }); T.ses[c.id][x.id].ret = ''; paint(); toast('일지를 완성했습니다.'); };
ACT.undo = async () => { await saveR(V.cid, V.sid, { st: 'sent' }); paint(); };
ACT.giveBack = async () => { const c = club(), o = await ask('<h3>회장에게 돌려보내기</h3><label class="f">고칠 점<textarea name="v" rows="3" required maxlength="200" placeholder="예: 토론에서 나온 의견을 한 줄 더 써 주세요."></textarea></label>', '돌려보내기'); if (!o) return; dirty = null; clearTimeout(tmr); rRec(); await saveR(c.id, V.sid, { st: 'ret', ret: await enc(c.key, o.v.trim()) }); T.ses[c.id][V.sid].ret = o.v.trim(); paint(); toast('돌려보냈습니다. 회장 화면에 바로 보입니다.'); };
ACT.sesDel = async () => { if (!await ask('<h3>이 활동을 지울까요?</h3><p>출석과 내용, 사진이 함께 없어집니다.</p>', '지우기')) return; const { cid, sid } = V; dirty = null; clearTimeout(tmr); await req('DELETE', `ses/${cid}/${sid}`); await req('DELETE', `${cid}/${sid}`, undefined, true); delete T.ses[cid][sid]; go({ tab: 'clubs', cid, sub: 'log' }); };
ACT.onePV = async () => { await flush(); const c = club(), x = cur(); openPV(docLog(c, x, (await pics(c.id, c.key, x)).map(p => p.u)), `${c.name} 활동일지 ${x.d}`); };
/* 회장이 보내면 저절로 보인다 */
let pol = false;
async function poll() {
  if (pol || document.hidden || !T.K || !V.cid || !club() || !$('#pv').hidden) return; const { cid, sid } = V; if (!sid && !['log', 'att'].includes(V.sub)) return; pol = true;
  try {
    const raw = await get('ses/' + cid) || {}; let ch = false; if (V.cid !== cid || V.sid !== sid) return;
    for (const id in raw) { const o = T.ses[cid][id], s = raw[id]; if (dirty && dirty[1] === id) continue; if (o && o.rr === (s.r || '') && o.st === (s.st || '') && o.p === (s.p || 0)) continue; const n = await openSes(T.clubs[cid], s); if (dirty && dirty[1] === id || busy) continue; if (n.p !== o?.p && id === sid) { T.ses[cid][id] = n; await loadPics(); } T.ses[cid][id] = n; ch = true; }
    for (const id in T.ses[cid]) if (!raw[id]) { delete T.ses[cid][id]; ch = true; }
    if (ch && V.cid === cid) repaint();
  } catch (e) { } finally { pol = false; }
}
setInterval(poll, 5000);

/* ---------- 부원, 회장 링크 ---------- */
function cMem(c) {
  const M = sortM([...c.mem]), now = M.filter(m => !m.to), out = M.filter(m => m.to);
  const tr = m => `<tr><td class="nw">${m.no}</td><td><b>${E(m.name)}</b>${m.from ? ` <span class="mut">${dS(m.from)}부터</span>` : ''}${m.to ? ` <span class="mut">${dS(m.to)}에 나감</span>` : ''}</td><td>${m.role ? tag(E(m.role), 'd') : ''}</td><td style="text-align:right"><button class="b s" data-a="memEdit" data-id="${m.id}">고치기</button></td></tr>`;
  return `<div class="g2"><div class="box"><div class="row sp"><h3>부원 ${now.length}명</h3><button class="b p s" data-a="memAdd">명단 붙여넣기</button></div>${dropBox('명단 파일을 여기에 끌어다 놓으세요')}<table class="t">${now.map(tr).join('')}</table>${out.length ? `<details style="margin-top:12px"><summary>나간 학생 ${out.length}명 (기록은 남아 있습니다)</summary><table class="t">${out.map(tr).join('')}</table></details>` : ''}</div><div class="box" style="text-align:center"><h3>회장 폰으로 여는 링크</h3><p class="mut">회장 ${E(leadN(c)) || '미정'} 학생에게만 보여 주세요. 로그인 없이 바로 열립니다.</p><div class="qr">${qrSVG(clubURL(c))}</div><div class="row" style="justify-content:center"><button class="b p" data-a="qrCopy">링크 복사</button><button class="b" data-a="reLink">링크 새로 만들기</button></div><p class="mut" style="margin-top:10px">회장이 바뀌거나 링크가 퍼졌으면 새로 만드세요. 옛 링크는 열리지 않고 기록은 그대로 남습니다.</p></div></div>`;
}
ACT.qrCopy = async () => copy(`[${club().name}] 회장 전용 활동 기록 링크입니다. 다른 사람에게 보내지 마세요.\n${clubURL(club())}`);
ACT.reLink = async () => { if (!await ask('<h3>회장 링크를 새로 만들까요?</h3><p>지금 링크는 바로 막힙니다. 회장에게 새 링크를 다시 보내야 합니다.</p>', '새로 만들기')) return; await flush(); toast('바꾸는 중입니다.'); await rekey(V.cid); paint(); toast('새 링크를 만들었습니다.'); };
ACT.memAdd = async () => memAdd();
async function memAdd(txt = '') {
  const c = club(), ran = sesOf(c.id).some(x => x.d < today()), o = await ask(`<h2>명단 넣기</h2>${dropBox('명단 파일을 여기에 끌어다 놓으세요')}<textarea name="txt" rows="9" required aria-label="명단" placeholder="30105 강민재&#10;3 1 12 신유나&#10;3학년 2반 3번 조은호">${E(txt)}</textarea><p class="mut">이미 있는 학번은 이름만 새로 바뀌고 기록은 그대로입니다.</p><label class="row"><input type="checkbox" name="rep"> 이 명단에 없는 학생은 나간 것으로 처리</label>${ran ? '<label class="row" style="margin-top:8px"><input type="checkbox" name="fr" checked> 새 학생은 오늘부터 부원 (지난 출석부에 넣지 않음)</label>' : ''}`, '넣기'); if (!o) return;
  const r = readRoster(o.txt); if (!r.ok.length) throw new Error('읽을 수 있는 학생이 없습니다. 「30105 강민재」처럼 학번과 이름을 넣어 주세요.'); let add = 0, off = 0; const M = c.mem.map(m => ({ ...m }));
  for (const x of r.ok) { const m = M.find(k => k.no === x.no && !k.to) || M.find(k => k.no === x.no && k.name === x.name); if (m) { m.name = x.name; if (m.to) { delete m.to; add++; } } else { M.push(newMem(x, o.fr ? today() : '')); add++; } }
  if (o.rep) for (const m of M) if (!m.to && !r.ok.some(x => x.no === m.no)) { m.to = today(); off++; }
  if (!M.some(m => m.role === '회장' && !m.to)) { const f = M.find(m => m.no === r.ok[0].no && !m.to); if (f) f.role = '회장'; }
  await saveClub({ ...c, mem: M }, 'm'); paint(); toast(`${add}명 추가${off ? `, ${off}명 나감` : ''}.${r.bad.length ? ` 읽지 못한 줄 ${r.bad.length}개: ${r.bad[0]}` : ''}`);
}
ACT.memEdit = async b => {
  const c = club(), M = c.mem.map(m => ({ ...m })), m = M.find(x => x.id === b.dataset.id), o = await ask(`<h2>${E(m.name)}</h2><div class="g2"><label class="f">학번<input name="no" required pattern="[0-9]{4,5}" inputmode="numeric" value="${m.no}"></label><label class="f">이름<input name="name" required value="${E(m.name)}"></label></div><label class="f">역할<select name="role">${['', '회장', '부회장'].map(r => `<option value="${r}" ${(m.role || '') === r ? 'selected' : ''}>${r || '부원'}</option>`).join('')}</select></label><div class="g2"><label class="f">들어온 날<input type="date" name="from" value="${m.from || ''}"></label><label class="f">나간 날<input type="date" name="to" value="${m.to || ''}"></label></div><p class="mut">처음부터 끝까지 부원이면 비워 두세요.</p>`, '저장'); if (!o) return;
  if (o.role === '회장') for (const k of M) if (k !== m && k.role === '회장') k.role = ''; Object.assign(m, { no: o.no, name: o.name.trim(), role: o.role }); for (const k of ['from', 'to']) if (o[k]) m[k] = o[k]; else delete m[k];
  await saveClub({ ...c, mem: M }, 'm'); paint(); toast('저장했습니다.');
};

/* ---------- 출결과 생기부 판정 ---------- */
const jRow = (r, cl) => `<tr><td class="nw">${r.m.no} <b>${E(r.m.name)}</b>${cl ? `<br><span class="mut">${E(r.c.name)}</span>` : ''}</td><td class="nw">${r.den ? `${hr1(r.rate)}%<br><span class="mut">${r.ok}/${r.den}회</span>` : ''}</td><td class="nw">${hN(r.h)}</td><td>${tag(...SN[r.s])}${r.why ? `<br><span class="mut">${E(r.why)}</span>` : ''}</td><td style="text-align:right"><button class="b s" data-a="ov" data-cid="${r.c.id}" data-id="${r.m.id}">정하기</button></td></tr>`;
const jTab = (R, cl) => `<div class="sc"><table class="t jt"><tr><th>학생</th><th>출석률</th><th>시간</th><th>판정</th><th></th></tr>${R.map(r => jRow(r, cl)).join('')}</table></div>`;
function cJud(c) { const R = judgeAll().filter(r => r.c.id === c.id); return `<div class="box"><p style="margin:0"><b>우리 학교 기준</b> ${E(ruleS())}<br><span class="mut">담당교사가 확인한 활동만 셉니다. ${sesOf(c.id).some(x => stOf(x) !== 'done') ? '아직 확인하지 않은 활동이 있습니다.' : ''}</span></p></div><div class="box"><h3>입력 대상 ${R.filter(r => r.s === 'y').length}명 / ${R.length}명</h3>${jTab(R)}</div>`; }
ACT.ov = async b => { const c = T.clubs[b.dataset.cid], m = c.mem.find(x => x.id === b.dataset.id), v = c.rec.ov?.[m.id], o = await ask(`<h2>${E(m.name)}</h2><p class="mut">${E(c.name)}</p><label class="f">생기부 입력<select name="v"><option value="">기준대로 자동 판정</option><option value="y" ${v?.v === 'y' ? 'selected' : ''}>입력 대상으로 정함</option><option value="n" ${v?.v === 'n' ? 'selected' : ''}>대상에서 뺌</option></select></label><label class="f">까닭<input name="w" maxlength="60" value="${E(v?.w)}" placeholder="예: 다른 동아리로 입력"></label>`, '저장'); if (!o) return; const ov = { ...c.rec.ov }; if (o.v) ov[m.id] = { v: o.v, w: o.w.trim() }; else delete ov[m.id]; c.rec = { ...c.rec, ov }; await saveClub(c, 't'); paint(); };
function vSg() {
  const A = judgeAll().sort((a, b) => a.m.no.localeCompare(b.m.no)), cls = [...new Set(A.map(r => noP(r.m.no).slice(0, 2).join('-')))], f = V.cls || '', R = A.filter(r => !f || noP(r.m.no).slice(0, 2).join('-') === f), k = s => R.filter(r => r.s === s), lg = clubL().filter(c => introN(c) > 30 || !c.intro);
  return `<div class="row sp" style="margin-bottom:14px"><h2>생기부 입력 대상</h2><select id="cls" data-c="cls" style="width:auto;margin:0" aria-label="반"><option value="">모든 반</option>${cls.map(x => `<option ${x === f ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="box"><p><b>우리 학교 기준</b> ${E(ruleS())}</p><div class="row"><button class="b p" data-a="sgCopy">대상 명단과 입력 문구 복사</button><button class="b" data-a="sgPV">인쇄</button><button class="b" data-a="sgX">엑셀 받기</button></div>${lg.length ? `<p class="ret">소개를 손볼 동아리: ${lg.map(c => `${E(c.name)}(${c.intro ? introN(c) + '자' : '소개 없음'})`).join(', ')}</p>` : ''}</div>${[['d', '두 동아리에 든 학생. 학년당 한 개만 입력하니 한쪽을 빼 주세요.'], ['q', '선생님이 정할 학생'], ['y', '입력 대상'], ['n', '대상 아님']].map(([s, n]) => k(s).length ? `<div class="box"><h3>${n} ${k(s).length}명</h3>${jTab(k(s), true)}</div>` : '').join('') || '<p class="box">아직 학생이 없습니다.</p>'}`;
}
INP.cls = async el => { V.cls = el.value; el.blur(); later = false; paint(); };
const sgR = () => judgeAll().filter(r => !V.cls || noP(r.m.no).slice(0, 2).join('-') === V.cls);
ACT.sgCopy = async () => { const Y = sgR().filter(r => r.s === 'y').sort((a, b) => a.m.no.localeCompare(b.m.no)); if (!Y.length) return toast('입력 대상이 없습니다.'); await copy(Y.map(r => [...noP(r.m.no), r.m.name, introS(r.c)].join('\t')).join('\n'), `${Y.length}명을 복사했습니다. 엑셀이나 메신저에 붙여넣으세요.`); };
ACT.sgPV = async () => openPV(docSg(sgR()), `${T.meta.yr} 자율동아리 생기부 입력 대상`);
ACT.sgX = async () => { xls(clubL(), 0, `${T.meta.yr}학년도 자율동아리 기록`); toast('엑셀 파일을 받았습니다.'); };

/* ---------- 계획과 소개 ---------- */
const introM = c => { const n = introN(c); return [introS(c), `${n}자 / 30자${n > 30 ? ` (${n - 30}자 줄이기)` : ''}`, n > 30 ? 'pk' : 'mut']; };
function cPlan(c) { const [s, n, k] = introM(c); return `<div class="g2"><form class="box" data-f="plan"><h3>운영계획서</h3><p class="mut">기재요령이 정한 활동계획, 구성 인원, 담당교사가 모두 들어갑니다.</p>${planF(c)}<div class="row" style="margin-top:14px"><button class="b p">저장</button><button type="button" class="b" data-a="planPV">운영계획서 인쇄</button></div></form><div class="box"><h3>생기부에 들어갈 소개</h3><p class="mut">자율동아리는 이름과 짧은 소개만 들어갑니다. 이름과 띄어쓰기까지 30자 안으로 쓰세요.</p><input id="intro" data-i="intro" maxlength="60" value="${E(c.intro)}" placeholder="함께 읽고 토론하는 독서동아리"><p style="margin:10px 0"><b id="introv">${E(s)}</b><br><span id="intron" class="${k}">${n}</span></p><button class="b p" data-a="introSave">저장</button></div></div>`; }
ACT.plan = async o => { const c = club(); Object.assign(c, { plan: o.plan.trim(), mon: readMon(o) }); await saveClub(c, 'i'); toast('저장했습니다.'); };
ACT.planPV = async () => openPV(docPlan(club()), `${club().name} 운영계획서`);
INP.intro = async el => { const c = club(); c.intro = el.value.trim(); const [s, n, k] = introM(c); $('#introv').textContent = s; $('#intron').textContent = n; $('#intron').className = k; };
ACT.introSave = async () => { await saveClub(club(), 'i'); toast('저장했습니다.'); };

/* ---------- 출력 ---------- */
const termSel = () => { return `<select id="tm" style="width:auto;margin:0" aria-label="기간"><option value="0">1년 전체</option><option value="1">1학기</option><option value="2">2학기</option></select>`; };
function cOut(c) {
  const w = sesOf(c.id).filter(x => stOf(x) !== 'done'), d = resData(c, done(c));
  return `<div class="box"><div class="row"><h3 style="margin:0">기간</h3>${termSel()}</div>${w.length ? `<p class="ret">확인하지 않은 활동 ${w.length}개는 출력에서 빠집니다: ${w.map(x => dS(x.d)).join(' ')}</p>` : ''}<div class="row" style="margin-top:14px">${Object.entries(KN).map(([k, n]) => `<button class="b p" data-a="out" data-k="${k}">${n}</button>`).join('')}<button class="b" data-a="outX">엑셀 받기</button></div><p class="mut" style="margin-top:10px">미리보기에서 인쇄하거나 PDF로 저장하고, 한글에 붙일 표로 복사할 수 있습니다.</p></div><div class="box"><h3>운영 결과에 들어갈 글</h3><p class="mut">일지에서 자동으로 모은 글입니다. 고쳐서 저장하면 고친 글이 나가고, 비우고 저장하면 다시 자동으로 모읍니다.</p><label class="f">주요 활동<textarea id="rsum" rows="8">${E(d.sum)}</textarea></label><label class="f">소감<textarea id="rfeel" rows="4">${E(d.feel)}</textarea></label><button class="b" data-a="resSave" style="margin-top:10px">저장</button></div>`;
}
const KN = { log: '활동일지', att: '출석부', res: '운영 결과', plan: '운영계획서' };
ACT.out = async b => { const c = club(), k = b.dataset.k; openPV(await docsFor(c, k, +$('#tm').value), `${c.name} ${KN[k]}`); };
ACT.outX = async () => { const tm = +$('#tm').value; await loadAll(); xls([club()], tm, `${club().name} 자율동아리 기록`); toast('엑셀 파일을 받았습니다.'); };
ACT.resSave = async () => { const c = club(); c.rec = { ...c.rec, sum: $('#rsum').value.trim(), feel: $('#rfeel').value.trim() }; await saveClub(c, 't'); later = false; paint(); toast('저장했습니다.'); };

/* ---------- 기록 기준 ---------- */
const GUIDE = 'https://www.goe.go.kr/resource/goe/na/bbs_2675/2026/02/78529f5a-80d1-4b84-bf5e-b6da96f09d30.pdf';
function vRule() {
  const g = cfg(), ad = T.role === 'admin', R = [
    ['동아리 구성', '학교교육계획에 따라 학기 초에 구성하고, 활동계획·구성 인원·지도교사를 넣은 운영계획서로 학교장 승인을 받습니다. 학기 중에 만든 동아리는 입력하지 않습니다.', '개설 신청서가 그대로 운영계획서가 됩니다. 「학기 중」으로 표시한 동아리는 입력 대상에서 빠집니다.'],
    ['생기부에 쓰는 것', '동아리 이름을 쓰고, 필요하면 소개를 붙입니다. 이름과 띄어쓰기까지 30자 안입니다. 학년당 한 개만 입력합니다.', '글자 수를 세어 주고, 두 동아리에 든 학생을 찾아 하나만 고르게 합니다.'],
    ['생기부에 쓰지 않는 것', '활동 내용, 역할, 소감은 동아리 특기사항에 쓰지 않습니다. 행동특성 및 종합의견에도 옮겨 쓸 수 없습니다. 봉사를 했더라도 봉사활동 실적이 되지 않습니다.', '활동일지는 학교 보관용 근거로만 뽑습니다.'],
    ['입력 대상 학생', '누구까지 입력할지는 학업성적관리위원회가 심의해 정합니다. 출석률이나 시간 숫자는 기재요령에 없습니다.', '학교가 정한 숫자를 아래에 넣으면 학생마다 자동으로 판정합니다.'],
    ['이수시간', '중학교는 창의적 체험활동에 영역별 이수시간을 쓰지 않습니다.', '시간은 출석부와 운영 결과에만 나옵니다.']];
  return `<h2 style="margin-bottom:14px">출결 · 활동 · 생기부 기록 기준</h2><div class="g2"><div class="box"><h3>기재요령이 정한 것</h3>${R.map(([t, a, b]) => `<div class="rule"><b>${t}</b><br>${a}<br><span class="mut">이 앱에서는: ${b}</span></div>`).join('')}<p class="mut" style="margin-top:12px">근거: <a href="${GUIDE}" target="_blank" rel="noopener">2026학년도 중학교 학교생활기록부 기재요령</a>, <a href="https://star.moe.go.kr/web/contents/m30103.do?schM=view&amp;id=96732" target="_blank" rel="noopener">학교생활기록부 종합지원센터 답변</a>. 2027학년도 기재요령이 나오면 달라진 곳이 있는지 확인하세요.</p></div><div>
<div class="box"><h3>우리 학교가 정한 것</h3>${ad ? `<p class="mut">처음에는 출석률 80%로 들어 있습니다. 위원회에서 정한 숫자로 바꾸세요.</p><form data-f="cfgS"><div class="g2"><label class="f">출석률 (% 이상)<input name="rate" type="number" min="0" max="100" required value="${g.rate}"></label><label class="f">활동 시간 (0이면 안 봄)<input name="hr" type="number" min="0" max="200" step="0.5" required value="${g.hr}"></label></div><label class="f">공결<select name="ex"><option value="in">출석으로 인정</option><option value="out" ${g.ex === 'out' ? 'selected' : ''}>계산에서 제외</option></select></label><label class="f">지각 몇 번이면 결석 1번 (0이면 출석으로 인정)<input name="late" type="number" min="0" max="10" required value="${g.late}"></label><div class="g2"><label class="f">학업성적관리위원회 심의일<input name="com" type="date" value="${g.com}"></label><label class="f">출석부·일지 제출 마감<input name="due" type="date" value="${g.due}"></label></div><button class="b p" style="margin-top:14px">저장</button></form>` : `<p>${E(ruleS())}</p><p class="mut">${g.com ? dL(g.com) + ' 학업성적관리위원회 심의. ' : ''}${g.due ? '출석부·일지 제출 ' + dL(g.due) : ''}</p>`}</div>
<div class="box"><h3>출결 표시</h3><table class="t"><tr><td class="nw"><b>출석</b></td><td>처음부터 끝까지 참여</td></tr><tr><td><b>지각</b></td><td>늦게 왔지만 참여</td></tr><tr><td><b>결석</b></td><td>참여하지 않음</td></tr><tr><td><b>공결</b></td><td>학교 행사, 대회처럼 학교가 인정한 까닭으로 빠짐</td></tr></table></div><div class="box"><h3>활동으로 인정하는 것</h3><p>회장이 보내고 담당교사가 확인한 활동만 횟수와 시간에 들어갑니다. 시간은 시작과 끝 시각으로 계산합니다.</p></div></div></div>`;
}
ACT.cfgS = async o => { const v = { rate: +o.rate, hr: +o.hr, ex: o.ex, late: Math.floor(+o.late), com: o.com, due: o.due }; await patch('meta/cfg', v); T.meta.cfg = { ...T.meta.cfg, ...v }; toast('저장했습니다. 모든 학생을 새 기준으로 판정합니다.'); };
function vHelp() {
  return `<h2 style="margin-bottom:14px">쓰는 법</h2><div class="g2"><div class="box"><h3>학기 초</h3><ol><li>업무 담당이 「개설 신청」 링크를 회장 학생들에게 보냅니다.</li><li>회장이 폰으로 신청서를 씁니다. 월별 계획과 부원 명단까지 한 번에 받습니다.</li><li>승인을 누르면 동아리가 만들어지고, 신청한 폰에 회장 링크가 뜹니다.</li><li>담당교사는 맡은 동아리를 눌러 「내 동아리로 담기」를 누릅니다.</li></ol><h3 style="margin-top:16px">활동하는 날</h3><ol><li>회장이 「오늘 활동 시작」을 누르고 출석, 활동 내용, 사진을 보냅니다.</li><li>담당교사는 「확인할 차례」를 눌러 읽고, 임장 지도했으면 체크하고 「확인하고 일지 완성」을 누릅니다.</li></ol></div><div class="box"><h3>학년 말</h3><ol><li>「기록 기준」에 학업성적관리위원회가 정한 숫자를 넣습니다.</li><li>「생기부 입력 대상」에서 두 동아리에 든 학생과 중간에 들어온 학생만 정합니다.</li><li>반별 명단과 입력 문구를 복사해 담임 선생님께 보냅니다.</li><li>「출력」이나 「전체 현황」에서 활동일지 묶음, 출석부, 운영 결과를 뽑습니다. 출석부는 동아리마다 「출석부」에서 언제든 보고 인쇄할 수 있습니다.</li></ol><h3 style="margin-top:16px">파일로 넣기</h3><p>명단이나 쓰던 출석부 파일을 화면에 끌어다 놓으면 읽어서 보여 드립니다. 하루치 일지 화면에 사진을 끌어다 놓으면 활동 사진으로 들어갑니다.</p><h3 style="margin-top:16px">회장이 바뀌었을 때</h3><p>「부원·회장 링크」에서 새 회장의 역할을 바꾸고 「링크 새로 만들기」를 누른 뒤 새 링크를 보내세요.</p></div></div>`;
}
/* 사진 넣기: 고르기와 끌어다 놓기가 함께 쓴다 */
async function picPut(s, fs) { if (!T.K) { await live(); await notDone(s); } const [cid, key, S] = T.K && club() ? [V.cid, club().key, T.ses[V.cid]] : [U.cid, U.key, U.ses], n = 2 - (PIC[s] || []).length; if (n < 1) throw new Error('사진은 두 장까지 넣을 수 있습니다. 하나를 빼고 넣어 주세요.'); toast('사진을 올리는 중입니다.'); for (const f of fs.slice(0, n)) S[s].p = await picAdd(cid, key, s, f); later = false; paint(); toast(fs.length > n ? `두 장까지라 ${n}장만 넣었습니다.` : '사진을 넣었습니다.'); }
INP.pic = async el => { if (el.files[0]) await picPut(el.dataset.s, [...el.files]); };
ACT.picDel = async b => { const s = b.dataset.s, [cid, S] = T.K && club() ? [V.cid, T.ses[V.cid]] : [U.cid, U.ses]; S[s].p = await picDel(cid, s, b.dataset.k); paint(); };
