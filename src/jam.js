/* The wide places of the trail of 1993: where thirty trucks have waited for the one ahead to get through, and churned the clay while they did. Which places those are, how wide and how long: waits.js (add, wide). What stands, hangs and lies along their edges: shoulder.js. The model is a photograph of fourteen trucks jammed on red mud in Borneo: ruts that fan out and cross each other at small angles because everybody has looked for a line of his own, water in them and along the edge, a bank of torn earth pushed aside.
 * It is worked into the finished trail at the end of World.buildGrid(): mess(). Within 2.3 m of the middle not one number changes, nor from 12 m outwards, nor inside a trial, so the trail drives as it always did for whoever stays on it. W.was keeps what the trail was like before, as long as the page loads: whoever sows plants or clods with dice asks that one, or every tree and tuft behind the first of these places would stand somewhere else.
 * Pure arithmetic, no three.js: the thread that lays the land needs it. s: metres along the trail, d: to the left of it. tools/test_jam.mjs looks after all of it. How deep, how soft and how many is by eye (ASSUMED). */
import { noise } from './noise.js'; import { WAITS, RAMP, jam } from './waits.js';
const { abs, min, max, round, floor, ceil } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, dice = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const FREE = 2.3, AXLE = 0.76, LONG = 2.79;      // FREE: so far from the middle everything stays as it was. AXLE: from the middle of a truck to its wheels, LONG: from its front to its rear axle, m
const PLACES = WAITS.sabah.filter((q) => q.add).map((q, n) => ({ q, n, a: q.wide[0], b: q.wide[1], f: q.wide[0] + RAMP, t: q.wide[1] - RAMP, near: min(...q.lanes.map(abs)), far: max(...q.lanes.map(abs)) }));      // between f and t it is as wide as it gets
export { jam };
/** The wide place at metre s, or undefined. */
export const place = (s) => PLACES.find((p) => s > p.a && s < p.b && p.q.add);
/** How far from the middle the bank begins, to the left (e = 1) or to the right (-1): nobody has drawn it with a ruler. */
export const foot = (s, e) => { const j = jam(s); return 2.7 + 0.35 * noise(s / 9, 3.1) + j + min(1, j / 1.6) * (0.52 * noise(s / 6.3, 11 * e + 2) + 0.30 * noise(s / 2.1, 23 * e)); };
/** How far bare clay reaches there: over the earth that has been pushed aside. [left, right], or null where the trail is as it was (Ground.row). */
export const clay = (s) => { const j = jam(s); return j ? [1, -1].map((e) => foot(s, e) + min(1, j / 1.6) * (1.0 + 0.55 * noise(s / 3.3, 31 * e))) : null; };
/** Beside the log bridge people have dug for poles and stood about: bare, trodden earth on both banks, away from the way of the trial. 0 to 1. */
const HEADS = [[583.4, 7.0, 4.6, 2.6], [583.6, -6.7, 4.4, 2.2], [608.2, 6.9, 3.9, 2.3], [608.0, -6.6, 3.9, 2.1]];      // the middle of each, how long and how wide it is to either side
export const bridgehead = (s, d) => { if (s < 576 || s > 614) return 0; let k = 0; for (const [a, b, u, v] of HEADS) k = max(k, 1 - smooth(0.62, 1.0, Math.hypot((s - a) / u, (d - b) / v) + 0.16 * noise(s / 1.3, d / 1.3))); return k * smooth(4.1, 4.9, abs(d)); };

