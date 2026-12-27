/* The free roam: an old log yard beside the trail, given up years ago. The rain has cut the bare clay to pieces since, and the convoy has laid a circuit round it.
 *
 * This file is the plan: where the ridge stands, where the tracks run, which logs lie in them. s runs east along the yard, d to the left (north), in metres.
 * tools/make_yard.mjs heaps the land up from it, lets it rain on it for a few years and writes assets/yard.bin. World reads that and adds what is finer than its squares.
 * Whoever moves a track or a hill here has to run that tool again (the tests say so if somebody forgets). Pure arithmetic, no three.js. */
import { noise } from './noise.js'; import { bumps, grade, lie, loosen, near, piece, pile, rut, spot, wall } from './rough.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
export const SIZE = { len: 480, half: 76, cell: 0.4 };      // the yard, and the squares of yard.bin

/** The creek: how far east its middle is, d metres to the left of the middle road. It wanders. */
export const creek = (d) => 236 + 8.5 * Math.sin(d / 14 + 0.15) + 3.2 * Math.sin(d / 5.9 + 2) * smooth(6, 16, Math.abs(d));

/** Ways through the yard: points [s, d] and, where it matters, how high the way is there (metres above the level of the paddock). w: half its width. tilt: how much its left side is higher. soft: over how many metres its ups and downs are evened out; keep: how much of what the rain has cut it keeps. cut, fill: how steep it is beside it, uphill and downhill. worn: how much lower its middle is than its edges, from all the wheels: that keeps one in it. */
export const WAYS = {
  race: { closed: 1, w: 3.7, soft: 7, keep: 0.05, fill: 0.27, p: [[72, -31], [104, -34], [140, -40], [172, -49], [200, -57], [226, -57], [252, -50], [282, -45], [300, -45], [318, -40.4], [336, -34.6], [354, -28.8, 1.0], [372, -23, 0.9], [390, -17.2, 0.7], [407, -12], [423.5, -7.5], [437.5, 2], [444.5, 16.5], [443, 32.5], [433.5, 45.8], [418.5, 52.3], [397, 56.3], [378, 58.5, 3.0], [360, 60], [332, 57], [306, 52], [280, 55], [250, 58], [222, 56], [196, 53], [160, 53], [124, 53], [92, 50], [62, 41], [41, 22], [37, -3], [49, -23]] },
  road: { w: 2.6, soft: 5, keep: 0.12, p: [[84, 0], [112, 3], [142, -1], [174, 2], [204, 0, 0.3], [222, 0, 0.2], [250, 0, 0.2], [266, 2], [284, 8], [300, 12]] },
  easy: { w: 3.0, soft: 7, keep: 0.05, cut: 1.0, fill: 0.7, worn: 0.12, p: [[284, 8], [303, 2], [320, -4], [337, -8], [353, -8], [366, -5]] },
  logs: { w: 2.8, soft: 9, keep: 0.06, cut: 0.8, fill: 0.40, worn: 0.16, p: [[300, 12], [315, 15], [330, 13], [342, 14.5], [351, 11.5], [358, 8], [365.6, 7.6]] },
  steep: { w: 2.9, soft: 4.2, keep: 0.14, cut: 0.8, fill: 0.38, worn: 0.20, p: [[300, 12], [313, 30], [330, 37], [346, 35], [357, 30], [366, 24]] },
  crest: { w: 2.4, soft: 4, keep: 0.12, cut: 0.8, fill: 0.5, p: [[366, 25], [365, 10], [367, -3], [370, -10, 5.0], [371, -16, 4.85]] },
  south: { w: 2.6, soft: 7, keep: 0.06, cut: 0.7, fill: 0.36, worn: 0.12, p: [[371.6, -30.2, 4.95], [371.6, -35.5, 4.95], [367, -45, 3.7], [355, -54, 1.8], [340, -57.5, 0.2], [326, -53], [314, -43]] },
  slide: { w: 2.7, soft: 4, keep: 0.12, cut: 0.8, fill: 0.42, worn: 0.14, p: [[365, 14], [378, 14], [392, 11], [404, 4], [416, -8]] },
  drop: { w: 2.8, soft: 5, keep: 0.06, cut: 1.0, fill: 0.5, worn: 0.08, p: [[366, 24], [378, 26.5], [390, 29], [404, 31], [422, 33], [440, 34]] },
  ruts: { w: 2.6, soft: 6, keep: 0.1, p: [[112, 3], [126, 12], [146, 16.5], [172, 15], [194, 17], [208, 9], [218, 0]] },
  twist: { w: 2.2, soft: 7, keep: 0.05, p: [[98, 2], [110, 20], [124, 30], [146, 32.5], [168, 32], [188, 28], [198, 18]] },
  bank: { w: 2.4, soft: 4, keep: 0.1, tilt: 0.29, p: [[205, 3], [211, 13], [213, 25], [210, 38], [203, 49]] },
  deep: { w: 2.3, soft: 3, keep: 0.2, p: [[196, 0], [212, -9], [224, -17], [238, -21], [252, -18], [268, -9], [284, 6]] },
  pit: { w: 2.8, soft: 5, keep: 0.1, p: [[80, -5], [70, -13], [60, -22], [60, -27]] },
  marsh: { w: 3, soft: 6, keep: 0.1, p: [[100, -3], [118, -13], [134, -19], [186, -21], [202, -15], [212, -9]] },
};
export const BOG = { s: 160, d: -20, a: 27, b: 10.5 };      // the middle of the bog and how far it reaches along and across
/** How far into the bog a place is: 1 in its middle, 0 on its shore, less outside. */
export const bogAt = (s, d) => 1 - Math.hypot((s - BOG.s) / BOG.a, (d - BOG.d) / BOG.b);

