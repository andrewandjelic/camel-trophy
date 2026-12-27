/* The Dutch truck on the way up to the Abra del Acay, April 1994: the first minute and the last slope. Before sunrise it stands dead in the snow, a metre before her bumper: she shoves it until its engine fires, with a bang. Then its two red lamps are all there is to see of the road, and it knows the way. At the hairpin it drives straight on (chain94.js), and on the last slope it is stuck, and she shoves it once more, up and over into the sun.
 * It is a Tug (tug.js): on a line, without physics of its own, but pushed for real by her bumper. That it was the Dutch, the shove and the jars: ASSUMED. What is said stands in lines.js.
 *   const lead = new Ned94(climb); lead.reset(); lead.at(u): where it belongs when she is set down at metre u; lead.tick(h) every step of the physics, before hers; lead.step(dt) once a picture while one drives or walks
 *   lead.give(): the Tug, for whoever wants to play with it (chain94.js); lead.back(mode, u) takes it back. lead.lamps(on, brake). lead.runs: its engine is to be heard (din.js, trucks)
 * mode: dead (it is shoved), leads, lent, ahead (from the hairpin to where it gets stuck), stuck, push, tops (over the pass, to where it parks), there, parked (main.js has put it at the pass).
 * What it wants of the Climb: dutch() => [ned, its model], world, truck, S, storm, chain, noise, say, call, radio(id, secs), fx, dust, caravan() and park(); all but the first four may be missing: in Node they are. */
import { clamp, lerp, smooth } from './world.js'; import { place, PASS, APEX } from './andes.js'; import { Tug, road, behind, brink, leads } from './tug.js';
/** Metres of the road, always of its middle. DEAD: where it stands at first. COUGHS: where its clutch comes in, for how long, s, and how hard that brakes. FIRES: where the engine catches if it rolls fast enough (WAKES, m/s), ANYHOW: where it does in any case. HELPS: N, an unseen hand that shoves with her, or it would take 17 seconds in place of 12. OVER: where it drives straight on. STUCK, LEAST: where its wheels spin on the last slope, and how far it slides back at the most. UP: from there on it goes by itself. STOPS: where it parks. */
export const DEAD = 19.6, FIRES = 60, STUCK = 613, UP = 698; const COUGHS = [[33, 0.45, 0.5], [46, 0.6, 0.5]], WAKES = 14 / 3.6, ANYHOW = 72, HELPS = 2400, OVER = 440, LEAST = 606, STOPS = PASS + 21, NEAR = 5.05, BREAKS = 4 / 3.6;      // NEAR: closer than that, middle to middle, they touch. BREAKS: so much faster than it, m/s, and a jar is gone
const pull = (v) => (typeof v === 'function' ? v() : v), R = () => Math.random() - 0.5, PER = [373, 373, 215, 141], ease = (u, L) => { let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++; const [a, b] = [L[i], L[i + 1]]; return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); };      // PER: turns of the engine a minute for every m/s in each gear
/** The line it drives: round the hole on the right, and up at the pass over to the left, where nobody has to get by. */
const LANE = [[0, 0], [244, 0], [252, -0.9], [283, -0.9], [291, 0], [PASS + 2, 0], [PASS + 17, 3.1], [PASS + 60, 3.1]];

