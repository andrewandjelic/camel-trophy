/* The slow stuff: what the ground does where patience counts and not speed. Heaps and holes that cross her axles up, ruts to straddle, walls that nobody gets over without the cable, and logs that roll a little.
 * yard.js, savannah.js and road/plan.js say where; this puts it on the fine grid. Pure arithmetic, no three.js, and it imports none of those, or they would need each other.
 * Places are given along a way L (as trace() in yard.js makes them): u metres along it, v to its left. G: what the grid is like, { ND, DS, DD, ns }. */
import { noise } from './noise.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** A place on a way: { s, d, and which way it runs there }. */
export const spot = (L, u, v = 0) => { const i = clamp(Math.round(u / L.step), 0, L.n); return { s: L.S[i] - L.TD[i] * v, d: L.D[i] + L.TS[i] * v, ts: L.TS[i], td: L.TD[i] }; };
/** How far on a line [[v, f], ...] is at v. Beyond its ends it runs straight on. */
export const lineAt = (P, v) => { let i = 0; while (i < P.length - 2 && v > P[i + 1][0]) i++; const [a, x] = P[i], [b, y] = P[i + 1]; return x + (y - x) * (v - a) / (b - a); };
/** A piece of a way, from metre a to b of it, for near(). */
export const piece = (L, a, b) => { const i = clamp(Math.round(a / L.step), 0, L.n), j = clamp(Math.round(b / L.step), i, L.n); return { n: j - i, step: L.step, closed: false, from: i * L.step, S: L.S.subarray(i, j + 1), D: L.D.subarray(i, j + 1), TS: L.TS.subarray(i, j + 1), TD: L.TD.subarray(i, j + 1) }; };
/** For every square up to `far` metres beside a piece of a way: f(index, metre of the whole way, m to its left, whether it lies past one of the ends). As around() in yard.js does it for a whole grid, but on a small sheet of its own. */
export function near(T, far, { ND, DS, DD, ns }, f) {
  let s0 = 1e9, s1 = -1e9, d0 = 1e9, d1 = -1e9; for (let i = 0; i <= T.n; i++) { s0 = Math.min(s0, T.S[i]); s1 = Math.max(s1, T.S[i]); d0 = Math.min(d0, T.D[i]); d1 = Math.max(d1, T.D[i]); } const J = (ND - 1) / 2, a0 = Math.max(0, Math.ceil((s0 - far) / DS)), a1 = Math.min(ns - 1, Math.floor((s1 + far) / DS)), b0 = Math.max(0, Math.ceil((d0 - far) / DD + J)), b1 = Math.min(ND - 1, Math.floor((d1 + far) / DD + J)), wide = b1 - b0 + 1, every = Math.max(1, Math.round(1 / T.step)), best = new Float32Array((a1 - a0 + 1) * wide).fill(1e9), at = new Int32Array(best.length);
  for (let i = 0; i <= T.n; i = i < T.n ? Math.min(T.n, i + every) : i + 1) { const s = T.S[i], d = T.D[i]; for (let a = Math.max(a0, Math.ceil((s - far - 1) / DS)); a <= Math.min(a1, (s + far + 1) / DS); a++) for (let b = Math.max(b0, Math.ceil((d - far - 1) / DD + J)); b <= Math.min(b1, (d + far + 1) / DD + J); b++) { const x = a * DS - s, y = (b - J) * DD - d, e = x * x + y * y, q = (a - a0) * wide + b - b0; if (e < best[q]) { best[q] = e; at[q] = i; } } }
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const q = (a - a0) * wide + b - b0; if (best[q] > (far + 1) ** 2) continue; const s = a * DS, d = (b - J) * DD; let e = 1e9, j = 0; for (let i = Math.max(0, at[q] - every); i <= Math.min(T.n, at[q] + every); i++) { const r = (s - T.S[i]) ** 2 + (d - T.D[i]) ** 2; if (r < e) { e = r; j = i; } } if (e > far * far) continue; const x = s - T.S[j], y = d - T.D[j], along = x * T.TS[j] + y * T.TD[j], end = (j === 0 && along < -0.01) || (j === T.n && along > 0.01); f(a * ND + b, T.from + j * T.step + along, y * T.TS[j] - x * T.TD[j], end); }
}
/** Every square within so many metres of s, d: f(index, along, to the left), turned the way ts, td. */
const box = (s, d, ts, td, far, { ND, DS, DD, ns }, f) => { const J = (ND - 1) / 2; for (let a = Math.max(0, Math.ceil((s - far) / DS)); a <= Math.min(ns - 1, (s + far) / DS); a++) for (let b = Math.max(0, Math.ceil((d - far) / DD + J)); b <= Math.min(ND - 1, (d + far) / DD + J); b++) { const x = a * DS - s, y = (b - J) * DD - d; f(a * ND + b, x * ts + y * td, y * ts - x * td); } };

