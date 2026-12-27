/* What has gone over the grass. In front of a bumper the blades lean over and go down, behind her they lie the way she went: flat where a wheel has been, less where only her belly brushed them. A third of it is up again within some seconds, the rest takes a minute, every blade at its own pace. Where wheels go again and again it stays down for good, and a spinning one tears it out.
 * A picture of 25 cm squares says for each: red, which way it was laid; green, how hard; blue, how worn it is (over a half: torn out); alpha, when that was, in steps of 0.4 s, 0 for never. The shader works out for itself how far a blade has come up since (LAID), so a square is written down once, and only the rows that have changed are sent to the graphics card.
 * What is under a truck just now, and right before her, the shader works out from where she stands: that has to follow her smoothly.
 * On the savannah the picture is as large as the land. On the trail and in the yard it is 128 m wide and goes round and round (wrap): a place and the one 128 m further on share a square, and what has got 58 m away is forgotten. */
import * as THREE from 'three'; import { sendRows } from './send.js';
import { clamp, smooth } from './world.js';
const CELL = 0.25, ROUND = 512, TICK = 0.4, OLD = 88, TAU = Math.PI * 2, BELLY = 150, SIDE = 90, FOOT = 170, WHEEL = 255;      // OLD: s after which nothing of it is left to be seen, but before the clock has come round once (102 s)
/** How far it has come up again after a s, 0 to 1. The same as in LAID. */
export const risen = (a) => 0.32 * smooth(0.3, 9, a) + 0.68 * clamp((a - 5) / 61, 0, 1) ** 1.35;
export const MOVERS = 3;
/** For the vertex shader of whatever grows: svLaid(place, height, two dice, out how much is torn out) gives the way it lies and how flat, 0 to 1. After that svUnder says how much of the light is left there under a truck. */
export const LAID = `
  uniform highp sampler2D uPress; uniform vec4 uPressBox, uBody[${2 * MOVERS}]; uniform ivec3 uPressN;      // uPressBox: where the picture begins, squares to a metre, the time in steps. uPressN: how many squares it has, and how many trucks are near. uBody, two for each of those: her middle, the sine and cosine of the way she goes; half her width, how far it is to her front edge and to her rear one, half her track
  float svUnder = 1.;
  vec3 svLaid(vec2 p, float H, vec2 r, out float gone){
    vec2 dir = vec2(1.,0.); float f = 0.; gone = 0.; ivec2 k = ivec2(floor((p-uPressBox.xy)*uPressBox.z));
    float belly = clamp(1.12-.42/max(H, .1), .22, .93);                        // her belly hangs 30 to 50 cm over the ground: what is shorter than that is hardly touched
    if (uPressN.x < 0) k &= ${ROUND - 1}; if (k.x >= 0 && k.y >= 0 && k.x < abs(uPressN.y) && k.y < abs(uPressN.x)) { vec4 m = texelFetch(uPress, k.yx, 0); if (m.a + m.b > 0.) { float a = m.r*6.28319, t = m.a > 0. ? mod(uPressBox.w - m.a*255. + 1., 255.)*${TICK}*mix(.77, 1.5, r.x)*(m.g < .95 ? 1.25 : 1.) : 1e3, worn = min(1., m.b*2.); dir = vec2(cos(a), sin(a));
      f = (m.g > .95 ? 1. : m.g*1.7*belly)*(1. - .32*smoothstep(.3, 9., t) - .68*pow(clamp((t-5.)/61., 0., 1.), 1.35)); f = max(min(f, 1.), worn*step(r.y, .15+worn)*.96); gone = clamp(m.b*2.-1., 0., 1.); } }
    for (int i = 0; i < uPressN.z; i++) { vec4 b = uBody[2*i], s = uBody[2*i+1]; vec2 o = p-b.xy; if (abs(o.x)+abs(o.y) > 7.) continue; float l = dot(o, b.zw), q = o.x*b.w-o.y*b.z, w = abs(q), on = smoothstep(-s.z-.5, -s.z, l);      // l: how far before her middle, q: to her left
      vec2 e = vec2(w-s.x, max(l-s.y, -s.z-l)); svUnder *= mix(.20, 1., smoothstep(-.45, .55, length(max(e, 0.))+min(max(e.x, e.y), 0.))); float ahead = l-s.y, down = smoothstep(.62, -1.25, ahead), in_ = smoothstep(s.x+.12, s.x-.12, w), wheel = smoothstep(.27, .10, abs(w-s.w)*(s.x > 1. ? .55 : 1.))*smoothstep(.55, .05, ahead+.85), bow = smoothstep(s.x+.55, s.x, w)*(1.-in_)*smoothstep(.5, -.7, ahead);
      float g = on*max(max(in_*down*belly, wheel), bow*.42*belly); if (g > f) { f = g; dir = normalize(b.zw + vec2(b.w,-b.z)*sign(q)*(bow*1.3 + .25*in_*(1.-down))); } }
    return vec3(dir, f); }`;

