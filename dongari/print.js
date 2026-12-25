/* 동아리줍줍: 인쇄물과 엑셀. 학교 서식에 맞추려면 docLog, docAtt, docRes, docStu 를 고친다. */
const TY = { c: '창체', z: '자율' }, RAS = { R: 'R 독서', A: 'A 예술', S: 'S 스포츠' };
const signT = () => { const a = (T.meta.cfg?.sign || '').split(',').map(x => x.trim()).filter(Boolean); return a.length ? `<table class="sg"><tr>${a.map(x => `<th>${E(x)}</th>`).join('')}</tr><tr>${a.map(() => '<td></td>').join('')}</tr></table>` : ''; };
function docLog(c, x, im = []) {
  const M = memOn(c, x), w = k => M.filter(m => atOf(x, m.id) === k).map(m => m.name), t = x.s?.t || {}, ab = w(1).length;
  const at = [`재적 ${M.length}명, 출석 ${M.length - ab}명`, ab ? `결석 ${ab}명 (${w(1).join(', ')})` : '', w(2).length ? `지각 ${w(2).length}명 (${w(2).join(', ')})` : '', w(3).length ? `공결 ${w(3).length}명 (${w(3).join(', ')})` : ''].filter(Boolean).join('\n');
  return `<section class="doc">${signT()}<h4>${c.type === 'z' ? '자율동아리' : '동아리'} 활동일지</h4><table><tr><th style="width:24mm">동아리</th><td>${E(c.name)}</td><th style="width:24mm">지도교사</th><td style="width:44mm">${E(c.tea)}</td></tr><tr><th>일시</th><td>${dL(x.d)} ${E(x.p)}</td><th>장소</th><td>${E(x.place || c.place)}</td></tr><tr><th>출결</th><td colspan="3">${E(at)}</td></tr><tr><th>활동 내용</th><td colspan="3" style="height:62mm">${E(bodyOf(c, x))}</td></tr><tr><th>학생 소감</th><td colspan="3" style="height:44mm">${E(feelOf(c, x))}</td></tr>${x.s?.r?.next ? `<tr><th>다음 활동</th><td colspan="3">${E(x.s.r.next)}</td></tr>` : ''}${im.length ? `<tr><th>활동 사진</th><td colspan="3" class="c">${im.map(u => `<img src="${u}" alt="활동 사진">`).join('')}</td></tr>` : ''}<tr><th>지도교사<br>확인</th><td colspan="3" class="c" style="text-align:right">${stOf(x) === 'done' ? `${t.on ? dL(t.on) + '&nbsp;&nbsp;' : ''}${E(t.by || c.tea)} (확인)` : '확인 전'}</td></tr></table></section>`;
}
const hN = n => (Math.round(n * 10) / 10) + '시간';
function docAtt(c, L, title) {
  let out = ''; const M = sortM(c.mem.filter(m => L.some(x => inOn(m, x.d))));
  for (let i = 0; i < Math.max(1, L.length); i += 20) {
    const S = L.slice(i, i + 20), last = i + 20 >= L.length;
    out += `<section class="doc ${S.length > 9 ? 'land' : ''}">${i ? '' : signT()}<h4>${E(title)} 출석부</h4><p>${TY[c.type]}동아리 「${E(c.name)}」 · 지도교사 ${E(c.tea)}</p><table class="sm"><tr><th>학번</th><th>이름</th>${S.map(x => `<th>${dS(x.d)}<br>${hN(x.h)}${stOf(x) === 'done' ? '' : '<br>확인 전'}</th>`).join('')}${last ? '<th>출석</th><th>참여 시간</th>' : ''}</tr>${M.map(m => { const my = L.filter(x => inOn(m, x.d)), ok = my.filter(x => atOf(x, m.id) !== 1); return `<tr><td class="c">${m.no}</td><td class="c">${E(m.name)}</td>${S.map(x => `<td class="c">${inOn(m, x.d) ? MK[atOf(x, m.id)] : ''}</td>`).join('')}${last ? `<td class="c">${ok.length}/${my.length}</td><td class="c">${hN(ok.reduce((a, x) => a + x.h, 0))}</td>` : ''}</tr>`; }).join('')}</table><p>○ 출석 &nbsp; / 결석 &nbsp; △ 지각 &nbsp; 공 공결 &nbsp; 빈칸은 부원이 아니던 날</p></section>`;
  }
  return out;
}
function resData(c, L) {
  const r = c.rec || {}, fs = []; for (const x of [...L].reverse()) for (const e of picks(c, x)) if (e[1].b && fs.length < 6) fs.push(`· ${e[1].b} (${nameOf(c, e[0])})`);
  return { sum: r.sum || L.map(x => { const b = bodyOf(c, x).split('\n').filter(Boolean)[0]; return b ? `· ${dS(x.d)} ${b.replace(/^· /, '')}` : ''; }).filter(Boolean).join('\n'), feel: r.feel || fs.join('\n') };
}
function docRes(c, L, title) {
  const d = resData(c, L), M = c.mem.filter(m => L.some(x => inOn(m, x.d)));
  return `<section class="doc">${signT()}<h4>${E(title)} 운영 결과</h4><table><tr><th style="width:28mm">동아리</th><td>${E(c.name)} (${TY[c.type]})</td><th style="width:28mm">지도교사</th><td style="width:44mm">${E(c.tea)}</td></tr><tr><th>활동 기간</th><td>${L.length ? `${dL(L[0].d)} ~ ${dL(L[L.length - 1].d)}` : ''}</td><th>참여 학생</th><td>${M.length}명</td></tr><tr><th>활동 횟수</th><td>${L.length}회, ${hN(L.reduce((a, x) => a + x.h, 0))}</td><th>평균 출석률</th><td>${sumAt(c, L)}%</td></tr>${c.ras ? `<tr><th>영역</th><td colspan="3">${RAS[c.ras]}</td></tr>` : ''}<tr><th>주요 활동</th><td colspan="3" style="height:85mm">${E(d.sum)}</td></tr><tr><th>학생 소감</th><td colspan="3" style="height:55mm">${E(d.feel)}</td></tr>${c.intro ? `<tr><th>동아리 소개</th><td colspan="3">${E(introS(c))}</td></tr>` : ''}</table></section>`;
}
const introS = c => c.type === 'z' ? `(${c.name}: 자율동아리)${c.intro ? ' ' + c.intro : ''}` : c.intro;
const stuRows = (c, m, L) => L.filter(x => inOn(m, x.d)).map(x => { const e = T.ent[c.id]?.[x.id]?.[m.id] || {}; return [dS(x.d), AT[atOf(x, m.id)], e.a || (c.type === 'z' && atOf(x, m.id) !== 1 ? bodyOf(c, x) : ''), e.b || '', x.s?.t?.memo?.[m.id] || '']; });
const docStu = (c, m, L, title) => `<section class="doc"><h4>${E(title)} 학생별 활동 기록</h4><p>${m.no} ${E(m.name)} · ${TY[c.type]}동아리 「${E(c.name)}」${m.role ? ' · ' + E(m.role) : ''}</p><table class="sm"><tr><th style="width:14mm">날짜</th><th style="width:13mm">출결</th><th>한 일</th><th>활동 소감문</th><th>교사 메모</th></tr>${stuRows(c, m, L).map(r => `<tr>${r.map((v, i) => `<td${i < 2 ? ' class="c"' : ''}>${E(v)}</td>`).join('')}</tr>`).join('')}</table></section>`;
const docQR = c => `<section class="doc" style="text-align:center"><h4 style="margin-top:14mm;font-size:30pt">${E(c.name)}</h4><p style="font-size:15pt">${TY[c.type]}동아리 활동 기록</p><div class="qr">${qrSVG(clubURL(c))}</div><p style="font-size:14pt;line-height:1.9;margin-top:8mm">1. 카메라로 QR을 찍습니다.<br>2. 학번을 넣고 개인번호 네 자리를 정합니다.<br>3. 활동한 날 한 줄씩 씁니다.</p><p>개인번호를 잊으면 지도 선생님께 말하세요.</p></section>`;
async function pics(c, x) { if (!x.s?.t?.ph) return []; const r = await req('GET', `${c.id}/${x.id}`, undefined, true) || {}, o = []; for (const k of Object.keys(r).sort()) { const v = await decOr(T.K, r[k], null); if (v) o.push({ k, u: v.u }); } return o; }
async function docsFor(c, kind, tm, onlyDone) {
  if (!T.ses[c.id]) await loadSes(c.id); if (!T.ent[c.id]) await loadEnt(c.id);
  const L = sesOf(c.id).filter(x => due(x) && (!tm || term(x.d) === tm)), title = `${T.meta.yr}학년도${tm ? ` ${tm}학기` : ''}`;
  if (!L.length) return '';
  if (kind === 'log') { let h = ''; for (const x of L) if (!onlyDone || stOf(x) === 'done') h += docLog(c, x, (await pics(c, x)).map(p => p.u)); return h; }
  if (kind === 'att') return docAtt(c, L, title);
  if (kind === 'res') return docRes(c, L, title);
  return sortM(c.mem.filter(m => L.some(x => inOn(m, x.d)))).map(m => docStu(c, m, L, title)).join('');
}
let oldT = '';
function openPV(html, title) {
  if (!html) { toast('그 기간에 출력할 활동이 없습니다.'); return; }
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
async function xls(clubs, tm, name) {
  const A = [], G = [], S = [], N = [], R = [];
  for (const c of clubs) {
    if (!T.ses[c.id]) await loadSes(c.id); if (!T.ent[c.id]) await loadEnt(c.id);
    const L = sesOf(c.id).filter(x => due(x) && (!tm || term(x.d) === tm));
    for (const m of sortM([...c.mem])) { const [g, k, n] = noP(m.no), my = L.filter(x => inOn(m, x.d)), ok = my.filter(x => atOf(x, m.id) !== 1); if (!m.to) N.push([c.name, g, k, n, m.name]); if (my.length) A.push([TY[c.type], c.name, m.no, m.name, m.role || '', my.length, ok.length, my.length - ok.length, my.filter(x => atOf(x, m.id) === 2).length, Math.round(ok.reduce((a, x) => a + x.h, 0) * 10) / 10, my.map(x => dS(x.d) + MK[atOf(x, m.id)]).join(' ')]); for (const r of stuRows(c, m, L)) S.push([TY[c.type], c.name, m.no, m.name, ...r]); }
    for (const x of L) G.push([TY[c.type], c.name, c.tea, x.d, x.p, x.h, x.place || c.place, bodyOf(c, x), feelOf(c, x), { done: '확인 완료', sent: '확인 요청', ret: '돌려보냄' }[stOf(x)] || '작성 중']);
    R.push([c.tea, TY[c.type], c.name, c.mem.filter(m => !m.to).length, L.length, Math.round(L.reduce((a, x) => a + x.h, 0) * 10) / 10, L.length ? sumAt(c, L) : 0, RAS[c.ras] || '', introS(c)]);
  }
  const sh = [{ name: '동아리명단', cols: [22, 8, 8, 8, 12], title: '동아리 명단 (생기발랄에 그대로 붙여넣기)', rows: [['동아리', '학년', '반', '번호', '이름'], ...N] },
  { name: '출석', cols: [8, 20, 9, 10, 9, 9, 9, 9, 9, 10, 60], title: '학생별 출석', rows: [['종류', '동아리', '학번', '이름', '역할', '활동일', '출석', '결석', '지각', '시간', '날짜별'], ...A] },
  { name: '활동일지', cols: [8, 20, 10, 12, 12, 8, 14, 60, 60, 11], title: '활동일지', rows: [['종류', '동아리', '지도교사', '날짜', '시간대', '시간', '장소', '활동 내용', '학생 소감', '상태'], ...G] },
  { name: '학생별기록', cols: [8, 20, 9, 10, 9, 8, 50, 50, 40], title: '학생별 활동 기록', rows: [['종류', '동아리', '학번', '이름', '날짜', '출결', '한 일', '활동 소감문', '교사 메모'], ...S] },
  { name: '지도현황', cols: [12, 8, 22, 9, 9, 9, 10, 12, 44], title: '지도교사별 운영 현황', rows: [['지도교사', '종류', '동아리', '부원', '횟수', '시간', '출석률(%)', '영역', '동아리 소개'], ...R] }];
  save(makeXlsx(sh), name + '.xlsx');
}
