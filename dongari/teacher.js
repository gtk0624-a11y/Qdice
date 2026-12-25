/* 동아리줍줍: 선생님 화면 */
let V = { tab: 'clubs' };
function go(v, rep) { flush(); V = v; history[rep ? 'replaceState' : 'pushState']({ v }, ''); paint(); scrollTo(0, 0); }
const mine = () => LS.get('mine.' + CODE) || [], isM = id => mine().includes(id);
const club = () => T.clubs[V.cid], cur = () => sesOf(V.cid).find(x => x.id === V.sid);
const ST = x => stOf(x) === 'done' ? ['확인 완료', 'd'] : stOf(x) === 'skip' ? ['활동 없음', 'n'] : x.d > today() ? ['예정', 'n'] : stOf(x) === 'sent' ? ['확인할 차례', 'r'] : stOf(x) === 'ret' ? ['돌려보냄', 'z'] : ['작성 중', 'z'];
const stag = x => { const [t, k] = ST(x); return `<span class="tag ${k}">${t}</span>`; };
const ttag = c => `<span class="tag ${c.type === 'z' ? 'z' : ''}">${TY[c.type]}</span>`;
const clubL = () => Object.values(T.clubs).sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, 'ko'));

function teacherView() {
  const ad = T.role === 'admin', tabs = [['clubs', '동아리'], ...(ad ? [['all', '전체 현황'], ['days', '창체 활동일'], ['apply', '자율동아리 신청'], ['set', '설정']] : []), ['help', '쓰는 법']];
  $('#app').innerHTML = `<header class="top"><button class="fd" data-a="tab" data-t="clubs">동아리줍줍</button><span>${E(T.meta.name)} · ${ad ? '업무 담당' : '선생님'}</span><button class="q" data-a="logout">나가기</button></header><nav class="tabs" aria-label="메뉴">${tabs.map(([k, n]) => `<button data-a="tab" data-t="${k}" aria-pressed="${V.tab === k}">${n}</button>`).join('')}</nav><main class="w">${CODE === 'DEMO' ? '<p class="say">연습판입니다. 이 기기에만 저장되고 날이 바뀌면 처음으로 돌아갑니다.</p>' : ''}${(V.sid && cur() ? vSes : V.cid && club() ? vClub : { all: vAll, days: vDays, apply: vApply, set: vSet, help: vHelp }[V.tab] || vClubs)()}</main>`;
}
ACT.tab = async b => { const t = b.dataset.t; if (t === 'all') await Promise.all(clubL().map(c => loadSes(c.id))); if (t === 'apply') await loadApply(); go({ tab: t }); };
ACT.logout = async () => { flush(); LS.del('key.' + CODE); sessionStorage.removeItem('dj.' + CODE); location.hash = ''; location.reload(); };