export class Ned94 {
  constructor(C) { this.C = C; [this.ned, this.model] = C.dutch(); this.line = road(0, PASS + 34, (u) => ease(u, LANE)); this.tug = new Tug(C.world, this.line, this.ned); this.mode = 'parked'; this.due = []; this.clear(); }
  clear() { this.t = this.since = 0; this.due.length = 0; this.clutch = this.lean = this.race = 0; this.coughs = 0; this.want = 0; this.quick = 1.7; this.brake = this.lit = this.dim = 0; this.gear = 1; this.told = new Set(); this.hits = 0; this.apart = 9; this.lost = 0; this.jars = 3; this.over = false; this.fast = 0; this.whole = null; this.idle = 0; this.rpm = 0; this.smoke = 0; this.gap = 0; }
  reset() { this.at(14); }
  /** She stands at metre u of the road, behind a black screen: it is where it would be if both had come by the road. */
  at(u) {
    this.clear(); const N = this.tug, { ned } = this; if (u < FIRES - 4) { this.mode = 'dead'; N.on(this.line, Math.max(DEAD, u + 5.6)); N.v = 0; this.coughs = COUGHS.filter(([m]) => m < N.u + 3).length; } else if (u < OVER) { this.mode = 'leads'; N.on(this.line, u + 12); N.v = 0; this.lit = 1; } else if (u < STUCK) { this.mode = 'stuck'; N.on(this.line, STUCK); N.v = 0; this.lit = 1; } else { if (this.mode !== 'parked') { this.mode = 'parked'; this.engine(0, 0, 0); this.lamps(0, 0); } this.C.park?.(); return; }
    ned.lineSet = null; ned.mended = true; ned.awake = -1; ned.v.fill(0); ned.om.fill(0); N.look(0); this.engine(0, 0, 0); this.lamps(this.lit, 0);
  }
  /** Hands it over, and takes it back at metre u of the road, where it goes on in that mode. */
  give() { this.mode = 'lent'; return this.tug; }
  back(mode = 'ahead', u = this.tug.u) { const v = this.tug.v; this.tug.on(this.line, u); this.tug.v = v; this.mode = mode; this.lit = 1; this.since = 0; }
  lamps(on, brake) { this.model?.lights(on, brake); }
  /** Whether one hears its engine: main.js hands it to din.js then. */
  get runs() { return this.ned.engineOn && this.mode !== 'parked'; }
  /** So many seconds from now. */
  soon(t, f) { this.due.push([t, f]); }
  once(id) { return this.told.has(id) ? false : (this.told.add(id), true); }
  say(id, secs) { this.C.radio?.(id, secs); }
  /** A place on it: x to its left, y over the ground, z ahead. */
  on(x, y, z) { return this.ned.point([x, y - this.ned.S.cg, z]); }

  // ---------- every step of the physics ----------
  tick(h) {
    const { tug: N, ned, C, mode: m } = this, T = C.truck, drive = C.S.mode === 'drive'; if (drive) { const k = this.white(); if (k > 0) brink(T, C.world, k); } if (m === 'parked' || m === 'lent' || m === 'there') return;
    if (this.whole !== null) { if (T.damage > this.whole) T.damage = this.whole; else this.whole = T.damage; }      // shoving costs her nothing: it is asked of her
    if (m === 'dead') { if (drive) behind(T, ned); this.lean = N.pushed > 300 ? 0.7 : this.lean - h; this.clutch -= h; const c = COUGHS[this.coughs - 1]; N.step(h, { drive: this.lean > 0 ? HELPS : 0, hold: this.clutch > 0 ? c[2] : this.lean > 0 || N.v > 0.3 ? 0 : 1 }); if (N.v < -0.4) N.v = -0.4; return; }      // nobody leans on it: its handbrake holds
    if (m === 'push') { if (drive) behind(T, ned); N.step(h, { drive: this.lean > 0 ? 2500 : 1500 }); this.lean = N.pushed > 300 ? 0.5 : this.lean - h; if (N.v < -0.9) N.v = -0.9; if (N.u < LEAST && N.v < 0) { N.v = 0; N.r = LEAST + N.S.zR; } return; }
    N.step(h, { want: this.want, quick: this.quick });
  }
  /** How thick the white is where a hand on the valley side keeps her on the road: not at the broken edge, that is a trial, and not where one sees. */
  white() { const u = this.C.u; return (u > 64 && u < 246) || (u > 290 && u < 430) || (u > 480 && u < UP) ? smooth(0.012, 0.022, this.C.storm?.thick ?? 0.04) : 0; }

