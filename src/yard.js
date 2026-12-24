/* The free roam: an old log yard beside the trail, given up years ago. The rain has cut the bare clay to pieces since, and the convoy has laid a circuit round it.
 *
 * This file is the plan: where the ridge stands, where the tracks run, which logs lie in them. s runs east along the yard, d to the left (north), in metres.
 * tools/make_yard.mjs heaps the land up from it, lets it rain on it for a few years and writes assets/yard.bin. World reads that and adds what is finer than its squares.
 * Whoever moves a track or a hill here has to run that tool again (the tests say so if somebody forgets). Pure arithmetic, no three.js. */
import { noise } from './world.js';      // the two files need each other: nothing here may use it before a function is called
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
export const SIZE = { len: 480, half: 76, cell: 0.4 };      // the yard, and the squares of yard.bin

/** The creek: how far east its middle is, d metres to the left of the middle road. It wanders. */
export const creek = (d) => 236 + 8.5 * Math.sin(d / 14 + 0.15) + 3.2 * Math.sin(d / 5.9 + 2) * smooth(6, 16, Math.abs(d));

/** Ways through the yard: points [s, d] and, where it matters, how high the way is there (metres above the level of the paddock). w: half its width. soft: over how many metres its ups and downs are evened out; keep: how much of what the rain has cut it keeps. */
export const WAYS = {
  race: { closed: 1, w: 3.7, soft: 7, keep: 0.05, p: [[72, -31], [104, -34], [140, -40], [172, -49], [200, -57], [226, -57], [252, -50], [282, -43], [308, -47], [334, -43], [354, -30, 1.1], [372, -23, 0.9], [394, -21, 0.7], [420, -19], [441, -6], [449, 14], [441, 35], [420, 48], [396, 55], [378, 58.5, 3.0], [360, 60], [332, 57], [306, 52], [280, 55], [250, 58], [222, 56], [196, 53], [160, 53], [124, 53], [92, 50], [62, 41], [41, 22], [37, -3], [49, -23]] },
  road: { w: 2.6, soft: 5, keep: 0.12, p: [[84, 0], [112, 3], [142, -1], [174, 2], [204, 0, 0.3], [222, 0, 0.2], [250, 0, 0.2], [266, 2], [284, 8], [300, 12]] },
  easy: { w: 2.3, soft: 2.6, keep: 0.35, p: [[284, 8], [304, 5], [322, 3], [338, 6], [352, 3], [364, 6]] },
  logs: { w: 2.3, soft: 1.9, keep: 0.45, p: [[300, 12], [316, 19], [334, 20], [350, 22], [365, 21]] },
  steep: { w: 2.3, soft: 1.5, keep: 0.5, p: [[300, 12], [314, 30], [330, 36], [346, 34], [357, 30], [366, 24]] },
  crest: { w: 2.1, soft: 3, keep: 0.25, p: [[366, 25], [365, 10], [367, -3], [370, -10, 5.0], [371, -16, 4.85]] },
  south: { w: 2.1, soft: 3, keep: 0.25, p: [[372, -30, 4.85], [374, -36, 5.0], [373, -47], [360, -57], [340, -57], [322, -50]] },
  slide: { w: 2.4, soft: 3.2, keep: 0.25, p: [[365, 14], [378, 14], [392, 11], [406, 4], [418, -8], [424, -17]] },
  drop: { w: 2.2, soft: 1.8, keep: 0.45, p: [[366, 24], [378, 27], [390, 29], [404, 31], [422, 33], [440, 34]] },
  ruts: { w: 2.6, soft: 6, keep: 0.1, p: [[112, 3], [126, 12], [146, 16.5], [172, 15], [194, 17], [208, 9], [218, 0]] },
  twist: { w: 2.2, soft: 7, keep: 0.05, p: [[98, 2], [110, 20], [124, 30], [146, 32.5], [168, 32], [188, 28], [198, 18]] },
  bank: { w: 2.0, soft: 4, keep: 0.2, p: [[204, 2], [213, 12], [219, 24], [217, 37], [207, 49]] },
  deep: { w: 2.3, soft: 3, keep: 0.2, p: [[196, 0], [212, -9], [224, -17], [238, -21], [252, -18], [268, -9], [284, 6]] },
  pit: { w: 2.8, soft: 5, keep: 0.1, p: [[80, -5], [70, -13], [60, -22], [60, -27]] },
  marsh: { w: 3, soft: 6, keep: 0.1, p: [[100, -3], [118, -13], [134, -19], [186, -21], [202, -15], [212, -9]] },
};
export const BOG = { s: 160, d: -20, a: 27, b: 10.5 };      // the middle of the bog and how far it reaches along and across
/** How far into the bog a place is: 1 in its middle, 0 on its shore, less outside. */
export const bogAt = (s, d) => 1 - Math.hypot((s - BOG.s) / BOG.a, (d - BOG.d) / BOG.b);

