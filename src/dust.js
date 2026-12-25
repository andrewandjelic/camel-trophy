/* Dust. On dry ground every wheel raises it: low and thick right behind the tyre, then wider and thinner while the wind carries it off, and golden when the sun stands behind it.
 * Each puff is written down once. From then on the graphics card works out where it is, how large it has grown and how much of it is left. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from './world.js'; import { canvas, SOIL } from './defender.js'; import { Sand } from './sand.js';
const MOST = 2048;      // in the air at once: hers, two more trucks' and what the herds raise
/** What the dust of each kind of ground looks like (linear), how much of it a wheel raises, and how long it hangs: the powder of the road, baked earth, dry black clay, river sand, rock. ASSUMED, by eye from films of rallies there. */
export const KINDS = { road: [[0.62, 0.38, 0.235], 1, 1], earth: [[0.58, 0.39, 0.255], 0.42, 0.9], black: [[0.36, 0.315, 0.27], 0.62, 1], sand: [[0.50, 0.375, 0.245], 0.90, 0.80], rock: [[0.50, 0.43, 0.36], 0.05, 0.5] };
/** What flies in lumps off the tyres: dry, and soaked (linear). */
const LUMPS = { road: [[0.26, 0.125, 0.070], [0.075, 0.034, 0.018]], earth: [[0.21, 0.11, 0.062], [0.066, 0.034, 0.020]], black: [[0.085, 0.072, 0.063], [0.030, 0.0265, 0.0225]], sand: [[0.46, 0.33, 0.215], [0.17, 0.125, 0.085]], rock: [[0.2, 0.15, 0.11], [0.08, 0.06, 0.05]] };
export const lump = (g, wet) => { const [a, b] = LUMPS[kindOf(g)]; return a.map((v, i) => lerp(v, b[i], wet)); };
/** Which one a wheel stands on. */
export const kindOf = (g) => (g.rock > 0.5 ? 'rock' : g.sand > 0.5 ? 'sand' : g.black > 0.5 ? 'black' : g.road > 0.4 ? 'road' : 'earth');

