/* 참석줍줍 · 학부모 화면(회신 #e= #d=, 입구 서명 #g=)과 접수대(#w=) */

/* ── 서명 칸. 다 쓰면 여백을 잘라 작은 그림으로 돌려줍니다 ── */
function inkPad(c) {
  const r = c.getBoundingClientRect(), g = c.getContext('2d'); c.width = r.width * 2; c.height = r.height * 2; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1c39b5'; let on = false, n = 0, B = [1e9, 1e9, 0, 0];
  const at = e => { const q = c.getBoundingClientRect(), x = (e.clientX - q.left) * c.width / q.width, y = (e.clientY - q.top) * c.height / q.height; B = [Math.min(B[0], x), Math.min(B[1], y), Math.max(B[2], x), Math.max(B[3], y)]; return [x, y]; };
  c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...at(e)); }; c.onpointermove = e => { if (!on) return; g.lineTo(...at(e)); g.stroke(); n++; }; c.onpointerup = c.onpointercancel = () => { on = false; };
  return {
    clear() { g.clearRect(0, 0, c.width, c.height); n = 0; B = [1e9, 1e9, 0, 0]; },
    get() { if (n < 5 || (B[2] - B[0] < 24 && B[3] - B[1] < 24)) return ''; const x = Math.max(0, B[0] - 8), y = Math.max(0, B[1] - 8), w = Math.min(c.width, B[2] + 8) - x, h = Math.min(c.height, B[3] + 8) - y, k = Math.min(1, 300 / w, 120 / h), s = document.createElement('canvas'); s.width = Math.max(1, w * k); s.height = Math.max(1, h * k); s.getContext('2d').drawImage(c, x, y, w, h, 0, 0, s.width, s.height); return s.toDataURL('image/png'); }
  };
}
/* 서명 양식. 학부모 휴대폰과 접수대가 같이 씁니다. done(답) 이 끝나야 닫힙니다 */
function signForm(el, P, o, done) {
  const T = TY[P.ty], st = { rel: '' }, RL = ['어머니', '아버지', '조부모', '그 밖의 보호자'], etc = RL[3];
  el.innerHTML = `${T.staff ? '' : `${o.who ? `<p class="note b"><b>${esc(o.who)}</b> 학생의 보호자로 참석했음을 서명합니다.</p>` : ''}<p class="lb">학생과 어떤 사이인가요?</p><div class="yn">${RL.map(x => `<button type="button" data-rel="${x}" aria-pressed="false">${x}</button>`).join('')}</div><label class="f" id="sgrw" style="margin-top:10px" hidden>관계 (이모, 삼촌처럼 적어 주세요)<input id="sgr" maxlength="10" autocomplete="off"></label>`}
    ${P.nm && !T.staff ? `<label class="f">보호자 성함<input id="sgn" maxlength="20" autocomplete="${o.desk ? 'off' : 'name'}" value="${esc(o.nm || '')}"></label>` : ''}
    <div class="pad"><div class="row"><b>서명</b><button type="button" class="btn s" id="sgc">지우기</button></div><canvas id="sgv" aria-label="서명 칸"></canvas></div>
    <p class="note r" id="sge" role="alert" hidden></p><button type="button" class="btn pri big wide" id="sgo">서명 마치기</button>${o.desk ? '<p style="margin-top:10px"><button type="button" class="btn wide" id="sgp">종이 등록부에 서명하셨어요</button></p>' : ''}`;
  const pad = inkPad($('#sgv', el)), er = m => { const e = $('#sge', el); e.textContent = m; e.hidden = false; };
  $$('[data-rel]', el).forEach(b => b.onclick = () => { st.rel = b.dataset.rel; $('#sgrw', el).hidden = st.rel !== etc; $$('[data-rel]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#sgc', el).onclick = () => pad.clear(); let busy = false;
  const go = async pp => {
    if (busy) return; const nm = $('#sgn', el) ? $('#sgn', el).value.trim() : '', sg = pp ? '' : pad.get();
    if (!T.staff && !st.rel) return er('학생과의 관계를 골라 주세요.'); const rel = st.rel === etc ? $('#sgr', el).value.replace(/\s+/g, ' ').trim() || etc : st.rel; if ($('#sgn', el) && !nm) { $('#sgn', el).focus(); return er('성함을 적어 주세요.'); } if (!pp && !sg) return er('서명 칸에 손가락으로 서명해 주세요.');
    busy = true; const b = $('#sgo', el); b.disabled = true; b.textContent = '보내는 중';
    try { await done({ y: 's', rel, nm, sg, ...(pp ? { pp: 1 } : {}) }); } catch (x) { busy = false; b.disabled = false; b.textContent = '서명 마치기'; er('보내지 못했습니다. 서명은 그대로 있으니 인터넷 연결을 확인하고 다시 눌러 주세요.'); }
  };
  $('#sgo', el).onclick = () => go(); if ($('#sgp', el)) $('#sgp', el).onclick = () => go(1);
}

/* 학부모·교직원. L: {code, tok 학생 링크, gate 입구 표, ses 수업} */
async function parent(L) {
  const app = $('#app'), { code, gate, test } = L; let P, me = null, tok = L.tok || '', view = '';
  const page = h => { app.innerHTML = `<div class="wrap p">${h}${FOOT}</div>`; };
  const fail = e => { page(`<div class="card"><h2>${esc(e.message)}</h2><button class="btn pri" id="rel">다시 열기</button></div>`); $('#rel').onclick = () => location.reload(); };
  page('<p class="mu">여는 중입니다</p>');
  try { const a = /^[a-z0-9]{6,16}$/.test(code) && await api(ROOM(code) + '/pub'); P = a && JSON.parse(a.j); } catch (e) { return fail(e); }
  if (!P) return page('<div class="card"><h2>행사를 찾을 수 없습니다</h2><p>이미 끝났거나 QR이 잘못 읽혔습니다. 안내문의 QR을 다시 찍거나 학교에 문의해 주세요.</p></div>');
  const T = TY[P.ty], MK = `chamseok.${test ? 'try' : 'me'}.${code}`, SK = () => `chamseok.${test ? 'trysent' : 'sent'}.${code}.${tok}`; if (test) LS.del(MK); document.title = P.ti;
  if (gate && await sha(gate) !== P.gh) return page('<div class="card"><h2>지난 QR입니다</h2><p>입구에 붙은 새 QR을 찍어 주세요.</p></div>');
  await clock(code);
  let sent = {}; const keep = o => { sent = { ...sent, ...o }; LS.set(SK(), sent); };
  /* 학생 표시 열기. 명단에 없는 분은 이 휴대폰에 적어 둔 이름으로 */
  async function load() {
    const s = LS.get(MK, null); if (!tok && s) tok = s.k; if (!tok) return; sent = test ? {} : LS.get(SK(), {});
    if (s && s.k === tok && s.nm) { me = { ...P.gu, id: P.gu.id, w: s.nm, gg: s.gg, g0: 1 }; return; }
    if (!/^[a-z0-9]{6,16}$/.test(tok)) { tok = ''; return; }
    const n = await api(`${ROOM(code)}/n/${await sha(tok)}`); if (!n) { tok = ''; LS.del(MK); return; }
    try { me = await unlock(tok, 'who', n); LS.set(MK, { k: tok }); } catch (e) { tok = ''; }
  }
  try { await load(); } catch (e) { return fail(e); }
  const hd = () => `<div class="phd"><p>${esc(P.sc)}</p><h1>${esc(P.ti)}</h1><p class="who">${me ? `${esc(me.g0 ? (me.gg ? me.gg + ' ' : '') + me.w : me.w)}${T.staff ? ' 선생님' : ' 보호자님'}` : ''}</p><p>${esc(kwhen(P))}<br>${esc(P.pl)}</p></div>${test ? '<p class="note b"><b>연습 화면입니다.</b> 서명해도 등록부에 들어가지 않습니다.</p>' : ''}${DEMO ? '<p class="note b">체험판입니다. 이 브라우저의 현황판에만 들어갑니다.</p>' : ''}`;
  const sesOf = id => (P.ses || []).find(x => x.id === id), sesT = x => [x.t, x.n, x.pl].filter(Boolean).join(' · ');
  const swap = () => me ? `<p class="ctr"><button class="btn s" data-p="swap">${T.staff ? '다른 이름으로' : '다른 자녀 이름으로'}</button></p>` : '';
  const after = () => P.lk ? `<p><a class="btn pri wide" href="${esc(P.lk)}" target="_blank" rel="noopener">행사 자료 보기</a></p>` : '';
  function draw() {
    const w = test ? 0 : win(P), can = w === 0 && (gate || !P.gt), late = P.due < today(), begun = now() > tm(P.date, P.st), rv = T.rv && !late && !begun; document.body.scrollTop = 0;
    if (gate && w !== 0) view = view === 'reply' ? 'reply' : 'shut';
    if (!view) view = can ? 'sign' : rv ? 'reply' : 'shut';
    if (view === 'shut') {
      const t = w > 0 ? '행사가 끝났습니다' : gate ? '아직 서명을 받기 전입니다' : late && T.rv && !begun ? '회신 기간이 끝났습니다' : '입구에서 서명해 주세요';
      page(hd() + `<div class="card"><h2>${t}</h2><p>${w > 0 ? '관심을 가져 주셔서 고맙습니다.' : gate ? `서명은 ${esc(kday(P.date))} ${pad2(new Date(tm(P.date, P.st) - 18e5))}부터 열립니다. 그때 이 QR을 다시 찍어 주세요.` : `회신하지 않으셨어도 오실 수 있습니다. ${P.gt ? '당일 입구의 QR을 찍어 서명해 주세요.' : '당일 이 화면을 다시 열어 서명해 주세요.'}`}</p>${w > 0 ? after() : ''}${gate && rv ? '<button class="btn pri" data-p="toReply">참석 여부 미리 알리기</button>' : ''}</div>${w > 0 && P.fb && me ? fbBox() : ''}`); return;
    }
    if (!me) return who();
    view === 'sign' ? sign() : reply();
  }
  const pad2 = d => ktime(`${d.getHours()}:${pad(d.getMinutes())}`);

  /* ── 학생 찾기 ── */
  let pick = '', guest = !!T.any;
  function who() {
    const G = [...new Set((P.cls || []).map(c => c[0]))], flat = (P.cls || []).length < 2;
    if (guest) {
      page(hd() + `<section class="card"><h2>${T.staff ? '성함을 적어 주세요' : '학생 이름을 적어 주세요'}</h2><label class="f">${T.staff ? '성함' : '학생 이름'}<input id="gn" maxlength="20" autocomplete="off"></label><label class="f" style="margin-top:10px">${T.staff ? '소속이나 직위' : T.any ? '다니는 초등학교' : '학년 반'}<input id="gg" maxlength="20" autocomplete="off" placeholder="${T.staff ? '강사' : T.any ? '곡선초' : '2학년 3반'}"></label><p class="note r" id="ge" role="alert" hidden></p><button class="btn pri big wide" id="gb" style="margin-top:14px">다음</button>${T.any ? '' : '<p class="ctr"><button class="btn s" data-p="list">명단에서 찾기</button></p>'}</section>`);
      $('#gb').onclick = () => { const nm = $('#gn').value.replace(/\s+/g, ' ').trim(), gg = $('#gg').value.trim(); if (nm.length < 2 || (T.any && !gg)) { const e = $('#ge'); e.textContent = nm.length < 2 ? '이름을 적어 주세요.' : '초등학교 이름을 적어 주세요.'; e.hidden = false; return; } tok = rid(10); LS.set(MK, { k: tok, nm, gg }); me = { ...P.gu, w: nm, gg, g0: 1 }; sent = {}; draw(); scrollTo(0, 0); }; return;
    }
    page(hd() + `<section class="card"><h2>${T.staff ? '성함을 적어 주세요' : '어느 학생 보호자이신가요?'}</h2>${flat ? '' : G.map(g => `<p class="lb">${g ? g + '학년' : ''}</p><div class="chips">${P.cls.filter(c => c[0] === g).map(c => `<button class="chip" data-cl="${c.join()}" aria-pressed="${pick === c.join()}">${c[1]}반</button>`).join('')}</div>`).join('')}
      <label class="f">${T.staff ? '성함' : '학생 이름'}<input id="gn" maxlength="20" autocomplete="off"></label><label class="f" id="gnw" style="margin-top:10px" hidden>${T.staff ? '명단 순번' : '학생 번호'}<input id="gno" inputmode="numeric" maxlength="3"></label><p class="note r" id="ge" role="alert" hidden></p><button class="btn pri big wide" id="gb" style="margin-top:14px">다음</button><p class="ctr"><button class="btn s" data-p="guest">명단에 이름이 없어요</button></p></section>`);
    $('#gb').onclick = async () => {
      const e = $('#ge'), bad = m => { e.textContent = m; e.hidden = false; $('#gb').disabled = false; $('#gb').textContent = '다음'; }, nm = $('#gn').value, no = $('#gno').value.trim(), c = flat ? (P.cls[0] || [0, 0]) : pick.split(',').map(Number); e.hidden = true;
      if (!flat && !pick) return bad('학년과 반을 눌러 주세요.'); if (norm(nm).length < 2) return bad('이름을 적어 주세요.');
      $('#gb').disabled = true; $('#gb').textContent = '찾는 중';
      try {
        const q = await seek(code, c[0], c[1], nm, no), r = await api(`${ROOM(code)}/m/${q.id}`); if (!r) return bad(`${T.staff ? '' : '그 반에서 '}이름을 찾지 못했습니다. 다시 확인해 주세요.`);
        const o = await unlock(q.key, 'who', r); if (o.dup) { $('#gnw').hidden = false; $('#gno').focus(); return bad('같은 이름이 있습니다. 번호도 적어 주세요.'); }
        tok = o.k; LS.set(MK, { k: tok }); await load(); if (!me) throw new Error('이름을 여는 중에 문제가 생겼습니다. 다시 눌러 주세요.'); draw(); scrollTo(0, 0);
      } catch (x) { bad(x.message || '다시 눌러 주세요.'); }
    };
    $('#gn').onkeydown = $('#gno').onkeydown = x => { if (x.key === 'Enter') $('#gb').click(); };
  }
  /* 보내기 직전에 반 열쇠를 다시 받아, 그사이 담임 링크가 바뀌었어도 새 열쇠로 잠급니다 */
  async function put(o) { if (test) return; if (!me.g0) { const n = await api(`${ROOM(code)}/n/${await sha(tok)}`); if (n) me = await unlock(tok, 'who', n); } await post(code, me, { k: tok, ...(me.g0 ? { gn: me.w, gg: me.gg } : {}), ...o }); }

  /* ── 미리 회신 ── */
  let R = null;
  function reply() {
    const r = sent.r; if (r && !R) {
      page(hd() + `<div class="card done"><h2>회신을 받았습니다</h2><p class="big2">${r.go ? `갑니다${T.ses ? '' : ` · ${r.num}명`}` : '못 갑니다'}</p>${r.go && r.ses && r.ses.length ? `<p>${r.ses.map(i => sesOf(i)).filter(Boolean).map(x => esc(sesT(x))).join('<br>')}</p>` : ''}${!r.go && r.v && r.v.length ? '<p>안건 사전투표도 함께 받았습니다.</p>' : ''}<p class="mu">${r.go ? (P.gt ? '당일 입구의 QR을 찍어 서명해 주세요.' : '당일 이 화면을 다시 열어 서명해 주세요.') + ' ' : ''}${esc(kday(P.due))}까지 고칠 수 있습니다.</p><button class="btn" data-p="fix">회신 고치기</button></div>${swap()}`); return;
    }
    if (!R) R = { go: null, num: 1, ses: [], v: (P.ag || []).map(() => null), q: '' };
    page(hd() + `${P.msg ? `<p class="pre">${esc(P.msg)}</p>` : ''}<section class="card"><h2>오실 수 있나요?</h2><div class="yn"><button data-r="go" data-v="1" aria-pressed="${R.go === 1}">갑니다</button><button data-r="go" data-v="0" aria-pressed="${R.go === 0}">못 갑니다</button></div>
      ${R.go === 1 && P.ses && P.ses.length ? `<p class="lb">보러 갈 수업 (여러 개 고를 수 있습니다)</p><div class="stk">${P.ses.map(x => `<button data-r="ses" data-v="${x.id}" aria-pressed="${R.ses.includes(x.id)}">${esc(sesT(x))}</button>`).join('')}</div>` : R.go === 1 ? `<p class="lb">몇 분이 오시나요?</p><div class="yn four">${[1, 2, 3, 4].map(n => `<button data-r="num" data-v="${n}" aria-pressed="${R.num === n}">${n}명</button>`).join('')}</div>` : ''}
      ${R.go === 0 && P.ag && P.ag.length ? `<div class="ag"><h2>안건에 미리 투표하기</h2><p class="mu">못 오셔도 모든 안건에 투표하시면 총회에 출석한 것으로 셉니다. 투표하지 않고 회신만 하셔도 됩니다.</p>${P.ag.map((a, i) => `<p class="lb">${esc(a)}</p><div class="yn">${['찬성', '반대'].map((n, k) => `<button data-r="v${i}" data-v="${1 - k}" aria-pressed="${R.v[i] === 1 - k}">${n}</button>`).join('')}</div>`).join('')}</div>` : ''}
      ${P.q && R.go !== null ? `<label class="f" style="margin-top:14px">${esc(P.q)} (안 적으셔도 됩니다)<textarea id="qa" rows="3" maxlength="300">${esc(R.q)}</textarea></label>` : ''}</section>
      <p class="note r" id="er" role="alert" hidden></p><button class="btn pri big wide" id="send">회신하기</button><p class="mu sm" style="margin-top:10px">${esc(kday(P.due))}까지 회신해 주세요. 답은 이 휴대폰에서 잠근 뒤 보내며 학교 담당 선생님과 담임만 볼 수 있습니다.</p>${swap()}`);
    if ($('#qa')) $('#qa').oninput = e => { R.q = e.target.value; };
    $('#send').onclick = async e => {
      const b = e.target, er = m => { $('#er').textContent = m; $('#er').hidden = false; }; if (R.go === null) return er('「갑니다」와 「못 갑니다」 가운데 하나를 골라 주세요.'); if (R.go && P.ses && P.ses.length && !R.ses.length) return er('보러 갈 수업을 골라 주세요.');
      const v = R.go ? [] : R.v, some = v.some(x => x !== null), all = v.length && v.every(x => x !== null); if (some && !all) return er('안건마다 찬성이나 반대를 모두 골라 주세요.');
      b.disabled = true; b.textContent = '보내는 중'; const o = { y: 'r', go: R.go, num: R.go ? R.num : 0, ses: R.go ? R.ses : [], v: all ? v : [], q: R.q.trim() };
      try { await put(o); keep({ r: o }); R = null; draw(); scrollTo(0, 0); } catch (x) { b.disabled = false; b.textContent = '회신하기'; er('보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'); }
    };
  }

  /* ── 당일 서명 ── */
  let ses = L.ses || '', more = false;
  const fbBox = () => sent.f ? '' : `<section class="card" id="fb"><h2>${P.fb === 2 ? '오늘 어떠셨나요?' : '한 줄 소감'}</h2>${P.fb === 2 ? `<div class="yn five">${[1, 2, 3, 4, 5].map(n => `<button data-st="${n}" aria-pressed="false">${n}</button>`).join('')}</div><p class="mu sm">5점이 가장 만족입니다.</p>` : ''}<textarea id="fbt" rows="3" maxlength="300" aria-label="소감"></textarea><p class="mu sm">이름 없이 전해집니다.</p><button class="btn" data-p="fb">보내기</button></section>`;
  function sign() {
    if (P.ses && P.ses.length && !sesOf(ses)) { page(hd() + `<section class="card"><h2>어느 수업에 오셨나요?</h2><div class="stk">${P.ses.map(x => `<button data-p="ses" data-v="${x.id}">${esc(sesT(x))}</button>`).join('')}</div></section>`); return; }
    const mine = (sent.s || []).filter(x => (x.ses || '') === ses), S = sesOf(ses);
    if (mine.length && !more) {
      page(hd() + `<div class="card done"><div class="seal">서명<br>완료</div><h2>${test ? '연습을 마쳤습니다' : T.staff ? '서명이 등록부에 들어갔습니다' : '어서 오세요'}</h2>${test ? '<p>이 휴대폰에서 QR과 명단, 서명이 모두 잘 됩니다. 당일에도 이 순서 그대로입니다.</p>' : T.staff ? '' : `<p>${mine.map(x => esc(x.rel)).join(', ')} 서명이 등록부에 들어갔습니다.</p>`}${P.af ? `<p class="pre">${esc(P.af)}</p>` : ''}${after()}${T.staff ? '' : '<p><button class="btn" data-p="more">함께 온 분도 서명하기</button></p>'}</div>${P.fb ? fbBox() : ''}${swap()}`); return;
    }
    page(hd() + (S ? `<p class="note b"><b>${esc(sesT(S))}</b>${gate && L.ses ? '' : ' <button class="btn s" data-p="sesX">다른 수업</button>'}</p>` : '') + '<section class="card"><h2>참석 서명</h2><div id="sf"></div></section>' + swap());
    signForm($('#sf'), P, { who: me.g0 ? (me.gg ? me.gg + ' ' : '') + me.w : me.w, nm: more ? '' : LS.get('chamseok.name', '') }, async o => { await put({ ...o, ses, g: gate || '' }); if (o.nm && !more) LS.set('chamseok.name', o.nm); keep({ s: [...(sent.s || []), { rel: o.rel, ses }] }); more = false; draw(); scrollTo(0, 0); });
  }
  app.addEventListener('click', async e => {
    const c = e.target.closest('[data-cl]'); if (c) { pick = c.dataset.cl; $$('[data-cl]').forEach(b => b.setAttribute('aria-pressed', b === c)); return; }
    const s = e.target.closest('[data-st]'); if (s) { $$('[data-st]').forEach(b => b.setAttribute('aria-pressed', b === s)); return; }
    const r = e.target.closest('[data-r]'); if (r) { const k = r.dataset.r, v = r.dataset.v; if (k === 'ses') R.ses = R.ses.includes(v) ? R.ses.filter(x => x !== v) : [...R.ses, v]; else if (k[0] === 'v') R.v[+k.slice(1)] = +v; else R[k] = +v; const y = scrollY; reply(); scrollTo(0, y); return; }
    const p = e.target.closest('[data-p]'); if (!p) return; const a = p.dataset.p;
    if (a === 'swap') { LS.del(MK); tok = ''; me = null; sent = {}; R = null; more = false; pick = ''; guest = !!T.any; draw(); } if (a === 'guest') { guest = true; who(); } if (a === 'list') { guest = false; who(); }
    if (a === 'fix') { const q = sent.r; R = { go: q.go, num: q.num || 1, ses: q.ses || [], v: (P.ag || []).map((_, i) => (q.v || [])[i] ?? null), q: q.q || '' }; reply(); } if (a === 'toReply') { view = 'reply'; draw(); }
    if (a === 'more') { more = true; sign(); } if (a === 'ses') { ses = p.dataset.v; sign(); } if (a === 'sesX') { ses = ''; sign(); }
    if (a === 'fb') { const t = $('#fbt').value.trim(), z = $('[data-st][aria-pressed=true]'); if (!t && !z) return toast('소감을 적어 주세요'); p.disabled = true; try { if (!test) await post(code, P.gu, { y: 'f', n: z ? +z.dataset.st : 0, tx: t }); keep({ f: 1 }); $('#fb').innerHTML = '<h2>고맙습니다</h2><p>잘 전해졌습니다.</p>'; } catch (x) { p.disabled = false; toast(x.message); } }
  });
  draw();
}

/* ── 접수대. 학생을 골라 서명만 받습니다. 받은 서명은 이 화면에서 다시 볼 수 없습니다 ── */
async function desk(code, sec) {
  const app = $('#app'), page = h => { app.innerHTML = `<div class="wrap">${h}${FOOT}</div>`; }; let P, W, cl = null, ses = '', off = '';
  document.body.classList.add('desk');
  async function load() { const [a, b] = await Promise.all([api(ROOM(code) + '/pub'), api(ROOM(code) + '/w')]); P = a && JSON.parse(a.j); W = null; try { W = b && await unlock(sec, 'desk', b); } catch (e) { } }
  try { await load(); } catch (e) { page(`<div class="card"><h2>${esc(e.message)}</h2><button class="btn pri" id="rel">다시 열기</button></div>`); $('#rel').onclick = () => location.reload(); return; }
  if (!P || !W) return page('<div class="card"><h2>접수대를 열 수 없습니다</h2><p>행사가 정리되었거나 링크가 바뀌었습니다. 담당 선생님께 새 링크를 받아 주세요.</p></div>');
  document.title = '접수대 · ' + P.ti; await clock(code); const T = TY[P.ty], DK = 'chamseok.desk.' + code; let did = LS.get(DK, {});
  const key = (k) => k + '|' + ses, head = b => `<div class="top"><div class="tt"><h1>${esc(P.ti)} 접수대</h1><p class="mu">${esc(kwhen(P))} · ${esc(P.pl)}</p></div>${b || ''}</div>`;
  function list() {
    const w = win(P); if (T.any || W.cl.length === 1) cl = cl || W.cl[0];
    page(head() + (w ? `<p class="note r">${w < 0 ? '아직 서명을 받기 전입니다. 시작 30분 전부터 열립니다.' : '서명 시간이 끝났습니다.'} 담당 선생님이 현황판에서 「지금 열기」를 누르면 열립니다. <button class="btn s" data-d="re">다시 확인</button></p>` : '') +
      (P.ses && P.ses.length ? `<label class="f" style="margin-bottom:14px">수업<select id="dses">${P.ses.map(x => `<option value="${x.id}" ${x.id === ses ? 'selected' : ''}>${esc([x.t, x.n, x.pl].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>` : '') +
      (W.cl.length > 1 ? `<div class="chips cls">${W.cl.map(c => `<button class="chip" data-dc="${c.id}" aria-pressed="${cl === c}">${esc(clsOf(c))}</button>`).join('')}</div>` : '') +
      (cl ? `<div class="g">${cl.st.map(s => `<button data-dk="${s[0]}" class="${did[key(s[0])] ? 'ok' : ''}"><span>${cl.g ? s[1] + '번' : esc(s[3] || s[1])}</span>${esc(s[2])}<em>${did[key(s[0])] ? '서명함' : ''}</em></button>`).join('')}</div>` : T.any ? '' : '<p class="mu">반을 누르면 학생 이름이 나옵니다.</p>') + `<p style="margin-top:16px"><button class="btn ${T.any ? 'pri big' : ''}" data-d="guest">${T.any ? '새로 접수하기' : '명단에 없는 분'}</button></p>`);
    if ($('#dses')) { ses = $('#dses').value; $('#dses').onchange = e => { ses = e.target.value; list(); }; }
  }
  function form(c, s, g) {
    page(head('<button class="btn" data-d="back">그만두기</button>') + `<section class="card fm"><h2>${esc(whoOf(g ? { gu: 1 } : c, g || { n: s[1], nm: s[2] }))}${T.staff ? ' 선생님' : ' 보호자님'}</h2><div id="sf"></div></section>`); scrollTo(0, 0);
    signForm($('#sf'), P, { desk: 1, who: whoOf(g ? { gu: 1 } : c, g || { n: s[1], nm: s[2] }) }, async o => { const k = g ? rid(10) : s[0]; try { await post(code, c, { k, ...(g ? { gn: g.nm, gg: g.gg } : {}), ...o, ses, g: W.gate }); } catch (e) { throw e; } did[key(k)] = 1; LS.set(DK, did); if (W.cl.length > 1) cl = null; list(); toast('서명을 받았습니다'); });
  }
  app.addEventListener('click', async e => {
    const c = e.target.closest('[data-dc]'); if (c) { cl = W.cl.find(x => x.id === c.dataset.dc); return list(); }
    const b = e.target.closest('[data-dk]'); if (b) { if (win(P)) return toast('지금은 서명을 받지 않습니다'); try { await load(); } catch (x) { } if (!W) return location.reload(); cl = W.cl.find(x => x.st.some(s => s[0] === b.dataset.dk)); if (!cl) return list(); return form(cl, cl.st.find(s => s[0] === b.dataset.dk)); }
    const d = e.target.closest('[data-d]'); if (!d) return; const a = d.dataset.d; if (a === 'back') { cl = null; list(); } if (a === 're') { try { await load(); cl = null; list(); } catch (x) { toast(x.message); } }
    if (a === 'guest') { if (win(P)) return toast('지금은 서명을 받지 않습니다'); let g = {}; const v = await box(`<h2>${T.any ? '새로 접수하기' : '명단에 없는 분'}</h2><label class="f">${T.staff ? '성함' : '학생 이름'}<input id="dn" maxlength="20"></label><label class="f" style="margin-top:10px">${T.staff ? '소속이나 직위' : T.any ? '다니는 초등학교' : '학년 반'}<input id="dg" maxlength="20"></label><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">다음</button></div>`, x => x.addEventListener('click', () => { g = { nm: $('#dn', x).value.trim(), gg: $('#dg', x).value.trim() }; }, true)); if (!v) return; if (!g.nm) return toast('이름을 적어 주세요'); form(P.gu, null, g); }
  });
  list();
}
