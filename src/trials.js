/* What there is to do in the Tanzania of 1991, and the rules of its day. First nine trials on the plain, in whatever order one likes; then through the gate, and on the road to Burundi the others, one after the other: each of those is a file of its own in road/. The day ends under the banner on the beach. main.js keeps time and points as on the trail (S.task, S.score);
 * what begins where, what one sees of it on the ground, on the map and on the screen is in here.
 * A trial that is driven is a course: a line with a beginning and an end. The clock starts as she crosses the one and stops as she crosses the other.
 * Free roam (S.free): everything is open, in any order, there is no day that ends, and hour and rain are up to whoever plays.
 *
 * What a trial of the road may have: id, name, brief, hint (what helps whoever is stuck), par and star (seconds for full points, and for the star), legs: [[way, from, to]] in metres, wide: m to either side that still belong to it (24 without it), again: the metre, or several, where [R] sets her down to try again;
 * make(G) once while the game loads, reset(G, again) at every start and before another try, step(dt, u, v, G) for every picture while she is within 90 m of it (u along the way, v to its left), tick(h, G) for every step of the physics while it runs, order(code, G) takes a key for itself and returns true, offer(G) for the prompt: [[key, text]], points(t) and shines(t) instead of par and star, none(t): what is said when there is no star for it, off: what is said when she leaves the course, instead of [R], then: [id, what comes before the next trial and is told with the points, so that the line id in SAY (savannah.js) can stay away]. G.stand puts up what gives way when she touches it: flags, boards, canes, posts (standing.js). from, until, far: the metre of the road where one turns off to it, the one from which on it is left out, and from how far off its card comes up. todo: not built yet. G is what the constructor makes of what main.js hands over. */
import * as THREE from 'three';
import { clamp, HALF } from './world.js'; import { PART, HEAP, BANK, posts, MOUNDS } from './savannah.js'; import { sign as painted } from './standing.js'; import { PAN, SILL } from './slow91.js'; import { GOAL, hold } from './road/plan.js'; import * as day from './road/day.js'; import * as end from './road/end.js'; import { netFor, sight, turned } from './guide.js'; import { signposts, pictures } from './signs.js';
import third from './road/third.js'; import ford from './road/river.js'; import roof from './road/roof.js'; import ramps from './road/ramps.js'; import wall from './road/wall.js'; import red from './road/red.js'; import lap from './road/lap.js';
import { Squall } from './squall.js'; import { PACE } from './hours.js';
/** id, number, name; legs: pieces of ways, from and to in metres of them, or gates: [s, d] of the middle of each; past: what has to be driven over on the way, [metres of it, half its width, what it is]; par: seconds for full points. */
export const TRIALS = [
  { id: 'rain', n: 1, name: 'Race the rain', legs: [['flat', 15, 116]], par: 24, brief: 'A hundred metres of black cotton soil, and here comes the rain. At first the soil is soap, a little later it is glue. Go at once, keep her rolling, and do not stop.' },
  { id: 'task', n: 2, name: 'The palm flat', legs: [['task', 64, 172]], past: [[HEAP.u, 3.4, 'the trunks'], [BANK.u, 3.5, 'the bank']], par: 12, brief: 'A special task against the clock. Over the heap of palm trunks, then up the bank and off it between the posts. Keep her straight in the air.' },
  { id: 'rescue', n: 3, name: 'Team spirit', at: [137, 45], par: 70, brief: 'The Dutch have rolled. Stop two lengths from them, on the side their wheels point to. Press [Q], and your co-driver takes the cable over. Then pull steadily with [T].' },
  { id: 'river', n: 4, name: 'The dry river', legs: [['road', 228, 314]], par: 17, far: 32, brief: 'Sixty metres of deep sand, and no run-up carries you over on hard tyres. Stop before the flags, and [U] lets some air out. The clock starts at the flags; then keep her rolling.', tank: 'Sixty metres of deep sand. Your belts carry you over it: keep her rolling, and straight up the far bank.' },
  { id: 'rock', n: 5, name: 'The rock', legs: [['slab', 6, 68], ['back', 1, 48]], par: 34, brief: 'Bare granite, up one side and down the other. Stop and press [L] for low range, then slowly. She grips better than you think.', tank: 'Bare granite, up one side and down the other. Slowly: your belts grip better than you think.' },
  { id: 'slalom', n: 6, name: 'The slalom', gates: [[392, -28], [399, -41], [391, -54], [403, -66], [418, -61], [431, -50], [441, -40], [439, -28.5], [427, -25], [413, -28]], par: 28, brief: 'Ten gates across the open plain, and back to where you began. Every pole you touch costs ten points, and so does every gate you miss.' },
  { id: 'photo', n: 7, name: 'The photographer', par: 1, brief: 'Four pictures are wanted: zebra, wildebeest, impala and giraffe. Roll up slowly, stop within forty metres, and wait. Whoever hurries only sees them from behind.' },
  { id: 'pan', n: 8, name: 'The waterhole', legs: [['pan', ...PAN.course]], par: 35, slow: 15, brief: 'Elephants have dug for water here, and the sun has baked it: holes and heaps, left and right in turn. Low range, diff lock ([K]) and a steady walk. Faster than 15 km/h costs ten points every time.', tank: 'Elephants have dug for water here, and the sun has baked it: holes and heaps, left and right in turn. Your belts bridge most of it. Slowly: faster than 15 km/h costs ten points every time.' },
  { id: 'step', n: 9, name: 'The step', legs: [['sill', ...SILL.course]], past: [[SILL.at, 4.9, 'the step']], par: 130, brief: 'A sill of rock, one metre high. No truck drives up that, so stop before it: [Q] sends the cable to the tree above, [T] winds her up. Driving round it costs thirty points.' },
  ...[third, ford, roof, ramps, wall, red, lap].map((q, i) => Object.assign(q, { n: 10 + i, road: true })),
];
const LAP = lap, NAMES = ['Zebras', 'Giraffes', 'Wildebeest', 'Impala'], LANE = 2.1, GATE = 463, FIELD = TRIALS.filter((q) => !q.road), ROAD = TRIALS.filter((q) => q.road && !q.todo), KEEP = 'ct-91-day', BEST = 'ct-best-91-day-2', KM = 1658, WIDE = 24;      // LANE: half a gate of the slalom, m. GATE: where the road to Burundi begins. FIELD: those on the plain, ROAD: those on the road that are built. KEEP: under what name the browser remembers a day that is not over yet, BEST: the best one. KM: from Dar es Salaam to Bujumbura

