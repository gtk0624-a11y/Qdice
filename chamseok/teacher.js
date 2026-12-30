/* 참석줍줍 · 선생님 화면
   담당 선생님: 보관함 열쇠로 모든 행사를 만들고 봄 / 담임 선생님: 반 링크(#c=)로 자기 반만 봄 */
async function teacher() {
  const app = $('#app'); let V = 'home', D = null, C = null, bx = null, docs = {}, set = LS.get(K('set'), { sc: '' }), LOG = [], loaded = false, timer = 0, tab = 'r', mine = [];
  /* ── 주소로 들어온 열쇠 ── */
  const hs = location.hash, ht = /^#t=([a-z0-9]+)\.([\w-]+)$/.exec(hs), hc = /^#c=([a-z0-9]+)\.([a-z0-9]+)\.([\w-]+)$/.exec(hs), ho = /^#o=([a-z0-9]+)$/.exec(hs), hk = /^#k=([\w-]+\.[\w-]+\.[\w-]+)$/.exec(hs);
  if (ht || hc || ho || hk) history.replaceState(null, '', location.pathname + location.search);
  const keep = async () => { if (!DEMO && await SAFE.keep({ bx, mine })) return; LS.set(K('box'), bx); LS.set(K('cls'), mine); };
  const needPw = async () => { if (DEMO || SAFE.on) return; await SAFE.gate('new'); await keep(); };
  if (!DEMO) addEventListener('storage', async e => { if (e.key !== 'chamseok.lock') return; if (!e.newValue || !SAFE.on) return location.reload(); const v = await SAFE.read(JSON.parse(e.newValue)); if (!v || (bx && v.bx && v.bx.id !== bx.id)) return location.reload(); bx = v.bx || bx; mine = v.mine; });
  if (!DEMO) SAFE.before = async () => { if (sv) await saveD(); };
  { const lk = !DEMO && SAFE.locked(); let g = null; if (lk) { g = await SAFE.gate('open', lk); if (g) ({ bx, mine } = g.v); } if (!g) { bx = LS.get(K('box'), null); mine = LS.get(K('cls'), []); }
    const swapOk = () => ask('다른 보관함을 여시겠어요?', '지금 이 기기에서 쓰던 행사 목록 대신 링크의 목록이 열립니다. 지금 목록은 「다른 기기에서 쓰기」 링크가 있어야 다시 열 수 있습니다.', '링크의 목록 열기');
    if (hk && !DEMO) { let v = g && await SAFE.tryPw(g.pw, hk[1]); if (!v) v = (await SAFE.gate('link', hk[1])).v; if (!bx || bx.id === v.id || await swapOk()) bx = { ...v, ok: 1 }; await keep(); }
    if (!DEMO && !SAFE.on && (bx || mine.length || hc || ht)) await needPw(); app.innerHTML = '<p style="padding:24px">여는 중입니다</p>';
    if (ht && (!bx || bx.id === ht[1] || await swapOk())) { bx = { id: ht[1], key: ht[2], ok: 1 }; await keep(); } }
  const newBox = async () => { if (!bx) { bx = { id: rid(12), key: b64(crypto.getRandomValues(new Uint8Array(24))) }; await keep(); } };

  /* ── 저장: 행사와 명단은 보관함 열쇠로 잠가 서버에만 둡니다 ── */
  const BOX = () => 'chamseokbox_' + bx.id; let sv = 0;
  const saveD = async () => { clearTimeout(sv); sv = 0; if (!D || D.own === 0) return; await newBox(); D.at = Date.now(); docs[D.id] = D; await api(`${BOX()}/${D.id}`, 'PUT', await lock(bx.key, 'doc', D)); };
  const soon = () => { clearTimeout(sv); if (D && D.own === 0) return; sv = setTimeout(() => saveD().catch(e => toast(e.message)), 900); };
  const saveSet = async () => { LS.set(K('set'), { sc: set.sc }); if (bx) await api(`${BOX()}/_set`, 'PUT', await lock(bx.key, 'set', { ...set, log: LOG })); };
  addEventListener('visibilitychange', () => { if (document.hidden && sv) saveD().catch(() => { }); });
  async function pull() {
    if (bx) { const r = await api(BOX()) || {}; docs = {}; for (const id in r) try { if (id === '_set') { const s = await unlock(bx.key, 'set', r[id]); LOG = s.log || []; delete s.log; set = s; } else docs[id] = await unlock(bx.key, 'doc', r[id]); } catch (e) { } }
    loaded = true; cal();
  }
  /* 업무파탈 캘린더에 넘길 날짜. 이름은 없습니다 */
  const cal = () => { if (!DEMO) LS.set('chamseok.cal', [...Object.values(docs).filter(d => d.pubAt).flatMap(d => [{ d: d.date, t: `${d.ti} ${d.st} ${d.pl}`, id: d.id }, ...(TY[d.ty].rv ? [{ d: d.due, t: '참석 회신 마감 · ' + d.ti, id: d.id }] : []), { d: shift(d.date, -1), t: `QR 안내문·종이 등록부 준비 · ${d.ti}`, id: d.id }, { d: d.end, t: '참석 자료 정리 · ' + d.ti, id: d.id }]), ...mine.filter(m => m.date && !docs[m.d]).map(m => ({ d: m.date, t: `${m.ti} (${m.n})` }))]); };

  /* ── 받은 자료 ──
     R 받은 것(잠금 푼 답) / X 사람별로 모은 것 / T 선생님 기록 / GU 명단에 없던 분 */
  let R = {}, T = {}, X = {}, FB = [], GU = [], got = new Set(), busy = false, off = '';
  const tie = d => { d.cl.forEach(c => c.st.forEach(s => Object.defineProperty(s, 'cl', { value: c, configurable: true, enumerable: false }))); };
  const hashAll = async d => { tie(d); await Promise.all(d.cl.flatMap(c => c.st).map(async s => { if (!s.h) s.h = await sha(s.k); })); };
  async function take(id, c, s) {
    if (got.has(id) || !s) return; const cl = [...D.cl, D.gu].find(x => x && x.id === c); if (!cl || !cl.d) return; got.add(id);
    try { const o = await unseal(cl, s); if (!o || !/^[rsf]$/.test(o.y)) return; o.at = o.at0 || s.at; o.id = id; o.c = c; if (o.sg && !/^data:image\/png;base64,[\w+/=]+$/.test(o.sg)) return; if (o.y === 's' && D.gt && D.gate && o.g !== D.gate && !(D.og || []).includes(o.g)) return; if (o.k) o.h = await sha(o.k); R[id] = o; } catch (e) { }
  }
  function build() {
    X = {}; FB = []; GU = []; const P = new Map(D.cl.flatMap(c => c.st).map(s => [s.k, s])), g = new Map();
    Object.values(R).sort((a, b) => a.at - b.at).forEach(o => {
      if (o.y === 'f') return FB.push(o); if (typeof o.k !== 'string') return;
      if (!P.has(o.k)) { if (!o.gn || !D.gu) return; if (!g.has(o.k)) { const s = { k: o.k, h: o.h, nm: String(o.gn).slice(0, 30), gg: String(o.gg || '').slice(0, 30), n: g.size + 1 }; Object.defineProperty(s, 'cl', { value: { gu: 1, id: D.gu.id, sec: D.gu.sec, st: [] }, enumerable: false }); g.set(o.k, s); GU.push(s); } }
      const x = X[o.k] = X[o.k] || { s: [] }; if (o.y === 'r') x.r = o; else x.s.push(o);
    });
  }
  async function open(d, cls) { D = d; C = cls; R = {}; T = {}; got = new Set(); off = ''; while (busy) await new Promise(r => setTimeout(r, 50)); await hashAll(d); clock(d.id); if (d.own !== 0 && (d.rot || []).length) try { await sweep(); } catch (e) { } await sync(); build(); }
  async function sync() {
    if (busy || !D || !D.pubAt) return; busy = true; const d = D, sig = () => Object.keys(R).length + JSON.stringify(T), was = sig();
    try {
      const q = await api(ROOM(d.id) + '/q') || {}, own = new Set([...d.cl, d.gu].filter(c => c && c.d).map(c => c.id)), by = {}; Object.entries(q).forEach(([id, c]) => { if (!got.has(id) && own.has(c)) (by[c] = by[c] || []).push(id); });
      await Promise.all(Object.keys(by).map(async c => { const all = by[c].length > 6 ? await api(`${ROOM(d.id)}/r/${c}`) || {} : Object.fromEntries(await Promise.all(by[c].map(async id => [id, await api(`${ROOM(d.id)}/r/${c}/${id}`)]))); if (D !== d) return; for (const id of by[c]) await take(id, c, all[id]); }));
      const t = d.own === 0 ? { [d.cl[0].id]: await api(`${ROOM(d.id)}/t/${d.cl[0].id}`) } : await api(`${ROOM(d.id)}/t`) || {};
      for (const c of [...d.cl, d.gu]) { if (!c || !c.sec) continue; const m = t[c.id] || {}; for (const h in m) try { const o = await unlock(c.sec, 't', m[h].d); if (!T[h] || (o.z || 0) >= (T[h].z || 0)) T[h] = o; } catch (e) { } }
      off = '';
    } catch (e) { off = e.message; } finally { busy = false; }
    if (D !== d) return; build(); if (['board', 'live'].includes(V) && !$('dialog[open]') && (sig() !== was || off)) draw();
  }
  /* 한 사람의 지금: rp 회신, sg 서명들, came 왔는지, vote 사전투표로 출석, nt 비고 */
  function stat(s) {
    const t = T[s.h] || {}, x = X[s.k] || { s: [] }, rp = t.rp && (!x.r || t.rp.at > x.r.at) ? { ...t.rp, by: 1 } : x.r || null, sg = [], seen = {};
    [...x.s.filter(o => !(t.x || []).includes(o.id)), ...(t.p || [])].sort((a, b) => a.at - b.at).forEach(o => { const k = [o.ses || '', o.rel, o.nm || ''].join('|'); if (seen[k] !== undefined) { if (o.sg || !sg[seen[k]].sg) sg[seen[k]] = o; } else { seen[k] = sg.length; sg.push(o); } });
    const n = (D.ag || []).length; return { rp, sg, came: sg.length > 0, vote: !!(rp && rp.go === 0 && n && Array.isArray(rp.v) && rp.v.length === n && rp.v.every(v => v === 0 || v === 1)), nt: t.nt || '' };
  }
  async function mark(s, o) { const was = T[s.h]; T[s.h] = { ...was, ...o, z: now() }; try { await api(`${ROOM(D.id)}/t/${s.cl.id}/${s.h}`, 'PUT', { d: await lock(s.cl.sec, 't', T[s.h]), at: SV }); } catch (e) { if (was) T[s.h] = was; else delete T[s.h]; throw e; } }
  const ros = c => (c ? [c] : D.cl).flatMap(x => x.st), people = c => c ? c.st : [...ros(), ...GU];
  function tally(c) {
    const o = { go: 0, no: 0, non: 0, num: 0, duo: 0, vote: 0, came: 0, sign: 0, both: 0, gc: 0, cnt: 0 };
    people(c).forEach(s => { const x = stat(s); if (x.rp) { if (x.rp.go) { o.go++; o.num += +x.rp.num || 1; if (x.rp.num > 1) o.duo++; } else o.no++; } else if (!s.cl.gu) o.non++; if (x.came) { o.sign += x.sg.length; if (s.cl.gu) o.gc++; else o.came++; } if (x.vote && !s.cl.gu) { x.came ? o.both++ : o.vote++; } });
    o.cnt = o.came + o.vote; return o;
  }
  const quo = () => Math.ceil((+D.qb || ros().length) / (+D.qd || 10));

  /* ── 올리기 ── */
  /* 다음에 같은 행사를 만들 때 그대로 채울 것. 이름과 날짜, 안건은 넣지 않습니다 */
  const KEEP = ['ti', 'st', 'en', 'pl', 'msg', 'af', 'q', 'nm', 'fb', 'gt', 'qr', 'qd', 'lm', 'pg', 'nt', 'slip'];
  const remember = () => { set.tpl = { ...set.tpl, [D.ty]: Object.fromEntries(KEEP.filter(k => D[k] !== undefined).map(k => [k, D[k]])) }; if (D.tel !== undefined) set.tel = D.tel; saveSet().catch(() => { }); };
  const REV = 1, mk = async (g, c) => ({ id: rid(6), g, c, sec: b64(crypto.getRandomValues(new Uint8Array(18))), ...await pair(), st: [] });
  async function publish(msg) {
    const t = TY[D.ty], P = D.cl.flatMap(c => c.st); if (!t.any && !P.length) { toast('명단을 먼저 넣어 주세요'); return false; }
    const first = !D.pubAt; if (!D.gu) D.gu = await mk(0, 0); D.gu.gu = 1; D.gate = D.gate || rid(8); D.dsk = D.dsk || b64(crypto.getRandomValues(new Uint8Array(18))); await hashAll(D);
    /* 공용 QR에서 찾을 자리. 이름이나 반이 바뀐 학생만 다시 계산합니다 */
    const cnt = {}, kk = s => [s.cl.g, s.cl.c, norm(s.nm)].join('|'); P.forEach(s => { cnt[kk(s)] = (cnt[kk(s)] || 0) + 1; }); let done = 0; const todo = P.filter(s => s.lk !== kk(s) + (cnt[kk(s)] > 1 ? '|' + s.n : ''));
    for (let i = 0; i < todo.length; i += 24) { await Promise.all(todo.slice(i, i + 24).map(async s => { const dup = cnt[kk(s)] > 1; s.sk = await seek(D.id, s.cl.g, s.cl.c, s.nm, dup ? s.n : ''); s.lk = kk(s) + (dup ? '|' + s.n : ''); })); done += Math.min(24, todo.length - i); if (msg) msg(`${done} / ${todo.length}명`); }
    const pub = { ty: D.ty, ti: D.ti, sc: D.sc, sy: D.sy, date: D.date, st: D.st, en: D.en, pl: D.pl, due: D.due, end: D.end, msg: D.msg, af: D.af, lk: D.lk, ag: t.ag ? D.ag : [], ses: t.ses ? D.ses : [], q: D.q, nm: D.nm, fb: D.fb, gt: D.gt, op: D.op || 'a', gh: await sha(D.gate), cls: t.any ? [] : D.cl.map(c => [c.g, c.c]), gu: { id: D.gu.id, x: D.gu.x, y: D.gu.y }, v: REV };
    const n = {}, m = {}, c = {}; const dup = {};
    await Promise.all(P.map(async s => { n[s.h] = await lock(s.k, 'who', { c: s.cl.id, x: s.cl.x, y: s.cl.y, w: t.staff ? s.nm : `${clsOf(s.cl)} ${hide(s.nm)}` }); m[s.sk.id] = await lock(s.sk.key, 'who', { k: s.k }); if (cnt[kk(s)] > 1) dup[kk(s)] = s; }));
    for (const s of Object.values(dup)) { const q = await seek(D.id, s.cl.g, s.cl.c, s.nm, ''); m[q.id] = await lock(q.key, 'who', { dup: 1 }); }
    for (const x of D.cl) c[x.id] = await lock(x.sec, 'cls', { g: x.g, c: x.c, x: x.x, y: x.y, d: x.d, gate: D.gate, og: D.og || [], st: x.st.map(s => ({ k: s.k, n: s.n, nm: s.nm, h: s.h, ...(s.t ? { t: s.t } : {}) })) });
    const w = await lock(D.dsk, 'desk', { gate: D.gate, cl: D.cl.map(x => ({ id: x.id, g: x.g, c: x.c, x: x.x, y: x.y, st: x.st.map(s => [s.k, s.n, s.nm, s.po || '']) })) });
    await saveD(); await api(ROOM(D.id), 'PATCH', { pub: { j: JSON.stringify(pub) }, n: P.length ? n : null, m: P.length ? m : null, c: D.cl.length ? c : null, w }); D.pubAt = D.pubAt || Date.now(); await saveD(); cal();
    if (!t.any) set[t.staff ? 'rs' : 'ro'] = P.map(s => ({ g: s.cl.g, c: s.cl.c, n: s.n, nm: s.nm, ...(s.po ? { po: s.po } : {}) })); if (!t.any && !t.staff) set.roy = D.sy; remember(); return first ? 'first' : true;
  }
  /* 담임 링크 새로 만들기: 새 열쇠로 올린 다음 옛 자리의 답을 옮기고 옛 자리를 지웁니다. 끊기면 D.rot에 남아 다음에 이어 합니다 */
  async function rotate(c) {
    const o = { id: c.id, sec: c.sec, x: c.x, y: c.y, d: c.d }, z = await mk(c.g, c.c); D.rot = [...(D.rot || []), { ...o, to: z.id }]; Object.assign(c, { id: z.id, sec: z.sec, x: z.x, y: z.y, d: z.d });
    try { await publish(); } catch (e) { Object.assign(c, o); D.rot.pop(); throw e; } await sweep(); await open(D, C);
  }
  async function sweep() {
    for (const o of [...D.rot]) {
      let id = o.to, nx; while ((nx = D.rot.find(x => x.id === id))) id = nx.to; const c = D.cl.find(x => x.id === id), r = await api(`${ROOM(D.id)}/r/${o.id}`) || {}, t = await api(`${ROOM(D.id)}/t/${o.id}`) || {}, up = {};
      if (c) { for (const k in r) try { const v = await unseal(o, r[k]); v.at0 = v.at0 || r[k].at; up[`r/${c.id}/${k}`] = { ...await seal(c, v), at: r[k].at }; up['q/' + k] = c.id; } catch (e) { up['q/' + k] = null; } for (const h in t) try { up[`t/${c.id}/${h}`] = { d: await lock(c.sec, 't', await unlock(o.sec, 't', t[h].d)), at: SV }; } catch (e) { } }
      up['r/' + o.id] = null; up['t/' + o.id] = null; up['c/' + o.id] = null; await api(ROOM(D.id), 'PATCH', up); D.rot = D.rot.filter(x => x.id !== o.id); await saveD();
    }
  }
  /* 명단 바꾸기: 같은 학생은 링크와 답을 그대로 둡니다 */
  async function useRoster({ list, bad }) {
    if (!list.length) return tell('명단을 읽지 못했습니다', '엑셀에서 학년, 반, 번호, 이름 칸을 함께 복사해 붙여 넣어 주세요.'); const staff = TY[D.ty].staff;
    if (!staff && list.some(x => !x.c)) return tell('반을 알 수 없는 줄이 있습니다', '명단에 학년과 반이 없으면 아래 「학년이 안 적혀 있으면」 칸에 적고 다시 넣어 주세요.');
    const old = ros(), used = new Set(), cl = []; const f = (o, t) => old.find(s => !used.has(s.k) && t(s)); tie(D);
    const mt = list.map(o => { const s = f(o, s => s.nm === o.nm && s.cl.g === o.g && s.cl.c === o.c && s.n === o.n); if (s) used.add(s.k); return s; });
    list.forEach((o, i) => { if (mt[i]) return; const s = f(o, s => s.nm === o.nm && s.cl.g === o.g && s.cl.c === o.c) || (list.filter(x => x.nm === o.nm).length === 1 && old.filter(x => x.nm === o.nm).length === 1 ? f(o, s => s.nm === o.nm && s.cl.g === o.g) : null); if (s && s.cl.g === o.g && s.cl.c === o.c) { used.add(s.k); mt[i] = s; } });
    const gone = old.filter(s => !used.has(s.k) && D.pubAt && (stat(s).rp || stat(s).came)); if (gone.length && !await ask('답이나 서명이 있는 분이 명단에서 빠집니다', `${gone.slice(0, 12).map(s => s.nm).join(', ')}${gone.length > 12 ? ` 등 ${gone.length}명` : ''}. 빠진 분의 답과 서명은 등록부에 나오지 않습니다.`, '이 명단으로 바꾸기', 1)) return;
    for (let i = 0; i < list.length; i++) { const o = list[i]; let c = cl.find(x => x.g === o.g && x.c === o.c); if (!c) { const p = D.cl.find(x => x.g === o.g && x.c === o.c); c = p ? { ...p, st: [] } : await mk(o.g, o.c); cl.push(c); } const p = mt[i], t = o.t || (p && p.t); c.st.push({ k: p ? p.k : rid(10), n: o.n, nm: o.nm, ...(p && p.h ? { h: p.h } : {}), ...(p && p.sk ? { sk: p.sk, lk: p.lk } : {}), ...(t ? { t } : {}), ...(o.po ? { po: o.po } : {}) }); }
    if (cl.length > 60) return tell('반이 너무 많이 나뉘었습니다', '학년과 반 칸이 다른 숫자와 섞인 것 같습니다. 명단의 칸 순서를 확인해 주세요.');
    D.cl = cl.sort((a, b) => a.g - b.g || a.c - b.c); D.cl.forEach(c => c.st.sort((a, b) => a.n - b.n)); await hashAll(D); try { await needPw(); await saveD(); } catch (e) { toast(e.message); } draw(); toast(`${list.length}명을 넣었습니다`); if (bad.length) tell(`읽지 못한 줄 ${bad.length}개`, bad.slice(0, 12).join('\n'));
  }
  /* 교직원: 한 줄에 직위와 이름. 순서는 상관없습니다 */
  function staffList(t) {
    const PO = /(교장|교감|교사|부장|실장|교무|행정|주무관|실무|사서|보건|영양|상담|강사|지도사|전담|과장|계장|원어민|코디|사회복무|지킴이|조리|시설|담임|비담임|기간제|수석)/, list = [], bad = [];
    t.replace(/\r/g, '').split('\n').forEach(l => { const a = (/\t/.test(l) ? l.split('\t') : l.split(/\s*[,|]\s*|\s+/)).map(x => x.trim()).filter(x => x && !/^\d+[.)]?$/.test(x) && !telOf(x)); if (!a.length || a.every(x => /^(이름|성명|직위|직급|부서|소속|번호|연번|순|비고)$/.test(x))) return; const i = a.findIndex(x => /^[가-힣]{2,4}$/.test(x) && !PO.test(x)), k = i >= 0 ? i : a.findIndex(x => /^[A-Za-z가-힣][A-Za-z가-힣 .-]{1,29}$/.test(x) && !PO.test(x)); if (k < 0) return bad.push(l.trim()); list.push({ g: 0, c: 0, n: list.length + 1, nm: a[k], po: a.filter((_, j) => j !== k).join(' ').slice(0, 20) }); });
    return { list, bad };
  }
  const readRos = t => TY[D.ty].staff ? staffList(t) : ROSTER.text(t, { g: +($('#dg') || {}).value || 0, c: +($('#dc') || {}).value || 0 });
  /* 동의줍줍에 넣어 둔 전교 명단. 같은 브라우저에서 동의줍줍 비밀번호를 넣으면 이름만 가져옵니다 */
  const hasDg = () => !DEMO && !!(LS.get('dongui.lock', null) || LS.get('dongui.box', null));
  async function fromDg() {
    let k = LS.get('dongui.box', null); const lk = LS.get('dongui.lock', null);
    if (lk) { let pw = ''; const v = await box('<h2>동의줍줍 명단 불러오기</h2><p>동의줍줍을 여는 비밀번호를 넣어 주세요. 학년, 반, 번호, 이름만 가져옵니다.</p><input type="password" id="dp" autocomplete="off" aria-label="동의줍줍 비밀번호"><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">불러오기</button></div>', d => { $('#dp', d).oninput = e => { pw = e.target.value; }; $('#dp', d).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('button[value="1"]', d).click(); } }; }); if (!v) return; const o = await SAFE.tryPw(pw, lk); if (!o) return toast('비밀번호가 맞지 않습니다'); k = o.bx; }
    if (!k) return tell('불러올 명단이 없습니다', '동의줍줍에서 전교 명단을 넣은 컴퓨터에서 열어 주세요.');
    const r = await api(`donguibox_${k.id}/_set`), s = r && await unlock(k.key, 'set', r, 'dongui'); if (!s || !s.ro || !s.ro.length) return tell('불러올 명단이 없습니다', '동의줍줍에서 명단을 넣고 QR을 한 번 만들면 여기서도 쓸 수 있습니다.');
    await useRoster({ list: s.ro.map(x => ({ g: x.g || 0, c: x.c || 0, n: x.n || 0, nm: x.nm })), bad: [] });
  }

  /* ── 화면 ── */
  const LOGO = '<svg width="44" height="44" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#ffd84d"/><path d="M12 14h40v36H12z" fill="#fff" stroke="#1b1a17" stroke-width="3" stroke-linejoin="round"/><path d="M12 24h40M26 14v36" stroke="#1b1a17" stroke-width="2.5"/><path d="M30 42c3-9 5-9 5-3s3 5 5 0 3-4 7-2" fill="none" stroke="#1c39b5" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const head = (t, s, r = '') => `<div class="top">${LOGO}<div class="tt"><h1>${esc(t)}</h1><p class="mu">${s}</p></div><div class="row">${r}</div></div>`;
  const HB = '<button class="btn s" data-a="home">목록으로</button>', BB = '<button class="btn s" data-a="board">현황판으로</button>', ty = () => TY[D.ty];
  function draw() { app.innerHTML = VIEW[V].full ? VIEW[V]() : `<div class="wrap">${VIEW[V]()}${FOOT}</div>`; if (AFTER[V]) AFTER[V](); }
  function go(v) { V = v; clearInterval(timer); draw(); scrollTo(0, 0); if (v === 'board' || v === 'live') { const hot = v === 'live' || (win(D) === 0 && (D.date === today() || D.op === 'o')); timer = setInterval(() => !document.hidden && sync(), hot ? 4000 : 20000); } }
  const step = n => `<ol class="steps">${['내용', ty().any ? '' : '명단', 'QR 나눠 주기'].filter(Boolean).map((x, i) => `<li class="${i === n ? 'on' : i < n ? 'ok' : ''}">${x}</li>`).join('')}</ol>`;
  const VIEW = {
    home() {
      const L = Object.values(docs).sort((a, b) => b.date.localeCompare(a.date)), dead = L.filter(d => d.pubAt && d.end <= today());
      const tg = d => !d.pubAt ? ['r', '이어서'] : d.date < today() ? ['', '끝남'] : d.date === today() ? ['on', '오늘'] : ['on', TY[d.ty].rv && d.due >= today() ? '회신 받는 중' : '준비 완료'];
      return head('도디쌤의 참석줍줍', '총회와 공개수업 참석 여부를 미리 받고, 당일 서명으로 등록부를 만듭니다', (bx || DEMO ? '<button class="btn s" data-a="key">다른 기기에서 쓰기</button>' : '') + (SAFE.on ? '<button class="btn s" data-a="lock">지금 잠그기</button>' : '')) + `
      ${DEMO ? '<p class="note b">체험판입니다. 이 브라우저 안에만 저장되고 이름은 모두 예시입니다.</p>' : ''}${off ? `<p class="note r">${esc(off)} <button class="btn s" data-a="retry">다시 열기</button></p>` : ''}
      ${dead.map(d => `<div class="note r"><b>${esc(d.ti)}</b> 자료를 지울 날(${esc(kday(d.end))})이 되었습니다. <button class="btn s" data-a="kill" data-id="${d.id}">정리하기</button></div>`).join('')}
      ${mine.length ? `<section class="card"><h2>우리 반</h2>${mine.map((m, i) => `<a class="it" href="#" data-mine="${i}"><span><b>${esc(m.ti)}</b><small>${esc(m.n)} · ${esc(kday(m.date))}</small></span><i class="tag on">열기</i></a>`).join('')}</section>` : ''}
      ${L.length ? `<section class="card"><h2>내 행사</h2>${L.map(d => { const g = tg(d); return `<a class="it" href="#" data-open="${d.id}"><span><b>${esc(d.ti || TY[d.ty].n)}</b><small>${esc(kwhen(d))} · ${esc(d.pl)}</small></span><i class="tag ${g[0]}">${g[1]}</i></a>`; }).join('')}</section>` : !loaded ? '<p class="mu">목록을 여는 중입니다</p>' : ''}
      <section class="card"><h2>새 행사 만들기</h2><p class="mu">행사를 누르면 물어볼 것과 등록부 모양이 맞춰집니다.</p><div class="fmt">${Object.entries(TY).map(([k, t]) => `<button class="pick" data-a="make" data-t="${k}"><b>${t.n}</b><small>${t.d}</small></button>`).join('')}</div></section>
      ${LOG.length ? `<details class="card"><summary>정리한 행사 ${LOG.length}건</summary>${LOG.map(x => `<p>${esc(x.ti)} · ${esc(kday(x.date))} · 서명 ${x.n}명 · ${esc(kday(x.d))} 정리</p>`).join('')}</details>` : ''}
      ${DEMO ? '<p class="row"><a class="btn s" href="./">실제로 쓰기</a><button class="btn s" data-a="demo0">체험판 처음부터</button></p>' : '<p><a class="btn s" href="?demo=1">체험판으로 둘러보기</a></p>'}`;
    },
    edit() {
      const t = ty(), F = (k, n, o = '') => `<label class="f">${n}<input id="${k}" data-k="${k}" value="${esc(D[k] ?? '')}" ${o}></label>`, lk = D.pubAt && Object.values(R).some(o => o.y === 'r' && o.v && o.v.length);
      return head(D.ti || t.n, t.n, D.pubAt ? BB : HB) + (D.pubAt ? '' : step(0)) + (D.old && !D.pubAt ? '<p class="note b">지난번 행사에 쓴 내용을 채워 두었습니다. 날짜와 달라진 곳만 고치세요.</p>' : '') + `<section class="card"><div class="g2">${F('ti', '행사 이름', 'maxlength="60"')}${F('sc', '학교 이름', 'maxlength="30" placeholder="곡선중학교"')}${F('date', '날짜', 'type="date"')}<div class="g2 in">${F('st', '시작', 'type="time"')}${F('en', '끝', 'type="time"')}</div>${F('pl', '장소', 'maxlength="40"')}${t.rv ? F('due', '회신 마감', 'type="date"') : ''}</div>
      ${t.rv ? `<label class="f mt">회신 화면과 통신문에 넣을 인사말 (안 적어도 됩니다)<textarea id="msg" data-k="msg" rows="2" maxlength="400">${esc(D.msg)}</textarea></label>` : ''}</section>
      ${t.ag ? `<section class="card"><h2>안건</h2><p class="mu">못 오시는 분이 미리 찬반 투표를 합니다. 한 줄에 하나씩 적으세요. 비워 두면 투표 없이 참석 여부만 묻습니다. 임원 선거처럼 비밀투표가 필요한 것은 넣지 마세요.</p><textarea id="ag" rows="3" ${lk ? 'disabled' : ''} aria-label="안건" placeholder="2027학년도 학부모회 활동 계획(안)">${esc((D.ag || []).join('\n'))}</textarea>${lk ? '<p class="mu sm">이미 투표한 분이 있어 안건은 고칠 수 없습니다.</p>' : ''}
        <label class="chk"><input type="checkbox" data-c="qr" ${D.qr ? 'checked' : ''}>성원 인원 세기</label><div class="row">${F('qb', '회원 수 (재학생 수)', 'inputmode="numeric" class="w90" placeholder="명단 인원"')}<label class="f">성립 기준<select id="qd" data-k="qd">${[[10, '10분의 1 이상'], [5, '5분의 1 이상'], [3, '3분의 1 이상'], [2, '2분의 1 이상']].map(x => `<option value="${x[0]}" ${+D.qd === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label></div><p class="mu sm" style="margin-top:8px">재학생 수의 10분의 1이 기본입니다. 우리 학교 학부모회 규정에 맞게 바꾸세요.</p></section>` : ''}
      ${t.ses ? `<section class="card"><h2>공개하는 수업</h2><p class="mu">한 줄에 하나씩, 쉼표로 나누어 적으세요. 엑셀에서 복사해 붙여도 됩니다. 수업마다 교실 문에 붙일 QR과 등록부가 따로 나옵니다.</p><textarea id="ses" rows="8" aria-label="공개하는 수업" placeholder="2교시, 2-3 국어, 2-3 교실&#10;2교시, 1-1 도덕, 도덕실">${esc((D.ses || []).map(x => [x.t, x.n, x.pl].filter(Boolean).join(', ')).join('\n'))}</textarea></section>` : ''}
      <details class="card" ${D.pubAt ? 'open' : ''}><summary>더 정하기</summary><div class="g2 mt">${t.rv ? F('q', '함께 물어볼 것', 'maxlength="60" placeholder="학교에 바라는 점"') : ''}${F('lk', '행사 자료 링크', 'maxlength="500" placeholder="https://"')}${t.staff ? '' : `<label class="f">끝나고 받을 것<select id="fb" data-k="fb"><option value="0" ${!+D.fb ? 'selected' : ''}>받지 않음</option><option value="1" ${+D.fb === 1 ? 'selected' : ''}>한 줄 소감</option><option value="2" ${+D.fb === 2 ? 'selected' : ''}>만족도 5점과 소감</option></select></label>`}${F('end', '서버 자료 지울 날', 'type="date"')}</div>
      <label class="f mt">서명한 뒤 보여 줄 안내<textarea id="af" data-k="af" rows="2" maxlength="300" placeholder="총회가 끝나면 각 반 교실에서 담임 선생님과 만나는 시간이 있습니다.">${esc(D.af)}</textarea></label>
      ${t.staff ? '' : `<label class="chk"><input type="checkbox" data-c="nm" ${D.nm ? 'checked' : ''}>등록부에 오신 분 성함도 받기</label>`}${t.rv ? `<label class="chk"><input type="checkbox" data-c="gt" ${D.gt ? 'checked' : ''}>입구 QR과 접수대에서만 서명 받기</label>` : ''}</details>
      <div class="row end"><button class="btn pri big" data-a="${D.pubAt || t.any ? 'pub' : 'toRoster'}">${D.pubAt ? '고친 내용 올리기' : t.any ? 'QR 만들기' : '다음: 명단 넣기'}</button></div>`;
    },
    roster() {
      const n = ros().length, s = ty().staff, last = set[s ? 'rs' : 'ro'];
      return head(D.ti, s ? '교직원 명단을 붙여 넣으세요' : '엑셀 명렬표를 복사해 그대로 붙여 넣으세요', D.pubAt ? BB : '<button class="btn s" data-a="edit">내용으로</button>') + (D.pubAt ? '' : step(1)) + `<section class="card">
      ${(last && last.length) || (!s && hasDg()) ? `<div class="row" style="margin-bottom:14px">${last && last.length ? `<button class="btn ${!s && set.roy && set.roy !== D.sy ? '' : 'pri'} big" data-a="rsLast">지난번 명단 쓰기 (${!s && set.roy ? set.roy + '학년도 ' : ''}${last.length}명)</button>` : ''}${!s && hasDg() ? '<button class="btn big" data-a="rsDg">동의줍줍 명단 불러오기</button>' : ''}</div>${!s && last && last.length && set.roy && set.roy !== D.sy ? `<p class="note b">지난번 명단은 ${set.roy}학년도 것입니다. ${D.sy}학년도 새 명렬표를 붙여 넣으세요.</p>` : ''}` : ''}
      <label class="f">명단<textarea id="rs" rows="8" placeholder="${s ? '교장&#9;김하늘&#10;교사&#9;이바다' : '2&#9;3&#9;1&#9;강서율&#10;2&#9;3&#9;2&#9;고은채'}"></textarea></label><p class="mu sm">${s ? '한 줄에 직위와 이름을 적으면 됩니다. 순서는 바뀌어도 됩니다.' : '학년, 반, 번호, 이름 순서면 됩니다. 「학번 이름」만 있어도 읽습니다. 뒤에 보호자 휴대전화를 붙이면 학생별 링크를 문자로 보낼 수 있습니다.'}</p>
      <div class="row"><button class="btn pri" data-a="rsAdd">${n ? '이 명단으로 바꾸기' : '이 명단 넣기'}</button>${s ? '' : '<button class="btn" data-a="rsFile">엑셀 파일 고르기</button>'}<input type="file" id="rfile" accept=".xlsx,.xls,.csv,.txt" hidden></div>
      ${s ? '' : '<div class="row mt"><label class="f">학년이 안 적혀 있으면<input id="dg" inputmode="numeric" maxlength="1"></label><label class="f">반이 안 적혀 있으면<input id="dc" inputmode="numeric" maxlength="2"></label></div>'}</section>
      ${n ? `<section class="card"><h2>${s ? '' : D.cl.length + '개 반 '}${n}명${ros().some(x => x.t) ? ` · 보호자 번호 ${ros().filter(x => x.t).length}명` : ''}</h2><p class="mu">누르면 명단을 고칠 수 있습니다.</p><div class="chips">${D.cl.map(c => `<button class="chip" data-a="rsCls" data-id="${c.id}">${s ? '교직원' : esc(clsOf(c))} ${c.st.length}명</button>`).join('')}</div></section><div class="row end"><button class="btn pri big" data-a="pub">${D.pubAt ? '고친 명단 올리기' : 'QR 만들기'}</button></div>` : ''}`;
    },
    share() {
      const t = ty(), q = (h, p, url, a) => `<section class="card sh"><div class="qr">${qrSvg(url)}</div><div><h2>${h}</h2><p class="mu">${p}</p><div class="row">${a}</div></div></section>`;
      return head('QR 나눠 주기', esc(D.ti), BB) + (D.first ? step(t.any ? 1 : 2) : '') + (t.rv ? q('미리 회신받는 QR', `가정통신문에 넣거나 링크를 알림장에 붙이세요. 모든 집이 같은 QR을 씁니다. ${esc(kday(D.due))}에 닫힙니다.`, comUrl(D.id), '<button class="btn pri" data-a="all">전체에게 보내기</button><button class="btn" data-a="png" data-u="com">QR 그림 받기</button><button class="btn" data-a="letter">안내장 만들기</button>') : '') +
        q('입구에서 서명받는 QR', `${t.ses && D.ses.length ? `수업 ${D.ses.length}개의 안내문이 한 장씩 나옵니다. 교실 문에 붙이세요.` : '안내문을 인쇄해 입구에 붙이세요.'} 시작 30분 전에 열리고 끝나면 닫힙니다. 당일까지는 학부모에게 보내지 마세요.`, gateUrl(D.id, D.gate), '<button class="btn pri" data-a="poster">입구 안내문 인쇄</button><button class="btn" data-a="live">화면에 크게 띄우기</button><button class="btn" data-a="gateNew">QR 새로 만들기</button>') +
        (t.any || t.staff ? '' : `<section class="card"><h2>담임 링크</h2><p class="mu">담임 선생님은 자기 반 회신만 보고, 안 낸 집에 문자를 보낼 수 있습니다.</p><div class="row"><button class="btn" data-a="links">담임 링크 ${D.cl.length}개 나눠 주기</button></div></section>`) +
        `<details class="card"><summary>휴대폰이 없는 분을 위한 준비 (접수대 태블릿, 종이)</summary><h3 class="mt">접수대 태블릿</h3><p class="mu">휴대폰이 불편하신 분은 접수대에서 서명합니다. 태블릿에서 아래 링크를 열면 ${t.any ? '접수' : '반과 이름을 고르는'} 화면이 나옵니다. 받은 서명은 그 태블릿에서 다시 볼 수 없습니다.</p><div class="row"><button class="btn" data-a="cpDesk">접수대 링크 복사</button><a class="btn" href="${esc(deskUrl(D.id, D.dsk))}" target="_blank" rel="noopener">이 기기에서 열기</a></div><h3 class="mt">종이 등록부</h3><p class="mu">인터넷이 안 될 때를 위해 한 벌 뽑아 두세요. 종이에 서명한 분은 현황판에서 이름을 눌러 표시합니다.</p><div class="row"><button class="btn" data-a="regBlank">명단이 찍힌 등록부</button><button class="btn" data-a="regEmpty">빈 등록부</button></div></details>`;
    },
    board() {
      const t = ty(), own = D.own !== 0, o = tally(C); if (!t.rv) tab = 's';
      const top = own && D.cl.length > 1 ? `<div class="chips cls"><button class="chip" data-cc="" aria-pressed="${!C}">전체</button>${D.cl.map(c => `<button class="chip" data-cc="${c.id}" aria-pressed="${C === c}">${esc(clsOf(c))}</button>`).join('')}</div>` : '';
      const w = win(D), ops = own && !DEMO ? `<div class="note b">${D.op === 'o' ? '서명을 받고 있습니다(직접 열어 둠).' : D.op === 'x' ? '서명을 닫아 두었습니다.' : w < 0 ? `서명은 ${esc(kday(D.date))} ${esc(ktime(D.st))} 30분 전에 저절로 열립니다.` : w > 0 ? '서명 시간이 끝나 저절로 닫혔습니다.' : '서명을 받고 있습니다.'} ${w === 0 ? '<button class="btn s" data-a="op" data-v="x">지금 닫기</button>' : '<button class="btn s" data-a="op" data-v="o">지금 열기</button>'}${D.op && D.op !== 'a' ? ' <button class="btn s" data-a="op" data-v="a">시간대로</button>' : ''}</div>` : '';
      return head(D.ti + (D.own === 0 ? ' · ' + clsOf(C) : ''), `${esc(kwhen(D))} · ${esc(D.pl)}`, HB) + (off ? `<p class="note r">${esc(off)}</p>` : '') + (own && !bx.ok && !DEMO ? '<div class="note r">이 행사를 여는 열쇠가 지금 이 브라우저에만 있습니다. 링크를 복사해 나만 보는 곳에 붙여 두세요. <button class="btn s" data-a="key">링크 복사</button></div>' : '') +
        (own ? `<div class="chips menu"><button class="chip" data-a="share">QR 나눠 주기</button>${t.rv ? '<button class="chip" data-a="letter">안내장 만들기</button>' : ''}<button class="chip" data-a="try">QR 서명 연습</button><button class="chip" data-a="live">화면에 크게 띄우기</button><button class="chip" data-a="edit">내용 고치기</button>${t.any ? '' : '<button class="chip" data-a="roster">명단 고치기</button>'}<button class="chip" data-a="close">끝내고 정리하기</button></div>${todoCard()}` : '') +
        (t.rv ? `<div class="tabs2" role="tablist"><button role="tab" data-tb="r" aria-selected="${tab === 'r'}">미리 회신</button><button role="tab" data-tb="s" aria-selected="${tab === 's'}">당일 서명</button></div>` : '') + top + (tab === 'r' ? reps(o, own) : (own ? `<section class="card sh"><div class="qr">${qrSvg(gateUrl(D.id, D.gate))}</div><div><h2>서명은 이 QR로 받습니다</h2><p class="mu">휴대폰 카메라로 찍고 이름을 적은 뒤 서명하면 등록부에 바로 들어갑니다.</p><div class="row"><button class="btn pri" data-a="live">화면에 크게 띄우기</button><button class="btn" data-a="poster">QR 안내문 인쇄</button></div></div></section>` : '') + ops + signs(o, own));
    },
    live() {
      const o = tally(), q = quo(), n = o.sign, has = D.ty === 'meet' && D.qr;
      return `<div class="live"><button class="btn s x0" data-a="board">닫기</button><div class="lt"><p>${esc(D.sc)}</p><h1>${esc(D.ti)}</h1><p class="n"><b>${n}</b>명 서명</p>${has ? `<p class="qz">${o.cnt >= q ? `성원 되었습니다. 출석 ${o.cnt}명` : `성원까지 ${q - o.cnt}명`}</p><div class="gauge"><i style="width:${Math.min(100, o.cnt / q * 100)}%"></i></div><p>기준 ${q}명 · 사전투표 출석 ${o.vote}명 포함</p>` : ''}</div><div class="lq"><div class="q">${qrSvg(gateUrl(D.id, D.gate))}</div><p>휴대폰 카메라로 찍고 서명해 주세요</p></div></div>`;
    }
  };
  VIEW.live.full = 1;
  /* 미리 회신 */
  function reps(o, own) {
    const t = ty(), P = people(C), tot = C ? C.st.length : ros().length, sum = `<div class="fig"><div class="a"><b>${o.go}</b>갑니다</div><div><b>${o.no}</b>못 갑니다</div>${t.any ? '' : `<div><b>${o.non}</b>아직 회신 없음</div>`}${own && !t.ses ? `<div><b>${o.num}</b>놓을 의자</div>` : ''}${own ? `<div><b>${Math.ceil(o.go * 1.1)}</b>뽑을 유인물 (여유 10%)</div>` : ''}</div>`;
    const bar = (a, n, u) => { const z = a + n + u || 1; return `<span class="bar"><i class="g" style="width:${a / z * 100}%">${a || ''}</i><i class="n" style="width:${n / z * 100}%">${n || ''}</i><i class="u" style="width:${u / z * 100}%">${u || ''}</i></span>`; };
    let m = ''; if (t.any) { const S = {}; P.forEach(s => { const x = stat(s).rp; if (x && x.go) { const k = s.gg || '안 적음', q = S[k] = S[k] || [0, 0]; q[0]++; q[1] += +x.num || 1; } }); const E = Object.entries(S).sort((a, b) => b[1][0] - a[1][0]); m = E.length ? `<h2>초등학교별</h2><table class="tb"><tr><th>학교</th><th>학생</th><th>오시는 분</th></tr>${E.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v[0]}</td><td>${v[1]}</td></tr>`).join('')}</table>` : '<p class="mu">아직 신청이 없습니다.</p>'; }
    else if (!C) m = `<p class="mu">막대는 갑니다, 못 갑니다, 회신 없음 순서입니다. 반을 누르면 이름이 나옵니다.</p><div class="rows">${D.cl.map(c => { const z = tally(c); return `<button data-cc="${c.id}" aria-label="${esc(clsOf(c))} 갑니다 ${z.go}, 못 갑니다 ${z.no}, 회신 없음 ${z.non}"><b>${esc(clsS(c))}</b>${bar(z.go, z.no, z.non)}</button>`; }).join('')}</div>${GU.filter(s => stat(s).rp).length ? `<h3 class="mt">명단에 없는 분</h3><div class="g">${GU.filter(s => stat(s).rp).map(cellR).join('')}</div>` : ''}`;
    else m = `<div class="g">${C.st.map(cellR).join('')}</div>`;
    const ses = t.ses && D.ses.length ? `<h2 class="mt">수업별 오시는 집</h2><div class="rows w">${D.ses.map(x => { const n = P.filter(s => { const r = stat(s).rp; return r && r.go && (r.ses || []).includes(x.id); }).length; return `<div><b>${esc(SHEET.sesT(x))}</b><span>${n}집</span></div>`; }).join('')}</div>` : '';
    let ag = ''; if (own && !C && D.ty === 'meet' && D.ag.length) { const V = people().map(s => stat(s)).filter(x => x.vote && !x.came); ag = `<h2 class="mt">안건 사전투표 ${V.length}명</h2><table class="tb"><tr><th>안건</th><th>찬성</th><th>반대</th></tr>${D.ag.map((a, i) => `<tr><td>${esc(a)}</td><td>${V.filter(x => x.rp.v[i] === 1).length}</td><td>${V.filter(x => x.rp.v[i] === 0).length}</td></tr>`).join('')}</table><p class="mu sm">누가 어디에 투표했는지는 화면에 나오지 않습니다.${o.both ? ` 미리 투표하고 당일에 오신 ${o.both}명의 표는 현장에서 다시 투표하도록 뺐습니다.` : ''}</p>`; }
    const Q = D.q ? P.map(s => [s, stat(s).rp]).filter(x => x[1] && x[1].q) : [], qa = Q.length ? `<h2 class="mt">${esc(D.q)}</h2>${Q.map(([s, r]) => `<p class="qa"><b>${esc(whoOf(s.cl, s))}</b> ${esc(r.q)}</p>`).join('')}` : '';
    return `<section>${sum}<div class="row act"><button class="btn pri" data-a="status">참여 인원 현황표 (인쇄·PDF)</button><button class="btn" data-a="xlsx">엑셀로 받기</button></div>${m}${t.any ? '' : `<div class="row act"><button class="btn pri" data-a="all">전체에게 보내기</button><button class="btn" data-a="send" data-w="non">안 낸 집에 문자 보내기</button><button class="btn" data-a="msg">안 낸 집 알림 문구</button><button class="btn" data-a="sync">새로 고침</button></div>`}${t.any ? '<div class="row act"><button class="btn pri" data-a="all">전체에게 보내기</button><button class="btn" data-a="sync">새로 고침</button></div>' : ''}${ses}${ag}${qa}</section>`;
  }
  const cellR = s => { const x = stat(s).rp; return `<button data-stu="${s.k}" class="${!x ? 'no' : x.go ? 'ok' : ''}"><span>${s.cl.gu ? esc(s.gg || '') : s.n + '번'}</span>${esc(s.nm)}<em>${!x ? '회신 없음' : x.go ? `갑니다${ty().ses ? '' : ' ' + (x.num || 1) + '명'}` : stat(s).vote ? '투표함' : '못 갑니다'}</em></button>`; };
  const cellS = s => { const x = stat(s); return `<button data-stu="${s.k}" class="${x.came ? 'ok' : x.nt ? '' : 'no'}"><span>${s.cl.gu ? esc(s.gg || '명단 밖') : ty().staff ? esc(s.po || '') : s.n + '번'}</span>${esc(s.nm)}<em>${x.came ? (x.sg.length > 1 ? `서명 ${x.sg.length}명` : x.sg[0].sg ? '서명함' : '종이 서명') : esc(x.nt) || (x.rp && x.rp.go ? '오신다고 함' : '')}</em></button>`; };
  let vs = '';
  function signs(o, own) {
    const t = ty(), q = quo(), P = people(C), last = P.flatMap(s => stat(s).sg.map(g => ({ s, g }))).sort((a, b) => b.g.at - a.g.at), non = t.staff ? P.length - P.filter(s => stat(s).came).length : 0;
    return `<section><div class="fig"><div class="a"><b>${o.sign}</b>서명한 분</div>${t.staff ? `<div><b>${non}</b>아직</div>` : t.rv ? `<div><b>${o.num}</b>오신다고 한 분</div>` : ''}${o.gc && !t.any ? `<div><b>${o.gc}</b>명단에 없는 분</div>` : ''}${D.ty === 'meet' && D.qr && !C ? `<div class="qz"><strong>${o.cnt >= q ? `성원 되었습니다 (출석 ${o.cnt}명)` : `성원까지 ${q - o.cnt}명 남았습니다`}</strong><div class="gauge"><i style="width:${Math.min(100, o.vote / q * 100)}%"></i><i class="b" style="width:${Math.max(0, Math.min(100 - o.vote / q * 100, o.came / q * 100))}%"></i></div>기준 ${q}명 · 사전투표 ${o.vote}명 + 현장 ${o.came}명${o.gc ? ` · 명단에 없는 ${o.gc}명은 뺌` : ''}</div>` : ''}</div>
      ${last.length ? `<h2>방금 서명한 분</h2><div class="last">${last.slice(0, 6).map(({ s, g }) => `<div><span>${esc(clsS(s.cl) || s.gg || s.po || '')} ${esc(s.nm)}${g.rel ? ' · ' + esc(g.rel) : ''}</span>${g.sg ? `<img src="${esc(g.sg)}" alt="서명">` : '<i>종이 서명</i>'}</div>`).join('')}</div>` : '<p class="mu">아직 서명한 분이 없습니다.</p>'}
      <div class="row act"><button class="btn pri" data-a="reg">서명 등록부 (인쇄·PDF)</button><button class="btn" data-a="xlsx">엑셀로 받기</button>${t.staff ? '<button class="btn" data-a="names">서명한 분 이름 복사</button>' : t.any ? '' : '<button class="btn" data-a="send" data-w="abs">안 오신 집에 자료 보내기</button>'}<button class="btn" data-a="sync">새로 고침</button></div>
      ${C || D.cl.length === 1 ? `<div class="g">${(C || D.cl[0]).st.map(cellS).join('')}</div>` : D.cl.length ? `<div class="rows">${D.cl.map(c => { const z = tally(c), n = c.st.length; return `<button data-cc="${c.id}"><b>${esc(clsS(c))}</b><span class="bar"><i class="g" style="width:${z.came / n * 100}%">${z.came || ''}</i><i class="u" style="width:${100 - z.came / n * 100}%">${z.came ? '' : 0}</i></span></button>`; }).join('')}</div>` : ''}
      ${!C && GU.length ? `<h3 class="mt">${t.any ? '접수한 분' : '명단에 없는 분'}</h3><div class="g">${GU.map(cellS).join('')}</div>` : ''}
      ${own && !C && FB.length ? `<h2 class="mt">소감 ${FB.length}건${FB.some(f => f.n) ? ` · 만족도 평균 ${(FB.filter(f => f.n).reduce((a, f) => a + +f.n, 0) / FB.filter(f => f.n).length).toFixed(1)}점` : ''}</h2>${FB.filter(f => f.tx).map(f => `<p class="qa">${f.n ? `<b>${+f.n}점</b> ` : ''}${esc(f.tx)}</p>`).join('')}` : ''}</section>`;
  }

  /* ── 문자 보내기 ── */
  let sw = 'non', SMT = '';
  const TXT = { non: '[{학교}] {이름} 학생 보호자님, {행사}({날짜}, {장소}) 참석 여부를 여쭙습니다. 아래 링크에서 {마감}까지 회신해 주세요.', abs: '[{학교}] {이름} 학생 보호자님, 이번 {행사}에 함께하지 못하신 분께 자료를 보내 드립니다.' };
  const telS = s => (T[s.h] && T[s.h].t !== undefined ? T[s.h].t : s.t) || '', msgOf = s => SMT.replace(/\{이름\}/g, s.nm).replace(/\{행사\}/g, D.ti).replace(/\{날짜\}/g, kwhen(D)).replace(/\{장소\}/g, D.pl).replace(/\{마감\}/g, kday(D.due)).replace(/\{학교\}/g, D.sc) + '\n' + (sw === 'abs' && D.lk ? D.lk : stuUrl(D.id, s.k)), ls = s => ((T[s.h] || {}).ln || {})[sw];
  const target = () => ros(C).filter(s => { if (sw === 'all') return true; const x = stat(s); return sw === 'abs' ? !x.came : !x.rp; });
  VIEW.send = () => {
    const L = target(), H = L.filter(telS), N = L.filter(s => !telS(s)), nx = H.find(s => !ls(s));
    return head(sw === 'all' ? '학생별 링크로 보내기' : sw === 'abs' ? '안 오신 집에 자료 보내기' : '안 낸 집에 문자 보내기', `${C ? esc(clsOf(C)) + ' · ' : ''}${esc(D.ti)}`, BB) + (sw === 'abs' && !D.lk ? `<p class="note b">「내용 고치기」의 「행사 자료 링크」에 주소를 넣으면 그 링크가 함께 갑니다.${D.own === 0 ? ' 담당 선생님께 부탁해 주세요.' : ' <button class="btn s" data-a="edit">자료 링크 넣기</button>'}</p>` : '') + `
    <section class="card"><label class="f">문구<textarea id="smt" rows="4" maxlength="300">${esc(SMT)}</textarea></label><p class="mu sm">{이름}, {학교}, {행사}, {날짜}, {장소}, {마감}은 저절로 바뀌고, 맨 아래에 링크가 붙습니다.</p></section>
    <section class="card"><h2>보낼 집 ${H.length}곳</h2>${H.length ? `<div class="row">${nx ? `<a class="btn pri big" data-sm="${nx.k}" href="${esc(smsHref(telS(nx), msgOf(nx)))}">다음 문자 열기: ${esc(nx.nm)}</a>` : '<b>모두 한 번씩 열었습니다</b>'}<button class="btn" data-a="smx">학교 문자 시스템용 엑셀</button></div><p class="mu sm mt">휴대폰에서 누르면 번호와 문구가 채워진 문자 창이 열립니다. 한꺼번에 보내려면 엑셀을 학교 문자 시스템에 올리세요.</p>${H.map(s => `<div class="row3"><span>${esc(whoOf(s.cl, s))}<small>${telShow(telS(s)).replace(/-\d+-/, '-****-')}${ls(s) ? ` · ${when(ls(s))} 문자 창 엶` : ''}</small></span><a class="btn s" data-sm="${s.k}" href="${esc(smsHref(telS(s), msgOf(s)))}">문자 열기</a></div>`).join('')}` : `<p class="mu">${L.length ? '번호가 있는 학생이 없습니다. 아래에 붙여 넣어 주세요.' : '보낼 집이 없습니다.'}</p>`}</section>
    ${L.length ? `<section class="card"><h2>${N.length ? `번호 없는 학생 ${N.length}명` : '번호 고치기'}</h2>${N.length ? `<p class="mu">${esc(N.slice(0, 40).map(s => s.nm).join(', '))}${N.length > 40 ? ' …' : ''}</p>` : ''}<label class="f">번호 붙여 넣기<textarea id="tl" rows="5" placeholder="1&#9;강서율&#9;010-1234-5678"></textarea></label><div class="row mt"><button class="btn pri" data-a="tels">이 번호 넣기</button></div><p class="mu sm mt">번호는 잠가서 저장하고, 행사를 정리할 때 함께 지워집니다.</p></section>` : ''}`;
  };

  /* ── 전체에게 보내기: 모두에게 같은 글, 같은 링크 ── */
  let ak = 0; const AK = ['처음 알릴 때', '회신 다시 부탁할 때', '전날 알릴 때', '끝난 뒤 인사'], amk = () => 'am' + (ak || '');
  const allDef = () => { const eul = (D.ti.charCodeAt(D.ti.length - 1) - 44032) % 28 > 0, any = TY[D.ty].any, hi = any ? '' : '학부모님, 안녕하세요.\n', how = any ? '학생 이름을 적고' : '학생의 반과 이름을 적고'; return [
    `[${D.sc}] ${D.ti} 안내\n${hi}${kwhen(D)}, ${D.pl}에서 ${D.ti}${eul ? '을' : '를'} 엽니다.\n아래 링크에서 ${how} 참석 여부를 알려 주세요. ${kday(D.due)}까지 부탁드립니다.${D.ty === 'meet' && D.ag.length ? '\n못 오시는 분은 안건에 미리 투표하실 수 있습니다.' : ''}`,
    `[${D.sc}] ${D.ti} 참석 여부\n${hi}${kwhen(D)} ${D.ti}에 오시는지 아직 알려 주지 않으신 분은 ${kday(D.due)}까지 아래 링크에서 회신해 주세요. ${how} 한 번만 누르시면 됩니다.\n이미 회신하신 분은 그대로 두셔도 됩니다.`,
    `[${D.sc}] ${D.ti} 안내\n${hi}${D.ti}${eul ? '이' : '가'} ${kwhen(D)}, ${D.pl}에서 열립니다.\n${D.ty === 'open' ? '교실 앞에' : '입구에'} 붙은 QR을 휴대폰으로 찍고 서명한 뒤 들어오시면 됩니다. 회신하지 않으셨어도 오실 수 있습니다.`,
    `[${D.sc}] ${D.ti}에 함께해 주셔서 고맙습니다.\n바쁘신 가운데 시간을 내어 주신 덕분에 행사를 잘 마쳤습니다.${D.lk ? '\n자료는 아래 링크에서 보실 수 있습니다.' : ''}`][ak]; };
  const allTxt = () => D[amk()] ?? allDef(), allLk = () => ak < 2 ? comUrl(D.id) : ak === 3 && D.lk || '', allMsg = () => (allTxt().trim() + '\n' + allLk()).trim();
  VIEW.all = () => {
    const any = ty().any, P = ros(C), H = P.filter(telS), N = P.length - H.length, sh = !!navigator.share;
    return head('전체에게 보내기', `${C ? esc(clsOf(C)) + ' · ' : ''}${esc(D.ti)} 참석 여부`, BB) + `
    <div class="chips">${AK.map((x, i) => `<button class="chip" data-a="ak" data-v="${i}" aria-pressed="${ak === i}">${x}</button>`).join('')}</div><section class="card"><label class="f">보낼 문구<textarea id="amt" rows="7" maxlength="900">${esc(allTxt())}</textarea></label><p class="mu sm">${allLk() ? `맨 아래에 ${ak < 2 ? '회신' : '자료'} 링크가 저절로 붙습니다. ` : ''}모든 집이 같은 글을 받으니 한 번에 보내면 됩니다.</p>
      <div class="row"><button class="btn pri big" data-a="allCp">${allLk() ? '문구와 링크 복사' : '문구 복사'}</button>${sh ? '<button class="btn big" data-a="allSh">카톡·알림장 앱으로 보내기</button>' : ''}</div><p class="mu mt" style="margin-bottom:0">복사한 글을 학교 문자 시스템이나 알림장 앱에 붙이고 받는 사람을 ${C ? '우리 반' : '전체 학부모'}로 고르면 끝납니다.</p></section>
    ${any ? '' : `${C || D.own === 0 ? '' : `<section class="card"><h2>담임 선생님께 부탁하기</h2><p class="mu">학급 알림방에 올려 달라는 말과 문구를 함께 복사합니다. 교직원 메신저에 한 번만 붙이세요.</p><button class="btn" data-a="allT">담임용 문구 복사</button></section>`}
    <section class="card"><h2>학교 문자 시스템에 번호를 넣어야 하면</h2>${H.length ? `<p>보호자 번호 ${H.length}명${N ? ` · 번호 없는 학생 ${N}명` : ''}</p><div class="row"><button class="btn" data-a="allTel">번호 모두 복사</button><button class="btn" data-a="allX">번호와 문구 엑셀</button><button class="btn" data-a="send" data-w="all">학생별 링크로 보내기</button></div>` : '<p class="mu">학교 문자 시스템에 학부모 번호가 이미 있으면 넣지 않아도 됩니다.</p>'}
      <details class="mt"><summary>번호 붙여 넣기</summary><textarea id="tl" rows="5" aria-label="보호자 번호" placeholder="${C ? '1&#9;강서율&#9;010-1234-5678' : '2&#9;3&#9;1&#9;강서율&#9;010-1234-5678'}"></textarea><div class="row mt"><button class="btn" data-a="tels">이 번호 넣기</button></div></details></section>`}`;
  };

  /* ── 안내장(가정통신문) ── */
  VIEW.letter = () => {
    const v = k => esc(LETTER.val(D, k)), F = (k, n, o = '') => `<label class="f">${n}<input data-k="${k}" value="${v(k)}" ${o}></label>`, A = (k, n, r) => `<label class="f mt">${n}<textarea data-k="${k}" rows="${r}">${v(k)}</textarea></label>`;
    return head('안내장 만들기', esc(D.ti), BB) + `<div class="two"><section class="card"><p class="mu">행사 내용으로 채워 두었습니다. 우리 학교에 맞게 고치면 오른쪽 종이가 바로 바뀝니다.</p><div class="g2">${F('no', '통신문 번호', 'maxlength="30"')}${F('ld', '나가는 날', 'type="date"')}</div><div class="mt">${F('tel', '문의 (부서와 전화)', 'maxlength="30" placeholder="교육과정부 031-000-0000"')}</div>
      ${A('lm', '인사말', 5)}${A('pg', D.ty === 'open' ? '일정 (한 줄에 시각과 내용, 비우면 빠집니다)' : '진행 순서 (한 줄에 시각과 내용, 비우면 빠집니다)', D.ty === 'open' ? 2 : 6)}${A('nt', '알려 드릴 것 (한 줄에 하나)', 5)}
      ${ty().any ? '' : `<label class="chk"><input type="checkbox" data-c="slip" ${+LETTER.val(D, 'slip') ? 'checked' : ''}>아래쪽에 잘라 내는 종이 회신서 넣기</label>`}<p class="mu sm">날짜, 장소, 안건, 수업은 「내용 고치기」에서 바꿉니다. <button class="btn s" data-a="edit">내용 고치기</button></p>
      <div class="row mt"><button class="btn pri big" data-a="ltP">인쇄</button><button class="btn big" data-a="ltF">PDF 파일로 저장</button><button class="btn big" data-a="ltW">한글·워드 파일로 받기</button></div><p class="mu sm mt" style="margin-bottom:0">받은 파일은 한글에서 열어 학교 양식에 맞게 더 고칠 수 있습니다. QR도 그대로 들어 있습니다.</p></section><div class="pv"><div id="lpv"></div></div></div>`;
  };
  const pvw = () => { const e = $('#lpv'); if (e) e.innerHTML = LETTER.html(D, comUrl(D.id)).join(''); }; let pvt = 0;

  /* ── 할 일: 안내장부터 정리까지 날짜순. D.td 에 한 일을 적습니다 ── */
  function todos() {
    const t = ty(), E = D.date, U = D.due, up = d => { const p = D.pubAt ? new Date(D.pubAt) : new Date(), q = `${p.getFullYear()}-${pad(p.getMonth() + 1)}-${pad(p.getDate())}`; return d < q ? (q < E ? q : E) : d; }, L = [];
    if (t.rv) L.push(['letter', up(shift(E, -14)), '안내장 내보내기', '가정통신문에 회신 QR이 들어 있습니다', '안내장 만들기', 'letter'], ['m0', up(shift(E, -14)), '전체에게 참석 여부 묻기', '학교 문자 시스템이나 알림장에 붙여 넣습니다', '문구 열기', 'all', 0]);
    if (!t.any && !t.staff) L.push(['links', up(shift(E, -14)), '담임 선생님께 반 링크 나눠 주기', '담임은 자기 반 회신만 봅니다', '링크 열기', 'links']);
    L.push(['try', up(shift(E, -5)), '내 휴대폰으로 QR 서명 연습하기', '등록부에는 들어가지 않습니다', '연습 QR 열기', 'try']);
    if (t.rv) L.push(['m1', up(shift(U, -1)), '회신 한 번 더 부탁하기', `마감은 ${kday(U)}입니다`, '문구 열기', 'all', 1], ['stat', up(shift(U, 1) > E ? E : shift(U, 1)), '참석 인원 뽑기', '의자와 유인물 수를 맞춥니다', '현황표 열기', 'status']);
    L.push(['poster', up(shift(E, -1)), '입구 QR 안내문 인쇄하기', t.ses ? '수업마다 한 장씩 나옵니다' : '두세 장 뽑아 입구에 붙입니다', '인쇄', 'poster'], ['paper', up(shift(E, -1)), '종이 등록부 한 벌 뽑아 두기', '인터넷이 끊기거나 휴대폰이 없을 때 씁니다', '인쇄', 'regBlank']);
    if (t.rv) L.push(['m2', up(shift(E, -1)), '전날 한 번 더 알리기', '시간과 장소, QR 서명을 안내합니다', '문구 열기', 'all', 2]);
    L.push(['live', E, '입구 화면에 QR 띄우기', `서명은 ${ktime(D.st)} 30분 전에 열립니다`, '크게 띄우기', 'live'], ['keep', shift(E, 1), '보관용 PDF 받기', '서버 자료를 지워도 남습니다', 'PDF 받기', 'keepAll'], ['rep', shift(E, 1), '결과 보고 쓰기', '일시, 참석 인원, 성원을 정리해 드립니다', '문구 복사', 'report']);
    if (t.rv) L.push(['m3', shift(E, 1), '고맙다는 인사 보내기', D.lk ? '행사 자료 링크도 함께 갑니다' : '', '문구 열기', 'all', 3]); L.push(['end', D.end, '서버 자료 지우기', '학생 이름과 서명을 남기지 않습니다', '정리하기', 'close']);
    return L.map((x, i) => ({ k: x[0], d: x[1], t: x[2], s: x[3], b: x[4], a: x[5], v: x[6], i, ok: !!(D.td || {})[x[0]] })).sort((a, b) => a.d.localeCompare(b.d) || a.i - b.i);
  }
  function todoCard() {
    const L = todos(), N = L.filter(x => !x.ok), n = L.length - N.length, row = x => `<div class="td${x.ok ? ' ok' : x.d <= today() ? ' now' : ''}"><label class="ck"><input type="checkbox" data-td="${x.k}"${x.ok ? ' checked' : ''}><span>${x.t}<small><b>${x.d === today() && !x.ok ? '오늘' : esc(kday(x.d))}</b>${x.s ? ' · ' + esc(x.s) : ''}</small></span></label><button class="btn s" data-a="${x.a}" data-k="${x.v ?? ''}" data-do="${x.k}">${x.b}</button></div>`;
    return `<section class="card todo"><h2>할 일 <small class="mu">${n} / ${L.length}</small></h2>${N.length ? N.slice(0, 3).map(row).join('') : '<p>모두 마쳤습니다.</p>'}<details id="tdl"${tdo ? ' open' : ''}><summary>처음부터 끝까지 보기</summary>${L.map(row).join('')}</details></section>`;
  }
  let tdo = 0;
  function report() {
    const t = ty(), o = tally(), q = quo(), G = [...new Set(D.cl.map(c => c.g))].filter(Boolean), out = [`${D.ti} 결과 보고`, '', `일시: ${kfull(D.date)} ${D.st}~${D.en}`, `장소: ${D.pl}`], gn = GU.filter(s => stat(s).came).length;
    out.push(t.staff ? `참석: ${o.came}명 (대상 ${ros().length}명)` : t.any ? `참석: ${o.sign}명 (학생 ${gn}명의 가정)` : `참석: 보호자 ${o.sign}명 (학생 ${o.came}명의 가정${gn ? `, 명단 밖 ${gn}가정` : ''})`);
    if (t.staff) { const N = ros().filter(s => !stat(s).came), M = {}; N.forEach(s => { const k = stat(s).nt || '사유 미기재'; M[k] = (M[k] || 0) + 1; }); if (N.length) out.push(`불참: ${N.length}명 (${Object.entries(M).map(x => `${x[0]} ${x[1]}`).join(', ')})`); }
    if (!t.any && !t.staff && G.length > 1) out.push(`학년별 참석 가정: ${G.map(g => `${g}학년 ${ros().filter(s => s.cl.g === g && stat(s).came).length}`).join(', ')}`);
    if (D.ty === 'meet' && D.qr) out.push(`성원: 회원 ${+D.qb || ros().length}명의 ${D.qd}분의 1인 ${q}명 이상, 출석 ${o.cnt}명 (현장 ${o.came}명, 사전투표 ${o.vote}명)${o.cnt >= q ? '으로 성원됨' : '으로 성원되지 않음'}`);
    if (D.ty === 'meet' && D.ag.length) { const V = people().map(stat).filter(x => x.vote && !x.came); out.push('안건', ...D.ag.map((a, i) => `  ${i + 1}. ${a}: 사전투표 찬성 ${V.filter(x => x.rp.v[i] === 1).length}, 반대 ${V.filter(x => x.rp.v[i] === 0).length} / 현장 찬성    , 반대    `)); }
    if (t.ses) out.push('수업별 참관', ...D.ses.map(x => `  ${SHEET.sesT(x)}: ${people().reduce((a, s) => a + stat(s).sg.filter(g => g.ses === x.id).length, 0)}명`)); const S = FB.filter(f => f.n); if (S.length) out.push(`만족도: 5점 만점에 평균 ${(S.reduce((a, f) => a + +f.n, 0) / S.length).toFixed(1)}점 (응답 ${S.length}명)`);
    out.push('', `붙임  ${t.rv ? '참석 현황 및 ' : ''}서명 등록부 1부.  끝.`); return out.join('\n');
  }

  /* ── 한 사람 ── */
  function person(s) {
    const x = stat(s), t = ty(), sn = i => { const q = (D.ses || []).find(z => z.id === i); return q ? SHEET.sesT(q) : ''; }, url = stuUrl(D.id, s.k); let rel = '어머니', nt = x.nt, ps = vs || (D.ses && D.ses[0] || {}).id || '';
    return box(`<h2>${esc(whoOf(s.cl, s))}${s.po ? ' · ' + esc(s.po) : ''}</h2>${t.rv ? `<p class="lb">회신</p><div class="yn"><button data-g="1" aria-pressed="${!!(x.rp && x.rp.go)}">갑니다</button><button data-g="0" aria-pressed="${!!(x.rp && !x.rp.go)}">못 갑니다</button></div><p class="mu sm">${x.rp ? `${x.rp.by ? '선생님이 표시' : '학부모 회신'} · ${when(x.rp.at)}${x.rp.go && !t.ses ? ` · ${x.rp.num || 1}명` : ''}${x.vote ? ' · 안건 사전투표 함' : ''}` : '전화나 종이로 알려 오셨으면 눌러 표시하세요.'}</p>` : ''}
      <p class="lb">서명</p>${x.sg.length ? x.sg.map((g, i) => `<div class="row sgl"><span>${esc(g.rel || '')} ${esc(g.nm || '')}${sn(g.ses) ? `<small>${esc(sn(g.ses))}</small>` : ''}<small>${when(g.at)}</small></span>${g.sg ? `<img src="${esc(g.sg)}" alt="서명">` : '<i>종이 서명</i>'}<button class="x" data-rm="${i}">지우기</button></div>`).join('') : '<p class="mu">아직 서명하지 않았습니다.</p>'}
      ${t.ses && D.ses.length ? `<label class="f">수업<select id="pse">${D.ses.map(q => `<option value="${q.id}" ${q.id === ps ? 'selected' : ''}>${esc(SHEET.sesT(q))}</option>`).join('')}</select></label>` : ''}<div class="row mt">${t.staff ? '' : `<label class="f" style="flex:0 1 130px">관계<select id="prl">${['어머니', '아버지', '조부모', '그 밖의 보호자'].map(r => `<option>${r}</option>`).join('')}</select></label>`}<button class="btn" style="align-self:flex-end" value="paper">종이에 서명함</button></div>
      <label class="f mt">등록부 비고<input id="pnt" maxlength="20" value="${esc(nt)}" ${t.staff ? 'list="ntl" placeholder="출장"' : ''}></label>${t.staff ? '<datalist id="ntl"><option>출장</option><option>조퇴</option><option>연가</option><option>병가</option><option>수업</option></datalist>' : ''}
      <div class="row end">${t.staff || s.cl.gu ? '' : '<button class="btn s" value="link">이 집 링크 복사</button>'}<button class="btn pri" value="ok">확인</button></div>`, d => {
      d.addEventListener('input', e => { if (e.target.id === 'pnt') nt = e.target.value.trim(); if (e.target.id === 'prl') rel = e.target.value; if (e.target.id === 'pse') ps = e.target.value; });
      d.addEventListener('click', async e => {
        const g = e.target.closest('[data-g]'), r = e.target.closest('[data-rm]');
        try {
          if (g) { await mark(s, { rp: { go: +g.dataset.g, num: 1, ses: [], v: [], q: '', at: now() } }); $$('[data-g]', d).forEach(b => b.setAttribute('aria-pressed', b === g)); toast('표시했습니다'); }
          if (r) { const o = x.sg[+r.dataset.rm], z = T[s.h] || {}, same = q => (q.ses || '') === (o.ses || '') && q.rel === o.rel && (q.nm || '') === (o.nm || ''); await mark(s, { x: [...(z.x || []), ...((X[s.k] || { s: [] }).s.filter(same).map(q => q.id))], p: (z.p || []).filter(q => !same(q)) }); r.closest('.sgl').remove(); toast('지웠습니다'); }
        } catch (er) { toast(er.message); }
      });
    }).then(async v => {
      try { if (v && nt !== x.nt) await mark(s, { nt }); if (v === 'paper') { await mark(s, { p: [...((T[s.h] || {}).p || []), { rel: t.staff ? '' : rel, nm: '', ses: t.ses ? ps : '', at: now() }] }); toast(s.nm + ' 종이 서명으로 표시했습니다'); } if (v === 'link') copy(`[${D.sc}] ${D.ti} (${kwhen(D)}, ${D.pl})\n${s.nm} 학생 보호자님, 아래 링크에서 참석 여부를 알려 주세요.\n${url}`, '문구와 링크를 복사했습니다'); } catch (e) { toast(e.message); } if (V === 'board') draw();
    });
  }

  /* ── 등록부와 엑셀 ── */
  const rowOf = (s, g, x) => ({ c: ty().staff ? s.po || s.gg || '' : s.cl.gu ? s.gg || '' : s.cl.g ? clsOf(s.cl) : clsS(s.cl), s: s.nm, nm: g && g.nm, rel: g && g.rel, sg: g && g.sg, pp: g && !g.sg, nt: x.nt, at: g && g.at });
  function regRows(ses, all) { const out = []; people(C).forEach(s => { const x = stat(s), g = x.sg.filter(q => !ses || (q.ses || '') === ses); if (g.length) g.forEach(q => out.push(rowOf(s, q, x))); else if (all) out.push(rowOf(s, null, x)); }); return out; }
  /* 종이로 낼 것 두 가지(인쇄, PDF 파일)를 한곳에서 */
  async function out(how, name, S) {
    if (how !== 'pdf') return SHEET.print(S); toast('PDF를 만드는 중입니다');
    try { save(`${D.date} ${D.ti}${C ? ' ' + clsOf(C) : ''} ${name}.pdf`, await PDF.make(S)); toast(`PDF 파일을 받았습니다 (${S.length}쪽)`); } catch (e) { toast(e.message); }
  }
  const HOW = '<div class="row"><button class="btn pri big" value="pdf">PDF 파일로 저장</button><button class="btn big" value="print">인쇄</button><button class="btn" value="">닫기</button></div>', radio = (n, v, t, on) => `<label class="ck"><input type="radio" name="${n}" value="${v}"${on ? ' checked' : ''}> ${t}</label>`;
  async function choose(html) { let k = '', c = 0; const get = d => { k = (d.querySelector('input[type=radio]:checked') || {}).value || ''; c = d.querySelector('input[type=checkbox]:checked') ? 1 : 0; }, v = await box(html + HOW, d => { get(d); d.addEventListener('change', () => get(d)); }); return v && { how: v, k, c }; }
  function regSheets(all) { const S = ty().ses && D.ses.length, G = S ? D.ses.map(x => [x.id, SHEET.sesT(x)]).filter(x => all || regRows(x[0]).length) : [['', '']]; return !G.length || (!S && !regRows('', all).length) ? [] : G.flatMap(([i, n]) => SHEET.reg(D, regRows(i, all && !S), n, 0, set.ap)); }
  async function register() {
    const t = ty(), v = await choose(`<h2>서명 등록부</h2><p>${t.staff ? '명단 순서대로' : t.any ? '초등학교와 학생 이름, 보호자 관계, 서명이 접수한 순서대로' : '학년 반, 학생 이름, 보호자 관계, 서명이 반과 번호 순서대로'} 나옵니다.</p>${radio('k', 'on', '서명한 분만', 1)}${t.any ? '' : radio('k', 'all', '명단 전체 (안 오신 분은 빈칸)')}<label class="ck"><input type="checkbox"${set.ap ? ' checked' : ''}> 결재란 넣기 (담당, 부장, 교감, 교장)</label>`); if (!v) return; if (!!set.ap !== !!v.c) { set.ap = v.c; saveSet().catch(() => { }); }
    const S = regSheets(v.k === 'all'); S.length ? out(v.how, '서명 등록부', S) : toast('아직 서명한 분이 없습니다');
  }
  /* 참여 인원 현황 */
  function statRows() {
    const t = ty(), row = (n, L, all) => { const o = [n, all ? L.length : 0, 0, 0, 0, 0, 0]; L.forEach(s => { const x = stat(s); if (x.rp) { if (x.rp.go) { o[2]++; o[3] += +x.rp.num || 1; } else o[4]++; } else if (all) o[5]++; if (x.came) o[6]++; }); return o; }; let R = [];
    if (t.any) { const S = {}; GU.forEach(s => (S[s.gg || '안 적음'] = S[s.gg || '안 적음'] || []).push(s)); R = Object.entries(S).map(([k, L]) => row(k, L)).sort((a, b) => b[2] - a[2]); }
    else { R = (C ? [C] : D.cl).map(c => row(clsOf(c), c.st, 1)); const L = C ? [] : GU.filter(s => stat(s).rp || stat(s).came); if (L.length) R.push(row('명단에 없는 분', L)); }
    return [R, R.reduce((a, r) => a.map((v, i) => i ? v + r[i] : v), ['합계', 0, 0, 0, 0, 0, 0])];
  }
  function statSheets(nm) {
    const t = ty(), [R, sum] = statRows(), P = people(C), S = t.ses && D.ses.length, sn = i => { const q = D.ses.find(z => z.id === i); return q ? SHEET.sesT(q) : ''; }, G = GU.filter(s => stat(s).rp || stat(s).came);
    const more = S ? `<table class="ss"><thead><tr><th>수업</th><th style="width:30mm">오시는 집</th></tr></thead><tbody>${D.ses.map(x => `<tr><td>${esc(SHEET.sesT(x))}</td><td>${P.filter(s => { const q = stat(s).rp; return q && q.go && (q.ses || []).includes(x.id); }).length}</td></tr>`).join('')}</tbody></table>` : '', out = SHEET.stat(D, R, sum, S && R.length + D.ses.length > 18 ? '' : more);
    if (S && R.length + D.ses.length > 18) out.push(`<div class="sheet a4 reg st"><h1>수업별 오시는 집</h1>${more}</div>`); if (!nm) return out;
    const one = (s, a) => { const x = stat(s), q = x.rp; return [a, s.nm, q ? (q.go ? '참석' : '불참') : '미회신', q && q.go ? (S ? (q.ses || []).map(sn).join(' / ') : (q.num || 1) + '명') : '', x.sg.map(g => g.rel).filter(Boolean).join(', ') || (x.came ? '서명' : '')]; }, H = a => [[a, a === '번호' ? 16 : 42], ['학생', 36], ['회신', 26], S ? ['보러 갈 수업', 0] : ['오시는 분', 28], ['서명한 보호자', S ? 34 : 0]], cap = L => { const n = f => L.filter(s => f(stat(s).rp)).length; return `참석 ${n(q => q && q.go)} · 불참 ${n(q => q && !q.go)} · 미회신 ${n(q => !q)}`; };
    if (!t.any) (C ? [C] : D.cl).forEach(c => out.push(...SHEET.names(D, clsOf(c), H('번호'), c.st.map(s => one(s, s.n)), cap(c.st)))); if (!C && G.length) out.push(...SHEET.names(D, t.any ? '신청한 학생' : '명단에 없는 분', H(t.any ? '초등학교' : '학년 반'), G.map(s => one(s, s.gg || '')), `${G.length}명`)); return out;
  }
  async function status() {
    const v = await choose(`<h2>참여 인원 현황표</h2><p>지금까지 들어온 회신으로 ${ty().any ? '초등학교별' : '전체와 반별'} 참석${ty().any ? '' : ', 불참, 미회신'} 인원을 셉니다.</p>${radio('k', 'n', '인원표만', 1)}${radio('k', 'nm', ty().any ? '학생 이름까지' : '반별 이름까지 (한 반에 한 장)')}`);
    if (v) out(v.how, '참석 현황', statSheets(v.k === 'nm'));
  }
  const keepAll = () => out('pdf', '보관용', [...(ty().rv ? statSheets(1) : []), ...regSheets(false)]);
  function book() {
    const t = ty(), H = a => a.map(v => ({ v, s: 1 })), who = s => t.staff ? [s.po || s.gg || '', s.nm] : t.any ? [s.gg || '', s.nm] : [s.cl.gu ? s.gg || '' : clsOf(s.cl), s.cl.gu ? '' : s.n, s.nm], hw = t.staff ? ['직위', '성명'] : t.any ? ['초등학교', '학생'] : ['학년 반', '번호', '학생'], sn = i => { const q = (D.ses || []).find(z => z.id === i); return q ? SHEET.sesT(q) : ''; }, P = people(C), w = [14, 10, 12, 16, 14, 14, 24, 24];
    const R1 = P.flatMap(s => { const x = stat(s); return (x.sg.length ? x.sg : [null]).map(g => [...who(s), g ? '참석' : '', g ? g.rel || '' : '', g ? g.nm || '' : '', ...(t.ses ? [g ? sn(g.ses) : ''] : []), g ? (g.sg ? '휴대폰·태블릿' : '종이') : '', g ? when(g.at) : '', x.nt]); });
    const out = [{ n: '참석', w, freeze: 1, rows: [H([...hw, '참석', '보호자 관계', '보호자 성함', ...(t.ses ? ['수업'] : []), '서명 방법', '서명한 때', '비고']), ...R1] }];
    if (t.rv) { const [R, z] = statRows(); out.push({ n: '인원 현황', w: [18, 10, 10, 12, 10, 10, 14], freeze: 1, rows: [H([t.any ? '초등학교' : '학년 반', '학생', '참석', '오시는 분', '불참', '미회신', '서명한 학생']), ...R, H(z)] }); }
    if (t.rv) out.push({ n: '미리 회신', w, freeze: 1, rows: [H([...hw, '회신', '인원', ...(t.ses ? ['수업'] : []), ...(D.ty === 'meet' ? ['사전투표'] : []), ...(D.q ? [D.q] : []), '회신한 때']), ...P.map(s => { const x = stat(s), r = x.rp; return [...who(s), r ? (r.go ? '갑니다' : '못 갑니다') : '회신 없음', r && r.go ? r.num || 1 : '', ...(t.ses ? [r && r.go ? (r.ses || []).map(sn).join(' / ') : ''] : []), ...(D.ty === 'meet' ? [x.vote ? '함' : ''] : []), ...(D.q ? [(r && r.q) || ''] : []), r ? when(r.at) : '']; })] });
    if (!C && D.own !== 0 && D.ty === 'meet' && D.ag.length) { const L = people().map(stat).filter(x => x.vote && !x.came); out.push({ n: '사전투표', w: [50, 10, 10], rows: [H(['안건', '찬성', '반대']), ...D.ag.map((a, i) => [a, L.filter(x => x.rp.v[i] === 1).length, L.filter(x => x.rp.v[i] === 0).length])] }); }
    if (!C && D.own !== 0 && FB.length) out.push({ n: '소감', w: [10, 80], rows: [H(['만족도', '소감']), ...FB.map(f => [f.n || '', f.tx || ''])] }); return Files.xlsx(out);
  }

  /* ── 열고 닫기 ── */
  async function openDoc(id) { const d = docs[id]; if (!d.pubAt) { D = d; C = null; R = {}; T = {}; X = {}; GU = []; tie(d); return go('edit'); } D = d; toast('현황판을 여는 중입니다'); await open(d, null); tab = d.date <= today() ? 's' : 'r'; go('board'); }
  async function openCls(m) {
    let p, c; try { const [a, b] = await Promise.all([api(ROOM(m.d) + '/pub'), api(`${ROOM(m.d)}/c/${m.c}`)]); p = a && JSON.parse(a.j); c = b && await unlock(m.s, 'cls', b); } catch (e) { if (/인터넷|서버/.test(e.message)) { off = e.message; return go('home'); } }
    if (!p || !c) { mine = mine.filter(x => x.d !== m.d || x.c !== m.c); await keep(); go('home'); return tell('우리 반 현황을 열 수 없습니다', '담당 선생님이 행사를 정리했거나 링크가 바뀌었습니다. 새 링크를 받아 주세요.'); }
    const d = { ...p, id: m.d, own: 0, pubAt: 1, gate: c.gate, og: c.og || [], gu: null, cl: [{ ...c, id: m.c, sec: m.s }] }, e = { ...m, n: clsOf(c), ti: p.ti, date: p.date }; mine = [e, ...mine.filter(x => x.d !== m.d || x.c !== m.c)].slice(0, 20); await keep(); cal(); await open(d, d.cl[0]); tab = p.date <= today() ? 's' : 'r'; go('board');
  }
  async function kill(id) {
    const d = docs[id]; if (!d) return; if (!D || D.id !== id) await open(d, null); const n = tally().sign;
    if (!await ask('서버 자료를 지울까요?', `「${d.ti}」의 명단과 회신, 서명 ${n}건이 모두 사라집니다. 되돌릴 수 없습니다. 등록부 PDF와 엑셀은 먼저 받아 두세요.`, '지우기', 1)) { if (V === 'home') D = null; return; }
    try { await api(ROOM(id), 'DELETE'); await api(`${BOX()}/${id}`, 'DELETE'); } catch (e) { return toast(e.message); }
    clearTimeout(sv); sv = 0; LS.del('chamseok.desk.' + id); LS.del('chamseok.me.' + id); delete docs[id]; D = null; if (d.pubAt) LOG = [{ ti: d.ti, date: d.date, n, d: today() }, ...LOG].slice(0, 50); saveSet().catch(() => { }); cal(); go('home'); toast('지웠습니다');
  }
  const clsUrl = c => `${HOME}#c=${D.id}.${c.id}.${c.sec}`, keyUrl = () => `${HOME}#t=${bx.id}.${bx.key}`, pwUrl = async () => SAFE.on ? `${BASE}#k=${await SAFE.enc({ id: bx.id, key: bx.key })}` : keyUrl();
  const check = () => { const t = ty(), e = []; if (!D.ti.trim()) e.push('행사 이름을 적어 주세요'); if (!D.sc.trim()) e.push('학교 이름을 적어 주세요'); if (!D.date) e.push('날짜를 골라 주세요'); if (!D.st || !D.en || D.en <= D.st) e.push('시작과 끝 시각을 확인해 주세요'); if (t.rv && (!D.due || D.due > D.date)) e.push('회신 마감은 행사 날이거나 그 전이어야 합니다'); if (!D.end || D.end < D.date) e.push('자료 지울 날은 행사 뒤여야 합니다'); if (t.ses && !D.ses.length) e.push('공개하는 수업을 한 줄 이상 적어 주세요'); if (D.lk && !/^https?:\/\//.test(D.lk)) e.push('행사 자료 링크는 https:// 로 시작해야 합니다'); if (e.length) toast(e[0]); return !e.length; };
  const prog = async (b, f) => { const t = b.textContent; b.disabled = true; b.textContent = '올리는 중'; try { return await f(m => { b.textContent = '올리는 중 ' + m; }); } catch (e) { toast(e.message); } finally { b.disabled = false; b.textContent = t; } };
  const shift = (d, n) => { const x = pd(d); x.setDate(x.getDate() + n); return ymd(x); };
  /* 회신 마감: 행사 3일 전. 주말이면 그 앞 금요일 */
  const dueOf = d => { let x = shift(d, -3); while ([0, 6].includes(pd(x).getDay())) x = shift(x, -1); return x; };
  function fresh(k) { const t = TY[k], d = shift(today(), 14); D = { id: rid(9), ty: k, ti: t.ti, sc: set.sc || '', sy: syear(d), date: d, st: t.st, en: t.en, pl: t.pl, due: dueOf(d), end: shift(d, 30), msg: '', af: '', lk: '', ag: [], ses: [], q: t.q || '', nm: t.staff ? 0 : 1, fb: t.fb || 0, gt: 1, qr: k === 'meet' ? 1 : 0, qb: '', qd: 10, op: 'a', cl: [], at: Date.now(), ...(set.tel ? { tel: set.tel } : {}), ...((set.tpl || {})[k] || {}) }; if ((set.tpl || {})[k]) D.old = 1; C = null; R = {}; T = {}; X = {}; GU = []; FB = []; tab = 'r'; }

  const ACT = {
    home: async () => { if (sv) await saveD().catch(() => { }); D = null; C = null; go('home'); }, retry: () => location.reload(), edit: () => go('edit'), roster: () => go('roster'), share: () => go('share'), lock: () => SAFE.now(),
    board: () => { if (D.first) { D.first = 0; } go('board'); }, live: () => go('live'), sync: async () => { while (busy) await new Promise(r => setTimeout(r, 80)); await sync(); draw(); toast(off || '새로 고쳤습니다'); }, make: b => { fresh(b.dataset.t); go('edit'); },
    toRoster: async () => { if (!check()) return; try { await needPw(); set.sc = D.sc; await saveD(); saveSet().catch(() => { }); go('roster'); } catch (e) { toast(e.message); } },
    pub: async b => { if (!check()) { if (V !== 'edit') go('edit'); return; } await needPw(); if (!b.isConnected) { draw(); b = $('[data-a=pub]') || b; } set.sc = D.sc; const r = await prog(b, publish); if (!r) return; if (r === 'first') { D.first = 1; await open(D, null); go('share'); } else { await open(D, null); go('board'); toast('올렸습니다'); } },
    rsAdd: () => useRoster(readRos($('#rs').value)), rsFile: () => $('#rfile').click(), rsLast: () => useRoster({ list: set[ty().staff ? 'rs' : 'ro'].map(x => ({ ...x })), bad: [] }), rsDg: () => fromDg().catch(e => toast(e.message || '명단을 불러오지 못했습니다')),
    rsCls: async b => { const c = D.cl.find(x => x.id === b.dataset.id), s = ty().staff; let t = ''; const v = await box(`<h2>${s ? '교직원' : esc(clsOf(c))}</h2><p class="mu">${s ? '한 줄에 「직위 이름」.' : '한 줄에 「번호 이름 보호자번호」. 번호는 없어도 됩니다.'} 줄을 지우거나 더하면 됩니다.</p><textarea rows="12" id="rc" aria-label="명단">${esc(c.st.map(x => (s ? [x.po, x.nm] : [x.n, x.nm, x.t ? telShow(x.t) : '']).join(' ').trim()).join('\n'))}</textarea><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">이대로 바꾸기</button></div>`, d => { d.addEventListener('click', () => { t = $('#rc', d).value; }, true); }); if (!v) return; if (s) return useRoster(staffList(t)); const x = ROSTER.text(t, { g: c.g, c: c.c }); await useRoster({ list: [...D.cl.filter(q => q !== c).flatMap(q => q.st.map(z => ({ g: q.g, c: q.c, n: z.n, nm: z.nm, t: z.t }))), ...x.list.map(z => ({ ...z, g: c.g, c: c.c }))], bad: x.bad }); },
    png: async () => save(`${D.ti} 회신 QR.png`, await SHEET.png(comUrl(D.id))), letter: () => go('letter'), ltP: () => { remember(); SHEET.print(LETTER.html(D, comUrl(D.id))); }, ltF: () => { remember(); out('pdf', '안내장', LETTER.html(D, comUrl(D.id))); },
    ltW: async () => { remember(); save(`${D.date} ${D.ti} 안내장.docx`, await LETTER.docx(D, comUrl(D.id))); toast('파일을 받았습니다. 한글에서 열면 됩니다'); },
    try: () => { const s = ty().ses && D.ses[0], u = tryUrl(D.id, D.gate, s && s.id); return box(`<h2>QR 서명 연습</h2><p>휴대폰 카메라로 찍어 당일과 똑같이 서명해 보세요. 명단에 있는 아무 학생 이름이나 넣으면 됩니다. 등록부에는 들어가지 않습니다.</p><div class="qr" style="max-width:240px;margin:0 auto 12px">${qrSvg(u)}</div><div class="row end"><button class="btn" value="cp">연습 링크 복사</button><button class="btn pri" value="">닫기</button></div>`).then(v => v && copy(u, '연습 링크를 복사했습니다')); },
    report: async () => { const x = report(); await copy(x, '결과 보고 문구를 복사했습니다'); await box(`<h2>결과 보고</h2><p class="mu">복사해 두었습니다. 공문이나 한글 문서에 붙여 넣으세요.</p><textarea rows="14" readonly aria-label="결과 보고">${esc(x)}</textarea><div class="row end"><button class="btn pri" value="">닫기</button></div>`); },
    poster: () => SHEET.print(ty().ses && D.ses.length ? D.ses.map(x => SHEET.poster(D, gateUrl(D.id, D.gate, x.id), SHEET.sesT(x))) : SHEET.poster(D, gateUrl(D.id, D.gate), D.pl)), cpDesk: () => copy(deskUrl(D.id, D.dsk), '접수대 링크를 복사했습니다'),
    gateNew: async b => { if (!await ask('입구 QR을 새로 만들까요?', '먼저 인쇄한 안내문의 QR은 더 쓸 수 없습니다. 이미 받은 서명은 그대로입니다. 접수대 링크는 그대로 쓸 수 있습니다.', '새로 만들기')) return; const g = D.gate; D.og = [...(D.og || []), g]; D.gate = rid(8); if (await prog(b, publish)) { draw(); toast('새 QR을 만들었습니다'); } else { D.gate = g; D.og.pop(); } },
    regBlank: () => { const S = ty().ses && D.ses.length; if (ty().any) return SHEET.print(SHEET.reg(D, [], '', 38, set.ap)); const L = ros().map(s => rowOf(s, null, { nt: '' })); S ? SHEET.print(D.ses.flatMap(x => SHEET.reg(D, [], SHEET.sesT(x), 19, set.ap))) : SHEET.print(SHEET.reg(D, L, '', 10, set.ap)); }, regEmpty: () => SHEET.print(SHEET.reg(D, [], '', 38, set.ap)),
    links: () => box(`<h2>담임 링크</h2><p>받은 선생님은 자기 반 회신과 서명만 봅니다.</p><div class="lk">${D.cl.map(c => `<p class="row"><b>${esc(clsOf(c))}</b><button class="btn s" data-l="${c.id}">링크 복사</button><button class="btn s" value="${c.id}">새로 만들기</button></p>`).join('')}</div><p class="mu sm">학생 이름이 보이는 링크이니 담임 선생님께만 보내 주세요. 잘못 보냈으면 「새로 만들기」를 누르세요. 먼저 보낸 링크는 열리지 않게 되고 받은 답은 그대로입니다.</p><div class="row end"><button class="btn" data-l="all">모든 반 한꺼번에 복사</button><button class="btn pri" value="">닫기</button></div>`, d => { d.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const f = c => `[${D.ti}] ${clsOf(c)} 참석 현황\n${clsUrl(c)}`; copy(b.dataset.l === 'all' ? D.cl.map(f).join('\n\n') : f(D.cl.find(c => c.id === b.dataset.l))); b.textContent = '복사했습니다'; }); }).then(async v => {
      const c = D.cl.find(x => x.id === v); if (!c || !await ask(`${clsOf(c)} 담임 링크를 새로 만들까요?`, '먼저 보낸 링크로는 더 열리지 않습니다. 새 링크를 담임 선생님께 다시 보내 주세요.', '새로 만들기')) return; toast('새 링크를 만드는 중입니다');
      try { await rotate(c); const u = `[${D.ti}] ${clsOf(c)} 참석 현황\n${clsUrl(c)}`; if (await box(`<h2>새 링크를 만들었습니다</h2><p>${esc(clsOf(c))} 옛 링크는 이제 열리지 않습니다.</p><div class="row end"><button class="btn" value="">닫기</button><button class="btn pri" value="1">새 링크 복사</button></div>`)) copy(u); } catch (e) { toast(e.message); }
    }),
    op: async b => { const w = D.op; D.op = b.dataset.v; try { await publish(); go('board'); toast({ o: '서명을 열었습니다', x: '서명을 닫았습니다', a: '정한 시간대로 열고 닫습니다' }[D.op]); } catch (e) { D.op = w; toast(e.message); } },
    send: b => { sw = b.dataset.w; SMT = TXT[sw] || TXT.non; go('send'); }, reg: () => register(), status: () => status(), keepAll: () => { if (!ty().rv && !regSheets(false).length) return toast('아직 서명한 분이 없습니다'); keepAll(); }, xlsx: () => { save(`${D.ti} ${C ? clsOf(C) + ' ' : ''}${today()}.xlsx`, book()); toast('엑셀 파일을 받았습니다'); },
    msg: () => { const L = ros(C).filter(s => !stat(s).rp); if (!L.length) return toast('모두 회신했습니다'); copy(`안녕하세요. ${D.sc}입니다.\n${kwhen(D)} ${D.ti} 참석 여부를 아직 받지 못해 안내드립니다. 아래 링크에서 학생의 반과 이름을 적으시면 바로 회신하실 수 있습니다.\n${kday(D.due)}까지 부탁드립니다.\n${comUrl(D.id)}`); tell(`안 낸 집 ${L.length}곳`, L.map(s => (C ? '' : clsS(s.cl) + ' ') + s.nm).join(', ') + '\n\n알림 문구는 복사해 두었습니다. 쓰시던 문자나 알림장에 붙여 보내세요.'); },
    all: b => { ak = +(b && b.dataset.k || 0); go('all'); }, ak: b => { ak = +b.dataset.v; draw(); }, allCp: () => copy(allMsg(), '문구와 링크를 복사했습니다'), allSh: async () => { try { await navigator.share({ text: allMsg() }); } catch (e) { if (e.name !== 'AbortError') copy(allMsg(), '문구와 링크를 복사했습니다. 앱에 붙여 넣으세요'); } },
    allT: () => copy(`담임 선생님들께 부탁드립니다. 아래 글을 학급 알림방에 그대로 올려 주세요.\n\n${allMsg()}`, '담임용 문구를 복사했습니다'),
    allTel: () => { const L = [...new Set(ros(C).map(telS).filter(Boolean))]; copy(L.map(telShow).join('\n'), `번호 ${L.length}개를 복사했습니다`); },
    allX: () => { const seen = new Set(), L = ros(C).filter(s => { const t = telS(s); return t && !seen.has(t) && seen.add(t); }); save(`${D.ti} 전체 문자 ${today()}.xlsx`, Files.xlsx([{ n: '문자 발송', w: [12, 16, 90], freeze: 1, rows: [['이름', '휴대전화', '문구'].map(v => ({ v, s: 1 })), ...L.map(s => [s.nm, telShow(telS(s)), allMsg()])] }])); toast(`${L.length}명 엑셀을 받았습니다`); },
    names: () => { const L = people(C).filter(s => stat(s).came); L.length ? copy(L.map(s => s.nm).join('\n'), `${L.length}명을 복사했습니다`) : toast('아직 서명한 분이 없습니다'); },
    tels: async () => {
      const x = ROSTER.text($('#tl').value, C ? { g: C.g, c: C.c } : {}), P = ros(C), hit = new Map(), no = []; x.list.forEach(r => { if (!r.t) return; let L = P.filter(s => s.nm === r.nm); if (L.length > 1) L = L.filter(s => s.n === r.n && (!r.c || s.cl.c === r.c) && (!r.g || s.cl.g === r.g)); L.length === 1 ? hit.set(L[0], r.t) : no.push(r.nm); });
      if (!hit.size) return tell('넣은 번호가 없습니다', '「번호 이름 휴대전화」 순서로 붙여 넣어 주세요. 이름은 명단과 같아야 합니다.'); const up = {}, was = {}; try { for (const [s, t] of hit) { was[s.h] = T[s.h]; T[s.h] = { ...T[s.h], t, z: now() }; up[`${s.cl.id}/${s.h}`] = { d: await lock(s.cl.sec, 't', T[s.h]), at: SV }; } await api(ROOM(D.id) + '/t', 'PATCH', up); draw(); toast(`${hit.size}명의 번호를 넣었습니다`); if (no.length) tell('짝을 찾지 못한 이름', no.join(', ')); } catch (e) { for (const h in was) if (was[h]) T[h] = was[h]; else delete T[h]; toast(e.message); }
    },
    smx: () => { const L = target().filter(telS); save(`${D.ti} 문자 명단 ${today()}.xlsx`, Files.xlsx([{ n: '문자 발송', w: [12, 16, 80, 7, 7, 7], freeze: 1, rows: [['이름', '휴대전화', '문구', '학년', '반', '번호'].map(v => ({ v, s: 1 })), ...L.map(s => [s.nm, telShow(telS(s)), msgOf(s), s.cl.g || '', s.cl.c || '', s.n])] }])); toast(`${L.length}명 엑셀을 받았습니다`); },
    close: async () => { const v = await box(`<h2>끝내고 정리하기</h2><p>보관할 파일을 먼저 받아 두세요. ${ty().rv ? '참석 현황과 서명 등록부가 PDF 하나로' : '서명 등록부가 PDF로'} 나옵니다.</p><div class="stk"><button value="keepAll">보관용 PDF 받기</button><button value="xlsx">엑셀로 받기</button></div><p class="mt">다 받았으면 서버의 명단과 서명을 지웁니다. 그냥 두면 ${esc(kfull(D.end))}에 지우도록 알려 드립니다.</p><div class="row end"><button class="btn del" value="kill">서버 자료 지우기</button><button class="btn pri" value="">닫기</button></div>`); if (v === 'kill') kill(D.id); else if (v) ACT[v](); }, kill: b => kill(b.dataset.id),
    key: async () => {
      if (!DEMO) await needPw(); await newBox(); const u = await pwUrl(); bx.ok = 1; await keep(); draw(); await copy(u, '링크를 복사했습니다'); if (DEMO) return tell('링크를 복사했습니다', '실제로 쓸 때는 비밀번호로 잠긴 링크가 나옵니다.');
      if (await box('<h2>링크를 복사했습니다</h2><p>다른 컴퓨터나 휴대폰에서 이 링크를 열고 <b>지금 비밀번호</b>를 넣으면 행사 목록이 그대로 이어집니다.</p><p class="mu">비밀번호를 잊을 때를 위해 비상 열쇠도 한 번 받아 두세요. 이 파일은 비밀번호 없이 열리니 나만 아는 곳에 두세요.</p><div class="row end"><button class="btn" value="sos">비상 열쇠 파일 받기</button><button class="btn pri" value="">닫기</button></div>')) { save('참석줍줍 비상 열쇠.txt', new Blob([`도디쌤의 참석줍줍 비상 열쇠\r\n비밀번호를 잊었을 때 아래 주소를 열고 새 비밀번호를 정하세요.\r\n이 주소는 비밀번호 없이 모든 행사가 열립니다. 다른 사람에게 보내지 마세요.\r\n\r\n${keyUrl()}\r\n`], { type: 'text/plain' })); toast('비상 열쇠 파일을 받았습니다'); }
    },
    demo0: () => { Object.keys(localStorage).filter(k => /^chamseok\.demo|^chamseok\.(me|sent|desk)\.demo/.test(k)).forEach(k => localStorage.removeItem(k)); location.reload(); }
  };
  const AFTER = { letter: pvw, roster: () => { const f = $('#rfile'); if (f) f.onchange = async () => { const x = f.files[0]; if (!x) return; try { await useRoster(await ROSTER.file(x, { g: +$('#dg').value || 0, c: +$('#dc').value || 0 })); } catch (e) { toast('파일을 읽지 못했습니다. 엑셀에서 복사해 붙여 넣어 주세요'); } f.value = ''; }; } };
  app.addEventListener('click', async e => {
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); return openDoc(o.dataset.open).catch(x => toast(x.message)); } const m = e.target.closest('[data-mine]'); if (m) { e.preventDefault(); return openCls(mine[+m.dataset.mine]); }
    const s = e.target.closest('[data-stu]'); if (s) return person(people().find(x => x.k === s.dataset.stu)); const t = e.target.closest('[data-tb]'); if (t) { tab = t.dataset.tb; return draw(); }
    const c = e.target.closest('[data-cc]'); if (c) { C = D.cl.find(x => x.id === c.dataset.cc) || null; return draw(); }
    const sm = e.target.closest('[data-sm]'); if (sm) { const x = ros().find(q => q.k === sm.dataset.sm); setTimeout(() => mark(x, { ln: { ...((T[x.h] || {}).ln || {}), [sw]: now() } }).then(() => V === 'send' && draw()).catch(() => { }), 700); return; }
    const a = e.target.closest('[data-a]'); if (a && ACT[a.dataset.a]) { const k = a.dataset.do; if (k && k !== 'end' && !(D.td || {})[k]) { D.td = { ...D.td, [k]: Date.now() }; soon(); } ACT[a.dataset.a](a); }
  });
  app.addEventListener('input', e => {
    const t = e.target, k = t.dataset.k; if (!D) return; if (t.id === 'smt') { SMT = t.value; $$('[data-sm]').forEach(a => { const s = ros().find(x => x.k === a.dataset.sm); a.href = smsHref(telS(s), msgOf(s)); }); return; }
    if (t.id === 'amt') { D[amk()] = t.value; return soon(); }
    if (t.id === 'ag') { D.ag = t.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10); return soon(); }
    if (t.id === 'ses') { const old = D.ses || []; D.ses = t.value.split('\n').filter(s => s.trim()).slice(0, 60).map((l, i) => { const a = (/\t/.test(l) ? l.split('\t') : l.split(',')).map(s => s.trim()), [x, n, pl] = a.length > 1 ? a : ['', a[0], '']; return { id: '', t: x, n: n || '', pl: pl || '' }; }); const used = new Set(), eq = (a, b) => a.t === b.t && a.n === b.n; D.ses.forEach(s => { const p = old.find(o => eq(o, s) && !used.has(o.id)); if (p) { s.id = p.id; used.add(p.id); } }); D.ses.forEach((s, i) => { if (!s.id) { const p = old[i]; s.id = p && !used.has(p.id) ? p.id : rid(5); used.add(s.id); } }); return soon(); }
    if (t.dataset.td) { D.td = { ...D.td, [t.dataset.td]: t.checked ? Date.now() : 0 }; tdo = $('#tdl') && $('#tdl').open; soon(); const y = scrollY; draw(); return scrollTo(0, y); }
    if (V === 'letter') { clearTimeout(pvt); pvt = setTimeout(pvw, 250); }
    if (t.dataset.c) { D[t.dataset.c] = t.checked ? 1 : 0; return soon(); } if (!k) return; D[k] = ['qd', 'fb'].includes(k) ? +t.value : t.value;
    if (k === 'date' && t.value) { D.sy = syear(t.value); if ($('#due')) { const u = [dueOf(t.value), today()].sort().pop(); D.due = $('#due').value = u > t.value ? t.value : u; } D.end = $('#end').value = shift(t.value, 30); } soon();
  });

  if (DEMO) await seed(); bx = bx || (DEMO ? LS.get(K('box'), null) : null); draw();
  if (hc) { await openCls({ d: hc[1], c: hc[2], s: hc[3] }); pull().catch(() => { }); }
  else { try { await pull(); } catch (e) { off = e.message; loaded = true; } if (ho && V === 'home' && docs[ho[1]]) await openDoc(ho[1]); else if (V === 'home') draw(); }
  window.CS = { report, todos, get D() { return D; }, get C() { return C; }, stat, people, sync, tally, clsUrl, regRows, book };

  /* ── 체험판 자료: 14학급 242명 ── */
  async function seed() {
    if (LS.get('chamseok.demo.db', null)) return; app.innerHTML = '<p style="padding:24px">체험판을 준비하는 중입니다</p>'; await newBox(); bx.ok = 1; set = { sc: '곡선중학교' }; fresh('meet'); D.id = 'demo' + rid(5); D.sc = '곡선중학교'; D.date = shift(today(), 5); D.due = shift(today(), 3); D.end = shift(today(), 35); D.sy = syear(D.date); D.ag = ['학부모회 활동 계획(안)', '학부모회 규정 개정(안)']; D.af = '총회가 끝나면 각 반 교실에서 담임 선생님과 만나는 시간이 있습니다.'; D.fb = 1;
    const F = '강고김나남문박배서송신안윤이임장정조최한황구권노도류민백손심양오유전차하허홍'.split(''), M = '서율 은채 도윤 시아 현우 지호 가온 소이 준서 하린 이안 유나 재민 채원 하람 로운 수빈 태오 다인 우진 민서 예준 별하 지안 라온 하준 노을 시우 이서 다온'.split(' '), SZ = [18, 17, 17, 17, 18, 17, 17, 18, 17, 17, 17, 17, 18, 17], NC = [[1, 5], [2, 5], [3, 4]].flatMap(([g, n]) => Array.from({ length: n }, (_, i) => [g, i + 1])); let z = 0;
    for (let i = 0; i < 14; i++) { const c = await mk(...NC[i]); for (let n = 1; n <= SZ[i]; n++, z++) c.st.push({ k: rid(10), n, nm: F[(z * 7 + i) % F.length] + M[(z * 11 + (z / 30 | 0)) % M.length] }); c.st.sort((a, b) => a.nm.localeCompare(b.nm)).forEach((s, n) => { s.n = n + 1; }); D.cl.push(c); }
    await publish(); const sig = s => { const c = document.createElement('canvas'); c.width = 170; c.height = 70; const g = c.getContext('2d'); g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = '#1c39b5'; g.beginPath(); let x = 10, y = 40; g.moveTo(x, y); for (let i = 0; i < 6; i++) { const nx = x + 25, ny = 34 + Math.sin(i * 1.7 + s) * 22; g.quadraticCurveTo(x + 8, y - 28 + (s * i * 7) % 34, nx, ny); x = nx; y = ny; } g.stroke(); return c.toDataURL('image/png'); };
    const up = {}, put = async (s, id, o, at) => { up[`r/${s.cl.id}/${id}`] = { ...await seal(s.cl, { k: s.k, ...o }), at }; up['q/' + id] = s.cl.id; }, P = ros(), t0 = Date.now(); let v = 0, sg = 0;
    for (let i = 0; i < P.length; i++) { const r = (i * 37 + 11) % 100, s = P[i]; if (r >= 80) continue; const go = r < 32, vote = !go && v < 19 && r % 4 === 1; if (vote) v++; await put(s, 'demor' + i, { y: 'r', go: go ? 1 : 0, num: go ? (r % 7 === 0 ? 2 : 1) : 0, ses: [], v: vote ? [r % 9 ? 1 : 0, r % 5 ? 1 : 0] : [], q: '' }, t0 - 864e5 - i * 6e4); if (go && sg < 5 && i % 9 === 0) { sg++; await put(s, 'demos' + i, { y: 's', rel: i % 2 ? '아버지' : '어머니', nm: F[i % F.length] + M[(i + 9) % M.length], sg: sig(i), g: D.gate, ses: '' }, t0 - sg * 7e4); } }
    await api(ROOM(D.id), 'PATCH', up); D = null; T = {}; R = {}; await keep();
  }
}
{
  const h = new URLSearchParams(location.hash.slice(1)), ok = s => /^[a-z0-9]{4,20}$/.test(s || ''); addEventListener('hashchange', () => { if (location.hash.length > 1) location.reload(); });
  const [a, b, c] = (h.get('g') || h.get('w') || '').split('.');
  if (h.get('x')) { const [p, q, r] = h.get('x').split('.'); parent({ code: p, gate: q || 'x', ses: ok(r) ? r : '', test: 1 }); } else if (h.get('e')) parent({ code: h.get('e') }); else if (h.get('d') && ok(h.get('s'))) parent({ code: h.get('d'), tok: h.get('s') }); else if (h.get('g')) parent({ code: a, gate: b || 'x', ses: ok(c) ? c : '' }); else if (h.get('w')) desk(a, b); else teacher();
}
