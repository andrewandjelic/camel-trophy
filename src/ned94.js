/* The Dutch truck on the way up to the Abra del Acay, April 1994: the first minute and the last slope. Before sunrise it stands dead in the snow, a metre before her bumper: she shoves it until its engine fires, with a bang. Then its two red lamps are all there is to see of the road, and it knows the way. At the hairpin it drives straight on (chain94.js), and on the last slope it is stuck, and she shoves it once more, up and over into the sun.
 * It is a Tug (tug.js): on a line, without physics of its own, but pushed for real by her bumper. That it was the Dutch, the shove and the jars: ASSUMED. What is said stands in lines.js.
 *   const lead = new Ned94(climb); lead.reset(); lead.at(u): where it belongs when she is set down at metre u; lead.tick(h) every step of the physics, before hers; lead.step(dt) once a picture while one drives or walks
 *   lead.give(): the Tug, for whoever wants to play with it (chain94.js); lead.back(mode, u) takes it back. lead.lamps(on, brake). lead.runs: its engine is to be heard (din.js, trucks)
 * mode: dead (it is shoved), leads, lent, ahead (from the hairpin to where it gets stuck), stuck, push, tops (over the pass, to where it parks), there; and '': nobody leads, it stands at the pass, where main.js has put it.
 * What it wants of the Climb: dutch() => [ned, its model], world, truck, S, storm, chain, noise, say, call, radio(id, secs), fx, dust, caravan() and park(); all but the first four may be missing: in Node they are. */
import { clamp, lerp, smooth } from './world.js'; import { place, reach, drop, keeps, PASS, APEX, BROOK, ICE } from './andes.js'; import { Tug, road, behind, brink, crumbles, leads } from './tug.js';
/** Metres of the road, always of its middle. DEAD: where it stands at first. COUGHS: where its clutch comes in, for how long, s, and how hard that brakes. FIRES: where the engine catches if it rolls fast enough (WAKES, m/s), ANYHOW: where it does in any case. HELPS: N, an unseen hand that shoves with her, or it would take 17 seconds in place of 12. OVER: where it drives straight on. STUCK, LEAST: where its wheels spin on the last slope, and how far it slides back at the most. UP: from there on it goes by itself. STOPS: where it parks. */
export const DEAD = 19.6, FIRES = 60, STUCK = 613, UP = 698; const COUGHS = [[33, 0.45, 0.5], [46, 0.6, 0.5]], WAKES = 14 / 3.6, ANYHOW = 72, HELPS = 1900, OVER = 440, LEAST = 596, STOPS = PASS + 21, NEAR = 5.05, BREAKS = 6 / 3.6;      // NEAR: closer than that, middle to middle, they touch. BREAKS: so much faster than it, m/s, and a jar is gone
const pull = (v) => (typeof v === 'function' ? v() : v), R = () => Math.random() - 0.5, PER = [373, 373, 215, 141], ease = (u, L) => { let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++; const [a, b] = [L[i], L[i + 1]]; return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); };      // PER: turns of the engine a minute for every m/s in each gear
/** How fast the two of them go at each metre of the last slope, m/s, when her foot is down: its own wheels bite again, and help as much as that takes. */
const PACE = [[596, 2], [606, 2.6], [620, 4.8], [650, 7.4], [680, 9.4], [700, 10]];
/** The line it drives: past the hole on the right (keeps(), andes.js), and up at the pass over to the left, where nobody has to get by. */
const LANE = [[0, 0], [PASS + 2, 0], [PASS + 17, 3.1], [PASS + 60, 3.1]];