export class Dust {
  /** air: the light the other puffs live in (fx.js). sun: where it stands. */
  constructor(scene, world, air, sun) {
    SOIL[0].value.set(0.120, 0.078, 0.050); SOIL[1].value.set(0.330, 0.245, 0.170);      // here the mud is grey-brown, and dries pale
    this.w = world; this.T = 0; this.i = this.sent = 0; this.end = -1; this.acc = new Map(); this.wind = [1.5, 0.7]; const A = this.A = new Float32Array(MOST * 16).fill(-99), b = this.b = new THREE.InstancedInterleavedBuffer(A, 16).setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); ['a', 'b', 'c', 'd'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = MOST;
    const tex = canvas(128, 128, (x, w) => { const im = x.createImageData(w, w), P = (u, v, n) => { const f = (a, c) => noise(a, c), s = u / w, t = v / w, e = (i, j) => f((s + i) * n + 7 * n, (t + j) * n); return lerp(lerp(e(0, 0), e(-1, 0), s), lerp(e(0, -1), e(-1, -1), s), t); }; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const v = P(i, j, 4) * 0.55 + P(i, j, 9) * 0.30 + P(i, j, 20) * 0.15; im.data.set([clamp(128 + 150 * v, 0, 255), 0, 0, 255], (j * w + i) * 4); } x.putImageData(im, 0, 0); }, false); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, T: { value: 0 }, wind: { value: new THREE.Vector2() }, sun, beam: { value: new THREE.Color() }, near: { value: 0 }, ...air },
      vertexShader: `attribute vec4 a, b, c, d; uniform float T, near; uniform vec2 wind; uniform vec3 sun, L, beam; varying vec2 vQ; varying vec3 vC, vS; varying vec4 vI; varying float vF;
        void main(){                                                           // raised at a.xyz at the time a.w, with the speed b.xyz and the size b.w. c: its colour, how thick. d: how high the ground is there, chance, how long it lasts, how large it gets
          float t = T-a.w; if (t < 0. || t > d.z) { gl_Position = vec4(0.,0.,2.,1.); return; } float k = 1.9, e = exp(-k*t), u = t/d.z, z = b.w + d.w*(1.-exp(-1.1*t)) + .30*t;
          vec3 p = a.xyz + b.xyz*(1.-e)/k + vec3(wind.x,0.,wind.y)*(t-(1.-e)/k); p.y = max(p.y + .22*t, d.x + z*.30); vec4 q = viewMatrix*vec4(p,1.); float D = -q.z, s = sin(d.y*6.28+t*(d.y-.5)*.8), o = cos(d.y*6.28+t*(d.y-.5)*.8);
          float al = c.a*smoothstep(0.,.10,t)*pow(1.-u,1.6)*mix(1., b.w/z, .62)*smoothstep(z*.55, z*1.7+1.6, D); al *= 1.-near*(1.-smoothstep(4.5,11.,D)); if (al < .004) { gl_Position = vec4(0.,0.,2.,1.); return; }      // a cloud right in front of the camera would shut out the view. near: the camera follows her, and looks through it all the time
          vQ = position.xy*2.; q.xy += position.xy*z; vec3 w = p + (vec4(position.xy*z,0.,0.)*viewMatrix).xyz; vI = vec4(w.y-d.x, al, d.y*17.+position.x*z*.10, d.y*31.+position.y*z*.10+t*.05); vS = mat3(viewMatrix)*sun; vF = D;
          float f = max(dot(normalize(p-cameraPosition), sun), 0.); vC = c.rgb; vI.x = max(vI.x, 0.); vC *= L*1.05 + beam*(.17 + .55*pow(f,5.)); gl_Position = projectionMatrix*q; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 fogC; uniform float fogD; varying vec2 vQ; varying vec3 vC, vS; varying vec4 vI; varying float vF;
        void main(){ float r = dot(vQ,vQ); if (r > 1.) discard; float n = texture2D(t, vI.zw).r*.62 + texture2D(t, vI.zw*2.7+.3).r*.38, h = sqrt(1.-r), al = vI.y*clamp(pow(1.-r,1.35)*(.42+2.6*(n-.36)), 0., 1.)*smoothstep(0.,.55,vI.x+.03); if (al < .004) discard;      // where it meets the ground it thins out: no edge
          vec3 q = vC*(.80+.34*dot(normalize(vec3(vQ,h+.35)), vS)+.45*(n-.5)); gl_FragColor = vec4(mix(fogC, q, exp(-fogD*fogD*vF*vF)), al); }` });
    this.m = m; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; scene.add(this.mesh); this.sand = new Sand(scene, air, sun);
  }
  add(x, y, z, vx, vy, vz, size, col, thick, ground, life, grow) { this.A.set([x, y, z, this.T, vx, vy, vz, size, col[0], col[1], col[2], thick, ground, Math.random(), life, grow], this.i * 16); this.i = (this.i + 1) % MOST; this.end = Math.max(this.end, this.T + life); }
  /** What the wheels of a truck raise in dt seconds. dry: 1 after weeks without rain, 0 when all is wet. */
  truck(t, dt, dry, rain = 0) {
    if (t.dust > 0) t.dust = Math.max(0, t.dust - dt * (0.02 * rain + 0.25 * Math.min(1, t.depth || 0)));      // rain washes it off, and a ford
    this.sand.truck(t, dt, this.T, 1 - dry); if (dry < 0.05) return; const v = Math.hypot(t.v[0], t.v[2]), R = () => Math.random() - 0.5, back = [t.R[2], t.R[5], t.R[8]];
    t.dust = clamp((t.dust || 0) + dt * dry * smooth(2, 14, v) * 0.010 * KINDS[kindOf(t.wheel[2].g)][1], 0, 0.95);      // it settles on her as well: after a mile one no longer sees what colour she is
    t.wheel.forEach((W, i) => {
      if (!W.contact || W.wade > 0.02) return; const g = W.g, spin = Math.abs(W.spin || 0), [col, much, hang] = KINDS[kindOf(g)], rear = i > 1, go = v + 0.55 * spin, k = dry * (1 - (g.damp || 0)) * (kindOf(g) === 'black' ? 1 - smooth(0.02, 0.25, this.w.soaked || 0) : 1) * much * smooth(1.6, 11, go) * (rear ? 1 : 0.55); if (k < 0.02) return;
      const key = t.uid ??= Math.random(), n = this.acc.get(key) || this.acc.set(key, [0, 0, 0, 0]).get(key); n[i] += dt * (3 + Math.min(16, go) * 0.95) * (rear ? 1 : 0.45); if (n[i] < 1) return; n[i] -= 1; if (n[i] > 1) n[i] = 0;
      const s = Math.sign(W.om) || 1, f = Math.min(3.4, 0.10 * v + 0.35 * spin), c = W.c; this.add(c[0] - back[0] * 0.30 * s + R() * 0.2, c[1] - 0.18, c[2] - back[2] * 0.30 * s + R() * 0.2, t.v[0] * 0.34 - back[0] * f * s + R() * 1.1, 0.35 + 0.10 * Math.min(12, go) * Math.random() + 0.10 * spin, t.v[2] * 0.34 - back[2] * f * s + R() * 1.1, 0.65 + 0.45 * Math.random(), col, clamp(0.20 + 0.55 * k, 0, 0.8), g.h ?? c[1] - 0.4, (2.4 + 4.2 * k * Math.random() + 1.6 * k) * hang, (1.2 + 3.4 * k) * (0.6 + 0.8 * Math.random()));
    });
  }
  /** near: 1 while the camera follows her from behind. gust: how hard the wind blows. */
  update(dt, sun, near, gust) {
    this.T += dt; const u = this.m.uniforms, { i, sent: j, b } = this; u.T.value = this.T; u.wind.value.set(this.wind[0] * (0.5 + 1.4 * gust), this.wind[1] * (0.5 + 1.4 * gust)); u.beam.value.copy(sun.color).multiplyScalar(sun.intensity * this.cloud()); u.near.value += (near - u.near.value) * Math.min(1, dt * 3);
    if (i !== j) { if (i > j) b.addUpdateRange(j * 16, (i - j) * 16); else { b.addUpdateRange(j * 16, (MOST - j) * 16); b.addUpdateRange(0, i * 16); } b.needsUpdate = true; this.sent = i; } this.mesh.visible = this.T < this.end; this.sand.update(this.T, sun, 1 - (this.dry ?? 1));
  }
  cloud() { return 1; }
  clear() { this.sand.clear(); this.A.fill(-99); this.end = -1; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, MOST * 16); this.b.needsUpdate = true; this.sent = this.i; }      // all of it by name: single puffs that are added before the next picture would otherwise go alone
}
