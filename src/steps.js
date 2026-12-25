/* Your co-driver at the places where patience counts (rough.js): before a wall that only the cable gets her over, and in a twister with two wheels in the air. One short line when she stands there, or has slid back from it twice; not again and again.
 * It also knows which tree the cable goes to there, and has the logs drawn that have rolled. Nothing here changes how she drives. */
const AGAIN = 40, WALL = 'Too high for her. [Q] sends the cable to the tree above, then hold [T].', TANK = 'Stop. Too high for her belts. [Q] sends the cable to the tree above. Then hold [T], and no gas.', UP = 'She is up. Foot off the gas, and [Q] brings the cable in.', WEAK = 'One line is too weak here. [G] for a moment, [Q] brings it in, and [Q] again lays it double.';      // s before the same line may come again
const HANGS = 'Two wheels hang in the air, and they get all the drive. Lift off, then lock the diff with [K].', LOCKED = 'Back a metre, and at it again a little faster. Or [B] for the ladders.', Q = {};
export class Steps {
  /** world.steps: the walls, as wall() in rough.js returns them, each with its tree: [s, d], with a line of its own (say) if the usual one does not fit, how far before it one is there already (reach), and how far behind it she can stand without the cable (clear). One without bars is a slope that no tyre climbs. world.twists: [{ L: a way, from, to: metres of it }]. */
  constructor({ S, world, say, lumber }) { Object.assign(this, { S, w: world, say, lumber }); for (const q of world.steps || []) { const t = this.at(q), a = world.at(q.s, q.d); Object.assign(q, { x: a.x, z: a.z, t }); if (t) t.grip = q.grip; } this.reset(); }
  reset() { this.t = 0; this.last = -99; this.still = this.spin = this.hangs = 0; this.here = this.q = this.done = null; this.far = -99; this.slid = 0; for (const b of this.w.rolls || []) b.home(); this.lumber?.roll?.(); }
  /** How far she is past a wall, along the way over it (less than nothing: before it), how far to the left of its middle, and how much she points along it, 1 to -1. */
  from(q, T) { const s = this.w.locate(T.p[0], T.p[2], Q), x = s.s - q.s, y = s.d - q.d, a = this.w.at(q.s, q.d); return [x * q.ts + y * q.td, y * q.ts - x * q.td, T.R[2] * (a.tx * q.ts + a.tz * q.td) + T.R[8] * (a.tz * q.ts - a.tx * q.td)]; }
  /** The wall that she stands before and points at: { q, f: how far her middle is past it }, or null. */
  before(T, more = 0) { for (const q of this.w.steps || []) { if (Math.hypot(T.p[0] - q.x, T.p[2] - q.z) > (q.reach || 9) + more + 6) continue; const [f, v, on] = this.from(q, T); if (f < 0.8 && f > -(q.reach || 9) - more && v > q.from - 0.8 && v < q.to + 0.8 && on > 0.72) return { q, f }; } return null; }
  /** The tree that belongs to a wall. The strop goes round it so high up (grip, m) that the cable lifts her nose. */
  at(q) { let e = 1.5, t = null; if (q.tree) for (const o of this.w.trunks) { const r = Math.hypot(o.s - q.tree[0], o.d - q.tree[1]); if (r < e && !o.heap) { e = r; t = o; } } return t; }
  /** The tree for the cable, if she stands before a wall. */
  tree(T) { return this.before(T, 3)?.q.t || null; }
  tell(text, len = 6, again = AGAIN) { if (this.t - this.last < again && this.told === text) return; this.last = this.t; this.told = text; this.say(text, len); }
  /** Once a picture, while one drives. here: the wall that she stands before, for the keys on the screen. */
  step(dt, T) {
    this.t += dt; if (this.lumber?.roll && this.w.rolls?.some((b) => b.moved)) this.lumber.roll(); if (this.S.mode !== 'drive' || !this.w.steps) return; const S = this.S, v = Math.abs(T.speed), on = T.lineSet, busy = on || S.job, b = busy ? null : this.before(T); this.still = v < 0.3 ? this.still + dt : 0; this.here = this.still > 0.3 && b;
    if (b?.q !== this.q) { this.q = b?.q; this.far = -99; this.slid = 0; }
    if (on && this.done !== on) for (const q of this.w.steps) if (q.bars && S.tree && q.t === S.tree && this.from(q, T)[0] > (q.clear || 2.8) && (Math.abs(T.pitchDeg) < 17 || T.lineLen() < 5)) { this.done = on; this.last = -99; this.tell(UP); }      // not on the steep: there she would roll back
    if (on?.parts === 1 && T.winch.power > 0 && v < 0.05 && T.winch.tension > 0.9 * T.S.winch.pull) { if ((this.hangs += dt) > 3) { this.hangs = -9; const w = this.before(T); if (w?.q.bars && T.lineLen() < 17) this.tell(WEAK, 8); } } else this.hangs = Math.max(0, this.hangs - dt);
    if (b) {      // belts climb such a wall and fall over backwards, so she is told before she gets there. far: how far up she has got at this try. She has slid back when she is a metre below that, and her nose had touched it
      const nose = -(T.S.zF + 1.25); if (b.f > this.far) this.far = b.f; else if (this.far > nose && b.f < this.far - 1) { this.slid++; this.far = b.f; } if (((this.still > 0.9 || (T.track && b.q.bars)) && b.f > 1.5 - (b.q.reach || 9)) || this.slid > 1) { this.slid = 0; if (!T.track || b.q.bars) this.tell(T.track ? TANK : b.q.say || WALL); } return; }
    if (T.track || busy || T.up < 0.5) return; this.spin = T.wheelSlip > 1 && v < 0.35 ? this.spin + dt : 0; if (this.spin < 1.1) return; this.spin = 0; const s = this.w.locate(T.p[0], T.p[2], Q); for (const { L, from, to } of this.w.twists || []) for (let i = Math.round(from / L.step); i <= to / L.step; i += 3) if (Math.hypot(L.S[i] - s.s, L.D[i] - s.d) < 2.6) return this.tell(!T.lock ? HANGS : T.dog ? LOCKED : 'Lift off, and the diff lock goes in.', 6, 9);
  }
}
