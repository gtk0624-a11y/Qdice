/* 연수 관리 (v259) — 「연간 교육·훈련표」를 읽기 쉬운 카드 화면으로 바꾸고, 내 필수연수 체크리스트를 더함.
   탭 1) 학교 연수 운영: 학생·학부모·교사 대상 연수 (데이터는 기존 S.yp 그대로 → 캘린더·알림·꿈송이 연동 유지)
        줄 = 연수 하나, 칩 = 대상·학기별 날짜. 칩 누르면 고치기(A.ypCell), [+ 날짜]는 대상만 고르면 학기는 날짜로 자동.
   탭 2) 내 필수연수: S.myreq = { base:'y'(1~12월)|'s'(3월~2월), items:[{id,name,cyc,need,law,logs:[{id,d,h,no,memo}]}] }
        cyc = 주기(년). need = 필요 시간(0이면 1회 이수로 완료). 기간은 '최근 cyc년'(올해 포함)으로 계산. */
let YS_TAB = 'school', YS_F = 'all', YS_TABLE = false, YS_MODE = localStorage.getItem('tf.ysMode') || 'card';
const YS_T = [['t', '교사'], ['s', '학생'], ['p', '학부모'], ['x', '훈련·기타']];
const ysTName = k => (YS_T.find(x => x[0] === k) || [, k])[1];
const _ysOldView = ypView;

/* ---------- 내 필수연수: 기본 목록 (참고용 — 해마다 공문 기준 확인) ---------- */
const YS_PRE = [
  ['아동학대 예방·신고의무자 교육', 1, 1, '아동학대처벌법 · 연 1시간 이상'],
  ['4대 폭력 예방교육 (성희롱·성폭력·성매매·가정폭력)', 1, 4, '각 연 1시간 이상 (통합 4시간 과정 가능)'],
  ['장애인식 개선교육', 1, 1, '장애인복지법 · 연 1회 1시간 이상'],
  ['청렴·반부패 교육', 1, 2, '부패방지권익위법 · 연 2시간 이상'],
  ['개인정보보호 교육', 1, 0, '개인정보보호법 · 연 1회'],
  ['정보보안 교육', 1, 0, '교육청 지침 · 연 1회'],
  ['학교폭력 예방교육 (교원)', 1, 0, '학교폭력예방법 · 학기별 1회 이상'],
  ['생명존중·자살예방(게이트키퍼) 교육', 1, 0, '자살예방법 · 연 1회 이상'],
  ['심폐소생술·응급처치 교육', 1, 4, '학교보건법 · 교직원 매년 4시간 이상'],
  ['긴급지원대상자 신고의무자 교육', 1, 0, '긴급복지지원법 · 연 1회'],
  ['도박예방교육', 1, 1, '사행산업통합감독위원회법 · 연 1시간'],
  ['교직원 안전교육 (학교안전교육)', 3, 15, '학교안전교육 실시 기준 · 3년마다 15시간 이상']
];
function ysMy() {
  if (!S.myreq) S.myreq = { base: 'y', items: YS_PRE.map(p => ({ id: uid(), name: p[0], cyc: p[1], need: p[2], law: p[3], logs: [] })) };
  S.myreq.items = S.myreq.items || []; S.myreq.items.forEach(i => { i.logs = i.logs || []; }); return S.myreq;
}
/* 기간 연도: 'y' = 달력 연도, 's' = 학년도(3월 시작) */
const ysYearOf = d => { if (!d) return 0; const y = +d.slice(0, 4), m = +d.slice(5, 7); return ysMy().base === 's' && m < 3 ? y - 1 : y; };
const ysNowY = () => ysYearOf(today());
const ysEnd = () => { const y = ysNowY(); return ysMy().base === 's' ? `${y + 1}-02-${(y + 1) % 4 === 0 ? 29 : 28}` : `${y}-12-31`; };
const ysYLab = y => ysMy().base === 's' ? `${y}학년도` : `${y}년`;
function ysStat(it) {
  const now = ysNowY(), from = now - (+it.cyc || 1) + 1, L = it.logs.filter(l => { const y = ysYearOf(l.d); return y >= from && y <= now; });
  const h = L.reduce((a, l) => a + (+l.h || 0), 0), need = +it.need || 0, ok = need ? h >= need : L.length > 0;
  const last = it.logs.map(l => l.d).filter(Boolean).sort().pop() || '';
  return { ok, h, need, part: !ok && L.length > 0, from, now, L, last };
}
const ysPeriod = it => (+it.cyc || 1) === 1 ? ysYLab(ysNowY()) : `최근 ${it.cyc}년 (${ysYearOf(today()) - it.cyc + 1}~${ysNowY()})`;

