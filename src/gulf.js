/* 1986: from Cooktown to Darwin (#australia), two thousand miles as one drive of 1,760 metres. s runs along it, d to the left, in metres; x = s, z = -d, so nothing has to be bent. x points west and z north: in the evening one drives into the sun.
 *
 * This file is the plan and the ground. Order of the stretches: the lawn by the sea, a red hill torn open by the rains, a black creek between paperbarks, grass higher than the bonnet, the Mitchell and its beach, the plain of the termites, scrub, the roadhouse below the gap, bare rock with cracks, the last creek, the lamps of Darwin. What is known about each: docs/1986.md.
 * Pure arithmetic, no three.js: tools/test_gulf.mjs drives on it in Node. How it looks is in gulfland.js, what grows in scrub.js, the water in brown.js, the raft in ferry.js. The world is that of the savannah (savannah.js) on another plan, so ruts, sand and soils do what they do there. */
import { noise } from './noise.js'; import { World, ND, DS, DD, HALF, clamp, lerp, smooth, rng } from './world.js'; import { trace, around, forget } from './yard.js'; import { Savannah } from './savannah.js'; import { curve } from './road/plan.js'; import { WEAVE, towers } from './towers.js'; import { under, strand, silt, dry } from './soil.js'; import { lay, kept as plane } from './places/plan.js'; import { dusty } from './trod.js';
const hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); }, PI = Math.PI, { abs, max, min, hypot, sin, cos, round, floor, sign } = Math;
export const SIZE = { len: 1760, half: 76, cell: 0.4 };

// ---------- the waters ----------
/** The Mitchell: where its middle is, d metres to the left, half its width, how high it stands. In truth it was 150 m wide; from a raft half of that is wide enough (ASSUMED). It runs to the right, across our way. RUN: how fast in the middle, m/s. */
export const RIVER = { at: (d) => 546 + 15 * sin(d / 150 + 0.25) + 7 * sin(d / 61 + 1.9) - 10.0, half: 37, level: -6.4, run: 0.75 };
/** The night on its far beach (spare.js): so much higher the river stands in the morning, m, so deep what it has stood on lets a wheel in, and as far out from the old edge of the water as that goes. ASSUMED: a wet season can do more than that in a night. */
export const FLOOD = { up: 0.52, deep: 0.46, out: 15 };
/** How far a place is from its near bank (minus: on land), and from the far one. */
export const wet = (s, d) => RIVER.half - abs(s - RIVER.at(clamp(d, -1500, 1500)));
/** The black creek between the paperbarks (deep: how much water stands over its one firm ridge, which bends; beside it twice a man's leg more), and the last creek with its high banks. */
export const CREEK = { at: (d) => 291 + 5 * sin(d / 19 + 0.4) + 3 * sin(d / 47 + 2), half: 10.5, level: -1.25, deep: 0.94 }, GULCH = { at: (d) => 1541 + 5 * sin(d / 23 + 0.9) - 3.9, half: 5.2, level: -3.75, deep: 1.15 };
/** The bed of the Mitchell, m below its level, e m out from the near bank (e runs to 74 at the far one): steep on the near side, a deep channel, then shallower and shallower, with a bar of sand upstream. */
export const bed = (e, d) => { const channel = 3.0 * smooth(0, 11, e) * (1 - smooth(34, 62, e)), shelf = 1.15 * smooth(0, 6, e) * (1 - smooth(50, 73, e)), bar = 1.05 * hump(e, 52, 13) * smooth(9, 24, d) * (1 - smooth(62, 90, d)); return max(channel, shelf) - bar + 0.05 * noise(e / 5, d / 5) * smooth(2, 9, min(e, 74 - e)); };

// ---------- the road ----------
/** [s, d, how high, where that is fixed]. Between the two landings of the raft there is none. */
export const LINE = [[-8, 1], [14, 0], [36, 0], [58, 0], [84, 3], [108, 9], [130, 11], [152, 6], [172, -4], [192, -10], [212, -9], [232, -1], [252, 6], [268, 8.5], [280, 8.5], [286, 11], [292, 8.5], [297, 2], [303, -1.8], [312, -3], [334, -5], [356, 4], [376, 15], [398, 17], [420, 8], [444, -1], [466, -2], [486, 2], [503, 4], [514, 4]];
export const LINE2 = [[575, -5], [590, -6], [610, -7], [632, -3], [654, 3], [674, 3], ...WEAVE, [902, -9], [930, -1], [960, 8], [1000, 5], [1040, -4], [1080, -6], [1120, 0], [1150, 7], [1180, 9], [1210, 3], [1234, -2], [1252, -3], [1268, -1], [1292, 5], [1322, -3], [1352, -6], [1382, 3], [1412, 10], [1440, 6], [1470, -2], [1498, -5], [1518, -3], [1541, 0], [1564, 2], [1592, 4], [1622, 0], [1654, -5], [1690, 0], [1726, 0], [1768, 0]];
/** The two landings: the edge of the water on either side of the river, where the road comes down to it. */
export const LANDS = [[4, -1], [-5, 1]].map(([d, e]) => ({ s: RIVER.at(d) + e * RIVER.half, d, e }));

