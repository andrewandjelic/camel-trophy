/* Rain on the forest, on the truck and over your head; what drips afterwards; wind in the leaves; thunder.
 *
 * Rain is counted here, not hissed. Drops come in the sizes Marshall and Palmer measured (their number falls as exp(-4.1 R^-0.21 D), R in mm/h), fall
 * at terminal speed, 9.65 - 10.3 exp(-0.6 D) m/s, and hit with a real push: 0.85 rho v^2 D^2 at its peak, over after about D / v, half a millisecond.
 * A 5 mm drop pushes 30 times harder than a 1.5 mm one and twice as long, so a few big drops make most of a downpour's sound, and make it darker.
 *  - the truck: every drop strikes a sheet of metal or canvas with its own modes; in the cab it is the roof, bay by bay between the ribs
 *  - near drops: one short grain each, by what they fall on: leaf, big leaf, clay, puddle with its bubble, glass
 *  - the rest of the forest: thousands of hits a second from every distance, too many to tell apart, coloured by leaves, clay and air
 *  - the first drops of a shower, some five a second: fat ones that one can count, on the ground, on the bonnet, on the roof over one's head
 *  - thunder: one shock from each bend of a crooked channel kilometres long, each heard when it arrives */
import { cabOf } from './cab.js';
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), step = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const SIZES = [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6], N = SIZES.length, FALL = SIZES.map((D) => 9.65 - 10.3 * Math.exp(-0.6 * D)), PUSH = SIZES.map((D, k) => 8.5e-4 * (FALL[k] * D) ** 2);   // mm, m/s, newtons
const GRAINS = 96, SKY = 1 << 19, STROKE = [1, 0.55, 0.4], pair = (n) => [new Float32Array(n), new Float32Array(n)], shift = (x, n) => { x.copyWithin(0, n); x.fill(0, x.length - n); };

/** Sheets that drops land on. Each body: f its modes in Hz (a multiple of four), loss (0.05 = riveted, lined, wet: 60 dB down after 2.2 / (loss f) s), up how
 *  the modes gain towards the top, area m2, near how much of the bare push reaches you before the sheet answers, pan, mid = at the engine and not on the roof */
