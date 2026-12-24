/* Heaps up the log yard of the free roam and lets it rain on it for some years: node tools/make_yard.mjs [folder for pictures]
 * Reads the plan in src/yard.js, writes assets/yard.bin: for every 40 cm of the yard its height, how bare it is and how wet. Takes about a quarter of a minute; the same plan always gives the same yard. */
import fs from 'fs'; import { SIZE, WAYS, BOG, RIDGE, CUT, SPAN, HEAPS, PADDOCK, WATER, creek, trace, around, banks, mark } from '../src/yard.js'; import { clamp, lerp, smooth, noise, rng } from '../src/world.js';
const C = SIZE.cell, NS = Math.round(SIZE.len / C) + 1, ND = Math.round(2 * SIZE.half / C) + 1, N = NS * ND, D0 = -SIZE.half, G = { ns: NS, nd: ND, ds: C, dd: C, d0: D0 }, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), 's ', ...a);
const each = (f) => { for (let i = 0, k = 0; i < NS; i++) for (let j = 0; j < ND; j++, k++) f(k, i * C, D0 + j * C, i, j); }, bell = (x) => Math.exp(-0.5 * x * x);

// ---------- 1. the land as it was heaped up ----------
/** The ridge: along its crest height and width change from point to point; its flanks are steepest half way down. */
function ridge(s, d) {
  let best = 0; for (let i = 0; i < RIDGE.length - 1; i++) { const a = RIDGE[i], b = RIDGE[i + 1], x = b[0] - a[0], y = b[1] - a[1], t = clamp(((s - a[0]) * x + (d - a[1]) * y) / (x * x + y * y), 0, 1), e = Math.hypot(s - a[0] - x * t, d - a[1] - y * t), w = lerp(a[s < a[0] + x * t ? 3 : 4], b[s < a[0] + x * t ? 3 : 4], t) * (1 + 0.16 * noise(s / 15 + 3, d / 15)), h = lerp(a[2], b[2], t);
    if (e < w) best = Math.max(best, h * Math.cos(Math.PI / 2 * e / w) ** 1.7); }
  return best;
}
const h = new Float32Array(N), hard = new Float32Array(N); each((k, s, d) => {
  let y = 2.1 * noise(s / 47 + 7, d / 47) + 1.0 * noise(s / 21, d / 21 + 9) + 0.35 * noise(s / 9, d / 9 + 30);
  const c = Math.abs(s - creek(d)); y -= 0.8 * (1 - smooth(5, 34, c)); { const e = s - creek(d) + 21 + 5 * noise(d / 15, 4); y -= 1.7 * smooth(-1.4, 1.4, e) * (1 - smooth(8, 26, s - creek(d))); }      // the creek runs in a valley of its own, and on its western side the higher ground breaks off in a bank
  y -= 1.5 * smooth(-0.35, 0.35, 1 - Math.hypot((s - BOG.s) / (BOG.a + 7), (d - BOG.d) / (BOG.b + 5)));       // the bog lies in a hollow
  for (const [a, b, r, m] of HEAPS) y += m * Math.max(0, 1 - Math.hypot((s - a) / (r * (1 + 0.2 * noise(d / 5, a))), (d - b) / r) ** 2) ** 1.4;      // what the bulldozers pushed together
  y = lerp(y, 0.25 * noise(s / 25, d / 25), 1 - smooth(0.75, 1.35, Math.hypot((s - PADDOCK.s) / PADDOCK.a, (d - PADDOCK.d) / PADDOCK.b)));
  h[k] = y + ridge(s, d);
});
each((k, s, d) => { hard[k] = clamp(0.62 + 0.55 * noise(s / 13 + 50, d / 13) + 0.3 * noise(s / 5, d / 5 + 70), 0.12, 1.3); });      // roots and ironstone hold it together here and there
log('heaped up, highest', Math.max(...RIDGE.map((r) => r[2])), 'm');

