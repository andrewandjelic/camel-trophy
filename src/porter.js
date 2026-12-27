/* What your co-driver carries for her in 1986, work that crew.js has no words for: two sand ladders from crack to crack over the split rock (banks.js), and the spare wheel home from the beach (spare.js).
 * Every job of crew.js is worked through as a whole before it is shown, for a truck that stands still. The ladders are different: she rolls on, and he keeps up with her. So tend() is not started with start() but goes into crew.jobs, where it lives from one sixtieth of a second to the next, as his way home does.
 *   tour.job(text, crew.start('bridge', { beds }), done)      // off the rack, or out of his hands if he has them there: across the crack before her front wheels
 *   crew.jobs = [crew.tend({ over, next, state })]             // out of her way; once she is over he picks them up and goes along beside her. state: { is: 'lie', 'pick', 'carry' } tells the trial what he is about */
import { Crew } from './crew.js'; import { clamp } from './world.js';
const P = Crew.prototype, { hypot, max, abs, sin, cos, PI } = Math, SIDE = -1.95, AHEAD = 1.25, RUN = 4.6;      // SIDE, AHEAD: where he goes beside her, m to her left and ahead of her middle: by her right front wheel, where one sees him from behind her. RUN: as fast as he runs with two ladders of 14 kg, m/s
/** beds: [{ x, z, fx, fz, half, side, ... }] as world.lay() makes them. He stands on this side of the crack, and not in it. */
P.bridge = function* ({ beds }) {
  yield* this.leave(); const put = beds.map(({ side, half, ...q }) => ({ q, c: 1, at: this.beside0(q, side, 0.60, -Math.min(0.55, half + 0.12)) }));
  if (this.load.length) { this.one = false; const d = (p) => hypot(p.at.x - this.m.x, p.at.z - this.m.z); for (const p of put.sort((a, b) => d(a) - d(b)).slice(0, this.load.length)) { yield* this.bring(p.at, 3.6); yield* this.lay(p.q); } return; }
  let left = put.length; const take = this.racks((i) => this.model.ladders[i].visible).sort((a, b) => b.c - a.c || a.s - b.s).map((r) => { const c = Math.min(left, r.c); left -= c; return { ...r, c, l: r.l.slice(0, c), at: [r.at] }; }).filter((r) => r.c); for (const a of this.round(take, put, this.spot(...this.step), false)) { yield* this.bring(a.G); if (a.t) yield* this.unrack(a.t.l.splice(0, a.a)); else yield* this.lay(a.p.q); }      // two of them, from one side if it has two
};
/** over(): her rear wheels are across. next(): there is another crack ahead. */
P.tend = function* ({ over, next, state }) {
  const T = this.truck, W = this.world, S = this.S, L = [...W.items], wave = () => { const a = 0.5 * sin(this.t * 7); return { p: this.me(-0.30 - 0.10 * sin(a), 1.42 + 0.05 * cos(a), 0.34), b: this.dir(0.5 * sin(a), 0.8, 0.5 * cos(a)), f: 0.2, w: 0, e: 0.2, k: 0 }; }; state.is = 'lie';
  { const q = L.reduce((a, b) => (T.toBody([b.x - T.p[0], 0, b.z - T.p[2]])[0] < T.toBody([a.x - T.p[0], 0, a.z - T.p[2]])[0] ? b : a), L[0]); if (q) { const G = { x: q.x - q.fz * 1.7 - q.fx * 1.25, z: q.z + q.fx * 1.7 - q.fz * 1.25, wide: 0.13, split: 0.08 }; G.yaw = Math.atan2(T.p[0] - G.x, T.p[2] - G.z); this.go(G, { v: 2.8 }); yield* this.till(0.1); } }      // to her right, and a step back from the edge
  this.aim = () => add3(T.p, 0.6); this.hold(1, wave, 0.5); while (!over()) yield; this.rest(1, 0.4); this.aim = null; state.is = 'pick';
  for (const q of [...W.items].sort((a, b) => hypot(a.x - this.m.x, a.z - this.m.z) - hypot(b.x - this.m.x, b.z - this.m.z)).slice(0, 2)) { const e = (this.m.x - q.x) * q.fz - (this.m.z - q.z) * q.fx > 0 ? 1 : -1; yield* this.bring(this.beside0(q, this.load.length ? -e : e, 0.74, -0.62), 3.8); if (!W.items.includes(q)) continue; yield* this.pick(q); }
  if (!this.load.length) { state.is = ''; yield* this.home(); return; } state.is = 'carry'; const h = 1; this.sling(h); let t = 0, was = null;
  for (;;) {
    const v = hypot(T.v[0], T.v[2]), more = next(), G = more ? this.spot(SIDE, AHEAD, 0) : null; if (T.up < 0.6) { yield; continue; }
    if (!more && v < 0.4) { const n = this.load.length, r = this.racks((i) => !this.model.ladders[i].visible, true).sort((a, b) => b.c - a.c)[0]; this.one = false; if (r) { yield* this.bring(r.at, 3.6); if (hypot(T.v[0], T.v[2]) > 0.4) { this.sling(h); continue; } yield* this.rack(r.l.slice(0, n)); if (this.load.length) continue; } state.is = ''; yield* this.home(); return; }      // it was the last one: up on the rack with them
    const g = G || this.spot(SIDE, AHEAD - 1.2, 0), far = hypot(g.x - this.m.x, g.z - this.m.z), soon = clamp(far / max(0.8, RUN - v), 0.45, 5); g.x += T.v[0] * soon; g.z += T.v[2] * soon; const d = hypot(g.x - this.m.x, g.z - this.m.z), moved = was ? hypot(g.x - was.x, g.z - was.z) : 9; if (this.t > t && moved > max(0.25, 0.12 * d) && d > 0.35) { t = this.t + clamp(0.11 * far, 0.3, 1.3); was = g; this.go(g, { v: clamp(1.1 * far + v, 1.5, RUN) }); } yield;      // soon: when he will have caught up with her; so he runs to where she will be, and not after her tail
  }
};
const add3 = (p, y) => [p[0], p[1] + y, p[2]]; void PI; void abs;
