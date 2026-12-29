/* What there is to do on the way down from the Abra del Acay, April 1994: five trials that pay for what somebody does well and fine nobody (docs/DESIGN.md, rule 3). A bowl of snow to play in, five hairpins, a brook that has frozen, a train that does not wait, and a lap on the salt.
 * climb.js keeps them in its list with the six of the way up. Each has begin(C, r), step(C, r, dt), which says 'over' or 'off' when that is so, and points(task), what it comes to. C: the Climb, r: its run.
 *   bowl: five gates, fourteen points each, and two and a half for every metre in the air off the lip. No clock.
 *   zigzag: eight points for each bend that is driven round, and sixty for the time. Straight down through the snow is quicker and leaves the bends out.
 *   brook: white ice holds, black ice is thin. Whoever is quick is over it before it breaks (Ice).
 *   train: be at the second crossing before it is. It runs as it runs, whatever happens (Train).
 *   salt: once round, flat out. */
import { clamp, lerp, smooth, noise, DS, DD, ND, HALF } from './world.js'; import { BENDS, END, metre, RAILWAY } from './andes.js'; import { trace } from './yard.js'; import { axis, LAP, LIP, SALT, THIN, mid } from './descent.js'; import { steady, level } from './steady.js'; import { here, SEA as LOW } from './coast.js'; export { RAILWAY }; import { clock } from './points.js';
const G = (o) => Object.assign(o, { pays: true });
/** The gates in the bowl: metre of the strip, how far beside its middle, and where that is. The last one stands fifty metres before the lip: it was twenty, and whoever came through it at a walk went over the lip at a walk. The owner: "need more runup to the ski jump". */
export const GATES = [[1264, 1], [1247, -4], [1229, 3], [1211, -5], [1193, -2]].map(([s, e]) => [s, mid(s) + e]);
export const LINE = trace(LAP);
/** Where one has to come past on the lap, in this order: [s, d, half its width along d or s, 1 when it lies across the short side]. */
export const POSTS = [[330, -48, 9, 0], [510, -6, 11, 1], [300, 36, 8, 0], [70, -6, 11, 1]];
/** Metres of the railway where the two crossings lie, and the cars of the train, m. PACE: how fast it runs, m/s, first and then, from metre EASES of its line on, with steam shut off for the crossing. So its engine is beside somebody who holds [W] from the fifth second to the thirteenth, and he is over the crossing by a hair before it: at an even speed it was either behind him all the way or not to be beaten. */
const at = (s, d) => { let e = 1e9, k = 0; for (let i = 0; i <= RAILWAY.n; i++) { const r = (RAILWAY.S[i] - s) ** 2 + (RAILWAY.D[i] - d) ** 2; if (r < e) { e = r; k = i; } } return k * RAILWAY.step; };
export const CROSS = [at(556, 62), at(113, 59)], PACE = [17.5, 15.4], EASES = [300, 340], BACK = 20, CARS = [11.6, ...Array(7).fill(11.2)], LONG = CARS.reduce((a, b) => a + b + 0.7, 0);
const said = (n, a, b) => (n === 1 ? a : b);
/** What your co-driver says at each gate of the lap: which one it was, and where the next one is. */
const GATE = [['One', 'Now the long bend to the left.'], ['Two', 'And back along the rails.'], ['Three', 'Left again, at the far end.'], ['Four', 'And home!']];

/** What he calls before each of the five bends of the zigzag. The first one is a left-hander, and they take turns. */
const TURN = ['Left, tight!', 'Right! Brake before it, not in it.', 'Left! Let her run out wide.', 'Right, snow on the inside!', 'Last one, left. Gently!'];

