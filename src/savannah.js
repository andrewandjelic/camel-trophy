/* 1991: a piece of dry savannah in western Tanzania (#plain in the address). A dust road, a flat of black cotton soil, a dry river of sand between steep banks, a hill of granite. Behind its gate, from s 480 on, lies the road to Burundi: road/plan.js.
 *
 * This file is the plan and the ground. s runs along it, the way the road goes, d to the left, in metres; x = s, z = -d, so nothing has to be bent. The fine grid is as wide as that of the yard and more than three times as long; beyond it the same land goes on, only coarser.
 * Pure arithmetic, no three.js: tools/test_plains.mjs drives on it in Node. How it looks is in plain.js and bush.js.
 *
 * What the ground is made of, for every square of the grid, 0..255: sand, black (cotton soil), rock, road (driven bare, dust on it), grass (how thick it stands). */
import { noise } from './noise.js'; import { World, ND, DS, DD, HALF, clamp, lerp, smooth, rng } from './world.js'; import { trace, around, forget } from './yard.js'; import { under, slump, heap, dry, strand } from './soil.js'; import * as ROAD from './road/plan.js'; import { churned } from './trod.js'; import { inland, kept as shore } from './road/shore.js'; import { DEEP, old, section, beyond, ford, carve, floor, bed, trample, stranded, riverside, kept as fords } from './korongo.js'; export { korongo, half, DEEP } from './korongo.js'; import { PATHS, lay, aside, fallen } from './slow91.js'; import { lay as settled, worn, kept as hedges } from './road/plots.js';
const hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); }, PI = Math.PI;
/** The grid: how long it is, half its width, and the squares it is drawn out from. PART: so long is the plain, where the seven trials lie and the herds graze. */
export const SIZE = { len: ROAD.LEN, half: 76, cell: 0.4 }, PART = ROAD.FROM;

/** Ways through it: points [s, d]. w: half the width, soft: over how many metres its ups and downs are evened out, grade: how steep it gets at most (tangent), worn: how deep its two wheel tracks are. The first one wins where two meet. */
export const WAYS = {
  road: { w: 2.2, soft: 9, grade: 0.24, worn: 0.045, p: [[-8, 5], [22, 2], [60, 0], [92, 3], [124, 9], [156, 8], [188, 0], [216, -6], [238, -7], [262, -5], [288, 2], [318, 4], [348, -4], [380, -14], [414, -20], [446, -14], [470, -8], [492, -5]] },
  flat: { w: 1.75, soft: 8, grade: 0.30, worn: 0.07, p: [[100, 3], [112, -10], [126, -24], [148, -34], [172, -38], [194, -40], [212, -47], [228, -52], [246, -54], [264, -50], [282, -42], [302, -30], [318, -14], [326, 3]] },
  bed: { w: 1.8, soft: 6, grade: 0.30, worn: 0.03, p: [[230, -7], [234, 4], [237, 18], [240, 32], [240, 44], [235, 54], [226, 59.5], [206, 56]] },
  north: { w: 1.7, soft: 8, grade: 0.30, worn: 0.05, p: [[206, 56], [180, 52], [150, 46], [120, 42], [92, 34], [76, 18], [70, 1]] },
  slab: { w: 2.3, soft: 5, grade: 0.52, worn: 0, p: [[334, 0], [344, 8], [356, 17], [369, 25], [381, 31.5], [392, 36]] },
  task: { w: 2.6, soft: 10, grade: 0.22, worn: 0.03, p: [[64, 0], [66, -16], [70, -34], [80, -52], [94, -62], [110, -65.5], [130, -67], [150, -68], [170, -68.5], [188, -67], [203, -58], [212, -47]] },
  back: { w: 2.3, soft: 6, grade: 0.46, worn: 0.02, p: [[392, 36], [400, 32], [407, 25], [414, 17], [421, 8], [430, -3], [440, -14]] },
  ...PATHS,
}, OLD = Object.keys(WAYS).filter((k) => !(k in PATHS));      // OLD: those that were there when the trees were sown
/** The flat where the water stands in the rains and leaves its black clay: middle, and how far it reaches along and across. */
export const FLAT = { s: 160, d: -38, a: 46, b: 25 };
export const flatAt = (s, d) => 1 - Math.hypot((s - FLAT.s) / FLAT.a, (d - FLAT.d) / FLAT.b) + 0.16 * noise(s / 13, d / 13) + 0.05 * noise(s / 4, d / 4);

/** The granite hill: domes [s, d, half length, half width, height, turned by, how flat on top]. They stick out of one another, and slabs have come off them in shells. */
export const DOMES = [[393, 38, 27, 19, 6.4, 0.25, 1.5], [409, 45, 18, 14, 8.0, -0.5, 1.7], [376, 48, 16, 11, 5.0, 0.7, 1.4], [370, 26, 17, 9, 2.3, 0.45, 1.2], [411, 24, 19, 10, 2.9, -0.75, 1.15], [350, 40, 8, 5, 1.5, 0.9, 1.1], [434, 50, 9, 7, 2.8, 0.2, 1.3], [452, 22, 6, 4, 1.1, 0, 1]];
const dome = ([s0, d0, a, b, H, t, p], s, d) => { const x = s - s0, y = d - d0, c = Math.cos(t), n = Math.sin(t), r = ((x * c + y * n) / a) ** 2 + ((y * c - x * n) / b) ** 2; return r >= 1.3 ? -1 : H * (1 - r ** p); };
/** How high the rock stands over the level of the plain, and less than nothing beside it. granite.js does the same sums on the graphics card, to paint it: whoever changes one of them changes both. */
export function granite(s, d) {
  if (s < 336 || s > 462 || d < 6 || d > 74) return -9; let y = -9; for (const D of DOMES) { const e = dome(D, s, d), k = Math.max(0, 1.5 - Math.abs(y - e)) / 1.5; y = Math.max(y, e) + 0.375 * k * k; } if (y < -1.5) return y;      // where two of them meet, stone has weathered into the corner: round enough for a bumper to follow
  const w = 0.6 * noise(s / 7.3, d / 7.3) + 0.25 * noise(s / 2.9, d / 2.9), q = (y + 1.5 * noise(s / 10.5, d / 10.5 + 5)) / 0.9, f = q - Math.floor(q), shell = smooth(0.12, 0.5, noise(s / 12 + 9, d / 12 + 31)) * smooth(0.2, 1.4, y);      // shells of rock lie on each other like the skins of an onion. Most of the slope is smooth; here and there one has broken off and left a step
  return y + 0.55 * w + 0.24 * (smooth(0.0, 0.16, f) - f) * shell;
}
/** Where the rock leaves the plain without a step earth lies over it: 0 there, 1 where it is bare. */
export const rim = (s, d) => smooth(0.2, 2.6, Math.min(s - 336, 462 - s, d - 6, 74 - d) + 1.5 * noise(s / 1.7, d / 1.7));
/** Hills of termites: [s, d, radius, height]. As hard as brick. */
export const MOUNDS = [[78, 36, 1.7, 1.9], [136, 27, 1.5, 1.5], [104, -50, 1.3, 1.2], [205, 22, 1.8, 2.1], [207, -17, 1.4, 1.4], [292, 27, 1.7, 1.8], [330, 62, 1.5, 1.7], [356, -34, 1.6, 1.8], [420, -46, 1.4, 1.3], [462, 58, 1.7, 1.9], [52, -44, 1.5, 1.6], [174, 66, 1.4, 1.5]];

