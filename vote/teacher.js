/* 학급 선거 앱 · 선생님 화면과 시작점 */
'use strict';
let S = null, IN = {}, es = null, live = false, dirtyT = 0, lastP = '', pubBusy = false, frozen = false, auto = 0, epoch = 0;
const DEV = LS.get('dev') || (() => { const d = rid(8); LS.set('dev', d); return d; })();
const RP = () => ROOM(S.code), voters = () => Object.entries(S.V).filter(([, v]) => v.ok === 1), rk = () => 'r' + S.rn;
const byNo = (a, b) => a[1].no.localeCompare(b[1].no, 'ko', { numeric: true });
/* 상태는 이 기기와 서버(비밀로 잠금)에 함께 둡니다. 다른 기기에서 이어 할 때 씁니다 */
function keepS() { if (!S) return; LS.set('t', S); clearTimeout(dirtyT); const E = epoch; dirtyT = setTimeout(async () => { if (S && E === epoch && !frozen && S.st !== 'end') try { await push(RP() + '/k', 'PUT', await enc(await secKey(S.sec), 'k', S)); } catch (e) { } }, 900); }
function P() {
  const p = { who: S.who, ti: S.ti, head: headOf(S), kind: S.kind, k: { x: S.ek.x, y: S.ek.y }, n: S.rk.n, st: S.st, rn: S.rn ? rk() : '', V: S.V0 || voters().length, i: Object.keys(S.bal).length, at: S.at };
  if (S.st === 'lobby') p.V = voters().length, p.i = 0; if (S.st === 'vote') p.V = voters().length;
  if (S.R && S.st !== 'end') p.R = { t: S.R.t, c: S.R.c, yn: S.R.yn ? 1 : 0 }; if (S.st === 'count') p.sh = S.sh; if (S.st === 'end') p.win = S.win; return p;
}
async function pub() { if (pubBusy || frozen || !S) return; pubBusy = true; const E = epoch; try { for (; ;) { if (!S || E !== epoch || frozen) break; const p = P(), j = JSON.stringify(p); if (j === lastP) break; await push(RP() + '/p', 'PUT', p); lastP = j; } } catch (e) { toast('학생 화면에 보내지 못했습니다. 인터넷 연결을 확인해 주세요'); setTimeout(pub, 3000); } pubBusy = false; }
const up = () => { keepS(); pub(); draw(); };

/* ── 학생에게서 오는 것 받기 ── */
function setAt(path, d, patch) { const a = path.split('/').filter(Boolean); if (!a.length) { IN = patch ? { ...IN, ...d } : d || {}; return; } let o = IN; const k = a.pop(); for (const x of a) o = o[x] = o[x] && typeof o[x] === 'object' ? o[x] : {}; if (patch) o[k] = { ...o[k], ...d }; else if (d === null) delete o[k]; else o[k] = d; }
function listen() {
  es?.close(); es = null; live = false; if (!S || S.st === 'end') return; if (DEMO) return;
  es = new EventSource(DB + RP() + '/in.json'); const on = p => e => { const m = JSON.parse(e.data); if (!m) return; live = true; setAt(m.path, m.data, p); chew(); };
  es.addEventListener('put', on(0)); es.addEventListener('patch', on(1)); es.onerror = () => { live = false; };
}
let beat = 0; setInterval(async () => { if (!S || S.st === 'end' || frozen || (live && ++beat % 10)) return; const E = epoch; try { const d = await api(RP() + '/in'); if (E === epoch && S) { IN = d || {}; chew(); } } catch (e) { } }, DEMO ? 500 : 1500);
const KC = {}; const vkey = id => KC[id] = KC[id] || shared(S.ek, S.V[id]);
let chewing = false, again = false;
async function chew() {
  if (chewing) { again = true; return; } chewing = true;
  do {
    again = false; const E = epoch; if (!S || S.st === 'end') break; let ch = false; const ok = () => S && E === epoch;
    if (IN.own && IN.own !== DEV) { frozen = true; break; }
    for (const [id, q] of Object.entries(IN.q || {})) if (!S.V[id] && !S.bad[id]) try { const d = await dec(await shared(S.ek, q), 'q', q.d); if (!ok()) break; if (S.V[id]) continue; S.V[id] = { no: String(d.no).replace(/\D/g, '').slice(0, 6), nm: String(d.nm).slice(0, 10), x: q.x, y: q.y, ok: 0 }; ch = true; } catch (e) { if (ok()) S.bad[id] = 1; }
    for (const [id, w] of Object.entries(IN.w || {})) { const c = S.V[id] && S.cand.find(c => c.id === id); if (c && S.V[id].w !== w) try { S.V[id].w = w; c.s = String((await dec(await vkey(id), 'w', w)).s).slice(0, 40); ch = true; } catch (e) { } }
    if (S.st === 'vote' && ok()) {
      const r = rk();
      for (const [id, t] of Object.entries(IN.t?.[r] || {})) { const v = S.V[id]; if (!v || v.ok !== 1 || S.iss[id]) continue; try { const b = (await dec(await vkey(id), 't' + r, t)).b, n = B.from(S.rk.n), m = B.un(b); if (!(m > 0n && m < n)) throw 0; if (!ok() || S.st !== 'vote' || rk() !== r) break; S.iss[id] = 1; const g = await enc(await vkey(id), 'g' + r, { s: B.str(rsaSign(S.rk, m)) }); push(RP() + `/out/${id}/g${r}`, 'PUT', g).catch(() => { if (ok()) delete S.iss[id]; }); ch = true; } catch (e) { } }
      ch = await takeBallots(r) || ch;
      for (const [id, x] of Object.entries(IN.v?.[r] || {})) if (S.V[id] && !S.vt[id]) try { await dec(await vkey(id), 'v' + r, x); S.vt[id] = 1; ch = true; } catch (e) { }
    }
    if (ch && ok()) { up(); autoOk(); }
  } while (again); chewing = false; if (frozen) draw();
}
async function takeBallots(r) { let ch = false; for (const [tok, b] of Object.entries(IN.b?.[r] || {})) if (!S.bal[tok] && !S.bb[tok] && b && b.d) { const g = await stampOk(S.code, r, tok, b.s, S.rk.n); if (!S || rk() !== r) return ch; if (g) { S.bal[tok] = { x: b.x, y: b.y, d: b.d }; ch = true; } else S.bb[tok] = 1; } return ch; }

