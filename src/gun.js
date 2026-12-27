/* The Scimitar's gun, a 30 mm RARDEN: where it points, what it would hit, and what happens when it does.
 * The turret follows the eyes of whoever looks out of her. In the real one two men crank it round by hand; how fast it turns here is ASSUMED. Published: 1,070 m/s, 90 rounds a minute, two clips of three in the gun.
 * It never fires at people: not with one of the other trucks in the way, and not while anybody is outside. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './world.js'; import { canvas } from './defender.js';

const RING = -0.65, HIGH = 1.63, AHEAD = 0.75, LONG = 2.50;                  // as drawn in scimitar.js: the middle of the turret, height of the gun's trunnions, how far they are in front of that middle, and from there to the muzzle
const FAR = 260, SPEED = 1070, PACE = 0.67, ROUNDS = 6, LOAD = 3.4, SLEW = 1.15, LIFT = 0.70, LOW = -0.17, TOP = 0.61;      // rad/s and rad: -10 and +35 degrees
const V = (x, y, z) => new THREE.Vector3(x, y, z), wrap = (a) => ((a + Math.PI * 5) % (Math.PI * 2)) - Math.PI, R = () => Math.random() - 0.5, Z = V(0, 0, 1);

export class Gun {
  constructor({ scene, world, fx, noise, say }) {
    Object.assign(this, { w: world, fx, noise, say, scene }); this.T = null; this.shots = []; this.later = []; this.clear();
    // the flash: two sheets of light along the barrel and a star across it. The picture has range to spare, so it can be many times whiter than white
    const glow = (f, w = 128, h = 128) => { const t = canvas(w, h, (g) => { const im = g.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = 255 * clamp(f((i + 0.5) / w * 2 - 1, (j + 0.5) / h * 2 - 1), 0, 1), k = 4 * (j * w + i); im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); }); return t; };
    const light = (map, c) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(...c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const tongue = light(glow((x, y) => { const u = (x + 1) / 2, w = 0.10 + 0.75 * u * (1 - u) * 2.2; return smooth(1, 0, Math.abs(y) / w) ** 1.6 * smooth(0, 0.06, u) * smooth(1, 0.35, u) * (0.7 + 0.3 * Math.sin(u * 40 + y * 9)); }), [7, 4.2, 1.7]), star = light(glow((x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return smooth(1, 0, r / (0.42 + 0.40 * Math.abs(Math.cos(a * 2.5 + 0.6)) ** 3)) ** 2.2; }), [8, 5.2, 2.4]);
    const f = (this.flash = new THREE.Group()); for (const a of [0, Math.PI / 3, -Math.PI / 3]) { const g = new THREE.PlaneGeometry(1.5, 0.62); g.translate(0.72, 0, 0); g.rotateY(-Math.PI / 2); g.rotateZ(a); f.add(new THREE.Mesh(g, tongue)); } { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), star); m.position.z = 0.06; f.add(m); } f.visible = false; scene.add(f);
    this.spark = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), star); this.spark.visible = false; scene.add(this.spark);
    const rod = new THREE.CylinderGeometry(1, 0.35, 1, 6, 1, true); rod.rotateX(Math.PI / 2); this.trace = [0, 1].map(() => { const m = new THREE.Mesh(rod, new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 2.3, 0.5), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }); for (const m of [...f.children, this.spark]) m.frustumCulled = false;
  }
  clear() { this.left = ROUNDS; this.wait = this.load = this.want = this.quiet = this.lit = this.burn = this.vy = this.vp = 0; this.ran = 9; this.hit = null; this.friend = false; this.shots.length = this.later.length = 0; if (this.flash) for (const m of [this.flash, this.spark, ...this.trace]) m.visible = false; if (this.T?.gun) Object.assign(this.T.gun, { yaw: 0, pitch: 0.03, back: 0, turned: 0 }); }
  /** Another vehicle: only one of them has a gun. */
  board(T) { this.T = T; T.gun = T.track ? { yaw: 0, pitch: 0.03, back: 0 } : null; this.clear(); }

  /** The muzzle and the way it points, in the world. */
  line() { const { T } = this, g = T.gun, s = Math.sin(g.yaw), c = Math.cos(g.yaw), u = Math.cos(g.pitch), v = Math.sin(g.pitch), L = AHEAD + u * LONG; return { p: [...T.on(s * L, HIGH + v * LONG, RING + c * L)], d: [...T.toWorld([s * u, v, c * u])] }; }
  /** The angles, from straight ahead and up, that point her at a place in the world. */
  towards(p) { const { T } = this, b = T.toBody([p[0] - T.p[0], p[1] - T.p[1], p[2] - T.p[2]]), x = b[0], z = b[2] - RING; return [Math.atan2(x, z), Math.atan2(b[1] + T.S.cg - HIGH, Math.max(1, Math.hypot(x, z) - AHEAD))]; }
  /** How far down it goes: less over the driver's head, and less over the load behind. */
  low(a) { const b = Math.abs(a); return Math.max(lerp(LOW, -0.07, smooth(1.9, 2.3, b)), a > 0 ? lerp(LOW, -0.09, smooth(0.05, 0.16, a) * smooth(0.75, 0.60, a)) : LOW); }

  /** What lies on the way from p in the direction d: how far off, where, and what it is. */
  look({ p, d }, far = FAR) {
    const { w } = this, h = Math.hypot(d[0], d[2]) || 1e-6; let end = far, what = 'air', tree = null;
    for (const t of w.trunks) { if (t.of) continue; const x = t.x - p[0], z = t.z - p[2], a = (x * d[0] + z * d[2]) / (h * h); if (a < 0.3 || a > end + 1) continue; const c = Math.abs(x * d[2] - z * d[0]) / h; if (c > t.r) continue; const e = a - Math.sqrt(t.r * t.r - c * c) / h; if (e > 0 && e < end && p[1] + d[1] * e < (t.top ?? p[1] + 16)) { end = e; what = 'tree'; tree = t; } }
    const g = this.beast?.(); if (g) { const x = g.x - p[0], z = g.z - p[2], a = (x * d[0] + z * d[2]) / (h * h), c = Math.abs(x * d[2] - z * d[0]) / h, e = a - Math.sqrt(Math.max(0, g.r * g.r - c * c)) / h, y = p[1] + d[1] * e; if (c < g.r && e > 0 && e < end && y > g.y && y < g.y + g.h) { end = e; what = 'beast'; tree = null; } }      // the old white one: a round only annoys him
    const deep = (t) => { const x = p[0] + d[0] * t, y = p[1] + d[1] * t, z = p[2] + d[2] * t; return Math.max(w.height(x, z), w.waterY(x, z)) - y; };
    for (let t = 0.4, was = 0; was < end; was = t, t += 0.5 + t * 0.03) { const q = Math.min(t, end); if (deep(q) < 0) continue; let a = was, b = q; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (deep(m) < 0) a = m; else b = m; } const x = p[0] + d[0] * b, z = p[2] + d[2] * b; end = b; what = w.waterY(x, z) > w.height(x, z) ? 'water' : 'ground'; tree = null; break; }
    return { far: end, at: [0, 1, 2].map((i) => p[i] + d[i] * end), what, tree };
  }
  /** Is one of the other trucks, or where they stand, too close to that line, or anybody who lives there (road/folk.js)? */
  friendly({ p, d }, end) { return this.w.folk?.line(p, d, end) || this.w.crews?.line(p, d, end) || this.T.others.some((o) => { const x = [0, 1, 2].map((i) => o.p[i] - p[i]), a = clamp(x[0] * d[0] + x[1] * d[1] + x[2] * d[2], 0, end); return Math.hypot(...x.map((v, i) => v - d[i] * a)) < 4; }); }

  /** want: where to point, [left, up] in radians from straight ahead, or null to stay. pull: the trigger. out: somebody is outside. */
  update(dt, { want, pull, out }) {
    const { T } = this, g = T?.gun; if (!g) return; const to = out ? [0, 0.05] : want; let ty = 0, tp = 0;
    if (to) { const y = wrap(to[0]); ty = clamp(wrap(y - g.yaw) * 7, -SLEW, SLEW); tp = clamp((clamp(to[1], this.low(g.yaw), TOP) - g.pitch) * 8, -LIFT, LIFT); }
    this.vy += clamp(ty - this.vy, -7 * dt, 7 * dt); this.vp += clamp(tp - this.vp, -7 * dt, 7 * dt); g.yaw = wrap(g.yaw + this.vy * dt); g.pitch = clamp(g.pitch + this.vp * dt, this.low(g.yaw), TOP); g.turned = Math.abs(this.vy) + 0.5 * Math.abs(this.vp);
    this.wait -= dt; this.quiet += dt; this.ran += dt; g.back = 0.20 * smooth(0, 0.025, this.ran) * (1 - smooth(0.05, 0.42, this.ran));
    if (this.load > 0) { const was = this.load; this.load -= dt; for (const t of [2.5, 1.1]) if (was > t && this.load <= t) this.noise('clip', 0.7, T.on(0, 1.7, RING)); if (this.load <= 0) this.left = ROUNDS; } else if (this.quiet > 6 && this.left < ROUNDS) { this.left = Math.min(ROUNDS, this.left + 3); this.quiet = 3; this.noise('clip', 0.7, T.on(0, 1.7, RING)); }      // in a quiet moment they push in another clip
    const l = this.line(); this.hit = this.look(l); this.friend = this.friendly(l, this.hit.far + 5);
    this.want = pull ? 0.12 : Math.max(0, this.want - dt); if (this.want > 0 && this.wait <= 0 && this.load <= 0 && this.left) this.shoot(l, out);
    // rounds on their way, and noises that take their time
    for (const s of this.shots) { s.t += dt; if (!s.done && s.t * SPEED >= s.hit.far) { s.done = true; this.burst(s); } } this.shots = this.shots.filter((s) => s.t < 0.6 && !(s.done && s.t * SPEED > s.hit.far + 30));
    for (const n of this.later) if ((n.t -= dt) <= 0) this.noise(n.name, n.a, n.p, n.o); this.later = this.later.filter((n) => n.t > 0); this.lit -= dt; this.burn -= dt;
  }
  shoot({ p, d }, out) {
    if (out || this.friend) { if (this.told !== (out ? 1 : 2) || this.quiet > 5) this.say(out ? 'Not while your commander is outside.' : 'Not with friends in the way.', 3); this.told = out ? 1 : 2; this.quiet = 0; this.want = 0; this.wait = 0.4; return; }
    if (this.scatter && (this.held || 0) < 0.45) { const t = this.scatter(p, d, this.hit.far); if (t > 0) { this.held = (this.held || 0) + 0.04; this.wait = 0.04; this.want = Math.max(this.want, 0.1); return; } } this.held = 0;      // scatter: the animals of the savannah leap out of the line of fire. That takes them a blink, and so long it waits
    const { T, fx } = this, S = T.S; this.told = 0; this.wait = PACE; this.quiet = 0; this.ran = 0; if (!--this.left) this.load = LOAD; this.lit = 0.05; this.noise('gun', 1, p); this.shots.push({ p, d, t: 0, hit: this.hit });
    // she rocks on her springs: 0.4 kg at 1,070 m/s and the gases behind it, twice over because it looks right
    const J = 1500, f = T.toBody(d), a = T.gun.yaw, r = [Math.sin(a) * AHEAD, HIGH - S.cg, RING + Math.cos(a) * AHEAD]; for (let i = 0; i < 3; i++) T.v[i] -= d[i] * J / S.mass; T.om[0] -= (r[1] * f[2] - r[2] * f[1]) * J / S.I[1]; T.om[1] -= (r[2] * f[0] - r[0] * f[2]) * J / S.I[2]; T.om[2] -= (r[0] * f[1] - r[1] * f[0]) * J / S.Iroll; T.still = false;
    const v = T.velAt([0, 0.8, 0]); for (let i = 0; i < 13; i++) { const k = 0.6 + 5.5 * Math.random() ** 2, s = 1.1 * Math.random(); fx.puff.add({ x: p[0] + d[0] * s, y: p[1] + d[1] * s, z: p[2] + d[2] * s, vx: v[0] + d[0] * k + R() * 1.6, vy: v[1] + d[1] * k + 0.25 + R() * 1.2, vz: v[2] + d[2] * k + R() * 1.6, sz: 0.16 + 0.2 * Math.random(), gr: 0.9 + 0.5 * Math.random(), life: 0.9 + 1.5 * Math.random(), r: 0.62, g: 0.60, b: 0.56, al: 0.20 }); }
    const y = this.w.height(p[0], p[2]), low = p[1] - y; if (low < 2.4 && this.w.waterY(p[0], p[2]) < y) for (let i = 0; i < 9; i++) { const b = i / 9 * 6.283 + Math.random(), k = 1.4 + 1.6 * Math.random(); fx.puff.add({ x: p[0] + 0.5 * Math.cos(b), y: y + 0.12, z: p[2] + 0.5 * Math.sin(b), vx: k * Math.cos(b), vy: 0.25, vz: k * Math.sin(b), sz: 0.22, gr: 0.9, life: 0.9 + Math.random(), r: 0.46, g: 0.30, b: 0.20, al: 0.13 * (1.2 - this.w.wet) }); }      // it kicks up what lies under the muzzle
  }
  /** What a round does where it lands: earth, water or splinters. */
  burst({ d, hit: { at: [x, y, z], what, tree, far } }) {
    if (what === 'air') return; if (what === 'beast') { this.burn = 0.05; this.spot = [x, y, z]; for (let i = 0; i < 40; i++) { const k = 2 + 6 * Math.random(); this.fx.clod.add(x, y, z, this.fx.T, (R() - d[0] * 0.6) * k, (R() + 0.4) * k, (R() - d[2] * 0.6) * k, 0.008 + 0.014 * Math.random(), 0.3, 1.2, 0.6, Math.random()); } return this.struck?.([x, y, z]); } this.landed?.(x, z); const { fx, w } = this, T = fx.T, wet = what === 'water', wood = what === 'tree'; this.burn = 0.05; this.spot = [x, y + (wood ? 0 : 0.15), z];
    if (!wood && !wet) w.crater(x, z, 0.55, 0.20); const y0 = wood ? y : Math.max(y, wet ? y : w.height(x, z));
    let n = [0, 1, 0]; if (wood) { const a = x - tree.x, b = z - tree.z, l = Math.hypot(a, b) || 1; n = [a / l, 0.25, b / l]; }
    for (let i = 0; i < (wet ? 150 : wood ? 60 : 110); i++) { const b = Math.random() * 6.283, c = (wet ? 0.35 : wood ? 0.9 : 0.75) * Math.sqrt(Math.random()), k = (wet ? 3 + 7.5 * Math.random() : wood ? 1.5 + 6 * Math.random() : 2 + 7.5 * Math.random()), q = Math.random(), s = [Math.sin(c) * Math.cos(b), Math.cos(c), Math.sin(c) * Math.sin(b)], D = wood ? [n[0] * s[1] + s[0], s[2] * 0.9 + 0.25, n[2] * s[1] + s[0] * -n[2] + s[2] * 0.4] : [s[0] - d[0] * 0.18, s[1], s[2] - d[2] * 0.18];
      fx.clod.add(x + R() * 0.3, y0 + 0.05 + (wood ? R() * 0.3 : 0), z + R() * 0.3, T, D[0] * k, D[1] * k, D[2] * k, q < 0.85 ? 0.010 + 0.022 * Math.random() : 0.03 + 0.05 * Math.random(), wet ? 1 : wood ? 0.62 : 0, wood ? 0.75 : 0.8 + 0.6 * Math.random(), wet ? 1.4 : 0.9, Math.random()); }
    for (let i = 0; i < 16; i++) { const b = Math.random() * 6.283, k = Math.random(), up = wet ? 1.5 + 4 * Math.random() : wood ? 0.3 + R() : 0.6 + 2.6 * Math.random(), o = wood ? 1.6 : wet ? 0.5 : 1.5; fx.puff.add({ x: x + 0.25 * Math.cos(b), y: y0 + 0.15 + 0.2 * k, z: z + 0.25 * Math.sin(b), vx: (wood ? n[0] * 1.4 : 0) + o * k * Math.cos(b), vy: up, vz: (wood ? n[2] * 1.4 : 0) + o * k * Math.sin(b), sz: 0.35 + 0.35 * k, gr: wet ? 0.9 : 1.2 + 0.6 * k, life: wet ? 0.8 + 0.5 * k : 1.3 + 1.6 * k, ...(wet ? { r: 0.80, g: 0.72, b: 0.62, al: 0.34 } : i < 6 ? { r: 0.42, g: 0.40, b: 0.38, al: 0.30 } : wood ? { r: 0.46, g: 0.36, b: 0.26, al: 0.30 } : { r: 0.30, g: 0.17, b: 0.10, al: 0.36 }) }); }
    this.later.push({ t: far / 343, name: wet ? 'splash' : 'shell', a: 1, p: [x, y, z], o: wood ? { wood: 1 } : {} });
  }
  /** Everything that is only light: called once a picture. */
  draw(cam) {
    const g = this.T?.gun; if (!g) return; const on = this.lit > 0; this.flash.visible = on; if (on) { const { p, d } = this.line(); this.flash.position.set(...p); this.flash.quaternion.setFromUnitVectors(Z, V(...d)); this.flash.rotateZ(Math.random() * 6); this.flash.scale.setScalar(0.8 + 0.5 * Math.random()); }
    this.spark.visible = this.burn > 0; if (this.burn > 0) { this.spark.position.set(...this.spot).add(V(0, 0, 0)); this.spark.position.lerp(cam.position, 0.02); this.spark.quaternion.copy(cam.quaternion); this.spark.scale.setScalar(0.8 + 0.6 * Math.random()); }
    this.trace.forEach((m, i) => { const s = this.shots[this.shots.length - 1 - i], a = s && Math.max(1, s.t * SPEED - 22), b = s && Math.min(s.hit.far, s.t * SPEED + 4); m.visible = !!s && b > a; if (!m.visible) return; const k = (a + b) / 2, c = [0, 1, 2].map((j) => s.p[j] + s.d[j] * k); m.position.set(...c); m.quaternion.setFromUnitVectors(Z, V(...s.d)); const r = Math.max(0.018, 0.0011 * cam.position.distanceTo(m.position)); m.scale.set(r, r, b - a); });
  }
  /** Where on the screen it would hit, -1 to 1, or null if that is out of the picture. */
  mark(cam) { if (!this.hit) return null; const v = V(...this.hit.at), far = v.distanceTo(cam.position); v.project(cam); return v.z > 1 || Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98 ? null : [v.x, v.y, far]; }
}
