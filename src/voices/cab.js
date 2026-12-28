/* The cab: by which ways the noise reaches whoever sits in it.
 *  - The engine, through the bulkhead and the floor. The curve comes from the owner's own pump bench, whose truck has the sister of this engine: nothing is lost below 160 Hz, above it 7 dB an octave, and the box booms near 80 Hz. The bench starts from the microphone in the engine bay. The recording played here has the tailpipe's 100 Hz mixed in and a hole round 250 Hz, so its edge lies higher and the hole is filled: worked out third by third until the same speed and load came out alike in both.
 *  - What is outside, tyres, load, animals and people: through thin walls and glass, or through a door that stands open.
 *  - Stones, sand and mud that strike the floor and the arches: mud.js writes them to a bus of their own.
 *  - The wind round gutters and mirrors. A gutter of 8 mm sings at 0.2 U / d, some 400 Hz at 60 km/h, and the noise grows with the third power of the speed: from 50 km/h on it is there, at 100 it covers the rest.
 * What the other vehicles have in place of a Defender's bare metal is ASSUMED, by what road tests wrote of them: a Discovery some 6 dB quieter, a racing car louder and brighter, and in the tank one stands with the head out of the hatch and the engine roars up from below. */
const TAU = 2 * Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), SIZE = 1 << 15, ROOM = 1024;
// loud of the two Defenders: so that getting in with [C] is another place and not a leap: 2 dB louder in there than behind her, 3 to 4.5 before. The spectrum is what it was.
// wall: outside sounds twice through a soft edge at 260 Hz, once, and what comes in by the gaps. boom: pitch of the box, how broad, dB. edge, bulk: the same for the engine, whose loudness is loud. floor: stones and sand under it are heard up to that, Hz, and how loud. gears, rattle, drum, wind: transfer box and gears, loose things inside, rain on the roof, wind, against a Defender 110. shut: how much stands between the driver and the outside, in: how much of the cab one hears, sink: how much of the engine out on the deck gives way to the one below
export const CABS = {
  110: { wall: [0.55, 0.32, 0.06], boom: [82, 0.68, 5.3], edge: 676, bulk: [0.60, 0.415], loud: 0.93, floor: [2600, 0.73], gears: 0.73, rattle: 1, drum: 1, wind: 1, shut: 1, in: 1 },
  90: { wall: [0.55, 0.33, 0.06], boom: [90, 0.75, 5.8], edge: 700, bulk: [0.60, 0.43], loud: 0.97, floor: [2700, 0.77], gears: 0.80, rattle: 1.05, drum: 1, wind: 1, shut: 1, in: 1 },
  disco: { wall: [0.50, 0.24, 0.025], boom: [70, 0.7, 4.2], edge: 580, bulk: [0.58, 0.32], loud: 1.12, floor: [1500, 0.6], gears: 0.5, rattle: 0.35, drum: 0.5, wind: 0.5, shut: 1, in: 1 },
  wildcat: { wall: [0.55, 0.42, 0.14], boom: [104, 1.0, 4.5], edge: 1100, bulk: [0.45, 0.60], loud: 1.9, floor: [4000, 1.4], gears: 1.7, rattle: 1.2, drum: 1.1, wind: 1.5, shut: 1, in: 1 },
  scimitar: { wall: [0.55, 0.32, 0.06], boom: [58, 1.1, 6], edge: 900, bulk: [0.60, 0.50], loud: 0.5, floor: [2600, 1], gears: 1, rattle: 1, drum: 1, wind: 1.6, shut: 0, in: 0.8, sink: 0.4 },
};
export const cabOf = (p) => CABS[p.kind] || CABS[110];
/** A bump of g dB at f Hz, q sharp: [b0, b1, b2, a1, a2]. */
const bump = (f, q, g, sr) => { const A = 10 ** (g / 40), w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = -2 * Math.cos(w), a = 1 + al / A; return [(1 + al * A) / a, c / a, (1 - al * A) / a, c / a, (1 - al / A) / a]; };