export const LOWER = [
  G({ id: 'bowl', n: 7, name: 'The bowl', from: metre(1264, -55), sill: 1266, clock: false, after: 0.8, brief: 'Nothing in this bowl can hurt her. Through the five gates, then over the lip at the bottom: the further you fly, the better. No clock. The stakes show the road, for whoever does not want to play.', word: (t) => (t.leap > 10 ? 'Do that again, and I walk.' : ''),
    points: (t) => (t.gates || 0) * 14 + Math.min(30, 2.5 * (t.leap || 0)),
    begin(C, r) { r.done = new Set(); r.fly = null; C.S.task.gates = C.S.task.leap = 0; r.x = [C.truck.p[0] + 1, -C.truck.p[2]]; this.step(C, r, 0); },
    step(C, r, dt) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2], [a, b] = r.x; r.x = [s, d];
      GATES.forEach(([p, q], i) => { if (r.done.has(i) || !((a > p && s <= p) || (a < p && s >= p))) return; const f = (p - a) / (s - a || 1), e = b + (d - b) * f - q; if (Math.abs(e) > 2.9) return; r.done.add(i); t.gates = r.done.size; C.noise('gate', 0.8, null, { n: i }); C.call(t.gates === 5 ? 'All five gates. Foot down, and over the lip!' : `${t.gates} of 5.`, 1.6); });
      const up = !T.wheel.some((W) => W.contact) && !T.track?.side?.some((q) => q.wheels.some((w) => w.contact)); if (up && !r.fly && s < LIP + 2 && s > LIP - 12) r.fly = [s, d, 0]; if (r.fly) { const n = r.fly[2]; r.fly[2] += dt; if (up && n < 0.14 && r.fly[2] >= 0.14) C.leap?.snaps((x, z) => C.world.height(x, z)); if (!up) { const far = Math.hypot(s - r.fly[0], d - r.fly[1]); if (r.fly[2] > 0.25 && far > 3 && far > (r.framed || 0) && C.album?.develop('The bowl', `Over the lip, ${far.toFixed(0)} metres through the air, Abra del Acay, April 1994`)) r.framed = far; else C.album?.drop(); if (r.fly[2] > 0.25 && far > t.leap) { t.leap = far; C.S.leap = Math.max(C.S.leap || 0, far); C.leap?.marked('bowl', far); C.noise('land', clamp(far / 14, 0.3, 1), null); } r.fly = null; } }
      if (s > 1292) return 'off'; return s < LIP - 27 && !r.fly && Math.abs(d) < 80 ? 'over' : 0;
    },
    tells: (t) => `${t.gates} ${said(t.gates, 'gate', 'gates')}${t.leap > 1 ? `, and ${t.leap.toFixed(1)} metres through the air` : ''}` }),
  G({ id: 'zigzag', n: 8, name: 'The zigzag', from: metre(1096, 41), sill: 1096, par: 60, calls: true, brief: 'Five hairpins down to the cleft, against the clock. The snow banks catch you. Straight down is quicker, but a bend you leave out pays nothing.',
    points: (t) => 8 * (t.bends || 0) + clamp(60 - 1.1 * Math.max(0, t.t - t.stage.par), 0, 60),
    begin(C, r) { r.done = new Set(); r.told = new Set(); C.S.task.bends = 0; },
    step(C, r) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2]; { const i = BENDS.findIndex((b) => b.u > C.u + 4), far = i < 0 ? 1e9 : BENDS[i].u - C.u; if (C.near < 14 && T.speed > 2 && far < 10 + 2.2 * T.speed && !r.told.has(i)) { r.told.add(i); C.call(TURN[i], 1.8); } }      // one short call before each bend, as long as she is on the road
      BENDS.forEach((b, i) => { if (!r.done.has(i) && Math.hypot(s - b.s, d - (b.d + 10.5 * b.side)) < 5.5) { r.done.add(i); t.bends = r.done.size; C.noise('gate', 0.6, null, { n: i }); } });
      if (s > 1140) return 'off'; return s < 886 ? 'over' : 0;      // behind its last bend, some way before the cleft: there one looks at the crack in the mountain, and not at a slip of paper
    },
    tells: (t) => `${t.bends} of 5 bends` }),
  G({ id: 'brook', n: 9, name: 'The frozen brook', from: metre(856, 4), par: 75, brief: 'The sun never gets down here, and the brook has frozen from wall to wall. White ice holds. Black ice is thin, and the water runs under it: slowly along the white, or fast over the black, and hope.',
    points: (t) => 40 + 60 * Math.max(0, 1 - (t.holes || 0) / 7) - 0.4 * Math.max(0, t.t - t.stage.par),
    begin(C) { C.S.task.holes = 0; },
    step(C, r) { const s = C.truck.p[0]; C.S.task.holes = Math.max(C.S.task.holes, C.ice.holes); if (s > 872) return 'off'; return s < 690 ? 'over' : 0; },
    tells: (t) => (t.holes ? `${t.holes} ${said(t.holes, 'hole', 'holes')} in the ice` : 'and dry feet'), word: (t) => (t.holes > 3 ? 'Now my feet are wet.' : '') }),
  G({ id: 'train', n: 10, name: 'Race the train', go: 'It is a race! Beat the train to the crossing!', from: metre(541, 67), par: 40, races: true, brief: 'The train is right behind you, and its rails cross our road once more, 420 metres on. Be there first, foot flat. If not, wait until all of it has gone by: it does not stop for anybody.',
    points: (t) => (t.won ? 70 + 30 * clamp(t.lead / 1.2, 0, 1) : t.lost ? 40 : 20), word: (t) => (t.won ? 'He is still blowing that horn.' : t.lost ? 'He has waved to us. He wins every day.' : ''),
    begin(C, r) { C.train.start(); Object.assign(C.S.task, { won: false, lost: false, lead: 0 }); r.told = 0; },
    step(C, r, dt) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2], N = C.train; if (!t.won && !t.lost) { if (N.u > CROSS[1] - 1) { t.lost = true; C.say('The train was first. Now it takes its time.', 3.5); } else if (s < 128 && d < 60.5) { t.won = true; t.lead = N.eta(); C.call(`There first, by ${t.lead.toFixed(1)} seconds!`, 3); } else if (!r.told && t.t > 6 && N.u + 9 > at(s, 59)) { r.told = 1; C.call('It is beside us. Come on, come on!', 3); } else if (!r.near && s < 300 && s > 180) { r.near = 1; C.call(N.u < at(s, 59) + 4 ? 'There is the crossing! Do not lift!' : 'It is ahead of us! Faster!', 2.4); } }
      if (N.on && r.told !== 2 && s < 200 && s > 124 && d > 60 && T.speed > 3) { const e = (s - 118) / T.speed, a = N.eta(); if (e > a - 1.2 && e < a + LONG / PACE[1] + 0.8) { r.told = 2; C.say('Stop! Wait for it, let it go by!', 3); } }      // both would be there at once
      { const f = this.beside(C, N, s, d); if (f) C.S.wish = f; } void dt; if (s > 585) return 'off'; return (t.won || t.lost) && d < 48 ? 'over' : d < 47 && s < 520 ? 'off' : 0;
    },
    /** While the engine runs beside her the eye swings round a little, so that one sees it: until then it was only a number in the corner. */
    beside(C, N, s, d) { const g = N.gap(), W = this.look ||= { yaw: 0, up: 0.02, far: 1.6, secs: 1.8 }; if (!N.on || d < 63 || s < 190 || g < -34 || g > 26) return null; W.yaw = 0.20 * smooth(26, 14, g) * smooth(-34, -20, g); return W; },
    tells: (t) => (t.won ? `first by ${t.lead.toFixed(1)} s` : 'the train was first') }),
  G({ id: 'salt', n: 11, name: 'The salt', go: 'Go! Gate one lies straight ahead!', from: END - 9, par: 62, races: true, brief: 'Eleven miles of salt, as flat as a table and as hard as a road. The lap starts at the yellow flags: through the gates 1 to 4 and home, as fast as she goes. Only the dark patches are wet, and hold her back.', tank: 'Eleven miles of salt, as flat as a table. The lap starts at the yellow flags: through the gates 1 to 4 and home, as fast as she goes.',
    points: (t) => 100 - 1.4 * Math.max(0, t.t - t.stage.par),
    begin(C, r) { r.next = 0; r.x = null; C.S.task.top = 0; },
    step(C, r) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2], was = r.x || [s, d], line = was[0] < 144 && s >= 144 && Math.abs(d + 48) < 12; r.x = [s, d]; t.top = Math.max(t.top, T.speed * 3.6);
      if (r.next < 4) { const [p, q, w, turn] = POSTS[r.next], hit = turn ? (was[1] - q) * (d - q) <= 0 && Math.abs(s - p) < w : (was[0] - p) * (s - p) <= 0 && Math.abs(d - q) < w; if (hit) { C.noise('gate', 0.7, null, { n: ++r.next }); C.call(`${GATE[r.next - 1][0]}, ${clock(t.t)}. ${GATE[r.next - 1][1]}`, 3); } if (line && t.t > 8) { r.next = 0; t.t = t.top = 0; C.say('You have left a gate out. The lap begins again here.', 4); } }
      else if (line) { const k = 'ct-lap-94', best = +C.store(k) || 0; r.best = best; if (!best || t.t < best) C.store(k, t.t.toFixed(2)); t.old = best; return 'over'; }
      return s > 560 || d > 56 || s < -300 || d < -330 ? 'off' : 0;
    },
    tells: (t) => `${Math.round(t.top)} km/h at the most${t.old ? (t.t < t.old ? `, and your best lap so far, it was ${clock(t.old, true)}` : `. Your best lap is ${clock(t.old, true)}`) : ''}` }),
];

