/* The last bend below the Abra del Acay, Salta, April 1994: 4,901 to 4,957 m above the sea. The land as arithmetic, no three.js, so that tools/ can drive on it in Node. How it looks is in puna.js, what grows there in ichu.js, what lies about in litter/where.js.
 * s runs along the strip and d to the left, as everywhere: +s points south-west (230 degrees), the valley lies on the left at d 76, the mountain stands on the right. Height 0 is 4,901 m. The road has two legs and one hairpin: 700 m to the pass, then it leaves over the back.
 * Beyond the strip it is the real mountain, out to 60 km (assets/andes.bin, tools/make_andes.py). Where the numbers come from: design-1994/RECON.md beside the worktrees, section 3 and 8. */
import { World, DS, DD, ND, HALF, clamp, lerp, smooth, noise, rng } from './world.js'; import { trace, around } from './yard.js'; import { curve } from './road/plan.js'; import { gravel, scree, snow, ice, rock, heights } from './soil.js'; import { HIGH } from './thin.js';
const PI = Math.PI, tan = (a) => Math.tan(a * PI / 180), hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
export const SIZE = { len: 500, half: 76 };
/** The middle of the road: [s, d, how high]. The first two points and the last three lie off the strip. */
export const LINE = [[-90, 72, -7.4], [-40, 69, -3.2], [0, 64, 0], [45, 61, 2.6], [80, 51, 5.2], [108, 50, 7], [150, 57, 10.2], [190, 50, 13.4], [222, 34, 16.6], [250, 29, 19], [290, 32, 22.2], [325, 21, 25.6], [360, 6, 29], [400, -2, 32.6], [424, -6, 34.8], [432, -7, 35.5], [435.9, -8.6, 35.9], [437.5, -12.5, 36.4], [435.9, -16.4, 36.8], [432, -18, 37.2], [395, -29, 41], [362, -31, 44.4], [330, -37, 47.6], [300, -48, 50.6], [265, -53, 53.2], [235, -56, 55], [200, -59, 56], [165, -61, 56], [125, -66, 54.6], [85, -73, 52.4], [40, -84, 49], [-10, -96, 45]];
const T = trace({ p: LINE.map(([s, d]) => [s, d]) }), at0 = (() => { let i = 0; while (T.S[i] < 0) i++; return i * T.step; })();
/** Metres of the road are counted from where it comes into the strip. */
const metreOf = (s, d) => { let e = 1e9, k = 0; for (let i = 0; i <= T.n; i++) { const r = (T.S[i] - s) ** 2 + (T.D[i] - d) ** 2; if (r < e) { e = r; k = i; } } return k * T.step - at0; };
const climb = curve(LINE.map(([s, d, y]) => [metreOf(s, d), y])); T.Y = Float32Array.from({ length: T.n + 1 }, (_, i) => climb(i * T.step - at0));
/** What there is on the way, in metres of the road. slide: the outer edge has gone. rock: a wall on the right. bend: the hairpin. snow: a bank of it lies over the half towards the mountain. ice: a spring has frozen over the road. brook: another, lower down. pass: the signs. short: from the first leg straight up to the second, through loose rock, 34 m at 22 degrees. */
export const APEX = metreOf(437.5, -12.5), PASS = metreOf(200, -59), BROOK = 62, SLIDE = [262, 272], WALL = [295, 330], SNOW = [PASS - 146, PASS - 62], ICE = [PASS - 104, PASS - 96], FROM = 14, SHORT = { s: 370, low: metreOf(370, 3.4), high: metreOf(370, -30.4), wide: 4 };
/** The road at metre u, v metres to its left: { s, d, yaw, y }. */
export const place = (u, v = 0) => { const i = clamp(Math.round((u + at0) / T.step), 0, T.n); return { s: T.S[i] - T.TD[i] * v, d: T.D[i] + T.TS[i] * v, yaw: Math.atan2(T.TD[i], T.TS[i]), y: T.Y[i] }; };
/** How far the first point of world.lines.road lies before metre 0. */
export const BEFORE = at0;
/** 1 while the drop is on the left, -1 after the hairpin. */
export const drop = (u) => (u < APEX ? 1 : -1);
/** The short cut from edge to edge of the two legs: 17 m of firm ground at 20 degrees, which she can drive, then 13 of loose rock at 30, which she cannot. */
const chute = (s, d) => { const t = clamp(1.4 - d, 0, 29.8), k = Math.max(0, t - 16) , up = 29.97 + 0.374 * t + (k < 2 ? 0.0485 * k * k : 0.194 * (k - 1)); return up + (s - SHORT.s) * lerp(0.0875, -0.1, t / 29.8); };
const near = (u, [a, b], e) => smooth(a - e, a + e, u) * (1 - smooth(b - e, b + e, u));
/** How far the road reaches from its middle, towards the valley and towards the mountain. */
export const reach = (u) => { const wall = near(u, WALL, 5), bend = Math.exp(-(((u - APEX) / 9) ** 2)), gone = near(u, SLIDE, 0.9); return [2.0 - 0.3 * wall + 0.7 * bend - 1.2 * gone, 2.0 - 0.3 * wall + 0.6 * bend]; };