/** The ridge: [s, d, height, how far its foot is to the west, to the east]. */
export const RIDGE = [[388, 50, 1.5, 22, 20], [374, 40, 7, 34, 30], [367, 23, 14.2, 39, 38], [365, 8, 10.5, 40, 36], [370, -10, 5.4, 34, 32], [372, -23, 5.0, 26, 28], [374, -36, 5.4, 24, 26], [380, -50, 3.6, 20, 20], [386, -62, 1, 16, 16]];
export const CUT = { s: 372, d: -23, floor: 3.4, top: 5.9 };      // where the circuit goes through it: half the width at the bottom and at the top

/** The bridge over the cut has no floor: two pairs of trunks, and a wheel runs in the groove between the two of a pair. v: how far from its middle line they lie. */
export const SPAN = { s: 371.6, d: -23, half: 7.0, logs: [-0.965, -0.525, 0.525, 0.965], r: 0.235 };

/** Trees they left standing when they cleared it: something to winch from beside the bog, the creek and at the top of every climb. */
export const TREES = [[130, -33], [150, -8.5], [186, -30], [196, -26], [160, -33.5], [214, -20], [250, -29], [255, -11], [219, 6], [250, 7.5], [213, 44], [100, 26], [150, 24], [178, 24], [120, 9], [186, 7.5], [262, 40], [288, 42], [300, 25], [322, 11.5], [318, 28], [337, 28], [338, 13], [352, 14], [353, 38], [372, 31], [375, 8], [373, 19], [361, -4], [377, -9], [381, -33], [366, -42], [392, 21], [397, -2], [412, 20], [426, 22], [410, 40], [388, 42], [330, -30], [306, -30], [300, -58], [340, -66], [400, -34], [424, -34], [60, 22], [70, 28], [108, -20], [84, 34]];
/** How far the forest stands back from the middle, on either side: it was never cut in a straight line. */
export const edge = (s, e) => 63 * smooth(4, 38, s) * (1 - smooth(SIZE.len - 34, SIZE.len - 6, s)) + 4 * noise(s / 17, e * 9) + 2.2 * noise(s / 5.5, e * 5 + 30);

export const WATER = -1.15;      // how high the creek stands, measured from the paddock like all heights here
export const PADDOCK = { s: 84, d: 0, a: 24, b: 17 };      // level ground, where the convoy has parked
/** What the bulldozers left behind: [s, d, radius, height]. Something to climb on wherever one happens to be. */
export const HEAPS = [[128, -28, 6, 1.7], [196, 38, 7, 2.2], [182, -37, 6, 1.6], [272, 27, 9, 2.6], [290, -18, 8, 2.2], [262, -32, 6, 1.4], [306, 34, 6, 1.5], [104, 38, 7, 1.8], [420, 6, 6, 1.6], [340, -18, 7, 1.6]];

