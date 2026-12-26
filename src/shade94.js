/* The shade of the mountain in the cleft of the Andes. The shadows of trucks and stones reach some twenty metres round whoever plays; those of walls seventy metres high do not come from there, and without them the sun shone on the bottom of the gorge from nine to six. So for the cleft and the slopes round it there is a picture seen from above, OPEN (jungle.js): red, how much of the sky a place sees, worked out once; green, whether the sun gets there, worked out anew whenever it has moved by half a degree. Every lit thing in the game reads it, the ground, the truck, the flags.
 *   const shade = new Shade(world); shade.step(sunDir, eye.x) */
import { clamp, lerp, smooth, HALF } from './world.js'; import { OPEN, BOX } from './jungle.js';
const N = 256, S0 = 640, S1 = 910, CS = (S1 - S0) / N, CD = 2 * HALF / N;
export class Shade {
  constructor(world) {
    const H = this.H = new Float32Array(N * N), D = this.D = OPEN.image.data; this.T = new Float32Array(N * N); this.was = [9, 9, 9]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = world.gridH(S0 + (i + 0.5) * CS, HALF - (j + 0.5) * CD);      // j counts along z, i along x, as the picture lies
    BOX.set(S0, -HALF, 1 / (S1 - S0), 1 / (2 * HALF)); this.sky(); this.put(); }
  /** How much of the sky is free, from sixteen directions; at the rim of the picture all of it, for beyond it the last value goes on for ever. */
  sky() {
    const { H, D } = this, M = 4, n = N / M, F = new Float32Array(n * n), at = (x, y) => H[clamp(Math.round(y), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1)]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * M + 1.5, y = j * M + 1.5, h = at(x, y) + 0.8; let sum = 0; for (let a = 0; a < 16; a++) { const c = Math.cos(a / 16 * 6.2832), s = Math.sin(a / 16 * 6.2832); let t = 0; for (let r = 2; r < 90; r *= 1.35) t = Math.max(t, (at(x + c * r / CS, y + s * r / CD) - h) / r); sum += 1 / (1 + t * t); } F[j * n + i] = sum / 16; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = clamp((i - 1.5) / M, 0, n - 1.001), y = clamp((j - 1.5) / M, 0, n - 1.001), p = Math.floor(x), q = Math.floor(y), a = x - p, b = y - q, v = lerp(lerp(F[q * n + p], F[q * n + p + 1], a), lerp(F[(q + 1) * n + p], F[(q + 1) * n + p + 1], a), b), e = Math.min(i, N - 1 - i, j, N - 1 - j); D[2 * (j * N + i)] = 255 * lerp(1, v, smooth(1, 14, e)); }
  }
  /** The line up to which everything lies in the shade, carried from square to square away from the sun: it sinks as steeply as the sun shines. sun: the way to it. */
  sun(sun) {
    const { H, T, D } = this, x = sun.x / CS, y = sun.z / CD, k = Math.max(Math.abs(x), Math.abs(y)); if (sun.y <= 0.01 || k < 1e-4) { for (let q = 0; q < N * N; q++) D[2 * q + 1] = 255; return; } const dx = x / k, dy = y / k, fall = Math.hypot(dx * CS, dy * CD) * sun.y / Math.hypot(sun.x, sun.z), wide = Math.abs(dx) >= Math.abs(dy), dir = wide ? Math.sign(dx) : Math.sign(dy), side = wide ? dy : dx;
    for (let a = 0; a < N; a++) { const u = dir > 0 ? N - 1 - a : a; for (let v = 0; v < N; v++) { const q = wide ? v * N + u : u * N + v, h = H[q], w = v + side, p = Math.floor(w), f = w - p, n = u + dir; let top = -1e9; if (n >= 0 && n < N && p >= 0 && p < N - 1) { const i0 = wide ? p * N + n : n * N + p, i1 = wide ? i0 + N : i0 + 1; top = lerp(T[i0], T[i1], f) - fall; } T[q] = Math.max(h, top); const e = Math.min(u, N - 1 - u, v, N - 1 - v); D[2 * q + 1] = 255 * (1 - smooth(0.15, 1.1, top - h) * smooth(0, 8, e)); } }
  }
  /** How dark it is round the eye, 0 to 1, as an eye takes it that needs a second or two to get used to the dark, and as long to get used to the light again: whoever comes out of the cleft is dazzled at first. */
  gloom(dt, x, z) { const i = Math.floor((x - S0) / CS), j = Math.floor((z + HALF) / CD); let v = 0; if (i > 2 && j > 2 && i < N - 3 && j < N - 3) { const q = 2 * (j * N + i), D = this.D; v = (1 - (0.35 * D[q] + 0.65 * D[q + 1]) / 255); } this.dark = (this.dark || 0) + (v - (this.dark || 0)) * (1 - Math.exp(-dt / 1.3)); return this.dark; }
  put() { OPEN.needsUpdate = true; }
  step(sun, x) { if (x < S0 - 260 || x > S1 + 420) return; const w = this.was; if (Math.abs(sun.x - w[0]) + Math.abs(sun.y - w[1]) + Math.abs(sun.z - w[2]) < 0.010) return; this.was = [sun.x, sun.y, sun.z]; this.sun(sun); this.put(); }
}