// ---------- the mountain without its road ----------
/** LOW, UP: for each metre of s where the first and the second leg run, and how high. Past the bend they go on straight, or the mountain above it would have a crease. */
const SA = Math.floor(T.S.reduce((a, v) => Math.min(a, v), 0)), LOW = [], UP = []; { const i0 = Math.round((APEX + at0) / T.step), of = (a, b, st) => { const A = []; for (let i = a; i !== b + st; i += st) A[Math.round((T.S[i] - SA))] ??= [T.D[i], T.Y[i]]; return A; }; const fill = (A) => { const E = 429 - SA; let was = null; for (let i = 0; i <= E; i++) { if (A[i]) was = A[i]; else A[i] = was; } for (let i = E; i >= 0; i--) if (!A[i]) A[i] = A[i + 1]; A.length = E + 1; const [p, q] = [A[E - 30], A[E]]; for (let i = 1; i < 260; i++) A.push([0, 1].map((k) => q[k] + (q[k] - p[k]) / 30 * i * Math.exp(-i / 40))); return A; }; LOW.push(...fill(of(0, i0, 1))); UP.push(...fill(of(T.n, i0, -1))); }
const leg = (A, s) => { const u = clamp(s - SA, 0, A.length - 1.001), i = Math.floor(u), f = u - i; return [lerp(A[i][0], A[i + 1][0], f), lerp(A[i][1], A[i + 1][1], f)]; };
/** How far it falls t metres below the first leg: 33 degrees for 35 m, then 22, and less and less towards the bottom of the valley. */
const FALL = (() => { const A = [0]; for (let i = 1; i < 1200; i++) { const t = i * 0.5; A.push(A[i - 1] + 0.5 * lerp(lerp(tan(33), tan(22), smooth(28, 44, t)), tan(9), smooth(150, 420, t))); } return (t) => { const u = clamp(t * 2, 0, 1198), i = Math.floor(u); return lerp(A[i], A[i + 1], u - i); }; })();
const NOSE = (() => { const p = place((WALL[0] + WALL[1]) / 2, -8); return [p.s, p.d]; })(), LIFT = 0.75;      // the road is cut into the slope: so much higher the ground was in its middle before
/** How much of the saddle there is at s: 1 at the pass. */
const saddle = (s) => smooth(128, 165, s) * (1 - smooth(232, 266, s));
/** Height of the slope, for any place. Smooth, without what a hand could lift. */
export function slope(s, d) {
  const [dl, hl] = leg(LOW, s), [du, hu] = leg(UP, s), k = saddle(s); let y;
  if (d >= dl) y = hl + LIFT - FALL(d - dl); else if (d > du) { const flat = 11 * k, t = clamp((dl - d) / Math.max(1, dl - du - flat), 0, 1); y = lerp(hl, hu, t) + LIFT * (1 - 0.8 * k * smooth(0.8, 1, t)); }
  else { const t = du - d, a = smooth(236, 270, s), b = 1 - smooth(92, 140, s), up = tan(23) * Math.min(t, 80), far = tan(12) * Math.min(t, 60), back = -tan(10) * Math.max(0, t - 13); y = hu + LIFT * (1 - 0.8 * k) + a * up + b * far + Math.max(0, 1 - a - b) * back; }
  { const q = Math.hypot((s - NOSE[0]) / 21, (d - NOSE[1]) / 13); if (q < 1) y += 3.4 * (1 - q * q) ** 2 * smooth(0.5, 5, dl - d); }      // a nose of rock, through which the road has been blasted
  const e = s - 440.5 - 3 * noise(d / 13, 5) * smooth(4, 14, Math.abs(d + 12.5)); if (e > -3) { const x = Math.max(0, e + 3), q = x < 9 ? x * x / 18 : x - 4.5; y -= (tan(31) * q + 0.5 * smooth(0, 3, x)) * smooth(-62, -14, d); }      // the bend sits on a spur: straight ahead the ground falls away as well, on the side of the mountain it goes on
  return y;
}
const rills = (s, d) => { const a = noise(s / 8.5 + 0.8 * noise(s / 23, d / 31), d / 52 + 11); return smooth(0.17, 0.0, Math.abs(a)) * smooth(-0.35, 0.25, noise(s / 31 + 4, d / 40)); };      // where melting snow has run down
/** The same with its humps, rills and ribs. */
export function land(s, d) {
  const k = saddle(s) * smooth(-30, -48, d), y = slope(s, d) + (0.95 * noise(s / 47, d / 47 + 3) + 0.42 * noise(s / 19 + 5, d / 19)) * (1 - 0.7 * k) + 0.13 * noise(s / 6.5, d / 6.5); return y - 0.42 * rills(s, d) * (1 - k);
}

