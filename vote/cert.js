/* 학급 선거 앱 · 당선증 꾸미기 (직인, 발급자, 문구, 디자인). 설정과 직인 그림은 이 기기에만 저장합니다 */
'use strict';
const DESIGNS = { gold: '금테 정장', navy: '남색 띠', kkum: '꿈송이' };
const schoolYear = t => { const d = new Date(t); return d.getFullYear() - (d.getMonth() < 2 ? 1 : 0); };
const BODY = '위 {대상}은 {선거}에서\n{자리}(으)로 당선되었기에\n이 당선증을 수여합니다.';
/* 받침에 맞춰 조사를 고릅니다 */
const josa = (s, t) => t.replace(/\{자리\}\(으\)로/g, () => { const c = s.charCodeAt(s.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return s + (j && j !== 8 ? '으로' : '로'); }).replace(/\{자리\}/g, s);
function certOf(H) {
  const o = LS.get('cert', {}), m = new Date(H.at).getMonth();
  return { design: o.design || 'gold', who: o.who || (H.sch ? 'head' : 'teacher'), signer: o.signer || '', custom: o.custom || '', body: o.body || BODY, seal: o.seal || '', mark: o.mark ?? true,
    term: H.term ?? `${schoolYear(H.at)}학년도 ${m >= 2 && m < 8 ? 1 : 2}학기`, no: H.no ?? `${schoolYear(H.at)}-` };
}
function issuer(H, c) {
  if (c.who === 'head') return `${H.sch ? H.sch.replace(/장$/, '') + '장' : '학교장'}${c.signer ? '  ' + c.signer : ''}`;
  if (c.who === 'custom') return `${c.custom || '선거관리위원장'}${c.signer ? '  ' + c.signer : ''}`;
  return `${H.kind === 'class' || !H.kind ? `${H.sch ? H.sch + ' ' : ''}${H.ti} 담임` : '담당 교사'}${H.tn ? '  ' + H.tn : ''}`;
}
const medal = '<svg viewBox="0 0 100 100"><path d="M36 58 24 96l15-7 9 10 8-38zM64 58l12 38-15-7-9 10-8-38z" fill="#b3261e"/><circle cx="50" cy="40" r="34" fill="#d8b25a"/><circle cx="50" cy="40" r="26" fill="#f4dd9a"/><path d="M50 21l5.6 12 13 1.6-9.6 9 2.6 13L50 50l-11.600 6.600 2.6-13-9.600-9 13-1.600z" fill="#a87b22"/></svg>';
function awardHTML(H, w, n, c = certOf(H)) {
  const body = josa(w[0], c.body.replace(/\{대상\}/g, H.who === 'adult' ? '사람' : '학생').replace(/\{선거\}/g, `${H.en || '학급 임원'} 선거`).replace(/\{이름\}/g, w[1])), no = c.no && /-$/.test(c.no) ? c.no + (n + 1) : c.no;
  const seal = c.seal ? `<img class="seal" src="${esc(c.seal)}" alt="직인">` : c.mark ? '<i class="ink">(직인)</i>' : '';
  return `<div class="a4 cert ${c.design}"><div class="f1"><div class="f2">
<p class="no">${no ? `제 ${esc(no)} 호` : '&nbsp;'}</p><div class="top">${c.design === 'kkum' ? '<img src="kkum.png" alt="">' : medal}</div>
<div class="h"><h1>당 선 증</h1></div><div class="rule"></div>
<div class="who"><p class="cls">${esc(H.ti)}</p><p class="name">${esc(w[1])}</p></div>
<p class="txt">${esc(body).replace(/\n/g, '<br>')}</p>${c.term ? `<p class="term">임기 : ${esc(c.term)}</p>` : ''}
<div class="sp"></div><p class="date">${kdate(H.at)}</p><p class="by"><span>${esc(issuer(H, c))}${seal}</span></p></div></div></div>`;
}
/* 직인 사진의 흰 바탕을 지웁니다 */
async function sealFrom(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 360 / Math.max(img.width, img.height)), cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); g.drawImage(img, 0, 0, cv.width, cv.height);
  const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const max = Math.max(p[i], p[i + 1], p[i + 2]), min = Math.min(p[i], p[i + 1], p[i + 2]); if (min > 170 && max - min < 45) p[i + 3] = 0; else if (min > 140 && max - min < 45) p[i + 3] = Math.min(p[i + 3], (170 - min) * 8); }
  g.putImageData(d, 0, 0); return cv.toDataURL('image/png');
}
async function certEditor(H, saveH) {
  let c = certOf(H);
  const radio = (n, v, t) => `<label class="pill"><input type="radio" name="${n}" value="${v}" ${c[n] === v ? 'checked' : ''}><span>${t}</span></label>`;
  await box(`<div class="ce"><form><h2>당선증 꾸미기</h2>
<p class="lg">디자인</p><div class="pills">${Object.entries(DESIGNS).map(([k, v]) => radio('design', k, v)).join('')}</div>
<p class="lg">주는 사람</p><div class="pills">${radio('who', 'head', '학교장')}${radio('who', 'teacher', H.kind === 'class' || !H.kind ? '담임' : '담당 교사')}${radio('who', 'custom', '직접 쓰기')}</div>
<label class="f" data-w="custom">직함<input name="custom" maxlength="24" value="${esc(c.custom)}" placeholder="예: 학생자치선거관리위원장"></label>
<label class="f" data-w="head custom">이름<input name="signer" maxlength="10" value="${esc(c.signer)}"></label>
<p class="lg">직인</p><div class="row"><label class="btn s">직인 그림 넣기<input type="file" accept="image/*" hidden></label><button type="button" class="btn s del2">직인 빼기</button></div>
<label class="ck"><input type="checkbox" name="mark" ${c.mark ? 'checked' : ''}>그림이 없으면 (직인) 자리 표시 (인쇄 후 직접 찍기)</label>
<p class="mu">직인 그림은 흰 바탕이 자동으로 지워지고, 이 기기에만 저장됩니다.</p>
<label class="f">임기<input name="term" maxlength="30" value="${esc(c.term)}"></label>
<label class="f">발급 번호 (끝이 - 이면 1, 2, 3이 붙습니다)<input name="no" maxlength="20" value="${esc(c.no)}"></label>
<label class="f">본문 ({대상} {선거} {자리} {이름}은 저절로 바뀝니다)<textarea name="body" rows="3" maxlength="140">${esc(c.body)}</textarea></label></form>
<div class="pv"><div class="pvb"></div><p class="mu cnt"></p></div></div>
<div class="row end"><button type="button" class="btn pri" data-o="pdf">PDF 저장</button><button type="button" class="btn" data-o="prt">인쇄</button><button class="btn" value="">닫기</button></div>`, d => {
    d.className = 'wide'; const f = $('form', d), pv = $('.pvb', d), draw = () => {
      $$('[data-w]', d).forEach(e => e.hidden = !e.dataset.w.includes(c.who)); $('.del2', d).hidden = !c.seal;
      pv.innerHTML = awardHTML(H, H.win[0], 0, c); pv.firstChild.style.transform = `scale(${pv.clientWidth / 794})`; $('.cnt', d).textContent = H.win.length > 1 ? `당선자 ${H.win.length}명의 당선증이 한 장씩 만들어집니다.` : '';
    };
    const keep = () => { LS.set('cert', { design: c.design, who: c.who, signer: c.signer, custom: c.custom, body: c.body === BODY ? '' : c.body, seal: c.seal, mark: c.mark }); H.term = c.term; H.no = c.no; saveH(H); };
    f.onsubmit = e => e.preventDefault();
    f.oninput = e => { if (e.target.type === 'file') return; const x = new FormData(f); for (const k of ['design', 'who', 'signer', 'custom', 'body', 'term', 'no']) c[k] = x.get(k) ?? ''; c.mark = x.has('mark'); keep(); draw(); };
    $('[type=file]', d).onchange = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; try { c.seal = await sealFrom(file); keep(); draw(); } catch (x) { toast('그림 파일을 열지 못했습니다. PNG나 JPG를 골라 주세요'); } };
    $('.del2', d).onclick = () => { c.seal = ''; keep(); draw(); };
    $$('[data-o]', d).forEach(b => b.onclick = () => { const list = H.win.map((w, i) => awardHTML(H, w, i, c)); b.dataset.o === 'pdf' ? pdfOut(H, 'a', list) : printOut(H, 'a', list); });
    setTimeout(draw, 0);
  });
}
