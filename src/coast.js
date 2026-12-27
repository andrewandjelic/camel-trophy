/* The end of the road of 1994: the back of a last dune, its edge, a face of sand 65 m high, a beach, and the Pacific. The land as arithmetic, no three.js, so that tools/ can drive on it in Node. How it looks is in coastland.js.
 * It is a third room of the same world (andes.js: the mountain, the plain, and this), four kilometres beyond the salt where nobody ever looks, and has no rows: a height is worked out where somebody asks for it. So it costs no memory and nobody has to load anything. andes.js asks here() first and hands over: locate, at, height, waterY, ground, outOf, safe.
 * a: m beyond the edge towards the sea, b: m to the left of the way. The way looks to 272 degrees on the compass, where the sun of this game goes down at the end of April (hours.js): at five past seven it stands four degrees high over the water, straight ahead.
 * That such a dune stands on that beach is ASSUMED: the event ended on the beach of Hornitos, 120 km north of Antofagasta; the great dune in mind stands at Iquique, further north. */
import { clamp, smooth, noise } from './world.js'; import { snow, strand } from './soil.js';
const PI = Math.PI, X0 = -4000, Z0 = 0, A = 42 * PI / 180, C = Math.cos(A), N = Math.sin(A);
/** SEA: how high the water stands. TOP: the edge over it. RUN: where the way in begins. HORN: on the left the wind has built the edge higher: [b of its middle, half its width, how high, over how many metres it rises]. BED: the sea gets a metre deeper every so many metres, for the first SHELF of them. */
export const SEA = -300, TOP = 65, RUN = 132, HORN = [27, 8, 0.9, 16], BED = 90, SHELF = 81; const FULL = 55, MOST = 31, RISE = Math.tan(4.5 * PI / 180);
export const here = (x) => x < -2000, own = (x, z) => [(x - X0) * C + (z - Z0) * N, (x - X0) * N - (z - Z0) * C], back = (a, b = 0) => [X0 + a * C + b * N, Z0 + a * N - b * C];
/** Where somebody stands who looks to the sea: as place() in andes.js. */
export const place = (a, b = 0) => { const [x, z] = back(a, b); return { s: x, d: -z, yaw: -A }; };
/** The face, from the edge down to the bed of the sea: steepest above, flatter and flatter towards the foot. */
const ST = 0.25, FACE = (() => { const L = []; let y = SEA + TOP + 1.5; for (let i = 0, a = 0; i < 6000; i++, a += ST) { L.push(y); const h = y - (SEA + 1.5), g = h > FULL ? MOST : MOST * Math.pow(Math.max(0, h) / FULL, 0.62), on = a < 6 ? smooth(0, 6, a) : 1; y -= h > 0.5 ? Math.tan(Math.max(1.4, g) * on * PI / 180) * ST : (y > SEA ? ST / 42 : y > SEA - SHELF / BED ? ST / BED : ST / 18); } return (a) => { const u = clamp(a / ST, 0, L.length - 1.001), i = u | 0; return L[i] + (L[i + 1] - L[i]) * (u - i); }; })();
export const FOOT = (() => { let a = 0; while (FACE(a) > SEA + 2.2) a++; return a; })(), SHORE = (() => { let a = FOOT; while (FACE(a) > SEA) a += 0.25; return a; })();
/** The edge does not run dead straight, but it does where she comes over it: by how much further out it lies at b. Whoever draws it lays his lines along it, or its edge is a saw. */
export const wander = (b) => smooth(44, 90, Math.abs(b - 8)) * (7 * noise(b / 61, 3.3) + 2.5 * noise(b / 17, 8.1));
const horn = (a, b) => { const [m, w, h, l] = HORN; return a > -l && a < 5 ? h * smooth(w + 3, w - 6, Math.abs(b - m)) * (a < 0 ? ((a + l) / l) ** 1.8 : (1 - a / 5) ** 1.2) : 0; };
/** Height of the land there, for a and b. */
export function land(a, b) { a -= wander(b); const wild = a > 3 ? (0.10 * noise(a / 7, b / 7) + 0.35 * noise(a / 38, b / 38) * smooth(SHORE - 10, FOOT - 40, a)) * smooth(3, 24, a) : a < -4 ? (0.5 * noise(a / 33, b / 29) + 0.12 * noise(a / 9, b / 11)) * smooth(12, 34, Math.abs(b - 12)) * smooth(-4, -14, a) : 0; return (a < 0 ? FACE(0) + a * RISE : FACE(a)) + horn(a, b) + wild; }
export const height = (x, z) => { const [a, b] = own(x, z); return land(a, b); };
/** What it drives like. The face is no river sand: whoever keeps his foot down gathers speed on it, hard tyres or soft, and spinning wheels dig little. */
export const dune = Object.assign(Object.create(Object.getPrototypeOf(snow)), snow, { id: 'dune', firm: 0.55, mud: 0.48, bear: 42000, roll: 0.9, spread: 1.4, give: 0.45, spun: 0.14, dig: 0.3, side: 0.9, plough: 1.0, bald: 0, dirt: 0 });
/** As ground() in world.js: what a wheel finds at x, z. */
export function ground(x, z, o) {
  const e = 0.4, l0 = o.nx = (height(x - e, z) - height(x + e, z)) / (2 * e), l1 = o.nz = (height(x, z - e) - height(x, z + e)) / (2 * e), l = 1 / Math.hypot(l0, 1, l1), [a] = own(x, z); o.s = x; o.d = -z; o.far = false; o.h = height(x, z); o.nx *= l; o.ny = l; o.nz *= l; o.on = null; o.deck = o.log = o.hole = o.damp = o.rib = o.rock = o.road = o.white = o.glass = o.loose = o.salt = o.black = 0; o.fixed = false; o.slick = 0.15;
  const wet = smooth(SHORE - 26, SHORE - 14, a); o.sand = 1 - wet; o.soft = a < 0 ? 0.02 : a < FOOT - 6 ? 0.05 : 0.03; o.earth = a < FOOT - 6 ? dune : strand; return o;
}
/** How far outside of the land a place is, m, below zero while it is inside. */
export const outOf = (s, d) => { const [a, b] = own(s, -d); return Math.max(-a - RUN - 60, a - SHORE - 120, Math.abs(b) - 170); };

