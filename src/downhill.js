/* What there is to do on the way down from the Abra del Acay, April 1994: five trials that pay for what somebody does well and fine nobody (docs/DESIGN.md, rule 3). A bowl of snow to play in, five hairpins, a brook that has frozen, a train that does not wait, and a lap on the salt.
 * climb.js keeps them in its list with the six of the way up. Each has begin(C, r), step(C, r, dt), which says 'over' or 'off' when that is so, and points(task), what it comes to. C: the Climb, r: its run.
 *   bowl: five gates, fourteen points each, and two and a half for every metre in the air off the lip. No clock.
 *   zigzag: eight points for each bend that is driven round, and sixty for the time. Straight down through the snow is quicker and leaves the bends out.
 *   brook: white ice holds, black ice is thin. Whoever is quick is over it before it breaks (Ice).
 *   train: be at the second crossing before it is. It keeps its speed, whatever happens (Train).
 *   salt: once round, flat out. */
import { clamp, smooth, noise, DS, DD, ND, HALF } from './world.js'; import { BENDS, END, metre, RAILWAY } from './andes.js'; import { trace } from './yard.js'; import { axis, cleft, gap, LAP, LIP, SALT, THIN, mid } from './descent.js'; export { RAILWAY };
const G = (o) => Object.assign(o, { pays: true });
/** The gates in the bowl: metre of the strip, how far beside its middle, and where that is. */
export const GATES = [[1264, 1], [1240, 8], [1215, -9], [1190, 9], [1166, -7]].map(([s, e]) => [s, mid(s) + e]);
export const LINE = trace(LAP);
/** Where one has to come past on the lap, in this order: [s, d, half its width along d or s, 1 when it lies across the short side]. */
export const POSTS = [[330, -48, 9, 0], [510, -6, 11, 1], [300, 36, 8, 0], [70, -6, 11, 1]];
/** Metres of the railway where the two crossings lie, and the train's speed, m/s, and its cars, m. */
const at = (s, d) => { let e = 1e9, k = 0; for (let i = 0; i <= RAILWAY.n; i++) { const r = (RAILWAY.S[i] - s) ** 2 + (RAILWAY.D[i] - d) ** 2; if (r < e) { e = r; k = i; } } return k * RAILWAY.step; };
export const CROSS = [at(556, 62), at(113, 59)], SPEED = 15.2, CARS = [11.6, ...Array(7).fill(11.2)], LONG = CARS.reduce((a, b) => a + b + 0.7, 0);
const said = (n, a, b) => (n === 1 ? a : b);

