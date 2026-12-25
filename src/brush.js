/* Bushes that give way. Clip one and its branches bend away from bull bar and flank, the closer the more, whip back when she is past and swing out. Drive into it and it goes over before her, scrapes along under her and comes up again behind, or, above a certain speed for its size, it breaks off, goes along on the bumper for a moment and stays lying where it is dropped. The thorns at the edge of the land bend but never break: they hold (hold() in road/plan.js).
 * Worked out only for the few within reach. Here, for each as a whole: how far it leans over and which way, an elastic rod that sways until it is still. In the shader, for each of its branches: out of the bodies that push (SHOVE), so that none runs through a door. All others cost nothing.
 * On the trail and in the yard it is the ferns and leaves beside the way, and none of it touches the way she drives there, to the last bit. On the savannah a bush costs her a little speed. */
import * as THREE from 'three';
import { clamp, lerp, smooth, PLAIN } from './world.js'; import { LEAF, TWIG } from './bits.js'; import { thicket } from './road/plan.js';
const SLOTS = 16, CARS = 2, MEN = 2, CELL = 4, list = (n, f) => Array.from({ length: n }, f), V3 = () => new THREE.Vector3(1e6, 0, 0);
/** What the shaders of all shrubs share. uBow, one for each that is moving: how far over it leans (radians, along x and z), how much it shakes, how flat it is pressed. uCar..: hers and the truck nearest to the camera, each as two boxes. uMan: people. uTouch: 0 as long as nothing on the trail or in the yard is touched. */
export const SHOVED = { uBow: { value: list(SLOTS, () => new THREE.Vector4(0, 0, 0, 1)) }, uCarP: { value: list(CARS, V3) }, uCarR: { value: list(CARS, () => new THREE.Matrix3()) }, uCarB: { value: list(2 * CARS, V3) }, uCarM: { value: list(2 * CARS, V3) }, uMan: { value: list(MEN, () => new THREE.Vector4(1e6, 0, 0, 0)) }, uTouch: { value: 0 } };
/** shove(place, foot of the plant): where that place goes. Beside her out to the side, before her on ahead, under her down; which of them, the foot decides, so that a plant moves as one. */
export const SHOVE = `
  uniform vec4 uBow[${SLOTS}], uMan[${MEN}]; uniform vec3 uCarP[${CARS}], uCarB[${2 * CARS}], uCarM[${2 * CARS}]; uniform mat3 uCarR[${CARS}]; uniform float uTouch;
  float shOut(float x){ return x < .3 ? .3*exp(x/.3-1.) : x; }                 // x: m outside of her skin, less than nothing inside of it. What is inside comes to lie close along it, what is near gives a little
  vec3 shove(vec3 P, vec3 foot){
    for (int i = 0; i < ${CARS}; i++) { vec3 r = foot-uCarP[i]; if (dot(r.xz, r.xz) > 42.) continue; vec3 m = (P-uCarP[i])*uCarR[i], g = r*uCarR[i], D = vec3(0.), b0 = uCarB[2*i], c0 = uCarM[2*i];
      float sd = g.x < 0. ? -1. : 1., en = g.z < c0.z ? -1. : 1., beside = smoothstep(b0.x-.40, b0.x-.05, abs(g.x)), under = smoothstep(b0.z+.10, b0.z-.60, abs(g.z-c0.z));
      for (int j = 0; j < 2; j++) { vec3 b = uCarB[2*i+j], q = m-uCarM[2*i+j], e = b-abs(q); float hi = smoothstep(-.12, .16, e.y), s = sd*q.x-b.x-.03, t = en*q.z-b.z-.03;
        D.x += sd*smoothstep(-.30, .30, e.z)*hi*(shOut(s)-s); D.z += en*smoothstep(-.30, .30, e.x)*hi*(shOut(t)-t); if (j == 0) { float u = -q.y-b.y; D.y -= smoothstep(-.20, .30, e.x)*smoothstep(-.30, .30, e.z)*smoothstep(-.10, .15, b.y-q.y)*(shOut(u)-u); } }
      P += uCarR[i]*mix(mix(vec3(0.,0.,D.z), vec3(0.,D.y,0.), under), vec3(D.x,0.,0.), beside); }
    for (int i = 0; i < ${MEN}; i++) { vec4 m = uMan[i]; vec2 d = P.xz-m.xz; float l = length(d); if (m.w > 0. && l < m.w+.3 && P.y < m.y+1.9) P.xz += d/max(l, .01)*(shOut(l-m.w)+m.w-l); }
    return P; }`;
