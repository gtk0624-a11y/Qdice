/* 동의줍줍 · 명렬표 읽기. 붙여 넣은 글이나 엑셀 줄에서 학년, 반, 번호, 이름, 보호자 번호를 골라냅니다.
   제목 줄(2027학년도 1학년 1반 명렬표), 담임 줄, 두 단 표, 합친 칸, 1-1 같은 반 표기, 전출 표시를 알아봅니다. */
const ROSTER = (() => {
  const sq = s => String(s ?? '').replace(/\s/g, '');
  const num = s => { const m = /^\s*0*(\d{1,3})\s*(학년|반|번)?\s*$/.exec(s || ''); return m ? +m[1] : 0; };
  const NOT = /^(이름|성명|학생명?|번호|학년|성별|남자?|여자?|비고|담임|합계|소계|명렬표?|명단|명부|출석부|전입생?|전출생?|휴학생?|자퇴|유예|면제|보호자|학부모|연락처|전화번호|휴대전화|휴대폰|모바일|생년월일|주소|선생님?|교사)$/, GONE = /^(전출|자퇴|퇴학|유예|휴학|제적)/;
  const isName = s => /^[가-힣]{2,6}$/.test(sq(s)) && !NOT.test(sq(s)) || /^[A-Za-z][A-Za-z .'-]{2,29}$/.test((s || '').trim());
  /* 학번: 20315 → 2학년 3반 15번, 2315 → 2-3-15 */
  const sid = (s, o) => { const m = /^(\d)(\d{1,2})(\d{2})$/.exec(String(s).replace(/\D/g, '')); if (m) { o.g = +m[1]; o.c = +m[2]; o.n = +m[3]; } };
  /* 1-1, 1/1, 1학년 1반 → 학년과 반 */
  const both = s => { const m = /^\s*(\d)\s*(?:학년|[-/.])\s*(\d{1,2})\s*반?\s*$/.exec(s || ''); return m ? [+m[1], +m[2]] : null; };
  /* 제목 줄에서 칸 자리를 찾습니다. 이름 칸이 여럿이면(두 단 표) 덩어리로 나눕니다 */
  function heads(r) {
    const h = r.map(sq), nm = h.flatMap((x, i) => /^(이름|성명|학생명|학생이름|학생성명)$/.test(x) ? [i] : []); if (!nm.length) return null;
    const lead = /^(학년|반|학급|반명|학년반|학년\/반|학년-반|번호|번|출석번호|학번|학적번호)$/; let a = 0;
    return nm.map((k, i) => {
      let z = h.length; if (i < nm.length - 1) { z = nm[i + 1]; for (let j = k + 1; j < nm[i + 1]; j++) if (lead.test(h[j])) { z = j; break; } }
      const f = re => { for (let j = a; j < z; j++) if (re.test(h[j])) return j; return -1; }, all = re => { const L = []; for (let j = a; j < z; j++) if (re.test(h[j])) L.push(j); return L; };
      const P = all(/(보호자|학부모|부모|모친|부친|어머니|아버지|^부|^모)\S*(전화|연락|휴대|핸드폰|번호)/), o = { nm: k, g: f(/^학년$/), c: f(/^(반|학급|반명|학년반|학년\/반|학년-반)$/), n: f(/^(번호|번|출석번호)$/), id: f(/^(학번|학적번호)$/), t: P.length ? P : all(/^(?!학생).*(전화|연락처|휴대|핸드폰)/) }; a = z; return o;
    });
  }
  /* rows: [[칸…]…], def: {g, c} 글에 학년·반이 없을 때 쓸 값 → {list:[{g,c,n,nm,t 보호자 번호}], bad:[알려 줄 것]} */
  function rows(R, def = {}) {
    let col = null, g = def.g || 0, c = def.c || 0; const list = [], bad = [];
    const add = (o, tel, gone) => { o.nm = /[가-힣]/.test(o.nm) ? sq(o.nm) : o.nm.trim(); if (gone) return bad.push(`${o.nm}: 「${gone}」으로 적혀 있어 뺐습니다`); o.g = o.g || g; o.c = o.c || c; o.n = o.n || 0; if (tel) o.t = tel; list.push(o); };
    R.forEach(r => {
      r = r.map(x => String(x ?? '').trim()); const t = r.filter(Boolean).join(' '); if (!t) return;
      const hd = heads(r); if (hd) { col = hd; return; }
      const u = t.replace(/20\d\d\s*(학년도|년)?/g, ' '), cap = /(\d)\s*학년\s*(\d{1,2})\s*반/.exec(u) || (/명렬|명단|명부|출석부/.test(u) && /(\d)\s*-\s*(\d{1,2})/.exec(u));
      if (cap) { const rest = u.replace(cap[0], ''); if (/명렬|명단|명부|출석부|담임/.test(rest) || !/[가-힣A-Za-z\d]/.test(rest)) { g = +cap[1]; c = +cap[2]; return; } }
      if (/^\D{0,4}(담임|부담임|교사|작성|출력|인쇄|재적|총원|총\s|합계|소계|남\s*\d|여\s*\d)/.test(u.trim()) || /명렬|명단|명부|출석부/.test(u)) return;
      const gone = r.map(sq).find(x => GONE.test(x) && x.length < 9);
      if (col && col.some(k => isName(r[k.nm]))) {
        col.forEach(k => {
          if (!isName(r[k.nm])) return; const o = { nm: r[k.nm] }, tl = k.t.map(i => telOf(r[i])).find(Boolean) || '';
          /* 합친 칸은 첫 줄에만 값이 있어, 비어 있으면 바로 위 값을 이어 씁니다 */
          if (k.g >= 0 && num(r[k.g])) g = num(r[k.g]); if (k.c >= 0) { const b = both(r[k.c]); if (b) [g, c] = b; else if (num(r[k.c])) c = num(r[k.c]); }
          if (k.n >= 0) { if (/^\d{4,5}$/.test(sq(r[k.n]))) sid(r[k.n], o); else o.n = num(r[k.n]); } if (k.id >= 0) sid(r[k.id], o); add(o, tl, gone);
        }); return;
      }
      let tel = ''; r = r.map(x => { const q = /^[\d\s.+()-]{9,17}$/.test(x) && telOf(x); if (q) tel = tel || q; return q ? '' : x; });
      const k = r.findIndex(isName); if (k < 0) { if (/[가-힣A-Za-z]/.test(t) && /\d/.test(t) && t.length < 60) bad.push(t); return; }
      const o = { nm: r[k] }, cc = /(\d)\s*(?:학년|-)\s*(\d{1,2})\s*반?/.exec(r.join(' ').replace(o.nm, '')), all = r.slice(0, k).flatMap(x => x.match(/\d+/g) || []).map(Number), after = r.slice(k + 1).filter(x => /^\d{1,2}$/.test(x)).map(Number), a = all.length ? all : after;
      if (a.length === 1 && a[0] > 999) sid(String(a[0]), o); else if (a.length >= 3) { [o.g, o.c, o.n] = a.slice(-3); } else if (cc && a.length === 2) { o.g = +cc[1]; o.c = +cc[2]; } else if (a.length === 2) { if (g) { o.c = a[0]; o.n = a[1]; } else { o.g = a[0]; o.c = a[1]; } } else if (a.length === 1) o.n = a[0];
      add(o, tel, gone);
    });
    return tidy(list, bad);
  }
  /* 겹친 줄을 빼고, 번호가 없으면 붙이고, 이상한 곳을 알려 줍니다 */
  function tidy(L, bad) {
    const seen = new Map(), list = []; L.forEach(o => { const k = [o.g, o.c, o.n, o.nm].join(), w = seen.get(k); if (w && o.n) { if (o.t && !w.t) w.t = o.t; return; } seen.set(k, o); list.push(o); });
    const by = {}; list.forEach(o => { const k = o.g + '-' + o.c; (by[k] = by[k] || []).push(o); });
    for (const k in by) { const used = new Set(by[k].map(o => o.n).filter(Boolean)); by[k].forEach(o => { if (!o.n) { let n = 1; while (used.has(n)) n++; o.n = n; used.add(n); } }); const m = {}; by[k].forEach(o => { if (m[o.n]) bad.push(`${k.replace('-', '학년 ')}반 ${o.n}번이 두 명입니다: ${m[o.n]}, ${o.nm}`); m[o.n] = o.nm; }); }
    const no = list.filter(o => !o.c).length; if (no) bad.unshift(`학년과 반을 찾지 못한 학생이 ${no}명 있습니다. 「학년이 안 적혀 있으면」 칸에 적고 다시 넣어 주세요.`);
    return { list: list.sort((a, b) => a.g - b.g || a.c - b.c || a.n - b.n), bad };
  }
  /* 띄어쓰기로 나눈 줄에서는 「김 산」처럼 띄어 쓴 이름을 붙입니다 */
  const cut = l => { const L = l.trim().split(/\s*[,|]\s*|\s+/), out = []; for (const x of L) { const p = out[out.length - 1]; if (/^[가-힣]$/.test(x) && p && /^[가-힣]{1,3}$/.test(p) && !NOT.test(p) && !/^[남여]$/.test(x)) out[out.length - 1] = p + x; else out.push(x); } return out; };
  const text = (t, def) => rows(t.replace(/\r/g, '').replace(/(^|[^\d])(01\d)[ .-]?(\d{3,4})[ .-]?(\d{4})(?!\d)/gm, '$1$2$3$4').split('\n').map(l => /\t/.test(l) ? l.split('\t') : cut(l)), def);
  async function file(f, def) {
    if (/\.(csv|txt)$/i.test(f.name)) { const b = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('euc-kr').decode(b); } return /^[^\n\t]*,/.test(t) ? rows(t.replace(/\r/g, '').split('\n').map(l => l.split(',').map(x => x.replace(/^\s*"|"\s*$/g, ''))), def) : text(t, def); }
    await need('../gyomu/lib/xlsx.full.min.js', () => window.XLSX); const w = XLSX.read(await f.arrayBuffer(), { type: 'array' }), L = [], bad = [];
    w.SheetNames.forEach(n => { const m = /(\d)\s*(?:학년|-)\s*(\d{1,2})/.exec(n), r = rows(XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, raw: false, defval: '' }), m ? { g: +m[1], c: +m[2] } : def); L.push(...r.list); bad.push(...r.bad.filter(x => !/^학년과 반을/.test(x))); });
    return tidy(L, [...new Set(bad)]);
  }
  return { text, file, rows };
})();
