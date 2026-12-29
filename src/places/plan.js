/* The three places where people are between Cooktown and Darwin, 1986 (gulf.js), as data, and the ground there: the start on the lawn by the sea, the roadhouse with its new lawn, the street in Darwin.
 * Pure arithmetic, no three.js, so that Node can drive on it. lay(W) works yard, lawns and street into the finished grid (called at the end of buildGrid in gulf.js), solid(W) says what holds a truck there and what gives way. What it looks like: house.js, town.js; who is there: crowd.js; light, shade and water: air.js; places.js puts all of it into the game. The trial round the lawn is ../lawn.js.
 * What is true of it (design-1986/RECON.md): a roadhouse by the gap in the red step had just opened, its owners were trying to grow a lawn, 24 trucks trampled it, and they had to start again. In Darwin the trucks arrived at night before a white, stepped building lit from below. Everything that has a measure here is ASSUMED, and so are the house, its pump and its windmill. No real name of anybody or of any business. No figure here is meant as one of the Aboriginal people of that country, no art and no song of theirs is copied: section 5 of that file says why. */
import { noise } from '../noise.js'; import { DS, DD, ND, HALF, clamp, lerp, smooth, rng } from '../world.js'; import { trace, around } from '../yard.js'; import { Give } from '../road/give.js';
const RAD = Math.PI / 180, { abs, hypot, min, max, round, cos, sin, floor, ceil } = Math, hump = (x, c, w) => { const t = abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
/** A place with axes of its own: a along the road, b to the left of that. at(a, b) gives s, d; own(s, d) the other way round. yaw: as in gulf.js, 0 along s, more of it to the left. */
const axes = (q) => { const c = cos(q.turn * RAD), n = sin(q.turn * RAD); return Object.assign(q, { c, n, yaw: q.turn * RAD, at: (a, b) => [q.s + a * c - b * n, q.d + a * n + b * c], own: (s, d) => { const x = s - q.s, y = d - q.d; return [x * c + y * n, y * c - x * n]; } }); };

// ---------- the roadhouse ----------
/** Its middle is the middle of the new lawn. The road runs along the far side of that, the lane to the pump along the near side, and then come the verandah and the house. */
export const YARD = axes({ id: 'yard', s: 1187, d: 19, turn: -8, reach: 32 });
/** The lawn: half as long, half as wide. String on stakes goes round it, SEAM outside of the grass. */
export const GRASS = { a: 7.5, b: 4.5 }, SEAM = 0.16;
/** The house: from a to a, from b to b; the verandah lies before it, FLOOR above the ground, so that a bumper meets its edge and not its posts. The lane between lawn and verandah is 3.2 m wide, a truck 1.8. */
export const HOUSE = [-5.6, 6.6, 10.0, 16.0], DECK = [-5.6, 6.6, 7.7, 10.0], FLOOR = 0.52, STEPS = [6.6, 7.7, 8.5, 9.6];
/** The drum with the hand pump, where its hose comes out, and how far that reaches, m. */
export const PUMP = { a: 8.9, b: 4.75, r: 0.29, high: 1.18, reach: 1.55 };
export const TANK = { a: 9.9, b: 9.45, r: 1.08, stand: 2.35, high: 1.75 }, MILL = { a: -11, b: 22, high: 8.6, r: 1.45 }, SHED = { a: 16.6, b: 16.8, turn: 28, long: 4.2, deep: 3.0 }, HOIST = { a: -11.2, b: 12.6, high: 2.05, r: 1.55 };
/** The way in from the road, past the pump, and out again, in own axes. Wheels have worn it: whoever looks at the ground knows where to go. */
export const LANE = [[-36, -15.2], [-28, -11.5], [-22, -6], [-17, 0.2], [-12.5, 4.3], [-8, 6.0], [0, 6.15], [9, 6.15], [12.6, 5.6], [15.2, 3.0], [16.1, -0.4], [17.6, -5.0], [21.5, -9.4], [28, -13]];
/** The garden hose: from the tap at the tank over the end of the lane, round the drums and across the lawn, to whoever holds it. */
export const HOSE = [[9.0, 8.5], [9.9, 7.4], [11.0, 6.85], [11.9, 6.45], [12.7, 5.3], [11.9, 3.2], [9.9, 1.7], [7.2, 1.3], [4.6, 0.2], [3.9, -1.9], [3.1, -3.6], [2.5, -5.0]];
/** Where the owner stands and where whoever works the pump does. */
export const OWNER = [2.2, -5.7], HAND = [8.75, 3.85];

// ---------- Darwin ----------
/** The street: where the dust ends and tar begins, half its width; the circle before the building, with an island in it. */
export const STREET = { s0: 1610, w: 3.3, s: 1741, d: 0, r: 11.5, isle: 3.4 }, GOAL = 1700;      // GOAL: where the banner hangs
/** The building: where its front stands, how long it is, how many storeys, and how far each of them stands behind the one below. */
export const TOWER = { s: 1786, d: 4, wide: 62, floors: 8, high: 3.05, back: 2.7 };
/** Street lamps: [s, m to the left of the street]. */
export const LAMPS = [[1632, 4.6], [1650, -4.6], [1668, 4.6], [1686, -4.6], [1707, 4.6], [1723, -4.6], [1752, 9.6], [1752, -9.6]];
/** Palms on both sides of it, and round the circle: [s, d, size]. wood86.js plants them, and keeps all other trees off those round places [s, d, r]. */
export const PALMS = [[1642, 3.9, 0.95], [1658, -11.6, 1.05], [1660, 2.6, 0.9], [1677, -8.8, 0.92], [1678, 5.4, 1.08], [1695, 7.8, 1.0], [1696, -7.4, 0.9], [1716, 7.6, 1.1], [1713, -8.4, 1.02], [1731, 14.6, 0.94], [1731, -15.0, 1.06], [1747, 16.2, 1.12], [1748, -16.4, 0.96], [1762, 24, 1.05], [1762, -22, 1.1], [1766, 9, 0.85], [1766, -8, 0.9]];
export const KEPT = [[1622, 0, 11], [1652, -5, 11], [1668, -4, 13], [1686, 0, 15], [1704, 0, 18], [1724, 0, 22], [1744, 0, 27], [1770, 0, 38], [1796, 2, 46]];
/** The two trucks that are there already: the support truck and the French have gone ahead. s, d, which way they look. */
export const EARLY = [[1716.5, 7.4, -2.75], [1722.5, 7.9, -2.95]];

// ---------- the ground ----------
const LINE = (P, step = 0.4) => { const L = []; for (let i = 1; i < P.length; i++) { const n = ceil(hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / step), p = (j) => P[clamp(j, 0, P.length - 1)], [a, b, e, f] = [p(i - 2), p(i - 1), p(i), p(i + 1)]; for (let k = 0; k < n; k++) { const t = k / n; L.push([0, 1].map((q) => 0.5 * (2 * b[q] + (e[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * e[q] - f[q]) * t * t + (3 * b[q] - a[q] - 3 * e[q] + f[q]) * t * t * t))); } } L.push([...P.at(-1)]); return L; };
export const lane = LINE(LANE), hose = LINE(HOSE, 0.3);
/** Whether a place lies on the new lawn: how many metres inside its edge, less than nothing outside. */
export const onGrass = (s, d) => { const [a, b] = YARD.own(s, d); return min(GRASS.a - abs(a), GRASS.b - abs(b)); };
/** The plane the yard is levelled to: how high it lies in its middle, and how it leans. It comes out of the land, worked out here or by another thread (afar.js). */
let plane = null;
export const kept = (P) => { if (P) { const [y0, gs, gd] = plane = P; YARD.y = (a, b) => y0 + gs * a + gd * b; } return plane; };
export function lay(W) {
  const { h, soft, sand, black, rock, road, grass, line, clay, green, shake } = W, H = (a, b) => W.gridH(...YARD.at(a, b)), each = (s0, s1, d0, d1, f) => { for (let i = max(1, ceil(s0 / DS)); i <= min(W.ns - 2, floor(s1 / DS)); i++) for (let j = max(1, ceil((d0 + HALF) / DD)); j <= min(ND - 2, floor((d1 + HALF) / DD)); j++) f(i * ND + j, i * DS, j * DD - HALF); };
  // the yard is levelled: a plane that leans as the land does, but only half as much
  let y0 = 0; const gs = [-6, 2, 10, 18].reduce((m, b) => m + (H(12, b) - H(-12, b)) / 24, 0) / 8, gd = [-10, -3, 4, 11].reduce((m, a) => m + (H(a, 18) - H(a, -5)) / 23, 0) / 8; for (const a of [-12, -4, 4, 12]) for (const b of [-4, 4, 12, 20]) y0 += (H(a, b) - gs * a - gd * b) / 16; kept([y0, gs, gd]);
  each(YARD.s - 27, YARD.s + 29, YARD.d - 17, YARD.d + 34, (k, s, d) => {
    const [a, b] = YARD.own(s, d), r = min(a + 17, 21 - a, b + 6.8, 27 - b); if (r < -4.2) return; const n = noise(s / 2.7, d / 2.7), in_ = r + (r > 6 ? 0 : 1.3 * noise(s / 5, d / 5 + 3)), flat = smooth(-3.0, 1.2, in_); if (flat <= 0 || (road[k] > 150 && in_ < 0.5)) return;
    h[k] = lerp(h[k], YARD.y(a, b) + 0.010 * n + 0.006 * noise(s * 1.7, d * 1.7), flat); const bare = smooth(-1.6, 1.6, in_ + 0.9 * n); grass[k] *= 1 - bare; road[k] = max(road[k], bare * 255 * clamp(0.42 + 0.22 * n, 0, 1)); soft[k] = lerp(soft[k], 0.012, bare);
  });
  const T0 = trace({ p: LANE.map(([a, b]) => YARD.at(a, b)) }), end = T0.n * T0.step; around(T0, 2.2, { ns: W.ns, nd: ND, ds: DS, dd: DD, d0: -HALF }, (k, u, v, out) => {
    const n = noise(u / 2.7, v / 2.7), e = abs(v) - 1.55 + 0.22 * n; if (out || e > 0.7) return; const on = smooth(0.7, -0.2, e) * smooth(0, 3, u) * smooth(end, end - 3, u); road[k] = max(road[k], 235 * on); grass[k] *= 1 - on; line[k] = max(line[k], 255 * on * clamp(1.15 * (hump(v, 0.74, 0.44) + hump(v, -0.74, 0.44)) + 0.14 + 0.25 * n, 0, 1)); h[k] -= 0.018 * on * (hump(v, 0.74, 0.40) + hump(v, -0.74, 0.40)); });
  // the new lawn: dug over, raked and watered for a week, so it lies a little higher, and every tyre sinks into it
  each(YARD.s - 9, YARD.s + 9, YARD.d - 7, YARD.d + 7, (k, s, d) => { const [a, b] = YARD.own(s, d), g = min(GRASS.a - abs(a), GRASS.b - abs(b)); if (g < -0.45) return; const n = noise(s * 1.7, d * 1.7), on = smooth(-0.32, 0.05, g + 0.04 * n); h[k] += on * (0.030 + 0.007 * sin(a * 19) + 0.008 * n); road[k] *= 1 - on; line[k] *= 1 - on; grass[k] *= 1 - on; soft[k] = lerp(soft[k], 0.062, smooth(-0.1, 0.25, g)); clay[k] = 128 * on; W.slick[k] = lerp(W.slick[k], 0.5, on); });
  // Darwin: tar in place of dust, a kerb, mown grass on both sides, and a circle at the end of it
  const { s0, w } = STREET, i0 = round((s0 - 6) / DS), j0 = round((HALF - 42) / DD); for (let i = i0; i < W.ns - 2; i++) {
    const s = i * DS, [c, [t], y] = street(W, s), high = y + (s > STREET.s - 6 ? 0.03 : 0), ragged = s < s0 + 6; for (let j = j0; j < ND - j0; j++) {
      const k = i * ND + j, d = j * DD - HALF, v = (d - c) * t, o = s > STREET.s - 13 ? hypot(s - STREET.s, d - STREET.d) : 99, av = abs(v), e = s > STREET.s + 3 ? o - STREET.r : min(av - w, o - STREET.r), isle = STREET.isle - o; if (ragged && e > 1) continue;
      const to = ragged ? smooth(s0 - 1.5, s0 + 1.5, s + 2.6 * noise(d * 0.9, s / 5) - 0.5 * av) : 1; if (e < 5) h[k] = lerp(h[k], high + 0.10 * to * smooth(-0.02, 0.30, max(e, isle)) + (e < 0 && isle < 0 ? 0.025 * max(0, 1 - (v / w) ** 2) : 0), smooth(5, 0.3, e));
      if (e < 0.5) { const on = to * smooth(0.36, 0.20, e) * (1 - smooth(0.20, 0.36, isle)); shake[k] = 0; if (on > 0.02) { rock[k] = 255 * on; road[k] *= 1 - on; line[k] *= 1 - on; grass[k] *= 1 - on; soft[k] = lerp(soft[k], 0.002, on); sand[k] = black[k] = 0; } }
      if (s > s0 + 10 && av < 40) { const far = s < s0 + 46 || av > 16 ? smooth(s0 + 14, s0 + 40, s + 8 * noise(d / 9, s / 9)) * smooth(34, 22, av + 6 * noise(s / 13, d / 13)) : 1, lawn = min(1, smooth(0.14, 0.30, e) * far + smooth(0.14, 0.30, isle)); if (lawn > 0.02) { grass[k] *= 1 - lawn; if (lawn > 0.45) clay[k] = 255; green[k] = max(green[k], 230 * lawn); road[k] *= 1 - 0.6 * lawn; } }
    } }
  // no stones and no dead wood where somebody sweeps, waters or drives in a line
  (W.swept ||= []).push([...YARD.at(0, 0), 9.5], [...YARD.at(0, 12), 11], [...YARD.at(12, 9), 9], [...YARD.at(-11, 4), 8], [...YARD.at(-20, -4), 5], [...YARD.at(17, -4), 6], ...KEPT.slice(0, 7), [18, 0, 5], [598, 11.5, 10], [590, 0, 6]);
}

// ---------- what holds her, and what gives way ----------
/** Give (road/give.js) knows the villages of 1991 by heart and builds them when it is made. Here it gets things of its own, and all its rules stay: along a wall she scrapes on, whoever walks goes round it, what has fallen stands again when nobody looks. How hard each thing is: ASSUMED. */
export function solid(W) {
  const G = Object.assign(Object.create(Give.prototype), { w: W, out: new Set(), adrift: new Set(), hits: [], puffs: [], moving: new Set(), brushed: new Map(), R: rng(1986), now: 0, tick: 1, trucks: new Map(), hard: [], light: [], soft: [], thorns: [] }), box = (what, [a0, a1, b0, b1], h, more = {}, q = YARD) => { const [s, d] = q.at((a0 + a1) / 2, (b0 + b1) / 2); G.hard.push({ what, s, d, yaw: q.yaw, box: [(a1 - a0) / 2, (b1 - b0) / 2, 0.12], h, eaves: 0, stiff: 240, mu: 0.3, harm: 70, ...more }); }, post = (what, s, d, r, h, more = {}) => G.hard.push({ what, s, d, yaw: 0, round: r, h, eaves: 0, stiff: 260, mu: 0.3, harm: 110, ...more });
  box('house', [HOUSE[0], HOUSE[1], DECK[2], HOUSE[3]], 3.4); box('steps', STEPS, 0.5); box('tank', [TANK.a - 1.05, TANK.a + 1.05, TANK.b - 1.05, TANK.b + 1.05], 4); box('mill', [MILL.a - 0.95, MILL.a + 0.95, MILL.b - 0.95, MILL.b + 0.95], 6); box('shed', [-SHED.long / 2, SHED.long / 2, -SHED.deep / 2, SHED.deep / 2], 2.4, {}, axes({ s: YARD.at(SHED.a, SHED.b)[0], d: YARD.at(SHED.a, SHED.b)[1], turn: YARD.turn + SHED.turn }));
  post('pump', ...YARD.at(PUMP.a, PUMP.b), PUMP.r, 1.1, { harm: 45, stiff: 150 });      // 200 litres of diesel in a drum of steel: it stays where it is, and costs little
  for (const [s, v] of LAMPS) { const [d, t] = street(W, s); post('lamp', s - v * t[1], d + v * t[0], 0.10, 6); } box('wall', [-0.2, 0.2, -30, 30], 0.7, {}, axes({ s: 1758, d: 0, turn: 0 })); box('tower', [0, 34, -TOWER.wide / 2, TOWER.wide / 2], 20, {}, axes({ s: TOWER.s, d: TOWER.d, turn: 0 }));
  for (const q of G.hard) { q.y = W.height(q.s, -q.d); q.c = cos(q.yaw); q.n = sin(q.yaw); q.reach = q.round || hypot(q.box[0], q.box[1]); }
  { const big = Object.assign(Object.create(G), { hard: G.hard.filter((q) => q.box && q.h > 2) }); G.brow = (...a) => Give.prototype.brow.apply(big, a); }      // the camera looks over a house, but not over a lamp post
  // the clothes line on its pole goes over as a whole
  { const [s, d] = YARD.at(HOIST.a, HOIST.b), F = { h: HOIST.high, a: 0.05, end: 1.30, m: 30, noise: 'cane' }, t = G.hoist = { what: 'line', s, d, yaw: YARD.yaw + 0.3, size: 0.4, x: s, z: -d, y: W.height(s, -d), F, b: 0.2, th: 0, om: 0, off: [0, 0], u: 0, dir: [1, 0], e: 1, low: 0, down: false, gone: 0, posts: [], users: [], spots: [], reach: 1.8 }; t.c = cos(t.yaw); t.n = sin(t.yaw); t.feet = [-0.15, 0, 0.15].map((b) => G.own(t, 0, b)); const p = { a: 0, b: 0, r: 0.12, r0: 0.12, heap: 1, solid: 1, low: 1, top: 0, tall: 2 }; t.posts.push(p); W.trunks.push(p); G.set(t); G.light.push(t); }
  return G;
}
/** The street at s: how far to the left of the map its middle runs, which way it goes [ts, td], and how high it lies. */
export function street(W, s) { const T = W.lines.road2; let k = clamp(round((s - T.S[0]) / T.step), 0, T.n); while (k < T.n && T.S[k] < s) k++; while (k > 0 && T.S[k] > s) k--; const f = k < T.n ? clamp((s - T.S[k]) / (T.S[k + 1] - T.S[k]), 0, 1) : 0, i = min(T.n, k + 1); return [lerp(T.D[k], T.D[i], f), [T.TS[k], T.TD[k]], lerp(T.Y[k], T.Y[i], f)]; }
/** How far a place is from the tar of Darwin, m: less than nothing on it. */
export function tarred(W, s, d) { if (s < STREET.s0 - 3) return 99; const [c, [t]] = street(W, min(s, STREET.s)); return min(s < STREET.s + 3 ? abs((d - c) * t) - STREET.w : 99, hypot(s - STREET.s, d - STREET.d) - STREET.r); }
