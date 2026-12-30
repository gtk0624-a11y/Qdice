/* 학급 선거 앱 · 투표권, 비밀투표, 당선 셈
   투표용지에는 선생님의 "눈 가린 도장"(RSA blind signature)이 찍힙니다.
   선생님 기기는 승인한 학생에게 선거마다 한 번만 도장을 찍어 주지만, 가려진 채 찍으므로
   나중에 투표함에서 그 용지를 보아도 누구에게 준 것인지 알 수 없습니다. */
'use strict';
const B = {
  big: u => { let h = ''; for (const x of u) h += x.toString(16).padStart(2, '0'); return BigInt('0x' + (h || '0')); },
  from: s => B.big(un64(s)), str: n => n.toString(36),
  un: s => { let r = 0n; for (const c of s) { const v = parseInt(c, 36); if (!(v >= 0)) throw new Error('bad'); r = r * 36n + BigInt(v); } return r; },
  pow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; },
  inv(a, m) { let [r, s, x, y] = [a % m, m, 1n, 0n]; while (s) { const q = r / s;[r, s, x, y] = [s, r - q * s, y, x - q * y]; } if (r !== 1n) throw new Error('inv'); return (x % m + m) % m; },
  E: 65537n
};
async function rsaNew() { const k = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']), j = await crypto.subtle.exportKey('jwk', k.privateKey); return { n: j.n, p: j.p, q: j.q, dp: j.dp, dq: j.dq, qi: j.qi }; }
async function digest(code, rn, tok, n) { const o = new Uint8Array(256); for (let i = 0; i < 8; i++) o.set(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(`hanbanvote|${code}|${rn}|${tok}|${i}`))), i * 32); return B.big(o) % n; }
function rsaSign(k, m) { const p = B.from(k.p), q = B.from(k.q), a = B.pow(m, B.from(k.dp), p), b = B.pow(m, B.from(k.dq), q), h = (a - b % p + p) * B.from(k.qi) % p; return b + h * q; }
const stampOk = async (code, rn, tok, s, nn) => { try { const n = B.from(nn), v = B.un(s); return v > 0n && v < n && B.pow(v, B.E, n) === await digest(code, rn, tok, n); } catch (e) { return false; } };

/* 학생 한 명. 학생 화면, 연습판의 가상 학생, 점검이 모두 이것을 씁니다 */
class Voter {
  constructor(code, me, keep) { this.code = code; this.me = me; this.keep = keep || (() => { }); this.R = ROOM(code); }
  static async join(code, P, no, nm, keep) {
    const me = { sid: rid(16), k: await pair(), no, nm, T: P.k, n: P.n, done: {}, hold: {} }, v = new Voter(code, me, keep);
    await push(`${v.R}/in/q/${me.sid}`, 'PUT', { x: me.k.x, y: me.k.y, d: await enc(await v.key(), 'q', { no, nm }) }, 2);
    v.keep(); return v;
  }
  key() { return this._k = this._k || shared(this.me.k, this.me.T); }
  out() { return api(`${this.R}/out/${this.me.sid}`); }
  async say(s) { await push(`${this.R}/in/w/${this.me.sid}`, 'PUT', await enc(await this.key(), 'w', { s }), 2); }
  /* 투표용지 받기. 받았으면 true */
  async ticket(rn, o) {
    const m = this.me, k = await this.key(); let h = m.hold[rn]; if (h && h.s) return true;
    const n = B.from(m.n);
    if (!h) { const tok = rid(26); let r; do r = B.big(rnd(256)) % n; while (r < 2n); h = m.hold[rn] = { tok, r: B.str(r), b: B.str(await digest(this.code, rn, tok, n) * B.pow(r, B.E, n) % n) }; this.keep(); }
    if (!h.sent) { await push(`${this.R}/in/t/${rn}/${m.sid}`, 'PUT', await enc(k, 't' + rn, { b: h.b }), 2); h.sent = 1; this.keep(); }
    const g = o && o['g' + rn]; if (!g) return false;
    const s = B.str(B.un((await dec(k, 'g' + rn, g)).s) * B.inv(B.un(h.r), n) % n);
    if (!await stampOk(this.code, rn, h.tok, s, m.n)) throw new Error('투표용지를 확인하지 못했습니다. 선생님께 알려 주세요.');
    h.s = s; delete h.r; delete h.b; this.keep(); return true;
  }
  /* 투표함에 넣기. 고른 후보는 투표함 열쇠로만 잠그고, 이름과 시각은 적지 않습니다 */
  async vote(rn, c) {
    const m = this.me, h = m.hold[rn];
    if (!h.x) { const e = await pair(); h.x = { s: h.s, x: e.x, y: e.y, d: await enc(await shared(e, m.T), 'b' + rn, { c }) }; this.keep(); }
    await push(`${this.R}/in/b/${rn}/${h.tok}`, 'PUT', h.x, 3);
    m.done[rn] = 1; delete m.hold[rn]; this.keep(); this.mark(rn);
  }
  async mark(rn) { try { await push(`${this.R}/in/v/${rn}/${this.me.sid}`, 'PUT', await enc(await this.key(), 'v' + rn, 1)); } catch (e) { } }
}
const openBallot = async (ek, rn, b, n) => { try { const c = (await dec(await shared(ek, b), 'b' + rn, b.d)).c; return Number.isInteger(c) && c >= 0 && c < n ? c : -1; } catch (e) { return -1; } };