/* ---------- 동아리 목록 ---------- */
function vClubs() {
  const L = clubL(), my = L.filter(c => isM(c.id)), ot = L.filter(c => !isM(c.id));
  const card = c => { const S = T.ses[c.id] ? sesOf(c.id).filter(due) : null, td = S?.filter(x => x.d === today() && stOf(x) !== 'done').length, w = S?.filter(x => stOf(x) !== 'done').length; return `<button class="card" data-a="club" data-id="${c.id}"><span class="row">${ttag(c)}<b>${E(c.name)}</b></span><span class="mut">${E(c.tea || '지도교사 미정')} · ${c.mem.filter(m => !m.to).length}명</span>${S ? `<br>${td ? '<span class="tag r">오늘 활동</span> ' : ''}${w ? `<span class="tag z">확인할 일지 ${w}개</span>` : '<span class="tag">밀린 일지 없음</span>'}` : ''}</button>`; };
  return `<div class="row sp" style="margin-bottom:14px"><h2>내 동아리</h2><button class="b" data-a="clubNew">동아리 만들기</button></div>${my.length ? `<div class="cards">${my.map(card).join('')}</div>` : `<p class="box">${ot.length ? '아래에서 맡은 동아리를 누르면 「내 동아리」로 담을 수 있습니다.' : '아직 동아리가 없습니다. 「동아리 만들기」를 누르고 명단을 붙여넣으면 바로 쓸 수 있습니다.'}</p>`}${ot.length ? `<h3 style="margin:26px 0 10px">학교 전체 동아리</h3><div class="cards">${ot.map(card).join('')}</div>` : ''}`;
}
ACT.club = async b => { const id = b.dataset.id; await Promise.all([loadSes(id), loadEnt(id)]); go({ tab: 'clubs', cid: id, sub: 'log' }); };
const clubForm = c => `<label class="f">종류<select name="type"><option value="c">창체동아리</option><option value="z" ${c.type === 'z' ? 'selected' : ''}>자율동아리</option></select></label><label class="f">동아리 이름<input name="name" required maxlength="30" value="${E(c.name)}"></label><div class="g2"><label class="f">지도교사<input name="tea" maxlength="20" value="${E(c.tea)}"></label><label class="f">주로 모이는 곳<input name="place" maxlength="30" value="${E(c.place)}"></label></div><label class="f">라스(RAS) 영역<select name="ras"><option value="">표시 안 함</option>${Object.entries(RAS).map(([k, n]) => `<option value="${k}" ${c.ras === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
ACT.clubNew = async () => {
  const o = await ask(`<h2>동아리 만들기</h2>${clubForm({ name: '', tea: '', place: '' })}<label class="f">부원 명단<textarea name="txt" rows="6" placeholder="20211 김하린&#10;2 2 15 박도윤"></textarea></label><p class="mut">엑셀에서 학번과 이름을 복사해 그대로 붙여넣으세요. 나중에 넣어도 됩니다.</p>`, '만들기'); if (!o) return;
  const r = readRoster(o.txt), c = await saveClub({ name: o.name.trim(), type: o.type, tea: o.tea.trim(), place: o.place.trim(), ras: o.ras, mem: r.ok.map(x => newMem(x)) }); T.ent[c.id] = {};
  LS.set('mine.' + CODE, [...mine(), c.id]); go({ tab: 'clubs', cid: c.id, sub: 'mem' }); toast(r.bad.length ? `${r.ok.length}명을 넣었습니다. ${r.bad.length}줄은 읽지 못했습니다: ${r.bad[0]}` : `만들었습니다. 부원 ${r.ok.length}명`);
};

/* ---------- 동아리 한 곳 ---------- */
function vClub() {
  const c = club(), subs = [['log', '활동일지'], ['mem', '명단·QR'], ['stu', '학생별 기록'], ['out', '출력']];
  return `<div class="row sp"><div class="row">${ttag(c)}<h2>${E(c.name)}</h2><span class="mut">${E(c.tea)}</span></div><div class="row"><button class="b s" data-a="star">${isM(c.id) ? '내 동아리에서 빼기' : '내 동아리로 담기'}</button><button class="b s" data-a="clubEdit">정보 고치기</button></div></div><div class="row" style="margin:14px 0">${subs.map(([k, n]) => `<button class="b s ${V.sub === k ? 'p' : ''}" data-a="sub" data-s="${k}" aria-pressed="${V.sub === k}">${n}</button>`).join('')}</div>${{ log: cLog, mem: cMem, stu: cStu, out: cOut }[V.sub](c)}`;
}
ACT.sub = async b => go({ ...V, sub: b.dataset.s, mid: '' }, true);
ACT.star = async () => { const id = V.cid; LS.set('mine.' + CODE, isM(id) ? mine().filter(x => x !== id) : [...mine(), id]); paint(); };
ACT.clubEdit = async () => { const c = club(), o = await ask(`<h2>동아리 정보</h2>${clubForm(c)}${T.role === 'admin' ? '<label class="row" style="margin-top:16px"><input type="checkbox" name="del"> 이 동아리와 모든 기록 지우기</label>' : ''}`, '저장'); if (!o) return;
  if (o.del) { if (!await ask(`<h3>「${E(c.name)}」를 정말 지울까요?</h3><p>명단, 일지, 학생 글, 사진이 모두 없어지고 되돌릴 수 없습니다.</p>`, '지우기')) return; await patch('', { ['clubs/' + c.id]: null, ['ses/' + c.id]: null, ['ent/' + c.id]: null, ['own/' + c.id]: null, ['pins/' + c.id]: null }); await req('DELETE', c.id, undefined, true); delete T.clubs[c.id]; go({ tab: 'clubs' }); return; }
  Object.assign(c, { type: o.type, name: o.name.trim(), tea: o.tea.trim(), place: o.place.trim(), ras: o.ras }); await saveClub(c, 'i'); paint(); toast('저장했습니다.'); };
function cLog(c) {
  const L = sesOf(c.id), past = L.filter(x => x.d <= today()).reverse(), fut = L.filter(x => x.d > today());
  const li = x => { const n = Object.keys(T.ent[c.id]?.[x.id] || {}).length; return `<button class="ls" data-a="ses" data-id="${x.id}"><b>${dL(x.d).slice(6)}</b><span>${E(x.p)}${x.note ? ` · ${E(x.note)}` : ''} <span class="mut">${x.d <= today() ? `학생 글 ${n}개` : ''}</span></span>${stag(x)}</button>`; };
  return `<div class="box"><div class="row sp"><h3>활동한 날 ${past.filter(x => stOf(x) !== 'skip').length}일</h3><button class="b s" data-a="sesNew">${c.type === 'z' ? '활동 추가' : '우리 동아리만의 날 추가'}</button></div>${past.map(li).join('') || `<p class="mut">${c.type === 'z' ? '부장이 폰에서 「오늘 활동 시작」을 누르면 여기에 나타납니다.' : '창체 활동일이 되면 여기에 나타납니다. 날짜는 업무 담당 선생님이 한 번만 넣습니다.'}</p>`}</div>${fut.length ? `<details class="box"><summary><b>앞으로 ${fut.length}일</b></summary>${fut.map(li).join('')}</details>` : ''}`;
}
const timeF = (c, d) => `<label class="f">날짜<input type="date" name="d" required value="${d}"></label>${c.type === 'z' ? `<div class="g2"><label class="f">시작<input type="time" name="t1" required value="16:00"></label><label class="f">끝<input type="time" name="t2" required value="17:00"></label></div>` : `<label class="f">교시<input name="p" required placeholder="1~2교시"></label>`}<label class="f">장소<input name="place" maxlength="30" value="${E(c.place)}"></label>`;
function readTime(c, o, yr) { if (c.type === 'z') { const m = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }, n = m(o.t2) - m(o.t1); if (n <= 0) throw new Error('끝나는 시간을 시작보다 늦게 넣어 주세요.'); return { d: o.d, p: `${o.t1}~${o.t2}`, h: Math.round(n / 6) / 10, place: o.place.trim() }; } const r = readDays(o.d.replace(/-/g, '.') + ' ' + o.p, yr).ok[0]; if (!r) throw new Error('교시를 「1~2교시」처럼 써 주세요.'); return { d: r.d, p: r.p, h: r.h, place: o.place.trim() }; }
ACT.sesNew = async () => { const c = club(), o = await ask(`<h2>활동 추가</h2>${timeF(c, today())}`, '추가'); if (!o) return; const i = readTime(c, o, T.meta.yr), id = rid(8); await patch(`ses/${c.id}/${id}`, { i: await enc(c.key, i) }); await loadSes(c.id); go({ ...V, sid: id }); };
ACT.ses = async b => { go({ ...V, sid: b.dataset.id }); await loadPics(); };

