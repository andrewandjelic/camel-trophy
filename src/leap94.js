/* The end of the road of 1994. Behind the salt two big flags stand for four days of driving: her own dust closes round her, turns ochre, and when it opens she is on the back of the last dune, at five past seven in the evening, with two red lamps ahead of her. Over the edge, 65 m down, across the beach and into the Pacific: the water is the finish line.
 * The land there is arithmetic, in coast.js (a: metres beyond the edge, b: to the left), and lies four kilometres beyond the salt; how it looks is in coastland.js. This file knows when she is there, who drives ahead of her, how far she has flown, when she is through, and who comes over the ridge behind her.
 *   gate       two blue flags on the salt, right of the line of the lap. They get up once the lap has been driven, or when somebody has been about there for a while and does not want it (opens()). Before that nobody finds himself four days further on by chance
 *   SEA        the trial: forty points for the water, sixty for the flight. No clock. Whoever has done it can have another go: [R] (more, in climb.js)
 *   Leap94     reset(), at(u), tick(h), step(dt), key(), offer() as climb.js asks of all its parts. on: she is at the coast. tints(S.day): the ochre in the air, asked by weather() in main.js
 * That they drove into the sea, and the dune itself, is ASSUMED: the event ended on the beach of Hornitos. */
import { clamp, lerp, smooth, noise as wind } from './world.js'; import * as K from './coast.js'; import { END } from './andes.js'; import { LIE } from './jungle.js'; import { Tug, way } from './tug.js'; import { ROW, SPRINGS, pose, lend } from './rails.js'; import { FLAG } from './caravan.js'; import { KINDS } from './vehicle.js'; import { SOIL } from './mud.js'; import { EACH, carries } from './din.js'; import { Mark } from './mark94.js'; import { both } from './eye.js'; import { sign } from './standing.js'; import { Coastland } from './coastland.js';
/** false: the banner stands on the salt, as it did before, and nothing of all this is loaded. */
export const COAST = true;
const { hypot, abs, sin, cos, min, max, sqrt, atan2 } = Math, HOUR = 19.05, IN = 4 - K.RUN, AGAIN = -84, ROLLS = [7, 11.4], GATE = { s: 340, d: -78, yaw: -0.15, half: 8.2 }, OCHRE = [0.62, 0.43, 0.235], RED = [[0.200, 0.072, 0.034], [0.360, 0.145, 0.070]];      // HOUR: five past seven, the sun four degrees over the sea. IN: where she is set down on the way in, m before the edge; AGAIN: for another go, in line with where she went over the last time. ROLLS: how fast she is already then, m/s: nothing begins with standing about
/** Where the way to the sea begins, for the map and the arrow. */
export const SHOW = { s: GATE.s, d: GATE.d };
/** The page between the salt and the sea: how high they are on each of the four days, drawn while the coast is being built. The first three heights and the last one are known (docs/1994.md), what lies between them is ASSUMED. */
const DAYS = [[0, 3460], [60, 3470], [128, 3700], [168, 3876], [196, 3560], [250, 3290], [300, 3420], [352, 3010], [430, 2380], [505, 1720], [585, 1290], [650, 1010], [705, 1080], [742, 720], [768, 160], [800, 0]], KNOWN = [[8, 74, 'Salar de Arizaro', '3,460 m', 'start'], [168, 2, 'Paso Socompa', '3,876 m', 'middle'], [796, 208, 'Hornitos, the Pacific', '0 m', 'end']];
export function days() {
  const e = document.createElement('div'), y = (h) => 176 - 0.0385 * h, P = DAYS.map(([x, h], i) => [x, y(h) + (i % 3 - 1) * 1.1]), way = P.map(([x, v], i) => { if (!i) return `M${x} ${v.toFixed(1)}`; const [a, b] = P[i - 1], m = (a + x) / 2; return `C${m} ${b.toFixed(1)} ${m} ${v.toFixed(1)} ${x} ${v.toFixed(1)}`; }).join('');
  e.className = 'days'; e.innerHTML = `<b>Four days later</b><svg viewBox="-10 -26 820 232" aria-hidden="true"><path class="land" d="${way}V190H0Z"/><path class="way" pathLength="1" d="${way}"/>${[128, 330, 540, 716].map((x, i) => { const j = DAYS.findIndex(([a]) => a >= x), [a, h] = DAYS[j - 1], [b, k] = DAYS[j], v = y(lerp(h, k, smooth(0, 1, (x - a) / (b - a)))); return `<g class="day" style="animation-delay:${(0.35 + 1.5 * x / 800).toFixed(2)}s"><circle cx="${x}" cy="${v.toFixed(1)}" r="10.5"/><text x="${x}" y="${(v + 4.8).toFixed(1)}">${i + 1}</text></g>`; }).join('')}${KNOWN.map(([x, v, name, high, a]) => `<g class="spot" text-anchor="${a}"><text x="${x}" y="${v}">${name}<tspan dx="7">${high}</tspan></text></g>`).join('')}</svg>`; return e;
}
/** How far each of them can fly, m (the best of many tries in Node, over the higher edge): that is a hundred points. The tank does not fly. */
const BEST = { 110: 7, 90: 10, disco: 10, wildcat: 40 }, FLAT = 80, MID = 4, LINE = K.SHORE + 8;      // MID: how far left of the way the middle of the finish lies: the banner is wide enough for whoever comes straight, the Dutch pass it on the right, and whoever has flown off the horn has 230 m to steer for it or lets it be. LINE: how far beyond the edge the water is as deep as a hand
/** The way under the last banner, as goal() in climb.js makes it for the salt. free: nobody steers or brakes her there, the sea does. */
export const shore = COAST ? { free: true, yaw: K.place(0).yaw, place: (u, v = 0) => { const [x, z] = K.back(LINE + u, MID + v); return { x, z }; }, beyond: (s, d) => { const [a, b] = K.own(s, -d); return [a - LINE, b - MID]; } } : null;

