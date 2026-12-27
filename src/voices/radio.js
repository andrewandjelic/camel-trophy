/* The radio: what the crews say to each other, read by voices that were made for this game and played through a small loudspeaker. The recordings lie in assets/radio; without them it is silent (sound.js, radio()). Who says what and when: src/lines.js and src/shouts.js.
 * load(team, x, sr): all recordings of one team, one after another, Int16Array, every one of them as loud as the others (tools/make_radio.mjs).
 * hit('radio', loudness, { team, from, to, chat, own, g, pan, far }): from, to: samples of that recording. A call that matters comes out of her own set, or the one he carries: 300 to 3,300 Hz, only gently pressed together so that a warm voice stays warm, a little driven, with a click before it and a rush of noise after it. The owner chose this sound by ear (27 December 2026). There is never more than one of them.
 *   chat: 1: a bad set, soft and torn, 520 to 2,300 Hz: small talk, out of a truck that stands open (g, pan, far), or low out of her own (own: 1).
 * p.duck: 0..1, how far it has to step back because your co-driver says something, or something is dangerous. hit('radio', 0): it is switched off in the middle of a word. */
const TAU = 2 * Math.PI, clip = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** Second order: a low pass or a high pass at f, q sharp. */
const lp = (f, q, sr) => { const w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = Math.cos(w), a = 1 + al; return [(1 - c) / 2 / a, (1 - c) / a, (1 - c) / 2 / a, -2 * c / a, (1 - al) / a]; }, hp = (f, q, sr) => { const w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = Math.cos(w), a = 1 + al; return [(1 + c) / 2 / a, -(1 + c) / a, (1 + c) / 2 / a, -2 * c / a, (1 - al) / a]; };
/** One of the two sets: what it lets through, how hard it presses, how far it is driven, how much it hisses under a voice and after it, and how long the rush at the end takes, s. */
const SETS = [{ band: [300, 3300], press: 0.45, chest: 0.35, drive: 1.9, hiss: 0.022, rush: 0.25, tail: 0.17, loud: 0.118 }, { band: [520, 2300], press: 0.62, chest: 0, drive: 3.4, hiss: 0.085, rush: 0.24, tail: 0.24, loud: 0.033 }];
const TOP = 2.9, LEAD = 0.092;      // TOP: how far a pressed voice reaches in the loudest two hundredths of a second, against its middle: the drive is set by it. LEAD: click and hiss before the first word, s
const V = new Float32Array(128), Z = new Float32Array(128), H = new Float32Array(128), K = new Float32Array(128);      // one block of the voice, of its chest, of the hiss and of the clicks. Filter after filter goes over the whole block: number by number it was more than three times as slow
class Speaker {
  constructor(sr, rnd, k) {
    this.sr = sr; this.rnd = rnd; this.s = SETS[k]; const [a, b] = this.s.band; this.F = [hp(a, 1, sr), lp(b, 1, sr), hp(a * 0.93, 1, sr), lp(b * 1.03, 1, sr), hp(300, 0.7, sr), lp(900, 0.7, sr), hp(600, 0.7, sr), lp(Math.min(3400, b * 1.2), 0.7, sr)]; this.kl = 1 - Math.exp(-TAU * a * 0.93 / sr); this.kh = 1 - Math.exp(-TAU * b * 1.03 / sr);
    this.z = new Float64Array(16); this.on = null; this.e = this.lo = this.hi = this.dull = this.g = 0; this.gl = this.gr = 0; this.fade = 1; this.torn = this.tight = 1; this.tear = 0;
  }
  play(q) { this.on = q; this.t = 0; this.z.fill(0); this.e = 0.15; this.g = 1; this.lo = this.hi = this.dull = 0; this.gl = q.l; this.gr = q.r; this.cut = 0; this.torn = this.tight = 1; this.tear = 0; }
  /** Filter i over n numbers of X. */
  over(X, n, i) { const F = this.F[i], b0 = F[0], b1 = F[1], b2 = F[2], a1 = F[3], a2 = F[4], z = this.z; let p = z[2 * i], q = z[2 * i + 1]; for (let j = 0; j < n; j++) { const x = X[j], y = b0 * x + p; p = b1 * x - a1 * y + q; q = b2 * x - a2 * y; X[j] = y; } z[2 * i] = Math.abs(p) < 1e-15 ? 0 : p; z[2 * i + 1] = Math.abs(q) < 1e-15 ? 0 : q; }
  render(L, R, n, soft, bad) {
    const q = this.on; if (!q) return; const { sr, rnd, s } = this, dt = 1 / sr, len = (q.to - q.from) / q.sr, X = q.x; let end = n, talks = false;
    for (let i = 0; i < n; i++) {      // where in the call each number lies: the key goes down, hiss, the words, a rush of noise, the key goes up
      const t = this.t, u = t - LEAD; this.t += dt; let v = 0, h = 0, c = 0; if (t < 0.0019) c = 0.45 * Math.sin(4800 * t);
      if (u >= 0 && u < len && !this.cut) { const p = q.from + u * q.sr, j = p | 0; v = (X[j] + (X[j + 1] - X[j]) * (p - j)) / 3277; h = s.hiss; talks = true; } else if (u < 0) h = 3.5 * s.hiss; else { const w = this.cut ? t - this.cut : u - len; if (w < s.tail) h = s.rush * Math.min(1, (s.tail - w) / 0.05); else if (w < s.tail + 0.0019) c = 0.27 * Math.sin(4800 * (w - s.tail)); else if (w > s.tail + 0.02) { end = i; for (; i < n; i++) V[i] = H[i] = K[i] = 0; break; } }
      V[i] = v; H[i] = h * (rnd() * 2 - 1) * 1.7; K[i] = c;
    }
    if (talks) {
      this.over(V, n, 0); this.over(V, n, 1); const kE = 1 - Math.exp(-8 / (0.018 * sr)); let g = this.g; for (let i = 0; i < n; i += 8) { let e = 0; for (let j = i; j < i + 8; j++) e += V[j] * V[j]; this.e += (e / 8 - this.e) * kE; const to = (Math.sqrt(this.e) + 0.24) ** -s.press, d = (to - g) / 8; for (let j = i; j < i + 8; j++) V[j] *= g += d; } this.g = g;
      if (s.chest) { Z.set(V); this.over(Z, n, 4); this.over(Z, n, 5); for (let i = 0; i < n; i++) V[i] += s.chest * Z[i]; } const k = s.drive / TOP; for (let i = 0; i < n; i++) V[i] = Math.tanh(k * V[i]); this.over(V, n, 2); this.over(V, n, 3); const { kl, kh } = this; let { lo, hi } = this; for (let i = 0; i < n; i++) { lo += (V[i] - lo) * kl; hi += (V[i] - lo - hi) * kh; V[i] = hi; } this.lo = lo; this.hi = hi;
    } else V.fill(0);
    this.over(H, n, 6); this.over(H, n, 7); const { gl, gr } = this, loud = s.loud, low = q.low; let { dull, fade, tight } = this; if (bad && (this.tear -= n * dt) < 0) { this.tear = rnd() < 0.24 ? 0.02 + 0.07 * rnd() : 0.12 + 0.5 * rnd(); this.torn = this.tear < 0.09 ? 0.15 + 0.3 * rnd() : 1; }      // where the signal tears, the noise comes up
    for (let i = 0; i < end; i++) { fade += (soft - fade) * 0.0004; let y = V[i] + H[i]; if (bad) { tight += (this.torn - tight) * 0.006; y = V[i] * tight + H[i] * (2.6 - 1.6 * tight); } y = (y + K[i]) * loud * fade; dull += (y - dull) * low; L[i] += dull * gl; R[i] += dull * gr; } this.dull = Math.abs(dull) < 1e-15 ? 0 : dull; this.fade = fade; this.tight = tight; if (end < n) this.on = null;
  }
}
export default class Radio {
  constructor(sr, rnd) { this.sr = sr; this.T = {}; this.set = new Speaker(sr, rnd, 0); this.poor = [0, 1].map(() => new Speaker(sr, rnd, 1)); }
  load({ team, x, sr }) { this.T[team] = { x, sr }; }
  hit(name, a = 1, o = {}) {
    if (name !== 'radio') return; if (!a) { for (const s of [this.set, ...this.poor]) if (s.on && !s.cut) s.cut = s.t || 1e-6; return; } const C = this.T[o.team]; if (!C || !(o.to > o.from)) return; const own = !o.chat || !!o.own, s = o.chat ? this.poor.find((q) => !q.on) : this.set; if (!s || s.on) return;      // whoever comes second is not heard: that is how a radio works
    const p = own ? 0 : o.pan || 0, g = own ? a : a * Math.min(1.6, o.g ?? 1) ** 0.8; s.play({ x: C.x, sr: C.sr, from: Math.max(0, o.from | 0), to: Math.min(C.x.length - 2, o.to | 0), l: g * Math.min(1, 1 - p), r: g * Math.min(1, 1 + p), low: own ? 1 : clip(0.8 - 0.5 * (o.far || 0) / 60, 0.2, 0.8), own });
  }
  /** It belongs to nobody's place in the world: whoever sits in the cab hears her own set as clearly as anybody. The others are out there, and in a menu none of them talks. */
  render(o, c, n, p) { const { set, poor } = this; if (!set.on && !poor[0].on && !poor[1].on) return; const soft = p.rest ? 0 : 1 - 0.72 * clip(p.duck || 0); const A = p.cab ? c : o; set.render(A[0], A[1], n, soft, 0); for (const s of poor) if (s.on) { const B = s.on.own ? A : o; s.render(B[0], B[1], n, soft, 1); } }
}
