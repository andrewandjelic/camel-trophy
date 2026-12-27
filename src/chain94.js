/* On the long one. The two red lamps she has followed up through the storm do not take the last bend: the Dutch drive straight on over the rim, and there they hang, by a bush one metre high. Her cable goes on to their tail, and then she begins to slide as well, until a bump from behind says that somebody has hooked on to her. From there on a horn leads: short, short, LONG, and on the long one everybody pulls at once: she, the French behind her, a One Ten behind those, and a line of lamps in the white.
 * What the hands do: [Q] for the cable, then [S] on the long note and off it when it ends. Whoever does nothing at all sees the others do it, in some forty seconds. Nobody rolls, nobody falls: the Dutch are on a line (tug.js), and a hand nobody sees keeps her this side of the rim.
 * One line for all of them, in metres of the road: up to TURN it is the road itself, from there it goes straight on where the road bends away. All numbers were looked for without a browser (tools/test_chain.mjs), with five vehicles and six kinds of hands.
 *   const chain = new Chain94(C)      C: the Climb, with what climb.js and main.js hand it. reset(); at(u): she has been set down at metre u; takes(): the lamps go straight on (ned94.js calls it at metre 440); tick(h) every step of the physics before hers; step(dt) once a picture; key(code); offer()
 *   chain.busy: from the drop until they are up; chain.clear: the hairpin is free; chain.done; chain.beat: 0 to 1, how loud the horn is just now, for whoever wants to move with it
 * How it looks, bush, straps and flares, is in rim94.js. That it was the Dutch, that a horn gave the beat, and every force in here: ASSUMED. That a bush one metre high kept a car from a fall of 300 metres is true (docs/1994.md). */
import { clamp, lerp, smooth } from './world.js'; import { place } from './andes.js'; import { Tug, way, road } from './tug.js'; import { Rim } from './rim94.js';
/** Metres of that line. TURN: where it leaves the road. RIM: the edge. HANG: where the middle of the Dutch truck comes to hang. HOME: from there it stands on its own wheels again. NEAR, FAR: between these [Q] sends the cable. PAST: whoever is up there has driven past them. */
export const TURN = 430, RIM = TURN + 23.5, HANG = TURN + 31, HOME = TURN + 17.5, FROM = 424, TO = 446; const PAST = 478, GIVEN = 475, BUMPER = 2.25;
/** The beat, s. A bar has six beats of TICK: the long note begins on the first and lasts LONG, the two short ones are the fifth and the sixth, so that the hand knows when the next one comes. In the beginning they take their time, and they get quicker as it goes well. */
export const TICK = 0.42, SHORT = 0.18, LONG = 1.34; const TICKS = 6, bar = (n) => TICKS * lerp(TICK, 0.385, clamp(n / 7, 0, 1));
/** How hard the others pull at her tail, N, from which note on: the French, then the One Ten as well, and in the end everybody. EARLY: whoever pulls for so long in the pause, s, has jerked the strap slack, and the others come in SLACK seconds late. After note LAST they pull harder with every note, by MORE: nobody hangs there for ever. TRUE: whoever comes in within so many seconds of the note is in time, and the whole chain moves as one: STRONG. */
const PULL = [[0, 12500], [3, 19000], [8, 25000]], EARLY = 0.5, SLACK = 0.45, TRUE = 0.30, STRONG = 1.12, LAST = 8, MORE = 2500;
const RACE = 1.0, CALM = 0.5, FREE = 8, ROOTS = 6, APART = 6.6;      // RACE: s for which wheels may spin until the snow under them is polished, CALM: s until it is snow again. FREE: so many notes cost nothing, from then on a root goes with each. APART: m from the middle of one truck to that of the next on the strap
const said = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const CHAIN = {
  id: 'chain', name: 'On the long one', from: 434, behind: 15, pays: true, clock: false, ready: () => false,
  brief: '[Q]: the cable to their tail. Then listen: short, short, LONG. On the long one pull: [S].',
  begin() {}, step: (C) => (C.chain.up ? 'over' : C.chain.busy ? 0 : 'off'),
  points: (t) => 40 + 10 * (t.roots ?? ROOTS), count: (t) => [`${t.roots ?? ROOTS} of ${ROOTS} roots`],
  tells: (t) => (t.roots === ROOTS ? 'All six roots. The bush can stay' : t.roots ? `They are up, on ${said[t.roots]} of six roots` : 'They are up. The bush is not'),
  /** Set down before it by the crew. */
  stands: (C, m) => C.chain.again(m),
};
const { min, max, abs, hypot, sign, sin, cos } = Math;