// ---------- three hands, and the sea ----------
/** Every step of the physics, before the truck takes it. In the air her nose follows the ground below her; coming down the sand takes the blow; and on the slope a hand keeps her from going over sideways: her lean is measured against the ground and not against the horizon (steady.js would push her uphill). Nothing real does this (ASSUMED): without it one flight in six cost her the front axle. */
export function hands(T, W) {
  if (T.track || T.R[4] < 0.15) return; const R = T.R, M = T.S.mass, X = (T.extra ||= []), up = [R[1], R[4], R[7]], pair = (f, r) => X.push({ f: up.map((e) => e * f), r }, { f: up.map((e) => -e * f), r: r.map((e) => -e) });
  let nx = 0, ny = 0, nz = 0, low = 1e9, on = 0; for (const w of T.wheel) { nx += w.g.nx || 0; ny += w.g.ny || 1; nz += w.g.nz || 0; low = Math.min(low, w.c[1] - 0.4 - W.height(w.c[0], w.c[2])); if (w.contact) on++; }
  { const roll = Math.atan2(R[0] * nx + R[3] * ny + R[6] * nz, R[1] * nx + R[4] * ny + R[7] * nz), q = Math.abs(roll); if (q > 0.14) pair(-clamp((24 * Math.sign(roll) * smooth(0.14, 0.45, q) + 9 * T.om[2]) * M / 3.9, -15 * M, 15 * M), [0.7, 0, 0]); }
  if (!on) { const v = Math.hypot(T.v[0], T.v[2]) || 1, ux = T.v[0] / v, uz = T.v[2] / v, x = T.p[0] + 0.35 * T.v[0], z = T.p[2] + 0.35 * T.v[2], to = Math.atan((W.height(x + 1.5 * ux, z + 1.5 * uz) - W.height(x - 1.5 * ux, z - 1.5 * uz)) / 3), e = Math.asin(clamp(R[5], -1, 1)) - to; pair(-clamp((6 * e - 5 * T.om[0]) * M, -10 * M, 10 * M), [0, 0, 1.3]); }
  if (low < 1.2) { const x = T.p[0], z = T.p[2], gx = (W.height(x + 1, z) - W.height(x - 1, z)) / 2, gz = (W.height(x, z + 1) - W.height(x, z - 1)) / 2, l = 1 / Math.hypot(1, gx, gz), n = [-gx * l, l, -gz * l], vn = T.v[0] * n[0] + T.v[1] * n[1] + T.v[2] * n[2]; if (vn < -2.5) { const f = Math.min(45, (-vn - 2.5) * 9) * M; X.push({ f: n.map((e) => e * f), r: [0, 0, 0] }); } }
}
/** The sea takes her speed: at her middle and not at her nose, or she stands on her head at 120. From there on nothing bends and nothing drowns: she has earned that. Returns how deep it is under her. */
export function sea(T, was) { const [a] = own(T.p[0], T.p[2]); if (a < SHORE - 1) { was.damage = T.damage; return 0; } const deep = SEA - height(T.p[0], T.p[2]), v = Math.hypot(...T.v), f = Math.min(17, 0.04 * v * v + 0.5 * v) * smooth(0, 0.35, deep) * T.S.mass; if (v > 0.05) (T.extra ||= []).push({ f: T.v.map((e) => -e / v * f), r: [0, 0, 0] }); T.damage = Math.min(T.damage, was.damage ?? T.damage); T.swamp = Math.min(T.swamp || 0, 0.2); return deep; }