// ---------- the lines trucks have taken ----------
/** The oldest first: { a, b: from where to where it can be seen, K: [[s, d], ...], in between it runs in easy curves, deep: m, w: half as wide as one of its ruts, k: its dice, stop: it ends there, for somebody has pulled out and backed in again }. And the holes dug by wheels that spun: [s, d, deep]. */
function tracks(p) {
  if (p.L) return p; const { a, b, f, t, near, far } = p, R = dice(9317 + 71 * p.n), any = (k) => (R() - 0.5) * k, L = p.L = [], H = p.holes = [], mid = (f + t) / 2, add = (K, deep, w, stop = false) => L.push({ a: K[0][0], b: K.at(-1)[0], K, deep, w, stop, k: 40 + 13 * L.length + 7 * p.n });
  for (const e of R() < 0.5 ? [1, -1] : [-1, 1]) {
    add([[a + 1, 0.9 * e], [f + 2 + 3 * R(), e * near], [t - 1 - 3 * R(), e * (near + 0.15)], [b - 1, 0.9 * e]], 0.115, 0.44);      // the inner lane, worn by most of them
    if (far > near + 1) {
      add([[a - 1, 0.5 * e], [f + 4 + any(2), e * far], [t - 3 + any(2), e * (far + 0.1)], [b - 0.5, 0.7 * e]], 0.135, 0.42);      // the outer one
      add([[a + 2, 1.2 * e], [f + 6 + any(3), e * (far - 0.7)], [mid + 4 + any(4), e * (near + 0.6)], [b - 2, 1.0 * e]], 0.125, 0.37);      // from the outer one to the inner one
      add([[a + 3, 1.0 * e], [f + 5 + any(3), e * (near - 0.45)], [mid + 6 + any(3), e * (far - 0.45)], [t + 6, 2.2 * e], [b, 0.8 * e]], 0.13, 0.36);      // and the other way round
    } else add([[a + 2, 0.9 * e], [f + 8 + any(4), e * (near + 0.55)], [mid + any(6), e * (near - 0.4)], [t - 4, e * (near + 0.5)], [b - 2, 0.9 * e]], 0.115, 0.36);
    for (let s = f + 7 + 5 * R(); s < t - 4; s += 13 + 6 * R()) { const d = e * (far > near + 1 && R() < 0.6 ? far - 0.2 + any(0.5) : near + 0.4 + any(0.7)), l = 7 + 2 * R(); add([[s - l, 2.0 * e], [s, d], [s + 1.6, d + 0.1 * e]], 0.14, 0.35, true); for (const v of [AXLE, -AXLE]) H.push([s + 1.5, d + v, 0.13 + 0.05 * R()], [s + 1.5 - LONG, d + v - 0.12 * e, 0.17 + 0.07 * R()]); }      // somebody who has pulled out to have a look, and dug himself in while he backed up
  }
  return p;
}
/** Where such a line is at metre s. */
const runs = (l, s) => { let i = 0; const { K } = l; while (i < K.length - 2 && s > K[i + 1][0]) i++; return lerp(K[i][1], K[i + 1][1], smooth(K[i][0], K[i + 1][0], s)) + 0.20 * noise(s / 4.1, l.k) + 0.05 * noise(s / 1.3, l.k + 3); };
/** Presses the two ruts of a line into a row: M: how much lower or higher than level it is there, P: how much a wheel has smeared it. Whoever comes later goes no less deep than those before him, and pushes his own ridges over theirs. */
function wear(l, s, M, P, DD) {
  if (s <= l.a || s >= l.b) return; const c = runs(l, s), fade = smooth(0, 0.9, s - l.a) * smooth(0, l.stop ? 0.35 : 0.9, l.b - s), deep = l.deep * (0.5 + 0.8 * (0.5 + 0.5 * noise(s / 3.4, l.k + 5)) + 0.45 * max(0, noise(s / 1.1, l.k + 9))) * fade, MID = (M.length - 1) / 2;
  for (const v of [AXLE, -AXLE]) { const x0 = c + v + 0.05 * noise(s / 1.7, l.k + 3 * v), j0 = round(x0 / DD); for (let j = max(-MID, j0 - 6); j <= min(MID, j0 + 6); j++) {
    const J = MID + j, x = abs(j * DD - x0); if (x < l.w) { const k = 1 - smooth(0.42 * l.w, l.w, x); M[J] += k * (min(M[J], -deep) - M[J]); P[J] = max(P[J] * (1 - 0.3 * k), k * min(1, deep / 0.07)); }
    else { const r = 1 - abs(x - l.w - 0.15) / 0.24; if (r > 0) { M[J] += 0.42 * deep * r * (0.75 + 0.65 * noise(s / 0.55, l.k + 21 + (j * DD > x0 ? 5 : 0))) * (M[J] > -0.05 ? 1 : 0.35); P[J] *= 1 - 0.6 * r; } } } }
}
/** The ground of such a place before anybody drove on it: as high as the trail beside it, and falling away from it a little, so that the water gathers along the edges. */
const level = (W, i, d) => W.py[i] - 0.013 * (d - FREE);

