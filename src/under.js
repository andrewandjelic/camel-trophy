/* What hangs below the floor of a Defender 110: chassis, axles, links, springs, drive line, exhaust, tank. The numbers and how sure each one is: docs/UNDERSIDE.md.
 * Coordinates here: X to the truck's left, Y up from the ground, Z forward of the centre of gravity, metres, with the truck at rest. Parts of an axle count from its middle.
 * Three pieces: frame() is always drawn. small() (bolts, brackets, castings) and the links are only drawn when somebody is near enough to see them.
 * The links join the body to the axles, so they are aimed anew for every picture. They are the bones of a single mesh: one draw call for all of them. */
import * as THREE from 'three'; import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, round } from './kit.js'; import { SPEC, KINDS } from './vehicle.js';
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), M = 'under', { zF, zR, R: AXLE } = SPEC, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- shapes ----------
const soup = (P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g; };
const mean = (L) => L.reduce((s, p) => [s[0] + p[0] / L.length, s[1] + p[1] / L.length, s[2] + p[2] / L.length], [0, 0, 0]);
/** Three corners, turned so that they face away from c. */
const face = (P, a, b, d, c) => { const n = V(...b).sub(V(...a)).cross(V(...d).sub(V(...a))); P.push(...a, ...(n.dot(V(...a).sub(V(...c))) < 0 ? [...d, ...b] : [...b, ...d])); };
/** A plate or bar with sharp edges through outlines with the same number of corners, closed at both ends. */
function loft(k, S, m = M) {
  const P = [], n = S[0].length; for (let i = 1; i < S.length; i++) { const A = S[i - 1], B = S[i], c = mean([...A, ...B]); for (let j = 0; j < n; j++) { const q = (j + 1) % n; face(P, A[j], A[q], B[q], c); face(P, A[j], B[q], B[j], c); } }
  for (const [E, N] of [[S[0], S[1]], [S.at(-1), S.at(-2)]]) { const c = mean(N); for (let j = 2; j < n; j++) face(P, E[0], E[j - 1], E[j], c); } return k.push(m, soup(P));
}
/** The corners of a rectangle standing across x, y or z. */
const inX = (x, y0, y1, z0, z1) => [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], inY = (y, x0, x1, z0, z1) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], inZ = (z, x0, x1, y0, y1) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
/** A casting: rounded sections [z, x, y, width, height, corner], smooth along its length, with flat ends. */
function cast(k, S, m = M, n = 3) {
  const L = S.map(([z, x, y, w, h, r]) => round([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r, n).map(([u, v]) => [x + u, y + v, z])); k.skin(m, L.map((l) => [...l, l[0]]), mean(L.flat()));
  const P = []; for (const [E, N] of [[L[0], L[1]], [L.at(-1), L.at(-2)]]) { const c = mean(N), o = mean(E); E.forEach((p, i) => face(P, o, p, E[(i + 1) % E.length], c)); } return k.push(m, soup(P));
}
/** Something turned on a lathe: [radius, along] from the middle outwards, along the axis given. */
const turned = (k, P, x, y, z, axis, n = 18, m = M) => k.add(m, new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), n), x, y, z, axis === 'z' ? PI / 2 : axis === '-z' ? -PI / 2 : 0, 0, axis === 'x' ? -PI / 2 : axis === '-x' ? PI / 2 : 0);
const bolt = (k, x, y, z, axis, r = 0.010, l = 0.012) => k.cyl('steel', r, l, x, y, z, axis, 6), hole = (a, h, r, n = 8) => Array.from({ length: n }, (_, i) => [a + r * Math.cos(i / n * 2 * PI), h + r * Math.sin(i / n * 2 * PI)]);

// ---------- the chassis, as traced from the workshop drawing: a back from the front axle, h up from its hub ----------
const at = (y, h, a) => [y, 0.435 + h, zF - a];
const TOP = [[-.566, .236], [-.493, .237], [-.364, .256], [-.213, .272], [-.093, .284], [.121, .285], [.154, .281], [.238, .253], [.355, .225], [.489, .188], [.663, .152], [.84, .143], [2.061, .142], [2.161, .146], [2.242, .157], [2.362, .196], [2.473, .23], [2.583, .267], [2.697, .292], [2.891, .292], [2.964, .275], [3.031, .258], [3.198, .187], [3.299, .143], [3.379, .131], [3.473, .144], [3.533, .166], [3.632, .256]];
const LOW = [[-.566, .152], [-.381, .152], [-.257, .164], [-.123, .175], [.071, .181], [.124, .168], [.205, .128], [.305, .073], [.355, .047], [.422, .021], [.489, 0], [.556, -.017], [.69, -.033], [.924, -.046], [1.242, -.06], [1.593, -.059], [1.961, -.041], [2.161, -.033], [2.228, -.026], [2.295, -.006], [2.362, .016], [2.429, .044], [2.563, .107], [2.63, .132], [2.697, .145], [2.871, .146], [2.964, .129], [3.031, .105], [3.118, .062], [3.205, .03], [3.299, .009], [3.366, .006], [3.459, .019], [3.54, .046], [3.632, .092]];
const IN = 0.318, OUT = 0.396;                                              // the rails' faces

