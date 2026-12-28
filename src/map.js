/* The loading page, and the map of the log yard, drawn from the plan (yard.js): there a dot drives along the circuit as the loading goes on, and in the pause menu an arrow shows the way she looks. Tanzania has a map of the same kind (chart91.js), every other chapter one that was made ahead of time from its land (sheet.js).
 * index.html asks for this file before the game itself, so that the map is there while everything else is still on its way. */
import { TRIAL, PLAIN, LEARN, ANDES, GULF, clamp } from './world.js';      // world.js first: the two files need each other, and the plan has to be read last
import { WAYS, RIDGE, SPAN, BOG, WHOOPS, JUMPS, SIZE, trace, creek, edge, bogAt } from './yard.js'; import { plains } from './chart91.js'; import { laid } from './sheet.js';
const NS = 'http://www.w3.org/2000/svg', INK = '#17224a', PAPER = '#f4e9d2', YELLOW = '#e9ab18';
/** s, d: the middle of the name, metres in the yard. They keep clear of every way (tools/browser/laps.mjs looks). */
const NAMES = [['Start', 74, -45], ['Jump', 124, -53], ['Ford', 264, -62], ['Log bridge', 401, -34], ['Whoops', 180, 67], ['Ford', 257, 68], ['Hill climbs', 291, 42], ['Ruts', 160, 8], ['Twister', 146, 23.5], ['Bog', 160, -20]];
const STYLE = `.chart { display: block; border-radius: 8px; background: #cdcd9d; box-shadow: 0 0 0 1px rgb(23 34 74 / .5), 0 6px 22px rgb(0 0 0 / .45); } .chart text { font: 700 8px var(--slab); fill: ${INK}; stroke: ${PAPER}; stroke-width: 2px; stroke-linejoin: round; paint-order: stroke; text-anchor: middle; text-shadow: none; }
  #plan .chart { border-radius: 0; box-shadow: none; } #plan .you { display: none; } #pause .chart { position: fixed; right: 1.4rem; top: 1.4rem; width: min(44rem, 100vw - 40rem); pointer-events: none; } @media (max-width: 960px) { #pause .chart { display: none; } }`;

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
  const you = el('g', { class: 'you', stroke: PAPER, 'stroke-width': 1.4, 'stroke-linejoin': 'round', fill: '#d4482c' }); el('path', { d: 'M9 0L-6.5 6L-3.2 0L-6.5 -6Z' }, you);
  /** How much of the circuit is behind her, 0 to 1. */
  const part = (k) => done.setAttribute('stroke-dasharray', `${clamp(k, 0, 1).toFixed(4)} 2`);
  return { svg, part, way: T, here(s, d, yaw) { you.setAttribute('transform', `translate(${q(clamp(s, 20, 464))} ${q(-clamp(d, -72, 72))}) rotate(${(Math.atan2(Math.cos(yaw), Math.sin(yaw)) * 57.3).toFixed(0)})`); } };      // way: what the dot of the loading page drives along
}

/** The map that is drawn from a plan and goes on to the pause menu, or nothing: the other chapters have maps of their own there (chart93.js, chart94.js, chart86.js). */
export const chart = TRIAL ? draw() : PLAIN ? plains() : null;

// ---------- the loading page ----------
/** The steps of the loading in the order of load() in main.js, by the first word that is said about them, and which share of the whole waiting is over when each of them begins, 0 to 1, chapter by chapter. This is the only place for these numbers: whoever changes the order or the pace of the loading runs node tools/browser/bar.mjs <port> on a quiet computer and puts in here what it prints. */
const STEPS = ['Loading', 'Reading', 'Laying', 'Growing', 'Waking', 'Warming'], SHARES = {
  plain: [0.13, 0.36, 0.46, 0.60, 0.78, 0.88],
  sabah: [0.14, 0.42, 0.43, 0.59, 0.79, 0.89],
  andes: [0.08, 0.24, 0.52, 0.67, 0.79, 0.86],
  australia: [0.10, 0.30, 0.48, 0.63, 0.79, 0.87],
  trial: [0.14, 0.42, 0.43, 0.59, 0.79, 0.89],
  learn: [0.14, 0.42, 0.43, 0.59, 0.79, 0.89] };
