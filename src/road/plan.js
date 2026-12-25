/* The road to Burundi, 1991: the land behind the gate of the savannah, s 480 to 1600, as a plan. x stays s and z stays -d, as on the plain.
 * LINE is the way with its heights, LAP the last lap on the palm flat, LEDGES the steps of the wall. raise() lays the land on behind the plain; thicket() says how deep a place lies in the thorns that close it on all sides, hold() what they do to a truck; zone() how green, how red and how overgrown the country is.
 * LINE and its heights are fixed: trials, trees and tests count on them. Pure arithmetic, no three.js, so that tools/test_road.mjs can drive on it in Node. It must not import savannah.js: that one imports this. */
import { noise } from '../noise.js'; import { clamp, lerp, smooth, rng, DS, DD, ND, HALF } from '../world.js'; import { trace, around } from '../yard.js'; import { lip } from '../soil.js';
const hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
export const FROM = 480, LEN = 1600, LAKE = -8.9, GOAL = 1576, DEPTH = 0.5;      // FROM: where the plain ends, LAKE: how high the lake stands, GOAL: where the banner hangs over the way, DEPTH: how much water stands over the ford (it does not rise yet)
/** The way: [s, d, how high it runs]. */
export const LINE = [[466, -9.4, -0.6], [480, -6.7, -0.6], [500, -2, -0.9], [520, 4, -1.4], [540, 8, -1.7], [570, 6, -1.7], [600, -1, -1.7], [635, -8, -1.7], [665, -6, -1.7], [685, 0, -1.6], [705, 5, -0.5], [728, 6, 0.3], [750, 3, 0.2], [762, 1, -0.1], [781, 0, -3.3], [799, 0, -3.3], [818, 1, -0.1], [832, 6, 0.4], [856, 12, 0.5], [866, 8, 0.3], [886, -4, 0], [906, -16, 0], [930, -14, 0.1], [948, 4, 0.2], [966, 20, 0.2], [988, 18, 0.2], [1004, 2, 0.3], [1020, -12, 0.4], [1040, -14, 0.4], [1058, -6, 0.5], [1071, 0, 0.5], [1081, 0, -1.5], [1087.5, 0, -1.5], [1088.1, 0, 0.5], [1100, 0, 0.8],
  [1113, 7, 4.4], [1126, 14, 8.0], [1136, 17, 8.4], [1145, 15.5, 8.8], [1151, 11, 10.4], [1172, -9, 16.8], [1180, -15, 17.2], [1190, -17, 17.4], [1199, -14.5, 17.7], [1206, -11, 19.6], [1232, 2, 26.4], [1248, 6, 27.1], [1266, 3, 27.3], [1282, -4, 26.8],
  [1294, -18, 25.4], [1304, -36, 23.6], [1314, -50, 21.9], [1327, -55, 20.6], [1338, -46, 19.4], [1344, -24, 17.3], [1348, 0, 15], [1352, 24, 12.7], [1358, 44, 10.8], [1371, 54, 9.6], [1383, 45, 8.4], [1389, 22, 6.2], [1393, 0, 4], [1397, -22, 1.8], [1404, -42, -0.1], [1417, -51, -1.4], [1429, -42, -2.7], [1437, -24, -4.5], [1448, -8, -6.2], [1462, -1, -7], [1500, 3, -7.2], [1540, 4, -7.32], [1580, 6, -7.42], [1590, 6, -8.4], [1600, 6, -9.4]];
export const LAP = { closed: 1, p: [[1456, -12], [1474, -35], [1503, -50], [1532, -52], [1556, -41], [1567, -17], [1568, 13], [1557, 38], [1533, 53], [1506, 50], [1482, 32], [1463, 9]] };
/** Ledges across the way on the wall: [metres from its foot at s 1100, height]. */
export const LEDGES = [[12, 0.20], [21, 0.20], [62, 0.25], [70, 0.25], [78, 0.25], [124, 0.25], [132, 0.25], [140, 0.30]], FOOT = 34;      // FOOT: which point of LINE the wall begins at
export const river = (d) => 790 + 7 * Math.sin(d / 24 + 1) - 7 * Math.sin(1), gully = (d) => 1087.8 + 2.4 * noise(d / 23, 3) * smooth(3, 12, Math.abs(d));      // the middle of the river, and the edge of the bank behind the dry gully, d metres to the left
/** The black cotton soil of the road: 0 outside, 1 on it. From border to border: nobody gets round it. */
export const clay = (s, d) => (s < 540 || s > 688 ? 0 : smooth(547, 551, s + 2 * noise(d / 9, 4)) * (1 - smooth(676, 681, s + 2 * noise(d / 7, 5))));

