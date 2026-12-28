/* On the long one. The two red lamps she has followed up through the storm do not take the last bend: the Dutch drive straight on over the rim, and there they hang, by a bush one metre high. Her cable goes on to their tail, and then she begins to slide as well, until a bump from behind says that somebody has hooked on to her. From there on a horn leads: short, short, LONG, and on the long one everybody pulls at once: she, the French behind her, a One Ten behind those, and a line of lamps in the white.
 * What the hands do: [Q] for the cable, then [S] on the long note and off it when it ends. Whoever does nothing at all sees the others do it, in some forty seconds. Nobody rolls and nobody falls: the Dutch are on a line (tug.js), and a hand nobody sees keeps her this side of the rim.
 * One line for all of them, in metres of the road: up to TURN it is the road itself, from there it goes straight on where the road bends away. All numbers were looked for without a browser (tools/test_chain.mjs), with five vehicles and seven kinds of hands.
 *   const chain = new Chain94(C)      C: the Climb, with what climb.js and main.js hand it. reset(); at(u): she has been set down at metre u; takes(): the lamps go straight on (ned94.js calls it at metre 440); tick(h) every step of the physics before hers; step(dt) once a picture; key(code); offer()
 *   chain.busy: from the drop until they are up; chain.clear: the hairpin is free; chain.done; chain.beat: 0 to 1, how loud the horn is just now; chain.loud: the trucks whose engines are to be heard meanwhile (din.js, trucks)
 * What one sees of it, bush, straps and flares, is in rim94.js, how it sounds in voices/haul.js. That it was the Dutch, that a horn gave the beat, and every force in here: ASSUMED. That a bush one metre high kept a car from a fall of 300 metres is true (docs/1994.md). */
import { clamp, lerp, smooth } from './world.js'; import { place } from './andes.js'; import { Tug, way, road, behind } from './tug.js'; import { Rim } from './rim94.js';
/** Metres of that line. TURN: where it leaves the road. RIM: the edge. HANG: where the middle of the Dutch truck comes to hang. HOME: from there on it stands on its own wheels again. FROM: from there [Q] sends the cable, up to the edge. TO: whoever is set down beyond that is past it. PAST: whoever is up there has driven past them. GIVEN: there ned94.js has its truck back. BUMPER: how far that is ahead of the middle of a truck. */
export const TURN = 430, RIM = TURN + 23.5, HANG = TURN + 31, HOME = TURN + 17.5, FROM = 424, TO = 446; const PAST = 478, GIVEN = 475, BUMPER = 2.25;
/** The beat, s. A bar has six beats: the long note begins on the first and lasts LONG, the two short ones are the fifth and the sixth, so that the hand knows when the next one comes. In the beginning they take their time, and it gets quicker as it goes on. */
const SIX = 6, bar = (n) => SIX * lerp(0.425, 0.385, clamp(n / 7, 0, 1)); export const SHORT = 0.17, LONG = 1.34;
/** How hard the others pull at her tail, N, from which note on: the French, then the One Ten as well, and in the end everybody; after note LAST harder with every note, by MORE: nobody hangs there for ever. EARLY: whoever pulls for so long in the pause, s, has jerked the strap slack, and the others come in SLACK seconds late. TRUE: whoever comes in within so many seconds of the note is in time, and the whole chain moves as one: STRONG. */
const PULL = [[0, 12500], [3, 19000], [8, 25000]], LAST = 8, MORE = 2500, EARLY = 0.5, SLACK = 0.45, TRUE = 0.30, STRONG = 1.12;
/** DEEP: how hard the snow of the hollow holds their wheels, for each newton on them. LOUD: all three of them together stay at some -20 LUFS from where the eye stands, no louder than her engine when she pulls away: one hears them for half a minute. SOON: s before its moment a horn is told, 15 ms of which the sound card needs. TUNE: what they blow when it is done, in quarters: [when, how long, s]; the last two notes are left to the Dutch. */
const DEEP = 0.44, LOUD = 0.9, SOON = 0.06, TUNE = [[0, 0.26], [1, 0.13], [1.5, 0.13], [2, 0.26], [3, 0.28]];
/** RACE: s for which wheels may spin until the snow under them is polished, CALM: s until it is snow again. FREE: so many notes cost nothing, from then on a root goes with each. APART: m from the middle of one truck to that of the next on the strap, TOUCH: where bumper meets bumper. */
const RACE = 1.0, CALM = 0.5, FREE = 8, ROOTS = 6, APART = 6.6, TOUCH = 4.98, said = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], { min, max, abs, hypot, sin, cos, exp, sqrt } = Math, of = (q) => (typeof q === 'function' ? q() : q);
export const CHAIN = {
  id: 'chain', name: 'On the long one', from: 434, behind: 15, pays: true, clock: false, ready: () => false,
  brief: '[Q]: the cable to their tail. Then listen: short, short, LONG. On the long one pull: [S].',
  begin() {}, step: (C) => (C.chain.up ? 'over' : 0), points: (t) => 40 + 10 * (t.roots ?? ROOTS), count: (t, c, C) => [t.hangs ? `${t.roots} of ${ROOTS} roots` : C.title()],
  tells: (t) => (t.roots === ROOTS ? 'All six roots. The bush can stay' : t.roots ? `They are up, on ${said[t.roots]} of six roots` : 'They are up. The bush is not'),
  /** Set down before it by the crew: where she stands then. */
  stands: (C) => C.chain.again(),
};

