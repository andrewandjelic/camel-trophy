/* The way down from the Abra del Acay, 1994: a bowl full of snow behind the pass, five hairpins down to a cleft in the mountain, the frozen brook in the cleft, and out of it the plain with the railway and the salt. The land as arithmetic, no three.js; andes.js puts it together with the last bend below the pass, which lies at the upper end of the same strip.
 * The places are those of the event (design-1994/RECON.md: over the Acay to San Antonio de los Cobres, beside the railway to the clouds, over the Salar de Arizaro), only that a hundred miles have become two (ASSUMED, as on the road to Burundi). What each stretch is for, and in which order, is written in docs/DESIGN.md.
 * s falls on the way down: the pass lies at 1,450, the cleft at 850 to 690, the salt from 545 on. OFF: so many metres lie before the old strip. Two rooms: whoever is above CUT sees the mountain, whoever is below it the plain, and nobody sees both, for in the cleft one sees only rock. */
import { clamp, lerp, smooth, noise } from './world.js'; import { curve } from './road/plan.js';
export const OFF = 1250, CUT = 785, SALT = -41, LIP = 1143;
/** A curve that is asked millions of times, always for one of the lines of the grid: worked out once for each, and read from a table. */
const often = (f, a = 0, b = 1750, st = 0.2) => { const T = Float64Array.from({ length: Math.round((b - a) / st) + 1 }, (_, i) => f(a + i * st)); return (s) => { const u = (s - a) / st, i = Math.round(u); return i >= 0 && i < T.length && Math.abs(u - i) < 1e-6 ? T[i] : f(s); }; };
/** A bank that begins at x = 0 and is as steep as slope after soft metres. */
export const bank = (x, soft, slope) => (x <= 0 ? 0 : x < soft ? slope * x * x / (2 * soft) : slope * (x - soft / 2));
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; }, smax = (a, b, k) => -smin(-a, -b, k);

// ---------- the plan ----------
/** The bottom of the valley, by s: how high. */
export const axis = often(curve([[-400, SALT], [545, SALT], [600, -39.6], [660, -37], [700, -34.6], [755, -31.2], [815, -27], [850, -24.2], [870, -20.8], [900, -14.2], [950, -2.8], [1000, 8.7], [1050, 20.2], [1085, 28.2], [1110, 33.6], [1126, 36.6], [1141, 39.3], [1160, 39.7], [1180, 40.4], [1210, 42.2], [1238, 44.8], [1262, 47.2], [1285, 49.6], [1310, 51.6], [1340, 53.2]]));
/** The middle of the bowl, and of the valley below it; how wide the level part is to either side; how steep its sides get, towards the valley of La Poma and towards the mountain. */
export const mid = often(curve([[900, 0], [1080, 0], [1120, -4], [1143, -9], [1175, -21], [1210, -35], [1238, -46], [1270, -58], [1310, -64]])), wide = often(curve([[860, 14], [900, 46], [1090, 46], [1130, 17], [1160, 14], [1230, 11], [1300, 6]])), left = often(curve([[850, 1.0], [900, 0.86], [980, 0.62], [1060, 0.56], [1120, 0.42], [1160, 0.36], [1300, 0.36]])), right = often(curve([[850, 1.0], [900, 0.80], [1000, 0.52], [1100, 0.42], [1160, 0.33], [1300, 0.30]]));
/** The crest between the bowl and the valley one has come up from: where, and how high. */
const crestD = often(curve([[850, 128], [950, 116], [1050, 96], [1090, 71], [1130, 47], [1170, 24], [1210, 3], [1238, -9], [1270, -27], [1305, -46], [1340, -60]])), crestY = often(curve([[850, 47], [1000, 44], [1090, 44], [1130, 45.4], [1170, 46.8], [1210, 48], [1238, 49.2], [1270, 50.4], [1305, 51.6], [1340, 53]]));
/** The first leg of the road up, below that crest. */
const lowD = often(curve([[1100, 150], [1160, 116], [1200, 90], [1230, 72], [1250, 64], [1295, 61], [1330, 51], [1360, 51]])), lowY = often(curve([[1100, -9], [1160, -5.6], [1200, -3.6], [1230, -1.6], [1250, 0], [1295, 2.6], [1330, 5.2], [1360, 7.2]]));
/** The middle of the cleft, and half its width at the bottom. */
export const cleft = often(curve([[660, -2], [684, 2], [696, -2], [707, -11], [719, -19], [732, -23], [746, -22], [760, -20.5], [772, -17.5], [781, -8], [790, 5], [801, 15.5], [815, 19], [832, 12], [848, 2], [870, 0]])), gap = often((s) => 4.8 + 1.0 * noise(s / 13, 3.3) + 2.1 * smooth(728, 740, s) * smooth(788, 774, s) + 7 * smooth(838, 862, s) + 30 * smooth(714, 680, s));

