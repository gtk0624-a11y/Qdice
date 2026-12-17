/* gcal.js (v247·v254) — 업무파탈 일정을 선생님 구글 캘린더(「업무파탈」 캘린더)에 뒤에서 함께 저장하고, 바깥에서 넣은 일정은 역방향으로 불러 옵니다.
   화면은 그대로이고, 눈에 보이는 것은 설정의 「📅 구글 캘린더로 함께 저장」 칸과 맨 아래 버전 줄의 짧은 상태뿐입니다.
   방식: 선생님 구글 계정에 붙여 넣은 앱스 스크립트(아래 GC_SCRIPT, 웹 앱으로 배포)에 바뀐 일정만 보냅니다.
   - v247(업무파탈 → 구글): 일정마다 「💬 듀엣으로 알려줘」를 켜면 구글 일정 제목 앞에 [듀엣], 설명에 "듀엣 알림"이 붙습니다(Claude 듀엣이 이 표시로 골라 알려 줌).
   - v254(구글 → 업무파탈): 보내기가 끝나면 act 'pull' 로 그 캘린더의 일정을 읽어 옵니다(보내기와 같은 타이밍 — save 5초 뒤·3분마다·온라인 복귀·화면 복귀). 업무파탈이 보낸 것(스크립트 속성 'k:' 추적·설명 꼬리표)은 건너뛰고,
     바깥에서 넣은 일정(예: 도디가 구글 캘린더에 넣은 일정)만 S.items 에 넣습니다(기본 gcalId·ghash 기록으로 중복 없음·바뀐 내용만 갱신).
     들여 온 일정은 업무파탈 → 구글 방향으로 다시 올라가지 않습니다(gcalId 로 gcList() 에서 뺌). 이 기기에서 고친 것은 구글 내용이 바뀌기 전까지 유지되고, 지운 것은 다시 들여 오지 않습니다(S.gcalSeen·S.gcalDel).
   - 연결 정보(S.gcal = {url, token})는 수첩 자료라서 비밀번호 연동으로 폰·태블릿에도 따라가고, 어느 기기에서 고쳐도 올라갑니다.
     v253: 연동이 서버 내용을 기준으로 삼다가 연결 정보가 빠진 채 맞춰지는 일이 있어, 이 기기에도 마지막 연결 정보를 따로 남기고
     (localStorage tf.gcalBak) 연동으로 사라지면 되살립니다. 켠 시각(S.gcalAt)·끈 시각(S.gcalOffAt)으로 겨룹니다.
   - 기기마다 「마지막으로 보낸 상태」(localStorage tf.gcSnap)를 기억해 달라진 것만 보냅니다. 서버도 같은 내용이면 건너뜁니다. */
