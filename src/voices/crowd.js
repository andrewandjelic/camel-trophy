/* What people do round the trucks that wait: they let a tail door or a bonnet fall shut, clap, whistle through two fingers, and talk. Their laughs, cheers and shouts without a word in them are in folk.js, engines, doors and horns in column.js.
 * hit('tailgate' | 'bonnet', loudness, { g, pan, far }): a heavy door with a wheel on it (its slam itself is the recorded one, column.js), a lid of thin sheet. hit('clap', loudness, { g, pan, far, n, secs }): n people clap for so long, each in a time of his own. hit('whistle', loudness, { g, pan, far, k }), k 0: come here!, 1: well done, 2: two short ones.
 * p.crowd: Float32Array, GROUP numbers for each group of men who stand about: g (0: nobody), pan, far m, how many of them talk 0..1. They are the men of folk.js, talking behind each other's backs: three stretches of some seven seconds, worked out once in the first moments and then only read, each group from a place of its own.
 * All of it ASSUMED, by what sheet, hands and lips of that size have to sound like, and only measured. */
import { Bodies, Body, panel } from './metal.js'; import { Tape } from './column.js'; import Folk from './folk.js';
const TAU = 2 * Math.PI, clip = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), HANDS = 9, GRAINS = 20;
export const GROUP = 4;
/** Two fingers in the mouth: [how long, s, from Hz, to Hz, how loud], one stretch after the other; Hz 0: a breath. */
const PIPES = [[[0.13, 1450, 2850, 0.8], [0.30, 2850, 2700, 1]], [[0.16, 1650, 2750, 0.9], [0.07, 0, 0, 0], [0.12, 1900, 2850, 1], [0.34, 2850, 1500, 0.8]], [[0.10, 2100, 2750, 1], [0.08, 0, 0, 0], [0.13, 2100, 2800, 1]]];
export default class Crowd extends Bodies {
  constructor(sr, rnd) {
    super(sr, rnd); let own = 1986; const mine = () => (own = (own * 16807) % 2147483647) / 2147483647, B = (...a) => new Body(sr, mine, ...a);
    this.b = { tail: B('mid', panel(66, 2300, 11), 0.055, 0.8, 1, 0, 0.4), lid: B('mid', panel(54, 1150, 12), 0.045, 1.2, 1, 0, 0.35), hook: B('mid', panel(880, 5200, 6), 0.030, 0.12, 1, 0, 0) }; this.list = Object.values(this.b); this.at = { mid: { g: 1, pan: 0 } };
    this.palm = Array.from({ length: 6 }, (_, k) => { const n = Math.round(0.034 * sr), y = new Float32Array(n + 1), f = 780 + 190 * k + 120 * mine(), r = Math.exp(-Math.PI * f / 2.2 / sr), a = 2 * r * Math.cos(TAU * f / sr), b = r * r; let u = 0, v = 0, d = 0, m = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = (mine() * 2 - 1) * Math.exp(-t * 420) * Math.min(1, t * 6000), z = x * 0.35 + a * u - b * v; v = u; u = z; d += (z + 0.8 * x - d) * 0.55; y[i] = d * Math.min(1, (n - i) / 200); m = Math.max(m, Math.abs(y[i])); } for (let i = 0; i < n; i++) y[i] /= m; return y; });      // six pairs of hands, some hollow and some flat
    this.H = Array.from({ length: HANDS }, () => ({ left: 0, t: 0, every: 0.25, a: 0, l: 0, r: 0, low: 1, y: null, f: 1 })); this.G = Array.from({ length: GRAINS }, () => ({ y: null, p: 0, k: 1, l: 0, r: 0, low: 1, z: 0 })); this.pipe = { on: null, i: 0, t: 0, ph: 0, l: 0, r: 0, low: 1, z: 0, w: 0, a: 0, f: 0, k: 1 };
    const men = [[104, 131, 117], [122, 98, 143], [110, 152, 126]].map((F) => { const V = new Folk(sr, rnd), at = { g: 1, pan: 0 }; V.talk.forEach((v, i) => { v.f = F[i]; v.size = 0.94 + 0.05 * i; }); return new Tape(sr, 7.4, (o, n) => V.murmur(at, o[0], o[1], n)); }); this.talk = men; this.tapes = [...men]; this.q = [0, 1, 2, 3].map((i) => ({ u: rnd() * 3e5, own: 0.95 + 0.035 * i, l: 0, r: 0, z: 0, tape: men[i % 3] }));
  }
  hit(name, a = 1, o = {}) {
    if (name === 'clap') { const p = o.pan || 0, g = 0.21 * a * (o.g ?? 1), n = Math.min(HANDS, o.n || 5), secs = o.secs || 2.4; for (let k = 0; k < n; k++) { const q = this.H[k], e = clip(p + 0.35 * (this.rnd() - 0.5), -1, 1); q.left = secs * (0.6 + 0.5 * this.rnd()); q.t = 0.35 * this.rnd(); q.every = 0.19 + 0.10 * this.rnd(); q.a = 0.5 + 0.5 * this.rnd(); q.l = g * Math.min(1, 1 - e); q.r = g * Math.min(1, 1 + e); q.low = clip(0.8 - 0.5 * (o.far || 0) / 80, 0.15, 1); q.y = this.palm[Math.floor(this.rnd() * 6)]; q.f = 0.9 + 0.2 * this.rnd(); } return; }
    if (name === 'whistle') { const p = o.pan || 0, g = 0.058 * a * Math.min(1.5, o.g ?? 1) ** 0.8, q = this.pipe; q.on = PIPES[(o.k | 0) % PIPES.length]; q.i = 0; q.t = 0; q.l = g * Math.min(1, 1 - p); q.r = g * Math.min(1, 1 + p); q.low = clip(1 - 0.5 * (o.far || 0) / 110, 0.3, 1); q.k = 0.93 + 0.16 * this.rnd(); return; }
    if (name !== 'tailgate' && name !== 'bonnet') return; const { b, rnd: r } = this, at = this.at.mid = { g: o.g ?? 1, pan: o.pan ?? 0 }, P = (body, J, ms, t = 0, crush = 0) => { body.at = at; this.push(body, 0.72 * J * a, ms, t, crush); };
    if (name === 'tailgate') { P(b.tail, 5.5, 5); P(b.tail, 1.8, 1.6, 0.004); P(b.hook, 0.7, 0.4, 0.002); for (let k = 0; k < 4; k++) P(k & 1 ? b.hook : b.tail, 0.8 * 0.6 ** k * (0.5 + r()), 0.6 + r(), 0.03 + 0.045 * k + 0.02 * r()); }      // the wheel on it, its bolts and the jerry can beside it jump once more
    else { P(b.lid, 5.0, 8); P(b.lid, 2.2, 2.5, 0.003); P(b.hook, 0.9, 0.35, 0.010); P(b.lid, 1.3, 6, 0.085 + 0.02 * r()); }
  }
  render(o, c, n, p) {
    const L = o[0], R = o[1], { rnd } = this, dt = n / this.sr; if (this.tapes.length) { this.tapes[0].spin(5); if (this.tapes[0].done) this.tapes.shift(); }
    this.chat(p.crowd, L, R, n, dt); let busy = this.np > 0; for (const B of this.list) busy = busy || B.live; if (busy) { this.noise(n); this.pour(n); this.ring(o, c, n, 0, this.at, 0); }
    for (const q of this.H) if (q.left > 0) { q.left -= dt; if ((q.t -= dt) < 0) { q.t = q.every * (0.9 + 0.2 * rnd()); const g = this.G.find((x) => !x.y); if (g) { const a = q.a * (0.7 + 0.5 * rnd()) * Math.min(1, q.left / 0.8 + 0.3); g.y = q.y; g.p = 0; g.k = q.f * (0.97 + 0.06 * rnd()); g.l = q.l * a; g.r = q.r * a; g.low = q.low; g.z = 0; g.wait = rnd() * n | 0; } } }
    for (const g of this.G) if (g.y) { const { y, k, low } = g, N = y.length - 1; for (let i = g.wait; i < n; i++) { const h = g.p | 0; if (h >= N) { g.y = null; break; } g.z += (y[h] + (y[h + 1] - y[h]) * (g.p - h) - g.z) * low; L[i] += g.z * g.l; R[i] += g.z * g.r; g.p += k; } g.wait = 0; }
    if (this.pipe.on) this.blow(L, R, n);
  }
  /** Breath over two fingers: nearly a pure note, with some air beside it and never quite steady. */
  blow(L, R, n) {
    const q = this.pipe, { rnd } = this, d = 1 / this.sr; for (let i = 0; i < n; i++) { let S = q.on[q.i]; if (q.t >= S[0]) { q.t = 0; q.i++; if (q.i >= q.on.length) { q.on = null; return; } S = q.on[q.i]; } const u = q.t / S[0], f = S[1] ? (S[1] + (S[2] - S[1]) * u * u * (3 - 2 * u)) * q.k : 0, last = q.i === q.on.length - 1 || !q.on[q.i + 1][1], want = S[3] * Math.min(1, q.t / 0.012 + (q.i && q.on[q.i - 1][1] ? 1 : 0)) * (last ? clip((S[0] - q.t) / 0.03) : 1); q.a += (want - q.a) * 0.01; if (f) q.f = f; q.w += (rnd() * 2 - 1 - q.w) * 0.30; q.ph += q.f * (1 + 0.012 * q.w) * d; q.ph -= q.ph | 0; q.z += (q.a * (Math.sin(TAU * q.ph) + 0.10 * Math.sin(2 * TAU * q.ph) + 0.16 * q.w) - q.z) * q.low; L[i] += q.z * q.l; R[i] += q.z * q.r; q.t += d; }
  }
  /** The groups of men, wherever they stand. */
  chat(T, L, R, n, dt) {
    const k = 1 - Math.exp(-dt / 0.3); for (let j = 0; j < this.q.length; j++) { const q = this.q[j], s = T && j * GROUP < T.length ? j * GROUP : -1, g = s < 0 ? 0 : 0.34 * T[s] * (0.4 + 0.6 * T[s + 3]), pan = s < 0 ? 0 : T[s + 1], far = s < 0 ? 40 : T[s + 2]; if (!(g > 0.002) && q.l + q.r < 1e-4 || !q.tape.done) continue; const l0 = q.l, r0 = q.r; q.l += (g * Math.min(1, 1 - pan) - q.l) * k; q.r += (g * Math.min(1, 1 + pan) - q.r) * k; const dl = (q.l - l0) / n, dr = (q.r - r0) / n, low = clip(0.62 - 0.5 * far / 60, 0.12, 0.62), { y, n: N } = q.tape; let l = l0, r = r0, z = q.z, t = q.u % N; for (let i = 0; i < n; i++) { t += q.own; if (t >= N) t -= N; const e = t | 0; z += (y[e] + (y[e + 1] - y[e]) * (t - e) - z) * low; l += dl; r += dr; L[i] += z * l; R[i] += z * r; } q.u = t; q.z = Math.abs(z) < 1e-15 ? 0 : z; }
  }
}
