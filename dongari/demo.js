/* 동아리줍줍: 연습판. 이 기기에만 저장된다. 이름과 글은 모두 지어낸 것이다. */
async function seedDemo() {
  CODE = 'DEMO'; const old = LS.get('demo'); if (old?.day === today() && old?.v === 3 && old.ok) return old.ids;
  for (const k of Object.keys(localStorage)) if (/^dj\..*DEMO/.test(k)) localStorage.removeItem(k); sessionStorage.removeItem('dj.DEMO');
  LS.set('demo', { day: today(), v: 3 }); const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const yr = +today().slice(0, 4) - (+today().slice(5, 7) < 3 ? 1 : 0), k = await createSchool('연습중학교', yr, '111111', '000000'); await patch('meta/cfg', { due: D(20), hr: 3 }); await openSchool(k, 'admin'); sessionStorage.setItem('dj.DEMO', JSON.stringify({ k, role: 'admin' }));
  const M = (s, f = {}) => readRoster(s).ok.map((x, i) => ({ ...newMem(x), ...(i ? {} : { role: '회장' }), ...(f[x.name] || {}) }));
  const mon = { 3: '부원 모으기, 읽을 책 정하기', 4: '소설 읽고 토론하기', 5: '작가에게 편지 쓰기', 6: '독서 신문 만들기', 7: '1학기 발표 영상 찍기', 9: '시집 읽고 낭독하기', 10: '학교 축제 책방 열기', 11: '올해의 책 뽑기', 12: '활동 돌아보기' };
  const a = await saveClub({ name: '책이음', tea: '도디쌤', place: '도서관', when: '목요일 방과 후', ras: 'R', intro: '함께 읽고 토론하는 독서동아리', plan: '한 달에 한 권을 함께 읽고 토론한다. 읽은 책을 다른 친구들에게 소개한다.', mon, ok: `${yr}-03-20`, mem: M('30105 강민재\n30112 신유나\n30203 조은호\n30216 임다은\n30301 배현우\n30319 송지아', { 임다은: { from: D(-16) } }) });
  const b = await saveClub({ name: '셔틀콕', tea: '김체육', place: '체육관', when: '화요일 방과 후', ras: 'S', intro: '배드민턴으로 체력을 기르는 동아리', plan: '기본기를 익히고 학기마다 한 번 복식 경기를 연다.', mon: { 3: '기본 자세', 4: '서브 연습', 5: '복식 경기' }, ok: `${yr}-03-20`, mem: M('20104 고은성\n20211 남도현\n30112 신유나\n20309 문서아') });
  const id = (c, n) => c.mem.find(m => m.name === n).id, put = async (c, L) => { for (const [s, n, p, h, at, body, feel, next, st, im] of L) await patch(`ses/${c.id}/${s}`, { i: await enc(c.key, { d: D(n), p, h, place: c.place }), r: await enc(c.key, { at: Object.fromEntries([...c.mem.filter(m => inOn(m, D(n))).map(m => [m.id, 0]), ...at.map(([x, v]) => [id(c, x), v])]), body, feel, next, ...(st === 'done' ? { by: c.tea, on: D(n), im } : {}) }), st }); }, P = '16:00~17:30';
  await put(a, [
    ['bk1', -30, P, 1.5, [], '함께 읽을 책을 투표로 고르고, 읽을 쪽수를 나누어 계획표를 만들었다.', '고르는 이유를 말하다 보니 읽고 싶은 책이 늘었다.', '1장부터 4장까지 읽어 오기', 'done', 1],
    ['bk2', -23, P, 1.5, [['배현우', 1]], '1장부터 4장까지 읽고 주인공이 왜 떠났는지 이야기했다.', '같은 문장을 저마다 다르게 읽어서 놀랐다.', '인물 관계도 그리기', 'done', 1],
    ['bk3', -16, P, 1.5, [['송지아', 2]], '인물 관계도를 큰 종이에 함께 그리고 복도에 붙였다.', '지나가던 친구들이 멈춰서 읽었다.', '끝까지 읽어 오기', 'done', 0],
    ['bk4', -9, P, 1.5, [['배현우', 1], ['조은호', 3]], '독서 신문 1면 기사를 나누어 쓰고 서로 고쳐 주었다.', '내 글을 친구가 고쳐 주니 읽기 쉬워졌다.', '찬반 토론 준비하기', 'done', 1],
    ['bk5', 0, P, 1.5, [['배현우', 1]], '소설을 끝까지 읽고 주인공이 달라진 순간을 두 모둠으로 나누어 토론했다. 서로 다른 장면을 근거로 들었다.', '근거를 책에서 찾아 말하니 설득이 잘 됐다.', '다음에 읽을 책을 투표로 정하기', 'sent']]);
  await put(b, [['sh1', -27, '16:00~18:00', 2, [], '하이클리어 자세를 배우고 둘씩 짝지어 주고받았다.', '팔보다 발이 먼저라는 말이 이해됐다.', '서브 연습', 'done', 1], ['sh2', -20, '16:00~18:00', 2, [['문서아', 1]], '짧은 서브와 긴 서브를 번갈아 연습했다.', '짧은 서브가 더 어려웠다.', '복식 경기', 'done', 1], ['sh3', -13, '16:00~18:00', 2, [['문서아', 1]], '짝을 바꿔 가며 복식 경기를 세 판씩 했다.', '짝과 말을 많이 할수록 점수가 났다.', '', 'sent']]);
  await patch('apply/demo1', { s: await seal(T.meta.pub, { name: '버저비터', lno: '20107', lname: '서지훈', tea: '김체육', ras: 'S', when: '금요일 방과 후', place: '체육관', plan: '3대3 농구를 연습하고 학기마다 한 번 반 대항 경기를 연다.', mon: { 3: '패스와 드리블', 4: '3대3 경기 규칙', 5: '반 대항 경기' }, mem: '20107 서지훈\n20111 안재민\n20211 남도현\n20214 장이안', ck: newKey() }), at: Date.now() });
  LS.set('mine.DEMO', [a.id]); const ids = { l: `${a.id}.${a.ck}` }, t = LS.get('demo'); t.ids = ids; t.ok = 1; if (!LS.set('demo', t)) throw new Error('이 브라우저는 저장이 막혀 있어 연습판을 열 수 없습니다. 시크릿 창이면 일반 창에서 열어 주세요.'); return ids;
}
