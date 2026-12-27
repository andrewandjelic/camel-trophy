/* Pictures that are nothing but sums, dot by dot, as bare numbers: the curtain of sand, torn water, billows of dust, tufts of grass, the shadows of the clouds. No three.js and nothing of the page in here, so that a thread of its own can paint them while the page builds the trucks (painter.js). What each of them is for stands in the file that asks for it. */
import { clamp, lerp, smooth, noise, rng, ANDES } from './world.js';
const TAU = 2 * Math.PI;
/** Something to paint on, n dots wide and high, in the page and in a thread alike. The strokes are laid by the processor in both, so they come out the same. */
export const easel = (n) => { const c = globalThis.document ? document.createElement('canvas') : new globalThis.OffscreenCanvas(n, n); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); };
/** Sand off a wheel (sand.js), w dots wide and high. */
export function sand(w = 1024) {
  const D = new Uint8ClampedArray(w * w * 4), H = w / 2, fold = (a, b) => 0.55 * noise(a, b) + 0.30 * noise(a * 2.3 + 9, b * 2.3) + 0.15 * noise(a * 5.1, b * 5.1 + 4);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const n = (i >= H) + 2 * (j >= H), u = (i % H) / H * 2 - 1, v = (j % H) / H * 2 - 1, z = 31 * n, f = fold(u * 2.2 + z, v * 2.7), e = Math.hypot(u * (u > 0 ? 1.05 : 0.92), v * (1.12 + 0.25 * u)), g = noise(u * 9 + z, v * 34) * 0.30 + noise(u * 24 + z, v * 80 + 3) * 0.36 + noise(u * 76, v * 127 + z) * 0.46;
    D.set([255 * clamp(1.12 - e * 1.22 + 0.62 * f + 0.20 * noise(u * 11 + z, v * 13), 0, 1), 255 * clamp(0.5 + 0.95 * f, 0, 1), 255 * clamp(0.5 + 0.8 * g, 0, 1), 255], (j * w + i) * 4);
  } return D;
}
/** Torn water and foam (splash.js), side by side. */
export function splash(w = 512, h = 256) {
  const D = new Uint8ClampedArray(w * h * 4), R = rng(41), cells = (n) => { const P = Array.from({ length: n * n }, () => [R(), R(), R()]); return (u, v) => { const i = Math.floor(u * n), j = Math.floor(v * n); let a = 9, b = 9, k = 0; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const c = P[((j + q + n) % n) * n + (i + p + n) % n], e = Math.hypot(i + p + c[0] - u * n, j + q + c[1] - v * n); if (e < a) { b = a; a = e; k = c[2]; } else if (e < b) b = e; } return [b - a, a, k]; }; }, A = cells(7), B = cells(19), C = cells(30), one = (a) => ((a % 1) + 1) % 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i % h) / h * 2 - 1, v = j / h * 2 - 1, k = (j * w + i) * 4; if (i >= h) { const e = Math.hypot(u, v), [a] = A(i % h / h, j / h), [b] = B(i % h / h, j / h), n = noise(u * 2.3 + 7, v * 2.3); D.set([255 * clamp(1.25 - e * 1.25 + 0.5 * n, 0, 1) * clamp(0.75 * smooth(0.30, 0.02, a) + 0.75 * smooth(0.42, 0.05, b), 0, 1), 255 * clamp(0.72 + 0.4 * n, 0, 1), 0, 255], k); continue; }
    const p = u + 0.16 * noise(u * 2.3 + 7, v * 2.9), q = v + 0.20 * noise(u * 1.5 + 3, v * 2.1 + 9) + 0.07 * noise(u * 5 + 1, v * 6 + 5), fold = (a, b, c) => 1 - 2.2 * Math.abs(noise(p * a + c, q * b + c * 1.7)), t = 0.50 * fold(1.5, 4.6, 5) + 0.32 * fold(3.6, 10, 11) + 0.18 * fold(8, 21, 23), e = Math.hypot(u * (u > 0 ? 1.04 : 0.92), v * (1.12 - 0.14 * u)), net = smooth(0.42, 0.04, A(one(p * 0.42 + 0.5), one(q * 0.66 + 0.5))[0]) - 0.45, [, a, c] = C(i / h, j / h), r = 0.26 * (0.55 + c);
    D.set([255 * Math.max(clamp(1.02 - e * 1.22 + 0.34 * noise(u * 2.1 + 31, v * 2.6) + (0.12 + 0.60 * smooth(0.05, 0.9, e)) * t + 0.26 * net * smooth(-0.05, 0.5, e), 0, 1), c < 0.5 ? 0.62 * smooth(r, r * 0.45, a) * smooth(1, 0.72, e) * smooth(0.25, 0.55, e) : 0) * smooth(1, 0.9, Math.max(Math.abs(u), Math.abs(v))), 255 * clamp(0.56 + 0.34 * noise(u * 2.6 + 60, v * 3.1 + 8) + 0.30 * t + 0.22 * noise(u * 6 + 40, v * 7) + 0.12 * net, 0, 1), 0, 255], k);
  } return D;
}
export const CELL = 64, DEEP = 26;
/** Four billows of dust (billow.js), CELL dots wide and high and DEEP deep, and how much light gets to every place in them from six sides: two pictures, each four of them. */
export function heaps() {
  const W = CELL * 2, A = new Uint8Array(W * W * 4), B = new Uint8Array(W * W * 4), R = rng(41), G = 20, V = Float32Array.from({ length: G ** 3 }, R), n = CELL * CELL * DEEP, D = new Float32Array(n), S = Array.from({ length: 6 }, () => new Float32Array(n)), I = (i, j, k) => (k * CELL + j) * CELL + i, wrap = (v) => ((v % G) + G) % G;
  const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), a = wrap(i), b = wrap(i + 1), c = wrap(j) * G, d = wrap(j + 1) * G, p = wrap(k) * G * G, q = wrap(k + 1) * G * G; return lerp(lerp(lerp(V[p + c + a], V[p + c + b], u), lerp(V[p + d + a], V[p + d + b], u), v), lerp(lerp(V[q + c + a], V[q + c + b], u), lerp(V[q + d + a], V[q + d + b], u), v), w); };
  const dx = 2 / CELL, dz = 2 / DEEP, SOAK = Float32Array.from({ length: 201 }, (_, i) => 0.72 * Math.exp(-0.065 * i) + 0.28 * Math.exp(-0.013 * i));      // for every hundredth of what lies before a place. Light gets further in than it would straight: it is thrown about from grain to grain
  for (let v = 0; v < 4; v++) {
    const L = [[0, -0.1, 0, 0.52]]; for (let i = 0; i < 15; i++) { const a = R() * 6.283, b = (R() - 0.45) * 1.8, r = 0.20 + 0.20 * R(), d = (0.34 + 0.30 * R()) * Math.min(1, (0.93 - r) / 0.6), c = Math.cos(b); L.push([Math.cos(a) * c * d, Math.sin(b) * d, Math.sin(a) * c * d, r]); }
    for (let k = 0; k < DEEP; k++) for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) { const x = (i + 0.5) * dx - 1, y = (j + 0.5) * dx - 1, z = (k + 0.5) * dz - 1, r = Math.sqrt(x * x + y * y + z * z); let f = -1; if (r < 1) { for (let l = 0; l < 16; l++) { const q = L[l], a = x - q[0], b = y - q[1], c = z - q[2], e = 1 - Math.sqrt(a * a + b * b + c * c) / q[3]; if (e > f) f = e; } if (f > -0.45) f += 0.85 * (0.52 * vn(x * 3 + v * 7, y * 3, z * 3) + 0.30 * vn(x * 6.5, y * 6.5 + v * 5, z * 6.5) + 0.18 * vn(x * 13, y * 13, z * 13 + v * 3) - 0.5); } D[I(i, j, k)] = f <= 0 ? 0 : smooth(0, 0.28, f) * smooth(1, 0.84, r); }
    // how much of it lies before every cell, seen from each of the six sides
    for (let k = 0; k < DEEP; k++) for (let j = 0; j < CELL; j++) { let s = 0; for (let i = CELL - 1; i >= 0; i--) { const q = I(i, j, k); S[0][q] = s; s += D[q] * dx; } s = 0; for (let i = 0; i < CELL; i++) { const q = I(i, j, k); S[1][q] = s; s += D[q] * dx; } } for (let k = 0; k < DEEP; k++) for (let i = 0; i < CELL; i++) { let s = 0; for (let j = CELL - 1; j >= 0; j--) { const q = I(i, j, k); S[2][q] = s; s += D[q] * dx; } s = 0; for (let j = 0; j < CELL; j++) { const q = I(i, j, k); S[3][q] = s; s += D[q] * dx; } }
    for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) { let s = 0; for (let k = DEEP - 1; k >= 0; k--) { const q = I(i, j, k); S[4][q] = s; s += D[q] * dz; } const all = s; s = 0; for (let k = 0; k < DEEP; k++) { const q = I(i, j, k); S[5][q] = s; s += D[q] * dz; }
      const l = [0, 0, 0, 0, 0, 0]; let t = 1; for (let k = DEEP - 1; k >= 0 && t > 0.01; k--) { const q = I(i, j, k), a = D[q] && 1 - Math.exp(-9 * D[q] * dz); if (a) for (let e = 0; e < 6; e++) l[e] += t * a * SOAK[(S[e][q] * 100) | 0]; t *= 1 - a; } const o = ((v >> 1) * CELL + j) * W + (v & 1) * CELL + i, g = (e) => 255 * clamp((l[e] + 0.02) / (1.03 - t), 0, 1); A.set([g(0), g(1), g(2), g(3)], o * 4); B.set([g(4), g(5), 255 * clamp(all / 1.25, 0, 1), 255], o * 4); }
  }
  return [A, B];
}
/** Where the clouds keep the sun off the plain (Heaven.shadows in clouds.js), n dots wide and high. */
export function cast(n = 512) {
  const A = new Uint8Array(n * n), h = (x, y, p) => { x = ((x % p) + p) % p; y = ((y % p) + p) % p; const v = Math.sin(x * 127.1 + y * 311.7 + p * 7.7) * 43758.5453; return v - Math.floor(v); }, vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return lerp(lerp(h(i, j, p), h(i + 1, j, p), s), lerp(h(i, j + 1, p), h(i + 1, j + 1, p), s), t); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let s = 0, a = 0.5; for (let p = 7; p < 120; p *= 2) { s += a * vn(u * p, v * p, p); a *= 0.5; } A[y * n + x] = 255 * (1 - (ANDES ? 0.66 * smooth(0.60, 0.70, s) : 0.80 * smooth(0.55, 0.66, s))); } return A;
}
/** A soft puff (Pool in fx.js). */
export function puff(w = 128) {
  const D = new Uint8ClampedArray(w * w * 4);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const u = i / w * 2 - 1, v = j / w * 2 - 1, r = Math.hypot(u, v), f = noise(i / 9, j / 9) * 0.5 + noise(i / 21, j / 21) * 0.6, k = (j * w + i) * 4; D[k] = D[k + 1] = D[k + 2] = 200 + 50 * f; D[k + 3] = 255 * smooth(1, 0.15, r + f * 0.35 * r) ** 1.5; }
  return D;
}
/** Seamless noise, 0 to 1 round 0.5: one layer for each number of cells, the finer ones weaker. */
export function clouds(n, seed, cells, gain = 0.55, punch = 1.5) {
  const R = rng(seed), out = new Float32Array(n * n); let sum = 0, amp = 1;
  for (const c of cells) { const G = Float32Array.from({ length: c * c }, R); sum += amp; for (let y = 0; y < n; y++) { const v = (y + 0.5) / n * c, j = Math.floor(v), g = v - j, t = g * g * (3 - 2 * g), a = (j % c) * c, b = ((j + 1) % c) * c; for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * c, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f), p = i % c, q = (i + 1) % c; out[y * n + x] += amp * lerp(lerp(G[a + p], G[a + q], s), lerp(G[b + p], G[b + q], s), t); } } amp *= gain; }
  for (let i = 0; i < out.length; i++) out[i] = clamp((out[i] / sum - 0.5) * punch + 0.5, 0, 1); return out;
}
/** The four layers of the picture of the land (land() in grass.js). */
export const grassland = () => [clouds(256, 21, [8, 16, 32, 64, 128], 0.7, 1.9), clouds(256, 22, [6, 16, 40, 100], 0.6, 1.7), clouds(256, 23, [3, 7, 16, 48], 0.6, 2.0), clouds(256, 24, [5, 13, 32, 64], 0.55, 1.9)];
export const TILE = 16;      // metres that the pictures of the tufts and of the land's own small things cover before they repeat
/** Where every tuft stands and how large it is, and the four layers of their picture (tufts() in grass.js). */
export function tufted() {
  const R = rng(1991), n = 512, L = [], foot = new Float32Array(n * n), G = Array.from({ length: TILE * TILE }, () => []), near = (x, z, m) => { const i = Math.floor(x), j = Math.floor(z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of G[((j + b + TILE) % TILE) * TILE + (i + a + TILE) % TILE]) { const u = Math.abs(q.x - x), v = Math.abs(q.z - z); if (Math.hypot(Math.min(u, TILE - u), Math.min(v, TILE - v)) < m) return true; } return false; };      // G: which of them stand in each square metre
  const N = clouds(64, 34, [7, 15, 31], 0.8, 2.2); for (let k = 0; k < 30000 && L.length < 1280; k++) { const x = R() * TILE, z = R() * TILE, v = N[Math.floor(z * 4) * 64 + Math.floor(x * 4)]; if (!near(x, z, lerp(0.50, 0.17, v) + 0.08 * R())) { const q = { x, z, size: 0.55 + 0.75 * R() ** 1.6, rank: R(), spin: R() }; L.push(q); G[Math.floor(z) * TILE + Math.floor(x)].push(q); } }
  for (const q of L) { const r = 0.27 * q.size, m = r / TILE * n, cx = q.x / TILE * n, cz = q.z / TILE * n; for (let j = Math.floor(cz - m); j <= cz + m; j++) for (let i = Math.floor(cx - m); i <= cx + m; i++) { const e = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / m, k = ((j + n) % n) * n + (i + n) % n; foot[k] = Math.max(foot[k], smooth(1, 0.25, e)); } }
  return { list: L, layers: [foot, clouds(n, 31, [32, 64, 128, 256], 0.8, 1.9), clouds(n, 32, [128, 256, 256], 0.9, 1.8), clouds(n, 33, [8, 20, 48], 0.7, 1.8)] };
}
/** Sprays of tiny feathered leaves, painted once: two seen from below (512 square), four from the side (512 x 256). Only light and dark and a little hue; the tree brings the colour. */
export function sprays() {
  const N = 1024, g = easel(N), R = rng(77), any = (k) => (R() - 0.5) * k; g.lineCap = 'round';
  const leaf = (x, y, a, s, l) => { g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 1.5 * s; for (let k = 0; k < 7; k++) for (const e of [1, -1]) { const u = (k - 1) * 2.9 * s, w = 5.2 * s * (1 - 0.12 * Math.abs(k - 3)); g.strokeStyle = `hsl(${68 + any(26)} ${26 + any(14)}% ${l + any(20)}%)`; g.beginPath(); g.moveTo(u, 0); g.lineTo(u + w * 0.45, e * w); g.stroke(); } g.restore(); };      // a feathered leaf 6 to 8 cm long: seven pairs of thin leaflets with light between them
  const twig = (x, y, a, len, bend, w, l, every) => { g.strokeStyle = `hsl(30 16% ${26 + any(8)}%)`; g.lineWidth = w; const n = Math.ceil(len / 7), P = [[x, y, a]]; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += bend / n + any(0.26); x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); P.push([x, y, a]); } g.stroke(); P.forEach(([p, q, b], i) => { if (i < 2) return; for (const e of [1, -1]) if (R() < every) leaf(p + any(8), q + any(8), b + e * (0.8 + any(0.8)), 0.9 + 0.5 * R(), l); }); return P; };
  const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x + 3, y + 3, w - 6, h - 6); g.clip(); f(); g.restore(); };
  for (let v = 0; v < 2; v++) clip(v * 512, 0, 512, 512, () => { const X = v * 512 + 256, Y = 256; for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + any(0.5), P = twig(X + any(50), Y + any(50), a, 120 + 110 * R(), any(1.0), 2.4, 38, 0.46); for (let q = 3; q < P.length - 2; q += 3) twig(P[q][0], P[q][1], P[q][2] + (R() < 0.5 ? 1 : -1) * (0.6 + 0.6 * R()), 34 + 60 * R(), any(0.9), 1.2, 46, 0.62); } });
  for (let v = 0; v < 4; v++) clip((v & 1) * 512, 512 + (v >> 1) * 256, 512, 256, () => { const X = (v & 1) * 512 + 256, Y = 512 + (v >> 1) * 256 + 240; for (let k = 0; k < 14; k++) { const u = (k + 0.5) / 14 * 2 - 1 + any(0.14), P = twig(X + any(150), Y - 30 * R(), -Math.PI / 2 + u * 1.25, (120 + 95 * R()) * (0.8 + 0.25 * Math.abs(u)), u * 0.4, 2.2, lerp(30, 42, R()), 0.42); for (let q = 4; q < P.length - 2; q += 3) twig(P[q][0], P[q][1], P[q][2] + (R() < 0.5 ? 1 : -1) * (0.5 + 0.6 * R()), 30 + 52 * R(), -u * 0.3, 1.2, 48, 0.62); } });
  const I = g.getImageData(0, 0, N, N), D = I.data, m = [0, 0, 0, 0]; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { m[0] += D[i]; m[1] += D[i + 1]; m[2] += D[i + 2]; m[3]++; } for (let i = 0; i < D.length; i += 4) { const a = D[i + 3] / 255; for (let k = 0; k < 3; k++) D[i + k] = lerp(m[k] / m[3], D[i + k], a > 0.6 ? 1 : a / 0.6); }      // what is empty takes the mean colour, or small copies would get dark rims
  return new Uint8Array(D.buffer);
}
/** Two sorts of wet clay, made here because no photo in assets/ shows it: torn up by wheels, and smeared flat by them. 2.4 m square, seamless. For each point: slope along x and y, height, tone (dark in the cracks, pale on the backs); first all of the torn one, then the smeared one. For the ground of Sabah (arrays() in ground.js), size dots wide and high. */
export function clay(size = 1024) {
  const out = new Uint8Array(8 * size * size), N = size, m = N - 1, n2 = N * N, PX = 2.4 / N, F = () => new Float32Array(n2);
  // seamless noise, -1 to 1, a by b cells, bent by the fields X and Y. half: worked out on every second point only, enough for what is large
  const field = (R, a, b, X, Y, half) => {
    const A = F(), G = Float32Array.from({ length: a * b }, () => R() * 2 - 1), q = half ? 2 : 1;
    for (let y = 0; y < N; y += q) for (let x = 0; x < N; x += q) { const o = y * N + x; let u = x / N * a, v = y / N * b; if (X) { u += X[o] * a; v += Y[o] * b; } const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), i0 = i & (a - 1), i1 = (i + 1) & (a - 1), j0 = (j & (b - 1)) * a, j1 = ((j + 1) & (b - 1)) * a, c = G[j0 + i0] + (G[j0 + i1] - G[j0 + i0]) * s, d = G[j1 + i0] + (G[j1 + i1] - G[j1 + i0]) * s; A[o] = c + (d - c) * t; }
    if (half) { for (let y = 0; y < N; y += 2) for (let x = 1; x < N; x += 2) A[y * N + x] = (A[y * N + x - 1] + A[y * N + ((x + 1) & m)]) / 2; for (let y = 1; y < N; y += 2) for (let x = 0; x < N; x++) A[y * N + x] = (A[(y - 1) * N + x] + A[((y + 1) & m) * N + x]) / 2; }
    return A;
  };
  const blur = (A, r) => {
    const B = F(), C = F(), k = 1 / (2 * r + 1), S = new Float32Array(N); for (let y = 0; y < N; y++) { const o = y * N; let s = 0; for (let x = -r; x <= r; x++) s += A[o + (x & m)]; for (let x = 0; x < N; x++) { B[o + x] = s * k; s += A[o + ((x + r + 1) & m)] - A[o + ((x - r) & m)]; } }
    for (let y = -r; y <= r; y++) for (let x = 0; x < N; x++) S[x] += B[(y & m) * N + x]; for (let y = 0; y < N; y++) { const a = ((y + r + 1) & m) * N, b = ((y - r) & m) * N, o = y * N; for (let x = 0; x < N; x++) { C[o + x] = S[x] * k; S[x] += B[a + x] - B[b + x]; } } return C;
  };
  let at = 0; for (const torn of [1, 0]) {
    const R = rng(torn ? 5 : 9), H = F(), tone = F(), X = F(), Y = F(), rough = field(R, 128, 128);
    { const p = [4, 4, 16, 16].map((c) => field(R, c, c, 0, 0, 1)), k = torn ? 0.055 : 0.050; for (let i = 0; i < n2; i++) { X[i] = p[0][i] * k + p[2][i] * 0.012; Y[i] = p[1][i] * k * (torn ? 1 : 0.7) + p[3][i] * 0.012; } }
    // folds of kneaded clay, sharp in the valleys and round on the backs; in the smeared one soft swells, and scrapes along x, the way the wheels go
    for (const [a, b, h, half] of torn ? [[8, 8, 0.030, 1], [16, 16, 0.022, 1], [32, 32, 0.010, 1], [64, 64, 0.0030]] : [[4, 8, 0.0120, 1], [8, 16, 0.0060, 1], [8, 64, 0.0012, 1], [16, 128, 0.0006]]) { const A = field(R, a, b, X, Y, half); for (let i = 0; i < n2; i++) { const v = !torn && b < 64 ? 0.5 + 0.5 * A[i] : Math.abs(A[i]) * 2.3; H[i] += h * (v < 1 ? v * (2 - v) : 1); } } { const fine = field(R, 256, 256); for (let i = 0; i < n2; i++) H[i] += torn ? rough[i] * 0.0022 + fine[i] * 0.0012 : rough[i] * 0.0005; }
    const where = field(R, 4, 8, X, Y, 1); if (!torn) { const c = field(R, 4, 8, X, Y, 1); for (let i = 0; i < n2; i++) { const v = Math.abs(c[i] + rough[i] * 0.02); if (v < 0.055) H[i] -= 0.008 * smooth(0.055, 0, v) * smooth(0.05, 0.35, where[i]); } }      // a few long cracks
    // lumps thrown on top: stumps with crooked sides
    for (const [n, r0, r1, p] of torn ? [[90, 0.045, 0.095, 1.5], [420, 0.022, 0.045, 1.2], [1700, 0.010, 0.022, 1.1], [3600, 0.005, 0.010, 1]] : [[90, 0.014, 0.036, 1.5], [1300, 0.005, 0.014, 1.4]]) for (let q = 0; q < n; q++) {
      const cx = R() * N | 0, cy = R() * N | 0, r = r0 + (r1 - r0) * R() ** p, c = cy * N + cx, shade = (R() - 0.5) * 0.11; if (!torn && smooth(-0.1, 0.45, where[c]) < R()) continue;
      const P = [], a0 = R() * 6.28, S = 5 + (R() * 3 | 0), el = 1 + R() * 0.8, ea = R() * 3.14, ce = Math.cos(ea), se = Math.sin(ea), top = r * (0.55 + 0.55 * R()), tx = (R() - 0.5) * 0.7, ty = (R() - 0.5) * 0.7, z0 = H[c] - (0.2 + 0.4 * R()) * top, w = Math.ceil(r * 2 / PX), jag = r * (0.12 + 0.14 * R());
      for (let k = 0; k < S; k++) { const a = a0 + (k + 0.6 * (R() - 0.5)) * 6.283 / S, s = 0.8 + 1.5 * R(); P.push(Math.cos(a) * s, Math.sin(a) * s, r * (0.75 + 0.35 * R()) * s); }
      for (let y = -w; y <= w; y++) for (let x = -w; x <= w; x++) { if (x * x + y * y > w * w) continue; const i = ((cy + y) & m) * N + ((cx + x) & m), dx = x * PX + X[i] * 0.9, dy = y * PX + Y[i] * 0.9, u = (dx * ce + dy * se) / el, v = dy * ce - dx * se; let h = top + tx * u + ty * v; for (let k = 0; k < P.length; k += 3) { const s = P[k + 2] - P[k] * u - P[k + 1] * v; if (s < h) h = s; } h += rough[i] * jag; if (h > 0 && z0 + h > H[i]) { H[i] = z0 + h; tone[i] = shade; } }
    }
    const Q = blur(H, 1), b1 = blur(Q, 3), b2 = blur(Q, 10), b3 = blur(Q, 32), g = N / 4.8 * 255 * (torn ? 0.2 : 0.5), [e1, e2, e3, z0, z1] = torn ? [28, 17, 9, 0.01, 0.12] : [60, 26, 13, -0.01, 0.04], u8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, at += 4) { const i = y * N + x, h = Q[i]; out[at] = u8(128 + (Q[y * N + ((x + 1) & m)] - Q[y * N + ((x - 1) & m)]) * g); out[at + 1] = u8(128 + (Q[((y + 1) & m) * N + x] - Q[((y - 1) & m) * N + x]) * g); out[at + 2] = u8((h - z0) / z1 * 255); out[at + 3] = u8((0.5 + (h - b1[i]) * e1 + (h - b2[i]) * e2 + (h - b3[i]) * e3 + tone[i]) * 255); }
  }
  return out;
}
