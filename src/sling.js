/* What one sees when she is put back on her wheels with her own winch, and what your co-driver does with his hands. The rules and the pull are in right.js.
 * Rings show where a hook holds and what the block may hang on. The cable is drawn the way it runs: from the drum to the block and back to the place on her that has the hook, over the edge of her flank where that is in the way. None of it exists before somebody needs it, and none of it costs anything afterwards. */
import * as THREE from 'three';
import { clamp, lerp } from './world.js'; import { Crew } from './crew.js'; import { ARM } from './figure.js'; import { add, mul } from './limbs.js'; import { OWNER } from './kit.js'; import { girth, run, LEAST, places, belly } from './right.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), GOLD = new THREE.Color('#ffb52e'), PALE = new THREE.Color('#e9e2cf'), N = 14, TAU = 6.2832;

// ---------- your co-driver ----------
/** Out of the truck that lies there, and clear of it. When she stands again he gets in by himself. */
Crew.prototype.climbOut = function* () { const T = this.truck, b = belly(T), q = T.point([0, 0, T.S.boxes[0][3] - 1.3]); if (this.seat >= 1) { this.stand({ x: q[0] - b[0] * 1.1, z: q[2] - b[1] * 1.1, yaw: Math.atan2(T.R[2], T.R[8]) }); this.seat = 0; } yield* this.leave(); yield* this.home(); };
/** Digs the spare wheel in at p. to: which way she lies from there. hole, wheel: called when the hole is there, and when the wheel stands in it. */
Crew.prototype.bury = function* ({ p, to, hole, wheel }) {
  yield* this.leave(); const l = [to[1], 0, -to[0]], f = [to[0], 0, to[1]], at = (u, y, o) => () => add(add([p[0], p[1] + y, p[2]], l, u), f, o); yield* this.bring({ x: p[0] - to[0] * 0.92, z: p[2] - to[1] * 0.92, yaw: Math.atan2(to[0], to[1]), wide: 0.17, split: 0.10 }, 3.9);
  for (let n = 0; n < 10; n++) { this.touch(0, at(0.12, 0.02, -0.12), 0.26); this.touch(1, at(-0.12, 0.02, -0.12), 0.26); yield* this.wait(0.28); this.fire(() => { this.noise('dig', 0.7, p); clods(this.fx, p, mul(l, n % 2 ? 1 : -1)); }); if (n === 4) this.fire(hole); this.pull = 0.3; const e = n % 2 ? 1 : -1; this.touch(0, at(0.12 + 0.34 * e, 0.36, -0.16), 0.24); this.touch(1, at(-0.12 + 0.34 * e, 0.36, -0.16), 0.24); yield* this.wait(0.26); this.pull = 0; }
  this.fire(wheel); this.touch(0, at(0.20, 0.10, 0), 0.3); this.touch(1, at(-0.20, 0.10, 0), 0.3); yield* this.wait(0.5); this.rest(0, 0.3); this.rest(1, 0.3); yield* this.wait(0.2);
};
/** Stands on the side of her roof with a rope from the rail of her rack in both hands, and lets it run as she comes down. at: where, rail: where the rope is tied, on: as long as she hangs on her cable, pull: whether there is weight on it. */
Crew.prototype.belay = function* ({ at, rail, on, pull }) {
  yield* this.leave(); const q = rail(); this.go({ x: at[0], z: at[2], yaw: Math.atan2(q[0] - at[0], q[2] - at[2]), wide: 0.17, split: 0.30 }, { v: 3.2 }); yield* this.till(0.05); const hand = (x, y) => () => this.me(x, 1.10 + y, 0.33); this.touch(0, hand(0.07, 0.05), 0.35); this.touch(1, hand(-0.06, -0.05), 0.35); yield* this.wait(0.3); this.rope2 = rail; this.aim = rail;
  while (on()) { this.pull = pull() ? 0.8 : 0.25; yield; } this.rope2 = this.aim = null; this.pull = 0; this.free(0); this.free(1); yield* this.home();
};
const clods = (fx, p, out) => { for (let i = 0; i < 14; i++) { const a = Math.random() - 0.5, v = 0.8 + 1.2 * Math.random(); fx.clod.add(p[0] + 0.25 * a, p[1] + 0.08, p[2] + 0.25 * (Math.random() - 0.5), fx.T, out[0] * v + a, 1.0 + 1.2 * Math.random(), out[2] * v + a, 0.008 + 0.022 * Math.random() ** 2, 0, 0.9, 0.7, Math.random()); } };

