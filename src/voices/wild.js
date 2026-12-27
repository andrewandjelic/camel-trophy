/* The rainforest of Sabah by the hour: gibbons and birds at dawn, barbets and cicadas through the day, frogs when it is wet, the six o'clock cicada at dusk.
 * Two ways of making a sound cover the whole cast: a throat that glides (apes, birds, wings, the file on a cricket's wing) and clicks that ring a body (cicada
 * tymbals, frogs, hornbills). Every animal sits at a place in metres; its level, its side, how much of its top is left and how much of it comes back off the
 * trunks all follow from the distance, so driving past one works by itself. */
export const TAU = Math.PI * 2, clip = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (x) => x * x * (3 - 2 * x), hash = (j, k) => { const x = Math.sin(j * 12.99 + k * 78.23) * 43758.5; return x - Math.floor(x); };

/* Bodies that ring: [Hz, Q, level] three times, then how unevenly the clicks come (0.02: each in step with the ring of the last, so it whistles; 0.4: anyhow, so it hisses).
 * A cicada's belly is an air sac tuned to its tymbals. The first three and SIX follow the spectra of Malaysian cicadas in Gogala & Trilar 2004; minus: two bands that fill the gap between them. */
const CICADA = [[2900, 20, 1, 3850, 10, 0.6, 11500, 3, -0.2, 0.02], [2730, 18, 0.8, 5460, 26, -1, 8190, 26, 0.3, 0.02], [2715, 23, 1, 3500, 12, 0.8, 12500, 3, -0.35, 0.02], [5600, 3, 0.8, 7600, 3, -0.8, 11500, 2, 0.1, 0.4]];
const SIX = [[1905, 7.4, 0.66, 3536, 14, -1, 8220, 22, 0.15, 0.03]], HORN = [[880, 5, 1, 1500, 5, -0.55, 2500, 6, 0.4, 0.05]], FROG = [[920, 6, 1.6, 1850, 6, 0.8, 2900, 5, 0.3, 0.1], [2670, 9, 2.4, 5300, 6, 0.3, 1300, 4, 0.2, 0.05], [2100, 7, 0.9, 740, 5, 0.3, 3500, 6, 0.27, 0.02]];
// barbet phrases, [length, rest, pitch, loudness] a syllable; the scale a shama picks its flute notes from; how fast and how high crickets sing
const TOOK = [[[0.1, 0.56, 1, 1]], [[0.07, 0.1, 0.96, 0.6], [0.16, 0.46, 1.04, 1]], [[0.04, 0.07, 1.06, 0.6], [0.017, 0.008, 1, 0.9], [0.017, 0.008, 1, 1], [0.017, 0.008, 1, 1], [0.024, 0.25, 0.98, 0.8]]], HOLLOW = [880, 690, 1180];
const FLUTE = [1300, 1550, 1740, 1950, 1160, 2310], CHIRP = [4700, 6200, 3900, 5400, 6900, 4300];

/** A row of like notes that changes evenly from the first to the last: how many, length s, rest s, pitch Hz; glide = how far each note slides. */
export const row = (n0, n1, l0, l1, r0, r1, f0, f1, glide, curve = 1, bend = 1, at = 0.2, rel = 0.4) => (s, k, R) => {
  if (!k) s.N = Math.round(R(n0, n1)); const q = s.N > 1 ? (k / (s.N - 1)) ** curve : 0, f = (f0 + (f1 - f0) * q) * R(0.99, 1.01);
  return k < s.N && s.note((l0 + (l1 - l0) * q) * R(0.94, 1.06), f, f * glide, R(0.8, 1), (r0 + (r1 - r0) * q) * R(0.88, 1.14), bend, 0, at, rel);
};

/* The cast. when: how much they feel like singing at [dawn, midday, last light, nightfall, in the wet]. far: metres; near: never closer than this, by the height of its perch or because it falls silent. db: peak level at 1 m. bout: songs before a long rest;
 * rest: seconds between songs, between bouts. ans: chance that `by` (or its own kind) answers, `lag` seconds later at most; pair: from the same tree; rain: sings on in it.
 * h2, h3: harmonics; air: breath. body: this one is clicks, not a throat; ribs: how the clicks differ in turn; top: Hz where a soft throat or skin takes the edge off. song: sings note number k, false when the song is over. */
