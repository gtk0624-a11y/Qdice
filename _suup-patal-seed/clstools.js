/* 🏫 교실 도구: 전광판 타이머 · 스톱워치 · 주사위 · 모둠 점수판 · 협동 온도계 (꿈송이가 함께 나옵니다)
   모두 이 기기 안에서만 동작. 점수판·온도계 값은 localStorage 'tf.cls' 에 저장(연동 대상 아님).
   열기: 🧰 도구 → 🏫 교실 도구, 또는 캘린더 위 검색창 옆 버튼. 고칠 곳: TABS(탭 목록), view*(각 화면). */
(() => {
  const K = 'tf.cls';
  let ST = { tab: 'timer', groups: 6, pts: [0, 0, 0, 0, 0, 0, 0, 0], tgt: 50, temp: 0, dice: 2 };
  try { Object.assign(ST, JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { }
  const keep = () => { try { localStorage.setItem(K, JSON.stringify({ groups: ST.groups, pts: ST.pts, tgt: ST.tgt, temp: ST.temp, dice: ST.dice })); } catch (e) { } };
  const TABS = [['timer', '⏱ 타이머'], ['watch', '🕒 스톱워치'], ['dice', '🎲 주사위'], ['score', '🏆 모둠 점수'], ['temp', '🌡 온도계']];
  const COL = ['#f4b6c2', '#f7c59f', '#f9e29c', '#b9dfb0', '#a8d8ea', '#c9b8e8', '#f0b8dc', '#b8e0d2'];
  let T = { left: 300, total: 300, run: false, h: 0, end: 0 }, W = { ms: 0, run: false, h: 0, t0: 0 }, D = { v: [1, 1, 1], roll: false };
  const pad = n => String(n).padStart(2, '0'), fmt = s => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));
  let ac; const beep = (n = 3) => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); const t = ac.currentTime + i * .45; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .35); o.start(t); o.stop(t + .4); } } catch (e) { } };
  const stopAll = () => { clearInterval(T.h); clearInterval(W.h); T.run = false; W.run = false; };
  const mas2 = (msg) => `<div class="cl-ks"><img src="${mas()}" alt="꿈송이">${msg ? `<span>${msg}</span>` : ''}</div>`;

  function viewTimer() {
    const q = [30, 60, 120, 180, 300, 600, 900, 1200, 1800, 2400];
    return `<div class="cl-main"><div class="cl-board ${T.left <= 10 && T.run ? 'hurry' : ''}"><div class="cl-big" id="clt">${fmt(T.left)}</div><div class="cl-bar"><i id="clb" style="width:${T.total ? Math.max(0, T.left / T.total * 100) : 0}%"></i></div></div></div>
    <div class="cl-side"><div class="cl-ctl"><button class="btn pri" data-c="tgo">${T.run ? '⏸ 멈춤' : '▶ 시작'}</button><button class="btn" data-c="trs">↺ 처음</button><button class="btn" data-c="tfs">⛶ 크게</button></div>
    <div class="cl-q">${q.map(s => `<button class="btn sm" data-c="tset" data-s="${s}">${s < 60 ? s + '초' : s / 60 + '분'}</button>`).join('')}</div>
    <div class="cl-inp"><input id="cltm" type="number" min="0" max="180" value="${Math.floor(T.total / 60)}"> 분 <input id="clts" type="number" min="0" max="59" value="${T.total % 60}"> 초 <button class="btn sm" data-c="tinp">적용</button></div></div>`;
  }
  function viewWatch() { return `<div class="cl-main"><div class="cl-board"><div class="cl-big" id="clw">${wf(W.ms)}</div></div></div><div class="cl-side"><div class="cl-ctl"><button class="btn pri" data-c="wgo">${W.run ? '⏸ 멈춤' : '▶ 시작'}</button><button class="btn" data-c="wrs">↺ 처음</button></div></div>`; }
  const wf = ms => { const s = Math.floor(ms / 1000); return pad(Math.floor(s / 60)) + ':' + pad(s % 60) + '.' + String(Math.floor(ms % 1000 / 10)).padStart(2, '0'); };
  const pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const die = (v, i) => `<div class="cl-die ${D.roll ? 'roll' : ''}" style="--c:${COL[(i + 2) % 8]}">${Array.from({ length: 9 }, (_, k) => `<i class="${(pips[v] || []).includes(k) ? 'on' : ''}"></i>`).join('')}</div>`;
  function viewDice() { const n = ST.dice; return `<div class="cl-main"><div class="cl-dice">${D.v.slice(0, n).map(die).join('')}</div></div><div class="cl-side"><div class="cl-sum">합계 <b>${D.v.slice(0, n).reduce((a, b) => a + b, 0)}</b></div><div class="cl-ctl"><button class="btn pri" data-c="roll">🎲 던지기</button></div><div class="cl-q c3">${[1, 2, 3].map(k => `<button class="btn sm ${n === k ? 'pri' : ''}" data-c="dn" data-n="${k}">${k}개</button>`).join('')}</div></div>`; }
  function viewScore() {
    const n = ST.groups, mx = Math.max(1, ...ST.pts.slice(0, n));
    return `<div class="cl-main"><div class="cl-score n${n}">${Array.from({ length: n }, (_, i) => `<div class="cl-g" style="--c:${COL[i]}"><b>${i + 1}모둠</b><div class="cl-n ${ST.pts[i] === mx && mx > 0 ? 'top' : ''}">${ST.pts[i]}</div><div class="cl-pm"><button class="btn sm" data-c="pm" data-i="${i}" data-d="-1">−1</button><button class="btn sm pri" data-c="pm" data-i="${i}" data-d="1">+1</button></div></div>`).join('')}</div></div>
    <div class="cl-side"><label>모둠 수 <select id="clgn">${[2, 3, 4, 5, 6, 7, 8].map(k => `<option ${k === n ? 'selected' : ''}>${k}</option>`).join('')}</select></label><button class="btn sm" data-c="srs">점수 0으로</button></div>`;
  }
  function viewTemp() {
    const p = Math.min(100, Math.round(ST.temp / ST.tgt * 100)), done = ST.temp >= ST.tgt;
    return `<div class="cl-main"><div class="cl-th"><div class="cl-tv"><b>${ST.temp}</b> / ${ST.tgt}<span class="mu">${done ? '🎉 목표 달성!' : '우리 반이 함께 채워요'}</span></div><div class="cl-tube"><i style="width:${p}%"></i><span class="cl-ksm" style="left:calc(${p}% - 22px)"><img src="${mas()}" alt=""></span></div></div></div>
    <div class="cl-side"><div class="cl-ctl"><button class="btn" data-c="tm" data-d="-1">−1</button><button class="btn pri" data-c="tm" data-d="1">+1</button><button class="btn" data-c="tm" data-d="5">+5</button></div><div class="cl-inp">목표 <input id="cltg" type="number" min="5" max="500" value="${ST.tgt}"> <button class="btn sm" data-c="trz">0으로</button></div></div>`;
  }
  const VIEW = { timer: viewTimer, watch: viewWatch, dice: viewDice, score: viewScore, temp: viewTemp };
  function paint() {
    const d = document.getElementById('clsdlg'); if (!d) return;
    d.innerHTML = `<div class="cl-top"><b>🏫 교실 도구</b><div class="cl-tabs">${TABS.map(([k, l]) => `<button class="${ST.tab === k ? 'on' : ''}" data-c="tab" data-k="${k}">${l}</button>`).join('')}</div><button class="btn sm" data-c="x">닫기</button></div><div class="cl-body t-${ST.tab}">${VIEW[ST.tab]()}</div><div class="cl-foot">${mas2(ST.tab === 'timer' ? '시간 관리는 제가 도와드릴게요!' : ST.tab === 'score' ? '모두 잘하고 있어요!' : '')}<span class="mu">모둠·자리 뽑기는 🗄 서랍에서 열어 주세요.</span></div>`;
  }
  function tick() { const s = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)); if (s !== T.left) { T.left = s; const e = document.getElementById('clt'); if (e) e.textContent = fmt(s); const b = document.getElementById('clb'); if (b) b.style.width = (T.total ? s / T.total * 100 : 0) + '%'; const bd = document.querySelector('.cl-board'); if (bd) bd.classList.toggle('hurry', s <= 10 && s > 0); } if (s <= 0) { clearInterval(T.h); T.run = false; beep(4); paint(); const bd = document.querySelector('.cl-board'); if (bd) bd.classList.add('done'); } }
  function onClick(e) {
    const el = e.target.closest('[data-c]'); if (!el) return; const c = el.dataset.c, d = el.dataset;
    if (c === 'x') { stopAll(); document.getElementById('clsdlg').close(); return; }
    if (c === 'tab') { stopAll(); ST.tab = d.k; return paint(); }
    if (c === 'tgo') { if (T.run) { clearInterval(T.h); T.run = false; } else { if (T.left <= 0) T.left = T.total; T.end = Date.now() + T.left * 1000; T.run = true; T.h = setInterval(tick, 200); beep(1); } return paint(); }
    if (c === 'trs') { clearInterval(T.h); T.run = false; T.left = T.total; return paint(); }
    if (c === 'tset') { clearInterval(T.h); T.run = false; T.total = T.left = +d.s; return paint(); }
    if (c === 'tinp') { const m = +document.getElementById('cltm').value || 0, s = +document.getElementById('clts').value || 0; clearInterval(T.h); T.run = false; T.total = T.left = Math.max(1, m * 60 + s); return paint(); }
    if (c === 'tfs') { const b = document.querySelector('.cl-board'); if (b && b.requestFullscreen) b.requestFullscreen().catch(() => { }); return; }
    if (c === 'wgo') { if (W.run) { clearInterval(W.h); W.run = false; } else { W.t0 = Date.now() - W.ms; W.run = true; W.h = setInterval(() => { W.ms = Date.now() - W.t0; const x = document.getElementById('clw'); if (x) x.textContent = wf(W.ms); }, 50); } return paint(); }
    if (c === 'wrs') { clearInterval(W.h); W.run = false; W.ms = 0; return paint(); }
    if (c === 'dn') { ST.dice = +d.n; keep(); return paint(); }
    if (c === 'roll') { if (D.roll) return; D.roll = true; let k = 0; const h = setInterval(() => { D.v = D.v.map(() => 1 + Math.floor(Math.random() * 6)); paint(); if (++k >= 8) { clearInterval(h); D.roll = false; paint(); } }, 90); return; }
    if (c === 'pm') { ST.pts[+d.i] = Math.max(0, (ST.pts[+d.i] || 0) + +d.d); keep(); return paint(); }
    if (c === 'srs') { sure('모든 모둠 점수를 0으로 할까요?', () => { ST.pts = ST.pts.map(() => 0); keep(); paint(); }); return; }
    if (c === 'tm') { ST.temp = Math.max(0, ST.temp + +d.d); keep(); const was = ST.temp >= ST.tgt; paint(); if (was) beep(2); return; }
    if (c === 'trz') { ST.temp = 0; keep(); return paint(); }
  }
  function onChange(e) { const t = e.target; if (t.id === 'clgn') { ST.groups = +t.value; keep(); paint(); } else if (t.id === 'cltg') { ST.tgt = Math.max(5, +t.value || 50); keep(); paint(); } }
  function open() {
    let d = document.getElementById('clsdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'clsdlg'; d.className = 'dlg clsdlg'; document.body.appendChild(d); d.addEventListener('click', onClick); d.addEventListener('change', onChange); d.addEventListener('close', () => { stopAll(); d.remove(); }); }
    paint(); if (!d.open) d.showModal();
  }
  Object.assign(A, { clsTools() { const t = document.getElementById('tfdlg'); if (t && t.open) t.close(); open(); } });
  const _m = tfMenu; tfMenu = function () { _m.apply(this, arguments); const f = document.querySelector('#tfdlg .tfm'); if (f && !f.querySelector('[data-act=clsTools]')) f.insertAdjacentHTML('afterbegin', '<button class="btn" data-act="clsTools">🏫 교실 도구<small>전광판 타이머 · 스톱워치 · 주사위 · 모둠 점수판 · 협동 온도계</small></button>'); };
})();