/** What country it is at s, 0 to 1 each. green: how green what grows is, red: red earth, tall: grass higher than the bonnet, wood: the forest along the river. ZONE says the same to the graphics card. */
export const zone = (s) => ({ green: 0.95 * (1 - smooth(560, 760, s)) + 0.12 * smooth(560, 760, s) + 0.5 * smooth(1420, 1470, s) * (1 - smooth(1570, 1600, s)) + 0.8 * smooth(1610, 1640, s), red: smooth(96, 124, s) * (1 - smooth(252, 268, s)) + smooth(1195, 1232, s) * (1 - smooth(1590, 1625, s)), tall: smooth(330, 342, s) * (1 - smooth(440, 454, s)), wood: smooth(446, 458, s) * (1 - smooth(500, 510, s)) });
export const ZONE = `vec4 zone(vec2 p){ float s = p.x; return vec4(.95*(1.-smoothstep(560.,760.,s)) + .12*smoothstep(560.,760.,s) + .5*smoothstep(1420.,1470.,s)*(1.-smoothstep(1570.,1600.,s)) + .8*smoothstep(1610.,1640.,s), smoothstep(96.,124.,s)*(1.-smoothstep(252.,268.,s)) + smoothstep(1195.,1232.,s)*(1.-smoothstep(1590.,1625.,s)), smoothstep(330.,342.,s)*(1.-smoothstep(440.,454.,s)), smoothstep(446.,458.,s)*(1.-smoothstep(500.,510.,s))); }`;      // p: s, d

// ---------- the land without its road ----------
const rise = curve([[-9000, -30], [-400, -9], [-70, -3.2], [-34, -1.5], [-12, 0.1], [30, 0.7], [84, 0.8], [118, 1.2], [152, 3.4], [186, 5.6], [208, 5.1], [236, 2.4], [262, 0.5], [282, 0.1], [330, 0.1], [440, 0.3], [480, 0.2], [560, 0], [660, -0.6], [700, -0.2], [760, 0.3], [900, 0.2], [1150, 1.0], [1236, 1.6], [1270, 2.8], [1300, 3.7], [1392, 3.7], [1436, 1.6], [1500, 0.9], [1592, 0.8], [1660, 0.4], [1760, 0], [9000, -4]]);
/** The escarpment behind the roadhouse: a step of old red sandstone across the whole country, with one gap in it, which opens like a funnel on the far side. How high it stands here, m. */
export const scarp = (s, d) => { const x = s - (1246 + 7 * noise(d / 31, 6) + 22 * noise(d / 210, 8) * smooth(60, 200, abs(d))), open = 1.5 * max(0, x - 1), gap = smooth(8.5 + open, 15 + 1.9 * open, abs(d + 2.5) + 1.6 * noise(s / 6, 4)), h = (9.5 + 3 * noise(d / 44, 2)) * gap; return h * (0.22 * smooth(-15, -4.5, x) + 0.50 * smooth(-2.4, -0.6, x + 0.5 * noise(d / 4, 3)) + 0.28 * smooth(1.0, 2.8, x + 0.6 * noise(d / 3, 9))) * (1 - smooth(20, 110, x)); };
/** The gully in the middle of the road over the red hill, [from, to, half its width, how deep, how far it wanders]: whoever keeps it between his wheels gets over. Up it is narrow and nearly straight, and teaches; down the other side it is wider and winds twice as much, and asks. rutAt: how far to the left of the road its middle runs. */
export const RUTS = [[126, 174, 0.26, 0.27, 0.45], [203, 241, 0.37, 0.35, 0.90]], rutAt = (s) => { const q = RUTS[s < 190 ? 0 : 1]; return q[4] * (sin((s - q[0]) / 6.9 + (s < 190 ? 0.6 : -0.39)) + 0.45 * sin((s - q[0]) / 3.7 + 1)); };
/** Where the road runs at s, before the river: [d, how squarely it crosses]. */
const roadAt = (s) => { const A = ROADS.A, i = clamp(round(ROADS.guess(s)), 0, A.n); return [A.D[i] + (s - A.S[i]) * (A.TD[i] / (A.TS[i] || 1)), A.TS[i]]; };
const rut = (s, v) => { const q = RUTS[s < 190 ? 0 : 1], end = smooth(q[0], q[0] + 5, s) * (1 - smooth(q[1] - 4, q[1], s)); if (end <= 0) return 0; const w = q[2] * lerp(0.7, 1, end) * (1 + 0.16 * noise(s / 1.7, 3)), e = abs(v - rutAt(s) + 0.05 * noise(s * 1.4, 7)); return q[3] * end * (1 - smooth(w * 0.55, w, e)); };
/** Rain has torn the red hill open: gullies that begin near its top and run down both sides, deeper and wider the further down, and join. Returns how deep it is here, m. Their edges stand upright. */
export function torn(s, d) {
  if (s < 118 || s > 250) return 0; const v = d - roadAt(s)[0], own = rut(s, v); if (abs(v) < 4) return own; const top = 188 + 6 * noise(d / 13, 5), down = s - top, a = abs(down), side = down < 0 ? 11 : 47, grow = smooth(3, 17, a) * (1 - smooth(48, 62, a)); if (grow <= 0) return 0; const w = d + 2.6 * noise(a / 9, d / 23 + side) + 1.1 * noise(a / 3.4, d / 9 + side); let deep = 0;
  for (const [room, wide, most, seed] of [[8.4, 0.85, 1.25, 0], [3.7, 0.36, 0.62, 5], [1.6, 0.16, 0.26, 9]]) { const q = w / room + 0.33 * seed + 0.42 * noise(floor(w / room + 0.33 * seed + 0.5) * 7.1, side + seed), i = round(q), e = abs(q - i) * room, on = 0.45 + 0.75 * noise(i * 3.3 + seed, side), k = clamp(on, 0, 1) * lerp(0.45, 1, a / 45), half = wide * lerp(0.55, 1.35, a / 45); if (k > 0.12) deep = max(deep, most * k * grow * (1 - smooth(half * 0.62, half, e + 0.10 * noise(s * 1.3, d * 1.3)))); }
  return max(own, deep * smooth(4, 7.5, abs(v) + 0.8 * noise(s / 3, 11)));
}
/** The bare rock: 0 outside, 1 on it. */
export const bare = (s, d) => smooth(1279, 1284, s + 3 * noise(d / 13, 4)) * (1 - smooth(1398, 1404, s + 3 * noise(d / 11, 9))) * smooth(52, 46, abs(d - 2) + 4 * noise(s / 15, 2));
/** The cracks that cross it, from wall to wall of the slab: [where one meets the road, how wide it is there, where it pinches together (m to the left; 999: nowhere), how wide it still is there]. A wheel is 81 cm high: she rolls over a hand's breadth or two, and drops into more. */
export const CRACKS = [[1296, 0.80, 19, 0.26], [1324, 0.92, 999, 0.9], [1352, 1.12, -20, 0.30], [1381, 1.06, 999, 0.9]];
/** Before each of them lies a row of fallen blocks (litter/north.js). Where there are gaps in it, m to the left of nought: one near the road, now on this side and now on that, and one where the crack is narrow, if it is that anywhere. */
export const GAPS = [[7, 19], [3], [-6, -20], [5]];
/** Crack i where it runs d metres to the left: [s of its middle, half its width]. */
export const rift = (i, d) => { const [s0, w, p, n] = CRACKS[i]; return [s0 + 1.7 * noise(d / 8.5, i * 7 + 3) - 1.7 * noise(crackD[i] / 8.5, i * 7 + 3) + 0.30 * noise(d / 1.9, i * 5 + 1), 0.5 * lerp(w * (0.92 + 0.26 * noise(d / 2.6, i + 40)), n, smooth(9, 1.5, abs(d - p)))]; };
/** The nearest of them: [how far from its middle, m, half its width there], or null. */
export function crack(s, d) { let b = null; for (let i = 0; i < CRACKS.length; i++) { if (abs(s - CRACKS[i][0]) > 5) continue; const [mid, half] = rift(i, d), e = abs(s - mid); if (!b || e < b[0]) b = [e, half]; } return b; }
const crackD = CRACKS.map(([s]) => { let a = LINE2[0]; for (const q of LINE2) { if (q[0] > s) return lerp(a[1], q[1], (s - a[0]) / (q[0] - a[0])); a = q; } return 0; });      // where the road crosses each
/** Good for any place, also far outside the grid. */
export function land(s, d) {
  const ad = abs(d); let y = rise(s) + (0.85 * noise(s / 80 + 3, d / 80) + 0.34 * noise(s / 27, d / 27 + 7) + 0.11 * noise(s / 9, d / 9)) * lerp(0.5, 1, smooth(90, 140, s)) * (1 - 0.7 * bare(s, d));
  y += scarp(s, d) - torn(s, d);
  { const c = s - CREEK.at(clamp(d, -400, 400)), a = abs(c); if (a < 40) { const q = roadAt(s), off = abs(d - q[0]) * q[1], ford = 1 - smooth(1.7, 3.9, off), low = CREEK.level - lerp(1.62, CREEK.deep, ford) - 0.07 * noise(s / 2.1, d / 2.1); y = lerp(y, low, 1 - smooth(CREEK.half - 3.5, CREEK.half + lerp(4.5, 9, ford), a)); } }
  { const c = s - GULCH.at(clamp(d, -400, 400)), a = abs(c); if (a < 30) { const way = 1 - smooth(3, 8, abs(d - 0)), low = GULCH.level - GULCH.deep - 0.10 * noise(s / 1.7, d / 1.7); y = lerp(y, low, 1 - smooth(GULCH.half - 2, GULCH.half + lerp(3.4, 6.2, way), a + 0.6 * noise(d / 3.1, s / 3.1) * (1 - way))); } }
  const e = wet(s, d); if (e > -75) {
    const near = s < RIVER.at(clamp(d, -1500, 1500)), L = RIVER.level; if (e > 0) y = L - bed(near ? e : 2 * RIVER.half - e, d); else if (near) { const ramp = 1 - smooth(9, 22, abs(d - 4)); y = min(y, L + lerp(0.62 * -e, min(-e, 9) * 0.115 + max(0, -e - 9) * 0.36, ramp) + (1 - ramp) * 0.5 * noise(d / 7, s / 7) * smooth(0, 6, -e)); }      // the ramp where the trucks wait: 20 degrees, and at its foot nine metres of nearly level sand to turn round on
    else { const b = -e, beach = L + 0.045 * b + 0.10 * noise(s / 7, d / 7) + 0.05 * noise(s / 2.6, d / 2.6), up = smooth(56, 74, b + 5 * noise(d / 23, 5)); y = b > 74 && up >= 1 ? y : lerp(min(y, beach), y, up); }
  }
  return y;
}
/** The hills far behind Cooktown, and nothing else: the Gulf is flat to the horizon. */
export const hills = (x, z) => { const far = -x - 260; return far <= 0 || true ? 210 * smooth(300, 1500, z - 0.4 * x) * smooth(-2600, -900, x) * (1 - smooth(-300, 100, x)) * (0.55 + 0.45 * noise(x / 420, z / 420)) * (0.8 + 0.3 * noise(x / 130, z / 130)) : 0; };
export const country = (s, d) => land(s, d);