// ---------- the land ----------
/** What rain and frost have made of the land (assets/gorge.bin, tools/make_gorge.mjs): so much higher or lower it lies than the sums below say. NEARBY: for every metre, the mountain with the cleft in it and the sides of the valley above. BEHIND: for every eight metres, the mountains one sees over it from the salt. */
export const NEARBY = { s0: 540, d0: -320, ns: 521, nd: 641, cell: 1 }, BEHIND = { s0: 790, d0: -1440, ns: 201, nd: 361, cell: 8 }; let WORN = null; export const wear = (buffer) => { WORN = new Int16Array(buffer); };
const taken = ({ s0, d0, ns, nd, cell }, from) => (s, d) => {
  const a = (s - s0) / cell, b = (d - d0) / cell; if (!WORN || !(a >= 1 && b >= 1 && a < ns - 2 && b < nd - 2)) return 0; const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, w0 = ((2 - f) * f - 1) * f, w1 = (3 * f - 5) * f * f + 2, w2 = ((4 - 3 * f) * f + 1) * f, w3 = (f - 1) * f * f, v0 = ((2 - g) * g - 1) * g, v1 = (3 * g - 5) * g * g + 2, v2 = ((4 - 3 * g) * g + 1) * g, v3 = (g - 1) * g * g, k = from + (i - 1) * nd + j - 1, row = (q) => v0 * WORN[q] + v1 * WORN[q + 1] + v2 * WORN[q + 2] + v3 * WORN[q + 3];
  return (w0 * row(k) + w1 * row(k + nd) + w2 * row(k + 2 * nd) + w3 * row(k + 3 * nd)) * 0.005;
};
const rained = taken(NEARBY, 0); export const worn = (s, d) => { const w = rained(s, d); return w < 0 && s > 849 && s < 861 ? w * lerp(1, 0.15, smooth(849, 851.5, s) * smooth(861, 858, s) * smooth(58, 42, Math.abs(d))) : w; }, behind = taken(BEHIND, NEARBY.ns * NEARBY.nd);      // on the lowest step of its face hardly any of it is left: there the rain had dug a trench of nine metres that led nowhere, a crater behind the rim on either side of the mouth
/** The valley: level at the bottom, banks to either side, on the left as far as the crest and down behind it. */
export function valley(s, d) {
  const y = axis(s), c = mid(s), w = wide(s), x = d - c; if (x <= 0) return smin(y + 0.0011 * Math.min(60, -x) ** 2 * smooth(1120, 1080, s) + bank(-x - w, 20, right(s)), 63 + 7 * noise(s / 90, d / 70), 9);
  const a = y + 0.0011 * Math.min(60, x) ** 2 * smooth(1120, 1080, s) + bank(x - w, 20, left(s)), D = crestD(s), Y = crestY(s), k = Math.max(0.5, (Y - lowY(s) - 0.75) / Math.max(20, lowD(s) - D)); return smin(a, Y - k * (d - D), 5);
}
/** The mountain that shuts the valley, before anything has cut through it: a face towards the zigzag, a top, and a slope towards the plain with two spurs, on which the railway comes to the cleft and leaves it again. */
const foot = (d) => { const ad = Math.abs(d); return 692 - 60 * smooth(34, 60, ad) + 5 * noise(d / 17, 8) * smooth(64, 50, ad) - (ad > 100 ? smooth(100, 300, ad) * (55 * noise(d / 190, 4) + 22 * noise(d / 70, 7)) : 0); }, top = (s, d) => 47 + 8 * noise(s / 60, d / 50 + 9) + 0.05 * Math.min(200, Math.abs(d)), front = (s, d) => { const t = 1.12 * (858 + 5 * noise(d / 15, 2.2) - 8 * Math.max(0, noise(d / 31, 5.1)) - s); return beds(-25 + t, s, d, 0.6) + 3.8 * smooth(1.6, 3.6, t); };      // it stands on a step as high as a truck: without that it was a ramp, and whoever came down fast flew off it
/** How far a place lies before the foot of that face, m: below zero in the rock. */
export const before = (s, d) => s - (856.6 + 5 * noise(d / 15, 2.2) - 8 * Math.max(0, noise(d / 31, 5.1)));
const block = (s, d) => smin(smin(front(s, d), -52 + bank(s - foot(d) + 10.7, 9, 1.5), 6), top(s, d), 10);      // its floor lies well below the plain, or the plain would begin with a step where the mountain is first asked for
/** The same mountain for whoever stands on one side of it, as if it went on behind its crest: seen from the zigzag, and from the plain. */
export const beyondIt = [(s, d) => smin(front(s, d), top(s, d), 10), (s, d) => { const x = s - 800; if (x <= 0) return lerp(block(s, d), top(s, d), smooth(753, 788, s)); const r = 1 - Math.abs(noise(s / 430 + 3, d / 330)), q = 1 - Math.abs(noise(s / 170, d / 150 + 6)); return top(s, d) + 420 * (1 - Math.exp(-x / 800)) * (0.62 + 0.5 * r * r) + smooth(0, 160, x) * (46 * r * q * q + 12 * noise(s / 90, d / 70)); }];
/** What closes the cleft for whoever stands outside of it and could look over its rim: from s = a on its bottom climbs up to the top of the mountain, behind the bend where nobody sees it from close by. room: as above. */
export const lid = (room, s, d) => { const y = beyondIt[room](s, d), t = room ? smooth(800, 756, s) : smooth(742, 788, s), z = Math.min(y, cutting(s, d, y)), e = worn(s, d) * (room ? smooth(815, 795, s) : smooth(705, 725, s)); return (t <= 0 ? y : lerp(y, z, t)) + e * (z < y - 0.4 ? t : 1); };
/** Rock that was laid down in beds: y, a slope that rises evenly, becomes steep faces with narrow ledges between them, every BED metres one, and the whole leans a little. much: 0 to 1, how upright the faces are. */
const BED = 11, TURN = 2 * Math.PI; export const beds = (y, s, d, much = 0.8) => y + much * BED / TURN * Math.sin(TURN * (y / BED + 0.011 * s + 0.004 * d + 0.30 * noise(s / 41, d / 37 + 2)));
/** What the brook has cut: a slot with upright walls of twelve metres, a ledge, and above it the beds of the mountain, k times as steep as wide. So steep that the cut has closed again well before the edge of the strip: beyond it nothing is cut. x: metres from its foot. */
const slot = (x, k, s, d) => (x <= 0 ? 0 : x < 2.4 ? 5.1 * x - 0.1 * x * x : x < 4.6 ? 11.7 + 0.5 * (x - 2.4) : 12.8 + Math.max(0.3 * (x - 4.6), beds((x - 4.6) * k, s, d) - beds(0, s, d)));
/** What the rain has cut into the bluff behind the railway: a gully every nine metres, with smaller ones between them. */
const gully = (s, d) => { const x = s + 5 * noise(s / 31, d / 24), a = 1 - Math.abs(2 * ((x / 9.3 + 0.35 * noise(s / 13, 3)) % 1 + 1) % 2 - 1), b = 1 - Math.abs(2 * ((x / 3.7 + 0.5 * noise(s / 6, 8)) % 1 + 1) % 2 - 1); return (2.1 * a ** 1.6 + 0.65 * b ** 1.4) * smooth(118, 88, d); };
/** The plain: a fan of gravel before the cleft, then nothing but salt. On the left, behind the railway, a bluff of banded clay. */
export function plain(s, d) { const y = axis(s), ad = Math.abs(d), fan = 1.6 * smooth(560, 660, s) * smooth(60, 8, ad), hills = bank(d - 77, 9, 0.62) * smooth(-60, 40, s); return y + fan + (hills > 0 ? smin(hills, 9 + 4 * noise(s / 46, 5) + 0.02 * (d - 77), 5) - gully(s, d) * smooth(0.4, 5, hills) : 0) + (0.16 * noise(s / 21, d / 21 + 5) + 0.05 * noise(s / 5.3, d / 5.3)) * smooth(520, 590, s + 0.4 * Math.max(0, d - 40)); }
/** Under each end of the viaduct a buttress of rock comes out of the mountain, for its gate to stand on. */
const pier = (s, d) => BRIDGE.y - 5.6 + 0.9 * noise(s / 3.1, d / 3.7) - 1.9 * Math.max(0, Math.abs(s - BRIDGE.s) - 5.2) - 2.1 * Math.max(0, 51.2 - Math.abs(d));
/** Height of the land of the way down, for any place, without the cut of the cleft and without the lip. */
export function fall(s, d) { if (s > 862) return valley(s, d); const b = s > 590 ? block(s, d) : -99, o = smooth(850, 700, s), y = o >= 1 ? plain(s, d) : lerp(valley(s, d), plain(Math.min(s, 700), d) - axis(Math.min(s, 700)) + axis(s), o); const k = lerp(6, 1.3, smooth(765, 800, s)); return Math.max(b > y - k ? smax(y, b, k) : y, s > 648 && s < 688 ? pier(s, d) : -99); }
/** Outside of its two bends, straight ahead for somebody who comes over the ice too fast, the brook has washed a hollow into the wall, and it is full of snow that has blown in: [s, d, r]. */
export const HOLLOWS = [[800, 26, 8], [704, -22.5, 7.5]];
/** How far into one of the hollows a place lies, m. */
export const nook = (s, d) => { let v = 0; for (const [a, b, r] of HOLLOWS) if (Math.abs(s - a) < r) v = Math.max(v, r - Math.hypot(s - a, d - b)); return v; };
/** How far a place is from the foot of the wall, m: below zero on the bottom of the cleft. */
export const wall = (s, y) => { const c = cleft(s), d = y + 0.9 * noise(s / 6.5, y > c ? 4 : 9); return Math.min(Math.abs(d - c) - gap(s), ...HOLLOWS.map(([a, b, r]) => Math.hypot(s - a, d - b) - r)); };
/** The same for whoever walks along it (gorge.js): round where a hollow opens in the wall, not with a corner. */
export const rim = (s, y) => { const c = cleft(s), d = y + 0.9 * noise(s / 6.5, y > c ? 4 : 9); return HOLLOWS.reduce((v, [a, b, r]) => smin(v, Math.hypot(s - a, d - b) - r, 3), Math.abs(d - c) - gap(s)); };
/** The same with the cleft cut into it: fine work, for each square of the grid. e: how the rain has worn that place (it is in y already). */
export function cutting(s, d, y, e = 0) { const all = smooth(664, 688, s); if (all <= 0 || s > 872) return y; const x = wall(s, d), n = 0.9 * noise(s / 3.1, d / 4.4) * smooth(0.3, 2, x), k = 2.3 + 0.45 * noise(s / 24, d > 0 ? 1 : 2); return Math.min(y, lerp(y, axis(s) + slot(x, k, s, d) + n + e, all)); }
/** The lip the wind has built of the snow at the lower end of the bowl: up over seventeen metres to the height of a man, and off. Beside it, on the left, the road goes down without one. */
export const lip = (s, d) => { const x = LIP - s, e = d - mid(s), w = smooth(-34, -26, e) * (1 - smooth(4, 9, e)); return w <= 0 ? 0 : w * (x < 0 ? 2.0 * clamp((x + 17) / 17, 0, 1) ** 2.1 : 2.0 * clamp(1 - x / 5, 0, 1) ** 1.2); };