  // ---------- once a picture ----------
  step(dt) {
    const { C, tug: N, ned, mode: m } = this, { S, u } = C, T = C.truck, v = T.speed, drive = S.mode === 'drive'; this.t += dt; this.since += dt; for (let i = this.due.length; i--;) if ((this.due[i][0] -= dt) <= 0) this.due.splice(i, 1)[0][1](); if (m === 'parked' || m === 'lent') return; const gap = this.gap = N.u - u; let spin = 0, brake = 0, load = 0; this.touch(dt, gap, v);
    if (m === 'dead') { this.starts(dt, gap, v, drive); spin = this.clutch > 0 ? -0.55 * N.v : 0; }
    else if (m === 'leads') {
      if (N.u > OVER && gap < 60) { if (C.chain?.takes?.()) { this.mode = 'lent'; return; } if (N.u > APEX + 21) this.go('ahead'); } if (this.since < 0.75) { spin = this.t < 1.2 ? 0 : 4.5 * smooth(0, 0.25, this.since); this.want = Math.max(N.v, v); this.quick = 3; load = 1; } else { this.want = gap < -1 ? clamp(v + 0.4 * (-gap - 13), 0, 9) : leads(N.u, gap, v); if (N.u > 432) this.want = Math.min(this.want, 10 / 3.6); this.quick = this.since < 6 ? 2.2 : 1.7; }
      if (gap < -25 && gap < -45) this.at(u); this.waits(dt, gap, u);
    } else if (m === 'ahead') { this.want = Math.min(30 / 3.6, 1 + 0.9 * Math.max(0, STUCK - N.u)); this.quick = 1.9; if (N.u > STUCK - 0.6) this.go('stuck'); if (gap < -12) this.at(u); }
    else if (m === 'stuck') { const p = this.since % 2.6; if (gap < 14 && gap > 0 && N.u > LEAST + 0.02) { this.want = -0.8; this.quick = 0.7; this.once('slides'); } else { this.want = 0; this.quick = 3; } if (N.u <= LEAST) { this.want = 0; N.v = 0; } spin = N.v < -0.05 ? 3.2 : p < 1.7 ? 4.2 * smooth(0, 0.3, p) : 0; load = spin > 1 ? 1 : 0; brake = !load && N.v > -0.05 ? 1 : 0; if (gap < NEAR + 0.02 && gap > 3) this.go('push'); if (gap < -8) this.at(UP); }
    else if (m === 'push') { spin = 1.1 + 1.4 * (0.5 + 0.5 * Math.sin(this.t * 3.1)); load = 1; if (N.u >= UP) this.tops(); else if (gap < -8) { this.go('tops'); this.late = true; } }
    else if (m === 'tops') { const l = STOPS - N.u; this.want = Math.min(this.late ? 6 : Math.max(4.4, 7.5 - this.since), Math.sqrt(Math.max(0, 1.9 * l))); this.quick = 1.4; brake = this.want < N.v - 0.25 ? 1 : 0; if (l < 0.25) { N.v = 0; N.look(0); this.mode = 'there'; this.since = 0; ned.still = true; ned.awake = 0; } }
    else if (m === 'there') { if (this.since > 9 && ned.engineOn) { this.lit = 0; this.engine(dt, 0, 0); this.lamps(0, 0); C.noise?.('latched', 0.5, this.on(-0.8, 1.2, 0.2)); } if (!ned.engineOn) return; }
    if (this.mode === 'leads' && this.since > 0.75) brake = this.want < N.v - 0.25 || (this.want < 0.3 && N.v < 0.4) ? 1 : 0; this.brake = brake ? Math.max(this.brake, 0.22) : this.brake - dt; const b = this.brake > 0;      // a brake lamp burns for a quarter of a second at least
    const a = dt > 0 ? (N.v - this.fast) / dt : 0; this.fast = N.v; N.look(dt, spin); if (m !== 'dead' || this.mode !== m) this.engine(dt, load || (b ? 0 : clamp(0.38 + 0.5 * a + 0.06 * N.v, 0.15, 1)), spin); else this.engine(dt, 0, 0);
    this.lamps(this.lit > 0 && !(this.dim > 0) ? 1 : 0, b && this.lit > 0); this.dim -= dt; this.flies(dt, spin);
  }
  go(mode) { this.mode = mode; this.since = 0; if (mode === 'stuck') { this.jars = 3; this.over = this.late = false; this.apart = 9; this.whole = null; } if (mode === 'push') this.lean = 0.5; }

