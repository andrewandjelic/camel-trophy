/* A truck that has a part to play, without physics of its own: it stands on a line, as those of the convoy do (rails.js), and only how far along it is and how fast are worked out: its weight on the slope, its wheels, what her bumper does to it (meet() in vehicle.js leaves that in extra), and what a cable pulls at it. So it can be pushed, pulled, hang over an edge or lead the way, and never rolls, jams or falls off the road. Tried on the real road with all five vehicles (27 December 2026): pushed up to the pass in 15 of 15 runs, pulled out over the hairpin in 25 of 25. With free physics it rolled in one pull of three.
 *   const line = way([[s, d], ...], from)      a point every half metre; road(a, b, v): the road of the Andes from metre a to b, v metres to its left (a number, or v(u))
 *   const tug = new Tug(world, line, truck); tug.put(u, v); tug.step(h, { drive, hold, drag, spring, want }); tug.look(dt)
 *   At the coast: new Tug(world, line, truck, coast.height), and tug.flies = true: floorOf() reads the rows of the grid, and there are none.
 * u: the metre of its MIDDLE on that line; v: m/s, + ahead. step(): every step of the physics, after hers. drive: N of its own wheels; hold: 0..1, how hard it brakes; drag: rolling resistance (0.03 road, 0.30 scree); spring: a metre beyond which something holds it (a bush), or nothing; want: m/s: no forces at all, it just drives like that (whoever leads), quick: and gathers speed by so many m/s2. look(): once a picture, wheels and springs. */