export class Ned94 {
  constructor(C) { this.C = C; [this.ned, this.model] = C.dutch(); this.line = road(0, PASS + 34, (u) => ease(u, LANE) + keeps(u)); this.tug = new Tug(C.world, this.line, this.ned); this.mode = ''; this.due = []; this.was = 14; this.clear(); this.covers(); if (globalThis.document) import('./pane.js').then((m) => { this.pane = m; }); }      // pane.js: her windscreen. It is there long since, but in Node nobody has one
  /** The brook at metre 62 and the spring on the last slope have frozen right across the road, and all of that lies under a hand of new snow: whoever took fright at the bang and stood there with her rear wheels did not get away any more, and nobody can shove from ice. One still sees them. */
  covers() { const W = this.C.world; if (!W.glass) return; for (const [a, b] of [[BROOK - 3, BROOK + 3], [ICE[0] - 2.5, ICE[1] + 2.5]]) for (let u = a; u <= b; u += 0.12) for (let v = -3.2; v <= 3.2; v += 0.12) { const p = place(u, v), k = W.cell(p.s, p.d); if (W.glass[k] > 110) W.glass[k] = 110; } }
  clear() { this.t = this.since = 0; this.due.length = 0; this.clutch = this.lean = 0; this.coughs = 0; this.want = 0; this.quick = 1.7; this.brake = this.lit = this.dim = 0; this.gear = 1; this.told = new Set(); this.hits = 0; this.apart = 9; this.lost = 0; this.jars = 3; this.over = false; this.fast = 0; this.whole = null; this.idle = 0; this.rpm = 0; this.smoke = this.cloud = 0; this.gap = 0; if (this.C.storm) this.C.storm.black = 0; }
  reset() { this.held = null; if (this.black > 0) this.sooty(0); this.was = 14; this.at(14); }
  /** She stands at metre u of the road, behind a black screen: it is where it would be if both had come by the road. Whoever has asked for the winch slope or the hairpin has them to himself: there they are up on the last slope already. */
  at(u) {
    this.here = u; this.puts = this.C.truck?.puts; this.clear(); this.gently(this.C.truck, false); if (this.view && this.C.S.wish === this.view) this.C.S.wish = null; const N = this.tug, { ned } = this; if (u < FIRES - 4) { this.mode = 'dead'; N.on(this.line, Math.max(DEAD, u + 5.6)); N.v = 0; this.coughs = COUGHS.filter(([m]) => m < N.u + 3).length; } else if (u < OVER && !['short', 'bend'].includes(this.C.show?.id)) { this.mode = 'leads'; N.on(this.line, u + 12); N.v = 0; this.lit = 1; } else if (u < STUCK) { this.mode = 'stuck'; N.on(this.line, STUCK); N.v = 0; this.lit = 1; } else { this.mode = ''; this.engine(0, 0, 0); this.lamps(0, 0); this.C.park?.(); return; }
    ned.lineSet = null; ned.mended = true; ned.awake = -1; ned.v.fill(0); ned.om.fill(0); N.look(0); this.engine(0, 0, 0); this.lamps(this.lit, 0);
  }
  /** Hands it over, and takes it back at metre u of the road, where it goes on in that mode. */
  give() { this.mode = 'lent'; return this.tug; }
  back(mode = 'ahead', u = this.tug.u) { const v = this.tug.v; this.tug.on(this.line, u); this.tug.v = v; this.mode = mode; this.lit = 1; this.since = 0; }
  lamps(on, brake) { this.model?.lights(on, brake); }
  /** Nothing to press here but [W]; and while she shoves, nobody offers to let air out of her tyres. */
  key() { return false; } offer() { return this.mode === 'push' && Math.abs(this.C.truck.speed) > 0.3 ? [] : this.mode === 'dead' && this.idle > 3 ? [['W', 'Push']] : null; }
  /** Whether one hears its engine: main.js hands it to din.js then. */
  get runs() { return this.ned.engineOn && !!this.mode; }
  /** So many seconds from now. */
  soon(t, f) { this.due.push([t, f]); }
  once(id) { return this.told.has(id) ? false : (this.told.add(id), true); }
  say(id, secs) { this.C.radio?.(id, secs); }
  /** A place on it: x to its left, y over the ground, z ahead. */
  on(x, y, z) { return this.ned.point([x, y - this.ned.S.cg, z]); }

  // ---------- every step of the physics ----------
  tick(h) {
    const { tug: N, ned, C, mode: m } = this, T = C.truck, drive = C.S.mode === 'drive'; if (T.puts !== this.puts) { this.puts = T.puts; const q = m === 'lent' && C.chain?.busy ? null : C.world.on(T.p[0], -T.p[2], 12); if (q && Math.abs(q.u - this.here) > 4) return this.at(q.u); }      // somebody has set her down, maybe right inside it: it goes where it belongs before the first step
    { const k = drive ? this.white() : 0; if (k > 0) brink(T, C.world, k, C.u); else if (drive || C.S.mode === 'foot') crumbles(T, C.u); } if (!m || m === 'lent' || m === 'there') return;      // the hand at the broken edge also holds her while he is out to look at it: she went down the mountain without him, two seconds after he had shut the door
    if (this.whole !== null) { if (T.damage > this.whole) T.damage = this.whole; else this.whole = T.damage; }      // shoving costs her nothing: it is asked of her
    if (m === 'dead') { if (drive) behind(T, ned); this.lean = N.pushed > 300 ? 0.7 : this.lean - h; this.clutch -= h; const c = COUGHS[this.coughs - 1]; N.step(h, { drive: this.lean > 0 ? HELPS : 0, hold: this.clutch > 0 ? c[2] : this.lean > 0 || N.v > 0.3 ? 0 : 1 }); if (N.v < -0.4) N.v = -0.4; return; }      // nobody leans on it: its handbrake holds
    if (m === 'stuck' && drive && this.gap < 13) behind(T, ned, 0.6); if (m === 'push') { if (drive) behind(T, ned); const on = this.gap < 5.3 && T.input.throttle > 0.3, to = ease(N.u, PACE); N.step(h, { drive: this.lean > 0 ? 2500 + (on ? clamp(5200 * (to - N.v), 0, 6500) : 0) : 1500 }); if (on) N.v += clamp(T.speed - N.v, -1.5, 0.5) * 2.5 * h; this.lean = N.pushed > 300 ? 0.6 : this.lean - h; if (N.v < -0.9) N.v = -0.9; if (N.u < LEAST && N.v < 0) { N.v = 0; N.r = LEAST + N.S.zR; } return; }
    if (drive && this.gap < 13) behind(T, ned, 0.35); N.step(h, { want: this.want, quick: this.quick });      // whoever shoves him along stays behind him, too
  }
  /** How thick the white is where a hand on the valley side keeps her on the road: not at the broken edge, that is a trial, and not where one sees. */
  white() { const u = this.C.u; return (u > 64 && u < 246) || (u > 290 && u < 430) || (u > 480 && u < UP) ? smooth(0.012, 0.022, this.C.storm?.thick ?? 0.04) : 0; }

