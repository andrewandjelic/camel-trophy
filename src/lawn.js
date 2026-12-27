/* The lawn, 1986: the roadhouse by the gap had just opened, and its owners were trying to grow a lawn. Twenty-four trucks trampled it, and they had to start again (design-1986/RECON.md, section 1). Here she needs fuel, and the pump stands where such a pump would stand: past the end of the new lawn, before the verandah.
 * For the hands: slow and exact, between two hard trials. The rear wheels cut every corner, and the cap is on her right-hand side. Whoever puts a wheel on the grass is told so by the owner, with the garden hose. It costs ten points and washes her, and the prints stay in the lawn. The owner does that at any time, whether the clock runs or not; and if a wheel stands on that hose, nothing comes out of it.
 * Where all of it stands: places/plan.js. What it looks like and who works there: places/places.js, from which this file wants spray(), fill and furnish(). */
import { clamp } from './world.js'; import { place, metre } from './gulf.js'; import { YARD, PUMP, onGrass } from './places/plan.js'; import { fine } from './points.js';
const { hypot, abs, max, round } = Math, FULL = 8, FREE = 4.5;      // FULL: s of pumping. In truth 40 litres take a hand pump two minutes. FREE: so long after one wheel the next one is not counted, s
/** Where the fuel goes in: how far to the left of her middle (it is on the right), above the ground, ahead of it. The caps of body.js and disco.js; for the two hidden ones ASSUMED. */
const CAP = { 90: [-0.80, 0.94, -0.575], 110: [-0.80, 0.94, -2.05], disco: [-0.92, 1.12, -1.85] }, OTHER = [-0.92, 1.0, -0.9], SPOUT = [PUMP.a, PUMP.b + 0.30];
/** What the owner has to say, one after the other. */
const SAYS = ['“That was a lawn.”', '“A week, that took.”', '“You missed a bit.”', '“I know every one of those by name.”', '“There were going to be chairs on it.”', '“Take the rest as well, why don’t you.”'];
export const LAWN = {
  id: 'lawn', n: 6, name: 'The lawn', at: 'the roadhouse', par: 62, gate: 1137, wide: 7, lift: 1118, board: -4.6,
  brief: 'She needs fuel. The pump stands past the end of the new lawn, right before the verandah, and her cap is on the right-hand side. Stop where the hose reaches, then out again at the far end. That lawn was sown a week ago: each time a wheel gets on it costs ten points, and the owner is holding a hose.',
  points: (t) => clamp(60 + 40 * clamp((150 - t.t) / (150 - LAWN.par), 0, 1) - t.pen, 10, 100),
  build(tour) { tour.world.places?.furnish(tour.stand); },
  reset(tour) { this.rest = this.hint = 0; this.said = 0; this.on = false; const P = tour.world.places; if (P) P.fill = null; },
  /** Whoever comes straight from the night camp finds nobody at the pump: there it gets light first. */
  begin(tour, r) { const { S, truck: T } = tour; r.at = r.still = r.wait = 0; r.told = ''; r.ready = !(S.hour < 6.4 || S.hour > 19.4); Object.assign(S.task, { trod: 0, fuel: 0 }); if (r.ready) return; const p = place(metre(this.gate + 0.6, place(this.gate).d)); tour.set({ s: p.s, d: p.d, yaw: p.yaw }, () => { S.hour = 8.3; S.lights = 0; r.ready = true; S.task.t = 0; }, 'Morning. A windmill, a verandah, and somebody has a garden.'); void T; },
  tick(tour) { tour.world.give?.bear(tour.truck); },
  /** The owner minds the lawn at any time. */
  live(tour, dt) {
    const { S, truck: T } = tour, P = tour.world.places; if (!P || abs(T.p[0] - YARD.s) > 40) return; this.rest -= dt; const bad = T.wheel.findIndex((w) => w.contact && onGrass(w.c[0], -w.c[2]) > 0.05), on = bad >= 0;
    if (on) { P.spray(this.rest > FREE - 0.1 ? 3.4 : 1.3); if (this.rest <= 0) { const n = this.said++; P.trod++; if (tour.run?.q === this) { S.task.trod++; fine(S.task, 10, 'a wheel on the lawn', 'wheels on the lawn'); } this.rest = FREE; this.hint = 3.0; this.which = bad; this.shout(tour, SAYS[n % SAYS.length], 2.8); } else this.rest = max(this.rest, 1.4); }
    if (this.hint > 0 && (this.hint -= dt) <= 0) { const back = this.which > 1 !== T.speed < 0, n = this.said; tour.say(n === 1 ? (back ? 'That was a rear wheel. They cut the corner: go further out before you turn.' : 'That was a front wheel. A bit further from the string.') : n === 2 ? 'Well, the windscreen is clean.' : n === 4 ? 'We could plant them a tree instead.' : back ? 'A rear wheel again. Further out, then turn.' : 'Off the grass, straight back the way you came.', 4.5); }
    const once = (id, f) => { if (!S.said.has(id)) { S.said.add(id); f(); } }; if (P.blocked && P.cut > 2) once('hose', () => tour.chat('Nothing comes out of that hose any more. I think we are standing on it.', 5)); if (P.burst > 0) once('burst', () => this.shout(tour, '“Very funny.”', 2.6)); if (S.mode === 'foot' && onGrass(tour.foot.x, -tour.foot.z) > 0.3) once('shoes', () => this.shout(tour, '“Shoes off, then.”', 2.6));
  },
  /** Something the owner calls over to her. */
  shout(tour, text, secs) { const f = tour.world.places.folk.owner; tour.noise('call', 0.9, [f.x, f.y + 1.6, f.z], { f: 0.62 }); tour.call(text, secs); },
  step(tour, r, dt) {
    if (!r.ready) { tour.S.task.t = 0; return undefined; } const { S, truck: T, world: W } = tour, P = W.places, [a, b] = YARD.own(T.p[0], -T.p[2]), [x, y, z] = CAP[T.S.kind] || OTHER, cap = T.point([x, y - T.S.cg, z]), [ca, cb] = YARD.own(cap[0], -cap[2]), far = hypot(ca - SPOUT[0], cb - SPOUT[1]), v = abs(T.speed), turned = T.R[2] * YARD.c - T.R[8] * YARD.n, fits = far < PUMP.reach; if (a < -66 || a > 58 || abs(b) > 46) { this.reset(tour); if (a > 58) { tour.later = [S.task.trod ? 'That was the pump. No fuel, no points, and the owner is still shouting.' : 'That was the pump. No fuel, no points. Back to the yellow flags, if you want them.', 5]; return 'gone'; } return 'off'; }
    if (r.at === 0 && a > 24 && !r.past) { r.past = 1; tour.say('The pump! It is behind us, on the verandah side.', 3.5); }
    const tell = (id, text, secs = 2.2) => { if (r.told === id || (r.wait > 0 && id !== 'in')) return; r.told = id; r.wait = 0.8; tour.call(text, secs); }; r.wait -= dt;
    if (r.at === 0) {
      const pump = T.toBody([YARD.at(...SPOUT)[0] - T.p[0], 0, -YARD.at(...SPOUT)[1] - T.p[2]]), more = pump[2] - z, by = abs(pump[0]) < 3.2; r.still = fits && v < 0.3 ? r.still + dt : 0;      // more: how far she still has to go, m
      if (r.still > 0.45) { r.at = 1; P.fill = { p: cap, on: true }; tour.noise('clank', 0.6, cap); tell('in', 'It reaches. Keep her still.', 3); } else if (by && pump[0] > 0.4 && abs(pump[2]) < 2.6 && v < 2.5) tell('side', 'Her cap is on the other side. Round the lawn, and in again so that the pump is on your right.', 6); else if (by && pump[0] < 0 && v < 4 && turned > 0.6) { if (fits) tell('here', 'That reaches. Stop!'); else if (more > 0 && more < 4.6) tell(more > 3 ? 'm4' : more > 2 ? 'm3' : 'm2', more > 3 ? 'Three metres more.' : more > 2 ? 'One more metre.' : 'A little more.'); else if (more <= 0 && more > -5) tell(cb - SPOUT[1] > 1.5 ? 'wide' : 'past', cb - SPOUT[1] > 1.5 ? 'Too far off. Back, and in again closer to the drums.' : 'Too far. Back up a little.', 3); }
    } else if (r.at === 1) {
      P.fill = { p: cap, on: v < 0.3 }; if (v < 0.3) S.task.fuel = Math.min(1, S.task.fuel + dt / FULL); else tell('pull', 'The hose is still in her!', 2); if ((r.tick = (r.tick || 0) - dt) < 0 && v < 0.3) { r.tick = 1.18; tour.noise('can', 0.10, [cap[0], cap[1], cap[2]]); }
      if (far > PUMP.reach + 0.5) { r.at = 0; r.told = ''; P.fill = null; tour.noise('clank', 0.5, cap); tour.say(S.task.fuel > 0.6 ? 'The hose is out, and some of it went over our boots. Back to the pump.' : 'The hose is out again. Back to the pump.', 4); } else if (S.task.fuel >= 1) { r.at = 2; P.fill = null; tour.noise('clank', 0.6, cap); tour.say(this.said ? 'Full. Out at the far end. Straight on first, then turn.' : 'Full, and not a blade bent. Straight on first, then turn: the tail comes in.', 5); }
    } else if ((a > 20 || a < -19 || b < -8.6) && !this.on && !T.wheel.some((w) => w.contact && onGrass(w.c[0], -w.c[2]) > -0.2)) return 'over'; return undefined;
  },
  line(tour) { const r = tour.run, T = tour.truck, [s, d] = YARD.at(...SPOUT); return r.at === 1 ? `filling up, ${round(100 * tour.S.task.fuel)} %` : r.at === 2 ? 'and out again' : `${max(0, round(hypot(T.p[0] - s, -T.p[2] - d)))} m to the pump`; },
  /** Where the small map points to: the near end of the lane, the pump, the road beyond. */
  aim(tour) { const r = tour.run; if (r?.at === 2) return place(metre(1214, 2)); const [a] = YARD.own(tour.truck.p[0], -tour.truck.p[2]), [s, d] = YARD.at(...(a < -14 ? [-14, 3.2] : [SPOUT[0], 6.15])); return { s, d }; },
  offer(tour) { const r = tour.run; return r?.q === this && r.at === 1 ? [['', 'Filling up. Keep her still']] : null; },
  tells: (t) => (t.trod ? `${t.trod === 1 ? 'one print' : `${t.trod} prints`} in the new lawn` : 'not a blade bent'),
};
