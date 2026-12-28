/* What is there where somebody points (pins.js), in the words of the game: which truck and what part of her, who that is and what he is doing, which animal, tree, pole, stone or ground; and where that is, in metres of the way. And everything the game knows of the moment, for whoever has to find the place again and mend it. */
import { PLAIN, ANDES, GULF, TRIAL, LEARN, OPEN } from '../world.js'; import { kindOf as kindOfGround } from '../dust.js'; import { ROW, FLAG, F, SIZE, MODE } from '../caravan.js'; import { NAMES } from '../lines.js'; import { KINDS as BEASTS } from '../herd.js'; import { GUMS } from '../gums.js'; import { STAGES } from '../trail93.js'; import * as andes from '../andes.js'; import * as gulf from '../gulf.js';
const { abs, hypot, round, min, max, sin, cos, atan2, asin, PI } = Math, r2 = (v) => round(v * 100) / 100, r3 = (v) => round(v * 1000) / 1000, some = (L, k = 3) => Array.from(L, (v) => +(+v).toFixed(k)), WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], cap = (t) => t && t[0].toUpperCase() + t.slice(1), m = (v) => `${v < 10 ? v.toFixed(1) : round(v)} m`;
export const CHAPTER = LEARN ? 'learn' : TRIAL ? 'trial' : PLAIN ? 'plain' : ANDES ? 'andes' : GULF ? 'australia' : 'sabah';
const THORN = ['umbrella thorn', 'low thorn tree', 'tall thorn tree', 'thorn bush', 'palm', 'candelabra tree'], MODES = Object.fromEntries(Object.entries(MODE).map(([k, v]) => [v, k]));