/** The ridge: [s, d, height, how far its foot is to the west, to the east]. */
export const RIDGE = [[388, 50, 1.5, 22, 20], [374, 40, 7, 34, 30], [367, 23, 13.2, 45, 38], [365, 8, 9.8, 43, 36], [369, -9, 7.4, 34, 32], [371.5, -23, 6.4, 27, 28], [374, -36, 6.8, 25, 26], [380, -50, 3.6, 20, 20], [386, -62, 1, 16, 16]];
export const CUT = { s: 372, d: -23, floor: 3.4, top: 6.1, rim: 4.95 };      // where the circuit goes through it: half the width at the bottom and at the top, and how high its rims are where the bridge lies on them

/** The bridge over the cut has no floor: two pairs of trunks, and a wheel runs in the groove between the two of a pair. v: how far from its middle line they lie. */
export const SPAN = { s: 371.6, d: -23, half: 7.4, logs: [-0.98, -0.51, 0.51, 0.98], r: 0.235, pole: 0.10 };      // pole: a thinner one lies in either groove, or a tyre would be squeezed down between the two

/** Trees they left standing when they cleared it: something to winch from beside the bog, the creek and at the top of every climb. */
export const TREES = [[142, -28], [150, -8.5], [188, -31], [160, -33.5], [215, -20], [251, -29], [255, -11], [219, 7], [213, 44], [100, 26], [178, 24], [134, 7], [262, 40], [288, 42], [322, 4.5], [318, 28], [337, 29], [352, 5], [361.7, 32.8], [371.5, 20.5], [376, 7], [379, -33], [357, -44], [398, -2], [414, 21], [388, 43], [328, -27], [300, -58], [342, -66], [402, -35], [60, 24], [108, -20], [84, 34], [154.8, 38]];
/** How far the forest stands back from the middle, on either side: it was never cut in a straight line. */
export const edge = (s, e) => 63 * smooth(4, 38, s) * (1 - smooth(SIZE.len - 34, SIZE.len - 6, s)) + 4 * noise(s / 17, e * 9) + 2.2 * noise(s / 5.5, e * 5 + 30);

export const WATER = -1.15;      // how high the creek stands, measured from the paddock like all heights here
export const PADDOCK = { s: 84, d: 0, a: 24, b: 17 };      // level ground, where the convoy has parked
/** What the bulldozers left behind: [s, d, radius, height]. Something to climb on wherever one happens to be. */
export const HEAPS = [[196, 38, 7, 2.2], [182, -37, 6, 1.6], [272, 27, 9, 2.6], [290, -18, 8, 2.2], [262, -32, 6, 1.4], [306, 34, 6, 1.5], [104, 38, 7, 1.8], [420, 6, 6, 1.6], [340, -18, 7, 1.6]];

/** How the circuit leans in its bends, for every point of its line: f(i, v) = how much higher it is v metres to the left of its middle. The outside rises, and ends in a berm that holds whoever comes too fast. */
export function banks(T, w = 3.7) {
  const n = T.n, K = new Float32Array(n), B = new Float32Array(n), a = Math.round(2.5 / T.step), q = Math.round(4 / T.step); for (let i = 0; i < n; i++) { const p = (i - a + n) % n, o = (i + a) % n; let e = Math.atan2(T.TD[o], T.TS[o]) - Math.atan2(T.TD[p], T.TS[p]); if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; K[i] = e / (2 * a * T.step); }
  for (let i = 0; i < n; i++) { let v = 0, m = 0; for (let j = -2 * q; j <= 2 * q; j++) { const g = Math.exp(-0.5 * (j / q) ** 2); v += K[(i + j + n) % n] * g; m += g; } B[i] = v / m; }      // bends to the left are positive
  return (i, v) => { const k = B[i % n], out = v * -Math.sign(k), t = Math.min(1, Math.abs(k) / 0.040); return clamp(out, -w, w + 1.5) * 0.17 * smooth(0.15, 1, t) + 0.9 * smooth(0.35, 1, t) * smooth(w * 0.45, w + 1.6, out) * (1 - 0.5 * smooth(w + 1.8, w + 4, out)); };
}

/** A number that changes with the plan: yard.bin carries the one it was made from. What hard() lays into the finished ground while the game loads (TWISTER, MIDDLE, RUT, BANK) is not in it, nor are the logs: yard.bin knows nothing of them, and test_yard.mjs watches over the rest of the ground. */
export const mark = () => { const t = JSON.stringify([SIZE, WAYS, BOG, RIDGE, CUT, HEAPS, PADDOCK, WATER, [0, 13, -29, 57].map((d) => creek(d).toFixed(3))]); let a = 2166136261; for (let i = 0; i < t.length; i++) a = Math.imul(a ^ t.charCodeAt(i), 16777619) >>> 0; return a; };

