/* 도디쌤의 시험 감독 배정기(../gamdok/) 연결
   감독 배정기의 [업무파탈 캘린더에 연결] 링크(#gamdok=학교코드.교사번호)를 한 번 열면 S.profile.gamdok 에 저장되고,
   공개된 감독표에서 내 감독 시간을 읽어 캘린더·다가오는 일정에 '감독'으로 자동 표시합니다. 감독표가 바뀌면 다음에 열 때 저절로 바뀝니다. */
(function () {
  const GD_DB = 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app', K = 'tf.gamdok.cache';
  let cache = null, last = 0; try { cache = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { }
  const link = () => (S.profile && S.profile.gamdok) || null;
  async function pull(force) {
    const g = link(); if (!g || !g.s || !g.t || window.TF_DEMO) return;
    if (!force && Date.now() - last < 10 * 60 * 1000) return; last = Date.now();
    try {
      const r = await fetch(`${GD_DB}/rooms/EXAMSUP/${encodeURIComponent(g.s)}/my/${encodeURIComponent(g.t)}.json`, { cache: 'no-store' }); if (!r.ok) throw 0;
      const j = await r.json(), L = Array.isArray(j) ? j.filter(Boolean) : (j ? Object.values(j) : []);
      const key = g.s + '.' + g.t, same = cache && cache.k === key && JSON.stringify(cache.L) === JSON.stringify(L);
      cache = { k: key, L, t: Date.now() }; localStorage.setItem(K, JSON.stringify(cache));
      if (!same) { try { TF.render && TF.render(); } catch (e) { } if (force === 'msg') toast(`시험 감독 ${L.length}건을 캘린더에 넣었습니다.`); }
      else if (force === 'msg') toast(`시험 감독 ${L.length}건 · 이미 최신입니다.`);
    } catch (e) { if (force === 'msg') toast('감독표를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
  }
  if (typeof CAL_KINDS !== 'undefined') CAL_KINDS['감독'] = '#ffe08a';
  const _ae = allEvents;
  allEvents = function () {
    const e = _ae.apply(this, arguments), g = link();
    if (g && cache && cache.k === g.s + '.' + g.t) (cache.L || []).forEach(x => { if (x && x.d) e.push({ date: x.d, t: `감독 ${x.p}교시 ${x.s || ''} ${x.r || ''}${x.k ? '(부)' : ''}${x.j ? ' · ' + x.j : ''}`.replace(/\s+/g, ' ').trim(), kind: '감독', done: false }); });
    return e;
  };
  Object.assign(A, {
    gdPull() { pull('msg'); },
    gdOpen() { const g = link(); window.open(new URL('../gamdok/', location.href).href + (g ? '#s=' + g.s : ''), '_blank', 'noopener'); },
    gdOff() { sure('시험 감독 연결을 끊을까요? 캘린더의 감독 일정이 사라집니다.', () => { delete S.profile.gamdok; localStorage.removeItem(K); cache = null; commit(); toast('연결을 끊었습니다.'); }, '끊기'); },
    gdLink() {
      ask('시험 감독 배정기 연결', [{ k: 'c', label: '교무부에서 받은 학교 코드', req: 1, ph: '예: K7M2QX' }], async o => {
        const c = String(o.c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { toast('학교 코드를 확인해 주세요.'); return; }
        try {
          const r = await fetch(`${GD_DB}/rooms/EXAMSUP/${c}/t.json`, { cache: 'no-store' }), t = await r.json(); if (!t) { toast('그 코드의 학교를 찾지 못했습니다.'); return; }
          const L = Object.entries(t).filter(([, v]) => v && v.n).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'ko')), my = (S.profile.name || '').trim();
          const opts = L.map(([, v]) => `${v.n}${v.s ? ' (' + v.s + ')' : ''}`), hit = L.findIndex(([, v]) => v.n === my);
          ask('내 이름 고르기', [{ k: 'n', label: '감독표의 내 이름', type: 'select', opts, val: opts[Math.max(0, hit)] }], o2 => { const i = opts.indexOf(o2.n); if (i < 0) return; S.profile.gamdok = { s: c, t: L[i][0], n: L[i][1].n }; commit(); pull('msg'); });
        } catch (e) { toast('불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
      }, '다음');
    }
  });
  /* 설정 화면에 연결 상태 */
  { const _sv = setView; setView = function () {
    const h = _sv.apply(this, arguments), g = link(), n = cache && g && cache.k === g.s + '.' + g.t ? (cache.L || []).length : 0;
    const box = `<h3 class="h3">📝 시험 감독 배정기 연결</h3><p class="mu">${g ? `학교 코드 <b>${esc(g.s)}</b> · ${esc(g.n || '')} 선생님 · 감독 ${n}건이 캘린더에 들어가 있습니다. 교무부가 감독표를 고치면 저절로 바뀝니다.` : '교무부가 만든 시험 감독표의 내 감독 시간을 캘린더에 자동으로 넣습니다.'}</p><div class="tools">${g ? '<button class="btn" data-act="gdPull">지금 새로 받기</button><button class="btn" data-act="gdOpen">감독표 열기</button><button class="btn" data-act="gdOff">연결 끊기</button>' : '<button class="btn pri" data-act="gdLink">학교 코드로 연결</button><button class="btn" data-act="gdOpen">감독 배정기 열기</button>'}</div>`;
    const m = '<h3 class="h3">📱 비밀번호로', i = h.indexOf(m); return i < 0 ? h + box : h.slice(0, i) + box + h.slice(i);
  }; }
  /* 감독 배정기에서 넘어온 연결 링크 */
  function fromHash() {
    const m = /^#gamdok=([A-Za-z0-9]+)\.([a-z0-9]+)$/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search + '#/cal');
    if (window.TF_DEMO) { toast('체험판에서는 감독표를 연결하지 않습니다.'); return; }
    S.profile.gamdok = { s: m[1].toUpperCase(), t: m[2], n: '' }; commit();
    fetch(`${GD_DB}/rooms/EXAMSUP/${m[1].toUpperCase()}/t/${m[2]}/n.json`).then(r => r.json()).then(n => { if (n && S.profile.gamdok) { S.profile.gamdok.n = n; save(); } }).catch(() => { });
    pull('msg'); try { TF.render(); } catch (e) { }
  }
  setTimeout(fromHash, 1300); window.addEventListener('hashchange', () => { if (/^#gamdok=/.test(location.hash)) fromHash(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setTimeout(() => pull(true), 2500);
})();