export const LOWER = [
  G({ id: 'bowl', n: 7, name: 'The bowl', from: metre(1264, -55), sill: 1266, brief: 'A bowl full of snow, and nothing in it that could hurt her. Five gates pay fourteen points each, and the lip at its lower end two and a half for every metre you fly. No clock. The stakes show the road, for whoever does not want to play.',
    points: (t) => (t.gates || 0) * 14 + Math.min(30, 2.5 * (t.leap || 0)),
    begin(C, r) { r.done = new Set(); r.fly = null; C.S.task.gates = C.S.task.leap = 0; r.x = [C.truck.p[0] + 1, -C.truck.p[2]]; this.step(C, r, 0); },
    step(C, r, dt) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2], [a, b] = r.x; r.x = [s, d];
      GATES.forEach(([p, q], i) => { if (r.done.has(i) || !((a > p && s <= p) || (a < p && s >= p))) return; const f = (p - a) / (s - a || 1), e = b + (d - b) * f - q; if (Math.abs(e) > 2.9) return; r.done.add(i); t.gates = r.done.size; C.noise('gate', 0.8, null, { n: i }); C.say(t.gates === 5 ? 'All five gates. Now the lip!' : `${t.gates} of 5.`, 1.6); });
      const up = !T.wheel.some((W) => W.contact) && !T.track?.side?.some((q) => q.wheels.some((w) => w.contact)); if (up && !r.fly && s < LIP + 2 && s > LIP - 12) r.fly = [s, d, 0]; if (r.fly) { r.fly[2] += dt; if (!up) { const far = Math.hypot(s - r.fly[0], d - r.fly[1]); if (r.fly[2] > 0.25 && far > t.leap) { t.leap = far; C.S.leap = Math.max(C.S.leap || 0, far); C.noise('land', clamp(far / 14, 0.3, 1), null); } r.fly = null; } }
      if (s > 1292) return 'off'; return s < LIP - 27 && !r.fly && Math.abs(d) < 80 ? 'over' : 0;
    },
    tells: (t) => `${t.gates} ${said(t.gates, 'gate', 'gates')}${t.leap > 1 ? `, and ${t.leap.toFixed(1)} metres through the air` : ''}` }),
  G({ id: 'zigzag', n: 8, name: 'The zigzag', from: metre(1112, 25), sill: 1112, par: 66, brief: 'Five hairpins down to the cleft, and banks of snow that catch you if you come in too fast. Every bend you drive round pays eight points, and the clock pays sixty. Straight down through the snow is quicker, but the bends you leave out pay nothing.',
    points: (t) => 8 * (t.bends || 0) + clamp(60 - 1.1 * Math.max(0, t.t - t.stage.par), 0, 60),
    begin(C, r) { r.done = new Set(); C.S.task.bends = 0; },
    step(C, r) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2]; BENDS.forEach((b, i) => { if (!r.done.has(i) && Math.hypot(s - b.s, d - (b.d + 10.5 * b.side)) < 5.5) { r.done.add(i); t.bends = r.done.size; C.noise('gate', 0.6, null, { n: i }); } });
      if (s > 1140) return 'off'; return s < 868 ? 'over' : 0;
    },
    tells: (t) => `${t.bends} of 5 bends` }),
  G({ id: 'brook', n: 9, name: 'The frozen brook', from: metre(856, 4), par: 75, brief: 'The sun never gets down here, and the brook has frozen from wall to wall. White ice holds. Black ice is thin, and the water runs under it: slowly along the white, or fast over the black, and hope.',
    points: (t) => 40 + 60 * Math.max(0, 1 - (t.holes || 0) / 7) - 0.4 * Math.max(0, t.t - t.stage.par),
    begin(C) { C.S.task.holes = 0; },
    step(C, r) { const s = C.truck.p[0]; C.S.task.holes = Math.max(C.S.task.holes, C.ice.holes); if (s > 872) return 'off'; return s < 690 ? 'over' : 0; },
    tells: (t) => (t.holes ? `${t.holes} ${said(t.holes, 'hole', 'holes')} in the ice` : 'and dry feet') }),
  G({ id: 'train', n: 10, name: 'Beside the train', from: metre(541, 67), par: 40, brief: 'The railway to the clouds, and today’s train is behind you. Its line is in the way of ours: there is one more crossing, a third of a mile on. Be there first, or wait until all of it has gone by. It does not stop for anybody.',
    points: (t) => (t.won ? 60 + 40 * clamp(t.lead / 5, 0, 1) : t.lost ? 40 : 20),
    begin(C, r) { C.train.start(); Object.assign(C.S.task, { won: false, lost: false, lead: 0 }); r.told = 0; },
    step(C, r, dt) {
      const T = C.truck, t = C.S.task, s = T.p[0], d = -T.p[2], N = C.train; if (!t.won && !t.lost) { if (N.u > CROSS[1] - 1) { t.lost = true; C.say('The train was first. Now it takes its time.', 3.5); } else if (s < 128 && d < 60.5) { t.won = true; t.lead = (CROSS[1] - N.u) / SPEED; C.say(`There first, by ${t.lead.toFixed(1)} seconds!`, 3); } else if (!r.told && t.t > 6 && N.u + 9 > at(s, 59)) { r.told = 1; C.chat('It is beside us. Come on, come on!', 3); } }
      void dt; if (s > 585) return 'off'; return (t.won || t.lost) && d < 48 ? 'over' : d < 47 && s < 520 ? 'off' : 0;
    },
    tells: (t) => (t.won ? `first by ${t.lead.toFixed(1)} s` : 'the train was first') }),
  G({ id: 'salt', n: 11, name: 'The salt', from: END - 9, par: 62, brief: 'Eleven miles of salt, as flat as a table and as hard as a road. Once round the flags, as fast as she goes. She slides here, but slowly, and there is nothing to run into. Only the dark patches are wet, and hold her back.', tank: 'Eleven miles of salt, as flat as a table. Once round the flags, as fast as she goes.',
    points: (t) => 100 - 1.4 * Math.max(0, t.t - t.stage.par),
    begin(C, r) { r.next = 0; r.x = null; },
    step(C, r) {
      const T = C.truck, s = T.p[0], d = -T.p[2], was = r.x || [s, d]; r.x = [s, d]; if (r.next < 4) { const [p, q, w, turn] = POSTS[r.next], hit = turn ? (was[1] - q) * (d - q) <= 0 && Math.abs(s - p) < w : (was[0] - p) * (s - p) <= 0 && Math.abs(d - q) < w; if (hit) { r.next++; C.noise('gate', 0.7, null, { n: r.next }); } } else if (was[0] < 144 && s >= 144 && Math.abs(d + 48) < 12) { const k = 'ct-lap-94', best = +C.store(k) || 0, t = C.S.task.t; r.best = best; if (!best || t < best) C.store(k, t.toFixed(2)); C.S.task.old = best; return 'over'; }
      return s > 560 || d > 56 || s < -300 || d < -330 ? 'off' : 0;
    },
    tells: (t) => (t.old ? (t.t < t.old ? `your best so far, it was ${t.old.toFixed(1)} s` : `your best is ${t.old.toFixed(1)} s`) : '') }),
];

