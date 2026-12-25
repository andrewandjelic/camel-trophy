/* The end of the road to Burundi: a bay of Lake Tanganyika as a plan. s and d as everywhere on the road, heights in metres above the lake (LAKE in plan.js).
 * COAST is the line where water and sand meet when the lake lies still. Behind the first beach lies a lagoon full of reeds, and that is why the road has to go round by the right: along the beach, through the outlet of the lagoon, past the village, over the dune of the headland, along the open lake and round its rocks. WAY is that way, the last lap; LINE in plan.js ends with it.
 * Pure arithmetic, no three.js, so that tools/test_road.mjs can drive on it in Node. How the water looks is in water.js, what lies and stands about in strand.js. */
import { noise } from '../noise.js'; import { clamp, lerp, smooth, rng, DS, DD, ND, HALF } from '../world.js'; import { trace, around } from '../yard.js';
const hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
/** The water's edge, from far off in the north (right) to far off in the south (left); the land lies to the left of it. */
export const COAST = [[2600, -2300], [2050, -1500], [1760, -900], [1600, -520], [1520, -320], [1488, -210], [1478, -150], [1479, -114], [1488, -91], [1503, -79], [1521, -75], [1539, -74], [1554, -67], [1562, -52], [1564, -33], [1565, -13], [1568, 3], [1577, 16], [1591, 24], [1608, 27], [1628, 26], [1645, 28], [1656, 29], [1661, 20], [1659, 4], [1654, -12], [1650, -28], [1652, -46], [1663, -62], [1682, -71], [1703, -73], [1724, -67], [1739, -50], [1746, -28], [1748, -3], [1746, 19], [1741, 39], [1736, 57], [1732, 75],
  [1737, 104], [1730, 152], [1704, 210], [1702, 290], [1742, 360], [1822, 420], [1818, 500], [1780, 600], [1800, 720], [1930, 830], [1944, 960], [1880, 1100], [1960, 1300], [2180, 1460], [2160, 1700], [2300, 2000], [2900, 2600]];
/** The lagoon behind the first beach, its edge all the way round, and its outlet into the bay: [s, d] of its middle line. */
export const LAGOON = [[1502, 5], [1508, -3], [1518, -6], [1528, -3], [1536, 6], [1540, 18], [1541, 32], [1538, 46], [1532, 62], [1526, 80], [1520, 98], [1508, 108], [1494, 100], [1486, 84], [1482, 64], [1482, 46], [1486, 28], [1493, 15]], OUTLET = [[1530, 24], [1546, 19], [1562, 14], [1580, 8]];
/** The last lap: from the foot of the hill to the water behind the banner. The first two points belong to the red road. */
export const WAY = [[1478, 0.5], [1490.5, -6.5], [1498, -19], [1501.5, -34], [1506.5, -49], [1517, -60.5], [1532, -63.5], [1545, -56], [1552, -42], [1554.5, -26], [1556, -9], [1559, 8], [1568, 24], [1583, 32.5], [1602, 35], [1621, 34.5], [1640, 38], [1658, 47], [1675, 57], [1692, 60.5], [1708, 60], [1723, 54], [1734, 41], [1739.5, 22], [1740.4, 4], [1740, -14], [1737.7, -27.9], [1731.2, -39.2], [1721.3, -47.6], [1709, -52], [1696, -52], [1682.1, -46.6], [1672, -40], [1662, -33.5]];
/** The rocks of the headland: domes of granite as on the plain, [s, d, half length, half width, height, turned by, how flat on top]. They reach into the bay, so that nobody gets round by that side. */
export const ROCKS = [[1688, 4, 21, 14, 5.6, 0.35, 1.9], [1672, 14, 15, 10, 4.4, -0.35, 2.2], [1704, -9, 14, 10, 4.3, 0.9, 1.8], [1661, 7, 9, 9, 3.0, 0.2, 2.0], [1700, 21, 13, 9, 3.2, -0.5, 1.7], [1714, 7, 9, 7, 2.2, 0.3, 1.4], [1710, 35, 9, 6, 1.9, 0.2, 1.6], [1684, 30, 8, 6, 1.7, -0.6, 1.5], [1716, -24, 8, 6, 1.6, 0.6, 1.5]];
export const VILLAGE = [1588, 1628, 48, 72];      // room for the huts: s from, to, d from, to
/** Of a long line only the stretch round the bay. */
const near = (T) => { const on = [...T.S.keys()].filter((i) => Math.abs(T.D[i]) < 420 && T.S[i] < 1900), a = on[0], b = on.at(-1) + 1, cut = (A) => A.subarray(a, b); return { ...T, n: b - a - 1, S: cut(T.S), D: cut(T.D), TS: cut(T.TS), TD: cut(T.TD) }; };
const line = (P, closed, step = 2.5) => trace({ p: P, closed }, step), EDGE = near(line(COAST)), WIDE = line(COAST, 0, 16), POND = line(LAGOON, 1), GUT = line(OUTLET);
/** How far a place is from a line, m; minus to the right of it. */
const off = (T, s, d) => { const { S, D, TS, TD, n } = T; let e = 1e12, k = 0; for (let i = 0; i <= n; i++) { const x = S[i] - s, y = D[i] - d, r = x * x + y * y; if (r < e) { e = r; k = i; } } const x = s - S[k], y = d - D[k], u = x * TS[k] + y * TD[k], v = y * TS[k] - x * TD[k]; return Math.abs(u) > 1.3 && (k === 0 || k === n) && !T.closed ? Math.sqrt(e) * (v < 0 ? -1 : 1) : Math.abs(v) < 6 ? v : Math.sqrt(e) * (v < 0 ? -1 : 1); };
// both distances are worked out once for squares of two metres and read from there: three hundred thousand places ask for them
const CELL = 2, S0 = 1430, D0 = -170, GS = 191, GD = 171; let GRID = null;
const grid = () => { if (GRID) return GRID; const a = new Float32Array(GS * GD), b = new Float32Array(GS * GD); for (let i = 0, k = 0; i < GS; i++) for (let j = 0; j < GD; j++, k++) { const s = S0 + i * CELL, d = D0 + j * CELL; a[k] = off(EDGE, s, d); b[k] = off(POND, s, d); } return GRID = [a, b]; };
const read = (q, T, s, d) => { const u = (s - S0) / CELL, v = (d - D0) / CELL; if (u < 0 || v < 0 || u >= GS - 1 || v >= GD - 1) return q ? -99 : off(T, s, d); const G = grid()[q], i = u | 0, j = v | 0, a = u - i, b = v - j, k = i * GD + j; return (G[k] * (1 - b) + G[k + 1] * b) * (1 - a) + (G[k + GD] * (1 - b) + G[k + GD + 1] * b) * a; };
/** How far inland a place lies, m; minus: so far out in the lake. */
export const inland = (s, d) => read(0, WIDE, s, d);
/** How far inside the lagoon, minus outside. */
export const pond = (s, d) => read(1, POND, s, d);