/* ---------- 하루치 일지 ---------- */
let dirty = null, tmr = 0, PIC = {};
const tRec = () => { const S = T.ses[V.cid], s = S[V.sid] = S[V.sid] || { t: {}, st: '', n: 0 }; return s.t = s.t || {}; };
function keep() { dirty = [V.cid, V.sid]; clearTimeout(tmr); tmr = setTimeout(flush, 700); }
async function flush() { if (!dirty) return; const [a, b] = dirty; dirty = null; clearTimeout(tmr); try { await savT(a, b); } catch (e) { dirty = dirty || [a, b]; toast(e.message); } }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush());
async function loadPics() { const x = cur(), k = V.sid; if (x?.s?.t?.ph && !PIC[k]) { PIC[k] = await pics(club(), x); if (V.sid === k) repaint(); } }
function vSes() {
  const c = club(), x = cur(), t = x.s?.t || {}, M = memOn(c, x), N = [0, 1, 2, 3].map(k => M.filter(m => atOf(x, m.id) === k).length), EL = entOf(c.id, x.id).filter(([m]) => c.mem.some(k => k.id === m)), P = new Set(picks(c, x).map(e => e[0])), done = stOf(x) === 'done', no = M.filter(m => atOf(x, m.id) !== 1 && !T.ent[c.id]?.[x.id]?.[m.id]), z = c.type === 'z', pi = PIC[x.id] || [];
  const head = `<button class="b s" data-a="back">← ${E(c.name)}</button><div class="row sp" style="margin:12px 0"><div><h2>${dL(x.d)}</h2><span class="mut">${E(x.p)} · ${E(x.place || c.place)}</span></div>${stag(x)}</div>`;
  if (stOf(x) === 'skip') return head + `<div class="box"><p>활동이 없던 날로 표시했습니다. 출석부와 횟수에서 빠집니다.</p><button class="b" data-a="skip" data-v="">다시 활동한 날로 바꾸기</button></div>`;
  return head + `<div class="g2"><div>
<div class="box"><div class="row sp"><h3>출석 ${N[0]} · 결석 ${N[1]} · 지각 ${N[2]} · 공결 ${N[3]}</h3></div><p class="mut">${z && x.s?.r?.at ? '부장이 보낸 출석입니다. 다르면 눌러서 고치세요.' : '모두 출석으로 되어 있습니다. 안 온 학생만 누르세요. 누를 때마다 결석, 지각, 공결 순으로 바뀝니다.'}</p><div class="mem">${M.map(m => `<button id="m${m.id}" class="a${atOf(x, m.id)}" data-a="att" data-id="${m.id}" ${done ? 'disabled' : ''}><span>${E(m.name)}</span><b>${AT[atOf(x, m.id)]}</b></button>`).join('') || '<p class="mut">명단이 비어 있습니다. 「명단·QR」에서 붙여넣으세요.</p>'}</div></div>
<div class="box"><div class="row sp"><h3>학생이 쓴 글 ${EL.length} / ${M.length - N[1]}</h3><button class="b s" data-a="qrs">QR · 태블릿</button></div><p class="mut">${z ? '체크한 소감이 일지에 실립니다.' : '체크한 글이 일지에 실립니다. 먼저 낸 다섯 명은 미리 체크해 두었습니다.'}</p>${EL.map(([id, e]) => `<div class="ent"><input type="checkbox" id="p${id}" data-c="pick" data-id="${id}" ${P.has(id) ? 'checked' : ''} ${done ? 'disabled' : ''} aria-label="${E(nameOf(c, id))} 글 싣기"><div><b>${E(nameOf(c, id))}</b> ${E(e.a)} <span class="mut">${E(e.b)}</span></div><button class="b s" data-a="memo" data-id="${id}">메모</button>${t.memo?.[id] ? `<div class="me mut">메모: ${E(t.memo[id])}</div>` : ''}</div>`).join('') || '<p>아직 없습니다. 학생이 내면 저절로 나타납니다.</p>'}${no.length && EL.length ? `<p class="mut" style="margin-top:12px">아직 안 쓴 학생: ${no.map(m => E(m.name)).join(', ')}</p>` : ''}</div>
</div><div>
<div class="box"><h3>일지에 들어갈 내용</h3>${z && !x.s?.r ? '<p class="mut">부장이 활동 내용을 보내면 채워집니다. 선생님이 바로 써도 됩니다.</p>' : ''}<label class="f">활동 내용<textarea id="body" data-i="body" rows="7" ${done ? 'readonly' : ''}>${E(bodyOf(c, x))}</textarea></label><label class="f">학생 소감<textarea id="feel" data-i="feel" rows="5" ${done ? 'readonly' : ''}>${E(feelOf(c, x))}</textarea></label>${x.s?.r?.next ? `<p style="margin-top:12px"><b>다음 활동</b> ${E(x.s.r.next)}</p>` : ''}${!done && (t.body != null || t.feel != null) ? '<button class="b s" data-a="refill" style="margin-top:8px">학생 글로 다시 채우기</button>' : ''}</div>
<div class="box"><h3>활동 사진</h3><div class="ph">${pi.map(p => `<figure><img src="${p.u}" alt="활동 사진">${done ? '' : `<button class="b s" data-a="picDel" data-k="${p.k}">빼기</button>`}</figure>`).join('')}</div>${!done && pi.length < 2 ? '<label class="b" style="margin-top:8px">사진 넣기 (두 장까지)<input type="file" accept="image/*" data-c="pic" hidden></label>' : ''}</div>
<div class="box">${done ? `<p>${E(t.by || '')} 선생님이 ${t.on ? dL(t.on) : ''} 확인했습니다.</p><div class="row"><button class="b p" data-a="onePV">일지 보기 · 인쇄</button><button class="b" data-a="undo">확인 취소하고 고치기</button></div>` : `<button class="b r big w100" data-a="done" ${x.d > today() ? 'disabled' : ''}>확인하고 일지 완성</button><div class="row" style="margin-top:10px"><button class="b s" data-a="onePV">미리보기</button>${z && x.s?.r ? '<button class="b s" data-a="giveBack">부장에게 돌려보내기</button>' : ''}${z ? '<button class="b s bad" data-a="sesDel">이 활동 지우기</button>' : '<button class="b s" data-a="skip" data-v="skip">이날은 활동 없음</button>'}</div>${x.d > today() ? '<p class="mut" style="margin-top:8px">활동일이 되면 확인할 수 있습니다.</p>' : ''}${x.s?.ret ? `<p class="ret">돌려보낸 말: ${E(x.s.ret)}</p>` : ''}`}</div>
</div></div>`;
}
ACT.back = async () => { await flush(); go({ tab: 'clubs', cid: V.cid, sub: 'log' }); };
ACT.att = async b => { const x = cur(), id = b.dataset.id, t = tRec(); t.at = t.at || { ...(x.s?.r?.at || {}) }; t.at[id] = (atOf(x, id) + 1) % 4; keep(); paint(); $('#m' + id)?.focus({ preventScroll: true }); };
INP.pick = async el => { const c = club(), x = cur(), on = picks(c, x).map(e => e[0]), t = tRec(); t.pick = Object.fromEntries(entOf(c.id, x.id).map(([m]) => [m, on.includes(m) ? 1 : 0])); t.pick[el.dataset.id] = +el.checked; if (t.body != null || t.feel != null) toast('직접 고친 글은 그대로 두었습니다. 바꾸려면 「학생 글로 다시 채우기」를 누르세요.'); keep(); paint(); document.getElementById(el.id)?.focus({ preventScroll: true }); };
INP.body = async el => { tRec().body = el.value; keep(); later = true; }; INP.feel = async el => { tRec().feel = el.value; keep(); later = true; };
ACT.refill = async () => { const t = tRec(); delete t.body; delete t.feel; keep(); paint(); };
ACT.memo = async b => { const c = club(), t = tRec(), id = b.dataset.id, o = await ask(`<h3>${E(nameOf(c, id))} 메모</h3><p class="mut">학생에게는 보이지 않습니다. 학생별 기록에 모입니다.</p><textarea name="v" rows="4" maxlength="500">${E(t.memo?.[id])}</textarea>`, '저장'); if (!o) return; t.memo = { ...t.memo, [id]: o.v.trim() }; keep(); await flush(); paint(); };
ACT.done = async () => {
  const c = club(), x = cur(); if (!bodyOf(c, x).trim() && !await ask('<h3>활동 내용이 비어 있습니다</h3><p>그래도 완성할까요?</p>', '완성하기')) return;
  const t = tRec(), b = bodyOf(c, x), f = feelOf(c, x); Object.assign(t, { at: Object.fromEntries(memOn(c, x).map(m => [m.id, atOf(x, m.id)])), hb: t.body != null, hf: t.feel != null, body: b, feel: f, by: c.tea || '지도교사', on: today() }); dirty = null; clearTimeout(tmr);
  await savT(c.id, x.id, { st: 'done', ret: null }); T.ses[c.id][x.id].ret = ''; paint(); toast('일지를 완성했습니다.');
};
ACT.undo = async () => { const t = tRec(); if (!t.hb) delete t.body; if (!t.hf) delete t.feel; await savT(V.cid, V.sid, { st: cur().s.r ? 'sent' : null }); paint(); };
ACT.skip = async b => { tRec(); await savT(V.cid, V.sid, { st: b.dataset.v || null }); paint(); };
ACT.giveBack = async () => { const c = club(), o = await ask('<h3>부장에게 돌려보내기</h3><label class="f">고칠 점<textarea name="v" rows="3" required maxlength="200" placeholder="예: 토론에서 나온 의견을 한 줄 더 써 주세요."></textarea></label>', '돌려보내기'); if (!o) return; const t = tRec(); if (t.at) delete t.at; delete t.body; await savT(c.id, V.sid, { st: 'ret', ret: await enc(c.key, o.v.trim()) }); T.ses[c.id][V.sid].ret = o.v.trim(); paint(); toast('돌려보냈습니다. 부장 화면에 바로 보입니다.'); };
ACT.sesDel = async () => { if (!await ask('<h3>이 활동을 지울까요?</h3><p>출석과 학생 글, 사진이 함께 없어집니다.</p>', '지우기')) return; const { cid, sid } = V; dirty = null; const o = { [`ses/${cid}/${sid}`]: null, [`ent/${cid}/${sid}`]: null }; for (const m of club().mem) o[`own/${cid}/${m.id}/${sid}`] = null; await patch('', o); await req('DELETE', `${cid}/${sid}`, undefined, true); delete T.ses[cid][sid]; delete T.ent[cid]?.[sid]; go({ tab: 'clubs', cid, sub: 'log' }); };
ACT.onePV = async () => { await flush(); const c = club(), x = cur(); openPV(docLog(c, x, (await pics(c, x)).map(p => p.u)), `${c.name} 활동일지 ${x.d}`); };
async function shrink(f) { const u = URL.createObjectURL(f), i = new Image(); i.src = u; try { await i.decode(); } catch { throw new Error('이 사진은 열 수 없습니다. JPG나 PNG 사진으로 넣어 주세요.'); } const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c.toDataURL('image/jpeg', .72); }
INP.pic = async el => { const f = el.files[0]; if (!f) return; const u = await shrink(f), P = PIC[V.sid] || [], k = P.some(p => p.k === 'a') ? 'b' : 'a'; await req('PUT', `${V.cid}/${V.sid}/${k}`, await enc(T.K, { u }), true); PIC[V.sid] = [...P, { k, u }]; tRec().ph = PIC[V.sid].length; await savT(V.cid, V.sid); later = false; paint(); toast('사진을 넣었습니다.'); };
ACT.picDel = async b => { await req('DELETE', `${V.cid}/${V.sid}/${b.dataset.k}`, undefined, true); PIC[V.sid] = PIC[V.sid].filter(p => p.k !== b.dataset.k); tRec().ph = PIC[V.sid].length; await savT(V.cid, V.sid); paint(); };
ACT.qrs = async () => {
  const c = club(), x = cur(), s = T.ses[c.id][x.id]; let tk = s?.tk; if (!tk) { tk = rid(8); tRec(); await savT(c.id, x.id, { tk: await enc(c.key, tk) }); T.ses[c.id][x.id].tk = tk; }
  const u = `${base()}#t=${CODE}.${c.id}.${c.ck}.${x.id}.${tk}`;
  const o = await ask(`<h3>학생 폰으로 쓰기</h3><div class="qr">${qrSVG(clubURL(c))}</div><p class="mut" style="text-align:center">학번과 개인번호로 들어옵니다.</p><h3 style="margin-top:18px">태블릿 한 대로 돌려쓰기</h3><p class="mut">태블릿 카메라로 찍으면 오늘 명단이 뜹니다. 자기 이름을 누르고 쓴 뒤 옆 사람에게 넘기면 됩니다. 활동한 날에만 열립니다.</p><div class="qr">${qrSVG(u)}</div>`, '이 기기를 돌려쓰기로 열기', '닫기'); if (o) window.open(u, '_blank') || (location.href = u);
};
/* 학생 글이 들어오면 바로 보이게 확인한다 */
let pol = false;
async function poll() {
  if (pol || document.hidden || !T.K || !V.sid || !club() || !$('#pv').hidden) return; pol = true; const { cid, sid } = V;
  try {
    const raw = await get(`ses/${cid}/${sid}`), s = T.ses[cid]?.[sid]; if (!raw || V.sid !== sid) return; const n = await openSes(T.clubs[cid], raw); let ch = false;
    if ((raw.n || 0) !== (s?.n || 0) || !T.ent[cid]?.[sid] && raw.n) { T.ent[cid] = T.ent[cid] || {}; T.ent[cid][sid] = await openEnt(await get(`ent/${cid}/${sid}`)); ch = true; }
    if (!s || JSON.stringify([s.r, s.st, s.ret]) !== JSON.stringify([n.r, n.st, n.ret]) || (n.rt !== s.rt && !dirty)) ch = true;
    if (ch && V.sid === sid) { if (dirty || busy) { n.t = T.ses[cid][sid]?.t || n.t; n.rt = T.ses[cid][sid]?.rt || n.rt; } T.ses[cid][sid] = n; repaint(); }
  } catch (e) { } finally { pol = false; }
}
setInterval(poll, 4000);