/* ── 당선 셈 ──
   R: { c 후보들, seats 뽑을 자리(높은 자리부터), yn 찬반, maj 과반 필요 },  a: 후보별 표, cast: 투표한 사람 수
   돌려줌: el 당선 [자리, 후보 번호], nx 이어서 할 투표 { c, seats, k:'run'|'tie' }, no 찬성 부족 */
const half = n => Math.floor(n / 2) + 1;
const tally = (n, bal) => { const a = Array(n).fill(0); bal.forEach(b => b >= 0 && a[b]++); return a; };
function resolve(R, a, cast) {
  const S = R.seats; if (R.yn) return a[0] >= half(cast) ? { el: [[S[0], 0]], nx: [] } : { el: [], nx: [], no: 1 };
  const o = a.map((_, i) => i).sort((x, y) => a[y] - a[x] || x - y), el = [], nx = [];
  if (R.maj && a[o[0]] < half(cast)) return { el, nx: [{ c: a.map((_, i) => i).filter(i => a[i] >= a[o[1]]), seats: S, k: 'run' }] };
  for (let i = 0; i < S.length && i < o.length && a[o[i]] > 0;) {
    const g = o.filter(x => a[x] === a[o[i]]), r = S.slice(i, i + g.length);
    if (r.length === g.length && r.every(x => x === r[0])) g.forEach(x => el.push([r[0], x])); else nx.push({ c: g, seats: r, k: 'tie' });
    i += g.length;
  }
  return { el, nx };
}
/* 남은 표가 어떻게 나와도 결과가 그대로인가 */
function decided(R, a, cast, rem) {
  const s = [...a].sort((x, y) => y - x), m = half(cast), S = R.seats; if (!rem) return true;
  if (R.yn) return a[0] >= m || a[0] + rem < m;
  if (R.maj) return s[0] >= m;
  for (let j = 1; j <= S.length; j++) if (j < s.length && (j === S.length || S[j - 1] !== S[j]) && s[j - 1] - s[j] <= rem) return false;
  return s[Math.min(S.length, s.length) - 1] > 0;
}
/* 몇 장째에서 멈추는가 */
function stopAt(R, bal, mode) { const n = bal.length; if (mode !== 'stop') return n; const a = Array(R.yn ? 2 : R.c.length).fill(0); for (let i = 0; i < n; i++) { if (bal[i] >= 0) a[bal[i]]++; if (decided(R, a, n, n - i - 1)) return i + 1; } return n; }
const rTitle = (seats, k, yn) => [...new Set(seats)].join('·') + (yn ? ' 찬반 투표' : k === 'run' ? ' 결선' : k === 'tie' ? ' 재투표' : ' 선거');
const optsOf = R => R.yn ? ['찬성', '반대'] : R.c.map(x => x.n);
