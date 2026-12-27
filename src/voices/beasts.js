/* The herds close by: hooves on hard ground, the zebra's bark, snorts, and the grunt that gave the gnu its name. The birds, crickets and hyenas of the land are in plains.js.
 * And of 1986 the feet of a wallaby: two at once, long and soft, a dull thud with dry grass in it; hard on the ground when one gives the alarm.
 * hit('hooves' | 'bark' | 'snort' | 'gnu' | 'thump' | 'hum', loudness, { g, pan, far }): one call; or a quarter of a second of a running herd, which is a handful of single hooves, the more the louder. Up to 36 at a time; the quietest gives way.
 * Shapes from published descriptions, read as extracts: the bark of a plains zebra is a quick "kwa-ha", both breaths voiced and well above the horse's; a wildebeest's call is a short nasal grunt near 120 Hz with its weight between 300 and 900 Hz. Pitches in detail, lengths and loudness ASSUMED, by ear memory of wildlife films. */
const TAU = 2 * Math.PI, MOST = 36;
export default class Beasts {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.v = Array.from({ length: MOST }, () => ({ on: 0, y: new Float64Array(8) })); this.n = 0; }
  hit(name, a = 1, o = {}) {
    const kind = { hooves: 1, bark: 2, snort: 3, gnu: 4, thump: 5, hum: 6 }[name]; if (!kind) return; if (kind === 1) { for (let i = Math.round(2 + 9 * Math.min(1, a)); i > 0; i--) this.one(1, a ** 0.6 * (0.35 + 0.65 * this.rnd()), o, 0.26 * this.rnd()); } else this.one(kind, a, o, 0); }
  one(kind, a, o, late) {
    const R = this.rnd; let q = this.v.find((x) => !x.on); if (!q) { q = this.v.reduce((x, y) => (y.a * (1 - y.t / y.T) < x.a * (1 - x.t / x.T) ? y : x)); if (q.a * (1 - q.t / q.T) > a) return; }
    const p = o.pan || 0, g = o.g ?? 1; Object.assign(q, { on: kind, t: -late, ph: 0, a, gl: g * Math.min(1, 1 - p), gr: g * Math.min(1, 1 + p), T: kind === 6 ? 0.7 + 0.8 * R() : kind === 5 ? 0.24 : kind === 1 ? 0.13 : kind === 2 ? 0.62 + 0.5 * Math.floor(3 * R()) : kind === 3 ? 0.42 + 0.2 * R() : 0.26 + 0.24 * R(), f: kind === 6 ? 225 + 70 * R() : kind === 5 ? 56 + 18 * R() : kind === 1 ? 78 + 60 * R() : kind === 2 ? 560 + 160 * R() : kind === 4 ? 104 + 40 * R() : 24 + 8 * R(), k: R(), low: 0.55 - 0.35 * Math.min(1, (o.far || 0) / 180) }); q.y.fill(0); this.n++;
  }
  render(o, c, n) {
    const dt = 1 / this.sr, L = o[0], R = o[1], { rnd } = this;
    for (const q of this.v) {
      if (!q.on) continue; const { y, f, k, T } = q; for (let i = 0; i < n; i++) {
        const t = q.t; q.t += dt; if (t < 0) continue; if (t >= T) { q.on = 0; break; } const w = rnd() * 2 - 1; let s = 0;
        if (q.on === 1) { const e = Math.exp(-t * 46) * Math.min(1, t * 900); q.ph += f * (1 + 0.9 * Math.exp(-t * 90)) * dt; y[0] += (w - y[0]) * 0.22; s = 0.62 * Math.sin(TAU * q.ph) * e + 0.34 * y[0] * Math.exp(-t * 70) + 0.12 * w * Math.exp(-t * 190); }      // a thud in the ground, and what the hoof grinds
        else if (q.on === 2) {                                                // kwa-ha, kwa-ha: a breath out that jumps up, a rougher one in
          const u = t % 0.5, one = u < 0.13, two = u > 0.17 && u < 0.36, x = one ? u / 0.13 : (u - 0.17) / 0.19, e = one || two ? Math.sin(Math.PI * Math.min(1, Math.max(0, x))) ** 0.7 : 0, p = one ? f * (0.8 + 0.75 * x) : f * (1.5 - 0.55 * x); q.ph += p * dt * (1 + 0.05 * w); const h = TAU * q.ph, v = Math.sin(h) + 0.62 * Math.sin(2 * h + 0.5) + 0.40 * Math.sin(3 * h + 1.1) + 0.24 * Math.sin(4 * h); y[0] += (w - y[0]) * 0.5; s = 0.42 * e * (v * (two ? 0.55 : 0.8) + (two ? 0.55 : 0.18) * y[0]) * (1 - 0.25 * t / T); }
        else if (q.on === 5) { const e = Math.min(1, t * 420) * Math.exp(-t * 21); q.ph += f * (1 + 1.3 * Math.exp(-t * 55)) * dt; y[0] += (w - y[0]) * 0.10; y[1] += (w - y[1]) * 0.45; s = 0.95 * Math.sin(TAU * q.ph) * e + 1.1 * y[0] * Math.exp(-t * 34) * Math.min(1, t * 300) + 0.10 * y[1] * Math.exp(-t * 30); }
        else if (q.on === 6) { const x = t / T, e = Math.min(1, x * 7) * Math.min(1, (1 - x) * 4) * (0.86 + 0.14 * Math.sin(TAU * 5.3 * t + 6 * k)), p = f * (0.92 + 0.34 * x ** 1.6 + 0.03 * Math.sin(TAU * 2.1 * t + 9 * k)); q.ph += p * dt; const h = TAU * q.ph; y[0] += (w - y[0]) * 0.12; s = 0.13 * e * (Math.sin(h) + 0.50 * Math.sin(2 * h + 0.4) + 0.16 * Math.sin(3 * h + 1) + 0.05 * Math.sin(5 * h) + 0.10 * y[0]); }      // mmm? with the mouth shut, and at the end it goes up
        else if (q.on === 3) { const x = t / T, e = Math.min(1, t * 40) * (1 - x) ** 1.4, fl = 0.55 + 0.45 * Math.sin(TAU * f * t * (1 - 0.3 * x) + 2 * k); y[0] += (w - y[0]) * 0.30; y[1] += (y[0] - y[1]) * 0.05; s = 1.9 * (y[0] - y[1]) * e * fl; }      // air through loose nostrils
        else { const x = t / T, e = Math.sin(Math.PI * Math.min(1, x * 1.04)) ** 0.6, p = f * (1.12 - 0.30 * x); q.ph = (q.ph + p * dt * (1 + 0.10 * w)) % 1; const pulse = q.ph < 0.18 ? Math.sin(Math.PI * q.ph / 0.18) : 0, g1 = pulse + 0.10 * w - 0.10; for (const [j, fr, bw, am] of [[1, 340, 90, 1], [3, 820, 150, 0.6]]) { const r = Math.exp(-Math.PI * bw * dt), z = 2 * r * Math.cos(TAU * fr * dt) * y[j] - r * r * y[j + 1] + g1 * (1 - r) * 2 * Math.sin(TAU * fr * dt) * am; y[j + 1] = y[j]; y[j] = z; } s = 1.9 * e * (y[1] + y[3]); }
        y[6] += (s - y[6]) * q.low; s = y[6] * q.a * 0.5; L[i] += s * q.gl; R[i] += s * q.gr;
      }
      for (let i = 0; i < 8; i++) if (!(Math.abs(y[i]) > 1e-15)) y[i] = 0;
    }
  }
}
/** The llamas of 1994: feet and snorts like all the others, but no zebra's bark. What the game calls a bark is with them a hum, as they do it all day among themselves, a question through the nose. ASSUMED, by ear memory. */
export class Llamas extends Beasts { hit(name, a, o) { super.hit(name === 'bark' ? 'hum' : name, a, o); } }
