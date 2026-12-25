/* 동의줍줍 · 종이
   SHEET.form(D, 학생들)      우리 양식 → A4 쪽 HTML. 학생에 ans가 있으면 답과 서명까지 채워 씁니다(제출본)
   SHEET.orig(el, D, 저장)    원본 파일 위에 이름·QR 자리를 잡는 미리보기
   SHEET.origPages(D, 학생들) 원본 + 학생별 이름·QR
   SHEET.print(html, 크기)    인쇄 */
const SHEET = (() => {
  const W = 178, H = 297 - 22; /* mm: 글이 들어가는 너비와 높이 */
  const who = s => whoOf(s.cl, s);
  const useK = D => D.items.some(x => x.k), onlyOk = D => D.items.every(x => x.j === 3); /* 확인만 받는 문서면 보유 기간 칸과 동의 거부 안내를 뺍니다 */
  const row = (x, a, fv, kc) => {
    const on = v => a === undefined ? '□' : (a === v ? '☑' : '□');
    return `<tr><td><b>${esc(x.t)}</b>${x.z ? ' <em>민감정보</em>' : ''}${x.o ? ' (선택)' : ''}<br>${x.p ? '목적: ' + esc(x.p) + '<br>' : ''}${x.c ? (x.j === 3 ? `<span class="pre">${esc(x.c)}</span>` : '항목: ' + esc(x.c)) : ''}${x.to ? `<br><strong>제공받는 곳: ${esc(x.to)}</strong><br><strong>제공 목적: ${esc(x.tp || '')} / 제공받는 곳의 보유 기간: ${esc(x.tk || '')}</strong>` : ''}${x.no ? `<br><small>${esc(x.no)}</small>` : ''}${(x.f || []).map((f, i) => `<div class="fl"><span>${esc(f)}</span><i>${fv ? esc(fv[i] || '') : ''}</i></div>`).join('')}</td>${kc ? `<td class="k"><u>${esc(x.k || '')}</u></td>` : ''}<td class="ox"><div>${on(1)} ${x.j === 3 ? '확인했습니다' : YES(x)}</div>${x.j === 3 ? '' : `<div>${on(0)} ${NO(x)}</div>`}</td></tr>`;
  };
  const headHtml = (D, s, qr) => `<header><div><div>${esc(D.sy)}학년도 ${esc(D.sc)}</div><h1>${esc(D.ti)}</h1><div class="who">${esc(who(s))}</div></div>${qr ? `<div class="q">${qr}</div>` : ''}</header>${s.ans ? `<p class="cue">휴대폰 제출본 · ${new Date(s.ans.at).toLocaleString('ko-KR')}</p>` : `<p class="cue">휴대폰으로 내시려면 위 QR을 찍어 주세요. 종이로 내셔도 됩니다. <b>${esc(kday(D.due))}까지</b></p>`}`;
  const TH = D => `<tr><th>내용</th>${useK(D) ? '<th class="k">보유 기간</th>' : ''}<th class="ox">확인</th></tr>`;
  const intro = D => D.msg ? `<p class="msg">${esc(D.msg)}</p>` : '';
  function foot(D, s) {
    const a = s.ans, sg = (n, im, nm) => `<div><span>${n}</span><b>${esc(nm || '')}</b><i>${im ? `<img src="${im}" alt="">` : ''}</i><span>(서명)</span></div>`;
    const y = a ? new Date(a.at) : null;
    return `<p class="msg">${onlyOk(D) ? '' : '보호자와 학생은 동의하지 않을 권리가 있습니다. 선택 항목은 동의하지 않아도 불이익이 없습니다.'}${D.sg === 'b' ? ' 만 14세 미만 학생은 보호자 서명만으로 됩니다.' : ''}</p><p class="msg">위 내용을 읽고 항목마다 표시한 것과 같이 확인합니다.</p><p class="dt">${y ? `${y.getFullYear()}년 ${y.getMonth() + 1}월 ${y.getDate()}일` : `${pd(D.due || today()).getFullYear()}년 &emsp;&emsp;월 &emsp;&emsp;일`}</p><div class="sg">${D.sg !== 'g' ? sg('학생', a && a.ss, a ? s.nm : '') : ''}${D.sg !== 's' ? sg('보호자', a && a.gs, a ? a.gn : '') : ''}</div><p class="to">${esc(D.sc)}장 귀하</p>`;
  }
  const CSS = f => `font-size:${f}pt`;
  /* 본문 한 줄씩. 표 줄은 한 줄짜리 표로 */
  const line = b => b.r ? `<table class="bt"><tr>${b.r.map(c => `<td>${esc(c)}</td>`).join('')}</tr></table>` : `<p class="ln">${esc(b.s)}</p>`;
  const body = D => D.b || [];
  const rowOf = (D, s, i) => { const A = s.ans; return row(D.items[i], A ? A.a[i] : undefined, A ? (A.f && A.f[i]) || [] : null, useK(D)); };
  /* 글자 크기를 10.5pt에서 9pt까지 줄여 한 장에 맞추고, 그래도 넘치면 줄이나 항목 사이에서 쪽을 나눕니다 */
  function plan(D, s) {
    const t = document.createElement('div'); t.className = 'form'; t.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}mm`; document.body.appendChild(t);
    const mm = e => { const c = getComputedStyle(e); return (e.getBoundingClientRect().height + parseFloat(c.marginTop) + parseFloat(c.marginBottom)) / PAPER.kit.MM; }; let f = 10.5, R;
    for (; ; f -= .5) {
      t.style.fontSize = f + 'pt'; t.innerHTML = `<section>${headHtml(D, s, '<svg></svg>')}${intro(D)}</section><div class="bdy">${body(D).map(line).join('')}</div><table class="mt">${TH(D)}${D.items.map((_, i) => rowOf(D, s, i)).join('')}</table><section>${foot(D, s)}</section>`;
      const [a, z] = t.querySelectorAll('section'), rs = [...t.querySelectorAll('.mt tr')].map(mm); R = { a: mm(a), b: [...t.querySelector('.bdy').children].map(mm), th: rs[0], rs: rs.slice(1), z: mm(z) };
      if (R.a + R.th + [...R.b, ...R.rs].reduce((x, y) => x + y, 0) + R.z + 6 <= H || f <= 9) break;
    }
    t.remove(); const P = [{ b: [], r: [] }]; let h = R.a + 4; const cur = () => P[P.length - 1], next = () => { P.push({ b: [], r: [] }); h = 9; };
    R.b.forEach((x, i) => { if (h + x > H && (cur().b.length || P.length === 1)) next(); cur().b.push(i); h += x; });
    R.rs.forEach((x, i) => { const th = cur().r.length ? 0 : R.th + 3; if (h + th + x > H && (cur().r.length || cur().b.length)) { next(); h += R.th; } else h += th; cur().r.push(i); h += x; }); if (h + R.z > H) next();
    return { f, P };
  }
  const page = (f, n, N, s, html) => `<div class="sheet a4"><div class="form" style="${CSS(f)}">${n ? `<p class="cont">${esc(who(s))} · ${n + 1}쪽</p>` : ''}${html}</div>${N > 1 ? `<span class="pgno">${n + 1} / ${N}</span>` : ''}</div>`;
  function form(D, L, duplex) {
    let pl = null; const pages = [];
    L.forEach(s => {
      if (!pl || s.ans) pl = plan(D, s); const { f, P } = pl, qr = s.ans ? '' : qrSvg(stuUrl(D.id, s.k)), B = body(D);
      P.forEach((q, n) => pages.push(page(f, n, P.length, s, (n ? '' : headHtml(D, s, qr) + intro(D)) + q.b.map(i => line(B[i])).join('') + (q.r.length ? `<table class="mt">${TH(D)}${q.r.map(i => rowOf(D, s, i)).join('')}</table>` : '') + (n === P.length - 1 ? foot(D, s) : ''))));
      if (duplex && P.length % 2) pages.push('<div class="sheet a4"></div>');
    });
    return pages;
  }

  /* ── 원본 위에 얹기 ── */
  const kit = PAPER.kit, oid = D => 'dg_' + D.id;
  const label = (p, svg, s) => { const { w, h } = kit.dim(p.sh, p.q), f = p.sh === 'w' ? p.q * .135 : p.q * .115; return `<div class="qb ${p.sh}" style="left:${p.x}mm;top:${p.y}mm;width:${w}mm;height:${h}mm"><div class="qi" style="width:${p.q}mm;height:${p.q}mm">${svg}</div><div class="qx" style="font-size:${f.toFixed(2)}mm"><b>${esc(whoOf(s.cl, { ...s, nm: '' }).trim())}</b><b class="nm">${esc(s.nm)}</b><span>휴대폰으로 내시려면 QR을 찍어 주세요</span></div></div>`; };
  async function orig(el, D, s, keep) {
    el.innerHTML = '<p class="mu">원본을 펼치는 중입니다. 한글 파일은 처음 한 번만 몇 초 걸립니다.</p>';
    const src = await kit.open({ id: oid(D), ti: D.ti, sc: '', b: [] }), live = () => el.isConnected; if (!live()) return false;
    const pick = `<input type="file" id="ofile" accept=".hwp,.hwpx,.docx,.pdf" hidden><button class="btn" data-o="file">원본 파일 넣기</button>`;
    const refile = () => { $('[data-o=file]', el).onclick = () => $('#ofile', el).click(); $('#ofile', el).onchange = async e => { const f = e.target.files[0]; if (!f) return; await PAPER.put(oid(D), f); D.qp = null; el.dispatchEvent(new CustomEvent('orig')); }; };
    if (src.plain) { el.innerHTML = `<p class="note b">${src.bad ? '이 파일은 모양을 그대로 그리지 못했습니다. 한글이나 워드에서 PDF로 저장해 넣으면 원본 모양 그대로 나옵니다.' : '원본 파일은 처음 넣은 컴퓨터에만 있습니다. 여기서 인쇄하려면 같은 파일을 한 번 더 넣어 주세요.'}</p>${pick}`; refile(); return false; }
    let p = D.qp && D.qp.pg < src.n ? D.qp : null, sz, pg, I, k = 1; const svg = qrSvg(stuUrl(D.id, s.k));
    const load = async i => { pg = await src.page(i); sz = src.size(i); I = await kit.ink(pg, sz); }, auto = async i => { await load(i); p = { pg: i, ...kit.find(I, sz, 1) }; };
    try { p ? await load(p.pg) : await auto(0); } catch (e) { el.innerHTML = `<p class="note r">미리보기를 만들지 못했습니다. PDF로 저장한 파일을 넣어 주세요.</p>${pick}`; refile(); return false; }
    if (!live()) return false;
    el.innerHTML = `<div class="pp"><div class="pv"><div class="sheet"></div></div><div class="pc"><p>이름과 QR을 끌어서 원하는 곳에 놓으세요. 학생마다 이름과 QR만 바뀌어 나옵니다.</p><p class="note r ov" hidden>글자와 겹칩니다. 빈 곳으로 옮기거나 「자리 만들기」를 켜 주세요.</p>
      ${src.n > 1 ? `<div class="chips">${Array.from({ length: Math.min(src.n, 8) }, (_, i) => `<button class="chip" data-pg="${i}">${i + 1}쪽</button>`).join('')}</div>` : ''}<div class="chips"><button class="chip" data-sh="w">가로형</button><button class="chip" data-sh="t">세로형</button></div>
      <label class="f">크기<input type="range" min="20" max="40" data-q></label><label class="chk"><input type="checkbox" data-fit>동의서를 조금 줄여 자리 만들기</label><div class="row"><button class="btn s" data-o="auto">빈자리 다시 찾기</button>${pick.replace('class="btn"', 'class="btn s"').replace('원본 파일 넣기', '다른 파일로 바꾸기')}</div></div></div>`; refile();
    const sheet = $('.sheet', el), pv = $('.pv', el), dim = () => kit.dim(p.sh, p.q);
    const size = () => { k = pv.clientWidth / (sz.w * kit.MM); sheet.style.cssText = `width:${sz.w}mm;height:${sz.h}mm;transform:scale(${k});transform-origin:0 0`; pv.style.height = sz.h * kit.MM * k + 'px'; };
    const over = () => { const b = dim(), { s, x, y } = kit.squeeze(p, I, sz); $('.ov', el).hidden = !I.n((p.x + .5 - x) / s, (p.y + .5 - y) / s, (b.w - 1) / s, (b.h - 1) / s); };
    const clamp = () => { const b = dim(); p.x = +Math.max(4, Math.min(sz.w - 4 - b.w, p.x)).toFixed(1); p.y = +Math.max(4, Math.min(sz.h - 4 - b.h, p.y)).toFixed(1); }, done = () => { D.qp = p; keep(); };
    function show() {
      clamp(); size(); kit.lay(sheet, pg, sz, kit.shrink(p, I, sz)); sheet.insertAdjacentHTML('beforeend', label(p, svg, s)); over();
      $$('[data-pg]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.pg === p.pg)); $$('[data-sh]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.sh === p.sh)); $('[data-q]', el).value = p.q; $('[data-fit]', el).checked = !!p.fit;
      const b = $('.qb', sheet); b.tabIndex = 0; b.setAttribute('role', 'group'); b.setAttribute('aria-label', '이름과 QR 자리. 끌거나 화살표 키로 옮깁니다'); const mv = () => { clamp(); b.style.left = p.x + 'mm'; b.style.top = p.y + 'mm'; over(); };
      b.onpointerdown = e => { e.preventDefault(); b.focus(); b.setPointerCapture(e.pointerId); const x = e.clientX, y = e.clientY, a = p.x, c = p.y; b.onpointermove = v => { p.x = a + (v.clientX - x) / k / kit.MM; p.y = c + (v.clientY - y) / k / kit.MM; mv(); }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = b.onpointerup = b.onpointercancel = null; done(); }; };
      b.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); p.x += m[0]; p.y += m[1]; mv(); done(); } };
    }
    const redo = f => { f(); if (p.fit) kit.strip(p, sz, I); show(); done(); };
    show(); done(); const ro = new ResizeObserver(() => live() ? size() : ro.disconnect()); ro.observe(pv);
    $('[data-q]', el).oninput = e => redo(() => { p.q = +e.target.value; }); $('[data-fit]', el).onchange = e => redo(() => { p.fit = e.target.checked ? 't' : ''; });
    $$('[data-sh]', el).forEach(b => b.onclick = () => redo(() => { p.sh = b.dataset.sh; })); $$('[data-pg]', el).forEach(b => b.onclick = async () => { await auto(+b.dataset.pg); show(); done(); }); $('[data-o=auto]', el).onclick = async () => { await auto(p.pg); show(); done(); };
    return true;
  }
  async function origPages(D, L, duplex) {
    const src = await kit.open({ id: oid(D), ti: D.ti, sc: '', b: [] }); if (src.plain || !D.qp) throw new Error('원본 파일을 먼저 넣어 주세요.');
    const I = await kit.ink(await src.page(D.qp.pg), src.size(D.qp.pg)), els = [], pgs = []; for (let i = 0; i < src.n; i++) pgs.push(await src.page(i));
    L.forEach(s => {
      const svg = qrSvg(stuUrl(D.id, s.k));
      pgs.forEach((pg, i) => { const z = src.size(i), v = document.createElement('div'); v.className = 'sheet'; v.style.cssText = `width:${z.w}mm;height:${(z.h - .4).toFixed(2)}mm`; kit.lay(v, pg, z, i === D.qp.pg ? kit.shrink(D.qp, I, z) : ''); if (i === D.qp.pg) v.insertAdjacentHTML('beforeend', label(D.qp, svg, s)); els.push(v); });
      if (duplex && src.n % 2) { const z = src.size(0), v = document.createElement('div'); v.className = 'sheet'; v.style.cssText = `width:${z.w}mm;height:${(z.h - .4).toFixed(2)}mm`; els.push(v); }
    });
    return { els, size: src.size(0) };
  }
  async function print(x, size) {
    const o = $('#print'), z = size || { w: 210, h: 297 }; o.innerHTML = `<style>@page{size:${z.w.toFixed(1)}mm ${z.h.toFixed(1)}mm;margin:0}</style>`;
    if (typeof x[0] === 'string') o.insertAdjacentHTML('beforeend', x.join('')); else x.forEach(e => o.appendChild(e));
    await Promise.all($$('img', o).map(i => i.decode().catch(() => { }))); addEventListener('afterprint', () => { o.innerHTML = ''; }, { once: true }); window.print();
  }
  return { form, orig, origPages, print, oid };
})();
