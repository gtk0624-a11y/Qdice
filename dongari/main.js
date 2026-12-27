/* 동아리줍줍: 첫 화면과 주소 나누기
   #s=코드 교사 · #c=코드.동아리.열쇠 회장 · #a=코드 개설 신청서 */
function vHome() {
  const S = LS.get('schools') || [], C = LS.get('lead') || [];
  $('#app').innerHTML = `<div class="home"><h1>동아리줍줍</h1><p>회장이 폰으로 출석과 활동을 보내고, 담당교사가 확인을 누르면 활동일지가 완성됩니다. 출석률과 생기부 입력 대상까지 저절로 정리됩니다.</p></div><main class="w" style="max-width:992px">${S.length ? `<div class="box"><h3>들어갔던 학교</h3><div class="row">${S.map(s => `<a class="b p" href="#s=${s.code}">${E(s.name)}</a>`).join('')}</div></div>` : ''}${C.length ? `<div class="box"><h3>내가 회장인 동아리</h3><div class="row">${C.map(c => `<a class="b r" href="#c=${E(c.h)}">${E(c.name)}</a>`).join('')}</div></div>` : ''}<div class="g2"><div class="box"><h2>연습판 열어 보기</h2><p style="margin-top:8px">만들지 않고 바로 눌러 볼 수 있습니다. 탭을 두 개 열어 회장이 보내고 선생님이 확인해 보세요.</p><div class="row"><button class="b p" data-a="demo" data-k="s">담당교사</button><button class="b" data-a="demo" data-k="l">회장</button><button class="b" data-a="demo" data-k="f">개설 신청서</button></div></div><div class="box"><h2>우리 학교 판 만들기</h2><p style="margin-top:8px">학교마다 한 분(자율동아리 업무 담당)만 만들면 됩니다.</p><form data-f="mk"><label class="f">학교 이름<input name="name" required maxlength="30"></label><label class="f">학년도<input name="yr" type="number" required min="2025" max="2050" value="${new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)}"></label><label class="f">교사 번호 (여섯 자 이상, 담당교사들이 함께 씀)<input name="tp" required minlength="6" autocomplete="off"></label><label class="f">담당 비밀번호 (여섯 자 이상, 나만 앎)<input name="ap" type="password" required minlength="6" autocomplete="new-password"></label><button class="b p" style="margin-top:14px">만들기</button></form><p class="mut" style="margin-top:10px">학생 이름과 글은 암호로 잠가 저장합니다. 담당 비밀번호를 잊으면 되찾을 수 없으니 적어 두세요.</p></div></div></main>`;
}
ACT.demo = async b => { const w = b.textContent; b.textContent = '여는 중'; try { const i = await seedDemo(), k = b.dataset.k; location.hash = k === 'l' ? `c=DEMO.${i.l}` : k === 'f' ? 'a=DEMO' : 's=DEMO'; } finally { b.textContent = w; } };
ACT.mk = async o => { if (o.tp === o.ap) throw new Error('교사 번호와 담당 비밀번호를 다르게 정해 주세요.'); CODE = rid(8); const k = await createSchool(o.name.trim(), +o.yr, o.tp, o.ap); LS.set('key.' + CODE, { k, role: 'admin' }); location.hash = 's=' + CODE; };
function vTin() { $('#app').innerHTML = `<div class="home"><h1>동아리줍줍</h1></div><main class="w nar"><form class="box" data-f="tin"><h2>담당교사 들어가기</h2><label class="f">교사 번호 또는 담당 비밀번호<input name="p" type="password" required autocomplete="current-password" autofocus></label><label class="row" style="margin-top:12px"><input type="checkbox" name="keep">내 컴퓨터라서 다음에도 바로 들어가기</label><button class="b p big w100" style="margin-top:14px">들어가기</button></form><p class="mut">회장은 담당교사께 받은 회장 링크로 들어갑니다.</p></main>`; }
ACT.tin = async o => { const k = await login(o.p), v = { k, role: T.role }; if (o.keep) LS.set('key.' + CODE, v); else sessionStorage.setItem('dj.' + CODE, JSON.stringify(v)); await enter(); };
async function enter() { const S = (LS.get('schools') || []).filter(s => s.code !== CODE); if (CODE !== 'DEMO') LS.set('schools', [{ code: CODE, name: T.meta.name }, ...S].slice(0, 5)); await Promise.all(mine().filter(id => T.clubs[id]).map(loadSes)); paint = teacherView; go({ tab: 'clubs' }, true); }
function fail(e) { console.error(e); $('#app').innerHTML = `<div class="home"><h1>동아리줍줍</h1></div><main class="w nar"><div class="box"><h2>열지 못했습니다</h2><p style="margin-top:8px">${E(e.message || '')}</p><div class="row"><button class="b p" data-a="re">다시 열기</button><a class="b" href="./">첫 화면</a></div></div></main>`; }
ACT.re = async () => location.reload();
async function boot() {
  const m = location.hash.match(/^#([sca])=(.+)$/); paint = () => { };
  if (!m) return vHome();
  $('#app').innerHTML = '<main class="w"><p>여는 중입니다.</p></main>';
  try {
    const p = m[2].split('.'); CODE = p[0]; if (!/^[A-Za-z0-9]+$/.test(CODE)) throw new Error('주소가 잘못되었습니다.'); if (CODE === 'DEMO') { await seedDemo(); }
    if (m[1] === 's') { const s = LS.get('key.' + CODE) || JSON.parse(sessionStorage.getItem('dj.' + CODE) || 'null'); if (!s) { if (CODE === 'DEMO') { await login('000000').then(k => sessionStorage.setItem('dj.DEMO', JSON.stringify({ k, role: 'admin' }))); return enter(); } if (!await get('meta/name')) throw new Error('이 주소의 학교 판이 없습니다.'); return vTin(); } await openSchool(s.k, s.role); return enter(); }
    if (m[1] === 'a') return await vForm();
    const h = m[2], rest = (LS.get('lead') || []).filter(x => x.h !== h && x.h.split('.')[1] !== p[1]);
    try { await openLead(p[1], p[2] || ''); } catch (e) { if (e.message === OLD) LS.set('lead', (LS.get('lead') || []).filter(x => x.h !== h)); throw e; }
    if (CODE !== 'DEMO') LS.set('lead', [{ h, name: U.c.name }, ...rest].slice(0, 5)); paint = vLead; paint();
  } catch (e) { fail(e); }
}
addEventListener('popstate', e => { if (closePV()) return; if (e.state?.v && T.K) { flush(); V = e.state.v; if (V.cid && !T.ses[V.cid]) V = { tab: 'clubs' }; paint(); } });
addEventListener('hashchange', () => location.reload());
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
boot();