/** The special task, as it was driven on the palm flat near Bujumbura (slides by Toshiharu Urabe): over a heap of palm trunks, and further on off an earth bank between two rows of posts. u: how far along its way. trunks: [along the way, height of the middle, r]. */
export const HEAP = { u: 113, half: 3.7, trunks: [[-1.15, 0.12, 0.16], [-0.34, 0.31, 0.17], [0.02, 0.36, 0.17], [0.37, 0.27, 0.17], [0.80, 0.08, 0.16]] }, BANK = { u: 147, up: 7, flat: 3, down: 2.5, h: 1.05, half: 3.3, side: 2.7, left: 4.4 };      // half: half its width on top, side, left: how far its flanks reach; on the left the land lies a metre lower. So wide and so gentle that a wheel over the edge does not turn her over
/** Where a grass fire has gone through a few days ago. The road has stopped it. */
export const burnt = (s, d) => (d > 1 || s < 300 || s > 372 ? -1 : Math.min(1 - Math.hypot((s - 338) / 34, (d + 40) / 38), (-d - 6.5 - 0.14 * Math.abs(s - 330)) / 9) + 0.16 * noise(s / 9, d / 9) + 0.07 * noise(s / 2.7, d / 2.7));

// ---------- the land without its ways ----------
/** Height over the level of the plain. Good for any place, also far outside the grid. */
export function land(s, d) {
  let y = 1.5 * noise(s / 95 + 3, d / 95) + 0.42 * noise(s / 31, d / 31 + 7) + 0.10 * noise(s / 9, d / 9);
  const c = s - old.mid(clamp(d, -260, 260)), in0 = 1 - smooth(150, 230, Math.abs(d)); y -= 0.9 * Math.exp(-((c / 46) ** 2)) * in0; y += 1.3 * Math.exp(-(((s - 396) / 58) ** 2) - ((d - 32) / 50) ** 2);      // old: the wide hollow round the river stays where it was, and with it the plain
  const f = flatAt(s, d); if (f > -0.4) { const k = smooth(-0.35, 0.25, f); y = lerp(y, 0.1 * noise(s / 40, d / 40) - 0.55, k); } y = carve(s, d, y);
  for (const [ms, md, r, H] of MOUNDS) { const e = Math.hypot(s - ms, d - md) / r; if (e < 1.6) y += H * Math.exp(-2.1 * e * e) * (1 + 0.35 * noise(s * 1.3, d * 1.3)) + 0.18 * smooth(1.6, 0.6, e); }
  return y;
}
/** The land everywhere, that of the road as well. */
export const country = (s, d) => ROAD.country(s, d, land);
/** Hills and the wall of the rift at the edge of sight, counted from the middle of the plain. Waves of land begin 900 m from the nearest place on the road; none on the lake, whose far shore is the wall of the rift. Where the sun goes down in the evening that shore is low. */
export function hills(x, z) {
  const near = Math.hypot(x - clamp(x, 240, 1360), z), r = Math.hypot(x - 240, z), a = Math.atan2(-z, x - 240); if (near < 700) return 0; let y = 0;
  const far = smooth(900, 2600, near) * (1 - smooth(1500, 1700, x)); y += far * (26 * Math.max(0, noise(x / 700, z / 700) + 0.1) + 9 * noise(x / 230, z / 230));
  const w = Math.cos(a - 0.35), e = smooth(3300, 4500, r * (0.72 + 0.28 * w) + 260 * noise(x / 900, z / 900 + 4)) * smooth(-0.15, 0.35, w) * (1 - smooth(760, 1620, x + 170 * noise(z / 640, 7))); y += e * (330 + 60 * noise(x / 1500, z / 1500) + 28 * noise(x / 260, z / 260)) * (1 - 0.68 * Math.exp(-(((a - 0.03) / 0.24) ** 2)));      // the escarpment stands over the way the road goes, highest to the left of it, and runs out before it comes to the lake: beyond 1650 there is none, and it ended there like a wall that somebody has sawn off
  if (x > 1650) y *= smooth(60, 1900, inland(x, -z)) * (1 - smooth(1700, 2900, Math.hypot(x - 1700, z)));      // no land where the lake is. The mountains of its far shore are in road/water.js
  for (const [q, d0, h0, w0] of [[1.9, 2300, 120, 330], [2.5, 3100, 170, 460], [-2.2, 2700, 90, 300], [-0.9, 3500, 150, 520]]) { const u = 240 + Math.cos(q) * d0, v = -Math.sin(q) * d0, p = Math.hypot(x - u, z - v) / w0; if (p < 2.2 && x < 1500) y += h0 * Math.exp(-2 * p * p) * (1 + 0.35 * noise(x / 90, z / 90)); }      // single hills of rock, as they stand about in that country
  return y;
}

