/* The old white one. The rhino who minds the border (warden.js) weighs a tonne and bounces off a tank; then she calls, and he comes: twice her length and ten times her weight, chalk white with red eyes, out of the bush at fifty kilometres an hour, and nobody is too heavy for him. Pure arithmetic like her: how he looks and sounds is rhino.js again, only larger and paler (size, pale). There never was one of that size (ASSUMED, for the fun of it).
 * He is only there for whoever she cannot move herself. The first time it takes a moment, for she has to call him; after that he keeps an eye on the edge. Whoever turns back in time is left alone.
 *
 *   const he = new Elder({ world, truck, S, trees, chat, say }, she);      // she: the warden, whose eyes (sense()) and legs (feet()) he uses
 *   he.think(dt, eye) every picture, he.tick(h) every step of the physics, he.news as hers */
import { clamp, lerp, rng } from './world.js'; import { inside } from './vehicle.js'; import { rails } from './road/plots.js'; import { Warden, SHE, GRAZE, CHARGE, BLOW, STAND, HOME } from './warden.js';
const TAU = Math.PI * 2, turn = (a) => a - TAU * Math.round(a / TAU);
/** top: m/s. push: m/s2. far: from how far off he comes. away, up, spin: what he gives a tank, m/s, m/s and rad/s; long: in how many seconds. */
export const SIZE = 2.1, HE = { top: 15, push: 5.6, far: 64, away: 13, up: 4.9, spin: 1.3, long: 0.16 };

export class Elder {
  constructor(o, she) { Object.assign(this, { w: o.world, truck: o.truck, S: o.S, trees: o.trees || [], chat: o.chat, tell: o.say, she, R: rng(1891), news: [], beside: [], count: 0 }); this.reset(); }
  reset() { Object.assign(this, { here: false, known: false, stage: '', state: GRAZE, t: 0, wait: 0, x: 0, y: 0, z: -400, yaw: 0, v: 0, back: 0, ph: 0, L: 1, lift: 0, run: 0, turned: 0, look: 0, low: 0, graze: 0, toss: 0, paw: 0, pawing: 0, shake: 0, sx: 0, sz: 0, side: 1, puff: 0, gone: 0, hx: 1e9, b: null, held: 0, blows: 0, near2: 0 }); this.count = this.she.beaten; this.news.length = 0; }
  say(what, a = 1, x = this.x, y = this.y, z = this.z) { if (this.news.length < 40) this.news.push({ what, a, x, y, z }); }
  go(stage, state) { this.stage = stage; this.state = state; this.t = 0; }