  // ---------- once a picture ----------
  step(dt) {
    const { C, tug: N, ned } = this, { S, u } = C, T = C.truck, v = T.speed, drive = S.mode === 'drive'; if (C.storm && C.storm.holds !== this.held) C.holds = this.held = C.storm.holds; if (Math.abs(u - this.was) > 9 && !(this.mode === 'lent' && C.chain?.busy)) this.at(u); this.was = u; const m = this.mode; if (this.cloud > 0) { this.cloud = Math.max(0, this.cloud - dt); const t = 2.6 - this.cloud; if (C.storm) C.storm.black = drive && (S.cam === 1 || S.cam === 2) ? smooth(0.16, 0.42, t) * (1 - smooth(0.85, 2.3, t)) : 0; }      // in the cab one sits in the middle of that cloud: night for a second, and out of it come two red lamps
    if (m === 'leads' && this.since > 3) this.whole = null; this.t += dt; if (this.black > 0) this.sooty(Math.max(0, this.black - dt / (this.black > 0.5 ? 38 : 70))); this.since += dt; for (let i = this.due.length; i--;) if ((this.due[i][0] -= dt) <= 0) this.due.splice(i, 1)[0][1](); if (m === 'lent' && u < PASS) S.said.add('ahead'); if (!m || m === 'lent') return; const gap = this.gap = N.u - u; let spin = 0, brake = 0, load = 0; this.touch(dt, gap, v); this.gently(T, gap < 6.6 && gap > 0); if (m === 'leads' || m === 'ahead' || m === 'stuck' || m === 'push') S.said.add('ahead');      // what air.js has to say about soft tyres in deep snow has to wait until she is over the pass (its own word for it is 'ahead'): the ledge below the last bend is full of it, and it spoke right before 'STOP!', and in the bend itself as long as chain94.js had the truck ('lent')
   
    if (drive && m === 'leads') this.sees(gap, 0.4); if (m === 'dead') { this.starts(dt, gap, v, drive); spin = this.clutch > 0 ? -0.55 * N.v : 0; }
    else if (m === 'leads') {
      if (N.u > OVER && gap < 60 && this.once('over')) { const yes = C.chain?.takes?.(); if (yes || this.mode === 'lent' || C.chain?.busy) { this.mode = 'lent'; return; } } if (N.u > APEX + 21) this.go('ahead'); if (this.since < 0.75) { spin = this.t < 1.2 ? 0 : 4.5 * smooth(0, 0.25, this.since); this.want = Math.max(N.v, v + 1.6); this.quick = 4; load = 1; } else { this.want = gap < -1 ? clamp(v + 0.4 * (-gap - 13), 0, 9) : leads(N.u, gap, v); if (this.since < 3) this.want = Math.max(N.v, v + 2.2, 5); else if (this.since < 10) this.want = Math.min(this.want, Math.max(2.5, v + 2.4)); this.quick = this.since < 6 ? 2.2 : 1.7; }
      if (gap < -45 && u < 340) { N.on(this.line, u + 75); N.v = 0; } this.waits(dt, gap);      // whoever has left it far behind in the white meets two red lamps again further up, where nobody has seen it come
    } else if (m === 'ahead') { this.want = Math.min(30 / 3.6, 1 + 0.9 * Math.max(0, STUCK - N.u), gap < 0 && gap > -13 ? Math.max(0, v + 0.5 * (-gap - 7.5)) : 99); this.quick = 1.9; if (N.u > STUCK - 0.6) this.go('stuck'); if (gap < -12) this.at(u); }
    else if (m === 'stuck') { const p = this.since % 2.6; if (gap < 18 && gap > 0 && N.u > LEAST + 0.02) { this.want = gap > 8.5 ? -0.8 : -0.35; this.quick = 0.9; } else { this.want = 0; this.quick = 3; } if (N.u <= LEAST) { this.want = 0; N.v = 0; } if (drive && gap < 9.5) this.sees(gap, smooth(9.5, 7, gap)); spin = N.v < -0.05 ? 3.2 : p < 1.7 ? 4.2 * smooth(0, 0.3, p) : 0; load = spin > 1 ? 1 : 0; brake = !load && N.v > -0.05 ? 1 : 0; if (gap < NEAR + 0.02 && gap > 3) this.go('push'); if (gap < -8) this.at(UP); }
    else if (m === 'push') { if (drive) this.sees(gap); if (S.auto !== false && T.gear === 2 && v < 2.4 && !(T.shiftT > 0) && !T.track) T.shift(1); spin = 1.1 + 1.4 * (0.5 + 0.5 * Math.sin(this.t * 3.1)); load = 1; if (N.u >= UP) this.tops(); else if (gap < -8) { this.go('tops'); this.late = true; } }
    else if (m === 'tops') { const l = STOPS - N.u; this.want = Math.min(this.late ? 6 : Math.max(4.4, 7.5 - this.since), Math.sqrt(Math.max(0, 1.9 * l)), gap < 0 && gap > -16 && Math.abs(C.v) < 2.4 && l > 14 ? Math.max(0, v + 0.5 * (-gap - 7.5)) : 99); this.quick = 1.4; brake = this.want < N.v - 0.25 ? 1 : 0; if (l < 0.25) { N.v = 0; N.look(0); this.mode = 'there'; this.since = 0; ned.still = true; ned.awake = 0; } }
    else if (m === 'there') { if (this.since > 3.2 && drive && !this.late && Math.abs(v) < 5 && this.near(6, 27) && this.once('ball')) this.ball(); if (this.since > 9 && ned.engineOn) { this.lit = 0; this.engine(dt, 0, 0); this.lamps(0, 0); C.noise?.('latched', 0.5, this.on(-0.8, 1.2, 0.2)); } if (!ned.engineOn) { this.mode = ''; return; } }
    if (this.mode === 'leads' && this.since > 0.75) brake = this.want < N.v - 0.25 || (this.want < 0.3 && N.v < 0.4) ? 1 : 0; this.brake = brake ? Math.max(this.brake, 0.22) : this.brake - dt; const b = this.brake > 0;      // a brake lamp burns for a quarter of a second at least
    const a = dt > 0 ? (N.v - this.fast) / dt : 0; this.fast = N.v; N.look(dt, spin); if (m !== 'dead' || this.mode !== m) this.engine(dt, load || (b ? 0 : clamp(0.38 + 0.5 * a + 0.06 * N.v, 0.15, 1)), spin); else this.engine(dt, 0, 0);
    this.lamps(this.lit > 0 && !(this.dim > 0) ? 1 : 0, b && this.lit > 0); this.dim -= dt; this.flies(dt, spin);
  }
  go(mode) { this.mode = mode; this.since = 0; if (mode === 'tops') this.C.S.said.delete('ahead'); if (mode === 'stuck') { this.jars = 3; this.over = this.late = false; this.apart = 9; this.whole = null; } if (mode === 'push') { this.lean = 0.5; this.whole = this.C.truck.damage; } }

