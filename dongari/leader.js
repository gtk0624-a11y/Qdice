/* 동아리줍줍: 회장 학생 화면과 개설 신청서 */
const U = { cid: '', ck: '', key: null, c: null, mem: [], ses: {}, v: {}, rep: {}, lid: '', raw: '' };
async function openLead(cid, ck) {
  U.cid = cid; U.ck = ck; const [m, c, ses] = await Promise.all([get('meta'), get('clubs/' + cid), get('ses/' + cid)]);
  if (!m || !c) throw new Error('동아리를 찾지 못했습니다. 담당 선생님께 링크를 다시 받아 주세요.'); T.meta = m;
  U.key = await impK(ck); await setClub(c); await setSes(ses);
  await Promise.all(uSes().filter(x => x.s.p && stOf(x) !== 'done').map(x => pics(cid, U.key, x)));
}
const OLD = '링크가 새로 바뀌었습니다. 담당 선생님께 새 회장 링크를 받아 주세요.';
async function setClub(c) { try { U.c = await dec(U.key, c.i); U.mem = await dec(U.key, c.m); } catch { throw new Error(OLD); } U.v = await openV(U.key, c.v); }
/* 저장하기 직전에 링크가 아직 살아 있는지 본다 */
async function live() { const c = await get('clubs/' + U.cid); if (!c) throw new Error('동아리가 지워졌습니다. 담당 선생님께 말하세요.'); await setClub(c); }
async function setSes(raw) { U.raw = JSON.stringify(raw); const o = {}; for (const [id, s] of Object.entries(raw || {})) o[id] = await openSes({ key: U.key }, s); U.ses = o; }
const uSes = () => listSes(U.ses);
const reSes = async () => setSes(await get('ses/' + U.cid));