/** Logs across the ways, half buried: the loggers laid them for their tractors, and the rain has washed them free again. [way, from, to (metres along it), one every so many metres, how thick (radius), how far they stick out, how crooked they lie (degrees)]. */
export const LOGS = [['easy', 28, 62, 8, [0.10, 0.13], [0.02, 0.04], 12, 1], ['logs', 17, 33, 3.9, [0.14, 0.22], [0.06, 0.14], 25, 4], ['drop', 17, 42, 9, [0.12, 0.16], [0.03, 0.05], 10, 4], ['slide', 16, 30, 13, [0.12, 0.15], [0.05, 0.08], 12, 3], ['marsh', 6, 26, 9, [0.10, 0.14], [0.05, 0.09], 20, 6], ['bank', 12, 44, 14, [0.10, 0.14], [0.05, 0.09], 20, 7], ['deep', 10, 14, 9, [0.12, 0.15], [0.06, 0.1], 15, 8], ['deep', 78, 88, 9, [0.12, 0.15], [0.06, 0.1], 15, 9]];

// ---------- lines: points every 25 cm along a way, with its direction and how far along it they are ----------
export function trace(way, step = 0.25) {
  const P = way.p, n = P.length, C = way.closed, at = (i) => (C ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]), fine = [];
  for (let i = 0; i < (C ? n : n - 1); i++) {      // centripetal Catmull-Rom: it does not overshoot where the points lie at uneven distances
    let [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; if (!C && i === 0) a = [2 * b[0] - c[0], 2 * b[1] - c[1]]; if (!C && i === n - 2) d = [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const k = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1e-6, t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
    for (let j = 0; j < 80; j++) { const t = lerp(t1, t2, j / 80), m = (p, q, u, v) => [0, 1].map((e) => (p[e] * (v - t) + q[e] * (t - u)) / (v - u)), A = m(a, b, 0, t1), B = m(b, c, t1, t2), D = m(c, d, t2, t3); fine.push([...m(m(A, B, 0, t2), m(B, D, t1, t3), t1, t2), i + j / 80]); }
  }
  fine.push(C ? [...P[0].slice(0, 2), n] : [...P[n - 1].slice(0, 2), n - 1]);
  let L = 0; const U = [0]; for (let i = 1; i < fine.length; i++) U.push(L += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const m = Math.round(L / step), S = new Float32Array(m + 1), D = new Float32Array(m + 1), K = new Float32Array(m + 1); for (let i = 0, j = 0; i <= m; i++) { const u = i / m * L; while (j < U.length - 2 && U[j + 1] < u) j++; const t = clamp((u - U[j]) / (U[j + 1] - U[j] || 1), 0, 1); S[i] = lerp(fine[j][0], fine[j + 1][0], t); D[i] = lerp(fine[j][1], fine[j + 1][1], t); K[i] = lerp(fine[j][2], fine[j + 1][2], t); }
  const TS = new Float32Array(m + 1), TD = new Float32Array(m + 1), w = (i) => (C ? (i + m) % m : clamp(i, 0, m)); for (let i = 0; i <= m; i++) { const a = w(i - 2), b = w(i + 2), x = S[b] - S[a], y = D[b] - D[a], l = Math.hypot(x, y) || 1; TS[i] = x / l; TD[i] = y / l; }
  return { len: L, step: L / m, n: m, S, D, TS, TD, K, closed: !!C };      // K: between which of the points of the plan it is, 3.5 is half way from the fourth to the fifth
}
/** For every square of a grid the nearest place on a line, as far as `far` metres off it: f(index, u along the line, v to the left of it). Only the best of them. */
let BUF = null;      // as large as the largest grid so far, and clean again after every use
export const forget = () => { BUF = null; };
export function around(line, far, G, f) {
  if (!BUF || BUF.length < G.ns * G.nd) BUF = Object.assign(new Float32Array(G.ns * G.nd).fill(1e9), { U: new Int32Array(G.ns * G.nd) });
  const { n, S, D, TS, TD, step } = line, best = BUF, U = BUF.U, hit = [], every = Math.max(1, Math.round(1 / step));
  for (let i = 0; i < n; i += every) { const a0 = Math.max(0, Math.ceil((S[i] - far - 1) / G.ds)), a1 = Math.min(G.ns - 1, Math.floor((S[i] + far + 1) / G.ds)), b0 = Math.max(0, Math.ceil((D[i] - far - 1 - G.d0) / G.dd)), b1 = Math.min(G.nd - 1, Math.floor((D[i] + far + 1 - G.d0) / G.dd));
    const past = !line.closed && (i === 0 || i + every >= n), ts = TS[i], td = TD[i]; for (let a = a0; a <= a1; a++) { if (G.skip && G.skip(a)) continue; let c0 = b0, c1 = b1; if (!past) { const x = a * G.ds - S[i]; if (Math.abs(td) > 1e-3) { const p = (-0.75 - x * ts) / td, q = (0.75 - x * ts) / td; c0 = Math.max(b0, Math.floor((D[i] + Math.min(p, q) - G.d0) / G.dd)); c1 = Math.min(b1, Math.ceil((D[i] + Math.max(p, q) - G.d0) / G.dd)); } else if (Math.abs(x * ts) > 0.8) continue; }      // only the squares that lie abreast of this metre
      for (let b = c0; b <= c1; b++) { const s = a * G.ds, d = G.d0 + b * G.dd, x = s - S[i], y = d - D[i], along = x * TS[i] + y * TD[i]; if (Math.abs(along) > 0.75) { if (!line.closed && ((i === 0 && along < 0) || (i + every >= n && along > 0))) { /* past the end */ } else continue; } const e = Math.hypot(x, y), k = a * G.nd + b; if (e < best[k]) { if (best[k] > 1e8) hit.push(k); best[k] = e; U[k] = i; } } } }
  for (const k of hit) { best[k] = 1e9; const s = Math.floor(k / G.nd) * G.ds, d = G.d0 + (k % G.nd) * G.dd; let e = 1e9, j = 0; const c = U[k], w = (i) => (line.closed ? (i + n) % n : clamp(i, 0, n)); for (let q = -every - 2; q <= every + 2; q++) { const i = w(c + q), r = (s - S[i]) ** 2 + (d - D[i]) ** 2; if (r < e) { e = r; j = i; } }
    const x = s - S[j], y = d - D[j], along = x * TS[j] + y * TD[j], v = -x * TD[j] + y * TS[j], end = !line.closed && ((j === 0 && along < 0) || (j === n && along > 0)); f(k, j * step + (end ? 0 : along), end ? Math.hypot(x, y) * (v < 0 ? -1 : 1) : v, end); }
}

// ---------- what the circuit and the lanes are made of, finer than yard.bin ----------
/** Along the circuit, metres from the line: rows of humps, and jumps with a flat top, so that a short one does no harm. */
export const WHOOPS = [{ from: 643, n: 9, gap: 9, high: 0.20 }], JUMPS = [{ at: 34, up: 11, high: 1.85, flat: 8, down: 18 }];
const bump = (u, q) => { const x = u - q.from; if (x < 0 || x > q.n * q.gap) return 0; const i = Math.floor(x / q.gap); return q.high * (0.88 + 0.24 * noise(i * 3.7, 5)) * (0.5 - 0.5 * Math.cos(x / q.gap * 2 * Math.PI)) ** 1.35 * smooth(0, q.gap, x) ** 0.5; };
const table = (u, q) => { const x = u - q.at; return x < 0 ? 0 : x < q.up ? q.high * (x / q.up) ** 1.7 : x < q.up + q.flat ? lerp(q.high, q.high * 0.95, smooth(0, 3, x - q.up)) : q.high * 0.95 * (1 - smooth(0, q.down, x - q.up - q.flat)); };

/** Fills the grid of the world from yard.bin and the plan: heights, how deep and how greasy the mud is, how worked, how bare. */
export function raise(W, bin, { ND, DS, DD, base }) {
  const [id, ns, nd] = new Uint32Array(bin, 0, 4), n = ns * nd, H16 = new Uint16Array(bin, 16, n), B8 = new Uint8Array(bin, 16 + 2 * n, n), W8 = new Uint8Array(bin, 16 + 3 * n, n), NS = W.ns, N = NS * ND, C = SIZE.cell, HF = SIZE.half; if (id !== mark()) console.warn('assets/yard.bin was made from another plan: run node tools/make_yard.mjs');
  const { h, soft, slick, churn } = W, bare = W.bare, cub = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2];
  // from squares of 40 cm to the fine ones: first along d, then along s, so that nothing has corners
  const col = Array.from({ length: ND }, (_, j) => { const v = clamp(((j - (ND - 1) / 2) * DD + HF) / C, 1, nd - 3.001), b = v | 0; return [b, cub(v - b), v - b]; }), rows = new Float32Array(ns * ND), rb = new Float32Array(ns * ND), rw = new Float32Array(ns * ND);
  for (let i = 0, k = 0; i < ns; i++) for (let j = 0; j < ND; j++, k++) { const [b, c, t] = col[j], q = i * nd + b; rows[k] = (H16[q - 1] * c[0] + H16[q] * c[1] + H16[q + 1] * c[2] + H16[q + 2] * c[3]) / 200 - 20; rb[k] = lerp(B8[q], B8[q + 1], t); rw[k] = lerp(W8[q], W8[q + 1], t); }
  // how far from a way every place is, and where along it
  const G = { ns: NS, nd: ND, ds: DS, dd: DD, d0: -HF }, lane = new Uint8Array(N), U = new Float32Array(N), V = new Float32Array(N), ids = Object.keys(WAYS), E = new Float32Array(N).fill(99); W.lines = {};
  ids.forEach((name, q) => { const w = WAYS[name], T = W.lines[name] = trace(w); around(T, w.w + 3, G, (k, u, v, end) => { const e = Math.abs(v) - w.w + (name === 'race' ? -1.2 : 0); if (e < E[k] && !(end && Math.abs(v) > 1)) { E[k] = e; lane[k] = q + 1; U[k] = u; V[k] = v; } }); }); const [RACE, RUTS, EASY, LOGS, STEEP, DROP] = ['race', 'ruts', 'easy', 'logs', 'steep', 'drop'].map((q) => ids.indexOf(q) + 1);
  for (let i = 0, k = 0; i < NS; i++) {
    const s = i * DS, u = clamp(s / C, 1, ns - 3.001), a = u | 0, c = cub(u - a), t = u - a, x = W.px[i], z0 = W.pz[i], r0 = (a - 1) * ND;
    for (let j = 0; j < ND; j++, k++) {
      const d = (j - (ND - 1) / 2) * DD, z = z0 - d, q = r0 + j; let y = rows[q] * c[0] + rows[q + ND] * c[1] + rows[q + 2 * ND] * c[2] + rows[q + 3 * ND] * c[3]; const b = lerp(rb[q + ND], rb[q + 2 * ND], t) / 255, w = lerp(rw[q + ND], rw[q + 2 * ND], t) / 255, l = lane[k], e = E[k], on = l ? 1 - smooth(-0.6, 0.8, e) : 0, v = V[k], g = U[k];
      const n1 = noise(x * 1.7, z * 1.7), n2 = noise(x * 3.9, z * 3.9), n3 = noise(x / 2.3, z / 2.3), patch = clamp(0.5 + 0.5 * n3 + 0.3 * n1, 0, 1), shore = 1 - smooth(4, 8, Math.abs(s - creek(d))), hill = l === EASY || l === LOGS || l === STEEP || l === DROP;
      let mud = (0.015 + 0.035 * patch * b + 0.06 * w * b) * (1 - 0.8 * shore), grease = 0.30 + 0.30 * w - 0.2 * shore, work = b * (0.16 + 0.22 * patch) + 0.35 * w * b, lump = lerp(0.075, 0.034, b);
      if (l === RACE) {                                                    // graded and driven hard: firm, with a few shallow ruts and washboard where they brake
        const way = 1 - smooth(-0.4, 1.5, e); for (const o of WHOOPS) y += way * bump(g, o) * (1 + 0.05 * noise(g / 5, v * 0.7)); for (const o of JUMPS) y += (1 - smooth(0.6, 3.0, e)) * table(g, o); const r = on * (hump(v, 0.9 * noise(g / 37, 3) + 0.78, 0.5) + hump(v, 0.9 * noise(g / 37, 3) - 0.78, 0.5)); y -= 0.045 * r; mud = lerp(mud, 0.012 + 0.022 * patch + 0.02 * w, way); grease = lerp(grease, 0.16 + 0.14 * patch, way); work = lerp(work, 0.20 + 0.28 * patch + 0.25 * r, way); lump = lerp(lump, 0.012, way);
      } else if (l === RUTS) { const m = noise(g / 8.5, 2.2) * Math.sign(v), r = hump(v, 0.76, 0.36) + hump(v, -0.76, 0.36), f = on * smooth(6, 18, g) * (1 - smooth(W.lines.ruts.len - 18, W.lines.ruts.len - 6, g)); y -= f * 0.20 * r * (1 + 0.5 * m); y += f * 0.065 * (hump(v, 1.32, 0.3) + hump(v, -1.32, 0.3)); mud += f * (0.05 + 0.07 * patch); grease += 0.35 * f; work = Math.max(work, f * (0.35 + 0.4 * r)); }
      else if (hill) { lump = lerp(lump, 0.062, on); y += on * 0.085 * noise(x * 0.9 + 9, z * 0.9); mud = lerp(mud, 0.02 + 0.03 * patch, on); grease = lerp(grease, 0.24, on); work = Math.max(work, on * (0.25 + 0.35 * patch)); }
      else if (l) { const r = on * (hump(v, 0.76, 0.42) + hump(v, -0.76, 0.42)); y -= 0.05 * r * (1 + 0.5 * n3); mud = lerp(mud, 0.02 + 0.04 * patch + 0.05 * w, on); work = Math.max(work, on * (0.2 + 0.2 * patch) + 0.25 * r); lump = lerp(lump, 0.03, on); }
      const m = bogAt(s, d); if (m > -0.25) { const f = smooth(-0.12, 0.12, m), mid = smooth(0, 0.55, m); y -= 0.6 * f * Math.max(0, noise(s / 3, d / 3 + 5) + 0.25); mud = lerp(mud, 0.24 + 0.27 * mid + 0.055 * patch, f); grease = lerp(grease, 1, f); work = lerp(work, 0.95, f); lump = lerp(lump, 0.10, f); }      // holes that others dug: over a smooth floor she ploughs right through at full throttle, however soft it is. It gets worse towards the middle, from whichever side you come
      y += lump * (n1 + 0.7 * n2) + 0.05 * (1 - on) * n3 + 0.10 * (1 - b) * noise(x * 0.6, z * 0.6);
      h[k] = base + y; soft[k] = mud; slick[k] = clamp(grease, 0, 1); churn[k] = clamp(work, 0, 1); bare[k] = 255 * b;
    }
  }
  hard(W, { ND, DS, DD, ns: NS, base }); logs(W, { ND, DS, DD });
}
/** Whether she can be set down there: dry, level, and not in the bog. */
export function safe(W, s, d) { const h = (a, b) => W.gridH(s + a, d + b); return s > 24 && s < SIZE.len - 24 && Math.abs(d) < 64 && Math.abs(s - creek(d)) > 8 && bogAt(s, d) < -0.25 && Math.hypot(h(1.8, 0) - h(-1.8, 0), h(0, 1.8) - h(0, -1.8)) < 0.62 && Math.hypot(s - SPAN.s, d - SPAN.d) > 10; }
/** Where the way she is on will have taken her in m metres, the way she faces (fs, fd). Null if there is none near her. */
export function further(W, s, d, fs, fd, m) { let e = 7, L = null, k = 0; for (const T of Object.values(W.lines)) for (let i = 0; i <= T.n; i += 2) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e) { e = r; L = T; k = i; } } if (!L) return null; const i = k + Math.round(m / L.step) * (L.TS[k] * fs + L.TD[k] * fd > 0 ? 1 : -1), j = L.closed ? (i % L.n + L.n) % L.n : clamp(i, 0, L.n); return { s: L.S[j], d: L.D[j] }; }
/** A place beside the way she is on, for the camera that stands there: every 26 m another one, on this side and on that, ahead of her. Null if there is no way near her. */
export function lens(W, s, d, fs, fd, side) {
  let e = 10, L = null, k = 0, w = 0; for (const [n, T] of Object.entries(W.lines)) for (let i = 0; i < T.n; i += 4) { const r = Math.hypot(T.S[i] - s, T.D[i] - d) - (n === 'race' ? 2 : 0); if (r < e) { e = r; L = T; k = i; w = WAYS[n].w; } } if (!L) return null;
  const ahead = L.TS[k] * fs + L.TD[k] * fd > 0 ? 1 : -1, q = Math.round((k * L.step + 13 * ahead) / 26), u = q * 26 + 3, i = L.closed ? (Math.round(u / L.step) % L.n + L.n) % L.n : clamp(Math.round(u / L.step), 0, L.n), o = (side || (q % 2 ? 1 : -1)) * (w + 1.2); return { s: L.S[i] - L.TD[i] * o, d: L.D[i] + L.TS[i] * o, up: q % 3 ? 0.8 : 2.3 };
}
/** What the co-driver says where it matters, once: [s, d, how near, a word for it, the text]. low: only if she is still in high range. */
export const SAY = [[110, 20.2, 6, 'twist', 'Holes and heaps, left and right in turn. Low range, [K] for the diff lock, and then at a walk.'], [335, 13.6, 4, 'heap', 'A heap of logs ahead, higher than her belly. Keep left, there is room past its end.'], [317, 32.6, 4, 'rut', 'A rut like a V. Keep it between your wheels.'], [296, 10, 11, 'low', 'Three ways up. Low range and slowly: stop and press [L]. [K] locks the centre diff.'], [371, -11.5, 4, 'span', 'Bare logs, and nothing between them. Go at a crawl, then your co-driver waves you on to them.'], [371.6, -35, 4, 'span', 'Bare logs, and nothing between them. Go at a crawl, then your co-driver waves you on to them.'], [126, -17, 7, 'bog', 'Soft in there. If she sticks, [Q] takes a cable to a tree.'], [70, -13, 10, 'lap', 'Under the SPECIAL TASK banner the clock starts. One lap is 900 metres.'], [368, 25, 5, 'drop', 'Steep down there on the far side. Low range, first gear, and off the throttle.'], [224, 55, 9, 'whoops', 'Whoops behind the ford. Take them slowly the first time.']];
/** The nearest such place on one of the ways, looking the way that one runs. */
export function home(W, s, d) { let best = { s: 84, d: 0, yaw: 0 }, e = 1e9; for (const T of Object.values(W.lines)) for (let i = 0; i < T.n; i += 4) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e && Math.hypot(T.S[i] - 88, T.D[i] - 11) > 14 && safe(W, T.S[i], T.D[i])) { e = r; best = { s: T.S[i], d: T.D[i], yaw: Math.atan2(T.TD[i], T.TS[i]) }; } } return best; }