// ---------- the real one round it ----------
const AZ = 384, FIRST = 40, STEP = 1.0592, RINGS = 126, MIDX = 200, MIDZ = 59; let NET = null;
/** The net of real heights, as it comes out of the file. */
export const feed = (buffer) => { NET = new Int16Array(buffer); };
export const net = () => ({ NET, AZ, FIRST, STEP, RINGS, MIDX, MIDZ });
/** How high the real mountain stands at x, z. */
export function real(x, z) {
  if (!NET) return slope(x, -z); const a = x - MIDX, b = z - MIDZ, r = Math.max(FIRST, Math.hypot(a, b)), u = clamp(Math.log(r / FIRST) / Math.log(STEP), 0, RINGS - 1.001), v = ((Math.atan2(b, a) / (2 * PI) * AZ) % AZ + AZ) % AZ, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, n = (j + 1) % AZ, H = (p, q) => NET[p * AZ + q]; return lerp(lerp(H(i, j), H(i, n), g), lerp(H(i + 1, j), H(i + 1, n), g), f) / 10;
}
/** How far outside of the strip, m. */
export const outside = (s, d) => Math.hypot(Math.max(0, -s, s - SIZE.len), Math.max(0, Math.abs(d) - SIZE.half));
/** The land everywhere, as it was before anybody built a road: within a few hundred metres the strip's own slopes run into the real ones. */
const wild = (s, d) => { const e = outside(s, d); if (e <= 0) return land(s, d); const y = real(s, -d), t = 1 - smooth(0, 240, e); if (t <= 0) return y; const a = clamp(s, 0, SIZE.len), b = clamp(d, -SIZE.half, SIZE.half), f = 1 - smooth(0, 22, e); return y + (land(a, b) - real(a, -b)) * t * (1 - f) + (f > 0 ? (land(s, d) - y) * f : 0) + (0.7 * noise(s / 19, d / 19) + 0.25 * noise(s / 6.5, d / 6.5)) * smooth(0, 20, e) * t; };      // at its edge it is as high as the strip is there, and what the two are apart fades over 240 m

