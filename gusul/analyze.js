/* 말소리 분석기 — 16kHz 한 채널 소리만 보고 계산합니다. 인터넷으로 아무것도 보내지 않습니다.
   · 말 빠르기: 모음마다 생기는 소리 봉우리를 세어 분당 글자(음절) 수를 추정
   · 멈춤: 0.5초 이상 말이 끊긴 곳
   · 목소리 크기: 말하는 동안의 평균 크기
   · 군말 후보: 높낮이와 음색이 거의 변하지 않고 0.3초 넘게 이어지는 '어—', '음—' 소리
   받아쓰기를 하지 않으므로 '그니까', '이제' 같은 낱말 군말은 잡지 못합니다(학생이 다시 들으며 직접 표시). */
(function (root) {
  'use strict';
  const SR = 16000, HOP = 160, WIN = 400, N = 512, NB = 20;
  const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), rev = new Uint16Array(N), han = new Float32Array(WIN);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 9; b++) if (i >> b & 1) r |= 1 << (8 - b); rev[i] = r; }
  for (let i = 0; i < WIN; i++) han[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (WIN - 1));
  function fft(re, im) {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= N; s <<= 1) {
      const h = s >> 1, st = N / s;
      for (let i = 0; i < N; i += s) for (let k = 0; k < h; k++) {
        const c = cos[k * st], d = sin[k * st], a = i + k, b = a + h;
        const x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
  const mel = f => 1127 * Math.log(1 + f / 700), hz = m => 700 * (Math.exp(m / 1127) - 1);
  const bin = f => Math.round(f / SR * N);
  const edges = Array.from({ length: NB + 2 }, (_, i) => hz(mel(120) + (mel(5000) - mel(120)) * i / (NB + 1)) / SR * N);
  const pct = (a, p) => { const s = Float32Array.from(a).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
  const smooth = (a, r) => { const o = new Float32Array(a.length); let s = 0; const n = a.length; for (let i = -r; i < n; i++) { if (i + r < n) s += a[i + r]; if (i - r - 1 >= 0) s -= a[i - r - 1]; if (i >= 0) o[i] = s / (Math.min(n - 1, i + r) - Math.max(0, i - r) + 1); } return o; };
  function runs(f, n) { const o = []; let s = -1; for (let i = 0; i <= n; i++) { const v = i < n && f(i); if (v && s < 0) s = i; else if (!v && s >= 0) { o.push([s, i]); s = -1; } } return o; }

  function analyze(x, opt) {
    opt = opt || {};
    const k = opt.k || 1, dur = x.length / SR, nf = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1);
    const bad = why => ({ ok: false, why, dur: +dur.toFixed(1) });
    if (nf < 50) return bad('short');
    let mean = 0; for (let i = 0; i < x.length; i++) mean += x[i]; mean /= x.length;
    const E = new Float32Array(nf), R = new Float32Array(nf), M = new Float32Array(nf * NB), LH = new Float32Array(nf);
    const re = new Float32Array(N), im = new Float32Array(N), P = new Float32Array(N / 2);
    const b0 = bin(250), b1 = bin(3600), l0 = bin(150), l1 = bin(600), h1 = bin(3000);
    let clip = 0;
    for (let f = 0; f < nf; f++) {
      const o = f * HOP; re.fill(0); im.fill(0); let r = 0, pk = 0;
      for (let i = 0; i < WIN; i++) { const v = x[o + i] - mean; r += v * v; const a = v < 0 ? -v : v; if (a > pk) pk = a; re[i] = v * han[i]; }
      if (pk > 0.985) clip++;
      R[f] = 10 * Math.log10(r / WIN + 1e-10);
      fft(re, im);
      let e = 0, lo = 0, hi = 0;
      for (let i = 0; i < N / 2; i++) { const p = P[i] = re[i] * re[i] + im[i] * im[i]; if (i >= b0 && i <= b1) e += p; if (i >= l0 && i < l1) lo += p; else if (i >= l1 && i < h1) hi += p; }
      E[f] = 10 * Math.log10(e / N + 1e-9); LH[f] = 10 * Math.log10((lo + 1e-9) / (hi + 1e-9));
      let ms = 0;
      for (let b = 0; b < NB; b++) {
        const a = edges[b], c = edges[b + 1], d = edges[b + 2]; let s = 0, w = 0;
        for (let i = Math.ceil(a); i <= d; i++) { const g = i <= c ? (i - a) / (c - a) : (d - i) / (d - c); s += P[i] * g; w += g; }
        const v = 10 * Math.log10((w > 0 ? s / w : P[Math.round(c)]) + 1e-7); M[f * NB + b] = v; ms += v;
      }
      ms /= NB; for (let b = 0; b < NB; b++) M[f * NB + b] -= ms;
    }
    const Es = smooth(E, 2), floor = pct(Es, 0.1), peak = pct(Es, 0.95), rp = pct(R, 0.95);
    if (rp < -62) return bad('silent');
    if (peak - floor < 9) return bad('noisy');
    const thr = Math.max(Math.min(floor + 8, peak - 15), peak - 30);

    /* 말하는 구간 */
    const act = new Uint8Array(nf);
    for (let i = 0; i < nf; i++) act[i] = Es[i] > thr ? 1 : 0;
    for (const [a, b] of runs(i => !act[i], nf)) if (a > 0 && b < nf && b - a < 15) act.fill(1, a, b);
    for (const [a, b] of runs(i => act[i], nf)) if (b - a < 8) act.fill(0, a, b);
    const seg = runs(i => act[i], nf);
    if (!seg.length) return bad('silent');
    const st = seg[0][0], en = seg[seg.length - 1][1];
    const pauses = [];
    for (let i = 1; i < seg.length; i++) { const d = (seg[i][0] - seg[i - 1][1]) / 100; if (d >= 0.5) pauses.push([+(seg[i - 1][1] / 100).toFixed(1), +d.toFixed(1)]); }

    /* 목소리 높이(8kHz로 줄여 계산) */
    const y = new Float32Array(x.length >> 1); for (let i = 0; i < y.length; i++) y[i] = (x[2 * i] + x[2 * i + 1]) / 2 - mean;
    const F = new Float32Array(nf), V = new Float32Array(nf), W = 280, L0 = 16, L1 = 107, ac = new Float32Array(L1 + 2);
    for (let f = st; f < en; f++) {
      if (!act[f]) continue;
      const o = f * HOP / 2; if (o + W + L1 + 1 >= y.length) break;
      let e0 = 0; for (let i = 0; i < W; i += 1) e0 += y[o + i] * y[o + i];
      if (e0 < 1e-7) continue;
      let el = 0; for (let i = L0; i < L0 + W; i++) el += y[o + i] * y[o + i];
      let best = 0;
      for (let l = L0; l <= L1; l++) { let s = 0; for (let i = 0; i < W; i += 2) s += y[o + i] * y[o + i + l]; ac[l] = 2 * s / Math.sqrt(e0 * el + 1e-12); if (ac[l] > best) best = ac[l]; el += y[o + l + W] * y[o + l + W] - y[o + l] * y[o + l]; }
      V[f] = best;
      if (best > 0.45) for (let l = L0 + 1; l < L1; l++) if (ac[l] >= best * 0.88 && ac[l] >= ac[l - 1] && ac[l] >= ac[l + 1]) { F[f] = 8000 / l; break; }
    }

    /* 음색 변화량 */
    const D = new Float32Array(nf);
    for (let f = 4; f < nf - 4; f++) { let s = 0; for (let b = 0; b < NB; b++) { const d = (M[(f - 4) * NB + b] + M[(f - 3) * NB + b] - M[(f + 3) * NB + b] - M[(f + 4) * NB + b]) / 2; s += d * d; } D[f] = Math.sqrt(s / NB); }
    const Ds = smooth(D, 2);

    /* 군말 후보 */
    const cand = [];
    let sr = runs(i => act[i] && V[i] > 0.5 && Ds[i] < 4.2 && Es[i] > thr + 3, nf);
    const mg = []; for (const r of sr) { const p = mg[mg.length - 1]; if (p && r[0] - p[1] <= 3) p[1] = r[1]; else mg.push(r.slice()); }
    for (const [a, b] of mg) {
      if (b - a < 24) continue;
      const fs = []; for (let i = a; i < b; i++) if (F[i]) fs.push(12 * Math.log2(F[i])); if (fs.length < (b - a) * 0.6) continue;
      if (pct(fs, 0.85) - pct(fs, 0.15) > 2.6) continue;
      let far = 0; for (let q = 0; q < NB; q++) { const d = M[(a + 2) * NB + q] - M[(b - 3) * NB + q]; far += d * d; }
      if (Math.sqrt(far / NB) > 9) continue;
      let s0 = a, e0 = b; while (s0 > 0 && act[s0 - 1] && a - s0 < 8 && V[s0 - 1] > 0.4) s0--; while (e0 < nf && act[e0] && e0 - b < 8 && V[e0] > 0.4) e0++;
      if (e0 - s0 < 30) continue;
      const g = seg.find(s => s[0] <= a && s[1] >= b) || [a, b];
      const lh = pct(LH.subarray(a, b), 0.5);
      cand.push({ t: +(s0 / 100).toFixed(2), d: +((e0 - s0) / 100).toFixed(2), n: lh > 14 ? 1 : 0, w: s0 - g[0] <= 9 ? 1 : 0, a: s0, b: e0 });
    }

    /* 글자(음절) 수: 소리 봉우리 + 음색이 바뀌는 곳 */
    const inC = i => cand.some(c => c.w && i >= c.a && i < c.b), I = smooth(E, 3);
    let raw = 0, lastPk = -99, lastV = 0, dip = 1e9;
    for (let i = 1; i < nf - 1; i++) {
      if (!act[i]) { dip = -1e9; continue; }
      if (I[i] < dip) dip = I[i];
      if (I[i] > I[i - 1] && I[i] >= I[i + 1] && I[i] > thr + 4 && V[i] > 0.42 && !inC(i)) {
        if (i - lastPk >= 7 && (Math.min(I[i], lastV) - dip >= 1.2 || dip < -1e8)) { raw++; lastPk = i; lastV = I[i]; dip = 1e9; }
        else if (I[i] > lastV) { lastV = I[i]; }
      }
    }
    for (const [a, b] of runs(i => act[i] && V[i] > 0.45 && !inC(i), nf)) {
      let pk = 0, c = 0; for (let i = a + 5; i < b - 5; i++) if (Ds[i] > 5.5 && Ds[i] >= Ds[i - 1] && Ds[i] > Ds[i + 1] && i - pk > 9) { c++; pk = i; }
      raw += Math.max(0, c * 0.12);
    }
    const syl = raw * k, span = (en - st) / 100, fil = cand.filter(c => c.w).reduce((s, c) => s + c.d, 0);
    let pow = 0, cnt = 0; const th = [[], [], []];
    for (let i = st; i < en; i++) if (act[i] && V[i] > 0.4) { const p = Math.pow(10, R[i] / 10); pow += p; cnt++; th[Math.min(2, Math.floor((i - st) / (en - st) * 3))].push(p); }
    const av = a => a.length ? 10 * Math.log10(a.reduce((s, v) => s + v, 0) / a.length) : -99;
    const env = [], step = nf / 120; for (let i = 0; i < 120; i++) { let m = -99; for (let j = Math.floor(i * step); j < Math.max(Math.floor(i * step) + 1, (i + 1) * step) && j < nf; j++) if (Es[j] > m) m = Es[j]; env.push(Math.max(0, Math.min(99, Math.round((m - thr + 4) / (peak + 6 - thr) * 90)))); }
    return {
      ok: true, dur: +dur.toFixed(1), lead: +(st / 100).toFixed(1), span: +span.toFixed(1), raw: +raw.toFixed(1), syl: Math.round(syl),
      spm: Math.round(syl / Math.max(1, span) * 60), pauses, pt: +pauses.reduce((s, p) => s + p[1], 0).toFixed(1),
      vol: +(cnt ? 10 * Math.log10(pow / cnt) : -99).toFixed(1), third: th.map(a => +av(a).toFixed(1)), snr: +(peak - floor).toFixed(0), clip: +(clip / nf).toFixed(4),
      cand: cand.map(({ t, d, n, w }) => ({ t, d, n, w })), env
    };
  }
  root.MalAnalyze = analyze;
  if (typeof module !== 'undefined') module.exports = analyze;
  else if (typeof document === 'undefined') root.onmessage = e => { try { root.postMessage(analyze(e.data.x, e.data.opt)); } catch (err) { root.postMessage({ ok: false, why: 'error', msg: String(err) }); } };
})(typeof self !== 'undefined' ? self : globalThis);