export class Press {
  /** U: the uniforms of the grass. box: x0, z0, x1, z1, the land that the picture shows; without it the picture goes round. */
  constructor(U, box) {
    const [x0, z0, x1, z1] = box || [0, 0, ROUND * CELL, ROUND * CELL]; this.wrap = !box; this.x0 = x0; this.z0 = z0; const n = this.n = Math.round((z1 - z0) / CELL), m = this.m = Math.round((x1 - x0) / CELL); this.D = new Uint8Array(n * m * 4); this.T = 0; this.rows = new Map(); this.late = []; this.mem = new Map(); this.news = new Set(); this.used = new Set();      // used: the rows in which anything has been written since everything stood
    const t = this.tex = new THREE.DataTexture(this.D, n, m); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.U = U; U.uPress.value = t; U.uPressBox.value.set(x0, z0, 1 / CELL, 0); U.uPressN.value.set(box ? n : -n, box ? m : -m, 0);
  }
  get stamp() { return Math.floor(this.T / TICK) % 255 + 1; }
  /** One square, i along x and j along z: laid towards the angle a, so hard, and worn by so much more. */
  put(i, j, a, hard, wear = 0) {
    if (this.wrap) { i &= ROUND - 1; j &= ROUND - 1; } if (i < 0 || j < 0 || i >= this.m || j >= this.n) return; const D = this.D, k = (i * this.n + j) * 4, now = this.stamp, was = D[k + 3], age = was ? ((now - was + 255) % 255) * TICK : 1e3, left = D[k + 1] * (1 - risen(age)); if (was === now && D[k + 1] >= hard && !wear) return;
    if (hard >= left - 1 || age > 6) { D[k] = ((a / TAU % 1 + 1) % 1) * 255.99; D[k + 1] = hard; D[k + 3] = now; } else if (!wear) return; if (wear) D[k + 2] = Math.min(255, D[k + 2] + wear); const r = this.rows.get(i); if (!r) { this.rows.set(i, [j, j]); this.used.add(i); } else { if (j < r[0]) r[0] = j; if (j > r[1]) r[1] = j; }
  }
  /** What a truck covers, wherever she has got to since the last picture. */
  truck(t, dt) {
    const key = t.uid ??= Math.random(), M = this.mem.get(key) || this.mem.set(key, { p: [1e9, 0], w: t.wheel.map(() => null), way: 1, since: -99 }).get(key), R = t.R, x = t.p[0], z = t.p[2], far = Math.hypot(x - M.p[0], z - M.p[1]); if (far < 0.015 && this.T - M.since < 25 && !t.wheel.some((W) => W.slip > 0.8)) return; M.since = this.T;      // whoever stands still goes on holding it down
    const S = t.S, [W, , , back, front] = S.boxes[0], l = Math.hypot(R[2], R[8]) || 1, fx = R[2] / l, fz = R[8] / l, go = t.v[0] * fx + t.v[2] * fz; if (Math.abs(go) > 0.25) M.way = Math.sign(go); M.p = [x, z]; const a = Math.atan2(fz * M.way, fx * M.way), high = t.p[1] - S.cg - t.w.height(x, z) > 0.45, C = (v, o) => Math.floor((v - o) / CELL), r = Math.max(front, -back) + 0.5;
    if (!high) for (let i = C(x - r, this.x0), i1 = C(x + r, this.x0); i <= i1; i++) for (let j = C(z - r, this.z0), j1 = C(z + r, this.z0); j <= j1; j++) { const u = this.x0 + (i + 0.5) * CELL - x, v = this.z0 + (j + 0.5) * CELL - z, f = u * fx + v * fz, q = u * fz - v * fx, w = Math.abs(q); if (f < back + 0.1 || f > front - 0.1 || w > W + 0.30) continue; if (w < W) this.put(i, j, a, BELLY); else this.put(i, j, a - Math.sign(q) * M.way * 0.9, SIDE); }
    t.wheel.forEach((w, i) => { const c = w.c; if (!w.contact) { M.w[i] = null; return; } const was = M.w[i], n = was ? Math.min(12, Math.ceil(Math.hypot(c[0] - was[0], c[2] - was[1]) / 0.16)) : 0, tear = w.slip > 1 ? 330 * dt * smooth(1, 9, w.slip) : 0, wide = t.track ? 0.24 : 0.11;
      for (let k = 0; k <= n; k++) { const e = n ? k / n : 1, px = was ? was[0] + (c[0] - was[0]) * e : c[0], pz = was ? was[1] + (c[2] - was[1]) * e : c[2]; for (const o of [-wide, 0, wide]) { const ci = C(px + fz * o, this.x0), cj = C(pz - fx * o, this.z0); this.put(ci, cj, a, WHEEL, this.first(ci, cj) + (k === n && !o ? tear : 0)); } } M.w[i] = [c[0], c[2]]; });
  }
  /** Each time a wheel comes by it wears a little. Her second axle does not count, it follows within a second or two. */
  first(i, j) { if (this.wrap) { i &= ROUND - 1; j &= ROUND - 1; } if (i < 0 || j < 0 || i >= this.m || j >= this.n) return 0; const k = (i * this.n + j) * 4, D = this.D; if (D[k + 1] === WHEEL && D[k + 3] && ((this.stamp - D[k + 3] + 255) % 255) * TICK < 4) return 0; return D[k + 2] < 118 ? 21 : 0; }
  /** Somebody on foot. */
  walker(p) { const key = p, M = this.mem.get(key) || this.mem.set(key, { p: [p.x, p.z] }).get(key), dx = p.x - M.p[0], dz = p.z - M.p[1], l = Math.hypot(dx, dz); if (l < 0.22) return; M.p = [p.x, p.z]; if (l < 2) this.put(Math.floor((p.x - this.x0) / CELL), Math.floor((p.z - this.z0) / CELL), Math.atan2(dz, dx), FOOT); }
  /** Before every picture. trucks: all of them, walkers: whoever is on foot, eye: the camera. The nearest three that are not parked are worked out in the shader as well. */
  update(dt, trucks, walkers, eye) {
    this.T += dt; const U = this.U, B = U.uBody.value, near = trucks.filter((t) => !t.still || t === trucks[0]).map((t) => [Math.hypot(t.p[0] - eye.x, t.p[2] - eye.z), t]).filter((q) => q[0] < 80).sort((a, b) => a[0] - b[0]);
    let i = 0; for (const [, t] of near) { if (i === MOVERS) break; if (t.R[4] < 0.3 || t.p[1] - t.S.cg - t.w.height(t.p[0], t.p[2]) > 0.45) continue; const way = this.mem.get(t.uid)?.way || 1, [W, , , back, front] = t.S.boxes[0], l = Math.hypot(t.R[2], t.R[8]) || 1; B[2 * i].set(t.p[0], t.p[2], t.R[2] / l * way, t.R[8] / l * way); B[2 * i + 1].set(W, way > 0 ? front : -back, way > 0 ? -back : front, t.S.track / 2); i++; } U.uPressN.value.z = i;
    if (dt > 0) { for (const t of trucks) if (!this.wrap || Math.hypot(t.p[0] - trucks[0].p[0], t.p[2] - trucks[0].p[2]) < 56) this.truck(t, dt); for (const p of walkers) this.walker(p); } U.uPressBox.value.w = (this.T / TICK) % 255;
    const at = trucks[0].p, far = (q) => Math.hypot(q[4] - at[0], q[5] - at[2]) > 58; while (this.late.length && this.T - this.late[0][0] > OLD) this.forget(this.late.shift()); if (this.wrap && this.T > (this.next || 0)) { this.next = this.T + 1; const L = this.late; this.late = L.filter((q) => !far(q)); if (this.late.length < L.length) for (const q of L) if (far(q)) this.forget(q, true); }      // what stands again is forgotten, before the clock comes round and it would lie down afresh
    for (const [i, [a, b]] of this.rows) { this.send(i); this.late.push([this.T, i, a, b, at[0], at[2]]); } this.rows.clear(); sendRows([[this.tex, this.news]]); this.news.clear();
  }
  /** One row of what was written down once. What somebody has gone over since stays. worn: with all that was worn. */
  forget([t, i, a, b], worn) { const D = this.D, now = this.stamp, since = this.T - t - 2 * TICK; let any = false; for (let j = a, k = (i * this.n + a) * 4; j <= b; j++, k += 4) if (D[k + 3] && ((now - D[k + 3] + 255) % 255) * TICK > since) { D[k + 1] = D[k + 3] = 0; if (worn) D[k + 2] = 0; any = true; } if (any) this.send(i); }
  send(i) { this.sent = (this.sent || 0) + 1; this.news.add(i); }
  /** Everything stands again. Only the rows in which something had been laid go to the graphics card: the whole picture is 17 megabytes, and the first picture of a drive would have to wait for it. */
  clear() { const w = this.n * 4; for (const i of this.used) { this.D.fill(0, i * w, (i + 1) * w); this.news.add(i); } this.used.clear(); this.rows.clear(); this.late.length = 0; this.mem.clear(); }
}
