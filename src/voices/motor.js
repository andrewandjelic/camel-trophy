/* The engines nobody has recorded for this game, put together from what makes their sound: which cylinder fires when, and into which pipe.
 * v8: the Wildcat's Rover V8. Its crank has a throw every quarter turn, so each bank breathes out unevenly, 270, 180, 90 and 180 degrees apart: that is the burble. Two short pipes of unlike length, one small silencer.
 * six: the Scimitar's Jaguar engine. Six even pulses into one long pipe with a big silencer.
 * Every firing sends a pulse into its pipe: the burst when the valve opens, then what the piston pushes out. The pipe throws part of it back, turned over, and rings. The intake breathes in the same rhythm from the other end. */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const KIND = {
  // fire: the bank of each cylinder in firing order. late: how much longer the second bank's way out is, s. pipe: there and back in each bank's pipe, tail: in the rest, s. back: how much returns. duct: the intake's, s. dull: the silencer lets through up to this, Hz. idle, top: rpm. db: loudness at 6.5 m at idle and at full power, suck: the same of the intake.
  // bare, gulp: how loud exhaust and intake come out of the sums below, at the speeds and loads of AT: they are divided by it, so that db and suck hold
  v8: { fire: [0, 1, 1, 0, 1, 0, 0, 1], share: [1, 0.55], late: 0.0026, pipe: [0.0034, 0.0049], tail: 0.0081, back: [0.60, 0.46], duct: 0.0062, burst: 0.00052, push: 1.1, dull: [280, 2300], idle: 800, top: 6000, db: [-31, -14.5], suck: [-47, -19], bare: [[0.013, 0.013, 0.054, 0.14], [0.017, 0.017, 0.073, 0.19], [0.026, 0.026, 0.096, 0.23], [0.096, 0.038, 0.14, 0.38], [0.12, 0.062, 0.23, 0.48], [0.14, 0.067, 0.26, 0.62]], gulp: [[0.0011, 0.0011, 0.0092, 0.067], [0.0022, 0.0022, 0.017, 0.093], [0.0012, 0.0012, 0.0099, 0.069], [0.0022, 0.0022, 0.017, 0.094], [0.0015, 0.0015, 0.012, 0.075], [0.0037, 0.0037, 0.028, 0.14]], lump: 0.24, pops: 1, tick: 0.8, start: 1 },
  six: { fire: [0, 0, 0, 0, 0, 0], share: [1, 0], late: 0, pipe: [0.0052, 0.005], tail: 0.0122, back: [0.52, 0.50], duct: 0.0078, burst: 0.00075, push: 1.2, dull: [240, 1300], idle: 700, top: 4750, db: [-31, -17], suck: [-46, -25], bare: [[0.018, 0.018, 0.06, 0.16], [0.023, 0.023, 0.081, 0.22], [0.025, 0.025, 0.083, 0.26], [0.075, 0.057, 0.23, 0.43], [0.044, 0.015, 0.076, 0.48], [0.077, 0.024, 0.14, 0.42]], gulp: [[0.00094, 0.00094, 0.0079, 0.054], [0.002, 0.002, 0.015, 0.079], [0.0017, 0.0017, 0.013, 0.072], [0.0012, 0.0012, 0.01, 0.06], [0.0036, 0.0036, 0.027, 0.13], [0.0017, 0.0017, 0.013, 0.072]], lump: 0.08, pops: 0.25, tick: 1, start: 0.8 },
};
const LEN = 2048, MASK = LEN - 1, AT = [[0, 0.1, 0.25, 0.45, 0.7, 1], [-0.4, 0, 0.35, 1]];
const find = (A, x) => { let i = 0; while (i < A.length - 2 && x > A[i + 1]) i++; return [i, clamp((x - A[i]) / (A[i + 1] - A[i]), 0, 1)]; };
const read = (T, x, y) => { if (T.length < 2) return 1; const [i, u] = find(AT[0], x), [j, v] = find(AT[1], y), a = T[i][j] * (1 - v) + T[i][j + 1] * v, b = T[i + 1][j] * (1 - v) + T[i + 1][j + 1] * v; return a * (1 - u) + b * u; };

