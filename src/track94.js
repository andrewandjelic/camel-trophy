/* The railway of the Andes where a truck meets it: the bank it lies on, its rails and sleepers as a tyre feels them, and the two places where our road goes over it. Pure arithmetic, no three.js: andes.js lays the ground by it, cross94.js the planks (timbers()), depot.js the rails. Where the line runs is RAILS in descent.js.
 * The owner's pin 23, 28 December 2026: "level crossing isn't a jump nor is it level, you phase right through the tracks". The road was the land evened out over twenty-six metres, so it went through under a line that lies on a bank a metre high, with its rails half a metre over her tyres, and no wheel knew of a rail anywhere.
 * Now the road climbs the bank as it does at every such crossing of the puna: a ramp of gravel on either side (RUN), and between them a level piece (FLAT) as high as the heads of the rails, with planks beside and between them. Slowly one rolls over it, with a rattle; from fifty km/h on she leaves the ground for a moment where the ramp begins to fall. Whoever goes over the rails anywhere else climbs the bank and feels each rail and each sleeper. The checks: tools/test_crossing.mjs. */
import { HALF, clamp, lerp, smooth, rng } from './world.js'; import { trace } from './yard.js'; import { RAILS, SALT } from './descent.js';
const { abs, cos, sin, round, min, max, sign, PI } = Math;
/** The line, from behind the bluff on to the salt and away over it. */
export const RAILWAY = trace({ p: RAILS });
/** HEAD: how high the heads of the rails are, m. GRAVEL: the gravel between the sleepers, whose upper sides look out of it by two or three centimetres. GAUGE: from the middle of the line to the middle of a rail: metre gauge. TIES: from one sleeper to the next. TOP, FOOT: where the bank begins to fall, and where it ends, m from the middle: at 19 degrees she gets up on it anywhere. */
export const HEAD = SALT + 0.90, GRAVEL = SALT + 0.765, GAUGE = 0.52, TIES = 0.72, RAIL = 0.115, TOP = 1.5, FOOT = 4.4;
/** FLAT: so many metres to either side of the line, along the road, are level. RUN: so long is the ramp, SOFT: and so much of it is rounded at its foot and at its top, for each of the two crossings. The first one has an edge at its top, and whoever comes fast hops off it; the second lies in the bend at the end of the race, and with such an edge she was thrown on her side there at 50 km/h. EDGE: the planks reach so far from the middle of the line, WIDE: and so far from the middle of the road. */
const FLAT = [2.2, 3.2], RUN = [6.6, 10], SOFT = [0.2, 0.45], EDGE = 1.0, WIDE = 3.05;
/** So much wider than elsewhere the road is where it is level with the rails, m, on its left and on its right: that is the outer side of both bends, and whoever comes too fast runs wide there. He used to come down on the bare rails at a sharp angle, and went over. */
const APRON = [[1.2, 2.4], [1.2, 4.4]];

// ---------- the line ----------
const { n: N, step: ST, S, D, TS, TD } = RAILWAY, S0 = S[N], FIRST = (() => { const A = new Uint16Array(Math.ceil(S[0] - S0) + 1); let i = N; for (let m = 0; m < A.length; m++) { while (i > 0 && S[i] < S0 + m) i--; A[m] = i; } return A; })();      // FIRST: which of its points lies at metre m of the strip: it never turns back
/** Where a place lies beside the line: u, metres along it, v, metres to its left. Null far away from it. */
export function beside(s, d, o = {}) {
  if (!(s > S0 && s < S[0]) || d < 40) return null; let i = FIRST[round(s - S0)]; for (let k = 0; k < 4; k++) { const j = clamp(i + round(((s - S[i]) * TS[i] + (d - D[i]) * TD[i]) / ST), 0, N); if (j === i) break; i = j; }
  const x = s - S[i], y = d - D[i]; o.i = i; o.u = i * ST + x * TS[i] + y * TD[i]; o.v = y * TS[i] - x * TD[i]; return o;
}
const Q = {};
/** How far it is to the middle of the rails, m, or 99. */
export const rails = (s, d) => { if (s >= S[0]) return Math.hypot(s - S[0], d - D[0]); const q = beside(s, d, Q); return q ? abs(q.v) : 99; };
/** The bank: how much of the ground there is its own, 0 to 1. The line used to be taken for straight on the salt, but it swings out by seventy centimetres there, and its rails hung over the side of it. */
export const bank = (s, d) => { if (d < 50) return 0; const e = rails(s, d); return e < FOOT ? slope((e - TOP) / (FOOT - TOP), 0.25) : 0; };