/** Every truck there is just now: { t (as vehicle.js knows it), who, i: its row in the convoy, or -1 }. */
export function trucks({ G, convoy }) {
  const c = G.caravan, L = [{ t: G.truck, who: 'her', her: true, i: -1 }]; if (G.ned?.p[0] < 9e5) L.push({ t: G.ned, who: 'the Dutch truck', i: -1 }); const real = new Set(c?.on ? c.real.values() : []);
  if (c?.on) for (let i = 0; i < c.n; i++) if (c.rows[i * ROW + 31] & FLAG.here) { const team = c.teams[c.who[i]]; L.push({ t: c.body3(i), i, team, who: team === 'SUPPORT' ? `support truck ${i}` : `the truck of ${NAMES[team] || team}`, real: real.has(c.real.get(i)) }); }
  for (const q of convoy) if (!real.has(q.t) && q.t.p[0] < 9e5) L.push({ t: q.t, i: -1, team: q.team, who: q.t.S.kind === '110' ? 'the support truck' : 'the French truck' }); return L;
}
/** Which part of a truck lies at b (body axes, from her centre of gravity), and how far outside her bodywork that is, m. */
export function part(t, b) {
  const S = t.S, h = b[1] + S.cg, [x, , z] = b, side = x > 0 ? 'left' : 'right', out = min(...S.boxes.map(([w, lo, hi, back, front]) => hypot(max(0, abs(x) - w), max(0, b[1] - hi, lo - b[1]), max(0, z - front, back - z)))), a = S.zF - z, top = S.tall;
  if (t.track) return { out, name: h > top[2] ? 'turret' : abs(x) > 0.7 ? `${side} track` : z > 0.5 ? 'front' : z < -1.2 ? 'back' : 'hull' };
  for (const [k, at] of [['front', S.zF], ['rear', S.zR]]) if (abs(x) > 0.45 && hypot(z - at, h - S.R) < S.R + 0.07) return { out: 0, name: `${side} ${k} wheel` };
  const flank = abs(x) > 0.62, front = S.boxes[0][4], cabin = S.boxes[1][4]; if (h < 0.42) return { out, name: 'underside' }; if (h > top[4] + 0.06) return { out, name: 'load on the roof' }; if (h > top[3] - 0.04) return { out, name: 'roof' };
  if (flank && a > 0.70 && a < 1.70) return { out, name: `${side} front door${h > 1.24 ? ' window' : ''}` }; if (z < S.boxes[0][3] + 0.16) return { out, name: h > 1.24 && !flank ? 'tail door window' : abs(x) < 0.45 && h > 0.7 ? 'tail door, with the spare wheel' : 'back end' };
  if (z > front - 0.22) return { out, name: h < 0.72 ? 'front bumper' : 'front, with grille and lamps' }; if (flank) return { out, name: a < 0.70 ? `${side} front wing` : h > 1.24 ? `${side} rear side window` : `${side} flank behind the door` };
  if (h > top[2] - 0.12 && z > cabin - 0.08) return { out, name: h > top[2] + 0.10 ? 'windscreen' : 'bonnet' }; return { out, name: 'inside of the cab' };
}
const doing = (f) => [...new Set([f.job?.what || f.job?.k, f.act])].filter(Boolean).join(', ');
/** Everybody there is on his feet, and whoever sits in a truck: { x, y, z, tall, who, does, beast }. */
export function folk({ G }) {
  const L = [], w = G.world, S = G.S, on = (x, z) => w.height(x, z), out = S.mode === 'menu' ? null : G.crew()?.abroad; if (out) L.push({ x: out[0], y: on(out[0], out[1]), z: out[1], tall: 1.8, who: 'your co-driver', does: S.job?.text || '' }); for (const [i, p] of (G.dutch()?.stand([]) || []).entries()) L.push({ x: p.x, y: on(p.x, p.z), z: p.z, tall: 1.8, who: `one of the two Dutch (${i})`, does: '' });
  const c = G.caravan; if (c?.on) for (const f of G.crews?.list || []) if (f.there && !f.prop) { const team = c.teams[c.who[f.i]]; L.push({ x: f.x, y: f.y, z: f.z, tall: f.tall || 1.75, id: f.id, inside: f.at === 'in', who: `a man of ${team === 'SUPPORT' ? `support truck ${f.i}` : NAMES[team] || team}`, does: f.at === 'in' ? 'sits in his truck' : doing(f), at: f.at, v: r2(f.v || 0) }); }
  for (const p of [G.people, G.locals]) for (const f of p?.folk?.list || []) L.push({ x: f.x, y: f.y, z: f.z, tall: f.tall || 1.7, who: f.beast ? `a ${f.who}` : `${/^[aeiou]/.test(f.who) ? 'an' : 'a'} ${f.who}`, does: [f.does, f.act].filter((q) => typeof q === 'string' && q).join(', '), beast: !!f.beast, v: r2(f.v || 0) }); return L;
}
/** The animals: { x, y, z, tall, who, does }. */
export function beasts({ G }) {
  const L = [], h = G.jungle()?.herds; for (const a of h?.beasts || []) if (!a.herd?.away) { const K = BEASTS[a.kind]; L.push({ x: a.x, y: a.y, z: a.z, tall: K.high * (a.size || 1) * 1.3, long: K.long, who: `a ${K.name}`, does: a.v > 2.2 ? 'runs' : a.v > 0.2 ? 'walks' : 'stands' }); }
  for (const [w, who] of [[G.rhino?.w, 'the rhino'], [G.rhino?.old?.w, 'the old white rhino'], [h?.croc, 'the crocodile']]) if (w && w.here !== false && isFinite(w.x)) L.push({ x: w.x, y: w.y ?? G.world.height(w.x, w.z), z: w.z, tall: 1.8, long: 3.4, who, does: w.stage ? `stage ${w.stage}` : '' }); return L;
}
const trees = ({ G }) => { const j = G.jungle(); return [...(j?.trees || []), ...(j?.grove?.trees || [])]; }, kindOf = (t) => (PLAIN && t.kind !== undefined ? THORN[t.kind] : GULF ? GUMS[t.form ?? t.kind]?.name : null) || (t.r < 0.11 && t.h < 5 ? 'tree fern' : 'tree'), size = (t) => (GULF && GUMS[t.form ?? t.kind] ? GUMS[t.form ?? t.kind].H * (t.s < 9 ? t.s : 1) : t.h || 0);