// ---------- the ice ----------
/** Black ice: the brook runs under it, and it holds for a moment only. Where a wheel has stood on it for four tenths of a second it breaks, a hole a metre and more wide and a foot deep. */
export class Ice {
  constructor({ world, noise, splash }) { Object.assign(this, { w: world, noise, splash }); this.load = new Map(); this.list = []; this.holes = 0; const { black, glass } = world; for (let i = Math.round(THIN.s0 / DS) - 40; i < THIN.s1 / DS + 40; i++) for (let j = 0; j < ND; j++) { const k = i * ND + j; if (glass[k] > 120) black[k] = 255 * thin(i * DS, j * DD - HALF); } world.waterY = (x, z) => (this.list.length && x > THIN.s0 - 8 && x < THIN.s1 + 8 && this.list.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.4) ? axis(x) - 0.13 : -1e9); }
  reset() { for (const q of this.list) for (const [k, g, b] of q.was) { this.w.glass[k] = g; this.w.black[k] = b; } this.list.length = 0; this.load.clear(); this.holes = 0; }
  /** Every sixtieth of a second, for whoever drives there. */
  step(T, dt) {
    if (T.p[0] < THIN.s0 - 9 || T.p[0] > THIN.s1 + 9) return; const W = this.w, heavy = T.S.mass > 4000 ? 3 : 1; for (const q of T.track ? T.track.side.flatMap((s) => s.wheels) : T.wheel) { if (!q.contact) continue; const s = q.c[0], d = -q.c[2], k = W.cell(s, d); if (W.glass[k] < 110) { if (this.list.length && Math.abs(T.speed) < 3 && T.input.throttle > 0.2) { const g = T.gear < 0 ? -0.75 : 0.75, a = s + T.R[2] * g, b = d - T.R[8] * g, n = W.cell(a, b); if (W.glass[n] > 110) this.press(a, b, dt * heavy, q); } continue; } if (W.black[k] < 110) continue;      // in a hole already: whoever drives on breaks his way through, edge by edge
      this.press(s, d, dt * heavy, q); }
  }
  press(s, d, dt, q) { const id = Math.round(s / 0.9) * 1000 + Math.round(d / 0.9), l = (this.load.get(id) || 0) + dt; this.load.set(id, l); if (l > 0.12 && l - dt <= 0.12) this.noise('crack', 0.6, [...q.c], {}); if (l > 0.40) this.gives(s, -d); }
  gives(x, z) {
    const W = this.w, r = 0.95 + 0.35 * Math.abs(noise(x * 1.7, z * 1.7)), was = [], i0 = Math.round((x - r - 0.3) / DS), i1 = Math.round((x + r + 0.3) / DS); for (let i = i0; i <= i1; i++) for (let j = Math.round((-z - r - 0.3 + HALF) / DD); j <= (-z + r + 0.3 + HALF) / DD; j++) { const e = Math.hypot(i * DS - x, j * DD - HALF + z) + 0.10 * noise(i * 0.9, j * 0.9), k = i * ND + j; if (e > r || !W.glass[k]) continue; was.push([k, W.glass[k], W.black[k]]); W.h[k] = Math.min(W.h[k], axis(i * DS) - (0.32 + 0.05 * noise(i * 0.4, j * 0.4)) * smooth(r, r - 0.6, e)); W.glass[k] = W.black[k] = 0; W.soft[k] = 0.02; } if (!was.length) return;
    W.mark(i0 - 1, i1 + 1); this.list.push({ x, z, r, was }); this.holes++; for (const k of [...this.load.keys()]) if (Math.hypot(Math.floor(k / 1000 + 0.5) * 0.9 - x, 0) < r) this.load.delete(k); this.noise('break', 1, [x, axis(x), z], {}); this.splash?.(x, axis(x) - 0.1, z);
  }
}
/** Where the ice is thin, 0 to 1: all over the lower stretch but for a path of white ice, four and a half metres wide, that goes from one wall to the other and back. */
export function thin(s, d) { const e = smooth(THIN.s0 - 3, THIN.s0 + 2, s) * smooth(THIN.s1 + 3, THIN.s1 - 2, s); if (e <= 0) return 0; const g = gap(s), way = cleft(s) + (g - 2.5) * 0.9 * Math.sin((s - THIN.s0) / (THIN.s1 - THIN.s0) * 4.6 + 0.4); return e * smooth(2.1, 2.6, Math.abs(d - way) + 0.25 * noise(s * 0.9, d * 0.9)); }

