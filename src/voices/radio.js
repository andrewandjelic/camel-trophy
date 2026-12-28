/* The radio: what the crews say to each other, read by voices that were made for this game and played through a small loudspeaker. The recordings lie in assets/radio; without them it is silent (sound.js, radio()). Who says what and when: src/lines.js and src/shouts.js.
 * load({ team, x, sr, fit }): all recordings of one team, one after another, Int16Array. fit: { [from]: [how many times as loud that line is played by the clear set, and by the bad one] }, worked out by even() on the page's side: as they lie there the softest came out of the set six decibels below the loudest.
 * hit('radio', loudness, { team, from, to, chat, at, g, pan, far }): from, to: samples of that recording. All of it comes out of the set in her cab, or of the one he carries: at the same place, in the middle, and equally loud, wherever the camera is and whatever she does, until the sentence is over. A call that matters: 300 to 3,300 Hz, pressed together so that every syllable gets over an engine, a little driven, with a click before it and a rush of noise after it. The owner chose this sound by ear (27 December 2026) and a day later wanted it louder. There is never more than one of them.
 *   chat: 1: a bad signal, torn, 520 to 2,300 Hz, and a little softer: what the others say to each other.
 *   at: 1: out of the set of a truck that stands open near by, only for whoever is on foot. g, pan, far say where that is, and p.set says it anew with every picture ({ g, pan, far }), so it stays with its truck while he walks; inn: 1, he has got into his own truck meanwhile, and hears the end of it there.
 * p.duck: 0..1, somebody shouts 'STOP!': it gets a little softer (SOFT), and goes on. hit('radio', 0): it fades (FADE), because a menu has come up or she has been carried elsewhere. Nothing else ends a sentence.
 * din: how loud everything else is just now where voices lie, dB, as the mixer (voices.js) hears it. Whoever begins to speak has turned his set up by that (lift(), up to LIFT), and leaves it so until he is done: so a voice stands clearly in front of an engine at full throttle or of a storm, and is no louder than it need be when she idles.
 * front: 0..1, how much somebody has to say just now: the mixer lets everything else step back by as much, a little less for small talk. */