import { clamp, smooth } from './world.js'; import { Way, floorOf, pose, lend, SPRINGS, ROW } from './rails.js'; import { place, reach, drop } from './andes.js'; import { steady } from './steady.js';
export const way = (L, from = 0) => new Way(L.map(([s, d]) => [s, -d]), from, 0.5);
export const road = (a, b, v = 0) => { const L = []; for (let u = a; u <= b + 1e-6; u += 0.5) { const p = place(u, v.call ? v(u) : v); L.push([p.s, p.d]); } return way(L, a); };
const A = {}, B = {};
export class Tug {
  constructor(world, line, truck, floor = floorOf(world)) { this.w = world; this.line = line; this.T = truck; this.S = truck.S; this.M = this.S.mass + 2 * this.S.axleMass; this.floor = floor; this.flies = this.air = false; this.D = new Float64Array(10); this.row = new Float32Array(ROW); this.sp = new Float64Array(SPRINGS); this.o = {}; this.P = { S: this.S, kind: this.S.kind }; this.roll = this.acc = this.had = 0; this.best = 1e9; this.put(line.from + 3); }
  /** On another line from now on, at the same place. */
  on(line, u = this.u) { this.line = line; this.put(u, this.v, true); }
  put(u, v = 0, soft = false) { this.r = u + this.S.zR; this.v = v; this.best = u; this.air = false; this.vy = 0; this.g = this.nose = null; this.D.fill(0); if (!soft) this.sp[12] = 1; this.T.extra = null; this.look(0); }
  get u() { return this.r - this.S.zR; }
  /** How much it rises there, metres for each metre, under its middle. */
  slope() { const { line, w } = this, m = this.u; line.at(m + 1.5, 0, A); line.at(m - 1.5, 0, B); return (w.height(A.x, A.z) - w.height(B.x, B.z)) / 3; }
  step(h, { drive = 0, hold = 0, drag = 0.03, spring = null, want = null, quick = 1.7 } = {}) {
    const { T, M, o } = this, X = T.extra; let f = 0; if (X) { const s = Math.sin(o.h), c = Math.cos(o.h); for (const e of X) f += e.f[0] * s + e.f[2] * c; T.extra = null; } this.pushed = f;      // pushed: N, what she and the cable do to it just now, + ahead
    if (want !== null) this.v += clamp(want - this.v, -5 * h, quick * h); else {
      const g = this.slope(), l = 1 / Math.hypot(1, g), N = M * 9.81 * l; f += drive - N * g; if (spring !== null && this.u > spring) f -= clamp(60000 * (this.u - spring) + 9000 * this.v, 0, 60000);
      const rub = N * (drag + 0.45 * hold), stay = Math.abs(this.v) * M / h; f = Math.abs(this.v) < 0.02 && Math.abs(f) < rub ? -this.v * M / h * 0.5 : f - Math.sign(this.v || f) * Math.min(rub, Math.abs(this.v) > 0.02 ? stay : Math.abs(f)); this.v += f / M * h;
    } this.r += this.v * h; this.best = Math.min(this.best, this.u); if (this.flies) this.fly(h); this.set();
  }
  /** Over an edge, for whoever has flies on: he leaves the ground where it falls away faster than he would, his nose comes down slowly, and he is back on it where it comes up to meet him. */
  fly(h) {
    const { D, line, w } = this, to = -Math.atan(this.slope()); line.at(this.u, 0, A); const g = w.height(A.x, A.z), vg = this.g === null ? 0 : clamp((g - this.g) / h, -40, 40); this.g = g; if (this.air) { this.vy -= 9.81 * h; this.y += this.vy * h; if (this.y <= g) this.air = false; } else if (this.v > 4 && vg < this.vy - 9.81 * h) { this.air = true; this.vy -= 9.81 * h; this.y = g; } if (!this.air) this.vy = vg;
    this.nose = this.nose === null ? to : this.nose + (to - this.nose) * Math.min(1, h / (this.air ? 0.45 : 0.08)); D[3] = this.air ? this.y - g : 0; D[4] = this.nose - to;
  }
  /** Hands it to the Truck object: where it is, for her bumper and for the cable. */
  set(dt = 0) { const { row, T, P, o } = this; this.line.at(this.r, 0, o); P.x = o.x; P.z = o.z; P.h = o.h; P.k = o.k; P.v = this.v; P.a = this.acc; pose(P, this.floor, this.sp, 0, row, 0, dt, this.flies ? this.D : null); row[16] = this.v; row[17] = T.engineOn ? T.rpm : 0; row[23] = T.mud; row[24] = T.dust; row[25] = T.fresh; const { rpm, engineOn, input } = T, gas = input.throttle, brake = input.brake; lend(T, row, 0, o.k); T.rpm = rpm; T.engineOn = engineOn; input.throttle = gas; input.brake = brake; T.still = false; }
  /** Once a picture: the springs (it dips its nose when it brakes and sits down on its tail when it pulls away: acc, m/s2), and how far its wheels have turned. spin: m/s that they turn faster than it moves. */
  look(dt, spin = 0) { if (dt > 0) { this.acc += (clamp((this.v - this.had) / dt, -5, 5) - this.acc) * Math.min(1, 9 * dt); this.had = this.v; } this.roll += (this.v + spin) * dt / this.S.R; for (let i = 12; i < 16; i++) this.row[i] = this.roll; this.set(dt); for (const W of this.T.wheel) { W.spin = spin; W.om = (this.v + spin) / this.S.R; } this.T.wheelSlip = Math.abs(spin); }
}