  // ---------- the shove ----------
  starts(dt, gap, v, drive) {
    const { C, tug: N } = this, T = C.truck; if (drive && this.since > 0.7 && this.once('dutch')) C.say?.('The Dutch. Who else. Nose to their tail, and push!', 4.2); if (this.since > 0.35 && this.once('hoots')) this.hoots(3, 0.1, 0.62); this.idle = drive && Math.abs(v) < 0.3 && T.input.throttle < 0.05 && N.u < DEAD + 6 ? this.idle + dt : 0; if (this.idle > 6) { this.idle = -9; C.say?.('[W]. They will not push themselves.', 4); this.hoots(2, 0.4, 0.5); } if (gap < 7.5 && this.whole === null) this.whole = T.damage; if (gap > 9) this.whole = null;
    if (drive) this.eye(gap);
    const c = COUGHS[this.coughs]; if (c && N.u > c[0] && N.v > 1.2) { this.coughs++; this.clutch = c[1]; const n = this.coughs - 1; C.noise?.('cough', 0.85 + 0.15 * n, this.on(-0.5, 0.5, -2.1), { n }); this.soot(5 + 5 * n, 0.45 + 0.2 * n, 0.12); this.soon(0.30, () => this.soot(4 + 4 * n, 0.4 + 0.25 * n)); if (n) { this.soon(0.62, () => this.soot(7, 0.7)); this.lit = 1; this.dim = 0.42; this.soon(0.64, () => { this.dim = 9; }); } }      // the second time it nearly catches: two shots, and its lamps glow for a moment
    if (N.u > ANYHOW || (N.u > FIRES && N.v > WAKES)) this.fires(); else if (gap < -9 && Math.abs(gap) > 9) { this.want = 3.6; N.v = Math.max(N.v, Math.min(3.6, N.v + 1.1 * dt)); }      // she has squeezed past: those behind shove it
  }
  /** BANG. A black cloud over her bonnet, the snow jumps off its roof, two red lamps. */
  fires() {
    const { C, tug: N, ned } = this; this.go('leads'); this.clutch = 0; this.coughs = 9; this.whole = null; this.lit = 1; this.dim = 0.16; this.soon(0.30, () => { this.dim = 0.09; }); this.smoke = 1; this.want = N.v; C.noise?.('bang', 1, this.on(-0.55, 0.5, -2.2)); C.shake?.(0.34); this.soot(26, 1, 0, true); this.soon(0.16, () => this.soot(12, 1)); this.soon(0.42, () => this.soot(9, 0.9)); this.slides(); this.hits = 0;
    this.soon(0.85, () => this.say('ned-runs', 2.2)); this.hoots(3, 1.5, 0.34); this.soon(1.2, () => C.noise?.('cheer', 0.7, this.after(16), { f: 0.52, size: 0.84 })); this.soon(1.7, () => C.noise?.('laugh', 0.6, this.after(13), { f: 0.49, size: 0.86 })); this.soon(5.2, () => this.say('ned-rolls', 2)); void ned;
  }
  /** A place so many metres behind her on the road, at the height of a mouth. */
  after(m) { const { C } = this, p = place(Math.max(1, C.u - m), 0.4); return [p.s, C.world.height(p.s, -p.d) + 1.6, -p.d]; }
  /** Those behind her lean on their horns, one after the other. */
  hoots(n, first, every) { const { C } = this; for (let k = 0; k < n; k++) this.soon(first + every * k + 0.12 * Math.random(), () => { const K = pull(C.caravan), L = K?.on ? K.near(150).filter((t) => t !== this.ned && (t.p[0] - C.truck.p[0]) * C.truck.R[2] + (t.p[2] - C.truck.p[2]) * C.truck.R[8] < -3) : [], t = L[k % Math.max(1, L.length)], p = t ? [t.p[0], t.p[1] + 0.3, t.p[2]] : this.after(16 + 7 * k); C.noise?.('honk', 0.75, p, { n: k % 3, long: 0.22 + 0.2 * Math.random() }); }); }
  /** While she shoves, one sees both: over her shoulder, a little from the side. */
  eye(gap) { const { C } = this; if (gap > 9 || gap < 3) return; C.look94 ||= {}; const T = C.truck; void T; }

  // ---------- on the road ----------
  /** She falls behind: it stands and waits with its brakes on, and hoots now and then. */
  waits(dt, gap, u) {
    const { C, tug: N } = this, busy = C.run?.q.line; if (gap > 30 && !busy) { this.lost += dt; if (this.lost > 1.2 && this.lost - dt <= 1.2 || Math.floor((this.lost - 1.2) / 3) !== Math.floor((this.lost - 1.2 - dt) / 3) && this.lost > 1.2) { C.noise?.('toot', 0.8, this.on(0, 1, 1.9), { n: 1 }); if (this.lost > 3.5 && this.once('come')) this.say('ned-come', 1.8); } } else if (gap < 26) { this.lost = 0; this.told.delete('come'); } void N; void u;
    const g = C.storm?.gustiness || 0; if (g > 0.55 && gap > 6 && (this.call = (this.call || 0) - dt) < 0) { this.call = 0.95; C.noise?.('toot', 0.9, this.on(0, 1, 1.9), { n: 1, long: 0.34 }); }      // in a gust there is nothing left of it but its horn
  }
  /** Her bumper and its tail: a jar gone, or a good morning. */
  touch(dt, gap, v) {
    const { C, tug: N, mode: m } = this, hit = gap < NEAR && gap > 2.5; if (!hit) { this.apart += dt; this.close = v - N.v; return; } const was = this.apart; this.apart = 0; if (was < 0.5 || this.since < 0.8 && m !== 'push') return; const hard = Math.max(this.close || 0, v - N.v);
    if (m === 'leads') { this.hits++; if (this.once('morning')) this.soon(0.5, () => this.say('ned-morning', 1.8)); else if (this.hits % 3 === 0) C.noise?.('toot', 0.7, this.on(0, 1, 1.9), { n: 1 }); } else if ((m === 'push' || m === 'stuck') && hard > BREAKS && this.jars > 0) { this.jars--; C.noise?.('glass', 0.8, this.on(0.2, 1.1, -1.9)); if (this.jars === 2) this.soon(0.6, () => this.say('ned-sauce', 2)); else if (!this.jars) this.soon(0.6, () => this.say('ned-all', 1.6)); }
  }
  /** Up: it drives off, the horns from below. */
  tops() { this.go('tops'); this.over = true; this.whole = null; this.C.noise?.('toot', 0.9, this.on(0, 1, 1.9), { n: 1 }); this.hoots(3, 0.9, 0.5); }