/* ── 승인 ── */
const idOf = v => S.who === 'adult' ? v.nm : v.no;
const same = v => Object.entries(S.V).find(([, w]) => w !== v && w.ok === 1 && idOf(w) === idOf(v));
const parseRoster = (t, who) => String(t || '').split('\n').map(l => { const no = who === 'adult' ? '' : (l.match(/\d+/) || [''])[0], nm = l.replace(/[\d\s.,)-]/g, '').slice(0, 10); return nm ? `${no}|${nm}` : ''; }).filter(Boolean);
/* 명단과 똑같고 처음 들어온 사람만 자동으로 승인. 겹치면 선생님이 직접 봅니다 */
function autoOk() { if (!S?.roster?.length) return; const seen = new Set(), go = []; for (const [id, v] of Object.entries(S.V)) if (v.ok === 0 && !same(v) && !seen.has(idOf(v)) && S.roster.includes(`${v.no}|${v.nm}`)) { seen.add(idOf(v)); go.push(id); } if (go.length) approve(go); }
async function approve(ids) {
  for (const id of ids) { const v = S.V[id]; if (!v || v.ok === 1) continue; const o = same(v);
    if (o) { o[1].ok = -1; api(RP() + `/out/${o[0]}/ok`, 'PUT', 'n').catch(() => { }); S.cand.forEach(c => { if (c.id === o[0]) c.id = id; }); if (S.vt[o[0]]) { S.vt[id] = 1; S.iss[id] = 1; } }
    v.ok = 1; push(RP() + `/out/${id}`, 'PUT', S.cand.some(c => c.id === id) ? { ok: 'y', c: 1 } : { ok: 'y' }).catch(() => toast('승인을 보내지 못했습니다. 인터넷 연결을 확인해 주세요')); }
  up();
}
function refuse(id) { S.V[id].ok = -1; push(RP() + `/out/${id}`, 'PUT', { ok: 'n' }).catch(() => { }); up(); }

