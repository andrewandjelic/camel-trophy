/* Letting the tyres down, and pumping them up again: air that rushes out of a valve, and a small compressor that works for its living.
 * hit('air', loudness, { up, s, g, pan }): up 0 the valve is open, 1 the compressor runs, for s seconds; hit('air', 0) ends it. A valve of 5 mm hisses highest and loudest while the pressure is high, and sinks with it. The compressor: a piston at 28 strokes a second, its motor eight times as fast, slower as the tyre gets hard. All ASSUMED, by ear memory. */
const TAU = 2 * Math.PI;
export default class Air {
  constructor(sr, rnd) { Object.assign(this, { sr, rnd, t: 0, T: 0, up: 0, a: 0, on: 0, ph: 0, l: 0, h: 0, gl: 0, gr: 0, z1: 0, z2: 0, tap: 0 }); }
  hit(name, a = 1, o = {}) { if (name !== 'air') return; if (!a) { this.T = Math.min(this.T, this.t); return; } const p = o.pan || 0; this.t = 0; this.T = o.s || 1; this.up = o.up ? 1 : 0; this.a = a; this.tap = 1; this.gl = (o.g ?? 1) * Math.min(1, 1 + p); this.gr = (o.g ?? 1) * Math.min(1, 1 - p); }
  render(o, c, n) {
    if (this.t >= this.T && this.on < 1e-4) return; const dt = 1 / this.sr, L = o[0], R = o[1];
    for (let i = 0; i < n; i++) {
      this.t += dt; const x = Math.min(1, this.t / this.T), want = this.t < this.T ? 1 : 0; this.on += (want - this.on) * dt / (want ? 0.03 : 0.10); const w = this.rnd() * 2 - 1; let y;
      if (this.up) { const f = 28 * (1 - 0.18 * x); this.ph = (this.ph + f * dt) % 1; const q = this.ph * TAU, k = Math.max(0, Math.sin(q)) ** 6; this.l += (w - this.l) * 0.16; y = 0.030 * Math.sin(q) + 0.024 * Math.sin(2 * q + 0.6) + 0.016 * Math.sin(8 * q + 0.7 * Math.sin(q)) + 0.010 * Math.sin(16 * q) + this.l * (0.030 + 0.10 * k); }      // every stroke is a knock and a puff
      else { const p = 1 - 0.72 * x, k = 0.16 + 0.34 * p; this.l += (w - this.l) * k; this.h += (this.l - this.h) * 0.07; const b = this.l - this.h; this.z1 += (b - this.z1) * 0.5; y = (b * 0.7 + this.z1 * 0.3) * 0.26 * p * (1 + 0.10 * Math.sin(this.t * 41)); }
      if (this.tap > 1e-3) { y += this.tap * w * 0.10; this.tap *= 0.9965; }      // the cap of the valve, the plug of the lead
      y *= this.a * this.on; L[i] += y * this.gl; R[i] += y * this.gr;
    }
    if (this.on < 1e-4) this.on = this.l = this.h = this.z1 = 0; void this.z2;
  }
}