/** Whether a stone may lie there, so long and so high, m. On a rail none: the next train would have ground it to dust, and there lay one across them every seven metres. Between the rails it is lower than they are, and beside them the cowcatcher goes over it. */
export const clear = (s, d, long, high) => { if (s > 590 || d < 50) return true; const e = rails(s, d); return e > 1.5 || (abs(e - GAUGE) > 0.07 + 0.45 * long && high < (e < GAUGE ? 0.09 : 0.16)); };

// ---------- the two crossings ----------
/** { u: metre of the road, road: which point of it, i: point of the line, at: metre of it, s, d, sin, cos: of the angle between the two, and what is said above }, in the order in which one comes to them. */
export const CROSSINGS = [];
/** The road tells where it goes over the line. T: its points (trace in yard.js), at0: how far the first of them lies before its metre 0, from: the first one that may be meant. */
export function crosses(T, at0, from) {
  let was = 0; for (let i = from; i <= T.n; i++) { const q = beside(T.S[i], T.D[i], {}), v = q && abs(q.v) < 12 ? q.v : 0; if (v * was < 0) { const a = Math.atan2(TD[q.i], TS[q.i]) - Math.atan2(T.TD[i], T.TS[i]); const k = CROSSINGS.length; CROSSINGS.push({ u: i * T.step - at0, road: i, i: q.i, at: q.u, s: S[q.i], d: D[q.i], sin: sin(a), cos: cos(a), flat: FLAT[k], run: RUN[k], soft: SOFT[k], apron: APRON[k] }); } was = v; }
}
/** From 1 down to 0 while t goes from 0 to 1: straight, but for the share a of it at either end, which is round. */
const slope = (t, a) => { const m = 1 / (1 - a); return t <= 0 ? 1 : t >= 1 ? 0 : t < a ? 1 - m * t * t / (2 * a) : t > 1 - a ? m * (1 - t) ** 2 / (2 * a) : 1 - m * (t - a / 2); };
/** How much of the road is crossing at its metre u, a metres to the left of its middle: 1 where it is level with the rails, 0 where nobody has built anything. The two meet at 45 and at 38 degrees. So that she does not tip from one side to the other, the ramps begin square to the road; only outside of where wheels run does the level piece follow the rails. o: gets how much wider the road is there. */
export function ramp(u, a = 0, o = null) {
  for (const c of CROSSINGS) { const x = u - c.u; const f = c.flat, all = f + c.run; if (abs(x) >= all) continue; if (o) o.wide = c.apron[a > 0 ? 0 : 1]; const m = clamp(a, -c.apron[1] - 3, c.apron[0] + 3) * c.cos / c.sin, w = (EDGE + 0.25) / abs(c.sin), hi = max(f, m + w), lo = min(-f, m - w); return x > hi ? slope((x - hi) / (all - hi), c.soft) : x < lo ? slope((lo - x) / (all + lo), c.soft) : 1; } return 0;
}
/** From where to where along the line, m from the middle of the crossing, its planks lie, v metres to the left of the line: they end where the road ends. */
const span = (c, v) => { const a = (-WIDE - v * c.cos) / c.sin, b = (WIDE - v * c.cos) / c.sin; return a < b ? [a, b] : [b, a]; };
/** Is there a plank, or the gap beside a rail, which no tyre feels? How far inside its edges, m, below zero outside. */
function boards(q) { if (abs(q.v) > EDGE + 0.3) return -9; for (const c of CROSSINGS) { const p = q.u - c.at; if (abs(p) > 9) continue; const [a, b] = span(c, q.v); return min(p - a, b - p, EDGE - abs(q.v)); } return -9; }

