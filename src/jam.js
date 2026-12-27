/* The wide places of the trail of 1993: where thirty trucks have waited for the one ahead to get through, and churned the clay while they did. Which places those are, how wide and how long: waits.js (add, wide). What stands, hangs and lies along their edges: shoulder.js. The model is a photograph of fourteen trucks jammed on red mud in Borneo: ruts that fan out and cross each other at small angles because everybody has looked for a line of his own, water in them and along the edge, a bank of torn earth pushed aside.
 * It is worked into the finished trail at the end of World.buildGrid(): mess(). Within 2.3 m of the middle not one number changes, nor from 12 m outwards, nor inside a trial, so the trail drives as it always did for whoever stays on it. W.was keeps what the trail was like before, as long as the page loads: whoever sows plants or clods with dice asks that one, or every tree and tuft behind the first of these places would stand somewhere else.
 * Pure arithmetic, no three.js: the thread that lays the land needs it. s: metres along the trail, d: to the left of it. tools/test_jam.mjs looks after all of it. How deep, how soft and how many is by eye (ASSUMED). */
import { noise } from './noise.js'; import { WAITS, RAMP, jam } from './waits.js';
const { abs, min, max, round, floor, ceil, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, dice = (a) => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const AXLE = 0.76; const FREE = 2.3, LONG = 2.79;      // FREE: so far from the middle everything stays as it was. AXLE: from the middle of a truck to its wheels, LONG: from its front to its rear axle, m
const PLACES = WAITS.sabah.filter((q) => q.add).map((q, n) => ({ q, n, a: q.wide[0], b: q.wide[1], f: q.wide[0] + RAMP, t: q.wide[1] - RAMP, near: min(...q.lanes.map(abs)), far: min(5.8, max(...q.lanes.map(abs))), firm: q.wide[0] > 905 ? 0.62 : 1 }));      // between f and t it is as wide as it gets. firm: from metre 905 on it rains, and wet clay carries so much less that she would never get out again. far: no rut nearer to the water at the edge, wherever the trucks are parked: with one at 6.1 the 90 and the Discovery needed the cable in two or three spots
export { jam };
/** The wide place at metre s, or undefined. */
export const place = (s) => PLACES.find((p) => s > p.a && s < p.b && p.q.add);
/** jam() once more, for the shader of the ground: so much further off stand the trees there that the water mirrors. */
export const WIDER = `float wider(float s){ float w = 0.; ${PLACES.map((p) => `w = max(w, ${p.q.add.toFixed(2)}*smoothstep(0., ${RAMP}., min(s-${p.a}., ${p.b}.-s)));`).join(' ')} return w; }`;
/** How far from the middle the bank begins, to the left (e = 1) or to the right (-1): nobody has drawn it with a ruler. */
export const foot = (s, e) => { const j = jam(s); return 2.7 + 0.35 * noise(s / 9, 3.1) + j + min(1, j / 1.6) * (0.38 + 0.44 * noise(s / 6.3, 11 * e + 2) + 0.28 * noise(s / 2.1, 23 * e)); };
/** How far bare clay reaches there: over the earth that has been pushed aside. [left, right], or null where the trail is as it was (Ground.row). */
export const clay = (s) => { const j = jam(s); return j ? [1, -1].map((e) => foot(s, e) + min(1, j / 1.6) * (1.0 + 0.55 * noise(s / 3.3, 31 * e))) : null; };
// ---------- those who stand and look on ----------
/** Everybody there may be room for beside the trail (waits.js, people): where he stands, what he does, which way he looks, how high he sits. */
export const FOLK = WAITS.sabah.flatMap((q) => (q.people || []).map(([s, d, what, ls, ld, seat = 0]) => ({ s, d, what, ls, ld, seat })));
/** One of them in the world: { x, y, z, yaw }: y is the ground he stands on, or what he sits on. W: the World, p: one of FOLK, or a row out of the table. */
export const person = (W, p) => { const [s, d, , ls, ld, seat = 0] = Array.isArray(p) ? p : [p.s, p.d, 0, p.ls, p.ld, p.seat], a = W.at(s, d), b = W.at(ls, ld); return { x: a.x, y: W.height(a.x, a.z) + seat, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; };
/** Beside the log bridge they have dug for poles and stood about: bare, trodden earth on both banks, away from the way of the trial. 0 to 1. */
const HEADS = [[583.6, 7.1, 5.6, 3.0], [582.4, -6.2, 4.6, 2.2], [608.0, 6.7, 4.4, 2.5], [607.6, -6.5, 4.6, 2.3]];      // the middle of each, and how far it goes along the trail and across it
export const bridgehead = (s, d) => { if (s < 576 || s > 614) return 0; let k = 0; for (const [a, b, u, v] of HEADS) k = max(k, 1 - smooth(0.66, 1.02, hypot((s - a) / u, (d - b) / v) + 0.16 * noise(s / 1.3, d / 1.3))); return k * smooth(4.1, 4.9, abs(d)); };
/** What boots have worn bare of the floor of the forest at metre s: null, or how much of it d metres to the left, 0 to 1. For the eye only. */
const TREAD = new Uint8Array(1500); for (const p of FOLK) TREAD.fill(1, floor(p.s) - 2, floor(p.s) + 3); TREAD.fill(1, 576, 614);      // the metres of the trail where there is any of it
export const worn = (s) => { if (!TREAD[floor(s)]) return null; const L = FOLK.filter((p) => abs(p.s - s) < 1.7); return L.length || (s > 576 && s < 614) ? (d) => { let k = bridgehead(s, d); for (const p of L) if (abs(p.d - d) < 1.7) k = max(k, 0.8 * (1 - smooth(0.45, 1.45, hypot(p.s - s, p.d - d) + 0.35 * noise(s / 0.8, d / 0.8)))); return k; } : null; };

// ---------- the lines trucks have taken ----------
/** The oldest first: { a, b: from where to where it can be seen, K: [[s, d], ...], in between it runs in easy curves, deep: m, w: half as wide as one of its ruts, k: its dice, stop: it ends there, for somebody has pulled out and backed in again }. And the holes dug by wheels that spun: [s, d, deep]. */
export function tracks(p) {
  if (p.L) return p; const { a, b, f, t } = p, R = dice(9317 + 71 * p.n), any = (k) => (R() - 0.5) * k, L = p.L = [], H = p.holes = [], mid = (f + t) / 2, add = (K, deep, w, stop = false) => L.push({ a: K[0][0], b: K.at(-1)[0], K, deep, w, stop, k: 40 + 13 * L.length + 7 * p.n });
  for (const e of R() < 0.5 ? [1, -1] : [-1, 1]) { const { near, far } = p.sides ? p.sides[e > 0 ? 0 : 1] : p;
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
export const runs = (l, s) => { let i = 0; const { K } = l; while (i < K.length - 2 && s > K[i + 1][0]) i++; return lerp(K[i][1], K[i + 1][1], smooth(K[i][0], K[i + 1][0], s)) + 0.20 * noise(s / 4.1, l.k) + 0.05 * noise(s / 1.3, l.k + 3); };
/** The middle of every line there is at metre s, m to the left: whatever is laid into a rut lies AXLE beside one of them. */
export const lines = (s) => { const p = place(s); return p ? tracks(p).L.filter((l) => s > l.a + 1.5 && s < l.b - 1.5).map((l) => runs(l, s)) : []; };
/** Presses the two ruts of a line into a row: M: how much lower or higher than level it is there, P: how much a wheel has smeared it. Whoever comes later goes no less deep than those before him, and pushes his own ridges over theirs. */
function wear(l, s, M, P, DD) {
  if (s <= l.a || s >= l.b) return; const c = runs(l, s), fade = smooth(0, 0.9, s - l.a) * smooth(0, l.stop ? 0.35 : 0.9, l.b - s), deep = l.deep * (0.5 + 0.8 * (0.5 + 0.5 * noise(s / 3.4, l.k + 5)) + 0.45 * max(0, noise(s / 1.1, l.k + 9))) * fade, MID = (M.length - 1) / 2;
  for (const v of [AXLE, -AXLE]) { const x0 = c + v + 0.05 * noise(s / 1.7, l.k + 3 * v), j0 = round(x0 / DD); for (let j = max(-MID, j0 - 6); j <= min(MID, j0 + 6); j++) {
    const J = MID + j, x = abs(j * DD - x0); if (x < l.w) { const k = 1 - smooth(0.30 * l.w, l.w, x); M[J] += k * (min(M[J], -deep) - M[J]); P[J] = max(P[J] * (1 - 0.3 * k), k * min(1, deep / 0.07)); }
    else { const r = 1 - abs(x - l.w - 0.15) / 0.24; if (r > 0) { M[J] += 0.42 * deep * r * (0.75 + 0.65 * noise(s / 0.55, l.k + 21 + (j * DD > x0 ? 5 : 0))) * (M[J] > -0.05 ? 1 : 0.35); P[J] *= 1 - 0.6 * r; } } } }
}
/** How much of a ditch there is along the edge, 0 to 1: a long one on the right, one with dry places in it on the left, none where the place only begins to widen. */
const ditch = (p, s, e) => (p.q.water ? 1 : 0.4) * smooth(0.45, 0.9, jam(s) / p.q.add) * (0.42 + 0.58 * smooth(-0.45, 0.35, noise(s / 4.7, 60 + e) + (e > 0 ? -0.25 : 0.2)));
/** The ground of such a place before anybody drove on it: as high as the trail beside it, and falling away from it a little, so that the water gathers along the edges. */
const level = (W, i, d) => W.py[i] - 0.013 * (d - FREE);

// ---------- the land ----------
/** Works all of them into the grid of the trail. G: { DS, DD, ND }. */
export function mess(W, { DS, DD, ND }) {
  const MID = (ND - 1) / 2, { h, soft, slick, churn } = W, M = new Float32Array(ND), P = new Float32Array(ND), was = W.was = { h: h.slice(), soft: soft.slice(), churn: churn.slice() }, c0 = floor(FREE / DD) + 1;
  for (const p of PLACES) if (p.q.add) {
    const { L, holes } = tracks(p); for (let i = ceil(p.a / DS); i * DS < p.b; i++) {
      const s = i * DS, wide = jam(s), k0 = smooth(0, 1.3, wide); if (k0 <= 0) continue; M.fill(0); P.fill(0); for (const l of L) wear(l, s, M, P, DD);
      for (const [a, d, deep] of holes) { const u = abs(s - a) / 0.72; if (u > 1.7) continue; const j0 = round(d / DD); for (let j = max(-MID, j0 - 4); j <= min(MID, j0 + 4); j++) { const v = abs(j * DD - d) / 0.42, r = hypot(u, v); if (r < 1) { const k = 1 - smooth(0.2, 1, r); M[MID + j] += k * (min(M[MID + j], -deep) - M[MID + j]); P[MID + j] *= 1 - 0.7 * k; } else if (v < 1.2) M[MID + j] += 0.45 * deep * max(0, 1 - abs(u - 1.25) / 0.45) * (1 - 0.6 * v); } }      // what was in the hole lies behind it and before it
      for (let j = 0; j < ND; j++) if (M[j] > 0.07) M[j] = 0.07 + 0.3 * (M[j] - 0.07);      // no ridge so high that she falls over it
      { const c = 0.34 * noise(s / 13, 0.5) + 0.12 * noise(s / 4, 9.5); for (let j = 1 - c0; j < c0; j++) { const d = j * DD, x = min(abs(d - c - AXLE), abs(d - c + AXLE)), J = i * ND + MID + j; churn[J] = max(was.churn[J], k0 * lerp(0.24, 0.42 + 0.40 * (0.5 + 0.5 * noise(s / 2.7, d / 1.6 + 50)), smooth(0.14, 0.42, x))); } }      // the middle only looks as torn as the rest: churn is for the eye alone. c: where the two old ruts run (World.buildGrid)
      for (const e of [1, -1]) {
        const E = foot(s, e), dip = 0.22 * ditch(p, s, e), n1 = noise(s / 3.9, 40 + 7 * e) + 0.4 * noise(s / 1.4, 44 + 7 * e), heap = k0 * (0.10 + 0.30 * smooth(-0.35, 0.75, n1)), broad = 1.5 + 0.5 * noise(s / 5.1, 48 + e);
        for (let c = c0; c <= MID - 2; c++) {
          const d = c * DD, t = d - E; if (t > 2.75) break; const J = MID + e * c, k = i * ND + J, x = W.px[i] + W.tz[i] * e * d, z = W.pz[i] - W.tx[i] * e * d, a = noise(x / 2.1, z / 2.1), b = noise(x * 1.25, z * 1.25), f = noise(x * 2.7, z * 2.7), in_ = smooth(FREE, 3.1, d) * k0, up = smooth(-0.15, 2.6, t), far = smooth(2.6, max(3.2, E - 0.2), d);
          const ridge = t < 0.7 ? smooth(-0.2, 0.7, t) : 1 - smooth(0.7, broad + 0.8, t), on = 1 - smooth(-0.3, 0.6, t), lumps = on * (1 - 0.6 * P[J]) * (0.030 + 0.022 * far) * (a + b + 0.5 * f) + ridge * k0 * (0.10 * b + 0.06 * f), low = dip * max(0, 1 - ((t + 0.42) / 0.80) ** 2);
          const y = lerp(level(W, i, d) + (0.35 + 0.65 * p.firm) * M[J] * on * (1 - 2.4 * low) - low + lumps, was.h[k], up) + heap * ridge; h[k] = lerp(was.h[k], y, in_);
          const patch = 0.5 + 0.5 * noise(s / 3.1, d / 2.2 + 50), D = p.firm * lerp((0.05 + 0.06 * patch + 0.05 * far + 0.15 * smooth(-1.7, -0.3, t)) * (1 - 0.45 * P[J]), 0.08 + 0.08 * patch, smooth(-0.1, 0.8, t)); soft[k] = lerp(was.soft[k], lerp(D, was.soft[k], smooth(1.3, 2.7, t)), in_);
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
        const E = foot(s, e), n = p.q.water ? ditch(p, s, e) : 0, edge = n > 0.3 ? level(W, i, E - 1.4) - 0.055 - 0.16 * smooth(0.75, 0.42, n) - 0.9 * g : -1e9; for (let c = c0; c <= MID - 2; c++) {
          const d = c * DD, t = d - E, J = MID + e * c, k = i * ND + J, y = h[k]; if (t > 2.75) break; let v = y - 0.2; if (t < 0.4) v = max(v, mean(i, J) - 0.040 - 0.05 * smooth(0.3, -0.4, noise(s / 6.5, d / 4.5 + 70)) - 1.05 * g - 0.12 * smooth(-0.5, 0.4, t)); if (t > -1.35 && t < 0.8) v = max(v, edge); L[k] = d < 3.1 ? lerp(max(v, L[k] > W.was.h[k] - 0.1 ? L[k] : v), v, smooth(FREE, 3.1, d)) : v;
        }
      }
    }
  }
}