/* ---------- 한눈에 보기 · 완료 진행도 (업무파탈 yeonsu.js · 단독판 공통) ---------- */
const GL_T = [['t', '교사'], ['s', '학생'], ['p', '학부모'], ['x', '훈련·기타']];
function glCells(rows) { const o = []; rows.forEach(r => Object.keys(r.cells || {}).forEach(k => { const c = r.cells[k]; if (c) o.push({ r, k, c }); })); return o; }
const glBar = (lab, a, b, cls) => `<div class="glb ${cls || ''}"><span class="gll">${lab}</span><span class="glt"><i style="width:${b ? Math.round(a / b * 100) : 0}%"></i></span><span class="gln">${a}/${b}${b ? ` <small>${Math.round(a / b * 100)}%</small>` : ''}</span></div>`;
function glProg(rows) {
  const C = glCells(rows), done = C.filter(x => x.c.ok).length, none = rows.filter(r => !Object.values(r.cells || {}).some(Boolean)).length, all = C.length + none, pct = all ? Math.round(done / all * 100) : 0;
  const rowsDone = rows.filter(r => { const v = Object.values(r.cells || {}).filter(Boolean); return v.length && v.every(c => c.ok); }).length;
  const byT = GL_T.map(([k, n]) => { const a = C.filter(x => x.k[1] === k); return a.length ? glBar(n, a.filter(x => x.c.ok).length, a.length) : ''; }).join('');
  const byS = ['1', '2'].map(s => { const a = C.filter(x => x.k[0] === s); return a.length ? glBar(s + '학기', a.filter(x => x.c.ok).length, a.length) : ''; }).join('');
  const mons = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2].map(m => { const a = C.filter(x => x.c.d && +x.c.d.slice(5, 7) === m); if (!a.length) return ''; const ok = a.filter(x => x.c.ok).length, p = Math.round(ok / a.length * 100); return `<div class="glm" title="${m}월 ${ok}/${a.length}"><span class="glmt"><i style="height:${p}%"></i></span><b>${m}월</b><small>${ok}/${a.length}</small></div>`; }).join('');
  return `<div class="glp"><div class="glhd"><div><span class="glbig">${pct}<small>%</small></span> <b>완료 진행도</b><div class="mu">일정 ${C.length}건 중 ${done}건 실시${none ? ` · 아직 일정 없는 연수 ${none}개` : ''} · 연수 ${rows.length}개 중 ${rowsDone}개 모두 마침</div></div><span class="glt big"><i style="width:${pct}%"></i></span></div>
  <div class="glcols"><div><div class="glh">대상별</div>${byT || '<span class="mu">일정 없음</span>'}</div><div><div class="glh">학기별</div>${byS || '<span class="mu">일정 없음</span>'}</div></div>${mons ? `<div class="glh">월별</div><div class="glms">${mons}</div>` : ''}</div>`;
}
/* edit = {cell:'액션이름', add:'액션이름'} 이면 눌러서 고침, 없으면 보기 전용 */
function glTable(rows, edit) {
  const C = glCells(rows), cols = GL_T.filter(t => t[0] !== 'x' || C.some(x => x.k[1] === 'x'));
  const mark = (r, k) => { const c = r.cells[k]; if (!c) return ''; const over = c.d && !c.ok && dd(c.d) < 0, cls = c.ok ? 'ok' : over ? 'late' : c.d ? 'set' : '', tx = `<em>${k[0]}학기</em> ${c.ok ? '✔' : over ? '⚠' : '○'} ${c.d ? md(c.d) : '미정'}`; return edit ? `<button class="gm ${cls}" data-act="${edit.cell}" data-id="${r.id}" data-k="${k}" title="${esc(c.t || '')}">${tx}</button>` : `<span class="gm ${cls}" title="${esc(c.t || '')}">${tx}</span>`; };
  const body = rows.map(r => {
    const v = Object.values(r.cells || {}).filter(Boolean), ok = v.filter(c => c.ok).length;
    return `<tr><th>${esc(r.name)}${r.rule ? `<small>${esc(r.rule)}</small>` : ''}</th>${cols.map(([t]) => { const ms = ['1', '2'].map(s => mark(r, s + t)).join(''); return `<td>${ms || (edit ? `<button class="gm add" data-act="${edit.add}" data-id="${r.id}" data-t="${t}" aria-label="${esc(r.name)} ${t} 날짜 넣기">＋</button>` : '<span class="mu">–</span>')}</td>`; }).join('')}<td class="glpc">${v.length ? `<span class="glt"><i style="width:${Math.round(ok / v.length * 100)}%"></i></span><small>${ok}/${v.length}</small>` : '<small class="mu">계획 없음</small>'}</td></tr>`;
  }).join('');
  return `<div class="glwrap"><table class="gltb"><thead><tr><th>연수</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th>진행</th></tr></thead><tbody>${body}</tbody></table></div><p class="mu gllg"><span class="gm ok">✔ 실시</span> <span class="gm set">○ 예정</span> <span class="gm late">⚠ 날짜 지남</span>${edit ? ' · 칸을 누르면 고치고, ＋를 누르면 날짜를 넣습니다.' : ''}</p>`;
}