export class Trials {
  /** S, world, truck, ned, foot, scene, shiny, chart, sun, cam, renderer, rt, store, make: as in main.js. stand: what puts up flags, boards and poles, and lets them fall (standing.js). herds: () => the animals. go: what main.js does for it: { say, chat, brief, busy, noise, cut, job, lamp, points (what a task is worth), done (S.task is over: adds up and says so), leave (the day is over), clear (it stops raining), soak (so much rain is in the ground), set (puts her down somewhere), wait (which truck of the convoy waits where, or null: it is at home), click }. */
  constructor(o) {
    Object.assign(this, o); const w = this.world, L = w.lines, g = this.go; this.T = { value: 0 }; this.S.score ||= {}; this.S.star ||= {}; this.group = new THREE.Group();
    for (const q of TRIALS) if (q.legs || q.gates) { const P = q.legs ? q.legs.flatMap(([n, a, b]) => { const T = L[n], R = []; for (let u = a; u <= b; u += 0.5) { const k = Math.round(u / T.step), i = T.closed ? ((k % T.n) + T.n) % T.n : clamp(k, 0, T.n); R.push([T.S[i], T.D[i]]); } return R; }) : curve(q.gates); q.P = P; q.at = P[0]; }
    this.road = L.road; this.west = L.west; this.end0 = L.west.len - GOAL; this.goal = this.spot(this.end0); this.G = { S: this.S, world: w, truck: this.truck, ned: this.ned, convoy: this.convoy, scene: this.scene, group: this.group, stand: this.stand, shiny: this.shiny, sun: this.sun, T: this.T, cam: this.cam, renderer: this.renderer, rt: this.rt, store: this.store, make: this.make, say: g.say, noise: g.noise, cut: g.cut, job: g.job, lamp: g.lamp, place: (u, v = 0) => this.spot(u, v) };
    this.day = new day.Day(ROAD, this.end0); this.squall = new Squall(this, TRIALS[0]);
    { const bushes = [...MOUNDS.map(([s, d, r]) => ({ s, d, r: 1.2 * r })), ...(this.trees?.() || []).filter((t) => t.kind === 3 && t.w > 0.7 && t.x > 0 && t.x < w.len && Math.abs(t.z) < HALF).map((t) => ({ s: t.x, d: -t.z, r: 0.5 * t.w }))]; this.guide = netFor(w, TRIALS, bushes); }      // which way to go: guide.js
    for (const q of TRIALS) if (q.P) q.room = q.P.map(([s, d], i) => { const [u, v] = this.dir(q, i); return Math.min(q.gates ? 1.2 : 2, this.guide.room(s, d, Math.atan2(v, u))); });      // how far the arrow may lead her off the line of a course
    const goal = (q, at, a, half) => Object.assign(q, { aim: this.guide.goal({ at, a, half }) }), lies = (T, s) => { const i = T.S.findIndex((v) => v >= s); return [[T.S[i], T.D[i]], Math.atan2(T.TD[i], T.TS[i])]; }; for (const q of TRIALS) if (q.P) { const [u, v] = this.dir(q, 0); goal(q, q.at, Math.atan2(v, u), q.road ? q.wide || WIDE : 3.6); } else if (q.at) goal(q, q.at, 0.09, 4);      // 0.09: towards the Dutch
    this.gate = goal({ n: 0, name: 'The gate to Burundi' }, ...lies(L.road, GATE), 4); const b = this.spot(this.end0); this.beach = goal({ n: 0, name: 'The banner on the beach' }, [b.s, b.d], b.yaw, 4.6);
    this.u = this.v = 0; this.near = 1e9; for (const q of ROAD) q.make?.(this.G); this.build(); this.page(); this.reset();
  }
  /** Everything as at dawn. from: a day that was kept (kept()); then she carries on behind the last trial she has done, or before the last lap (lap), and it returns where that is. */
  reset(from) {
    const { S } = this; this.run = this.start = this.lost = this.off = null;      // off: the course she has just left. Where it ends at its own beginning, it does not begin again at once
    this.was = {}; this.shot = new Set(); this.hold = this.tip = this.stay = this.far = this.deep = this.look = 0; this.near = 1e9; this.u = this.v = 0; this.gone = this.warned = this.loom = this.awake = this.shut = false; this.squall.reset(); this.day.reset(); this.up = null; this.tries = {}; this.debt = {}; this.posts = null; S.road = false; S.star = {}; S.helped = 0; this.pick = this.led = this.now = null; if (S.free === false) S.hour = day.DAWN; this.bar?.up(); for (const q of ROAD) q.reset?.(this.G, false); if (!from) { this.mark(); return null; }
    Object.assign(S, { road: true, score: from.score, star: from.star, clock: from.clock, penalty: from.penalty, helped: from.helped }); this.shot = new Set(from.shot); this.shut = from.shut; const q = from.lap ? LAP : ROAD.find((q) => q.n > from.done && !(q.id in S.score)), u = q ? [].concat(q.again)[0] : this.end0 - 20; this.far = day.ROAD + u; this.day.reset(u); S.hour = from.hour ?? this.day.hour(u); S.pour = this.day.rain(u, S.weather); S.cloud = S.damp = +S.pour; this.go.soak(u < 230 ? third.first : 0); this.wait(u); this.mark(); return this.spot(u);
  }
  /** A place on the road to Burundi: metre u of the way, v m to its left. */
  spot(u, v = 0) { const T = this.west, i = clamp(Math.round(u / T.step), 0, T.n); return { s: T.S[i] - T.TD[i] * v, d: T.D[i] + T.TS[i] * v, yaw: Math.atan2(T.TD[i], T.TS[i]) }; }
  /** The first metre of the way at s. */
  metre(s) { const T = this.west; let i = 0; while (i < T.n && T.S[i] < s) i++; return i * T.step; }
  /** Where she is along the road: u, metres of the way, v, m to its left, near: how far off it. Between the hairpins the next bend is nearer through the air than along the way, so one looks round the last place first. */
  where(s, d) {
    if (s < GATE - 4) { this.u = this.v = 0; this.near = 1e9; return; } const T = this.west, i0 = Math.round(this.u / T.step); let e = 1e9, k = 0; const look = (a, b, st) => { for (let i = Math.max(0, a); i <= Math.min(T.n, b); i += st) { const r = Math.hypot(T.S[i] - s, T.D[i] - d); if (r < e) { e = r; k = i; } } };
    if (this.near < 1e8) look(i0 - 48, i0 + 48, 1); if (e > 14) { look(0, T.n, 8); look(k - 8, k + 8, 1); } this.u = k * T.step; this.v = (d - T.D[k]) * T.TS[k] - (s - T.S[k]) * T.TD[k]; this.near = e;
  }
  /** Where a place lies as seen from the banner on the beach: metres beyond it (minus: still before it), metres to the left of its middle. */
  beyond(s, d) { const g = this.goal, x = s - g.s, y = d - g.d, c = Math.cos(g.yaw), n = Math.sin(g.yaw); return [x * c + y * n, y * c - x * n]; }
  /** And the place that lies m metres beyond it, v to the left, in world coordinates. */
  place(m, v = 0) { const g = this.goal, c = Math.cos(g.yaw), n = Math.sin(g.yaw); return { x: g.s + c * m - n * v, z: -(g.d + n * m + c * v), yaw: Math.PI / 2 + g.yaw }; }
  /** Metres from the start of the stage. */
  get m() { return this.near < 1e8 ? day.ROAD + this.u : clamp(this.truck.p[0] - 52, 0, day.ROAD - 3); }
  get km() { return Math.round(KM * (1 - clamp(this.m / day.END, 0, 1))); }
  /** Which way a course goes at point i. */
  dir(q, i) { const P = q.P, a = P[clamp(i - 3, 0, P.length - 1)], b = P[clamp(i + 3, 0, P.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  /** Where s, d is seen from point i of a course: how far on, how far to its left. */
  from(q, i, s, d) { const [x, y] = q.P[i], [u, v] = this.dir(q, i); return [(s - x) * u + (d - y) * v, (d - y) * u - (s - x) * v]; }
  /** Still to be driven. shut: whoever has crossed the river cannot go back to the plain any more. */
  open(q) { return !(q.id in this.S.score) && !q.todo && !(this.shut && !q.road); }
  /** Whether it counts just now: on the day the road only does once she has gone through the gate. */
  may(q) { return !q.todo && (this.S.free || (q.road ? this.S.road : !this.shut)); }
  begin(q) { const { S } = this; if (this.run) this.end(false); this.stand.again(q.id); q.reset?.(this.G, false); this.run = { q, i: 0, next: 1, left: 0, best: 1e9, still: 0 }; this.lost = null; S.task = { stage: q, t: 0, pen: this.debt[q.id] || 0 }; this.go.say(q.id === 'rescue' ? 'The clock is running. Do it calmly.' : 'Go!', 2); }
  end(won) {
    const { S } = this, q = this.run.q, was = S.score[q.id], t = S.task; this.run = null; this.off = q.P && Math.hypot(q.P[0][0] - q.P.at(-1)[0], q.P[0][1] - q.P.at(-1)[1]) < 3 ? q : null; if (!won) { S.task = null; if (q.id === 'rain') this.go.clear(); return; }
    if (this.pick === q) this.pick = null; const star = q.road ? !t.pen && (q.shines ? q.shines(t) : t.t <= q.star) : this.go.points(t) === 100; if (star) S.star[q.id] = true; this.debt[q.id] = 0; this.tries[q.id] = 0; if (q.id === 'ford') this.close(); S.score[q.id] = 0; const n = !S.free && S.road && q.road ? this.next(...this.at()) : null; const soft = q.id === 'river' && this.truck.let > 0.5; if (soft) S.said.add('firm'); const sink = q.id === 'rain' && !(this.truck.let > 0.5) && !this.truck.track; if (sink) S.said.add('ahead'); this.go.done(`${star ? ' A star.' : q.none?.(t) || ''}${soft ? ' Stop here, and [U] pumps the tyres up again.' : sink ? ' Now stop: deep sand ahead, and [U] lets some air out.' : ''}${!n ? '' : q.id === 'lap' ? ` Hold [R] to drive it once more, or go on ${ROAD.some((q) => this.open(q)) ? 'to' : 'under'} the banner.` : ` Next: ${q.then ? q.then[1] + ', then ' : ''}${n.n ? n.n + ' ' : ''}${n.name}, ${Math.round(n.m / 10) * 10} m on.`}`); if (n && q.then) S.said.add(q.then[0]); if (was > S.score[q.id]) S.score[q.id] = was; this.mark(); if (q.road) this.keep(q.n);
  }
  /** The support crew has fetched her, on the plain or in the free roam: that ends a course, but not the help for the Dutch. */
  fetched() { const q = this.run?.q; if (!q || q.id === 'rescue') return; this.stand.again(q.id, true); this.end(false); this.go.say(`The clock is stopped. Start again at the board with the ${q.n}.`, 6, true); }
  at() { return [this.truck.p[0], -this.truck.p[2]]; }
  /** She has crossed the river: what is still open on the plain stays so. */
  close() { if (this.shut || this.S.free) return; const n = FIELD.filter((q) => this.open(q)).length; this.shut = true; this.squall.reset(); this.S.said.add('shut'); if (n) this.go.chat('The river has closed the way back to the plain.', 4); this.mark(); }

  // ---------- the day: its hour, what is kept of it, who waits where ----------
  /** The hour, and whether it is to rain, for weather() in main.js, once a picture while the day goes on. On the plain only the first trial brings rain (squall.js); but whoever drives up to the gate sees the clouds of the road stand in the west. */
  sky(dt) {
    const { S } = this, W = S.weather, [s, d] = this.at(); if (S.road && this.near < 1e8) { S.hour = this.day.clock(S.hour, this.u, dt); S.pour = this.day.rain(this.u, W); W.most = 1; return; } S.hour = (S.hour + dt * PACE(S.hour)) % 24;
    const loom = s > GATE - 100 && s < GATE && !this.squall.on && Math.abs(d - yAt(this.road, s)) < 9; if (loom === this.loom) return; this.loom = S.pour = loom; if (loom) this.day.loom(W); else W.most = 1;
  }
  /** Written down behind the gate (done: the last one on the plain) and after every trial of the road. */
  keep(done) { const { S } = this; if (S.free) return; this.store(KEEP, JSON.stringify({ v: 2, done, score: S.score, star: S.star, shot: [...this.shot], clock: Math.round(S.clock), hour: +S.hour.toFixed(2), damage: +this.truck.damage.toFixed(1), penalty: S.penalty, helped: S.helped, saved: !!S.saved, shut: this.shut })); }
  /** The day that was kept, or null. name: what comes next in it. v 1: from before there were two more on the plain, and the road began with 8. */
  kept() { try { const k = JSON.parse(this.store(KEEP) || 'null'); if (k?.v === 1) { k.v = 2; k.done += 2; } if (k?.v !== 2) return null; const q = ROAD.find((q) => q.n > k.done && !(q.id in k.score)); return { ...k, name: q ? q.name : 'the banner on the beach' }; } catch { return null; } }
  /** The two trucks of the convoy wait behind the ends of the trials ahead of her, with their lamps on. Once she has left one well behind, it waits two trials further on the next time. u: where she is. */
  wait(u) {
    const at = this.ends ||= [...ROAD.filter((q) => q.id !== 'lap').map((q) => [q.legs.at(-1)[2] + 9, 5.6]), [this.end0 + 2, 10]].map(([u, v]) => { const W = this.world, good = (v) => { const p = this.spot(u, v), [a, b] = [0.8, -0.8].map((e) => this.spot(u, v + e)); return W.waterY(p.s, -p.d) < W.height(p.s, -p.d) - 0.4 && Math.abs(W.height(a.s, -a.d) - W.height(b.s, -b.d)) < 0.14 && W.trunks.every((t) => t.of || Math.hypot(t.x - p.s, t.z + p.d) - t.r > 3.4); }; return { u, ...this.spot(u, [v, v + 2, v + 4, -v, -v - 2, -v - 4].find(good) ?? v) }; });      // on the left, where it is level and no tree stands
    if (!this.posts) { let i = at.findIndex((q) => q.u > u - 4); if (i < 0) i = at.length - 1; this.posts = [i, Math.min(i + 1, at.length - 1)]; if (i === at.length - 1) this.posts[1] = -1; this.posts.forEach((i, k) => this.go.wait(k, at[i] || null)); return; }
    for (const k of [0, 1]) if (this.posts[k] >= 0 && u > at[this.posts[k]].u + 60) { const n = Math.max(...this.posts) + 1; if (n < at.length) { this.posts[k] = n; this.go.wait(k, at[n]); } }
  }
  /** Through the gate: two seconds of black with the points so far, and the road begins. */
  through() {
    const { S, go } = this, sum = FIELD.reduce((a, q) => a + (S.score[q.id] || 0), 0); S.road = true; this.warned = false; go.cut(() => { this.far = day.ROAD; S.hour = day.MORNING; S.weather.clear(); this.squall.reset(); this.day.reset(); S.pour = this.day.rain(0, S.weather); S.cloud = S.damp = 1; go.soak(third.first); this.wait(0); go.set(this.spot(3)); this.near = 1e9; this.where(...this.at()); this.keep(FIELD.length); go.say('The two trucks have gone ahead. Follow the arrow: it goes by the road now.', 6, true); }, `The next morning, the road to Burundi. ${sum} of ${100 * FIELD.length} points so far.`);
  }

  /** Whether its card is still to come. */
  fresh(q) { return !this.S.said.has('b' + q.id) && this.may(q) && this.open(q); }
  /** A card comes up. That of the photographer makes room for any other; if it has not stood there for six seconds yet, it comes again later. */
  card(q) { const { S } = this; if (this.up === TRIALS[6] && q !== this.up && S.briefT > 3) for (const id of ['bphoto', this.seen]) S.said.delete(id); this.up = q; S.said.add('b' + q.id); this.go.brief(q); }

  /** Every picture while one drives or walks. s, d: where the truck is; dt in seconds. */
  update(dt, s, d) {
    const { S, truck: t, go, world: w0, G } = this, drive = S.mode === 'drive', v = t.speed; if (S.task) S.task.t += dt; this.where(s, d); if (!S.free) this.far = Math.max(this.far, S.road ? this.m : Math.min(this.m, day.ROAD - 3));
    if (!this.run) for (const q of TRIALS) if (q.at && this.fresh(q) && Math.hypot(s - q.at[0], d - q.at[1]) < reach(q)) this.card(q);
    for (const q of ROAD) if (q.step && this.near < 90 && this.u > q.legs[0][1] - 90 && this.u < q.legs.at(-1)[2] + 90) q.step(dt, this.u, this.v, G);
    // a course begins where she crosses its first line, and only forwards. Any of them can be driven again, the best counts; only the rain does not come back for somebody who has beaten it
    const help = this.run?.q.id === 'rescue', left = help && !t.lineSet && !S.saved; if (!this.run || left) for (const q of TRIALS) if (q.P && this.may(q) && !(q.id === 'rain' && S.score.rain >= 90)) { const [a, b] = this.from(q, 0, s, d), w = this.was[q.id]; if (this.off === q) { if (Math.abs(a) > 7) this.off = null; else continue; } this.was[q.id] = a; if (drive && w <= 0 && a > 0 && a < 3 && Math.abs(b) < (q.road ? q.wide || WIDE : 3.6) && v > 0.2) { this.begin(q); break; } }
    if (S.mode !== 'cut' && !this.shut) this.squall.step(dt, s, d);
    // team spirit: from the moment the cable is on them, whether you sit at the wheel or stand beside it, until they are up or you have given up and driven away
    if (!this.run && this.open(TRIALS[2]) && (S.saved || t.lineSet?.target.truck === this.ned)) this.begin(TRIALS[2]);
    const r = this.run; if (r && r.q.id === 'rescue') { if (S.saved) this.end(true); else if (!t.lineSet && Math.hypot(s - TRIALS[2].at[0], d - TRIALS[2].at[1]) > 40) { this.end(false); go.say('The Dutch are still lying there. You can try again whenever you like.', 5); } }
    else if (r) {
      const P = r.q.P, wide = r.q.road ? r.q.wide || WIDE : 0; let e = 1e9, k = r.i; for (let i = Math.max(0, r.i - 30); i < Math.min(P.length, r.i + 40); i++) { const c = Math.hypot(P[i][0] - s, P[i][1] - d); if (c < e) { e = c; k = i; } } r.i = k; r.left = P.length / 2 - k / 2;
      if (r.q.gates) for (; r.next < r.q.gates.length; r.next++) { const g = r.q.gates[r.next], i = P.findIndex((p) => p[0] === g[0] && p[1] === g[1]), [a, b] = this.from(r.q, i, s, d); if (a < 0 || k < i - 14) break; if (Math.abs(b) > LANE) { S.task.pen += 10; go.say('Gate missed. Ten points.', 2.5); } }
      if (r.q.past) for (; r.next <= r.q.past.length; r.next++) { const [u, w, what] = r.q.past[r.next - 1], i = Math.round((u - r.q.legs[0][1]) * 2), [a, b] = this.from(r.q, i, s, d); if (a < 0 || k < i - 14) break; if (Math.abs(b) > w) { S.task.pen += 30; go.say(`You went round ${what}. Thirty points.`, 3.5); } }
      if (r.q.slow && k > 6 && Math.abs(v) * 3.6 > r.q.slow && !(S.task.t < r.calm)) { r.calm = S.task.t + 1.6; S.task.pen += 10; go.say('Too fast: she only flies from heap to heap. Ten points.', 2.5); }      // slow: km/h. Nobody shall be better off with his foot down where patience is asked for
      const [a, b] = this.from(r.q, P.length - 1, s, d); if (k > P.length - 30 && a > 0 && Math.abs(b) < (wide || 7)) this.end(true); else if (e > (wide ? wide + 6 : r.q.id === 'rock' ? 16 : 24)) { this.end(false); if (r.q.off) go.say(r.q.off, 6); else if (wide && !S.free) { this.lost = r.q; go.say('That is off the course, and the clock has stopped. Hold [R], and you begin it again.', 6); } else go.say(`That is off the course. The clock is stopped: start again at the board with the ${r.q.n}.`, 6, true); } else if (wide) this.aid(dt, r);
    }
    if (!this.shut) this.photo(dt, s, d); if (!S.free && S.road) { this.wait(this.u); if (this.near < 60 && this.u > 364) this.close(); if (this.lost && this.near < 60 && this.u > this.lost.legs.at(-1)[2] + 6) this.lost = null; if (this.run ? this.run.q.road : !this.squall.on) w0.rained = Math.min(w0.rained || 0, !this.run && this.open(third) && this.u < third.legs[0][1] ? third.first : third.most); }      // whoever drives on without having done it has left it out
    // where the rhino is not, the last thorns let nobody through. Whoever hangs in them for a while is told
    if ((this.hung = this.deep > 0.8 ? (this.hung || 0) + dt : 0) > 2.5 && !S.said.has('thorn')) { S.said.add('thorn'); go.say('Out here the thorns close up, and they let nobody through. Back out of them.', 4); } if (this.deep <= 0 && S.said.has('thorn') && (this.calm = (this.calm || 0) + dt) > 12) { this.calm = 0; S.said.delete('thorn'); }
    this.passes(dt, s, d, drive); this.last = this.beyond(s, d)[0]; if ((this.tip -= dt) < 0) { this.tip = 0.12; this.hint(s, d); }
  }
  /** The gate, where the plain ends and the road begins, and the banner at its other end. A last lap that is still running does not close the banner; but then she has to drive towards it. */
  passes(dt, s, d, drive) {
    const { S, go, truck: t } = this, lap = this.run?.q.id === 'lap'; if (S.free || !drive || (this.run && !lap)) return; const left = (L) => L.filter((q) => this.open(q) || (q.id === 'photo' && !this.shut && this.shot.size < 4)), still = (L) => (L.length === 1 ? `${L[0].name} is still open` : `${L.length} trials are still open`);
    if (!S.road) { const off = Math.abs(d - yAt(this.road, clamp(s, 0, GATE))), L = left(FIELD), n = L.length; if (s > GATE - 65 && s < GATE && off < 9 && !this.warned) { this.warned = true; go.say(n ? `The gate to Burundi. ${still(L)}: you can come back for ${n === 1 ? 'it' : 'them'} until you have crossed the river.` : 'The gate to Burundi. You have done it all here: drive on.', 7, true); } if (s < GATE - 76 || off > 20) this.warned = false; if (s > GATE && (off < 5 || s > GATE + 7)) this.through(); return; }
    if (this.near > 60 || this.u < this.end0 - 60 || this.gone) return; const [a, b] = this.beyond(s, d), off = Math.abs(b), L = left(ROAD), n = L.length; if (!lap && a > -40 && a < 0 && off < 14 && !this.warned) { this.warned = true; if (!go.busy()) go.say(n ? `The banner. ${still(L)}. To end the day all the same, stop under it.` : 'The banner. You have made it: drive through.', 7, true); } if (a < -60) this.warned = false;
    const out = off < (n ? 4.6 : 9) && (!lap || t.R[2] * Math.cos(this.goal.yaw) - t.R[8] * Math.sin(this.goal.yaw) > 0.6), was = this.stay; this.stay = out && n && a > -4 && a < 4 && Math.abs(t.speed) < 0.3 ? this.stay + dt : 0; if (this.stay > 1 && was <= 1) go.say('Stay under the banner, and the day is over. To go on, drive away.', 4, true); if (n ? this.stay > 5 : out && a > 0 && this.last <= 0) { if (lap) this.end(false); this.gone = true; go.leave(); } else if (out && n && a > 4 && this.last <= 4) go.say(`${still(L)}. To end the day all the same, stop under the banner.`, 5); else if (!lap && !out && a > 5 && this.last <= 5 && off < 40) go.say(n ? `${still(L)}. To end the day all the same, stop under the banner.` : 'Past the banner, but not under it. Turn round, and drive through.', 5);      // whoever has left something out has to stop there: nobody ends the day by accident. And whoever has done it all need not hit the middle
  }
  /** Help that grows: whoever has made no headway for 25 seconds hears which key helps, and after 75 that the crew takes her across; so does whoever crawls on, but has been at it for three times as long as it should take. Not while somebody works or the winch runs. */
  aid(dt, r) {
    const { S, truck: t, go } = this; if (r.left < r.best - 3) { r.best = r.left; r.still = 0; return; } if (S.job || S.own || t.winch.power || S.mode !== 'drive') return; const was = r.still; r.still += dt; const at = (x) => was < x && r.still >= x;
    if (at(25)) go.say(t.up < 0.5 ? 'Hold [R], and the crew rights her.' : t.stalled ? (t.depth > 1.3 ? 'Too deep here. Hold [R], and the crew pulls you out.' : 'She has stalled. Hold [W] to start her again.') : r.q.hint, 6); if (!S.free && (at(75) || (!r.over && S.task.t > Math.max(180, 3 * r.q.par)))) { r.over = true; go.say('No way through? Hold [R], and the crew takes her across. That leaves you 10 points for it.', 8); }
  }
  /** Whether the crew would take her across just now: she has made no headway for long, or has failed there twice and stands in front of it again, or on the bench where she was set down (run.at). */
  across() { const { S, run: r } = this; if (S.free || !S.road) return null; if (r) return r.over || (this.tries[r.q.id] > 1 && Math.abs(this.u - r.at) < 8) ? r.q : null; const q = this.lost || ROAD.find((q) => this.tries[q.id] > 1 && this.open(q)); return q && this.tries[q.id] > 1 && Math.abs(this.u - [].concat(q.again)[0]) < 8 ? q : null; }
  /** [R] on the road, for recover() in main.js: { text, go: () => where she stands afterwards }, or null: the plain and the free roam have rules of their own. Whoever fails a trial is set down in front of it, or on the bench below, and tries again for 30 points; elsewhere she is set upright where she is. edge: she has got out of the land altogether, and is turned round for nothing. */
  again(edge) {
    const { S, G } = this; if (!edge && this.twice()) return { text: 'Back to the flags, and once more along the lake.', go: () => { this.was = {}; S.said.delete('blap'); const p = this.spot(LAP.again); this.near = 1e9; this.u = LAP.again; return p; } }; if (S.free || !S.road || this.near > 1e8) return null; if (edge) return { text: 'The support crew turns you round.', go: () => { if (this.run) this.end(false); return this.spot(clamp(this.u, 3, this.end0 - 12)); } }; const over = this.across(), q = this.run?.q.road ? this.run.q : this.lost, u = this.u; S.helped++;
    if (over) return { text: 'The support crew takes you across.', go: () => { this.run = this.lost = null; S.task = null; S.score[over.id] = Math.max(10, S.score[over.id] || 0); this.tries[over.id] = 0; if (over.id === 'ford') this.close(); const to = over.legs.at(-1)[2] + 3; this.mark(); this.keep(over.n); return this.spot(to); } };
    if (!q) return { text: 'The support crew sets you back on the road.', go: () => { S.penalty += 10; return this.spot(clamp(u, 3, this.end0 - 12)); } };
    const L = [].concat(q.again), at = (this.run && L.filter((a) => a < u - 3).at(-1)) ?? L[0], inside = this.run && q.legs[0][0] === 'west' && at > q.legs[0][1]; return { text: inside ? 'The support crew sets you down on the bench below. Try it again.' : 'The support crew pulls you out. Try it again.', go: () => {
      this.tries[q.id] = (this.tries[q.id] || 0) + 1; if (inside) { S.task.pen += 30; Object.assign(this.run, { best: 1e9, still: 0, i: Math.round(2 * (at - q.legs[0][1])), at }); } else { this.debt[q.id] = (this.debt[q.id] || 0) + 30; this.run = this.lost = null; S.task = null; this.was = {}; S.said.delete('b' + q.id); q.reset?.(G, true); } this.stand.again(q.id, true); if (this.tries[q.id] > 1) this.go.say('Try again. Or hold [R] right here, and the crew takes you across. That leaves you 10 points for it.', 10, true); this.near = 1e9; this.u = at; return this.spot(at); } };
  }
  /** The last lap has been driven, and she stands behind its last flags: from here it can be driven once more, for nothing. */
  twice() { return !this.run && !this.lost && LAP.id in this.S.score && this.near < 60 && this.u > LAP.legs[0][2] - 3; }
  /** The trial that has a say about the keys just now. */
  here() { const r = this.run; return r ? (r.q.road ? r.q : null) : this.near < 90 ? ROAD.find((q) => this.may(q) && this.u > q.legs[0][1] - 12 && this.u < q.legs.at(-1)[2] + 4) : null; }
  order(code) { return !!this.here()?.order?.(code, this.G); }
  offer() { return [...(this.here()?.offer?.(this.G) || []), ...(this.across() ? [['R', 'Hold to be taken across, for 10 points']] : this.twice() ? [['R', 'Hold to drive the last lap once more']] : [])]; }
  /** Every step of the physics, before the truck takes it. */
  tick(h) { this.deep = hold(this.truck); this.run?.q.tick?.(h, this.G); }
  /** Before the picture. */
  draw(dt, cam) { if (this.near < 90) for (const q of ROAD) q.draw?.(dt, cam, this.G); }
  /** What the sheet at the end says. condition: 0 to 100. over: the day as it was before the banner, for whoever wants to drive the last lap once more. */
  sheet(condition) { const { S } = this, r = end.sheet({ all: TRIALS.map((q) => ({ n: q.n, name: q.name, todo: q.todo, points: S.score[q.id], star: !!S.star[q.id] })), condition, spirit: !!S.saved && S.score.rescue > 0 && S.score.photo === 100 && !S.helped }), plain = FIELD.length, best = this.best; if (r.sum > best) this.store(BEST, r.sum); this.over = this.kept(); this.store(KEEP, ''); return { ...r, plain, best }; }
  /** The best day so far. One from before there were two more trials counts as much as it would now. */
  get best() { return +this.store(BEST) || Math.round((+this.store('ct-best-91-day') || 0) * 17 / 15); }
  /** He takes his picture when she stands near them, they are not running and there is light to see by; rain does not stop him. He keeps quiet for the first metres of the day, while a course is on, and as long as something that matters stands on the screen. */
  photo(dt, s, d) {
    const { S, truck: t, go } = this, q = TRIALS[6], H = this.herds()?.herds; if (!H || this.shot.size === 4 || (S.road && s > GATE)) return; if ((this.look = (this.look || 0) - dt) < 0) { this.look = 4; for (let k = 0; k < 4; k++) if (!this.shot.has(k)) this.herds().bring(k); }
    if (!this.awake) { this.start ||= [s, d]; if (Math.hypot(s - this.start[0], d - this.start[1]) < 30) return; this.awake = true; } if (this.run || go.busy()) { this.hold = 0; return; }
    const p = S.mode === 'foot' ? this.foot : { x: t.p[0], z: t.p[2] }, once = (id, text) => { if (!S.said.has(id)) { S.said.add(id); go.say(text, 5); } }, light = S.day.high > 1, soon = !S.said.has('bphoto') && TRIALS.some((k) => k.at && this.fresh(k) && [0, 2, 4, 6].some((w) => Math.hypot(s + t.v[0] * w - k.at[0], d - t.v[2] * w - k.at[1]) < reach(k) + 5)); let best = null, near = 43, car = 1e9; if (light) S.said.delete('dim');      // soon: the way she is going, another card comes up within six seconds, before one could have read his
    for (const h of H) { if (h.kind > 3 || this.shot.has(h.kind) || h.state === 2) continue; let e = 1e9, c = 1e9; for (const a of h.list) { e = Math.min(e, Math.hypot(a.x - p.x, a.z - p.z)); c = Math.min(c, Math.hypot(a.x - t.p[0], a.z - t.p[2])); } if (e < near) { near = e; best = h; car = c; } if (e < 95 && !S.said.has('w' + h.kind) && !(S.briefT > 0) && !soon) { S.said.add('w' + h.kind); if (!S.said.has('bphoto')) { this.card(q); this.seen = 'w' + h.kind; } else go.chat(`${NAMES[h.kind]}. Slowly now, and stop within forty metres.`, 4); } }
    if (!best || Math.abs(t.speed) > 0.4) { this.hold = 0; return; } if ((this.hold += dt) < 1.6) return; this.hold = 0; if (!light) return once('dim', 'Too dark for a picture. It will not be long until the sun is up.'); if (car > 60) return once('car', 'The truck has to be in the picture too. Bring her closer.');
    this.shot.add(best.kind); S.score.photo = 25 * this.shot.size; if (this.shot.size === 4) S.star.photo = true; go.click(best, NAMES[best.kind]); const n = 4 - this.shot.size; go.say(n ? `${NAMES[best.kind]}: a good one. ${n} to go.` : `${NAMES[best.kind]}, and that is all four. The photographer is happy.`, 5); this.mark();
  }
  /** The bar across the closed road in the west lies on two empty drums, and all of it gives way (standing.js). Whoever has gone past it is turned round soon after. */
  closed() { this.S.said.add('edge'); this.go.say('Closed. The road to Burundi goes the other way.', 4); }
  /** Where flags and boards stand, for the photographer. */
  get things() { return this.stand.about(); }
  /** What to do next, for the arrow: { n, name, q: the trial, m: metres of way, at: the place to steer for, turn: how far to the left of where she looks that is (radians), way: the whole way there (guide.js), bend: the next turn on it }. It is what somebody has clicked on the map; or else on the plain the open trial that is nearest by way, or the gate, and on the road what comes next in the row. What it was a moment ago it stays, until something else is clearly nearer. */
  next(s, d) {
    const { S, guide } = this; if (this.pick && !this.may(this.pick)) this.pick = null;
    let L = this.pick ? [this.pick.aim ? this.pick : this.animals(s, d)] : !S.free && S.road && (s > GATE - 12 || !FIELD.some((q) => this.open(q))) ? [this.due()] : TRIALS.filter((q) => q.aim && this.may(q) && this.open(q)); if (!L[0]) L = [this.animals(s, d) || (S.free ? this.beach : this.gate)]; const F = guide.from(s, d, S.mode === 'foot' ? null : this.facing(), false, L.map((q) => q.aim)); let q = L[0], p = null, c = 1e9; for (const x of L) { const y = guide.price(F, x.aim), k = y.c - (x === this.led ? 20 : 0); if (k < c) { c = k; q = x; p = y; } } const R = p && guide.route(F, q.aim, p), a = R ? R.ahead(this.truck.speed) : q.aim.at; this.led = q; return { n: q.n, name: q.name, q, at: a, m: R ? R.m : Math.hypot(a[0] - s, a[1] - d), turn: turned(Math.atan2(a[1] - d, a[0] - s) - this.facing()), way: R, bend: R && guide.turn(R) };
  }
  /** On the road it is always the next trial in the row. */
  due() { const u = this.near < 1e8 ? this.u : 0; return this.lost || ROAD.find((q) => this.open(q) && (q.until ?? q.from ?? q.legs[0][1]) > u - 3) || this.beach; }
  /** The nearest herd the photographer still wants, if everything else is done. */
  animals(s, d) { let e = 1e9, b = null; if (this.shot.size < 4) for (const h of this.herds()?.herds || []) if (h.kind < 4 && !this.shot.has(h.kind) && Math.abs(h.z) < HALF && h.x > 0 && h.x < PART) { const c = Math.hypot(h.x - s, -h.z - d); if (c < e) { e = c; b = h; } } if (!b) return null; const at = [b.x, -b.z], q = this.game; if (q?.h === b && Math.hypot(q.aim.at[0] - at[0], q.aim.at[1] - at[1]) < 5) return q; return (this.game = { n: 7, name: NAMES[b.kind] + ' for the photographer', h: b, aim: this.guide.goal({ at }) }); }
  /** Somebody clicks on a trial on the map: the arrow leads there until it is driven, or something else is clicked. The same one again, and it goes back to the nearest. */
  choose(n) { const q = TRIALS.find((q) => q.n === n); if (!q || !this.may(q)) return false; this.pick = this.pick === q ? null : q; this.led = null; this.mark(); if (this.S.mode !== 'cut') this.now = this.next(...this.at()); return true; }
  /** Which way one looks: she, or whoever is out on foot. */
  facing() { const R = this.truck.R, f = this.foot; return this.S.mode === 'foot' ? Math.atan2(-Math.cos(f.yaw), Math.sin(f.yaw)) : Math.atan2(-R[8], R[2]); }
  /** Where the arrow points, a: how far to the left the place lies. It shows how that will be in a moment. */
  point(a) { const k = this.S.mode === 'drive' ? this.guide.soon(this.truck) : 0; this.line.a.style.transform = `rotate(${(-turned(a - k) * 57.3).toFixed(0)}deg)`; }
  hint(s, d) {
    const r = this.run, el = this.line, f = this.foot, tell = (t) => { if (t !== el.was) { el.was = t; el.t.textContent = t; } }; if (this.S.mode === 'foot') { s = f.x; d = -f.z; } el.box.classList.toggle('run', !!r); if (r) { this.now = null; const g = r.q.gates, P = r.q.P, n = P ? P.length - 1 : 0, to = P && this.dir(r.q, n), a = P && sight((x) => { const k = r.i + Math.round(2 * x), over = Math.max(0, k - n) / 2, p = P[Math.min(n, k)]; return [p[0] + over * to[0], p[1] + over * to[1]]; }, [s, d], this.truck.speed, (x) => r.q.room[Math.min(n, r.i + Math.round(2 * x))], 20); if (P) this.point(Math.atan2(a[1] - d, a[0] - s) - this.facing()); else el.a.style.transform = ''; el.a.hidden = !r.q.P; tell(r.q.P ? (g ? `Gate ${Math.min(r.next + 1, g.length)} of ${g.length}` : `${Math.max(0, Math.round(r.left))} m to go`) : 'Pull them back on their wheels'); return; }
    const n = this.now = this.next(s, d); el.a.hidden = false; this.point(n.turn); tell(`${n.n ? n.n + ' ' : ''}${n.name}, ${n.m < 1000 ? Math.round(n.m / 5) * 5 + ' m' : (n.m / 1000).toFixed(1) + ' km'}`);
  }
  get list() { return TRIALS; }
  /** Whether a course runs there. The trucks of the convoy do not stop on one, nor where she comes from and runs out on the first of them, the only one that is driven in the rain. */
  course(s, d) { const L = this.world.lines.flat; return FIELD.some((q) => q.P && q.P.some((p) => Math.abs(p[0] - s) < 6 && Math.abs(p[1] - d) < 6)) || L.S.some((x, i) => i * L.step < 140 && Math.abs(x - s) < 6 && Math.abs(L.D[i] - d) < 6) || (s > 72 && s < 112 && Math.abs(d - yAt(this.road, s)) < 5); }
  /** How many of these have been driven. */
  count(L = FIELD) { return L.filter((q) => q.id in this.S.score && (q.id !== 'photo' || this.shot?.size === 4)).length; }
  /** What stands top right while no trial runs. */
  title() { return this.S.free ? `Trials ${this.count([...FIELD, ...ROAD])} of ${FIELD.length + ROAD.length}` : `${this.km.toLocaleString('en-US')} km to Bujumbura`; }
  rows() { return TRIALS.map((q) => [q.name, this.S.score[q.id] ?? 'not driven']); }

  // ---------- on the page ----------
  page() {
    const css = document.createElement('style'), mk = (t, c, to) => { const e = document.createElement(t); if (c) e.className = c; to?.append(e); return e; }; css.textContent = `#hud:has(#brief.on) #dayhud { visibility: hidden; } #way { display: flex; align-items: center; gap: .7rem; font: 600 1.12rem/1.2 var(--text); } #way i { flex: none; width: 1.7rem; height: 1.7rem; background: var(--sand); clip-path: polygon(50% 0, 92% 100%, 50% 74%, 8% 100%); transition: transform .12s linear; } .top .right { display: grid; gap: .45rem; justify-items: end; padding: .6rem .9rem .65rem; border-radius: 8px; background: rgb(16 14 9 / .62); }
      #way.run { position: fixed; top: clamp(.8rem, 2.4vw, 1.7rem); left: 50%; transform: translateX(-50%); padding: .55rem 1.1rem .55rem .9rem; border-radius: 8px; background: rgb(16 14 9 / .62); font-size: 1.3rem; } #way.run i { width: 2.3rem; height: 2.3rem; }      /* on a course it moves to the middle, where one looks anyway */
     
      #pause .trials { position: fixed; right: 1.4rem; top: calc(1.4rem + min(44rem, 100vw - 40rem) * .405 + .7rem); width: min(44rem, 100vw - 40rem); display: grid; grid-template-columns: auto 1fr auto auto 1fr auto; gap: .28rem .7rem; padding: .7rem 1rem; border-radius: 8px; background: rgb(16 15 11 / .62); font-size: .95rem; pointer-events: none; } #pause .trials b { color: var(--sand); } #pause .trials em { font-style: normal; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; } #pause .trials .no { opacity: .55; font-weight: 400; } @media (max-width: 960px), (max-height: 520px) { #pause .trials { display: none; } }`; document.head.append(css);
    const task = document.getElementById('task'), box = mk('div', 'right'); task.before(box); box.append(task); const w = mk('span', '', box); w.id = 'way'; this.line = { box: w, a: mk('i', '', w), t: mk('span', '', w) }; this.table = mk('div', 'trials', document.getElementById('pause')); this.mark();
  }
  /** The results, on the pause page and on the map: the plain on the left, the road on the right. */
  mark() {
    if (!this.table) return; this.table.replaceChildren(); for (const q of FIELD.flatMap((q, i) => [q, TRIALS[i + FIELD.length]])) { if (!q) { for (let i = 0; i < 3; i++) this.table.append(document.createElement('i')); continue; } const p = this.S.score[q.id], star = this.S.star?.[q.id] ? ' ★' : ''; for (const [t, x, c] of [['b', q.n], ['span', q.name], ['em', p === undefined ? (q.todo ? 'to come' : this.open(q) ? 'open' : 'left out') : p + star, p === undefined ? 'no' : '']]) { const e = document.createElement(t); e.textContent = x; if (c) e.className = c; this.table.append(e); } }
    this.chart?.pins?.(TRIALS.filter((q) => q.at).map((q) => ({ n: q.n, s: q.at[0], d: q.at[1], done: q.id in this.S.score, road: q.road, todo: q.todo, name: q.name, on: q === this.pick, no: !this.may(q) })), TRIALS[5].P);
  }

  // ---------- on the ground ----------
  /** The signposts at the junctions (signs.js): where each one stands, and its parts. They keep clear of courses, trees, parked trucks and of everything else that stands beside the ways already, and out of the bed of the river. */
  signs() {
    const w = this.world, hollow = (s, d) => { const h = w.height(s, -d); return [0, 1, 2, 3, 4, 5, 6, 7].some((k) => w.height(s + 14 * Math.cos(k * 0.785), -d - 14 * Math.sin(k * 0.785)) > h + 1.3); }, cells = new Map();
    const full = [...this.things.map((t) => [t.x, -t.z, 1.3]), ...(this.poles || []).map(([s, d]) => [s, d, 1.6]), ...[81, GATE].flatMap((s) => [-5, 5].map((v) => [s, yAt(this.road, s) + v, 1.5])), ...[-5, 5].map((v) => this.spot(this.end0, v)).map((p) => [p.s, p.d, 1.5]), ...TRIALS.flatMap((q) => (q.P || []).filter((_, i) => i % 3 === 0).map((p) => [...p, 4.4])), ...w.trunks.map((t) => [t.s, t.d, t.of ? 3.4 : t.r + 1.1]), ...(this.trees?.() || []).filter((t) => t.kind === 3 && Math.abs(t.z) < HALF).map((t) => [t.x, -t.z, 0.8 * t.w + 0.5])];      // [s, d, how far one has to keep from it]
    const clear = (s, d) => { const a = Math.round(s / 30), b = Math.round(d / 30), k = a * 999 + b; if (!cells.has(k)) cells.set(k, full.filter((q) => Math.abs(q[0] - a * 30) < 28 && Math.abs(q[1] - b * 30) < 28)); return hollow(s, d) ? 0 : cells.get(k).reduce((m, [a, b, r]) => Math.min(m, Math.hypot(a - s, b - d) - r), 9); };
    return signposts({ guide: this.guide, world: w, clear, names: { bed: 'River bed' }, courses: TRIALS.flatMap((q) => (q.legs || []).filter(([n]) => n !== 'road' && n !== 'west')), goals: [...TRIALS.filter((q) => q.aim && !q.todo).map((q) => ({ text: `${q.n} ${q.name}`, aim: q.aim, near: q.road ? 130 : 330 })), { text: 'Burundi', aim: this.gate.aim, near: 500, far: true }, { text: 'The beach', aim: this.beach.aim, near: 300, far: true }] });
  }
  build() {
    const st = this.stand, yellow = 0, chequered = 1; for (const q of TRIALS) if (q.n !== 7) st.paint('n' + q.n, 512, 256, painted(q.n, q.name)); st.paint('closed', 512, 256, painted('CLOSED', 'Dar es Salaam 1,100 km'));
    // two yellow flags and a board where a trial begins, two chequered ones where it ends; the poles of the gates in the slalom; the six posts beside the earth bank
    const flag = (s, d, h, yaw, size = 1, tone = yellow, of = '') => st.flag(s, d, { h, yaw, size, tone, of }), sign = (n, s, d, yaw, of, size = 1) => st.board(n, s, d, { yaw, size, of });
    for (const q of TRIALS) if (q.P && !q.todo) {
      const n = q.P.length - 1; for (const [i, tone] of [[0, yellow], [n, chequered]]) { const [u, v] = this.dir(q, i), [s, d] = q.P[i], a = Math.atan2(v, u); for (const e of [-1, 1]) flag(s - v * 3.3 * e, d + u * 3.3 * e, 2.3, a + Math.PI / 2 * e, 1.25, tone, q.id); if (!i) sign('n' + q.n, s + v * 5.1 + u * 0.6, d - u * 5.1 + v * 0.6, a - Math.PI / 2, q.id); }
      if (q.gates) q.gates.forEach(([s, d], k) => { if (!k || k === q.gates.length - 1) return; const i = q.P.findIndex((p) => p[0] === s && p[1] === d), [u, v] = this.dir(q, i); for (const e of [-LANE, LANE]) st.pole(s - v * e, d + u * e, { r: [0.038, 0.029], band: [1.03, 2.06], wide: 0.057, of: q.id, pen: 10 }); });
    }
    for (const { s, d } of posts(this.world)) st.stake(s, d, { of: 'task', pen: 10 }); { const [s, d] = TRIALS[2].at; sign('n3', s - 7, d + 4.6, -Math.PI / 2, 'rescue'); }
    // behind the start a bar across the road between empty drums, at the other end of the plain the gate, and on the beach the last flags. No flags along the edge any more: thorns close it
    { const s = 13, d = yAt(this.road, s), of = 'west', on = [-2.9, 2.9].flatMap((e) => [[0, 0], [0.35, 0.72 * Math.sign(e)]].map(([a, b]) => st.drum(s + a, d + e + b, { of }))); const bar = st.bar(s, d, [on[0], on[2]], { of }); this.bar = { get k() { return +bar.down; }, up: () => st.again(of, true) }; sign('closed', s + 0.2, d + 5.3, Math.PI / 2, of, 1.5); }      // k: 0 as long as the bar lies across the road
    { const s = GATE, d = yAt(this.road, s); for (const e of [-1, 1]) for (const k of [0, 5, 10]) flag(s - k, d + e * (4.0 + 0.02 * k), 2.6, Math.PI / 2 * e, 1.35, k ? yellow : chequered); }
    for (const k of [0, 6, 12, 18]) for (const e of [-1, 1]) { const { s, d } = this.spot(this.end0 - k, e * (4.4 + 0.15 * k)); flag(s, d, 2.8, Math.PI / 2 * e, 1.5, k ? yellow : chequered); }
    this.guides = this.signs(); for (const q of pictures(this.guides)) st.paint(...q); for (const g of this.guides) st.put('board', g.s, g.d, g.parts, { yaw: g.yaw, h: g.h, pts: g.pts, r: 0.5, flat: true });      // the signposts
    this.scene.add(this.group);
  }
}
/** From how far off the card of a trial comes up, m. */
const reach = (q) => q.far || (q.id === 'rescue' ? 24 : q.road ? 27 : 17);
/** How far to the left the road runs at s. */
const yAt = (T, s) => { let i = 0; while (i < T.n && T.S[i] < s) i++; return T.D[i]; };
/** A smooth line through the gates, a point every half metre, and the gates themselves among them. */
function curve(G) {
  const P = [], at = (i) => G[clamp(i, 0, G.length - 1)]; for (let i = 0; i < G.length - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2)); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); P.push(k ? [f(0), f(1)] : [...b]); } } P.push([...G.at(-1)]); return P;
}
export { GATE };