class Shell {
  constructor(sr, rnd, bodies) {
    const F = () => new Float64Array(this.n), M = bodies.flatMap((b, i) => b.f.map((f) => ({ f, b, i }))); this.n = M.length; Object.assign(this, { sr, rnd, B: bodies, at: M.map((m) => m.i), a: F(), b: F(), y: F(), z: F(), l: F(), r: F() });
    this.x = bodies.map(() => new Float32Array(256)); this.d = pair(256); this.s = new Float64Array(4); this.A = pair(128); this.M = pair(128); this.live = 0; this.area = bodies.reduce((s, b) => s + b.area, 0); this.due = new Float64Array(bodies.length * N).map(() => -Math.log(rnd() + 1e-9));
    M.forEach(({ f, b }, m) => { const d = Math.exp(-Math.PI * b.loss * (1 + f / 900) * f / sr), g = (f / 500) ** b.up * (0.6 + 0.8 * rnd()), th = (clamp(b.pan + 0.5 * (rnd() - 0.5), -1, 1) + 1) * TAU / 8; this.a[m] = 2 * d * Math.cos(TAU * f / sr); this.b[m] = -d * d; this.l[m] = g * Math.cos(th); this.r[m] = g * Math.sin(th) * (f > 250 && rnd() < 0.5 ? -1 : 1); });
    // the push of one drop: up as the square root of time, then dying away. A sheet answers to its change, with speed
    this.pulse = SIZES.map((D, k) => { const w = D * 1e-3 / FALL[k] * sr, q = new Float32Array(Math.ceil(w * 1.4) + 2), F = (u) => (u < 0 || u > 1.4 ? 0 : Math.sqrt(u) * Math.exp(-3.5 * u) * 4.36); return q.map((_, j) => F((j + 0.5) / w) - F((j - 1.5) / w)); });
  }
  /** one drop of size k on body b at sample i */
  hit(b, k, i, a) {
    const { rnd, d } = this, B = this.B[b], x = this.x[b], q = this.pulse[k], p = B.pan + 0.3 * (rnd() - 0.5); a *= PUSH[k]; const near = B.near * a / Math.hypot(0.9, p + 0.2, 2.2 * rnd()), l = near * (1 - p), r = near * (1 + p);
    for (let j = 0; j < q.length; j++) { x[i + j] += a * q[j]; d[0][i + j] += l * q[j]; d[1][i + j] += r * q[j]; } this.live = this.sr >> 1;
  }
  /** a fat one from the canopy, somewhere: off a twig just above, or from the crowns, five times as hard */
  drip(i, a) { const { B, rnd } = this; let u = rnd() * this.area, b = 0; while (b < B.length - 1 && (u -= B[b].area) > 0) b++; this.hit(b, 7 + 3 * rnd() | 0, i, a * (0.3 + 1.1 * rnd() ** 2)); }
  /** flux: drops per m2 and s of each size. Adds the answer of the modes times g, and the bare pushes times near below top Hz, to out */
  render(out, n, flux, g, near, top, gm = 1, gr = 1, pm = 0, pr = 0) {
    const { sr, rnd, B, due, x, d, a, b, y, z, l, r, s, at } = this; for (let i = 0, e = 0; i < B.length; i++) for (let k = 0; k < N; k++, e++) for (due[e] -= flux[k] * B[i].area * n / sr; due[e] < 0; due[e] -= Math.log(rnd() + 1e-9)) this.hit(i, k, (rnd() * n) | 0, 0.5 + 0.6 * rnd());
    if (this.live <= 0) return; this.live -= n; for (let h = 0; h < 2; h++) { this.A[h].fill(0); this.M[h].fill(0); }
    for (let m = 0; m < this.n; m += 4) {   // four at a time: the processor can overlap them
      const X = x[at[m]], Y = B[at[m]].mid ? this.M : this.A, L = Y[0], R = Y[1], a0 = a[m], a1 = a[m + 1], a2 = a[m + 2], a3 = a[m + 3], b0 = b[m], b1 = b[m + 1], b2 = b[m + 2], b3 = b[m + 3], l0 = l[m], l1 = l[m + 1], l2 = l[m + 2], l3 = l[m + 3], r0 = r[m], r1 = r[m + 1], r2 = r[m + 2], r3 = r[m + 3];
      let y0 = y[m], y1 = y[m + 1], y2 = y[m + 2], y3 = y[m + 3], z0 = z[m], z1 = z[m + 1], z2 = z[m + 2], z3 = z[m + 3];
      for (let i = 0; i < n; i++) { const v = X[i] + 1e-18, p = v + a0 * y0 + b0 * z0, q = v + a1 * y1 + b1 * z1, t = v + a2 * y2 + b2 * z2, u = v + a3 * y3 + b3 * z3; z0 = y0; y0 = p; z1 = y1; y1 = q; z2 = y2; y2 = t; z3 = y3; y3 = u; L[i] += p * l0 + q * l1 + t * l2 + u * l3; R[i] += p * r0 + q * r1 + t * r2 + u * r3; }
      y[m] = y0; y[m + 1] = y1; y[m + 2] = y2; y[m + 3] = y3; z[m] = z0; z[m + 1] = z1; z[m + 2] = z2; z[m + 3] = z3;
    }
    const ki = 1 - Math.exp(-TAU * 450 / sr), kt = 1 - Math.exp(-TAU * top / sr); for (let h = 0; h < 2; h++) { const O = out[h], A = this.A[h], M = this.M[h], D = d[h], q = h * TAU / 4, er = gr * Math.SQRT2 * Math.cos((pr + 1) * TAU / 8 - q), ga = g * er, gb = g * gm * Math.SQRT2 * Math.cos((pm + 1) * TAU / 8 - q), gd = near * er; let u = s[h], v = s[h + 2]; for (let i = 0; i < n; i++) { u += (D[i] - u) * ki; v += (u - v) * kt; const e = A[i] * ga + M[i] * gb + v * gd; O[i] += e / Math.sqrt(1 + 9 * e * e); } s[h] = u; s[h + 2] = v; shift(D, n); }
    for (let i = 0; i < x.length; i++) shift(x[i], n);
  }
}