// ---------- the land ----------
/** Works all of them into the grid of the trail. G: { DS, DD, ND }. */
export function mess(W, { DS, DD, ND }) {
  const MID = (ND - 1) / 2, { h, soft, slick, churn } = W, M = new Float32Array(ND), P = new Float32Array(ND), was = W.was = { h: h.slice(), soft: soft.slice(), churn: churn.slice() }, c0 = floor(FREE / DD) + 1;
  for (const p of PLACES) if (p.q.add) {
    const { L, holes } = tracks(p); for (let i = ceil(p.a / DS); i * DS < p.b; i++) {
      const s = i * DS, wide = jam(s), k0 = smooth(0, 1.3, wide); if (k0 <= 0) continue; M.fill(0); P.fill(0); for (const l of L) wear(l, s, M, P, DD);
      for (const [a, d, deep] of holes) { const u = abs(s - a) / 0.62; if (u > 1.7) continue; const j0 = round(d / DD); for (let j = max(-MID, j0 - 4); j <= min(MID, j0 + 4); j++) { const v = abs(j * DD - d) / 0.34, r = Math.hypot(u, v); if (r < 1) { const k = 1 - smooth(0.35, 1, r); M[MID + j] += k * (min(M[MID + j], -deep) - M[MID + j]); P[MID + j] *= 1 - 0.7 * k; } else if (v < 1.2) M[MID + j] += 0.45 * deep * max(0, 1 - abs(u - 1.25) / 0.45) * (1 - 0.6 * v); } }      // what was in the hole lies behind it and before it
      for (const e of [1, -1]) {
        const E = foot(s, e), wet = p.q.water ? 1 : 0.35, dip = wet * (0.10 + 0.13 * smooth(-0.45, 0.45, noise(s / 4.7, 60 + e))), n1 = noise(s / 3.9, 40 + 7 * e) + 0.4 * noise(s / 1.4, 44 + 7 * e), heap = k0 * (0.13 + 0.40 * smooth(-0.35, 0.75, n1)), broad = 1.5 + 0.5 * noise(s / 5.1, 48 + e);
        for (let c = c0; c <= MID - 2; c++) {
          const d = c * DD, t = d - E; if (t > 2.75) break; const J = MID + e * c, k = i * ND + J, x = W.px[i] + W.tz[i] * e * d, z = W.pz[i] - W.tx[i] * e * d, a = noise(x / 2.1, z / 2.1), b = noise(x * 1.25, z * 1.25), f = noise(x * 2.7, z * 2.7), in_ = smooth(FREE, 3.1, d) * k0, up = smooth(-0.15, 2.6, t), far = smooth(2.6, max(3.2, E - 0.2), d);
          const ridge = t < 0.5 ? smooth(-0.22, 0.5, t) : 1 - smooth(0.5, broad + 0.7, t), on = 1 - smooth(-0.3, 0.6, t), lumps = on * (1 - 0.6 * P[J]) * (0.030 + 0.022 * far) * (a + b + 0.5 * f) + ridge * k0 * (0.10 * b + 0.06 * f), ditch = dip * max(0, 1 - ((t + 0.62) / 0.98) ** 2);
          const y = lerp(level(W, i, d) + M[J] * on - ditch + lumps, was.h[k], up) + heap * ridge; h[k] = lerp(was.h[k], y, in_);
          const patch = 0.5 + 0.5 * noise(s / 3.1, d / 2.2 + 50), D = lerp((0.055 + 0.07 * patch + 0.07 * far + 0.13 * far * far + 0.25 * ditch) * (1 - 0.22 * P[J]), 0.09 + 0.10 * patch, smooth(-0.1, 0.8, t)); soft[k] = lerp(was.soft[k], lerp(D, was.soft[k], smooth(1.3, 2.7, t)), in_);
          slick[k] = lerp(slick[k], lerp(0.90 + 0.08 * far, slick[k], smooth(0.4, 2.6, t)), in_); const torn = clamp(lerp(0.52 + 0.42 * patch + 0.22 * max(0, M[J]) / 0.05, 0.20, 0.9 * P[J]), 0, 1); churn[k] = lerp(was.churn[k], lerp(lerp(torn, 0.72 + 0.25 * patch, smooth(-0.2, 0.5, t)), was.churn[k], smooth(0.9 + 0.3 * a, 2.4, t)), in_);
        }
      }
    }
  }
  for (let i = floor(576 / DS); i <= ceil(614 / DS); i++) { const s = i * DS, off = 1 - smooth(-1.6, -0.4, 7.2 - abs(s - 596)); for (let j = 1; j < ND - 1; j++) { const d = (j - MID) * DD, k = i * ND + j, on = bridgehead(s, d) * PLACES[1].q.add / 2.4; if (on <= 0) continue; const x = W.px[i] + W.tz[i] * d, z = W.pz[i] - W.tx[i] * d, n = noise(x * 1.25, z * 1.25) + 0.6 * noise(x * 2.7, z * 2.7); h[k] += on * off * 0.045 * n; churn[k] = lerp(churn[k], clamp(0.62 + 0.3 * n, 0, 1), on); } }      // beside the log bridge: bare and trodden, but as high as it was
}

