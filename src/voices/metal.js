/* The truck's bodywork, load, suspension, winch and tools.
 *
 * Everything here is things touching: a push of some length (short = hard) goes into a body, and the body answers with its own modes.
 * Pushes come from the game (hit), from loose things hopping on their mounts, from rubber, wood and wire that stick and slip, from clay
 * and stones under the belly and from the winch. What keeps it a loaded truck and not a row of bells is damping: bare steel loses 0.1 %
 * of its energy per radian of swing, bolted, muddy, strapped-down panels 3 to 10 %. In the pump-bench recording a real Land Rover door,
 * slammed, is 20 dB down after some 80 ms below 350 Hz and 50 ms above 700 Hz: past a point high notes die no faster, and so it is here. */
import { cabOf } from './cab.js';
const TAU = Math.PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), K = (dt, t) => 1 - Math.exp(-dt / t), HISS = [560, 1300, 2900], X = new Float32Array(128);
/** A panel has hundreds of modes; n of them, unevenly spaced from the lowest, f0, up to f1, stand for the rest. */
export const panel = (f0, f1, n) => Array.from({ length: n }, (_, k) => f0 * (f1 / f0) ** ((k + 0.45 * Math.sin(k * 2.4 + f0)) / (n - 0.6)));
/** A bar with free ends (the rails of a sand ladder) has these. */
const bar = (f1, n) => [1, 2.757, 5.404, 8.933, 13.34, 18.64, 24.81, 31.87].slice(0, n).map((r) => f1 * r);

export class Body {
  /** at: where on the truck. size: metres across; notes whose wave is longer than about 3 x that hardly leave it. out / cab: loudness outside / straight through
   *  the bodywork. hiss: share of the answer whose modes lie too close together to tell apart: noise that dies away as fast as they would. */
  constructor(sr, rnd, at, modes, loss, size, out, cab = 0, hiss = 0) {
    modes = modes.filter((f) => f < sr * 0.4); const n = modes.length, A = (k = n) => new Float64Array(k);
    this.sr = sr; this.n = n; this.size = size; this.home = this.at = at; this.loss = loss; this.out = out; this.cab = cab; this.side = 0; this.live = this.hot = false; this.l = this.r = -1;
    this.a1 = A(); this.a2 = A(); this.b = A(); this.w = A(); this.y1 = A(n + 3); this.y2 = A(n + 3); this.e = A(3); this.G = A(4); this.F = new Float32Array(128); this.E = new Float32Array(384);
    modes.forEach((f, k) => { this.tune(k, f); this.b[k] = this.w[k] = (rnd() < 0.5 ? -1 : 1) * (0.3 + 0.4 * rnd()) / (1 + (110 / size / f) ** 2); });   // either sign: from a distance the modes do not all start as one click
    this.h = A(hiss ? 12 : 0); if (hiss) HISS.forEach((f, k) => { const r = Math.exp(-Math.PI * f / 2 / sr); this.h.set([2 * r * Math.cos(TAU * f / sr), -r * r, 0.16 * hiss * 0.7 ** k, Math.exp(-(Math.PI * loss * f / (1 + f / 600) + 12) / sr)], 4 * k); });
  }
  /** Loses pi loss f a second, levelling off above 2.5 kHz (above 0.6 kHz in the hiss), and 12 more to the air and the mounts. */
  tune(k, f) { const r = Math.exp(-(Math.PI * this.loss * f / (1 + f / 2500) + 12) / this.sr); this.a1[k] = 2 * r * Math.cos(TAU * f / this.sr); this.a2[k] = -r * r; }
  /** Rings for n samples with the pushes in F and adds itself, as loud as G says, to the open air (l, r) and the cab (x, y). What is heard is the change (z - v), so a steady push is silent. */
  run(o, c, n, noise) {
    const { F, E, G, h, y1, y2 } = this, l = G[0], r = G[1], x = G[2], y = G[3]; let s = 0; for (let i = 0; i < n; i++) X[i] = 0;
    for (let k = 0; k < this.n; k++) { const a = this.a1[k], q = this.a2[k], b = this.b[k]; let u = y1[k], v = y2[k]; for (let i = 0; i < n; i++) { const z = b * F[i] + a * u + q * v; X[i] += z - v; v = u; u = z; } y1[k] = u; y2[k] = v; s += Math.abs(u) + Math.abs(v); }
    for (let k = 0; 4 * k < h.length; k++) { const a = h[4 * k], q = h[4 * k + 1], b = h[4 * k + 2], d = h[4 * k + 3], j = this.n + k; let u = y1[j], v = y2[j], e = this.e[k]; for (let i = 0; i < n; i++) { e = e * d + E[k * 128 + i]; const z = b * e * noise[i] + a * u + q * v; X[i] += z - v; v = u; u = z; } y1[j] = u; y2[j] = v; this.e[k] = e; s += Math.abs(u) + Math.abs(v) + e; }
    if (this.hot) { F.fill(0); E.fill(0); this.hot = false; } if (this.l < 0) { this.l = l; this.r = r; }
    if (this.out) { const L = o[0], R = o[1], dl = (l - this.l) / n, dr = (r - this.r) / n; let a = this.l, b = this.r; for (let i = 0; i < n; i++) { L[i] += X[i] * (a += dl); R[i] += X[i] * (b += dr); } this.l = l; this.r = r; }
    if (x + y > 0) { const L = c[0], R = c[1]; for (let i = 0; i < n; i++) { L[i] += X[i] * x; R[i] += X[i] * y; } }
    if (s < 1e-5) { y1.fill(0); y2.fill(0); this.e.fill(0); this.live = false; this.at = this.home; this.l = -1; }
  }
}

