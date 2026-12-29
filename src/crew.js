/* The co-driver: his body, how he moves, and the work he does outside the truck.
 * Axes of a body: x to its left, y up, z the way it faces; metres. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, rng, ROUTE, GULLY, TRIAL } from './world.js'; import { SPEC } from './vehicle.js'; import { lin } from './kit.js'; import { arm } from './nerves.js'; import { crest, STEPS } from './aloft.js';
import { COLD, Figure, strap, trunk, FOOT, ARM, N_BODY, JOINT, J, LEN, BONE, PI, V, TAU, add, sub, mul, dot, cross, len, unit, mix, off, go, by, turn, half, euler, prof } from './figure.js';

// ---------- how he gets about ----------
const PACE = 1.2;                            // how hurried the work is: the plan is made at a natural pace and played this much quicker
const DT = 1 / 60, ease = (t) => t * t * (3 - 2 * t), wrap = (a) => (((a % TAU) + 3 * PI) % TAU) - PI, UP = [0, 1, 0];
export const PLANK = N_BODY, HOOK = N_BODY + 20, STROP = N_BODY + 24, SEAT = N_BODY + 25, NEAR = N_BODY + 26, HELD = N_BODY + 27, PERCH = N_BODY + 28, FLANK = N_BODY + 29, ROOF = N_BODY + 30, ROW = N_BODY + 31;      // two ladders (held edge, along, across, 1 in his hands 2 on its own) | hook x y z, lines | strop: -1 over his shoulder, 0..6.3 how far round the tree it is laid with its end in his right hand, 7 tied, 10.. the same with nobody holding it | in his seat 0..1 | how far he belongs to the truck | the hand that has the hook, 1 left 2 right | how far he has climbed out on to her wing 0..1 | on which side of her, 1 left -1 right | on his way up to the roof rack 0..1, and from there down on one knee 1..2
/** A spring that never overshoots: one tick of it. */
const settle = (o, k, to, w) => { const v = o.v[k] || 0, x = o[k] - to, e = Math.exp(-w * DT), c = v + w * x; o[k] = to + (x + c * DT) * e; o.v[k] = (v - w * c * DT) * e; };
/** Something that can be sent elsewhere at any moment: the old movement fades out under the new one, so nothing jerks. */
class Track {
  constructor(get, mix) { this.mix = mix; this.set(get); }
  set(get) { this.on = [{ get, s: 1, T: 1 }]; this.v = get(); return this; }
  to(get, T = 0.4, via) { const a = this.at(), b = get(); this.on.push({ get, s: 0, T, via, e: b.E && dot(a.f, b.f) < 0 ? -1 : 1 }); return this; }                // via: how far out of the straight way it swings. e: a ladder looks the same from either end, so it goes the shorter way round
  at(q = 1) { const L = this.on; let v = L[0].get(); if (L[0].e < 0) v = { ...v, f: mul(v.f, -1) }; for (let k = 1; k < L.length; k++) { const l = L[k], t = ease(Math.min(1, l.s * q)); v = this.mix(v, l.get(), t, l.e); if (l.via) { const k = v.E ? 'E' : 'p'; v[k] = add(v[k], l.via(), 4 * t * (1 - t)); } } return v; }
  tick() { const L = this.on; for (const l of L) l.s = Math.min(1, l.s + DT / l.T); let i = L.length - 1; while (i && L[i].s < 1) i--; if (i) L.splice(0, i); const v = this.look(1); if (v.p) this.d = mul(sub(v.p, this.v.p), 1 / DT); return (this.v = v); }
  look(q) { const v = this.at(q); if (v.E && dot(v.f, this.v.f) < 0) v.f = mul(v.f, -1); return v; }
}
/** o: his shoulder. A hand on its way swings round it, not through it. */
const mixHand = (a, b, t, o) => ({ p: b.s ? mix(a.p, b.p, t) : swung(a.p, b.p, t, o), b: unit(mix(a.b, b.b, t)), f: lerp(a.f, b.f, b.f > a.f ? smooth(0.7, 1, t) : smooth(0, 0.35, t)) * (b.s ? 1 : 1 - 0.75 * Math.min(1, len(sub(a.p, b.p)) * 7) * smooth(0, 0.2, t) * smooth(1, 0.8, t)), s: b.s, w: lerp(a.w, b.w, t), e: lerp(a.e, b.e, t), k: lerp(a.k, b.k, t) });
const swung = (a, b, t, o) => { const r = sub(mix(a, b, t), o), d = len(r); return add(o, r, clamp(Math.min(0.36, lerp(len(sub(a, o)), len(sub(b, o)), t)) / d, 1, 2.5)); };
const mixPlank = (a, b, t, e) => { const f = unit(mix(a.f, mul(b.f, e), t)); return { E: mix(a.E, b.E, t), f, w: unit(off(mix(a.w, b.w, t), f)) }; };

const mixHook = (a, b, t) => ({ p: mix(a.p, b.p, t) });

