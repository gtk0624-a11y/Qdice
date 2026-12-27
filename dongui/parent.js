/* 동의줍줍 · 학부모·학생 화면 (?d=코드&s=학생 QR) */
async function parent(code, tok) {
  const app = $('#app'), page = h => { app.innerHTML = `<div class="wrap p">${h}${FOOT}</div>`; };
  page('<p class="mu">여는 중입니다</p>'); document.body.classList.add('pv-parent');
  let P, me, h;
  try {
    if (!/^[a-z0-9]{6,16}$/.test(code) || !/^[a-z0-9]{6,16}$/.test(tok || '')) throw 0;
    h = await sha(tok); const [a, b] = await Promise.all([api(ROOM(code) + '/pub'), api(ROOM(code) + '/n/' + h)]); P = a && JSON.parse(a.j); me = b && await unlock(tok, 'who', b);
  } catch (e) { if (e && e.message && e.name === 'Error') { page(`<div class="card"><h2>${esc(e.message)}</h2><button class="btn pri" id="rel">다시 열기</button></div>`); $('#rel').onclick = () => location.reload(); return; } }
  if (!P || !me) { page(`<div class="card"><h2>동의서를 찾을 수 없습니다</h2><p>이미 끝났거나 QR이 잘못 읽혔습니다. 종이의 QR이나 문자의 링크를 다시 열거나 담임 선생님께 문의해 주세요.</p></div>`); return; }
  document.title = P.ti;
  const DK = `dongui.draft.${code}.${h}`, SK = `dongui.sent.${code}.${h}`; let sent = LS.get(SK, null), edit = false, busy = false;
  const S = { a: P.items.map(() => null), f: P.items.map(x => (x.f || []).map(() => '')), u: P.lv === 'e' ? 1 : P.lv === 'h' ? 0 : null, gn: '', gt: '', ss: '', gs: '' };
  try { const d = JSON.parse(sessionStorage.getItem(DK) || 'null'); if (d && d.a && d.a.length === S.a.length) Object.assign(S, d); } catch (e) { }
  const draft = () => { try { sessionStorage.setItem(DK, JSON.stringify({ a: S.a, f: S.f, u: S.u, gn: S.gn, gt: S.gt })); } catch (e) { } };
  const needS = () => P.sg === 's' || (P.sg === 'b' && S.u === 0), needG = () => P.sg !== 's';
  const over = () => P.shut || P.due < today();
  function draw(at) {
    const hd = `<div class="phd"><p>${esc(P.sc)}</p><h1>${esc(P.ti)}</h1><p class="who">${esc(me.w)}</p></div>`;
    const demo = DEMO ? '<p class="note b">체험판입니다. 내면 이 브라우저의 회수판에만 들어갑니다.</p>' : '';
    if (sent && !edit) {
      page(hd + `<div class="card done"><div class="seal">제출<br>완료</div><h2>잘 받았습니다</h2><p class="mu">${esc(when(sent.at))}에 냈습니다.</p><ul class="mine">${P.items.map((x, i) => `<li><span>${esc(x.t)}</span><b class="${sent.a[i] ? '' : 'n'}">${sent.a[i] ? YES(x) : NO(x)}</b></li>`).join('')}</ul>${over() ? '<p class="mu">기간이 끝나 고칠 수 없습니다. 바꿀 것이 있으면 담임 선생님께 말씀해 주세요.</p>' : `<p class="mu">${esc(kday(P.due))}까지 고쳐서 다시 낼 수 있습니다.</p><button class="btn" id="again">고쳐서 다시 내기</button>`}</div>${demo}`);
      const b = $('#again'); if (b) b.onclick = () => { edit = true; if (S.a.includes(null)) S.a = sent.a.slice(); draw(); scrollTo(0, 0); }; return;
    }
    if (over()) { page(hd + `<div class="card"><h2>제출 기간이 끝났습니다</h2><p>${esc(kfull(P.due))}까지 받았습니다. 종이에 써서 담임 선생님께 내 주세요.</p></div>`); return; }
    page(hd + demo + `<p class="due">${esc(kday(P.due))}까지 내 주세요</p>${P.mo ? `<p><a class="btn" href="${esc(P.mo)}" target="_blank" rel="noopener" lang="en">Other languages · 다른 나라 말로 읽기</a></p>` : ''}
    ${P.msg ? `<p>${esc(P.msg)}</p>` : ''}${P.b && P.b.length ? `<section class="card bodyt">${P.b.map(b => b.r ? `<div class="tbw"><table class="tb"><tr>${b.r.map(c => `<td>${esc(c)}</td>`).join('')}</tr></table></div>` : `<p>${esc(b.s)}</p>`).join('')}</section>` : ''}
    ${P.items.map((x, i) => `<section class="card q" id="q${i}"><h2>${esc(x.t)}</h2>${x.j === 3 ? '' : `<p class="tags">${x.z ? '<span class="tag r">민감정보</span>' : ''}<span class="tag">${x.o ? '선택' : '필수'}</span></p>`}<dl>${x.p ? `<dt>목적</dt><dd>${esc(x.p)}</dd>` : ''}${x.c && x.j !== 3 ? `<dt>항목</dt><dd>${esc(x.c)}</dd>` : ''}${x.k ? `<dt>보유 기간</dt><dd class="kp">${esc(x.k)}</dd>` : ''}${x.to ? `<dt>제공받는 곳</dt><dd class="kp">${esc(x.to)}</dd><dt>제공 목적</dt><dd class="kp">${esc(x.tp || '')}</dd><dt>그곳의 보유 기간</dt><dd class="kp">${esc(x.tk || '')}</dd>` : ''}</dl>${x.j === 3 && x.c ? `<p class="pre">${esc(x.c)}</p>` : ''}${x.no ? `<p class="mu sm">${esc(x.no)}</p>` : ''}
      <div class="yn ${x.j === 3 ? 'one' : ''}"><button type="button" data-q="${i}" data-v="1" aria-pressed="${S.a[i] === 1}">${x.j === 3 ? '확인했습니다' : x.j ? YES(x) : '동의함'}</button>${x.j === 3 ? '' : `<button type="button" class="n" data-q="${i}" data-v="0" aria-pressed="${S.a[i] === 0}">${NO(x)}</button>`}</div>
      ${(x.f || []).length ? `<div class="fs" ${S.a[i] === 1 ? '' : 'hidden'}>${x.f.map((f, j) => `<label class="f">${esc(f)}<input data-f="${i}.${j}" ${/연락처|번호|전화/.test(f) ? 'type="tel" autocomplete="tel"' : ''} maxlength="100" value="${esc(S.f[i][j])}"></label>`).join('')}</div>` : ''}</section>`).join('')}
    <section class="card" id="sg"><h2>서명</h2>${P.lv === 'm' && P.sg === 'b' ? `<p style="margin-bottom:6px">학생 나이</p><div class="yn" id="age"><button type="button" data-u="1" aria-pressed="${S.u === 1}">만 14세 미만</button><button type="button" data-u="0" aria-pressed="${S.u === 0}">만 14세 이상</button></div>` : ''}
      <div id="sgs"></div></section>
    <p class="note r" id="err" role="alert" hidden></p><button class="btn red big wide" id="send">${edit ? '고친 내용으로 내기' : '내기'}</button><p class="mu sm" style="margin-top:10px">답과 서명은 이 휴대폰에서 잠근 뒤 보내며 담임과 담당 선생님만 볼 수 있습니다.${P.items.every(x => x.j === 3) ? '' : ' 동의하지 않을 권리가 있고, 선택 항목은 동의하지 않아도 불이익이 없습니다.'}</p>`);
    signs();
    $('#send').onclick = send;
  }
  function signs() {
    const el = $('#sgs'); if (P.sg === 'b' && S.u === null) { el.innerHTML = '<p class="mu sm" style="margin:10px 0 0">학생 나이를 고르면 서명 칸이 나옵니다.</p>'; return; }
    const pad = (k, n) => `<div class="pad"><div class="row"><b>${n} 서명</b><button type="button" class="btn s" data-clr="${k}">지우기</button></div><canvas id="c_${k}" aria-label="${n} 서명 칸"></canvas></div>`;
    el.innerHTML = `${needS() ? pad('ss', '학생') : ''}${needG() ? `<div class="g2" style="margin-top:12px"><label class="f">보호자 이름<input id="gn" maxlength="20" autocomplete="name" value="${esc(S.gn)}"></label>${S.u === 1 ? `<label class="f">보호자 휴대전화<input id="gt" type="tel" maxlength="14" autocomplete="tel" value="${esc(S.gt)}"></label>` : ''}</div>${S.u === 1 ? '<p class="mu sm" style="margin:6px 0 0">만 14세 미만 학생은 보호자께 확인 문자를 보내 드립니다.</p>' : ''}${pad('gs', '보호자')}` : ''}`;
    if ($('#gn')) $('#gn').oninput = e => { S.gn = e.target.value; draft(); }; if ($('#gt')) $('#gt').oninput = e => { S.gt = e.target.value; draft(); };
    ['ss', 'gs'].forEach(k => ink(k)); $$('[data-clr]', el).forEach(b => b.onclick = () => { S[b.dataset.clr] = ''; ink(b.dataset.clr); });
  }
  function ink(k) {
    const c = $('#c_' + k); if (!c) return; const r = c.getBoundingClientRect(); c.width = r.width * 2; c.height = r.height * 2; const g = c.getContext('2d'); g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1c39b5'; let on = false, n = 0;
    if (S[k]) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, c.width, c.height); im.src = S[k]; n = 9; }
    const at = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) * c.width / q.width, (e.clientY - q.top) * c.height / q.height]; };
    c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...at(e)); }; c.onpointermove = e => { if (!on) return; g.lineTo(...at(e)); g.stroke(); n++; };
    c.onpointerup = c.onpointercancel = () => { if (!on) return; on = false; if (n > 4) { const s = document.createElement('canvas'); s.width = 320; s.height = Math.round(320 * c.height / c.width); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); S[k] = s.toDataURL('image/png'); } };
  }
  const tel = s => s.replace(/\D/g, '');
  async function send() {
    if (busy) return; const e = $('#err'), bad = (m, el) => { e.textContent = m; e.hidden = false; if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('miss'); setTimeout(() => el.classList.remove('miss'), 2500); } }; e.hidden = true;
    const i = S.a.indexOf(null); if (i >= 0) return bad(`「${P.items[i].t}」을 골라 주세요.`.replace(/([가-힣])」을/, (m, c) => (c.charCodeAt(0) - 44032) % 28 ? m : c + '」를'), $('#q' + i));
    for (let q = 0; q < P.items.length; q++) if (S.a[q] === 1) { const j = (P.items[q].f || []).findIndex((_, n) => !S.f[q][n].trim()); if (j >= 0) return bad(`${P.items[q].f[j]} 칸을 적어 주세요.`, $('#q' + q)); }
    if (P.sg === 'b' && S.u === null) return bad('학생 나이를 골라 주세요.', $('#sg')); if (needS() && !S.ss) return bad('학생 서명을 해 주세요.', $('#c_ss'));
    if (needG()) { if (!S.gn.trim()) return bad('보호자 이름을 적어 주세요.', $('#gn')); if (S.u === 1 && !/^01\d{8,9}$/.test(tel(S.gt))) return bad('보호자 휴대전화 번호를 확인해 주세요.', $('#gt')); if (!S.gs) return bad('보호자 서명을 해 주세요.', $('#c_gs')); }
    const b = $('#send'), t = b.textContent; busy = true; b.disabled = true; b.textContent = '보내는 중';
    try {
      const o = { k: tok, a: S.a, f: S.f.map((f, i) => S.a[i] === 1 ? f.map(x => x.trim()) : []), u: S.u, gn: needG() ? S.gn.trim() : '', gt: S.u === 1 && needG() ? tel(S.gt) : '', ss: needS() ? S.ss : '', gs: needG() ? S.gs : '' }, id = Date.now().toString(36) + rid(7);
      const nw = await api(ROOM(code) + '/n/' + h); if (nw) me = await unlock(tok, 'who', nw); /* 그사이 담임 링크를 새로 만들었으면 새 열쇠로 잠급니다 */
      await api(ROOM(code), 'PATCH', { [`r/${me.c}/${id}`]: { ...await seal(me, o), at: SV }, [`q/${id}`]: me.c });
      sent = { a: S.a.slice(), at: Date.now() }; LS.set(SK, sent); try { sessionStorage.removeItem(DK); } catch (x) { } S.ss = S.gs = ''; edit = false; busy = false; draw(); scrollTo(0, 0);
    } catch (x) { busy = false; b.disabled = false; b.textContent = t; bad('보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'); }
  }
  app.addEventListener('click', e => {
    const q = e.target.closest('[data-q]'); if (q) { const i = +q.dataset.q; S.a[i] = +q.dataset.v; $$(`[data-q="${i}"]`).forEach(b => b.setAttribute('aria-pressed', b === q)); const f = $(`#q${i} .fs`); if (f) f.hidden = S.a[i] !== 1; draft(); return; }
    const u = e.target.closest('[data-u]'); if (u) { S.u = +u.dataset.u; $$('[data-u]').forEach(b => b.setAttribute('aria-pressed', b === u)); draft(); signs(); }
  });
  app.addEventListener('input', e => { const f = e.target.dataset.f; if (f) { const [i, j] = f.split('.'); S.f[i][j] = e.target.value; draft(); } });
  draw();
}
