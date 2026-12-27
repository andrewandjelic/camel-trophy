/* Where the convoy waits beside the road to Burundi and between Cooktown and Darwin (waits.js, road and gulf): two dozen trucks and their crews have stood there. 1991: the grass gone, bare earth like that of the road, ruts from the road out into every lane and back, and in the ruts and hollows the soil is kneaded black: dry it is grey and lumpy, after rain it shines and holds puddles (plain.js does that by itself wherever the soil is black). On the red hill it stays red. 1986: only worn grass and dust.
 * W.waits says from which metre to which of the country that is, and there nothing lies about and nothing grows where the ground is worn (litter/where.js).
 * The road itself is not touched, nor the plain before metre 480, whose numbers are guarded (tools/test_road.mjs same). Called at the very end of the land, by whoever goes on alone then, so nothing here has to be shared out among threads. Pure arithmetic, no three.js. How bare, how deep is by eye (ASSUMED). */
import { noise } from './noise.js'; import { near, piece } from './rough.js'; import { WAITS } from './waits.js'; import { tracks, runs, AXLE } from './jam.js';
const { abs, min, max, round, floor } = Math, clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** From where to where the trials go, metre of the way in 1991, s in 1986: nothing of this may reach into one. */
export const RUNS = { road: [[78, 222], [300, 358], [430, 588], [652, 842], [885, 1272], [1318, 1810]], gulf: [[119, 246], [262, 313], [337, 446], [474, 602], [622, 648], [708, 874], [890, 1112], [1125, 1200], [1269, 1397], [1518, 1566]] };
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

/** How much the ground leans across every lane, metre by metre along it: beside a road that is worn into the land that is a lot, and whoever drives there for a day wears it level. L: the way, G as below. */
const leans = (W, L, G, p, lanes) => lanes.map((v) => { const e = v < 0 ? -1 : 1, n = Math.ceil(p.b - p.a) + 3, T = new Float32Array(n), H = (j, a) => W.h[round((L.S[j] - L.TD[j] * e * a) / G.DS) * G.ND + round((L.D[j] + L.TS[j] * e * a) / G.DD) + (G.ND - 1) / 2]; for (let i = 0; i < n; i++) for (const m of [-1, 0, 1]) { const j = clamp(round((p.a + i + m) / L.step), 0, L.n); T[i] += (H(j, abs(v) + 0.9) - H(j, abs(v) - 0.9)) / 5.4; } return { e, v: abs(v), T }; });
const LEVEL = 0.6;      // as much of it as is worn away
const level = (Q, u, e, a) => { let h = 0; for (const q of Q) { const x = a - q.v; if (q.e !== e || abs(x) > 1.6) continue; const i = clamp(floor(u), 0, q.T.length - 2); h -= LEVEL * lerp(q.T[i], q.T[i + 1], clamp(u - i, 0, 1)) * x * (1 - smooth(0.9, 1.6, abs(x))); } return h; };