/** Where a place lies: s, d as the game counts them (d: to the left), and the metre of the way with the distance from its middle. */
export function where({ G }, x, z) {
  const w = G.world, q = w.locate(x, z, {}), o = { s: r2(q.s), d: r2(q.d) }; if (q.far) { o.s = r2(x); o.d = r2(-z); o.far = true; }
  if (ANDES || GULF) { const L = ANDES ? andes : gulf, u = L.metre(q.s, q.d), p = L.place(u), v = (q.d - p.d) * cos(p.yaw) - (q.s - p.s) * sin(p.yaw); o.way = { u: r2(u), v: r2(v), name: 'the road' }; } else if (PLAIN && w.lines) {
    let e = 1e9; for (const [k, T] of Object.entries(w.lines)) for (let i = 0; i <= T.n; i += 2) { const f = hypot(T.S[i] - o.s, T.D[i] - o.d) + (k === 'west' ? -1 : k === 'road' ? -0.5 : 0); if (f < e) { e = f; o.way = { u: r2(i * T.step), v: r2((o.d - T.D[i]) * T.TS[i] - (o.s - T.S[i]) * T.TD[i]), name: k === 'west' ? 'the road to Burundi' : k === 'road' ? 'the road over the plain' : `the course “${k}”` }; } } } else o.way = { u: o.s, v: o.d, name: TRIAL ? 'the yard' : 'the trail' }; return o;
}
/** The same in words: "metre 231 of the road, 2.4 m left of its middle". */
export const told = (at) => { const w = at?.way; return !w ? '' : abs(w.v) > 60 ? `${m(abs(w.v))} from ${w.name}, near metre ${round(w.u)}` : `metre ${round(w.u)} of ${w.name}, ${abs(w.v) < 0.35 ? 'in the middle' : `${m(abs(w.v))} ${w.v > 0 ? 'left' : 'right'}`}`; };
const SOIL = { black: 'black soil', road: 'the road', earth: 'the ground', heights: 'bare ground', drift: 'deep snow', fallen: 'fresh snow', brine: 'wet salt', strand: 'wet sand', beach: 'wet sand', dune: 'sand' };
/** What the ground is there, by the numbers a tyre feels. */
function soil({ G }, x, y, z) {
  const o = {}; try { G.world.ground(x, z, y - 0.05, o); } catch { return { name: 'the ground', o }; } const n = {}; for (const k in o) if (typeof o[k] === 'number' && isFinite(o[k]) && !/^(s|d|h|nx|ny|nz)$/.test(k)) n[k] = r3(o[k]);
  const id = o.earth?.id || kindOfGround(o); if (id) n.kind = id; return { name: o.on || o.deck ? 'planks or logs' : (!OPEN && (o.soft > 0.16 ? 'deep mud' : o.soft > 0.06 ? 'mud' : '')) || SOIL[id] || id || 'the ground', o: n };
}
/** The trial she is in, or the next one to a place: { name, id, run, off }. */
export function trial({ G }, at) {
  const S = G.S, run = S.task?.stage; if (run) return { name: run.name, id: run.id, run: true, t: r2(S.task.t || 0) }; if (S.lesson) return { name: `lesson ${S.lesson.i + 1}`, id: 'learn', run: true }; if (!at) return null;
  if (CHAPTER === 'sabah') { const q = STAGES.findLast((k) => at.s >= k.from - 12); return q ? { name: q.name, id: q.id, run: false } : null; } const L = G.trials?.list || G.climb?.list; if (!L) return null; let best = null, e = 1e9; for (const q of L) { let f = 1e9; if (q.P) for (const [s, d] of q.P) f = min(f, hypot(s - at.s, d - at.d)); else if (q.at?.length) f = hypot(q.at[0] - at.s, q.at[1] - at.d); else { const a = q.from ?? q.u ?? (typeof q.at === 'number' ? q.at : q.gate ?? NaN), b = q.to ?? a; f = max(0, a - at.way.u, at.way.u - b); } if (f < e) { e = f; best = q; } } return best ? { name: best.name, id: best.id, run: false, off: round(e) } : null;
}