/** How high a dome of rock stands there, less than nothing beside it. */
const dome = ([s0, d0, a, b, H, t, p], s, d) => { const x = s - s0, y = d - d0; if (x * x + y * y > 1.3 * a * a) return -9; const c = Math.cos(t), n = Math.sin(t), r = ((x * c + y * n) / a) ** 2 + ((y * c - x * n) / b) ** 2; return r >= 1.3 ? -9 : H * (1 - r ** p); };
export function stone(s, d) { if (s < 1645 || s > 1732 || d < -34 || d > 44) return -9; let y = -9; for (const D of ROCKS) { const e = dome(D, s, d); if (e > y) y = e; } return y < -3 ? y : y + 0.35 * noise(s / 6.1, d / 6.1) + 0.16 * noise(s / 2.3, d / 2.3); }
/** The dune on the neck of the headland, m from the edge of the open lake: how much higher the land is there. Its face towards the lake is steep. */
const DUNE = 26, dune = (q) => (q < DUNE ? smooth(DUNE - 5.2, DUNE - 0.4, q) : 1 - smooth(DUNE + 1.5, DUNE + 24, q));
/** The land without its ways, m above the lake. Good for any place, also far outside the grid. */
export function up(s, d) {
  let q = inland(s, d); const near = 1 - smooth(16, 30, Math.abs(q)); if (near > 0) q += near * (1.1 * noise(s / 9.5, d / 9.5) + 0.4 * noise(s / 3.3, d / 3.3));      // no shore runs as straight as it is drawn
  const x = -q; let y = q >= 0 ? 1.5 * (1 - Math.exp(-((q / 13) ** 1.2))) : -(x < 70 ? 0.07 * x + 0.0016 * x * x : 12.7 + 0.2 * (x - 70)); if (q > 14) y += smooth(14, 50, q) * (0.30 * noise(s / 31, d / 31 + 7) + 0.14 * noise(s / 9, d / 9));
  if (s > 1684 && d > 8 && d < 190) y += 1.15 * dune(q) * smooth(1684, 1696, s) * smooth(18, 40, d) * (1 - smooth(120, 190, d)) * (1 + 0.22 * noise(d / 11, 3));
  if (d > 84 && q > 10) y += smooth(84, 240, d) * smooth(10, 190, q) * (17 + 13 * noise(s / 150, d / 150 + 5) + 4 * noise(s / 41, d / 41)) * lerp(1, 3.4, smooth(230, 700, d));      // in the south the hills come down to the lake, one cape behind the other
  if (s > 1470 && s < 1590 && d > -24 && d < 136) {
    const g = pond(s, d) + 0.7 * noise(s / 5.3, d / 5.3 + 9), l = g > 0 ? -Math.min(1.5, 0.10 * g + 0.012 * g * g) : -0.115 * g; if (l < y + 0.3) { const k = Math.max(0, 0.3 - Math.abs(y - l)) / 0.3; y = Math.min(y, l) - 0.05 * k * k; }
    if (s > 1526) { const c = Math.abs(off(GUT, s, d)), a = -0.30 - 0.50 * smooth(4.5, 10, Math.abs((s - 1562) * 0.95 - (d - 14) * 0.31)) + 2.3 * smooth(2.4, 17, c); if (c < 17) { const k = Math.max(0, 0.3 - Math.abs(y - a)) / 0.3; y = Math.min(y, a) - 0.05 * k * k; } }
  }
  const r = stone(s, d); return r > y ? r : y;
}