// ---------- the road ----------
const turn = (s, d, r, side) => [[r, 0], [0.7071 * r, 0.7071 * r], [0, r], [-0.7071 * r, 0.7071 * r], [-r, 0]].map(([a, b]) => [s + a, d + side * b]), R = 10.5;
/** Where the five hairpins turn: [s, d, 1 for a turn to the left]. */
export const TURNS = [[1084, 44, 1], [1040, -44, -1], [996, 44, 1], [952, -44, -1], [908, 44, 1]];
/** From the pass on: through the bowl, five hairpins, the cleft, under the viaduct, over the rails, a third of a mile beside them, and back over them on to the salt. */
export const WAY = [[1415, -61], [1375, -65], [1340, -63], [1308, -61], [1285, -59], [1262, -54], [1238, -45], [1210, -33], [1178, -17], [1154, 0], [1136, 9], [1118, 20], [1104, 33], ...TURNS.flatMap(([s, d, e]) => turn(s, d, R, e)), [884, 28], [868, 8], [850, 1], ...[832, 815, 801, 790, 781, 772, 760, 746, 732, 719, 707, 696].map((s) => [s, cleft(s)]), [684, 1], [664, -5], [640, -10], [618, -8], [600, 4], [587, 22], [575, 42], [562, 57], [545, 66], [520, 68], [400, 68], [260, 68], [146, 68], [126, 66], [111, 57], [101, 44], [94, 28], [92, 10], [97, -12], [108, -32], [124, -44], [144, -48]];
/** Round the salt: two straights of 360 m and two bends. */
export const LAP = { closed: true, p: [[140, -48], [230, -48], [350, -48], [450, -48], [480, -42], [502, -26], [510, -6], [502, 14], [480, 30], [450, 36], [350, 36], [230, 36], [130, 36], [100, 30], [78, 14], [70, -6], [78, -26], [100, -42]] };
/** Where the rails lie: on the plain, and high over the mouth of the cleft. */
export const RAIL = { d: 59, y: SALT + 0.95 }, RAILS = [[668, 152], [632, 124], [602, 97], [578, 74.5], [556, 62.5], [528, 59], [400, 59], [200, 59], [0, 59], [-300, 59], [-630, 59]], BRIDGE = { s: 668, y: -9.5, half: 74 };
/** How much of the road somebody has built: nothing in the bowl, where only poles stand in the snow, and nothing on the salt. */
export const built = (s, d) => (s > 1120 ? smooth(1290, 1335, s) + smooth(1140, 1121, s) : 1 - smooth(52, 40, d) * smooth(150, 135, s));