export class Savannah extends World {
  constructor(ready) { super(new ArrayBuffer(2), null, ready); }
  again(kept) { ROAD.again(this); hedges(kept.hedges); fords(kept.fords); shore(kept.shore); this.worn = worn; }
  aside() { return { hedges: hedges(), fords: fords(), shore: shore() }; }
  buildPath() {
    const n = this.ns = Math.round(SIZE.len / DS) + 1; this.len = (n - 1) * DS; this.px = Float64Array.from({ length: n }, (_, i) => i * DS); this.pz = new Float64Array(n); this.tx = new Float64Array(n).fill(1); this.tz = new Float64Array(n); this.py = new Float64Array(n); this.base = new Float64Array(n); this.riverY = -1e9; this.flow = 0; this.riverAt = this.at(-1e6); this.soaked = 0; this.arid = true;
  }
  locate(x, z, o) { o.s = x; o.d = -z; o.far = x < -130 || x > this.len + 130 || Math.abs(z) > 130; if (o.far) { o.s = 0; o.d = 1e3; } return o; }
  at(s, d = 0) { return { x: clamp(s, -120, this.len + 120), z: -d, tx: 1, tz: 0, yaw: PI / 2 }; }
  demAt(x, z) { return country(x, -z) + hills(x, z); }
  shape(s, d) { return country(s, d); }
  /** Beyond the two ends of the grid the land goes on as it is drawn there; what the edge of the grid is off by has faded after three metres. */
  height(x, z) { const over = Math.max(-x, x - this.len); if (over <= 0) return super.height(x, z); const s = clamp(x, 0, this.len), e = over < 3 && Math.abs(z) < HALF - 0.2 ? (super.height(s, z) - country(s, -z)) * (1 - smooth(0, 3, over)) : 0; return country(x, -z) + hills(x, z) + e; }
  waterY(x, z) { return this.water ? this.water.y(x, z) : -1e9; }
  flowAt(x, z) { return this.water ? this.water.flow(x, z) : 0; }
  deck() { return -1e9; }