/** Everything here is drawn on the 110. For a shorter truck its corners are moved: see bend(z) in vehicle.js. */
const bent = (k, S) => { if (S.kind !== '110') for (const g of Object.values(k.g).flat()) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, S.bend(p.getZ(i))); if (g.attributes.normal) g.computeVertexNormals(); } return k; };
export function frame(k, S = KINDS[110]) {
  const short = S.kind === '90', wild = S.kind === 'wildcat';                // the 90: no room for the tank behind the axle, nor for the first silencer. The Wildcat: its tank is inside, its exhaust ends in front of the rear wheel (ASSUMED)
  k.mirror((k) => {
    k.sheet(M, [...TOP, ...[...LOW].reverse()], [[1.034, .126, .010], [1.136, .123, .010], [1.605, .058, .010], [1.605, -.009, .010], [3.048, .224, .010], [3.115, .197, .010]].map(([a, h, r]) => hole(a, h, r, 6)), (a, h, d) => at(OUT - d, h, a), { d: OUT - IN, e: 0.003, back: M });
    loft(k, [inX(OUT, 0.516, 0.622, 0.704, 0.882), inX(0.55, 0.545, 0.622, 0.722, 0.834), inX(0.77, 0.570, 0.622, 0.724, 0.802)]);                       // to the foot of the bulkhead
    loft(k, [inX(OUT, 0.398, 0.577, -0.417, -0.316), inX(0.754, 0.527, 0.559, -0.417, -0.316)]);                                                        // to the pillar between the doors
    loft(k, [inX(OUT, 0.391, 0.578, 0.52, 0.53), inX(0.491, 0.391, 0.50, 0.52, 0.53)]); loft(k, [inZ(0.52, 0.483, 0.491, 0.391, 0.50), inZ(0.37, OUT, OUT + 0.008, 0.45, 0.575)]);        // radius arm bracket
    loft(k, [inX(OUT, 0.36, 0.576, -0.664, -0.652), inX(0.522, 0.345, 0.44, -0.664, -0.652)]); loft(k, [inZ(-0.652, 0.514, 0.522, 0.345, 0.44), inZ(-0.51, OUT, OUT + 0.008, 0.50, 0.576)]);  // the lower link's
    // spring seats: a plate with a hole for the shock absorber, on two gussets
    k.sheet(M, [[-.113, OUT], [.146, OUT], [.146, .418], [.116, .482], [.090, .540], [.026, .558], [-.001, .560], [-.051, .546], [-.085, .531], [-.095, .483], [-.096, .427]], [hole(.007, .485, .056, 14)], (a, y, d) => [y, 0.774 - d, zF - a], { d: 0.022, e: 0.002, back: M });
    for (const z of [1.436, 1.236]) loft(k, [inX(OUT, 0.63, 0.756, z - 0.004, z + 0.004), inX(0.535, 0.735, 0.756, z - 0.004, z + 0.004)]);
    k.sheet(M, [[2.626, OUT], [2.931, OUT], [2.884, .585], [2.835, .60], [2.72, .60], [2.67, .585]], [hole(2.776, .4975, .064, 14)], (a, y, d) => [y, 0.725 - d, zF - a], { d: 0.022, e: 0.002, back: M });
    for (const z of [-1.274, -1.565]) loft(k, [inX(OUT, 0.585, 0.706, z - 0.004, z + 0.004), inX(0.58, 0.685, 0.706, z - 0.004, z + 0.004)]);
    turned(k, [[0.099, 0], [0.090, 0.006], [0.085, 0.022], [0.0765, 0.21], [0.0755, 0.226], [0.066, 0.235], [0.02, 0.236], [0, 0.25]], 0.485, 0.774, 1.353, 'y');                                             // the turret over the front spring
    loft(k, [inX(OUT, 0.66, 0.745, -1.19, -1.13), inX(0.462, 0.70, 0.745, -1.185, -1.135)]);                                                                                    // where the rear shock absorber hangs
  });
  // cross members, no two alike
  k.box(M, 0.64, 0.060, 0.117, 0, 0.650, 1.773, 0.004); for (const x of [0.24, -0.24]) turned(k, [[0.045, 0], [0.030, 0.045], [0.030, 0.052], [0, 0.052]], x, 0.680, 1.79, 'y', 12);
  k.box(M, 0.60, 0.075, 0.095, 0, 0.402, 0.6075, 0.010); k.box(M, 0.32, 0.012, 0.115, 0, 0.445, 0.6075, 0.003); k.mirror((k) => { k.box(M, 0.012, 0.224, 0.184, 0.312, 0.470, 0.608, 0.003); k.box(M, 0.055, 0.043, 0.167, 0.291, 0.3725, 0.6035, 0.003); });      // bolted in, so that the gearbox comes out
  const arch = [[-IN, 0.620], [-0.08, 0.620], [0.06, 0.580], [IN, 0.580]]; for (let i = 1; i < 4; i++) { const [a, b] = [arch[i - 1], arch[i]]; loft(k, [inX(a[0], a[1] - 0.05, a[1], -0.240, -0.173), inX(b[0], b[1] - 0.05, b[1], -0.240, -0.173)]); loft(k, [inX(a[0], a[1] - 0.05, a[1] - 0.044, -0.288, -0.240), inX(b[0], b[1] - 0.05, b[1] - 0.044, -0.288, -0.240)]); }      // arched over the propeller shaft
  for (const [a, b] of [[-0.245, -0.155], [0.125, 0.215]]) loft(k, [inY(0.57, a, b, -0.255, -0.205), inY(0.695, a + 0.012, b - 0.012, -0.250, -0.212)]);
  loft(k, [[-1, 1], [-0.72, 1], [0.72, 1], [1, 1]].map(([s]) => { const x = s * OUT, low = Math.abs(s) === 1 ? 0.60 : 0.585; return [[x, low, -0.861], [x, 0.709, -0.861], [x, 0.725, -1.017], [x, 0.63, -1.017]]; })); loft(k, [inX(-OUT, 0.717, 0.725, -1.054, -1.017), inX(OUT, 0.717, 0.725, -1.054, -1.017)]);      // carries the A-frame
  k.box(M, 0.64, 0.14, 0.117, 0, 0.660, -1.5645, 0.006);
  // tank: between the rails, a seam all round, one corner cut off
  if (wild) { } else if (short) { k.box(M, 0.30, 0.24, 0.62, -0.535, 0.66, 0.02, 0.05); k.box(M, 0.32, 0.012, 0.64, -0.535, 0.665, 0.02, 0.004); } else { const P = [[-0.29, -1.64], [0.19, -1.64], [0.29, -1.75], [0.29, -2.24], [-0.29, -2.24]], ring = (y, e, r = 0.045) => round(P.map(([x, z]) => [x * (1 + e / 0.29), -1.94 + (z + 1.94) * (1 + e / 0.30)]), r, 4).map(([x, z]) => [x, y, z]), rows = [ring(0.515, -0.03), ring(0.522, -0.008), ring(0.54, 0), ring(0.655, 0)]; k.skin(M, rows.map((r) => [...r, r[0]]), [0, 0.7, -1.94]); loft(k, [ring(0.5145, -0.03), ring(0.516, -0.03)]); loft(k, [ring(0.655, 0.015), ring(0.661, 0.015)]); const top = [ring(0.661, 0), ring(0.752, -0.004)]; loft(k, top); }
  if (!short && !wild) k.tube(M, [[-0.24, 0.685, -2.07], [-0.55, 0.700, -2.07], [-0.735, 0.90, -2.055], [-0.775, 0.935, -2.053]], 0.036, 10, 0.09);                                       // its filler, to the right
  // engine, clutch, gearbox, transfer box
  k.box(M, 0.32, 0.44, 0.60, 0.055, 0.86, 1.13, 0.05); cast(k, [[1.27, 0.055, 0.607, 0.215, 0.075, 0.03], [1.20, 0.055, 0.590, 0.215, 0.11, 0.035], [1.17, 0.055, 0.545, 0.21, 0.19, 0.045], [0.96, 0.055, 0.545, 0.21, 0.19, 0.045], [0.93, 0.055, 0.600, 0.215, 0.09, 0.03], [0.82, 0.055, 0.607, 0.215, 0.075, 0.03]]); k.box(M, 0.264, 0.012, 0.50, 0.055, 0.640, 1.05, 0.004);
  cast(k, [[0.84, 0.045, 0.705, 0.37, 0.27, 0.12], [0.775, 0.045, 0.705, 0.37, 0.27, 0.12], [0.69, 0.050, 0.690, 0.24, 0.20, 0.07]]); cast(k, [[0.70, 0.055, 0.665, 0.175, 0.200, 0.05], [0.56, 0.055, 0.665, 0.165, 0.200, 0.045], [0.54, 0.055, 0.665, 0.160, 0.195, 0.045], [0.29, 0.055, 0.660, 0.150, 0.180, 0.045], [0.19, 0.035, 0.650, 0.120, 0.150, 0.04]]);
  cast(k, [[0.215, -0.04, 0.585, 0.36, 0.29, 0.06], [0.20, -0.04, 0.585, 0.405, 0.325, 0.07], [0.04, -0.04, 0.585, 0.405, 0.325, 0.07], [0.02, -0.04, 0.585, 0.37, 0.29, 0.06]]); cast(k, [[0.38, -0.13, 0.54, 0.105, 0.105, 0.045], [0.30, -0.13, 0.54, 0.15, 0.15, 0.06], [0.20, -0.13, 0.54, 0.19, 0.19, 0.07]]);      // the front output's own housing, with the diff lock in it
  turned(k, [[0, 0], [0.122, 0], [0.127, 0.006], [0.127, 0.060], [0.121, 0.066], [0.119, 0.078], [0.055, 0.080], [0.050, 0.095], [0, 0.095]], -0.129, 0.54, 0.01, '-z', 24);                         // the handbrake works on the rear shaft
  // exhaust, on the left: under the transfer box side, over the rear axle, out behind the wheel
  const can = (x, y, w, h, z0, z1) => { cast(k, [[z0, x, y, w * 0.72, h * 0.72, h * 0.34], [z0 - 0.018, x, y, w, h, h * 0.48], [z1 + 0.018, x, y, w, h, h * 0.48], [z1, x, y, w * 0.72, h * 0.72, h * 0.34]], M, 5); };
  if (wild) { for (const s of [1, -1]) k.tube(M, [[s * 0.20, 0.82, 1.10], [s * 0.235, 0.60, 1.02], [s * 0.24, 0.50, 0.86], [s * 0.20, 0.49, 0.40], [s * 0.06 + 0.10, 0.475, 0.26]], 0.027, 10, 0.07); k.tube(M, [[0.10, 0.475, 0.30], [0.14, 0.470, 0.16], [0.50, 0.475, 0.08], [0.62, 0.485, -0.02], [0.62, 0.485, -0.10]], 0.034, 12, 0.08); can(0.62, 0.485, 0.16, 0.14, -0.08, -0.46); k.tube(M, [[0.62, 0.485, -0.44], [0.62, 0.487, -0.53], [0.72, 0.495, -0.575], [0.83, 0.500, -0.580]], 0.034, 12, 0.07); k.cyl('steel', 0.040, 0.05, 0.828, 0.500, -0.580, 'x', 16); k.cyl('dark', 0.035, 0.052, 0.829, 0.500, -0.580, 'x', 16); return bent(k, S); }
  k.tube(M, [[0.215, 0.80, 1.05], [0.235, 0.62, 1.02], [0.24, 0.50, 0.90], [0.24, 0.49, 0.26], [0.19, 0.485, 0.06], [0.19, 0.480, -0.34]], 0.025, 10, 0.07); k.tube(M, [[0.125, 0.470, -0.69], [0.125, 0.465, -0.84]], 0.025, 10); k.tube(M, [[0.135, 0.465, -1.09], [0.137, 0.475, -1.17], [0.137, 0.556, -1.33], [0.19, 0.557, -1.48], [0.26, 0.556, -1.54], [0.40, 0.553, -1.61], [0.485, 0.53, -1.74], [0.50, 0.515, -1.83]], 0.0235, 10, 0.06);
  k.tube(M, [[0.50, 0.515, -2.07], [0.515, 0.520, -2.14], [0.64, 0.540, -2.22], [0.675, 0.545, -2.28], [0.675, 0.545, -2.375]], 0.0235, 10, 0.05); for (const [r, m, z] of [[0.0285, 'steel', -2.375], [0.026, 'dark', -2.374]]) k.skin(m, [-2.30, z].map((q) => Array.from({ length: 15 }, (_, i) => [0.675 + r * Math.cos(i / 14 * 2 * PI), 0.545 + r * Math.sin(i / 14 * 2 * PI), q])), [0.675, 0.545, -2.34], m === 'dark'); k.cyl('dark', 0.025, 0.004, 0.675, 0.545, -2.34, 'z', 12);
  if (!short) can(0.104, 0.472, 0.300, 0.120, -0.33, -0.70); can(0.130, 0.467, 0.190, 0.110, -0.83, -1.10); can(0.500, 0.515, 0.110, 0.110, -1.81, -2.08);
  return bent(k, S);
}