// ---------- the water ----------
/** Where it stands there: along both edges, where the ground is level, and in every hollow and rut that lies lower than what is round it. The steeper the trail, the less of it. L: the heights of the water, as Ground.pools() has worked them out for the trail before. */
export function still(W, L, { DS, DD, ND }) {
  const MID = (ND - 1) / 2, { h, py } = W, c0 = floor(FREE / DD) + 1, m = ND + 1;
  for (const p of PLACES) if (p.q.add) {
    const i0 = floor(p.a / DS) - 8, i1 = ceil(p.b / DS) + 8, S = new Float64Array((i1 - i0 + 1) * m); for (let i = i0; i < i1; i++) { let r = 0; const o = (i - i0) * m; for (let j = 0; j < ND; j++) { r += h[i * ND + j]; S[o + m + j + 1] = S[o + j + 1] + r; } }
    const mean = (i, j) => { const a = i - 6 - i0, b = i + 7 - i0, c = max(0, j - 6), d = min(ND, j + 7); return (S[b * m + d] - S[a * m + d] - S[b * m + c] + S[a * m + c]) / (b - a) / (d - c); };
    for (let i = ceil(p.a / DS); i * DS < p.b; i++) {
      const s = i * DS, k0 = smooth(0, 1.3, jam(s)); if (k0 <= 0) continue; const g = max(0, abs(py[i + 9] - py[i - 9]) / (18 * DS) - 0.03); for (const e of [1, -1]) {
        const E = foot(s, e), edge = p.q.water ? level(W, i, E - 1.4) - 0.050 - 0.13 * smooth(-0.12, -0.6, noise(s / 4.7, 60 + e)) - 0.9 * g : -1e9; for (let c = c0; c <= MID - 2; c++) {
          const d = c * DD, t = d - E, J = MID + e * c, k = i * ND + J, y = h[k]; if (t > 2.75) break; let v = y - 0.2; if (t < 0.4) v = max(v, mean(i, J) - 0.040 - 0.05 * smooth(0.3, -0.4, noise(s / 6.5, d / 4.5 + 70)) - 1.05 * g - 0.12 * smooth(-0.5, 0.4, t)); if (t > -2.1 && t < 0.9) v = max(v, edge); L[k] = d < 3.1 ? lerp(max(v, L[k] > W.was.h[k] - 0.1 ? L[k] : v), v, smooth(FREE, 3.1, d)) : v;
        }
      }
    }
  }
}
