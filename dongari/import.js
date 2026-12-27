/* 동아리줍줍: 파일 끌어넣기. 명단과 출석부를 읽어 알맞은 곳에 넣는다. 파일은 이 기기 안에서만 읽는다. */
const FT = '.xlsx,.xls,.csv,.hwp,.hwpx,.docx,.pdf,.txt';
const dropBox = (t, s = '눌러서 고를 수도 있습니다. 엑셀, 한글, 워드, PDF') => `<label class="drop"><b>${t}</b><span>${s}</span><input type="file" data-c="file" accept="${FT}" aria-label="${t}"></label>`;
const flatC = s => String(s ?? '').replace(/\s+/g, ' ').trim(), tight = s => flatC(s).replace(/ /g, '');
const NOTN = /^(이름|성명|학생명?|부원명?|번호|연번|순번?|학년도?|학번|성별|남|여|남자|여자|비고|담임|담당교사|지도교사|합계|소계|총계|참석|출석|결석|지각|공결|출석률|시간|계|날짜|요일|회장|부회장|부장|부원|동아리명?|확인|서명|결재|교감|교장)$/;
const isNm = s => (/^[가-힣]{2,6}$/.test(tight(s)) && !NOTN.test(tight(s))) || /^[A-Za-z][A-Za-z .'-]{2,29}$/.test(flatC(s));
/* 출석부 표시 → 출결. 빈칸은 null, 모르는 표시는 undefined */
function markOf(s) { s = tight(s); if (!s) return null; if (/^(공결?|공가|인정|출석인정|인정결석?|◎)$/.test(s)) return 3; if (/^(지각?|조퇴?|△|▲|▵)$/.test(s)) return 2; if (/^(결석?|병결?|무단|미인정|불참|\/|\\|[Xx×✕╳╱Ⅹ⨯✗])$/.test(s)) return 1; if (/^(출석?|참석?|[○◯〇Oo0ㅇ●⭕✓✔√Vv1])$/.test(s)) return 0; }
/* 학년도에 맞춰 날짜로. 3월~12월은 그해, 1·2월은 다음 해 */
const mkD = (m, d, y) => { m = +m; d = +d; if (m < 1 || m > 12 || d < 1 || d > 31) return ''; y = y ? (+y < 100 ? 2000 + +y : +y) : T.meta.yr + (m < 3 ? 1 : 0); const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 ? `${y}-${pad(m)}-${pad(d)}` : ''; };
const dayW = '(?:\\s*\\(?[월화수목금토일](?:요일)?\\)?)?', DR = new RegExp(`^(?:(\\d{4}|\\d{2})\\s*[.\\-/년]\\s*)?(\\d{1,2})\\s*[.\\-/월]\\s*(\\d{1,2})\\s*[.일]?${dayW}(?:\\s.*)?$`), NR = new RegExp(`^(\\d{1,2})\\s*일?${dayW}$`);
const dOf = s => { const m = flatC(s).match(DR); return m ? mkD(m[2], m[3], m[1]) : ''; };

const rosOf = l => { const k = readRoster(l).ok[0]; return k && isNm(k.name) && noP(k.no)[1] && noP(k.no)[2] ? k : null; };
/* 표 하나 읽기. ctx는 표 위 제목에서 알아낸 학년·반·달 */
function gridOf(rows, ctx, out) {
  let col = null, days = [], mon = {}, head = false;
  for (const raw of rows) {
    const r = raw.map(flatC), q = r.map(s => s.replace(/ /g, '')), at = re => q.findIndex(s => re.test(s)); if (!q.some(Boolean)) continue;
    const hn = at(/^(이름|성명|학생명|학생이름|부원명|부원)$/);
    const two = head && hn >= 0 && hn === col.nm; head = hn >= 0; // 머리글이 두 줄로 합쳐진 표
    if (head) { col = { nm: hn, no: at(/^학번$/), g: at(/^학년$/), c: at(/^(반|학급)$/), gc: at(/^(학년반|학년\/반|학년-반|소속|학반)$/), n: at(/^(번호|번|출석번호)$/), cl: at(/^(동아리|동아리명|부서명?|동아리이름)$/) }; if (!two) { days = []; mon = {}; } }
    const s = col ? stuOf(r, q, col, ctx) : null, from = col ? Math.max(col.nm, col.no, col.n) + 1 : 1;
    if (!s) {
      /* 머리글: 날짜 줄, 또는 달 줄과 날 줄이 나뉜 것 */
      const L = q.map((v, i) => i >= from ? dOf(r[i]) : ''), nd = L.filter(Boolean).length;
      const ms = q.map((v, i) => i >= from && /^(\d{1,2})월$/.test(v) ? parseInt(v) : 0); if (ms.some(Boolean)) { mon = {}; ms.forEach((m, i) => { if (m) mon[i] = m; }); }
      const N = q.map((v, i) => { const m = i >= from && !L[i] && r[i].match(NR), mo = mon[i] || (Object.keys(mon).length ? 0 : ctx.mon); return m && mo ? mkD(mo, m[1]) : ''; }), nn = N.filter(Boolean).length;
      const D = nd >= (col ? 1 : 2) ? L : (nn >= 2 || nn && mon[N.findIndex(Boolean)]) ? N : null;
      if (D) { const seen = new Set(); days = []; D.forEach((d, i) => { if (d && !seen.has(d)) { seen.add(d); days.push([i, d]); } }); }
      if (D || hn >= 0 || ms.some(Boolean)) continue;
    }
    let x = s; if (!x) { const e = days.length ? days[0][0] : r.length, l = r.slice(0, e).filter((v, i, a) => v && v !== a[i - 1]).join('\t'), k = l && rosOf(l); if (k) x = k; else { titleOf(q.filter((v, i, a) => v !== a[i - 1]).join(' '), ctx); if (l && l.length < 60 && /\d/.test(l) && q.some(isNm)) out.bad.push(l.replace(/\t/g, ' ')); continue; } }
    const k = [x.club, x.no, x.name].join('|'), o = out.map.get(k) || { club: x.club, no: x.no, name: x.name, at: {} }; out.map.set(k, o);
    for (const [i, d] of days) { const m = markOf(r[i]); out.days.add(d); if (m === undefined) out.odd.add(r[i]); if (m != null) o.at[d] = m; else if (!(d in o.at)) o.at[d] = null; }
  }
}
function stuOf(r, q, c, ctx) {
  r = [...r]; q = [...q]; r[c.nm] = (r[c.nm] || '').replace(/[(（].*?[)）]|\*/g, '').trim(); q[c.nm] = tight(r[c.nm]); // 강민재(회장)
  if (!isNm(q[c.nm])) return null; const v = i => i >= 0 ? q[i] || '' : '', int = s => { const m = s.match(/^(\d{1,2})(학년|반|번)?$/); return m ? +m[1] : 0; }, name = /[가-힣]/.test(q[c.nm]) ? q[c.nm] : r[c.nm]; let no = '';
  if (/^\d{4,5}$/.test(v(c.no))) no = v(c.no); else { const p = v(c.gc).match(/^(\d)(?:학년|-|\/|\.)(\d{1,2})반?$/), g = p ? +p[1] : int(v(c.g)) || ctx.g, b = p ? +p[2] : int(v(c.c)) || ctx.c, n = int(v(c.n)); if (g && b && n) no = mkNo(g, b, n); else if (/^\d{4,5}$/.test(v(c.n))) no = v(c.n); }
  return { club: c.cl >= 0 ? r[c.cl] : '', no, name };
}
function titleOf(s, ctx) { const m = s.match(/(\d)\s*학년\s*(\d{1,2})\s*반/); if (m && !/담임/.test(s)) { ctx.g = +m[1]; ctx.c = +m[2]; } const k = s.match(/(?:^|[^\d])(\d{1,2})\s*월(?!\s*\d)/); if (k && +k[1] < 13) ctx.mon = +k[1]; }
async function blocksOf(f) {
  if (/\.(xlsx?|xlsm|csv)$/i.test(f.name)) {
    if (!window.XLSX) await DOC.load('../gyomu/lib/xlsx.full.min.js'); let w; const b = await f.arrayBuffer();
    if (/\.csv$/i.test(f.name)) { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('euc-kr').decode(b); } w = XLSX.read(t, { type: 'string', raw: true }); } else w = XLSX.read(b, { type: 'array', cellDates: false });
    return w.SheetNames.map(n => { const s = w.Sheets[n]; if (!s['!ref']) return { name: n, tb: [] }; const o = XLSX.utils.decode_range(s['!ref']).s, g = XLSX.utils.sheet_to_json(s, { header: 1, raw: false, defval: '', dateNF: 'yyyy-mm-dd', blankrows: true }); for (const m of s['!merges'] || []) { const v = g[m.s.r - o.r]?.[m.s.c - o.c]; if (v) for (let y = m.s.r; y <= m.e.r; y++) for (let x = m.s.c; x <= m.e.c; x++) if (g[y - o.r]) g[y - o.r][x - o.c] = v; } return { name: n, tb: g }; });
  }
  return DOC.read(f);
}
async function readFile(f) {
  if (f.size > 30e6) throw new Error('파일이 너무 큽니다. 30MB보다 작은 파일을 넣어 주세요.'); let B;
  try { B = await blocksOf(f); } catch (e) { console.error(e); throw new Error(e.ko ? e.message : /password|encrypt/i.test(e.message) ? '암호가 걸린 파일입니다. 암호를 풀고 다시 넣어 주세요.' : '파일을 읽지 못했습니다. 프로그램에서 열어 다시 저장한 뒤 넣어 주세요.'); }
  const out = { map: new Map(), days: new Set(), odd: new Set(), bad: [] }, ctx = { g: 0, c: 0, mon: 0 };
  for (const b of B) {
    if (b.name) { ctx.g = ctx.c = ctx.mon = 0; titleOf(b.name, ctx); }
    if (b.tb) gridOf(b.tb, ctx, out); else for (const l of b.p.split('\n')) { const k = rosOf(l); if (k) gridOf([[k.club, k.no, k.name]], { ...ctx }, out); else titleOf(l, ctx); }
  }
  /* 같은 학생이 학번 있는 줄과 없는 줄로 나뉘면 하나로 */
  let S = [...out.map.values()]; for (const x of S.filter(x => !x.no)) { const y = S.filter(k => k.no && k.name === x.name); if (y.length === 1) { for (const d in x.at) if (y[0].at[d] == null) y[0].at[d] = x.at[d]; S = S.filter(k => k !== x); } }
  const days = [...out.days].filter(d => S.some(s => s.at[d] != null)).sort(); if (!S.length) throw new Error('파일에서 학생을 찾지 못했습니다. 학번(또는 학년, 반, 번호)과 이름이 있는 표인지 확인해 주세요.');
  return { S, days, odd: [...out.odd], bad: out.bad };
}
const lineOf = s => [s.no, s.name].filter(Boolean).join(' ');

