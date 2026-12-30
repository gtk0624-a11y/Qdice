/* 참석줍줍 · 안내장(가정통신문). 한 벌의 내용(model)으로 인쇄용 종이와 한글·워드에서 고칠 수 있는 docx를 함께 만듭니다
   D.no 번호, D.ld 나가는 날, D.lm 인사말, D.pg 식순, D.nt 알려 드릴 것, D.tel 문의, D.slip 종이 회신서. 비어 있으면(undefined) 행사에 맞는 기본 글을 씁니다 */
const LETTER = (() => {
  const TI = '가정통신문', plus = (t, m) => { const [h, n] = t.split(':').map(Number), x = Math.round((h * 60 + n + m) / 5) * 5; return `${pad(x / 60 | 0)}:${pad(x % 60)}`; }, mins = P => { const f = t => t.split(':').reduce((a, b) => a * 60 + +b, 0); return Math.max(30, f(P.en) - f(P.st)); };
  const eul = s => (s.charCodeAt(s.length - 1) - 44032) % 28 > 0 ? '을' : '를';
  const DEF = {
    lm: P => P.msg || ({
      meet: `학부모님, 안녕하십니까?\n${P.date.slice(5, 7) === '03' ? '새 학년을 맞아 ' : ''}학교의 교육활동을 소개해 드리고 학부모회 안건을 함께 의논하고자 ${P.ti}${eul(P.ti)} 엽니다. 바쁘시더라도 참석하시어 자녀의 학교생활과 학교 교육에 힘을 보태 주시기 바랍니다.`,
      open: '학부모님, 안녕하십니까?\n자녀가 교실에서 배우는 모습을 직접 보실 수 있도록 수업을 공개합니다. 편한 시간에 오셔서 참관하시고, 수업에 대한 의견도 들려주시기 바랍니다.',
      info: `안녕하십니까?\n우리 학교의 교육과정과 학교생활을 안내해 드리고자 ${P.ti}${eul(P.ti)} 엽니다. 입학을 앞둔 학생과 학부모님의 많은 참석을 바랍니다.`,
      edu: `학부모님, 안녕하십니까?\n자녀를 이해하고 돕는 데 보탬이 되고자 ${P.ti}${eul(P.ti)} 마련했습니다. 관심 있는 학부모님의 많은 참석을 바랍니다.` })[P.ty] || '',
    pg: P => { const z = mins(P), a = f => plus(P.st, z * f); return ({ meet: [[plus(P.st, -20), '등록 (입구에서 QR 서명)'], [P.st, '개회, 학교장 인사'], [a(.1), '학교 교육활동 안내'], [a(.35), '학부모회 안건 심의'], [a(.6), '담임 선생님과의 만남 (각 교실)']], info: [[P.st, '학교 소개'], [a(.4), '교육과정과 학교생활 안내'], [a(.75), '질의응답']], edu: [[P.st, '강사 소개'], [a(.08), '강의'], [a(.8), '질의응답']] }[P.ty] || []).map(x => x.join(' ')).join('\n'); },
    nt: P => ({ meet: ['당일 입구의 QR을 휴대폰으로 찍고 서명하시면 등록이 끝납니다.', ...(P.ag && P.ag.length ? ['참석이 어려우신 분은 회신 화면에서 안건에 미리 투표하실 수 있습니다.'] : [])], open: ['교실 앞의 QR을 휴대폰으로 찍고 서명하신 뒤 들어가 주시기 바랍니다.', '수업이 시작되기 전에 자리에 앉아 주시고, 휴대폰은 무음으로 바꾸어 주시기 바랍니다.', '학생들의 얼굴이 나올 수 있으니 사진과 동영상 촬영은 삼가 주시기 바랍니다.'], info: ['당일 입구의 QR을 휴대폰으로 찍고 서명하시면 등록이 끝납니다.'], edu: ['당일 입구의 QR을 휴대폰으로 찍고 서명하시면 등록이 끝납니다.'] }[P.ty] || []).concat('주차 공간이 넉넉하지 않으니 대중교통을 이용해 주시기 바랍니다.').join('\n'),
    slip: P => TY[P.ty].any ? 0 : 1, ld: () => today(), no: P => `제${P.sy}-${'\u00a0'.repeat(6)}호`, tel: () => ''
  };
  const val = (P, k) => P[k] ?? DEF[k](P), lines = s => String(s).split('\n').map(x => x.trim()).filter(Boolean);
  function model(P, url) {
    const t = TY[P.ty], L = P.ses && t.ses ? P.ses : [], far = L.length > 6;
    return {
      sc: P.sc, no: val(P, 'no'), tel: val(P, 'tel'), ti: P.ti + ' 안내', lm: lines(val(P, 'lm')), url,
      rows: [['일시', `${kfull(P.date)} ${ktime(P.st)} ~ ${ktime(P.en)}`], ['장소', `${P.sc} ${P.pl}`], ...(P.ty === 'meet' && P.ag && P.ag.length ? [['안건', P.ag.map((a, i) => (P.ag.length > 1 ? i + 1 + '. ' : '') + a).join('\n')]] : []), ['회신', `${kday(P.due)}까지`]],
      pg: lines(val(P, 'pg')).map(x => { const m = /^(\d{1,2}[:시]\d{0,2}(?:\s*[~-]\s*\d{1,2}:\d{2})?)\s*[,.]?\s*(.+)$/.exec(x); return m ? [m[1], m[2]] : ['', x]; }), les: L.map(x => [x.t, x.n, x.pl]), far, nt: lines(val(P, 'nt')),
      how: `휴대폰 카메라로 QR을 찍고 ${t.any ? '학생 이름과 초등학교를' : '학생의 학년, 반, 이름을'} 적으시면 됩니다. 앱 설치나 가입은 필요 없습니다.${L.length ? ' 보러 오실 수업도 함께 골라 주세요.' : ''}`,
      slip: +val(P, 'slip') && !t.any ? { h: `${P.ti} 참석 회신서`, p: `QR로 회신하신 분은 내지 않으셔도 됩니다. ${kday(P.due)}까지 담임 선생님께 보내 주세요.`, n: !L.length } : null, date: kfull(val(P, 'ld')).replace(/\(.\)$/, ''), to: P.sc + '장'
    };
  }
  const br = s => esc(s).replace(/\n/g, '<br>'), tb = (h, R, c = '') => `<table class="${c}">${h ? `<tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr>` : ''}${R.map(r => `<tr>${r.map((x, i) => !h && !i ? `<th>${br(x)}</th>` : `<td>${br(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  const LH = ['교시', '수업', '장소'], slipH = s => `<div class="cut"><span>자르는 선</span></div><h3>${esc(s.h)}</h3><p class="c s">${esc(s.p)}</p><table class="sl"><tr><th>학년 반 번호</th><td>　학년　　반　　번</td><th>학생 이름</th><td></td></tr><tr><th>참석 여부</th><td>□ 참석${s.n ? ' (　　명)' : ''}　□ 불참</td><th>보호자</th><td class="r">(서명)</td></tr></table>`;
  const page = (h, z) => `<div class="sheet a4 let" style="font-size:${z}pt"><div class="in">${h}</div></div>`;
  function parts(m) {
    const a = `<table class="lh"><tr><td class="sc">${esc(m.sc)}</td><td class="k">${TI}</td><td class="no">${esc(m.no)}${m.tel ? `<br>문의 ${esc(m.tel)}` : ''}</td></tr></table><h1>${esc(m.ti)}</h1>${m.lm.map(x => `<p class="pp">${esc(x)}</p>`).join('')}${tb(null, m.rows)}${m.les.length && !m.far ? `<h2>공개하는 수업</h2>${tb(LH, m.les, 'c3')}` : ''}${m.pg.length ? `<h2>${m.les.length ? '일정' : '진행 순서'}</h2>${tb(null, m.pg, 'pg')}` : ''}<div class="lq"><div class="q">${qrSvg(m.url)}</div><div><h2>참석 여부를 알려 주세요</h2><p>${esc(m.how)}</p></div></div>${m.nt.length ? `<h2>알려 드립니다</h2><ul>${m.nt.map(x => `<li>· ${esc(x)}</li>`).join('')}</ul>` : ''}${m.far ? '<p class="s">공개하는 수업은 뒤쪽 시간표를 보아 주시기 바랍니다.</p>' : ''}<p class="dt">${esc(m.date)}</p><p class="to">${esc(m.to)}</p>`;
    return [a, m.slip ? slipH(m.slip) : '', m.far ? m.les : []];
  }
  /* 종이 한 장에 들어가게 글자를 조금씩 줄여 봅니다. 그래도 넘치면 회신서를 다음 장으로 보냅니다 */
  function fit(h) { const o = document.createElement('div'); o.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(o); let z = 12; for (; z >= 9.5; z -= .25) { o.innerHTML = page(h, z); const s = o.firstElementChild, i = s.firstElementChild; if (i.getBoundingClientRect().bottom <= s.getBoundingClientRect().bottom - parseFloat(getComputedStyle(s).paddingBottom) + 1) break; } o.remove(); return z; }
  function html(P, url) {
    const m = model(P, url), [a, s, L] = parts(m), out = []; let z = fit(a + s); if (z >= 9.5) out.push(page(a + s, z)); else { z = Math.max(9.5, fit(a)); out.push(page(a, z)); if (s && !L.length) out.push(page(s, 12)); }
    for (let i = 0; i < L.length; i += 28) out.push(page(`<h1>공개하는 수업</h1>${tb(LH, L.slice(i, i + 28), 'c3')}`, 11)); if (s && L.length && z < 9.5) out.push(page(s, 12)); return out;
  }

  /* ── 한글·워드 파일 ── */
  const X = s => esc(s).replace(/&#39;/g, "'"), T = (s, o = {}) => `<w:p><w:pPr><w:spacing w:before="${o.bf || 0}" w:after="${o.af || 0}" w:line="${o.ln || 288}" w:lineRule="auto"/>${o.in ? '<w:ind w:firstLine="200"/>' : ''}<w:jc w:val="${o.al || 'left'}"/></w:pPr>${o.raw || String(s).split('\n').map((x, i) => `${i ? '<w:r><w:br/></w:r>' : ''}<w:r><w:rPr><w:rFonts w:ascii="맑은 고딕" w:hAnsi="맑은 고딕" w:eastAsia="맑은 고딕"/>${o.b ? '<w:b/>' : ''}<w:sz w:val="${(o.z || 11) * 2}"/></w:rPr><w:t xml:space="preserve">${X(x)}</w:t></w:r>`).join('')}</w:p>`;
  const cell = (w, inner, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.bg ? '<w:shd w:val="clear" w:color="auto" w:fill="F1EEE4"/>' : ''}<w:vAlign w:val="center"/></w:tcPr>${inner}</w:tc>`;
  const tbl = (W, R) => `<w:tbl><w:tblPr><w:tblW w:w="${W.reduce((a, b) => a + b)}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="222222"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${R.map(r => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.join('')}</w:tr>`).join('')}</w:tbl>`;
  async function docx(P, url) {
    const m = model(P, url), th = (w, s) => cell(w, T(s, { b: 1, al: 'center', z: 10.5 }), { bg: 1 }), td = (w, s, al) => cell(w, T(s, { al, z: 10.5 })), png = new Uint8Array(await (await SHEET.png(url)).arrayBuffer()), E = 1080000, two = (a, b, R) => tbl([a, b], R.map(r => [th(a, r[0]), td(b, r[1])]));
    const pic = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${E}" cy="${E}"/><wp:docPr id="1" name="회신 QR" descr="참석 회신 QR"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="qr.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E}" cy="${E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    const h2 = s => T(s, { b: 1, z: 12, bf: 140, af: 50 }), les = () => tbl([1900, 5000, 2900], [[th(1900, LH[0]), th(5000, LH[1]), th(2900, LH[2])], ...m.les.map(r => [td(1900, r[0], 'center'), td(5000, r[1], 'center'), td(2900, r[2], 'center')])]), S = m.slip;
    const body = tbl([2700, 4100, 3000], [[td(2700, m.sc, 'center'), cell(4100, T(TI, { b: 1, z: 18, al: 'center' })), cell(3000, T(m.no + (m.tel ? '\n문의 ' + m.tel : ''), { z: 9, al: 'center' }))]]) + T(m.ti, { b: 1, z: 19, al: 'center', bf: 180, af: 120 }) + m.lm.map(x => T(x, { in: 1, af: 30 })).join('') + T('', { z: 4, ln: 200 }) + two(1700, 8100, m.rows) +
      (m.les.length && !m.far ? h2('공개하는 수업') + les() : '') + (m.pg.length ? h2(m.les.length ? '일정' : '진행 순서') + two(1700, 8100, m.pg) : '') + T('', { z: 4, ln: 200 }) + tbl([2300, 7500], [[cell(2300, T('', { raw: pic, al: 'center' })), cell(7500, T('참석 여부를 알려 주세요', { b: 1, z: 13 }) + T(m.how, { z: 10.5 }))]]) + (m.nt.length ? h2('알려 드립니다') + m.nt.map(x => T('· ' + x, { z: 10.5 })).join('') : '') + (m.far ? T('공개하는 수업은 뒤쪽 시간표를 보아 주시기 바랍니다.', { z: 10 }) : '') + T(m.date, { al: 'center', bf: 160 }) + T(m.to, { al: 'center', b: 1, z: 16, bf: 40 }) +
      (S ? T('- - - - - - - - - - - - - - - - - - - - - - - - - 자르는 선 - - - - - - - - - - - - - - - - - - - - - - - - -', { al: 'center', z: 9, bf: 80, af: 40 }) + T(S.h, { b: 1, z: 13, al: 'center' }) + T(S.p, { z: 9.5, al: 'center', af: 50 }) + tbl([1700, 3800, 1500, 2800], [[th(1700, '학년 반 번호'), td(3800, '     학년     반     번', 'center'), th(1500, '학생 이름'), td(2800, '')], [th(1700, '참석 여부'), td(3800, `□ 참석${S.n ? ' (      명)' : ''}    □ 불참`, 'center'), th(1500, '보호자'), td(2800, '(서명)', 'right')]]) : '') +
      (m.far ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' + T('공개하는 수업', { b: 1, z: 16, al: 'center', af: 120 }) + les() : '') + T('', { z: 2, ln: 200 });
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', K = 'http://schemas.openxmlformats.org/package/2006/', O = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    return Files.zip([{ n: '[Content_Types].xml', d: H + `<Types xmlns="${K}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>` },
      { n: '_rels/.rels', d: H + `<Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="word/document.xml"/></Relationships>` }, { n: 'word/_rels/document.xml.rels', d: H + `<Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${O}/image" Target="media/qr.png"/></Relationships>` }, { n: 'word/media/qr.png', d: png },
      { n: 'word/document.xml', d: H + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${O}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="794" w:right="1021" w:bottom="737" w:left="1021" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>` }], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }
  return { html, docx, val };
})();
