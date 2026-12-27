/* Where the convoy waits beside the road to Burundi and between Cooktown and Darwin (waits.js, road and gulf): two dozen trucks and their crews have stood there. 1991: the grass gone, the soil churned black, ruts from the road out into every lane and back; dry it is grey and cracked, after rain it shines and holds puddles (plain.js does that by itself wherever the soil is black). On the red hill it stays red. 1986: only worn grass and dust.
 * The road itself is not touched, nor the plain before metre 480, whose numbers are guarded (tools/test_road.mjs same). Called at the very end of the land, by whoever goes on alone then, so nothing here has to be shared out among threads. Pure arithmetic, no three.js. How bare, how deep is by eye (ASSUMED). */
import { noise } from './noise.js'; import { near, piece } from './rough.js'; import { WAITS } from './waits.js'; import { tracks, runs, AXLE } from './jam.js';
const { abs, min, max, round, floor } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** From where to where the trials go, metre of the way in 1991, s in 1986: nothing of this may reach into one. */
const RUNS = { road: [[78, 222], [300, 358], [430, 588], [652, 842], [885, 1272], [1318, 1810]], gulf: [[119, 246], [262, 313], [337, 446], [474, 602], [622, 648], [708, 874], [890, 1112], [1125, 1200], [1269, 1397], [1518, 1566]] };
/** As much of a to b as lies between two of them. */
const between = (runs, a, b) => { const m = (a + b) / 2; for (const [c, d] of runs) { if (d < m) a = max(a, d); if (c > m) b = min(b, c); } return [a, b]; };
const STEP = 0.25;      // m: how finely the lines are worked out along the way
/** A waiting place as tracks() wants it. The lanes may differ from one side to the other. a, b: from where to where anything of it is to be seen. */
const lay = (q, n, a, b) => { const of = (e) => q.lanes.filter((v) => v * e > 0).map(abs); return { n, a, b, f: q.from - 2, t: q.to + 1, sides: [1, -1].map((e) => { const L = of(e); return L.length ? { near: min(...L), far: max(...L) } : { near: 0, far: 0 }; }) }; };
/** The ruts of all lines of a place, for any metre and any side: how deep a wheel has been there, 0 to about 1, and how much was squeezed up beside it. */
function ruts(p) {
  const { L } = tracks(p), n = Math.ceil((p.b - p.a) / STEP) + 2, T = L.filter((l) => p.sides[l.K[1][1] > 0 ? 0 : 1].far).map((l) => { const C = new Float32Array(n).fill(1e3), D = new Float32Array(n); for (let i = 0; i < n; i++) { const u = p.a + i * STEP; if (u <= l.a || u >= l.b) continue; C[i] = runs(l, u); D[i] = l.deep / 0.13 * (0.55 + 0.45 * noise(u / 3.4, l.k + 5) + 0.3 * max(0, noise(u / 1.1, l.k + 9))) * smooth(0, 1.2, u - l.a) * smooth(0, l.stop ? 0.5 : 1.2, l.b - u); } return { C, D, w: l.w }; });
  return (u, v, o) => { const i = clamp(round((u - p.a) / STEP), 0, n - 1); let deep = 0, up = 0; for (const { C, D, w } of T) { const e = abs(abs(v - C[i]) - AXLE); if (e < w) deep = max(deep, D[i] * (1 - smooth(0.3 * w, w, e))); else if (e < w + 0.3) up = max(up, D[i] * (1 - abs(e - w - 0.14) / 0.16)); } o.deep = deep; o.up = up * (1 - min(1, 2 * deep)); return o; };
}
/** How far out the ground is worn on that side: past the outermost lane, and ragged. */
const edge = (p, u, e) => { const { far } = p.sides[e > 0 ? 0 : 1]; return far ? far + 1.45 + 0.85 * noise(u / 4.6, 7 * e + p.n) + 0.4 * noise(u / 1.4, 13 * e + p.n) : 0; };

