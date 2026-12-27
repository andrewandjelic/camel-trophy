/* Which tree stands where between Cooktown and Darwin (gulf.js). kind is a row of GUMS (gums.js): 0 gum of the open wood, 1 tall pale gum, 2 small crooked one, 3 shrub, 4 paperbark, 5 tree of the river forest, 6 dead tree, 7 coconut palm, 8 pandanus. The same every time. Pure arithmetic. */
import { noise } from './noise.js'; import { HALF, clamp, lerp, smooth, rng } from './world.js'; import { SIZE, RIVER, CREEK, GULCH, LANDS, wet, bare, scarp, zone, torn } from './gulf.js'; import { clear } from './towers.js'; import { KEPT, PALMS } from './places/plan.js'; import { offLine } from './legs.js'; import { aside } from './trod.js';
const { abs, hypot, floor, max, min, PI } = Math;
/** Drowned trees in the Mitchell: how far out from its near bank, how far to the left of our way, how high they stand. The current runs to the right, so most of them wait there for a raft that lets itself be carried. */
export const SNAGS = [[19, -13, 6.5], [27, -20, 8], [33, -11, 5], [41, -24, 7], [47, -33, 6], [16, -29, 7.5], [30, -40, 6], [13, 34, 7], [25, 47, 6.5], [45, -52, 8], [22, -58, 6]].map(([e, d, h]) => ({ s: RIVER.at(d) - RIVER.half + e, d, h, r: 0.24 }));
/** What stands where no tree may: m off the road, and places that are needed for something else, [s, d, r]. */
export const KEEP = [[508, 4, 17], [600, -6, 40], [1190, 24, 26], [1190, -14, 12], [1640, 0, 14], [34, 0, 13], [1558, 0, 15], [1270, 1, 11], [1281, 9, 11], ...KEPT];
const free = (W) => { const L = [W.lines.road, W.lines.road2]; return (s, d, m) => { for (const T of L) for (let i = 0; i <= T.n; i += 6) if (abs(T.S[i] - s) < T.w + m && hypot(T.S[i] - s, T.D[i] - d) < T.w + m) return false; return KEEP.every(([a, b, r]) => hypot(a - s, b - d) > r); }; };
/** How many to the hectare at s, d, and which: [n, [kind, share], …, lowest and highest share of its full height]. */
export function stand(s, d) {
  const e = wet(s, d), ck = abs(s - CREEK.at(clamp(d, -400, 400))) - CREEK.half, gk = abs(s - GULCH.at(clamp(d, -400, 400))) - GULCH.half, clump = clamp(1 + 1.3 * noise(s / 34, d / 34 + 9) + 0.7 * noise(s / 13, d / 13 + 30), 0.08, 2.5);
  if (e > -3 || ck < -2 || gk < 0 || s < -16) return null;
  if (e > -80 && s > RIVER.at(clamp(d, -1500, 1500))) { const up = -e; return up < 60 ? null : [130 * clump, [4, 0.34], [3, 0.42], [1, 0.14], [0, 0.10]]; }      // behind the beach
  if (e > -56 && s < RIVER.at(clamp(d, -1500, 1500))) return [e > -13 ? 420 : 330, [5, 0.55], [1, e > -16 ? 0.24 : 0.08], [4, 0.10], [3, 0.11]];      // the wall of forest above the river
  if (ck < 7) return [330, [4, 0.80], [3, 0.12], [8, 0.08]]; if (gk < 9) return [210 * clump, [4, 0.42], [8, 0.26], [1, 0.12], [3, 0.20]];
  if (s < 92) return [70 * clump, [7, 0.62], [3, 0.28], [5, 0.10]];
  if (s < 330) return [(torn(s, d) > 0.05 ? 90 : 150) * clump, [0, 0.62], [2, 0.16], [1, 0.05], [3, 0.17]];
  if (s < 452) return [34 * clump, [0, 0.6], [1, 0.3], [2, 0.1]];
  if (s < 700) return [90 * clump, [0, 0.5], [4, 0.2], [3, 0.3]];
  if (s < 900) return [30 * clump, [0, 0.52], [2, 0.36], [3, 0.12]];
  if (s < 1160) return [92 * clump, [2, 0.40], [0, 0.30], [3, 0.28], [6, 0.02]];
  if (bare(s, d) > 0.2) return [16 * clump, [2, 0.5], [3, 0.5]]; if (scarp(s, d) > 1.5) return [46 * clump, [2, 0.7], [3, 0.3]];
  if (s < 1600) return [80 * clump, [0, 0.44], [1, 0.10], [2, 0.22], [3, 0.24]];
  return [60 * clump, [7, 0.34], [5, 0.16], [3, 0.24], [1, 0.26]];
}
const SIZES = [[0.78, 1.18], [0.82, 1.15], [0.75, 1.25], [0.6, 1.35], [0.75, 1.2], [0.82, 1.12], [0.7, 1.1], [0.75, 1.15], [0.75, 1.2]], ROOM = [3.4, 4, 2.8, 1.7, 2.6, 2.7, 3, 4, 2.2], PATH = [2.6, 3, 2.2, 1.4, 2.4, 3.4, 2, 2, 1.6];      // ROOM: how close two of a kind stand, PATH: how close to the road, m
/** All trees of the strip and round it: { kind, s, d, size }. inside: those that can be reached. */
export function wood(W) {
  const R = rng(1986), out = [], ok = free(W), cells = new Map(), key = (s, d) => floor(s / 6) * 4096 + floor(d / 6), near = (s, d, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cells.get(key(s + 6 * i, d + 6 * j)) || []) if (hypot(q.s - s, q.d - d) < (r + ROOM[q.kind]) / 2) return true; return false; };
  const put = (kind, s, d, size) => { const q = { kind, s, d, size, inside: abs(d) < HALF - 1 && s > 1 && s < SIZE.len - 1 }; out.push(q); const k = key(s, d); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(q); };
  for (const q of SNAGS) put(6, q.s, q.d, 0.55 + 0.05 * q.h);
  // the avenue of palms on the lawn by the sea, and pale gums at the ramp, where every picture of that river has them
  for (const [s, d] of [[6, 9], [15, -10], [27, 12], [40, -13], [52, 13], [64, -12], [-9, 17], [-12, -8], [-14, 6], [-8, -22]]) put(7, s, d, lerp(0.85, 1.15, R())); for (const [s, d] of [[497, 22], [499, -13], [489, 24], [485, -17]]) put(1, s, d, 1.05); for (const [s, d] of [[1176, 20], [1207, 17], [1198, 44]]) put(1, s, d, 1.1); for (const [s, d] of [[1566, 5.4], [1569, -5.2], [1574, 7.2], [1576, -6.4]]) put(4, s, d, 0.92); for (const [s, d, size] of PALMS) put(7, s, d, size);      // the paperbarks are for the cable, the last palms line the street in Darwin
  const S = 8; for (let a = -420; a < SIZE.len + 420; a += S) for (let b = -620; b < 620; b += S) {
    const off = hypot(max(0, -a, a - SIZE.len), max(0, abs(b) - HALF)), thin = off <= 0 ? 1 : 0.80 * Math.exp(-off / 90) + 0.16 * Math.exp(-off / 260); if (off > 430 && !(abs(wet(a, b)) < 70)) { if (R() > 0.25) continue; } const q0 = stand(a + S / 2, b + S / 2); if (!q0) { R(); continue; } let many = q0[0] * max(thin, wet(a, b) > -40 && a < 520 ? 0.5 : 0) * S * S / 1e4;
    for (let n = floor(many + R()); n > 0; n--) { const s = a + S * R(), d = b + S * R(), q = stand(s, d); if (!q) continue; let t = R(), kind = q.at(-1)[0]; for (let i = 1; i < q.length; i++) { if (t < q[i][1]) { kind = q[i][0]; break; } t -= q[i][1]; } if (near(s, d, ROOM[kind]) || !ok(s, d, PATH[kind]) || !clear(s, d)) continue; put(kind, s, d, lerp(...SIZES[kind], R())); }
  }
  return aside(W, out.filter((q) => offLine(q.s, q.d) > 2.4 + PATH[q.kind]));
}
