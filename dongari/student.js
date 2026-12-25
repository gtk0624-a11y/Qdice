/* 동아리줍줍: 학생, 부장, 태블릿, 신청서 화면 */
const U = { cid: '', ck: '', key: null, c: null, mem: [], cal: {}, ses: {}, own: {}, me: null, sk: null, sid: '', rep: {}, tab: null, subm: {} };
async function openStu(cid, ck) {
  U.cid = cid; U.ck = ck; U.key = await impK(ck); const [pub, cal, c, ses] = await Promise.all([get('meta/pub'), get('cal'), get('clubs/' + cid), get('ses/' + cid)]);
  if (!pub || !c) throw new Error('동아리를 찾지 못했습니다. QR을 다시 찍어 주세요.'); U.pub = pub; U.cal = cal || {}; U.c = await dec(U.key, c.i); U.mem = await dec(U.key, c.m); await setSes(ses);
}
async function setSes(raw) { const o = {}; for (const [id, s] of Object.entries(raw || {})) o[id] = { i: await decOr(U.key, s.i, null), r: await decOr(U.key, s.r, null), ret: await decOr(U.key, s.ret, ''), tk: await decOr(U.key, s.tk, ''), st: s.st || '' }; U.ses = o; }
const uSes = () => mergeSes(U.c.type, U.cal, U.ses).filter(x => stOf(x) !== 'skip' && (!U.me || inOn(U.me, x.d)));
const lead = () => U.c.type === 'z' && !!U.me?.role;
const meK = () => `me.${CODE}.${U.cid}`;
async function stuIn(m, pin, isNew) {
  const b = un64(await bits(pin, [CODE, U.cid, m.id, U.ck].join('|'))), v = b64(b.slice(32)), s = await get(`pins/${U.cid}/${m.id}`);
  if (isNew) { if (s) throw new Error('이미 개인번호를 정한 학생입니다. 잊었으면 지도 선생님께 말하세요.'); await req('PUT', `pins/${U.cid}/${m.id}`, v); } else if (s !== v) return false;
  U.me = m; U.sk = await impK(b64(b.slice(0, 32))); LS.set(meK(), { mid: m.id, pin }); await loadOwn(); return true;
}
async function loadOwn() { const r = await get(`own/${U.cid}/${U.me.id}`) || {}, o = {}; for (const s in r) o[s] = r[s] === 1 ? { tab: 1 } : await decOr(U.sk, r[s], { tab: 1 }); U.own = o; }
const uTop = (r = '') => `<header class="top"><span class="fd">${E(U.c.name)}</span>${r}</header>`;

function vLogin(step = {}) {
  $('#app').innerHTML = `${uTop()}<main class="w nar">${CODE === 'DEMO' ? '<p class="say">연습판입니다. 학번 20211, 개인번호 1234로 들어가 보세요. 부장은 30105, 1234입니다.</p>' : ''}<div class="box">${step.m ? `<h2>${step.fresh ? '개인번호 정하기' : '개인번호'}</h2><p style="margin-top:8px">${E(step.m.name)} 학생${step.fresh ? ', 처음 들어왔습니다. 외우기 쉬운 숫자 네 자리를 정하세요. 다음부터 이 번호로 들어옵니다.' : ''}</p><form data-f="uPin"><label class="f">숫자 네 자리<input name="p" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off" autofocus></label>${step.fresh ? '<label class="f">한 번 더<input name="q" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off"></label>' : ''}<button class="b p big w100" style="margin-top:14px">들어가기</button></form><button class="b s" data-a="uBack" style="margin-top:12px">학번 다시 쓰기</button>` : `<h2>학번을 쓰세요</h2><form data-f="uNo"><label class="f">학번<input name="no" inputmode="numeric" pattern="[0-9]{4,5}" required placeholder="20211" autocomplete="off"></label><button class="b p big w100" style="margin-top:14px">다음</button></form>`}</div></main>`; U.step = step;
}
ACT.uNo = async o => { const m = U.mem.find(x => x.no === o.no && !x.to); if (!m) throw new Error('이 동아리 명단에 없는 학번입니다. 지도 선생님께 말하세요.'); vLogin({ m, fresh: !await get(`pins/${U.cid}/${m.id}`) }); $('input')?.focus(); };
ACT.uPin = async o => { const s = U.step; if (s.fresh && o.p !== o.q) throw new Error('두 번호가 다릅니다. 다시 써 주세요.'); if (!await stuIn(s.m, o.p, s.fresh)) throw new Error('개인번호가 다릅니다. 잊었으면 지도 선생님께 말하세요.'); paint = vStu; paint(); };
ACT.uBack = async () => vLogin(); ACT.uOut = async () => { LS.del(meK()); U.me = null; U.own = {}; U.sid = ''; paint = () => { }; vLogin(); };