/* ---------- 명단·QR ---------- */
function cMem(c) {
  const M = sortM([...c.mem]), now = M.filter(m => !m.to), out = M.filter(m => m.to);
  const tr = m => `<tr><td>${m.no}</td><td><b>${E(m.name)}</b>${m.from ? ` <span class="mut">${dS(m.from)}부터</span>` : ''}${m.to ? ` <span class="mut">${dS(m.to)}에 나감</span>` : ''}</td><td>${m.role ? `<span class="tag d">${E(m.role)}</span>` : ''}</td><td style="text-align:right"><button class="b s" data-a="memEdit" data-id="${m.id}">고치기</button></td></tr>`;
  return `<div class="g2"><div class="box"><div class="row sp"><h3>부원 ${now.length}명</h3><button class="b p s" data-a="memAdd">명단 붙여넣기</button></div><table class="t">${now.map(tr).join('')}</table>${out.length ? `<details style="margin-top:12px"><summary>나간 학생 ${out.length}명 (기록은 남아 있습니다)</summary><table class="t">${out.map(tr).join('')}</table></details>` : ''}${c.type === 'z' && !now.some(m => m.role) ? '<p class="ret">부장을 정해 주세요. 부장으로 쓸 학생의 「고치기」를 누르고 역할을 부장으로 바꾸면 출석과 활동 내용을 쓸 수 있습니다.</p>' : ''}</div><div class="box" style="text-align:center"><h3>학생용 QR</h3><div class="qr">${qrSVG(clubURL(c))}</div><p class="mut">1년 내내 같은 QR을 씁니다.</p><div class="row" style="justify-content:center"><button class="b s" data-a="qrPV">QR 안내지 인쇄</button><button class="b s" data-a="qrCopy">링크 복사</button></div></div></div>`;
}
ACT.qrPV = async () => openPV(docQR(club()), club().name + ' QR 안내지');
ACT.qrCopy = async () => copy(`[${club().name}] 활동 기록 링크입니다. 학번을 넣고 개인번호 네 자리를 정하면 됩니다.\n${clubURL(club())}`);
ACT.memAdd = async () => {
  const c = club(), ran = sesOf(c.id).some(x => x.d < today() && x.s), o = await ask(`<h2>명단 붙여넣기</h2><textarea name="txt" rows="9" required placeholder="20211 김하린&#10;2 2 15 박도윤&#10;2학년 3반 4번 이서윤"></textarea><p class="mut">이미 있는 학번은 이름만 새로 바뀌고 기록은 그대로입니다.</p><label class="row"><input type="checkbox" name="rep"> 붙여넣은 명단에 없는 학생은 나간 것으로 처리</label>${ran ? '<label class="row" style="margin-top:8px"><input type="checkbox" name="fr" checked> 새 학생은 오늘부터 부원 (지난 출석부에 넣지 않음)</label>' : ''}`, '넣기'); if (!o) return;
  const r = readRoster(o.txt); if (!r.ok.length) throw new Error('읽을 수 있는 학생이 없습니다. 「20211 김하린」처럼 학번과 이름을 넣어 주세요.'); let add = 0, off = 0; const M = c.mem.map(m => ({ ...m }));
  for (const x of r.ok) { const m = M.find(k => k.no === x.no && !k.to) || M.find(k => k.no === x.no && k.name === x.name); if (m) { m.name = x.name; if (m.to) { delete m.to; add++; } } else { M.push(newMem(x, o.fr ? today() : '')); add++; } }
  if (o.rep) for (const m of M) if (!m.to && !r.ok.some(x => x.no === m.no)) { m.to = today(); off++; }
  await saveClub({ ...c, mem: M }, 'm'); paint(); toast(`${add}명 추가${off ? `, ${off}명 나감` : ''}.${r.bad.length ? ` 읽지 못한 줄 ${r.bad.length}개: ${r.bad[0]}` : ''}`);
};
ACT.memEdit = async b => {
  const c = club(), M = c.mem.map(m => ({ ...m })), m = M.find(x => x.id === b.dataset.id), o = await ask(`<h2>${E(m.name)}</h2><div class="g2"><label class="f">학번<input name="no" required pattern="[0-9]{4,5}" inputmode="numeric" value="${m.no}"></label><label class="f">이름<input name="name" required value="${E(m.name)}"></label></div><label class="f">역할<select name="role">${['', '부장', '차장'].map(r => `<option value="${r}" ${m.role === r ? 'selected' : ''}>${r || '부원'}</option>`).join('')}</select></label><p class="mut">부장과 차장은 자율동아리 출석과 활동 내용을 쓸 수 있습니다.</p><div class="g2"><label class="f">들어온 날<input type="date" name="from" value="${m.from || ''}"></label><label class="f">나간 날<input type="date" name="to" value="${m.to || ''}"></label></div><p class="mut">비워 두면 처음부터 끝까지 부원입니다.</p><label class="row"><input type="checkbox" name="pin"> 개인번호 지우기 (학생이 새로 정하게)</label>`, '저장'); if (!o) return;
  Object.assign(m, { no: o.no, name: o.name.trim(), role: o.role }); for (const k of ['from', 'to']) if (o[k]) m[k] = o[k]; else delete m[k];
  await saveClub({ ...c, mem: M }, 'm'); if (o.pin) await req('DELETE', `pins/${c.id}/${m.id}`); paint(); toast('저장했습니다.');
};

