/* 학급 선거 앱 · 칠판. 선생님, 교실 큰 화면, 개표 때의 학생 태블릿이 같은 그림을 씁니다 */
'use strict';
const LOGO = `<b class="logo">${NAME}</b>`;
const kkum = (say, cls = '') => `<div class="kk ${cls}">${say ? `<p>${esc(say)}</p>` : ''}<span><img src="kkum.png" alt="꿈송이" width="150" height="150">${/crown/.test(cls) ? '<svg viewBox="0 0 60 36" aria-hidden="true"><path d="M4 32 8 8l13 11L30 3l9 16L52 8l4 24z" fill="#ffd23f" stroke="#17231d" stroke-width="3" stroke-linejoin="round"/></svg>' : ''}</span></div>`;
const JP = ['M5 6H35', 'M20 6V34', 'M20 19H32', 'M10 18V34', 'M3 34H37'];
const jeong = n => { let h = ''; for (let i = 0; i < n; i += 5) h += `<svg viewBox="0 0 40 40" aria-hidden="true">${JP.slice(0, Math.min(5, n - i)).map(d => `<path d="${d}"/>`).join('')}</svg>`; return h; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const confetti = () => `<div class="conf" aria-hidden="true">${Array.from({ length: 44 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ffe08a', '#ff7b6b', '#fff', '#8fd3b6', '#8fb8ff'][i % 5]};animation-delay:${(i * 83) % 1400}ms;animation-duration:${2200 + (i * 131) % 1500}ms"></i>`).join('')}</div>`;
const andJoin = a => a.join(', ');

/* P: 서버의 공개 칸(p). 이름과 득표는 연 만큼만 들어 있습니다 */
function boardHTML(P, who) {
  const hd = (l, r) => `<div class="bh"><b>${esc(l)}</b><span>${esc(r || '')}</span></div>`, R = P.R, item = P.kind === 'item';
  if (P.st === 'lobby') return `${hd(`${P.ti} ${P.head || '학급 임원 선거'}`, `${P.V}명 입장`)}<div class="lob"><div class="qrb">${qrSvg(stuUrl(P.code))}</div><div><p class="s1">QR을 찍거나 링크로 들어와</p><p class="s1">${P.who === 'adult' ? '이름을 쓰세요' : '학번과 이름을 쓰세요'}</p><p class="s2">입장 번호</p><p class="code">${P.code.slice(0, 3)} ${P.code.slice(3)}</p></div>${kkum('어서 와요! 승인되면 투표권이 생겨요', 'bob')}</div>`;
  if (P.st === 'vote') { const p = pct(P.i, P.V), full = P.i >= P.V && P.V; return `${hd(P.ti + ' ' + R.t, `${P.i} / ${P.V}명`)}<div class="tv"><div><p class="s2">투표율</p><p class="pc">${p}<small>%</small></p></div>${kkum(full ? '모두 투표했어요!' : p >= 50 ? '절반을 넘었어요' : '한 표 한 표가 소중해요', 'bob')}</div><div class="bar" role="img" aria-label="투표율 ${p}%"><i style="width:${p}%"></i></div><p class="names">${R.yn ? `${esc(R.c[0].n)} 찬반 투표` : (item ? '보기 ' : '후보 ') + R.c.map((c, i) => `${i + 1} ${esc(c.n)}`).join(', ')}</p>`; }
  if (P.st === 'count') {
    const s = P.sh, o = optsOf(R), hide = s.m === 'win', r = s.r; let h = hd(R.t + ' 개표', s.m === 'win' ? (r ? '개표 끝' : `${s.N}표`) : `${s.i} / ${s.N}장`);
    if (s.wait) return h + `<div class="tv"><p class="big">투표함을 엽니다</p>${kkum('두근두근!', 'shake')}</div>`;
    if (!hide || (r && !r.w.length)) h += hide ? '' : o.map((n, i) => `<div class="cd ${s.N > 60 ? 'many' : ''} ${r && r.w.some(x => x[1] === (R.yn ? R.c[0].n : n)) && !(R.yn && i) ? 'w' : ''} ${s.l === i && !r ? 'now' : ''}"><span>${esc(n)}</span><span class="m">${s.N > 60 ? `<i style="width:${pct(s.t[i], s.i)}%"></i>` : jeong(s.t[i])}</span><span class="v">${s.t[i]}표 <small>${pct(s.t[i], s.i)}%</small></span></div>`).join('') + (s.ab ? `<p class="names">기권 ${s.ab}표</p>` : '');
    if (r) { const w = r.w; h += w.length ? `<div class="tv win"><div>${w.map(x => `<p class="big"><small>${item ? '결정' : esc(x[0]) + ' 당선'}</small>${esc(x[1])}</p>`).join('')}</div>${kkum('축하해요!', 'crown jump')}</div>${confetti()}` : `<div class="tv"><p class="big">${esc(r.h)}</p>${kkum('끝까지 몰라요!', 'shake')}</div>`; if (r.s) h += `<p class="say">${esc(r.s)}</p>`; }
    else h += `<div class="tv"><p class="${s.hold ? 'big' : 'say'}">${s.hold ? (hide ? (item ? '결과는…' : '당선자는…') : '캐스팅 보트!') : s.l == null ? (s.i ? '표를 세고 있습니다' : '첫 표를 엽니다') : s.l < 0 ? '기권!' : esc(o[s.l]) + '!'}</p>${kkum(s.hold ? '두구두구두구' : '', s.hold ? 'shake' : 'mini')}</div>`;
    return h;
  }
  return `${hd(`${P.ti} ${item ? P.head : P.head.replace(/ 선거$/, '')}`)}<div class="tv win"><div>${P.win.map(w => `<p class="big"><small>${esc(w[0])}</small>${esc(w[1])}</p>`).join('') || '<p class="big">선거를 마쳤습니다</p>'}</div>${kkum(who === 'stu' ? '모두 고생했어요!' : item ? '우리가 정했어요!' : '우리 반을 부탁해요!', 'crown bob')}</div>${confetti()}`;
}
/* 바뀔 때마다 알맞은 소리 하나 */
let sndWas = ''; function sound(P) { const s = P.sh, k = P.st !== 'count' || s.wait ? P.st : s.r ? 'r' + P.rn : s.hold ? 'h' + P.rn : 'i' + s.i; if (k === sndWas) return; const first = !sndWas; sndWas = k; if (first) return; SND.play(P.st !== 'count' || s.wait ? '' : s.r ? (s.r.w.length ? 'win' : 'tie') : s.hold ? 'hold' : s.i ? 'tick' : ''); }

/* ── 교실 큰 화면(#b=) ── */
async function bigBoard(code) {
  $('#app').innerHTML = `<main class="full"><div class="ft">${LOGO}<button class="btn gh" id="fs">전체 화면으로</button></div><div class="board" id="bd" aria-live="polite"></div></main>`;
  $('#fs').onclick = () => document.documentElement.requestFullscreen?.().catch(() => { });
  stay(); document.addEventListener('visibilitychange', stay); let was = '';
  for (; ;) {
    let P = null, bad = false; try { P = await api(ROOM(code) + '/p'); } catch (e) { bad = true; }
    if (P) { P.code = code; fix(P); const j = JSON.stringify(P); if (j !== was) { was = j; $('#bd').innerHTML = boardHTML(P, 'big'); sound(P); } } else if (!bad && !was) $('#bd').innerHTML = '<p class="big">열린 선거가 없습니다</p>';
    await wait(P && P.st === 'count' ? 700 : P && P.st === 'end' ? 6000 : 1600);
  }
}
/* 서버는 빈 목록을 지우므로 되돌려 놓습니다 */
function fix(P) { P.win = P.win || []; P.head = P.head || '학급 임원 선거'; P.i = P.i || 0; P.V = P.V || 0; if (P.R) P.R.c = P.R.c || []; if (P.sh) { P.sh.t = P.sh.t || []; if (P.sh.r) P.sh.r.w = P.sh.r.w || []; } return P; }
