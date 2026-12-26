/* The air in the tyres, Tanzania 1991: 2.2 bar for the road, 0.9 for deep sand. [U] is the key for it. Your co-driver gets out and goes from wheel to wheel, the air hisses out or the compressor puts it back, and a small gauge shows how far it is; the same key once more, or driving off, and it stays at what it is.
 * In the sand the key always helps: whoever has dug herself in is shovelled free while the air goes out, and with soft tyres she is only shovelled free. What soft tyres do on sand, rock, mud and firm ground is in flat.js, soil.js and vehicle.js (truck.let: 0 hard, 1 let down).
 * This file also knows when your co-driver has to say something about it: before sand, black soil and rock, when she sinks, before a fast stretch, and when soft tyres get hot. Whoever goes on then loses one: it bursts, and [U] is the key for the spare wheel. */
import { clamp, lerp, smooth } from './world.js'; import { clear } from './soil.js'; import { beyond } from './korongo.js'; import { Crew } from './crew.js'; import { add, mul } from './limbs.js'; import { HEAT, wear, whole, alarm } from './flat.js';
const HARD = 2.2, SOFT = 0.9, OUT = 2.2, IN = 1.6, SPARES = 2, NAME = ['front left', 'front right', 'rear left', 'rear right'];      // bar; s a valve is open, s the compressor needs for a wheel; how many spare wheels she carries. All ASSUMED: in truth the air takes five minutes to get out and twenty to get in again
/** Where it matters how hard the tyres are: [id, way or place, metre of it, how many metres before that it is said, 1: better soft, -1: better hard, what your co-driver says, once]. Before the first trial nothing is said, for there one has to go at once; but the key shows while she stands. */
/** Which trial a place belongs to: once that one has its points, nothing is said there any more. */
const OF = { mud1: 'rain', rock: 'rock', mud2: 'third', wall: 'wall', palm: 'task', slalom: 'slalom', pass: 'red', lap: 'lap' };
const PLACES = [['mud1', 'flat', 15, 40, 1, ''], ['rock', 'slab', 12, 34, 1, 'Bare rock ahead. Stop, and [U] lets some air out: soft tyres hold better on it.'], ['mud2', 'west', 76, 40, 1, 'Black soil ahead. Stop, and [U] lets some air out: she sinks in less.'], ['wall', 'west', 652, 30, 1, 'Rock ahead, all of it at a walk. [U] lets some air out, and she holds better.'],
  ['palm', 'task', 62, 30, -1], ['slalom', [392, -28], 0, 26, -1], ['pass', 'west', 852, 14, -1], ['lap', 'west', 1312, 40, -1]], FAST = 'Fast ground ahead, and soft tyres are not for that. Stop, and [U] pumps them up.';
export const bar = (k) => `${lerp(HARD, SOFT, k).toFixed(1)} bar`;