export class Chain94 {
  constructor(C) {
    this.C = C; const p = place(TURN), c = cos(p.yaw), n = sin(p.yaw), L = []; for (let u = 380; u < TURN - 0.1; u += 0.5) { const q = place(u); L.push([q.s, q.d]); } for (let e = 0; e <= 50; e += 0.5) L.push([p.s + c * e, p.d + n * e]);
    this.o = { s: p.s, d: p.d, c, n }; this.line = way(L, 380); this.road = road(385, 530); this.look = C.scene || C.fx ? new Rim(C, this) : null; this.friends = null; this.reset();
  }
  /** Metre of the line at which a place lies, and how far to its left. */
  along(x, z) { const { s, d, c, n } = this.o; return TURN + (x - s) * c + (-z - d) * n; }
  aside(x, z) { const { s, d, c, n } = this.o; return (-z - d) * c - (x - s) * n; }
  spot(u, v = 0) { const { s, d, c, n } = this.o, e = u - TURN, x = s + c * e - n * v, z = -(d + n * e + c * v); return [x, this.C.world.height(x, z), z]; }

  // ---------- where it is in the story ----------
  /** now: '' nothing yet; 'falls': over the rim; 'hangs': they wait for a cable; 'ropes': your co-driver is on the way with it; 'slips': she slides as well; 'pulls': the beat; 'home': they are up and drive on; 'without': the others do it. */
  set(now) { this.now = now; this.t = 0; }
  get busy() { return !!this.now && this.now !== 'home'; }
  get up() { return this.now === 'home'; }
  /** The hairpin is free: its card may come up. */
  get clear() { return this.done || this.now === 'home'; }
  reset() { this.leave(); this.done = false; this.now = ''; this.t = 0; this.tug = null; this.n = -1; this.ph = 0; this.len = bar(0); this.jerked = false; this.early = this.race = this.calm = 0; this.good = this.beat = 0; this.on = this.was = this.held = false; this.torn = 0; this.grip = HANG; this.told = new Set(); this.cues = []; this.caught = this.late = false; this.slid = 0; this.C.world.glaze = 0; this.look?.reset(); }
  /** She has been set down at metre u, behind a black screen. Beyond the last bend the Dutch are on their way up already, and whoever has been taken to the hairpin wants the hairpin. */
  at(u) { const { C } = this, id = C.show?.id; this.reset(); this.done = u > TO || id === 'bend' || (id !== 'chain' && 'chain' in (C.S.score || {})); }
  /** The lamps are at metre 440 and do not turn. False: nothing of this happens, and they drive round the bend. */
  takes() {
    const { C } = this; if (this.done || this.now) return false; this.tug = C.lead?.give?.() || this.own(); this.tug.on(this.line, this.tug.u); this.set('falls'); this.start(); return true;
  }
  own() { const [ned] = this.C.dutch(), t = new Tug(this.C.world, this.line, ned); t.put(TO - 6, 3.8); return t; }
  start() { const { C } = this; C.run = { q: CHAIN, calm: 0, off: 0, back: 0, over: 0 }; C.again = C.due = null; C.S.task = { stage: CHAIN, t: 0, pen: 0, roots: ROOTS - this.torn }; C.S.said.add('b' + CHAIN.id); }
  /** [R], or a click in the list: they hang there again, and she stands before them. */
  again(m) { const { C } = this; this.reset(); this.tug = C.lead?.tug || this.tug || this.own(); this.tug.on(this.line, HANG); this.tug.put(HANG); this.set('hangs'); this.t = 9; this.start(); this.told.add('stop').add('hang'); C.u = C.was = FROM + 4; void m; return place(FROM + 4); }
  /** The two behind her go back to where they came from, once she cannot see them. */
  leave() { const K = this.C.caravan?.(); if (this.friends) for (const f of this.friends) { f.m.lights?.(0, 0); f.t.p[0] = 1e6; f.t.v.fill(0); f.t.still = true; f.m.update?.(f.t, 0.1); } this.friends = null; if (K && this.lent) K.lent = false; this.lent = false; }
  /** And here they come, out of the white: the French Discovery and a One Ten of the support crew, on the same line. */
  comes() {
    const { C } = this, K = C.caravan?.(); if (this.friends) return; if (K) { K.part?.(0); K.part?.(1); K.lent = this.lent = true; } const L = [...(C.mates?.() || [])].sort((a, b) => (a.t.S.kind === '110') - (b.t.S.kind === '110')); this.friends = L.slice(0, 2).map((m, i) => { const t = m.t, g = new Tug(C.world, this.line, t); t.others = []; t.still = false; t.lineSet = null; g.put((this.her ?? TURN) - 48 - 9 * i, 0); m.lights?.(1, 0); return { t, m, g, i, on: false, spin: 0 }; });
  }

