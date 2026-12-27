/* 동아리줍줍: 인쇄물과 엑셀. 학교 서식에 맞추려면 doc 으로 시작하는 함수를 고친다. */
const RAS = { R: 'R 독서', A: 'A 예술', S: 'S 스포츠' };
const signT = () => { const a = cfg().sign.split(',').map(x => x.trim()).filter(Boolean); return a.length ? `<table class="sg"><tr>${a.map(x => `<th>${E(x)}</th>`).join('')}</tr><tr>${a.map(() => '<td></td>').join('')}</tr></table>` : ''; };
const leadN = c => c.mem.filter(m => m.role === '회장' && !m.to).map(m => `${m.no} ${m.name}`).join(', ');
const hN = n => hr1(n) + '시간', done = c => sesOf(c.id).filter(x => stOf(x) === 'done');
function docLog(c, x, im = []) {
  const M = memOn(c, x), r = x.s?.r || {}, w = k => M.filter(m => atOf(x, m.id) === k).map(m => m.name), ab = w(1).length, ex = w(3).length;
  const at = [`재적 ${M.length}명, 참석 ${M.length - ab - ex}명`, ab ? `결석 ${ab}명 (${w(1).join(', ')})` : '', w(2).length ? `지각 ${w(2).length}명 (${w(2).join(', ')})` : '', ex ? `공결 ${ex}명 (${w(3).join(', ')})` : ''].filter(Boolean).join('\n');
  return `<section class="doc">${signT()}<h4>자율동아리 활동일지</h4><table><tr><th style="width:24mm">동아리</th><td>${E(c.name)}</td><th style="width:24mm">담당교사</th><td style="width:44mm">${E(c.tea)}</td></tr><tr><th>일시</th><td>${dL(x.d)} ${E(x.p)} (${hN(x.h)})</td><th>장소</th><td>${E(x.place || c.place)}</td></tr><tr><th>출결</th><td colspan="3">${E(at)}</td></tr><tr><th>활동 내용</th><td colspan="3" style="height:${im.length ? 54 : 78}mm">${E(r.body)}</td></tr><tr><th>소감</th><td colspan="3" style="height:30mm">${E(r.feel)}</td></tr><tr><th>다음 활동</th><td colspan="3">${E(r.next)}</td></tr>${im.length ? `<tr><th>활동 사진</th><td colspan="3" class="c">${im.map(u => `<img src="${u}" alt="활동 사진">`).join('')}</td></tr>` : ''}<tr><th>담당교사<br>확인</th><td colspan="3" class="c" style="text-align:right">${stOf(x) === 'done' ? `${r.im ? '임장 지도함&nbsp;&nbsp;' : ''}${r.on ? dL(r.on) : ''}&nbsp;&nbsp;${E(r.by)} (확인)` : '확인 전'}</td></tr></table></section>`;
}
function docAtt(c, L, title) {
  let out = ''; const g = cfg(), M = sortM(c.mem.filter(m => L.some(x => inOn(m, x.d))));
  for (let i = 0; i < L.length; i += 20) {
    const S = L.slice(i, i + 20), last = i + 20 >= L.length;
    out += `<section class="doc ${S.length > 8 ? 'land' : ''}">${i ? '' : signT()}<h4>${E(title)} 자율동아리 출석부</h4><p>「${E(c.name)}」 · 담당교사 ${E(c.tea)}</p><table class="sm"><tr><th>학번</th><th>이름</th>${S.map(x => `<th>${dS(x.d)}<br>${hN(x.h)}${stOf(x) === 'done' ? '' : '<br>확인 전'}</th>`).join('')}${last ? '<th>출석</th><th>출석률</th><th>시간</th>' : ''}</tr>${M.map(m => { const t = tally(m, L, g); return `<tr><td class="c">${m.no}</td><td class="c">${E(m.name)}</td>${S.map(x => `<td class="c">${inOn(m, x.d) ? MK[atOf(x, m.id)] : ''}</td>`).join('')}${last ? `<td class="c">${t.ok}/${t.den}</td><td class="c">${hr1(t.rate)}%</td><td class="c">${hN(t.h)}</td>` : ''}</tr>`; }).join('')}</table><p>○ 출석 &nbsp; / 결석 &nbsp; △ 지각 &nbsp; 공 공결 &nbsp; 빈칸은 부원이 아니던 날</p></section>`;
  }
  return out;
}
const docPlan = c => { const M = sortM(c.mem.filter(m => !m.to)); return `<section class="doc">${signT()}<h4>${T.meta.yr}학년도 자율동아리 운영계획서</h4><table><tr><th style="width:26mm">동아리</th><td>${E(c.name)}${c.ras ? ` (${RAS[c.ras]})` : ''}</td><th style="width:26mm">담당교사</th><td style="width:44mm">${E(c.tea)}</td></tr><tr><th>회장</th><td>${E(leadN(c))}</td><th>구성 인원</th><td>${M.length}명</td></tr><tr><th>활동 시간</th><td>${E(c.when)}</td><th>장소</th><td>${E(c.place)}</td></tr><tr><th>활동 목적과<br>내용</th><td colspan="3" style="height:40mm">${E(c.plan)}</td></tr>${MON.filter(m => c.mon?.[m]).map((m, i, a) => `<tr>${i ? '' : `<th rowspan="${a.length}">월별<br>활동 계획</th>`}<td colspan="3">${m}월: ${E(c.mon[m])}</td></tr>`).join('')}<tr><th>부원</th><td colspan="3">${M.map(m => `${m.no} ${E(m.name)}`).join(', ')}</td></tr><tr><th>학교장 승인</th><td colspan="3">${c.ok ? dL(c.ok) : ''}</td></tr></table></section>`; };
const resData = (c, L) => ({ sum: c.rec?.sum || L.map(x => { const b = (x.s.r?.body || '').split('\n').filter(Boolean)[0]; return b ? `· ${dS(x.d)} ${b}` : ''; }).filter(Boolean).join('\n'), feel: c.rec?.feel || L.map(x => x.s.r?.feel).filter(Boolean).slice(-6).map(v => '· ' + v.replace(/\n/g, ' ')).join('\n') });
const avg = (c, L) => { const g = cfg(), A = c.mem.map(m => tally(m, L, g)).filter(t => t.den), n = A.reduce((a, t) => a + t.den, 0); return n ? hr1(A.reduce((a, t) => a + t.ok, 0) / n * 100) : 0; };
function docRes(c, L, title) {
  const d = resData(c, L), h = L.reduce((a, x) => a + x.h, 0), im = L.filter(x => x.s.r?.im);
  return `<section class="doc">${signT()}<h4>${E(title)} 자율동아리 운영 결과</h4><table><tr><th style="width:28mm">동아리</th><td>${E(c.name)}${c.ras ? ` (${RAS[c.ras]})` : ''}</td><th style="width:28mm">담당교사</th><td style="width:44mm">${E(c.tea)}</td></tr><tr><th>활동 기간</th><td>${dL(L[0].d)} ~ ${dL(L[L.length - 1].d)}</td><th>참여 학생</th><td>${c.mem.filter(m => L.some(x => inOn(m, x.d))).length}명</td></tr><tr><th>활동 횟수</th><td>${L.length}회, ${hN(h)}</td><th>평균 출석률</th><td>${avg(c, L)}%</td></tr><tr><th>임장 지도</th><td>${im.length}회, ${hN(im.reduce((a, x) => a + x.h, 0))}</td><th>회장</th><td>${E(leadN(c))}</td></tr><tr><th>주요 활동</th><td colspan="3" style="height:85mm">${E(d.sum)}</td></tr><tr><th>소감</th><td colspan="3" style="height:48mm">${E(d.feel)}</td></tr><tr><th>생기부 소개</th><td colspan="3">${E(introS(c))}</td></tr></table></section>`;
}
/* 전체 운영 현황표 */
function docAll(C, tm, title) {
  const R = C.map(c => [c, done(c).filter(x => !tm || term(x.d) === tm)]);
  return `<section class="doc land">${signT()}<h4>${E(title)} 자율동아리 운영 현황</h4><table class="sm"><tr><th>번호</th><th>동아리</th><th>영역</th><th>담당교사</th><th>회장</th><th>인원</th><th>횟수</th><th>시간</th><th>임장</th><th>출석률</th><th>생기부 소개</th></tr>${R.map(([c, L], i) => `<tr><td class="c">${i + 1}</td><td>${E(c.name)}</td><td class="c">${c.ras || ''}</td><td class="c">${E(c.tea)}</td><td class="c">${E(leadN(c))}</td><td class="c">${c.mem.filter(m => !m.to).length}</td><td class="c">${L.length}</td><td class="c">${hr1(L.reduce((a, x) => a + x.h, 0))}</td><td class="c">${L.filter(x => x.s.r?.im).length}</td><td class="c">${L.length ? avg(c, L) + '%' : ''}</td><td>${E(introS(c))}</td></tr>`).join('')}<tr><th colspan="5">합계</th><td class="c">${R.reduce((a, [c]) => a + c.mem.filter(m => !m.to).length, 0)}</td><td class="c">${R.reduce((a, [, L]) => a + L.length, 0)}</td><td class="c">${hr1(R.reduce((a, [, L]) => a + L.reduce((p, x) => p + x.h, 0), 0))}</td><td class="c">${R.reduce((a, [, L]) => a + L.filter(x => x.s.r?.im).length, 0)}</td><td colspan="2"></td></tr></table><p>담당교사가 확인한 활동만 셌습니다. 두 동아리에 든 학생은 인원 합계에 각각 들어갑니다.</p></section>`;
}
const ruleS = () => { const g = cfg(); return `출석률 ${g.rate}% 이상${g.hr ? `, ${g.hr}시간 이상` : ''}. 공결은 ${g.ex === 'in' ? '출석으로 인정' : '계산에서 제외'}. 지각은 ${g.late ? `${g.late}번이면 결석 1번` : '출석으로 인정'}.`; };
/* 생기부 입력 대상 명단, 학년별 한 장 */
function docSg(A) {
  const Y = A.filter(r => r.s === 'y').sort((a, b) => a.m.no.localeCompare(b.m.no)); let o = '';
  for (const g of [...new Set(Y.map(r => noP(r.m.no)[0]))]) { const L = Y.filter(r => noP(r.m.no)[0] === g); for (let i = 0; i < L.length; i += 26) o += `<section class="doc">${i ? '' : signT()}<h4>${T.meta.yr}학년도 자율동아리 생기부 입력 대상 (${g}학년)</h4><p>학교 기준: ${E(ruleS())}${cfg().com ? ` 학업성적관리위원회 ${dL(cfg().com)} 심의.` : ''}</p><table class="sm"><tr><th>반</th><th>번호</th><th>이름</th><th>입력 내용</th><th>출석률</th><th>시간</th></tr>${L.slice(i, i + 26).map(r => `<tr><td class="c">${noP(r.m.no)[1]}</td><td class="c">${noP(r.m.no)[2]}</td><td class="c">${E(r.m.name)}</td><td>${E(introS(r.c))}</td><td class="c">${hr1(r.rate)}%</td><td class="c">${hN(r.h)}</td></tr>`).join('')}</table></section>`; }
  return o;
}
async function docsFor(c, kind, tm) {
  if (!T.ses[c.id]) await loadSes(c.id); if (kind === 'plan') return docPlan(c);
  const L = done(c).filter(x => !tm || term(x.d) === tm), title = `${T.meta.yr}학년도${tm ? ` ${tm}학기` : ''}`; if (!L.length) return '';
  if (kind === 'log') { let h = ''; for (const x of L) h += docLog(c, x, (await pics(c.id, c.key, x)).map(p => p.u)); return h; }
  return kind === 'att' ? docAtt(c, L, title) : docRes(c, L, title);
}
let oldT = '';
function openPV(html, title) {
  if (!html) { toast('출력할 내용이 없습니다. 담당교사가 확인한 활동만 나옵니다.'); return; }
  const p = $('#pv'); p.innerHTML = `<div class="pvb"><span>${E(title)}</span><button class="b p" data-a="pvPrint">인쇄 · PDF 저장</button><button class="b" data-a="pvCopy">한글에 붙이기용 복사</button><button class="b" data-a="pvClose">닫기</button></div>${html}`; p.hidden = false; p.scrollTop = 0; $('#app').hidden = true; oldT = document.title; document.title = title; history.pushState({ pv: 1 }, '');
}
function closePV() { if ($('#pv').hidden) return false; $('#pv').hidden = true; $('#pv').innerHTML = ''; $('#app').hidden = false; document.title = oldT; return true; }
ACT.pvPrint = async () => { await Promise.all([...document.querySelectorAll('#pv img')].map(i => i.decode?.().catch(() => { }))); window.print(); };
ACT.pvClose = async () => history.back();
ACT.pvCopy = async () => {
  const h = [...document.querySelectorAll('#pv .doc')].map(d => { const n = d.cloneNode(true); n.querySelectorAll('table').forEach(t => { t.setAttribute('border', '1'); t.style.cssText = 'border-collapse:collapse;width:100%'; }); n.querySelectorAll('th,td').forEach(t => { t.style.cssText += ';border:1px solid #000;padding:4px 6px;font-size:10pt;' + (t.tagName === 'TH' ? 'background:#f0f0f0;text-align:center' : ''); t.innerHTML = t.innerHTML.replace(/\n/g, '<br>'); }); n.querySelectorAll('h4').forEach(t => t.outerHTML = `<p style="text-align:center;font-size:18pt"><b>${t.innerHTML}</b></p>`); return n.innerHTML; }).join('<br>');
  const tx = [...document.querySelectorAll('#pv .doc')].map(d => d.innerText).join('\n\n');
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([tx], { type: 'text/plain' }) })]); toast('복사했습니다. 한글에서 붙여넣기(원본 형식 유지)를 누르세요.'); } catch { toast('이 브라우저는 표 복사가 막혀 있습니다. 크롬이나 웨일에서 열어 주세요.'); }
};
/* ---------- 엑셀 ---------- */
function xls(C, tm, name) {
  const g = cfg(), all = judgeAll(), S = [], A = [], G = [], R = [], N = [];
  for (const r of all.filter(r => C.includes(r.c)).sort((a, b) => a.m.no.localeCompare(b.m.no))) S.push([...noP(r.m.no), r.m.name, r.c.name, SN[r.s][0], r.why, hr1(r.rate), r.h, introS(r.c)]);
  for (const c of C) {
    const L = done(c).filter(x => !tm || term(x.d) === tm);
    for (const m of sortM([...c.mem])) { const [y, k, n] = noP(m.no), t = tally(m, L, g); if (!m.to) N.push([c.name, y, k, n, m.name]); if (t.my) A.push([c.name, m.no, m.name, m.role || '', t.my, ...t.N, hr1(t.rate), t.h, L.filter(x => inOn(m, x.d)).map(x => dS(x.d) + MK[atOf(x, m.id)]).join(' ')]); }
    for (const x of sesOf(c.id).filter(x => !tm || term(x.d) === tm)) G.push([c.name, c.tea, x.d, x.p, x.h, x.place || c.place, x.s.r?.body || '', x.s.r?.feel || '', x.s.r?.im ? '예' : '', { done: '확인 완료', sent: '확인할 차례', ret: '돌려보냄' }[stOf(x)] || '회장 작성 중']);
    const im = L.filter(x => x.s.r?.im); R.push([c.name, RAS[c.ras] || '', c.tea, leadN(c), c.mem.filter(m => !m.to).length, L.length, hr1(L.reduce((a, x) => a + x.h, 0)), im.length, hr1(im.reduce((a, x) => a + x.h, 0)), avg(c, L), c.ok || '', introS(c)]);
  }
  save(makeXlsx([{ name: '생기부입력대상', cols: [7, 7, 7, 11, 20, 14, 30, 11, 9, 46], title: `생기부 입력 대상 (${ruleS()})`, rows: [['학년', '반', '번호', '이름', '동아리', '판정', '까닭', '출석률(%)', '시간', '입력 내용'], ...S] },
  { name: '출결', cols: [20, 9, 11, 9, 9, 8, 8, 8, 8, 11, 9, 60], title: '학생별 출결 (담당교사가 확인한 활동만)', rows: [['동아리', '학번', '이름', '역할', '활동일', '출석', '결석', '지각', '공결', '출석률(%)', '시간', '날짜별'], ...A] },
  { name: '활동일지', cols: [20, 11, 12, 14, 8, 14, 60, 46, 8, 13], title: '활동일지', rows: [['동아리', '담당교사', '날짜', '시간대', '시간', '장소', '활동 내용', '소감', '임장', '상태'], ...G] },
  { name: '운영현황', cols: [20, 12, 11, 16, 8, 8, 8, 10, 10, 10, 12, 46], title: '동아리별 운영 현황', rows: [['동아리', '영역', '담당교사', '회장', '부원', '횟수', '시간', '임장 횟수', '임장 시간', '출석률(%)', '학교장 승인', '생기부 소개'], ...R] },
  { name: '동아리명단', cols: [22, 8, 8, 8, 12], title: '동아리 명단 (생기발랄에 그대로 붙여넣기)', rows: [['동아리', '학년', '반', '번호', '이름'], ...N] }]), name + '.xlsx');
}
