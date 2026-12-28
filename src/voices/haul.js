/* The horns that give the beat while a chain of trucks pulls (chain94.js): short, short, LONG. Not those of column.js: these are heard for half a minute, one after the other joins in, and together they have to be a chord and not a quarrel. The French have a pair, a third apart; the One Ten that hooks on behind them has a low one, and with that the chord is whole; the line of trucks behind, far down in the white, has the octave. No two of them begin at quite the same moment, and none is quite in tune: they are trucks.
 * hit('haul', loudness, { g, pan, far, n, long, wait })   n: 0 the French, 1 the One Ten, 2 the line behind, 3 the Dutch, thin and cheeky. long: s. wait: so many seconds from now, to the sample: the beat must not tremble with the pictures of the game.
 * Pitches ASSUMED: F and A above middle C, middle C below them, F and C over all of it, and for the Dutch an E flat that wants to go home. As loud as the horns of the convoy: -14 LUFS at 6.5 m. */
const TAU = 2 * Math.PI, clip = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), PERIOD = 1024;
/** [Hz, how loud] for each horn; how bright: where its plate rings, Hz; and how much it is off, in cents, and late, s. */
const HORNS = [{ notes: [[349.2, 0.72], [440, 0.66]], ring: 2350, off: [-4, 5], late: 0 }, { notes: [[261.6, 1]], ring: 1750, off: [7], late: 0.022 }, { notes: [[349.2, 0.5], [523.3, 0.5], [698.5, 0.28]], ring: 2100, off: [11, -9, 4], late: 0.115 }, { notes: [[466.2, 0.75], [622.3, 0.45]], ring: 2900, off: [-6, 9], late: 0 }];
/** One period: a steel disc that strikes a magnet f times a second, its overtones strongest where the plate before it rings, and little above that. */
const plate = (f, ring) => { const y = new Float32Array(PERIOD + 1); let m = 0; for (let k = 1; k * f < 6400; k++) { const x = k * f, a = 0.62 / k ** 0.85 + 0.42 * Math.exp(-(((x - ring) / 520) ** 2)) + 0.26 * Math.exp(-(((x - 1.48 * ring) / 560) ** 2)); for (let i = 0; i < PERIOD; i++) y[i] += a * Math.sin(TAU * k * i / PERIOD + k * k * 0.7); } for (let i = 0; i < PERIOD; i++) m += y[i] ** 2; m = Math.sqrt(m / PERIOD); for (let i = 0; i < PERIOD; i++) y[i] /= m; y[PERIOD] = y[0]; return y; };
export default class Haul {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.L = []; this.plates = HORNS.map((h) => h.notes.map(([f]) => plate(f, h.ring))); }
  hit(name, a = 1, o = {}) {
    if (name !== 'haul' || this.L.length > 23) return; const n = clip(o.n | 0, 0, HORNS.length - 1), p = o.pan || 0, g = 0.114 * a * Math.min(1.25, o.g ?? 1) ** 0.45; this.L.push({ n, t: -(o.wait || 0) - HORNS[n].late, T: o.long || 0.3, l: g * Math.min(1, 1 - p), r: g * Math.min(1, 1 + p), low: clip(0.78 - 0.5 * (o.far || 0) / 120, 0.16, 1), z: 0, a: HORNS[n].notes.map(() => this.rnd()), k: 1 + 0.002 * (this.rnd() - 0.5) });
  }
  render(o, c, n) {
    if (!this.L.length) return; const [L, R] = o, dt = 1 / this.sr, k = PERIOD / this.sr; let over = false;
    for (const q of this.L) { const H = HORNS[q.n], P = this.plates[q.n], F = H.notes.map(([f], j) => f * q.k * 2 ** (H.off[j] / 1200)), many = F.length;
      for (let i = 0; i < n; i++) { q.t += dt; const t = q.t; if (t < 0) continue; if (t >= q.T) { q.gone = over = true; break; } const e = Math.min(1, t / 0.018) * clip((q.T - t) / 0.045), flat = 1 - 0.035 * Math.exp(-t * 55) - 0.02 * clip(1 - (q.T - t) / 0.05); let v = 0; for (let j = 0; j < many; j++) { let h = q.a[j] * PERIOD + F[j] * flat * k; if (h >= PERIOD) h -= PERIOD; q.a[j] = h / PERIOD; const b = h | 0, y = P[j]; v += H.notes[j][1] * (y[b] + (y[b + 1] - y[b]) * (h - b)); } q.z += (v * e - q.z) * q.low; L[i] += q.z * q.l; R[i] += q.z * q.r; } }      // it comes up within a fiftieth of a second, a little flat, and sags as it lets go
    if (over) this.L = this.L.filter((q) => !q.gone);
  }
}