  /** Bumper to bumper for half a minute: that is asked of her, so nothing bends deep, and nothing that hangs on her front wears through and falls off. */
  gently(T, on) {
    if (on === !!this.soft) { if (on && this.worn) this.worn[0].forEach((p, i) => { if (p.worn > this.worn[1][i]) p.worn = this.worn[1][i]; }); return; } if (this.soft) delete this.soft.mark; this.soft = on ? T : null; this.worn = null; if (!on) return; const mark = T.mark; T.mark = (r, dent, ...a) => mark.call(T, r, Math.min(dent, 0.045), ...a); const P = pull(this.C.crew)?.model?.pieces; this.worn = P ? [P, P.map((p) => p.worn)] : null;
  }

  // ---------- the shove ----------
  starts(dt, gap, v, drive) {
    const { C, tug: N, ned } = this, T = C.truck, here = drive && Math.hypot(ned.p[0] - T.p[0], ned.p[2] - T.p[2]) < 16; C.S.said.add('smoke'); if (here && this.since > 0.7 && this.once('dutch')) C.say?.('The Dutch. Who else. Nose to their tail, and push!', 4.2); if (this.since > 0.35 && this.once('hoots')) this.hoots(3, 0.1, 0.62); this.idle = here && Math.abs(v) < 0.3 && T.input.throttle < 0.05 && N.u < DEAD + 6 ? this.idle + dt : 0; if (this.idle > 6) { this.idle = -9; C.say?.('[W]. They will not push themselves.', 4); this.hoots(2, 0.4, 0.5); } if (gap < 7.5 && this.whole === null) this.whole = T.damage; if (gap > 9) this.whole = null;
    if (drive) this.sees(gap, lerp(-0.3, 1, smooth(33, 24, C.u)) * smooth(49, 46, C.u));      // but under the banner at metre 34 the eye has to duck: its sheet hangs from 4.0 to 5.5 m over the road
    const c = COUGHS[this.coughs]; if (c && N.u > c[0] && N.v > 1.2) { this.coughs++; this.clutch = c[1]; const n = this.coughs - 1; C.noise?.('cough', 0.85 + 0.15 * n, this.on(-0.5, 0.5, -2.1), { n }); this.soot(5 + 5 * n, 0.45 + 0.2 * n, 0.12); this.soon(0.30, () => this.soot(4 + 4 * n, 0.4 + 0.25 * n)); if (n) { this.soon(0.62, () => this.soot(7, 0.7)); this.lit = 1; this.dim = 0.42; this.soon(0.64, () => { this.dim = 9; }); this.soon(0.95, () => this.mode === 'dead' && this.say('ned-nearly', 1.4)); } }      // the second time it nearly catches: two shots, and its lamps glow for a moment
    if (N.u > ANYHOW || (N.u > FIRES && N.v > WAKES)) this.fires(); else if (gap < -9 && Math.abs(gap) > 9) { this.want = 3.6; N.v = Math.max(N.v, Math.min(3.6, N.v + 1.1 * dt)); }      // she has squeezed past: those behind shove it
  }
  /** BANG. It leaps forward. A black cloud over her bonnet, the snow jumps off its roof, two red lamps. */
  fires() {
    const { C, tug: N } = this; this.go('leads'); this.clutch = 0; this.coughs = 9; N.v = Math.max(N.v, C.truck.speed) + 0.9; this.lit = 1; this.dim = 0.16; this.soon(0.30, () => { this.dim = 0.09; }); this.smoke = 1; this.cloud = 2.6; this.want = N.v; C.noise?.('bang', 1, this.on(-0.55, 0.5, -2.2)); C.shake?.(0.34); this.soot(34, 1, 0, true); this.soon(0.10, () => this.soot(22, 1, 0, true)); this.soon(0.34, () => this.soot(14, 1, 0, true)); this.soon(0.7, () => this.soot(10, 0.9)); this.soon(1.9, () => { if (C.S.task || C.u < LAMPS.from - 1 || C.u > LAMPS.from + 28 || C.run) return; C.due = LAMPS; C.rests = 0; }); this.slides(); this.hits = 0; this.soon(0.55, () => this.sooty(1)); this.soon(0.30, () => this.pane?.soot(1));
    this.soon(0.85, () => this.say('ned-runs', 2.2)); this.hoots(3, 1.5, 0.34); this.soon(1.2, () => C.noise?.('cheer', 0.7, this.after(16), { f: 0.52, size: 0.84 })); this.soon(1.7, () => C.noise?.('laugh', 0.6, this.after(13), { f: 0.49, size: 0.86 })); this.soon(5.2, () => this.say('ned-rolls', 2));
  }
  /** A place so many metres behind her on the road, at the height of a mouth. */
  after(m) { const { C } = this, p = place(Math.max(1, C.u - m), 0.4); return [p.s, C.world.height(p.s, -p.d) + 1.6, -p.d]; }
  /** Those behind her lean on their horns, one after the other. */
  hoots(n, first, every) { const { C } = this; for (let k = 0; k < n; k++) this.soon(first + every * k + 0.12 * Math.random(), () => { const K = pull(C.caravan), L = K?.on ? K.near(150).filter((t) => t !== this.ned && (t.p[0] - C.truck.p[0]) * C.truck.R[2] + (t.p[2] - C.truck.p[2]) * C.truck.R[8] < -3) : [], t = L[k % Math.max(1, L.length)], p = t ? [t.p[0], t.p[1] + 0.3, t.p[2]] : this.after(16 + 7 * k); C.noise?.('honk', 0.75, p, { n: k % 3, long: 0.22 + 0.2 * Math.random() }); }); }
  /** What one has to see is right before her bumper, and her own load hides it. So the eye goes up a little (k: how much of it) and looks down over her roof at the tail of the other. It stays behind her: while she shoved it used to stand 36 degrees round to the side, half a metre over the slope, with banner poles and stones before the lens, and when the engine fired it swung round behind her at 28 degrees a second, just when one had to steer. */
  sees(gap, k = 1) { const { C } = this, W = this.view ||= { up: 0, far: 0, secs: 2.2 }; if (gap > 24 || gap < 3) return; W.up = 0.15 * k; W.far = 0.4 * Math.max(0, k); C.S.wish = W; }

