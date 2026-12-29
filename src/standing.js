/* What stands beside the way and gives way: flags, boards, canes, posts, the banners, the bar across the closed road and its drums, on every map; only what stands round the circuit of the yard is in trackside.js. This file owns all of them: what they look like, who touches them, how they fall and when they stand again.
 * Whatever is thinner than a wrist, or empty, goes over and stays where it fell. It turns about its foot, away from the part of the truck that struck it, the quicker the harder the blow; a hard one tears the foot out of the ground and throws it a little way, and as long as she is over it she presses it down. Drums and the bar are bodies of their own and roll (loose.js). None of it holds her up, and none of it does her any harm.
 * All of it is one mesh with one picture on it, painted when the game loads: one drawing call, and one more for its shadow. Each thing has a row of its own in a small table (table): where it is and how it is turned, how much its cloth waves and how far that is turned about its pole, how far it bends. Only what moves is written there. While nothing moves, nothing is worked out and nothing is sent.
 *
 * To put something up, from anywhere that runs before raise(), such as the make(G) of a trial (it is G.stand there):
 *   stand.flag(s, d, { h, yaw, size, tone, of }); stand.cane(s, d, { h, r, lean, of }); stand.pole(...); stand.stake(...); stand.board(picture, s, d, { yaw, size, of }); stand.drum(s, d, { of }); stand.banner(text, [x, z], [x, z]);
 *   stand.paint(name, w, h, (g, w, h) => { ... });      // a picture of one's own, for a board or a part
 *   stand.put(kind, s, d, [part(geometry, picture), ...], { yaw, h, feet, of, pen, r });      // any other shape, y up from the ground
 * of: the trial it belongs to: when that one is begun anew, it stands again. pen: the points it costs in that trial. */
import * as THREE from 'three';
import { clamp, lerp, smooth, rng, PLAIN, OPEN, TRIAL } from './world.js'; import { canvas, badge } from './defender.js'; import { inside } from './vehicle.js'; import { Loose } from './loose.js'; import { thicket } from './road/plan.js'; import { sendRows } from './send.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), G = 9.81, PI = Math.PI, ONE = V(1, 1, 1), NONE = V(0, 0, 0), UP = V(0, 1, 0), P = V(0, 0, 0), A = V(0, 0, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), YELLOW = '#e9ab18', BLUE = '#17224a';
const GRID = 8, LOW = 0.55, AWAY = 60, LONG = 20, NOSE = 14, FAR = OPEN ? 560 : TRIAL ? 420 : 170;      // GRID: m, the squares in which one looks for what a truck could touch. LOW: how high the lower edge of a bumper is, m. AWAY, LONG: what lies stands again once she has been so many metres away for so many seconds. NOSE: nothing gets up so close in front of her. FAR: from there on nobody sees any of it
const EDGE = 5;      // px that each picture is painted beyond what one sees of it, or from afar it would take on the colour of its neighbour

// ---------- shapes ----------
/** A part of a thing: its shape, and which picture is on it. thin: the radius of a cane; far off it never gets thinner than a pixel, or it would flicker. */
export const part = (g, cell, thin = 0) => ({ g, cell, thin });
/** A round rod from the ground up, foot metres of it in the ground. rows: in how many pieces it can bend. */
export const rod = (h, r0, r1, cell, { foot = 0.15, sides = 6, rows = 1, x = 0, z = 0 } = {}) => { const g = new THREE.CylinderGeometry(r1, r0, h + foot, sides, rows, true), c = new THREE.CircleGeometry(r1, sides), r = (r0 + r1) / 2; g.translate(x, (h - foot) / 2, z); c.rotateX(-PI / 2); c.translate(x, h, z); return [part(g, cell, r), part(c, cell, r)]; };
/** The same shape seen from behind. */
const back = (g) => { const I = g.index.array, N = g.attributes.normal.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 2]] = [I[i + 2], I[i]]; for (let i = 0; i < N.length; i++) N[i] *= -1; return g; };
/** Cloth from the pole outwards, both sides of it. thin tells the shader that it is cloth, and how far from the pole: -1 at the pole, -2 at the free edge. */
const cloth = (w, h, y, cell) => [0, 1].map((b) => { const g = new THREE.PlaneGeometry(w, h, 5, 1), u = g.attributes.uv; g.setAttribute('thin', new THREE.BufferAttribute(Float32Array.from({ length: u.count }, (_, i) => -1 - u.getX(i)), 1)); g.translate(w * 0.516, y, 0); return part(b ? back(g) : g, cell); });
/** A drum of 200 litres round its own middle: 88 cm high, 58 across, with its two hoops. */
const TALL = 0.44, WIDE = 0.29, steel = () => { const L = [[0, 0.29], [0.022, 0.29], [0.034, 0.281], [0.278, 0.281], [0.295, 0.29], [0.312, 0.281], [0.568, 0.281], [0.585, 0.29], [0.602, 0.281], [0.846, 0.281], [0.858, 0.29], [0.88, 0.29]], g = new THREE.LatheGeometry(L.map(([y, r]) => new THREE.Vector2(r, y - TALL)), 16), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, L[i % L.length][0] / 0.88); return [part(g, 'drum'), ...[1, -1].map((e) => { const c = new THREE.CircleGeometry(0.284, 16); c.rotateX(-e * PI / 2); c.translate(0, e * (TALL - 0.014), 0); return part(c, 'lid'); })]; };