/* ---------- 화면 ---------- */
function ysTabs() {
  return `<div class="tabs ystabs"><button class="tab ${YS_TAB === 'school' ? 'on' : ''}" data-act="ysTab" data-t="school">🏫 학교 연수 운영</button><button class="tab ${YS_TAB === 'me' ? 'on' : ''}" data-act="ysTab" data-t="me">✅ 내 필수연수</button></div>`;
}
ypView = function () {
  const head = `<div class="bh"><h2>연수 관리</h2><span class="mu">학생·학부모·교사 대상 연수 운영과, 내가 들어야 할 필수연수를 한곳에서.</span></div>`;
  if (YS_TAB === 'me') return head + ysTabs() + ysMeView();
  if (YS_TABLE) return head + ysTabs() + `<div class="tools"><button class="btn sm pri" data-act="ysTable">← 카드로 보기</button></div>` + _ysOldView().replace(/^<div class="bh">[\s\S]*?<\/div>/, '');
  return head + ysTabs() + ysSchoolView();
};

function ysCells() { /* 날짜 있는 칸 + 없는 칸 모두 */
  const o = []; ypD().rows.forEach(r => Object.keys(r.cells || {}).forEach(k => { const c = r.cells[k]; if (c) o.push({ r, k, c, t: k[1], sem: k[0] }); })); return o;
}
function ysSchoolView() {
  const Y = ypD(), sy = ypSY(), C = ysCells().filter(x => x.c.d), done = C.filter(x => x.c.ok).length;
  const late = C.filter(x => !x.c.ok && dd(x.c.d) < 0), soon = C.filter(x => !x.c.ok && dd(x.c.d) >= 0).sort((a, b) => a.c.d.localeCompare(b.c.d));
  const noDate = Y.rows.filter(r => !Object.values(r.cells || {}).some(c => c && c.d)).length;
  const roll = Y.year !== sy ? `<div class="ypbn">📅 지금 보이는 건 <b>${Y.year}학년도</b> 연수입니다. <button class="btn sm pri" data-act="ypRoll">${sy}학년도로 넘기기</button> <span class="mu">연수 목록은 그대로, 날짜만 비웁니다.</span></div>` : '';
  const stat = (n, lab, cls) => `<div class="ysst ${cls || ''}"><b>${n}</b><span>${lab}</span></div>`;
  const per = YS_T.map(([k, nm]) => { const a = C.filter(x => x.t === k); return a.length ? `<span class="ystg">${nm} ${a.filter(x => x.c.ok).length}/${a.length}</span>` : ''; }).join('');
  const depts = [...new Set(Y.rows.map(r => r.dept).filter(Boolean))];
  const chip = (v, lab) => `<button class="yschip ${YS_F === v ? 'on' : ''}" data-act="ysF" data-v="${esc(v)}">${esc(lab)}</button>`;
  const F = YS_F;
  let rows = Y.rows;
  if (F === 'nod') rows = rows.filter(r => !Object.values(r.cells || {}).some(c => c && c.d));
  else if (F === 'late') rows = rows.filter(r => Object.values(r.cells || {}).some(c => c && c.d && !c.ok && dd(c.d) < 0));
  else if (F.startsWith('d:')) rows = rows.filter(r => r.dept === F.slice(2));
  const tF = YS_T.some(t => t[0] === F) ? F : '';
  const card = r => {
    const cs = Object.keys(r.cells || {}).filter(k => r.cells[k] && (!tF || k[1] === tF)).sort((a, b) => ((r.cells[a].d || '9') + a).localeCompare((r.cells[b].d || '9') + b));
    const chips = cs.map(k => { const c = r.cells[k], over = c.d && !c.ok && dd(c.d) < 0; return `<button class="ysc ${c.ok ? 'ok' : over ? 'late' : c.d ? 'set' : ''}" data-act="ypCell" data-id="${r.id}" data-k="${k}" title="눌러서 고치기">${c.ok ? '✔' : over ? '⚠' : '○'} <b>${ysTName(k[1])}</b> ${c.d ? md(c.d) : '날짜 미정'}${c.t ? ' · ' + esc(c.t) : ''}${c.n ? ` · ${+c.n}명` : ''}${!c.ok && c.d && dd(c.d) >= 0 && dd(c.d) <= 14 ? ` <i>${ddText(dd(c.d))}</i>` : ''}</button>`; }).join('');
    return `<div class="yscard"><div class="ysh">${typeof ypSig === 'function' ? ypSig(r) : ''}<b>${esc(r.name)}</b>${r.dept ? `<span class="ysdept">${esc(r.dept)}</span>` : ''}<span class="ysact"><button class="x" data-act="ysRow" data-id="${r.id}">수정</button><button class="x" data-act="ypRowDel" data-id="${r.id}" aria-label="${esc(r.name)} 삭제">✕</button></span></div>${r.rule ? `<div class="mu ysrule">${esc(r.rule)}</div>` : ''}<div class="yscs">${chips || (tF ? `<span class="mu">${ysTName(tF)} 대상 일정 없음</span>` : '')}<button class="ysc add" data-act="ysAdd" data-id="${r.id}"${tF ? ` data-t="${tF}"` : ''}>＋ 날짜</button></div></div>`;
  };
  return `${roll}<div class="yssum">${stat(soon.length, '예정')}${stat(done, '실시 완료', 'g')}${stat(late.length, '날짜 지남', late.length ? 'r' : '')}${stat(noDate, '날짜 미정', noDate ? 'o' : '')}</div>
  ${Y.rows.length ? glProg(Y.rows) : ''}
  ${soon.length ? `<div class="ysnext"><b>다가오는 연수</b>${soon.slice(0, 4).map(x => `<div><span class="ysdd">${ddText(dd(x.c.d))}</span> ${md(x.c.d)} ${esc(x.r.name)} <span class="mu">· ${ysTName(x.t)}</span> <button class="x" data-act="ysDone" data-id="${x.r.id}" data-k="${x.k}">실시 완료</button></div>`).join('')}</div>` : ''}
  <div class="ysbar"><div class="yschips">${chip('all', '전체')}${YS_T.map(t => chip(t[0], t[1])).join('')}${chip('nod', '날짜 미정')}${late.length ? chip('late', '날짜 지남') : ''}${depts.map(d => chip('d:' + d, d)).join('')}</div><span class="glmode" role="group" aria-label="보기 방식"><button class="${YS_MODE === 'card' ? 'on' : ''}" data-act="ysMode" data-v="card">🗂 카드</button><button class="${YS_MODE === 'glance' ? 'on' : ''}" data-act="ysMode" data-v="glance">📋 한눈에</button></span><button class="btn sm pri" data-act="ysNew">+ 연수 추가</button></div>
  ${rows.length ? (YS_MODE === 'glance' ? glTable(rows, { cell: 'ypCell', add: 'ysAdd' }) : `<div class="yslist">${rows.map(card).join('')}</div>`) : Y.rows.length ? '<p class="mu">조건에 맞는 연수가 없습니다.</p>' : `<div class="ysempty"><p>아직 연수가 없습니다.</p><button class="btn pri" data-act="ypPre">📋 법정·필수 교육 목록으로 시작하기</button> <button class="btn" data-act="ysNew">+ 직접 추가</button></div>`}
  <details class="ysmore"><summary>가져오기 · 내려받기 · 표로 보기</summary><div class="tools"><button class="btn sm" data-act="ypPre">📋 법정·필수 교육 예시 넣기</button><button class="btn sm" data-act="ypPaste">📥 붙여넣어 가져오기</button><label class="btn sm file">📂 엑셀·CSV 가져오기<input type="file" id="ypFile" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden></label>${/곡선/.test(S.profile.school || '') ? '<button class="btn sm" data-act="ypMine">🏫 곡선중 2026 표 불러오기</button>' : ''}<button class="btn sm" data-act="ypCsv">⬇ 엑셀로 내려받기</button><button class="btn sm" data-act="ysTable">📊 표로 보기</button><a class="btn sm" href="../yeonsu/" target="_blank" rel="noopener">🌐 단독판(링크로 공유하는 연수판) 열기</a></div></details>
  <p class="mu">💡 날짜를 넣으면 캘린더에 나오고 14일 전부터 오늘 화면에 알려 줍니다. 참석자는 이름 없이 <b>인원수</b>만 적고, 증빙은 아래 [파일 올리기]에 넣으세요.</p>`;
}

