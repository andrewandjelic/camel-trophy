/* The storm of the first trial, "Race the rain". It draws up behind her when she comes near for the first time, breaks about when she is at the line, and an hour of rain comes down in half a minute: whoever goes at once has soap under the wheels, whoever waits has glue. When the trial is over, won or lost, or when she drives away, it moves on, and the sun dries the soil and closes the ruts, quickened as well, but in view. After that the next try begins like the first.
 * The rain has an edge, and it is behind her when she sets off: she is raced. It overtakes her half way, whatever her pace; whoever stands and waits is caught up all the same (chase()).
 * How the storm looks and sounds is in weather.js, how the soil gets wet in soil.js. */
import { clamp, lerp, smooth } from './world.js'; import { mend } from './soil.js';
/** rain: so many seconds of it fall into the soil in one, until about `most` are in it, then: and from then on. By trying, with somebody who holds [W] down and steers late: with up to 140 s in it when they set off all three trucks get over, at 165 the Ninety sticks half-way, at 195 the Discovery as well. sun: so many times as fast it dries afterwards. */
export const HASTE = { rain: 12, most: 104, then: 2, sun: 14 };
/** So much of the rain of the last nights the black soil still holds when the day begins, and until the trial is won, s of a downpour: such clay keeps water for days. It is greasy with it, and no more. (Above 45 the convoy would not drive.) */
const HOLDS = 42;
const NEAR = 62, AGAIN = 112, GONE = 68, SOON = 7.5, WAIT = 0.56, BREAK = 0.80;      // m from the line: from where on it draws up at the beginning of the day, and later on, when she comes back for it; and how far off it lets go of her again. SOON: s before she is at the line it breaks. WAIT: how far the front comes over the sky until then: dark, but not a drop. BREAK: how far it is when it pours
const GAP = 46, HALF = 36, SLOW = 5, GOING = 55;      // GAP: how far behind her the edge of the rain is when she crosses the line, m, and HALF: how many metres of the course she has done when it is there; SLOW: how fast it comes up at least, m/s; GOING: so far ahead of her it is out of sight, and it rains everywhere (all ASSUMED; a front like that does 60 to 80 km/h)
const FLAT = [96, 214];      // the piece of the grid whose ruts close, s
export class Squall {
  /** X: the trials (trials.js), q: the first of them. */
  constructor(X, q) { this.X = X; this.q = q; this.reset(); }
  reset() { this.gap = null; this.X.world.edge = null; const G = this.X.world, day = this.X.S.free === false; this.on = this.met = false; this.first = true; this.drying = 0; this.t = this.idle = 0; this.was = 1e9; G.haste = null; G.holds = day ? HOLDS : 0; if (day) G.rained = Math.max(G.rained || 0, HOLDS); }
  /** This try is over, or she has driven away: it stops raining. */
  over() { const { X } = this; this.on = false; X.S.pour = false; X.S.weather.most = 1; this.drying = 1; X.world.haste = HASTE; if (X.S.score.rain >= 90) X.world.holds = 0; }
  /** Once a picture, while one drives or walks. s, d: where the truck is. */
  step(dt, s, d) {
    const { X, q } = this, { S, world: G, truck: T } = X, W = S.weather, run = X.run?.q === q, [a, b] = X.from(q, 0, s, d), far = Math.hypot(a, b), nearer = this.was - far; this.was = far; this.t += dt;
    if (this.gap !== null) this.chase(dt, run);
    if (this.on) {
      if (!S.pour || (X.run && !run)) return this.over();      // the trial is over, another one has begun, or somebody has pressed the button
      const v = Math.abs(T.speed), closing = nearer / dt > 0.86 * v && v > 2, last = run || (closing && far / v < SOON) || (Math.abs(b) < 7 && a > -24 && a < 3 && T.R[2] * X.dir(q, 0)[0] - T.R[8] * X.dir(q, 0)[1] > 0.75); this.idle = far < 24 ? this.idle + dt : 0;      // last: she is on her way over the line: she drives straight at it, or stands before it and looks along the course
      if (last || this.idle > 9) this.met = true; else if (!run && far > (this.first ? GONE : AGAIN + 12)) return this.over(); W.most = this.met ? 1 : WAIT; const left = run ? 0 : far / Math.max(4, v); W.come = this.met ? clamp((left + 1) / Math.max(0.02, BREAK - W.front), 10, 22) : 22;
      if (W.front > 0.30 && !S.said.has('squall')) { S.said.add('squall'); X.go.chat('Thunder behind us. Here comes the rain.', 4); } if (this.met && !run && G.rained > 100 && !S.said.has('deeper')) { S.said.add('deeper'); X.go.say('It only gets deeper now. Go!', 3); } return;
    }
    if (this.drying) { const work = !(S.score.rain >= 90) && mend(G, ...FLAT, 0.007, dt); if (!work && (G.rained || 0) < G.holds + 8 && !W.front) { this.drying = 0; this.first = false; G.haste = null; } }
    // it draws up at the beginning of the day, for she stands near it then; later when she comes back for it, but only when the last one has gone and the soil has dried. In the free roam the rain is up to whoever plays, until she stands before the flags
    if (S.pour || (X.run && !run) || !X.may(q) || S.score.rain >= 90) return; const before = Math.abs(b) < 8 && a > -30 && a < 3 && T.R[2] * X.dir(q, 0)[0] - T.R[8] * X.dir(q, 0)[1] > 0.75; if (!this.drying && !W.front && (run || (this.t > 1.5 && (S.free ? before : this.first ? far < NEAR : far < AGAIN && nearer > 0 && T.speed > 2 && X.next(s, d).n === q.n)))) { this.on = true; this.met = run; this.idle = 0; this.gap = GAP; this.shout = false; S.pour = true; W.course(22, 18, Math.atan2(-0.56, -0.83)); W.most = run ? 1 : WAIT; G.haste = HASTE; S.said.delete('deeper'); }
  }
  /** The edge of the rain, for the streaks (fx.js) and the ears (hear.js): world.edge = [x, z: which way it goes, how far along that it is, how much of the rain one hears]. */
  chase(dt, run) {
    const { X } = this, G = X.world, T = X.truck, W = X.S.weather, [x, z] = [-W.from[0], -W.from[1]], v = Math.hypot(T.v[0], T.v[2]), was = this.gap;
    if (run || was < GAP - 1 || W.front > 0.72) this.gap -= dt * (was > 0 ? Math.max(SLOW, (run ? GAP / HALF : 0) * v) : Math.max(9, 1.2 * v)); if (run && !this.bolt) { this.bolt = true; W.bolts.strike(420, Math.atan2(W.from[1], W.from[0]) + 0.3); } if (!run) this.bolt = false;      // 'Go!', and it thunders
    if (this.gap < -GOING) { this.gap = G.edge = null; return; } const E = G.edge ||= [0, 0, 0, 0]; E[0] = x; E[1] = z; E[2] = T.p[0] * x + T.p[2] * z - this.gap; E[3] = lerp(0.2, 1, smooth(GAP - 6, 2, this.gap)); if (run && !this.shout && this.gap < 8) { this.shout = true; X.go.call('Here it comes!', 1.5); }
  }
  /** For the convoy, which comes from the end of the course (closed() in convoy.js): it waits beyond the river, or, if it is through that already, thirty metres behind the flags; and where the way to the course leaves the road it is free again. null: nobody has to wait. */
  get gate() { if (!this.on && this.X.run?.q !== this.q) return null; const L = this.X.world.lines.flat; return this.bars ||= [200, 147, 3].map((u) => { const i = Math.round(u / L.step); return [L.S[i], L.D[i]]; }); }
}