/** Bodies, and the pushes on their way to them. */
export class Bodies {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.seed = (rnd() * 4294967296) | 0; this.dl = 0; this.trim = 1; this.P = Array.from({ length: 256 }, () => ({ b: null, t: 0, n: 1, J: 0, c: 0, s: false, z: 0 })); this.np = 0; this.N = new Float32Array(128); this.D = new Float32Array(128); }
  /** Something touches: body, strength, how long (ms), when (s from now), crush: not one clean knock but a rough one, 1 = crumpling metal, 0.3 = bark, 0.05 = clay. same: where it touched before. */
  push(b, J, ms, at = 0, crush = 0, same = false) { if (this.np > 255) return; const q = this.P[this.np++]; q.b = b; q.t = Math.round(at * this.sr); q.n = Math.max(3, Math.round(ms * this.sr / 1000)); q.J = J; q.c = crush; q.s = same; q.z = 0; }
  /** Pours the pushes that fall into these n samples into their bodies. */
  pour(n) {
    const { sr, rnd, N, P } = this;
    for (let j = 0; j < this.np; j++) {
      const q = P[j], B = q.b, F = B.F, m = q.n, t = q.t, A = q.J / m, z = q.J / Math.sqrt(m) * 1.4;
      if (t < n) {
        B.live = B.hot = true; for (let i = Math.max(0, t), e = Math.min(n, t + m); i < e; i++) { const x = (i - t) / m; F[i] += q.c ? z * (q.z += (N[i] - q.z) * q.c) * (0.5 - 0.5 * Math.cos(TAU * Math.sqrt(x))) : A * (1 - Math.cos(TAU * x)); }
        if (t >= 0 && m < 240 && !q.s) for (let h = 0; h < B.n; h++) B.b[h] = B.w[h] * (0.5 + rnd());                // two knocks never land in the same spot; a creak does
        if (t >= 0 && B.h.length && !q.c) for (let h = 0; h < 3; h++) B.E[h * 128 + t] += Math.abs(q.J) / (1 + (HISS[h] * m / sr) ** 3);
      }
      q.t -= n; if (q.t + m <= 0) { const l = P[--this.np]; P[this.np] = q; P[j] = l; j--; }
    }
  }
  noise(n) { const { N, D } = this; let s = this.seed, d = this.dl; for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; N[i] = s * 4.6566e-10; D[i] = d += (N[i] - d) * 0.3; } this.seed = s; this.dl = d; }
  /** thin: how much of the thin sheet metal is heard. Armour plate does not drum. */
  ring(o, c, n, cab, at, wide, thin = 1) {
    for (const B of this.list) if (B.live) { const home = typeof B.at === 'string', q = home ? at[B.at] : B.at, a = (clamp(q.pan + (home ? B.side * wide : 0), -1, 1) + 1) * Math.PI / 4, g = 0.1 * B.out * q.g * (B.thin ? thin : 1) * (cab ? 0.3 / Math.max(0.3, B.size) : 1), h = cab ? 0.1 * B.cab * this.trim : 0; B.G[0] = g * Math.cos(a); B.G[1] = g * Math.sin(a); B.G[2] = h * Math.cos(a); B.G[3] = h * Math.sin(a); B.run(o, c, n, this.D); }
  }
}

