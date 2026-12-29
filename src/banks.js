/* Two trials of 1986 that are made of nothing but ground (gulf.js): the red hill that the rains have torn open, near the beginning, and the last creek before Darwin with its high banks, near the end. The first teaches where her wheels are; the second asks for everything one has learned since (docs/1986.md). */
import { clamp, smooth } from './world.js'; import { metre, place, RUTS, rutAt, GULCH, CRACKS, GAPS, crack, rift } from './gulf.js'; import './porter.js'; const { abs, max, min, round } = Math, JUMP = 3.9;      // JUMP: whoever crosses a crack faster than that, m/s, leaves a tyre on its far edge
/** How many of her front and of her rear wheels hang in a crack. */
export const sunk = (T, W, o = [0, 0]) => { let f = 0, r = 0; T.wheel.forEach((w, i) => { const x = w.c[0], d = -w.c[2]; if (x < 1288 || x > 1390 || W.split[W.cell(x, d)] < 90 || w.c[1] - T.S.R > max(W.gridH(x - 1.1, d), W.gridH(x + 1.1, d)) - 0.24) return; if (i < 2) f++; else r++; }); o[0] = f; o[1] = r; return o; }, HUNG = [0, 0];      // HUNG: the same two numbers again and again, for every step of the physics
/** Help in secret (docs/DESIGN.md, rule 5) for whoever has dropped a wheel into a crack at walking pace: she leans as far as a crack is deep, but does not fall over for it, and the right pedal gets her out: back when it is a front wheel, on when it is a rear one. Asked in every step of the physics. LEAN: radians that are left to her. PUSH: N. HOLD: s for which it goes on when the wheel is up, for at the very lip the edge still throws her back. All three by trying: without them a front wheel came out in 11 of 24 tries, with them in 22, and nobody went over but once. */
const LEAN = 0.26, PUSH = 12000, HOLD = 1.2; export function lift(T, W, dt, n = sunk(T, W, HUNG)) {
  if (n[0] + n[1]) { T.hung = HOLD; T.hangs = n[0] ? -1 : 1; } else if (T.hung > 0) T.hung -= dt; else return; if (abs(T.speed) > 4 || T.up < 0.4) return;
  const R = T.R, a = Math.asin(clamp(R[3], -1, 1)), w = T.om[0] * R[2] + T.om[1] * R[5] + T.om[2] * R[8], over = max(0, abs(a) - LEAN) * Math.sign(a), F = over ? clamp(60000 * over + 9000 * w, -26000, 26000) : 0, E = (T.extra ||= []); if (F) E.push({ f: [0, -F, 0], r: [0.8, 0, 0] }, { f: [0, F, 0], r: [-0.8, 0, 0] });
  const e = T.hangs, k = T.input.throttle > 0.15 && !(T.shiftT > 0) && Math.sign(T.gear) === e && !(n[0] && n[1]) ? smooth(1.4, 0.5, abs(T.speed)) : 0; if (k > 0) { const l = Math.hypot(R[2], R[8]) || 1; E.push({ f: [e * PUSH * k * R[2] / l, 0.9 * PUSH * k, e * PUSH * k * R[8] / l], r: [0, -0.4, e < 0 ? T.S.zF : T.S.zR] }); }
}
export const HILL = {
  id: 'hill', n: 1, name: 'The torn hill', at: 'the torn hill', par: 48, gate: 119, wide: 6, lift: 100, to: 246, board: -4.6,
  brief: 'The rains have eaten the road. Keep the gully between your wheels, up and down the other side. Whoever drops one in climbs out crooked.',
  points: (t) => clamp(60 + 40 * clamp((110 - t.t) / (110 - HILL.par), 0, 1) - 8 * t.drops, 10, 100),
  begin(tour, r) { r.rest = r.top = r.hush = 0; tour.S.task.drops = 0; },
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2]; if (s > this.to && T.up > 0.5) return 'over'; if (s < this.gate - 14 || abs(d - place(metre(s, d)).d) > 26) return 'off';
    r.rest -= dt; const in_ = T.wheel.filter((w) => w.contact && W.bil(W.h0, w.c[0], -w.c[2]) < this.rim(W, w.c[0], -w.c[2]) - 0.17).length; if (in_ && r.rest < 0) { S.task.drops++; r.rest = 4.5; tour.say(S.task.drops === 1 ? 'A wheel is in! Keep the gully between them.' : in_ > 1 ? 'One side in the gully. Low range, and steer her up out of it.' : 'In again. More to the side.', 3); } if (in_) r.rest = max(r.rest, 1.6); else this.warns(tour, r, dt, s);
  },
  /** Before a wheel is in: a metre and a half ahead of her front wheels, how much ground is left between the one that is nearer to it and the edge. Her own load hides that piece of the gully from whoever drives. */
  warns(tour, r, dt, s) {
    const T = tour.truck, q = RUTS[s < 190 ? 0 : 1], v = T.speed; r.hush = (r.hush || 0) - dt; if (s > 186 && s < 199 && !r.top) { r.top = 1; r.hush = 2; tour.say('And down. The gully swings to the left first.', 3); } if (r.hush > 0 || r.rest > 0 || v < 0.4) return; const p = T.point([0, 0, T.S.zF + 0.6 + 0.35 * v]), x = p[0], d = -p[2]; if (x < q[0] + 1 || x > q[1] - 3) return;
    const off = d - place(metre(x, d)).d - rutAt(x), room = 0.74 - q[2] - abs(off); if (room > 0.12 || abs(off) > 1.3) return; r.hush = 2.4; tour.call(`${room < -0.1 ? '' : 'A little '}${off > 0 ? 'right' : 'left'}.`.replace(/^./, (c) => c.toUpperCase()), 1.6);
  },
  /** How high the road would be there without its gully. */
  rim(W, s, d) { const q = RUTS[s < 190 ? 0 : 1]; if (s < q[0] || s > q[1]) return -1e9; const u = metre(s, d), p = place(u, rutAt(s) + 1.15), k = place(u, rutAt(s) - 1.15); return (W.gridH(p.s, p.d) + W.gridH(k.s, k.d)) / 2; },
  line(tour) { return `${max(0, round((this.to - tour.truck.p[0]) / 5) * 5)} m to go`; },
  tells: (t) => (t.drops ? `a wheel in the gully ${t.drops === 1 ? 'once' : `${t.drops} times`}` : 'not a wheel in it'),
};
/** What lies before her front wheels at crack i: how far the nearer one still has to roll to the edge, m, half the width of the crack there, the greater of the two, and how far the last one still has to the other side. */
const lip = (T, i) => { let at = 99, half = 0, past = -99; for (const e of [0, 1]) { const w = T.wheel[e].c, [m, h] = rift(i, -w[2]); at = min(at, m - h - w[0]); half = max(half, h); past = max(past, m + h - w[0]); } return [at, half, past]; };
const REACH = 4.6, NARROW = 0.21;      // m. REACH: so far ahead of her wheels the ladders are carried to a crack. NARROW: half the width she simply rolls over
export const SPLIT = {
  id: 'split', n: 8, name: 'Split rock', at: 'the split rock', par: 80, gate: 1269, wide: 7, lift: 1254, to: 1397,
  brief: 'Four cracks without a bottom. Stop with her front wheels just before one, and [B] lays the ladders across. Two of them are narrow further round.',
  tank: 'Four cracks in bare rock. Belts do not care much about that.',
  points: (t) => clamp(55 + 45 * clamp((240 - t.t) / (240 - SPLIT.par), 0, 1) - 8 * t.drops - 20 * t.burst - (t.left ? 12 : 0), 10, 100),
  begin(tour, r) { r.rest = 0; r.over = 0; tour.S.task.drops = tour.S.task.burst = 0; },
  reset() { this.near = null; this.told = new Set(); this.man = { is: '' }; this.down = [0, 0]; },
  /** In every step of the physics: see lift(). */
  tick(tour, dt) { const T = tour.truck; if (abs(T.p[0] - 1338) < 62 && abs(T.p[2]) < 60 && !T.track) lift(T, tour.world, dt); },
  /** Always, trial or not. A wheel that comes to a crack at speed drops in a hand's breadth and strikes the far edge: that is the end of the tyre. On a ladder nothing happens, nor to belts, nor to the tyres of a rally car. */
  live(tour, dt) {
    const { S, truck: T, world: W } = tour, v = T.speed; this.near = null; this.man ??= { is: '' }; if (this.man.is && !(tour.crew().load.length || W.items.length) && tour.crew().seat === 1) { this.man = { is: '' }; S.ladders = S.carry === 'ladder' ? 3 : 4; tour.model().setLadders(S.ladders); } if (abs(T.p[0] - 1338) > 75 || abs(T.p[2]) > 70 || T.track || !(dt > 0)) return; this.told ??= new Set(); this.calm = (this.calm || 0) - dt;      // man: what your co-driver is about with the ladders. Who has been left behind with them has jumped on (crew.js), and they are up there with him.
    const free = (w) => !W.items.some((q) => { const x = w.c[0] - q.x, z = w.c[2] - q.z; return abs(x * q.fz - z * q.fx) < 0.42 && abs(x * q.fx + z * q.fz) < 1.25; });
    for (const w of T.wheel) { const q = crack(w.c[0], -w.c[2]), in_ = q && q[1] > 0.24 && q[0] < q[1]; if (!in_ && w.inCrack > 0 && abs(v) > JUMP * 0.9 && !w.gone && T.S.kind !== 'wildcat' && this.calm < 0 && w.c[1] - T.S.R < W.gridH(w.c[0], -w.c[2]) + 0.25) { this.calm = 0.8; if (tour.cut(w) && tour.run?.q === this) S.task.burst++; } w.inCrack = in_ && (abs(v) > JUMP || w.inCrack) && free(w) ? 1 : 0; }
    const down = this.down = sunk(T, W), s = min(T.wheel[0].c[0], T.wheel[1].c[0]), i = CRACKS.findIndex(([a], k) => a + 3 > s && lip(T, k)[2] > 0); this.i = i; if (i < 0 || T.R[2] < 0.4 || down[0] || down[1]) return; const [at, half] = lip(T, i), wide = half > NARROW, laid = W.items.length > 0;
    if (at > 13) for (const k of ['fast', 'see', 'stop', 'thin']) this.told.delete(k + i); const once = (id, text, secs) => { if (S.mode !== 'drive' || S.job || this.told.has(id + i)) return false; this.told.add(id + i); tour.call(text, secs); return true; }; if (laid && at < REACH + 1) return;
    // a word before each of them, at every speed: how far off one hears it follows from how fast one comes
    if (wide && v > JUMP && at < 6 + 1.6 * v && at > 2) once('fast', 'Slow! That edge cuts the tyres.', 2.6); else if (wide && v > 0.4 && at < 4 + 1.0 * v + 1.2 * v && at > 1.6 + v) once('see', i ? 'The next one. Slowly.' : 'A crack! Slowly, right up to its edge.', 2.4); else if (!wide && v > 0.4 && at < 3.5 + v) once('thin', 'Narrow enough here. Straight over.', 2.4);
    if (wide && at < 0.9 + 1.0 * v && at > -0.1 && v > 0.25) once('stop', i || this.man.is ? 'Stop! [B], the ladders.' : 'Stop! [B], and the ladders go across.', 3.2); if (wide && at < REACH && at > -0.12 && abs(v) < 2 && !laid && (S.ladders > 1 || this.man.is === 'carry')) this.near = 'lay';
  },
  /** [B] on the rock, wherever it comes from. False: the crew does with the ladders what it does everywhere. */
  ladders(tour) {
    const { S, truck: T, world: W } = tour, M = this.man, c = tour.crew(); if (abs(T.p[0] - 1338) > 62 || abs(T.p[2]) > 60 || T.track || abs(T.speed) > 0.5 || T.up < 0.6) return false; if (this.down?.[0]) { tour.say('A wheel is down. Back out of it with [S] first, then the ladders.', 4); return true; }
    if (M.is === 'lie') { tour.say('They are down. Straight over them, gently: [Shift] [W].', 3.5); return true; } if (M.is === 'pick') { tour.say('On it.', 2); return true; } if (W.items.length || this.i === undefined || this.i < 0) return false;
    if (this.near !== 'lay') { if (M.is !== 'carry') return false; tour.say('Your co-driver has them under one arm. On to the next crack.', 3.5); return true; }
    const i = this.i, l = Math.hypot(T.R[2], T.R[8]), fx = T.R[2] / l, fz = T.R[8] / l, beds = [0, 1].map((e) => { const w = T.wheel[e]; let from = -1, to = -1; for (let a = -0.3; a < 7.5; a += 0.04) { const [m, h] = rift(i, -(w.c[2] + fz * a)); if (abs(w.c[0] + fx * a - m) < h) { if (from < 0) from = a; to = a; } else if (from >= 0) break; } const a = (from + to) / 2, half = (to - from) / 2, q = W.lay({ x: w.c[0] + fx * a, z: w.c[2] + fz * a, fx, fz, k: 1, y: 0 }, [], T.S.R), rim = [-1, 1].map((e) => W.height(q.x + fx * e * (half + 0.4), q.z + fz * e * (half + 0.4)) + 0.045); return { ...q, y: rim, top: [...rim], mud: [0, 0], side: w.side, half }; });      // in line with her wheels, wherever before it she has stopped, half on this side and half on that. rim: they rest on the two edges, whatever the coarse squares of the ground say there
    if (max(...beds.map((q) => q.half)) > 0.74) { tour.say('She stands too much across it. Straight at the crack first, then [B].', 4); return true; }
    const first = !M.is; tour.job(first ? 'Your co-driver is laying the ladders across' : 'Across with them', c.start('bridge', { beds }), () => {
      if (!W.items.length) { for (const { side, half, ...q } of beds) { W.items.push(q); S.ladders = max(0, S.ladders - 1); void side; void half; } tour.model().setLadders(S.ladders); } c.fx.ladders(); const st = this.man = { is: '' }; c.jobs = [c.tend({ state: st, over: () => { const r = min(T.wheel[2].c[0], T.wheel[3].c[0]); return r > max(...W.items.map((q) => q.x), 0) + 0.75 || T.p[0] > CRACKS[i][0] + 9; }, next: () => T.p[0] < CRACKS.at(-1)[0] + 1 && T.p[0] > 1262 })]; st.is = 'lie';
      if (first) tour.say(T.low || T.track ? 'Ladders are down. Straight on to them, gently: [Shift] [W].' : 'Ladders are down. [L] for low range, then straight on to them: [Shift] [W].', 5); }, 'ladders'); return true;
  },
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2]; if (s > this.to && T.up > 0.5) { if (W.items.length && !this.man.is) { if (!r.told) { r.told = 1; tour.say('The ladders! [B], and your co-driver collects them. They are needed again.', 5); } if (s < this.to + 45) return; tour.restock(); S.task.left = 1; tour.later = ['The ladders stayed behind. The support crew brings them along.', 4]; } return 'over'; } if (s < this.gate - 14 || abs(d) > 60) return 'off';
    r.rest -= dt; const [f, b] = this.down || [0, 0]; if ((f || b) && r.rest < 0) { S.task.drops++; tour.call(f ? 'A wheel is down! Back out of it with [S], then [B].' : 'A rear wheel is down. Low range, diff lock, and [W].', 4); } if (f || b) r.rest = 5;
    const n = CRACKS.filter(([a]) => s > a + 3).length; if (n > r.over) { r.over = n; tour.noise('tick', n - 1); if (n === 1 && this.man.is) tour.say('Roll on. Your co-driver brings the ladders along.', 3.5); else if (n < CRACKS.length) tour.chat(`${n} of ${CRACKS.length}.`, 1.6, 4); }
  },
  line(tour) { return `${tour.run.over} of ${CRACKS.length} cracks`; },
  /** Only what helps where she stands. A wheel that is down: out of it with the pedal, and if that does not do it within four seconds, the crew. */
  offer(tour) {
    const { S, truck: T } = tour, [f, b] = this.down || [0, 0]; if (S.mode !== 'drive' || T.flats || T.up < 0.5 || T.lineSet || S.job || abs(T.p[0] - 1338) > 62) return null;
    if (f || b) { const now = tour.S.play || 0; if (!(now - this.since < 1)) this.first = now; this.since = now; return [f ? ['S', 'Back out'] : ['W', T.low && T.lock ? 'On, over the edge' : 'On, in low range with the diff lock'], ...(now - this.first > 4 ? [['R', 'Hold for the support crew']] : [])]; }
    if (abs(T.speed) > 0.5) return null; return this.near === 'lay' ? [['B', 'Ladders across']] : this.man?.is === 'lie' ? [['Shift W', 'Straight on to them']] : null;
  },
  /** Any other order: he puts down what he carries. */
  key(tour, code) { if (this.man?.is && /^Key[QJU]$/.test(code) && tour.crew().load.length && !tour.S.job) { tour.crew().cancel(); this.man = { is: '' }; } return false; },
  /** The way through the blocks: [s, d] from gap to gap, for the small map. */
  path(tour) { const s = tour.truck.p[0], P = [[s, -tour.truck.p[2]]]; CRACKS.forEach(([a], i) => { if (a + 2 < s) return; if (a - 8 > s) P.push([a - 8, GAPS[i][0]]); P.push([a + 2, GAPS[i][0]]); }); P.push([this.to + 4, place(metre(this.to + 4, 3)).d]); return P; },
  aim(tour) { const s = tour.truck.p[0], i = CRACKS.findIndex(([a]) => a + 1 > s); return i < 0 ? place(metre(this.to + 6, 3)) : { s: CRACKS[i][0] - 5, d: GAPS[i][0] }; },
  tells: (t) => (t.burst ? `${t.burst === 1 ? 'a tyre' : `${['no', 'a', 'two', 'three', 'four'][t.burst] || t.burst} tyres`} left on the edge${t.drops ? ', and a wheel down as well' : ''}` : t.drops ? `${t.drops === 1 ? 'one wheel' : `${['no', 'one', 'two', 'three', 'four', 'five', 'six'][t.drops] || t.drops} wheels`} down a crack` : 'not a wheel in one of them'),
};
export const LAST = {
  id: 'last', n: 9, name: 'The last creek', at: 'the last creek', par: 95, gate: 1518, wide: 7, lift: 1496, to: 1566,
  brief: 'The last obstacle before Darwin. Low range, nose first into it, through, and up on the cable: [Q]. No wheel climbs that bank.',
  tank: 'The last obstacle before Darwin. Nose first into it, slowly, through, and up on the cable: [Q]. Not even belts climb that bank.',
  points: (t) => clamp(100 - 40 * max(0, t.t / LAST.par - 1) - t.pen, 15, 100),
  begin(tour, r) { r.wet = 0; },
  step(tour, r) { const { S, truck: T } = tour, s = T.p[0], d = -T.p[2]; if (s > this.to && T.up > 0.6 && !T.lineSet) return 'over'; if (s > this.to && T.lineSet && !r.told) { r.told = 1; tour.say('Up! Bring the cable in, and that was it.', 4); } if (s < this.gate - 16 || abs(d) > 40) return 'off'; if (!r.in && abs(s - GULCH.at(d)) < 4) { r.in = 1; tour.call('Through, and keep her rolling. Then nose to the bank, and [Q].', 4); } void S; },
  line(tour) { const T = tour.truck; return T.lineSet ? `${round(T.lineLen())} m of cable out` : null; },
  tells: () => 'the road ahead is dry',
};