  /** The plain is built exactly as it always was, on a grid that ends with it; then the arrays grow longer and the road is laid on behind it. slick and churn stay as short as they are: nobody asks for them out there. */
  buildGrid() { for (const q of this.grid()) void q; }
  *grid() {
    const all = this.ns, len = this.len; this.ns = Math.round(PART / DS) + 1; this.len = PART; this.rows = new Set(); this.trod = new Set(); this.plates = []; const t0 = performance.now(); yield* this.plainGrid(); const t1 = performance.now(); this.churn = new Float32Array(0); this.h0 = this.soft0 = null;
    for (const k of ['h', 'soft', 'tread', 'sand', 'black', 'rock', 'road', 'grass', 'line', 'clay', 'burnt', 'green', 'shake']) { const a = this[k], b = this[k] = new a.constructor(all * ND); b.set(a); } this.ns = all; this.len = len; yield* ROAD.raise(this, land); settled(this); churned(this, { ND, DS, DD, ns: this.ns }, (s) => Math.max(ROAD.zone(s).red, 0.8 * smooth(1440, 1470, s))); this.h0 = this.h.slice(); this.soft0 = this.soft.slice(); forget(); this.took = [t1 - t0, performance.now() - t1];      // took: ms for the plain, and for the road
  }
  /** Rows a to b of the grid have changed: rows, for the picture, trod, for the next start. */
  mark(a, b) { for (let i = Math.max(0, a); i <= Math.min(this.ns - 1, b); i++) { this.rows.add(i); this.trod.add(i); } }
  /** Everything as it was built. Only what has been touched is put back. */
  reset() { const { h, soft, tread, h0, soft0 } = this; for (const i of this.trod) { const a = i * ND, b = a + ND; h.set(h0.subarray(a, b), a); soft.set(soft0.subarray(a, b), a); tread.fill(0, a, b); this.rows.add(i); } this.trod.clear(); if (this.glue) for (const k of this.glue.at) soft[k] = soft0[k]; dry(this); }
  *plainGrid() {
    const n = this.ns * ND, N = this.ns, h = this.h = new Float32Array(n), G = { ns: N, nd: ND, ds: DS, dd: DD, d0: -HALF }; this.soft = new Float32Array(n); this.slick = new Float32Array(n); this.churn = new Float32Array(n); this.tread = new Float32Array(n); for (const k of ['sand', 'black', 'rock', 'road', 'grass', 'line', 'clay', 'burnt', 'green', 'shake']) this[k] = new Uint8Array(n);
    // coarse first, every fourth square, then drawn out smoothly: the shapes are larger than that, and it saves two seconds
    const Q = 3, cn = Math.floor((N - 1) / Q) + 4, cd = Math.floor((ND - 1) / Q) + 4, C = new Float32Array(cn * cd), R = new Float32Array(cn * cd), cub = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2]; for (let i = 0; i < cn; i++) if (!this.skip(i)) for (let j = 0; j < cd; j++) { const s = (i - 1) * Q * DS, d = (j - 1) * Q * DD - HALF; C[i * cd + j] = land(s, d); }
    yield { of: [[C, cd]], from: 0, to: cn };
    const W = Array.from({ length: ND }, (_, j) => [Math.floor(j / Q), cub(j / Q - Math.floor(j / Q))]), row = new Float32Array(cn * ND); for (let i = 0; i < cn; i++) for (let j = 0; j < ND; j++) { const [b, c] = W[j], k = i * cd + b; row[i * ND + j] = C[k] * c[0] + C[k + 1] * c[1] + C[k + 2] * c[2] + C[k + 3] * c[3]; } void R;
    for (let i = 0; i < N; i++) { const a = Math.floor(i / Q), c = cub(i / Q - a), r = a * ND; for (let j = 0; j < ND; j++) h[i * ND + j] = row[r + j] * c[0] + row[r + ND + j] * c[1] + row[r + 2 * ND + j] * c[2] + row[r + 3 * ND + j] * c[3]; }
    // the river is too steep for that at its banks, and too fine in its bed: it is worked out point by point
    const FOOT = Array.from({ length: ND }, (_, j) => section(j * DD - HALF)), beside = (s, j) => Math.max(FOOT[j].near - s, s - FOOT[j].far), B = {};      // beside: how far a place is outside of its bed
    for (let j = 0; j < ND; j++) { const d = j * DD - HALF, q = FOOT[j]; for (let i = Math.floor((q.near - 26) / DS); i <= (q.far + 26) / DS; i++) { if (this.skip(i)) continue; const k = i * ND + j, s = i * DS, t = beside(s, j); h[k] = t <= 0 ? floor(s, d, q) : lerp(h[k], land(s, d), smooth(26, 24, t)); } }
    // the rock stands out of it. Where a way runs over it, it is the rock that is driven on
    for (let i = Math.floor(336 / DS); i < 462 / DS; i++) if (!this.skip(i)) for (let j = Math.floor((6 + HALF) / DD); j < ND - 2; j++) { const k = i * ND + j, s = i * DS, d = j * DD - HALF, g = granite(s, d), y = h[k]; if (g < y - 0.6) continue; const t = smooth(-0.10, 0.10, g - y - 0.05); h[k] = lerp(y, g, t); this.rock[k] = 255 * t; }
    yield { of: [[h, ND], [this.rock, ND]], from: 0, to: N };
    // the ways, the least important first. Each is levelled along its line, then the land beside it is cut down or filled up to it
    this.lines = {}; const lane = new Uint8Array(n), U = new Float32Array(n), V = new Float32Array(n), ids = Object.keys(WAYS); for (const name of ids) this.lines[name] = Object.assign(trace(WAYS[name]), { w: WAYS[name].w });
    for (const [q, name] of [...ids.entries()].reverse()) {
      const w = WAYS[name], T = this.lines[name], m = T.n, y = new Float32Array(m + 1), g = new Float32Array(m + 1), a = Math.round(w.soft / 2 / T.step), most = w.grade * T.step; for (let i = 0; i <= m; i++) { const s = T.S[i], d = T.D[i]; let z = 0; for (const e of [-1, 0, 1]) z += this.gridH(s - T.TD[i] * e * w.w * 0.6, d + T.TS[i] * e * w.w * 0.6) / 3; g[i] = z; }
      for (let i = 0; i <= m; i++) { let z = 0, c = 0; for (let j = Math.max(0, i - a); j <= Math.min(m, i + a); j++) { const e = 1 - Math.abs(j - i) / (a + 1); z += g[j] * e; c += e; } y[i] = z / c; }
      for (let r = 0; r < 40; r++) for (let i = 1; i <= m; i++) { const e = y[i] - y[i - 1]; if (Math.abs(e) > most) { const c = (Math.abs(e) - most) / 2 * Math.sign(e); y[i] -= c; y[i - 1] += c; } if (i < m) { const j = m - i, f = y[j] - y[j - 1 < 0 ? 0 : j - 1]; if (j > 0 && Math.abs(f) > most) { const c = (Math.abs(f) - most) / 2 * Math.sign(f); y[j] -= c; y[j - 1] += c; } } } T.Y = y;
      around(T, w.w + 5.5, G, (k, u, v, end) => { const e = Math.abs(v) - w.w, i = clamp(u / T.step, 0, m - 0.001), f = i - Math.floor(i), z = lerp(y[Math.floor(i)], y[Math.floor(i) + 1], f), on = end ? 0 : 1 - smooth(m * T.step - 2.5, m * T.step, u) * (name === 'road' ? 1 : 0), firm = this.rock[k] / 255; if (end && Math.hypot(e, 0) > 0.5) return; const reach = 0.5 + 1.05 * Math.abs(h[k] - z); let t = e <= 0 ? 1 : 1 - smooth(0, reach, e); t *= 1 - 0.55 * firm; if (t <= 0) return; h[k] = lerp(h[k], z - 0.03 * hump(v, 0, w.w), t * (0.0 + on)); if (e < 0.7) { lane[k] = q + 1; U[k] = u; V[k] = v; } });
    }
    // what is finer than that, what it is made of, and how it drives
    const soft = this.soft, slick = this.slick, churn = this.churn, [ROAD, FLATW, BED] = [1, 2, 3];
    for (let i = 0, k = 0; i < N; i++) { if (this.skip(i)) { k += ND; continue; } const s = i * DS; for (let j = 0; j < ND; j++, k++) {
      const d = j * DD - HALF, l = lane[k], v = V[k], u = U[k], e = l ? Math.abs(v) - WAYS[ids[l - 1]].w : 9, on = l ? 1 - smooth(-0.5, 0.5, e + 0.35 * noise(s / 1.9, d / 1.9)) : 0, n1 = noise(s * 1.7, d * 1.7), n2 = noise(s * 3.9, d * 3.9), n3 = noise(s / 2.3, d / 2.3), patch = clamp(0.5 + 0.5 * noise(s / 5.5, d / 5.5) + 0.25 * n3, 0, 1);
      const t = beside(s, j), rock = this.rock[k] / 255, low = smooth(0.7, -0.5, t + 0.5 * n3), f = flatAt(s, d), black = smooth(-0.02, 0.12, f) * (1 - rock) * (1 - low), wash = low > 0 ? bed(s, d, FOOT[j], B) : null, sand = low ? low * wash.sand * (1 - rock) * smooth(-DEEP + 1.15, -DEEP + 0.55, h[k]) : 0;
      let y = 0, lump = lerp(0.050, 0.014, on), way = l ? WAYS[ids[l - 1]] : null;
      let line = 0; if (on > 0 && way.worn) { const wob = 0.22 * noise(u / 17, l), r = hump(v - wob, 0.74, 0.40) + hump(v - wob, -0.74, 0.40); line = clamp(1.25 * r + (l === ROAD ? 0.25 : 0) + 0.3 * n3, 0, 1); const deep = way.worn + 0.07 * sand; y -= on * deep * r * (1 + 0.5 * noise(u / 9, l + 3)); y += on * 0.35 * deep * hump(v - wob, 0, 0.36); }
      if (l === ROAD) { const shake = smooth(0.1, 0.55, noise(u / 23, 8)) * (1 - low) * on; this.shake[k] = 255 * shake; y += 0.021 * shake * Math.sin((u + 0.7 * noise(u / 8, 3)) / 0.75 * 2 * PI + 0.7 * noise(v * 0.8, u / 6)) * (1 - 0.4 * hump(v, 0, 0.5)); const hole = Math.max(0, noise(u / 7.5, 21) - 0.42); y -= on * 0.30 * hole * hump(v - 1.1 * noise(u / 11, 2), 0, 1.4); }      // washboard, three quarters of a metre to a wave, where everybody brakes and pulls away (the spacing wanders, or it would cancel out at the seat of a truck whose wheels stand just so far apart); and holes the last rains have washed out
      y += (1 - sand) * (1 - 0.75 * black) * (1 - 0.7 * rock) * (lump * (n1 + 0.6 * n2) + 0.045 * (1 - on) * n3); if (sand > 0) y += sand * wash.y * (1 - 0.5 * on); if (rock > 0) y += rock * (0.035 * noise(s / 1.4, d / 1.4) + 0.012 * n2);
      const heap = MOUNDS.reduce((a, [ms, md, r]) => (Math.abs(s - ms) < 5 && Math.abs(d - md) < 5 ? Math.max(a, smooth(1.35, 0.75, Math.hypot(s - ms, d - md) / r + 0.12 * n3)) : a), 0), fire = smooth(0.02, 0.10, burnt(s, d) + 0.05 * n3) * (1 - on);
      h[k] += y; this.line[k] = 255 * line * on * (1 - rock) * (1 - 0.85 * sand); this.clay[k] = 255 * heap; this.burnt[k] = 255 * fire * (1 - sand) * (1 - black); this.green[k] = 255 * clamp(0.9 * smooth(14, 2, t) + 0.8 * MOUNDS.reduce((a, [ms, md, r]) => Math.max(a, Math.abs(s - ms) < 7 && Math.abs(d - md) < 7 ? smooth(r + 3.4, r + 0.6, Math.hypot(s - ms, d - md)) : 0), 0) - 0.1 + 0.4 * n3, 0, 1); this.sand[k] = 255 * sand; this.black[k] = 255 * black; this.road[k] = 255 * on * (1 - rock) * (1 - (l === BED ? 1 : 0.85) * sand);
      // thirst: tufts stand in clumps, thinner on the black flat, none where wheels, water or rock are. Along the river it is thickest, on the foot of the mounds greenest
      const clump = clamp(0.62 + 0.55 * noise(s / 3.3, d / 3.3) + 0.35 * noise(s / 11, d / 11 + 40), 0, 1), path = Math.abs(noise(s / 26 + 7, d / 26)) < 0.014 ? 0.75 : 0;      // paths that the game has trodden
      this.grass[k] = 255 * clamp(clump * (1 - 0.72 * black) * (1 - path), 0, 1) * (1 - smooth(-0.55, 0.45, -e) * (way && Math.abs(v) < 0.35 && l === FLATW ? 0.45 : 1)) * (1 - smooth(0.25, -0.05, t) * (1 - (wash ? wash.tuft : 0))) * (1 - smooth(0.12, 0.45, rock)) * (1 - heap) * (1 - 0.93 * fire);
      soft[k] = lerp(lerp(0.012 + 0.012 * patch, 0.018 + 0.030 * patch, on), 0.004, black) * (1 - sand) * (1 - rock) + (sand && sand * wash.soft); slick[k] = clamp(0.10 + 0.10 * patch * on, 0, 1) * (1 - rock); churn[k] = clamp(on * (0.35 + 0.5 * patch), 0, 1) * (1 - rock);
    } }
    yield { of: [h, soft, slick, churn, this.sand, this.black, this.rock, this.road, this.grass, this.line, this.clay, this.burnt, this.green, this.shake].map((A) => [A, ND]), from: 0, to: N };
    // soil gathers in the hollows of the rock, at the foot of its steps and where two domes meet, in flat pans, and where the plain runs up to it; a few tufts live on that
    for (let i = Math.ceil(336 / DS); i < 462 / DS; i++) for (let j = Math.ceil((6 + HALF) / DD); j < (74 + HALF) / DD; j++) { const k = i * ND + j, s = i * DS, d = j * DD - HALF; if (this.rock[k] < 128 || lane[k]) continue; const pan = smooth(0.15, 0.5, noise(s / 4.1, d / 4.1 + 80)); this.grass[k] = 255 * Math.max(smooth(0.04, 0.08, (h[k - 3 * ND] + h[k + 3 * ND] + h[k - 4] + h[k + 4]) / 4 - h[k]) * smooth(-0.05, 0.4, noise(s / 2.3, d / 2.3 + 60)), pan && pan * smooth(0.4, 0.1, granite(s, d)), 0.8 * (1 - rim(s, d))); }
    // the heap and the bank of the special task
    { const T = this.lines.task, hump3 = (x, a, b, c, d) => smooth(a, b, x) * (1 - smooth(c, d, x)), over = (u0, reach, f, wide = HEAP.half + 0.6) => around(T, wide, G, (k, u, v, end) => { if (!end && Math.abs(u - u0) < reach) f(k, u - u0, v); });
      over(BANK.u, BANK.up + 8, (k, x, v) => { const e = 1 - smooth(BANK.half, BANK.half + (v > 0 ? BANK.left : BANK.side), Math.abs(v) + 0.25 * noise(x / 1.7, v)), up = x < -BANK.up ? 0 : x < 0 ? ((x + BANK.up) / BANK.up) ** 1.15 : x < BANK.flat ? 1 : 1 - smooth(BANK.flat, BANK.flat + BANK.down, x); h[k] += BANK.h * up * e; if (up * e > 0.1) { this.grass[k] *= 0.3; soft[k] = 0.012; } }, BANK.half + BANK.left + 0.4);
      const i = Math.round(HEAP.u / T.step), ts = T.TS[i], td = T.TD[i], y = this.gridH(T.S[i], T.D[i]); over(HEAP.u, 3.2, (k, x, v) => { h[k] = Math.max(h[k], y + 0.44 * hump3(x, -3.0, -0.25, 0.40, 1.25) * (1 - smooth(HEAP.half - 0.5, HEAP.half + 0.2, Math.abs(v)))); this.grass[k] = 0; });
      HEAP.trunks.forEach(([x, up, r], n) => { const a = 0.02 * (n % 2 ? 1 : -1), l = HEAP.half - 0.12 * n, c = [T.S[i] + ts * x, T.D[i] + td * x], w = [-td * Math.cos(a) - ts * Math.sin(a), ts * Math.cos(a) - td * Math.sin(a)], at = (e) => [c[0] + w[0] * e, y + up + 0.02 * e / l, -(c[1] + w[1] * e)]; this.addLog(at(-l), at(l), r); }); this.task = T; }
    trample(this, { DS, DD, ND }); stranded(this); lay(this, { ND, DS, DD, ns: N }); this.bridge = Object.assign(this.bridge, { s0: 1e6, s1: 1e6 + 1, y0: -1e3, y1: -1e3, r: 0.2, logs: [], x: 1e6, z: 1e6, bars: [] }); this.bridges = []; this.h0 = h.slice(); this.soft0 = soft.slice();
  }
  /** What a wheel finds, and what that is made of. */
  ground(x, z, y, o, soil) {
    super.ground(x, z, y, o, soil); const s = o.s, d = o.d; if (s > PART) o.slick = 0.15; if (s < 0 || s > this.len) { const e = 0.4, h = (a, b) => this.height(a, b); o.h = h(x, z); o.soft = 0.02; o.slick = 0.2; o.nx = (h(x - e, z) - h(x + e, z)) / (2 * e); o.nz = (h(x, z - e) - h(x, z + e)) / (2 * e); } if (Math.abs(d) < HALF - 0.4 && s > 0.4 && s < this.len - 0.4 && !o.on) { const k = Math.round(s / DS) * ND + Math.round(d / DD + (ND - 1) / 2); o.sand = this.sand[k] / 255; o.black = this.black[k] / 255; o.rock = this.rock[k] / 255; o.road = this.road[k] / 255; o.rib = 0.021 * this.shake[k] / 255; o.hole = o.sand > 0.5 ? this.bil(this.h0, s, d) - o.h : 0; } else o.sand = o.black = o.rock = o.road = o.rib = o.hole = 0; o.earth = under(o); o.damp = 0; if (s > 1452 && o.sand > 0.5 && o.earth) { const wet = smooth(0.55, 0.25, o.h - ROAD.LAKE); o.damp = Math.max(wet, 0.5 * o.road); if (wet > 0.5 || o.road > 0.4) o.earth = strand; }      // the beach: firm where the waves get, and where wheels have pressed it
    for (const p of this.plates) { const a = s - p.s, b = d - p.d, u = a * p.c + b * p.n, v = b * p.c - a * p.n; if (u < 0 || u > p.long || Math.abs(v) > p.wide) continue; const st = (p.y1 - p.y0) / p.long, top = p.y0 + st * u; if (top <= o.h || y < top - 0.2) continue; const l = 1 / Math.hypot(st, 1); o.h = top; o.soft = 0; o.deck = 2; o.fixed = true; o.on = o.earth = null; o.slick = 0.05; o.nx = -st * p.c * l; o.ny = l; o.nz = st * p.n * l; }      // boards that lie on the ground: from s, d in the direction c, n, long and to either side wide, y0 high where they begin and y1 where they end
    return o;
  }
  /** Where a place lies along the road to Burundi: { u: metres of the way, v: m to its left }, or null if it is further off than near. */
  on(s, d, near = 90) { const T = this.lines.west; let e = near, k = -1; const look = (a, b, st) => { for (let i = Math.max(0, a); i <= Math.min(T.n, b); i += st) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e) { e = r; k = i; } } }; look(0, T.n, 8); if (k < 0) return null; look(k - 8, k + 8, 1); return { u: k * T.step, v: (d - T.D[k]) * T.TS[k] - (s - T.S[k]) * T.TD[k] }; }
  /** How much whistling thorn stands about: the wind plays on its hollow galls. */
  thorns(s, d) { return Math.max(smooth(-0.6, 0.2, flatAt(s, d)), ROAD.clay(s, d)); }
  /** Where a wheel throws the sand it digs out. */
  heap(s, d, up) { heap(this, s, d, up); const c = Math.round(s / DS); if (this.sand[c * ND + Math.round(d / DD + (ND - 1) / 2)] > 127) this.mark(c - 3, c + 3); }
  /** Dry sand runs back into the ruts. Where it lies thin, on the shore of the lake and on the banks in the river, a wheel digs down to what is under it and no further, and finds hold there. */
  deform(s, d, press, dig, width) { super.deform(s, d, press, dig, width); slump(this, s, d); const c = Math.round(s / DS), j = Math.round(d / DD + (ND - 1) / 2), w = this.sand[c * ND + j] > 127 ? 5 : 1; if (w > 1 && this.soft0[c * ND + j] < 0.2) { const { h, soft, h0, soft0 } = this; for (let a = Math.max(0, c - 1); a <= Math.min(this.ns - 1, c + 1); a++) for (let k = a * ND + Math.max(0, j - 5), e = a * ND + Math.min(ND - 1, j + 5); k <= e; k++) if (soft0[k] < 0.2) { const firm = h0[k] - soft0[k]; if (h[k] < firm) h[k] = firm; soft[k] = h[k] - firm; } } this.mark(c - w, c + w); }
  dig(x, z, r) { super.dig(x, z, r); const c = Math.round(x / DS), a = Math.ceil(r / DS); this.mark(c - a, c + a); }
  crater(x, z, r, deep) { super.crater(x, z, r, deep); const c = Math.round(x / DS), a = Math.ceil(1.75 * r / DS); this.mark(c - a, c + a); }
}

