/* The map from Cooktown to Darwin, 1986, drawn from the ground itself: grass, red earth, sand, rock and the waters as they lie, and over it in ink the road. It goes into the small map in the corner (mini.js) and in three pieces into the pause page. Everything else is that of the Andes (chart94.js). */
import { clamp, lerp, DS, DD, ND, HALF } from './world.js'; import { SIZE, place, metre, END, ROADS, LANDS, RIVER } from './gulf.js'; import { Way94, INK, el, line } from './chart94.js';
export class Way86 extends Way94 {
  /** One picture point for each metre: what lies there, and how the light falls on it from the upper left. */
  relief() {
    const w = this.world, W = SIZE.len, H = 2 * Math.floor(HALF), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), I = g.createImageData(W, H), P = I.data, at = (s, d) => clamp(Math.round(s / DS), 0, w.ns - 1) * ND + clamp(Math.round(d / DD + (ND - 1) / 2), 0, ND - 1), mix = (c, d, t) => { for (let e = 0; e < 3; e++) c[e] += (d[e] - c[e]) * t; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = x + 0.5, d = H / 2 - y - 0.5, k = at(s, d), hs = (w.h[at(s + 2, d)] - w.h[at(s - 2, d)]) / 4, hd = (w.h[at(s, d + 2)] - w.h[at(s, d - 2)]) / 4, l = 1 / Math.hypot(hs, 1, hd), sun = clamp((0.62 * hs - 0.42 * hd + 0.72) * l / 0.72, 0.42, 1.28), c = [226, 206, 160], up = w.waterY(s, -d) - w.h[k]; mix(c, [214, 142, 96], 0.8 * w.red[k] / 255); mix(c, [176, 186, 120], 0.75 * w.grass[k] / 255 * w.green[k] / 255); mix(c, [206, 188, 120], 0.6 * w.grass[k] / 255 * (1 - w.green[k] / 255)); mix(c, [246, 236, 208], w.sand[k] / 255); mix(c, [186, 164, 150], w.rock[k] / 255); mix(c, [122, 106, 88], 0.8 * w.black[k] / 255); const wet = up > 0 && up < 50; if (wet) mix(c, s > 440 && s < 700 ? [150, 128, 100] : [92, 96, 92], clamp(0.6 + up, 0, 0.95)); const q = 4 * (y * W + x); for (let e = 0; e < 3; e++) P[q + e] = c[e] * (wet ? 1 : lerp(1, sun, 0.8)); P[q + 3] = 255; }
    g.putImageData(I, 0, 0); return c.toDataURL('image/jpeg', 0.9);
  }
  sheet(picture) {
    const svg = el('svg', { viewBox: `0 -76 ${SIZE.len} 152` }), draw = (P, a) => el('path', { d: line(P), fill: 'none', 'stroke-linejoin': 'round', ...a }, svg), pick = (T) => { const P = []; for (let i = 0; i <= T.n; i += 6) P.push([T.S[i], T.D[i]]); return P; }; el('image', { href: picture, x: 0, y: -76, width: SIZE.len, height: 152, preserveAspectRatio: 'none' }, svg);
    draw(LANDS.map((q) => [q.s, q.d]), { stroke: INK, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }); for (const [c, k] of [[INK, 6.2], ['#fffaf0', 4]]) for (const T of [ROADS.A, ROADS.B]) draw(pick(T), { stroke: c, 'stroke-width': k }); return { svg, s0: 0, s1: SIZE.len };
  }
  get rows() { return [[0, 590, [['Cooktown', 46, 34], ['The red hill', 186, -42], ['Mitchell River', 527, 46]]], [585, 1175, [['The beach', 632, 40], ['Termite plain', 806, -40], ['Scrub', 1030, 44]]], [1170, 1760, [['Hells Gate', 1236, 40], ['Bare rock', 1342, -36], ['Darwin', 1690, 34]]]]; }
  get about() { return 'Map of the way from Cooktown over the Mitchell to Darwin'; }
  train() {}
  spot(q) { const p = place(q.u); return [p.s, p.d]; }
  /** Four times a second: the next trial that is still to be driven, and the road to it. */
  next() {
    const { climb: C, S, mini } = this, done = C.list.map((q) => (q.id in S.score ? 1 : 0)).join(''); if (done !== this.done) { this.done = done; mini.pins(C.list.map((q) => { const p = place(q.u); return { n: q.n, s: p.s, d: p.d, done: q.id in S.score }; })); }
    const u = C.u ?? 0, run = C.run?.q, left = run ? null : C.again, q = run || left || C.list.find((k) => !(k.id in S.score) && k.u > u - 1) || null, p = run?.aim?.(C) || (left && u > left.u - 3 ? place(left.u - 9) : q && q.u > u + 1 ? place(q.u) : run ? null : place(END)); mini.aim(run || !q ? 0 : q.n, p ? [p.s, p.d] : null);      // left: a trial she has got out of by accident. The way leads back to a place before its flags, for only forwards over them counts
    const [s0, d0] = this.here(), sign = `${q?.id} ${run ? 1 : 0} ${Math.round(u / 8)} ${left ? `${Math.round(s0 / 5)} ${Math.round(d0 / 5)}` : ''}`; if (sign === this.sign) return; this.sign = sign; const P = run?.path ? run.path(C) : []; if (left && p) { P.push([s0, d0]); for (let x = u, to = metre(p.s, p.d), e = to < u ? -4 : 4; (to - x) * e > 0; x += e) { const k = place(x); P.push([k.s, k.d]); } P.push([p.s, p.d]); return mini.lead(P); } if (p && !run?.path) { const to = metre(p.s, p.d); if (to > u) for (let x = u; x < Math.min(to, u + 420); x += 4) { const k = place(x); if (Math.abs(k.s - RIVER.at(0)) > RIVER.half - 2 || !P.length) P.push([k.s, k.d]); } } mini.lead(P);
  }
}