export const SEA = COAST ? { id: 'sea', name: 'Into the sea', from: END, pays: true, clock: false, races: true, hush: true, ready: (C) => C.leap.on, over: (C) => [days(), { until: () => C.leap.land.ready, tone: 'ochre', stays: 2700 }],
  brief: 'The last dune, and under it the Pacific. Foot flat, nose straight, never brake. Between the red flags the edge throws further.',
  stands: (C) => { C.u = C.was = END; C.leap.fresh = true; return K.place(IN); },
  points: (t) => 40 + (t.flat ? FLAT - 40 : 60 * clamp(((t.air || 0) / t.best - 0.5) / 0.5, 0, 1)),
  begin(C) { const T = C.truck; Object.assign(C.S.task, { air: 0, flat: !!T.track, best: BEST[T.S.kind] || BEST.disco }); C.leap.flew = 0; },
  step: (C) => C.leap.runs(C),
  count: (t, c, C) => [C.leap.up > 0.12 ? `${C.leap.far.toFixed(0)} m of air` : t.air > 1 ? `${t.air.toFixed(1)} m of air` : 'Into the sea'],
  tells: (t) => (t.flat ? 'She does not fly. She arrives' : `${t.air.toFixed(t.air < 10 ? 1 : 0)} metres through the air`),
  word: (t) => (t.flat ? '' : t.air >= t.best ? 'The Dutch are jealous.' : t.left ? 'Nearly. Straighter, and foot flat.' : 'The left side throws further.'),
  sets: (C) => C.leap.flags(C.stand) } : null;

/** What many.js reads meanwhile instead of the convoy: these twenty rows, and in everything else the convoy itself (its world, its seed, its light trucks); but nobody is on a trial, nobody leads her, and none of them is one of the big models. */
const stand = (c, rows) => Object.create(c, Object.fromEntries(Object.entries({ on: true, rows, takes: null, many: 0, others: null, guests: new Set(), real: new Map() }).map(([k, value]) => [k, { value, writable: true }])));
/** One of the twenty who come over the ridge behind her: a place a, b, a speed, and its row of numbers for many.js. No physics: it stands on the ground, and flies where that falls away under it (as Tug in tug.js, but once a picture and without a truck of its own). */
class Rower {
  constructor(i, R, S, kind, b, stop, wait) { Object.assign(this, { i, S, kind, b, stop, wait }); this.r = i * ROW; this.sp = new Float64Array(SPRINGS); this.D = new Float64Array(10); this.P = { S, kind, k: 0, a: 0, h: 0 }; }
  start(rows) { this.a = -2.5 - 14 * this.wait; this.v = 14; this.t = 0; this.g = this.nose = null; this.air = false; this.vy = 0; this.roll = 0; this.D.fill(0); this.sp[12] = 1; rows[this.r + 31] = 0; this.honk = 0.15 + 2.5 * this.wait; }
  step(dt, rows) {
    const { S, D, b } = this; if ((this.t += dt) < 0) return; const left = this.stop - this.a, want = this.a < 0 ? 14 : min(18.5, sqrt(max(0, 2 * 2.6 * left))); this.v += clamp(want - this.v, -5 * dt, 2.6 * dt); if (left < 0.1) this.v = 0; this.a += this.v * dt; this.roll += this.v * dt / S.R; if (!this.v && this.still) return; this.still = !this.v;
    const g = K.land(this.a, b), vg = this.g === null ? 0 : clamp((g - this.g) / max(dt, 1e-3), -40, 40), to = -Math.atan((K.land(this.a + 1.5, b) - K.land(this.a - 1.5, b)) / 3); this.g = g; if (this.air) { this.vy -= 9.81 * dt; this.y += this.vy * dt; if (this.y <= g) this.air = false; } else if (this.v > 4 && vg < this.vy - 9.81 * dt) { this.air = true; this.vy -= 9.81 * dt; this.y = g; } if (!this.air) this.vy = vg; this.nose = this.nose === null ? to : this.nose + (to - this.nose) * min(1, dt / (this.air ? 0.45 : 0.10)); D[3] = this.air ? this.y - g : 0; D[4] = this.nose - to;
    const [x, z] = K.back(this.a + S.zR, b), r = this.r; Object.assign(this.P, { x, z, v: this.v, h: HEAD }); pose(this.P, K.height, this.sp, 0, rows, r, dt, D); for (let i = 12; i < 16; i++) rows[r + i] = this.roll; rows[r + 16] = this.v; rows[r + 17] = 800 + 95 * this.v; rows[r + 18] = this.v > 1 ? 0.3 : 0; rows[r + 19] = 1 + (this.v > 1 && left < 40 ? 4 : 0); rows[r + 23] = 0.22; rows[r + 24] = 0.85; rows[r + 25] = 0; rows[r + 26] = 0; rows[r + 31] = FLAG.here;
  }
}
const FLIES = { yaw: 0, up: -0.07, far: 1.8, secs: 0.35 }, HELD = 0.62;
/** Metres of the road, and degrees there: minus twenty before sunrise, minus twelve at the pass, minus six in the cleft where the sun never gets, twenty-four on the salt. On the dune it is thirty-three, in the sea nineteen. ASSUMED. */
const WARM = [[14, -20], [250, -19], [600, -15], [700, -12], [1060, -9], [1745, -6], [1850, -3], [1960, 9], [2200, 18], [2560, 24]];
const HEAD = atan2(K.back(1)[0] - K.back(0)[0], K.back(1)[1] - K.back(0)[1]);      // the way to the sea as a heading: (sin, cos) ahead