/** Small things nobody sees from thirty metres away. */
export function small(S = KINDS[110]) {
  const k = new Kit(), T = (P, r, b = 0.03, s = 5) => k.tube(M, P, r, s, b);
  k.mirror((k) => {
    // braces and bolts
    k.tube(M, [[0.478, 0.545, 0.525], [0.60, 0.592, 0.72]], 0.011, 6); k.tube(M, [[0.41, 0.54, 0.545], [0.545, 0.56, 0.715]], 0.011, 6);
    for (const z of [0.675, 0.547]) for (const y of [0.560, 0.381]) { bolt(k, 0.401, y, z, 'x', 0.012); bolt(k, 0.303, y, z, 'x', 0.012); } bolt(k, 0.438, 0.428, 0.505, 'z', 0.017, 0.02);
    k.cyl(M, 0.0415, 0.010, 0.44, 0.428, -0.667, 'z', 14); for (let i = 0; i < 3; i++) bolt(k, 0.44 + 0.031 * Math.cos(i * 2.094 + 0.5), 0.428 + 0.031 * Math.sin(i * 2.094 + 0.5), -0.647, 'z', 0.007);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; bolt(k, 0.485 + 0.088 * Math.cos(a), 0.782, 1.353 + 0.088 * Math.sin(a), 'y', 0.008, 0.014); } bolt(k, 0.485, 1.03, 1.353, 'y', 0.011, 0.022);
    k.cyl(M, 0.022, 0.055, 0.476, 0.735, -1.16, 'x', 12); bolt(k, 0.508, 0.735, -1.16, 'x', 0.012);
    for (const [z, y] of [[1.351, 0.600], [-1.43, 0.578]]) { k.box(M, 0.07, 0.013, 0.12, 0.357, y - 0.004, z, 0.002); turned(k, [[0.033, 0], [0.031, 0.016], [0.022, 0.024], [0.024, 0.034], [0.013, 0.050], [0, 0.052]].map(([r, h]) => [r, -h]).reverse(), 0.357, y - 0.010, z, 'y', 12, 'black'); }                               // rubbers the axles come up against
    for (const [z0, z1] of [[-0.790, -0.703], [-0.945, -0.834]]) k.box(M, 0.036, 0.006, z1 - z0, 0.413, 0.575, (z0 + z1) / 2, 0); loft(k, [inZ(1.70, 0.392, 0.408, 0.705, 0.764), inZ(1.74, 0.392, 0.408, 0.705, 0.764)]);
    loft(k, [inY(0.705, 0.30, IN, 1.14, 1.24), inY(0.61, 0.245, 0.262, 1.15, 1.23)]); k.cyl('black', 0.032, 0.05, 0.236, 0.665, 1.19, 'x', 12);                                                                       // engine mounts on their rubbers
    for (const x of [0.17, 0.22, 0.28, 0.33]) k.box(M, 0.006, 0.105, 0.020, x, 0.648, -0.851, 0); for (const y of [0.620, 0.680]) bolt(k, 0.038, y, -0.857, 'z'); k.box(M, 0.012, 0.085, 0.10, 0.262, 0.572, -0.885, 0.002); k.box(M, 0.012, 0.085, 0.10, 0.313, 0.572, -0.885, 0.002);                              // ribs, and the forks of the A-frame's bushes
    for (const [y, z] of [[0.530, -1.70], [0.530, -2.18]]) bolt(k, 0.305, 0.665, z, 'y', 0.009);
  });
  // gearbox, transfer box, sump: ribs, flanges, bolts
  for (const z of [0.52, 0.45, 0.38]) k.box(M, 0.176, 0.010, 0.008, 0.055, 0.567, z, 0); k.box(M, 0.19, 0.215, 0.012, 0.055, 0.665, 0.545, 0.004); k.box(M, 0.40, 0.010, 0.014, 0.045, 0.567, 0.775, 0.003);
  k.box(M, 0.24, 0.014, 0.135, 0.02, 0.418, 0.11, 0.004); for (const x of [-0.085, 0.02, 0.125]) for (const z of [0.055, 0.165]) bolt(k, x, 0.409, z, 'y', 0.007, 0.008); turned(k, [[0, 0.02], [0.018, 0.02], [0.020, 0]], 0.02, 0.411, 0.11, 'y', 8, 'steel'); for (let i = 0; i < 8; i++) { const a = i * PI / 4; bolt(k, -0.13 + 0.083 * Math.cos(a), 0.54 + 0.083 * Math.sin(a), 0.304, 'z', 0.006); } for (const x of [0.11, 0, -0.11]) loft(k, [inX(x - 0.004 - 0.04, 0.43, 0.74, 0.222, 0.012), inX(x + 0.004 - 0.04, 0.43, 0.74, 0.222, 0.012)]);
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) bolt(k, 0.055 + s * 0.122, 0.632, 0.83 + i * 0.088, 'y', 0.006, 0.008); bolt(k, 0.055, 0.449, 1.02, 'y', 0.014, 0.014); k.cyl(M, 0.042, 0.10, -0.135, 0.70, 0.98, 'y', 14);                                  // drain plug, oil filter
  k.box(M, 0.10, 0.045, 0.05, 0.135, 0.468, 0.6075, 0.006); k.box(M, 0.10, 0.045, 0.05, -0.115, 0.468, 0.6075, 0.006);
  // steering box on the left rail, its cover, the shaft up to the bulkhead; the arm that holds the Panhard rod, tied to it
  cast(k, [[1.625, 0.352, 0.655, 0.09, 0.10, 0.03], [1.60, 0.352, 0.655, 0.115, 0.135, 0.035], [1.47, 0.352, 0.655, 0.115, 0.135, 0.035], [1.44, 0.352, 0.655, 0.08, 0.09, 0.03]].map(([z, x, y, ...r]) => [z, x - 0.095, y, ...r])); k.cyl(M, 0.052, 0.02, 0.262, 0.732, 1.535, 'y', 14); for (let i = 0; i < 4; i++) bolt(k, 0.262 + 0.038 * Math.cos(i * PI / 2 + 0.8), 0.745, 1.535 + 0.038 * Math.sin(i * PI / 2 + 0.8), 'y', 0.007); for (const [z, y] of [[1.586, 0.690], [1.477, 0.690], [1.586, 0.623], [1.477, 0.623]]) bolt(k, 0.401, y, z, 'x', 0.012);
  k.cyl(M, 0.030, 0.13, 0.300, 0.535, 1.50, 'y', 14); k.tube('steel', [[0.262, 0.655, 1.45], [0.29, 0.75, 1.16], [0.40, 0.98, 0.70]], 0.012, 7, 0.05);
  loft(k, [inX(0.392, 0.52, 0.655, 1.47, 1.545), inX(0.50, 0.425, 0.505, 1.485, 1.53)]); for (const z of [1.475, 1.533]) k.box(M, 0.05, 0.075, 0.007, 0.518, 0.452, z, 0.002); bolt(k, 0.521, 0.447, 1.504, 'z', 0.010, 0.085); k.tube(M, [[0.49, 0.46, 1.50], [0.33, 0.50, 1.50]], 0.011, 6);
  loft(k, [inX(-0.335, 0.50, 0.605, 1.585, 1.625), inX(-0.285, 0.505, 0.555, 1.585, 1.625)]);
  // pipes: brakes along the right rail and a hose to each axle, breathers along the left one, fuel from the tank
  for (const [x, y, r] of [[-0.302, 0.02, 0.0035], [-0.310, 0.035, 0.0035], [0.306, 0.02, 0.0045]]) T(LOW.filter((_, i) => i > 3 && i < 27 && i % 2).map(([a, h]) => at(x, h + 0.06 + y, a)), r, 0.05, 4);
  for (const x of [-0.300, 0.305]) for (const [a, h] of [[0.6, 0.05], [1.0, 0.03], [1.4, 0.02], [1.8, 0.03], [2.15, 0.05]]) k.box('steel', 0.006, 0.030, 0.016, x * 1.02, 0.435 + h + 0.04, zF - a, 0);
  if (S.kind === 'wildcat') return bent(k, S);
  k.cyl(M, 0.030, 0.09, 0.43, 0.49, -2.12, 'y', 12); k.cyl('steel', 0.022, 0.028, 0.43, 0.432, -2.12, 'y', 10); T([[0.43, 0.54, -2.12], [0.43, 0.60, -2.02], [0.30, 0.62, -1.95]], 0.005); for (const x of [-0.14, 0.14]) k.box(M, 0.045, 0.008, 0.62, x, 0.511, -1.94, 0.002); bolt(k, 0, 0.510, -2.10, 'y', 0.014);      // sediment bowl; straps under the tank
  // exhaust: flanges, seams of the silencers, rubber hangers
  for (const [x, y, z] of [[0.24, 0.49, 0.80], [0.19, 0.482, -0.12], [0.137, 0.480, -1.165]]) { k.cyl(M, 0.043, 0.014, x, y, z, 'z', 12); for (const s of [1, -1]) bolt(k, x + s * 0.034, y, z, 'z', 0.007, 0.034); }
  for (const [x, y, w, h, A] of [[0.104, 0.472, 0.306, 0.126, [-0.36, -0.67]], [0.130, 0.467, 0.196, 0.116, [-0.86, -1.07]], [0.500, 0.515, 0.116, 0.116, [-1.84, -2.05]]]) for (const z of A) cast(k, [[z + 0.004, x, y, w, h, h * 0.48], [z - 0.004, x, y, w, h, h * 0.48]], M, 4);
  for (const [x, y, z, Y] of [[0.19, 0.505, -0.27, 0.54], [0.130, 0.52, -0.90, 0.59], [0.50, 0.57, -1.95, 0.70], [0.675, 0.565, -2.27, 0.63]]) k.box('black', 0.022, Y - y, 0.010, x, (Y + y) / 2, z, 0.003);
  return bent(k, S);
}