/** The end of the steep climb, all of it on one line, from metre `from` of the way straight to the tree on the crest, so that one cable brings her up there: the slope, which no tyre climbs, a landing cut into it, and across the landing the loggers' loading bank, as high as her bonnet. Everything from here on in metres of that line, and m to its left. u: where the bank stands: n trunks, r thick, each so far behind the one under it (back); the clay behind them has been washed out a little (ramp: from where to where it rises); line: how it runs. up, on: the way there and on to the crest, [metre, height over the paddock]; dish: the wheels have worn the slope hollow, so much at its edges. round: the way past it, over its left end, [metre, m to the left, height]. logs: lie half buried across the slope, [metre, r, how far they stand out, turned by]. */
export const BANK = { from: 46, tree: [371.5, 20.5], u: 25.4, foot: 9.28, high: 0.9, n: 3, r: 0.155, back: 0.137, ramp: [0.056, 0.86], mud: 0.18, line: [[-4.3, 0.10], [-1.2, 0], [2.1, 0.04]], up: [[3, 1.5], [19.4, 9.08]], on: [[33, 12.7]], half: 4, dish: 0.45, round: [[18.9, 0.7, 8.95], [21.6, 3.3, 9.28], [25.4, 5.4, 10.36], [29.2, 5.0, 11.34], [33.6, 2.6, 12.55]], logs: [[6.4, 0.18, 0.02, 0.05], [10.9, 0.24, 0.04, -0.06], [15.3, 0.19, 0.01, 0.03]] };
/** The axle twister (ASSUMED: how deep; by trying, see tools/test_slow.mjs): holes that wheels and water have dug, and what they threw up beside them, in turn on the left and on the right, some a wheelbase apart and some not. As in bumps() of rough.js, along the way called twist. */
export const TWISTER = [[30.25, -0.94, 0.28, 1.37, 0.97, 0.34, 0.1], [31.03, 0.66, -0.26, 1.14, 0.71, 0.33], [33.91, -0.67, -0.13, 1.54, 0.75, -0.29], [33.99, 0.83, 0.17, 1.12, 0.9, 0.28], [36.06, 0.95, -0.25, 1.82, 0.69, -0.43], [36.64, -0.6, 0.17, 1.34, 1.08, -0.01, 0.085], [38.68, 1, 0.19, 1.81, 0.78, -0.11], [39.57, -0.63, -0.16, 1.01, 0.69, 0.35], [41.05, 1, 0.24, 1.37, 0.73, -0.09, 0.11], [42.43, -0.77, -0.19, 1.88, 0.98, 0.29], [45.99, -0.76, 0.22, 1.55, 0.69, 0.31], [47.94, 0.89, -0.35, 1.1, 1.19, 0.18], [49.24, -0.64, -0.27, 1.56, 1.12, 0.07], [50.11, 0.98, 0.23, 1.23, 0.96, -0.2, 0.09], [52.11, -0.94, 0.22, 1.09, 1.01, 0.02], [54.03, 0.79, -0.13, 0.81, 0.93, -0.48], [55, -0.98, -0.22, 1.62, 0.78, 0.05], [55.91, 0.88, 0.28, 0.82, 1.05, 0.14, 0.1]];
/** The middle climb: where it leans over to the left (from, to: metres of the way, by: how much for each metre across) and what the water has washed out there under her lower wheels, a heap of logs higher than her belly, with room to get past on its left end, and two logs that lie loose. past: the line that gets her through, [metre, m to the left], ... */
export const MIDDLE = { lean: [33, 42.5, -0.11], wash: [[36.2, 0.95, -0.09, 1.5, 0.85], [39.6, 1.0, -0.12, 1.6, 0.9]], heap: { u: 45.6, from: -3.1, to: 0.62, r: 0.165, rows: [3, 2], step: 0.75, seed: 2 }, loose: [[50.6, 0.125, -0.10], [54.8, 0.135, 0.14]], past: [[32, 0], [35, -0.35], [37.8, -0.3], [42.4, 1.72], [49, 1.72], [52.6, 0]] };
/** The steep climb begins with a rut like a V that the rain has cut across from right to left: she has to keep it between her wheels. [metre, m to the left, how deep], and half its width. */
export const RUT = { half: 0.32, p: [[32.6, -1.15, 0.16], [35.0, -0.90, 0.38], [37.8, -0.40, 0.48], [40.4, 0.05, 0.50], [43.0, 0.55, 0.42], [45.4, 1.05, 0.18]] };
/** What is hard on purpose, finer than yard.bin as well. */
function hard(W, G) {
  bumps(W, W.lines.twist, TWISTER, G); rut(W, W.lines.steep, RUT.p, RUT.half, G);
  { const L = W.lines.logs, M = MIDDLE, [a, b, by] = M.lean; near(piece(L, a, b), 4.6, G, (k, u, v, end) => { if (!end) W.h[k] += by * smooth(a, a + 2.5, u) * (1 - smooth(b - 2.5, b, u)) * clamp(v, -3, 3) * (1 - smooth(3.2, 4.6, Math.abs(v))); }); bumps(W, L, M.wash, G); pile(W, L, M.heap);
    for (const [u, r, turn] of M.loose) { near(piece(L, u - 2, u + 2), 3.3, G, (k, x, v, end) => { const e = x - u - v * Math.sin(turn), f = Math.abs(e) / 0.55; if (!end && f < 1) W.h[k] -= 0.05 * (1 - f * f) * (1 - smooth(2.6, 3.2, Math.abs(v))); }); loosen(W, lie(W, L, { u, from: -2.6, to: 2.5, r, out: 1.4 * r, turn }), { room: 0.22, deep: 0.06 }); } }
  W.steps = bank(W, G); W.twists = [{ L: W.lines.twist, from: 28, to: 59 }];
}