/** The round of your co-driver: rear right, rear left, front left, front right, which is beside the door. valve(i) is called as each valve is opened, dug(axle) when both wheels of an axle stand free. stay: s with a hand on it. k: which way she means to drive, 1 or -1. */
Crew.prototype.valves = function* ({ valve, dug, stay = 0.3, k = 1 }) {
  yield* this.leave(); const T = this.truck, l = Math.hypot(T.R[2], T.R[8]), fx = T.R[2] / l, fz = T.R[8] / l, L = [...T.toWorld([1, 0, 0])];
  for (const i of [3, 2, 0, 1]) {
    const W = T.wheel[i], e = W.side, c = [...W.c], hub = add(c, L, 0.11 * e);
    if (valve) { yield* this.bring(this.beside0({ x: c[0], z: c[2], fx, fz }, e, 0.62), 4.1); this.touch(1, () => add(hub, [0, 0.10, 0]), 0.24); this.touch(0, () => add(hub, [fx * 0.20, -0.02, fz * 0.20]), 0.26); yield* this.wait(0.28); this.fire(() => valve(i)); yield* this.wait(stay); }
    if (dug) {      // the sand in front of the wheel: two armfuls, thrown out to the side
      const p = [c[0] + fx * 0.60 * k, 0, c[2] + fz * 0.60 * k]; p[1] = this.floor(p[0], p[2], c[1] + 0.4) + 0.04; yield* this.bring(this.beside0({ x: p[0], z: p[2], fx, fz }, e, 0.60), 4.1); const out = mul(L, e), at = (u, y, o) => () => add(add(add(p, [fx, 0, fz], u), [0, y, 0]), out, o);
      for (let n = 0; n < 2; n++) { this.touch(0, at(0.13 * (e > 0 ? 1 : -1), 0.0, -0.05), 0.22); this.touch(1, at(-0.13 * (e > 0 ? 1 : -1), 0.0, -0.05), 0.22); yield* this.wait(0.24); this.fire(() => { this.noise('dig', 0.55, p); scoop(this.fx, p, out); }); this.pull = 0.3; this.touch(0, at(0.12, 0.30, 0.34), 0.20); this.touch(1, at(-0.12, 0.30, 0.34), 0.20); yield* this.wait(0.22); this.pull = 0; }
      if (i === 2 || i === 1) this.change(() => dug(i >> 1));
    }
    this.rest(0, 0.3); this.rest(1, 0.3);
  }
};
/** The spare wheel, for one that has burst: he winds the jack up under her, slackens the nuts, pulls the old wheel off and rolls it round to the back, comes with the other one, and all of it again backwards. i: which wheel. jack(u): how far she is up, 0 to 1. take(m): how far that wheel is off its hub, m. */
Crew.prototype.spare = function* ({ i, jack, take, k = 1 }) {
  yield* this.leave(); const T = this.truck, W = T.wheel[i], e = W.side, l = Math.hypot(T.R[2], T.R[8]), fx = T.R[2] / l, fz = T.R[8] / l, L = [...T.toWorld([1, 0, 0])], F = [fx, 0, fz], c = [...W.c], hub = (out, f, y) => () => add(add(add(c, L, out * e), F, f * k), [0, y, 0]), s = e * k > 0 ? 1 : 0, clink = (a) => this.fire(() => this.noise('clank', a, c));
  yield* this.bring(this.beside0({ x: c[0], z: c[2], fx, fz }, e, 0.68, 0.10 * k), 4.1); this.lean = 0.02 * e;
  const wind = function* (n, from, to) { for (let j = 0; j < n; j++) { this.touch(s, hub(0.20, 0.42, 0.02), 0.20); this.touch(1 - s, hub(0.22, 0.30, 0.06), 0.24); yield* this.wait(0.24); this.touch(s, hub(0.20, 0.42, -0.24), 0.22); clink(0.16); const u = from + (to - from) * (j + 1) / n; this.fire(() => jack(u)); yield* this.wait(0.24); } }, nuts = function* (n) { for (let j = 0; j < n; j++) { const a = j * 2.513, x = 0.07 * Math.cos(a), y = 0.07 * Math.sin(a); this.touch(s, hub(0.13, x + 0.16, y + 0.05), 0.18); this.touch(1 - s, hub(0.15, x - 0.10, y - 0.05), 0.18); yield* this.wait(0.20); clink(0.10); this.touch(s, hub(0.13, x + 0.05, y - 0.14), 0.18); this.touch(1 - s, hub(0.15, x - 0.03, y + 0.12), 0.18); yield* this.wait(0.18); } };      // the jack under the axle beside the wheel, and its handle; a wheel brace, held at both ends, from nut to nut
  const grab = (m) => { this.touch(s, hub(0.14 + m, 0.42, 0.02), 0.22); this.touch(1 - s, hub(0.14 + m, -0.42, 0.02), 0.22); };
  yield* nuts.call(this, 5); yield* wind.call(this, 8, 0, 1); yield* nuts.call(this, 5); grab(0); yield* this.wait(0.24); this.pull = 0.25; grab(0.30); this.fire(() => take(0.30)); yield* this.wait(0.40); this.pull = 0; clink(0.3); this.fire(() => this.noise('tyre', 0.5, c)); grab(0.34); yield* this.wait(1.1);
  grab(0.30); yield* this.wait(0.40); this.fire(() => this.noise('tyre', 0.35, c)); grab(0); this.fire(() => take(0)); yield* this.wait(0.42); clink(0.35); yield* nuts.call(this, 6); yield* wind.call(this, 3, 1, 1); clink(0.4); yield* nuts.call(this, 5); this.lean = 0; this.rest(0, 0.3); this.rest(1, 0.3); yield* this.wait(0.2);
};
/** Rubber that smokes: thin and grey (linear). */
const SMOKE = [0.23, 0.215, 0.21];
/** An armful of dry sand. */
const scoop = (fx, p, out) => { for (let i = 0; i < 16; i++) { const a = Math.random() - 0.5, v = 0.7 + 1.3 * Math.random(), g = 0.8 + 0.4 * Math.random(); fx.clod.add({ x: p[0] + 0.2 * a, y: p[1] + 0.06, z: p[2] + 0.2 * (Math.random() - 0.5), vx: out[0] * v + a, vy: 0.8 + 1.1 * Math.random(), vz: out[2] * v + a, sz: 0.006 + 0.020 * Math.random() ** 2, life: 1.1, r: 0.46 * g, g: 0.33 * g, b: 0.215 * g }); } };