// ---------- what stands on it ----------
/** Trees and bushes of the area: { s, d, kind, h, r (trunk), yaw, lean }. Umbrella acacias far apart, thicker along the river; whistling thorn on the black flat; shrubs in the corners. The same every time. */
export const plants = (W) => [...sown(W).filter((p) => !p.gone), ...riverside(W)];
/** What was sown on the plain when its river was a ditch, in the same order and with the same dice, so that all of it stands where it always did. gone: it has had to make room for the wide one. */
export function sown(W) {
  const { mid: korongo, half } = old, WAS = Object.assign(trace({ p: [[238, -7], [250, 2], [258, 13], [262, 26], [257, 38], [246, 49], [240, 58], [226, 61], [206, 56]] }), { w: 1.8 }), R = rng(1991), out = [], lines = OLD.map((k) => (k === 'bed' ? WAS : W.lines[k])), clear = (s, d, m) => lines.every((T) => { for (let i = 0; i <= T.n; i += 6) if (Math.hypot(T.S[i] - s, T.D[i] - d) < T.w + m) return false; return true; }), alone = (s, d, m) => out.every((q) => Math.hypot(q.s - s, q.d - d) > (m + q.room) / 2), put = (kind, s, d, h, r, room, more = {}) => out.push({ kind, s, d, h, r, room, yaw: R() * 2 * PI, lean: (R() - 0.5) * 0.16, ...more });
  for (const [s, d, h] of [[68, 18, 8.5], [112, 22, 6.6], [196, 12, 9.4], [228, 9, 7.6], [272, 12, 10.2], [276, -18, 9.0], [231, -30, 7.8], [320, 22, 7.0], [352, -22, 8.8], [410, -36, 7.4], [452, 6, 8.2], [46, -22, 7.2], [98, -36, 6.4], [160, 26, 7.8], [330, -46, 8.4], [214, 36, 8.0], [282, 44, 9.6]]) put('umbrella', s, d, h, 0.16 + 0.012 * h, 11);
  // palms on the banks, where water lies under the sand, and a few round the start; candelabra trees where it is stony
  for (const [d, off, h] of [[47, 5, 15], [52, 9, 12.5], [30, -6, 14], [-24, 6, 12.5], [-58, -5, 14.5], [-63, 7, 13.5], [-59, 12, 11.5], [12, 7, 12], [66, -7, 13]]) { const s = korongo(d) + Math.sign(off) * half(d) + off; if (clear(s, d, 2.5)) put('palm', s, d, h, 0.02 * h, 6); }
  for (const [s, d, h] of [[104, 52, 14], [112, 57, 12], [97, 57, 15.5]]) if (clear(s, d, 2.5)) put('palm', s, d, h, 0.02 * h, 6);
  for (const [s, d, h] of [[104, 27, 6.4], [364, 3, 6.8], [424, 0, 7.6], [312, 27, 6.2], [343, -14, 5.6], [199, -15, 6.6], [128, 53, 7.0], [446, 34, 7.4], [36, 22, 6.8]]) if (clear(s, d, 4)) put('candle', s, d, h, 0.27, 7);
  for (const [s, d, h] of [[403, 48.4, 2.2], [415.6, 52, 1.9], [396.6, 55, 2.4], [384.6, 53.8, 2.0], [371, 57.4, 2.3], [426.6, 49.6, 2.1], [438.6, 52, 1.8], [409, 61.6, 2.4], [418, 40, 1.6], [387, 47.4, 1.7]]) put('bush', s, d, h, 0.03, 3);      // they root in the cracks
  for (let i = 0; i < 900 && out.length < 79; i++) { const s = 8 + 464 * R(), d = (R() - 0.5) * 2 * (HALF - 4), c = Math.abs(s - korongo(d)) - half(d), b = flatAt(s, d); if (b > 0 || c < 1.2 || granite(s, d) > -1.2 || !clear(s, d, 2.2) || !alone(s, d, c < 12 ? 7 : 15)) continue; const h = c < 12 ? 7 + 4 * R() : 4.6 + 4 * R(); put('umbrella', s, d, h, 0.10 + 0.014 * h, c < 12 ? 7 : 15); }
  for (let i = 0, n = 0; i < 900 && n < 44; i++) { const s = FLAT.s + (R() - 0.5) * 2.1 * FLAT.a, d = FLAT.d + (R() - 0.5) * 2.1 * FLAT.b; if (Math.abs(d) > HALF - 2 || flatAt(s, d) < 0.05 || !clear(s, d, 1.4) || !alone(s, d, 4.6)) continue; n++; put('thorn', s, d, 1.2 + 1.5 * R() ** 1.5, 0.035, 4.6); }
  for (let i = 0, n = 0; i < 2400 && n < 170; i++) { const s = 4 + 472 * R(), d = (R() - 0.5) * 2 * (HALF - 2), c = Math.abs(s - korongo(d)) - half(d); if (c < 0.4 || flatAt(s, d) > -0.05 || !clear(s, d, 1.0) || !alone(s, d, 3)) continue; const g = granite(s, d); if (g > -0.4 || noise(s / 19, d / 19 + 12) < 0.05 - 0.5 * smooth(8, 0, c)) continue; n++; put('bush', s, d, 0.9 + 1.5 * R(), 0.03, 3); }
  for (const [s, d, h] of [[397, 41, 5.6], [385, 43, 6.4], [408, 40, 6.0]]) put('candle', s, d, h, 0.27, 5);      // on top of the hill, in the cracks: what the cable goes to on the way up
  const T = W.lines.bed, on = (p) => { for (let i = 0; i <= T.n; i += 4) if (Math.hypot(T.S[i] - p.s, T.D[i] - p.d) < T.w + 2) return true; return false; }; for (const p of out) p.gone = beyond(p.s, p.d) < (p.kind === 'bush' ? 1.5 : 3.2) || (beyond(p.s, p.d) < 14 && ford(p.s, p.d) < 5.5) || (p.s > 200 && p.s < 250 && on(p)); return out.map((q) => aside(W, q));
}
/** The six posts beside the earth bank of the special task: { s, d, y }. */
export const posts = (W) => [BANK.u - 5.5, BANK.u - 1.5, BANK.u + 2.4].flatMap((u) => [-4.3, 4.3].map((v) => { const T = W.task, i = Math.round(u / T.step), s = T.S[i] - T.TD[i] * v, d = T.D[i] + T.TS[i] * v; return { s, d, y: W.gridH(s, d) }; }));
/** Boulders on and round the hill: { s, d, r, sink, seed, yaw }. The large ones stop a truck. */
export function boulders(W) {
  const R = rng(77), out = [], lines = OLD.map((k) => W.lines[k]), clear = (s, d, m) => lines.every((T) => { for (let i = 0; i <= T.n; i += 4) if (Math.hypot(T.S[i] - s, T.D[i] - d) < T.w + m) return false; return true; });
  // three piles, as the tops of these hills fall to pieces: one great block, others leaning against it, one on top. up: how high it lies on the rest
  for (const [s, d, r, up = 0] of [[406, 57, 4.3], [411.8, 53.2, 2.9], [401.2, 53.6, 2.5], [407.4, 50.6, 2.2], [414.6, 57.4, 2.1], [399.6, 58.8, 1.8], [409.6, 54.2, 1.9, 3.1], [404.8, 53.4, 1.5, 2.6], [377, 55, 2.9], [381.8, 57.2, 2.3], [373, 53.4, 1.9], [378.6, 51.2, 1.6], [379, 55.8, 1.5, 2.7], [432, 51.4, 2.5], [436.4, 49, 1.9], [429.2, 47.6, 1.6], [433.4, 50.8, 1.3, 2.3]]) if (clear(s, d, r + 0.3)) out.push({ s, d, r, up, sink: 0.22, seed: R(), yaw: R() * 6.28 });
  for (const [s, d, r] of [[398, 45, 1.5], [374, 44, 1.2], [424, 46, 1.6], [385, 21, 1.4], [361, 32, 1.3], [429, 40, 1.3], [350, 29, 1.0], [446, 33, 1.2], [366, 15, 0.9]]) if (clear(s, d, r + 0.3)) out.push({ s, d, r, sink: 0.22, seed: R(), yaw: R() * 6.28 });
  for (let i = 0; i < 1500 && out.length < 150; i++) { const s = 334 + 132 * R(), d = 2 + 72 * R(), g = granite(s, d); if (g < -2.2 || g > 1.4 || R() < 0.35) continue; const r = 0.16 + 0.75 * R() ** 2.6; if (!clear(s, d, r + 0.15) || out.some((q) => Math.hypot(q.s - s, q.d - d) < (q.r + r) * 0.9)) continue; out.push({ s, d, r, sink: 0.30 + 0.25 * R(), seed: R(), yaw: R() * 6.28 }); }
  return [...out, ...fallen(W)];
}

