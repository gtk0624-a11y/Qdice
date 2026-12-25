/* 모두통신문 · 종이 만들기
   원본 가정통신문(한글, PDF, 워드)을 모양 그대로 띄우고 그 위에 QR을 얹어 인쇄합니다.
   PAPER.put(id, File) / del(id)      원본을 이 기기(IndexedDB)에 보관
   PAPER.mount(el, o)                 미리보기와 인쇄 단추. o = { doc, svg, names, keep, toast }
   doc.qp = { pg, x, y, q, sh, fit }  QR 자리(mm). q는 QR 한 변, sh는 모양, v는 판(2: 휴대폰이 잘 읽게 크게), fit은 't'·'b'면 통신문을 줄여 위·아래에 자리를 냄 */
const PAPER = (() => {
  'use strict';
  const MM = 96 / 25.4, EDGE = 7, CDN = 'https://cdn.jsdelivr.net/npm/';
  const WASM = [CDN + '@rhwp/core@0.9.3/rhwp_bg.wasm', 'sha384-ajWrnmmElY1MrRpKcTtQiDB+i7pCFxiZk2hSu3sDg/EXMNMtqhPljz/SzyAoAlXh'];
  const HERE = document.currentScript.src.replace(/[^/]*$/, ''); /* 다른 앱(동의줍줍)에서 불러 써도 부품을 찾게 */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const need = (src, has) => has() ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('파일을 그리는 부품을 받지 못했습니다. 인터넷 연결을 확인해 주세요.')); document.head.appendChild(s); });

  /* ── 원본 보관: 이 기기 안에만 ── */
  const mem = {};
  const store = (mode, f) => new Promise((ok, no) => {
    const o = indexedDB.open('modu', 1); o.onupgradeneeded = () => o.result.createObjectStore('orig'); o.onerror = () => no(o.error);
    o.onsuccess = () => { const db = o.result, t = db.transaction('orig', mode), r = f(t.objectStore('orig')); t.oncomplete = () => { ok(r.result); db.close(); }; t.onerror = t.onabort = () => { no(t.error); db.close(); }; };
  });
  async function put(id, f) { const v = { name: f.name, buf: await f.arrayBuffer() }; mem[id] = v; drop(id); try { await store('readwrite', s => s.put(v, id)); } catch (e) { } }
  async function get(id) { if (mem[id]) return mem[id]; try { return mem[id] = await store('readonly', s => s.get(id)); } catch (e) { } }
  async function del(id) { delete mem[id]; drop(id); try { await store('readwrite', s => s.delete(id)); } catch (e) { } }

  /* ── 파일을 쪽으로: { n, size(i) → {w,h}(mm), page(i) → {url} 또는 {html} } ── */
  let rh;
  function rhwp() {
    return rh || (rh = (async () => {
      const g = document.createElement('canvas').getContext('2d'); let last = '';
      globalThis.measureTextWidth = (font, t) => { font = emoji(font); if (font !== last) { g.font = font; last = font; } return g.measureText(t).width; };
      const m = await import('./lib/rhwp.js'); await m.default({ module_or_path: fetch(WASM[0], { integrity: WASM[1] }) }); return m;
    })().catch(e => { rh = null; throw e; }));
  }
  /* 그림글자 글꼴에 숫자가 들어 있어, 우리 글꼴이 없는 기기에서 숫자가 넓게 나옵니다. 맨 뒤로 보냅니다. */
  const emoji = s => s.replace(/((?:,\s*(?:"|'|&apos;|&quot;)(?:Segoe UI Emoji|Noto Emoji|Noto Color Emoji)(?:"|'|&apos;|&quot;))+)\s*,\s*(sans-serif|serif|monospace)/g, ',$2$1');
  async function hwp(buf) {
    const m = await rhwp(), d = new m.HwpDocument(new Uint8Array(buf)), n = d.pageCount(), memo = {};
    if (!n) throw new Error('빈 파일');
    const size = i => { const p = JSON.parse(d.getPageInfo(i)); return { w: p.width / MM, h: p.height / MM }; };
    return { n, size, page: async i => memo[i] || (memo[i] = { url: URL.createObjectURL(new Blob([emoji(d.renderPageSvg(i))], { type: 'image/svg+xml' })) }), free() { d.free(); Object.values(memo).forEach(p => URL.revokeObjectURL(p.url)); } };
  }
  async function pdf(buf) {
    await need(HERE + '../gyomu/lib/pdf.min.js', () => window.pdfjsLib); pdfjsLib.GlobalWorkerOptions.workerSrc = HERE + '../gyomu/lib/pdf.worker.min.js';
    const d = await pdfjsLib.getDocument({ data: buf.slice(0), cMapUrl: CDN + 'pdfjs-dist@3.11.174/cmaps/', cMapPacked: true, standardFontDataUrl: CDN + 'pdfjs-dist@3.11.174/standard_fonts/' }).promise, S = [], memo = {};
    for (let i = 1; i <= d.numPages; i++) { const v = (await d.getPage(i)).getViewport({ scale: 1 }); S.push({ w: v.width / 72 * 25.4, h: v.height / 72 * 25.4 }); }
    return {
      n: d.numPages, size: i => S[i], page: i => memo[i] || (memo[i] = (async () => {
        const p = await d.getPage(i + 1), v = p.getViewport({ scale: Math.min(250 / 72, 4200 / (Math.max(S[i].w, S[i].h) / 25.4 * 72)) }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
        await p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: v, intent: 'print' }).promise;
        const b = await new Promise(r => c.toBlob(r, 'image/png')); c.width = 0; return { url: URL.createObjectURL(b) };
      })()), free() { Object.values(memo).forEach(q => q.then(p => URL.revokeObjectURL(p.url), () => { })); d.destroy(); }
    };
  }
  async function word(buf) {
    await need(HERE + 'lib/jszip.min.js', () => window.JSZip); await need(HERE + 'lib/docx-preview.min.js', () => window.docx);
    const st = document.createElement('div'), box = document.createElement('div');
    await window.docx.renderAsync(buf, box, st, { inWrapper: false, ignoreLastRenderedPageBreak: false, renderAltChunks: false, useBase64URL: true });
    const css = [...st.querySelectorAll('style'), ...box.querySelectorAll(':scope>style')].map(s => s.outerHTML).join('');
    return flow(css + '<style>section.docx{box-shadow:none!important;margin:0!important}</style>', [...box.querySelectorAll('section.docx')]);
  }
  /* 파일 없이 글만 붙여 넣은 통신문: 학교에서 쓰는 머리표 모양으로 */
  function letter(d) {
    const css = `<style>section{width:210mm;padding:16mm 18mm;background:#fff;color:#111;font:11pt/1.75 "Malgun Gothic","맑은 고딕","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere;box-sizing:border-box}
    table{border-collapse:collapse;width:100%}.hd td{border:.35mm solid #222;text-align:center;padding:2.5mm 3mm}.hd .a{font-size:20pt;letter-spacing:.35em;text-indent:.35em;line-height:1.4}.hd .s{width:42mm;font-size:12pt;font-weight:700}.hd .t{font-size:14pt;font-weight:700}
    .bd{padding-top:6mm}p{margin:0 0 1.6mm}.tb{margin:2mm 0 3mm}.tb td{border:.25mm solid #444;padding:1.2mm 2.5mm;font-size:10.5pt}.cut{border-top:.3mm dashed #555;margin:7mm 0 5mm}</style>`;
    const st = (d.st || []).filter(s => !/^[-–\s_=✂·.]*절\s*취\s*선[-–\s_=✂·.]*$/.test(s));
    const el = document.createElement('div'); el.innerHTML = `<section><table class="hd"><tr>${d.sc ? `<td class="s">${esc(d.sc)}</td>` : ''}<td class="a">가정통신문</td></tr><tr><td class="t" colspan="2">${esc(d.ti)}</td></tr></table><div class="bd">${d.b.map(b => b.r ? `<table class="tb">${b.r.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>` : `<p>${esc(b.s)}</p>`).join('')}</div>${st.length ? `<div class="cut"></div>${st.map(s => `<p>${esc(s)}</p>`).join('')}` : ''}</section>`;
    return flow(css, [...el.children]);
  }
  /* 길게 흐르는 글을 줄 사이에서 끊어 A4 쪽으로 */
  async function flow(css, secs) {
    const P = []; if (!secs.length) throw new Error('빈 파일');
    for (const s of secs) {
      const h = stage(css + s.outerHTML), el = h.root.querySelector('section'); await ready(h.root);
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el), W = r.width, A4 = Math.abs(W - 210 * MM) < 12 ? 297 * MM : W > 280 * MM ? 210 * MM : Math.max(parseFloat(cs.minHeight) || 0, W * 1.414), H = Math.min(A4, 420 * MM), a = parseFloat(cs.paddingTop), z = parseFloat(cs.paddingBottom);
      const add = (off, top, hh) => P.push({ w: W / MM, h: H / MM, html: `${css}<style>:host{overflow:hidden}.w{position:absolute;left:0;top:${top}px;width:${W}px;height:${hh}px;overflow:hidden}.w>div{margin-top:${-off}px}</style><div class="w"><div>${s.outerHTML}</div></div>` });
      if (el.scrollHeight <= H + 4) add(0, 0, H);
      else {
        const bs = [...el.querySelectorAll('p,tr,li,h1,h2,h3,h4,img')].filter(x => !x.closest('footer')).map(x => { const q = x.getBoundingClientRect(); return [q.top - r.top, q.bottom - r.top]; }).filter(q => q[1] > q[0]), end = Math.max(...bs.map(q => q[1]));
        let off = 0; while (off < end - 2 && P.length < 60) { const first = off === 0, lim = off + (first ? H - z : H - a - z); let cut = 0; bs.forEach(([, b]) => { if (b <= lim && b > off + 40 && !bs.some(q => q[0] < b - 1 && q[1] > b + 1)) cut = Math.max(cut, b); }); if (!cut) cut = lim; if (end <= lim) cut = end; add(off, first ? 0 : a, cut - off + 1); off = cut; }
      }
      h.remove();
    }
    return { n: P.length, size: i => P[i], page: async i => P[i], free() { } };
  }
  function stage(html) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden'; d.root = d.attachShadow({ mode: 'open' }); d.root.innerHTML = '<style>:host{all:initial}</style>' + html; document.body.appendChild(d); return d; }
  const ready = root => Promise.all([...root.querySelectorAll('img')].map(i => i.decode().catch(() => { })));

  const OPEN = {}, drop = id => { const o = OPEN[id]; delete OPEN[id]; if (o) o.then(x => x.free(), () => { }); };
  /* 원본이 없거나 못 그리면 글만으로 만든 종이(bad에 까닭) */
  async function open(doc) {
    const f = await get(doc.id); if (!f) return Object.assign(await letter(doc), { plain: 1 });
    if (!OPEN[doc.id]) OPEN[doc.id] = (async () => { const h = new Uint8Array(f.buf.slice(0, 4)); if (h[0] === 0x25) return pdf(f.buf); if (h[0] === 0x50 && /\.docx$/i.test(f.name)) return word(f.buf); return hwp(f.buf); })();
    try { const p = await OPEN[doc.id]; p.name = f.name; return p; } catch (e) { console.warn('원본 그리기:', e); delete OPEN[doc.id]; return Object.assign(await letter(doc), { plain: 1, bad: 1 }); }
  }

  /* ── 한 장 그리기 ── */
  const BOX = { w: '가로형', t: '세로형', q: 'QR만' }, TXT = 'QR을 찍으면 다른 나라 말로 읽을 수 있습니다';
  const dim = (sh, q) => sh === 'w' ? { w: q * 2.45 + 3, h: q + 2 } : sh === 't' ? { w: q + 6, h: q * 1.42 + 3 } : { w: q + 2, h: q + 2 };
  const fz = {};
  function boxHtml(p, svg, names) {
    const { w, h } = dim(p.sh, p.q), k = p.sh + p.q + names.join();
    const mk = f => `<div class="qi" style="width:${p.q}mm;height:${p.q}mm">${svg}</div>${p.sh === 'q' ? '' : `<div class="qx" style="font-size:${f}mm"><b>${TXT}</b><span>${names.map(n => `<i>${esc(n)}</i>`).join(' ')}</span></div>`}`;
    if (!fz[k] && p.sh !== 'q') { const d = document.createElement('div'); document.body.appendChild(d); d.className = 'qb ' + p.sh; d.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}mm;height:${h}mm`; let f = p.sh === 'w' ? 3.9 : 3.1; for (; f > 1.6; f -= .1) { d.innerHTML = mk(f); const x = d.lastChild; if (x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1) break; } fz[k] = f; d.remove(); }
    return `<div class="qb ${p.sh}" style="left:${p.x}mm;top:${p.y}mm;width:${w}mm;height:${h}mm">${mk(fz[k])}</div>`;
  }
  const lay = (el, pg, sz, tf) => { el.innerHTML = `<div class="pg" style="${tf || ''}">${pg.url ? `<img src="${pg.url}" alt="" style="width:${sz.w}mm;height:${sz.h}mm">` : ''}</div>`; if (pg.html) el.firstChild.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{all:initial;display:block;position:absolute;inset:0;transform-origin:0 0;${tf || ''}}</style>` + pg.html; };

  /* 글자와 그림이 있는 곳을 1mm 칸으로 표시 */
  async function ink(pg, sz) {
    const W = Math.floor(sz.w), H = Math.floor(sz.h), m = new Uint8Array(W * H);
    if (pg.url) {
      const z = 3, im = new Image(); im.src = pg.url; await im.decode(); const c = document.createElement('canvas'); c.width = W * z; c.height = H * z; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, sz.w * z, sz.h * z);
      const d = g.getImageData(0, 0, c.width, c.height).data; for (let y = 0; y < H * z; y++) for (let x = 0; x < W * z; x++) { const i = (y * W * z + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 700) m[(y / z | 0) * W + (x / z | 0)] = 1; }
    } else {
      const e = document.createElement('div'); e.style.cssText = `position:fixed;left:-9999px;top:0;width:${sz.w}mm;height:${sz.h}mm`; document.body.appendChild(e); lay(e, pg, sz); const r = e.getBoundingClientRect(), root = e.firstChild.shadowRoot; await ready(root); const clip = root.querySelector('.w').getBoundingClientRect();
      const mark = q => { const t = Math.max(q.top, clip.top), b = Math.min(q.bottom, clip.bottom); if (b <= t || q.width < 1) return; for (let y = Math.max(0, (t - r.top) / MM | 0); y <= Math.min(H - 1, (b - r.top) / MM | 0); y++) for (let x = Math.max(0, (q.left - r.left) / MM | 0); x <= Math.min(W - 1, (q.right - r.left) / MM | 0); x++) m[y * W + x] = 1; };
      const tw = document.createTreeWalker(root.querySelector('.w'), NodeFilter.SHOW_TEXT); while (tw.nextNode()) { if (!tw.currentNode.data.trim() || /STYLE/i.test(tw.currentNode.parentNode.tagName)) continue; const g = document.createRange(); g.selectNodeContents(tw.currentNode); [...g.getClientRects()].forEach(mark); } root.querySelectorAll('img,svg,td,.cut').forEach(x => { const q = x.getBoundingClientRect(); mark(x.className === 'cut' ? { top: q.top, bottom: q.top + 2, left: q.left, right: q.right, width: q.width } : q); }); e.remove();
    }
    const S = new Int32Array((W + 1) * (H + 1)); let t = H, b = 0, e = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (m[y * W + x]) { t = Math.min(t, y); b = Math.max(b, y + 1); e = Math.max(e, x + 1); } S[(y + 1) * (W + 1) + x + 1] = m[y * W + x] + S[y * (W + 1) + x + 1] + S[(y + 1) * (W + 1) + x] - S[y * (W + 1) + x]; }
    const at = (x, y) => S[Math.max(0, Math.min(H, Math.round(y))) * (W + 1) + Math.max(0, Math.min(W, Math.round(x)))];
    return { t: Math.min(t, b), b, r: e || W - 18, n: (x, y, w, h) => at(x + w, y + h) - at(x, y + h) - at(x + w, y) + at(x, y) };
  }
  /* 빈자리 찾기. 절취선이 있으면 잘려 나가지 않게 위에서부터 */
  function find(I, sz, up) {
    for (const q of [34, 32, 30, 28]) for (const sh of ['w', 't']) {
      const { w, h } = dim(sh, q), ys = []; for (let y = EDGE; y + h <= sz.h - EDGE; y++) ys.push(y); if (!up) ys.reverse();
      const far = Math.floor(sz.w - EDGE - w), xs = [Math.min(far, I.r - w)]; for (let x = far; x >= EDGE; x--) xs.push(x);
      for (const y of ys) for (const x of xs) if (x >= EDGE && !I.n(x - 2, y - 2, w + 4, h + 4)) return { q, sh, x, y, fit: '', v: 2 };
    }
    return strip({ q: 30, v: 2, sh: 'w', fit: up ? 't' : 'b' }, sz, I);
  }
  function strip(p, sz, I) { const d = dim(p.sh, p.q); p.x = Math.min(sz.w - EDGE - d.w, sz.w / 2 + (I.r - sz.w / 2) * squeeze(p, I, sz).s - d.w); p.y = +(p.fit === 't' ? EDGE : sz.h - EDGE - d.h).toFixed(1); return p; }
  function squeeze(p, I, sz) {
    if (!p.fit) return { s: 1, x: 0, y: 0 }; const h = dim(p.sh, p.q).h + 3, room = sz.h - 2 * EDGE - h, s = Math.min(1, room / Math.max(1, I.b - I.t)), top = p.fit === 't' ? EDGE + h : Math.min(I.t, EDGE + room - (I.b - I.t) * s);
    return { s, x: sz.w * (1 - s) / 2, y: top - I.t * s };
  }
  const shrink = (p, I, sz) => { const { s, x, y } = squeeze(p, I, sz); return p.fit ? `transform:translate(${x.toFixed(2)}mm,${y.toFixed(2)}mm) scale(${s.toFixed(4)})` : ''; };

  /* ── 화면 ── */
  let run = 0;
  async function mount(el, o) {
    const me = ++run, d = o.doc, live = () => me === run && el.isConnected;
    el.innerHTML = '<h2>QR 넣은 가정통신문</h2><p class="mu" style="margin:0">가정통신문을 원본 모양 그대로 펼치는 중입니다. 한글 파일은 처음 한 번만 몇 초 걸립니다.</p>';
    const src = await open(d); if (!live()) return;
    let p = d.qp && d.qp.v === 2 && d.qp.pg < src.n ? d.qp : null, I, sz, pg, k = 1;
    const svg = o.svg;
    async function load(i) { pg = await src.page(i); sz = src.size(i); I = await ink(pg, sz); }
    async function toPage(i) { await load(i); p = { pg: i, ...find(I, sz, d.slip) }; }
    try { if (p) await load(p.pg); else await toPage(0); } catch (e) { if (live()) el.innerHTML = '<h2>QR 넣은 가정통신문</h2><p style="margin:0">미리보기를 만들지 못했습니다. 화면을 새로 고친 뒤 다시 열어 주세요.</p>'; return; }
    if (!live()) return;
    const note = src.bad ? '이 파일은 모양을 그대로 그리지 못해 글만으로 만들었습니다. 한글이나 워드에서 PDF로 저장한 파일을 넣으면 원본 모양 그대로 나옵니다.' : src.plain ? '글만 넣은 통신문이라 기본 모양으로 만들었습니다. 원본 파일을 넣으면 그 모양 그대로 나옵니다.' : '';
    el.innerHTML = `<h2>QR 넣은 가정통신문</h2><div class="pp"><div class="pv"><div class="sheet"></div></div><div class="pc">
      <button class="btn pri big wide" data-p="print">QR 넣은 가정통신문 인쇄</button><p class="mu sm">인쇄 창에서 「PDF로 저장」을 고르면 파일로도 남습니다.</p><p class="note ov" hidden>QR이 글자와 겹칩니다. 끌어서 빈 곳으로 옮기거나 아래 「자리 만들기」를 켜 주세요.</p>
      <p style="margin:0 0 12px">QR을 끌어서 원하는 곳에 놓으세요.</p>
      ${src.n > 1 ? `<h3>QR을 넣을 쪽</h3><div class="chips" style="margin-bottom:12px">${Array.from({ length: Math.min(src.n, 12) }, (_, i) => `<button class="chip" data-pg="${i}">${i + 1}쪽</button>`).join('')}</div>` : ''}
      <h3>모양</h3><div class="chips" style="margin-bottom:12px">${Object.keys(BOX).map(s => `<button class="chip" data-sh="${s}">${BOX[s]}</button>`).join('')}</div>
      <label class="f">크기<input type="range" min="24" max="50" step="1" data-q></label>
      <label class="chk"><input type="checkbox" data-fit>통신문을 조금 줄여 QR 자리 만들기</label>
      <div class="row" style="margin-top:8px"><button class="btn s" data-p="auto">빈자리 다시 찾기</button><button class="btn s" data-p="file">${src.plain ? '원본 파일 넣기' : '다른 파일로 바꾸기'}</button></div><input type="file" accept=".hwp,.hwpx,.docx,.pdf" hidden>
      ${note ? `<p class="note b" style="margin:12px 0 0">${note}</p>` : ''}</div></div>`;
    const $ = s => el.querySelector(s), sheet = $('.sheet'), pv = $('.pv');
    const size = () => { k = pv.clientWidth / (sz.w * MM); sheet.style.cssText = `width:${sz.w}mm;height:${sz.h}mm;transform:scale(${k})`; pv.style.height = sz.h * MM * k + 'px'; };
    const over = () => { const b = dim(p.sh, p.q); const { s, x, y } = squeeze(p, I, sz); $('.ov').hidden = !I.n((p.x + .5 - x) / s, (p.y + .5 - y) / s, (b.w - 1) / s, (b.h - 1) / s); };
    const clamp = () => { const b = dim(p.sh, p.q); p.x = Math.max(4, Math.min(sz.w - 4 - b.w, p.x)); p.y = Math.max(4, Math.min(sz.h - 4 - b.h, p.y)); };
    const keep = () => { p.x = +p.x.toFixed(1); p.y = +p.y.toFixed(1); d.qp = p; o.keep(); };
    function show() {
      clamp(); size(); lay(sheet, pg, sz, shrink(p, I, sz)); sheet.insertAdjacentHTML('beforeend', boxHtml(p, svg, o.names)); over();
      el.querySelectorAll('[data-pg]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pg === p.pg)); el.querySelectorAll('[data-sh]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sh === p.sh)); $('[data-q]').value = p.q; $('[data-fit]').checked = !!p.fit;
      const b = sheet.querySelector('.qb'); b.tabIndex = 0; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'QR 자리. 끌거나 화살표 키로 옮깁니다');
      const mv = () => { clamp(); b.style.left = p.x + 'mm'; b.style.top = p.y + 'mm'; over(); };
      b.onpointerdown = e => { e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); const x = e.clientX, y = e.clientY, a = p.x, c = p.y; b.onpointermove = v => { p.x = a + (v.clientX - x) / k / MM; p.y = c + (v.clientY - y) / k / MM; mv(); }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = b.onpointerup = b.onpointercancel = null; keep(); }; };
      b.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); p.x += m[0]; p.y += m[1]; mv(); keep(); } };
    }
    /* 모양이나 크기를 바꿔도 가운데는 그대로 */
    const reshape = f => { const a = dim(p.sh, p.q); f(); const b = dim(p.sh, p.q); if (p.fit) strip(p, sz, I); else { p.x += (a.w - b.w) / 2; p.y += (a.h - b.h) / 2; } show(); keep(); };
    show(); keep();
    if (mount.ro) mount.ro.disconnect(); mount.ro = new ResizeObserver(() => live() ? size() : mount.ro.disconnect()); mount.ro.observe(pv);
    $('[data-q]').oninput = e => reshape(() => p.q = +e.target.value);
    $('[data-fit]').onchange = e => { p.fit = e.target.checked ? (d.slip ? 't' : 'b') : ''; if (p.fit) strip(p, sz, I); show(); keep(); };
    $('input[type=file]').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (!/\.(hwp|hwpx|docx|pdf)$/i.test(f.name)) return o.toast('한글, 워드, PDF 파일을 골라 주세요'); await put(d.id, f); d.qp = null; mount(el, o); };
    el.onclick = async e => {
      const b = e.target.closest('[data-p],[data-pg],[data-sh]'); if (!b || !live()) return; const t = b.dataset;
      if (t.sh) return reshape(() => p.sh = t.sh);
      if (t.pg || t.p === 'auto') { await toPage(t.pg ? +t.pg : p.pg); if (live()) { show(); keep(); } return; }
      if (t.p === 'file') return $('input[type=file]').click();
      if (t.p === 'print') { b.disabled = true; const s = b.textContent; b.textContent = '인쇄 준비 중'; try { await printAll(src, p, I, svg, o.names); } catch (x) { o.toast('인쇄 준비를 마치지 못했습니다. 다시 눌러 주세요.'); } b.disabled = false; b.textContent = s; }
    };
  }
  async function printAll(src, p, I, svg, names) {
    const out = document.querySelector('#print'), z = src.size(0); out.innerHTML = `<style>@page{size:${z.w.toFixed(1)}mm ${z.h.toFixed(1)}mm;margin:0}</style>`; out.className = 'full';
    for (let i = 0; i < src.n; i++) {
      const s = src.size(i), v = document.createElement('div'), pg = await src.page(i); v.className = 'sheet'; v.style.cssText = `width:${s.w}mm;height:${(s.h - .4).toFixed(2)}mm`; lay(v, pg, s, i === p.pg ? shrink(p, I, s) : ''); if (i === p.pg) v.insertAdjacentHTML('beforeend', boxHtml(p, svg, names)); out.appendChild(v);
      const im = v.querySelector('img'); if (im) await im.decode(); else await ready(v.firstChild.shadowRoot);
    }
    addEventListener('afterprint', () => { out.className = ''; out.innerHTML = ''; }, { once: true });
    print();
  }
  /* kit: 동의줍줍(../dongui/)이 같은 방식으로 원본을 띄우고 빈자리를 찾을 때 씁니다 */
  return { put, del, mount, kit: { MM, get, open, ink, find, strip, squeeze, shrink, lay, dim, ready } };
})();
