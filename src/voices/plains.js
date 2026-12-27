/* The dry plains of East Africa by the hour: doves and cicadas in the heat, francolins and lapwings when it cools, crickets, a nightjar and hyenas in the dark, hardly ever a lion; and the wind in the grass.
 * The animals sing with the throats and clicks of wild.js. The land is what differs: no trunks throw anything back, by day hot air over the ground bends sound up and away from you, and at night, when the cold lies on the ground, it carries for miles.
 * Where the numbers come from: S, read off sonograms; P, a paper or a species account; A, ASSUMED. Nobody has heard this yet. */
import Wild, { Animal, TAU, clip, hash, row } from './wild.js';

/* Bodies that ring, as in wild.js: [Hz, Q, level] three times, then how unevenly the clicks come. Cicadas P: Villet 1988 found 8.7 kHz in a band from 7 to 11 for Brevisana brevis, 9.5 from 8 to 13 for Platypleura hirta. The others A. */
const CICADA = [[8700, 11, 1, 7650, 8, -0.5, 10300, 8, 0.45, 0.03], [9500, 8, 0.9, 8300, 8, -0.55, 11800, 6, 0.5, 0.06]], WOK = [[980, 5, 1, 1950, 6, -0.5, 3000, 6, 0.25, 0.04]], RASP = [[1750, 5, 1, 2900, 6, -0.9, 4300, 5, 0.5, 0.05], [1250, 4, 1, 2300, 5, -0.9, 3600, 5, 0.5, 0.11]];
const KREE = [[2700, 5, 1, 3700, 6, -0.9, 5400, 5, 0.4, 0.08]], KEK = [[1500, 6, 1, 2600, 7, -0.8, 4300, 6, 0.4, 0.07]], WHOOP = [[560, 1.8, 1, 1150, 3, -0.45, 2300, 4, 0.15, 0.015]], ROAR = [[230, 1.6, 1, 520, 2, -0.8, 1150, 3, 0.4, 0.05]];
// a laughing dove's chuckle, and what a pair of crested francolins calls between them, "cheer kirk-kik" (P): [length, rest, pitch, loudness] a syllable. Then each cricket's note; the last two are tree crickets, which trill
const CHUCKLE = [[0.1, 0.05, 0.92, 0.5], [0.07, 0.045, 1.08, 0.8], [0.07, 0.05, 1.12, 1], [0.13, 0.05, 1.02, 0.9], [0.16, 0, 0.9, 0.6]], DUET = [[0.17, 0.03, 0.86, 1], [0.085, 0.03, 1.12, 0.8], [0.095, 0.15, 1.2, 0.9]], CHIRP = [4800, 4980, 4650, 5150, 4520, 3050, 2800], LARK = [2700, 3350, 2950];

