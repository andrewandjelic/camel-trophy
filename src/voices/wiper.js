/* The wipers as the driver hears them: rubber on the glass, the flop when the blades turn round, and the small motor behind the dash.
 * One stroke at a time: hit('wiper', loudness, { wet: 0..1, s: how many seconds it takes }). On wet glass the rubber hisses, on glass that is nearly dry it stutters. Pitches and loudness are ASSUMED, by ear memory of old Land Rovers; nothing here was measured. */
const TAU = 2 * Math.PI, F = (n) => new Float64Array(n);
export default class Wiper {
  constructor(sr, rnd) { Object.assign(this, { sr, rnd, t: 1e9, T: 0.6, a: 0, wet: 1, side: 1, on: 0, ph: 0, jp: 0, th: 0, tn: 0, wind: 0, z: F(4) }); this.f = [950, 3100].map((f, i) => { const g = Math.tan(Math.PI * f / sr), k = [1.3, 1.0][i]; return [g, k, 1 / (1 + g * (g + k))]; }); }
  hit(name, a = 1, o = {}) { if (name !== 'wiper') return; this.t = 0; this.T = o.s || 0.6; this.a = a; this.wet = o.wet ?? 1; this.side *= -1; this.th = a * (0.7 + 0.3 * this.rnd()); this.tn = 0; this.park = true; }
  render(o, c, n) {
    if (this.t > this.T && this.on < 1e-4 && this.th < 1e-4) return; const { sr, rnd, z, f } = this, dt = 1 / sr, fade = Math.exp(-1 / (0.028 * sr)), dry = 1 - this.wet, L = c[0], R = c[1];
    for (let i = 0; i < n; i++) {
      const x = this.t / this.T, e = x < 1 ? Math.sin(Math.PI * x) : 0; this.t += dt; if (x >= 1 && this.park) { this.park = false; if (this.th < 0.05) { this.th = 0.55 * this.a; this.tn = 0; } }      // home again
      this.on += ((x < 1.05 ? 1 : 0) - this.on) * dt / 0.07; this.wind += (rnd() - 0.5 - this.wind) * dt * 30; this.jp = (this.jp + (30 + 34 * e) * dt) % 1; const jump = 1 - dry * 0.85 * (this.jp < 0.55 ? 1 : 0), g = this.a * e ** 1.3 * jump * (1 + 6 * this.wind), w = rnd() * 2 - 1; let y = 0;
      for (let b = 0; b < 2; b++) { const [G, k, a1] = f[b], h = (w - (G + k) * z[2 * b] - z[2 * b + 1]) * a1, B = G * h + z[2 * b], l = G * B + z[2 * b + 1]; z[2 * b] = G * h + B; z[2 * b + 1] = G * B + l; y += B * (b ? 0.55 + 0.5 * dry : 1); } y *= 0.066 * g;
      this.ph = (this.ph + (47 + 9 * e) * dt) % 1; const q = this.ph * TAU; y += this.on * this.a * (0.0045 * Math.sin(q) + 0.0026 * Math.sin(2 * q + 0.4) + 0.0016 * Math.sin(9 * q) + 0.0011 * Math.sin(19 * q + Math.sin(q)));
      const u = this.tn++ * dt * TAU; y += this.th * (0.050 * Math.sin(112 * u) + 0.030 * Math.sin(263 * u) + 0.018 * Math.sin(740 * u) + 0.014 * w); this.th *= fade; const p = 0.22 * this.side * (2 * Math.min(1, x) - 1); L[i] += y * (1 - p); R[i] += y * (1 + p);
    }
    for (let i = 0; i < 4; i++) if (Math.abs(z[i]) < 1e-15) z[i] = 0;
  }
}