/** For the shrubs of the savannah: o is a place of one, seen from its foot, h how high its crown is, w what acacia.js knows of the place (leaf or wood, sky, wind, tone). which: less than nothing, the number of its uBow; less than -99, that it has been torn out and lies there: which way in 64 steps, and how flat. */
export const BOW = `${SHOVE}
  vec3 bow(vec3 o, vec3 foot, float which, float h, vec4 w, float T){
    bool lies = which < -99.; vec4 b = vec4(0.,0.,0.,1.); if (lies) { float v = -which-100., a = floor(v)*.0981748; b = vec4(vec2(cos(a), sin(a))*1.36, 0., fract(v)); } else b = uBow[int(-which-.5)];
    float l = length(b.xy); if (l > .001) { vec2 d = b.xy/l; float a = l*(.72 + .28*clamp(o.y/h, 0., 1.2)), s = dot(o.xz, d), c = cos(a), n = sin(a), y = o.y*c-s*n; o.xz += d*(s*c+o.y*n-s); o.y = y; }
    o.y *= b.w; if (w.x > .5) o.y = max(o.y, .03+.12*w.w); o += b.z*w.z*vec3(sin(T*31.+o.y*9.+w.w*40.), .6*sin(T*37.+o.x*8.+w.w*25.), cos(T*29.+o.z*9.+w.w*33.))*.045; vec3 P = foot+o; return lies ? P : shove(P, foot); }`;

