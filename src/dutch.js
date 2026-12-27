/* The two Dutch beside their truck, in 1991 (trial 3 on the plain) and in 1993 ("Truck over" on the trail). She lies on her side, and on every photograph of the event people stand round such a truck. So here as well: one of the two waves from afar, the other one shows where the cable belongs, on the high edge of the roof. When it is tight they step back, when she comes down on her wheels both arms go up, and then he gets in and she drives on.
 * They are two more figures of the crew (crew.js, figure.js) in other colours: bodies, clothes and shaders are there already, so nothing has to be loaded for them, and they cost a drawing call each while somebody is near.
 * NOBODY IS EVER HIT. They reckon where each truck will be over the next two seconds, as the people of the villages do (road/folk.js), run out of its way in time, and whatever happens no bodywork gets nearer to them than KEEP. tools/browser/dutchmen.mjs drives at both of them from all sides.
 *
 *   const dutch = new Dutch({ scene, world, truck, ned, model: nedModel, fx, trees, S, foot, look, noise, crew: () => crew, buddy: () => buddy, trucks: () => every truck there is, cam });  dutch.update(dt), dutch.draw() once a picture;  dutch.stand(list): adds where they stand, for whoever goes round them;  dutch.reset() */
import { lerp } from './world.js'; import { Crew } from './crew.js'; import { FOOT, ARM, add, sub, unit, off as square } from './figure.js'; import { outline, off, AHEAD, KEEP, SAFE } from './road/folk.js';
const { hypot, abs, sin, cos, atan2, min, max, PI } = Math, NEAR = 95, TAU = 2 * PI, wrap = (a) => a - TAU * Math.round(a / TAU);      // NEAR: from how many metres on nobody sees them
/** What they wear, by the pieces of the picture (figure.js). The trucks of the Dutch had no colour of their own; an orange shirt and an orange scarf are ASSUMED, and say from afar whose truck it is. */
const DRESS = { him: { shirt: '#a5633f', sleeve: '#a5633f', hat: '#5a4838', seat: '#6f6a58', leg0: '#6f6a58', leg1: '#6f6a58' }, blond: { shirt: '#b7a276', sleeve: '#b7a276', hat: '#a8946a', hair: '#5a3b22', deep: '#3f2917', scarf: '#cf5f22' }, her: { shirt: '#a5633f', sleeve: '#a5633f' }, twin: { shirt: '#a5633f', sleeve: '#a5633f', hat: '#5a4838', hair: '#8a6a3e', deep: '#5f4526', scarf: '#46525e' } };      // twin: if both have to take after the same one
/** Where they stand: metres along her from her middle, towards one of her ends, and to the side her wheels point to. At first, and as long as there is weight on the cable. */
const POST = [[[4.9, 0.5], [3.75, 1.75]], [[7.6, 0.2], [6.9, 1.9]]];

class Man extends Crew {
  /** nr 0: he waves, and is the first to get in again. 1: he shows where the cable goes, thanks you, and drives. */
  constructor(pair, nr, like, o) { super({ ...o, who: like.who, like, guest: true }); this.pair = pair; this.nr = nr; this.fig.dye(DRESS[nr && like.who === pair.men[0].fig.who ? 'twin' : like.who]); this.fig.lit = true; this.mat.envMap = like.mat.envMap; this.mat.envMapIntensity = like.mat.envMapIntensity; this.fear = 0; this.calm = 0; }
  get place() { return [this.out[0], this.out[2]]; }
  /** Stands there from now on, and goes on from there. */
  put(G) { this.reset(); const wild = !this.world.arid; this.marks = { work: (wild ? 0.80 : 0.42) - 0.15 * this.nr, wash: -1, wet: wild ? 0.6 : 0 }; this.seat = 0; this.stand(G); this.jobs = [this.life()]; for (let i = 0; i < 30; i++) this.tick(); this.was.set(this.row); this.out.set(this.row); }