  // ---------- every step of the physics, before hers ----------
  tick(h) {
    const { now } = this; if (!now) return; const { C, tug } = this, T = C.truck, i = T.input, drives = C.S.mode === 'drive'; this.her = this.along(T.p[0], T.p[2]);
    if (now === 'pulls' && drives) { this.ph += h; if (this.ph >= this.len) { this.ph -= this.len; this.note(); } for (const [k, at] of [[1, this.len - 2 * this.len / TICKS], [2, this.len - this.len / TICKS]]) if (this.ph >= at && this.ph - h < at) this.cues.push(k); }
    const long = now === 'pulls' && drives && this.n >= 0 && this.ph < LONG;
    if (now === 'slips' || now === 'pulls') this.foot(h, T, i, long); if (now !== 'home' && now !== 'without') this.guard(h, T, i, drives);
    if (long) { const at = this.ph - (this.jerked ? SLACK : 0), F = this.force() * smooth(0, 0.10, at) * (1 + 0.35 * Math.exp(-max(0, at) * 7)) * smooth(LONG, LONG - 0.12, this.ph), { c, n } = this.o; (T.extra ||= []).push({ f: [-c * F, 0, n * F], r: [0, 0.5 - T.S.cg, T.S.zR - 0.9] }); }
    if (!tug) return; if (now === 'falls' && tug.u < RIM - 0.4) tug.step(h, { want: 14 / 3.6 }); else if (now === 'home') this.off(h); else if (now === 'without') tug.step(h, { drag: 0.30, spring: tug.best + 0.10, drive: this.pulls() }); else { this.grip = now === 'falls' || now === 'hangs' || now === 'ropes' ? HANG : now === 'slips' ? HANG + 1.0 : min(this.grip, tug.best + 0.10); tug.step(h, { drag: now === 'falls' && tug.u < HANG - 3 ? 0.12 : 0.30 + 0.5 * smooth(2.2, 3.6, -tug.v), spring: this.grip }); }
  }
  /** What the others pull with on this note. */
  force() { let F = 0; for (const [k, f] of PULL) if (this.n >= k) F = f; return (F + MORE * max(0, this.n - LAST)) * (this.good ? STRONG : 1); }
  /** A new long note begins. */
  note() {
    this.n++; this.len = bar(this.n); this.cues.push(3); this.jerked = this.early > EARLY; this.early = 0; this.good = 0; this.fresh = true; if (this.n >= FREE && this.torn < ROOTS) { this.torn++; this.cues.push(4); if (this.C.S.task) this.C.S.task.roots = ROOTS - this.torn; }
  }
  /** Her driver's feet: on the long note the brakes come off by themselves, whoever drives; in the pause they hold her. She stays in reverse. */
  foot(h, T, i, long) {
    const go = i.throttle > 0.1 && T.gear < 0 && this.held; if (T.gear >= 0 && !(T.shiftT > 0) && abs(T.speed) < 1.5) T.shift(-1); if (T.gear > 0 || !this.held) i.throttle = 0; if (T.stalled) { T.stalled = false; T.rpm = 900; } T.winch.power = 0;
    if (go) i.throttle = max(i.throttle, 0.9); else if (this.now === 'pulls' && !T.track && this.len - this.ph < 0.95) T.rpm = max(T.rpm, lerp(1950, 1100, clamp((this.len - this.ph - 0.35) / 0.6, 0, 1))); if (long) { i.hand = i.hold = i.brake = 0; if (go && !this.was && this.ph < TRUE + 0.1) this.good = 1; } else if (go) { i.hand = i.hold = 0; if (this.n >= 0 || this.ph > this.len - 0.9) this.early += h; if (this.len - this.ph < TRUE - 0.05 && !this.was) this.soon = true; } else if (this.now === 'pulls') { i.hand = i.hold = 1; i.brake = 0; }
    if (long && this.soon && go) { this.good = 1; } if (!long && !go) this.soon = false; this.was = go;
    if (go && T.wheelSlip > 1) { this.race += h; this.calm = 0; } else if ((this.calm += h) > CALM) this.race = 0; this.C.world.glaze = this.now === 'slips' ? (this.slides ? 1 : 0) : this.race > RACE ? 1 : 0;
  }
  /** This side of the rim she stays, whatever anybody does. While she still rolls, the hand of your co-driver on the brake; then something that holds her nose. */
  guard(h, T, i, drives) {
    const nose = this.along(...((p) => [p[0], p[2]])(T.point([0, 0, BUMPER]))), { c, n } = this.o, v = T.v[0] * c - T.v[2] * n; if (abs(this.aside(T.p[0], T.p[2])) > 7) return;
    if (drives && v > 0.4 && nose > RIM - 12 && nose + v * v / 6.4 > RIM - 1.1) { if (v > 1.9 && !this.caught) this.caught = true; this.stops = 1; } if (this.stops) { i.throttle = 0; i.brake = 1; i.hand = 1; if (v < 0.15) this.stops = 0; }
    const e = nose - (RIM - 0.75); if (e > 0) { const F = clamp(38000 * e + 9000 * v, 0, 60000); (T.extra ||= []).push({ f: [-c * F, 0, n * F], r: [0, 0.45 - T.S.cg, BUMPER - 0.2] }); }
  }
  /** They are up: round the bend on the road, and then on ahead of her as before. */
  off(h) { const { tug, C } = this; if (tug.v < -0.05 && this.t < 3) tug.step(h, { want: 0, quick: 4.5 }); else tug.step(h, { want: this.t < 2.4 ? 0 : tug.u < 466 ? 2.8 : 5.5, quick: 1.4 }); if (tug.u > GIVEN && !this.given) { this.given = true; C.lead?.back?.('ahead', tug.u); } }
  /** Nobody helps, so the others do: in twenty seconds. */
  pulls() { const t = this.t % 2.4; return t < 1.3 ? -34000 : 0; }