export class Chain94 {
  constructor(C) {
    this.C = C; const p = place(TURN), c = cos(p.yaw), n = sin(p.yaw), L = []; for (let u = 330; u < TURN - 0.1; u += 0.5) { const q = place(u); L.push([q.s, q.d]); } for (let e = 0; e <= 50; e += 0.5) L.push([p.s + c * e, p.d + n * e]);
    this.o = { s: p.s, d: p.d, c, n }; this.line = way(L, 330); this.road = road(330, 530); this.friends = null; this.look = C.stand ? new Rim(C, this) : null; this.reset();
  }
  /** Metre of the line at which a place lies, and how far to its left. spot: the other way round, on the ground. */
  along(x, z) { const { s, d, c, n } = this.o; return TURN + (x - s) * c + (-z - d) * n; }
  aside(x, z) { const { s, d, c, n } = this.o; return (-z - d) * c - (x - s) * n; }
  spot(u, v = 0) { const { s, d, c, n } = this.o, e = u - TURN, x = s + c * e - n * v, z = -(d + n * e + c * v); return [x, this.C.world.height(x, z), z]; }

  // ---------- where it is in the story ----------
  /** now: '' nothing yet, or all over; 'falls': over the rim; 'hangs': they wait for a cable; 'ropes': your co-driver is on the way with it; 'slips': she slides as well; 'pulls': the beat; 'home': they are up and drive on; 'without': the others do it. */
  set(now) { this.now = now; this.t = 0; }
  get busy() { return !!this.now && this.now !== 'home'; }
  /** Eighty metres before it nobody on the radio begins a sentence any more (shouts.js): it is to be quiet when they go over. */
  get awaits() { const { u } = this.C; return !this.done && !this.now && u > FROM - 80 && u < TO; }
  get up() { return this.now === 'home'; }
  get clear() { return this.done || this.now === 'home'; }
  /** The trucks one has to hear, at most two: the one that hangs there, and the French. */
  get loud() { return this.now && this.tug ? [this.tug.T, ...(this.friends || []).slice(0, 1).map((f) => f.t)] : []; }
  reset() {
    this.leave(); this.own(); this.done = false; this.now = ''; this.t = 0; this.tug = null; this.anew = false; this.her = TURN; this.n = -1; this.ph = 0; this.len = bar(0); this.early = this.race = this.calm = 0; this.good = this.beat = this.tight = 0; this.was = this.held = this.jerked = this.soon = this.slides = this.stops = this.caught = this.given = false; this.torn = this.knock = 0; this.grip = HANG; this.told = new Set(); this.cues = []; this.hush = 0; this.nspin = 0; this.whole = null; this.cut = 0; this.sunk = false; this.look?.reset();
  }
  /** She has been set down at metre u, behind a black screen. Beyond the last bend the Dutch are on their way up already; whoever has been taken to the hairpin wants the hairpin; and nobody has to do it twice, unless he asks for it. */
  at(u) {
    const { C } = this, id = C.show?.id; if (this.anew && abs(u - FROM - 6) < 4) { this.tug = C.lead.give(); this.tug.on(this.line, HANG); this.tug.put(HANG); return; }      // again() has just put all of them there, and ned94.js has fetched its truck back
    this.reset(); this.done = u > TO || id === 'bend' || (id !== 'chain' && 'chain' in (C.S.score || {})); if (this.done && u > TO) this.look?.lit();
  }
  /** The lamps are at metre 440 and do not turn. False: nothing of this happens, and they drive round the bend. */
  takes() { const { C } = this; if (this.done || this.now) return false; this.tug = C.lead.give(); this.tug.on(this.line, this.tug.u); this.set('falls'); this.start(); return true; }
  start() { const { C } = this; C.run = { q: CHAIN, calm: 0, off: 0, back: 0, over: 0 }; C.again = C.due = null; C.S.task = { stage: CHAIN, t: 0, pen: 0, roots: ROOTS, hangs: false }; C.S.said.add('b' + CHAIN.id); }
  /** [R], or once more: they hang there again, and she stands before them. Out of the list: she comes up behind the lamps, and sees it happen. */
  again() {
    const { C } = this; this.reset(); const g = C.S.mode === 'cut' ? C.lead.give() || C.lead.tug : null; if (!g) { C.u = C.was = FROM - 5; return place(FROM - 5); }
    this.tug = g; g.on(this.line, HANG); g.put(HANG); this.set('hangs'); this.start(); this.anew = true; for (const k of ['stop', 'hang', 'card']) this.told.add(k); this.ploughs(RIM + 1.5, HANG); this.sinks(); this.look?.over(true); C.u = C.was = this.her = FROM + 6; return place(FROM + 6);
  }
  /** The two behind her go back to where they came from: when nobody sees them, or on a new day. */
  leave() { const K = of(this.C.caravan); for (const f of this.friends || []) { f.m.lights?.(0, 0); f.t.p[0] = 1e6; f.t.v.fill(0); f.t.still = true; f.t.engineOn = false; f.m.update?.(f.t, 0.1); } this.friends = null; if (K && this.lent) K.lent = false; this.lent = false; }
  /** And here they come, out of the white: the French Discovery, and a One Ten of the support crew. Two real models: the convoy has done without them since the first bend (Caravan.real). */
  comes() {
    const { C } = this, K = of(C.caravan); if (this.friends) return; if (K) { K.part?.(0); K.part?.(1); K.lent = this.lent = true; } const L = [...(C.mates?.() || [])].sort((a, b) => (a.t.S.kind === '110') - (b.t.S.kind === '110'));
    this.friends = L.slice(0, 2).map((m, i) => { const t = m.t, g = new Tug(C.world, this.line, t); t.lineSet = null; t.engineOn = true; t.rpm = 900; t.fresh = 0; g.put(max(this.her - 48 - 9 * i, 340), 0); m.update?.(t, 0.4); m.lights?.(1, 0); return { t, m, g, i, on: false, hit: 0, spin: 0 }; });
  }