function vLead() {
  const L = uSes().reverse(), op = L.filter(x => !stOf(x) || stOf(x) === 'ret'), ed = L.find(x => x.id === U.lid && stOf(x) !== 'done') || op[0], D = L.filter(x => stOf(x) === 'done'), g = cfg(), mo = +today().slice(5, 7), t = term(today()), pl = U.c.mon?.[mo];
  $('#app').innerHTML = `<header class="top"><span class="fd">${E(U.c.name)}</span><span>회장 화면</span><button class="q" data-a="lAtt">출석부</button></header><main class="w nar">${CODE === 'DEMO' ? '<p class="say">연습판입니다. 이 기기에만 저장됩니다.</p>' : ''}
${ed ? leadForm(ed) : ''}${L.some(x => x.d === today()) ? '' : `<button class="b ${ed ? '' : 'r big'} w100" style="margin-bottom:14px" data-a="lNew">${ed ? '새 활동 시작' : '오늘 활동 시작'}</button>`}
<div class="box"><div class="big3"><span><b>${D.length}회</b>확인받은 활동</span><span><b>${hr1(D.reduce((a, x) => a + x.h, 0))}시간</b>활동 시간</span><span><b>${U.mem.filter(m => !m.to).length}명</b>부원</span></div>${pl ? `<p style="margin:12px 0 0"><b>${mo}월 계획</b> ${E(pl)}</p>` : ''}${g.due ? `<p class="mut" style="margin:8px 0 0">일지 마감 ${dL(g.due)}, ${dday(g.due)}</p>` : ''}</div>
<div class="box"><div class="row sp"><h3>활동 기록</h3><button class="b s" data-a="lNew">활동 추가</button></div>${L.map(x => `<div class="ls"><b>${dL(x.d).slice(6)}</b><span class="mut">${E(x.p)} ${E((x.s.r?.body || '').slice(0, 30))}</span>${stOf(x) === 'done' ? tag('확인 완료', 'd') : x === ed ? tag('쓰는 중', 'z') : `<button class="b s" data-a="lOpen" data-id="${x.id}">${stOf(x) === 'sent' ? '보냄 · 고치기' : '이어 쓰기'}</button>`}</div>`).join('') || '<p class="mut">아직 없습니다. 모이면 「오늘 활동 시작」을 누르세요.</p>'}</div>
<div id="latt">${attBox()}</div><form class="box" data-f="lVid"><h3>${t}학기 발표 영상</h3>${U.v[t] ? `<p>냈습니다.${/^https:\/\//.test(U.v[t].u || '') ? ` <a href="${E(U.v[t].u)}" target="_blank" rel="noopener">영상 열기</a>` : ''}</p>` : '<p class="mut">유튜브나 구글 드라이브에 올린 영상 주소를 붙여넣으세요.</p>'}<input name="u" type="url" required pattern="https://.+" title="https:// 로 시작하는 주소" placeholder="https://" aria-label="영상 주소"><button class="b" style="margin-top:10px">${U.v[t] ? '주소 바꾸기' : '영상 내기'}</button></form></main>`;
}
const rpK = sid => `rp.${CODE}.${U.cid}.${sid}`;
const rep = x => U.rep[x.id] = U.rep[x.id] || LS.get(rpK(x.id)) || { at: { ...(x.s.r?.at || {}) }, body: x.s.r?.body || '', feel: x.s.r?.feel || '', next: x.s.r?.next || '' };
function leadForm(x) {
  const r = rep(x), M = memOn({ mem: U.mem }, x), n = M.filter(m => [1, 3].includes(r.at[m.id])).length;
  return `<div class="box"><div class="row sp"><div><h2>${dL(x.d)}</h2><span class="mut">${E(x.p)} · ${E(x.place || U.c.place)}</span></div><div class="row"><button class="b s" data-a="lTime" data-id="${x.id}">시간 고치기</button>${stOf(x) ? '' : `<button class="b s bad" data-a="lDel" data-id="${x.id}">지우기</button>`}</div></div>${stOf(x) === 'ret' ? `<p class="ret" style="margin-top:12px"><b>선생님 말씀</b><br>${E(x.s.ret)}</p>` : ''}
<h3 style="margin-top:16px">출석 ${M.length - n}명 / ${M.length}명</h3><p class="mut" style="margin:0">안 왔거나 늦은 부원만 누르세요. 결석, 지각, 공결 순으로 바뀝니다.</p><div class="mem">${M.map(m => `<button type="button" id="l${m.id}" class="a${r.at[m.id] || 0}" data-a="lAt" data-s="${x.id}" data-id="${m.id}"><span>${E(m.name)}</span><b>${AT[r.at[m.id] || 0]}</b></button>`).join('')}</div>
<form data-f="lSend"><input type="hidden" name="sid" value="${x.id}">${[['body', '활동 내용', 4, 800, '무엇을 어떻게 했는지 두세 줄로 쓰세요.', 1], ['feel', '부원들 소감', 3, 400, '기억에 남는 말 한두 줄이면 됩니다.']].map(([k, t, w, mx, ph, q]) => `<label class="f">${t}<textarea name="${k}" id="l${k}" data-i="lDr" data-s="${x.id}" data-k="${k}" rows="${w}" maxlength="${mx}" ${q ? 'required' : ''} placeholder="${ph}">${E(r[k])}</textarea></label>`).join('')}<label class="f">다음 활동<input name="next" id="lnext" data-i="lDr" data-s="${x.id}" data-k="next" maxlength="100" value="${E(r.next)}"></label><p style="margin:14px 0 6px"><b>활동 사진</b></p>${picBox(x.id, true)}<button class="b r big w100" style="margin-top:16px">${stOf(x) === 'sent' ? '고쳐서 다시 보내기' : '선생님께 보내기'}</button></form></div>`;
}
ACT.lAtt = async () => $('#latt').scrollIntoView({ block: 'start' });
ACT.lOpen = async b => { U.lid = b.dataset.id; paint(); scrollTo(0, 0); };
ACT.lAt = async b => { const s = b.dataset.s, r = U.rep[s], id = b.dataset.id; r.at[id] = ((r.at[id] || 0) + 1) % 4; LS.set(rpK(s), r); paint(); $('#l' + id)?.focus({ preventScroll: true }); };
INP.lDr = async el => { const s = el.dataset.s, r = U.rep[s]; r[el.dataset.k] = el.value; LS.set(rpK(s), r); };
const notDone = async id => { if (await get(`ses/${U.cid}/${id}/st`) === 'done') { await reSes(); later = false; paint(); throw new Error('선생님이 이미 확인을 마쳤습니다. 고칠 것이 있으면 선생님께 말하세요.'); } };
async function lSave(id, i, q) { const o = await ask(`<h2>${q}</h2>${timeF(i?.place || U.c.place, i)}`, '확인'); if (!o) return; const v = readTime(o); await live(); if (i) await notDone(id); await patch(`ses/${U.cid}/${id}`, { i: await enc(U.key, v) }); await reSes(); U.lid = id; paint(); scrollTo(0, 0); }
ACT.lNew = async () => lSave(rid(8), null, '활동 시작');
ACT.lTime = async b => lSave(b.dataset.id, U.ses[b.dataset.id].i, '시간 고치기');
ACT.lDel = async b => { const id = b.dataset.id; if (!await ask('<h3>이 활동을 지울까요?</h3><p>아직 보내지 않은 기록입니다.</p>', '지우기')) return; await live(); if (await get(`ses/${U.cid}/${id}/st`)) { await reSes(); paint(); throw new Error('선생님이 이미 본 기록이라 지울 수 없습니다.'); } await req('DELETE', `ses/${U.cid}/${id}`); await req('DELETE', `${U.cid}/${id}`, undefined, true); LS.del(rpK(id)); await reSes(); U.lid = ''; paint(); };
ACT.lSend = async o => {
  const s = o.sid; await live(); await notDone(s); if (!o.body.trim()) throw new Error('활동 내용을 써 주세요.');
  const old = await decOr(U.key, await get(`ses/${U.cid}/${s}/r`), {}), r = { ...old, at: U.rep[s].at, body: o.body.trim(), feel: o.feel.trim(), next: o.next.trim() };
  await patch(`ses/${U.cid}/${s}`, { r: await enc(U.key, r), st: 'sent', ret: null }); LS.del(rpK(s)); delete U.rep[s]; U.lid = ''; await reSes(); document.activeElement?.blur(); later = false; paint(); scrollTo(0, 0); toast('선생님께 보냈습니다.');
};
ACT.lVid = async o => { const u = o.u.trim(), t = term(today()); if (!/^https:\/\/\S+$/.test(u)) throw new Error('https:// 로 시작하는 주소를 넣어 주세요.'); await live(); await patch(`clubs/${U.cid}/v`, { [t]: await enc(U.key, { u, on: today() }) }); U.v[t] = { u }; document.activeElement?.blur(); later = false; paint(); toast('영상을 냈습니다.'); };
/* 선생님이 돌려보내거나 확인하면 화면에 나타난다 */
setInterval(async () => { if (document.hidden || paint !== vLead || busy) return; try { const raw = await get('ses/' + U.cid); if (JSON.stringify(raw) !== U.raw && !busy) { const b4 = U.ses; await setSes(raw); for (const id in U.ses) if (U.ses[id].st === 'ret' && b4[id]?.st !== 'ret') { delete U.rep[id]; LS.del(rpK(id)); } repaint(); } } catch { } }, 15000);

/* ---------- 개설 신청서(운영계획서) ---------- */
async function vForm() {
  const m = await get('meta'); if (!m) throw new Error('신청 주소를 찾지 못했습니다.'); T.meta = m;
  const st = await Promise.all((LS.get('ap.' + CODE) || []).map(async a => { const r = await get('apply/' + a.id); return { ...a, st: r ? r.st || '' : 'x', m: r?.m ? await decOr(await impK(a.ck), r.m, {}) : {} }; })), d = LS.get('af.' + CODE) || {}, v = k => `value="${E(d[k])}"`;
  $('#app').innerHTML = `<header class="top"><span class="fd">자율동아리 개설 신청</span><span>${E(m.name)}</span></header><main class="w nar">${st.map(a => `<div class="box"><h3>${E(a.name)}</h3>${a.st === 'ok' ? `<p>승인되었습니다. 회장이 아래에서 활동을 기록합니다.</p><div class="row"><a class="b p" href="${E(a.m.u)}" target="_blank">회장 화면 열기</a></div><p class="mut" style="margin:10px 0 0">열린 화면을 즐겨찾기나 홈 화면에 넣어 두면 편합니다.</p>` : a.st === 'no' ? `<p class="ret">선생님 말씀: ${E(a.m.t)}</p><p>아래에서 고쳐 다시 신청하세요.</p>` : a.st === 'x' ? '<p class="mut">지워진 신청입니다.</p>' : '<p>선생님이 보고 있습니다. 이 화면을 다시 열면 결과가 나옵니다.</p>'}</div>`).join('')}${cfg().apply ? `<form class="box" data-f="fSend"><h2>${m.yr}학년도 신청서</h2><p class="mut" style="margin-top:6px">회장이 될 학생이 씁니다. 쓰던 글은 이 기기에 남습니다.</p><label class="f">동아리 이름<input name="name" required maxlength="20" ${v('name')}></label><div class="g2"><label class="f">회장 학번<input name="lno" required inputmode="numeric" pattern="[0-9]{4,5}" title="학번 숫자 네다섯 자리" ${v('lno')}></label><label class="f">회장 이름<input name="lname" required maxlength="10" ${v('lname')}></label></div><label class="f">담당 선생님<input name="tea" required maxlength="20" ${v('tea')}></label><p class="mut">먼저 찾아뵙고 허락을 받은 뒤 쓰세요.</p><label class="f">영역<select name="ras"><option value="">고르지 않음</option>${Object.entries(RAS).map(([k, n]) => `<option value="${k}" ${d.ras === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="g2"><label class="f">모이는 때<input name="when" required maxlength="40" placeholder="목요일 방과 후" ${v('when')}></label><label class="f">모이는 곳<input name="place" required maxlength="30" ${v('place')}></label></div>${planF({ plan: d.plan, mon: readMon(d) })}${dropBox('부원 명단 파일을 여기에 넣을 수 있습니다', '엑셀, 한글, 워드, PDF')}<label class="f">부원 (한 줄에 한 명, 회장도 함께)<textarea name="mem" rows="6" required placeholder="30105 강민재&#10;30112 신유나">${E(d.mem)}</textarea></label><button class="b r big w100" style="margin-top:14px">신청하기</button></form>` : '<p class="box">지금은 신청 기간이 아닙니다.</p>'}</main>`;
  const f = $('form'); if (f) f.oninput = () => LS.set('af.' + CODE, Object.fromEntries(new FormData(f)));
}
ACT.fSend = async o => {
  const r = readRoster(o.mem); if (r.bad.length) throw new Error(`부원 명단에서 이 줄을 고쳐 주세요: ${r.bad[0]}`); const mon = readMon(o); if (!Object.keys(mon).length) throw new Error('월별 계획을 한 달이라도 써 주세요.');
  const id = rid(12), ck = newKey(), v = Object.fromEntries(['name', 'lno', 'lname', 'tea', 'ras', 'when', 'place', 'plan', 'mem'].map(k => [k, o[k].trim()])); await patch('apply/' + id, { s: await seal(T.meta.pub, { ...v, mon, ck }), at: NOW }); LS.set('ap.' + CODE, [...(LS.get('ap.' + CODE) || []), { id, ck, name: v.name }]); LS.del('af.' + CODE); await vForm(); scrollTo(0, 0); toast('신청했습니다.');
};
