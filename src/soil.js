/* How the ground of 1991 drives: black cotton soil, river sand, granite, dust road, plain. Pure arithmetic, so tools/ can drive on it in Node.
 * Savannah.ground() says with `earth` what a tyre stands on, and vehicle.js then takes its numbers from here instead of those of the red clay. The trail and the yard have no earth and drive as before, to the last bit. */
import { clamp, lerp, smooth, DS, DD, ND, CHUNK } from './world.js'; import { knead } from './flat.js';
const MID = (ND - 1) / 2;
/** What a wheel finds. bear: how much the soft layer carries, N/m² (the clay of the trail: 40000 dry, 25000 wet). plane: how much more at speed. spread: how much more with the tyres let down, their print is so much longer. mud, firm: grip in the soft layer and on what lies under it. bald: how much of it a full tread loses.
 * roll: how hard the soft layer is to push through, against that clay. give: how stiffly the ground holds the tread, 1 = only the tyre gives; sand gives way first, so it takes a fifth of slip before she pulls. side: how much of the grip is left sideways. plough: how much the soft layer beside the tyre holds against sliding, and brakes a wheel that is turned. spun: how much grip goes when the wheels race.
 * hug, bite: how much more a tyre with little air in it holds on the firm ground, and in the soft. flex: what kneading it costs in sand; on all the others that is knead() in flat.js.
 * dig: how fast a spinning wheel digs. stick, shed: how fast the tread fills, and clears itself, for every metre it rolls. arch: how hard clay in the arches brakes. dirt: how much of it stays on the paint. */
class Earth {
  constructor(id, o) { this.id = id; this.bear = 40000; this.plane = 0; this.spread = 0.5; this.mud = 0.5; this.firm = 0.7; this.bald = 0.15; this.roll = 1; this.give = 1; this.side = 1; this.plough = 1; this.spun = 0.16; this.dig = 1; this.stick = 0; this.shed = 0.1; this.arch = 0; this.dirt = 0; this.fling = 0; this.skim = 0; this.even = 0; this.bite = 0; this.hug = 0.10; this.flex = 0; Object.assign(this, o); }
  /** v: m/s over the ground, low: 0..1, how far the tyres are let down */
  carry(v, low, tread = 1) { return this.bear * (1 + this.plane * smooth(2, 8, Math.abs(v)) + this.skim * v * v) * (1 + this.spread * low) / (this.even ? tread : 1); }
  /** What holds a wheel back, N: z deep in the soft layer, with N on it. Clay that has packed the arch rubs on the tyre like a brake. free: the co-driver rocks her. */
  drag(W, z, N, v, free, low) { return 6000 * z * (1 + 3 * z) * this.roll * free + (0.02 + (this.flex ? this.flex * low : knead(low, W, v)) + this.arch * (W.cake || 0)) * N + this.fling * z * v * v; }
  /** The tread fills within a few metres (returned: how full it is), the arch in 30 to 40 (W.cake). Fast wheels throw it off, water washes it out, hard ground wears it away. */
  fill(W, z, v, dt) {
    const u = Math.abs(W.om) * 0.405, m = u * dt, c = W.cake || 0, wash = 0.5 * W.wade * Math.min(1, u * 0.5);
    W.cake = clamp(c + m * (this.stick * smooth(0.02, 0.07, z) * (1 - c) / 30 - (this.stick > 0.2 ? 0 : 1 / 70) * c) - dt * (0.10 * smooth(8, 16, u) + wash) * c, 0, 1);
    return clamp(W.clog + m * (this.stick * smooth(0.004, 0.03, z) * (1 - W.clog) / 5 - this.shed * W.clog) - dt * (0.05 * Math.max(0, Math.abs(W.om) - (this.stick > 0.2 ? 26 : 16)) + wash) * W.clog, 0, 1);
  }
}
export const plain = new Earth('plain', { roll: 1.6, hug: 0.12, bite: 0.20 }), road = new Earth('road'), black = new Earth('black', { spread: 0.75, bite: 0.30, hug: 0.20 }), sand = new Earth('sand', { hug: 0, spread: 4.2, skim: 0.004, fling: 120, even: 1, bite: 0.18, flex: 0.012, bald: 0, plough: 1.5, shed: 0.2 }), rock = new Earth('rock', { shed: 0.15, spun: 0.22, hug: 0.30 });
/** Sand that the waves of the lake keep wet, or that many wheels have pressed: it carries like a road and leaves hardly a rut. Neither rain nor sun changes it. */
export const strand = new Earth('strand', { bear: 95000, spread: 0.8, mud: 0.56, firm: 0.64, roll: 1.25, bald: 0, spun: 0.16, side: 0.92, dig: 1.5, give: 0.6, plough: 1.2, shed: 0.2, dirt: 0.02 });
/** What is left of a beach when the river has stood on it for a night (gulf.js, floods()): sand and silt full of water. It lets a wheel in up to the axle and holds it on every side. Whoever steps on it digs himself deeper: 45 seconds of [W], [S] or the wheel hard over move her by less than a metre. Everything that helps in truth helps: soft tyres, somebody who rocks her, ladders (two metres at a time), and above all a pull from up there, 10 to 14 kN of it as long as her own wheels claw along. Looked for among six kinds with tools/test_beach.mjs; ASSUMED. */
export const silt = new Earth('silt', { bear: 10500, spread: 0.2, mud: 0.27, firm: 0.40, roll: 2.1, give: 0.5, side: 0.7, plough: 1.6, spun: 0.35, dig: 3.0, bald: 0, shed: 0.2, bite: 0.25, hug: 0.05, stick: 0.12, dirt: 0.5 });
/** The high Andes of 1994 (andes.js): gravel of the road, loose stones that slide away under a wheel, snow that wind and sun have packed, ice, and the hard earth between the tufts. Grip after Wong (0.60 and 0.55 on gravel, 0.20 on packed snow, 0.10 on ice); the snow here is kinder than that, and scree is ASSUMED.
 * Snow is for having fun in. The owner: "these trucks should be having fun in it, not getting spun by it". It used to be heavy as mud: she never reached 30 km/h in ten centimetres of it. These numbers were looked for on a flat field, with the keys, among 36 kinds: she gets to 30 in five to seven seconds, swings out by up to 30 degrees when somebody throws her about, and is straight again as soon as he lets go; spinning wheels cost drive, not steering. */
