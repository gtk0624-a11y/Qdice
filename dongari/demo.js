/* 동아리줍줍: 연습판. 이 기기에만 저장된다. 이름과 글은 모두 지어낸 것이다. */
async function seedDemo() {
  CODE = 'DEMO'; const old = LS.get('demo'); if (old?.day === today() && old?.v === 1 && old.ok) return old.ids;
  for (const k of Object.keys(localStorage)) if (/^dj\..*DEMO/.test(k)) localStorage.removeItem(k); sessionStorage.removeItem('dj.DEMO');
  LS.set('demo', { day: today(), v: 1 }); const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const yr = +today().slice(0, 4) - (+today().slice(5, 7) < 3 ? 1 : 0), k = await createSchool('연습중학교', yr, '111111', '000000'); await openSchool(k, 'admin'); sessionStorage.setItem('dj.DEMO', JSON.stringify({ k, role: 'admin' }));
  const cal = {}; [[-28, '1~2교시', 2], [-14, '1~2교시', 2], [0, '1~2교시', 2], [14, '3~4교시', 2]].forEach(([n, p, h], i) => cal['day' + i] = { d: D(n), p, h, note: '' }); await patch('cal', cal); T.cal = cal;
  const M = s => readRoster(s).ok.map(x => newMem(x));
  const a = await saveClub({ name: '무비앤컬쳐', type: 'c', tea: '도디쌤', place: '2-3 교실', ras: 'A', mem: M('20211 김하린\n20215 박도윤\n20304 이서윤\n20318 최준서\n30102 정예린\n30209 한지우\n30221 오시우\n30307 윤채원') });
  const z = await saveClub({ name: '책이음', type: 'z', tea: '도디쌤', place: '도서관', ras: 'R', intro: '함께 읽고 토론하는 독서동아리', mem: M('30105 강민재\n30112 신유나\n30203 조은호\n30216 임다은\n30301 배현우\n30319 송지아').map((m, i) => i ? m : { ...m, role: '부장' }) });
  await saveClub({ name: '배드민턴반', type: 'c', tea: '김체육', place: '체육관', ras: 'S', mem: M('10104 고은성\n10211 남도현\n20120 류가온\n20309 문서아') });
  const put = async (c, sid, L) => { const o = {}; let i = 0; for (const [n, x, y] of L) { const m = c.mem.find(q => q.name === n); o[`ent/${c.id}/${sid}/${m.id}`] = { s: await seal(T.meta.pub, { a: x, b: y }), at: ++i }; o[`own/${c.id}/${m.id}/${sid}`] = 1; } o[`ses/${c.id}/${sid}/n`] = Date.now(); await patch('', o); };
  await put(a, 'day0', [['김하린', '좋아하는 영화 장면을 골라 소개했다.', '친구들이 고른 장면이 다 달라서 재미있었다.'], ['박도윤', '영화 속 명대사를 다섯 개 모았다.', '짧은 말이 더 오래 남는다.'], ['이서윤', '모둠에서 볼 영화를 투표로 정했다.', '의견이 갈릴 때 투표가 편했다.']]);
  await put(a, 'day1', [['김하린', '영화 한 장면을 네 컷으로 줄여 그렸다.', '무엇을 뺄지 고르는 게 어려웠다.'], ['정예린', '포스터 색을 세 가지만 써서 다시 그렸다.', '색을 줄이니 더 눈에 띄었다.'], ['최준서', '예고편을 보고 결말을 예상해 썼다.', '내 예상과 달라서 놀랐다.']]);
  await put(a, 'day2', [['박도윤', '영화 포스터 문구를 세 가지로 바꿔 써 보았다.', '같은 영화도 문구에 따라 느낌이 달라졌다.'], ['이서윤', '영화 퀴즈 문제 열 개를 만들었다.', '너무 쉬운 문제를 고르는 게 더 어려웠다.']]);
  const s1 = 'book1', s2 = 'book2', at = { [z.mem.find(m => m.name === '배현우').id]: 1 };
  for (const [id, n, body, next, st] of [[s1, -8, '함께 읽을 책을 투표로 고르고, 읽을 쪽수를 나누어 계획표를 만들었다.', '1장부터 4장까지 읽어 오기', 'done'], [s2, 0, '소설을 끝까지 읽고 주인공이 달라진 순간을 두 모둠으로 나누어 토론했다. 서로 다른 장면을 근거로 들었다.', '다음에 읽을 책을 투표로 정하기', 'sent']]) await patch(`ses/${z.id}/${id}`, { i: await enc(z.key, { d: D(n), p: '16:00~17:00', h: 1, place: '도서관' }), r: await enc(z.key, { at: n ? {} : at, body, next }), st, n: 1 });
  await put(z, s1, [['신유나', '', '고르는 이유를 말하다 보니 읽고 싶은 책이 늘었다.']]); await put(z, s2, [['신유나', '', '같은 장면을 다르게 읽은 친구 말이 기억에 남는다.'], ['조은호', '', '근거를 책에서 찾아 말하니 설득이 잘 됐다.']]);
  for (const c of [a, z]) { await loadSes(c.id); await loadEnt(c.id); }
  for (const [c, sid] of [[a, 'day0'], [z, s1]]) { V = { cid: c.id, sid }; const x = cur(), t = tRec(); Object.assign(t, { at: Object.fromEntries(memOn(c, x).map(m => [m.id, atOf(x, m.id)])), body: bodyOf(c, x), feel: feelOf(c, x), by: '도디쌤', on: x.d }); if (sid === 'day0') t.at[a.mem.find(m => m.name === '최준서').id] = 1; await savT(c.id, sid, { st: 'done' }); } V = { tab: 'clubs' };
  for (const [c, n] of [[a, '20211'], [z, '30105']]) { const m = c.mem.find(x => x.no === n); await req('PUT', `pins/${c.id}/${m.id}`, b64(un64(await bits('1234', [CODE, c.id, m.id, c.ck].join('|'))).slice(32))); }
  await patch('apply/demo1', { s: await seal(T.meta.pub, { name: '버저비터', lno: '20107', lname: '서지훈', tea: '김체육', ras: 'S', when: '화요일 점심시간', place: '체육관', plan: '3대3 농구를 연습하고 학기마다 한 번 반 대항 경기를 연다.', mem: '20107 서지훈\n20111 안재민\n20208 유하준\n20214 장이안', ck: newKey() }), at: Date.now() });
  LS.set('mine.DEMO', [a.id, z.id]); const ids = { a: `${a.id}.${a.ck}`, z: `${z.id}.${z.ck}` }, t = LS.get('demo'); t.ids = ids; t.ok = 1; if (!LS.set('demo', t)) throw new Error('이 브라우저는 저장이 막혀 있어 연습판을 열 수 없습니다. 시크릿 창이면 일반 창에서 열어 주세요.'); return ids;
}