// ---------- the ice ----------
/** Black ice: the brook runs under it, and it holds for a moment only. Where wheels have stood on it for a quarter of a second it breaks, a hole a metre and more wide and a foot deep: the front one cracks it and the back one goes through, but for whoever drives at 26 km/h or faster. */
export class Ice {
  constructor({ world, noise, splash }) { Object.assign(this, { w: world, noise, splash }); this.load = new Map(); this.list = []; this.holes = 0; world.waterY = (x, z) => (here(x) ? LOW : this.list.length && x > THIN.s0 - 8 && x < THIN.s1 + 8 && this.list.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.4) ? axis(x) - 0.13 : -1e9); }
  reset() { for (const q of this.list) for (const [k, g, b] of q.was) { this.w.glass[k] = g; this.w.black[k] = b; } this.list.length = 0; this.load.clear(); this.holes = 0; }
  /** Every sixtieth of a second, for whoever drives there. */
  step(T, dt) {
    if (T.p[0] < THIN.s0 - 9 || T.p[0] > THIN.s1 + 9) return; const W = this.w, heavy = T.S.mass > 4000 ? 3 : 1; for (const q of T.track ? T.track.side.flatMap((s) => s.wheels) : T.wheel) { if (!q.contact) continue; const s = q.c[0], d = -q.c[2], k = W.cell(s, d); if (W.glass[k] < 110) { if (this.list.length && Math.abs(T.speed) < 3 && T.input.throttle > 0.2) { const g = T.gear < 0 ? -0.75 : 0.75, a = s + T.R[2] * g, b = d - T.R[8] * g, n = W.cell(a, b); if (W.glass[n] > 110) this.press(a, b, dt * heavy, q); } continue; } if (W.black[k] < 110) continue;      // in a hole already: whoever drives on breaks his way through, edge by edge
      this.press(s, d, dt * heavy, q); }
  }
  press(s, d, dt, q) { const id = Math.round(s / 0.9) * 1000 + Math.round(d / 0.9), l = (this.load.get(id) || 0) + dt; this.load.set(id, l); if (l > 0.07 && l - dt <= 0.07) this.noise('crack', 0.6, [...q.c], {}); if (l > 0.28) this.gives(s, -d); }
  gives(x, z) {
    const W = this.w, r = 0.95 + 0.35 * Math.abs(noise(x * 1.7, z * 1.7)), was = [], i0 = Math.round((x - r - 0.3) / DS), i1 = Math.round((x + r + 0.3) / DS); for (let i = i0; i <= i1; i++) for (let j = Math.round((-z - r - 0.3 + HALF) / DD); j <= (-z + r + 0.3 + HALF) / DD; j++) { const e = Math.hypot(i * DS - x, j * DD - HALF + z) + 0.10 * noise(i * 0.9, j * 0.9), k = i * ND + j; if (e > r || !W.glass[k]) continue; was.push([k, W.glass[k], W.black[k]]); W.h[k] = Math.min(W.h[k], axis(i * DS) - (0.32 + 0.05 * noise(i * 0.4, j * 0.4)) * smooth(r, r - 0.6, e)); W.glass[k] = W.black[k] = 0; W.soft[k] = 0.02; } if (!was.length) return;
    W.mark(i0 - 1, i1 + 1); this.list.push({ x, z, r, was }); this.holes++; for (const k of [...this.load.keys()]) if (Math.hypot(Math.floor(k / 1000 + 0.5) * 0.9 - x, 0) < r) this.load.delete(k); this.noise('break', 1, [x, axis(x), z], {}); this.splash?.(x, axis(x) - 0.1, z);
  }
}
// ---------- the train ----------
/** Where it is, and what it does to somebody in its way. u: metre of the railway at which its nose is. How it looks is in train.js. */
export class Train {
  constructor({ world, truck, noise }) { Object.assign(this, { w: world, truck, noise }); this.on = false; this.u = 0; this.hit = 0; }
  reset() { this.on = false; this.u = 0; this.hit = 0; }
  /** It is as far behind the first crossing as somebody needs who has just driven over it. */
  start() { this.on = true; this.u = CROSS[0] - BACK; this.hit = 0; this.horn = 0.2; }
  /** How fast it runs with its nose at metre u of the line, m/s. */
  pace(u = this.u) { return lerp(PACE[0], PACE[1], smooth(EASES[0], EASES[1], u)); }
  /** How long it needs to the second crossing, s; below zero once it is there. */
  eta() { const l = CROSS[1] - this.u; if (l <= 0) return l / PACE[1]; let t = 0; for (let i = 0; i < 12; i++) t += l / 12 / this.pace(this.u + l * (i + 0.5) / 12); return t; }
  /** How far its nose is behind the truck, m; below zero once it has overtaken her. */
  gap() { return at(this.truck.p[0], 59) - this.u; }
  at(u) { const q = clamp(u / RAILWAY.step, 0, RAILWAY.n), i = Math.round(q); return { s: RAILWAY.S[i], d: RAILWAY.D[i], yaw: Math.atan2(RAILWAY.TD[i], RAILWAY.TS[i]) }; }
  step(dt) {
    if (!this.on) return; const was = this.u; this.u += this.pace() * dt; if (this.u - LONG > RAILWAY.len - 2) { this.on = false; return; } this.hit -= dt; if ((this.horn -= dt) < 0) { this.horn = 1e9; const n = this.at(this.u); this.noise('horn', 1, [n.s, SALT + 3, -n.d], {}); } if (was < CROSS[1] - 95 && this.u >= CROSS[1] - 95) this.horn = 0;      // before every crossing it blows its horn
  }
  /** Every step of the physics, before the truck takes it. */
  tick() {
    if (!this.on) return; const T = this.truck, s = T.p[0], d = -T.p[2]; if (Math.abs(d - 59) > 9 && s < 520) return; let far = 1e9, k = 0; const i0 = Math.max(0, Math.round((this.u - LONG) / RAILWAY.step)), i1 = Math.min(RAILWAY.n, Math.round(this.u / RAILWAY.step)); for (let i = i0; i <= i1; i += 4) { const e = Math.hypot(RAILWAY.S[i] - s, RAILWAY.D[i] - d); if (e < far) { far = e; k = i; } } if (far > 5.5) return;
    // the corners of the truck against a box three metres wide that comes along the rails
    const c = [RAILWAY.TS[k], RAILWAY.TD[k]], n = [-c[1], c[0]], x0 = RAILWAY.S[k], y0 = RAILWAY.D[k], M = T.S.mass, side = Math.sign((s - x0) * n[0] + (d - y0) * n[1]) || 1; let deep = 0, spot = null; for (const [a, b] of [[0.9, 2.2], [-0.9, 2.2], [0.9, -2.2], [-0.9, -2.2], [0.9, 0], [-0.9, 0], [0, 2.3], [0, -2.3]]) { const p = T.point([a, 0, b]), v = (p[0] - x0) * n[0] + (-p[2] - y0) * n[1], along = (p[0] - RAILWAY.S[i1]) * RAILWAY.TS[i1] + (-p[2] - RAILWAY.D[i1]) * RAILWAY.TD[i1], in_ = 1.5 - side * v; if (in_ > deep && along < 0.4) { deep = in_; spot = [a, 0, b]; } } if (!spot) return;
    const v = T.velAt(spot), out = v[0] * n[0] * side - v[2] * n[1] * side, go = v[0] * c[0] - v[2] * c[1], push = clamp(M * (16 * deep - 3 * out), 0, 15 * M), drag = clamp(M * 2 * (this.pace() - go), -2 * M, 6 * M); (T.extra ||= []).push({ f: [n[0] * side * push + c[0] * drag, 0.10 * push, -(n[1] * side * push + c[1] * drag)], r: spot });
    if (this.hit < 0) { T.bump?.('body', 1, spot); T.mark?.(spot, 0.7, 0.8, 1, [n[0] * side, 0.1, -n[1] * side]); T.hurt(6); T.knock = 1; this.noise('ram', 1, T.point(spot), {}); this.hit = 0.6; this.struck = true; } T.still = false;
  }
}
/** Where there is snow and ice to play in, from the bowl down to the mouth of the cleft, a hand steadies her when she leans too far, or every third slide into a drift would end on her side. */
export const hand = (T) => { if (T.p[0] > 690 && T.p[0] < 1290) { steady(T); level(T); } };