// ---------- what is laid on the way ----------
/** Palm trunks that lie across the first beach, half blown over with sand: [s and d of the place on the way, turned by so many degrees, how far it reaches to the left and to the right, r, how far it stands out of the sand]. */
export const TRUNKS = [[1553.3, -34.4, 7, 6.2, 4.6, 0.17, 0.15], [1553.8, -32, -4, 5.0, 5.4, 0.15, 0.13], [1556.2, -7.5, -9, 6.6, 4.4, 0.19, 0.17]];
/** Deep dry sand on the neck of the headland, up to the top of the dune: from here to there on the way, and how deep. */
export const DEEP = [[1671, 55], [1696, 60.6], 0.092];
/** The metre of a way that is nearest to a place. */
export const metre = (L, [s, d], from = 0) => { let e = 1e9, k = 0; for (let i = Math.round(from / L.step); i <= L.n; i++) { const r = (L.S[i] - s) ** 2 + (L.D[i] - d) ** 2; if (r < e) { e = r; k = i; } } return k * L.step; };
/** The heights of the last lap, from metre u0 of the way on: those of the land along it, evened out over a few metres. Y so far holds those of the hill. at(s, d): how high the land is. */
export function level(L, Y, u0, at) { const k0 = Math.round(u0 / L.step), w = Math.round(1.8 / L.step), G = Float32Array.from({ length: L.n + 1 }, (_, k) => (k < k0 - 2 * w ? 0 : at(L.S[k], L.D[k]))); for (let k = k0; k <= L.n; k++) { let z = 0, c = 0; for (let j = -w; j <= w; j++) { const e = 1 - Math.abs(j) / (w + 1); z += e * G[clamp(k + j, k0 - w, L.n)]; c += e; } Y[k] = lerp(Y[k], z / c, smooth(0, 16, (k - k0) * L.step)); } }
/** How much higher the sand lies on the outside of the three great bends: the waves have thrown it up there, and it holds whoever comes too fast. u: metres since the red road, v: metres to the left of the way. */
export function lean(u, v) { const on = (a, b, c, d) => smooth(a, b, u) * (1 - smooth(c, d, u)), up = (x) => 0.055 * clamp(x, -2.6, 5.9) * (1 - smooth(8.5, 15, x)) * smooth(-7.5, -2.6, x); return u < 80 || u > 525 ? 0 : on(86, 100, 128, 146) * up(-v) + (on(352, 368, 404, 424) + on(462, 476, 504, 520)) * up(v); }
/** What the ground is made of from s 1452 on, square by square: sand, grass, rock, how deep and how soft; then what lies on the way. L: the way, u0: the metre where the last lap begins, LAKE: how high the lake stands. */
export function lay(W, L, u0, LAKE) {
  const { h, soft, sand, grass, rock, road, line, black } = W, I0 = Math.round(1452 / DS), n = W.ns, F = { ns: n - I0, nd: ND, ds: DS, dd: DD, d0: -HALF }, K0 = I0 * ND, C = 4, cn = Math.floor((n - 1 - I0) / C) + 2, cd = Math.floor((ND - 1) / C) + 2, A = new Float32Array(cn * cd), B = new Float32Array(cn * cd), P = new Float32Array(cn * cd), E = new Float32Array(cn * cd);      // A: dunes, B: grass, P: the mud of the lagoon, E: how much higher or lower than elsewhere the sand ends, on every fourth square
  for (let i = 0, k = 0; i < cn; i++) for (let j = 0; j < cd; j++, k++) { const s = (I0 + i * C) * DS, d = j * C * DD - HALF, q = inland(s, d), g = pond(s, d); A[k] = smooth(1652, 1664, s + 4 * noise(s / 7, d / 7)) * smooth(26, 38, d + 5 * noise(s / 9, d / 9 + 4)); P[k] = s < 1548 ? smooth(-7, -2.5, g + 1.6 * noise(s / 3.7, d / 3.7)) : 0; E[k] = 0.34 * noise(s / 8.3, d / 8.3 + 17) + 0.10 * noise(s / 3.1, d / 3.1 + 5); B[k] = clamp(0.55 + 0.6 * noise(s / 3.3, d / 3.3) + 0.35 * noise(s / 11, d / 11 + 40), 0, 1) * lerp(0.9, 0.35, A[k]) * smooth(11, 19, q + 3.5 * noise(s / 4.7, d / 4.7 + 2)) * smooth(1452, 1470, s) + 0.5 * smooth(-16, -6, g) * smooth(-1.5, -4, g); }
  for (let i = 0; i < n - I0; i++) { const s = (I0 + i) * DS, a = i / C | 0, x = i / C - a; for (let j = 0; j < ND; j++) {
    const b = j / C | 0, z = j / C - b, q = a * cd + b, w0 = (1 - x) * (1 - z), w1 = (1 - x) * z, w2 = x * (1 - z), w3 = x * z, mix = (T) => T[q] * w0 + T[q + 1] * w1 + T[q + cd] * w2 + T[q + cd + 1] * w3, k = K0 + i * ND + j, d = j * DD - HALF, y = h[k] - LAKE, near = smooth(1452, 1466, s), dune = mix(A), mud = mix(P), n1 = y > -0.5 && y < 2.2 ? noise(s / 1.9, d / 1.9) : 0, on = Math.max(dune, 1 - smooth(1.0, 1.30, y + mix(E) + (y > 0.6 && y < 1.8 ? 0.10 * noise(s / 0.7, d / 0.7) : 0))) * (1 - mud) * near, dry = smooth(0.26, 0.85, y + 0.12 * n1), rough = smooth(0.62, 1.1, y);
    sand[k] = 255 * on; black[k] = 0; grass[k] = Math.min(255, lerp(grass[k], 255 * mix(B) * (1 - 0.92 * on * (1 - dune)) * smooth(0.22, 0.6, y), near)); soft[k] = lerp(soft[k], mud > 0.4 ? 0.05 + 0.28 * smooth(0.9, -0.1, y) : on * lerp(0.016, 0.062 + 0.014 * n1, dry) + dune * dry * 0.03 + (1 - on) * 0.012, near); if (rough > 0 && on > 0.3) h[k] += on * rough * near * (0.026 * n1 + 0.016 * noise(s / 0.7, d / 0.7));
  } }
  // the rock: where a dome stands out of the ground it is bare. Then the way itself
  const bare = (s, d, y) => smooth(-0.10, 0.10, stone(s, d) - y - 0.05); for (let i = Math.round(1645 / DS) - I0; i < Math.round(1732 / DS) - I0; i++) for (let j = Math.round((HALF - 34) / DD); j < Math.round((HALF + 44) / DD); j++) { const k = K0 + i * ND + j, r = stone((I0 + i) * DS, j * DD - HALF); if (r < h[k] - LAKE - 0.4) continue; const t = smooth(-0.35, 0.02, r - h[k] + LAKE); rock[k] = 255 * t; sand[k] *= 1 - t; grass[k] *= 1 - t; soft[k] *= 1 - t; } void bare;
  // out: on the outside of the great bends, minus the left one, the sand is pressed as far as people have swung out there. In soft sand a truck that slides falls over
  const T = { ...L, S: L.S.map((v) => v - 1452) }, [a0, a1, deep] = DEEP, m0 = metre(L, a0, u0), m1 = metre(L, a1, u0); around(T, 8.4, F, (k, u, v, end) => { if (u < u0 + 2 || end) return; const s = 1452 + Math.floor(k / ND) * DS, d = (k % ND) * DD - HALF; k += K0;
    const out = smooth(u0 + 86, u0 + 100, u) * (1 - smooth(u0 + 138, u0 + 156, u)) - smooth(u0 + 352, u0 + 368, u) * (1 - smooth(u0 + 520, u0 + 532, u)), e = Math.abs(v) * (v * out < 0 ? lerp(1, 0.40, Math.abs(out)) : 1) + 0.45 * noise(s / 1.9, d / 1.9), on = 1 - smooth(2.2, 3.2, e), run = smooth(m0 - 3, m0 + 2, u) * (1 - smooth(m1 - 1, m1 + 2, u)), wob = 0.22 * noise(u / 17, 1), r = hump(v - wob, 0.76, 0.42) + hump(v - wob, -0.76, 0.42), y = h[k] - LAKE, ford = smooth(0.05, -0.12, y); if (on <= 0 && run <= 0) return; if (rock[k] > 128) return;
    if (run > 0) { const w = run * (1 - smooth(4.2, 5.4, e)); sand[k] = Math.max(sand[k], 255 * w); soft[k] = lerp(soft[k], deep + 0.05 * noise(s / 2.7, d / 2.7), w); grass[k] *= 1 - w; h[k] += w * (0.05 * noise(s / 1.4, d / 1.4) + 0.035 * noise(s / 3.1, d / 3.1)); line[k] = Math.max(line[k], 200 * w * on * clamp(r, 0, 1)); }
    const p = on * (1 - run); if (p > 0) { soft[k] = lerp(soft[k], 0.022, p); road[k] = 255 * p * (1 - ford); line[k] = 255 * p * (1 - ford) * clamp(1.2 * r + 0.18 + 0.3 * noise(s / 2.3, d / 2.3), 0, 1); grass[k] *= 1 - p; h[k] -= p * (1 - ford) * 0.044 * (r * (1 + 0.5 * noise(u / 9, 4)) - 0.40 * hump(v - wob, 0, 0.36) - 0.30 * hump(Math.abs(v - wob), 1.30, 0.30)); } });
  for (const [s, d, turn, left, right, r, up] of TRUNKS) {      // the sand has drifted against them on both sides
    const i = Math.round(metre(L, [s, d], u0) / L.step), a = Math.atan2(L.TD[i], L.TS[i]) + Math.PI / 2 + turn / 57.3, c = Math.cos(a), z = Math.sin(a), y0 = W.gridH(s, d), end = (e) => [s + c * e, d + z * e], tilt = clamp((W.gridH(...end(left)) - W.gridH(...end(-right))) / (left + right), -0.09, 0.09), at = (e) => { const [x, y] = end(e); return [x, y0 + up - r + tilt * e, -y]; }, p = at(-right), q = at(left);
    for (let i = Math.round((s - 9) / DS); i <= (s + 9) / DS; i++) for (let j = Math.round((d - 9 + HALF) / DD); j <= (d + 9 + HALF) / DD; j++) { const x = i * DS - s, y = j * DD - HALF - d, e = x * c + y * z, f = Math.abs(y * c - x * z), k = i * ND + j, w = smooth(-right - 0.6, -right + 1, e) * (1 - smooth(left - 1, left + 0.6, e)); if (f > 2.4 || w <= 0) continue; const top = y0 + tilt * e + 0.62 * up * (1 - smooth(0.1, 2.3, f)) + 0.03 * noise(i / 5, j / 5); if (top > h[k]) h[k] = lerp(h[k], top, w); road[k] *= 1 - 0.5 * w; } W.addLog(p, q, r).own = 1;      // own: strand.js draws it, not logs.js
  }
}