// ---------- 2. years of rain: water gathers, and where much of it runs fast it cuts ----------
/** The creek carries away what gets into it: its bed is the lowest place for all of the water. */
const bed = (s, d) => { const e = Math.abs(s - creek(d)), deep = lerp(0.62, 0.30, Math.max(bell((d - 57) / 7), bell((d + 57) / 7))) + 0.42 * bell((d + 20) / 5.5) + 0.2 * bell(d / 5); return WATER - deep * (1 - 0.55 * smooth(1.2, 4, e)) + 1.6 * smooth(3.4, 7.5, e) * (1 - 0.72 * Math.max(bell((d - 57) / 6), bell((d + 57) / 6), bell((d + 20) / 6))) + 0.10 * noise(s / 1.7, d / 1.7); };
const river = () => each((k, s, d) => { const e = Math.abs(s - creek(d)); if (e < 9) h[k] = lerp(Math.min(h[k], bed(s, d) + 2.5 * smooth(4, 9, e)), h[k], smooth(6, 9, e)); }); river();
{ // on squares of 80 cm: every square passes its water on to the lower ones around it
  const n = (NS + 1) >> 1, m = (ND + 1) >> 1, H = new Float32Array(n * m), K = new Float32Array(n * m), A = new Float32Array(n * m), I = Array.from({ length: n * m }, (_, i) => i), W = new Float32Array(n * m), B = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]], X = 2 * C;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { H[i * m + j] = h[2 * i * ND + 2 * j]; K[i * m + j] = hard[2 * i * ND + 2 * j]; } const was = H.slice(), R = rng(5);
  for (let year = 0; year < 70; year++) {
    fill(H, n, m, W); I.sort((a, b) => W[b] - W[a]); A.fill(X * X);
    for (const k of I) { const i = k / m | 0, j = k % m; let sum = 0; const f = []; for (const [a, b, l] of B) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= n || q >= m) continue; const drop = (W[k] - W[p * m + q]) / l / X; if (drop > 0) { const g = drop ** 1.6; f.push([p * m + q, g]); sum += g; } } for (const [q, g] of f) A[q] += A[k] * g / sum; }
    for (let q = I.length - 1; q >= 0; q--) { const k = I[q], i = k / m | 0, j = k % m; if (i < 1 || j < 1 || i >= n - 1 || j >= m - 1) continue; let low = 0; for (const [a, b, l] of B) low = Math.max(low, (H[k] - H[(i + a) * m + j + b]) / l / X);
      // cuts: with the root of the water times the slope. The clay lies in beds, some of them harder: they stand out as ledges
      const z = H[k], ledge = 0.45 + 0.55 * smooth(-0.35, 0.35, Math.sin(z * 2.9 + 1.3 * noise(i / 28, j / 28))), dz = 0.0125 * Math.sqrt(Math.max(0, A[k] - 3)) * low * ledge / K[k] * (0.7 + 0.6 * R()); H[k] -= Math.min(dz, 0.45 * low * X, 0.16); }
    const old = H.slice(); for (let i = 1; i < n - 1; i++) for (let j = 1; j < m - 1; j++) { const k = i * m + j, mean = (old[k - 1] + old[k + 1] + old[k - m] + old[k + m]) / 4, e = Math.abs(old[k + 1] - old[k - 1]) + Math.abs(old[k + m] - old[k - m]); H[k] += (mean - old[k]) * (e > 2.6 * X ? 0.30 : 0.035); }      // the soil creeps, and what is too steep comes down
    if (year % 10 === 9) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = i * X, d = D0 + j * X, e = Math.abs(s - creek(d)); if (e < 6) H[i * m + j] = Math.min(H[i * m + j], bed(s, d) + 1.2 * smooth(4, 6, e)); }
  }
  const dif = new Float32Array(n * m); for (let k = 0; k < dif.length; k++) dif[k] = H[k] - was[k]; each((k, s, d, i, j) => { const u = Math.min(i / 2, n - 1.001), v = Math.min(j / 2, m - 1.001), a = u | 0, b = v | 0, x = u - a, y = v - b, q = a * m + b; h[k] += lerp(lerp(dif[q], dif[q + 1], y), lerp(dif[q + m], dif[q + m + 1], y), x); });
  log('rained on, deepest gully', (-Math.min(...sample(dif))).toFixed(1), 'm');
}
/** Water level of every square when all hollows are full: from the edges inwards, always the lowest square next. */
function fill(H, n, m, W) {
  W.fill(Infinity); const Q = [], up = (k, v) => { Q.push([v, k]); let i = Q.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, pop = () => { const top = Q[0], e = Q.pop(); if (Q.length) { Q[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[i][0] <= Q[c][0]) break; [Q[i], Q[c]] = [Q[c], Q[i]]; i = c; } } return top; };
  for (let i = 0; i < n; i++) for (const j of [0, m - 1]) { const k = i * m + j; W[k] = H[k]; up(k, H[k]); } for (let j = 1; j < m - 1; j++) for (const i of [0, n - 1]) { const k = i * m + j; W[k] = H[k]; up(k, H[k]); }
  while (Q.length) { const [v, k] = pop(), i = k / m | 0, j = k % m; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= n || q >= m) continue; const c = p * m + q; if (W[c] < Infinity) continue; W[c] = Math.max(H[c], v + 1e-4); up(c, W[c]); } }
}
function sample(a) { const o = []; for (let i = 0; i < a.length; i += 7) o.push(a[i]); return o; }