/* ── 투표 한 번 ── */
const restSeats = () => { const a = [...S.plan]; S.win.forEach(w => { const i = a.indexOf(w[0]); if (i >= 0) a.splice(i, 1); }); return a; };
const nowSeats = () => { const r = restSeats(); return S.o.way === 'both' || S.kind === 'item' ? r : r.filter(x => x === r[0]); };
const seatName = s => [...new Set(s)].join('·');
function begin(c, seats, k) {
  const yn = !k && c.length === 1; if (yn) seats = seats.slice(0, 1);
  S.rn++; S.R = { t: S.kind === 'item' ? S.en + (yn ? ' 찬반 투표' : k === 'run' ? ' 결선' : k === 'tie' ? ' 재투표' : '') : rTitle(seats, k, yn), c: c.map(x => ({ n: x.n, s: x.s || '' })), seats, yn, maj: !k && !yn && seats.length === 1 && seats[0] === S.plan[0] && !!S.o.maj, k: k || '' };
  S.bal = {}; S.bb = {}; S.iss = {}; S.vt = {}; S.V0 = 0; S.sh = null; S.cs = null; S.st = 'vote'; auto = 0; up(); chew(); scrollTo(0, 0);
}
async function closeVote() {
  const v = voters().length, n = Object.keys(S.bal).length; if (!n) return toast('아직 들어온 표가 없습니다');
  if (n < v && !await ask('지금 마감할까요?', `${v}명 가운데 ${v - n}명이 아직 투표하지 않았습니다. 마감하면 더 넣을 수 없습니다.`, '마감하고 개표')) return;
  if (S.st !== 'vote') return; const r = rk(); S.V0 = v; S.st = 'count'; S.sh = { wait: 1, i: 0, N: Object.keys(S.bal).length, t: [], m: S.o.mode, l: null }; up();
  /* 마감 순간에 넣은 표까지 마저 받습니다 */
  await wait(DEMO ? 700 : 2500); await gather(r);
}
async function gather(r) {
  let got = false; for (let i = 0; i < 6 && !got; i++) try { const b = await api(RP() + '/in/b/' + r); IN.b = { ...IN.b, [r]: b || {} }; got = true; } catch (e) { toast('마지막 표를 확인하고 있습니다'); await wait(1500); }
  if (!S || rk() !== r || S.cs) return; await takeBallots(r); const n = optsOf(S.R).length, cs = [];
  for (const b of Object.values(S.bal)) cs.push(await openBallot(S.ek, r, b, n));
  S.cs = shuffle(cs); S.stop = stopAt(S.R, S.cs, S.o.mode); S.bal = Object.fromEntries(Object.keys(S.bal).map(k => [k, 1]));
  S.sh = { i: 0, N: cs.length, t: Array(n).fill(0), ab: 0, l: null, m: S.o.mode }; if (S.o.mode === 'win' || S.stop <= 1) S.sh.hold = 1; up();
}
/* 표가 많으면(전교 선거 등) 앞부분은 여러 장씩 열고, 마지막 열 장은 한 장씩 엽니다 */
const stepOf = h => h.N > 50 ? Math.max(1, Math.min(Math.ceil(h.N / 40), S.stop - 10 - h.i)) : 1;
function openOne() {
  const h = S.sh; if (!S.cs || h.r) return;
  if (S.o.mode === 'win') { auto = 0; h.i = S.stop; h.t = h.t.map(() => 0); return finish(); }
  let c; for (let k = stepOf(h); k > 0; k--) { c = S.cs[h.i]; h.i++; if (c < 0) h.ab++; else h.t[c]++; } h.l = stepOf({ ...h, i: h.i - 1 }) > 1 ? null : c; h.hold = 0;
  if (h.i >= S.stop) { auto = 0; return finish(); } if (h.i === S.stop - 1) { h.hold = 1; auto = 0; } up();
}
function finish() {
  const R = S.R, n = S.cs.length, a = tally(optsOf(R).length, S.cs), x = resolve(R, a, n), h = S.sh, nm = i => R.c[i].n, el = x.el.map(([s, i]) => [s, nm(i)]);
  S.q = x.nx.map(q => ({ c: q.c.map(i => R.c[i]), seats: q.seats, k: q.k })); S.win.push(...el);
  const q = S.q[0], msg = x.no ? '찬성이 절반을 넘지 못했습니다' : q ? `${andJoin(q.c.map(c => c.n))} ${q.k === 'run' ? '결선' : [...new Set(q.seats)].join('·') + ' 자리 동점'}` : '';
  h.hold = 0; h.r = { w: el, h: x.no ? '당선자 없음' : q ? (q.k === 'run' ? '결선 투표!' : '동점!') : '표가 없습니다', s: [msg, S.o.mode === 'stop' && h.i < n ? `남은 ${n - h.i}장은 열지 않습니다` : ''].filter(Boolean).join('. ') };
  S.log.push({ t: R.t, c: optsOf(R).map((o, i) => [o, a[i]]), ab: S.cs.filter(c => c < 0).length, n, V: Math.max(S.V0, n), r: [el.map(w => `${w[0]} ${w[1]}`).join(', '), x.no ? '찬성 부족' : S.q.map(q => q.k === 'run' ? '과반 없음, 결선' : '동점').join(', ')].filter(Boolean).join(' / ') }); up();
}
function goNext() { if (S.q.length) { const q = S.q.shift(); return begin(q.c, q.seats, q.k); } if (restSeats().length) return toSetup(); endAll(); }
function toSetup() { const w = S.win.map(x => x[1]); S.cand = S.cand.filter(c => !w.includes(c.n)); S.st = 'lobby'; S.R = null; S.sh = null; S.bal = {}; S.q = []; up(); scrollTo(0, 0); }
async function byHand() {
  const q = S.q[0], left = [...q.c], got = [];
  for (const s of q.seats) { if (!left.length) break; const v = await box(`<h2>${esc(s)}은 누구인가요?</h2><p>학급이 미리 정한 방법으로 정한 뒤 눌러 주세요. 기록에 그렇게 남습니다.</p><div class="col">${left.map((c, i) => `<button class="btn" value="${i + 1}">${esc(c.n)}</button>`).join('')}</div><div class="row end"><button class="btn" value="">그만두기</button></div>`); if (!v) return; got.push([s, left.splice(v - 1, 1)[0].n]); }
  if (S.q[0] !== q) return; S.q.shift(); S.win.push(...got); S.log[S.log.length - 1].r += ` / 학급이 정한 방법: ${got.map(w => w.join(' ')).join(', ')}`; S.sh.r = { w: got, h: '', s: '학급이 정한 방법으로 정했습니다' }; up();
}
async function endAll() {
  S.win.sort((a, b) => S.plan.indexOf(a[0]) - S.plan.indexOf(b[0])); S.st = 'end'; const H = { who: S.who, ti: S.ti, en: S.en, kind: S.kind, sch: S.sch, tn: S.tn, at: S.at, way: S.o.way, log: S.log, win: S.win, code: S.code };
  LS.set('hist', [H, ...LS.get('hist', []).filter(h => h.code !== S.code)].slice(0, 40)); es?.close(); clearTimeout(dirtyT);
  /* 끝나면 신청 명단과 투표함을 서버에서 지우고, 당선자 화면만 남깁니다 */
  S.V = {}; S.cand = []; S.cs = null; S.bal = {}; S.ek = { x: S.ek.x, y: S.ek.y }; S.rk = { n: S.rk.n }; LS.set('t', S); draw(); scrollTo(0, 0); await pub();
  for (const k of ['in', 'out', 'k']) push(RP() + '/' + k, 'DELETE').catch(() => { });
}
const wipe = c => push(ROOM(c), 'DELETE', undefined, 2).then(() => LS.set('rooms', LS.get('rooms', []).filter(r => r[0] !== c))).catch(() => { });
function leave() { epoch++; es?.close(); clearTimeout(dirtyT); S = null; IN = {}; lastP = ''; frozen = false; auto = 0; for (const k in KC) delete KC[k]; LS.del('t'); }