  // ---------- every step of the physics, before hers ----------
  tick(h) {
    const { now } = this; if (!now) return; const { C, tug } = this, T = C.truck, i = T.input, drives = C.S.mode === 'drive'; if (this.dt) this.feels(T, i); this.her = this.along(T.p[0], T.p[2]); const beats = now === 'pulls' && drives;
    if (beats) { const was = this.ph; this.ph += h; for (const k of [1, 2, 3]) { const at = this.len * (3 + k) / SIX - SOON; if (was < at && this.ph >= at) this.cues.push([k, 0]); } for (const q of this.cues) q[1] += h; if (this.ph >= this.len) { this.ph -= this.len; this.note(); } } const long = beats && this.n >= 0 && this.ph < LONG;
    if (now === 'without' || this.given) this.whole = null; else if (this.whole === null) this.whole = T.damage; else if (T.damage > this.whole) T.damage = this.whole; if (now === 'slips' || now === 'pulls') this.foot(h, T, i, long); if (now !== 'home' && now !== 'without') this.guard(T, i, drives);
    if (long) { const at = this.ph - (this.jerked ? SLACK : 0), F = this.force() * smooth(0, 0.10, at) * (1 + 0.35 * exp(-7 * max(0, at))) * smooth(LONG, LONG - 0.12, this.ph), { c, n } = this.o; (T.extra ||= []).push({ f: [-c * F, 0, n * F], r: [0, 0.5 - T.S.cg, T.S.zR - 0.9] }); }      // the first tenth of a second is a jerk
    if (this.knock > 0) { this.knock -= h; const { c, n } = this.o; (T.extra ||= []).push({ f: [c * 15000, 0, -n * 15000], r: [0, 0.5 - T.S.cg, T.S.zR - 0.9] }); }      // the bump from behind: she nods
    if (!tug) return; if (now === 'falls' && tug.u < RIM - 0.4) tug.step(h, { want: 14 / 3.6 }); else if (now === 'home') { if (!this.given) this.off(h); } else if (now === 'without') tug.step(h, { drag: 0.30, spring: tug.best + 0.10, drive: this.t % 2.4 < LONG && this.t > 2.4 ? -27000 : 0 });
    else { this.grip = now === 'pulls' ? min(this.grip, tug.best + 0.10) : now === 'slips' && this.t > 0.7 ? HANG + 0.4 : now === 'falls' ? HANG : HANG + 0.03 * sin(2.4 * this.t); tug.step(h, { drag: now === 'falls' && tug.u < HANG - 3 ? 0.12 : now === 'hangs' || now === 'ropes' ? 0.04 : DEEP + 0.5 * smooth(2.2, 3.6, -tug.v), spring: this.grip }); }      // they lie against the stones and only shudder; and the faster they come, the more snow they push before them
  }
  /** Whether he wants her to pull, once a picture, before anything here touches the pedals: the key, or a trigger that is not on its way back. */
  feels(T, i) { const K = this.C.keys, g = i.throttle; this.held = K?.size ? ['KeyS', 'ArrowDown', 'Brake'].some((k) => K.has(k)) : T.gear < 0 && g > 0.12 && g > (this.gas || 0) - 2.4 * this.dt; this.gas = g; this.dt = 0; }
  /** What the others pull with on this note. */
  force() { let F = 0; for (const [k, f] of PULL) if (this.n >= k) F = f; return (F + MORE * max(0, this.n - LAST)) * (this.good ? STRONG : 1); }
  /** A new long note begins. */
  note() { const t = this.C.S.task; this.n++; this.len = bar(this.n); this.jerked = this.early > EARLY; this.early = this.good = 0; if (this.n >= FREE && this.torn < ROOTS) { this.torn++; this.cues.push([4, 0]); if (t?.stage === CHAIN) t.roots = ROOTS - this.torn; } }
  /** Her driver's feet: on the long note the brakes come off by themselves, whatever he does; in the pause they hold her. She stays in reverse, and before the note he brings her up to the revs at which the clutch bites, so that she pulls in the moment in which he presses the key. */
  foot(h, T, i, long) {
    const go = this.held && T.gear < 0 && i.throttle > 0.05, left = this.len - this.ph, pulls = this.now === 'pulls'; if (T.gear >= 0 && !(T.shiftT > 0) && abs(T.speed) < 1.5) T.shift(-1); if (T.gear > 0 || !this.held) i.throttle = 0; if (T.stalled) { T.stalled = false; T.rpm = 900; } T.winch.power = T.winch.free = T.winch.fast = 0; if (T.lineSet) T.winch.out = min(T.winch.out, this.drum);      // the drum holds: neither the winch nor a cable that runs free
    if (go) i.throttle = max(i.throttle, 0.9); else if (pulls && !T.track && left < 0.95) T.rpm = max(T.rpm, lerp(1950, 1100, clamp((left - 0.35) / 0.6, 0, 1)));
    if (long) { i.hand = i.hold = i.brake = 0; if (go && (this.soon || (!this.was && this.ph < TRUE))) this.good = 1; } else if (go) { i.hand = i.hold = 0; if (this.n >= 0 || left < 1.2) this.early += h; if (!this.was && left < 0.24) this.soon = true; } else if (pulls || !this.slides) { i.hand = i.hold = 1; i.brake = 0; } if (!go || (this.soon && long && this.ph > 0.1)) this.soon = false; this.was = go;      // soon: a quarter of a second before the note counts as on it
    if (go && T.wheelSlip > 1) { this.race += h; this.calm = 0; } else if ((this.calm += h) > CALM) this.race = 0; this.C.world.glaze = this.slides || this.race > RACE ? 1 : 0;
  }
  /** This side of the rim she stays, whatever anybody does. While she still rolls it is the hand of your co-driver on the brake, then something that holds her nose. */
  guard(T, i, drives) {
    const b = T.point([0, 0, BUMPER]), nose = this.along(b[0], b[2]), { c, n } = this.o, v = T.v[0] * c - T.v[2] * n; if (abs(this.aside(b[0], b[2])) > 7) return; if (drives && v > 0.4 && nose > RIM - 12 && nose + v * v / 6.4 > RIM - 1.1) { if (v > 1.9) this.caught = true; this.stops = true; } if (this.stops) { i.throttle = 0; i.brake = i.hand = 1; if (v < 0.15) this.stops = false; }
    const e = nose - (RIM - 0.75); if (e > 0) { const F = clamp(38000 * e + 9000 * v, 0, 60000); (T.extra ||= []).push({ f: [-c * F, 0, n * F], r: [0, 0.45 - T.S.cg, BUMPER - 0.2] }); }
  }
  /** They are up: brakes on, a breath, and then round the bend on the road, and on ahead of her as before. Whoever sits on their tail by then gets them going sooner. */
  off(h) { const { tug, C, t } = this, T = C.truck, near = tug.u - C.u < 9 && tug.u > C.u && T.speed > 0.4; if (tug.v < -0.05 && t < 3) tug.step(h, { want: 0, quick: 4.5 }); else tug.step(h, { want: max(near ? min(7, T.speed + 0.9) : 0, t < 3.4 ? 0 : tug.u < 466 ? 2.8 : 5.5), quick: near ? 4 : 1.4 }); if (near) behind(T, tug.T, 0.35); if (tug.u > GIVEN && !this.given) { this.given = true; C.lead.back('ahead', tug.u); } }