/** What stands on a place p of the world. mesh: which one of all drawn things it is, if that is known. Gives { name, near, mesh, ground }. */
export function what(o, p, mesh, eye) {
  const { G } = o, w = G.world, chain = []; for (let q = mesh; q; q = q.parent) chain.push(q); const is = (...R) => R.some((r) => r && chain.includes(r)), y0 = w.height(p.x, p.z), water = w.waterY(p.x, p.z), near = [], T = trucks(o).map((q) => { const b = q.t.toBody([p.x - q.t.p[0], p.y - q.t.p[1], p.z - q.t.p[2]]); return { ...q, b, ...part(q.t, b) }; }).sort((a, b) => a.out - b.out);
  const men = folk(o).map((f) => ({ ...f, off: hypot(f.x - p.x, f.z - p.z), over: p.y - f.y })).sort((a, b) => a.off - b.off), wild = beasts(o).map((f) => ({ ...f, off: hypot(f.x - p.x, f.z - p.z), over: p.y - f.y })).sort((a, b) => a.off - b.off), posts = (G.standing?.list || []).map((t) => ({ kind: t.kind, of: t.of, down: !!t.down, off: hypot(t.p[0] - p.x, t.p[2] - p.z), h: t.h, over: p.y - t.p[1] })).sort((a, b) => a.off - b.off), wood = trees(o).map((t) => ({ t, off: hypot(t.x - p.x, t.z - p.z) })).sort((a, b) => a.off - b.off);
  const say = (f) => `${f.who}${f.does ? ` (${f.does})` : ''}`, S = G.S, crewed = is(G.men?.group, G.people?.mesh, G.locals?.mesh), onland = is(G.ground()?.group), t = T[0], f = men[0], a = wild[0], q = posts[0], k = wood[0], L = { mesh: chain.map((c) => c.name || c.material?.name || c.type).filter((c) => c !== 'Scene').slice(0, 4).join(' < ') }; let name = '';
  if (t && t.out < 6) near.push(`${t.who}: ${t.name}, ${m(t.out)}`); for (const c of T.slice(1, 5)) if (c.out < 25) near.push(`${c.who}, ${m(c.out)}`); for (const c of men.slice(0, 5)) if (c.off < 12) near.push(`${say(c)}, ${m(c.off)}`); for (const c of wild.slice(0, 3)) if (c.off < 40) near.push(`${say(c)}, ${m(c.off)}`); for (const c of posts.slice(0, 4)) if (c.off < 12) near.push(`${c.kind}${c.of ? ` of ${c.of}` : ''}${c.down ? ', lying' : ''}, ${m(c.off)}`); for (const c of wood.slice(0, 3)) if (c.off < 14) near.push(`${kindOf(c.t)}${size(c.t) ? ` ${m(size(c.t))} high` : ''}, ${m(c.off)}`);
  if (t && t.out < 0.14) near.shift(); const him = f && f.off < 0.62 && f.over > -0.35 && f.over < f.tall + 0.5; if (crewed && f && f.off < 2.5) name = say(f); else if (t && t.out < 0.14 && !onland && !(him && !f.inside && t.out > 0.03)) name = t.her ? `her ${t.name}` : `${t.who}: ${t.name}`; else if (him && !onland && !f.inside) name = say(f); else if (a && !onland && a.off < (a.long || 1.6) * 0.62 && a.over < a.tall + 1.6) name = say(a); else if (is(G.standing?.mesh) || (q && !onland && q.off < 0.4 && q.over < (q.h || 1) + 0.3)) name = q ? `${q.kind}${q.of ? ` of ${q.of}` : ''}${q.down ? ', lying on the ground' : ''}` : 'something beside the road';
  else if (eye && water > -1e8) { let e = null; for (let i = 1; i <= 60 && !e; i++) { const c = i / 60, x = eye.x + (p.x - eye.x) * c, y = eye.y + (p.y - eye.y) * c, z = eye.z + (p.z - eye.z) * c, W = w.waterY(x, z); if (y < W + 0.02 && W > w.height(x, z)) e = { x, y: W, z, deep: W - w.height(x, z) }; } if (e) { name = `water, ${m(e.deep)} deep`; L.at = e; } }
  if (!name) { const g = soil(o, p.x, p.y, p.z); L.ground = g.o; const up = p.y - y0; if (is(G.litter?.group)) name = /leafy/.test(mesh.name) ? 'small plants on the ground' : 'a stone or a branch on the ground'; else if (k && is(G.jungle()?.group) && !is(G.jungle()?.herds?.group) && up > 0.3 && (k.off < 0.35 + 1.4 * (k.t.r || 0.2) || (up > 0.35 * size(k.t) && k.off < 0.5 * size(k.t)))) name = `${kindOf(k.t)}${size(k.t) ? `, ${m(size(k.t))} high` : ''}`; else if (is(G.jungle()?.group)) name = up > 0.4 ? 'leaves' : 'grass and small plants'; else if (is(G.people?.group, G.locals?.group)) name = 'a building or something beside it'; else if (onland || up < 0.12) name = g.name; else name = `something ${m(max(0, up))} over ${g.name}`; }
  const h = trial(o, where(o, p.x, p.z)); if (h) near.push(h.run ? `in “${h.name}”, running` : `${h.off ? `${h.off} m from ` : 'at '}“${h.name}”`); return { name: cap(name), near, ...L };
}
/** The sky: which way and how high. */
export const sky = (v) => ({ name: `The sky, ${round(asin(max(-1, min(1, v.y))) * 180 / PI)}° up, to the ${WINDS[round(((atan2(v.x, -v.z) * 180 / PI + 360) % 360) / 45) % 8]}`, near: [] });