/** How the circuit leans in its bends, for every point of its line: f(i, v) = how much higher it is v metres to the left of its middle. The outside rises, and ends in a berm that holds whoever comes too fast. */
export function banks(T, w = 3.7) {
  const n = T.n, K = new Float32Array(n), B = new Float32Array(n), a = Math.round(2.5 / T.step), q = Math.round(4 / T.step); for (let i = 0; i < n; i++) { const p = (i - a + n) % n, o = (i + a) % n; let e = Math.atan2(T.TD[o], T.TS[o]) - Math.atan2(T.TD[p], T.TS[p]); if (e > Math.PI) e -= 2 * Math.PI; if (e < -Math.PI) e += 2 * Math.PI; K[i] = e / (2 * a * T.step); }
  for (let i = 0; i < n; i++) { let v = 0, m = 0; for (let j = -2 * q; j <= 2 * q; j++) { const g = Math.exp(-0.5 * (j / q) ** 2); v += K[(i + j + n) % n] * g; m += g; } B[i] = v / m; }      // bends to the left are positive
  return (i, v) => { const k = B[i % n], out = v * -Math.sign(k), t = Math.min(1, Math.abs(k) / 0.040); return clamp(out, -w, w + 1.5) * 0.20 * smooth(0.15, 1, t) + 1.15 * smooth(0.35, 1, t) * smooth(w * 0.45, w + 1.6, out) * (1 - 0.5 * smooth(w + 1.8, w + 4, out)); };
}

/** A number that changes with the plan: yard.bin carries the one it was made from. */
export const mark = () => { const t = JSON.stringify([SIZE, WAYS, BOG, RIDGE, CUT, HEAPS, PADDOCK, WATER, [0, 13, -29, 57].map((d) => creek(d).toFixed(3))]); let a = 2166136261; for (let i = 0; i < t.length; i++) a = Math.imul(a ^ t.charCodeAt(i), 16777619) >>> 0; return a; };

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
export function around(line, far, G, f) {
  if (!BUF || BUF.length < G.ns * G.nd) BUF = Object.assign(new Float32Array(G.ns * G.nd).fill(1e9), { U: new Int32Array(G.ns * G.nd) });
  const { n, S, D, TS, TD, step } = line, best = BUF, U = BUF.U, hit = [], every = Math.max(1, Math.round(1 / step));
  for (let i = 0; i < n; i += every) { const a0 = Math.max(0, Math.ceil((S[i] - far - 1) / G.ds)), a1 = Math.min(G.ns - 1, Math.floor((S[i] + far + 1) / G.ds)), b0 = Math.max(0, Math.ceil((D[i] - far - 1 - G.d0) / G.dd)), b1 = Math.min(G.nd - 1, Math.floor((D[i] + far + 1 - G.d0) / G.dd));
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const s = a * G.ds, d = G.d0 + b * G.dd, x = s - S[i], y = d - D[i], along = x * TS[i] + y * TD[i]; if (Math.abs(along) > 0.75) { if (!line.closed && ((i === 0 && along < 0) || (i + every >= n && along > 0))) { /* past the end */ } else continue; } const e = Math.hypot(x, y), k = a * G.nd + b; if (e < best[k]) { if (best[k] > 1e8) hit.push(k); best[k] = e; U[k] = i; } } }
  for (const k of hit) { best[k] = 1e9; const s = Math.floor(k / G.nd) * G.ds, d = G.d0 + (k % G.nd) * G.dd; let e = 1e9, j = 0; const c = U[k], w = (i) => (line.closed ? (i + n) % n : clamp(i, 0, n)); for (let q = -every - 2; q <= every + 2; q++) { const i = w(c + q), r = (s - S[i]) ** 2 + (d - D[i]) ** 2; if (r < e) { e = r; j = i; } }
    const x = s - S[j], y = d - D[j], along = x * TS[j] + y * TD[j], v = -x * TD[j] + y * TS[j], end = !line.closed && ((j === 0 && along < 0) || (j === n && along > 0)); f(k, j * step + (end ? 0 : along), end ? Math.hypot(x, y) * (v < 0 ? -1 : 1) : v, end); }
}

// ---------- what the circuit and the lanes are made of, finer than yard.bin ----------
/** Along the circuit, metres from the line: rows of humps, and jumps with a flat top, so that a short one does no harm. */
export const WHOOPS = [{ from: 612, n: 13, gap: 6.2, high: 0.50 }], JUMPS = [{ at: 34, up: 11, high: 1.35, flat: 10, down: 13 }];
const bump = (u, q) => { const x = u - q.from; if (x < 0 || x > q.n * q.gap) return 0; const i = Math.floor(x / q.gap); return q.high * (0.88 + 0.24 * noise(i * 3.7, 5)) * (0.5 - 0.5 * Math.cos(x / q.gap * 2 * Math.PI)) ** 1.35 * smooth(0, q.gap, x) ** 0.5; };
const table = (u, q) => { const x = u - q.at; return x < 0 ? 0 : x < q.up ? q.high * (x / q.up) ** 1.55 : x < q.up + q.flat ? lerp(q.high, q.high * 0.86, smooth(0, 0.6, x - q.up)) : q.high * 0.86 * (1 - smooth(0, q.down, x - q.up - q.flat)); };

