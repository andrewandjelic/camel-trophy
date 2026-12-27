/* What both co-drivers are made with: arithmetic, the skeleton as it stands, sheets laid round bones, needles and brushes for cloth, and the hands and boots they have in common.
 * Axes of a body: x to its left, y up, z the way it faces; metres, in the size of the larger one. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, ANDES } from './world.js';
export const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- arithmetic on [x, y, z]; a turn is its three columns ----------
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], off = (v, n) => add(v, n, -dot(v, n));
export const go = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]], by = (A, B) => [go(A, B[0]), go(A, B[1]), go(A, B[2])], tr = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
/** a turn of a round the unit vector n */
export const turn = (n, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = n; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };
/** the frame that points along d with its hinge along h */
export const frame = (d, h) => { const D = unit(d), X = unit(off(h, D)); return [X, D, cross(X, D)]; };
export const half = (A, B, t = 0.5) => { const Y = unit(mix(A[1], B[1], t)), X = unit(off(mix(A[0], B[0], t), Y)); return [X, Y, cross(X, Y)]; };
export const euler = (yaw, pitch, roll) => by(turn([0, 1, 0], yaw), by(turn([1, 0, 0], pitch), turn([0, 0, 1], roll)));

/** A table of rows [t, values...], smooth between them. */
export const prof = (T) => (t) => { let i = 1; while (i < T.length - 1 && t > T[i][0]) i++; const a = T[i - 1], b = T[i], p = T[i - 2] || a, q = T[i + 1] || b, w = b[0] - a[0], u = clamp((t - a[0]) / w, 0, 1), u2 = u * u, u3 = u2 * u; return a.slice(1).map((A, k) => { k++; const B = b[k], m = (B - p[k]) / (b[0] - p[0]) * w, n = (q[k] - A) / (q[0] - a[0]) * w; return (2 * u3 - 3 * u2 + 1) * A + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * B + (u3 - u2) * n; }); };
export const pw = (x, n) => Math.sign(x) * Math.abs(x) ** (2 / n), hump = (x, y = 0) => Math.exp(-x * x - y * y), TAU = 2 * PI;

// ---------- where his joints are when he stands with his arms hanging: 1.78 m, in boots ----------
export const JOINT = { hips: [0, 0.985, -0.010], waist: [0, 1.090, -0.005], chest: [0, 1.250, -0.015], neck: [0, 1.515, -0.035], head: [0, 1.650, -0.005],
  clav: [0.02, 1.462, 0.005], arm: [0.183, 1.448, -0.020], elbow: [0.2494, 1.1606, -0.020], fore: [0.2494, 1.1606, -0.020], hand: [0.2903, 0.9075, 0.0337], grip: [0.3035, 0.8178, 0.0533], tips: [0.3099, 0.7772, 0.0619], thumb: [0.2905, 0.8730, 0.0750], thumb2: [0.2835, 0.8380, 0.1005],
  thigh: [0.092, 0.965, -0.005], knee: [0.096, 0.530, 0.008], shin: [0.096, 0.530, 0.008], foot: [0.094, 0.108, -0.022], toe: [0.097, 0.036, 0.108] };
const MID = ['hips', 'waist', 'chest', 'neck', 'head'], SIDE = Object.keys(JOINT).slice(5), mirror = (v) => [-v[0], v[1], v[2]];
/** A skeleton: where its joints are at rest, how long its limbs are, and how its hands and soles lie. more: bones only this body has, by their joints; pairs: the same, one on either side. */
export function skeleton(JOINT, more = {}, pairs = {}) {
  JOINT = { ...JOINT, ...more, ...pairs }; const BONES = [...MID, ...SIDE.map((n) => n + 0), ...SIDE.map((n) => n + 1), ...Object.keys(more), ...Object.keys(pairs).flatMap((n) => [n + 0, n + 1])], BONE = Object.fromEntries(BONES.map((n, i) => [n, i]));      // 0 left, 1 right
  const LEN = { arm: 0.295, fore: 0.262, thigh: 0.4352, shin: 0.4233 };
  const HAND = (() => { const d = unit(sub(JOINT.grip, JOINT.hand)), b = unit(off([0, 0, 1], d)), p = cross(d, b); return { d, b, p, bar: add(add(JOINT.hand, d, 0.088), p, 0.026) }; })();      // of the left hand: along it, across it to the thumb, out of the palm, and the middle of what it holds
  const SOLE = { ankle: [0, JOINT.foot[1], 0], heel: [0, 0, -0.068], ball: [0.003, 0.036, 0.130] }, REACH = [(LEN.thigh + LEN.shin) * 0.9965, (LEN.arm + LEN.fore) * 0.9965];
  const J = (n, s) => (s ? mirror(JOINT[n]) : JOINT[n]), D0 = [0, 1].map((s) => { const m = s ? mirror : (v) => v, d = m(HAND.d), b = m(HAND.b); return { hand: tr([d, b, cross(d, b)]), bar: sub(m(HAND.bar), J('hand', s)), d, b, arm: tr(frame(sub(J('elbow', s), J('arm', s)), [-1, 0, 0])), fore: tr(frame(sub(J('hand', s), J('elbow', s)), [-1, 0, 0])), thigh: tr(frame(sub(J('knee', s), J('thigh', s)), [1, 0, 0])), shin: tr(frame(sub(J('foot', s), J('knee', s)), [1, 0, 0])) }; });
  return { JOINT, BONES, BONE, LEN, HAND, SOLE, REACH, J, D0 };
}

