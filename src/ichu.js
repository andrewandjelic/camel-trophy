/* What grows high up in the Andes: bunch grass, in tufts half a metre wide and a metre apart, gold on pale gravel, and flat gold pads near the pass. It takes the place of the forest (jungle.js) and answers to the same names. How thickly it stands is written down in the grid (andes.js), sizes after slides of the event: 0.45 to 0.7 m wide, 0.4 to 0.6 m high.
 * Every tuft is one record; those that are in the picture are gathered cell by cell into three lists, each drawn in one call: with sixty blades close by, with a dozen broad ones further off, and as a little dome beyond that. From there on they are dots that puna.js paints. */
import * as THREE from 'three'; import { Timber } from './timber.js'; import { sendRows } from './send.js'; import { clamp, lerp, smooth, noise, rng, HALF } from './world.js'; import { SIZE, country, slope, beyond } from './andes.js'; import { NOW } from './grade.js'; import { MOVERS } from './press.js'; const FLAT = new THREE.DataTexture(new Uint8Array(4), 1, 1); FLAT.needsUpdate = true;      // the map of what has been pressed down (press.js): tufts keep that themselves, so here it is empty
const CELL = 8, X0 = -64, X1 = SIZE.len + 72, Z0 = -152, Z1 = 152, NX = Math.ceil((X1 - X0) / CELL), NZ = Math.ceil((Z1 - Z0) / CELL), REACH = [15, 52, 132], MOST = [1300, 6500, 16000], W = 12, VIEW = new THREE.Frustum(), MAT = new THREE.Matrix4(), BALL = new THREE.Sphere(), E = new THREE.Vector3();      // REACH: up to how many metres each shape is drawn. W: numbers of a tuft: place, turn; radius, height, tone, chance; slope of the ground, how flat it has been pressed, whether it is a pad

/** A tuft of n blades, 1 wide and 1 high: thin ones stand in the middle, those round them bend over until their tips touch the ground. */
function tuft(n, broad, steps) {
  const R = rng(7), P = [], N = [], T = [], I = []; for (let i = 0; i < n; i++) {
    const k = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + 0.7 * R(), c = Math.cos(a), s = Math.sin(a), out = lerp(0.10, 1.0, k ** 1.15) * lerp(0.82, 1.12, R()), up = Math.sqrt(Math.max(0.03, 1 - (0.96 * k) ** 2)) * lerp(0.78, 1.15, R()), b = broad * lerp(0.7, 1.25, R()), tone = R(), foot = 0.16 * k * lerp(0.6, 1.2, R()), base = P.length / 3;
    for (let j = 0; j <= steps; j++) { const t = j / steps, r = foot + (out - foot) * (0.35 * t + 0.65 * t * t), y = up * (1.85 * t - 0.85 * t * t) * (1 - 0.0 * t), w = b * (1 - t ** 1.6) + 0.004, l = 1 / Math.hypot(c * k + 0.001, 1, s * k); for (const e of j < steps ? [-1, 1] : [0]) { P.push(c * r - s * w * e, y, s * r + c * w * e); N.push(c * (0.35 + k) * l, 0.75, s * (0.35 + k) * l); T.push(t, tone); } }
    for (let j = 0; j < steps; j++) { const q = base + 2 * j; if (j < steps - 1) I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); else I.push(q, q + 1, q + 2); }
  } return { P, N, T, I };
}
/** From fifty metres on: a dome of six sides, ragged at the top. */
function dome() { const P = [], N = [], T = [], I = [], R = rng(3); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = (i + 0.5 * j) / 6 * 6.2832, r = [0.72, 0.86][j] * lerp(0.85, 1.15, R()), y = [0, 0.52][j]; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a) * 0.8, 0.55, Math.sin(a) * 0.8); T.push([0.05, 0.62][j], R()); } P.push(0, 0.98, 0); N.push(0, 1, 0); T.push(0.95, 0.5); for (let i = 0; i < 6; i++) { const b = (i + 1) % 6; I.push(i, b, 6 + i, 6 + i, b, 6 + b, 6 + i, 6 + b, 12); } return { P, N, T, I }; }