export class Air {
  /** As in main.js: S, world, truck, crew, dust, job, say, chat, noise. wall: () => whether she stands before a wall that is too high for her; there the cable helps, not the air. */
  constructor(o) { Object.assign(this, o); this.dial(); this.spots = PLACES.map(([id, way, u, lead, to, text = FAST]) => { const L = this.world.lines[way], i = L ? Math.min(L.n, Math.round(u / L.step)) : 0; return { id, lead, to, text, s: L ? L.S[i] : way[0], d: L ? L.D[i] : way[1] }; }); this.reset(); }
  reset() { this.quiet(); this.job0 = null; this.open = [-1, -1, -1, -1]; this.want = this.show = this.bent = 0; this.said = {}; this.far = this.wade = this.still = 0; this.T = 0; this.used = 0; this.calm = this.look = this.rim = 0; this.spot = null; whole(this.truck, 0); this.puts = this.truck.puts; }
  quiet() { if (this.job0) this.noise('air', 0); }
  /** Down in the bed of the river? There sand is deep sand, also where a wheel has dug down to the firm or hangs in the air. */
  bed() { const p = this.truck.p; return p[0] < 480 && beyond(p[0], -p[2]) < -1; }
  /** On how many wheels she stands in deep sand, and how deep they have dug themselves in, m. */
  sand() { const b = this.bed(); let n = 0; for (const W of this.truck.wheel) if (W.g.sand > 0.35 && (b || (W.contact && W.g.soft > 0.06))) n++; return n; }
  /** Whether there is more deep sand on the next sixty metres, the way she looks: then the tyres stay soft. */
  sandy() { const t = this.truck, s = t.p[0], d = -t.p[2]; for (let a = 8; a < 64; a += 7) { const p = s + t.R[2] * a, q = d - t.R[8] * a; if (Math.abs(q) < 72 && p > 2 && p < this.world.len - 2 && loose(this.world, p, q)) return true; } return false; }
  hole() { const w = this.world; let e = 0; for (const W of this.truck.wheel) e = Math.max(e, w.bil(w.h0, W.c[0], -W.c[2]) - w.bil(w.h, W.c[0], -W.c[2])); return e; }
  /** The wheel that has lost its tyre, and how many spare ones are left. What has come off her on the way (loose.js) is no spare any more. */
  get gone() { return this.truck.flats ? this.truck.wheel.find((W) => W.gone) : null; }
  get spares() { let n = SPARES - this.used; for (const p of this.crew.model?.pieces || []) if (p.gone && p.what === 'spare wheel') n--; return Math.max(0, n); }
  /** Rock or mud ahead of her, for which soft tyres are better, and whose trial is still to be done; or the dry river near by, not crossed yet. */
  soon(s, d) { const { S, truck: t } = this, todo = (id) => S.free || !(id in S.score); return this.spots.some((q) => q.to > 0 && todo(OF[q.id]) && (q.s - s) * t.R[2] - (q.d - d) * t.R[8] > 0 && Math.hypot(q.s - s, q.d - d) < 90) || (todo('river') && !S.free && s < 300 && Math.hypot(s - 217, d + 6) < 85); }
  /** What [U] would do just now: 'wheel' (one is gone), 'out', 'in', 'dig' (on soft tyres already), or '' for nothing. */
  what() { const t = this.truck; return t.track ? '' : t.flats ? (this.spares ? 'wheel' : '') : t.let > 0.5 && this.wall?.() ? 'in' : this.bed() || this.sand() > 1 ? (t.let < 0.85 ? 'out' : this.hole() > 0.05 || this.still > 1 ? 'dig' : '') : t.let > 0.5 ? 'in' : 'out'; }
  /** For the screen: a key and what it does, when it helps. stuck: her wheels only spin. */
  hint(stuck) { const { S } = this, w = this.want ? '' : this.what(), n = this.sand() > 1; if (this.truck.flats && !this.busy) return w ? [['U', `Change the ${NAME[this.gone.i]} wheel`]] : [['R', 'Hold, and the crew brings a wheel']]; return !w || this.busy || this.wall?.() ? [] : stuck && n ? [['U', w === 'dig' ? 'Dig the wheels out' : 'Let some air out']] : !stuck && w === 'out' && (this.near || this.spot?.to > 0) && !(this.truck.let > 0.5) ? [['U', 'Let some air out']] : !stuck && w === 'in' && (this.truck.hot > HEAT.WARM - 10 || ((S.said.has('firm') || this.spot?.to < 0) && !this.soon(this.truck.p[0], -this.truck.p[2]))) && Math.abs(this.truck.speed) < 6 ? [['U', 'Pump the tyres up']] : []; }
  get busy() { return this.job0 && this.job0 === this.S.job; }

