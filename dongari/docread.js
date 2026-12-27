/* 동아리줍줍: 한글(hwp·hwpx), 워드(docx), PDF, 글자 파일 읽기. 구술 채점실 plan.js의 읽기 부분을 가져왔다. 파일은 이 기기 안에서만 읽는다.
   파일은 이 기기 안에서만 읽습니다. 돌려주는 덩어리: {p:'문단 글'} 또는 {tb:[[칸 글,…],…]} (합친 칸은 덮는 자리마다 같은 글로 채움) */
(function (root) {
  'use strict';
  const err = m => { const e = new Error(m); e.ko = true; return e; };
  const tidy = s => String(s || '').replace(/\r/g, '').replace(/[ \t\u00a0\u3000]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
  const flat = s => tidy(s).replace(/\n/g, ' ');

  /* ───── 압축(zip) ───── */
  async function inflate(d) { if (typeof DecompressionStream === 'undefined') throw err('이 브라우저에서는 문서를 읽지 못합니다. 크롬이나 엣지에서 열어 주세요.'); return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
  function zip(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf); let e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw err('파일이 깨졌거나 형식이 다릅니다.');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const f = {};
    for (let i = 0; i < n; i++) { const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true); f[new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl))] = { m: dv.getUint16(p + 10, true), z: dv.getUint32(p + 20, true), o: dv.getUint32(p + 42, true) }; p += 46 + nl + el + cl; }
    return { names: Object.keys(f), text: async k => { const x = f[k], s = x.o + 30 + dv.getUint16(x.o + 26, true) + dv.getUint16(x.o + 28, true), d = u.subarray(s, s + x.z); return new TextDecoder().decode(x.m ? await inflate(d) : d); } };
  }
  const kids = (el, nm) => Array.from(el.childNodes).filter(c => c.nodeType === 1 && (!nm || c.localName === nm));
  const place = cells => { /* {r,c,rs,cs,t} → 격자 */
    const g = []; cells.forEach(k => { for (let r = k.r; r < k.r + k.rs; r++) { g[r] = g[r] || []; for (let c = k.c; c < k.c + k.cs; c++) g[r][c] = k.t; } });
    const w = Math.max(0, ...g.map(r => r ? r.length : 0)); return g.map(r => Array.from({ length: w }, (_, i) => (r && r[i]) || '')).filter(r => r.some(Boolean));
  };
  const cellText = bl => bl.map(b => b.p !== undefined ? b.p : b.tb.map(r => r.filter((x, i) => i === 0 || x !== r[i - 1]).join(' ')).join('\n')).join('\n');

  /* ───── 한글 hwpx ───── */
  function hxPs(parent) {
    const out = [];
    kids(parent, 'p').forEach(p => {
      let t = ''; const after = [];
      kids(p, 'run').forEach(r => kids(r).forEach(n => {
        if (n.localName === 't') n.childNodes.forEach(c => { if (c.nodeType === 3) t += c.data; else if (c.localName === 'lineBreak') t += '\n'; else if (c.localName === 'tab') t += '\t'; });
        else if (n.localName === 'tbl') after.push({ tb: hxTbl(n) });
        else if (['rect', 'container', 'ellipse'].includes(n.localName)) Array.from(n.getElementsByTagName('*')).filter(x => x.localName === 'subList').forEach(s => after.push(...hxPs(s)));
      }));
      if (tidy(t)) out.push({ p: tidy(t) }); out.push(...after);
    });
    return out;
  }
  function hxTbl(tbl) {
    const cs = [];
    kids(tbl, 'tr').forEach((tr, ri) => { let ci = 0; kids(tr, 'tc').forEach(tc => { const a = kids(tc, 'cellAddr')[0], s = kids(tc, 'cellSpan')[0], g = (e, k, d) => e && e.getAttribute(k) !== null ? +e.getAttribute(k) : d; const w = g(s, 'colSpan', 1); cs.push({ r: g(a, 'rowAddr', ri), c: g(a, 'colAddr', ci), cs: w, rs: g(s, 'rowSpan', 1), t: tidy(kids(tc, 'subList').map(x => cellText(hxPs(x))).join('\n')) }); ci += w; }); });
    return place(cs);
  }
  async function hwpx(buf) {
    const z = zip(buf), n = z.names.filter(k => /^Contents\/section\d+\.xml$/i.test(k)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/));
    if (!n.length) throw err('한글 파일 본문을 찾지 못했습니다. 암호가 걸려 있으면 풀고 다시 넣어 주세요.');
    const out = []; for (const k of n) out.push(...hxPs(new DOMParser().parseFromString(await z.text(k), 'text/xml').documentElement)); return out;
  }
  /* ───── 워드 docx ───── */
  function dxBody(b) {
    const out = [];
    kids(b).forEach(n => {
      if (n.localName === 'p') { let t = ''; Array.from(n.getElementsByTagName('*')).forEach(x => { if (x.localName === 't') t += x.textContent; else if (x.localName === 'br') t += '\n'; else if (x.localName === 'tab' && x.parentNode.localName === 'r') t += '\t'; }); if (tidy(t)) out.push({ p: tidy(t) }); }
      else if (n.localName === 'tbl') {
        const cs = [], open = {};
        kids(n, 'tr').forEach((tr, r) => { let c = 0; kids(tr, 'tc').forEach(tc => { const pr = kids(tc, 'tcPr')[0], at = (k) => { const e = pr && kids(pr, k)[0]; return e ? (e.getAttribute('w:val') || '') : null; }; const w = +(at('gridSpan') || 1), vm = at('vMerge'); if (vm !== null && vm !== 'restart' && open[c]) open[c].rs++; else { const k = { r, c, rs: 1, cs: w, t: tidy(cellText(dxBody(tc))) }; cs.push(k); open[c] = vm === 'restart' ? k : null; } c += w; }); });
        out.push({ tb: place(cs) });
      } else if (n.localName === 'sdt') kids(n, 'sdtContent').forEach(s => out.push(...dxBody(s)));
    });
    return out;
  }
  async function docx(buf) { const z = zip(buf); if (!z.names.includes('word/document.xml')) throw err('워드 파일 본문을 찾지 못했습니다.'); const d = new DOMParser().parseFromString(await z.text('word/document.xml'), 'text/xml'); return dxBody(Array.from(d.getElementsByTagName('*')).find(x => x.localName === 'body')); }

  /* ───── 한글 hwp(5.0) ───── */
  async function hwp(buf) {
    if (!root.HWP) await load('../gusul/hwp.js');
    const H = root.HWP._t; let cf; try { cf = H.cfbRead(buf); } catch (e) { throw err('한글 파일 형식이 아니거나 깨진 파일입니다. 한글에서 다시 저장해 넣어 주세요.'); }
    const top = cf.kids(0), fh = cf.stream(top.find(e => e && e.name === 'FileHeader')), fl = fh[36];
    if (fl & 2) throw err('암호가 걸린 한글 파일입니다. 암호를 풀고 다시 넣어 주세요.'); if (fl & 20) throw err('배포용으로 잠긴 한글 파일입니다. 표를 복사해 붙여넣어 주세요.');
    const out = [], st = []; const close = () => { const t = st.pop(), b = { tb: place(t.cs.map(c => ({ ...c, t: tidy(cellText(c.b)) }))) }; if (b.tb.length) { const u = st[st.length - 1]; if (u) { if (u.cur) u.cur.b.push(b); } else out.push(b); } };
    for (const se of cf.kids(top.find(e => e && e.name === 'BodyText').id).filter(e => e && /^Section\d+$/.test(e.name)).sort((a, b) => a.name.slice(7) - b.name.slice(7))) {
      let d = cf.stream(se); if (fl & 1) d = H.inflateRaw(d); const dv = new DataView(d.buffer, d.byteOffset, d.byteLength); let p = 0;
      while (p + 4 <= d.length) {
        const h = dv.getUint32(p, true); p += 4; const tag = h & 1023, lv = h >>> 10 & 1023; let sz = h >>> 20; if (sz === 4095) { sz = dv.getUint32(p, true); p += 4; } if (p + sz > d.length) sz = d.length - p;
        while (st.length && lv <= st[st.length - 1].lv) close(); const t = st[st.length - 1];
        if (tag === 71 && sz >= 4 && dv.getUint32(p, true) === 0x74626c20) st.push({ lv, cs: [], cur: null });
        else if (t && tag === 72 && lv === t.lv + 1 && sz >= 16) { const c = dv.getUint16(p + 8, true), r = dv.getUint16(p + 10, true), cs = dv.getUint16(p + 12, true), rs = dv.getUint16(p + 14, true); if (cs && rs && cs < 100 && rs < 300) { t.cur = { r, c, cs, rs, b: [] }; t.cs.push(t.cur); } else t.cur = null; }
        else if (tag === 67) { const s = tidy(H.paraText(dv, p, sz)); if (s) (t ? (t.cur ? t.cur.b : []) : out).push({ p: s }); }
        p += sz;
      }
      while (st.length) close();
    }
    return out;
  }
  /* ───── PDF: 표의 줄(선)을 읽어 칸을 되살리고, 선이 없으면 글자 위치로 짐작 ───── */
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  function rules(ol, OPS) {
    const hs = [], vs = []; let m = [1, 0, 0, 1, 0, 0]; const st = [];
    const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const seg = (a, b) => { const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); if (dy < 1.2 && dx > 4) hs.push([a[1], Math.min(a[0], b[0]), Math.max(a[0], b[0])]); else if (dx < 1.2 && dy > 4) vs.push([a[0], Math.min(a[1], b[1]), Math.max(a[1], b[1])]); };
    ol.fnArray.forEach((f, i) => {
      const A = ol.argsArray[i];
      if (f === OPS.save) st.push(m); else if (f === OPS.restore) m = st.pop() || [1, 0, 0, 1, 0, 0]; else if (f === OPS.transform) m = mul(m, A);
      else if (f === OPS.paintFormXObjectBegin) { st.push(m); if (A && A[0]) m = mul(m, A[0]); } else if (f === OPS.paintFormXObjectEnd) m = st.pop() || m;
      else if (f === OPS.constructPath) {
        const nx = ol.fnArray[i + 1]; if (nx === OPS.clip || nx === OPS.eoClip || nx === OPS.endPath) return; /* 자르기 틀은 표 선이 아님 */
        const c = A[1]; let k = 0, cur = null, s0 = null;
        A[0].forEach(o => {
          if (o === OPS.moveTo) { cur = s0 = pt(c[k], c[k + 1]); k += 2; } else if (o === OPS.lineTo) { const n = pt(c[k], c[k + 1]); k += 2; if (cur) seg(cur, n); cur = n; }
          else if (o === OPS.rectangle) { const [x, y, w, h] = c.slice(k, k + 4); k += 4; if (Math.abs(w * m[0]) > 500 && Math.abs(h * m[3]) > 700) return; const p = [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)]; p.forEach((q, j) => seg(q, p[(j + 1) % 4])); }
          else if (o === OPS.curveTo) { cur = pt(c[k + 4], c[k + 5]); k += 6; } else if (o === OPS.curveTo2 || o === OPS.curveTo3) { cur = pt(c[k + 2], c[k + 3]); k += 4; } else if (o === OPS.closePath && cur && s0) { seg(cur, s0); cur = s0; }
        });
      }
    });
    return { hs, vs };
  }
  const uniq = a => { const o = []; a.sort((x, y) => x - y).forEach(v => { if (!o.length || v - o[o.length - 1] > 3) o.push(v); }); return o; };
  const lineUp = it => { const ln = []; it.forEach(i => { const l = ln.find(q => Math.abs(q.y - i.y) < i.h * 0.5); if (l) l.i.push(i); else ln.push({ y: i.y, i: [i] }); }); ln.sort((a, b) => b.y - a.y); ln.forEach(l => l.i.sort((a, b) => a.x - b.x)); return ln; };
  const join = (it, gap) => { const c = []; let e = -1e9; it.forEach(i => { if (!c.length || gap && i.x - e > i.h * gap) c.push(i.s); else c[c.length - 1] += (i.x - e > i.h * 0.18 ? ' ' : '') + i.s; e = i.x + i.w; }); return c.map(flat).filter(Boolean); };
  function pdfPage(it, R) {
    /* 서로 이어진 선끼리 묶어 표 하나로 */
    const hs = R.hs, vs = R.vs, box = [];
    hs.forEach(h => { const b = { x0: h[1], x1: h[2], y0: h[0], y1: h[0] }; box.push(b); }); vs.forEach(v => box.push({ x0: v[0], x1: v[0], y0: v[1], y1: v[2] }));
    let ch = true; while (ch) { ch = false; for (let i = 0; i < box.length; i++) for (let j = box.length - 1; j > i; j--) { const a = box[i], b = box[j]; if (a.x0 <= b.x1 + 3 && b.x0 <= a.x1 + 3 && a.y0 <= b.y1 + 3 && b.y0 <= a.y1 + 3) { a.x0 = Math.min(a.x0, b.x0); a.x1 = Math.max(a.x1, b.x1); a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1); box.splice(j, 1); ch = true; } } }
    const out = [], took = new Set();
    box.filter(b => b.x1 - b.x0 > 60 && b.y1 - b.y0 > 14).forEach(b => {
      const inb = (x, y) => x > b.x0 - 3 && x < b.x1 + 3 && y > b.y0 - 3 && y < b.y1 + 3;
      const H = hs.filter(h => inb((h[1] + h[2]) / 2, h[0])), V = vs.filter(v => inb(v[0], (v[1] + v[2]) / 2)), X = uniq(V.map(v => v[0])), Y = uniq(H.map(h => h[0])).reverse(); if (X.length < 3 || Y.length < 2) return;
      const C = X.length - 1, N = Y.length - 1, id = Array.from({ length: N * C }, (_, i) => i), root = i => { while (id[i] !== i) i = id[i]; return i; };
      const cov = (L, at, m) => L.some(l => Math.abs(l[0] - at) < 3 && l[1] - 2 < m && l[2] + 2 > m);
      for (let r = 0; r < N; r++) for (let c = 0; c < C; c++) { const cx = (X[c] + X[c + 1]) / 2, cy = (Y[r] + Y[r + 1]) / 2; if (c + 1 < C && !cov(V, X[c + 1], cy)) id[root(r * C + c + 1)] = root(r * C + c); if (r + 1 < N && !cov(H, Y[r + 1], cx)) id[root((r + 1) * C + c)] = root(r * C + c); }
      const bag = {}; it.forEach((i, k) => { const x = i.x + Math.min(i.w / 2, 6), y = i.y + i.h * 0.3; if (took.has(k) || !inb(x, y)) return; let c = X.findIndex((v, j) => j && x < v) - 1, r = Y.findIndex((v, j) => j && y > v) - 1; if (c < 0) c = C - 1; if (r < 0) r = N - 1; took.add(k); (bag[root(r * C + c)] = bag[root(r * C + c)] || []).push(i); });
      const txt = {}; Object.keys(bag).forEach(k => { txt[k] = lineUp(bag[k]).map(l => join(l.i).join(' ')).join('\n'); });
      const g = []; for (let r = 0; r < N; r++) { const w = []; for (let c = 0; c < C; c++) w.push(txt[root(r * C + c)] || ''); if (w.some(Boolean)) g.push(w); }
      if (g.length) out.push({ y: b.y1, tb: g });
    });
    let loose = null; lineUp(it.filter((_, k) => !took.has(k))).forEach(l => { const c = join(l.i, 1.1); if (c.length > 2) { if (!loose) { loose = { y: l.y, tb: [], loose: 1 }; out.push(loose); } loose.tb.push(c); } else { loose = null; if (c.length) out.push({ y: l.y, p: c.join(' ') }); } });
    return out.sort((a, b) => b.y - a.y);
  }
  async function pdf(buf) {
    if (!root.pdfjsLib) { await load('../gusul/vendor/pdf.min.js'); root.pdfjsLib.GlobalWorkerOptions.workerSrc = '../gusul/vendor/pdf.worker.min.js'; }
    let doc; try { doc = await root.pdfjsLib.getDocument({ data: buf }).promise; } catch (e) { throw err(/password/i.test(e.name + e.message) ? '암호가 걸린 PDF입니다. 암호를 풀고 다시 넣어 주세요.' : 'PDF를 열지 못했습니다. 파일이 깨졌는지 확인해 주세요.'); }
    const out = [];
    for (let n = 1; n <= Math.min(doc.numPages, 80); n++) {
      const pg = await doc.getPage(n), it = (await pg.getTextContent()).items.filter(i => i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.hypot(i.transform[2], i.transform[3]) || 10 })).filter((i, k, L) => { for (let j = Math.max(0, k - 80); j < k; j++) if (L[j].s === i.s && Math.abs(L[j].x - i.x) < 3 && Math.abs(L[j].y - i.y) < 3) return false; return true; });
      let R = { hs: [], vs: [] }; try { R = rules(await pg.getOperatorList(), root.pdfjsLib.OPS); } catch (e) { }
      const B = pdfPage(it, R).filter(b => !(b.p && /^[-–\s]*\d{1,3}[-–\s]*$/.test(b.p))), L = out[out.length - 1], F = B[0];
      if (L && F && L.tb && F.tb && !L.loose && !F.loose && L.tb[0].length === F.tb[0].length) { F.tb.forEach((r, i) => { if (i || r.join() !== L.tb[0].join()) { r = r.map((x, c) => x || (c < r.length - 2 ? L.tb[L.tb.length - 1][c] : x)); L.tb.push(r); } }); B.shift(); }
      B.forEach(b => { delete b.y; out.push(b); });
    }
    if (!out.length) throw err('글자가 없는 PDF(스캔한 그림)입니다. 한글 원본 파일을 넣어 주세요.');
    return out;
  }
  function text(t) { const out = []; let tb = null; tidyLines(t).forEach(l => { if (l.includes('\t')) { if (!tb) { tb = { tb: [] }; out.push(tb); } tb.tb.push(l.split('\t').map(tidy)); } else { tb = null; if (l.trim()) out.push({ p: tidy(l) }); } }); out.forEach(b => { if (b.tb) { const w = Math.max(...b.tb.map(r => r.length)); b.tb.forEach(r => { while (r.length < w) r.push(''); }); } }); return out; }
  function tidyLines(t) { /* 엑셀은 줄바꿈이 든 칸을 따옴표로 감쌉니다 */ return String(t).replace(/\r/g, '').replace(/(^|\t|\n)"((?:[^"]|"")*)"(?=\t|\n|$)/g, (m, a, b) => a + b.replace(/""/g, '"').replace(/\n/g, '\u2028')).split('\n').map(l => l.replace(/\u2028/g, '\n')); }
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(err('읽기 부품을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); });
  async function read(file) {
    const n = file.name.toLowerCase(), b = await file.arrayBuffer(), u = new Uint8Array(b.slice(0, 4));
    if (u[0] === 0x25 && u[1] === 0x50) return pdf(b);
    if (u[0] === 0xD0 && u[1] === 0xCF) { if (/\.(doc|xls|ppt)$/.test(n)) throw err('옛 형식 파일입니다. docx로 다시 저장하거나 표를 복사해 붙여넣어 주세요.'); return hwp(b); }
    if (u[0] === 0x50 && u[1] === 0x4B) { const z = zip(b); if (z.names.includes('word/document.xml')) return docx(b); if (z.names.some(k => /^Contents\/section/i.test(k))) return hwpx(b); throw err('한글, 엑셀, 워드, PDF 파일만 읽을 수 있습니다.'); }
    if (/\.(txt|csv|tsv)$/.test(n) || /^text\//.test(file.type)) { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('euc-kr').decode(b); } return text(/\.csv$/.test(n) ? t.replace(/,/g, '\t') : t); }
    throw err('한글, 엑셀, 워드, PDF, 글자 파일만 읽을 수 있습니다.');
  }
  root.DOC = { read, load, err, flat };
})(window);