const CAST = [
  // Bornean gibbon, as measured in Sabah: six to eight long notes that each end in a sudden sweep up, every one shorter and higher, then 8 s of trill at 6 to 10 notes a second that falls away
  { name: 'female', by: 'male', pair: 1, ans: 0.9, lag: 2.5, n: 1, when: [1, 0.04, 0, 0, 0], far: [320, 900], near: 30, db: 26, bout: 1, rest: [45, 45], h2: 0.1, h3: 0.03, air: 0.1,
    song(s, k, R) {
      if (!k) s.N = Math.round(R(56, 88)); const q = (k - 8) / (s.N - 8), l = 0.87 * Math.min(1, 0.77 ** (k - 1)), fall = clip((q - 0.93) / 0.07), top = Math.sin(2.7 * clip(q));
      if (q < 0) return s.note(l, 625 + 9 * k, 915 + 32 * k, 0.5 + 0.05 * k, 0.26 * 0.9 ** k, 21 * l, 0, 0.09 / l, 0.03 / l);
      const per = R(0.96, 1.04) * (0.165 - 0.07 * Math.min(1, 1.7 * q)); return k < s.N && s.note(per * 0.62, 730, 1210 + 140 * top - 340 * fall, (0.8 + 0.2 * top) * (1 - 0.6 * fall), per * 0.38, 1.7, 0, 0.2, 0.25); } },
  // the male: two to nine short rising hoots, alone or right after her
  { name: 'male', n: 2, ans: 0.15, lag: 9, when: [0.8, 0.03, 0, 0, 0], far: [320, 900], near: 30, db: 23, bout: 4, rest: [14, 60], h2: 0.16, h3: 0.05, air: 0.12,
    song(s, k, R) { if (!k) s.N = 2 + Math.floor(-1.6 * Math.log(R(0.02, 1))); return k < s.N && s.note(R(0.12, 0.2), R(690, 760), R(970, 1070), R(0.7, 1), R(0.16, 0.36), 1.8, 0, 0.25, 0.2); } },
  // great argus: "kow-wow" every 6 to 9 s; now and then a minute of falling hoots that turn upward at the end
  { name: 'argus', n: 1, when: [0.6, 0.35, 0.8, 0.6, 0], far: [120, 420], near: 80, db: 15, bout: 6, rest: [7, 150], h2: 0.14, h3: 0.05, air: 0.1,
    song(s, k, R) {
      if (!k) { s.m = R(0, 1) < 0.2 ? 1 : 0; s.N = s.m ? Math.round(R(22, 46)) : 2; } if (k >= s.N) return false;
      if (!s.m) return k ? s.note(0.52, 640, 760, 1, 0, 1, 400, 0.18, 0.5) : s.note(0.28, 1010, 820, 0.7, 0.06, 0.8, 0, 0.15, 0.35);
      const q = k / s.N, up = clip((q - 0.62) / 0.3); return s.note(0.4, 1050 - 300 * up, 640 + 380 * up, 0.8 + 0.2 * up, 1.85 - 0.75 * q + R(-0.08, 0.08), 0.8, 60, 0.12, 0.5); } },
  // barbets: one hollow note from a closed beak, for a minute or two. Each keeps its own pitch and its own time, steady but not a clock (30 ms or so either way), and turns its head as it calls, which comes and goes by several dB
  { name: 'barbet', n: 4, kinds: 3, ans: 0.15, lag: 14, when: [0.45, 1, 0.3, 0, 0], far: [45, 260], near: 30, db: 5, bout: 1, rest: [30, 170], h2: 0.05, h3: 0.03, air: 0.07,
    song(s, k, R) {
      if (!k) { s.N = Math.round(R(40, 150)); s.pace = R(0.92, 1.1); } const T = TOOK[s.m], j = k % T.length, t = T[j], n = (k - j) / T.length, f = HOLLOW[s.m] * t[2], last = j === T.length - 1; if (n >= s.N) return false;
      if (!j) { s.pace += R(-0.012, 0.012); if (!k || R(0, 1) < 0.12) s.face = R(0.35, 1); }
      return s.note(t[0], f * 0.92, f, t[3] * s.face * Math.min(1, 0.3 + n * 0.12) * R(0.9, 1), t[1] * (last ? s.pace * R(0.95, 1.05) + (R(0, 1) < 0.03 ? 1.4 : 0) : 1), 0.3, 0, 0.12, 0.7); } },
  // songbirds: 0 shama, slow flute phrases it repeats two to five times; 1, 2 bulbuls, a quick tumbling handful; 3 tailorbird, one dry rattle over and over; 4 spiderhunter chips
  { name: 'songbird', n: 5, kinds: 5, when: [1, 0.22, 0.5, 0, 0], far: [28, 130], near: 18, db: -1, bout: 6, rest: [5, 34], h2: 0.07, h3: 0.03, air: 0.12,
    song(s, k, R) {
      const m = s.m, id = s.id + (s.songs / 3 | 0) * 7, a = hash(id, k), b = hash(id, k + 40), c = hash(id, k + 80); if (!k) s.N = m === 0 ? 5 + Math.floor(5 * hash(id, 99)) : m < 3 ? Math.round(R(5, 12)) : m === 3 ? 6 * Math.round(R(6, 20)) : Math.round(R(7, 18)); if (k >= s.N) return false;
      if (m === 0) { const f = FLUTE[a * 6 | 0]; return k > s.N - 3 && b > 0.4 ? s.note(0.05, 2700 + 500 * a, 2300, 0.5, 0.02) : s.note(0.09 + 0.2 * b, f, f * (0.86 + 0.32 * c), 0.6 + 0.4 * c, 0.03 + 0.07 * c, 1.4, 420 * (b - 0.5), 0.25, 0.4); }
      if (m < 3) return s.note(0.045 + 0.04 * b, 1950 + 1100 * a + 40 * k, 1950 + 1100 * c + 40 * k, 0.6 + 0.4 * b, 0.018 + 0.03 * c, 1, 500 * (b - 0.5), 0.2, 0.35);
      if (m === 3) return s.note(0.02, 3700 - 120 * (k % 6), 3000, R(0.6, 0.8), k % 6 === 5 ? R(0.15, 0.2) : R(0.01, 0.014), 1, 0, 0.2, 0.4);
      return s.note(0.045, 5200, 4100, R(0.7, 1), R(0.11, 0.14), 0.6, 0, 0.15, 0.6); } },
  // ground babbler: a few low hollow hoots, slowing
  { name: 'babbler', n: 2, ans: 0.35, lag: 4, when: [0.9, 0.3, 0.4, 0, 0], far: [35, 120], near: 20, db: 2, bout: 5, rest: [9, 60], h2: 0.05, h3: 0.02, air: 0.12, song: row(5, 9, 0.12, 0.13, 0.08, 0.15, 1040, 980, 0.93, 1, 1, 0.25, 0.5) },
  // black-crowned pitta: one long whistle that swells and rises, then stops dead
  { name: 'pitta', n: 1, when: [0.8, 0.12, 0.6, 0.1, 0], far: [60, 180], near: 40, db: 9, bout: 6, rest: [10, 90], h2: 0.04, h3: 0.01, air: 0.13, song: row(1, 1, 2.4, 2.4, 0, 0, 1420, 1420, 1.19, 1, 1.5, 0.92, 0.02) },
  // black-and-yellow broadbill: coos that gather speed for 10 s and rise, and stop dead
  { name: 'broadbill', n: 1, when: [0.8, 0.2, 0.1, 0, 0], far: [60, 200], near: 55, db: 9, bout: 1, rest: [70, 100], h2: 0.08, h3: 0.03, air: 0.1, song: row(66, 84, 0.13, 0.05, 0.3, 0.035, 1250, 2100, 0.8, 0.5, 1, 0.15, 0.45) },
  // cuckoo: whistles that quicken and sink
  { name: 'cuckoo', n: 1, when: [0.5, 0.3, 0.7, 0.2, 0.1], far: [90, 280], near: 70, db: 14, bout: 4, rest: [7, 90], h2: 0.04, h3: 0.01, air: 0.09, song: row(8, 13, 0.18, 0.06, 0.16, 0.03, 2150, 1700, 1.05, 0.8, 1, 0.2, 0.4) },
  // rhinoceros hornbill: "ger-ronk", harsh and nasal, he and she in turn, half a dozen times; then they go, 2.5 kg of bird at not quite four strokes a second, and each stroke lets the air through with a whoosh
  { name: 'hornbill', by: 'hornbill', pair: 1, ans: 0.82, lag: 0.4, n: 2, when: [0.6, 0.4, 0.4, 0, 0], far: [70, 240], near: 60, db: 10, bout: 1, rest: [150, 190], air: 0.12, top: 8000, body: HORN, ribs: [1, 0.55], after: 'wings',
    song(s, k, R) { const f = s.i ? 480 : 415; return k < 2 && (k ? s.note(R(0.26, 0.34), f * 1.1, f * 0.94, 1, 0.05, 1, 25, 0.12, 0.45) : s.note(0.1, f * 0.82, f, 0.6, 0.02, 1, 0, 0.2, 0.3)); } },
  { name: 'wings', n: 1, when: [0, 0, 0, 0, 0], far: [70, 110], near: 26, db: -3, bout: 1, rest: [400, 400], tone: 0, air: 1, wide: 420, fly: 13, song(s, k, R) { const f = R(0.94, 1.06); return k < 32 && s.note(0.16 * f, 420, 520, 1, R(0, 1) < 0.16 ? R(0.5, 1.3) : 0.11 * f, 1, 480, 0.4, 0.55); } },
  // day cicadas. Two tymbals buckle by turns, 500 to 600 clicks a second, five rings of the belly to a click. They start up, swell and stop
  { name: 'cicada', n: 7, ans: 0.35, lag: 5, when: [0.06, 1, 0.12, 0, 0], far: [35, 240], near: 32, db: 3, bout: 3, rest: [20, 60], air: 0, body: CICADA, ribs: [1, 0.8, 0.92, 0.66],
    song(s, k, R) {
      const m = s.m, c = s.body[0] / 5, j = k % 3, n = (k - j) / 3; if (!k) { s.N = Math.round(R(18, 44)); s.pace = R(0.28, 0.6); s.vib = m ? 0 : 0.006; }
      if (m === 0) return n < s.N ? s.note(j === 2 ? s.pace * R(0.9, 1.1) : j ? 0.018 : R(0.05, 0.075), c, c, (0.2 + 0.8 * clip(2 * n / s.N)) * (j === 1 ? 0.6 : 1), 0.033 * R(0.8, 1.2), 1, 0, 0.1, 0.1) : k === 3 * s.N && s.note(2.5, c, c * 0.985, 1, 0, 1, 0, 0.01, 0.9); // short stroke, tick, long stroke
      if (m === 1) { const q = (k - 4) / s.N; s.rough = q < 0 ? 0.3 : 0.02; return q < 0 ? s.note(0.65, c, c, 0.7, 0.04, 1, 0, 0.05, 0.05) : q < 1 && s.note(R(0.2, 0.6), c, c, (0.2 + 0.8 * clip(1.5 * q)) * R(0.6, 1), 0, 1, 0, 0.9, k === s.N + 3 ? 0.5 : 0); } // four strokes, then ten seconds or so that swell and flicker
      if (m === 2) return !k ? s.note(1.2, 24, 45, 1.4, 0, 1, 0, 0.95, 0) : k > 2 * s.N ? k === 2 * s.N + 1 && s.note(2.1, c, c * 0.99, 0.8, 0, 1, 0, 0.01, 0.6) : k % 2 ? s.note(R(0.2, 0.27), c, c, 1, 0, 1, 0, 0.12, 0) : s.note(R(0.15, 0.2), 46, 62, 1.8, 0, 1, 0, 0.05, 0); // flips between rattle and whistle
      const i = k % 41; return k < 41 * (1 + s.N % 3) && (i < 40 ? s.note(0.058, 430, 430, R(0.6, 0.8), R(0.036, 0.05), 1, 0, 0.1, 0.2) : s.note(R(3, 5.5), 430, 430, 1, 0.05, 1, 0, 0.1, 0.05)); // ten dry strokes a second, then a long sizzle
    } },
  // the six o'clock cicada: 770 clicks a second from a body the size of a thumb. A trumpet blast that swells for 4 s, then 15 s of sawing at 5 strokes a second, dying away
  { name: 'six', n: 5, ans: 0.7, lag: 6, when: [0, 0, 0, 1, 0], far: [28, 220], near: 28, db: 9, bout: 4, rest: [10, 26], air: 0, body: SIX, ribs: [1, 0.9, 0.96, 0.84, 0.97, 0.87, 0.93, 0.82],
    song(s, k, R) { if (!k) { s.N = Math.round(R(60, 84)); return s.note(R(3.4, 4.6), 735, 772, 1, 0.07, 0.4, 0, 0.75, 0.02); } const q = k / s.N; return q < 1 && s.note(0.1, 772, 766, 0.9 * Math.exp(-3.4 * q * q), (0.09 + 0.03 * q) * R(0.92, 1.08), 1, 0, 0.12, 0.35); } },
  // crickets, one pure note per wing stroke: 0, 3 trill; 1, 4 chirp; 2, 5 single tinks
  { name: 'cricket', n: 6, kinds: 3, ans: 0.2, lag: 5, when: [0.25, 0, 0.6, 1, 0], far: [9, 60], near: 6, db: -13, bout: 9, rest: [2.5, 14], h2: 0.03, h3: 0, air: 0.1,
    song(s, k, R) {
      const m = s.m, f = CHIRP[s.i]; if (!k) { s.N = Math.round(m === 0 ? R(150, 900) : m === 1 ? 4 * R(12, 50) : R(12, 40)); s.pace = R(0.9, 1.1); } if (k >= s.N) return false;
      return s.note(m === 2 ? 0.04 : 0.015, f * 1.012, f * 0.985, (m === 1 ? 0.7 + 0.1 * (k % 4) : 0.9) * Math.min(1, 0.25 + 0.06 * k) * R(0.85, 1), (m === 0 ? 0.0075 : m === 1 ? (k % 4 === 3 ? R(0.36, 0.42) : 0.013) : R(0.5, 0.62)) * s.pace * R(0.92, 1.08), 1, 0, 0.3, 0.5); } },
  // frogs: 0 a croak of slow pulses; 1 a litter frog's ticking, 6 notes a second of 3 or 4 pulses; 2 the horned frog's single honk. One starts and others fall in
  { name: 'frog', n: 7, ans: 0.55, lag: 1.4, when: [0.1, 0, 0.4, 0.6, 0.9], rain: 1, far: [12, 90], near: 8, db: -9, bout: 5, rest: [3.5, 22], air: 0.03, top: 4500, body: FROG, ribs: [1, 0.85],
    song(s, k, R) {
      const m = s.m; if (!k) s.N = m === 0 ? Math.round(R(1, 4)) : m === 1 ? Math.round(R(9, 60)) : 1; if (k >= s.N) return false;
      return m === 0 ? s.note(R(0.2, 0.27), 92, 128, 1, R(0.12, 0.3), 1, 0, 0.25, 0.25) : m === 1 ? s.note(0.029, 128, 128, 0.8, 0.137 * R(0.96, 1.04), 1, 0, 0.1, 0.1) : s.note(0.17, 690, 715, 1, 0, 1, 20, 0.08, 0.6); } },
];