// ---------- the axles ----------
export function axle(front, S110 = true) {
  const k = new Kit(), S = (P, x, axis, n = 20, y = 0, z = 0) => turned(k, P, x, y, z, axis, n);
  if (front) {
    k.cyl(M, 0.040, 1.12, 0, 0, 0, 'x', 14); k.mirror((k) => { k.cyl(M, 0.0685, 0.030, 0.562, 0, 0, 'x', 18); turned(k, [[0.045, -0.02], [0.060, 0], [0.069, 0.030], [0.069, 0.050], [0.055, 0.080], [0, 0.09]], 0.585, 0, 0, 'x', 18); for (let i = 0; i < 6; i++) bolt(k, 0.545, 0.055 * Math.cos(i * 1.047), 0.055 * Math.sin(i * 1.047), 'x', 0.007); turned(k, [[0, 0], [0.080, 0], [0.090, -0.006], [0.090, 0.012], [0, 0.012]], 0.485, 0.083, -0.007, 'y', 18); k.box(M, 0.06, 0.09, 0.09, 0.480, 0.040, -0.004, 0.012); for (const z of [0.085, -0.080]) k.box(M, 0.075, 0.075, 0.035, 0.435, 0, z, 0.006); });
    S([[0, 0.112], [0.040, 0.108], [0.085, 0.085], [0.110, 0.050], [0.116, 0.020], [0.142, 0.018], [0.142, -0.020], [0.120, -0.060], [0.085, -0.105], [0.060, -0.130], [0.052, -0.190], [0.056, -0.212], [0.050, -0.232], [0, -0.232]].reverse(), -0.185, 'z', 26); for (const x of [-0.05, 0, 0.05]) k.tube(M, [[-0.185 + x, 0.078, 0.082], [-0.185 + x * 1.2, 0.04, 0.110 - Math.abs(x) * 0.25], [-0.185 + x * 1.2, -0.04, 0.110 - Math.abs(x) * 0.25], [-0.185 + x, -0.078, 0.082]], 0.007, 5, 0.03);      // the pan with its three ribs
    k.mirror((k) => k.cyl(M, 0.062, 0.16, 0, 0, 0, 'x', 14, 0.041)); for (let i = 0; i < 10; i++) bolt(k, -0.185 + 0.130 * Math.cos(i * 0.628), 0.130 * Math.sin(i * 0.628), -0.024, 'z', 0.007); bolt(k, -0.13, -0.02, 0.105, 'z', 0.013, 0.02);
    k.box(M, 0.06, 0.09, 0.10, -0.375, 0.030, 0.075, 0.010); k.box(M, 0.012, 0.07, 0.06, -0.350, 0.030, 0.140, 0.002); k.box(M, 0.012, 0.07, 0.06, -0.400, 0.030, 0.140, 0.002);                                    // bracket of the Panhard rod
    k.tube(M, [[0.52, 0.045, -0.03], [0.10, 0.045, -0.03], [-0.04, 0.10, -0.05], [-0.185, 0.150, -0.03], [-0.33, 0.06, -0.03], [-0.52, 0.045, -0.03]], 0.0035, 4, 0.05);
  } else {
    k.cyl(M, 0.0465, 1.18, 0, 0, 0, 'x', 16); k.mirror((k) => { turned(k, [[0, 0], [0.142, 0], [0.148, 0.004], [0.148, 0.012], [0.140, 0.016], [0.140, 0.055], [0.130, 0.062], [0, 0.062]], 0.592, 0, 0, 'x', 24); k.cyl(M, 0.075, 0.022, 0.575, 0, 0, 'x', 18); turned(k, [[0, 0], [0.085, 0], [0.100, -0.006], [0.100, 0.010], [0, 0.010]], 0.4975, 0.040, 0.018, 'y', 20); k.box(M, 0.07, 0.075, 0.09, 0.4975, 0.012, 0.008, 0.012); k.box(M, 0.075, 0.075, 0.075, 0.44, -0.045, 0.010, 0.010); k.box(M, 0.050, 0.055, 0.060, 0.575, -0.02, 0.045, 0.008); });      // drums on their back plates, spring seats, link and shock absorber brackets
    if (!S110) {                                                                // the lighter Rover axle: the one from the front, turned round
      S([[0, 0.112], [0.040, 0.108], [0.085, 0.085], [0.110, 0.050], [0.116, 0.020], [0.142, 0.018], [0.142, -0.020], [0.120, -0.060], [0.085, -0.105], [0.060, -0.130], [0.052, -0.190], [0.056, -0.212], [0.050, -0.232], [0, -0.232]].reverse(), -0.17, '-z', 26); k.mirror((k) => k.cyl(M, 0.062, 0.16, 0, 0, 0, 'x', 14, 0.046)); for (let i = 0; i < 10; i++) bolt(k, -0.17 + 0.130 * Math.cos(i * 0.628), 0.130 * Math.sin(i * 0.628), 0.024, 'z', 0.007); bolt(k, -0.115, -0.02, -0.105, 'z', 0.013, 0.02);
    } else {
    cast(k, [[0.085, -0.13, -0.010, 0.20, 0.20, 0.09], [0.065, -0.13, -0.012, 0.30, 0.28, 0.12], [0.02, -0.13, -0.015, 0.385, 0.325, 0.14], [-0.040, -0.13, -0.015, 0.385, 0.325, 0.14], [-0.052, -0.13, -0.015, 0.365, 0.31, 0.13]], M, 5); cast(k, [[-0.052, -0.13, -0.015, 0.345, 0.30, 0.13], [-0.062, -0.13, -0.015, 0.345, 0.30, 0.13], [-0.072, -0.13, -0.015, 0.28, 0.24, 0.11], [-0.108, -0.14, -0.015, 0.21, 0.19, 0.09], [-0.120, -0.14, -0.015, 0.13, 0.12, 0.05]], M, 5);      // Salisbury: one big casting, a pressed cover behind
    turned(k, [[0.095, 0], [0.072, 0.07], [0.056, 0.15], [0.054, 0.20], [0.060, 0.212], [0.052, 0.231], [0, 0.231]], -0.17, -0.015, 0.075, 'z', 20); for (const s of [1, -1]) k.cyl(M, 0.070, 0.09, -0.13 + s * 0.215, 0, 0, 'x', 14, s > 0 ? 0.050 : 0.070); for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3; bolt(k, -0.13 + 0.158 * Math.cos(a), -0.015 + 0.136 * Math.sin(a), -0.066, 'z', 0.008); } bolt(k, -0.13, -0.015, -0.123, 'z', 0.013, 0.012); }
    loft(k, [inY(0.03, -0.055, 0.055, -0.03, 0.06), inY(0.125, -0.030, 0.030, 0.050, 0.110)]); k.cyl(M, 0.034, 0.030, 0, 0.128, 0.095, 'y', 14);                                                                 // the A-frame's ball sits on this
    k.tube(M, [[0.56, 0.050, -0.02], [0.12, 0.052, -0.02], [0.02, 0.165, -0.02], [-0.28, 0.165, -0.02], [-0.37, 0.055, -0.02], [-0.56, 0.050, -0.02]], 0.0035, 4, 0.05);
  }
  return k;
}