/** Single drops: each runs downhill, takes soil along while it is fast and drops it where it slows. They cut the fine rills and leave fans of mud at the foot of a slope. */
function drops(count, seed, cut, where) {
  const R = rng(seed), BR = [], r = 2; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const l = Math.hypot(a, b); if (l < r) BR.push([a * ND + b, 1 - l / r]); } const sum = BR.reduce((q, [, w]) => q + w, 0); for (const q of BR) q[1] /= sum;
  for (let n = 0; n < count; n++) {
    let x = 3 + R() * (NS - 7), y = 3 + R() * (ND - 7), dx = 0, dy = 0, v = 1, w = 1, mud = 0; if (where && !where(x * C, D0 + y * C, R)) continue;
    for (let t = 0; t < 72; t++) {
      const i = x | 0, j = y | 0, u = x - i, q = y - j, k = i * ND + j, a = h[k], b = h[k + 1], c = h[k + ND], d = h[k + ND + 1], gx = (c - a) * (1 - q) + (d - b) * q, gy = (b - a) * (1 - u) + (d - c) * u, at = a * (1 - u) * (1 - q) + b * (1 - u) * q + c * u * (1 - q) + d * u * q;
      dx = dx * 0.12 - gx * 0.88; dy = dy * 0.12 - gy * 0.88; const l = Math.hypot(dx, dy); if (l < 1e-6) break; dx /= l; dy /= l; const nx = x + dx, ny = y + dy; if (nx < 3 || ny < 3 || nx > NS - 5 || ny > ND - 5) break;
      const I = nx | 0, J = ny | 0, U = nx - I, V = ny - J, K = I * ND + J, dh = h[K] * (1 - U) * (1 - V) + h[K + 1] * (1 - U) * V + h[K + ND] * U * (1 - V) + h[K + ND + 1] * U * V - at, can = Math.max(-dh, 0.004) * v * w * 3.2;
      if (mud > can || dh > 0) { const put = dh > 0 ? Math.min(dh, mud) : (mud - can) * 0.28; mud -= put; h[k] += put * (1 - u) * (1 - q); h[k + 1] += put * (1 - u) * q; h[k + ND] += put * u * (1 - q); h[k + ND + 1] += put * u * q; }
      else { const take = Math.min((can - mud) * cut / hard[k], -dh); for (const [o, g] of BR) h[k + o] -= take * g; mud += take; }
      v = Math.sqrt(Math.max(0, v * v - dh * 5)); w *= 0.975; x = nx; y = ny; if (w < 0.1) break;
    }
  }
}
drops(260000, 11, 0.24); river(); log('the fine rills');