  // ---------- what the hands say ----------
  eyes(what) { this.aim = what === 'truck' ? () => add(this.truck.p, [0, 1, 0], 0.5) : () => { const { S, foot, truck: T } = this.pair; return S.mode === 'foot' ? [foot.x, foot.y + 1.5, foot.z] : add(T.p, [0, 1, 0], 0.5); }; }
  easy(T = 0.6) { for (const s of [0, 1]) this.rest(s, T); this.nod = 0.10; this.tilt = 0; }
  hip(s, T = 0.7) { const o = s ? -1 : 1; this.hold(s, () => ({ p: this.me(o * 0.215, 1.075, -0.015), b: unit(this.dir(o * 0.1, -0.35, 1)), f: 0.45, w: 0, e: 1.1, k: 0 }), T, () => this.dir(o * 0.22, 0, 0.16)); }
  /** A big slow wave with a straight arm, to be seen from sixty metres. */
  wave(s, big = 1) { const t0 = this.t, o = s ? -1 : 1, x = lerp(0.36, 0.19, big), y = lerp(1.50, 1.45, big), r = lerp(0.33, 0.60, big); this.hold(s, () => { const a = lerp(0.12, 0.30, big) + 0.46 * sin((this.t - t0) * lerp(8.6, 5.8, big)); return { p: this.me(o * (x + r * sin(a)), y + r * cos(a), 0.10), b: unit(this.dir(-o * cos(a), sin(a), 0.10)), f: 0.04, w: 0, e: lerp(0.3, 0.05, big), k: 0 }; }, 0.5, () => this.dir(o * 0.10, 0, 0.18)); }      // big 0: only the lower arm, from the elbow; 1: all of it, from the shoulder
  /** Shows with a straight arm where something is; the hand nearer to it does that. */
  points_(what) { const q = what(), s = (q[0] - this.m.x) * cos(this.m.yaw) - (q[2] - this.m.z) * sin(this.m.yaw) > 0 ? 0 : 1; this.hold(s, () => { const S = this.sh[s], d = unit(sub(what(), S)); return { p: add(S, d, 0.605 * this.k), b: unit(square([0, 1, 0], d)), f: 0.10, w: 0, e: 0.05, k: 0 }; }, 0.55, () => this.dir(0, 0, 0.14)); return s; }
  /** Wind in: a hand that goes round above the head. */
  windIn(s) { const o = s ? -1 : 1, t0 = this.t; this.hold(s, () => { const a = (this.t - t0) * 7; return { p: this.me(o * 0.27 + 0.10 * cos(a), 1.90, 0.12 + 0.10 * sin(a)), b: unit(this.dir(-o, 0.15, 0.2)), f: 0.12, w: 0, e: 0.2, k: 0 }; }, 0.5, () => this.dir(o * 0.10, 0, 0.18)); }
  /** Slowly: both hands flat, pressing the air down. */
  hush() { const t0 = this.t; for (const s of [0, 1]) { const o = s ? -1 : 1; this.hold(s, () => ({ p: this.me(o * 0.25, 1.13 + 0.055 * sin((this.t - t0) * 4.6), 0.40), b: unit(this.dir(-o, 0, 0.12)), f: 0.05, w: 0, e: 0.25, k: 0 }), 0.6, () => this.dir(o * 0.10, 0, 0.12)); } }
  /** Both arms up. */
  hurray() { const t0 = this.t; for (const s of [0, 1]) { const o = s ? -1 : 1; this.hold(s, () => ({ p: this.me(o * (0.36 + 0.03 * sin((this.t - t0) * 9 + s)), 1.93 + 0.045 * sin((this.t - t0) * 9 + 0.6 * s), 0.08), b: unit(this.dir(-o, 0.1, 0.25)), f: 0.9, w: 0, e: 0.1, k: 0 }), 0.32, () => this.dir(o * 0.12, 0, 0.16)); } this.nod = -0.12; }

