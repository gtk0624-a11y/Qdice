/* 동의줍줍 · 명렬표 읽기. 붙여 넣은 글이나 엑셀 줄에서 학년, 반, 번호, 이름을 골라냅니다 */
const ROSTER = (() => {
  const num = s => { const m = /^\s*(\d{1,3})\s*(학년|반|번)?\s*$/.exec(s || ''); return m ? +m[1] : 0; };
  const isName = s => /^[가-힣]{2,6}$/.test((s || '').replace(/\s/g, '')) && !/^(이름|성명|학생명?|번호|학년|성별|남자?|여자?|비고|담임|합계|소계)$/.test((s || '').replace(/\s/g, '')) || /^[A-Za-z][A-Za-z .'-]{2,29}$/.test((s || '').trim());
  /* rows: [[칸…]…], def: {g, c} 글에 학년·반이 없을 때 쓸 값 → {list:[{g,c,n,nm,t 보호자 번호}], bad:[읽지 못한 줄]} */
  function rows(R, def = {}) {
    let col = null; const list = [], bad = [];
    let g = def.g || 0, c = def.c || 0;
    R.forEach(r => {
      r = r.map(x => String(x ?? '').trim()); if (!r.some(Boolean)) return;
      /* 보호자 번호: 제목 줄이 있으면 그 칸, 없으면 줄의 마지막 휴대전화 번호 */
      let tel = col && col.t >= 0 ? telOf(r[col.t]) : ''; r = r.map(x => { const q = /^[\d\s.+()-]{9,17}$/.test(x) && telOf(x); if (q && !(col && col.t >= 0)) tel = q; return q ? '' : x; });
      const t = r.filter(Boolean).join(' '); if (!t) return;
      const f = re => r.findIndex(x => re.test(x.replace(/\s/g, ''))), hn = f(/^(이름|성명|학생명|학생이름)$/);
      if (hn >= 0) { col = { nm: hn, g: f(/^학년$/), c: f(/^(반|학급|반명)$/), n: f(/^(번호|번|출석번호)$/), id: f(/^(학번|학적번호)$/), t: Math.max(f(/(보호자|학부모|부모|모친|부친).*(전화|연락|휴대|번호)/), -1) }; if (col.t < 0) col.t = f(/^(?!학생).*(전화|연락처|휴대)/); return; }
      const cap = /^\D{0,20}(\d)\s*학년\s*(\d{1,2})\s*반/.exec(t); if (cap && !r.some(isName)) { g = +cap[1]; c = +cap[2]; return; }
      let o = {};
      if (col && isName(r[col.nm])) { o.nm = r[col.nm]; o.g = col.g >= 0 ? num(r[col.g]) : 0; o.c = col.c >= 0 ? num(r[col.c]) : 0; o.n = col.n >= 0 ? num(r[col.n]) : 0; if (col.id >= 0) sid(r[col.id], o); }
      else {
        const k = r.findIndex(isName); if (k < 0) { if (/[가-힣A-Za-z]/.test(t) && t.length < 60 && !/명렬|명단|학년도|합계/.test(t)) bad.push(t); return; } o.nm = r[k];
        const cc = /(\d)\s*(?:학년|-)\s*(\d{1,2})\s*반?/.exec(t.replace(o.nm, '')), all = r.slice(0, k).flatMap(x => x.match(/\d+/g) || []).map(Number), after = r.slice(k + 1).filter(x => /^\d{1,2}$/.test(x)).map(Number), a = all.length ? all : after;
        if (a.length === 1 && a[0] > 999) sid(String(a[0]), o); else if (a.length >= 3) { const z = a.slice(-3); [o.g, o.c, o.n] = z; } else if (cc && a.length === 2) { o.g = +cc[1]; o.c = +cc[2]; } else if (a.length === 2) { if (g) { o.c = a[0]; o.n = a[1]; } else { o.g = a[0]; o.c = a[1]; } } else if (a.length === 1) o.n = a[0];
      }
      o.nm = /[가-힣]/.test(o.nm) ? o.nm.replace(/\s/g, '') : o.nm.trim(); o.g = o.g || g; o.c = o.c || c; o.n = o.n || 0; if (tel) o.t = tel; list.push(o);
    });
    const cnt = {}; list.forEach(o => { const k = o.g + '-' + o.c; cnt[k] = cnt[k] || new Set(list.filter(x => x.g === o.g && x.c === o.c && x.n).map(x => x.n)); if (!o.n) { let n = 1; while (cnt[k].has(n)) n++; o.n = n; cnt[k].add(n); } });
    const seen = new Set(); return { list: list.filter(o => { const k = [o.g, o.c, o.n, o.nm].join(); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.g - b.g || a.c - b.c || a.n - b.n), bad };
  }
  /* 학번: 20315 → 2학년 3반 15번, 2315 → 2-3-15 */
  function sid(s, o) { const m = /^(\d)(\d{1,2})(\d{2})$/.exec(String(s).replace(/\D/g, '')); if (m) { o.g = +m[1]; o.c = +m[2]; o.n = +m[3]; } }
  const text = (t, def) => rows(t.replace(/\r/g, '').replace(/(^|[^\d])(01\d)[ .-]?(\d{3,4})[ .-]?(\d{4})(?!\d)/gm, '$1$2$3$4').split('\n').map(l => /\t/.test(l) ? l.split('\t') : l.split(/\s*[,|]\s*|\s+/)), def);
  async function file(f, def) {
    if (/\.(csv|txt)$/i.test(f.name)) { const b = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('euc-kr').decode(b); } return text(t, def); }
    await need('../gyomu/lib/xlsx.full.min.js', () => window.XLSX); const w = XLSX.read(await f.arrayBuffer(), { type: 'array' }), out = { list: [], bad: [] };
    w.SheetNames.forEach(n => { const m = /(\d)\s*(?:학년|-)\s*(\d{1,2})/.exec(n), r = rows(XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, raw: false, defval: '' }), m ? { g: +m[1], c: +m[2] } : def); out.list.push(...r.list); out.bad.push(...r.bad); });
    return out;
  }
  return { text, file, rows };
})();