/* ── 화면 ── */
let down = false, want = false; addEventListener('pointerdown', () => down = true, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { down = false; if (want) { want = false; draw(); } }, 60), true);
const top_ = b => `<header class="ft">${LOGO}<span class="row">${b || ''}<button class="btn gh" data-a="snd">${SND.on ? '소리 끄기' : '소리 켜기'}</button></span></header>`;
function draw() {
  if (down) { want = true; return; } const app = $('#app'); if (!S) return;
  if (frozen) { app.innerHTML = `<main class="full">${top_()}<div class="board"><p class="big">다른 기기에서 이어 하고 있습니다</p><div class="act"><button class="b1" data-a="take">여기서 다시 이어 하기</button></div></div></main>`; return; }
  const p = fix(P()); p.code = S.code; let b = '', side = '';
  if (S.st === 'lobby') { const s = nowSeats(), n = S.cand.length; b = `<button class="b1" data-a="start" ${n ? '' : 'disabled'}>${S.kind === 'item' ? '' : esc(seatName(s)) + ' '}투표 시작</button>`; side = lobbySide(s); }
  else if (S.st === 'vote') { const all = p.V && p.i >= p.V; b = `<button class="b1" data-a="close">${all ? '투표 마감하고 개표' : '마감하고 개표'}</button><button class="b2" data-a="void">이 투표 취소</button>`; side = voteSide(); }
  else if (S.st === 'count') {
    const h = S.sh; if (h.r) { const q = S.q[0], r = restSeats(); b = `<button class="b1" data-a="next">${q ? (q.k === 'run' ? '결선 투표 시작' : '재투표 시작') : r.length ? (S.kind === 'item' ? '다시 투표 준비' : `${esc(r[0])} 선거로`) : '투표 마치기'}</button>${q && q.k === 'tie' ? '<button class="b2" data-a="hand">학급이 정한 방법으로 정하기</button>' : ''}${!q && r.length ? '<button class="b2" data-a="fin">여기서 마치기</button>' : ''}`; }
    else if (h.wait) b = '<button class="b1" disabled>투표함을 여는 중</button>';
    else if (h.hold) b = `<button class="b1 hot" data-a="open">${S.o.mode === 'win' ? '당선자 발표' : '캐스팅 보트 열기'}</button>`;
    else b = `<button class="b1" data-a="open">${stepOf(h) > 1 ? stepOf(h) + '장' : '한 장'} 열기</button><button class="b2" data-a="auto">${auto ? '멈춤' : '저절로 이어 열기'}</button>`;
    side = `<h2>개표</h2><p>${h.r ? '전체 득표는 마친 뒤 결과 기록에 나옵니다.' : '한 장씩 직접 열거나, 저절로 이어 열 수 있습니다. 결정적인 한 표 앞에서는 저절로 멈춥니다.'}</p><p class="mu">학생 태블릿과 큰 화면에도 똑같이 보입니다.</p>`;
  } else { const H = LS.get('hist', []).find(h => h.code === S.code); b = '<button class="b1" data-a="new">새 선거 만들기</button>'; side = H ? histBtns(H, 0) + recordHTML(H).replace('a4', 'a4 mini') : ''; }
  let bd = $('#bd'); if (!bd || !$('.tea')) { app.innerHTML = `<main class="full tea">${top_(`<button class="btn gh" data-a="big">큰 화면</button><button class="btn gh" data-a="dev">다른 기기</button><button class="btn gh" data-a="quit">선거 지우기</button>`)}<div class="two"><div class="board"><div id="bd"></div><div class="act" id="act"></div></div><aside class="side" id="side"></aside></div>${DEMO ? `<section class="try"><h2>연습용 학생 태블릿</h2><p>선생님이 직접 학생이 되어 보세요. 가상 학생들은 저절로 신청하고 투표합니다.</p><iframe title="연습용 학생 태블릿" src="${esc(stuUrl(S.code))}"></iframe></section>` : ''}${FOOT}</main>`; bd = $('#bd'); draw.b = draw.c = draw.s = ''; }
  $('.tea').classList.toggle('fin', S.st === 'end'); const h = boardHTML(p, 'tea'); if (draw.b !== h) { draw.b = h; bd.innerHTML = h; sound(p); } if (draw.c !== b) { draw.c = b; $('#act').innerHTML = b; } if (draw.s !== side) { draw.s = side; const y = $('.scr')?.scrollTop; $('#side').innerHTML = side; if (y && $('.scr')) $('.scr').scrollTop = y; }
}
function waiting() { const w = Object.entries(S.V).filter(([, v]) => v.ok === 0).sort(byNo); return w.length ? `<h2>입장 신청 ${w.length}명</h2><button class="btn pri wide" data-a="all">모두 승인</button><ul class="ls">${w.map(([id, v]) => `<li><span><b>${esc(v.no)}</b> ${esc(v.nm)}${same(v) ? `<small>이미 들어온 ${S.who === 'adult' ? '이름' : '학번'}입니다. 승인하면 이 태블릿으로 바뀝니다.</small>` : ''}</span><button class="btn s pri" data-ok="${id}">승인</button><button class="btn s" data-no="${id}">거절</button></li>`).join('')}</ul>` : ''; }
function lobbySide(s) {
  if (S.kind === 'item') return `<div class="scr">${waiting()}<h2>${S.cand.length === 1 ? '찬반을 물을 안건' : `보기 ${S.cand.length}개`} <small>${S.plan.length}개 결정</small></h2><ol class="ls">${S.cand.map((c, i) => `<li><span><b>${i + 1}</b> ${esc(c.n)}</span><button class="btn s" data-del="${i}">빼기</button></li>`).join('')}</ol><div class="row"><button class="btn s" data-a="add">보기 더 넣기</button></div><h2>투표권을 받은 학생 ${voters().length}명</h2><div class="chips st">${voters().sort(byNo).map(([, x]) => `<span>${esc(x.no)} ${esc(x.nm)}</span>`).join('') || '<p>아직 없습니다.</p>'}</div><h2>학생에게 링크 보내기</h2><p class="lk">${esc(stuUrl(S.code))}</p><button class="btn" data-a="link">링크 복사</button></div>`;
  const v = voters().sort(byNo), on = id => S.cand.some(c => c.id === id), won = new Set(S.win.map(w => w[1]));
  return `<div class="scr">${waiting()}<h2>후보 ${S.cand.length}명 <small>${esc(seatName(s))} 선거</small></h2>${S.cand.length ? `<ol class="ls">${S.cand.map((c, i) => `<li><span><b>${i + 1}</b> ${esc(c.n)}<small>${esc(c.s || '공약 없음')}</small></span><button class="btn s" data-say="${i}">공약</button><button class="btn s" data-del="${i}">빼기</button></li>`).join('')}</ol>` : '<p>아래 명단에서 후보 학생을 누르세요. 그 학생 태블릿에 공약 쓰는 칸이 열립니다.</p>'}<div class="row"><button class="btn s" data-a="add">후보 직접 쓰기</button>${S.cand.length > 1 ? '<button class="btn s" data-a="mix">기호 섞기</button>' : ''}</div>${S.cand.length === 1 ? '<p class="mu">후보가 한 명이면 찬반 투표로 바뀝니다.</p>' : ''}
<h2>투표권을 받은 학생 ${v.length}명</h2><div class="chips">${v.map(([id, x]) => `<button data-c="${id}" aria-pressed="${on(id)}" ${won.has(x.nm) ? 'disabled' : ''}>${esc(x.no)} ${esc(x.nm)}</button>`).join('') || '<p>아직 없습니다.</p>'}</div>
<h2>학생에게 링크 보내기</h2><p class="lk">${esc(stuUrl(S.code))}</p><button class="btn" data-a="link">링크 복사</button></div>`;
}
function voteSide() { const l = voters().filter(([id]) => !S.vt[id]).sort(byNo); return `<div class="scr">${waiting()}<h2>아직 투표하지 않은 학생 ${l.length}명</h2>${l.length ? `<div class="chips st">${l.map(([, v]) => `<span>${esc(v.no)} ${esc(v.nm)}</span>`).join('')}</div>` : '<p>모두 투표했습니다.</p>'}<p class="mu">누가 투표했는지만 보이고, 누구를 골랐는지는 선생님 화면에도 나오지 않습니다.</p></div>`; }
const histBtns = (H, i) => `<div class="row hb"><button class="btn pri" data-h="r.pdf.${i}">결과 기록 PDF</button><button class="btn" data-h="r.prt.${i}">결과 기록 인쇄</button>${H.win.length && H.kind !== 'item' ? `<button class="btn pri" data-h="a.ed.${i}">당선증 만들기</button>` : ''}<button class="btn" data-h="t.txt.${i}">결과 복사</button></div>`;