  // ---------- what goes on in his head ----------
  /** Waits so long, or until something changes. Says whether it did. */
  *spell(T) { const t = this.t + T; while (this.t < t) { if (this.pair.phase !== this.now) return true; yield; } return this.pair.phase !== this.now; }
  *life() {
    for (;;) {
      const P = this.pair, G = P.post(this), d = P.phase === 'up' ? 0 : hypot(G.x - this.m.x, G.z - this.m.z); this.now = P.phase; if (d > 0.45) { this.easy(0.4); this.eyes(P.phase === 'taut' ? 'truck' : 'you'); this.go(G, { v: P.phase === 'taut' ? 2.3 : d > 4 ? 2.6 : 1.5 }); yield* this.till(); continue; }
      yield* this[`_${P.phase}`](); yield;
    }
  }
  /** Turns on the spot, if it is worth it. */
  *facing(yaw) { if (abs(wrap(yaw - this.m.yaw)) < 0.35) return; const { x, z } = this.m; this.go({ x, z, yaw, wide: 0.13, split: 0.05 }); yield* this.till(); }
  get you() { const { S, foot, truck: T } = this.pair, p = S.mode === 'foot' ? [foot.x, foot.z] : [T.p[0], T.p[2]]; return atan2(p[0] - this.m.x, p[1] - this.m.z); }
  get hers() { return atan2(this.truck.p[0] - this.m.x, this.truck.p[2] - this.m.z); }
  /** Nobody is about: they look at the damage, and at each other. */
  *_alone() { this.eyes('truck'); this.easy(); this.bias = this.nr ? 1 : -1; if (yield* this.spell(1.2 + this.nr)) return; if (this.nr) this.hip(0); else { this.hold(1, () => ({ p: this.me(-0.105, 1.735, 0.125), b: unit(this.dir(0.75, 0.10, 0.45)), f: 0.62, w: 0, e: 0.45, k: 0 }), 0.6); this.nod = 0.3; } if (yield* this.spell(3.2)) return; this.bias = -this.bias; yield* this.spell(2.5); }
  /** Somebody comes: up with the arm. */
  *_seen() { this.eyes('you'); yield* this.facing(this.you); if (yield* this.spell(this.nr ? 0.7 : 0.1)) return; if (this.nr) { this.hip(0); if (yield* this.spell(2.4)) return; this.wave(1, 0.35); if (yield* this.spell(1.9)) return; this.rest(1, 0.6); } else { this.wave(1); if (yield* this.spell(3.1)) return; this.rest(1, 0.7); this.hip(0); } yield* this.spell(1.6 + this.nr); }
  /** She stands there, or nearly: this is where the cable goes. */
  *_here() {
    const { nr, pair: P } = this; if (!nr) { this.eyes('you'); yield* this.facing(this.you); this.wave(1, 0.2); if (yield* this.spell(1.5)) return; this.rest(1, 0.6); this.hip(1); if (yield* this.spell(2.2)) return; this.eyes('truck'); yield* this.spell(2.6); return; }
    const a = this.you, b = this.hers; yield* this.facing(a + 0.5 * wrap(b - a)); this.eyes('you'); if (yield* this.spell(0.3)) return; const s = this.points_(P.edge); if (yield* this.spell(0.9)) return; this.aim = P.edge; if (yield* this.spell(1.1)) return; this.eyes('you'); this.nod = 0.28; if (yield* this.spell(0.45)) return; this.nod = 0.06; if (yield* this.spell(1.2)) return; this.rest(s, 0.7); this.hip(1 - s); yield* this.spell(2.4);
  }
  /** The hook is on. */
  *_hooked() { this.eyes('you'); yield* this.facing(this.you); if (this.nr) { this.thumbs(); if (yield* this.spell(1.7)) return; this.easy(); yield* this.spell(4); } else { if (yield* this.spell(0.6)) return; this.windIn(1); if (yield* this.spell(2.4)) return; this.rest(1, 0.6); yield* this.spell(2.8); } }
  /** Out of the way, and slowly now. */
  *_taut() { this.eyes('truck'); yield* this.facing(this.hers); if (this.nr) { this.hush(); if (yield* this.spell(2.6)) return; this.easy(); this.hip(0); yield* this.spell(2.2); } else { this.windIn(1); if (yield* this.spell(2.0)) return; this.rest(1, 0.6); this.eyes('you'); if (yield* this.spell(0.9)) return; this.eyes('truck'); yield* this.spell(2.0); } }
  /** She is up! */
  *_up() { this.eyes(this.nr ? 'you' : 'truck'); this.hurray(); if (this.nr) this.cry(); if (yield* this.spell(1.1 + 0.15 * this.nr)) return; this.eyes('you'); this.thumbs(); this.nod = 0.12; yield* this.spell(20); }
  /** Beside her: thank you, and past us, please. Once they have gone, or have seen enough of it, he walks round to the door on her far side and gets in there: hers do not swing, and cutting one out of her for this would cost a dozen drawing calls. */
  *_saved() { const P = this.pair, t0 = this.t; this.eyes('you'); yield* this.facing(this.you); this.thumbs(); yield* this.wait(1.7); while (P.near < 16 && this.t - t0 < 14 && P.speed < 0.6) { this.easy(0.5); this.hip(1); yield* this.wait(2.2); this.wave(1, 0.5); yield* this.wait(2.0); } if (this.t - t0 < 4) { this.wave(1, 0.7); yield* this.wait(1.8); } this.easy(0.4); this.aim = null; yield* this.wait(0.3); const e = this.mine() > 0 ? -1 : 1, t1 = this.t; this.go(this.spot(e * 1.42, 0.05, -e * PI / 2), { v: 1.9 }); yield* this.till(0.1); while (!this.hidden() && this.t - t1 < 25) yield; const at = this.on(e * 0.85, 1.1, 0.1); this.noise('latch', 0.6, at); this.noise('door', 0.7, at); P.done(); }
  /** On which side of her the camera is, metres to her left; and whether she hides him from it. */
  mine() { const { eye } = this.S, p = this.truck.p; return this.truck.toBody([eye.x - p[0], 0, eye.z - p[2]])[0]; }
  hidden() { const T = this.truck, { eye } = this.S, [x, z] = this.place, a = T.toBody([eye.x - T.p[0], 0, eye.z - T.p[2]]), b = T.toBody([x - T.p[0], 0, z - T.p[2]]); if (hypot(eye.x - x, eye.z - z) > 45) return true; let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], -0.8, 0.8], [a[2], b[2] - a[2], -2.1, 1.0]]) { const u = (lo - p) / (d || 1e-9), v = (hi - p) / (d || 1e-9); t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } return t0 < t1; }
  cry() { const [x, z] = this.place, far = hypot(x - this.S.eye.x, z - this.S.eye.z); if (far < 60) this.noise('cheer', 0.5, [x, this.m.y + 1.6, z], { far, f: 0.55 }); }

  // ---------- out of the way ----------
  /** Whether a truck will come too near to where he stands. */
  danger(L) { const [x, z] = this.place; for (const t of L) { const v = hypot(t.v[0], t.v[2]); if (hypot(t.p[0] - x, t.p[2] - z) > 7 + 2.3 * v) continue; for (const a of AHEAD) if (off(outline(t, a), x, z) < SAFE * (v > 0.6 ? 1 : 0.42) + 0.30 * a * min(1, v / 4)) return true; } return false; }
  /** Which of sixteen ways leads furthest away from all of them over the next two seconds, trees and the ground reckoned with. */
  escape(L) {
    const [x0, z0] = this.place, O = L.map((t) => AHEAD.map((a) => outline(t, a))), was = this.fled; let best = 1e9, G = null; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, ux = cos(a), uz = sin(a); let c = was ? 0.6 * (1 - ux * was[0] - uz * was[1]) : 0, run = 0; for (let i = 1; i < AHEAD.length; i++) { run = min(6, run + (AHEAD[i] - AHEAD[i - 1]) * 5 * min(1, 0.25 + 1.4 * AHEAD[i])); const x = x0 + ux * run, z = z0 + uz * run; if (this.pair.stuck(x, z)) c += 2.5; for (const o of O) { const e = off(o[i], x, z), need = SAFE + 1 + 0.3 * AHEAD[i]; if (e < need) c += (need - e) ** 2 * (e < 0.9 ? 6 : 1) * (1.6 - 0.5 * AHEAD[i]); } } if (c < best) { best = c; G = [ux, uz]; } }
    this.fled = G; const x = x0 + G[0] * 5.5, z = z0 + G[1] * 5.5; this.go({ x, z, yaw: atan2(G[0], G[1]) }, { v: 5.6, way: [[this.m.x, this.m.z], [x, z]] });
  }
  *flight() { this.easy(0.2); this.aim = null; while (this.calm > 0) yield; this.fled = null; this.eyes('you'); yield* this.wait(0.7); this.jobs.push(this.life()); }
  /** Everything of him so far to one side: the last resort. */
  shift(dx, dz) {
    const { m, walk: W } = this, by = (q) => { q.x += dx; q.z += dz; }; m.x += dx; m.z += dz; const all = new Set(m.foot); if (W) { for (const p of W.path.p) { p[0] += dx; p[1] += dz; } for (const q of W.steps) { all.add(q); if (q.a) all.add(q.a); } W.G = { ...W.G, x: W.G.x + dx, z: W.G.z + dz }; } all.forEach(by); for (const P of [this.row, this.was, this.out]) for (const i of [0, FOOT, FOOT + 8, ARM, ARM + 9]) { P[i] += dx; P[i + 2] += dz; }
  }
  update(dt) {
    const L = this.pair.moving; if (this.seat < 1 && this.pair.phase !== 'saved' && dt > 0) { this.calm -= dt; if ((this.fear -= dt) < 0) { this.fear = 0.12; if (this.danger(L)) { if (this.calm <= 0) this.jobs = [this.flight()]; this.calm = 1.1; this.escape(L); } } }
    this.drowsy = this.pair.phase === 'alone' && this.now === 'alone' && this.calm <= 0 && (this.lazy = (this.lazy || 0) + 1) % 3 > 0; if (this.drowsy) return; super.update(dt);      // drowsy: with nobody within sixty metres they are worked out in every third picture only. They move three times as slowly then, and nobody can see that from there
    if (this.seat < 1) for (let k = 0; k < 4; k++) for (const t of k & 1 ? this.pair.moving : this.pair.all) { const [x, z] = this.place; if (abs(t.p[0] - x) > 7 || abs(t.p[2] - z) > 7 || (t === this.truck && this.pair.phase === 'saved')) continue; const e = off(outline(t, 0), x, z, AWAY); if (e < KEEP) { const m = KEEP - e, s = k > 1 ? 0.5 * m : 0; this.shift(AWAY[0] * m - AWAY[1] * s, AWAY[1] * m + AWAY[0] * s); } }      // several times over, and then a little to the side as well: he may stand between two of them
  }
  draw() { const on = this.seat < 1 && this.pair.on, { eye } = this.S; if (!on || hypot(this.out[0] - eye.x, this.out[2] - eye.z) > NEAR || !this.pair.seen(this.out)) { this.fig.mesh.visible = false; if (!on) return; } else { if (!this.drowsy || !this.fig.mesh.visible) super.draw(); this.fig.mesh.castShadow = hypot(this.out[0] - eye.x, this.out[2] - eye.z) < 50; } }      // 50: the square with real shadows (SHADE in main.js) does not reach further
}
const AWAY = [0, 0];