/** The upper end of the steep climb. Returns the two places where the cable helps: the slope and the bank. */
export function bank(W, G, B = BANK) {
  const { base } = G, A = spot(W.lines.steep, B.from), L = trace({ p: [[A.s, A.d], B.tree] }), T = trace({ p: B.round.map(([u, v]) => { const q = spot(L, u, v); return [q.s, q.d]; }) }), Y = B.round.map((p, i) => { let k = 0; while (k < T.n && T.K[k] < i) k++; return [k * T.step, p[2]]; }), more = { L, tree: B.tree, grip: 1.25 };
  grade(W, L, [...B.up, [B.u + B.ramp[0], B.foot], [B.u + B.ramp[1], B.foot + B.high - 0.02], ...B.on], { half: B.half, soft: 1.6, keep: 0.35, base, dish: B.dish, ease: 1.6 }, G); grade(W, T, Y, { half: 1.4, soft: 1.6, keep: 0.3, base, ease: 1.6 }, G);
  near(piece(L, B.u - 8, B.u + 1), 3.6, G, (k, u, v) => { const f = smooth(B.u - 6.4, B.u - 4.6, u) * (1 - smooth(B.u - 0.5, B.u, u)) * (1 - smooth(1.9, 2.8, Math.abs(v))); if (f > 0) { W.soft[k] = lerp(W.soft[k], B.mud, f); W.slick[k] = lerp(W.slick[k], 1, f); W.churn[k] = lerp(W.churn[k], 0.9, f); } });
  for (const [u, r, out, turn] of B.logs) lie(W, L, { u, from: -3.7, to: 3.7, r, out, turn }); return [{ ...spot(L, 11), u: 11, from: -4.2, to: 4.4, reach: 11, id: 'slope', ...more, say: 'Too steep for her tyres. [Q] sends the cable to the tree on top. Then hold [T], with a little [W].' },
    Object.assign(wall(W, L, { u: B.u, foot: base + B.foot, high: B.high, r: B.r, n: B.n, back: B.back, line: B.line, seed: 3 }), more, { id: 'bank', clear: 7, say: 'Too high for her. [Q] sends the cable to the tree above. Then hold [T], with a little [W]. Or round it on the left, with a run-up.' })];
}

