/* What is slow in the chapter of 1991: the dried-up waterhole and the step on the plain, and the high ledge of the wall on the road to Burundi. Where it lies, what the ground does there, which trees the cable goes to, and the slabs that lie along the edges.
 * savannah.js and road/plan.js call this while they build the land, bush.js for what stands on it. Pure arithmetic, no three.js; it must not import those files, or they would need each other. */
import { noise } from './noise.js'; import { bumps, grade, lineAt, piece, spot, wall } from './rough.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** The two ways, as in WAYS of savannah.js: behind the dry river on the south side, one after the other, and then the slalom is not far. */
export const PATHS = {
  pan: { w: 2.2, soft: 8, grade: 0.30, worn: 0, p: [[268, -50], [278, -57], [290, -61.5], [304, -62.5], [318, -61], [330, -56]] },
  sill: { w: 2.4, soft: 8, grade: 0.30, worn: 0, p: [[318, -57.5], [331, -56.5], [344, -55], [356, -52], [368, -46], [380, -38], [391, -28]] },
};
/** The waterhole: from which metre of its way to which it is bare, how wide to either side, and what the elephants have dug there with feet and tusks, looking for the last water: bumps() of rough.js, a hole on one side and the heap that came out of it on the other, and then the other way round. */
export const PAN = { from: 12, to: 54, half: 6, course: [17, 51], holes: [] };
/** The step: a sill of rock, as high as her bonnet, where the way comes to a whaleback of granite. at: metre of its way, high: the step; n, r, back, ramp, line: the bars that the tyres feel, as in wall() of rough.js, and from where to where the ground rises behind them; sand: how deep the rains have left sand before it; up: how the rock goes on behind it, [m from the edge, height over the ground before it]; tree: what the cable goes to, [m behind the edge, m to the left]; course: from which metre to which the trial goes. */
export const SILL = { at: 14, high: 0.962, n: 3, r: 0.151, back: 0.014, ramp: [-0.045, 0.82], sand: 0.092, line: [[-5.4, 0.75], [-2.7, 0.10], [2.4, 0], [5.2, 0.55]], half: 4.4, up: [[13, 3.0], [17.5, 3.2], [34, 0.1]], tree: [11.6, 3.1], course: [4, 52] };

/** The plain gets both of them. */
export function lay(W, G) { pan(W, G); (W.steps ||= []).push(sill(W, G)); }
export function pan(W, G, P = PAN) { const L = W.lines.pan; G.around(piece(L, P.from, P.to), P.half + 3, G, (k, u, v, end) => {
      if (end) return; const s = Math.floor(k / G.ND) * G.DS, d = (k % G.ND) * G.DD + G.d0, n = noise(s / 5.5, d / 5.5 + 9), e = Math.abs(v) - P.half - 1.6 * n - 0.7 * noise(s / 1.9, d / 1.9), f = smooth(0.9, -0.9, e) * smooth(0, 4, u) * smooth(P.to - P.from, P.to - P.from - 4, u); if (f <= 0) return;
      W.h[k] -= 0.20 * f; W.grass[k] *= 1 - f; W.road[k] *= 1 - 0.8 * f; W.line[k] *= 1 - f; W.black[k] = Math.max(W.black[k], 118 * f); W.soft[k] = lerp(W.soft[k], 0.014, f); }); bumps(W, L, P.holes, G, (k, up, near) => { if (up > 0) W.black[k] *= 1 - 0.7 * near; }); }