/* ---------- 놓은 자리에 맞춰 넣기 ---------- */
async function takeFiles(fs) {
  if (!fs.length) return; const im = fs.filter(f => /^image\//.test(f.type));
  if (im.length) { const s = !$('#dg').open && (T.K ? V.sid && stOf(cur()) !== 'done' && V.sid : U.cid && $('[data-c=pic]')?.dataset.s || U.cid && $('[data-f=lSend] [name=sid]')?.value); if (!s) throw new Error('사진은 활동한 날의 일지 화면에 놓아 주세요.'); return picPut(s, im); }
  const f = fs[0], box = $('#dg[open] [name=txt]') || $('[data-f=fSend] [name=mem]'); if (!T.K && !box) return; toast('파일을 읽는 중입니다.'); const R = await readFile(f), n = R.S.length, more = R.bad.length ? ` 읽지 못한 줄 ${R.bad.length}개: ${R.bad[0]}` : '';
  if (box) { const L = box.name === 'txt' && $('#dg [name=name]') ? R.S : oneClub(R.S); box.value = L.map(lineOf).join('\n'); box.dispatchEvent(new Event('input', { bubbles: true })); return toast(`${L.length}명을 읽었습니다. 맞는지 보고 누르세요.${more}`); }
  if ($('#dg').open) return; await flush();
  if (V.cid && club()) { const S = oneClub(R.S); return R.days.length ? attImport({ ...R, S }) : memAdd(S.map(lineOf).join('\n')); }
  const C = [...new Set(R.S.filter(s => s.club && s.no).map(s => s.club))];
  if (!C.length) return clubNew(R.S.map(lineOf).join('\n'), f.name.replace(/\.[^.]+$/, '').replace(/[_\-]|\d{2,4}(학년도|년)?|자율동아리|동아리|명단|출석부|부원/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 20));
  const txt = R.S.filter(s => s.club && s.no).map(s => [s.club, s.no, s.name].join('\t')).join('\n'); if (!await ask(`<h2>동아리 ${C.length}개를 읽었습니다</h2><p>${C.map(c => `${E(c)} ${R.S.filter(s => s.club === c).length}명`).join(', ')}</p><p class="mut">동아리마다 맨 윗줄 학생이 회장이 됩니다. 이미 있는 동아리에는 새 학생만 더해집니다.${E(more)}</p>`, '모두 만들기')) return;
  const m = await bulkMake(txt); paint(); toast(m);
}
/* 여러 동아리가 든 파일이면 지금 동아리 것만 */
function oneClub(S) { const c = T.K && V.cid && club(), C = [...new Set(S.map(s => s.club).filter(Boolean))]; if (!C.length || !c) return S; const L = S.filter(s => tight(s.club) === tight(c.name)); if (!L.length) throw new Error(`이 파일에는 「${c.name}」 학생이 없습니다. 파일에 있는 동아리: ${C.slice(0, 5).join(', ')}`); return L; }

/* 출석부 파일 → 날짜별 활동 */
async function attImport(R) {
  const c = club(); await loadSes(c.id); const c2 = club(), old = sesOf(c.id), lock = R.days.filter(d => old.some(x => x.d === d && stOf(x) === 'done')), days = R.days.filter(d => d <= today() && !lock.includes(d)), who = s => c2.mem.find(m => s.no && m.no === s.no && !m.to) || c2.mem.find(m => m.name === s.name && (!s.no || m.no === s.no)) || (s.no ? null : undefined);
  const add = R.S.filter(s => who(s) === null), lost = R.S.filter(s => who(s) === undefined); if (!days.length) throw new Error(lock.length ? '파일에 있는 날은 모두 확인을 마친 날입니다. 고치려면 그날 일지에서 확인을 취소하세요.' : '오늘까지의 출석 표시를 찾지 못했습니다.');
  const cnt = [0, 1, 2, 3].map(k => R.S.reduce((a, s) => a + days.filter(d => s.at[d] === k).length, 0)), nul = R.S.reduce((a, s) => a + days.filter(d => s.at[d] == null).length, 0), nw = days.filter(d => !old.some(x => x.d === d));
  const o = await ask(`<h2>출석부를 읽었습니다</h2><p><b>${days.length}일</b> ${days.map(dS).join(' ')}<br><b>${R.S.length}명</b> 출석 ${cnt[0]}, 결석 ${cnt[1]}, 지각 ${cnt[2]}, 공결 ${cnt[3]}</p>${add.length ? `<p class="say">새 부원으로 넣을 학생: ${add.map(s => E(lineOf(s))).join(', ')}</p>` : ''}${lost.length ? `<p class="ret">학번이 없어 넣지 못하는 학생: ${lost.map(s => E(s.name)).join(', ')}</p>` : ''}${lock.length ? `<p class="mut">확인을 마친 날은 그대로 둡니다: ${lock.map(dS).join(' ')}</p>` : ''}${R.odd.length ? `<p class="mut">알아보지 못한 표시는 빈칸으로 봅니다: ${R.odd.slice(0, 6).map(E).join(', ')}</p>` : ''}${nul ? `<label class="f">빈칸 ${nul}개는<select name="nul"><option value="0">출석으로</option><option value="1" ${cnt[0] ? 'selected' : ''}>결석으로</option><option value="3">공결로</option></select></label>` : ''}${nw.length ? `<div class="g2"><label class="f">활동 시작<input type="time" name="t1" required value="16:00"></label><label class="f">활동 끝<input type="time" name="t2" required value="17:00"></label></div><p class="mut">새로 만드는 ${nw.length}일에 똑같이 들어갑니다. 날마다 다르면 나중에 고치세요.</p>` : ''}<label class="row" style="margin-top:12px"><input type="checkbox" name="dn">바로 확인 완료로 (출석률에 바로 들어감)</label>`, '출석부에 넣기'); if (!o) return;
  const tm = nw.length ? readTime({ d: today(), t1: o.t1, t2: o.t2, place: c2.place || '' }) : null, dv = +(o.nul ?? 0);
  /* 들어온 날보다 앞선 출석이 파일에 있으면 들어온 날을 그날로 당긴다 */
  let early = 0; const M = c2.mem.map(m => { const k = m.from && R.S.find(x => who(x) === m), d = k && days.find(d => k.at[d] != null); if (!d || d >= m.from) return m; early++; return { ...m, from: d }; });
  if (add.length || early) await saveClub({ ...c2, mem: [...M, ...add.map(s => newMem(s))] }, 'm'); const cc = club(), b = {};
  for (const d of days) {
    const x = old.find(y => y.d === d), id = x?.id || rid(8), at = {}; for (const m of memOn(cc, { d })) { const s = R.S.find(k => k.no ? k.no === m.no : k.name === m.name); at[m.id] = s?.at[d] ?? dv; }
    if (!x) b[id + '/i'] = await enc(cc.key, { ...tm, d }); b[id + '/r'] = await enc(cc.key, { body: '', feel: '', next: '', ...(x?.s.r || {}), at, ...(o.dn ? { by: cc.tea || '담당교사', on: today() } : {}) }); b[id + '/st'] = o.dn ? 'done' : 'sent';
  }
  await patch('ses/' + cc.id, b); await loadSes(cc.id); AF = ''; go({ tab: 'clubs', cid: cc.id, sub: 'att' }, V.sub === 'att' && !V.sid); toast(`${days.length}일을 출석부에 넣었습니다.`);
}
INP.file = async el => { const f = [...el.files]; el.value = ''; if (!f.length) return; await runDrop(f); };
/* 물어보는 창이 열려 있을 때도 그 창에 놓을 수 있다 */
async function runDrop(f) { const own = !busy; if (busy && !$('#dg').open) return; busy = true; try { await takeFiles(f); } catch (x) { console.error(x); toast(x.message || '파일을 넣지 못했습니다.'); } finally { if (own) busy = false; } }
let ov = 0; const hasF = e => [...(e.dataTransfer?.types || [])].includes('Files'), offF = () => { clearTimeout(ov); document.body.classList.remove('over'); };
addEventListener('dragover', e => { if (!hasF(e)) return; e.preventDefault(); document.body.classList.add('over'); clearTimeout(ov); ov = setTimeout(offF, 300); });
addEventListener('drop', e => { if (!hasF(e)) return; e.preventDefault(); offF(); runDrop([...e.dataTransfer.files]); });
