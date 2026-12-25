/* The convoy of 1991: the trucks that stand at the start pull out after a while and drive a round over the savannah, along the road, through the dry river, and back over the black flat. Real trucks on real ground, with somebody at the wheel who does no more than follow the way: he slows down for bends, takes a run at the sand, keeps his distance, drives round whoever stands in the way, and has let the tyres down before he set off: on hard ones they would sit in the river twice a round.
 * When it has rained for a while they stop where they are. In May 1991 everybody did. */
import { clamp, lerp, smooth } from './world.js';
const GAP = 34, PACE = 9.5, SOFT = 0.85;      // m between them, m/s on a good road (34 km/h), how far down the tyres are, as in truck.let

/** The round as a closed line of points half a metre apart: the road from where the flat's way leaves it to where that comes back, and that way against its direction. */
function round(W) {
  const { road, flat } = W.lines, P = [], near = (T, s, d) => { let b = 0, e = 1e9; for (let i = 0; i <= T.n; i++) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e) { e = r; b = i; } } return b; }, add = (s, d) => { const q = P.at(-1); if (!q || Math.hypot(q.s - s, q.d - d) > 0.5) P.push({ s, d }); };
  for (let i = near(road, 107, 6); i < near(road, 327, 3); i++) add(road.S[i], road.D[i]); for (let i = near(flat, 322, -6); i > near(flat, 105, -3); i--) add(flat.S[i], flat.D[i]);
  // the two corners are rounded off, and every point learns how sharp the way bends there
  const n = P.length, at = (i) => P[((i % n) + n) % n]; for (let r = 0; r < 45; r++) { const Q = P.map((p, i) => ({ s: (at(i - 1).s + 2 * p.s + at(i + 1).s) / 4, d: (at(i - 1).d + 2 * p.d + at(i + 1).d) / 4 })); P.forEach((p, i) => { p.s = Q[i].s; p.d = Q[i].d; }); }
  P.forEach((p, i) => { const a = at(i - 8), b = at(i + 8), x = p.s - a.s, z = p.d - a.d, u = b.s - p.s, v = b.d - p.d; p.bend = Math.abs(Math.atan2(x * v - z * u, x * u + z * v)) / Math.max(1, Math.hypot(u, v)); const q = {}; W.ground(p.s, -p.d, 1e9, q); p.sand = q.sand > 0.4 ? 1 : 0; });
  P.forEach((p, i) => { p.run = 0; for (let j = 0; j < 90; j++) if (at(i + j).sand) { p.run = 1; break; } }); return P;      // run: sand within the next forty metres
}
export class Convoy {
  /** cars: [{ t: the truck, s, d: where it is parked }]. The one in front sets off first. player: the truck of whoever plays. */
  constructor(world, cars, player, ned) { this.w = world; this.cars = [...cars].sort((a, b) => b.s - a.s).map((c) => ({ c, t: c.t })); this.player = player; this.ned = ned; this.way = round(world); this.home(); }
  home() { this.clock = 0; this.on = false; this.told = false; for (const q of this.cars) Object.assign(q, { go: false, i: -1, v: 0, held: 0, stuck: 0, aside: 0, sat: 0, steer: 0 }); }
  /** Which of them are driving. */
  get moving() { return this.cars.filter((q) => q.go); }
  /** Their turn, before the trucks are simulated. active: somebody plays. Returns true once, when they set off. */
  think(dt, active, tied) {
    if (active) this.clock += dt; let off = false; const wait = (this.w.rained || 0) > 45, n = this.way.length;
    this.cars.forEach((q, k) => {
      const t = q.t, i = t.input; if (!q.go) { if (this.clock > 10 && !wait) t.let = Math.min(SOFT, (t.let || 0) + dt / 9); if (this.clock > 22 + 5 * k && !wait && active && this.clear(t)) { q.go = true; t.still = false; t.awake = 0; t.moved = true; Object.assign(t, { gear: 0, wantGear: 0, shiftT: 0, low: false, lock: false, engineOn: true, stalled: false }); q.i = this.nearest(t); if (!k) off = true; } return; }
      const v = t.speed, look = 4.5 + 0.75 * Math.max(0, v); let e = 1e9, best = q.i; for (let j = q.i - 4; j < q.i + 26; j++) { const p = this.at(j), r = Math.hypot(p.s - t.p[0], -p.d - t.p[2]); if (r < e) { e = r; best = j; } } q.i = ((best % n) + n) % n;
      // how fast: by the bends ahead, the sand, whoever is in front
      let want = PACE; for (let j = 0; j < 44; j += 4) want = Math.min(want, Math.sqrt(2.6 / Math.max(0.01, this.at(q.i + j).bend)) + j * 0.05); const p = this.at(q.i); if (p.run || p.sand) want = Math.max(Math.min(want, 9), 7.2); if (k) { const a = this.cars[k - 1]; if (a.go) { let gap = ((a.i - q.i) % n + n) % n * 0.5; if (gap > n * 0.25) gap = gap > n * 0.4 ? 0 : gap; want = Math.min(want, lerp(0, PACE * 1.15, smooth(8, GAP * 1.3, gap))); } }
      const front = this.ahead(q); if (front < 1e3) { want = Math.min(want, Math.max(0, (front - 7.5) * 0.7)); q.held = Math.abs(v) < 0.6 ? q.held + dt : q.held; } else q.held = Math.max(0, q.held - dt); q.aside += (clamp(q.held > 3.5 ? 1 : q.aside > 0.05 && front < 1e3 ? 1 : 0, 0, 1) - q.aside) * dt * 0.8; if (q.held > 3.5) want = Math.max(want, 2.2);
      const stop = wait || tied === t || t.up < 0.6; if (stop) want = 0;
      // the wheel: towards a point on the way some metres ahead, or beside it where he drives round somebody
      const g = this.at(q.i + Math.round(look * 2)), h = this.at(q.i + Math.round(look * 2) + 3), l = Math.hypot(h.s - g.s, h.d - g.d) || 1, a = 3.6 * q.aside, f = t.toBody([g.s - (h.d - g.d) / l * a - t.p[0], 0, -(g.d + (h.s - g.s) / l * a) - t.p[2]]); const st = clamp(Math.atan2(2 * t.S.wheelbase * f[0], f[0] ** 2 + f[2] ** 2) / t.S.steer, -1, 1); q.steer += clamp(st - q.steer, -2.6 * dt, 2.6 * dt); i.steer = q.steer;
      i.throttle = stop ? 0 : clamp((want - v) * 0.45, 0, p.sand ? 1 : 0.85); i.brake = Math.max(clamp((v - want - 0.4) * 0.3, 0, 0.8), stop || want < 0.3 ? 0.55 : 0); i.hand = stop && Math.abs(v) < 0.4 ? 1 : 0; i.hold = i.hand; i.lever = 0; if (t.stalled) { t.stalled = false; t.rpm = 750; }
      if (!(t.shiftT > 0)) { if (stop) { if (t.gear && Math.abs(v) < 2) t.shift(0); } else if (t.gear < 1) t.shift(1); else if (t.rpm > 3000 && t.gear < 4 && t.wheelSlip < 1.5) t.shift(t.gear + 1); else if (t.rpm < 1250 && t.gear > 1) t.shift(t.gear - 1); }
      // stuck: first more air out of the tyres, then, when nobody is looking, the support crew
      q.stuck = !stop && want > 1 && Math.abs(v) < 0.35 ? q.stuck + dt : Math.max(0, q.stuck - 3 * dt); if (q.stuck > 5) t.let = Math.min(1, (t.let || 0) + dt / 9); else if (t.let > SOFT && Math.abs(v) > 3) t.let = Math.max(SOFT, t.let - dt / 20);
      q.sat = q.stuck > 16 || t.up < 0.6 ? q.sat + dt : 0; if (q.sat > 6 && Math.hypot(t.p[0] - this.player.p[0], t.p[2] - this.player.p[2]) > 70) { this.lift(q, 60); }
    }); return off;
  }
  at(i) { const n = this.way.length; return this.way[((i % n) + n) % n]; }
  nearest(t) { let e = 1e9, b = 0; this.way.forEach((p, i) => { const r = Math.hypot(p.s - t.p[0], -p.d - t.p[2]); if (r < e) { e = r; b = i; } }); return b; }
  /** Nobody stands right in front of a parked one. */
  clear(t) { return [this.player, this.ned].every((o) => { const m = t.toBody([o.p[0] - t.p[0], 0, o.p[2] - t.p[2]]); return !(Math.abs(m[0]) < 2.6 && m[2] > 0 && m[2] < 9); }); }
  /** How far ahead somebody is in his way, m; 1e9: nobody. */
  ahead(q) { const t = q.t, far = 9 + 1.3 * Math.max(0, t.speed); let d = 1e9; for (const o of [this.player, this.ned, ...this.cars.slice(0, this.cars.indexOf(q)).map((x) => x.t)]) { const m = t.toBody([o.p[0] - t.p[0], o.p[1] - t.p[1], o.p[2] - t.p[2]]); if (Math.abs(m[0]) < 2.3 - 1.2 * q.aside && m[2] > 1 && m[2] < far + 3) d = Math.min(d, m[2] - 1); } return d; }
  /** Puts one back on the way, some metres further on, upright. */
  lift(q, on) { q.i = (q.i + Math.round(on / 0.5)) % this.way.length; const p = this.at(q.i), h = this.at(q.i + 4); q.t.place(p.s, p.d, Math.atan2(h.d - p.d, h.s - p.s)); q.t.v.fill(0); q.t.om.fill(0); Object.assign(q.t, { let: SOFT, gear: 0, wantGear: 0, shiftT: 0, stalled: false }); Object.assign(q, { stuck: 0, sat: 0, held: 0, aside: 0, steer: 0 }); }
}
