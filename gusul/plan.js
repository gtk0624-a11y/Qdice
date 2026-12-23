/* 평가계획서·루브릭 읽기 — 한글(hwp·hwpx), 워드(docx), PDF, 붙여넣은 표에서 구술평가 문항·평가요소·배점을 찾습니다.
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
    if (!root.HWP) await load('hwp.js');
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
    if (!root.pdfjsLib) { await load('vendor/pdf.min.js'); root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; }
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
  function html(h) {
    const d = new DOMParser().parseFromString(h, 'text/html'), out = []; { const w = d.createTreeWalker(d.body, 4); while (w.nextNode()) w.currentNode.data = w.currentNode.data.replace(/\s+/g, ' '); }
    const walk = el => el.childNodes.forEach(n => {
      if (n.nodeType === 3) { if (flat(n.data)) out.push({ p: flat(n.data) }); return; }
      if (n.nodeType !== 1 || /^(style|script|head|meta)$/i.test(n.tagName)) return;
      if (n.tagName === 'TABLE') {
        const cs = [], occ = {};
        Array.from(n.rows).forEach((tr, r) => { let c = 0; Array.from(tr.cells).forEach(td => { while (occ[r + '_' + c]) c++; const rs = +td.rowSpan || 1, w = +td.colSpan || 1; for (let a = 0; a < rs; a++) for (let b = 0; b < w; b++) occ[(r + a) + '_' + (c + b)] = 1; const cp = td.cloneNode(true); cp.querySelectorAll('br').forEach(b => b.replaceWith('\n')); cp.querySelectorAll('p,div,li').forEach(b => b.append('\n')); cs.push({ r, c, rs, cs: w, t: tidy(cp.textContent) }); c += w; }); });
        const g = place(cs); if (g.length) out.push({ tb: g }); return;
      }
      if (/^(P|DIV|LI|H\d)$/.test(n.tagName) && !n.querySelector('table')) { n.querySelectorAll('br').forEach(b => b.replaceWith('\n')); const t = tidy(n.textContent); if (t) out.push({ p: t }); return; }
      walk(n);
    });
    walk(d.body); return out;
  }
  function text(t) { const out = []; let tb = null; tidyLines(t).forEach(l => { if (l.includes('\t')) { if (!tb) { tb = { tb: [] }; out.push(tb); } tb.tb.push(l.split('\t').map(tidy)); } else { tb = null; if (l.trim()) out.push({ p: tidy(l) }); } }); out.forEach(b => { if (b.tb) { const w = Math.max(...b.tb.map(r => r.length)); b.tb.forEach(r => { while (r.length < w) r.push(''); }); } }); return out; }
  function tidyLines(t) { /* 엑셀은 줄바꿈이 든 칸을 따옴표로 감쌉니다 */ return String(t).replace(/\r/g, '').replace(/(^|\t|\n)"((?:[^"]|"")*)"(?=\t|\n|$)/g, (m, a, b) => a + b.replace(/""/g, '"').replace(/\n/g, '\u2028')).split('\n').map(l => l.replace(/\u2028/g, '\n')); }
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(err('읽기 부품을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); });
  async function read(file) {
    const n = file.name.toLowerCase(), b = await file.arrayBuffer(), u = new Uint8Array(b.slice(0, 4));
    if (u[0] === 0x25 && u[1] === 0x50) return pdf(b);
    if (u[0] === 0xD0 && u[1] === 0xCF) { if (/\.(doc|xls|ppt)$/.test(n)) throw err('옛 형식 파일입니다. docx로 다시 저장하거나 표를 복사해 붙여넣어 주세요.'); return hwp(b); }
    if (u[0] === 0x50 && u[1] === 0x4B) { const z = zip(b); if (z.names.includes('word/document.xml')) return docx(b); if (z.names.some(k => /^Contents\/section/i.test(k))) return hwpx(b); throw err('한글, 워드, PDF 파일만 읽을 수 있습니다. 엑셀은 표를 복사해 붙여넣어 주세요.'); }
    if (/\.(html?|htm)$/.test(n)) return html(new TextDecoder().decode(b));
    if (/\.(txt|csv|tsv)$/.test(n) || /^text\//.test(file.type)) { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('euc-kr').decode(b); } return text(/\.csv$/.test(n) ? t.replace(/,/g, '\t') : t); }
    throw err('한글(hwp, hwpx), 워드(docx), PDF, 글자 파일만 읽을 수 있습니다.');
  }

  /* ───── 구술평가 부분 찾기 ───── */
  const KEY = [[/구술/, 12], [/말하기|구두|문답|면접/, 6], [/발표|토론|토의/, 3]];
  const kw = s => KEY.reduce((a, [r, w]) => a + (r.test(s) ? w : 0), 0);
  const num = s => { const m = String(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
  const isPts = s => /^\D{0,3}\d+(\.\d+)?\s*점?\D{0,3}$/.test(flat(s)) && num(s) <= 100;
  const LV = /^[<(\[〔]?\s*(최상|최하|상|중상|중하|중|하|[A-Ea-e]|매우\s*(잘함|우수|미흡|만족)|우수|양호|잘함|보통|미흡|부족|기초|노력\s*요함?|탁월|충족|부분\s*충족|미충족|\d+(\.\d+)?\s*점)\s*[>)\]〕]?\s*[(\[]?\s*(\d+(\.\d+)?)?\s*점?\s*[)\]]?$/;
  const NAME = /(평가|채점)\s*(요소|항목|내용|영역|관점|준거)|^(요소|항목|영역|준거|관점|구분)$/, DESC = /(채점|평가|세부)\s*(기준|척도)|척도|성취\s*수준|수행\s*수준|^기준$/, PTS = /배\s*점|점\s*수|^점$/;
  const SKIP = /기본\s*점수|미\s*응시|미\s*제출|결시|결석|미인정|미참여|불참|합\s*계|총\s*점|^계$|소계/;
  const clean = s => flat(s).replace(/^[\s·•▪◦○●■□\-–*]+/, '').replace(/^(\(?\d{1,2}[.)]|[①-⑳]|[가-하]\.)\s*/, '').trim();
  function longForm(g) { /* 요소 | 기준 | 배점 이 세로로 이어지는 표 */
    for (let h = 0; h < Math.min(g.length - 1, 40); h++) {
      const H = g[h].map(flat); let pc = -1; H.forEach((x, i) => { if (PTS.test(x) && x.length < 14) pc = i; }); if (pc < 0) continue;
      let dc = -1; H.forEach((x, i) => { if (i !== pc && DESC.test(x) && x.length < 20) dc = i; }); if (dc < 0) H.forEach((x, i) => { if (i !== pc && /내용|수준/.test(x) && x.length < 16) dc = i; }); if (dc < 0) continue;
      let nc = -1; for (let i = dc - 1; i >= 0; i--) if (H[i] !== H[dc] && (NAME.test(H[i]) || nc < 0)) { nc = i; if (NAME.test(H[i])) break; }
      const rows = []; let lost = [];
      for (let r = h + 1; r < g.length; r++) {
        const name = nc >= 0 ? clean(g[r][nc]) : '채점 기준'; if (SKIP.test(flat(g[r][nc >= 0 ? nc : dc])) || SKIP.test(flat(g[r][dc]).slice(0, 14))) { lost.push(flat(g[r][dc] || g[r][0]).slice(0, 30)); continue; }
        const P = String(g[r][pc]).split('\n').filter(x => isPts(x)), D = String(g[r][dc]).split('\n').filter(Boolean);
        if (!P.length) { if (rows.length && H.join() !== g[r].map(flat).join()) { if (g[r].every(x => flat(x) === flat(g[r][0]))) break; } continue; }
        if (P.length > 1) { let dd = D; if (D.length !== P.length) { dd = []; D.forEach(x => { if (/^\s*([·•▪◦○●■□\-–*]|\(?\d{1,2}[.)]|[①-⑳])/.test(x) || !dd.length) dd.push(x); else dd[dd.length - 1] += ' ' + x; }); if (dd.length !== P.length) dd = P.map((_, i) => i ? '' : D.join(' ')); } P.forEach((p, i) => rows.push([name, clean(dd[i]), num(p), r])); }
        else rows.push([name, clean(g[r][dc]), num(P[0]), r]);
      }
      const cr = []; rows.forEach(([n, d, p]) => { const l = cr[cr.length - 1]; if (l && (l.n === n || !n) && !(l.lv.length && p > l.lv[l.lv.length - 1].p && l.lv.length > 1)) l.lv.push({ p, d }); else cr.push({ n: n || '채점 기준', lv: [{ p, d }] }); });
      if (cr.length && cr.some(c => c.lv.length > 1)) return { cr, h, lost, area: nc > 0 ? [...new Set(g.slice(h + 1).map(r => flat(r[0])))] : [] };
    }
    return null;
  }
  function wideForm(g) { /* 요소 | 상 | 중 | 하 가로로 놓인 표 */
    for (let h = 0; h < g.length - 1; h++) {
      const H = g[h].map(flat), L = H.map((x, i) => LV.test(x) && (i === 0 || H[i - 1] !== x) ? i : -1).filter(i => i >= 0); if (L.length < 2) continue;
      let nc = -1; for (let i = L[0] - 1; i >= 0; i--) if (!PTS.test(H[i])) { nc = i; if (NAME.test(H[i])) break; } if (nc < 0) continue;
      const pc = H.findIndex((x, i) => !L.includes(i) && PTS.test(x)); let hp = L.map(i => { const m = H[i].match(/\d+(\.\d+)?/); return m ? +m[0] : null; }), s = h + 1, guess = false;
      if (hp.some(x => x === null) && g[s] && L.every(i => isPts(g[s][i]))) { hp = L.map(i => num(g[s][i])); s++; }
      const cr = [];
      for (let r = s; r < g.length; r++) {
        const n = clean(g[r][nc]); if (!n || SKIP.test(n)) continue; if (g[r].every(x => flat(x) === flat(g[r][0]))) break; if (L.filter(i => flat(g[r][i])).length < 2) continue;
        const mx = pc >= 0 ? num(g[r][pc]) : null;
        if (g[r + 1] && clean(g[r + 1][nc]) === n && L.every(i => isPts(g[r + 1][i]))) { cr.push({ n, lv: L.map((i, k) => ({ p: num(g[r + 1][i]), d: clean(g[r][i]) })) }); r++; continue; }
        const own = L.map(i => { const m = flat(g[r][i]).match(/[(\[]\s*(\d+(\.\d+)?)\s*점?\s*[)\]]\s*$/) || (isPts(g[r][i]) ? [0, num(g[r][i])] : null); return m ? +m[1] : null; });
        cr.push({ n, lv: L.map((i, k) => { let p = own[k] !== null ? own[k] : hp[k]; if (mx !== null && own[k] === null && (hp[k] === null || hp[0] !== mx && pc >= 0)) { p = Math.round(mx * (1 - k / (L.length + 1)) * 2) / 2; guess = true; } if (p === null) { p = L.length - k; guess = true; } const d = isPts(g[r][i]) ? H[i].replace(/[(\[]?\s*\d+(\.\d+)?\s*점?\s*[)\]]?/g, '').trim() : clean(g[r][i]).replace(/[(\[]\s*\d+(\.\d+)?\s*점?\s*[)\]]\s*$/, ''); return { p, d }; }) });
      }
      if (cr.length) return { cr, h, guess, lost: [], area: [] };
    }
    return null;
  }
  const isQ = s => /[?？]\s*$|(말|설명|논|발표|서술|제시|비교|답|이야기|주장)\s*하?\s*(시오|세요|십시오)\s*\.?\s*$|(말해|설명해|제시해|이야기해)\s*(보|주)(자|시오|세요|십시오)\s*\.?\s*$/.test(s) && s.length > 7;
  function quests(bl) {
    const q = []; const add = s => { s = clean(s).replace(/^(문항|질문|문제|구술\s*문항)\s*\d*\s*[:.)]?\s*/, ''); if (s.length > 5 && !q.includes(s) && q.length < 30) q.push(s); };
    bl.forEach(b => {
      if (b.p) b.p.split('\n').forEach(l => { if (isQ(flat(l))) add(l); });
      else b.tb.forEach(r => { const u = r.filter((x, i) => i === 0 || x !== r[i - 1]); u.forEach((x, i) => { const lab = i > 0 && /문항|질문|구술\s*(문제|주제|내용)|발문|논제/.test(flat(u[i - 1])) && flat(u[i - 1]).length < 16; String(x).split('\n').forEach(l => { if (isQ(flat(l)) || lab && flat(l).length > 7) add(l); }); }); });
    });
    return q;
  }
  const line = s => { /* "내용 이해: 10, 8, 6" 같은 한 줄 */ const m = flat(s).match(/^(.{2,40}?)\s*[:：(\[]?\s*(\d+(?:\.\d+)?(?:\s*점)?(?:\s*[\/,·|]\s*\d+(?:\.\d+)?(?:\s*점)?){1,6})\s*[)\]]?$/); if (!m) return null; const p = m[2].match(/\d+(\.\d+)?/g).map(Number); return p.every((x, i) => !i || x < p[i - 1]) ? { n: clean(m[1]), lv: p.map(x => ({ p: x, d: '' })) } : null; };

  function find(bl) {
    const got = [], used = new Set();
    const HEAD = /^([가-하]\s*[.)]|\(?\d{1,2}\s*[.)]|[ⅠⅡⅢⅣⅤ○□■◦])?.{0,24}(평가|기준|계획)\s*(\(.*\))?$/;
    bl.forEach((b, i) => {
      if (!b.tb) return;
      /* 한 표 안에 영역이 여럿이면 나눕니다 */
      const cut = []; b.tb.forEach((r, k) => { const f = flat(r[0]); if (/^(평가\s*)?(영역\s*명?|과제\s*명|과제)|^수행\s*(평가\s*)?과제|^평가\s*(영역|방법|유형|과제)/.test(f) && f.length < 16 && r.some((x, j) => j && flat(x) !== f && !PTS.test(flat(x)) && !DESC.test(flat(x)) && !NAME.test(flat(x)) && flat(x))) { if (!cut.length || k - cut[cut.length - 1] > 3) cut.push(k); } });
      const parts = cut.length > 1 ? cut.map((s, k) => b.tb.slice(k ? s : 0, cut[k + 1])) : [b.tb];
      parts.forEach((g, pi) => {
        let near = []; if (!pi) for (let j = i - 1; j >= 0 && near.length < 10 && !bl[j].tb; j--) { near.unshift(bl[j]); if (HEAD.test(flat(bl[j].p))) break; }
        const pv = !pi && bl[i - near.length - 1] && bl[i - near.length - 1].tb && !used.has(i - near.length - 1) ? bl[i - near.length - 1] : null, prev = pv && !/반영\s*비율|정기\s*시험|지필/.test(pv.tb.map(r => r.join(' ')).join(' ')) ? pv : null;
        const a = longForm(g), w = a ? null : wideForm(g), f = a || w; if (!f) return; used.add(i);
        let after = []; for (let j = i + 1; j < bl.length && after.length < 12 && !bl[j].tb && pi === parts.length - 1; j++) { if (HEAD.test(flat(bl[j].p))) break; after.push(bl[j]); }
        const head = g.slice(0, f.h).map(r => r.join(' ')).join(' '), nearT = near.map(x => x.p).join(' '), all = g.map(r => r.join(' ')).join(' ');
        let cr = f.cr, note = [];
        /* 첫 칸이 영역 이름인 표: 구술 줄만 */
        if (a && f.area.some(x => kw(x) >= 6) && f.area.some(x => x && kw(x) < 6)) { const only = longForm([...g.slice(0, f.h + 1), ...g.slice(f.h + 1).filter(r => kw(flat(r[0])) >= 6)]); if (only) { cr = only.cr; note.push('여러 평가가 한 표에 있어 구술 부분만 가져왔습니다.'); } }
        const oth = s => /서술|논술|포트폴리오|보고서|지필/.test(s) && kw(s) < 6 ? 8 : 0;
        const sc = -oth(head) - oth(nearT) + kw(head) * 3 + kw(nearT) * 2 + kw(all) + (prev ? kw(prev.tb.map(r => r.join(' ')).join(' ')) : 0);
        const ctx = [...(prev ? [prev] : []), ...near, { tb: g.slice(0, f.h) }, ...after];
        const T = [...g.slice(0, f.h).flatMap(r => { const f0 = flat(r[0]); const v = r.map(flat).find((x, j) => j && x && x !== f0); return /과제|영역|방법|주제/.test(f0) && v && v.length < 50 ? [v] : []; }), ...near.map(x => flat(x.p)).reverse().filter(x => x.length < 50 && !isQ(x) && !/문항$|질문$|^\[/.test(x))];
        const title = clean((T.find(x => kw(x) >= 6) || T[0] || (kw(all) >= 6 ? '구술평가' : '채점 기준표')).replace(/\(\s*\d+\s*(점|%)\s*\)/, '')).replace(/^수행평가 영역별 채점 기준$/, '구술평가');
        const std = [...new Set((nearT + ' ' + all + ' ' + (prev ? prev.tb.map(r => r.join(' ')).join(' ') : '')).match(/\[\d{1,2}[가-힣]{1,4}\d{2}-\d{2}\][^\[\n]{0,140}?(?:다\.|(?=\s\[)|$)/g) || [])];
        if (f.guess) note.push('등급별 배점이 뚜렷하지 않아 어림으로 넣었습니다. 배점을 꼭 확인해 주세요.');
        if (f.lost.length) note.push('기본점수·미응시·합계 줄은 평가요소에서 뺐습니다.');
        if (b.loose) note.push('PDF는 칸 정보가 없어 글자 위치로 짐작했습니다. 한글 원본을 넣으면 더 정확합니다.');
        got.push({ title, score: sc, cr, q: quests(ctx), std, note, src: g });
      });
    });
    if (!got.length) { const cr = bl.flatMap(b => b.p ? b.p.split('\n').map(line).filter(Boolean) : []); const q = quests(bl); if (cr.length) got.push({ title: '붙여넣은 기준', score: 1, cr, q, std: [], note: [], src: [] }); else if (q.length) return { got, q }; }
    got.sort((a, b) => b.score - a.score); got.forEach(x => { x.oral = x.score >= 6; });
    if (got.length === 1 && !got[0].q.length) got[0].q = quests(bl);
    return { got, q: quests(bl) };
  }
  const plain = bl => bl.map(b => b.p || b.tb.map(r => r.filter((x, i) => i === 0 || x !== r[i - 1]).map(flat).join(' | ')).join('\n')).join('\n');
  root.Plan = { read, html, text, find, plain, load };
})(window);