  // ---------- on the road ----------
  /** She falls behind: it stands and waits with its brakes on, and hoots now and then. */
  waits(dt, gap) {
    const { C } = this, busy = C.run?.q.line; if (gap > 30 && !busy) { this.lost += dt; if (this.lost > 1.2 && this.lost - dt <= 1.2 || Math.floor((this.lost - 1.2) / 3) !== Math.floor((this.lost - 1.2 - dt) / 3) && this.lost > 1.2) { C.noise?.('toot', 0.8, this.on(0, 1, 1.9), { n: 1 }); if (this.lost > 3.5 && this.once('come')) this.say('ned-come', 1.8); } } else if (gap < 26) { this.lost = 0; this.told.delete('come'); }
    const g = C.storm?.gustiness || 0; if (g > 0.55 && gap > 6 && (this.call = (this.call || 0) - dt) < 0) { this.call = 0.95; C.noise?.('toot', 0.9, this.on(0, 1, 1.9), { n: 1, long: 0.34 }); }      // in a gust there is nothing left of it but its horn
  }
  /** Her bumper and its tail: a jar gone, or a good morning. */
  touch(dt, gap, v) {
    const { C, tug: N, mode: m } = this, hit = gap < NEAR && gap > 2.5; if (!hit) { this.apart += dt; this.close = gap > NEAR + 0.9 || !this.close ? v - N.v : Math.max(v - N.v, this.close - 1.2 * dt); return; } const was = this.apart; this.apart = 0; if (was < 0.5 || this.since < 0.8 && m !== 'push') return; const hard = Math.max(this.close || 0, v - N.v);      // close: how much faster she was, measured a stride before they touch: from there on a cushion of snow takes the worst of it (behind(), tug.js)
    C.truck.bump('body', clamp(0.10 + 0.20 * hard, 0.12, 0.6), [0, -0.1, 2.3]);      // one hears it all the same: her bull bar on its spare wheel
    if (m === 'leads') { this.hits++; if (this.once('morning')) this.soon(0.5, () => this.say('ned-morning', 1.8)); else if (this.hits % 3 === 0) C.noise?.('toot', 0.7, this.on(0, 1, 1.9), { n: 1 }); } else if ((m === 'push' || m === 'stuck') && hard > BREAKS && this.jars > 0) { this.jars--; C.noise?.('glass', 0.8, this.on(0.2, 1.1, -1.9)); this.spills(hard); if (this.jars === 2) this.soon(0.6, () => this.say('ned-sauce', 2)); else if (!this.jars) this.soon(0.6, () => this.say('ned-all', 1.6)); }
  }
  /** Up: it drives off, the horns from below. */
  tops() { this.go('tops'); this.over = true; this.whole = null; this.C.noise?.('toot', 0.9, this.on(0, 1, 1.9), { n: 1 }); this.hoots(3, 0.9, 0.5); if (this.mode === 'tops' && this.once('count')) [['ger-28', 3.0], ['fra-29', 5.6], ['ned-30', 8.2]].forEach(([id, t]) => this.soon(t, () => this.say(id, 1.6))); }      // up there they count who has come over: she is the last but one, and the Dutch are the thirtieth

