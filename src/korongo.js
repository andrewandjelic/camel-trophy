/* The dry river of the plain, a korongo: sixty metres of sand between two banks. For a few weeks of the year water runs in it, from the left to the right as one comes from the camp, in two or three channels that part and meet again; between them it has left low banks of gravel with tufts of grass on them, an island with two stout trees that has held out so far, and whatever else the last flood brought along.
 * This file is its plan. savannah.js lays it into the plain, soil.js says how the sand drives, drift.js draws what lies about in it. s runs the way the road goes, d to the left, metres. Pure arithmetic, no three.js. */
import { noise } from './noise.js'; import { clamp, lerp, smooth, rng } from './world.js';
export const DEEP = 2.35;      // m below the plain, where the channels run
/** It was a ditch fourteen metres wide until Christmas 2026, and what grows on the plain was sown round that one: its middle and half its width. Far out to both sides, where nobody drives, the new one runs into it. */
export const old = { mid: (d) => 246 + 15 * Math.sin(d / 25 + 0.5) + 4.5 * Math.sin(d / 9.7 + 2.1), half: (d) => 6.4 + 1.6 * noise(d / 15, 4.2) };
/** Where wheels cross it, and what they have done there: the banks are worn down to ramps, the gravel is mixed under, and nothing lies in the way. Points [s, d], as the ways of savannah.js run. */
const FORDS = [[[204, -3.8], [212, -5.4], [224, -6.8], [240, -7], [254, -6.1], [264, -4.6], [274, -1.8], [284, 1.2], [296, 3.2], [310, 4.3]], [[204, -43.8], [219, -49.4], [229, -52.2], [243, -54], [258, -51.8], [272, -46.8], [286, -40], [300, -31.5], [306, -26.5]], [[230, -7], [234, 4], [237, 18], [240, 32], [240, 44], [235, 54], [226, 59.5], [206, 56]]];
/** How far a place is from the nearest of these, m, 10 if further than that. Asked for hundreds of thousands of places, so it is worked out once for every half metre. */
const F0 = 196, FW = 232, FD = 76, FN = 305; let NEAR = null;
const fords = () => { const A = new Float32Array(FW * FN); for (let i = 0; i < FW; i++) for (let j = 0; j < FN; j++) { const s = F0 + i / 2, d = j / 2 - FD; let e = 100; for (const P of FORDS) for (let n = 1; n < P.length; n++) { const [a, b] = P[n - 1], [c, f] = P[n], x = c - a, y = f - b, t = clamp(((s - a) * x + (d - b) * y) / (x * x + y * y), 0, 1); e = Math.min(e, (s - a - x * t) ** 2 + (d - b - y * t) ** 2); } A[i * FN + j] = Math.sqrt(e); } return A; };
/** These distances, worked out here or taken over from another thread (afar.js). */
export const kept = (A) => (A ? NEAR = A : NEAR);
export function ford(s, d) { const u = (s - F0) * 2, v = (d + FD) * 2; if (u < 0 || v < 0 || u >= FW - 1 || v >= FN - 1) return 10; NEAR ||= fords(); const i = u | 0, j = v | 0, a = u - i, b = v - j, k = i * FN + j; return (NEAR[k] * (1 - b) + NEAR[k + 1] * b) * (1 - a) + (NEAR[k + FN] * (1 - b) + NEAR[k + FN + 1] * b) * a; }
/** The island: s, d, half its length across the river and along it, how high it stands over the channels. */
export const ISLAND = { s: 260, d: 10, a: 6.4, b: 11.5, up: 1.05 };
/** Elephants dig for water where it runs under the sand long after the last rain: [s, d, how wide, how deep]. */
const WELLS = [[276.2, 33, 0.62, 0.42], [277.6, 35.1, 0.5, 0.34], [274.4, 36, 0.42, 0.25], [230.6, -31, 0.6, 0.4], [229.2, -33.2, 0.45, 0.28]];

