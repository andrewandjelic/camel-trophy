/* What lies in wait in the Mitchell, 1986, for two rubber boats with a truck on them. One danger after the other, each of them to be seen and called before it bites, and with room to go round:
 *   the drowned trees (SNAGS in wood86.js), which stand there for all to see, down the river;
 *   a tree just under the water (SUNK), over which the river humps itself up, with one bare branch that nods in the current: the first lies right where most people come through, alone, the second beside the landing;
 *   a trunk that comes down the river (Trunk) and crosses their way in the middle of it;
 *   and the bank of sand on the far side, upstream (bed() in gulf.js), on which one only runs aground.
 * Whoever strikes wood faster than it allows (sharp, m/s) has a hole in the rubber (pierce() in ferry.js). Slower than that it squeaks.
 * Pure arithmetic, no three.js: tools/test_ferry.mjs runs into all of it in Node. How it looks is in ferrying.js, what your co-driver says to it in crossing.js. Where they lie and how sharp they are: ASSUMED. */
import { clamp } from './world.js'; import { RIVER, wet } from './gulf.js'; import { SNAGS } from './wood86.js';
const { sin, cos, hypot, max, min } = Math;
/** The trees under the water: { e: m from the near bank, d: m to the left of our way, s, turn: which way they lie, along the river at nought }. */
export const SUNK = [[25.5, -2.6, 0.35], [53, -11.4, -0.5]].map(([e, d, turn], i) => ({ i, e, d, s: RIVER.at(d) - RIVER.half + e, turn, sharp: 0.85, sunk: true }));
const LONG = 6.4, HEAVY = 750, PAST = 1.0, UP = 14, THERE = [45.5, 37.5], PASS = 57, FLAT = 2.05;      // LONG, HEAVY: of the trunk, m, kg. PAST: how much faster than they drift themselves it comes past them, m/s, more than a real one would; but in the water's own eyes a trunk stands still, and nobody could ever let it go by (rule 1 of docs/DESIGN.md). UP: so far up the river it keeps until it is called. THERE: how far from the near bank it crosses their way, going and coming back, and PASS: where it goes on from there, or it went right through two of the drowned trees. FLAT: how fast the raft is flat out, m/s
const row = (of, r, L) => L.map((a) => ({ of, a, r, s: 0, d: 0, vx: 0, vz: 0, sharp: of.sharp }));
/** The trunk. It is somewhere up the river when the raft casts off, and keeps abreast of them, some way up, until your co-driver has called it (due). From then on it has a timetable: whoever goes on flat out is just past before it comes, whoever takes the gas away lets it by in front of him and is carried down a little meanwhile, and whoever cannot make up his mind meets it. */
export class Trunk {
  constructor() { this.sharp = 1.05; this.long = LONG; this.ends = row(this, 0.24, [-2.9, -1.5, 0, 1.5, 2.9]); this.away(); }
  away() { Object.assign(this, { on: false, s: 1e5, d: 0, yaw: 0, vs: 0, vd: 0, w: 0, t: 0, gone: false, rel: 0 }); this.lie(); }
  /** They have cast off, from the near bank (0) or the far one. */
  come(F, from) { const e = THERE[from]; this.on = true; this.gone = false; this.d = -F.z + UP + 8; this.s = RIVER.at(this.d) - RIVER.half + e; this.yaw = from ? -0.85 : 0.95; this.vs = 0; this.vd = -0.5; this.w = 0; this.e = e; this.t = this.rel = 0; this.lie(); }
  /** It has been called. */
  due(F) { const way = max(4, Math.abs(this.s - F.x) + 2.6 + 2.9 + 1); this.rel = clamp((this.d + F.z - 2.8) / (way / FLAT), 0.5, 1.4); }
  /** Whether they still have it before them, and how far it is from the raft, m. */
  far(F) { return this.on ? hypot(F.x - this.s, F.z + this.d) : 1e9; }
  shove(t, N, F, gx, gz, dt = 1 / 240) { const [s, c] = F.F, X = gx * c + gz * s, Z = gz * c - gx * s, k = max(0, N) / HEAVY * dt; this.vs += X * k; this.vd -= Z * k; this.w += k * 0.9 * t.a / LONG * (X * cos(this.yaw) + Z * sin(this.yaw)); }
  step(dt, F, W) {
    if (!this.on) return; this.t += dt; const run = W.water?.drift?.(this.s, -this.d) || [0, 0, 0], ahead = this.d + F.z, e = this.s - RIVER.at(clamp(this.d, -400, 400)) + RIVER.half; let v = max(0.86 * max(0.32, run[2]), F.vz + PAST);
    if (!this.rel) v = clamp(F.vz + 0.2 * (ahead - UP), 0.2, 1.3); else { if (F.throttle < 0.1 && ahead > -3) this.rel = min(1.7, this.rel + 0.25 * dt); if (ahead > 3) v = clamp(F.vz + this.rel, 0.3, 2.5); else if (ahead > -3) v = max(v, min(2.5, F.vz + this.rel)); }      // whoever really waits has not to wait long: it comes on faster then
    const k = 1 - Math.exp(-dt * 0.9), to = this.e > 40 && this.d < -13 ? PASS : this.e; this.vd += (-v - this.vd) * k; this.vs += (run[0] + 0.05 * (to - e) - this.vs) * k; this.w += (0.02 * sin(this.t * 0.4) - this.w) * k; this.d += this.vd * dt; this.s += this.vs * dt; this.yaw += this.w * dt; if (wet(this.s, this.d) < 5) this.s += (this.s < RIVER.at(this.d) ? 1 : -1) * 0.4 * dt; if (ahead < -4) this.gone = true; if (this.d < -320) this.away(); this.lie();      // so far down the river nobody sees it go. At 75 m whoever looked after it from the far bank saw it vanish
  }
  lie() { const c = cos(this.yaw), s = sin(this.yaw); for (const q of this.ends) { q.s = this.s + s * q.a; q.d = this.d + c * q.a; q.vx = this.vs + this.w * c * q.a; q.vz = -this.vd + this.w * s * q.a; } }
}
/** All of it, for world.perils: what the raft can run into (list), and what moves. A drowned tree forks under the water, and where it comes out of it its limbs stand a metre apart: so thick it is for the rubber (0.50). With one stem of 24 cm they went through the men. */
export class Perils {
  constructor(world) { this.w = world; this.trunk = new Trunk(); this.fixed = [...SNAGS.map((q) => ({ ...q, r: 0.50 })), ...SUNK.flatMap((q) => row(q, 0.32, [-1.1, 0, 1.1]).map((c) => ({ ...c, s: q.s + sin(q.turn) * c.a, d: q.d + cos(q.turn) * c.a })))]; this.list = [...this.fixed, ...this.trunk.ends]; }
  step(dt, F) { this.trunk.step(dt, F, this.w); }
  /** The nearest of the hidden trees that they have before them: { q, far: m from the bow, side: 1 to their left }, or null. back: they go stern first, and it counts from there. */
  ahead(F, most = 20, back = false) { let b = null; for (const q of SUNK) { const [x, z] = F.local(q.s, -q.d).map((v) => (back ? -v : v)), far = z - 2.9; if (far < 0.5 || far > most || Math.abs(x) > 5 + 0.35 * far) continue; if (!b || far < b.far) b = { q, far, side: x > 0 ? 1 : -1 }; } return b; }
}