export const gravel = new Earth('gravel', { firm: 0.63, mud: 0.54, bear: 60000, spun: 0.18, hug: 0.10, bite: 0.10, dirt: 0.05 }), scree = new Earth('scree', { firm: 0.56, mud: 0.45, bear: 30000, spread: 0.9, roll: 2.6, give: 0.40, spun: 0.28, dig: 2.6, plough: 1.35, bald: 0, shed: 0.3, hug: 0.14, bite: 0.24 }), snow = new Earth('snow', { firm: 0.44, mud: 0.39, bear: 34000, spread: 1.6, roll: 0.42, give: 0.35, spun: 0.10, dig: 1.0, side: 0.85, plough: 0.9, bald: 0.05, shed: 0.15, hug: 0.12, bite: 0.30 }), ice = new Earth('ice', { firm: 0.13, mud: 0.12, spun: 0.25, side: 0.9, hug: 0.15, shed: 0.2 }), heights = new Earth('heights', { firm: 0.68, mud: 0.56, bear: 52000, roll: 1.4, hug: 0.12, bite: 0.15, dirt: 0.04 });
/** A drift, a foot of it and more: it stops whoever drives into it fast, softly, and lets him drive out again slowly (the hollows outside of the icy bends, descent.js). */
export const drift = new Earth('drift', { ...snow, id: 'snow', roll: 0.6, fling: 210, bear: 24000, plough: 1.1, spread: 1.8, dig: 0.6 });
/** A hand of new snow on the gravel of the road up (storm94.js): softer to slide on than the gravel under it, but the lugs reach that. Thrown about at 36 km/h she swings out by 4 to 20 degrees and comes back, where on bare gravel she trips and rolls; uphill she keeps her pace. Looked for among six kinds with drivers who overdo it and with late ones, all three trucks: on none of these does she leave the road by herself. */
export const fallen = new Earth('fallen', { firm: 0.50, mud: 0.45, bear: 34000, spread: 1.2, roll: 0.42, give: 0.45, spun: 0.08, side: 0.90, plough: 0.9, bald: 0.04, shed: 0.15, hug: 0.12, bite: 0.24 });
/** The salt lake at the end of the way down: hard and dry it holds like a good road, and lets go gently; where it is wet, a crust over brine that carries less, slows her down and wants soft tyres (ASSUMED). */
export const salt = new Earth('salt', { firm: 0.64, mud: 0.56, bear: 95000, spun: 0.16, side: 0.96, hug: 0.08, shed: 0.3, dirt: 0.03 }), brine = new Earth('brine', { firm: 0.50, mud: 0.42, bear: 27000, spread: 1.7, roll: 1.35, give: 0.6, spun: 0.20, dig: 1.6, plough: 1.1, bald: 0.05, shed: 0.15, hug: 0.10, bite: 0.30, dirt: 0.25 });
/** What it is that the tyre stands on: the record of Savannah.ground(). */
export const under = (o) => (o.on || o.deck ? null : o.rock > 0.5 ? rock : o.sand > 0.5 ? sand : o.black > 0.5 ? black : o.road > 0.4 ? road : plain);
/** How deep the glue is after t seconds of rain. The first 40 only fill the cracks and make it greasy, then it grows by 5 cm for every 100 s, to 36 cm at most (ASSUMED: a real one needs days for that, and many wheels). */
const SKIN = 60;      // s of rain that sand, rock, road and bare earth can hold: a minute of sun, and they are dry again
export const glue = (t) => Math.min(0.36, Math.max(0, t - 40) * 0.0005);
/** Sets the numbers for so much water in the ground: t, seconds of full rain that have not dried yet out of the black soil, top: out of all the others, which let it through or off. */
export function law(t, top = Math.min(t, SKIN)) {
  const film = smooth(5, 60, t), skin = smooth(5, 60, top), wet = smooth(5, 45, top), g = glue(t);
  Object.assign(plain, { firm: lerp(0.70, 0.45, skin), mud: lerp(0.60, 0.40, skin), bear: lerp(60000, 34000, skin), stick: 0.15 * skin, dirt: 0.6 * skin });
  Object.assign(road, { firm: lerp(0.62, 0.50, wet), mud: lerp(0.54, 0.45, wet), bear: lerp(60000, 40000, wet), give: lerp(0.7, 1, wet), stick: 0.05 * wet, dirt: 0.7 * wet, hug: lerp(0.08, -0.06, wet) });      // hug: wet, there is thin slush on it and firm ground below: a hard narrow tyre cuts through, a soft one swims
  Object.assign(black, { firm: lerp(0.72, 0.30, film), mud: lerp(0.60, 0.36, film), bear: lerp(60000, 24000, smooth(0, 0.10, g)), roll: lerp(1, 1.35, film), bald: lerp(0.10, 0.32, film), stick: smooth(30, 100, t) * (1 - 0.4 * smooth(500, 800, t)), shed: lerp(0.08, 0.01, film), arch: 0.13 * film, give: lerp(1, 0.6, film), side: lerp(1, 0.25, smooth(40, 150, t)), plough: lerp(1, 0.3, film), dig: lerp(1, 1.6, film), dirt: film });
  Object.assign(sand, { bear: lerp(32000, 35500, wet), roll: 2.0, mud: lerp(0.42, 0.47, wet), firm: lerp(0.68, 0.62, wet), spun: lerp(0.40, 0.30, wet), dig: lerp(6, 4, wet), give: lerp(0.25, 0.4, wet), dirt: 0.12 * wet });      // a shower only wets its skin: what is under that stays loose
  Object.assign(rock, { firm: lerp(0.95, 0.66, wet), mud: 0.6 });
}
law(0);
/** Every picture: the rain sinks in, the sun takes it out again. rain, sun: 0..1. W.rained: seconds of full rain in the black soil, W.top: in all the others, W.soaked: the same for the picture, 0..1. The black soil gets softer square by square, a sixtieth of it at a time, or all at once (now).
 * W.haste, for the first trial (squall.js): { rain: so many times as fast it gets wet until `most` seconds are in it, then: and after that, sun: so many times as fast it dries }. W.holds: so much of it, from the nights before, the black soil does not give back; all the others have dried. */