/** What kind of country it is at s, 0 to 1 each. green: how green what grows is, red: the red earth of Burundi, tall: elephant grass, wood: the forest along the river. ZONE says the same to the graphics card. */
export const zone = (s) => ({ green: smooth(500, 820, s) * (1 - 0.72 * smooth(1440, 1470, s)), red: smooth(1095, 1125, s) * (1 - smooth(1440, 1462, s)), tall: smooth(884, 894, s) * (1 - smooth(1036, 1048, s)), wood: smooth(686, 712, s) * (1 - smooth(850, 884, s)) });
export const ZONE = `vec4 zone(vec2 p){ float s = p.x; return vec4(smoothstep(500.,820.,s)*(1.-.72*smoothstep(1440.,1470.,s)), smoothstep(1095.,1125.,s)*(1.-smoothstep(1440.,1462.,s)), smoothstep(884.,894.,s)*(1.-smoothstep(1036.,1048.,s)), smoothstep(686.,712.,s)*(1.-smoothstep(850.,884.,s))); }`;      // p: s, d

/** A smooth curve through points [x, y] that never overshoots. */
export function curve(K) { const n = K.length, m = K.map((p, i) => { if (!i || i === n - 1) return 0; const a = (p[1] - K[i - 1][1]) / (p[0] - K[i - 1][0]), b = (K[i + 1][1] - p[1]) / (K[i + 1][0] - p[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); return (x) => { let i = 0; while (i < n - 2 && x > K[i + 1][0]) i++; const [a, y0] = K[i], [b, y1] = K[i + 1], h = b - a, t = clamp((x - a) / h, 0, 1), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m[i + 1]; }; }
const rise = curve([[380, -0.4], [480, -0.6], [505, -0.9], [540, -1.6], [682, -1.6], [712, 0], [760, 0.1], [866, 0.4], [1071, 0.6], [1100, 0.9], [1113, 4.4], [1126, 8.0], [1144, 9.4], [1158, 12.6], [1172, 16.6], [1196, 18.0], [1214, 21.8], [1232, 26.4], [1250, 27.4], [1276, 27.4], [1296, 25.4], [1327, 20.4], [1348, 15], [1371, 9.6], [1393, 4], [1417, -1.4], [1438, -5.6], [1452, -6.9], [1576, -7.4], [1590, -8.7], [1604, -10.2], [1700, -15], [2600, -30]]);
/** The land without its ways. Good for any place, also far outside the grid. */
export function west(s, d) {
  const ad = Math.abs(d), hill = smooth(1094, 1116, s) * (1 - smooth(1414, 1446, s)); let y = rise(s) + (1.0 * noise(s / 80 + 3, d / 80) + 0.4 * noise(s / 27, d / 27 + 7) + 0.12 * noise(s / 9, d / 9)) * smooth(480, 540, s) * lerp(0.6, 1.3, hill) * (1 - 0.7 * smooth(1436, 1456, s));
  y += hill * (5 * smooth(52, 84, ad + 5 * noise(s / 37, Math.sign(d) * 5)) + 2.6 * smooth(67.5, 69, ad + 1.6 * noise(s / 14, Math.sign(d) * 9)));      // the valley is shut on both sides. The cut bank at its edge stands behind the hedge: alone it rolled the trucks over at 30 km/h
  { const c = Math.abs(s - river(d)), h = 8.5 + 1.5 * noise(d / 19, 8), ford = 1 - smooth(2.6, 10, ad), bank = lerp(4, 19, 1 - smooth(6, 15, ad)); if (c < 60 && ad < 300) y = lerp(y, -2.75 - lerp(1.55, 0.55, ford) + 0.10 * noise(s / 1.3, d / 1.3), (1 - smooth(h - 2, h + bank, c)) * (1 - smooth(240, 300, ad))); }
  return y;
}
/** The land everywhere: that of the plain (land), into which the new one runs over its first forty metres. */
export const country = (s, d, land) => { const k = smooth(480, 522, s); return k <= 0 ? land(s, d) : k < 1 ? lerp(land(s, d), west(s, d), k) : west(s, d); };
/** The dry gully before the wall: a slope down on this side, a cut bank on the other. As long as there are no ramps to lay, a slope of earth leads up through the bank, as steep as the ramps will be. Fine, so it is worked out for every square of the grid. */
export const cut = (s, d, y) => { const g = gully(d), x = s - g; if (x < -17 || x > 6) return y; const ad = Math.abs(d), low = y - lerp(3.0, 1.80, 1 - smooth(3, 8, ad)); return x < -7 ? lerp(y, low, smooth(-15.5, -7, x)) : lerp(low, y, Math.max(smooth(0, lerp(2.4, 0.5, 1 - smooth(4, 9, ad)), x), clamp((x + 4.6) / 4.9, 0, 1) * (1 - smooth(2.8, 4.4, ad)))); };
/** How thick the grass stands, 0 to 1, where no wheels go: the same clumps as on the plain, closed where it is green, thin on black soil and red earth, hardly any on the palm flat, none in the river and on the beach. clump: 0 without the clumps, for squares too large to show them. */
export const turf = (s, d, clump = 1) => { const z = zone(s); return clamp(0.62 + (clump && 0.55 * noise(s / 3.3, d / 3.3) + 0.35 * noise(s / 11, d / 11 + 40)) + 0.35 * z.green * (1 - z.red) + z.tall, 0, 1) * (1 - 0.72 * clay(s, d)) * (1 - 0.35 * z.red) * smooth(9, 14, Math.abs(s - river(d))) * (1 - 0.78 * smooth(1446, 1470, s)) * (1 - smooth(1564, 1580, s)); };

/** How deep a place lies in the thicket that closes the land, m (nothing outside of it), and the way out of it: [deep, along s, along d]. The plain keeps its ways: beside the palm flat it stands further off. In the hills cut banks stand behind it, and at the far end is the lake. */
export function thicket(s, d) {
  const e = d < 0 ? -1 : 1, side = Math.abs(d) - wide(s, e), end = 9 + 0.8 * noise(d / 7, 2) - s;
  return end > side ? [end, 1, 0] : [side, 0, -e];
}
/** How far from the middle it begins, on the side e (1 left, -1 right). */
export const wide = (s, e) => { const task = e < 0 ? smooth(80, 92, s) * (1 - smooth(208, 220, s)) : 0; return s < 690 ? lerp(70.6, 72.6, task) + 0.6 * noise(s / 9, 3 * e) : lerp(70.6, 66.5, smooth(690, 720, s)) - 5.5 * smooth(1080, 1104, s) + 0.9 * noise(s / 11, 5 * e); };
/** What the thorns do to a truck, for every step of the physics: they hold like a net, the harder the deeper a corner of her is in them. Returns how deep. */
export function hold(t) {
  if (Math.abs(t.p[2]) < 58 && t.p[0] > 14) return 0; const m = Math.max(1, 0.8 * t.S.mass / 2200); let deep = 0; for (const x of [-0.86, 0.86]) for (const z of [2.0, -2.2]) { const r = [x, -0.35, z], p = t.point(r), [e, ns, nd] = thicket(p[0], -p[2]); if (e <= 0) continue; const w = t.velAt(r), v = Math.hypot(w[0], w[2]) + 1e-6, f = Math.min(30000, 6000 * e) * m, g = Math.min(e, 2) * v * (2500 / (v + 0.5) + 900) * m; (t.extra ||= []).push({ f: [ns * f - g * w[0] / v, 0, -nd * f - g * w[2] / v], r }); deep = Math.max(deep, e); } return deep;
}

/** Builds the new land on the squares behind the plain, whose own rows it leaves alone. land: the land of the plain. */
export function raise(W, land) {
  const C = 0.4, NS = Math.round((LEN - FROM) / C) + 1, NC = Math.round(2 * HALF / C) + 1, H = new Float32Array(NS * NC), turfs = new Float32Array(NS * NC), G = { ns: NS, nd: NC, ds: C, dd: C, d0: -HALF }; for (let i = 0, k = 0; i < NS; i++) for (let j = 0; j < NC; j++, k++) { const s = FROM + i * C, d = j * C - HALF; H[k] = country(s, d, land); turfs[k] = turf(s, d); }
  // the way: its heights come from LINE, and the land beside it is cut down or filled up to it
  const L = trace({ p: LINE.map(([s, d]) => [s, d]) }), Y = new Float32Array(L.n + 1), yk = []; { let i = 0; LINE.forEach((p, q) => { while (i < L.n && L.K[i] < q) i++; yk.push([i * L.step, p[2]]); }); const f = curve(yk), old = (s, d) => W.gridH(Math.min(s, FROM), d); for (let k = 0; k <= L.n; k++) { const s = L.S[k]; Y[k] = s < 510 ? lerp(old(s, L.D[k]), f(k * L.step), smooth(478, 508, s)) : f(k * L.step); } } L.Y = Y; L.w = 2.4; L.at = (q) => yk[q][0];
  const loop = trace(LAP); loop.w = 3.4; W.lines.west = L; W.lines.lap = loop; const shift = (T) => ({ ...T, S: T.S.map((s) => s - FROM) }), R = shift(loop), T = shift(L);
  { const g = new Float32Array(loop.n + 1), y = loop.Y = new Float32Array(loop.n + 1), a = 40; const at = (s, d) => H[clamp(Math.round((s - FROM) / C), 0, NS - 1) * NC + clamp(Math.round((d + HALF) / C), 0, NC - 1)]; for (let i = 0; i <= loop.n; i++) g[i] = at(loop.S[i], loop.D[i]); for (let i = 0; i <= loop.n; i++) { let z = 0; for (let j = -a; j <= a; j++) z += g[(i + j + loop.n) % loop.n]; y[i] = z / (2 * a + 1); } around(R, 8, G, (k, u, v) => { const e = Math.max(0, Math.abs(v) - 3.4), z = y[clamp(Math.round(u / loop.step), 0, loop.n)]; H[k] = lerp(z, H[k], smooth(0, 4, e)); }); }
  around(T, 16, G, (k, u, v, end) => { if (end) return; const i = clamp(Math.round(u / L.step), 0, L.n), y = Y[i], s = L.S[i], ford = smooth(746, 760, s) * (1 - smooth(820, 832, s)), e = Math.max(0, Math.abs(v) - 2.6 - 3.4 * ford); if (s > 1572) { const t = 1 - smooth(1574, 1583, s); H[k] = lerp(H[k], clamp(H[k], y - e * 0.75, y + e * 1.05), t); return; } if (ford > 0.5 && Math.abs(s - river(L.D[i])) < 11) return; if (s > 1072 && s < 1090) { const z = lerp(0.5, 0.75, (s - 1072) / 18); H[k] = lerp(z, H[k], smooth(0.5, 5, e)); return; } H[k] = clamp(H[k], y - e * 0.75, y + e * 1.05); if (e < 0.01) H[k] = y; });
  // on the fine squares: first where the wheels go, on the way and round the lap (h keeps how deep their tracks are until the land comes under them)
  const { h, soft, black, rock, road, line, sand, grass } = W, N0 = Math.round(FROM / DS), K0 = N0 * ND, F = { ns: W.ns - N0, nd: ND, ds: DS, dd: DD, d0: -HALF }, spot = (k) => [FROM + Math.floor(k / ND) * DS, (k % ND) * DD - HALF];
  around(R, 4.6, F, (k, u, v) => { const [s, d] = spot(k), on = 1 - smooth(-0.8, 0.8, Math.abs(v) - 3.4 + 0.6 * noise(s / 2.3, d / 2.3)); k += K0; road[k] = 255 * on; line[k] = 255 * on * clamp(0.45 + 0.4 * noise(s / 3.1, d / 3.1) + 0.5 * hump(v, 0.5 * noise(u / 21, 7), 1.9), 0, 1); });
  around(T, 3.2, F, (k, u, v, end) => { if (end || k < ND) return; const [s, d] = spot(k), on = (1 - smooth(-0.5, 0.5, Math.abs(v) - 2.2 + 0.35 * noise(s / 1.9, d / 1.9))) * smooth(8, 12, Math.abs(s - river(d))) * (1 - smooth(1560, 1576, s)); if (on <= 0) return; k += K0; const wob = 0.22 * noise(u / 17, 1), r = hump(v - wob, 0.74, 0.40) + hump(v - wob, -0.74, 0.40); road[k] = Math.max(road[k], 255 * on); line[k] = Math.max(line[k], 255 * on * clamp(1.25 * r + 0.25 + 0.3 * noise(s / 2.3, d / 2.3), 0, 1)); h[k] = on * 0.03 * (0.35 * hump(v - wob, 0, 0.36) - r * (1 + 0.5 * noise(u / 9, 4))); });
  // then the land itself, drawn out smoothly from the coarse squares, with small lumps out of a strip of 100 m that repeats without a seam
  const cub = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], col = Array.from({ length: ND }, (_, j) => { const v = clamp((j * DD) / C, 1, NC - 3.001), b = v | 0; return [b, v - b, ...cub(v - b)]; }), LONG = 500, lump = new Float32Array(LONG * ND);
  for (let i = 0; i < LONG; i++) { const f = smooth(420, LONG, i); for (let j = 0; j < ND; j++) { const d = j * DD - HALF, at = (s) => noise(s * 1.7, d * 1.7) + 0.6 * noise(s * 3.9, d * 3.9); lump[i * ND + j] = f > 0 ? lerp(at(i * DS), at((i - LONG) * DS), f) : at(i * DS); } }
  for (let i = N0 + 1; i < W.ns; i++) {
    const s = i * DS, u = clamp((s - FROM) / C, 0, NS - 1.001), a = u | 0, t = u - a, w = cub(t), [r0, r1, r2, r3] = [0, 1, 2, 3].map((q) => clamp(a - 1 + q, 0, NS - 1) * NC), near = smooth(480, 484, s), l0 = (i % LONG) * ND, mud = s > 540 && s < 688, dry = s > 1070 && s < 1100, shore = smooth(1578, 1588, s); let k = i * ND;
    for (let j = 0; j < ND; j++, k++) {
      const q = col[j], b = q[0], c0 = q[2], c1 = q[3], c2 = q[4], c3 = q[5], on = road[k] / 255, d = j * DD - HALF; let y = w[0] * (H[r0 + b - 1] * c0 + H[r0 + b] * c1 + H[r0 + b + 1] * c2 + H[r0 + b + 2] * c3) + w[1] * (H[r1 + b - 1] * c0 + H[r1 + b] * c1 + H[r1 + b + 1] * c2 + H[r1 + b + 2] * c3) + w[2] * (H[r2 + b - 1] * c0 + H[r2 + b] * c1 + H[r2 + b + 1] * c2 + H[r2 + b + 2] * c3) + w[3] * (H[r3 + b - 1] * c0 + H[r3 + b] * c1 + H[r3 + b + 1] * c2 + H[r3 + b + 2] * c3); if (dry) y = cut(s, d, y);
      const m = mud ? clay(s, d) : 0, g = lerp(lerp(turfs[r1 + b], turfs[r1 + b + 1], q[1]), lerp(turfs[r2 + b], turfs[r2 + b + 1], q[1]), t); h[k] = y + near * h[k] + lerp(0.026, 0.012, on) * (1 - 0.6 * m) * lump[l0 + j] * near; soft[k] = m > 0.5 ? 0.004 : 0.012; black[k] = 255 * m; grass[k] = 255 * g * (1 - on * (line[k] > 95 ? 1 : 0.7)); if (shore > 0) sand[k] = 255 * shore;
    }
  }
  // the ledges of the wall: a step in the ground, and a round bar let into its edge, so that a tyre hooks over it
  const u0 = L.foot = L.at(FOOT); for (const [x, up] of LEDGES) {
    const i = Math.round((u0 + x) / L.step), s0 = L.S[i], d0 = L.D[i], ts = L.TS[i], td = L.TD[i]; for (let a = Math.round((s0 - 7) / DS); a <= (s0 + 7) / DS; a++) for (let b = Math.round((d0 - 7 + HALF) / DD); b <= (d0 + 7 + HALF) / DD; b++) { const s = a * DS - s0, d = b * DD - HALF - d0, f = s * ts + d * td, v = d * ts - s * td; if (Math.abs(v) > 5.8 || f < -5.6 || f > 6) continue; const e = 1 - smooth(4.2, 5.2, Math.abs(v)), k = a * ND + b, bare = smooth(0.1, 0.8, Math.min(f + 5, 5.4 - f, 5.1 - Math.abs(v)) + 1.2 * noise(a * DS / 1.7, b * DD / 1.7)); if (f > -5 && f < 5.4) h[k] += e * up * (f < 0 ? -0.5 * smooth(-5, 0, f) : 0.5 * (1 - smooth(0, 5.4, f))); rock[k] = Math.max(rock[k], 255 * bare); road[k] *= 1 - bare; line[k] *= 1 - bare; grass[k] *= 1 - bare; if (bare > 0.5) soft[k] = 0; }
    const p = (v) => [s0 - td * v, d0 + ts * v], y = (v) => { const [s, d] = p(v); return W.gridH(s + ts * 0.25, d + td * 0.25); }; lip(W, p(-4), p(4), y(-4), y(4), 0.10); W.beams.at(-1).edge = 1;      // edge: not a log, and not to be drawn as one
  }
  // the water: a river that stands still so far, and the lake
  let bed = 1e9; for (let s = 783; s < 797; s++) bed = Math.min(bed, W.gridH(s, 0)); W.level = bed + DEPTH; const run = 0.5 + 0.9 * DEPTH; W.water = { y: (x, z) => (x > 1586 ? LAKE : x > 760 && x < 820 && Math.abs(z) < 300 && Math.abs(x - river(-z)) < 17 ? W.level : -1e9), flow: (x, z) => { if (x > 1000) return 0; const k = (x - river(-z)) / 10; return run * (1.5 - clamp(k * k, 0, 1)); } };
  return { L, loop };
}

// ---------- what grows along the road ----------
/** Trees that the cable goes to, beside the black plain, the ford and the wall: [metre of the way, m to its left, kind, height]. They may be dressed otherwise, but not moved. */
const TREES = [[62, 7.5, 'umbrella', 6.4], [89, -7.5, 'umbrella', 5.4], [103, 8, 'umbrella', 5.0], [117, -8, 'umbrella', 5.7], [131, 7.5, 'umbrella', 5.2], [145, -7.5, 'umbrella', 5.5], [159, 8, 'umbrella', 5.1], [173, -8, 'umbrella', 5.8], [187, 7.5, 'umbrella', 5.2], [201, -7.5, 'umbrella', 5.5], [215, 8, 'umbrella', 6.2], [229, -8, 'umbrella', 7.4],
  [279, 8.5, 'umbrella', 9.6], [293, -8.5, 'palm', 13], [301, 9.5, 'umbrella', 8.8], [356, -9, 'umbrella', 9.2], [363, 9, 'palm', 12], [374, -7.5, 'umbrella', 9.8], [386, 8, 'umbrella', 8.4],
  [685, 6.8, 'candle', 5.6], [696, -6.6, 'umbrella', 5.6], [710, 6.8, 'umbrella', 6.0], [722, -7, 'umbrella', 6.6], [735, 7, 'umbrella', 5.8], [748, -6.8, 'candle', 5.8], [760, 6.8, 'umbrella', 5.7], [772, -7, 'umbrella', 6.2], [786, 7.2, 'umbrella', 6.4], [799, -6.8, 'umbrella', 5.6], [811, 6.8, 'umbrella', 5.8], [824, -6.8, 'candle', 5.6], [837, 7, 'umbrella', 6.4], [850, -7.4, 'umbrella', 6.8]];
/** All trees and shrubs of the road, as plants() in savannah.js has them for the plain: { kind, s, d, h, r, room, yaw, lean }. The same every time. */
export function grown(W) {
  const R = rng(9112), out = [], L = W.lines.west, Q = W.lines.lap, put = (kind, s, d, h, r, room) => out.push({ kind, s, d, h, r, room, yaw: R() * 6.2832, lean: (R() - 0.5) * 0.16 }), thick = { umbrella: (h) => 0.10 + 0.014 * h, palm: (h) => 0.02 * h, candle: () => 0.27, bush: () => 0.03, thorn: () => 0.035 };
  for (const [u, v, kind, h] of TREES) { const i = Math.round(u / L.step); put(kind, L.S[i] - L.TD[i] * v, L.D[i] + L.TS[i] * v, h, kind === 'umbrella' ? 0.16 + 0.012 * h : thick[kind](h), 7); }
  const clear = (s, d, m) => [L, Q].every((T) => { for (let i = 0; i <= T.n; i += 8) if (Math.abs(T.S[i] - s) < T.w + m && Math.hypot(T.S[i] - s, T.D[i] - d) < T.w + m) return false; return true; }), alone = (s, d, m) => out.every((q) => Math.abs(q.s - s) > 16 || Math.hypot(q.s - s, q.d - d) > (m + q.room) / 2);
  /** n of a kind between s0 and s1, room metres apart and m metres off the ways. size: [lowest, highest] */
  const sow = (n, kind, s0, s1, room, m, size, ok = () => true) => { for (let k = 0, c = 0; k < 14 * n && c < n; k++) { const s = lerp(s0, s1, R()), d = (R() - 0.5) * 2 * (wide(s, 1) - 1.5), h = lerp(...size, R()); if (Math.abs(s - river(d)) < 12.5 || (s > 1066 && s < 1096) || !ok(s, d) || !clear(s, d, m) || !alone(s, d, room)) continue; c++; put(kind, s, d, h, thick[kind](h), room); } };
  sow(7, 'umbrella', 486, 546, 14, 5, [5, 8.4]); sow(24, 'bush', 484, 548, 4, 2, [0.9, 2.2]); sow(46, 'thorn', 552, 674, 5, 5.5, [1.2, 2.6]);
  sow(34, 'umbrella', 690, 772, 7.5, 5, [7, 11]); sow(16, 'palm', 740, 846, 7, 5, [10, 15], (s, d) => Math.abs(s - river(d)) < 34); sow(34, 'umbrella', 806, 884, 7.5, 5, [7, 11]); sow(70, 'bush', 690, 884, 3.4, 2.6, [1.1, 2.6]);
  sow(11, 'umbrella', 890, 1062, 16, 6, [6, 9.5]); sow(8, 'bush', 1046, 1066, 4, 2, [1, 2]);
  sow(26, 'umbrella', 1100, 1440, 12, 5, [4.8, 7.6]); sow(9, 'candle', 1100, 1440, 14, 4.5, [4.8, 6.6]); sow(150, 'bush', 1100, 1444, 3.6, 1.6, [0.9, 2.3]);
  sow(26, 'palm', 1452, 1572, 9, 5.5, [9, 15], (s, d) => { const x = s - 1460, y = d + 3, u = clamp((x * 23 - y * 38) / 1973, 0, 1); return Math.hypot(x - 23 * u, y + 38 * u) > 8; });      // none where one turns off to the last lap
  sow(22, 'bush', 1450, 1566, 5, 4, [0.8, 1.7]); return out;
}
/** The thicket as one sees it: a bush every three metres along its edge, and a second row behind the gaps of the first. It is low enough to look over. */
export function hedge() {
  const R = rng(778), out = [], put = (s, d) => { if (Math.abs(s - river(d)) > 14) out.push({ kind: 'hedge', s, d, h: 1.6 + 0.8 * R(), r: 0.03, yaw: R() * 6.2832, lean: 0 }); };
  for (const e of [1, -1]) for (let s = 10; s < 1588; s += 3) { const a = s + (R() - 0.5), b = s + 1.5 + (R() - 0.5); put(a, e * (wide(a, e) + 1.0 + 0.5 * R())); put(b, e * (wide(b, e) + 3.2 + 0.8 * R())); }
  for (let d = -69; d <= 69; d += 3) { put(7.6 + 0.8 * noise(d / 7, 2) - 0.5 * R(), d + R() - 0.5); put(5.4 - 0.8 * R(), d + 1.5 + R() - 0.5); } return out;
}