  // ---------- once a picture ----------
  step(dt) {
    const { C, now } = this, { S } = C; this.look?.step(dt); if (!now) return; const T = C.truck; if (S.mode === 'cut') return; const keys = C.keys; this.held = !!(keys?.has('KeyS') || keys?.has('ArrowDown') || keys?.has('Brake') || T.input.throttle > 0.1 && T.gear < 0); this.t += dt; const once = (id) => !this.told.has(id) && !!this.told.add(id);
    if (now === 'falls') {
      if (this.tug.u > RIM - 1.9 && once('stop')) { C.call('STOP! STOP!', 2.2); this.look?.over(); } if (this.told.has('stop') && abs(this.tug.v) < 0.12 && this.tug.u > HANG - 1.5) this.set('hangs');
    } else if (now === 'hangs') { this.comes(); this.waits(dt, once); } else if (now === 'ropes') { if (!S.job && !T.lineSet) this.set('hangs'); } else if (now === 'slips') this.slip(dt, once); else if (now === 'pulls') this.heave(dt, once); else if (now === 'home') this.after(dt); else if (now === 'without') this.others(dt, once);
    if (this.caught && once('hand')) C.say('That was my hand. You are welcome.', 3); if (this.busy && now !== 'without' && C.u > PAST && this.her < RIM - 4) { this.set('without'); C.run = null; S.task = null; if (T.lineSet) C.off(); if (once('past')) C.say('Right. Somebody else stops. Of course they do.', 4); }
    if (['slips', 'pulls'].includes(this.now) && !T.lineSet) { this.set('hangs'); this.C.world.glaze = 0; } this.follow(dt); this.sounds(); this.lamps(dt); if (this.now) this.view(dt);
  }
  waits(dt, once) {
    const { C } = this; if (this.t > 1.0 && once('hang')) C.radio?.('ned-hang', 3.4); if (this.t > 2.4 && once('card')) C.brief(CHAIN); void dt;
  }
  /** Whether the cable gets there from where she stands. */
  reaches() { const { her } = this, T = this.C.truck, { c, n } = this.o; return her > FROM - 1.5 && her < TO + 2 && abs(this.aside(T.p[0], T.p[2])) < 4.5 && T.R[2] * c - T.R[8] * n > 0.5; }
  /** [Q]: your co-driver runs to the rim with the hook and lets it down to them. */
  rope() {
    const { C, tug } = this, T = C.truck; if (this.now !== 'hangs') return; if (abs(T.speed) > 0.5) return C.say('Stop first.', 2); if (!this.reaches()) return C.say(this.her > TO + 2 ? 'Back a little. We are nearly over ourselves.' : 'Closer first. The cable is not that long.', 3.5);
    const ned = tug.T, r = [0, 0.55 - ned.S.cg, ned.S.zR - 0.85], w = this.crewed(); C.job('Your co-driver is letting the hook down to them', w, () => this.hooked(ned, r), 'hook'); this.set('ropes');
  }
  crewed() { const { C } = this, crew = C.crew; if (!crew?.start) return 5; const [x, , z] = this.spot(RIM - 0.9, 0.5); return crew.start('cable', { t: { x, z, r: 0.05, grip: 0.3, anchor: 1, set: 1 } }); }
  hooked(ned, r) { const { C } = this, T = C.truck; T.hook({ truck: ned, r }, 1); C.noise('clank', 1, ned.point(r)); T.lock = !T.track; T.low = !T.track; C.S.lever = 0; this.held = false; this.tug.best = this.tug.u; this.set('slips'); this.from = this.her; this.slides = false; this.comes(); }
  /** The bush gives, and the snow under her too: a metre towards the rim. Then somebody hooks on behind her. */
  slip(dt, once) {
    const { C } = this, F = this.friends?.[0]; if (this.t > 0.7 && once('slip')) { this.slides = true; this.look?.gives(1); C.call('Now we are the ones who slide!', 2.4); } if (this.slides && (this.her - this.from > 1.0 || this.t > 2.6)) this.slides = false; if ((!F || F.hit) && !this.slides && this.t > 1.6 && once('bump')) { C.radio?.('fra-hold', 2.2); this.next = this.t + 1.7; } if (this.told.has('bump') && this.t > this.next && (!F || F.on)) { this.set('pulls'); this.n = -1; this.len = bar(0); this.ph = this.len - 3 * this.len / TICKS; this.early = 0; } void dt;
  }
  heave(dt, once) {
    const { C, tug } = this, T = C.truck; if (tug.u < HOME) return this.rises();
    if (this.n >= 0 && this.ph > LONG + 0.1 && this.early > EARLY && !(this.hush > C.S.clock)) { this.hush = C.S.clock + 7; C.call('Not before the long one!', 1.8); } if (this.race > RACE && !(this.hush > C.S.clock)) { this.hush = C.S.clock + 7; C.call('Let go! She only polishes.', 1.8); }
    if (this.torn === 1 && once('root')) C.call('That was a root.', 1.8); if (this.torn === ROOTS && once('bush')) C.call('That was the bush. Now it is only us.', 2.6); void dt; void T;
  }
  rises() { const { C, tug } = this; this.up1 = true; C.world.glaze = 0; if (C.truck.lineSet) C.off(); this.set('home'); this.done = true; this.given = false; tug.on(this.road, this.metre(tug)); C.S.score && (C.S.held = 1); this.cues.push(5); C.radio?.('ned-right', 3); this.look?.home(); }
  /** Metre of the road at which that truck stands. */
  metre(g) { const q = this.C.world.on?.(g.T.p[0], -g.T.p[2], 9); return q ? q.u : 447; }
  after(dt) { void dt; if (this.friends && this.C.u > GIVEN && this.unseen()) this.leave(); if (!this.friends && this.given) { this.now = ''; } }
  others(dt, once) { void dt; void once; if (this.tug.u < HOME) { this.tug.on(this.road, this.metre(this.tug)); this.set('home'); this.done = true; this.given = false; } }
  /** Neither of the two behind her is in the picture. */
  unseen() { const { cam } = this.C, e = cam?.matrixWorld?.elements; if (!e) return true; return this.friends.every(({ t }) => { const x = t.p[0] - cam.position.x, z = t.p[2] - cam.position.z, l = hypot(x, z); return l > 62 || (-x * e[8] - z * e[10]) / (l * (hypot(e[8], e[10]) || 1)) < 0.35; }); }
  /** The two behind her: out of the white up to her tail, a bump, and from then on at the end of their strap. f.is: 'comes', 'waits' some metres off until they are needed, 'bumps', 'on'. */
  follow(dt) {
    const L = this.friends; if (!L) return; const home = this.now === 'home', pull = this.now === 'pulls' && this.n >= 0 && this.ph < LONG ? 1 : 0, back = this.vher(); this.tight = lerp(this.tight || 0, pull, 1 - Math.exp(-dt * (pull ? 14 : 5))); let to = this.her, vto = back;
    for (const f of L) {
      const { g, i } = f, e = to - APART - 0.14 * this.tight - g.u, touch = to - g.u - 4.98, go = i ? L[0].on && this.n >= 1 : this.told.has('slip'); let v = 0, quick = 2.6;
      if (f.on && (!home || back < -0.2)) { v = clamp(vto + 9 * e, -4.5, 4); quick = 40; } else if (home) { const d = (this.C.u < TURN + 6 ? to - 9 : this.C.u - 14 - 8 * i) - g.u; v = d > 0.3 ? min(5, 0.8 * d) : 0; }
      else if (f.hit) { f.hit += dt; v = clamp(1.6 * e, -1.4, 0.4); if (abs(e) < 0.25 || f.hit > 1.4) f.on = true; } else if (go) { v = i ? clamp(1.2 * e, 0, 5) : min(6.5, Math.sqrt(max(0, 3.4 * touch)) + 1.1); if (i ? abs(e) < 0.15 : touch < 0.06) { this.cues.push(i ? 7 : 6); if (i) f.on = true; else f.hit = 1e-3; } } else { const d = touch - (i ? 13 : 9); v = d > 0 ? min(6.5, Math.sqrt(3 * d)) : 0; }
      for (let k = 0; k < 2; k++) g.step(dt / 2, { want: v, quick }); f.spin = lerp(f.spin, f.on && pull ? -3.2 : 0, 1 - Math.exp(-dt * 8)); g.look(dt, f.spin); if (abs(f.spin) > 0.8) this.C.dust?.truck?.(f.t, dt, 1); to = g.u; vto = g.v;
    }
  }
  vher() { const { c, n } = this.o, V = this.C.truck.v; return V[0] * c - V[2] * n; }
  /** What one hears: 1, 2 the short notes, 3 the long one, 4 a root, 5 they are up, 6 the bump, 7 one more has hooked on. */
  sounds() {
    const { C, friends } = this, F = friends || [], at = (f) => [f.t.p[0], f.t.p[1] + 0.3, f.t.p[2]]; for (const q of this.cues.splice(0)) {
      if (q < 4) { const long = q === 3 ? LONG : SHORT; this.horn = long; this.hornT = 0; F.forEach((f, i) => { if (f.on || i === 0) C.noise('honk', q === 3 ? 0.95 : 0.8, at(f), { n: i, long: long - 0.03 * i }); }); if (q === 3 && this.n > 5) C.noise('honk', 0.6, this.spot(TURN - 40), { n: 2, long: LONG * 0.9 }); }
      if (q === 4) this.look?.root(this.torn); if (q === 5) { F.forEach((f, i) => C.noise('honk', 1, at(f), { n: i, long: 0.7 + 0.3 * i })); const p = this.spot(HOME - 6); for (let k = 0; k < 3; k++) C.noise('cheer', 0.7, p, { f: 0.5 + 0.08 * k, size: 0.84 }); } if (q === 6) { const T = C.truck; C.noise('body', 0.55, T.point([0, 0, T.S.zR - 1])); C.noise('clank', 0.8, T.point([0, 0, T.S.zR - 1])); } if (q === 7) C.noise('clank', 0.8, at(F[1] || F[0]));
    }
  }
  /** All lamps go with the horn: the Dutch ones too, for whoever has the sound off. */
  lamps(dt) {
    const { C, tug } = this; this.hornT = (this.hornT ?? 9) + dt; const on = this.now === 'pulls' && this.hornT < (this.horn || 0) ? 1 : 0; this.beat = lerp(this.beat || 0, on, 1 - Math.exp(-dt * 24)); if (tug) { const [, m] = C.dutch(); m?.lights?.(1, on || (this.now === 'falls' && tug.u > RIM - 3.4) ? 1 : 0); const race = this.now === 'pulls' && on && this.horn === LONG ? -4 : this.now === 'falls' && tug.u > RIM ? -3 : 0; this.nspin = lerp(this.nspin || 0, race, 1 - Math.exp(-dt * 8)); tug.look(dt, this.nspin); if (abs(this.nspin) > 0.8) C.dust?.truck?.(tug.T, dt, 1); m?.update?.(tug.T, 0.2); }
    for (const f of this.friends || []) f.m.lights?.(on ? 2 : 1, on); const K = C.caravan?.(); if (on && K?.on) for (let i = 0; i < K.n; i++) { const r = i * 32; if (K.rows[r + 31] & 64 && hypot(K.rows[r] - C.truck.p[0], K.rows[r + 2] - C.truck.p[2]) < 95) K.rows[r + 19] = 6; }
  }
  /** What one sees of it: from her right and from above, the rim on the one side and the chain on the other. */
  view(dt) { void dt; }

  // ---------- keys ----------
  key(code) {
    if (!this.busy || this.now === 'without' || !['drive', 'foot'].includes(this.C.S.mode)) return false; const { C, now } = this; if (code === 'KeyQ') { if (now === 'hangs') this.rope(); else if (now === 'pulls' || now === 'slips') C.say('It is on. [S], on the long one.', 2.5); return true; }
    if (now === 'pulls' || now === 'slips') { if (code === 'KeyT' || code === 'KeyG') C.say('The winch alone cannot hold them. [S], on the long one.', 3); return ['KeyT', 'KeyG', 'KeyL', 'KeyK', 'Period', 'Comma', 'KeyX', 'KeyB', 'KeyJ', 'KeyU', 'KeyE'].includes(code); } return ['KeyB', 'KeyJ', 'KeyU'].includes(code);
  }
  offer() { const { now } = this; if (!this.busy || now === 'without') return null; if (now === 'falls') return [['S', 'Stop']]; if (now === 'hangs') return this.reaches() ? [['Q', 'The cable to their tail']] : this.her > TO ? [['S', 'Back a little']] : [['W', 'Closer']]; return now === 'pulls' ? [['S', 'On the long one']] : null; }
}
void sign; void smooth;