export class Dutch {
  constructor(o) { Object.assign(this, o); this.on = false; this.phase = 'alone'; this.moving = []; this.all = []; this.edge = () => add(this.ned.point(this.ned.high()), [0, 1, 0], 0.35); }
  /** As at the beginning of a day: nobody is there until somebody comes near. */
  reset() { this.on = this.over = false; for (const q of this.men || []) q.reset(); this.model.seat(true, true); }
  /** Adds the places where they stand to this list. */
  stand(L) { if (this.on) for (const q of this.men) if (q.seat < 0.5) { const o = (q.spot_ ||= { x: 0, z: 0 }); o.x = q.out[0]; o.z = q.out[2]; L.push(o); } return L; }
  get near() { const { S, foot, truck: T, ned } = this; return S.mode === 'foot' ? hypot(foot.x - ned.p[0], foot.z - ned.p[2]) : hypot(T.p[0] - ned.p[0], T.p[2] - ned.p[2]); }
  get speed() { return this.S.mode === 'foot' ? 0 : abs(this.truck.speed); }
  /** What the two make of it. */
  sense() { const { S, truck: T, ned } = this, q = T.lineSet, on = q?.target.truck === ned, n = this.near; if (S.saved) return 'saved'; if (ned.up > 0.84) return 'up'; if (on) return this.phase === 'taut' || T.winch.tension > 900 || T.winch.power > 0 ? 'taut' : 'hooked'; if (n > 62) return 'alone'; return n < 27 && this.speed < 2.6 ? 'here' : 'seen'; }
  /** Trees, water, a steep bank or their own truck: nobody stands or runs there. */
  stuck(x, z) { const { world: W, ned } = this; if (!this.wood || hypot(this.wood.x - ned.p[0], this.wood.z - ned.p[2]) > 4) this.wood = { x: ned.p[0], z: ned.p[2], L: W.trunks.filter((t) => t.r > 0 && hypot(t.x - ned.p[0], t.z - ned.p[2]) < 24) }; return this.wood.L.some((t) => hypot(t.x - x, t.z - z) < t.r + 0.45) || abs(W.height(x, z) - W.height(ned.p[0], ned.p[2])) > 2.2 || off(outline(ned, 0), x, z) < 0.75; }
  /** Where each of them stands now, and which way he looks: at the end of her that has more room, both together, clear of the way the cable takes. */
  post(man) {
    const { ned: n, truck: T, phase } = this, key = `${phase === 'taut' || phase === 'up' ? 1 : 0} ${n.p[0].toFixed(0)} ${n.p[2].toFixed(0)}`; if (phase === 'saved') return man.spot(-1.95, -0.55, -PI / 2, { wide: 0.13, split: 0.06 }); if (this.posts?.key === key) return this.posts[man.nr];
    const f = unit([n.R[2], 0, n.R[8]]), w = unit([-n.R[1], 0, -n.R[7]]), far = key[0] === '1' ? 1 : 0, set = (e) => { let c = far && this.end && e !== this.end ? 9 : 0; const L = POST[far].map(([a, b], i) => { let best = 1e9, G = null; for (const [da, db] of NUDGE) { const x = n.p[0] + f[0] * e * (a + da) + w[0] * (b + db), z = n.p[2] + f[2] * e * (a + da) + w[2] * (b + db), k = hypot(da, db) + (this.stuck(x, z) ? 6 : 0) + (off(outline(T, 0), x, z) < 1.6 ? 4 : 0) + 0.4 * abs(this.world.height(x, z) - this.world.height(n.p[0], n.p[2])); if (k < best) { best = k; G = { x, z, yaw: atan2(n.p[0] - x, n.p[2] - z), wide: 0.13, split: i ? 0.07 : -0.07 }; } } c += best; return G; }); return { L, c, e }; };
    const [p, q] = [set(1), set(-1)], b = p.c <= q.c ? p : q; if (!far) this.end = b.e; this.posts = Object.assign(b.L, { key }); return this.posts[man.nr];
  }
  /** Whether he is in the picture, or his shadow. */
  seen(P) { const e = this.cam.matrixWorld.elements, x = P[0] - e[12], y = P[1] + 0.9 - e[13], z = P[2] - e[14], ahead = -(x * e[8] + y * e[9] + z * e[10]), side = abs(x * e[0] + y * e[1] + z * e[2]), t = Math.tan(this.cam.fov * PI / 360) * this.cam.aspect; return ahead > -2 && side < max(0, ahead) * t + 3.5; }
  /** The two are made when somebody comes near for the first time, one after the other. */
  hire() { this.men ||= []; if (this.men.length > 1) return true; this.crew().mates = () => this.stand([]); const nr = this.men.length, { scene, world, truck, ned, model, fx, trees, S, foot, look, noise } = this, both = [this.crew().fig, this.buddy()?.fig].filter(Boolean), men = both.filter((f) => f.who !== 'her'), figs = men.length ? men : both, like = figs.find((f) => f.who === (nr ? 'him' : 'blond')) || figs[nr] || figs[0]; this.men.push(new Man(this, nr, like, { scene, world, truck: ned, ned: truck, model, fx, trees, S, foot, look, noise })); return false; }
  /** He sits in her as well now, and that was that. */
  done() { for (const q of this.men) q.reset(); this.model.seat(true, true); this.over = true; this.on = false; }
  update(dt) {
    const { S, ned, cam } = this; if (this.over || S.mode === 'menu' || S.mode === 'load' || (S.saved && !this.on)) return; const d = hypot(cam.position.x - ned.p[0], cam.position.z - ned.p[2]); if (!this.on && d > NEAR + 15) return; if (!this.hire()) return;
    this.all = this.trucks(); this.moving = this.all.filter((t) => hypot(t.v[0], t.v[2]) > 0.15 || t === this.truck); const was = this.phase; this.phase = this.sense(); for (const q of this.men) q.ned = this.truck;
    if (!this.on) { this.on = true; this.posts = this.wood = null; this.model.seat(false, false); for (const q of this.men) q.put(this.post(q)); } else if (this.phase === 'saved' && was !== 'saved') { this.men[0].reset(); this.men[1].put(this.post(this.men[1])); this.model.seat(true, false); }
    else if (this.phase !== 'saved') { for (const q of this.men) if (q.seat === 1) { this.wood = null; q.put(this.post(q)); } if (d > NEAR + 40) { this.on = false; for (const q of this.men) q.reset(); return; } }      // seat: their truck has been put somewhere else while the picture was black, and crew.js has sat them down in it
    for (const q of this.men) if (q.seat < 1 || q.jobs.length) q.update(dt);
  }
  draw() { if (this.men) for (const q of this.men) q.draw(); }
}
/** Places round a post, the nearest first, if a tree or a bank is in the way there. */
const NUDGE = [[0, 0], ...[0.7, 1.4, 2.2].flatMap((r) => Array.from({ length: 8 }, (_, i) => [r * cos(i * PI / 4), r * sin(i * PI / 4)]))];