// ---------- the numbers of the moment ----------
const facing = (t) => atan2(t.R[2], t.R[8]);
/** One truck in numbers. */
export function truck(o, t) {
  const w = o.G.world, q = w.locate(t.p[0], t.p[2], {}), yaw = facing(t) - w.at(q.s, 0).yaw; return { kind: t.S.kind, p: some(t.p), q: some(t.q, 5), v: some(t.v), s: r2(q.far ? t.p[0] : q.s), d: r2(q.far ? -t.p[2] : q.d), yaw: r3(atan2(sin(yaw), cos(yaw))), roll: r2(t.rollDeg), pitch: r2(t.pitchDeg) };
}
export function moment(o) {
  const { G, view } = o, S = G.S, T = G.truck, D = S.day || {}, c = G.caravan, H = { ...truck(o, T), om: some(T.om), gear: T.gear, rpm: round(T.rpm), low: T.low, lock: T.lock, dog: T.dog, stalled: T.stalled, steer: r3(T.steer || 0), damage: r2(T.damage), tyres: { let: r2(T.let || 0), flats: T.flats || 0 }, mud: r2(T.mud || 0), dust: r2(T.dust || 0), lights: S.lights, crawl: S.lever, cable: !!T.lineSet, wheels: T.wheel.map((W) => ({ up: r3(W.c[1] - T.p[1]), contact: W.contact, sink: r3(W.sink), slip: r2(W.slip) })) };
  const M = { truck: H, foot: S.mode === 'foot' || S.back === 'foot' ? { x: r2(G.foot.x), y: r2(G.foot.y), z: r2(G.foot.z), yaw: r3(G.foot.yaw), pitch: r3(G.foot.pitch) } : null, clock: { hour: r2(S.hour), shown: r2(D.h ?? S.hour), rain: r2(D.rain || 0), snow: r2(D.snow || 0), wet: r2(G.world.wet || 0), pour: !!S.pour, cloud: r2(S.cloud || 0), damp: r2(S.damp || 0), far: r2(S.far || 0), mode: S.mode, back: S.back || null, free: !!S.free, stage: S.stage, view: S.cam, play: r2(S.play || 0), trial: trial(o, where(o, T.p[0], T.p[2])), score: { ...S.score } } };
  M.convoy = trucks(o).filter((q) => !q.her).map((q) => ({ who: q.who, i: q.i, team: q.team, ...truck(o, q.t), ...(q.i >= 0 && { does: MODES[c.st[q.i * SIZE + F.mode]], from: c.st[q.i * SIZE + F.from], to: c.st[q.i * SIZE + F.to], doors: some(c.rows.subarray(q.i * ROW + 20, q.i * ROW + 23), 2), lamps: c.rows[q.i * ROW + 19] }) })); if (c) M.clock.convoy = { on: c.on, chapter: c.ch?.id, seed: c.seed, clock: r2(c.clock) }; M.clock.view = { cam: S.cam, kind: view.kind }; return M;
}
/** Who is within r metres of a place. */
export const round_ = (o, p, r = 40) => [...folk(o), ...beasts(o)].map((f) => ({ ...f, x: r2(f.x), y: r2(f.y), z: r2(f.z), off: r2(hypot(f.x - p.x, f.z - p.z)) })).filter((f) => f.off < r).sort((a, b) => a.off - b.off).slice(0, 80);