// ---------- cloth: one picture holds all pieces. REG says where each lies in it (x, y, width, depth) and how big it is in metres ----------
/** Needle and thread: creases, seams and pockets as heights in metres. */
export function needles(PIC, REG, R) {
  const H = new Float32Array(PIC * PIC);
  const at = (reg, f, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => { const [X, Y, W, D] = REG[reg]; for (let y = Math.max(0, Math.floor(v0 * D)); y < Math.min(D, v1 * D); y++) for (let x = Math.floor(u0 * W); x < u1 * W; x++) { const w = ((x % W) + W) % W; H[(Y + y) * PIC + X + w] += f((x + 0.5) / W, (y + 0.5) / D); } };
  /** a fold from (u0, v0) to (u1, v1), bowed sideways, w wide and h high */
  const fold = (reg, u0, v0, u1, v1, w, h, bow = 0) => {
    const [, , , , Mu, Mv] = REG[reg], ax = u0 * Mu, ay = v0 * Mv, bx = u1 * Mu, by = v1 * Mv, L = Math.hypot(bx - ax, by - ay) || 1e-3, nx = -(by - ay) / L * bow, ny = (bx - ax) / L * bow, P = Array.from({ length: 9 }, (_, i) => { const t = i / 8, q = 4 * t * (1 - t); return [ax + (bx - ax) * t + nx * q, ay + (by - ay) * t + ny * q]; }), e = w * 2.4, X = P.map((p) => p[0]), Y = P.map((p) => p[1]);
    // every dot of the box round it: how far it is from the nearest of the eight pieces, on which side, and how far along. Most of a box that lies across lies too far off to show: beyond ten times its width a fold is less than the smallest number there is room for, and there nothing has to be worked out
    const [X0, Y0, W, D] = REG[reg], DX = P.slice(1).map((p, i) => p[0] - P[i][0]), DY = P.slice(1).map((p, i) => p[1] - P[i][1]), Q = DX.map((v, i) => v * v + DY[i] * DY[i]), j0 = (Math.min(...Y) - e) / Mv * D, j1 = (Math.max(...Y) + e) / Mv * D, c0 = (Math.min(...X) - e) / Mu * W, c1 = (Math.max(...X) + e) / Mu * W, cx = (bx - ax) / L, cy = (by - ay) / L, off = Math.abs(bow) + 13 * w;
    for (let j = Math.max(0, Math.floor(j0)); j < Math.min(D, j1); j++) { const y = (j + 0.5) / D * Mv, row = (Y0 + j) * PIC + X0; for (let c = Math.floor(c0); c < c1; c++) {
      const x = (c + 0.5) / W * Mu; if (Math.abs((x - ax) * cy - (y - ay) * cx) > off) continue; let d = 1e9, s = 0, k = 0; for (let i = 0; i < 8; i++) { const p = X[i], o = Y[i], dx = DX[i], dy = DY[i]; let t = ((x - p) * dx + (y - o) * dy) / Q[i]; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = x - p - dx * t, qy = y - o - dy * t, q = qx * qx + qy * qy; if (q < d) { d = q; s = (i + t) / 8; k = qx * dy - qy * dx; } }
      const r = Math.sqrt(d) / w * (k > 0 ? 1.35 : 0.8); H[row + ((c % W) + W) % W] += h * Math.exp(-r * r) * Math.sqrt(Math.max(0, Math.sin(s * PI))); } }
  };
  const some = (reg, n, [u0, u1], [v0, v1], ang, spread, len, w, h) => { const [, , , , Mu, Mv] = REG[reg]; for (let i = 0; i < n; i++) { const u = lerp(u0, u1, R()), v = lerp(v0, v1, R()), a = ang + (R() - 0.5) * spread, l = len * (0.6 + 0.8 * R()); fold(reg, u, v, u + Math.cos(a) * l / Mu, v + Math.sin(a) * l / Mv, w * (0.7 + 0.6 * R()), h * (0.4 + 0.9 * R()), (R() - 0.5) * l * 0.5); } };
  /** stitched-on cloth: a raised patch with a clean edge */
  const patch = (reg, u0, v0, u1, v1, h) => { const [, , W, D] = REG[reg]; at(reg, (u, v) => h * smooth(0, 2, Math.min((u - u0) * W, (u1 - u) * W, (v - v0) * D, (v1 - v) * D)), u0, v0, u1, v1); };
  const rough = (reg, f, k, a) => { const [, , , , Mu, Mv] = REG[reg]; at(reg, (u, v) => { const n = (x) => { const p = noise(x * Mu * f + 7.7, v * Mv * f * k); return 1 - Math.abs(p); }, w = smooth(0.88, 1, u); return a * (w ? lerp(n(u), n(u - 1), w) : n(u)); }); };
  return { H, at, fold, some, patch, rough };
}
/** Brushes for the same pieces. */
export function brushes(g, REG, R) {
  const box = (n, f) => { const [x, y, w, h, Mu, Mv] = REG[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h, w / Mu, h / Mv); g.restore(); }, fill = (n, c) => box(n, (w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); });
  const blots = (n, k, c, r0, r1, a, v0 = 0, v1 = 1) => box(n, (w, h) => { for (let i = 0; i < k; i++) { const x = R() * w, y = lerp(v0, v1, R()) * h, r = lerp(r0, r1, R() ** 2); for (const o of [0, -w, w]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, `rgba(${c},${a * (0.4 + 0.6 * R())})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + o - r, y - r, 2 * r, 2 * r); } } });
  const line = (n, c, w0, ...P) => box(n, (w, h) => { g.strokeStyle = c; g.lineWidth = w0; g.beginPath(); P.forEach(([u, v], i) => (i ? g.lineTo(u * w, v * h) : g.moveTo(u * w, v * h))); g.stroke(); });
  return { box, fill, blots, line };
}
/** The slopes of the creases, as a picture. */
export function slopes(H, PIC, REG) {
  const N = new Uint8Array(PIC * PIC * 4); for (let i = 0; i < N.length; i += 4) { N[i] = N[i + 1] = 128; N[i + 2] = N[i + 3] = 255; }
  for (const n in REG) { const [X, Y, W, D, Mu, Mv] = REG[n], px = Mu / W, py = Mv / D; if (!W) continue; for (let y = 0; y < D; y++) { const r = (Y + y) * PIC + X, up = (Y + Math.min(y + 1, D - 1)) * PIC + X, down = (Y + Math.max(y - 1, 0)) * PIC + X; for (let x = 0; x < W; x++) { const sx = (H[r + (x + 1 < W ? x + 1 : 0)] - H[r + (x ? x - 1 : W - 1)]) / (2 * px), sy = (H[up + x] - H[down + x]) / (2 * py), l = 1 / Math.hypot(sx, sy, 1), k = (r + x) * 4; N[k] = 127.5 - 127.5 * sx * l; N[k + 1] = 127.5 - 127.5 * sy * l; N[k + 2] = 127.5 + 127.5 * l; } } }
  const T = new THREE.DataTexture(N, PIC, PIC); T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.anisotropy = 4; T.needsUpdate = true; return T;
}
export const ring = (a) => { const o = TAU * (a - 0.5); return [Math.sin(o), Math.cos(o)]; }, oval = (a, w, f, b, n = 2) => { const [s, c] = ring(a); return [w * pw(s, n), (c > 0 ? f : b) * pw(c, n)]; }, both = (f) => { f(0); f(1); };
export const CLOTH = [0.94, 0, 0], SKIN = [0.56, 0, 0], HIDE = [0.66, 0, 0.5];      // roughness, metal, how much dust it takes: the shader tells cloth, skin and leather apart by these
/** Sheets laid round the bones, u round and v down, the creases pushed out of the cloth. */
export function loom(H, PIC, REG, BONE) {
  const G = { p: [], n: [], uv: [], k: [], si: [], sw: [], i: [], f: [], at: {} }, thin = (n) => { const L = []; for (let i = 0; i < n; i += n < 5 ? 1 : 2) L.push(i); L.push(n); return L; };      // f: the same corners in a second list of triangles, only every other row and column of them: a quarter as many, for shadows and from afar. at: where in the first list each piece of the picture begins
  const high = (reg, u, v) => { const [X, Y, W, D] = REG[reg]; return H[(Y + clamp(Math.round(v * D - 0.5), 0, D - 1)) * PIC + X + (Math.round(u * W - 0.5) + 2 * W) % W]; };
  const sheet = (reg, nu, nv, P, bind, kind, { side = 0, fold = 1, at = (a, t) => [a, t], flip = 0, seam = 0, open = 0 } = {}) => {      // seam: a pair of trousers, whose two halves meet in the middle. open: not closed round, nothing beyond its edges
    G.at[reg] ??= G.i.length; const b0 = G.p.length / 3, [X, Y, W, D] = REG[reg], e = 2e-3, out = flip ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, t = j / nv, p = P(a, t), t1 = clamp(t, 0.006, 0.994), [u, v] = at(a, t), n = mul(unit(cross(sub(P(a, t1 + e), P(a, t1 - e)), sub(P(open ? Math.min(1, a + e) : seam && (a < 0.499 || a > 0.75) ? a : a + e, t1), P(open ? Math.max(0, a - e) : seam && a > 0.499 && a <= 0.75 ? a : a - e, t1)))), out), q = add(p, n, fold * high(reg, u, v)), m = side ? -1 : 1;
      G.p.push(q[0] * m, q[1], q[2]); G.n.push(n[0] * m, n[1], n[2]); G.uv.push((X + 0.5 + clamp(u, 0, 1) * (W - 1)) / PIC, (Y + 0.5 + clamp(v, 0, 1) * (D - 1)) / PIC); G.k.push(...kind);
      const w = Object.entries(bind(p, a, t)).filter((x) => x[1] > 0.004).map(([k, x]) => [BONE[k] ?? BONE[k + side], x]).sort((x, y) => y[1] - x[1]).slice(0, 4), s = w.reduce((x, y) => x + y[1], 0); for (let k = 0; k < 4; k++) { G.si.push(w[k]?.[0] ?? 0); G.sw.push((w[k]?.[1] ?? 0) / s); }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (!!side !== !!flip) G.i.push(a, b, c, b, d, c); else G.i.push(a, c, b, b, c, d); }
    const U = thin(nu), V = thin(nv); for (let j = 1; j < V.length; j++) for (let i = 1; i < U.length; i++) { const [a, b, c, d] = [[U[i - 1], V[j - 1]], [U[i], V[j - 1]], [U[i - 1], V[j]], [U[i], V[j]]].map(([x, y]) => b0 + y * (nu + 1) + x); if (!!side !== !!flip) G.f.push(a, b, c, b, d, c); else G.f.push(a, c, b, b, c, d); }
  };
  /** A strip whose points and normals are known already, for hair: f(i, j) gives [place, normal, u, v] at the i-th point across and the j-th along, bones(j) who carries that row. Its front is where the normals point. */
  const strip = (reg, nu, nv, f, bones, kind) => {
    const b0 = G.p.length / 3, [X, Y, W, D] = REG[reg]; for (let j = 0; j <= nv; j++) { const w = Object.entries(bones(j)).filter((x) => x[1] > 0.004).map(([k, x]) => [BONE[k], x]).slice(0, 4), s = w.reduce((x, y) => x + y[1], 0); for (let i = 0; i <= nu; i++) { const [p, n, u, v] = f(i, j); G.p.push(...p); G.n.push(...n); G.uv.push((X + 0.5 + clamp(u, 0, 1) * (W - 1)) / PIC, (Y + 0.5 + clamp(v, 0, 1) * (D - 1)) / PIC); G.k.push(...kind); for (let k = 0; k < 4; k++) { G.si.push(w[k]?.[0] ?? 0); G.sw.push((w[k]?.[1] ?? 0) / s); } } }
    const at = (a, k) => [a[3 * k], a[3 * k + 1], a[3 * k + 2]], m = b0 + (nu + 1) * (nv >> 1), o = at(G.p, m), turned = dot(cross(sub(at(G.p, m + 1), o), sub(at(G.p, m + nu + 1), o)), add(at(G.n, m), at(G.n, m + 1))) < 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (turned) G.i.push(a, c, b, b, c, d); else G.i.push(a, b, c, b, d, c); }
    const V = thin(nv); for (let j = 1; j < V.length; j++) for (let i = 0; i < nu; i++) { const a = b0 + V[j - 1] * (nu + 1) + i, b = a + 1, c = b0 + V[j] * (nu + 1) + i, d = c + 1; if (turned) G.f.push(a, c, b, b, c, d); else G.f.push(a, b, c, b, d, c); }
  };
  const done = () => { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', G.p, 3); f('normal', G.n, 3); f('uv', G.uv, 2); f('kind', G.k, 3); f('skinWeight', G.sw, 4); f('skinIndex', G.si, 4);      // fractions, though they are whole numbers: with bytes Direct3D would need a second shader for them, made at the first drawing, while everything waits
    g.setIndex([...G.i, ...G.f]); g.userData.parts = [G.i.length, G.f.length]; g.userData.at = G.at; g.setDrawRange(0, G.i.length); return g; };
  return { sheet, strip, done };
}
/** The creases of one trouser leg. u 0.5 is the front, 0.75 the outside of the left one; pulled at the crotch, bagged at the knee, piled up on the boot. */
export function trouserFolds({ fold, some, patch, rough }, R, r) {
  const N = (a, b) => a + (b - a) * R(); rough(r, 24, 0.5, 0.0016);
  for (let i = 0; i < 5; i++) fold(r, 0.27 + N(-0.03, 0.05), 0.10 + i * 0.035, 0.50 + N(-0.04, 0.12), 0.16 + i * 0.07, 0.011, 0.0065, N(-0.02, 0.02));
  for (let i = 0; i < 6; i++) fold(r, N(-0.2, -0.1), 0.475 + i * 0.024, N(0.1, 0.2), 0.48 + i * 0.025 + N(-0.01, 0.01), 0.008, 0.0065, N(-0.03, 0.03));
  for (let i = 0; i < 5; i++) fold(r, N(0.30, 0.42), 0.50 + i * 0.028, N(0.58, 0.70), 0.49 + i * 0.03, 0.009, 0.004, N(-0.02, 0.02));
  some(r, 9, [0, 1], [0.16, 0.42], 1.35, 0.9, 0.17, 0.013, 0.0060); some(r, 9, [0, 1], [0.58, 0.80], 1.2, 1.3, 0.15, 0.012, 0.0065);
  for (let i = 0; i < 15; i++) { const u = R(), v = N(0.83, 0.955); fold(r, u, v, u + N(0.16, 0.34), v + N(-0.025, 0.025), 0.009, N(0.005, 0.0095), N(-0.02, 0.02)); }
  patch(r, 0.70, 0.27, 0.90, 0.43, 0.004); patch(r, 0.692, 0.255, 0.908, 0.31, 0.003); for (const u of [0.25, 0.75]) fold(r, u, 0.03, u, 0.97, 0.0022, 0.0016); patch(r, 0, 0.955, 1, 0.985, 0.001);
}
/** Its colour, seams and pocket. */
export function trouserPaint({ fill, blots, line }, l, c = '#8d7a50') {
  fill(l, c); line(l, 'rgba(50,38,20,.55)', 1.2, [0.5, 0], [0.5, 0.17]); line(l, 'rgba(50,38,20,.5)', 1.3, [0.60, 0.0], [0.70, 0.155]); line(l, 'rgba(50,38,20,.5)', 1.3, [0.86, 0.085], [0.95, 0.085]); line(l, 'rgba(50,38,20,.35)', 1, [0, 0.02], [0, 0.20]); line(l, 'rgba(50,38,20,.35)', 1, [1, 0.02], [1, 0.20]); blots(l, 60, '162,142,98', 14, 60, 0.3); blots(l, 40, '92,62,36', 8, 44, 0.32, 0.1, 0.7); blots(l, 16, '84,50,28', 14, 40, 0.5, 0.46, 0.60); for (const u of [0.25, 0.75]) line(l, 'rgba(50,38,20,.45)', 1.2, [u, 0.02], [u, 0.98]); line(l, 'rgba(50,38,20,.55)', 1.2, [0.70, 0.27], [0.70, 0.43], [0.90, 0.43], [0.90, 0.27]); line(l, 'rgba(50,38,20,.6)', 1.4, [0.692, 0.255], [0.692, 0.31], [0.908, 0.31], [0.908, 0.255], [0.692, 0.255]); line(l, 'rgba(50,38,20,.4)', 1, [0, 0.957], [1, 0.957]);
}
/** Whether it is cold where they are going: at 4,900 m in April they wear thick pullovers with long sleeves, fine ribs and patches of cotton on shoulders and elbows, as soldiers and expeditions had them (ASSUMED). */
export const COLD = ANDES;
/** Such a pullover, as heights and as colour. rib: how wide one rib is, m; v0, v1: how much of the piece is knitted. */
export function knit({ at, fold, some, rough }, REG, reg, { rib = 0.0080, high = 0.0012, v0 = 0, v1 = 1 } = {}) { const n = Math.max(6, Math.round(REG[reg][4] / rib)); rough(reg, 20, 0.7, 0.0016); at(reg, (u) => high * Math.sqrt(Math.abs(Math.sin(u * n * PI))), 0, v0, 1, v1); }
export function wool(g, { fill, blots, box }, REG, reg, c, { rib = 0.0080, light = '225,214,180', dark = '30,24,14' } = {}) { const n = Math.max(6, Math.round(REG[reg][4] / rib)); fill(reg, c); blots(reg, 34, light, 12, 60, 0.10); blots(reg, 40, dark, 8, 46, 0.20); box(reg, (w, h) => { g.fillStyle = `rgba(${dark},.24)`; for (let i = 0; i <= n; i++) g.fillRect(i * w / n - w / n * 0.17, 0, w / n * 0.34, h); }); }
/** Expedition trousers from the waist down to the boots. wide: how stout whoever wears them is. */
export function trousers(sheet, { JOINT }, wide = 1, nu = 24, nv = 32) {
  const seat = prof([[-1.046, 0.156, 0.107, 0.100], [-1.003, 0.166, 0.110, 0.114], [-0.952, 0.177, 0.110, 0.129], [-0.905, 0.183, 0.107, 0.132], [-0.868, 0.185, 0.103, 0.125], [-0.830, 0.1845, 0.100, 0.112], [-0.7, 0.18, 0.09, 0.10]]);
  const leg = prof([[-1.046, 0.080, 0.090, 0.100, 0], [-0.905, 0.0935, 0.099, 0.110, 0], [-0.830, 0.0925, 0.0985, 0.104, 0], [-0.716, 0.0845, 0.0930, 0.0930, 0], [-0.603, 0.0760, 0.0850, 0.0800, 0], [-0.530, 0.0715, 0.0800, 0.0740, 0], [-0.452, 0.0695, 0.0715, 0.0790, 0], [-0.348, 0.0685, 0.0680, 0.0815, 0], [-0.234, 0.0655, 0.0665, 0.0730, 0.001], [-0.140, 0.0670, 0.0730, 0.0690, 0.004], [-0.083, 0.0700, 0.0820, 0.0700, 0.006], [-0.050, 0.0690, 0.0840, 0.0690, 0.007]]);
  both((side) => sheet('leg' + side, nu, nv, (a, t) => {
    const y = lerp(1.046, 0.050, t), [r, f, b, z] = leg(-y), [W, F, B] = seat(-Math.max(0.75, y)).map((v) => v * wide), o = ring(a), k = y > 0.53 ? (0.965 - y) / 0.435 : 1 + (0.53 - y) / 0.422, c = k < 1 ? mix(JOINT.thigh, JOINT.knee, Math.max(0, k)) : mix(JOINT.knee, JOINT.foot, Math.min(1.15, k - 1)), m = smooth(0.945, 0.800, y);
    const X = o[0] > 0 ? W * pw(o[0], 2.2) : 0, Z = (o[1] > 0 ? F : B) * (o[0] > 0 ? pw(o[1], 2.2) : o[1]) * (1 - (o[1] < 0 ? 0.09 * hump(X / 0.03) * smooth(1.0, 0.93, y) : 0)) - 0.004;
    return [lerp(X, c[0] + r * wide * o[0], m), y + 0.024 * (o[1] + 0.1) * smooth(0.82, 1, t), lerp(Z, c[2] + z + (o[1] > 0 ? f : b) * wide * o[1], m)];
  }, (p, a, t) => { const y = lerp(1.046, 0.050, t), x = Math.abs(p[0]), u = smooth(0.545, 0.635, y), s = smooth(0.515, 0.425, y), low = smooth(0.865, 0.785, y), h = lerp(0.85 * smooth(1.0, 0.82, y) * lerp(0.3, 1, smooth(0, 0.085, x)), 1, low), own = lerp(0.5 + 0.5 * smooth(0, 0.07, x), 1, low), f = 0.4 * smooth(0.13, 0.05, y); return { hips: u * (1 - h), ['thigh' + side]: u * h * own, ['thigh' + (1 - side)]: u * h * (1 - own), knee: 1 - u - s, shin: s * (1 - f), foot: s * f }; }, CLOTH, { side, seam: 1 }));
}
/** Work gloves, wrist to finger tips. cuff: how far they reach up the arm. wide: how wide that cuff is. n: how many corners round and along, against the full number. */
export function gloves(sheet, { JOINT, HAND }, cuff = 0.052, wide = 1, n = (x) => x) {
  both((side) => {
    const { d, b, p } = HAND, W = JOINT.hand, at = (x, y, z) => add(add(add(W, d, x), b, y), p, z), F = unit(sub(JOINT.hand, JOINT.fore));
    // cuff, palm, four fingers and a thumb
    sheet('glove', n(14), n(3), (a, t) => { const o = ring(a), r = lerp(0.0400 * wide, 0.0335, smooth(0, 0.8, t)); return add(add(add(W, F, lerp(-cuff, 0.012, t)), b, r * o[1]), p, -r * 0.86 * o[0]); }, (q, a, t) => ({ fore: 1 - 0.8 * t, hand: 0.8 * t }), HIDE, { side, at: (a, t) => [a, 0.3 * t] });
    const palm = prof([[0, -0.012, 0.029, 0.0195], [0.18, 0.012, 0.0325, 0.0200], [0.45, 0.044, 0.0415, 0.0205], [0.75, 0.080, 0.0445, 0.0180], [0.92, 0.098, 0.0430, 0.0140], [1, 0.106, 0.030, 0.006]]); sheet('glove', n(14), n(7), (a, t) => { const o = ring(a), [x, w, h] = palm(t); return at(x, w * pw(o[1], 2.6), -h * pw(o[0], 2.6) + 0.004 * smooth(0.3, 0, t)); }, (q, a, t) => ({ hand: 1 - 0.55 * smooth(0.80, 1, t), grip: 0.55 * smooth(0.80, 1, t) }), HIDE, { side, at: (a, t) => [a, 0.34 + 0.4 * t] });
    for (let i = 0; i < 4; i++) { const y = 0.0325 - i * 0.0215, L = [0.080, 0.088, 0.083, 0.069][i], r0 = [0.0122, 0.0124, 0.0120, 0.0112][i]; sheet('glove', n(7), n(7), (a, t) => { const s = lerp(-0.016, L, t), e = clamp((L - s) / 0.012, 0, 1), r = r0 * (1 - 0.14 * t + 0.05 * hump((s - 0.040) / 0.008)) * Math.sqrt(1 - (1 - e) ** 2), o = ring(a); return at(0.0905 + s - 0.004 * Math.abs(i - 1.2), y + r * 0.94 * o[1], 0.0015 - r * o[0]); }, (q, a, t) => { const s = lerp(-0.016, L, t), g = smooth(-0.013, 0.008, s), k = smooth(0.030, 0.049, s); return { hand: 1 - g, grip: g * (1 - k), tips: g * k }; }, HIDE, { side, fold: 0.4, at: (a, t) => [(a + i) / 4, 0.55 + 0.45 * t] }); }
    const A = JOINT.thumb, D = unit(sub(JOINT.thumb2, JOINT.thumb)), X = unit(cross(D, p)), Z = cross(D, X); sheet('glove', n(8), n(7), (a, t) => { const s = lerp(-0.026, 0.078, t), e = clamp((0.078 - s) / 0.013, 0, 1), r = lerp(0.0185, 0.0128, smooth(0, 0.55, t)) * Math.sqrt(1 - (1 - e) ** 2), o = ring(a); return add(add(add(A, D, s), X, r * o[0]), Z, r * o[1]); }, (q, a, t) => { const s = lerp(-0.026, 0.078, t), g = smooth(-0.012, 0.012, s), k = smooth(0.034, 0.054, s); return { hand: 1 - g, thumb: g * (1 - k), thumb2: g * k }; }, HIDE, { side, fold: 0.4, at: (a, t) => [0.3 + 0.3 * a, 0.5 + 0.5 * t] });
  });
}
/** Laced boots with their soles. shaft: from its rim down to the ankle, t | height, back, front, half width. n: how many corners round and along, against the full number. */
export function boots(sheet, { JOINT }, shaft = [[0, 0.285, -0.078, 0.042, 0.050], [0.18, 0.200, -0.073, 0.041, 0.047], [0.32, 0.150, -0.075, 0.053, 0.046], [0.43, 0.120, -0.079, 0.070, 0.0445]], n = (x) => x) {
  const boot = prof([...shaft, [0.54, 0.096, -0.082, 0.101, 0.0445], [0.64, 0.079, -0.084, 0.131, 0.0460], [0.74, 0.065, -0.0855, 0.160, 0.0480], [0.84, 0.052, -0.0865, 0.182, 0.0495], [0.93, 0.040, -0.087, 0.194, 0.0500], [1, 0.029, -0.0875, 0.199, 0.0500]]);
  const last = (a, zb, zf, w, n) => { const [s, c] = ring(a), z = lerp(zb, zf, (pw(c, n) + 1) / 2), k = lerp(0.76, 1, smooth(-0.03, 0.085, z)); return [JOINT.foot[0] + w * k * pw(s, n) - 0.007 * smooth(0.05, 0.2, z) + 0.004, z]; };
  const sole = prof([[0, 0.031, 0.0015], [0.25, 0.026, 0.0050], [0.5, 0.010, 0.0040], [0.75, 0.0005, 0.0010], [1, 0, -0.045]]), treads = (p) => { const f = smooth(0.155, 0.095, p[1]), k = f * smooth(0.080, 0.128, p[2]); return { shin: 1 - f, foot: f - k, toe: k }; };
  both((side) => { sheet('boot', n(22), n(13), (a, t) => { const [y, zb, zf, w] = boot(t), q = last(a, zb, zf, w, lerp(2, 2.35, t)); return [q[0], y + 0.004 * smooth(0.15, 0.20, q[1]) * smooth(0.7, 1, t), q[1]]; }, treads, HIDE, { side, at: (a, t) => [a, t * 0.94] });
    sheet('sole', n(22), n(4), (a, t) => { const [y, g] = sole(t), q = last(a, -0.088 - g, 0.200 + g, 0.051 + g * 0.95, 2.35); return [q[0], y + 0.004 * smooth(0.15, 0.20, q[1]), q[1]]; }, (p) => { const k = smooth(0.080, 0.128, p[2]); return { foot: 1 - k, toe: k }; }, [0.97, 0, 1], { side, fold: 0 }); });
}
/** From a (0 to 1, round the head) to the angle, finer in front, and back. */
export const round = (a) => { const s = 2 * a - 1; return PI * (0.46 * s + 0.54 * s * s * s); }, unround = (o) => { let s = o / PI; for (let i = 0; i < 6; i++) s -= (0.46 * s + 0.54 * s ** 3 - o / PI) / (0.46 + 1.62 * s * s); return 0.5 + s / 2; };
/** Cords along a line of points: r(t) gives their two half widths. */
export const cords = (sheet) => (reg, nu, nv, c, r, up, bind, kind, o = {}) => sheet(reg, nu, nv, (a, t) => { const e = 1e-3, D = unit(sub(c(Math.min(1, t + e)), c(Math.max(0, t - e)))), X = unit(off(up, D)), Z = cross(D, X), [x, z] = r(t), q = ring(a); return add(add(c(t), X, x * q[0]), Z, z * q[1]); }, bind, kind, o);
/** Something w x h that is pinned to a curved front, its middle at (X0, Y0): it follows the curve and keeps its size. ahead(x, y): how far that front stands out. */
export function pinned(ahead, X0, Y0, w, h, up) {
  const e = 1e-3, march = (f, d, l) => { let s = 0; for (let i = 0; i < 16; i++) s += l / 16 * d / Math.hypot(1, (f(s + e) - f(s - e)) / (2 * e)); return s; }, line = (n, f, l) => prof(Array.from({ length: n + 1 }, (_, i) => { const q = 2 * i / n - 1; return [i / n, march(f, Math.sign(q), Math.abs(q) * l / 2)]; })), x = line(6, (d) => ahead(X0 + d, Y0), w), y = line(4, (d) => ahead(X0, Y0 - d), h); return (a, t) => { const px = X0 + x(a)[0], py = Y0 - y(t)[0]; return [px, py, ahead(px, py) + up]; };
}
/** Hair. One curl is a few thin ribbons that wind together round a line. axis(s): a point of that line and its angle round the head, s from 0 to 1. r: how wide it winds, w: half as wide as a ribbon, turns: how often, many: ribbons, wide: how far apart they lie, tone: 0 deep .. 1 bright, n: pieces along it, bud and tip: how narrow it begins, how long it runs out */
export function locks(strip, N, kind, bind, reg = 'lock') {
  return (axis, { r, w, turns, many = 4, wide = 1.7, tone = 0.5, ph = N(0, TAU), hand, n = Math.max(9, Math.round(turns * 9)), bones = bind, root = 0.3, tip = 0.55, bud = 0.6, open = 0.45, fade = 0.10, loose = 0.10, late = 1.45 }) => {
    hand ??= (N(0, 1) < 0.85 ? 1 : -1) * (Math.sin(axis(0)[1]) > 0 ? 1 : -1); const at = (j) => { const s = j / n; return s <= 0 ? s : s >= 1 ? s : s ** (1 / (0.5 + 0.5 * late)); }, ax = Array.from({ length: n + 3 }, (_, j) => axis(at(j - 1))), F = ax.map(([c, q], j) => { const D = unit(sub(ax[Math.min(n + 2, j + 1)][0], ax[Math.max(0, j - 1)][0])), O = [Math.sin(q), 0, Math.cos(q)], M = unit(off(O, D)); return [c, M, cross(D, M), O, bones(c)]; });
    for (let i = 0; i < many; i++) {
      const k0 = many > 1 ? i / (many - 1) - 0.5 : 0, p = ph + k0 * wide + N(-0.12, 0.12), q = r * N(0.86, 1.14), l = N(0.88, 1), v = w * N(0.75, 1.2), c0 = tone + N(-0.055, 0.055), twist = turns * N(0.95, 1.05), P = F.map(([c, M, B], j) => { const s = at(j - 1), f = p + k0 * loose * s * TAU + hand * TAU * twist * Math.sign(s) * Math.abs(s) ** late, E = add(mul(M, Math.cos(f)), B, Math.sin(f)); return [add(c, E, q * lerp(root, 1, smooth(0, open, s))), E, Math.cos(f)]; }), m = Math.max(3, Math.round(n * l));
      const cell = Array.from({ length: m + 1 }, (_, j) => { const s = at(j), [c, E, k] = P[j + 1], [, , , O, W0] = F[j + 1], T = unit(sub(P[j + 2][0], P[j][0])), W = unit(cross(T, E)), e = cross(W, T), g = v * lerp(bud, 1, smooth(0, 0.25, s)) * (1 - 0.97 * Math.max(0, (j / m - 1 + tip) / tip) ** 1.7); return { c, W, g, N: unit(add(e, O, 1.6 * dot(e, O))), u: clamp(c0 + fade * k + 0.14 * (s - 0.4), 0.10, 0.90), v: s, B: W0 }; });
      strip(reg, 1, m, (a, j) => { const { c, W, g, N, u, v } = cell[j], s = a ? 1 : -1; return [add(c, W, g * s), unit(add(N, W, 0.42 * s)), u + 0.075 * s, v]; }, (j) => cell[j].B, kind);
    }
  };
}