function ysMeView() {
  const M = ysMy(), its = M.items.map(it => ({ it, s: ysStat(it) })), ok = its.filter(x => x.s.ok).length, pct = its.length ? Math.round(ok / its.length * 100) : 0;
  const left = dd(ysEnd()), yearly = its.filter(x => (+x.it.cyc || 1) === 1), multi = its.filter(x => (+x.it.cyc || 1) > 1);
  const row = ({ it, s }) => {
    const prog = s.need ? `<span class="ysh2">${s.h}/${s.need}시간</span>` : '';
    const st = s.ok ? `<span class="ysok">이수 완료</span>` : s.part ? `<span class="yspart">${s.h}/${s.need}시간 — ${s.need - s.h}시간 더</span>` : `<span class="ysno">아직</span>`;
    const logs = it.logs.slice().sort((a, b) => (b.d || '').localeCompare(a.d || '')).map(l => `<li>${l.d ? l.d.replace(/-/g, '.') : '날짜 없음'} · ${+l.h || 0}시간${l.no ? ' · 이수번호 ' + esc(l.no) : ''}${l.memo ? ' · ' + esc(l.memo) : ''} <button class="x" data-act="ysLogDel" data-id="${it.id}" data-l="${l.id}" aria-label="기록 삭제">✕</button></li>`).join('');
    return `<div class="ysme ${s.ok ? 'ok' : ''}"><button class="ysck ${s.ok ? 'on' : s.part ? 'half' : ''}" data-act="ysDo" data-id="${it.id}" aria-label="${esc(it.name)} 이수 기록">${s.ok ? '✔' : ''}</button><div class="ysmb"><div><b>${esc(it.name)}</b> ${st}</div><div class="mu">${(+it.cyc || 1) === 1 ? '매년' : it.cyc + '년마다'}${s.need ? ` · ${s.need}시간` : ' · 1회'}${it.law ? ' · ' + esc(it.law) : ''}${s.last ? ` · 최근 이수 ${s.last.replace(/-/g, '.')}` : ''}</div>${(+it.cyc || 1) > 1 ? `<div class="mu">기준 기간: ${ysPeriod(it)}${s.need ? ' 합계' : ''}</div>` : ''}${s.need ? `<div class="ysbarp"><i style="width:${Math.min(100, Math.round(s.h / s.need * 100))}%"></i></div>` : ''}${logs ? `<details><summary class="mu">이수 기록 ${it.logs.length}건</summary><ul class="yslog">${logs}</ul></details>` : ''}</div><span class="ysact"><button class="x" data-act="ysMeEdit" data-id="${it.id}">수정</button><button class="x" data-act="ysMeDel" data-id="${it.id}" aria-label="${esc(it.name)} 삭제">✕</button></span></div>`;
  };
  const sites = (S.trSites || []).filter(x => /^https?:/i.test(x.url));
  return `<div class="ysmehd"><div><b class="ysbig">${ok}<small>/${its.length}</small></b> 이수 완료 <span class="mu">· ${ysYLab(ysNowY())} 기준${left !== null && left >= 0 ? ` · 마감까지 ${left}일` : ''}</span></div><div class="ysbarp big"><i style="width:${pct}%"></i></div>${ok < its.length ? `<div class="mu">남은 것: ${its.filter(x => !x.s.ok).map(x => esc(x.it.name.replace(/\s*\(.*\)$/, ''))).join(', ')}</div>` : '<div class="mu">🎉 올해 챙길 연수를 모두 들었습니다.</div>'}</div>
  ${sites.length ? `<div class="yssites"><span class="mu">연수 사이트</span> ${sites.map(x => `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`).join('')}</div>` : ''}
  <h3 class="ysh3">매년 들어야 하는 연수 <span class="mu">${yearly.filter(x => x.s.ok).length}/${yearly.length}</span></h3>${yearly.map(row).join('') || '<p class="mu">없음</p>'}
  <h3 class="ysh3">몇 년마다 듣는 연수 <span class="mu">${multi.filter(x => x.s.ok).length}/${multi.length}</span></h3>${multi.map(row).join('') || '<p class="mu">없음</p>'}
  <div class="tools"><button class="btn sm pri" data-act="ysMeAdd">+ 필수연수 추가</button><button class="btn sm" data-act="ysMePre">📋 기본 목록 다시 채우기</button><button class="btn sm" data-act="ysMeCsv">⬇ 이수 현황 내려받기</button><label class="btn sm">기간 기준 <select id="ysBase"><option value="y" ${M.base !== 's' ? 'selected' : ''}>1월~12월</option><option value="s" ${M.base === 's' ? 'selected' : ''}>3월~2월(학년도)</option></select></label></div>
  <p class="mu">💡 동그라미를 누르면 이수 기록(날짜·시간·이수번호)을 남깁니다. 시간이 정해진 연수는 여러 번 들은 시간을 합쳐 계산합니다. 기준 시간은 참고용이니 해마다 공문을 확인해 [수정]으로 맞추세요.</p>`;
}