/** Lays the logs of the plan into the finished ground, straight, so that they stick out more here and less there. Above each one the soil has gathered, below it the wheels have dug holes. */
function logs(W, { ND, DS, DD }) {
  let q = 0; const R = () => { q = Math.imul(q ^ (q >>> 15), 2246822519) + 0x6D2B79F5 | 0; return ((q ^ (q >>> 13)) >>> 0) / 4294967296; }, X0 = W.px[0], Z0 = W.pz[0], at = (s, d) => W.gridH(s, d);
  for (const [way, from, to, every, thick, out, skew, seed] of LOGS) { const T = W.lines[way], half = WAYS[way].w, rough = clamp(out[1] / 0.11, 0.25, 1); q = 1993 + 77 * seed; for (let i = 0; i < 5; i++) R(); for (let u = from + every * 0.3 * R(); u < to; u += every * (0.75 + 0.5 * R())) {
    const i = Math.round(u / T.step), r = lerp(...thick, R()), a = (R() + R() - 1) * skew / 57.3, l = half + 0.7 + 1.3 * R(), m = (R() - 0.5) * 1.1, ts = T.TS[i], td = T.TD[i], xs = -td * Math.cos(a) - ts * Math.sin(a), xd = ts * Math.cos(a) - td * Math.sin(a), s = T.S[i] - td * m, d = T.D[i] + ts * m;      // xs, xd: the way the log lies, from its right end to the left one
    let p = 0, k = 0, t2 = 0; const n = 9; for (let j = 0; j < n; j++) { const t = (j / (n - 1) * 2 - 1) * Math.min(l, half), z = at(s + xs * t, d + xd * t); p += z / n; k += z * t; t2 += t * t; } k = k / t2 + (R() - 0.5) * 0.07 * rough; const y = p + lerp(...out, R()) - r, up = Math.sign(at(s + xd * 1.2, d - xs * 1.2) - at(s - xd * 1.2, d + xs * 1.2)) || 1, steep = smooth(0.10, 0.30, Math.abs(at(s + xd * 1.2, d - xs * 1.2) - at(s - xd * 1.2, d + xs * 1.2)) / 2.4);
    for (let b = Math.floor((s - l - 2) / DS); b <= (s + l + 2) / DS; b++) for (let c = Math.floor((d - l - 2) / DD); c <= (d + l + 2) / DD; c++) { const x = b * DS - s, z = c * DD - d, t = x * xs + z * xd, e = (x * xd - z * xs) * up, j = c + (ND - 1) / 2, o = b * ND + j; if (Math.abs(t) > l + 0.6 || Math.abs(e) > 1.7 || b < 0 || b >= W.ns || j < 0 || j >= ND) continue; const end = 1 - smooth(l - 0.5, l + 0.6, Math.abs(t)), top = y + k * t + 0.12 * r, h = W.h[o];
      if (e > 0) W.h[o] = Math.max(h, lerp(h, lerp(top, h, smooth(0.10, 1.5, e)), end * steep)); else W.h[o] = h - end * rough * (0.045 + 0.05 * steep + 0.05 * (hump(t + m, 0.76, 0.5) + hump(t + m, -0.76, 0.5))) * hump(e, -r - 0.32, 0.62); W.soft[o] += 0.03 * end * hump(e, -0.4, 0.7); }
    W.addLog([X0 + s - xs * l, y - k * l, Z0 - d + xd * l], [X0 + s + xs * l, y + k * l, Z0 - d - xd * l], r);
  } }
}