// ---------- the links ----------
/* Each: where it starts and ends for the state q of the axles, and what it looks like, drawn along z from 0 to its length L at rest. stretch: a spring. half: the start or the end of something that slides into itself; both ends stay where they belong. */
const KING = 0.66, ARM = 0.21, DROP = 0.165, PIVOT = [0.300, 0.415, 1.495];     // where the front wheels turn; steering arm; drop arm and the shaft it sits on
const linksOf = (S) => {
  const B = (x, y, z) => [x, y, S.bend(z)], flange = S.kind === '110' ? 0.306 : 0.232;                                   // B: a place on the body, given for the 110
  const L = [], add = (a, b, draw, o = {}) => L.push({ a, b, draw, ...o }), both = (f) => { f(1); f(-1); }, eye = (k, r, w, z, axis = 'x') => { k.cyl(M, r, w, 0, 0, z, axis, 14); k.cyl('black', r * 0.72, w + 0.006, 0, 0, z, axis, 10); k.cyl(M, r * 0.3, w + 0.03, 0, 0, z, axis, 6); };
  const flat = (k, z0, z1, w, h, W = w, H = h, y = 0) => loft(k, [inZ(z0, -w / 2, w / 2, y - h / 2, y + h / 2), inZ(z1, -W / 2, W / 2, y - H / 2, y + H / 2)]), ibeam = (k, z0, z1, h, H, w) => { flat(k, z0, z1, 0.012, h, 0.012, H); for (const s of [1, -1]) loft(k, [inZ(z0, -w / 2, w / 2, s * h / 2 - 0.005, s * h / 2 + 0.005), inZ(z1, -w / 2, w / 2, s * H / 2 - 0.005, s * H / 2 + 0.005)]); };
  both((s) => add((q) => q.on(0, s * 0.435, 0, 0), () => B(s * 0.438, 0.428, 0.525), (k, l) => {                                                          // radius arms: a fork round the axle, a forged I behind it, a thread through two rubbers
    for (const e of [1, -1]) { flat(k, -0.120, 0.105, 0.012, 0.078, 0.012, 0.078); loft(k, [inX(e * 0.032 - 0.006, -0.046, 0.046, -0.125, 0.110), inX(e * 0.032 + 0.006, -0.046, 0.046, -0.125, 0.110)]); for (const z of [-0.085, 0.080]) k.cyl(M, 0.026, 0.02, e * 0.042, 0, z, 'x', 12); } for (const z of [-0.085, 0.080]) k.cyl(M, 0.011, 0.115, 0, 0, z, 'x', 6);
    flat(k, 0.105, 0.150, 0.074, 0.070, 0.040, 0.066); ibeam(k, 0.150, 0.40, 0.060, 0.058, 0.040); ibeam(k, 0.40, l - 0.08, 0.058, 0.030, 0.038); k.cyl(M, 0.012, 0.15, 0, 0, l, 'z', 8); for (const z of [l - 0.026, l + 0.026]) k.cyl('black', 0.034, 0.032, 0, 0, z, 'z', 14); for (const z of [l - 0.046, l + 0.046]) k.cyl(M, 0.036, 0.006, 0, 0, z, 'z', 14); }));
  both((s) => add((q) => q.on(1, s * 0.44, -0.070, 0.010), () => B(s * 0.44, 0.428, -0.690), (k, l) => { eye(k, 0.034, 0.058, 0); k.cyl(M, 0.0195, l - 0.07, 0, 0, (l - 0.01) / 2, 'z', 12); k.cyl('black', 0.034, 0.040, 0, 0, l - 0.022, 'z', 14); }));      // lower links
  add(() => B(0, 0.555, -0.885), (q) => q.on(1, 0, 0.170, 0.095), (k, l) => {                                                                               // A-frame
    for (const s of [1, -1]) { const x = s * 0.2875, c = [[x, 0], [s * 0.028, l - 0.045]], n = Math.hypot(c[1][0] - c[0][0], c[1][1]), u = [c[1][1] / n * 0.018, -(c[1][0] - c[0][0]) / n * 0.018], bar = (y0, y1, f) => loft(k, c.map(([X, Z]) => [[X - u[0] * f, y0, Z - u[1] * f], [X + u[0] * f, y0, Z + u[1] * f], [X + u[0] * f, y1, Z + u[1] * f], [X - u[0] * f, y1, Z - u[1] * f]])); bar(-0.024, -0.015, 1); bar(0.015, 0.024, 1); bar(-0.016, 0.016, 0.3); k.cyl(M, 0.032, 0.036, x, 0, 0, 'x', 14); k.cyl('black', 0.022, 0.042, x, 0, 0, 'x', 10); }
    loft(k, [inZ(l - 0.13, -0.070, 0.070, -0.022, 0.022), inZ(l + 0.02, -0.040, 0.040, -0.022, 0.022)]); k.cyl(M, 0.036, 0.062, 0, 0, l, 'y', 16); k.cyl(M, 0.044, 0.010, 0, 0.034, l, 'y', 6); k.cyl(M, 0.014, 0.06, 0, -0.05, l, 'y', 8); }, { across: 1 });
  const cross = (k, z, d) => { k.cyl(M, 0.046, 0.012, 0, 0, z + d * 0.006, 'z', 14); for (const e of [1, -1]) { k.box(M, 0.012, 0.040, 0.055, e * 0.033, 0, z + d * 0.034, 0.003); k.box(M, 0.040, 0.012, 0.050, 0, e * 0.031, z + d * 0.070, 0.003); } for (const x of ['x', 'y']) k.cyl(M, 0.013, 0.076, 0, 0, z + d * 0.052, x, 8); k.cyl(M, 0.030, 0.022, 0, 0, z + d * 0.097, 'z', 12); for (let i = 0; i < 4; i++) k.cyl(M, 0.007, 0.024, 0.034 * Math.cos(i * PI / 2 + PI / 4), 0.034 * Math.sin(i * PI / 2 + PI / 4), z + d * 0.004, 'z', 6); };
  for (const [a, b, j, r] of [[B(-0.13, 0.54, 0.392), (q) => q.on(0, -0.17, -0.010, -0.232), 0.52, 0.0245], [B(-0.13, 0.54, -0.085), (q) => q.on(1, -0.17, -0.020, flange), 0.20, 0.0260]]) {      // propeller shafts turn, and slide in themselves
    add(() => a, b, (k) => { cross(k, 0, 1); k.cyl(M, r * 0.74, j + 0.05 - 0.10, 0, 0, (j + 0.15) / 2, 'z', 10); }, { spin: 1 });
    add(() => a, b, (k, l) => { cross(k, l, -1); k.cyl(M, r, l - 0.10 - j, 0, 0, (l - 0.10 + j) / 2, 'z', 14); k.cyl(M, r * 1.22, 0.10, 0, 0, j + 0.05, 'z', 14); k.cyl(M, r * 1.30, 0.012, 0, 0, j + 0.004, 'z', 14); }, { spin: 1, half: 1 });
  }
  add((q) => q.on(0, -0.375, 0.030, 0.150), () => B(0.521, 0.447, 1.504), (k, l) => { k.tube(M, [[0, 0, 0.02], [0, 0.014, 0.10], [0, 0.014, 0.36], [0, 0, 0.46], [0, 0, l - 0.02]], 0.0150, 10, 0.06); eye(k, 0.026, 0.040, 0); eye(k, 0.026, 0.040, l); });      // Panhard rod
  const joint = (k, z) => { k.add(M, new THREE.SphereGeometry(0.021, 10, 7), 0, 0, z); k.cyl(M, 0.011, 0.055, 0, 0.022, z, 'y', 8); k.cyl('black', 0.022, 0.014, 0, 0.018, z, 'y', 10); }, clamps = (k, l) => { for (const z of [0.07, l - 0.07]) { k.cyl(M, 0.0195, 0.024, 0, 0, z, 'z', 10); k.cyl(M, 0.006, 0.045, 0, -0.016, z, 'x', 6); } };
  add((q) => q.arm, (q) => q.ball, (k, l) => { k.tube(M, [[0, 0, 0], [0, -0.012, 0.30], [0, -0.018, l - 0.16], [0, 0, l - 0.05], [0, 0, l]], 0.0140, 10, 0.05); joint(k, 0); joint(k, l); clamps(k, l); });      // drag link
  add((q) => q.back(1), (q) => q.back(-1), (k, l) => { k.cyl(M, 0.0145, l, 0, 0, l / 2, 'z', 10); joint(k, 0); joint(k, l); clamps(k, l); });      // track rod
  const damp = [() => B(-0.300, 0.530, 1.605), (q) => { const t = 0.84; return [0, 1, 2].map((i) => q.arm[i] + (q.ball[i] - q.arm[i]) * t + (i === 1 ? 0.040 : 0)); }];
  add(...damp, (k) => { eye(k, 0.018, 0.024, 0, 'y'); k.cyl(M, 0.024, 0.32, 0, 0, 0.18, 'z', 14); }); add(...damp, (k, l) => { eye(k, 0.018, 0.024, l, 'y'); k.cyl(M, 0.0075, l - 0.30, 0, 0, l - (l - 0.30) / 2, 'z', 8); k.cyl(M, 0.0275, 0.20, 0, 0, l - 0.16, 'z', 14); k.box(M, 0.030, 0.050, 0.030, 0, -0.022, l, 0.004); }, { half: 1 });      // steering damper
  both((s) => { const e = [(q) => q.on(1, s * 0.608, -0.020, 0.045), () => B(s * 0.476, 0.735, -1.16)]; add(...e, (k) => { eye(k, 0.021, 0.034, 0); k.cyl(M, 0.0265, 0.235, 0, 0, 0.140, 'z', 14); }); add(...e, (k, l) => { eye(k, 0.021, 0.034, l); k.cyl(M, 0.0305, 0.215, 0, 0, l - 0.130, 'z', 14); }, { half: 1 }); });      // rear shock absorbers, ahead of the axle and leaning in
  const coil = (k, l, r, w, n) => { const C = new THREE.Curve(), N = n * 14; C.getPoint = (t) => { const e = clamp((t - 0.06) / 0.88, 0, 1); return V(Math.cos(t * n * 2 * PI) * r, Math.sin(t * n * 2 * PI) * r, w + e * (l - 2 * w)); }; k.push(M, new THREE.TubeGeometry(C, N, w, 6)); };
  both((s) => add((q) => q.on(0, s * 0.485, 0.094, -0.007), () => B(s * 0.485, 0.750, 1.353), (k, l) => { coil(k, l, 0.0684, 0.0076, 9); k.cyl(M, 0.027, l * 0.62, 0, 0, l * 0.31, 'z', 12); k.cyl(M, 0.010, l + 0.05, 0, 0, l / 2, 'z', 8); }, { stretch: 1 })); both((s) => add((q) => q.on(1, s * 0.4975, 0.050, 0.018), () => [s * 0.4975, 0.703, S.zR + 0.018], (k, l) => coil(k, l, 0.0805, 0.0085, 8), { stretch: 1 }));
  // what turns with the front wheels: the housing over the ball, brake, arms. And the drop arm. They have a direction of their own
  both((s) => add((q) => q.on(0, s * KING, 0, 0), null, (k) => { const X = (x) => s * x, ax = s > 0 ? 'x' : '-x'; turned(k, [[0.071, -0.050], [0.088, -0.045], [0.092, -0.02], [0.092, 0.012], [0.080, 0.022], [0.050, 0.028], [0.050, 0.05]], 0, 0, 0, ax, 20); for (const e of [1, -1]) { k.cyl(M, 0.034, 0.022, 0, e * 0.094, 0, 'y', 14); for (let i = 0; i < 4; i++) k.cyl(M, 0.006, 0.01, 0.024 * Math.cos(i * PI / 2 + 0.78), e * 0.108, 0.024 * Math.sin(i * PI / 2 + 0.78), 'y', 6); }
    turned(k, [[0.06, 0.018], [0.149, 0.018], [0.149, 0.030], [0.06, 0.030]], 0, 0, 0, ax, 26); cast(k, [[-0.150, X(0.022), 0, 0.095, 0.120, 0.025], [-0.135, X(0.022), 0, 0.105, 0.145, 0.03], [-0.095, X(0.022), 0, 0.105, 0.135, 0.03], [-0.080, X(0.022), 0, 0.095, 0.110, 0.025]]); for (const y of [0.034, -0.034]) for (const x of [-0.032, 0.076]) k.cyl(M, 0.018, 0.012, X(x), y, -0.115, 'x', 12);      // disc and calliper
    loft(k, [inZ(-0.05, X(-0.045), X(-0.010), -0.070, -0.045), inZ(-0.167, X(-0.075), X(-0.045), -0.030, -0.014)]); if (s < 0) loft(k, [inZ(0.05, X(-0.060), X(-0.020), 0.030, 0.060), inZ(ARM + 0.015, X(-0.122), X(-0.084), 0.032, 0.048)]); }, { turn: (q) => q.steer }));
  add(() => B(...PIVOT), null, (k) => { loft(k, [inZ(-0.028, -0.026, 0.026, 0.020, 0.050), inZ(0.03, -0.026, 0.026, 0.020, 0.050), inZ(DROP + 0.012, -0.015, 0.015, 0.018, 0.036)]); k.cyl(M, 0.032, 0.045, 0, 0.035, 0, 'y', 14); k.cyl(M, 0.018, 0.022, 0, 0.008, 0, 'y', 6); }, { turn: (q) => q.drop });
  return L;
};

