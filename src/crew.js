/* The co-driver: his body, how he moves, and the work he does outside the truck.
 * Axes of a body: x to its left, y up, z the way it faces; metres. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, rng, ROUTE, GULLY, TRIAL } from './world.js'; import { SPEC } from './vehicle.js'; import { lin, OWNER } from './kit.js'; import { canvas, badge } from './defender.js';
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOISE = `
  float mh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float mn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// ---------- where his joints are when he stands with his arms hanging: 1.78 m, in boots ----------
const JOINT = { hips: [0, 0.985, -0.010], waist: [0, 1.090, -0.005], chest: [0, 1.250, -0.015], neck: [0, 1.515, -0.035], head: [0, 1.650, -0.005],
  clav: [0.02, 1.462, 0.005], arm: [0.183, 1.448, -0.020], elbow: [0.2494, 1.1606, -0.020], fore: [0.2494, 1.1606, -0.020], hand: [0.2903, 0.9075, 0.0337], grip: [0.3035, 0.8178, 0.0533], tips: [0.3099, 0.7772, 0.0619], thumb: [0.2905, 0.8730, 0.0750], thumb2: [0.2835, 0.8380, 0.1005],
  thigh: [0.092, 0.965, -0.005], knee: [0.096, 0.530, 0.008], shin: [0.096, 0.530, 0.008], foot: [0.094, 0.108, -0.022], toe: [0.097, 0.036, 0.108] };
const MID = ['hips', 'waist', 'chest', 'neck', 'head'], SIDE = Object.keys(JOINT).slice(5), BONES = [...MID, ...SIDE.map((n) => n + 0), ...SIDE.map((n) => n + 1)], BONE = Object.fromEntries(BONES.map((n, i) => [n, i]));      // 0 left, 1 right
const LEN = { arm: 0.295, fore: 0.262, thigh: 0.4352, shin: 0.4233 };

// ---------- one picture for all his clothes: where each piece lies in it, and how big it is in metres ----------
const PIC = 1024, REG = {
  shirt: [0, 0, 620, 330, 1.02, 0.60], seat: [0, 330, 620, 130, 0.98, 0.24], leg0: [0, 460, 310, 470, 0.52, 0.97], leg1: [310, 460, 310, 470, 0.52, 0.97], sleeve: [620, 0, 260, 150, 0.45, 0.30], arm: [880, 0, 144, 300, 0.26, 0.47],
  head: [620, 300, 404, 300, 0.52, 0.17], hat: [620, 600, 404, 200, 0.62, 0.33], boot: [620, 800, 250, 150, 0.32, 0.30], glove: [870, 800, 154, 150, 0.20, 0.17], neck: [880, 150, 0, 0, 0, 0], belt: [0, 936, 400, 40, 0.92, 0.05], sole: [410, 936, 200, 40, 0.3, 0.3], plain: [620, 956, 40, 30, 0.1, 0.1], metal: [670, 956, 40, 30, 0.1, 0.1], strap: [720, 956, 120, 30, 1, 0.05], badge: [860, 952, 110, 66, 0.07, 0.042],
}; REG.neck = [620, 156, 250, 140, 0.38, 0.20];

/** Creases, seams and pockets as heights in metres: the big ones shape the cloth itself, all of them shade it. */
function creases() {
  const H = new Float32Array(PIC * PIC), R = rng(93);
  const at = (reg, f, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => { const [X, Y, W, D] = REG[reg]; for (let y = Math.max(0, Math.floor(v0 * D)); y < Math.min(D, v1 * D); y++) for (let x = Math.floor(u0 * W); x < u1 * W; x++) { const w = ((x % W) + W) % W; H[(Y + y) * PIC + X + w] += f((x + 0.5) / W, (y + 0.5) / D); } };
  /** a fold from (u0, v0) to (u1, v1), bowed sideways, w wide and h high */
  const fold = (reg, u0, v0, u1, v1, w, h, bow = 0) => {
    const [, , , , Mu, Mv] = REG[reg], ax = u0 * Mu, ay = v0 * Mv, bx = u1 * Mu, by = v1 * Mv, L = Math.hypot(bx - ax, by - ay) || 1e-3, nx = -(by - ay) / L * bow, ny = (bx - ax) / L * bow, P = Array.from({ length: 9 }, (_, i) => { const t = i / 8, q = 4 * t * (1 - t); return [ax + (bx - ax) * t + nx * q, ay + (by - ay) * t + ny * q]; }), e = w * 2.4, X = P.map((p) => p[0]), Y = P.map((p) => p[1]);
    at(reg, (u, v) => { const x = u * Mu, y = v * Mv; let d = 1e9, s = 0, k = 0; for (let i = 0; i < 8; i++) { const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], t = clamp(((x - P[i][0]) * dx + (y - P[i][1]) * dy) / (dx * dx + dy * dy), 0, 1), qx = x - P[i][0] - dx * t, qy = y - P[i][1] - dy * t, q = qx * qx + qy * qy; if (q < d) { d = q; s = (i + t) / 8; k = qx * dy - qy * dx; } } const r = Math.sqrt(d) / w * (k > 0 ? 1.35 : 0.8); return h * Math.exp(-r * r) * Math.sqrt(Math.max(0, Math.sin(s * PI))); }, (Math.min(...X) - e) / Mu, (Math.min(...Y) - e) / Mv, (Math.max(...X) + e) / Mu, (Math.max(...Y) + e) / Mv);
  };
  const some = (reg, n, [u0, u1], [v0, v1], ang, spread, len, w, h) => { const [, , , , Mu, Mv] = REG[reg]; for (let i = 0; i < n; i++) { const u = lerp(u0, u1, R()), v = lerp(v0, v1, R()), a = ang + (R() - 0.5) * spread, l = len * (0.6 + 0.8 * R()); fold(reg, u, v, u + Math.cos(a) * l / Mu, v + Math.sin(a) * l / Mv, w * (0.7 + 0.6 * R()), h * (0.4 + 0.9 * R()), (R() - 0.5) * l * 0.5); } };
  /** stitched-on cloth: a raised patch with a clean edge */
  const patch = (reg, u0, v0, u1, v1, h) => { const [, , W, D] = REG[reg]; at(reg, (u, v) => h * smooth(0, 2, Math.min((u - u0) * W, (u1 - u) * W, (v - v0) * D, (v1 - v) * D)), u0, v0, u1, v1); };
  const rough = (reg, f, k, a) => { const [, , , , Mu, Mv] = REG[reg]; at(reg, (u, v) => { const n = (x) => { const p = noise(x * Mu * f + 7.7, v * Mv * f * k); return 1 - Math.abs(p); }, w = smooth(0.88, 1, u); return a * lerp(n(u), n(u - 1), w); }); };
  // shirt: v runs down from the collar, u round from the middle of the back; the front is at u = 0.5
  rough('shirt', 26, 0.55, 0.0016); rough('shirt', 60, 0.8, 0.0006);
  for (const s of [1, -1]) { const U = (x) => 0.5 + s * x; for (const [a, b, c, d, w, h, q] of [[0.225, 0.24, 0.13, 0.36, 0.013, 0.007, 0.012], [0.235, 0.29, 0.10, 0.50, 0.014, 0.006, 0.02], [0.24, 0.34, 0.15, 0.66, 0.015, 0.006, 0.02], [0.30, 0.26, 0.42, 0.40, 0.014, 0.007, -0.015], [0.29, 0.31, 0.40, 0.56, 0.016, 0.007, -0.02], [0.27, 0.36, 0.33, 0.74, 0.016, 0.006, 0.01], [0.21, 0.55, 0.19, 0.84, 0.014, 0.006, 0.01], [0.36, 0.50, 0.38, 0.82, 0.018, 0.007, 0]]) fold('shirt', U(a), b, U(c), d, w, h, q * s); }
  some('shirt', 26, [0, 1], [0.70, 0.84], 1.4, 1.1, 0.07, 0.010, 0.0075); some('shirt', 22, [0, 1], [0.78, 0.86], 0, 0.9, 0.09, 0.009, 0.006); some('shirt', 18, [0, 1], [0.30, 0.66], 1.2, 2.2, 0.09, 0.009, 0.0035);
  patch('shirt', 0.484, 0.02, 0.516, 0.9, 0.0016); for (const s of [0, 1]) { const u = s ? 0.560 : 0.355; patch('shirt', u, 0.375, u + 0.085, 0.575, 0.0018); patch('shirt', u - 0.002, 0.36, u + 0.087, 0.42, 0.0020); }
  fold('shirt', -0.22, 0.20, 0.22, 0.20, 0.0025, 0.0022, 0.006); fold('shirt', 0, 0.2, 0, 0.8, 0.007, 0.0035);
  // seat of the trousers
  rough('seat', 24, 0.7, 0.0015); some('seat', 14, [0, 1], [0.2, 0.7], 0.25, 1.4, 0.09, 0.010, 0.005); for (const s of [1, -1]) for (let i = 0; i < 4; i++) fold('seat', 0.5 + s * 0.03, 0.62 + i * 0.05, 0.5 + s * (0.14 + 0.02 * i), 0.42 + i * 0.11, 0.009, 0.006, 0.01); fold('seat', 0.505, 0.16, 0.495, 0.75, 0.004, 0.002);
  // legs: u 0.5 is the front, 0.75 the outside of the left one; pulled at the crotch, bagged at the knee, piled up on the boot
  for (const l of [0, 1]) {
    const r = 'leg' + l, N = (a, b) => a + (b - a) * R(); rough(r, 24, 0.5, 0.0016);
    for (let i = 0; i < 5; i++) fold(r, 0.27 + N(-0.03, 0.05), 0.10 + i * 0.035, 0.50 + N(-0.04, 0.12), 0.16 + i * 0.07, 0.011, 0.0065, N(-0.02, 0.02));
    for (let i = 0; i < 6; i++) fold(r, N(-0.2, -0.1), 0.475 + i * 0.024, N(0.1, 0.2), 0.48 + i * 0.025 + N(-0.01, 0.01), 0.008, 0.0065, N(-0.03, 0.03));
    for (let i = 0; i < 5; i++) fold(r, N(0.30, 0.42), 0.50 + i * 0.028, N(0.58, 0.70), 0.49 + i * 0.03, 0.009, 0.004, N(-0.02, 0.02));
    some(r, 9, [0, 1], [0.16, 0.42], 1.35, 0.9, 0.17, 0.013, 0.0060); some(r, 9, [0, 1], [0.58, 0.80], 1.2, 1.3, 0.15, 0.012, 0.0065);
    for (let i = 0; i < 15; i++) { const u = R(), v = N(0.83, 0.955); fold(r, u, v, u + N(0.16, 0.34), v + N(-0.025, 0.025), 0.009, N(0.005, 0.0095), N(-0.02, 0.02)); }
    patch(r, 0.70, 0.27, 0.90, 0.43, 0.004); patch(r, 0.692, 0.255, 0.908, 0.31, 0.003); for (const u of [0.25, 0.75]) fold(r, u, 0.03, u, 0.97, 0.0022, 0.0016); patch(r, 0, 0.955, 1, 0.985, 0.001);
  }
  rough('sleeve', 26, 0.8, 0.0014); for (let i = 0; i < 7; i++) fold('sleeve', 0.12 + 0.05 * i, 0.30 + 0.05 * i, 0.42 + 0.06 * i, 0.40 + 0.07 * i, 0.010, 0.0055, 0.015); some('sleeve', 10, [0, 1], [0.35, 0.8], 0.9, 1.6, 0.08, 0.009, 0.005); patch('sleeve', 0, 0.80, 1, 0.90, 0.0012);
  rough('hat', 30, 1, 0.0010); some('hat', 16, [0, 1], [0.12, 0.40], 1.5, 1.2, 0.05, 0.009, 0.0035); for (const v of [0.62, 0.66, 0.70, 0.74]) at('hat', () => 0.0006, 0, v, 1, v + 0.012); patch('hat', 0, 0.44, 1, 0.545, 0.0018);
  // leather: fine grain, cracked where it bends
  rough('boot', 90, 1, 0.0006); some('boot', 16, [0.25, 0.75], [0.45, 0.62], 0, 0.7, 0.06, 0.0035, -0.0016); for (let i = 0; i < 9; i++) { fold('boot', 0.41, 0.14 + i * 0.05, 0.59, 0.165 + i * 0.05, 0.0028, 0.0032); fold('boot', 0.59, 0.14 + i * 0.05, 0.41, 0.165 + i * 0.05, 0.0028, 0.0032); } at('boot', (u) => 0.0016 * smooth(0.02, 0.0, Math.abs(Math.abs(u - 0.5) - 0.12) - 0.005), 0, 0.1, 1, 0.60); patch('boot', 0.18, 0.70, 0.82, 1, 0.0016);
  rough('glove', 70, 1, 0.0008); some('glove', 26, [0, 1], [0.1, 1], 0.3, 2.5, 0.03, 0.003, 0.0014); rough('arm', 50, 0.7, 0.0003); rough('neck', 45, 0.8, 0.0004); rough('belt', 60, 1, 0.0003);
  // face: lids, nostrils, the line of the mouth, creases of a man who squints at the sun
  const F = (x, y) => [0.5 + x / 0.52, (0.105 - y) / 0.17]; rough('head', 80, 1, 0.0004);
  for (const s of [1, -1]) { const L = (a, b, c, d, w, h, q = 0) => { const p = F(a * s, b), r = F(c * s, d); fold('head', ...p, ...r, w, h, q * s); }; L(0.018, 0.0385, 0.047, 0.0395, 0.0016, -0.0016, 0.005); L(0.018, 0.043, 0.048, 0.043, 0.0018, 0.0020, 0.006); L(0.019, 0.033, 0.046, 0.034, 0.0022, 0.0010, 0.004); L(0.016, 0.026, 0.040, 0.022, 0.003, -0.0009, -0.004); L(0.050, 0.041, 0.064, 0.047, 0.0016, -0.0009); L(0.050, 0.037, 0.064, 0.034, 0.0016, -0.0009); L(0.017, 0.000, 0.032, -0.028, 0.0030, -0.0022, 0.004); L(0.0045, -0.0055, 0.0105, -0.0045, 0.0022, -0.0040); L(0.004, 0.052, 0.005, 0.064, 0.0016, -0.0010); }
  for (const [y, h] of [[0.070, -0.0008], [0.078, -0.0008]]) fold('head', ...F(-0.045, y), ...F(0.045, y), 0.0018, h, 0.003); fold('head', ...F(-0.026, -0.0265), ...F(0.026, -0.0265), 0.0015, -0.0026, -0.0015);
  return H;
}

/** What the clothes look like: colour in one picture, the slopes of the creases in another. */
function pictures(H) {
  const R = rng(17), C = canvas(PIC, PIC, (g) => {
    g.fillStyle = '#7a6a4a'; g.fillRect(0, 0, PIC, PIC);
    const box = (n, f) => { const [x, y, w, h, Mu, Mv] = REG[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h, w / Mu, h / Mv); g.restore(); }, fill = (n, c) => box(n, (w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); });
    const blots = (n, k, c, r0, r1, a, v0 = 0, v1 = 1) => box(n, (w, h) => { for (let i = 0; i < k; i++) { const x = R() * w, y = lerp(v0, v1, R()) * h, r = lerp(r0, r1, R() ** 2); for (const o of [0, -w, w]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, `rgba(${c},${a * (0.4 + 0.6 * R())})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + o - r, y - r, 2 * r, 2 * r); } } });
    const line = (n, c, w0, ...P) => box(n, (w, h) => { g.strokeStyle = c; g.lineWidth = w0; g.beginPath(); P.forEach(([u, v], i) => (i ? g.lineTo(u * w, v * h) : g.moveTo(u * w, v * h))); g.stroke(); });
    // shirt
    fill('shirt', '#b39a68'); blots('shirt', 60, '206,184,134', 20, 90, 0.35); blots('shirt', 40, '120,92,54', 12, 60, 0.22, 0.35, 1);
    line('shirt', 'rgba(70,54,30,.55)', 1.2, [0.484, 0.02], [0.484, 0.9]); line('shirt', 'rgba(70,54,30,.35)', 1, [0.516, 0.02], [0.516, 0.9]); line('shirt', 'rgba(70,54,30,.45)', 1.2, [0, 0.20], [0.22, 0.20]); line('shirt', 'rgba(70,54,30,.45)', 1.2, [0.78, 0.20], [1, 0.20]);
    for (const u of [0.355, 0.560]) { line('shirt', 'rgba(64,48,26,.6)', 1.3, [u, 0.375], [u, 0.575], [u + 0.085, 0.575], [u + 0.085, 0.375]); line('shirt', 'rgba(64,48,26,.7)', 1.5, [u - 0.002, 0.362], [u - 0.002, 0.42], [u + 0.0425, 0.435], [u + 0.087, 0.42], [u + 0.087, 0.362], [u - 0.002, 0.362]); }
    box('shirt', (w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = '#5c4a2c'; g.beginPath(); g.arc(w * 0.5, h * (0.16 + i * 0.13), 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(230,210,170,.5)'; g.beginPath(); g.arc(w * 0.5 - 0.7, h * (0.16 + i * 0.13) - 0.8, 1, 0, 7); g.fill(); } for (const u of [0.3975, 0.6025]) { g.fillStyle = '#5c4a2c'; g.beginPath(); g.arc(w * u, h * 0.41, 2.4, 0, 7); g.fill(); }
      });
    // trousers
    fill('seat', '#8d7a50'); blots('seat', 40, '160,140,96', 14, 60, 0.3); blots('seat', 34, '92,62,36', 10, 44, 0.30); line('seat', 'rgba(50,38,20,.6)', 1.2, [0.505, 0.16], [0.505, 0.7], [0.495, 0.86]); for (const s of [1, -1]) line('seat', 'rgba(50,38,20,.5)', 1.2, [0.5 + s * 0.13, 0.16], [0.5 + s * 0.215, 0.62]); for (const s of [0.09, 0.91]) line('seat', 'rgba(50,38,20,.5)', 1.2, [s - 0.05, 0.42], [s + 0.05, 0.42]);
    for (const l of ['leg0', 'leg1']) { fill(l, '#8d7a50'); line(l, 'rgba(50,38,20,.55)', 1.2, [0.5, 0], [0.5, 0.17]); line(l, 'rgba(50,38,20,.5)', 1.3, [0.60, 0.0], [0.70, 0.155]); line(l, 'rgba(50,38,20,.5)', 1.3, [0.86, 0.085], [0.95, 0.085]); line(l, 'rgba(50,38,20,.35)', 1, [0, 0.02], [0, 0.20]); line(l, 'rgba(50,38,20,.35)', 1, [1, 0.02], [1, 0.20]); blots(l, 60, '162,142,98', 14, 60, 0.3); blots(l, 40, '92,62,36', 8, 44, 0.32, 0.1, 0.7); blots(l, 16, '84,50,28', 14, 40, 0.5, 0.46, 0.60); for (const u of [0.25, 0.75]) line(l, 'rgba(50,38,20,.45)', 1.2, [u, 0.02], [u, 0.98]); line(l, 'rgba(50,38,20,.55)', 1.2, [0.70, 0.27], [0.70, 0.43], [0.90, 0.43], [0.90, 0.27]); line(l, 'rgba(50,38,20,.6)', 1.4, [0.692, 0.255], [0.692, 0.31], [0.908, 0.31], [0.908, 0.255], [0.692, 0.255]); line(l, 'rgba(50,38,20,.4)', 1, [0, 0.957], [1, 0.957]); }
    fill('sleeve', '#b39a68'); blots('sleeve', 30, '206,184,134', 14, 60, 0.35); blots('sleeve', 14, '120,92,54', 10, 40, 0.25); line('sleeve', 'rgba(70,54,30,.55)', 1.2, [0, 0.80], [1, 0.80]);
    // skin: sunburnt, darker on the forearms
    for (const n of ['arm', 'neck']) { fill(n, '#a86f49'); blots(n, 40, '150,84,56', 8, 40, 0.35); blots(n, 40, '196,142,102', 6, 26, 0.25); } blots('arm', 26, '90,52,30', 4, 18, 0.35);
    box('arm', (w, h) => { g.strokeStyle = 'rgba(70,44,26,.16)'; g.lineWidth = 0.7; for (let i = 0; i < 420; i++) { const x = R() * w, y = (0.42 + 0.5 * R()) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.3) * 6, y + 3 + R() * 5); g.stroke(); } });
    fill('head', '#ad744e'); blots('head', 50, '160,88,60', 10, 44, 0.30); blots('head', 40, '200,146,106', 6, 26, 0.25); face(g, box, R);
    fill('hat', '#8a7850'); blots('hat', 50, '156,138,96', 12, 60, 0.35); blots('hat', 40, '80,56,32', 8, 40, 0.35); box('hat', (w, h) => { g.fillStyle = '#4c3a22'; g.fillRect(0, h * 0.44, w, h * 0.105); g.fillStyle = 'rgba(50,36,18,.28)'; g.fillRect(0, h * 0.40, w, h * 0.04); }); for (const v of [0.625, 0.665, 0.705, 0.745]) line('hat', 'rgba(60,46,26,.35)', 1, [0, v], [1, v]);
    fill('boot', '#5a3a22'); blots('boot', 40, '122,84,52', 8, 34, 0.4); blots('boot', 40, '40,24,14', 6, 30, 0.45); box('boot', (w, h) => { g.fillStyle = 'rgba(34,20,12,.75)'; g.fillRect(w * 0.43, 0, w * 0.14, h * 0.60); }); for (let i = 0; i < 9; i++) { line('boot', '#a08c66', 2.2, [0.41, 0.14 + i * 0.05], [0.59, 0.165 + i * 0.05]); line('boot', '#a08c66', 2.2, [0.59, 0.14 + i * 0.05], [0.41, 0.165 + i * 0.05]); } line('boot', 'rgba(30,18,10,.8)', 1.8, [0.375, 0.1], [0.385, 0.62], [0.615, 0.62], [0.625, 0.1]); line('boot', 'rgba(30,18,10,.75)', 1.8, [0.18, 1], [0.18, 0.72], [0.82, 0.72], [0.82, 1]); line('boot', 'rgba(170,140,96,.55)', 1.2, [0, 0.975], [1, 0.975]);
    fill('sole', '#1d1813'); fill('glove', '#a07c48'); blots('glove', 40, '74,48,26', 6, 28, 0.45); blots('glove', 26, '190,156,104', 5, 20, 0.35); fill('belt', '#3e2a19'); blots('belt', 40, '96,66,40', 5, 24, 0.4); fill('plain', '#3a2a1a'); fill('metal', '#b7b1a2'); fill('strap', '#c9a227');
    { const [x, y, w, h] = REG.badge; g.save(); g.translate(x, y); g.fillStyle = '#b89f6c'; g.fillRect(-2, -2, w + 4, h + 4); badge(g, w, h); g.restore(); }
  }); C.flipY = false;
  const N = new Uint8Array(PIC * PIC * 4); for (let i = 0; i < N.length; i += 4) { N[i] = N[i + 1] = 128; N[i + 2] = N[i + 3] = 255; }
  for (const n in REG) { const [X, Y, W, D, Mu, Mv] = REG[n], px = Mu / W, py = Mv / D; if (!W) continue; for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const q = (a, b) => H[(Y + clamp(b, 0, D - 1)) * PIC + X + (a + W) % W], sx = (q(x + 1, y) - q(x - 1, y)) / (2 * px), sy = (q(x, y + 1) - q(x, y - 1)) / (2 * py), l = 1 / Math.hypot(sx, sy, 1), k = ((Y + y) * PIC + X + x) * 4; N[k] = 127.5 - 127.5 * sx * l; N[k + 1] = 127.5 - 127.5 * sy * l; N[k + 2] = 127.5 + 127.5 * l; } }
  const T = new THREE.DataTexture(N, PIC, PIC); T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.anisotropy = 4; T.needsUpdate = true; return [C, T];
}

/** Eyes, brows, beard and hair, painted on the front of the head. x and y in metres from between the ears. */
function face(g, box, R) {
  box('head', (w, h, a, b) => {
    const X = (x) => w / 2 + x * a, Y = (y) => (0.105 - y) * b, dot = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), rx * a, ry * b, 0, 0, 7); g.fill(); }, soft = (x, y, r, c, al) => { const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * a); q.addColorStop(0, `rgba(${c},${al})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(X(x - r), Y(y + r * a / b), 2 * r * a, 2 * r * a); };
    soft(0, 0.004, 0.022, '176,82,58', 0.55); for (const s of [1, -1]) { soft(s * 0.046, 0.014, 0.030, '172,84,60', 0.45); soft(s * 0.032, 0.040, 0.021, '70,38,24', 0.75); }
    // four days without a razor
    for (let i = 0; i < 5200; i++) { const x = (R() - 0.5) * 0.20, y = lerp(-0.075, 0.03, R()), ax = Math.abs(x), low = smooth(0.012, -0.012, y - 0.55 * smooth(0.035, 0.075, ax) * 0.075), lip = Math.abs(x) < 0.027 && y > -0.0335 && y < -0.0185; if (lip || R() > low * (y > -0.006 && ax < 0.02 ? 0 : 1)) continue; g.fillStyle = R() < 0.25 ? 'rgba(96,66,44,.55)' : 'rgba(44,29,20,.5)'; g.fillRect(X(x), Y(y), 1.1, 1.8); }
    g.fillStyle = 'rgba(50,33,22,.30)'; g.beginPath(); g.moveTo(X(-0.080), Y(0.028)); g.quadraticCurveTo(X(-0.062), Y(-0.008), X(-0.028), Y(-0.013)); g.lineTo(X(0.028), Y(-0.013)); g.quadraticCurveTo(X(0.062), Y(-0.008), X(0.080), Y(0.028)); g.lineTo(X(0.080), Y(-0.08)); g.lineTo(X(-0.080), Y(-0.08)); g.fill();
    dot(0, -0.0235, 0.024, 0.0040, '#8c4f3c'); dot(0, -0.0305, 0.021, 0.0045, '#99583f'); g.strokeStyle = '#3f1f16'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(-0.026), Y(-0.0275)); g.quadraticCurveTo(X(0), Y(-0.0250), X(0.026), Y(-0.0275)); g.stroke(); for (const s of [1, -1]) dot(s * 0.0075, -0.0052, 0.0036, 0.0019, 'rgba(48,20,14,.85)');
    for (const s of [1, -1]) {                                              // narrowed eyes
      dot(s * 0.0325, 0.0405, 0.0145, 0.0042, '#c9b9a4'); dot(s * 0.0325, 0.0408, 0.0052, 0.0050, '#3d4a4a'); dot(s * 0.0325, 0.0408, 0.0024, 0.0026, '#0c0a09'); dot(s * 0.0312, 0.0424, 0.0009, 0.0010, '#e8e4da');
      g.strokeStyle = '#2a1710'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X(s * 0.0175), Y(0.0385)); g.quadraticCurveTo(X(s * 0.031), Y(0.0480), X(s * 0.0480), Y(0.0390)); g.stroke(); g.strokeStyle = 'rgba(70,36,24,.8)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X(s * 0.0185), Y(0.0382)); g.quadraticCurveTo(X(s * 0.032), Y(0.0345), X(s * 0.0470), Y(0.0385)); g.stroke();
      g.strokeStyle = 'rgba(40,26,17,.62)'; g.lineWidth = 1.2; for (let i = 0; i < 70; i++) { const t = R(), x = lerp(0.012, 0.052, t), y = 0.0560 + 0.0065 * Math.sin(t * 2.6) + (R() - 0.5) * 0.0065; g.beginPath(); g.moveTo(X(s * x), Y(y)); g.lineTo(X(s * (x + 0.006)), Y(y + 0.0025 - 0.004 * t)); g.stroke(); }
    }
    // hair below the hat, cut short
    const hair = (x, y) => { const ax = Math.abs(x); return ax > 0.092 && y > lerp(0.022, -0.040, smooth(0.125, 0.20, ax)) || (ax > 0.080 && ax < 0.096 && y > -0.004); }; for (let i = 0; i < 26000; i++) { const x = (R() - 0.5) * 0.52, y = lerp(-0.07, 0.105, R()); if (!hair(x, y + (R() - 0.5) * 0.010)) continue; g.fillStyle = ['rgba(52,35,22,.85)', 'rgba(70,48,30,.8)', 'rgba(40,27,18,.85)'][(R() * 3) | 0]; g.fillRect(X(x), Y(y), 2.2, 4.5); }
  });
}