/** Where the road goes on beyond the strip, down to La Poma and down to San Antonio: for 60 and 44 m, until it is out of sight behind a shoulder of the mountain. As somebody would build it who has no money: it keeps to the slope, falls a little and winds as tightly as it has to. Points two metres apart: [s, d, height]. */
let ENDS = null; const ends = () => ENDS ||= [[at0, PI, 30], [(() => { let i = Math.round((PASS + at0) / T.step); while (i < T.n && T.D[i] > -HALF + 0.4) i++; return i * T.step; })(), 0, 22]].map(([m, turn, n]) => {
  const i = Math.round(m / T.step); let [s, d, a, z] = [T.S[i], T.D[i], Math.atan2(T.TD[i], T.TS[i]) + turn, T.Y[i]], w = 0; const P = [[s, d, z]]; for (let j = turn ? i + 8 : i - 8; turn ? T.S[j] < 9 : T.D[j] < -58; j += turn ? 8 : -8) P.unshift([T.S[j], T.D[j], T.Y[j]]); for (let k = 0; k < n; k++) { let best = 0, c0 = 1e9; for (let q = -4; q <= 4; q++) { const b = a + (k < 4 ? 0 : q / 4 * 2 / 15), c = Math.abs(wild(s + 7 * Math.cos(b), d + 7 * Math.sin(b)) - (z - 0.30)) + 0.25 * Math.abs(q / 4 - w); if (c < c0) { c0 = c; best = q / 4; } } w = best; a += k < 4 ? 0 : w * 2 / 15; s += 2 * Math.cos(a); d += 2 * Math.sin(a); z += clamp(wild(s, d) - z, -0.17, 0.02); P.push([s, d, z]); }
  const S = P.map((p) => p[0]), D = P.map((p) => p[1]); return { P, box: [Math.min(...S) - 12, Math.max(...S) + 12, Math.min(...D) - 12, Math.max(...D) + 12] };
});
/** How far a place outside is from the middle of the road there, how high the road is, and how much of it is left (it fades out in the end), or null. */
export function beyond(s, d) { let e = 12, z = 0, t = 0; for (const { P, box } of ends()) { if (s < box[0] || s > box[1] || d < box[2] || d > box[3]) continue; for (let i = 1; i < P.length; i++) { const [a, b, y0] = P[i - 1], [p, q, y1] = P[i], x = p - a, y = q - b, f = clamp(((s - a) * x + (d - b) * y) / (x * x + y * y), 0, 1), r = Math.hypot(s - a - f * x, d - b - f * y); if (r < e) { e = r; z = lerp(y0, y1, f); t = P.length - i - f; } } } return e < 12 ? { e, z, left: smooth(0, 5, t) } : null; }
/** The land everywhere, with the road where it leaves the strip: cut into the slope above, tipped over the edge below. all: on the last metres of the strip as well, where otherwise the land is meant as it was. */
export const country = (s, d, all = false) => { const y = wild(s, d); if (!all && s > 0.01 && s < SIZE.len - 0.01 && Math.abs(d) < SIZE.half - 0.01) return y; const q = beyond(s, d); if (!q) return y; const e = q.e - 2; return lerp(y, e <= 0 ? q.z : y > q.z ? Math.min(y, q.z + Math.max(0, e - 0.4) * 1.05) : Math.max(y, q.z - Math.max(0, e - 0.25) * 0.66), q.left); };
/** The lines of the sheet round the strip (puna.js), m: coarse, but for the two places where the road leaves. The strip bends its outermost metres to it. */
export const SHEET = (() => { const row = (a, b, st) => Array.from({ length: Math.round((b - a) / st) + 1 }, (_, i) => a + i * st), L = SIZE.len, far = [4, 9, 16, 25, 36, 50, 67, 88, 113, 143, 178, 218], side = [HALF - 4, HALF, 80, 85, 91, 98, 107, 118, 131, 146, 164, 185, 209, 237, 270, 306], all = (...A) => { const B = A.flat().sort((p, q) => p - q); return B.filter((v, i) => !i || v - B[i - 1] > 0.45); }; return { S: all(row(0, L, 6), [4, L - 4, L], far.map((v) => -v), far.map((v) => L + v), row(-34, 0, 1), row(-84, -34, 2.5), row(20, 78, 1)), D: all(side, side.map((v) => -v), row(-60, 60, 8), row(54, 86, 1), row(86, 116, 3), row(-98, -69, 1)) }; })();