  // ---------- every picture ----------
  think(dt, eye) {
    this.eye = eye; if (dt <= 0) return; const { she, truck: T, S } = this, q = she.q, play = S.mode === 'drive' || S.mode === 'foot', was = this.t; this.t += dt; if (!q) return; const at = (s) => was < s && this.t >= s; this.shake = Math.max(0, this.shake - dt); this.toss += ((this.stage === 'blow' ? 1 : 0) - this.toss) * Math.min(1, dt * (this.stage === 'blow' ? 9 : 2));
    if (!this.stage) { if (!play || q.on || T.R[4] < 0.5 || she.spares) return; if (she.beaten > this.count) { this.count = she.beaten; this.wait = 3.6; this.go('called', GRAZE); } else if (this.known && q.deep > 0.2 && (q.out > 0.3 || q.deep > 2)) { this.wait = 0.9; this.go('called', GRAZE); } return; }
    if (this.stage === 'called') {      // she squeals, and far out in the bush somebody answers
      if (!this.known) { if (at(1.0)) { she.say('squeal', 1); she.shake = 0.9; this.tell('Who is she calling?', 3); } if (at(2.5)) { const f = this.lane(q); if (f) this.say('bellow', 1, f[0], this.w.height(...f), f[1]); } } if (this.t >= this.wait) this.come(q); return; }
    if (this.stage === 'come') { this.low += (1 - this.low) * Math.min(1, 3 * dt); this.look *= 1 - Math.min(1, 5 * dt); if ((this.puff -= dt) < 0) { this.puff = 0.46; this.say('puff', 1); } this.lost = q.deep < -12 && q.out < 0.5 ? (this.lost || 0) + dt : 0; if (this.lost > 0.3 || this.t > 12 || q.on || she.spares || T.R[4] < 0.4) { this.say('skid', 1); this.go('stand', STAND); } }
    else if (this.stage === 'stand') {      // he stops, looks after what he has sent on its way, and says so
      this.v = Math.max(0, this.v - 7 * dt); this.move(dt); this.low += (0.1 - this.low) * Math.min(1, 2 * dt); this.gaze(q, 1); if (at(0.45) && this.blows && this.fresh) { this.fresh = false; this.tell('Pick on someone your own size!', 5, true); } if (at(1.1)) this.say('snort', 1); if (at(2.1)) { this.say('bellow', 1); this.shake = 1.2; } if (this.t > 2.2 && this.again(q)) return; if (this.t > 5) this.go('home', HOME);
    } else if (this.stage === 'home') { const to = Math.atan2(-q.nd, -q.ns), r = turn(to - this.yaw); this.yaw = turn(this.yaw + clamp(r, -0.9 * dt, 0.9 * dt)); this.turned = clamp(r, -0.9, 0.9); this.v += clamp((Math.abs(r) > 0.8 ? 1.2 : 3.2) - this.v, -4 * dt, 2 * dt); this.move(dt); this.low *= 1 - Math.min(1, dt); this.look *= 0.97; if (this.again(q)) return; if (this.t > 26 || (this.t > 3 && !this.seen(this.x, this.z))) { this.here = false; this.go('', GRAZE); return; } }
    this.feet(dt); this.leaves(dt);
  }
  /** He is still out here, and there comes the same one again. */
  again(q) { if (q.on || q.deep < 0.4 || this.she.spares || Math.hypot(this.x - q.x, this.z - q.z) < 9) return false; this.go('come', CHARGE); this.lost = 0; return true; }
  /** From where he comes: straight from outside or at a slant, where the fewest trunks stand in his way, and rather where nobody looks. null: only over the bank of the railway and through the train; there he does not come at all. */
  lane(q) {
    const T = this.truck.p, a0 = Math.atan2(q.nd, -q.ns); let best = 1e9, at = null; for (const a of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]) { const x = T[0] + HE.far * Math.cos(a0 + a), z = T[2] + HE.far * Math.sin(a0 + a), ux = Math.cos(a0 + a), uz = Math.sin(a0 + a); let c = 0.8 * Math.abs(a) + (this.seen(x, z) ? 0.5 : 0); for (const t of this.trees) { if (t.kind === 3) continue; const dx = t.x - T[0], dz = t.z - T[2], f = dx * ux + dz * uz; if (f > 4 && f < HE.far + 3 && Math.abs(dz * ux - dx * uz) < t.r + 1.7) c += 1; } for (let f = 4; f < HE.far; f += 4) if (rails(T[0] + ux * f, -T[2] - uz * f) < 5) { c = 99; break; } if (c < best) { best = c; at = [x, z]; } } return best < 99 ? at : null;      // outwards is (-ns, nd), as in dash() of hers
  }
  come(q) { const from = this.lane(q); if (!from) return this.go('', GRAZE); const [x, z] = from, T = this.truck.p; Object.assign(this, { here: true, x, z, y: this.w.height(x, z), yaw: Math.atan2(-(T[2] - z), T[0] - x), v: 7, back: 0, low: 0.5, hx: 1e9, lost: 0, puff: 0 }); this.known = true; this.go('come', CHARGE); if (this.blows) this.say('bellow', 0.8); }
  seen(x, z) { return Warden.prototype.seen.call(this, x, z); }
  gaze(q, most) { Warden.prototype.gaze.call(this, q, most); }
  move(dt) { this.x += Math.cos(this.yaw) * this.v * dt; this.z -= Math.sin(this.yaw) * this.v * dt; }
  /** Her stride at his size: seen from up there everything is half as fast. */
  feet(dt) { const v = this.v; this.v = v / SIZE; Warden.prototype.feet.call(this, dt); this.v = v; }
  leaves(dt) { if ((this.near2 -= dt) < 0) { this.near2 = 0.3; this.beside = this.trees.filter((t) => Math.abs(t.x - this.x) < 14 && Math.abs(t.z - this.z) < 14); } if (this.v < 2.6 || (this.gone -= dt * this.v) > 0) return; for (const t of this.beside) if (t.kind === 3 && Math.hypot(t.x - this.x - Math.cos(this.yaw) * 2, t.z - this.z + Math.sin(this.yaw) * 2) < 0.55 * t.w + 1) { this.gone = 1.2; this.say('bush', 1, t.x, t.y + 0.55 * t.h, t.z); return; } }

  // ---------- every step of the physics ----------
  tick(h) { if (this.stage === 'come') this.dash(h); else if (this.stage === 'blow') this.shove(h); if (this.held > 0) this.steady(h); }
  dash(h) {
    const T = this.truck, far = Math.hypot(T.p[0] - this.x, T.p[2] - this.z), t = Math.min(2.5, Math.max(0, far - 5) / Math.max(8, this.v)), r = turn(Math.atan2(-(T.p[2] + T.v[2] * t - this.z), T.p[0] + T.v[0] * t - this.x) - this.yaw), rate = lerp(3.4, 1.5, clamp(this.v / HE.top, 0, 1)) * h; this.yaw = turn(this.yaw + clamp(r, -rate, rate)); this.v += clamp((Math.abs(r) > 1.1 ? 4 : HE.top) - this.v, -9 * h, HE.push * h); this.move(h);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), R = SHE.reach * SIZE; for (const [a, b] of [[R, 0], [R - 0.6, 0.5], [R - 0.6, -0.5], [R - 1.5, 0]]) { const m = T.toBody([this.x + c * a + s * b - T.p[0], 0, this.z - s * a + c * b - T.p[2]]); m[1] = 0; if (inside(T.S, m, 0.15)) return this.strike(m, c, -s); }
  }
  /** His horn is under her: up she goes, back into the land, turning as she flies. */
  strike(m, fx, fz) {
    const T = this.truck, q = this.she.q, S = T.S, [w, , , r, f] = S.boxes[0], k = 0.4, l = Math.hypot(fx * (1 - k) + q.ns * k, fz * (1 - k) - q.nd * k) || 1, n = [(fx * (1 - k) + q.ns * k) / l, (fz * (1 - k) - q.nd * k) / l], M = S.mass + 2 * (S.axleMass || 0), at = [clamp(m[0], -w, w), 0, clamp(m[2], r, f)];
    this.b = { n, M, t: 0, luck: 1, down: 0, want: HE.away - T.v[0] * n[0] - T.v[2] * n[1], up: HE.up - T.v[1], spin: HE.spin * (this.R() < 0.5 ? -1 : 1), side: Math.abs(at[0]) > 0.8 * w, r: at }; this.held = 4; this.blows++; this.fresh = true; T.bump('body', 1, at); T.mark(at, 0, 0.6, 0, [n[0], 0.2, n[1]]); T.knock = 1; this.say('clang', 1, ...T.point(at)); this.say('ram', 1, ...T.point(at)); this.go('blow', BLOW);
  }
  shove(h) {
    const T = this.truck, { n, M, want, up, spin } = this.b, f = M / HE.long, pair = M * (4.9 ** 2 + 2.2 ** 2) / 12 * spin / HE.long / 4; (T.extra ||= []).push({ f: [n[0] * want * f, up * f + 9.81 * M, n[1] * want * f], r: [0, 0, 0] }, { f: [T.R[0] * pair, 0, T.R[6] * pair], r: [0, 0, 2] }, { f: [-T.R[0] * pair, 0, -T.R[6] * pair], r: [0, 0, -2] });      // the pair: turns her about her own height
    this.v = Math.max(3, this.v - 40 * h); this.move(h); if ((this.b.t += h) >= HE.long) { this.v = 4; this.go('stand', STAND); this.say('skid', 1); }
  }
  /** She comes down on her tracks, or it would be the end of the fun. As hers (ASSUMED). */
  steady(h) { Warden.prototype.steady.call(this, h); }
}