  // ---------- what one hears and sees of it ----------
  engine(dt, load, spin) {
    const { ned, tug: N } = this, off = this.mode === 'dead' || (this.mode === 'there' && !this.lit) || this.mode === 'parked'; if (off) { ned.engineOn = false; ned.rpm = 0; ned.input.throttle = 0; if (ned.eng) ned.eng.opacity = 0; this.rpm = 0; return; } const v = Math.abs(N.v) + 0.85 * Math.max(0, spin), P = PER; if (v * P[this.gear] > 2350 && this.gear < 3) this.gear++; else if (this.gear > 1 && v * P[this.gear] < 1150) this.gear--;
    const to = Math.max(780, v * P[this.gear] + 260 * load), k = this.since < 1.2 && this.mode === 'leads' && this.t > 1.2 ? 1900 * smooth(0, 0.35, this.since) * (1 - smooth(0.7, 1.2, this.since)) + 500 : 0; this.rpm += (Math.max(to, k) - (this.rpm || 420)) * Math.min(1, dt / 0.16) + (this.rpm ? 0 : 420); ned.rpm = this.rpm * (1 + 0.10 * this.smoke * Math.sin(this.t * 31) * Math.sin(this.t * 7.3)); ned.engineOn = true; ned.stalled = false; ned.input.throttle = clamp(load, 0, 1); this.smoke = Math.max(0, this.smoke - dt / 3.2); if (ned.eng) ned.eng.opacity = clamp(0.06 + 0.24 * load + 0.75 * this.smoke, 0, 1);
  }
  /** Black clouds out of its pipe. big: the bang, that rolls over her bonnet. */
  soot(n, a, late = 0, big = false) {
    if (late) return this.soon(late, () => this.soot(n, a, 0, big)); const fx = pull(this.C.fx), { ned, tug: N } = this; if (!fx) return; const e = ned.on(...ned.S.pipe), f = [ned.R[2], ned.R[5], ned.R[8]], l = [ned.R[0], ned.R[3], ned.R[6]]; for (let i = 0; i < n; i++) { const q = Math.random(), out = big ? 1.2 + 5.5 * q : 0.8 + 2.6 * q, s = 0.012 + 0.03 * Math.random(); fx.puff.add({ x: e[0] + 0.2 * R(), y: e[1] + 0.05 + 0.2 * Math.random(), z: e[2] + 0.2 * R(), vx: N.v * f[0] - out * f[0] + (0.9 * R() + 0.5 * q) * l[0] * (big ? 2.2 : 1), vy: (big ? 0.7 + 2.6 * Math.random() : 0.4 + 1.1 * Math.random()), vz: N.v * f[2] - out * f[2] + (0.9 * R() + 0.5 * q) * l[2] * (big ? 2.2 : 1), sz: big ? 0.22 + 0.2 * q : 0.14, gr: (big ? 1.0 + 1.3 * Math.random() : 0.8) * (0.6 + 0.6 * a), life: big ? 1.6 + 2.6 * Math.random() : 0.9 + 1.4 * Math.random(), r: s, g: s * 0.96, b: s * 0.92, al: (big ? 0.62 : 0.42) * a }); }
  }
  /** What lay on its roof all night jumps off with the bang. */
  slides() { const dust = pull(this.C.dust); if (!dust?.powder) return; const { ned } = this; for (const [x, y, z, a] of [[0.4, 2.15, -1.9, 0.5], [-0.4, 2.15, -1.9, 0.5], [0, 2.3, -0.8, 0.35], [0.7, 1.5, -2.2, 0.3], [-0.7, 1.5, -2.2, 0.3]]) { const p = this.on(x, y, z); dust.powder.burst(dust.T, p[0], p[1], p[2], ned.v[0] - 1.5 * ned.R[2], ned.v[2] - 1.5 * ned.R[8], a); } }
  /** What its wheels throw, and its smoke, with the shaders that are there for hers. */
  flies(dt, spin) {
    const { C, ned, tug: N } = this, fx = pull(C.fx), dust = pull(C.dust), W = C.world, e = C.cam?.position; if (!(dt > 0) || !fx || !dust || (e && Math.hypot(ned.p[0] - e.x, ned.p[2] - e.z) > 60) || (this.mode === 'dead' && N.v < 0.3)) return; if (!this.fx) this.fx = Object.assign(Object.create(fx), { acc: [0, 0, 0, 0, 0, 0] });
    for (const w of ned.wheel) { const g = w.g = W.ground(w.c[0], w.c[2], 1e9, w.g || {}); w.vf = N.v; w.slip = Math.abs(spin) > 0.35 ? Math.abs(spin) : 0; w.soft = g.soft || 0; w.sink = Math.min(w.soft, 0.15); w.wade = 0; w.N = 6800; w.Fx = 2400 + 3600 * Math.min(1, w.slip); w.contact = true; } ned.depth = 0; if (ned.engineOn) this.fx.truck(ned, dt, 0); dust.truck(ned, dt, 1, 0);
  }
}