  /** Whether she stands so far off, m, and with her windscreen towards them. */
  near(from, to) { const T = this.C.truck, q = T.toBody([this.ned.p[0] - T.p[0], 0, this.ned.p[2] - T.p[2]]), d = Math.hypot(q[0], q[2]); return d > from && d < to && q[2] > 0.55 * d && T.up > 0.8; }
  /** They are up, they are the thirtieth, and one of them has a hand full of snow: out of his window, on to her windscreen. */
  ball() {
    const { C } = this, T = C.truck, dust = pull(C.dust), a = this.on(-1.15, 1.75, 0.35), secs = 0.80 + 0.024 * Math.hypot(a[0] - T.p[0], a[2] - T.p[2]), x = 0.36 - 0.3 * Math.random(), aim = () => T.on(x, 1.62, 0.72 + (T.S.zF - 1.27)), b = aim().map((q, i) => q + T.v[i] * secs), G = 9.81, k = 0.30, e = 1 - Math.exp(-k * secs), v = b.map((q, i) => (q - a[i] + (i === 1 ? G / k * secs : 0)) * k / e - (i === 1 ? G / k : 0)), SNOW = [0.80, 0.83, 0.88]; if (!dust?.bits) return; const { bits, powder } = dust;
    for (let i = 0; i < 6; i++) { bits.add(dust.T, a[0] + 0.05 * R(), a[1] + 0.05 * R(), a[2] + 0.05 * R(), v[0], v[1], v[2], i ? 0.045 : 0.080, 0, SNOW); const n = ((bits.i || bits.A.length / 16) - 1) * 16; bits.A[n + 12] = secs; bits.A[n + 13] = secs + 0.35; bits.A[n + 15] = b[1]; }      // it strikes the glass, not the ground (bits.js)
    this.soon(secs, () => {
      const p = aim(); C.noise?.('land', 0.42, p); C.shake?.(0.10); this.pane?.snowball(x);
      for (let i = 0; i < 18; i++) powder?.add(dust.T, p[0] + 0.3 * R(), p[1] + 0.2 * Math.random(), p[2] + 0.3 * R(), T.v[0] + 3.4 * R(), 1.2 + 3.6 * Math.random(), T.v[2] + 3.4 * R(), 0.16 + 0.16 * Math.random(), 0.7 + 0.7 * Math.random(), p[1] - 0.5, 0.5 + 0.4 * Math.random());
      for (let i = 0; i < 40; i++) bits.add(dust.T, p[0], p[1] + 0.1, p[2], T.v[0] + 4.6 * R(), 1 + 4.6 * Math.random(), T.v[2] + 4.6 * R(), 0.012 + 0.036 * Math.random(), 0, SNOW, 9);
    });
    this.soon(secs + 0.9, () => C.noise?.('laugh', 0.8, a, { f: 0.5, size: 0.84 })); this.soon(secs + 1.3, () => C.say?.('That is Dutch for thank you.', 3.2));
  }