// ---------- pictures ----------
const grain = (g, w, h, R, n, dark, light) => { for (let i = 0; i < n; i++) { const x = R() * w, l = (0.15 + 0.6 * R()) * h, y = R() * (h - l); g.strokeStyle = `rgba(${R() < 0.6 ? dark : light},${0.05 + 0.14 * R()})`; g.lineWidth = 0.6 + 1.6 * R(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 * (R() - 0.5), y + l / 2, x, y + l); g.stroke(); } };
/** Bamboo: a knot every so often, pale above it and dark below. */
const bamboo = (c, n) => (g, w, h) => { const R = rng(n * 7), q = g.createLinearGradient(0, 0, w, 0); g.fillStyle = c; g.fillRect(0, 0, w, h); q.addColorStop(0, 'rgba(255,246,210,.10)'); q.addColorStop(0.5, 'rgba(40,30,8,.10)'); q.addColorStop(1, 'rgba(255,246,210,.10)'); g.fillStyle = q; g.fillRect(0, 0, w, h); grain(g, w, h, R, 40, '70,54,20', '250,238,190'); for (let k = 0; k < n; k++) { const y = h * (k + 0.5 + 0.16 * (R() - 0.5)) / n; g.fillStyle = 'rgba(74,58,24,.62)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(250,238,190,.40)'; g.fillRect(0, y - 3, w, 3); } };
const PICTURES = {
  cane: [32, 256, bamboo('#8d7a4c', 7)], reed: [32, 256, bamboo('#b59a55', 6)], tape: [16, 128, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? YELLOW : BLUE; g.fillRect(0, i * h / 8, w, h / 8); } }],
  stake: [64, 192, (g, w, h) => { g.fillStyle = '#5b4a3a'; g.fillRect(0, 0, w, h); grain(g, w, h, rng(5), 170, '30,20,12', '196,176,146'); }], yellow: [64, 64, (g, w, h) => { g.fillStyle = '#d9a01b'; g.fillRect(0, 0, w, h); grain(g, w, h, rng(6), 30, '110,74,10', '255,226,130'); }],
  metre: [32, 250, (g, w, h) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#c0392b' : '#efe9da'; g.fillRect(0, i && EDGE + i * (h - 2 * EDGE) / 5, w, h); } }],      // half metres, red and white
  plain: [160, 104, (g, w, h) => { g.fillStyle = YELLOW; g.fillRect(0, 0, w, h); g.fillStyle = BLUE; g.fillRect(0, 0, w, h * 0.16); g.fillRect(0, h * 0.84, w, h); }], check: [160, 104, (g, w, h) => { g.fillStyle = '#f4e9d2'; g.fillRect(0, 0, w, h); g.fillStyle = BLUE; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); }],
  drum: [384, 256, (g, w, h) => { const R = rng(12); g.fillStyle = '#7c3a22'; g.fillRect(0, 0, w, h); grain(g, w, h, R, 140, '50,20,10', '190,120,84'); for (const y of [0.334, 0.665]) { g.fillStyle = 'rgba(30,12,6,.42)'; g.fillRect(0, h * (1 - y) + 5, w, 3); g.fillStyle = 'rgba(226,160,120,.34)'; g.fillRect(0, h * (1 - y) - 5, w, 4); } for (let i = 0; i < 60; i++) { const x = R() * w, y = h * (1 - R() ** 2.2), r = 1 + 7 * R() ** 3; g.fillStyle = `rgba(${R() < 0.6 ? '44,20,12' : '150,84,48'},${0.15 + 0.3 * R()})`; g.beginPath(); g.ellipse(x, y, r, r * (1 + 1.4 * R()), 0, 0, 7); g.fill(); } }],
  lid: [128, 128, (g, w) => { g.fillStyle = '#6e341f'; g.fillRect(0, 0, w, w); const c = w / 2; g.strokeStyle = 'rgba(30,12,6,.5)'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, c * 0.86, 0, 7); g.stroke(); for (const [x, y, r] of [[0.24, 0.42, 9], [0.80, 0.62, 5]]) { g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(x * w, y * w, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(214,160,126,.55)'; g.lineWidth = 2; g.stroke(); } grain(g, w, w, rng(13), 40, '40,18,10', '190,120,84'); }],
};
/** What is painted on a banner. */
const words = (text) => (g, w, h) => { g.fillStyle = '#e3a51a'; g.fillRect(0, 0, w, h); g.save(); g.translate(40, 18); badge(g, 380, 220); g.restore(); g.fillStyle = BLUE; g.font = `800 ${h * 0.46}px "Rockwell","Superclarendon",Georgia,serif`; g.textBaseline = 'middle'; g.fillText(text, 480, h * 0.54, w - 540); };
/** Two rows on a yellow board with a blue frame. */
/** The number of a gate, as large as the board. */
export const digit = (n) => (g, w, h) => { g.fillStyle = YELLOW; g.fillRect(0, 0, w, h); g.strokeStyle = BLUE; g.lineWidth = 14; g.strokeRect(13, 13, w - 26, h - 26); g.fillStyle = BLUE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 212px "Rockwell","Superclarendon",Georgia,serif'; g.fillText(n, w / 2, h * 0.54); };
export const sign = (big, small) => (g, w, h) => { g.fillStyle = YELLOW; g.fillRect(0, 0, w, h); g.strokeStyle = BLUE; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = BLUE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 128px "Rockwell","Superclarendon",Georgia,serif'; g.fillText(big, w / 2, h * 0.383, w - 52); g.font = '700 46px "Rockwell","Superclarendon",Georgia,serif'; g.fillText(small, w / 2, h * 0.75, w - 52); };

/** The sign at the creeks of the north: who lives there. */
export const warning = (g, w, h) => {
  g.fillStyle = '#e8b417'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#14110d'; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 40px "Arial Narrow","Helvetica Neue",Arial,sans-serif'; g.fillText('WARNING', w / 2, h * 0.165, w - 90); g.font = '800 54px "Arial Narrow","Helvetica Neue",Arial,sans-serif'; g.fillText('CROCODILES', w / 2, h * 0.845, w - 60);
  const B = []; for (let i = 0; i < 9; i++) B.push([0.33 + i * 0.045, 0.27 + 0.0025 * i * i], [0.352 + i * 0.045, 0.21 + 0.0025 * i * i]); g.beginPath(); [[0.03, 0.44], [0.02, 0.36], [0.09, 0.31], [0.19, 0.29], [0.225, 0.20], [0.27, 0.20], [0.29, 0.27], ...B, [0.80, 0.50], [0.99, 0.62], [0.74, 0.66], [0.70, 0.70], [0.735, 0.90], [0.64, 0.90], [0.61, 0.72], [0.42, 0.74], [0.40, 0.90], [0.305, 0.90], [0.31, 0.70], [0.24, 0.72], [0.13, 0.76], [0.03, 0.72], [0.12, 0.64], [0.235, 0.52], [0.13, 0.44]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](w * (0.14 + 0.72 * x), h * (0.24 + 0.50 * y))); g.closePath(); g.fill(); g.fillStyle = '#e8b417'; g.beginPath(); g.arc(w * (0.14 + 0.72 * 0.245), h * (0.24 + 0.50 * 0.275), 3.2, 0, 7); g.fill();
};

// ---------- trucks ----------
/** The outline of a truck at the height of her bumpers: half its width, rear, front. */
const edge = (S) => (S.tracks ? [1.13, -2.40, 2.22] : [0.9, S.boxes[0][3] + 0.03, S.boxes[0][4] + 0.07]);
/** How far that outline has got past the foot of a thing, along the line it falls. */
function reach(T, t) {
  const [W, b, f] = edge(T.S), [x, z] = t.dir; if (Math.abs(T.p[0] - t.p[0]) > 6 || Math.abs(T.p[2] - t.p[2]) > 6) return 0; const C = [[W, f], [-W, f], [-W, b], [W, b]].map(([a, c]) => { const p = T.point([a, 0, c]), u = p[0] - t.p[0], v = p[2] - t.p[2]; return [u * x + v * z, u * z - v * x]; }); let far = 0;
  C.forEach((a, i) => { const c = C[(i + 1) % 4]; if (a[1] * c[1] < 0) far = Math.max(far, lerp(a[0], c[0], a[1] / (a[1] - c[1]))); }); return far;
}
/** How high her bonnet, windscreen or roof is above that place, or far below everything if she is not there: a cloth that comes down on her slides over them. */
const lid = (T, x, z) => { const m = T.toBody([x - T.p[0], 0, z - T.p[2]]), [bonnet, roof, wide] = T.S.lid, [, , , r, f] = T.S.boxes[0], c = T.S.boxes[1][4]; return T.R[4] < 0.7 || Math.abs(m[0]) > wide || m[2] < r || m[2] > f ? -1e9 : T.point([m[0], lerp(lerp(LOW, bonnet, smooth(f, f - 0.35, m[2])), roof, smooth(c + 0.1, c - 0.7, m[2])) - T.S.cg, m[2]])[1]; };

/** Whether what has fallen at these places may stand again: 0 she is still about, 1 she is far away, but it is in the picture, 2 nobody sees it. L: [[x, z], ...]. */
export const away = (L, T, cam) => { const c = cam.position, look = cam.getWorldDirection(A), e = Math.min(...L.flatMap(([x, z]) => [Math.hypot(T.p[0] - x, T.p[2] - z), Math.hypot(c.x - x, c.z - z)])); return e < AWAY ? 0 : e < 150 && L.some(([x, z]) => ((x - c.x) * look.x + (z - c.z) * look.z) / Math.hypot(x - c.x, z - c.z) > 0.6) ? 1 : 2; };
export { LONG };

/** The drums and the bar: the solver of loose.js, with a whole truck to run into and rims that are really round. */
class Barrels extends Loose {
  constructor(world) { super({ add() {}, remove() {} }, world); }
  solid(T, x) { const m = T.toBody([x[0] - T.p[0], x[1] - T.p[1], x[2] - T.p[2]]), q = inside(T.S, m); if (!q) return null; const i = q.indexOf(Math.min(...q)); return { m, e: q[i], n: T.toWorld([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][i]) }; }
}
/** Where a drum touches the ground: the lowest point of either rim, and three more round it, in its own axes. A bar: its lowest line. */
function rims(b) { const [x, y, z, w] = b.q, a = -2 * (x * y + z * w), c = -2 * (y * z - x * w), l = Math.hypot(a, c), u = l > 1e-5 ? a / l * b.wide : b.wide, v = l > 1e-5 ? c / l * b.wide : 0, e = b.tall; return b.bar ? [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((k) => [u, k * e, v]) : [-e, e].flatMap((e) => [[u, e, v], [-v, e, u], [-u, e, -v], [v, e, -u]]); }

export class Standing {
  /** shiny: what takes part in the reflections. sound: main.js's noise(). puff: (x, y, z, how much): dust. touch: (thing, truck), for whoever keeps the points. */
  constructor({ scene, world, shiny, sound, puff = () => {}, touch = () => {} }) {
    Object.assign(this, { scene, w: world, shiny, sound, puff, touch }); this.list = []; this.banners = []; this.pictures = new Map(Object.entries(PICTURES).map(([k, [w, h, f]]) => [k, { w, h, f }])); this.T = { value: 0 }; this.R = rng(1991); this.moving = new Set(); this.lying = new Set(); this.due = new Set(); this.cells = new Map(); this.seen = new Map(); this.barrels = new Barrels(world); this.quiet = this.tick = this.now = 0; this.eye = null; this.trucks = []; this.stirred = new Set(); this.swaying = new Set();
  }

  // ---------- putting things up ----------
  paint(name, w, h, f) { if (!this.pictures.has(name)) this.pictures.set(name, { w, h, f }); return name; }
  /** kind: cane, flag, board, post, pole, drum, bar, sheet. feet: where along its own width a truck can touch it. pts: what comes to lie on the ground, in its own axes. lean: how crooked it stands at most, radians. most: how quick it falls at most, rad/s. give: how easily its foot comes out of the ground. flat: it only falls forwards or backwards. r: how much of the photographer's view it takes. xz: its place, if s and d are not good enough. */
  put(kind, s, d, parts, { yaw = 0, h = 1, feet = [0], pts = null, of = '', pen = 0, r = 0.12, lean = 0.02, flat = false, most = 34 / Math.max(2.2, h), give = 0.25, thin = false, xz = null, more = {} } = {}) {
    if (this.mesh) throw new Error(`${kind} at ${s}, ${d}: too late, raise() has been called`); const [x, z] = xz || [this.w.at(s, d).x, this.w.at(s, d).z], y = this.w.height(x, z), a = this.R() * 2 * PI, q0 = new THREE.Quaternion().setFromAxisAngle(P.set(Math.cos(a), 0, Math.sin(a)), lean * Math.sqrt(this.R())).multiply(Q.setFromAxisAngle(UP, yaw)), c = Math.cos(yaw), e = Math.sin(yaw);
    const t = { kind, x, y, z, yaw, h, of, pen, r, flat, most, give, thin, parts, q0, q: q0.clone(), base: q0, p: [x, y, z], at: feet.map((k) => [x + c * k, z - e * k]), pts: pts || [0.35, 0.6, 0.8, 1].map((k) => [0, k * h, 0]), dir: [1, 0], way: [1, 0], th: 0, om: 0, u: 0, b: 0, bv: 0, rise: 0, turn: 0, swing: 0, sv: 0, gust: 0, down: false, gone: 0, ...more }; this.list.push(t); return t;
  }
  /** Something wide that falls over as a whole and is drawn elsewhere, such as the nets on the beach (strand.js): from a to b, h high. What is drawn asks it for th and dir. */
  fence(a, b, h, o = {}) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.5); return this.put('net', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, rod(0.05, 0.004, 0.004, 'cane'), { yaw: Math.atan2(b[1] - a[1], b[0] - a[0]), h, feet: Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * l), flat: true, lean: 0, most: 5, give: 0, r: 0, xz: [(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2], more: { long: l / 2 }, ...o }); }
  /** size: 1 is 62 x 40 cm of cloth. tone: 0 yellow, 1 chequered. */
  flag(s, d, { h = 2.3, yaw = 0, size = 1, tone = 0, ...o } = {}) { return this.put('flag', s, d, [...rod(h, 0.020, 0.016, 'cane', { rows: 3 }), ...cloth(0.62 * size, 0.40 * size, h - 0.24 * size, typeof tone === 'string' ? tone : tone ? 'check' : 'plain')], { yaw, h, r: 0.45 * size, thin: true, more: { fly: 0.63 * size, hem: [h - 0.05 * size, h - 0.43 * size] }, ...o }); }
  cane(s, d, { h = 1.5, r = 0.022, ...o } = {}) { return this.put('cane', s, d, rod(h, r, r * 0.7, 'cane', { foot: 0.4, rows: 2 }), { h, thin: true, ...o }); }
  /** A pole of a gate, with tape round it. band: [from, to] in metres, wide: how thick it is there. */
  pole(s, d, { h = 2.05, r = [0.024, 0.018], band = [1.45, 1.95], wide = 0.026, ...o } = {}) { const g = new THREE.CylinderGeometry(wide, wide, band[1] - band[0], 8, 1, true); g.translate(0, (band[0] + band[1]) / 2, 0); return this.put('cane', s, d, [...rod(h, r[0], r[1], 'reed', { foot: 0.05, rows: 3, sides: 7 }), part(g, 'tape', wide)], { h, thin: true, lean: 0, ...o }); }
  /** A round wooden post, as thick as an arm. */
  stake(s, d, { h = 0.75, r = 0.075, ...o } = {}) { return this.put('post', s, d, rod(h, r, r * 0.96, 'stake', { foot: 0.4, sides: 8 }), { h, most: 8, give: 0.15, lean: 0.03, ...o }); }
  /** A square post painted with half metres. */
  gauge(s, d, { h = 2.5, ...o } = {}) { const g = new THREE.BoxGeometry(0.12, h, 0.12); g.translate(0, h / 2, 0); return this.put('post', s, d, [part(g, 'metre')], { h, most: 7, give: 0.15, lean: 0, ...o }); }
  /** A board on two stakes, in front the picture of that name. */
  board(cell, s, d, { yaw = 0, size = 1, ...o } = {}) {
    const w = 1.06 * size, h = 0.53 * size, y = 1.32 * size, c = Math.cos(yaw), e = Math.sin(yaw), at = this.w.at(s, d), y0 = this.w.height(at.x, at.z), front = new THREE.PlaneGeometry(w, h), b = new THREE.BoxGeometry(w, h, 0.018), I = [...b.index.array]; I.splice(24, 6); b.setIndex(I); front.translate(0, y, 0.044); b.translate(0, y, 0.035);      // the box without its front, which is the picture
    const legs = [-0.42, 0.42].flatMap((k) => rod(1.55 * size, 0.026, 0.021, 'cane', { x: k * size, foot: 0.2 + Math.max(0, y0 - this.w.height(at.x + c * k * size, at.z - e * k * size)) }));
    return this.put('board', s, d, [part(front, cell), part(b, 'yellow'), ...legs], { yaw, h: 1.59 * size, feet: [-0.5, -0.42, 0, 0.42, 0.5].map((k) => k * size), pts: [-0.5, 0.5].flatMap((k) => [[k * w, y - h / 2, 0.03], [k * w, y + h / 2, 0.03], [k * 0.84 * size, 0.6 * size, 0]]), r: 0.6 * size, flat: true, most: 9, give: 0.2, lean: 0.012, ...o });
  }
  /** An empty drum of 200 litres. */
  drum(s, d, o = {}) { const t = this.put('drum', s, d, steel(), { yaw: this.R() * 6, h: 0.88, r: 0.35, lean: 0, feet: [], ...o }); this.barrel(t, { p: [t.x, t.y + TALL - 0.01, t.z], q: [0, Math.sin(t.yaw / 2), 0, Math.cos(t.yaw / 2)], m: 20, I: [2.15, 1.45, 2.15], tall: TALL, wide: WIDE, light: 9, noise: 'drum' }); t.trunk = { x: t.x, z: t.z, r: 0.3, s, d, heap: 1, solid: 1, top: t.y + 0.9 }; this.w.trunks.push(t.trunk); return t; }      // solid: a truck feels nothing of it, but whoever walks goes round it
  /** A bar of bamboo that lies across the road, l long and up m above the ground, on two drums. */
  bar(s, d, on, { l = 6.4, r = 0.05, up = 0.98, ...o } = {}) { const [g, ...ends] = rod(l / 2, r, r, 'cane', { foot: l / 2, sides: 8 }), c = new THREE.CircleGeometry(r, 8); c.rotateX(PI / 2); c.translate(0, -l / 2, 0); const t = this.put('bar', s, d, [g, ...ends, part(c, 'cane', r)], { h: l, r: 0.2, lean: 0, feet: [], ...o }); this.barrel(t, { p: [t.x, t.y + up, t.z], q: [Math.SQRT1_2, 0, 0, Math.SQRT1_2], m: 14, I: [48, 0.03, 48], tall: l / 2, wide: r, light: 3, noise: 'reed', bar: true, on: on.map((q) => q.body) }); return t; }
  /** Makes a body of it, which lies still until something runs into it. m: kg, I: how hard it is to turn, about its own axes. */
  barrel(t, { p, q, I, ...o }) {
    const b = t.body = { t, home: [p, q], c: [0, 0, 0], I: I.map((v) => 1 / v), s: o.wide, round: false, p: [...p], q: [...q], v: [0, 0, 0], om: [0, 0, 0], rest: 0, still: true, free: true, mute: 0, get pts() { return rims(this); }, get near() { return true; }, set near(_) {}, ...o }; t.q0.set(...q); t.q.set(...q); t.p = b.p; this.barrels.list.push(b);
  }
  /** A banner between two tall poles, at l and r: [x, z], left and right as one reads it from the front. */
  banner(text, l, r, o = {}) {
    const X = 32, Y = 3, cell = this.paint('banner ' + text, 2048, 256, words(text)), to = (p) => { const q = this.w.locate(p[0], p[1], {}); return [q.s, q.d]; }, poles = [l, r].map((xz) => this.put('pole', ...to(xz), rod(5.8, 0.060, 0.045, 'reed', { foot: 0.4, sides: 8, rows: 3 }), { h: 5.8, give: 0.3, lean: 0, xz, ...o }));
    const parts = [0, 1].map((b) => { const g = new THREE.PlaneGeometry(1, 1, X, Y), u = g.attributes.uv; g.setAttribute('thin', new THREE.BufferAttribute(Float32Array.from({ length: u.count }, (_, i) => -1 - 0.6 * Math.sin(PI * u.getX(i)) * (1 - 0.65 * u.getY(i))), 1)); if (b) for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); return part(b ? back(g) : g, cell); });      // from behind it reads as well
    const t = this.put('sheet', ...to(l), parts, { lean: 0, r: 0, xz: l, ...o, feet: [] }), mid = (poles[0].y + poles[1].y) / 2 + 4.9, B = t.sheet = { t, poles, X, Y, len: Math.hypot(l[0] - r[0], l[1] - r[1]) + 0.021, tie: poles.map((p) => [mid + 0.575 - p.y, mid - 0.575 - p.y]), broken: false }; for (const p of poles) p.banner = B; this.banners.push(B); return B;      // len: so much longer than the gap that it hangs through 28 cm. tie: how high up each pole its two corners are
  }

  /** Everything is up: from here on it is drawn, and nothing more can be put up. Sorted along x, so that what is near is one stretch of the mesh. The pictures are packed in rows, the tall ones first. */
  raise() {
    if (!this.list.length) return;
    const L = this.list.sort((a, b) => a.x - b.x), used = new Set(L.flatMap((t) => t.parts.map((q) => q.cell))), C = [...this.pictures].filter(([k]) => used.has(k)).map(([, q]) => q).sort((a, b) => b.h - a.h || b.w - a.w), W = Math.max(1024, ...C.map((q) => q.w)), rows = []; let H = 0, v = 0, f = 0; for (const q of C) { let r = rows.find((r) => r.x + q.w <= W); if (!r) { rows.push(r = { x: 0, y: H }); H += q.h; } q.x = r.x; q.y = r.y; r.x += q.w; }
    const map = canvas(W, H, (g) => { for (const q of C) { g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); g.translate(q.x, q.y); q.f(g, q.w, q.h); g.restore(); } });
    for (const t of L) for (const { g } of t.parts) { v += g.attributes.position.count; f += g.index.count; } const pos = new Float32Array(3 * v), nor = new Float32Array(3 * v), uv = new Float32Array(2 * v), one = new Float32Array(2 * v), I = new (v > 65535 ? Uint32Array : Uint16Array)(f); v = f = 0; this.first = [];
    L.forEach((t, i) => { t.i = i; t.v0 = v; this.first.push(f); for (const { g, cell, thin } of t.parts) { const a = g.attributes, n = a.position.count, q = this.pictures.get(cell); pos.set(a.position.array, 3 * v); nor.set(a.normal.array, 3 * v); for (let k = 0; k < n; k++) { uv[2 * (v + k)] = (q.x + EDGE + a.uv.getX(k) * (q.w - 2 * EDGE)) / W; uv[2 * (v + k) + 1] = 1 - (q.y + EDGE + (1 - a.uv.getY(k)) * (q.h - 2 * EDGE)) / H; one[2 * (v + k)] = i; one[2 * (v + k) + 1] = a.thin ? a.thin.getX(k) : thin; } for (let k = 0; k < g.index.count; k++) I[f + k] = g.index.array[k] + v; v += n; f += g.index.count; g.dispose(); } t.parts = null; }); this.first.push(f);
    const g = this.g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['one', one, 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, n)); g.setIndex(new THREE.BufferAttribute(I, 1));
    this.table = new THREE.DataTexture(new Float32Array(16 * L.length), 4, L.length, THREE.RGBAFormat, THREE.FloatType); this.table.needsUpdate = true; this.news = new Set(); const own = { uPose: { value: this.table }, uT: this.T }, m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, alphaToCoverage: true }), dark = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    // one: which row of the table, and how thick a cane is, or, below nothing, how far from its pole a piece of cloth is. The cloth is turned about its pole, then all of it bent, turned and put in its place, and last the wind goes through the cloth
    const HEAD = `attribute vec2 one; uniform highp sampler2D uPose; uniform float uT; varying float vA; mat3 poseM; vec3 poseT; vec4 poseW;
      void poseOf(){ int i = int(one.x+.5); vec4 a = texelFetch(uPose, ivec2(0,i), 0), b = texelFetch(uPose, ivec2(1,i), 0), c = texelFetch(uPose, ivec2(2,i), 0); poseW = texelFetch(uPose, ivec2(3,i), 0); poseM = mat3(a.x,b.x,c.x, a.y,b.y,c.y, a.z,b.z,c.z); poseT = vec3(a.w,b.w,c.w); }
      vec3 aboutPole(vec3 p){ if (one.y > -.5) return p; float c = cos(poseW.y), s = sin(poseW.y); return vec3(c*p.x+s*p.z, p.y, c*p.z-s*p.x); }`,
      PLACE = `vec3 q0 = aboutPole(position); q0.xz += poseW.zw*q0.y*q0.y; vec3 transformed = poseM*q0 + poseT;
      if (one.y < -.5) { float sway = -one.y-1., p = transformed.x*1.7+transformed.z*2.3, w = (sin(uT*7.+p-sway*4.2)*.075+sin(uT*3.1+p*.7-sway*2.)*.06)*poseW.x; transformed += vec3(w, w*.35-.05*sway*poseW.x + (1.-poseW.x)*.05*abs(sin(one.x*2.3+sway*8.+q0.y*3.)), w)*sway; }`;      // a cloth that lies on the ground lies in folds
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', 'poseOf(); vec3 objectNormal = poseM*aboutPole(normal);').replace('#include <begin_vertex>', PLACE + `
      float e1 = distance(cameraPosition, transformed), px = e1/(projectionMatrix[1][1]*1100.); vA = smoothstep(${FAR.toFixed(1)}, ${(FAR * 0.86).toFixed(1)}, e1); if (one.y > 0.) { transformed += objectNormal*max(0., px-one.y); vA *= clamp(one.y/px, .4, 1.); }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = vA; if (vA < .02) discard;'); }; m.customProgramCacheKey = () => 'standing';
    dark.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', 'poseOf(); vA = 1.; ' + PLACE); }; dark.customProgramCacheKey = () => 'standingdark'; this.shiny.push(m);
    const o = this.mesh = new THREE.Mesh(g, m); o.customDepthMaterial = dark; o.receiveShadow = true; o.frustumCulled = false; o.onBeforeShadow = () => g.setDrawRange(...this.close); o.onBeforeRender = () => g.setDrawRange(...this.wide); this.scene.add(o);
    for (const t of L) { for (const q of t.sheet || t.body ? [] : [t]) { const k = this.key(Math.floor(q.x / GRID), Math.floor(q.z / GRID)); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(t); } this.write(t); } for (const B of this.banners) this.drape(B); this.range(V(0, 0, 0));
  }
  key(a, b) { return (a + 2048) * 4096 + b + 2048; }
  /** Everything that lies between two places along x: where in the mesh it begins, and how much of it there is. */
  stretch(a, b) { const L = this.list; let i = 0, j = L.length; while (i < j && L[i].x < a) i++; while (j > i && L[j - 1].x > b) j--; return [this.first[i], this.first[j] - this.first[i]]; }
  /** until: nothing beyond that place along x is there yet (Darwin, places.js). */
  range(p) { this.eye = p.clone(); this.wide = this.stretch(p.x - FAR, Math.min(p.x + FAR, this.until ?? 1e9)); this.close = this.stretch(p.x - 75, Math.min(p.x + 75, this.until ?? 1e9)); this.mesh.visible = this.wide[1] > 0; this.mesh.castShadow = this.close[1] > 0; }
  /** Its row in the table: place and turn, then how much the cloth waves, how far it is turned about its pole, and how far the top is bent. */
  write(t) {
    if (t.i === undefined) return; const e = M.compose(P.set(...t.p), t.q, t.out ? NONE : ONE).elements, D = this.table.image.data, i = 16 * t.i, k = t.down && !t.sheet ? smooth(0.2, 1.25, t.th) : 0, c = Math.cos(t.yaw), s = Math.sin(t.yaw), b = t.b / (t.h * t.h); this.news.add(t.i); for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) D[i + 4 * r + j] = e[4 * j + r];
    D[i + 12] = t.sheet ? (t.sheet.broken ? 0.08 : 0.5) : lerp(1 + 0.9 * t.gust, 0.08, k); D[i + 13] = t.turn * k + t.swing * (1 - k); D[i + 14] = b * (t.dir[0] * c - t.dir[1] * s); D[i + 15] = b * (t.dir[0] * s + t.dir[1] * c); this.fresh = true;
  }
  /** Whether anything is on its way just now, for whoever keeps shadows from one picture to the next. The wind in the cloth does not count. */
  get busy() { return this.moving.size + this.stirred.size + this.swaying.size > 0 || this.fresh || !!this.w.give?.busy; }
  /** Every picture, before it is drawn. */
  look(dt, cam) { if (!this.mesh) return; this.T.value = (this.T.value + dt) % 3600; this.cam = cam; if (this.fresh) { this.fresh = false; sendRows([[this.table, this.news]]); this.news.clear(); } if (Math.abs(cam.position.x - this.eye.x) > 8) this.range(cam.position); }

  // ---------- who touches what ----------
  /** What stands near a truck: looked up anew only when she has come to another square. */
  near(T) { const a = Math.floor(T.p[0] / GRID), b = Math.floor(T.p[2] / GRID), k = this.key(a, b); let q = this.seen.get(T); if (!q) this.seen.set(T, q = { k: -1, L: [] }); if (q.k !== k) { q.k = k; q.L.length = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = this.cells.get(this.key(a + i, b + j)); if (c) q.L.push(...c); } } return q.L; }
  /** Whether that truck is where it stands: then the place in her own axes. One looks at the height of her middle, or as far up as the thing goes; a peg that is lower than her bumper is met by a wheel. */
  meets(t, T) {
    const far = 4.2 + (t.long || 0); if (Math.abs(T.p[0] - t.x) > far || Math.abs(T.p[2] - t.z) > far) return null; if (t.h < 0.45) { const W = T.wheel.find((W) => W.contact && Math.hypot(W.c[0] - t.x, W.c[2] - t.z) < 0.32); return W ? T.toBody([W.c[0] - T.p[0], W.c[1] - T.p[1], W.c[2] - T.p[2]]) : null; } const up = T.R[4] > 0.6, [W, b, f] = edge(T.S), low = T.S.boxes[0][1] - 0.12;
    for (const [x, z] of t.at) for (const y of up ? [clamp(T.p[1], t.y + 0.25, t.y + t.h)] : [0.25, 0.7, 1.2, 1.8].filter((k) => k < t.h).map((k) => t.y + k)) { const m = T.toBody([x - T.p[0], y - T.p[1], z - T.p[2]]); if (up ? Math.abs(m[0]) < W && m[2] > b && m[2] < f && m[1] > low && m[1] < 1.3 : inside(T.S, m, 0.03)) return m; } return null;
  }
  /** Truck T has struck it at m, her own axes. It goes the way that part of her goes, and outwards where the corner of a bumper or a flank strikes it. */
  knock(t, T, m) {
    const v = T.velAt(m), l = Math.hypot(v[0], v[2]), o = T.toWorld([Math.sign(m[0]) * 0.7 * smooth(0.45, 1, Math.abs(m[0]) / edge(T.S)[0]), 0, 0]), on = l > 0.15; this.topple(t, on ? v[0] / l + o[0] : t.x - T.p[0], on ? v[2] / l + o[2] : t.z - T.p[2], l);
    if (!t.thin) this.scratch(T, [clamp(m[0], -0.85, 0.85), clamp(m[1], T.S.boxes[0][1] + 0.1, 0.1), m[2]]); this.touch(t, T);
  }
  /** A flag that she passes: the wind of it goes through the cloth, and what of it hangs in her way is wiped along the side of the cab and swings back. */
  brush(t, T) {
    const m = T.toBody([t.x - T.p[0], t.y + t.hem[1] - T.p[1], t.z - T.p[2]]), [, , , r, f] = T.S.boxes[1], v = Math.hypot(T.v[0], T.v[2]), gap = Math.abs(m[0]) - T.S.boxes[1][0] - 0.06, far = t.fly + 0.05; if (gap > 2.2 || m[2] < r - 0.3 || m[2] > f + 0.3) return; t.gust = Math.max(t.gust, Math.min(1, v / 11)); this.swaying.add(t); if (gap > far || m[1] > T.S.boxes[1][2]) return;
    const s = Math.sign(m[0]), X = [T.R[0] * s, T.R[6] * s], a = t.yaw + t.swing, on = -(Math.cos(a) * X[0] - Math.sin(a) * X[1]) * far; if (on < gap) return; const e = T.speed < 0 ? -1 : 1, k = clamp(gap / far, 0, 1), c = Math.sqrt(1 - k * k), x = T.R[2] * e * c - X[0] * k, z = T.R[8] * e * c - X[1] * k, to = Math.atan2(-z, x) - t.yaw; t.swing = to - 2 * PI * Math.round(to / (2 * PI)); t.sv = 0; t.wiped = this.now;      // on: how far the cloth reaches towards her. It is turned until it only just does
  }
  /** A scratch in her paint, and no more. felt: nothing comes loose for it. */
  scratch(T, r) { const n = T.marks.length; T.mark(r, 0, 0.05); if (T.marks.length > n) T.marks[n].felt = true; }
  /** Over it goes towards a, b, struck at v m/s. */
  topple(t, a, b, v) {
    const l = Math.hypot(a, b) || 1, w = 0.24 * (this.R() - 0.5), c = Math.cos(w) / l, s = Math.sin(w) / l; [a, b] = [a * c - b * s, a * s + b * c]; t.way = [a, b]; if (t.flat) { const x = Math.sin(t.yaw), z = Math.cos(t.yaw), e = a * x + b * z < 0 ? -1 : 1; a = x * e; b = z * e; }
    this.due.delete(t); this.lying.delete(t); this.swaying.delete(t); Object.assign(t, { dir: [a, b], base: t.q.clone(), th: 0, om: clamp(v / 0.75, 0.8, t.most), u: t.give * Math.max(0, v - 4), b: 0, bv: t.thin ? -0.5 * Math.min(v, 13) : 0, rise: 0, down: true, struck: false, gone: 0, when: this.now });
    if (t.fly) { t.side = Math.cos(t.yaw) * b + Math.sin(t.yaw) * a > 0 ? -1 : 1; const f = Math.atan2(-t.side * a, -t.side * b) - t.yaw; t.flat0 = f - 2 * PI * Math.round(f / (2 * PI)); } t.end = this.rest(t); this.moving.add(t); if (t.banner) t.banner.broken = true; this.say(t, clamp(0.16 + v / 13, 0.16, 1));      // flat0: so far the cloth has to swing round its pole until it lies beside it
  }
  /** What it sounds like when it is struck and, more quietly, when it comes to lie. */
  say(t, a, at = 0.7) { if (this.quiet > 0) return; this.quiet = 0.04; this.sound({ board: 'plank', post: 'plank', pole: 'reed' }[t.kind] || 'cane', a, [t.p[0], t.p[1] + at, t.p[2]]); }
  /** The ground, or the water: canes and boards float. */
  floor(x, z) { return Math.max(this.w.height(x, z), this.w.waterY(x, z) - 0.02); }
  /** How it is turned once it has gone over so far. */
  turned(t, th) { return Q.setFromAxisAngle(A.set(t.dir[1], 0, -t.dir[0]), th).multiply(t.base); }
  /** How far it can go over until some part of it lies on the ground as it runs there; and how the cloth of a flag then lies beside its pole. */
  rest(t) {
    const r = t.thin ? 0.02 : 0.035, sunk = (x, y, z, r) => { P.set(x, y, z).applyQuaternion(Q); return t.p[1] + P.y < this.floor(t.p[0] + P.x, t.p[2] + P.z) + r; }, low = (th) => { this.turned(t, th); return t.pts.some((p) => sunk(...p, r)); };
    let th = 0.4; while (th < 2.2 && !low(th)) th += 0.06; let a = th - 0.06; if (th > 0.41) for (let k = 0; k < 5; k++) { const m = (a + th) / 2; if (low(m)) th = m; else a = m; }
    if (t.fly) { this.turned(t, th); let k = -0.5; const hem = (k) => t.hem.some((y) => [0.35, 0.7, 1].some((e) => sunk(e * t.fly * Math.cos(t.flat0 + k * t.side), y, -e * t.fly * Math.sin(t.flat0 + k * t.side), 0.02))); while (k < 0.7 && !hem(k)) k += 0.04; t.turn = t.flat0 + k * t.side; } return th;
  }

  // ---------- as time goes by ----------
  /** Every step of the game. trucks: the one that is driven first, then all the others. */
  step(dt, trucks) {
    const E = this.w.give; if (E) { E.step(dt, trucks, this.cam); for (const [k, a, at] of E.hits) this.sound(k, a, at); for (const q of E.puffs) this.puff(...q); E.hits.length = E.puffs.length = 0; }      // what stands in the villages of 1991 (road/give.js)
    if (!this.mesh || !(dt > 0)) return; this.trucks = trucks; this.now += dt; this.quiet -= dt; for (const T of trucks) if (Math.abs(T.v[0]) + Math.abs(T.v[2]) + Math.abs(T.om[1]) > 0.08) for (const t of this.near(T)) if (!t.down && !t.out) { const m = this.meets(t, T); if (m) this.knock(t, T, m); else if (t.fly) this.brush(t, T); }
    for (const t of this.swaying) { if (t.wiped !== this.now) { t.sv -= (70 * t.swing + 5 * t.sv) * dt; t.swing += t.sv * dt; } t.gust = Math.max(0, t.gust - dt / 1.4); if (!t.gust && t.wiped !== this.now && Math.abs(t.swing) + Math.abs(t.sv) * 0.1 < 0.01) { t.swing = t.sv = 0; this.swaying.delete(t); } this.write(t); }
    this.roll(dt, trucks); for (const t of this.moving) this.fall(t, dt, trucks); for (const B of this.banners) if (B.broken) this.pull(B, dt, trucks);
    for (const t of this.due) if (this.free(t, trucks)) this.get(t); if ((this.tick -= dt) < 0) { this.tick = 1; this.renew(trucks); }
  }
  /** One that is on its way down, or up again. */
  fall(t, dt, trucks) {
    const p = t.p, was = t.th; if (t.rise > 0) { t.rise = Math.max(0, t.rise - dt / 0.6); if (!t.rise) return this.plant(t); const k = smooth(0, 1, t.rise), f = t.from; t.th = f.th * k; t.q.slerpQuaternions(t.q0, f.q, k); for (let i = 0; i < 3; i++) p[i] = lerp([t.x, t.y, t.z][i], f.p[i], k); return this.write(t); }
    const up = 1 - 2 * (t.q.x * t.q.x + t.q.z * t.q.z); t.om += 1.5 * G / t.h * Math.sqrt(Math.max(0, 1 - up * up)) * dt; let th = was + t.om * dt, push = 0;      // a rod that turns about its foot
    for (const T of trucks) { const e = reach(T, t); if (e < 0.02) continue; const want = Math.min(Math.atan2(e, LOW), t.end); if (want > th) { th = Math.max(th, Math.min(want, was + t.most * dt)); t.om = clamp((th - was) / dt, t.om, t.most); } if (!t.struck) push = Math.max(push, e - LOW * Math.tan(Math.min(th, 1.5))); }      // her bumper goes on pressing it down. What cannot go over as quickly as she comes is carried along, foot and all
    const go = push > 0 ? push : 0, s = t.u * dt; if (go || s) { p[0] += t.dir[0] * go + t.way[0] * s; p[2] += t.dir[1] * go + t.way[1] * s; p[1] = this.w.height(p[0], p[2]); t.u = Math.max(0, t.u - 6 * dt, go ? Math.min(3, 0.4 * go / dt) : 0); t.slid = (t.slid || 0) + go + s; if (t.slid > 0.1) { t.slid = 0; t.end = this.rest(t); } }
    if (th >= t.end) { th = t.end; if (!t.struck) { t.struck = true; const a = clamp(t.om * t.h / 26, 0.05, 1); this.say(t, a * (t.thin ? 0.30 : 0.6), 0); if (!t.thin) { P.set(0, 0.7 * t.h, 0).applyQuaternion(this.turned(t, th)); this.puff(p[0] + P.x, p[1] + P.y, p[2] + P.z, a); } } t.om = t.om < 0.9 ? 0 : -Math.min(1.6, 0.18 * t.om); }
    if (t.thin) { t.bv -= (400 * t.b + 11 * t.bv) * dt; t.b = clamp(t.b + t.bv * dt, -0.32 * t.h, 0.1 * t.h); }      // a cane is whipped: its top lags behind, and swings after
    t.th = th; t.q.copy(this.turned(t, th)); this.write(t); if (t.struck && !t.om && t.u <= 0 && Math.abs(t.b) + Math.abs(t.bv) * 0.05 < 0.006) { t.b = t.bv = 0; this.write(t); this.moving.delete(t); this.lying.add(t); }
  }
  /** The drums and the bar. */
  roll(dt, trucks) {
    const L = this.barrels, busy = this.stirred; for (const b of L.list) {
      let T = trucks[0], near = 1e9; for (const q of trucks) { const e = Math.hypot(q.p[0] - b.p[0], q.p[2] - b.p[2]); if (e < near) { near = e; T = q; } } let struck = null; if (b.still) { if (near < 6 && Math.abs(T.v[0]) + Math.abs(T.v[2]) > 0.12 && this.hits(b, T)) struck = T; else if (!(b.on && !b.t.down && b.on.some((q) => q.t.down)) && !(b.prop && Math.hypot(b.prop[0].p[0] - b.prop[1], b.prop[0].p[2] - b.prop[2]) > 0.02)) continue; b.still = false; b.prop = null; b.rest = 0; b.t.down = true; b.t.when = this.now; busy.add(b); }
      const n = Math.max(1, Math.round(dt * 120)), was = [...b.v]; b.mute -= dt; for (let i = 0; i < n && !b.still; i++) L.move(b, dt / n, T); const v = Math.hypot(b.v[0], b.v[2]), hold = L.C.length && !this.hits(b, T) ? (b.bar ? 2.5 : 0.7) + Math.max(0, this.now - b.t.when - 2.5) + (PLAIN ? 5 * clamp(1 + thicket(b.p[0], -b.p[2])[0], 0, 1) : 0) : 0, k = v > 1e-4 ? Math.max(0, 1 - hold * dt / v) : 0; if (hold) { b.v[0] *= k; b.v[2] *= k; for (let i = 0; i < 3; i++) b.om[i] *= k; } b.calm = Math.hypot(...b.v) + WIDE * Math.hypot(...b.om) < 0.16 + clamp(0.06 * (this.now - b.t.when - 2.5), 0, 0.3) && L.C.length && (near > 6 || Math.abs(T.v[0]) + Math.abs(T.v[2]) < 0.1) ? (b.calm || 0) + dt : 0; if (b.calm > 0.7) { b.still = true; b.v.fill(0); b.om.fill(0); b.prop = [T, T.p[0], T.p[2]]; }      // hold: what grass and gravel take from what rolls, m/s2, and the thorns much more; from the third second on more and more, or in a rut it rocks to and fro for ever, and what trembles a little while it leans on something counts as calm. calm: no truck moves within six metres of it (since the convoy is about there is always one that drives somewhere); it may lean against one that stands (prop), and moves again when that one does
      if (struck) { const M = T.S.mass + 2 * T.S.axleMass; for (const i of [0, 2]) T.v[i] -= clamp((b.v[i] - was[i]) * b.m / M, -0.12, 0.12); this.scratch(T, [clamp(T.toBody([b.p[0] - T.p[0], 0, b.p[2] - T.p[2]])[0], -0.8, 0.8), T.S.boxes[0][1] + 0.12, edge(T.S)[T.speed < 0 ? 1 : 2]]); this.touch(b.t, T); }      // she feels it, but hardly
      for (const q of L.list) if (q !== b && !b.bar && !q.bar) { const x = q.p[0] - b.p[0], z = q.p[2] - b.p[2], e = Math.hypot(x, z) || 1; if (e > 2 * WIDE || Math.abs(q.p[1] - b.p[1]) > 0.7) continue; const vn = ((b.v[0] - q.v[0]) * x + (b.v[2] - q.v[2]) * z) / e, j = Math.max(0, vn) * 0.7, d = (2 * WIDE - e) / 2; for (const [o, s] of [[b, -1], [q, 1]]) { o.v[0] += s * j * x / e; o.v[2] += s * j * z / e; o.p[0] += s * d * x / e; o.p[2] += s * d * z / e; } if (q.still) { q.still = false; q.rest = 0; q.t.down = true; q.t.when = this.now; busy.add(q); } if (vn > 0.5) L.hits.push(['drum', clamp(vn / 6, 0.05, 1), [...q.p]]); }
    }
    for (const b of busy) { const t = b.t; t.q.set(...b.q); this.write(t); if (t.trunk) { t.trunk.x = b.p[0]; t.trunk.z = b.p[2]; } if (b.still) { busy.delete(b); this.lying.add(t); } } for (const [k, a, at] of L.hits) { this.sound(k, a, at); if (a > 0.3) this.puff(at[0], at[1] - 0.3, at[2], a * 0.6); } L.hits.length = 0;
  }
  /** Whether a truck runs into a drum, or into the bar. */
  hits(b, T) { const [W, r, f] = edge(T.S), y0 = T.S.boxes[0][1] - 0.05, on = (x, y, z, e) => { const m = T.toBody([x - T.p[0], y - T.p[1], z - T.p[2]]); return m[1] < T.S.boxes[1][2] && m[1] + (b.bar ? e : TALL) > y0 && Math.hypot(Math.max(0, Math.abs(m[0]) - W), Math.max(0, m[2] - f, r - m[2])) < e; }; if (!b.bar) return on(...b.p, WIDE); const [x, y, z, w] = b.q, u = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)]; return [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].some((k) => on(...b.p.map((v, i) => v + k * b.tall * u[i]), b.wide)); }

  // ---------- banners ----------
  /** Where the corners of a banner are tied to its pole i: [upper, lower]. */
  ends(B, i) { const p = B.poles[i]; return B.tie[i].map((h) => V(0, h, 0).applyQuaternion(p.q).add(P.set(...p.p))); }
  /** One of its poles is down: the cloth pulls the other one over, just as far as it has to, or all the way. */
  pull(B, dt, trucks) {
    const L = B.poles; L.forEach((p, i) => {
      const o = L[1 - i]; if (p.down) return; const [to] = this.ends(B, 1 - i), a = to.x - p.x, b = to.z - p.z, l = Math.hypot(a, b) || 1; let th = 0; const off = (k) => { P.set(0, B.tie[i][0], 0).applyQuaternion(this.turned(p, k)); return Math.hypot(P.x + p.x - to.x, P.y + p.y - to.y, P.z + p.z - to.z) - B.len; };
      p.base = p.q0; p.dir = [a / l, b / l]; if (off(0) > 0.01) { let u = 0, v = 1.05; if (off(v) > 0.3 && o.struck) return this.topple(p, a, b, 1); for (let k = 0; k < 9; k++) { const m = (u + v) / 2; if (off(m) > 0) u = m; else v = m; } th = v; } const was = p.th; p.th = clamp(th, was - 2.5 * dt, was + 4 * dt); if (p.th !== was) { p.q.copy(this.turned(p, p.th)); this.write(p); B.stir = true; }
    });
    const mid = B.t.p, by = trucks.filter((T) => Math.hypot(T.p[0] - mid[0], T.p[2] - mid[2]) < 16 && Math.hypot(T.v[0], T.v[2]) > 0.1); if (B.stir || by.length || L.some((p) => this.moving.has(p))) this.drape(B, by); B.stir = false; if (!L.some((p) => p.down || p.th)) { B.broken = false; this.drape(B); }
  }
  /** The cloth between its poles as they are now. What is too long hangs through; what hangs lower than the ground lies on it. While she drives through under it, it slides over her bonnet and her roof. */
  drape(B, trucks = []) {
    const { t, X, Y } = B, [[a, a2], [b, b2]] = [this.ends(B, 0), this.ends(B, 1)], far = a.distanceTo(b); if (far > B.len * 1.05) { const k = B.len / far; b.lerpVectors(a, b, k); b2.copy(b); }      // torn off at one end
    const D = Math.min(far, B.len), sag = Math.sqrt(3 * D * (B.len - D) / 8), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, lies = B.poles.find((p) => p.down), e = lies && lies.dir[0] * nx + lies.dir[1] * nz < 0 ? -1 : 1, W = X + 1, N = W * (Y + 1), S = this.g.attributes.position, O = this.g.attributes.normal, v0 = t.v0, at = [];
    for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) {
      const u = i / X, v = j / Y, x = lerp(a.x, b.x, u), z = lerp(a.z, b.z, u), drop = 1.15 * v; let y = lerp(a.y, b.y, u) - sag * 4 * u * (1 - u), off = 0.05 * Math.sin(u * 19) * Math.sin(u * PI); if (B.broken) { const g = this.floor(x, z) + 0.04, y0 = Math.max(y, g), room = y0 - g; if (drop > room) { off += e * (drop - room); y = this.floor(x + nx * off, z + nz * off) + 0.035; } else y = y0 - drop; } else y -= drop;
      const k = B.broken ? Math.max(smooth(0.09, 0, u), smooth(0.91, 1, u)) : 0, [p, q] = u < 0.5 ? [a, a2] : [b, b2], c = [x + nx * off, y, z + nz * off]; if (k) { c[0] = lerp(c[0], lerp(p.x, q.x, v), k); c[1] = lerp(c[1], lerp(p.y, q.y, v), k); c[2] = lerp(c[2], lerp(p.z, q.z, v), k); c[1] = Math.max(c[1], this.floor(c[0], c[2]) + 0.03); } for (const T of trucks) if (c[1] > this.floor(c[0], c[2]) + LOW) c[1] = Math.max(c[1], lid(T, c[0], c[2]) + 0.03); at.push(c); }
    for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const o = (i, j) => at[clamp(j, 0, Y) * W + clamp(i, 0, X)], p = o(i + 1, j), q = o(i - 1, j), r = o(i, j - 1), s = o(i, j + 1); A.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]).cross(P.set(r[0] - s[0], r[1] - s[1], r[2] - s[2])).normalize(); const c = o(i, j), k = v0 + j * W + i; for (const f of [0, 1]) { S.setXYZ(k + f * N, c[0] - t.x, c[1] - t.y, c[2] - t.z); O.setXYZ(k + f * N, f ? -A.x : A.x, f ? -A.y : A.y, f ? -A.z : A.z); } }
    for (const q of [S, O]) { q.addUpdateRange(3 * v0, 6 * N); q.needsUpdate = true; } this.write(t);
  }

  // ---------- standing up again ----------
  /** Exactly as it was put up. */
  plant(t) {
    for (const L of [this.moving, this.lying, this.due, this.swaying]) L.delete(t); Object.assign(t, { th: 0, om: 0, u: 0, b: 0, bv: 0, rise: 0, gone: 0, turn: 0, swing: 0, sv: 0, gust: 0, slid: 0, down: false, struck: false }); t.q.copy(t.q0); const b = t.body; if (b) { this.stirred.delete(b); b.home[0].forEach((v, i) => { b.p[i] = v; }); b.q = [...b.home[1]]; b.v.fill(0); b.om.fill(0); b.rest = b.mute = 0; b.prop = null; b.still = b.free = true; if (t.trunk) { t.trunk.x = t.x; t.trunk.z = t.z; } } else { t.p[0] = t.x; t.p[1] = t.y; t.p[2] = t.z; } this.write(t); if (t.banner) t.banner.stir = true;
  }
  /** Gets up, in half a second; a drum or the bar is just there again. */
  get(t) { this.due.delete(t); if (t.body) return this.plant(t); this.lying.delete(t); t.from = { th: t.th, q: t.q.clone(), p: [...t.p] }; t.rise = 1; t.b = t.bv = 0; this.moving.add(t); }
  /** Everything stands, at the start of a day. */
  clear() { this.w.give?.reset(); for (const t of this.list) if (t.down || t.th || t.swing || t.gust) this.plant(t); for (const B of this.banners) if (B.broken) { B.broken = B.stir = false; this.drape(B); } this.seen.clear(); this.tick = 1; }
  /** Whether nobody is in the way of it, nor drives towards it with it right before her nose. */
  free(t, trucks) { const L = [[t.x, t.z], [t.p[0], t.p[2]], ...(t.body ? [] : [[t.p[0] + t.dir[0] * 0.8 * t.h, t.p[2] + t.dir[1] * 0.8 * t.h]])]; return trucks.every((T, i) => L.every(([x, z]) => Math.hypot(T.p[0] - x, T.p[2] - z) > 4.2) && (i > 0 || (() => { const m = T.toBody([t.x - T.p[0], 0, t.z - T.p[2]]); return m[2] < 0 || m[2] > NOSE || Math.abs(m[0]) > 2.4; })())); }
  /** A trial is begun anew: what belongs to it stands again, or gets up as soon as she is out of its way; but not what she has only just run over, such as the flag at its start. dark: the screen is black, so nobody sees it happen. */
  again(of, dark = false) { for (const t of this.list) if (t.of === of && t.down && (dark || this.now - t.when > 4)) { if (dark && this.free(t, this.trucks)) this.plant(t); else this.due.add(t); } }
  /** What belongs to something (of) is not there yet (out), or it gets up from the ground, where it has lain unseen. For flags, canes and boards. */
  stow(of, out) { for (const t of this.list) { if (t.of !== of || !!t.out === out) continue; t.out = out; this.plant(t); if (out || !this.mesh) continue; t.dir = t.flat ? [Math.sin(t.yaw), Math.cos(t.yaw)] : [Math.cos(t.yaw), -Math.sin(t.yaw)]; t.base = t.q0.clone(); t.th = 1.5; t.q.copy(this.turned(t, 1.5)); this.get(t); } }
  /** Once a second: what she has left far behind her stands again, and nobody has seen how. */
  renew(trucks) { if (this.cam) for (const t of this.lying) { const k = away([[t.x, t.z], [t.p[0], t.p[2]]], trucks[0], this.cam); t.gone = k ? t.gone + 1 : 0; if (k > 1 && t.gone >= LONG && this.free(t, trucks)) this.plant(t); } }
  /** Where something stands or lies that would take the view, for the photographer: [{ x, z, r }]. */
  about() { return this.list.filter((t) => t.r && !t.out && (!t.down || t.kind === 'drum')).map((t) => ({ x: t.p[0], z: t.p[2], r: t.r })); }
  /** A round of the gun has landed there. */
  burst(x, z, far = 3.5) {
    this.w.give?.shot(x, z, far);
    for (const t of this.list) { const a = t.p[0] - x, b = t.p[2] - z, e = Math.hypot(a, b); if (e > far || t.sheet || t.out) continue; const v = 3 + 10 * (1 - e / far); if (!t.body) { if (!t.down) this.topple(t, a || 1, b, v); continue; } const q = t.body, l = e || 1; q.v[0] += a / l * v; q.v[1] += 0.35 * v; q.v[2] += b / l * v; q.om[0] += b / l * v; q.om[2] -= a / l * v; q.still = false; q.rest = 0; t.down = true; t.when = this.now; this.stirred.add(q); this.lying.delete(t); }
  }
}
