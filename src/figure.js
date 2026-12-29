/* The co-driver's body: how it is built, and how it takes a posture. There are three of them, him, her (her.js) and the blond one (blond.js); what all are made with is in limbs.js.
 * Axes of a body: x to its left, y up, z the way it faces; metres. */
import * as THREE from 'three';
import { clamp, lerp, smooth, rng, ANDES } from './world.js'; import { canvas, badge, SOIL } from './defender.js'; import { her } from './her.js'; import { blond } from './blond.js'; import { ready, job } from './ahead.js';
import { turns } from './send.js'; import { PI, V, TAU, JOINT, skeleton, needles, brushes, slopes, loom, gloves, boots, trousers, trouserFolds, trouserPaint, ring, oval, both, COLD, knit, wool, CLOTH, SKIN, add, sub, mul, dot, cross, len, unit, mix, off, go, by, tr, turn, frame, half, euler, prof, pw, hump } from './limbs.js';
export * from './limbs.js';
const HIM = skeleton(JOINT); export const { J, LEN, BONE, HAND, D0 } = HIM;
const NOISE = `
  float mh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float mn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

// ---------- one picture for all his clothes: where each piece lies in it, and how big it is in metres ----------
const PIC = 1024, REG = {
  shirt: [0, 0, 620, 330, 1.02, 0.60], seat: [0, 330, 620, 130, 0.98, 0.24], leg0: [0, 460, 310, 470, 0.52, 0.97], leg1: [310, 460, 310, 470, 0.52, 0.97], sleeve: [620, 0, 260, 150, 0.45, 0.30], arm: [880, 0, 144, 300, 0.26, 0.47],
  head: [620, 300, 404, 300, 0.52, 0.17], hat: [620, 600, 404, 200, 0.62, 0.33], boot: [620, 800, 250, 150, 0.32, 0.30], glove: [870, 800, 154, 150, 0.20, 0.17], neck: [880, 150, 0, 0, 0, 0], belt: [0, 936, 400, 40, 0.92, 0.05], sole: [410, 936, 200, 40, 0.3, 0.3], plain: [620, 956, 40, 30, 0.1, 0.1], metal: [670, 956, 40, 30, 0.1, 0.1], strap: [720, 956, 120, 30, 1, 0.05], badge: [860, 952, 110, 66, 0.07, 0.042],
}; REG.neck = [620, 156, 250, 140, 0.38, 0.20];

/** Creases, seams and pockets as heights in metres: the big ones shape the cloth itself, all of them shade it. */
function creases() {
  const R = rng(93), T = needles(PIC, REG, R), { H, at, fold, some, patch, rough } = T;
  // shirt: v runs down from the collar, u round from the middle of the back; the front is at u = 0.5
  rough('shirt', 26, 0.55, 0.0016); rough('shirt', 60, 0.8, 0.0006);
  for (const s of [1, -1]) { const U = (x) => 0.5 + s * x; for (const [a, b, c, d, w, h, q] of [[0.225, 0.24, 0.13, 0.36, 0.013, 0.007, 0.012], [0.235, 0.29, 0.10, 0.50, 0.014, 0.006, 0.02], [0.24, 0.34, 0.15, 0.66, 0.015, 0.006, 0.02], [0.30, 0.26, 0.42, 0.40, 0.014, 0.007, -0.015], [0.29, 0.31, 0.40, 0.56, 0.016, 0.007, -0.02], [0.27, 0.36, 0.33, 0.74, 0.016, 0.006, 0.01], [0.21, 0.55, 0.19, 0.84, 0.014, 0.006, 0.01], [0.36, 0.50, 0.38, 0.82, 0.018, 0.007, 0]]) fold('shirt', U(a), b, U(c), d, w, h, q * s); }
  some('shirt', 26, [0, 1], [0.70, 0.84], 1.4, 1.1, 0.07, 0.010, 0.0075); some('shirt', 22, [0, 1], [0.78, 0.86], 0, 0.9, 0.09, 0.009, 0.006); some('shirt', 18, [0, 1], [0.30, 0.66], 1.2, 2.2, 0.09, 0.009, 0.0035);
  if (COLD) { for (const n of ['shirt', 'sleeve', 'arm']) knit(T, REG, n); for (const u of [0.19, 0.64]) patch('shirt', u, 0.035, u + 0.17, 0.215, 0.0020); patch('arm', 0.84, 0.33, 1.16, 0.58, 0.0020); for (let i = 0; i < 6; i++) fold('arm', 0.30 + 0.04 * (i % 2), 0.36 + 0.045 * i, 0.70 - 0.05 * (i % 3), 0.385 + 0.045 * i, 0.010, 0.0060, 0.012 * (i % 2 ? 1 : -1)); some('arm', 9, [0, 1], [0.62, 0.90], 0.1, 0.8, 0.07, 0.010, 0.0050); some('arm', 7, [0, 1], [0.08, 0.30], 1.2, 1.0, 0.09, 0.011, 0.0045); }
  else patch('shirt', 0.484, 0.02, 0.516, 0.9, 0.0016); for (const s of COLD ? [] : [0, 1]) { const u = s ? 0.560 : 0.355; patch('shirt', u, 0.375, u + 0.085, 0.575, 0.0018); patch('shirt', u - 0.002, 0.36, u + 0.087, 0.42, 0.0020); }
  if (!COLD) fold('shirt', -0.22, 0.20, 0.22, 0.20, 0.0025, 0.0022, 0.006); fold('shirt', 0, 0.2, 0, 0.8, 0.007, 0.0035);
  // seat of the trousers
  rough('seat', 24, 0.7, 0.0015); some('seat', 14, [0, 1], [0.2, 0.7], 0.25, 1.4, 0.09, 0.010, 0.005); for (const s of [1, -1]) for (let i = 0; i < 4; i++) fold('seat', 0.5 + s * 0.03, 0.62 + i * 0.05, 0.5 + s * (0.14 + 0.02 * i), 0.42 + i * 0.11, 0.009, 0.006, 0.01); fold('seat', 0.505, 0.16, 0.495, 0.75, 0.004, 0.002);
  for (const l of [0, 1]) trouserFolds({ fold, some, patch, rough }, R, 'leg' + l);
  rough('sleeve', 26, 0.8, 0.0014); for (let i = 0; i < 7; i++) fold('sleeve', 0.12 + 0.05 * i, 0.30 + 0.05 * i, 0.42 + 0.06 * i, 0.40 + 0.07 * i, 0.010, 0.0055, 0.015); some('sleeve', 10, [0, 1], [0.35, 0.8], 0.9, 1.6, 0.08, 0.009, 0.005); if (!COLD) patch('sleeve', 0, 0.80, 1, 0.90, 0.0012);
  rough('hat', 30, 1, 0.0010); some('hat', 16, [0, 1], [0.12, 0.40], 1.5, 1.2, 0.05, 0.009, 0.0035); for (const v of [0.62, 0.66, 0.70, 0.74]) at('hat', () => 0.0006, 0, v, 1, v + 0.012); patch('hat', 0, 0.44, 1, 0.545, 0.0018);
  // leather: fine grain, cracked where it bends
  rough('boot', 90, 1, 0.0006); some('boot', 16, [0.25, 0.75], [0.45, 0.62], 0, 0.7, 0.06, 0.0035, -0.0016); for (let i = 0; i < 9; i++) { fold('boot', 0.41, 0.14 + i * 0.05, 0.59, 0.165 + i * 0.05, 0.0028, 0.0032); fold('boot', 0.59, 0.14 + i * 0.05, 0.41, 0.165 + i * 0.05, 0.0028, 0.0032); } at('boot', (u) => 0.0016 * smooth(0.02, 0.0, Math.abs(Math.abs(u - 0.5) - 0.12) - 0.005), 0, 0.1, 1, 0.60); patch('boot', 0.18, 0.70, 0.82, 1, 0.0016);
  rough('glove', 70, 1, 0.0008); some('glove', 26, [0, 1], [0.1, 1], 0.3, 2.5, 0.03, 0.003, 0.0014); if (COLD) { knit(T, REG, 'neck', { rib: 0.011 }); some('neck', 12, [0, 1], [0.1, 0.8], 0.05, 0.4, 0.09, 0.008, 0.0050); } else { rough('arm', 50, 0.7, 0.0003); rough('neck', 45, 0.8, 0.0004); } rough('belt', 60, 1, 0.0003);
  // face: lids, nostrils, the line of the mouth, creases of a man who squints at the sun
  const F = (x, y) => [0.5 + x / 0.52, (0.105 - y) / 0.17]; rough('head', 80, 1, 0.0004);
  for (const s of [1, -1]) { const L = (a, b, c, d, w, h, q = 0) => { const p = F(a * s, b), r = F(c * s, d); fold('head', ...p, ...r, w, h, q * s); }; L(0.018, 0.0385, 0.047, 0.0395, 0.0016, -0.0016, 0.005); L(0.018, 0.043, 0.048, 0.043, 0.0018, 0.0020, 0.006); L(0.019, 0.033, 0.046, 0.034, 0.0022, 0.0010, 0.004); L(0.016, 0.026, 0.040, 0.022, 0.003, -0.0009, -0.004); L(0.050, 0.041, 0.064, 0.047, 0.0016, -0.0009); L(0.050, 0.037, 0.064, 0.034, 0.0016, -0.0009); L(0.017, 0.000, 0.032, -0.028, 0.0030, -0.0022, 0.004); L(0.0045, -0.0055, 0.0105, -0.0045, 0.0022, -0.0040); L(0.004, 0.052, 0.005, 0.064, 0.0016, -0.0010); }
  for (const [y, h] of [[0.070, -0.0008], [0.078, -0.0008]]) fold('head', ...F(-0.045, y), ...F(0.045, y), 0.0018, h, 0.003); fold('head', ...F(-0.026, -0.0265), ...F(0.026, -0.0265), 0.0015, -0.0026, -0.0015);
  return H;
}

/** What the clothes look like: colour in one picture, the slopes of the creases in another. */
function pictures(H) {
  const R = rng(17), C = canvas(PIC, PIC, (g) => {
    g.fillStyle = '#7a6a4a'; g.fillRect(0, 0, PIC, PIC); const P = brushes(g, REG, R), { box, fill, blots, line } = P;
    // shirt
    if (COLD) { const patches = (n, L) => { for (const [u, v, a, b] of L) for (const o of [0, -1]) box(n, (w, h) => { g.fillStyle = '#675a3c'; g.fillRect((u + o) * w, v * h, a * w, b * h); g.strokeStyle = 'rgba(40,32,18,.55)'; g.lineWidth = 1.2; g.strokeRect((u + o) * w, v * h, a * w, b * h); }); }; for (const n of ['shirt', 'sleeve', 'arm']) wool(g, P, REG, n, '#857349'); patches('shirt', [[0.19, 0.035, 0.17, 0.18], [0.64, 0.035, 0.17, 0.18]]); patches('arm', [[0.84, 0.33, 0.32, 0.25]]); box('arm', (w, h) => { g.fillStyle = 'rgba(40,32,18,.28)'; g.fillRect(0, h * 0.90, w, h * 0.10); }); wool(g, P, REG, 'neck', '#5a4d38', { rib: 0.011 }); }
    if (!COLD) {
    fill('shirt', '#b39a68'); blots('shirt', 60, '206,184,134', 20, 90, 0.35); blots('shirt', 40, '120,92,54', 12, 60, 0.22, 0.35, 1);
    line('shirt', 'rgba(70,54,30,.55)', 1.2, [0.484, 0.02], [0.484, 0.9]); line('shirt', 'rgba(70,54,30,.35)', 1, [0.516, 0.02], [0.516, 0.9]); line('shirt', 'rgba(70,54,30,.45)', 1.2, [0, 0.20], [0.22, 0.20]); line('shirt', 'rgba(70,54,30,.45)', 1.2, [0.78, 0.20], [1, 0.20]);
    for (const u of [0.355, 0.560]) { line('shirt', 'rgba(64,48,26,.6)', 1.3, [u, 0.375], [u, 0.575], [u + 0.085, 0.575], [u + 0.085, 0.375]); line('shirt', 'rgba(64,48,26,.7)', 1.5, [u - 0.002, 0.362], [u - 0.002, 0.42], [u + 0.0425, 0.435], [u + 0.087, 0.42], [u + 0.087, 0.362], [u - 0.002, 0.362]); }
    box('shirt', (w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = '#5c4a2c'; g.beginPath(); g.arc(w * 0.5, h * (0.16 + i * 0.13), 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(230,210,170,.5)'; g.beginPath(); g.arc(w * 0.5 - 0.7, h * (0.16 + i * 0.13) - 0.8, 1, 0, 7); g.fill(); } for (const u of [0.3975, 0.6025]) { g.fillStyle = '#5c4a2c'; g.beginPath(); g.arc(w * u, h * 0.41, 2.4, 0, 7); g.fill(); }
      }); }
    // trousers
    fill('seat', '#8d7a50'); blots('seat', 40, '160,140,96', 14, 60, 0.3); blots('seat', 34, '92,62,36', 10, 44, 0.30); line('seat', 'rgba(50,38,20,.6)', 1.2, [0.505, 0.16], [0.505, 0.7], [0.495, 0.86]); for (const s of [1, -1]) line('seat', 'rgba(50,38,20,.5)', 1.2, [0.5 + s * 0.13, 0.16], [0.5 + s * 0.215, 0.62]); for (const s of [0.09, 0.91]) line('seat', 'rgba(50,38,20,.5)', 1.2, [s - 0.05, 0.42], [s + 0.05, 0.42]);
    for (const l of ['leg0', 'leg1']) trouserPaint({ fill, blots, line }, l);
    if (!COLD) { fill('sleeve', '#b39a68'); blots('sleeve', 30, '206,184,134', 14, 60, 0.35); blots('sleeve', 14, '120,92,54', 10, 40, 0.25); line('sleeve', 'rgba(70,54,30,.55)', 1.2, [0, 0.80], [1, 0.80]); }
    // skin: sunburnt, darker on the forearms
    if (!COLD) for (const n of ['arm', 'neck']) { fill(n, '#a86f49'); blots(n, 40, '150,84,56', 8, 40, 0.35); blots(n, 40, '196,142,102', 6, 26, 0.25); } if (!COLD) blots('arm', 26, '90,52,30', 4, 18, 0.35);
    if (!COLD) box('arm', (w, h) => { g.strokeStyle = 'rgba(70,44,26,.16)'; g.lineWidth = 0.7; for (let i = 0; i < 420; i++) { const x = R() * w, y = (0.42 + 0.5 * R()) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.3) * 6, y + 3 + R() * 5); g.stroke(); } });
    fill('head', '#ad744e'); blots('head', 50, '160,88,60', 10, 44, 0.30); blots('head', 40, '200,146,106', 6, 26, 0.25); face(g, box, R);
    fill('hat', '#8a7850'); blots('hat', 50, '156,138,96', 12, 60, 0.35); blots('hat', 40, '80,56,32', 8, 40, 0.35); box('hat', (w, h) => { g.fillStyle = '#4c3a22'; g.fillRect(0, h * 0.44, w, h * 0.105); g.fillStyle = 'rgba(50,36,18,.28)'; g.fillRect(0, h * 0.40, w, h * 0.04); }); for (const v of [0.625, 0.665, 0.705, 0.745]) line('hat', 'rgba(60,46,26,.35)', 1, [0, v], [1, v]);
    fill('boot', '#5a3a22'); blots('boot', 40, '122,84,52', 8, 34, 0.4); blots('boot', 40, '40,24,14', 6, 30, 0.45); box('boot', (w, h) => { g.fillStyle = 'rgba(34,20,12,.75)'; g.fillRect(w * 0.43, 0, w * 0.14, h * 0.60); }); for (let i = 0; i < 9; i++) { line('boot', '#a08c66', 2.2, [0.41, 0.14 + i * 0.05], [0.59, 0.165 + i * 0.05]); line('boot', '#a08c66', 2.2, [0.59, 0.14 + i * 0.05], [0.41, 0.165 + i * 0.05]); } line('boot', 'rgba(30,18,10,.8)', 1.8, [0.375, 0.1], [0.385, 0.62], [0.615, 0.62], [0.625, 0.1]); line('boot', 'rgba(30,18,10,.75)', 1.8, [0.18, 1], [0.18, 0.72], [0.82, 0.72], [0.82, 1]); line('boot', 'rgba(170,140,96,.55)', 1.2, [0, 0.975], [1, 0.975]);
    fill('sole', '#1d1813'); fill('glove', '#a07c48'); blots('glove', 40, '74,48,26', 6, 28, 0.45); blots('glove', 26, '190,156,104', 5, 20, 0.35); fill('belt', '#3e2a19'); blots('belt', 40, '96,66,40', 5, 24, 0.4); fill('plain', '#3a2a1a'); fill('metal', '#b7b1a2'); fill('strap', '#c9a227');
    { const [x, y, w, h] = REG.badge; g.save(); g.translate(x, y); g.fillStyle = COLD ? '#857349' : '#b89f6c'; g.fillRect(-2, -2, w + 4, h + 4); badge(g, w, h); g.restore(); }
  }); C.flipY = false; return [C, slopes(H, PIC, REG)];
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

/** Shirt from the neck down: t | height, half width, depth in front and behind, middle, squareness. */
export const trunk = prof([[0, 1.538, 0.058, 0.044, 0.050, -0.034, 2], [0.07, 1.527, 0.086, 0.056, 0.064, -0.032, 2], [0.14, 1.512, 0.121, 0.072, 0.082, -0.028, 2.1], [0.20, 1.496, 0.150, 0.087, 0.097, -0.023, 2.2], [0.26, 1.476, 0.174, 0.101, 0.110, -0.018, 2.3], [0.32, 1.436, 0.186, 0.114, 0.119, -0.014, 2.4], [0.40, 1.375, 0.187, 0.125, 0.123, -0.012, 2.4], [0.52, 1.285, 0.181, 0.126, 0.117, -0.010, 2.4], [0.65, 1.195, 0.168, 0.119, 0.105, -0.007, 2.3], [0.77, 1.122, 0.163, 0.116, 0.101, -0.004, 2.25], [0.86, 1.078, 0.168, 0.121, 0.107, -0.003, 2.2], [0.92, 1.062, 0.160, 0.112, 0.101, -0.003, 2.2], [1, 1.040, 0.146, 0.097, 0.090, -0.003, 2.2]]);
/** His body and his clothes as one skin. */
function skin(H) {
  const { sheet, done } = loom(H, PIC, REG, BONE);
  // ----- shirt -----
  const cloak = (a, t) => { const [y, w, f, b, z, n] = trunk(t), q = oval(a, w, f, b, n), c = ring(a)[1]; return [q[0], y - (c + 1) * 0.024 * smooth(0.34, 0, t) + 0.005 * smooth(0.74, 0.86, t) * smooth(0.95, 0.88, t) * Math.sin(a * 6 * TAU), z + q[1]]; };
  const cut = (a, t) => { const v = 0.235 * clamp(1 - TAU * Math.abs(a - 0.5) / 0.62, 0, 1); return v + (1 - v) * t; };
  sheet('shirt', 40, 24, (a, t) => cloak(a, cut(a, t)), (p) => {
    const y = p[1], x = Math.abs(p[0]), s = p[0] > 0 ? 0 : 1, lo = smooth(1.11, 1.03, y), up = smooth(1.13, 1.28, y), k = 0.8 * smooth(0.06, 0.15, x) * smooth(1.38, 1.47, y), m = 0.42 * smooth(0.135, 0.185, x) * smooth(1.27, 1.40, y); return { hips: lo, waist: 1 - lo - up, chest: up * (1 - k) * (1 - m), ['clav' + s]: up * k * (1 - m), ['arm' + s]: up * m };
  }, CLOTH, { at: (a, t) => [a, cut(a, t)] });
  // an open collar that lies on the shoulders, longer at its points
  sheet('shirt', 26, 5, (a, t) => { const e = Math.abs(2 * a - 1), o = (2 * a - 1) * 2.62 + PI, q = o / TAU + 0.5, k = Math.min(1, t / 0.34), d = Math.max(0, (t - 0.34) / 0.66), s = Math.sin(o), c = Math.cos(o), pt = smooth(0.72, 1, e), root = [s * 0.062, 1.531 - 0.024 * (c + 1), -0.032 + c * 0.052], fold = add(root, [s * 0.004, 0.034 - 0.012 * pt, c * 0.004 - 0.004 * (1 - pt)]), m = cloak(q, 0.10 + 0.020 * smooth(0.5, 0, e) + 0.115 * pt), edge = add(m, [s * 0.007, 0.006, c * 0.009]); return t < 0.34 ? mix(root, fold, k) : add(mix(fold, edge, d), [s * 0.012, 0.010, c * 0.012], Math.sin(PI * d) * (1 - 0.5 * pt)); }, (p) => { const k = 0.6 * smooth(0.07, 0.14, Math.abs(p[0])); return { chest: 1 - k, ['clav' + (p[0] > 0 ? 0 : 1)]: k }; }, CLOTH, { fold: 0, at: (a, t) => [0.03 + a * 0.4, 0.40 + 0.10 * t] });
  const cap = prof([[-0.030, 0], [-0.027, 0.40], [-0.017, 0.72], [0.003, 0.91], [0.030, 1], [0.10, 1.01], [0.222, COLD ? 0.95 : 1.07]]);
  both((side) => sheet('sleeve', 22, 10, (a, t) => { const s = lerp(-0.030, 0.222, t), D = unit(sub(JOINT.elbow, JOINT.arm)), X = unit(off([1, 0, 0], D)), o = ring(a), r = cap(s)[0]; return add(add(JOINT.arm, D, s + 0.010 * o[0] * smooth(0.1, 0.2, s)), add(mul(X, 0.0575 * r * o[0] - 0.003), [0, 0, 1], 0.0670 * r * o[1] - 0.004)); }, () => ({ arm: 1 }), CLOTH, { side }));
  // ----- arms, gloves -----
  both((side) => sheet('arm', 14, 13, (a, t) => { const s = t * 0.457 + 0.095, D = unit(sub(JOINT.elbow, JOINT.arm)), F = unit(sub(JOINT.hand, JOINT.elbow)), c = s < 0.295 ? add(JOINT.arm, D, s) : add(JOINT.elbow, F, s - 0.295), d = unit(mix(D, F, smooth(0.25, 0.34, s))), X = unit(off([1, 0, 0], d)), Z = cross(d, X), o = ring(a), [rx, rz] = armR(s).map((v) => v + (COLD ? thick(s)[0] : 0)); return add(add(c, X, rx * o[0]), Z, rz * o[1]); }, (p, a, t) => { const s = t * 0.457 + 0.095, u = smooth(0.285, 0.225, s), f = smooth(0.305, 0.365, s), h = 0.5 * smooth(0.50, 0.56, s); return { arm: u, elbow: 1 - u - f, fore: f * (1 - h), hand: f * h }; }, COLD ? CLOTH : SKIN, { side, fold: COLD ? 1 : 0.7 }));
  gloves(sheet, HIM);
  // ----- trousers and belt -----
  trousers(sheet, HIM);
  sheet('belt', 32, 4, (a, t) => { const [y, w, f, b] = strapped(t), q = oval(a, w, f, b, 2.2); return [q[0], y, q[1]]; }, () => ({ hips: 1 }), [0.55, 0, 0], { fold: 0.2 });
  sheet('metal', 6, 3, (a, t) => [lerp(-0.024, 0.024, a), lerp(1.063, 1.019, t), 0.1188 + 0.005 * (1 - (2 * a - 1) ** 4) * (1 - (2 * t - 1) ** 4)], () => ({ hips: 1 }), [0.42, 1, 0.2], { fold: 0 });
  boots(sheet, HIM);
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
  sheet('neck', 40, 16, (a, t) => { const k = Math.min(1, t / 0.5625), q = oval(a, lerp(0.056, 0.0615, k), lerp(0.050, 0.054, k), lerp(0.056, 0.063, k), 2), p = [q[0], lerp(1.622, 1.517, k), lerp(-0.024, -0.034, k) + q[1]], s = (t - 0.5625) / 0.4375, edge = cut(a, 0), open = smooth(0, 0.05, edge), v = lerp(0.045 * open, 0.30, clamp(s, 0, 1)), o = ring(a), under = smooth(-0.004, 0.014, v - edge);      // where the cloth begins his skin dives under it, and beside the opening it goes down inside the collar at once, or its edge looks torn
    return s <= 0 ? p : mix(p, add(cloak(a, v), [o[0], 0.6, o[1]], lerp(-0.0035, -0.0165, under)), smooth(0, lerp(0.17, 0.34, open), s)); }, (p, a, t) => { const h = smooth(0.45, 0, t), c = smooth(0.4, 0.75, t); return { head: h, neck: 1 - h - c, chest: c }; }, COLD ? CLOTH : SKIN, { fold: 0.6 });
  // ----- hat: creased crown, dark band, a brim gone soft with rain -----
  const hat = prof([[0, 0.088, 0.02, 0], [0.07, 0.089, 0.42, 0], [0.15, 0.084, 0.76, 0], [0.22, 0.070, 0.915, 0], [0.31, 0.044, 0.98, 0], [0.42, 0.015, 1.0, 0], [0.54, -0.002, 1.015, 0.001], [0.60, -0.005, 1.02, 0.008], [0.74, -0.009, 1.02, 0.026], [0.88, -0.014, 1.02, 0.047], [1, -0.019, 1.02, 0.066]]), top = (a, t, low) => {
    const [y, r, w] = hat(t), o = TAU * (a - 0.5), s = Math.sin(o), c = Math.cos(o), b = (Math.max(0, w) / 0.066) ** 1.4, d = smooth(0.30, 0, t), x = (0.0855 * r + w * 0.95) * s, z = (0.1050 * r + w) * c; return [x, HY + 0.074 + y - low + b * (0.012 * Math.cos(2 * o + 0.35) * -1 + 0.005 * Math.sin(3 * o + 1.1) + 0.004 * Math.sin(5 * o)) - d * 0.014 * hump(x / 0.022, z / 0.075) + z * 0.055 * -1, HZ - 0.002 + z]; };
  sheet('hat', 34, 14, (a, t) => top(a, t, 0), () => ({ head: 1 }), CLOTH, {}); sheet('hat', 34, 3, (a, t) => top(a, lerp(1, 0.52, t), 0.0045 * smooth(0, 0.2, t)), () => ({ head: 1 }), CLOTH, { fold: 0, at: (a, t) => [a, lerp(1, 0.6, t)] });
  // the badge over his left pocket
  sheet('badge', 5, 3, (a, t) => { const x = lerp(0.056, 0.122, a), k = lerp(0.292, 0.348, t), [y, w, f, , z, n] = trunk(k); return [x, y - 0.0015, z + f * (1 - Math.min(0.99, x / w) ** n) ** (1 / n) + 0.0060]; }, () => ({ chest: 1 }), CLOTH, { fold: 0 });
  return done();
}
/** The belt, down from its upper edge: height | half width, in front, behind. It is wider than the trousers and their creases below it, and both its edges turn in: when they cut each other the lower one ended in little teeth. */
const strapped = prof([[0, 1.0620, 0.1570, 0.1080, 0.1010], [0.12, 1.0605, 0.1650, 0.1150, 0.1095], [0.5, 1.0410, 0.1690, 0.1170, 0.1145], [0.88, 1.0215, 0.1725, 0.1185, 0.1195], [1, 1.0200, 0.1600, 0.1060, 0.1070]]);
/** How much a pullover adds to the arm: a ribbed cuff that ends in the glove. */
const thick = prof([[0.09, 0.0040], [0.16, 0.0085], [0.222, 0.0140], [0.30, 0.0150], [0.40, 0.0125], [0.47, 0.0110], [0.505, 0.0090], [0.522, 0.0020], [0.56, -0.0020]]), armR = (s) => { const T = [[0.09, 0.0440, 0.0480], [0.17, 0.0450, 0.0490], [0.25, 0.0405, 0.0425], [0.295, 0.0385, 0.0410], [0.345, 0.0420, 0.0430], [0.42, 0.0365, 0.0365], [0.50, 0.0265, 0.0300], [0.56, 0.0240, 0.0290]]; armR.f ||= prof(T); return armR.f(s); };
const him = () => { const H = creases(), [map, normalMap] = pictures(H); return { ...HIM, k: 1, hat: 1, trunk, map, normalMap, skin: skin(H), REG, PIC, tone: { shirt: '#b39a68', sleeve: '#b39a68', hat: '#8a7850', seat: '#8d7a50', leg0: '#8d7a50', leg1: '#8d7a50' } }; };

const sew = (who) => () => (who === 'her' ? her() : who === 'blond' ? blond() : him());
/** The job that makes one of them ahead of time. */
export const tailor = (who) => job(who, sew(who));
/** The strop as it is carried, over one shoulder and under the other arm, laid over this trunk. trunk.lay: the same table by height; trunk.ahead: how far the front of the shirt stands out at a place. Then the strop spans the hollows, as a tight one does. */
export function strap(trunk) {
  const front = [], rear = [], { ahead } = trunk, lay = trunk.lay || ((y) => trunk(lerp(0.10, 0.80, (1.518 - y) / 0.418))); for (let i = 0; i <= 11; i++) { const y = lerp(1.518, 1.100, i / 11), [, w, f, b, z] = lay(y), x = clamp((1.365 - y) / 1.55, -w * 0.97, w * 0.97), k = Math.sqrt(1 - (x / w) ** 2); front.push(V(x * 1.06, y, ahead ? ahead(x, y) + 0.014 * k : z + (f + 0.014) * k)); rear.unshift(V(x * 1.06, y, z - (b + 0.014) * k)); }
  if (ahead) for (let n = 0; n < 40; n++) for (let i = 1; i < 11; i++) front[i].z = Math.max(front[i].z, (front[i - 1].z + front[i + 1].z) / 2); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...front, ...rear], true), 56, 0.018, 5, true);
}

// ---------- the numbers of one posture, all of them safe to blend from frame to frame ----------
export const FOOT = 16, ARM = 32, N_BODY = 50;       // x y z yaw | hips: side up fwd yaw pitch roll | chest: yaw pitch roll | head: yaw pitch roll | feet: x y z yaw pitch roll, roll over heel (+) or ball (-), bend of the toes | hands: what they hold x y z, its line to the thumb x y z, fist (0 open, 1 closed, 2 closed with the thumb up), wrist, elbow out

const ease = (t) => t * t * (3 - 2 * t);
/** Whether any of somebody at o is in the picture: the eleven rounded pieces of the body against its four sides, 0.3 m wider for hat, hair and hands. */
const shows = (cam, o, C) => { const v = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, a = P[0], b = P[5], wa = 0.3 * Math.hypot(1, a), wb = 0.3 * Math.hypot(1, b); for (const c of C) { const x = c.x + o.x, y = c.y + o.y, z = c.z + o.z, far = -(v[2] * x + v[6] * y + v[10] * z + v[14]); if (far > -0.3 && Math.abs((v[0] * x + v[4] * y + v[8] * z + v[12]) * a - P[8] * far) - far < wa && Math.abs((v[1] * x + v[5] * y + v[9] * z + v[13]) * b - P[9] * far) - far < wb) return true; } return false; };      // P[8], P[9]: where the picture is only a piece of a larger one, as beside the last page and under the mouse in the notes (pins/pictures.js)
/** From so many metres on (with the lens of the chase camera) nobody can tell the thin figure from the full one. */
const FAR = 14;
const four = (n) => Array.from({ length: n }, () => new THREE.Vector4());
/** who: 'him', 'her' or 'blond'. like: another figure whose body and clothes it shares. k: how big, against him. sway: how far her hair swings, forward and to her left, in radians. at: where the joints are, from the place of the figure, in world metres. */
export class Figure {
  constructor(who = 'him', like = null) {
    const B = this.body = like?.body || ready(who, sew(who)), { map, normalMap } = B, M = this.mat = new THREE.MeshStandardMaterial({ map, normalMap, side: THREE.DoubleSide, roughness: 1, metalness: 1, normalScale: new THREE.Vector2(0.9, 0.9) }), U = this.U = { uFresh: { value: 0.12 }, uDry: { value: COLD ? 0.32 : 0.5 }, uWet: { value: 0.3 }, uK: { value: B.k }, uHat: { value: B.hat }, uTee: { value: B.tee || 0 }, uCap: { value: Array.from({ length: 22 }, () => new THREE.Vector4()) }, uDyeAt: { value: four(6) }, uDye: { value: four(6) }, uWork: { value: new THREE.Vector4(0, -1, 0, COLD ? 1 : 0) }, uSoilA: SOIL[0], uSoilB: SOIL[1], uSelf: { value: 0 } };      // uWork: how much work in the dirt he has on him, up to which height water has washed him, how wet it still is; and whether this is a pullover
    this.who = who; this.k = B.k; this.trunk = B.trunk; this.sway = [0, 0]; M.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 kind; varying vec3 vKind, vBP, vPP, vPN; varying vec4 vDye; uniform vec4 uDyeAt[6], uDye[6];').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvKind = kind; vBP = position; vPP = transformed; vPN = objectNormal; vDye = vec4(0.); for (int i = 0; i < 6; i++) { vec4 r = uDyeAt[i]; if (uv.x > r.x && uv.x < r.z && uv.y > r.y && uv.y < r.w) vDye = uDye[i]; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKind, vBP, vPP, vPN; varying vec4 vDye; uniform float uFresh, uDry, uWet, uK, uHat, uTee; uniform float uSelf; uniform vec3 uSoilA, uSoilB; uniform vec4 uCap[22], uWork; float mud, damp;' + NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, vDye.rgb*dot(diffuseColor.rgb, vec3(.2126,.7152,.0722)), vDye.a);
          float a1 = mn(vBP*11.0), a2 = mn(vBP*37.0+3.0), a3 = mn(vBP*vec3(90.,22.,90.)), y = vBP.y*uK + (a1-.5)*.17 + (a2-.5)*.08, cloth = step(.9, vKind.x)*step(vKind.z, .1);
          float fresh = smoothstep(uFresh+.035, uFresh-.055, y), dry = uDry*(smoothstep(uFresh+.40, uFresh, y)*(.45+.55*smoothstep(.25,.6,a2*.6+a3*.4)) + .8*smoothstep(.60,.70,a2*.55+a1*.45)*smoothstep(1.15,.25,vBP.y));
          vec2 kn = vec2(length(vec2(abs(vBP.x)-.096, (vBP.y-.515)*.8)), vBP.z); dry = max(dry, uDry*.75*smoothstep(.10,.03,kn.x+(a1-.5)*.07)*smoothstep(.02,.05,kn.y));       // he has been on his knees
          dry = max(dry, vKind.z*uDry*.9*smoothstep(.38,.62,a1*.5+a2*.5)); dry = max(dry, uDry*.55*smoothstep(.60,.68,a2*.5+a1*.5)*mix(step(.24,abs(vBP.x)), smoothstep(.215,.255,abs(vBP.x))*(1.-cloth), uTee));      // his arms, but not the wide sleeves of a team shirt
          if (uWork.x > .004) { float w = uWork.x, t = mix(1.04,.04,w), f = max(max(smoothstep(.88,.10,y), 1.14*smoothstep(.21,.03,kn.x)*smoothstep(-.03,.045,kn.y)), 1.08*step(.24,abs(vBP.x))*smoothstep(1.25,.90,vBP.y))*(.66+.68*(a2*.6+a3*.4));
            dry = max(dry, .97*smoothstep(t, t+.20, f)); dry = max(dry, .85*smoothstep(.80-.13*w, .84-.13*w, a2*.62+a1*.38)*smoothstep(1.6,.7,vBP.y)*min(1., 3.*w)); }      // what lying ladders, hooks and ground pins leave on him: first boots, knees and gloves, then shins and forearms, and drops all over
          dry *= smoothstep(uWork.y-.05, uWork.y+.07, y); mud = clamp(max(fresh, dry), 0., 1.); damp = (1.-uWork.w)*cloth*step(1.0,vBP.y)*(.75*smoothstep(.55,.1,length(vec2(vBP.x/.11,(vBP.y-1.36)/.17))+(a1-.5)*.5) + .8*smoothstep(.10,.02,length(vec2(abs(vBP.x)-.175,(vBP.y-1.37)*.7))+(a1-.5)*.05));
          damp = clamp(max(damp, uWet*uWet*(.55+.45*a1)*smoothstep(-.4,.9,vPN.y+a2*.5)) , 0., 1.); diffuseColor.rgb *= mix(1., .60, damp*(1.-mud));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(uSoilB*(.8+.4*a2)*mix(1.,.6,uWet*uWet), uSoilA*(.52+.42*a2), uWork.z), uSoilA*.52*(.8+.5*a2), smoothstep(.25,.75,fresh)), mud*.94);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(vKind.x, .62, damp*.6), mix(.96, .34+.2*a2, smoothstep(.3,.9,fresh)), mud);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKind.y*(1.-mud);')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          float occ = 1.; vec3 pn = normalize(vPN)*(gl_FrontFacing || uHat < .5 ? 1. : -1.);      // her shorts fold inwards when she squats: that side of the cloth lies in shadow, but it is not black
          for (int i = 0; i < 11; i++) { vec3 a = uCap[2*i].xyz, ba = uCap[2*i+1].xyz-a, pa = vPP-a, d = ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)-pa; float l = max(length(d), 1e-3), q = min(1., uCap[2*i].w/l); occ *= 1.-clamp(dot(pn,d)/l,0.,1.)*q*q; }
          occ *= gl_FrontFacing ? 1. : .5; occ *= mix(1., .45, uHat*step(length(vBP.xz-vec2(0.,-.01)), .135)*smoothstep(1.60,1.715,vBP.y)*step(vBP.y,1.722)*step(vKind.x,.9));      // under the brim
          if (uSelf > .5 && !gl_FrontFacing) occ = .62;      // whoever looks down at himself looks into his own collar, and that must not be a black hole
          reflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occ*occ;`);
      if (ANDES) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '{ float up_ = normalize(vPN).y*(gl_FrontFacing || uHat < .5 ? 1. : -1.), hold = max(smoothstep(1.33, 1.43, vBP.y+(a2-.5)*.07)*step(.9, vKind.x), .75*smoothstep(.17, .10, vBP.y+(a2-.5)*.04)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70,.74,.80), smoothstep(.02, .40, uLie.x*1.15*smoothstep(.10, .85, up_)-.10)*.96*hold*(1.-uSelf)); }\n#include <lights_physical_fragment>'); }; if (ANDES) M.defines.OWNSNOW = '';      // fresh snow on hat, shoulders and boots, as on everything else that is lit (jungle.js); arms and trousers move, so nothing stays there, and nothing at all on whoever sits at the wheel
    this.skel = new THREE.Skeleton(B.BONES.map(() => new THREE.Bone()), B.BONES.map(() => new THREE.Matrix4())); this.skel.update = () => {};      // the bones are written straight into its numbers
    this.mesh = new THREE.SkinnedMesh(B.skin, M); this.mesh.bindMode = THREE.DetachedBindMode; this.mesh.bind(this.skel, new THREE.Matrix4()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.at = {};
    const g = B.skin, [fine, thin] = g.userData.parts, o = this.mesh; o.onBeforeShadow = () => g.setDrawRange(fine, thin); o.onBeforeRender = (r, s, cam) => { const d = cam.position.distanceTo(o.position) * Math.tan(cam.fov * PI / 360) / 0.4245; this.afar = d > (this.afar ? FAR - 1 : FAR); if (!shows(cam, o.position, this.U.uCap.value)) g.setDrawRange(0, 0); else if (this.self) g.setDrawRange(0, cam.position.distanceTo(o.position) < 2.3 ? g.userData.at.head : 0); else if (this.afar) g.setDrawRange(fine, thin); else g.setDrawRange(0, fine); };      // self: these are the eyes one looks through, and then there is no head. From further off, as when one looks round her in a pause, the simple figure in body.js is there instead      // from FAR on, and in the shadow, a quarter of the triangles will do
  }

  /** Other colours for whoever shares these clothes: { shirt: '#b8683a', hat: ... }, by the pieces of the picture, six of them at most. How light or dark each spot is stays as it was painted. */
  dye(colours) { const { REG, PIC, tone } = this.body; Object.entries(colours).filter(([n]) => REG?.[n] && tone[n]).forEach(([n, c], i) => { const [x, y, w, h] = REG[n], q = new THREE.Color(c), p = new THREE.Color(tone[n]), l = 1 / (0.2126 * p.r + 0.7152 * p.g + 0.0722 * p.b); this.U.uDyeAt.value[i].set(x / PIC, y / PIC, (x + w) / PIC, (y + h) / PIC); this.U.uDye.value[i].set(q.r * l, q.g * l, q.b * l, 1); }); return this; }

  /** Bones from the numbers: feet and hands stay where they are told, the rest gives way. */
  pose(P) {
    const { JOINT, BONE, J, D0, LEN, SOLE, REACH } = this.body, k = this.k, S = (p) => mul(p, k), A = this.at, O = this.mesh.position; O.set(P[0], P[1], P[2]); const root = turn([0, 1, 0], P[3]), rel = (i) => [(P[i] - O.x) / k, (P[i + 1] - O.y) / k, (P[i + 2] - O.z) / k], m = this.skel.boneMatrices;
    const bone = (n, R, p) => { const i = BONE[n] * 16, j = JOINT[n] || J(n.slice(0, -1), +n.slice(-1)), q = sub(p, go(R, j)); for (let c = 0; c < 3; c++) { m[i + c * 4] = R[c][0] * k; m[i + c * 4 + 1] = R[c][1] * k; m[i + c * 4 + 2] = R[c][2] * k; m[i + c * 4 + 3] = 0; } m[i + 12] = q[0] * k; m[i + 13] = q[1] * k; m[i + 14] = q[2] * k; m[i + 15] = 1; A[n] = S(p); };
    const pel = by(root, euler(P[7], P[8], P[9])), chest = by(root, euler(P[10], P[11], P[12])), head = by(root, euler(P[13], P[14], P[15])), waist = half(pel, chest), hips = go(root, [P[4] / k, P[5] / k, P[6] / k]);      // the arithmetic is done in his size, whoever it is; the bones and the places in this.at carry hers
    // feet first: a leg that is too short lifts its heel, and if that is not enough the hips come down
    const feet = [0, 1].map((s) => { const i = FOOT + s * 8, flat = euler(P[i + 3], P[i + 4], P[i + 5]), base = rel(i), F = { rho: P[i + 6], toe: P[i + 7], flat }; F.put = (rho) => { const c = rho > 0 ? SOLE.heel : [s ? -SOLE.ball[0] : SOLE.ball[0], SOLE.ball[1], SOLE.ball[2]], R = by(flat, turn([1, 0, 0], -rho)); F.rho = rho; F.R = R; F.ankle = add(add(base, go(flat, c)), go(R, sub(SOLE.ankle, c))); }; F.put(F.rho); return F; });
    let low = 0; const hip = (s) => add(hips, go(pel, sub(J('thigh', s), JOINT.hips)));
    feet.forEach((F, s) => { const h = hip(s), want = F.rho; for (let k = 0; k < 14 && F.rho < 0.02 && F.rho > -1.1 && len(sub(F.ankle, h)) > REACH[0]; k++) F.put(F.rho - 0.045); if (F.rho < want) F.toe += want - F.rho; const d = sub(F.ankle, h), r2 = REACH[0] ** 2 - d[0] ** 2 - d[2] ** 2, y = r2 > 0 ? Math.sqrt(r2) : 0.05; low = Math.max(low, h[1] - F.ankle[1] - y); });
    hips[1] -= low; A.low = low * k; feet.forEach((F, s) => { const h = hip(s), d = sub(F.ankle, h), l = len(d); if (l > REACH[0]) F.ankle = add(h, d, REACH[0] / l); });      // still too far off, as in a fall or when he turns back at a run: then the foot comes along
    bone('hips', pel, hips); const w = add(hips, go(pel, sub(JOINT.waist, JOINT.hips))); bone('waist', waist, w); const c = add(w, go(waist, sub(JOINT.chest, JOINT.waist))); bone('chest', chest, c);
    const nk = add(c, go(chest, sub(JOINT.neck, JOINT.chest))), nR = half(chest, head, 0.45); bone('neck', nR, nk); const hd = add(nk, go(nR, sub(JOINT.head, JOINT.neck))); bone('head', head, hd); if (JOINT.hair) bone('hair', by(head, by(turn([1, 0, 0], -this.sway[0]), turn([0, 0, 1], this.sway[1]))), add(hd, go(head, sub(JOINT.hair, JOINT.head))));
    for (const s of [0, 1]) {
      const F = feet[s], h = hip(s), K = this.two(h, F.ankle, LEN.thigh, LEN.shin, cross(sub(F.ankle, h), go(half(pel, F.flat), [1, 0, s ? 0.10 : -0.10]))), T = by(K.A, D0[s].thigh), Q = by(K.B, D0[s].shin);
      bone('thigh' + s, T, h); if (JOINT.seat) bone('seat' + s, this.fat(pel, T, 0.5 * Math.acos(clamp(dot(pel[1], T[1]), -1, 1))), h); bone('knee' + s, this.fat(T, Q, K.bend), add(K.mid, K.pole, 0.012 * Math.sin(K.bend / 2))); bone('shin' + s, Q, K.mid); bone('foot' + s, F.R, F.ankle); bone('toe' + s, by(F.R, turn([1, 0, 0], -F.toe)), add(F.ankle, go(F.R, sub(J('toe', s), J('foot', s))))); A['bend' + s] = K.bend;
      // arm: the collar bone gives a little, then two bones, then the wrist turns the hand round what it holds
      const i = ARM + s * 9, bar = rel(i), B = unit([P[i + 3], P[i + 4], P[i + 5]]), out = s ? -1 : 1, D = D0[s], cj = add(c, go(chest, sub(J('clav', s), JOINT.chest))), arm0 = sub(J('arm', s), J('clav', s)), S0 = add(cj, go(chest, arm0)), to = go(tr(chest), sub(bar, S0)), l = len(to), up = clamp(to[1] / 0.6, -0.4, 1), far = smooth(0.40, 0.68, l);
      const cR = by(chest, by(turn([0, 0, 1], out * (0.52 * smooth(-0.05, 0.95, up) - 0.03)), turn([0, 1, 0], -out * 0.32 * far * clamp(to[2] / 0.5, -0.4, 1)))), S1 = add(cj, go(cR, arm0)); let Fd = unit(off(sub(bar, S1), B)), E, R;
      for (let k = 0; k < 3; k++) { R = by([Fd, B, cross(Fd, B)], D.hand); const wrist = sub(bar, go(R, D.bar)); const u = unit(sub(wrist, S1)), hint = add(add(cross(chest[0], u), chest[0], out * (0.55 + P[i + 8])), add(mul(chest[1], -0.30), chest[2], -0.15)); E = this.two(S1, wrist, LEN.arm, LEN.fore, hint); if (k < 2) Fd = go(turn(B, P[i + 7]), unit(off(unit(sub(E.end, E.mid)), B))); }
      const AR = by(E.A, D.arm), FR = by(E.B, D.fore), wr = E.end, tb = go(tr(FR), go(R, D.b)), z = Math.atan2(dot(cross(D.b, tb), D.d), dot(D.b, tb));      // how far the hand is turned about the forearm
      const F2 = by(FR, turn(unit(sub(J('hand', s), J('fore', s))), z * 0.5)); bone('clav' + s, cR, cj); bone('arm' + s, AR, S1); if (JOINT.cap) bone('cap' + s, this.fat(cR, AR, 0.5 * Math.acos(clamp(dot(cR[1], AR[1]), -1, 1))), S1); bone('elbow' + s, this.fat(AR, F2, E.bend), add(E.mid, E.pole, 0.006 * Math.sin(E.bend / 2))); bone('fore' + s, F2, E.mid); bone('hand' + s, R, wr);
      const f = Math.min(1, P[i + 6]), lift = clamp(P[i + 6] - 1, 0, 1), ax = s ? D.b : mul(D.b, -1), g1 = by(R, turn(ax, 0.16 + 1.30 * f)), kn = add(wr, go(R, sub(J('grip', s), J('hand', s)))), g2 = by(g1, turn(ax, 0.20 + 1.45 * f)); bone('grip' + s, g1, kn); bone('tips' + s, g2, add(kn, go(g1, sub(J('tips', s), J('grip', s)))));
      const t0 = add(wr, go(R, sub(J('thumb', s), J('hand', s)))); let t1 = by(R, by(turn(mul(D.d, out), 0.15 + 0.75 * f), turn(ax, 0.35 * f))), t2 = by(t1, turn(ax, 0.15 + 0.75 * f)); if (lift) { const a = unit(sub(J('thumb2', s), J('thumb', s))), b = unit(add(D.b, D.d, -0.16)), up = by(R, turn(unit(cross(a, b)), Math.acos(clamp(dot(a, b), -1, 1)))); t1 = half(t1, up, ease(lift)); t2 = half(t2, up, ease(lift)); } bone('thumb' + s, t1, t0); bone('thumb2' + s, t2, add(t0, go(t1, sub(J('thumb2', s), J('thumb', s)))));      // the fist closes from 0 to 1; from 1 to 2 the thumb rises until it stands straight up
      A['bar' + s] = S(add(wr, go(R, D.bar))); A['flex' + s] = E.bend; A['pole' + s] = E.pole; A['kpole' + s] = K.pole; A['heel' + s] = F.rho;
    }
    if (this.skel.boneTexture) this.skel.boneTexture = (this.next ||= turns(this.skel.boneTexture))(); const C = this.U.uCap.value, cap = (i, a, b, r) => { C[2 * i].set(a[0], a[1], a[2], r * k); C[2 * i + 1].set(b[0], b[1], b[2], 0); };
    cap(0, S(add(hips, pel[1], -0.03)), S(add(hips, pel[1], 0.12)), 0.125); cap(1, S(add(c, chest[1], -0.02)), S(add(c, chest[1], 0.15)), 0.125); cap(2, A.head, add(A.head, head[1], 0.09 * k), 0.085); for (const s of [0, 1]) { cap(3 + s * 4, A['arm' + s], A['elbow' + s], 0.050); cap(4 + s * 4, A['fore' + s], A['bar' + s], 0.040); cap(5 + s * 4, A['thigh' + s], A['knee' + s], 0.082); cap(6 + s * 4, A['shin' + s], A['foot' + s], 0.066); }
  }
  /** Two bones from a to e, bent towards the pole. */
  two(a, e, l1, l2, pole) {
    const v = sub(e, a), d0 = len(v), d = clamp(d0, Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.9985), u = unit(v), p = unit(off(pole, u)), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), mid = add(add(a, u, x), p, h), end = add(a, u, d), hinge = cross(p, u); return { mid, end, pole: p, bend: PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)), A: frame(sub(mid, a), hinge), B: frame(sub(end, mid), hinge), miss: d0 - d };
  }
  /** Half way round a bent joint, and thicker there, or cloth and skin pinch flat. */
  fat(A, B, bend) { const R = half(A, B), k = Math.min(1.45, 1 / Math.cos(Math.min(1.35, bend) / 2)); return [R[0], R[1], mul(R[2], k)]; }
}
