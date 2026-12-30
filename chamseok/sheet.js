/* 참석줍줍 · 종이 (등록부, 입구 안내문, 가정통신문) */
const SHEET = (() => {
  const T = P => TY[P.ty], sesT = x => [x.t, x.n, x.pl].filter(Boolean).join(' · ');
  const hdr = (P, sub) => `<h1>${P.sy ? P.sy + '학년도 ' : ''}${esc(P.ti)} 참석 등록부</h1><div class="sub"><span>${esc(kfull(P.date))} ${esc(P.st)}~${esc(P.en)}</span><span>${esc([P.sc, sub || P.pl].filter(Boolean).join(' '))}</span></div>`;
  /* rows: [{c 학년 반, s 학생, nm 성함, rel, sg 서명 그림, pp 종이, nt 비고}] */
  function reg(P, rows, sub, blank = 0, ap = 0) {
    const t = T(P), per = 19, N = rows.filter(r => r.sg || r.pp).length, L = [...rows, ...Array.from({ length: blank }, () => null)]; while (L.length % per || !L.length) L.push(null); const last = L.length - per, box = `<table class="ap"><tr><th rowspan="2">결<br>재</th>${['담당', '부장', '교감', '교장'].map(x => `<th>${x}</th>`).join('')}</tr><tr>${'<td></td>'.repeat(4)}</tr></table>`; const out = [];
    const H = t.staff ? [['연번', 13], ['직위', 30], ['성명', 34], ['서명', 0], ['비고', 38]] : [['연번', 13], [t.any ? '초등학교' : '학년 반', t.any ? 32 : 27], ['학생', 25], ...(P.nm ? [['보호자 성함', 27]] : []), ['보호자 관계', 25], ['서명', 0], ['비고', 20]];
    for (let i = 0; i < L.length; i += per) out.push(`<div class="sheet a4 reg${ap ? ' hasap' : ''}">${ap ? box : ''}${hdr(P, sub)}<table><thead><tr>${H.map(h => `<th${h[1] ? ` style="width:${h[1]}mm"` : ''}>${h[0]}</th>`).join('')}</tr></thead><tbody>${L.slice(i, i + per).map((r, j) => {
      const sg = r ? (r.sg ? `<img src="${esc(r.sg)}" alt="">` : r.pp ? '종이 서명' : '') : '', nt = r ? esc(r.nt || '') : '';
      const C = t.staff ? [r && esc(r.c), r && esc(r.s), sg, nt] : [r && esc(r.c), r && esc(r.s), ...(P.nm ? [r && esc(r.nm || '')] : []), r && esc(r.rel || ''), sg, nt]; return `<tr><td>${i + j + 1}</td>${C.map(x => `<td>${x || ''}</td>`).join('')}</tr>`; }).join('')}</tbody></table>${i === last ? `<p class="sum">${N ? `서명 ${N}명` : '서명　　　명'}　　　확인자　　　　　　　　　　(서명)</p>` : ''}<p class="pgno">${i / per + 1} / ${Math.ceil(L.length / per)}</p></div>`);
    return out;
  }
  /* 참여 인원 현황표. rows: [[이름, 학생, 참석, 오시는 분, 불참, 미회신, 서명한 학생]], sum 같은 모양의 합계, any 는 명단 없는 행사 */
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '', cut = (L, n) => Array.from({ length: Math.ceil(L.length / n) || 1 }, (_, i) => L.slice(i * n, i * n + n));
  const sthd = (P, h) => `<h1>${P.sy ? P.sy + '학년도 ' : ''}${esc(P.ti)} ${h}</h1><div class="sub"><span>${esc(kfull(P.date))} ${esc(P.st)}~${esc(P.en)} · ${esc(P.pl)}</span><span>${esc(kfull(today()))} 기준</span></div>`;
  function stat(P, rows, sum, more = '') {
    const t = T(P), any = t.any, num = !(P.ses && P.ses.length), H = any ? ['초등학교', '참석 학생', '오시는 분', '서명한 학생'] : ['학년 반', '학생', '참석', ...(num ? ['오시는 분'] : []), '불참', '미회신', '회신율', '서명한 학생'];
    const row = r => any ? [r[0], r[2], r[3], r[6]] : [r[0], r[1], r[2], ...(num ? [r[3]] : []), r[4], r[5], r[1] ? pct(r[1] - r[5], r[1]) : '', r[6]];
    const big = any ? [['참석 학생', sum[2]], ['오시는 분', sum[3]]] : [['참석', sum[2]], ['불참', sum[4]], ['미회신', sum[5]], ...(num ? [['오시는 분', sum[3]]] : []), ['회신율', pct(sum[1] - sum[5], sum[1])]], pg = cut(rows, 22);
    return pg.map((L, i) => `<div class="sheet a4 reg st">${sthd(P, '참석 현황')}${i ? '' : `<table class="bg"><tbody><tr>${big.map(b => `<th>${b[0]}</th>`).join('')}</tr><tr>${big.map(b => `<td>${typeof b[1] === 'number' ? b[1] + '명' : b[1]}</td>`).join('')}</tr></tbody></table>`}<table><thead><tr>${H.map((h, k) => `<th${k ? '' : ` style="width:${any ? 60 : 32}mm"`}>${h}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${row(r).map(x => `<td>${esc(String(x))}</td>`).join('')}</tr>`).join('')}${i === pg.length - 1 ? `<tr>${row(sum).map(x => `<th>${esc(String(x))}</th>`).join('')}</tr>` : ''}</tbody></table>${i === pg.length - 1 ? more : ''}</div>`);
  }
  /* 이름까지 나오는 명단. 한 반이 한 장(35명이 넘으면 다음 장) */
  const names = (P, cap, H, rows, note) => cut(rows, 35).map(L => `<div class="sheet a4 reg st nl">${sthd(P, '참석 명단')}<div class="sub"><b>${esc(cap)}</b><span>${esc(note)}</span></div><table><thead><tr>${H.map(h => `<th${h[1] ? ` style="width:${h[1]}mm"` : ''}>${h[0]}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${r.map(x => `<td>${esc(String(x ?? ''))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
  const poster = (P, url, sub) => `<div class="sheet a4 post"><p class="k">${esc(P.sc)}</p><h1>${esc(P.ti)}<br>참석 서명</h1>${sub ? `<h2>${esc(sub)}</h2>` : ''}<div class="q">${qrSvg(url)}</div><ol><li>휴대폰 카메라로 QR을 찍습니다</li><li>${T(P).staff ? '성함을 적습니다' : T(P).any ? '학생 이름과 초등학교를 적습니다' : '학생의 학년과 반을 누르고 이름을 적습니다'}</li><li>손가락으로 서명합니다</li></ol><p class="ft">휴대폰이 불편하시면 접수대로 오세요. 종이에 서명하실 수 있습니다.</p></div>`;
  async function print(x) {
    const o = $('#print'); o.innerHTML = '<style>@page{size:A4;margin:0}</style>' + [].concat(x).join('');
    await Promise.all($$('img', o).map(i => i.decode().catch(() => { }))); addEventListener('afterprint', () => { o.innerHTML = ''; }, { once: true }); window.print();
  }
  /* QR 그림 파일. 한글 문서에 그대로 넣습니다 */
  function png(url) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 900; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, 900, 900); c.toBlob(ok, 'image/png'); }; i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(qrSvg(url).replace('<svg ', '<svg width="900" height="900" ')); }); }
  return { reg, stat, names, poster, print, png, sesT };
})();