export default class Motor {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.kind = ''; this.on = 0; this.gm = [0, 0]; this.gt = [0, 0]; this.crank = 0; this.line = [0, 1, 2, 3].map(() => new Float32Array(LEN)); this.set('v8'); }
  set(kind) {
    this.kind = kind; const q = this.q = KIND[kind]; this.even = q.fire.map(() => 1 + (this.rnd() - 0.5) * 0.16); for (const l of this.line) l.fill(0);
    this.th = 0; this.k = 0; this.rpm = q.idle; this.wander = 0; this.lv = this.lg = 0; this.i = 0; this.load = 0; this.air = 0; this.a0 = this.a1 = this.b0 = this.b1 = this.d0 = this.d1 = this.e0 = this.e1 = this.r0 = this.r1 = this.rt = this.ra = this.s0 = this.s1 = this.h = this.x0 = this.x1 = this.v0 = this.v1 = this.hv = this.u0 = this.u1 = this.next0 = this.next1 = this.nx = this.n1 = this.pop = this.popn = this.t1 = this.t2 = this.t3 = this.t4 = this.sw = this.heave = this.sp = this.cab = 0;
  }
  render(o, c, n, p) {
    if (p.motor && p.motor !== this.kind) this.set(p.motor); const run = p.motor && p.on, turn = p.motor ? p.crank : 0; if (!run && !turn && this.on < 1e-4 && this.crank < 1e-3) return;
    const { sr, rnd, q, line, even } = this, [P0, P1, PT, PA] = line, N = q.fire.length, K = (t) => 1 - Math.exp(-1 / (t * sr)), F = (f) => 1 - Math.exp(-2 * Math.PI * f / sr), PIk = 2 * Math.PI / sr;
    const kR = K(0.014), kOn = K(run ? 0.06 : 0.22), kL = K(0.025), kB = 1 - Math.exp(-n / sr / 0.05), want = run ? Math.max(q.idle * 0.6, p.rpm) : 240, hot = clamp(p.load, 0, 1), open = clamp(p.throttle ?? hot, 0, 1), fast = clamp((this.rpm - q.idle) / (q.top - q.idle), 0, 1.1);
    // the burst lasts as long as it lasts; what the piston pushes out takes its share of the turn
    const kb = K(q.burst * (1 - 0.35 * hot)), kd = clamp(1 - Math.exp(-1 / (0.055 * 120 / Math.max(300, this.rpm) * sr)), 1e-5, 1), gas = 1 - 0.14 * hot - 0.05 * fast, D0 = q.pipe[0] * gas * sr, D1 = q.pipe[1] * gas * sr, DT = q.tail * gas * sr, DA = q.duct * sr, DL = q.late * gas * sr, push = q.push * (1 - 0.45 * hot), kw = F(1500), kt = F(900), ka = F(700);
    const fc = q.dull[0] + (q.dull[1] - q.dull[0]) * (0.25 * fast + 0.75 * hot) , ks = F(fc), kh = F(34), kc = F(1300), drive = 0.9 + 2.2 * hot * (0.4 + 0.6 * fast);
    // loudness: idle and full power are given, the rest lies between
    const db = q.db[0] + (q.db[1] - q.db[0]) * (0.52 * fast ** 0.8 + 0.48 * hot ** 0.6 * (0.55 + 0.45 * fast)), bare = q.bare.length > 1, level = bare ? 10 ** (db / 20) / read(q.bare, fast, p.load) : 1, gulp = bare ? 10 ** ((q.suck[0] + (q.suck[1] - q.suck[0]) * (0.35 * fast ** 0.8 + 0.65 * open ** 0.7 * (0.4 + 0.6 * fast))) / 20) / read(q.gulp, fast, open) : 1, tl = bare ? 10 ** (-46 / 20) : 0, body = 0.16 + 0.84 * hot, over = step(0.03, 0.2, -p.load) * step(0.25, 0.5, fast) * q.pops;
    const pan = (s, g, m) => { const a = (clamp(s.pan, -1, 1) + 1) * 0.7854; g[0] += (s.g * Math.cos(a) * 1.414 * m - g[0]) * kB; g[1] += (s.g * Math.sin(a) * 1.414 * m - g[1]) * kB; }; pan(p.mid, this.gm, 1); pan(p.tail, this.gt, 1 - 0.8 * step(-0.02, 0.15, p.pipe));
    // two resonances for the clatter of the valve gear
    const w1 = 2350 * PIk, w2 = 3900 * PIk, r1 = 0.985, r2 = 0.978, c1 = 2 * r1 * Math.cos(w1), c2 = 2 * r2 * Math.cos(w2), tick = q.tick * (0.35 + 0.65 * fast), inside = p.cab ? 1 : 0;
    for (let i = 0; i < n; i++) {
      this.on += ((run ? 1 : 0) - this.on) * kOn; this.rpm += (want + this.wander - this.rpm) * kR; this.load += (body - this.load) * kL; this.air += (open - this.air) * kL; this.lv += (level - this.lv) * kL; this.lg += (gulp - this.lg) * kL;
      let u0 = this.next0, u1 = this.next1, ux = this.nx, tk = 0; this.next0 = this.next1 = this.nx = 0; const inc = this.rpm / 120 / sr; this.th += inc; if (this.th >= 1) { this.th -= 1; this.k = -1; this.wander += ((rnd() - 0.5) * 90 * (1 - Math.min(1, fast * 4)) - this.wander) * 0.3; }
      const at = this.th * N, k = at | 0; if (k !== this.k) {      // the next cylinder: its pulse falls between two samples
        this.k = k; const f = clamp((at - k) / (inc * N), 0, 1), slack = q.lump * (1 - step(0, 0.35, fast)) * (1 - hot), A = this.load * even[k] * (1 + (rnd() - 0.5) * (0.08 + 2 * slack)) * (this.on > 0.02 ? 1 : 0), B = q.fire[k]; if (B) { u1 += A * f; this.next1 = A * (1 - f); } else { u0 += A * f; this.next0 = A * (1 - f); } ux += f; this.nx = 1 - f; tk = 1;
        if (over && rnd() < 0.10 * over) { this.pop = 0.6 + rnd() * 1.6; this.popn = 0.0016 + rnd() * 0.004; }      // unburnt petrol going off in the pipe
      }
      // each bank: burst and push, the hiss of the flow, the pipe's answer
      const w = rnd() * 2 - 1; this.n1 += (w - this.n1) * 0.45; this.a0 += u0 - this.a0 * kb; this.b0 += (this.a0 - this.b0) * kb; this.d0 += u0 - this.d0 * kd; this.e0 += (this.d0 - this.e0) * kd; this.a1 += u1 - this.a1 * kb; this.b1 += (this.a1 - this.b1) * kb; this.d1 += u1 - this.d1 * kd; this.e1 += (this.d1 - this.e1) * kd;
      const j = this.i = (this.i + 1) & MASK, tap = (L, D) => { const x = j - D + LEN, a = x | 0, f = x - a; return L[a & MASK] * (1 - f) + L[(a + 1) & MASK] * f; };
      let y0 = this.b0 * 1.35 + this.e0 * push, y1 = this.b1 * 1.35 + this.e1 * push; y0 += this.n1 * y0 * (0.10 + 0.34 * hot); y1 += this.n1 * y1 * (0.10 + 0.34 * hot);
      if (this.pop > 0.01) { y0 += this.pop * (0.55 + 0.8 * this.n1); this.pop *= 1 - 1 / (this.popn * sr); }
      this.r0 += (tap(P0, D0) - this.r0) * kw; this.r1 += (tap(P1, D1) - this.r1) * kw; y0 -= this.r0 * q.back[0]; y1 -= this.r1 * q.back[0]; P0[j] = y0; P1[j] = y1;
      let y = y0 * q.share[0] + (DL ? tap(P1, DL) : y1) * q.share[1]; this.rt += (tap(PT, DT) - this.rt) * kt; y -= this.rt * q.back[1]; PT[j] = y;
      // the silencer, and out into the open: only what changes is heard
      this.s0 += (y - this.s0) * ks; this.s1 += (this.s0 - this.s1) * ks; const m = 0.86 * this.s1 + 0.14 * this.s0; this.h += (m - this.h) * kh; let ex = (m - this.h) * drive; ex = ex / (1 + Math.abs(ex) * 0.42);
      // the intake: a gulp for every cylinder, ringing in the duct, and the rush of air
      this.v0 += ux - this.v0 * kd; this.v1 += (this.v0 - this.v1) * kd; let v = this.v1 * (0.10 + 0.90 * this.air); v += w * v * 0.22 * this.air; this.ra += (tap(PA, DA) - this.ra) * ka; v -= this.ra * 0.58; PA[j] = v; this.hv += (v - this.hv) * F140(sr); const inn = (v - this.hv) * (0.30 + 0.70 * this.air);
      // valve gear
      const e = tk ? tick * (0.6 + 0.8 * rnd()) : 0, z1 = e + c1 * this.t1 - r1 * r1 * this.t2, z2 = e * 0.7 + c2 * this.t3 - r2 * r2 * this.t4; this.t2 = this.t1; this.t1 = z1; this.t4 = this.t3; this.t3 = z2;
      let mid = (inn * this.lg + (z1 + z2) * tl) * this.on, tail = ex * this.lv * this.on;
      if (turn || this.crank > 1e-3) {      // the starter: a whirr that labours at every compression
        this.crank += (turn - this.crank) * K(0.03); this.heave += 3.6 * q.start * N / 8 / sr * 3.4; this.heave -= this.heave | 0; const H = Math.cos(6.2832 * this.heave); this.sp += (168 - 26 * H) / sr; this.sp -= this.sp | 0; const s = this.sp, g = (s < 0.5 ? s * 4 - 1 : 3 - s * 4) * 0.5 + (((s * 3) % 1) - 0.5) * 0.45 + this.n1 * 0.35; this.sw += (g - this.sw) * F(1900); mid += this.sw * this.crank * (0.62 - 0.38 * H) * 0.030; tail += Math.max(0, H) ** 3 * this.crank * 0.012;
      }
      const l = tail * this.gt[0] + mid * this.gm[0], r = tail * this.gt[1] + mid * this.gm[1]; o[0][i] += l; o[1][i] += r;
      if (inside) { this.cab += (mid + tail * 0.55 - this.cab) * kc; c[0][i] += this.cab * 0.95; c[1][i] += this.cab * 0.85; }      // no carpets in there
    }
    for (const x of ['a0', 'a1', 'b0', 'b1', 'd0', 'd1', 'e0', 'e1', 'r0', 'r1', 'rt', 'ra', 's0', 's1', 'h', 'v0', 'v1', 'hv', 't1', 't2', 't3', 't4', 'sw', 'cab', 'n1', 'crank', 'pop']) if (Math.abs(this[x]) < 1e-15) this[x] = 0;
  }
}
const F140 = (sr) => 0.0181 * 48000 / sr;      // below 140 Hz the intake is left to the exhaust