/** 1991. G: { DS, DD, ND, ns }. red(s): how red the earth is there, 0 to 1. from: before that metre of the country nothing may change. */
export function churned(W, G, red, from = 482) {
  const L = W.lines.west, at = (k) => [floor(k / G.ND) * G.DS, (k % G.ND - (G.ND - 1) / 2) * G.DD], o = {}; let first = 0; while (L.S[round(first / L.step)] < from) first++; for (const [n, q] of WAITS.road.entries()) {
    if (q.home || q.line || q.spots || q.lanes.length < 2 || min(...q.lanes.map(abs)) > 5) continue; const [a0, b0] = between(RUNS.road, q.from - 10, q.to + 9), p = lay(q, n + 20, max(first, a0), b0), rut = ruts(p), out = max(...q.lanes.map(abs)) + 3, lean = leans(W, L, G, p, q.lanes);
    { const [c, d] = [p.a, p.b].map((u) => L.S[round(u / L.step)]); (W.waits ||= []).push([max(from, min(c, d) - 8), max(c, d) + 8]); } near(piece(L, p.a, p.b), out, G, (k, u, v, end) => {
      const e = v < 0 ? -1 : 1, a = abs(v), E = edge(p, u, e); if (end || !E || a < 1.9 || a > E + 0.7) return; const [s, d] = at(k), n1 = noise(s / 2.3, d / 2.3), n2 = noise(s * 1.7, d * 1.7), n3 = noise(s / 4.1, d / 4.1 + 30); if (s < from) return;
      const f = smooth(E + 0.6, E - 1.1, a + 0.35 * n2) * smooth(1.9, 2.5, a) * smooth(p.a, p.a + 7, u + 1.2 * n1) * smooth(p.b, p.b - 6, u + 1.2 * n1); if (f <= 0) return; rut(u, v, o); const rough = 1 - 0.6 * min(1, o.deep), mud = f * (1 - red(s)) * clamp(0.16 + 0.62 * o.deep + 0.55 * n3 + 0.25 * n1, 0, 1);
      W.h[k] += f * (-0.035 + level(lean, u - p.a, e, a) - 0.085 * o.deep + 0.045 * o.up + rough * (0.022 * n1 + 0.018 * n2)); W.grass[k] *= 1 - min(1, 1.15 * f); W.burnt[k] *= 1 - f; W.soft[k] = lerp(W.soft[k], 0.030 + 0.012 * (0.5 + 0.5 * n1), f);
      W.black[k] = max(W.black[k], 250 * mud); W.road[k] = max(W.road[k], 225 * f); W.line[k] = max(W.line[k] * (1 - f), 255 * f * clamp(0.18 + 0.75 * o.deep + 0.25 * n1 + 0.62 * mud, 0, 1));      // line: where wheels have smeared the black soil it does not crack into tiles as it does on the plain when it dries
    });
  }
}
/** 1986: the grass beside the road is worn down and gone in the middle of the lanes, and the dust of the road lies over it. place(s, v): where v metres to the left of the road at metre s of the country is; metre(s): how far along the road that is. */
export function dusty(W, G, L, metre) {
  const at = (k) => [floor(k / G.ND) * G.DS, (k % G.ND - (G.ND - 1) / 2) * G.DD], o = {}; for (const [n, q0] of WAITS.gulf.entries()) {
    if (q0.home || q0.spots || q0.lanes.length < 2 || min(...q0.lanes.map(abs)) > 5) continue; const q = { ...q0, from: metre(q0.from), to: metre(q0.to) }, way = L(q0.from); if (!way) continue; (W.waits ||= []).push([q0.from - 16, q0.to + 15]); const [a0, b0] = between(RUNS.gulf, q0.from - 8, q0.to + 7), p = lay(q, n + 40, max(1, metre(max(0, a0))), metre(b0)), rut = ruts(p), out = max(...q.lanes.map(abs)) + 3;
    near(piece(way.T, p.a - way.from, p.b - way.from), out, G, (k, u0, v, end) => {
      const u = u0 + way.from, e = v < 0 ? -1 : 1, a = abs(v), E = edge(p, u, e); if (end || !E || a < 1.9 || a > E + 0.7) return; const [s, d] = at(k), n1 = noise(s / 2.3, d / 2.3), n2 = noise(s * 1.7, d * 1.7), f = smooth(E + 0.6, E - 1.4, a + 0.4 * n2) * smooth(1.9, 2.5, a) * smooth(p.a, p.a + 7, u + 1.2 * n1) * smooth(p.b, p.b - 6, u + 1.2 * n1); if (f <= 0) return;
      rut(u, v, o); const worn = f * clamp(0.62 + 0.30 * n1 + 0.45 * min(1, o.deep), 0, 1); W.h[k] += f * (-0.012 - 0.028 * o.deep + 0.012 * o.up); W.grass[k] *= 1 - worn; W.road[k] = max(W.road[k], worn * 215); W.line[k] = max(W.line[k], worn * 215 * min(1, 1.2 * o.deep)); });
  }
}
/** Shrubs that would stand in a lane step aside, to the nearer edge of it; none is left out, or every tree of the country would come from another number. list: { kind, s, d } (grown() in road/plan.js). Trees stay: the cable needs them, and no lane was drawn through one. */
export function shrubs(W, list) {
  const L = W.lines.west; for (const q of list) if (/bush|thorn/.test(q.kind) && W.waits?.some(([a, b]) => q.s > a && q.s < b)) for (const p of WAITS.road) { if (p.home || p.line || p.spots || p.lanes.length < 2) continue; let e = 1e9, k = 0; for (let i = round(max(0, p.from - 9) / L.step); i <= min(L.n, (p.to + 8) / L.step); i++) { const r = Math.hypot(L.S[i] - q.s, L.D[i] - q.d); if (r < e) { e = r; k = i; } } if (e > 12) continue; const v = (q.d - L.D[k]) * L.TS[k] - (q.s - L.S[k]) * L.TD[k], s = v < 0 ? -1 : 1, far = max(0, ...p.lanes.filter((l) => l * s > 0).map(abs)) + 2.6; if (abs(v) >= far) continue; q.s = L.S[k] - L.TD[k] * s * (far + 0.4); q.d = L.D[k] + L.TS[k] * s * (far + 0.4); } return list;
}
/** 1986: a tree that stands in a lane stands beside it, by less than a metre. list: { s, d } (wood86.js); after all dice have been thrown. */
export function aside(W, list) {
  for (const p of WAITS.gulf) { if (p.home || p.spots || p.lanes.length < 2 || min(...p.lanes.map(abs)) > 5) continue; const L = p.from < 541 ? W.lines.road : W.lines.road2, I = []; for (let i = 0; i <= L.n; i++) if (L.S[i] > p.from - 20 && L.S[i] < p.to + 20) I.push(i); for (const q of list) { if (!q.inside || q.s < p.from - 5 || q.s > p.to + 5) continue; let e = 14, k = -1; for (const i of I) { const r = Math.hypot(L.S[i] - q.s, L.D[i] - q.d); if (r < e) { e = r; k = i; } } if (k < 0) continue; const v = (q.d - L.D[k]) * L.TS[k] - (q.s - L.S[k]) * L.TD[k], l = p.lanes.find((x) => abs(v - x) < 1.7); if (l === undefined) continue; const to = l + 1.9 * (l < 0 ? -1 : 1); q.s = L.S[k] - L.TD[k] * to; q.d = L.D[k] + L.TS[k] * to; } } return list;
}