  // ---------- what one hears and sees of it ----------
  engine(dt, load, spin) {
    const { ned, tug: N } = this, off = this.mode === 'dead' || (this.mode === 'there' && !this.lit) || !this.mode; if (off) { ned.engineOn = false; ned.rpm = 0; ned.input.throttle = 0; if (ned.eng) ned.eng.opacity = 0; this.rpm = 0; return; } const v = Math.abs(N.v) + 0.85 * Math.max(0, spin), P = PER; if (v * P[this.gear] > 2350 && this.gear < 3) this.gear++; else if (this.gear > 1 && v * P[this.gear] < 1150) this.gear--;
    const to = Math.max(780, v * P[this.gear] + 260 * load), k = this.since < 1.2 && this.mode === 'leads' && this.t > 1.2 ? 1900 * smooth(0, 0.35, this.since) * (1 - smooth(0.7, 1.2, this.since)) + 500 : 0; this.rpm += (Math.max(to, k) - (this.rpm || 420)) * Math.min(1, dt / 0.16) + (this.rpm ? 0 : 420); ned.rpm = this.rpm * (1 + 0.10 * this.smoke * Math.sin(this.t * 31) * Math.sin(this.t * 7.3)); ned.engineOn = true; ned.stalled = false; ned.input.throttle = clamp(load, 0, 1); this.smoke = Math.max(0, this.smoke - dt / 3.2); if (ned.eng) ned.eng.opacity = clamp(0.06 + 0.24 * load + 0.75 * this.smoke, 0, 1);
  }
  /** Black clouds out of its pipe. big: the bang: out from under its whole tail, over her bonnet and up past the roofs. */
  soot(n, a, late = 0, big = false) {
    if (late) return this.soon(late, () => this.soot(n, a, 0, big)); const fx = pull(this.C.fx), { ned, tug: N } = this; if (!fx) return; const e = ned.on(...ned.S.pipe), f = [ned.R[2], ned.R[5], ned.R[8]], l = [ned.R[0], ned.R[3], ned.R[6]]; for (let i = 0; i < n; i++) {
      const q = Math.random(), out = big ? 0.6 + 4.2 * q : 0.8 + 2.6 * q, s = 0.010 + 0.022 * Math.random(), x = big ? -1.7 * Math.random() ** 1.5 : 0.2 * R(), w = big ? 1.6 * R() - 0.7 : 0.9 * R() + 0.5 * q;      // the pipe is on its left: from there it rolls over to the right, where one sees it
      fx.puff.add({ x: e[0] + x * l[0], y: e[1] + 0.05 + 0.3 * Math.random(), z: e[2] + x * l[2], vx: N.v * f[0] - out * f[0] + w * l[0], vy: big ? 0.8 + 3.2 * Math.random() ** 1.6 : 0.4 + 1.1 * Math.random(), vz: N.v * f[2] - out * f[2] + w * l[2], sz: big ? 0.34 + 0.3 * q : 0.14, gr: (big ? 1.2 + 1.4 * Math.random() : 0.8) * (0.6 + 0.6 * a), life: big ? 1.5 + 2.8 * Math.random() : 0.9 + 1.4 * Math.random(), r: s, g: s * 0.96, b: s * 0.92, al: (big ? 0.78 : 0.42) * a }); }
  }
  /** She comes out of that cloud with black snow on her: what falls from now on covers it, within a minute. */
  sooty(k) { const m = pull(this.C.crew)?.model, c = m?.cap?.mesh?.material?.color; if (c) c.setRGB(1 - 0.80 * k, 1 - 0.815 * k, 1 - 0.83 * k); this.black = k; }
  /** Mama's sauce: out of its tail door, over her bonnet and on the snow, where it stays for a while. */
  spills(hard) { const dust = pull(this.C.dust), { ned } = this; if (!dust?.bits) return; const p = this.on(0.25, 1.05, -2.35), f = [ned.R[2], ned.R[5], ned.R[8]], l = [ned.R[0], ned.R[3], ned.R[6]]; for (let i = 0; i < 70; i++) { const q = Math.random(), b = 0.3 + (1.2 + 0.4 * Math.min(4, hard)) * q, w = 1.9 * R(); dust.bits.add(dust.T, p[0] + 0.3 * R() * l[0], p[1] + 0.3 * R(), p[2] + 0.3 * R() * l[2], ned.v[0] - b * f[0] + w * l[0], 0.3 + 1.6 * Math.random(), ned.v[2] - b * f[2] + w * l[2], 0.010 + 0.045 * Math.random() ** 2.5, 0, [0.62 + 0.14 * q, 0.165 + 0.05 * q, 0.018], 24); } }      // the orange red of tomatoes and oil, and never a darker one
  /** What lay on its roof all night jumps off with the bang. */
  slides() { const dust = pull(this.C.dust); if (!dust?.powder) return; const { ned } = this; for (const [x, y, z, a] of [[0.4, 2.15, -1.9, 0.5], [-0.4, 2.15, -1.9, 0.5], [0, 2.3, -0.8, 0.35], [0.7, 1.5, -2.2, 0.3], [-0.7, 1.5, -2.2, 0.3]]) { const p = this.on(x, y, z); dust.powder.burst(dust.T, p[0], p[1], p[2], ned.v[0] - 1.5 * ned.R[2], ned.v[2] - 1.5 * ned.R[8], a); } }
  /** What its wheels throw, and its smoke, with the shaders that are there for hers. */
  flies(dt, spin) {
    const { C, ned, tug: N } = this, fx = pull(C.fx), dust = pull(C.dust), W = C.world, e = C.cam?.position; if (!(dt > 0) || !fx || !dust || (e && Math.hypot(ned.p[0] - e.x, ned.p[2] - e.z) > 60) || (this.mode === 'dead' && N.v < 0.3)) return; if (!this.fx) this.fx = Object.assign(Object.create(fx), { acc: [0, 0, 0, 0, 0, 0] });
    for (const w of ned.wheel) { const g = w.g = W.ground(w.c[0], w.c[2], 1e9, w.g || {}); w.vf = N.v; w.slip = Math.abs(spin) > 0.35 ? Math.abs(spin) : 0; w.soft = g.soft || 0; w.sink = Math.min(w.soft, 0.15); w.wade = 0; w.N = 6800; w.Fx = 2400 + 3600 * Math.min(1, w.slip); w.contact = true; } ned.depth = 0; if (ned.engineOn) this.fx.truck(ned, dt, 0); dust.truck(ned, dt, 1, 0);
  }
}