const TAU = 2 * Math.PI, clip = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** Second order: a low pass or a high pass at f, q sharp. */
const lp = (f, q, sr) => { const w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = Math.cos(w), a = 1 + al; return [(1 - c) / 2 / a, (1 - c) / a, (1 - c) / 2 / a, -2 * c / a, (1 - al) / a]; }, hp = (f, q, sr) => { const w = TAU * f / sr, al = Math.sin(w) / 2 / q, c = Math.cos(w), a = 1 + al; return [(1 + c) / 2 / a, -(1 + c) / a, (1 + c) / 2 / a, -2 * c / a, (1 - al) / a]; };
/** One of the two sets: what it lets through, how hard it presses, how far it is driven, how much it hisses under a voice and after it, and how long the rush at the end takes, s. */
const SETS = [{ band: [300, 3300], press: 0.45, chest: 0.35, drive: 1.9, hiss: 0.022, rush: 0.18, tail: 0.17, loud: 0.155 }, { band: [520, 2300], press: 0.62, chest: 0, drive: 3.4, hiss: 0.05, rush: 0.14, tail: 0.24, loud: 0.119 }];
const TOP = 2.9, LEAD = 0.092, SOFT = 0.3, FADE = 0.35, EVEN = [0.071, 0.0615];      // TOP: how far a pressed voice reaches in the loudest two hundredths of a second, against its middle: the drive is set by it. LEAD: click and hiss before the first word, s. SOFT: 'STOP!' takes three decibels off it, no more. FADE: s. EVEN: how loud all lines are made by even(), the middle of what they were
const LIFT = 10, AHEAD = [31, 32], HUSH = [-38, 1, 2];      // dB. AHEAD: from what level of the rest on (-31, -32 dB) a clear call and small talk are turned up, decibel by decibel, by LIFT at most: with 6 a voice in the snowstorm and over wheels that spin was only three to five decibels in front of all the rest, and there one wants to understand it. HUSH: and where it is quieter than that both are turned down a little, by so much at most: nobody wants to be shouted at in a silent forest, least of all by small talk
const V = new Float32Array(128), Z = new Float32Array(128), H = new Float32Array(128), K = new Float32Array(128);      // one block of the voice, of its chest, of the hiss and of the clicks. Filter after filter goes over the whole block: number by number it was more than three times as slow
class Speaker {
  constructor(sr, rnd, k) {
    this.sr = sr; this.rnd = rnd; this.s = SETS[k]; const [a, b] = this.s.band; this.F = [hp(a, 1, sr), lp(b, 1, sr), hp(a * 0.93, 1, sr), lp(b * 1.03, 1, sr), hp(300, 0.7, sr), lp(900, 0.7, sr), hp(600, 0.7, sr), lp(Math.min(3400, b * 1.2), 0.7, sr)]; this.kl = 1 - Math.exp(-TAU * a * 0.93 / sr); this.kh = 1 - Math.exp(-TAU * b * 1.03 / sr);
    this.z = new Float64Array(16); this.on = null; this.e = this.lo = this.hi = this.dull = this.g = 0; this.gl = this.gr = 0; this.fade = 1; this.out = 1; this.torn = this.tight = 1; this.tear = 0;
  }
  play(q) { this.on = q; this.t = 0; this.z.fill(0); this.e = 0.15; this.g = 1; this.lo = this.hi = this.dull = 0; this.gl = q.l; this.gr = q.r; this.cut = 0; this.out = 1; this.torn = this.tight = 1; this.tear = 0; }
  /** Filter i over n numbers of X. */
  over(X, n, i) { const F = this.F[i], b0 = F[0], b1 = F[1], b2 = F[2], a1 = F[3], a2 = F[4], z = this.z; let p = z[2 * i], q = z[2 * i + 1]; for (let j = 0; j < n; j++) { const x = X[j], y = b0 * x + p; p = b1 * x - a1 * y + q; q = b2 * x - a2 * y; X[j] = y; } z[2 * i] = Math.abs(p) < 1e-15 ? 0 : p; z[2 * i + 1] = Math.abs(q) < 1e-15 ? 0 : q; }
  render(L, R, n, soft, bad) {
    const q = this.on; if (!q) return; const { sr, rnd, s } = this, dt = 1 / sr, len = (q.to - q.from) / q.sr, X = q.x; let end = n, talks = false;
    for (let i = 0; i < n; i++) {      // where in the call each number lies: the key goes down, hiss, the words, a rush of noise, the key goes up
      const t = this.t, u = t - LEAD; this.t += dt; let v = 0, h = 0, c = 0; if (t < 0.0019) c = 0.45 * Math.sin(4800 * t);
      if (u >= 0 && u < len) { const p = q.from + u * q.sr, j = p | 0; v = (X[j] + (X[j + 1] - X[j]) * (p - j)) / 3277; h = s.hiss; talks = true; } else if (u < 0) h = 3.5 * s.hiss; else { const w = u - len; if (w < s.tail) h = s.rush * Math.min(1, (s.tail - w) / 0.05); else if (w < s.tail + 0.0019) c = 0.27 * Math.sin(4800 * (w - s.tail)); else if (w > s.tail + 0.02) { end = i; for (; i < n; i++) V[i] = H[i] = K[i] = 0; break; } }
      V[i] = v; H[i] = h * (rnd() * 2 - 1) * 1.7; K[i] = c;
    }
    if (talks) {
      this.over(V, n, 0); this.over(V, n, 1); const kE = 1 - Math.exp(-8 / (0.018 * sr)); let g = this.g; for (let i = 0; i < n; i += 8) { let e = 0; for (let j = i; j < i + 8; j++) e += V[j] * V[j]; this.e += (e / 8 - this.e) * kE; const to = (Math.sqrt(this.e) + 0.24) ** -s.press, d = (to - g) / 8; for (let j = i; j < i + 8; j++) V[j] *= g += d; } this.g = g;
      if (s.chest) { Z.set(V); this.over(Z, n, 4); this.over(Z, n, 5); for (let i = 0; i < n; i++) V[i] += s.chest * Z[i]; } const k = s.drive / TOP; for (let i = 0; i < n; i++) V[i] = Math.tanh(k * V[i]); this.over(V, n, 2); this.over(V, n, 3); const { kl, kh } = this; let { lo, hi } = this; for (let i = 0; i < n; i++) { lo += (V[i] - lo) * kl; hi += (V[i] - lo - hi) * kh; V[i] = hi; } this.lo = lo; this.hi = hi;
    } else V.fill(0);
    this.over(H, n, 6); this.over(H, n, 7); const loud = s.loud, low = q.low, l0 = this.gl, r0 = this.gr, dl = (q.l - l0) / n, dr = (q.r - r0) / n, less = this.cut ? dt / FADE : 0; let { dull, fade, tight, out } = this; if (bad && (this.tear -= n * dt) < 0) { this.tear = rnd() < 0.24 ? 0.02 + 0.07 * rnd() : 0.12 + 0.5 * rnd(); this.torn = this.tear < 0.09 ? 0.25 + 0.35 * rnd() : 1; }      // where the signal tears, the noise comes up
    for (let i = 0; i < end; i++) { fade += (soft - fade) * 0.0004; if (less) out = Math.max(0, out - less); let y = V[i] + H[i]; if (bad) { tight += (this.torn - tight) * 0.006; y = V[i] * tight + H[i] * (2.6 - 1.6 * tight); } y = (y + K[i]) * loud * fade * out * out; dull += (y - dull) * low; L[i] += dull * (l0 + dl * i); R[i] += dull * (r0 + dr * i); } this.dull = Math.abs(dull) < 1e-15 ? 0 : dull; this.fade = fade; this.tight = tight; this.out = out; this.gl = q.l; this.gr = q.r; this.talks = talks; if (end < n || out <= 0) this.on = null;
  }
}
/** So many times as loud a line has to be played, so that all of them come out of a set alike, k 0 the clear one, 1 the bad one: it is sent through one that runs at the rate of the recording, and measured wherever somebody speaks, for two and a half seconds at most (2 ms of work). x: Int16Array */
export function even(x, from, to, sr, k = 0) {
  const S = new Speaker(sr, () => 0.5, k), N = 128, L = new Float32Array(N), F = []; S.play({ x, sr, from, to: Math.min(to, x.length - 2), l: 1, r: 0, low: 1 }); let top = 0; while (S.on && F.length < 240) { L.fill(0); S.render(L, L, N, 1, 0); let e = 0; for (let i = 0; i < N; i++) e += L[i] * L[i]; F.push(e /= N); if (e > top) top = e; } let s = 0, m = 0; for (const e of F) if (e > 0.01 * top) { s += e; m++; } return m ? clip(EVEN[k] / Math.sqrt(s / m), 0.55, 1.9) : 1;
}
const place = (q, g, pan, far, k = 1) => { q.l += (g * Math.min(1, 1 - pan) - q.l) * k; q.r += (g * Math.min(1, 1 + pan) - q.r) * k; q.low += (clip(0.8 - 0.5 * far / 60, 0.2, 0.8) - q.low) * k; };      // the further off a loudspeaker is, the duller. k: how much of the way it goes at once
export default class Radio {
  constructor(sr, rnd) { this.sr = sr; this.T = {}; this.set = new Speaker(sr, rnd, 0); this.poor = [0, 1].map(() => new Speaker(sr, rnd, 1)); this.front = 0; this.din = -99; }
  lift(k) { return 10 ** ((clip(this.din + AHEAD[k], 0, LIFT) - clip((HUSH[0] - this.din) / 5, 0, HUSH[1 + k])) / 20); }
  load({ team, x, sr, fit = {} }) { this.T[team] = { x, sr, fit }; }
  hit(name, a = 1, o = {}) {
    if (name !== 'radio') return; if (!a) { for (const s of [this.set, ...this.poor]) if (s.on && !s.cut) s.cut = 1; return; } const C = this.T[o.team]; if (!C || !(o.to > o.from)) return; const s = o.chat ? this.poor.find((q) => !q.on) : this.set; if (!s || (s.on && !s.cut)) return; a *= (C.fit[o.from]?.[o.chat ? 1 : 0] ?? 1) * (o.at ? 1 : this.lift(o.chat ? 1 : 0));      // whoever comes second is not heard: that is how a radio works
    const q = { x: C.x, sr: C.sr, from: Math.max(0, o.from | 0), to: Math.min(C.x.length - 2, o.to | 0), l: a, r: a, low: 1, at: o.at ? a : 0 }; if (q.at) place(q, a * Math.min(1.3, o.g ?? 1) ** 0.8, o.pan || 0, o.far || 0); s.play(q);
  }
  /** Her own set belongs to nobody's place in the world: whoever sits in the cab hears it as clearly as anybody. The sets of the others are out there. */
  render(o, c, n, p) {
    const { set, poor } = this, says = (s) => s.on && s.talks && !s.cut && !s.on.at, want = says(set) ? 1 : poor.some(says) ? 0.7 : 0; this.front += (want - this.front) * Math.min(1, n / this.sr / (want > this.front ? 0.08 : 0.35)); if (this.front < 0.002) this.front = 0; if (!set.on && !poor[0].on && !poor[1].on) return; const soft = 1 - SOFT * clip(p.duck || 0), A = p.cab ? c : o, S = p.set; if (set.on) set.render(A[0], A[1], n, soft, 0);
    for (const s of poor) { const q = s.on; if (!q) continue; if (q.at && S) place(q, q.at * Math.min(1.3, S.g) ** 0.8, S.pan, S.far, 0.08); const B = q.at && !S?.inn ? o : A; s.render(B[0], B[1], n, soft, 1); }
  }
}