// ---------- 3. the ways: cut into the slopes and filled up in the hollows, as a bulldozer does ----------
const flow = new Float32Array(N), near = new Float32Array(N).fill(99), raced = new Float32Array(N).fill(99);
const at = (F, s, d) => { const u = clamp(s / C, 0, NS - 1.001), v = clamp((d - D0) / C, 0, ND - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = i * ND + j; return lerp(lerp(F[k], F[k + 1], b), lerp(F[k + ND], F[k + ND + 1], b), a); };
for (const [name, w] of Object.entries(WAYS).sort(([a], [b]) => (a === 'race') - (b === 'race'))) {
  const T = trace(w), n = T.n, P = new Float32Array(n + 1), E = new Float32Array(n + 1), run = (i) => (T.closed ? (i + n) % n : clamp(i, 0, n)), B = name === 'race' ? banks(T) : null;
  for (let i = 0; i <= n; i++) { let m = 0; for (let a = -2; a <= 2; a++) m += at(h, T.S[i] - T.TD[i] * a * w.w * 0.4, T.D[i] + T.TS[i] * a * w.w * 0.4) / 5; E[i] = m; }
  const g = Math.round(w.soft / T.step), even = (F, q) => { const O = new Float32Array(n + 1), W = Array.from({ length: 4 * q + 1 }, (_, i) => bell((i - 2 * q) / q)), S = W.reduce((a, b) => a + b); for (let i = 0; i <= n; i++) { let v = 0; for (let j = 0; j < W.length; j++) v += F[run(i + j - 2 * q)] * W[j]; O[i] = v / S; } return O; }; P.set(even(E, g));
  // where the plan says how high it is, it is that high there, and comes up to it over some metres
  const fix = w.p.map((p, i) => (p.length > 2 ? [i, p[2]] : null)).filter(Boolean); for (let turn = 0; turn < 3; turn++) { const F = fix.map(([q, z]) => { let i = 0; while (i < n && T.K[i] < q) i++; return [i, z - P[i]]; }), O = P.slice(); for (let i = 0; i <= n; i++) { let a = 0, b = 0; for (const [j, e] of F) { let u = Math.abs(i - j); if (T.closed) u = Math.min(u, n - u); const k = bell(u * T.step / 9); a += k * e; b += k; } O[i] += a / Math.max(1, b); } P.set(O); }
  if (!T.closed) for (const [i, end] of [[0, 1], [n, -1]]) { const e = E[i] - P[i]; for (let q = 0; q * T.step < 6; q++) P[clamp(i + end * q, 0, n)] += e * (1 - smooth(0, 6, q * T.step)); }
  const was = h.slice(), rough = w.keep, cut = name === 'race' ? 1.55 : 1.1;
  around(T, w.w + (name === 'race' ? 9 : 5), G, (k, u, v, end) => {
    const i = clamp(Math.round(u / T.step), 0, n), a = Math.abs(v), e = Math.max(0, a - w.w); let y = P[i] + rough * (was[k] - E[i]); if (B) y += B(i, v); if (end && e > 1.5) return;
    if (e < near[k]) near[k] = e; if (B && a < raced[k]) raced[k] = a;
    const hi = y + e * cut + 0.05 * e * e, lo = y - e * 0.62, z = was[k], edge = smooth(0, 1.2, e); h[k] = lerp(lerp(z, y, name === 'race' ? 1 : 1 - 0.15 * rough), clamp(z, lo, hi), edge);
  });
  log(name.padEnd(6), T.len.toFixed(0), 'm, from', Math.min(...P).toFixed(1), 'to', Math.max(...P).toFixed(1), 'm; steepest', (Math.atan(Math.max(...Array.from(P, (v, i) => Math.abs((P[Math.min(n, i + 6)] - P[Math.max(0, i - 6)]) / 12 / T.step)))) * 57.3).toFixed(0), 'degrees');
}
river();
// it has rained since, but less, and next to nothing where there is traffic
drops(120000, 23, 0.13, (s, d, R) => { const i = Math.round(s / C) * ND + Math.round((d - D0) / C); return near[i] > 0.6 || R() < 0.08; });
{ const T = trace(WAYS.race), B = banks(T); void B; around(T, WAYS.race.w, G, (k, u, v) => { const i = k / ND | 0, j = k % ND; if (i < 2 || j < 2 || i > NS - 3 || j > ND - 3) return; flow[k] = (h[k] * 2 + h[k - 1] + h[k + 1] + h[k - ND] + h[k + ND]) / 6; }); for (let k = 0; k < N; k++) if (flow[k]) h[k] = flow[k]; flow.fill(0); }

// ---------- 4. how bare and how wet it is ----------
const W = new Float32Array(N); fill(h, NS, ND, W); { const I = Array.from({ length: N }, (_, i) => i).sort((a, b) => W[b] - W[a]); flow.fill(C * C); for (const k of I) { const i = k / ND | 0, j = k % ND; let sum = 0; const f = []; for (const [a, b, l] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NS || q >= ND) continue; const e = (W[k] - W[p * ND + q]) / l; if (e > 0) { const g = e ** 1.4; f.push([p * ND + q, g]); sum += g; } } for (const [q, g] of f) flow[q] += flow[k] * g / sum; } }
const bare = new Uint8Array(N), wet = new Uint8Array(N); each((k, s, d, i, j) => {
  const x = (h[Math.min(NS - 1, i + 1) * ND + j] - h[Math.max(0, i - 1) * ND + j]) / (2 * C), y = (h[i * ND + Math.min(ND - 1, j + 1)] - h[i * ND + Math.max(0, j - 1)]) / (2 * C), slope = Math.hypot(x, y), n = 0.55 * noise(s / 7, d / 7) + 0.3 * noise(s / 2.6, d / 2.6 + 20) + 0.15 * noise(s / 1.1, d / 1.1), run = Math.log10(Math.max(1, flow[k]));
  const way = 1 - smooth(0.2, 2.6, near[k] + 1.5 * n), steep = smooth(0.36, 0.72, slope + 0.16 * n), rill = smooth(1.05, 2.1, run + 0.45 * n) * smooth(0.05, 0.16, slope), patch = smooth(0.30, 0.52, n + 0.12 * noise(s / 31, d / 31)), shore = 1 - smooth(4, 8.5, Math.abs(s - creek(d)) + 2 * n), yard = 1 - smooth(0.7, 1.15, Math.hypot((s - PADDOCK.s) / PADDOCK.a, (d - PADDOCK.d) / PADDOCK.b) + 0.3 * n);
  bare[k] = 255 * clamp(Math.max(way, steep, rill, 0.85 * patch, shore, yard), 0, 1); wet[k] = 255 * clamp(Math.max(0.9 * smooth(1.5, 3.1, run) * (1 - smooth(0.25, 0.6, slope)), smooth(0.02, 0.22, W[k] - h[k]), 1 - smooth(3.5, 7, Math.abs(s - creek(d)))), 0, 1);
});
const H = new Uint16Array(N); for (let k = 0; k < N; k++) H[k] = clamp(Math.round((h[k] + 20) * 200), 0, 65535); fs.writeFileSync(new URL('../assets/yard.bin', import.meta.url), Buffer.concat([Buffer.from(new Uint32Array([mark(), NS, ND, 0]).buffer), Buffer.from(H.buffer), Buffer.from(bare.buffer), Buffer.from(wet.buffer)])); log('written', ((16 + 4 * N) / 1e6).toFixed(1), 'MB');
if (process.argv[2]) for (const [n, a] of Object.entries({ h, bare: Float32Array.from(bare), wet: Float32Array.from(wet), near })) fs.writeFileSync(`${process.argv[2]}/yard-${n}.f32`, Buffer.from(a.buffer)); void CUT; void SPAN;
