/* The raft of the Mitchell, 1986: two rubber boats side by side, alloy planks bolted across them, an outboard motor, and a Land Rover on top. It floats on twelve cells, six to a boat; every wheel that stands on it presses on the place where it stands, so it sinks and tips under her, and what moves on it moves with it.
 * Each boat has two chambers of air, one in front and one behind (air, 0 to 1). Whoever strikes sharp wood too fast has a hole in one of them (pierce): that corner sinks and drags, and the whole of it leans, but the other three carry her across. With two holes it goes down, slowly, and no deeper than one can stand (down).
 * Own axes: z towards the bow, x to the left, m from the middle of the deck. yaw: as trucks have it, the bow points to [sin, cos] in x and z. a, b: how much the deck rises for every metre towards the bow and to the left.
 * Pure arithmetic, no three.js, so tools/test_ferry.mjs can load trucks on it in Node. How it looks is in ferrying.js, the trial round it in crossing.js. world.ferry is asked by Gulf.ground() before the bed of the river is (under), and is told by each wheel what stands on it (bears, called from vehicle.js).
 * Measured: the boats, 5.5 m long, from a slide with the truck as ruler (docs/1986.md). ASSUMED: all weights, how the rubber gives, the motor. */
import { clamp, lerp, smooth } from './world.js'; import { SNAGS } from './wood86.js';
const { sin, cos, abs, sign, hypot, max, min } = Math, G = 9.81;
export const BOAT = { long: 5.6, wide: 1.72, tube: 0.46, off: 0.98 }, DECK = { half: 2.36, wide: 0.36, at: 0.743, up: 0.56 }, RAMP = 2.95;      // off: how far from the middle each boat lies; DECK: half its length, half the width of a runway and how far from the middle, how high it lies above the bottom of the boats; RAMP: how long the ramps are
const CELLS = [1, -1].flatMap((e) => Array.from({ length: 6 }, (_, i) => ({ x: e * BOAT.off, z: (i - 2.5) * BOAT.long / 6, g: -99, d: 0, k: (e < 0 ? 1 : 0) + (i < 3 ? 2 : 0) }))), LONG = BOAT.long / 6, HULL = [BOAT.off + BOAT.wide / 2, BOAT.long / 2 + 0.06];
const MASS = 500, HEAVE = 1500, IA = 3400, IB = 1700, IY = 2600, HOLD = 2600, GRIP = 17000, HARD = 1.15, STAND = 1.14;      // HARD: so fast a drowned tree goes through the rubber, m/s. STAND: how deep the boats lie at most when they have gone down, m: up to the hip. kg, kg m2, with the water that has to move along; HOLD: with how much force the men on the bank hold it, GRIP: how hard it may be stopped before she slides on her planks, N
export class Ferry {
  /** at: { x, z, yaw } where it lies at first, with its bow on the bank. */
  constructor(world, at) { this.w = world; this.home = { ...at }; this.cells = CELLS.map((c) => ({ ...c })); this.reset(); }
  reset(at = this.home) { Object.assign(this, { x: at.x, z: at.z, yaw: at.yaw, y: 0.50, a: 0, b: 0, vx: 0, vz: 0, vy: 0, wa: 0, wb: 0, wy: 0, throttle: 0, tiller: 0, t: 0, on: 0, aground: 0, knock: 0, touched: 0, swamped: 0, bail: 0 }); this.load = [0, 0, 0, 0, 0, 0]; this.last = [0, 0, 0, 0, 0, 0]; this.wheels = 0; this.count = 0; this.level = this.w.waterY(at.x, at.z); if (this.level < -1e8) this.level = -6.4; this.F = [sin(this.yaw), cos(this.yaw)]; this.rope = null; this.ramp = 0; this.foot = null; for (const c of this.cells) c.g = -99; this.next = 0; this.hits = []; return this; }
  /** Which of the four chambers lies there: 0 left bow, 1 right bow, 2 left stern, 3 right stern. */
  static chamber(x, z) { return (x < 0 ? 1 : 0) + (z < 0 ? 2 : 0); }
  /** A hole at x, z in the rubber. Not two from one blow, and none in what is flat already. held: how well somebody keeps it shut, 0 to 1 (crossing.js). */
  pierce(x, z) { const k = Ferry.chamber(x, z), H = this.holes; if (H.some((h) => h.k === k) || (H.length && this.t - H.at(-1).t < 5)) return null; const h = { k, x: sign(x || 1) * clamp(abs(x), 0.35, 1.61), z: clamp(z, -2.5, 2.62), t: this.t, held: 0 }; if (abs(h.z) < 2.2) h.x = sign(h.x) * 1.61; H.push(h); return h; }
  /** The men have put a patch on it and pumped. */
  mend() { this.holes.length = 0; this.air.fill(1); this.down = 0; }
  /** Four sound chambers and no memory of any tree: with the first step after reset(). */
  air = [1, 1, 1, 1]; holes = []; down = 0; bear = 0;
  whole() { this.met = new Map(); this.push = [0, 0, 0]; this.press = this.rub = 0; this.air = [1, 1, 1, 1]; this.holes = []; this.down = this.bear = 0; }
  /** Tied to the bank where it lies, ramps down on it. */
  moor() { this.rope = { x: this.x, z: this.z, yaw: this.yaw }; this.lower(); return this; }
  lower() { const f = [-1, 1].map((e) => { const p = this.point(e * DECK.at, DECK.half + RAMP - 0.05); return this.w.gridH(p[0], -p[2]) + 0.035; }); this.foot = f; this.ramp = 1; }
  cast() { this.rope = null; this.ramp = 0; this.foot = null; }
  /** Own axes and back. up: m above the deck. */
  point(x, z, up = 0) { const [s, c] = this.F; return [this.x + s * z + c * x, this.level + this.y + this.a * z + this.b * x + up, this.z + c * z - s * x]; }
  local(x, z) { const [s, c] = this.F, dx = x - this.x, dz = z - this.z; return [dx * c - dz * s, dx * s + dz * c]; }
  velocity(x, z) { const [s, c] = this.F, w = this.wy; return [this.vx + w * (z * c - x * s), this.vy + this.wa * z + this.wb * x, this.vz - w * (z * s + x * c)]; }
  inside(x, z, m = 0) { const [a, b] = this.local(x, z); return abs(a) < HULL[0] + m && abs(b) < HULL[1] + m; }
  /** How much of the air is gone at the worst corner. */
  get limp() { return 1 - min(...this.air); }
  /** Between its rubber walls there is no river. */
  dry(x, z) { return this.inside(x, z); }
  /** What a wheel, a boot or a skid plate at x, z finds here, if anything: writes it over what the river bed has said. y: how high its lowest point is. */
  under(x, z, y, o) {
    const dx = x - this.x, dz = z - this.z; if (dx * dx + dz * dz > 36) return; const [lx, lz] = this.local(x, z), r = abs(abs(lx) - DECK.at) < DECK.wide; let h, k = 1, st = this.a, sd = this.b;
    if (abs(lz) <= DECK.half + 0.02) { if (abs(lx) > HULL[0]) return; h = this.level + this.y + this.a * lz + this.b * lx - (r ? 0 : 0.10); }      // beside the planks lie the cross ladders and the rubber, a hand lower
    else if (this.ramp > 0.9 && r && lz > 0 && lz < DECK.half + RAMP) { const t = (lz - DECK.half) / RAMP, e = lx > 0 ? 1 : 0, y0 = this.level + this.y + this.a * DECK.half + this.b * lx, y1 = this.foot[e]; h = y0 + (y1 - y0) * t; k = 1 - t; st = (y1 - y0) / RAMP; sd = this.b * k; }
    else if (abs(lx) < HULL[0] && abs(lz) < HULL[1]) h = this.level + this.y + this.a * lz + this.b * lx - 0.10; else return;
    if (h <= o.h || y < h - 0.32) return; const [s, c] = this.F, gx = st * s + sd * c, gz = st * c - sd * s, l = 1 / hypot(gx, 1, gz); o.h = h; o.soft = 0; o.deck = 2; o.fixed = true; o.on = o.earth = null; o.log = 0; o.slick = r ? 0.12 : 0.6; o.sand = o.black = o.rock = o.road = o.rib = o.hole = 0; o.nx = -gx * l; o.ny = l; o.nz = -gz * l;
    const m = o.mv = this.velocity(lx, clamp(lz, -HULL[1], DECK.half)); if (k < 1) { m[0] *= k; m[1] *= k; m[2] *= k; } o.bed = this; o.bk = k; o.bx = lx; o.bz = min(lz, DECK.half);
  }
  /** A wheel stands on it with the force F (what the deck does to the wheel, N). o: what under() has written. */
  bears(F, o) { const L = this.load, k = o.bk, [s, c] = this.F, f = -(F[0] * s + F[2] * c) * k, l = -(F[0] * c - F[2] * s) * k; L[0] -= F[0] * k; L[1] -= F[1] * k; L[2] -= F[2] * k; L[3] -= F[1] * k * o.bz; L[4] -= F[1] * k * o.bx; L[5] += o.bz * l - o.bx * f; if (F[1] > 200 && o.bz < DECK.half - 0.01) this.count++; }
  /** Something that stands or drifts in the river, { s, d, r, vx, vz: its own way, of: what it is a part of }, against the rubber. Seen from above the raft is a box with round corners, wide ones at the bow, so whoever strikes with one of them slides off along it. The rubber gives in by a foot, takes the blow and hands nothing back: it lies against the wood then, and creeps out of it again. It used to be a spring, and threw three tonnes four metres back (pin 57). hits: [what, how hard, m/s, where: x, z, the hole it has made, or null]. All of it ASSUMED, but for where the friction of her tyres on the planks ends (GRIP). */
  meets(t, ff, fl, push) {
    const [x, z] = this.local(t.s, -t.d), c = z > 0 ? 1.25 : 0.4, a = abs(x) - HULL[0] + c, b = abs(z) - HULL[1] + c; if (a > c + t.r || b > c + t.r) return; const l = hypot(max(a, 0), max(b, 0)), p = t.r + c - l - min(max(a, b), 0); if (p <= 0) return;
    const [s, k] = this.F, gx = sign(x) * (a > 0 && b > 0 ? a / l : a > b ? 1 : 0), gz = sign(z) * (a > 0 && b > 0 ? b / l : a > b ? 0 : 1), V = this.velocity(x, z), wx = V[0] - (t.vx || 0), wz = V[2] - (t.vz || 0), vl = wx * k - wz * s, vf = wx * s + wz * k, v = vl * gx + vf * gz, u = vf * gx - vl * gz;      // g: from the hull to the wood, v: how fast it presses into it, u: how fast it slides along
    const who = t.of || t, m = this.met.get(who), late = this.t - (m?.at ?? -9), blow = late > 2.5 && v > 0.25 ? this.t : m?.blow ?? -9, held = 2600 * (1 - smooth(1.1, 2.2, this.t - blow)); this.met.set(who, { at: this.t, blow });      // held: for a second the branches keep hold of the rubber. Without that she rocked back on her springs and pushed the raft away again. over: after some seconds it slips over a tree that lies under the water
    const over = who.sunk ? 1 - 0.93 * smooth(2.2, 5, this.t - blow) : 1, N = over * min(GRIP, v < 0 ? 12000 * p * max(0, 1 + v / 0.10) - held * Math.tanh(-v / 0.05) : 12000 * p + (9000 * min(1, p / 0.05) + 15000 * p) * Math.tanh(v / 0.22)), T = (60 + 0.20 * max(0, N)) * Math.tanh(u / 0.12); push[0] -= N * gz + T * gx; push[1] -= N * gx - T * gz; push[2] += z * (T * gz - N * gx) + x * (N * gz + T * gx); t.of?.shove?.(t, N, this, gx, gz);
    this.press = max(this.press, N); this.rub = max(this.rub, abs(u) * clamp(N / 1500, 0, 1)); if (blow === this.t) { this.touched++; const hole = v > (t.sharp ?? HARD) ? this.pierce(x, z) : null; this.hits.push([t, v, x, z, hole]); }
  }
  step(dt) {
    if (!this.t) this.whole(); this.press = this.rub = 0; for (const h of this.holes) { const to = h.held * (0.15 + 0.15 * smooth(1.9, 2.7, this.bear)), A = this.air; A[h.k] += (to - A[h.k]) * (1 - Math.exp(-dt / 8)); } if (this.holes.length > 1) this.down = min(1, this.down + dt / 14); const W = this.w, L = this.load, q = this.last; for (let i = 0; i < 6; i++) { q[i] = L[i]; L[i] = 0; } this.wheels = this.count; this.count = 0; this.bear += (max(0, -q[1]) / 9810 - this.bear) * min(1, dt * 2); this.t += dt; const s = sin(this.yaw), c = cos(this.yaw); this.F[0] = s; this.F[1] = c;
    let Fx = q[0], Fy = q[1] - MASS * G, Fz = q[2], Ma = q[3], Mb = q[4], My = q[5], draft = 0, deep = 0, stuck = 0, end = 0; const swell = 0.012 * sin(this.t * 1.7) + 0.007 * sin(this.t * 2.9 + 1);
    { const n = this.cells[this.next = (this.next + 1) % 12], p = this.point(n.x, n.z); n.g = W.gridH(p[0], -p[2]); }      // the bed under one of the cells after the other: that is often enough
    for (const n of this.cells) {
      const v = this.vy + this.wa * n.z + this.wb * n.x, low = this.level + this.y + this.a * n.z + this.b * n.x - DECK.up, d = this.level + swell * (1 + 0.4 * n.x) - low, e = clamp(d, 0, BOAT.tube), air = this.air[n.k]; n.d = d; let N = 1000 * G * LONG * (BOAT.wide * 0.9 * e - 0.28 * min(e, 0.12)) * (0.16 + 0.84 * air) * (1 - 0.66 * this.down); if (d > 0) N -= v * 900 * min(1, d * 12); if (d > BOAT.tube && air > 0.95) deep += dt; draft += e / 12;      // of a chamber without air only the boards and the folds of it still float
      const g = max(n.g, this.level - (this.down > 0 ? STAND : 99)) - low; if (g > 0) { const S = max(0, 52000 * g - 2600 * v); N += S; stuck += S; end += S * n.z; } Fy += N; Ma += N * n.z; Mb += N * n.x;
    }
    if (this.holes.length === 1) { const t = hypot(this.a, this.b), k = 170000 * max(0, t - 0.125) / (t + 1e-6); Ma -= k * this.a; Mb -= k * this.b; }      // one flat corner never turns her over: beyond seven degrees a hidden hand holds against it (nothing real does), or a heavy truck in a bend slid down her planks
    // what brakes it in the water: along its boats little, across them much
    const cur = W.water?.drift?.(this.x, this.z) || [0, 0, 0], rx = this.vx - cur[0], rz = this.vz - cur[2], u = rx * s + rz * c, v = rx * c - rz * s, k = 0.45 + 4 * draft, D = -(70 * u + 105 * u * abs(u)) * k, E = -(260 * v + 820 * v * abs(v)) * k, w = this.wy; My -= (1500 * w + 5200 * w * abs(w)) * k;
    // rubber without air hangs in the water like a sack: it brakes on its side, and pulls her head round to it
    let sack = 0, pull = 0; for (let i = 0; i < 4; i++) { const q = 1 - this.air[i]; if (q < 0.02) continue; const f = q * (95 * u + 150 * u * abs(u)); sack -= f; pull += (i & 1 ? -1 : 1) * f * 2.1; } My += pull;
    // the motor hangs behind the two boats. Forwards it pushes with a hundred kilos, back with half of that, and it pulls the stern to the side to which it is turned
    const T = (this.throttle > 0 ? 1050 : 620) * this.throttle, st = this.tiller * 0.62, tf = T * cos(st), tl = -T * sin(st); let ff = D + tf + sack, fl = E + tl; My += -HULL[1] * tl;
    const push = this.push; push[0] = push[1] = push[2] = 0; if (stuck > 0) { const gx = this.vx * s + this.vz * c, gl = this.vx * c - this.vz * s, off = -this.throttle * sign(end), m = 0.55 * stuck * (off > 0 ? 1 - 0.85 * min(1, off) : 1), h = hypot(gx, gl) + 1e-6, f = -m * Math.tanh(h / 0.05) / h; ff += f * gx; fl += f * gl; My -= 1.2 * m * Math.tanh(w / 0.05); } this.aground = stuck;      // off: the motor pulls her away from the end that lies on the sand. Its wash digs the sand out from under her, or whoever ran on to it with way on would never get off again
    if (this.rope) { const R = this.rope, ex = R.x - this.x, ez = R.z - this.z, f = [9000 * ex - 3200 * this.vx, 9000 * ez - 3200 * this.vz], h = hypot(...f); if (h > HOLD) { f[0] *= HOLD / h; f[1] *= HOLD / h; const slip = (h / HOLD - 1) * dt * 0.6; R.x -= ex * min(1, slip); R.z -= ez * min(1, slip); } Fx += f[0]; Fz += f[1]; let e = R.yaw - this.yaw; e = Math.atan2(sin(e), cos(e)); My += clamp(16000 * e - 9000 * w, -5200, 5200); }      // the men on the bank: they hold it, but whoever tears off with spinning wheels pushes it away under himself
    for (const t of this.w.perils?.list || SNAGS) this.meets(t, ff, fl, push); ff += push[0]; fl += push[1]; My += push[2];
    Fx += ff * s + fl * c; Fz += ff * c - fl * s; const M = MASS + 220;
    this.vx += Fx / M * dt; this.vz += Fz / M * dt; this.vy += Fy / HEAVE * dt; this.wa += (Ma - 5200 * this.wa) / IA * dt; this.wb += (Mb - 3400 * this.wb) / IB * dt; this.wy += My / IY * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt; this.a = clamp(this.a + this.wa * dt, -0.4, 0.4); this.b = clamp(this.b + this.wb * dt, -0.4, 0.4); this.yaw += this.wy * dt;
    this.draft = draft; if (deep > 0 && !this.holes.length) this.swamped += deep; else this.swamped = max(0, this.swamped - dt * 0.2);      // swamped: how long the river has run in over the tubes
    if (this.ramp && this.foot) for (const e of [0, 1]) { const p = this.point((e ? 1 : -1) * DECK.at, DECK.half + RAMP - 0.05); this.foot[e] = W.gridH(p[0], -p[2]) + 0.035; }
  }
}