export class Leap94 {
  constructor(C) { Object.assign(this, { C, on: false, thick: 0, up: 0, far: 0, was: {}, fleet: null, rows: null, line: null, tug: null, land: null, left: 0 }); this.marks = Object.fromEntries(['bowl', 'sea'].map((id) => [id, new Mark({ scene: C.scene, world: C.world, store: C.store, id, as: id === 'sea' ? 'sea-2' : id })])); if (COAST) this.land = new Coastland({ scene: C.scene, ground: C.ground, renderer: C.renderer, cam: C.cam, world: C.world }); }
  /** The flags with her best metres: below the lip of the bowl (downhill.js says how far) and on the face of the dune. */
  marked(id, far) { const T = this.C.truck, m = this.marks[id], had = m.best || m.next; if (m.flew(T.p[0] - 2.4 * T.R[0], T.p[2] - 2.4 * T.R[6], far, atan2(T.R[2], T.R[8]) + Math.PI) && had) this.C.call(`${far.toFixed(1)} metres through the air, your best so far.`, 2.8); }
  flown() { const { C } = this, T = C.truck; for (const id of ['bowl', 'sea']) { const m = this.marks[id]; m.of(T.S.kind); m.look(C.cam.position, T.p[0], T.p[2]); } }
  /** A new day: whatever of the coast is there goes. */
  reset() { this.hour = undefined; this.open = undefined; this.idle = 0; this.leave(); this.thick = 0; this.said = new Set(); this.gone = 0; this.framed = 0; this.side = 0; this.begun = false; this.edge = 0; this.kick = 0; this.muddy = true; }
  /** She has been set down, behind a black screen: at the coast, or somewhere up on the road again. */
  at() { if (!COAST) return; if (!K.here(this.C.truck.p[0])) this.leave(); else if (!this.on || this.tug.u > -20 || this.fresh) this.enter(); }

