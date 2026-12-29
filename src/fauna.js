/* What lives between Cooktown and Darwin (gulf.js): mobs of agile wallabies with a few antilopine kangaroos among them, a crocodile in the Mitchell (croc.js), kites, brolgas and flying foxes (wings.js). It takes the place of the herds of 1991 and answers to the same names.
 * How the wallabies are drawn near and far, their shadows, how they find room to stand and a way round things comes from herd.js and roam.js; body, coat and gait from roo.js. Here is what goes on in their heads.
 *
 *   const fauna = new Fauna({ world, height: (x, z) => y, avoid, posts, ground, U: sward.U, trees, water }); scene.add(fauna.group); fauna.load(renderer);      // as Herds; trees: [{ x, z, h, w: how wide its crown is }], for the shade at noon; water: brown.js, for the ripples round the crocodile
 *   fauna.update(renderer, cam, dt, { gust, sun, box, high, hour, rain, trucks: [{ x, z, vx, vz, fx, fz }] });      // whoever has no fx is on foot. A walker by himself may come as walker: { x, z }
 *   fauna.events(): [{ what: 'thump' | 'splash', x, y, z, a }], fauna.dust(): as in herd.js
 *
 * A mob: at peace everyone grazes near his place, on all fours, shuffles on, sits up, looks round, scratches. When something comes within 45 m heads go up. At 25 m, earlier the faster it is, one thumps the ground with both feet, and all of them break away, each in a direction of its own and zigzag. Some forty metres on they stop, sit up and look back; later they come home.
 * A leap is decided when the feet touch the ground, not in the air: which way, how far, and whether there is room for it. So nobody turns in flight, or lands in a tree or in water. Now and then one of them takes the short way, right across in front of the truck, some metres before its bumper; and whatever happens, nobody is ever hit.
 * ASSUMED: how near they let a truck come, how many there are, where they live, and what they do how often. */