const FIRST = 11, HERE = SHARES[location.hash.slice(1)] ? location.hash.slice(1) : 'plain', KEY = `ct-load-${HERE}`, $ = (id) => document.getElementById(id), now = () => performance.now() / 1000, L = [];      // FIRST: how long it takes in all, s, as long as nobody has measured it on this computer (ASSUMED)
/** What the last loading of this chapter has taken here, step by step, counts more than the table: { all: seconds, at: shares }. Then the bar is true on every computer. */
let known = null; try { const k = JSON.parse(localStorage.getItem(KEY) || 'null'); if (k?.all > 0.5 && k.all < 240 && k.at?.length === STEPS.length && k.at.every((v, i) => v > 0 && v < 1 && !(v < k.at[i - 1]))) known = k; } catch { /* the first time, or something else has written there */ } const { all, at } = known || { all: FIRST, at: SHARES[HERE] };
/** The map lies in here, over the bar: whoever never gets to see the one has the other. road: { stops: where she is at which share of the way, [share, x, y in percent of the map], part(k): paints so much of it yellow }, as soon as it is there. */
const plan = $('loadbar').closest('figure').firstElementChild, dot = Object.assign(document.createElement('i'), { className: 'dot' }); let road = null;
/** Where the bar is: on its way from one share to another, which it should reach in so many seconds. The longer it takes the slower it goes on, so it does not stand still, never jumps, and never says that a step is over before it is. */
let way = { from: 0, to: 0, t: 0, secs: 1 }; const ease = (x) => 1 - Math.exp(-1.9 * x), share = () => way.from + (way.to - way.from) * ease((now() - way.t) / way.secs), bar = $('loadbar'), LONG = 5;
const go = (to, secs) => { way = { from: share(), to, t: now(), secs }; for (const q of bar.getAnimations()) q.cancel(); bar.animate(Array.from({ length: 25 }, (_, i) => ({ offset: (i / 24) ** 2, transform: `scaleX(${(way.from + (to - way.from) * ease(LONG * (i / 24) ** 2)).toFixed(4)})` })), { duration: 1000 * LONG * secs, fill: 'both' }).startTime = 1000 * way.t; walk(); };      // an animation of the browser's own: it goes on while the script is busy, for seconds at a time. startTime: or it would begin only with the next picture, and that may come seconds later. both: that picture may also carry an older time, and until its own begins it stands where it starts
/** She drives along the road of the map as the bar goes: every bend of it at the moment when that share is due, and some places in between, for on a long straight she gets slower as well. An animation of the browser's own like that of the bar, for a dot that stands still for seconds looks like a game that hangs. */
function walk() {
  if (!road) return; const { from, to, t, secs } = way, { offsetWidth: w, offsetHeight: h } = plan, S = road.stops, spot = (k) => { const i = Math.max(0, S.findLastIndex((q) => q[0] <= k)), a = S[i], b = S[i + 1] || a, f = (k - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  let last = 0; const when = (k) => (last = Math.min(1, Math.max(last, -Math.log(1 - (k - from) / (to - from)) / 1.9 / LONG))), F = S.filter(([k]) => k > from && k < to).map(([k, x, y]) => [when(k), x, y]);      // when: ease() the other way round, and never back, or the browser refuses all of it
  F.push(...Array.from({ length: 25 }, (_, i) => [(i / 24) ** 2, ...spot(from + (to - from) * ease(LONG * (i / 24) ** 2))])); F.sort((a, b) => a[0] - b[0]); for (const q of dot.getAnimations()) q.cancel();
  dot.animate(F.map(([offset, x, y]) => ({ offset, transform: `translate(${(x * w / 100).toFixed(1)}px,${(y * h / 100).toFixed(1)}px)` })), { duration: 1000 * LONG * secs, fill: 'both' }).startTime = 1000 * t;
}
/** A step of the loading begins: what is said about it. One that is not in the table is only said. Nothing: it is ready. */
export function loaded(what) {
  const i = STEPS.indexOf(what.split(' ')[0]); $('what').textContent = what || 'Ready'; if (i >= 0) { L[i] = now(); const to = at[i + 1] ?? 1; return go(to, Math.max(0.5, all * (to - at[i]))); } if (what) return;
  go(1, 0.12); const end = now(); try { if (!document.hidden) localStorage.setItem(KEY, JSON.stringify({ all: +end.toFixed(1), at: STEPS.map((_, k) => +((L[k] ?? end) / end).toFixed(3)) })); } catch { /* private window */ }
}
/** The loading page goes: the living picture lies behind it and looks the same, so only the still seems to come into focus. Whoever does not want things to move sees it go at once. */
export function uncover() { const box = $('load'); if (box.hidden || box.classList.contains('off')) return; box.classList.add('off'); setTimeout(() => { box.hidden = true; $('still').removeAttribute('src'); plan.parentNode.remove(); road = null; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700); }

go(at[0], all * at[0]);
setTimeout(() => { if ($('load').hidden || $('load').classList.contains('off') || !['Starting', ...STEPS].includes($('what').textContent.split(' ')[0])) return; const p = document.createElement('p'); p.id = 'firstgo'; p.textContent = 'Cold engine: the first start can take a minute. After that she is quick.'; $('what').after(p); }, 1000 * Math.max(13, known ? 1.7 * all : 0));      // a graphics card that has never seen our shaders has to translate all of them, on Windows for half a minute and more. It keeps them, so the next time is a quarter of that; a new version of the game is a first time again
{ const s = $('still'); if (!s.naturalWidth) s.src = s.getAttribute('src'); }      // the one-file version hands out its pictures only now (tools/pack.py)
if (!PLAIN) { $('plain').removeAttribute('aria-current'); if (!LEARN) $(GULF ? 'australia' : ANDES ? 'andes' : 'sabah').setAttribute('aria-current', 'page'); }
if (chart) {
  const css = document.createElement('style'), { svg, part, way: T } = chart, [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number), n = Math.ceil(T.n / 8); css.textContent = STYLE; document.head.append(css); plan.append(svg); plan.className = 'there'; drives({ svg, part, stops: Array.from({ length: n + 1 }, (_, i) => { const j = Math.round(i / n * T.n); return [j / T.n, 100 * (T.S[j] - x) / w, 100 * (-T.D[j] - y) / h]; }) });
  if (PLAIN) laid?.then((q) => { if (!svg.querySelector('.pin')) chart.pins(q.pins.map(([n, s, d, name, road]) => ({ n, s, d, name, road, no: true })), q.course); }).catch(() => { /* then without the numbers */ });      // no: they cannot be clicked. Once the game has put its own there, those stay (trials.js)
} else laid?.then(drives, () => { /* then there is the bar */ });
/** From now on the dot is on the road of that map, and the road behind it is yellow. */
function drives(map) { road = map; plan.append(dot); walk(); addEventListener('resize', walk); const on = () => { if (!plan.contains(map.svg) || $('load').matches('.off, [hidden]')) return; map.part(share()); requestAnimationFrame(on); }; on(); }      // contains: whoever is quick pauses while the page is still going, and then the map of Tanzania or of the yard lies in the pause menu, where nothing of this belongs
