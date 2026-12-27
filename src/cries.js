/* Who of the convoy raises his voice, and when: whoever guides a truck over a hard place, those who push it, and all of them together when it is done. How they sound: voices/throat.js (men), voices/crowd.js (hands, whistles). din.js asks this once a picture.
 * The rules are measured from the film of such an event: one voice at a time, in bursts (nine calls in nineteen seconds at a bridge at night), and then next to nothing for a minute; everybody at once only when something falls or is won, and then one man claps first and the others join him.
 *   step(p, ear, dt, { v, calls })   p: what hear() says of her (wheels: how deep in the water, how much they slip). v: how fast she goes, m/s. calls: she is in a trial where words steer: nobody else says a word
 *   hears(e, ear)                    one of caravan.news: stuck, free, fall, through, cheer, go
 *   joy(x, z, big), oh(x, z, big)    everybody round that place is glad, or sees it go wrong. big 0..1
 *   what, i                          '' | 'stuck' | 'push' | 'cable': what goes on with truck i, out of caravan.woe() if there are recorded drives, else out of news and jobs
 * Pure arithmetic: tools/test_din.mjs runs it in Node. */
import { ROW, FLAG, MODE, F, SIZE } from './caravan.js'; import { clamp } from './world.js';
const { min, max, abs, hypot, floor } = Math, HEAR = 62, ROUND = 42, NARROW = new Set(['bridge', 'raft', 'split', 'edge', 'needle']);      // HEAR: from so many metres on one no longer hears a guide. ROUND: so far from it people take part in what happens. NARROW: there somebody walks in front of every truck
/** In the melody of which language the men of each team shout: numbers of TONGUE in voices/throat.js, 0 south, 1 north, 2 French, 3 Japanese, 4 east, 5 English, 6 Turkish. */
export const SPEAKS = { USA: 5, GBR: 5, AUS: 5, RSA: 5, SUPPORT: 5, NED: 1, GER: 1, AUT: 1, SUI: 1, BEL: 2, FRA: 2, ITA: 0, ESP: 0, CAN: 0, GRE: 0, ARG: 0, BRA: 0, POR: 0, JPN: 3, POL: 4, RUS: 4, URS: 4, YUG: 4, TUR: 6, MAS: 6 };
export class Cries {
  constructor({ world, caravan, noise, rnd }) { Object.assign(this, { world, caravan, noise, rnd, q: [], at: [0, 0, 0], what: '', i: -1, jobsN: -1, told: -1, left: 0, next: 0, rest: 4, beat: 0, count: 0, sat: 0, went: 0, glad: -9, clock: 0, wet: 0, over: 0, idle: 5, deep: new Float32Array(caravan.n), last: '' }); }
  hush() { this.q.length = 0; this.left = 0; this.what = ''; this.i = this.told = -1; this.sat = 0; }
  /** The two men of truck i: always the same voices, in their own melody. */
  man(i, k = 0) { const K = this.caravan; return { f: 0.52, who: (2 * i + k) % 16, tongue: SPEAKS[K.teams[K.who[i]]] ?? 5 }; }
  /** Somebody at x, z shouts (claps, whistles) so many seconds from now. */
  say(t, name, a, x, z, o) { if (this.q.length < 70) this.q.push({ t, name, a, x, z, o }); }
  /** Everybody within r metres of a place: [x, z, truck, which of its two], those with something to do first, then the crews who stand beside their trucks. */
  round(x, z, r = ROUND) {
    const { caravan: K } = this, { rows, st, n } = K, L = [], near = (a, b) => hypot(a - x, b - z) < r, had = new Set(); for (const j of K.jobs) if (j.x !== undefined && near(j.x, j.z)) { const i = j.from ?? j.truck ?? 0, k = had.has(2 * i) ? 1 : 0; if (had.has(2 * i + k)) continue; had.add(2 * i + k); L.push([j.x, j.z, i, k]); }
    for (let i = 0; i < n && L.length < 26; i++) { const r0 = i * ROW; if (!(rows[r0 + 31] & FLAG.here) || st[i * SIZE + F.mode] !== MODE.stand || !near(rows[r0], rows[r0 + 2])) continue; for (let k = 0; k < 2; k++) if (!had.has(2 * i + k) && !(st[i * SIZE + F.seats] & (1 << k))) L.push([rows[r0] + (k ? 1.6 : -1.6), rows[r0 + 2] + 0.8, i, k]); }
    for (let i = L.length - 1; i > 0; i--) { const j = floor(this.rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L;
  }
  /** It is done. First all of them at once, no two at the same moment; then one man begins to clap, and the others join him; whoever can whistles; and if it was hard they shout hurrah, one who leads and all who answer. */
  joy(x, z, big = 1) {
    const L = this.round(x, z), R = this.rnd, m = L.length; if (!m || this.clock - this.glad < 6) return 0; this.glad = this.clock; const who = (k) => L[k % m], cry = (t, name, a, [u, w, i, k], how) => this.say(t, name, a, u, w, { ...this.man(i, k), how }), n = min(m, 2 + Math.round(7 * big)); this.left = 0; this.rest = max(this.rest, 16);
    for (let k = 0; k < n; k++) cry(0.04 + 0.62 * R() * (k ? 1 : 0), k && R() < 0.35 + 0.35 * big ? 'roar' : 'cheer', (0.40 + 0.28 * R()) * (0.6 + 0.4 * big), who(k)); if (big > 0.5) for (let k = 0; k < 3; k++) cry(0.9 + 1.7 * R(), R() < 0.5 ? 'cheer' : 'roar', 0.40 + 0.2 * R(), who(n + k));      // whoever is late is just as glad
    const c = who(1), claps = (t, n, secs, [u, w]) => this.say(t, 'clap', 0.6 + 0.3 * R(), u, w, { n, secs }); claps(0.7 + 0.4 * R(), 1, 2.2 + 1.8 * big, c); if (m > 2) { claps(1.7 + 0.3 * R(), 2, 2.4, who(2)); if (big > 0.45) { claps(2.1 + 0.3 * R(), 3, 2.5, who(3)); claps(2.4 + 0.4 * R(), 4, 2.2, who(5)); } } if (R() < 0.3 + 0.4 * big) this.say(1.5 + 1.2 * R(), 'whistle', 0.55, ...who(4), { k: 1 + floor(2 * R()) }); cry(2.9 + 0.8 * R(), 'laugh', 0.55, who(6)); if (big > 0.6) cry(3.3 + 0.8 * R(), 'laugh', 0.5, who(7));
    if (big > 0.85 && m > 3) for (let r = 0, t = 4.5 + 0.5 * R(); r < (R() < 0.5 ? 2 : 1); r++, t += 2.35) { cry(t, 'hip', 0.75, c); cry(t + 0.42, 'hip', 0.8, c); for (let k = 0; k < min(m, 9); k++) cry(t + 0.86 + 0.10 * R(), 'hurra', 0.36 + 0.2 * R(), who(k)); } return m;
  }
  /** It goes wrong: a groan through all of them, and as nobody is hurt, some have to laugh. */
  oh(x, z, big = 1) { const L = this.round(x, z), R = this.rnd, n = min(L.length, 2 + Math.round(4 * big)); for (let k = 0; k < n; k++) { const [u, w, i, j] = L[k]; this.say(0.05 + 0.45 * R(), 'groan', (0.5 + 0.3 * R()) * (0.7 + 0.3 * big), u, w, this.man(i, j)); } if (R() < 0.75) for (let k = 0; k < min(L.length, 1 + floor(2.4 * R())); k++) { const [u, w, i, j] = L[(n + k) % L.length]; this.say(1.3 + 0.9 * R(), 'laugh', 0.5 + 0.2 * R(), u, w, this.man(i, j)); } return n; }
  hears(e) {
    const i = e.truck, x = e.x, z = e.z, R = this.rnd; if (e.what === 'stuck') { this.told = i; this.i = i; this.what = 'stuck'; this.left = 0; this.beat = 1.2; this.count = 0; this.oh(x, z, 0.8); } else if (e.what === 'free') { if (this.told === i) { this.told = -1; this.what = ''; } this.joy(x, z, 1); } else if (e.what === 'fall') this.oh(x, z, 1); else if (e.what === 'cheer') this.joy(x, z, clamp(+e.a || 1, 0.3, 1)); else if (e.what === 'through') { if (this.told === i) { this.told = -1; this.what = ''; } this.joy(x, z, 0.35 + 0.2 * R()); }
    else if (e.what === 'go' && !this.roll(i)) { const g = this.guide(i); if (R() < 0.5) this.say(0.1, 'pea', 0.5, g.x, g.z, { long: 0.35 + 0.35 * R() }); this.say(0.9, 'call', 0.6, g.x, g.z, { ...this.man(i, 1), how: 'two' }); }
  }
  roll(i) { const { st, ch } = this.caravan; return !!ch.courses?.[st[i * SIZE + F.course]]?.roll; }
  /** Where the one stands who guides truck i. */
  guide(i) { const { jobs, rows } = this.caravan, j = jobs.find((j) => j.kind === 'guide' && j.truck === i); if (j) return j; const r = i * ROW, a = 2 * Math.atan2(rows[r + 4], rows[r + 6]); return { x: rows[r] + 7 * Math.sin(a) + 2.4 * Math.cos(a), z: rows[r + 2] + 7 * Math.cos(a) - 2.4 * Math.sin(a) }; }
  /** What goes on with the one that is stuck. Looked up anew only when the jobs have changed. */
  trouble() {
    const K = this.caravan; if (K.jobsN === this.jobsN) return; this.jobsN = K.jobsN; const z = K.woe ? K.woe() : null; if (z) { this.i = z.i; this.what = z.what; return; } const j = K.jobs.find((j) => j.kind === 'cable') || K.jobs.find((j) => j.kind === 'push'); if (j) { this.i = j.truck; this.what = j.kind; } else if (this.told >= 0) { this.i = this.told; this.what = 'stuck'; } else { this.i = -1; this.what = ''; }
  }
  step(p, ear, dt, { v = 0, calls = false } = {}) {
    const { caravan: K, q, rnd: R, at } = this, { rows, st, ch, n } = K; this.clock += dt; this.ear = ear; for (let k = q.length; k--;) { const s = q[k]; if ((s.t -= dt) > 0) continue; q[k] = q.at(-1); q.pop(); const far = hypot(s.x - ear.x, s.z - ear.z); if (far > 95) continue; at[0] = s.x; at[1] = this.world.height(s.x, s.z) + 1.6; at[2] = s.z; this.noise(s.name, s.a, at, { far, ...s.o }); }
    this.trouble(); this.rest -= dt; if (calls) { this.left = 0; return; } const i = this.i;
    if (this.what === 'push' && i >= 0 && hypot(rows[i * ROW] - ear.x, rows[i * ROW + 2] - ear.z) < HEAR + 10) this.push(i, dt); else if (this.what === 'cable') this.words(i, dt, 0.3, 9);
    else if (this.what !== 'stuck') { let b = -1, d = HEAR; for (let k = 0; k < n; k++) { const f = k * SIZE, c = st[f + F.course], m = st[f + F.mode]; if (!(rows[k * ROW + 31] & FLAG.here) || !(m === MODE.take || m === MODE.loop || (m === MODE.way && c >= 0 && !ch.courses?.[c]?.roll))) continue; const l = hypot(rows[k * ROW] - ear.x, rows[k * ROW + 2] - ear.z); if (l < d) { d = l; b = k; } } if (b >= 0) this.words(b, dt, this.hard(b), 5); else if (K.task) this.hers(p, ear, dt, v); else this.left = 0; }
    this.fords(p, ear, v);
  }
  /** How hard it is for truck i just now, 0 to 1: it leans, stands, spins, or crosses something narrow. */
  hard(i) { const { rows, st, ch } = this.caravan, r = i * ROW, up = 1 - 2 * (rows[r + 3] ** 2 + rows[r + 5] ** 2), c = ch.courses?.[st[i * SIZE + F.course]]; return max(clamp((0.990 - up) / 0.02, 0, 1), abs(rows[r + 16]) < 0.45 ? 0.8 : 0, clamp(rows[r + 26] * 2, 0, 1), c && NARROW.has(c.id) ? 0.7 : 0); }
  /** One man guides truck i: a burst of calls, most of a second to two and a half apart, some of them twice because the first was not heard; and then he lets him drive. */
  words(i, dt, hard, most) {
    const R = this.rnd; if (this.left <= 0) { if (this.rest > 0 || hard < 0.25) return; this.left = 5 + floor((most - 0.01) * R()); this.next = 0.2 + 0.5 * R(); this.last = ''; } if ((this.next -= dt) > 0) return; const g = this.guide(i), v = abs(this.caravan.rows[i * ROW + 16]), first = !this.last, end = this.left === 1, x = R(); let how = first ? (x < 0.5 ? 'hoi' : 'two') : end ? (v < 0.3 ? 'hup' : 'easy') : x < 0.24 ? 'come' : x < 0.46 ? 'say' : x < 0.62 ? 'easy' : x < 0.80 ? 'two' : x < 0.90 ? 'ola' : 'hup'; const again = !first && !end && this.last !== 'say' && R() < 0.25; if (again) how = this.last;
    this.noise('call', 0.60 + 0.25 * R(), [g.x, this.world.height(g.x, g.z) + 1.6, g.z], { far: hypot(g.x - this.ear.x, g.z - this.ear.z), ...this.man(i, 1), how }); this.last = how; this.left--; this.next = R() < 0.25 ? 0.95 : 1.0 + 1.6 * R(); if (!this.left) this.rest = 24 + 16 * R();
  }
  /** Five men at its tail. One gives the time, long and short; on the short one all of them throw themselves against it. After five times they need a breath, and somebody says something. */
  push(i, dt) {
    if ((this.beat -= dt) > 0) return; const { caravan: K, rnd: R } = this, r = i * ROW, { rows } = K, L = K.jobs.filter((j) => j.kind === 'push' && j.truck === i), a = 2 * Math.atan2(rows[r + 4], rows[r + 6]), at = (k) => { const j = L[k]; if (j?.x !== undefined) return [j.x, j.z, j.from ?? i]; const s = 0.4 * (k - 2); return [rows[r] - 2.6 * Math.sin(a) + s * Math.cos(a), rows[r + 2] - 2.6 * Math.cos(a) - s * Math.sin(a), (i + k) % K.n]; };
    const [x, z, w] = at(0); if (this.count && this.count % 5 === 0) { this.count++; this.beat = 3.0 + R(); this.say(0.4 + 0.5 * R(), 'call', 0.5, x, z, { ...this.man(w), how: 'say' }); if (R() < 0.6) this.say(1.7, 'laugh', 0.5, ...at(3).slice(0, 2), this.man(at(3)[2], 1)); return; } this.count++; this.beat = 1.95 + 0.35 * R(); this.say(0, 'call', 0.75, x, z, { ...this.man(w), how: 'hoo' }); for (let k = 0; k < 5; k++) { const [u, v, m] = at(k); this.say((k ? 0.27 : 0.75) + 0.09 * R(), 'heave', 0.42 + 0.2 * R(), u, v, this.man(m, k & 1)); }
  }
  /** She tries it herself: one of those who watch guides her with his voice as well. When she gets no further they groan, once; and when she moves again they are glad. */
  hers(p, ear, dt, v) {
    const { caravan: K, rnd: R } = this, L = K.jobs.filter((j) => (j.kind === 'watch' || j.kind === 'guide' || j.kind === 'photo') && hypot(j.x - ear.x, j.z - ear.z) < ROUND); if (!L.length) { this.left = 0; return; } let slip = 0; for (const w of p.w || []) slip = max(slip, abs(w.slip || 0)); const still = abs(v) < 0.25; this.sat = still ? this.sat + dt : 0; if (this.sat > 3 && this.sat - dt <= 3) { this.left = 0; this.rest = max(this.rest, 5); this.stood = 1; const j = L[0]; this.oh(j.x, j.z, 0.5); return; }
    if (this.stood && abs(v) > 1) { if ((this.went += dt) > 1.2) { this.stood = this.went = 0; this.joy(L[0].x, L[0].z, 0.35); return; } } else this.went = 0; const hard = still ? 0 : max(abs(v) < 0.9 ? 0.6 : 0, clamp(slip / 4, 0, 1)); if (this.left <= 0) { if (this.rest > 0 || hard < 0.25) return; this.left = 4 + floor(3.9 * R()); this.next = 0.3; this.last = ''; this.mate = L.find((j) => j.kind === 'guide') || L[floor(R() * L.length)]; } if ((this.next -= dt) > 0) return;
    const j = this.mate, x = R(), how = !this.last ? 'hoi' : x < 0.35 ? 'come' : x < 0.55 ? 'two' : x < 0.75 ? 'say' : 'easy', i = j.truck ?? 0; this.noise('call', 0.55 + 0.25 * R(), [j.x, this.world.height(j.x, j.z) + 1.6, j.z], { far: hypot(j.x - ear.x, j.z - ear.z), ...this.man(i, 1), how }); this.last = how; if (!--this.left) this.rest = 22 + 14 * R(); this.next = 1.0 + 1.6 * R();
  }
  /** Whoever drives into deep water at more than a walk throws it up to the roof; and if people stand there they roar, for her as well. Once each time. */
  fords(p, ear, v) {
    const { caravan: K, deep, rnd: R } = this, { rows, n } = K, D = this.wade; if (D) for (let i = 0; i < n; i++) { const was = deep[i], now = D[i]; deep[i] = now; const u = abs(rows[i * ROW + 16]), x = rows[i * ROW], z = rows[i * ROW + 2]; if (was < 0.16 && now >= 0.16 && u > 1.1 && hypot(x - ear.x, z - ear.z) < 80) { this.noise('splash', clamp(u / 4.5, 0.3, 1), [x, rows[i * ROW + 1] - 0.5, z], { far: hypot(x - ear.x, z - ear.z) }); if (u > 2) this.wow(x, z, clamp(u / 5, 0.4, 1)); } }
    let w = 0; for (const q of p.w || []) w += (q.wade || 0) / 4; const was = this.wet; this.wet = w; if (w > 0.22 && was <= 0.22 && abs(v) > 1.6 && this.clock - this.over > 25) { this.over = this.clock; this.wow(ear.x, ear.z, clamp(abs(v) / 6, 0.4, 1)); }
  }
  /** The water goes up, and so do the voices: long ones, one head voice above them, and laughter behind. */
  wow(x, z, big) { const L = this.round(x, z), R = this.rnd, n = min(L.length, 2 + Math.round(5 * big)); if (L.length < 2 || this.clock - this.glad < 6) return; this.glad = this.clock; this.rest = max(this.rest, 8); for (let k = 0; k < n; k++) { const [u, w, i, j] = L[k]; this.say(0.22 + 0.5 * R(), k === 1 ? 'cheer' : 'roar', (0.42 + 0.25 * R()) * (0.6 + 0.4 * big), u, w, { ...this.man(i, j), how: k === 1 ? 'whoo' : k & 1 ? 'aah' : 'ooh' }); } for (let k = 0; k < 2; k++) { const [u, w, i, j] = L[(n + k) % L.length]; this.say(2.2 + R(), 'laugh', 0.55, u, w, this.man(i, j)); } if (R() < 0.6) this.say(1.6, 'clap', 0.7, ...L[0].slice(0, 2), { n: 1, secs: 2.2 }); }
}