/* ---------- 동작 ---------- */
const ysSemOf = d => { if (!d) return '1'; const m = +d.slice(5, 7); return m >= 3 && m <= 8 ? '1' : '2'; };
Object.assign(A, {
  ysTab(el) { YS_TAB = el.dataset.t; YS_TABLE = false; TF.render(); },
  ysF(el) { YS_F = YS_F === el.dataset.v && el.dataset.v !== 'all' ? 'all' : el.dataset.v; TF.render(); },
  ysTable() { YS_TABLE = !YS_TABLE; TF.render(); },
  ysMode(el) { YS_MODE = el.dataset.v === 'glance' ? 'glance' : 'card'; localStorage.setItem('tf.ysMode', YS_MODE); TF.render(); },
  ysNew() {
    ask('연수 추가', [{ k: 'name', label: '연수 이름', req: 1, ph: '예: 인권교육, 학교폭력 예방교육' }, { k: 'rule', label: '기준·메모 (선택)', ph: '예: 학생 학기당 2시간, 학부모 연 2회' }, { k: 'dept', label: '주관 부서 (선택)', val: S.profile.dept || '', ph: '예: 학생인권부' }], o => {
      const r = { id: uid(), name: o.name.trim(), rule: (o.rule || '').trim(), dept: (o.dept || '').trim(), cells: {} }; ypD().rows.push(r); commit(); toast('추가했습니다. [＋ 날짜]로 대상별 일정을 넣으세요.');
    }, '추가');
  },
  ysRow(el) { const r = ypD().rows.find(x => x.id === el.dataset.id); if (!r) return; ask('연수 고치기', [{ k: 'name', label: '연수 이름', val: r.name, req: 1 }, { k: 'rule', label: '기준·메모', val: r.rule || '' }, { k: 'dept', label: '주관 부서', val: r.dept || '' }], o => { r.name = o.name.trim(); r.rule = (o.rule || '').trim(); r.dept = (o.dept || '').trim(); commit(); }, '저장'); },
  ysAdd(el) {
    const r = ypD().rows.find(x => x.id === el.dataset.id); if (!r) return; const t0 = el.dataset.t || 't';
    ask(`${r.name} · 일정 넣기`, [{ k: 't', label: '대상', type: 'select', opts: YS_T.map(x => x[1]), val: ysTName(t0) }, { k: 'd', label: '날짜 (학기는 날짜로 자동: 3~8월 1학기)', type: 'date' }, { k: 'm', label: '메모 (예: 5교시, 강사, 동영상)', val: '' }, { k: 'n', label: '참석 인원 (숫자만)', type: 'number' }, { k: 'st', label: '상태', type: 'select', opts: ['예정', '실시 완료'], val: '예정' }], o => {
      const t = (YS_T.find(x => x[1] === o.t) || YS_T[0])[0]; let k = ysSemOf(o.d) + t; r.cells = r.cells || {};
      if (r.cells[k] && r.cells[k].d && o.d) { const k2 = (k[0] === '1' ? '2' : '1') + t; if (!r.cells[k2]) k = k2; else if (!confirm(`${ysTName(t)} ${k[0]}학기 일정(${md(r.cells[k].d)})이 이미 있습니다. 바꿀까요?`)) return; }
      r.cells[k] = { d: o.d || '', t: (o.m || '').trim(), n: o.n ? +o.n : 0, ok: o.st === '실시 완료' }; commit();
    }, '저장');
  },
  ysDone(el) { const r = ypD().rows.find(x => x.id === el.dataset.id), c = r && (r.cells || {})[el.dataset.k]; if (c) { c.ok = true; commit(); toast('실시 완료! 참석 인원은 일정을 눌러 적을 수 있습니다.'); } },
  ysDo(el) {
    const it = ysMy().items.find(x => x.id === el.dataset.id); if (!it) return; const s = ysStat(it), dh = s.need ? Math.max(1, s.need - s.h) : 1;
    ask(`${it.name} · 이수 기록`, [{ k: 'd', label: '이수일', type: 'date', val: today() }, { k: 'h', label: '이수 시간', type: 'number', val: dh }, { k: 'no', label: '이수번호 (선택)', val: '' }, { k: 'memo', label: '과정명·기관 (선택)', val: '' }, { k: 'tr', label: '「연수」 이수 시간 합계에도 넣기', type: 'select', opts: ['넣기', '안 넣기'], val: '넣기' }], o => {
      const h = +o.h || 0; it.logs.push({ id: uid(), d: o.d || today(), h, no: (o.no || '').trim(), memo: (o.memo || '').trim() });
      if (o.tr === '넣기' && Array.isArray(S.training)) S.training.push({ id: uid(), title: it.name + (o.memo ? ' — ' + o.memo.trim() : ''), type: '필수', hours: h, due: '', done: true, doneDate: o.d || today(), certNo: (o.no || '').trim() });
      commit(); toast(ysStat(it).ok ? `「${it.name}」 이수 완료!` : `기록했습니다. ${ysStat(it).need - ysStat(it).h}시간 더 들으면 완료됩니다.`);
    }, '기록');
  },
  ysLogDel(el) { const it = ysMy().items.find(x => x.id === el.dataset.id); if (!it) return; sure('이 이수 기록을 지울까요?', () => { it.logs = it.logs.filter(l => l.id !== el.dataset.l); commit(); }); },
  ysMeAdd() { ysMeForm(null); },
  ysMeEdit(el) { ysMeForm(ysMy().items.find(x => x.id === el.dataset.id)); },
  ysMeDel(el) { const M = ysMy(), it = M.items.find(x => x.id === el.dataset.id); if (!it) return; sure(`「${it.name}」을(를) 목록에서 지울까요? 이수 기록도 함께 지워집니다.`, () => { M.items = M.items.filter(x => x !== it); commit(); }); },
  ysMePre() { const M = ysMy(), have = new Set(M.items.map(i => i.name)), add = YS_PRE.filter(p => !have.has(p[0])); if (!add.length) { toast('기본 목록이 모두 들어 있습니다.'); return; } add.forEach(p => M.items.push({ id: uid(), name: p[0], cyc: p[1], need: p[2], law: p[3], logs: [] })); commit(); toast(`${add.length}개를 다시 넣었습니다.`); },
  ysMeCsv() {
    const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"', head = ['연수', '주기', '필요 시간', '근거', '상태', '기간 내 이수 시간', '이수 기록'];
    const rows = ysMy().items.map(it => { const s = ysStat(it); return [it.name, (+it.cyc || 1) === 1 ? '매년' : it.cyc + '년', s.need || '1회', it.law || '', s.ok ? '완료' : s.part ? '진행 중' : '미이수', s.h, it.logs.map(l => `${l.d} ${l.h}시간${l.no ? ' ' + l.no : ''}`).join(' / ')]; });
    download(`내필수연수_${ysNowY()}.csv`, '\ufeff' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); toast('엑셀로 열 수 있는 파일을 받았습니다.');
  }
});
function ysMeForm(it) {
  const C = ['매년', '2년마다', '3년마다', '4년마다', '5년마다'];
  ask(it ? '필수연수 고치기' : '필수연수 추가', [{ k: 'name', label: '연수 이름', req: 1, val: it ? it.name : '', ph: '예: 통일교육' }, { k: 'cyc', label: '주기', type: 'select', opts: C, val: C[(it ? +it.cyc || 1 : 1) - 1] || '매년' }, { k: 'need', label: '필요 시간 (0이면 1회 이수로 완료)', type: 'number', val: it ? it.need || 0 : 0 }, { k: 'law', label: '근거·메모 (선택)', val: it ? it.law || '' : '' }], o => {
    const v = { name: o.name.trim(), cyc: C.indexOf(o.cyc) + 1 || 1, need: Math.max(0, +o.need || 0), law: (o.law || '').trim() };
    if (it) Object.assign(it, v); else ysMy().items.push(Object.assign({ id: uid(), logs: [] }, v)); commit();
  }, '저장');
}
document.addEventListener('change', e => { if (e.target && e.target.id === 'ysBase') { ysMy().base = e.target.value === 's' ? 's' : 'y'; commit(); } });

