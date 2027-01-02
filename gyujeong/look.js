/* look.js — 규정줍줍 화면 디자인 4가지 + 3D 그림 + 움직이는 효과 (모양은 look.css, 그림은 look/ 폴더)
   night 야간 경기장 · poster 빨강 검정 포스터 · sky 하늘 섬 오르기 · block 색 블록 수첩 · '' 예전 화면 그대로
   따로 열면: 설정 맨 위 「화면 디자인」에서 고름. localStorage gj.look(디자인) gj.lookFx('0'이면 효과 끔) gj.lookSeen(고르기 창을 본 적 있음)
   업무파탈 안: 업무파탈에서 고른 디자인을 그대로 따라감. data-as 는 그림 폴더(업무파탈 안에서는 ../look/ 을 함께 씀).
   검색·저장 자료·원문 PDF 보기·형광펜 인쇄는 건드리지 않습니다. 규정 원문 글자(.cx 등)도 바꾸지 않습니다. */
(function () {
  'use strict';
  const R = document.documentElement, ME = document.currentScript, AS = ME.dataset.as || 'look/', OWN = 'look/';
  const LOOKS = [['sky', '하늘 섬 오르기'], ['night', '야간 경기장'], ['poster', '빨강 검정 포스터'], ['block', '색 블록 수첩']];
  const ok = k => LOOKS.some(x => x[0] === k), PRE = { night: 'n', poster: 'p', sky: 's', block: 's' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  let PD = null; try { if (window.parent !== window) PD = window.parent.document.documentElement; } catch (e) { }
  const EMB = window.parent !== window;
  const prof = () => { try { return JSON.parse(get('travailfatal.v1') || '{}').profile || {}; } catch (e) { return {}; } };
  const look = () => { if (EMB) return PD && ok(PD.dataset.look) ? PD.dataset.look : ''; const k = get('gj.look'); if (k !== null) return ok(k) ? k : ''; const t = prof().look; return ok(t) ? t : 'sky'; };
  const fx = () => !!R.dataset.gl && !matchMedia('(prefers-reduced-motion:reduce)').matches && (EMB ? !(prof().lkOff || {}).fx : get('gj.lookFx') !== '0');
  const setAttr = () => { const k = look(); if (k) R.dataset.gl = k; else delete R.dataset.gl; R.classList.toggle('glon', fx()); };
  if (EMB) R.classList.add('glemb');
  setAttr(); /* 머리말에서 먼저 정해 두어 예전 화면이 잠깐 비치지 않음 */

  /* ───── 그림글자 → 3D 그림 (예전 화면을 고르면 원래 그림글자가 다시 보임) ───── */
  const E3 = { '📚': 'folder', '📄': 'folder', '📦': 'folder', '📑': 'book', '📘': 'book', '📖': 'book', '🔁': 'book', '⭐': 'target', '🧪': 'target', '📝': 'clip', '⚙': 'gear', '🕘': 'clock', '📅': 'cal', '🏷': 'pen', '🤖': 'pen', '🪄': 'pen', '📌': 'board', '⚖': 'board', '🏫': 'board', '🖥': 'board', '📲': 'board', '⚠️': 'horn', '📮': 'horn' };
  const RX = new RegExp('(' + Object.keys(E3).join('|') + ')\\uFE0F?', 'u'), SKIP = '.gem,.cx,.src b,.ct,.up,.sx,.lawx,.gx,.doc .dn b,.ckfull,.ckcl,.ckx,.ckln,.gi,textarea,input,select,option,script,style,mark,#pvBody,#tMain,#tSub,.m.me';
  const src = n => AS + (PRE[R.dataset.gl] || 's') + '-' + n + '.webp';
  const pic = n => { const i = document.createElement('img'); i.className = 'gi'; i.alt = ''; i.dataset.n = n; i.src = src(n); return i; };
  const face = i => { if (!i.dataset.o) { const s = i.getAttribute('src') || ''; if (!/(ggumsong\.png|dodi\.jpg)$/.test(s)) return; i.dataset.o = s; } const w = R.dataset.gl ? (i.closest('.hello') ? AS + 'read.webp' : OWN + 'face.webp') : i.dataset.o; if (i.getAttribute('src') !== w) i.src = w; };
  function dress(root) {
    if (root.nodeType === 3) root = root.parentElement; if (!root || root.nodeType !== 1 || root.closest(SKIP)) return;
    (root.matches('img') ? [root] : root.querySelectorAll('img')).forEach(face);
    const T = [], w = document.createTreeWalker(root, 4); let n; while ((n = w.nextNode())) if (RX.test(n.nodeValue) && !n.parentElement.closest(SKIP)) T.push(n);
    T.forEach(t => { let c = t, m; while ((m = RX.exec(c.nodeValue))) { const a = c.splitText(m.index), rest = a.splitText(m[0].length), s = document.createElement('span'), e = document.createElement('span'); s.className = 'gie'; e.className = 'gem'; a.replaceWith(s); e.appendChild(a); s.append(e, pic(E3[m[1]])); c = rest; } });
  }

  /* ───── 화면 뼈대: 배경 그림 · 이름 붙은 큰 단추 · 첫 화면/대화 중 ───── */
  const $ = id => document.getElementById(id);
  const BTN = { btnDocs: ['folder', '내 문서'], btnIdx: ['book', '색인'], btnSaved: ['target', '저장함'], btnCheck: ['clip', '서류 점검'], btnSet: ['gear', '설정'] };
  let bg, last = '';
  const scene = () => { const k = R.dataset.gl; bg.innerHTML = k === 'night' || k === 'sky' ? `<img class="sc" src="${AS}${k}.webp" alt="">` : k === 'poster' ? `<img class="ch" src="${AS}jump.webp" alt=""><img class="f f1" src="${AS}p-horn.webp" alt=""><img class="f f2" src="${AS}p-book.webp" alt="">` : k === 'block' ? `<img class="ch" src="${AS}read.webp" alt="">` : ''; };
  const sizeT = () => { const t = $('tMain').textContent.trim(), w = Math.max(...t.split(/\s+/).map(x => x.length), 4); R.style.setProperty('--tw', w); R.classList.toggle('gllong', t.length > 11); };
  const talk = () => R.classList.toggle('gltalk', !!document.querySelector('#msgs .m.me'));
  function font() { if (!R.dataset.gl || $('glfont')) return; const l = document.createElement('link'); l.id = 'glfont'; l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'; document.head.appendChild(l); }
  function apply() {
    setAttr(); const k = R.dataset.gl || '', tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = { night: '#070D1E', poster: '#E4211B', sky: '#4FC0EE', block: '#ECECE7' }[k] || '#1f3a68';
    font(); scene(); document.querySelectorAll('.gi').forEach(i => { i.src = src(i.dataset.n); }); document.querySelectorAll('img').forEach(face); box(); last = k;
  }
  const picks = () => LOOKS.map(([k, v]) => `<button type="button" data-glset="${k}" class="${(R.dataset.gl || '') === k ? 'on' : ''}"><img src="${OWN}t-${k}.webp" alt="" loading="lazy"><b>${v}</b></button>`).join('') + `<button type="button" data-glset="" class="old ${R.dataset.gl ? '' : 'on'}"><b>예전 화면 그대로</b></button>`;
  function box() {
    const b = $('glset'); if (b) b.innerHTML = '<h3>화면 디자인</h3>' + (EMB ? '<p class="hint">업무파탈에서 고른 디자인을 그대로 따라가요. 바꾸려면 업무파탈 설정 맨 위 「화면 디자인」에서 고르세요.</p><div class="row"><button class="b s" type="button" data-glset="#">업무파탈 설정 열기</button></div>' : `<p class="hint">누르면 바로 바뀌어요. 넣은 문서와 저장함은 그대로예요.</p><div class="glpick">${picks()}</div><label class="glfxl"><input type="checkbox" id="glfx" ${get('gj.lookFx') === '0' ? '' : 'checked'}> 움직이는 효과</label>`);
    const p = $('glfirst'); if (p) p.querySelector('.glpick').innerHTML = picks();
  }

  /* ───── 슝슝 효과 ───── */
  function sweep() { if (!fx()) return; const d = document.createElement('div'); d.className = 'glfx'; d.innerHTML = '<i></i><i></i><i></i>'; document.body.appendChild(d); setTimeout(() => d.remove(), 900); }
  function pop(x, y) { const d = document.createElement('div'); d.className = 'glpop'; d.style.cssText = `left:${x}px;top:${y}px`; d.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join('') + '<u></u>'; document.body.appendChild(d); setTimeout(() => d.remove(), 750); }
  function fly(t) { const d = document.createElement('div'); d.className = 'glfly'; d.innerHTML = `<b></b><img src="${AS}jump.webp" alt="">`; d.firstChild.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
  function hop() { bg.classList.remove('hop'); void bg.offsetWidth; bg.classList.add('hop'); }

  document.addEventListener('DOMContentLoaded', () => {
    const top = document.querySelector('header.top'), msgs = $('msgs');
    bg = document.createElement('div'); bg.id = 'glbg'; bg.setAttribute('aria-hidden', 'true'); document.body.prepend(bg);
    const pan = document.createElement('div'); pan.id = 'glpan'; top.after(pan);
    Object.keys(BTN).forEach(id => { const b = $(id); if (!b) return; const t = [...b.childNodes].find(x => x.nodeType === 3 && x.nodeValue.trim()); if (t) { const s = document.createElement('span'); s.className = 'gem'; t.replaceWith(s); s.appendChild(t); } const l = document.createElement('span'); l.className = 'gl'; l.textContent = BTN[id][1]; b.prepend(pic(BTN[id][0]), l); });
    const first = document.querySelector('#pSet .sb'); if (first) { const s = document.createElement('div'); s.id = 'glset'; first.prepend(s); }
    dress(document.body); sizeT(); apply(); talk();
    const mo = new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(dress)));
    document.querySelectorAll('#msgs,#warn,.panel,#ck').forEach(n => mo.observe(n, { childList: true, subtree: true }));
    new MutationObserver(L => L.forEach(m => { /* #btnPin 글은 휴대폰에서 바뀜 */ dress($('btnPin')); })).observe($('btnPin'), { childList: true }); dress($('btnPin'));
    new MutationObserver(() => sizeT()).observe($('tMain'), { childList: true, characterData: true, subtree: true });
    new MutationObserver(L => { talk(); if (fx() && L.some(m => [...m.addedNodes].some(n => n.classList && n.classList.contains('me')))) hop(); const q = R.dataset.gl && L.map(m => [...m.addedNodes].find(n => n.classList && n.classList.contains('me'))).find(Boolean); if (q) { clearTimeout(talk.t); talk.t = setTimeout(() => { if (q.isConnected) q.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 420); /* 물은 말과 답 첫 줄이 맨 위에 오게 */ } }).observe(msgs, { childList: true });
    document.querySelectorAll('.panel').forEach(p => { let on = false; new MutationObserver(() => { const o = p.classList.contains('on'); if (o && !on) sweep(); on = o; }).observe(p, { attributes: true, attributeFilter: ['class'] }); });
    /* 문서를 다 넣으면 캐릭터가 뛰어감 (처음 열 때 세는 것은 빼고) */
    let n0 = 0, busy = 0; if ($('prog')) new MutationObserver(() => { if ($('prog').querySelector('.prog')) busy = Date.now(); }).observe($('prog'), { childList: true });
    new MutationObserver(() => { const n = +$('docCnt').textContent || 0; if (n > n0 && Date.now() - busy < 4000 && fx()) { clearTimeout(fly.t); fly.t = setTimeout(() => fly('문서 넣기 끝!'), 250); } n0 = n; }).observe($('docCnt'), { childList: true, characterData: true, subtree: true });
    document.addEventListener('click', e => {
      const s = e.target.closest('[data-glset]');
      if (s) {
        const k = s.dataset.glset; if (k === '#') { try { window.parent.location.hash = '#/set'; } catch (x) { } return; }
        put('gj.look', k); put('gj.lookSeen', '1'); apply(); sweep(); return;
      }
      if (e.target.closest('[data-glok]') || e.target.id === 'glfirst') { put('gj.lookSeen', '1'); const p = $('glfirst'); if (p) p.remove(); return; }
      const v = e.target.closest('[data-act="save"],[data-ck="mark"][data-m="ok"]'); if (v && fx()) { const r = v.getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height / 2); }
    }, true);
    document.addEventListener('change', e => { if (e.target.id === 'glfx') { put('gj.lookFx', e.target.checked ? '1' : '0'); R.classList.toggle('glon', fx()); } });
    if (EMB) {
      if (PD) new MutationObserver(() => { if ((ok(PD.dataset.look) ? PD.dataset.look : '') !== last) apply(); }).observe(PD, { attributes: true, attributeFilter: ['data-look'] });
      /* 말풍선으로 옮겨 갈 때 바깥 업무파탈 화면까지 같이 밀려 내려가지 않게 */
      const o = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (a) { if (!msgs.contains(this)) return o.call(this, a); const r = this.getBoundingClientRect(), q = msgs.getBoundingClientRect(), end = a && a.block === 'end'; msgs.scrollTo({ top: msgs.scrollTop + (end ? r.bottom - q.bottom : r.top - q.top - 8), behavior: a && a.behavior || 'auto' }); };
    } else if (!get('gj.lookSeen') && !/[?&]demo\b/.test(location.search)) {
      const p = document.createElement('div'); p.id = 'glfirst'; p.className = 'panel on'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', '화면 디자인 고르기');
      p.innerHTML = `<div class="sheet"><div class="sh"><span>화면을 골라 보세요</span><button type="button" data-glok="1" aria-label="닫기">✕</button></div><div class="sb"><div class="glpick">${picks()}</div><p class="hint">나중에 [설정] 맨 위에서 언제든 바꿀 수 있어요.</p><div class="row"><button class="b" type="button" data-glok="1">이 화면으로 쓰기</button></div></div></div>`;
      document.body.appendChild(p);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('glfirst')) { put('gj.lookSeen', '1'); $('glfirst').remove(); } });
    }
  });
  /* 화면을 그대로 인쇄할 때는 꾸밈을 빼고 */
  addEventListener('beforeprint', () => { delete R.dataset.gl; }); addEventListener('afterprint', setAttr);
})();