/** Where the ends of the links are, for axles [{ y, a, z }, ...] and the angle of the front wheels. */
function state(axles, steer, S) {
  const on = (i, x, y, z) => { const t = axles[i], c = Math.cos(t.a), s = Math.sin(t.a); return [x * c - y * s, AXLE + t.y + x * s + y * c, t.z + z]; }, sn = Math.sin(steer), cs = Math.cos(steer), swing = (s, x, y, z) => on(0, s * KING + x * cs + z * sn, y, z * cs - x * sn);
  const q = { on, steer, arm: swing(-1, 0.103, 0.022, ARM), back: (s) => swing(s, s * -0.060, -0.040, -0.167) }; q.drop = Math.asin(clamp(ARM * sn / DROP, -0.98, 0.98)) + 0.25; q.ball = [PIVOT[0] + DROP * Math.sin(q.drop), PIVOT[1] + 0.005, S.bend(PIVOT[2]) + DROP * Math.cos(q.drop)]; return q;
}
const A = V(0, 0, 0), B = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0);
function aim(l, q, out, spin = 0) {
  A.set(...l.a(q)); if (!l.b) return out.makeRotationFromEuler(new THREE.Euler(0, l.turn(q), l.turn(q) === q.steer ? q.tilt || 0 : 0, 'ZYX')).setPosition(A);
  B.set(...l.b(q)); Z.subVectors(B, A); const n = Z.length(); Z.divideScalar(n); if (l.across) X.set(1, 0, 0); else X.crossVectors(Y.set(0, Math.abs(Z.y) > 0.9 ? 0 : 1, Math.abs(Z.y) > 0.9 ? -1 : 0), Z); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z);
  if (l.spin && spin) { const c = Math.cos(spin), s = Math.sin(spin), x = X.x, y = X.y, z = X.z; X.multiplyScalar(c).addScaledVector(Y, s); Y.multiplyScalar(c).addScaledVector(A.set(x, y, z), -s); A.set(...l.a(q)); }
  if (l.half) A.copy(B).addScaledVector(Z, -l.L); if (l.stretch) Z.multiplyScalar(n / l.L); return out.makeBasis(X, Y, Z).setPosition(A);
}

