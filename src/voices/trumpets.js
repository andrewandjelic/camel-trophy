/* The horn of the train to the clouds. The owner's pin 24, 28 December 2026: "train horn doesn't sound realistic". It was three soft notes of five overtones each, a chord as on an organ, once, and from the place where the train had been when it began.
 * MEASURED in two films of the engines that pull that train (General Motors GT22CU of the Belgrano line, at Salta and on the way up from Campo Santo; only measured, nothing of them is in here): no chord at all. Each engine has a trumpet that speaks at 336 to 342 Hz, a flat F above middle C, and where two of them blow together they lie a third of a halftone apart (1.019 to 1). So it beats six times a second, its first overtone twelve times, and so on: that is the roughness by which one knows such a horn a mile off.
 * It has twenty overtones and more, up to seven thousand hertz: the first five of them are about equally loud, the note itself is eight decibels below them, and from two thousand hertz on it falls by some twelve decibels an octave (OVER: the mean of five blasts). It is there within sixty thousandths of a second, one per cent sharp, and settles within a hundred and fifty. Coming towards the camera a trumpet stood at 353 Hz, going away at 327. And before a crossing they blow long, long, short, long.
 * So here are two trumpets, the second a moment late. The air has to fill them first (pipe): with little of it the plate in the trumpet only rattles, then the note comes, dark, and gets its edge with the pressure. Air hisses past it, most of it when the valve opens and when it shuts.
 * All that is written on a tape as it leaves the trumpets, and the ear reads the tape as late as the sound needs to get there: so the note is higher while the train comes and falls as it goes by, and nobody has to work out by how much. The red walls beside the line read it as well, each of them later, darker and from another side (WALLS, by ear memory of such valleys, ASSUMED).
 * hit(loudness, n, { g, pan }): n 0 the signal before a crossing, 1 a greeting from the viaduct. render(L, R, n, at): at { g, pan, far } where the engine is for the ear, or nothing. Before it has been seen it blows where hit() says; and when it is there no more (a menu is open, it is out of hearing) the valve shuts. */