const drK = sid => `dr.${CODE}.${U.cid}.${U.me?.id}.${sid}`;
function vStu() {
  const L = uSes(), td = today(), op = L.filter(x => x.d <= td && stOf(x) !== 'done').reverse(), z = U.c.type === 'z', need = op.filter(x => !U.own[x.id]);
  const x = op.find(y => y.id === U.sid) || need[0] || op[0]; U.sid = x?.id || ''; const nx = L.find(y => y.d > td), d = x && (LS.get(drK(x.id)) || U.own[x.id]) || {}, sent = x && U.own[x.id];
  const his = L.filter(y => y.d <= td && (U.own[y.id] || stOf(y) === 'done')).reverse();
  $('#app').innerHTML = `${uTop(`<span>${U.me.no} ${E(U.me.name)}${U.me.role ? ' ' + E(U.me.role) : ''}</span><button class="q" data-a="uOut">나가기</button>`)}<main class="w nar">${lead() ? leadBox(op) : ''}
${x ? `<div class="box"><h2>${z ? '내 소감' : '활동 기록'}</h2>${op.length > 1 ? `<div class="row" style="margin-top:10px" role="group" aria-label="날짜">${op.map(y => `<button class="b s ${y === x ? 'p' : ''}" data-a="uDay" data-id="${y.id}">${dS(y.d)}${U.own[y.id] ? ' 냄' : ''}</button>`).join('')}</div>` : ''}<p class="mut" style="margin:10px 0 0">${dL(x.d)} ${E(x.p)}</p>${sent?.tab ? '<p class="say">태블릿에서 이미 냈습니다. 새로 쓰면 앞 글을 대신합니다.</p>' : ''}<form data-f="uSend">${fields(z, d)}<button class="b r big w100" style="margin-top:14px">${sent ? '고쳐서 다시 내기' : '내기'}</button></form>${sent ? '<p class="mut" style="margin-top:10px">냈습니다. 선생님이 일지를 완성하기 전까지 고칠 수 있습니다.</p>' : ''}</div>` : `<div class="box"><h2>지금은 쓸 기록이 없습니다</h2><p style="margin-top:8px">${nx ? `다음 활동은 ${dL(nx.d)} ${E(nx.p)}입니다.` : z ? '부장이 활동을 시작하면 여기에 소감 칸이 열립니다.' : '활동일이 되면 여기에 쓰는 칸이 열립니다.'}</p><button class="b s" data-a="uRe">새로 고침</button></div>`}
${his.length ? `<div class="box"><h3>내가 쓴 기록 ${his.length}일</h3>${his.map(y => { const o = U.own[y.id]; return `<div style="border-top:1px solid var(--line);padding:10px 0"><b>${dS(y.d)}</b> ${o ? (o.tab ? '<span class="mut">태블릿에서 냈습니다.</span>' : `${E(o.a)} <span class="mut">${E(o.b)}</span>`) : '<span class="mut">쓰지 않았습니다.</span>'}</div>`; }).join('')}</div>` : ''}</main>`;
}
const fields = (z, d) => `${z ? '' : `<label class="f">오늘 한 일<textarea name="a" id="ua" data-i="uDr" rows="3" maxlength="300" required placeholder="예: 영화 속 명대사를 골라 퀴즈로 만들었다.">${E(d.a)}</textarea></label>`}<label class="f">활동 소감문<textarea name="b" id="ub" data-i="uDr" rows="3" maxlength="300" ${z ? 'required' : ''} placeholder="한 줄이면 됩니다.">${E(d.b)}</textarea></label>`;
INP.uDr = async () => { if (U.me) LS.set(drK(U.sid), { a: $('#ua')?.value || '', b: $('#ub').value }); };
ACT.uDay = async b => { U.sid = b.dataset.id; paint(); };
ACT.uRe = async () => { await setSes(await get('ses/' + U.cid)); U.cal = await get('cal') || {}; paint(); };
async function sendEnt(sid, mid, o, own) {
  const st = await get(`ses/${U.cid}/${sid}/st`); if (st === 'done') throw new Error('선생님이 이미 일지를 완성했습니다. 더 쓸 말이 있으면 선생님께 말하세요.');
  await patch('', { [`ent/${U.cid}/${sid}/${mid}`]: { s: await seal(U.pub, o), at: NOW }, [`own/${U.cid}/${mid}/${sid}`]: own, [`ses/${U.cid}/${sid}/n`]: NOW });
}
ACT.uSend = async o => { const v = { a: (o.a || '').trim(), b: (o.b || '').trim() }; if (!v.a && !v.b) throw new Error('한 줄이라도 써 주세요.'); await sendEnt(U.sid, U.me.id, v, await enc(U.sk, v)); U.own[U.sid] = v; LS.del(drK(U.sid)); document.activeElement?.blur(); later = false; paint(); toast('냈습니다.'); };

