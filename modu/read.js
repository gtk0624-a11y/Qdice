/* 모두통신문 · 파일 읽기와 글 정리
   READ.file(File)  → 줄 목록 [{s, cells}]   (hwp, hwpx, docx, pdf, txt. 전부 이 브라우저 안에서만 읽음)
   READ.make(줄들)  → {ti, sc, keys, rp, b}   제목·학교·한눈에 보기·회신 방식·본문을 스스로 골라냄
   READ.easy(글)    → 쉬운 한국어
   READ.lost(원문, 번역, 언어) → 번역에서 사라진 숫자 목록
   READ.pii(글)     → 개인정보로 보이는 것 */
const READ = (() => {
  'use strict';
  /* ── 압축 파일(hwpx, docx) ── */
  function unzip(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf); let e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('파일이 깨졌거나 형식이 다릅니다.');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) {
      const m = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      const st = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), d = u.subarray(st, st + cs);
      out[name] = () => new TextDecoder().decode(m ? HWP._t.inflateRaw(d) : d);
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  const kids = (n, name) => Array.from(n.childNodes).filter(x => x.localName === name);
  const tidy = s => s.replace(/[\u00a0\s]+/g, ' ').trim();
  /* 문단과 표를 문서 순서대로. hwpx와 docx는 태그 이름만 다르고 짜임이 같습니다 */
  function xmlLines(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml'), out = [];
    const cellText = n => { const a = []; const w = (x, top) => { for (const c of Array.from(x.childNodes)) { if (c.localName === 'p') { a.push(tidy(own(c))); w(c); } else w(c); } }; w(n); return tidy(a.filter(Boolean).join(' ')); };
    const own = p => { let t = ''; const w = x => { for (const c of Array.from(x.childNodes)) { const l = c.localName; if (l === 'tbl' || l === 'p') continue; if (l === 't') t += tx(c); else if (l === 'tab') t += ' '; else if (l === 'br' || l === 'lineBreak') t += '\n'; else if (l === 'instrText' || l === 'Fallback' || l === 'secPr' || l === 'del') continue; else w(c); } }; w(p); return t; };
    const tx = c => Array.from(c.childNodes).map(x => x.nodeType === 3 ? x.data : x.localName === 'lineBreak' ? '\n' : x.localName === 'tab' ? ' ' : tx(x)).join('');
    const walk = n => {
      for (const c of Array.from(n.childNodes)) {
        const l = c.localName;
        if (l === 'Fallback' || l === 'secPr') continue;
        if (l === 'p') { own(c).split('\n').forEach(s => { s = tidy(s); if (s) out.push({ s, cells: null }); }); walk(c); }
        else if (l === 'tbl') kids(c, 'tr').forEach(r => { const cells = kids(r, 'tc').map(cellText); if (cells.length === 1) { if (cells[0]) out.push({ s: cells[0], cells: null }); } else if (cells.some(Boolean)) out.push({ s: cells.join(' │ '), cells }); });
        else if (c.nodeType === 1) walk(c);
      }
    };
    walk(doc.documentElement); return out;
  }
  const need = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('PDF 읽기 부품을 받지 못했습니다. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); });
  async function pdfLines(buf) {
    if (!window.pdfjsLib) await need('../gyomu/lib/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '../gyomu/lib/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: buf, cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/', cMapPacked: true }).promise, out = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const it = (await (await pdf.getPage(i)).getTextContent()).items.filter(x => x.str && x.str.trim()).map(x => ({ s: x.str, x: x.transform[4], y: x.transform[5], h: Math.abs(x.transform[3]) || 10, w: x.width }));
      it.sort((a, b) => b.y - a.y || a.x - b.x);
      const rows = [], seen = []; it.forEach(t => { if (seen.some(q => q.s === t.s && Math.abs(q.x - t.x) < 4 && Math.abs(q.y - t.y) < 4)) return; seen.push(t); const r = rows.find(q => Math.abs(q.y - t.y) < t.h * .5); r ? r.a.push(t) : rows.push({ y: t.y, a: [t] }); });
      rows.forEach(r => { r.a.sort((a, b) => a.x - b.x); let s = '', end = null; r.a.forEach(t => { if (end !== null) { const g = t.x - end; s += g > t.h * 2.2 ? '   ' : g > t.h * .18 ? ' ' : ''; } s += t.s; end = t.x + t.w; }); s = tidy(s); if (s) out.push({ s, cells: null }); });
    }
    return wrapJoin(out);
  }
  const START = /^(\d{1,2}[.)]|[가-하][.)]|[①-⑳㉠-㉻ⓐ-ⓩ]|[-–—•·∙▪▫■□○●◦※*▶▷◈☞❍◇◆✓✔☎\[<〈「【(])/;
  /* PDF나 붙여넣은 글은 한 문장이 여러 줄로 잘려 있어 다시 이어 붙입니다 */
  function wrapJoin(ls) {
    const max = Math.max(0, ...ls.map(l => l.s.length)), out = [];
    ls.forEach(l => {
      const p = out[out.length - 1];
      if (p && !p.cells && !l.cells && !p.gap && p.last >= Math.max(24, max * .72) && !/[.!?。:：)]$|니다$|세요$/.test(p.s) && !START.test(l.s) && !/^\S{1,6}\s*[:：]/.test(l.s)) { p.s += ' ' + l.s; p.last = l.s.length; p.gap = l.gap; }
      else out.push({ ...l, last: l.s.length });
    });
    return out.map(({ s, cells }) => ({ s, cells }));
  }
  function textLines(t) {
    const out = [];
    t.replace(/\r/g, '').split('\n').forEach(r => { if (!r.trim()) { if (out.length) out[out.length - 1].gap = 1; return; } const c = r.split('\t').map(tidy); if (c.length > 1 && c.filter(Boolean).length > 1) out.push({ s: c.join(' │ '), cells: c }); else out.push({ s: tidy(r), cells: null }); });
    return wrapJoin(out);
  }
  async function file(f) {
    const ext = (f.name.split('.').pop() || '').toLowerCase(), buf = await f.arrayBuffer(), h = new Uint8Array(buf.slice(0, 4));
    const zip = h[0] === 0x50 && h[1] === 0x4b, ole = h[0] === 0xd0 && h[1] === 0xcf, pdf = h[0] === 0x25 && h[1] === 0x50; let r;
    if (pdf) r = await pdfLines(buf);
    else if (zip) {
      const z = unzip(buf), secs = Object.keys(z).filter(n => /^Contents\/section\d+\.xml$/i.test(n)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
      if (secs.length) r = secs.flatMap(n => xmlLines(z[n]()));
      else if (z['word/document.xml']) r = xmlLines(z['word/document.xml']());
      else throw new Error('한글(hwp, hwpx), 워드(docx), PDF 파일을 넣어 주세요.');
    }
    else if (ole && ext === 'doc') throw new Error('옛 워드(.doc) 파일입니다. 워드에서 .docx로 저장하거나 글을 복사해 붙여 넣어 주세요.');
    else if (ole || ext === 'hwp') { try { r = HWP.lines(buf); } catch (e) { throw new Error(e.message + ' 한글에서 연 다음 글을 모두 복사해(Ctrl+A, Ctrl+C) 붙여 넣으면 바로 됩니다.'); } }
    else if (/^(txt|md|csv)$/.test(ext)) r = textLines(new TextDecoder().decode(buf));
    else throw new Error('한글(hwp, hwpx), 워드(docx), PDF 파일을 넣어 주세요.');
    if (r.map(x => x.s).join('').replace(/\s/g, '').length < 10) throw new Error('그림으로 스캔한 파일이라 글자가 들어 있지 않습니다. 원본 한글 파일을 넣거나 글을 붙여 넣어 주세요.');
    return r;
  }

  /* ── 날짜·시간·금액 ── */
  const pad = n => String(n).padStart(2, '0');
  const okD = (y, m, d) => { const t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getDate() === d; };
  function dates(s, year) {
    const out = []; let m;
    const re = /(?:(20\d\d|['’]\d\d)\s*(?:\.|년|\/|-)\s*)?(\d{1,2})\s*(\.|월|\/|-)\s*(\d{1,2})\s*(일|\.)?\s*(\([월화수목금토일][^)]{0,3}\))?/g;
    while ((m = re.exec(s))) {
      if (!(m[1] || (m[3] === '월' && m[5]) || m[6])) { re.lastIndex = m.index + m[2].length; continue; }
      let y = m[1] ? +m[1].replace(/\D/g, '') : 0; if (y && y < 100) y += 2000;
      const mo = +m[2], d = +m[4]; let yy = y || year;
      if (!yy) { const n = new Date(); yy = n.getFullYear(); if (new Date(yy, mo - 1, d) < new Date(n.getTime() - 120 * 864e5)) yy++; }
      if (mo < 1 || mo > 12 || !okD(yy, mo, d)) continue;
      out.push({ d: `${yy}-${pad(mo)}-${pad(d)}`, i: m.index, e: re.lastIndex });
      const r = /^\s*[~∼～\-–]\s*(\d{1,2})\s*(?:일|\.)?\s*(\([월화수목금토일]\)|일)/.exec(s.slice(re.lastIndex));
      if (r && okD(yy, mo, +r[1])) { const at = re.lastIndex; re.lastIndex += r[0].length; out.push({ d: `${yy}-${pad(mo)}-${pad(+r[1])}`, i: at, e: re.lastIndex }); }
    }
    return out;
  }
  function times(s) {
    const out = []; let ap = ''; const re = /(오전|오후|낮|저녁|밤)?\s*(\d{1,2})\s*(?::\s*(\d{2})|시(?!간)\s*(?:(\d{1,2})\s*분|(반))?)/g; let m;
    while ((m = re.exec(s))) { let h = +m[2]; if (m[1]) ap = m[1]; if (h > 24) continue; if (ap && ap !== '오전' && h < 12) h += 12; out.push(`${pad(h)}:${pad(+(m[3] || m[4] || (m[5] ? 30 : 0)))}`); }
    return out;
  }
  function won(s) {
    const m = /(\d[\d,]*)\s*(만)?\s*(?:(\d)\s*천)?\s*(천)?\s*원/.exec(s); if (!m) return 0;
    let n = +m[1].replace(/,/g, ''); if (m[2]) n = n * 1e4 + (m[3] ? m[3] * 1000 : 0); else if (m[4]) n *= 1000; return n;
  }

  /* ── 글 정리 ── */
  const LAB = {
    when: /^(?:(?!신청|제출|접수|회신|납부|마감)[가-힣]{1,6}\s*)?(일\s*시|일\s*자|날\s*짜|기\s*간|시\s*기|행사\s*일|체험\s*일|운영\s*기간)/, place: /^(장\s*소|집결\s*장소|모이는\s*곳|체험\s*장소|행사\s*장소)/,
    bring: /^(준비\s*물|지참\s*물|가져올\s*것|개인\s*준비물)/, money: /^(참가비|체험비|비\s*용|금\s*액|경\s*비|회\s*비|납부\s*금액?|수강료|교육비|소요\s*경비|1인당)/,
    due: /^(제출\s*(기한|기간|일)|(신청|접수)\s*(기한|기간|일|마감)|회신\s*(기한|일)|납부\s*(기한|기간)|마감)/, tel: /^(문\s*의|연\s*락\s*처|전\s*화|담당)/
  };
  const bare = s => s.replace(/^\s*(?:\d{1,2}[.)]|[가-하][.)]|[①-⑳㉠-㉻]|[-–—•·∙▪▫■□○●◦※*▶▷◈☞❍◇◆✓✔]+)\s*/, '');
  const labelOf = s => Object.keys(LAB).find(k => LAB[k].test(bare(bare(s)).replace(/^[(\[<【]/, '')));
  const valOf = s => { const m = /[:：│]\s*(.+)$/.exec(s); return m ? tidy(m[1]) : ''; };
  function pairs(ls) {
    const out = [];
    ls.forEach((l, i) => {
      if (!l.cells) return out.push(l.s);
      const c = l.cells, nx = ls[i + 1];
      if (nx && nx.cells && nx.cells.length === c.length && c.filter(x => labelOf(x) && x.length < 14).length >= 2) c.forEach((x, j) => out.push(`${x}: ${nx.cells[j]}`));
      for (let j = 0; j + 1 < c.length; j++) if (c[j] && c[j].length < 14 && labelOf(c[j]) && !(labelOf(c[j + 1]) && c[j + 1].length < 14)) out.push(`${c[j]}: ${c[j + 1]}`);
    });
    return out;
  }
  function keysOf(ls, year) {
    const K = {}, all = pairs(ls); if (!year) { const n = {}, lo = new Date().getFullYear() - 1; (all.join(' ').match(/20\d\d(?=\s*[.년]\s*\d{1,2}\s*[.월])/g) || []).forEach(y => { if (+y >= lo) n[y] = (n[y] || 0) + 1; }); year = +Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 0; }
    const lo = `${new Date().getFullYear() - 1}-01-01`, dt = s => dates(s, year).filter(x => x.d >= lo);
    const span = s => { const d = dt(s), t = times(s); return d.length ? { d: d[0].d, d2: d[1] && d[1].d > d[0].d ? d[1].d : '', t: t[0] || '', t2: t[1] || '' } : null; };
    const phone = s => (/(?:^|\D)(0\d{1,3})[-).\s]+(\d{3,4})[-.\s](\d{4})/.exec(s) || []).slice(1).join('-');
    all.forEach(s => {
      const l = labelOf(s), v = valOf(s);
      if (l === 'when' && !K.when) { const w = span(s); if (w) K.when = w; }
      else if (l === 'place' && !K.place && v) K.place = { x: v };
      else if (l === 'bring' && !K.bring && v) K.bring = { x: v };
      else if (l === 'due' && !K.due) { const w = dt(s), t = times(s); if (w.length) K.due = { d: w[w.length - 1].d, t: t[t.length - 1] || '' }; }
      if (!K.money && (l === 'money' || /(참가비|체험비|비용|납부|경비|회비|수강료)/.test(s)) && won(s)) K.money = { n: won(s) };
      if (!K.tel && (l === 'tel' || /문의|☎|연락/.test(s)) && phone(s)) K.tel = { x: phone(s) };
      if (!K.due && /까지/.test(s) && /(제출|신청|회신|납부|보내|마감)/.test(s)) { const w = dt(s.slice(0, s.indexOf('까지'))), t = times(s.slice(0, s.indexOf('까지'))); if (w.length) K.due = { d: w[w.length - 1].d, t: t[t.length - 1] || '' }; }
    });
    if (!K.when) { const first = all.map(s => /까지|제출|신청|회신|조례|법률|시행령|개정|제\s?\d+\s?[조호]/.test(s) || /^\s*20\d\d\s*[.년][\s\d.월일]*$/.test(s) ? null : span(s)).find(Boolean); if (first) K.when = first; }
    return ['when', 'due', 'place', 'bring', 'money', 'tel'].filter(k => K[k]).map(k => ({ k, ...K[k] }));
  }
  const CUT = /절\s*취\s*선|자르는\s*선|잘라\s*(서)?\s*제출|✂/, SLIP = /^[<〈【\[\s-]*[가-힣\s]*(신청서|동의서|회신서|참가서|조사서|회신문)[>〉】\]\s-]*$/;
  function make(ls) {
    let head = '';
    ls = ls.filter(l => l.cells ? !l.cells.some(c => /^가\s*정\s*통\s*신\s*문$/.test(c)) || !(head += ' ' + l.s) : (!/^[-–\s_=*·.]*\d*[-–\s_=*·.]*$/.test(l.s)));
    let cut = ls.findIndex((l, i) => i > ls.length * .3 && ls.length - i < 60 && CUT.test(l.s));
    if (cut < 0) cut = ls.findIndex((l, i) => i > ls.length * .4 && ls.length - i < 60 && !l.cells && l.s.length < 40 && SLIP.test(l.s));
    const slip = cut < 0 ? [] : ls.slice(cut), body = cut < 0 ? ls : ls.slice(0, cut), whole = body.map(l => l.s).join('\n'), st = slip.map(l => l.s).join('\n');
    const sc = ((head + '\n' + whole).match(/[가-힣]{1,12}(?:초등학교|중학교|고등학교|유치원|초|중|고)(?=장|\s|$|[,.)│])/g) || []).filter(x => /학교|유치원/.test(x)).sort((a, b) => b.length - a.length)[0] || '';
    let ti = body.slice(0, 12).findIndex(l => l.s.length <= 60 && !/^가\s*정\s*통\s*신\s*문$/.test(l.s) && !/(니다|세요|까)[.?]?$|안녕/.test(l.s) && !/^[^:：]{1,10}[:：]/.test(l.s.replace(/^제\s*목\s*[:：]/, '')) && /안내|신청|동의|알림|알려|조사|개최|모집|설명회|참여|희망|협조|계획/.test(l.s));
    if (ti < 0) ti = body.findIndex(l => l.s.length > 4 && !l.cells && !/가\s*정\s*통\s*신\s*문/.test(l.s));
    const title = ti < 0 ? '가정통신문' : body[ti].s.replace(/^제\s*목\s*[:：│]\s*/, '').split(' │ ')[0];
    const rest = body.filter((l, i) => i !== ti && !/^가\s*정\s*통\s*신\s*문$/.test(l.s) && l.s !== sc);
    const src = st || whole, wants = st || (/(회신|제출)/.test(whole) && /(동의서|신청서|회신서|참가\s*여부|동의\s*여부)/.test(whole));
    const kind = !wants ? 'ok' : /미?동의|동의\s*여부|동의서/.test(src) ? 'agree' : /미?참가|미?참여|불참|참석/.test(src) ? 'join' : /신청|희망/.test(src) ? 'apply' : 'ok';
    const b = [];
    rest.forEach(l => {
      if (l.cells) { const p = b[b.length - 1]; if (p && p.r && p.r[0].length === l.cells.length) p.r.push(l.cells); else b.push({ r: [l.cells] }); }
      else b.push({ s: l.s });
    });
    return { ti: title, sc, keys: keysOf(body), rp: { k: kind, q: '', o: [], sg: !!st && /서명|\(인\)|㊞/.test(st) }, b, slip: slip.length, st: slip.map(l => l.s) };
  }
  /* 글머리(1. 가. ○ ※)는 번역하지 않고 그대로 둡니다 */
  const split = s => { const m = /^((?:\d{1,2}[.)]|[가-하][.)]|[①-⑳㉠-㉻]|[-–—•·∙▪▫■□○●◦※*▶▷◈☞❍◇◆✓✔]+)\s*)(.+)$/s.exec(s); return m && !/^\d{1,2}[.]\s*\d/.test(s) ? [m[1].trim() + ' ', m[2]] : ['', s]; };

  /* ── 쉬운 한국어 ── */
  const EZ = [
    [/관심과 협조(를)? ?(부탁드립니다|바랍니다)/g, '관심을 부탁드립니다'],
    [/귀\s?댁의?/g, '댁의'], [/귀\s?자녀/g, '자녀'], [/학부모님\s?가정에/g, '학부모님 가정에'], [/금번/g, '이번'], [/금일/g, '오늘'], [/명일/g, '내일'], [/익일/g, '다음 날'], [/당일/g, '그날'], [/상기/g, '위의'], [/하기와 같이/g, '아래처럼'], [/다음과 같이|아래와 같이/g, '아래처럼'],
    [/우천\s?시/g, '비가 오면'], [/미제출\s?시/g, '내지 않으면'], [/미참가\s?시|불참\s?시/g, '참가하지 않으면'], [/결석\s?시/g, '결석하면'], [/필요\s?시/g, '필요하면'], [/등교\s?시/g, '학교에 올 때'], [/하교\s?시/g, '집에 갈 때'],
    [/유의\s?사항|유의점/g, '꼭 알아 둘 것'], [/준비물/g, '가져올 것'], [/개인\s?지참/g, '각자 가져오기'], [/지참하(여|시고)|지참해/g, '가져와'], [/지참/g, '가져오기'], [/집결\s?장소/g, '모이는 곳'], [/집결/g, '모이기'], [/해산/g, '헤어지기'], [/중식/g, '점심밥'], [/석식/g, '저녁밥'], [/간편복/g, '편한 옷'], [/도보로/g, '걸어서'],
    [/필히|반드시/g, '꼭'], [/가급적/g, '될 수 있으면'], [/소정의/g, '정해진'], [/상이할/g, '다를'], [/상이하/g, '다르'], [/익월/g, '다음 달'], [/수익자\s?부담/g, '학부모가 내는 돈'], [/불참/g, '참가하지 않음'],
    [/(제출|회신)하여 주시기 바랍니다/g, '보내 주세요'], [/(제출|회신)(하시기|해 주시기) 바랍니다/g, '보내 주세요'], [/납부(하여 주시기|하시기|해 주시기) 바랍니다/g, '내 주세요'], [/기재하여/g, '써서'], [/기재(하시기|하여 주시기|해 주시기) 바랍니다/g, '써 주세요'],
    [/양지하(시기|여 주시기) 바랍니다/g, '알아 두세요'], [/참고(하시기|하여 주시기) 바랍니다/g, '참고하세요'], [/협조(하여|해)? ?(부탁드립니다|바랍니다|주시기 바랍니다)/g, '도와주세요'], [/문의(하시기|하여 주시기|해 주시기) 바랍니다/g, '물어봐 주세요'],
    [/하여 주시기 바랍니다|해 주시기 바랍니다|하시기 바랍니다|하여 주십시오|해 주십시오|하십시오/g, '해 주세요'], [/주시기 바랍니다|주십시오/g, '주세요'], [/되시기 바랍니다/g, '되세요'],
    [/실시하고자 합니다/g, '하려고 합니다'], [/하고자 합니다/g, '하려고 합니다'], [/하고자/g, '하려고'], [/을 실시합니다/g, '을 합니다'], [/를 실시합니다/g, '를 합니다'], [/을 실시하/g, '을 하'], [/를 실시하/g, '를 하'], [/에 의거하여|에 의거/g, '에 따라'], [/에 한하여|에 한해/g, '만'], [/로 인하여|로 인해/g, ' 때문에'], [/하오니/g, '하니'], [/드리오니/g, '드리니'], [/사오니|으오니/g, '으니'], [/기 바라며/g, '기 바라고']
  ];
  const easy = s => EZ.reduce((t, [a, b]) => t.replace(a, b), s);

  /* 크롬 번역기가 자주 틀리는 학교말을, 뜻이 분명한 말로 미리 풀어 줍니다(실제 번역 결과를 보고 고른 것, 2026-12-23)
     예: 등교 후 → after school 로 거꾸로 번역됨, 신입생 → 대학생, 조회 시간 → 문의 시간 */
  const PRE = [
    [/하오니,?\s*/g, '합니다. '], [/드리오니,?\s*/g, '드립니다. '], [/(있|없|않)(사오니|으오니|으니),?\s*/g, '$1습니다. '], [/되오니,?\s*/g, '됩니다. '],
    [/관심과 협조(를)? ?부탁드립니다/g, '협조를 부탁드립니다'],
    [/교복\s?치수/g, '교복 사이즈'], [/본교(에서는|는)/g, '우리 학교는'], [/본교의?/g, '학교'], [/신입생/g, '새로 입학하는 학생'], [/귀\s?자녀/g, '자녀'], [/금번/g, '이번'], [/익일/g, '다음 날'], [/금일/g, '오늘'], [/당일/g, '그날'],
    [/(조회|조례)\s?시간에/g, '아침 학급 모임 때'], [/(조회|조례)\s?시간/g, '아침 학급 모임'], [/종례\s?시간에/g, '오후 학급 모임 때'], [/종례/g, '오후 학급 모임'],
    [/등교\s?(후|한 뒤)에?/g, '학교에 도착하면'], [/등교\s?시(?=[\s,에])/g, '아침에 학교에 올 때'], [/등교\s?시간/g, '아침에 학교에 도착하는 시간'], [/등교(하여|해서)/g, '학교에 와서'], [/하교\s?후에?/g, '수업이 끝나고 집에 간 후'], [/하교\s?시(?=[\s,에])/g, '수업이 끝나고 집에 갈 때'], [/하교\s?시간/g, '집에 가는 시간'],
    [/교외\s?체험\s?학습/g, '가족 체험 활동'], [/(현장|현장\s?체험)\s?학습/g, '학교 견학'], [/수련회|수련\s?활동/g, '숙박 체험 활동'], [/방과\s?후\s?학교/g, '방과 후 프로그램'], [/수행\s?평가/g, '과제 평가'], [/지필\s?평가/g, '필기시험'], [/재량\s?휴업일/g, '학교가 쉬는 날'],
    [/스쿨\s?뱅킹(\s?자동\s?이체)?(으로|로)/g, '은행 계좌 이체로'], [/스쿨\s?뱅킹(\s?자동\s?이체)?/g, '은행 계좌 자동 이체'], [/출금/g, '계좌에서 돈이 빠져나감'], [/학생\s?(인권|생활|생활\s?안전|안전)부/g, '학생 생활 담당 선생님'], [/(\d)학년부/g, '$1학년 담당 선생님'], [/교무(기획)?부/g, '교무실'], [/행정실/g, '학교 행정실'], [/지원비/g, '지원금'], [/수익자\s?부담/g, '학부모 부담'],
    [/미제출\s?시/g, '신청서를 제출하지 않으면'], [/미참가\s?시|불참\s?시/g, '참가하지 않으면'], [/우천\s?시/g, '비가 오면'], [/결석\s?시/g, '결석하면'], [/필요\s?시/g, '필요하면'],
    [/실내화/g, '실내용 신발'], [/중식/g, '점심 식사'], [/석식/g, '저녁 식사'], [/급식/g, '학교 점심 급식'], [/필히/g, '반드시'], [/소정의/g, '정해진'], [/상이/g, '다름'], [/지참하여/g, '가져와'], [/결석계/g, '결석 신고서'], [/가정\s?통신문/g, '학교 안내문'], [/안내장/g, '안내문']
  ];
  const pre = s => PRE.reduce((t, [a, b]) => t.replace(a, b), s).trim();

  /* ── 번역 점검: 숫자가 살아 있는지 ── */
  const latin = s => s.replace(/[\u0660-\u0669\u0966-\u096f\u0e50-\u0e59\u17e0-\u17e9\uff10-\uff19]/g, c => { const n = c.charCodeAt(0); return String(n - [0xff10, 0x17e0, 0x0e50, 0x0966, 0x0660].find(b => n >= b)); });
  const plain = s => { let t = latin(s), p; do { p = t; t = t.replace(/(\d)[,.'\u00a0\u202f ](\d{3})(?!\d)/g, (m, a, b, i) => (/\d{4,}$/.test(t.slice(0, i + 1)) ? m : a + b)); } while (t !== p); return t; };
  const WORD = { en: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'] };
  function lost(src, tr, lang, loc) {
    let s = src.replace(/(\d[\d,]*)\s*만\s*(?:(\d)\s*천)?/g, (m, a, b) => String(+a.replace(/,/g, '') * 1e4 + (b ? b * 1000 : 0))).replace(/(\d+)\s*천(?=\s*원)/g, (m, a) => a * 1000);
    s = plain(s); const t = plain(tr), low = tr.toLowerCase(), have = new Set((t.match(/\d+/g) || []).map(Number)), out = [], re = /\d+/g; let m;
    if (/[一二三四五六七八九十两兩]/.test(tr) && /^(zh|zht|ja)$/.test(lang)) [...'零一二三四五六七八九十'].forEach((c, i) => { if (tr.includes(c)) have.add(i); });
    const mon = n => { try { return ['long', 'short'].some(st => { const w = new Intl.DateTimeFormat(loc, { month: st, day: 'numeric' }).formatToParts(new Date(2026, n - 1, 5)).filter(p => p.type === 'month').map(p => p.value.toLowerCase().replace(/\.$/, ''))[0]; return w && !/^\d/.test(w) && low.includes(w); }); } catch (e) { return false; } };
    while ((m = re.exec(s))) {
      const n = +m[0], after = s.slice(re.lastIndex, re.lastIndex + 4), before = s.slice(Math.max(0, m.index - 4), m.index);
      if (!n || have.has(n)) continue;
      if (n <= 24 && (/^\s*(시|:)/.test(after)) && (have.has(n + 12) || have.has(n - 12) || (n === 12 && /noon|полдень/.test(low)))) continue;
      if (n <= 12 && (/^\s*[월.\/]/.test(after) || /[.\/]\s*$/.test(before)) && mon(n)) continue;
      if (n <= 12 && WORD[lang] && new RegExp('\\b' + WORD[lang][n] + '\\b').test(low)) continue;
      if (n <= 6 && /^\s*(학년|학기|차|교시|명|인|가지|개|박|회)/.test(after)) continue;
      if (!out.includes(m[0])) out.push(m[0]);
    }
    return out;
  }
  function pii(s) {
    const out = [];
    (s.match(/\d{6}\s*-\s*[1-8]\d{6}/g) || []).forEach(x => out.push(['주민등록번호', x]));
    (s.match(/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/g) || []).forEach(x => out.push(['휴대폰 번호', x]));
    (s.match(/(?:학생\s*(?:이름|성명|명)|성\s*명|이\s*름)\s*[:：]\s*[가-힣]{2,4}(?![가-힣])/g) || []).forEach(x => out.push(['학생 이름', x]));
    return out;
  }
  return { file, textLines, make, keysOf, split, easy, pre, lost, pii, dates, times, won, xmlLines, unzip };
})();
if (typeof module !== 'undefined') module.exports = READ;