/* when: how much they feel like singing at [dawn, in the heat, late afternoon, night, the hours before dawn, which come on top of the night]. The rest as in wild.js; db A throughout, but for the lion (P: 114 dB at 1 m, which is 32 here) and the order among them. */
const CAST = [
  // ring-necked dove, "kuk-COORRR-uk", on and on. S: five recordings on xeno-canto, XC1197814, 1157499, 1154036, 1136528, 1135270: a note of 0.12 s, a rest of 0.1 to 0.35, then 0.45 to 0.6 s of which the end is the last note; one coo in 1.35 to 1.45 s, a lazy bird in 2.0; between 0.55 and 0.8 kHz. How fast the r rolls, 29 a second, is A
  { name: 'dove', n: 4, ans: 0.5, lag: 7, when: [0.9, 0.3, 0.95, 0, 0], far: [22, 260], near: 14, db: -3, bout: 3, rest: [5, 34], h2: 0.07, h3: 0.02, air: 0.05,
    song(s, k, R) {
      if (!k) { s.N = Math.round(R(8, 34)); s.pace = R(0, 1) < 0.15 ? R(1.8, 2) : R(1.34, 1.46); s.gap = R(0.1, 0.32); } const j = k % 22, f = 640; if (k >= 22 * s.N) return false;
      if (!j) return s.note(0.12, f * 0.94, f * 0.97, 0.5, s.gap * R(0.95, 1.05), 1, 0, 0.3, 0.4); if (j === 21) return s.note(0.13, f * 0.96, f * 0.88, 0.5, s.pace * R(0.98, 1.02) - 0.64 - s.gap, 1, 0, 0.25, 0.5);
      const q = j / 20, e = f * (1.03 + 0.07 * Math.sin(3 * q)); return s.note(0.0175, e, e, (j & 1 ? 1 : 0.42) * (0.75 + 0.25 * q), j === 20 ? 0.03 : 0, 1, 0, 0.7, j === 20 ? 0.5 : 0); } },
  { name: 'laughing', n: 2, ans: 0.3, lag: 6, when: [0.8, 0.25, 0.7, 0, 0], far: [18, 150], near: 12, db: -7, bout: 5, rest: [4, 40], h2: 0.06, h3: 0.02, air: 0.06, song(s, k, R) { if (!k) s.N = R(0, 1) < 0.4 ? 10 : 5; const t = CHUCKLE[k % 5]; return k < s.N && s.note(t[0], 690 * t[2], 672 * t[2], t[3] * R(0.9, 1), k % 5 === 4 ? 0.35 : t[1], 1, 20, 0.25, 0.45); } },
  // emerald-spotted wood dove, the voice of noon: hollow notes, hesitant, then quicker, running down. A
  { name: 'wood dove', n: 2, ans: 0.25, lag: 9, when: [0.25, 0.8, 0.5, 0, 0], far: [28, 200], near: 20, db: -3.5, bout: 3, rest: [12, 55], h2: 0.05, h3: 0.01, air: 0.06, song: row(12, 16, 0.16, 0.09, 0.85, 0.07, 590, 510, 0.96, 0.7, 1, 0.2, 0.5) },
  // African grey hornbill. P (eBird): a long row of plaintive piping notes, bill to the sky, that ends in rolling whistles. Pitch and pace A
  { name: 'grey hornbill', n: 2, ans: 0.2, lag: 8, when: [0.5, 0.35, 0.5, 0, 0], far: [50, 260], near: 35, db: 1, bout: 2, rest: [9, 90], h2: 0.05, h3: 0.02, air: 0.08,
    song(s, k, R) { if (!k) s.N = Math.round(R(12, 22)); const q = k / s.N, j = k - s.N; return q < 1 ? s.note(0.11, 2350, 1930, 0.35 + 0.55 * q, (0.21 - 0.05 * q) * R(0.94, 1.06), 0.8, 60, 0.2, 0.45) : j < 6 && (j & 1 ? s.note(0.27, 2250 - 60 * j, 1700 - 60 * j, 1, 0.09, 1, 0, 0.1, 0.4) : s.note(0.2, 1800 - 50 * j, 2350 - 60 * j, 0.8, 0.012, 1, 90, 0.3, 0.1)); } },
  // Von der Decken's hornbill and the red-billed ones: clucks that quicken and fall into pairs. A
  { name: 'hornbill', n: 2, ans: 0.55, lag: 3, when: [0.6, 0.5, 0.5, 0, 0], far: [35, 220], near: 28, db: 1, bout: 2, rest: [10, 80], air: 0.06, top: 7000, body: WOK, ribs: [1, 0.8],
    song(s, k, R) { if (!k) s.N = Math.round(R(20, 44)); const q = k / s.N, two = q > 0.45 && k & 1; return q < 1 && s.note(two ? 0.045 : 0.06, two ? 375 : 330, two ? 340 : 300, (0.45 + 0.55 * Math.min(1, 2 * q)) * R(0.88, 1), (two ? 0.035 : 0.25 - 0.12 * q) * R(0.92, 1.08), 1, 25, 0.08, 0.6); } },
  // crested francolins, he and she in one breath, rapid, at dawn and dusk (P); the yellow-necked spurfowl on its termite mound, "ko-waarrk", up to seven, each a little lower (P). Pitch A
  { name: 'francolin', n: 4, kinds: 2, ans: 0.45, lag: 6, when: [1, 0.03, 0.85, 0.04, 0.12], far: [70, 420], near: 50, db: 6, bout: 2, rest: [8, 65], air: 0.12, top: 7500, body: RASP, ribs: [1, 0.7, 0.9],
    song(s, k, R) {
      if (!s.m) { if (!k) s.N = Math.round(R(6, 13)); const t = DUET[k % 3], q = (k / 3 | 0) / s.N; return q < 1 && s.note(t[0], 760 * t[2], 690 * t[2], t[3] * Math.min(1, 0.4 + 2 * q) * R(0.92, 1), t[1] * R(0.95, 1.05), 1, 40, 0.12, 0.3); }
      if (!k) s.N = Math.round(R(3, 7)); const q = (k >> 1) / s.N; return q < 1 && (k & 1 ? s.note(0.42 - 0.06 * q, 410 - 70 * q, 300 - 50 * q, 1 - 0.3 * q, 0.34, 1, 45, 0.15, 0.4) : s.note(0.07, 300, 340, 0.6, 0.035, 1, 0, 0.2, 0.3)); } },
  // crowned lapwing: scratchy "kirre", scolding, on moonlit nights too (P). Pitch A
  { name: 'lapwing', n: 3, ans: 0.7, lag: 1.2, when: [0.5, 0.08, 0.9, 0.3, 0.25], far: [30, 260], near: 24, db: 4, bout: 3, rest: [4, 60], air: 0.1, top: 9000, body: KREE, ribs: [1, 0.75], song(s, k, R) { if (!k) s.N = Math.round(R(3, 11)); const q = k / s.N; return q < 1 && s.note(R(0.13, 0.19), 820, 960, (1 - 0.35 * q) * R(0.85, 1), R(0.09, 0.17) + 0.08 * q, 1.4, 60, 0.15, 0.35); } },
  // helmeted guineafowl on their way to the roost: a dry cackle, one starts and all fall in. A
  { name: 'guineafowl', n: 3, ans: 0.8, lag: 1, when: [0.35, 0.04, 0.55, 0, 0], far: [90, 380], near: 60, db: 4, bout: 2, rest: [3, 95], air: 0.1, top: 7000, body: KEK, ribs: [1, 0.8], song(s, k, R) { if (!k) { s.N = Math.round(R(14, 52)); s.pace = R(0.085, 0.13); } const long = k % 9 === 8; return k < s.N && s.note(long ? 0.2 : 0.045, long ? 700 : 790, long ? 560 : 700, R(0.6, 1), s.pace * R(0.8, 1.25) * (long ? 1.6 : 1), 1, 0, 0.12, 0.45); } },
  // songbirds: 0 robin-chat, flute phrases; 1 cisticola, two chips and a dry rattle, all day; 2 starling, a hurried chatter; 3 rufous-naped lark, three clear whistles from a mound every few seconds. A
  { name: 'songbird', n: 8, kinds: 4, when: [1, 0.22, 0.5, 0, 0], far: [16, 140], near: 12, db: -4.5, bout: 7, rest: [4, 26], h2: 0.07, h3: 0.03, air: 0.1,
    song(s, k, R) {
      const m = s.m, id = s.id + (s.songs / 3 | 0) * 7, a = hash(id, k), b = hash(id, k + 40), c = hash(id, k + 80); if (!k) s.N = m === 0 ? 6 + Math.floor(7 * b) : m === 1 ? 2 + Math.round(R(12, 22)) : m === 2 ? Math.round(R(14, 40)) : 3; if (k >= s.N) return false;
      if (m === 0) return s.note(0.08 + 0.17 * b, 1450 + 1150 * a, 1450 + 1150 * a * (0.6 + 0.7 * c), 0.6 + 0.4 * c, 0.02 + 0.07 * c, 1.3, 380 * (b - 0.5), 0.2, 0.4);
      if (m === 1) return k < 2 ? s.note(0.045, 4600, 3700, 0.8, 0.12, 0.7, 0, 0.15, 0.5) : s.note(0.019, 3500 - 14 * k, 3050 - 14 * k, R(0.75, 1), 0.013, 1, 0, 0.25, 0.4);
      if (m === 2) return s.note(0.03 + 0.06 * b, 2100 + 1900 * a, 2100 + 1900 * c, 0.45 + 0.5 * b, 0.012 + 0.05 * c * c, 1, 500 * (c - 0.5), 0.2, 0.35);
      return s.note(k === 1 ? 0.12 : 0.24, LARK[k], LARK[k] * (k === 2 ? 0.8 : 0.96), k === 1 ? 0.8 : 1, 0.05, 1, 120, 0.2, 0.35); } },
  // cicadas, each tree its own. P: B. brevis 380 to 510 clicks a second in pairs, their loudness going up and down 115 times a second (four ribs at 440), without a break; P. hirta 350 to 410. The strokes of the second are A
  { name: 'cicada', n: 7, ans: 0.4, lag: 4, when: [0.02, 1, 0.45, 0, 0], far: [12, 110], near: 10, db: 0, bout: 3, rest: [6, 40], air: 0, body: CICADA, ribs: [1, 0.8, 0.88, 0.7],
    song(s, k, R) {
      if (!k) { s.N = Math.round(R(8, 34)); s.pace = R(0.1, 0.2); } if (s.m) return k < 3 * s.N && s.note(0.3 * R(0.92, 1.08), 378, 384, 0.55 + 0.45 * clip(k / s.N), s.pace * R(0.9, 1.1), 1, 0, 0.12, 0.15);
      const q = (k - 5) / s.N; return q < 0 ? s.note(R(0.1, 0.2), 430, 440, 0.4, R(0.08, 0.2), 1, 0, 0.2, 0.3) : q < 1 && s.note(R(0.5, 1.3), 440, 440, (0.35 + 0.65 * clip(4 * q)) * R(0.78, 1), 0, 1, 0, 0.9, k === s.N + 4 ? 0.6 : 0); } },
  // crickets. P: Gryllus bimaculatus sings at 4.8 kHz, pulses of 15 to 20 ms with rests as long, 3 to 5 to a chirp, 2 to 4 chirps a second. Tree crickets trill lower, 45 pulses a second, A
  { name: 'cricket', n: 7, ans: 0.25, lag: 4, when: [0.08, 0, 0.12, 1, 0], far: [7, 70], near: 5, db: -8.2, bout: 6, rest: [2, 12], h2: 0.03, h3: 0, air: 0.06,
    song(s, k, R) {
      const f = CHIRP[s.i], trill = s.i > 4; if (!k) { s.N = trill ? Math.round(R(400, 1700)) : 4 * Math.round(R(16, 130)); s.pace = trill ? 1 : R(0.19, 0.3); } if (k >= s.N) return false; if (trill) return s.note(0.0125, f * 1.004, f * 0.995, 0.55 * Math.min(1, 0.2 + 0.02 * k) * R(0.92, 1), 0.0097, 1, 0, 0.3, 0.4);
      const j = k & 3; return s.note(0.0175, f * 1.01, f * 0.987, (0.55 + 0.15 * j) * R(0.9, 1), j === 3 ? s.pace * R(0.94, 1.07) : 0.0175, 1, 0, 0.3, 0.45); } },
  // fiery-necked nightjar, "good lord, deliver us": a whistle that wavers, then an even trill, both between 0.8 and 2.2 kHz (P: Cleere 1995). Lengths A
  { name: 'nightjar', n: 2, ans: 0.35, lag: 6, when: [0.12, 0, 0.12, 0.8, 0.2], far: [45, 280], near: 30, db: 3, bout: 11, rest: [1.7, 45], h2: 0.05, h3: 0.02, air: 0.07,
    song(s, k, R) { return k === 0 ? s.note(0.21, 1080, 1620, 0.7, 0, 1, 130, 0.3, 0) : k === 1 ? s.note(0.2, 1620, 1290, 0.8, 0.075, 1, 0, 0.1, 0.35) : k === 2 ? s.note(0.24, 1380, 1520, 1, 0.045, 1, 150, 0.2, 0.3) : k < 13 && s.note(0.05, 1500, 1430, 0.95 - 0.045 * (k - 3), 0.019, 1, 0, 0.25, 0.4); } },
  // African scops owl: one soft purr every six seconds or so, all night. A
  { name: 'owl', n: 1, when: [0, 0, 0, 0.7, 0.2], far: [40, 200], near: 28, db: 0, bout: 24, rest: [6, 60], h2: 0.05, h3: 0.01, air: 0.06, song: row(9, 9, 0.027, 0.027, 0.013, 0.013, 1130, 1170, 1, 1, 1, 0.3, 0.45) },
  // spotted hyena, a mile off. P: 10.8 whoops a minute in a slow bout, 39 in a fast one (Kruuk 1972), heard for 5 km; nine in ten carry a tone an octave below (Peters et al. 2004): that is ribs, every other click weaker. A low "ooo" that sweeps up at the end; its pitch and how many to a bout A
  { name: 'hyena', n: 2, ans: 0.35, lag: 14, when: [0.12, 0, 0.03, 0.55, 0.4], far: [500, 2400], near: 400, db: 30, bout: 1, rest: [110, 130], air: 0.03, top: 5000, body: WHOOP, ribs: [1, 0.74],
    song(s, k, R) { if (!k) { s.N = Math.round(R(4, 9)); s.pace = R(0, 1) < 0.7 ? 1 : 0.42; } const j = k % 3, q = s.pace, n = (k - j) / 3; if (n >= s.N) return false; return j === 0 ? s.note((0.75 + 0.35 * hash(s.id, n)) * q, 270, 315, 0.45, 0, 1, 0, 0.35, 0) : j === 1 ? s.note(0.55 * q ** 0.5, 315, 720 + 90 * hash(s.id, n + 9), 1, 0, 2.2, 0, 0.8, 0) : s.note(0.24 * q ** 0.5, 740, 560, 0.9, (n + 1 < s.N ? 3.6 : 0) * q * q * R(0.85, 1.2), 1, 30, 0.1, 0.7); } },
  // a lion, miles away, and seldom. P: a bout of 30 to 60 s, a moan or two, full roars of 0.5 to 1.5 s, then grunts; the voice between 40 and 200 Hz; mostly at night and most of all before dawn. Heard no more than once in several nights
  { name: 'lion', n: 1, when: [0.05, 0, 0, 0.4, 0.6], far: [1500, 4500], near: 1400, db: 36, bout: 1, rest: [500, 500], air: 0.1, top: 2500, body: ROAR, ribs: [1, 0.62, 0.86, 0.5, 0.94],
    song(s, k, R) { if (!k) s.N = Math.round(R(5, 9)); const g = k - 2 - s.N; return k < 2 ? s.note(R(1.2, 1.6), 82, 74, 0.35, R(1, 1.6), 1, 45, 0.4, 0.5) : g < 0 ? s.note(1.5 - 0.09 * (k - 2), 95, 88, 1 - 0.05 * (k - 2), R(1.1, 1.6), 1, 85, 0.25, 0.5) : g < 16 && s.note(0.36, 92, 62, 0.62 - 0.03 * g, 0.5 + 0.02 * g, 1, 0, 0.15, 0.6); } },
];