  // ---------- the gate on the salt ----------
  /** All that stands there and at the coast and gives way: put up before the game begins (build() in climb.js). */
  flags(st) {
    const g = GATE, c = cos(g.yaw), n = sin(g.yaw), at = (a, e) => [g.s + a * c - e * n, g.d + a * n + e * c]; st.paint('blue', 160, 104, (q, w, h) => { q.fillStyle = '#1d4f91'; q.fillRect(0, 0, w, h); q.strokeStyle = '#f4e9d2'; q.lineWidth = 9; q.lineCap = 'round'; for (const y of [0.34, 0.66]) { q.beginPath(); for (let x = -10; x <= w + 10; x += 4) q[x < 0 ? 'moveTo' : 'lineTo'](x, h * y + 8 * Math.sin(x / 13)); q.stroke(); } }); st.paint('red', 160, 104, (q, w, h) => { q.fillStyle = '#c22a1c'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(60,8,4,.22)'; for (let i = 0; i < 9; i++) q.fillRect(0, h * i / 9, w, 1.5); }); st.paint('coast', 512, 256, (q, w, h) => { sign('', 'and the Pacific')(q, w, h); q.font = '800 78px "Rockwell","Superclarendon",Georgia,serif'; q.fillText('ANTOFAGASTA', w / 2, h * 0.40, w - 56); });
    for (const e of [1, -1]) { const [s, d] = at(0, e * g.half); st.flag(s, d, { h: 5.2, yaw: g.yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2), size: 2.8, tone: 'blue', r: 0.6, of: 'gate' }); } { const [s, d] = at(-1.5, -g.half - 2.2); st.board('coast', s, d, { yaw: g.yaw - Math.PI / 2 + 0.3, size: 1.7, of: 'gate' }); }
    const [m, w] = K.HORN; for (const e of [1, -1]) { const p = K.place(-1.6, m + e * (w + 0.4)); st.flag(p.s, p.d, { h: 3.4, yaw: p.yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2), size: 2.2, tone: 'red', of: 'sea' }); }
    const G = shore, [l, r] = [10.5, -10.5].map((v) => G.place(-33, v)); st.banner('YOU MADE IT', [l.x, l.z], [r.x, r.z]); for (const e of [1, -1]) for (const [u, v] of [[-38, 12.3], [-28, 12.3]]) { const p = G.place(u, e * v); st.flag(p.x, -p.z, { h: 4.2, yaw: G.yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2), size: 2.2, tone: 1, of: 'goal' }); }
  }
  /** How cold it is where she is, for the plate beside the clock. A thermometer takes its time. */
  warmth() { const { C } = this, L = WARM, u = C.u; let to; if (this.on) { const [a] = K.own(C.truck.p[0], C.truck.p[2]); to = lerp(33, 19, smooth(K.FOOT + 20, K.SHORE + 14, a)); } else { let i = 1; while (i < L.length - 1 && L[i][0] < u) i++; to = lerp(L[i - 1][1], L[i][1], clamp((u - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), 0, 1)); const h = C.S.hour, night = Math.max(smooth(18.6, 21.5, h), 1 - smooth(5.5, 9, h)); to = Math.max(Math.min(to, -24), to - 17 * night); } this.warm = this.warm === undefined || abs(to - this.warm) > 25 ? to : this.warm + (to - this.warm) * 0.05; const t = Math.round(this.warm); return `${t < 0 ? '\u2212' : ''}${abs(t)} °C`; }
  /** Whether the two blue flags stand. While the lap is being driven they do not: they are only thirty metres beside its first gate. */
  opens(dt) {
    const { C } = this, { S, truck: T } = C, all = 'salt' in S.score || 'sea' in S.score, out = !this.on && T.p[0] < 540 && -T.p[2] < 44; if (out && !all && !C.run && S.mode === 'drive') this.idle += dt; const long = this.idle > 80, open = (all || long) && C.run?.q.id !== 'salt'; if (open === this.open) return; const first = this.open === false && long && !all && !S.said.has('nolap'); this.open = open; this.side = 0; C.stand.stow('gate', !open); if (first) { S.said.add('nolap'); C.say('No lap today? Then between the blue flags, that way lies the sea.', 5); }
  }
  /** How far she is before the gate, m, and how far to the left of its middle. */
  gate() { const g = GATE, c = cos(g.yaw), n = sin(g.yaw), T = this.C.truck, x = T.p[0] - g.s, y = -T.p[2] - g.d; return [-(x * c + y * n), y * c - x * n]; }
  /** She is on her way through them, less than eight seconds off: then the picture goes, and nobody on the radio begins a sentence any more (main.js). */
  get dims() { if (this.on || !COAST || this.C.run || !this.open) return false; if (this.gone) return true; const [a, b] = this.gate(), g = GATE, c = cos(g.yaw), n = sin(g.yaw), v = this.C.truck.v, u = v[0] * c - v[2] * n; return a > 0 && a < 8 * u && abs(b - a / u * (v[2] * c + v[0] * n)) < g.half + 2; }
  /** Through the big flags: the dust closes, and four days later it opens again. */
  crosses() { const { C } = this; if (this.gone) return; this.gone = 1e-6; C.run = C.again = C.due = null; C.S.task = null; }
  travels(dt) {
    const { C } = this; this.gone += dt; this.thick = max(this.thick, smooth(0, 0.95, this.gone)); this.clouds(dt, 1); if (this.gone < 0.85 || C.S.mode !== 'drive') return; this.gone = 0; C.cut(() => { C.wipe?.(); C.put(SEA.stands(C)); C.at(C.u); C.show = SEA; }, days(), 'drive', SEA.over(C)[1]);
  }
  /** Her own dust, thicker than it ever was: rolls of it from behind and from both sides. */
  clouds(dt, k) { const { C } = this, T = C.truck, D = C.dust, R = Math.random, y = C.world.height(T.p[0], T.p[2]); if (!D) return; this.puffs = min(6, (this.puffs || 0) + 150 * k * dt); while (this.puffs >= 1) { this.puffs--; const a = (R() - 0.5) * 9, b = 5 + 9 * R() - 11 * this.thick * R(), x = T.p[0] + T.R[2] * -b + T.R[0] * a, z = T.p[2] + T.R[8] * -b + T.R[6] * a; D.add(x, y + 0.3 + 1.6 * R(), z, 0.9 * T.v[0] + 2 * (R() - 0.5), 0.4 + R(), 0.9 * T.v[2] + 2 * (R() - 0.5), 2.2, OCHRE, 0.8, y, 1.3 + R(), 4.5); } }
  /** The haze closes and goes ochre: called by weather() in main.js with the light of the hour, once before the sky has given the haze its colour, and once after that (tone). */
  tints(D, tone = false) { const k = this.thick; if (k <= 0) return; const q = k * k; if (!tone) { D.d = lerp(D.d, 0.21, q); D.haze = lerp(D.haze ?? 0, 1, q); D.veil = lerp(D.veil ?? 0, 1, smooth(0.1, 0.7, k)); return; } const l = clamp(0.30 + 0.045 * D.I + 0.35 * D.A, 0.3, 1.05), m = smooth(0.05, 0.6, k); D.fog = D.fog.map((v, i) => lerp(v, OCHRE[i] * l, m)); }

  // ---------- at the coast ----------
  enter() {
    const { C } = this, { S } = C, [ned, model] = C.dutch(); if (!this.on) { this.hour = S.hour; this.held = C.holds; } this.on = true; S.hour = HOUR; C.holds = true; LIE.x = 0; S.pour = false; S.weather.clear(); this.land.show(true); C.ground.away?.(true); C.veil(true); C.lead.give(); this.fresh = false; const [a0, b0] = K.own(C.truck.p[0], C.truck.p[2]);
    const line = way(Array.from({ length: 2 * (K.SHORE + 230) }, (_, i) => { const a = -150 + i / 2, p = K.place(a, lerp(b0, -9, smooth(60, 250, a))); return [p.s, p.d]; }), -150), N = this.tug = new Tug(C.world, line, ned, K.height); N.flies = true; ned.still = false; ned.engineOn = true; ned.rpm = 800; ned.input.hand = 0; N.put(a0 + 18.4, 0); model.update(ned, 0); this.lit = null; this.lamps(1);
    this.was = {}; this.begun = false; this.flew = this.up = this.far = this.deep = 0; this.from = null; this.over = false; this.kick ||= ROLLS[0]; this.time = 0; this.wetT = 0; this.breath = 0; this.pace = 1; this.high = 0; this.hull = C.truck.damage + 3; this.told = {}; this.lens = null; this.red(0.40, 0.70); this.off(); this.thick = 0.75; if (!this.land.ready && S.mode !== 'cut') C.cut(() => {}, days(), 'drive', { ...SEA.over(C)[1], now: true });      // a day that goes on here: nobody has built the coast yet
  }
  leave() {
    if (!this.on) return; const { C } = this, { S } = C; this.on = false; this.off(); this.land.show(false); C.ground.away?.(false); C.veil(false); C.holds = false; S.hour = this.hour ?? S.hour; this.tug = null; this.thick = 0; if (!C.lead.mode) C.park();
  }
  /** They have come from Paraguay, and its red mud is on all of them, from the first second in the snow to the sea, which takes it off again (mud.js: a new coat has the colours of SOIL). dust: what lies over it; at the coast four days of it, and no snow any more. */
  red(mud, dust) { const { C } = this, was = SOIL.map((q) => q.value.toArray()); RED.forEach((c, i) => SOIL[i].value.fromArray(c)); for (const [t, m] of [[C.truck, C.model()], C.dutch(), ...C.mates().map((c) => [c.t, c])]) { t.mud = mud; t.dust = dust; t.fresh = 0; if (m.coat) m.coat.fill(t); } was.forEach((c, i) => SOIL[i].value.fromArray(c)); }
  lamps(on, brake = false) { const k = `${on}${brake}`; if (k === this.lit) return; this.lit = k; this.C.dutch()[1].lights(on, brake); }
  /** Another go: she is before the edge again, and rolls already, and the Dutch in front of her. */
  again() { this.kick = ROLLS[1]; this.fresh = true; this.C.radio(null); return K.place(AGAIN, clamp(this.edge ?? 0, -45, 45)); }
  /** Every step of the physics, before hers. */
  tick(h) {
    if (!this.on) return; const { C } = this, T = C.truck, W = C.world; if (!K.here(T.p[0])) return; if (C.S.mode !== 'cut') { K.hands(T, W); this.deep = K.sea(T, this.was); if (T.track) T.damage = min(T.damage, this.hull); } const N = this.tug, [a, b] = K.own(T.p[0], T.p[2]); if (a < 0) this.edge = b;
    if (N) { const u = N.u, gap = u - a; let want, quick; if (u < -34 && !this.over) { want = clamp(max(T.speed, 0) + 0.9 * (18.4 - gap), 0, 27); if (C.S.mode === 'cut') want = 0; quick = 4.5; this.brakes = want < N.v - 0.6; } else { this.over = true; want = u < 0 ? max(14.5, T.speed + 1.5) : u < K.SHORE - 4 ? max(34, min(47, T.speed + 1.5)) : u < K.SHORE + 34 ? 13 * (1 - (u - K.SHORE) / 36) : 0; quick = u < 0 ? 2.6 : u < K.FOOT ? (T.speed > 32 ? 6 : 3.6) : T.speed > 34 && u < K.SHORE - 4 ? 6 : 1; this.brakes = false; } N.step(h, { want, quick }); if (u > K.SHORE && N.v > 1) N.v -= min(12, 0.02 * N.v * N.v + 2) * h; }
    const up = !T.track && !T.wheel.some((w) => w.contact); if (up) { this.from ||= [...T.p]; this.up += h; this.far = hypot(T.p[0] - this.from[0], T.p[1] - this.from[1], T.p[2] - this.from[2]); } else { if (this.up > 0.25) { this.lands = this.far; if (this.far > this.flew) { this.flew = this.far; this.marked('sea', this.far); } } if (this.took) { this.took = false; this.sent = this.far; } this.from = null; this.up = 0; } if (up && !this.took && this.up > 0.2) { this.took = true; this.snaps(K.height); }
  }
  /** The moment in which nothing is under her wheels any more, as somebody sees it who stands below her, a little to one side, with a long lens. He takes it now; one sees it when she is down again. */
  snaps(height, e = 1) { const T = this.C.truck, v = hypot(T.v[0], T.v[2]) || 1, c = T.v[0] / v, s = T.v[2] / v, x = T.p[0] + 15 * c - 7.5 * e * s, z = T.p[2] + 15 * s + 7.5 * e * c, y = min(T.p[1] - 0.4, height(x, z) + 1.3), at = [T.p[0] + 0.3 * c, T.p[1] + 0.15, T.p[2] + 0.3 * s]; this.C.S.shot = { p: [x, max(y, height(x, z) + 0.7), z], at, fov: 2 * atan2(3.1, hypot(x - at[0], y - at[1], z - at[2])) * 180 / Math.PI }; }
  /** Once a picture, whatever goes on. */
  step(dt) {
    this.flown(); if (!COAST) return; if (this.sent) { const m = this.sent; this.sent = 0; if (m > this.framed && this.C.album.develop('The last dune', `${m.toFixed(0)} metres through the air, Hornitos, April 1994`, true)) this.framed = m; else this.C.album.drop(); } if (this.on && this.C.S.mode === 'end') this.C.S.hour = min(21.5, this.C.S.hour + 0.03 * dt);      // on the last page the sun goes down over the sea, the stars come out, and the lamps on the beach are all the light there is
    const { C } = this, { S, truck: T } = C; this.builds(); if (this.muddy && !T.mended) { this.muddy = false; this.red(0.34, 0.35); } if (!this.on) { this.nears(dt); return; } this.thick = max(0, this.thick - dt / 1.9); const N = this.tug, [ned, model] = C.dutch(); N.look(dt); this.lamps(1, this.brakes); for (const W of ned.wheel) C.world.ground(W.c[0], W.c[2], W.c[1] - ned.S.R, W.g); if (dt > 0 && !N.air && N.u < K.SHORE) C.dust?.truck(ned, dt, 1, 0); model.root.visible = true; this.fleets(dt);
    if (this.lands) { C.noise('land', clamp(this.lands / 9, 0.35, 1), null); this.lands = 0; } this.breathes(dt); if (this.up > 0.08 && S.mode === 'drive' && !T.track) S.wish = FLIES;      // in the air the eye lets go of her a little, or nobody would see how high she is
    if (S.mode !== 'drive') return; if (this.kick) { this.rolls(this.kick); this.kick = 0; } const was = this.time, at = (t) => was < t && this.time >= t, once = (id, fn) => { if (!this.said.has(id)) { this.said.add(id); fn(); } }; this.time += dt;      // what is said there, each only the first time
    if (at(0.9)) once('way', () => C.radio('ned-way')); if (at(5.2)) once('again', () => C.say('After the lamps. Again.', 3)); if (N.air && !this.told.bye) { this.told.bye = 1; once('bye', () => C.radio('ned-bye')); this.honk(ned, 0.8, 1, 0.9); } if (N.u > K.SHORE + 20 && !this.told.wet) { this.told.wet = 1; if (this.wetT) this.honk(ned, 0.8, 1, 0.4); else once('wet', () => C.radio('ned-wet')); } if (this.wetT && (this.wetT += dt) > 2.6) once('land', () => C.say('No more land.', 3.5)); if (this.wetT > 9) once('mud', () => C.say('There goes Paraguay.', 3.5));
  }
  /** The first time she flies there, time holds its breath with those inside: from the moment nothing is under her wheels any more until a moment before she comes down, so that the blow has its full weight. On 29 December 2026 the leap was made smaller and this was gone for an hour; the owner: "I liked the slow motion!" Now the flight is short, so it begins with the first instant and ends a tenth of a second before the sand; and it never holds more than HELD seconds of a flight, or the Bowler would hang there for three. pace: how fast time goes, for main.js. */
  breathes(dt) {
    const T = this.C.truck, first = !this.said.has('flew'), h = T.p[1] - T.S.cg - K.height(T.p[0], T.p[2]), falls = dt > 0 ? (this.high - h) / dt : 0; this.high = h; const holds = first && !T.track && this.up > 0.02 && this.up < HELD && !(falls > 0.5 && h / falls < 0.10); if (first && !this.up && this.flew > 3) this.said.add('flew'); this.breath += ((holds ? 1 : 0) - this.breath) * (1 - Math.exp(-dt / this.pace * (holds ? 15 : 12))); if (this.breath < 0.004) this.breath = 0; this.pace = lerp(1, 0.38, this.breath);
  }
  /** She rolls already, in second gear: whoever wants it once more does not want to start all over again. */
  rolls(v) { const T = this.C.truck; if (T.track) return; for (let k = 0; k < 3; k++) T.v[k] = T.R[[2, 5, 8][k]] * v; for (const w of T.wheel) w.om = v / T.S.R; T.gear = T.wantGear = 2; T.shiftT = 0; T.rpm = 1900; T.input.hand = 0; this.C.S.held = 0; T.still = false; T.puts = (T.puts || 0) + 1; this.tug.v = v; }      // puts: she was put there and not driven, or the jerk would throw all her luggage off (loose.js)
  /** On the salt: the gate, and what your co-driver says to it. */
  nears(dt) { const { C } = this, { S } = C; if (this.gone) return this.travels(dt); this.opens(dt); this.thick = max(0, this.thick - 0.6 * dt); if (this.points > 0 && S.mode === 'drive' && !C.run) { this.points -= dt; const x = GATE.s, z = -GATE.d; S.wish = both(this.look ||= {}, C.truck, atan2(C.truck.R[2], C.truck.R[8]), [x, C.world.height(x, z) + 5, z], { beside: 0.20, up: 0.02, far: 1.4, share: 0.4, secs: 1.2 }); } else if (this.look) this.look.side = 0; if (!this.open || C.truck.p[0] > 520 || C.truck.p[0] < 120 || S.mode !== 'drive' || C.run) { this.side = 0; return; } const [a, b] = this.gate(), was = this.side; this.side = a; if (a > 0 && a < 34 && abs(b) < GATE.half && C.truck.speed > 4) this.thick = max(this.thick, 0.42 * smooth(34, 0, a)); if (was > 0 && a <= 0 && was - a < 3 && abs(b) < GATE.half + 0.5) this.crosses(); }
  /** It is made while she is in the cleft, a piece with each picture; and while the screen is dark as fast as it goes. */
  builds() { const L = this.land; if (!L || L.ready) return; const { S, u } = this.C, hurry = this.on || (S.mode === 'cut' && this.C.show === SEA); if (!hurry && !(u > 1745 && (S.mode === 'drive' || S.mode === 'foot'))) return; const t0 = performance.now(); this.work ||= L.raise(); do if (this.work.next().done) { this.work = null; L.ready = true; break; } while (hurry && performance.now() - t0 < 26); }

  // ---------- the trial ----------
  /** From main.js by way of climb.js, once a picture while she drives: whether it has begun, and when she is through. */
  runs(C) {
    const T = C.truck, t = C.S.task, [a] = K.own(T.p[0], T.p[2]), say = (id, fn) => { if (!this.told[id]) { this.told[id] = 1; fn(); } }; t.air = max(this.flew, this.up > 0.25 ? this.far : 0); t.left = abs(this.edge - K.HORN[0]) < K.HORN[1]; if (this.tug.u > 9) say('gone', () => { if (a < -2) C.call('This time we follow.', 2.2); });      // said while she is still up there
    if (T.input.brake > 0.2 && a > -46 && a < K.SHORE - 30) say('brake', () => C.call('Off the brake! Let her run!', 2.4));
    const deep = K.SEA - (T.track ? T.p[1] - 0.9 : min(T.wheel[0].c[1], T.wheel[1].c[1]) - T.S.R); if ((a > K.SHORE - 2 && deep > 0.10) || a > LINE + 6) { this.wet(); return 'over'; } return 0;
  }
  /** Before the trial: it begins as soon as she rolls. */
  begins() { const { C } = this, T = C.truck; if (this.begun || C.run || C.S.mode !== 'drive' || abs(T.speed) < 0.4 || C.show) return; const [a] = K.own(T.p[0], T.p[2]); if (a > -6) return; this.begun = true; C.begin(SEA); }
  /** Her front wheels are in the Pacific. What one sees and hears of the water is made by splash.js, as everywhere. */
  wet() { this.calls(); if (this.tug.u > K.SHORE) this.honk(this.tug.T, 0.9); this.wetT = 1e-6; }
  honk(T, a = 0.8, n = 1, long = 0.5) { const p = T.p; this.C.noise('honk', a, [p[0], p[1] + 0.4, p[2]], { n, long, far: hypot(p[0] - this.C.cam.position.x, p[2] - this.C.cam.position.z) }); }

  // ---------- the film ----------
  /** Where she will come to a stand, by what the sea takes from her (sea() in coast.js): there the camera waits, a truck's length further out. */
  rest() { const T = this.C.truck; let [a, b] = K.own(T.p[0], T.p[2]), v = hypot(T.v[0], T.v[2]); const [p, q] = K.own(T.p[0] + T.v[0], T.p[2] + T.v[2]), l = v || 1, x = (p - a) / l, y = (q - b) / l; for (let i = 0; i < 400 && v > 0.4; i++) { v -= min(17, 0.04 * v * v + 0.5 * v) * smooth(0, 0.35, (a - K.SHORE) / K.BED) * 0.05; a += x * v * 0.05; b += y * v * 0.05; } return [a, b]; }
  /** The finish, from out in the sea: she comes straight at the lens in her own spray, and high behind her the others come over the ridge. A long lens at first, or the dune would be far away and they would be dots; it opens as she comes nearer. Returns how wide it is. The same picture stays behind the last page. */
  film(cam) {
    const { C } = this, T = C.truck, y = max(K.SEA, C.world.height(cam.position.x, cam.position.z)); if (!this.lens) { const [a, b] = this.rest(); this.lens = [a + 10.5, b + 3.4]; } const [a] = K.own(T.p[0], T.p[2]); this.lens[0] = max(this.lens[0], a + 8.5); const [x, z] = K.back(...this.lens), D = hypot(T.p[0] - x, T.p[2] - z); cam.position.set(x, max(y, K.SEA) + 1.25, z);
    const far = smooth(9, 60, D); cam.lookAt(T.p[0], lerp(T.p[1] + 0.75, K.SEA + 1.2 + D * 0.085, far), T.p[2]); return lerp(46, 19, far);
  }

  // ---------- the twenty behind her ----------
  /** They have waited out of sight behind the crest, and come over it one after the other as soon as she is in the water: in the slow motion of the film that takes some three seconds. */
  calls() { const { C } = this; if (this.rowing || !C.many?.()) return; this.rowing = true; const M = C.many(), R = C.caravan().rows; this.rows ||= Float32Array.from(R); this.rows.set(R); this.fleet ||= Array.from({ length: 20 }, (_, i) => { const kind = R[i * ROW + 27] ? 'disco' : '110', slot = i < 7 ? -84 + 8.6 * i : -16 + 8.1 * (i - 7), dice = 0.5 + 0.5 * wind(i * 1.7, 5.2); return new Rower(i, R, KINDS[kind], kind, slot, K.SHORE - 62 + 17 * (0.5 + 0.5 * wind(i * 2.3, 9.1)) - (abs(slot - 8) < 14 ? 16 : 0), 0.04 + 0.62 * dice); }); for (let i = 0; i < M.n; i++) this.rows[i * ROW + 31] = 0; for (const q of this.fleet) q.start(this.rows); M.c = this.host = stand(C.caravan(), this.rows); }
  off() { if (!this.rowing) return; this.rowing = false; const { C } = this, M = C.many(), O = C.truck.others, base = C.caravan().base; M.c = C.caravan(); if (O.length > base) O.length = base; }
  fleets(dt) {
    if (!this.rowing || !(dt > 0)) return; const { C, rows } = this, T = C.truck, near = []; for (const q of this.fleet) { q.step(dt, rows); if (q.t > 0 && q.honk > 0 && (q.honk -= dt) <= 0) { q.honk = 1.6 + 5 * Math.random(); q.blown = (q.blown || 0) + 1; if (q.blown < 5) C.noise('honk', 0.75, [rows[q.r], rows[q.r + 1] + 0.4, rows[q.r + 2]], { n: q.i % 3, long: 0.2 + 0.7 * Math.random(), far: hypot(rows[q.r] - C.cam.position.x, rows[q.r + 2] - C.cam.position.z) }); else q.honk = 0; } const d = hypot(rows[q.r] - T.p[0], rows[q.r + 2] - T.p[2]); if (d < 14 && q.t > 0) near.push([d, q]); }
    const O = T.others, K_ = C.caravan(), base = K_.base; O.length = min(O.length, base); near.sort((p, q) => p[0] - q[0]); for (const [, q] of near.slice(0, 5)) O.push(lend(K_.light[q.i], rows, q.r, 0) || K_.light[q.i]);      // what is near enough to run into stands there as a truck
  }
  /** What the ear gets of them (voices/column.js): the engine of the Dutch, and those of the twenty. The convoy itself is not there now, so its numbers are free (din.js: EACH for each truck, the two behind them for real ones). */
  hear(p, ear) {
    const n = this.C.caravan()?.n; if (!n) return; const A = this.ears ||= new Float32Array((n + 2) * EACH), slow = p.slow ?? 1, inside = ear.cab ? 0.62 : ear.foot ? 1 : 0.8; A.fill(0); const put = (i, x, y, z, rpm, load, v, wade) => { const dx = x - ear.x, dy = y - ear.y, dz = z - ear.z, d = max(1.2, hypot(dx, dy, dz)), g = carries(d) * inside, o = i * EACH; if (g < 0.03) return; A[o] = g; A[o + 1] = clamp((dx * ear.rx + dz * ear.rz) / d, -1, 1) * 0.8; A[o + 2] = d; A[o + 3] = rpm * slow; A[o + 4] = load; A[o + 5] = abs(v) * slow; A[o + 7] = 0.3; A[o + 8] = wade; };
    const N = this.tug, t = N.T; put(n, ...t.p, 800 + 85 * abs(N.v), N.u < 0 ? 0.75 : 0.3, N.v, N.u > K.SHORE ? 0.5 : 0); if (this.rowing) for (const q of this.fleet) { const R = this.rows, r = q.r; if (R[r + 31]) put(q.i, R[r], R[r + 1], R[r + 2], R[r + 17], R[r + 18], q.v, 0); } p.convoy = A;
  }
  key() { return false; } offer() { return null; }
}