/** A part that was taken off her on purpose is back in its place. i: its number in pieces. */
function mount(M, i) { const n = i + 1; M.shell.traverse((q) => { if (!q.isMesh || !q.userData.all) return; const who = OWNER.get(q.geometry.attributes.position); if (!who) return; const all = q.userData.all, I = q.geometry.index.array; let hit = false; for (let j = 0; j < all.length; j += 3) if (who[all[j]] === n) { I[j] = all[j]; I[j + 1] = all[j + 1]; I[j + 2] = all[j + 2]; hit = true; } if (hit) q.geometry.index.needsUpdate = true; }); M.pieces[i].gone = false; if (M.lean) { M.lean.gone.delete(n); M.lean.sift(); } }

export class Sling {
  /** scene, world, truck, foot, S, cam, fx, crew, noise as in main.js; model: () => how she looks. */
  constructor(o) { Object.assign(this, o); this.t = 0; }
  /** Made when it is first needed. */
  make() {
    if (this.rings) return; const g = new THREE.RingGeometry(0.70, 1, 36), mat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o }); this.rings = [new THREE.InstancedMesh(g, mat({ opacity: 0.95 }), N), new THREE.InstancedMesh(g, mat({ opacity: 0.30, depthFunc: THREE.GreaterDepth }), N)];      // the second one: what of them is hidden behind something shows faintly through it
    for (const m of this.rings) { m.frustumCulled = false; m.renderOrder = 7; m.count = 0; m.visible = false; for (let i = 0; i < N; i++) m.setColorAt(i, GOLD); this.scene.add(m); }
    const { fx } = this; this.third = fx.tube(10, 0.0065); this.web = fx.tube(6, 0.022); this.web.material = fx.web; this.rope = fx.tube(12, 0.011); this.rope.material = new THREE.MeshStandardMaterial({ color: '#c8b48a', roughness: 0.95 });
    const B = this.block = new THREE.Group(), add = (g, m, f) => { const o = new THREE.Mesh(g, m); f?.(o); o.castShadow = true; B.add(o); }; add(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 22), fx.iron); add(new THREE.TorusGeometry(0.040, 0.011, 6, 16), fx.steel, (o) => { o.rotation.x = Math.PI / 2; o.position.z = -0.115; }); add(new THREE.CylinderGeometry(0.018, 0.018, 0.075, 10), fx.steel); this.scene.add(B);
    const H = this.hook = new THREE.Group(); { const o = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 16, 4.6), fx.steel); o.castShadow = true; H.add(o); const e = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.009, 5, 10), fx.steel); e.position.y = 0.064; H.add(e); } this.scene.add(H); B.visible = H.visible = false;
  }
  /** All of it is put away. */
  clear() { this.R = null; if (!this.rings) return; for (const o of [...this.rings, this.third, this.web, this.rope, this.block, this.hook]) o.visible = false; this.back(); if (this.crew.rope2) this.crew.rope2 = null; }

  /** The spare wheel out of the ground and on to her again. */
  back() { const q = this.wheel; if (!q) return; this.wheel = null; this.scene.remove(q.o); if (q.i >= 0 && q.M.pieces[q.i].gone) mount(q.M, q.i); }

  /** The strop goes round c, on the side that is away from her: the usual one round a tree, one that follows the stone or the earth round anything else. */
  rig(R, c) {
    this.make(); const { fx, world: W, truck: T } = this, f = T.fairlead(), p = T.point(R.at.r), from = [(f[0] + p[0]) / 2, 0, (f[2] + p[2]) / 2]; if (c.what === 'tree') { const e = fx.strop({ x: c.x, z: c.z, r: c.r, grip: c.y - W.height(c.x, c.z) }, from, false); this.end = [e.x, e.y, e.z]; return; }
    fx.clearGear(); const d = V(from[0] - c.x, 0, from[2] - c.z).normalize(), a0 = Math.atan2(d.z, d.x), pts = [], e = c.what === 'wheel' ? V(c.x, c.y + 0.10, c.z).addScaledVector(d, 0.34) : V(c.x, c.y, c.z).addScaledVector(d, c.r + LEAST - 0.12); if (c.what !== 'wheel') {
      const rad = c.what === 'hill' ? (a) => girth(W, c.x, c.z, a, c.y, c.r) + 0.08 : this.bark(c); for (let i = 0; i <= 22; i++) { const a = a0 + 0.42 + (TAU - 0.84) * i / 22, r = rad(a); pts.push(V(c.x + Math.cos(a) * r, c.y + 0.02 * Math.sin(i * 1.7), c.z + Math.sin(a) * r)); } pts.unshift(e.clone()); pts.push(e.clone());
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 96, 0.03, 5), fx.web); m.castShadow = true; fx.gear.add(m); }
    this.end = [e.x, e.y, e.z];
  }
  /** How far out a boulder is at the height of the strop, looked up on the stone itself. */
  bark(c) { const ray = new THREE.Raycaster(), L = []; this.scene.traverse((o) => { if (o.isMesh && o.userData.stone) L.push(o); }); return (a) => { void ray; void L; return c.r * (0.97 + 0.02 * Math.sin(3 * a)); }; }
  /** Your co-driver digs the wheel in at c. Returns how long that takes. */
  dig(R, c) {
    this.make(); this.back(); const { crew, world: W, truck: T } = this, to = (() => { const x = T.p[0] - c.x, z = T.p[2] - c.z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; })(), p = [c.x, W.height(c.x, c.z), c.z], M = this.model();
    const hole = () => W.crater(c.x - to[0] * 0.05, c.z - to[1] * 0.05, 0.55, 0.30), wheel = () => { const i = M.pieces.findIndex((q) => q.what === 'spare wheel' && !q.gone), o = new THREE.Group(); if (i >= 0) { const q = M.shed([i])[0], P = M.pieces[i], k = P.h.indexOf(Math.min(...P.h)), n = [0, 0, 0]; n[k] = 1; q.position.set(-P.c[0], -P.c[1], -P.c[2]); const s = new THREE.Group(); s.add(q); s.quaternion.setFromUnitVectors(V(...n), V(0, 0, 1)); o.add(s); } else if (T.track) { const m = new THREE.MeshStandardMaterial({ color: '#3d3a33', roughness: 0.75, metalness: 0.3 }); for (const [w, h, d, x, y] of [[0.62, 0.52, 0.03, 0, 0], [0.06, 0.60, 0.06, -0.22, 0.02], [0.06, 0.60, 0.06, 0.22, 0.02], [0.62, 0.05, 0.05, 0, 0.12]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); t.position.set(x, y, d > 0.04 ? 0.03 : 0); t.castShadow = true; o.add(t); } } else { const t = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.115, 10, 28), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.95 })); t.castShadow = true; o.add(t); }
      const y = W.height(c.x, c.z); o.position.set(c.x, y + 0.16, c.z); o.quaternion.setFromEuler(new THREE.Euler(-0.30, Math.atan2(to[0], to[1]), 0, 'YXZ')); this.scene.add(o); this.wheel = { o, i, M }; };
    return crew.start('bury', { p, to, hole, wheel });
  }
  /** He takes the rope. */
  belay(R) {
    const { crew, truck: T } = this, own = T.lineSet?.own; if (!own?.stay || crew.rows || T.track) return; const s = Math.sign(own.r[0] || 1), y = places(T.S)[0].r[1], rail = () => T.point([s * 0.74, y, own.r[2]]); crew.jobs = [crew.belay({ at: own.stay, rail, on: () => T.lineSet?.own === own, pull: () => own.held > 300 })]; }
  /** She comes down on her wheels: dust from under all four, more of it the harder she lands. */
  land(R, hit) { const { fx, truck: T, world: W } = this, k = clamp(hit / 1.6, 0.15, 1), r = () => Math.random() - 0.5; for (const w of T.wheel) for (let i = 0; i < 2 + 5 * k; i++) fx.puff.add({ x: w.c[0] + r() * 0.5, y: W.height(w.c[0], w.c[2]) + 0.08, z: w.c[2] + r() * 0.5, vx: r() * 2.4 * k, vy: 0.2 + 0.5 * Math.random() * k, vz: r() * 2.4 * k, sz: 0.18 + 0.2 * Math.random(), gr: 0.9 * k, life: 0.7 + 0.8 * Math.random(), r: 0.40, g: 0.27, b: 0.16, al: (0.10 + 0.16 * k) * (1 - 0.8 * (W.wet || 0)) }); }

  // ---------- once a picture ----------
  /** Rings, cable and all. Returns whether it has drawn the cable, so that nobody else does. */
  draw(R, dt = 1 / 60) {
    const { truck: T, fx, S, foot, cam } = this, on = R.on, hand = S.carry === 'block' && R.at, marks = R.marks(); if (!on && !hand && !marks.length) { if (this.shown) { this.shown = false; for (const o of [...this.rings, this.third, this.web, this.rope, this.block, this.hook]) o.visible = false; } return false; }
    this.make(); this.shown = true; this.t += dt; const beat = 1 + 0.07 * Math.sin(this.t * 4.2), M = this.M ||= new THREE.Matrix4(), C = this.C ||= new THREE.Color(); marks.slice(0, N).forEach(([x, y, z, size, k], i) => { const D = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z), s = Math.min(Math.max(size, 0.021 * D), 0.10 * D) * (k === 1 ? beat : 0.8); M.compose(V(x, y, z), cam.quaternion, V(s, s, s)); C.copy(k === 1 ? GOLD : PALE).multiplyScalar(k === 1 ? 2.6 : 0.16 + 0.4 * k);      // only the best one shines
      for (const m of this.rings) { m.setMatrixAt(i, M); m.setColorAt(i, C); } });
    for (const m of this.rings) { m.count = Math.min(N, marks.length); m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    const W = T.winch, [l1, l2] = fx.lines; this.hook.visible = this.block.visible = !!(on || hand); if (!on && !hand) { this.third.visible = this.web.visible = this.rope.visible = false; return false; }
    // in the driver's hand, or on its strap
    const held = T.lineSet, a = on ? null : [foot.x + Math.sin(foot.yaw - 0.45) * 0.46, foot.y + 1.02, foot.z + Math.cos(foot.yaw - 0.45) * 0.46]; if (!on) T.lineSet = { target: { x: a[0], y: a[1], z: a[2] }, parts: 1, own: { r: R.at.r } }; const q = run(T); if (!on) T.lineSet = held; const slack = on ? Math.max(0, W.out - q.L) : 0.5, pull = on ? W.tension : 40; fx.cable(l1, q.f, q.a, slack * 0.55, pull); fx.cable(l2, q.a, q.q, slack * 0.45, pull); const P = T.point(R.at.r); if (q.over) fx.cable(this.third, q.q, P, 0, 1e5); else this.third.visible = false;
    const B = this.block, back = on && this.end ? V(...this.end) : V(...q.a).add(V(Math.sin(foot.yaw), 0, Math.cos(foot.yaw)).multiplyScalar(-1)), to = V(...q.f).add(V(...q.q)).multiplyScalar(0.5); B.position.set(...q.a); B.up.set(0, 1, 0); B.lookAt(to); if (on) { const e = this.end, far = Math.hypot(e[0] - q.a[0], e[1] - q.a[1], e[2] - q.a[2]); if (far > 0.14) fx.cable(this.web, e, [lerp(q.a[0], e[0], 0.10 / far), lerp(q.a[1], e[1], 0.10 / far), lerp(q.a[2], e[2], 0.10 / far)], slack > 0.2 ? 0.02 : 0, Math.max(400, 2 * pull)); else this.web.visible = false; } else this.web.visible = false; void back;
    const h = V(...(q.over ? q.q : q.a)).sub(V(...P)).normalize(); this.hook.position.set(...P); this.hook.quaternion.setFromUnitVectors(V(0, 1, 0), h);
    // the rope to his hands
    const c = this.crew, rail = c.rope2; if (on && rail && c.out) { const o = c.out, i = ARM, p = [(o[i] + o[i + 9]) / 2, (o[i + 1] + o[i + 10]) / 2, (o[i + 2] + o[i + 11]) / 2]; fx.cable(this.rope, rail(), p, T.lineSet.own.held > 300 ? 0.01 : 0.12, T.lineSet.own.held > 300 ? 4000 : 90); } else this.rope.visible = false; return true;
  }
}