const shared = {};
/** The one mesh of all links, drawn where they are at rest, and for each corner the link it belongs to. The mesh is always seen as a whole, so nothing has to find out where its edges are. */
function mesh(S) {
  if (shared[S.kind]) return shared[S.kind]; const LINKS = linksOf(S), q = state([{ y: 0, a: 0, z: S.zF }, { y: 0, a: 0, z: S.zR }], 0, S), G = [], back = [];
  LINKS.forEach((l, i) => { if (l.b) l.L = V(...l.b(q)).distanceTo(V(...l.a(q))); const k = new Kit(), m = aim(l, q, new THREE.Matrix4()); l.draw(k, l.L); back.push(m.clone().invert()); for (const g of Object.values(k.g).flat()) { const n = g.attributes.position.count, id = new Float32Array(n * 4), w = new Float32Array(n * 4); for (let j = 0; j < n; j++) { id[j * 4] = i; w[j * 4] = 1; } g.applyMatrix4(m); g.setAttribute('skinIndex', new THREE.BufferAttribute(id, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); G.push(g); } });
  const g = mergeVertices(mergeGeometries(G), 1e-5); g.boundingSphere = new THREE.Sphere(V(0, 0.5, 0), 3); return (shared[S.kind] = { g, back, LINKS });
}
export class Links {
  constructor(mat, S = KINDS[110]) { const { g, back, LINKS } = mesh(S); this.S = S; this.links = LINKS; this.bones = back.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }); this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.bindMode = 'detached'; this.mesh.boundingSphere = g.boundingSphere; this.mesh.bind(new THREE.Skeleton(this.bones, back), new THREE.Matrix4()); this.mesh.receiveShadow = this.mesh.castShadow = true; }
  /** t: the truck. */
  update(t) { const q = state(t.axle, t.wheel[0].steer || 0, this.S), turn = [0, 1].map((i) => ((t.wheel[i * 2].rot + t.wheel[i * 2 + 1].rot) / 2 * SPEC.axle) % (2 * PI)); q.tilt = t.axle[0].a; let shaft = 0; this.links.forEach((l, i) => { aim(l, q, this.bones[i].matrixWorld, l.spin ? turn[shaft++ >> 1] : 0); }); }
}
