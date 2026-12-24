/* The land. Pure arithmetic (no three.js), so tools/test_physics.mjs can drive on it in Node.
 *
 * World axes: x east, y up, z south, metres. The route is a curve; near it everything is kept on a fine
 * grid in route coordinates: s along the route, d to the left of it. That grid is what the tyres feel,
 * what they deform, and what is drawn. Beyond it lies the real shape of the ground at the foot of the
 * Maliau escarpment, Sabah (assets/dem.bin, see tools/make_dem.py).
 *
 * h    height of the surface            soft  thickness of soft mud on top of the firm ground (firm = h - soft)
 * slick 0..1, how greasy the clay gets  churn 0..1, freshly worked mud (drawn wetter and darker)
 */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hump = (x, c, w) => { const t = Math.abs(x - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
const between = (a, b, e, x) => smooth(a - e, a + e, x) * (1 - smooth(b - e, b + e, x));

function hash(ix, iz) { let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v) * 2 - 1;
}
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- the route, stage by stage (metres along it) ----------
/** The second map: a clearing to play in, 400 m long and 100 m wide. The menu puts #trial into the address and loads the page again. s runs along its road, d to the left of it, as on the trail. */
export const TRIAL = globalThis.location?.hash === '#trial';
export const ROUTE = TRIAL ? { start: 66, finish: 1e9, ruts: [96, 214], bog: [300, 350], bridge: 275 + 5 * noise(0, 5.5), side: [85, 165], river: 275, rescue: 43, climb: [1e6, 1e6] } : {
  start: 34, finish: 1322,
  ruts: [150, 292], bog: [352, 402], bridge: 596, side: [690, 790], river: 900, rescue: 1010, climb: [1096, 1188],
};
export const RIVER = TRIAL ? { half: 4, reach: 14, bed: 0.8, drop: 1.9, flow: 0.5 } : { reach: 34, half: 13, bed: 1.45, drop: 3.4, flow: 1.4 };       // half width, depth off the ford, bank height, current m/s; reach: how far from its middle there can be water
export const GULLY = { half: 4.6, depth: 5.2, at: (d) => ROUTE.bridge + 1.5 * noise(d / 9, 1.3) + 0.12 * d, wide: (d) => GULLY.half + 0.16 * Math.max(0, Math.abs(d) - 3) };      // where its middle is, d metres to the left of the track, and how far from there to either edge
const PX = 9.52, N = 512, ORG = [430 - 300, 1195 - 1000];                 // DEM pixel under the start of the route
const CTRL = [[-2, -3], [6, 2], [15, 12], [29, 17], [40, 27], [54, 32], [65, 45], [80, 49], [92, 61], [103, 72], [112, 86], [119, 93], [126, 100]];

/** How bad the trail's bog has become: 0 where it begins, 1 at its deepest, just before the way out. */
export const mire = (s) => smooth(ROUTE.bog[0], ROUTE.bog[0] + 34, s);
export const DS = 0.2, DD = 0.16, ND = TRIAL ? 625 : 161, HALF = (ND - 1) / 2 * DD;    // grid spacing, and its half width: 12.8 m on the trail, 50 in the clearing

// what stands in the clearing. LANES: bare ground [middle, half width, from, to]; YARD: trees to winch from [s, d]
const LANES = [[0, 4.5, 0, 400], [-14, 4.5, 70, 262], [12, 3.5, 88, 222], [26, 3.5, 88, 158], [-36, 9, 80, 170], [12, 4, 222, 300], [-15, 5, 255, 300], [-32, 5, 225, 300], [30, 5, 225, 310], [-29, 17, 296, 354], [28, 5, 300, 350]], ACROSS = [[78, 6], [228, 6], [298, 5], [360, 5]];
export const YARD = TRIAL ? [[306, -9.5], [332, -9], [357, -31], [355, -17], [297, -48], [340, 9], [352, 45], [126, -25], [100, 18.5], [150, 18], [190, 19], [218, 6.5], [236, -44], [246, 42], [178, 40], [60, 34], [58, -30], [205, -36]] : [];

export class World {
  constructor(demBuffer) {
    this.dem = new Uint16Array(demBuffer);
    this.flow = RIVER.flow; this.wet = 0.35;                       // 0 dry .. 1 pouring rain
    this.items = [];                       // sand ladders lying on the ground
    this.trunks = [];                      // {x, z, r}: trees the truck can hit and a winch can use
    this.leant = new Set(); this.down = [];                        // those a tank leans on, and those it has pushed over
    this.bridge = { laid: 0 };             // how many of the cross ladders are on the logs
    this.dirty = new Set();                // chunks of the grid whose drawing is out of date
    this.buildPath(); this.buildGrid();
  }

  /** A thin tree goes over towards x, z, pushed at v m/s. From now on it is in nobody's way, and it lies there until the next start. */
  fell(t, x, z, v) { this.trunks = this.trunks.filter((q) => q !== t); if (this.near2) this.near2 = this.near2.filter((q) => q !== t); this.leant.delete(t); this.down.push(Object.assign(t, { fall: [x, z, v] })); }
  /** All of them stand again. */
  raise() { this.trunks.push(...this.down); this.down.length = 0; this.leant.clear(); }

  // ---------- the real ground, bilinear over the smoothed DEM, with some relief the radar cannot see ----------
  demAt(x, z) {
    const u = clamp(x / PX + ORG[0], 0, N - 1.001), v = clamp(z / PX + ORG[1], 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, D = this.dem;
    // smoothstep-free bilinear is enough: the DEM is already blurred to about three pixels
    return (lerp(lerp(D[j * N + i], D[j * N + i + 1], a), lerp(D[(j + 1) * N + i], D[(j + 1) * N + i + 1], a), b)) / 10;
  }

  buildPath() {
    const P = CTRL.map((p) => [p[0] * PX, p[1] * PX]), fine = TRIAL ? [[1200, -638], [1600, -638]] : [];      // the clearing: the flattest straight 400 m near the trail
    if (!TRIAL) for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < (i < P.length - 3 ? 60 : 44); k++) {      // the last bit is only half used: room behind the finish for somebody who arrives in a hurry
      const t = k / 60, a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2];
      fine.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
    // even spacing of DS
    const X = [fine[0][0]], Z = [fine[0][1]]; let need = DS;
    for (let i = 1; i < fine.length; i++) {
      let [x0, z0] = fine[i - 1]; const [x1, z1] = fine[i]; let L = Math.hypot(x1 - x0, z1 - z0);
      while (L >= need) { const t = need / L; x0 += (x1 - x0) * t; z0 += (z1 - z0) * t; X.push(x0); Z.push(z0); L -= need; need = DS; }
      need -= L;
    }
    const n = this.ns = X.length; this.len = (n - 1) * DS;
    this.px = Float64Array.from(X); this.pz = Float64Array.from(Z);
    this.tx = new Float64Array(n); this.tz = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 8), b = Math.min(n - 1, i + 8), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); this.tx[i] = dx / l; this.tz[i] = dz / l; }
    // height of the track: the land's own, evened out over 60 m, then the set pieces
    const raw = new Float64Array(n), py = this.py = new Float64Array(n), base = this.base = new Float64Array(n);
    for (let i = 0; i < n; i++) raw[i] = this.demAt(X[i], Z[i]);
    const w = Math.round(30 / DS); let sum = 0, c = 0;
    for (let i = -w; i < n; i++) { if (i + w < n) { sum += raw[i + w]; c++; } if (i - w - 1 >= 0) { sum -= raw[i - w - 1]; c--; } if (i >= 0) base[i] = sum / c; }
    const g = (i) => base[clamp(i, 0, n - 1)];
    // the track itself is no steeper than 9 degrees by nature: the set pieces bring the drama
    let y = base[0]; const flat = new Float64Array(n);
    for (let i = 0; i < n; i++) { const want = g(i + 40); y += clamp((want - y) * 0.004, -0.16 * DS, 0.16 * DS); flat[i] = y; }
    const R = ROUTE;
    let climb = 0;
    for (let i = 0; i < n; i++) {
      const s = i * DS;
      // the escarpment climb: about 13 degrees, then 23 for the last 30 m, with two clay steps to break the run-up
      const k = between(R.climb[0] + 12, R.climb[1] - 6, 14, s);
      climb += Math.tan((k * 9 + 9.5 * between(1144, 1174, 7, s)) * Math.PI / 180) * DS;
      let a = climb;
      for (const q of [1124, 1156]) a += 0.36 * smooth(q - 1.6, q + 1.6, s) - 0.36 * smooth(q + 1.3, q + 11, s);
      a -= 2.6 * hump(s, 377, 62);                                         // the bog lies in a hollow
      a += 1.1 * Math.sin(s / 21) * between(60, 330, 25, s) * 0.55;
      py[i] = flat[i] + a;
    }
    if (TRIAL) py.fill(base.reduce((a, b) => a + b) / n);
    // coarse look-up of the nearest route point, for anywhere within 130 m of it
    const C = this.cell = 6, M = 24; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n; i += 10) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
    this.gx0 = x0 - 130; this.gz0 = z0 - 130; this.gw = Math.ceil((x1 - x0 + 260) / C); this.gh = Math.ceil((z1 - z0 + 260) / C);
    this.near = new Int32Array(this.gw * this.gh).fill(-1); const best = new Float32Array(this.gw * this.gh).fill(1e9);
    for (let i = 0; i < n; i += 10) {
      const ci = Math.floor((X[i] - this.gx0) / C), cj = Math.floor((Z[i] - this.gz0) / C);
      for (let b = Math.max(0, cj - M); b <= Math.min(this.gh - 1, cj + M); b++) for (let a = Math.max(0, ci - M); a <= Math.min(this.gw - 1, ci + M); a++) {
        const dx = this.gx0 + (a + 0.5) * C - X[i], dz = this.gz0 + (b + 0.5) * C - Z[i], q = dx * dx + dz * dz, k = b * this.gw + a;
        if (q < best[k]) { best[k] = q; this.near[k] = i; }
      }
    }
    // still water stands at the level of the ford
    this.riverY = this.pathY(R.river) - RIVER.drop + 1.0;
    const rs = this.at(R.river); this.riverAt = rs;
  }

  /** Route coordinates of a place: out.s, out.d (left is +), out.far (true when more than about 130 m off). */
  locate(x, z, out) {
    const a = Math.floor((x - this.gx0) / this.cell), b = Math.floor((z - this.gz0) / this.cell);
    let i = a >= 0 && b >= 0 && a < this.gw && b < this.gh ? this.near[b * this.gw + a] : -1;
    if (i < 0) { out.far = true; out.s = 0; out.d = 1e3; return out; }
    out.far = false;
    let f = 0;
    for (let k = 0; k < 6; k++) {                                          // slide along the tangent to the foot of the perpendicular
      f = (x - this.px[i]) * this.tx[i] + (z - this.pz[i]) * this.tz[i];
      const j = clamp(i + Math.round(f / DS), 0, this.ns - 1); if (j === i) break; i = j;
    }
    const s = i * DS + f, u = clamp(s / DS, 0, this.ns - 1.001), j = u | 0, t = u - j;
    const X = lerp(this.px[j], this.px[j + 1], t), Z = lerp(this.pz[j], this.pz[j + 1], t), tx = lerp(this.tx[j], this.tx[j + 1], t), tz = lerp(this.tz[j], this.tz[j + 1], t);
    out.s = s; out.d = (x - X) * tz - (z - Z) * tx;
    if (s < -4 || s > this.len + 4) out.far = true;
    return out;
  }
  pathY(s) { const u = clamp(s / DS, 0, this.ns - 1.001), j = u | 0; return lerp(this.py[j], this.py[j + 1], u - j); }
  /** A place on the route: d metres to the left of it. */
  at(s, d = 0) {
    const u = clamp(s / DS, 0, this.ns - 1.001), j = u | 0, t = u - j, tx = lerp(this.tx[j], this.tx[j + 1], t), tz = lerp(this.tz[j], this.tz[j + 1], t);
    return { x: lerp(this.px[j], this.px[j + 1], t) + tz * d, z: lerp(this.pz[j], this.pz[j + 1], t) - tx * d, tx, tz, yaw: Math.atan2(tx, tz) };
  }

  /** Large shapes shared by the fine grid and the land beyond it. */
  shape(s, d, x, z) {
    if (TRIAL) return this.yard(s, d, x, z);
    const u = clamp(s / DS, 0, this.ns - 1), i = u | 0, ad = Math.abs(d), R = ROUTE;
    const land = this.demAt(x, z) + (1.3 * noise(x / 37, z / 37) + 0.45 * noise(x / 11, z / 11)) * smooth(4, 16, ad);
    const w = 1 - smooth(5, 95, ad);
    let y = land + (this.py[i] - this.base[i]) * w + (this.base[i] - land) * (1 - smooth(3.2, 17, ad));
    // cut banks either side: the track is dozed into the hillside, higher on the left
    const road = Math.max(1 - smooth(110, 165, s), smooth(1282, 1296, s));      // wide where the convoy parks, at either end
    const hw = lerp(2.7, 4.6, road) + 0.35 * noise(s / 9, 3.1);
    const river = hump(s, R.river, 70), cut = (1 - river) * (0.55 + 0.45 * noise(s / 31, 7.7));
    y += cut * (1.5 * smooth(hw, hw + 2.6, d) + 0.8 * smooth(hw, hw + 2.2, -d)) * (1 - 0.6 * smooth(12, 40, ad));
    // the gully under the log bridge: narrow at the track, opening out to the right
    const gc = GULLY.at(d), gh = GULLY.wide(d);
    const gt = Math.abs(s - gc) / gh;
    if (gt < 1.5) y -= (GULLY.depth + 0.05 * ad) * (1 - smooth(0.62, ad < 3 ? 1.02 : 1.35, gt)) * (1 - smooth(60, 95, ad));
    // the river: a wide channel with sloping banks where the track goes in
    const rc = R.river + 5 * noise(d / 40, 5.5) + 0.0022 * d * ad, rt = Math.abs(s - rc);
    const ford = 1 - smooth(1.6, 5.5, Math.abs(d - 0.7 - 0.9 * Math.sin((s - R.river) / 7)));
    const near = 1 - smooth(110, 125, ad), bank = lerp(6, 15, 1 - smooth(4, 10, ad));
    y = lerp(y, Math.max(y, this.riverY + 0.5 + 0.03 * rt), near * (1 - smooth(50, 80, rt)));        // no low ground beside it to flood
    const bed = this.riverY - lerp(RIVER.bed, 0.92, ford) + 0.12 * noise(s / 1.3, d / 1.3);
    y = lerp(y, bed, (1 - smooth(RIVER.half - 2, RIVER.half + bank, rt)) * near);
    return y;
  }

  /** The clearing: level but for what was heaped up in it, and running out into the forest floor all round. */
  yard(s, d, x, z) {
    const ad = Math.abs(d), R = ROUTE, L = this.len, k = (1 - smooth(52, 95, ad)) * smooth(2, 30, s) * (1 - smooth(L - 30, L - 2, s)); let y = this.py[0];
    y += 4 * between(R.side[0] + 8, R.side[1] - 8, 10, s) * clamp(Math.min((-d - 29) / 12, (56 + d) / 13), 0, 1);      // a ridge to drive along the side of: 18 degrees towards the middle, steeper behind
    y += 5 * hump(Math.hypot(s - 325, d - 28), 0, 19);                                                       // the hill: 22 degrees at its steepest
    y -= 1.7 * between(...R.bog, 5, s) * between(-43, -15, 4, d);                                            // the bog lies in a hollow, steep to climb out of
    // the jump: 12 m up, steeper towards the lip at 1.8 m, then a flat top lower down, so that a short one does no harm, and 14 m of slope to land on
    const lane = 1 - smooth(3, 4.6, Math.abs(d + 14)), ramp = s < 177 ? 1.8 * clamp((s - 165) / 12, 0, 1) ** 1.6 : lerp(1.8, 0.95, smooth(177, 177.6, s)) * (1 - clamp((s - 186) / 14, 0, 1)); y += lane * ramp;
    y = lerp(this.demAt(x, z) + 1.3 * noise(x / 37, z / 37) + 0.45 * noise(x / 11, z / 11), y, k);
    // the stream: steep banks under the bridge, gentle ones everywhere else. Left it is shallow, right it gets deep
    const rt = Math.abs(s - R.river - 5 * noise(d / 40, 5.5) - 0.0022 * d * ad), near = 1 - smooth(110, 125, ad), left = lerp(0.35, 0.60, smooth(20, 28, d)), right = lerp(0.55, 0.95, smooth(20, 28, -d));
    y = lerp(y, Math.max(y, this.riverY + 0.5 + 0.03 * rt), near * (1 - smooth(12, 20, rt)));
    const bed = this.riverY - lerp(lerp(right, left, smooth(-3, 3, d)), RIVER.bed, 1 - smooth(2, 4, ad)) + 0.08 * noise(s / 1.3, d / 1.3);
    return lerp(y, bed, (1 - smooth(RIVER.half - 1, RIVER.half + lerp(1.2, 7, smooth(3, 7, ad)), rt)) * near);
  }
  /** One point of the clearing's grid: the small shapes, and what the ground is made of. */
  plot(s, d, x, z, k) {
    const R = ROUTE, box = (a, b, e, c, w) => between(a, b, e, s) * (1 - smooth(w, w + 1, Math.abs(d - c))), n = noise(s / 9, d / 9) * 0.8 + noise(s / 2.7, d / 2.7) * 0.4, patch = clamp(0.5 + 0.5 * noise(s / 6, d / 3 + 11), 0, 1); let y = this.shape(s, d, x, z), bare = 0.8 * smooth(0.25, 0.6, n);
    for (const [c, w, a, b] of LANES) bare = Math.max(bare, between(a, b, 2, s) * (1 - smooth(w - 0.6, w + 0.8, Math.abs(d - c) + n))); for (const [c, w] of ACROSS) bare = Math.max(bare, (1 - smooth(w - 0.6, w + 0.8, Math.abs(s - c) + n)) * (1 - smooth(43, 46, Math.abs(d))));
    const bog = between(...R.bog, 4, s) * between(-43, -15, 3, d), ruts = box(...R.ruts, 5, 12, 2.6), twist = box(100, 146, 3, 26, 2), jump = box(163, 202, 1, -14, 4), wet = 1 - smooth(RIVER.half, RIVER.half + 6, Math.abs(s - R.river - 5 * noise(d / 40, 5.5) - 0.0022 * d * Math.abs(d)));
    y -= 0.6 * bog * Math.max(0, noise(s / 3, d / 3 + 5) + 0.25);      // holes that others dug: over a smooth floor she ploughs right through at full throttle, however soft it is
    // axle twisters: heaps in turn under the left and the right wheels, a wheelbase apart, so that opposite corners go up together
    const mid = smooth(0, 14, Math.min(s - R.bog[0], R.bog[1] - s, d + 43, -15 - d)), q = s / 2.794 * Math.PI / 2, up = 0.36 * twist; y += up * (hump(d, 26.74, 0.62) * Math.sin(q) ** 2 + hump(d, 25.26, 0.62) * Math.cos(q) ** 2);      // mid: the bog gets worse towards the middle, from whichever side you come
    const c = 12 + 0.34 * noise(s / 13, 0.5), L = hump(d, c + 0.76, 0.36) + hump(d, c - 0.76, 0.36), cross = 0.5 * noise(s / 8.5, 2.2) * Math.sign(d - c); y -= ruts * 0.19 * L * (1 + cross); y += ruts * 0.06 * (hump(d, c + 1.32, 0.3) + hump(d, c - 1.32, 0.3));
    y += (1 - 0.8 * jump) * (1 - 0.6 * wet) * ((0.012 + 0.09 * bog + 0.02 * ruts) * (noise(x * 1.7, z * 1.7) + 0.7 * noise(x * 3.9, z * 3.9)) + 0.05 * noise(x / 2.3, z / 2.3)) + 0.10 * (1 - bare) * (1 - bog) * noise(x * 0.6, z * 0.6);
    this.h[k] = y; this.bare[k] = 255 * bare; this.soft[k] = (0.02 + 0.03 * patch * bare + ruts * (0.05 + 0.07 * patch) + bog * (0.24 + 0.27 * mid + 0.055 * patch)) * (1 - 0.8 * jump) * (1 - 0.8 * wet);
    this.slick[k] = clamp(0.35 + 0.4 * ruts + 0.65 * bog - 0.2 * jump - 0.2 * wet, 0, 1); this.churn[k] = clamp(0.95 * bog + ruts * (0.35 + 0.4 * L) + bare * 0.35 * patch, 0, 1);
  }

  buildGrid() {
    const n = this.ns * ND, R = ROUTE;
    this.h = new Float32Array(n); this.soft = new Float32Array(n); this.slick = new Float32Array(n); this.churn = new Float32Array(n); this.tread = new Float32Array(n);      // tread: how clear a tyre's print is, 0..1
    if (TRIAL) { this.bare = new Uint8Array(n); for (let k = 0; k < n; k++) { const i = k / ND | 0, d = (k % ND - (ND - 1) / 2) * DD; this.plot(i * DS, d, this.px[i] + this.tz[i] * d, this.pz[i] - this.tx[i] * d, k); } }      // bare: clay (255) or the floor of the forest (0)
    const rut = (d, c, w) => hump(d, c, w);
    if (!TRIAL) for (let i = 0; i < this.ns; i++) {
      const s = i * DS, road = 1 - smooth(110, 165, s);
      const ruts = between(R.ruts[0], R.ruts[1], 12, s), bog = between(R.bog[0] + 4, R.bog[1] - 4, 5, s), sink = mire(s);
      const side = between(R.side[0] + 8, R.side[1] - 8, 11, s), climb = between(R.climb[0], R.climb[1] - 6, 9, s);
      const wander = 0.34 * noise(s / 13, 0.5) + 0.12 * noise(s / 4, 9.5);
      const deep = 0.05 * (1 - 0.5 * side) + 0.135 * ruts + 0.12 * bog + 0.08 * climb + 0.06 * hump(s, 480, 60) + 0.05 * (1 - road) * (1 - side);
      const cross = 0.34 * noise(s / 8.5, 2.2) * ruts;                     // the ruts deepen in turn: the axles cross up
      const riverNear = 1 - smooth(RIVER.half + 2, RIVER.half + 16, Math.abs(s - R.river)), rx = 1 - smooth(GULLY.half + 1, GULLY.half + 5, Math.abs(s - R.bridge));
      for (let j = 0; j < ND; j++) {
        const d = (j - (ND - 1) / 2) * DD, k = i * ND + j, x = this.px[i] + this.tz[i] * d, z = this.pz[i] - this.tx[i] * d, ad = Math.abs(d);
        const out = 1.3 * bog; let y = this.shape(s, d - Math.sign(d) * out * smooth(2.2, 3.2, ad), x, z);      // out: so much wider is the floor of the bog. The trees she is winched to stand on its banks, and on a narrow one she climbed the bank with one side and went over
        const on = 1 - smooth(2.6 + out, 4.6 + 0.7 * out, ad);
        // side slope: the whole track tilts to the right, 15 degrees, with one rut that tips it further. Rain runs off a bank, so it is firmer and less greasy than the rest, and its ruts are shallow enough to steer out of: deep ones hold a truck wherever they lie, and no gate beside them can be cleared
        y += side * Math.tan(15.5 * Math.PI / 180) * clamp(d, -5, 5);
        const calm = (1 - 0.85 * rx) * (1 - 0.7 * riverNear);
        // ruts worn by the trucks ahead, and an older set beside them
        const L = rut(d, 0.76 + wander, 0.36), Rr = rut(d, -0.76 + wander, 0.36), w2 = 0.9 + 0.5 * noise(s / 17, 4.4);
        const old = rut(d, 0.76 + wander + w2, 0.42) + rut(d, -0.76 + wander + w2, 0.42);
        y -= calm * on * (L * deep * (1 + cross * 1.6) + Rr * deep * (1 - cross * 1.6) + 0.42 * old * deep * (1 - bog));
        y += calm * on * 0.32 * deep * (rut(d, wander + 1.32, 0.3) + rut(d, wander - 1.32, 0.3));      // squeezed-up berms
        y -= side * 0.02 * rut(d, -0.95 + wander * 0.4, 0.5);
        // lumps: fist to boulder size, growing off the track and in the worked mud
        const rough = 0.012 + 0.030 * (1 - road) + 0.045 * bog + 0.03 * ruts + 0.05 * climb;
        y += calm * (rough * (noise(x * 1.7, z * 1.7) + 0.7 * noise(x * 3.9, z * 3.9)) + 0.055 * (1 - road) * noise(x / 2.3, z / 2.3));
        y += 0.17 * smooth(2.4, 5, ad) * noise(x * 0.6, z * 0.6);
        // river boulders, off the ford line
        if (riverNear > 0) { const c = Math.max(0, noise(x * 0.62 + 40, z * 0.62) - 0.34); y += riverNear * c * lerp(0.35, 1.7, smooth(1.4, 4, ad)); }
        // how deep the soft mud goes
        const patch = clamp(0.5 + 0.5 * noise(s / 6, d / 3 + 11), 0, 1);
        let D = on * calm * ((0.03 + 0.07 * patch) * (1 - road) + ruts * (0.04 + 0.06 * patch) + bog * (0.22 + 0.44 * sink + 0.08 * patch) + climb * 0.03 + side * 0.02) * (1 - 0.7 * side) + 0.05 * smooth(3, 5, ad);
        D *= 1 - 0.9 * smooth(0.5, 1, riverNear);
        this.h[k] = y; this.soft[k] = D;
        this.slick[k] = clamp(0.25 + 0.55 * (1 - road) + 0.3 * climb + 0.25 * bog - 0.55 * riverNear - 0.3 * side, 0, 1);
        this.churn[k] = clamp(on * (0.9 * bog + (L + Rr) * (0.45 * ruts + 0.3 * (1 - road) + 0.35 * climb) + (0.55 * ruts + 0.4 * climb + 0.12 * (1 - road)) * (0.45 + 0.9 * patch) * (1 - 0.7 * riverNear)), 0, 1);
      }
    }
    // the log bridge, its ends bedded flush into either lip
    const b = this.bridge, s0 = R.bridge - GULLY.half - 1.5, s1 = R.bridge + GULLY.half + 1.5;
    Object.assign(b, { s0, s1, y0: this.gridH(s0, 0) - 0.26, y1: this.gridH(s1, 0) - 0.26, r: 0.27, logs: [-1.14, -0.36, 0.36, 1.14], x: this.at(R.bridge, 0).x, z: this.at(R.bridge, 0).z });
    // the shape as built, to measure how much the trucks have dug out of it
    this.h0 = this.h.slice();
  }

  // ---------- reading the grid ----------
  bil(A, s, d) {
    const u = clamp(s / DS, 0, this.ns - 1.001), v = clamp(d / DD + (ND - 1) / 2, 0, ND - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = i * ND + j;
    return (A[k] * (1 - b) + A[k + 1] * b) * (1 - a) + (A[k + ND] * (1 - b) + A[k + ND + 1] * b) * a;
  }
  gridH(s, d) { return this.bil(this.h, s, d); }
  height(x, z) {
    const q = this.locate(x, z, TMP);
    if (q.far) return this.demAt(x, z);
    return Math.abs(q.d) < HALF - 0.2 ? this.bil(this.h, q.s, q.d) : this.shape(q.s, q.d, x, z);
  }
  /** The current there, m/s: fastest in the middle of the river, slack along its banks. */
  flowAt(x, z) { const q = this.locate(x, z, TMP), k = (q.s - ROUTE.river - (TRIAL ? 0.0022 * q.d * Math.abs(q.d) : 0)) / (RIVER.half + 1); return this.flow * lerp(1.65, 0.45, clamp(k * k, 0, 1)); }
  waterY(x, z) {
    const q = this.locate(x, z, TMP);
    return !q.far && Math.abs(q.s - ROUTE.river - (TRIAL ? 0.0022 * q.d * Math.abs(q.d) : 0)) < RIVER.reach && Math.abs(q.d) < 115 ? this.riverY : -1e9;
  }

  /** The bare logs of the bridge are round timber, solid from every side. For something at (x, z) that reaches from lo to hi and is 2w thick: one {pen, nx, ny, nz, y} for each log it is inside of. */
  logs(x, z, lo, hi, w, out) {
    const b = this.bridge, q = this.locate(x, z, TMP), k = (q.s - b.s0) / (b.s1 - b.s0); out.length = 0; if (q.far || k < 0 || k > 1 || Math.abs(q.d) > 1.9) return out;
    const st = (b.y1 - b.y0) / (b.s1 - b.s0), yc = lerp(b.y0, b.y1, k), e = clamp(yc, lo, hi) - yc, i = clamp(Math.round(q.s / DS), 0, this.ns - 1), tx = this.tx[i], tz = this.tz[i];
    for (const c of b.logs) { const a = q.d - c, D = Math.hypot(a, e), pen = b.r + w - D; if (pen <= 0 || D < 1e-4) continue; const nd = a / D, ny = e / D; out.push({ c, pen, nx: nd * tz - st * ny * tx, ny, nz: -nd * tx - st * ny * tz, y: yc + ny * b.r }); }
    return out;
  }

  /** How high the floor of the bridge is at (s, d): poles lashed across the logs, one bay at a time. -1e9 where there is none (yet). bare: for somebody on foot the logs alone will do. */
  deck(s, d, bare) { const b = this.bridge, k = (s - b.s0) / (b.s1 - b.s0); return k > 0 && k < 1 && (bare || Math.floor(k * 6) < b.laid) && Math.abs(d) < 1.55 ? lerp(b.y0, b.y1, k) + b.r + 0.07 : -1e9; }
  /** What a wheel or a skid plate finds under it. y is the height of its lowest point: a deck only counts from above. */
  ground(x, z, y, o) {
    const q = this.locate(x, z, TMP), s = q.s, d = q.d;
    o.s = s; o.d = d; o.deck = 0; o.fixed = false; o.on = null;
    if (q.far || Math.abs(d) > HALF - 0.4) {
      o.h = this.height(x, z); o.soft = 0.05; o.slick = 0.5; const e = 0.4;
      o.nx = (this.height(x - e, z) - this.height(x + e, z)) / (2 * e); o.nz = (this.height(x, z - e) - this.height(x, z + e)) / (2 * e);
    } else {
      o.h = this.bil(this.h, s, d); o.soft = this.bil(this.soft, s, d); o.slick = this.bil(this.slick, s, d);
      const e = 0.18, hs = (this.gridH(s + e, d) - this.gridH(s - e, d)) / (2 * e), hd = (this.gridH(s, d + e) - this.gridH(s, d - e)) / (2 * e);
      const i = clamp(Math.round(s / DS), 0, this.ns - 1), tx = this.tx[i], tz = this.tz[i];
      o.nx = -(hs * tx + hd * tz); o.nz = -(hs * tz - hd * tx);
      const b = this.bridge;
      if (s > b.s0 && s < b.s1) {
        const st = (b.y1 - b.y0) / (b.s1 - b.s0), deck = this.deck(s, d); if (deck > -1e8) o.fixed = true;      // the bare logs: see logs()
        if (deck > o.h && y > deck - 0.15) { o.h = deck; o.soft = 0; o.deck = 2; o.slick = 0.1; o.nx = -st * tx; o.nz = -st * tz; }
      }
    }
    for (const m of this.items) {                                          // a sand ladder is a plank from one end to the other, at whatever slope it lies. What mud there is on top of it is soon squeezed away
      const dx = x - m.x, dz = z - m.z, a = dx * m.fx + dz * m.fz, c = dx * m.fz - dz * m.fx;
      if (Math.abs(a) < 0.80 && Math.abs(c) < 0.25) {
        if (!m.y) this.lay(m); const st = (m.y[1] - m.y[0]) / 1.4, p = (m.y[0] + m.y[1]) / 2 + st * clamp(a, -0.7, 0.7) - 0.05 * smooth(0.60, 0.80, Math.abs(a));
        o.on = m; o.a = a; o.over = Math.max(0, o.h - p); o.soft = 0.3 * o.over; o.h = p + o.soft; o.slick = 0.05; o.fixed = true; o.nx = -st * m.fx; o.nz = -st * m.fz;
      }
    }
    const l = 1 / Math.hypot(o.nx, 1, o.nz); o.nx *= l; o.ny = l; o.nz *= l;
    return o;
  }

  /** A sand ladder is laid down: m.y are its two ends. They lie on the mud, or on the soup that stands over it, where one can see them, until a wheel presses them down. The end with a wheel right behind it is shoved in under the tyre, so that it makes a ramp. */
  lay(m, wheels = [], R = 0.405) {
    m.top = []; m.mud = []; m.y = [-0.7, 0.7].map((a, i) => {
      const x = m.x + m.fx * a, z = m.z + m.fz * a, q = this.locate(x, z, {}), out = q.far || Math.abs(q.d) > HALF - 0.4, deck = out ? -1e9 : this.deck(q.s, q.d), h = m.top[i] = Math.max(this.height(x, z), deck) + 0.045, mud = m.mud[i] = deck > -1e8 ? 0 : out ? 0.05 : this.bil(this.soft, q.s, q.d); let y = this.pool && !out ? Math.max(h, this.bil(this.pool, q.s, q.d) + 0.02 * this.wet + 0.05) : h;
      for (const W of wheels) if (Math.hypot(W.c[0] - x, W.c[2] - z) < 0.6) y = Math.min(y, W.c[1] - R + 0.05); return Math.max(y, h - mud - 0.03);
    }); return m;
  }
  /** The end of a ladder that a tyre of radius R at x, z has under it, though its hub is not over the ladder yet. e: how far the hub is short of it, h: how low the tyre would sit on it. */
  rung(x, z, R, o) {
    o.m = null; for (const m of this.items) {
      const dx = x - m.x, dz = z - m.z, a = dx * m.fx + dz * m.fz, e = Math.abs(a) - 0.79; if (e < 0 || e > R * 0.96 || Math.abs(dx * m.fz - dz * m.fx) > 0.25) continue;
      if (!m.y) this.lay(m); const h = m.y[a > 0 ? 1 : 0] - R + Math.sqrt(R * R - e * e); if (!o.m || h > o.h) { o.m = m; o.a = a; o.e = e; o.h = h; o.k = Math.sign(a); }
    } return o.m;
  }
  /** N newtons stand on a ladder, a metres along it: each end goes down until the mud under it carries its share, and stays there. */
  press(m, a, N, dt) {
    for (const i of [0, 1]) {
      const F = N * clamp(0.5 + (i ? a : -a) / 1.4, 0, 1), z = Math.max(0, m.top[i] - m.y[i]), low = m.top[i] - m.mud[i] - 0.03, K = 3.2 * lerp(40000, 25000, this.wet) * (0.5 + 4.2 * z) * z;
      if (F > K) m.y[i] = Math.max(low, m.y[i] - Math.min(0.8, (F - K) / 9000) * dt);
    }
  }
  /** A tyre presses the mud down by `press` metres and slings `dig` metres out from under itself, over its footprint. */
  deform(s, d, press, dig, width) {
    const ci = Math.round(s / DS), cj = Math.round(d / DD + (ND - 1) / 2);
    if (cj < 5 || cj > ND - 6 || ci < 3 || ci > this.ns - 4) return;
    for (let a = -1; a <= 1; a++) for (let b = -4; b <= 4; b++) {
      const i = ci + a, j = cj + b, k = i * ND + j, e = Math.abs((j - (ND - 1) / 2) * DD - d) / width, fa = a ? 0.55 : 1;
      if (e < 1) {
        const f = (1 - e * e) * fa, soft = this.soft[k], p = Math.min(press * f, soft * 0.5);
        const room = clamp(1 - (this.h0[k] - this.h[k]) / 0.55, 0, 1), g = dig * f * room;
        this.h[k] -= p + g; if (e < 0.62) this.tread[k] = clamp(this.tread[k] + p * 40 - g * 30, 0, 1); this.soft[k] = Math.max(0, soft - p - g * 0.35); this.churn[k] = Math.min(1, this.churn[k] + (p + g) * 9);
      } else if (e < 2.1) {                                                // what goes down comes up at the sides
        const f = (press * 0.24 + dig * 0.3) * fa * (1 - Math.abs(e - 1.5) / 0.6);
        if (f > 0 && this.h[k] - this.h0[k] < 0.22) { this.h[k] += f; this.soft[k] += f; this.churn[k] = Math.min(1, this.churn[k] + f * 6); }
      }
    }
    this.dirty.add(Math.floor((ci - 1) / CHUNK)); this.dirty.add(Math.floor((ci + 1) / CHUNK));
  }
  /** Shovel work: takes the soft mud away from round a wheel and rounds off what is left. */
  dig(x, z, r) {
    const q = this.locate(x, z, {}), ci = Math.round(q.s / DS), cj = Math.round(q.d / DD + (ND - 1) / 2), a = Math.ceil(r / DS), b = Math.ceil(r / DD), low = this.gridH(q.s, q.d);
    for (let i = Math.max(1, ci - a); i <= Math.min(this.ns - 2, ci + a); i++) for (let j = Math.max(1, cj - b); j <= Math.min(ND - 2, cj + b); j++) {
      const f = 1 - smooth(0.4, 1, Math.hypot((i - ci) * DS, (j - cj) * DD) / r), k = i * ND + j; if (f <= 0) continue;
      const cut = f * (this.soft[k] * 0.6 + Math.max(0, this.h[k] - low) * 0.4); this.h[k] -= Math.min(cut, 0.2); this.soft[k] *= 1 - 0.6 * f; this.churn[k] = Math.min(1, this.churn[k] + 0.5 * f);
    }
    for (let i = ci - a; i <= ci + a; i += 5) this.dirty.add(Math.floor(i / CHUNK));
  }
  /** A shell has gone off here: a bowl of radius r, and what was in it lies round it as a rim. */
  crater(x, z, r, deep) {
    const q = this.locate(x, z, {}), B = this.bridge; if (q.far || Math.abs(q.d) > HALF - 2 || q.s < 3 || q.s > this.len - 3 || (q.s > B.s0 - 1.5 && q.s < B.s1 + 1.5)) return; this.shot = [x, z];
    const ci = Math.round(q.s / DS), cj = Math.round(q.d / DD + (ND - 1) / 2), a = Math.ceil(1.75 * r / DS), b = Math.ceil(1.75 * r / DD);
    for (let i = Math.max(1, ci - a); i <= Math.min(this.ns - 2, ci + a); i++) for (let j = Math.max(1, cj - b); j <= Math.min(ND - 2, cj + b); j++) {
      const k = i * ND + j, e = Math.hypot(i * DS - q.s, (j - (ND - 1) / 2) * DD - q.d) / r;
      if (e < 1) { const cut = deep * (1 - e * e) * clamp(1 - (this.h0[k] - this.h[k]) / 0.55, 0, 1); this.h[k] -= cut; this.soft[k] = Math.max(0, this.soft[k] - cut * 0.5); this.churn[k] = 1; this.tread[k] = 0; }
      else if (e < 1.75) { const f = deep * 0.24 * (1 - Math.abs(e - 1.25) / 0.5); if (f > 0) { if (this.h[k] - this.h0[k] < 0.22) { this.h[k] += f; this.soft[k] += f; } this.churn[k] = Math.min(1, this.churn[k] + f * 9); this.tread[k] *= 0.5; } }
    }
    for (let i = ci - a; i <= ci + a; i += 2) this.dirty.add(Math.floor(i / CHUNK));
  }
}
export const CHUNK = 60;                                                   // grid rows in one drawn piece (12 m)
const TMP = { s: 0, d: 0, far: false };