/* ---------- 부장 ---------- */
const rpK = sid => `rp.${CODE}.${U.cid}.${sid}`;
const rep = x => U.rep[x.id] = U.rep[x.id] || LS.get(rpK(x.id)) || { at: { ...(x.s?.r?.at || {}) }, body: x.s?.r?.body || '', next: x.s?.r?.next || '' };
function leadBox(op) {
  const go = op.filter(x => !stOf(x) || stOf(x) === 'ret'), ok = op.filter(x => stOf(x) === 'sent'), ed = go.find(x => x.id === U.lid) || ok.find(x => x.id === U.lid) || go[0];
  return `<div class="box"><div class="row sp"><h2>부장 할 일</h2><button class="b s" data-a="lNew">${op.some(x => x.d === today()) ? '활동 하나 더' : '오늘 활동 시작'}</button></div>${ok.length ? `<p class="say">선생님 확인을 기다립니다: ${ok.map(x => `<button class="b s" data-a="lOpen" data-id="${x.id}">${dS(x.d)} 고치기</button>`).join(' ')}</p>` : ''}${ed ? leadForm(ed) : ok.length ? '' : '<p style="margin-top:10px">모이면 「오늘 활동 시작」을 누르세요. 그러면 부원 폰에 소감 칸이 열립니다.</p>'}</div>`;
}
function leadForm(x) { const r = rep(x), M = sortM(U.mem.filter(m => inOn(m, x.d))); return `<p style="margin:12px 0 0"><b>${dL(x.d)} ${E(x.p)}</b> <span class="mut">${E(x.place || U.c.place)}</span> <button class="b s" data-a="lTime" data-id="${x.id}">시간 고치기</button></p>${stOf(x) === 'ret' ? `<p class="ret"><b>선생님 말씀</b><br>${E(x.s.ret)}</p>` : ''}<p class="mut" style="margin:8px 0 0">안 온 부원만 누르세요.</p><div class="mem">${M.map(m => `<button type="button" class="a${r.at[m.id] || 0}" data-a="lAt" data-s="${x.id}" data-id="${m.id}"><span>${E(m.name)}</span><b>${AT[r.at[m.id] || 0]}</b></button>`).join('')}</div><form data-f="lSend"><input type="hidden" name="sid" value="${x.id}"><label class="f">활동 내용<textarea name="body" id="lb" data-i="lDr" data-s="${x.id}" rows="4" maxlength="800" required placeholder="무엇을 어떻게 했는지 두세 줄로 쓰세요.">${E(r.body)}</textarea></label><label class="f">다음 활동<input name="next" id="ln" data-i="lDr" data-s="${x.id}" maxlength="100" value="${E(r.next)}"></label><button class="b r big w100" style="margin-top:14px">선생님께 보내기</button></form>`; }
ACT.lOpen = async b => { U.lid = b.dataset.id; paint(); };
ACT.lAt = async b => { const s = b.dataset.s, r = U.rep[s]; r.at[b.dataset.id] = ((r.at[b.dataset.id] || 0) + 1) % 4; LS.set(rpK(s), r); paint(); };
INP.lDr = async el => { const s = el.dataset.s, r = U.rep[s]; r.body = $('#lb').value; r.next = $('#ln').value; LS.set(rpK(s), r); };
async function lSave(id, i, q) { const o = await ask(`<h2>${q}</h2>${timeF({ type: 'z', place: i?.place || U.c.place }, i?.d || today())}`, '확인'); if (!o) return; const v = readTime({ type: 'z' }, o, 0); if (v.d > today()) throw new Error('앞으로 할 활동은 그날 시작하세요.'); await patch(`ses/${U.cid}/${id}`, { i: await enc(U.key, v), n: NOW }); await setSes(await get('ses/' + U.cid)); U.lid = id; paint(); return true; }
ACT.lNew = async () => { if (await lSave(rid(8), null, '활동 시작')) toast('시작했습니다. 부원 폰에 소감 칸이 열렸습니다.'); };
ACT.lTime = async b => { await lSave(b.dataset.id, U.ses[b.dataset.id].i, '시간 고치기'); };
ACT.lSend = async o => { const s = o.sid, r = { at: U.rep[s].at, body: o.body.trim(), next: o.next.trim() }; if (await get(`ses/${U.cid}/${s}/st`) === 'done') throw new Error('선생님이 이미 일지를 완성했습니다.'); await patch(`ses/${U.cid}/${s}`, { r: await enc(U.key, r), st: 'sent', n: NOW }); LS.del(rpK(s)); delete U.rep[s]; U.lid = ''; await setSes(await get('ses/' + U.cid)); document.activeElement?.blur(); later = false; paint(); scrollTo(0, 0); toast('선생님께 보냈습니다.'); };
/* 부장이 시작하거나 선생님이 돌려보내면 화면에 나타난다 */
setInterval(async () => { if (document.hidden || !U.me || paint !== vStu || busy) return; try { const raw = await get('ses/' + U.cid), k = JSON.stringify(raw); if (k !== U.raw) { U.raw = k; await setSes(raw); if (paint === vStu) repaint(); } } catch { } }, 15000);