/** Where the house of round stones stands, beside the road before the cleft. */
export const HUT = { s: 628, d: -42, a: 0.5 };

// ---------- what lies on it ----------
/** How much snow, 0 to 1, and how deep, m: all over the bowl; on the zigzag in the shade and in the hollows, less and less of it; none below. */
export function snowed(s, d, n3, n4) {
  if (s > 1330 || s < 862) return [0, 0]; const bowl = smooth(1330, 1288, s) * smooth(1112, 1140, s) * (1 - smooth(-6, 3, d - crestD(s) + 2 * n4)), low = smooth(1140, 1112, s) * (1 - smooth(-9, -2, d - crestD(s) + 2 * n4)), line = lerp(0.95, -0.55, smooth(1090, 884, s)), patch = low * smooth(-0.12, 0.14, line + noise(s / 26 + 7, d / 33) + 0.32 * n4 + 0.10 * n3), v = Math.min(1, bowl + patch); return [v, v <= 0 ? 0 : bowl > patch ? (0.048 + 0.02 * n4) * lerp(1, 0.6, smooth(22, 14, Math.abs(s - LIP - 6))) + 0.095 * smooth(9, 30, Math.abs(d - mid(s))) : (0.058 + 0.026 * n4) * smooth(0.2, 0.9, patch)];
}
/** The brook in the cleft: 1 where there is ice, and how thick it is: under THIN of it lies water. */
export const THIN = { s0: 742, s1: 772 };
export function frozen(s, d, n3) { if (s < 688 || s > 846) return 0; const e = wall(s, d); return smooth(0.16, -0.22, e + 0.12 * n3) * Math.max(smooth(844, 838, s) * smooth(804, 811, s), smooth(781, 775, s) * smooth(728, 735, s)); }
/** The middle of the path of white ice on the lower stretch, four and a half metres wide, that goes from one wall to the other and back. */
export const path = (s) => cleft(s) + (gap(s) - 2.5) * 0.9 * Math.sin((s - THIN.s0) / (THIN.s1 - THIN.s0) * 4.6 + 0.4);
/** Where the ice is thin, 0 to 1: all over that stretch but for that path. */
export function thin(s, d) { const e = smooth(THIN.s0 - 3, THIN.s0 + 2, s) * smooth(THIN.s1 + 3, THIN.s1 - 2, s); if (e <= 0) return 0; return e * smooth(2.9, 3.35, Math.abs(d - path(s)) + 0.25 * noise(s * 0.9, d * 0.9)); }      // 2.9: with 2.55 somebody who crept along the white came out of the first bend half a metre wide, and broke in three times
/** Salt, from its shore on. */
export const salty = (s, d, n3, n4) => smooth(556, 541, s + 5 * n4 + 1.5 * n3) * smooth(51, 45, d + 1.6 * n4 + 0.5 * n3);
/** Dark patches: wet salt that carries less. They lie in the way of whoever takes the short line through the bends. */
export const DAMP = [[300, -44, 34, 6], [392, 30, 30, 7], [474, -20, 13, 10], [205, 40, 24, 5], [98, 2, 12, 9], [260, -4, 40, 13], [420, -12, 22, 9]];
export const damp = (s, d, n4) => { let v = 0; for (const [a, b, c, e] of DAMP) { const x = (s - a) / c, y = (d - b) / e, q = x * x + y * y; if (q < 1.7) v = Math.max(v, smooth(1.25, 0.7, q + 0.45 * n4)); } return v; };
