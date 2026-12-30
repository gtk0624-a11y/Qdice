/* 동의줍줍 · 선생님 화면
   담당 선생님: 보관함 열쇠(#t=)로 모든 동의서를 만들고 봄 / 담임 선생님: 반 링크(#c=)로 자기 반 회수판만 봄 */
async function teacher() {
  const app = $('#app'); let V = 'home', D = null, C = null, bx = null, docs = {}, set = LS.get(K('set'), { sc: '', lv: 'm' }), LOG = [], loaded = false, timer = 0;
  let mine = []; /* 담임 링크 [{d, c, s, n, ti}] */
  const LVN = { e: '초등학교', m: '중학교', h: '고등학교' };

  /* ── 주소로 들어온 열쇠 ── */
  const hs = location.hash, ht = /^#t=([a-z0-9]+)\.([\w-]+)$/.exec(hs), hc = /^#c=([a-z0-9]+)\.([a-z0-9]+)\.([\w-]+)$/.exec(hs), ho = /^#o=([a-z0-9]+)$/.exec(hs), hk = /^#k=([\w-]+\.[\w-]+\.[\w-]+)$/.exec(hs); /* #o: 업무파탈에서 그 회수판 바로 열기 */
  if (ht || hc || ho || hk) history.replaceState(null, '', location.pathname + location.search);
  /* 열쇠 갈무리: 실제 자료는 비밀번호로 잠가 두고, 체험판은 그냥 둡니다 */
  const keep = async () => { if (!DEMO && await SAFE.keep({ bx, mine })) return; LS.set(K('box'), bx); LS.set(K('cls'), mine); };
  const needPw = async () => { if (DEMO || SAFE.on) return; await SAFE.gate('new'); await keep(); };
  /* 같은 브라우저의 다른 탭에서 잠그거나 고친 것을 맞춥니다 */
  if (!DEMO) addEventListener('storage', async e => { if (e.key !== 'dongui.lock') return; if (!e.newValue || !SAFE.on) return location.reload(); const v = await SAFE.read(JSON.parse(e.newValue)); if (!v || (bx && v.bx && v.bx.id !== bx.id)) return location.reload(); bx = v.bx || bx; mine = v.mine; });
  if (!DEMO) SAFE.before = async () => { if (sv) await saveD(); };
  { const lk = !DEMO && SAFE.locked(); let g = null; if (lk) { g = await SAFE.gate('open', lk); if (g) ({ bx, mine } = g.v); } if (!g) { bx = LS.get(K('box'), null); mine = LS.get(K('cls'), []); }
    if (hk && !DEMO) { let v = g && await SAFE.tryPw(g.pw, hk[1]); if (!v) v = (await SAFE.gate('link', hk[1])).v; if (!bx || bx.id === v.id || await ask('다른 보관함을 여시겠어요?', '지금 이 기기에서 쓰던 동의서 목록 대신 링크의 목록이 열립니다. 지금 목록은 「다른 기기에서 쓰기」 링크가 있어야 다시 열 수 있습니다.', '링크의 목록 열기')) bx = { ...v, ok: 1 }; await keep(); }
    if (!DEMO && !SAFE.on && (bx || mine.length || hc || ht)) await needPw(); app.innerHTML = '<p style="padding:24px">여는 중입니다</p>'; }
  if (ht && (!bx || bx.id === ht[1] || await ask('다른 보관함을 여시겠어요?', '지금 이 기기에서 쓰던 동의서 목록 대신 링크의 목록이 열립니다. 지금 목록의 열쇠 링크를 적어 두지 않았다면 먼저 복사해 두세요.', '링크의 목록 열기'))) { bx = { id: ht[1], key: ht[2], ok: 1 }; await keep(); }
  const newBox = async () => { if (!bx) { bx = { id: rid(12), key: b64(crypto.getRandomValues(new Uint8Array(24))) }; await keep(); } };

  /* ── 저장: 동의서와 명단은 보관함 열쇠로 잠가 서버에만 둡니다 ── */
  const BOX = () => 'donguibox_' + bx.id; let sv = 0;
  const saveD = async () => { clearTimeout(sv); sv = 0; if (!D || D.own === 0) return; await newBox(); D.at = Date.now(); docs[D.id] = D; await api(`${BOX()}/${D.id}`, 'PUT', await lock(bx.key, 'doc', D)); };
  const soon = () => { clearTimeout(sv); if (D && D.own === 0) return; sv = setTimeout(() => saveD().catch(e => toast(e.message)), 900); };
  const saveSet = async () => { LS.set(K('set'), { sc: set.sc, lv: set.lv }); if (bx) await api(`${BOX()}/_set`, 'PUT', await lock(bx.key, 'set', { ...set, log: LOG })); };
  addEventListener('visibilitychange', () => { if (document.hidden && sv) saveD().catch(() => { }); });
  async function pull() {
    if (bx) { const r = await api(BOX()) || {}; docs = {}; for (const id in r) try { if (id === '_set') { const s = await unlock(bx.key, 'set', r[id]); LOG = s.log || []; delete s.log; set = s; } else docs[id] = await unlock(bx.key, 'doc', r[id]); } catch (e) { } }
    loaded = true; cal();
  }
  /* 업무파탈 캘린더에 넘길 마감일·파기일. 학생 정보는 없습니다 */
  const cal = () => { if (!DEMO) LS.set('dongui.cal', [...Object.values(docs).filter(d => d.pubAt && !d.pr).flatMap(d => [{ d: d.due, t: '동의서 마감 · ' + d.ti, id: d.id }, { d: d.end, t: '동의서 자료 파기 · ' + d.ti, id: d.id }]), ...mine.filter(m => m.due && !docs[m.d]).map(m => ({ d: m.due, t: `동의서 마감 · ${m.ti} (${m.n})` }))]); };

  /* ── 회수 자료 ── */
  let R = {}, T = {}, got = new Set(), busy = false, off = '';
  const idb = f => DEMO ? Promise.resolve() : new Promise(ok => { try { const o = indexedDB.open('dongui', 1); o.onupgradeneeded = () => o.result.createObjectStore('r'); o.onerror = () => ok(); o.onsuccess = () => { const t = o.result.transaction('r', 'readwrite'), q = f(t.objectStore('r')); t.oncomplete = () => { ok(q && q.result); o.result.close(); }; t.onerror = () => ok(); }; } catch (e) { ok(); } });
  const rng = c => IDBKeyRange.bound(c + '/', c + '/\uffff');
  async function take(cl, id, s) {
    if (got.has(id) || !s) return; got.add(id);
    try { const o = await unseal(cl, s), st = cl.st.find(x => x.k === o.k); if (!st || !Array.isArray(o.a) || o.a.length !== D.items.length) return; o.at = s.at; if (!R[o.k] || R[o.k].at < o.at) R[o.k] = o; } catch (e) { }
  }
  async function open(d, cls) {
    D = d; C = cls; R = {}; T = {}; bakT = {}; got = new Set(); off = ''; await relink();
    const ks = await idb(s => s.getAllKeys(rng(D.id))), vs = await idb(s => s.getAll(rng(D.id)));
    if (ks) for (let i = 0; i < ks.length; i++) { const cl = D.cl.find(c => c.id === vs[i].c); if (cl) await take(cl, ks[i].split('/')[1], vs[i].s); }
    clock(D.id); if (D.own !== 0 && (D.rot || []).length) try { if (await publish(1)) await moveOld(); } catch (e) { } while (busy) await new Promise(r => setTimeout(r, 50)); await sync();
  }
  async function sync() {
    if (busy || !D || !D.pubAt) return; busy = true; const d = D, sig = () => JSON.stringify([Object.values(R).map(r => r.at), T]), was = sig();
    try {
      const q = await api(ROOM(d.id) + '/q') || {}, by = {}, fresh_ = {}; Object.entries(q).forEach(([id, c]) => { if (!got.has(id) && d.cl.some(x => x.id === c)) (by[c] = by[c] || []).push(id); });
      for (const c in by) {
        const cl = d.cl.find(x => x.id === c), all = by[c].length > 6 ? await api(`${ROOM(d.id)}/r/${c}`) || {} : Object.fromEntries(await Promise.all(by[c].map(async id => [id, await api(`${ROOM(d.id)}/r/${c}/${id}`)])));
        if (D !== d) return; for (const id of by[c]) if (all[id]) { fresh_[`r/${c}/${id}`] = all[id]; await take(cl, id, all[id]); idb(s => s.put({ c, s: all[id] }, d.id + '/' + id)); }
      }
      const one = C && d.cl.length > 1, t = await api(`${ROOM(d.id)}/t${one ? '/' + C.id : ''}`) || {};
      for (const c of one ? [C] : d.cl) { const m = one ? t : t[c.id] || {}; for (const h in m) { try { const o = await unlock(c.sec, 't', m[h].d); if (!T[h] || (o.z || 0) >= (T[h].z || 0)) T[h] = o; } catch (e) { } } }
      if (d.own !== 0) { try { if (await guard(d, q, one ? { [C.id]: t } : t, fresh_, one)) return; } catch (e) { /* 지켜보기가 안 되어도 회수는 계속합니다 */ } }
      off = '';
    } catch (e) { off = e.message; } finally { busy = false; }
    if (again) { again = 0; return sync(); }
    if (D === d && V === 'board' && !$('dialog[open]') && (sig() !== was || off)) draw();
  }
  /* 지켜보기: 학생 링크에는 동의서 코드가 들어 있어 누군가 장난으로 서버 자리를 지우거나 고칠 수 있습니다.
     담당 선생님만 아는 자리(donguibak_)에 잠긴 채로 한 벌 더 두고, 없어지거나 바뀐 것이 있으면 저절로 되돌립니다 */
  const BAK = id => `donguibak_${bx.id}_${id}`; let bakT = {};
  async function guard(d, q, t, add, one) {
    const up = { ...add }; for (const c in t) for (const h in t[c] || {}) if (bakT[h] !== t[c][h].d && d.cl.some(x => x.id === c)) up[`t/${c}/${h}`] = t[c][h];
    if (!d.bk) { const ks = await idb(s => s.getAllKeys(rng(d.id))), vs = await idb(s => s.getAll(rng(d.id))); (ks || []).forEach((k, i) => { up[`r/${vs[i].c}/${k.split('/')[1]}`] = vs[i].s; }); }
    if (Object.keys(up).length) { await api(BAK(d.id), 'PATCH', up); for (const k in up) if (k[0] === 't') bakT[k.split('/')[2]] = up[k].d; } if (!d.bk) { d.bk = 1; soon(); }
    const pub = await api(ROOM(d.id) + '/pub');
    if (!pub && await api(`${BOX()}/${d.id}`) === null) { clearTimeout(sv); sv = 0; delete docs[d.id]; D = null; C = null; go('home'); tell('이 동의서는 파기되었습니다', '다른 기기에서 서버 자료를 지웠습니다.'); return true; }
    const bad = !pub || (d.pj && pub.j !== d.pj), lost = [...got].some(id => !q[id]) || d.cl.some(c => (!one || c === C) && c.st.some(s => T[s.h] && !(t[c.id] || {})[s.h])); if (!bad && !lost) return false;
    const b = await api(BAK(d.id)) || {}, fix = bad ? { ...await roomUp(d), pub: { j: d.pj || JSON.stringify(pubOf(d)), at: SV } } : {}, sr = await api(ROOM(d.id) + '/t') || {};
    for (const c of d.cl) { for (const id in (b.r || {})[c.id] || {}) if (!q[id]) { fix[`r/${c.id}/${id}`] = b.r[c.id][id]; fix['q/' + id] = c.id; } for (const h in (b.t || {})[c.id] || {}) if (!(sr[c.id] || {})[h]) fix[`t/${c.id}/${h}`] = b.t[c.id][h]; }
    if (Object.keys(fix).length) { await api(ROOM(d.id), 'PATCH', fix); toast('없어진 자료를 되살렸습니다'); again = 1; } return false;
  }
  let again = 0;
  function stat(s) {
    const t = T[s.h], r = R[s.k] && R[s.k].at > ((t && t.v) || 0) ? R[s.k] : null;
    if (t && t.a && (!r || t.aa > r.at)) return { w: '종이', a: t.a, f: t.f || [], at: t.aa };
    return r ? { w: '휴대폰', ...r, ok: t && t.sms > r.at ? t.sms : 0 } : null;
  }
  async function mark(s, o) { const was = T[s.h]; T[s.h] = { ...was, ...o, z: now() }; try { await api(`${ROOM(D.id)}/t/${s.cl.id}/${s.h}`, 'PUT', { d: await lock(s.cl.sec, 't', T[s.h]), at: SV }); } catch (e) { if (was) T[s.h] = was; else delete T[s.h]; throw e; } }
  const paper = (s, a, f) => mark(s, { a: a || D.items.map(() => 1), f: f || [], aa: now() });
  const people = c => (c ? [c] : D.cl).flatMap(x => x.st), miss = c => people(c).filter(s => !stat(s));

  /* ── 화면 틀 ── */
  const LOGO = '<svg width="44" height="44" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#F8BFCB"/><path d="M15 9h25l10 10v36H15z" fill="#fff" stroke="#1d1513" stroke-width="3" stroke-linejoin="round"/><path d="M22 24h15M22 32h12" stroke="#1d1513" stroke-width="3" stroke-linecap="round"/><circle cx="41" cy="43" r="9" fill="none" stroke="#cf2318" stroke-width="3.5"/><path d="M37 43l3 3 5-6" fill="none" stroke="#cf2318" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const head = (t, s, r = '') => `<div class="top">${LOGO}<div class="tt"><h1>${esc(t)}</h1><p class="mu">${s}</p></div><div class="row">${r}</div></div>`;
  const HB = '<button class="btn s" data-a="home">목록으로</button>';
  function draw() { app.innerHTML = `<div class="wrap">${VIEW[V]()}${FOOT}</div>`; if (AFTER[V]) AFTER[V](); }
  function go(v) { V = v; clearInterval(timer); draw(); scrollTo(0, 0); if (v === 'board') timer = setInterval(() => !document.hidden && sync(), D && D.pr ? 4000 : C ? 12000 : 30000); }
  const step = n => `<ol class="steps">${['내용', '명단', '인쇄'].map((x, i) => `<li class="${i === n ? 'on' : i < n ? 'ok' : ''}">${x}</li>`).join('')}</ol>`;
  const VIEW = {
    home() {
      const L = Object.values(docs).sort((a, b) => b.at - a.at), dead = L.filter(d => d.pubAt && !d.pr && d.end <= today());
      const row = d => { const n = d.cl.reduce((a, c) => a + c.st.length, 0); return `<a class="it" href="#" data-open="${d.id}"><span><b>${esc(d.ti || '제목 없는 동의서')}</b><small>${d.pubAt ? `${n}명 · ${esc(kday(d.due))} 마감` : '만드는 중'}</small></span><i class="tag ${d.pubAt ? (d.due < today() ? '' : 'on') : 'r'}">${d.pubAt ? (d.due < today() ? '마감' : '받는 중') : '이어서'}</i></a>`; };
      return head('도디쌤의 동의줍줍', '동의서와 확인서를 QR이나 문자 링크로 받아 한곳에 모읍니다', (bx || DEMO ? '<button class="btn s" data-a="key">다른 기기에서 쓰기</button>' : '') + (SAFE.on ? '<button class="btn s" data-a="lock">지금 잠그기</button>' : '')) + `
      ${DEMO ? '<p class="note b">체험판입니다. 이 브라우저 안에만 저장되고 학생은 모두 예시입니다.</p>' : ''}${off ? `<p class="note r">${esc(off)} <button class="btn s" data-a="retry">다시 열기</button></p>` : ''}
      ${dead.map(d => `<div class="note r"><b>${esc(d.ti)}</b> 자료를 지울 날(${esc(kday(d.end))})이 되었습니다. <button class="btn s red" data-a="kill" data-id="${d.id}">파기하기</button></div>`).join('')}
      ${!DEMO && loaded && !off && (!mine.length || L.length) && !set.rdy && !(bx && bx.ok && bx.sos && set.pr) ? `<section class="card setup"><h2>쓰기 전에 한 번만</h2><ol>
        <li class="${bx && bx.sos ? 'ok' : ''}"><span>비밀번호를 정하고 비상 열쇠 파일 받기</span><button class="btn s" data-a="sos">${bx && bx.sos ? '다시 받기' : '받기'}</button></li>
        <li class="${bx && bx.ok ? 'ok' : ''}"><span>내 휴대폰 연결하기</span><button class="btn s" data-a="key">${bx && bx.ok ? '다시 연결' : '연결'}</button></li>
        <li class="${set.pr ? 'ok' : ''}"><span>가짜 학생으로 내 휴대폰과 프린터 시험하기</span><button class="btn s" data-a="practice">${set.pr ? '다시 해 보기' : '해 보기'}</button></li></ol><button class="x" data-a="rdy">이 안내 그만 보기</button></section>` : ''}
      ${mine.length ? `<section class="card list"><h2>우리 반 회수판</h2>${mine.map((m, i) => `<a class="it" href="#" data-mine="${i}"><span><b>${esc(m.ti)}</b><small>${esc(m.n)} · ${esc(kday(m.due))} 마감</small></span><i class="tag on">열기</i></a>`).join('')}</section>` : ''}
      ${L.length ? `<section class="card list"><h2>내가 만든 동의서</h2>${L.map(row).join('')}</section>` : !loaded ? '<p class="mu">목록을 여는 중입니다</p>' : ''}
      ${set.tp && set.tp.length ? `<section class="card"><h2>내 양식</h2><p class="mu">한 번 만든 동의서는 내용만 남습니다. 누르면 날짜와 명단만 새로 넣으면 됩니다.</p>${set.tp.slice(0, 40).map((x, i) => `<div class="tpl"><span><b>${esc(x.ti)}</b> <small class="mu">${x.mode === 'orig' ? '원본 파일' : x.mode === 'text' ? '직접 쓴 글' : `항목 ${x.items.length}개`}</small></span><button class="btn s" data-a="tpl" data-n="${i}">이걸로 만들기</button><button class="x" data-a="tplX" data-n="${i}">지우기</button></div>`).join('')}</section>` : ''}
      <section class="card"><h2>새 동의서·확인서 만들기</h2><p class="mu">필요한 것을 고르면 한 장으로 묶입니다. 학생은 항목마다 따로 답합니다.</p><div class="fmt">${FORMS.map(f => `<label class="pick"><input type="checkbox" name="fm" value="${f.id}"><span><b>${esc(f.n)}</b><small>${esc(f.d)}</small></span></label>`).join('')}</div>
      <div class="row"><button class="btn red big" data-a="make">고른 것으로 만들기</button><button class="btn" data-a="blank">빈 양식으로 만들기</button></div>
      <div class="or">내용이 따로 있으면 붙여 넣거나 직접 쓰기</div><textarea id="txt" rows="5" aria-label="동의서 글" placeholder="첫 줄은 제목, 다음 줄부터 내용을 쓰세요"></textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="paste">이 글로 만들기</button></div>
      <div class="or">학교에서 쓰던 파일이 있으면</div><button class="drop" id="drop" data-a="file"><b>파일을 여기에 놓거나 눌러서 고르세요</b><span>한글(hwp, hwpx), 워드, PDF. 원래 모양 그대로 두고 이름과 QR만 얹습니다</span></button><input type="file" id="file" accept=".hwp,.hwpx,.docx,.pdf" hidden></section>
      ${LOG.length ? `<details class="card"><summary>파기 기록 ${LOG.length}건</summary>${LOG.map((x, i) => `<p class="row"><span>${esc(x.ti)} · ${x.n}명 · ${esc(kfull(x.d))} 파기</span><button class="btn s" data-a="logp" data-i="${i}">기록 인쇄</button></p>`).join('')}</details>` : ''}
      ${DEMO ? '<p class="row"><a class="btn s" href="./">실제로 쓰기</a><button class="btn s" data-a="demo0">체험판 처음부터</button></p>' : '<p><a class="btn s" href="?demo=1">체험판으로 둘러보기</a></p>'}`;
    },
    edit() {
      const lk = D.pubAt && Object.keys(R).length + Object.values(T).filter(t => t.a).length > 0, dis = lk ? 'disabled' : '';
      return head(D.ti || '새 동의서', D.mode === 'orig' ? '종이는 원본 그대로 나오고, 아래 내용은 휴대폰 화면에 나옵니다' : '고친 내용이 종이와 휴대폰에 똑같이 나옵니다', D.pubAt ? '<button class="btn s" data-a="board">회수판으로</button>' : HB) + (D.pubAt ? '' : step(0)) + `
      ${lk ? '<p class="note b">이미 낸 사람이 있어 항목은 고칠 수 없습니다. 제목과 날짜, 안내 말은 고칠 수 있습니다. 항목을 바꾸려면 목록의 「내 양식」에서 새로 만들어 주세요.</p>' : ''}
      <section class="card"><div class="g2"><label class="f wide">제목<input id="ti" data-k="ti" maxlength="80" value="${esc(D.ti)}"></label><label class="f">학교 이름<input id="sc" data-k="sc" maxlength="30" value="${esc(D.sc)}" placeholder="곡선중학교"></label><label class="f">학교급<select id="lv" data-k="lv" ${dis}>${Object.entries(LVN).map(([k, v]) => `<option value="${k}" ${D.lv === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="f">학년도<select id="sy" data-k="sy">${[...new Set([D.sy, syear(), syear() + 1])].sort().map(y => `<option value="${y}" ${D.sy === y ? 'selected' : ''}>${y}학년도</option>`).join('')}</select></label><label class="f">언제까지 받을까요<input type="date" id="due" data-k="due" value="${esc(D.due)}"></label><label class="f">서명<select id="sgn" data-k="sg" ${dis}><option value="b" ${D.sg === 'b' ? 'selected' : ''}>학생과 보호자</option><option value="g" ${D.sg === 'g' ? 'selected' : ''}>보호자만</option><option value="s" ${D.sg === 's' ? 'selected' : ''}>학생만</option></select></label><label class="f">서버 자료 지울 날<input type="date" id="end" data-k="end" value="${esc(D.end)}"></label></div>
      <label class="f" style="margin-top:12px">안내 말 (안 적어도 됩니다)<textarea id="msg" data-k="msg" rows="2" maxlength="400" placeholder="학기 초 필요한 동의를 한 번에 받습니다.">${esc(D.msg)}</textarea></label>
      <details style="margin-top:12px"><summary>다문화 가정에 다른 나라 말로도 보여 주기</summary><p class="mu sm">모두통신문에서 이 동의서를 번역한 뒤, 거기서 만든 학부모 링크를 붙여 넣으세요. 휴대폰 화면 맨 위에 단추가 생깁니다. 서명은 한글 화면에서 합니다.</p><div class="row"><button class="btn s" data-a="modu">글 복사하고 모두통신문 열기</button></div><label class="f">모두통신문 학부모 링크<input id="mo" data-k="mo" value="${esc(D.mo)}" placeholder="https://"></label></details></section>
      ${`<section class="card"><h2>본문</h2><p class="mu">${D.mode === 'orig' ? '파일에서 읽은 글입니다. 휴대폰 화면에 그대로 보입니다.' : '종이와 휴대폰에 그대로 나옵니다. 붙여 넣거나 직접 쓰세요. 아래 항목만으로 충분하면 비워 두세요.'}</p><textarea id="bt" rows="10" ${dis}>${esc(D.b.map(b => b.r ? b.r.join(' │ ') : b.s).join('\n'))}</textarea></section>`}<h2>답을 받을 항목 ${D.items.length}개</h2>${D.mode === 'orig' ? '<p class="mu">종이의 동의·확인 칸에 맞춰 더하거나 지우세요.</p>' : ''}${D.items.map((x, i) => `<fieldset class="card item" ${dis}><div class="row"><label class="f grow">항목 이름<input id="t${i}" data-i="${i}.t" maxlength="60" value="${esc(x.t)}"></label><label class="f sh2">답 방식<select id="j${i}" data-i="${i}.j">${['동의 / 동의 안 함', '참가 / 참가 안 함', '신청 / 신청 안 함', '확인했습니다만'].map((n, k) => `<option value="${k}" ${(x.j || 0) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f sh">회수판 이름<input id="s${i}" data-i="${i}.s" maxlength="8" value="${esc(x.s)}"></label><button class="x" data-a="del" data-n="${i}" aria-label="항목 지우기">지우기</button></div>
      ${x.j === 3 ? `<label class="f">확인할 내용<textarea id="c${i}" data-i="${i}.c" rows="4" placeholder="학부모가 읽고 확인할 글">${esc(x.c)}</textarea></label></fieldset>` : `<div class="g2"><label class="f">목적<textarea id="p${i}" data-i="${i}.p" rows="2">${esc(x.p)}</textarea></label><label class="f">받는 내용<textarea id="c${i}" data-i="${i}.c" rows="2">${esc(x.c)}</textarea></label><label class="f">보유 기간<input id="k${i}" data-i="${i}.k" value="${esc(x.k)}"></label><label class="f">동의하지 않을 때<input id="n${i}" data-i="${i}.no" value="${esc(x.no)}"></label><label class="f wide">함께 적어 받을 칸 (쉼표로 나눔)<input id="f${i}" data-i="${i}.f" value="${esc((x.f || []).join(', '))}" placeholder="동아리 이름, 신청 강좌"></label></div>
      <div class="row"><label class="chk"><input type="checkbox" id="o${i}" data-i="${i}.o" ${x.o ? 'checked' : ''}>선택 동의</label></div>
      <details ${x.to ? 'open' : ''}><summary>다른 곳에 제공할 때</summary><div class="g2"><label class="f">제공받는 곳<input id="to${i}" data-i="${i}.to" value="${esc(x.to)}"></label><label class="f">그곳의 이용 목적<input id="tp${i}" data-i="${i}.tp" value="${esc(x.tp)}"></label><label class="f">그곳의 보유 기간<input id="tk${i}" data-i="${i}.tk" value="${esc(x.tk)}"></label></div></details></fieldset>`}`).join('')}
      ${lk ? '' : '<p><button class="btn" data-a="add">항목 더하기</button></p>'}<div id="lint"></div>
      <div class="row end">${D.pubAt ? '<button class="btn red big" data-a="pub">고친 내용 올리기</button>' : '<button class="btn red big" data-a="toRoster">다음: 명단 넣기</button>'}</div>`;
    },
    roster() {
      const n = people().length;
      return head(D.ti, '엑셀 명렬표를 복사해 그대로 붙여 넣으세요', D.pubAt ? '<button class="btn s" data-a="board">회수판으로</button>' : '<button class="btn s" data-a="edit">내용으로</button>') + (D.pubAt ? '' : step(1)) + `
      <section class="card"><label class="f">명단<textarea id="rs" rows="8" placeholder="2	3	1	강서율&#10;2	3	2	고은채">${''}</textarea></label><p class="mu sm">학년, 반, 번호, 이름 순서면 됩니다. 「학번 이름」이나 「번호 이름」만 있어도 읽습니다. 뒤에 보호자 휴대전화를 붙이면 학생별 링크를 문자로 보낼 수 있습니다.</p>
      <div class="row"><button class="btn pri" data-a="rsAdd">${n ? '이 명단으로 바꾸기' : '이 명단 넣기'}</button><button class="btn" data-a="rsFile">엑셀 파일 고르기</button>${set.ro && set.ro.length && !n ? `<button class="btn" data-a="rsLast">지난번 명단 쓰기 (${set.ro.length}명)</button>` : ''}<input type="file" id="rfile" accept=".xlsx,.xls,.csv,.txt" hidden></div>
      <div class="row sm2"><label class="f">학년이 안 적혀 있으면<input id="dg" inputmode="numeric" maxlength="1"></label><label class="f">반이 안 적혀 있으면<input id="dc" inputmode="numeric" maxlength="2"></label></div></section>
      ${n ? `<section class="card"><h2>${D.cl.length}개 반 ${n}명${people().some(s => s.t) ? ` · 보호자 번호 ${people().filter(s => s.t).length}명` : ''}</h2><p class="mu">반을 누르면 명단을 고칠 수 있습니다.</p><div class="chips">${D.cl.map(c => `<button class="chip" data-a="rsCls" data-c="${c.id}">${esc(clsOf(c))} ${c.st.length}명</button>`).join('')}</div></section><div class="row end"><button class="btn red big" data-a="pub">${D.pubAt ? '고친 명단 올리기' : '학생별 QR 만들기'}</button></div>` : ''}`;
    },
    board() {
      const own = D.own !== 0, ps = people(C), done = ps.filter(stat).length;
      const top = own && D.cl.length > 1 ? `<div class="chips cls"><button class="chip" data-c="" aria-pressed="${!C}">전체</button>${D.cl.map(c => `<button class="chip" data-c="${c.id}" aria-pressed="${C === c}">${esc(clsOf(c))}</button>`).join('')}</div>` : '';
      return head(D.ti, `${esc(kday(D.due))}까지${D.shut ? ' · 휴대폰 제출 닫음' : ''}`, HB) + (off ? `<p class="note r">${esc(off)}</p>` : '') + (own && D.pubAt && !bx.ok && !DEMO && !D.pr ? '<div class="note r">이 동의서를 여는 열쇠가 지금 이 브라우저에만 있습니다. 열쇠 링크를 복사해 나만 보는 곳에 붙여 두세요. <button class="btn s red" data-a="key">열쇠 링크 복사</button></div>' : '') + `
      ${own ? `<div class="chips menu"><button class="chip" data-a="print1">인쇄하기</button><button class="chip" data-a="links">담임 링크 나눠 주기</button><button class="chip" data-a="edit">내용 고치기</button><button class="chip" data-a="roster">명단 고치기</button><button class="chip" data-a="close">마감과 파기</button></div>` : ''}${top}
      ${D.pr ? drill() : ''}<section class="bd"><div class="bh"><h2>${C ? esc(clsOf(C)) + ' ' : ''}회수판</h2><span class="cnt"><b>${done}</b> / ${ps.length}명 냄</span></div>${C || D.cl.length === 1 ? grid(C || D.cl[0]) : over()}
      <div class="row act"><button class="btn pri big" data-a="scan">종이 QR 훑기</button><button class="btn" data-a="send">링크 문자 보내기</button><button class="btn" data-a="msg">안 낸 집 알림 문구</button><button class="btn" data-a="reprint">안 낸 학생만 다시 인쇄</button><button class="btn" data-a="xlsx">엑셀로 받기</button><button class="btn" data-a="signed">휴대폰 제출본 인쇄·PDF</button><button class="btn" data-a="sync">새로 고침</button></div></section>`;
    },
    print() {
      return head('인쇄하기', esc(D.ti), '<button class="btn s" data-a="board">회수판으로</button>') + (D.first ? step(2) : '') + `<section class="card"><h2>누구 것을 인쇄할까요</h2><div class="chips" id="pc">${D.cl.map(c => `<button class="chip" data-pc="${c.id}" aria-pressed="${sel.has(c.id)}">${esc(clsOf(c))} ${c.st.length}명</button>`).join('')}</div><div class="row"><button class="btn s" data-a="selA">모두 고르기</button><button class="btn s" data-a="selN">모두 풀기</button><label class="chk"><input type="checkbox" id="dup" ${dup ? 'checked' : ''}>양면으로 인쇄</label></div>
      <button class="btn red big" data-a="doPrint">고른 반 인쇄</button><p class="mu sm" style="margin:10px 0 0">반과 번호 순서대로 나옵니다. 인쇄 창에서 「여백 없음」, 「배율 100%」 그대로 두세요. 「PDF로 저장」을 고르면 파일로 남습니다.</p></section>
      <section class="card"><h2>이렇게 나옵니다</h2><div id="pv"></div></section>`;
    }
  };
  const pickY = q => q.j === 1 || q.j === 2, listed = (q, i, s) => { const x = stat(s); return x && !!x.a[i] === !!pickY(q); }, listN = q => pickY(q) ? YES(q) : NO(q);
  /* 학생별 링크 문자. 번호는 명단(s.t)이나 담임이 붙여 넣은 값(T.t)에 있고, 둘 다 잠가서 저장합니다 */
  const telS = s => (T[s.h] && T[s.h].t !== undefined ? T[s.h].t : s.t) || '', linkTxt = s => (D.sm || SM).replace(/\{이름\}/g, s.nm).replace(/\{제목\}/g, D.ti).replace(/\{마감\}/g, kday(D.due)).replace(/\{학교\}/g, D.sc) + '\n' + stuUrl(D.id, s.k);
  const SM = '[{학교}] {이름} 학생 보호자님, 「{제목}」 안내를 보내 드립니다. 아래 링크에서 읽고 서명해 주세요. {마감}까지 부탁드립니다.';
  let onlyNo = true;
  VIEW.send = () => {
    const L = (onlyNo ? miss(C) : people(C)), H = L.filter(telS), N = L.filter(s => !telS(s)), nx = H.find(s => !(T[s.h] || {}).ln || ymd(new Date(T[s.h].ln)) !== today());
    return head('링크 문자 보내기', `${C ? esc(clsOf(C)) + ' · ' : ''}${esc(D.ti)}`, '<button class="btn s" data-a="board">회수판으로</button>') + `
    <section class="card"><label class="f">문구<textarea id="smt" rows="4" maxlength="300">${esc(D.sm || SM)}</textarea></label><p class="mu sm">{이름}, {학교}, {제목}, {마감}은 저절로 바뀌고, 맨 아래에 학생별 링크가 붙습니다.</p><label class="chk"><input type="checkbox" data-a="onlyNo" ${onlyNo ? 'checked' : ''}>안 낸 학생에게만</label></section>
    <section class="card"><h2>보낼 집 ${H.length}곳</h2>${H.length ? `<div class="row">${nx ? `<a class="btn red big" data-sm="${nx.k}" href="${esc(smsHref(telS(nx), linkTxt(nx)))}">다음 문자 열기: ${esc(nx.nm)}</a>` : '<b>오늘 모두 한 번씩 열었습니다</b>'}<button class="btn" data-a="smx">학교 문자 시스템용 엑셀</button></div><p class="mu sm" style="margin-top:8px">휴대폰에서 누르면 번호와 문구가 채워진 문자 창이 열립니다. 보내고 돌아와 다시 누르면 다음 집으로 넘어갑니다. 여러 명에게 한꺼번에 보내려면 엑셀을 학교 문자 시스템에 올리세요.</p>${H.map(s => `<div class="row3"><span>${esc(whoOf(s.cl, s))}<small>${telShow(telS(s)).replace(/-\d+-/, '-****-')}${(T[s.h] || {}).ln ? ` · ${when(T[s.h].ln)} 문자 창 엶` : ''}</small></span><a class="btn s" data-sm="${s.k}" href="${esc(smsHref(telS(s), linkTxt(s)))}">문자 열기</a></div>`).join('')}` : '<p class="mu">번호가 있는 학생이 없습니다. 아래에 붙여 넣어 주세요.</p>'}</section>
    <section class="card"><h2>${N.length ? `번호 없는 학생 ${N.length}명` : '번호 고치기'}</h2>${N.length ? `<p class="mu">${esc(N.slice(0, 40).map(s => s.nm).join(', '))}${N.length > 40 ? ' …' : ''}</p>` : ''}<label class="f">번호 붙여 넣기<textarea id="tl" rows="5" placeholder="1	강서율	010-1234-5678"></textarea></label><div class="row" style="margin-top:8px"><button class="btn pri" data-a="tels">이 번호 넣기</button>${people(C).some(telS) ? '<button class="btn del" data-a="telX">번호 모두 지우기</button>' : ''}</div><p class="mu sm" style="margin-top:8px">번호는 잠가서 저장하고 이 문자를 보낼 때만 씁니다. 다음 동의서로 넘어가지 않으며 파기할 때 함께 지워집니다.</p></section>`;
  };
  async function putT(L, f) { const up = {}, was = {}; for (const s of L) { was[s.h] = T[s.h]; T[s.h] = { ...T[s.h], ...f(s), z: now() }; up[`${s.cl.id}/${s.h}`] = { d: await lock(s.cl.sec, 't', T[s.h]), at: SV }; } try { await api(ROOM(D.id) + '/t', 'PATCH', up); } catch (e) { for (const h in was) if (was[h]) T[h] = was[h]; else delete T[h]; throw e; } }
  let tab = -1, tap = false, sel = new Set(), dup = false;
  function grid(c) {
    const it = tab >= 0 && D.items[tab];
    const no = it ? c.st.filter(s => listed(it, tab, s)) : [], sms = needSms(c);
    return `<div class="chips tabs"><button class="chip" data-tab="-1" aria-pressed="${tab < 0}">냈는지</button>${D.items.map((x, i) => `<button class="chip" data-tab="${i}" aria-pressed="${tab === i}">${esc(x.s || x.t)}</button>`).join('')}</div>
    ${it && it.j !== 3 ? `<div class="note b"><b>${listN(it)} ${no.length}명</b> ${no.map(s => esc(s.nm)).join(', ')} <button class="btn s" data-a="names">명단 복사</button></div>` : ''}
    ${sms.length ? `<div class="note r"><b>동의 확인 문자를 보낼 집 ${sms.length}곳</b> ${sms.map(s => `<button class="btn s" data-a="sms" data-s="${s.k}">${esc(s.nm)}</button>`).join(' ')} <button class="btn s pri" data-a="smsAll">한꺼번에 보내기 (엑셀)</button></div>` : ''}
    <label class="chk"><input type="checkbox" data-a="tap" ${tap ? 'checked' : ''}>이름을 눌러 종이 회수 표시하기</label>
    <div class="g">${c.st.map(s => { const x = stat(s), n = x && it && !x.a[tab]; return `<button data-stu="${s.k}" class="${x ? '' : 'no'}${n ? ' x' : ''}"><span>${s.n}번</span>${esc(s.nm)}<em>${!x ? '안 냄' : !it ? x.w : it && x.a[tab] ? YES(it) : NO(it)}</em></button>`; }).join('')}</div>`;
  }
  /* 만 14세 미만인데 보호자께 확인 문자를 아직 안 보낸 학생 */
  const needSms = c => people(c).filter(s => { const x = stat(s); return x && x.u === 1 && x.gt && !x.ok; });
  const over = () => `${needSms().length ? `<div class="note r"><b>동의 확인 문자를 보낼 집 ${needSms().length}곳</b> 만 14세 미만 학생의 보호자께 알리는 문자입니다. <button class="btn s pri" data-a="smsAll">한꺼번에 보내기 (엑셀)</button></div>` : ''}<div class="ov2">${D.cl.map(c => { const n = c.st.filter(stat).length, p = c.st.length ? Math.round(n / c.st.length * 100) : 0; return `<button data-c="${c.id}"><b>${esc(clsOf(c))}</b><i><s style="width:${p}%"></s></i><span>${n === c.st.length ? '모두 냄' : `${n} / ${c.st.length}`}</span></button>`; }).join('')}</div>${D.items.some(q => q.j !== 3) ? `<h3 style="margin-top:18px">항목별</h3><div class="ov2 it2">${D.items.map((x, i) => { if (x.j === 3) return ''; const n = people().filter(s => listed(x, i, s)).length; return `<button data-a="noAll" data-n="${i}"><b>${esc(x.s || x.t)}</b><span>${listN(x)} ${n}명 명단 복사</span></button>`; }).join('')}</div>` : ''}`;
  const AFTER = {
    home() {
      const d = $('#drop'); $('#file').onchange = e => take2(e.target.files[0]); d.ondragover = e => { e.preventDefault(); d.classList.add('on'); }; d.ondragleave = () => d.classList.remove('on'); d.ondrop = e => { e.preventDefault(); d.classList.remove('on'); take2(e.dataTransfer.files[0]); };
    },
    edit: showLint,
    roster() { $('#rfile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { useRoster(await ROSTER.file(f, defs())); } catch (x) { tell('파일을 읽지 못했습니다', '엑셀에서 명단을 복사해 붙여 넣어 주세요.'); } e.target.value = ''; }; },
    async print() {
      const s = people()[0], el = $('#pv'); if (!s) return; if (D.mode === 'orig') { el.addEventListener('orig', () => AFTER.print()); $('[data-a=doPrint]').disabled = true; const ok = await SHEET.orig(el, D, s, soon); const b = $('[data-a=doPrint]'); if (b) b.disabled = !ok; }
      else { el.innerHTML = '<div class="pvs">' + SHEET.form(D, [s]).join('') + '</div>'; const fit = () => { const w = $('.pvs', el); if (!w) return; const k = Math.min(1, el.clientWidth / (210 * PAPER.kit.MM)); w.style.transform = `scale(${k})`; el.style.height = w.scrollHeight * k + 'px'; }; fit(); const ro = new ResizeObserver(() => $('.pvs', el) && el.isConnected ? fit() : ro.disconnect()); ro.observe(el); }
    }
  };
  function showLint() { const L = lint(D), el = $('#lint'); if (el) el.innerHTML = L.length ? `<div class="note ${L.some(x => x[2]) ? 'r' : 'b'}"><b>확인할 것</b><ul>${L.map(x => `<li>${esc(x[1])}</li>`).join('')}</ul></div>` : ''; return !L.some(x => x[2]); }

  /* ── 만들기 ── */
  function fresh(o) { const d = new Date(); d.setDate(d.getDate() + 7); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); R = {}; T = {}; C = null; D = { id: rid(9), mode: 'form', ti: '', sc: set.sc || '', lv: set.lv || 'm', sg: set.lv === 'e' ? 'g' : 'b', due: ymd(d), end: syEnd(syNext()), sy: syNext(), msg: '', mo: '', items: [], b: [], cl: [], at: Date.now(), ...o }; go('edit'); }
  async function take2(f) {
    if (!f) return; const b = $('#drop b'), t = b.textContent; b.textContent = '읽는 중입니다';
    try { const L = await READ.file(f), g = guess(L), id = rid(9); await PAPER.put('dg_' + id, f); fresh({ id, mode: 'orig', ti: g.ti, items: g.items, b: L.slice(0, 200).map(l => l.cells ? { r: l.cells } : { s: l.s }) }); }
    catch (e) { b.textContent = t; tell('이 파일은 바로 읽지 못했습니다', e.message || '한글이나 워드에서 PDF로 저장해 넣어 주세요.'); }
  }
  const defs = () => ({ g: +$('#dg').value || 0, c: +$('#dc').value || 0 });
  /* 같은 학생이면 먼저 만든 QR을 그대로 씁니다 */
  async function useRoster(x) {
    if (!x.list.length) return tell('학생 이름을 찾지 못했습니다', '학년, 반, 번호, 이름이 들어 있는 표를 복사해 붙여 넣어 주세요.');
    const old = people().map(s => ({ ...s, h: s.h, cl: s.cl, g: s.cl.g, c: s.cl.c })), used = new Set(), find = f => old.find(o => !used.has(o.k) && f(o)), by = {};
    const pick = x.list.map(s => { const o = find(o => o.g === s.g && o.c === s.c && o.nm === s.nm && o.n === s.n); if (o) used.add(o.k); return o; });
    x.list.forEach((s, i) => { if (!pick[i]) { const o = find(o => o.g === s.g && o.nm === s.nm && old.filter(q => q.g === s.g && q.nm === s.nm).length === 1 && x.list.filter(q => q.g === s.g && q.nm === s.nm).length === 1); if (o) { used.add(o.k); pick[i] = o; } } });
    const lost = old.filter(o => !used.has(o.k) && (R[o.k] || (T[o.h] || {}).a)); if (lost.length && !await ask('이미 낸 학생이 빠집니다', `${lost.map(o => o.nm).join(', ')} 학생이 새 명단에 없습니다. 그대로 바꾸면 회수판에서 사라집니다.`, '그대로 바꾸기', 1)) return;
    x.list.forEach((s, i) => { const k = s.g + '-' + s.c; const tl = s.t || (pick[i] && pick[i].t); (by[k] = by[k] || []).push({ k: pick[i] ? pick[i].k : rid(10), n: s.n, nm: s.nm, ...(tl ? { t: tl } : {}) }); });
    const cl = []; for (const k in by) { const [g, c] = k.split('-').map(Number), o = D.cl.find(q => q.g === g && q.c === c); cl.push(o ? { ...o, st: by[k] } : { id: rid(6), g, c, sec: b64(crypto.getRandomValues(new Uint8Array(18))), ...await pair(), st: by[k] }); }
    /* 반을 옮긴 학생이 이미 냈으면 옛 반 열쇠로 잠겨 있으므로, 답만 새 반에 종이 기록으로 옮겨 둡니다 */
    D.mv = [...(D.mv || []), ...cl.flatMap(c => c.st.filter(s => { const o = old.find(q => q.k === s.k); return o && o.cl && o.cl.id !== c.id && stat(o); }).map(s => { const a = stat(old.find(q => q.k === s.k)); return { k: s.k, a: a.a, f: a.f }; }))];
    D.cl = cl.sort((a, b) => a.g - b.g || a.c - b.c); await relink(); set.ro = x.list.map(({ t, ...s }) => s); /* 번호는 다음 동의서로 넘기지 않습니다 */ soon(); saveSet().catch(() => { }); draw(); if (x.bad.length) tell('명단에서 확인할 것이 있습니다', x.bad.slice(0, 10).join('\n') + (x.bad.length > 10 ? `\n그 밖에 ${x.bad.length - 10}건` : ''));
  }
  async function relink() { for (const c of D.cl) for (const s of c.st) { Object.defineProperty(s, 'cl', { value: c, enumerable: false, configurable: true, writable: true }); Object.defineProperty(s, 'h', { value: await sha(s.k), enumerable: false, configurable: true, writable: true }); } }
  const pubOf = D => ({ v: 1, ti: D.ti.trim(), sc: D.sc.trim(), sy: D.sy, lv: D.lv, sg: D.sg, due: D.due, msg: D.msg, mo: /^https:\/\//.test(D.mo) ? D.mo : '', mode: D.mode, shut: D.shut ? 1 : 0, items: D.items, b: D.b });
  /* 반 묶음과 학생 표시 */
  async function roomUp(d) { const up = {}; for (const c of d.cl) { up['c/' + c.id] = await lock(c.sec, 'cls', { g: c.g, c: c.c, x: c.x, y: c.y, d: c.d, st: c.st }); for (const s of c.st) up['n/' + s.h] = await lock(s.k, 'who', { w: whoOf(c, { ...s, nm: hide(s.nm) }), c: c.id, x: c.x, y: c.y }); } return up; }
  async function publish(quiet) {
    if (!showLintOk()) return false; D.items.forEach(x => { if (sensItem(x)) x.f = []; }); const first = !D.pubAt, j = JSON.stringify(pubOf(D)), ids = new Set(D.cl.map(c => c.id)), hs2 = new Set(people().map(s => s.h));
    if (!people().length) { go('roster'); return false; }
    const up = { ...await roomUp(D), pub: { j, at: SV } };
    (D.ph || []).forEach(h => { if (!hs2.has(h)) up['n/' + h] = null; }); (D.pc || []).forEach(c => { if (!ids.has(c)) up['c/' + c] = null; });
    await api(ROOM(D.id), 'PATCH', up); D.pubAt = D.pubAt || Date.now(); D.pj = j; D.ph = [...hs2]; D.pc = [...ids];
    for (const m of D.mv || []) { const s = people().find(x => x.k === m.k); if (s) await paper(s, m.a, m.f); } D.mv = [];
    if (!D.pr) { set.sc = D.sc; set.lv = D.lv; if (!DEMO || !quiet) await keepTpl(); } await saveD(); saveSet().catch(() => { }); cal(); if (!quiet) toast(first ? '학생별 QR을 만들었습니다' : '고친 내용을 올렸습니다'); return first ? 'first' : true;
  }
  /* 담임 링크 새로 만들기: 반 번호와 열쇠를 모두 바꾸고 낸 답을 새 열쇠로 옮긴 뒤 옛 자리를 지웁니다. 옛 링크로는 아무것도 열리지 않습니다 */
  async function rotate(ids) {
    if (!showLintOk()) throw new Error('빠진 칸을 채운 뒤 다시 눌러 주세요.'); const old = D.cl.filter(c => ids.includes(c.id)); D.rot = [...(D.rot || []), ...old.map(({ st, ...c }) => c)];
    D.cl = await Promise.all(D.cl.map(async c => ids.includes(c.id) ? { id: rid(6), g: c.g, c: c.c, sec: b64(crypto.getRandomValues(new Uint8Array(18))), ...await pair(), st: c.st } : c));
    await relink(); await saveD(); await publish(1); await moveOld(); C = null; await open(D, D.cl.length === 1 ? D.cl[0] : null);
  }
  async function moveOld() {
    for (const o of [...D.rot]) {
      const [r, t, q] = await Promise.all([api(`${ROOM(D.id)}/r/${o.id}`), api(`${ROOM(D.id)}/t/${o.id}`), api(`${ROOM(D.id)}/q`)]), up = {}, find = f => people().find(f);
      for (const id in r || {}) try { const x = await unseal(o, r[id]), s = find(s => s.k === x.k); if (s) { up[`r/${s.cl.id}/${id}m`] = { ...await seal(s.cl, x), at: r[id].at }; up[`q/${id}m`] = s.cl.id; } } catch (e) { }
      for (const h in t || {}) try { const x = await unlock(o.sec, 't', t[h].d), s = find(s => s.h === h); if (s && (!T[h] || (T[h].z || 0) <= (x.z || 0))) up[`t/${s.cl.id}/${h}`] = { d: await lock(s.cl.sec, 't', x), at: SV }; } catch (e) { }
      if (Object.keys(up).length) await api(ROOM(D.id), 'PATCH', up);
      const del = { ['r/' + o.id]: null, ['t/' + o.id]: null, ['c/' + o.id]: null }; for (const id in q || {}) if (q[id] === o.id) del['q/' + id] = null; await api(ROOM(D.id), 'PATCH', del); await api(BAK(D.id), 'PATCH', { ['r/' + o.id]: null, ['t/' + o.id]: null });
      D.rot = D.rot.filter(x => x.id !== o.id); await saveD();
    }
    await idb(s => s.delete(rng(D.id)));
  }
  /* 내 양식: 학생 정보 없이 내용만 남겨 다음에 그대로 씁니다. 원본 파일은 이 기기에만 있습니다 */
  const copyFile = async (a, b) => { const f = await PAPER.kit.get(a); if (f) await PAPER.put(b, { name: f.name, arrayBuffer: async () => f.buf }); return !!f; };
  async function keepTpl() { const L = set.tp = set.tp || []; D.tp = D.tp || rid(8); const x = JSON.parse(JSON.stringify({ id: D.tp, mode: D.mode, ti: D.ti, sg: D.sg, lv: D.lv, msg: D.msg, sm: D.sm, items: D.items, b: D.b, qp: D.qp || null })), i = L.findIndex(q => q.id === x.id); if (i >= 0) L.splice(i, 1); else if (D.mode === 'orig') await copyFile('dg_' + D.id, 'dgt_' + x.id); L.unshift(x); L.splice(40).forEach(q => PAPER.del('dgt_' + q.id)); }
  function showLintOk() { const L = lint(D).filter(x => x[2]); if (L.length) { if (V !== 'edit') go('edit'); showLint(); $('#lint').scrollIntoView({ block: 'center' }); toast(L[0][1]); return false; } return true; }

  /* ── 학생 한 명 ── */
  function student(s) {
    const x = stat(s), url = stuUrl(D.id, s.k);
    const ans = x ? x.a.slice() : D.items.map(() => 1), fv = D.items.map((q, i) => (q.f || []).map((_, j) => (x && x.f && x.f[i] && x.f[i][j]) || ''));
    return box(`<h2>${esc(whoOf(s.cl, s))}</h2><p class="mu">${x ? `${x.w}(으)로 냄 · ${when(x.at)}${x.gn ? ' · 보호자 ' + esc(x.gn) : ''}`.replace('휴대폰(으)로', '휴대폰으로').replace('종이(으)로', '종이로') : '아직 안 냄'}</p>
      ${D.items.map((q, i) => `<div class="qa"><b>${esc(q.t)}</b>${q.j === 3 ? '' : `<div class="yn"><button data-e="${i}" data-v="1" aria-pressed="${!!ans[i]}">${YES(q)}</button><button class="n" data-e="${i}" data-v="0" aria-pressed="${!ans[i]}">${NO(q)}</button></div>`}${(q.f || []).map((f, j) => `<label class="f">${esc(f)}<input data-ef="${i}.${j}" value="${esc(fv[i][j])}"></label>`).join('')}</div>`).join('')}
      ${x && (x.gs || x.ss) ? `<div class="row">${x.ss ? `<figure><img src="${esc(x.ss)}" alt="학생 서명"><figcaption>학생</figcaption></figure>` : ''}${x.gs ? `<figure><img src="${esc(x.gs)}" alt="보호자 서명"><figcaption>보호자</figcaption></figure>` : ''}</div>` : ''}
      ${x && x.gt ? `<p class="mu sm">보호자 ${esc(x.gt)} · ${x.ok ? `확인 문자 ${when(x.ok)}` : '확인 문자 아직'}</p>` : ''}
      <div class="row end"><button class="btn red" value="save">${!x ? '종이로 받음' : x.w === '종이' ? '고친 대로 저장' : '종이로 다시 받아 고침'}</button></div>
      <div class="row sm3"><button class="btn s" value="link">이 학생 링크 복사</button><a class="btn s" href="${esc(url)}" target="_blank" rel="noopener">학부모 화면 보기</a><button class="btn s" value="one">다시 인쇄</button>${x ? '<button class="btn s del" value="undo">안 낸 것으로</button>' : ''}<button class="btn s" value="">닫기</button></div>`, d => {
      d.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { ans[b.dataset.e] = +b.dataset.v; $$(`[data-e="${b.dataset.e}"]`, d).forEach(z => z.setAttribute('aria-pressed', z === b)); } });
      d.addEventListener('input', e => { const f = e.target.dataset.ef; if (f) { const [i, j] = f.split('.'); fv[i][j] = e.target.value; } });
    }).then(async v => {
      try {
        if (v === 'save') { await paper(s, ans, fv); toast(s.nm + ' 종이로 받았습니다'); } if (v === 'undo') await mark(s, { a: null, v: now(), sms: 0 });
        if (v === 'link') copy(`[${D.sc}] ${D.ti}\n${whoOf(s.cl, { ...s, nm: hide(s.nm) })}\n${kday(D.due)}까지 아래 링크에서 내 주세요.\n${url}`, '문구와 링크를 복사했습니다'); if (v === 'one') return printL([s]);
      } catch (e) { toast(e.message); } if (V === 'board') draw();
    });
  }
  const smsText = s => `[${D.sc}] ${s.nm} 학생의 「${D.ti}」에 보호자께서 ${when(stat(s).at)}에 동의 여부를 답하신 것을 확인했습니다. 직접 내신 것이 아니면 담임에게 연락해 주세요.`;
  async function sms(s) {
    const x = stat(s), t = smsText(s);
    const v = await box(`<h2>동의 확인 문자</h2><p>${esc(s.nm)} 보호자 ${esc(x.gn)} <b>${esc(x.gt)}</b></p><p class="quote">${esc(t)}</p><p class="mu sm">휴대폰에서는 문자 창이 바로 열립니다. 컴퓨터에서는 문구를 복사해 학교 문자로 보내세요.</p><div class="row end"><a class="btn" href="${esc(smsHref(x.gt, t))}">문자 창 열기</a><button class="btn" data-cp>문구 복사</button><button class="btn pri" value="ok">보냈습니다</button></div>`, d => { $('[data-cp]', d).onclick = () => copy(t); });
    if (v) try { await mark(s, { sms: now() }); draw(); } catch (e) { toast(e.message); }
  }

  /* ── 인쇄 ── */
  /* 「PDF로 저장」할 때 파일 이름이 됩니다 */
  const nameIt = n => { const o = document.title; document.title = n.replace(/[\\/:*?"<>|]/g, ' ').trim(); addEventListener('afterprint', () => { document.title = o; }, { once: true }); };
  async function printL(L, dp) {
    if (!L.length) return toast('인쇄할 학생이 없습니다'); toast('인쇄 준비 중입니다'); { const cs = new Set(L.map(s => s.cl)); nameIt(`${D.ti} ${cs.size === 1 ? clsOf([...cs][0]) : ''} 배부용`); }
    try { if (D.mode === 'orig') { const x = await SHEET.origPages(D, L, dp); await SHEET.print(x.els, x.size); } else await SHEET.print(SHEET.form(D, L, dp)); }
    catch (e) { if (D.mode === 'orig' && D.own !== 0) { sel = new Set(L.map(s => s.cl.id)); go('print'); toast('원본 파일을 먼저 넣어 주세요'); } else if (D.mode === 'orig') { if (await ask('원본 파일이 이 기기에 없습니다', '담당 선생님께 원본을 부탁하거나, 같은 내용의 기본 양식으로 인쇄할 수 있습니다.', '기본 양식으로 인쇄')) await SHEET.print(SHEET.form(D, L, dp)); } else toast(e.message); }
  }

  /* ── 종이 훑기 ── */
  async function scan() {
    let on = true, stream = null, last = '', lt = 0, n = 0, cur = null; const kakao = /KAKAOTALK/i.test(navigator.userAgent), out = D.own === 0 ? clsUrl(D.cl[0]) : await pwUrl();
    const beep = ok => { try { const A = scan.ac = scan.ac || new AudioContext(), o = A.createOscillator(), g = A.createGain(), t = A.currentTime; o.connect(g); g.connect(A.destination); o.frequency.value = ok ? 880 : 200; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.start(t); o.stop(t + .27); } catch (e) { } if (navigator.vibrate) navigator.vibrate(ok ? 60 : [60, 60, 60]); };
    await box(`<div class="scan"><video id="vid" playsinline muted></video><p id="sm" aria-live="polite">종이의 QR을 화면 안에 비춰 주세요</p></div><div id="sr"></div><div class="row end"><span id="sn" class="mu">0장 훑음</span><button class="btn pri" value="">그만 훑기</button></div>`, d => {
      d.classList.add('full'); d.addEventListener('close', () => { on = false; if (stream) stream.getTracks().forEach(t => t.stop()); });
      const say = m => { $('#sm', d).innerHTML = m; };
      d.addEventListener('click', async e => { const b = e.target.closest('[data-e]'); if (!b || !cur) return; const s = cur.s; cur.a[b.dataset.e] = cur.a[b.dataset.e] ? 0 : 1; card(); try { await paper(s, cur.a, cur.f); } catch (x) { toast(x.message); } });
      const card = () => { $('#sr', d).innerHTML = cur ? `<div class="hit"><b>${esc(whoOf(cur.s.cl, cur.s))}</b>${D.items.some(q => q.j !== 3) ? '<p class="mu sm">「안 함」에 표시했으면 그 항목을 누르세요</p>' : ''}<div class="chips">${D.items.map((q, i) => q.j === 3 ? '' : `<button class="chip ${cur.a[i] ? '' : 'neg'}" data-e="${i}">${esc(q.s || q.t)}: ${cur.a[i] ? YES(q) : NO(q)}</button>`).join('')}</div></div>` : ''; };
      async function hit(t) {
        let u; SAFE.touch(); try { u = stuOf(new URL(t)); } catch (e) { } if (!u) { beep(0); return say('동의서 QR이 아닙니다'); } if (u.d !== D.id) { beep(0); return say('다른 동의서의 QR입니다'); }
        const s = people().find(x => x.k === u.s); if (!s) { beep(0); return say(D.own === 0 ? '우리 반 명단에 없는 학생입니다' : '명단에 없는 학생입니다'); }
        const x = stat(s); if (x && x.w === '휴대폰') { beep(1); cur = null; card(); return say(`${esc(s.nm)} 학생은 휴대폰으로 이미 냈습니다`); }
        if (x) { beep(1); cur = { s, a: x.a.slice(), f: x.f }; card(); return say(`${esc(s.nm)} 이미 훑은 종이입니다`); }
        cur = { s, a: D.items.map(() => 1), f: [] }; card(); try { await paper(s, cur.a, []); beep(1); $('#sn', d).textContent = ++n + '장 훑음'; say(`<b>${esc(s.nm)}</b> 받았습니다`); } catch (e) { beep(0); cur = null; card(); say(esc(e.message)); }
      }
      scan.hit = hit;
      (async () => {
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); } catch (e) {
          if (kakao) return say(`카카오톡 안에서는 카메라가 열리지 않습니다. <a class="btn s" href="kakaotalk://web/openExternal?url=${encodeURIComponent(out)}">기본 브라우저로 열기</a>`);
          return say(e && e.name === 'NotAllowedError' ? '카메라 사용을 허용한 뒤 다시 눌러 주세요. 카메라 없이 「이름을 눌러 종이 회수 표시하기」로도 됩니다.' : '이 기기에서 카메라를 찾지 못했습니다. 휴대폰에서 열거나 「이름을 눌러 종이 회수 표시하기」를 쓰세요.');
        }
        if (!on) return stream.getTracks().forEach(t => t.stop()); const v = $('#vid', d); v.srcObject = stream; try { await v.play(); } catch (e) { }
        let det = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { } if (!det) try { await need('../kiosk/jsqr.js', () => window.jsQR); } catch (e) { return say(esc(e.message)); }
        const cv = document.createElement('canvas'); let mid = false;
        while (on) {
          if (v.readyState >= 2 && !document.hidden) {
            let t = ''; try { if (det) t = ((await det.detect(v))[0] || {}).rawValue; else { mid = !mid; const W = v.videoWidth, H = v.videoHeight, w = mid ? Math.min(W, 640) : W, h = mid ? Math.min(H, 640) : H, k = mid ? 1 : Math.min(1, 800 / W); cv.width = w * k; cv.height = h * k; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, cv.width, cv.height); const r = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }); t = r && r.data; } } catch (e) { }
            if (t && (t !== last || Date.now() - lt > 4000)) { last = t; lt = Date.now(); await hit(t); } else if (t) lt = Date.now();
          } await new Promise(r => setTimeout(r, det ? 130 : 200));
        }
      })();
    }); if (V === 'board') draw();
  }
  const clsUrl = c => `${BASE}${DEMO ? '?demo=1' : ''}#c=${D.id}.${c.id}.${c.sec}`, keyUrl = () => `${BASE}${DEMO ? '?demo=1' : ''}#t=${bx.id}.${bx.key}`, pwUrl = async () => SAFE.on ? `${BASE}#k=${await SAFE.enc({ id: bx.id, key: bx.key })}` : keyUrl();
  const tsv = L => L.map(s => [s.cl.g || '', s.cl.c || '', s.n, s.nm].join('\t')).join('\n');

  function book() {
    const L = people(C), hd = ['학년', '반', '번호', '이름'], who = s => [s.cl.g || '', s.cl.c || '', s.n, s.nm], F = D.items.flatMap((q, i) => (q.f || []).map((f, j) => [i, j, f])), un = n => n.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28), used = {};
    const all = [[...hd, '제출', '낸 때', ...D.items.map(q => q.s || q.t), ...F.map(x => x[2]), '보호자', '보호자 휴대전화', '확인 문자'].map(v => ({ v, s: 1 })), ...L.map(s => { const x = stat(s); return [...who(s), x ? x.w : '안 냄', x ? when(x.at) : '', ...D.items.map((q, i) => x ? (x.a[i] ? YES(q) : NO(q)) : ''), ...F.map(([i, j]) => (x && x.f && x.f[i] && x.f[i][j]) || ''), (x && x.gn) || '', (x && x.gt) || '', x && x.ok ? when(x.ok) : '']; })];
    const nm = n => { let q = un(n), i = 2; while (used[q]) q = un(n).slice(0, 25) + ' ' + i++; used[q] = 1; return q; }, w = all[0].map((h, i) => i < 3 ? 7 : Math.min(30, Math.max(10, ...all.map(r => String((r[i] && r[i].v) ?? r[i] ?? '').length * 1.9))));
    const list = (n, M) => ({ n: nm(n), w: [7, 7, 7, 14], freeze: 1, rows: [hd.map(v => ({ v, s: 1 })), ...M.map(who)] });
    return Files.xlsx([{ n: nm('전체'), w, freeze: 1, rows: all }, list('안 낸 학생', miss(C)), ...D.items.flatMap((q, i) => q.j === 3 ? [] : [list((q.s || q.t) + ' ' + listN(q), L.filter(s => listed(q, i, s)))])]);
  }
  const logSheet = x => [`<div class="sheet a4"><div class="form" style="font-size:12pt"><header><div><div>${esc(x.sc)}</div><h1>개인정보 파기 기록</h1></div></header><table class="lg">${[['동의서', x.ti], ['받은 항목', x.it], ['대상', `${x.n}명 (제출 ${x.r}명)`], ['파기한 자료', '학생 명단, 휴대폰 제출 답과 서명, 종이 회수 기록'], ['파기 방법', '서버와 이 기기에 저장된 전자 자료 삭제'], ['파기한 날', kfull(x.d)]].map(r => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</table><div class="sg"><div><span>담당자</span><i></i><span>(서명)</span></div><div><span>개인정보 보호책임자</span><i></i><span>(서명)</span></div></div></div></div>`];
  async function kill(id) {
    const d = docs[id]; if (!d) return; if (!D || D.id !== id) { await relinkFor(d); await open(d, null); }
    const n = people().length, r = people().filter(stat).length; if (!await ask('서버 자료를 지울까요?', `「${d.ti}」의 명단 ${n}명과 제출 ${r}건, 서명이 모두 사라집니다. 되돌릴 수 없습니다. 보관할 엑셀과 PDF는 먼저 받아 두세요.`, '지우기', 1)) { if (V === 'home') D = null; return; }
    try { await api(ROOM(id), 'DELETE'); await api(BAK(id), 'DELETE'); await api(`${BOX()}/${id}`, 'DELETE'); } catch (e) { return toast(e.message); }
    clearTimeout(sv); sv = 0; idb(s => s.delete(rng(id))); PAPER.del('dg_' + id); const x = { ti: d.ti, sc: d.sc, it: d.items.map(q => q.t).join(', '), n, r, d: today() }; delete docs[id]; D = null; if (d.pubAt && !d.pr) LOG.unshift(x); LOG = LOG.slice(0, 50); saveSet().catch(() => { }); cal(); go('home');
    if (d.pr) { set.pr = 1; saveSet().catch(() => { }); draw(); return toast('연습 자료를 지웠습니다'); } if (d.pubAt && await ask('지웠습니다', '파기 기록 한 장을 인쇄해 둘 수 있습니다. 나중에 목록 아래에서도 인쇄됩니다.', '파기 기록 인쇄')) SHEET.print(logSheet(x));
  }
  async function relinkFor(d) { const o = D; D = d; await relink(); D = o; }
  async function openDoc(id) { const d = docs[id]; await relinkFor(d); tab = -1; if (!d.pubAt) { D = d; C = null; R = {}; T = {}; return go('edit'); } D = d; toast('회수판을 여는 중입니다'); await open(d, d.cl.length === 1 ? d.cl[0] : null); go('board'); }
  async function openCls(m) {
    let p, c; try { const [a, b] = await Promise.all([api(ROOM(m.d) + '/pub'), api(`${ROOM(m.d)}/c/${m.c}`)]); p = a && JSON.parse(a.j); c = b && await unlock(m.s, 'cls', b); } catch (e) { if (/인터넷|서버/.test(e.message)) { off = e.message; return go('home'); } }
    if (!p || !c) { if (m.due && m.due < today()) { mine = mine.filter(x => x.d !== m.d || x.c !== m.c); await keep(); } go('home'); return tell('회수판을 열 수 없습니다', '담당 선생님이 자료를 지웠거나 링크를 새로 만들었습니다. 담당 선생님께 새 링크를 부탁해 주세요.'); }
    const d = { ...p, id: m.d, own: 0, pubAt: 1, cl: [{ ...c, id: m.c, sec: m.s }] }; await relinkFor(d); const e = { ...m, n: clsOf(c), ti: p.ti, due: p.due }; mine = [e, ...mine.filter(x => x.d !== m.d || x.c !== m.c)].slice(0, 20); await keep(); cal();
    tab = -1; await open(d, d.cl[0]); go('board');
  }

  const HOW = () => `「${D.ti}」 담임 선생님 안내 (${kday(D.due)}까지)
1. 우리 반 링크를 열고 비밀번호를 8자 이상으로 정해 주세요. 다음부터 그 비밀번호로 열립니다.
2. 종이로 가져온 학생은 휴대폰에서 「종이 QR 훑기」를 눌러 QR을 비추면 됩니다.
3. 안 낸 학생은 붉은 점선으로 보입니다. 「안 낸 집 알림 문구」를 눌러 문자나 알림장에 붙여 보내 주세요.
학생 이름이 보이는 링크이니 다른 사람에게 보내지 말아 주세요.`;

  /* ── 연습: 가짜 학생 두 명으로 내 휴대폰과 프린터를 시험합니다 ── */
  async function practice(b) {
    if (b) b.disabled = true;
    try {
      await needPw(); await newBox(); const old = Object.values(docs).find(d => d.pr); if (old) return openDoc(old.id);
      const f = FORMS.find(x => x.id === 'photo').items[0]; fresh({ pr: 1, ti: '연습용 동의서', sc: set.sc || '우리 학교', items: [{ ...f }], cl: [{ id: rid(6), g: 1, c: 1, sec: b64(crypto.getRandomValues(new Uint8Array(18))), ...await pair(), st: [{ k: rid(10), n: 1, nm: '연습하나' }, { k: rid(10), n: 2, nm: '연습두리' }] }] });
      await relink(); await publish(1); await open(D, D.cl[0]); go('board');
    } catch (e) { toast(e.message); go('home'); }
  }
  const drill = () => { const [a, z] = people(), x = stat(a), y = stat(z), li = (ok, h) => `<li class="${ok ? 'ok' : ''}">${ok ? '<b>됐습니다.</b> ' : ''}${h}</li>`; return `<section class="card drill"><div><h2>내 휴대폰으로 해 보기</h2><ol>${li(x && x.w === '휴대폰', '휴대폰 카메라로 옆의 QR을 찍어 학부모처럼 서명하고 내 보세요. 잠시 뒤 아래 1번 칸이 「휴대폰」으로 바뀝니다.')}${li(y, '「인쇄하기」로 두 장을 뽑아 보세요. 그다음 휴대폰에서 이 목록을 열고(첫 화면 「다른 기기에서 쓰기」) 「종이 QR 훑기」로 2번 종이를 비춰 보세요.')}${li(0, '다 해 봤으면 연습 자료를 지우세요.')}</ol><button class="btn red" data-a="kill" data-id="${D.id}">연습 자료 지우기</button></div><div class="dq">${qrSvg(stuUrl(D.id, a.k))}</div></section>`; };

  /* ── 누르기 ── */
  const ACT = {
    home: async () => { if (sv) await saveD().catch(() => { }); D = null; C = null; go('home'); }, retry: () => location.reload(), edit: () => go('edit'), board: () => go('board'), roster: () => go('roster'), sync: async () => { await sync(); draw(); toast(off || '새로 고쳤습니다'); },
    make: () => { const ids = $$('[name=fm]:checked').map(x => x.value), F = FORMS.filter(f => ids.includes(f.id)); if (!F.length) return toast('양식을 하나 이상 골라 주세요'); fresh({ ti: F.length === 1 ? `${F[0].n} ${F[0].id === 'check' ? '' : F[0].items[0].j ? '신청서 및 개인정보 동의서' : '개인정보 동의서'}`.trim() : '개인정보 수집·이용 동의서', items: F.flatMap(f => f.items.map(x => ({ ...x, s: F.length > 1 && f.items.length > 1 && x.s.length < 5 && !f.n.includes(x.s) ? ((f.sh || f.n.slice(0, 2)) + ' ' + x.s) : x.s, f: (x.f || []).slice() }))) }); },
    tpl: async b => { const x = JSON.parse(JSON.stringify(set.tp[+b.dataset.n])), id = rid(9), { id: tp, ...o } = x; if (x.mode === 'orig') await copyFile('dgt_' + tp, 'dg_' + id); fresh({ ...o, id, tp }); },
    tplX: async b => { const x = set.tp[+b.dataset.n]; if (!await ask('이 양식을 지울까요?', `「${x.ti}」 양식만 지워집니다. 받고 있는 동의서는 그대로입니다.`, '지우기', 1)) return; set.tp.splice(+b.dataset.n, 1); PAPER.del('dgt_' + x.id); saveSet().catch(e => toast(e.message)); draw(); },
    blank: () => fresh({ items: [{ t: '', s: '', p: '', c: '', k: '1년', no: '', f: [] }] }), file: () => $('#file').click(),
    paste: () => { const v = $('#txt').value; if (v.trim().length < 2) return toast('글을 먼저 넣어 주세요'); const L = READ.textLines(v), g = guess(L), ti = L[0].s.length < 60 && !L[0].cells ? L[0].s : g.ti; fresh({ mode: 'text', ti, b: L.slice(L[0].s === ti ? 1 : 0, 300).map(l => l.cells ? { r: l.cells } : { s: l.s }), items: g.items.map(x => ({ t: x.t, s: x.s, j: x.j || 0, o: x.o, z: x.z, p: '', c: '', k: '', no: '', f: [] })) }); },
    add: () => { D.items.push({ t: '', s: '', p: '', c: '', k: '1년', no: '', f: [] }); soon(); draw(); $('#t' + (D.items.length - 1)).focus(); }, del: b => { D.items.splice(+b.dataset.n, 1); soon(); draw(); },
    modu: async () => { await copy([D.ti, ...D.items.flatMap((x, i) => [`${i + 1}. ${x.t}`, `목적: ${x.p}`, `항목: ${x.c}`, `보유 기간: ${x.k}`, x.to ? `제공받는 곳: ${x.to}` : '', x.no])].filter(Boolean).join('\n'), '글을 복사했습니다. 열린 창에 붙여 넣으세요'); window.open('../modu/', '_blank', 'noopener'); },
    toRoster: async () => { if (showLintOk()) { try { await needPw(); await saveD(); saveSet().catch(() => { }); go('roster'); } catch (e) { toast(e.message); } } },
    rsAdd: () => useRoster(ROSTER.text($('#rs').value, defs())), rsFile: () => $('#rfile').click(), rsLast: () => useRoster({ list: set.ro.map(x => ({ ...x })), bad: [] }),
    rsCls: async b => { const c = D.cl.find(x => x.id === b.dataset.c); let t = ''; const v = await box(`<h2>${esc(clsOf(c))}</h2><p class="mu">한 줄에 「번호 이름 보호자번호」. 번호는 없어도 됩니다. 줄을 지우거나 더하면 됩니다.</p><textarea rows="12" id="rc">${esc(c.st.map(s => [s.n, s.nm, s.t ? telShow(s.t) : ''].join(' ').trim()).join('\n'))}</textarea><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">이대로 바꾸기</button></div>`, d => { d.addEventListener('click', () => { t = $('#rc', d).value; }, true); }); if (!v) return; const x = ROSTER.text(t, { g: c.g, c: c.c }); await useRoster({ list: [...D.cl.filter(q => q !== c).flatMap(q => q.st.map(s => ({ g: q.g, c: q.c, n: s.n, nm: s.nm, t: s.t }))), ...x.list.map(s => ({ ...s, g: c.g, c: c.c }))], bad: x.bad }); },
    pub: async b => { b.disabled = true; try { const r = await publish(); if (r === 'first') { sel = new Set(D.cl.map(c => c.id)); D.first = 1; await open(D, D.cl.length === 1 ? D.cl[0] : null); go('print'); } else if (r) { if (C) C = D.cl.find(c => c.id === C.id) || null; if (!C && D.cl.length === 1) C = D.cl[0]; go('board'); } } catch (e) { toast(e.message); } b.disabled = false; },
    send: () => { onlyNo = true; go('send'); }, onlyNo: b => { onlyNo = b.checked; draw(); },
    tels: async () => {
      const x = ROSTER.text($('#tl').value, C ? { g: C.g, c: C.c } : {}), P = people(C), hit = new Map(), no = [];
      x.list.forEach(r => { if (!r.t) return; let L = P.filter(s => s.nm === r.nm); if (L.length > 1) L = L.filter(s => s.n === r.n && (!r.c || s.cl.c === r.c) && (!r.g || s.cl.g === r.g)); L.length === 1 ? hit.set(L[0], r.t) : no.push(r.nm); });
      if (!hit.size) return tell('넣은 번호가 없습니다', '「번호 이름 휴대전화」 순서로 붙여 넣어 주세요. 이름은 명단과 같아야 합니다.'); try { await putT([...hit.keys()], s => ({ t: hit.get(s) })); draw(); toast(`${hit.size}명의 번호를 넣었습니다`); if (no.length) tell('짝을 찾지 못한 이름', no.join(', ')); } catch (e) { toast(e.message); }
    },
    telX: async () => { if (!await ask('보호자 번호를 모두 지울까요?', '이 동의서에 넣은 번호만 지워집니다. 제출한 내용은 그대로입니다.', '번호 지우기', 1)) return; try { await putT(people(C).filter(telS), () => ({ t: '' })); if (D.own !== 0) { people(C).forEach(s => { delete s.t; }); await publish(1); } draw(); toast('번호를 지웠습니다'); } catch (e) { toast(e.message); } },
    smx: () => { const L = (onlyNo ? miss(C) : people(C)).filter(telS), H = ['이름', '휴대전화', '링크', '문구', '학년', '반', '번호']; save(`문자 발송 명단 ${today()}.xlsx`, Files.xlsx([{ n: '문자 발송', w: [12, 16, 60, 80, 7, 7, 7], freeze: 1, rows: [H.map(v => ({ v, s: 1 })), ...L.map(s => [s.nm, telShow(telS(s)), stuUrl(D.id, s.k), linkTxt(s), s.cl.g || '', s.cl.c || '', s.n])] }])); toast(`${L.length}명 엑셀을 받았습니다`); },
    print1: () => { sel = new Set((C ? [C] : D.cl).map(c => c.id)); D.first = 0; go('print'); }, selA: () => { sel = new Set(D.cl.map(c => c.id)); chipSel(); }, selN: () => { sel.clear(); chipSel(); },
    doPrint: async b => { b.disabled = true; dup = $('#dup').checked; await printL(D.cl.filter(c => sel.has(c.id)).flatMap(c => c.st), dup); b.disabled = false; },
    reprint: () => printL(miss(C)), scan, tap: b => { tap = b.checked; },
    msg: () => { const n = miss(C).length; copy(`안녕하세요. ${D.sc}입니다.\n「${D.ti}」 답을 아직 받지 못해 안내드립니다. 나눠 드린 종이의 QR을 휴대폰으로 찍어 내시거나, 종이에 써서 보내 주세요.\n${kday(D.due)}까지 부탁드립니다.`, '문구를 복사했습니다'); if (n) tell(`안 낸 학생 ${n}명`, miss(C).map(s => (C ? '' : clsOf(s.cl) + ' ') + s.nm).join(', ') + '\n\n알림 문구는 복사해 두었습니다. 쓰시던 문자나 알림장에 붙여 보내세요.'); else toast('모두 냈습니다'); },
    names: () => copy(tsv((C || D.cl[0]).st.filter(s => listed(D.items[tab], tab, s))), '명단을 복사했습니다'), noAll: b => { const i = +b.dataset.n, L = people().filter(s => listed(D.items[i], i, s)); L.length ? copy(tsv(L), `${listN(D.items[i])} ${L.length}명을 복사했습니다`) : toast('아무도 없습니다'); },
    xlsx: () => { save(`${D.ti} ${C ? clsOf(C) : ''} ${today()}.xlsx`, book()); toast('엑셀 파일을 받았습니다'); },
    signed: () => { const L = people(C).map(s => { const x = stat(s); return x && x.w === '휴대폰' ? Object.assign(Object.create(s), { ans: x, k: s.k, n: s.n, nm: s.nm, cl: s.cl }) : null; }).filter(Boolean); if (!L.length) return toast('휴대폰으로 낸 사람이 아직 없습니다'); nameIt(`${D.ti} ${C ? clsOf(C) : '전체'} 제출본`); SHEET.print(SHEET.form(D, L)); },
    smsAll: async () => {
      const L = needSms(C); save(`동의 확인 문자 ${today()}.xlsx`, Files.xlsx([{ n: '동의 확인 문자', w: [12, 16, 80, 7, 7, 7], freeze: 1, rows: [['이름', '휴대전화', '문구', '학년', '반', '번호'].map(v => ({ v, s: 1 })), ...L.map(s => [s.nm, telShow(stat(s).gt), smsText(s), s.cl.g || '', s.cl.c || '', s.n])] }]));
      if (await ask(`${L.length}곳 엑셀을 받았습니다`, '학교 문자 시스템에 이 파일을 올려 보낸 뒤 「보냈습니다」를 눌러 주세요.', '보냈습니다')) { try { await putT(L, () => ({ sms: now() })); draw(); toast('확인 문자를 보낸 것으로 표시했습니다'); } catch (e) { toast(e.message); } }
    },
    sms: b => sms(people().find(s => s.k === b.dataset.s)),
    practice, links: () => box(`<h2>담임 링크</h2><p>반마다 링크가 다릅니다. 받은 선생님은 자기 반 회수판만 보고, 종이를 훑고, 안 낸 집에 알릴 수 있습니다.</p><div class="lk">${D.cl.map(c => `<p class="row"><b>${esc(clsOf(c))}</b><button class="btn s" data-l="${c.id}">링크 복사</button><button class="btn s" value="${c.id}">새로 만들기</button></p>`).join('')}</div><p class="mu sm">학생 이름이 보이는 링크이니 담임 선생님께만 보내 주세요. 잘못 보냈으면 「새로 만들기」를 누르세요. 먼저 보낸 링크는 바로 열리지 않게 되고, 낸 답과 학생 QR은 그대로입니다.</p><div class="row end"><button class="btn" data-l="all">모든 반 한꺼번에 복사</button><button class="btn pri" value="">닫기</button></div>`, d => { d.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const f = c => `[${D.ti}] ${clsOf(c)} 회수판\n${clsUrl(c)}`; copy(b.dataset.l === 'all' ? HOW() + '\n\n' + D.cl.map(f).join('\n\n') : f(D.cl.find(c => c.id === b.dataset.l)) + '\n\n' + HOW()); b.textContent = '복사했습니다'; }); }).then(async v => {
      const c = D.cl.find(x => x.id === v); if (!c || !await ask(`${clsOf(c)} 담임 링크를 새로 만들까요?`, '먼저 보낸 링크로는 회수판이 더 열리지 않습니다. 새 링크를 담임 선생님께 다시 보내 주세요.', '새로 만들기')) return;
      toast('새 링크를 만드는 중입니다'); try { const { g, c: n } = c; await rotate([c.id]); draw(); const x = D.cl.find(q => q.g === g && q.c === n), u = `[${D.ti}] ${clsOf(x)} 회수판\n${clsUrl(x)}`; if (await box(`<h2>새 링크를 만들었습니다</h2><p>${esc(clsOf(x))} 옛 링크는 이제 열리지 않습니다.</p><div class="row end"><button class="btn" value="">닫기</button><button class="btn pri" value="1">새 링크 복사</button></div>`)) copy(u); } catch (e) { toast(e.message); }
    }),
    lock: () => SAFE.now(),
    key: async () => {
      if (!DEMO) await needPw(); await newBox(); const u = await pwUrl(); bx.ok = 1; await keep(); draw(); await copy(u, '링크를 복사했습니다'); if (DEMO) return tell('링크를 복사했습니다', '실제로 쓸 때는 비밀번호로 잠긴 링크가 나옵니다.');
      await box(`<h2>다른 기기에서 쓰기</h2><div class="dq">${qrSvg(u)}</div><p><b>휴대폰</b>은 카메라로 이 QR을 찍으세요. <b>다른 컴퓨터</b>는 방금 복사된 링크를 붙여 넣어 여세요. 열리면 <b>지금 비밀번호</b>를 넣습니다.</p><p class="mu">비밀번호를 모르면 링크만으로는 열리지 않습니다.</p><div class="row end"><button class="btn" value="sos">비상 열쇠 파일 받기</button><button class="btn pri" value="">닫기</button></div>`).then(v => v && ACT.sos());
    },
    rdy: async () => { set.rdy = 1; try { await newBox(); await saveSet(); } catch (e) { toast(e.message); } draw(); },
    sos: async () => {
      await needPw(); await newBox(); save('동의줍줍 비상 열쇠.txt', new Blob([`도디쌤의 동의줍줍 비상 열쇠\r\n비밀번호를 잊었을 때 아래 주소를 열고 새 비밀번호를 정하세요.\r\n이 주소는 비밀번호 없이 모든 반 자료가 열립니다. 다른 사람에게 보내지 마세요.\r\n\r\n${keyUrl()}\r\n`], { type: 'text/plain' }));
      bx.sos = 1; await keep(); if (V === 'home') draw(); await tell('비상 열쇠 파일을 받았습니다', '비밀번호를 잊었을 때 쓰는 파일입니다. 이 파일만 있으면 모든 반이 열리니, 내려받기 폴더에 두지 말고 USB처럼 나만 쓰는 곳으로 옮겨 주세요.');
    },
    close: async () => { const v = await box(`<h2>마감과 파기</h2><p>휴대폰 제출은 ${esc(kday(D.due))}이 지나면 저절로 닫힙니다. 날짜는 「내용 고치기」에서 바꿉니다.</p><p><button class="btn" value="shut">${D.shut ? '휴대폰 제출 다시 열기' : '지금 바로 휴대폰 제출 닫기'}</button></p><p class="mu">보관할 자료는 「엑셀로 받기」와 「휴대폰 제출본 인쇄·PDF」로 먼저 받아 두세요. 서버 자료는 ${esc(kfull(D.end))}에 지우도록 알려 드립니다.</p><p><button class="btn del" value="kill">서버 자료 지금 파기하기</button></p><div class="row end"><button class="btn pri" value="">닫기</button></div>`); if (v === 'shut') { D.shut = D.shut ? 0 : 1; try { await publish(1); toast(D.shut ? '닫았습니다' : '다시 열었습니다'); } catch (e) { D.shut = D.shut ? 0 : 1; toast(e.message); } draw(); } if (v === 'kill') kill(D.id); },
    kill: b => kill(b.dataset.id), logp: b => SHEET.print(logSheet(LOG[+b.dataset.i])),
    demo0: () => { Object.keys(localStorage).filter(k => /^dongui\.demo/.test(k)).forEach(k => localStorage.removeItem(k)); Object.keys(localStorage).filter(k => /^dongui\.sent/.test(k) && k.includes('.demo')).forEach(k => localStorage.removeItem(k)); location.reload(); }
  };
  const chipSel = () => $$('[data-pc]').forEach(b => b.setAttribute('aria-pressed', sel.has(b.dataset.pc)));
  app.addEventListener('click', async e => {
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); return openDoc(o.dataset.open); } const m = e.target.closest('[data-mine]'); if (m) { e.preventDefault(); return openCls(mine[+m.dataset.mine]); }
    const p = e.target.closest('[data-pc]'); if (p) { const c = p.dataset.pc; sel.has(c) ? sel.delete(c) : sel.add(c); return chipSel(); }
    const s = e.target.closest('[data-stu]'); if (s) { const st = people().find(x => x.k === s.dataset.stu); if (tap && !stat(st)) { try { await paper(st); draw(); } catch (x) { toast(x.message); } return; } return student(st); }
    const t = e.target.closest('[data-tab]'); if (t) { tab = +t.dataset.tab; return draw(); }
    const c = e.target.closest('[data-c]:not([data-a])'); if (c) { C = D.cl.find(x => x.id === c.dataset.c) || null; tab = -1; return go('board'); }
    const sm = e.target.closest('[data-sm]'); if (sm) { const st = people().find(x => x.k === sm.dataset.sm); setTimeout(() => mark(st, { ln: now() }).then(() => V === 'send' && draw()).catch(() => { }), 700); return; }
    const a = e.target.closest('[data-a]'); if (a && ACT[a.dataset.a]) { if (a.tagName === 'A') e.preventDefault(); ACT[a.dataset.a](a); }
  });
  app.addEventListener('input', e => {
    const t = e.target, k = t.dataset.k, i = t.dataset.i; if (D && t.id === 'smt') { D.sm = t.value; if (D.own !== 0) soon(); $$('[data-sm]').forEach(a => { const s = people().find(x => x.k === a.dataset.sm); a.href = smsHref(telS(s), linkTxt(s)); }); return; } if (D && t.id === 'bt') { D.b = t.value.split('\n').filter(s => s.trim()).map(s => s.includes(' │ ') ? { r: s.split(' │ ') } : { s }); return soon(); } if (!D || (!k && !i)) return;
    if (k) { D[k] = t.value; if (k === 'sy') { D.sy = +t.value; D.end = $('#end').value = syEnd(D.sy); } if (k === 'lv' && t.value === 'e') { D.sg = 'g'; $('#sgn').value = 'g'; } }
    else { const [n, f] = i.split('.'), x = D.items[n]; if (f === 'f') x.f = t.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 6); else if (f === 'j') { x.j = +t.value; if (x.j === 3) { x.k = x.p = x.no = ''; } soon(); return draw(); } else if (t.type === 'checkbox') x[f] = t.checked ? 1 : 0; else x[f] = t.value; if (f === 't' && !x.sT) { x.s = t.value.replace(/개인정보|수집|이용|동의/g, '').trim().slice(0, 8); $('#s' + n).value = x.s; } if (f === 's') x.sT = 1; }
    soon(); clearTimeout(showLint.t); showLint.t = setTimeout(showLint, 700);
  });

  if (DEMO) await seed(); bx = bx || (DEMO ? LS.get(K('box'), null) : null);
  draw();
  if (hc) { await openCls({ d: hc[1], c: hc[2], s: hc[3] }); pull().catch(() => { }); }
  else { try { await pull(); } catch (e) { off = e.message; loaded = true; } if (ho && V === 'home' && docs[ho[1]]) await openDoc(ho[1]); else if (V === 'home') draw(); }
  window.DG = { get D() { return D; }, stat, people, scan, sync, keyUrl: () => keyUrl(), clsUrl };

  /* ── 체험판 자료 ── */
  async function seed() {
    if (LS.get('dongui.demo.db', null)) return; await newBox(); set = { sc: '곡선중학교', lv: 'm' }; const F = FORMS.filter(f => ['photo', 'sms'].includes(f.id)), d = new Date(); d.setDate(d.getDate() + 5);
    D = { id: 'demo' + rid(5), mode: 'form', ti: '개인정보 수집·이용 동의서', sc: '곡선중학교', lv: 'm', sg: 'b', due: ymd(d), end: syEnd(syear(ymd(d))), sy: syear(ymd(d)), msg: '', mo: '', items: F.flatMap(f => f.items.map(x => ({ ...x }))), b: [], cl: [], at: Date.now() };
    const NM = ['강서율 고은채 김도윤 김시아 나현우 남지호 문가온 박소이 박준서 배하린 서이안 송유나 신재민 안채원 윤하람 이로운 이수빈 임태오 장다인 정우진 조민서 최예준 한별 황지안', '구민재 권나래 김라온 김하준 노을 도하은 류건우 민서윤 박시우 백이서 손지안 심다온 양세찬 오유진 유하늘 이든 이채은 전해솔 정다희 조은성 차윤호 하지율 허민 홍가람'];
    for (let i = 0; i < 2; i++) D.cl.push({ id: rid(6), g: 2, c: 3 + i, sec: b64(crypto.getRandomValues(new Uint8Array(18))), ...await pair(), st: NM[i].split(' ').map((nm, n) => ({ k: rid(10), n: n + 1, nm })) });
    await relink(); await publish(1); bx.ok = 1; await keep();
    const sig = s => { const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d'); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = '#1c39b5'; g.beginPath(); let x = 60, y = 80; g.moveTo(x, y); for (let i = 0; i < 6; i++) { const nx = x + 34, ny = 75 + Math.sin(i * 1.7 + s) * 38; g.quadraticCurveTo(x + 10, y - 40 + (s * i * 7) % 50, nx, ny); x = nx; y = ny; } g.stroke(); return c.toDataURL('image/png'); };
    const up = {}, S = people(); for (let i = 0; i < S.length; i++) { const s = S[i]; if ([3, 8, 11, 14, 16, 19, 22, 27, 30, 33, 38, 41, 45].includes(i)) continue; const a = D.items.map((_, j) => (j === 0 && i % 7 === 4) || (j === 1 && i % 6 === 4) ? 0 : 1), f = [[], [], []]; if (i % 6 === 1) { await paper(s, a, f); continue; } const id = 'demo' + i; up[`r/${s.cl.id}/${id}`] = { ...await seal(s.cl, { k: s.k, a, f, u: i === 9 ? 1 : 0, gn: '보호자', gt: i === 9 ? '01000000000' : '', ss: sig(i), gs: sig(i + 5) }), at: Date.now() - (i + 1) * 7e5 }; up['q/' + id] = s.cl.id; }
    await api(ROOM(D.id), 'PATCH', up); D = null; T = {}; R = {};
  }
}
{ const u = stuOf(new URL(location.href)); /* 같은 창에서 다른 링크를 열면 # 뒤만 바뀌므로 새로 엽니다 */ addEventListener('hashchange', () => { if (location.hash.length > 1) location.reload(); }); u ? parent(u.d, u.s) : teacher(); }
