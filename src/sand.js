/* Sand off a spinning wheel. It is no spray: it comes away as a dense curtain, as opaque as the ground it was, with dark folds where it shades itself; then it frays into fine streaks, and what is left drops out of the air (after photographs of wheels in sand).
 * Every handful is written down once, with where it leaves the tyre and how fast. The graphics card works out its flight, turns it into the way it flies, and lets it dissolve: a picture of folds and streaks, of which less and less stands above a rising level. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise } from './world.js'; import { canvas } from './defender.js'; import { shallows, over } from './shallows.js'; import { ready, job } from './ahead.js';
const MOST = 1400;
/** Four handfuls of it. Red: how thick, green: its folds, blue: grains drawn out to streaks along the way it flies (x). */
const picture = () => canvas(1024, 1024, (x, w) => {
  const im = x.createImageData(w, w), D = im.data, H = w / 2, fold = (a, b) => 0.55 * noise(a, b) + 0.30 * noise(a * 2.3 + 9, b * 2.3) + 0.15 * noise(a * 5.1, b * 5.1 + 4);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const n = (i >= H) + 2 * (j >= H), u = (i % H) / H * 2 - 1, v = (j % H) / H * 2 - 1, z = 31 * n, f = fold(u * 2.2 + z, v * 2.7), e = Math.hypot(u * (u > 0 ? 1.05 : 0.92), v * (1.12 + 0.25 * u)), g = noise(u * 9 + z, v * 34) * 0.30 + noise(u * 24 + z, v * 80 + 3) * 0.36 + noise(u * 76, v * 127 + z) * 0.46;
    D.set([255 * clamp(1.12 - e * 1.22 + 0.62 * f + 0.20 * noise(u * 11 + z, v * 13), 0, 1), 255 * clamp(0.5 + 0.95 * f, 0, 1), 255 * clamp(0.5 + 0.8 * g, 0, 1), 255], (j * w + i) * 4);
  } x.putImageData(im, 0, 0);
}, false);
export const curtains = job('sand', picture);
export class Sand {
  /** air: the light in the air (fx.js). sun: where it stands. */
  constructor(scene, air, sun) {
    this.i = this.sent = 0; this.end = -1; this.acc = new Map(); const A = this.A = new Float32Array(MOST * 12).fill(-99), b = this.b = new THREE.InstancedInterleavedBuffer(A, 12).setUsage(THREE.DynamicDrawUsage), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); ['a', 'b', 'c'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = MOST;
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: ready('sand', picture) }, T: { value: 0 }, sun, beam: { value: new THREE.Color() }, body: { value: new THREE.Vector3(0.350, 0.238, 0.142) }, damp: { value: 0 }, ...air },
      vertexShader: `attribute vec4 a, b, c; uniform float T; uniform vec3 sun; varying vec2 vU, vS; varying vec4 vI; varying vec3 vP; varying float vF;
        void main(){                                                           // thrown from a.xyz at the time a.w with the speed b.xyz. b.w: how large. c: chance, how long it lasts, how high the ground is there, how dense
          float t = T-a.w, u = t/c.y; if (t < 0. || u > 1.) { gl_Position = vec4(0.,0.,2.,1.); return; } float k = .55+.9*c.x, e = exp(-k*t); vec3 g = vec3(0.,9.81/k,0.), v = (b.xyz+g)*e-g, p = a.xyz+(b.xyz+g)*(1.-e)/k-g*t; p.y = max(p.y, c.z+.02);
          float z = b.w*(1.+.35*c.x)+t*(.55+.75*fract(c.x*7.)); vec4 q = viewMatrix*vec4(p,1.); vec3 w = mat3(viewMatrix)*v; vec2 m = w.xy-q.xy/q.z*w.z, d; float l = length(m), D = -q.z; d = l > .3 ? m/l : vec2(.6,.8);
          vec2 o = d*position.x*z*(1.12+.085*l)+vec2(-d.y,d.x)*position.y*z*.86; q.xy += o; vP = p+(vec4(o,0.,0.)*viewMatrix).xyz; float n = floor(c.x*3.99); vU = (position.xy*.98+.5+vec2(mod(n,2.),floor(n*.5)))*.5; vS = position.xy*2.;
          vI = vec4(u, c.w*smoothstep(.7,1.9,D), o.y/z*2., vP.y-c.z); vF = D; gl_Position = projectionMatrix*q; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 fogC, sun, beam, body; uniform float fogD, damp; varying vec2 vU, vS; varying vec4 vI; varying vec3 vP; varying float vF; uniform highp sampler2DShadow sm; uniform mat4 sM; uniform vec3 L, S;
        void main(){ vec3 k = texture2D(t, vU).rgb; float u = vI.x, lev = mix(.06, 1.02, pow(u,1.15)), al = smoothstep(lev, lev+mix(.30,.55,u), k.r*mix(1., .45+1.0*k.b, .22+.78*smoothstep(.05,.5,u)))*vI.y*(1.-u*u*u)*smoothstep(-.02,.10,vI.w); if (al < .012) discard;      // it dissolves from its edges, and into streaks
          vec3 s = (sM*vec4(vP+(k.gbr-.5)*vec3(1.3,.5,1.3),1.)).xyz; float shade = all(lessThan(abs(s-.5), vec3(.5))) ? texture(sm, s-vec3(0.,0.,.002)) : 1., thin = 1.-smoothstep(.15,.75,k.r-lev), f = max(dot(normalize(vP-cameraPosition), sun), 0.);
          float fold = smoothstep(.20,.80, k.g+.20*vI.z+.10*k.b), dark = mix(mix(.26,.55,u), 1., fold);      // where it shades itself. The place its shadow is looked up at wanders: the cloud is deep, and no shadow has a sharp edge in it
          vec3 c = body*(1.-.45*damp)*(.70+.56*k.b)*(L*mix(.26,.72,fold)+beam*shade*(.012+.125*dark*(.62+.38*vI.z)+thin*.12*pow(f,4.))); gl_FragColor = vec4(mix(fogC, c, exp(-fogD*fogD*vF*vF)), al); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; scene.add(this.mesh);
  }
  /** From the end of the row to its beginning: what has just left the tyre is drawn first, and what already comes towards the eye over it. */
  add(T, x, y, z, vx, vy, vz, size, life, ground, dense) { this.i = (this.i + MOST - 1) % MOST; this.A.set([x, y, z, T, vx, vy, vz, size, Math.random(), life, ground, dense], this.i * 12); this.end = Math.max(this.end, T + life); }
  /** What the wheels of a truck throw in dt seconds at the time T, where they stand in sand. */
  truck(t, dt, T, damp = 0) {
    const fwd = [t.R[2], t.R[5], t.R[8]], left = [t.R[0], t.R[3], t.R[6]], R = () => Math.random() - 0.5, key = t.uid ??= Math.random(), n = this.acc.get(key) || this.acc.set(key, [0, 0, 0, 0]).get(key);
    t.wheel.forEach((W, i) => {
      if (!W.contact || !(W.g.sand > 0.5)) return; const wet = shallows(t.w, W).wet; if (wet > 0.6) return; const tread = Math.abs(W.om) * 0.405, spin = Math.abs(W.spin || 0), v = Math.hypot(t.v[0], t.v[2]), s = Math.sign(W.om) || 1, much = (smooth(0.8, 5, spin) + 0.34 * smooth(3, 12, v)) * smooth(1.5, 7, tread) * (1 - 0.6 * damp) * (1 - 0.9 * (W.g.damp || 0)) * (1 - smooth(0, 0.6, wet)) * (1 - over(t.w, W.c[0], W.c[2], t.v[0], t.v[2])); if (much < 0.02) return;      // over: a curtain of it would go on with her over the water
      const fly = 15 * (1 - Math.exp(-tread / 15)), cs = Math.cos(W.steer || 0) * s, sn = Math.sin(W.steer || 0) * s, h = [0, 1, 2].map((d) => fwd[d] * cs + left[d] * sn), c = W.c, y = W.g.h ?? c[1] - 0.4; n[i] += (i < 2 ? 110 : 230) * much * dt;
      while (n[i] > 1) { n[i]--; const q = Math.random() * dt, front = i < 2, low = Math.random() < (front ? 0.8 : 0.38), w = noise((T - q) * 2.3, i * 17.3), a = low ? 0.10 + 0.22 * Math.random() : front ? 0.10 + 0.12 * Math.random() : 0.28 + 0.30 * (0.5 + w) + 0.26 * Math.random(), f = fly * (low ? 0.22 + 0.30 * Math.random() : 0.42 + 0.46 * Math.random()) * (front ? 0.55 : 1), side = (R() + R()) * 0.24 + 0.16 * noise((T - q) * 1.7, i * 9.1 + 4), sa = Math.sin(a), ca = Math.cos(a);      // low: the heavy part, which only slides away behind the wheel and stays there as a heap
        const V = [0, 1, 2].map((d) => f * ((d === 1 ? sa : 0) - ca * h[d] + side * left[d]) + t.v[d]); this.add(T - q, c[0] - h[0] * (0.16 + 0.12 * Math.random()) + left[0] * R() * 0.24, y + 0.03 + 0.10 * Math.random(), c[2] - h[2] * (0.16 + 0.12 * Math.random()) + left[2] * R() * 0.24, V[0], V[1], V[2], low ? 0.26 + 0.18 * Math.random() : 0.20 + 0.22 * Math.random(), low ? 0.45 + 0.30 * Math.random() : 0.62 + 0.06 * f + 0.40 * Math.random(), y, lerp(0.72, 1, Math.min(1, much))); }
    });
  }
  update(T, sun, damp) {
    const u = this.m.uniforms, { i, sent: j, b } = this; u.T.value = T; u.damp.value = damp; u.beam.value.copy(sun.color).multiplyScalar(sun.intensity);
    if (i !== j) { if (i < j) b.addUpdateRange(i * 12, (j - i) * 12); else { b.addUpdateRange(0, j * 12); b.addUpdateRange(i * 12, (MOST - i) * 12); } b.needsUpdate = true; this.sent = i; } this.mesh.visible = T < this.end;
  }
  clear() { this.A.fill(-99); this.end = -1; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, MOST * 12); this.b.needsUpdate = true; this.sent = this.i; }
}