/** Heaps (up) and holes (less than nothing), wherever water, feet, roots and wheels have made them: [u, v, up, half as long, half as wide, turned by, root]. Their edges are ragged, and what came out of a hole lies round it as a low rim. root: so thick is a root, or a piece of a trunk, that lies across the heap and only just looks out of it. paint(k, up, near): what else changes there; near: 1 in the middle, 0 at the edge. Returns the roots. */
export function bumps(W, L, list, G, paint) {
  for (const [u, v, up, long, wide, turn = 0] of list) {
    const p = spot(L, u, v), c = Math.cos(turn), n = Math.sin(turn), far = 1.5 * Math.max(long, wide), q = u * 3.7 + v; box(p.s, p.d, p.ts * c - p.td * n, p.td * c + p.ts * n, far, G, (k, x, y) => {
      const a = x / long, b = y / wide, r0 = Math.hypot(a, b); if (r0 > 1.5) return; const r = r0 * (1 + 0.13 * noise(a / (r0 + 0.2) * 1.6 + q, b / (r0 + 0.2) * 1.6) * smooth(0, 0.5, r0)), e = r < 1 ? (1 - r * r) ** (up < 0 ? 1.45 : 1.8) : 0;
      W.h[k] += up * e + (up < 0 ? -0.13 * up * smooth(0.82, 1.02, r) * smooth(1.42, 1.06, r) : 0); if (paint && r < 1.2) paint(k, up, 1 - smooth(0.5, 1.2, r)); });
  }
  return list.filter((q) => q[6]).map(([u, v, , , wide, turn, r]) => { const p = spot(L, u, v), a = turn + 0.25 * noise(u, v * 5), xs = -p.td * Math.cos(a) - p.ts * Math.sin(a), xd = p.ts * Math.cos(a) - p.td * Math.sin(a), l = 0.95 * wide + 0.10, y = (e) => W.gridH(p.s + xs * e, p.d + xd * e), k = clamp((y(0.6) - y(-0.6)) / 1.2, -0.25, 0.25), m = Math.max(y(0), (y(0.45) + y(-0.45)) / 2) - 0.72 * r, at = (e) => { const q = W.at(p.s + xs * e, p.d + xd * e); return [q.x, m + k * e, q.z]; }; return W.addLog(at(-l), at(l), r); });
}
/** Water has cut a rut like a V along P: [[u, v, how deep], ...]. half: half as wide as it is at the top. */
export function rut(W, L, P, half, G, paint) {
  const Q = P.map(([u, v, deep]) => ({ ...spot(L, u, v), deep })); for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1], l = Math.hypot(b.s - a.s, b.d - a.d), x = (b.s - a.s) / l, y = (b.d - a.d) / l; b.at = (a.at || 0) + l; a.run = [x, y, l]; }
  const mid = Q[Q.length >> 1], far = Q.reduce((m, q) => Math.max(m, Math.hypot(q.s - mid.s, q.d - mid.d)), 0) + 2 * half; box(mid.s, mid.d, 1, 0, far, G, (k, x, y) => {
    let e = 1e9, deep = 0, t = 0; for (const q of Q) { if (!q.run) continue; const [a, b, l] = q.run, i = Q.indexOf(q), X = mid.s + x - q.s, Y = mid.d + y - q.d, m = clamp(X * a + Y * b, 0, l), r = Math.hypot(X - a * m, Y - b * m); if (r < e) { e = r; t = (q.at || 0) + m; deep = lerp(q.deep, Q[i + 1].deep, m / l); } }
    const w = half * (1 + 0.22 * noise(t / 1.1, half * 9) + 0.10 * noise(t / 0.35, 4)), r = e / w; if (r > 1.7) return; W.h[k] += -deep * Math.max(0, 1 - r) ** 0.85 * (1 + 0.12 * noise(t / 0.8, 2)) + 0.05 * deep * smooth(0.95, 1.15, r) * smooth(1.7, 1.2, r); if (paint && r < 1.1) paint(k, 1 - r); });
}
/** The way gets other heights, P: [[u, y], ...], straight from point to point and rounded off where they bend; two points at the same metre are a step. half: how far to either side, soft: over how many metres it runs out into the land beside it, tilt(u): how much its left side is higher, keep: how much stays of what the land was like, base: added to every y, bend(v): how many metres further on all this happens v to the left of the middle, so that a step need not run straight across, dish: how much higher its edges are than its middle, for wheels wear a way hollow, ease: over so many metres at both ends it comes out of the land and goes back into it, so that there is no edge across. */
export function grade(W, L, P, { half, soft = 1.4, tilt = null, keep = 0.4, base = 0, mid = 0, bend = () => 0, dish = 0, ease = 0 }, G) {
  const T = piece(L, P[0][0], P.at(-1)[0]), at = (u) => { let i = 0; while (i < P.length - 2 && u >= P[i + 1][0]) i++; const [a, y] = P[i], [b, z] = P[i + 1]; return b > a ? lerp(y, z, clamp((u - a) / (b - a), 0, 1)) : z; }, jump = P.filter((p, i) => i && p[0] === P[i - 1][0]).map((p) => p[0]), was = new Float32Array(T.n + 1);
  for (let i = 0; i <= T.n; i++) { let z = 0; for (const v of [-0.8, 0, 0.8]) z += W.gridH(T.S[i] - T.TD[i] * v, T.D[i] + T.TS[i] * v) / 3; was[i] = z; }
  const even = (u) => { let z = 0, m = 0; for (let e = -1; e <= 1.01; e += 0.25) { if (jump.some((j) => (u + e - j) * (u - j) < 0 || (u >= j && u + e < j) || (u < j && u + e >= j))) continue; const g = 1 - 0.8 * Math.abs(e); z += g * at(clamp(u + e, P[0][0], P.at(-1)[0])); m += g; } return z / m; };
  near(T, half + soft + Math.abs(mid) + 0.6, G, (k, u0, v0, end) => { if (end) return; const v = v0 - mid, e = Math.abs(v) - half; if (e > soft) return; const u = clamp(u0 - bend(v), P[0][0], P.at(-1)[0]), i = clamp(Math.round((u0 - T.from) / T.step), 0, T.n), old = W.h[k], y = base + even(u) + dish * Math.min(1.7, (v / half) ** 2) + (tilt ? tilt(u) * clamp(v, -half - 0.6, half + 0.6) : 0) + keep * clamp(old - was[i], -0.5, 0.5); W.h[k] = lerp(y, old, ease ? 1 - (1 - smooth(0, soft, e)) * smooth(0, ease, u0 - P[0][0]) * smooth(0, ease, P.at(-1)[0] - u0) : smooth(0, soft, e)); });
}
/** A wall across the way, as high as her bonnet and too steep for anybody: round bars one above the other, and packed earth behind them. The tyres feel every bar, so she only gets over it on the cable. u: where it stands, foot: how high the ground before it is, high: how high it is, r: half as thick as a bar, n: how many, back: how far each one stands behind the one under it; line: how it runs, [m to the left, m further on than u], ..., from its right end to its left one. rough: how uneven it is, more: what the bars know about themselves.
 * Returns the place for whoever helps there (steps.js): { s, d, ts, td: the way up, u, from, to, high, foot, line, bars }. */