// ---------- the two trials ----------
const CLOSE = [8.5, 25], G = (o) => Object.assign(o, { pays: true, clock: false }), near = (t) => (t.all > 0 ? t.in / t.all : 0), flags = (flag, u, tone) => { for (const e of [1, -1]) { const p = place(u, e * (e * drop(u) > 0 ? reach(u)[0] + 0.32 : reach(u)[1] + 0.55)); flag(p.s, p.d, p.yaw + Math.PI / 2 * e, tone); } };
/** Two red lamps, as far as metre 226, so that whoever has read the slip can still read the card of the broken edge: whoever has them 8.5 to 25 m before her (middle to middle) for nine tenths of the time has all of it. */
export const LAMPS = G({ id: 'thin', name: 'Two red lamps', from: 64, to: 226, lead: 8, ready: (C) => C.lead?.mode === 'leads' && (C.lead.t < C.lead.since + 0.1 || C.lead.since > 1.8), count: (t, c, C) => [C.lead?.mode === 'leads' ? `${Math.round(C.lead.gap)} m behind them` : 'Two red lamps'], brief: 'Two red lamps. Stay close, do not touch. When they flare, brake.', word: (t) => (t.pts === 100 ? 'Like a trailer.' : 'We never lost them. They never lost us.'),
  sets(C, { flag, board }) { flags(flag, this.from, 0); board(this.from, -1); },
  begin(C) { C.call?.('Left of us is air. A lot of it.', 2.6); Object.assign(C.S.task, { in: 0, all: 0, hits: 0, was: C.lead?.hits || 0, pts: 0 }); },
  step(C, r, dt) { const t = C.S.task, L = C.lead; if (L?.mode === 'leads' && L.since > 2.5) { t.all += dt; if (L.gap > CLOSE[0] && L.gap < CLOSE[1]) t.in += dt; t.hits = L.hits - t.was; t.gap = L.gap; } t.pts = Math.round(this.points(t)); return C.u > this.to ? 'over' : C.u < this.from - 24 ? 'off' : 0; },
  points: (t) => Math.min(t.hits ? 95 : 100, 100 * clamp(near(t) / 0.9, 0, 1)),
  tells: (t) => `${t.hits > 8 ? 'Bumper to bumper' : `Close behind them for ${Math.round(100 * near(t))} % of the way`}${t.hits ? `, and ${t.hits === 1 ? 'one bump' : `${t.hits} bumps`}` : ''}` });
/** Push!: forty for up and over, twenty for each jar that is still whole. */
export const PUSH = G({ id: 'ice', name: 'Push!', from: 590, to: UP, lead: 24, ready: (C) => ['stuck', 'push'].includes(C.lead?.mode), count: (t) => [`${t.jars} of 3 jars`], brief: 'Stuck on the last slope, with three jars of Mama’s sauce on board. Nose on, gently. Then push!', word: (t) => (!t.up ? '' : t.jars > 2 ? 'Up, and dinner is safe.' : t.jars ? 'Up. There is still sauce for some of us.' : 'Up. Dinner is plain pasta.'),
  sets(C, { flag, board }) { flags(flag, this.from, 0); flags(flag, this.to, 1); board(this.from, 1); },
  begin(C) { C.call?.('Nose on. Gently!', 2); Object.assign(C.S.task, { jars: C.lead?.jars ?? 3, up: false }); },
  step(C) { const t = C.S.task, L = C.lead; t.jars = L?.jars ?? 3; if (L?.over) { t.up = true; return 'over'; } return C.u > PASS + 6 ? 'over' : C.u < this.from - 30 ? 'off' : 0; },
  points: (t) => (t.up ? 40 + 20 * t.jars : 10),
  tells: (t) => (!t.up ? 'somebody else has shoved them up' : t.jars > 2 ? 'three jars, and not a drop spilt' : t.jars ? `${t.jars} of 3 jars` : 'and not one jar') });