// ---------- what grows there ----------
/** Palms, trees and shrubs, as grown() in plan.js has them: { kind, s, d, h, r, room, yaw, lean }. The palms stand in loose groups, none of them within reach of a truck that keeps to the way. */
const PALMS = [[1478, -25, 12.5], [1484, -32, 10], [1473, -35, 14], [1489, -42, 11.5], [1481, -49, 13], [1488, 11, 10.5], [1491, -52, 12], [1486, -57, 9.5], [1529, -45, 14], [1534, -38, 11], [1522.5, -36, 12.5], [1537.5, -28, 15], [1528, -23, 10], [1541.5, -16.5, 13], [1536, -12.5, 9], [1571, 55, 12], [1592.5, 51, 14.5], [1597, 75, 13], [1634, 48.6, 13], [1639.5, 52, 10.5], [1645, 54.5, 14.5], [1566, 50, 11], [1660, 63, 13], [1667.5, 67, 11], [1682, 73, 15], [1688, 72, 12], [1696, -36, 12], [1701, -29, 14.5], [1688, -28, 10.5], [1706, -41, 13], [1723, 13, 11.5], [1721, 25, 13.5], [1726.5, -9, 10], [1714, 40, 12]];
const TREES = [['umbrella', 1463, 27, 8.2], ['umbrella', 1471, 49, 7.4], ['umbrella', 1459, 63, 8.8], ['umbrella', 1548, 60, 7.8], ['umbrella', 1559, 45, 6.6], ['umbrella', 1562, 68, 8.4], ['umbrella', 1461, -44, 7.2], ['candle', 1691, 11, 3.9], ['candle', 1699, -3, 3.4], ['candle', 1677, 17, 3.2]];
export function planted(W) {
  const R = rng(1575), L = W.lines.west, out = [], u0 = Math.round(L.lap / L.step) - 40, clear = (s, d, m) => { for (let i = u0; i <= L.n; i += 6) if (Math.hypot(L.S[i] - s, L.D[i] - d) < m) return false; return true; }, high = (s, d) => W.gridH(s, d) + 8.9, put = (kind, s, d, h, r, room) => out.push({ kind, s, d, h, r, room, yaw: R() * 6.2832, lean: 0 });
  for (const [s, d, h] of PALMS) if (clear(s, d, 8.5) && high(s, d) > 0.5) put('palm', s, d, h, 0.02 * h, 6); for (const [k, s, d, h] of TREES) put(k, s, d, h, k === 'candle' ? 0.2 : 0.16 + 0.012 * h, 8);
  for (let i = 0, n = 0; i < 1500 && n < 62; i++) { const s = lerp(1450, 1728, R()), d = lerp(-60, 71, R()), h = 0.8 + 1.3 * R() ** 1.5, y = high(s, d), rock = stone(s, d); if (y < 1.0 || W.sand[Math.round(s / DS) * ND + Math.round((d + HALF) / DD)] > 90 || !clear(s, d, 4.6) || pond(s, d) > -2.5 || (rock > y - 0.2 && R() < 0.6) || (s > VILLAGE[0] - 3 && s < VILLAGE[1] + 3 && d > VILLAGE[2] - 3) || out.some((q) => Math.hypot(q.s - s, q.d - d) < 2.6)) continue; n++; put('bush', s, d, h, 0.03, 3); }
  return out;
}

