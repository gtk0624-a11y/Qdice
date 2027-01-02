/* look.js — 새 화면 디자인 4가지(설정 맨 위 「화면 디자인」에서 고름) + 기능 4가지 + 움직임 효과
   night 야간 경기장 · poster 빨강 검정 포스터 · sky 하늘 섬 · block 색 블록 수첩 · '' 예전 화면 그대로
   저장: S.profile.look(디자인) S.profile.lkOff{pct,wk,hab,goal,fx}(끈 기능)
        S.habits[{id,name}] S.hlog[{id:'습관|날짜'}] S.goals[{id,t,per}] S.glog[{id:'목표|그 주 월요일|칸'}]
        할 일을 시간표에 놓으면 그 일정에 sd(날짜)·sp(교시)만 적습니다. 기한(date)은 바뀌지 않습니다.
   예전 화면의 데이터·스타일(profile.skin)은 건드리지 않습니다. 모양은 look.css, 그림은 look/ 폴더. */
(function () {
  const R = document.documentElement, AS = /\/dist\//.test(location.pathname) ? '../look/' : 'look/', DW = '일월화수목금토';
  const LOOKS = [['night', '야간 경기장'], ['poster', '빨강 검정 포스터'], ['sky', '하늘 섬 오르기'], ['block', '색 블록 수첩']];
  const FEATS = [['pct', '오늘 한 일 %'], ['wk', '주간 시간표에 끌어 놓기'], ['hab', '이번 주 습관 칸'], ['goal', '올해 목표와 이번 주 횟수'], ['fx', '움직이는 효과']];
  const look = () => { const k = S && S.setup && S.profile && S.profile.look; return LOOKS.some(x => x[0] === k) ? k : ''; };
  const has = k => !((S.profile.lkOff || {})[k]);
  const PRE = () => ({ night: 'n', poster: 'p', sky: 's' })[look()] || '';
  const phone = () => innerWidth < 760;
  const ic = (n, c) => PRE() ? `<img class="lki ${c || ''}" src="${AS}${PRE()}-${n}.webp" alt="">` : '';
  const ICON = { today: 'clip', cal: 'cal', class: 'board', eval: 'target', budget: 'coins', notes: 'pen', pages: 'book', lib: 'horn', files: 'folder', rule: 'book', yp: 'clock', work: 'chart', wlog: 'pen', hub: 'chart', dg: 'clip', cs: 'horn', cm: 'board', set: 'gear', all: 'folder' };
  const SVG = { today: 'M4 12l8-8 8 8v8h-5v-6H9v6H4z', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', class: 'M3 5h18v11H3zM8 20l4-4 4 4', eval: 'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0', budget: 'M4 7h16v11H4zM4 11h16M15 15h2', notes: 'M5 20l1-4L16 6l3 3L9 19z', work: 'M4 8h16v11H4zM9 8V5h6v3', all: 'M4 7h16M4 12h16M4 17h16', x: 'M5 5h14v14H5zM9 10h6M9 14h6' };
  const curPg = () => { const p = (location.hash || '#/today').split('/')[1] || 'today'; return p === 'note' ? 'notes' : p === 'page' ? 'pages' : p; };
  const clean = s => String(s || '').replace(/^📝\s*/, '').replace(/ 🔁$/, '').replace(/ \((수행평가|연수)\)$/, '');
  const kindIc = e => { const t = e.t || ''; return /회의|협의|안내/.test(t) ? 'horn' : /예산|품의|정산/.test(t) || e.kind === '예산' ? 'coins' : /채점|수행|평가|시험/.test(t) || e.kind === '평가' ? 'target' : /진도|수업/.test(t) || e.kind === '수업' ? 'board' : e.kind === '연수' || /연수/.test(t) ? 'clock' : /공문|제출|자료/.test(t) ? 'folder' : /일지|기록|상담/.test(t) || e.kind === '기록' ? 'pen' : e.kind === '할 일' ? 'clip' : 'cal'; };
  const day = s => new Date(s + 'T00:00:00');
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
  const monday = s => plus(s, -((day(s).getDay() + 6) % 7));
  const dateTx = () => { const d = day(today()); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DW[d.getDay()]}요일`; };

  /* ───── 오늘 목록·디데이 ───── */
  const list = () => {
    const t = today(), a = allEvents().filter(e => e.date === t && e.kind !== '디데이' && !e.note), ids = new Set(a.map(e => e.id).filter(Boolean));
    S.items.forEach(i => { if (i.cat === 'todo' && !i.done && !i.rep && !ids.has(i.id) && (!i.date || i.date < t)) a.push({ id: i.id, t: i.title, kind: i.tag || '할 일', date: i.date, done: false }); });
    return a.sort((x, y) => !!x.done - !!y.done);
  };
  const near = () => {
    const a = allEvents().filter(e => !e.done && !e.note && dd(e.date) >= 0).sort((x, y) => dd(x.date) - dd(y.date)), n = a.filter(e => e.kind === '디데이')[0] || a.filter(e => dd(e.date) > 0)[0];
    if (!n) return { n: `${day(today()).getDate()}일`, t: '' };
    const k = dd(n.date); return { n: k ? 'D-' + k : 'D-DAY', t: clean(n.t) + (k ? '까지' : '') };
  };
  const sub = e => `${esc(e.kind || '일정')} · ${e.done ? '끝냄' : !e.date ? '기한 없음' : dd(e.date) < 0 ? `${-dd(e.date)}일 지남` : '오늘까지'}`;
  const ck = e => e.id ? `<button class="lkc ${e.done ? 'on' : ''}" data-act="tog" data-id="${esc(e.id)}" aria-pressed="${!!e.done}" aria-label="완료 표시"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.5L19 7.5"/></svg></button>` : '';
  const nm = e => e.id ? `<span class="lknm" role="button" tabindex="0" data-act="ncOpen" data-id="${esc(e.id)}">${esc(clean(e.t))}</span>` : esc(clean(e.t));
  const addB = '<button class="lkadd" data-act="lkAdd">+ 할 일</button>';
  const bigD = () => { const D = near(), L = list(), dn = L.filter(e => e.done).length; return `<div class="lkd" data-n="${D.n.length}"><strong>${D.n.replace(/-/g, '<i>-</i>')}</strong><p>${D.t ? esc(D.t) : ''}<span class="kpc">${D.t ? ' · ' : ''}${dateTx()}<em> · ${dn} / ${L.length}</em></span> <button class="lkdd" data-act="lkDday">디데이 정하기</button></p></div>`; };
  const more = (L, n) => L.length > n ? `<button class="lkmore" data-act="lkMore">${UI.lkall ? '접기' : `${L.length - n}개 더 보기`}</button>` : '';
  const hero = () => {
    const LK = look(), A0 = list(), cap = LK === 'sky' ? (phone() ? 7 : 9) : LK === 'night' ? (phone() ? 7 : 8) : 8, L = UI.lkall ? A0 : A0.slice(0, cap), dn = A0.filter(e => e.done).length;
    const cards = L.map((e, i) => `<div class="lkt ${e.done ? 'on' : ''}" style="--i:${i}" data-lid="${esc(e.id || '')}">${ic(kindIc(e))}<div><b>${nm(e)}</b><small>${sub(e)}</small></div>${ck(e)}</div>`).join('') || '<p class="lkno">오늘은 비어 있어요. 할 일을 넣어 보세요.</p>';
    const date = `<div class="lkdate"><b>${dateTx()}</b><em>${dn} / ${A0.length}</em></div>`, foot = `<div class="lkfoot">${addB}${more(A0, cap)}</div>`;
    if (LK === 'night') return `<section class="lkh"><div class="lkbg"><img src="${AS}night.webp" alt=""></div>${bigD()}${date}<div class="lkl">${cards}</div>${foot}</section>`;
    if (LK === 'poster') return `<section class="lkh"><div class="lkred">${bigD()}<div class="lkjump"><img class="ch" src="${AS}jump.webp" alt="">${ic('clock', 'f1')}${ic('pen', 'f2')}${ic('horn', 'f3')}</div></div><div class="lkw">${date}<div class="lkl">${cards}</div>${foot}</div></section>`;
    /* 하늘 섬: 구름 돌을 밟고 오르기 */
    const ph = phone(), W = ph ? Math.min(innerWidth, 480) : innerWidth < 1180 ? 560 : 820, cols = W > 600 ? 3 : 2, gap = 268;
    const pos = L.map((e, i) => { if (ph) return { x: i % 2 ? W - 84 : 84, y: 56 + i * 104, r: i % 2 }; const r = Math.floor(i / cols), c = i % cols, k = r % 2 ? cols - 1 - c : c; return { x: 56 + k * gap + (r % 2 ? 26 : 0), y: 60 + r * 158 + (k === 1 ? 26 : 0) }; });
    let path = ''; pos.forEach((p, i) => { if (!i) { path = `M${p.x} ${p.y}`; return; } const q = pos[i - 1], s = q.x > W / 2 ? 90 : -70; path += ph ? ` C${q.x} ${q.y + 62} ${p.x} ${p.y - 62} ${p.x} ${p.y}` : p.y - q.y > 90 ? ` C${q.x + s} ${q.y + 50} ${p.x + s} ${p.y - 50} ${p.x} ${p.y}` : ` L${p.x} ${p.y}`; });
    const H = pos.length ? pos[pos.length - 1].y + 80 : 0;
    return `<section class="lkh"><div class="lkbg"><img src="${AS}sky.webp" alt=""></div>${bigD()}${L.length ? `<div class="lkp" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}"><path d="${path}"/></svg>${L.map((e, i) => `<div class="lks ${e.done ? 'on' : ''} ${pos[i].r ? 'r' : ''}" data-lid="${esc(e.id || '')}" style="--i:${i};left:${pos[i].x}px;top:${pos[i].y}px"><button class="st" ${e.id ? `data-act="tog" data-id="${esc(e.id)}" aria-pressed="${!!e.done}" aria-label="완료 표시"` : 'disabled'}>${ic(kindIc(e))}</button><div class="lb"><b>${nm(e)}</b><small>${sub(e)}</small></div></div>`).join('')}</div>` : '<p class="lkno">오늘은 비어 있어요. 할 일을 넣어 보세요.</p>'}${foot}</section>`;
  };

  /* ───── 주간 시간표에 끌어 놓기 ───── */
  const wkMon = () => { const t = today(), w = day(t).getDay(); return plus(monday(t), (w === 0 || w === 6 ? 7 : 0) + (UI.lkw || 0) * 7); };
  const placed = (d, p) => S.items.filter(i => (i.sd === d && +i.sp === p) || (!i.sd && i.date === d && typeof cusPers === 'function' && i.src !== '학사' && cusPers(i).includes(p)));
  const split = t => { const c = (S.profile.classes || []).find(x => x && t.includes(x)) || (/\d+-\d+/.exec(t) || [])[0]; return c ? [c, t.replace(c, '').replace(/^[\s·(]+|[\s·)]+$/g, '')] : [t.split(/\s+/)[0], t.replace(/^\S+\s*/, '')]; };
  const week = () => {
    const mon = wkMon(), PR = ttBase(), off = UI.lkw || 0, ds = [0, 1, 2, 3, 4].map(k => plus(mon, k)), ev = allEvents();
    const cs = [...new Set(Object.values(S.timetable).filter(Boolean).map(t => split(t)[0]))].sort(), col = t => 'c' + (Math.max(0, cs.indexOf(split(t)[0])) % 5);
    let h = `<div class="bkw"><div class="bkh"><b>${md(ds[0])} ~ ${md(ds[4])}</b><span class="kseg kmon"><button class="on" type="button">주</button><a href="#/cal">월</a></span><span class="grow"></span><span class="kseg"><button type="button" data-act="lkWeek" data-d="-1" class="${off < 0 ? 'on' : ''}">지난주</button><button type="button" data-act="lkWeek" data-d="0" class="${off ? '' : 'on'}">이번 주</button><button type="button" data-act="lkWeek" data-d="1" class="${off > 0 ? 'on' : ''}">다음 주</button></span><button class="bkadd" data-act="ncNew">일정 추가</button></div><div class="bkg"><span></span>${ds.map((d, k) => `<span class="dh ${d === today() ? 'tdy' : ''}">${DW[k + 1]} <b>${+d.slice(8)}</b></span>`).join('')}<span class="ktm">기한</span>${ds.map(d => { const E = ev.filter(e => e.date === d && !e.note && !e.done && d >= today()); return `<div class="kal">${E.slice(0, 2).map(e => e.id ? `<button type="button" class="kdue" data-act="ncOpen" data-id="${esc(e.id)}">${esc(clean(e.t))}</button>` : `<span class="kdue">${esc(clean(e.t))}</span>`).join('')}${E.length > 2 ? `<small>+${E.length - 2}</small>` : ''}</div>`; }).join('')}`;
    PR.forEach(p => { h += `<span class="ktm"><b>${p.p}</b>${p.s != null ? clkHM(p.s) : ''}</span>` + ds.map((d, k) => { const t = S.timetable[(k + 1) + '-' + p.p], I = placed(d, p.p); return `<div class="ksl ${t ? 'full' : ''}" data-sd="${d}" data-sp="${p.p}" ${t ? '' : 'data-act="lkSlot" role="button" tabindex="0"'} aria-label="${DW[k + 1]}요일 ${p.p}교시">${t ? `<span class="kbl ${col(t)}"><b>${esc(split(t)[0])}</b>${esc(split(t)[1])}</span>` : ''}${I.map(i => `<button type="button" class="kbl kt ${i.done ? 'dn' : ''}" data-act="lkPut" data-id="${esc(i.id)}" data-drag="${esc(i.id)}">${esc(i.title)}</button>`).join('')}</div>`; }).join(''); });
    h += '</div>';
    const T = pool(); h += `<div class="ktray" data-tray="1"><b>넣을 일</b>${T.length ? T.slice(0, 12).map(i => `<button type="button" class="kchip" data-drag="${esc(i.id)}" data-act="lkWhen" data-id="${esc(i.id)}">${esc(i.title)}</button>`).join('') : '<span>모두 넣었어요</span>'}</div>`;
    return h + '</div>';
  };
  const pool = () => S.items.filter(i => !i.done && !i.sd && !i.rep && i.src !== '학사' && (i.cat === 'todo' || i.tag) && (!i.date || dd(i.date) <= 21) && !(typeof cusPers === 'function' && i.date && cusPers(i).length)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  if (typeof cusSlot === 'function') { const _c = cusSlot; cusSlot = function (ds, p) { return _c.apply(this, arguments) + (S.items || []).filter(i => i.sd === ds && +i.sp === +p).map(i => `<span class="slev ${i.done ? 'dn' : ''}" title="${esc(i.title)}">${esc(i.title)}</span>`).join(''); }; }

  /* ───── 오늘 한 일 % · 습관 · 목표 ───── */
  const wPct = () => { const L = list(), dn = L.filter(e => e.done).length, pc = L.length ? Math.round(dn / L.length * 100) : 0; return `<div class="w or"><h3>오늘 한 일</h3><strong>${pc}<small>%</small></strong><div class="sg">${L.slice(0, 14).map(e => `<i class="${e.done ? 'on' : ''}"></i>`).join('') || '<i></i>'}</div><p>${L.length ? `${L.length}개 가운데 ${dn}개 끝냄` : '오늘 할 일이 없어요'}</p></div>`; };
  const arr = k => Array.isArray(S[k]) ? S[k] : []; /* 읽기만 해서는 자료를 바꾸지 않음(연동이 괜히 돌지 않게) */
  const wHab = () => {
    const mon = monday(today()), ds = [0, 1, 2, 3, 4, 5, 6].map(k => plus(mon, k)), on = new Set(arr('hlog').map(x => x.id)), H = arr('habits');
    return `<div class="w khab"><h3>이번 주 습관<button type="button" class="kadd" data-act="lkHabit">+ 추가</button></h3>${H.length ? `<div class="hbg"><span></span>${ds.map(d => `<span class="hd ${d === today() ? 'tdy' : ''}">${DW[day(d).getDay()]}</span>`).join('')}${H.map(h => `<button type="button" class="hn" data-act="lkHabit" data-id="${esc(h.id)}">${esc(h.name)}</button>${ds.map(d => `<button type="button" class="hc ${on.has(h.id + '|' + d) ? 'on' : ''}" data-act="lkHtog" data-id="${esc(h.id + '|' + d)}" aria-pressed="${on.has(h.id + '|' + d)}" aria-label="${esc(h.name)} ${DW[day(d).getDay()]}요일"></button>`).join('')}`).join('')}</div>` : '<p>물 마시기, 스트레칭처럼 매일 할 것을 넣고 요일마다 눌러 채우세요.</p>'}</div>`;
  };
  const wGoal = () => {
    const mon = monday(today()), L = arr('glog'), G = arr('goals'), y = today().slice(0, 4);
    return `<div class="w kgoal"><h3>올해 목표<button type="button" class="kadd" data-act="lkGoal">+ 추가</button></h3>${G.length ? G.map(g => { const pre = g.id + '|' + mon + '|', on = new Set(L.filter(x => x.id.startsWith(pre)).map(x => x.id)), all = L.filter(x => x.id.startsWith(g.id + '|' + y)).length; return `<div class="gl"><button type="button" class="hn" data-act="lkGoal" data-id="${esc(g.id)}">${esc(g.t)}</button><small>이번 주 ${on.size} / ${g.per} · 올해 ${all}번</small><div>${Array.from({ length: g.per }, (_, i) => `<button type="button" class="hc ${on.has(pre + i) ? 'on' : ''}" data-act="lkGtog" data-id="${esc(pre + i)}" aria-pressed="${on.has(pre + i)}" aria-label="${i + 1}번째"></button>`).join('')}</div></div>`; }).join('') : '<p>「주 3번 달리기」처럼 올해 목표를 넣으면 이번 주에 채울 칸이 생겨요.</p>'}</div>`;
  };
  const extra = () => { const wk = has('wk') ? week() : '', r = [has('pct') ? wPct() : '', has('hab') ? wHab() : '', has('goal') ? wGoal() : ''].join(''); return wk || r ? `<section class="lkx ${wk ? '' : 'nowk'}">${wk}${r ? `<div class="lkxr">${r}</div>` : ''}</section>` : ''; };

  /* ───── 색 블록 수첩 ───── */
  const block = () => {
    const L = list(), B = btot(), used = B.a ? Math.round(B.s / B.a * 100) : 0, dc = S.docs[today()] || { recv: 0, done: 0 }, D = near(), A0 = S.assess.find(a => (a.step || 0) < 5), wk = has('wk');
    const up = upcoming(30).filter(e => dd(e.date) > 0 && e.kind !== '디데이'), h3 = (t, pg) => `<h3><a href="#/${pg}">${t}</a></h3>`, man = B.b / 10000;
    return `<section class="bk"><header class="bkt"><div><small>${dateTx()}</small><h2>${esc(D.t || '오늘')} <mark>${D.n}</mark> <button class="lkdd" data-act="lkDday">디데이 정하기</button></h2></div><img class="bkch" src="${AS}read.webp" alt=""></header><div class="bkr ${wk ? '' : 'nowk'}">
    ${has('pct') ? wPct() : ''}
    <div class="w kblue">${h3('반별 진도', 'class')}<div class="br">${S.lessons.length ? S.lessons.slice(0, 6).map(l => `<span><i style="height:${lessonPct(l)}%"></i><b class="${lessonPct(l) > 14 ? '' : 'lo'}">${esc(l.cls)}</b></span>`).join('') : '<p>수업 메뉴에서 진도를 넣으면 보여요.</p>'}</div></div>
    <div class="w ye">${h3('예산', 'budget')}<div class="co">${Array.from({ length: 40 }, (_, i) => `<i class="${i < used / 2.5 ? 'on' : ''}"></i>`).join('')}</div><strong>${won(Math.abs(man) >= 1 ? Math.round(man) : B.b)}<small>${Math.abs(man) >= 1 ? '만 원' : '원'} 남음</small></strong></div>
    <div class="w pi"><h3>공문</h3><div class="kdc"><span><strong>${dc.recv}</strong>받음</span><span><strong>${dc.done}</strong>처리</span></div><div class="kstp"><button data-act="docs" data-k="recv" data-d="1">받음 +1</button><button data-act="docs" data-k="done" data-d="1">처리 +1</button></div></div>
    ${wk ? week() : ''}
    <div class="w wh ktd"><h3>오늘 할 일${addB}</h3>${L.slice(0, UI.lkall ? 99 : 8).map(e => `<div class="ktl ${e.done ? 'on' : ''}" data-lid="${esc(e.id || '')}">${ck(e)}<span>${nm(e)}</span></div>`).join('') || '<p>오늘은 비어 있어요.</p>'}${more(L, 8)}</div>
    <div class="w gr">${h3('수행평가', 'eval')}<p class="ttl">${A0 ? esc(A0.title) : '진행 중인 평가가 없어요'}</p><div class="ksp">${ASSESS_STEPS.slice(0, 5).map((s, i) => `<span class="${A0 && i < (A0.step || 0) ? 'on' : ''}"><i></i>${s}</span>`).join('')}</div></div>
    <div class="w wh kup">${h3('다가오는 기한', 'cal')}${up.slice(0, 5).map(e => `<div class="ktl"><mark>D-${dd(e.date)}</mark><span>${nm(e)}</span></div>`).join('') || '<p>한 달 안에 기한이 없어요.</p>'}</div>
    ${has('hab') ? wHab() : ''}${has('goal') ? wGoal() : ''}</div></section>`;
  };

  /* ───── 화면에 끼우기 ───── */
  { const _t = todayView; todayView = function () { const h = _t.apply(this, arguments), k = look(); if (!k) return h; return (k === 'block' ? block() : hero() + extra()) + `<div class="lkrest">${h}</div>`; }; }
  const pickBox = dlg => `<div class="lkpick">${LOOKS.map(([k, v]) => `<button type="button" data-act="lkSet" data-k="${k}" class="${look() === k ? 'on' : ''}"><img src="${AS}t-${k}.webp" alt="" loading="lazy"><b>${v}</b></button>`).join('')}<button type="button" data-act="lkSet" data-k="" class="old ${look() ? '' : 'on'}"><b>예전 화면 그대로</b></button></div>${dlg ? '' : `<div class="lkfeat">${FEATS.map(([k, v]) => `<label><input type="checkbox" data-lkf="${k}" ${has(k) ? 'checked' : ''}> ${v}</label>`).join('')}</div>`}`;
  { const _s = setView; setView = function () { const box = `<section class="lkset"><b class="lkst">화면 디자인</b><p class="mu">누르면 바로 바뀝니다. 적어 둔 내용은 그대로예요. 아래 네 기능과 움직임은 새 디자인에서 보입니다.</p>${pickBox()}</section>`, h = _s.apply(this, arguments), i = h.indexOf('<div class="qk">'); return i < 0 ? box + h : h.slice(0, i) + box + h.slice(i); }; }
  { const _m = memoApply; memoApply = function () { const r = _m.apply(this, arguments), k = look(); if (k) { R.dataset.look = k; R.dataset.skin = 'clean'; R.dataset.plain = '1'; delete R.dataset.bgimg; if (S.profile.bfont) delete R.dataset.lkf; else R.dataset.lkf = '1'; font(); } else { delete R.dataset.look; delete R.dataset.lkf; } return r; }; }
  const font = () => { if (document.getElementById('lkfont')) return; const l = document.createElement('link'); l.id = 'lkfont'; l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'; document.head.appendChild(l); };
  const menu = () => [...document.querySelectorAll('nav.nav a[href^="#/"]')].map(a => [a.getAttribute('href').slice(2), a.textContent.trim()]);
  const short = s => s === '수업 및 시간표' ? '수업' : s;
  const tabs = () => { const M = menu(), own = ((S.order || {}).nav || []).length, pref = ['today', 'cal', 'class', 'eval', 'budget', 'notes', 'work'], L = own ? M.filter(x => x[0] !== 'set') : pref.map(k => M.find(x => x[0] === k)).filter(Boolean); return L.slice(0, phone() ? 4 : innerWidth < 1000 ? 6 : 7); };
  const svg = k => `<svg viewBox="0 0 24 24"><path d="${SVG[k] || SVG.x}"/></svg>`;
  const el = (id, tag) => { let n = document.getElementById(id); if (!n) { n = document.createElement(tag); n.id = id; document.body.appendChild(n); } return n; };
  const CH = { lib: 'call', files: 'call', dg: 'call', cs: 'call', work: 'call', hub: 'call', budget: 'call', wlog: 'call' };
  const decorate = () => {
    const k = look(), pg = curPg(); document.body.dataset.pg = pg;
    if (!k) { ['lktab', 'lkside'].forEach(i => { const n = document.getElementById(i); if (n) n.remove(); }); document.body.classList.remove('lkdw'); return; }
    const app = document.getElementById('app'), m = app.querySelector('main'); if (!m) return;
    const M = menu(), T = tabs(), me = T.some(x => x[0] === pg);
    el('lktab', 'nav').innerHTML = T.map(([p, v]) => `<a href="#/${p}" class="${p === pg ? 'on' : ''}">${PRE() ? ic(ICON[p] || 'clip') : svg(p)}<span>${esc(short(v))}</span></a>`).join('') + `<button type="button" data-act="lkAll" class="${me ? '' : 'on'}">${PRE() ? ic('folder') : svg('all')}<span>전체</span></button>`;
    if (k === 'block' && !phone()) el('lkside', 'aside').innerHTML = `<h1>${esc(titleOf())}</h1>${M.map(([p, v]) => `<a href="#/${p}" class="${p === pg ? 'on' : ''}">${esc(v)}</a>`).join('')}<button type="button" data-act="lkAll">도구 모음</button>`; else { const n = document.getElementById('lkside'); if (n) n.remove(); }
    /* 맨 위 작은 줄: 이름 · 시계 · 연동 */
    const bar = document.createElement('div'); bar.className = 'lktop'; bar.innerHTML = `<a class="lkname" href="#/today">${esc(titleOf())}</a><span class="grow"></span>`; app.prepend(bar); const m2 = app.querySelector('.mast2'); if (m2) m2.className = 'mast2x'; /* 시계를 옮기는 타이머가 숨은 머리말로 되가져가지 않게 */ dock();
    if (pg !== 'today') {
      const name = (M.find(x => x[0] === pg) || [])[1] || ({ cm: '학급 관리', arch: '보관함' })[pg] || '', nn = s => String(s).replace(/[^가-힣a-z0-9]/gi, '');
      m.insertAdjacentHTML('afterbegin', `<header class="lkph">${ic(ICON[pg] || 'clip')}<h2>${esc(name)}</h2><img class="lkph-c" src="${AS}${CH[pg] || 'read'}.webp" alt=""></header>`);
      const h = [...m.querySelectorAll('.bh h2')][0]; if (h && name) { const a = nn(h.textContent), b = nn(name); if (a && (a === b || b.includes(a) || a.startsWith(b))) { h.classList.add('lkhid'); const q = h.closest('.bh'); if (q && q.children.length === 1) q.classList.add('lkhid'); } }
    }
    tone();
  };
  const dock = () => { const bar = document.querySelector('.lktop'); if (!bar || !look()) return; ['tfclock', 'tfSy'].forEach(i => { const n = document.getElementById(i); if (n && n.parentNode !== bar) bar.appendChild(n); }); };
  if (typeof clkDock === 'function') { const _d = clkDock; clkDock = function () { if (look()) { document.body.classList.remove('clk-docked'); return dock(); } return _d.apply(this, arguments); }; }
  let lastPg = null, lastLook = null;
  { const _r = render; render = function () { const r = _r.apply(this, arguments); if (document.body.classList.contains('drgbody')) return r; decorate(); const pg = location.hash + '', k = look(); if (k && (pg !== lastPg || k !== lastLook)) enter(); lastPg = pg; lastLook = k; return r; }; TF.render = render; }
  let rz = 0, rw = innerWidth; addEventListener('resize', () => { if (!look() || innerWidth === rw) return; clearTimeout(rz); rz = setTimeout(() => { rw = innerWidth; const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) || document.querySelector('dialog[open]')) return; render(); }, 250); });

  /* ───── 야간 경기장: 밝은 칸·어두운 글자를 밤 화면에 맞게 (적어 둔 글 자체는 안 바뀜) ───── */
  let done = [], mo = null, tq = 0;
  const set = (e, p, v) => { done.push([e, p, e.style.getPropertyValue(p), e.style.getPropertyPriority(p)]); e.style.setProperty(p, v, 'important'); };
  const untone = () => { done.forEach(([e, p, v, w]) => { if (v) e.style.setProperty(p, v, w); else e.style.removeProperty(p); }); done = []; };
  const rgb = s => { const q = /color\(srgb ([^)]+)\)/.exec(s || ''); if (q) { const a = q[1].split(/[\s/]+/).map(parseFloat); return [a[0] * 255, a[1] * 255, a[2] * 255, a[3] === undefined ? 1 : a[3]]; } const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const a = m[1].split(/[\s,/]+/).map(parseFloat); return [a[0], a[1], a[2], a[3] === undefined ? 1 : a[3]]; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const SKIP = '.lkh,.lkx,.lkph,canvas,svg,iframe,img,video,option,optgroup';
  function tone() {
    if (mo) mo.disconnect(); untone(); const m = document.querySelector('#app main'); if (look() !== 'night' || !m || matchMedia('print').matches) return;
    const P = [21, 32, 72, 1], eff = new Map([[m, [7, 13, 30, 1]]]), W = [];
    const walk = (e, pb) => {
      if (e.matches(SKIP)) return;
      const c = getComputedStyle(e), bg = rgb(c.backgroundColor), gi = c.backgroundImage !== 'none' ? c.backgroundImage : ''; let b = pb, own = false;
      if (bg && bg[3] > .03) { b = [0, 1, 2].map(i => bg[i] * bg[3] + pb[i] * (1 - bg[3])); own = true; }
      if (/gradient/.test(gi)) { const g = rgb(gi); if (g && g[3] > .6) { b = g; own = true; } }
      const ed = e.isContentEditable || e.matches('[contenteditable]');
      if (ed) { b = [251, 250, 244]; W.push([e, 'background', '#FBFAF4'], [e, 'color', '#232323']); return; }
      if (own) { const mx = Math.max(b[0], b[1], b[2]), mn = Math.min(b[0], b[1], b[2]); if ((lum(b) > .3 || bg && bg[3] > .15 && lum(bg) > .5) && mx - mn < 42 && !e.closest('.ncard,.pst')) { b = P; W.push([e, 'background-color', '#152048']); if (gi) W.push([e, 'background-image', 'none']); } }
      const t = rgb(c.color); if (t && con(t, b) < 4.3) { const dk = lum(b) < .2, red = t[0] > 130 && t[0] > t[1] * 1.7 && t[0] > t[2] * 1.5, blu = t[2] > 120 && t[2] > t[0] * 1.5; W.push([e, 'color', dk ? red ? '#FF9C8C' : blu ? '#9DBBFF' : '#F4F1E8' : '#14204A']); }
      if (parseFloat(c.borderTopWidth) + parseFloat(c.borderBottomWidth) + parseFloat(c.borderLeftWidth) > 0) { const l = rgb(c.borderBottomColor); if (l && l[3] > .1 && lum(l) > .55 && lum(b) < .2) W.push([e, 'border-color', '#2B3966']); }
      for (const k of e.children) walk(k, b);
    };
    for (const k of m.children) walk(k, eff.get(m));
    W.forEach(x => set(x[0], x[1], x[2]));
    if (!mo) mo = new MutationObserver(() => { if (tq) return; tq = requestAnimationFrame(() => { tq = 0; tone(); }); });
    mo.observe(m, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'aria-pressed', 'hidden'] });
  }
  addEventListener('beforeprint', () => { if (!look()) return; if (mo) mo.disconnect(); untone(); delete R.dataset.look; });
  addEventListener('afterprint', () => { if (!look()) return; memoApply(); tone(); });

  /* ───── 슝슝 효과: 비스듬히 넘어가는 전환 · 차례로 날아드는 카드 · 완료할 때 톡 터지기 ───── */
  const fx = () => !!look() && has('fx') && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  let et = 0, covered = null;
  const sheetFx = cls => { const d = document.createElement('div'); d.className = 'lkfx ' + cls; d.innerHTML = '<i></i><i></i><i></i>'; document.body.appendChild(d); return d; };
  function enter() {
    if (!fx()) { if (covered) { covered.remove(); covered = null; } return; }
    const d = covered || (lastPg !== null ? sheetFx('') : null); covered = null; if (d) { d.className = 'lkfx out'; setTimeout(() => d.remove(), 620); }
    const b = document.body; b.classList.remove('lkgo'); void b.offsetWidth; b.classList.add('lkgo'); clearTimeout(et); et = setTimeout(() => b.classList.remove('lkgo'), 1300);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || a.dataset.act || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !fx() || a.getAttribute('href') === location.hash) return;
    const dl = a.closest('dialog'); if (dl) return; /* 메뉴판은 닫힌 뒤에 넘어감 */
    e.preventDefault(); if (covered) return; go(a.getAttribute('href'));
  });
  function go(h) { if (!fx() || h === location.hash) { location.hash = h; return; } covered = sheetFx('in'); setTimeout(() => { location.hash = h; }, 170); setTimeout(() => { if (covered) { covered.remove(); covered = null; } }, 900); }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act="tog"],[data-act="lkHtog"],[data-act="lkGtog"]'); if (!b || !fx() || b.getAttribute('aria-pressed') === 'true') return;
    const r = b.getBoundingClientRect(), id = b.dataset.id, t = b.dataset.act === 'tog'; pop(r.left + r.width / 2, r.top + r.height / 2, Math.max(r.width, 30));
    setTimeout(() => { if (!t) return; document.querySelectorAll(`[data-lid="${CSS.escape(id)}"]`).forEach(x => x.classList.add('lkz')); const L = list(); if (L.length > 1 && L.every(x => x.done) && L.some(x => x.id === id)) fly(); }, 30);
  }, true);
  function pop(x, y, s) { const d = document.createElement('div'); d.className = 'lkpop'; d.style.cssText = `left:${x}px;top:${y}px;--s:${s}px`; d.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join('') + '<u></u>'; document.body.appendChild(d); setTimeout(() => d.remove(), 700); }
  function fly() { const d = document.createElement('div'); d.className = 'lkfly'; d.innerHTML = `<b>오늘 할 일 끝!</b><img src="${AS}jump.webp" alt="">`; document.body.appendChild(d); setTimeout(() => d.remove(), 2100); }

  /* ───── 끌어 놓기: 마우스는 바로, 손가락은 꾹 누른 뒤 ───── */
  let D = null, justDrag = 0;
  const over = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest ? t.closest('.ksl[data-sd],.ktray') : null; };
  const begin = () => { D.on = true; document.body.classList.add('drgbody', 'lkdrag'); const g = D.g = document.createElement('div'); g.className = 'lkghost'; g.textContent = D.b.textContent; document.body.appendChild(g); D.b.classList.add('lkmv'); if (D.touch && navigator.vibrate) try { navigator.vibrate(15); } catch (e) { } move(D.x, D.y); };
  const move = (x, y) => { D.x = x; D.y = y; D.g.style.transform = `translate(${x - 60}px,${y - (D.touch ? 62 : 22)}px) rotate(-3deg)`; const o = over(x, y); if (o !== D.o) { if (D.o) D.o.classList.remove('gh'); if (o) o.classList.add('gh'); D.o = o; } const pad0 = 70; if (y < pad0) scrollBy(0, -12); else if (y > innerHeight - pad0) scrollBy(0, 12); };
  const end = ok => { const d = D; D = null; if (!d) return; clearTimeout(d.tm); if (!d.on) return; justDrag = Date.now(); document.body.classList.remove('drgbody', 'lkdrag'); d.g.remove(); d.b.classList.remove('lkmv'); if (d.o) d.o.classList.remove('gh'); if (ok && d.o) { if (d.o.dataset.sd) put(d.id, d.o.dataset.sd, +d.o.dataset.sp, d.x, d.y); else put(d.id); } else if (TF.render) TF.render(); };
  const put = (id, sd, sp, x, y) => { const i = S.items.find(v => v.id === id); if (!i) return; if (sd) { i.sd = sd; i.sp = sp; } else { delete i.sd; delete i.sp; } commit(); if (sd && x && fx()) pop(x, y, 46); };
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-drag]'); if (!b || e.button || !look()) return; D = { b, id: b.dataset.drag, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: e.pointerType !== 'mouse', pid: e.pointerId }; if (D.touch) D.tm = setTimeout(() => { if (D && !D.on) begin(); }, 280); });
  document.addEventListener('pointermove', e => { if (!D || e.pointerId !== D.pid) return; if (!D.on) { const far = Math.hypot(e.clientX - D.sx, e.clientY - D.sy); if (D.touch) { if (far > 9) { clearTimeout(D.tm); D = null; } return; } if (far < 5) return; begin(); } e.preventDefault(); move(e.clientX, e.clientY); });
  document.addEventListener('pointerup', e => { if (D && e.pointerId === D.pid) { if (D.on) { D.x = e.clientX; D.y = e.clientY; } end(true); } });
  document.addEventListener('pointercancel', () => end(false));
  document.addEventListener('touchmove', e => { if (D && D.on) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (D && D.touch || e.target.closest && e.target.closest('[data-drag]') && Date.now() - justDrag < 800) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-drag]')) e.preventDefault(); });
  document.addEventListener('click', e => { if (Date.now() - justDrag < 350) { e.preventDefault(); e.stopPropagation(); } }, true);

  /* ───── 동작 ───── */
  const box = (html, cls) => { const d = document.createElement('dialog'); d.className = 'dlg ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }); d.showModal(); return d; };
  const slotNm = (d, p) => `${md(d)}(${DW[day(d).getDay()]}) ${p}교시`;
  const edit = (k, log, title, fields, mk, el0) => { /* 습관·목표 추가/고치기/지우기 */
    const o = el0.dataset.id && arr(k).find(x => x.id === el0.dataset.id), d = box(`<form method="dialog"><h3>${title} ${o ? '고치기' : '추가'}</h3>${fields(o || {})}<div class="btns"><button value="ok" class="pri">저장</button>${o ? '<button value="del" formnovalidate>지우기</button>' : ''}<button value="x" formnovalidate>취소</button></div></form>`);
    d.querySelector('input').focus(); d.addEventListener('close', () => { if (d.returnValue === 'del' && o) { S[k] = arr(k).filter(x => x !== o); S[log] = arr(log).filter(x => !x.id.startsWith(o.id + '|')); commit(); } else if (d.returnValue === 'ok') { const f = Object.fromEntries(new FormData(d.querySelector('form'))), v = mk(f); if (!v) return; if (o) Object.assign(o, v); else S[k] = arr(k).concat(Object.assign({ id: uid() }, v)); commit(); } });
  };
  const flip = (k, id) => { const L = arr(k), i = L.findIndex(x => x.id === id); if (i >= 0) L.splice(i, 1); else L.push({ id }); S[k] = L; commit(); };
  Object.assign(A, {
    lkSet(el0) { S.profile.look = el0.dataset.k; const d = el0.closest('dialog'); if (d) d.close(); commit(); if (!d) window.scrollTo(0, 0); },
    lookPick() { const d = box(`<h3>화면 디자인 고르기</h3><p class="mu">누르면 바로 바뀝니다. 적어 둔 내용은 그대로이고, 설정에서 언제든 다시 바꿀 수 있어요.</p>${pickBox(1)}<div class="btns"><button type="button" data-x="1">닫기</button></div>`, 'wide'); d.addEventListener('close', () => { if (S.profile.look === undefined) { S.profile.look = ''; save(); } }); },
    lkMore() { UI.lkall = !UI.lkall; render(); },
    lkWeek(el0) { const n = +el0.dataset.d; UI.lkw = n ? (UI.lkw || 0) + n : 0; render(); },
    lkAdd() { ask('할 일 추가', [{ k: 't', label: '할 일', req: 1 }, { k: 'd', label: '기한', type: 'date', val: today() }], o => { if (!o.t.trim()) return; S.items.push({ id: uid(), title: o.t.trim(), date: o.d || today(), cat: 'todo', done: false }); commit(); }, '추가'); },
    lkDday() { const L = (S.dday || []).filter(x => x.date && dd(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)), c = L[0]; ask('디데이 정하기', [{ k: 't', label: '이름', val: c ? c.title : '', ph: '예: 학년말 성적 마감', req: 1 }, { k: 'd', label: '날짜', type: 'date', val: c ? c.date : '', req: 1 }], o => { if (!o.t.trim() || !o.d) return; if (c) { c.title = o.t.trim(); c.date = o.d; } else (S.dday = S.dday || []).push({ id: uid(), title: o.t.trim(), date: o.d }); commit(); }); },
    lkHabit(el0) { edit('habits', 'hlog', '습관', o => `<label>습관 이름<input name="name" required maxlength="20" value="${esc(o.name || '')}" placeholder="예: 스트레칭"></label>`, f => f.name.trim() && { name: f.name.trim() }, el0); },
    lkGoal(el0) { edit('goals', 'glog', '올해 목표', o => `<label>목표<input name="t" required maxlength="30" value="${esc(o.t || '')}" placeholder="예: 달리기"></label><label>일주일에 몇 번<select name="per">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === (o.per || 3) ? 'selected' : ''}>${n}번</option>`).join('')}</select></label>`, f => f.t.trim() && { t: f.t.trim(), per: +f.per }, el0); },
    lkHtog(el0) { flip('hlog', el0.dataset.id); }, lkGtog(el0) { flip('glog', el0.dataset.id); },
    lkSlot(el0) { /* 빈 교시를 누르면 넣을 일을 고름 */
      const { sd, sp } = el0.dataset, T = pool(), d = box(`<form method="dialog"><h3>${slotNm(sd, sp)}에 넣을 일</h3><div class="lkch">${T.slice(0, 30).map(i => `<button type="button" data-pk="${esc(i.id)}">${esc(i.title)}<small>${i.date ? md(i.date) + '까지' : ''}</small></button>`).join('')}</div><label>새로 적기<input name="n" maxlength="60" placeholder="예: 상담 일지 쓰기"></label><div class="btns"><button value="ok" class="pri">넣기</button><button value="x">취소</button></div></form>`);
      d.addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (b) { d.close(); put(b.dataset.pk, sd, +sp); } });
      d.addEventListener('close', () => { if (d.returnValue !== 'ok') return; const t = d.querySelector('[name=n]').value.trim(); if (t) { S.items.push({ id: uid(), title: t, date: sd, cat: 'todo', done: false, sd, sp: +sp }); commit(); } });
    },
    lkPut(el0) { const i = S.items.find(x => x.id === el0.dataset.id); if (!i) return; const d = box(`<h3>${esc(i.title)}</h3><p class="mu">${i.sd ? slotNm(i.sd, i.sp) : ''}${i.date ? ` · ${md(i.date)}까지` : ''}</p><div class="btns"><button type="button" class="pri" data-g="done">${i.done ? '완료 취소' : '완료'}</button>${i.sd ? '<button type="button" data-g="out">시간표에서 빼기</button>' : ''}<button type="button" data-g="open">자세히</button><button type="button" data-x="1">닫기</button></div>`); d.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; d.close(); if (b.dataset.g === 'done') { i.done = !i.done; commit(); } else if (b.dataset.g === 'out') put(i.id); else A.ncOpen(el0, e); }); },
    lkWhen(el0) { /* 끌지 않고 눌렀을 때: 이번 주 빈 교시에서 고름 */
      const i = S.items.find(x => x.id === el0.dataset.id), mon = wkMon(), B = []; if (!i) return; for (let k = 0; k < 5; k++) ttBase().forEach(p => { const d0 = plus(mon, k); if (d0 >= today() && !S.timetable[(k + 1) + '-' + p.p] && !placed(d0, p.p).length) B.push([d0, p.p]); });
      const d = box(`<h3>${esc(i.title)}</h3><p class="mu">넣을 빈 시간을 고르세요.</p><div class="lkch two">${B.map(([a, b]) => `<button type="button" data-s="${a}|${b}">${slotNm(a, b)}</button>`).join('') || '<p>이번 주에는 남은 빈 시간이 없어요. 다음 주로 넘겨 보세요.</p>'}</div><div class="btns"><button type="button" data-x="1">닫기</button></div>`); d.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; d.close(); const s = b.dataset.s.split('|'); put(i.id, s[0], +s[1]); });
    },
    lkAll() { /* 전체 메뉴판 */
      const clk = id => { const n = document.getElementById(id); if (n) n.click(); }, T = [['서랍', () => { const on = document.body.classList.toggle('lkdw'); if (on) { const s = document.querySelector('#dwbar summary'); if (s && !s.parentNode.open) s.click(); } }], ...(document.getElementById('scfab') ? [['손글씨 사진으로 넣기', () => clk('scfab')]] : []), ...(document.getElementById('ytfab') ? [['음악', () => clk('ytfab')]] : []), ['메신저 붙여넣기', () => A.ibx && A.ibx(document.body)], ['메뉴 고르기', () => A.navPick && A.navPick(document.body)], ['화면 순서', () => A.ordPick && A.ordPick(document.body)], ['제목 고치기', () => A.editTitle && A.editTitle(document.body)], ['화면 디자인', () => A.lookPick()]];
      const d = box(`<h3>전체</h3><div class="lkmenu">${menu().map(([p, v]) => `<a href="#/${p}" class="${p === curPg() ? 'on' : ''}">${PRE() ? ic(ICON[p] || 'clip') : svg(p)}<span>${esc(v)}</span></a>`).join('')}</div><div class="lktools">${T.map((t, i) => `<button type="button" data-t="${i}">${t[0]}</button>`).join('')}</div><div class="btns"><button type="button" data-x="1">닫기</button></div>`, 'wide lkalld');
      d.addEventListener('click', e => { const a = e.target.closest('.lkmenu a'), b = e.target.closest('[data-t]'); if (a) { e.preventDefault(); const h = a.getAttribute('href'); d.close(); setTimeout(() => go(h), 130); } else if (b) { d.close(); setTimeout(T[+b.dataset.t][1], 130); } });
    }
  });
  { const _k = A.skinToggle; A.skinToggle = function () { if (look()) { S.profile.look = ''; commit(); return toast('예전 화면으로 바꿨습니다. 새 디자인은 바로 위에서 다시 고를 수 있어요.'); } return _k.apply(this, arguments); }; }
  document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.lkf; if (!k) return; const o = S.profile.lkOff = Object.assign({}, S.profile.lkOff); if (e.target.checked) delete o[k]; else o[k] = 1; commit(); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.ksl[data-act]')) { e.preventDefault(); A.lkSlot(e.target); } });
  document.addEventListener('click', e => { if (document.body.classList.contains('lkdw') && !e.target.closest('#dwbar,dialog')) document.body.classList.remove('lkdw'); });

  /* 새 디자인이 처음 들어온 날 한 번만 고르기 창을 띄웁니다 */
  if (S.setup) render();
  R.classList.remove('lkwait'); R.style.background = '';
  const first = () => { if (!S.setup || S.profile.look !== undefined || window.TF_DEMO) return; if (document.querySelector('dialog[open]') || document.hidden) return void setTimeout(first, 4000); A.lookPick(); };
  setTimeout(first, 3500);
})();