  // ---------- once a picture ----------
  step(dt) {
    const { C, now } = this, { S } = C; this.look?.step(dt); if (!now || S.mode === 'cut' || S.mode === 'menu') return; this.anew = false; const T = C.truck, once = (id) => !this.told.has(id) && !!this.told.add(id); this.dt = dt; this.t += dt;
    if (now === 'falls') { if (this.tug.u > RIM - 1.7 && once('stop')) { C.call('STOP! STOP!', 2.2); this.look?.over(); } if (this.told.has('stop') && abs(this.tug.v) < 0.12 && this.tug.u > HANG - 1.5) { this.set('hangs'); this.sinks(); } }
    else if (now === 'hangs') { if (S.task) S.task.hangs = true; this.comes(); if (this.t > 0.9 && once('hang')) C.radio?.('ned-hang', 3.4); if (this.t > 2.2 && once('card')) C.brief(CHAIN); const crew = of(C.crew); if (this.t > 0.6 && crew?.seat && !S.job && abs(T.speed) < 0.2 && this.reaches() && once('out')) crew.jobs = [ready(crew, this)]; } else if (now === 'ropes') { if (once('card')) C.brief(CHAIN); if (!S.job && !T.lineSet) this.set('hangs'); } else if (now === 'slips') this.slip(once); else if (now === 'pulls') this.heave(once); else if (now === 'home') this.after(once); else if (now === 'without') this.others(dt);
    if (this.caught && once('hand')) C.say('That was my hand. You are welcome.', 3); if (this.busy && this.now !== 'without' && C.u > PAST && this.her < RIM - 4) { this.set('without'); this.tug.best = this.tug.u; C.run = S.task = null; if (T.lineSet) C.off(); this.own(); if (once('past')) C.say('Right. Somebody else stops. Of course they do.', 4); }
    if ((this.now === 'slips' || this.now === 'pulls') && !T.lineSet) { this.set('hangs'); this.own(); } if (!this.now) return; if (this.tug.line === this.line && this.tug.u > RIM - 1 && abs(this.tug.u - this.cut) > 0.12) { this.ploughs(this.cut > RIM - 2 && abs(this.tug.u - this.cut) < 2 ? this.cut : this.tug.u, this.tug.u); this.cut = this.tug.u; } this.sounds(); this.follow(dt); this.lamps(dt); this.view();
  }
  /** Whether the cable gets there from where she stands. */
  reaches() { const { her } = this, T = this.C.truck, { c, n } = this.o; return her > FROM - 1.5 && her < RIM - 2.2 && abs(this.aside(T.p[0], T.p[2])) < 4.5 && T.R[2] * c - T.R[8] * n > 0.5; }
  /** [Q]: your co-driver runs to the rim with the hook and throws it down to them. */
  rope() {
    const { C, tug } = this, T = C.truck, crew = of(C.crew); if (abs(T.speed) > 0.5) return C.say('Stop first.', 2); if (!this.reaches()) return C.say(this.her > RIM - 3 ? 'Back a little. We are nearly over ourselves.' : 'Closer first. The cable is not that long.', 3.5);
    const ned = tug.T, r = [0, 0.55 - ned.S.cg, ned.S.zR - 0.85]; let secs = 6; if (T.lineSet) C.off(); if (crew?.start) { crew.lower = lower; secs = crew.start('lower', { chain: this, ned, r }); } C.job('Your co-driver is throwing them the hook', secs, () => this.hooked(ned, r), 'hook'); this.set('ropes');
  }
  hooked(ned, r) {
    const { C, tug } = this, T = C.truck, crew = of(C.crew); T.hook({ truck: ned, r }, 1); this.drum = T.winch.out; C.noise('clank', 1, ned.point(r)); this.kept = [T.low, T.lock]; T.lock = T.low = !T.track; C.S.lever = 0; if (C.S.wind) C.S.wind.run = 0; this.lit = C.S.lights; if (crew?.lower) crew.jobs = [conducts(crew, this)]; tug.best = tug.u; this.set('slips'); this.from = this.her; this.slides = false; this.comes();
  }
  /** The bush gives, and the snow under her too: a metre towards the rim. Then somebody hooks on behind her. */
  slip(once) {
    const { C, t } = this, F = this.friends?.[0]; if (t > 0.8 && once('slip')) { this.slides = true; this.look?.gives(1); C.call('Now we are the ones who slide!', 2.4); } if (this.slides && (this.her - this.from > 1 || t > 2.6)) this.slides = false; if ((!F || F.hit) && !this.slides && t > 1.6 && once('bump')) { C.radio?.('fra-hold', 2.2); this.next = t + 1.3; }
    if (this.told.has('bump') && t > this.next && (!F || F.on)) { this.set('pulls'); this.n = -1; this.len = bar(0); this.ph = this.len * (4 / SIX - 0.06); this.early = this.race = 0; }
  }
  heave(once) {
    const { C, tug } = this, now = C.S.clock || 0, warn = (t) => { if (now > this.hush) { this.hush = now + 7; C.call(t, 1.8); } }; if (tug.u < HOME) return this.rises(); if (this.n >= 0 && this.ph > LONG && this.early > EARLY) warn('Not before the long one!'); if (this.race > RACE) warn('Let go! She only polishes.'); if (this.torn === 1 && once('root')) C.call('That was a root.', 1.8); if (this.torn === ROOTS && once('bush')) C.call('That was the bush. Now it is only us.', 2.6); if (this.n === 2 && once('more')) C.radio?.('usa-rope', 2);
  }
  rises() { const { C, tug } = this, T = C.truck; if (T.lineSet) C.off(); this.own(); T.shift(0); this.set('home'); this.done = true; this.given = false; tug.on(this.road, this.metre(tug)); C.S.held = 1; this.cues.push([5, 0]); this.look?.home(); }
  /** What was hers before the cable went over: the range, the lock and her lamps; and the ground is snow again. */
  own() { const { C } = this, T = C.truck; if (this.lit != null) C.S.lights = this.lit; if (this.kept) [T.low, T.lock] = this.kept; this.lit = this.kept = null; this.slides = false; C.world.glaze = 0; }
  /** Metre of the road at which that truck stands. */
  metre(g) { const q = this.C.world.on?.(g.T.p[0], -g.T.p[2], 9); return q ? q.u : 447; }
  after(once) { const { C, tug } = this; if (this.t > 2.29 && once('toot')) for (const w of [0, 0.36]) C.noise('haul', 1, [tug.T.p[0], tug.T.p[1] + 0.4, tug.T.p[2]], { n: 3, long: 0.17, wait: max(0, 2.35 - this.t + w) }); if (this.t > 6.8 && once('right')) C.radio?.('ned-right', 3); if (this.t > 10.4 && once('flares')) C.chat?.('Now they put them there.', 3, 9); if (this.friends && C.u > GIVEN && this.unseen()) this.leave(); if (!this.friends && this.given && this.t > 3.6) this.now = ''; }
  /** She has gone on without them: from down there come horns, and after a while a tune. ned94.js gets them back at once then, for they are needed further up: there they get stuck, and she pushes. How they came past her in the white nobody asks. */
  others(dt) { const { C, tug, t } = this, p = t % 2.4, far = C.u > 540, past = C.u > HOME + 15; if (t > 2) for (const [k, at] of [[1, 1.6], [2, 2.0], [3, 0]]) if (p >= at && p - dt < at) this.cues.push([k, SOON]); if (tug.u > HOME && t < 30 && !far) return; tug.on(this.road, this.metre(tug)); this.set('home'); this.done = true; this.given = past; this.cues.push([5, 0]); this.look?.home(); if (past) { tug.v = 0; C.lead.back('ahead', tug.u); } }
  /** From metre a of the line to metre b their wheels cut through the snow of the ledge: two ruts, over the lip and down to where they lie. */
  ploughs(a, b) { const W = this.C.world, t = this.tug.T.S; if (!W.deform) return; for (let u = min(a, b); u <= max(a, b) + 0.01; u += 0.1) for (const z of [t.zF, t.zR]) for (const v of [t.track / 2, -t.track / 2]) { const p = this.spot(u + z, v); W.deform(p[0], -p[2], 0.05, 0, 0.22); } }
  /** And what they have pushed up with nose and wheels when they come to lie there. */
  sinks() { const { C, tug } = this, W = C.world, t = tug.T; if (!W.pile || this.sunk) return; this.sunk = true; for (const [x, z, r, up] of [[0.76, t.S.zF + 0.62, 0.55, 0.22], [-0.76, t.S.zF + 0.62, 0.55, 0.22], [0, t.S.zF + 0.95, 0.75, 0.18], [0.80, t.S.zR + 0.60, 0.42, 0.12], [-0.80, t.S.zR + 0.60, 0.42, 0.12]]) { const p = t.point([x, 0, z]); W.pile(p[0], -p[2], r, up); } for (let k = 0; k < 12; k++) this.look?.powder(this.spot(tug.u + 2.2 + 0.8 * Math.random(), 2.4 * (Math.random() - 0.5)), 0.6, 1.2); }
  /** Neither of the two behind her is in the picture. */
  unseen() { const { cam } = this.C, e = cam?.matrixWorld?.elements; if (!e) return true; return this.friends.every(({ t }) => { const x = t.p[0] - cam.position.x, z = t.p[2] - cam.position.z, l = hypot(x, z); return l > 62 || (-x * e[8] - z * e[10]) / (l * (hypot(e[8], e[10]) || 1)) < 0.35; }); }
  /** The two behind her: out of the white up to some metres from her tail, a bump when she slides, and from then on at the end of their strap. When it is over they come along behind her until she cannot see them. */
  follow(dt) {
    const L = this.friends; if (!L) return; const { C, now } = this, home = now === 'home' || now === 'without', pull = now === 'pulls' && this.n >= 0 && this.ph < LONG ? 1 : 0, { c, n } = this.o, V = C.truck.v, back = V[0] * c - V[2] * n; this.tight = lerp(this.tight, pull, 1 - exp(-dt * (pull ? 14 : 5))); let to = this.her, vto = back;
    for (const f of L) {
      const { g, i } = f, e = to - APART - 0.14 * this.tight - g.u, touch = to - g.u - TOUCH, go = i ? L[0].on && this.n >= 1 : this.told.has('slip'); let v = 0, quick = 2.6;
      if (f.on && (!home || back < -0.2)) { v = clamp(vto + 9 * e, -4.5, 4); quick = 40; } else if (home) { const d = (C.u < TURN + 6 ? this.her - (V[0] * c - V[2] * n > 0.5 ? 13 : 15.5) - 7.6 * i : C.u - 15 - 8 * i) - g.u; v = d > 0.3 ? min(5, 0.8 * d) : d < -1 && this.t > 1.2 + 0.4 * (1 - i) ? max(-2.4, 0.9 * (d + 0.6)) : 0; }
      else if (f.hit) { f.hit += dt; v = clamp(1.6 * e, -1.4, 0.4); if (abs(e) < 0.25 || f.hit > 1.4) f.on = true; } else if (go) { v = i ? clamp(1.2 * e, 0, 5) : min(6.5, sqrt(max(0, 3.4 * touch)) + 1.1); if (i ? abs(e) < 0.15 : touch < 0.06) { this.cues.push([i ? 7 : 6, 0]); if (i) f.on = true; else { f.hit = 1e-3; this.knock = 0.12; } } } else { const d = touch - (i ? 12.5 : 6); v = d > 0 ? min(6.5, sqrt(3 * d)) : 0; }
      if (home && C.u > TURN + 6 && g.line !== this.road) g.on(this.road, min(g.u, TURN - 1)); for (let k = 0; k < 2; k++) g.step(dt / 2, { want: v, quick }); f.spin = lerp(f.spin, f.on && pull ? -3.4 : 0, 1 - exp(-dt * 9)); this.works(f.t, g, f.spin, f.on ? pull : 0, dt); to = g.u; vto = g.v;
    }
  }
  /** What such a truck shows and gives to hear while it works: its wheels, what they throw, its engine and its smoke. It has no physics that would say all that. */
  works(t, g, spin, load, dt) {
    const { C } = this, fx = of(C.fx), D = of(C.dust), e = C.cam?.position, soon = this.now === 'pulls' ? smooth(0.95, 0.30, this.len - this.ph) : 0, to = load ? 2350 : 820 + 1050 * soon + 330 * abs(g.v); t.engineOn = true; t.stalled = false; t.rpm = lerp(t.rpm || 800, to, 1 - exp(-dt / 0.13)); t.input.throttle = load ? 0.95 : 0.3 * soon; if (t.eng) t.eng.opacity = lerp(t.eng.opacity || 0, load ? 0.75 : 0.10, 1 - exp(-dt * 7)); g.look(dt, spin); if (!fx || !D || !e || hypot(t.p[0] - e.x, t.p[2] - e.z) > 60) return;
    const W = C.world; for (const w of t.wheel) { const q = w.g = W.ground(w.c[0], w.c[2], 1e9, w.g || {}); w.slip = abs(spin) > 0.35 ? abs(spin) : 0; w.soft = q.soft || 0; w.sink = 0.05 + min(w.soft, 0.1); w.wade = 0; w.N = 6800; w.Fx = 2400 + 3600 * min(1, w.slip); w.contact = true; } t.depth = 0; const own = (this.pipes ||= new Map()).get(t) || this.pipes.set(t, Object.assign(Object.create(fx), { acc: [0, 0, 0, 0, 0, 0] })).get(t); own.truck(t, dt, 0); D.truck(t, dt, 1, 0);
  }
  /** What one hears: 1, 2 the short notes, 3 the long one, 4 a root, 5 they are up, 6 the bump, 7 one more has hooked on. Each with the seconds since it was due: the horns are told SOON seconds before and wait for their moment in the sound thread, so that the beat is even whatever the pictures do. Whoever sits in the cab has the engine under his feet and gets them louder. */
  sounds() {
    const { C, friends } = this, F = friends || [], at = (f) => [f.t.p[0], f.t.p[1] + 0.3, f.t.p[2]], far = this.spot(TURN - 42), blow = (n, a, p, long, wait) => { const e = C.cam?.position; C.noise('haul', a * (C.S.cam ? 1.7 : 1), p, { n, long, wait: max(0, wait), far: e ? hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z) : 0 }); }; for (const [q, age] of this.cues.splice(0)) {
      if (q < 4) { const long = q === 3 ? LONG : SHORT, w = SOON - age, n = this.n + (q === 3 && this.ph > LONG ? 1 : 0); if (!F.length) blow(0, 0.7, this.spot(RIM - 10), long, w); F.forEach((f, i) => { if (f.on || !i) blow(i, q === 3 ? LOUD : 0.85 * LOUD, at(f), long - 0.02 * i, w); }); if (n > 4) blow(2, 0.9 * LOUD, far, long * 0.95, w); }
      if (q === 4) this.look?.tear(this.torn); if (q === 6) { const T = C.truck, p = T.point([0, 0, T.S.zR - 1]); C.noise('body', 0.55, p); C.noise('clank', 0.8, p); } if (q === 7) C.noise('clank', 0.8, at(F[1] || F[0]));
      if (q === 5) { const p = this.spot(HOME - 6); for (let k = 0; k < 3; k++) C.noise('cheer', 0.7, p, { f: 0.5 + 0.08 * k, size: 0.84 }); for (const [t, long] of TUNE) { F.forEach((f, i) => blow(i, LOUD, at(f), long, 0.55 + t * 0.36)); blow(2, 0.8 * LOUD, far, long, 0.55 + t * 0.36); } }
    }
  }
  /** All lamps go with the horn, hers as well and those of the line behind: whoever has the sound off sees the beat. As long as they only hang there, the Dutch stand on their brakes, and that is what one sees of them in the white. */
  lamps(dt) {
    const { C, tug, now } = this, K = of(C.caravan); const p = this.ph / this.len * SIX, s = SHORT / this.len * SIX, long = now === 'pulls' && this.n >= 0 && this.ph < LONG ? 1 : 0, on = long || (now === 'pulls' && ((p > 4 && p < 4 + s) || (p > 5 && p < 5 + s))) ? 1 : 0; this.beat = lerp(this.beat, on, 1 - exp(-dt * 24)); this.look?.hint(long ? 2 : on); if (tug && !this.given) { const [, m] = C.dutch(); this.nspin = lerp(this.nspin, long ? -4 : now === 'falls' && tug.u > RIM ? -3 : 0, 1 - exp(-dt * 8)); this.works(tug.T, tug, this.nspin, long, dt); m?.lights?.(1, on || (now === 'falls' && tug.u > RIM - 2.4) || ['hangs', 'ropes', 'slips'].includes(now) || (now === 'home' && this.t < 3.2) ? 1 : 0); m?.update?.(tug.T, 0.2); }
    if (on && now === 'pulls' && (this.glowT = (this.glowT || 0) - dt) < 0) { this.glowT = 0.10; for (const t of [C.truck, ...(this.friends || []).map((f) => f.t)]) this.look?.glow(t); } if (!on) this.glowT = 0;
    for (const f of this.friends || []) f.m.lights?.(on ? 2 : 1, on); if (this.lit !== null && now === 'pulls') C.S.lights = on ? 2 : 1; if (on && K?.on) for (let i = 0; i < K.n; i++) { const r = i * 32; if (K.rows[r + 31] & 64 && hypot(K.rows[r] - C.truck.p[0], K.rows[r + 2] - C.truck.p[2]) < 95) K.rows[r + 19] = 6; }
  }
  /** What one sees of it. As long as she rolls the eye stays behind her and only goes up a little, so that one sees over her load how they go over. Once she stands it comes round to her right by a third of a right angle and up, slowly: she on the left, the rim, and behind it the Dutch on their ledge. That one view stays until they are up and the French have backed away from her tail, where the eye wants to be, for nobody has to steer; or it goes back at once if somebody drives on. (It used to swing out while one had to brake, then on to 72 degrees beside her, 21 m off and 14 m up, and back at 44 degrees a second.) Whoever moves the mouse has his own view (eye.js), and your co-driver does not turn it to himself. */
  view() {
    const { C, now, t } = this, { S, truck: T } = C; if (S.mode !== 'drive') return; const W = this.eye ||= { at: [0, 0, 0] }, stands = now === 'slips' || now === 'pulls' ? 1 : now === 'hangs' || now === 'ropes' ? smooth(1.4, 0.5, abs(T.speed)) : now === 'home' && t < 2.4 && T.speed < 0.8 ? 1 : 0; if (now === 'without' || (now === 'home' && !this.friends)) return;
    const p = this.spot(this.tug.u - 0.5 * (this.tug.u - HOME > 6 ? 1 : 0)); W.at[0] = p[0]; W.at[1] = p[1] + 1; W.at[2] = p[2]; W.alone = true; W.yaw = 0.52 * stands; W.up = now === 'home' && !stands ? 0 : lerp(0.09, 0.15, stands); W.far = 5.4 * stands; W.share = 0.17 * stands; W.secs = now === 'home' ? 1.6 : 2.6; S.wish = W;
  }

  // ---------- keys ----------
  key(code) {
    const { C, now } = this, foot = C.S.mode === 'foot'; if (!this.busy || now === 'without' || (!foot && C.S.mode !== 'drive') || (foot && code !== 'KeyQ')) return false; if (code === 'KeyQ') { if (now === 'hangs') this.rope(); else if (now === 'pulls' || now === 'slips') C.say('It is on. [S], on the long one.', 2.5); return true; } if (now !== 'pulls' && now !== 'slips') return ['KeyB', 'KeyJ', 'KeyU'].includes(code);
    if (code === 'KeyT' || code === 'KeyG') C.say('The winch alone cannot hold them. [S], on the long one.', 3); return ['KeyT', 'KeyG', 'KeyL', 'KeyK', 'Period', 'Comma', 'KeyX', 'KeyB', 'KeyJ', 'KeyU', 'KeyE'].includes(code);
  }
  offer() { const { now } = this; if (!this.busy || now === 'without') return null; if (now === 'falls') return this.told.has('stop') ? [['S', 'Stop']] : null; if (now === 'hangs') return this.reaches() ? [['Q', 'The cable to their tail']] : this.her > RIM - 3 ? [['S', 'Back a little']] : [['W', 'Closer']]; return now === 'pulls' || now === 'slips' ? [['S', 'On the long one']] : null; }
}