const KINDS = { class: '학급 임원', person: '다른 선거', item: '안건 투표' };
const PRESETS = [
  ['전교 학생회', { en: '전교 학생회', seats: [['회장', 1], ['부회장', 2]], way: 'sep', who: 'stu' }],
  ['회장단(러닝메이트)', { en: '학생회장단', seats: [['회장단', 1]], way: 'sep', who: 'stu' }],
  ['동아리 임원', { en: '동아리 임원', seats: [['회장', 1], ['부회장', 1]], way: 'sep', who: 'stu' }],
  ['상조회', { en: '상조회 임원', seats: [['회장', 1], ['총무', 1]], way: 'sep', who: 'adult' }],
  ['학부모회', { en: '학부모회 임원', seats: [['회장', 1], ['부회장', 1], ['감사', 2]], way: 'sep', who: 'adult' }]];
function home() {
  const o = { g: '', c: '', sch: '', tn: '', way: 'sep', vice: 1, maj: 1, mode: 'stop', kind: 'class', grp: '', en: '', seats: [['회장', 1], ['부회장', 1]], q: '', items: '', pick: 1, who: 'stu', roster: '', ...LS.get('set', {}) }, H = LS.get('hist', []);
  const opt = (n, v, t, d) => `<label class="op"><input type="radio" name="${n}" value="${v}" ${String(o[n]) === String(v) ? 'checked' : ''}><span><b>${t}</b>${d || ''}</span></label>`;
  const seat = i => `<div class="seat"><input name="sn" maxlength="10" value="${esc(o.seats[i]?.[0] || '')}" placeholder="${['자리 이름 (예: 회장)', '자리 이름 (예: 부회장)', '자리 이름 (선택)', '자리 이름 (선택)'][i]}" aria-label="자리 이름 ${i + 1}"><select name="sc" aria-label="뽑는 인원 ${i + 1}">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${+o.seats[i]?.[1] === n ? 'selected' : ''}>${n}명</option>`).join('')}</select></div>`;
  $('#app').innerHTML = `<main class="full hm">${top_(DEMO ? '<a class="btn gh" href="./">연습 끝내기</a>' : '<a class="btn gh" href="?demo=1">혼자 연습하기</a>')}<div class="hero"><div><h1>우리의 대표,<br>우리 손으로</h1><p>${DEMO ? '연습판입니다. 가상 학생 17명이 들어와 투표합니다. 서버에는 아무것도 올라가지 않습니다.' : '학생이 태블릿으로 들어오면 승인하고, 투표를 시작하고, 한 표씩 엽니다.'}</p><form id="cf" class="row"><input id="cd" inputmode="numeric" maxlength="7" placeholder="입장 번호 6자리" aria-label="입장 번호 6자리"><button class="b2">학생 입장</button></form></div>${kkum('투표 시작해 볼까요?', 'bob')}</div>