export class Brush {
  /** g: { world, jungle, dust, noise }. */
  constructor({ world, jungle, dust, noise }) {
    Object.assign(this, { world, jungle, dust, noise }); this.live = new Map(); this.torn = []; this.free = list(SLOTS, (_, i) => i); this.T = this.hush = 0; this.touch = 0; this.Q = {};
    if (PLAIN) { this.cells = new Map(); for (const b of jungle.grove.trees) if (b.kind === 3 && b.h < 3.4 && b.x > -4 && b.x < world.len && Math.abs(b.z) < 80) { const k = this.key(b.x, b.z); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(b); b.hedge = thicket(b.x, -b.z)[0] > 0.8; } }
  }
  key(x, z) { return Math.floor(x / CELL) * 4096 + Math.floor(z / CELL); }
  /** What it is that moves: a shrub of the savannah gets one of the places in uBow, a plant of the forest is turned as a whole. */
  hold(b) { let q = this.live.get(b); if (q) return q; const slot = PLAIN ? this.free.pop() : -1; if (slot === undefined) return null; q = { b, slot, h: b.h ?? b.k.h * b.sc, ax: 0, az: 0, vx: 0, vz: 0, rx: 0, rz: 0, tx: 0, tz: 0, go: 0, shake: 0, low: 1, held: 0, under: null, ago: 9 }; this.live.set(b, q); if (slot >= 0) { b.bow = -(slot + 1); this.jungle.grove.stale = true; } return q; }
  /** What stands about a place, as far as somebody of that size can reach. */
  *near(x, z, r) {
    if (PLAIN) { const a = Math.floor((x - r) / CELL), b = Math.floor((x + r) / CELL), c = Math.floor((z - r) / CELL), d = Math.floor((z + r) / CELL); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const L = this.cells.get(i * 4096 + j); if (L) yield* L; } return; }
    const q = this.world.locate(x, z, this.Q); if (q.far) return; const rows = this.jungle.rows, i = Math.floor(q.s / 10); for (let k = Math.max(0, i - 1); k <= Math.min(rows.length - 1, i + 1); k++) for (const p of rows[k].plants) if (Math.abs(p.x - x) < r + 1 && Math.abs(p.z - z) < r + 1 && p.k.h * p.sc > 0.25) yield p;
  }
  /** What a truck does to what stands about her. mine: whoever plays drives her, so what she runs into holds her. */
  truck(t, dt, mine) {
    const R = t.R; if (R[4] < 0.3) return; const [W, , , back, front] = t.S.boxes[0], l = Math.hypot(R[2], R[8]) || 1, fx = R[2] / l, fz = R[8] / l, v = t.v[0] * fx + t.v[2] * fz, sp = Math.hypot(t.v[0], t.v[2]), way = v < 0 ? -1 : 1; let drag = 0, at = null;
    for (const b of this.near(t.p[0], t.p[2], 5.5)) {
      if (b.lies || b.drag) continue; const dx = b.x - t.p[0], dz = b.z - t.p[2], f = dx * fx + dz * fz, q = dx * fz - dz * fx, H = b.h ?? b.k.h * b.sc, r = 0.80 * (b.w ?? b.k.r * b.sc), cq = clamp(q, -W, W), cf = clamp(f, back, front), d = Math.hypot(q - cq, f - cf); if (d > r + 0.12) continue; this.reach = 1; if (b.flat > 0.8) continue; const B = this.hold(b); if (!B) continue;
      if (d < 1e-3) {                                                       // its foot is between her front and her rear: it goes over before her, and stays down as long as she is above it
        const lead = v < 0 ? f - back : front - f; if (!B.under) { B.under = { way, sp }; if (PLAIN && !b.hedge && sp > lerp(10.5, 3.3, smooth(0.8, 2.1, H)) * (t.track ? 0.5 : 1) && Math.abs(q) < W + 0.02) { this.snap(B, t, v, mine); continue; } this.leaves(B, t, 6 + 10 * H, sp); this.say(B, 'rustle', 0.35 + 0.05 * sp); }
        const w = B.under.way, a = Math.min(Math.acos(clamp(0.30 / H, 0.12, 0.8)), Math.atan2(lead + 0.25, 0.62)); B.tx = fx * w * a; B.tz = fz * w * a; if (!PLAIN) b.flat = Math.max(b.flat || 0, 0.72 * smooth(0.2, 1.8, lead)); if (!b.hedge) drag += (380 + 620 * H * H) * smooth(0, 0.4, lead) * smooth(front - back + 0.2, front - back - 1.4, lead); at = [clamp(q, -0.6, 0.6), -0.35, clamp(f, back, front)];
      } else { const e = Math.max(0, r - d), nx = (q - cq) / d, nz = (f - cf) / d, a = clamp(e / (0.80 * H), 0, 0.85), u = 0.45 * a * smooth(0.3, 5, sp) * way, X = fz * nx + fx * nz, Z = -fx * nx + fz * nz; B.tx = X * a + fx * u; B.tz = Z * a + fz * u; if (e > 0.05) { if (!b.hedge) drag += 260 * H * e; at = [cq, 0, cf]; if (PLAIN && mine && sp > 1.5 && e > 0.35 && Math.abs(nx) > 0.6 && (this.rub = (this.rub || 0) + sp * dt) > 1.6) { this.rub = 0; t.mark([Math.sign(q) * W, clamp(0.85 * H, 0.5, 1.4) - t.S.cg + 0.1 * Math.random(), cf + (Math.random() - 0.5) * 0.5], 0, b.hedge ? 0.05 : 0.025); } } }
      const go = sp * smooth(0, 0.4, r - d + 0.12); B.held = 2; B.go = sp; B.shake = Math.max(B.shake, Math.min(1, 0.10 * go)); if (go > 0.8) { if (Math.random() < dt * 3.2 * go) this.leaves(B, t, 2 + (sp > 5), sp); this.say(B, 'rustle', clamp(0.16 + 0.07 * go, 0, 0.9)); }
    }
    if (mine && this.tug?.until > this.T) { drag += this.tug.f; at = this.tug.r; } if (drag && mine && PLAIN && sp > 0.4) { const n = Math.max(1, Math.ceil(dt * 240 - 0.05)), deep = t.wheel.reduce((s, w) => s + (w.contact ? w.soft : 0), 0) / 4, f = Math.min(9000, drag) * smooth(0.4, 4, sp) * (1 - smooth(0.02, 0.08, deep)) * n; (t.extra ||= []).push({ f: [-t.v[0] / sp * f, 0, -t.v[2] / sp * f], r: at }); }      // the physics take it in the first of the n steps of this picture. In glue and deep sand she has nothing to spare: there a bush does not count, or whoever steers badly stays in the black soil
  }
  /** Too much for it: it breaks off or comes out with its roots, and goes along on her bumper for a moment. */
  snap(B, t, v, mine) {
    const b = B.b, H = B.h, l = Math.hypot(t.R[2], t.R[8]) || 1; b.drag = B; B.home = [b.x, b.y, b.z]; B.time = 0; B.keep = 0.15 + 0.4 * Math.random(); B.by = t; B.off = clamp((b.x - t.p[0]) * t.R[8] / l - (b.z - t.p[2]) * t.R[2] / l, -0.8, 0.8); B.sx = t.v[0]; B.sz = t.v[2]; B.turn = (Math.random() - 0.5) * 1.4; this.torn.push(b); this.shadow(b, 0);
    this.leaves(B, t, 26 + 16 * H, Math.abs(v)); this.say(B, 'crack', clamp(0.10 + 0.10 * H, 0.1, 0.29), true); this.say(B, 'rustle', 0.8, true); if (mine) this.tug = { until: this.T + 0.12, f: 190 * H * H / 0.12, r: [B.off, -0.3, v < 0 ? t.S.boxes[0][3] : t.S.boxes[0][4]] };      // a knock of 190 N s for one a metre high, spread over a tenth of a second
    const y = this.world.height(b.x, b.z); for (let i = 0; i < 3; i++) this.dust.cloud.add(b.x + Math.random() - 0.5, y + 0.12, b.z + Math.random() - 0.5, 0.4 * t.v[0], 0.5, 0.4 * t.v[2], 0.22, 0.9, 2.2, 0.26, [0.42, 0.235, 0.135], [0.2, 0.1, 0.055], 0.8);
  }
  /** Leaves and twigs off it. */
  leaves(B, t, n, sp) { const b = B.b, H = B.h, r = 0.7 * (b.w ?? b.k.r * b.sc), y = b.y ?? this.world.height(b.x, b.z), R = () => Math.random() - 0.5; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = r * Math.sqrt(Math.random()), twig = PLAIN && Math.random() < 0.22, c = 0.7 + 0.7 * Math.random(); this.dust.bits.add(this.dust.T, b.x + Math.cos(a) * e, y + H * (0.45 + 0.5 * Math.random()), b.z + Math.sin(a) * e, 0.45 * t.v[0] + R() * (1 + 0.3 * sp), 0.4 + (0.5 + 0.16 * sp) * Math.random(), 0.45 * t.v[2] + R() * (1 + 0.3 * sp), twig ? 0.05 + 0.10 * Math.random() : PLAIN ? 0.020 + 0.030 * Math.random() : 0.03 + 0.05 * Math.random(), twig ? TWIG : LEAF, (twig ? [0.17, 0.125, 0.085] : PLAIN ? [0.115, 0.135, 0.045] : [0.046, 0.085, 0.020]).map((v) => v * c), 5); } }
  /** One sound at a time and place, or a drive along the thicket would be one long roar. */
  say(B, name, a, now) { if (!now && this.T < this.hush) return; if (!now) this.hush = this.T + 0.16 + 0.10 * Math.random(); this.noise(name, a, [B.b.x, (B.b.y ?? 0) + 0.6 * B.h, B.b.z]); }
  /** Somebody on foot: gently. */
  walker(p, dt) { const M = p.was ||= { x: p.x, z: p.z }, sp = Math.hypot(p.x - M.x, p.z - M.z) / dt; M.x = p.x; M.z = p.z; for (const b of this.near(p.x, p.z, 2.4)) { if (b.lies || b.drag || b.flat > 0.8) continue; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 0.01, r = 0.75 * (b.w ?? b.k.r * b.sc) + 0.2; if (d > r) continue; this.reach = 1; const B = this.hold(b); if (!B) continue; const a = clamp(0.30 * (r - d) / B.h, 0, 0.30); if (B.held < 2) { B.held = 1; B.tx = dx / d * a; B.tz = dz / d * a; } if (sp > 0.4 && sp < 8) { B.shake = Math.max(B.shake, 0.10 + 0.05 * sp); this.say(B, 'rustle', 0.10 + 0.05 * sp); } } }
  step(dt, trucks, feet, eye) {
    if (!(dt > 0)) return; this.T += dt; this.reach = 0; const seen = trucks.filter((t, i) => !i || Math.hypot(t.p[0] - eye.x, t.p[2] - eye.z) < 90); for (const t of seen) this.truck(t, dt, t === trucks[0]); for (const p of feet) this.walker(p, dt); this.touch = clamp(this.touch + (this.reach ? 6 : -1.2) * dt, 0, 1);
    for (const [b, B] of this.live) {
      if (b.drag) { this.along(b, B, dt); continue; }
      if (B.held) { const x = B.ax, z = B.az, k = 1 - Math.exp(-dt * Math.min(26, 5 + 5 * B.go)); B.ax += (B.tx - B.ax) * k; B.az += (B.tz - B.az) * k; B.vx = clamp((B.ax - x) / dt, -7, 7); B.vz = clamp((B.az - z) / dt, -7, 7); B.held = 0; B.ago = 0; if (B.under) { B.rx = B.tx * 0.34; B.rz = B.tz * 0.34; } }
      else { B.ago += dt; B.under = null; const w = 2 * Math.PI * 1.75 / Math.sqrt(B.h), n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { B.vx += (-w * w * (B.ax - B.rx) - 0.26 * w * B.vx) * h; B.vz += (-w * w * (B.az - B.rz) - 0.26 * w * B.vz) * h; B.ax += B.vx * h; B.az += B.vz * h; } B.shake = Math.max(B.shake, Math.min(0.6, 0.10 * Math.hypot(B.vx, B.vz))); const c = Math.exp(-dt / 24); B.rx *= c; B.rz *= c; }      // it comes up within a second and sways; the last third of the way takes it a minute
      B.shake *= Math.exp(-dt * 2.6); if (!B.held && B.ago > 0.5 && Math.hypot(B.ax, B.az) < 0.012 && Math.hypot(B.vx, B.vz) < 0.02 && B.shake < 0.02) this.rest(b, B); else if (!PLAIN) { const l = Math.hypot(B.ax, B.az), q = l > 1e-4 ? Math.tan(Math.min(l, 1.15)) / l : 0; b.bx = B.ax * q; b.bz = B.az * q; b.m = null; }
    }
  }
  /** A torn one: on her bumper first, then dragged, then it lies. */
  along(b, B, dt) {
    const t = B.by, l = Math.hypot(t.R[2], t.R[8]) || 1, fx = t.R[2] / l, fz = t.R[8] / l, v = t.v[0] * fx + t.v[2] * fz, way = v < 0 ? -1 : 1, edge = v < 0 ? -t.S.boxes[0][3] : t.S.boxes[0][4]; B.time += dt; if (B.time < B.keep && Math.abs(v) > 1.4) { const x = t.p[0] + fx * way * (edge + 0.12) + fz * B.off, z = t.p[2] + fz * way * (edge + 0.12) - fx * B.off, k = 1 - Math.exp(-dt * 14); b.x += (x - b.x) * k + t.v[0] * dt * (1 - k); b.z += (z - b.z) * k + t.v[2] * dt * (1 - k); B.sx = t.v[0]; B.sz = t.v[2]; B.tx = fx * way; B.tz = fz * way; } else { const s = Math.hypot(B.sx, B.sz), n = Math.max(0, s - 14 * dt) / (s || 1); B.sx *= n; B.sz *= n; b.x += B.sx * dt; b.z += B.sz * dt; }
    b.y = this.world.height(b.x, b.z); const a = Math.atan2(B.tz || fz, B.tx || fx) + B.turn * smooth(0, 0.8, B.time), lean = 1.36 * smooth(-0.05, 0.30, B.time), W = t.S.boxes[0][0], dx = b.x - t.p[0], dz = b.z - t.p[2], over = Math.abs(dx * fz - dz * fx) < W + 0.2 && Math.abs(dx * fx + dz * fz) < edge; B.ax = Math.cos(a) * lean; B.az = Math.sin(a) * lean; if (over) B.low = Math.max(0.34, B.low - 2.2 * dt); B.shake = Math.max(B.shake * Math.exp(-dt * 3), Math.min(1, 0.12 * Math.hypot(B.sx, B.sz))); if (Math.random() < dt * 1.2 * Math.hypot(B.sx, B.sz)) this.leaves(B, t, 1, 2); this.jungle.grove.stale = true;
    if (B.time > B.keep + 0.3 && Math.hypot(B.sx, B.sz) < 0.05 && !over) { b.drag = null; b.lies = true; b.bow = -(100 + (Math.round(a / 0.0981748) % 64 + 64) % 64 + 0.99 * clamp(B.low, 0.3, 0.99)); b.home = B.home; this.free.push(B.slot); this.live.delete(b); }
  }
  /** It stands still again. */
  rest(b, B) { this.live.delete(b); if (B.slot >= 0) { this.free.push(B.slot); b.bow = 0; this.jungle.grove.stale = true; } else { b.bx = b.bz = 0; b.m = null; } }
  /** The disc in the map of far shadows that belongs to it: gone while it lies. */
  shadow(b, on) { const g = this.jungle.grove, G = g.sunScene.children[0].geometry.attributes, [x, , z] = on ? b.home || [b.x, 0, b.z] : [b.x, 0, b.z]; for (let i = 0; i < G.a.count; i++) if (Math.abs(G.a.getX(i) - x) < 0.01 && Math.abs(G.a.getY(i) - z) < 0.01) { G.b.setZ(i, on ? 0.86 : 0); G.b.needsUpdate = true; g.last = new THREE.Vector3(); return; } }
  /** Before every picture: tells the shaders. */
  draw(trucks, feet, eye) {
    const U = SHOVED, [mine, ...rest] = trucks, near = [mine, ...rest.sort((a, b) => Math.hypot(a.p[0] - eye.x, a.p[2] - eye.z) - Math.hypot(b.p[0] - eye.x, b.p[2] - eye.z))]; for (let i = 0; i < CARS; i++) { const t = near[i]; if (!t) { U.uCarP.value[i].set(1e6, 0, 0); continue; } U.uCarP.value[i].set(...t.p); U.uCarR.value[i].set(...t.R); for (let j = 0; j < 2; j++) { const [a, b, c, d, e] = t.S.boxes[j]; U.uCarB.value[2 * i + j].set(a, (c - b) / 2, (e - d) / 2); U.uCarM.value[2 * i + j].set(0, (b + c) / 2, (d + e) / 2); } }
    for (let i = 0; i < MEN; i++) { const p = feet[i]; if (p) U.uMan.value[i].set(p.x, p.y ?? this.world.height(p.x, p.z), p.z, 0.26); else U.uMan.value[i].set(1e6, 0, 0, 0); } U.uTouch.value = this.touch; for (const B of this.live.values()) if (B.slot >= 0) U.uBow.value[B.slot].set(B.ax, B.az, B.shake, B.low);
  }
  /** Everything as it grew. */
  clear() { for (const b of this.torn) { b.home ||= b.drag.home; this.shadow(b, 1); [b.x, b.y, b.z] = b.home; b.drag = b.home = null; b.lies = false; } for (const b of [...this.torn, ...this.live.keys()]) { b.bow = b.bx = b.bz = 0; b.m = null; b.drag = null; } this.torn.length = 0; this.tug = null; this.live.clear(); this.free = list(SLOTS, (_, i) => i); this.touch = 0; if (PLAIN) this.jungle.grove.stale = true; else for (const r of this.jungle.rows) for (const p of r.plants) if (p.flat) { p.flat = 0; p.m = null; } }
}
