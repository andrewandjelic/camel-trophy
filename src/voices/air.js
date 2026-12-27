/* Letting the tyres down, and pumping them up again: air that rushes out of a valve, and a small compressor that works for its living.
 * And a tyre that bursts: hit('burst', loudness, { rim, g, pan }): a crack, the thump of the air behind it, and a rush that is gone within a second; rim 1: it only comes off its rim, a dull pop and a long rush. hit('flap'): the rag of it slaps the ground, once a turn.
 * hit('air', loudness, { up, s, g, pan }): up 0 the valve is open, 1 the compressor runs, for s seconds; hit('air', 0) ends it. A valve of 5 mm hisses highest and loudest while the pressure is high, and sinks with it. The compressor: a piston at 28 strokes a second, its motor eight times as fast, slower as the tyre gets hard. All ASSUMED, by ear memory. One does this again and again, so the valve is only a little louder than the engine idling beside it, and has no edge. */
const TAU = 2 * Math.PI;
export default class Air {
  constructor(sr, rnd) { Object.assign(this, { sr, rnd, t: 0, T: 0, up: 0, a: 0, on: 0, ph: 0, l: 0, h: 0, gl: 0, gr: 0, z1: 0, z2: 0, tap: 0, B: null, F: [] }); }
  hit(name, a = 1, o = {}) { if (name === 'burst' || name === 'flap') { const p = o.pan || 0, q = { t: 0, a, rim: o.rim ? 1 : 0, l: 0, h: 0, m: 0, gl: (o.g ?? 1) * Math.min(1, 1 - p), gr: (o.g ?? 1) * Math.min(1, 1 + p) }; if (name === 'burst') this.B = q; else { this.F.push(q); if (this.F.length > 3) this.F.shift(); } return; } if (name !== 'air') return; if (!a) { this.T = Math.min(this.T, this.t); return; } const p = o.pan || 0; this.t = 0; this.T = o.s || 1; this.up = o.up ? 1 : 0; this.a = o.up ? a : 0.35 * a; this.tap = 1; this.gl = (o.g ?? 1) * Math.min(1, 1 - p); this.gr = (o.g ?? 1) * Math.min(1, 1 + p); }
  render(o, c, n) {
    if (this.B) this.bang(o, n); if (this.F.length) this.slap(o, n);
    if (this.t >= this.T && this.on < 1e-4) return; const dt = 1 / this.sr, L = o[0], R = o[1];
    for (let i = 0; i < n; i++) {
      this.t += dt; const x = Math.min(1, this.t / this.T), want = this.t < this.T ? 1 : 0; this.on += (want - this.on) * dt / (want ? 0.03 : 0.10); const w = this.rnd() * 2 - 1; let y;
      if (this.up) { const f = 28 * (1 - 0.18 * x); this.ph = (this.ph + f * dt) % 1; const q = this.ph * TAU, k = Math.max(0, Math.sin(q)) ** 6; this.l += (w - this.l) * 0.16; y = 0.030 * Math.sin(q) + 0.024 * Math.sin(2 * q + 0.6) + 0.016 * Math.sin(8 * q + 0.7 * Math.sin(q)) + 0.010 * Math.sin(16 * q) + this.l * (0.030 + 0.10 * k); }      // every stroke is a knock and a puff
      else { const p = 1 - 0.72 * x, k = 0.10 + 0.22 * p; this.l += (w - this.l) * k; this.h += (this.l - this.h) * 0.07; const b = this.l - this.h; this.z1 += (b - this.z1) * 0.5; y = (b * 0.7 + this.z1 * 0.3) * 0.26 * p * (1 + 0.10 * Math.sin(this.t * 41)); }
      if (this.tap > 1e-3) { y += this.tap * w * 0.10; this.tap *= 0.9965; }      // the cap of the valve, the plug of the lead
      y *= this.a * this.on; L[i] += y * this.gl; R[i] += y * this.gr;
    }
    if (this.on < 1e-4) this.on = this.l = this.h = this.z1 = 0; void this.z2;
  }
  bang(o, n) {
    const q = this.B, dt = 1 / this.sr, [L, R] = o; for (let i = 0; i < n; i++) { const t = (q.t += dt), w = this.rnd() * 2 - 1, r = q.rim; q.l += (w - q.l) * 0.10; q.h += (w - q.h) * 0.55; const crack = (r ? 0.25 : 1.1) * Math.exp(-t / 0.0022) * w, thump = (r ? 0.45 : 0.85) * Math.sin(TAU * (46 * t + 1.6 * (1 - Math.exp(-t / 0.018)))) * Math.exp(-t / 0.085) * Math.min(1, t / 0.0012), body = (r ? 0.5 : 1.3) * q.l * Math.exp(-t / 0.055), rush = (r ? 0.30 : 0.22) * (q.h - 0.7 * q.l) * Math.exp(-t / (r ? 0.55 : 0.26)) * Math.min(1, t / 0.006), y = q.a * (crack + thump + body + rush); L[i] += y * q.gl; R[i] += y * q.gr; } if (q.t > 3) this.B = null;
  }
  slap(o, n) { const dt = 1 / this.sr, [L, R] = o; for (const q of this.F) for (let i = 0; i < n; i++) { const t = (q.t += dt), w = this.rnd() * 2 - 1; q.l += (w - q.l) * 0.16; q.m += (q.l - q.m) * 0.5; const y = q.a * (0.55 * q.m * Math.exp(-t / 0.016) * Math.min(1, t / 0.0008) + 0.20 * Math.sin(TAU * 74 * t) * Math.exp(-t / 0.035)); L[i] += y * q.gl; R[i] += y * q.gr; } if (this.F[0]?.t > 0.25) this.F.shift(); }
}
