/* 학급 선거 앱 · 학생 태블릿 (#j=입장번호) */
'use strict';
const STAMP = '<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><g fill="none" stroke="#c42b20" stroke-width="4"><circle cx="24" cy="24" r="19"/><path d="M21 12V36M21 21L31 27" stroke-linecap="round"/></g></svg>';
async function student(code) {
  const app = $('#app'), key = 'me.' + code; let L = LS.get(key, { a: [], i: 0 }), P = null, V = null, O = null, pick = null, was = '', busy = false, form = false, said = false, bad = 0;
  const keep = () => LS.set(key, L), use = i => { L.i = i; const m = L.a[i]; V = m ? new Voter(code, m, keep) : null; O = null; pick = null; was = ''; said = false; form = !V; keep(); };
  app.innerHTML = `<main class="stu"><div class="ft">${LOGO}<span id="who"></span></div><section class="tab" id="tb" aria-live="polite"><p>여는 중입니다</p></section>${FOOT}</main>`;
  const tb = $('#tb'), show = (k, h, on) => { const m = V && V.me; $('#who').innerHTML = m ? `<button class="lnk" id="sw">${esc(m.no)} ${esc(m.nm)}</button>` : ''; if (m) $('#sw').onclick = people; if (was === k) return; was = k; tb.className = 'tab' + (/^cnt|^end/.test(k) ? ' bdm' : ''); tb.innerHTML = h; if (on) on(); };
  const waitBox = (t, s, say, c = 'bob') => `<div class="wait">${kkum(say, c)}<h2>${t}</h2><p>${s}</p></div>`;
  async function people() {
    const v = await box(`<h2>이 태블릿을 쓰는 학생</h2><p>태블릿이 모자랄 때만 함께 씁니다.</p><div class="col">${L.a.map((m, i) => `<button class="btn" value="${i + 1}">${esc(m.no)} ${esc(m.nm)}${i === L.i ? ' (지금)' : ''}</button>`).join('')}<button class="btn" value="n">다른 학생 입장</button></div><div class="row end"><button class="btn pri" value="">닫기</button></div>`);
    if (v === 'n') { use(-1); draw(); } else if (v) { use(v - 1); tick(); }
  }
  function joinForm() {
    show('form', `<h2>${esc(P.ti)} ${esc(P.head || '학급 임원 선거')}</h2>${O && O.ok === 'n' ? '<p class="warn">승인되지 않았습니다. 쓴 내용을 확인하고 다시 보내 주세요.</p>' : ''}<form id="jf">${P.who === 'adult' ? '' : '<label class="f">학번<input id="no" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="예: 10208" required></label>'}<label class="f">이름<input id="nm" autocomplete="off" maxlength="10" required></label><button class="go">입장 신청</button></form>${kkum('선생님이 승인하면 투표권이 생겨요')}`, () => {
      $('#jf').onsubmit = async e => {
        e.preventDefault(); if (busy) return; const adult = P.who === 'adult', no = adult ? '' : $('#no').value.replace(/\D/g, ''), nm = $('#nm').value.replace(/\s/g, ''); if (!(adult || no) || nm.length < 2) return toast(adult ? '이름을 써 주세요' : '학번과 이름을 모두 써 주세요');
        busy = true; $('.go', tb).disabled = true;
        try { let me; const v = await Voter.join(code, P, no, nm, () => { if (me) keep(); }); me = v.me; const i = L.a.findIndex(m => m.no === no && (no || m.nm === nm)); if (i >= 0) L.a[i] = me; else L.a.push(me); use(i >= 0 ? i : L.a.length - 1); } catch (x) { toast(x.message); $('.go', tb).disabled = false; }
        busy = false; draw();
      };
    });
  }
  function ballot() {
    const R = P.R, o = R.yn ? [{ n: '찬성', s: '' }, { n: '반대', s: '' }] : R.c;
    show('b' + P.rn, `<h2 class="ct">${esc(R.t)} 투표용지</h2>${R.yn ? `<p class="ct"><b>${esc(R.c[0].n)}</b> ${esc(R.c[0].s || '')}</p>` : ''}<div class="bal">${o.map((c, i) => `<button type="button" data-c="${i}" aria-pressed="false"><span class="g">${i + 1}</span><span class="n"><b>${esc(c.n)}</b>${esc(c.s || '')}</span><span class="s"></span></button>`).join('')}</div><button class="go" id="put" disabled>이름 옆 칸에 도장을 찍으세요</button><button class="gi" id="ab">기권하고 넣기</button>`, () => {
      const set = c => { pick = c; $$('[data-c]', tb).forEach(b => { const y = +b.dataset.c === c; b.setAttribute('aria-pressed', y); $('.s', b).innerHTML = y ? STAMP : ''; }); $('#put').disabled = c == null; $('#put').textContent = c == null ? '이름 옆 칸에 도장을 찍으세요' : '투표함에 넣기'; };
      set(null); $$('[data-c]', tb).forEach(b => b.onclick = () => busy || set(+b.dataset.c));
      const put = async c => {
        if (busy) return; busy = true; const rn = P.rn; $('#put').disabled = true; $('#put').textContent = '넣는 중입니다';
        try { const q = await api(ROOM(code) + '/p'); if (!q || q.st !== 'vote' || q.rn !== rn) { P = q ? fix(q) : P; toast('투표가 이미 마감되었습니다'); } else { await V.vote(rn, c); pick = null; } } catch (x) { toast(x.message); $('#put').disabled = false; $('#put').textContent = '다시 넣기'; }
        busy = false; draw();
      };
      $('#put').onclick = () => pick != null && put(pick); $('#ab').onclick = async () => { if (!busy && await ask('기권할까요?', '누구에게도 표를 주지 않고 투표를 마칩니다.', '기권')) put(-1); };
    });
  }
  function draw() {
    if (!P) return show('none', waitBox('열린 선거가 없습니다', '선생님이 알려 준 링크나 입장 번호를 다시 확인해 주세요.', ''));
    if (P.st === 'end') { show('end', `<div class="board">${boardHTML(P, 'stu')}</div>`); return; }
    if (form || !V) return joinForm();
    const ok = O && O.ok;
    if (ok === 'n') { form = true; return joinForm(); }
    if (P.st === 'count') { show('cnt' + JSON.stringify([P.rn, P.sh]), `<div class="board">${boardHTML(P, 'stu')}</div>`); return; }
    if (ok !== 'y') return show('wait', waitBox('승인을 기다리고 있어요', '선생님이 승인하면 화면이 저절로 바뀝니다.', '조금만 기다려요'));
    if (P.st === 'vote') {
      const m = V.me; if (m.done[P.rn]) return show('done' + P.rn, waitBox('투표함에 넣었습니다', '누구를 골랐는지는 이 태블릿에도 남지 않습니다. 개표를 기다려 주세요.', '소중한 한 표!'));
      if (m.hold[P.rn] && m.hold[P.rn].s) return ballot();
      return show('tk' + P.rn, waitBox('투표용지를 받고 있어요', '잠시만 기다려 주세요.', '곧 나와요'));
    }
    if (O.c && !said) return show('cand', `<h2>후보가 되었습니다</h2><p>친구들 투표용지에 보일 공약 한 줄을 써 주세요. 쓰지 않아도 됩니다.</p><form id="sf"><label class="f">공약 한 줄<input id="sy" maxlength="40" autocomplete="off"></label><button class="go">보내기</button></form>${kkum('응원할게요!')}`, () => { $('#sf').onsubmit = async e => { e.preventDefault(); const s = $('#sy').value.trim(); if (!s) return toast('공약을 한 줄 써 주세요'); $('.go', tb).disabled = true; try { await V.say(s); said = true; } catch (x) { toast(x.message); $('.go', tb).disabled = false; } draw(); }; });
    show('ok' + (said ? 1 : 0), waitBox(said ? '공약을 보냈습니다' : '투표권을 받았습니다', '선생님이 투표를 시작하면 투표용지가 나타납니다.', '준비 완료!'));
  }
  let run = 0;
  async function tick() {
    if (run) return; run = 1;
    try {
      const p = await api(ROOM(code) + '/p'); P = p ? fix(p) : null; if (P) P.code = code; bad = 0;
      const v = V; if (P && v && !form && (P.st === 'lobby' || P.st === 'vote') && !v.me.done[P.rn || '']) {
        const has = P.st === 'vote' && v.me.hold[P.rn] && v.me.hold[P.rn].s;
        if (!has) { const o = await v.out(); if (v === V) { O = o; if (o && o.ok === 'y' && P.st === 'vote' && await v.ticket(P.rn, o)) O = o; } } else if (!O) O = { ok: 'y' };
      } else if (P && v && !O && P.st === 'vote') O = { ok: 'y' };
      if (!busy) draw();
    } catch (e) { if (++bad === 3) toast(e.message); }
    run = 0;
  }
  use(L.a.length ? Math.max(0, Math.min(L.i, L.a.length - 1)) : -1);
  for (; ;) { if (!document.hidden) await tick(); await wait(P && P.st === 'count' ? 800 : !P || P.st === 'end' ? 5000 : 1500 + dice(500)); }
}