// ---------- arithmetic on [x, y, z]; a turn is its three columns ----------
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], off = (v, n) => add(v, n, -dot(v, n));
const go = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]], by = (A, B) => [go(A, B[0]), go(A, B[1]), go(A, B[2])], tr = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
/** a turn of a round the unit vector n */
const turn = (n, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = n; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };
/** the frame that points along d with its hinge along h */
const frame = (d, h) => { const D = unit(d), X = unit(off(h, D)); return [X, D, cross(X, D)]; };
const half = (A, B, t = 0.5) => { const Y = unit(mix(A[1], B[1], t)), X = unit(off(mix(A[0], B[0], t), Y)); return [X, Y, cross(X, Y)]; };
const euler = (yaw, pitch, roll) => by(turn([0, 1, 0], yaw), by(turn([1, 0, 0], pitch), turn([0, 0, 1], roll)));

/** A table of rows [t, values...], smooth between them. */
const prof = (T) => (t) => { let i = 1; while (i < T.length - 1 && t > T[i][0]) i++; const a = T[i - 1], b = T[i], p = T[i - 2] || a, q = T[i + 1] || b, w = b[0] - a[0], u = clamp((t - a[0]) / w, 0, 1), u2 = u * u, u3 = u2 * u; return a.slice(1).map((A, k) => { k++; const B = b[k], m = (B - p[k]) / (b[0] - p[0]) * w, n = (q[k] - A) / (q[0] - a[0]) * w; return (2 * u3 - 3 * u2 + 1) * A + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * B + (u3 - u2) * n; }); };
const pw = (x, n) => Math.sign(x) * Math.abs(x) ** (2 / n), hump = (x, y = 0) => Math.exp(-x * x - y * y), TAU = 2 * PI;
const HAND = (() => { const d = unit(sub(JOINT.grip, JOINT.hand)), b = unit(off([0, 0, 1], d)), p = cross(d, b); return { d, b, p, bar: add(add(JOINT.hand, d, 0.088), p, 0.026) }; })();      // of the left hand: along it, across it to the thumb, out of the palm, and the middle of what it holds

/** Shirt from the neck down: t | height, half width, depth in front and behind, middle, squareness. */
const trunk = prof([[0, 1.538, 0.058, 0.044, 0.050, -0.034, 2], [0.07, 1.527, 0.086, 0.056, 0.064, -0.032, 2], [0.14, 1.512, 0.121, 0.072, 0.082, -0.028, 2.1], [0.20, 1.496, 0.150, 0.087, 0.097, -0.023, 2.2], [0.26, 1.476, 0.174, 0.101, 0.110, -0.018, 2.3], [0.32, 1.436, 0.186, 0.114, 0.119, -0.014, 2.4], [0.40, 1.375, 0.187, 0.125, 0.123, -0.012, 2.4], [0.52, 1.285, 0.181, 0.126, 0.117, -0.010, 2.4], [0.65, 1.195, 0.168, 0.119, 0.105, -0.007, 2.3], [0.77, 1.122, 0.163, 0.116, 0.101, -0.004, 2.25], [0.86, 1.078, 0.168, 0.121, 0.107, -0.003, 2.2], [0.92, 1.062, 0.160, 0.112, 0.101, -0.003, 2.2], [1, 1.040, 0.146, 0.097, 0.090, -0.003, 2.2]]);
/** His body and his clothes as one skin: sheets laid round the bones, u round and v down, the creases pushed out of the cloth. */
function skin(H) {
  const G = { p: [], n: [], uv: [], k: [], si: [], sw: [], i: [] };
  const high = (reg, u, v) => { const [X, Y, W, D] = REG[reg]; return H[(Y + clamp(Math.round(v * D - 0.5), 0, D - 1)) * PIC + X + (Math.round(u * W - 0.5) + 2 * W) % W]; };
  const sheet = (reg, nu, nv, P, bind, kind, { side = 0, fold = 1, at = (a, t) => [a, t], flip = 0, seam = 0 } = {}) => {
    const b0 = G.p.length / 3, [X, Y, W, D] = REG[reg], e = 2e-3, out = flip ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, t = j / nv, p = P(a, t), t1 = clamp(t, 0.006, 0.994), [u, v] = at(a, t), n = mul(unit(cross(sub(P(a, t1 + e), P(a, t1 - e)), sub(P(seam && (a < 0.499 || a > 0.75) ? a : a + e, t1), P(seam && a > 0.499 && a <= 0.75 ? a : a - e, t1)))), out), q = add(p, n, fold * high(reg, u, v)), m = side ? -1 : 1;
      G.p.push(q[0] * m, q[1], q[2]); G.n.push(n[0] * m, n[1], n[2]); G.uv.push((X + 0.5 + clamp(u, 0, 1) * (W - 1)) / PIC, (Y + 0.5 + clamp(v, 0, 1) * (D - 1)) / PIC); G.k.push(...kind);
      const w = Object.entries(bind(p, a, t)).filter((x) => x[1] > 0.004).map(([k, x]) => [BONE[k] ?? BONE[k + side], x]).sort((x, y) => y[1] - x[1]).slice(0, 4), s = w.reduce((x, y) => x + y[1], 0); for (let k = 0; k < 4; k++) { G.si.push(w[k]?.[0] ?? 0); G.sw.push((w[k]?.[1] ?? 0) / s); }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (!!side !== !!flip) G.i.push(a, b, c, b, d, c); else G.i.push(a, c, b, b, c, d); }
  };
  const ring = (a) => { const o = TAU * (a - 0.5); return [Math.sin(o), Math.cos(o)]; }, CLOTH = [0.94, 0, 0], SKIN = [0.56, 0, 0], HIDE = [0.66, 0, 0.5], both = (f) => { f(0); f(1); };
  const oval = (a, w, f, b, n = 2) => { const [s, c] = ring(a); return [w * pw(s, n), (c > 0 ? f : b) * pw(c, n)]; };
  // ----- shirt -----
  const cloak = (a, t) => { const [y, w, f, b, z, n] = trunk(t), q = oval(a, w, f, b, n), c = ring(a)[1]; return [q[0], y - (c + 1) * 0.024 * smooth(0.34, 0, t) + 0.005 * smooth(0.74, 0.86, t) * smooth(0.95, 0.88, t) * Math.sin(a * 6 * TAU), z + q[1]]; };
  const cut = (a, t) => { const v = 0.235 * smooth(0.60, 0, TAU * Math.abs(a - 0.5)); return v + (1 - v) * t; };
  sheet('shirt', 40, 24, (a, t) => cloak(a, cut(a, t)), (p) => {
    const y = p[1], x = Math.abs(p[0]), s = p[0] > 0 ? 0 : 1, lo = smooth(1.11, 1.03, y), up = smooth(1.13, 1.28, y), k = 0.8 * smooth(0.06, 0.15, x) * smooth(1.38, 1.47, y), m = 0.42 * smooth(0.135, 0.185, x) * smooth(1.27, 1.40, y); return { hips: lo, waist: 1 - lo - up, chest: up * (1 - k) * (1 - m), ['clav' + s]: up * k * (1 - m), ['arm' + s]: up * m };
  }, CLOTH, { at: (a, t) => [a, cut(a, t)] });
  // an open collar that lies on the shoulders, longer at its points
  sheet('shirt', 26, 5, (a, t) => { const e = Math.abs(2 * a - 1), o = (2 * a - 1) * 2.62 + PI, q = o / TAU + 0.5, k = Math.min(1, t / 0.34), d = Math.max(0, (t - 0.34) / 0.66), s = Math.sin(o), c = Math.cos(o), pt = smooth(0.72, 1, e), root = [s * 0.062, 1.531 - 0.024 * (c + 1), -0.032 + c * 0.052], fold = add(root, [s * 0.004, 0.034 - 0.012 * pt, c * 0.004 - 0.004 * (1 - pt)]), m = cloak(q, 0.10 + 0.020 * smooth(0.5, 0, e) + 0.115 * pt), edge = add(m, [s * 0.007, 0.006, c * 0.009]); return t < 0.34 ? mix(root, fold, k) : add(mix(fold, edge, d), [s * 0.012, 0.010, c * 0.012], Math.sin(PI * d) * (1 - 0.5 * pt)); }, (p) => { const k = 0.6 * smooth(0.07, 0.14, Math.abs(p[0])); return { chest: 1 - k, ['clav' + (p[0] > 0 ? 0 : 1)]: k }; }, CLOTH, { fold: 0, at: (a, t) => [0.03 + a * 0.4, 0.40 + 0.10 * t] });
  const cap = prof([[-0.030, 0], [-0.027, 0.40], [-0.017, 0.72], [0.003, 0.91], [0.030, 1], [0.10, 1.01], [0.222, 1.07]]);
  both((side) => sheet('sleeve', 22, 10, (a, t) => { const s = lerp(-0.030, 0.222, t), D = unit(sub(JOINT.elbow, JOINT.arm)), X = unit(off([1, 0, 0], D)), o = ring(a), r = cap(s)[0]; return add(add(JOINT.arm, D, s + 0.010 * o[0] * smooth(0.1, 0.2, s)), add(mul(X, 0.0575 * r * o[0] - 0.003), [0, 0, 1], 0.0670 * r * o[1] - 0.004)); }, () => ({ arm: 1 }), CLOTH, { side }));
  // ----- arms, gloves -----
  both((side) => sheet('arm', 14, 13, (a, t) => { const s = t * 0.457 + 0.095, D = unit(sub(JOINT.elbow, JOINT.arm)), F = unit(sub(JOINT.hand, JOINT.elbow)), c = s < 0.295 ? add(JOINT.arm, D, s) : add(JOINT.elbow, F, s - 0.295), d = unit(mix(D, F, smooth(0.25, 0.34, s))), X = unit(off([1, 0, 0], d)), Z = cross(d, X), o = ring(a), [rx, rz] = armR(s); return add(add(c, X, rx * o[0]), Z, rz * o[1]); }, (p, a, t) => { const s = t * 0.457 + 0.095, u = smooth(0.285, 0.225, s), f = smooth(0.305, 0.365, s), h = 0.5 * smooth(0.50, 0.56, s); return { arm: u, elbow: 1 - u - f, fore: f * (1 - h), hand: f * h }; }, SKIN, { side, fold: 0.7 }));
  both((side) => {
    const { d, b, p } = HAND, W = JOINT.hand, at = (x, y, z) => add(add(add(W, d, x), b, y), p, z), F = unit(sub(JOINT.hand, JOINT.fore));
    // cuff, palm, four fingers and a thumb
    sheet('glove', 14, 3, (a, t) => { const o = ring(a), r = lerp(0.0400, 0.0335, smooth(0, 0.8, t)); return add(add(add(W, F, lerp(-0.052, 0.012, t)), b, r * o[1]), p, -r * 0.86 * o[0]); }, (q, a, t) => ({ fore: 1 - 0.8 * t, hand: 0.8 * t }), HIDE, { side, at: (a, t) => [a, 0.3 * t] });
    const palm = prof([[0, -0.012, 0.029, 0.0195], [0.18, 0.012, 0.0325, 0.0200], [0.45, 0.044, 0.0415, 0.0205], [0.75, 0.080, 0.0445, 0.0180], [0.92, 0.098, 0.0430, 0.0140], [1, 0.106, 0.030, 0.006]]); sheet('glove', 14, 7, (a, t) => { const o = ring(a), [x, w, h] = palm(t); return at(x, w * pw(o[1], 2.6), -h * pw(o[0], 2.6) + 0.004 * smooth(0.3, 0, t)); }, (q, a, t) => ({ hand: 1 - 0.55 * smooth(0.80, 1, t), grip: 0.55 * smooth(0.80, 1, t) }), HIDE, { side, at: (a, t) => [a, 0.34 + 0.4 * t] });
    for (let i = 0; i < 4; i++) { const y = 0.0325 - i * 0.0215, L = [0.080, 0.088, 0.083, 0.069][i], r0 = [0.0122, 0.0124, 0.0120, 0.0112][i]; sheet('glove', 7, 7, (a, t) => { const s = lerp(-0.016, L, t), e = clamp((L - s) / 0.012, 0, 1), r = r0 * (1 - 0.14 * t + 0.05 * hump((s - 0.040) / 0.008)) * Math.sqrt(1 - (1 - e) ** 2), o = ring(a); return at(0.0905 + s - 0.004 * Math.abs(i - 1.2), y + r * 0.94 * o[1], 0.0015 - r * o[0]); }, (q, a, t) => { const s = lerp(-0.016, L, t), g = smooth(-0.013, 0.008, s), k = smooth(0.030, 0.049, s); return { hand: 1 - g, grip: g * (1 - k), tips: g * k }; }, HIDE, { side, fold: 0.4, at: (a, t) => [(a + i) / 4, 0.55 + 0.45 * t] }); }
    const A = JOINT.thumb, D = unit(sub(JOINT.thumb2, JOINT.thumb)), X = unit(cross(D, p)), Z = cross(D, X); sheet('glove', 8, 7, (a, t) => { const s = lerp(-0.026, 0.078, t), e = clamp((0.078 - s) / 0.013, 0, 1), r = lerp(0.0185, 0.0128, smooth(0, 0.55, t)) * Math.sqrt(1 - (1 - e) ** 2), o = ring(a); return add(add(add(A, D, s), X, r * o[0]), Z, r * o[1]); }, (q, a, t) => { const s = lerp(-0.026, 0.078, t), g = smooth(-0.012, 0.012, s), k = smooth(0.034, 0.054, s); return { hand: 1 - g, thumb: g * (1 - k), thumb2: g * k }; }, HIDE, { side, fold: 0.4, at: (a, t) => [0.3 + 0.3 * a, 0.5 + 0.5 * t] });
  });
  // ----- trousers and belt -----
  const seat = prof([[-1.046, 0.156, 0.107, 0.100], [-1.003, 0.166, 0.110, 0.114], [-0.952, 0.177, 0.110, 0.129], [-0.905, 0.183, 0.107, 0.132], [-0.868, 0.185, 0.103, 0.125], [-0.830, 0.1845, 0.100, 0.112], [-0.7, 0.18, 0.09, 0.10]]);
  const leg = prof([[-1.046, 0.080, 0.090, 0.100, 0], [-0.905, 0.0935, 0.099, 0.110, 0], [-0.830, 0.0925, 0.0985, 0.104, 0], [-0.716, 0.0845, 0.0930, 0.0930, 0], [-0.603, 0.0760, 0.0850, 0.0800, 0], [-0.530, 0.0715, 0.0800, 0.0740, 0], [-0.452, 0.0695, 0.0715, 0.0790, 0], [-0.348, 0.0685, 0.0680, 0.0815, 0], [-0.234, 0.0655, 0.0665, 0.0730, 0.001], [-0.140, 0.0670, 0.0730, 0.0690, 0.004], [-0.083, 0.0700, 0.0820, 0.0700, 0.006], [-0.050, 0.0690, 0.0840, 0.0690, 0.007]]);
  both((side) => sheet('leg' + side, 24, 32, (a, t) => {
    const y = lerp(1.046, 0.050, t), [r, f, b, z] = leg(-y), [W, F, B] = seat(-Math.max(0.75, y)), o = ring(a), k = y > 0.53 ? (0.965 - y) / 0.435 : 1 + (0.53 - y) / 0.422, c = k < 1 ? mix(JOINT.thigh, JOINT.knee, Math.max(0, k)) : mix(JOINT.knee, JOINT.foot, Math.min(1.15, k - 1)), m = smooth(0.945, 0.800, y);
    const X = o[0] > 0 ? W * pw(o[0], 2.2) : 0, Z = (o[1] > 0 ? F : B) * (o[0] > 0 ? pw(o[1], 2.2) : o[1]) * (1 - (o[1] < 0 ? 0.09 * hump(X / 0.03) * smooth(1.0, 0.93, y) : 0)) - 0.004;
    return [lerp(X, c[0] + r * o[0], m), y + 0.024 * (o[1] + 0.1) * smooth(0.82, 1, t), lerp(Z, c[2] + z + (o[1] > 0 ? f : b) * o[1], m)];
  }, (p, a, t) => { const y = lerp(1.046, 0.050, t), x = Math.abs(p[0]), u = smooth(0.545, 0.635, y), s = smooth(0.515, 0.425, y), low = smooth(0.865, 0.785, y), h = lerp(0.85 * smooth(1.0, 0.82, y) * lerp(0.3, 1, smooth(0, 0.085, x)), 1, low), own = lerp(0.5 + 0.5 * smooth(0, 0.07, x), 1, low), f = 0.4 * smooth(0.13, 0.05, y); return { hips: u * (1 - h), ['thigh' + side]: u * h * own, ['thigh' + (1 - side)]: u * h * (1 - own), knee: 1 - u - s, shin: s * (1 - f), foot: s * f }; }, CLOTH, { side, seam: 1 }));
  sheet('belt', 30, 2, (a, t) => { const q = oval(a, 0.1625 - 0.002 * Math.abs(2 * t - 1), 0.1135, 0.1065, 2.2); return [q[0], lerp(1.061, 1.021, t), q[1]]; }, () => ({ hips: 1 }), [0.55, 0, 0], { fold: 0.4 });
  sheet('metal', 6, 3, (a, t) => [lerp(-0.024, 0.024, a), lerp(1.063, 1.019, t), 0.1155 + 0.005 * (1 - (2 * a - 1) ** 4) * (1 - (2 * t - 1) ** 4)], () => ({ hips: 1 }), [0.42, 1, 0.2], { fold: 0 });
  // ----- boots -----
  const boot = prof([[0, 0.285, -0.078, 0.042, 0.050], [0.18, 0.200, -0.073, 0.041, 0.047], [0.32, 0.150, -0.075, 0.053, 0.046], [0.43, 0.120, -0.079, 0.070, 0.0445], [0.54, 0.096, -0.082, 0.101, 0.0445], [0.64, 0.079, -0.084, 0.131, 0.0460], [0.74, 0.065, -0.0855, 0.160, 0.0480], [0.84, 0.052, -0.0865, 0.182, 0.0495], [0.93, 0.040, -0.087, 0.194, 0.0500], [1, 0.029, -0.0875, 0.199, 0.0500]]);
  const last = (a, zb, zf, w, n) => { const [s, c] = ring(a), z = lerp(zb, zf, (pw(c, n) + 1) / 2), k = lerp(0.76, 1, smooth(-0.03, 0.085, z)); return [JOINT.foot[0] + w * k * pw(s, n) - 0.007 * smooth(0.05, 0.2, z) + 0.004, z]; };
  const sole = prof([[0, 0.031, 0.0015], [0.25, 0.026, 0.0050], [0.5, 0.010, 0.0040], [0.75, 0.0005, 0.0010], [1, 0, -0.045]]), treads = (p) => { const f = smooth(0.155, 0.095, p[1]), k = f * smooth(0.080, 0.128, p[2]); return { shin: 1 - f, foot: f - k, toe: k }; };
  both((side) => { sheet('boot', 22, 13, (a, t) => { const [y, zb, zf, w] = boot(t), q = last(a, zb, zf, w, lerp(2, 2.35, t)); return [q[0], y + 0.004 * smooth(0.15, 0.20, q[1]) * smooth(0.7, 1, t), q[1]]; }, treads, HIDE, { side, at: (a, t) => [a, t * 0.94] });
    sheet('sole', 22, 4, (a, t) => { const [y, g] = sole(t), q = last(a, -0.088 - g, 0.200 + g, 0.051 + g * 0.95, 2.35); return [q[0], y + 0.004 * smooth(0.15, 0.20, q[1]), q[1]]; }, (p) => { const k = smooth(0.080, 0.128, p[2]); return { foot: 1 - k, toe: k }; }, [0.97, 0, 1], { side, fold: 0 }); });
  // ----- head -----
  const [, HY, HZ] = JOINT.head, half0 = prof([[-0.066, 0.043], [-0.055, 0.053], [-0.040, 0.0625], [-0.020, 0.0695], [0, 0.0740], [0.02, 0.0768], [0.05, 0.0770], [0.08, 0.0735], [0.106, 0.066]]), front = prof([[-0.066, 0.078], [-0.050, 0.087], [-0.030, 0.0895], [-0.010, 0.0890], [0.010, 0.0885], [0.035, 0.0885], [0.055, 0.0925], [0.080, 0.0880], [0.106, 0.078]]), back = prof([[-0.066, 0.056], [-0.050, 0.062], [-0.030, 0.073], [-0.010, 0.086], [0.02, 0.097], [0.05, 0.101], [0.08, 0.097], [0.106, 0.086]]);
  const wrap = (a) => { const s = 2 * a - 1; return PI * (0.46 * s + 0.54 * s * s * s); }, face = (a, t) => {
    const o = wrap(a), y = 0.105 - 0.17 * Math.min(1, t * 1.2), s = Math.sin(o), c = Math.cos(o), n = lerp(2.25, 2, smooth(0.2, -0.4, c)), x = Math.abs(0.0828 * o); let X = half0(y)[0] * pw(s, n), Z = (c > 0 ? front(y)[0] : back(y)[0]) * pw(c, n);
    const nose = lerp(0.003, 0.0215, smooth(0.047, 0.004, y)) * smooth(-0.0125, 0.001, y), wide = lerp(0.0065, 0.0125, smooth(0.045, 0.0, y));
    Z += nose * hump(x / wide) - 0.0085 * hump((x - 0.031) / 0.0145, (y - 0.0400) / 0.0105) + 0.0045 * hump((x - 0.024) / 0.022, (y - 0.0590) / 0.0075) + 0.0045 * hump((x - 0.050) / 0.018, (y - 0.018) / 0.014) - 0.0035 * hump((x - 0.044) / 0.015, (y + 0.018) / 0.015) + 0.0050 * hump(x / 0.024, (y + 0.0265) / 0.0110) - 0.0035 * hump(x / 0.019, (y + 0.0415) / 0.0055) + 0.0070 * hump(x / 0.020, (y + 0.0560) / 0.0110) + 0.0040 * hump((x - 0.0085) / 0.006, (y + 0.001) / 0.007);
    if (t * 1.2 > 1) { const k = (t * 1.2 - 1) / 0.2; X *= 1 - 0.45 * k; Z = lerp(Z, -0.028 + 0.034 * c, k); return [X, HY + y - 0.006 * Math.sin(PI * k) + 0.012 * k * (1 - c) / 2, HZ + Z]; } return [X, HY + y, HZ + Z];
  };
  sheet('head', 40, 26, face, () => ({ head: 1 }), SKIN, { fold: 1, at: (a, t) => [0.5 + wrap(a) / TAU, Math.min(1, t * 1.2)] });
  both((side) => sheet('head', 8, 6, (a, t) => { const o = PI * t, s = Math.sin(o), q = ring(a); return [0.0755 + 0.010 * s * Math.max(0, q[0]) - 0.004 * s * Math.max(0, -q[0]) + 0.006 * s * smooth(0.2, -1, q[1]), HY + 0.010 + 0.028 * Math.cos(o) + 0.002 * s, HZ - 0.010 + 0.0165 * s * q[1] - 0.005 * Math.cos(o)]; }, () => ({ head: 1 }), SKIN, { side, fold: 0, at: (a, t) => [0.5 + 0.035 * a, 0.62 + 0.05 * t] }));
  sheet('neck', 20, 9, (a, t) => { const k = Math.min(1, t / 0.6), q = oval(a, lerp(0.056, 0.063, k), lerp(0.050, 0.056, k), lerp(0.056, 0.064, k), 2), p = [q[0], lerp(1.622, 1.512, k), lerp(-0.024, -0.034, k) + q[1]], c = cloak(a, 0.06 + 0.24 * (t - 0.6) / 0.4), o = ring(a); return t < 0.6 ? p : mix(p, add(c, [o[0], 0.6, o[1]], -0.008), smooth(0.6, 0.8, t)); }, (p, a, t) => { const h = smooth(0.45, 0, t), c = smooth(0.4, 0.75, t); return { head: h, neck: 1 - h - c, chest: c }; }, SKIN, { fold: 0.6 });
  // ----- hat: creased crown, dark band, a brim gone soft with rain -----
  const hat = prof([[0, 0.088, 0.02, 0], [0.07, 0.089, 0.42, 0], [0.15, 0.084, 0.76, 0], [0.22, 0.070, 0.915, 0], [0.31, 0.044, 0.98, 0], [0.42, 0.015, 1.0, 0], [0.54, -0.002, 1.015, 0.001], [0.60, -0.005, 1.02, 0.008], [0.74, -0.009, 1.02, 0.026], [0.88, -0.014, 1.02, 0.047], [1, -0.019, 1.02, 0.066]]), top = (a, t, low) => {
    const [y, r, w] = hat(t), o = TAU * (a - 0.5), s = Math.sin(o), c = Math.cos(o), b = (Math.max(0, w) / 0.066) ** 1.4, d = smooth(0.30, 0, t), x = (0.0855 * r + w * 0.95) * s, z = (0.1050 * r + w) * c; return [x, HY + 0.074 + y - low + b * (0.012 * Math.cos(2 * o + 0.35) * -1 + 0.005 * Math.sin(3 * o + 1.1) + 0.004 * Math.sin(5 * o)) - d * 0.014 * hump(x / 0.022, z / 0.075) + z * 0.055 * -1, HZ - 0.002 + z]; };
  sheet('hat', 34, 14, (a, t) => top(a, t, 0), () => ({ head: 1 }), CLOTH, {}); sheet('hat', 34, 3, (a, t) => top(a, lerp(1, 0.52, t), 0.0045 * smooth(0, 0.2, t)), () => ({ head: 1 }), CLOTH, { fold: 0, at: (a, t) => [a, lerp(1, 0.6, t)] });
  // the badge over his left pocket
  sheet('badge', 5, 3, (a, t) => { const x = lerp(0.056, 0.122, a), k = lerp(0.292, 0.348, t), [y, w, f, , z, n] = trunk(k); return [x, y - 0.0015, z + f * (1 - Math.min(0.99, x / w) ** n) ** (1 / n) + 0.0060]; }, () => ({ chest: 1 }), CLOTH, { fold: 0 });
  const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', G.p, 3); f('normal', G.n, 3); f('uv', G.uv, 2); f('kind', G.k, 3); f('skinWeight', G.sw, 4); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(G.si, 4)); g.setIndex(G.i); return g;
}
const armR = (s) => { const T = [[0.09, 0.0440, 0.0480], [0.17, 0.0450, 0.0490], [0.25, 0.0405, 0.0425], [0.295, 0.0385, 0.0410], [0.345, 0.0420, 0.0430], [0.42, 0.0365, 0.0365], [0.50, 0.0265, 0.0300], [0.56, 0.0240, 0.0290]]; armR.f ||= prof(T); return armR.f(s); };