/** How thick the grass stands, 0 to 1, where no wheels go. clump: 0 without the clumps, for squares too large to show them. */
export const turf = (s, d, clump = 1) => { const z = zone(s), e = wet(s, d), sandy = s > RIVER.at(clamp(d, -1500, 1500)) ? smooth(-52, -66, e) : smooth(-13, -19, e) * (1 - 0.75 * z.wood); return clamp(0.60 + (clump && 0.55 * noise(s / 3.3, d / 3.3) + 0.35 * noise(s / 11, d / 11 + 40)) + 0.25 * z.green + z.tall, 0, 1) * (1 - 0.55 * z.red) * (e > -80 ? sandy : 1) * smooth(CREEK.half + 1, CREEK.half + 5, abs(s - CREEK.at(clamp(d, -400, 400)))) * smooth(GULCH.half + 2, GULCH.half + 7, abs(s - GULCH.at(clamp(d, -400, 400)))) * (1 - bare(s, d)) * smooth(-28, -10, s) * (1 - smooth(1.2, 3.2, scarp(s, d)) * (1 - smooth(1262, 1275, s))); };

export class Gulf extends Savannah {
  again(kept) { this.waters(); plane(kept.plane); }
  aside() { return { plane: plane() }; }
  /** The river comes up in the night, or goes back to where it belongs. Where it has stood the beach is silt (soil.js); a hand above its edge one comes on to dry sand. */
  floods(on) {
    if (!!this.flood === !!on) return; this.flood = on ? FLOOD.up : 0; const { h0, sand, soft, soft0 } = this, i0 = round(560 / DS), i1 = round(606 / DS); for (let i = i0; i <= i1; i++) for (let j = 0, k = i * ND; j < ND; j++, k++) { if (sand[k] < 128 || wet(i * DS, j * DD - HALF) > FLOOD.out) continue; const w = on ? smooth(FLOOD.up + 0.15, FLOOD.up - 0.04, h0[k] - RIVER.level) : 0; soft[k] = lerp(soft0[k], FLOOD.deep, w); } this.mark(i0, i1);
  }
  /** Does the silt of that night lie there? */
  silted(s, d) { return this.flood > 0 && s > 560 && s < 606 && this.bil(this.h0, s, d) - RIVER.level < this.flood + 0.06 && wet(s, d) < FLOOD.out; }
  reset() { super.reset(); this.flood = 0; }
  buildPath() { const n = this.ns = round(SIZE.len / DS) + 1; this.len = (n - 1) * DS; this.px = Float64Array.from({ length: n }, (_, i) => i * DS); this.pz = new Float64Array(n); this.tx = new Float64Array(n).fill(1); this.tz = new Float64Array(n); this.py = new Float64Array(n); this.base = new Float64Array(n); this.riverY = -1e9; this.flow = 0; this.riverAt = this.at(-1e6); this.soaked = 0; this.arid = true; }
  demAt(x, z) { return land(x, -z) + hills(x, z); }
  shape(s, d) { return land(s, d); }
  height(x, z) { const over = max(-x, x - this.len), s = clamp(x, 0, this.len), in_ = abs(z) < HALF - 0.2; if (over <= 0 && in_) return this.gridH(x, -z); const e = over < 3 && in_ ? (this.gridH(s, -z) - land(s, -z)) * (1 - smooth(0, 3, max(over, 0))) : 0; return land(x, -z) + hills(x, z) + e; }
  /** Laid out coarsely first, every forty centimetres, with the road let into it; then drawn out finely, and what is smaller than that added square by square. */
  *grid() {
    const t0 = performance.now(), N = this.ns, n = N * ND, C = SIZE.cell, NS = round(SIZE.len / C) + 1, NC = round(2 * HALF / C) + 1, H = new Float32Array(NS * NC), G = { ns: NS, nd: NC, ds: C, dd: 2 * HALF / (NC - 1), d0: -HALF }; this.rows = new Set(); this.trod = new Set(); this.plates = []; this.churn = new Float32Array(0); this.slick = new Float32Array(n); this.h0 = this.soft0 = null;
    for (let i = 0, k = 0; i < NS; i++) { if (this.skip(i)) { k += NC; continue; } for (let j = 0; j < NC; j++, k++) H[k] = land(i * C, j * G.dd - HALF); }
    const Tu = new Float32Array(NS * NC), N3 = new Float32Array(NS * NC), Pa = new Float32Array(NS * NC); for (let i = 0, k = 0; i < NS; i++) { if (this.skip(i)) { k += NC; continue; } for (let j = 0; j < NC; j++, k++) { const s = i * C, d = j * G.dd - HALF; Tu[k] = turf(s, d); N3[k] = noise(s / 2.3, d / 2.3); Pa[k] = noise(s / 5.5, d / 5.5); } }      // turf, and the slow noises
    yield { of: [H, Tu, N3, Pa].map((A) => [A, NC]), from: 0, to: NS };
    const at = (s, d) => { const a = clamp(s / C, 0, NS - 1.001), b = clamp((d + HALF) / G.dd, 0, NC - 1.001), i = a | 0, j = b | 0, k = i * NC + j; return lerp(lerp(H[k], H[k + 1], b - j), lerp(H[k + NC], H[k + NC + 1], b - j), a - i); };
    // the road: evened out along its line, then the land beside it cut down or filled up to it. On the red hill the rains have had their way with it: there it keeps the shape of the land
    this.lines = {}; for (const [name, P] of [['road', LINE], ['road2', LINE2]]) {
      const T = Object.assign(trace({ p: P.map(([s, d]) => [s, d]) }), { w: 2.3 }), m = T.n, g = new Float32Array(m + 1), y = T.Y = new Float32Array(m + 1), a = round(4.5 / T.step), most = 0.32 * T.step; for (let i = 0; i <= m; i++) { let z = 0; for (const e of [-1, 0, 1]) z += (at(T.S[i] - T.TD[i] * e * 1.4, T.D[i] + T.TS[i] * e * 1.4) + torn(T.S[i], T.D[i] + e)) / 3; g[i] = z; } for (let i = 0; i <= m; i++) { let z = 0, c = 0; for (let j = max(0, i - a); j <= min(m, i + a); j++) { const e = 1 - abs(j - i) / (a + 1); z += g[j] * e; c += e; } y[i] = z / c; } for (let r = 0; r < 30; r++) for (let i = 1; i <= m; i++) { const e = y[i] - y[i - 1]; if (abs(e) > most) { const c = (abs(e) - most) / 2 * sign(e); y[i] -= c; y[i - 1] += c; } }
      around(T, T.w + 6, G, (k, u, v, end) => { if (end) return; const i = min(m, round(u / T.step)), s = floor(k / NC) * C, e = abs(v) - T.w, keep = clamp(torn(s, (k % NC) * G.dd - HALF) * 9, 0, 1), rock = bare(s, 0), z = y[i], t = (e <= 0 ? 1 : 1 - smooth(0, 0.6 + 1.6 * abs(H[k] - z), e)) * (1 - keep) * (1 - 0.9 * rock) * (wet(s, 0) > -1 ? 0 : 1); H[k] = lerp(H[k], z, t); }); this.lines[name] = T;
    }
    const h = this.h = new Float32Array(n), soft = this.soft = new Float32Array(n), slick = this.slick; this.tread = new Float32Array(n); for (const k of ['sand', 'black', 'rock', 'road', 'grass', 'line', 'clay', 'burnt', 'green', 'shake', 'red', 'split']) this[k] = new Uint8Array(n);
    // where each fine square lies on the road
    const F = { ns: N, nd: ND, ds: DS, dd: DD, d0: -HALF, skip: (i) => this.skip(i) }, U = new Float32Array(n), Vv = new Float32Array(n).fill(99); for (const [q, T] of Object.entries(this.lines)) around(T, 4.6, F, (k, u, v, end) => { if (!end) { Vv[k] = v; U[k] = u + (q === 'road' ? 0 : 1000); } });
    const cub = (t, o) => { o[0] = ((-t + 2) * t - 1) * t / 2; o[1] = ((3 * t - 5) * t * t + 2) / 2; o[2] = ((-3 * t + 4) * t + 1) * t / 2; o[3] = (t - 1) * t * t / 2; return o; }, cols = Array.from({ length: ND }, (_, j) => { const b = clamp(j * DD / G.dd, 0, NC - 1.001), q = floor(b); return [q, cub(b - q, [0, 0, 0, 0]), b - q]; }), rowOf = (i) => clamp(i, 0, NS - 1), wide = new Float32Array(4 * ND), kept = [-1, -1, -1, -1], cr = [0, 0, 0, 0];
    for (let i = 0, k = 0; i < N; i++) {
      if (this.skip(i)) { k += ND; continue; } const s = i * DS, a = min(floor(s / C + 1e-6), NS - 2), c = cub(s / C - a, cr), Z = zone(s); for (let r = 0; r < 4; r++) { const R = rowOf(a - 1 + r), slot = R & 3; if (kept[slot] !== R) { kept[slot] = R; const o = R * NC; for (let j = 0; j < ND; j++) { const [q, w] = cols[j], p = o + q; wide[slot * ND + j] = H[max(p - 1, o)] * w[0] + H[p] * w[1] + H[min(p + 1, o + NC - 1)] * w[2] + H[min(p + 2, o + NC - 1)] * w[3]; } } } const ta = s / C - a, oa = a * NC, w0 = (rowOf(a - 1) & 3) * ND, w1 = (rowOf(a) & 3) * ND, w2 = (rowOf(a + 1) & 3) * ND, w3 = (rowOf(a + 2) & 3) * ND;
      const wood = s > 440 && s < 720, river = s > 420 && s < 690, creek = s > 262 && s < 322, gulch = s > 1510 && s < 1575, hill = s > 116 && s < 252, slab = s > 1270 && s < 1412, front = s > 1225 && s < 1262;
      for (let j = 0; j < ND; j++, k++) {
        const k_ = k, d = j * DD - HALF, v = Vv[k], u = U[k], e = abs(v) - 2.3; let y = wide[w0 + j] * c[0] + wide[w1 + j] * c[1] + wide[w2 + j] * c[2] + wide[w3 + j] * c[3];
        const p0 = oa + cols[j][0], p1 = min(p0 + NC, NS * NC - 2), tb = cols[j][2], mix4 = (A) => { const x = A[p0] + (A[p0 + 1] - A[p0]) * tb, z = A[p1] + (A[p1 + 1] - A[p1]) * tb; return x + (z - x) * ta; }, n1 = noise(s * 1.7, d * 1.7), n2 = noise(s * 3.9, d * 3.9), n3 = mix4(N3), on = v > 9 ? 0 : 1 - smooth(-0.5, 0.5, e + 0.35 * noise(s / 1.9, d / 1.9)), patch = clamp(0.5 + 0.5 * mix4(Pa) + 0.25 * n3, 0, 1), thick = mix4(Tu);
        let sand = 0, rock = 0, mud = 0, shore = 0, gully = 0; if (river) { const q = wet(s, d), near = s < 540; sand = near ? smooth(-1.5, 1.5, q) + (1 - smooth(11, 16, abs(d - 4))) * smooth(-13, -5, q + 1.5 * n3) * 0.9 : smooth(-62, -54, q + 3 * n3); sand = clamp(sand, 0, 1); shore = smooth(-3.2, -0.6, q); } if (creek) mud = max(mud, 1 - smooth(CREEK.half + 0.5, CREEK.half + 3.5, abs(s - CREEK.at(d)) + 1.2 * n3)); if (gulch) mud = max(mud, 1 - smooth(GULCH.half + 0.4, GULCH.half + 2.2, abs(s - GULCH.at(d)) + 0.8 * n3)); if (hill) gully = torn(s, d); if (slab) { rock = bare(s, d); if (rock > 0.5) { const q = crack(s, d); if (q) { const k = 1 - smooth(q[1] * 0.80, q[1] + 0.05, q[0]); if (k > 0) { y -= 1.05 * k * clamp(q[1] / 0.25, 0.4, 1); this.split[k_] = 255 * k; } } } } if (front) { const f = scarp(s, d); rock = smooth(1.2, 2.6, f) * (1 - smooth(1252, 1259, s + 3 * n3)); }
        // two wheel tracks, washboard on the red road in the west, holes the last rains have left
        let line = 0; const track = on * (1 - rock) * (1 - clamp(gully * 6, 0, 1)) * (wood && sand > 0.4 ? 0.35 : 1); if (track > 0) { const wob = 0.22 * noise(u / 17, 3), r = hump(v - wob, 0.74, 0.40) + hump(v - wob, -0.74, 0.40), worn = Z.tall > 0.5 ? 0.02 : 0.05; line = clamp(1.25 * r + 0.25 + 0.3 * n3, 0, 1); y -= track * worn * r * (1 + 0.5 * noise(u / 9, 7)); if (s > 1405 && s < 1505) { const q = smooth(0.0, 0.4, 0.3 + noise(u / 23, 8)) * track; this.shake[k] = 255 * q; y += 0.021 * q * sin((u + 0.7 * noise(u / 8, 3)) / 0.75 * 2 * PI + 0.7 * noise(v * 0.8, u / 6)); } const hole = max(0, noise(u / 7.5, 21) - 0.42); y -= track * 0.26 * hole * hump(v - 1.1 * noise(u / 11, 2), 0, 1.4); }
        const lump = lerp(0.050, 0.014, max(on, 0.7 * mud)); y += (1 - sand) * (1 - 0.75 * rock) * (lump * (n1 + 0.6 * n2) + 0.045 * (1 - on) * n3) + sand * (0.030 * n3 + 0.012 * n1);
        h[k] = y; this.sand[k] = 255 * sand; this.rock[k] = 255 * rock; this.black[k] = 255 * mud * (1 - rock); this.line[k] = 255 * line * track; const tall = Z.tall; this.road[k] = 255 * on * (1 - rock) * (1 - 0.85 * sand) * (1 - 0.8 * tall) * (1 - 0.5 * clamp(gully * 5, 0, 1)); this.red[k] = 255 * clamp(Z.red + 0.9 * clamp(gully * 3, 0, 1), 0, 1);
        let t = thick * (1 - smooth(-0.55, 0.45, -e) * (1 - 0.92 * tall)) * (1 - rock) * (1 - 0.9 * mud) * (1 - smooth(0.05, 0.3, gully)); if (v < 9 && abs(v) < 0.35 && !tall) t = max(t, 0.30 * patch * thick); this.grass[k] = 255 * t; this.green[k] = 255 * clamp(Z.green, 0, 1);
        soft[k] = sand > 0.3 ? sand * (s < 540 ? 0.05 : lerp(0.26, 0.10, shore)) : mud > 0.3 ? 0.03 + 0.16 * mud * patch : rock > 0.4 ? 0.002 : lerp(0.012 + 0.012 * patch, 0.016 + 0.024 * patch, on); slick[k] = 0.12 * (1 - rock);
      }
    }
    yield { of: [h, soft, slick, this.sand, this.black, this.rock, this.road, this.grass, this.line, this.green, this.shake, this.red, this.split].map((A) => [A, ND]), from: 0, to: N, last: true };
    this.lines.west = this.lines.road2; this.level = RIVER.level; this.bridge = Object.assign(this.bridge, { s0: 1e6, s1: 1e6 + 1, y0: -1e3, y1: -1e3, r: 0.2, logs: [], x: 1e6, z: 1e6, bars: [] }); this.bridges = []; this.steps = []; this.waters(); this.hide(); this.bald(); lay(this); dusty(this, { ND, DS, DD, ns: this.ns }, (s) => (s < 541 ? { T: ROADS.A, from: 0 } : { T: ROADS.B, from: ROADS.A.len + ROADS.GAP }), (s) => metre(s, 0));
    this.h0 = h.slice(); this.soft0 = soft.slice(); forget(); this.took = [performance.now() - t0]; dry(this);
  }
  /** Round the hills of the termites the earth is bare: they carry off what grows there (towers.js). */
  bald() {
    for (const q of towers()) { const r = q.kind === 2 ? 1.45 : 1.55 * q.size + 0.55, i0 = max(0, round((q.s - r) / DS)), i1 = min(this.ns - 1, round((q.s + r) / DS)), j0 = max(0, round((q.d - r + HALF) / DD)), j1 = min(ND - 1, round((q.d + r + HALF) / DD)); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * ND + j, x = i * DS - q.s, y = j * DD - HALF - q.d, e = hypot(x, y) / r + 0.16 * noise(i * DS / 0.9, j * DD / 0.9); if (e < 1) this.grass[k] *= 0.10 + 0.90 * smooth(0.45, 1, e); } }
  }
  /** What lies hidden in the tall grass on either side of the old road: fallen trunks, and holes where trees have stood. [metre of the road, m to its left where it begins, m to its left where it ends, m further on, thickness], and holes [metre, m to the left, how deep]. */
  hide() {
    const T = this.lines.road, R = rng(41), at = (u, v) => { const i = clamp(round(u / T.step), 0, T.n); return [T.S[i] - T.TD[i] * v, T.D[i] + T.TS[i] * v]; }, u0 = ROADS.at(346), u1 = ROADS.at(438); this.hidden = []; let e = 1; for (let u = u0; u < u1; u += lerp(5.2, 7.6, R())) { e = R() < 0.62 ? -e : e; const v = lerp(2.75, 3.5, R()), k = R(); if (k < 0.72) { const l = lerp(3.4, 6.2, R()), r = lerp(0.17, 0.27, R()), [a, b] = at(u, e * v), [c, d] = at(u + lerp(-1.6, 1.6, R()), e * (v + l)), y0 = this.gridH(a, b), y1 = this.gridH(c, d); this.addLog([a, y0 + 0.55 * r, -b], [c, y1 + 0.55 * r, -d], r); this.hidden.push({ u, e, s: a, d: b, log: 1 }); } else { const [a, b] = at(u, e * (v + 1.1)), ci = round(a / DS), cj = round(b / DD + (ND - 1) / 2); for (let i = ci - 7; i <= ci + 7; i++) for (let j = cj - 9; j <= cj + 9; j++) { const q = hypot(i * DS - a, (j - (ND - 1) / 2) * DD - b) / 1.25; if (q < 1.25) this.h[i * ND + j] -= 0.62 * (1 - smooth(0.45, 1, q)) - 0.10 * hump(q, 1.02, 0.25); } this.hidden.push({ u, e, s: a, d: b }); } }
  }
  /** The waters: how high each stands at a place, and which way and how fast it runs there, [x, y, z] m/s. */
  waters() {
    this.flood = 0; const which = (s, d) => (s > 470 && s < 612 && wet(s, d) > (this.flood && s > 546 ? -24 : -3) ? RIVER : abs(s - 291) < 34 && abs(s - CREEK.at(clamp(d, -400, 400))) < CREEK.half + 5 ? CREEK : abs(s - 1541) < 30 && abs(s - GULCH.at(clamp(d, -400, 400))) < GULCH.half + 5 ? GULCH : null), none = null;
    this.water = { y: (x, z) => { const q = which(x, -z); if (q) return q !== RIVER ? q.level : this.ferry?.dry?.(x, z) ? -1e9 : q.level + this.flood; return x < -30 ? -2.4 : -1e9; }, flow: () => 0, drift: (x, z) => { const q = which(x, -z); if (q !== RIVER) return none; const e = wet(x, -z) / RIVER.half; return e <= 0 ? none : [0.12 * cos(z / 61), 0, RIVER.run * (1 - (1 - clamp(e, 0, 1)) ** 2)]; } };      // it runs to the right, that is towards z: north
  }
  /** What a wheel finds. Wet sand by the water carries like that of the lake. The raft, where it lies, takes the place of the river bed (ferry.js). */
  /** Right before the end of a ladder over a crack a tyre rests on that end already, and not on the wall of the crack, which is all but upright there. Taken for the ground it would throw her up as high as her axles. */
  sill(x, z, o) { for (const m of this.items) { const dx = x - m.x, dz = z - m.z; if (!m.y || abs(dx * m.fz - dz * m.fx) > 0.25 || abs(dx * m.fx + dz * m.fz) > 1.2) continue; const t = (m.y[1] - m.y[0]) / 1.4, l = 1 / Math.hypot(t, 1); o.nx = -t * m.fx * l; o.ny = l; o.nz = -t * m.fz * l; return; } }
  ground(x, z, y, o, soil) { if (this.flood && this.items.some((m) => m.under)) this.bare_(() => super.ground(x, z, y, o, soil)); else super.ground(x, z, y, o, soil); if (o.ny < 0.85 && !o.on && this.items.length) this.sill(x, z, o); if (o.sand > 0.5 && !o.on) { if (this.flood && this.silted(x, -z)) o.earth = silt; else if (o.h < RIVER.level + 0.10) o.earth = strand; } o.slick = 0.15; o.mv = o.bed = null; this.ferry?.under(x, z, y, o); return o; }
  /** In the silt a wheel digs as deep as it likes: there is nothing firm to be found under it, as there is at the edge of a river that has stood where it stands for years. And a ladder bears one wheel, and has gone under when that is over it: two metres, and then once more. */
  deform(s, d, press, dig, width) { if (!this.flood || !this.silted(s, d)) return super.deform(s, d, press, dig, width); World.prototype.deform.call(this, s, d, press, dig, width); const c = round(s / DS); this.mark(c - 2, c + 2); }
  press(m, a, N, dt) {
    if (!this.flood || !this.silted(m.x, -m.z)) return super.press(m, a, N, dt); super.press(m, a, 2.2 * N, dt); const e = abs(a - (m.last ?? a)); m.last = a; if (e < 0.2) m.way = (m.way || 0) + e; if (m.way > 1.15 && a * (m.k || 1) > 0.5 && !m.under) { m.under = 1; for (const i of [0, 1]) m.y[i] = min(m.y[i], m.top[i] - 0.24); }      // under: one wheel has rolled over all of it, and pressed it in for good
  }
  rung(x, z, R, o) { return this.flood && this.items.some((m) => m.under) ? this.bare_(() => super.rung(x, z, R, o)) : super.rung(x, z, R, o); }
  /** As if those ladders were not there that the silt has swallowed. */
  bare_(f) { const all = this.items; this.items = all.filter((m) => !m.under); try { return f(); } finally { this.items = all; } }
  /** Where a place lies along the road: { u: metres of the way, v: m to its left }. The second half counts on from where the first one ends. */
  on(s, d, near = 90) { const first = s < 540, T = first ? this.lines.road : this.lines.road2; let e = near, k = -1; const look = (a, b, st) => { for (let i = max(0, a); i <= min(T.n, b); i += st) { const r = hypot(T.S[i] - s, T.D[i] - d); if (r < e) { e = r; k = i; } } }; look(0, T.n, 8); if (k < 0) return null; look(k - 8, k + 8, 1); return { u: k * T.step + (first ? 0 : this.lines.road.len + 62), v: (d - T.D[k]) * T.TS[k] - (s - T.S[k]) * T.TD[k] }; }
  thorns() { return 0; }
  /** Nobody lays a ladder half into a crack. If there is one within reach it goes across it, as far on either side; if a wheel is down in it already, from under the wheel up to the far rim. */
  lay(m, wheels, R) { if (m.y === undefined && m.x > 1280 && m.x < 1400) { const k = m.k || 1; let b = null; for (let t = -0.75; t <= 1.3; t += 0.05) { const q = crack(m.x + m.fx * k * t, -(m.z + m.fz * k * t)); if (q && q[1] > 0.17 && (!b || q[0] < b[0])) b = [q[0], t]; } const sunk = wheels?.some((W) => hypot(W.c[0] - m.x, W.c[2] - m.z) < 1.35 && W.c[1] - (R || 0.405) < this.gridH(m.x - m.fx * k * 1.9, -(m.z - m.fz * k * 1.9)) - 0.16); if (b && b[0] < 0.12 && !sunk) { m.x += m.fx * k * b[1]; m.z += m.fz * k * b[1]; } } return super.lay(m, wheels, R); }
  /** For whoever is on foot: how high the rock stands on both sides of the crack that lies there, null where there is none. He steps over it, and does not climb down into it and out again (crew.js). */
  rim(x, z) { if (x < 1288 || x > 1390) return null; for (let i = 0; i < CRACKS.length; i++) { const [mid, half] = rift(i, -z), r = half + 0.18, t = (x - mid) / r; if (abs(t) < 1) return half < 0.1 ? null : lerp(this.gridH(mid - r - 0.1, -z), this.gridH(mid + r + 0.1, -z), 0.5 + 0.5 * t); } return null; }
  /** Which square of the grid a place lies in. */
  cell(s, d) { return clamp(round(s / DS), 0, this.ns - 1) * ND + clamp(round(d / DD + (ND - 1) / 2), 0, ND - 1); }
}