/* ---------- 학생별 기록 ---------- */
function cStu(c) {
  const M = sortM([...c.mem]), m = M.find(x => x.id === V.mid) || M[0]; if (!m) return '<p class="box">명단을 먼저 넣어 주세요.</p>'; const L = sesOf(c.id).filter(due), R = stuRows(c, m, L);
  return `<div class="box"><label class="f" style="margin:0">학생<select id="stusel" data-c="stu">${M.map(x => `<option value="${x.id}" ${x === m ? 'selected' : ''}>${x.no} ${E(x.name)}</option>`).join('')}</select></label></div><div class="box"><div class="row sp"><h3>${m.no} ${E(m.name)} · ${R.length}일 중 ${R.filter(r => r[1] !== '결석').length}일 참여</h3><button class="b s" data-a="stuCopy" data-id="${m.id}">기록 복사</button></div><div class="sc"><table class="t"><tr><th>날짜</th><th>출결</th><th>한 일</th><th>소감</th><th>메모</th></tr>${R.map(r => `<tr>${r.map((v, i) => `<td class="${i < 2 ? 'nw' : ''}">${E(v)}</td>`).join('')}</tr>`).join('')}</table></div></div>${c.type === 'z' ? introBox(c) : ''}`;
}
INP.stu = async el => { V.mid = el.value; el.blur(); later = false; paint(); $('#stusel').focus(); };
ACT.stuCopy = async b => { const c = club(), m = c.mem.find(x => x.id === b.dataset.id); await copy(`${m.no} ${m.name} (${c.name})\n` + stuRows(c, m, sesOf(c.id).filter(due)).map(r => `${r[0]} ${[r[1] === '출석' ? '' : r[1], r[2], r[3] && '소감: ' + r[3], r[4] && '메모: ' + r[4]].filter(Boolean).join(' / ')}`).join('\n')); };
const introBox = c => { const n = [...introS(c)].length; return `<div class="box"><h3>생기부용 동아리 소개</h3><p class="mut">자율동아리는 학년당 한 개, 동아리 이름과 띄어쓰기까지 합쳐 30자 안으로 씁니다.</p><input id="intro" data-i="intro" maxlength="60" value="${E(c.intro)}" placeholder="함께 읽고 토론하는 독서동아리"><p style="margin:10px 0"><b id="introv">${E(introS(c))}</b><br><span id="intron" class="${n > 30 ? 'pk' : 'mut'}">${n}자 / 30자</span></p><div class="row"><button class="b s p" data-a="introSave">저장</button><button class="b s" data-a="introCopy">부원 명단과 함께 복사</button></div></div>`; };
INP.intro = async el => { const c = club(); c.intro = el.value.trim(); const s = introS(c), n = [...s].length; $('#introv').textContent = s; $('#intron').textContent = `${n}자 / 30자${n > 30 ? ` (${n - 30}자 줄이기)` : ''}`; $('#intron').className = n > 30 ? 'pk' : 'mut'; };
ACT.introSave = async () => { await saveClub(club(), 'i'); toast('저장했습니다.'); };
ACT.introCopy = async () => { const c = club(); await saveClub(c, 'i'); await copy(introS(c) + '\n' + sortM(c.mem.filter(m => !m.to)).map(m => `${m.no}\t${m.name}`).join('\n')); };