// ---------- the numbers of one posture, all of them safe to blend from frame to frame ----------
const FOOT = 16, ARM = 32, N_BODY = 50;       // x y z yaw | hips: side up fwd yaw pitch roll | chest: yaw pitch roll | head: yaw pitch roll | feet: x y z yaw pitch roll, roll over heel (+) or ball (-), bend of the toes | hands: what they hold x y z, its line to the thumb x y z, fist, wrist, elbow out
const SOLE = { ankle: [0, JOINT.foot[1], 0], heel: [0, 0, -0.068], ball: [0.003, 0.036, 0.130] }, REACH = [(LEN.thigh + LEN.shin) * 0.9965, (LEN.arm + LEN.fore) * 0.9965];
const mirror = (v) => [-v[0], v[1], v[2]], J = (n, s) => (s ? mirror(JOINT[n]) : JOINT[n]), D0 = [0, 1].map((s) => { const m = s ? mirror : (v) => v, d = m(HAND.d), b = m(HAND.b); return { hand: tr([d, b, cross(d, b)]), bar: sub(m(HAND.bar), J('hand', s)), d, b, arm: tr(frame(sub(J('elbow', s), J('arm', s)), [-1, 0, 0])), fore: tr(frame(sub(J('hand', s), J('elbow', s)), [-1, 0, 0])), thigh: tr(frame(sub(J('knee', s), J('thigh', s)), [1, 0, 0])), shin: tr(frame(sub(J('foot', s), J('knee', s)), [1, 0, 0])) }; });