// ---------- where the crew helps ----------
/** Whether she can be set down there: firm, level, no wheel in the sand, not on the brink of the river bank, and well before the banner on the beach, where standing still ends the day. */
export function safe(W, s, d) { const h = (a, b) => W.gridH(s + a, d + b); return W.bil(W.soft, s, d) < 0.05 && s > 20 && (s > 1452 ? s < W.len - 4 && Math.abs(d) < 68 && Math.abs(W.on(s, d, 30)?.u - W.lines.west.len + ROAD.GOAL) > 14 : Math.abs(d) < (s < PART ? 68 : s < 1080 ? 62 : 56)) && W.waterY(s, -d) < h(0, 0) - 0.05 && Math.hypot(h(1.8, 0) - h(-1.8, 0), h(0, 1.8) - h(0, -1.8)) < 0.7 && [[4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]].every(([a, b]) => h(a, b) > h(0, 0) - 1.2) && (s > 1452 || [[0, 0], [2.4, 0], [-2.4, 0], [0, 1.6], [0, -1.6]].every(([a, b]) => W.sand[Math.round((s + a) / DS) * ND + Math.round((d + b) / DD + (ND - 1) / 2)] < 90)); }
const nearest = (W, s, d, most, f = () => true) => { let e = most, L = null, k = 0; for (const T of Object.values(W.lines)) for (let i = 0; i <= T.n; i += 2) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e && f(T, i)) { e = r; L = T; k = i; } } return L && { L, k }; };
/** Where the way she is on will have taken her in m metres, the way she faces. */
export function further(W, s, d, fs, fd, m) { const q = nearest(W, s, d, 7); if (!q) return null; const { L, k } = q, i = clamp(k + Math.round(m / L.step) * (L.TS[k] * fs + L.TD[k] * fd > 0 ? 1 : -1), 0, L.n); return { s: L.S[i], d: L.D[i] }; }
/** A place beside the way she is on, for the camera that stands there. */
export function lens(W, s, d, fs, fd, side) { const w = nearest(W, s, d, 10); if (!w) return null; const { L, k } = w, ahead = L.TS[k] * fs + L.TD[k] * fd > 0 ? 1 : -1, q = Math.round((k * L.step + 13 * ahead) / 26), i = clamp(Math.round((q * 26 + 3) / L.step), 0, L.n), o = (side || (q % 2 ? 1 : -1)) * (L.w + 1.4); return { s: L.S[i] - L.TD[i] * o, d: L.D[i] + L.TS[i] * o, up: q % 3 ? 0.8 : 2.3 }; }
export function home(W, s, d, free = () => true) { const q = nearest(W, s, d, 1e9, (T, i) => safe(W, T.S[i], T.D[i]) && free(T.S[i], T.D[i])); return q ? { s: q.L.S[q.k], d: q.L.D[q.k], yaw: Math.atan2(q.L.TD[q.k], q.L.TS[q.k]) } : { s: 60, d: 0, yaw: 0 }; }
/** What the co-driver says where it matters, once. */
export const SAY = [[1046, -12, 9, 'gully', 'A dry gully ahead. Slowly down, and straight up the slope of earth.']];      // what is said about sand and tyres: air.js