// ---------- the strip ----------
export class Andes extends World {
  constructor() { super(new ArrayBuffer(2), null); this.swept = Array.from({ length: 12 }, (_, i) => [SHORT.s, 1.5 - 2.7 * i, 3.6]); }      // swept: where no block may lie (litter/where.js), all the way up the short cut
  buildPath() { const n = this.ns = Math.round(SIZE.len / DS) + 1; this.len = (n - 1) * DS; this.px = Float64Array.from({ length: n }, (_, i) => i * DS); this.pz = new Float64Array(n); this.tx = new Float64Array(n).fill(1); this.tz = new Float64Array(n); this.py = new Float64Array(n); this.base = new Float64Array(n); this.riverY = -1e9; this.flow = 0; this.riverAt = this.at(-1e6); this.soaked = 0; this.arid = true; this.high = HIGH; }
  locate(x, z, o) { o.s = x; o.d = -z; o.far = x < -130 || x > this.len + 130 || Math.abs(z) > 130; if (o.far) { o.s = 0; o.d = 1e3; } return o; }
  at(s, d = 0) { return { x: clamp(s, -120, this.len + 120), z: -d, tx: 1, tz: 0, yaw: PI / 2 }; }
  demAt(x, z) { return country(x, -z); }
  shape(s, d) { return country(s, d); }
  height(x, z) { const over = Math.max(-x, x - this.len); if (over <= 0) return super.height(x, z); const s = clamp(x, 0, this.len), e = over < 3 && Math.abs(z) < HALF - 0.2 ? (super.height(s, z) - country(s, -z)) * (1 - smooth(0, 3, over)) : 0; return country(x, -z) + e; }
  waterY() { return -1e9; }
  flowAt() { return 0; }
  deck() { return -1e9; }
  mark(a, b) { for (let i = Math.max(0, a); i <= Math.min(this.ns - 1, b); i++) { this.rows.add(i); this.trod.add(i); } }
  reset() { const { h, soft, tread, h0, soft0 } = this; for (const i of this.trod) { const a = i * ND, b = a + ND; h.set(h0.subarray(a, b), a); soft.set(soft0.subarray(a, b), a); tread.fill(0, a, b); this.rows.add(i); } this.trod.clear(); }
  /** road: gravel under the wheels, line: the two bare tracks, rock: a wall or a rib of it, scree: loose stones, grass: tufts, white: snow, glass: ice, wet: where a spring seeps. slick, black, sand and churn are there for whoever asks for them. */
  buildGrid() {
    const N = this.ns, n = N * ND, h = this.h = new Float32Array(n), G = { ns: N, nd: ND, ds: DS, dd: DD, d0: -HALF }; for (const k of ['soft', 'slick', 'tread']) this[k] = new Float32Array(n); this.churn = new Float32Array(0); for (const k of ['sand', 'black', 'rock', 'road', 'grass', 'line', 'clay', 'burnt', 'green', 'shake', 'scree', 'white', 'glass']) this[k] = new Uint8Array(n); this.rows = new Set(); this.trod = new Set(); this.plates = []; this.level = -1e4;
    const Q = 4, cn = Math.floor((N - 1) / Q) + 4, cd = Math.floor((ND - 1) / Q) + 4, C = new Float32Array(cn * cd), R = new Float32Array(cn * cd), cub = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2];      // every fourth square, then drawn out smoothly: the shapes are larger than that
    for (let i = 0, k = 0; i < cn; i++) for (let j = 0; j < cd; j++, k++) { const s = (i - 1) * Q * DS, d = (j - 1) * Q * DD - HALF; C[k] = land(s, d); R[k] = rills(s, d); } const steep0 = new Float32Array(cn * cd); for (let i = 1; i < cn - 1; i++) for (let j = 1; j < cd - 1; j++) { const k = i * cd + j; steep0[k] = Math.hypot((C[k + cd] - C[k - cd]) / (2 * Q * DS), (C[k + 1] - C[k - 1]) / (2 * Q * DD)); }
    const WJ = Array.from({ length: ND }, (_, j) => [Math.floor(j / Q), cub(j / Q - Math.floor(j / Q)), j / Q - Math.floor(j / Q)]), W4 = [0, 1, 2, 3].map((q) => cub(q / Q)), STEEP = new Float32Array(n), RILL = new Float32Array(n);
    for (let i = 0; i < N; i++) { const a = Math.floor(i / Q) * cd, c = W4[i % Q], f = (i % Q) / Q; for (let j = 0; j < ND; j++) { const [b, w, g] = WJ[j], k = a + b, q = i * ND + j; let y = 0; for (let r = 0; r < 4; r++) { const m = k + r * cd; y += c[r] * (w[0] * C[m] + w[1] * C[m + 1] + w[2] * C[m + 2] + w[3] * C[m + 3]); } h[q] = y; const m = k + cd + 1, two = (A) => (A[m] * (1 - g) + A[m + 1] * g) * (1 - f) + (A[m + cd] * (1 - g) + A[m + cd + 1] * g) * f; STEEP[q] = two(steep0); RILL[q] = two(R); } }
    const U = new Float32Array(n).fill(1e6), V = new Float32Array(n); this.lines = { road: Object.assign({}, T, { w: 2 }) }; around(T, 26, G, (k, u, v, end) => { if (!end) { U[k] = u - at0; V[k] = v; } }); { const i0 = Math.round((APEX + at0) / T.step), w = Math.round(44 / T.step), c = [T.S[i0] - 5.5, T.D[i0]]; for (let i = Math.floor((c[0] - 6) / DS); i <= Math.min(N - 1, (c[0] + 38) / DS); i++) for (let j = Math.floor((c[1] - 38 + HALF) / DD); j <= (c[1] + 38 + HALF) / DD; j++) { const s = i * DS, d = j * DD - HALF; if (Math.hypot(s - c[0], d - c[1]) > 38) continue; let e = 1e9, q = i0; for (let g = i0 - w; g <= i0 + w; g += 2) { const r = (T.S[g] - s) ** 2 + (T.D[g] - d) ** 2; if (r < e) { e = r; q = g; } } for (const g of [q - 1, q + 1]) { const r = (T.S[g] - s) ** 2 + (T.D[g] - d) ** 2; if (r < e) { e = r; q = g; } } const x = s - T.S[q], y = d - T.D[q], k = i * ND + j; U[k] = q * T.step - at0 + x * T.TS[q] + y * T.TD[q]; V[k] = y * T.TS[q] - x * T.TD[q]; } }
    for (let i = 0, k = 0; i < N; i++) { const s = i * DS; for (let j = 0; j < ND; j++, k++) {
      const d = j * DD - HALF, u = U[k], y0 = h[k], n1 = noise(s * 1.7, d * 1.7), n2 = noise(s * 3.9, d * 3.9), n3 = noise(s / 2.3, d / 2.3), n4 = noise(s / 6.1 + 9, d / 6.1); let y = y0, on = 0, fresh = 0, wall = 0, worn = 0, e = 99, to = 0;
      if (u < 1e5) {      // the road, its cut and what was tipped over its edge
        const v = V[k], D = drop(u), valley = v * D > 0, [wv, wh] = reach(u), w = valley ? wv : wh, z = climb(u) - (valley ? 0.02 : 0) * Math.abs(v), rough = 0.22 * n3 + 0.10 * n1, stony = near(u, WALL, 5); e = Math.abs(v) - w + 0.12 * n3; to = valley ? 1 : -1;
        if (e <= 0) { on = 1; y = z; } else if (valley) { const gone = near(u, SLIDE, 0.8), steep = lerp(tan(33.5), 2.4, gone * smooth(2.2, 0.6, e)), berm = 0.10 * hump(e, 0.35, 0.45) * (1 - gone); y = Math.max(y0 - 0.7 * gone * smooth(9, 1, e), z - Math.max(0, e - 0.25) * steep) + berm; if (y0 > z) y = Math.min(y0, z + e * 0.9); fresh = smooth(0.12, 0.35, y - y0) * smooth(14, 9, e); }
        else { const cut = lerp(tan(48 + 7 * noise(u / 9, 6)), 6, stony), foot = 0.09 * hump(e, 0.32, 0.42); y = Math.min(y0, z + Math.max(0, e - 0.45) * cut + rough * smooth(0.5, 1.2, e) * 0.6) - foot; if (y0 < z) y = Math.max(y0, z - e * tan(30)); fresh = smooth(0.15, 0.45, y0 - y) * smooth(0.2, 0.7, e); wall = fresh * stony; }
        if (on) { const wob = 0.22 * noise(u / 17, 1), r = hump(v - wob, 0.74, 0.42) + hump(v - wob, -0.74, 0.42), mid = hump(v - wob, 0, 0.40), hole = Math.max(0, noise(u / 8.5, 21) - 0.40), shake = smooth(0.15, 0.55, noise(u / 21, 8)); worn = clamp(1.25 * r + 0.3 * n3 + 0.1, 0, 1); y += -0.045 * r * (1 + 0.5 * noise(u / 9, 4)) + 0.022 * mid + 0.014 * n1 + 0.010 * n2 - 0.24 * hole * hump(v - 1.1 * noise(u / 11, 2), 0, 1.2) + 0.015 * shake * Math.sin((u + 0.7 * noise(u / 8, 3)) / 0.72 * 2 * PI + 0.7 * noise(v * 0.8, u / 6)); this.shake[k] = 255 * shake; }
      }
      const lane = !on && d < 3 && d > -29.5 ? smooth(SHORT.wide + 2.6, SHORT.wide, Math.abs(s - SHORT.s) + 0.25 * n3) : 0; if (lane > 0) { y = lerp(y, chute(s, d), lane); fresh *= 1 - lane; }
      const steepness = STEEP[k];
      const rib = 0, stony = smooth(0.40, 0.70, noise(s / 11 + 30, d / 6) + 0.22 * n3) * smooth(0.30, 0.40, steepness), loose = Math.max(fresh * (1 - wall), 0.85 * stony, smooth(0.50, 0.60, steepness + 0.10 * n4), 0.8 * RILL[k], lane > 0 ? smooth(0.55, 0.9, lane + 0.12 * n3) * smooth(-10.5, -13, d + 1.2 * n4) : 0) * (1 - on) * (1 - rib), high = y0 + 3 * n4, rubble = smooth(48, 53, high) * (1 - on);      // rubble: near the pass stones lie side by side and hardly anything grows
      if (!on) y += (0.030 * n1 + 0.018 * n2) * (1 + 1.3 * Math.max(loose, rubble)) * (1 - 0.6 * wall) + rib * (0.42 + 0.30 * n3); 
      // brook and spring, frozen; snow that has blown over the road from the mountain side, and strips of it above
      let glass = 0, white = 0; if (u < 1e5) { const v = V[k], bed = u + 0.5 * n4 + 0.12 * v; glass = Math.max(smooth(1.6, 1.2, Math.abs(bed - BROOK) + 0.25 * n3) * smooth(24, 18, Math.abs(v)), near(u + 0.6 * n3, ICE, 0.5) * smooth(-1.4, -0.7, -v * drop(u) + 0.35 * n3) * smooth(9, 5, Math.abs(v))); y -= 0.12 * smooth(2.1, 1.1, Math.abs(bed - BROOK)) * smooth(24, 18, Math.abs(v)); const hill = -v * drop(u), here = near(u + 2 * n3, SNOW, 4); white = here * smooth(-0.35, 0.55, hill + 0.55 * n4 + 0.18 * n3) * smooth(9.5, 6.0, hill + 1.2 * n4); const thick = here * smooth(-0.35, 2.6, hill + 0.55 * n4) * smooth(9.5, 6.0, hill + 1.2 * n4); if (white > 0) { y += 0.34 * thick * (0.75 + 0.35 * n3); this.soft[k] = Math.max(0, 0.75 * 0.34 * thick * (0.75 + 0.35 * n3)); } }
      { const a = noise(s / 21 + 3.1 + d / 60, d / 2.6 + 0.4 * n4), up = smooth(47, 53, high) * (1 - smooth(10, 3.2, e) * (e < 98 ? 1 : 0)), strip = up * smooth(0.36, 0.46, a + 0.08 * n3); if (strip > white) { white = strip; const thick = 0.16 * strip; y += thick; this.soft[k] = 0.8 * thick; } }
      h[k] = y; this.road[k] = 255 * on * (1 - white) * (1 - glass); this.line[k] = 255 * worn * (1 - white); this.rock[k] = 255 * Math.max(wall, rib); this.scree[k] = 255 * clamp(Math.max(loose, 0.9 * rubble), 0, 1); this.white[k] = 255 * white; this.glass[k] = 255 * glass * (1 - white);
      const clump = clamp(0.60 + 0.6 * noise(s / 4.1, d / 4.1) + 0.35 * noise(s / 13, d / 13 + 40), 0, 1); this.grass[k] = 255 * clump * (1 - on) * (1 - 0.86 * loose) * (1 - rubble) * (1 - Math.max(wall, rib)) * (1 - white) * (1 - glass) * smooth(0.15, 0.7, e);
      if (!white) this.soft[k] = glass > 0.5 ? 0 : on ? 0.012 + 0.014 * (1 - worn) : lerp(0.016, 0.075 + 0.03 * n3, Math.max(loose, 0.4 * rubble)) * (1 - Math.max(wall, rib));
    } }
    { const L = this.len, X = SHEET.S.filter((v) => v >= 0 && v <= L), Z = SHEET.D.filter((v) => Math.abs(v) <= HALF), line = (A, f) => { const Y = A.map(f); return (v) => { let i = 1; while (i < A.length - 1 && A[i] < v) i++; return lerp(Y[i - 1], Y[i], clamp((v - A[i - 1]) / (A[i] - A[i - 1]), 0, 1)); }; }, E = [line(X, (s) => country(s, -HALF)), line(X, (s) => country(s, HALF)), line(Z, (d) => country(0, d)), line(Z, (d) => country(L, d))], w = 1.8, bend = (k, e, y) => { const t = smooth(w, 0, e); h[k] = lerp(h[k], y + 0.05, t); this.soft[k] *= 1 - t; };
      for (let i = 0; i < N; i++) for (let j = 0; j * DD < w; j++) { bend(i * ND + j, j * DD, E[0](i * DS)); bend(i * ND + ND - 1 - j, j * DD, E[1](i * DS)); } for (let j = 0; j < ND; j++) for (let i = 0; i * DS < w; i++) { const d = j * DD - HALF, k = Math.min(1, (HALF - Math.abs(d)) / w); if (k > 0) { bend(i * ND + j, i * DS, E[2](d)); bend((N - 1 - i) * ND + j, i * DS, E[3](d)); } } }      // the squares of that sheet are 6 and 8 m wide (puna.js, country), and between their corners it is flat
    this.bridge = Object.assign(this.bridge, { s0: 1e6, s1: 1e6 + 1, y0: -1e3, y1: -1e3, r: 0.2, logs: [], x: 1e6, z: 1e6, bars: [] }); this.bridges = []; this.h0 = h.slice(); this.soft0 = this.soft.slice();
  }
  /** What a wheel finds, and what that is made of. */
  ground(x, z, y, o, soil) {
    super.ground(x, z, y, o, soil); const s = o.s, d = o.d; if (s < 0 || s > this.len) { const e = 0.4, H = (a, b) => this.height(a, b); o.h = H(x, z); o.soft = 0.03; o.nx = (H(x - e, z) - H(x + e, z)) / (2 * e); o.nz = (H(x, z - e) - H(x, z + e)) / (2 * e); const l = 1 / Math.hypot(o.nx, 1, o.nz); o.nx *= l; o.ny = l; o.nz *= l; } o.slick = 0.15; o.sand = o.black = o.hole = o.damp = 0;
    if (Math.abs(d) < HALF - 0.4 && s > 0.4 && s < this.len - 0.4 && !o.on) { const k = Math.round(s / DS) * ND + Math.round(d / DD + (ND - 1) / 2); o.rock = this.rock[k] / 255; o.road = this.road[k] / 255; o.rib = 0.015 * this.shake[k] / 255 * o.road; o.white = this.white[k] / 255; o.glass = this.glass[k] / 255; o.loose = this.scree[k] / 255; } else { o.rock = o.road = o.rib = o.white = o.glass = 0; o.loose = 0.6; }
    o.earth = o.on || o.deck ? null : o.white > 0.4 && o.soft > 0.012 ? snow : o.white > 0.4 || o.glass > 0.5 ? (o.glass > 0.5 ? ice : snow) : o.rock > 0.5 ? rock : o.road > 0.4 ? gravel : o.loose > 0.45 ? scree : heights; return o;
  }
  /** Which square of the ground lies there. */
  cell(s, d) { return clamp(Math.round(s / DS), 0, this.ns - 1) * ND + clamp(Math.round(d / DD + (ND - 1) / 2), 0, ND - 1); }
  /** Where a place lies along the road: { u: metres, v: m to its left }, or null if it is further off than far. */
  on(s, d, far = 90) { let e = far, k = -1; const look = (a, b, st) => { for (let i = Math.max(0, a); i <= Math.min(T.n, b); i += st) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e) { e = r; k = i; } } }; look(0, T.n, 8); if (k < 0) return null; look(k - 8, k + 8, 1); return { u: k * T.step - at0, v: (d - T.D[k]) * T.TS[k] - (s - T.S[k]) * T.TD[k] }; }
  deform(s, d, press, dig, width) { super.deform(s, d, press, dig, width); const c = Math.round(s / DS); this.mark(c - 1, c + 1); }
  dig(x, z, r) { super.dig(x, z, r); const c = Math.round(x / DS), a = Math.ceil(r / DS); this.mark(c - a, c + a); }
  crater(x, z, r, deep) { super.crater(x, z, r, deep); const c = Math.round(x / DS), a = Math.ceil(1.75 * r / DS); this.mark(c - a, c + a); }
}