export function wall(W, L, { u, foot, high, r, n = 3, back = 0.05, line, seed = 1, rough = 1, more = {} }) {
  const p = spot(L, u), bars = [], R = (i) => noise(seed * 7.3 + i * 3.1, seed); for (let i = 0; i < n; i++) for (let j = 1; j < line.length; j++) {
    const q = 9 * i + j, y = foot + lerp(0.94 * r, high - r, i / (n - 1)), lean = 0.012 * rough * R(q + 20), long = 0.08 + 0.30 * rough * Math.abs(R(q)), [a, fa] = line[j - 1], [b, fb] = line[j], l = Math.hypot(b - a, fb - fa), at = (e) => { const v = lerp(a, b, e), f = lerp(fa, fb, e) + i * back + 0.02 * rough * R(q + 30), g = W.at(p.s + p.ts * f - p.td * v, p.d + p.td * f + p.ts * v); return [g.x, y + lean * (e - 0.5) * l, g.z]; };
    bars.push(Object.assign(W.addLog(at(j === 1 ? -long / l : -0.02), at(j === line.length - 1 ? 1 + long / l : 1.02), r), more)); }
  return { ...p, u, from: line[0][0], to: line.at(-1)[0], high, foot, line, bars };
}

/** One log across the way at metre u, from v0 to v1 (m to the left of the middle), turned by so much, as the ground under it runs: its top stands so far out of it. up: how much higher it lies, on others. */
export function lie(W, L, { u, from, to, r, out, turn = 0, up = 0 }) {
  const p = spot(L, u), xs = -p.td * Math.cos(turn) - p.ts * Math.sin(turn), xd = p.ts * Math.cos(turn) - p.td * Math.sin(turn), n = 9; let m = 0, k = 0, q = 0; const c = (from + to) / 2, h = (to - from) / 2; for (let i = 0; i < n; i++) { const e = (i / (n - 1) * 2 - 1) * h, z = W.gridH(p.s + xs * (c + e), p.d + xd * (c + e)); m += z / n; k += z * e; q += e * e; } k /= q;
  const at = (e) => { const g = W.at(p.s + xs * (c + e), p.d + xd * (c + e)); return [g.x, m + k * e + out - r + up, g.z]; }; return W.addLog(at(-h), at(h), r);
}
/** A heap of them: n side by side on the ground and the others in the gaps between. from, to: v of the lowest ones; every row is shorter by step at the end where one gets past. seed: no two lie alike. Returns how high it is. */
export function pile(W, L, { u, from, to, r, rows, step = 0.8, sunk = 0.05, seed = 1 }) {
  const R = (i) => noise(seed * 5.7 + i * 2.3, seed); let first = null; rows.forEach((n, j) => { for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * 2.02 * r, b = lie(W, L, { u: u + e, from: from - 0.25 * R(9 * j + i), to: to - step * j + 0.45 * R(9 * j + i + 4), r: r * (1 - 0.06 * Math.abs(R(9 * j + i + 7))), out: 2 * r - sunk, turn: 0.03 * R(9 * j + i + 20), up: j * 1.70 * r }); first ||= b; } }); return 2 * r - sunk + (rows.length - 1) * 1.70 * r;
}
/** A log that lies loose in a hollow. What the tyres do to it rolls it out of the way, some hand's widths, and its weight brings it back; so it gives where one wants to climb, and pushes where one is over it already. It rolls on the ground without sliding: once and a half its mass has to be moved. room: how far to either side, deep: how much higher it lies there. */
export function loosen(W, B, { room = 0.24, deep = 0.11, heavy = 850 } = {}) {
  const l = Math.hypot(B.u[0], B.u[2]), w = [B.u[2] / l, 0, -B.u[0] / l], a0 = [...B.a], b0 = [...B.b], m = heavy * Math.PI * B.r * B.r * B.L; let x = 0, v = 0, M = 0, load = 0;      // w: to which side it rolls, seen from above
  Object.assign(B, { loose: true, way: w, at: 0, moved: false, vel: [0, 0, 0],
    /** One tyre on it: the force F it gets, at the place where n points away from its middle line. */
    feel(F, n) { const f = -(F[0] * w[0] + F[2] * w[2]), y = -F[1], s = n[0] * w[0] + n[2] * w[2]; M += f * (1 + n[1]) - y * s; load += Math.max(0, -y); },
    roll(dt) {
      if (!M && !load && Math.abs(v) < 0.004 && Math.abs(x) < 0.004) { if (x || v) { x = v = 0; set(); } return; }
      const lies = 2 * deep / room / room, hold = lies * x * (1 + 2.5 * Math.max(0, Math.abs(x) / room - 1) ** 2), q = 1.5 * m; v += (M - (load + m * 9.81) * hold) / q * dt; const rub = (0.07 * load + 0.05 * m * 9.81) / q * dt + 1.6 * Math.abs(v) * dt; v = Math.abs(v) <= rub ? 0 : clamp(v - Math.sign(v) * rub, -1.6, 1.6); x += v * dt; if (Math.abs(x) > 1.35 * room) { x = Math.sign(x) * 1.35 * room; v = 0; } M = load = 0; set(); },
    home() { x = v = M = load = 0; set(); } });
  const set = () => { const y = deep * (x / room) ** 2; for (const [p, q] of [[B.a, a0], [B.b, b0]]) { p[0] = q[0] + w[0] * x; p[1] = q[1] + y; p[2] = q[2] + w[2] * x; } B.vel[0] = w[0] * v; B.vel[2] = w[2] * v; B.at = x; B.moved = true; };
  (W.rolls ||= []).push(B); return B;
}