// ---------- the waves ----------
/** The square that the sea map covers: s and d of its corner, how wide it is, m. PERIOD: from one wave to the next, s. FROM: which way they run out on the lake: out of the south-west, so that the headland keeps them off the bay (both ASSUMED). */
export const SEA = [1440, -160, 320], PERIOD = 4.4; const FROM = [-0.86, -0.51], FAST = 6.4;
/** How long a wave still needs from where the water is h deep to the edge of it, on a beach as steep as these (0.075), s. */
export const toShore = (h) => 8.5 * (Math.sqrt(Math.max(0, h) + 0.04) - 0.2);
/** How long the waves take to each place of that square, and how much of them gets there. They run as fast as the depth lets them, so they turn towards the beach as they come in, bend round the headland, and break on every shore from the front.
 *  bed(s, d): height of the ground above the lake. Returns n x n places, rows along s: { n, time (s), much (0 to 1) }. time is the moment at which the wave that comes by there gets to the water's edge (toShore() later than it comes by): that hardly changes from place to place, so a coarse net will do. */
export function waves(bed, n = 256) {
  const h = SEA[2] / (n - 1), B = new Float32Array(n * n); for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < n; j++, k++) B[k] = bed(SEA[0] + i * h, SEA[1] + j * h);
  const plane = (i, j) => ((i - n) * h * FROM[0] + (j - n) * h * FROM[1]) / FAST + 60;
  /** The first moment at which a wave gets to every place, by fast sweeping. slow: s for a metre. */
  const run = (slow) => { const T = new Float32Array(n * n).fill(1e6); for (let q = 0; q < n; q++) for (const [i, j] of [[n - 1, q], [q, n - 1]]) if (B[i * n + j] < -0.05) T[i * n + j] = plane(i, j);
    for (let r = 0; r < 3; r++) for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let i = a > 0 ? 0 : n - 1; i >= 0 && i < n; i += a) for (let j = b > 0 ? 0 : n - 1; j >= 0 && j < n; j += b) { const k = i * n + j; if (B[k] > -0.02) continue; const x = Math.min(i ? T[k - n] : 1e6, i < n - 1 ? T[k + n] : 1e6), y = Math.min(j ? T[k - 1] : 1e6, j < n - 1 ? T[k + 1] : 1e6), f = slow[k] * h, t = Math.abs(x - y) >= f ? Math.min(x, y) + f : (x + y + Math.sqrt(2 * f * f - (x - y) * (x - y))) / 2; if (t < T[k]) T[k] = t; } return T; };
  const time = run(Float32Array.from(B, (b) => 1 / clamp(Math.sqrt(9.81 * (Math.max(0, -b) + 0.04)), 0.6, FAST))), way = run(new Float32Array(n * n).fill(1 / FAST)), much = new Float32Array(n * n); for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < n; j++, k++) { const lee = Math.max(0, way[k] - plane(i, j)) * FAST; much[k] = way[k] > 1e5 ? -1 : 0.26 + 0.74 * Math.exp(-((lee / 17) ** 2)); if (time[k] < 1e5) time[k] += toShore(-B[k]); }
  for (let r = 0; r < 11; r++) for (const M of [time, much]) { const add = []; for (let i = 1; i < n - 1; i++) for (let j = 1; j < n - 1; j++) { const k = i * n + j, no = M === time ? 1e5 : 0; if (M === time ? M[k] < no : M[k] >= no) continue; let z = 0, c = 0; for (const q of [k - n, k + n, k - 1, k + 1, k - n - 1, k - n + 1, k + n - 1, k + n + 1]) if (M === time ? M[q] < no : M[q] >= no) { z += M[q]; c++; } if (c) add.push(k, z / c); } for (let q = 0; q < add.length; q += 2) M[add[q]] = add[q + 1]; }      // up the beach every place keeps the time of the water's edge before it: that is when the wave begins to run up there
  for (let r = 0; r < 4; r++) for (const M of [time, much]) { const O = M.slice(); for (let i = 1; i < n - 1; i++) for (let j = 1; j < n - 1; j++) { const k = i * n + j; if (O[k] > 1e5 || O[k] < 0) continue; let z = 0, c = 0; for (let a = -n; a <= n; a += n) for (let b = -1; b < 2; b++) { const v = O[k + a + b]; if (v < 1e5 && v >= 0 && Math.abs(v - O[k]) < 6) { z += v; c++; } } M[k] = z / c; } }      // evened out a little, or the front of a wave would be as jagged as the net
  for (let k = 0; k < n * n; k++) { if (time[k] > 1e5) time[k] = 0; if (much[k] < 0) much[k] = 0; } return { n, h, time, much, bed: B };
}