<form id="nf" class="card"><h2>투표방 만들기</h2><div class="tabs" role="group" aria-label="투표 설정">${Object.entries(KINDS).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${o.kind === k}">${v}</button>`).join('')}</div>
<div data-t="class"><div class="g4"><label class="f">학년<input id="g" inputmode="numeric" maxlength="1" value="${esc(o.g)}"></label><label class="f">반<input id="c" maxlength="6" value="${esc(o.c)}"></label></div></div>
<div data-t="person item"><label class="f">누가 투표하나요? (학급·모임 이름)<input id="grp" maxlength="16" value="${esc(o.grp)}" placeholder="예: 3학년 2반, 도서부, 학생회"></label></div>
<div data-t="person"><p class="lg">눌러서 바로 채우기</p><div class="row pre">${PRESETS.map((p, i) => `<button type="button" class="btn s" data-p="${i}">${p[0]}</button>`).join('')}</div><label class="f">선거 이름<input id="en" maxlength="16" value="${esc(o.en)}" placeholder="예: 도서부 임원, 환경 지킴이"></label><fieldset><legend>뽑을 자리</legend>${[0, 1, 2, 3].map(seat).join('')}</fieldset></div>
<div data-t="item"><label class="f">안건<input id="q" maxlength="30" value="${esc(o.q)}" placeholder="예: 체육대회 반 티 색 정하기"></label><label class="f">보기 (한 줄에 하나. 한 줄만 쓰면 찬성·반대 투표)<textarea id="items" rows="4" maxlength="400" placeholder="하늘색&#10;연두색&#10;남색">${esc(o.items)}</textarea></label><fieldset><legend>몇 개를 정하나요?</legend><div class="ops">${opt('pick', 1, '1개')}${opt('pick', 2, '2개')}${opt('pick', 3, '3개')}</div></fieldset></div>
<fieldset data-t="person item"><legend>투표하는 사람</legend><div class="ops">${opt('who', 'stu', '학생', '학번과 이름을 쓰고 들어옵니다.')}${opt('who', 'adult', '선생님·학부모 등 어른', '이름만 쓰고 들어옵니다.')}</div></fieldset>
<details class="ro"><summary><b>명단으로 자동 승인</b> (선택, 인원이 많을 때)</summary><label class="f">한 줄에 한 명씩 「학번 이름」 (어른은 이름만). 명단과 똑같이 쓴 사람은 자동으로 승인됩니다.<textarea id="roster" rows="4" placeholder="10101 김하린&#10;10102 이도윤">${esc(o.roster)}</textarea></label></details>
<div class="g2"><label class="f">학교 이름<input id="sch" maxlength="20" value="${esc(o.sch)}"></label><label class="f">담당 선생님 이름<input id="tn" maxlength="10" value="${esc(o.tn)}"></label></div>
<fieldset data-t="class person"><legend>어떻게 뽑을까요?</legend><div class="ops">${opt('way', 'sep', '자리마다 따로 투표', '첫 자리를 먼저 뽑고, 이어서 다음 자리를 다시 투표합니다.')}${opt('way', 'both', '한 번 투표로 함께', '득표 순서대로 첫 자리, 다음 자리를 정합니다.')}</div></fieldset>
<fieldset data-t="class"><legend>부반장은 몇 명인가요?</legend><div class="ops">${opt('vice', 1, '1명')}${opt('vice', 2, '2명')}${opt('vice', 0, '뽑지 않음')}</div></fieldset>
<fieldset id="mj"><legend>당선 기준 (한 자리를 뽑을 때)</legend><div class="ops">${opt('maj', 1, '과반, 없으면 결선', '절반을 넘지 못하면 1, 2위가 다시 겨룹니다.')}${opt('maj', 0, '가장 많이 받은 쪽', '결선 없이 바로 정합니다.')}</div></fieldset>
<fieldset><legend>개표 방식</legend><div class="ops">${opt('mode', 'stop', '결과 확정되면 멈춤', '승부를 가르는 한 표 앞에서 멈춥니다. 남은 표는 열지 않습니다.')}${opt('mode', 'all', '끝까지 한 장씩', '모든 표를 엽니다.')}${opt('mode', 'win', '결과만 발표', '득표수를 화면에 보이지 않습니다.')}</div></fieldset><button class="go">투표방 열기</button></form>
${H.length ? `<section class="card"><h2>지난 투표</h2>${H.map((h, i) => `<details><summary><b>${esc(h.ti)} ${esc(headOf(h))}</b> ${kdate(h.at)} ${h.win.map(w => esc(h.kind === 'item' ? w[1] : w.join(' '))).join(', ')}</summary>${histBtns(h, i)}<button class="btn s del" data-hd="${i}">이 기록 지우기</button></details>`).join('')}<p class="mu">기록은 이 기기에만 남습니다. PDF로 저장해 두면 안전합니다.</p></section>` : ''}${FOOT}</main>`;
  let kind = o.kind;
  const sync = () => { const f = new FormData($('#nf')); $$('#nf [data-t]').forEach(e => e.hidden = !e.dataset.t.includes(kind)); $$('#nf [data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === kind)); $('#mj').hidden = kind !== 'item' && f.get('way') === 'both'; const z = $('[name=vice][value="0"]'); z.disabled = kind === 'class' && f.get('way') === 'both'; if (z.disabled && z.checked) $('[name=vice][value="1"]').checked = true; };
  sync(); $('#nf').onchange = sync; $$('#nf [data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; sync(); });
  $$('#nf [data-p]').forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.p][1]; $('#en').value = p.en; $$('[name=sn]').forEach((e, i) => e.value = p.seats[i]?.[0] || ''); $$('[name=sc]').forEach((e, i) => e.value = p.seats[i]?.[1] || 1); $(`[name=way][value=${p.way}]`).checked = true; $(`[name=who][value=${p.who}]`).checked = true; sync(); toast(`${PRESETS[+b.dataset.p][0]} 설정을 넣었습니다. 모임 이름만 쓰면 됩니다`); });
  $('#cf').onsubmit = e => { e.preventDefault(); const c = $('#cd').value.replace(/\D/g, ''); if (c.length !== 6) return toast('입장 번호 6자리를 써 주세요'); location.hash = 'j=' + c; };
  $('#nf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), v = i => $('#' + i).value.trim(), sc = f.getAll('sc');
    const n = { kind, g: v('g'), c: v('c').replace(/반$/, ''), grp: v('grp'), en: v('en').replace(/\s*선거$/, ''), q: v('q'), items: v('items'), pick: +f.get('pick'), seats: f.getAll('sn').map((s, i) => [s.trim(), +sc[i]]).filter(x => x[0]), sch: v('sch'), tn: v('tn'), who: kind === 'class' ? 'stu' : f.get('who'), roster: v('roster'), way: f.get('way'), vice: +f.get('vice'), maj: +f.get('maj'), mode: f.get('mode') };
    const list = [...new Set(n.items.split('\n').map(x => x.trim().slice(0, 24)).filter(Boolean))];
    if (kind === 'class' && (!n.g || !n.c)) return toast('학년과 반을 써 주세요');
    if (kind !== 'class' && !n.grp) return toast('학급이나 모임 이름을 써 주세요');
    if (kind === 'person' && (!n.en || !n.seats.length)) return toast('선거 이름과 뽑을 자리를 써 주세요');
    if (kind === 'item' && (!n.q || !list.length)) return toast('안건과 보기를 써 주세요');
    if (kind === 'item' && list.length > 1 && list.length <= n.pick) return toast(`보기를 ${n.pick + 1}개 이상 써 주세요`);
    const plan = kind === 'class' ? ['반장', ...Array(n.vice).fill('부반장')] : kind === 'person' ? n.seats.flatMap(([s, k]) => Array(k).fill(s)) : Array(list.length === 1 ? 1 : n.pick).fill('결정');
    const b = $('.go', e.target); b.disabled = true; b.textContent = '투표방을 여는 중입니다'; LS.set('set', n);
    try { await create({ ...n, plan, ti: kind === 'class' ? `${n.g}학년 ${n.c}반` : n.grp, en: kind === 'class' ? '학급 임원' : kind === 'person' ? n.en : n.q, cand: kind === 'item' ? list.map(x => ({ n: x, s: '' })) : [] }); } catch (x) { S = null; toast(x.message); b.disabled = false; b.textContent = '투표방 열기'; }
  };
}
async function create(o) {
  if (DEMO) LS.del('db'); for (const [c] of LS.get('rooms', [])) wipe(c);
  let code; for (; ;) { code = String(100000 + dice(900000)); if (!await api(ROOM(code) + '/p/st')) break; }
  leave(); const s = { code, sec: rid(24), ek: await pair(), rk: await rsaNew(), ti: o.ti, en: o.en, kind: o.kind, who: o.who, roster: parseRoster(o.roster, o.who), sch: o.sch, tn: o.tn, at: Date.now(), o: { way: o.way, maj: o.maj, mode: o.mode }, plan: o.plan, st: 'lobby', V: {}, bad: {}, cand: o.cand, R: null, rn: 0, bal: {}, bb: {}, iss: {}, vt: {}, V0: 0, q: [], log: [], win: [], sh: null, cs: null };
  await push(ROOM(code) + '/in/own', 'PUT', DEV, 2); S = s; LS.set('rooms', [...LS.get('rooms', []), [code, s.at]]); $('#app').innerHTML = ''; up(); listen(); stay(); scrollTo(0, 0); if (DEMO) bots(code);
}
async function takeOver(code, sec) {
  const k = await api(ROOM(code) + '/k'); if (!k) throw new Error('이어 할 선거가 없습니다. 이미 마쳤거나 지운 선거입니다.'); const s = await dec(await secKey(sec), 'k', k); leave(); await push(ROOM(code) + '/in/own', 'PUT', DEV, 2); S = s; LS.set('rooms', [...LS.get('rooms', []).filter(r => r[0] !== code), [code, s.at]]); resume();
}
function resume() { S.kind = S.kind || 'class'; S.en = S.en || '학급 임원'; LS.set('t', S); $('#app').innerHTML = ''; draw(); if (S.st !== 'end') { listen(); pub(); if (S.st === 'count' && S.sh.wait) gather(rk()); } stay(); if (DEMO && S.st !== 'end') bots(S.code); }

/* ── 연습판의 가상 학생 ── */
async function bots(code) {
  const E = epoch, nm = ['이도윤', '박서연', '최하람', '정유나', '김민재', '한지우', '오시우', '윤채원', '강태오', '조은서', '임주원', '서다은', '신현우', '권나윤', '황지호', '안소율', '송예준'], sy = ['쉬는 시간 끝나기 5분 전에 알리겠습니다', '급식 줄 순서를 매주 바꾸겠습니다', '말하기 어려운 의견은 쪽지로 모으겠습니다', '준비물을 아침마다 칠판에 적겠습니다'];
  let L = LS.get('bots.' + code, null); const P0 = fix(await api(ROOM(code) + '/p') || {}), keep = () => LS.set('bots.' + code, all.map(v => v.me)); let all = [];
  while (!P0.k) { await wait(200); if (E !== epoch) return; Object.assign(P0, await api(ROOM(code) + '/p')); }
  if (L) all = L.map(m => new Voter(code, m, keep)); else for (let i = 0; i < nm.length; i++) { if (E !== epoch) return; all.push(await Voter.join(code, P0, P0.who === 'adult' ? '' : '102' + String(i + 9).padStart(2, '0'), nm[i])); all[i].keep = keep; await wait(250); } keep();
  for (; E === epoch;) { const p = await api(ROOM(code) + '/p'); if (!p || p.st === 'end') return; for (const v of all) { const o = await v.out(); if (!o || o.ok !== 'y') continue; if (o.c && !v.me.sd) { v.me.sd = 1; await v.say(sy[dice(sy.length)]); } if (p.st === 'vote' && !v.me.done[p.rn] && await v.ticket(p.rn, o) && Math.random() < .3) { const q = await api(ROOM(code) + '/p'); if (q.st === 'vote' && q.rn === p.rn) await v.vote(p.rn, dice(p.R.yn ? 2 : p.R.c.length)); } } await wait(700); }
}

/* ── 누름 ── */
const ACT = {
  snd() { SND.on = !SND.on; LS.set('snd', SND.on); if (!SND.on) SND.play(); $$('[data-a=snd]').forEach(b => b.textContent = SND.on ? '소리 끄기' : '소리 켜기'); },
  all() { const seen = new Set(), ids = []; Object.entries(S.V).filter(([, v]) => v.ok === 0).forEach(([id, v]) => { if (same(v) || seen.has(idOf(v))) return; seen.add(idOf(v)); ids.push(id); }); approve(ids); if (Object.values(S.V).some(v => v.ok === 0)) toast(S.who === 'adult' ? '이름이 겹치는 분은 한 명씩 확인해 주세요' : '학번이 겹치는 학생은 한 명씩 확인해 주세요'); },
  async start() { const item = S.kind === 'item', w = Object.values(S.V).filter(v => v.ok === 0).length, s = nowSeats(), n = S.cand.length; if (!voters().length) return toast('먼저 학생 입장을 승인해 주세요'); if (n > 1 && n <= s.length && new Set(s).size === 1) return toast(item ? `보기가 ${s.length + 1}개 이상이어야 합니다` : `후보가 ${s.length + 1}명 이상이거나 한 명이어야 합니다`); if (await ask(`${item ? S.en : seatName(s)} 투표를 시작할까요?`, `투표권을 받은 학생 ${voters().length}명의 태블릿에 투표용지가 나타납니다.${w ? ` 승인하지 않은 신청이 ${w}명 있습니다. 시작한 뒤에도 승인할 수 있습니다.` : ''}`, '투표 시작') && S.st === 'lobby') begin(S.cand, s, ''); },
  close: closeVote,
  async void() { if (await ask('이 투표를 취소할까요?', '지금까지 들어온 표는 세지 않고 버립니다. 후보를 고치고 다시 시작할 수 있습니다.', '취소하고 처음부터') && S.st === 'vote') { S.log.push({ t: S.R.t, c: optsOf(S.R).map(o => [o, 0]), ab: 0, n: 0, V: voters().length, r: '투표 취소' }); toSetup(); } },
  open: openOne, auto() { auto = auto ? 0 : 1; draw(); }, next: goNext, hand: byHand,
  async fin() { if (await ask('여기서 마칠까요?', '아직 뽑지 않은 자리는 비워 둡니다.', '선거 마치기')) endAll(); },
  mix() { shuffle(S.cand); up(); }, link() { copy(stuUrl(S.code), '학생 링크를 복사했습니다'); },
  async big() { await box(`<h2>교실 큰 화면</h2><p>TV에 연결한 컴퓨터에서 이 주소를 열면 칠판만 크게 나옵니다.</p><p class="lk">${esc(brdUrl(S.code))}</p><div class="row end"><a class="btn" target="_blank" href="${esc(brdUrl(S.code))}">여기서 새 창으로</a><button class="btn pri" value="1">주소 복사</button></div>`).then(v => v && copy(brdUrl(S.code))); },
  async dev() { if (S.st === 'end') return toast('마친 선거입니다'); const u = teaUrl(S.code, S.sec); await box(`<h2>다른 기기에서 이어 하기</h2><p>선생님 태블릿으로 찍으면 그 기기가 이어받습니다. 학생에게 보이지 않게 해 주세요.</p>${qrSvg(u).replace('학생 입장', '선생님용')}<div class="row end"><button class="btn" value="1">주소 복사</button><button class="btn pri" value="">닫기</button></div>`).then(v => v && copy(u)); },
  async quit() { if (!await ask('이 선거를 지울까요?', S.st === 'end' ? '서버에 남은 당선 화면을 지웁니다. 이 기기의 결과 기록은 남습니다.' : '들어온 학생과 표가 모두 사라집니다.', '지우기')) return; const c = S.code; leave(); wipe(c); home(); },
  new() { const c = S.code; leave(); wipe(c); home(); scrollTo(0, 0); },
  async take() { const c = S.code, s = S.sec; try { await takeOver(c, s); } catch (e) { toast(e.message); } }
};
ACT.add = async () => { let n = '', s = ''; const item = S.kind === 'item', v = await box(`<h2>${item ? '보기 넣기' : '후보 직접 쓰기'}</h2><label class="f">${item ? '보기' : '이름'}<input id="an" maxlength="24"></label><label class="f" ${item ? 'hidden' : ''}>공약 한 줄<input id="as" maxlength="40"></label><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">넣기</button></div>`, d => d.oninput = () => { n = $('#an').value.trim(); s = $('#as')?.value.trim() || ''; }); if (v && n) { if (S.cand.some(c => c.n === n) || S.win.some(w => w[1] === n)) return toast('이미 있는 이름입니다'); S.cand.push({ n, s }); up(); } };
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.closest('dialog')) return; const d = b.dataset;
  if (d.a) return ACT[d.a]?.(); if (d.ok) return approve([d.ok]); if (d.no) return refuse(d.no);
  if (d.h) { const [k, w, i] = d.h.split('.'), H = S ? LS.get('hist', []).find(h => h.code === S.code) : LS.get('hist', [])[i]; if (H) k === 't' ? textOut(H) : k === 'a' ? certEditor(H, x => LS.set('hist', LS.get('hist', []).map(h => h.code === x.code ? x : h))) : w === 'pdf' ? pdfOut(H, k) : printOut(H, k); return; }
  if (d.hd) { if (await ask('이 기록을 지울까요?', '지우면 되돌릴 수 없습니다.', '지우기')) { const H = LS.get('hist', []); H.splice(+d.hd, 1); LS.set('hist', H); home(); } return; }
  if (!S || S.st !== 'lobby') return;
  if (d.c && b.closest('.chips')) { const v = S.V[d.c], i = S.cand.findIndex(c => c.id === d.c); if (i >= 0) S.cand.splice(i, 1); else { const t = S.cand.some(c => c.n === v.nm); S.cand.push({ id: d.c, n: t ? `${v.nm}(${v.no})` : v.nm, s: '' }); } push(RP() + `/out/${d.c}/c`, 'PUT', i >= 0 ? null : 1).catch(() => { }); return up(); }
  if (d.del) { const [c] = S.cand.splice(+d.del, 1); if (c.id) push(RP() + `/out/${c.id}/c`, 'PUT', null).catch(() => { }); return up(); }
  if (d.say) { const c = S.cand[+d.say]; let s = c.s; if (await box(`<h2>${esc(c.n)} 공약</h2><label class="f">공약 한 줄<input id="as" maxlength="40" value="${esc(c.s)}"></label><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">고치기</button></div>`, x => x.oninput = () => s = $('#as').value.trim())) { c.s = s; up(); } }
});
setInterval(() => { if (auto && S && S.st === 'count' && !S.sh.hold && !S.sh.r) openOne(); }, 1100);

/* ── 시작점 ── */
addEventListener('hashchange', () => location.reload());
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && S.st !== 'end') { stay(); if (!live) listen(); } });
(async () => {
  const h = location.hash.slice(1), k = h.slice(0, 2), v = h.slice(2);
  if (k === 'j=' && /^\d{6}$/.test(v)) return student(v); if (k === 'b=' && /^\d{6}$/.test(v)) return bigBoard(v);
  if (k === 't=') { const [c, s] = v.split('.'); history.replaceState(null, '', HOME); try { return await takeOver(c, s); } catch (e) { home(); return toast(e.message.includes('이어') ? e.message : '선거를 열지 못했습니다. 주소를 다시 확인해 주세요'); } }
  S = LS.get('t', null); if (S) resume(); else home();
})();