/** An animal out in the open. Air eats 31 dB a kilometre at 4 kHz at noon and 23 at night (ISO 9613-1, 32 degrees and 30 % damp, 17 and 80 %), and more with the square of the pitch: two soft edges at 72 kHz / sqrt(metres) do the same within 2 dB. */
export class Far extends Animal {
  gap = 0; land = null;
  hear(dt, v, R) {
    const A = this.land; this.x += (this.vx - v) * dt; this.y += this.vy * dt; const d = this.d = Math.hypot(this.x, this.y, this.sp.near), k = Math.min(1, dt * 9); this.w1 += (R(-22, 22) - this.w1) * k; this.wob += (this.w1 - this.wob) * k;
    const g = this.lv * this.calm / d * Math.exp(-d / A.reach + A.stir * this.wob * Math.min(1, 0.2 + d / 400)), a = (this.y / d * 0.8 + 1) * TAU / 8, w = 0.12 * Math.sqrt(d / 1000); this.L = g * Math.cos(a); this.Rt = g * Math.sin(a);
    this.sL = w * this.L; this.sR = w * this.Rt; this.lp = 1 - Math.exp(-TAU * Math.min(this.sp.top || 20000, 72000 / Math.sqrt(d)) / this.sr);
  }
}

/** What comes back on a plain: next to nothing. A line of trees, a kopje, each once, late, dull and from its own side. In the place of the trunks of wild.js. */
class Kopjes {
  constructor(sr) { this.size = 1 << Math.ceil(Math.log2(sr * 1.5)); this.b = new Float32Array(this.size); this.w = 0; this.awake = 0; this.at = [0.29, 0.53, 0.88, 1.37].map((t) => Math.round(t * sr)); this.lp = new Float64Array(4); this.k = 1 - Math.exp(-TAU * 1200 / sr); this.ap = [31, 47, 73].map((t) => ({ n: Math.round(t * sr / 1000), b: new Float32Array(4096) })); }      // trees do not stand in one line: three all-passes smear it, or a whoop would come back four times as in a canyon
  run(n, iL, iR, oL, oR) {
    const { b, at, lp, k, ap } = this, M = this.size - 1; let w = this.w; for (let i = 0; i < n; i++, w++) { let x = iL[i] + iR[i]; for (const a of ap) { const q = a.b[(w - a.n) & 4095], v = x - 0.6 * q; a.b[w & 4095] = v; x = q + 0.6 * v; } b[w & M] = x; for (let j = 0; j < 4; j++) lp[j] += (b[(w - at[j]) & M] - lp[j]) * k; oL[i] += lp[0] + 0.35 * lp[1] + 0.5 * lp[3]; oR[i] += 0.4 * lp[0] + 0.8 * lp[1] + 0.7 * lp[2]; }
    this.w = w & M;
  }
  rest() { this.b.fill(0); this.lp.fill(0); for (const a of this.ap) a.b.fill(0); }
}