// ---------- hands nobody sees, every step of the physics, before the truck takes it ----------
/** Her nose stays on the tail of the one she shoves (A, a Truck), k: how firmly. Without it she slid off to the side and lay on her roof in several tries of fifteen; with it she got him up in fifteen of fifteen, also when nobody steered. ASSUMED, for the fun of it. */
const SOFT = 0.12;
export function behind(T, A, k = 1) {
  const m = A.toBody([T.p[0] - A.p[0], 0, T.p[2] - A.p[2]]); if (m[2] < -13 || m[2] > 0) return; const Y = [A.R[2], A.R[5], A.R[8]], c = (T.v[0] - A.v[0]) * Y[0] + (T.v[2] - A.v[2]) * Y[2], d = -m[2] + A.S.boxes[0][3] - T.S.boxes[0][4]; if (c > 0.5 && Math.abs(m[0]) < 1.7 && d < c * c / 18) { const F = -T.S.mass * Math.min(16, (c * c - 0.2) / (2 * Math.max(0.12, d + 0.05))); (T.extra ||= []).push({ f: Y.map((e) => e * F), r: [0, -0.3, 0] }); }      // a cushion of snow between the two bumpers: she never strikes him harder than at a slow walk, or the blow would strew her load over the road
  if (d < SOFT && d > -0.7 && Math.abs(m[0]) < 1.5) { const F = clamp(150000 * (SOFT - d) + 15000 * c, 0, 90000); (T.extra ||= []).push({ f: Y.map((e) => -e * F), r: [0, -0.3, 0] }); (A.extra ||= []).push({ f: Y.map((e) => e * F), r: [0, -0.3, 0] }); }      // and rubber on them, that carries the shove before the corners of the two bodies get into each other: those knock with 5 to 9 g, and at every third start she lost a can
  if (m[2] < -6.8) return; steady(T, 0.08); const n = T.point([0, 0, 2.2]), w = A.toBody([n[0] - A.p[0], 0, n[2] - A.p[2]]), X = [A.R[0], A.R[3], A.R[6]], big = Math.max(1, T.S.mass / 2600), F = k * big * clamp(-26000 * w[0] - 4000 * (T.v[0] * X[0] + T.v[2] * X[2]), -9000, 9000); (T.extra ||= []).push({ f: X.map((e) => e * F), r: [0, -0.3, 2.2] });
}
/** Where a place lies along the road, for whoever knows it to a few metres already: { u, v }, or null if it is more than twelve metres off the road. */
const AT = { u: 0, v: 0 }, beside = (s, d, u) => { let v = 0; for (let k = 0; k < 3; k++) { const p = place(u), c = Math.cos(p.yaw), n = Math.sin(p.yaw), x = s - p.s, y = d - p.d; u += x * c + y * n; v = y * c - x * n; } if (Math.abs(v) > 12) return null; AT.u = u; AT.v = v; return AT; };
/** On the valley side, where the white is so thick that nobody can see the edge: when her outer wheels are a hand's breadth from it and her nose still points out, she is turned back along the road. k: how thick it is, 0 to 1. u0: the metre she was at a moment ago, or the whole road is looked through 240 times a second. A bank of ploughed snow, 0.6 and 0.9 m high, held nobody; this held everybody who took the wheel in the wrong direction for up to 1.2 s, at 20 and at 28 km/h. */
export function brink(T, W, k = 1, u0 = null) {
  if (T.track || k <= 0) return; const q = u0 === null ? W.on(T.p[0], -T.p[2], 12) : beside(T.p[0], -T.p[2], u0); if (!q) return; const D = drop(q.u), e0 = reach(q.u)[0] - T.S.track / 2 - 0.15, out = q.v * D, p = place(q.u + 2 + 0.25 * Math.abs(T.speed)), a = Math.atan2(-T.R[8], T.R[2]) - p.yaw, e = Math.atan2(Math.sin(a), Math.cos(a)) * D; k *= smooth(e0 - 0.9, e0 + 0.1, out + 0.175 * Math.max(0, e) * Math.abs(T.speed)); if (k <= 0) return;
  const F = -k * 6 * clamp(3.2 * e + 0.5 * (out - e0 + 0.5) + 0.8 * T.om[1] * D, -0.4, 1.4) * D * T.S.I[1] / 2.6, X = [T.R[0], T.R[3], T.R[6]], f = -k * 3 * D * T.S.mass; (T.extra ||= []).push({ f: X.map((v) => v * F), r: [0, 0, 1.3] }, { f: X.map((v) => -v * F), r: [0, 0, -1.3] }, { f: [-Math.sin(p.yaw) * f, 0, -Math.cos(p.yaw) * f], r: [0, -0.3, 0] });
}

/** How fast he goes who leads the way through the white, m/s. u: his metre, gap: m from her middle to his, v: her speed. Slower before the bends and the hole; he looks into his mirror: from 19 m on he takes his foot off, at 35 he stands and waits; and he gets out of the way of whoever comes too near. Tried with five kinds of drivers and five vehicles: tools/test_ned94.mjs lamps. */
const SLOW = [[128, 12], [200, 12], [252, 9], [262, 7], [292, 13], [330, 14], [408, 14], [444, 11], [456, 9]];
export function leads(u, gap, v) { let k = u > 280 && u < 330 ? 21 : 25; for (const [m, w] of SLOW) if (m - u > -6 && m - u < 14) k = Math.min(k, w + Math.max(0, m - u)); k /= 3.6; if (gap > 19) k *= clamp(1 - (gap - 19) / 16, 0, 1); return gap < 10 ? Math.max(k, Math.min(9, v + 1.2)) : k; }