/* ---------- 오늘 화면: 기간 끝 75일 안인데 못 들은 필수연수 ---------- */
const ysInject = () => {
  const main = document.querySelector('#app main'); if (!main || !S.setup) return; const ex = main.querySelector('.ystoday'); if (ex) ex.remove();
  const isT = /^#\/(today)?$/.test(location.hash) || !location.hash; if (!isT || (S.navHide || []).includes('yp') || !S.myreq) return;
  const left = dd(ysEnd()); if (left === null || left > 75) return; const L = ysMy().items.filter(it => !ysStat(it).ok); if (!L.length) return;
  const d = document.createElement('div'); d.className = 'hpcard ystoday'; d.innerHTML = `<b>✅ 내 필수연수 ${L.length}개 남음</b> <span class="mu">${ysYLab(ysNowY())} 마감까지 ${left}일</span> <a class="btn sm" href="#/yp" data-act="ysGoMe">체크리스트 ▶</a><div class="mu">${L.slice(0, 5).map(it => esc(it.name.replace(/\s*\(.*\)$/, ''))).join(' · ')}${L.length > 5 ? ' 외' : ''}</div>`;
  const a = main.querySelector('.yptoday') || main.querySelector('.cmtoday') || main.querySelector('.hpcard') || main.querySelector('.cheer'); if (a) a.after(d); else main.prepend(d);
};
A.ysGoMe = () => { YS_TAB = 'me'; location.hash = '#/yp'; TF.render(); };
const _ysR = TF.render; TF.render = function () { const v = _ysR.apply(this, arguments); try { ysInject(); } catch (e) { } return v; };
(function () { const app = document.getElementById('app'); if (!app) return; let t = 0; new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = 0; try { ysInject(); } catch (e) { } }, 0); }).observe(app, { childList: true }); })();

/* ---------- 꿈송이 검색 ---------- */
const _ysBc = buildChunks;
buildChunks = function () {
  const out = _ysBc.apply(this, arguments);
  if (S.myreq) ysMy().items.forEach(it => { const s = ysStat(it); out.push({ type: 'training', src: `내 필수연수 · ${it.name}`, text: `${it.name} ${(+it.cyc || 1) === 1 ? '매년' : it.cyc + '년마다'} ${s.need ? s.need + '시간' : '1회'} ${it.law || ''} ${s.ok ? '이수 완료' : s.part ? `${s.h}시간 들음, ${s.need - s.h}시간 남음` : '아직 이수 안 함'} 이수 기록: ${it.logs.map(l => `${l.d} ${l.h}시간 ${l.no || ''}`).join(', ') || '없음'}`, ref: '#/yp' }); });
  return out;
};
if (typeof ORD_NAV !== 'undefined') ORD_NAV.forEach(x => { if (x[0] === 'yp') x[1] = '연수 관리'; });
