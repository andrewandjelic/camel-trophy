/* The map of the log yard, drawn from the plan (yard.js): on the loading screen of the free roam, where a dot drives along the circuit as the loading goes on, and in the pause menu, where an arrow shows the way she looks.
 * index.html asks for this file before the game itself, so that the map is there while everything else is still on its way. On the trail nothing here runs. */
import { TRIAL, PLAIN, LEARN, ANDES, GULF, clamp } from './world.js';      // world.js first: the two files need each other, and the plan has to be read last
import { WAYS, RIDGE, SPAN, BOG, WHOOPS, JUMPS, SIZE, trace, creek, edge, bogAt } from './yard.js'; import { plains } from './chart91.js';
const NS = 'http://www.w3.org/2000/svg', INK = '#17224a', PAPER = '#f4e9d2', YELLOW = '#e9ab18';
/** s, d: the middle of the name, metres in the yard. They keep clear of every way (tools/browser/laps.mjs looks). */
const NAMES = [['Start', 74, -45], ['Jump', 124, -53], ['Ford', 264, -62], ['Log bridge', 401, -34], ['Whoops', 180, 67], ['Ford', 257, 68], ['Hill climbs', 291, 42], ['Ruts', 160, 8], ['Twister', 146, 23.5], ['Bog', 160, -20]];
const STYLE = `.chart { display: block; border-radius: 8px; background: #cdcd9d; box-shadow: 0 0 0 1px rgb(23 34 74 / .5), 0 6px 22px rgb(0 0 0 / .45); } .chart text { font: 700 8px var(--slab); fill: ${INK}; stroke: ${PAPER}; stroke-width: 2px; stroke-linejoin: round; paint-order: stroke; text-anchor: middle; text-shadow: none; }
  #load .chart { width: min(62rem, 100%, 190vh); margin-top: .4rem; } #load > .track { display: none; } #pause .chart { position: fixed; right: 1.4rem; top: 1.4rem; width: min(44rem, 100vw - 40rem); pointer-events: none; } @media (max-width: 960px) { #pause .chart { display: none; } }`;

