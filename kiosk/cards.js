/* 꿈카드 · 카드 앞뒷면. 치수 단위 var(--u) = 1mm (인쇄) 또는 화면용 px */
const stageOf = cum => { let k = 0; STAGE.forEach((s, i) => { if ((cum || 0) >= s.at) k = i; }); return k; };
const nextAt = cum => { const s = STAGE[stageOf(cum) + 1]; return s ? s.at : null; };
const cimg = n => `img/${n}.webp`;
function qrSvg(text, lv = 'M') {
  const q = qrcode(0, lv); if (/^[0-9A-Z $%*+\-./:]+$/.test(text)) q.addData(text, 'Alphanumeric'); else q.addData(text); q.make();
  const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#111" d="${d}"/></svg>`;
}
const star4 = (x, y, r, f) => `<path fill="${f}" d="M${x} ${y - r}Q${x + r * .16} ${y - r * .16} ${x + r} ${y}Q${x + r * .16} ${y + r * .16} ${x} ${y + r}Q${x - r * .16} ${y + r * .16} ${x - r} ${y}Q${x - r * .16} ${y - r * .16} ${x} ${y - r}z"/>`;
/* o = {name, g, c, n, kind, cum, card, school, badges, url} */
function cardFront(o, skin) {
  const K = KINDS[o.kind] || KINDS.cotton, s = stageOf(o.cum), nm = escH(o.name || ''), cls = `${o.g}-${o.c}`, no = o.n, mini = qrSvg('KC:' + o.card);
  const st = `--c1:${K.c1};--c2:${K.c2};--c3:${K.c3}`, long = [...(o.name || '')].length > 4 ? ' lg' : '';
  const win = (o.badges || []).slice(0, 4).map(b => `<i title="${escH(b)}" style="background-image:url(${cimg('b_' + b)})"></i>`).join('');
  if (skin === 'b') {
    const strips = [0, 1, 2, 3].map(i => `<b class="${i <= s ? 'on' : ''}"></b>`).join('');
    return `<div class="cd cb s${s}" style="${st}"><div class="slash"></div><div class="slash two"></div>
      <div class="bignum">${escH(no)}</div><img class="em" src="${cimg('e_' + o.kind)}" alt="">
      <div class="nm${long}">${nm}</div><div class="tm">${escH(K.emb)}</div>
      <div class="cl"><span>${escH(cls)}</span><span>${escH(no)}번</span></div>
      <div class="ti"><em>${STAGE[s].n} 등급</em><div>${strips}</div></div><div class="wn">${win}</div><div class="mq">${mini}</div><div class="sc">${escH(o.school)}</div></div>`;
  }
  if (skin === 'c') {
    const P = ['#ff8fb3', '#ffd15c', '#7fd6c2', '#9fb4ff', '#ffffff'], pos = [[7, 11], [47, 16], [6, 38], [49, 43], [10, 57], [45, 59], [26, 8], [50, 30], [4, 24], [38, 7], [16, 48], [41, 52]];
    const dec = pos.slice(0, 3 + s * 3).map((p, i) => i % 3 === 1 ? `<path transform="translate(${p[0]} ${p[1]}) scale(.34)" fill="${P[i % 5]}" stroke="#4b2e4f" stroke-width="1.4" d="M0 5C-9-3-5-9 0-4C5-9 9-3 0 5z"/>` : star4(p[0], p[1], 2.2 + i % 3 * .7, P[i % 5])).join('');
    return `<div class="cd cc s${s}" style="${st}"><svg class="dc" viewBox="0 0 54 85.6">${dec}</svg><div class="ph"><img src="${cimg('s_' + o.kind)}" alt=""></div>
      <div class="lb"><div class="nm${long}">${nm}</div><div class="cl">${escH(cls)} ${escH(no)}번</div></div>
      <div class="st">${[0, 1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}">${i <= s ? '♥' : '♡'}</i>`).join('')}<em>${STAGE[s].n}</em></div>
      <div class="wn">${win}</div><div class="mq">${mini}</div><div class="sc">${escH(o.school)}</div></div>`;
  }
  const sk = K.sk[s];
  return `<div class="cd ca s${s}" style="${st}"><div class="art"></div><div class="ray"></div>${s === 3 ? '<div class="holo"></div>' : ''}
    <img class="mon" src="${cimg(o.kind + (s + 1))}" alt="">
    <div class="top"><span class="lv">${s + 1}</span><span class="nm${long}">${nm}</span><span class="cl">${escH(cls)}<small>${escH(no)}번</small></span></div>
    <div class="box"><div class="fm"><b>${K.forms[s]}</b><span>${escH(K.vir)}의 ${s === 3 ? '수호수' : K.n}</span></div>
      <div class="sk"><b>${sk[0]}</b>${sk[1]}</div>
      <div class="bt"><span class="dots">${[0, 1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</span><span class="tn">${STAGE[s].n} 단계</span></div></div>
    <div class="mq">${mini}</div><div class="wn">${win}</div><div class="sc">${escH(o.school)}</div></div>`;
}
function cardBack(o, skin) {
  const K = KINDS[o.kind] || KINDS.cotton, q = qrSvg(o.url), land = skin === 'b';
  return `<div class="cd bk ${land ? 'ld' : 'pt'} bk-${skin}" style="--c1:${K.c1};--c2:${K.c2};--c3:${K.c3}">
    <div class="pat"></div><div class="qr">${q}</div>
    <div class="tx"><b>${escH(o.school)}</b><span>휴대폰으로 찍으면 내 점수가 보입니다</span><em>${escH(o.card)}</em><small>주우면 학생인권부나 담임 선생님께 돌려주세요</small></div>
    <img class="sl" src="${cimg((skin === 'c' ? 's_' : 'e_') + o.kind)}" alt=""></div>`;
}
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