// ---------- where one may stand, and which way it goes on ----------
/** The road as one line, metre by metre: s, d and which way it runs. Over the river it goes with the raft. at(s): its metre where it passes s, before the river. */
export const ROADS = (() => { const A = trace({ p: LINE.map(([s, d]) => [s, d]) }), B = trace({ p: LINE2.map(([s, d]) => [s, d]) }), GAP = 62; const at = (s) => { let i = 0; while (i < A.n && A.S[i] < s) i++; return i * A.step; }, near = Array.from({ length: 520 }, (_, s) => at(s) / A.step), guess = (s) => { const k = clamp(floor(s), 0, 518); return lerp(near[k], near[k + 1], s - k); }; return { A, B, GAP, at, guess, len: A.len + GAP + B.len }; })();
/** The place u metres along it, v metres to its left: { s, d, yaw } (yaw: 0 straight along s, more of it to the left). */
export function place(u, v = 0) { const { A, B, GAP } = ROADS; let T = A, i = u / A.step; if (u > A.len + GAP / 2) { T = B; i = (u - A.len - GAP) / B.step; } i = clamp(round(i), 0, T.n); return { s: T.S[i] - T.TD[i] * v, d: T.D[i] + T.TS[i] * v, yaw: Math.atan2(T.TD[i], T.TS[i]) }; }
/** Which metre of the road lies nearest to s, d. */
export function metre(s, d) { const { A, B, GAP } = ROADS, T = s < 541 ? A : B; let e = 1e9, k = 0; for (let i = 0; i <= T.n; i += 2) { const r = (T.S[i] - s) ** 2 + (T.D[i] - d) ** 2; if (r < e) { e = r; k = i; } } return k * T.step + (T === B ? A.len + GAP : 0); }
export const FROM = 24, END = ROADS.len - 8;
/** On which side of the Mitchell a place lies: 0 that of Cooktown, 1 the other one. */
export const bank = (s, d) => (s < RIVER.at(clamp(d, -400, 400)) ? 0 : 1);
/** A place where she can be set down: dry, level enough, and not in soft sand. Never in the river, whatever the raft says (ferry.js: under it there is no water). */
export function safe(W, s, d) { if (s < 6 || s > W.len - 8 || abs(d) > HALF - 8 || wet(s, d) > -1.5 || W.waterY(s, -d) > W.gridH(s, d) - 0.1 || W.bil(W.soft, s, d) > 0.09) return false; const h = (a, b) => W.gridH(s + a, d + b); return abs(h(2, 0) - h(-2, 0)) < 1.0 && abs(h(0, 1.5) - h(0, -1.5)) < 0.7 && abs(h(2, 0) + h(-2, 0) - 2 * h(0, 0)) < 0.5; }
const nearest = (W, s, d, far, ok = () => true) => { let e = far, q = null; for (const T of [W.lines.road, W.lines.road2]) for (let i = 0; i <= T.n; i += 3) { const r = hypot(T.S[i] - s, T.D[i] - d); if (r < e && ok(T, i)) { e = r; q = { L: T, k: i }; } } return q; };
/** The nearest place on the road where she can be set down again, on her side of the Mitchell. The beach has no firm one: there it is the last bit of it before the flags, and the crew lets some air out of her tyres (soft). */
export function home(W, s, d, free = () => true) { const over = bank(s, d); if (over && s < 641) return { ...place(metre(621, 0)), soft: 1 }; const q = nearest(W, s, d, 1e9, (T, i) => bank(T.S[i], T.D[i]) === over && safe(W, T.S[i], T.D[i]) && free(T.S[i], T.D[i])); if (!q) return { s: 26, d: 0, yaw: 0 }; const { L, k } = q; return { s: L.S[k], d: L.D[k], yaw: Math.atan2(L.TD[k], L.TS[k]) }; }
/** So many metres on along the road from a place, the way she faces. */
export function further(W, s, d, fs, fd, m) { const q = nearest(W, s, d, 9); if (!q) return null; const { L, k } = q, on = L.TS[k] * fs + L.TD[k] * fd >= 0 ? 1 : -1, i = clamp(k + round(on * m / L.step), 0, L.n); return { s: L.S[i], d: L.D[i] }; }
/** A place beside the road for the camera that stands there: now on this side, now on that. */
export function lens(W, s, d, fs, fd, side) { const w = nearest(W, s, d, 10); if (!w) return null; const { L, k } = w, ahead = L.TS[k] * fs + L.TD[k] * fd > 0 ? 1 : -1, q = round((k * L.step + 13 * ahead) / 26), i = clamp(round((q * 26 + 3) / L.step), 0, L.n), o = (side || (q % 2 ? 1 : -1)) * (L.w + 1.4); return { s: L.S[i] - L.TD[i] * o, d: L.D[i] + L.TS[i] * o, up: zone(L.S[i]).tall > 0.3 ? 3.3 : q % 3 ? 0.8 : 2.3 }; }      // in the high grass so high that her roof and whoever kneels on it come over the stalks: from 2.3 m the long lens saw nothing but the next ones, as broad as planks, and from 4.4 m the way lay there
export const SAY = [];