export class Figure {
  constructor() {
    const H = creases(), [map, normalMap] = pictures(H), M = this.mat = new THREE.MeshStandardMaterial({ map, normalMap, side: THREE.DoubleSide, roughness: 1, metalness: 1, normalScale: new THREE.Vector2(0.9, 0.9) }), U = this.U = { uFresh: { value: 0.12 }, uDry: { value: 0.5 }, uWet: { value: 0.3 }, uCap: { value: Array.from({ length: 22 }, () => new THREE.Vector4()) } };
    M.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 kind; varying vec3 vKind, vBP, vPP, vPN;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvKind = kind; vBP = position; vPP = transformed; vPN = objectNormal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKind, vBP, vPP, vPN; uniform float uFresh, uDry, uWet; uniform vec4 uCap[22]; float mud, damp;' + NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float a1 = mn(vBP*11.0), a2 = mn(vBP*37.0+3.0), a3 = mn(vBP*vec3(90.,22.,90.)), y = vBP.y + (a1-.5)*.17 + (a2-.5)*.08, cloth = step(.9, vKind.x)*step(vKind.z, .1);
          float fresh = smoothstep(uFresh+.035, uFresh-.055, y), dry = uDry*(smoothstep(uFresh+.40, uFresh, y)*(.45+.55*smoothstep(.25,.6,a2*.6+a3*.4)) + .8*smoothstep(.60,.70,a2*.55+a1*.45)*smoothstep(1.15,.25,vBP.y));
          vec2 kn = vec2(length(vec2(abs(vBP.x)-.096, (vBP.y-.515)*.8)), vBP.z); dry = max(dry, uDry*.75*smoothstep(.10,.03,kn.x+(a1-.5)*.07)*smoothstep(.02,.05,kn.y));       // he has been on his knees
          dry = max(dry, vKind.z*uDry*.9*smoothstep(.38,.62,a1*.5+a2*.5)); dry = max(dry, uDry*.55*smoothstep(.60,.68,a2*.5+a1*.5)*step(.24,abs(vBP.x)));
          mud = clamp(max(fresh, dry), 0., 1.); damp = cloth*step(1.0,vBP.y)*(.75*smoothstep(.55,.1,length(vec2(vBP.x/.11,(vBP.y-1.36)/.17))+(a1-.5)*.5) + .8*smoothstep(.10,.02,length(vec2(abs(vBP.x)-.175,(vBP.y-1.37)*.7))+(a1-.5)*.05));
          damp = clamp(max(damp, uWet*uWet*(.55+.45*a1)*smoothstep(-.4,.9,vPN.y+a2*.5)) , 0., 1.); diffuseColor.rgb *= mix(1., .60, damp*(1.-mud));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.40,.225,.130)*(.8+.4*a2)*mix(1.,.6,uWet*uWet), vec3(.120,.050,.024)*(.8+.5*a2), smoothstep(.25,.75,fresh)), mud*.94);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(vKind.x, .62, damp*.6), mix(.96, .34+.2*a2, smoothstep(.3,.9,fresh)), mud);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKind.y*(1.-mud);')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          float occ = 1.; vec3 pn = normalize(vPN)*(gl_FrontFacing ? 1. : -1.);
          for (int i = 0; i < 11; i++) { vec3 a = uCap[2*i].xyz, ba = uCap[2*i+1].xyz-a, pa = vPP-a, d = ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)-pa; float l = max(length(d), 1e-3), q = min(1., uCap[2*i].w/l); occ *= 1.-clamp(dot(pn,d)/l,0.,1.)*q*q; }
          occ *= gl_FrontFacing ? 1. : .5; occ *= mix(1., .45, step(length(vBP.xz-vec2(0.,-.01)), .135)*smoothstep(1.60,1.715,vBP.y)*step(vBP.y,1.722)*step(vKind.x,.9));      // under the brim
          reflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occ*occ;`); };
    this.skel = new THREE.Skeleton(BONES.map(() => new THREE.Bone()), BONES.map(() => new THREE.Matrix4())); this.skel.update = () => {};      // the bones are written straight into its numbers
    this.mesh = new THREE.SkinnedMesh(skin(H), M); this.mesh.bindMode = THREE.DetachedBindMode; this.mesh.bind(this.skel, new THREE.Matrix4()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.at = {};
  }

  /** Bones from the numbers: feet and hands stay where they are told, the rest gives way. */
  pose(P) {
    const A = this.at, O = this.mesh.position; O.set(P[0], P[1], P[2]); const root = turn([0, 1, 0], P[3]), rel = (i) => [P[i] - O.x, P[i + 1] - O.y, P[i + 2] - O.z], m = this.skel.boneMatrices;
    const bone = (n, R, p) => { const i = BONE[n] * 16, j = JOINT[n] || J(n.slice(0, -1), +n.slice(-1)), q = sub(p, go(R, j)); for (let c = 0; c < 3; c++) { m[i + c * 4] = R[c][0]; m[i + c * 4 + 1] = R[c][1]; m[i + c * 4 + 2] = R[c][2]; m[i + c * 4 + 3] = 0; } m[i + 12] = q[0]; m[i + 13] = q[1]; m[i + 14] = q[2]; m[i + 15] = 1; A[n] = p; };
    const pel = by(root, euler(P[7], P[8], P[9])), chest = by(root, euler(P[10], P[11], P[12])), head = by(root, euler(P[13], P[14], P[15])), waist = half(pel, chest), hips = go(root, [P[4], P[5], P[6]]);
    // feet first: a leg that is too short lifts its heel, and if that is not enough the hips come down
    const feet = [0, 1].map((s) => { const i = FOOT + s * 8, flat = euler(P[i + 3], P[i + 4], P[i + 5]), base = rel(i), F = { rho: P[i + 6], toe: P[i + 7], flat }; F.put = (rho) => { const c = rho > 0 ? SOLE.heel : [s ? -SOLE.ball[0] : SOLE.ball[0], SOLE.ball[1], SOLE.ball[2]], R = by(flat, turn([1, 0, 0], -rho)); F.rho = rho; F.R = R; F.ankle = add(add(base, go(flat, c)), go(R, sub(SOLE.ankle, c))); }; F.put(F.rho); return F; });
    let low = 0; const hip = (s) => add(hips, go(pel, sub(J('thigh', s), JOINT.hips)));
    feet.forEach((F, s) => { const h = hip(s), want = F.rho; for (let k = 0; k < 14 && F.rho < 0.02 && F.rho > -1.1 && len(sub(F.ankle, h)) > REACH[0]; k++) F.put(F.rho - 0.045); if (F.rho < want) F.toe += want - F.rho; const d = sub(F.ankle, h), r2 = REACH[0] ** 2 - d[0] ** 2 - d[2] ** 2, y = r2 > 0 ? Math.sqrt(r2) : 0.05; low = Math.max(low, h[1] - F.ankle[1] - y); });
    hips[1] -= low; A.low = low; feet.forEach((F, s) => { const h = hip(s), d = sub(F.ankle, h), l = len(d); if (l > REACH[0]) F.ankle = add(h, d, REACH[0] / l); });      // still too far off, as in a fall or when he turns back at a run: then the foot comes along
    bone('hips', pel, hips); const w = add(hips, go(pel, sub(JOINT.waist, JOINT.hips))); bone('waist', waist, w); const c = add(w, go(waist, sub(JOINT.chest, JOINT.waist))); bone('chest', chest, c);
    const nk = add(c, go(chest, sub(JOINT.neck, JOINT.chest))), nR = half(chest, head, 0.45); bone('neck', nR, nk); bone('head', head, add(nk, go(nR, sub(JOINT.head, JOINT.neck))));
    for (const s of [0, 1]) {
      const F = feet[s], h = hip(s), K = this.two(h, F.ankle, LEN.thigh, LEN.shin, cross(sub(F.ankle, h), go(half(pel, F.flat), [1, 0, s ? 0.10 : -0.10]))), T = by(K.A, D0[s].thigh), Q = by(K.B, D0[s].shin);
      bone('thigh' + s, T, h); bone('knee' + s, this.fat(T, Q, K.bend), add(K.mid, K.pole, 0.012 * Math.sin(K.bend / 2))); bone('shin' + s, Q, K.mid); bone('foot' + s, F.R, F.ankle); bone('toe' + s, by(F.R, turn([1, 0, 0], -F.toe)), add(F.ankle, go(F.R, sub(J('toe', s), J('foot', s))))); A['bend' + s] = K.bend;
      // arm: the collar bone gives a little, then two bones, then the wrist turns the hand round what it holds
      const i = ARM + s * 9, bar = rel(i), B = unit([P[i + 3], P[i + 4], P[i + 5]]), out = s ? -1 : 1, D = D0[s], cj = add(c, go(chest, sub(J('clav', s), JOINT.chest))), arm0 = sub(J('arm', s), J('clav', s)), S0 = add(cj, go(chest, arm0)), to = go(tr(chest), sub(bar, S0)), l = len(to), up = clamp(to[1] / 0.6, -0.4, 1), far = smooth(0.40, 0.68, l);
      const cR = by(chest, by(turn([0, 0, 1], out * (0.52 * smooth(-0.05, 0.95, up) - 0.03)), turn([0, 1, 0], -out * 0.32 * far * clamp(to[2] / 0.5, -0.4, 1)))), S1 = add(cj, go(cR, arm0)); let Fd = unit(off(sub(bar, S1), B)), E, R;
      for (let k = 0; k < 3; k++) { R = by([Fd, B, cross(Fd, B)], D.hand); const wrist = sub(bar, go(R, D.bar)); const u = unit(sub(wrist, S1)), hint = add(add(cross(chest[0], u), chest[0], out * (0.55 + P[i + 8])), add(mul(chest[1], -0.30), chest[2], -0.15)); E = this.two(S1, wrist, LEN.arm, LEN.fore, hint); if (k < 2) Fd = go(turn(B, P[i + 7]), unit(off(unit(sub(E.end, E.mid)), B))); }
      const AR = by(E.A, D.arm), FR = by(E.B, D.fore), wr = E.end, tb = go(tr(FR), go(R, D.b)), z = Math.atan2(dot(cross(D.b, tb), D.d), dot(D.b, tb));      // how far the hand is turned about the forearm
      const F2 = by(FR, turn(unit(sub(J('hand', s), J('fore', s))), z * 0.5)); bone('clav' + s, cR, cj); bone('arm' + s, AR, S1); bone('elbow' + s, this.fat(AR, F2, E.bend), add(E.mid, E.pole, 0.006 * Math.sin(E.bend / 2))); bone('fore' + s, F2, E.mid); bone('hand' + s, R, wr);
      const f = P[i + 6], ax = s ? D.b : mul(D.b, -1), g1 = by(R, turn(ax, 0.16 + 1.30 * f)), kn = add(wr, go(R, sub(J('grip', s), J('hand', s)))), g2 = by(g1, turn(ax, 0.20 + 1.45 * f)); bone('grip' + s, g1, kn); bone('tips' + s, g2, add(kn, go(g1, sub(J('tips', s), J('grip', s)))));
      const t0 = add(wr, go(R, sub(J('thumb', s), J('hand', s)))), t1 = by(R, by(turn(mul(D.d, out), 0.15 + 0.75 * f), turn(ax, 0.35 * f))), t2 = by(t1, turn(ax, 0.15 + 0.75 * f)); bone('thumb' + s, t1, t0); bone('thumb2' + s, t2, add(t0, go(t1, sub(J('thumb2', s), J('thumb', s)))));
      A['bar' + s] = add(wr, go(R, D.bar)); A['flex' + s] = E.bend; A['pole' + s] = E.pole; A['kpole' + s] = K.pole; A['heel' + s] = F.rho;
    }
    this.skel.boneTexture && (this.skel.boneTexture.needsUpdate = true); const C = this.U.uCap.value, cap = (i, a, b, r) => { C[2 * i].set(a[0], a[1], a[2], r); C[2 * i + 1].set(b[0], b[1], b[2], 0); };
    cap(0, add(hips, pel[1], -0.03), add(hips, pel[1], 0.12), 0.125); cap(1, add(c, chest[1], -0.02), add(c, chest[1], 0.15), 0.125); cap(2, A.head, add(A.head, head[1], 0.09), 0.085); for (const s of [0, 1]) { cap(3 + s * 4, A['arm' + s], A['elbow' + s], 0.050); cap(4 + s * 4, A['fore' + s], A['bar' + s], 0.040); cap(5 + s * 4, A['thigh' + s], A['knee' + s], 0.082); cap(6 + s * 4, A['shin' + s], A['foot' + s], 0.066); }
  }
  /** Two bones from a to e, bent towards the pole. */
  two(a, e, l1, l2, pole) {
    const v = sub(e, a), d0 = len(v), d = clamp(d0, Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.9985), u = unit(v), p = unit(off(pole, u)), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), mid = add(add(a, u, x), p, h), end = add(a, u, d), hinge = cross(p, u); return { mid, end, pole: p, bend: PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)), A: frame(sub(mid, a), hinge), B: frame(sub(end, mid), hinge), miss: d0 - d };
  }
  /** Half way round a bent joint, and thicker there, or cloth and skin pinch flat. */
  fat(A, B, bend) { const R = half(A, B), k = Math.min(1.45, 1 / Math.cos(Math.min(1.35, bend) / 2)); return [R[0], R[1], mul(R[2], k)]; }
}

// ---------- how he gets about ----------
const PACE = 1.2;                            // how hurried the work is: the plan is made at a natural pace and played this much quicker
const DT = 1 / 60, ease = (t) => t * t * (3 - 2 * t), wrap = (a) => (((a % TAU) + 3 * PI) % TAU) - PI, UP = [0, 1, 0];
const PLANK = N_BODY, HOOK = N_BODY + 20, STROP = N_BODY + 24, SEAT = N_BODY + 25, NEAR = N_BODY + 26, HELD = N_BODY + 27, PERCH = N_BODY + 28, FLANK = N_BODY + 29, ROW = N_BODY + 30;      // two ladders (held edge, along, across, 1 in his hands 2 on its own) | hook x y z, lines | strop: -1 over his shoulder, 0..6.3 how far round the tree it is laid with its end in his right hand, 7 tied, 10.. the same with nobody holding it | in his seat 0..1 | how far he belongs to the truck | the hand that has the hook, 1 left 2 right | how far he has climbed out on to her wing 0..1 | on which side of her, 1 left -1 right
/** A spring that never overshoots: one tick of it. */
const settle = (o, k, to, w) => { const v = o.v[k] || 0, x = o[k] - to, e = Math.exp(-w * DT), c = v + w * x; o[k] = to + (x + c * DT) * e; o.v[k] = (v - w * c * DT) * e; };
/** Something that can be sent elsewhere at any moment: the old movement fades out under the new one, so nothing jerks. */
class Track {
  constructor(get, mix) { this.mix = mix; this.set(get); }
  set(get) { this.on = [{ get, s: 1, T: 1 }]; this.v = get(); return this; }
  to(get, T = 0.4, via) { const a = this.at(), b = get(); this.on.push({ get, s: 0, T, via, e: b.E && dot(a.f, b.f) < 0 ? -1 : 1 }); return this; }                // via: how far out of the straight way it swings. e: a ladder looks the same from either end, so it goes the shorter way round
  at(q = 1) { const L = this.on; let v = L[0].get(); if (L[0].e < 0) v = { ...v, f: mul(v.f, -1) }; for (let k = 1; k < L.length; k++) { const l = L[k], t = ease(Math.min(1, l.s * q)); v = this.mix(v, l.get(), t, l.e); if (l.via) { const k = v.E ? 'E' : 'p'; v[k] = add(v[k], l.via(), 4 * t * (1 - t)); } } return v; }
  tick() { const L = this.on; for (const l of L) l.s = Math.min(1, l.s + DT / l.T); let i = L.length - 1; while (i && L[i].s < 1) i--; if (i) L.splice(0, i); const v = this.look(1); if (v.p) this.d = mul(sub(v.p, this.v.p), 1 / DT); return (this.v = v); }
  look(q) { const v = this.at(q); if (v.E && dot(v.f, this.v.f) < 0) v.f = mul(v.f, -1); return v; }
}
/** o: his shoulder. A hand on its way swings round it, not through it. */
const mixHand = (a, b, t, o) => ({ p: b.s ? mix(a.p, b.p, t) : swung(a.p, b.p, t, o), b: unit(mix(a.b, b.b, t)), f: lerp(a.f, b.f, b.f > a.f ? smooth(0.7, 1, t) : smooth(0, 0.35, t)) * (b.s ? 1 : 1 - 0.75 * Math.min(1, len(sub(a.p, b.p)) * 7) * smooth(0, 0.2, t) * smooth(1, 0.8, t)), s: b.s, w: lerp(a.w, b.w, t), e: lerp(a.e, b.e, t), k: lerp(a.k, b.k, t) });
const swung = (a, b, t, o) => { const r = sub(mix(a, b, t), o), d = len(r); return add(o, r, clamp(Math.min(0.36, lerp(len(sub(a, o)), len(sub(b, o)), t)) / d, 1, 2.5)); };
const mixPlank = (a, b, t, e) => { const f = unit(mix(a.f, mul(b.f, e), t)); return { E: mix(a.E, b.E, t), f, w: unit(off(mix(a.w, b.w, t), f)) }; };

const mixHook = (a, b, t) => ({ p: mix(a.p, b.p, t) });

/** A line to walk: corners rounded off, measured along its length. */
class Path {
  constructor(P) {
    const Q = [P[0]], n = P.length; for (let i = 1; i < n - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], p = Math.hypot(b[0] - a[0], b[1] - a[1]), q = Math.hypot(c[0] - b[0], c[1] - b[1]), t = Math.min(0.6, p * 0.48, q * 0.48); if (t < 0.02) continue; for (let k = 0; k <= 8; k++) { const u = k / 8; Q.push([0, 1].map((j) => (1 - u) ** 2 * (b[j] + (a[j] - b[j]) / p * t) + 2 * u * (1 - u) * b[j] + u * u * (b[j] + (c[j] - b[j]) / q * t))); } }
    Q.push(P[n - 1]); this.p = [Q[0]]; this.s = [0]; for (const q of Q.slice(1)) { const o = this.p.at(-1), d = Math.hypot(q[0] - o[0], q[1] - o[1]); if (d > 1e-4) { this.p.push(q); this.s.push(this.s.at(-1) + d); } } this.L = this.s.at(-1);
  }
  at(s) { const { p, s: d } = this; if (p.length < 2) return p[0]; let i = 1; while (i < p.length - 1 && s > d[i]) i++; const t = (s - d[i - 1]) / (d[i] - d[i - 1]); return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)]; }
  yaw(s) { const a = this.at(clamp(s - 0.12, 0, this.L)), b = this.at(clamp(s + 0.12, 0, this.L)); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
}
/** Smooth through [time, value] nodes without running back, from speed v0 to rest. */
function glide(N, v0 = 0) {
  const n = N.length, d = N.slice(1).map((q, i) => (q[1] - N[i][1]) / Math.max(1e-6, q[0] - N[i][0])), m = N.map((_, i) => (i === 0 ? v0 : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
  return (t) => { let i = 1; while (i < n - 1 && t > N[i][0]) i++; const w = N[i][0] - N[i - 1][0], u = clamp((t - N[i - 1][0]) / w, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * N[i - 1][1] + (u3 - 2 * u2 + u) * m[i - 1] * w + (3 * u2 - 2 * u3) * N[i][1] + (u3 - u2) * m[i] * w; };
}
const beat = prof([[0.6, 0.60], [1.2, 0.54], [1.6, 0.49], [2.0, 0.44], [2.5, 0.385], [3.2, 0.355], [4, 0.34]]);                   // seconds a step at so many metres a second
const ROLL = [prof([[0, 1, 0], [0.16, 1.10, 0], [0.55, 0.22, 0.05], [0.85, 0, 0.95], [1, 0, 1]]), prof([[0, 1, 0], [0.24, 1.35, 0], [0.55, 0.75, 0], [0.88, 0, 0.8], [1, 0, 1]])];      // how a foot turns in the air, walking and running: share of the push-off, share of the landing

/** How the slope changes a step. g: metres up for each metre along, a: the same as an angle. Uphill he shortens his step, slows down, leans into the hill, puts the whole boot down at once and pushes off hard; downhill short steps, knees bent, his weight behind. pace, len: share of what they are on the flat. By trying, against how people hurry up a bank. */
const slope = (g) => (g > 0 ? { pace: 1 / (1 + 1.9 * g + 3.6 * g * g), len: 1 - 0.40 * Math.min(g, 0.5) } : { pace: 1 / (1 - 0.8 * g + 6 * g * g), len: 1 + 0.86 * Math.max(g, -0.36) });

export class Crew {
  constructor({ scene, world, truck, ned, model, fx, trees, S, foot, look, noise }) {
    Object.assign(this, { scene, world, truck, ned, model, fx, S, foot, look, noise, o: {} }); this.fig = new Figure(); this.mat = this.fig.mat; scene.add(this.fig.mesh); this.fins = trees.filter((t) => t.but);
    this.planks = [0, 1].map(() => { const m = fx.ladder.clone(); m.visible = m.matrixAutoUpdate = false; scene.add(m); return m; });
    this.iron = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.010, 6, 14, 4.4), fx.steel); const eye = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.008, 5, 10), fx.steel); eye.position.y = 0.055; eye.rotation.y = PI / 2; this.iron.add(eye);
    const front = [], rear = []; for (let i = 0; i <= 11; i++) { const y = lerp(1.518, 1.100, i / 11), t = lerp(0.10, 0.80, (1.518 - y) / 0.418), [, w, f, b, z] = trunk(t), x = clamp((1.365 - y) / 1.55, -w * 0.97, w * 0.97), k = Math.sqrt(1 - (x / w) ** 2); front.push(V(x * 1.06, y, z + (f + 0.014) * k)); rear.unshift(V(x * 1.06, y, z - (b + 0.014) * k)); }
    this.sash = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...front, ...rear], true), 56, 0.018, 5, true), fx.web); this.sash.matrixAutoUpdate = false; this.sash.castShadow = this.iron.castShadow = true; scene.add(this.sash, this.iron);
    this.strand = fx.tube(8, 0.026); this.strand.material = fx.web; this.strand.castShadow = true;
    for (const k of ['row', 'was', 'out', 'show']) this[k] = new Float32Array(ROW); this.boneIndex = BONE; this.board(model); this.reset();
  }
  /** Another truck for the crew. */
  board(model) { this.model = model; if (!model.gate) this.hinge(); this.gate = model.gate; this.fx.metal(model.ladders[0], this.planks); }
  /** His door, cut out of the body so that it can swing. lean: above the waist the front edge of a Defender's runs back along the windscreen; what stands ahead of it, the post, the hoop and the lamp on that, is not the door. His mirror is bolted to it. */
  hinge() {
    const { shell, S, pieces } = this.model, lean = S.kind === '110' || S.kind === '90' ? 0.483 : 0, [out, y0, y1, w = 0, long = 0] = S.door, sill = S.sill && lin(S.sill.map(([a, h]) => [a, h + S.hub])), low = (z) => (sill ? sill(S.zF - z) : y0 - 0.004), D = this.model.gate = new THREE.Group(), H = [-out, 0, 0.638 + S.fore], e = 0.004, z0 = S.fore - 0.2265 - long + w - 0.002 * !!w, z1 = S.fore + 0.6385 + w;
    for (const m of [...shell.children]) {
      if (!m.isMesh || !m.geometry.index) continue; const g = m.geometry, p = g.attributes.position, I = g.index.array, a = [], b = [], who = lean && OWNER.get(p), his = (i) => (who && pieces[who[i] - 1]?.id === 'mirrorR') || (p.getX(i) < -0.65 && p.getZ(i) > z0 - e && p.getZ(i) < z1 + e - lean * Math.max(0, p.getY(i) - S.hub - 0.868) && p.getY(i) > low(p.getZ(i)) && p.getY(i) < y1 + e);
      for (let i = 0; i < I.length; i += 3) (his(I[i]) && his(I[i + 1]) && his(I[i + 2]) ? b : a).push(I[i], I[i + 1], I[i + 2]); if (!b.length) continue;
      const cut = (q) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(q); return n; }, d = m.clone(); d.geometry = cut(b); d.position.set(-H[0], 0, -H[2]); m.geometry = cut(a); D.add(d);
    }
    D.position.set(...H); shell.add(D);
  }
  /** In his seat, nothing in hand. */
  reset() {
    this.t = this.acc = 0; this.jobs = []; this.rows = this.plan = this.job = this.walk = this.kick = this.hook = this.last = null; this.events = []; this.load = []; this.strop = this.h = this.pull = this.lean = 0; this.least = 0.345; this.one = false; this.bias = this.nod = 0; this.aim = null; this.seat = 1; this.perch = 0; this.flank = -1; this.truck.man = null; this.g = { a: 0, c: 0, s: 0, run: 0, v: 0, acc: 0 }; this.view = { a: 0, up: 0, x: 0, z: 0, s: 1 };
    this.m = { x: 0, y: 0, z: 0, yaw: 0, hill: 0, v: {}, foot: [] }; this.b = { side: 0, up: 0.966, fwd: 0, hp: 0.02, cy: 0, cp: 0.05, cr: 0, ny: 0, np: 0.1, pull: 0, tip: 0, low: 0, v: {} }; this.dip = 0.13; this.stand(this.spot(...this.step)); this.stride();
    this.sh = [0, 1].map((s) => this.me(s ? -0.18 : 0.18, 1.44, 0)); this.hands = [0, 1].map((s) => new Track(this.swing(s), (a, b, t) => mixHand(a, b, t, this.sh[s]))); this.fill(); this.was.set(this.row); this.out.set(this.row); this.draw();
  }

  // ---------- on the first page ----------
  /** Stands beside the rear wheel and waits for you: shifts the weight, looks about, and now and then a greeting. He touches the brim of his hat, she waves. */
  lounge() {
    if (this.truck.track) return; this.reset(); this.seat = 0; this.stand(this.spot(1.46, -1.25, 0.95, { wide: 0.13, split: 0.07 })); this.jobs = [this.idle()]; for (let i = 0; i < 40; i++) this.tick(); this.was.set(this.row); this.out.set(this.row); this.model.seat(false, true);
  }
  *idle() {
    const { b } = this, eye = () => { const c = this.S.eye; return c ? [c.x, c.y, c.z] : null; }, away = (a) => () => add(this.me(0, 1.60, 0), this.dir(Math.sin(a) * 6, -0.25, Math.cos(a) * 6)), hip = () => ({ p: this.me(0.215, 1.075, -0.015), b: unit(this.dir(0.1, -0.35, 1)), f: 0.45, w: 0, e: 1.1, k: 0 }), her = this.k < 1; let n = 0;
    this.hands[0].set(hip); this.hands[1].set(this.swing(1)); this.bias = 1; this.nod = her ? 0 : 0.24;      // his eyes stay under the brim
    for (;;) {
      this.aim = eye; yield* this.wait(1.1);
      if (her) { const t0 = this.t, up = () => { const a = 0.32 * Math.sin((this.t - t0) * 10.5), q = this.me(-0.34 - 0.13 * Math.sin(a), 1.60 + 0.03 * Math.cos(a), 0.22); return { p: q, b: unit(this.dir(0.95 * Math.cos(a), 0.95 * Math.sin(a) + 0.02, -0.15)), f: 0.05, w: 0, e: 0.25, k: 0 }; }; this.hold(1, up, 0.45); yield* this.wait(2.0); this.rest(1, 0.55); }      // a wave
      else { const brim = () => ({ p: this.me(-0.105, 1.735, 0.125), b: unit(this.dir(0.75, 0.10, 0.45)), f: 0.62, w: 0, e: 0.45, k: 0 }); this.hold(1, brim, 0.55); yield* this.wait(0.8); this.nod = 0.48; yield* this.wait(0.65); this.nod = 0.24; yield* this.wait(0.3); this.rest(1, 0.6); }      // two fingers at the brim
      yield* this.wait(2.6); this.aim = away(n++ % 2 ? 0.9 : -0.7); this.bias = -this.bias; yield* this.wait(3.4); this.aim = away(n % 2 ? 0.2 : -1.0); yield* this.wait(3.0); this.aim = eye; yield* this.wait(2.0); void b;
    }
  }

  // ---------- places ----------
  /** A place on the truck, y from the ground it stands on. */
  on(x, y, z) { return [...this.truck.on(x, y, z)]; }
  get head() { return Math.atan2(this.truck.R[2], this.truck.R[8]); }
  /** How he gets in and out: by the door, or up the side of a tank and in through the hatch. */
  get film() { return this.truck.track ? HATCH : CLIMB; }
  get step() { return this.truck.track ? SIDE_TANK : SIDE_DOOR; }
  /** How large the co-driver is, him 1. What belongs to the body (how high the hips are, how long an arm) counts in his size and is multiplied by k; the ground, the truck and the ladders are in metres. */
  get k() { return this.fig.k || 1; }
  /** A place on the body: the same as my(), in body measures. */
  me(x, y, z) { const k = this.k; return this.my(x * k, y * k, z * k); }
  /** A direction, and a place, from where he stands: to his left, up, ahead. */
  dir(x, y, z) { const s = Math.sin(this.m.yaw), c = Math.cos(this.m.yaw); return [c * x + s * z, y, -s * x + c * z]; }
  my(x, y, z) { return add([this.m.x, this.m.y, this.m.z], this.dir(x, y, z)); }
  /** What is under him at a place: the ground, a ladder, or the bridge. The bare logs carry him too, and a boot that comes down half beside the poles. o.deck: it is the bridge. top: he may also be under the one in the clearing, then it does not count. */
  floor(x, z, top = 1e9) { const W = this.world, o = this.o; if (!TRIAL) top = 1e9; W.ground(x, z, top, o); if (o.deck) return o.h; const y = W.deck(o.s, Math.abs(o.d) < 1.8 ? clamp(o.d, -1.5, 1.5) : o.d, 1); if (y < -1e8 || y > top) return W.height(x, z); o.deck = 3; return y; }
  /** How a boot comes to rest: on the slope under it, sunk in where it is soft, on top of a ladder. */
  sole(x, z, yaw) {
    const o = this.o, f = [Math.sin(yaw), Math.cos(yaw)], top = this.m.y + 0.7; let sink = 0; const h = (a, b) => { const y = this.floor(x + f[0] * a + f[1] * b, z + f[1] * a - f[0] * b, top); if (o.deck) return y; const k = o.fixed ? -0.045 : Math.min(0.15, o.soft * 0.35); sink = Math.max(sink, k); return y - k; };
    const a = h(-0.05, 0), b = h(0.15, 0), l = h(0.05, 0.05), r = h(0.05, -0.05); return { x, z, y: Math.max(lerp(a, b, 0.25), (l + r) / 2 - 0.03, h(0, 0) - 0.02) - 0.004, yaw, pitch: -clamp(Math.atan2(b - a, 0.2), -0.75, 0.75), roll: clamp(Math.atan2(l - r, 0.1) * 0.7, -0.35, 0.35), sink };
  }
  stance({ x, z, yaw, wide = 0.11, split = 0 }) { const s = Math.sin(yaw), c = Math.cos(yaw); return [1, -1].map((e) => this.sole(x + c * wide * e + s * (split * e / 2 - 0.05), z - s * wide * e + c * (split * e / 2 - 0.05), yaw + e * lerp(0.10, 0.28, smooth(0.10, 0.2, wide)))); }
  stand(G) { Object.assign(this.m, { x: G.x, z: G.z, yaw: G.yaw }); this.walk = null; this.m.y = this.floor(G.x, G.z); this.m.foot = this.stance(G); this.m.y = (this.m.foot[0].y + this.m.foot[1].y) / 2; this.m.v.y = 0; }

  /** The buttressed trunk that stands there, if it is one. */
  finned(t) { return this.fins.find((q) => Math.abs(q.x - t.x) + Math.abs(q.z - t.z) < 0.05); }
  /** Everything he has to walk round between these places, and the shortest ways between them. */
  web(P) {
    const { world, truck, ned, S } = this, O = [], lo = [0, 1].map((k) => Math.min(...P.map((p) => p[k])) - 7), hi = [0, 1].map((k) => Math.max(...P.map((p) => p[k])) + 7), seen = (x, z) => x > lo[0] && x < hi[0] && z > lo[1] && z < hi[1], spot = (x, z, r) => O.push({ c: [x, z], r, gap: 0.34 });
    const box = (T, X, Y, Z, gap) => { const l = Math.hypot(T.R[2], T.R[8]), f = [T.R[2] / l, T.R[8] / l], a = [1e9, -1e9], b = [1e9, -1e9]; for (const x of X) for (const y of Y) for (const z of Z) { const w = T.toWorld([x, y, z]), u = w[0] * f[0] + w[2] * f[1], v = w[0] * f[1] - w[2] * f[0]; a[0] = Math.min(a[0], u); a[1] = Math.max(a[1], u); b[0] = Math.min(b[0], v); b[1] = Math.max(b[1], v); } O.push({ c: [T.p[0], T.p[2]], f, a, b, gap }); };
    if (truck.track) box(truck, [-1.13, 1.13], [-0.85, 0.9], [-2.42, 2.22], 0.42); else box(truck, [-0.9, 0.9], [-0.95, 1.2], [-2.66, 2.2].map(truck.S.bend), 0.45); if (Math.hypot(ned.p[0] - truck.p[0], ned.p[2] - truck.p[2]) < 60 && seen(ned.p[0], ned.p[2])) box(ned, [-0.9, 0.9], [-0.95, 1.2], [-2.66, 2.2], 0.40);
    for (const t of world.trunks) if (seen(t.x, t.z)) { if (t === this.mine) continue; const f = this.finned(t); spot(t.x, t.z, f ? f.r * 3.1 - 0.15 : t.r); }
    if (S.mode === 'foot') { const q = truck.on(truck.S.exit[0], truck.S.cg, truck.S.exit[1]); spot(q[0], q[2], 0.16); spot(this.foot.x, this.foot.z, 0.16); }      // the driver is outside: where he is, and where he gets in
    const B = world.bridge; if (!TRIAL && Math.hypot(truck.p[0] - B.x, truck.p[2] - B.z) < 50) {      // the gully: the only way across is over the bridge
      const q = world.at(ROUTE.bridge, 0); for (const [a, b] of [[1.55, 7], [7, 16], [16, 50]]) for (const e of [1, -1]) { const E = [a, b].map((d) => [GULLY.at(e * d) - ROUTE.bridge, GULLY.wide(d) * 1.04]); O.push({ c: [q.x, q.z], f: [q.tx, q.tz], a: [Math.min(...E.map(([m, h]) => m - h)), Math.max(...E.map(([m, h]) => m + h))], b: e > 0 ? [a, b] : [-b, -a], gap: 0.06 }); }
    }
    if (truck.lineSet && !this.loose) { const a = truck.fairlead(), b = truck.anchor(), l = Math.hypot(b[0] - a[0], b[2] - a[2]); O.push({ c: [a[0], a[2]], f: [(b[0] - a[0]) / l, (b[2] - a[2]) / l], a: [0, l], b: [-0.02, 0.02], gap: 0.30, soft: 1 }); }
    const local = (o, p) => { const x = p[0] - o.c[0], z = p[1] - o.c[1]; return o.f ? [x * o.f[0] + z * o.f[1], x * o.f[1] - z * o.f[0]] : [x, z]; };
    const room = (o, p) => { const q = local(o, p); return o.f ? Math.max(o.a[0] - q[0], q[0] - o.a[1], o.b[0] - q[1], q[1] - o.b[1]) : Math.hypot(...q) - o.r; }, inside = (o, p, g) => room(o, p) < g;
    const hit = (o, p, q) => {
      const g = Math.min(o.gap - 0.03, room(o, p) - 0.01, room(o, q) - 0.01), a = local(o, p), b = local(o, q), d = [b[0] - a[0], b[1] - a[1]]; if (!o.f) { const t = clamp(-(a[0] * d[0] + a[1] * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1), 0, 1); return Math.hypot(a[0] + d[0] * t, a[1] + d[1] * t) < o.r + g; }
      let t0 = 0, t1 = 1; for (const [k, w] of [[0, o.a], [1, o.b]]) { if (Math.abs(d[k]) < 1e-9) { if (a[k] < w[0] - g || a[k] > w[1] + g) return false; continue; } const u = (w[0] - g - a[k]) / d[k], v = (w[1] + g - a[k]) / d[k]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1;
    };
    const N = [...P]; for (const o of O) { const g = o.gap + 0.03, put = (a, b) => { const q = o.f ? [o.c[0] + o.f[0] * a + o.f[1] * b, o.c[1] + o.f[1] * a - o.f[0] * b] : [o.c[0] + a, o.c[1] + b]; if (!O.some((k) => inside(k, q, k.gap - 0.03))) N.push(q); }; if (o.f) for (const a of [o.a[0] - g, o.a[1] + g]) for (const b of [o.b[0] - g, o.b[1] + g]) put(a, b); else for (let i = 0; i < 8; i++) put(Math.cos(i * PI / 4) * (o.r + g) * 1.09, Math.sin(i * PI / 4) * (o.r + g) * 1.09); }
    const n = N.length, E = N.map(() => new Float64Array(n).fill(Infinity)); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { let c = Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]); for (const o of O) if (hit(o, N[i], N[j])) { c += o.soft ? 4 : Infinity; if (!o.soft) break; } E[i][j] = E[j][i] = c; }      // over the cable if he must, through nothing else
    const from = P.map((_, a) => { const d = new Float64Array(n).fill(Infinity), via = new Int16Array(n).fill(-1), done = new Uint8Array(n); d[a] = 0; for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && d[i] < (k < 0 ? Infinity : d[k])) k = i; if (k < 0) break; done[k] = 1; for (let i = 0; i < n; i++) if (d[k] + E[k][i] < d[i]) { d[i] = d[k] + E[k][i]; via[i] = k; } } return { d, via }; });
    return { free: (p) => !O.some((o) => inside(o, p, Math.min(o.gap, 0.25))), far: (a, b) => (from[a].d[b] < 1e8 ? from[a].d[b] : 5 + 2 * Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1])), way: (a, b) => { const q = [P[b]]; if (a === b) return q; let k = b; if (from[a].d[b] < 1e8) while ((k = from[a].via[k]) !== a) q.unshift(N[k]); q.unshift(P[a]); return q; } };
  }

  // ---------- legs ----------
  /** Sets off for a place {x, z, yaw, wide, split}: every step from here to there is laid out, the last two land in the stance the work needs. */
  go(G, { v = 3, way } = {}) {
    if (this.walk) this.m.foot = [0, 1].map((s) => this.here(s));      // on his way already: the new way starts from where his feet are now, not from where he last stood still
    const m = this.m, t0 = this.t, W0 = this.walk, air = W0 ? W0.steps.filter((q) => q.t > t0 && q.t0 <= t0) : [], v0 = W0 ? W0.speed : 0, P = way || this.web([[m.x, m.z], [G.x, G.z]]).way(0, 1), L0 = Math.max(0.3, air.length ? W0.S(air.at(-1).t) - W0.S(t0) : 0), path = new Path(v0 > 0.5 ? [P[0], [m.x + Math.sin(W0.dir) * L0, m.z + Math.cos(W0.dir) * L0], ...P.slice(1)] : P), D = path.L, free = smooth(0.45, 1.1, D), way1 = [m.yaw]; for (let s = 0; s <= D; s += 0.1) way1.push(way1.at(-1) + wrap(path.yaw(s) - way1.at(-1)));
    // which way he faces as he goes, and from where on he turns to the work
    const ahead = (s) => lerp(m.yaw, way1[Math.min(way1.length - 1, 1 + Math.round(s * 10))], free), last = ahead(D) + wrap(G.yaw - ahead(D)), turn = Math.min(D * 0.6, 0.9 + 0.45 * Math.max(0, Math.abs(last - ahead(D)) - 1)), F = this.stance({ ...G, yaw: last }), steps = [...air], N = [[t0, 0]], Y = [[t0, m.yaw]], from = [0, 1].map((s) => { const q = air.findLast((k) => k.f === s) || this.here(s); return { ...q, yaw: m.yaw + wrap(q.yaw - m.yaw) }; });
    let t = t0 + (W0 ? 0 : 0.04), S = 0, f, n = 0, turned = m.yaw, dash = 2.35, up = 0;
    const face = (y) => { turned = far(y); Y.push([t, turned]); }, far = (y) => turned + clamp(y - turned, -1.3, 1.3), want = (s) => lerp(lerp(m.yaw, ahead(s), smooth(0, Math.min(0.55, D * 0.35), s)), last, smooth(D - turn, D - 0.02, s));
    const step = (p, len, T, run) => { const a = from[f], sw = Math.max(0.16, Math.min(T * lerp(0.82, 1.20, run), t - (a.t ?? -9) - 0.09, t - t0 - (n ? 0.02 : 0))), q = { f, ...p, t, t0: t - sw, len, run, up, a }; steps.push(q); from[f] = q; f = 1 - f; n++; };
    if (air.length) { const l = air.at(-1), d = path.yaw(0.2); t = l.t; f = 1 - l.f; S = clamp((l.x - m.x) * Math.sin(d) + (l.z - m.z) * Math.cos(d), 0.05, 0.9); n = 2; N.push([t, Math.min(D, W0.S(t) - W0.S(t0))]); }      // the step he is in ends as it was planned, for the feet and for the hips
    else { const d = path.yaw(0.2), on = (s) => (from[s].x - m.x) * Math.sin(d) + (from[s].z - m.z) * Math.cos(d), dy = (D > 0.6 ? ahead(0.2) : last) - m.yaw; f = Math.abs(dy) > 0.6 ? (dy > 0 ? 0 : 1) : on(0) < on(1) ? 0 : 1; dash -= 0.75 * smooth(0.8, 1.6, Math.abs(dy)); }
    if (D < 0.5 && Math.abs(last - m.yaw) > 1.5) { const y = lerp(m.yaw, last, 0.5), H = this.stance({ ...G, x: lerp(m.x, G.x, 0.5), z: lerp(m.z, G.z, 0.5), yaw: y }); t += 0.30; step(H[f], 0.35, 0.30, 0); N.push([t, D * 0.4]); face(y); }      // about turn, in two goes
    for (;;) {
      const p = path.at(Math.min(D, S + 0.4)), o = this.world.ground(p[0], p[1], m.y + 0.7, this.o), wet = this.world.waterY(p[0], p[1]) - o.h, soft = clamp(o.soft * 3, 0, 1), R = D - S, hill = slope(up = this.grade(path, S)), v1 = Math.min(dash + 0.75 * n, v * (1 + 0.022 * clamp(D - 6, 0, 9)) * (n ? 1 : 0.8), 1.1 + 0.95 * D, 1.05 + 1.55 * R) * lerp(1, 0.62, soft) * lerp(1, 0.45, clamp(wet / 0.8, 0, 1)) * hill.pace, run = smooth(2.1, 2.65, v1), T = (n ? beat(v1)[0] : Math.min(0.40, beat(v1)[0])) * hill.len * this.k, L = v1 * T * (n ? 1 : 0.72), k = R < 0.45 ? 1 : Math.max(R > 0.85 ? 2 : 1, Math.ceil(R / L - 0.18));
      if (k < 2 || n > 200) {
        const q = F[f], len = Math.max(R, Math.hypot(q.x - from[f].x, q.z - from[f].z) * 0.5), g = 1 - f; t += T * clamp(0.40 + 0.60 * R / L, 0.58, 1); step(q, len, T, run * 0.6); N.push([t, D - Math.min(0.40, R * 0.42)]); face(lerp(last, turned, 0.25)); const w = Math.hypot(F[g].x - from[g].x, F[g].z - from[g].z);
        if (w > 0.05 || Math.abs(F[g].yaw - from[g].yaw) > 0.12) { t += clamp(0.18 + w * 0.18, 0.22, 0.34); step(F[g], w, 0.32, 0); } else t += 0.16; N.push([t, D]); Y.push([t, last]); break;
      }
      const len = R / k; S += len; t += T * lerp(0.72, 1, clamp(len / L, 0, 1)); const b = path.at(S), y = far(want(S)), a = from[1 - f].yaw, w = (f ? -1 : 1) * lerp(0.095, 0.072, run) * lerp(1, 1.3, soft) * this.k, lead = lerp(Math.min(len / 2, 0.36), Math.min(len / 2, 0.30), run) * (1 - (up < 0 ? 0.55 * Math.max(up, -0.5) : 0.55 * up * smooth(0.75, 0.35, up)));
      step(this.sole(b[0] + Math.cos(y) * w - Math.sin(y) * 0.04, b[1] - Math.sin(y) * w - Math.cos(y) * 0.04, a + clamp(y + (f ? -1 : 1) * (0.09 + 0.30 * smooth(0.30, 0.75, up)) - a, -1.2, 1.2)), len, T, run); N.push([t, S - lead]); face(want(S - lead));
    }
    // no foot stays behind longer than the leg can reach
    const run = glide(N, v0); for (const q of steps) if (q.a && !air.includes(q)) for (let u = Math.max(t0, (q.a.t ?? 0) + 0.10); u < q.t0; u += DT) { const p = path.at(run(u)); if (Math.hypot(p[0] - q.a.x, p[1] - q.a.z) > 0.46 * this.k) { q.t0 = u; break; } }
    return (this.walk = { G, last, path, D, steps: steps.sort((a, b) => a.t - b.t), S: run, Y: glide(Y), t0, t1: t, born: W0 ? W0.born : t0, k: -1, speed: v0, dir: path.yaw(0) });
  }
  /** How steep the way is at S metres along it: up for each metre. */
  grade(path, S) { const h = (s) => { const p = path.at(clamp(s, 0, path.L)); return this.floor(p[0], p[1], this.m.y + 0.9); }, a = clamp(S - 0.35, 0, path.L), b = clamp(S + 0.65, 0, path.L); return b - a < 0.25 ? 0 : clamp((h(b) - h(a)) / (b - a), -1.2, 1.2); }
  /** Where a foot stands, or last stood. */
  here(s) { return this.walk?.steps.findLast((q) => q.f === s && q.t <= this.t) || this.m.foot[s]; }
  /** One tick of walking: the hips go along the line, each foot stands still or swings to its next place. */
  stride() {
    const m = this.m, W = this.walk, t = this.t, g = (this.g = { a: 0, c: 0, s: 0, run: 0, v: 0, acc: 0 }), far = (q) => (q ? clamp(q.len / 0.8, 0, 1.15) : 0);
    if (W) {
      const q = W.path.at(W.S(t)), d = Math.hypot(q[0] - m.x, q[1] - m.z) / DT; g.acc = clamp((d - W.speed) / DT, -9, 9); W.speed = g.v = d; if (d > 0.2) W.dir = Math.atan2(q[0] - m.x, q[1] - m.z); m.x = q[0]; m.z = q[1]; m.yaw = W.Y(t);
      let k = -1; while (k < W.steps.length - 1 && W.steps[k + 1].t <= t) k++; const A = W.steps[k], B = W.steps[k + 1]; if (k !== W.k) { W.k = k; if (A && A.len > 0.12) this.fire(() => this.tread(A)); }
      if (B) { const a = A ? A.t : W.t0, x = clamp((t - a) / (B.t - a), 0, 1), e = B.f ? 1 : -1; g.a = lerp(far(A), k + 2 >= W.steps.length ? 0 : far(B), smooth(0, 1, x)); g.c = e * Math.cos(PI * x); g.s = e * Math.sin(PI * x); g.x = x; g.run = lerp(A ? A.run : 0, B.run, x); }
      if (t >= W.t1) { m.foot = [0, 1].map((s) => this.here(s)); m.x = W.G.x; m.z = W.G.z; m.yaw = W.last; this.walk = null; }
    }
    this.feet = [0, 1].map((s) => {
      const A = this.here(s), B = this.walk?.steps.find((q) => q.f === s && q.t > t), land = (q) => lerp(0.03, 0.30, smooth(0.25, 0.8, q.len)) * (1 - 0.75 * q.run) * clamp(1 - 2.4 * (q.up || 0), -0.15, 1.3), K = this.kick; let r = 0, q = A, free = 0;
      if (K && K.s === s) { const k = K.at(t, A); if (k) return { pitch: 0, roll: 0, rho: 0, toe: 0, ...k }; }
      if (A.t !== undefined && t - A.t < 0.12) r = land(A) * (1 - smooth(0, 0.11, t - A.t));
      if (B) {
        const r0 = lerp(0.15, 0.78, smooth(0.15, 0.8, B.len + 0.35 * Math.max(0, B.up || 0))) * lerp(1, 1.15, B.run) * smooth(0, 0.15, t - this.walk.born);
        if (t < B.t0) r -= r0 * smooth(B.t0 - lerp(0.24, 0.16, B.run), B.t0, t) ** 1.4;
        else { const u = (t - B.t0) / (B.t - B.t0), [a, b] = ROLL[B.run > 0.5 ? 1 : 0](u), w = smooth(0, 1, u), over = Math.max(0, ...[0.25, 0.5, 0.75].map((k) => { return (this.floor(lerp(A.x, B.x, k), lerp(A.z, B.z, k), m.y + 0.7) + 0.04 - lerp(A.y, B.y, k)) / (k === 0.5 ? 1 : 0.87); })), lift = Math.max(over, lerp(0.045, 0.13, B.run) * Math.min(1, 0.4 + B.len) + Math.max(A.sink || 0, B.sink || 0, 0) * 0.75);
          r = b * land(B) - a * r0; free = smooth(0, 0.3, u); q = { x: lerp(A.x, B.x, w), z: lerp(A.z, B.z, w), y: lerp(A.y, B.y, w) + lift * Math.sin(PI * u) ** 0.9, yaw: lerp(B.a.yaw, B.yaw, w), pitch: lerp(A.pitch, B.pitch, w), roll: lerp(A.roll, B.roll, w) };
          const e = s ? -1 : 1, lx = Math.cos(m.yaw) * e, lz = -Math.sin(m.yaw) * e, y = (q.x - m.x) * lx + (q.z - m.z) * lz, near = (clamp(y, 0.08 * this.k, 0.17 * this.k) - y) * Math.sin(PI * w); q.x += lx * near; q.z += lz * near; q.y = Math.min(q.y, Math.max(A.y, B.y, m.y + (this.b.up - 0.345) * this.k)); }      // round a bend the foot goes with him, not straight across
      } else r -= this.b.tip + (this.back === s ? 0.55 * smooth(0.72, 0.48, this.b.up) : 0);                      // on his toes, or squatting with one heel up
      r = this.ankle(q, r, s); return { ...q, rho: r, toe: Math.max(0, -r * (1 - 0.8 * free)) };
    });
    // he climbs with the ground: without the second part his hips would trail a third of a metre behind it on a steep bank. hill: how steep it is under him, up for each metre he goes
    settle(m, 'hill', W ? this.grade(W.path, W.S(t)) : 0, 7); settle(m, 'y', (this.feet[0].y + this.feet[1].y) / 2 + lerp(-0.22, 0.10, smooth(0.25, 0.65, m.hill)) * Math.abs(this.feet[0].y - this.feet[1].y) + m.hill * g.v * 2 / 11, 11);
    // the hips know beforehand how far they have to come down for the leg that stands behind, or steps down
    let low = 0; const size = this.k; for (const u of W || this.kick ? [t, t + 0.07, t + 0.14, t + 0.21] : [t]) {
      const w = this.walk, q = w ? w.path.at(w.S(u)) : [m.x, m.z], a = w ? w.Y(u) : m.yaw, f = [Math.sin(a), Math.cos(a)];
      for (const s of [0, 1]) { if (this.walk?.steps.some((k) => k.f === s && k.t0 < u && k.t > u)) continue; let A = this.walk?.steps.findLast((k) => k.f === s && k.t <= u) || m.foot[s]; if (this.kick?.s === s) A = this.kick.at(u, A) || A; const e = (s ? -0.096 : 0.096) * size, x = A.x - q[0] - f[1] * e, z = A.z - q[1] + f[0] * e, back = x * f[0] + z * f[1] < 0, d = Math.hypot(x, z) / size - (back ? 0.07 : 0); low = Math.max(low, (m.y - A.y) / size + this.b.up - 0.126 - (back ? 0.075 : 0) - Math.sqrt(Math.max(0.1, 0.728 - d * Math.abs(d)))); }
    }
    settle(this.b, 'low', low, 14);
  }
  /** An ankle bends only so far, uphill hardly at all: then the heel comes up, and he climbs on his toes. r: how far the boot is turned already, over the heel (+) or the ball (-). */
  ankle(q, r, s) {
    const { m, b, k: size } = this, h = this.me(s ? -0.092 : 0.092, b.up - b.low - 0.02, b.fwd), side = this.dir(1, 0, 0), flat = euler(q.yaw, q.pitch, q.roll), most = lerp(lerp(1.3, 0.45, smooth(0.50, 0.90, b.up - b.low)), 0.14, smooth(0.06, 0.36, m.hill)); let was = r;
    for (let k = 0; k < 5; k++) { const c = r > 0 ? SOLE.heel : [s ? -SOLE.ball[0] : SOLE.ball[0], SOLE.ball[1], SOLE.ball[2]], R = by(flat, turn([1, 0, 0], -r)), a = add(add([q.x, q.y, q.z], go(flat, c), size), go(R, sub(SOLE.ankle, c)), size), K = this.fig.two(h, a, LEN.thigh * size, LEN.shin * size, cross(sub(a, h), side)), over = Math.asin(clamp(dot(unit(sub(K.mid, a)), R[2]), -1, 1)) - most; if (over < 0.01) break; r = Math.max(Math.min(was, -0.95), r - 0.75 * over); }
    return r;
  }
  tread(q) { const p = [q.x, q.y, q.z], d = this.world.waterY(q.x, q.z) - q.y; if (d > 0.12) this.noise('wadestep', clamp(d, 0.2, 0.8), p); else this.noise('step', 0.55, p, { mud: clamp((q.sink || 0) * 9, 0, 1) * (this.world.arid && !(this.world.soaked > 0.1) ? 0 : 1), wet: this.world.wet }); this.dip = Math.max(this.dip, Math.min(0.42, (q.sink || 0) + 0.05)); if (q.sink > 0.05) this.spray(p, 3, 0.8); }
  spray(p, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, k = Math.random(); this.fx.clod.add({ x: p[0] + Math.cos(a) * 0.1, y: p[1] + 0.12, z: p[2] + Math.sin(a) * 0.1, vx: Math.cos(a) * v * k, vy: 0.6 + Math.random() * v, vz: Math.sin(a) * v * k, sz: 0.008 + Math.random() ** 2 * 0.026, life: 1.2, r: 0.20, g: 0.085, b: 0.04 }); } }

  // ---------- hands and back ----------
  /** An arm with nothing to do: it hangs, and swings against the legs. */
  swing(s) {
    return () => {
      const g = this.g, o = s ? -1 : 1, c = -o * g.c, on = Math.min(1, g.a * 1.3), run = g.run * on, up = Math.max(0, this.m.hill) * on, down = Math.min(0.6, Math.max(0, -this.m.hill)) * on, a = 0.05 + c * g.a * lerp(0.40, 0.60, g.run) - 0.14 * run + 0.35 * up - 0.10 * down, e = a + 0.30 + 0.85 * run + 0.16 * Math.max(0, c) * g.a + 0.5 * up + 0.9 * down, n = o * lerp(0.05, -0.32, run);
      const p = add(add(this.sh[s], unit(this.dir(o * (0.15 + 0.07 * run + 0.55 * down), -Math.cos(a), Math.sin(a))), LEN.arm * this.k), unit(this.dir(n, -Math.cos(e), Math.sin(e))), (LEN.fore + 0.092) * this.k), push = smooth(0.50, 0.66, this.m.hill) * Math.min(1, 2 * g.v) * (1 - run), v = { p, b: unit(this.dir(-o * 0.25, Math.sin(e), Math.cos(e))), f: 0.30 + 0.25 * run, w: 0, e: -0.18 - 0.5 * down, k: 0 };
      if (push > 0) { const T = this.thigh(s); v.p = mix(p, T.p, push); v.b = unit(mix(v.b, T.b, push)); v.e = lerp(v.e, 0.35, push); v.f = lerp(v.f, 0.30, push); } return v;      // where it is really steep he pushes with a hand on each thigh
    };
  }
  /** The top of his thigh, just above the knee, and which way a hand lies on it. */
  thigh(s) {
    const { b, k } = this, o = s ? -1 : 1, F = this.feet[s], h = this.me(o * 0.092, b.up - b.low - 0.02, b.fwd), a = [F.x - Math.sin(F.yaw) * 0.02 * k, F.y + 0.115 * k, F.z - Math.cos(F.yaw) * 0.02 * k], K = this.fig.two(h, a, LEN.thigh * k, LEN.shin * k, cross(sub(a, h), this.dir(1, 0, 0))), u = unit(sub(K.mid, h)); return { p: add(add(add(h, u, LEN.thigh * 0.80 * k), K.pole, 0.105 * k), this.dir(o * 0.02 * k, 0, 0)), b: unit(add(this.dir(-o, 0, 0), u, 0.35)) };
  }
  /** A hand on a ladder: g metres along it to his left from the middle, k metres down from the held edge. yaw: how he stands to it. */
  grip(s, l, g = 0, k = 0.012, o = {}, yaw = this.m.yaw) { const { f } = l.v, X = Math.cos(yaw), Z = -Math.sin(yaw), left = f[0] * X + f[2] * Z, e = left < 0 ? -g : g, c = left < 0 === !s ? 1 : -1; return () => { const { E, f, w } = l.v; return { p: add(add(E, w, k), f, e), b: mul(f, c), f: 1, w: 0, e: 0, k: 1, ...o }; }; }
  rest(s, T = 0.4) { this.hands[s].to(this.swing(s), T); }
  hold(s, get, T, via) { this.hands[s].to(get, T, via); }
  /** Lets go: the hand runs on a little and comes back. */
  free(s, T = 0.4) { const h = this.hands[s], v = h.v, d = h.d || [0, 0, 0], t0 = this.t; h.set(() => { const e = Math.exp(-(this.t - t0) / 0.05); return { ...v, k: 0, f: lerp(0.35, v.f, e * e), p: add(v.p, d, 0.05 * (1 - e)) }; }); this.rest(s, T); }

  /** The back and the knees follow the hands: low work is done squatting, high work stretched out. */
  posture() {
    const { b, m, g, k } = this, L = this.dir(1, 0, 0), F = this.dir(0, 0, 1), at = [m.x, m.y, m.z], now = this.load.map((l) => { const v = l.v; l.v = l.look(1.9); return v; }), H = this.hands.map((h) => { const v = h.at(1.9), d = mul(sub(v.p, at), 1 / k); return [dot(d, L), d[1], dot(d, F), v.k]; }); this.load.forEach((l, i) => { l.v = now[i]; }); const K = Math.max(H[0][3], H[1][3]), sum = H[0][3] + H[1][3] || 1, [X, Y, Z] = [0, 1, 2].map((i) => (H[0][i] * H[0][3] + H[1][i] * H[1][3]) / sum), low = smooth(1.02, 0.14, Y), high = smooth(1.5, 2.05, Y), walk = Math.min(1, g.a * 1.2);
    const far = lerp(0.36, Math.sqrt(Math.max(0.02, 0.384 - Math.max(0, Y - 1.44) ** 2)), smooth(1.4, 1.7, Y)), least = this.least = 0.355 + Math.max(0, ...this.feet.map((q) => (q.y - m.y) / k));
    let cp = 1.0 * low - 0.10 * high, hp = 0.43 * low - 0.03 * high, fwd = -0.20 * low + 0.03 * high, up = 0.4;
    for (let i = 0; i < 7; i++) {                                             // hips down, back forward, until the shoulders are an arm's length from the work and the head is not over it
      const sy = 0.105 * Math.cos(hp) + 0.16 * Math.cos((hp + cp) / 2) + 0.198 * Math.cos(cp), sz = 0.105 * Math.sin(hp) + 0.16 * Math.sin((hp + cp) / 2) + 0.198 * Math.sin(cp), gap = Z - fwd - sz; up = Y + Math.sqrt(Math.max(0.03, 0.36 - gap * gap)) - sy;
      const e = Math.max(0, gap - far), d = Math.max(0, least + 0.03 - up), c = Math.max(0, 0.25 * low - gap); fwd = clamp(fwd + e * 0.5 - c * 0.7, -0.30, 0.06); cp = clamp(cp + e * 0.7 + d * 0.9 - c * 0.5, -0.3, 1.38); hp = clamp(hp + e * 0.3 + d * 0.5 - c * 0.3, -0.2, 0.75); } up = clamp(up, least, 0.972);
    const hill = Math.atan(m.hill) * Math.min(1, g.v * 1.5), lean = 0.05 + 0.040 * g.v + clamp(g.acc * 0.012, -0.10, 0.12) + (hill > 0 ? 0.62 : 0.30) * hill, load = this.load.length && this.one ? 0.075 * (this.h ? -1 : 1) : 0;
    settle(b, 'up', lerp(lerp(0.966, lerp(0.945, 0.915, g.run), walk) - 0.05 * Math.max(0, -hill), up, K), 15); settle(b, 'cp', lerp(lean, cp + lean * 0.5, K), 13); settle(b, 'hp', lerp(lean * 0.45, hp, K), 13); settle(b, 'fwd', lerp(0.02 * g.run + (hill > 0 ? 0.15 * smooth(0.75, 0.35, hill) : 0.10) * hill, fwd, K), 17); settle(b, 'side', (this.lean || 0) + 0.030 * this.bias, this.bias ? 3 : 11); settle(b, 'cy', K * 0.5 * clamp(Math.atan2(X, Math.max(0.3, Z)), -0.9, 0.9), 9); settle(b, 'cr', load, 8); settle(b, 'pull', this.pull, 12); settle(b, 'tip', 0.55 * K * smooth(1.95, 2.12, Y), 10);
    // where he looks: at what the hands do, or down the way ahead
    const W = this.walk, e = this.aim ? this.aim() : K > 0.4 ? add(add(at, L, X * k), F, Z * k).map((q, i) => (i === 1 ? m.y + Y * k : q)) : W ? (() => { const s = W.S(this.t), q = W.path.at(Math.min(W.D, s + 3.2)); return W.D - s < 0.5 ? null : [q[0], Math.min(this.floor(q[0], q[1], m.y + 4) + 0.55, m.y + (b.up + 0.75) * k), q[1]]; })() : null;
    const d = e && sub(e, [m.x + F[0] * b.fwd * k, m.y + (b.up + 0.62) * k, m.z + F[2] * b.fwd * k]); settle(b, 'ny', d ? clamp(Math.atan2(dot(d, L), dot(d, F)), b.cy - 1.15, b.cy + 1.15) : b.cy * 0.5, 9); settle(b, 'np', this.nod + (d ? clamp(Math.atan2(-d[1], Math.hypot(d[0], d[2])), b.cp - 0.75, b.cp + 0.70) : 0.12 + b.cp * 0.35), 9);
  }
  /** Everything in one row of numbers. */
  fill() {
    const { b, m, g, row: P, k: size } = this, k = g.a, bounce = -0.026 * g.run * Math.min(1, k) * Math.cos(TAU * ((g.x || 0) - 0.36)), T = b.pull;
    P.set([m.x, m.y, m.z, m.yaw, (b.side + 0.026 * g.s * Math.min(1, k) * (1 - 0.6 * g.run)) * size, Math.max(Math.min(this.least, b.up), b.up + bounce + 0.10 * b.tip - 0.06 * T - b.low) * size, (b.fwd - 0.17 * T) * size, -0.11 * g.c * k, b.hp - 0.10 * T, 0.065 * g.s * k, b.cy + 0.10 * g.c * k, b.cp - 0.34 * T, b.cr - 0.03 * g.s * k, b.ny, b.np, 0]);
    this.feet.forEach((q, s) => P.set([q.x, q.y, q.z, q.yaw, q.pitch, q.roll, q.rho, q.toe], FOOT + s * 8));
    // shoulders, for the arms of the next tick; where a hand is out of reach he bends a little more, and what he carries comes along with his arms
    const o = turn(UP, P[3]), pel = by(o, euler(P[7], P[8], P[9])), chest = by(o, euler(P[10], P[11], P[12])), c = add(add(add([P[0], P[1], P[2]], go(o, [P[4], P[5], P[6]])), go(pel, sub(JOINT.waist, JOINT.hips)), size), go(half(pel, chest), sub(JOINT.chest, JOINT.waist)), size);
    this.sh = [0, 1].map((s) => add(c, go(chest, sub(J('arm', s), JOINT.chest)), size)); const F = this.dir(0, 0, 1), L = this.dir(1, 0, 0), none = [0, 0, 0]; let short = none;
    this.hands.forEach((h, s) => { if (h.v.k < 0.5) return; const d = sub(h.v.p, this.sh[s]), l = len(d), e = (l / size - 0.655) * h.v.k; if (e < 0) return; if (h.v.f > 0.9 && l - 0.67 * size > len(short)) short = mul(d, 1 - 0.67 * size / l);
      const bend = (k, x, most, lo, hi) => { b[k] = clamp(b[k] + clamp(x * e / l, -most, most), lo, hi); }; bend('up', d[1] * 0.35, 0.012, this.least, 1.0); bend('cp', dot(d, F) * 0.9 - d[1] * 0.5, 0.03, -0.3, 1.5); bend('fwd', dot(d, F) * 0.25, 0.008, -0.25, 0.16); bend('side', dot(d, L) * 0.2, 0.008, -0.12, 0.12); });
    if (!this.load.some((l) => l.held === 1)) short = none;
    this.hands.forEach((h, s) => { const v = h.v; P.set([...(v.k > 0.5 ? sub(v.p, short) : v.p), ...v.b, v.f, v.w, v.e], ARM + s * 9); });
    for (let i = 0; i < 2; i++) { const l = this.load.find((q) => q.i === i), a = PLANK + i * 10; if (l) P.set([...(l.held === 1 ? sub(l.v.E, short) : l.v.E), ...l.v.f, ...l.v.w, l.held], a); else P[a + 9] = 0; }
    P.set(this.hook ? [...this.hook.v.p, this.hook.n] : [0, 0, 0, 0], HOOK); P[HELD] = this.hook ? this.hook.by : 0; P[STROP] = this.strop; P[SEAT] = this.seat; P[PERCH] = this.perch; P[FLANK] = this.flank; const q = this.truck.toBody([m.x - this.truck.p[0], 0, m.z - this.truck.p[2]]); P[NEAR] = smooth(2.6, 0.9, Math.hypot(Math.max(0, Math.abs(q[0]) - (this.truck.track ? 1.12 : 0.9)), Math.max(0, Math.abs(q[2] + 0.23) - 2.43))); if (this.seat > 0) this.ride(P, this.seat); if (this.perch > 0) this.cling(P, this.perch, this.flank);
  }
  tick() {
    this.t += DT; for (const j of [...this.jobs]) if (j.next().done) this.jobs.splice(this.jobs.indexOf(j), 1);
    this.stride(); for (const l of this.load) { l.tick(); if (l.held === 1) l.v = { ...l.v, f: this.past(l.v.E, l.v.f) }; } for (const h of this.hands) h.tick(); this.hook?.tick(); this.posture(); this.fill();
  }

  // ---------- in and out of the truck ----------
  /** A standing place beside the truck, in its own axes; yaw 0 faces the way it does. */
  spot(x, z, yaw, o) { const p = this.truck.on(x, this.truck.S.cg, z); return { x: p[0], z: p[2], yaw: this.m.yaw + wrap(this.head + yaw - this.m.yaw), ...o }; }
  handle() { if (this.truck.track) return { p: this.on(1.13, 1.33, this.step[1] + 0.22), b: this.truck.toWorld([0, 0, -1]), f: 0.9, w: 0, e: 0, k: 0.3 }; const a = 1.19 * ajar(this.seat), r = 0.678, s = Math.sin(a), c = Math.cos(a); return { p: this.on(-this.truck.S.door[0] - s * r - 0.05 * c, 1.05, 0.638 - c * r + 0.05 * s), b: [0, 1, 0], f: 0.9, w: 0, e: 0, k: 0.3 }; }
  /** Between standing at his door (0) and sitting in his seat (1): the one film, run either way. */
  ride(P, u) {
    const T = this.truck, h = this.head, L = this.film, A = L.body(u), w = smooth(0, 0.24, u), low = (T.S.seat || 0) * smooth(0.3, 0.9, u), up = T.track ? A[3] : 0, soon = Math.min(0.24, 0.24 * Math.hypot(T.v[0], T.v[2])), put = (i, k, q, y = 0) => { const p = this.on(q[0], q[1] - low, q[2] - low); p[1] -= y; for (let c = 0; c < 3; c++) P[i + c] = lerp(P[i + c], p[c], k); };
    put(0, w, [A[0], up, A[1]], up);      // high up on her the slope counts: there the hips stay over the hatch, not over the ground beside it
    P[3] += wrap(A[2] + h - P[3]) * w; [0, A[3], 0, 0, ...A.slice(4), 0].forEach((q, k) => { P[4 + k] = lerp(P[4 + k], q, w); });
    for (const s of [0, 1]) {                                                  // soon: while she creeps along, the second boot leaves the ground right after the first
      const F = L.foot[s](u), i = FOOT + s * 8, f = s ? smooth(0.36 - soon, 0.48 - soon, u) : smooth(0.08, 0.17, u); put(i, f, F); P[i + 3] += wrap(F[3] + h - P[i + 3]) * f; P[i + 4] *= 1 - f; P[i + 5] *= 1 - f; P[i + 6] = lerp(P[i + 6], F[4], f); P[i + 7] = lerp(P[i + 7], Math.max(0, -F[4]) * 0.4, f);
      const H = L.hand[s](u), j = ARM + s * 9, g = s ? smooth(0.04, 0.30, u) : smooth(0.12, 0.28, u); put(j, g, H); [...T.toWorld([H[3], H[4], H[5]]), H[6], 0, 0].forEach((q, k) => { P[j + 3 + k] = lerp(P[j + 3 + k], q, g); });
    }
  }
  *climb(to, T) {
    const from = this.seat, tank = this.truck.track, side = () => (tank ? this.on(0.36, 2.0, -0.8) : this.on(-0.85, 1.1, 0.1)), boots = [0.30, 0.46, 0.60, 0.74]; if (!to) this.stand(this.spot(...this.step)); this.hands[0].set(() => this.handle()); if (!tank) this.fire(() => this.noise('latch', 0.7, side()));
    for (let t = 0, shut = 0; t < T - 1e-6;) { t += DT; const x = Math.min(1, t / T); const was = this.seat; this.seat = lerp(from, to, lerp(x, smooth(0, 1, x), 0.35)); if (tank) { for (const b of boots) if ((was - b) * (this.seat - b) < 0) this.fire(() => this.noise('boot', 0.6, this.on(1.0, 1.0 + b, -0.75))); } else if (!shut && (to ? this.seat > 0.965 : this.seat < 0.03)) { shut = 1; this.fire(() => this.noise('door', 0.8, side())); } yield; } this.seat = to; if (to) for (const s of [0, 1]) this.hands[s].set(this.swing(s));
  }
  *leave() { if (this.perch) yield* this.scale(0); if (!this.seat) return; if (this.truck.up < 0.6) { this.stand(this.spot(-1.6, 2.2, 0)); this.seat = 0; return; } yield* this.climb(0, (this.truck.track ? 1.9 : 1.0) * this.seat + 0.05); this.rest(0, 0.3); }
  *enter() { this.hold(0, () => this.handle(), 0.25); yield* this.wait(0.2); yield* this.climb(1, this.truck.track ? 2.3 : 1.25); this.strop = 0; }
  /** After the work: back to his door and in. If the truck has gone, he waits for it, or runs after it. */
  *home() {
    const T = this.truck; this.hook = this.aim = this.mine = null; this.pull = this.lean = 0; if (this.strop > 0) this.strop = 0; if (this.perch) yield* this.scale(0); if (this.seat > 0) { yield* this.climb(1, (T.track ? 2.3 : 1.25) * (1 - this.seat) + 0.1); return; } for (const s of [0, 1]) if (this.hands[s].v.k) this.free(s); let next = 0, was = this.walk && this.walk.G;
    while (this.seat < 1) {
      const v = Math.hypot(T.v[0], T.v[2]), G = this.spot(...this.step), d = Math.hypot(G.x - this.m.x, G.z - this.m.z), creep = v > 0.2 && v < 1.2;
      if (T.up < 0.6) {                                                       // she has gone over on her side: he keeps clear of her, and waits there
        const g = this.walk ? this.walk.G : this.m, a = Math.atan2(this.m.x - T.p[0], this.m.z - T.p[2]), L = v > 0.5 ? 6 : 4, low = this.world.height(T.p[0], T.p[2]) - 1.5;
        if (this.t > next && Math.hypot(g.x - T.p[0], g.z - T.p[2]) < L - 0.6) { const P = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1].map((k) => ({ x: T.p[0] + Math.sin(a + k) * L, z: T.p[2] + Math.cos(a + k) * L })), G = P.find((q) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([u, w]) => this.floor(q.x + u, q.z + w) > low)) || P[0]; next = this.t + 0.30; this.go({ ...G, yaw: Math.atan2(T.p[0] - G.x, T.p[2] - G.z) }, { v: 3.4 }); }      // straight away from her, but not down into the gully, nor on to the edge of it
        was = null; yield; continue;
      }
      const w = this.world, B = w.bridge, q = TRIAL ? null : w.locate(T.p[0], T.p[2], {});
      if (q && q.s > B.s0 - T.S.berth && q.s < B.s1 + T.S.berth && Math.abs(q.d) < 3) {      // she is on the bridge, and there is no room beside her: he waits at the end that he is nearer to
        const s = w.locate(this.m.x, this.m.z, {}).s, over = Math.abs(s - q.s) > 2.5 ? s > q.s : s > (B.s0 + B.s1) / 2, p = w.at(over ? B.s1 + 1.2 : B.s0 - 1.2, w.locate(G.x, G.z, {}).d < 0 ? -2.3 : 2.3), g = this.walk ? this.walk.G : this.m; if (this.t > next && Math.hypot(g.x - p.x, g.z - p.z) > 0.3) { next = this.t + 0.30; this.go({ x: p.x, z: p.z, yaw: Math.atan2(T.p[0] - p.x, T.p[2] - p.z) }, { v: 3 }); }
        was = null; yield; continue;
      }
      if (creep) { G.x += T.v[0] * 0.35; G.z += T.v[2] * 0.35; }              // she creeps along: he walks beside her door, and gets in as he goes
      const moved = was ? Math.hypot(G.x - was.x, G.z - was.z) : 9, off = creep ? d : this.walk ? (this.walk.t1 - this.t < 0.1 ? moved : 9) : d + 0.3 * Math.abs(wrap(G.yaw - this.m.yaw));
      if (v < 1.2 && off < 0.12 + 0.4 * v) { yield* this.enter(); return; }
      else if (this.t > next && (moved > Math.max(0.12, 0.15 * d) || !this.walk) && T.up > 0.6 && (v < 3 || !this.walk)) { next = this.t + 0.30; was = G; this.go(G, { v: clamp(d * 0.8 + v, 1.6, 3.4) }); }
      yield;
    }
  }

  // ---------- out on her side ----------
  /** Where he stands before he climbs up, and comes down again: beside the front wing, facing it. */
  below() { return this.spot(this.flank * 1.42, 0.95, -this.flank * PI / 2); }
  /** Between standing there (0) and hanging out over her side (1); e 1: on her left, -1: on her right. What his boots and hands hold is part of her, and so for now is he. How far out he hangs is the truck's to say: it carries him. */
  cling(P, u, e) {
    const T = this.truck, { S, R } = T, [X, Y, , , low] = S.perch, h = this.head, k = T.man?.lean ?? 0.3, s = T.man?.s || 0, a = Math.asin(clamp(e * R[3], -1, 1)), b = Math.asin(clamp(e * R[5], -1, 1)), q = smooth(0.80, 1, u), w = smooth(0, 0.24, u), up = (y) => y + (Y - 1.14) * smooth(0.5, 1.1, y), put = (i, k, p) => { for (let c = 0; c < 3; c++) P[i + c] = lerp(P[i + c], p[c], k); }, round = (i, yaw, k) => { P[i] += wrap(e * yaw + h - P[i]) * k; };
    const A = HANG.body(u), B = [X + clamp(0.24 - 0.15 * low + (0.32 - 0.38 * low) * k + 1.1 * s, 0.10, 0.68), Y + 0.50 - 0.05 * k - 0.55 * low, 0.95 - 0.38 * low, 0.42 + 0.18 * k + 0.35 * low, 0.2, 0.62 + 0.32 * k + 0.7 * s + 0.5 * low, 0.85, 0], [x, y, z, hp, cy, cp, ny, np] = A.map((v, i) => lerp(i === 1 ? up(v) : v, B[i], q)), hips = this.on(e * x, y, z); hips[1] -= y;
    put(0, w, hips); round(3, -PI / 2, w); [0, y, 0, 0, hp + 0.7 * a, 0.5 * b, e * cy, cp + 0.4 * a, 0.3 * b, e * ny, np, 0].forEach((v, i) => { P[4 + i] = lerp(P[4 + i], v, w); });      // his back stays more upright than she does
    for (const j of [0, 1]) {                                                  // 0: the foot and the hand nearer her nose
      const n = e > 0 ? j : 1 - j, F = HANG.foot[j](u), i = FOOT + n * 8, f = j ? smooth(0.32, 0.46, u) : smooth(0.10, 0.20, u); put(i, f, this.on(e * (F[0] + (X - 0.80) * smooth(0.9, 1.1, F[1])), up(F[1]), F[2])); round(i + 3, F[3], f); [a, b, F[4], Math.max(0, -F[4]) * 0.4].forEach((v, c) => { P[i + 4 + c] = lerp(P[i + 4 + c], v, f); });
      const H = HANG.hand[j], G = S.grab[1 - j], v = j ? smooth(0.50, 0.66, u) : smooth(0.62, 0.78, u), i2 = ARM + n * 9, g = smooth(0.04, 0.18, u), o = 4 * v * (1 - v); put(i2, g, this.on(e * (lerp(H[0], G[0], v) + 0.13 * o), lerp(up(H[1]), G[1], v), lerp(H[2], G[2], v)));
      const t = j ? [0, 0, 1] : mix([0, 0, -1], S.grab[2], v); [...unit(T.toWorld([e * t[0], t[1], t[2]])), lerp(0.55, 1, v) - 0.5 * o, 0, 0].forEach((r, c) => { P[i2 + 3 + c] = lerp(P[i2 + 3 + c], r, g); });
    }
  }
  /** Up on to her wing (1) or down from it (0), a boot on the hub on the way. */
  *scale(to) {
    const from = this.perch, T = 1.6 * Math.abs(to - from); for (let t = 0; t < T - 1e-6;) {
      t += DT; const x = Math.min(1, t / T), was = this.perch; if (was > 0.3) this.stand(this.below()); this.perch = lerp(from, to, lerp(x, smooth(0, 1, x), 0.35)); for (const [b, n] of [[0.26, 0.4], [0.55, 0.7], [0.80, 0.8]]) if ((was - b) * (this.perch - b) < 0) this.fire(() => this.noise('wing', n, this.on(this.flank * 0.8, 1.1, 1))); yield;
    }
    this.perch = to;
  }
  /** e 1: on her left side, -1: on her right. */
  *mount({ e }) { if (!(this.perch > 0 && this.flank === e)) { yield* this.leave(); this.flank = e; this.go(this.below()); yield* this.till(0.05); } yield* this.scale(1); }
  /** While he hangs there he goes where she goes. */
  *stay() { while (this.perch) { this.stand(this.below()); yield; } yield* this.home(); }
  comeIn() { this.jobs = [this.home()]; }
  /** She is going over: he lets go, jumps clear of her and keeps away until she is still. If she comes down on his side, he has to run for it. */
  leap() {
    const e = this.out[FLANK], R = this.truck.R, a = Math.atan2(e * R[0], e * R[6]), after = e * R[3] < 0; if (this.S.job?.uses === 'side') this.S.job = null; this.rows = null; this.events = []; this.acc = 0; this.perch = 0; this.adopt(this.out); const m = this.m; let G, best = 1e9;
    for (const q of [0.25, 0.6, -0.1, 0.95, -0.45, 1.3]) {                       // straight away from her and a little to the front, and between the trees
      const b = a - e * q, L = after ? 7.5 : 3.2, u = Math.sin(b), w = Math.cos(b), hit = this.world.near2.filter((t) => { const s = clamp((t.x - m.x) * u + (t.z - m.z) * w, 0, L); return Math.hypot(t.x - m.x - u * s, t.z - m.z - w * s) < t.r + 0.4; }).length; if (hit < best) { best = hit; G = { x: m.x + u * L, z: m.z + w * L, yaw: m.yaw + wrap(b + PI - m.yaw) }; }
    }
    this.go(G, { v: after ? 6.5 : 4, way: [[m.x, m.z], [G.x, G.z]] }); for (const s of [0, 1]) { const q = this.walk.steps.find((k) => k.f === s && k.t > this.t); if (q) q.t0 = Math.min(q.t0, this.t); } this.stride();      // both boots leave her at once
    this.fill(); this.was.set(this.row);
    this.jobs = [function* () { yield* this.till(); yield* this.wait(1.5); yield* this.home(); }.call(this)];
  }
  /** What the truck feels of him: how much of him she carries yet, how far out he leans, and whether he rocks her. More tilt, and he leans further out; close to a tree he stands up against her. */
  weigh(dt) {
    const T = this.truck, u = this.out[PERCH], e = this.out[FLANK]; if (!(u > 0)) { T.man = null; return; } if (T.up < (e * T.R[3] < 0 ? 0.80 : 0.72)) { T.man = null; return this.leap(); }
    const m = (T.man ||= { out: 0.3, rock: 0, push: 0 }), tilt = Math.asin(e * T.R[3]) * 57.3, v = Math.abs(T.speed), tree = this.world.near2.some((t) => { const b = T.toBody([t.x - T.p[0], 0, t.z - T.p[2]]), gap = e * b[0] - t.r; return gap > 0.4 && gap < 1.8 && b[2] > 0.2 && b[2] < 1.7 + v; });
    m.e = e; m.on = smooth(0.35, 0.85, u); m.push = u === 1 && Math.max(T.input.throttle, T.input.lever || 0) > 0.2 && v < (m.rock ? 0.9 : 0.3) ? m.push + dt : 0; m.rock = +(m.push > 1); m.stood = clamp((m.stood || 0) + (m.rock && v < 0.15 ? dt : -0.3 * dt), 0, 14); m.out = tree ? -0.6 : u < 1 ? 0.3 : m.rock && tilt > -12 ? Math.max(0.6, smooth(4, 14, tilt)) : tilt < -3 ? 0 : lerp(0.35, 1, smooth(4, 14, tilt));
  }

  // ---------- small moves the jobs are made of ----------
  *wait(T) { for (const t = this.t + T; this.t < t - 1e-6;) yield; }
  /** On his way until only T seconds of walking are left. */
  *till(T = 0) { while (this.walk && this.walk.t1 - this.t > T) yield; }
  plank(get) { const l = new Track(get, mixPlank); l.i = this.load.some((q) => q.i === 0) ? 1 : 0; l.held = 0; this.load.push(l); return l; }
  /** Both hands on a ladder, so far from its middle; a: how far to his left of that he stands. */
  both(l, g, T, k, yaw, a = 0) { this.hold(0, this.grip(0, l, a + g, k, { s: 1 }, yaw), T); this.hold(1, this.grip(1, l, a - g, k, { s: 1 }, yaw), T); }
  /** Where a ladder lies on the ground, its near edge first. */
  lying(q, by) { if (!q.y) this.world.lay(q); const [b, a] = q.y, s = [q.fz, 0, -q.fx], e = by || (dot(s, [this.m.x - q.x, 0, this.m.z - q.z]) < 0 ? -1 : 1); return { E: add([q.x, (a + b) / 2 - 0.01, q.z], s, 0.2 * e), f: unit([q.fx * 1.4, a - b, q.fz * 1.4]), w: mul(s, -e) }; }
  /** Upright in front of him as he stands now: it keeps its direction if he turns, as far as his arms allow. */
  front(y = -0.17, z = 0.38, yaw = this.m.yaw) { return () => { const a = this.m.yaw + clamp(wrap(yaw - this.m.yaw), -0.9, 0.9), n = [Math.sin(a), 0, Math.cos(a)]; return { E: add(this.me(0, this.b.up + y, 0), n, z * this.k), f: [n[2], 0, -n[0]], w: unit([n[0] * 0.08, -1, n[2] * 0.08]) }; }; }
  aside(h) { const o = h ? -1 : 1; return () => ({ E: this.me(o * 0.335, this.b.up - 0.125 + 0.012 * Math.cos(TAU * (this.g.x || 0)) * this.g.a, 0.03), f: this.along(), w: unit(this.dir(o * 0.07, -1, 0)) }); }
  /** Beside the truck a ladder in his hands turns only as far as its end stays out of the wheels. Round the corners of the truck, and lying on the ground, it is free. */
  past(E, f) {
    const T = this.truck, e = T.toBody(sub(E, T.p)), g = T.toBody(f), k = e[0] * g[0] > 0 ? -0.75 : 0.75, z = e[2] + k * g[2], [w, a, b] = T.track ? [1.15, 2.2, 2.3] : [0.96, 2.3, 2.5], most = Math.max(0, Math.abs(e[0]) - w) / 0.75 + smooth(0.5, -0.4, Math.min(a - z, z + b)) + smooth(-0.60, -0.75, e[1]);
    if (Math.abs(g[0]) <= most) return f; const x = Math.sign(g[0]) * most; return [...T.toWorld([x, g[1], (g[2] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - g[1] * g[1] - x * x))])];
  }
  clear(h) { return () => this.dir(h ? -0.14 : 0.14, 0.10, 0.06); }                                          // of the knee that comes up
  along() { const a = this.walk ? this.walk.dir : this.m.yaw; return [Math.sin(a), 0.03, Math.cos(a)]; }
  /** The second of two, flat against the first, on the side of n. */
  beside(l, n) { const e = Math.sign(dot(cross(l.v.f, l.v.w), n)) || 1; return () => { const v = l.v; return { E: add(v.E, cross(v.f, v.w), 0.045 * e), f: v.f, w: v.w }; }; }
  /** From in front of him to one hand at his side. */
  sling(h) { const l = this.load[0]; this.h = h; this.one = true; l.to(this.aside(h), 0.45, this.clear(h)); this.hold(h, this.grip(h, l, 0, 0.012, { k: 0.12, e: -0.2, s: 1 }), 0.32); this.free(1 - h); }
  /** Walks there with whatever he carries, and has it in front of him in both hands when he arrives. */
  *bring(G, v = 3.3) {
    if (!this.walk && Math.hypot(G.x - this.m.x, G.z - this.m.z) < 0.24 && Math.abs(wrap(G.yaw - this.m.yaw)) < 0.3 && dot([this.m.x - G.x, 0, this.m.z - G.z], this.dir(0, 0, 1)) < 0.14) return; const W = this.go(G, { v }), l = this.load[0]; if (!l) return yield* this.till(0.34);
    if (W.D <= 1.4) l.to(() => this.front(-0.13, 0.42, this.m.yaw)(), 0.2);
    else {
      const a = wrap(W.path.yaw(0.35) - this.m.yaw), z = wrap(G.yaw - W.path.yaw(W.D - 0.35)), h1 = z > 0 ? 0 : 1, h0 = Math.abs(a) < 0.5 ? h1 : a > 0 ? 1 : 0; this.sling(h0);
      if (h0 !== h1) { const mid = W.t0 + (W.t1 - W.t0) * 0.5; while (this.t < mid - 0.2) yield; l.to(this.front(-0.08, 0.40), 0.30, this.clear(h0)); this.both(l, 0.26, 0.28); this.one = false; yield* this.wait(0.26); this.sling(h1); }
      yield* this.till(0.40); this.one = false; l.to(this.front(-0.17, 0.38, G.yaw), 0.40, this.clear(h1)); this.both(l, 0.28, 0.34, 0.012, G.yaw);
    }
    yield* this.till(0.20);
  }
  clank(a, l) { const p = l.v.E.slice(); this.fire(() => this.noise('ladder', a, p)); }

  // ---------- the sand ladders ----------
  *pick(q) {
    const at = this.lying(q), m = this.walk?.G || this.m, L = [Math.cos(m.yaw), 0, -Math.sin(m.yaw)], up = this.front(-0.17, 0.38, m.yaw), c0 = dot([m.x - q.x, 0, m.z - q.z], at.f), c = Math.abs(c0) < 0.12 ? 0 : c0, a = c * Math.sign(dot(at.f, L) || 1), n = (() => { const c = cross(at.f, at.w); return c[1] < 0 ? mul(c, -1) : c; })(), l0 = this.load[0];      // a: how far from its middle he stands
    const tilt = (k) => () => { const E = add(at.E, n, k); return { E, f: at.f, w: unit(sub(add(at.E, at.w, 0.4), E)) }; }, mine = () => { const v = up(); return { ...v, E: add(v.E, L, -a) }; }; let l;
    if (l0) { const top = { ...at, E: add(add(at.E, n, 0.045), at.f, c) }; l0.to(() => top, 0.44); this.both(l0, 0.30, 0.28, 0.012, m.yaw); yield* this.wait(0.44); this.clank(0.35, l0); l = this.plank(() => at); } else { l = this.plank(() => at); this.both(l, 0.27, 0.42, 0.012, m.yaw, a); yield* this.wait(0.42); }
    this.change(() => { const i = this.world.items.indexOf(q); if (i >= 0) this.world.items.splice(i, 1); this.fx.ladders(); }); l.held = 1; const p = add(at.E, at.w, 0.1); this.fire(() => { this.noise('dig', 0.5, p); this.spray(p, 7, 1.1); });
    if (l0) { l0.to(up, 0.42); l.to(this.beside(l0, mul(n, -1)), a ? 0.3 : 0.10); } else { this.pull = 0.35; l.to(tilt(0.09), 0.16); yield* this.wait(0.12); l.to(tilt(0.05), 0.10); yield* this.wait(0.08); this.fire(() => this.spray(p, 9, 1.4)); l.to(mine, 0.44); }
    yield* this.wait(0.12); this.pull = 0; yield* this.wait(0.20);
  }
  /** Where ladder i lives on the roof rack. */
  slot(i, lift = 0) { if (this.truck.track) { const T = this.truck; return () => ({ E: this.on(0, 1.312 + lift, -2.205 - i * 0.045), f: [...T.toWorld([1, 0, 0])], w: [...T.toWorld([0, -1, 0])] }); } const s = i & 1 ? 1 : -1, o = i >> 1, T = this.truck, [h, a, out, lean, turn] = T.S.rack, c = Math.cos(turn), n = Math.sin(s * turn), l = Math.sin(s * lean), X = [l * c, Math.cos(lean), -l * n]; return () => ({ E: add(this.on(s * (out + o * 0.045), h + lift, 1.36 - a - o * 0.04), T.toWorld(X), 0.2), f: [...T.toWorld([n, 0, c])], w: [...T.toWorld(mul(X, -1))] }); }
  /** Held upright beside the truck, its top edge at height y. */
  aloft(s, y, x = 0.96) { const T = this.truck; if (T.track) return () => ({ E: this.on(0, lerp(1.26, 1.47, (y - 1.36) / 0.95), -2.66), f: [...T.toWorld([1, 0, 0])], w: [...T.toWorld([0, -1, 0])] }); return () => ({ E: this.on(s * x, y + (y > 2 ? T.S.rack[0] - 2.055 : 0), 1.35 - T.S.rack[1]), f: [...T.toWorld([0, 0, 1])], w: unit(T.toWorld([-s * 0.04, -1, 0])) }); }
  *rack(slots) {
    const T = this.truck, s = slots[0] & 1 ? 1 : -1, l = this.load[0], g = 0.27; l.to(this.aloft(s, 1.40), 0.32); this.hold(0, this.grip(0, l, g), 0.25); this.hold(1, this.grip(1, l, -g, 0.39), 0.26); yield* this.wait(0.28);
    l.to(this.aloft(s, 2.31), 0.40); yield* this.wait(0.12); this.hold(0, this.grip(0, l, g, 0.39), 0.24); yield* this.wait(0.24); l.to(this.slot(slots[0], T.track ? 0.09 : 0.035), 0.22); yield* this.wait(0.20);
    l.to(this.slot(slots[0]), 0.09); for (const i of slots) { yield* this.wait(0.08); const q = this.load.shift(); this.clank(0.75, q); q.held = 0; this.change(() => { this.model.ladders[i].visible = true; this.S.ladders++; }); if (this.load[0]) { this.load[0].to(this.slot(slots[1] ?? i), 0.10); this.both(this.load[0], g, 0.06, 0.39); } }
    if (this.load[0]) { this.load[0].to(this.front(), 0.45); this.both(this.load[0], 0.27, 0.3); } else { this.rest(0, 0.45); this.rest(1, 0.42); } yield* this.wait(0.10);
  }
  *unrack(slots) {
    const s = slots[0] & 1 ? 1 : -1, l = this.plank(this.slot(slots[0])), m = slots[1] !== undefined && this.plank(this.slot(slots[1])), g = 0.27, tank = this.truck.track, out = this.truck.toWorld(tank ? [0, 0, -1] : [s, 0, 0]); this.both(l, g, 0.31, 0.39); yield* this.wait(0.32);
    for (const q of this.load) q.held = 1; this.change(() => { for (const i of slots) { this.model.ladders[i].visible = false; this.S.ladders--; } }); this.clank(0.5, l); if (m) m.to(this.beside(l, out), 0.12);
    l.to(this.slot(slots[0], tank ? 0.09 : 0.04), 0.09); yield* this.wait(0.06); l.to(this.aloft(s, 2.29), 0.18); yield* this.wait(0.13); l.to(this.aloft(s, 1.36), 0.34); yield* this.wait(0.12); this.hold(0, this.grip(0, l, g), 0.20); yield* this.wait(0.19); l.to(this.front(), 0.32); this.hold(1, this.grip(1, l, -g), 0.24); yield* this.wait(0.12);
  }
  /** Stands it on its edge, tips it in front of the wheel and shoves it home with the boot. */
  *lay(q) {
    const T = this.truck, back = mul([q.fx, 0, q.fz], q.k), by = this.lying(q), near = by.E, far = add(by.E, by.w, 0.4), in0 = by.w, l = this.load[0], m = this.load[1], down = unit(off([0, -1, 0], by.f)), stood = (o) => () => ({ E: add(add(add(near, in0, -o), UP, 0.395), back, 0.11), f: by.f, w: down }), flat = (a) => ({ E: add(far, back, a), f: by.f, w: mul(in0, -1) }); void T;
    l.to(stood(0.01), 0.44); if (m) m.to(stood(0.055), 0.44); this.both(m || l, 0.25, 0.3); yield* this.wait(0.39); const h = dot(back, this.dir(1, 0, 0)) > 0 ? 1 : 0; this.hold(h, this.grip(h, l, h ? -0.2 : 0.2), 0.10); yield* this.wait(0.05);
    l.to(() => flat(0.11), 0.27); yield* this.wait(0.09); l.held = 2; if (m) { this.free(h, 9); this.hold(h, this.grip(h, m, h ? -0.25 : 0.25), 0.24); } else { this.free(0); this.free(1); } yield* this.wait(0.14); this.clank(0.8, l); const mid = [q.x, near[1] + 0.05, q.z]; this.fire(() => this.spray(mid, 8, 1.2)); if (m) m.to(this.front(), 0.42);
    // the boot
    const t0 = this.t - 0.04, on = add(add(add(near, in0, 0.03), back, 0.11), this.dir(h ? -1 : 1, 0, 0), 0.12), yaw = this.m.yaw, top = near[1] + 0.018, sole = [Math.sin(yaw), Math.cos(yaw)];
    this.kick = { s: h, at: (t, A) => { const u = t - t0; if (u > 0.60) return null; const x = lerp(A.x, on[0] - back[0] * 0.11 * smooth(0.20, 0.36, u) + sole[0] * 0.02, smooth(0, 0.18, u) * smooth(0.60, 0.40, u)), z = lerp(A.z, on[2] - back[2] * 0.11 * smooth(0.20, 0.36, u) + sole[1] * 0.02, smooth(0, 0.18, u) * smooth(0.60, 0.40, u)), w = smooth(0, 0.18, u) * smooth(0.60, 0.40, u); return { x, z, y: lerp(A.y, top, w) + 0.07 * Math.sin(PI * clamp(u / 0.18, 0, 1)) + 0.05 * Math.sin(PI * clamp((u - 0.40) / 0.20, 0, 1)), yaw: A.yaw, pitch: A.pitch * (1 - w), roll: A.roll * (1 - w) }; } };
    yield* this.wait(0.16); l.to(() => flat(0), 0.16); this.lean = h ? 0.05 : -0.05; yield* this.wait(0.15); this.clank(0.6, l); this.fire(() => this.spray(mid, 5, 0.9)); this.load.shift(); l.held = 0; const it = { x: q.x, z: q.z, fx: q.fx, fz: q.fz, y: q.y, top: q.top, mud: q.mud }; this.change(() => { this.world.items.push(it); this.fx.ladders(); }); this.lean = 0;
  }
  /** The shortest round of all the places, never more than two ladders at a time. */
  round(take, put, end, mixed) {
    const P = [[this.m.x, this.m.z]], add1 = (G) => P.push([G.x, G.z]) - 1; for (const t of take) t.n = t.at.map(add1); for (const t of put) t.n = [add1(t.at)]; const z = add1(end), W = this.web(P); for (const t of take) if (t.at.length > 1) { const ok = t.at.map((G) => W.free([G.x, G.z])); if (ok[0] !== ok[1]) { t.at = [t.at[ok[0] ? 0 : 1]]; t.n = [t.n[ok[0] ? 0 : 1]]; } }
    let best = 1e9, plan = []; const seek = (at, load, T, U, c, L) => { if (c >= best) return; if (!load && !T.some(Boolean)) { c += W.far(at, z) * (mixed ? 1 : 0.15); if (c < best) { best = c; plan = L; } return; }
      if (load < 2 && (mixed || !load)) T.forEach((n, i) => { if (n) take[i].n.forEach((k, j) => { const a = Math.min(n, 2 - load); seek(k, load + a, T.with(i, n - a), U, c + W.far(at, k) + 1.5, [...L, { t: take[i], G: take[i].at[j], a }]); }); });
      if (load) U.forEach((n, i) => { if (n) { const a = Math.min(n, load), k = put[i].n[0]; seek(k, load - a, T, U.with(i, n - a), c + W.far(at, k) + 1.5, [...L, { p: put[i], G: put[i].at, a }]); } }); };
    seek(0, 0, take.map((t) => t.c), put.map((t) => t.c), 0, []); return plan;
  }
  racks(ok, back) { if (this.truck.track) { const l = (back ? [0, 1, 2, 3] : [3, 2, 1, 0]).filter(ok); return l.length ? [{ s: 1, l, c: l.length, at: this.spot(0, -3.0, 0, { wide: 0.16, split: 0.05 }) }] : []; } return [-1, 1].map((s) => { const l = [0, 1, 2, 3].filter((i) => (i & 1 ? 1 : -1) === s && ok(i)); return { s, l, c: l.length, at: this.spot(s * 1.28, 1.44 - this.truck.S.rack[1], -s * PI / 2, { wide: 0.16, split: 0.05 }) }; }).filter((r) => r.c); }
  beside0(q, e, r = 0.62, a = 0) { return { x: q.x + q.fz * e * r + q.fx * a, z: q.z - q.fx * e * r + q.fz * a, yaw: Math.atan2(-q.fz * e, q.fx * e), wide: 0.17, split: 0.06 }; }
  *collect() {
    yield* this.leave(); const V0 = this.model.ladders.map((l) => l.visible), N = Math.min(4, V0.filter(Boolean).length + this.world.items.length), T = this.truck, wheel = (G) => { const b = T.toBody([G.x - T.p[0], 0, G.z - T.p[2]]); return Math.abs(b[0]) < 1.8 && Math.min(Math.abs(b[2] - 1.35), Math.abs(b[2] + 1.45)) < 0.67; },      // beside a wheel there is no room to bend down
      take = this.world.items.map((q) => ({ q, c: 1, at: [1, -1].map((e) => [0, 0.25, -0.25, 0.45, -0.45, 0].map((a) => this.beside0(q, e, 0.74, a)).find((G, i) => i > 4 || !wheel(G))) })), put = this.racks((i) => i < N && !V0[i], true);
    for (const a of this.round(take, put, this.spot(...this.step), true)) { yield* this.bring(a.G); if (a.t) yield* this.pick(a.t.q); else yield* this.rack(a.p.l.splice(0, a.a)); }
  }
  *spread() {
    yield* this.leave(); const T = this.truck, n = this.S.ladders, take = this.racks((i) => this.model.ladders[i].visible).map((r) => ({ ...r, at: [r.at] })), put = T.beds().slice(0, n).map(({ side, ...q }) => ({ q, c: 1, at: this.beside0(q, side, 0.63) }));
    for (const a of this.round(take, put, this.spot(...this.step), false)) { yield* this.bring(a.G); if (a.t) yield* this.unrack(a.t.l.splice(0, a.a)); else yield* this.lay(a.p.q); }
  }

  // ---------- the cable ----------
  /** The strop round a tree as fx.strop ties it (f: angle round the trunk, 0 towards the truck): the shackle, a place to stand on either side of it, the way round the back. */
  knot(t, double) {
    const a = this.truck.fairlead(), l = Math.hypot(a[0] - t.x, a[2] - t.z), d = [(a[0] - t.x) / l, 0, (a[2] - t.z) / l], L = [-d[2], 0, d[0]], a0 = Math.atan2(d[2], d[0]), y = this.world.height(t.x, t.z) + (t.grip ?? 0.85), r = t.r + 0.02, fin = this.finned(t);
    const at = (f, q = r) => [t.x + Math.cos(a0 + f) * q, y, t.z + Math.sin(a0 + f) * q], e = at(0, r + 0.42), bark = (f) => { const b = fin && a0 + f + fin.yaw; return fin ? fin.r * (1 + 2.1 * Math.max(0, Math.cos(5 * b + 0.5 * Math.sin(2 * b))) ** 3) : r; }, R = fin ? fin.r * 3.1 + 0.50 : r + 0.56, one = len(sub(e, at(0.62))) / (r * (TAU - 1.24));
    const K = [1, -1].map((s) => { let best = 1e9, G; for (let u = -0.3; u < 1.3; u += 0.1) for (let w = 0.42; w < 0.78; w += 0.06) { const p = add(add(e, L, s * w * Math.cos(u)), d, w * Math.sin(u)), x = p[0] - t.x, z = p[2] - t.z, f = wrap(Math.atan2(z, x) - a0), c = w + 0.25 * Math.abs(u) + 8 * Math.max(0, Math.max(...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => bark(f + i * 0.08))) + (fin ? 0.34 : 0.24) - Math.hypot(x, z)); if (c < best) { best = c; G = { x: p[0], z: p[2], f, yaw: Math.atan2(e[0] - p[0], e[2] - p[2]), wide: 0.14, split: 0.10 }; } } return G; });      // clear of the buttresses
    const n = 14, f0 = K[0].f + 0.25, f1 = TAU + K[1].f - 0.25, way = [[K[0].x, K[0].z], ...Array.from({ length: n + 1 }, (_, i) => at(lerp(f0, f1, i / n), R)).map((p) => [p[0], p[2]]), [K[1].x, K[1].z]];
    return { t, d, e, at, K, way, v: Math.min(3.4, 1.1 + 1.5 * R), hook: double ? add(e, d, 0.12) : e, part: (f) => (one + clamp((f - 0.62) / (TAU - 1.24), 0, 1)) / (1 + 2 * one), first: one / (1 + 2 * one), angle: (p) => { const x = p[0] - t.x, z = p[2] - t.z, q = Math.hypot(x, z), f = wrap(Math.atan2(z, x) - a0 - PI) + PI; return clamp(f - Math.acos(Math.min(1, r / q)), 0.05, TAU - 0.62); } };
  }
  /** One hand at a place. */
  touch(s, get, T, o, via) { this.hold(s, () => ({ p: get(), b: this.dir(s ? 0.9 : -0.9, 0.1, 0.4), f: 1, w: 0, e: 0, k: 1, ...o }), T, via); }
  /** The hook is in that hand now, with so many lines on it. */
  take(s, n) { this.hook = Object.assign(new Track(() => ({ p: this.hands[s].v.p }), mixHook), { n, by: s + 1 }); }
  /** The hook out of its place at the bumper; for a double line it is clipped to the bumper and he takes the block. */
  *unship(n) {
    const T = this.truck; yield* this.bring(this.spot(n > 1 ? 0.14 : -0.10, 2.76, 2.4, { wide: 0.13, split: 0.12 }), 3.4); this.touch(1, () => T.fairlead(), 0.40); yield* this.wait(0.42);
    this.take(1, 1); this.fire(() => this.noise('clank', 0.5, T.fairlead()));
    if (n > 1) { this.touch(1, () => this.on(T.S.clip[0], T.S.clip[1], T.S.clip[2] + 0.04), 0.32); yield* this.wait(0.34); this.fire(() => this.noise('clank', 0.7, this.on(...T.S.clip))); this.hook.n = 2; }
  }
  /** Running with the hook in his right hand and the cable coming after him, or going ahead of him to the truck. */
  haul(G, back, o) { const W = this.go(G, { v: 3.7, ...o }); this.hold(1, () => ({ p: this.me(-0.32, 0.86, back ? 0.24 : -0.22), b: this.dir(0, back ? 0 : 0.2, 1), f: 1, w: 0, e: 0, k: 0.1 }), 0.4); this.pull = back ? 0 : -0.35; return W; }
  *cable({ t, double }) {
    if (this.seat) this.strop = -1; yield* this.leave(); const T = this.truck, n = double && 2 * Math.hypot(...[0, 2].map((i) => this.knot(t, true).hook[i] - T.fairlead()[i])) <= SPEC.winch.max - 0.6 ? 2 : 1, k = (this.tie = this.knot(t, n > 1)), W = this.world, low = [k.hook[0], W.height(k.hook[0], k.hook[2]) + 0.04, k.hook[2]];
    yield* this.unship(n); this.mine = t; this.haul(k.K[0]); this.strop = -1; yield* this.till(0.30); this.pull = 0;
    this.touch(1, () => this.me(-0.14, 0.50, 0.42), 0.38); yield* this.wait(0.38); this.free(1, 0.25); yield* this.wait(0.03); this.hook.by = 0; this.hook.to(() => ({ p: low }), 0.24);
    // the strop comes off his shoulder and goes round the tree with him
    this.touch(1, () => this.me(-0.02, 1.30, 0.24), 0.26); this.touch(0, () => k.e, 0.30); yield* this.wait(0.26); this.fire(() => this.fx.strop(t, T.fairlead(), n > 1)); this.strop = 0.05;
    this.go(k.K[1], { v: k.v, way: k.way }); this.hold(1, () => ({ p: this.me(-0.40, 1.04, 0.10), b: this.dir(0, 0.5, 1), f: 1, w: 0, e: 0.1, k: 0.35 }), 0.35); this.rest(0, 0.5); this.aim = () => this.hands[1].v.p;
    while (this.walk.t1 - this.t > 0.30) { this.strop = Math.max(this.strop, k.angle(this.hands[1].v.p)); yield; } this.aim = null;
    this.touch(1, () => k.e, 0.30, { k: 0.12 }); this.touch(0, () => low, 0.46); for (let i = 0; i < 30; i++) { this.strop = Math.max(this.strop, k.angle(this.hands[1].v.p)); yield; }
    this.take(0, n); this.touch(0, () => k.hook, 0.36); yield* this.wait(0.36); this.strop = 7; yield* this.wait(0.12); this.mine = null;
  }
  /** The hook off again and home, whatever it is on. */
  *stow(unhook) {
    const T = this.truck, { target, parts: n } = T.lineSet, t = !target.truck && this.S.tree, a = T.fairlead(), h = T.anchor(), ned = target.truck; yield* this.leave(); const k = t && (this.tie = this.knot(t, n > 1)); this.mine = t || null;
    const d = k ? k.d : unit([a[0] - h[0], 0, a[2] - h[2]]), R = [d[2], 0, -d[0]], G = k ? k.K[1] : ned ? this.nedAt(h) : { ...((p) => ({ x: p[0], z: p[2] }))(add(add(h, R, 0.42), d, 0.1)), yaw: Math.atan2(-R[0], -R[2]), wide: 0.13 };
    yield* this.bring(G, 3.6); this.touch(1, () => h, 0.36); if (k) this.touch(0, () => k.e, 0.34); yield* this.wait(0.40); this.take(1, n); this.loose = true; this.fire(() => { unhook(); if (t) this.fx.strop(t, a, n > 1); });
    if (k) { this.strop = 17; this.touch(1, () => this.me(-0.30, 0.86, 0.22), 0.3, { k: 0.2 }); this.hold(0, () => ({ p: this.me(0.16, 1.05, 0.30), b: this.dir(-1, 0, 0), f: 1, w: 0, e: 0, k: 0.5 }), 0.3); for (let i = 1; i <= 24; i++) { this.strop = 10 + lerp(TAU - 0.62, 0.62, i / 24); yield; } this.touch(0, () => this.me(0.04, 1.32, 0.22), 0.2); yield* this.wait(0.13); this.fire(() => this.fx.clearGear()); this.strop = -1; this.rest(0, 0.5); }
    if (ned && G.far) yield* this.over(ned, -1, G.r);
    this.haul(this.spot(-0.30, 2.82, 2.7, { wide: 0.13, split: 0.10 }), 1); yield* this.till(0.30); this.touch(1, () => T.fairlead(), 0.34); yield* this.wait(0.36); this.hook = null; this.fire(() => this.noise('clank', 0.6, T.fairlead())); this.free(1); this.mine = null;
    this.go(this.spot(...this.step), { v: 3.2 }); while (this.walk && Math.abs(T.toBody([this.m.x - T.p[0], 0, this.m.z - T.p[2]])[0]) < 1.15) yield;                     // the job is done when he is out from in front of the truck
  }
  /** Beside the Dutch truck, within reach of h, on the side where that edge is: at his roof, or between his wheels. r: the way out from him there. far: we stand on the other side of him, and the hook has to go over the top. */
  nedAt(h) {
    const n = this.ned, T = this.truck, f = n.toWorld([0, 0, 1]), o = [h[0] - n.p[0], 0, h[2] - n.p[2]], l = Math.hypot(f[0], f[2]) || 1, k = (o[0] * f[0] + o[2] * f[2]) / l / l, q = unit([o[0] - f[0] * k, 0, o[2] - f[2] * k]), y = n.toBody([h[0] - n.p[0], h[1] - n.p[1], h[2] - n.p[2]])[1], down = Math.abs(n.up) < 0.75, p = add(h, q, !down ? 0.55 : y > 0 ? 0.72 : 0.62);
    return { x: p[0], z: p[2], yaw: Math.atan2(-q[0], -q[2]), wide: 0.14, split: 0.12, r: q, far: down && dot(q, [T.p[0] - n.p[0], 0, T.p[2] - n.p[2]]) < 0 };
  }
  /** The hook flies over the truck that lies there, e 1: to the far side, which is the way r, -1: back to ours. */
  *over(ned, e, r) {
    const rest = ned.point([0.66 * (ned.R[3] < 0 ? -1 : 1), 1.12, -0.1]), c = ned.point([0, 0, -0.1]), b = add(c, r, -1.45), G = { x: b[0], z: b[2], yaw: Math.atan2(r[0], r[2]), wide: 0.15, split: 0.22 }, ground = [b[0], this.world.height(b[0], b[2]) + 0.04, b[2]];
    if (e > 0) { this.haul(G); yield* this.till(0.25); this.pull = 0; }
    this.touch(1, () => add(this.sh[1], this.dir(-0.12, -0.44, -0.38)), 0.30, { k: 0.25 }); yield* this.wait(0.28); this.pull = -0.5; this.touch(1, () => add(this.sh[1], this.dir(0.02, 0.44, 0.44)), 0.32, { k: 0.3, s: 1 }, () => this.dir(-0.05, -0.60, 0.05)); yield* this.wait(0.25);      // underarm, past the knee and up
    const from = this.hands[1].v.p.slice(), to = e > 0 ? rest : ground, t0 = this.t, F = 0.62; this.hook.by = 0; this.hook.set(() => { const u = Math.min(1, (this.t - t0) / F); return { p: add(mix(from, to, u), UP, 4 * u * (1 - u) * 0.75) }; }); this.free(1); this.pull = 0; yield* this.wait(0.12); const n = this.hook.n; this.jobs.push(this.lands(to, F - 0.12, e)); if (e > 0) return;
    yield* this.bring(G, 3.6); this.touch(1, () => ground, 0.42); yield* this.wait(0.42); this.take(1, n);
  }
  *lands(p, T, e) { yield* this.wait(T); this.fire(() => this.noise(e > 0 ? 'clank' : 'dig', 0.5, p)); }
  *dutch(at) {
    yield* this.leave(); yield* this.unship(1); const { ned } = this, h = ned.point(at), G = this.nedAt(h);
    if (G.far) { yield* this.over(ned, 1, G.r); yield* this.bring(G, 3.7); const q = this.hook.v.p; this.touch(1, () => q, 0.34); yield* this.wait(0.34); this.take(1, 1); } else { this.haul(G); yield* this.till(0.25); this.pull = 0; }
    this.touch(1, () => ned.point(at), 0.30); this.touch(0, () => ned.point(at[1] > 0 ? [at[0] * 0.99, 2.18 - SPEC.cg, at[2] - 0.30] : [at[0], at[1], at[2] - 0.34]), 0.34); yield* this.wait(0.42);                 // the other on the rail of the rack, or on the sill
  }

  // ---------- running a job ----------
  /** Something that happens at this moment of the work: at once, or when the picture gets there. */
  fire(fn) { if (this.plan) this.plan.push([this.rows.length, fn]); else fn(); }
  /** The same for what he changes in the world, which the rest of the plan must know. */
  change(fn) { fn(); this.plan?.push([this.rows.length, fn]); }
  /** Works the whole job through at once and keeps the pictures. Returns the seconds it takes. */
  start(kind, o = {}) {
    const { S, world, model, truck } = this, items = [...world.items], racked = model.ladders.map((l) => l.visible), n = S.ladders, g = this[kind](o);
    this.fill(); this.rows = [this.row.slice()]; this.plan = []; this.job = null; this.jobs = []; this.from = { p: [...truck.p], h: this.head, n: this.ned.point(CAGE) };
    try { while (!g.next().done && this.rows.length < 7200) { this.tick(); this.rows.push(this.row.slice()); } } finally { world.items.splice(0, 9, ...items); model.ladders.forEach((l, i) => { l.visible = racked[i]; }); S.ladders = n; this.fx.ladders(); this.events = this.plan; this.plan = null; this.jobs = [this.perch ? this.stay() : this.home()]; this.loose = false; }
    return (this.rows.length - 1) * DT / PACE;
  }
  /** The time is up: whatever the picture has not got to yet happens now, and he goes on by himself. */
  end() { if (!this.rows) return; for (const [, f] of this.events) f(); this.events = []; this.rows = null; this.acc = 0; if (this.drift(this.row) > 0.02) this.adopt(this.row); this.was.set(this.row); this.out.set(this.row); }
  /** The truck has moved, or the game says stop: he drops what he has where he stands. */
  cancel() {
    const P = this.out, at = (i) => [P[i], P[i + 1], P[i + 2]]; this.drift(P); this.rows = null; this.events = []; this.acc = 0; this.adopt(P);
    for (let i = 0; i < 2; i++) { const a = PLANK + i * 10; if (P[a + 9] < 0.5) continue; const c = add(at(a), at(a + 6), 0.2), l = Math.hypot(P[a + 3], P[a + 5]) || 1; this.world.items.push({ x: c[0], z: c[2], fx: P[a + 3] / l, fz: P[a + 5] / l }); this.noise('ladder', 0.8, c); } this.fx.ladders();
    if (!this.truck.lineSet) this.fx.clearGear(); this.strop = P[STROP] < 0 ? -1 : 0; this.seat = P[SEAT]; this.perch = P[PERCH]; this.flank = P[FLANK]; this.stride(); this.fill(); this.was.set(this.row); this.jobs = [this.home()];
  }
  /** Goes on by himself from the posture in P. */
  adopt(P) {
    const { m, b } = this, at = (i) => [P[i], P[i + 1], P[i + 2]]; this.walk = this.kick = this.hook = null; this.one = false; this.pull = this.lean = 0; this.load = [];
    Object.assign(m, { x: P[0], y: P[1], z: P[2], yaw: P[3], hill: 0, v: {}, foot: [0, 1].map((s) => { const i = FOOT + s * 8; return { x: P[i], y: P[i + 1], z: P[i + 2], yaw: P[i + 3], pitch: P[i + 4], roll: P[i + 5], sink: 0 }; }) }); Object.assign(b, { side: P[4] / this.k, up: P[5] / this.k, fwd: P[6] / this.k, hp: P[8], cy: P[10], cp: P[11], cr: P[12], ny: P[13], np: P[14], pull: 0, tip: 0, low: 0, v: {} });
    [0, 1].forEach((s) => { const i = ARM + s * 9, v = { p: at(i), b: at(i + 3), f: P[i + 6], w: P[i + 7], e: P[i + 8], k: 0 }; this.hands[s].set(() => v); this.rest(s, 0.5); });
  }
  update(dt) {
    this.swish(dt); this.weigh(dt); const { S, truck, last } = this, [x, , z] = truck.p; this.last = [x, z]; if (last && Math.hypot(x - last[0], z - last[1]) > 2.5 || !this.rows && this.seat < 1 && truck.speed > 2 && Math.hypot(x - this.m.x, z - this.m.z) > 25) return this.reset();                    // set down somewhere else by the support crew, or gone without him: he jumped on behind
    if (this.rows) {
      this.job ||= S.job; if (!this.job || S.job !== this.job) this.cancel(); else { const t = Math.min((this.job.all - this.job.t) / DT * PACE, this.rows.length - 1); while (this.events.length && this.events[0][0] <= t) this.events.shift()[1](); this.between(this.rows[Math.floor(t)], this.rows[Math.min(this.rows.length - 1, Math.floor(t) + 1)], t % 1); return this.watch(dt, t); }
    }
    if (this.seat < 1 || this.jobs.length) { this.acc += dt; while (this.acc >= DT) { this.acc -= DT; this.was.set(this.row); this.tick(); } this.between(this.was, this.row, this.acc / DT); }
    this.watch(dt);
  }
  /** Loose hair hangs on a spring: it trails when she runs, bounces with every step and swings on when she stops. */
  swish(dt) {
    const { fig, out: P } = this; if (!fig.sway || !(dt > 0)) return; dt = Math.min(dt, 0.033); const h = [P[0], P[1] + P[5], P[2], P[3] + P[13]], q = (this.hair ||= { h, a: 0, b: 0, x: 0, y: 0 }), v = h.map((c, i) => (i < 3 ? c - q.h[i] : wrap(c - q.h[i])) / dt), s = Math.sin(P[3]), c = Math.cos(P[3]); q.h = h; if (Math.hypot(v[0], v[1], v[2]) > 11) v.fill(0);
    const a = clamp(-0.07 * (v[0] * s + v[2] * c) - 0.45 * v[1], -0.4, 0.4), b = clamp(-0.06 * (v[0] * c - v[2] * s) - 0.10 * v[3], -0.35, 0.35), w = 13; q.x += (w * w * (a - q.a) - 0.7 * w * q.x) * dt; q.a += q.x * dt; q.y += (w * w * (b - q.b) - 0.7 * w * q.y) * dt; q.b += q.y * dt; fig.sway[0] = q.a; fig.sway[1] = q.b;
  }
  /** The numbers between two pictures. What was just picked up or put down does not fly there. */
  between(A, B, t) { const o = this.out; for (let i = 0; i < ROW; i++) o[i] = A[i] + (B[i] - A[i]) * t; for (const i of [3, FOOT + 3, FOOT + 11]) o[i] = A[i] + wrap(B[i] - A[i]) * t; for (const [i, n] of [[PLANK, 9], [PLANK + 10, 9], [HOOK, 3]]) if ((A[i + n] > 0) !== (B[i + n] > 0)) { const S = A[i + n] > 0 ? A : B; for (let k = 0; k <= n; k++) o[i + k] = S[i + k]; } o[STROP] = B[STROP]; o[HELD] = B[HELD]; o[FLANK] = B[FLANK]; }
  /** The cable to h, over the edge of the Dutch truck if that lies in its way. */
  rope(h, slack, pull) {
    const [l1, l2] = this.fx.lines, a = this.truck.fairlead(), c = this.ned.point([0.90, -0.32, -0.1]), X = h[0] - a[0], Z = h[2] - a[2], x = c[0] - a[0], z = c[2] - a[2], l = X * X + Z * Z, u = (x * X + z * Z) / l;
    if (u > 0 && u < 1 && Math.abs(x * Z - z * X) < 1.6 * Math.sqrt(l) && c[1] > lerp(a[1], h[1], u)) { this.fx.cable(l1, a, c, slack, pull); this.fx.cable(l2, c, h, 0, 1e5); } else this.fx.cable(l1, a, h, slack, pull);
  }
  /** The trucks may slip a little after the plan is made: beside ours he goes with it, and what his hands do on either of them stays on it. Returns how far he was moved. */
  drift(P) {
    const n = P[NEAR], { from, truck: T } = this, far = T.track ? 0.22 : 0, a = wrap(this.head - from.h), c = Math.cos(a), s = Math.sin(a), q = T.p, o = from.p, l = Math.abs(a) + len(sub(q, o)), e = sub(this.ned.point(CAGE), from.n), at = (i) => [P[i], P[i + 1], P[i + 2]];
    if (l > 1e-3) {
      for (const i of [ARM, ARM + 9, PLANK, PLANK + 10, HOOK, FOOT, FOOT + 8, 0]) {
        const [x, y, z] = sub(at(i), o), b = T.toBody([x, y, z]), h = i < ARM && i ? this.world.height(P[i], P[i + 2]) : 0, k = i < ARM ? 0 : smooth(1.35 + far, 1.05 + far, Math.abs(b[0])) * smooth(2.75, 2.45, Math.abs(b[2] + 0.1)) * smooth(-0.55, -0.35, b[1]), w = lerp(n, 1, k); P[i] += w * (c * x + s * z + q[0] - P[i]); P[i + 1] += k * (q[1] - o[1]); P[i + 2] += w * (c * z - s * x + q[2] - P[i + 2]); if (h) P[i + 1] += this.world.height(P[i], P[i + 2]) - h; }
      for (const i of [3, FOOT + 3, FOOT + 11]) P[i] += n * a;
    }
    if (len(e) > 1e-3) for (const i of [ARM, ARM + 9, HOOK]) { const k = smooth(1.3, 0.6, len(sub(at(i), from.n))); for (let j = 0; j < 3; j++) P[i + j] += k * e[j]; }
    return n * l;
  }
  /** The film shows a turret that points ahead. Here he comes round with it, looks about, and gives way when she lurches. */
  turned(P) {
    const T = this.truck, g = T.gun, k = smooth(0.55, 0.8, P[SEAT]), a = (g ? g.yaw : 0) * k, c = Math.cos(a), s = Math.sin(a), R = T.S.ring, t = T.t || 0, in1 = smooth(0.9, 1, P[SEAT]);
    const go = (i, y) => { const b = T.toBody([P[i] - T.p[0], P[i + 1] + y - T.p[1], P[i + 2] - T.p[2]]), x = b[0], z = b[2] - R, p = T.point([c * x + s * z, b[1], c * z - s * x + R]); P[i] = p[0]; P[i + 1] = p[1] - y; P[i + 2] = p[2]; }, dir = (i) => { const b = T.toBody([P[i], P[i + 1], P[i + 2]]), w = T.toWorld([c * b[0] + s * b[2], b[1], c * b[2] - s * b[0]]); P[i] = w[0]; P[i + 1] = w[1]; P[i + 2] = w[2]; };
    go(0, P[5]); for (const i of [FOOT, FOOT + 8, ARM, ARM + 9]) go(i, 0); for (const i of [3, FOOT + 3, FOOT + 11]) P[i] += a; for (const i of [ARM + 3, ARM + 12]) dir(i);
    // he stays upright while she tips, and nods with the gun
    const roll = Math.asin(clamp(T.R[3], -1, 1)), pitch = Math.asin(clamp(T.R[5], -1, 1)), u = c * pitch + s * roll, kick = g ? g.back : 0; P[8] += in1 * (0.35 * u); P[11] += in1 * (0.15 * u + 1.1 * kick); P[14] += in1 * (0.8 * kick - 0.1 * u); P[13] += in1 * 0.55 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1) * (g && Math.abs(g.yaw) > 0.05 ? 0.3 : 1);
  }
  /** Puts him, his door and what he carries where the numbers say. */
  draw() {
    const P = this.show, { fig, truck, fx, S } = this, tank = !!truck.track, sits = this.out[SEAT] >= 1, on = !sits || (tank && truck.up > 0.5 && !(S.cam === 2 && (S.mode === 'drive' || (S.mode === 'pause' && !S.orbit)))), e = V(); P.set(this.out); if (tank && sits && on) this.ride(P, 1); fig.mesh.visible = on; this.model.seat(sits, S.mode !== 'foot' && S.back !== 'foot'); this.gate.rotation.y = 1.19 * ajar(P[SEAT]); this.sash.visible = on && P[STROP] < 0; this.iron.visible = on && P[HOOK + 3] > 0;
    if (truck.lineSet?.target.truck) this.rope(truck.anchor(), Math.max(0, truck.winch.out - truck.lineLen()), truck.winch.tension);
    this.strand.visible = false; this.planks.forEach((m, i) => { m.visible = on && P[PLANK + i * 10 + 9] > 0.5; }); if (!on) return;
    if (this.rows && !sits) this.drift(P); if (tank && P[SEAT] > 0.5) this.turned(P); if (P[PERCH] > 0) this.cling(P, P[PERCH], P[FLANK]);
    fig.pose(P); const p = fig.mesh.position, U = fig.U; U.uFresh.value = this.dip; U.uWet.value = this.world.wet;
    this.planks.forEach((m, i) => { if (!m.visible) return; const a = PLANK + i * 10, E = [P[a], P[a + 1], P[a + 2]], f = unit([P[a + 3], P[a + 4], P[a + 5]]), w = unit(off([P[a + 6], P[a + 7], P[a + 8]], f)), X = mul(w, -1), Y = cross(f, X), c = add(E, w, 0.2); m.matrix.set(X[0], Y[0], f[0], c[0], X[1], Y[1], f[1], c[1], X[2], Y[2], f[2], c[2], 0, 0, 0, 1); });
    if (this.sash.visible) { this.sash.matrix.fromArray(fig.skel.boneMatrices, BONE.chest * 16); const k = this.sash.matrix.elements; k[12] += p.x; k[13] += p.y; k[14] += p.z; }
    if (this.iron.visible) { const s = P[HELD], h = s ? add([p.x, p.y, p.z], fig.at['bar' + (s - 1)]) : [P[HOOK], P[HOOK + 1], P[HOOK + 2]], a = truck.fairlead(), two = P[HOOK + 3] > 1.5; this.rope(h, 0.25, 60); if (two) fx.cable(fx.lines[1], truck.on(...truck.S.clip), h, 0.25, 60); this.iron.position.set(...h); this.iron.quaternion.setFromUnitVectors(V(0, 1, 0), e.set(a[0] - h[0], a[1] - h[1], a[2] - h[2]).normalize()); }
    const w = P[STROP], k = this.tie; if (w > 0 && !truck.lineSet && fx.gear.children.length) { const f = w % 10, all = f >= 7, a = all ? 0 : Math.floor(64 * k.first), b = all ? 64 : Math.floor(64 * k.part(f)); fx.gear.children.forEach((c, i) => { if (i) c.visible = all; else c.geometry.setDrawRange(a * 30, Math.max(0, b - a) * 30); }); if ((this.strand.visible = w < 7)) fx.cable(this.strand, k.at(Math.max(0.62, w - 0.1)), [P[ARM + 9], P[ARM + 10], P[ARM + 11]], 0, 1e5); }
  }
  /** How the chase view should turn so that the work can be seen: beside him while he is at the truck, else so far that the truck does not hide him. */
  watch(dt, t) {
    const { S, truck, view: v } = this, busy = t !== undefined && S.cam === 0 && S.mode === 'drive' && this.look.t > 1.5, k = 1 - Math.exp(-dt * 2); let a = 0, up = 0, x = 0, z = 0;
    if (busy) {
      const R = this.rows[Math.min(this.rows.length - 1, Math.floor(t + 40))], [X, , Z] = truck.toBody([R[0] - truck.p[0], 0, R[2] - truck.p[2]]), d = Math.hypot(X, Z), n = Math.min(0.35, 2.6 / (d || 1)), by = smooth(7, 3, Math.abs(Z)); if (Math.abs(X) > 0.7) v.s = X < 0 ? 1 : -1; let best = 1e9;
      for (let q = -2.2; q < 2.25; q += 0.1) {                                // from there: is he in the picture, and is the truck in the way?
        const s = Math.sin(q), c = Math.cos(q), cx = X * n - s * 7.4, cz = Z * n - c * 7.4, dx = X - cx, dz = Z - cz, out = Math.abs(Math.atan2(dx * c - dz * s, dx * s + dz * c)); let t0 = 0, t1 = 1;
        for (const [p, e, l, h] of [[cx, dx, -1.25, 1.25], [cz, dz, -2.9, 2.6]]) { const u = (l - p) / (e || 1e-9), w = (h - p) / (e || 1e-9); t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
        const cost = Math.abs(q - v.s * 0.95 * by) + (t0 < t1 ? 1.5 : 0) + 6 * Math.max(0, out - 0.42) + 0.2 * Math.abs(q - v.a); if (cost < best) { best = cost; a = q; }
      }
      up = d > 6 ? 0.10 : 0.06; x = (R[0] - truck.p[0]) * n; z = (R[2] - truck.p[2]) * n;
    } else if (this.perch && S.cam === 0 && S.mode === 'drive' && this.look.t > 1.5) a = -0.5 * this.flank * this.perch * smooth(2.2, 0.7, Math.abs(truck.speed));      // out on her side: from straight behind the load would hide him. On the move the view goes back there
    v.a += (a - v.a) * k; v.up += (up - v.up) * k; v.x += (x - v.x) * k; v.z += (z - v.z) * k;
  }
}
const CAGE = [0.717, 2.0 - SPEC.cg, -0.25];                      // where he works on the Dutch truck
/** The door while he gets in: open, in, shut. */
const ajar = (u) => smooth(0.02, 0.26, u) * smooth(0.97, 0.74, u);
/** Up her left side: a boot on the fourth road wheel, on the bin, on the roof of the turret, and down through the hatch. */
const SIDE_TANK = [1.56, -0.75, -1.57], HATCH = {
  body: prof([[0, 1.56, -0.75, -1.57, 0.955, 0.04, 0, 0, 0.12, 0, 0, 0.10], [0.14, 1.50, -0.74, -1.57, 0.95, 0.10, 0, 0, 0.22, 0, 0, 0.10], [0.30, 1.36, -0.70, -1.57, 1.40, 0.22, 0, 0.05, 0.42, 0.05, 0, 0.20], [0.42, 1.22, -0.74, -1.57, 1.62, 0.36, 0, -0.05, 0.72, 0, 0, 0.40], [0.52, 1.04, -0.78, -1.57, 1.98, 0.30, 0, 0, 0.66, 0, 0, 0.40], [0.64, 0.86, -0.80, -1.45, 2.34, 0.34, 0, 0, 0.74, 0, 0, 0.50], [0.76, 0.62, -0.82, -1.0, 2.62, 0.24, 0, 0, 0.62, 0, 0, 0.70], [0.88, 0.40, -0.84, -0.3, 2.14, 0.10, 0, 0, 0.30, 0, 0, 0.35], [1, 0.36, -0.83, 0, 1.640, 0, 0, 0, 0.08, 0, 0, 0.06]]),
  foot: [prof([[0, 1.60, 0, -0.64, -1.47, 0], [0.09, 1.60, 0, -0.64, -1.47, -0.4], [0.17, 1.42, 0.48, -0.61, -1.5, -0.3], [0.24, 1.21, 0.665, -0.60, -1.57, 0], [0.44, 1.21, 0.665, -0.60, -1.57, -0.2], [0.52, 1.10, 1.30, -0.62, -1.57, -0.8], [0.61, 0.74, 1.945, -0.64, -1.57, 0], [0.78, 0.70, 1.945, -0.64, -1.3, 0], [0.86, 0.48, 1.90, -0.72, -0.6, 0.2], [0.94, 0.45, 1.05, -0.80, -0.1, 0], [1, 0.45, 0.70, -0.80, 0.12, 0]]),
    prof([[0, 1.60, 0, -0.86, -1.67, 0], [0.34, 1.60, 0, -0.86, -1.67, -0.5], [0.43, 1.36, 0.95, -0.88, -1.6, -0.5], [0.50, 1.06, 1.315, -0.90, -1.57, 0], [0.64, 1.06, 1.315, -0.90, -1.57, -0.3], [0.72, 0.86, 2.02, -0.94, -1.4, -0.4], [0.78, 0.66, 1.945, -0.98, -1.2, 0], [0.82, 0.60, 1.945, -0.98, -0.9, -0.2], [0.89, 0.34, 1.80, -0.86, -0.3, 0], [0.95, 0.27, 1.02, -0.80, -0.1, 0], [1, 0.27, 0.70, -0.80, -0.12, 0]])],
  hand: [prof([[0, 1.40, 0.85, -0.50, 0, 0, -1, 0.3], [0.13, 1.17, 1.36, -0.50, 0, 0, -1, 0.5], [0.40, 1.12, 1.335, -0.50, 0, 0, -1, 0.9], [0.50, 0.76, 2.02, -0.42, 0, 0, -1, 0.4], [0.68, 0.72, 1.985, -0.40, 0, 0, -1, 0.7], [0.80, 0.66, 2.10, -0.50, -0.5, 0, -0.8, 0.5], [0.90, 0.64, 2.07, -0.66, -0.5, 0, -0.8, 0.8], [1, 0.63, 2.06, -0.70, -0.6, 0, -0.8, 0.9]]),
    prof([[0, 1.40, 0.85, -1.00, 0, 0, 1, 0.3], [0.13, 1.17, 1.36, -1.00, 0, 0, 1, 0.5], [0.44, 1.12, 1.335, -1.02, 0, 0, 1, 0.9], [0.55, 0.76, 2.02, -1.14, 0, 0, 1, 0.4], [0.70, 0.72, 1.985, -1.12, 0, 0, 1, 0.7], [0.82, 0.30, 2.18, -0.60, 0.8, 0, 0.5, 0.4], [0.90, 0.14, 2.09, -0.62, 0.9, 0, -0.3, 0.8], [1, 0.12, 2.06, -0.64, 0.9, 0, -0.3, 0.9]])],
};
/** Up on to the front wing of the 110, on her left: a boot on the hub, the other one on the wing, and out. Where he ends up he hangs by what the truck has there (perch and grab, vehicle.js). Feet and hands: first the one nearer her nose. */
const HANG = {
  body: prof([[0, 1.42, 0.955, 0.95, 0.04, 0, 0.12, 0, -0.05], [0.14, 1.38, 0.945, 0.97, 0.12, 0, 0.32, 0, 0.15], [0.30, 1.30, 0.96, 1.02, 0.22, 0, 0.50, 0, 0.25], [0.50, 1.20, 1.36, 1.04, 0.30, 0, 0.62, 0, 0.30], [0.58, 1.14, 1.42, 1.00, 0.34, 0, 0.66, 0, 0.20], [0.68, 1.04, 1.60, 0.96, 0.32, 0, 0.55, 0, 0], [0.80, 0.98, 1.72, 0.95, 0.26, 0, 0.42, 0.2, 0], [1, 0.98, 1.72, 0.95, 0.26, 0, 0.42, 0.2, 0]]),
  foot: [prof([[0, 1.44, 0, 1.08, -1.47, 0], [0.10, 1.44, 0, 1.08, -1.47, -0.3], [0.18, 1.25, 0.42, 1.20, -1.50, -0.5], [0.26, 0.99, 0.47, 1.32, -1.57, -0.1], [0.56, 0.99, 0.47, 1.32, -1.57, -0.3], [0.68, 1.12, 0.95, 1.22, -1.57, -0.7], [0.80, 0.80, 1.14, 1.10, -1.40, 0], [1, 0.80, 1.14, 1.10, -1.40, 0]]),
    prof([[0, 1.44, 0, 0.84, -1.67, 0], [0.34, 1.44, 0, 0.84, -1.67, -0.5], [0.45, 1.20, 0.80, 0.80, -1.60, -0.7], [0.55, 0.80, 1.14, 0.80, -1.75, 0], [1, 0.80, 1.14, 0.80, -1.75, 0]])],
  hand: [[0.80, 1.17, 1.28], [0.80, 1.17, 0.80]],
};
const SIDE_DOOR = [-1.40, -0.42, 0.60], CLIMB = {
  body: prof([[0, -1.40, -0.42, 0.60, 0.955, 0.04, 0, 0.25, 0.12, 0, 0.35, 0.25], [0.20, -1.32, -0.26, 0.42, 0.94, 0.08, 0.03, 0.15, 0.20, 0.02, 0.15, 0.35], [0.40, -1.06, -0.06, 0.30, 0.96, 0.18, -0.10, 0.05, 0.42, -0.14, 0.05, 0.45], [0.55, -0.80, -0.06, 0.20, 1.05, 0.18, -0.12, 0, 0.62, -0.22, 0, 0.60], [0.70, -0.52, -0.08, 0.08, 1.13, -0.05, -0.04, 0, 0.50, -0.08, 0, 0.45], [0.85, -0.42, -0.07, 0, 1.10, -0.25, 0, 0, 0.22, 0, 0, 0.25], [1, -0.40, -0.07, 0, 1.09, -0.28, 0, 0, 0.14, 0, 0, 0.15]]),
  foot: [prof([[0, -1.30, 0, -0.40, 0.4, -0.2], [0.10, -1.30, 0, -0.40, 0.4, -0.3], [0.20, -1.12, 0.42, -0.16, 0.35, -0.6], [0.30, -0.86, 0.88, 0.10, 0.2, -0.2], [0.38, -0.66, 0.79, 0.27, 0.1, 0], [0.80, -0.62, 0.79, 0.28, 0.1, 0], [0.95, -0.33, 0.79, 0.46, 0.05, 0], [1, -0.33, 0.79, 0.46, 0.05, 0]]), prof([[0, -1.50, 0, -0.32, 0.4, 0], [0.40, -1.50, 0, -0.32, 0.4, -0.5], [0.55, -1.12, 0.35, -0.16, 0.2, -0.9], [0.70, -0.92, 0.90, 0.10, 0.1, -0.4], [0.84, -0.62, 0.86, 0.34, 0, 0], [0.95, -0.48, 0.79, 0.46, -0.05, 0], [1, -0.48, 0.79, 0.46, -0.05, 0]])],
  hand: [prof([[0, -1.0, 1.05, 0.1, 0, 1, 0, 0.9], [0.14, -1.05, 1.10, 0.15, 0, 1, 0, 0.3], [0.32, -0.64, 1.14, 0.12, -1, 0, 0.2, 0.2], [0.62, -0.50, 1.10, 0.10, -1, 0, 0.2, 0.2], [0.86, -0.30, 1.27, 0.20, -1, 0, 0.3, 0.3], [1, -0.30, 1.27, 0.20, -1, 0, 0.3, 0.3]]), prof([[0, -1.6, 0.8, -0.2, 0, 1, 0, 0.3], [0.22, -1.25, 1.12, 0.1, 0, 1, 0, 0.3], [0.44, -0.84, 1.36, 0.46, 0, 1, 0, 1], [0.58, -0.84, 1.36, 0.46, 0, 1, 0, 1], [0.70, -1.02, 1.20, 0.30, 0, 1, 0, 0.8], [0.88, -0.76, 1.15, 0.22, 0, 1, 0, 0.9], [1, -0.52, 1.27, 0.20, 1, 0, 0.3, 0.3]])],
};
