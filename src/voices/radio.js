/* The radio: what the crews say to each other, read by voices that were made for this game and played through a small loudspeaker. The recordings lie in assets/radio; without them it is silent (sound.js, radio()). Who says what and when: src/lines.js and src/shouts.js.
 * load(team, x, sr): all recordings of one team, one after another, Int16Array, every one of them as loud as the others (tools/make_radio.mjs).
 * hit('radio', loudness, { team, from, to, chat, g, pan, far }): from, to: samples of that recording. A call that matters comes out of her own set, or the one he carries: 300 to 3,300 Hz, only gently pressed together so that a warm voice stays warm, a little driven, with a click before it and a rush of noise after it. The owner chose this sound by ear (27 December 2026). There is never more than one of them.
 *   chat: 1: a bad set, soft and torn, 520 to 2,300 Hz: small talk, out of a truck that stands open (g, pan, far), or low out of her own (without g).
 * p.hush: 0..1, how far it has to step back because your co-driver says something, or something is dangerous. hit('radio', 0): it is switched off in the middle of a word. */
const TAU = 2 * Math.PI, clip = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** Second order: a low pass or a high pass at f, q sharp. */
const lp = (f, q, sr) => { const w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = Math.cos(w), a = 1 + al; return [(1 - c) / 2 / a, (1 - c) / a, (1 - c) / 2 / a, -2 * c / a, (1 - al) / a]; }, hp = (f, q, sr) => { const w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = Math.cos(w), a = 1 + al; return [(1 + c) / 2 / a, -(1 + c) / a, (1 + c) / 2 / a, -2 * c / a, (1 - al) / a]; };
/** One of the two sets: what it lets through, how hard it presses, how far it is driven, how much it hisses under a voice and after it, and how long the rush at the end takes, s. */
const SETS = [{ band: [300, 3300], press: 0.45, chest: 0.35, drive: 1.9, hiss: 0.022, rush: 0.25, tail: 0.17, loud: 0.118 }, { band: [520, 2300], press: 0.62, chest: 0, drive: 3.4, hiss: 0.085, rush: 0.24, tail: 0.24, loud: 0.033 }];
const TOP = 2.9, LEAD = 0.092;      // TOP: how far a pressed voice reaches in the loudest two hundredths of a second, against its middle: the drive is set by it. LEAD: click and hiss before the first word, s
class Speaker {
  constructor(sr, rnd, k) { this.sr = sr; this.rnd = rnd; this.s = SETS[k]; const [a, b] = this.s.band; this.F = [hp(a, 1, sr), lp(b, 1, sr), hp(a * 0.93, 1, sr), lp(b * 1.03, 1, sr), hp(300, 0.7, sr), lp(900, 0.7, sr), hp(600, 0.7, sr), lp(Math.min(3400, b * 1.2), 0.7, sr)]; this.kl = 1 - Math.exp(-TAU * a * 0.93 / sr); this.kh = 1 - Math.exp(-TAU * b * 1.03 / sr); this.z = new Float64Array(24); this.on = null; this.e = 0; this.gl = this.gr = 0; this.fade = 1; }
  play(q) { this.on = q; this.t = 0; this.z.fill(0); this.e = 0.15; this.gl = q.l; this.gr = q.r; this.cut = 0; this.torn = 1; this.tear = 0; }
  filter(i, x) { const [b0, b1, b2, a1, a2] = this.F[i], z = this.z, k = 2 * i, y = b0 * x + z[k]; z[k] = b1 * x - a1 * y + z[k + 1]; z[k + 1] = b2 * x - a2 * y; return y; }
  render(L, R, n, soft, bad) {
    const q = this.on; if (!q) return; const { sr, rnd, s, z } = this, dt = 1 / sr, k = q.sr / sr, kE = 1 - Math.exp(-1 / (0.018 * sr)), len = (q.to - q.from) / q.sr, X = q.x, low = q.low;
    for (let i = 0; i < n; i++) {
      const t = this.t; this.t += dt; const u = t - LEAD; let v = 0, h = 0, c = 0; if (t < 0.0019) c = 0.45 * Math.sin(4800 * t);      // the key goes down
      if (u >= 0 && u < len && !this.cut) { const p = q.from + u * q.sr, j = p | 0, f = p - j, x = (X[j] + ((X[j + 1] ?? 0) - X[j]) * f) / 3277; v = this.filter(1, this.filter(0, x)); this.e += (v * v - this.e) * kE; v /= (Math.sqrt(this.e) + 0.24) ** s.press; if (s.chest) v += s.chest * this.filter(5, this.filter(4, v)); v = Math.tanh(s.drive * v / TOP); v = this.filter(3, this.filter(2, v)); z[20] += (v - z[20]) * this.kl; z[21] += (v - z[20] - z[21]) * this.kh; v = z[21]; h = s.hiss; }
      else if (u < 0) h = 3.5 * s.hiss; else { const w = this.cut ? t - this.cut : u - len; if (w < s.tail) h = s.rush * Math.min(1, (s.tail - w) / 0.05); else if (w < s.tail + 0.0019) c = 0.27 * Math.sin(4800 * (w - s.tail)); else if (w > s.tail + 0.02) { this.on = null; return; } }
      if (bad) { if ((this.tear -= dt) < 0) { this.tear = rnd() < 0.24 ? 0.02 + 0.07 * rnd() : 0.12 + 0.5 * rnd(); this.torn = this.tear < 0.09 ? 0.15 + 0.3 * rnd() : 1; } z[22] += (this.torn - z[22]) * 0.006; h *= 1 + 1.6 * (1 - z[22]); v *= z[22]; }      // where the signal tears, the noise comes up
      const y = (v + c + this.filter(7, this.filter(6, h * (rnd() * 2 - 1) * 1.7))) * s.loud * this.fade; this.fade += (soft - this.fade) * 0.0004; z[23] += (y - z[23]) * low; L[i] += z[23] * this.gl; R[i] += z[23] * this.gr;
    } if (Math.abs(z[23]) < 1e-15) z[23] = 0;
  }
}
export default class Radio {
  constructor(sr, rnd) { this.sr = sr; this.T = {}; this.set = new Speaker(sr, rnd, 0); this.poor = [0, 1].map(() => new Speaker(sr, rnd, 1)); }
  load({ team, x, sr }) { this.T[team] = { x, sr }; }
  hit(name, a = 1, o = {}) {
    if (name !== 'radio') return; if (!a) { for (const s of [this.set, ...this.poor]) if (s.on && !s.cut) s.cut = s.t || 1e-6; return; } const C = this.T[o.team]; if (!C || !(o.to > o.from)) return; const own = !o.chat || o.g === undefined, s = o.chat ? this.poor.find((q) => !q.on) : this.set; if (!s || s.on) return;      // whoever comes second is not heard: that is how a radio works
    const p = own ? 0 : o.pan || 0, g = own ? a : a * Math.min(1.6, o.g) ** 0.8; s.play({ x: C.x, sr: C.sr, from: Math.max(0, o.from | 0), to: Math.min(C.x.length - 2, o.to | 0), l: g * Math.min(1, 1 - p), r: g * Math.min(1, 1 + p), low: own ? 1 : clip(0.8 - 0.5 * (o.far || 0) / 60, 0.2, 0.8), own });
  }
  /** It belongs to nobody's place in the world: whoever sits in the cab hears her own set as clearly as anybody. The others are out there, and in a menu none of them talks. */
  render(o, c, n, p) { const { set, poor } = this; if (!set.on && !poor[0].on && !poor[1].on) return; const soft = p.rest ? 0 : 1 - 0.72 * clip(p.hush || 0); const A = p.cab ? c : o; set.render(A[0], A[1], n, soft, 0); for (const s of poor) if (s.on) { const B = s.on.own ? A : o; s.render(B[0], B[1], n, soft, 1); } }
}