// ---------- what a wheel feels ----------
const REACH = 0.42, SLEEP = 0.36;      // a round wheel is on a rail before its hub is over it: from so many metres on it begins to rise, and so it finds no edge but a bump. Half a sleeper and as much gravel make one of the bumps between them
/** The ground there as ground() of andes.js has found it, and on top of it what lies on it: planks that rattle, the heads of the rails, and every seventy-two centimetres a sleeper. o: h, nx, ny, nz, soft and so on. */
export function felt(s, d, o) {
  const q = beside(s, d, Q); if (!q || abs(q.v) > FOOT) return o; const v = q.v, e = abs(v); if (s < 1 || d > HALF - 2) o.h = max(o.h, lerp(o.h, GRAVEL, bank(s, d)));      // beyond the strip the bank is only drawn (depot.js)
  const p = boards(q); if (p > 0) { const y = HEAD - 0.012 + 0.012 * smooth(0, 0.12, p) + 0.007 * sin(v * 29.2 + 1.3 * sin(q.u * 2.1)); if (y > o.h) { o.h = y; o.nx = o.nz = 0; o.ny = 1; o.soft = 0; o.slick = 0.1; o.deck = 2; o.fixed = true; o.earth = null; } return o; }      // eight rows of planks, none quite as high as the next: over them it rattles
  const high = HEAD - o.h, x = e - GAUGE; if (e > 1.3 || high < 0.02) return o; if (e < 1.05) { const w = q.u - TIES * round(q.u / TIES), k = max(0, HEAD - RAIL + 0.012 - o.h) * smooth(1.05, 0.9, e); o.h += k * cos(PI / 2 * w / SLEEP) ** 2; }
  if (abs(x) < REACH) { const c = PI / 2 * x / REACH, top = HEAD - o.h, g = -top * PI / (2 * REACH) * sin(2 * c) * sign(v), l = 1 / Math.hypot(g, 1); o.h += top * cos(c) ** 2; o.soft *= smooth(0.7, 1, abs(x) / REACH); o.nx = g * TD[q.i] * l; o.ny = l; o.nz = g * TS[q.i] * l; } return o;
}

// ---------- the wood ----------
/** The planks of both crossings as boxes for depot.js: [[x, y, z], [along, high, across], colour, turn]. Eight rows, four between the rails and two beside each, as they are laid from old sleepers and what the line has over: grey from the sun, dusty, no two alike, their ends where they happen to end. */
export function* timbers() {
  const r = rng(9724); for (const c of CROSSINGS) for (const v of [-0.895, -0.682, -0.325, -0.110, 0.110, 0.325, 0.682, 0.895]) {
    let [p, end] = span(c, v); p -= 0.10 + 0.30 * r(); end += 0.10 + 0.30 * r(); while (p < end - 0.5) {
      const l = min(end - p, 1.9 + 1.1 * r()), i = clamp(round((c.at + p + l / 2) / ST), 0, N), a = Math.atan2(TD[i], TS[i]), f = 0.72 + 0.50 * r(), k = 0.35 * r(), tone = [0.150, 0.122, 0.096].map((q, j) => lerp(q, [0.225, 0.200, 0.168][j], k) * f);      // some of them are bleached
      yield [[S[i] - TD[i] * v, HEAD - 0.045 - 0.010 * r(), -(D[i] + TS[i] * v)], [l - 0.015, 0.08, 0.200], tone, a + 0.006 * (r() - 0.5)]; p += l;
    } }
}
