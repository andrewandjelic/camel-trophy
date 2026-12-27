/* On rails: how a truck of the convoy stands and rolls without any physics of its own. Pure arithmetic, no three.js, so that tools/ can check it. Who drives when and where is in caravan.js, how it looks in many.js.
 *   Way      a line over the land: place, heading and bend at every metre, read between its points
 *   Pose     where a truck is whose REAR axle stands at a place of that line: body, axles, wheels. Measured against 24 trucks of each kind that had settled on their springs (27 December 2026): height within 12 mm, tilt within 0.2 degrees, axles 4 mm
 *   lend()   hands all that to a real Truck object, for whoever wants to run into it, draw it or go round it
 * World axes: x, z, heading h with (sin h, cos h) ahead and (cos h, -sin h) to the left, as everywhere (world.at). Body axes: x left, y up, z ahead. Metres, seconds, radians. */
import { clamp, HALF } from './world.js';
export const ROW = 32, REST = { 110: 0.921, 90: 0.926, disco: 0.922 }, TYRE = 0.028;      // ROW: numbers a truck has in caravan.rows. REST: how high her centre of gravity stands over level ground, m. TYRE: how far a tyre is pressed in at rest
const LEANS = [1.14, 1.21], SWING = 2 * Math.PI * 1.2, FADE = 0.25, turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));      // LEANS: she pitches and rolls that much further than the ground under her does. SWING, FADE: her springs: 1.2 swings a second, a quarter of what would stop them at once

export class Way {
  /** L: [[x, z], ...] in world metres, a point every `step` of them, the first one at metre `from`. Evened out like the round of the plain (convoy.js): the points of the roads lie on a grid of 25 cm, and their sharpest bends are tighter than a truck can turn. It moves the line by 30 cm at most. closed: the last point is followed by the first. */
  constructor(L, from = 0, step = 0.5, name = '', closed = false) {
    let P = L.map((p) => [...p]); const m = P.length, at = (i) => (closed ? P[((i % m) + m) % m] : P[clamp(i, 0, m - 1)]); for (let r = 0; r < 20; r++) P = P.map((p, i) => (closed || (i && i < m - 1) ? [0, 1].map((k) => (at(i - 1)[k] + 2 * p[k] + at(i + 1)[k]) / 4) : p)); if (closed) P.push([...P[0]]); const n = this.n = P.length; Object.assign(this, { from, step, name, closed, to: from + (n - 1) * step }); this.X = Float64Array.from(P, (p) => p[0]); this.Z = Float64Array.from(P, (p) => p[1]); const H = this.H = new Float64Array(n), K = this.K = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i + 1), h = Math.atan2(b[0] - a[0], b[1] - a[1]); H[i] = i ? H[i - 1] + turn(h - H[i - 1]) : h; } const all = H[n - 1] - H[0], turned = (i) => (closed && i < 0 ? H[i + n - 1] - all : closed && i >= n ? H[i - n + 1] + all : H[clamp(i, 0, n - 1)]); for (let i = 0; i < n; i++) { const a = closed ? i - 3 : Math.max(0, i - 3), b = closed ? i + 3 : Math.min(n - 1, i + 3); K[i] = (turned(b) - turned(a)) / ((b - a) * step); }
  }
  /** The place v metres to the left of metre u: o.x, o.z, o.h its heading, o.k how sharp the line bends there (1/m, + to the left). Beyond its ends it goes straight on. */
  at(u, v, o) {
    const q = (u - this.from) / this.step, i = clamp(Math.floor(q), 0, this.n - 2), f = clamp(q, 0, this.n - 1) - i, over = (q - i - f) * this.step, { X, Z, H, K } = this, h = o.h = H[i] + (H[i + 1] - H[i]) * f, s = Math.sin(h), c = Math.cos(h); o.k = over ? 0 : K[i] + (K[i + 1] - K[i]) * f; o.x = X[i] + (X[i + 1] - X[i]) * f + s * over + c * v; o.z = Z[i] + (Z[i + 1] - Z[i]) * f + c * over - s * v; return o;
  }
  /** Where a place lies: o.u its metre, o.v metres to the left, o.far how far off the line. was: the metre it had a moment ago, looked at first: between two hairpins the next leg is nearer through the air than along the way. */
  near(x, z, o, was = null) {
    const { X, Z, n, step, from } = this; let e = 1e18, k = 0; const look = (a, b, by) => { for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i += by) { const r = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (r < e) { e = r; k = i; } } }; if (was !== null) { const i = Math.round((was - from) / step); look(i - 24, i + 24, 1); } if (e > 225) { e = 1e18; look(0, n - 1, 8); look(k - 8, k + 8, 1); }
    const h = this.H[k], s = Math.sin(h), c = Math.cos(h), dx = x - X[k], dz = z - Z[k], a = dx * s + dz * c; o.v = dx * c - dz * s; o.u = from + k * step + (k === 0 || k === n - 1 ? a : clamp(a, -step, step)); o.far = Math.sqrt(e); return o;
  }
}
/** From one side offset to another over t = 0..1 without a jump in the bend of the line: out[0] offset, out[1] slope, out[2] its change, all by t. y0, y1: the offsets, m0, m1: the slopes at the ends (how askew she stands there, times the length). */
export function shift(t, y0, y1, m0, m1, out) {
  const t2 = t * t, t3 = t2 * t, d = y1 - y0; out[0] = y0 + d * t3 * (10 - 15 * t + 6 * t2) + m0 * (t - 6 * t3 + 8 * t3 * t - 3 * t3 * t2) + m1 * (-4 * t3 + 7 * t3 * t - 3 * t3 * t2); out[1] = d * 30 * t2 * (1 - 2 * t + t2) + m0 * (1 - 18 * t2 + 32 * t3 - 15 * t3 * t) + m1 * (-12 * t2 + 28 * t3 - 15 * t3 * t); out[2] = d * 60 * t * (1 - 3 * t + 2 * t2) + m0 * (-36 * t + 96 * t2 - 60 * t3) + m1 * (-24 * t + 84 * t2 - 60 * t3); return out;
}
/** How long such a shift by y metres has to be, so that no bend in it is tighter than r metres. */
export const reach = (y, r = 6) => Math.sqrt(5.78 * Math.abs(y) * r);