export default class Cab {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; this.hiss = Float32Array.from({ length: SIZE + 256 }, () => 2 * rnd() - 1); this.room = new Float32Array(ROOM); this.w = 0; this.tap = [0.0031, 0.0067, 0.0043, 0.0081, 0.0113].map((t) => Math.round(t * sr));
    this.e = new Float64Array(7); this.z = [new Float64Array(4), new Float64Array(4)]; this.fl = [new Float64Array(2), new Float64Array(2)]; this.air = [new Float64Array(5), new Float64Array(5)]; this.k = this.j = this.v = this.gust = this.U = this.slow = this.quick = 0; this.much = 1; this.set('110');
  }
  set(kind) { const { sr } = this, q = this.q = CABS[kind] || CABS[110]; this.kind = kind; this.kw = 1 - Math.exp(-TAU * 260 / sr); this.ke = 1 - Math.exp(-TAU * q.edge / sr); this.kf = 1 - Math.exp(-TAU * q.floor[0] / sr); this.b = bump(...q.boom, sr); this.fill = bump(272, 2, 7.5, sr); }
  /** Outside, and faded out: nothing in here plays on. */
  leave() { this.k = this.j = 0; for (const z of [this.e, ...this.z, ...this.fl, ...this.air, this.room]) z.fill(0); this.v = this.gust = 0; }
  /** out: both ears. o: all that sounds outside but for the engine, x: the engine as one hears it out there, e: the engine at the bulkhead (one channel), f: under the floor, y: what is in the cab with you, ready to be heard. */
  mix(out, o, x, e, f, y, n, p, here) {
    if (p.kind !== this.kind) this.set(p.kind); const { sr, q, b, kw, ke, kf, room, tap } = this, kc = 1 - Math.exp(-1 / (0.03 * sr)), ajar = clamp(p.ajar || 0, 0, 1), wantK = here ? q.shut * (1 - 0.6 * ajar) : 0, wantJ = here ? q.in : 0;
    // the engine: bulkhead, the hole in the recording, the boom; and then this small hard box, which throws what is above 400 Hz back once or twice before it reaches either ear
    { const z = this.e, [A, B] = q.bulk, g = q.loud, F = this.fill, own = !p.motor; let [a0, a1, b0, b1, c0, c1, d0] = z, w = this.w; const [T0, T1, T2, T3, T4] = tap, L = this.L ||= new Float32Array(128), R = this.R ||= new Float32Array(128); for (let i = 0; i < n; i++) {
      a0 += (e[i] * g - a0) * ke; a1 += (a0 - a1) * ke; let s = A * a1 + B * a0, t; if (own) { t = F[0] * s + b0; b0 = F[1] * s - F[3] * t + b1; b1 = F[2] * s - F[4] * t; s = t; } t = b[0] * s + c0; c0 = b[1] * s - b[3] * t + c1; c1 = b[2] * s - b[4] * t;
      d0 += (t - d0) * 0.05; room[w & 1023] = t - d0 + 0.30 * room[(w - T4) & 1023]; L[i] = 0.92 * t + 0.26 * room[(w - T0) & 1023] - 0.17 * room[(w - T1) & 1023]; R[i] = t + 0.24 * room[(w - T2) & 1023] - 0.18 * room[(w - T3) & 1023]; w++; }
    z[0] = a0; z[1] = a1; z[2] = b0; z[3] = b1; z[4] = c0; z[5] = c1; z[6] = d0; for (let i = 0; i < 7; i++) if (Math.abs(z[i]) < 1e-15) z[i] = 0; this.w = w & 1023; }
    this.wind(n, p, q.wind * this.much);      // much: the volume of the land
    let k = this.k, j = this.j; for (let h = 0; h < 2; h++) {
      const z = this.z[h], O = o[h], X = x[h], sink = q.sink || 0, F = f[h], Y = y[h], E = h ? this.R : this.L, d = out[h], [A, B, C] = q.wall, lf = q.floor[1]; let [a0, a1, c0, c1] = z, [l, u] = this.fl[h]; k = this.k; j = this.j;
      for (let i = 0; i < n; i++) {
        k += (wantK - k) * kc; j += (wantJ - j) * kc; const v = O[i]; a0 += (v - a0) * kw; a1 += (a0 - a1) * kw; const s = A * a1 + B * a0 + C * v, t = b[0] * s + c0; c0 = b[1] * s - b[3] * t + c1; c1 = b[2] * s - b[4] * t; l += (F[i] * lf - l) * kf; u += (l - u) * kf;
        const m = v * (1 - k) + X[i] * (1 - k - sink * j) + t * k + (E[i] + u + Y[i]) * j, a = Math.abs(m); d[i] = a > 0.6 ? Math.sign(m) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)) : m;
      } z[0] = a0; z[1] = a1; z[2] = c0; z[3] = c1; this.fl[h][0] = l; this.fl[h][1] = u; for (let i = 0; i < 4; i++) if (Math.abs(z[i]) < 1e-15) z[i] = 0; if (Math.abs(l) + Math.abs(u) < 1e-15) this.fl[h].fill(0);
    } this.k = k; this.j = j;
  }
  /** The wind that she makes herself, and the one that blows (a gust of 1 is 8 m/s): a rumble on the flat screen, the gutters, whose note rises with it, and what whistles in at the tops of the doors. It is never even. The driver's own window is on the left. */
  wind(n, p, much) {
    const dt = n / this.sr, s = Math.min(1, dt / 0.15), { rnd, hiss, sr } = this; this.v += (Math.abs(p.v) - this.v) * s; this.gust += (p.gust - this.gust) * s; const U = Math.min(40, Math.hypot(this.v, 8 * this.gust)); this.slow += (rnd() - 0.5 - this.slow) * dt * 2; this.quick += (rnd() - 0.5 - this.quick) * dt * 11;
    const g0 = this.U, g1 = this.U = U < 6 ? 0 : much * 0.038 * (U / 16.7) ** 3 * Math.max(0.3, 1 + 9 * this.slow + 2.4 * this.quick), dg = (g1 - g0) / n; if (g0 + g1 < 1e-5) return;
    const kr = 1 - Math.exp(-TAU * 150 / sr), t = Math.tan(Math.PI * clamp(400 * U / 16.7, 120, 1100) / sr), a1 = 1 / (1 + t * (t + 0.9)), ks = 1 - Math.exp(-TAU * 4200 / sr), kd = 1 - Math.exp(-TAU * 1700 / sr);
    for (let h = 0; h < 2; h++) { const z = this.air[h], to = h ? this.R : this.L, off = rnd() * SIZE | 0, m = h ? 0.78 : 1; let [r, a, c, u, d] = z, g = g0; for (let i = 0; i < n; i++) { g += dg; const x = hiss[off + i] * g * m; r += (x - r) * kr; const H = (x - (t + 0.9) * a - c) * a1, B = t * H + a, l = t * B + c; a = t * H + B; c = t * B + l; u += (x - u) * ks; d += (u - d) * kd; to[i] += 2.6 * r + 1.1 * B + 0.26 * (u - d); } z[0] = r; z[1] = a; z[2] = c; z[3] = u; z[4] = d; }
  }
}