/* ---------- 태블릿 돌려쓰기 ---------- */
async function openTab(sid, tk) {
  const x = mergeSes(U.c.type, U.cal, U.ses).find(y => y.id === sid); if (!x || !U.ses[sid] || U.ses[sid].tk !== tk) throw new Error('태블릿 주소가 바뀌었습니다. 선생님 화면의 QR을 다시 찍어 주세요.');
  if (x.d !== today()) throw new Error('태블릿 돌려쓰기는 활동한 날에만 열립니다.'); U.sid = sid; U.x = x; await tabSub(); paint = vTab; paint(); setInterval(async () => { if (document.hidden || U.tab) return; try { await tabSub(); if (!U.tab) paint(); } catch { } }, 10000);
}
const tabSub = async () => { U.subm = await get(`ent/${U.cid}/${U.sid}`) || {}; };
function vTab() {
  const x = U.x, M = sortM(U.mem.filter(m => inOn(m, x.d))), m = U.tab, z = U.c.type === 'z';
  $('#app').innerHTML = `${uTop(`<span>${dL(x.d)} ${E(x.p)}</span>`)}<main class="w" style="max-width:820px">${m ? `<div class="box"><h2>${E(m.name)}</h2><form data-f="tSend">${fields(z, {})}<button class="b r big w100" style="margin-top:14px">내고 다음 사람에게 넘기기</button></form><button class="b s" data-a="tBack" style="margin-top:12px">내 이름이 아닙니다</button></div>` : `<h2>자기 이름을 누르세요</h2><p class="mut">${M.filter(k => U.subm[k.id]).length}명 / ${M.length}명 냈습니다.</p><div class="mem" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${M.map(k => `<button style="min-height:64px;font-size:18px" class="${U.subm[k.id] ? 'ok' : ''}" data-a="tPick" data-id="${k.id}"><span>${E(k.name)}</span><b>${U.subm[k.id] ? '냄' : ''}</b></button>`).join('')}</div>`}</main>`;
}
ACT.tPick = async b => { const m = U.mem.find(k => k.id === b.dataset.id); if (U.subm[m.id] && !await ask(`<h3>${E(m.name)} 학생은 이미 냈습니다</h3><p>새로 쓰면 앞 글을 대신합니다.</p>`, '새로 쓰기')) return; U.tab = m; paint(); $('textarea').focus(); };
ACT.tBack = async () => { U.tab = null; paint(); };
ACT.tSend = async o => { const v = { a: (o.a || '').trim(), b: (o.b || '').trim() }; if (!v.a && !v.b) throw new Error('한 줄이라도 써 주세요.'); await sendEnt(U.sid, U.tab.id, v, 1); U.subm[U.tab.id] = 1; const n = U.tab.name; U.tab = null; paint(); scrollTo(0, 0); toast(`${n} 학생이 냈습니다. 다음 사람에게 넘겨 주세요.`); };