export function soak(W, rain, sun, dt, now = false) {
  const Q = W.haste, slow = dt; if (Q) dt *= rain > 0.2 ? lerp(Q.then, Q.rain, smooth(Q.most, Q.most - 30, W.rained || 0)) : Q.sun;
  const C = (W.glue ||= (() => { const B = W.black, at = []; for (let k = 0; k < B.length; k++) if (B[k] > 40) at.push(k); return { at: Int32Array.from(at), was: new Float32Array(at.length), next: 0 }; })());
  const T = W.rained = clamp((W.rained || 0) + dt * (rain > 0.2 ? rain : -lerp(0.15, 0.6, sun)), Math.min(W.holds || 0, W.rained || 0), 800); W.soaked = smooth(5, 90, T); const top = W.top = now ? (T > (W.holds || 0) ? Math.min(T, SKIN) : 0) : clamp((W.top || 0) + dt * (rain > 0.2 ? rain : -lerp(0.35, 1, sun)), 0, SKIN); W.lush = clamp((W.lush || 0) + slow * (rain > 0.2 ? rain / 260 : -lerp(0.2, 1, sun) / 1100), 0, 1); law(T, top);      // lush: new grass comes up. In truth that takes a week, here as long as the glue does
  const { at, was } = C, g = glue(T), n = now ? at.length : Math.ceil(at.length / 60); let q = C.next;
  if (!g && !C.wet) { if (n) C.next = (q + n) % at.length; return; } C.wet = g > 0 || !now;      // wet: some square of it may still hold water. Where none does there is nothing to go through
  for (let i = 0; i < n; i++) { const k = at[q], to = g * W.black[k] / 255, old = was[q]; if (to > old) W.soft[k] += to - old; else if (old > 0) W.soft[k] = Math.max(0.004, W.soft[k] * to / old); was[q] = to; if (++q >= at.length) q = 0; }
  C.next = q;
}
/** An hour of heavy rain has levelled every rut in the black soil, and it is as wet as W.rained says. */
export function renew(W) {
  if (!W.glue) soak(W, 1, 0, 0, true); const { at, was } = W.glue, rows = new Set(); for (const k of at) { W.h[k] = W.h0[k]; W.soft[k] = W.soft0[k]; W.tread[k] = 0; rows.add(Math.floor(k / ND)); } was.fill(0); for (const r of rows) W.mark(r, r); soak(W, 1, 0, 0, true);
}
/** The ruts in the black soil close again, for it swells and crumbles as it dries: near metre s0 to s1 of the grid, so many metres a second. A few rows at a time, each of them five times a second, so nothing is seen to jump. Returns false when there is nothing left to do. */
export function mend(W, s0, s1, rate, dt) {
  if (!W.glue) return false; const M = W.mends ||= { rows: [], next: 0, look: 0 }; if (!M.rows.length) { if ((M.look -= dt) > 0) return false; M.look = 1.5; const a = Math.round(s0 / DS), b = Math.round(s1 / DS); for (const i of W.trod || []) if (i >= a && i <= b) M.rows.push(i); M.rows.sort((p, q) => p - q); M.next = 0; if (!M.rows.length) return false; }
  const g = glue(W.rained || 0), n = Math.min(M.rows.length, Math.ceil(M.rows.length / 12)), step = rate * dt * M.rows.length / n; for (let c = 0; c < n; c++) {
    if (M.next >= M.rows.length) { M.rows = M.rows.filter((i) => i >= 0); M.next = 0; if (!M.rows.length) return false; } const q = M.next++, i = M.rows[q]; if (i < 0) continue; let left = 0; for (let k = i * ND, e = k + ND; k < e; k++) { if (W.black[k] < 41) continue; const h = W.h0[k] - W.h[k], z = W.soft0[k] + g * W.black[k] / 255 - W.soft[k]; if (Math.abs(h) < 1e-4 && Math.abs(z) < 0.012 && !W.tread[k]) continue; W.h[k] += clamp(h, -step, step); W.soft[k] = Math.max(0.004, W.soft[k] + clamp(z, -step, step)); W.tread[k] = Math.max(0, W.tread[k] - step * 9); left = Math.max(left, Math.abs(h) - step); }
    W.rows.add(i); if (left <= 0) M.rows[q] = -1; } return true;
}
/** After a restart: dry, and as it was built (main.js has just put W.soft back). */
export function dry(W) { W.rained = W.top = W.soaked = W.lush = 0; W.haste = W.mends = null; W.holds = 0; if (W.glue) { W.glue.was.fill(0); W.glue.wet = false; } law(0); }
/** Dry sand never stands steeper than 33 degrees: what the wheels throw up runs back into their ruts. Not under the tyre itself. For the end of Savannah.deform(). */
export function slump(W, s, d) {
  const ci = Math.round(s / DS), cj = Math.round(d / DD + MID); if (ci < 9 || ci > W.ns - 10 || cj < 11 || cj > ND - 12 || W.sand[ci * ND + cj] < 128) return;
  const { h, soft } = W, t = lerp(0.65, 1.1, smooth(5, 45, W.top || 0));
  for (let r = 0; r < 2; r++) for (let i = ci - 4; i <= ci + 4; i++) for (let j = cj - 7; j <= cj + 7; j++) {
    const k = i * ND + j, own = Math.abs(i - ci) < 2 && Math.abs(j - cj) < 2; if (W.sand[k] < 128) continue; for (const [n, m] of [[k + 1, t * DD], [k + ND, t * DS]]) { if (W.sand[n] < 128) continue; const e = h[k] - h[n], a = Math.abs(e) - m; if (a <= 0) continue; const f = Math.sign(e) * Math.min(a * 0.25, 0.02); if (own && f < 0) continue; h[k] -= f; h[n] += f; soft[k] = Math.max(0.02, soft[k] - f); soft[n] = Math.max(0.02, soft[n] + f); }
  }
}
/** What a spinning wheel throws out of its hole comes down behind it: a heap at s, d, so and so much higher in its middle. Never more than a third of a metre above the bed as it was. */
export function heap(W, s, d, up) {
  const ci = Math.round(s / DS), cj = Math.round(d / DD + MID), R = 0.52; if (ci < 9 || ci > W.ns - 10 || cj < 11 || cj > ND - 12 || W.sand[ci * ND + cj] < 128) return;
  for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 4; j <= cj + 4; j++) { const e = Math.hypot((i - ci) * DS, (j - cj) * DD) / R, k = i * ND + j; if (e >= 1 || W.sand[k] < 128) continue; const f = up * (1 - e * e) ** 2 * clamp(1 - (W.h[k] - W.h0[k]) / 0.33, 0, 1); W.h[k] += f; W.soft[k] += f; W.tread[k] *= 0.9; }
  W.dirty.add(Math.floor((ci - 3) / CHUNK)); W.dirty.add(Math.floor((ci + 3) / CHUNK));
}
/** Somebody shovels her free: the sand from in front of an axle and from under its housing, on which she rests once her wheels have dug themselves in. a, b: the hubs of its two wheels, the left one first, [x, y, z], fx, fz: the way out, a gentle slope from the bottom of either hole to where the sand lies as it was. Only in sand. Returns whether there was anything to do. */
export function clear(W, a, b, fx, fz) {
  const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, d0 = -z, half = Math.hypot(a[0] - b[0], a[2] - b[2]) / 2, wide = half + 0.2, end = (fx * (a[2] - b[2]) - fz * (a[0] - b[0]) < 0 ? 1 : -1), foot = (p) => { let y = 1e9; for (const u of [-0.2, 0, 0.2]) y = Math.min(y, W.gridH(p[0] + fx * u, -p[2] - fz * u)); return y; }, La = foot(a), Lb = foot(b);
  const far = (p) => { const k = Math.min(3.2, 1.6 + 5 * Math.max(0, W.bil(W.h0, p[0], -p[2]) - foot(p))); return [k, Math.max(foot(p), W.gridH(p[0] + fx * k, -p[2] - fz * k))]; }, [long, Ea] = far(a), [longB, Eb] = far(b), most = Math.max(long, longB), ci = Math.round(x / DS), cj = Math.round(d0 / DD + MID), n = Math.ceil(most / DD) + 5; if (ci < n || ci > W.ns - 1 - n || cj < n || cj > ND - 1 - n) return false; let hole = 0; W.mark(ci - n, ci + n);      // the deeper she sits, the longer the slope
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const s = i * DS - x, d = (j - MID) * DD - d0, u = s * fx - d * fz, v = (s * fz + d * fx) * end, k = i * ND + j; if (u < -0.45 || u > most || Math.abs(v) > wide + 0.4 || (W.sand[k] < 128 && !(W.white?.[k] > 128))) continue; const e = clamp(v / half / 2 + 0.5, 0, 1), cut = W.h[k] - lerp(lerp(Lb, La, e), lerp(Eb, Ea, e), clamp((u - 0.15) / (lerp(longB, long, e) - 0.15), 0, 1)) - 1.1 * Math.max(0, Math.abs(v) - wide); if (cut <= 0) continue; hole = Math.max(hole, cut); W.h[k] -= cut; W.soft[k] = Math.max(0.03, W.soft[k] - 0.8 * cut); W.tread[k] = 0; } return hole > 0.05;
}
/** A boulder for the tyres: a thick bar with round ends, like a log (touch() in vehicle.js), so they climb it as round as it is. Bumpers, belly and boots feel the grid, which is heaped up to 2 cm below its skin. up: how far it stands out. r at most 0.59, logs are looked for within a metre. */
export function stone(W, s, d, r, up, half = 0.2, turn = 0) {
  const y = W.gridH(s, d) + up - r, c = Math.cos(turn), n = Math.sin(turn), at = (e) => { const p = W.at(s + c * e, d + n * e); return [p.x, y, p.z]; }; W.addLog(at(-half), at(half), r);
  const a = Math.ceil((half + r) / DS), b = Math.ceil((half + r) / DD), i0 = Math.round(s / DS), j0 = Math.round(d / DD + MID); for (let i = Math.max(0, i0 - a); i <= Math.min(W.ns - 1, i0 + a); i++) for (let j = Math.max(0, j0 - b); j <= Math.min(ND - 1, j0 + b); j++) { const x = i * DS - s, z = (j - MID) * DD - d, u = x * c + z * n, e = Math.hypot(u - clamp(u, -half, half), z * c - x * n); if (e >= r) continue; const k = i * ND + j, top = y + Math.sqrt(r * r - e * e) - 0.02; if (top > W.h[k]) { W.h[k] = top; W.soft[k] = 0; W.rock[k] = 255; W.sand[k] = W.black[k] = W.road[k] = 0; } }
}
/** The edge of a slab, from [s, d] to [s, d], y0 and y1 high: a round bar let into it. The grid makes a slope of 20 cm out of every step; with this the tyre hooks over an edge. */
export function lip(W, [s0, d0], [s1, d1], y0, y1, r = 0.10) { const p = W.at(s0, d0), q = W.at(s1, d1); W.addLog([p.x, y0 - r, p.z], [q.x, y1 - r, q.z], r); }
