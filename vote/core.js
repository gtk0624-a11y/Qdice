/* 학급 선거 앱 · 공통 부품 (주소, 서버, 잠그기, QR, 창, 소리)
   © 김정환 · M.A.D.T (Moral And Digital Teacher)
   저장 짜임은 STRUCTURE.md 에 있습니다. */
'use strict';
const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEMO = new URLSearchParams(location.search).has('demo'), HOME = location.origin + location.pathname.replace(/index\.html$/, '') + (DEMO ? '?demo=1' : '');
const DB = 'https://nation-game-cf684-default-rtdb.asia-southeast1.firebasedatabase.app/rooms/';
const ROOM = c => 'classvote_' + c;
const NAME = 'CASTING VOTE';
const FOOT = '<footer>© 김정환 · M.A.D.T (Moral And Digital Teacher)</footer>';
const KEY = k => (DEMO ? 'lb.demo.' : 'lb.') + k;
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(KEY(k))) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(KEY(k), JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(KEY(k)); } catch (e) { } }
};
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const rid = n => Array.from(rnd(n), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
const dice = n => { const m = Math.floor(2 ** 32 / n) * n; let x; do x = crypto.getRandomValues(new Uint32Array(1))[0]; while (x >= m); return x % n; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = dice(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const kdate = t => { const d = new Date(t); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`; };

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3200); }
async function copy(t, m) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } toast(m || '복사했습니다'); }
function save(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name.replace(/[\\/:*?"<>|]/g, ' '); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 900); }
/* 창 띄우기. 단추의 value로 닫히며 그 값을 돌려줍니다(그냥 닫으면 '') */
function box(html, on) {
  return new Promise(res => {
    const d = document.createElement('dialog'); d.innerHTML = html; document.body.appendChild(d); let v = '';
    d.addEventListener('click', e => { const b = e.target.closest('button[value]'); if (b) { v = b.value; d.close(); } });
    d.onclose = () => { d.remove(); res(v); }; if (on) on(d); d.showModal();
  });
}
const ask = (t, b, ok) => box(`<h2>${esc(t)}</h2><p>${esc(b)}</p><div class="row end"><button class="btn" value="">그만두기</button><button class="btn pri" value="1">${esc(ok)}</button></div>`);

/* ── 서버. 연습판은 이 브라우저 안에만 저장합니다 ── */
function demoApi(path, method, body) {
  const all = LS.get('db', {}), a = path.split('/'), k = a.pop(); let o = all;
  for (const p of a) { if (o[p] == null) { if (method === 'GET') return null; o[p] = {}; } o = o[p]; }
  if (method === 'GET') return o[k] ?? null;
  if (method === 'DELETE') delete o[k]; else o[k] = body;
  LS.set('db', all); return body;
}
async function api(path, method = 'GET', body) {
  if (DEMO) return demoApi(path, method, body);
  let r; try { r = await fetch(DB + path + '.json', { method, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) }); } catch (e) { throw new Error('인터넷 연결을 확인해 주세요.'); }
  if (!r.ok) throw new Error('서버가 잠시 응답하지 않습니다. 조금 뒤 다시 눌러 주세요.');
  return r.json();
}
/* 실패하면 잠깐 쉬었다가 다시 보냅니다 */
async function push(path, method, body, n = 5) { for (let i = 0; ; i++) try { return await api(path, method, body); } catch (e) { if (i >= n) throw e; await wait(500 * 2 ** i); } }

/* ── 잠그기 ── */
const te = new TextEncoder(), td = new TextDecoder(), EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64 = u => { u = new Uint8Array(u); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function pair() { const k = await crypto.subtle.generateKey(EC, true, ['deriveKey']), j = await crypto.subtle.exportKey('jwk', k.privateKey); return { x: j.x, y: j.y, d: j.d }; }
/* 두 사람(내 비밀 열쇠, 상대 공개 열쇠)만 아는 열쇠 */
async function shared(me, you) {
  const j = { kty: 'EC', crv: 'P-256' };
  return crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('jwk', { ...j, x: you.x, y: you.y }, EC, false, []) }, await crypto.subtle.importKey('jwk', { ...j, x: me.x, y: me.y, d: me.d }, EC, false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/* tag가 다르면 풀리지 않으므로, 다른 칸의 글을 옮겨 붙여도 소용없습니다 */
async function enc(key, tag, o) { const iv = rnd(12); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(tag) }, key, te.encode(JSON.stringify(o)))); }
async function dec(key, tag, s) { const [a, b] = String(s).split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(a), additionalData: te.encode(tag) }, key, un64(b)))); }
const secKey = async s => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode('hanbanvote|' + s)), 'AES-GCM', false, ['encrypt', 'decrypt']);

function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; p += `M${x + 2} ${y + 2}h${w}v1h-${w}z`; x += w; }
  return `<svg class="qr" role="img" aria-label="학생 입장 QR" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path fill="#111" d="${p}"/></svg>`;
}
const stuUrl = c => `${HOME}#j=${c}`, brdUrl = c => `${HOME}#b=${c}`, teaUrl = (c, s) => `${HOME}#t=${c}.${s}`;

/* ── 소리. 파일 없이 만듭니다. 화면을 한 번 누른 뒤부터 납니다 ── */
const SND = {
  on: LS.get('snd', true), x: null, roll: 0,
  tone(f, at, len, vol, type = 'triangle') { const x = this.x, o = x.createOscillator(), g = x.createGain(), t = x.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(x.destination); o.start(t); o.stop(t + len); },
  play(k) {
    clearInterval(this.roll); if (!this.on || !this.x) return;
    if (k === 'tick') { this.tone(620, 0, .09, .25); this.tone(930, .05, .1, .15); }
    if (k === 'hold') { let v = .1; const hit = () => { this.tone(82, 0, .11, v, 'sine'); this.tone(82, .09, .1, v * .8, 'sine'); v = Math.min(.5, v + .02); }; hit(); this.roll = setInterval(hit, 190); }
    if (k === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { this.tone(f, i * .14, i > 4 ? .9 : .22, .28); this.tone(f / 2, i * .14, .25, .15); });
    if (k === 'tie') [392, 370, 349].forEach((f, i) => this.tone(f, i * .22, .3, .22));
  }
};
addEventListener('pointerdown', () => { try { SND.x = SND.x || new (window.AudioContext || window.webkitAudioContext)(); if (SND.x.state === 'suspended') SND.x.resume(); } catch (e) { } });
/* 선거 중에 화면이 꺼지지 않게 */
let awake; const stay = async () => { try { if (!document.hidden && navigator.wakeLock && (!awake || awake.released)) awake = await navigator.wakeLock.request('screen'); } catch (e) { } };
