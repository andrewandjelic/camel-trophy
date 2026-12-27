/* Two trials of 1986 that are made of nothing but ground (gulf.js): the red hill that the rains have torn open, near the beginning, and the last creek before Darwin with its high banks, near the end. The first teaches where her wheels are; the second asks for everything one has learned since (docs/1986.md). */
import { clamp } from './world.js'; import { metre, place, RUTS, rutAt, GULCH, CRACKS, GAPS } from './gulf.js'; const { abs, max, round } = Math;
export const HILL = {
  id: 'hill', n: 1, name: 'The torn hill', at: 'the torn hill', par: 48, gate: 119, wide: 6, lift: 100, to: 246, board: -4.6,
  brief: 'The rains have eaten the road. A gully as deep as your knee runs up the middle of it, wanders, and goes on down the other side, wider. Keep it between your wheels. Whoever drops one in hangs there, and climbs out crooked.',
  points: (t) => clamp(60 + 40 * clamp((110 - t.t) / (110 - HILL.par), 0, 1) - 8 * t.drops, 10, 100),
  begin(tour, r) { r.rest = 0; tour.S.task.drops = 0; },
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2]; if (s > this.to && T.up > 0.5) return 'over'; if (s < this.gate - 14 || abs(d - place(metre(s, d)).d) > 26) return 'off';
    r.rest -= dt; const in_ = T.wheel.filter((w) => w.contact && W.bil(W.h0, w.c[0], -w.c[2]) < this.rim(W, w.c[0], -w.c[2]) - 0.17).length; if (in_ && r.rest < 0) { S.task.drops++; r.rest = 4.5; tour.say(S.task.drops === 1 ? 'A wheel is in! Keep the gully between them.' : in_ > 1 ? 'One side in the gully. Low range, and steer her up out of it.' : 'In again. More to the side.', 3); } if (in_) r.rest = max(r.rest, 1.6);
  },
  /** How high the road would be there without its gully. */
  rim(W, s, d) { const q = RUTS[s < 190 ? 0 : 1]; if (s < q[0] || s > q[1]) return -1e9; const u = metre(s, d), p = place(u, rutAt(s) + 1.15), k = place(u, rutAt(s) - 1.15); return (W.gridH(p.s, p.d) + W.gridH(k.s, k.d)) / 2; },
  line(tour) { return `${max(0, round((this.to - tour.truck.p[0]) / 5) * 5)} m`; },
  tells: (t) => (t.drops ? `a wheel in the gully ${t.drops === 1 ? 'once' : `${t.drops} times`}` : 'not a wheel in it'),
};
export const SPLIT = {
  id: 'split', n: 8, name: 'Split rock', at: 'the split rock', par: 175, gate: 1283, wide: 7, lift: 1266, to: 1397,
  brief: 'Six cracks run across bare rock, and none of them has a bottom. Go through the gap in the blocks, stop with her front wheels just before the crack, and [B] lays the ladders across it. Four of them have a second gap, further round, where the crack is no wider than your hand is long. Two have not.',
  tank: 'Six cracks in bare rock. Belts do not care much about that.',
  points: (t) => clamp(55 + 45 * clamp((430 - t.t) / (430 - SPLIT.par), 0, 1) - 8 * t.drops, 10, 100),
  begin(tour, r) { r.rest = 0; r.over = 0; tour.S.task.drops = 0; },
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2]; if (s > this.to && T.up > 0.5) { if (W.items.length) { if (!r.told) { r.told = 1; tour.say('The ladders! [B], and your co-driver collects them. They are needed again.', 5); } return; } return 'over'; } if (s < this.gate - 14 || abs(d) > 60) return 'off';
    r.rest -= dt; const in_ = T.wheel.some((w) => w.contact && W.split[W.cell(w.c[0], -w.c[2])] > 90 && w.c[1] - T.S.R < Math.max(W.gridH(w.c[0] - 1.1, -w.c[2]), W.gridH(w.c[0] + 1.1, -w.c[2])) - 0.24); if (in_ && r.rest < 0) { S.task.drops++; tour.say(S.task.drops === 1 ? 'A wheel is in the crack. Back out of it, or [B] and a ladder under it.' : 'Down again.', 4); } if (in_) r.rest = 5;
    const n = CRACKS.filter(([a]) => s > a + 3).length; if (n > r.over) { r.over = n; if (n < CRACKS.length) tour.say(`${n} of ${CRACKS.length}.`, 1.6); }
  },
  line(tour) { return `${tour.run.over} of ${CRACKS.length} cracks`; },
  /** The way through the blocks: [s, d] from gap to gap, for the small map. */
  path(tour) { const s = tour.truck.p[0], P = [[s, -tour.truck.p[2]]]; CRACKS.forEach(([a], i) => { if (a + 2 < s) return; if (a - 8 > s) P.push([a - 8, GAPS[i][0]]); P.push([a + 2, GAPS[i][0]]); }); P.push([this.to + 4, place(metre(this.to + 4, 3)).d]); return P; },
  aim(tour) { const s = tour.truck.p[0], i = CRACKS.findIndex(([a]) => a + 1 > s); return i < 0 ? place(metre(this.to + 6, 3)) : { s: CRACKS[i][0] - 5, d: GAPS[i][0] }; },
  tells: (t) => (t.drops ? `a wheel down ${t.drops === 1 ? 'once' : `${t.drops} times`}` : 'not a wheel in one of them'),
};
export const LAST = {
  id: 'last', n: 9, name: 'The last creek', at: 'the last creek', par: 95, gate: 1518, wide: 7, lift: 1496, to: 1566,
  brief: 'The last obstacle before Darwin. Nose first down five metres of clay, through brown water up to the bonnet, and out between the roots on the other side. No wheel climbs that bank. Low range, diff lock, and the cable to a paperbark: [Q].',
  points: (t) => clamp(100 - 40 * max(0, t.t / LAST.par - 1) - t.pen, 15, 100),
  begin(tour, r) { r.wet = 0; },
  step(tour, r) { const { S, truck: T } = tour, s = T.p[0], d = -T.p[2]; if (s > this.to && T.up > 0.6 && !T.lineSet) return 'over'; if (s > this.to && T.lineSet && !r.told) { r.told = 1; tour.say('Up! Bring the cable in, and that was it.', 4); } if (s < this.gate - 16 || abs(d) > 40) return 'off'; if (!r.in && abs(s - GULCH.at(d)) < 4) { r.in = 1; tour.say('Through, and keep her rolling. Then nose to the bank, and [Q].', 4); } void S; },
  line(tour) { const T = tour.truck; return T.lineSet ? `${round(T.lineLen())} m of cable out` : null; },
  tells: () => 'and the road ahead is dry',
};