/** What the river is like d metres to the left: near, far: the feet of its two banks. c, w: the middle of each channel and half its width. cut: how much each bank is undercut, 1 a wall of earth, 0 a slope. on: how much of a river there is at all, k: 0 the wide one, 1 the old one far out. */
const ROWS = new Map();
export function section(d) {
  const id = Math.round(d * 1000); let q = ROWS.get(id); if (q) return q; const e = Math.abs(d), k = smooth(86, 165, e), m = old.mid(d), h = old.half(d) + 1.5;
  const near = lerp(222.6 + 2.4 * Math.sin(d / 29 + 0.7) + 1.5 * noise(d / 13, 4.2) + 0.5 * noise(d / 4.3, 1.7), m - h, k), far = lerp(282.2 + 2.8 * Math.sin(d / 33 + 0.5) + 1.6 * noise(d / 15, 7.7) + 0.5 * noise(d / 4.9, 5.1), m + h, k), W = far - near;
  const c = [0.175 + 0.070 * Math.sin(d / 14 + 0.4), 0.50 + 0.105 * Math.sin(d / 19 - 1.0), 0.835 + 0.070 * Math.sin(d / 16 + 2.0)].map((x) => near + x * W), w = [0, 1, 2].map((i) => (0.122 + 0.018 * noise(d / 19, 3 * i + 2)) * W + 0.35 * noise(d / 2.7, 5 * i + 9) + 0.12 * noise(d / 0.9, 5 * i + 9));
  q = { d, near, far, c, w, k, on: 1 - smooth(150, 230, e), cut: [1 - smooth(0.6, 3.6, c[0] - w[0] - near), 1 - smooth(0.6, 3.6, far - c[2] - w[2])] }; if (ROWS.size > 6000) ROWS.clear(); ROWS.set(id, q); return q;
}
/** Its middle, and half its width from the foot of one bank to that of the other. */
export const korongo = (d) => { const q = section(clamp(d, -260, 260)); return (q.near + q.far) / 2; }, half = (d) => { const q = section(clamp(d, -260, 260)); return (q.far - q.near) / 2; };
/** How far a place is outside of it, m from the foot of the nearer bank. Less than nothing: in the bed. */
export const beyond = (s, d) => { const q = section(clamp(d, -260, 260)); return Math.max(q.near - s, s - q.far); };
/** How much of a channel a place is in: 1 in it, 0 on the banks between them. Where the water runs round the outside of a bend it has cut a step, on the other side the sand runs out gently. */
export function chan(s, d, q = section(d)) { let m = 0; for (let i = 0; i < 3; i++) { const x = s - q.c[i], e = Math.abs(x) - q.w[i], g = (i === 0 ? x > 0 : i === 2 ? x < 0 : x * Math.cos(d / 19 - 1.0) > 0) ? 0.35 : 1.5; m = Math.max(m, 1 - smooth(-g, g, e)); } return m; }
/** The island: 1 on it, 0 beside it. Its upper end is steep, where it splits the water; to the sides it slopes away gently, or whoever brushes against it would roll over; behind it the sand has gathered in a long tail. */
export const isle = (s, d) => { const y = d - ISLAND.d; if (Math.abs(y) > 17 || Math.abs(s - ISLAND.s) > 9) return 0; const b = y > 0 ? ISLAND.b * 0.85 : ISLAND.b * 1.15, r = Math.hypot((s - ISLAND.s + 0.10 * y) / ISLAND.a, y / b) + 0.06 * noise(s / 2.4, d / 2.4) + 0.03 * noise(s / 0.8, d / 0.8), front = clamp(y / b, 0, 1); return 1 - smooth(lerp(0.42, 0.80, front), lerp(1.08, 1.0, front), r); };
/** How high the bed is. */
export function floor(s, d, q = section(d)) {
  const bar = (1 - chan(s, d, q)) * (1 - q.k) * lerp(0.35, 1, smooth(2, 7, ford(s, d))); let y = -DEEP + 0.07 * noise(s / 7, d / 9); if (bar > 0) y += bar * (0.40 + 0.07 * noise(s / 2.3, d / 3.6)); const i = isle(s, d); return i > 0 ? y + (ISLAND.up - 0.40 * bar) * i : y;
}
const GULLIES = [[-66, -1, 13, 1.7], [-22, 1, 11, 1.5], [18, 1, 17, 2.2], [31, -1, 14, 1.8], [46, 1, 11, 1.3], [68, -1, 12, 1.6], [71, 1, 12, 1.5]];      // where the rains run into it they have cut gullies back into the plain: [d where it opens, side (1: the far bank), how long, how wide at its mouth]
const gully = (d, side, t) => { let y = 0; for (const [d0, e, L, w] of GULLIES) { if (e !== side || t > L || t < -2 || Math.abs(d - d0) > 9) continue; const k = 1 - clamp(t / L, 0, 1), c = d0 + 2.6 * noise(t / 6.5 + d0, 3) * smooth(0, 5, t), b = w * (0.35 + 0.65 * k) * (1 + 0.3 * noise(t / 1.7, d0)); y = Math.max(y, (1.75 * k ** 0.8) * smooth(b, 0.15 * b, Math.abs(d - c))); } return y; };
/** From 0 to 1 as an even ramp whose two ends are rounded off, so that nobody is thrown up at its foot. */
const ramp = (x, w = 0.17) => (x < w ? x * x / (2 * w) : x > 1 - w ? 1 - w - (1 - x) ** 2 / (2 * w) : x - w / 2) / (1 - w);
/** Lays it into the plain, which is y high there. */
export function carve(s, d, y) {
  const q = section(d), t = Math.max(q.near - s, s - q.far); if (t > 26 || !q.on) return y; const f = Math.min(floor(s, d, q), y); if (t <= 0) return lerp(y, f, q.on);
  const e = s > q.far ? 1 : 0, worn = 1 - smooth(5, 12, ford(s, d)), up = y - f, run = lerp(lerp(5.2, e ? 0.9 : 1.7, q.cut[e]) * (1 + 0.4 * noise(d / 4.4, e ? 3 : 9)), 2.5 + 5.2 * up, worn), x = clamp((t - 0.22 * noise(d / 1.3, e ? 2 : 6) * (1 - worn)) / run, 0, 1), lip = lerp(lerp(smooth(0, 1, x), x ** 0.55, 0.45), ramp(x), worn);      // no finer than that: seen from afar it would turn into a comb
  y = lerp(y, lerp(f, y, lip), q.on); return Math.abs(d) < 80 ? y - gully(d, e ? 1 : -1, t) * x * (1 - worn) : y;
}