  /** A slope out of the holes she has dug, before the ladders go down: over the edge of a deep one no tyre gets on to them. */
  free() { const t = this.truck, k = t.gear < 0 ? -1 : 1, l = Math.hypot(t.R[2], t.R[8]), fx = t.R[2] / l * k, fz = t.R[8] / l * k; if (t.track || this.sand() < 2 || this.hole() < 0.05) return; for (const a of [0, 2]) clear(this.world, t.wheel[a].c, t.wheel[a + 1].c, fx, fz); for (const W of t.wheel) { const p = [W.c[0] + fx * 0.6, this.world.height(W.c[0] + fx * 0.6, W.c[2] + fz * 0.6), W.c[2] + fz * 0.6]; scoop(this.crew.fx, p, [t.R[0] * W.side, 0, t.R[6] * W.side]); } this.noise('dig', 0.6, [...t.p]); }

  // ---------- the key ----------
  key() {
    const { truck: t, S } = this; if (t.track) return this.say('No air to let out: she runs on belts.', 3); if (Math.abs(t.speed) > 0.5) { this.want = 9; return this.say('Stop, and your co-driver sees to the tyres.', 3); }      // it is not forgotten: as soon as she stands it begins
    this.want = 0; const w = this.what(); if (!w) return this.say(t.flats ? 'No spare wheel left. Hold [R], and the support crew brings one.' : 'Not in the sand: on hard tyres she would sink at once. Pump them up on firm ground.', 5); if (w === 'wheel') return this.change(this.gone); const to = w === 'in' ? 0 : 1, from = t.let || 0, deep = this.sand() > 1 && this.hole() > 0.035, k = t.gear < 0 ? -1 : 1, l = Math.hypot(t.R[2], t.R[8]);
    this.from = from; this.to = to; this.open.fill(-1); const D = this.D = w === 'in' ? IN : OUT, valve = w === 'dig' ? null : (i) => { this.open[i] = this.T; const n = this.open.filter((v) => v >= 0).length; this.noise('air', w === 'in' ? 0.8 : 1, [...t.wheel[i].c], { up: w === 'in' ? 1 : 0, s: D + (n < 4 ? 1.4 : 0) }); }, dug = deep || w === 'dig' ? (a) => clear(this.world, t.wheel[2 * a].c, t.wheel[2 * a + 1].c, t.R[2] / l * k, t.R[8] / l * k) : null;
    const secs = this.crew.start('valves', { valve, dug, stay: w === 'in' ? 1.35 : 0.15, k }) + (dug ? 0.2 : w === 'in' ? 0.3 : 0.9); this.job(w === 'dig' ? 'Your co-driver is digging the wheels out' : w === 'in' ? 'Pumping the tyres up' : `Letting the tyres down${dug ? ', and digging the wheels out' : ''}`, secs, () => this.done(w), 'air'); this.job0 = S.job; Object.assign(S.job, { again: () => { S.job = null; this.stop(); }, quit: () => this.stop() });
  }
  /** It stays at what it is. */
  stop() { this.quiet(); this.job0 = null; const W = this.gone; if (W) { W.up = W.off = 0; return this.say('Your co-driver comes back in. That wheel still has to be changed: [U].', 4); } this.say(`Your co-driver comes back in. The tyres are at ${bar(this.truck.let)} now.`, 4); }
  done(w) { this.quiet(); this.job0 = null; if (w !== 'dig') this.truck.let = this.to; if (w === 'in') this.truck.told = this.said.rim = 0; this.said.sink = this.said.stuck = 0; this.still = 0; this.say(w === 'in' ? `Tyres hard again, ${bar(0)}.` : this.sand() > 1 ? 'Now gently on, and keep her rolling.' : w === 'dig' ? 'The wheels are free.' : `Tyres at ${bar(1)}. She holds better on sand, mud and rock now. But not above 35 with them: they get hot.`, 6); }

