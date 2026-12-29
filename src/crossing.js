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
  reset(side = 0) { const { S } = this; this.ferry.reset(BERTHS[side]); for (let i = 0; i < 240; i++) this.ferry.step(1 / 240); this.ferry.moor(); S.helm = false; S.berth = false; Object.assign(this, { fit: 0, told: 0, calls: '', slow: 0, been: false, shy: false, turns: null, come: 0, free: 0, rest: 0, tied: 1, sank: 0, trees: 0, best: 1, dry: true, gave: 0, sail: 0, glance: 0, hung: 0, nags: 0, at0: [this.ferry.x, this.ferry.z], landed: undefined }); this.model.update(0); }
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
    const { S, truck: T, ferry: F } = this, q = this.lies(), aboard = this.aboard, v = hypot(T.v[0] - F.vx, T.v[2] - F.vz); this.model.update(dt); this.water?.boat(F, dt); this.whose(dt, q);
    { const on = F.rope && S.mode === 'drive' && !S.helm && abs(q.x) < 3.2 && q.z > -4 && q.z < 7 && v < 0.25 && T.wheelSlip > 0.7 && !(this.fit > 0.2); this.hung = on ? min(6, (this.hung || 0) + dt) : max(0, (this.hung || 0) - 0.4 * dt); if (this.hung > 3) { if (!((this.nags = (this.nags || 0) - dt) > 0)) { this.nags = 11; this.gave = 5; this.calls = ''; this.call('She hangs beside the planks. Hold [R], and the men lift her off.', 5); } } }      // hung: a wheel beside the plank, and neither [W] nor [S] gets her off it
    if (F.rope && S.mode === 'drive' && !S.helm) this.wave(dt, q, v, aboard);
    { const in_ = this.fit > 0.3; this.fit = F.rope && aboard && v < (in_ ? 0.5 : 0.12) && abs(q.z) < (in_ ? 0.95 : 0.75) && abs(q.x) < (in_ ? 0.55 : 0.42) ? this.fit + dt : 0; } if (this.fit > 0.5 && !this.told) { this.told = 1; this.best = clamp(1 - max(abs(q.z) / 0.75, abs(q.x) / 0.42), 0, 1); this.say(`${this.best > 0.6 ? 'That is it, right in the middle.' : 'That will do.'} Handbrake on. Now take the tiller: [E].`, 6); } if (!aboard && F.rope) this.told = 0;
    for (const [t, h] of F.hits.splice(0)) { this.trees++; this.noise('snag', clamp(h / 2, 0.3, 1), [t.s, F.level + 0.5, -t.d]); if (!(this.quiet > 0)) this.call(h > 1 ? 'A drowned tree! Back off, and round it.' : 'Touched a tree. Back off a little.', 3.5); this.quiet = 3; } this.quiet = (this.quiet || 0) - dt;
    if (F.swamped > 0.6 && !(this.warn > 0)) { this.warn = 6; this.call('The river runs in over the rubber! She stands too far to one side.', 4); } this.warn = (this.warn || 0) - dt; if (F.swamped > 6 && !this.sank) { this.sank = 1; this.dry = false; this.lost(); }
    if (S.helm) { this.off = aboard ? 0 : (this.off || 0) + dt; if ((!aboard && T.up < 0.6) || this.off > 1.5) { S.helm = false; this.lost(); return; } this.under(dt); }
  }
  /** Under way: what he has to know now, and no sooner. home: she has not come off the sand yet from which she started. */
  under(dt) {
    const { S, ferry: F } = this, way = hypot(F.x - this.at0[0], F.z - this.at0[1]), over = this.side() !== this.from, home = !over && way < 9, key = this.from ? 'A' : 'D', slow = hypot(F.vx, F.vz) < 0.25 && abs(F.throttle) > 0.5 && (home || F.aground > 900); this.sail += dt; this.glance = max(0, this.glance - dt);
    if (!this.clear && way > 3.5) { this.clear = 1; this.say(`Now [W], and round with [${key}], nose upstream. The river carries you down to the drowned trees.`, 7); }      // upstream first: the other way round the river has her among the trees before she is round
    const q = S.said.has('eyes86') ? null : this.croc?.()?.waits; if (q && this.sail > 7 && q.far < 24 && this.sees(q)) { this.saw += dt; const b = abs(turn(atan2(q.x - F.x, q.z - F.z) - F.yaw)), on = abs(turn(F.yaw - (this.from ? -PI / 2 : PI / 2))) < 0.7; if ((on && b > 0.2) || this.saw > 5) { S.said.add('eyes86'); this.glance = 4.5; this.say('One of those logs has eyes.', 4); } }      // on: she has come round. Before that the ramps would stand before it
    this.slow = slow ? this.slow + dt : 0; if (this.slow < 2.5) return; this.slow = -9;      // she stands still on the sand with a motor running
    const e = F.cells.reduce((a, n) => (n.g > F.level + F.y + F.a * n.z + F.b * n.x - DECK.up ? a + n.z : a), 0), stern = e < 0; if (home) this.say(F.throttle > 0 ? 'That only pushes her further up the sand. [S] backs her off.' : 'She sticks. Keep [S] down.', 4); else if (this.shore) this.say('The bow is on the sand. [E] lets the ramps down.', 4.5); else if (stern) this.say(over ? `That is her stern. Off again with [W], round with [${key}], and the bow on to the sand.` : 'Her stern has run aground. [W].', 6); else this.say('Aground. [S] backs her off, then go round.', 4.5);
  }
  /** Is it in the picture, and in front of everything? */
  sees(q) { const e = this.cam.matrixWorld.elements, p = this.cam.position, x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, l = hypot(x, y, z), f = -(x * e[8] + y * e[9] + z * e[10]) / l; return f > 0.90; }
  /** The co-driver stands on the deck and calls while she comes up backwards. */
  wave(dt, q, v, aboard) {
    const T = this.truck; if (T.gear >= 0 || abs(q.x) > 4.5 || q.z > 13 || q.z < -3 || abs(q.a) > 1.1) { this.calls = ''; return; } if ((this.gave -= dt) > 0) return; if (v < 0.2 && q.z > -0.55 && q.z < 0.35) { this.calls = ''; return; }      // she stands where she should
    const st = 2.4 * q.a - 1.4 * q.x, t = q.z < -0.55 ? 'Too far! A little forward.' : q.z < 0.35 ? 'STOP! Handbrake!' : q.z < 1.3 ? 'A little more. Slowly.' : abs(q.x) > 0.55 && q.z < 6 ? 'Hold it. Forward again, she misses the planks.' : v > 1.9 && q.z < 9 ? 'Slower! The planks move under you.' : st > 0.30 ? 'Steer left.' : st < -0.30 ? 'Steer right.' : q.z < 5 ? 'Straight. Keep her coming.' : 'Straight back.';
    if (t !== this.calls || this.gave < -2.2) { this.call(t, 1.7); this.gave = 0.55; this.calls = t; } void aboard;
  }
  /** [E]: at the tiller, or away from it. Returns whether that key was meant for the raft. */
  key(code) {
    const { S, ferry: F, truck: T } = this; if (code !== 'KeyE' || S.mode !== 'drive') return false;
    if (S.helm) { if (!this.shore) { this.say('No bank here to let the ramps down on.', 2.5); return true; } if (hypot(F.vx, F.vz) > 0.9) { this.say('Slower. Let her run on to the sand.', 2.5); return true; } F.throttle = F.tiller = 0; F.vx = F.vz = F.wy = 0; F.moor(); S.helm = false; S.snap = 0; this.told = 1; this.noise('ramp', 0.9, F.point(0, DECK.half + 1)); this.landed = this.side(); S.sayT = 0; this.say('Ramps down, the men hold her. Drive off gently, first gear, low range.', 5); return true; }
    if (this.fit > 0.3) {
      if (T.lineSet) { this.say('She is still tied up. Bring the cable in first: [Q].', 3); return true; } if (S.job || S.own || this.crew?.().abroad) { this.say('Not before everybody is on board.', 3); return true; } if (this.world.items.length) { this.say('The sand ladders are still on the bank: [B].', 3); return true; }
      this.from = this.side(); this.off = this.clear = this.sail = this.saw = 0; this.at0 = [F.x, F.z]; this.lever?.(); F.cast(); S.helm = true; this.cord = 1.3; if (!S.said.has('eyes86')) this.croc?.()?.meet(this.from);      // so long until the motor has caught, at the second pull of the cord (voices/outboard.js)
      this.noise('ramp', 0.6, F.point(0, DECK.half)); S.sayT = 0; this.say('[S] backs her off the sand.', 4); return true; }
    if (this.aboard && F.rope) { this.say('Not like that: she has to stand in the middle, with the brake on.', 3); return true; } return false;
  }
  offer() { const { S, ferry: F } = this; if (S.helm) return [['W', 'Motor ahead'], ['S', 'Astern'], ['A D', 'Tiller'], ...(this.shore ? [['E', 'Ramps down']] : [])]; if (this.fit > 0.3 && F.rope) return this.landed === undefined || this.landed === this.from ? [['E', 'Take the tiller']] : [['Shift W', 'Off the raft, gently'], ['E', 'Take the tiller again']]; return null; }
  /** Whose the picture is: the raft's from the moment she backs up to it until the last of her wheels is off it, and hers everywhere else. So it changes once each way, softly, and does not come back whatever she does beside it, before she has been twelve metres off. The two used to fight for it: each hung on something that flickers, the gear she was in and the hand on the mouse, and whoever dug in on the far bank was thrown from one to the other (pins 59 and 61). been: she has stood on it. */
  whose(dt, q) {
    const { S, truck: T, ferry: F } = this, on = T.wheel.some((W) => W.contact && W.g.bed), bow = q.z - DECK.half - RAMP, near = abs(q.x) < 7 && bow < 11 && abs(q.a) < 1.4; if (S.helm) { S.berth = this.been = true; this.free = 0; return; } if (!F.rope) return;      // near: whoever goes forward a little to straighten her up keeps this view
    if (this.shy && hypot(q.x, bow) > 12) this.shy = false; this.rest = max(0, this.rest - dt); if (S.berth) { if (on) this.been = true; this.free = on ? 0 : this.free + dt; if (this.been ? this.free > (bow > -0.6 ? 0.15 : 1.5) : !near) { S.berth = false; this.shy = this.been; this.rest = 5; this.come = 0; this.turns = { a: this.way ?? F.yaw, w: 0, t: 0 }; } return; }
    this.come = !this.shy && !this.rest && S.mode === 'drive' && T.gear < 0 && near && abs(q.x) < 5 && abs(q.a) < 0.9 && -(T.v[0] * F.F[0] + T.v[2] * F.F[1]) > 0.25 ? this.come + dt : 0; if (this.come > 0.3) { S.berth = true; this.been = false; this.free = 0; }      // she really comes, with her tail to it: rocking to and fro in the sand is not that
  }
  /** Which way the eye behind her looks as long as it is still on its way from the raft's view: as the raft lay, and then round to behind her, unhurried, once she wants to go forward. Nothing swings round somebody who backs off it: he has come over nose first, and sees the beach he backs on to. h: her heading. */
  faces(h, dt) { const t = this.turns, T = this.truck; if (!t) return undefined; const d = turn(h - t.a), q = this.lies(); if (abs(d) < 0.6 || (T.gear > 0 && T.input.throttle > 0.15) || hypot(q.x, q.z) > 26) t.t += dt; t.w += clamp((t.t > 0.25 ? clamp(d * 1.7, -1.4, 1.4) : 0) - t.w, -2.4 * dt, 2.4 * dt); t.a = turn(t.a + t.w * dt); if (t.t > 0.25 && abs(d) < 0.06) this.turns = null; return t.a; }
  /** The eye at the raft, behind its stern and over it. Under way it looks over the roof of the truck to the other bank. Tied up (tied, 0 to 1) it looks down at the planks and at her, who comes up or goes off there, as whoever gives the signs sees it; left is left there, too. The mouse turns it, and does not send it away. glance: what has eyes gets a look, unless he looks round himself. */
  eye(cam, look, dt) {
    const { S, ferry: F } = this, a = this.way = this.way === undefined || S.snap ? F.yaw : this.way + turn(F.yaw - this.way) * (1 - Math.exp(-dt * 1.7)), k = this.tied = S.snap ? +!S.helm : this.tied + (!S.helm - this.tied) * (1 - Math.exp(-dt * 1.8)), z = clamp(this.lies().z, 0, 15), q = this.glance > 0 && look.t > 1.5 ? this.croc?.()?.waits : null, aside = this.aside = (this.aside || 0) + ((q ? clamp(turn(atan2(q.x - F.x, q.z - F.z) - a), -0.5, 0.5) : 0) - (this.aside || 0)) * (1 - Math.exp(-dt * 1.6)), h = a + look.x + aside, L = 7.6 + 0.57 * z, H = 4.1 + 0.12 * z, up = clamp(lerp(0.36, atan2(H, L), k) + look.y, 0.05, 1.2), D = lerp(10.5, hypot(H, L), k), p = F.point(0, lerp(0.6, 0.4 + 0.45 * z, k)), y = F.level + lerp(1.3, 0.9, k), on = 2.5 * (1 - k), X = p[0] - sin(h) * cos(up) * D, Z = p[2] - cos(h) * cos(up) * D;
    cam.position.set(X, max(y + sin(up) * D, this.world.height(X, Z) + 0.8), Z); cam.lookAt(p[0] + sin(h) * on, y + 0.3 * (1 - k), p[2] + cos(h) * on); return lerp(50, 47, k);
  }
  /** The raft has gone under, or she has slipped off it. */
  lost() { this.S.helm = false; this.say('That was one tree, or one step, too many. The support crew fishes her out.', 4); this.recover?.(); }
  /** The support crew has set her down somewhere: the raft waits at the bank she is on. */
  fetched() { const T = this.truck, t = this.S.task; if (t?.stage.id === 'raft') t.fetched = (t.fetched || 0) + 1; this.reset(T.p[0] < RIVER.at(0) ? 0 : 1); }
}
/** The trial. */
export const RAFT = {
  id: 'raft', n: 1, name: 'Across the Mitchell', at: 'the Mitchell', par: 130, gate: 474, wide: 6, lift: 456, points: (t) => t.sum ?? 10,
  brief: 'Turn her round at the water, and back her gently on to the planks. Stop in the middle, then take the tiller.',
  tank: 'Two rubber boats and a few planks are waiting here, but not for eight tonnes. She can swim. Straight in, and steer against the current until the tracks feel sand.',
  begin(tour, r) { r.c = tour.crossing; r.c.trees = 0; r.c.best = 0; r.c.dry = true; if (r.c.side() !== 0) r.c.reset(0); },
  step(tour, r) { const c = r.c, T = tour.truck, F = c.ferry; if (T.track) { if (T.p[0] < 462) return 'off'; if (T.p[0] < LANDS[1].s + 4 || T.up < 0.7) return; const t = tour.S.task; t.swam = 1; t.sum = Math.round(100 - 45 * clamp(t.t / 60 - 1, 0, 1)); return 'over'; } if (T.p[0] < 470 && !tour.S.helm && !c.aboard) return 'off'; const over = F.rope && c.side() === 1 && !c.aboard && F.wheels === 0 && F.local(T.p[0], T.p[2])[1] > DECK.half + RAMP + 1.2 && T.up > 0.7; if (!over) return; const t = tour.S.task; t.hard = !(T.let > 0.5); if (t.hard) tour.S.said.add('ahead'); t.trees = c.trees; t.askew = c.best < 0.5; t.late = Math.round(40 - 40 * clamp(this.par / max(t.t, 1), 0.3, 1)); t.sum = Math.round(clamp(40 * clamp(this.par / max(t.t, 1), 0.3, 1) + 30 * lerp(0.4, 1, c.best) * (c.dry ? 1 : 0.3) + max(0, 30 - 10 * c.trees), 10, 100)); return 'over'; },
  aim: (tour) => LANDS[tour.crossing.side(tour.truck.p[0])],
  word: (t) => (t.hard ? 'Soft sand all the way up. Stop, and [U] lets some air out.' : ''),
  tells: (t) => (t.swam ? 'who needs a raft' : t.fetched ? `the crew had to fetch her ${t.fetched === 1 ? 'once' : `${t.fetched} times`}` : t.trees ? `the raft has touched ${t.trees === 1 ? 'a tree' : `${t.trees} trees`}` : t.askew ? 'not a tree touched, but she stood askew on the raft' : 'dry feet, and not a tree touched'),
  line(tour) { const c = tour.crossing, S = tour.S, F = c.ferry; if (S.helm) return `${Math.round(Math.max(0, wetTo(F, c.from)))} m to the ${c.from ? 'other' : 'far'} bank`; return null; },
};
/** How far it still is from the raft's bow to the bank it goes to, m. from: 1 on the way back. */
const wetTo = (F, from) => { const p = F.point(0, DECK.half + 0.5); return from ? p[0] - RIVER.at(-p[2]) + RIVER.half : RIVER.at(-p[2]) + RIVER.half - p[0]; };
void smooth; void min; void wet; void place; void metre;