// ---------- what it is made of ----------
/** Writes down for a place in the bed: sand, how much of it there is (the rest is gravel and earth), soft, how deep that is loose, m, tuft, how thick grass stands, y, what is finer than the plan. Two hand's breadths of loose sand lie in the channels, half as much on the banks between them, and where those are gravel a wheel stands almost firm: there one can stop, let the air out and go on. */
export function bed(s, d, q, o) {
  const c = chan(s, d, q), f = ford(s, d), is = isle(s, d), high = (1 - c) * smooth(3.2, 7, f), m = high > 0 || is > 0 ? noise(s / 1.1, d / 1.4) : 0, gravel = high > 0.45 ? smooth(0.45, 0.95, high) * smooth(-0.55, 0.15, noise(s / 3.1, d / 4.7) + 0.3 * m) * (1 - is) : 0;
  o.sand = (1 - is) * (1 - 0.64 * gravel); o.soft = Math.min(lerp(lerp(0.34, 0.16, high), 0.05, gravel) + 0.05 * noise(s / 5.5, d / 5.5) * (1 - high), 0.05 + 0.13 * Math.max(0, Math.min(s - q.near, q.far - s))); o.tuft = gravel > 0 ? Math.max(is, 0.95 * gravel * smooth(0.0, 0.42, noise(s / 2.2, d / 2.9) + 0.25 * m)) : is;      // the sand runs out thin at the foot of the banks
  const u = (d + 1.6 * noise(s / 6, d / 9)) / 2.1, v = u - Math.floor(u); o.y = 0.014 * noise(s / 0.55, d / 1.6) + 0.040 * noise(s / 3.4, d / 2.6) + c * 0.045 * (v < 0.78 ? smooth(0, 0.78, v) : 1 - smooth(0.78, 1, v)) + gravel * 0.02 * m; return o;      // the last water has left its waves in the channels: long towards where it came from, short behind
}
/** Paths of the animals through the bed, points [s, d]: who (feet to a print: long, wide, deep, m), how far from one print to the next, how far they are apart left and right, how many go beside each other. */
const PATHS = [{ p: [[216, 30.5], [226, 31.5], [241, 30], [257, 34.5], [270, 32], [275, 34.6]], foot: [0.52, 0.44, 0.09], step: 0.95, gap: 0.27, n: 1 }, { p: [[230.5, -30], [240, -33], [252, -31], [264, -35], [277, -30]], foot: [0.50, 0.42, 0.085], step: 0.92, gap: 0.26, n: 2 },
  { p: [[219, -22], [232, -23], [247, -27], [262, -33], [280, -35]], foot: [0.19, 0.15, 0.055], step: 0.46, gap: 0.13, n: 5 }, { p: [[221, 45], [236, 47], [250, 41], [266, 47], [283, 46]], foot: [0.19, 0.15, 0.055], step: 0.46, gap: 0.13, n: 6 }, { p: [[258, -66], [252, -40], [249, -20], [250, -11]], foot: [0.24, 0.18, 0.06], step: 0.62, gap: 0.10, n: 1 }];
