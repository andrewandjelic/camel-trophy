/* The picture of thrown water and of foam for splash.js, as plain numbers: spray(D, w, h) fills the pixels of a picture twice as wide as it is high. Nothing of the browser is used here, so any thread can work it out.
 * Left: a sheet of water as a camera stops it. To the right is where it flies: streaks along its way, short straight fingers at its front, and round it a great many drops, which are still there when the sheet between them has torn.
 * Right: froth in a square that repeats without a seam: walls between bubbles of three sizes, pulled out of shape. Red: how thick, green: light and shade, blue (froth only): slow waves, by which a patch gets an outline of its own. */
import { clamp, smooth, rng } from './world.js'; import { noise } from './noise.js';
export function spray(D, w, h) {
  const R = rng(41), wave = (n) => { const L = Float32Array.from({ length: n * n }, () => R() * 2 - 1); return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i0 = (i % n + n) % n, i1 = (i0 + 1) % n, j0 = (j % n + n) % n * n, j1 = (j0 + n) % (n * n), p = L[j0 + i0], q = L[j1 + i0]; return (p + (L[j0 + i1] - p) * a) * (1 - b) + (q + (L[j1 + i1] - q) * a) * b; }; };      // soft noise that repeats
  const walls = (n) => { const X = Float32Array.from({ length: n * n }, R), Y = Float32Array.from({ length: n * n }, R); return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = ((j + q) % n + n) % n * n + ((i + p) % n + n) % n, dx = i + p + X[k] - x, dy = j + q + Y[k] - y, e = dx * dx + dy * dy; if (e < a) { b = a; a = e; } else if (e < b) b = e; } return Math.sqrt(b) - Math.sqrt(a); }; };      // how far from the wall between two bubbles, in bubbles
  const b1 = walls(6), b2 = walls(14), b3 = walls(33), w1 = [wave(4), wave(9)], w2 = [wave(4), wave(9)], slow = [wave(3), wave(7)];
  for (let j = 0; j < h; j++) for (let i = h; i < w; i++) {
    const k = (j * w + i) * 4, U = (i - h) / h, V = j / h, x = U + 0.050 * w1[0](U, V) + 0.020 * w1[1](U, V), y = V + 0.050 * w2[0](U, V) + 0.020 * w2[1](U, V), t = 0.40 * smooth(0.36, 0.03, b1(x, y)) + 0.36 * smooth(0.44, 0.04, b2(x, y)) + 0.30 * smooth(0.55, 0.05, b3(x, y)), n = 0.6 * slow[0](U, V) + 0.4 * slow[1](U, V);
    D[k] = 255 * clamp(0.08 + 0.92 * t + 0.16 * n, 0, 1); D[k + 1] = 255 * clamp(0.55 + 0.45 * t + 0.2 * n, 0, 1); D[k + 2] = 255 * clamp(0.5 + 0.62 * n, 0, 1); D[k + 3] = 255;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < h; i++) {
    const k = (j * w + i) * 4, u = i / h * 2 - 1, v = j / h * 2 - 1, x = u * (u > 0 ? 0.98 : 0.90), y = v * (1.10 - 0.10 * u), e = Math.sqrt(x * x + y * y), q = v + 0.05 * noise(u * 2.1 + 3, v * 2.3 + 9), s = 0.55 * noise(u * 1.5 + 5, q * 9 + 2) + 0.30 * noise(u * 2.8 + 17, q * 21 + 8) + 0.15 * noise(u * 6 + 31, q * 43 + 5), fine = noise(u * 19 + 7, v * 23 + 3);
    const body = clamp(1.05 - 1.22 * e ** 1.35 + (0.20 + 0.46 * smooth(0.1, 0.9, e)) * s + 0.16 * noise(u * 2.6 + 60, v * 3.1 + 8) + 0.07 * fine - 0.34 * smooth(0.20, 1, u) * smooth(0.45, -0.35, s), 0, 1) * smooth(1, 0.86, Math.max(Math.abs(u), Math.abs(v)));
    D[k] = 255 * body; D[k + 1] = 255 * clamp(0.54 + 0.42 * s + 0.10 * fine, 0, 1); D[k + 2] = 0; D[k + 3] = 255;
  }
  for (let n = 0; n < 1500; n++) {      // the drops, most of them small, a little longer than wide along their flight; the further out, the more of them
    const a = R() * 6.2832, e = 0.98 * Math.sqrt(0.10 + 0.90 * R()), r = h / 256 * (0.55 + 2.9 * R() ** 5 + 0.5 * R()), l = r * (1.1 + 1.1 * R()), cx = (0.5 + 0.49 * e * Math.cos(a)) * h, cy = (0.5 + 0.45 * e * Math.sin(a)) * h, much = (0.45 + 0.53 * R()) * smooth(1.02, 0.80, e), light = 0.72 + 0.28 * R();
    for (let j = Math.max(0, Math.ceil(cy - r - 1)); j <= Math.min(h - 1, cy + r + 1); j++) for (let i = Math.max(0, Math.ceil(cx - l - 1)); i <= Math.min(h - 1, cx + l + 1); i++) { const g = Math.sqrt(((i - cx) / (l + 0.5)) ** 2 + ((j - cy) / (r + 0.5)) ** 2), k = (j * w + i) * 4; if (g >= 1) continue; const p = 255 * much * Math.min(1, 1.9 * (1 - g)); if (p > D[k]) { D[k] = p; D[k + 1] = 255 * light; } }
  }
}