export class Ichu {
  constructor(world, soil) {
    this.w = world; this.soil = soil; this.group = new THREE.Group(); this.kinds = []; this.trees = []; this.ferns = []; this.rows = [{ plants: [] }]; this.grove = { trees: [], casters: [], stale: false }; this.rocks = { list: [] }; this.timber = new Timber(this); this.time = 0; this.gust = 0.4; this.sow(); this.U = { uPress: { value: FLAT }, uPressBox: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, uPressN: { value: new THREE.Vector3() }, uBody: { value: Array.from({ length: 2 * MOVERS }, () => new THREE.Vector4(1e6, 0, 0, 1)) }, uTime: { value: 0 }, uGust: { value: 0.4 }, uSunXZ: { value: new THREE.Vector3(1, 0, 0) } }; this.lists = [];
    for (const [i, g] of [tuft(96, 0.015, 3), tuft(36, 0.050, 2), dome()].entries()) this.lists.push(this.list(i, g)); this.shade = this.spots(); this.pressed = new Map();
  }
  /** Lays them all out, cell by cell, the same every time. */
  sow() {
    const w = this.w, R = rng(1994), cells = this.cells = Array.from({ length: NX * NZ }, () => []), H = (x, z) => w.height(x, z);
    for (let x = X0; x < X1; x += 0.92) for (let z = Z0; z < Z1; z += 0.92) {
      const px = x + 0.85 * R(), pz = z + 0.85 * R(), r1 = R(), r2 = R(), r3 = R(), r4 = R(), s = px, d = -pz, inside = s > 0.6 && s < SIZE.len - 0.6 && Math.abs(d) < HALF - 0.6; let thick;
      if (inside) thick = w.bil(w.grass, s, d) / 255; else { const e = 1.5, gx = (slope(s + e, d) - slope(s - e, d)) / (2 * e), gd = (slope(s, d + e) - slope(s, d - e)) / (2 * e), st = Math.hypot(gx, gd); thick = clamp(0.60 + 0.6 * noise(s / 4.1, d / 4.1) + 0.35 * noise(s / 13, d / 13 + 40), 0, 1) * smooth(0.68, 0.50, st) * smooth(54, 46, slope(s, d) + 3 * noise(s / 6.1 + 9, d / 6.1)); }
      if (r1 > 0.92 * thick || (!inside && (beyond(s, d)?.e ?? 9) < 3.6)) continue; const y = H(px, pz), e = 0.35, sx = clamp((H(px + e, pz) - H(px - e, pz)) / (2 * e), -1, 1), sz = clamp((H(px, pz + e) - H(px, pz - e)) / (2 * e), -1, 1), big = lerp(0.42, 1.18, r2 ** 1.1) * lerp(0.8, 1, thick), pad = y > 44 && r4 < smooth(44, 53, y) ? 1 : 0, a = r3 * 6.2832; cells[Math.floor((px - X0) / CELL) * NZ + Math.floor((pz - Z0) / CELL)].push([px, y, pz, a, pad ? 0.20 + 0.10 * r2 : 0.33 * big, pad ? 0.09 + 0.06 * r2 : 0.50 * big, r4, r2, sx, sz, 0, pad]);
    }
    let n = 0; for (const c of cells) n += c.length; const A = this.all = new Float32Array(n * W); this.from = new Int32Array(cells.length + 1); this.mid = new Float32Array(cells.length); let k = 0; cells.forEach((c, i) => { this.from[i] = k; let y = 0; for (const t of c) { A.set(t, k * W); y += t[1]; k++; } this.mid[i] = c.length ? y / c.length : 0; }); this.from[cells.length] = k; this.cells = null;
  }
  /** One of the three shapes, as a list that is filled anew whenever one looks somewhere else. */
  list(i, { P, N, T, I }) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('blade', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); const b = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST[i] * W), W); b.setUsage(THREE.DynamicDrawUsage); for (const [n, o] of [['tA', 0], ['tB', 4], ['tC', 8]]) g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, o)); g.instanceCount = 0;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.U, { uUnder: this.soil.U.uTruck });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 blade; attribute vec4 tA, tB, tC; uniform float uTime, uGust; uniform vec4 uUnder[5]; varying vec4 vB; varying float vPad;`).replace('#include <beginnormal_vertex>', `float cy = cos(tA.w), sy = sin(tA.w); vec3 objectNormal = vec3(normal.x*cy-normal.z*sy, normal.y, normal.x*sy+normal.z*cy);`).replace('#include <begin_vertex>', `
        vec3 q = position; float flat_ = tC.z, near = 1.; for (int k = 0; k < 5; k++) { vec2 a = tA.xz-uUnder[k].xy, c = abs(vec2(a.x*uUnder[k].w-a.y*uUnder[k].z, dot(a, uUnder[k].zw))); flat_ = max(flat_, .72*(1.-smoothstep(0., .35, length(max(c-vec2(.80,2.10), 0.))))); }      // under a truck it is bent down
        q.xz *= tB.x*(1.+.45*flat_); q.y *= tB.y*(1.-.78*flat_); vec3 transformed = vec3(q.x*cy-q.z*sy, q.y, q.x*sy+q.z*cy); transformed.y += dot(transformed.xz, tC.xy)*.92;
        { float w = uGust*(.5+.5*sin(uTime*1.7+tA.x*.21+tA.z*.13))*blade.x*blade.x*(1.-flat_)*(1.-tC.w); transformed.x += w*tB.y*(.16+.10*sin(uTime*6.1+tA.x*3.7+blade.y*9.)); transformed.z -= w*tB.y*(.10+.07*sin(uTime*5.3+tA.z*4.1+blade.y*7.)); }
        transformed += tA.xyz-vec3(0.,.02,0.); vB = vec4(blade, tB.zw); vPad = tC.w;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vB; varying float vPad;').replace('#include <map_fragment>', `
        { float t = vB.x; vec3 foot = vec3(.075,.046,.020), mid = vec3(.300,.196,.074), tip = vec3(.600,.440,.205); mid = mix(mid, vec3(.200,.172,.078), .45*smoothstep(.70,.98,vB.z)); tip = mix(tip, vec3(.480,.405,.190), .45*smoothstep(.70,.98,vB.z)); tip = mix(tip, vec3(.560,.470,.320), .6*smoothstep(.30,.0,vB.z)); vec3 c = mix(mix(foot, mid, smoothstep(.0,.42,t)), tip, smoothstep(.35,1.,t)); c *= .74+.50*vB.y; c = mix(c, vec3(.500,.350,.110)*(.7+.5*vB.y), vPad*.8); diffuseColor.rgb = c*mix(.90,1.12,vB.w); }`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= .42+.58*smoothstep(0.,.6,vB.x); reflectedLight.directDiffuse *= .50+.62*smoothstep(0.,.7,vB.x);'); };
    m.customProgramCacheKey = () => 'ichu'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = i < 2; this.group.add(o); return { o, g, b, n: 0 };
  }
  /** Their shadows: a soft dark spot on the ground beside each of them, away from the sun, as long as it stands low. */
  spots() {
    const L = [0, 1].map((i) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3)); g.setIndex([0, 2, 1, 1, 2, 3]); for (const n of ['tA', 'tB', 'tC']) g.setAttribute(n, this.lists[i].g.attributes[n]); g.instanceCount = 0;
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: { uSunXZ: this.U.uSunXZ, uDeep: { value: 0.5 } },
        vertexShader: 'attribute vec4 tA, tB, tC; uniform vec3 uSunXZ; varying vec2 v; varying float vK; void main(){ v = position.xz; float r = tB.x*1.12, l = tB.y*uSunXZ.z*(1.-.7*tC.z); vec2 u = -uSunXZ.xy, w = vec2(-u.y,u.x), p = u*(position.x*(r+.5*l)+.5*l) + w*position.z*r; vec3 q = tA.xyz + vec3(p.x, dot(p, tC.xy)+.015, p.y); vec4 e = viewMatrix*vec4(q,1.); vK = 1.-smoothstep(34., 56., length(e.xyz)); gl_Position = projectionMatrix*e; }',
        fragmentShader: 'varying vec2 v; varying float vK; uniform float uDeep; void main(){ float a = smoothstep(1., .35, length(v))*uDeep*vK; gl_FragColor = vec4(vec3(1.-a), 1.); }' }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 7; this.group.add(o); return { g, m }; }); return L;
  }
  async load(renderer) { this.r = renderer; this.soil.grass(this); }
  /** The ground asks for the hidden share of itself under a sward; tufts hide next to nothing (plain.js). */
  onGround(s) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat svHid = 0.; void svStand(float g){}'); }
  again() {}
  update(cam, s, dt, gust, at, shade, sight, more) {
    this.time += dt; this.gust = gust; this.U.uTime.value = this.time % 6283; this.U.uGust.value = 0.25 + 0.9 * gust; E.setFromMatrixPosition(cam.matrixWorld); MAT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const el = cam.matrixWorld.elements, turned = !this.was || Math.hypot(E.x - this.was[0], E.z - this.was[1]) > 1.2 || Math.abs(E.y - this.was[2]) > 1.2 || el[8] * this.was[3] + el[9] * this.was[4] + el[10] * this.was[5] < 0.9992 || this.was[6] !== NOW.n || this.was[7] !== cam.fov;
    if (more?.sun) { const q = more.sun.position, t = more.sun.target.position, x = q.x - t.x, y = q.y - t.y, z = q.z - t.z, l = Math.hypot(x, z) || 1; this.U.uSunXZ.value.set(x / l, z / l, clamp(l / Math.max(y, 0.05 * l), 0, 4)); const deep = clamp((more.sun.intensity || 0) / 9, 0, 1) * 0.62; for (const q of this.shade) q.m.uniforms.uDeep.value = deep; }
    this.rise(dt); if (!turned && !this.stir) return; this.stir = false; this.was = [E.x, E.z, E.y, el[8], el[9], el[10], NOW.n, cam.fov]; this.gather(cam);
  }
  /** Which cells are in the picture, a little beyond its edges, and in which shape. */
  gather(cam) {
    const k = NOW.plants ?? 1, zoom = clamp(0.466 / Math.tan(cam.fov * Math.PI / 360), 1, 2.5), reach = REACH.map((v) => v * k * zoom), n = [0, 0, 0], A = this.all; VIEW.setFromProjectionMatrix(MAT); const far = reach[2] + CELL, i0 = Math.max(0, Math.floor((E.x - far - X0) / CELL)), i1 = Math.min(NX - 1, Math.floor((E.x + far - X0) / CELL)), j0 = Math.max(0, Math.floor((E.z - far - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((E.z + far - Z0) / CELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = i * NZ + j, a = this.from[c], b = this.from[c + 1]; if (a === b) continue; const x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL, e = Math.hypot(x - E.x, this.mid[c] - E.y, z - E.z); if (e > far) continue; BALL.center.set(x, this.mid[c], z); BALL.radius = 9; if (e > 14 && !VIEW.intersectsSphere(BALL)) continue; const q = e < reach[0] ? 0 : e < reach[1] ? 1 : 2, L = this.lists[q], m = Math.min(b - a, MOST[q] - n[q]); if (m <= 0) continue; L.b.array.set(A.subarray(a * W, (a + m) * W), n[q] * W); n[q] += m; }
    this.lists.forEach((L, q) => { L.g.instanceCount = L.n = n[q]; L.b.clearUpdateRanges(); L.b.addUpdateRange(0, n[q] * W); L.b.needsUpdate = true; }); this.shade.forEach((q, i) => { q.g.instanceCount = n[i]; });
  }
  /** A wheel at x, z has gone over them: they lie down, and stand up again within a minute. */
  press(x, z, r) {
    const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); for (let a = Math.floor((x - r - X0) / CELL); a <= Math.floor((x + r - X0) / CELL); a++) for (let b = Math.floor((z - r - Z0) / CELL); b <= Math.floor((z + r - Z0) / CELL); b++) { if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const c = a * NZ + b; for (let k = this.from[c]; k < this.from[c + 1]; k++) { const q = k * W; if (Math.hypot(this.all[q] - x, this.all[q + 2] - z) < r + 0.5 * this.all[q + 4] && this.all[q + 10] < 0.8) { this.all[q + 10] = 0.85; this.pressed.set(k, 0.85); this.stir = true; } } } void i; void j;
  }
  rise(dt) { if (!this.pressed.size || !(dt > 0)) return; this.wait = (this.wait || 0) + dt; if (this.wait < 0.5) return; for (const [k, v] of this.pressed) { const n = v - this.wait / 60; if (n <= 0.02) { this.pressed.delete(k); this.all[k * W + 10] = 0; } else { this.pressed.set(k, n); this.all[k * W + 10] = n; } } this.wait = 0; this.stir = true; }
  clear() { for (const k of this.pressed.keys()) this.all[k * W + 10] = 0; this.pressed.clear(); this.stir = true; }
  around() {} posts() { return []; }
  puffs(ear) { const g = this.gust, t = this.time; return [-25, 0, 25].map((a, i) => clamp(g * (0.75 + 0.45 * Math.sin(t * 0.37 + i * 1.9 + 0.02 * ((ear?.x || 0) + a)) + 0.25 * Math.sin(t * 1.13 + i)), 0, 1)); }
}
void sendRows; void country;