/** Holes that elephants have dug, and the prints of whoever comes to drink from them, stamped into the finished ground. */
export function trample(W, { DS, DD, ND }) {
  const { h, soft, tread, sand } = W, M = (ND - 1) / 2, R = rng(515), stamp = (s, d, a, long, wide, deep, rim, f) => { const c = Math.cos(a), n = Math.sin(a), r = Math.max(long, wide) * 1.9; for (let i = Math.round((s - r) / DS); i <= (s + r) / DS; i++) for (let j = Math.round((d - r) / DD + M); j <= (d + r) / DD + M; j++) { const k = i * ND + j, x = i * DS - s, y = (j - M) * DD - d, e = Math.hypot((x * c + y * n) / long, (y * c - x * n) / wide); if (sand[k] < 100 || e > 1.9) continue; h[k] += e < 1 ? -deep * (1 - e * e) : rim * (1 - Math.abs(e - 1.4) / 0.5) * (e < 1.9 ? 1 : 0); f?.(k, e); } };
  for (const [s, d, r, deep] of WELLS) stamp(s, d, 0, r, r * 0.85, deep, 0.22 * deep, (k, e) => { if (e < 1) soft[k] = 0.06; });      // where the water stands close under it the sand is firm
  for (const { p, foot: [long, wide, deep], step, gap, n } of PATHS) for (let q = 0; q < n; q++) { let left = step * R(), foot = R() < 0.5 ? 1 : -1; const off = n > 1 ? (q - (n - 1) / 2) * 0.75 + 0.5 * (R() - 0.5) : 0; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, f] = p[i], l = Math.hypot(c - a, f - b), x = (c - a) / l, y = (f - b) / l; for (; left < l; left += step * (0.9 + 0.2 * R())) { const v = off + foot * gap + 0.5 * noise(left / 6 + 9 * i, q * 7 + 1) + 0.05 * (R() - 0.5), s = a + x * left - y * v, d = b + y * left + x * v; foot = -foot; if (ford(s, d) < 3) continue; stamp(s, d, Math.atan2(y, x), Math.max(0.13, long / 2), Math.max(0.10, wide / 2), deep * (0.8 + 0.4 * R()), 0.2 * deep, (k, e) => { if (e < 1) tread[k] = 0; }); } left -= l; } }
}
/** Whole trees that the last flood has left lying: [s, d of the middle, which way the crown points (degrees, 0 the way the road goes, 90 to the left), how long, how thick at the foot (radius), how much of that stands out of the sand]. None near the ways. */
const STRANDED = [[260.5, 23.2, -12, 8.5, 0.27, 0.80], [258.0, 24.2, 38, 6.4, 0.21, 0.95], [267.5, -24, 72, 10.5, 0.30, 0.72], [232.5, 37.5, 112, 7.5, 0.24, 0.50], [277.4, -20, 96, 8.0, 0.25, 0.75], [226.6, -64, 80, 9.0, 0.26, 0.65], [241.5, -64, 74, 6.5, 0.20, 0.60], [268, 61, 118, 9.5, 0.28, 0.70]];
/** Lays them down: tyres and belly feel them like the logs of the yard. W.drift: [{ a, u, r, L (as addLog in world.js has it), seed }], for drift.js. */
export function stranded(W) {
  W.drift = STRANDED.map(([s, d, w, L, r, up], i) => { const c = Math.cos(w / 57.3), n = Math.sin(w / 57.3), end = (e, k) => { const x = s + c * e, y = d + n * e; let g = 0; for (const o of [-0.8, 0, 0.8]) g += W.gridH(x + c * o, y + n * o) / 3; return [x, g + r * (2 * up - 1) * k, -y]; }, a = end(-L / 2, 1), b = end(L / 2, 0.75); for (let n = 0; n < 5; n++) { let lift = 0, at = 0; for (let e = 0.1; e < 0.95; e += 0.1) { const o = W.gridH(lerp(a[0], b[0], e), -lerp(a[2], b[2], e)) + r * (2 * up - 1) * lerp(1, 0.75, e) - lerp(a[1], b[1], e); if (o > lift) { lift = o; at = e; } } const k = lift / ((1 - at) ** 2 + at * at); a[1] += k * (1 - at); b[1] += k * at; } return Object.assign(W.addLog(a, b, r * 0.88), { drift: 1, seed: i }); });      // each lies on the highest spots under it
}
/** What stands along it, as plants() in savannah.js has it: stout trees on both banks and two on the island, so that a cable finds one from every place in the bed; palms between them, a few bushes. They have dice of their own. */
export function riverside() {
  const R = rng(2612), L = [], put = (kind, s, d, h, r) => L.push({ kind, s, d, h, r, room: 6, yaw: R() * 6.2832, lean: (R() - 0.5) * 0.16 }), stout = (h) => 0.16 + 0.012 * h;
  for (const [d, e, off, h] of [[-68, 1, 4.2, 8.6], [-31, 1, 3.4, 9.4], [33, 1, 3.6, 8.8], [53, 1, 3.4, 9.2], [66, 1, 4.4, 8.2], [-38, -1, 3.8, 8.8], [8, -1, 3.8, 9.4], [24, -1, 3.6, 8.2], [40, -1, 3.4, 8.8], [68, -1, 5.4, 8.0]]) put('umbrella', e > 0 ? section(d).far + off : section(d).near - off, d, h, stout(h));
  for (const [d, e, off, h] of [[-58, 1, 3.2, 14], [-54, 1, 5.6, 12], [25, 1, 3.2, 13.5], [42, 1, 3.4, 15], [44, 1, 6.0, 12.5], [-62, -1, 3.4, 14.5], [-26, -1, 3.2, 12.5], [17, -1, 3.4, 12], [47, -1, 3.2, 14]]) put('palm', e > 0 ? section(d).far + off : section(d).near - off, d, h, 0.02 * h);
  put('umbrella', ISLAND.s + 2, ISLAND.d - 6.5, 10.6, stout(12)); put('umbrella', ISLAND.s - 1.5, ISLAND.d + 4, 9.6, stout(11)); put('umbrella', 291, -5.5, 10.4, stout(11)); for (const [s, d, h] of [[240.4, -33, 7.4], [246.5, 61, 7.8], [260.5, -34, 8.0]]) put('umbrella', s, d, h, stout(10));      // whoever crosses by the cable goes to the first tree of the island and from there to the one beside the ramp: they stand on either side of the road and within reach of each other (36 m), so that she comes past the one on the way to the next, and up the ramp instead of up the wall of the bank. And three that stand alone on the gravel, or from some places in the bed no cable would reach a tree
  for (const [s, d, h] of [[258.0, 1.6, 1.0], [262.4, 11.0, 1.5], [257.0, 9.6, 1.2], [260.4, 17.0, 1.0]]) put('bush', s, d, h, 0.03);
  for (let k = 0, n = 0; k < 400 && n < 12; k++) { const d = (R() - 0.5) * 138, s = lerp(section(d).near + 3, section(d).far - 3, R()); if (chan(s, d) > 0.05 || ford(s, d) < 5 || isle(s, d) > 0 || L.some((q) => Math.hypot(q.s - s, q.d - d) < 7)) continue; n++; put('bush', s, d, 0.6 + 0.6 * R(), 0.03); }
  for (let k = 0, n = 0; k < 400 && n < 16; k++) { const d = (R() - 0.5) * 140, e = R() < 0.5 ? 1 : -1, off = 1.6 + 4 * R(), s = e > 0 ? section(d).far + off : section(d).near - off; if (ford(s, d) < 8 || L.some((q) => Math.hypot(q.s - s, q.d - d) < 4)) continue; n++; put('bush', s, d, 0.8 + 1.1 * R(), 0.03); }
  return L;
}