function draw() {
  const el = (n, a = {}, to = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); to?.append(e); return e; }, q = (v) => v.toFixed(1), line = (P) => 'M' + P.map(([s, d]) => `${q(s)} ${q(-d)}`).join('L');
  const svg = el('svg', { class: 'chart', viewBox: '16 -76 452 152', role: 'img', 'aria-label': 'Map of the old log yard and the circuit round it' }, null), T = trace(WAYS.race), pick = (T, a, b, every = 6) => { const P = []; for (let i = a; i < b; i += every) P.push([T.S[i], T.D[i]]); P.push([T.S[b], T.D[b]]); return P; }, span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  // the clearing on paper, the forest a shade darker round it
  const rim = (e) => span(90, (t) => [t * SIZE.len, e * edge(t * SIZE.len, e)]); el('path', { d: line([...rim(1), ...rim(-1).reverse()]) + 'Z', fill: PAPER });
  { let P = ''; for (let i = 0; i < 260; i++) { const s = 16 + 452 * ((i * 0.6180340) % 1), d = -74 + 148 * ((i * 0.7548777) % 1); if (Math.abs(d) < edge(s, Math.sign(d)) + 4 || Math.abs(s - creek(d)) < 6 || NAMES.some(([t, a, b]) => Math.abs(d - b) < 7 && Math.abs(s - a) < 5 + 2.6 * t.length)) continue; const r = 2 + 1.1 * ((i * 0.37) % 1); P += `M${q(s - r)} ${q(-d)}a${q(r)} ${q(r)} 0 1 0 ${q(2 * r)} 0a${q(r)} ${q(r)} 0 1 0 ${q(-2 * r)} 0`; } el('path', { d: P, fill: '#8f9c63', 'fill-opacity': 0.6 }); }
  for (const high of [1, 3.6, 7, 11]) {      // the ridge: lines of equal height, as steep as its slopes are
    const R = RIDGE.filter((r) => r[2] > high), out = (r, k) => (1 - high / r[2]) ** 0.75 * r[k], L = [...R.map((r) => [r[0] - out(r, 3), r[1]]), ...R.map((r) => [r[0] + out(r, 4), r[1]]).reverse()], a = R[0], b = R.at(-1); L.unshift([a[0], a[1] + 9 * (1 - high / a[2])]); L.splice(R.length + 1, 0, [b[0], b[1] - 9 * (1 - high / b[2])]);
    const mid = L.map((p, i) => { const n = L[(i + 1) % L.length]; return [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; }); el('path', { d: `M${q(mid.at(-1)[0])} ${q(-mid.at(-1)[1])}` + L.map((p, i) => `Q${q(p[0])} ${q(-p[1])} ${q(mid[i][0])} ${q(-mid[i][1])}`).join('') + 'Z', fill: '#b9854a', 'fill-opacity': 0.11, stroke: '#a8733a', 'stroke-opacity': 0.55, 'stroke-width': 0.7 });
  }
  el('path', { d: line(span(80, (t) => [creek(76 - 152 * t), 76 - 152 * t])), fill: 'none', stroke: '#7fa6ac', 'stroke-width': 6 });
  el('ellipse', { cx: BOG.s, cy: -BOG.d, rx: BOG.a, ry: BOG.b, fill: '#a9a06b', 'fill-opacity': 0.5, stroke: '#7d7a48', 'stroke-width': 0.8, 'stroke-dasharray': '3 2' });
  for (const k in WAYS) if (k !== 'race') { const W = trace(WAYS[k]); let P = []; const end = () => { if (P.length > 1) el('path', { class: 'way', d: line(P), fill: 'none', stroke: INK, 'stroke-opacity': 0.55, 'stroke-width': 1.3, 'stroke-dasharray': '4 2.4', 'stroke-linejoin': 'round' }); P = []; }; for (const p of pick(W, 0, W.n)) if (bogAt(...p) > 0) end(); else P.push(p); end(); }      // through the bog there is no way, only mud
  const round = line(pick(T, 0, T.n - 1)) + 'Z', lane = (a) => el('path', { d: round, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...a }); lane({ stroke: INK, 'stroke-width': 8.6, class: 'race' }); lane({ stroke: '#fffaf0', 'stroke-width': 5.6 }); const done = lane({ stroke: YELLOW, 'stroke-width': 5.6, pathLength: 1, 'stroke-dasharray': '0 2' });
  // what is in the way: a washboard for the whoops, an edge for the jump, the logs across the cut, the line at the start
  const i = (u) => Math.round(u / T.step) % T.n, bar = (u, w, a) => { const j = i(u); el('path', { d: line([-w, w].map((v) => [T.S[j] - T.TD[j] * v, T.D[j] + T.TS[j] * v])), stroke: INK, 'stroke-width': 1.1, ...a }); };
  for (const o of WHOOPS) for (let n = 0; n < o.n; n++) bar(o.from + (n + 0.5) * o.gap, 2.6); for (const o of JUMPS) { bar(o.at + o.up, 3, { 'stroke-width': 2.4 }); bar(o.at + o.up + o.flat, 3); }
  for (const e of [-2.1, 2.1]) for (const [c, w] of [[INK, 3], ['#c98a45', 1.6]]) el('path', { d: line([[SPAN.s + e, SPAN.d + SPAN.half + 1.5], [SPAN.s + e, SPAN.d - SPAN.half - 1.5]]), stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' });
  bar(0, 7.5, { 'stroke-width': 4.4 }); bar(0, 6.8, { stroke: PAPER, 'stroke-width': 3, 'stroke-dasharray': '2.27 2.27' });
  for (const [t, s, d] of NAMES) el('text', { x: s, y: -d + 2.8 }).textContent = t;
  const you = el('g', { stroke: PAPER, 'stroke-width': 1.4, 'stroke-linejoin': 'round', fill: '#d4482c' }), dot = el('circle', { r: 4.6 }, you), arrow = el('path', { d: 'M9 0L-6.5 6L-3.2 0L-6.5 -6Z' }, you), put = (s, d, a = 0) => you.setAttribute('transform', `translate(${q(s)} ${q(-d)}) rotate(${a.toFixed(0)})`);
  /** How much of the circuit is behind her, 0 to 1. */
  const part = (k) => done.setAttribute('stroke-dasharray', `${clamp(k, 0, 1).toFixed(4)} 2`);
  return { svg, part, along(k) { const j = Math.round(clamp(k, 0, 1) * T.n) % T.n; dot.style.display = ''; arrow.style.display = 'none'; part(k); put(T.S[j], T.D[j]); }, here(s, d, yaw) { dot.style.display = 'none'; arrow.style.display = ''; put(clamp(s, 20, 464), clamp(d, -72, 72), Math.atan2(Math.cos(yaw), Math.sin(yaw)) * 57.3); } };
}

/** The map, or nothing on the trail. */
export const chart = TRIAL ? draw() : PLAIN ? plains() : null;
let goal = 0, at = 0;
/** How far the loading has got, 0 to 1: the dot drives there, and creeps on a little while the next piece takes its time. */
export const loaded = (k) => { goal = Math.min(1, k / 0.88); };      // the last step, making the shaders ready, begins at 0.85
if (!PLAIN) { document.querySelector('#load .year').textContent = LEARN ? 'Learn to drive' : GULF ? 'Australia ’86' : ANDES ? 'Andes ’94' : 'Sabah ’93'; document.getElementById('plain').removeAttribute('aria-current'); if (!LEARN) document.getElementById(GULF ? 'australia' : ANDES ? 'andes' : 'sabah').setAttribute('aria-current', 'page'); }
if (chart) {
  const css = document.createElement('style'), box = document.getElementById('load'); css.textContent = STYLE; document.head.append(css); box.append(chart.svg); chart.along(0);
  let last = 0; const drive = (t) => { if (box.hidden) return; const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; at += Math.max((goal - at) * (1 - Math.exp(-dt * 4)), at < Math.min(0.995, goal + 0.14) ? 0.02 * dt : 0); chart.along(at); requestAnimationFrame(drive); }; requestAnimationFrame(drive);
}