export default class Metal extends Bodies {
  constructor(sr, rnd) {
    super(sr, rnd); let own = 1993; const mine = () => (own = (own * 16807) % 2147483647) / 2147483647;   // what makes this truck this truck comes from its own dice, the same every day; rnd is for what happens
    const B = (...a) => new Body(sr, mine, ...a), b = this.b = {
      chassis: B('mid', panel(43, 620, 11), 0.1, 1.6, 1, 0.2), skid: B('mid', panel(150, 2300, 11), 0.05, 0.6, 1, 0.3), tub: B('mid', panel(63, 1500, 13), 0.055, 1, 1, 0.25, 0.6),
      roof: B('rack', panel(85, 1200, 10), 0.07, 0.8, 1, 0.6, 0.4), latch: B('mid', panel(760, 5600, 7), 0.03, 0.15, 1, 0.9), glass: B('mid', panel(1450, 6500, 6), 0.045, 0.4, 0.2, 1),
      can: B('rack', panel(205, 3900, 11), 0.045, 0.4, 1, 0, 0.8), can2: B('rack', panel(148, 3300, 11), 0.055, 0.4, 1, 0, 0.8), shovel: B('rack', panel(265, 5400, 11), 0.026, 0.27, 1), ladder: B('rack', [...bar(151, 7), ...bar(167, 6), 3170, 4600], 0.032, 0.35, 1, 0.25),
      box: B('rack', panel(95, 900, 8), 0.09, 0.5, 1), gate: B('tail', panel(72, 2600, 11), 0.06, 0.6, 1, 0.3, 0.4), bonnet: B('nose', panel(58, 900, 10), 0.07, 1, 1, 0.3, 0.3), hook: B('nose', panel(1130, 6800, 7), 0.025, 0.12, 1, 0.15),
      bushF: B('nose', panel(128, 2200, 9), 0.06, 0.5, 1, 0.5), bushR: B('tail', panel(108, 1900, 9), 0.06, 0.5, 1, 0.5), log: B('mid', [88, 121, 146, 200, 251, 299, 362, 417, 556, 690, 860, 1090, 1500], 0.065, 0.8, 1, 0.2, 0.3), pole: B('rack', [142, 236, 352, 492, 655, 840, 1050, 1290, 1800], 0.05, 0.2, 1, 0.25, 0.4), pole2: B('rack', [118, 204, 311, 402, 571, 698, 926, 1105, 1480], 0.05, 0.2, 1, 0.25, 0.4),
      winch: B('nose', panel(138, 4300, 12), 0.17, 0.35, 1, 0.3), rope: B('nose', panel(420, 5600, 8), 0.05, 0.25, 1, 0.1, 0.5), span: B('nose', [289, 915, 1950, 3390, 5230], 0.015, 0.25, 1, 0.1), dash: B('mid', panel(145, 1700, 9), 0.08, 0.6, 0, 1, 0.3), boom: B('mid', [38, 66, 84, 115, 143, 171], 0.2, 2, 0, 0.5),
    };
    b.can.side = b.bushF.side = b.glass.side = 0.8; b.can2.side = b.bushR.side = b.latch.side = -0.8; b.shovel.side = 1; b.ladder.side = -1; b.gate.side = 0.4;   // left (1) or right of the middle
    this.list = Object.values(b); for (const k of ['tub', 'roof', 'gate', 'bonnet', 'glass']) b[k].thin = true;
    // loose things: body, m/s2 that lifts them off their strap, mm of slack, bounce, push, contact ms, drumming on the roof, shaken by rack (1) or body (0)
    const L = (body, P, gap, e, J, ms, drum = 0, rack = 0) => ({ body, P, gap: gap / 1000, e, J, ms, drum, rack, h: 0, u: 0 });
    this.loose = [L(b.can, 2.2, 10, 0.3, 5, 1, 0.2, 1), L(b.can2, 1.6, 14, 0.35, 5, 0.8, 0.2, 1), L(b.shovel, 1.3, 6, 0.45, 3, 0.28, 0.06, 1), L(b.ladder, 1, 4, 0.5, 3, 0.33, 0.07, 1), L(b.ladder, 1.6, 3, 0.4, 3, 0.28, 0.07, 1), L(b.box, 2.8, 20, 0.15, 11, 4, 0.6, 1),
      L(b.gate, 1.9, 3, 0.3, 6, 1.1), L(b.bonnet, 2.5, 5, 0.25, 8, 3), L(b.hook, 0.7, 3, 0.5, 6, 0.3), L(b.chassis, 2.8, 2, 0.1, 10, 12)];
    this.inside = [L(b.latch, 0.8, 1, 0.5, 10, 0.45), L(b.glass, 0.6, 0.6, 0.4, 9, 0.25), L(b.dash, 1.2, 2, 0.4, 7, 0.9), L(b.latch, 2, 8, 0.4, 6, 0.6), L(b.boom, 2, 4, 0.1, 12, 14)];   // door on its latch, sliding window, dash and vents, a tool in the door pocket, the box itself
    // stick and slip: body, mm of give, mm per slip, irregularity, m/s above which it just slides, push, contact ms. The four spring bushes: two groans, a squeak, a grunt
    const S = (body, hold, d, j, top, J, ms) => ({ body, hold: hold / 1000, d: d / 1000, j, top, J, ms, x: 0, rest: 0 });
    this.bush = [S(b.bushF, 22, 0.9, 0.25, 0.06, 0.2, 0.9), S(b.bushF, 26, 0.7, 0.2, 0.06, 0.18, 0.8), S(b.bushR, 24, 0.17, 0.08, 0.09, 0.05, 0.5), S(b.bushR, 18, 1.2, 0.35, 0.06, 0.25, 1.1)]; this.twist = S(b.roof, 14, 0.6, 0.3, 0.05, 0.12, 0.8);
    this.deck = [S(b.log, 5, 1.7, 0.5, 0.1, 0.5, 2), S(b.log, 4, 1.3, 0.5, 0.1, 0.45, 1.6)]; this.wrap = S(b.rope, 1, 1, 0.9, 1e9, 0.06, 0.3); this.lash = S(b.pole, 2, 1.1, 0.4, 1e9, 0.3, 1); this.stone = S(b.skid, 1, 8, 0.35, 1e9, 0.12, 0.6);
    const four = () => new Float64Array(4), spot = () => ({ g: 1, pan: 0 }); this.c1 = four(); this.c2 = four(); this.C = four(); this.W = four(); this.n1 = four(); this.n2 = four(); this.top = four(); this.at = { mid: spot(), nose: spot(), tail: spot(), rack: spot() };
    // one by one: Object.assign would turn this into a slow object that litters at every step. How the truck moves; the slow dice; what is under it; belly; ropes; winch
    this.fresh = true; this.step = 16 / sr; this.now = this.a = this.roll = this.cab = this.jl = this.slow = this.rx = this.rv = this.v = this.rough = this.tw = this.calm = this.rib = this.crest = 0;
    this.rn = this.rn2 = this.sway = 0; this.soft = 0.1; this.poles = this.sc = this.drag = 0; this.chip = 0.1; this.long = 1; this.lashT = 0; this.tie = 'rack';
    this.pull = this.pl = this.R = this.ph = this.wph = this.on = 0; this.bite = 1; this.off = 9;
    // one turn of the winch motor: 25 commutator bars of uneven height under four brushes, and a 12-tooth pinion with uneven teeth
    const M = 4096, T = this.brush = new Float32Array(M + 1), G = this.gear = new Float32Array(M + 1), bump = (A, at, w, h) => { for (let i = -w; i <= w; i++) A[((Math.round(at) + i) % M + M) % M] += h * (0.5 + 0.5 * Math.cos(Math.PI * i / w)); };
    for (let k = 0; k < 25; k++) { const h = 0.88 + 0.24 * mine(); for (let q = 0; q < 4; q++) bump(T, (k + q * 6.25 + 0.15 * mine()) * M / 25, 55, h * (0.5 + 0.35 * q)); } for (let k = 0; k < 12; k++) bump(G, (k + 0.05 * mine()) * M / 12, 150, 0.8 + 0.4 * mine());
    for (const A of [T, G]) { const m = A.reduce((s, x) => s + x, 0) / M; for (let i = 0; i < M; i++) A[i] -= m; A[M] = A[0]; }
  }
  /** Everything loose is thrown up at about v m/s. */
  kick(v) { for (const L of this.loose) L.u += v * (0.3 + 0.7 * this.rnd()); if (this.cab) for (const L of this.inside) L.u += 0.4 * v * (0.3 + 0.7 * this.rnd()); }
  hit(name, a, o) {
    const b = this.b, r = this.rnd, at = o && o.g !== undefined ? { g: o.g, pan: o.pan || 0 } : this.at.mid, soft = Math.max(a, 0.05) ** -0.2;   // a harder blow is also a shorter one (Hertz)
    const P = (body, J, ms, t = 0, crush = 0) => { if (body.out) body.at = at; this.push(body, J * a, crush ? ms : ms * soft, t, crush); };
    if (name === 'belly') { const clay = clamp(this.soft / 0.08, 0, 1); P(b.chassis, 5, 8 + 10 * clay); P(b.skid, 1.6, 1.5 + 3 * clay, 0.002); P(b.skid, 1.8, 80, 0.003, 0.08); P(b.tub, 0.85, 5, 0.004); P(b.boom, 1.5, 12); P(b.dash, 0.8, 3, 0.004); this.kick(0.15 * a); }
    if (name === 'body') { P(b.tub, 2, 1.6); P(b.tub, 1.4, 5, 0.001); P(b.chassis, 0.7, 8); for (let k = 0; k < 3 + 10 * a; k++) P(b.tub, r() ** 3, 0.5 + r(), 0.005 + 0.09 * r()); P(b.boom, 0.8, 9); P(b.dash, 1, 2, 0.003); this.kick(0.08 * a); }
    if (name === 'tree') { P(b.log, 4, 3); P(b.log, 2, 25, 0.001, 0.3); P(b.tub, 1.6, 4, 0.003); P(b.chassis, 2, 10, 0.002); P(b.skid, 0.7, 1.2, 0.004); P(b.boom, 1.2, 10); P(b.dash, 1, 2, 0.004); this.kick(0.1 * a); }
    // a tree that gives, or, below 0.3, a branch under a wheel, which has to come through her engine: fibres and roots snap one after the other, quicker and quicker, and last the trunk. Then its crown strikes the ground: a thud, boughs, and leaves for as long as they take to settle. A tree fern is only leaves
    if (name === 'crack') { let t = 0; const n = Math.round(4 + 14 * a); const trunk = a > 0.3; a = Math.max(a, Math.min(0.4, 6.7 * a)); for (let k = 0; k < n; k++) { const g = 0.35 + 1.3 * r() ** 2; P(k % 3 ? b.log : b.pole, 1.5 * g, 0.5 + 0.9 * r(), t); P(b.log, 0.9 * g, 9 + 12 * r(), t, 0.45); t += (0.012 + 0.10 * r()) * (1.25 - k / n); } if (trunk) { P(b.log, 5, 5, t); P(b.box, 2.6, 8, t + 0.004); P(b.log, 2, 60, t + 0.01, 0.35); } }
    if (name === 'timber') { P(b.log, 13, 8); P(b.box, 15, 8, 0.006); P(b.chassis, 5, 15, 0.004); P(b.log, 5, 9, 0.24 + 0.05 * r()); P(b.box, 4, 9, 0.27 + 0.05 * r()); for (let k = 0; k < 11; k++) P(k & 1 ? b.pole : b.pole2, 3 * r() ** 1.5, 0.9 + 1.6 * r(), 0.02 + 0.55 * r() ** 1.4); for (let k = 0; k < 7; k++) P(b.rope, 3.4 * 0.74 ** k, 150 + 60 * r(), 0.12 * k, 0.6); }
    if (name === 'fern') { P(b.pole2, 2.4, 4); for (let k = 0; k < 4; k++) P(b.rope, 2.2 * 0.7 ** k, 110 + 50 * r(), 0.10 * k, 0.6); }
    if (name === 'rustle') { for (let k = 0; k < 3; k++) P(b.rope, 4.2 * 0.72 ** k * (0.6 + 0.8 * r()), 45 + 55 * r(), 0.055 * k, 0.65); if (r() < 0.25 + 0.5 * a) P(b.pole, 1.4 * r(), 0.4 + 0.5 * r(), 0.12 * r()); }      // leaves and thin twigs along her side: one short brush after another, now and then one that snaps
    if (name === 'stop') { P(b.chassis, 7.6, 20); P(b.chassis, 2.6, 6, 0.006); P(b.tub, 2, 9, 0.006); P(b.chassis, 3.2, 16, 0.07 + 0.03 * r()); P(b.boom, 1.8, 18); P(b.dash, 1, 3, 0.01); this.kick(0.25 * a); }
    if (name === 'clank') { let t = 0; for (let k = 0; k < 3; k++) { P(b.hook, 0.7 * 0.55 ** k, 0.25 + 0.1 * k, t); P(b.skid, 0.4 * 0.5 ** k, 0.8, t); t += 0.028 + 0.06 * r(); } }
    if (name === 'wing') { P(b.bonnet, 2.2, 9); P(b.tub, 0.8, 5, 0.001); P(b.bonnet, 0.5, 30, 0.01, 0.12); }      // a boot on thin sheet
    if (name === 'can') { let t = 0; for (let k = 0; k < 3; k++) { P(k & 1 ? b.can2 : b.can, 3.2 * 0.5 ** k, 0.9, t); P(b.box, 0.8 * 0.5 ** k, 3, t); t += 0.03 + 0.07 * r(); } }      // what falls off the truck: sheet metal, a box, a wheel, a tool, glass
    if (name === 'crate') { P(b.box, 4.5, 3); P(b.box, 1.6, 1.6, 0.03 + 0.04 * r()); P(b.pole, 0.5, 1, 0.004); }
    if (name === 'tyre') { a = a ** 1.4; P(b.log, 6, 5); P(b.box, 6, 7, 0.002); if (a > 0.5) { P(b.log, 2, 5, 0.17); P(b.box, 1.7, 7, 0.172); } }      // thirty kilos: it lands, and once more. Rolling off a slope with the rest of the load it strikes ten times a second, and only the first blows are hard
    if (name === 'shovel') { let t = 0; for (let k = 0; k < 3; k++) { P(b.shovel, 2 * 0.5 ** k, 0.35, t); P(b.pole2, 1 * 0.5 ** k, 1, t + 0.01); t += 0.05 + 0.08 * r(); } }
    if (name === 'glass') for (let k = 0; k < 16; k++) P(k & 3 ? b.glass : b.hook, 1.1 * r() ** 1.5, 0.12 + 0.25 * r(), 0.32 * r() ** 2);
    if (name === 'ladder') {   // slides over the bars of the rack, then drops and rocks
      let t = 0; for (let k = 0; k < 4; k++) { P(b.ladder, 0.3, 50, t, 0.3); P(b.ladder, 0.35, 0.8, t + 0.03); t += 0.05 + 0.03 * r(); }
      for (let k = 0; k < 5; k++) { P(b.ladder, 0.75 ** (k + 1) * (0.5 + r()), 0.5 + 0.2 * k, t); P(b.roof, 0.4 * 0.6 ** k, 4, t); t += 0.04 + 0.09 * r(); }
    }
    if (name === 'lash') { let t = 0; for (let k = 0; k < 4; k++) { const q = k & 1 ? b.pole2 : b.pole; P(q, 4 * (0.6 + 0.5 * r()), 1.5 + 1.5 * r(), t); P(q, 1.6 * r(), 1.5, t + 0.02 + 0.05 * r()); P(b.chassis, 0.35, 14, t + 0.002); P(q, 0.5, 30, t, 0.15); t += 0.13 + 0.22 * r(); } this.lashT = 1.4 + t; this.tie = at; }
  }
  /** One step of loose things on mounts with upward acceleration a (truck) or roll (rack): they leave, fly, land or hit their strap, bounce. */
  hop(list) {
    const dt = this.step;
    for (const L of list) {
      const q = L.rack ? this.roll : this.a; if (L.h <= 0 && L.u <= 0 && -1.2 * q < L.P) { L.u = L.h = 0; continue; }
      L.u -= (L.P + q * (0.8 + 0.4 * this.rnd())) * dt; L.h += L.u * dt; let v = 0; if (L.h <= 0) { v = -L.u; L.h = 0; } else if (L.h > L.gap) { v = L.u * 0.6; L.h = L.gap; } else continue;
      L.u *= -L.e; if (Math.abs(L.u) < 0.004) L.u = 0; if (v > 0.006) { const J = 1.5 * L.J * v / (1 + 5 * v); this.push(L.body, J, L.ms * clamp(0.75 * v ** -0.2, 0.8, 2), this.now); if (L.drum) this.push(this.b.roof, L.drum * J, 4, this.now); }   // hard blows are cushioned: straps give, thin skins dent
    }
  }
  /** Rubber, wood or wire dragged at v m/s. It gives like a spring for `hold` metres, then lets go a little at a time; after standing still it holds harder and jumps further.
   *  Quick slips are even, which gives a creak its pitch. Slow ones are each an event of their own, no two alike; a longer slip is a softer one for its size, hence ** 0.7. */
  slip(S, v, J) {
    const dt = this.step; S.x += v * dt; S.rest += dt; const over = Math.abs(S.x) - S.hold; if (over < 0) return;
    const q = Math.abs(v) / S.top, slow = Math.min(1, S.rest / 0.1), d = S.d * Math.exp((S.j + 0.7 * slow) * (this.rnd() + this.rnd() - 1)) * (1 + 1.5 * Math.min(1, S.rest / 0.4)), late = Math.min(dt, over / (Math.abs(v) + 1e-6));
    S.x = Math.sign(S.x) * (S.hold + Math.min(over - d, 0)); S.rest = 0; if (q < 2.5) this.push(S.body, S.J * J * Math.min(5, d / S.d) ** 0.7 / (1 + q ** 4), S.ms, this.now + dt - late, 0, slow < 0.3);
  }
  /** Everything that hops, creaks and scrapes, in steps of 16 samples. */
  shake(n, jolt, winch) {
    const { sr, rnd, b, v, pull } = this, step = this.step, hard = clamp((this.sc - 0.25) / 0.3, 0, 1) * v, load = winch > 0 ? Math.sqrt(pull) : 0, taut = Math.abs(pull - this.pl) / 0.1;
    for (let i = 0; i < n; i += 16) {
      const at = this.now = i / sr, z = rnd() * 2 - 1; this.jl += (jolt - this.jl) * (step / 0.006); this.slow += (this.jl - this.slow) * (step / 0.07); this.rn += (z - this.rn) * 0.08; this.rn2 += (this.rn - this.rn2) * 0.08; this.sway += (z - this.sway) * 0.002;
      // only the jumps of the jolt shake things, plus the grain of the road, too fine for the physics; the loaded rack sways at 12 Hz and passes on its own version
      if (this.rib) this.crest = (this.crest + v / 0.75 * step) % 1; this.a = this.jl - this.slow + this.rough * this.rn2 + (this.rib ? this.rib * Math.sin(TAU * this.crest) : 0); this.rv += (-6200 * this.rx - 22 * this.rv - this.a) * step; this.rx += this.rv * step; this.roll = -6200 * this.rx - 22 * this.rv; this.hop(this.loose); if (this.cab) this.hop(this.inside);
      for (let q = 0; q < 4; q++) this.slip(this.bush[q], this.C[q], this.W[q]); this.slip(this.twist, this.tw, 1);
      for (let q = 0; q < 2; q++) if (this.n1[q] > 0.02) {                       // the bridge: logs and poles bend and rub in fits as the load moves on; fibres crack only at a load they have not carried yet
        const m = this.n1[q], S = this.deck[q], wood = !this.poles || this.soft < 0.03; S.body = !wood ? b.ladder : this.poles && rnd() < 0.4 ? b.pole : b.log;   // laid in deep mud it is a sand ladder
        this.slip(S, (m - this.n2[q]) + m * (0.0006 + 0.02 * v * clamp((q ? -55 : 55) * this.sway, 0, 1.6) ** 2), (0.3 + 0.7 * m) * (wood ? 1 : 0.35));
        if (m > this.top[q]) { if (rnd() < (m - this.top[q]) * 14) { const x = Math.min(9, rnd() ** -0.9); this.push(wood ? b.log : b.ladder, 0.05 * x, 0.4 + 0.6 * rnd(), at + 0.004 * rnd()); if (wood) this.push(b.log, 0.04 * x, 4 + 8 * rnd(), at, 0.5); } this.top[q] = m; } else this.top[q] -= 0.25 * v * step;
      } else this.top[q] = 0;
      if (this.lashT > 0) { const x = this.lashT -= step; b.pole.at = this.tie; if (x < 1.1) this.slip(this.lash, 0.05 * Math.sin(Math.PI * clamp(x / 1.1, 0, 1)) ** 2 * (1 + this.rn * 4), 1); }   // the rope is pulled tight
      if (this.R > 2 || taut > 0.02) {                                           // wire rope on the drum: wraps rub and tick in fits; now and then one drops into place and the tight span to the fairlead, 0.2 m, sings briefly
        this.slip(this.wrap, 0.1 * taut + (0.002 + 0.03 * load) * clamp(40 * this.sway, 0, 1.5) ** 2, (0.15 + Math.sqrt(pull)) * rnd() ** 2 * 3);
        if (rnd() < 0.35 * load * step) { for (let j = 0; j < 5; j++) { const q = (j + 1) * Math.PI / 0.2; b.span.tune(j, Math.sqrt(1.2e5 * pull * q * q + 27 * q ** 4) / TAU); } this.push(b.span, 0.7 * load, 0.25, at); this.push(b.rope, 0.3 * load, 0.4, at); this.push(b.winch, 0.35 * load, 1, at + 0.001); }
      }
      if (this.sc > 0.05 && (this.chip -= v * step) < 0) {                       // the belly ploughs: clay shears off chip by chip, a dull tearing heard through the plate
        const l = this.chip = 0.03 + 0.25 * rnd() ** 2, J = Math.sqrt(this.sc * Math.min(v, 3) * l) * (0.3 + rnd()); this.push(b.chassis, 1.5 * J, clamp(400 * l / v, 12, 120), at, 0.05); this.push(b.skid, 0.75 * J, clamp(500 * l / v, 12, 160), at, 0.02 + 0.12 * rnd() ** 2);
      }
      if (hard > 0.05) {                                                         // hard ground: stones knock, and now and then one is dragged along, juddering
        if (rnd() < 7 * hard * step) this.push(rnd() < 0.7 ? b.skid : b.chassis, 0.09 * Math.min(5, rnd() ** -0.6), 0.4 + 1.6 * rnd(), at);
        if (this.drag > 0) { this.drag -= step / this.long; this.slip(this.stone, v, Math.min(1.5, v) * Math.sin(Math.PI * Math.max(0, this.drag)) ** 1.5 * (0.3 + 1.4 * rnd() ** 2)); } else if (rnd() < 0.8 * hard * step) { this.drag = 1; this.long = 0.08 + 0.35 * rnd() ** 2; this.stone.d = 0.004 + 0.016 * rnd(); }
      }
    }
  }
  /** The winch turning: brushes on their bars, pinion teeth, and the worm biting one tooth of its wheel after another, no two alike. Light it whines, near stall it growls. */
  motor(n, winch) {
    const load = this.on && winch > 0 ? Math.sqrt(this.pull) : 0, u = (winch < 0 ? 0.5 : 1) * (this.R / 113) ** 2, I = 1.1 * u + 0.8 * load, W = 0.6 * u + 1.1 * load, H = 0.5 * u + 1.7 * load, wob = 0.2 + 0.3 * load, d = this.R / this.sr * (1 + 0.8 * this.sway + 0.1 * this.rn2), { N, D, brush: T, gear: G } = this, B = this.b.winch, F = B.F; B.hot = B.live = true;
    for (let i = 0; i < n; i++) {
      const turn = this.bite * Math.sin(this.wph), e = d * (1 + 0.02 * load * turn); this.ph += e * 4096; if (this.ph >= 4096) this.ph -= 4096; this.wph += e / 6 * TAU; if (this.wph > TAU) { this.wph -= TAU; this.bite = 0.3 + 0.7 * this.rnd(); }
      const j = this.ph | 0, x = this.ph - j; F[i] += 0.026 * (1 + wob * turn) * (I * (T[j] + (T[j + 1] - T[j]) * x) * (1 + 1.2 * N[i]) + W * (G[j] + (G[j + 1] - G[j]) * x) + H * (1 + turn) * D[i]);
    }
  }
  render(o, c, n, p) {
    const { b, at, c1, c2, C, n1, n2 } = this, { w, winch, cab } = p, dt = n / this.sr, first = this.fresh; this.fresh = false; this.cab = cab;
    // ---- how the truck moves ----
    let mud = 0, soft = 0, poles = 0; if (first) this.jl = this.slow = p.jolt; this.v += (Math.abs(p.v) - this.v) * K(dt, 0.05); this.sc += (clamp(p.scrape, 0, 1) - this.sc) * K(dt, 0.04);
    for (const q in at) { const a = at[q], z = p[q], f = first ? 1 : K(dt, 0.02); a.g += (z.g - a.g) * f; a.pan += (z.pan - a.pan) * f; }
    for (let i = 0; i < 4; i++) { const q = w[i]; if (first) c1[i] = c2[i] = q.comp; c1[i] += (q.comp - c1[i]) * K(dt, 0.018); c2[i] += (c1[i] - c2[i]) * K(dt, 0.03); C[i] = (c1[i] - c2[i]) / 0.03; this.W[i] = Math.min(1.5, q.N / 6000); soft += q.soft / 4; if (q.sink > 0.03) mud += 0.15; if (q.snow > 0.4 || q.ice > 0.4) mud += 0.2; if (q.kind === 2) poles = 1; }      // snow and ice have no grain of their own: there the load stops rattling
    for (let i = 0; i < 2; i++) { const l = w[2 * i], r = w[2 * i + 1], q = ((l.kind ? l.N : 0) + (r.kind ? r.N : 0)) / 1e4; if (first) n1[i] = n2[i] = this.top[i] = q; n1[i] += (q - n1[i]) * K(dt, 0.03); n2[i] += (n1[i] - n2[i]) * K(dt, 0.04); }   // 10 kN on the bridge, front and rear axle
    this.tw = (C[0] - C[1] - C[2] + C[3]) / 2; this.rough = 1.17 * this.v * (1 - mud); this.soft = soft; this.poles = poles; const wide = (w[0].pan - w[1].pan) / 2; if (cab) { let rib = 0; for (const q of w) rib += q.air ? 0 : (q.rib || 0) / 4; this.rib = 1.7 * Math.min(1.2, rib / 0.02) * Math.min(1, this.v / 9); this.trim = cabOf(p).rattle; } else this.rib = 0;      // washboard, which the physics do not know of (mud.js counts its crests): in the cab all that is loose rattles along
    // ---- winch: a solenoid slams shut, the motor runs up; let go, it stops at once, held by its worm. Unloaded 113 turns a second, 22 at full load, and it loses the first ones easily, as series-wound motors do ----
    const go = winch !== 0; this.off = go ? 0 : this.off + dt; this.pull = clamp(p.pull, 0, 1.3); this.pl += (this.pull - this.pl) * K(dt, 0.1);
    if (go && !this.on) { this.on = 1; this.push(b.winch, 1, 0.6); this.push(b.hook, 0.08, 0.4, 0.004); this.push(b.winch, 0.8, 3, 0.03); } if (this.on && this.off > 0.09) { this.on = 0; this.push(b.winch, 0.7, 0.7); this.push(b.winch, 0.5, 2.5, 0.05); }
    this.R += ((this.on ? (winch < 0 ? 130 : 113 - 91 * Math.sqrt(Math.min(1.2, this.pull))) : 0) - this.R) * K(dt, this.on ? 0.13 : 0.07); if (this.R < 0.5 && !this.on) this.R = 0;
    const stir = go || this.R > 0 || this.np > 0 || this.lashT > 0 || this.v > 0.01 || Math.abs(p.jolt - this.slow) > 0.1 || Math.abs(C[0]) + Math.abs(C[1]) + Math.abs(C[2]) + Math.abs(C[3]) > 1e-4;
    this.calm = stir ? 0 : this.calm + dt; if (this.calm < 1) this.shake(n, p.jolt, winch);   // a truck at rest has nothing to shake loose
    let busy = this.np > 0 || this.R > 0; for (const B of this.list) busy = busy || B.live; if (!busy) return;
    this.noise(n); if (this.R > 0) this.motor(n, winch); this.pour(n);
    // ---- bodies ring. In the cab g is 2.5 for all of the truck, but only a small thing gets louder like that close by: beside something bigger than your distance it no longer matters how near ----
    this.ring(o, c, n, cab, at, wide, p.track ? 0.3 : 1);
  }
}