// ---------- a point of the display ----------
const WORDS = { time: 'the clock', cold: 'the thermometer', task: 'the trial at the top', speed: 'her speed', gear: 'the gear', clino: 'the tilt gauge', tilt: 'the tilt gauge', horizon: 'the tilt gauge', say: 'what your co-driver says', prompt: 'what one can do here', brief: 'the card of the trial', radio: 'the radio', rpm: 'the revs', winch: 'the winch', result: 'the slip with the points', side: 'the corner on the right', dayhud: 'the slider for the hour', lead: 'the text about the chapter', fade: 'the black screen', print: 'the photograph' };
/** Whether that element shows something at x, y itself: letters, a picture, a plate behind them. */
function shows(e, x, y) {
  if (/^(IMG|CANVAS|svg|path|circle|line|rect|text|polyline|polygon|KBD|BUTTON|INPUT|SELECT|SUMMARY)$/.test(e.tagName)) return true; const c = getComputedStyle(e), a = c.backgroundColor.match(/[\d.]+/g) || []; if (!/panel/.test(e.className) && ((a.length > 3 ? +a[3] : a.length ? 1 : 0) > 0.12 || c.borderTopWidth !== '0px')) return true;
  for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (x > q.left - 4 && x < q.right + 4 && y > q.top - 3 && y < q.bottom + 3) return true; } return false;
}
const seen = (e) => { let k = 1; for (let q = e; q && q.nodeType === 1; q = q.parentElement) k *= +getComputedStyle(q).opacity; return k; };
/** What of the page's own elements lies at a point of the window, or null. mine: the notes themselves, which do not count. The display lets clicks through to the picture, so for this one question it has to hold them. */
export function display(x, y, mine) {
  const s = document.head.appendChild(document.createElement('style')); s.textContent = '#hud, #hud *, .panel, .panel *, #fade { pointer-events: auto !important; }'; const was = mine.style.pointerEvents; mine.style.pointerEvents = 'none'; let L; try { L = document.elementsFromPoint(x, y); } finally { mine.style.pointerEvents = was; s.remove(); }
  const e = L.find((q) => q.id !== 'view' && q !== document.body && q !== document.documentElement && !mine.contains(q) && !['hud', 'load'].includes(q.id) && shows(q, x, y) && seen(q) > 0.12); if (!e) return null; const ids = []; let word = ''; for (let q = e; q && q !== document.body; q = q.parentElement) if (q.id) { ids.push(q.id); word ||= WORDS[q.id] || ''; }
  let q = e, t = ''; for (; q && q.id !== 'hud' && !/panel/.test(q.className); q = q.parentElement) { t = (q.innerText || q.textContent || q.alt || q.getAttribute?.('aria-label') || q.title || '').replace(/\s+/g, ' ').trim(); if (t.length > 1) break; } const r = e.getBoundingClientRect(); return { el: ids.reverse().map((i) => `#${i}`).join(' ') || e.tagName.toLowerCase(), text: t.slice(0, 200), name: `On the screen: ${word || (t ? '' : ids.at(-1) || e.tagName.toLowerCase())}${t ? `${word ? ', ' : ''}“${t.length > 60 ? `${t.slice(0, 57)}...` : t}”` : ''}`, box: [r.left, r.top, r.width, r.height].map(round) };
}