/* ---------- 자율동아리 신청서 ---------- */
async function vForm() {
  const m = await get('meta'); if (!m) throw new Error('신청 주소를 찾지 못했습니다.'); U.pub = m.pub; const mineA = LS.get('ap.' + CODE) || [];
  const st = await Promise.all(mineA.map(async a => { const r = await get('apply/' + a.id); return { ...a, st: r ? r.st || '' : 'x', m: r?.m ? await decOr(await impK(a.ck), r.m, {}) : {} }; }));
  $('#app').innerHTML = `<header class="top"><span class="fd">자율동아리 신청</span><span>${E(m.name)}</span></header><main class="w nar">${st.map(a => `<div class="box"><h3>${E(a.name)}</h3>${a.st === 'ok' ? `<p>승인되었습니다. 부원들에게 아래 링크를 보내세요.</p><div class="row"><a class="b p" href="${E(a.m.u)}" target="_blank">동아리 열기</a><button class="b" data-a="fCopy" data-u="${E(a.m.u)}">부원에게 보낼 링크 복사</button></div>` : a.st === 'no' ? `<p class="ret">선생님 말씀: ${E(a.m.t)}</p><p>고쳐서 다시 신청하세요.</p>` : a.st === 'x' ? '<p class="mut">지워진 신청입니다.</p>' : '<p>선생님이 보고 있습니다. 이 화면을 다시 열면 결과가 나옵니다.</p>'}</div>`).join('')}${m.cfg?.apply ? `<form class="box" data-f="fSend"><h2>신청서</h2><label class="f">동아리 이름<input name="name" required maxlength="20"></label><div class="g2"><label class="f">대표 학번<input name="lno" required inputmode="numeric" pattern="[0-9]{4,5}"></label><label class="f">대표 이름<input name="lname" required maxlength="10"></label></div><label class="f">지도해 주실 선생님<input name="tea" required maxlength="20"></label><p class="mut">먼저 찾아뵙고 허락을 받은 뒤 쓰세요.</p><label class="f">영역<select name="ras"><option value="">고르지 않음</option>${Object.entries(RAS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><div class="g2"><label class="f">모이는 때<input name="when" required maxlength="40" placeholder="목요일 방과 후"></label><label class="f">모이는 곳<input name="place" required maxlength="30"></label></div><label class="f">하려는 활동<textarea name="plan" rows="5" required maxlength="800" placeholder="무엇을 할지, 한 해 동안 어떤 순서로 할지 쓰세요."></textarea></label><label class="f">부원 (한 줄에 한 명, 대표도 함께)<textarea name="mem" rows="6" required placeholder="30105 강민재&#10;30112 신유나"></textarea></label><button class="b r big w100" style="margin-top:14px">신청하기</button></form>` : '<p class="box">지금은 신청 기간이 아닙니다.</p>'}</main>`;
}
ACT.fCopy = async b => copy('우리 동아리 활동 기록 링크입니다. 학번을 넣고 개인번호를 정하세요.\n' + b.dataset.u);
ACT.fSend = async (o) => { const r = readRoster(o.mem); if (r.bad.length) throw new Error(`부원 명단에서 이 줄을 고쳐 주세요: ${r.bad[0]}`); const id = rid(12), ck = newKey(); await patch('apply/' + id, { s: await seal(U.pub, { ...o, ck }), at: NOW }); LS.set('ap.' + CODE, [...(LS.get('ap.' + CODE) || []), { id, ck, name: o.name }]); await vForm(); scrollTo(0, 0); toast('신청했습니다.'); };