export class Animal {
  constructor(sp, i, sr, R) {
    this.sp = sp; this.i = i; this.sr = sr; this.on = false; this.over = false; this.stay = false; this.songs = 0; this.wait = R(sp.fly ? 0.1 : -0.5, 0.8) * sp.rest[1]; this.face = 1; this.others = this.after = null;
    this.body = sp.body ? sp.body[i % sp.body.length] : null; this.m = i % (sp.kinds || (sp.body || '1').length); this.rough = this.body ? this.body[9] : 0; this.vib = 0; this.lv = 10 ** (sp.db / 20); this.id = 0; this.N = 1; this.k = 0; this.pace = 1; // its kind, its song
    this.x = this.y = this.vx = this.vy = 0; this.d = 100; this.tune = 1; this.calm = 0; this.w1 = this.wob = 0; this.L = this.Rt = this.sL = this.sR = 0; this.lp = 1; // its place, and how it sounds from here
    this.left = 0; this.rest = 0; this.u = 0; this.du = 0; this.f0 = 0; this.f1 = 0; this.a = 0; this.bend = 1; this.bow = 0; this.at = 0.1; this.rel = 0.1; this.g0 = 0; // the note
    this.f = 0; this.g = 0; this.ph = 0; this.lfo = 0; this.nz = 0; this.z1 = 0; this.z2 = 0; this.e = 0; this.x1 = 0; this.x2 = 0; this.rib = 0; this.th = 1; this.r = new Float64Array(6); this.z = (R(0, 1) * 4294967296) | 0; // the sound
    this.kn = 1 - Math.exp(-TAU * (sp.wide || 220) / sr); this.nn = Math.sqrt(3 * (2 - this.kn) / this.kn);
  }
  place(R) { const a = this.sp.far[0], b = this.sp.far[1], d = a * (b / a) ** R(0, 1), t = R(0, TAU); this.x = d * Math.cos(t); this.y = d * Math.sin(t); this.tune = R(0.95, 1.06); this.id = R(0, 99) | 0; this.songs = 0; }
  start(R) {
    if (!this.stay && (!this.songs || this.d > 1.5 * this.sp.far[1])) this.place(R); this.stay = false; this.on = true; this.over = false; this.k = 0; this.left = this.rest = 0; this.g = this.z1 = this.z2 = 0; this.r.fill(0);
    if (this.sp.fly) { const s = R(0, 1) < 0.5 ? -1 : 1; this.vx = s * R(3, 6); this.vy = -Math.sign(this.y || 1) * this.sp.fly; } // over the track and away
  }
  /** One note: pitch runs f0 to f1, a fifth of the way evenly and the rest along u^bend, with a bow in it; loudness rises over `at` and falls over `rel` of its length (rel 0: runs on into the next). */
  note(len, f0, f1, a, rest = 0, bend = 1, bow = 0, at = 0.15, rel = 0.3) {
    this.left = Math.max(1, Math.round(len * this.sr)); this.u = 0; this.du = 1 / this.left; const t = this.tune; this.f = this.f0 = f0 * t; this.f1 = f1 * t; this.bow = bow * t; this.a = a; this.g0 = this.g; this.rest = rest; this.bend = bend; this.at = at; this.rel = rel; return true;
  }
  /** What comes after this note: its rest, then the song's next note; when the song is over, a moment to ring out. False when done. */
  next(R) {
    if (this.rest > 0) { this.left = Math.ceil(this.rest * this.sr); this.rest = 0; this.a = 0; this.g0 = 0; return true; }
    if (!this.over && this.sp.song(this, this.k++, R)) return true;
    this.a = this.g0 = 0; this.left = 0.06 * this.sr | 0; this.on = !this.over; this.over = true; return this.on;
  }
  /** Where it is now, and so how it sounds from here: spreading, leaves, moving air between, and more and more of it off the trunks. */
  hear(dt, v, R) {
    this.x += (this.vx - v) * dt; this.y += this.vy * dt; const d = this.d = Math.hypot(this.x, this.y, this.sp.near), k = Math.min(1, dt * 9); this.w1 += (R(-22, 22) - this.w1) * k; this.wob += (this.w1 - this.wob) * k; // wob: a slow wander of about +-1
    const g = this.lv * this.calm / d * Math.exp(-d / 350 + 0.4 * this.wob * Math.min(1, 0.25 + d / 500)), a = (this.y / d * 0.8 + 1) * TAU / 8, w = 0.35 * Math.sqrt(d / 50); this.L = g * Math.cos(a); this.Rt = g * Math.sin(a);
    this.sL = w * (this.L * 0.7 + this.Rt * 0.3); this.sR = w * (this.Rt * 0.7 + this.L * 0.3); this.lp = 1 - Math.exp(-TAU * (this.sp.top || 20000) / (1 + d / 50) / this.sr);
  }
  sing(n, oL, oR, sL, sR, R) {
    const { sr, sp, lp, L, Rt, sL: tL, sR: tR, kn, nn, r } = this, B = this.body, air = sp.air * nn, tone = sp.tone ?? 1, h2 = sp.h2 || 0, h3 = sp.h3 || 0; let { z, nz, z1, z2, ph } = this;
    for (let i = 0; i < n;) {
      if (this.left <= 0 && !this.next(R)) break;
      const m = Math.min(32, this.left, n - i), end = i + m; this.left -= m; let lf = 0.0015 * this.wob; if (this.vib) { this.lfo += 5.5 * m / sr; lf += this.vib * Math.sin(TAU * this.lfo); }
      if (this.a > 0) this.u = Math.min(1, this.u + this.du * m); const u = this.u, up = ease(Math.min(1, u / this.at)), dn = this.rel > 0 ? ease(Math.min(1, (1 - u) / this.rel)) : 1;
      const g1 = this.a > 0 ? (this.g0 + (this.a - this.g0) * up) * dn : 0, f1 = this.a > 0 ? (this.f0 + (this.f1 - this.f0) * (0.2 * u + 0.8 * u ** this.bend) + this.bow * 4 * u * (1 - u)) * (1 + lf) : this.f;
      const dg = (g1 - this.g) / m, df = (f1 - this.f) / m / sr; let g = this.g, f = this.f / sr; this.g = g1; this.f = f1;
      if (g === 0 && g1 === 0 && Math.abs(z2) + Math.abs(r[1]) + Math.abs(r[3]) + Math.abs(r[5]) < 1e-5) { r.fill(0); z1 = z2 = 0; i = end; continue; }
      if (!B) for (; i < end; i++) {                                           // a throat: one tone with two harmonics, breath as noise round the pitch
        g += dg; f += df; z = (Math.imul(z, 1664525) + 1013904223) | 0; nz += (z / 2147483648 - nz) * kn; ph += f * (1 + 0.0035 * nn * nz); if (ph >= 1) ph -= 1;
        const q = Math.sin(TAU * ph), y = g * (q * (tone + air * nz) + tone * (h2 * (1 - 2 * q * q) + h3 * q * (3 - 4 * q * q)));
        z1 += (y - z1) * lp; z2 += (z1 - z2) * lp; oL[i] += z2 * L; oR[i] += z2 * Rt; sL[i] += z2 * tL; sR[i] += z2 * tR;
      } else {                                                                 // clicks: each kicks three resonances, which ring on into the next click
        const t = this.tune * (1 + lf), w0 = TAU * B[0] * t / sr, w1 = TAU * B[3] * t / sr, w2 = TAU * B[6] * t / sr, r0 = Math.exp(-w0 / 2 / B[1]), r1 = Math.exp(-w1 / 2 / B[4]), r2 = Math.exp(-w2 / 2 / B[7]);
        const a0 = 2 * r0 * Math.cos(w0), a1 = 2 * r1 * Math.cos(w1), a2 = 2 * r2 * Math.cos(w2), b0 = r0 * r0, b1 = r1 * r1, b2 = r2 * r2, k0 = B[2] / 2, k1 = B[5] / 2, k2 = B[8] / 2, ribs = sp.ribs, N = ribs.length, rough = this.rough, sw = 0.01 * this.wob; // sw: the two tymbals never quite keep step
        let p0 = r[0], q0 = r[1], p1 = r[2], q1 = r[3], p2 = r[4], q2 = r[5], { e, x1, x2, rib, th } = this;
        for (; i < end; i++) {
          g += dg; f += df; z = (Math.imul(z, 1664525) + 1013904223) | 0; const w = z / 2147483648; let x = e + w * g * sp.air; e = 0; ph += f * (1 + rough * w);
          if (ph >= th) { ph -= th; if (++rib >= N) rib = 0; th = rib & 1 ? 1 + sw : 1 - sw; const late = Math.min(1, ph / f), c = g * ribs[rib] * (1 + 0.12 * w); x += c * late; e = c * (1 - late); } // the click falls between two samples
          const d = x - x2; x2 = x1; x1 = x; let y = k0 * d + a0 * p0 - b0 * q0; q0 = p0; p0 = y; let v = k1 * d + a1 * p1 - b1 * q1; q1 = p1; p1 = v; y += v; v = k2 * d + a2 * p2 - b2 * q2; q2 = p2; p2 = v; y += v;
          z1 += (y - z1) * lp; z2 += (z1 - z2) * lp; oL[i] += z2 * L; oR[i] += z2 * Rt; sL[i] += z2 * tL; sR[i] += z2 * tR;
        }
        r[0] = p0; r[1] = q0; r[2] = p1; r[3] = q1; r[4] = p2; r[5] = q2; this.e = e; this.x1 = x1; this.x2 = x2; this.rib = rib; this.th = th;
      }
    }
    this.z = z; this.nz = nz; this.z1 = z1; this.z2 = z2; this.ph = ph;
  }
}

