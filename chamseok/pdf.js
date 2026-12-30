/* 참석줍줍 · 인쇄할 종이를 그대로 PDF 파일로. 바깥 부품 없이 이 기기 안에서만 만듭니다.
   화면 밖에 종이를 펼친 뒤 칸, 글자, 서명 그림의 자리를 읽어 캔버스에 옮기고, 쪽마다 그림 한 장으로 묶습니다 */
const PDF = (() => {
  const K = 2.4, clear = c => !c || c === 'transparent' || /, 0\)$/.test(c);
  function text(g, n, bx) {
    const cs = getComputedStyle(n.parentElement), r = document.createRange(), s = n.data; let line = '', L = null;
    const out = () => { if (line.trim()) { const m = g.measureText(line); g.fillText(line, L.left - bx.left, L.top - bx.top + (L.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent); } line = ''; L = null; };
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.color; g.textBaseline = 'alphabetic';
    for (let i = 0; i < s.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getClientRects()[0]; if (!q || !q.width) continue; if (L && Math.abs(q.top - L.top) > 3) out(); if (!L) L = q; line += /[ \t\r\n]/.test(s[i]) ? ' ' : s[i]; } out();
  }
  const pic = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg).replace('<svg ', '<svg width="900" height="900" ')); });
  async function paint(sh) {
    const bx = sh.getBoundingClientRect(), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(bx.width * K); c.height = Math.round(bx.height * K); g.scale(K, K); g.fillStyle = '#fff'; g.fillRect(0, 0, bx.width, bx.height);
    const w = document.createTreeWalker(sh, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) { text(g, n, bx); continue; }
      const q = n.getBoundingClientRect(), s = getComputedStyle(n), x = q.left - bx.left, y = q.top - bx.top;
      if (!clear(s.backgroundColor)) { g.fillStyle = s.backgroundColor; g.fillRect(x, y, q.width, q.height); }
      if (n.tagName === 'IMG' && n.naturalWidth) { const k = Math.min(q.width / n.naturalWidth, q.height / n.naturalHeight), a = n.naturalWidth * k, b = n.naturalHeight * k; g.drawImage(n, x + (q.width - a) / 2, y + (q.height - b) / 2, a, b); }
      if (n.tagName === 'svg') { g.imageSmoothingEnabled = false; g.drawImage(await pic(n), x, y, q.width, q.height); g.imageSmoothingEnabled = true; }
      if (n.tagName === 'DIV') [['Top', x, y, x + q.width, y], ['Bottom', x, y + q.height, x + q.width, y + q.height], ['Left', x, y, x, y + q.height], ['Right', x + q.width, y, x + q.width, y + q.height]].forEach(([k, a, b, c, d]) => { const w = parseFloat(s[`border${k}Width`]); if (!w || s[`border${k}Style`] === 'none') return; g.strokeStyle = s[`border${k}Color`]; g.lineWidth = w; g.setLineDash(s[`border${k}Style`] === 'dashed' ? [4, 3] : []); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([]); });
      if (/^T[HD]$/.test(n.tagName)) { g.strokeStyle = '#111'; g.lineWidth = .9; g.strokeRect(x, y, q.width, q.height); }
    }
    return c;
  }
  const jpg = c => new Promise((ok, no) => c.toBlob(async b => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error('PDF를 만들지 못했습니다. 다시 눌러 주세요.')), 'image/jpeg', .9));
  async function make(sheets) {
    const o = document.createElement('div'); o.style.cssText = 'position:fixed;left:-9999px;top:0'; o.setAttribute('aria-hidden', 'true'); document.body.appendChild(o);
    const E = new TextEncoder(), P = [], at = []; let len = 0; const add = x => { const b = typeof x === 'string' ? E.encode(x) : x; P.push(b); len += b.length; }, obj = (n, f) => { at[n] = len; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); };
    try {
      await document.fonts.ready; add('%PDF-1.4\n%\u00e2\u00e3\n'); const N = sheets.length;
      obj(1, () => add('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => add(`<</Type/Pages/Count ${N}/Kids[${sheets.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`));
      for (let i = 0; i < N; i++) {
        o.innerHTML = sheets[i]; await Promise.all([...o.querySelectorAll('img')].map(m => m.decode().catch(() => { }))); const c = await paint(o.firstElementChild), j = await jpg(c), n = 3 + i * 3, d = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
        obj(n, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`)); obj(n + 1, () => add(`<</Length ${d.length}>>stream\n${d}\nendstream`));
        obj(n + 2, () => { add(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); add(j); add('\nendstream'); }); c.width = c.height = 0;
      }
      const x = len; add(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
      return new Blob(P, { type: 'application/pdf' });
    } finally { o.remove(); }
  }
  return { make };
})();
