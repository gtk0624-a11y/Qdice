/* look.js — 화면 디자인 4가지 + 3D 도디쌤 + 움직임 효과 (모양은 look.css, 그림은 look/ 폴더)
   night 야간 경기장 · poster 빨강 검정 포스터 · sky 하늘 섬 오르기 · block 색 블록 수첩 · '' 예전 화면
   고른 디자인은 이 기기에만 저장합니다: chamgwan-v2-look {k:디자인, fx:움직임}
   처음 여는 기기는 같은 브라우저의 업무파탈에서 고른 디자인을 따라가고, 없으면 하늘 섬입니다.
   참관록 데이터는 읽기만 합니다. index.html이 CGL.after(화면 그린 뒤)·CGL.tick(값이 바뀐 뒤)을 부릅니다. */
window.CGL = (() => {
  'use strict';
  const R = document.documentElement, KEY = 'chamgwan-v2-look', A = 'look/';
  const LOOKS = [['sky', '하늘 섬 오르기', '#DDF3FA'], ['night', '야간 경기장', '#070D1E'], ['poster', '빨강 검정 포스터', '#111111'], ['block', '색 블록 수첩', '#ECECE7']];
  const ok = k => LOOKS.some(x => x[0] === k);
  const $ = (s, p) => (p || document).querySelector(s), $$ = (s, p) => [...(p || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const phone = () => innerWidth < 760;
  let set = null, ctx = null, last = null, lastLook = null, lastSent = null, lastFull = null;
  try { set = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (!set || typeof set !== 'object' || !(set.k === '' || ok(set.k))) {
    let g = ''; try { g = ((JSON.parse(localStorage.getItem('travailfatal.v1')) || {}).profile || {}).look; } catch (e) { }
    set = { k: ok(g) ? g : 'sky', fx: 1 };
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { } };
  const look = () => set.k, pre = () => ({ night: 'n', poster: 'p', sky: 's', block: 's' })[set.k];
  const ic = n => `<img class="lki" src="${A}${pre()}-${n}.webp" alt="">`;
  const apply = () => {
    if (set.k) R.dataset.look = set.k; else delete R.dataset.look;
    const m = $('meta[name=theme-color]'); if (m) m.content = (LOOKS.find(x => x[0] === set.k) || [0, 0, '#151515'])[2];
  };
  apply();

  /* ───── 쓰기 화면: 지금까지 쓴 만큼을 칸으로 ───── */
  const fill = s => String(s == null ? '' : s).trim() !== '';
  const areaIc = (n, i) => /설계|목표|계획/.test(n) ? 'target' : /참여|발표|토의|토론|모둠|소감/.test(n) ? 'horn' : /평가|피드백/.test(n) ? 'chart' : /운영|분위기|도구/.test(n) ? 'gear' : /탐구|실험/.test(n) ? 'folder' : /교수|학습|설명|판서/.test(n) ? 'board' : ['board', 'target', 'horn', 'chart', 'gear'][i % 5];
  const steps = r => {
    const I = r.info || {}, nf = ['date', 'period', 'cls', 'subj', 'teacher', 'observer', 'unit', 'topic'].filter(k => fill(I[k])).length, fl = (r.flow || []).length;
    const ops = r.qs && r.qs.length ? r.qs.map((q, i) => (r.ans || {})[i]) : [r.good, r.sugg, r.learn], no = ops.filter(fill).length;
    const S = [{ n: '수업 정보', s: `${nf} / 8칸`, on: nf >= 5 && fill(I.teacher), i: 'clip', c: 0 }, { n: '수업 흐름 메모', s: fl ? `${fl}줄 기록` : '아직 없음', on: fl > 0, i: 'clock', c: 1 }];
    let n = 0, t = 0;
    const ar = (r.areas || []).map((a, ai) => { const T = a.items.length, d = a.items.filter((x, ii) => (r.ev || {})[ai + '.' + ii]).length; n += d; t += T; S.push({ n: a.n, s: `${d} / ${T} 평가`, on: T > 0 && d === T, i: areaIc(a.n, ai), c: 2 + ai }); return [a.n, d, T]; });
    S.push({ n: '종합 의견', s: `${no} / ${ops.length} 작성`, on: no === ops.length, i: 'pen', c: 2 + ar.length });
    if (r.room) S.push({ n: '제출', s: r.sent ? '제출 완료' : '아직 안 냄', on: !!r.sent, i: 'folder', c: -1 });
    return { S, n, t, pc: t ? Math.round(n / t * 100) : 0, ar, no, nt: ops.length, flow: r.flow || [] };
  };
  const CK = '<span class="lkc"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.5L19 7.5"/></svg></span>';
  const listHTML = M => {
    const cols = phone() ? 2 : 3, sky = look() === 'sky';
    return (sky ? '<svg class="lkpath" aria-hidden="true"><path/></svg>' : '') + M.S.map((s, i) => {
      const r = Math.floor(i / cols), c = r % 2 ? cols - 1 - i % cols : i % cols, pos = sky ? `;grid-row:${r + 1};grid-column:${c + 1};--dy:${!phone() && c === 1 ? 20 : 0}px` : '';
      return `<button type="button" class="lkt${s.on ? ' on' : ''}" data-lk="go" data-c="${s.c}" style="--i:${i}${pos}" aria-label="${esc(s.n + ', ' + s.s + (s.on ? ', 끝냄' : ''))}"><span class="st">${ic(s.i)}</span><span class="lb"><b>${esc(s.n)}</b><small>${esc(s.s)}</small></span>${CK}</button>`;
    }).join('');
  };
  const widgets = M => {
    const st = ['도입', '전개', '정리'].map(k => [k, M.flow.filter(f => f.s === k).length]), mx = Math.max(5, M.flow.length);
    return `<div class="w or"><h4>관찰 평가</h4><strong>${M.pc}<small>%</small></strong><div class="sg">${Array.from({ length: Math.min(M.t, 24) }, (_, i) => `<i class="${i < Math.round(M.n / M.t * Math.min(M.t, 24)) ? 'on' : ''}"></i>`).join('')}</div><p>${M.t}개 가운데 ${M.n}개 평가</p></div>
    <div class="w bl"><h4>관점별</h4><div class="br">${M.ar.slice(0, 6).map(([n, d, T], i) => `<span title="${esc(n)}"><i style="height:${T ? d / T * 100 : 0}%"></i><b class="${d ? '' : 'lo'}">${i + 1}</b></span>`).join('')}</div></div>
    <div class="w ye"><h4>수업 흐름 메모</h4><strong>${M.flow.length}<small>줄</small></strong><p>${st.map(([k, n]) => `${k} ${n}`).join(' · ')}</p></div>
    <div class="w pi"><h4>종합 의견</h4><strong>${M.no}<small>/ ${M.nt}</small></strong><p>${M.no === M.nt ? '모두 적었어요' : `${M.nt - M.no}칸 남음`}</p></div>`;
  };
  /* 하늘 섬: 돌과 돌 사이 점선 */
  const path = () => {
    const H = $('.lkh'), D = H && $('.lkd', H); if (D) H.style.setProperty('--bh', D.offsetTop + D.offsetHeight + 'px'); /* 좁은 화면: 배경 그림은 제목 칸까지만 */
    const L = $('.lkl'), v = L && $('.lkpath', L); if (!v) return;
    const b = L.getBoundingClientRect(), P = $$('.st', L).map(e => { const r = e.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; });
    let d = ''; P.forEach((p, i) => { if (!i) { d = `M${p[0]} ${p[1]}`; return; } const q = P[i - 1], dy = p[1] - q[1]; if (dy > 50) { const o = q[0] > b.width / 2 ? 46 : -46; d += ` C${q[0] + o} ${q[1] + dy * .35} ${p[0] + o} ${p[1] - dy * .35} ${p[0]} ${p[1]}`; } else d += ` L${p[0]} ${p[1]}`; });
    $('path', v).setAttribute('d', d);
  };
  const cards = () => $$('#app>section.card').filter(s => !s.querySelector('#plD') && !s.classList.contains('lktp'));
  const buildWrite = r => {
    const h = $('#app>.hero'); if (!h) return; const M = steps(r), row = $('.hrow', h), tp = $('.tpls', h), td = $('.tdesc', h), txt = row.firstElementChild, btn = row.lastElementChild;
    h.classList.add('lkh');
    const d = document.createElement('div'); d.className = 'lkd'; d.innerHTML = `<strong class="lkbig"><span>${M.pc}</span><i>%</i></strong><div class="lktx"></div><div class="lkac"><button type="button" class="btn acc" data-lk="next">이어서 쓰기</button><button type="button" class="btn ghost" data-act="preview">A4로 보기</button></div><div class="lkch"><img src="${A}${look() === 'block' ? 'read' : 'jump'}.webp" alt="">${look() === 'poster' ? ic('pen').replace('lki', 'lki f1') + ic('clock').replace('lki', 'lki f2') : ''}</div>`;
    $('.lktx', d).append(txt); $('.lkac', d).append(btn); btn.classList.remove('sm');
    if (tp) { const c = document.createElement('section'); c.className = 'card lktp'; c.innerHTML = '<div class="ah"><h3>수업 유형</h3></div>'; c.append(tp); if (td) c.append(td); h.after(c); } else if (td) $('.lktx', d).append(td);
    h.textContent = ''; if (look() === 'night' || look() === 'sky') h.insertAdjacentHTML('beforeend', `<div class="lkbg"><img src="${A}${look()}.webp" alt=""></div>`);
    h.append(d); h.insertAdjacentHTML('beforeend', `${look() === 'block' ? `<div class="lkws">${widgets(M)}</div>` : ''}<div class="lkl">${listHTML(M)}</div>`);
    path(); lastFull = r.id + '|' + (M.t && M.n === M.t);
  };
  const HEAD = { list: 'folder', room: 'cal', collect: 'horn', obs: 'pen', write: 'pen' };
  const buildHead = () => {
    let h = $('#app>.hero');
    if (!h && ctx.tab === 'list') { h = document.createElement('section'); h.className = 'hero'; h.innerHTML = `<h2>내 기록</h2><p class="sub">이 기기에 모아 둔 참관록 ${ctx.n || 0}건</p>`; const b = $('#app>.banner'); b ? b.after(h) : $('#app').prepend(h); }
    if (!h) return; h.classList.add('lkph');
    h.insertAdjacentHTML('beforeend', `<span class="lkpi">${ic(ctx.tab === 'room' && ctx.adm ? 'clip' : HEAD[ctx.tab] || 'pen')}</span><img class="lkpc" src="${A}${ctx.tab === 'collect' ? 'call' : ctx.tab === 'room' ? 'jump' : 'read'}.webp" alt="">`);
  };
  /* 아래 메뉴 그림 */
  const nav = () => $$('nav.tabs .i3').forEach(i => {
    if (!i.dataset.o) i.dataset.o = i.getAttribute('src');
    const b = i.closest('button').dataset.t, n = b === 'write' ? 'pen' : b === 'list' ? 'folder' : b === 'collect' ? 'horn' : i.classList.contains('c') ? 'cal' : 'clip';
    const s = look() ? `${A}${pre()}-${n}.webp` : i.dataset.o; if (i.getAttribute('src') !== s) i.src = s;
  });

  function after(c) {
    ctx = c; nav(); const k = look();
    if (c.tab === 'list') { const s = document.createElement('section'); s.className = 'card lkset'; s.innerHTML = `<div class="ah"><h3>화면 디자인</h3></div>${pick()}`; const f = $('#app>footer'); f ? f.before(s) : $('#app').append(s); }
    if (k) { if (c.tab === 'write' && c.R) buildWrite(c.R); else buildHead(); }
    const key = c.tab + (c.sub || ''); if (k && (key !== last || k !== lastLook)) enter(last !== null); last = key; lastLook = k;
    sentCheck();
  }
  function sentCheck() { const r = ctx && ctx.R; if (!r || !r.room) { lastSent = null; return; } const s = r.id + '|' + (r.sent || ''); if (lastSent && lastSent.split('|')[0] === r.id && lastSent !== s && r.sent) fly('제출 완료!'); lastSent = s; }
  let tq = 0;
  function tick() {
    if (!look() || !ctx || ctx.tab !== 'write' || !ctx.R || tq) return;
    tq = requestAnimationFrame(() => {
      tq = 0; const h = $('.lkh'), r = ctx.R; if (!h) return; const M = steps(r);
      $('.lkbig span', h).textContent = M.pc; $('.lkl', h).innerHTML = listHTML(M); const w = $('.lkws', h); if (w) w.innerHTML = widgets(M); path();
      const f = r.id + '|' + !!(M.t && M.n === M.t); if (lastFull !== f && lastFull && lastFull.split('|')[0] === r.id && M.t && M.n === M.t) fly('관찰 평가 끝!'); lastFull = f; sentCheck();
    });
  }

  /* ───── 디자인 고르기 ───── */
  function pick() { return `<div class="lkpick">${LOOKS.map(([k, v]) => `<button type="button" data-lk="set" data-k="${k}" class="${look() === k ? 'on' : ''}" aria-pressed="${look() === k}"><img src="${A}t-${k}.webp" alt="" loading="lazy"><b>${v}</b></button>`).join('')}</div><div class="lkopt"><button type="button" data-lk="set" data-k="" class="old${look() ? '' : ' on'}" aria-pressed="${!look()}">예전 화면 그대로</button><label><input type="checkbox" data-lkfx ${set.fx ? 'checked' : ''}> 움직이는 효과</label></div>`; }
  const close = () => { const d = $('#lkdlg'); if (d) d.remove(); };
  const open = () => { close(); const d = document.createElement('div'); d.id = 'lkdlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '화면 디자인'); d.innerHTML = `<div class="box"><div class="ah"><h3>화면 디자인</h3><button type="button" class="del" data-lk="close" aria-label="닫기">×</button></div>${pick()}</div>`; document.body.append(d); $('.del', d).focus(); };

  /* ───── 슝슝 효과 ───── */
  const fx = () => !!look() && !!set.fx && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cover = null, et = 0;
  const sheet = c => { const d = document.createElement('div'); d.className = 'lkfx ' + c; d.innerHTML = '<i></i><i></i><i></i>'; document.body.append(d); return d; };
  function enter(sweep) {
    if (!fx()) { if (cover) cover.remove(); cover = null; return; }
    const d = cover || (sweep ? sheet('') : null); cover = null; if (d) { d.className = 'lkfx out'; setTimeout(() => d.remove(), 640); }
    const b = document.body; b.classList.remove('lkgo'); void b.offsetWidth; b.classList.add('lkgo'); clearTimeout(et); et = setTimeout(() => b.classList.remove('lkgo'), 1400);
  }
  function pop(e) { const r = e.getBoundingClientRect(), d = document.createElement('div'); d.className = 'lkpop'; d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--s:${Math.min(Math.max(r.height, 30), 60)}px`; d.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join('') + '<u></u>'; document.body.append(d); setTimeout(() => d.remove(), 700); }
  function fly(t) { if (!fx()) return; const d = document.createElement('div'); d.className = 'lkfly'; d.innerHTML = `<b>${t}</b><img src="${A}jump.webp" alt="">`; document.body.append(d); setTimeout(() => d.remove(), 2100); }

  const goTo = e => { if (!e) return; const hd = $('header'), y = e.getBoundingClientRect().top + scrollY - (hd ? hd.offsetHeight : 0) - 12; scrollTo({ top: y, behavior: fx() ? 'smooth' : 'auto' }); };
  const secOf = c => +c < 0 ? $('.endbar') : cards()[+c];
  let pass = false;
  document.addEventListener('click', e => {
    const n = e.target.closest && e.target.closest('nav.tabs button');
    if (n && !pass && fx() && !n.classList.contains('on')) { e.stopPropagation(); e.preventDefault(); if (cover) return; const c = cover = sheet('in'); setTimeout(() => { pass = true; try { n.click(); } finally { pass = false; } setTimeout(() => { if (cover === c) { c.remove(); cover = null; } }, 60); }, 190); return; }
    const ev = e.target.closest && e.target.closest('[data-act="ev"],[data-act="rate"]'); if (ev && fx() && !ev.classList.contains('on')) pop(ev);
    if (e.target.id === 'lkdlg') { close(); return; }
    const b = e.target.closest && e.target.closest('[data-lk]'); if (!b) return; const a = b.dataset.lk;
    if (a === 'open') open(); else if (a === 'close') close();
    else if (a === 'go') goTo(secOf(b.dataset.c));
    else if (a === 'next') { const u = $('.lkl .lkt:not(.on)'); goTo(u ? secOf(u.dataset.c) : $('.endbar')); }
    else if (a === 'set') { const inl = !!b.closest('.lkset'); set.k = b.dataset.k; save(); apply(); close(); if (api.render) api.render(); if (inl) goTo($('.lkset')); else scrollTo(0, 0); }
  }, true);
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.lkfx !== undefined) { set.fx = e.target.checked ? 1 : 0; save(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  let rz = 0, rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rz); rz = setTimeout(tick, 200); });
  addEventListener('load', path);
  const api = { after, tick, render: null, look };
  return api;
})();
