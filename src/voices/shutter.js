/* A camera of 1991 with a motor in its grip: the mirror flies up, the curtain runs, the mirror falls back, and the motor winds the film on. Two pictures, one after the other, as they all did.
 * hit('shutter', loudness, { g, pan }). Every part is a knock in a small metal box: a burst of noise and two or three tones that die away within hundredths of a second. The motor: a whine that climbs from some 190 to 260 turns a second, with its gears four and eleven times as high. All ASSUMED, by ear memory. He stands ten metres off and more: it is heard beside a herd, and frightens nobody. */
const TAU = 2 * Math.PI, KNOCKS = [[0, 1, 900], [0.011, 0.55, 2300], [0.075, 0.85, 760], [0.090, 0.35, 1900]], WIND = [0.105, 0.36], AGAIN = 0.62;
export default class Shutter {
  constructor(sr, rnd) { Object.assign(this, { sr, rnd, t: 9, a: 0, gl: 0, gr: 0, ph: 0, l: 0, h: 0, ring: [] }); }
  hit(name, a = 1, o = {}) { if (name !== 'shutter') return; const p = o.pan || 0; this.t = 0; this.a = a; this.gl = (o.g ?? 1) * Math.min(1, 1 - p); this.gr = (o.g ?? 1) * Math.min(1, 1 + p); this.ring = []; for (const s of [0, AGAIN]) for (const [t, k, f] of KNOCKS) this.ring.push({ t: s + t, k: k * (0.92 + 0.16 * this.rnd()), f: f * (0.98 + 0.04 * this.rnd()) }); }
  render(o, c, n) {
    if (this.t > AGAIN + 0.7) return; const dt = 1 / this.sr, L = o[0], R = o[1];
    for (let i = 0; i < n; i++) {
      this.t += dt; const { t } = this, w = this.rnd() * 2 - 1; this.l += (w - this.l) * 0.42; this.h += (this.l - this.h) * 0.10; const b = this.l - this.h; let y = 0;
      for (const q of this.ring) { const x = t - q.t; if (x < 0 || x > 0.09) continue; y += q.k * (b * 1.5 * Math.exp(-x * 420) + (0.42 * Math.sin(TAU * q.f * x) + 0.26 * Math.sin(TAU * q.f * 2.71 * x + 1) + 0.15 * Math.sin(TAU * q.f * 4.9 * x)) * Math.exp(-x * 150)); }
      const m = t > AGAIN ? t - AGAIN : t; if (m > WIND[0] && m < WIND[1]) { const u = (m - WIND[0]) / (WIND[1] - WIND[0]), k = Math.min(1, u * 14) * Math.min(1, (1 - u) * 18); this.ph = (this.ph + (190 + 75 * Math.min(1, u * 2.4)) * dt) % 1; const q = this.ph * TAU; y += k * (0.10 * Math.sin(q) + 0.12 * Math.sin(4 * q + 0.9 * Math.sin(q)) + 0.075 * Math.sin(11 * q + 0.6 * Math.sin(4 * q)) + b * (0.20 + 0.16 * Math.sin(2 * q))); }
      y *= 0.097 * this.a; L[i] += y * this.gl; R[i] += y * this.gr;
    }
  }
}