/* ---------- 출력 ---------- */
const termSel = () => `<select id="tm" style="width:auto;margin:0" aria-label="기간"><option value="${term(today())}">${term(today())}학기</option><option value="${3 - term(today())}">${3 - term(today())}학기</option><option value="0">1년 전체</option></select>`;
function cOut(c) {
  const L = sesOf(c.id).filter(due), w = L.filter(x => stOf(x) !== 'done'), d = resData(c, L);
  return `<div class="box"><div class="row"><h3 style="margin:0">기간</h3>${termSel()}</div>${w.length ? `<p class="ret">아직 확인하지 않은 일지가 ${w.length}개 있습니다: ${w.map(x => dS(x.d)).join(' ')}</p>` : ''}<div class="row" style="margin-top:14px"><button class="b p" data-a="out" data-k="log">활동일지 묶음</button><button class="b p" data-a="out" data-k="att">출석부</button><button class="b p" data-a="out" data-k="res">운영 결과</button><button class="b p" data-a="out" data-k="stu">학생별 기록</button><button class="b" data-a="outX">엑셀 받기</button></div><p class="mut" style="margin-top:10px">미리보기에서 인쇄하거나 PDF로 저장하고, 한글에 붙일 표로 복사할 수 있습니다.</p></div><div class="box"><h3>운영 결과에 들어갈 글</h3><p class="mut">일지에서 자동으로 모은 글입니다. 고친 뒤 저장하면 고친 글이 나갑니다. 비우고 저장하면 다시 자동으로 모읍니다.</p><label class="f">주요 활동<textarea id="rsum" rows="8">${E(d.sum)}</textarea></label><label class="f">학생 소감<textarea id="rfeel" rows="5">${E(d.feel)}</textarea></label><button class="b" data-a="resSave" style="margin-top:10px">저장</button></div>${c.type === 'z' ? introBox(c) : ''}`;
}
const KN = { log: '활동일지', att: '출석부', res: '운영 결과', stu: '학생별 기록' };
ACT.out = async b => { const c = club(), k = b.dataset.k, tm = +$('#tm').value; openPV(await docsFor(c, k, tm), `${c.name} ${KN[k]}`); };
ACT.outX = async () => { await xls([club()], +$('#tm').value, `${club().name} 동아리 기록`); toast('엑셀 파일을 받았습니다.'); };
ACT.resSave = async () => { const c = club(); c.rec = { ...c.rec, sum: $('#rsum').value.trim(), feel: $('#rfeel').value.trim() }; await saveClub(c, 't'); later = false; paint(); toast('저장했습니다.'); };
function vHelp() {
  return `<h2 style="margin-bottom:14px">쓰는 법</h2><div class="g2"><div class="box"><h3>창체동아리</h3><ol><li>「동아리 만들기」에서 명단을 붙여넣습니다.</li><li>「명단·QR」에서 QR 안내지를 뽑아 나눠 줍니다.</li><li>활동일에 그 날짜를 누르고, 안 온 학생만 누릅니다.</li><li>학생들이 쓴 글이 들어오면 실을 글을 고르고 「확인하고 일지 완성」을 누릅니다.</li></ol><h3 style="margin-top:16px">폰이 없는 날</h3><p>활동일 화면에서 「QR · 태블릿」을 누르고 태블릿으로 찍으세요. 이름을 누르고 쓴 뒤 옆 사람에게 넘기면 됩니다. 못 쓴 학생은 하교 후 자기 폰으로 씁니다. 일지를 완성하기 전까지 받습니다.</p></div><div class="box"><h3>자율동아리</h3><ol><li>명단에서 부장을 정합니다.</li><li>부장이 QR로 들어가 「오늘 활동 시작」을 누르고 출석과 활동 내용을 보냅니다.</li><li>선생님은 「확인할 차례」인 날짜를 눌러 읽고 확인합니다. 고칠 게 있으면 돌려보냅니다.</li></ol><h3 style="margin-top:16px">학기말</h3><p>「출력」에서 기간을 고르고 일지 묶음, 출석부, 운영 결과, 학생별 기록을 뽑습니다. 나이스에는 「학생별 기록」을 보며 쓰고 복사해서 붙여넣습니다.</p><h3 style="margin-top:16px">학생이 개인번호를 잊었을 때</h3><p>「명단·QR」에서 그 학생의 「고치기」를 누르고 「개인번호 지우기」에 체크하면 새로 정할 수 있습니다.</p></div></div>`;
}