export default class Plains extends Wild {
  /** cast, Kind: who else sings in an open country (north.js). */
  constructor(sr, rnd, cast = CAST, Kind = Far) {
    super(sr, rnd, cast, Kind); const { R } = this; this.trunks = new Kopjes(sr); this.land = { reach: 500, stir: 0.4 }; for (const a of this.all) a.land = this.land;
    // dry stalks knock and rub: many faint hits, a few loud ones, with silence between them, so it rustles and does not hiss. None more than nine times the average, or it crackles like an old record
    const H = this.hay = new Float32Array(32768 + 128); let v = 0; for (let i = 0; i < H.length; i++) { H[i] = 0.22 * R(-1, 1) + (rnd() < 0.07 ? (rnd() < 0.5 ? -1 : 1) / Math.sqrt(rnd() + 0.06) : 0); v += H[i] * H[i]; } v = Math.sqrt(H.length / v); for (let i = 0; i < H.length; i++) H[i] *= v;
    // four stretches of grass: metres to the left or right, where it is heard, Hz, loudness. Then the gusts on their way: metres from you, m/s, strength, length, how much from the side
    this.field = [[-55, -0.95, 1700, 0.8], [-9, -0.5, 3300, 1], [11, 0.55, 2900, 1], [60, 0.95, 1500, 0.8]].map(([x, pan, f, g]) => ({ x, f, g, l: Math.cos((pan * 0.9 + 1) * TAU / 8), r: Math.sin((pan * 0.9 + 1) * TAU / 8), a: 0, b: 0, y: 0, v: 0 }));
    this.gusts = [0, 1, 2].map(() => ({ s: R(-150, 60), u: 6, a: R(0.4, 1.2), w: R(9, 26), side: R(-1, 1) })); this.puff = null; this.air = 0; this.fast = 1; this.ear = new Float64Array(6); this.mass = [[8700, 7], [4850, 13]].map(([f, q]) => ({ f, k: 1 / q, z: new Float64Array(4), v: 0 }));
    this.gall = [640, 815, 985, 1230, 1490].map((f, i) => ({ f, at: 0.7 + 0.2 * i, pan: R(-0.8, 0.8), y: 0, z: 0, v: 0 })); this.hush = 0;
  }
  /** One hour fades into the next, and midnight is night (wild.js was made for a day that ends at camp). By day sound is lost after a few hundred metres, at night it carries. */
  mood(p, T) {
    const h = p.hour, up = (a, b) => clip((h - a) / (b - a)), light = up(4.9, 5.7), noon = up(7.8, 9.8), late = up(15.2, 16.8), dark = up(18, 18.9), A = this.land;
    T[0] = light * (1 - noon); T[1] = noon * (1 - late); T[2] = late * (1 - dark); T[3] = 1 - light + dark; T[4] = up(2.8, 4) * (1 - light); A.reach = 1 / (T[0] / 1200 + T[1] / 300 + T[2] / 550 + T[3] / 2600); A.stir = 0.2 + 0.3 * T[1] + 0.12 * p.gust; return this.hush = clip(p.rain / 0.35);
  }
  /** how hard the gusts blow x metres to the side: they come in sharply and die away slowly. p.puff: the ones that can be seen running through the grass, 0 to 1 at 25 m to the left, here, 25 m to the right; then these are heard */
  blow(x) { const P = this.puff; if (P) { const q = clip((x + 25) / 50) * 2, i = Math.min(1, q | 0); return 1.35 * (P[i] + (P[i + 1] - P[i]) * (q - i)) ** 2; } let s = 0; for (const f of this.gusts) { const q = (f.s - x * f.side) / f.w; s += f.a * Math.exp(q > 0 ? -q : 5 * q); } return s; }
  render(o, c, n, p) {
    super.render(o, c, n, p); this.puff = p.puff || null; const { sr, R, gusts } = this, dt = n / sr, G = this.air += (p.gust - this.air) * Math.min(1, dt / 0.6); this.far(o[0], o[1], n, 1 - this.hush);
    for (const f of gusts) { f.s += f.u * (0.5 + G) * dt; if (f.s > 70 + 4 * f.w) { f.s = -90 - 150 * R(0, 1) ** 2; f.u = R(4, 8); f.a = R(0.35, 1.35); f.w = R(8, 28); f.side = R(-1, 1); } }
    if (G + this.fast * (p.rush || 0) < 0.004) { for (const q of this.field) q.a = q.b = q.y = q.v = 0; this.ear.fill(0); return; } this.grass(o[0], o[1], n, Math.min(1.6, G + this.fast * (p.rush || 0))); if (p.thorn > 0.01) this.thorns(o[0], o[1], n, G * p.thorn);
  }
  /** The wind, and what she adds to it by driving (p.rush). The harder it blows the brighter the grass rustles; and what it does in your own ears is a flutter below 150 Hz. */
  grass(L, Rt, n, G) {
    const { sr, hay, ear, R } = this; if (G > 1) G = 1 + 0.35 * (G - 1);      // a storm brings rain and thunder, and they need room
    for (const q of this.field) {
      const u = 0.5 + Math.min(2.4, this.blow(q.x)), g = 0.027 * q.g * G * u ** 1.5, t = Math.tan(Math.PI * q.f * (0.7 + 0.3 * Math.min(2.2, u)) / sr), k = 1.25, a1 = 1 / (1 + t * (t + k)), off = R(0, 32767) | 0, dg = (g - q.v) / n, { l, r } = q; let { a, b, y, v } = q;
      for (let i = 0; i < n; i++) { v += dg; const h = (hay[off + i] * v + 1e-18 - (t + k) * a - b) * a1, B = t * h + a, w = t * B + b; a = t * h + B; b = t * B + w; y += (B * k + 0.16 * w - y) * 0.75; L[i] += y * l; Rt[i] += y * r; }
      q.a = a; q.b = b; q.y = y; q.v = g;
    }
    const k = 1 - Math.exp(-TAU * 105 / sr), g = 0.42 * Math.min(1.3, G) ** 1.5 * (0.3 + 0.5 * Math.min(2.2, this.blow(0))) ** 2, e = (g - ear[4]) / n, i0 = R(0, 32767) | 0, i1 = R(0, 32767) | 0; let v = ear[4], [a, b, x, y] = ear; for (let i = 0; i < n; i++) { v += e; a += (hay[i0 + i] * v - a) * k; b += (a - b) * k; x += (hay[i1 + i] * v - x) * k; y += (x - y) * k; L[i] += b; Rt[i] += y; } ear[0] = a; ear[1] = b; ear[2] = x; ear[3] = y; ear[4] = g;
  }
  /** Everything that chirps too far off to tell one from another: cicadas round 8.7 kHz in the heat, crickets round 4.85 at night. */
  far(L, Rt, n, still) {
    const { sr, hay, T, R } = this; for (let m = 0; m < 2; m++) { const q = this.mass[m], g = still * (m ? 0.019 * T[3] : 0.018 * T[1] + 0.007 * T[2]); if (g + q.v < 1e-5) continue; const t = Math.tan(Math.PI * q.f / sr), k = q.k, a1 = 1 / (1 + t * (t + k)), z = q.z, d = (g - q.v) / n;
      for (let h = 0; h < 2; h++) { const O = h ? Rt : L, off = R(0, 32767) | 0; let a = z[2 * h], b = z[2 * h + 1], v = q.v; for (let i = 0; i < n; i++) { v += d; const e = (hay[off + i] * v + 1e-18 - (t + k) * a - b) * a1, B = t * e + a, w = t * B + b; a = t * e + B; b = t * B + w; O[i] += B * k; } z[2 * h] = a; z[2 * h + 1] = b; } q.v = g; }
  }
  /** Whistling thorn, the acacia of the black cotton soil: ants bore holes into its hollow galls, 2 to 3 cm across, and gusts blow across them. A bottle of that size with one or two holes of 2.5 mm sings between 650 and 1500 Hz; each starts at a wind of its own. */
  thorns(L, Rt, n, G) {
    const { sr, hay, R } = this, u = 0.5 + this.blow(4); for (const q of this.gall) { const g = 0.05 * G * clip(1.6 * (u - q.at)) ** 2 * (0.6 + 0.4 * u), f = q.f * (1 + 0.012 * u), d = Math.exp(-Math.PI * f / 34 / sr), a1 = 2 * d * Math.cos(TAU * f / sr), k = 1 - d, e = (g - q.v) / n, off = R(0, 32767) | 0, l = 1 - q.pan, r = 1 + q.pan; let { y, z, v } = q; for (let i = 0; i < n; i++) { v += e; const x = hay[off + i] * v * k + a1 * y - d * d * z; z = y; y = x; L[i] += x * l; Rt[i] += x * r; } q.y = y; q.z = z; q.v = g; }
  }
}