/** Fills the grid of the world from yard.bin and the plan: heights, how deep and how greasy the mud is, how worked, how bare. */
export function raise(W, bin, { ND, DS, DD, base }) {
  const [id, ns, nd] = new Uint32Array(bin, 0, 4), n = ns * nd, H16 = new Uint16Array(bin, 16, n), B8 = new Uint8Array(bin, 16 + 2 * n, n), W8 = new Uint8Array(bin, 16 + 3 * n, n), NS = W.ns, N = NS * ND, C = SIZE.cell, HF = SIZE.half; if (id !== mark()) console.warn('assets/yard.bin was made from another plan: run node tools/make_yard.mjs');
  const { h, soft, slick, churn } = W, bare = W.bare, cub = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2];
  // from squares of 40 cm to the fine ones: first along d, then along s, so that nothing has corners
  const col = Array.from({ length: ND }, (_, j) => { const v = clamp(((j - (ND - 1) / 2) * DD + HF) / C, 1, nd - 3.001), b = v | 0; return [b, cub(v - b), v - b]; }), rows = new Float32Array(ns * ND), rb = new Float32Array(ns * ND), rw = new Float32Array(ns * ND);
  for (let i = 0, k = 0; i < ns; i++) for (let j = 0; j < ND; j++, k++) { const [b, c, t] = col[j], q = i * nd + b; rows[k] = (H16[q - 1] * c[0] + H16[q] * c[1] + H16[q + 1] * c[2] + H16[q + 2] * c[3]) / 200 - 20; rb[k] = lerp(B8[q], B8[q + 1], t); rw[k] = lerp(W8[q], W8[q + 1], t); }
  // how far from a way every place is, and where along it
  const G = { ns: NS, nd: ND, ds: DS, dd: DD, d0: -HF }, lane = new Uint8Array(N), U = new Float32Array(N), V = new Float32Array(N), ids = Object.keys(WAYS), E = new Float32Array(N).fill(99); W.lines = {};
  ids.forEach((name, q) => { const w = WAYS[name], T = W.lines[name] = trace(w); around(T, w.w + 3, G, (k, u, v, end) => { const e = Math.abs(v) - w.w + (name === 'race' ? -1.2 : 0); if (e < E[k] && !(end && Math.abs(v) > 1)) { E[k] = e; lane[k] = q + 1; U[k] = u; V[k] = v; } }); }); const [RACE, RUTS, TWIST, EASY, LOGS, STEEP, DROP] = ['race', 'ruts', 'twist', 'easy', 'logs', 'steep', 'drop'].map((q) => ids.indexOf(q) + 1);
  for (let i = 0, k = 0; i < NS; i++) {
    const s = i * DS, u = clamp(s / C, 1, ns - 3.001), a = u | 0, c = cub(u - a), t = u - a, x = W.px[i], z0 = W.pz[i], r0 = (a - 1) * ND;
    for (let j = 0; j < ND; j++, k++) {
      const d = (j - (ND - 1) / 2) * DD, z = z0 - d, q = r0 + j; let y = rows[q] * c[0] + rows[q + ND] * c[1] + rows[q + 2 * ND] * c[2] + rows[q + 3 * ND] * c[3]; const b = lerp(rb[q + ND], rb[q + 2 * ND], t) / 255, w = lerp(rw[q + ND], rw[q + 2 * ND], t) / 255, l = lane[k], e = E[k], on = l ? 1 - smooth(-0.6, 0.8, e) : 0, v = V[k], g = U[k];
      const n1 = noise(x * 1.7, z * 1.7), n2 = noise(x * 3.9, z * 3.9), n3 = noise(x / 2.3, z / 2.3), patch = clamp(0.5 + 0.5 * n3 + 0.3 * n1, 0, 1), shore = 1 - smooth(4, 8, Math.abs(s - creek(d))), hill = l === EASY || l === LOGS || l === STEEP || l === DROP;
      let mud = (0.015 + 0.035 * patch * b + 0.06 * w * b) * (1 - 0.8 * shore), grease = 0.30 + 0.30 * w - 0.2 * shore, work = b * (0.16 + 0.22 * patch) + 0.35 * w * b, lump = lerp(0.075, 0.034, b);
      if (l === RACE) {                                                    // graded and driven hard: firm, with a few shallow ruts and washboard where they brake
        const way = 1 - smooth(-0.4, 1.5, e); for (const o of WHOOPS) y += way * bump(g, o) * (1 + 0.10 * noise(g / 5, v * 0.7)); for (const o of JUMPS) y += (1 - smooth(-0.3, 1.0, e)) * table(g, o); const r = on * (hump(v, 0.9 * noise(g / 37, 3) + 0.78, 0.5) + hump(v, 0.9 * noise(g / 37, 3) - 0.78, 0.5)); y -= 0.045 * r; mud = lerp(mud, 0.012 + 0.022 * patch + 0.02 * w, way); grease = lerp(grease, 0.16 + 0.14 * patch, way); work = lerp(work, 0.20 + 0.28 * patch + 0.25 * r, way); lump = lerp(lump, 0.012, way);
      } else if (l === RUTS) { const m = noise(g / 8.5, 2.2) * Math.sign(v), r = hump(v, 0.76, 0.36) + hump(v, -0.76, 0.36), f = on * smooth(6, 18, g) * (1 - smooth(W.lines.ruts.len - 18, W.lines.ruts.len - 6, g)); y -= f * 0.20 * r * (1 + 0.5 * m); y += f * 0.065 * (hump(v, 1.32, 0.3) + hump(v, -1.32, 0.3)); mud += f * (0.05 + 0.07 * patch); grease += 0.35 * f; work = Math.max(work, f * (0.35 + 0.4 * r)); }
      else if (l === TWIST) { const f = on * smooth(24, 28, g) * (1 - smooth(76, 80, g)), p = g / 2.794 * Math.PI / 2; y += 0.36 * f * (hump(v, 0.74, 0.62) * Math.sin(p) ** 2 + hump(v, -0.74, 0.62) * Math.cos(p) ** 2); lump = lerp(lump, 0.02, f); }      // heaps in turn under the left and the right wheels, a wheelbase apart, so that opposite corners go up together
      else if (hill) { lump = lerp(lump, 0.062, on); y += on * 0.085 * noise(x * 0.9 + 9, z * 0.9); mud = lerp(mud, 0.02 + 0.03 * patch, on); grease = lerp(grease, 0.24, on); work = Math.max(work, on * (0.25 + 0.35 * patch)); }
      else if (l) { const r = on * (hump(v, 0.76, 0.42) + hump(v, -0.76, 0.42)); y -= 0.05 * r * (1 + 0.5 * n3); mud = lerp(mud, 0.02 + 0.04 * patch + 0.05 * w, on); work = Math.max(work, on * (0.2 + 0.2 * patch) + 0.25 * r); lump = lerp(lump, 0.03, on); }
      const m = bogAt(s, d); if (m > -0.25) { const f = smooth(-0.12, 0.12, m), mid = smooth(0, 0.55, m); y -= 0.6 * f * Math.max(0, noise(s / 3, d / 3 + 5) + 0.25); mud = lerp(mud, 0.24 + 0.27 * mid + 0.055 * patch, f); grease = lerp(grease, 1, f); work = lerp(work, 0.95, f); lump = lerp(lump, 0.10, f); }      // holes that others dug: over a smooth floor she ploughs right through at full throttle, however soft it is. It gets worse towards the middle, from whichever side you come
      y += lump * (n1 + 0.7 * n2) + 0.05 * (1 - on) * n3 + 0.10 * (1 - b) * noise(x * 0.6, z * 0.6);
      h[k] = base + y; soft[k] = mud; slick[k] = clamp(grease, 0, 1); churn[k] = clamp(work, 0, 1); bare[k] = 255 * b;
    }
  }
}