const TAU = 2 * Math.PI, PERIOD = 1024, SOUND = 338, TAPE = 1 << 18, clip = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), step = (a, b, x) => { const t = clip((x - a) / (b - a)); return t * t * (3 - 2 * t); };      // SOUND: how fast it is at 11 degrees, m/s. TAPE: samples, five seconds and a half
/** [Hz, how loud, how late, s]. */
export const TRUMPETS = [[336.2, 1, 0], [342.4, 0.88, 0.034]];
/** How loud the note and its overtones are, dB. */
export const OVER = [-12, -4, -4.5, -5.5, -6.5, -8, -11, -13, -15, -17, -20.5, -20.5, -21, -24, -24.5, -27.5, -25, -28.5, -30, -31, -33];
/** [from second, for so long]: long, long, short, long; and long, short. */
export const SIGNALS = [[[0, 1.9], [2.45, 1.9], [4.85, 0.55], [5.85, 3.7]], [[0, 1.7], [2.2, 0.55]]];
/** [s later, how loud, how much of its brightness is left, from which side]. */
const WALLS = [[0.17, 0.20, 0.34, 0.55], [0.46, 0.13, 0.22, 0.75], [0.93, 0.11, 0.15, -0.35], [1.62, 0.075, 0.11, 0.6], [2.75, 0.045, 0.08, -0.7]], LEVEL = 0.285;
/** One period of a trumpet: bright, with all its pressure, or dark. All overtones start together, as the plate strikes. */
const wave = (dark) => { const y = new Float32Array(PERIOD + 1); let m = 0; OVER.forEach((d, i) => { const k = i + 1, a = 10 ** (d / 20) * (dark ? k ** -1.15 : 1); for (let j = 0; j < PERIOD; j++) y[j] += a * Math.sin(TAU * k * j / PERIOD + 0.05 * k * k); }); for (let j = 0; j < PERIOD; j++) m += y[j] ** 2; m = Math.sqrt(m / PERIOD) * (dark ? 1.5 : 1); for (let j = 0; j < PERIOD; j++) y[j] /= m; y[PERIOD] = y[0]; return y; };
const MANY = TRUMPETS.length, WALL = WALLS.length, NOTE = Float64Array.from(TRUMPETS, (q) => q[0]), LOUD = Float64Array.from(TRUMPETS, (q) => q[1]), LATE = Float64Array.from(TRUMPETS, (q) => q[2]);
export default class Trumpets {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; this.q = null; this.rest = 1e9; this.f1 = this.f2 = 60; this.l = this.r = 0; this.at = { g: 0.1, pan: 0, far: 60 }; this.gone = 0; this.seen = false; this.w = 0; this.wob = 0; const A = () => new Float64Array(MANY);
    this.pipe = A(); this.ph = A().map(() => rnd()); this.u = A(); this.on = A(); this.go = A(); this.chop = A(); this.z = new Float64Array(3); this.e = new Float64Array(WALL); this.lag = Int32Array.from(WALLS, (w) => w[0] * sr); this.lag2 = Int32Array.from(WALLS, (w, s) => (w[0] + 0.013 + 0.007 * s) * sr); this.gl = Float64Array.from(WALLS, (w) => w[1] * (1 - 0.7 * Math.max(0, w[3]))); this.gr = Float64Array.from(WALLS, (w) => w[1] * (1 + 0.7 * Math.min(0, w[3]))); this.low = Float64Array.from(WALLS, (w) => w[2]);
  }
  hit(a = 1, n = 0, o = {}) { if (this.q) return; const g = o.g || 0.1; this.at = { g, pan: o.pan || 0, far: 6.5 / g }; this.seen = false; this.gone = 0; if (!this.tape) { this.tape = new Float32Array(TAPE); this.bright = wave(0); this.dark = wave(1); } if (this.rest > 6) { this.f1 = this.f2 = Math.min(420, this.at.far); this.tape.fill(0); } this.q = { a, t: 0, L: SIGNALS[clip(n | 0, 0, SIGNALS.length - 1)] }; this.rest = 0; }
  /** What changes slowly, once in sixteen samples: which valve is open, the note, how much the plate rattles. */
  hands(dt) {
    const { q, u, pipe, on, go, chop } = this; if (q) { const [s, d] = q.L[q.L.length - 1]; if ((q.t += dt) > s + d + 0.6) this.q = null; } else this.rest += dt; this.wob += (this.rnd() - 0.5 - this.wob) * 0.05;
    for (let j = 0; j < MANY; j++) { on[j] = 0; if (this.q) for (const [s, d] of q.L) if (q.t >= s + LATE[j] && q.t < s + LATE[j] + d) on[j] = 1; const p = pipe[j]; if (p < 0.004) { u[j] = 0; if (!on[j]) { pipe[j] = 0; continue; } } u[j] += dt; const t = u[j]; go[j] = NOTE[j] * (1 + 0.013 * Math.exp(-t / 0.055) - 0.0014 * Math.min(4, t) - (on[j] ? 0 : 0.030 * (1 - p)) + 0.0016 * this.wob) / this.sr; chop[j] = LOUD[j] * step(0.20, 0.72, p) * (1 - 0.75 * (1 - step(0.42, 0.98, p)) * (0.5 + 0.5 * Math.sin(TAU * (31 + 5 * j) * t))) * (1 + 0.10 * this.wob); }
  }
  render(L, R, n, at) {
    if (this.rest > 6) return; const { sr, rnd, tape: T, z, e, pipe, ph, on, go, chop, bright: B, dark: K, lag, lag2, gl, gr, low } = this, dt = 1 / sr, M = TAPE - 1; if (at) { if (!this.seen && this.at.g < 0.02) this.f1 = this.f2 = Math.min(420, at.far); this.at = at; this.seen = true; this.gone = 0; } else { at = this.at; if (this.seen && (this.gone += n * dt) > 0.3) this.q = null; }
    const near = Math.min(1.6, at.g) ** 0.40, l0 = this.l, r0 = this.r, lo = LEVEL * near * Math.min(1, 1 - 0.8 * at.pan), hi = LEVEL * near * Math.min(1, 1 + 0.8 * at.pan), k = 1 - Math.exp(-n * dt / 0.05), l1 = this.l += (lo - l0) * k, r1 = this.r += (hi - r0) * k, air = clip(1.05 - this.f2 / 380, 0.22, 1), echo = LEVEL * (0.35 + 0.65 * Math.min(1, near)), kf = 1 - Math.exp(-dt / 0.09), up = dt / 0.030, down = dt / 0.052, far = Math.min(420, at.far), late = sr / SOUND, a = this.q ? this.q.a : 1; let [z0, z1, z2] = z, { w, f1, f2 } = this;
    for (let i = 0; i < n; i++) {
      if ((i & 15) === 0) this.hands(16 * dt); let v = 0, flow = 0; z0 += (rnd() * 2 - 1 - z0) * 0.62; z1 += (z0 - z1) * 0.16;
      for (let j = 0; j < MANY; j++) {
        const p = pipe[j] += (on[j] - pipe[j]) * (on[j] ? up : down); if (p < 0.004) continue; let x = ph[j] + go[j]; if (x >= 1) x -= 1; ph[j] = x; const h = x * PERIOD, b = h | 0, c = h - b, y1 = B[b] + (B[b + 1] - B[b]) * c, y0 = K[b] + (K[b + 1] - K[b]) * c; let s = (p - 0.42) / 0.56; s = s < 0 ? 0 : s > 1 ? 1 : s; v += chop[j] * (y0 + (y1 - y0) * s * s * (3 - 2 * s)); flow += LOUD[j] * p * (0.030 + 0.027 * y1 + 0.30 * (1 - p));      // the breath goes past the plate in puffs, as the note does
      }
      w = (w + 1) & M; T[w] = (0.62 * v + (z0 - z1) * flow * 1.6) * a; f1 += (far - f1) * kf; f2 += (f1 - f2) * kf;
      const d = f2 * late, D = d | 0, c = d - D, q = w - D, x = T[q & M] * (1 - c) + T[(q - 1) & M] * c; z2 += (x - z2) * air; const m = (i + 1) / n; let l = z2 * (l0 + (l1 - l0) * m), r = z2 * (r0 + (r1 - r0) * m);
      for (let s = 0; s < WALL; s++) { const y = e[s] += (T[(q - lag[s]) & M] * 0.6 + T[(q - lag2[s]) & M] * 0.5 - e[s]) * low[s]; l += y * gl[s] * echo; r += y * gr[s] * echo; } L[i] += l; R[i] += r;
    }
    this.w = w; this.f1 = f1; this.f2 = f2; z[0] = Math.abs(z0) > 1e-15 ? z0 : 0; z[1] = Math.abs(z1) > 1e-15 ? z1 : 0; z[2] = Math.abs(z2) > 1e-15 ? z2 : 0; for (let s = 0; s < WALL; s++) if (!(Math.abs(e[s]) > 1e-15)) e[s] = 0;
  }
}