/** What the trunks send back: eight delays feeding each other. A trunk is about as wide as a 1 kHz wave is long, so there the tail lasts longest (1.3 s); leaves and
 *  wet air eat the top (0.4 s at 4 kHz), and long waves go round the trunks without noticing them. Nothing in a forest stands quite still, so the paths wander by a
 *  hand's breadth: that keeps the tail from ringing on notes of its own. */
class Trunks {
  constructor(sr) {
    const ms = [17.3, 24.1, 31.3, 38.9, 46.7, 55.3, 63.7, 72.1], ap = [1.9, 5.3, 11.9, 2.3, 6.1, 10.7], F = (a, f) => Float64Array.from(a, f); this.size = 1 << Math.ceil(Math.log2(sr * 0.078)); this.b = new Float32Array(8 * this.size); this.w = 0; this.awake = 0;
    this.len = F(ms, (t) => t * sr / 1000); this.v = F(ms, (t, j) => (j & 1 ? -1 : 1) * (0.7 + 0.09 * j) * 120 / sr); this.off = new Float64Array(8); this.g = F(ms, (t) => 10 ** (-3 * t / 1650)); this.k = F(ms, (t) => 1 - Math.exp(-TAU * 2900 * Math.sqrt(48 / t) / sr));
    this.lp = new Float64Array(8); this.y = new Float64Array(8); this.as = 1 << Math.ceil(Math.log2(sr * 0.0125)); this.a = new Float32Array(6 * this.as); this.an = Int32Array.from(ap, (t) => Math.round(t * sr / 1000)); this.h = new Float64Array(2); this.kh = 1 - Math.exp(-TAU * 280 / sr);
  }
  run(n, iL, iR, oL, oR) {
    const { b, len, off, v, g, k, lp, y, an, a, as, h, kh, size } = this, M = size - 1, A = as - 1; let w = this.w; for (let j = 0; j < 8; j++) if (off[j] * v[j] > 0 && Math.abs(off[j]) > 40) v[j] = -v[j];
    for (let i = 0; i < n; i++, w++) {
      let l = iL[i], r = iR[i], s = 0; h[0] += (l - h[0]) * kh; h[1] += (r - h[1]) * kh; l -= h[0]; r -= h[1];
      for (let j = 0; j < 3; j++) { const p = a[j * as + ((w - an[j]) & A)], q = l - 0.62 * p; a[j * as + (w & A)] = q; l = p + 0.62 * q; }
      for (let j = 3; j < 6; j++) { const p = a[j * as + ((w - an[j]) & A)], q = r - 0.62 * p; a[j * as + (w & A)] = q; r = p + 0.62 * q; }
      for (let j = 0; j < 8; j++) { const t = len[j] + (off[j] += v[j]), t0 = t | 0, o = j * size, p = b[o + ((w - t0) & M)]; lp[j] += (p + (b[o + ((w - t0 - 1) & M)] - p) * (t - t0) - lp[j]) * k[j]; s += y[j] = lp[j] * g[j]; }
      s *= 0.25; oL[i] += 0.45 * (l + y[0] - y[2] + y[4] - y[6]); oR[i] += 0.45 * (r + y[1] - y[3] + y[5] - y[7]);
      for (let j = 0; j < 8; j++) b[j * size + (w & M)] = y[j] - s + (j & 1 ? r : l);
    }
    this.w = w & 0xffffff;
  }
  rest() { this.b.fill(0); this.a.fill(0); this.lp.fill(0); this.h.fill(0); }
}