/** What the wheels of a truck on rails stand on: the surface less what they sink into it, poles on a bridge included. In Sabah the mud, elsewhere soft sand and black soil. */
export function floorOf(world) {
  const q = { s: 0, d: 0 }, g = {}, most = world.sand ? 0.10 : 0.17, edge = HALF - 0.5, B = world.bridge, logs = !!world.sand && !!world.beams?.length, wet = () => most + 0.04 * (world.wet || 0);      // most: how deep a wheel goes in at a walk, m (measured: 0.16 in dry clay, 0.21 in wet, 0.12 in earth, 0.06 in river sand on soft tyres)
  return (x, z) => { world.locate(x, z, q); if (q.far || Math.abs(q.d) > edge) return world.height(x, z); const h = world.bil(world.h, q.s, q.d) - Math.min(wet(), world.bil(world.soft, q.s, q.d)); if (logs && world.beamsAt(x, z).length) return Math.max(h, world.ground(x, z, 1e9, g).h); return B && q.s > B.s0 && q.s < B.s1 ? Math.max(h, world.deck(q.s, q.d)) : h; };
}
/** Six springs of a truck: how far her body is off its place, up, in pitch and in roll, m and rad, and how fast that goes; and where the ground had her a moment ago. fresh: she has just been put there. */
export const SPRINGS = 13;
/** Where the ground puts a truck whose rear axle has its middle at x, z and whose nose points along h: o.g the ground under each wheel, o.y how high her centre of gravity is, o.p and o.r pitch and roll (as in her attitude: Y(h) X(p) Z(r)). */
export function lies(x, z, h, S, kind, floor, o) {
  const s = Math.sin(h), c = Math.cos(h), L = S.wheelbase, a = S.track / 2, fx = x + s * L, fz = z + c * L, g = o.g ||= [0, 0, 0, 0], h0 = g[0] = floor(fx + c * a, fz - s * a), h1 = g[1] = floor(fx - c * a, fz + s * a), h2 = g[2] = floor(x + c * a, z - s * a), h3 = g[3] = floor(x - c * a, z + s * a), front = (h0 + h1) / 2, rear = (h2 + h3) / 2, up = (front - rear) / L, side = ((h0 - h1) + (h2 - h3)) / 2 / S.track;
  o.y = rear + up * ((S.R - S.cg) * up - S.zR) / Math.sqrt(1 + up * up) + (REST[kind] ?? S.cg - TYRE) * Math.sqrt(1 + up * up + side * side); o.p = -Math.atan(up) * LEANS[0]; o.r = (Math.atan((h0 - h1) / S.track) + Math.atan((h2 - h3) / S.track)) / 2 * LEANS[1]; return o;
}
/** How far each hub is above its place at rest, m, with the ground at g under the wheels, for a truck whose centre of gravity is y high and whose attitude has R3, R4, R5 for its middle row. */
const hang = (g, i, S, y, R3, R4, R5) => (g + S.R - TYRE - (y + (i & 1 ? -S.track : S.track) / 2 * R3 + (S.R - S.cg) * R4 + (i < 2 ? S.zF : S.zR) * R5)) / R4, LIE = {}, GOAL = [0, 0, 0];
/** Works out one truck. P: { x, z, h, k: place and heading of the middle of her rear axle and how sharp she turns, v: m/s, a: m/s2, S: her measures (KINDS), kind }. floor: as from floorOf(). W: SPRINGS numbers of hers in an array, from w on. rows: where the first twelve numbers of her row go, from o on (caravan.js: ROW).
 * D: how a recorded drive differs from that (class Takes): D[D_Y ...] is added to what the ground gives, and her springs rest meanwhile, for they are in the recording. */