/** 1991. G: { DS, DD, ND, ns }. red(s): how red the earth is there, 0 to 1. from: before that metre of the country nothing may change. */
export function churned(W, G, red, from = 482) {
  const L = W.lines.west, at = (k) => [floor(k / G.ND) * G.DS, (k % G.ND - (G.ND - 1) / 2) * G.DD], o = {}; let first = 0; while (L.S[round(first / L.step)] < from) first++; for (const [n, q] of WAITS.road.entries()) {
    if (q.home || q.line || q.spots || q.lanes.length < 2) continue; const [a0, b0] = between(RUNS.road, q.from - 10, q.to + 9), p = lay(q, n + 20, max(first, a0), b0), rut = ruts(p), out = max(...q.lanes.map(abs)) + 3;
    near(piece(L, p.a, p.b), out, G, (k, u, v, end) => {
      const e = v < 0 ? -1 : 1, a = abs(v), E = edge(p, u, e); if (end || !E || a < 2.1 || a > E + 0.7) return; const [s, d] = at(k), n1 = noise(s / 2.3, d / 2.3), n2 = noise(s * 1.7, d * 1.7); if (s < from) return;
      const f = smooth(E + 0.6, E - 1.1, a + 0.35 * n2) * smooth(2.1, 2.9, a) * smooth(p.a, p.a + 7, u + 1.2 * n1) * smooth(p.b, p.b - 6, u + 1.2 * n1); if (f <= 0) return; rut(u, v, o); const r = red(s), rough = 1 - 0.6 * min(1, o.deep);
      W.h[k] += f * (-0.035 - 0.085 * o.deep + 0.045 * o.up + rough * (0.022 * n1 + 0.018 * n2)); W.grass[k] *= 1 - min(1, 1.15 * f); W.burnt[k] *= 1 - f; W.soft[k] = lerp(W.soft[k], 0.030 + 0.012 * (0.5 + 0.5 * n1), f);
      const dark = f * (1 - r); W.black[k] = max(W.black[k], dark * (178 + 60 * n1)); W.road[k] = max(W.road[k] * (1 - 0.9 * dark), r * f * (205 + 45 * n1)); W.line[k] = max(W.line[k] * (1 - f), r * f * 230 * min(1, 1.2 * o.deep) + r * f * 40);
    });
  }
}
/** 1986: the grass beside the road is worn down and gone in the middle of the lanes, and the dust of the road lies over it. place(s, v): where v metres to the left of the road at metre s of the country is; metre(s): how far along the road that is. */
export function dusty(W, G, L, metre) {
  const at = (k) => [floor(k / G.ND) * G.DS, (k % G.ND - (G.ND - 1) / 2) * G.DD], o = {}; for (const [n, q0] of WAITS.gulf.entries()) {
    if (q0.home || q0.spots || q0.lanes.length < 2) continue; const q = { ...q0, from: metre(q0.from), to: metre(q0.to) }, way = L(q0.from); if (!way) continue; const [a0, b0] = between(RUNS.gulf, q0.from - 8, q0.to + 7), p = lay(q, n + 40, max(1, metre(max(0, a0))), metre(b0)), rut = ruts(p), out = max(...q.lanes.map(abs)) + 3;
    near(piece(way.T, p.a - way.from, p.b - way.from), out, G, (k, u0, v, end) => {
      const u = u0 + way.from, e = v < 0 ? -1 : 1, a = abs(v), E = edge(p, u, e); if (end || !E || a < 1.9 || a > E + 0.7) return; const [s, d] = at(k), n1 = noise(s / 2.3, d / 2.3), n2 = noise(s * 1.7, d * 1.7), f = smooth(E + 0.6, E - 1.4, a + 0.4 * n2) * smooth(1.9, 2.7, a) * smooth(p.a, p.a + 7, u + 1.2 * n1) * smooth(p.b, p.b - 6, u + 1.2 * n1); if (f <= 0) return;
      rut(u, v, o); const worn = f * clamp(0.62 + 0.30 * n1 + 0.45 * min(1, o.deep), 0, 1); W.h[k] += f * (-0.012 - 0.028 * o.deep + 0.012 * o.up); W.grass[k] *= 1 - worn; W.road[k] = max(W.road[k], worn * 215); W.line[k] = max(W.line[k], worn * 215 * min(1, 1.2 * o.deep)); });
  }
}