export default class Wild {
  /** cast, Kind: other animals, and another air between them and you (plains.js). */
  constructor(sr, rnd, cast = CAST, Kind = Animal) {
    this.sr = sr; const R = this.R = (a, b) => a + (b - a) * rnd(); this.all = cast.flatMap((sp) => Array.from({ length: sp.n }, (_, i) => new Kind(sp, i, sr, R))); const of = (k) => this.all.filter((a) => a.sp.name === k);
    for (const a of this.all) { a.others = of(a.sp.by || a.sp.name).filter((b) => b !== a); a.after = of(a.sp.after || ''); }
    this.T = new Float64Array(5); this.fear = 0; this.old = false; this.trunks = new Trunks(sr); this.sL = new Float32Array(128); this.sRt = new Float32Array(128);
  }
  /** How much of each kind of hour it is; gives back how hard the rain hushes them. p.hush: rain is on its way and the cicadas know it: they stop one after the other, 0 to 1 of them. */
  mood(p, T) {
    const h = p.hour < 5.2 ? p.hour + 24 : p.hour, dawn = clip((8.7 - h) / 1.1), dusk = clip((h - 17.1) / 0.8), rain = clip(p.rain / 0.35);
    T[0] = dawn; T[1] = (1 - dawn - dusk) * p.day; T[2] = dusk * clip((18.6 - h) / 0.5); T[3] = clip((h - 17.6) / 0.35); T[4] = Math.max(rain, clip((p.wet - 0.5) * 3)); return rain;
  }
  render(o, c, n, p) {
    const { T, R, all, trunks, sL, sRt } = this, dt = n / this.sr, rain = this.mood(p, T), first = !this.old; let live = 0; this.old = true;
    const din = p.on * (0.1 + 0.9 * Math.max(p.throttle, Math.abs(p.load))) * clip(p.rpm / 2600) * clip(p.mid.g); this.fear += (din - this.fear) * dt / (din > this.fear ? 3 : p.rest ? 5 : 15); // the truck at work: quick to hush, slow to forget, though not that slow while a menu is open
    for (let j = 0; j < all.length; j++) {
      const a = all[j], sp = a.sp; let want = 0; for (let q = 0; q < 5; q++) want += sp.when[q] * T[q]; if (!sp.rain) want *= 1 - rain; const hush = p.hush > 0 && sp.name === 'cicada' && p.hush > (a.i + 0.3) / sp.n; if (hush) want = 0; const shy = this.fear * clip(1.3 - a.d / 160);
      if (sp.fly) want = 1 - rain; a.calm += (clip(want * 5) * (1 - 0.8 * shy) - a.calm) * (first ? 1 : Math.min(1, dt / (hush ? 0.35 : 1.5))); if (a.calm < 1e-4) { a.calm = 0; if (a.on) { a.on = false; this.done(a); } }
      if (!a.on) { if ((a.wait -= dt) > 0) continue; if (!a.stay && R(0, 1) > want * (1 - shy)) { a.wait = sp.rest[1] * R(0.1, 0.6); continue; } a.start(R); if (first) for (let q = R(0, 40); q > 0 && a.next(R); q--); } // the forest was singing before you came: some are in the middle of a song
      if (!live++) { sL.fill(0); sRt.fill(0); } a.hear(dt, p.v, R); a.sing(n, o[0], o[1], sL, sRt, R); if (!a.on) this.done(a);
    }
    if (live) trunks.awake = 2.6; else if (trunks.awake > 0) { sL.fill(0); sRt.fill(0); if ((trunks.awake -= dt) <= 0) trunks.rest(); }
    if (trunks.awake > 0) trunks.run(n, sL, sRt, o[0], o[1]);
  }
  /** A song has ended: when to sing again, and who answers. Gaps are mostly short and now and then very long, as chance makes them. */
  done(a) {
    const { R } = this, sp = a.sp, gap = 0.35 - 0.65 * Math.log(1 - R(0, 0.98)); a.vx = a.vy = 0; a.songs++; if (a.songs < sp.bout * R(0.4, 1.6)) a.wait = sp.rest[0] * (0.5 - 0.6 * Math.log(1 - R(0, 0.95))); else { a.songs = 0; a.wait = sp.rest[1] * gap; }
    const who = R(0, 1) < (sp.ans || 0) ? a.others : a.after, b = who[Math.floor(R(0, who.length))]; if (!b || b.on) return;
    b.wait = Math.min(b.wait, who === a.others ? sp.lag * R(0.15, 1) : R(1, 3)); if (sp.pair) { b.x = a.x; b.y = a.y; b.stay = true; }
  }
}