/** A line to walk: corners rounded off, measured along its length. */
class Path {
  constructor(P) {
    const Q = [P[0]], n = P.length; for (let i = 1; i < n - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], p = Math.hypot(b[0] - a[0], b[1] - a[1]), q = Math.hypot(c[0] - b[0], c[1] - b[1]), t = Math.min(0.6, p * 0.48, q * 0.48); if (t < 0.02) continue; for (let k = 0; k <= 8; k++) { const u = k / 8; Q.push([0, 1].map((j) => (1 - u) ** 2 * (b[j] + (a[j] - b[j]) / p * t) + 2 * u * (1 - u) * b[j] + u * u * (b[j] + (c[j] - b[j]) / q * t))); } }
    Q.push(P[n - 1]); this.p = [Q[0]]; this.s = [0]; for (const q of Q.slice(1)) { const o = this.p.at(-1), d = Math.hypot(q[0] - o[0], q[1] - o[1]); if (d > 1e-4) { this.p.push(q); this.s.push(this.s.at(-1) + d); } } this.L = this.s.at(-1);
  }
  at(s) { const { p, s: d } = this; if (p.length < 2) return p[0]; let i = 1; while (i < p.length - 1 && s > d[i]) i++; const t = (s - d[i - 1]) / (d[i] - d[i - 1]); return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)]; }
  yaw(s) { const a = this.at(clamp(s - 0.12, 0, this.L)), b = this.at(clamp(s + 0.12, 0, this.L)); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
}
/** Smooth through [time, value] nodes without running back, from speed v0 to rest. */
function glide(N, v0 = 0) {
  const n = N.length, d = N.slice(1).map((q, i) => (q[1] - N[i][1]) / Math.max(1e-6, q[0] - N[i][0])), m = N.map((_, i) => (i === 0 ? v0 : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
  return (t) => { let i = 1; while (i < n - 1 && t > N[i][0]) i++; const w = N[i][0] - N[i - 1][0], u = clamp((t - N[i - 1][0]) / w, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * N[i - 1][1] + (u3 - 2 * u2 + u) * m[i - 1] * w + (3 * u2 - 2 * u3) * N[i][1] + (u3 - u2) * m[i] * w; };
}
const beat = prof([[0.6, 0.60], [1.2, 0.54], [1.6, 0.49], [2.0, 0.44], [2.5, 0.385], [3.2, 0.355], [4, 0.34]]);                   // seconds a step at so many metres a second
const ROLL = [prof([[0, 1, 0], [0.16, 1.10, 0], [0.55, 0.22, 0.05], [0.85, 0, 0.95], [1, 0, 1]]), prof([[0, 1, 0], [0.24, 1.35, 0], [0.55, 0.75, 0], [0.88, 0, 0.8], [1, 0, 1]])];      // how a foot turns in the air, walking and running: share of the push-off, share of the landing

/** How the slope changes a step. g: metres up for each metre along, a: the same as an angle. Uphill he shortens his step, slows down, leans into the hill, puts the whole boot down at once and pushes off hard; downhill short steps, knees bent, his weight behind. pace, len: share of what they are on the flat. By trying, against how people hurry up a bank. */
const slope = (g) => (g > 0 ? { pace: 1 / (1 + 1.9 * g + 3.6 * g * g), len: 1 - 0.40 * Math.min(g, 0.5) } : { pace: 1 / (1 - 0.8 * g + 6 * g * g), len: 1 + 0.86 * Math.max(g, -0.36) });

export class Crew {
  constructor({ scene, world, truck, ned, model, fx, trees, S, foot, look, noise, who = 'him', guest = false, other = null, like = null }) {      // guest: somebody who only stands beside the truck on the first page. other: who drives while that one is the co-driver. like: a figure whose body and clothes this one wears as well, so that none of it has to be made twice
    Object.assign(this, { scene, world, truck, ned, model, fx, S, foot, look, noise, guest, other, like, o: {} }); this.fig = new Figure(who, like); this.mat = this.fig.mat; scene.add(this.fig.mesh); this.fins = trees.filter((t) => t.but);
    this.planks = [0, 1].map(() => { const m = fx.ladder.clone(); m.visible = m.matrixAutoUpdate = false; scene.add(m); return m; });
    this.iron = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.010, 6, 14, 4.4), fx.steel); const eye = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.008, 5, 10), fx.steel); eye.position.y = 0.055; eye.rotation.y = PI / 2; this.iron.add(eye);
    const front = [], rear = []; for (let i = 0; i <= 11; i++) { const y = lerp(1.518, 1.100, i / 11), t = lerp(0.10, 0.80, (1.518 - y) / 0.418), [, w, f, b, z] = trunk(t), x = clamp((1.365 - y) / 1.55, -w * 0.97, w * 0.97), k = Math.sqrt(1 - (x / w) ** 2); front.push(V(x * 1.06, y, z + (f + 0.014) * k)); rear.unshift(V(x * 1.06, y, z - (b + 0.014) * k)); }
    this.sash = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...front, ...rear], true), 56, 0.018, 5, true), fx.web); if (who !== 'him') this.sash.geometry = this.fig.sash = strap(this.fig.trunk); this.sash.matrixAutoUpdate = false; this.sash.castShadow = this.iron.castShadow = true; scene.add(this.sash, this.iron);
    this.strand = fx.tube(8, 0.026); this.strand.material = fx.web; this.strand.castShadow = true;
    for (const k of ['row', 'was', 'out', 'show']) this[k] = new Float32Array(ROW); this.boneIndex = BONE; this.board(model); this.reset();
  }
  /** Who gets out and does the work from now on: 'him' or 'her'. Nothing that is going on is interrupted. */
  dress(who = 'him') {
    const old = this.fig, all = (this.figs ||= { [old.who]: old }), fig = (this.fig = all[who] ||= new Figure(who)); this.mat = fig.mat; if (fig !== old) {
      if (!fig.lit) { fig.lit = old.lit = true; for (const k of ['envMap', 'envMapIntensity']) Object.defineProperty(fig.mat, k, { get: () => old.mat[k], set: (v) => { old.mat[k] = v; } }); }      // the sky that main.js hands to the first of them mirrors in the other one as well
       this.scene.remove(old.mesh); this.scene.add(fig.mesh); this.sash.geometry = fig.sash ||= strap(fig.trunk); }
    if (!this.guest) this.model.crew?.(who, this.other?.(who)); this.draw(); return fig;
  }
  /** Another truck for the crew: whoever it is sits in that one too. */
  board(model) { this.model = model; if (!this.guest) model.crew?.(this.fig.who, this.other?.(this.fig.who)); if (!model.gate && !this.like) this.hinge(); this.gate = model.gate; if (model.leaves && !this.like) model.doorway ||= true; this.fx.metal(model.ladders[0], this.planks); }
  /** His door, cut out of the body so that it can swing: only where it was not drawn as a door (hang() in defender.js), and that is the fast hidden one. */
  hinge() {
    const { shell, S, pieces } = this.model, [out, y0, y1, w = 0, long = 0] = S.door, sill = S.sill && lin(S.sill.map(([a, h]) => [a, h + S.hub])), low = (z) => (sill ? sill(S.zF - z) : y0 - 0.004), D = this.model.gate = new THREE.Group(), H = [-out, 0, 0.638 + S.fore], e = 0.004, z0 = S.fore - 0.2265 - long + w - 0.002 * !!w, z1 = S.fore + 0.6385 + w;
    for (const m of [...shell.children]) {
      if (!m.isMesh || !m.geometry.index) continue; const g = m.geometry, p = g.attributes.position, I = g.index.array, a = [], b = [], his = (i) => p.getX(i) < -0.65 && p.getZ(i) > z0 - e && p.getZ(i) < z1 + e && p.getY(i) > low(p.getZ(i)) && p.getY(i) < y1 + e;
      for (let i = 0; i < I.length; i += 3) (his(I[i]) && his(I[i + 1]) && his(I[i + 2]) ? b : a).push(I[i], I[i + 1], I[i + 2]); if (!b.length) continue;
      const cut = (q) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(q); return n; }, d = m.clone(); d.geometry = cut(b); d.position.set(-H[0], 0, -H[2]); m.geometry = cut(a); D.add(d);
    }
    D.position.set(...H); shell.add(D); this.model.doorway = (x, y, z, who) => pieces[who - 1]?.id === 'mirrorR' || (x < -0.65 && z > z0 && z < z1 && y > low(z) && y < y1);      // for her doubles (lean.js): who is the part a triangle belongs to
  }
  /** In his seat, nothing in hand. */
  reset() {
    if (!this.S.clock) this.marks = null; this.t = this.acc = 0; this.jobs = []; this.rows = this.plan = this.job = this.walk = this.kick = this.hook = this.last = null; this.events = []; this.load = []; this.strop = this.h = this.pull = this.lean = 0; this.least = 0.345; this.one = false; this.bias = this.nod = this.tilt = 0; this.aim = null; this.seat = 1; this.perch = this.roof = this.knee = this.grips = this.sways = this.side = this.points = this.shade = this.looks = 0; this.haste = 1; this.way = 0; this.ready = false; this.knock = this.scout = null; this.flank = -1; this.truck.man = null; this.g = { a: 0, c: 0, s: 0, run: 0, v: 0, acc: 0 }; this.view = { a: 0, up: 0, x: 0, z: 0, s: 1 };
    this.m = { x: 0, y: 0, z: 0, yaw: 0, hill: 0, v: {}, foot: [] }; this.b = { side: 0, up: 0.966, fwd: 0, hp: 0.02, cy: 0, cp: 0.05, cr: 0, ny: 0, np: 0.1, nr: 0, pull: 0, tip: 0, low: 0, v: {} }; this.dip = 0.13; this.stand(this.spot(...this.step)); this.stride();
    this.sh = [0, 1].map((s) => this.me(s ? -0.18 : 0.18, 1.44, 0)); this.hands = [0, 1].map((s) => new Track(this.swing(s), (a, b, t) => mixHand(a, b, t, this.sh[s]))); this.fill(); this.was.set(this.row); this.out.set(this.row); this.draw();
  }

  // ---------- on the first page ----------
  /** Stands beside the rear wheel and waits for you: shifts the weight, looks about, and now and then a greeting. The man with the hat touches the brim, she waves and holds a hand under her chin, the blond one puts both thumbs up. at: where, in the truck's axes, and which way. */
  lounge(at = [1.46, -1.25, 0.95]) {
    if (this.truck.track) return this.reset(); this.reset(); this.seat = 0; this.stand(this.spot(...at, { wide: 0.13, split: 0.07 })); this.jobs = [this.idle()]; for (let i = 0; i < 40; i++) this.tick(); this.was.set(this.row); this.out.set(this.row); if (!this.guest) this.model.seat(false, !this.pair);
  }
  /** Her pose for the camera: the left hand flat under her chin, elbow out, head a little on one side. */
  chin() {
    const at = () => { const { k, b } = this, m = mix(this.sh[0], this.sh[1], 0.5), o = go(euler(b.ny, b.np, b.nr), [0, -0.068, 0.080]), t = go(euler(0.7 * b.ny, 0, 0), [0.10, 0.10, -1]); return { p: add(m, this.dir((0.022 + o[0]) * k, (0.156 + o[1]) * k, (0.015 + o[2]) * k)), b: unit(this.dir(...t)), f: 0.02, w: -1.12, e: -0.2, k: 0 }; };
    this.hold(0, at, 0.7, () => this.dir(0.14, 0, 0.16)); this.tilt = -0.20; this.nod = -0.12;      // round her body, not through it
  }
  /** Both thumbs up, in front of the chest. A fist of 2: the thumb stands. */
  thumbs() { for (const s of [0, 1]) { const o = s ? -1 : 1; this.hold(s, () => ({ p: this.me(o * 0.215, 1.29 + 0.012 * Math.sin(this.t * 5 + s), 0.37), b: unit(this.dir(-o * 0.10, 1, 0.08)), f: 2, w: 0, e: 0.05, k: 0 }), 0.5, () => this.dir(o * 0.06, 0, 0.12)); } }
  *idle() {
    const eye = () => { const c = this.S.eye; return c ? [c.x, c.y, c.z] : null; }, away = (a) => () => add(this.me(0, 1.60, 0), this.dir(Math.sin(a) * 6, -0.25, Math.cos(a) * 6)), hip = () => ({ p: this.me(0.215, 1.075, -0.015), b: unit(this.dir(0.1, -0.35, 1)), f: 0.45, w: 0, e: 1.1, k: 0 }), round = () => this.dir(0.22, 0, 0.16), { who } = this.fig, low = who === 'her' ? 0 : 0.24; let n = this.guest ? 1 : 0;      // low: the eyes stay under the brim
    const brim = () => ({ p: this.me(-0.105, 1.735, 0.125), b: unit(this.dir(0.75, 0.10, 0.45)), f: 0.62, w: 0, e: 0.45, k: 0 });
    this.hands[0].set(hip); this.hands[1].set(this.swing(1)); this.bias = this.guest ? -1 : 1; this.nod = low; if (this.guest) { this.aim = eye; yield* this.wait(1.6); }      // two of them do not greet in step
    for (;;) {
      this.aim = eye; yield* this.wait(1.1);
      if (who === 'her') { const t0 = this.t, up = () => { const a = 0.32 * Math.sin((this.t - t0) * 10.5), q = this.me(-0.34 - 0.13 * Math.sin(a), 1.60 + 0.03 * Math.cos(a), 0.22); return { p: q, b: unit(this.dir(0.95 * Math.cos(a), 0.95 * Math.sin(a) + 0.02, -0.15)), f: 0.05, w: 0, e: 0.25, k: 0 }; }; this.hold(1, up, 0.45); yield* this.wait(2.0); this.rest(1, 0.55); yield* this.wait(0.9); this.chin(); yield* this.wait(4.6); this.hold(0, hip, 0.7, round); this.tilt = 0; this.nod = 0; }      // a wave, then her pose
      else { if (who === 'blond') { this.thumbs(); this.nod = 0.10; yield* this.wait(3.0); this.nod = low; this.hold(0, hip, 0.7, round); this.rest(1, 0.7); yield* this.wait(2.4); } this.hold(1, brim, 0.55); yield* this.wait(0.8); this.nod = 0.48; yield* this.wait(0.65); this.nod = low; yield* this.wait(0.3); this.rest(1, 0.6); }      // two fingers at the brim
      yield* this.wait(2.6); this.aim = away(n++ % 2 ? 0.9 : -0.7); this.bias = -this.bias; yield* this.wait(3.4); this.aim = away(n % 2 ? 0.2 : -1.0); yield* this.wait(3.0); this.aim = eye; yield* this.wait(2.0);
    }
  }

  // ---------- places ----------
  /** A place on the truck, y from the ground it stands on. */
  on(x, y, z) { return [...this.truck.on(x, y, z)]; }
  get head() { return Math.atan2(this.truck.R[2], this.truck.R[8]); }
  /** How he gets in and out: by the door, or up the side of a tank and in through the hatch. */
  get film() { return this.truck.track ? HATCH : CLIMB; }
  get step() { return this.truck.track ? SIDE_TANK : [SIDE_DOOR[0], SIDE_DOOR[1] + (this.truck.S.fore || 0), SIDE_DOOR[2]]; }
  /** How large the co-driver is, him 1. What belongs to the body (how high the hips are, how long an arm) counts in his size and is multiplied by k; the ground, the truck and the ladders are in metres. */
  get k() { return this.fig.k || 1; }
  /** A place on the body: the same as my(), in body measures. */
  me(x, y, z) { const k = this.k; return this.my(x * k, y * k, z * k); }
  /** A direction, and a place, from where he stands: to his left, up, ahead. */
  dir(x, y, z) { const s = Math.sin(this.m.yaw), c = Math.cos(this.m.yaw); return [c * x + s * z, y, -s * x + c * z]; }
  my(x, y, z) { return add([this.m.x, this.m.y, this.m.z], this.dir(x, y, z)); }
  /** What is under him at a place: the ground, a ladder, or the bridge. The bare logs carry him too, and a boot that comes down half beside the poles. o.deck: it is the bridge. top: he may also be under the one in the clearing, then it does not count. */
  floor(x, z, top = 1e9) { const W = this.world, o = this.o; if (!TRIAL) top = 1e9; W.ground(x, z, top, o); if (o.deck) return o.h; const y = W.deck(o.s, Math.abs(o.d) < 1.8 ? clamp(o.d, -1.5, 1.5) : o.d, 1); if (y < -1e8 || y > top) return W.rim?.(x, z) ?? W.height(x, z); o.deck = 3; return y; }
  /** How a boot comes to rest: on the slope under it, sunk in where it is soft, on top of a ladder. */
  sole(x, z, yaw) {
    const o = this.o, f = [Math.sin(yaw), Math.cos(yaw)], top = this.m.y + 0.7; let sink = 0; const h = (a, b) => { const y = this.floor(x + f[0] * a + f[1] * b, z + f[1] * a - f[0] * b, top); if (o.deck) return y; const k = o.fixed ? -0.045 : Math.min(0.15, o.soft * 0.35); sink = Math.max(sink, k); return y - k; };
    const a = h(-0.05, 0), b = h(0.15, 0), l = h(0.05, 0.05), r = h(0.05, -0.05); return { x, z, y: Math.max(lerp(a, b, 0.25), (l + r) / 2 - 0.03, h(0, 0) - 0.02) - 0.004, yaw, pitch: -clamp(Math.atan2(b - a, 0.2), -0.75, 0.75), roll: clamp(Math.atan2(l - r, 0.1) * 0.7, -0.35, 0.35), sink };
  }
  stance({ x, z, yaw, wide = 0.11, split = 0 }) { const s = Math.sin(yaw), c = Math.cos(yaw); return [1, -1].map((e) => this.sole(x + c * wide * e + s * (split * e / 2 - 0.05), z - s * wide * e + c * (split * e / 2 - 0.05), yaw + e * lerp(0.10, 0.28, smooth(0.10, 0.2, wide)))); }
  stand(G) { Object.assign(this.m, { x: G.x, z: G.z, yaw: G.yaw }); this.walk = null; this.m.y = this.floor(G.x, G.z); this.m.foot = this.stance(G); this.m.y = (this.m.foot[0].y + this.m.foot[1].y) / 2; this.m.v.y = 0; }

  /** The buttressed trunk that stands there, if it is one. */
  finned(t) { return this.fins.find((q) => Math.abs(q.x - t.x) + Math.abs(q.z - t.z) < 0.05); }
  /** Everything he has to walk round between these places, and the shortest ways between them. */
  web(P) {
    const { world, truck, ned, S } = this, O = [], lo = [0, 1].map((k) => Math.min(...P.map((p) => p[k])) - 7), hi = [0, 1].map((k) => Math.max(...P.map((p) => p[k])) + 7), seen = (x, z) => x > lo[0] && x < hi[0] && z > lo[1] && z < hi[1], spot = (x, z, r) => O.push({ c: [x, z], r, gap: 0.34 });
    const box = (T, X, Y, Z, gap) => { const l = Math.hypot(T.R[2], T.R[8]), f = [T.R[2] / l, T.R[8] / l], a = [1e9, -1e9], b = [1e9, -1e9]; for (const x of X) for (const y of Y) for (const z of Z) { const w = T.toWorld([x, y, z]), u = w[0] * f[0] + w[2] * f[1], v = w[0] * f[1] - w[2] * f[0]; a[0] = Math.min(a[0], u); a[1] = Math.max(a[1], u); b[0] = Math.min(b[0], v); b[1] = Math.max(b[1], v); } O.push({ c: [T.p[0], T.p[2]], f, a, b, gap }); };
    if (truck.track) box(truck, [-1.13, 1.13], [-0.85, 0.9], [-2.42, 2.22], 0.42); else box(truck, [-0.9, 0.9], [-0.95, 1.2], [-2.66, 2.2].map(truck.S.bend), 0.45); if (Math.hypot(ned.p[0] - truck.p[0], ned.p[2] - truck.p[2]) < 60 && seen(ned.p[0], ned.p[2])) box(ned, [-0.9, 0.9], [-0.95, 1.2], [-2.66, 2.2], 0.40);
    for (const t of world.trunks) if (t.r > 0 && seen(t.x, t.z)) { if (t === this.mine) continue; if (t.lorry) { if (!t.e) box(t.of, [-0.97, 0.97], [-0.95, 1.2], [-2.66, 2.2].map(t.of.S.bend), 0.40); continue; } const f = this.finned(t); spot(t.x, t.z, f ? f.r * 3.1 - 0.15 : t.r); }
    if (this.mates) for (const q of this.mates()) if (seen(q.x, q.z)) spot(q.x, q.z, 0.22);      // whoever else stands about there (dutch.js)
    if (S.mode === 'foot') { const q = truck.on(truck.S.exit[0], truck.S.cg, truck.S.exit[1]); spot(q[0], q[2], 0.16); spot(this.foot.x, this.foot.z, 0.16); }      // the driver is outside: where he is, and where he gets in
    const B = world.bridge; if (!TRIAL && Math.hypot(truck.p[0] - B.x, truck.p[2] - B.z) < 50) {      // the gully: the only way across is over the bridge
      const q = world.at(ROUTE.bridge, 0); for (const [a, b] of [[1.55, 7], [7, 16], [16, 50]]) for (const e of [1, -1]) { const E = [a, b].map((d) => [GULLY.at(e * d) - ROUTE.bridge, GULLY.wide(d) * 1.04]); O.push({ c: [q.x, q.z], f: [q.tx, q.tz], a: [Math.min(...E.map(([m, h]) => m - h)), Math.max(...E.map(([m, h]) => m + h))], b: e > 0 ? [a, b] : [-b, -a], gap: 0.06 }); }
    }
    if (truck.lineSet && !this.loose) { const a = truck.fairlead(), b = truck.anchor(), l = Math.hypot(b[0] - a[0], b[2] - a[2]); O.push({ c: [a[0], a[2]], f: [(b[0] - a[0]) / l, (b[2] - a[2]) / l], a: [0, l], b: [-0.02, 0.02], gap: 0.30, soft: 1 }); }
    const local = (o, p) => { const x = p[0] - o.c[0], z = p[1] - o.c[1]; return o.f ? [x * o.f[0] + z * o.f[1], x * o.f[1] - z * o.f[0]] : [x, z]; };
    const room = (o, p) => { const q = local(o, p); return o.f ? Math.max(o.a[0] - q[0], q[0] - o.a[1], o.b[0] - q[1], q[1] - o.b[1]) : Math.hypot(...q) - o.r; }, inside = (o, p, g) => room(o, p) < g;
    const hit = (o, p, q) => {
      const g = Math.min(o.gap - 0.03, room(o, p) - 0.01, room(o, q) - 0.01), a = local(o, p), b = local(o, q), d = [b[0] - a[0], b[1] - a[1]]; if (!o.f) { const t = clamp(-(a[0] * d[0] + a[1] * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1), 0, 1); return Math.hypot(a[0] + d[0] * t, a[1] + d[1] * t) < o.r + g; }
      let t0 = 0, t1 = 1; for (const [k, w] of [[0, o.a], [1, o.b]]) { if (Math.abs(d[k]) < 1e-9) { if (a[k] < w[0] - g || a[k] > w[1] + g) return false; continue; } const u = (w[0] - g - a[k]) / d[k], v = (w[1] + g - a[k]) / d[k]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1;
    };
    const N = [...P]; for (const o of O) { const g = o.gap + 0.03, put = (a, b) => { const q = o.f ? [o.c[0] + o.f[0] * a + o.f[1] * b, o.c[1] + o.f[1] * a - o.f[0] * b] : [o.c[0] + a, o.c[1] + b]; if (!O.some((k) => inside(k, q, k.gap - 0.03))) N.push(q); }; if (o.f) for (const a of [o.a[0] - g, o.a[1] + g]) for (const b of [o.b[0] - g, o.b[1] + g]) put(a, b); else for (let i = 0; i < 8; i++) put(Math.cos(i * PI / 4) * (o.r + g) * 1.09, Math.sin(i * PI / 4) * (o.r + g) * 1.09); }
    const n = N.length, E = N.map(() => new Float64Array(n).fill(Infinity)); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { let c = Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]); for (const o of O) if (hit(o, N[i], N[j])) { c += o.soft ? 4 : Infinity; if (!o.soft) break; } E[i][j] = E[j][i] = c; }      // over the cable if he must, through nothing else
    const from = P.map((_, a) => { const d = new Float64Array(n).fill(Infinity), via = new Int16Array(n).fill(-1), done = new Uint8Array(n); d[a] = 0; for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && d[i] < (k < 0 ? Infinity : d[k])) k = i; if (k < 0) break; done[k] = 1; for (let i = 0; i < n; i++) if (d[k] + E[k][i] < d[i]) { d[i] = d[k] + E[k][i]; via[i] = k; } } return { d, via }; });
    return { free: (p) => !O.some((o) => inside(o, p, Math.min(o.gap, 0.25))), far: (a, b) => (from[a].d[b] < 1e8 ? from[a].d[b] : 5 + 2 * Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1])), way: (a, b) => { const q = [P[b]]; if (a === b) return q; let k = b; if (from[a].d[b] < 1e8) while ((k = from[a].via[k]) !== a) q.unshift(N[k]); q.unshift(P[a]); return q; } };
  }

  // ---------- legs ----------
  /** Sets off for a place {x, z, yaw, wide, split}: every step from here to there is laid out, the last two land in the stance the work needs. hurry: what is planned now is played that much quicker, so his steps are as long as they are at that pace, and not just more of them. */
  go(G, { v = 3, way } = {}) {
    if (this.walk) this.m.foot = [0, 1].map((s) => this.here(s));      // on his way already: the new way starts from where his feet are now, not from where he last stood still
    const m = this.m, hurry = this.plan ? PACE : 1, t0 = this.t, W0 = this.walk, air = W0 ? W0.steps.filter((q) => q.t > t0 && q.t0 <= t0) : [], v0 = W0 ? W0.speed : 0, P = way || this.web([[m.x, m.z], [G.x, G.z]]).way(0, 1), L0 = Math.max(0.3, air.length ? W0.S(air.at(-1).t) - W0.S(t0) : 0), path = new Path(v0 > 0.5 ? [P[0], [m.x + Math.sin(W0.dir) * L0, m.z + Math.cos(W0.dir) * L0], ...P.slice(1)] : P), D = path.L, free = smooth(0.45, 1.1, D), way1 = [m.yaw]; for (let s = 0; s <= D; s += 0.1) way1.push(way1.at(-1) + wrap(path.yaw(s) - way1.at(-1)));
    // which way he faces as he goes, and from where on he turns to the work
    const ahead = (s) => lerp(m.yaw, way1[Math.min(way1.length - 1, 1 + Math.round(s * 10))], free), last = ahead(D) + wrap(G.yaw - ahead(D)), turn = Math.min(D * 0.6, 0.9 + 0.45 * Math.max(0, Math.abs(last - ahead(D)) - 1)), F = this.stance({ ...G, yaw: last }), steps = [...air], N = [[t0, 0]], Y = [[t0, m.yaw]], from = [0, 1].map((s) => { const q = air.findLast((k) => k.f === s) || this.here(s); return { ...q, yaw: m.yaw + wrap(q.yaw - m.yaw) }; });
    let t = t0 + (W0 ? 0 : 0.04), S = 0, f, n = 0, turned = m.yaw, dash = 2.35, up = 0;
    const face = (y) => { turned = far(y); Y.push([t, turned]); }, far = (y) => turned + clamp(y - turned, -1.3, 1.3), want = (s) => lerp(lerp(m.yaw, ahead(s), smooth(0, Math.min(0.55, D * 0.35), s)), last, smooth(D - turn, D - 0.02, s));
    const step = (p, len, T, run) => { const a = from[f], sw = Math.max(0.16, Math.min(T * lerp(0.82, 1.20, run), t - (a.t ?? -9) - 0.09, t - t0 - (n ? 0.02 : 0))), q = { f, ...p, t, t0: t - sw, len, run, up, a }; steps.push(q); from[f] = q; f = 1 - f; n++; };
    if (air.length) { const l = air.at(-1), d = path.yaw(0.2); t = l.t; f = 1 - l.f; S = clamp((l.x - m.x) * Math.sin(d) + (l.z - m.z) * Math.cos(d), 0.05, clamp(D, 0.9, 2.4)); n = 2; N.push([t, Math.min(D, W0.S(t) - W0.S(t0))]); }      // the step he is in ends as it was planned, for the feet and for the hips
    else { const d = path.yaw(0.2), on = (s) => (from[s].x - m.x) * Math.sin(d) + (from[s].z - m.z) * Math.cos(d), dy = (D > 0.6 ? ahead(0.2) : last) - m.yaw; f = Math.abs(dy) > 0.6 ? (dy > 0 ? 0 : 1) : on(0) < on(1) ? 0 : 1; dash -= 0.75 * smooth(0.8, 1.6, Math.abs(dy)); }
    if (D < 0.5 && Math.abs(last - m.yaw) > 1.5) { const y = lerp(m.yaw, last, 0.5), H = this.stance({ ...G, x: lerp(m.x, G.x, 0.5), z: lerp(m.z, G.z, 0.5), yaw: y }); t += 0.30; step(H[f], 0.35, 0.30, 0); N.push([t, D * 0.4]); face(y); }      // about turn, in two goes
    for (;;) {
      const p = path.at(Math.min(D, S + 0.4)), o = this.world.ground(p[0], p[1], m.y + 0.7, this.o), wet = this.world.waterY(p[0], p[1]) - o.h, soft = clamp(o.soft * 3, 0, 1), R = D - S, hill = slope(up = this.grade(path, S)), v1 = Math.min(dash + 0.75 * n, v * (1 + 0.022 * clamp(D - 6, 0, 9)) * (n ? 1 : 0.8), 1.1 + 0.95 * D, 1.05 + 1.55 * R) * lerp(1, 0.62, soft) * lerp(1, 0.45, clamp(wet / 0.8, 0, 1)) * hill.pace, run = smooth(2.1, 2.65, v1 * hurry), T = (n ? beat(v1 * hurry)[0] : Math.min(0.40, beat(v1 * hurry)[0])) * hurry * hill.len * this.k, L = v1 * T * (n ? 1 : 0.72), k = R < 0.45 ? 1 : Math.max(R > 0.85 ? 2 : 1, Math.ceil(R / L - 0.18));
      if (k < 2 || n > 200) {
        const q = F[f], len = Math.max(R, Math.hypot(q.x - from[f].x, q.z - from[f].z) * 0.5), g = 1 - f; t += T * clamp(0.40 + 0.60 * R / L, 0.58, 1); step(q, len, T, run * 0.6); N.push([t, D - Math.min(0.40, R * 0.42)]); face(lerp(last, turned, 0.25)); const w = Math.hypot(F[g].x - from[g].x, F[g].z - from[g].z);
        if (w > 0.05 || Math.abs(F[g].yaw - from[g].yaw) > 0.12) { t += clamp(0.18 + w * 0.18, 0.22, 0.34); step(F[g], w, 0.32, 0); } else t += 0.16; N.push([t, D]); Y.push([t, last]); break;
      }
      const S0 = S, near = S + R / k; S = this.across(path, near, S0); const len = S - S0; t += T * (S > near ? Math.max(1, 0.5 + 0.5 * len / L) : lerp(0.72, 1, clamp(len / L, 0, 1))); const b = path.at(S), y = far(want(S)), a = from[1 - f].yaw, w = (f ? -1 : 1) * lerp(0.095, 0.072, run) * lerp(1, 1.3, soft) * this.k, lead = lerp(Math.min(len / 2, 0.36), Math.min(len / 2, 0.30), run) * (1 - (up < 0 ? 0.55 * Math.max(up, -0.5) : 0.55 * up * smooth(0.75, 0.35, up)));
      step(this.sole(b[0] + Math.cos(y) * w - Math.sin(y) * 0.04, b[1] - Math.sin(y) * w - Math.cos(y) * 0.04, a + clamp(y + (f ? -1 : 1) * (0.09 + 0.30 * smooth(0.30, 0.75, up)) - a, -1.2, 1.2)), len, T, run); N.push([t, S - lead]); face(want(S - lead));
    }
    // no foot stays behind longer than the leg can reach
    const run = glide(N, v0); for (const q of steps) if (q.a && !air.includes(q)) for (let u = Math.max(t0, (q.a.t ?? 0) + 0.10); u < q.t0; u += DT) { const p = path.at(run(u)); if (Math.hypot(p[0] - q.a.x, p[1] - q.a.z) > 0.46 * this.k) { q.t0 = u; break; } }
    return (this.walk = { G, last, path, D, steps: steps.sort((a, b) => a.t - b.t), S: run, Y: glide(Y), t0, t1: t, born: W0 ? W0.born : t0, k: -1, speed: v0, dir: path.yaw(0) });
  }
  /** Where a boot comes down that would land at S: not in a crack of the split rock, but on the nearer of its two sides, if that is a step further on than the last one (from). */
  across(path, S, from) { const W = this.world, bad = (s) => { const p = path.at(Math.min(s, path.L)); return W.rim(p[0], p[1]) !== null; }; if (!W.rim || !bad(S)) return S; for (let e = 0.08; e < 2; e += 0.08) { if (S - e > from + 0.40 && !bad(S - e)) return S - e; if (S + e < path.L && !bad(S + e)) return S + e; } return S; }
  /** How steep the way is at S metres along it: up for each metre. */
  grade(path, S) { const h = (s) => { const p = path.at(clamp(s, 0, path.L)); return this.floor(p[0], p[1], this.m.y + 0.9); }, a = clamp(S - 0.35, 0, path.L), b = clamp(S + 0.65, 0, path.L); return b - a < 0.25 ? 0 : clamp((h(b) - h(a)) / (b - a), -1.2, 1.2); }
  /** Where a foot stands, or last stood. */
  here(s) { return this.walk?.steps.findLast((q) => q.f === s && q.t <= this.t) || this.m.foot[s]; }
  /** One tick of walking: the hips go along the line, each foot stands still or swings to its next place. */
  stride() {
    const m = this.m, W = this.walk, t = this.t, g = (this.g = { a: 0, c: 0, s: 0, run: 0, v: 0, acc: 0 }), far = (q) => (q ? clamp(q.len / 0.8, 0, 1.15) : 0);
    if (W) {
      const q = W.path.at(W.S(t)), d = Math.hypot(q[0] - m.x, q[1] - m.z) / DT; g.acc = clamp((d - W.speed) / DT, -9, 9); W.speed = g.v = d; if (d > 0.2) W.dir = Math.atan2(q[0] - m.x, q[1] - m.z); m.x = q[0]; m.z = q[1]; m.yaw = W.Y(t);
      let k = -1; while (k < W.steps.length - 1 && W.steps[k + 1].t <= t) k++; const A = W.steps[k], B = W.steps[k + 1]; if (k !== W.k) { W.k = k; if (A && A.len > 0.12) this.fire(() => this.tread(A)); }
      if (B) { const a = A ? A.t : W.t0, x = clamp((t - a) / (B.t - a), 0, 1), e = B.f ? 1 : -1; g.a = lerp(far(A), k + 2 >= W.steps.length ? 0 : far(B), smooth(0, 1, x)); g.c = e * Math.cos(PI * x); g.s = e * Math.sin(PI * x); g.x = x; g.run = lerp(A ? A.run : 0, B.run, x); }
      if (t >= W.t1) { m.foot = [0, 1].map((s) => this.here(s)); m.x = W.G.x; m.z = W.G.z; m.yaw = W.last; this.walk = null; }
    }
    this.feet = [0, 1].map((s) => {
      const A = this.here(s), B = this.walk?.steps.find((q) => q.f === s && q.t > t), land = (q) => lerp(0.03, 0.30, smooth(0.25, 0.8, q.len)) * (1 - 0.75 * q.run) * clamp(1 - 2.4 * (q.up || 0), -0.15, 1.3), K = this.kick; let r = 0, q = A, free = 0;
      if (K && K.s === s) { const k = K.at(t, A); if (k) return { pitch: 0, roll: 0, rho: 0, toe: 0, ...k }; }
      if (A.t !== undefined && t - A.t < 0.12) r = land(A) * (1 - smooth(0, 0.11, t - A.t));
      if (B) {
        const r0 = lerp(0.15, 0.78, smooth(0.15, 0.8, B.len + 0.35 * Math.max(0, B.up || 0))) * lerp(1, 1.15, B.run) * smooth(0, 0.15, t - this.walk.born);
        if (t < B.t0) r -= r0 * smooth(B.t0 - lerp(0.24, 0.16, B.run), B.t0, t) ** 1.4;
        else { const u = (t - B.t0) / (B.t - B.t0), [a, b] = ROLL[B.run > 0.5 ? 1 : 0](u), w = smooth(0, 1, u), over = Math.max(0, ...[0.25, 0.5, 0.75].map((k) => { return (this.floor(lerp(A.x, B.x, k), lerp(A.z, B.z, k), m.y + 0.7) + 0.04 - lerp(A.y, B.y, k)) / (k === 0.5 ? 1 : 0.87); })), lift = Math.max(over, lerp(0.045, 0.13 + 0.12 * smooth(0.95, 1.5, B.len), B.run) * Math.min(1, 0.4 + B.len) + Math.max(A.sink || 0, B.sink || 0, 0) * 0.75);      // the faster, the higher the heel comes up behind him
          r = b * land(B) - a * r0; free = smooth(0, 0.3, u); q = { x: lerp(A.x, B.x, w), z: lerp(A.z, B.z, w), y: lerp(A.y, B.y, w) + lift * Math.sin(PI * u ** lerp(1, 0.8, B.run)) ** 0.9, yaw: lerp(B.a.yaw, B.yaw, w), pitch: lerp(A.pitch, B.pitch, w), roll: lerp(A.roll, B.roll, w) };
          const e = s ? -1 : 1, lx = Math.cos(m.yaw) * e, lz = -Math.sin(m.yaw) * e, y = (q.x - m.x) * lx + (q.z - m.z) * lz, near = (clamp(y, 0.08 * this.k, 0.17 * this.k) - y) * Math.sin(PI * w); q.x += lx * near; q.z += lz * near; q.y = Math.min(q.y, Math.max(A.y, B.y, m.y + (this.b.up - 0.345) * this.k)); }      // round a bend the foot goes with him, not straight across
      } else r -= this.b.tip + (this.back === s ? 0.55 * smooth(0.72, 0.48, this.b.up) : 0);                      // on his toes, or squatting with one heel up
      r = this.ankle(q, r, s); return { ...q, rho: r, toe: Math.max(0, -r * (1 - 0.8 * free)) };
    });
    // he climbs with the ground: without the second part his hips would trail a third of a metre behind it on a steep bank. hill: how steep it is under him, up for each metre he goes
    settle(m, 'hill', W ? this.grade(W.path, W.S(t)) : 0, 7); settle(m, 'y', (this.feet[0].y + this.feet[1].y) / 2 + lerp(-0.22, 0.10, smooth(0.25, 0.65, m.hill)) * Math.abs(this.feet[0].y - this.feet[1].y) + m.hill * g.v * 2 / 11, 11);
    // the hips know beforehand how far they have to come down for the leg that stands behind, or steps down
    let low = 0; const size = this.k; for (const u of W || this.kick ? [t, t + 0.07, t + 0.14, t + 0.21] : [t]) {
      const w = this.walk, q = w ? w.path.at(w.S(u)) : [m.x, m.z], a = w ? w.Y(u) : m.yaw, f = [Math.sin(a), Math.cos(a)];
      for (const s of [0, 1]) { if (this.walk?.steps.some((k) => k.f === s && k.t0 < u && k.t > u)) continue; let A = this.walk?.steps.findLast((k) => k.f === s && k.t <= u) || m.foot[s]; if (this.kick?.s === s) A = this.kick.at(u, A) || A; const e = (s ? -0.096 : 0.096) * size, x = A.x - q[0] - f[1] * e, z = A.z - q[1] + f[0] * e, back = x * f[0] + z * f[1] < 0, d = Math.hypot(x, z) / size - (back ? 0.07 : 0); low = Math.max(low, (m.y - A.y) / size + this.b.up - 0.126 - (back ? 0.075 : 0) - Math.sqrt(Math.max(0.1, 0.728 - d * Math.abs(d)))); }
    }
    settle(this.b, 'low', low, 14);
  }
  /** An ankle bends only so far, uphill hardly at all: then the heel comes up, and he climbs on his toes. r: how far the boot is turned already, over the heel (+) or the ball (-). */
  ankle(q, r, s) {
    const { SOLE } = this.fig.body, { m, b, k: size } = this, h = this.me(s ? -0.092 : 0.092, b.up - b.low - 0.02, b.fwd), side = this.dir(1, 0, 0), flat = euler(q.yaw, q.pitch, q.roll), most = lerp(lerp(1.3, 0.45, smooth(0.50, 0.90, b.up - b.low)), 0.14, smooth(0.06, 0.36, m.hill)); let was = r;
    for (let k = 0; k < 5; k++) { const c = r > 0 ? SOLE.heel : [s ? -SOLE.ball[0] : SOLE.ball[0], SOLE.ball[1], SOLE.ball[2]], R = by(flat, turn([1, 0, 0], -r)), a = add(add([q.x, q.y, q.z], go(flat, c), size), go(R, sub(SOLE.ankle, c)), size), K = this.fig.two(h, a, LEN.thigh * size, LEN.shin * size, cross(sub(a, h), side)), over = Math.asin(clamp(dot(unit(sub(K.mid, a)), R[2]), -1, 1)) - most; if (over < 0.01) break; r = Math.max(Math.min(was, -0.95), r - 0.75 * over); }
    return r;
  }
  tread(q) { const p = [q.x, q.y, q.z], d = this.world.waterY(q.x, q.z) - q.y; if (d > 0.12) this.noise('wadestep', clamp(d, 0.2, 0.8), p); else this.noise('step', 0.55, p, { mud: clamp((q.sink || 0) * 9, 0, 1) * (this.world.arid && !(this.world.soaked > 0.1) ? 0 : 1), wet: this.world.wet }); this.dip = Math.max(this.dip, Math.min(0.42, (q.sink || 0) + 0.05)); if (q.sink > 0.05) this.spray(p, 3, 0.8); }
  spray(p, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, k = Math.random(); this.fx.clod.add(p[0] + Math.cos(a) * 0.1, p[1] + 0.12, p[2] + Math.sin(a) * 0.1, this.fx.T, Math.cos(a) * v * k, 0.6 + Math.random() * v, Math.sin(a) * v * k, 0.008 + Math.random() ** 2 * 0.026, 0, 1, 0.9, Math.random()); } }

  // ---------- hands and back ----------
  /** An arm with nothing to do: it hangs, and swings against the legs. */
  swing(s) {
    return () => {
      const g = this.g, o = s ? -1 : 1, c = -o * g.c, on = Math.min(1, g.a * 1.3), run = g.run * on, up = Math.max(0, this.m.hill) * on, down = Math.min(0.6, Math.max(0, -this.m.hill)) * on, a = 0.05 + c * g.a * lerp(0.40, 0.60, g.run) - 0.14 * run + 0.35 * up - 0.10 * down, e = a + 0.30 + 0.85 * run + 0.16 * Math.max(0, c) * g.a + 0.5 * up + 0.9 * down, n = o * lerp(0.05, -0.10, run);      // the forearms come in a little when he runs, but never across the chest
     
      const p = add(add(this.sh[s], unit(this.dir(o * (0.15 + 0.07 * run + 0.55 * down), -Math.cos(a), Math.sin(a))), LEN.arm * this.k), unit(this.dir(n, -Math.cos(e), Math.sin(e))), (LEN.fore + 0.092) * this.k), push = smooth(0.50, 0.66, this.m.hill) * Math.min(1, 2 * g.v) * (1 - run), v = { p, b: unit(this.dir(-o * 0.25, Math.sin(e), Math.cos(e))), f: 0.30 + 0.25 * run, w: 0, e: -0.18 - 0.5 * down, k: 0 };
      if (push > 0) { const T = this.thigh(s); v.p = mix(p, T.p, push); v.b = unit(mix(v.b, T.b, push)); v.e = lerp(v.e, 0.35, push); v.f = lerp(v.f, 0.30, push); } return v;      // where it is really steep he pushes with a hand on each thigh
    };
  }
  /** The top of his thigh, just above the knee, and which way a hand lies on it. */
  thigh(s) {
    const { b, k } = this, o = s ? -1 : 1, F = this.feet[s], h = this.me(o * 0.092, b.up - b.low - 0.02, b.fwd), a = [F.x - Math.sin(F.yaw) * 0.02 * k, F.y + 0.115 * k, F.z - Math.cos(F.yaw) * 0.02 * k], K = this.fig.two(h, a, LEN.thigh * k, LEN.shin * k, cross(sub(a, h), this.dir(1, 0, 0))), u = unit(sub(K.mid, h)); return { p: add(add(add(h, u, LEN.thigh * 0.80 * k), K.pole, 0.105 * k), this.dir(o * 0.02 * k, 0, 0)), b: unit(add(this.dir(-o, 0, 0), u, 0.35)) };
  }
  /** A hand on a ladder: g metres along it to his left from the middle, k metres down from the held edge. yaw: how he stands to it. */
  grip(s, l, g = 0, k = 0.012, o = {}, yaw = this.m.yaw) { const { f } = l.v, X = Math.cos(yaw), Z = -Math.sin(yaw), left = f[0] * X + f[2] * Z, e = left < 0 ? -g : g, c = left < 0 === !s ? 1 : -1; return () => { const { E, f, w } = l.v; return { p: add(add(E, w, k), f, e), b: mul(f, c), f: 1, w: 0, e: 0, k: 1, ...o }; }; }
  rest(s, T = 0.4) { this.hands[s].to(this.swing(s), T); }
  hold(s, get, T, via) { this.hands[s].to(get, T, via); }
  /** Lets go: the hand runs on a little and comes back. */
  free(s, T = 0.4) { const h = this.hands[s], v = h.v, d = h.d || [0, 0, 0], t0 = this.t; h.set(() => { const e = Math.exp(-(this.t - t0) / 0.05); return { ...v, k: 0, f: lerp(0.35, v.f, e * e), p: add(v.p, d, 0.05 * (1 - e)) }; }); this.rest(s, T); }

  /** The back and the knees follow the hands: low work is done squatting, high work stretched out. */
  posture() {
    const { b, m, g, k } = this, L = this.dir(1, 0, 0), F = this.dir(0, 0, 1), at = [m.x, m.y, m.z], now = this.load.map((l) => { const v = l.v; l.v = l.look(1.9); return v; }), H = this.hands.map((h) => { const v = h.at(1.9), d = mul(sub(v.p, at), 1 / k); return [dot(d, L), d[1], dot(d, F), v.k]; }); this.load.forEach((l, i) => { l.v = now[i]; }); const K = Math.max(H[0][3], H[1][3]), sum = H[0][3] + H[1][3] || 1, [X, Y, Z] = [0, 1, 2].map((i) => (H[0][i] * H[0][3] + H[1][i] * H[1][3]) / sum), low = smooth(1.02, 0.14, Y), high = smooth(1.5, 2.05, Y), walk = Math.min(1, g.a * 1.2);
    const far = lerp(0.36, Math.sqrt(Math.max(0.02, 0.384 - Math.max(0, Y - 1.44) ** 2)), smooth(1.4, 1.7, Y)), least = this.least = 0.355 + Math.max(0, ...this.feet.map((q) => (q.y - m.y) / k));
    let cp = 1.0 * low - 0.10 * high, hp = 0.43 * low - 0.03 * high, fwd = -0.20 * low + 0.03 * high, up = 0.4;
    for (let i = 0; i < 7; i++) {                                             // hips down, back forward, until the shoulders are an arm's length from the work and the head is not over it
      const sy = 0.105 * Math.cos(hp) + 0.16 * Math.cos((hp + cp) / 2) + 0.198 * Math.cos(cp), sz = 0.105 * Math.sin(hp) + 0.16 * Math.sin((hp + cp) / 2) + 0.198 * Math.sin(cp), gap = Z - fwd - sz; up = Y + Math.sqrt(Math.max(0.03, 0.36 - gap * gap)) - sy;
      const e = Math.max(0, gap - far), d = Math.max(0, least + 0.03 - up), c = Math.max(0, 0.25 * low - gap); fwd = clamp(fwd + e * 0.5 - c * 0.7, -0.30, 0.06); cp = clamp(cp + e * 0.7 + d * 0.9 - c * 0.5, -0.3, 1.38); hp = clamp(hp + e * 0.3 + d * 0.5 - c * 0.3, -0.2, 0.75); } up = clamp(up, least, 0.972);
    const hill = Math.atan(m.hill) * Math.min(1, g.v * 1.5), lean = 0.05 + 0.040 * g.v + clamp(g.acc * 0.012, -0.10, 0.12) + (hill > 0 ? 0.62 : 0.30) * hill, load = this.load.length && this.one ? 0.075 * (this.h ? -1 : 1) : 0;
    settle(b, 'up', lerp(lerp(0.966, lerp(0.976, 0.915, g.run), walk) - lerp(0.05, 0.09, walk) * Math.abs(hill), up, K), 15); settle(b, 'cp', lerp(lean, cp + lean * 0.5, K), 13); settle(b, 'hp', lerp(lean * 0.45, hp, K), 13); settle(b, 'fwd', lerp(0.02 * g.run + (hill > 0 ? 0.15 * smooth(0.75, 0.35, hill) : 0.10) * hill, fwd, K), 17); settle(b, 'side', (this.lean || 0) + 0.030 * this.bias, this.bias ? 3 : 11); settle(b, 'cy', K * 0.5 * clamp(Math.atan2(X, Math.max(0.3, Z)), -0.9, 0.9), 9); settle(b, 'cr', load, 8); settle(b, 'pull', this.pull, 12); settle(b, 'tip', 0.55 * K * smooth(1.95, 2.12, Y), 10);
    // where he looks: at what the hands do, or down the way ahead
    const W = this.walk, e = this.aim ? this.aim() : K > 0.4 ? add(add(at, L, X * k), F, Z * k).map((q, i) => (i === 1 ? m.y + Y * k : q)) : W ? (() => { const s = W.S(this.t), q = W.path.at(Math.min(W.D, s + 3.2)); return W.D - s < 0.5 ? null : [q[0], Math.min(this.floor(q[0], q[1], m.y + 4) + 0.55, m.y + (b.up + 0.75) * k), q[1]]; })() : null;
    const d = e && sub(e, [m.x + F[0] * b.fwd * k, m.y + (b.up + 0.62) * k, m.z + F[2] * b.fwd * k]); settle(b, 'ny', d ? clamp(Math.atan2(dot(d, L), dot(d, F)), b.cy - 1.15, b.cy + 1.15) : b.cy * 0.5, 9); settle(b, 'nr', this.tilt, 6); settle(b, 'np', this.nod + (d ? clamp(Math.atan2(-d[1], Math.hypot(d[0], d[2])), b.cp - 0.75, b.cp + 0.70) : 0.12 + b.cp * 0.35), 9);
  }
  /** Everything in one row of numbers. */
  fill() {
    const { J, JOINT } = this.fig.body, { b, m, g, row: P, k: size } = this, k = g.a, bounce = -Math.min(1, k) * (0.036 * g.run * Math.cos(TAU * ((g.x || 0) - 0.36)) + 0.006 * (1 - g.run) * Math.cos(TAU * ((g.x || 0) - 0.12))), T = b.pull;      // running he is lowest over the foot, walking highest
    P.set([m.x, m.y, m.z, m.yaw, (b.side + 0.026 * g.s * Math.min(1, k) * (1 - 0.6 * g.run)) * size, Math.max(Math.min(this.least, b.up), b.up + bounce + 0.10 * b.tip - 0.06 * T - b.low) * size, (b.fwd - 0.17 * T) * size, -0.11 * g.c * k, b.hp - 0.10 * T, 0.065 * g.s * k, b.cy + 0.10 * g.c * k, b.cp - 0.34 * T, b.cr - 0.03 * g.s * k, b.ny, b.np, b.nr]);
    this.feet.forEach((q, s) => P.set([q.x, q.y, q.z, q.yaw, q.pitch, q.roll, q.rho, q.toe], FOOT + s * 8));
    // shoulders, for the arms of the next tick; where a hand is out of reach he bends a little more, and what he carries comes along with his arms
    const o = turn(UP, P[3]), pel = by(o, euler(P[7], P[8], P[9])), chest = by(o, euler(P[10], P[11], P[12])), c = add(add(add([P[0], P[1], P[2]], go(o, [P[4], P[5], P[6]])), go(pel, sub(JOINT.waist, JOINT.hips)), size), go(half(pel, chest), sub(JOINT.chest, JOINT.waist)), size);
    this.sh = [0, 1].map((s) => add(c, go(chest, sub(J('arm', s), JOINT.chest)), size)); const F = this.dir(0, 0, 1), L = this.dir(1, 0, 0), none = [0, 0, 0]; let short = none;
    this.hands.forEach((h, s) => { if (h.v.k < 0.5) return; const d = sub(h.v.p, this.sh[s]), l = len(d), e = (l / size - 0.655) * h.v.k; if (e < 0) return; if (h.v.f > 0.9 && l - 0.67 * size > len(short)) short = mul(d, 1 - 0.67 * size / l);
      const bend = (k, x, most, lo, hi) => { b[k] = clamp(b[k] + clamp(x * e / l, -most, most), lo, hi); }; bend('up', d[1] * 0.35, 0.012, this.least, 1.0); bend('cp', dot(d, F) * 0.9 - d[1] * 0.5, 0.03, -0.3, 1.5); bend('fwd', dot(d, F) * 0.25, 0.008, -0.25, 0.16); bend('side', dot(d, L) * 0.2, 0.008, -0.12, 0.12); });
    if (!this.load.some((l) => l.held === 1)) short = none;
    this.hands.forEach((h, s) => { const v = h.v; P.set([...(v.k > 0.5 ? sub(v.p, short) : v.p), ...v.b, v.f, v.w, v.e], ARM + s * 9); });
    for (let i = 0; i < 2; i++) { const l = this.load.find((q) => q.i === i), a = PLANK + i * 10; if (l) P.set([...(l.held === 1 ? sub(l.v.E, short) : l.v.E), ...l.v.f, ...l.v.w, l.held], a); else P[a + 9] = 0; }
    P.set(this.hook ? [...this.hook.v.p, this.hook.n] : [0, 0, 0, 0], HOOK); P[HELD] = this.hook ? this.hook.by : 0; P[STROP] = this.strop; P[SEAT] = this.seat; P[PERCH] = this.perch; P[FLANK] = this.flank; P[ROOF] = this.roof < 1 ? this.roof : 1 + this.knee; const q = this.truck.toBody([m.x - this.truck.p[0], 0, m.z - this.truck.p[2]]); P[NEAR] = smooth(2.6, 0.9, Math.hypot(Math.max(0, Math.abs(q[0]) - (this.truck.track ? 1.12 : 0.9)), Math.max(0, Math.abs(q[2] + 0.23) - 2.43))); if (this.seat > 0) this.ride(P, this.seat); if (this.perch > 0) this.cling(P, this.perch, this.flank); if (this.roof > 0) crest(this, P, P[ROOF]);
  }
  tick() {
    this.t += DT; for (const j of [...this.jobs]) if (j.next().done) this.jobs.splice(this.jobs.indexOf(j), 1);
    this.stride(); for (const l of this.load) { l.tick(); if (l.held === 1) l.v = { ...l.v, f: this.past(l.v.E, l.v.f) }; } for (const h of this.hands) h.tick(); this.hook?.tick(); this.posture(); this.fill();
  }

  // ---------- in and out of the truck ----------
  /** A standing place beside the truck, in its own axes; yaw 0 faces the way it does. */
  spot(x, z, yaw, o) { const p = this.truck.on(x, this.truck.S.cg, z); return { x: p[0], z: p[2], yaw: this.m.yaw + wrap(this.head + yaw - this.m.yaw), ...o }; }
  handle() { if (this.truck.track) return { p: this.on(1.13, 1.33, this.step[1] + 0.22), b: this.truck.toWorld([0, 0, -1]), f: 0.9, w: 0, e: 0, k: 0.3 }; const { S } = this.truck, a = 1.19 * ajar(this.seat), [r, y] = S.latch, s = Math.sin(a), c = Math.cos(a); return { p: this.on(-S.door[0] - s * r - 0.05 * c, y, 0.638 + (S.fore || 0) - c * r + 0.05 * s), b: [0, 1, 0], f: 0.9, w: 0, e: 0, k: 0.3 }; }
  /** Between standing at his door (0) and sitting in his seat (1): the one film, run either way. It was made on the 110: low, back: where the seat of this one is; floor: how much deeper than in the film the floor lies that his boots come down on. */
  ride(P, u) {
    const T = this.truck, h = this.head, L = this.film, A = L.body(u), w = smooth(0, 0.24, u), at = smooth(0.3, 0.9, u), low = (T.S.seat || 0) * at, back = T.track ? 0 : (T.S.sit?.[1] || 0) * at - (T.S.fore || 0), floor = T.track ? 0 : 0.79 - T.S.mat - T.S.hub - 0.0085, up = T.track ? A[3] : 0, soon = Math.min(0.24, 0.24 * Math.hypot(T.v[0], T.v[2])), put = (i, k, q, y = 0, down = low) => { const p = this.on(q[0], q[1] - down, q[2] - back); p[1] -= y; for (let c = 0; c < 3; c++) P[i + c] = lerp(P[i + c], p[c], k); };
    put(0, w, [A[0], up, A[1]], up);      // high up on her the slope counts: there the hips stay over the hatch, not over the ground beside it
    P[3] += wrap(A[2] + h - P[3]) * w; [0, A[3], 0, 0, ...A.slice(4), 0].forEach((q, k) => { P[4 + k] = lerp(P[4 + k], q, w); });
    for (const s of [0, 1]) {                                                  // soon: while she creeps along, the second boot leaves the ground right after the first
      const F = L.foot[s](u), i = FOOT + s * 8, f = s ? smooth(0.36 - soon, 0.48 - soon, u) : smooth(0.08, 0.17, u); put(i, f, F, 0, floor * smooth(0.40, 0.79, F[1])); P[i + 3] += wrap(F[3] + h - P[i + 3]) * f; P[i + 4] *= 1 - f; P[i + 5] *= 1 - f; P[i + 6] = lerp(P[i + 6], F[4], f); P[i + 7] = lerp(P[i + 7], Math.max(0, -F[4]) * 0.4, f);
      const H = L.hand[s](u), j = ARM + s * 9, g = s ? smooth(0.04, 0.30, u) : smooth(0.12, 0.28, u); put(j, g, H); [...T.toWorld([H[3], H[4], H[5]]), H[6], 0, 0].forEach((q, k) => { P[j + 3 + k] = lerp(P[j + 3 + k], q, g); });
      const e = s && !T.track ? smooth(0.70, 0.84, u) * smooth(0.995, 0.955, u) : 0; if (e > 0) { const a = 1.19 * ajar(u), n = Math.sin(a), k = Math.cos(a), q = this.on(-T.S.door[0] - n * 0.42 + k * 0.09, 1.10, 0.638 + (T.S.fore || 0) - k * 0.42 - n * 0.09); for (let i = 0; i < 3; i++) P[j + i] = lerp(P[j + i], q[i], e); }      // his outer hand holds the grip inside the door and pulls it shut, or pushes it open
    }
  }
  *climb(to, T) {
    const from = this.seat, tank = this.truck.track, side = () => (tank ? this.on(0.36, 2.0, -0.8) : this.on(-0.85, 1.1, 0.1)), boots = [0.30, 0.46, 0.60, 0.74]; if (!to) this.stand(this.spot(...this.step)); this.hands[0].set(() => this.handle()); if (!tank) this.fire(() => this.noise('latch', 0.7, side()));
    for (let t = 0, shut = 0; t < T - 1e-6;) { t += DT; const x = Math.min(1, t / T); const was = this.seat; this.seat = lerp(from, to, lerp(x, smooth(0, 1, x), 0.35)); if (tank) { for (const b of boots) if ((was - b) * (this.seat - b) < 0) this.fire(() => this.noise('boot', 0.6, this.on(1.0, 1.0 + b, -0.75))); } else if (!shut && (to ? this.seat > 0.965 : this.seat < 0.03)) { shut = 1; this.fire(() => this.noise('door', 0.8, side())); } yield; } this.seat = to; if (to) for (const s of [0, 1]) this.hands[s].set(this.swing(s));
  }
  *leave() { if (this.perch) yield* this.scale(0); if (this.roof) yield* this.descend(); if (!this.seat) return; if (this.truck.up < 0.6) { this.stand(this.spot(-1.6, 2.2, 0)); this.seat = 0; return; } yield* this.climb(0, (this.truck.track ? 1.9 : 1.0) * this.seat + 0.05); this.rest(0, 0.3); }
  *enter() { this.hold(0, () => this.handle(), 0.25); yield* this.wait(0.2); yield* this.climb(1, this.truck.track ? 2.3 : 1.25); this.strop = 0; }
  /** After the work: back to his door and in. If the truck has gone, he waits for it, or runs after it. */
  *home() {
    const T = this.truck; this.hook = this.aim = this.mine = null; this.pull = this.lean = 0; if (this.strop > 0) this.strop = 0; if (this.perch) yield* this.scale(0); if (this.roof) yield* this.descend(); if (this.seat > 0) { yield* this.climb(1, (T.track ? 2.3 : 1.25) * (1 - this.seat) + 0.1); return; } for (const s of [0, 1]) if (this.hands[s].v.k) this.free(s); let next = 0, was = this.walk && this.walk.G;
    while (this.seat < 1) {
      const v = Math.hypot(T.v[0], T.v[2]), G = this.spot(...this.step), d = Math.hypot(G.x - this.m.x, G.z - this.m.z), creep = v > 0.2 && v < 1.2;
      if (T.up < 0.6) {                                                       // she has gone over on her side: he keeps clear of her, and waits there
        const g = this.walk ? this.walk.G : this.m, a = Math.atan2(this.m.x - T.p[0], this.m.z - T.p[2]), L = v > 0.5 ? 6 : 4, low = this.world.height(T.p[0], T.p[2]) - 1.5;
        if (this.t > next && Math.hypot(g.x - T.p[0], g.z - T.p[2]) < L - 0.6) { const P = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1].map((k) => ({ x: T.p[0] + Math.sin(a + k) * L, z: T.p[2] + Math.cos(a + k) * L })), G = P.find((q) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([u, w]) => this.floor(q.x + u, q.z + w) > low)) || P[0]; next = this.t + 0.30; this.go({ ...G, yaw: Math.atan2(T.p[0] - G.x, T.p[2] - G.z) }, { v: 3.4 }); }      // straight away from her, but not down into the gully, nor on to the edge of it
        was = null; yield; continue;
      }
      const w = this.world, B = w.bridge, q = TRIAL ? null : w.locate(T.p[0], T.p[2], {});
      if (q && q.s > B.s0 - T.S.berth && q.s < B.s1 + T.S.berth && Math.abs(q.d) < 3) {      // she is on the bridge, and there is no room beside her: he waits at the end that he is nearer to
        const s = w.locate(this.m.x, this.m.z, {}).s, over = Math.abs(s - q.s) > 2.5 ? s > q.s : s > (B.s0 + B.s1) / 2, p = w.at(over ? B.s1 + 1.2 : B.s0 - 1.2, w.locate(G.x, G.z, {}).d < 0 ? -2.3 : 2.3), g = this.walk ? this.walk.G : this.m; if (this.t > next && Math.hypot(g.x - p.x, g.z - p.z) > 0.3) { next = this.t + 0.30; this.go({ x: p.x, z: p.z, yaw: Math.atan2(T.p[0] - p.x, T.p[2] - p.z) }, { v: 3 }); }
        was = null; yield; continue;
      }
      if (creep) { G.x += T.v[0] * 0.35; G.z += T.v[2] * 0.35; }              // she creeps along: he walks beside her door, and gets in as he goes
      const moved = was ? Math.hypot(G.x - was.x, G.z - was.z) : 9, off = creep ? d : this.walk ? (this.walk.t1 - this.t < 0.1 ? moved : 9) : d + 0.3 * Math.abs(wrap(G.yaw - this.m.yaw));
      if (v < 1.2 && off < 0.12 + 0.4 * v) { yield* this.enter(); return; }
      else if (this.t > next && (moved > Math.max(0.12, 0.15 * d) || !this.walk) && T.up > 0.6 && (v < 3 || !this.walk || this.walk.t1 - this.t < 1.2)) { next = this.t + 0.30; was = G; this.go(G, { v: clamp(d * 0.8 + v, 1.6, 3.4) }); }      // when she is faster than he runs he makes for where she was, and on before he has slowed down for it
      yield;
    }
  }

  // ---------- out on her side ----------
  /** Where he stands before he climbs up, and comes down again: beside the front wing, facing it. */
  below() { return this.spot(this.flank * 1.42, 0.95, -this.flank * PI / 2); }
  /** Between standing there (0) and hanging out over her side (1); e 1: on her left, -1: on her right. What his boots and hands hold is part of her, and so for now is he. How far out he hangs is the truck's to say: it carries him. */
  cling(P, u, e) {
    const T = this.truck, { S, R } = T, [X, Y, , , low] = S.perch, h = this.head, k = T.man?.lean ?? 0.3, s = T.man?.s || 0, a = Math.asin(clamp(e * R[3], -1, 1)), b = Math.asin(clamp(e * R[5], -1, 1)), q = smooth(0.80, 1, u), w = smooth(0, 0.24, u), up = (y) => y + (Y - 1.14) * smooth(0.5, 1.1, y), put = (i, k, p) => { for (let c = 0; c < 3; c++) P[i + c] = lerp(P[i + c], p[c], k); }, round = (i, yaw, k) => { P[i] += wrap(e * yaw + h - P[i]) * k; };
    const A = HANG.body(u), B = [X + clamp(0.24 - 0.15 * low + (0.32 - 0.38 * low) * k + 1.1 * s, 0.10, 0.68), Y + 0.50 - 0.05 * k - 0.55 * low, 0.95 - 0.38 * low, 0.42 + 0.18 * k + 0.35 * low, 0.2, 0.62 + 0.32 * k + 0.7 * s + 0.5 * low, 0.85, 0], [x, y, z, hp, cy, cp, ny, np] = A.map((v, i) => lerp(i === 1 ? up(v) : v, B[i], q)), hips = this.on(e * x, y, z); hips[1] -= y;
    put(0, w, hips); round(3, -PI / 2, w); [0, y, 0, 0, hp + 0.7 * a, 0.5 * b, e * cy, cp + 0.4 * a, 0.3 * b, e * ny, np, 0].forEach((v, i) => { P[4 + i] = lerp(P[4 + i], v, w); });      // his back stays more upright than she does
    for (const j of [0, 1]) {                                                  // 0: the foot and the hand nearer her nose
      const n = e > 0 ? j : 1 - j, F = HANG.foot[j](u), i = FOOT + n * 8, f = j ? smooth(0.32, 0.46, u) : smooth(0.10, 0.20, u); put(i, f, this.on(e * (F[0] + (X - 0.80) * smooth(0.9, 1.1, F[1])), up(F[1]), F[2])); round(i + 3, F[3], f); [a, b, F[4], Math.max(0, -F[4]) * 0.4].forEach((v, c) => { P[i + 4 + c] = lerp(P[i + 4 + c], v, f); });
      const H = HANG.hand[j], G = S.grab[1 - j], v = j ? smooth(0.50, 0.66, u) : smooth(0.62, 0.78, u), i2 = ARM + n * 9, g = smooth(0.04, 0.18, u), o = 4 * v * (1 - v); put(i2, g, this.on(e * (lerp(H[0], G[0], v) + 0.13 * o), lerp(up(H[1]), G[1], v), lerp(H[2], G[2], v)));
      const t = j ? [0, 0, 1] : mix([0, 0, -1], S.grab[2], v); [...unit(T.toWorld([e * t[0], t[1], t[2]])), lerp(0.55, 1, v) - 0.5 * o, 0, 0].forEach((r, c) => { P[i2 + 3 + c] = lerp(P[i2 + 3 + c], r, g); });
    }
  }
  /** Up on to her wing (1) or down from it (0), a boot on the hub on the way. */
  *scale(to) {
    const from = this.perch, T = 1.6 * Math.abs(to - from); for (let t = 0; t < T - 1e-6;) {
      t += DT; const x = Math.min(1, t / T), was = this.perch; if (was > 0.3) this.stand(this.below()); this.perch = lerp(from, to, lerp(x, smooth(0, 1, x), 0.35)); for (const [b, n] of [[0.26, 0.4], [0.55, 0.7], [0.80, 0.8]]) if ((was - b) * (this.perch - b) < 0) this.fire(() => this.noise('wing', n, this.on(this.flank * 0.8, 1.1, 1))); yield;
    }
    this.perch = to;
  }
  /** e 1: on her left side, -1: on her right. */
  *mount({ e }) { if (!(this.perch > 0 && this.flank === e)) { yield* this.leave(); this.flank = e; this.go(this.below()); yield* this.till(0.05); } yield* this.scale(1); }
  /** While he hangs there he goes where she goes. */
  *stay() { while (this.perch) { this.stand(this.below()); yield; } yield* this.home(); }
  comeIn() { this.jobs = [this.home()]; }

  // ---------- up on the roof rack (aloft.js) ----------
  /** Sends him up, or has him come down and in. climbs: he is on his way there just now; coming: down. */
  goUp(o) { this.way = 1; this.jobs = [this.lookout(o)]; }
  getDown(quick) { this.way = -1; this.haste = quick ? 1.8 : 1.2; this.jobs = [this.home()]; }
  get climbs() { return !!this.way && !this.rows; } get coming() { return this.way < 0; }
  /** From beside her wing up on to the rack (1), or down again (0). */
  *rise(to) {
    const from = this.roof, T = 4.0 * Math.abs(to - from); for (let t = 0; t < T - 1e-6;) { t += DT; const x = Math.min(1, t / T), was = this.roof; this.stand(this.below()); this.roof = lerp(from, to, lerp(x, smooth(0, 1, x), 0.35)); for (const [u, n, a] of STEPS) if ((was - u) * (this.roof - u) < 0) this.fire(() => this.noise(n, a, this.on(this.flank * 0.5, u > 0.5 ? 2.0 : 1.1, u > 0.5 ? 0.3 : 1))); yield; } this.roof = to;
  }
  *descend() { this.ready = false; this.knock = null; while (this.knee > 0) { this.knee = Math.max(0, this.knee - DT / 0.4); this.stand(this.below()); yield; } yield* this.rise(0); }
  /** Out, along to her wing, and up. There he stands and looks, goes down on one knee, and knocks twice on the roof: off we go (ready). While he is on the ground she has to stand still, or he comes after her. quick: whoever has seen it once gets it quicker. */
  *lookout({ quick = false } = {}) {
    this.haste = quick ? 1.35 : 1.2; if (!this.roof) { yield* this.leave(); this.flank = -1; if (quick) this.haste = 1.7; for (;;) { this.go(this.below(), { v: quick ? 3.2 : 2.4 }); yield* this.till(0.04); const G = this.below(); if (Math.hypot(G.x - this.m.x, G.z - this.m.z) < 0.22) break; yield* this.wait(0.3); } } if (quick) this.haste = 1.7; yield* this.rise(1);
    const up = function* (T, f) { for (let t = 0; t < T; t += DT) { f(t / T); this.stand(this.below()); yield; } f(1); }.bind(this); if (!quick) yield* up(1.7, (t) => { this.shade = smooth(0, 0.24, t); this.looks = 0.75 * Math.sin(TAU * smooth(0.1, 1, t)); }); yield* up(0.45, (t) => { this.knee = t; }); this.shade = 0;
    this.knock = { s: 1, k: 0, h: 0.6 }; yield* up(0.20, (t) => { this.knock.k = t; }); for (let i = 0; i < 2; i++) { yield* up(0.10, (t) => { this.knock.h = lerp(i ? 0.55 : 0.6, 0, t * t); }); this.raps(0, 1); yield* up(0.12, (t) => { this.knock.h = 0.55 * t * (1 - 0.3 * i); }); } this.ready = true; this.way = 0; yield* up(0.25, (t) => { this.knock.k = 1 - t; }); this.knock = null; yield* this.stays();
  }
  /** Up there he goes where she goes. */
  *stays() { while (this.roof) { this.stand(this.below()); yield; } yield* this.home(); }
  /** A fist on the roof, n times, on her left (1), on her right (-1) or in the middle (0). One hears from which side it comes, wherever the eye is. */
  raps(side, a = 1, n = 1) { const k = a * (this.S.mode === 'drive' && (this.S.cam === 1 || this.S.cam === 2) ? 2.2 : 1), o = { g: 1, pan: -0.7 * side }; this.rap = n > 1 ? { side, a, n: n - 1, t: 0.13 } : null; this.noise('wing', 3.0 * k, null, o); this.noise('door', 0.9 * k, null, o); }      // in the cab the sheet is right over one's head, and the engine is louder in there: with 1 the calls drowned in it (worked out at 13 km/h: a plain one is 2 dB over the loudest of it now and a hard one 4, as outside)
  /** One picture further up there: which way the arm shows (scout.a, radians to her left), how low he ducks, and how she throws him about. */
  above(dt) {
    { const r = this.rap; if (r && (r.t -= dt) < 0) this.raps(r.side, r.a, r.n); }
    const T = this.truck, q = this.scout, k = (w) => 1 - Math.exp(-w * dt), v = Math.abs(T.speed), a = q ? q.a : 0; this.points = lerp(this.points || 0, a, k(8)); if (Math.abs(a) > 0.06) this.side = lerp(this.side || 0, Math.sign(a), k(14)); this.grips = lerp(this.grips || 0, Math.max(smooth(4.6, 7, v), smooth(9, 17, Math.abs(T.rollDeg)), smooth(5, 10, Math.abs(T.accUp || 0))), k(5)); this.sways = lerp(this.sways || 0, clamp(T.rollDeg / 14 + 0.16 * v * T.om[1], -1.4, 1.4), k(4));
  }
  /** She is going over: he lets go, jumps clear of her and keeps away until she is still. If she comes down on his side, he has to run for it. From the roof he jumps to the side that goes up. */
  leap() {
    const R = this.truck.R, e = this.out[ROOF] > 0.2 ? (R[3] > 0 ? 1 : -1) : this.out[FLANK], a = Math.atan2(e * R[0], e * R[6]), after = e * R[3] < 0; if (this.S.job?.uses === 'side') this.S.job = null; this.rows = null; this.events = []; this.acc = 0; this.perch = this.roof = this.knee = this.way = 0; this.ready = false; this.knock = null; this.haste = 1; this.adopt(this.out); const m = this.m; let G, best = 1e9;
    for (const q of [0.25, 0.6, -0.1, 0.95, -0.45, 1.3]) {                       // straight away from her and a little to the front, and between the trees
      const b = a - e * q, L = after ? 7.5 : 3.2, u = Math.sin(b), w = Math.cos(b), hit = this.world.near2.filter((t) => { const s = clamp((t.x - m.x) * u + (t.z - m.z) * w, 0, L); return Math.hypot(t.x - m.x - u * s, t.z - m.z - w * s) < t.r + 0.4; }).length; if (hit < best) { best = hit; G = { x: m.x + u * L, z: m.z + w * L, yaw: m.yaw + wrap(b + PI - m.yaw) }; }
    }
    this.go(G, { v: after ? 6.5 : 4, way: [[m.x, m.z], [G.x, G.z]] }); for (const s of [0, 1]) { const q = this.walk.steps.find((k) => k.f === s && k.t > this.t); if (q) q.t0 = Math.min(q.t0, this.t); } this.stride();      // both boots leave her at once
    this.fill(); this.was.set(this.row);
    this.jobs = [function* () { yield* this.till(); yield* this.wait(1.5); yield* this.home(); }.call(this)];
  }
  /** What the truck feels of him: how much of him she carries yet, how far out he leans, and whether he rocks her. More tilt, and he leans further out; close to a tree he stands up against her. */
  weigh(dt) {
    if (this.guest) return; const T = this.truck, u = this.out[PERCH], e = this.out[FLANK]; if (this.out[ROOF] > 0.2 && T.up < 0.74) { T.man = null; return this.leap(); } if (!(u > 0)) { T.man = null; return; } if (T.up < (e * T.R[3] < 0 ? 0.80 : 0.72)) { T.man = null; return this.leap(); }
    const m = (T.man ||= { out: 0.3, rock: 0, push: 0 }), tilt = Math.asin(e * T.R[3]) * 57.3, v = Math.abs(T.speed), tree = this.world.near2.some((t) => { const b = T.toBody([t.x - T.p[0], 0, t.z - T.p[2]]), gap = e * b[0] - t.r; return gap > 0.4 && gap < 1.8 && b[2] > 0.2 && b[2] < 1.7 + v; });
    m.e = e; m.on = smooth(0.35, 0.85, u); m.push = u === 1 && Math.max(T.input.throttle, T.input.lever || 0) > 0.2 && v < (m.rock ? 0.9 : 0.3) ? m.push + dt : 0; m.rock = +(m.push > 1); m.stood = clamp((m.stood || 0) + (m.rock && v < 0.15 ? dt : -0.3 * dt), 0, 14); m.out = tree ? -0.6 : u < 1 ? 0.3 : m.rock && tilt > -12 ? Math.max(0.6, smooth(4, 14, tilt)) : tilt < -3 ? 0 : lerp(0.35, 1, smooth(4, 14, tilt));
  }

  // ---------- small moves the jobs are made of ----------
  *wait(T) { for (const t = this.t + T; this.t < t - 1e-6;) yield; }
  /** On his way until only T seconds of walking are left. */
  *till(T = 0) { while (this.walk && this.walk.t1 - this.t > T) yield; }
  plank(get) { const l = new Track(get, mixPlank); l.i = this.load.some((q) => q.i === 0) ? 1 : 0; l.held = 0; this.load.push(l); return l; }
  /** Both hands on a ladder, so far from its middle; a: how far to his left of that he stands. */
  both(l, g, T, k, yaw, a = 0) { this.hold(0, this.grip(0, l, a + g, k, { s: 1 }, yaw), T); this.hold(1, this.grip(1, l, a - g, k, { s: 1 }, yaw), T); }
  /** Where a ladder lies on the ground, its near edge first. */
  lying(q, by) { if (!q.y) this.world.lay(q); const [b, a] = q.y, s = [q.fz, 0, -q.fx], e = by || (dot(s, [this.m.x - q.x, 0, this.m.z - q.z]) < 0 ? -1 : 1); return { E: add([q.x, (a + b) / 2 - 0.01, q.z], s, 0.2 * e), f: unit([q.fx * 1.4, a - b, q.fz * 1.4]), w: mul(s, -e) }; }
  /** Upright in front of him as he stands now: it keeps its direction if he turns, as far as his arms allow. */
  front(y = -0.17, z = 0.38, yaw = this.m.yaw) { return () => { const a = this.m.yaw + clamp(wrap(yaw - this.m.yaw), -0.9, 0.9), n = [Math.sin(a), 0, Math.cos(a)]; return { E: add(this.me(0, this.b.up + y, 0), n, z * this.k), f: [n[2], 0, -n[0]], w: unit([n[0] * 0.08, -1, n[2] * 0.08]) }; }; }
  aside(h) { const o = h ? -1 : 1; return () => ({ E: this.me(o * 0.335, this.b.up - 0.125 + 0.012 * Math.cos(TAU * (this.g.x || 0)) * this.g.a, 0.03), f: this.along(), w: unit(this.dir(o * 0.07, -1, 0)) }); }
  /** Beside the truck a ladder in his hands turns only as far as its end stays out of the wheels. Round the corners of the truck, and lying on the ground, it is free. */
  past(E, f) {
    const T = this.truck, e = T.toBody(sub(E, T.p)), g = T.toBody(f), k = e[0] * g[0] > 0 ? -0.75 : 0.75, z = e[2] + k * g[2], [w, a, b] = T.track ? [1.15, 2.2, 2.3] : [0.96, 2.3, 2.5], most = Math.max(0, Math.abs(e[0]) - w) / 0.75 + smooth(0.5, -0.4, Math.min(a - z, z + b)) + smooth(-0.60, -0.75, e[1]);
    if (Math.abs(g[0]) <= most) return f; const x = Math.sign(g[0]) * most; return [...T.toWorld([x, g[1], (g[2] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - g[1] * g[1] - x * x))])];
  }
  clear(h) { return () => this.dir(h ? -0.14 : 0.14, 0.10, 0.06); }                                          // of the knee that comes up
  along() { const a = this.walk ? this.walk.dir : this.m.yaw; return [Math.sin(a), 0.03, Math.cos(a)]; }
  /** The second of two, flat against the first, on the side of n. */
  beside(l, n) { const e = Math.sign(dot(cross(l.v.f, l.v.w), n)) || 1; return () => { const v = l.v; return { E: add(v.E, cross(v.f, v.w), 0.045 * e), f: v.f, w: v.w }; }; }
  /** From in front of him to one hand at his side. */
  sling(h) { const l = this.load[0]; this.h = h; this.one = true; l.to(this.aside(h), 0.45, this.clear(h)); this.hold(h, this.grip(h, l, 0, 0.012, { k: 0.12, e: -0.2, s: 1 }), 0.32); this.free(1 - h); }
  /** Walks there with whatever he carries, and has it in front of him in both hands when he arrives. */
  *bring(G, v = 3.3) {
    if (!this.walk && Math.hypot(G.x - this.m.x, G.z - this.m.z) < 0.24 && Math.abs(wrap(G.yaw - this.m.yaw)) < 0.3 && dot([this.m.x - G.x, 0, this.m.z - G.z], this.dir(0, 0, 1)) < 0.14) return; const W = this.go(G, { v }), l = this.load[0]; if (!l) return yield* this.till(0.34);
    if (W.D <= 1.4) l.to(() => this.front(-0.13, 0.42, this.m.yaw)(), 0.2);
    else {
      const a = wrap(W.path.yaw(0.35) - this.m.yaw), z = wrap(G.yaw - W.path.yaw(W.D - 0.35)), h1 = z > 0 ? 0 : 1, h0 = Math.abs(a) < 0.5 ? h1 : a > 0 ? 1 : 0; this.sling(h0);
      if (h0 !== h1) { const mid = W.t0 + (W.t1 - W.t0) * 0.5; while (this.t < mid - 0.2) yield; l.to(this.front(-0.08, 0.40), 0.30, this.clear(h0)); this.both(l, 0.26, 0.28); this.one = false; yield* this.wait(0.26); this.sling(h1); }
      yield* this.till(0.40); this.one = false; l.to(this.front(-0.17, 0.38, G.yaw), 0.40, this.clear(h1)); this.both(l, 0.28, 0.34, 0.012, G.yaw);
    }
    yield* this.till(0.20);
  }
  clank(a, l) { const p = l.v.E.slice(); this.fire(() => this.noise('ladder', a, p)); }

  // ---------- the sand ladders ----------
  *pick(q) {
    const at = this.lying(q), m = this.walk?.G || this.m, L = [Math.cos(m.yaw), 0, -Math.sin(m.yaw)], up = this.front(-0.17, 0.38, m.yaw), c0 = dot([m.x - q.x, 0, m.z - q.z], at.f), c = Math.abs(c0) < 0.12 ? 0 : c0, a = c * Math.sign(dot(at.f, L) || 1), n = (() => { const c = cross(at.f, at.w); return c[1] < 0 ? mul(c, -1) : c; })(), l0 = this.load[0];      // a: how far from its middle he stands
    const tilt = (k) => () => { const E = add(at.E, n, k); return { E, f: at.f, w: unit(sub(add(at.E, at.w, 0.4), E)) }; }, mine = () => { const v = up(); return { ...v, E: add(v.E, L, -a) }; }; let l;
    if (l0) { const top = { ...at, E: add(add(at.E, n, 0.045), at.f, c) }; l0.to(() => top, 0.44); this.both(l0, 0.30, 0.28, 0.012, m.yaw); yield* this.wait(0.44); this.clank(0.35, l0); l = this.plank(() => at); } else { l = this.plank(() => at); this.both(l, 0.27, 0.42, 0.012, m.yaw, a); yield* this.wait(0.42); }
    this.change(() => { const i = this.world.items.indexOf(q); if (i >= 0) this.world.items.splice(i, 1); this.fx.ladders(); }); l.held = 1; const p = add(at.E, at.w, 0.1); this.fire(() => { this.noise('dig', 0.5, p); this.spray(p, 7, 1.1); });
    if (l0) { l0.to(up, 0.42); l.to(this.beside(l0, mul(n, -1)), a ? 0.3 : 0.10); } else { this.pull = 0.35; l.to(tilt(0.09), 0.16); yield* this.wait(0.12); l.to(tilt(0.05), 0.10); yield* this.wait(0.08); this.fire(() => this.spray(p, 9, 1.4)); l.to(mine, 0.44); }
    yield* this.wait(0.12); this.pull = 0; yield* this.wait(0.20);
  }
  /** Where ladder i lives on the roof rack. */
  slot(i, lift = 0) { if (this.truck.track) { const T = this.truck; return () => ({ E: this.on(0, 1.312 + lift, -2.205 - i * 0.045), f: [...T.toWorld([1, 0, 0])], w: [...T.toWorld([0, -1, 0])] }); } const s = i & 1 ? 1 : -1, o = i >> 1, T = this.truck, [h, a, out, lean, turn, step] = T.S.rack, c = Math.cos(turn), n = Math.sin(s * turn), l = Math.sin(s * lean), X = [l * c, Math.cos(lean), -l * n]; return () => ({ E: add(this.on(s * (out + o * 0.045), h + lift, 1.36 - a - o * step), T.toWorld(X), 0.2), f: [...T.toWorld([n, 0, c])], w: [...T.toWorld(mul(X, -1))] }); }
  /** Held upright beside the truck, its top edge at height y. */
  aloft(s, y, x = 0.96) { const T = this.truck; if (T.track) return () => ({ E: this.on(0, lerp(1.26, 1.47, (y - 1.36) / 0.95), -2.66), f: [...T.toWorld([1, 0, 0])], w: [...T.toWorld([0, -1, 0])] }); return () => ({ E: this.on(s * x, y + (y > 2 ? T.S.rack[0] - 2.055 : 0), 1.35 - T.S.rack[1]), f: [...T.toWorld([0, 0, 1])], w: unit(T.toWorld([-s * 0.04, -1, 0])) }); }
  *rack(slots) {
    const T = this.truck, s = slots[0] & 1 ? 1 : -1, l = this.load[0], g = 0.27; l.to(this.aloft(s, 1.40), 0.32); this.hold(0, this.grip(0, l, g), 0.25); this.hold(1, this.grip(1, l, -g, 0.39), 0.26); yield* this.wait(0.28);
    l.to(this.aloft(s, 2.31), 0.40); yield* this.wait(0.12); this.hold(0, this.grip(0, l, g, 0.39), 0.24); yield* this.wait(0.24); l.to(this.slot(slots[0], T.track ? 0.09 : 0.035), 0.22); yield* this.wait(0.20);
    l.to(this.slot(slots[0]), 0.09); for (const i of slots) { yield* this.wait(0.08); const q = this.load.shift(); this.clank(0.75, q); q.held = 0; this.change(() => { this.model.ladders[i].visible = true; this.S.ladders++; }); if (this.load[0]) { this.load[0].to(this.slot(slots[1] ?? i), 0.10); this.both(this.load[0], g, 0.06, 0.39); } }
    if (this.load[0]) { this.load[0].to(this.front(), 0.45); this.both(this.load[0], 0.27, 0.3); } else { this.rest(0, 0.45); this.rest(1, 0.42); } yield* this.wait(0.10);
  }
  *unrack(slots) {
    const s = slots[0] & 1 ? 1 : -1, l = this.plank(this.slot(slots[0])), m = slots[1] !== undefined && this.plank(this.slot(slots[1])), g = 0.27, tank = this.truck.track, out = this.truck.toWorld(tank ? [0, 0, -1] : [s, 0, 0]); this.both(l, g, 0.31, 0.39); yield* this.wait(0.32);
    for (const q of this.load) q.held = 1; this.change(() => { for (const i of slots) { this.model.ladders[i].visible = false; this.S.ladders--; } }); this.clank(0.5, l); if (m) m.to(this.beside(l, out), 0.12);
    l.to(this.slot(slots[0], tank ? 0.09 : 0.04), 0.09); yield* this.wait(0.06); l.to(this.aloft(s, 2.29), 0.18); yield* this.wait(0.13); l.to(this.aloft(s, 1.36), 0.34); yield* this.wait(0.12); this.hold(0, this.grip(0, l, g), 0.20); yield* this.wait(0.19); l.to(this.front(), 0.32); this.hold(1, this.grip(1, l, -g), 0.24); yield* this.wait(0.12);
  }
  /** Stands it on its edge, tips it in front of the wheel and shoves it home with the boot. */
  *lay(q) {
    const T = this.truck, back = mul([q.fx, 0, q.fz], q.k), by = this.lying(q), near = by.E, far = add(by.E, by.w, 0.4), in0 = by.w, l = this.load[0], m = this.load[1], down = unit(off([0, -1, 0], by.f)), stood = (o) => () => ({ E: add(add(add(near, in0, -o), UP, 0.395), back, 0.11), f: by.f, w: down }), flat = (a) => ({ E: add(far, back, a), f: by.f, w: mul(in0, -1) }); void T;
    l.to(stood(0.01), 0.44); if (m) m.to(stood(0.055), 0.44); this.both(m || l, 0.25, 0.3); yield* this.wait(0.39); const h = dot(back, this.dir(1, 0, 0)) > 0 ? 1 : 0; this.hold(h, this.grip(h, l, h ? -0.2 : 0.2), 0.10); yield* this.wait(0.05);
    l.to(() => flat(0.11), 0.27); yield* this.wait(0.09); l.held = 2; if (m) { this.free(h, 9); this.hold(h, this.grip(h, m, h ? -0.25 : 0.25), 0.24); } else { this.free(0); this.free(1); } yield* this.wait(0.14); this.clank(0.8, l); const mid = [q.x, near[1] + 0.05, q.z]; this.fire(() => this.spray(mid, 8, 1.2)); if (m) m.to(this.front(), 0.42);
    // the boot
    const t0 = this.t - 0.04, on = add(add(add(near, in0, 0.03), back, 0.11), this.dir(h ? -1 : 1, 0, 0), 0.12), yaw = this.m.yaw, top = near[1] + 0.018, sole = [Math.sin(yaw), Math.cos(yaw)];
    this.kick = { s: h, at: (t, A) => { const u = t - t0; if (u > 0.60) return null; const x = lerp(A.x, on[0] - back[0] * 0.11 * smooth(0.20, 0.36, u) + sole[0] * 0.02, smooth(0, 0.18, u) * smooth(0.60, 0.40, u)), z = lerp(A.z, on[2] - back[2] * 0.11 * smooth(0.20, 0.36, u) + sole[1] * 0.02, smooth(0, 0.18, u) * smooth(0.60, 0.40, u)), w = smooth(0, 0.18, u) * smooth(0.60, 0.40, u); return { x, z, y: lerp(A.y, top, w) + 0.07 * Math.sin(PI * clamp(u / 0.18, 0, 1)) + 0.05 * Math.sin(PI * clamp((u - 0.40) / 0.20, 0, 1)), yaw: A.yaw, pitch: A.pitch * (1 - w), roll: A.roll * (1 - w) }; } };
    yield* this.wait(0.16); l.to(() => flat(0), 0.16); this.lean = h ? 0.05 : -0.05; yield* this.wait(0.15); this.clank(0.6, l); this.fire(() => this.spray(mid, 5, 0.9)); this.load.shift(); l.held = 0; const it = { x: q.x, z: q.z, fx: q.fx, fz: q.fz, y: q.y, top: q.top, mud: q.mud }; this.change(() => { this.world.items.push(it); this.fx.ladders(); }); this.lean = 0;
  }
  /** The shortest round of all the places, never more than two ladders at a time. */
  round(take, put, end, mixed) {
    const P = [[this.m.x, this.m.z]], add1 = (G) => P.push([G.x, G.z]) - 1; for (const t of take) t.n = t.at.map(add1); for (const t of put) t.n = [add1(t.at)]; const z = add1(end), W = this.web(P); for (const t of take) if (t.at.length > 1) { const ok = t.at.map((G) => W.free([G.x, G.z])); if (ok[0] !== ok[1]) { t.at = [t.at[ok[0] ? 0 : 1]]; t.n = [t.n[ok[0] ? 0 : 1]]; } }
    let best = 1e9, plan = []; const seek = (at, load, T, U, c, L) => { if (c >= best) return; if (!load && !T.some(Boolean)) { c += W.far(at, z) * (mixed ? 1 : 0.15); if (c < best) { best = c; plan = L; } return; }
      if (load < 2 && (mixed || !load)) T.forEach((n, i) => { if (n) take[i].n.forEach((k, j) => { const a = Math.min(n, 2 - load); seek(k, load + a, T.with(i, n - a), U, c + W.far(at, k) + 1.5, [...L, { t: take[i], G: take[i].at[j], a }]); }); });
      if (load) U.forEach((n, i) => { if (n) { const a = Math.min(n, load), k = put[i].n[0]; seek(k, load - a, T, U.with(i, n - a), c + W.far(at, k) + 1.5, [...L, { p: put[i], G: put[i].at, a }]); } }); };
    seek(0, 0, take.map((t) => t.c), put.map((t) => t.c), 0, []); return plan;
  }
  racks(ok, back) { if (this.truck.track) { const l = (back ? [0, 1, 2, 3] : [3, 2, 1, 0]).filter(ok); return l.length ? [{ s: 1, l, c: l.length, at: this.spot(0, -3.0, 0, { wide: 0.16, split: 0.05 }) }] : []; } return [-1, 1].map((s) => { const l = [0, 1, 2, 3].filter((i) => (i & 1 ? 1 : -1) === s && ok(i)); return { s, l, c: l.length, at: this.spot(s * 1.28, 1.44 - this.truck.S.rack[1], -s * PI / 2, { wide: 0.16, split: 0.05 }) }; }).filter((r) => r.c); }
  beside0(q, e, r = 0.62, a = 0) { return { x: q.x + q.fz * e * r + q.fx * a, z: q.z - q.fx * e * r + q.fz * a, yaw: Math.atan2(-q.fz * e, q.fx * e), wide: 0.17, split: 0.06 }; }
  *collect() {
    yield* this.leave(); const V0 = this.model.ladders.map((l) => l.visible), N = Math.min(4, V0.filter(Boolean).length + this.world.items.length), T = this.truck, wheel = (G) => { const b = T.toBody([G.x - T.p[0], 0, G.z - T.p[2]]); return Math.abs(b[0]) < 1.8 && Math.min(Math.abs(b[2] - 1.35), Math.abs(b[2] + 1.45)) < 0.67; },      // beside a wheel there is no room to bend down
      take = this.world.items.map((q) => ({ q, c: 1, at: [1, -1].map((e) => [0, 0.25, -0.25, 0.45, -0.45, 0].map((a) => this.beside0(q, e, 0.74, a)).find((G, i) => i > 4 || !wheel(G))) })), put = this.racks((i) => i < N && !V0[i], true);
    for (const a of this.round(take, put, this.spot(...this.step), true)) { yield* this.bring(a.G); if (a.t) yield* this.pick(a.t.q); else yield* this.rack(a.p.l.splice(0, a.a)); }
  }
  *spread() {
    yield* this.leave(); const T = this.truck, n = this.S.ladders, take = this.racks((i) => this.model.ladders[i].visible).map((r) => ({ ...r, at: [r.at] })), put = T.beds().slice(0, n).map(({ side, ...q }) => ({ q, c: 1, at: this.beside0(q, side, 0.63) }));
    for (const a of this.round(take, put, this.spot(...this.step), false)) { yield* this.bring(a.G); if (a.t) yield* this.unrack(a.t.l.splice(0, a.a)); else yield* this.lay(a.p.q); }
  }

  // ---------- the cable ----------
  /** The strop round a tree as fx.strop ties it (f: angle round the trunk, 0 towards the truck): the shackle, a place to stand on either side of it, the way round the back. */
  knot(t, double) {
    const a = this.truck.fairlead(), l = Math.hypot(a[0] - t.x, a[2] - t.z), d = [(a[0] - t.x) / l, 0, (a[2] - t.z) / l], L = [-d[2], 0, d[0]], a0 = Math.atan2(d[2], d[0]), y = this.world.height(t.x, t.z) + (t.grip ?? 0.85), r = t.r + 0.02, fin = this.finned(t);
    const at = (f, q = r) => [t.x + Math.cos(a0 + f) * q, y, t.z + Math.sin(a0 + f) * q], e = at(0, r + 0.42), bark = (f) => { const b = fin && a0 + f + fin.yaw; return fin ? fin.r * (1 + 2.1 * Math.max(0, Math.cos(5 * b + 0.5 * Math.sin(2 * b))) ** 3) : r; }, R = fin ? fin.r * 3.1 + 0.50 : r + 0.56, one = len(sub(e, at(0.62))) / (r * (TAU - 1.24));
    const K = [1, -1].map((s) => { let best = 1e9, G; for (let u = -0.3; u < 1.3; u += 0.1) for (let w = 0.42; w < 0.78; w += 0.06) { const p = add(add(e, L, s * w * Math.cos(u)), d, w * Math.sin(u)), x = p[0] - t.x, z = p[2] - t.z, f = wrap(Math.atan2(z, x) - a0), c = w + 0.25 * Math.abs(u) + 8 * Math.max(0, Math.max(...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => bark(f + i * 0.08))) + (fin ? 0.34 : 0.24) - Math.hypot(x, z)); if (c < best) { best = c; G = { x: p[0], z: p[2], f, yaw: Math.atan2(e[0] - p[0], e[2] - p[2]), wide: 0.14, split: 0.10 }; } } return G; });      // clear of the buttresses
    const n = 14, f0 = K[0].f + 0.25, f1 = TAU + K[1].f - 0.25, way = [[K[0].x, K[0].z], ...Array.from({ length: n + 1 }, (_, i) => at(lerp(f0, f1, i / n), R)).map((p) => [p[0], p[2]]), [K[1].x, K[1].z]];
    return { t, d, e, at, K, way, v: Math.min(3.4, 1.1 + 1.5 * R), hook: double ? add(e, d, 0.12) : e, part: (f) => (one + clamp((f - 0.62) / (TAU - 1.24), 0, 1)) / (1 + 2 * one), first: one / (1 + 2 * one), angle: (p) => { const x = p[0] - t.x, z = p[2] - t.z, q = Math.hypot(x, z), f = wrap(Math.atan2(z, x) - a0 - PI) + PI; return clamp(f - Math.acos(Math.min(1, r / q)), 0.05, TAU - 0.62); } };
  }
  /** One hand at a place. */
  touch(s, get, T, o, via) { this.hold(s, () => ({ p: get(), b: this.dir(s ? 0.9 : -0.9, 0.1, 0.4), f: 1, w: 0, e: 0, k: 1, ...o }), T, via); }
  /** The hook is in that hand now, with so many lines on it. */
  take(s, n) { this.hook = Object.assign(new Track(() => ({ p: this.hands[s].v.p }), mixHook), { n, by: s + 1 }); }
  /** The hook out of its place at the bumper; for a double line it is clipped to the bumper and he takes the block. */
  *unship(n) {
    const T = this.truck; yield* this.bring(this.spot(n > 1 ? 0.14 : -0.10, 2.76, 2.4, { wide: 0.13, split: 0.12 }), 3.4); this.touch(1, () => T.fairlead(), 0.40); yield* this.wait(0.42);
    this.take(1, 1); this.fire(() => this.noise('clank', 0.5, T.fairlead()));
    if (n > 1) { this.touch(1, () => this.on(T.S.clip[0], T.S.clip[1], T.S.clip[2] + 0.04), 0.32); yield* this.wait(0.34); this.fire(() => this.noise('clank', 0.7, this.on(...T.S.clip))); this.hook.n = 2; }
  }
  /** Running with the hook in his right hand and the cable coming after him, or going ahead of him to the truck. */
  haul(G, back, o) { const W = this.go(G, { v: 3.7, ...o }); this.hold(1, () => ({ p: this.me(-0.32, 0.86, back ? 0.24 : -0.22), b: this.dir(0, back ? 0 : 0.2, 1), f: 1, w: 0, e: 0, k: 0.1 }), 0.4); this.pull = back ? 0 : -0.35; return W; }
  *cable({ t, double }) {
    if (this.seat) this.strop = -1; yield* this.leave(); const T = this.truck, n = double && 2 * Math.hypot(...[0, 2].map((i) => this.knot(t, true).hook[i] - T.fairlead()[i])) <= SPEC.winch.max - 0.6 ? 2 : 1, k = (this.tie = this.knot(t, n > 1)), W = this.world, low = [k.hook[0], W.height(k.hook[0], k.hook[2]) + 0.04, k.hook[2]];
    yield* this.unship(n); this.mine = t; this.haul(k.K[0]); this.strop = -1; yield* this.till(0.30); this.pull = 0;
    this.touch(1, () => this.me(-0.14, 0.50, 0.42), 0.38); yield* this.wait(0.38); this.free(1, 0.25); yield* this.wait(0.03); this.hook.by = 0; this.hook.to(() => ({ p: low }), 0.24);
    // the strop comes off his shoulder and goes round the tree with him
    this.touch(1, () => this.me(-0.02, 1.30, 0.24), 0.26); this.touch(0, () => k.e, 0.30); yield* this.wait(0.26); this.fire(() => this.fx.strop(t, T.fairlead(), n > 1)); this.strop = 0.05;
    this.go(k.K[1], { v: k.v, way: k.way }); this.hold(1, () => ({ p: this.me(-0.40, 1.04, 0.10), b: this.dir(0, 0.5, 1), f: 1, w: 0, e: 0.1, k: 0.35 }), 0.35); this.rest(0, 0.5); this.aim = () => this.hands[1].v.p;
    while (this.walk.t1 - this.t > 0.30) { this.strop = Math.max(this.strop, k.angle(this.hands[1].v.p)); yield; } this.aim = null;
    this.touch(1, () => k.e, 0.30, { k: 0.12 }); this.touch(0, () => low, 0.46); for (let i = 0; i < 30; i++) { this.strop = Math.max(this.strop, k.angle(this.hands[1].v.p)); yield; }
    this.take(0, n); this.touch(0, () => k.hook, 0.36); yield* this.wait(0.36); this.strop = 7; yield* this.wait(0.12); this.mine = null;
  }
  /** Where no tree stands: up to the place with the ground anchor, its pins driven in with a hammer, back for the hook, and then as to a tree. */
  *anchor({ t, double }) {
    if (this.seat) this.strop = -1; yield* this.leave(); const T = this.truck, d = unit([T.p[0] - t.x, 0, T.p[2] - t.z]), at = [t.x, this.world.height(t.x, t.z), t.z], R = [d[2], 0, -d[0]], G = { x: t.x + d[0] * 0.10 + R[0] * 0.62, z: t.z + d[2] * 0.10 + R[2] * 0.62, yaw: Math.atan2(-R[0], -R[2]), wide: 0.17, split: 0.16 };
    yield* this.bring(G, 3.6); this.fire(() => this.fx.stake(t)); this.touch(0, () => add(at, UP, 0.16), 0.30); yield* this.wait(0.34); for (let i = 0; i < 6; i++) { const p = add(add(at, d, 0.05), R, 0.14 * ((i % 3) - 1)); this.touch(1, () => add(this.sh[1], this.dir(-0.10, 0.36, 0.20)), 0.30, { k: 0.2 }); yield* this.wait(0.31); this.touch(1, () => add(p, UP, 0.34), 0.13); yield* this.wait(0.14); this.fire(() => { this.noise('clank', 0.75, p); this.spray(p, 2, 0.5); }); } this.free(1, 0.2); this.rest(0, 0.3); yield* this.cable({ t, double });
  }
  /** He goes ahead of her through black water and feels for the ground: way: [x, z] after [x, z], G: where he stops and waits. The truck may follow him. */
  *lead({ way, G }) { yield* this.leave(); yield* this.wait(0.1); this.go(G, { v: 2.1, way: [[this.m.x, this.m.z], ...way, [G.x, G.z]] }); this.hold(1, () => ({ p: this.me(-0.46, 1.34, 0.30), b: this.dir(0.2, -0.2, 1), f: 1, w: 0, e: 0, k: 0.3 }), 0.6); this.hold(0, () => ({ p: this.me(0.46, 1.34, 0.30), b: this.dir(-0.2, -0.2, 1), f: 1, w: 0, e: 0, k: 0.3 }), 0.6); yield* this.till(0.3); this.free(0, 0.4); this.free(1, 0.4); yield* this.till(); yield* this.wait(0.3); }
  /** On the far bank: he stands there and waves her up with one arm, watches her come, and once she stands beside him he goes to his door from where he is. If she gets no further out there, he waits for a while and then goes back to her. */
  *beckon() {
    const T = this.truck, t0 = this.t; let still = 0, up = 0, dull = 0; this.aim = () => add(T.p, UP, 0.5); while (this.t - t0 < 90 && !(this.seat > 0)) {
      const v = Math.hypot(T.v[0], T.v[2]), x = T.p[0] - this.m.x, z = T.p[2] - this.m.z, d = Math.hypot(x, z), yaw = Math.atan2(x, z), wants = d > 4.8 && dull <= 0; still = v < 0.4 ? still + DT : 0; dull -= DT; if (still > (d < 8 ? 0.5 : 9)) break;
      if (!this.walk && Math.abs(wrap(yaw - this.m.yaw)) > 0.55) this.go({ x: this.m.x, z: this.m.z, yaw, wide: 0.14, split: 0.06 }); if (wants && !up) { const t1 = this.t; up = t1 + 5.5; this.hold(1, () => { const a = 0.5 + 0.5 * Math.sin((this.t - t1) * 5.2 - 1.5); return { p: this.me(-0.42 + 0.10 * a, 1.30 + 0.50 * a, 0.46 - 0.30 * a), b: unit(this.dir(0.55, 0.85 - 0.6 * a, 0.2 + 0.6 * a)), f: 0.06 + 0.25 * a, w: 0, e: 0.45, k: 0 }; }, 0.5, () => this.dir(-0.10, 0, 0.14)); } else if (up && (!wants || this.t > up)) { up = 0; dull = 1.6; this.rest(1, 0.6); } yield;
    }
    this.rest(1, 0.5); this.aim = null; yield* this.home();
  }
  /** The hook off again and home, whatever it is on. */
  *stow(unhook) {
    const T = this.truck, { target, parts: n } = T.lineSet, t = !target.truck && this.S.tree, a = T.fairlead(), h = T.anchor(), ned = target.truck; yield* this.leave(); const k = t && (this.tie = this.knot(t, n > 1)); this.mine = t || null;
    const d = k ? k.d : unit([a[0] - h[0], 0, a[2] - h[2]]), R = [d[2], 0, -d[0]], G = k ? k.K[1] : ned ? this.nedAt(h) : { ...((p) => ({ x: p[0], z: p[2] }))(add(add(h, R, 0.42), d, 0.1)), yaw: Math.atan2(-R[0], -R[2]), wide: 0.13 };
    yield* this.bring(G, 3.6); this.touch(1, () => h, 0.36); if (k) this.touch(0, () => k.e, 0.34); yield* this.wait(0.40); this.take(1, n); this.loose = true; this.fire(() => { unhook(); if (t) this.fx.strop(t, a, n > 1); });
    if (k) { this.strop = 17; this.touch(1, () => this.me(-0.30, 0.86, 0.22), 0.3, { k: 0.2 }); this.hold(0, () => ({ p: this.me(0.16, 1.05, 0.30), b: this.dir(-1, 0, 0), f: 1, w: 0, e: 0, k: 0.5 }), 0.3); for (let i = 1; i <= 24; i++) { this.strop = 10 + lerp(TAU - 0.62, 0.62, i / 24); yield; } this.touch(0, () => this.me(0.04, 1.32, 0.22), 0.2); yield* this.wait(0.13); this.fire(() => this.fx.clearGear()); this.strop = -1; this.rest(0, 0.5); }
    if (ned && G.far) yield* this.over(ned, -1, G.r);
    this.haul(this.spot(-0.30, 2.82, 2.7, { wide: 0.13, split: 0.10 }), 1); yield* this.till(0.30); this.touch(1, () => T.fairlead(), 0.34); yield* this.wait(0.36); this.hook = null; this.fire(() => this.noise('clank', 0.6, T.fairlead())); this.free(1); this.mine = null;
    this.go(this.spot(...this.step), { v: 3.2 }); while (this.walk && Math.abs(T.toBody([this.m.x - T.p[0], 0, this.m.z - T.p[2]])[0]) < 1.15) yield;                     // the job is done when he is out from in front of the truck
  }
  /** Beside the Dutch truck, within reach of h, on the side where that edge is: at his roof, or between his wheels. r: the way out from him there. far: we stand on the other side of him, and the hook has to go over the top. */
  nedAt(h) {
    const n = this.ned, T = this.truck, f = n.toWorld([0, 0, 1]), o = [h[0] - n.p[0], 0, h[2] - n.p[2]], l = Math.hypot(f[0], f[2]) || 1, k = (o[0] * f[0] + o[2] * f[2]) / l / l, q = unit([o[0] - f[0] * k, 0, o[2] - f[2] * k]), y = n.toBody([h[0] - n.p[0], h[1] - n.p[1], h[2] - n.p[2]])[1], down = Math.abs(n.up) < 0.75, p = add(h, q, !down ? 0.55 : y > 0 ? 0.72 : 0.62);
    return { x: p[0], z: p[2], yaw: Math.atan2(-q[0], -q[2]), wide: 0.14, split: 0.12, r: q, far: down && dot(q, [T.p[0] - n.p[0], 0, T.p[2] - n.p[2]]) < 0 };
  }
  /** The hook flies over the truck that lies there, e 1: to the far side, which is the way r, -1: back to ours. */
  *over(ned, e, r) {
    const rest = ned.point([0.66 * (ned.R[3] < 0 ? -1 : 1), 1.12, -0.1]), c = ned.point([0, 0, -0.1]), b = add(c, r, -1.45), G = { x: b[0], z: b[2], yaw: Math.atan2(r[0], r[2]), wide: 0.15, split: 0.22 }, ground = [b[0], this.world.height(b[0], b[2]) + 0.04, b[2]];
    if (e > 0) { this.haul(G); yield* this.till(0.25); this.pull = 0; }
    this.touch(1, () => add(this.sh[1], this.dir(-0.12, -0.44, -0.38)), 0.30, { k: 0.25 }); yield* this.wait(0.28); this.pull = -0.5; this.touch(1, () => add(this.sh[1], this.dir(0.02, 0.44, 0.44)), 0.32, { k: 0.3, s: 1 }, () => this.dir(-0.05, -0.60, 0.05)); yield* this.wait(0.25);      // underarm, past the knee and up
    const from = this.hands[1].v.p.slice(), to = e > 0 ? rest : ground, t0 = this.t, F = 0.62; this.hook.by = 0; this.hook.set(() => { const u = Math.min(1, (this.t - t0) / F); return { p: add(mix(from, to, u), UP, 4 * u * (1 - u) * 0.75) }; }); this.free(1); this.pull = 0; yield* this.wait(0.12); const n = this.hook.n; this.jobs.push(this.lands(to, F - 0.12, e)); if (e > 0) return;
    yield* this.bring(G, 3.6); this.touch(1, () => ground, 0.42); yield* this.wait(0.42); this.take(1, n);
  }
  *lands(p, T, e) { yield* this.wait(T); this.fire(() => this.noise(e > 0 ? 'clank' : 'dig', 0.5, p)); }
  *dutch(at) {
    yield* this.leave(); yield* this.unship(1); const { ned } = this, h = ned.point(at), G = this.nedAt(h);
    if (G.far) { yield* this.over(ned, 1, G.r); yield* this.bring(G, 3.7); const q = this.hook.v.p; this.touch(1, () => q, 0.34); yield* this.wait(0.34); this.take(1, 1); } else { this.haul(G); yield* this.till(0.25); this.pull = 0; }
    this.touch(1, () => ned.point(at), 0.30); this.touch(0, () => ned.point(at[1] > 0 ? [at[0] * 0.99, 2.18 - SPEC.cg, at[2] - 0.30] : [at[0], at[1], at[2] - 0.34]), 0.34); yield* this.wait(0.42);                 // the other on the rail of the rack, or on the sill
  }

  // ---------- running a job ----------
  /** Something that happens at this moment of the work: at once, or when the picture gets there. */
  fire(fn) { if (this.plan) this.plan.push([this.rows.length, fn]); else fn(); }
  /** The same for what he changes in the world, which the rest of the plan must know. */
  change(fn) { fn(); this.plan?.push([this.rows.length, fn]); }
  /** Works the whole job through at once and keeps the pictures. Returns the seconds it takes. */
  start(kind, o = {}) {
    const { S, world, model, truck } = this, items = [...world.items], racked = model.ladders.map((l) => l.visible), n = S.ladders, g = this[kind](o);
    this.fill(); this.way = 0; this.haste = 1; this.rows = [this.row.slice()]; this.plan = []; this.job = null; this.jobs = []; this.from = { p: [...truck.p], h: this.head, n: this.ned.point(CAGE) };
    try { while (!g.next().done && this.rows.length < 7200) { this.tick(); this.rows.push(this.row.slice()); } } finally { world.items.splice(0, 9, ...items); model.ladders.forEach((l, i) => { l.visible = racked[i]; }); S.ladders = n; this.fx.ladders(); this.events = this.plan; this.plan = null; this.jobs = [this.perch ? this.stay() : this.roof ? this.stays() : kind === 'lead' ? this.beckon() : this.home()]; this.loose = false; }
    return (this.rows.length - 1) * DT / PACE;
  }
  /** The time is up: whatever the picture has not got to yet happens now, and he goes on by himself. */
  end() { if (!this.rows) return; for (const [, f] of this.events) f(); this.events = []; this.rows = null; this.acc = 0; if (this.drift(this.row) > 0.02) this.adopt(this.row); this.was.set(this.row); this.out.set(this.row); }
  /** The truck has moved, or the game says stop: he drops what he has where he stands. */
  cancel() {
    const P = this.out, at = (i) => [P[i], P[i + 1], P[i + 2]]; this.drift(P); this.rows = null; this.events = []; this.acc = 0; this.adopt(P);
    for (let i = 0; i < 2; i++) { const a = PLANK + i * 10; if (P[a + 9] < 0.5) continue; const c = add(at(a), at(a + 6), 0.2), l = Math.hypot(P[a + 3], P[a + 5]) || 1; this.world.items.push({ x: c[0], z: c[2], fx: P[a + 3] / l, fz: P[a + 5] / l }); this.noise('ladder', 0.8, c); } this.fx.ladders();
    if (!this.truck.lineSet) this.fx.clearGear(); this.strop = P[STROP] < 0 ? -1 : 0; this.seat = P[SEAT]; this.perch = P[PERCH]; this.roof = Math.min(1, P[ROOF]); this.knee = Math.max(0, P[ROOF] - 1); this.way = 0; this.ready = false; this.knock = null; this.flank = P[FLANK]; this.stride(); this.fill(); this.was.set(this.row); this.jobs = [this.home()];
  }
  /** Goes on by himself from the posture in P. */
  adopt(P) {
    const { m, b } = this, at = (i) => [P[i], P[i + 1], P[i + 2]]; this.walk = this.kick = this.hook = null; this.one = false; this.pull = this.lean = 0; this.load = [];
    Object.assign(m, { x: P[0], y: P[1], z: P[2], yaw: P[3], hill: 0, v: {}, foot: [0, 1].map((s) => { const i = FOOT + s * 8; return { x: P[i], y: P[i + 1], z: P[i + 2], yaw: P[i + 3], pitch: P[i + 4], roll: P[i + 5], sink: 0 }; }) }); Object.assign(b, { side: P[4] / this.k, up: P[5] / this.k, fwd: P[6] / this.k, hp: P[8], cy: P[10], cp: P[11], cr: P[12], ny: P[13], np: P[14], nr: P[15], pull: 0, tip: 0, low: 0, v: {} });
    [0, 1].forEach((s) => { const i = ARM + s * 9, v = { p: at(i), b: at(i + 3), f: P[i + 6], w: P[i + 7], e: P[i + 8], k: 0 }; this.hands[s].set(() => v); this.rest(s, 0.5); });
  }
  /** Where others see him or her on foot out there: [x, z], or null for somebody who sits in the truck, hangs on its side or kneels on its roof. m is no good for that: a job is planned as a whole, and m is where it ends. */
  get abroad() { const P = this.out; return P[SEAT] < 0.5 && !(P[PERCH] > 0.1) && !(P[ROOF] > 0.1) ? [P[0], P[2]] : null; }
  /** Work leaves its marks: every job on soft ground some more, on boots and shins, knees and gloves, in the soil the truck wears. It is wet at first and dries pale; wading washes it off from below, rain slowly, and a new day begins clean (reset). */
  soil(dt) {
    const s = (this.marks ||= { work: 0, wash: -1, wet: 0 }), P = this.out, out = P[SEAT] < 0.5 && !(P[PERCH] > 0.5) && !(P[ROOF] > 0.5); if (out && dt > 0) {
      const W = this.world, x = P[0], z = P[2], o = W.ground(x, z, P[1] + 0.7, this.o), deep = W.waterY(x, z) - P[1], low = Math.min(P[ARM + 1], P[ARM + 10]) - P[1] < 0.50, soft = o.soft > 0.05 || (o.sand || 0) > 0.5; if (deep > 0.10) { s.wash = Math.max(s.wash, Math.min(deep + 0.04, s.wash + 1.0 * dt, 1.6)); s.wash = Math.max(s.wash, 0); }
      else if (this.rows) { const more = dt * (low ? (soft ? 0.075 : 0.035) : soft ? 0.012 : 0.003); s.work = Math.min(1, s.work + more); s.wet = Math.min(1, s.wet + dt * (W.arid && !(W.soaked > 0.1) ? 0 : 0.2)); s.wash = Math.max(-1, s.wash - 9 * more); } const rain = this.S.day?.rain || 0; if (rain > 0.2) { s.wash = Math.min(0.75, Math.max(s.wash, -0.05) + 0.006 * rain * dt); s.wet = 1; }
    } s.wet = Math.max(0, s.wet - dt / 90); this.fig.U.uWork.value.set(s.work, s.wash, s.wet, this.fig.U.uWork.value.w);
  }
  /** At six degrees below zero one sees them breathe: a small white cloud before the mouth, every three seconds, and oftener at work. */
  breathe(dt) {
    if (!COLD || !(dt > 0) || !(this.out[SEAT] < 0.5) || !this.fig.at.head || (this.air = (this.air ?? 3 * Math.random()) - dt) > 0) return; const P = this.out, o = this.fig.mesh.position, h = this.fig.at.head, a = P[3] + P[13], x = Math.sin(a), z = Math.cos(a), R = Math.random; this.air = (this.rows ? 1.7 : 2.8) + 0.7 * R(); if (Math.hypot(o.x - this.S.eye.x, o.z - this.S.eye.z) > 22) return;
    for (let i = 0; i < 6; i++) { const v = 0.20 + 0.45 * R(); this.fx.puff.add({ x: o.x + h[0] + x * 0.13, y: o.y + h[1] - 0.045 * this.k, z: o.z + h[2] + z * 0.13, vx: x * v + 0.10 * (R() - 0.5), vy: 0.02 + 0.10 * R(), vz: z * v + 0.10 * (R() - 0.5), sz: 0.030 + 0.025 * R(), gr: 0.16, life: 0.8 + 0.7 * R(), r: 0.80, g: 0.82, b: 0.86, al: 0.13 }); }
  }
  update(dt) {
    this.soil(dt); this.breathe(dt); this.swish(dt); this.weigh(dt); if (this.S.cam === 2 && !this.guest) { this.rock(dt); if (this.pal) this.pal.jolt = this.jolt; } else this.jolt = null; if (this.roof > 0) this.above(dt); else if (this.seat === 1 && this.way <= 0) { this.haste = 1; this.way = 0; } const { S, truck, last } = this, [x, , z] = truck.p; this.last = [x, z]; if (last && Math.hypot(x - last[0], z - last[1]) > 2.5 || !this.guest && !this.rows && this.seat < 1 && truck.speed > 2 && Math.hypot(x - this.m.x, z - this.m.z) > 25) return this.reset(); if (!this.guest && this.seat < 1 && !(this.roof > 0.5) && truck.raft?.on > 0.5 && !truck.raft.sunk) return this.reset();                    // she floats, and he does not walk on the bed of a lake; or set down somewhere else by the support crew, or gone without him: he jumped on behind
    if (this.rows) {
      this.job ||= S.job; if (!this.job || S.job !== this.job) this.cancel(); else { const t = Math.min((this.job.all - this.job.t) / DT * PACE, this.rows.length - 1); while (this.events.length && this.events[0][0] <= t) this.events.shift()[1](); this.between(this.rows[Math.floor(t)], this.rows[Math.min(this.rows.length - 1, Math.floor(t) + 1)], t % 1); return this.watch(dt, t); }
    }
    if (this.seat < 1 || this.jobs.length) { this.acc += dt * this.haste; while (this.acc >= DT) { this.acc -= DT; this.was.set(this.row); this.tick(); } this.between(this.was, this.row, this.acc / DT); }
    this.watch(dt);
  }
  /** Loose hair hangs on a spring: it trails when she runs, bounces with every step and swings on when she stops. */
  swish(dt) {
    const { fig, out: P } = this; if (!fig.sway || !(dt > 0)) return; dt = Math.min(dt, 0.033); const h = [P[0], P[1] + P[5], P[2], P[3] + P[13]], q = (this.hair ||= { h, a: 0, b: 0, x: 0, y: 0 }), v = h.map((c, i) => (i < 3 ? c - q.h[i] : wrap(c - q.h[i])) / dt), s = Math.sin(P[3]), c = Math.cos(P[3]); q.h = h; if (Math.hypot(v[0], v[1], v[2]) > 11) v.fill(0);
    const a = clamp(-0.07 * (v[0] * s + v[2] * c) - 0.45 * v[1], -0.4, 0.4), b = clamp(-0.06 * (v[0] * c - v[2] * s) - 0.10 * v[3], -0.35, 0.35), w = 13; q.x += (w * w * (a - q.a) - 0.7 * w * q.x) * dt; q.a += q.x * dt; q.y += (w * w * (b - q.b) - 0.7 * w * q.y) * dt; q.b += q.y * dt; fig.sway[0] = q.a; fig.sway[1] = q.b;
  }
  /** The numbers between two pictures. What was just picked up or put down does not fly there. */
  between(A, B, t) { const o = this.out; for (let i = 0; i < ROW; i++) o[i] = A[i] + (B[i] - A[i]) * t; for (const i of [3, FOOT + 3, FOOT + 11]) o[i] = A[i] + wrap(B[i] - A[i]) * t; for (const [i, n] of [[PLANK, 9], [PLANK + 10, 9], [HOOK, 3]]) if ((A[i + n] > 0) !== (B[i + n] > 0)) { const S = A[i + n] > 0 ? A : B; for (let k = 0; k <= n; k++) o[i + k] = S[i + k]; } o[STROP] = B[STROP]; o[HELD] = B[HELD]; o[FLANK] = B[FLANK]; }
  /** The cable to h, over the edge of the Dutch truck if that lies in its way. */
  rope(h, slack, pull) {
    const [l1, l2] = this.fx.lines, a = this.truck.fairlead(), c = this.ned.point([0.90, -0.32, -0.1]), X = h[0] - a[0], Z = h[2] - a[2], x = c[0] - a[0], z = c[2] - a[2], l = X * X + Z * Z, u = (x * X + z * Z) / l;
    if (u > 0 && u < 1 && Math.abs(x * Z - z * X) < 1.6 * Math.sqrt(l) && c[1] > lerp(a[1], h[1], u)) { this.fx.cable(l1, a, c, slack, pull); this.fx.cable(l2, c, h, 0, 1e5); } else this.fx.cable(l1, a, h, slack, pull);
  }
  /** The trucks may slip a little after the plan is made: beside ours he goes with it, and what his hands do on either of them stays on it. Returns how far he was moved. */
  drift(P) {
    const n = P[NEAR], { from, truck: T } = this, far = T.track ? 0.22 : 0, a = wrap(this.head - from.h), c = Math.cos(a), s = Math.sin(a), q = T.p, o = from.p, l = Math.abs(a) + len(sub(q, o)), e = sub(this.ned.point(CAGE), from.n), at = (i) => [P[i], P[i + 1], P[i + 2]];
    if (l > 1e-3) {
      for (const i of [ARM, ARM + 9, PLANK, PLANK + 10, HOOK, FOOT, FOOT + 8, 0]) {
        const [x, y, z] = sub(at(i), o), b = T.toBody([x, y, z]), h = i < ARM && i ? this.world.height(P[i], P[i + 2]) : 0, k = i < ARM ? 0 : smooth(1.35 + far, 1.05 + far, Math.abs(b[0])) * smooth(2.75, 2.45, Math.abs(b[2] + 0.1)) * smooth(-0.55, -0.35, b[1]), w = lerp(n, 1, k); P[i] += w * (c * x + s * z + q[0] - P[i]); P[i + 1] += k * (q[1] - o[1]); P[i + 2] += w * (c * z - s * x + q[2] - P[i + 2]); if (h) P[i + 1] += this.world.height(P[i], P[i + 2]) - h; }
      for (const i of [3, FOOT + 3, FOOT + 11]) P[i] += n * a;
    }
    if (len(e) > 1e-3) for (const i of [ARM, ARM + 9, HOOK]) { const k = smooth(1.3, 0.6, len(sub(at(i), from.n))); for (let j = 0; j < 3; j++) P[i + j] += k * e[j]; }
    return n * l;
  }
  /** The film shows a turret that points ahead. Here he comes round with it, looks about, and gives way when she lurches. */
  turned(P) {
    const T = this.truck, g = T.gun, k = smooth(0.55, 0.8, P[SEAT]), a = (g ? g.yaw : 0) * k, c = Math.cos(a), s = Math.sin(a), R = T.S.ring, t = T.t || 0, in1 = smooth(0.9, 1, P[SEAT]);
    const go = (i, y) => { const b = T.toBody([P[i] - T.p[0], P[i + 1] + y - T.p[1], P[i + 2] - T.p[2]]), x = b[0], z = b[2] - R, p = T.point([c * x + s * z, b[1], c * z - s * x + R]); P[i] = p[0]; P[i + 1] = p[1] - y; P[i + 2] = p[2]; }, dir = (i) => { const b = T.toBody([P[i], P[i + 1], P[i + 2]]), w = T.toWorld([c * b[0] + s * b[2], b[1], c * b[2] - s * b[0]]); P[i] = w[0]; P[i + 1] = w[1]; P[i + 2] = w[2]; };
    go(0, P[5]); for (const i of [FOOT, FOOT + 8, ARM, ARM + 9]) go(i, 0); for (const i of [3, FOOT + 3, FOOT + 11]) P[i] += a; for (const i of [ARM + 3, ARM + 12]) dir(i);
    // he stays upright while she tips, and nods with the gun
    const roll = Math.asin(clamp(T.R[3], -1, 1)), pitch = Math.asin(clamp(T.R[5], -1, 1)), u = c * pitch + s * roll, kick = g ? g.back : 0; P[8] += in1 * (0.35 * u); P[11] += in1 * (0.15 * u + 1.1 * kick); P[14] += in1 * (0.8 * kick - 0.1 * u); P[13] += in1 * 0.55 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1) * (g && Math.abs(g.yaw) > 0.05 ? 0.3 : 1);
  }
  /** Where the fist comes down: on the roof over his window, on the bonnet if he hangs on the wing, on the turret before the hatch. */
  fist(h = 0) { const T = this.truck, { S } = T; if (T.track) return this.on(0.40, 2.03 + h, -0.18); if (this.perch === 1) return this.on(this.flank * 0.50, S.perch[1] + 0.07 + h, 1.15 + (S.fore || 0)); return this.on(-S.door[0] + 0.12 - 1.35 * h, S.door[2] + (S.kind === 'disco' ? 0.10 : 0.13) + 0.8 * h, 0.06 - 0.3 * h + (S.fore || 0)); }      // he swings well out to the side, or the load on the roof would hide it from behind
  /** He has had enough of your driving (nerves.js): leans out and beats on her with his fist, his eyes on you. */
  thump(P, tank) {
    const [w, h] = arm(this.fury), out = this.perch === 1, s = tank ? 0 : out ? (this.flank > 0 ? 1 : 0) : 1, a = ARM + s * 9, p = this.fist(h), b = this.truck.toWorld(unit([tank ? 0.1 : out ? -this.flank * 0.5 : -0.2, 0.15, 1])); for (let i = 0; i < 3; i++) P[a + i] = lerp(P[a + i], p[i], w); [...b, 1, 0, 0].forEach((v, i) => { P[a + 3 + i] = lerp(P[a + 3 + i], v, w); });
    if (!tank && !out) { P[4] -= 0.14 * w; P[5] += 0.05 * w; P[12] += 0.30 * w; P[13] += 0.9 * w; P[14] -= 0.10 * w; } else P[13] += (tank ? 0.5 : -this.flank * 0.8) * w;      // side: out of the window, and the head round to the driver
  }
  /** What the ride does to whoever sits beside you: the upper body hangs on a spring, a moment behind her, leans out of a bend, nods when she brakes. hold: how firmly a hand is at the handle on the dash; turn: how far the head has come round to you, for a second whenever a line appears on the screen; away: where the eyes are otherwise, on the way ahead or out of the window. */
  rock(dt) {
    const T = this.truck, { R, v } = T, S = this.S, q = (this.jolt ||= { v: [...v], a: 0, b: 0, c: 0, va: 0, vb: 0, vc: 0, hold: 0, turn: 0, till: 0, t: 0, was: 0, away: 0, to: 0, next: 3 }); if (!(dt > 0)) return; dt = Math.min(dt, 0.05); q.t += dt; const a = sub(v, q.v), ax = clamp((a[0] * R[0] + a[1] * R[3] + a[2] * R[6]) / dt, -9, 9), az = clamp((a[0] * R[2] + a[1] * R[5] + a[2] * R[8]) / dt, -9, 9), ay = clamp(T.accUp || 0, -14, 14); for (let k = 0; k < 3; k++) q.v[k] = v[k];
    const hang = (x, y, to, w, z) => { q[y] += (w * w * (to - q[x]) - 2 * z * w * q[y]) * dt; q[x] += q[y] * dt; }; hang('a', 'va', 0.040 * ax + 0.24 * Math.asin(clamp(R[3], -1, 1)), 7.5, 0.45); hang('b', 'vb', -0.030 * az, 7.5, 0.5); hang('c', 'vc', -0.0016 * ay, 15, 0.45);
    const wild = Math.abs(T.rollDeg) > 15 || Math.abs(ax) > 5.5 || !T.wheel.some((w) => w.contact); q.firm = wild ? 1.6 : (q.firm || 0) - dt; q.hold += ((q.firm > 0 ? 1 : 0) - q.hold) * (1 - Math.exp(-dt * (q.firm > 0 ? 7 : 2.2)));
    if (S.sayT > q.was + 0.4) q.till = q.t + 1.25; q.was = S.sayT; q.lever = T.shiftT > 0 ? 0.28 : (q.lever || 0) - dt; q.shift = (q.shift || 0) + ((q.lever > 0 ? 1 : 0) - (q.shift || 0)) * (1 - Math.exp(-dt * 11)); q.turn += ((q.t < q.till ? 1 : 0) - q.turn) * (1 - Math.exp(-dt * 7)); if ((q.next -= dt) < 0) { const r = Math.random(); q.to = r < 0.45 ? 0 : r < 0.75 ? -0.75 : 0.30; q.next = 1.6 + 3.5 * Math.random(); } q.away += (q.to * (1 - q.hold) - q.away) * (1 - Math.exp(-dt * 3.5));
  }
  /** In the seat beside you, as one sees it from behind the wheel: what he sits on and what the hands hold is part of her, and the rest of him gives way. */
  passenger(P) {
    const T = this.truck, { S, R } = T, q = this.jolt; if (!q) return; const low = S.sit[0], back = S.sit[1], deep = S.mat + low, grab = S.bar || [0.846 - low, 0.950 + back], X = -0.40, seat = 1.055 + S.hub - 0.435 - low, z = S.zF - 1.435 - back, roll = Math.atan2(R[3], R[4]), pit = -Math.asin(clamp(R[5], -1, 1)), h = this.on(X, seat + q.c, z), { hold, turn: t, a, b } = q, all = smooth(0.7, 1.5, Math.abs(roll));      // all: on her side, or upside down, he hangs in the belt and goes with her altogether
    P[0] = h[0]; P[1] = h[1] - seat; P[2] = h[2]; P[3] = this.head;
    [0, seat, 0, 0, pit - 0.30, roll, 0.16 * t, pit + 0.06 + 0.7 * b + 0.10 * hold, lerp(0.7, 1, all) * roll + 0.8 * a, q.away + 0.92 * t, 0.7 * pit + 0.13 + 0.8 * b + 0.20 * t, lerp(0.35, 1, all) * roll + 0.5 * a - 0.10 * t].forEach((v, k) => { P[4 + k] = v; });
    for (const s of [0, 1]) {
      const i = FOOT + s * 8, F = this.on(X + (s ? -0.105 : 0.095), S.mat + 0.014 + S.hub, S.zF - (s ? 0.780 : 0.760) - back); for (let k = 0; k < 3; k++) P[i + k] = F[k]; P[i + 3] = this.head + (s ? -0.10 : 0.06); P[i + 4] = pit - 0.30; P[i + 5] = roll; P[i + 6] = P[i + 7] = 0;
      const j = ARM + s * 9, lap = [X + (s ? -0.120 : 0.110), 0.680 + 0.5 * deep + S.hub - low, S.zF - 1.125 - back], bar = [X + (s ? -0.13 : 0.075), grab[0] + S.hub, S.zF - grab[1]], w = s ? hold : hold * smooth(17, 26, Math.abs(T.rollDeg)), g = this.on(...lap.map((v, k) => lerp(v, bar[k], w) + (k === 1 ? 0.35 * w * (1 - w) : 0))), d = T.toWorld(unit(mix(s ? [0.92, 0.12, 0.40] : [-0.92, 0.12, 0.40], s ? [1, 0, 0] : [-1, 0, 0], w))); for (let k = 0; k < 3; k++) { P[j + k] = g[k]; P[j + 3 + k] = d[k]; } P[j + 6] = lerp(0.24, 1, w); P[j + 7] = (s ? 0.35 : -0.35) * (1 - w); P[j + 8] = 0.35;
    }
  }
  /** Whoever drives, as one sees oneself from behind the wheel: chest, lap and both arms, without a head. His knees lie apart, below the rim; where the seat is lower he sits deeper and stretches his legs further. The hands go round with that, a third of a turn at most, and then let it slide through; the right one takes the gear lever whenever she changes. */
  drives(on) {
    const { fig, truck: T, S } = this, o = fig.mesh; if (!on || !this.jolt) { if (fig.self) { fig.self = false; fig.U.uSelf.value = 0; o.visible = false; o.castShadow = true; } return; } const { S: K, R } = T, q = this.jolt, P = this.show, low = K.sit[0], back = K.sit[1], X = 0.40, seat = 0.985 + K.hub - 0.435 - (K.stick ? 2.15 : 1) * low, roll = Math.atan2(R[3], R[4]), pit = -Math.asin(clamp(R[5], -1, 1)), h = this.on(X, seat, K.zF - 1.47 - back), at = (x, y, a) => this.on(x, y + K.hub - low, K.zF - a - back); P.set(this.out);
    P[0] = h[0]; P[1] = h[1] - seat; P[2] = h[2]; P[3] = this.head; [0, seat, 0, 0, pit - 0.42, roll, 0, pit - 0.10 + 0.3 * q.b, roll + 0.25 * q.a, 0, pit, roll].forEach((v, k) => { P[4 + k] = v; });
    const rim = by(turn([0, 1, 0], PI), turn([1, 0, 0], -0.49)), hub = [X, 0.898, 1.083], a = clamp(-6 * T.steer, -1.15, 1.15), k = q.shift; for (const s of [0, 1]) {
      const i = FOOT + s * 8, F = at(X + (s ? -0.150 : 0.150), K.mat + 0.55 * low + 0.030, (s ? 0.750 : 0.765) - 0.9 * low); for (let c = 0; c < 3; c++) P[i + c] = F[c]; P[i + 3] = this.head + (s ? -0.50 : 0.50); P[i + 4] = pit - 0.42; P[i + 5] = roll; P[i + 6] = P[i + 7] = 0;
      const j = ARM + s * 9, e = (s ? 1.02 : -1.02) + a, v = go(rim, [RIM * Math.sin(e), RIM * Math.cos(e), 0]), g = at(hub[0] + v[0], hub[1] + v[1], hub[2] - v[2]), n = s ? -1 : 1, t = go(rim, [n * Math.cos(e), -n * Math.sin(e), 0]), w = s ? k : 0, L = K.stick ? this.on(K.stick[0], K.stick[1] + K.hub, K.zF - K.stick[2]) : at(0.052, 0.815, 1.232), d = T.toWorld(unit(mix(t, [0.35, 0.10, 0.93], w))); for (let c = 0; c < 3; c++) { P[j + c] = lerp(g[c], L[c], w) + (c === 1 ? 0.10 * w * (1 - w) : 0); P[j + 3 + c] = d[c]; } P[j + 6] = lerp(0.92, 0.75, w); P[j + 7] = 0; P[j + 8] = 0.10;
    }
    fig.self = true; fig.U.uSelf.value = 1; o.visible = true; o.castShadow = false; fig.pose(P); fig.U.uFresh.value = 0.02; fig.U.uWet.value = this.world.wet;
  }
  /** Puts him, his door and what he carries where the numbers say. */
  draw() {
    const P = this.show, { fig, truck, fx, S } = this, tank = !!truck.track, sits = this.out[SEAT] >= 1, gone = !this.guest && !!truck.raft?.sunk, cab = !gone && !this.guest && !tank && S.cam === 2 && (S.mode === 'drive' || S.mode === 'cut') ? smooth(0.82, 1, this.out[SEAT]) : 0, mad = sits && !gone && !this.guest && this.fury && truck.up > 0.5 && !(S.cam === 2 && S.mode === 'drive') ? this.fury : null, on = !sits || cab > 0 || !!mad || (tank && !this.guest && truck.up > 0.5 && !(S.cam === 2 && (S.mode === 'drive' || (S.mode === 'pause' && !S.orbit)))), e = V(); P.set(this.out); if (sits && on) this.ride(P, 1); if (cab === 1) this.passenger(P); fig.mesh.visible = on; if (!this.guest) fig.mesh.castShadow = cab !== 1;      // in the cab he sits in her shade as it is
    if (!this.guest) { this.model.seat(sits && !cab && !mad && !gone, !gone && S.mode !== 'foot' && S.back !== 'foot' && !(this.pair && S.mode === 'menu') && !(S.cam === 2 && !tank && !S.helm && (S.mode === 'drive' || S.mode === 'cut'))); this.gate.rotation.y = 1.19 * ajar(P[SEAT]); this.gate.down = !!mad && !tank; } this.sash.visible = on && P[STROP] < 0; this.iron.visible = on && P[HOOK + 3] > 0;
    if (truck.lineSet?.target.truck) this.rope(truck.anchor(), Math.max(0, truck.winch.out - truck.lineLen()), truck.winch.tension);
    if (!this.guest) this.pal?.drives(!gone && !tank && S.cam === 2 && !S.helm && (S.mode === 'drive' || S.mode === 'cut')); this.strand.visible = false; this.planks.forEach((m, i) => { m.visible = on && P[PLANK + i * 10 + 9] > 0.5; }); if (!on) return;
    if (this.rows && !sits) this.drift(P); if (cab > 0 && cab < 1) { const Q = (this.also ||= new Float32Array(ROW)); Q.set(P); this.passenger(Q); for (let i = 0; i < N_BODY; i++) P[i] += ((i === 3 || i === FOOT + 3 || i === FOOT + 11) ? wrap(Q[i] - P[i]) : Q[i] - P[i]) * cab; }      // on his way out of the seat, or into it: from one posture into the other
    if (tank && P[SEAT] > 0.5) this.turned(P); if (P[PERCH] > 0) this.cling(P, P[PERCH], P[FLANK]); if (P[ROOF] > 0) crest(this, P, P[ROOF]); if (this.fury && !this.guest && (mad || P[PERCH] === 1)) this.thump(P, tank);
    fig.pose(P); const p = fig.mesh.position, U = fig.U; U.uFresh.value = this.dip; U.uWet.value = this.world.wet;
    this.planks.forEach((m, i) => { if (!m.visible) return; const a = PLANK + i * 10, E = [P[a], P[a + 1], P[a + 2]], f = unit([P[a + 3], P[a + 4], P[a + 5]]), w = unit(off([P[a + 6], P[a + 7], P[a + 8]], f)), X = mul(w, -1), Y = cross(f, X), c = add(E, w, 0.2); m.matrix.set(X[0], Y[0], f[0], c[0], X[1], Y[1], f[1], c[1], X[2], Y[2], f[2], c[2], 0, 0, 0, 1); });
    if (this.sash.visible) { this.sash.matrix.fromArray(fig.skel.boneMatrices, BONE.chest * 16); const k = this.sash.matrix.elements; k[12] += p.x; k[13] += p.y; k[14] += p.z; }
    if (this.iron.visible) { const s = P[HELD], h = s ? add([p.x, p.y, p.z], fig.at['bar' + (s - 1)]) : [P[HOOK], P[HOOK + 1], P[HOOK + 2]], a = truck.fairlead(), two = P[HOOK + 3] > 1.5; this.rope(h, 0.25, 60); if (two) fx.cable(fx.lines[1], truck.on(...truck.S.clip), h, 0.25, 60); this.iron.position.set(...h); this.iron.quaternion.setFromUnitVectors(V(0, 1, 0), e.set(a[0] - h[0], a[1] - h[1], a[2] - h[2]).normalize()); }
    const w = P[STROP], k = this.tie; if (w > 0 && !truck.lineSet && fx.gear.children.length) { const f = w % 10, all = f >= 7, a = all ? 0 : Math.floor(64 * k.first), b = all ? 64 : Math.floor(64 * k.part(f)); fx.gear.children.forEach((c, i) => { if (i) c.visible = all; else c.geometry.setDrawRange(a * 30, Math.max(0, b - a) * 30); }); if ((this.strand.visible = w < 7)) fx.cable(this.strand, k.at(Math.max(0.62, w - 0.1)), [P[ARM + 9], P[ARM + 10], P[ARM + 11]], 0, 1e5); }
  }
  /** Where he is while that view shows him, chest high, or null: leaves in between give way (jungle.js, see()). */
  get shown() { const P = this.out; return this.view.up > 0.012 && P[SEAT] < 0.5 && !(P[PERCH] > 0.1) && !(P[ROOF] > 0.1) ? [P[0], P[1] + 0.95, P[2]] : null; }
  /** How the chase view should turn so that the work can be seen: beside him while he is at the truck, else so far that the truck does not hide him. */
  watch(dt, t) {
    const { S, truck, view: v } = this, busy = t !== undefined && S.cam === 0 && S.mode === 'drive' && this.look.t > 1.5, k = 1 - Math.exp(-dt * (this.fury ? 4 : 2)); let a = 0, up = 0, x = 0, z = 0;
    if (busy) {
      const R = this.rows[Math.min(this.rows.length - 1, Math.floor(t + 40))], [X, , Z] = truck.toBody([R[0] - truck.p[0], 0, R[2] - truck.p[2]]), d = Math.hypot(X, Z), n = Math.min(0.35, 2.6 / (d || 1)), by = smooth(7, 3, Math.abs(Z)); if (Math.abs(X) > 0.7) v.s = X < 0 ? 1 : -1; let best = 1e9;
      for (let q = -2.2; q < 2.25; q += 0.1) {                                // from there: is he in the picture, and is the truck in the way?
        const s = Math.sin(q), c = Math.cos(q), cx = X * n - s * 7.4, cz = Z * n - c * 7.4, dx = X - cx, dz = Z - cz, out = Math.abs(Math.atan2(dx * c - dz * s, dx * s + dz * c)); let t0 = 0, t1 = 1;
        for (const [p, e, l, h] of [[cx, dx, -1.25, 1.25], [cz, dz, -2.9, 2.6]]) { const u = (l - p) / (e || 1e-9), w = (h - p) / (e || 1e-9); t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
        const cost = Math.abs(q - v.s * 0.95 * by) + (t0 < t1 ? 1.5 : 0) + 6 * Math.max(0, out - 0.42) + 0.2 * Math.abs(q - v.a); if (cost < best) { best = cost; a = q; }
      }
      up = d > 6 ? 0.10 : 0.06; x = (R[0] - truck.p[0]) * n; z = (R[2] - truck.p[2]) * n;
    } else if (this.perch && S.cam === 0 && S.mode === 'drive' && this.look.t > 1.5) a = -0.5 * this.flank * this.perch * smooth(2.2, 0.7, Math.abs(truck.speed)); if (this.fury && !this.guest && S.cam === 0 && S.mode === 'drive' && this.look.t > 1.5) a = this.perch ? -0.55 * this.flank : 0.6;      // out on her side: from straight behind the load would hide him. On the move the view goes back there
    v.a += (a - v.a) * k; v.up += (up - v.up) * k; v.x += (x - v.x) * k; v.z += (z - v.z) * k;
  }
}
const RIM = 0.198;                                               // m: from the hub of the steering wheel to the middle of its rim
const CAGE = [0.717, 2.0 - SPEC.cg, -0.25];                      // where he works on the Dutch truck
/** The door while he gets in: open, in, shut. */
export const ajar = (u) => smooth(0.02, 0.26, u) * smooth(0.97, 0.74, u);
/** Up her left side: a boot on the fourth road wheel, on the bin, on the roof of the turret, and down through the hatch. */
const SIDE_TANK = [1.56, -0.75, -1.57], HATCH = {
  body: prof([[0, 1.56, -0.75, -1.57, 0.955, 0.04, 0, 0, 0.12, 0, 0, 0.10], [0.14, 1.50, -0.74, -1.57, 0.95, 0.10, 0, 0, 0.22, 0, 0, 0.10], [0.30, 1.36, -0.70, -1.57, 1.40, 0.22, 0, 0.05, 0.42, 0.05, 0, 0.20], [0.42, 1.22, -0.74, -1.57, 1.62, 0.36, 0, -0.05, 0.72, 0, 0, 0.40], [0.52, 1.04, -0.78, -1.57, 1.98, 0.30, 0, 0, 0.66, 0, 0, 0.40], [0.64, 0.86, -0.80, -1.45, 2.34, 0.34, 0, 0, 0.74, 0, 0, 0.50], [0.76, 0.62, -0.82, -1.0, 2.62, 0.24, 0, 0, 0.62, 0, 0, 0.70], [0.88, 0.40, -0.84, -0.3, 2.14, 0.10, 0, 0, 0.30, 0, 0, 0.35], [1, 0.36, -0.83, 0, 1.640, 0, 0, 0, 0.08, 0, 0, 0.06]]),
  foot: [prof([[0, 1.60, 0, -0.64, -1.47, 0], [0.09, 1.60, 0, -0.64, -1.47, -0.4], [0.17, 1.42, 0.48, -0.61, -1.5, -0.3], [0.24, 1.21, 0.665, -0.60, -1.57, 0], [0.44, 1.21, 0.665, -0.60, -1.57, -0.2], [0.52, 1.10, 1.30, -0.62, -1.57, -0.8], [0.61, 0.74, 1.945, -0.64, -1.57, 0], [0.78, 0.70, 1.945, -0.64, -1.3, 0], [0.86, 0.48, 1.90, -0.72, -0.6, 0.2], [0.94, 0.45, 1.05, -0.80, -0.1, 0], [1, 0.45, 0.70, -0.80, 0.12, 0]]),
    prof([[0, 1.60, 0, -0.86, -1.67, 0], [0.34, 1.60, 0, -0.86, -1.67, -0.5], [0.43, 1.36, 0.95, -0.88, -1.6, -0.5], [0.50, 1.06, 1.315, -0.90, -1.57, 0], [0.64, 1.06, 1.315, -0.90, -1.57, -0.3], [0.72, 0.86, 2.02, -0.94, -1.4, -0.4], [0.78, 0.66, 1.945, -0.98, -1.2, 0], [0.82, 0.60, 1.945, -0.98, -0.9, -0.2], [0.89, 0.34, 1.80, -0.86, -0.3, 0], [0.95, 0.27, 1.02, -0.80, -0.1, 0], [1, 0.27, 0.70, -0.80, -0.12, 0]])],
  hand: [prof([[0, 1.40, 0.85, -0.50, 0, 0, -1, 0.3], [0.13, 1.17, 1.36, -0.50, 0, 0, -1, 0.5], [0.40, 1.12, 1.335, -0.50, 0, 0, -1, 0.9], [0.50, 0.76, 2.02, -0.42, 0, 0, -1, 0.4], [0.68, 0.72, 1.985, -0.40, 0, 0, -1, 0.7], [0.80, 0.66, 2.10, -0.50, -0.5, 0, -0.8, 0.5], [0.90, 0.64, 2.07, -0.66, -0.5, 0, -0.8, 0.8], [1, 0.63, 2.06, -0.70, -0.6, 0, -0.8, 0.9]]),
    prof([[0, 1.40, 0.85, -1.00, 0, 0, 1, 0.3], [0.13, 1.17, 1.36, -1.00, 0, 0, 1, 0.5], [0.44, 1.12, 1.335, -1.02, 0, 0, 1, 0.9], [0.55, 0.76, 2.02, -1.14, 0, 0, 1, 0.4], [0.70, 0.72, 1.985, -1.12, 0, 0, 1, 0.7], [0.82, 0.30, 2.18, -0.60, 0.8, 0, 0.5, 0.4], [0.90, 0.14, 2.09, -0.62, 0.9, 0, -0.3, 0.8], [1, 0.12, 2.06, -0.64, 0.9, 0, -0.3, 0.9]])],
};
/** Up on to the front wing of the 110, on her left: a boot on the hub, the other one on the wing, and out. Where he ends up he hangs by what the truck has there (perch and grab, vehicle.js). Feet and hands: first the one nearer her nose. */
const HANG = {
  body: prof([[0, 1.42, 0.955, 0.95, 0.04, 0, 0.12, 0, -0.05], [0.14, 1.38, 0.945, 0.97, 0.12, 0, 0.32, 0, 0.15], [0.30, 1.30, 0.96, 1.02, 0.22, 0, 0.50, 0, 0.25], [0.50, 1.20, 1.36, 1.04, 0.30, 0, 0.62, 0, 0.30], [0.58, 1.14, 1.42, 1.00, 0.34, 0, 0.66, 0, 0.20], [0.68, 1.04, 1.60, 0.96, 0.32, 0, 0.55, 0, 0], [0.80, 0.98, 1.72, 0.95, 0.26, 0, 0.42, 0.2, 0], [1, 0.98, 1.72, 0.95, 0.26, 0, 0.42, 0.2, 0]]),
  foot: [prof([[0, 1.44, 0, 1.08, -1.47, 0], [0.10, 1.44, 0, 1.08, -1.47, -0.3], [0.18, 1.25, 0.42, 1.20, -1.50, -0.5], [0.26, 0.99, 0.47, 1.32, -1.57, -0.1], [0.56, 0.99, 0.47, 1.32, -1.57, -0.3], [0.68, 1.12, 0.95, 1.22, -1.57, -0.7], [0.80, 0.80, 1.14, 1.10, -1.40, 0], [1, 0.80, 1.14, 1.10, -1.40, 0]]),
    prof([[0, 1.44, 0, 0.84, -1.67, 0], [0.34, 1.44, 0, 0.84, -1.67, -0.5], [0.45, 1.20, 0.80, 0.80, -1.60, -0.7], [0.55, 0.80, 1.14, 0.80, -1.75, 0], [1, 0.80, 1.14, 0.80, -1.75, 0]])],
  hand: [[0.80, 1.17, 1.28], [0.80, 1.17, 0.80]],
};
const SIDE_DOOR = [-1.40, -0.42, 0.60], CLIMB = {
  body: prof([[0, -1.40, -0.42, 0.60, 0.955, 0.04, 0, 0.25, 0.12, 0, 0.35, 0.25], [0.20, -1.32, -0.26, 0.42, 0.94, 0.08, 0.03, 0.15, 0.20, 0.02, 0.15, 0.35], [0.40, -1.06, -0.06, 0.30, 0.96, 0.18, -0.10, 0.05, 0.42, -0.14, 0.05, 0.45], [0.55, -0.80, -0.06, 0.20, 1.05, 0.18, -0.12, 0, 0.62, -0.22, 0, 0.60], [0.70, -0.52, -0.08, 0.08, 1.13, -0.05, -0.04, 0, 0.50, -0.08, 0, 0.45], [0.85, -0.42, -0.07, 0, 1.10, -0.25, 0, 0, 0.22, 0, 0, 0.25], [1, -0.40, -0.07, 0, 1.09, -0.28, 0, 0, 0.14, 0, 0, 0.15]]),
  foot: [prof([[0, -1.30, 0, -0.40, 0.4, -0.2], [0.10, -1.30, 0, -0.40, 0.4, -0.3], [0.20, -1.12, 0.42, -0.16, 0.35, -0.6], [0.30, -0.86, 0.88, 0.10, 0.2, -0.2], [0.38, -0.66, 0.79, 0.27, 0.1, 0], [0.80, -0.62, 0.79, 0.28, 0.1, 0], [0.95, -0.33, 0.79, 0.52, 0.05, -0.2], [1, -0.33, 0.79, 0.52, 0.05, -0.2]]), prof([[0, -1.50, 0, -0.32, 0.4, 0], [0.40, -1.50, 0, -0.32, 0.4, -0.5], [0.55, -1.12, 0.35, -0.16, 0.2, -0.9], [0.70, -0.92, 0.90, 0.10, 0.1, -0.4], [0.84, -0.62, 0.86, 0.34, 0, 0], [0.95, -0.48, 0.79, 0.50, -0.05, -0.2], [1, -0.48, 0.79, 0.50, -0.05, -0.2]])],
  hand: [prof([[0, -1.0, 1.05, 0.1, 0, 1, 0, 0.9], [0.14, -1.05, 1.10, 0.15, 0, 1, 0, 0.3], [0.32, -0.64, 1.14, 0.12, -1, 0, 0.2, 0.2], [0.62, -0.50, 1.10, 0.10, -1, 0, 0.2, 0.2], [0.86, -0.30, 1.27, 0.20, -1, 0, 0.3, 0.3], [1, -0.30, 1.27, 0.20, -1, 0, 0.3, 0.3]]), prof([[0, -1.6, 0.8, -0.2, 0, 1, 0, 0.3], [0.22, -1.25, 1.12, 0.1, 0, 1, 0, 0.3], [0.44, -0.84, 1.36, 0.46, 0, 1, 0, 1], [0.58, -0.84, 1.36, 0.46, 0, 1, 0, 1], [0.70, -1.02, 1.20, 0.30, 0, 1, 0, 0.8], [0.88, -0.76, 1.15, 0.22, 0, 1, 0, 0.9], [1, -0.52, 1.27, 0.20, 1, 0, 0.3, 0.3]])],
};
