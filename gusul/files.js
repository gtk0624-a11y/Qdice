/* 엑셀(xlsx)·압축(zip)·녹음 줄이기(Opus) 부품. 바깥으로 아무것도 보내지 않습니다. */
(function (root) {
  'use strict';
  const T = new TextEncoder(), CT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files, type) {
    const P = [], C = []; let off = 0;
    files.forEach(f => {
      const n = T.encode(f.n), d = typeof f.d === 'string' ? T.encode(f.d) : f.d, k = crc(d), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x5A21, true); h.setUint32(14, k, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x5A21, true); c.setUint32(16, k, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
      P.push(new Uint8Array(h.buffer), n, d); C.push(new Uint8Array(c.buffer), n); off += 30 + n.length + d.length;
    });
    const cl = C.reduce((a, u) => a + u.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    return new Blob([...P, ...C, new Uint8Array(e.buffer)], { type });
  }
  const X = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = i => { let s = ''; for (i++; i; i = (i - 1) / 26 | 0) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  /* 시트: {n:이름, w:[열 너비], rows:[[칸…]], freeze:줄 수}  칸: 글 | 숫자 | {v,f:수식,s:모양}  모양: 0 보통, 1 제목줄, 2 큰 제목, 3 가운데, 4 줄바꿈 글, 5 굵은 숫자, 6 옅은 안내 */
  function xlsx(sheets) {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', O = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', K = 'http://schemas.openxmlformats.org/package/2006/';
    const sh = s => H + `<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0">${s.freeze ? `<pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${s.w.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => { if (c === null || c === undefined) return ''; const o = typeof c === 'object' ? c : { v: c }, st = o.s ?? (typeof o.v === 'number' ? 3 : 0), a = `r="${col(x)}${y + 1}" s="${st}"`; if (o.f) return `<c ${a}><f>${X(o.f)}</f><v>${o.v}</v></c>`; if (typeof o.v === 'number') return `<c ${a}><v>${o.v}</v></c>`; if (o.v === '' || o.v === undefined) return `<c ${a}/>`; return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`.replace('<sheetViews>', '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews>');
    const bd = '<border><left style="thin"><color rgb="FFB9C2BC"/></left><right style="thin"><color rgb="FFB9C2BC"/></right><top style="thin"><color rgb="FFB9C2BC"/></top><bottom style="thin"><color rgb="FFB9C2BC"/></bottom><diagonal/></border>';
    const xf = (f, l, b, al) => `<xf numFmtId="0" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment ${al}/></xf>`;
    const styles = H + `<styleSheet xmlns="${M}"><fonts count="4"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="15"/><name val="맑은 고딕"/></font><font><sz val="10"/><color rgb="FF66706A"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EAE5"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${bd}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${xf(0, 0, 1, 'vertical="center"')}${xf(1, 2, 1, 'horizontal="center" vertical="center" wrapText="1"')}${xf(2, 0, 0, 'vertical="center"')}${xf(0, 0, 1, 'horizontal="center" vertical="center"')}${xf(0, 0, 1, 'vertical="top" wrapText="1"')}${xf(1, 0, 1, 'horizontal="center" vertical="center"')}${xf(3, 0, 0, 'vertical="center"')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    return zip([
      { n: '[Content_Types].xml', d: H + `<Types xmlns="${K}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
      { n: '_rels/.rels', d: H + `<Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
      { n: 'xl/workbook.xml', d: H + `<workbook xmlns="${M}" xmlns:r="${O}"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.n.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>` },
      { n: 'xl/_rels/workbook.xml.rels', d: H + `<Relationships xmlns="${K}relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${O}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${O}/styles" Target="styles.xml"/></Relationships>` },
      { n: 'xl/styles.xml', d: styles }, ...sheets.map((s, i) => ({ n: `xl/worksheets/sheet${i + 1}.xml`, d: sh(s) }))
    ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  /* 소리 → 16kHz 한 채널 */
  async function pcm(blob) {
    const C = root.OfflineAudioContext || root.webkitOfflineAudioContext, b = await new C(1, 1, 16000).decodeAudioData(await blob.arrayBuffer());
    const x = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) x[i] += d[i] / b.numberOfChannels; } return x;
  }
  function wav(x) {
    const b = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); b.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, x.length * 2, true);
    for (let i = 0; i < x.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([b.buffer], { type: 'audio/wav' });
  }
  /* 올린 파일을 분당 약 0.2MB로 줄임(Ogg Opus). 지원하지 않는 브라우저에서는 null */
  async function shrink(x) {
    if (typeof AudioEncoder === 'undefined') return null; const cfg = { codec: 'opus', sampleRate: 16000, numberOfChannels: 1, bitrate: 28000 };
    try { if (!(await AudioEncoder.isConfigSupported(cfg)).supported) return null; } catch (e) { return null; }
    const pk = []; let bad = null; const en = new AudioEncoder({ output: c => { const u = new Uint8Array(c.byteLength); c.copyTo(u); pk.push([u, Math.round((c.duration || 20000) * 0.048)]); }, error: e => { bad = e; } }); en.configure(cfg);
    for (let i = 0; i < x.length && !bad; i += 16000) { const d = x.slice(i, i + 16000), a = new AudioData({ format: 'f32', sampleRate: 16000, numberOfFrames: d.length, numberOfChannels: 1, timestamp: i / 16 * 1000, data: d }); en.encode(a); a.close(); if (en.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 5)); }
    try { await en.flush(); en.close(); } catch (e) { return null; } if (bad || !pk.length) return null;
    const OT = new Uint32Array(256); for (let i = 0; i < 256; i++) { let r = i << 24; for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; OT[i] = r >>> 0; }
    const out = []; let seq = 0; const page = (pks, gran, fl) => { const lace = []; pks.forEach(p => { let n = p.length; while (n >= 255) { lace.push(255); n -= 255; } lace.push(n); }); const u = new Uint8Array(27 + lace.length + pks.reduce((a, p) => a + p.length, 0)), v = new DataView(u.buffer); u.set([79, 103, 103, 83, 0, fl]); v.setUint32(6, gran >>> 0, true); v.setUint32(10, Math.floor(gran / 4294967296), true); v.setUint32(14, 0x646F6469, true); v.setUint32(18, seq++, true); u[26] = lace.length; u.set(lace, 27); let o = 27 + lace.length; pks.forEach(p => { u.set(p, o); o += p.length; }); let c = 0; for (let i = 0; i < u.length; i++) c = ((c << 8) ^ OT[((c >>> 24) ^ u[i]) & 255]) >>> 0; v.setUint32(22, c, true); out.push(u); };
    const hd = new Uint8Array(19), hv = new DataView(hd.buffer); hd.set(T.encode('OpusHead')); hd[8] = 1; hd[9] = 1; hv.setUint16(10, 312, true); hv.setUint32(12, 16000, true); page([hd], 0, 2);
    const tg = new Uint8Array(20), tv = new DataView(tg.buffer); tg.set(T.encode('OpusTags')); tv.setUint32(8, 4, true); tg.set(T.encode('dodi'), 12); page([tg], 0, 0);
    let g = 0; for (let i = 0; i < pk.length; i += 40) { const s = pk.slice(i, i + 40); g += s.reduce((a, p) => a + p[1], 0); page(s.map(p => p[0]), g, i + 40 >= pk.length ? 4 : 0); }
    return new Blob(out, { type: 'audio/ogg' });
  }
  root.Files = { zip, xlsx, pcm, wav, shrink };
})(window);