export function sill(W, G, S = SILL) {
  const L = W.lines.sill, at = (u) => { const p = spot(L, u); return W.gridH(p.s, p.d); }, foot = (at(S.at - 5) + at(S.at - 2) + at(S.at)) / 3, end = S.up.at(-1)[0] + S.at, P = [[S.at - 9, at(S.at - 9)], [S.at - 6.5, foot], [S.at + S.ramp[0], foot], [S.at + S.ramp[1], foot + S.high - 0.03], ...S.up.map(([f, y]) => [S.at + f, f + S.at === end ? at(end) : foot + y])];
  const bow = (v) => lineAt(S.line, clamp(v, -7.5, 7.5)); grade(W, L, P, { half: S.half, soft: 9, keep: 0.5, bend: bow }, G); const step = wall(W, L, { u: S.at, foot, high: S.high, r: S.r, n: S.n, back: S.back, line: S.line, seed: 5, rough: 0.6, more: { stone: true } });
  G.around(piece(L, S.at - 9, S.at + 34), 14, G, (k, u0, v, end) => {
    if (end) return; const f = u0 - 9 - bow(v), s = Math.floor(k / G.ND) * G.DS, d = (k % G.ND) * G.DD + G.d0, a = Math.abs(v), n1 = noise(s / 6.1, d / 6.1 + 3), n2 = noise(s / 2.3, d / 2.3 + 40), n3 = noise(s / 0.9, d / 0.9), up = W.h[k] - foot;
    if (f > 1) W.h[k] += smooth(1, 4.5, f) * clamp(up / 3, 0, 1) * (-0.016 * v * v + 0.42 * n1 + 0.17 * n2) + smooth(1, 2, f) * smooth(0.1, 0.8, up) * 0.03 * n3;      // no ramp but the back of a hill: higher in the middle, with hollows
    const out = a + 0.10 * Math.max(0, f) + 2.6 * n1 + 0.9 * n2, bare = smooth(-0.5, -0.1, f) * smooth(7.0, 6.0, out) * lerp(1, smooth(-0.12, 0.10, n2 + 0.5 * n3 + 0.55 * n1 + 0.35 - 0.035 * Math.max(0, f - 6)), smooth(1.5, 4, f)) * smooth(27, 23, f + 3 * n1), fan = smooth(-6.2 + 1.8 * n1 + n2, -4.6 + 1.8 * n1 + n2, f) * smooth(-0.1, -0.35, f) * smooth(6.4, 4.6, a + 1.6 * n1 + 0.8 * n2);
    if (up > 0.25 && f > 0) { W.road[k] *= smooth(0.6, 0.25, up); W.line[k] *= smooth(0.6, 0.25, up); W.burnt[k] = 0; if (bare < 0.3) W.grass[k] = 255 * clamp(0.55 + 0.6 * n2 + 0.4 * n3, 0, 1) * (1 - bare / 0.3) * smooth(1.6, 2.6, a); }
    if (bare > 0) { W.rock[k] = Math.max(W.rock[k], 255 * bare); W.grass[k] *= 1 - bare; W.road[k] *= 1 - bare; W.line[k] *= 1 - bare; W.soft[k] *= 1 - bare; } if (fan > 0) { W.sand[k] = 255 * fan; W.grass[k] *= 1 - fan; W.road[k] *= 1 - fan; W.soft[k] = lerp(W.soft[k], S.sand, fan); } });
  (W.twists ||= []).push({ L: W.lines.pan, from: PAN.course[0], to: PAN.course[1] }); const a = spot(L, S.at + S.tree[0], S.tree[1]); return Object.assign(step, { id: 'sill', way: 'sill', tree: [a.s, a.d], grip: 1.25 });
}
/** Trees that stand there for the cable, after all the others: { kind, s, d, h, r, room, yaw, lean }. */
export function extra(W) { const { sill } = W.lines, a = spot(sill, SILL.at + SILL.tree[0], SILL.tree[1]); return [{ kind: 'umbrella', s: a.s, d: a.d, h: 8.8, r: 0.28, room: 6, yaw: 1.2, lean: 0 }]; }
/** Blocks that have come off the edge and lie at its foot, and some on the hill behind it: boulders() of savannah.js puts them on its list, behind all the others. None that would stop anybody lies before the middle of it. */
export function fallen(W) {
  const out = [], L = W.lines.sill, S = SILL, R = (i, k) => noise(i * 2.7 + 5, k * 3.9 + 1); for (const [f, v, r] of [[-0.75, -4.4, 0.62], [-1.3, -5.6, 0.42], [-0.7, 4.3, 0.55], [-1.6, 5.0, 0.34], [-0.9, 5.9, 0.70], [0.4, -7.4, 0.8], [1.2, 7.6, 0.75], [-0.45, -2.9, 0.26], [-0.55, 3.1, 0.22], [-1.0, -3.3, 0.15], [-1.4, 3.7, 0.14], [-0.42, 0.9, 0.12], [-0.6, -1.6, 0.10], [5.5, -6.2, 0.9], [7.2, -7.3, 0.6], [9.4, 6.6, 1.0], [14.5, -5.6, 1.1], [16.0, -6.9, 0.7], [18.6, 5.8, 0.8], [3.4, 5.9, 0.45]]) { const i = out.length, p = spot(L, S.at + f + lineAt(S.line, clamp(v, -7, 7)), v); out.push({ s: p.s, d: p.d, r, sink: 0.25, seed: 0.5 + 0.5 * R(i, 1), yaw: 3 * R(i, 2) }); } return out;
}
/** A bush or a tree that stands in one of the two makes way, to the nearer side; none is left out, or every tree of the country would come from another number. */
export function aside(W, q) { for (const [n, far, a, b] of [['pan', 8, 8, 58], ['sill', 9, 0, 40]]) { const L = W.lines[n]; let e = 1e9, k = 0; for (let i = Math.round(a / L.step); i <= Math.min(L.n, b / L.step); i++) { const r = Math.hypot(L.S[i] - q.s, L.D[i] - q.d); if (r < e) { e = r; k = i; } } if (e >= far) continue; const v = (q.d - L.D[k]) * L.TS[k] - (q.s - L.S[k]) * L.TD[k], m = (v < 0 ? -1 : 1) * (far + 0.3 * (far - e)); q.s = L.S[k] - L.TD[k] * m; q.d = L.D[k] + L.TS[k] * m; } return q; }