import * as THREE from 'three'; import { rng } from './grass.js'; import { Herds, KINDS } from './herd.js'; import { own, duty } from './roo.js'; import { place, metre } from './gulf.js'; import { Croc, Lurker, KIN, depth as crocShade } from './croc.js'; import { Birds, depth as craneShade } from './wings.js';
const TAU = Math.PI * 2, { cos, sin, atan2, hypot, abs, min, max, floor, sign, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, turn = (a) => a - TAU * Math.round(a / TAU);
const PEACE = 0, WARY = 1, RUN = 2, LOOK = 3, GRAZE = 0, SIT = 1, MOVE = 2, REST = 3, WATCH = 4, ITCH = 5, WALLABY = 0, ROO = 1, GRID = 1.5;      // in what mood one is, and what it does at peace. GRID: as in herd.js
/** Where the mobs live: at which metre s, how far to the left of the road there, how many wallabies, how many kangaroos, how far they spread. The straw plain, the scrub behind it, where the tall grass ends above the Mitchell, the wood on the red hill. All of them by the road: the pick is greenest where the rain runs off it, and whoever drives there has to see them. */
export const MOBS = [[742, 7, 8, 2, 9], [848, -7, 6, 1, 8], [962, -7, 5, 1, 7], [1076, 8, 7, 1, 8], [459, 9, 4, 0, 5], [164, -11, 5, 0, 6]];
const NEAR = 45, SLIM = 0.17, CAR = [2.15, 0.98], MAN = [0.3, 0.3], WALL = 65535;      // NEAR: so far off they sit up, m. SLIM: half as wide as one is. CAR: half as long and half as wide as a truck
/** How long one needs for so many metres, s, leap by leap, each faster than the last. v: how fast it is now; 0: it sits, 0.1: it sits and looks the other way. */
const over = (v, m) => { let t = 0; while (m > 0) { v = v ? min(8.6, v + 2.5) : 4.2; m -= 0.43 * v; t += 0.43; } return t + m / v; };
export class Fauna extends Herds {
  constructor({ world = null, height, avoid = () => false, posts = [], ground = avoid, U = null, trees = [], water = null, seed = 1986 }) {
    super({ height, avoid, posts, ground, box: [40, -118, 1230, 118], area: [60, -76, 1200, 76], seed, U }); this.roam.steep = 0.8; this.w = world; this.trees = trees; this.block = []; this.clock = 0; this.crossing = 6; this.croc = new Croc({ world, height, seed, lamp: this.lamp, water }); this.croc.kin = this.kin = KIN.map((_, nr) => new Lurker({ world, height, seed: seed + 7 * nr, lamp: this.lamp, water, nr })); this.flock = new Birds({ world, height, seed, U: this.U }); for (const m of MOBS) this.mob(...m); this.meet();      // steep: they hop up a bank of 38 degrees that would stop a zebra. ASSUMED
    for (const h of this.herds) for (const a of h.list) { const p = this.spot(a, a.x, a.z); if (p) { [a.x, a.z] = [a.ax, a.az] = p; a.ox = a.x - h.gx; a.oz = a.z - h.gz; } this.foot(a, true); }      // everyone stands where there is room for it
  }
  own(k) { return own(KINDS[k], k); }
  load(renderer) { super.load(renderer); this.group.add(this.croc.make(), ...this.kin.map((c) => c.make()), ...this.flock.make()); return this; }
  /** No vultures here: what flies in Australia is in wings.js. */
  birds() {}
  /** Herds asks for this before it knows anything of this land: only what free() needs. */
  people() { const [x0, z0, x1, z1] = this.box; this.R = rng(this.seed); this.gw = Math.ceil((x1 - x0) / GRID); this.gh = Math.ceil((z1 - z0) / GRID); this.map = new Uint8Array(this.gw * this.gh); this.tight = new Uint8Array((x1 - x0) * (z1 - z0)); this.guest = { x: 1e9, z: 0, vx: 0, vz: 0, v: 0, room: 2.6 }; this.tick = 0; this.calm = 1e9; this.night = this.wet = 0; }
  mob(at, v, many, large, wide) {
    const R = this.R, { s, d } = place(metre(at, 0), v), h = { kind: WALLABY, x: s, z: -d, gx: s, gz: -d, hx: s, hz: -d, size: wide, wide, state: PEACE, t: 10 * R(), list: [], cars: [], parked: [], mates: [], lazy: false, lag: 0, truck: null, used: 0, wild: false, tree: undefined, noon: 0 };
    for (let i = 0; i < many + large; i++) {
      const kind = i < many ? WALLABY : ROO, K = KINDS[kind], young = kind === WALLABY && i > 3 && R() < 0.2 ? 1 : 0, r = R(), to = R() * TAU, q = wide * R() ** 0.6, ox = cos(to) * q, oz = sin(to) * q * 0.8;      // the larger ones are males; half of the smaller ones carry a young one in the pouch
      h.list.push({ kind, herd: h, x: s + ox, y: 0, z: -d + oz, up: 0, yaw: R() * TAU, v: 0, ph: R(), L: 0.2, lift: 0, run: 0, head: R() < 0.7 ? 0 : 1, look: 0, lie: 0, size: young ? 0.5 : lerp(K.size[0], K.size[1], r), young, horns: !young && r < 0.45 && R() < 0.5 ? 1 : 0, dice: kind === ROO ? (r < 0.45 ? 0.58 + 0.4 * R() : 0.02 + 0.5 * R()) : R() * 0.98 + 0.01, sx: 0, sz: 0, hx: 1e9, hz: 1e9, hy: 0, mean: 0, ox, oz, mum: null, side: R() < 0.5 ? 1 : -1, round: 0, seen: false, j: 0,
        mode: PEACE, then: -1, wait: 0, act: GRAZE, t: 6 * R(), ax: s + ox, az: -d + oz, quick: 0, beat: K.beat * lerp(0.95, 1.06, R()), hop: 0, dir: 0, d0: 0, d1: 0, v0: 0, v1: 0, y0: 0, y1: 0, air: 0, high: 0, lean: 0, gone: 0, limit: 40, fan: 0, zig: 1, zn: 2, T: null, from: null, gap: 1e9, scare: 0, cross: 0, gaze: 0, fail: 0, dodge: 0, best: 1e9, slow: 0, lost: 0, vain: 0, lx: 1e9, lz: 0, fear: lerp(0.86, 1.14, R()) }); }
    h.mates = [h]; this.herds.push(h); this.beasts.push(...h.list);
  }
  update(renderer, cam, dt, more = {}) {
    this.clock += min(dt, 0.1); const all = (more.trucks || []).map((t) => (t.p ? { x: t.p[0], z: t.p[2], vx: t.v?.[0] || 0, vz: t.v?.[2] || 0, fx: t.R[2], fz: t.R[8] } : t)); all.forEach((t, i) => { t.idle = i > 0 && t.fx !== undefined; }); if (more.walker) all.push({ x: more.walker.x, z: more.walker.z, vx: more.walker.vx || 0, vz: more.walker.vz || 0 });      // idle: the others' trucks. As long as those stand they are part of the land
    super.update(renderer, cam, dt, { ...more, trucks: all }); if (!(dt > 0)) return; this.survey(); const now = { hour: this.hour, rain: this.wet, folk: all, eye: this.eye, view: this.view, say: this.tell ||= (...a) => this.say(...a) }; this.croc.update(min(dt, 0.1), now); for (const c of this.kin) c.update(min(dt, 0.1), now); this.flock.update(min(dt, 0.1), now);
  }

  // ---------- what goes on in a mob ----------
  /** How near this one lets it come before it runs, m. */
  fears(t, a, horn) { const v = t.v, d = max(1, hypot(a.x - t.x, a.z - t.z)), c = v > 0.5 ? ((a.x - t.x) * t.vx + (a.z - t.z) * t.vz) / (v * d) : 0; return ((t.fx === undefined ? 15 : v < 0.4 ? 9 : lerp(14, 25, smooth(0.6, 4.5, v)) + clamp((v - 9) * 0.8, 0, 8)) * (0.68 + 0.32 * smooth(-0.6, 0.4, c)) + (horn ? 22 : 0)) * a.fear; }
  think(h, i, dt, trucks, horn) {
    if (h.lazy && (this.tick + i) % 8) { h.lag += dt; return; } dt += h.lag; h.lag = 0; const L = h.list, n = L.length, R = this.R, E = this.eye; let x = 0, z = 0, w2 = 0; for (const a of L) { x += a.x / n; z += a.z / n; } for (const a of L) w2 = max(w2, (a.x - x) ** 2 + (a.z - z) ** 2); h.x = x; h.z = z; h.wide = sqrt(w2); const eye = hypot(x - E.x, z - E.z), cars = h.cars; cars.length = 0; for (const t of trucks) if (hypot(t.x - x, t.z - z) < h.wide + 90) cars.push(t);
    let first = null, close = 1e9, runs = 0; for (const a of L) { a.scare = 0; a.T = null; a.gap = 1e9; for (const t of cars) { if (t.idle && t.v < 0.4) continue; const d = hypot(a.x - t.x, a.z - t.z), s = this.fears(t, a, horn) / max(d, 0.1); if (d < close) { close = d; h.truck = t; } if (s > a.scare) { a.scare = s; a.T = t; a.gap = d; } } if (a.scare > 1 && a.mode !== RUN && a.then !== RUN && (!first || a.scare > first.scare)) first = a; }
    if (first) this.bolt(h, first); h.used -= dt;
    for (const a of L) { if (a.mode === RUN) runs++; const still = a.T && a.T.v < 0.4, near = a.T && a.gap < NEAR * a.fear * (still ? 0.62 : 1); if (near && a.mode === PEACE && a.then < 0 && !(still && h.used > 0) && !a.hop) { a.then = WARY; a.wait = 0.1 + 1.1 * R(); } if (a.mode === WARY && a.then < 0 && (!near || (still && (a.t -= dt) < 0))) { a.then = PEACE; a.wait = near ? 2 * R() : 1.5 + 3 * R(); if (still) h.used = 25 + 20 * R(); } }      // what stands there and does nothing is forgotten after a while
    h.state = runs ? RUN : PEACE; h.t -= dt; const noon = smooth(10.2, 10.9, this.hour) * smooth(15.9, 15.2, this.hour) * (this.wet > 0.4 ? 0 : 1); if (noon > 0.5 !== h.noon > 0.5) for (const a of L) a.t = min(a.t, 14 * R()); h.noon = noon;
    if (h.t < 0 && !runs) { h.t = 40 + 40 * R(); const to = R() * TAU, r = 6 * R(), u = h.hx + cos(to) * r, v = h.hz + sin(to) * r; if (this.roam.firm(u, v)) { h.gx = u; h.gz = v; } }      // the mob wanders a little round its home
    h.lazy = !runs && eye > 110 && close > 90; const step = min(dt, 0.15); for (const a of L) this.live(a, h, step, eye);
  }
  /** One of them has had enough: it thumps, and everybody near it is off, the nearest first. */
  bolt(h, one) {
    const R = this.R, T = one.T, E = this.eye; if (one.mode !== LOOK && hypot(one.x - E.x, one.z - E.z) < 90) this.say('thump', one.x, one.y, one.z, 1);
    for (const a of h.list) { const d = hypot(a.x - one.x, a.z - one.z); if (a.mode === RUN || a.then === RUN || d > 34 || (a !== one && a.scare < (a.mode === LOOK ? 0.75 : 0.35))) continue; a.then = RUN; a.wait = a === one ? 0.02 : 0.06 + 0.016 * d + 0.25 * R(); a.from = a.T || T; a.gone = 0; a.limit = 30 + 20 * R(); a.fan = 1.7 * (R() - 0.5); a.zig = R() < 0.5 ? 1 : -1; a.zn = 1 + floor(2 * R()); a.cross = 0; }
    if (!(T.v > 4) || T.fx === undefined || this.clock < this.crossing) return;
    // and one takes the short way: across the road, so far ahead of her that it is over with some metres to spare
    const ux = T.vx / T.v, uz = T.vz / T.v; let best = 13, who = null; for (const a of h.list) { if (a.then !== RUN || a.lie > 0.3) continue; const x = a.x - T.x, z = a.z - T.z, f = x * ux + z * uz, l = z * ux - x * uz, side = -sign(l), left = f - CAR[0] - T.v * (0.1 + over(abs(turn(atan2(-side * ux, -side * uz) - a.yaw)) > 1.9 ? 0.1 : 0, abs(l) + 2.2)); if (abs(l) > 2 && abs(l) < 15 && left > 3.5 && left < best) { best = left; who = a; who.over = side; } } if (who) { who.cross = who.over; who.wait = 0.02; this.crossing = this.clock + 9 + 26 * R(); }
  }
  /** Which way to run, and how fast, asked whenever the feet touch the ground. */
  escape(a) {
    const K = KINDS[a.kind], T = a.scare > 0.3 ? a.T : a.from, R = this.R, x = a.x - T.x, z = a.z - T.z, gap = hypot(x, z); if (gap > 75 || (a.gone > a.limit && gap > 36)) return [a.dir, 0]; const v = T.v, pace = K.pace[2] * (0.92 + 0.16 * a.dice) * (a.scare > 0.8 ? 1.08 : 0.94);
    if (a.cross) { const ux = T.vx / (v || 1), uz = T.vz / (v || 1), f = x * ux + z * uz, l = z * ux - x * uz, s = a.cross; if (l * s > 4 || v < 2) a.cross = 0; else if (l * s > -1 || f - CAR[0] - v * over(a.v, abs(l) + 2.2) > 1.4) return [atan2(-(s * ux + 0.28 * uz), -s * uz + 0.28 * ux), pace]; else a.cross = 0; }      // too late: it turns back
    // away from where it will be in a moment; and out of its way rather than along it
    const px = x - 0.7 * T.vx, pz = z - 0.7 * T.vz; let to = atan2(-pz, px); if (v > 2.5) { const ux = T.vx / v, uz = T.vz / v, f = x * ux + z * uz, l = z * ux - x * uz, ahead = smooth(-4, 6, f) * smooth(26, 12, abs(l)), s = sign(l) || a.side, e = atan2(-(uz * 0.95 + s * ux), ux * 0.95 - s * uz); to += turn(e - to) * ahead; }
    if (--a.zn < 0) { a.zig = -a.zig; a.zn = 1 + floor(2.4 * R()); } a.fan *= 0.72; return [to + a.fan + a.zig * lerp(0.30, 0.62, a.dice), pace];
  }
  /** Where its own place is just now: round the mob's home, at noon in the shade of a tree. */
  place(a, h) {
    if (h.noon > 0.5) { if (h.tree === undefined) { h.tree = null; let best = 42; for (const t of this.trees) { const w = t.w ?? 0, d = hypot(t.x - h.hx, t.z - h.hz) + 5 * max(0, 3.6 - w); if (w > 1.7 && d < best && abs(t.z) < 112 && this.roam.firm(t.x + 1.6, t.z)) { best = d; h.tree = t; } } }
      const t = h.tree, S = this.U.uSunW.value; if (t && S.y > 0.2) { const up = 0.62 * t.h / max(0.45, S.y), k = 0.8 * t.w / h.size; return [t.x - S.x * up + a.ox * k, t.z - S.z * up + a.oz * k]; } }
    return [h.gx + a.ox, h.gz + a.oz];
  }
  /** What to do next, at peace. */
  choose(a, h) {
    const R = this.R, r = R(), s = a.size, [px, pz] = this.place(a, h), off = hypot(px - a.x, pz - a.z), noon = h.noon > 0.5, go = (x, z, quick) => { a.act = MOVE; a.ax = x; a.az = z; a.quick = quick; a.t = quick ? 6 + off : 9; a.best = 1e9; a.slow = 0; }; a.gaze = 0; let p;
    if (a.lost) { const q = off > 2 ? this.spot(a, px, pz) : null, d = q ? hypot(q[0] - a.x, q[1] - a.z) || 1 : 0, l = min(d, 9), free = q && a.lost > 1 && this.roam.run(a.x, a.z, (q[0] - a.x) / d, (q[1] - a.z) / d, l, SLIM * s + 0.24, this.roam.at(a.x, a.z), 0, null) >= l; a.vain = hypot(a.x - a.lx, a.z - a.lz) < 0.4 ? a.vain + 1 : 0; a.lx = a.x; a.lz = a.z;
      if (q && !free && a.vain < 3 && (p = this.detour(a, ...q))) { a.lost = 2; return go(...p, hypot(p[0] - a.x, p[1] - a.z) > 2.6 ? 1 : 0); } a.lost = 0; if (!free) { a.act = GRAZE; a.t = 8 + 10 * R(); return undefined; } }      // along the way it has found, the last bit through a door on all fours, until the straight line home is free
    if (off > (noon ? 1.8 : 6.5)) { let bad = false; for (const t of h.cars) if (hypot(t.x - px, t.z - pz) < 34) bad = true; if (!bad && (p = this.spot(a, px, pz)) && hypot(p[0] - a.x, p[1] - a.z) > 0.8) return go(...p, off > 3.2 ? 1 : 0); if (bad && off > 14) { a.act = R() < 0.6 ? GRAZE : WATCH; a.t = 3 + 6 * R(); return undefined; } }      // home again, if nobody stands there
    if (!this.room(a, a.x, a.z) && (p = this.spot(a, a.x, a.z))) return go(...p, 0);
    if (noon) { if (r < 0.82) { a.act = REST; a.t = 30 + 60 * R(); } else { a.act = r < 0.92 ? ITCH : SIT; a.t = 2 + 3 * R(); } return undefined; } if (this.night && r < 0.25) { a.act = REST; a.t = 25 + 40 * R(); return undefined; }
    if (r < 0.44) { a.act = GRAZE; a.t = 3 + 7 * R(); } else if (r < 0.76) { for (let k = 0; k < 5; k++) { const e = (off > 2.5 && k < 2 ? atan2(-(pz - a.z), px - a.x) : a.yaw) + (R() - 0.5) * (1.4 + k), l = (0.5 + 1.3 * R()) * s, x = a.x + cos(e) * l, z = a.z - sin(e) * l; if (this.room(a, x, z)) return go(x, z, 0); } a.act = GRAZE; a.t = 3; }
    else if (r < 0.87) { a.act = SIT; a.t = 2 + 4 * R(); a.gaze = (R() - 0.5) * 1.6; } else if (r < 0.945) { a.act = WATCH; a.t = 1.5 + 3 * R(); a.gaze = (R() - 0.5) * 2.4; } else if (r < 0.98) { a.act = ITCH; a.t = 1.6 + 2 * R(); }
    else { const e = R() * TAU, l = 4 + 6 * R(), x = a.x + cos(e) * l, z = a.z + sin(e) * l; if (hypot(x - px, z - pz) < 6 && this.room(a, x, z)) return go(x, z, 1); a.act = GRAZE; a.t = 4; } return undefined;
  }

  /** Whether the largest of them fits into the middle of that square metre: worked out once, when somebody asks. */
  fits(i, j) { const W = this.roam, k = i * W.long + j; if (!this.tight[k]) { const x = W.box[0] + i + 0.5, z = W.box[1] + j + 0.5; let ok = W.firm(x, z); if (ok) for (const p of W.at(x, z)) { const u = p.x - x, v = p.z - z, r = p.r + 0.34; if (u * u + v * v < r * r) { ok = false; break; } } this.tight[k] = ok ? 1 : 2; } return this.tight[k] === 1; }
  /** In the first seconds the land round every home is looked at, one row of square metres in every picture: so nobody waits for it when one of them is lost. */
  survey() { const W = this.roam, h = this.herds[this.tick % this.herds.length], j = floor(h.hz - W.box[1]) - 40 + (h.row = (h.row ?? -1) + 1); if (h.row < 81 && j >= 0 && j < W.long) for (let i = max(0, floor(h.hx - W.box[0]) - 40), n = min(W.wide, i + 81); i < n; i++) this.fits(i, j); }
  /** Something was in its way to x, z: a step in a bank, a row of termite towers with one door in it. So the way is looked for from square metre to square metre, from there to here, as water would find it. What comes back is the furthest place on it that can be reached in a straight line; null: there is no way. */
  detour(a, x, z) {
    const W = this.roam, [bx, bz] = W.box, i0 = max(0, floor(min(a.x, x) - bx) - 18), j0 = max(0, floor(min(a.z, z) - bz) - 18), w = min(W.wide, floor(max(a.x, x) - bx) + 19) - i0, d = min(W.long, floor(max(a.z, z) - bz) + 19) - j0, n = w * d; if (n > 12000) return null; const num = (u, v) => (floor(v - bz) - j0) * w + floor(u - bx) - i0, goal = num(x, z), here = num(a.x, a.z), next = new Uint16Array(n), Q = [goal]; next[goal] = goal + 1;      // next: one more than the number of the square metre that comes after this one; WALL: nobody fits in there
    for (let h = 0; h < Q.length && !next[here]; h++) { const c = Q[h], i = c % w, j = (c - i) / w; for (let k = 0; k < 4; k++) { const u = i + (k === 0) - (k === 1), v = j + (k === 2) - (k === 3), e = v * w + u; if (u < 0 || v < 0 || u >= w || v >= d || next[e]) continue; if (e !== here && !this.fits(i0 + u, j0 + v)) { next[e] = WALL; continue; } next[e] = c + 1; Q.push(e); } }
    if (!next[here]) return null; const L = W.at(a.x, a.z), m = SLIM * a.size + 0.13; let c = here, q = null; while (c !== goal) { c = next[c] - 1; const u = bx + i0 + (c % w) + 0.5, v = bz + j0 + floor(c / w) + 0.5, l = hypot(u - a.x, v - a.z) || 1; if (l > 10) break; if (!q || W.run(a.x, a.z, (u - a.x) / l, (v - a.z) / l, l, m, L, 0, null) >= l) q = [u, v]; } return q;
  }

  // ---------- how one of them lives, picture by picture ----------
  live(a, h, dt, eye) {
    if (a.then >= 0 && (a.wait -= dt) <= 0) { const m = a.then; a.then = -1; a.mode = m; a.t = m === WARY ? 7 + 8 * this.R() : m === PEACE ? 1 + 4 * this.R() : a.t; if (m === PEACE) a.act = this.R() < 0.5 ? GRAZE : SIT; }
    const s = a.size, K = KINDS[a.kind], T = a.T; let pose = 1, look = 0, lie = 0, face = null, walk = 0; a.dodge -= dt;
    if (a.mode === RUN) { if (!a.hop && a.lift < 0.25 && a.lie < 0.35) this.spring(a, h, eye); pose = a.hop ? 1.2 : 2; }
    else if (a.mode === WARY || a.mode === LOOK) { pose = 2; const q = T || a.from || h.truck; if (q) { const r = turn(atan2(-(q.z - a.z), q.x - a.x) - a.yaw); look = clamp(r, -1.45, 1.45); if (abs(r) > 1.75) face = a.yaw + r - sign(r) * 0.7; } if (a.mode === LOOK && !a.hop && (a.t -= dt) < 0) { a.mode = PEACE; a.act = SIT; a.t = 1 + 5 * this.R(); } }
    else { a.t -= dt; if (a.act === MOVE) { const x = a.ax - a.x, z = a.az - a.z, d = hypot(x, z); if (a.quick) { pose = 1.1; if (!a.hop && a.lift < 0.2) { if (d < 1.1 || a.t < 0) { a.act = d < 1.1 ? GRAZE : SIT; a.t = a.lost ? 0.2 : 1 + 3 * this.R(); } else this.spring(a, h, eye); } } else if (d < 0.14 || a.t < 0) { a.act = GRAZE; a.t = a.lost ? 0.1 : 2 + 5 * this.R(); } else { walk = 1; pose = 0.12; const e = turn(atan2(-z, x) - a.yaw); a.yaw = turn(a.yaw + clamp(e, -0.95 * dt, 0.95 * dt)); walk = abs(e) > 1.1 ? 0.25 : min(1, 0.3 + d); } }
      else if (!a.hop && a.t < 0) this.choose(a, h); else if (a.act === GRAZE) pose = this.wet > 0.4 ? 1 : 0; else if (a.act === SIT) { pose = 0.95 + 0.4 * a.dice; look = a.gaze; } else if (a.act === WATCH) { pose = 1.9; look = a.gaze; } else if (a.act === ITCH) { pose = 1.75; lie = -1; } else if (a.act === REST) { lie = 1; pose = (a.dice * 7.3 + this.clock * 0.02) % 1 < 0.3 ? 0.15 : 1; look = 0.4 * sin(this.clock * 0.13 + a.dice * 40); } }
    // the ground under it
    if (a.hop) this.fly(a, h, dt, eye); else {
      if (walk && a.lift < 0.06) a.run = 0; const on = walk && a.run < 0.5 && a.lie < 0.2 && a.head < 0.7; a.v += clamp((on ? walk * K.pace[a.kind] * sqrt(s) : 0) - a.v, -7 * dt, 1.4 * dt); a.lift += clamp((on || (a.v > 0.05 && a.run < 0.5) ? 1 : 0) - a.lift, -5.5 * dt, 4 * dt);
      if (a.v > 0.01) { if (a.run < 0.5) { a.L = max(0.22, 0.46 * min(1, 0.45 + a.v / 0.6)) * s; const was = a.ph; a.ph = (a.ph + a.v * dt / a.L) % 1; if (a.ph < was && !(this.roam.run(a.x, a.z, cos(a.yaw), -sin(a.yaw), 0.6, SLIM * s + 0.1, this.roam.at(a.x, a.z), 0, null) > 0.45)) { a.t = 0; a.v = 0; } } this.move(a, a.yaw, a.v * dt); }
      else if (face !== null && a.lie < 0.2) { const e = turn(face - a.yaw); if (abs(e) > 0.05) { a.yaw = turn(a.yaw + clamp(e, -3.2 * dt, 3.2 * dt)); a.run = 1; a.L = 0.3 * s; a.ph = (a.ph + dt / a.beat) % 1; a.lift = min(0.7, a.lift + 9 * dt); } }      // it turns on the spot with a hop or two
      a.up = max(0, a.up - 3 * dt); a.look += clamp(look - a.look, -3.4 * dt, 3.4 * dt); this.foot(a, false, eye > 90);
    }
    a.lie += clamp(lie - a.lie, -(a.mode ? 3.2 : 1.1) * dt, (lie < 0 ? 2.6 : 0.6) * dt); if (a.lie < 0 && lie >= 0) a.lie = min(0, a.lie + 3 * dt); a.head += clamp(pose - a.head, -1.7 * dt, (a.mode ? 5.5 : 1.8) * dt); if (a.gap < 16 || h.state === RUN) for (const t of h.cars) if (abs(t.x - a.x) < 16 && abs(t.z - a.z) < 16) this.clear(a, h, t, dt, eye);
  }
  /** Which of the fourteen pictures from afar comes closest to what it is doing. */
  pose(a) { return a.lie > 0.5 ? 3 : a.lift > 0.4 ? (a.run > 0.5 ? 8 + (floor(a.ph * 6 + 0.5) % 6) : 4 + (floor(a.ph * 4 + 0.5) % 4)) : a.head < 0.5 ? 0 : a.head < 1.5 ? 1 : 2; }
  /** Moves it that far, but not into water, down a bank or into a trunk: at their edge it slides along. Returns whether it got on. */
  move(a, dir, m) { const W = this.roam; let x = a.x + cos(dir) * m, z = a.z - sin(dir) * m; if (!W.firm(x, z) && W.firm(a.x, a.z)) { if (W.firm(x, a.z)) z = a.z; else if (W.firm(a.x, z)) x = a.x; else return false; } a.x = x; a.z = z; W.out(a, SLIM * a.size + 0.06, W.at(x, z), 0); return true; }
  /** From where it stands into the first leap. */
  spring(a, h, eye) { a.hop = 1; a.run = 1; a.ph = 0; a.dir = a.yaw; a.v = 0; a.look = 0; a.fail = 0; this.land(a, h, eye); }
  /** Who and what is in the way of a leap besides the trees: the others, and the trucks where they will be within the next second. */
  around(a, h) {
    const B = this.block; let n = 0; const add = (x, z, room) => { const q = B[n++] ||= {}; q.x = x; q.z = z; q.room = room; }; for (const m of h.mates) for (const b of m.list) if (b !== a && abs(b.x - a.x) < 5 && abs(b.z - a.z) < 5) add(b.x + 0.2 * b.v * cos(b.dir), b.z - 0.2 * b.v * sin(b.dir), 0.34 * (a.size + b.size));
    if (!a.cross) for (const t of h.cars) if (abs(t.x - a.x) < 40 && abs(t.z - a.z) < 40) for (let k = 0; k < (t.v > 1 ? 4 : 1); k++) add(t.x + 0.35 * k * t.vx, t.z + 0.35 * k * t.vz, t.fx === undefined ? 1.4 : 3.1); for (; n < B.length; n++) B[n].x = 1e9; return B;
  }
  /** The feet touch the ground: now it is decided where the next leap goes. */
  land(a, h, eye) {
    const R = this.R, W = this.roam, T = a.beat, s = a.size, first = a.v < 0.1, flees = a.mode === RUN; a.d0 = a.dir; a.v0 = a.v; a.air = 0; a.round = max(0, a.round - T); let to, want; if (a.fail > 30) a.fail = 0;
    if (!first) { a.gone += a.v * T; if (eye < 60) this.say('thump', a.x, a.y, a.z, clamp(0.10 + 0.05 * a.v * s, 0.1, 0.6)); if (eye < 140 && this.wet < 0.3) { const L = this.puffs[0]; if (L.length < 60 && a.v > 2) L.push({ x: a.x - cos(a.dir) * 0.1, y: a.y, z: a.z + sin(a.dir) * 0.1, a: clamp(0.03 * a.v * s, 0.05, 0.4) }); } }
    if (flees) [to, want] = this.escape(a); else if (a.mode === PEACE && a.act === MOVE) { const x = a.ax - a.x, z = a.az - a.z, d = hypot(x, z); to = atan2(-z, x); want = d < 1.0 ? 0 : min(2.7 * sqrt(s), 0.85 * d / T); if (d < a.best - 0.4) { a.best = d; a.slow = 0; } else if ((a.slow += T) > 2 || a.t < 0) { a.lost = 1; want = 0; } } else { to = a.dir; want = 0; }      // lost: 1: for two seconds it has not come nearer, 2: on its way round
    let v = first ? min(want, flees ? 4.4 * sqrt(s) : 2.1) : clamp(want, a.v0 - 3.3, a.v0 + 2.6); if (want === 0 && v < 1.6) return this.sits(a);
    const m = SLIM * s + (a.lost > 1 && !flees ? 0.13 : 0.24), L = W.at(a.x, a.z), B = this.around(a, h); let need = v * T + 0.9, way = to; if (!W.firm(a.x, a.z)) { way = W.land(a.x, a.z, to); W.far = 3; } else { way = W.way(a, to, need, m, L, 0, B); if (W.far < 1.3) { way = W.open(a, to, 5, m, L, 0, B); a.cross = 0; } } if (W.far < 0.9) { a.fail++; if (!flees || a.fail > 5) return this.sits(a); v = 1.0; } else if (W.far < need) v = min(v, max(1.1, (W.far - 0.6) / T));
    const e = turn(way - a.dir), sharp = abs(e); if (first && sharp > 2) v = min(v, 2.6); if (!first && sharp > 1.1) v *= lerp(0.85, 0.5, smooth(1.1, 2.6, sharp)); a.d1 = a.dir + e; a.v1 = v; a.L = max(0.3 * s, v * T); a.lean = clamp(0.60 * e * min(1, v / 6.5), -0.5, 0.5); a.high = flees && v > 5 && R() < 0.13 ? 0.15 + 0.25 * R() : 0;      // now and then one goes higher than it needs to
  }
  /** It has come down for the last time. */
  sits(a) { const R = this.R; a.hop = 0; a.v = min(a.v, 1.2); a.lean = 0; if (a.mode === RUN) { a.mode = LOOK; a.t = 5 + 9 * R(); } else if (a.mode === PEACE) { a.act = R() < 0.4 ? WATCH : R() < 0.5 ? SIT : GRAZE; a.t = a.lost ? 0.2 : 1 + 3 * R(); } }
  /** One picture of somebody who hops. Direction and speed change only while the feet are on the ground; in the air it goes straight on, from the height it has left to the height where it will land. */
  fly(a, h, dt, eye) {
    a.lift = min(1, a.lift + 9 * dt); a.ph += dt / a.beat; if (a.ph >= 1) { a.ph %= 1; this.foot(a, true); this.land(a, h, eye); if (!a.hop) return; } const D = duty(a.L / a.size), go = (m) => this.move(a, a.dir, m);
    if (a.ph < D) { const t = smooth(0, 1, a.ph / D); a.dir = a.d0 + (a.d1 - a.d0) * t; a.v = lerp(a.v0, a.v1, t); if (!go(a.v * dt)) { a.v1 = min(a.v1, 1); a.v = min(a.v, 1); } this.foot(a, false, eye > 90); a.up = 0; a.look += (a.lean - a.look) * min(1, 18 * dt); }
    else { const w = (a.ph - D) / (1 - D); if (!a.air) { a.air = 1; a.dir = turn(a.d1); a.v = a.v1; a.y0 = a.y; const m = a.v * a.beat * (1 - a.ph); a.y1 = this.height(a.x + cos(a.dir) * m, a.z - sin(a.dir) * m); a.high += max(0, this.height(a.x + 0.5 * cos(a.dir) * m, a.z - 0.5 * sin(a.dir) * m) - 0.5 * (a.y0 + a.y1)); } if (!go(a.v * dt)) a.v = 0; a.y = lerp(a.y0, a.y1, w); a.up = 4 * a.high * w * (1 - w); a.look += (a.lean * (1 - w) - a.look) * min(1, 9 * dt); a.sx *= 1 - min(1, 3 * dt); a.sz *= 1 - min(1, 3 * dt); }
    a.yaw = turn(a.yaw + turn(a.d1 - a.yaw) * min(1, 9 * dt));
  }
  /** Whatever happens, nobody is hit: whoever would be under her within half a second leaps aside at once, wherever its feet are; and nobody is ever drawn nearer than a hand to her. */
  clear(a, h, t, dt, eye) {
    const man = t.fx === undefined, l = hypot(t.fx || 0, t.fz || 0) || 1, fx = man ? 1 : t.fx / l, fz = man ? 0 : t.fz / l, [lon, lat] = man ? MAN : CAR, m = 0.42 * a.size + 0.2, x = a.x - t.x, z = a.z - t.z; let f = x * fx + z * fz, r = z * fx - x * fz; const u = t.vx * fx + t.vz * fz, w = t.vz * fx - t.vx * fz, af = a.hop ? a.v * (cos(a.dir) * fx - sin(a.dir) * fz) : 0, ar = a.hop ? a.v * (-sin(a.dir) * fx - cos(a.dir) * fz) : 0;
    if (a.dodge < 0 && t.v > 0.8) { let hit = false; for (let k = 1; k < 7 && !hit; k++) { const q = 0.09 * k; hit = abs(f + (af - u) * q) < lon + m && abs(r + (ar - w) * q) < lat + m; }
      if (hit) { const W = this.roam, L = W.at(a.x, a.z); let s = r === 0 ? a.side : sign(r); const way = (q) => { const c = 0.35 * sign(u || 1) * fx - q * fz, n = 0.35 * sign(u || 1) * fz + q * fx, e = hypot(c, n); return [c / e, n / e]; }; let [c, n] = way(s); if (abs(r) < lat && W.run(a.x, a.z, c, n, 3, SLIM, L, 0, null) < 2.4) { const [c2, n2] = way(-s); if (W.run(a.x, a.z, c2, n2, 3, SLIM, L, 0, null) > 2.4) { s = -s; c = c2; n = n2; } }
        a.mode = RUN; a.then = -1; a.cross = 0; a.T = a.from = t; a.gone = min(a.gone, 10); a.limit = max(a.limit, 30); a.hop = 1; a.run = 1; a.lift = 1; a.lie = 0; a.air = 0; a.dir = a.d0 = a.d1 = atan2(-n, c); a.v = a.v0 = a.v1 = max(8.5, 0.8 * abs(u)); a.L = a.v * a.beat; a.ph = 0.75 * duty(a.L / a.size); a.high = 0.35; a.lean = 0; a.dodge = 0.42; if (eye < 60) this.say('thump', a.x, a.y, a.z, 0.8); } }
    const pf = lon + 0.12 + m - abs(f), pr = lat + 0.12 + m - abs(r); if (pf > 0 && pr > 0) { if (pr < pf + 0.4 * abs(u)) r += (r === 0 ? a.side : sign(r)) * pr; else f += (f === 0 ? 1 : sign(f)) * pf; a.x = t.x + f * fx - r * fz; a.z = t.z + f * fz + r * fx; a.y = max(a.y, this.height(a.x, a.z)); a.hx = 1e9; }
  }
  /** A shot along a line, or something that goes off near by: whoever is close runs. Nobody has a gun in Australia; the names are there because the herds have them. */
  leap(p, d, far) { const l = hypot(d[0], d[2]) || 1; for (const h of this.herds) for (const a of h.list) { const x = a.x - p[0], z = a.z - p[2], u = (x * d[0] + z * d[2]) / l, c = abs(z * d[0] - x * d[2]) / l; if (u > 0 && u < far + 8 && c < 9) this.burst(a.x + 0.5, a.z); } return 0; }
  burst(x, z) { for (const h of this.herds) { if (hypot(h.x - x, h.z - z) > 60) continue; const T = { x, z, vx: 0, vz: 0, v: 0, fx: 1, fz: 0 }; let one = null, best = 1e9; for (const a of h.list) { const d = hypot(a.x - x, a.z - z); a.T = T; a.gap = d; a.scare = 2; if (d < best) { best = d; one = a; } } if (one) this.bolt(h, one); } }
}
let begun = null;
/** The longest shaders of the animals are begun long before anybody needs them: the driver translates them beside the script while that sows the grass and plants the trees (see early.js). Those for the shadows want the same lamps as the game has: a sun with shadows, the sky, a pair of headlamps; and what three.js does to a material before it draws a shadow: the other side of it, and a limit where it melts away. If something of that is changed one day, nothing breaks: they are only made a second time, when they are needed. */
export function soon(renderer) {
  if (!renderer || begun) return; const H = Object.create(Fauna.prototype), U = (H.U = {}), t = new THREE.WebGLRenderTarget(1, 1), cam = new THREE.Camera(), old = renderer.getRenderTarget(), g = new THREE.PlaneGeometry(), one = (m, side = THREE.BackSide, test = 0) => { m.side = side; m.alphaTest = test; return new THREE.Mesh(g, m); }, bare = new THREE.Scene(), lit = new THREE.Scene(), sun = new THREE.DirectionalLight();
  sun.castShadow = true; bare.add(new THREE.Mesh(g, H.portrait(0, 1))); lit.add(sun, new THREE.HemisphereLight(), new THREE.SpotLight(), one(H.depth(H.own(0)), THREE.BackSide, 0.5), one(crocShade(U)), one(craneShade(U), THREE.DoubleSide)); renderer.setRenderTarget(t); for (const s of [bare, lit]) renderer.compile(s, cam); renderer.setRenderTarget(old); renderer.getContext().flush(); t.dispose(); begun = [bare, lit];      // kept for good: a program that nobody uses is thrown away
}
