/* Small things that fly: clods and grit off a tyre, torn blades of grass, leaves and twigs off a bush. Each is written down once, with where it starts, how fast, and when it will strike the ground; the graphics card works out the rest and draws all of them with one call. They lie where they fell for a while, then they are gone. */
import * as THREE from 'three';
const MOST = 2000, FALL = [[9.81, 0.30], [4.0, 2.6], [3.0, 2.6], [8.0, 1.0]];      // FALL: for each sort how hard it is pulled down, m/s², and how much the air holds it: a leaf sails, a clod does not
export const CLOD = 0, BLADE = 1, LEAF = 2, TWIG = 3;
export class Bits {
  /** air: the light in the air (fx.js). sun: where it stands. height: how high the ground is at x, z. leaves: how much of the sun the forest keeps off. */
  constructor(scene, air, sun, height, leaves = 0) {
    this.height = height; this.leaves = leaves; this.i = this.sent = 0; this.end = -1; const A = this.A = new Float32Array(MOST * 16).fill(-99), b = this.b = new THREE.InstancedInterleavedBuffer(A, 16).setUsage(THREE.DynamicDrawUsage), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap((i) => [Math.cos(i * 1.0472), Math.sin(i * 1.0472), i]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); ['a', 'b', 'c', 'd'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = MOST;
    const m = this.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { T: { value: 0 }, wind: { value: new THREE.Vector2() }, px: { value: 0.001 }, sun, beam: { value: new THREE.Color() }, ...air },
      vertexShader: `attribute vec4 a, b, c, d; uniform float T, px; uniform vec2 wind; uniform vec3 sun, beam, L; uniform highp sampler2DShadow sm; uniform mat4 sM; varying vec3 vC; varying float vF;
        void main(){                                                           // starts at a.xyz at the time a.w with the speed b.xyz. b.w: how large. c: colour, and which sort it is plus chance. d: when it strikes the ground, how long it is seen, how fast it tumbles, how high the ground is there
          float t = T-a.w; if (t < 0. || t > d.y) { gl_Position = vec4(0.,0.,2.,1.); return; } float w = floor(c.w), r = fract(c.w), lies = step(d.x, t), f = min(t, d.x), G = w < .5 ? 9.81 : w < 1.5 ? 4. : w < 2.5 ? 3. : 8., k = w < .5 ? .30 : w < 2.5 ? 2.6 : 1., e = exp(-k*f); vec3 h = fract(r*vec3(17.3,41.7,93.1));
          vec3 g = vec3(0.,G/k,0.), p = a.xyz + (b.xyz+g)*(1.-e)/k - g*f; if (w > .5 && w < 2.5) p.xz += wind*(f-(1.-e)/k)*.6; if (lies > .5) { p.y = d.w + .012; p.xz += b.xz*e*.10*(1.-exp(-6.*(t-d.x))); }
          float ang = h.x*6.28 + d.z*f, S = b.w*(1.-smoothstep(d.y-.6, d.y, t)); vec3 ax = normalize(h-.5+vec3(.001,0.,0.)), X = normalize(cross(ax, vec3(.31,.9,.17))), Y = cross(ax, X), N; X = X*cos(ang)+Y*sin(ang); Y = cross(ax, X); if (lies > .5) { X = vec3(cos(ang),0.,sin(ang)); Y = vec3(-X.z,0.,X.x); }
          vec2 s = position.xy; if (w < .5) s *= .62+.55*fract(sin((r*7.+position.z)*78.2)*437.5); else s.y *= w < 1.5 ? .055*(1.-.8*max(s.x,0.)) : w < 2.5 ? .40 : .035; float D = distance(cameraPosition, p), least = .8*px*D; S = max(S, least*step(.0005, S)); if (w > .5) s.y = sign(s.y)*max(abs(s.y), least/max(S,.001));
          vec3 P = p + (X*s.x + Y*s.y)*S + (w > .5 && w < 1.5 ? vec3(0.,.25*S*s.x*s.x*(1.-lies),0.) : vec3(0.)); N = normalize(cross(X, Y)); vec3 q = (sM*vec4(P+sun*.05, 1.)).xyz; float lit = all(lessThan(abs(q-.5), vec3(.5))) ? texture(sm, q-vec3(0.,0.,.002)) : 1.;
          vC = c.rgb*(L*(w < .5 ? .62+.30*position.y : .9) + beam*lit*(w < .5 ? .05+.13*max(position.y,0.)+.07*abs(dot(N,sun)) : .08+.20*abs(dot(N,sun)))); vec4 v = viewMatrix*vec4(P,1.); vF = -v.z; gl_Position = projectionMatrix*v; if (vF < (S > .02 ? 2.6 : 1.)) gl_Position = vec4(0.,0.,2.,1.); }`,
      fragmentShader: 'uniform vec3 fogC; uniform float fogD; varying vec3 vC; varying float vF; void main(){ gl_FragColor = vec4(mix(fogC, vC, exp(-fogD*fogD*vF*vF)), 1.); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  /** One of a sort at the time T: where, how fast, how large (m), its colour, how long it is seen. */
  add(T, x, y, z, vx, vy, vz, size, sort, col, life = 2.6) {
    const [G, k] = FALL[sort], hit = (g) => { let t = 0; for (let i = 0; i < 80; i++) { t += 0.04; if (y + (vy + G / k) * (1 - Math.exp(-k * t)) / k - G / k * t < g) break; } return t; }; let g = this.height(x, z), t = hit(Math.min(g, y - 0.01)); const e = (1 - Math.exp(-k * t)) / k; g = this.height(x + vx * e, z + vz * e); t = hit(Math.min(g, y + Math.max(0, vy * 0.15)));
    this.A.set([x, y, z, T, vx, vy, vz, size, col[0], col[1], col[2], sort + 0.999 * Math.random(), t, t + life * (0.5 + Math.random()), (Math.random() - 0.5) * (sort ? 14 : 30), g], this.i * 16); this.i = (this.i + 1) % MOST; this.end = Math.max(this.end, T + t + 1.5 * life);
  }
  update(T, sun, wx, wz, px) {
    const u = this.m.uniforms, { i, sent: j, b } = this; u.T.value = T; u.wind.value.set(wx, wz); u.px.value = px; u.beam.value.copy(sun.color).multiplyScalar(sun.intensity * (1 - this.leaves)); this.mesh.visible = T < this.end;
    if (i !== j) { if (i > j) b.addUpdateRange(j * 16, (i - j) * 16); else { b.addUpdateRange(j * 16, (MOST - j) * 16); b.addUpdateRange(0, i * 16); } b.needsUpdate = true; this.sent = i; }
  }
  clear() { this.A.fill(-99); this.end = -1; this.mesh.visible = false; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, MOST * 16); this.b.needsUpdate = true; this.sent = this.i; }
}
