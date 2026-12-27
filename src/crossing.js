/* Over the Mitchell, 1986: whoever stands at the river backs his truck on to the raft (ferry.js), takes the tiller, crosses, and drives off it on the other side. This works at any time and in both directions. The first trial of the river (RAFT, for tour86.js) only looks on, and counts.
 * Kept to docs/DESIGN.md: what one has to do with one's hands is new (backing up while somebody waves, then a boat that slides), what goes wrong shows early (the deck tips, the co-driver calls), and nothing is lost but time. */
import { clamp, lerp, smooth, HALF } from './world.js'; import { LANDS, RIVER, wet, place, metre } from './gulf.js'; import { Ferry, DECK, RAMP } from './ferry.js'; import { FerryModel } from './ferrying.js';
const { sin, cos, abs, atan2, hypot, max, min, PI } = Math, turn = (a) => atan2(sin(a), cos(a));
/** Where the raft lies at either bank, its bow on the sand. */
const BERTHS = LANDS.map((q) => ({ x: q.s - 4.0 * q.e, z: -q.d, yaw: q.e < 0 ? -PI / 2 : PI / 2 }));
export class Crossing {
  /** o: S, scene, world, truck, cam, say, call, chat, noise, shiny, look, water, set, sound */
  constructor(o) { Object.assign(this, o); this.ferry = this.world.ferry = new Ferry(this.world, BERTHS[0]); this.model = new FerryModel(this.scene, this.ferry, this.shiny); this.reset(); }
  /** As it was in the morning: at the near bank, or at the one where the truck is. */
  reset(side = 0) { this.ferry.reset(BERTHS[side]); for (let i = 0; i < 240; i++) this.ferry.step(1 / 240); this.ferry.moor(); this.S.helm = false; Object.assign(this, { fit: 0, told: 0, calls: '', wide: 0, slow: 0, sank: 0, trees: 0, best: 1, dry: true, gave: 0 }); this.model.update(0); }
  /** 0 the near bank, 1 the far one. */
  side(x = this.ferry.x) { return x < RIVER.at(0) ? 0 : 1; }
  /** The truck in the raft's own axes: how far to the left and to the bow, and how far she is turned against it. */
  lies() { const T = this.truck, [x, z] = this.ferry.local(T.p[0], T.p[2]); return { x, z, a: turn(atan2(T.R[2], T.R[8]) - this.ferry.yaw) }; }
  get aboard() { const q = this.lies(); return this.ferry.wheels >= (this.truck.track ? 2 : 4) && abs(q.z) < 1.9 && abs(q.x) < 0.9 && this.truck.up > 0.8; }
  tick(dt) { this.ferry.step(dt); }
  /** What the hands do at the tiller: y forward or back, x to the left. */
  helm(y, x, dt) { const F = this.ferry; if ((this.cord -= dt) > 0) y = 0; F.throttle += clamp(y - F.throttle, -dt * 1.6, dt * 1.1); F.tiller += clamp(x - F.tiller, -dt * 2.6, dt * 2.6); }
  /** Can the ramps be let down here? They have to reach ground that is no more than a hand under water, and not lie too steep. */
  get shore() { const F = this.ferry; let n = 0; for (const e of [-1, 1]) { const p = F.point(e * DECK.at, DECK.half + RAMP - 0.05), g = this.world.gridH(p[0], -p[2]), y = F.level + F.y; if (abs(p[2]) < HALF - 4 && g > F.level - 0.22 && g - y < 0.95) n++; } return n === 2; }
  update(dt) {
    const { S, truck: T, ferry: F } = this, q = this.lies(), aboard = this.aboard, v = hypot(T.v[0] - F.vx, T.v[2] - F.vz); this.model.update(dt); this.water?.boat(F, dt); const near = abs(q.x) < 9 && q.z > -2 && q.z < 22, backing = F.rope && near && T.gear < 0; this.shunt = backing ? 2.6 : F.rope && near ? max(0, (this.shunt || 0) - dt) : 0; this.wide += (((this.shunt > 0 || (F.rope && aboard)) && !(this.look?.t < 1.2) ? 1 : 0) - this.wide) * (1 - Math.exp(-dt * 2)); S.wide = this.wide;      // shunt: whoever goes forward a little to straighten her up keeps the same view, and whoever looks round has his own
    if (F.rope && S.mode === 'drive' && !S.helm) this.wave(dt, q, v, aboard);
    this.fit = F.rope && aboard && v < 0.12 && abs(q.z) < 0.75 && abs(q.x) < 0.42 ? this.fit + dt : 0; if (this.fit > 0.5 && !this.told) { this.told = 1; this.best = clamp(1 - max(abs(q.z) / 0.75, abs(q.x) / 0.42), 0, 1); this.say(`${this.best > 0.6 ? 'That is it, right in the middle.' : 'That will do.'} Handbrake on. Now take the tiller: [E].`, 6); } if (!aboard && F.rope) this.told = 0;
    for (const [t, h] of F.hits.splice(0)) { this.trees++; this.noise('snag', clamp(h / 2, 0.3, 1), [t.s, F.level + 0.5, -t.d]); if (!(this.quiet > 0)) this.call(h > 1 ? 'A drowned tree! Back off, and round it.' : 'Touched a tree. Back off a little.', 3.5); this.quiet = 3; } this.quiet = (this.quiet || 0) - dt;
    if (F.swamped > 0.6 && !(this.warn > 0)) { this.warn = 6; this.call('The river runs in over the rubber! She stands too far to one side.', 4); } this.warn = (this.warn || 0) - dt; if (F.swamped > 6 && !this.sank) { this.sank = 1; this.dry = false; this.lost(); }
    if (S.helm) { this.off = aboard ? 0 : (this.off || 0) + dt; if ((!aboard && T.up < 0.6) || this.off > 1.5) { S.helm = false; this.lost(); return; } const slow = hypot(F.vx, F.vz) < 0.25 && abs(F.throttle) > 0.5 && F.aground > 900; this.slow = slow ? this.slow + dt : 0; if (this.slow > 2.5) { this.slow = -8; this.say(this.shore ? 'The bow is on the sand. [E] lets the ramps down.' : 'Aground. Back her off with [S], and go round.', 4.5); } }
  }
  /** The co-driver stands on the deck and calls while she comes up backwards. */
  wave(dt, q, v, aboard) {
    const T = this.truck; if (T.gear >= 0 || abs(q.x) > 4.5 || q.z > 13 || q.z < -3 || abs(q.a) > 1.1) { this.calls = ''; return; } if ((this.gave -= dt) > 0) return; if (v < 0.2 && q.z > -0.55 && q.z < 0.35) { this.calls = ''; return; }      // she stands where she should
    const st = 2.4 * q.a - 1.4 * q.x, t = q.z < -0.55 ? 'Too far! A little forward.' : q.z < 0.35 ? 'STOP! Handbrake!' : q.z < 1.3 ? 'A little more. Slowly.' : abs(q.x) > 0.55 && q.z < 6 ? 'Hold it. Forward again, she misses the planks.' : v > 1.9 && q.z < 9 ? 'Slower! The planks move under you.' : st > 0.30 ? 'Steer left.' : st < -0.30 ? 'Steer right.' : q.z < 5 ? 'Straight. Keep her coming.' : 'Straight back.';
    if (t !== this.calls || this.gave < -2.2) { this.call(t, 1.7); this.gave = 0.55; this.calls = t; } void aboard;
  }
  /** [E]: at the tiller, or away from it. Returns whether that key was meant for the raft. */
  key(code) {
    const { S, ferry: F, truck: T } = this; if (code !== 'KeyE' || S.mode !== 'drive') return false;
    if (S.helm) { if (!this.shore) { this.say('No bank here to let the ramps down on.', 2.5); return true; } if (hypot(F.vx, F.vz) > 0.9) { this.say('Slower. Let her run on to the sand.', 2.5); return true; } F.throttle = F.tiller = 0; F.vx = F.vz = F.wy = 0; F.moor(); S.helm = false; S.snap = 0; this.told = 1; this.noise('ramp', 0.9, F.point(0, DECK.half + 1)); this.landed = this.S.play; this.say('Ramps down, the men hold her. Drive off gently, first gear, low range.', 5); return true; }
    if (this.fit > 0.3) {
      if (T.lineSet) { this.say('She is still tied up. Bring the cable in first: [Q].', 3); return true; } if (S.job || S.own || this.crew?.().abroad) { this.say('Not before everybody is on board.', 3); return true; } if (this.world.items.length) { this.say('The sand ladders are still on the bank: [B].', 3); return true; }
      this.from = this.side(); this.off = 0; this.lever?.(); F.cast(); S.helm = true; this.cord = 1.3;      // so long until the motor has caught, at the second pull of the cord (voices/outboard.js)
      this.noise('ramp', 0.6, F.point(0, DECK.half)); this.say(`[S] backs her off the sand. Then turn her round and let her run: [W] and [A] [D]. The current goes to the ${this.from ? 'left' : 'right'}, and so do you.`, 7); return true; }
    if (this.aboard && F.rope) { this.say('Not like that: she has to stand in the middle, with the brake on.', 3); return true; } return false;
  }
  offer() { const { S, ferry: F } = this; if (S.helm) return [['W', 'Motor ahead'], ['S', 'Astern'], ['A D', 'Tiller'], ...(this.shore ? [['E', 'Ramps down']] : [])]; if (this.fit > 0.3 && F.rope) return [['E', 'Take the tiller']]; return null; }
  /** The eye at the tiller: behind and above the raft, looking over the roof of the truck to the other bank. */
  eye(cam, look, dt) { const F = this.ferry, a = this.way = this.way === undefined || this.S.snap ? F.yaw : this.way + turn(F.yaw - this.way) * (1 - Math.exp(-dt * 1.7)), h = a + look.x, up = clamp(0.36 + look.y, 0.05, 1.2), D = 10.5, p = F.point(0, 0.6), y = F.level + 1.3; cam.position.set(p[0] - sin(h) * cos(up) * D, y + sin(up) * D, p[2] - cos(h) * cos(up) * D); cam.lookAt(p[0] + sin(h) * 2.5, y + 0.3, p[2] + cos(h) * 2.5); return 50; }
  /** The eye while she backs up to the raft: behind its stern and over it, as whoever gives the signs sees it, the planks in front and her coming towards them. Left is left there, too. q: where the eye would be behind her, to: what it looks at, k: how far it has come over. */
  berth(q, to, k) { const F = this.ferry, e = smooth(0, 1, k), z = clamp(this.lies().z, 0, 15), a = F.point(0, -7.2 - 0.12 * z), b = F.point(0, 0.4 + 0.45 * z), y = F.level, go = (o, x, h, w) => { o.x += (x - o.x) * e; o.y += (h - o.y) * e; o.z += (w - o.z) * e; }; go(q, a[0], y + 5.0 + 0.12 * z, a[2]); go(to, b[0], y + 0.9, b[2]); }
  /** The raft has gone under, or she has slipped off it. */
  lost() { this.S.helm = false; this.say('That was one tree, or one step, too many. The support crew fishes her out.', 4); this.recover?.(); }
  /** The support crew has set her down somewhere: the raft waits at the bank she is on. */
  fetched() { const T = this.truck; this.reset(T.p[0] < RIVER.at(0) ? 0 : 1); }
}
/** The trial. */
export const RAFT = {
  id: 'raft', n: 1, name: 'Across the Mitchell', at: 'the Mitchell', par: 130, gate: 474, wide: 6, lift: 456, points: (t) => t.sum ?? 10,
  brief: 'No bridge, and crocodiles. Two rubber boats and a few planks have to do. Turn her round at the water and back her on to the planks, gently: the raft sinks and tips under every wheel. Stop in the middle.',
  tank: 'No bridge, and crocodiles. Two rubber boats and a few planks are waiting here, but not for eight tonnes. She can swim. Straight in, and steer against the current until the tracks feel sand.',
  begin(tour, r) { r.c = tour.crossing; r.c.trees = 0; r.c.best = 0; r.c.dry = true; if (r.c.side() !== 0) r.c.reset(0); },
  step(tour, r) { const c = r.c, T = tour.truck, F = c.ferry; if (T.track) { if (T.p[0] < 462) return 'off'; if (T.p[0] < LANDS[1].s + 4 || T.up < 0.7) return; const t = tour.S.task; t.swam = 1; t.sum = Math.round(100 - 45 * clamp(t.t / 60 - 1, 0, 1)); return 'over'; } if (T.p[0] < 470 && !tour.S.helm && !c.aboard) return 'off'; const over = F.rope && c.side() === 1 && !c.aboard && F.wheels === 0 && F.local(T.p[0], T.p[2])[1] > DECK.half + RAMP + 1.2 && T.up > 0.7; if (!over) return; const t = tour.S.task; t.trees = c.trees; t.askew = c.best < 0.5; t.late = Math.round(40 - 40 * clamp(this.par / max(t.t, 1), 0.3, 1)); t.sum = Math.round(clamp(40 * clamp(this.par / max(t.t, 1), 0.3, 1) + 30 * lerp(0.4, 1, c.best) * (c.dry ? 1 : 0.3) + max(0, 30 - 10 * c.trees), 10, 100)); return 'over'; },
  aim: (tour) => LANDS[tour.crossing.side(tour.truck.p[0])],
  tells: (t) => (t.swam ? 'who needs a raft' : t.trees ? `the raft has touched ${t.trees === 1 ? 'a tree' : `${t.trees} trees`}` : t.askew ? 'not a tree touched, but she stood askew on the raft' : 'dry feet, and not a tree touched'),
  line(tour) { const c = tour.crossing, S = tour.S, F = c.ferry; if (S.helm) return `${Math.round(Math.max(0, wetTo(F, c.from)))} m to the ${c.from ? 'other' : 'far'} bank`; return null; },
};
/** How far it still is from the raft's bow to the bank it goes to, m. from: 1 on the way back. */
const wetTo = (F, from) => { const p = F.point(0, DECK.half + 0.5); return from ? p[0] - RIVER.at(-p[2]) + RIVER.half : RIVER.at(-p[2]) + RIVER.half - p[0]; };
void smooth; void min; void wet; void place; void metre;