export default class Rain {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; const F = () => new Float64Array(GRAINS), I = () => new Int32Array(GRAINS);
    // roof bays between ribs: 1.2 mm aluminium, held at the edges: f = 2.94 ((m / width)^2 + (n / length)^2)
    const bay = (w, l) => [[1, 1], [1, 3], [1, 5], [2, 1], [2, 4], [3, 1], [3, 5], [4, 2]].map(([m, n]) => Math.hypot(2.94 * ((m / w) ** 2 + (n / l) ** 2), 60));
    this.roof = new Shell(sr, rnd, [0.15, 0.185, 0.165, 0.2, 0.175, 0.145].map((w, i) => ({ f: bay(w, 0.8 + 0.4 * rnd()), loss: 0.035, up: 1.4, area: 0.36, near: 1, pan: -0.65 + i * 0.3 })));
    this.truck = new Shell(sr, rnd, [{ f: [98, 142, 188, 251, 334, 452, 615, 830, 1140, 1590, 2230, 3100], loss: 0.05, up: 1.9, area: 1.5, near: 0.5, pan: -0.2, mid: 1 },   // bonnet
      { f: [118, 161, 214, 290, 385, 520, 705, 960, 1320, 1830, 2600, 3400], loss: 0.05, up: 1.9, area: 1.6, near: 0.5, pan: 0.2 }, { f: [131, 204, 325, 540], loss: 0.35, up: 1.2, area: 1.4, near: 0.1, pan: 0 },   // roof, tarpaulin
      { f: [287, 463, 742, 1745], loss: 0.03, up: 0.7, area: 0.12, near: 0.3, pan: 0.4 }, { f: [312, 498, 811, 1880], loss: 0.03, up: 0.7, area: 0.12, near: 0.3, pan: -0.4 }]);   // jerry cans
    this.flux = new Float64Array(N); this.share = new Float64Array(N); this.drum = 0;
    // what drops all over a plane give at one ear, loudness as 1 / distance: many faint ones, a few loud ones. And plain noise for splashes
    const C = this.crowd = new Float32Array(65536 + 128), W = this.wash = new Float32Array(8192 + 4096); let v = 0; for (let i = 0; i < C.length; i++) { C[i] = rnd() < 0.2 ? (rnd() < 0.5 ? -1 : 1) / Math.sqrt(rnd() + 0.025) : 0; v += C[i] * C[i]; } v = Math.sqrt(C.length / v); for (let i = 0; i < C.length; i++) C[i] *= v; for (let i = 0; i < W.length; i++) W[i] = rnd() * 2 - 1;
    // six patches of forest: where, the pitch of their leaves, how dull with distance, loudness
    this.patch = [[-1, 1300, 3500, 0.9], [-0.65, 2400, 8000, 1], [-0.25, 1700, 5500, 0.7], [0.25, 600, 2600, 0.7], [0.7, 2800, 8000, 1], [1, 1500, 3700, 0.9]].map(([x, f, top, g]) => ({ x, f, top, g, a: 0, b: 0, y: 0, v: 0, w: 0 }));
    this.gusts = [0, 1, 2].map((i) => ({ x: -3 + 2 * i, u: 0.8, d: 1, a: 1, w: 0.9 })); this.shed = { k: 0, x: 0 }; this.tips = Array.from({ length: 7 }, () => ({ t: 2 * rnd(), T: 1, x: 0, r: 5, on: 0, D: 5, u: 0.5, n: 0 }));
    this.G = { wait: I(), left: I(), o: I(), il: I(), ir: I(), bus: I(), l: F(), r: F(), k: F(), y: F(), z: F(), c1: F(), d1: F(), s1: F(), p1: F(), q1: F(), c2: F(), d2: F(), p2: F(), q2: F(), a: F(), e: F(), h: F() }; this.next = 0; this.mix = [pair(192), pair(192)];
    this.E = new Float64Array(7).map(() => -Math.log(rnd() + 1e-9)); this.S = { on: 0, open: 0, rain: 0, first: 0, wet: 0, gust: 0, cab: 0, run: 0, v: 0, mg: 1, mp: 0, rg: 1, rp: 0 };
    this.sky = pair(SKY); this.T = { on: 0, i: 0, a: 0, d: 0, amp: 0, late: 0, hill: 0, base: 0, h: 0, b: 0, u: 0, t: 0, s: new Float64Array(3), z: new Float64Array(8), W: [0, 1, 2, 3].map(() => ({ n: 0, p: new Float64Array(3), d: new Float64Array(3), g: 1, T: 1 })) };
  }

  /** how many times something that happens x times on average happens now */
  count(i, x) { const { E, rnd } = this; let c = 0; for (E[i] -= x; E[i] < 0; E[i] -= Math.log(rnd() + 1e-9)) c++; return c; }
  /** how hard the gusts that are passing blow at x (-1 left .. 1 right), 0..1 */
  sheet(x) { let s = 0; for (const f of this.gusts) s += f.a * Math.exp(-(((x - f.x * f.d) / f.w) ** 2)); return 1 - Math.exp(-s); }
  /** a drop size, picked by its share of the noise */
  pick() { let x = this.rnd() * this.drum, k = 0; while (k < N - 1 && (x -= this.share[k]) > 0) k++; return k; }
  /** what it falls on: in light rain the leaves catch nearly all, a downpour drums on wet clay and big leaves too, and stands in puddles */
  ground() { const u = this.rnd(), r = this.S.rain; if (this.S.open) return u < 0.55 ? 2 : u < 0.6 + 0.2 * r * this.S.wet ? 3 : 0; return u < 0.06 + 0.06 * r ? 1 : u < 0.1 + 0.16 * r ? 2 : u < 0.2 + 0.2 * r ? 3 : 0; }

  /** one resonance of a grain: f Hz, dying as exp(-b t). It starts at the phase that leaves no net push (small things cannot sound low notes), give or take ph */
  ring(j, two, f, b, a, ph) {
    ph += Math.atan2(b, TAU * f); const G = this.G, w = TAU * f / this.sr, d = Math.exp(-b / this.sr), c = 2 * d * Math.cos(w), y = a / d * Math.cos(ph - w), z = a / d / d * Math.cos(ph - 2 * w);
    if (two) { G.c2[j] = c; G.d2[j] = d * d; G.p2[j] = y; G.q2[j] = z; } else { G.c1[j] = c; G.d1[j] = d * d; G.p1[j] = y; G.q1[j] = z; G.s1[j] = 0; }
  }
  /** one drop you can tell apart. on: 0 leaf, 1 big leaf, 2 clay, 3 puddle, 4 bubble, 5 glass. D mm, g loudness, near 0..1, wait s, u its pitch within its kind */
  drop(on, D, g, pan, near, wait, bus = 0, u = this.rnd()) {
    const { G, sr, rnd } = this; let j = this.next, q = 0; while (G.left[j] > 0 && q++ < GRAINS) j = (j + 1) % GRAINS; if (G.left[j] > 0) return; this.next = (j + 1) % GRAINS; G.left[j] = 1;
    const big = (3 / D) ** 0.6, th = (clamp(pan, -1, 1) * 0.9 + 1) * TAU / 8, ph = 0.5 * (rnd() - 0.5); let f, b, a = 0, e = 0.001, h = 0.8, top = 8000;
    if (on === 0) { f = 1100 * 3.2 ** u * big; b = Math.PI * f / (1.8 + 2.4 * rnd()); this.ring(j, 0, f, b, 0.9, ph); this.ring(j, 1, f * (2.1 + rnd()), b * 1.4, 0.4 + 0.3 * rnd(), -ph); a = 0.35 + 0.35 * rnd(); e = 0.002 + 0.005 * rnd() ** 2; top = (4000 + 5000 * near) * big; g *= 1.5; }
    else if (on === 1) { f = 250 * 2.8 ** u * big; b = Math.PI * f / (3 + 3 * rnd()); this.ring(j, 0, f, b, 1, ph); this.ring(j, 1, f * (1.9 + 0.8 * rnd()), b * 1.8, 0.6, -ph); a = 0.25; e = 0.0025; top = 2300 + 3500 * near; g *= 0.7; }
    else if (on === 2) { f = 170 + 200 * u; b = Math.PI * f / 1.5; this.ring(j, 0, f, b, 0.3, ph); this.ring(j, 1, 600 + 700 * rnd(), 900, 0.4, -ph); a = 0.9; e = 0.004 + 0.008 * rnd(); h = 0.6; top = 1500 + 3000 * near; }
    else if (on === 3) {   // a tick, and mostly, when the hole in the water closes after some 20 ms, a bubble; sometimes a late one from the splash
      b = 1500; this.ring(j, 0, 900, b, 0.35, 0); this.ring(j, 1, 2600, 2500, 0.35, 0); a = 0.4; e = 0.0015; top = 3000 + 6000 * near;
      if (rnd() < 0.7) this.drop(4, D, g, pan, near, wait + 0.012 + 0.02 * rnd() ** 2, bus, u); if (rnd() < 0.2) this.drop(4, D * 0.8, g * 0.7, pan, near, wait + 0.06 + 0.09 * rnd(), bus);
    } else if (on === 4) {   // the trapped bubble: 3 kHz from a 3.9 mm drop, 5 kHz from 2.5 mm. Minnaert's f = 3.26 / r, and it dies as 0.13 / r + 0.0072 r^-1.5 and its note rises meanwhile
      f = Math.min(9000, 3000 * (3.9 / D) ** 1.15 * (0.75 + 0.6 * u)); const r = 3.26 / f; b = 0.13 / r + 0.0072 / r ** 1.5; this.ring(j, 0, f, b, 1, -1.57); this.ring(j, 1, 2000, 9000, 0, 0); G.s1[j] = 2 * (Math.cos(TAU * f * 1.6 / sr) - Math.cos(TAU * f / sr)) * b / 8 / sr; g *= 0.8;
    } else { f = 1500 * 2.8 ** u * big; b = 1000 + 800 * rnd(); this.ring(j, 0, f, b, 0.8, ph); this.ring(j, 1, f * 2.4, 2200, 0.5, -ph); a = 0.5; top = 5500; }
    G.a[j] = a; G.e[j] = Math.exp(-1 / (e * sr)); G.h[j] = h; G.k[j] = 1 - Math.exp(-TAU * top * 1.3 / sr); G.y[j] = G.z[j] = 0; G.o[j] = 1 + (rnd() * 8190 | 0); G.left[j] = Math.max(6 / b, 4.5 * e) * sr; G.wait[j] = wait * sr; G.bus[j] = bus;
    G.l[j] = g * Math.cos(th); G.r[j] = g * Math.sin(th); G.il[j] = Math.max(0, pan) * 6e-4 * sr; G.ir[j] = Math.max(0, -pan) * 6e-4 * sr;   // the far ear hears it up to 0.6 ms later
  }
  grains(n) {
    const G = this.G, W = this.wash; for (let j = 0; j < GRAINS; j++) if (G.left[j] > 0) {
      let i = G.wait[j]; if (i >= n) { G.wait[j] -= n; continue; } G.wait[j] = 0; const m = Math.min(n, i + G.left[j]), M = this.mix[G.bus[j]], L = M[0], R = M[1], il = G.il[j], ir = G.ir[j], l = G.l[j], r = G.r[j], k = G.k[j], d1 = G.d1[j], s1 = G.s1[j], c2 = G.c2[j], d2 = G.d2[j], e = G.e[j], h = G.h[j]; let y = G.y[j], z = G.z[j], c1 = G.c1[j], p1 = G.p1[j], q1 = G.q1[j], p2 = G.p2[j], q2 = G.q2[j], a = G.a[j], w = G.o[j] & 8191 || 1; G.left[j] -= m - i;
      for (; i < m; i++, w++) { const u = c1 * p1 - d1 * q1, v = c2 * p2 - d2 * q2; q1 = p1; p1 = u; q2 = p2; p2 = v; c1 += s1; y += (u + v + a * (W[w] - h * W[w - 1]) - y) * k; z += (y - z) * k; a *= e; L[i + il] += z * l; R[i + ir] += z * r; }
      G.y[j] = y; G.z[j] = z; G.c1[j] = c1; G.p1[j] = p1; G.q1[j] = q1; G.p2[j] = p2; G.q2[j] = q2; G.a[j] = a; G.o[j] = w;
    }
  }

  /** thunder: a = 1 overhead, 0.2 some 5 km off */
  hit(name, a = 1, o) {
    if (name !== 'thunder') return; const T = this.T, { rnd } = this, x = clamp(o?.pan ?? 0, -1, 1), m = T.W[0]; a = clamp(a, 0.1, 1); T.on = 1; T.t = 0; T.a = a; T.d = 90 * 55 ** ((1 - a) / 0.8); T.amp = 0.48 * 10 ** (-0.3 * (1 - a));
    T.s[1] = 0.04 + 0.04 * rnd(); T.s[2] = 0.1 + 0.08 * rnd(); T.hill = 1.2 + 1.6 * rnd(); T.base = 900 + 900 * rnd(); T.h = T.b = Math.acos(x) + 2.2 * (rnd() - 0.5); T.u = 0; T.late = a > 0.7 ? 0.16 + 0.1 * rnd() : 0.01;
    for (const W of T.W) W.n = 0; m.n = 620; m.g = m.T = 1; m.p[0] = T.d * x; m.p[1] = 0; m.p[2] = T.d * Math.sqrt(1 - x * x); m.d[0] = m.d[2] = 0; m.d[1] = 1;
    if (a > 0.7) for (let i = 0; i < 160; i++) this.shock(T.late * Math.sqrt(rnd()), 0.11 * a * (0.3 + rnd()), 0.0003 + 0.0007 * rnd(), x * 0.7 + 0.5 * (rnd() - 0.5));   // small leaders reaching up all around you tear the air first
  }
  /** an N-shaped shock t s from now, peak A, T s long. Only the jumps of its slope are written down, so any number of them costs nothing to play */
  shock(t, A, T, pan) {
    A *= clamp((10.5 - t) / 6, 0, 1); const th = (clamp(pan, -1, 1) * 0.8 + 1) * TAU / 8, n = Math.max(2, Math.round(T * this.sr)), M = SKY - 1; for (let h = 0; h < 2; h++) {
      const B = this.sky[h], i = 2 + Math.round((t + 3e-4 * (h ? -pan : pan)) * this.sr), k = this.T.i + i, a = A * (h ? Math.sin(th) : Math.cos(th)), s = 2 * a / n; if (i < 1 || i > SKY - n - 8) continue;
      B[k & M] += a; B[k + 1 & M] -= a + s; B[k + n + 1 & M] += s + a; B[k + n + 2 & M] -= a; }
  }
  /** the channel grows step by step, up to the cloud and then along in it, throwing off branches; each step sends its shock on the way to you */
  grow(steps) {
    const T = this.T, { rnd } = this; for (let w = 0; w < 4; w++) { const W = T.W[w], p = W.p, d = W.d; for (let q = 0; q < steps && W.n > 0; q++, W.n--) {
      const L = (5 + Math.min(15, 0.012 * Math.hypot(p[0], p[1], p[2]))) * (0.5 + rnd()), low = p[1] < T.base; if (!w && !low && rnd() < 0.06) { T.b = T.h + 3 * (rnd() - 0.5); T.u = 0.3 * (rnd() - 0.5); }   // small bends at every step, a big one every 200 m or so: those make the claps and the gaps
      for (let c = 0; c < 3; c++) d[c] = 0.8 * d[c] + 0.5 * (2 * rnd() - 1) + (c === 1 ? (w ? -0.12 : low ? 0.2 : T.u) : low ? 0 : 0.25 * (c ? Math.sin(T.b) : Math.cos(T.b)));
      const l = Math.hypot(d[0], d[1], d[2]) + 1e-6; for (let c = 0; c < 3; c++) p[c] += (d[c] /= l) * L; p[1] = Math.abs(p[1]);
      const r = Math.hypot(p[0], p[1], p[2]), t = (r - T.d) / 343 + T.late, end = Math.abs(d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) / r, pan = p[0] / r; if (t < 0) continue; if (t > 10) { W.n = 1; continue; }
      // a step seen side-on arrives all at once, a clap; seen end-on it is drawn out, a rumble. Shocks grow longer on their way. Loudest at its foot, fading to its tips; a far flash swells, a near one starts with a bang
      const len = 0.0026 * W.T * (1 + 0.5 * Math.log(1 + r / 150)) + L * end / 343 * 0.12, A = T.amp * W.g * (T.d / r) ** 0.5 * 0.0035 / len * (0.25 + 1.75 * rnd() ** 3) * (1 + Math.exp(-p[1] / 80) + (w ? 0 : 6 * Math.exp((W.n - 620) / 4))) * Math.min(1, W.n / 90) * Math.min(1, 0.1 + t / (1.8 * (1 - T.a) + 0.01)), wide = 0.2 + 0.3 * Math.min(1, t);
      for (let s = 0; s < 3; s++) { const g = A * STROKE[s], v = t - T.t + T.s[s]; this.shock(v, g, len, pan); for (let e = -1; e < 2; e += 2) this.shock(v - 0.09 * Math.log(rnd() + 1e-6), g * wide, len * 1.3, e); this.shock(v + T.hill + 0.3 * rnd(), g * 0.35, len * 1.8, -0.6 * pan + 0.8 * (rnd() - 0.5)); }   // three strokes, each with echoes from the trees left and right and one off the hills
      if (!w && rnd() < 0.03) for (let b = 1; b < 4; b++) if (T.W[b].n <= 0) { const V = T.W[b]; V.n = 10 + 25 * rnd() | 0; V.g = 1.6; V.T = 0.6; for (let c = 0; c < 3; c++) { V.p[c] = p[c]; V.d[c] = 2 * rnd() - 1; } break; }
    } }
  }
  thunder(o, n) {
    const T = this.T, z = T.z; if (T.t < 1) this.grow(12); T.t += n / this.sr; if (T.t > 12.5) { T.on = 0; z.fill(0); return; }
    const k = 1 - Math.exp(-TAU * clamp(1800 / ((T.d + 343 * T.t) / 1000) ** 0.9, 90, 14000) / this.sr);   // the later it comes the farther it came, and the air keeps the top
    const e = TAU * 4 / this.sr;   // both running sums leak below 4 Hz, which nobody hears: without that a rounding error grows into a hum that never ends
    for (let h = 0; h < 2; h++) { const B = this.sky[h], O = o[h], q = h * 4; let v = z[q], y = z[q + 1], a = z[q + 2], b = z[q + 3]; for (let i = 0, m = T.i; i < n; i++, m++) { v += B[m & SKY - 1] - v * e; B[m & SKY - 1] = 0; y += v - y * e; a += (y - a) * k; b += (a - b) * k; O[i] += b / Math.sqrt(1 + 4 * b * b); } z[q] = v; z[q + 1] = y; z[q + 2] = a; z[q + 3] = b; }
    T.i = T.i + n & SKY - 1;
  }

  /** the inputs, eased. The loops are kept apart, in weather(): the compiler leaves a function slow for as long as it keeps meeting new kinds of p in it */
  render(o, c, n, p) {
    const S = this.S, dt = n / this.sr, first = !S.on, w = first ? 1 : 1 - Math.exp(-dt / 0.15); S.on = 1; S.open = p.open ? 1 : 0; S.drum = p.cab ? cabOf(p).drum : 1; S.rain += (p.rain - S.rain) * w; S.first += ((p.first || 0) - S.first) * w; S.wet += (p.wet - S.wet) * w; S.gust += (p.gust - S.gust) * w; S.v += (Math.abs(p.v) - S.v) * w;
    S.mg += (p.mid.g - S.mg) * w; S.mp += (p.mid.pan - S.mp) * w; S.rg += (p.rack.g - S.rg) * w; S.rp += (p.rack.pan - S.rp) * w; S.cab += (p.cab - S.cab) * (first ? 1 : 4 * w); S.run += (p.rain - S.run) * (first ? 1 : dt / (p.rain > S.run ? 5 : 25));   // the gutters fill in 5 s and run on for 25
    if (this.T.on) this.thunder(o, n); this.weather(o, c, n, dt);
  }
  weather(o, c, n, dt) {
    const { sr, rnd, S, flux } = this, rain = S.rain, wet = rain > 0.002, soaked = S.open ? 0 : step(0.45, 0.9, S.wet), inside = S.cab > 0.01; if (!wet && soaked < 0.01 && S.first < 0.004 && (S.open ? S.run < 0.002 : S.gust < 0.01)) return;
    // how many drops of each size per m2 and second (rain 1 = 100 mm/h, 0.3 = 15), how loud they are together, and how much higher than a downpour's their pitch is
    const lam = 4.1 * (100 * Math.max(rain, 0.01) ** 1.6) ** -0.21; let drum = 0, soft = 0; for (let k = 0; k < N; k++) { flux[k] = 4000 * Math.exp(-lam * SIZES[k]) * FALL[k] * step(0, 0.01, rain); const e = this.share[k] = flux[k] * PUSH[k] ** 2; drum += e; soft += e * FALL[k] / SIZES[k]; } this.drum = drum;
    const loud = Math.sqrt(drum / 490), high = 1.2 + (soft / (drum + 1e-9) / 2.25 - 1.2) * clamp(20 * rain, 0, 1);
    // rain and wind come in sheets: gusts that pass from one side to the other in 3 to 7 s
    for (const f of this.gusts) { f.x += f.u * dt; if (f.x > 2.4) { f.x = -2.4 - 3 * rnd(); f.u = 0.6 + 0.8 * rnd(); f.d = rnd() < 0.7 ? 1 : -1; f.a = 0.5 + 0.9 * rnd(); f.w = 0.5 + 0.7 * rnd(); } }
    const here = this.sheet(0), depth = 1.1 * S.gust, squall = Math.exp(depth * (here - 0.4)), out = this.mix[0], low = 0.12 + 0.25 * rain;
    // ----- the far roar, and the wind in the same leaves -----
    for (const q of this.patch) {
      q.w += (rnd() - 0.5) * 0.35 - q.w * dt * 3; const s = this.sheet(q.x), g = q.g * (0.044 * (0.5 + 0.5 * rain) * loud * Math.exp(depth * (s - 0.4) + 0.12 * q.w) + (S.open ? 0 : 0.024) * S.gust * (0.25 + s) ** 1.5), th = (q.x * 0.9 + 1) * TAU / 8, C = this.crowd, off = rnd() * 65536 | 0, L = out[0], R = out[1], il = Math.max(0, q.x) * 6e-4 * sr | 0, ir = Math.max(0, -q.x) * 6e-4 * sr | 0;
      const t = Math.tan(Math.PI * q.f * high ** 0.7 / sr), a1 = 1 / (1 + t * (t + 1.1)), top = 1 - Math.exp(-TAU * q.top * high ** 1.5 / sr), gl = Math.cos(th), gr = Math.sin(th), dg = (g - q.v) / n; let { a, b, y, v } = q;
      for (let i = 0; i < n; i++) { v += dg; const h = (C[off + i] * v + 1e-18 - (t + 1.1) * a - b) * a1, B = t * h + a, l = t * B + b; a = t * h + B; b = t * B + l; y += (B * 1.1 + l * low - y) * top; L[i + il] += y * gl; R[i + ir] += y * gr; }
      q.a = a; q.b = b; q.y = y; q.v = g;
    }
    // ----- drops near enough to tell apart: loudness as 1 / distance over a plane. Now and then a branch tips its load -----
    const shed = this.shed; shed.k *= Math.exp(-dt / 0.16); if (rnd() < dt * (0.5 + 1.2 * S.gust * here)) { shed.k += 0.6 + 1.6 * rnd(); shed.x = 2 * rnd() - 1; }
    const rate = 60 + 900 * rain, lean = this.sheet(0.6) - this.sheet(-0.6); let x; if (wet) for (let q = this.count(0, rate * (inside ? 0.25 : 1) * squall * (1 + shed.k) * dt); q > 0; q--) { const u = rnd(); this.drop(this.ground(), SIZES[this.pick()] * (0.9 + 0.2 * rnd()), 0.04 * loud * Math.sqrt(960 / rate) / Math.sqrt(u + 0.04), rnd() * (1 + shed.k) > 1 ? shed.x + 0.4 * (rnd() - 0.5) : lean * (x = 2 * rnd() - 1) < 0 && rnd() < Math.abs(lean) ? -x : x, 1 - Math.sqrt(u), rnd() * dt); }
    // ----- the canopy lets go of fat drops, long after the rain, more when a gust shakes it; and some tips drip on and on in one place -----
    const far = 32 - 20 * rain;   // m; in a downpour the roar covers the far ones
    for (let q = this.count(1, soaked * (12 + 25 * rain + 12 * S.gust * here) * (far / 12) ** 2 * (1 + shed.k) * dt); q > 0; q--) { const r = 2 + far * Math.sqrt(rnd()); this.drop(this.ground(), 4.5 + 2 * rnd(), 0.2 / r, 2 * rnd() - 1, Math.exp(-r / 9), rnd() * dt); }
    if (soaked > 0.01) for (const t of this.tips) if ((t.t -= soaked * dt) < 0) { if (t.n-- <= 0) { t.n = 4 + 14 * rnd() | 0; t.T = 0.5 + 1.8 * rnd(); t.x = 2 * rnd() - 1; t.r = 2.5 + 7 * rnd(); t.on = this.ground(); t.D = 4.5 + 2 * rnd(); t.u = rnd(); } this.drop(t.on, t.D, 0.2 / t.r * (0.6 + 0.8 * rnd()), t.x, 1 - t.r / 14, 0, 0, clamp(t.u + 0.12 * (rnd() - 0.5), 0, 1)); t.t = t.T * (0.75 + 0.5 * rnd()); t.T *= 1.03; }
    if (S.first > 0.004) for (let q = this.count(5, 5 * S.first * dt); q > 0; q--) { const r = 1.6 + 11 * Math.sqrt(rnd()); this.drop(this.ground(), 5 + rnd(), 0.30 / r, 2 * rnd() - 1, Math.exp(-r / 9), rnd() * dt); }
    // ----- the truck: from outside its panels, tarpaulin and cans; inside the roof, the glass in front of you and the gutters -----
    const H = inside ? this.roof : this.truck; for (let k = 0; k < N; k++) flux[k] *= squall; for (let q = this.count(2, soaked * (2 + 6 * rain) * dt); q > 0; q--) H.drip(rnd() * n | 0, 0.12 + 1.9 * rain ** 1.5); if (S.first > 0.004) for (let q = this.count(6, 3.2 * S.first * dt); q > 0; q--) H.drip(rnd() * n | 0, 0.55);
    if (!inside) H.render(o, n, flux, 0.00015, 0.7, 5000, S.mg, S.rg, S.mp, S.rp); else {
      H.render(c, n, flux, 0.00066 * S.cab * S.drum, 1.8 * S.cab * S.drum, 4500);   // the lining keeps the top. S.cab fades in some 40 ms, as the game's cab wall does
      if (wet) for (let q = this.count(3, (30 + 50 * S.gust * here + 12 * S.v) * (0.3 + rain) * dt); q > 0; q--) { const k = this.pick(); this.drop(5, SIZES[k], 0.15 * Math.sqrt(PUSH[k]) * (0.4 + 0.8 * rnd()), 0.25 + 0.7 * (rnd() - 0.5), 1, rnd() * dt, 1); }   // the screen stands upright: wind and speed throw the drops at it
      for (let q = this.count(4, S.run * (15 + 60 * S.run) * Math.exp(this.patch[0].w) * dt); q > 0; q--) this.drop(rnd() < 0.65 ? 2 : 3, 3 + 4 * rnd(), 0.05 + 0.18 * rnd() ** 3, rnd() < 0.6 ? -0.8 : 0.9, 0.2, rnd() * dt, 1);   // and what runs off the gutters splashes down beside the doors in broken strings
    }
    this.grains(n); for (let b = 0; b < 2; b++) for (let h = 0; h < 2; h++) { const X = this.mix[b][h], O = (b ? c : o)[h]; for (let i = 0; i < n; i++) { const v = X[i]; O[i] += v / Math.sqrt(1 + 5 * v * v); } shift(X, n); }   // bends over near 0.4: no single drop may shout down the thunder
  }
}