export function pose(P, floor, W, w, rows, o, dt, D = null) {
  const { x, z, h, S } = P, g = lies(x, z, h, S, P.kind, floor, LIE), low = S.R - S.cg, goal = GOAL; goal[0] = g.y; goal[1] = g.p; goal[2] = g.r;
  if (W[w + 12]) { for (let i = 0; i < 3; i++) { W[w + i] = W[w + 3 + i] = W[w + 9 + i] = 0; W[w + 6 + i] = goal[i]; } W[w + 12] = 0; } else if (D) { const k = Math.exp(-4 * dt); for (let i = 0; i < 3; i++) { W[w + i] *= k; W[w + 3 + i] = W[w + 9 + i] = 0; W[w + 6 + i] = goal[i]; } } else if (dt > 0) for (let i = 0; i < 3; i++) {      // her body is thrown by what the ground does under it, not dragged along behind it: on a slope she does not sink into her axles
    const v = clamp((goal[i] - W[w + 6 + i]) / dt, -4, 4), pull = i === 1 ? -0.55 * P.a * SWING * SWING / 57 : 0; W[w + 3 + i] -= clamp(v - W[w + 9 + i], -0.5, 0.5); W[w + 3 + i] += (pull - SWING * SWING * W[w + i] - 2 * FADE * SWING * W[w + 3 + i]) * dt; W[w + i] = clamp(W[w + i] + W[w + 3 + i] * dt, i ? -0.10 : -0.07, i ? 0.10 : 0.06); W[w + 6 + i] = goal[i]; W[w + 9 + i] = v; }      // pull: braking she dips, by half a degree for each m/s2. Speed first, then place, or they ring for seconds at twenty pictures a second
  const y = goal[0] + W[w] + (D ? D[3] : 0), p = (goal[1] + W[w + 1] + (D ? D[4] : 0)) / 2, r = (goal[2] + W[w + 2] + (D ? D[5] : 0)) / 2, sy = Math.sin(h / 2), cy = Math.cos(h / 2), sp = Math.sin(p), cp = Math.cos(p), sr = Math.sin(r), cr = Math.cos(r), ax = cy * sp, ay = sy * cp, az = -sy * sp, aw = cy * cp, qx = ax * cr + ay * sr, qy = ay * cr - ax * sr, qz = az * cr + aw * sr, qw = aw * cr - az * sr;
  const R1 = 2 * (qx * qy - qz * qw), R2 = 2 * (qx * qz + qy * qw), R3 = 2 * (qx * qy + qz * qw), R4 = 1 - 2 * (qx * qx + qz * qz), R5 = 2 * (qy * qz - qx * qw), R7 = 2 * (qy * qz + qx * qw), R8 = 1 - 2 * (qx * qx + qy * qy), X = x - low * R1 - S.zR * R2, Z = z - low * R7 - S.zR * R8;      // the middle of the rear axle stands over its place on the line, whatever way she leans
  rows[o] = X; rows[o + 1] = y; rows[o + 2] = Z; rows[o + 3] = qx; rows[o + 4] = qy; rows[o + 5] = qz; rows[o + 6] = qw; rows[o + 7] = clamp(Math.atan(S.wheelbase * P.k), -S.steer, S.steer); for (let i = 0; i < 4; i++) rows[o + 8 + i] = clamp(hang(g.g[i], i, S, y, R3, R4, R5) + (D ? D[6 + i] : 0), S.limit[1], S.limit[0]);
}
/** What a recorded drive says of every moment, RATE times a second, and how finely (steps to the unit): 0 metre of her rear axle, counted from the first one of the trial; 1 metres to the left; 2 heading against that of the way; 3 height, 4 pitch, 5 roll, 6-9 the hubs, all of them as differences from what lies() makes of the ground; 10 steering; 11-14 how far the wheels have turned; 15 rpm; 16 load; 17 bits: 1 brake, 2 five men push, 4 she is on the cable. */
export const TAKE = { VERSION: 1, RATE: 12, SCALE: [1000, 1000, 5000, 1000, 5000, 5000, 1000, 1000, 1000, 1000, 2000, 200, 200, 200, 200, 0.2, 100, 1] };
/** The recorded drives of one chapter: assets/takes/<chapter>.bin, made by tools/make_takes.mjs. list: { course, name, how: clean, fast, again, stuck or cable, kind, n: pictures, secs, marks }. Nobody waits for the file, and without it they crawl. */
export class Takes {
  constructor(buf) { const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); if (H.v !== TAKE.VERSION) throw new Error('takes of another version'); this.list = H.list; this.data = new Int16Array(buf, 4 + n); this.reels = []; for (const q of this.list) q.secs = (q.n - 1) / TAKE.RATE; }
  /** Unpacks what is in the file. */
  static async open(bytes) { return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }
  static async load(url) { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status}`); return new Takes(await Takes.open(await r.arrayBuffer())); }
  /** The numbers of take k, made out of the steps in the file when somebody first asks for it. */
  reel(k) { let A = this.reels[k]; if (A) return A; const { n, at } = this.list[k], S = TAKE.SCALE, w = S.length, D = this.data; A = this.reels[k] = new Float32Array(n * w); for (let j = 0; j < w; j++) { let v = 0; const f = 1 / S[j], o = at + j * n; for (let i = 0; i < n; i++) A[i * w + j] = (v += D[o + i]) * f; } return A; }
  /** Where she is t seconds into take k: out gets the numbers of TAKE, on a smooth curve through the four pictures around it. */
  at(k, t, out) {
    const A = this.reel(k), { n } = this.list[k], w = TAKE.SCALE.length, u = clamp(t * TAKE.RATE, 0, n - 1), i = Math.min(n - 2, Math.floor(u)), f = u - i, a = Math.max(0, i - 1) * w, b = i * w, c = b + w, d = Math.min(n - 1, i + 2) * w; for (let j = 0; j < w - 1; j++) { const p = A[b + j], q = A[c + j]; out[j] = p + 0.5 * f * (q - A[a + j] + f * (2 * A[a + j] - 5 * p + 4 * q - A[d + j] + f * (3 * (p - q) + A[d + j] - A[a + j]))); } out[w - 1] = A[(f < 0.5 ? b : c) + w - 1]; return out;
  }
}
/** Hands row o of rows to a Truck object T (made without an engine: new Truck(world, null, kind)), as if it had driven there: for contact, for whoever walks round it, for a real model that draws it. v: how fast it moves; it is a rock while it stands (still) and pushes while it rolls. Nobody ever steps it: awake -1. */
export function lend(T, rows, o, k = 0) {
  const S = T.S, q = T.q; T.p[0] = rows[o]; T.p[1] = rows[o + 1]; T.p[2] = rows[o + 2]; q[0] = rows[o + 3]; q[1] = rows[o + 4]; q[2] = rows[o + 5]; q[3] = rows[o + 6]; T.rot(); const R = T.R, v = rows[o + 16]; T.v[0] = R[2] * v; T.v[1] = R[5] * v; T.v[2] = R[8] * v; T.om[0] = T.om[2] = 0; T.om[1] = v * k; T.steer = rows[o + 7]; T.still = Math.abs(v) < 0.02; T.awake = -1; T.extra = null; T.rpm = rows[o + 17]; T.mud = rows[o + 23]; T.dust = rows[o + 24]; T.fresh = rows[o + 25]; T.input.throttle = rows[o + 18]; T.input.brake = rows[o + 19] >= 4 ? 0.5 : 0; T.engineOn = T.rpm > 0;
  for (let i = 0; i < 2; i++) { const a = rows[o + 8 + 2 * i], b = rows[o + 9 + 2 * i], A = T.axle[i]; A.y = (a + b) / 2; A.a = Math.atan((a - b) / S.track); } for (let i = 0; i < 4; i++) { const W = T.wheel[i], e = i & 1 ? -1 : 1, x = e * S.track / 2, y = S.R - S.cg + rows[o + 8 + i], z = i < 2 ? S.zF : S.zR; W.rot = rows[o + 12 + i]; W.om = v / S.R; W.steer = i < 2 ? T.steer : 0; W.flat = TYRE; W.lean = 0; W.hit[0] = R[1]; W.hit[1] = R[4]; W.hit[2] = R[7]; W.contact = true; W.c[0] = T.p[0] + R[0] * x + R[1] * y + R[2] * z; W.c[1] = T.p[1] + R[3] * x + R[4] * y + R[5] * z; W.c[2] = T.p[2] + R[6] * x + R[7] * y + R[8] * z; }
  return T;
}
/** The outline of a truck seen from above, as [x, z, half length, half width, heading]: apart() asks whether two of them keep so many metres between them. The middle of the sheet lies 0.13 m behind the centre of gravity. */
export const box = (x, z, h, S, o = []) => { const B = S.boxes[0], f = B[4], b = Math.min(B[3], S.boxes[3]?.[3] ?? B[3]), m = (f + b) / 2; o[0] = x + Math.sin(h) * m; o[1] = z + Math.cos(h) * m; o[2] = (f - b) / 2; o[3] = B[0]; o[4] = h; return o; };
export function apart(A, B, gap = 0) {
  const dx = B[0] - A[0], dz = B[1] - A[1], far = Math.hypot(A[2], A[3]) + Math.hypot(B[2], B[3]) + gap; if (dx * dx + dz * dz > far * far) return true; for (let i = 0; i < 4; i++) { const h = (i < 2 ? A[4] : B[4]) + (i & 1) * Math.PI / 2, s = Math.sin(h), c = Math.cos(h), r = (Q) => { const e = Q[4] - h; return Math.abs(Math.cos(e)) * Q[2] + Math.abs(Math.sin(e)) * Q[3]; }; if (Math.abs(dx * s + dz * c) > r(A) + r(B) + gap) return true; } return false;
}