// ---------- the train ----------
/** Where it is, and what it does to somebody in its way. u: metre of the railway at which its nose is. How it looks is in train.js. */
export class Train {
  constructor({ world, truck, noise }) { Object.assign(this, { w: world, truck, noise }); this.on = false; this.u = 0; this.hit = 0; }
  reset() { this.on = false; this.u = 0; this.hit = 0; }
  /** It is as far behind the first crossing as somebody needs who has just driven over it. */
  start() { this.on = true; this.u = CROSS[0] - 34; this.hit = 0; this.horn = 0.2; }
  at(u) { const q = clamp(u / RAILWAY.step, 0, RAILWAY.n), i = Math.round(q); return { s: RAILWAY.S[i], d: RAILWAY.D[i], yaw: Math.atan2(RAILWAY.TD[i], RAILWAY.TS[i]) }; }
  step(dt) {
    if (!this.on) return; const was = this.u; this.u += SPEED * dt; if (this.u - LONG > RAILWAY.len - 2) { this.on = false; return; } this.hit -= dt; if ((this.horn -= dt) < 0) { this.horn = 1e9; const n = this.at(this.u); this.noise('horn', 1, [n.s, SALT + 3, -n.d], {}); } if (was < CROSS[1] - 95 && this.u >= CROSS[1] - 95) this.horn = 0;      // before every crossing it blows its horn
  }
  /** Every step of the physics, before the truck takes it. */
  tick() {
    if (!this.on) return; const T = this.truck, s = T.p[0], d = -T.p[2]; if (Math.abs(d - 59) > 9 && s < 520) return; let far = 1e9, k = 0; const i0 = Math.max(0, Math.round((this.u - LONG) / RAILWAY.step)), i1 = Math.min(RAILWAY.n, Math.round(this.u / RAILWAY.step)); for (let i = i0; i <= i1; i += 4) { const e = Math.hypot(RAILWAY.S[i] - s, RAILWAY.D[i] - d); if (e < far) { far = e; k = i; } } if (far > 5.5) return;
    // the corners of the truck against a box three metres wide that comes along the rails
    const c = [RAILWAY.TS[k], RAILWAY.TD[k]], n = [-c[1], c[0]], x0 = RAILWAY.S[k], y0 = RAILWAY.D[k], M = T.S.mass, side = Math.sign((s - x0) * n[0] + (d - y0) * n[1]) || 1; let deep = 0, spot = null; for (const [a, b] of [[0.9, 2.2], [-0.9, 2.2], [0.9, -2.2], [-0.9, -2.2], [0.9, 0], [-0.9, 0], [0, 2.3], [0, -2.3]]) { const p = T.point([a, 0, b]), v = (p[0] - x0) * n[0] + (-p[2] - y0) * n[1], along = (p[0] - RAILWAY.S[i1]) * RAILWAY.TS[i1] + (-p[2] - RAILWAY.D[i1]) * RAILWAY.TD[i1], in_ = 1.5 - side * v; if (in_ > deep && along < 0.4) { deep = in_; spot = [a, 0, b]; } } if (!spot) return;
    const v = T.velAt(spot), out = v[0] * n[0] * side - v[2] * n[1] * side, go = v[0] * c[0] - v[2] * c[1], push = clamp(M * (16 * deep - 3 * out), 0, 15 * M), drag = clamp(M * 2 * (SPEED - go), -2 * M, 6 * M); (T.extra ||= []).push({ f: [n[0] * side * push + c[0] * drag, 0.10 * push, -(n[1] * side * push + c[1] * drag)], r: spot });
    if (this.hit < 0) { T.bump?.('body', 1, spot); T.mark?.(spot, 0.7, 0.8, 1, [n[0] * side, 0.1, -n[1] * side]); T.hurt(6); T.knock = 1; this.noise('ram', 1, T.point(spot), {}); this.hit = 0.6; this.struck = true; } T.still = false;
  }
}
/** Where somebody plays, in the bowl and on the ice between the walls, a hand steadies him when he leans too far, or every third slide into a drift would end on his side. Nothing real does that (ASSUMED, for the fun of it, as after the blow of the rhino, warden.js); whoever is over already is not lifted up. */
export function hand(T) {
  const s = T.p[0]; if (T.track || !((s > 690 && s < 850) || (s > 1090 && s < 1290)) || T.R[4] < 0.45) return; const roll = Math.atan2(T.R[3], T.R[4]), a = Math.abs(roll); if (a < 0.14) return; const M = T.S.mass, up = [T.R[1], T.R[4], T.R[7]], f = -clamp((15 * Math.sign(roll) * smooth(0.14, 0.45, a) + 6 * T.om[2]) * M / 3.9, -11 * M, 11 * M); (T.extra ||= []).push({ f: up.map((e) => e * f), r: [0.7, 0, 0] }, { f: up.map((e) => -e * f), r: [-0.7, 0, 0] });
}