// ---------- what lies and stands about on the beach (drawn by strand.js) ----------
/** Pirogues: [s, d, which way the bow points (degrees, 0 is along s, 90 to the left), how long, which paint, 0: drawn up on the sand, 1: at anchor, 2: out on the lake with a lamp]. */
export const BOATS = [[1539.4, -30.5, 4, 7.2, 0, 0], [1539.8, -26.6, -7, 6.6, 1, 0], [1538.6, -22.4, 11, 7.6, 2, 0], [1574, -39, 140, 6.8, 3, 1], [1576.5, -17, 205, 7.0, 4, 1], [1609.6, 22.0, 84, 7.4, 1, 0], [1598, 23.2, 97, 6.6, 0, 0], [1602.6, 22.6, 88, 7.8, 4, 0], [1617, 22.8, 92, 7.0, 3, 0], [1622.4, 22.2, 79, 6.8, 2, 0], [1604, 9, 35, 7.2, 2, 1], [1618, -7, -48, 6.6, 0, 1], [1629, 12, 12, 7.4, 3, 1], [1838, -34, 200, 7.4, 1, 2], [1905, 46, 168, 7.8, 4, 2], [2030, -5, 215, 7.6, 0, 2]];
/** Nets that dry on poles: from [s, d] to [s, d]. */
export const NETS = [[1543.6, -13.5, 1546.0, -5.6], [1602.5, 47.4, 1610.6, 46.8], [1621.6, 47.0, 1629.6, 48.0], [1536.5, -49.5, 1530.2, -47.5]];
/** Palms that lean out over the beach: [s, d, which way (degrees), how far the crown hangs over, height, m]. */
export const LEANING = [[1542.6, -40.5, 12, 4.8, 9.4], [1546.0, 3.5, -8, 3.6, 8.2], [1581.5, 48, -62, 4.8, 9.8], [1614.5, 47.6, -98, 4.6, 9.2], [1682.5, -28.5, 206, 4.2, 9.2], [1721.6, -1.5, 8, 4.4, 9.0], [1698, 71.6, -80, 3.8, 8.4]];
const lane = (L, s, d) => { let e = 1e9; for (let i = Math.round(L.lap / L.step) - 40; i <= L.n; i += 4) { const r = (L.S[i] - s) ** 2 + (L.D[i] - d) ** 2; if (r < e) e = r; } return Math.sqrt(e); };
/** Boulders and cobbles: { s, d, y (of the ground, above the lake), r, a and b: two random numbers }. Round the foot of the rocks and on them, at the point of the headland, across the end of the open beach, and along the inside of the last bend, where nobody shall cut the corner. */
export function stones(W) {
  const R = rng(4711), L = W.lines.west, out = [], put = (s, d, r, apart = 0.7) => { if (Math.abs(d) > 74 || s > 1748 || lane(L, s, d) < (r > 0.3 ? r + 6.6 : 3.5) || (apart && r > 0.3 && out.some((q) => q.r > 0.3 && Math.hypot(q.s - s, q.d - d) < (q.r + r) * apart))) return false; out.push({ s, d, y: W.gridH(s, d) + 8.9, r, a: R(), b: R() }); return true; }, some = (n, f) => { for (let k = 0, c = 0; k < 8 * n && c < n; k++) if (f()) c++; };
  for (const [s0, d0, a, b, , t] of ROCKS) some(Math.round((a + b) * 0.5), () => { const w = R() * 6.2832, k = 0.98 + 0.20 * R(), x = a * k * Math.cos(w), y = b * k * Math.sin(w), s = s0 + x * Math.cos(t) - y * Math.sin(t), d = d0 + x * Math.sin(t) + y * Math.cos(t); return put(s, d, 0.5 + 1.5 * R() ** 2, 0.62); });
  some(15, () => { const [s0, d0, a, b] = ROCKS[Math.floor(R() * 4)], w = R() * 6.2832, k = 0.62 * Math.sqrt(R()); return put(s0 + a * k * Math.cos(w), d0 + b * k * Math.sin(w), 0.7 + 1.3 * R() ** 1.5, 0.75); });
  some(15, () => put(lerp(1649, 1662, R()), lerp(-3, 25, R()), 0.6 + 1.3 * R() ** 1.6, 0.62));
  some(30, () => { const s = lerp(1662, 1741, R()), d = -76 + 40 * R() ** 1.4, q = inland(s, d); const r = 0.4 + 1.0 * R() ** 1.8; return q < 1.5 && q > -8 && (s < 1684 || lane(L, s, d) > r + 17) && put(s, d, r, 0.62); });
  for (let k = 0; k <= 9; k++) put(1721 + 2.9 * k + R(), 71.5 - 0.6 * k + 3 * (R() - 0.5), 1.0 + 0.8 * R(), 0.5); some(9, () => put(lerp(1720, 1746, R()), lerp(64, 73.5, R()), 0.5 + 0.6 * R(), 0.6));
  const u0 = Math.round((L.lap + 372) / L.step), u1 = Math.round((L.lap + 498) / L.step); for (let i = u0; i < u1; i += Math.round((4.5 + 5 * R()) / L.step)) { const r = 0.6 + 0.75 * R(), v = -(r + 6.2 + 3.4 * R()); put(L.S[i] - L.TD[i] * v, L.D[i] + L.TS[i] * v, r); }
  some(330, () => { const s = lerp(1650, 1747, R()), d = lerp(-74, 74, R()), q = inland(s, d), at = d < -38 ? 1 : d > 60 && s > 1722 ? 0.8 : d < 30 && s < 1668 ? 0.8 : 0.10; return q < 3 && q > -4 && R() < at && put(s, d, 0.07 + 0.22 * R() ** 2.2); }); some(46, () => { const s = lerp(1500, 1562, R()), d = lerp(-74, -30, R()), q = inland(s, d); return q < 2 && q > -3.5 && put(s, d, 0.06 + 0.16 * R() ** 2); });
  return out;
}
/** Reeds: clumps { s, d, y, h: how high, a: a random number, order: those with the smallest stay longest when they are thinned out }. All round the lagoon but for its outlet, and in the shallows at the northern end of the beach, on past the edge of the grid. */
export function reeds(at) {
  const R = rng(1204), out = [], put = (s, d, h) => { const y = at(s, d); if (y < -1.1 || y > 0.55) return; out.push({ s, d, y, h, a: R(), order: R() }); };
  for (let k = 0; k < 7200; k++) { const s = lerp(1478, 1545, R()), d = lerp(-12, 116, R()), g = pond(s, d), thick = noise(s / 7, d / 7 + 3) + 0.5 * noise(s / 2.6, d / 2.6); if (g < -1.4 || g > 5.2 + 2.2 * thick || thick < -0.42 || (s > 1530 && Math.abs(d - 21) < 9 + 3 * thick)) continue; put(s, d, lerp(2.0, 3.1, R()) * (0.86 + 0.18 * thick)); }
  for (let k = 0; k < 5200; k++) { const s = lerp(1470, 1531, R()), d = lerp(-156, -68, R()), q = inland(s, d), thick = noise(s / 8, d / 8 + 31) + 0.5 * noise(s / 2.6, d / 2.6), end = smooth(1531, 1518, s + 5 * thick); if (q > 0.6 || q < -7.5 * end - 2.5 * thick || thick < -0.35 || end < 0.1) continue; put(s, d, lerp(1.9, 3.0, R()) * (0.85 + 0.2 * thick)); }
  return out.sort((a, b) => a.order - b.order);
}
/** What of all this a truck runs into: round posts for world.trunks. A boat is a row of them. */
export function solids(W, list) {
  const out = [], post = (s, d, r, top, more) => out.push({ x: s, z: -d, r, s, d, heap: 1, top: W.gridH(s, d) + top, ...more }); for (const q of list) if (q.r > 0.42) post(q.s, q.d, q.r * 0.88, 0.9 * q.r, { rock: 1 });
  for (const [s, d, turn, l, , how] of BOATS) if (!how) for (let e = -0.40; e <= 0.41; e += 0.16) post(s + Math.cos(turn / 57.3) * l * e, d + Math.sin(turn / 57.3) * l * e, 0.40 * (1 - 0.5 * Math.abs(e)), 0.6); for (const [a, b, c, e] of NETS) for (const k of [0, 1 / 3, 2 / 3, 1]) post(lerp(a, c, k), lerp(b, e, k), 0.06, 1.8);
  for (const [s, d, , , h] of LEANING) { post(s, d, 0.02 * h, h); delete out.at(-1).heap; out.at(-1).grip = 0.5; } return out;
}