// ---------- your co-driver at the rim ----------
/** While they hang there nobody stays in the seat: out, and to the hook at the bumper, so that it goes quickly when [Q] is pressed. When she moves again, back in. */
function* ready(crew, chain) { const ned = chain.tug.T, T = chain.C.truck; crew.aim = () => ned.point([0, 0.6, ned.S.zR]); yield* crew.leave(); yield* crew.bring(crew.spot(-0.10, 2.76, 2.4, { wide: 0.13, split: 0.12 }), 3.4); while (chain.now === 'hangs' && abs(T.speed) < 0.4) yield; crew.aim = null; yield* crew.home(); }
/** Out, the hook off the bumper, a run to the rim, and there it flies down to them: somebody catches it. In the manner of crew.js, whose hands and feet these are (this: the Crew). */
function* lower({ chain, ned, r }) {
  yield* this.leave(); yield* this.unship(1); const p = chain.spot(RIM - 1.5, chain.her > RIM - 7 ? 1.8 : 0.9), G = { x: p[0], z: p[2], yaw: this.head, wide: 0.17, split: 0.24 }; this.haul(G, false, { v: 4.3 }); yield* this.till(0.25); this.pull = 0; this.aim = () => ned.point(r);
  this.touch(1, () => this.me(-0.34, 1.02, -0.42), 0.30, { k: 0.25 }); yield* this.wait(0.30); this.pull = -0.45; this.touch(1, () => this.me(-0.20, 1.72, 0.50), 0.26, { k: 0.3, s: 1 }, () => this.dir(-0.05, -0.50, 0.05)); yield* this.wait(0.20);
  const from = this.hands[1].v.p.slice(), to = ned.point(r), t0 = this.t, F = 0.95; this.hook.by = 0; this.hook.set(() => { const u = Math.min(1, (this.t - t0) / F); return { p: [0, 1, 2].map((k) => lerp(from[k], to[k], u) + (k === 1 ? 4 * u * (1 - u) * 1.15 : 0)) }; }); this.free(1); this.pull = 0; yield* this.wait(F + 0.12); this.aim = null;
}
/** And there he stays and gives the beat with both arms: up on the two short ones, down with the whole back on the long one. Everybody in the chain can see him, also whoever hears nothing. */
function* conducts(crew, chain) {
  const p = chain.spot(RIM - 2.6, 2.1), yaw = crew.head + Math.PI, on = () => chain.now === 'slips' || chain.now === 'pulls'; crew.aim = () => { const q = chain.C.truck.p; return [q[0], q[1] + 0.8, q[2]]; }; crew.go({ x: p[0], z: p[2], yaw, wide: 0.19, split: 0.10 }, { v: 2.2 }); yield* crew.till();
  let high = 0.3; const arm = (s) => () => { const e = s ? -1 : 1, k = high; return { p: crew.me(e * lerp(0.30, 0.46, sin(k * 3.1)), lerp(0.98, 2.02, k), lerp(0.20, 0.12, k) + 0.30 * sin(k * 3.14)), b: crew.dir(-e * 0.15, lerp(0.35, 1, k), 0.5), f: 0.9, w: 0, e: 0.25, k: 0 }; }; crew.hold(0, arm(0), 0.4); crew.hold(1, arm(1), 0.4);
  while (on()) { const { ph, len, n, now } = chain; let to = 0.35, w = 9; if (now === 'pulls') { if (n >= 0 && ph < LONG) { to = 0; w = 13; } else { const a = len * 4 / SIX, b = len * 5 / SIX; to = ph < a - 0.16 ? 0.30 : ph < b - 0.12 ? 0.68 : 1; w = 15; } } high += (to - high) * (1 - exp(-w / 60)); crew.pull = now === 'pulls' && n >= 0 && ph < LONG ? 0.9 : 0; yield; }
  crew.pull = 0; if (chain.up) { const t0 = crew.t, up = (s) => () => { const e = s ? -1 : 1; return { p: crew.me(e * 0.42, 1.98 + 0.05 * sin((crew.t - t0) * 11 + s), 0.10), b: crew.dir(-e * 0.2, 1, 0.2), f: 0.9, w: 0, e: 0.2, k: 0 }; }; crew.hold(0, up(0), 0.25); crew.hold(1, up(1), 0.25); yield* crew.wait(1.9); } crew.aim = null; crew.rest(0, 0.5); crew.rest(1, 0.5); yield* crew.home();
}
