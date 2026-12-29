/* Snow in the air, after photographs of trucks in snow: no balls and no smoke, but a thin veil of the finest grains. The wheels throw it up, the air stops it after a metre or two, and then it hangs, drifts with the wind and sinks slowly. Behind the tail of a truck the air turns in on itself and draws it up as high as the roof. With the sun behind it, it lights up. In deep snow the front wheels plough a wave of it out to the sides. The coarse lumps fly below all that (dust.js, bits.js).
 * It works like the sand (sand.js), from which it has its picture of folds and streaks: every handful is written down once, and the graphics card works out where it is. */
import * as THREE from 'three'; import { clamp, lerp, smooth, noise } from './world.js'; import { LIE } from './jungle.js';
const MOST = 1400;
export class Powder {
  /** air: the light in the air (fx.js). sun: where it stands. picture: that of the sand. */
  constructor(scene, air, sun, picture) {
    this.i = this.sent = 0; this.end = -1; this.acc = new Map(); const A = this.A = new Float32Array(MOST * 12).fill(-99), b = this.b = new THREE.InstancedInterleavedBuffer(A, 12).setUsage(THREE.DynamicDrawUsage), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); ['a', 'b', 'c'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = MOST;
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: picture }, T: { value: 0 }, sun, beam: { value: new THREE.Color() }, wind: { value: new THREE.Vector3() }, near: { value: 1 }, ...air },
      vertexShader: `attribute vec4 a, b, c; uniform float T, near; uniform vec3 wind; varying vec2 vU, vS; varying vec4 vI; varying vec3 vP; varying float vF;
        void main(){                                                           // thrown from a.xyz at the time a.w with the speed b.xyz. b.w: how large. c: chance, how long it lasts, how high the ground is there, how dense
          float t = T-a.w, u = t/c.y; if (t < 0. || u > 1.) { gl_Position = vec4(0.,0.,2.,1.); return; } float k = 1.5+1.7*fract(c.x*5.), e = exp(-k*t); vec3 g = vec3(0., .22+.40*fract(c.x*11.), 0.), air_ = wind*(.55+.6*c.x);      // k: how soon the air has stopped it. g: how fast it sinks
          vec3 v = (b.xyz-air_+g)*e+air_-g, p = a.xyz+(b.xyz-air_+g)*(1.-e)/k+(air_-g)*t; p.xz += .16*t*vec2(sin(t*2.1+c.x*40.), cos(t*1.7+c.x*70.)); p.y = max(p.y, c.z+.05);
          float z = b.w+(.70+1.45*c.x)*(1.-exp(-1.7*t)); vec4 q = viewMatrix*vec4(p,1.); vec3 w = mat3(viewMatrix)*v; vec2 m = w.xy-q.xy/q.z*w.z, d; float l = length(m), D = -q.z, turn = c.x*6.283+t*(c.x-.5)*1.3; d = normalize(mix(vec2(cos(turn),sin(turn)), l > .01 ? m/l : vec2(1.,0.), smoothstep(.6,3.,l)));
          vec2 o = d*position.x*z*(1.25+.05*min(l,8.))+vec2(-d.y,d.x)*position.y*z*.92; q.xy += o; vP = p+(vec4(o,0.,0.)*viewMatrix).xyz; float n = floor(c.x*3.99); vU = (position.xy*.98+.5+vec2(mod(n,2.),floor(n*.5)))*.5; vS = position.xy*2.;
          vI = vec4(u, c.w*smoothstep(1.2,mix(1.8,5.5,near),D)*smoothstep(.0,.10,u), o.y/z*2., vP.y-c.z); vF = D; gl_Position = projectionMatrix*q; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 fogC, sun, beam; uniform float fogD; varying vec2 vU, vS; varying vec4 vI; varying vec3 vP; varying float vF; uniform highp sampler2DShadow sm; uniform mat4 sM; uniform vec3 L, S;
        void main(){ vec3 k = texture2D(t, vU).rgb; float u = vI.x, r = dot(vS,vS); if (r > 1.) discard; float soft = smoothstep(1.,.25,r), th = clamp(k.r*.86+.03-.30*u, 0., 1.), wisp = mix(.50, 1., smoothstep(.30,.75,k.g))*mix(.74, 1.18, k.b), al = vI.y*soft*th*wisp*pow(1.-u,1.3)*smoothstep(.0,.22,vI.w); if (al < .006) discard;      // thin everywhere, thicker in its folds, and frayed along its way
          vec3 s = (sM*vec4(vP+(k.gbr-.5)*vec3(.9,.4,.9),1.)).xyz; float shade = all(lessThan(abs(s-.5), vec3(.5))) ? texture(sm, s-vec3(0.,0.,.002)) : 1., f = max(dot(normalize(vP-cameraPosition), sun), 0.);
          vec3 c = vec3(.80,.835,.885)*(L*mix(.80,1.,k.g)+beam*shade*(.150+.040*vI.z+.05*k.g+.42*pow(f,7.)*(1.-.6*al))); gl_FragColor = vec4(mix(fogC, c, exp(-fogD*fogD*vF*vF)), min(al, .82)); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; scene.add(this.mesh);
  }
  add(T, x, y, z, vx, vy, vz, size, life, ground, dense) { this.i = (this.i + MOST - 1) % MOST; this.A.set([x, y, z, T, vx, vy, vz, size, Math.random(), life, ground, dense], this.i * 12); this.end = Math.max(this.end, T + life); }
  /** What a truck raises in dt seconds at the time T. Off ice there comes only a breath of rime. */
  truck(t, dt, T, wet = 0) {
    const fwd = [t.R[2], t.R[5], t.R[8]], left = [t.R[0], t.R[3], t.R[6]], R = () => Math.random() - 0.5, key = t.uid ??= Math.random(), n = this.acc.get(key) || this.acc.set(key, [0, 0, 0, 0, 0]).get(key), v = Math.hypot(t.v[0], t.v[2]), dry = 1 - 0.7 * wet; let on = 0, floor = 0;
    t.wheel.forEach((W, i) => {
      const g = W.g; const ice = g.glass > 0.5 ? 0.22 : 1; if (!W.contact || W.wade > 0.02 || !((g.white || 0) > 0.45 || LIE.x > 0.45 || ice < 1) || g.on || g.deck) return; const rear = i > 1, tread = Math.abs(W.om) * 0.405, spin = Math.abs(W.spin || 0), s = Math.sign(W.om) || 1, c = W.c, y = g.h ?? c[1] - 0.4, deep = smooth(0.01, 0.10, W.sink || 0); if (rear) { on += 0.5 * ice; floor += y / 2; }
      const cs = Math.cos(W.steer || 0) * s, sn = Math.sin(W.steer || 0) * s, h = [0, 1, 2].map((d) => fwd[d] * cs + left[d] * sn), fly = 9 * (1 - Math.exp(-tread / 9)), much = (0.75 * smooth(0.8, 6, spin) + 0.45 * smooth(2.5, 12, v)) * smooth(1.2, 6, tread) * (0.45 + 0.75 * deep) * dry * ice;
      // off the tread: up behind the wheel, and at once slower than she
      n[i] += (rear ? 160 : 80) * much * dt; while (n[i] > 1) { n[i]--; const q = Math.random() * dt, a = 0.25 + 0.75 * Math.random(), f = fly * (0.22 + 0.42 * Math.random()), out = R() * 0.26 + (rear ? 0 : W.side * 0.20 * Math.random()), V = [0, 1, 2].map((d) => f * ((d === 1 ? Math.sin(a) : 0) - Math.cos(a) * h[d] + out * left[d]) + 0.92 * t.v[d]);
        this.add(T - q, c[0] - h[0] * 0.22 + left[0] * R() * 0.24, y + 0.05 + 0.22 * Math.random(), c[2] - h[2] * 0.22 + left[2] * R() * 0.24, V[0], V[1], V[2], 0.13 + 0.20 * Math.random(), 0.55 + 0.75 * Math.random() + 0.25 * much, y, (0.52 + 0.46 * Math.random()) * lerp(0.7, 1.2, Math.min(1, much)) * (ice < 1 ? 0.45 : 1)); }
      // in deep snow a front wheel ploughs it out to its side
      if (!rear && deep > 0.25 && v > 2.5 && Math.random() < dt * 34 * deep * smooth(2.5, 8, v)) { const e = 0.5 + 0.8 * Math.random(); this.add(T, c[0] + h[0] * 0.20 + left[0] * W.side * 0.14, y + 0.08, c[2] + h[2] * 0.20 + left[2] * W.side * 0.14, 0.80 * t.v[0] + left[0] * W.side * e * (0.8 + 0.22 * v), 0.6 + 0.16 * v * Math.random(), 0.80 * t.v[2] + left[2] * W.side * e * (0.8 + 0.22 * v), 0.20 + 0.18 * Math.random(), 0.7 + 0.5 * Math.random(), y, 0.55 + 0.35 * Math.random()); }
    });
    // behind the tail the air is drawn along and turns upwards: what the wheels have raised goes with it, up to the roof
    if (on > 0 && v > 3) { n[4] += dt * on * (10 + 50 * smooth(4, 13, v)) * dry; while (n[4] > 1) { n[4]--; const q = Math.random() * dt, a = 1.7 * R(), k = 0.45 + 0.25 * Math.random(), tail = (t.S.boxes?.[0]?.[3] ?? -2.2) - 0.15 - 0.5 * Math.random(), low = 0.15 + 0.75 * Math.random() ** 1.5, w = noise((T - q) * 1.9, 7.7);
      this.add(T - q, t.p[0] + fwd[0] * tail + left[0] * a, floor + low, t.p[2] + fwd[2] * tail + left[2] * a, k * t.v[0] - 0.5 * a * left[0] + R(), 0.6 + (0.12 + 0.06 * w) * v * (0.5 + Math.random()), k * t.v[2] - 0.5 * a * left[2] + R(), 0.38 + 0.34 * Math.random(), 1.3 + 1.3 * Math.random(), floor, (0.34 + 0.30 * Math.random()) * (0.75 + 0.5 * w)); } }
  }
  /** Down from a jump, or a lump that has fallen: out on all sides. hard: 0 to 1. */
  burst(T, x, y, z, vx, vz, hard) { const n = Math.round(7 + 15 * hard); for (let j = 0; j < n; j++) { const e = (j + Math.random()) / n * 6.283, f = (1.0 + 3.4 * hard) * (0.4 + 0.8 * Math.random()); this.add(T, x + Math.cos(e) * 0.2, y + 0.08, z + Math.sin(e) * 0.2, 0.55 * vx + Math.cos(e) * f, 0.5 + 2.0 * hard * Math.random(), 0.55 * vz + Math.sin(e) * f, 0.22 + 0.22 * hard, 0.8 + 1.1 * hard * Math.random() + 0.3, y, 0.35 + 0.40 * hard * Math.random()); } }
  /** near: 1 while the camera follows her from behind: then none of it comes too close to the eye. */
  update(T, sun, wx, wz, near) {
    const u = this.m.uniforms, { i, sent: j, b } = this; u.T.value = T; u.near.value = near; u.wind.value.set(wx, 0, wz); u.beam.value.copy(sun.color).multiplyScalar(sun.intensity);
    if (i !== j) { if (i < j) b.addUpdateRange(i * 12, (j - i) * 12); else { b.addUpdateRange(0, j * 12); b.addUpdateRange(i * 12, (MOST - i) * 12); } b.needsUpdate = true; this.sent = i; } this.mesh.visible = T < this.end;
  }
  clear() { this.A.fill(-99); this.end = -1; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, MOST * 12); this.b.needsUpdate = true; this.sent = this.i; }
}
void clamp;