(function () {
  if (window.TF_DEMO) return;
  const K_SNAP = 'tf.gcSnap', BATCH = 30, BACK = 45, AHEAD = 400;
  const st = { busy: false, err: '', at: 0, n: 0, again: false, fails: 0 };
  const cfg = () => (S.gcal && S.gcal.url && S.gcal.token) ? S.gcal : null;
  /* v253: 연결 정보를 이 기기에도 따로 남기고(tf.gcalBak), 연동으로 빠졌으면 되살립니다(pwsync.js gcHeal 과 같은 규칙). */
  const K_GBAK = 'tf.gcalBak';
  const gcBakG = () => { try { const g = JSON.parse(localStorage.getItem(K_GBAK) || 'null'); return (g && g.url && g.token) ? g : null; } catch (e) { return null; } };
  const gcSave = g => { if (g && g.url && g.token) { try { localStorage.setItem(K_GBAK, JSON.stringify(g)); } catch (e) { } } };
  const gcHeal = () => {
    const off = +(S.gcalOffAt || 0), on = +(S.gcalAt || 0);
    if (cfg()) { gcSave(S.gcal); if (!on) S.gcalAt = Date.now(); return; }
    if (off > on) { if (S.gcal) delete S.gcal; return; }
    const b = gcBakG(); if (!b) return;
    S.gcal = b; if (!on) S.gcalAt = Date.now(); try { save(); } catch (e) { } /* 이 기기에 남은 연결 정보로 연동본도 다시 채웁니다 */
  };
  try { gcHeal(); } catch (e) { }
  /* v254: 구글 → 업무파탈 역방향 불러오기. gcList()의 같은 창(lo..hi)을 스크립트에 보내
     「업무파탈」 캘린더에 바깥에서 넣은 일정(도디가 넣은 것 등 — 'k:' 추적 중도 아니고 꼬리표도 없는 것)을 받아 옵니다.
     받은 일정은 S.items 에 id 'G'+해시 로 넣고(기기·시기가 달라도 같은 일정은 같은 id → 중복 없음·연동으로도 한 번만 들어감),
     gcalId 로 구글 일정을 기억해 다음 pull 에서 고친 내용을 갱신합니다. 삭제는 하지 않습니다(일정이 있어도 두고 갱신만).
     이미 업무파탈 → 구글 방향으로 나가고 있던 일정은 gcList() 가 gcalId 로 뺍니다(구글의 k: 속성과 겹쳐 다시 만들어지지 않게). */
  const pHash = o => hs(JSON.stringify([o.t, o.d, o.e || '', o.m || '', o.tag || '']));
  async function pull() {
    if (!cfg() || window.TF_DEMO) return null;
    const L = gcList(); if (!L) return null;
    const r = await call({ act: 'pull', lo: L.lo, hi: addD(today(), AHEAD) });
    const evs = r && r.evs ? r.evs : []; let added = 0, upd = 0, dirty = false;
    const seen = Object.assign({}, S.gcalSeen || {}); /* gid → 업무파탈 항목 id(마지막으로 들여 온 것) */
    S.items.forEach(i => { if (i.gcalId && !seen[i.gcalId]) seen[i.gcalId] = i.id; });
    const del = Object.assign({}, S.gcalDel || {}); /* 사용자가 지운 일정 — 다시 들여 오지 않음 */
    /* 지워진 것 먼저 무덤로(들여 오기 전에): 마지막에 들여 온 일정이 이제 없으면 사용자가 지운 것 */
    Object.keys(seen).forEach(g => { if (!S.items.some(x => x.id === seen[g])) { if (g) del[g] = 1; delete seen[g]; dirty = true; } });
    evs.forEach(o => {
      /* 이중 안전: 설명 끝 꼬리표가 붙은 것은 서버 목록에 섞여 와도 업무파탈이 보낸 것이니 건너뜁니다 */
      const lines = String(o.m || '').split('\n'); let lastL = '';
      for (let pi = lines.length - 1; pi >= 0; pi--) { const ln = lines[pi].trim(); if (ln) { lastL = ln; break; } }
      if (/—\s*업무파탈에서 보냄\s*$/.test(lastL)) return;
      const ph = pHash(o);
      const id = seen[o.gid], it = id ? S.items.find(x => x.id === id) : null;
      if (it) { /* 이미 있으면: 구글 쪽 내용이 바뀐 때만 갱신(이 기기에서 고친 것은 그대로 둡니다) */
        if (it.ghash !== ph) { it.title = o.t; it.date = o.d; if (o.e) it.end = o.e; else delete it.end; if (o.m) it.memo = o.m; else delete it.memo; it.tag = o.tag || '구글'; it.gcalId = o.gid; it.ghash = ph; upd++; dirty = true; }
        return;
      }
      if (del[o.gid]) return; /* 지운 일정은 되살리지 않습니다 */
      const nid = 'G' + hs(o.gid + '|' + o.d + '|' + o.t);
      const old = S.items.find(x => x.id === nid);
      const nv = { id: nid, title: o.t, date: o.d, cat: 'event', tag: o.tag || '구글', src: 'gcal', gcalId: o.gid, ghash: ph, done: false };
      if (o.e) nv.end = o.e; if (o.m) nv.memo = o.m;
      if (old) { Object.assign(old, nv); upd++; } else { S.items.push(nv); added++; }
      seen[o.gid] = nid; dirty = true;
    });
    if (dirty) { S.gcalSeen = seen; S.gcalDel = del; try { save(true); } catch (e) { } }
    return { added, upd, n: evs.length };
  }
  const snap = () => { try { return JSON.parse(localStorage.getItem(K_SNAP) || '{}'); } catch (e) { return {}; } };
  const setSnap = o => { try { localStorage.setItem(K_SNAP, JSON.stringify(o)); } catch (e) { } };
  const hs = s => { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const addD = (ds, n) => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };

  /* 캘린더 화면에 보이는 것(allEvents)과 똑같은 목록을 구글용 한 줄씩으로 만듭니다. 기록(📝)은 빼고, 오늘 기준 45일 전~400일 뒤만. */
  function gcList() {
    const lo = addD(today(), -BACK), hi = addD(today(), AHEAD), out = {}, seen = new Set();
    let ev = []; try { ev = allEvents(); } catch (e) { return null; }
    ev.forEach(e => {
      if (!e || e.note || !e.date) return;
      let k, t, d = e.date, en = '', desc = [], duet = false;
      if (e.id && !e.rep) {
        if (seen.has(e.id)) return; seen.add(e.id);
        const it = S.items.find(x => x.id === e.id); if (!it || !it.date) return;
        k = 'i' + it.id; d = it.date; en = it.end && it.end > it.date ? it.end : ''; duet = !!it.duet;
        t = (it.title || String(it.memo || '').split('\n')[0] || '제목 없음').slice(0, 200);
        if (it.done) t = '✓ ' + t;
        desc.push('구분: ' + e.kind); if (it.dl) desc.push('⏰ 기한(마감)'); if (it.memo) desc.push(String(it.memo).slice(0, 3000));
      } else if (e.rep && e.id) {
        k = 'r' + e.id + '_' + e.date; t = String(e.t || '').replace(/\s*🔁$/, ''); if (e.done) t = '✓ ' + t;
        const it = S.items.find(x => x.id === e.id); duet = !!(it && it.duet); desc.push('구분: ' + e.kind, '반복 일정');
      } else {
        k = 'a' + hs((e.kind || '') + '|' + e.date + '|' + (e.t || '')); t = String(e.t || '').slice(0, 200); if (e.done) t = '✓ ' + t;
        desc.push('구분: ' + (e.kind || '일정'), '(업무파탈의 ' + (e.kind || '일정') + ' 화면에서 자동으로 온 일정)');
      }
      if ((en || d) < lo || d > hi || out[k]) return;
      if (duet) { t = '[듀엣] ' + t; desc.unshift('듀엣 알림'); }
      desc.push('— 업무파탈에서 보냄');
      const o = { k, t, d, m: desc.join('\n') }; if (en) o.e = en;
      o.h = hs(JSON.stringify([o.t, o.d, o.e || '', o.m]));
      out[k] = o;
    });
    return { list: out, lo };
  }
  async function call(body) {
    const c = cfg(); if (!c) throw new Error('연결 안 됨');
    const r = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({ token: c.token }, body)), redirect: 'follow' });
    if (!r.ok) throw new Error('구글 응답 ' + r.status);
    let j; try { j = await r.json(); } catch (e) { throw new Error('스크립트 응답을 읽지 못했습니다(배포 설정의 액세스 권한이 「모든 사용자」인지 확인)'); }
    if (!j.ok) throw new Error(j.err === 'denied' ? '다른 연결 열쇠로 이미 쓰인 스크립트입니다' : (j.err || '알 수 없는 오류'));
    return j;
  }
  async function run(full) {
    if (!cfg() || st.busy) { if (st.busy) st.again = true; paint(); return; }
    if (!navigator.onLine) { st.err = '오프라인 · 연결되면 보냅니다'; paint(); return; }
    const L = gcList(); if (!L) return;
    st.busy = true; st.again = false;
    try {
      const sn = full ? {} : snap(), ops = [];
      Object.values(L.list).forEach(o => { const p = (sn[o.k] || '').split('|')[0]; if (p !== o.h) ops.push(full ? Object.assign({ chk: 1 }, o) : o); });
      Object.keys(sn).forEach(k => { if (L.list[k]) return; const dt = (sn[k] || '').split('|')[1] || ''; if (dt && dt < L.lo) { delete sn[k]; return; } ops.push({ k, del: 1 }); });
      const cur = full ? {} : sn; let fail = 0;
      for (let i = 0; i < ops.length; i += BATCH) {
        const part = ops.slice(i, i + BATCH), j = await call({ act: 'sync', ops: part }), ok = new Set(j.done || []);
        part.forEach(o => { if (!ok.has(o.k)) return; if (o.del) delete cur[o.k]; else cur[o.k] = o.h + '|' + (o.e || o.d); });
        fail += (j.fail || []).length + part.filter(o => !ok.has(o.k) && !(j.fail || []).some(f => f.k === o.k)).length;
        setSnap(cur);
      }
      st.n = Object.keys(cur).length; st.at = Date.now(); st.err = fail ? `${fail}개는 다음에 다시 보냅니다` : ''; st.fails = 0;
      /* v254: 보내기가 끝난 뒤 바깥에서 넣은 일정을 읽어 옵니다(보내기가 실패해도 읽기는 해 봅니다). */
      try { const pl = await pull(); if (pl && (pl.added || pl.upd)) st.pulled = `${pl.n}개 중 ${pl.added ? pl.added + '개 들여옴' : ''}${pl.upd ? (pl.added ? ' · ' : '') + pl.upd + '개 갱신' : ''}`; else st.pulled = ''; } catch (pe) { if (!st.err) st.err = '불러오기: ' + (pe.message || pe); }
      if (fail) setTimeout(() => run(), 60000);
    } catch (e) { st.err = e.message || String(e); st.fails++; setTimeout(() => run(), Math.min(600000, 30000 * st.fails)); }
    st.busy = false; paint();
    if (st.again) setTimeout(() => run(), 500);
    return st;
  }
  const hm = t => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  const info = () => !cfg() ? '' : st.err ? '구글 캘린더 ⚠' : st.at ? '구글 캘린더 ✓ ' + hm(st.at) : '구글 캘린더 …';
  function paint() { const f = document.getElementById('tfGcInfo'); if (f) { f.textContent = info(); f.title = st.err || ''; } const s = document.getElementById('gcState'); if (s) s.innerHTML = stateHtml(); }
  function stateHtml() {
    if (!cfg()) return '아직 연결하지 않았습니다.';
    return `✅ 연결됨${st.at ? ` · 마지막 저장 ${hm(st.at)} · 일정 ${st.n}개` : ''}${st.err ? ` · <b>⚠ ${esc(st.err)}</b>` : ''}`;
  }
  let timer = 0; const soon = (ms) => { if (!cfg()) return; clearTimeout(timer); timer = setTimeout(() => run(), ms || 5000); };
  window.tfGcRun = run; window.tfGcList = gcList; window.TF_GCINFO = info; window.tfGcPull = pull;

  /* 저장할 때마다(이 기기에서 고친 것 + 다른 기기에서 받아 온 것) 5초 뒤 바뀐 것만 보냅니다 */
  { const _sv = save; save = function () { const r = _sv.apply(this, arguments); soon(5000); return r; }; }
  setInterval(() => { if (!document.hidden) soon(100); }, 180000);
  window.addEventListener('online', () => soon(1500));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(3000); });
  setTimeout(() => soon(100), 6000);

  /* 맨 아래 버전 줄에 짧은 상태(연결한 경우에만) */
  { const _f = footer; footer = function () { const h = _f.apply(this, arguments); return cfg() ? h.replace('</footer>', ` · <span class="mu" id="tfGcInfo">${info()}</span></footer>`) : h; }; }

  /* 설정 칸 */
  const SCRIPT_URL = 'https://script.new';
  { const _s = setView; setView = function () {
    const h = _s.apply(this, arguments), mark = '<h3 class="h3">📱 비밀번호로 폰·PC 연동</h3>'; if (h.indexOf(mark) < 0) return h;
    const prev = !!(S.gcalAt || S.gcalOffAt); /* 예전에 연결 코드를 써 둔 적이 있는지(안내 문구용) */
    const on = !!cfg();
    const steps = `<ol class="gcsteps">
<li>아래 <b>① 연결 코드 복사</b>를 누릅니다.</li>
<li><b>② 구글 앱스 스크립트 열기</b>를 누릅니다(선생님 구글 계정으로 로그인된 크롬). 새 창 가운데 글을 모두 지우고 붙여 넣은 뒤 💾(저장)를 누릅니다.</li>
<li>오른쪽 위 <b>배포 → 새 배포</b> → 「유형 선택」 옆 톱니바퀴 → <b>웹 앱</b>. 다음 사용자 인증 정보로 실행: <b>나</b>, 액세스 권한이 있는 사용자: <b>모든 사용자</b> → <b>배포</b>.</li>
<li><b>액세스 승인</b> → 내 계정 → 「Google에서 확인하지 않은 앱」이 뜨면 <b>고급 → (안전하지 않음)으로 이동 → 허용</b>. 선생님이 직접 붙여 넣은 코드라서 뜨는 안내입니다.</li>
<li>마지막 화면의 <b>웹 앱 URL</b>(…/exec 로 끝남)을 복사해 <b>③ 연결하기</b>에 붙여 넣으면 끝입니다.</li></ol>`;
    const sec = `<h3 class="h3">📅 구글 캘린더로 함께 저장</h3><p class="mu">업무파탈에 넣은 일정이 선생님 구글 캘린더의 「업무파탈」 캘린더에도 저장됩니다. 업무파탈 화면은 그대로이고, 폰 기본 달력과 Claude 듀엣 아침 브리핑에서도 보입니다. <b>v254부터 양방향</b>: 바깥에서 그 캘린더에 넣은 일정(예: 도디가 넣은 일정)도 보낼 때마다 「구글」 구분으로 업무파탈에 들어 옵니다. 들여 온 일정은 구글 쪽에서 고친 내용이 다시 들어오고, 업무파탈에서 고치거나 지운 것은 구글로 나가지 않습니다(지운 것은 다시 들여 오지 않습니다). 업무파탈에서 보낸 일정은 업무파탈에서 고치는 대로 구글에도 고쳐집니다.</p>
<p id="gcState">${stateHtml()}</p>
${on ? `<div class="tools"><button class="btn pri" data-act="gcNow">지금 맞추기(보내고 불러오기)</button><button class="btn" data-act="gcFull">전부 다시 보내기</button><button class="btn sm" data-act="gcOff">연결 끊기</button></div>${st.pulled ? `<p class="mu">마지막 맞춤: ${esc(st.pulled)}</p>` : ''}${prev ? `<p class="mu">⚠ 이미 연결 코드를 붙여 넣어 둔 기기라면: 위 코드를 다시 복사해 앱스 스크립트에 <b>덮어쓰기·저장</b>한 뒤 <b>배포 관리 → 연결 수정 → 버전: 새 버전</b>으로 올려 주세요. 이렇게 하면 지금까지 보낸 일정도 그대로이고, 역방향 불러오기(구글 → 업무파탈)가 함께 작동합니다.</p>` : ''}`
    : `${steps}<div class="tools"><button class="btn" data-act="gcCopy">① 연결 코드 복사</button><a class="btn" href="${SCRIPT_URL}" target="_blank" rel="noopener">② 구글 앱스 스크립트 열기</a><button class="btn pri" data-act="gcOn">③ 연결하기</button></div>${prev ? `<p class="mu">⚠ 예전에 연결한 적이 있어도 같은 순서로 새 코드를 넣고 <b>새 배포</b>하면 됩니다. 지금 코드에는 역방향 불러오기가 들어 있어, 예전 배포를 그대로 쓰면 보내기는 되고 불러오기는 안 됩니다.</p>` : ''}`}`;
    return h.replace(mark, sec + mark);
  }; }

  Object.assign(A, {
    async gcCopy() { try { await navigator.clipboard.writeText(GC_SCRIPT); toast('연결 코드를 복사했습니다. 앱스 스크립트 창에 붙여 넣으세요.'); } catch (e) { const d = document.createElement('dialog'); d.className = 'dlg'; d.innerHTML = `<form method="dialog"><h3>연결 코드</h3><p class="mu">아래 글을 모두 선택해 복사하세요.</p><textarea readonly rows="10" style="width:100%">${esc(GC_SCRIPT)}</textarea><div class="btns"><button value="ok">닫기</button></div></form>`; document.body.appendChild(d); d.addEventListener('close', () => d.remove()); d.showModal(); d.querySelector('textarea').select(); } },
    gcOn() {
      ask('구글 캘린더 연결하기', [{ k: 'u', label: '웹 앱 URL (https://script.google.com/macros/s/…/exec)', req: 1 }], async o => {
        const u = String(o.u || '').trim();
        if (!/^https:\/\/script\.google\.com\/(a\/[\w.-]+\/)?macros\/s\/[\w-]+\/exec$/.test(u)) { toast('주소 모양이 다릅니다. 배포 마지막 화면의 「웹 앱 URL」(…/exec)을 붙여 넣어 주세요.'); return; }
        const tok = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
        const prev = S.gcal, prevAt = S.gcalAt, prevOff = S.gcalOffAt; S.gcal = { url: u, token: tok };
        try { const j = await call({ act: 'ping' }); S.gcal.cal = j.cal || '업무파탈'; S.gcalAt = Date.now(); delete S.gcalOffAt; gcSave(S.gcal); setSnap({}); commit(); toast(`연결했습니다. 일정을 「${S.gcal.cal}」 캘린더로 보냅니다.`); run(); }
        catch (e) { S.gcal = prev; S.gcalAt = prevAt; S.gcalOffAt = prevOff; toast('연결 실패: ' + e.message); }
      }, '연결하기');
    },
    gcNow() { run().then(() => toast(st.err ? '⚠ ' + st.err : (st.pulled ? '구글 캘린더와 맞췄습니다. ' + st.pulled : '구글 캘린더에 보냈습니다.'))); },
    gcFull() { sure('모든 일정을 구글 캘린더로 다시 보낼까요? (구글 쪽에서 지워진 일정도 다시 만들어집니다. 일정이 많으면 1~2분 걸립니다)', () => { toast('보내는 중입니다…'); run(true).then(() => toast(st.err ? '⚠ ' + st.err : '모두 다시 보냈습니다.')); }); },
    gcOff() { sure('이 수첩의 구글 캘린더 연결을 끊을까요? (폰·태블릿도 함께 끊깁니다. 구글 캘린더에 이미 들어간 일정은 그대로 남습니다)', () => { delete S.gcal; S.gcalOffAt = Date.now(); try { localStorage.removeItem(K_GBAK); } catch (e) { } setSnap({}); st.at = 0; st.err = ''; commit(); toast('연결을 끊었습니다.'); }); }
  });

  /* 선생님 구글 계정에 붙여 넣는 코드(앱스 스크립트). 고치면 STRUCTURE.md의 v247·v254 설명도 함께 고치세요. */
  const GC_SCRIPT = `/* 업무파탈 → 구글 캘린더 연결 코드  © 김정환 · M.A.D.T (Moral And Digital Teacher)
   선생님 구글 계정 안에서만 돌아갑니다. 고치지 말고 그대로 저장 → 배포(웹 앱, 실행: 나, 액세스: 모든 사용자)하세요.
   처음 연결한 업무파탈의 열쇠만 받아들이고, 「업무파탈」 캘린더 안의 일정만 만들고·고치고·지웁니다.
   v254: act 'pull' — 「업무파탈」 캘린더에 바깥에서 새로 넣은 일정(도디가 넣은 것 등)을 목록으로 돌려 줍니다.
   업무파탈이 보낸 일정(스크립트 속성 'k:'로 추적 중이거나 설명 끝에 '— 업무파탈에서 보냄' 꼬리표가 있는 것)은 제외합니다. */
var CAL_NAME = '업무파탈';
function doGet() { return out_({ ok: true, app: 'travail-fatal-gcal', v: 1 }); }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(28000);
    var q = JSON.parse((e && e.postData && e.postData.contents) || '{}'), P = PropertiesService.getScriptProperties();
    if (!q.token || String(q.token).length < 32) return out_({ ok: false, err: 'token' });
    var tok = P.getProperty('TOKEN');
    if (!tok) { P.setProperty('TOKEN', q.token); tok = q.token; }
    if (tok !== q.token) return out_({ ok: false, err: 'denied' });
    var cal = cal_(P);
    if (q.act === 'ping') return out_({ ok: true, cal: cal.getName() });
    if (q.act === 'pull') return out_({ ok: true, evs: pull_(cal, P, q) });
    var done = [], fail = [], t0 = Date.now();
    (q.ops || []).forEach(function (o) {
      if (Date.now() - t0 > 200000) return;
      try { op_(cal, P, o); done.push(o.k); } catch (err) { fail.push({ k: o.k, e: String(err) }); }
    });
    return out_({ ok: true, done: done, fail: fail });
  } catch (err) { return out_({ ok: false, err: String(err) }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
function pull_(cal, P, q) {
  var lo = d_(q.lo), hi = d_(q.hi); hi.setDate(hi.getDate() + 1); /* lo..hi+1(배타) 안의 일정만 */
  var evs = cal.getEvents(lo, hi), out = [], i, ev, id, d, de, t, m, p;
  /* 업무파탈이 보낸 일정 id 목록: 스크립트 속성 'k:<키>' = '<구글 일정 id>|<해시>' 의 앞부분 */
  var tracked = {}, props = P.getProperties(), pk;
  for (pk in props) if (pk.indexOf('k:') === 0) tracked[props[pk].split('|')[0]] = 1;
  for (i = 0; i < evs.length && i < 900; i++) {
    ev = evs[i];
    try { id = ev.getId(); } catch (x) { continue; }
    if (!id) continue;
    /* 업무파탈 → 구글 방향에서 온 일정은 제외: 스크립트 속성 'k:<키>' 로 추적 중이거나, 설명 끝 꼬리표가 있으면 */
    if (tracked[id]) continue;
    m = String(ev.getDescription() || ''), p = m.split('\n');
    var lastL = '';
    for (var pi = p.length - 1; pi >= 0; pi--) { var ln = p[pi].trim(); if (ln) { lastL = ln; break; } }
    if (/^—\s*업무파탈에서 보냄\s*$/.test(lastL)) continue;
    d = ev.getAllDayStartDate(), de = ev.getAllDayEndDate();
    if (!d) { /* 종일이 아니면 날짜만 뽑아 종일로 넣습니다(시각은 버림) */
      var st = ev.getStartTime(); d = new Date(st.getFullYear(), st.getMonth(), st.getDate());
      var et = ev.getEndTime(); de = new Date(et.getFullYear(), et.getMonth(), et.getDate());
    }
    if (!d) continue; de = de || d;
    var end = y_(de); if (end > y_(d)) end = y_(new Date(de.getTime() - 86400000)); /* 배타 종료일 보정 */
    t = String(ev.getTitle() || '').slice(0, 200);
    if (!t) continue;
    p = m ? m.split('\n').slice(0, 60).join('\n').slice(0, 3000) : '';
    var days = Math.round((de - d) / 86400000); if (days < 1) days = 1; if (days > 70) { days = 70; de = new Date(d.getTime() + 69 * 86400000); end = y_(de); }
    out.push({ gid: id, t: t, d: y_(d), e: days > 1 ? end : '', m: p, tag: '구글' });
  }
  return out;
}
function y_(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function cal_(P) {
  var id = P.getProperty('CAL'), c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) { var L = CalendarApp.getOwnedCalendarsByName(CAL_NAME); c = L.length ? L[0] : CalendarApp.createCalendar(CAL_NAME); P.setProperty('CAL', c.getId()); }
  return c;
}
function d_(s) { var a = String(s).split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
function op_(cal, P, o) {
  if (!o || !o.k) throw new Error('bad');
  var key = 'k:' + o.k, v = P.getProperty(key) || '', id = v.split('|')[0], h = v.split('|')[1], ev = null;
  if (!o.del && id && h === o.h && !o.chk) return;
  if (id) { try { ev = cal.getEventById(id); } catch (x) { ev = null; } }
  if (o.del) { if (ev) ev.deleteEvent(); P.deleteProperty(key); return; }
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(o.d || '')) throw new Error('date');
  var s = d_(o.d), en = d_(o.e || o.d); en.setDate(en.getDate() + 1);
  var title = String(o.t || '').slice(0, 250), desc = String(o.m || '').slice(0, 4000);
  if (ev) { ev.setTitle(title); ev.setAllDayDates(s, en); ev.setDescription(desc); }
  else ev = cal.createAllDayEvent(title, s, en, { description: desc });
  P.setProperty(key, ev.getId() + '|' + o.h);
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;
  window.TF_GC_SCRIPT = GC_SCRIPT;
})();