// ---------- the two trials ----------
const G = (o) => Object.assign(o, { pays: true, clock: false }), near = (t) => (t.all > 0 ? t.in / t.all : 0);
/** Two red lamps: whoever has them 7 to 28 m before her (middle to middle) for nine tenths of the time has all of it. */
export const LAMPS = G({ id: 'thin', name: 'Two red lamps', from: 64, to: 246, lead: 8, ready: (C) => C.lead?.mode === 'leads', brief: 'Two red lamps. Stay close, do not touch. When they flare, brake.', word: (t) => (t.pts === 100 ? 'Like a trailer.' : 'We never lost them. They never lost us.'),
  begin(C) { Object.assign(C.S.task, { in: 0, all: 0, hits: 0, was: C.lead?.hits || 0, pts: 0 }); },
  step(C, r, dt) { const t = C.S.task, L = C.lead; if (L?.mode === 'leads' && L.since > 2.5) { t.all += dt; if (L.gap > 7 && L.gap < 28) t.in += dt; t.hits = L.hits - t.was; t.gap = L.gap; } t.pts = Math.round(this.points(t)); return C.u > this.to ? 'over' : C.u < this.from - 24 ? 'off' : 0; },
  points: (t) => Math.min(t.hits ? 95 : 100, 100 * clamp(near(t) / 0.9, 0, 1)),
  tells: (t) => `${t.hits > 8 ? 'Bumper to bumper' : `Close behind them for ${Math.round(100 * near(t))} % of the way`}${t.hits ? `, and ${t.hits === 1 ? 'one bump' : t.hits < 9 ? `${t.hits} bumps` : `${t.hits} bumps`}` : ''}` });
/** Push!: forty for up and over, twenty for each jar that is still whole. */
export const PUSH = G({ id: 'ice', name: 'Push!', from: 590, to: UP, lead: 24, ready: (C) => ['stuck', 'push'].includes(C.lead?.mode), brief: 'Stuck on the last slope, with three jars of Mama’s sauce on board. Nose on, gently. Then push!', word: (t) => (!t.up ? '' : t.jars > 2 ? 'Up, and dinner is safe.' : 'Up. Dinner is plain pasta.'),
  begin(C) { Object.assign(C.S.task, { jars: C.lead?.jars ?? 3, up: false }); },
  step(C) { const t = C.S.task, L = C.lead; t.jars = L?.jars ?? 3; if (L?.over) { t.up = true; return 'over'; } return C.u > PASS + 6 ? 'over' : C.u < this.from - 30 ? 'off' : 0; },
  points: (t) => (t.up ? 40 + 20 * t.jars : 10),
  tells: (t) => (!t.up ? 'somebody else has shoved them up' : t.jars > 2 ? 'three jars, and not a drop spilt' : t.jars ? `${t.jars} of 3 jars` : 'and not one jar') });