// ---------- where the crew helps ----------
/** Whether she can be set down there: on the road or on level ground, not on snow or ice, not at the edge. */
export function safe(W, s, d) { const q = W.on(s, d, 8), h = (a, b) => W.gridH(s + a, d + b); if (s < 6 || s > W.len - 6 || Math.abs(d) > HALF - 4 || !q) return false; const k = Math.round(s / DS) * ND + Math.round(d / DD + (ND - 1) / 2); return Math.abs(q.v) < 1.2 && !(q.u > SLIDE[0] - 7 && q.u < SLIDE[1] + 5) && Math.abs(q.u - APEX) > 9 && W.white[k] < 60 && W.glass[k] < 60 && Math.hypot(h(1.8, 0) - h(-1.8, 0), h(0, 1.8) - h(0, -1.8)) < 0.9; }
export function further(W, s, d, fs, fd, m) { const q = W.on(s, d, 7); if (!q) return null; const p = place(q.u), a = Math.cos(p.yaw) * fs + Math.sin(p.yaw) * fd > 0 ? 1 : -1, r = place(q.u + a * m); return { s: r.s, d: r.d }; }
export function lens(W, s, d, fs, fd) { const w = W.on(s, d, 10); if (!w) return null; const p = place(w.u), a = Math.cos(p.yaw) * fs + Math.sin(p.yaw) * fd > 0 ? 1 : -1, u = Math.round((w.u + 13 * a) / 26) * 26 + 3, q = place(u, Math.abs(u - PASS - 8) < 27 ? drop(u) * 4.4 : -drop(u) * 4.6); return { s: q.s, d: q.d, up: 1.6 }; }      // on the mountain side: on the other there is nothing to stand on. But at the pass, where it is level, the convoy stands there
export function home(W, s, d, free = () => true) { const q = W.on(s, d, 1e9), u0 = q ? q.u : FROM; for (let e = 0; e < 400; e += 2) for (const u of [u0 - e, u0 + e]) { const p = place(u); if (u > 8 && u < PASS + 90 && safe(W, p.s, p.d) && free(p.s, p.d)) return p; } return place(FROM); }
export const SAY = []; void rng;