  /** The convoy does the same at the top of the bank: one hears it, and somebody who still drives on hard tyres gets a hint. */
  watch(column) { if (column) column.hiss = (t, s) => { const far = Math.hypot(t.p[0] - this.truck.p[0], t.p[2] - this.truck.p[2]); if (far < 70 && !this.busy) this.noise('air', 0.9, [...t.p], { up: 0, s }); if (far < 120 && !(this.truck.let > 0.5) && !this.truck.track && !this.said.seen) { this.said.seen = 1; this.chat('See that? They let air out of their tyres before the sand.', 5); } }; }

  // ---------- all the time ----------
  /** Every picture while one plays. */
  step(dt) {
    const { S, truck: t, world: w } = this, v = Math.abs(t.speed); this.T += dt; if (this.job0 && S.job !== this.job0) { this.quiet(); this.job0 = null; }      // whoever set her down somewhere else has ended it
    if (t.puts !== this.puts) { this.puts = t.puts; if (t.flats) { whole(t); this.used = Math.max(0, this.used - 1); } }      // set down somewhere: then the support crew has seen to her wheels as well
    if (this.busy && t.flats) { const W = this.gone, e = 1 - Math.exp(-7 * dt); if (W) { W.up = Math.max(0.001, W.up + ((W.lift || 0) - W.up) * e); W.off = (W.off || 0) + ((W.away || 0) - (W.off || 0)) * e; } } else if (this.busy) { let p = 0; for (const o of this.open) if (o >= 0) p += clamp((this.T - o) / this.D, 0, 1) / 4; t.let = lerp(this.from, this.to, p); this.show = 1.6; } else this.show = Math.max(0, this.show - dt); this.draw(); if (t.track) return;
    if (this.want > 0 && S.mode === 'drive') { this.want -= dt; if (v < 0.35 && !S.job) this.key(); }
    const n = this.sand(), mud = !n && t.wheel.filter((W) => W.contact && W.g.black > 0.5 && W.g.soft > 0.02).length > 1, s = t.p[0], d = -t.p[2], say = (id, text, secs, big) => { if (this.said[id]) return; this.said[id] = 1; this.say(text, secs, big); }; if (S.mode !== 'drive') return;
    // on the cable at one of the two walls, and it does not get her up: soft tyres give way there where hard ones roll
    this.hang = t.lineSet && !t.lineSet.own && t.let > 0.5 && S.wind.run > 0 && v < 0.06 && (w.steps || []).some((q) => q.bars && Math.hypot(t.p[0] - q.x, t.p[2] - q.z) < 6) ? (this.hang || 0) + dt : 0; if (this.hang > 6 && !(S.sayT > 0)) { this.hang = -20; this.say('She hangs. [Q] unhooks. Then [U] pumps the tyres up, and once more on the cable: on hard ones she comes up.', 7); }
    // before the sand: some three seconds ahead, the way she goes
    this.near = !n && t.let < 0.5 && (this.fresh = (this.fresh || 0) - dt) > 0; if (!n && t.let < 0.5) for (const a of [6, 6 + 1.6 * v, 9 + 3.4 * v]) { const l = Math.hypot(t.v[0], t.v[2]), [x, y] = l > 1 ? [t.v[0] / l, -t.v[2] / l] : [t.R[2], -t.R[8]], p = s + x * a, q = d + y * a; if (Math.abs(q) > 72 || p < 2 || p > w.len - 2) continue; if (loose(w, p, q) && loose(w, p + 3 * x, q + 3 * y) && (s < 480 || deep(w, s, d, a))) { this.near = true; this.fresh = 1.5; if (v > 1.5 && !S.task && !S.said.has('ahead') && !(S.big && S.sayT > 0)) { S.said.add('ahead'); this.far = 0; this.say(s < 480 ? 'Sixty metres of sand. Let some air out first: stop, and press [U].' : 'Soft sand by the lake. Hard tyres dig in there: [U] lets some air out.', 6, true); } break; } }
    if (n || mud) { if (t.let > 0.5) this.wade += v * dt; this.far = 0; } else { this.far += v * dt; if (this.far > 60 && !this.near) { this.wade = this.said.sink = this.said.stuck = this.said.hedge = 0; S.said.delete('ahead'); } }      // far: m on firm ground since, wade: m through sand before that
    // she sinks
    this.still = n > 1 && v < 0.3 && t.wheelSlip > 0.6 ? this.still + dt : v > 1 || !n ? 0 : this.still; if (n > 1 && !S.job && !this.want && !t.lineSet && !(w.steps || []).some((q) => Math.hypot(t.p[0] - q.x, t.p[2] - q.z) < 8)) { if (t.hedge > 0.3 && v < 1 && t.input.throttle > 0.3) say('hedge', 'The hedge holds her. Back out.', 4); else if (t.let < 0.5 && v < 2 && t.input.throttle > 0.3) say('sink', 'She sinks in on hard tyres. Off the gas, and press [U]: air out, and she gets dug free.', 7, true); else if (this.still > 2.2) say('stuck', t.let < 0.5 ? 'Off the gas. [U] lets the air out and digs her free, [B] lays the ladders.' : 'Off the gas. [U] digs the wheels out, [B] lays the ladders.', 6); }
    // and firm ground again, and no rock or mud ahead, for which they had better stay soft
    if (n || mud) S.said.delete('firm'); else if (t.let > 0.5 && this.wade > 8 && this.far > 22 && !this.sandy() && !S.task && !S.job && !(S.sayT > 0) && !S.said.has('firm') && !this.soon(s, d)) { S.said.add('firm'); this.say('Firm ground again. Stop, and [U] pumps the tyres up.', 6); }
    this.ahead(dt, v); this.warm(dt, v);
  }
  /** What is ahead of her, three seconds away: sand, black soil and rock are better on soft tyres, a fast stretch on hard ones. One short line for each place, once, and never two in a row. */
  ahead(dt, v) {
    const { S, truck: t } = this; this.calm -= dt; if ((this.look -= dt) > 0) return; this.look = 0.2; const s = t.p[0], d = -t.p[2], fs = t.R[2], fd = -t.R[8], soft = t.let > 0.5; this.spot = null;
    for (const q of this.spots) { const x = q.s - s, y = q.d - d, far = Math.hypot(x, y); if (far > q.lead + (/Stop/.test(q.text) ? 4.5 : 1.5) * v || soft === (q.to > 0) || (!S.free && OF[q.id] in S.score) || (x * fs + y * fd) < 0.7 * far) continue; this.spot = q; if (far > Math.max(9, 1.2 * v) && v > 1.5 && q.text && this.calm < 0 && !S.task && !S.job && !(S.sayT > 0) && !S.said.has('air' + q.id)) { S.said.add('air' + q.id); this.calm = 15; this.say(q.text, 6); } }
  }
  /** Soft tyres knead themselves hot on firm ground, the faster the more. Your co-driver says so long before one goes. */
  warm(dt, v) {
    const t = this.truck, gone = wear(t, dt), now = t.hot || HEAT.air; for (const { W, why } of gone) this.burst(W, why); if (t.flats) return this.limp(dt, v); if (!(t.let > 0)) return; if (now < HEAT.WARM - 14) this.said.warm = this.said.smoke = 0;
    const wait = this.S.big && this.S.sayT > 0 && t.left > 9; if (alarm(t) && !this.said.warm && !wait) { this.said.warm = 1; this.say('Slowly on soft tyres: they are getting hot. Below 35 they cool down, or stop, and [U] pumps them up.', 6); } else if (now > HEAT.HOT && !this.said.smoke && !wait) { this.said.smoke = 1; this.say('That smell is rubber. Slower, or a tyre goes!', 5); }      // wait: the points of a trial are read first, if there is time for it
    if ((t.told && !this.said.rim && v > 3) || (!wait && t.folds > 0.6 && v > 9.5 && !(this.T < (this.bent || 0)))) { this.bent = this.T + 14; this.said.rim = 1; t.told ||= dt; this.say('The outer tyre folds under. Slower into the bends, or it comes off its rim.', 5); }
    if (now > HEAT.HOT - 4 && this.dust) for (const W of t.wheel) { const k = smooth(HEAT.HOT - 4, HEAT.BURST, W.hot), c = W.c; if (!k || !W.contact || Math.random() > 26 * dt * (0.35 + 0.65 * k) * (0.12 + 0.88 * smooth(1, 9, v))) continue; const a = Math.random(), b = Math.random() - 0.5; this.dust.add(c[0] - t.v[0] * dt * a, c[1] - 0.25 + 0.4 * a, c[2] - t.v[2] * dt * a, t.v[0] * 0.55 + b, 0.7 + 0.8 * a, t.v[2] * 0.55 - b, 0.26, SMOKE, 0.13 + 0.17 * k, c[1] - 0.4, 1.2 + 0.8 * a, 1.6); }
  }
  /** It goes: a bang and rags of rubber, or a rush of air when the bead leaves the rim. */
  burst(W, why) {
    const { truck: t } = this, c = [...W.c]; this.noise('burst', why === 'heat' ? 1 : 0.6, c, { rim: why === 'heat' ? 0 : 1 }); t.hurt(why === 'heat' ? 3 : 2); this.said.warm = this.said.smoke = this.said.rim = t.told = this.rim = 0; this.say(`The ${NAME[W.i]} tyre ${why === 'heat' ? 'has burst' : 'has come off its rim'}. Brake gently, stop, and [U] changes the wheel.`, 8, true);
    const f = this.crew.fx.clod, n = why === 'heat' ? 26 : 8; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = 1 + 3 * Math.random(); f.add({ x: c[0], y: c[1] - 0.15, z: c[2], vx: t.v[0] * 0.6 + u * Math.cos(a), vy: 0.6 + 2.6 * Math.random(), vz: t.v[2] * 0.6 + u * Math.sin(a), sz: 0.012 + 0.030 * Math.random() ** 2, life: 1.6, r: 0.035, g: 0.033, b: 0.031 }); } for (let i = 0; i < 6; i++) this.dust?.add(c[0], c[1] - 0.2, c[2], t.v[0] * 0.4 + Math.random() - 0.5, 0.7, t.v[2] * 0.4 + Math.random() - 0.5, 0.45, [0.42, 0.38, 0.33], 0.34, c[1] - 0.4, 1.9, 1.5);
  }
  /** On the rim: the rag of the tyre slaps the ground once a turn, the rim cuts a groove, and that wears her down. */
  limp(dt, v) {
    const { truck: t, world: w } = this; for (const W of t.wheel) { if (!W.gone || W.up || !W.contact || v < 0.8) continue; const n = Math.floor(W.rot / 6.283); if (n !== W.turn) { W.turn = n; if (v > 1.2) this.noise('flap', clamp(0.25 + v / 16, 0, 1), [...W.c]); if (W.g.deck === 0 && !W.g.fixed && !(W.g.rock > 0.5)) w.deform(W.g.s, W.g.d, 0.010, 0.006, 0.12); }
      t.scrape = Math.max(t.scrape, (W.g.rock > 0.5 ? 0.5 : 0.12) * smooth(1, 7, v)); if (v > 3) t.hurt(0.35 * dt * (v / 5)); this.rim += v * dt; }
    if (this.rim > 60 && !this.busy) { this.rim = 0; this.say(this.spares ? 'She runs on the rim. Stop, and [U] changes the wheel.' : 'She runs on the rim, and there is no spare left. Hold [R], and the support crew brings one.', 5); }
  }
  /** Your co-driver changes that wheel. Its corner comes up on the jack, the old one off, the spare on. The clock runs on. */
  change(W) {
    const t = this.truck, n = this.spares; W.lift = W.away = W.off = 0; W.up = 0.001; const secs = this.crew.start('spare', { i: W.i, k: t.gear < 0 ? -1 : 1, jack: (u) => { W.lift = u; }, take: (m) => { W.away = m; } }) + 0.3;
    this.job(`Your co-driver is changing the ${NAME[W.i]} wheel`, secs, () => { this.job0 = null; this.used++; W.gone = W.up = W.off = W.lift = W.away = 0; W.hot = HEAT.air; t.flats = t.wheel.filter((q) => q.gone).length; for (const q of t.wheel) q.peel = q.fold = 0; t.told = 0; this.said = {}; this.say(t.flats ? 'That one is done. [U] for the next.' : `The spare is on, ${bar(t.let || 0)} like the others. ${n > 1 ? 'One more is left.' : 'That was the last one.'}`, 5); }, 'air'); this.job0 = this.S.job; Object.assign(this.S.job, { again: () => { this.S.job = null; this.stop(); }, quit: () => this.stop() });
  }

  // ---------- the gauge ----------
  dial() {
    const css = document.createElement('style'), at = (p, r) => { const a = Math.PI * (1 - p / 3); return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 - r * Math.sin(a)).toFixed(1)}`; }, arc = (a, b, c, w = 5) => `<path d="M${at(a, 41)}A41 41 0 0 1 ${at(b, 41)}" stroke="${c}" stroke-width="${w}"/>`; css.textContent = '#bar { position: absolute; left: clamp(.8rem, 2.4vw, 1.7rem); bottom: calc(clamp(.8rem, 2.4vw, 1.7rem) + 7rem); display: grid; justify-items: center; width: 6.4rem; padding: .5rem .5rem .45rem; border-radius: 3.2rem 3.2rem .6rem .6rem; background: radial-gradient(circle at 50% 60%, rgb(40 36 26 / .82), rgb(12 11 8 / .86)); box-shadow: 0 0 0 2px rgb(244 233 210 / .34); } #bar[hidden] { display: none; } #bar svg { width: 100%; } #bar b { font: 700 1.05rem/1 var(--slab); font-variant-numeric: tabular-nums; margin-top: -.15rem; } #bar small { font: 600 .74rem/1.1 var(--slab); font-variant-numeric: tabular-nums; margin-top: .22rem; text-align: center; color: #e2aa52; } #bar small:empty { display: none; } #bar.hot small { color: #ff7a55; } #bar { transition: opacity .4s; } #bar.calm { opacity: .55; } #helpU.lit kbd { background: var(--sand); color: #221d14; box-shadow: none; }'; document.head.append(css);
    const E = this.el = document.createElement('div'); E.id = 'bar'; E.hidden = true; E.innerHTML = `<svg viewBox="0 1 100 55" fill="none" stroke-linecap="butt">${arc(0, 3, 'rgb(244 233 210 / .28)', 2)}<path id="barT" d="M${at(0, 47)}A47 47 0 0 1 ${at(3, 47)}" pathLength="100" stroke-dasharray="0 200" stroke="#e2aa52" stroke-width="4"/>${arc(0.78, 1.02, '#e2aa52')}${arc(2.08, 2.32, '#f4e9d2')}<path d="${[0, 0.5, 1, 1.5, 2, 2.5, 3].map((p) => `M${at(p, 36)}L${at(p, 31)}`).join('')}" stroke="#f4e9d2" stroke-opacity=".7" stroke-width="1.6"/><path id="barN" d="M50 50L14 50" stroke="#d4482c" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="4.5" fill="#f4e9d2"/></svg><b></b><small></small>`; document.getElementById('dash').before(E); this.needle = E.querySelector('#barN'); this.text = E.querySelector('b'); this.heat = E.querySelector('#barT'); this.note = E.querySelector('small');
  }
  /** The needle: how much air is in them; as long as that is little she shows it, quietly. The outer arc and the line below: how hot they are, once that matters, up to where one bursts; or which one is gone. */
  draw() {
    const t = this.truck, warm = !t.track && t.let > 0 && t.hot > HEAT.WARM - 14, news = this.show > 0 || warm || t.flats > 0, on = news || t.let > 0.3; if (this.el.hidden === on) this.el.hidden = !on; if (!on) return; if (this.quietly === news) this.el.classList.toggle('calm', this.quietly = !news); const p = lerp(HARD, SOFT, t.let || 0), hot = Math.round(t.hot || 0), id = `${p.toFixed(2)} ${warm ? hot : ''} ${this.gone?.i ?? ''} ${this.spares}`; if (id === this.id) return; this.id = id;
    this.needle.setAttribute('transform', `rotate(${(p / 3 * 180).toFixed(1)} 50 50)`); this.text.textContent = bar(t.let || 0); const k = warm ? clamp((hot - HEAT.air) / (HEAT.BURST - HEAT.air), 0, 1) : 0; this.heat.setAttribute('stroke-dasharray', `${(100 * k).toFixed(1)} 200`); this.heat.setAttribute('stroke', hot > HEAT.HOT ? '#ff5a30' : '#e2aa52'); this.el.classList.toggle('hot', hot > HEAT.HOT || t.flats > 0);
    this.note.textContent = t.flats ? `${NAME[this.gone.i][0].toUpperCase()}${NAME[this.gone.i].slice(1)} is flat, ${this.spares || 'no'} spare${this.spares === 1 ? '' : 's'}` : warm ? `${Math.min(hot, 119)} °C, bursts at 120` : '';
  }
}
/** The same by the lake, a m further on. Whoever is on the way there keeps to its bends: beside it all is soft, on it only the dune. */
const deep = (w, s, d, a) => { const q = w.on(s, d, 9), L = w.lines.west; if (!q) return true; const i = Math.min(L.n, Math.round((q.u + a) / L.step)); return loose(w, L.S[i] - L.TD[i] * q.v, L.D[i] + L.TS[i] * q.v); };
/** Whether the sand lies deep there. */
const loose = (w, s, d) => beyond(s, d) < 1 && s < 480 ? w.bil(w.soft, s, d) > 0.12 : s > 480 && w.bil(w.sand, s, d) > 128 && w.bil(w.soft, s, d) > 0.06;
