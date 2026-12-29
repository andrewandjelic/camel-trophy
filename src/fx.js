/* What flies, falls and pulls: mud, smoke, spray, rain, the winch cable. And what you hear besides the engine. */
import * as THREE from 'three'; import { shallows } from './shallows.js';
import { SPEC } from './vehicle.js'; import { clamp, lerp, smooth, noise, ROUTE, ANDES, PLAIN } from './world.js';
import { canvas } from './defender.js'; import { FLAPS } from './body.js'; import { ready } from './ahead.js'; import { puff } from './dots.js';

const PUFFS = 700, THROWS = 12288, HAND = 12, V = (x, y, z) => new THREE.Vector3(x, y, z);
/** The light at a point in the air. L: the sky and a tenth of the sun. S: the sun, which only counts where the shadow map lets it through. */
const LIT = `uniform highp sampler2DShadow sm; uniform mat4 sM; uniform vec3 L, S;
  vec3 lit(vec3 p){ vec3 c = (sM*vec4(p,1.)).xyz; return L + S*((all(lessThan(abs(c-.5), vec3(.5))) ? texture(sm, c-vec3(0.,0.,.002)) : 1.)-.6); }`;

/** Drifting puffs: camera-facing squares, moved by the CPU. They fade out just in front of the camera, and towards the water she stands in (sea: how high it is), which used to cut them off along a line. */
class Pool {
  constructor(n, light) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.d = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); for (const k of [this.a, this.c, this.d]) k.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('a', this.a); g.setAttribute('c', this.c); g.setAttribute('d', this.d);
    const tex = canvas(128, 128, (x, w) => {
      const im = x.createImageData(w, w), D = im.data;
      D.set(ready('puff', puff));
      x.putImageData(im, 0, 0);
    });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, sea: { value: -1e9 }, ...light },
      vertexShader: `attribute vec4 a, c; attribute vec3 d; uniform float sea; varying vec2 vUv; varying vec4 vC; varying float vF, vUp; ${LIT} void main(){ vUv = uv; vec4 p = viewMatrix*vec4(a.xyz,1.); vC = vec4(c.rgb*lit(a.xyz), c.a*smoothstep(a.w*1.2, 1.+a.w*4.2, -p.z));      // a big cloud right in front of the camera would shut out the view
        float s = sin(d.x), k = cos(d.x); vec2 o = mat2(k,s,-s,k)*position.xy*a.w; p.xy += o; vUp = a.y+dot(o, viewMatrix[1].xy)-sea; vF = -p.z; gl_Position = projectionMatrix*p; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 fogC; uniform float fogD; varying vec2 vUv; varying vec4 vC; varying float vF, vUp; void main(){ vec4 k = texture2D(t, vUv); float al = k.a*vC.a*smoothstep(.8,2.,vF)*smoothstep(-.02,.30,vUp); if (al < .004) discard; vec3 q = k.rgb*vC.rgb*(.75+.5*vUv.y); q = mix(fogC, q, exp(-fogD*fogD*vF*vF)); gl_FragColor = vec4(q, al); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(o) { const p = this.p[this.i = (this.i + 1) % this.n]; Object.assign(p, o); p.t = 0; }
}

/** Flying mud and water, by the handful: a lump, crumbs that spread away from it, and a veil of spray too fine to see the drops. Each handful is thrown once; from then on the graphics card works out where every drop is, and draws it as the streak a camera sees. They end well under the ground, and fade just in front of the camera. cam: what the eye goes along with. That is she, and not the eye itself: whoever swung the view round her used to turn every drop that fell from her and draw it out into a feather. */
class Drops {
  constructor(n, light) {
    this.n = n; this.i = this.sent = this.end = 0; this.A = new Float32Array(n * 12).fill(-99); this.b = new THREE.InstancedInterleavedBuffer(this.A, 12).setUsage(THREE.DynamicDrawUsage);
    const g = this.g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let k = 0; k < HAND; k++) { P.push(-1, -1, k, 1, -1, k, 1, 1, k, -1, 1, k); I.push(...[0, 1, 2, 0, 2, 3].map((j) => k * 4 + j)); }
    g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.instanceCount = n; ['a', 'b', 'c'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4)));
    const tex = canvas(64, 64, (x, w) => { const im = x.createImageData(w, w); for (let k = 0; k < w * w; k++) im.data.set([128 + 90 * noise(k % w / 7, (k / w | 0) / 7) + 38 * noise(k % w / 2.5, (k / w | 0) / 2.5), 0, 0, 255], k * 4); x.putImageData(im, 0, 0); }, false); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, T: { value: 0 }, cam: { value: V(0, 0, 0) }, mud: { value: V(0.050, 0.024, 0.012) }, wet: { value: ANDES ? V(0.60, 0.67, 0.71) : V(0.62, 0.50, 0.38) }, shut: { value: 1 }, ...light },
      vertexShader: `attribute vec4 a, b, c; uniform float T, shut; uniform vec3 cam, mud, wet; varying vec3 vQ; varying vec4 vR, vC; varying float vF, vK; ${LIT}
        void main(){                                                             // thrown from a.xyz at the time a.w with the speed b.xyz. b.w: the size of the lump. c: mud 0 or water 1, how light, how fast the crumbs spread, chance. Less than nought for the third: a thread of water, whose drops leave one after the other, so many seconds apart
          float run = step(c.z, -1e-6), t = T-a.w+run*c.z*position.z, veil = step(10.5, position.z)*(1.-run); if (t < 0. || t > (veil > .5 ? .75*step(fract(c.w*7.), .4) : (b.y+sqrt(b.y*b.y+90.))/9.81)) { gl_Position = vec4(0.,0.,2.,1.); return; }      // only some handfuls have a veil, and not for long: they are large, and drawing many of them is slow. What is only shoved aside at a walk has none, or white feathers stood at her wheels
          vec3 r = fract(sin((c.w*89.+position.z)*vec3(12.9898,78.233,39.425))*43758.5453); float s = run > .5 ? b.w : position.z < .5 ? b.w : .003+.7*b.w*r.x*r.x, k = run > .5 ? .3 : mix(clamp(.008/s, .05, 2.5), 1.4, veil), e = exp(-k*t);      // the air slows small ones more; what only falls from her is slow, and stays under the place it fell from
          float left = T-t, one = run*step(-.001, c.z); vec3 g = vec3(0.,9.81/k,0.), o = a.xyz-run*c.z*position.z*b.xyz; float ph = dot(o, vec3(3.1,0.,2.7)); vec3 u = b.xyz+mix((r-.5)*max(c.z, .05), .016*vec3(sin(left*13.+ph)+.6*sin(left*37.+2.*ph), 0., cos(left*11.+ph)+.6*cos(left*41.-ph)), run)+g, v = u*e-g, p = o+u*(1.-e)/k-g*t; vec4 q = viewMatrix*vec4(p,1.); vec3 w = mat3(viewMatrix)*(v-cam);
          vec2 m = w.xy-q.xy/q.z*w.z, d; float torn = (run-one)*smoothstep(.08, .30, t)*smoothstep(-.45, .45, sin(left*330.+ph+2.2*sin(left*47.+ph))), l = length(m), D = length(q.xyz), W = mix(max(s*mix(.5+r.y, 1., run), D*.0010)*(1.-.5*torn+.35*run*sin(left*19.+2.*ph)), .10+.45*t, veil), N = W*(1.+.45*veil)+min(l*mix((.005+.009*r.z)*shut, .008+.004*one, run), D*.16); d = l > .01 ? m/l : vec2(0.,1.);      // left: when it left her. A thread is one piece only if each of its drops starts from where that edge of her was just then, and if they all sway the same way: with a chance of its own for each it was a plait. torn: further down it draws together into drops. one: a single drop. m: how it crosses the picture. N: how far it gets while the shutter is open, but never across half of the picture, as one would that passes right beside the lens
          vC = vec4(mix(mud, wet, c.x)*c.y*lit(p), mix((1.-.45*run)*(1.-.95*torn)*min(1., 1.8*s/W*pow(W/N,.4)), .85*pow(1.-min(1., t/.75), 2.)*smoothstep(1.5,5.,D)*smoothstep(1.3,4.2,length(b.xyz)), veil)); vQ = vec3(position.xy, d.y*position.y-d.x*position.x); vF = D; vK = run > .5 ? 2. : step(.9, c.x)*(1.-veil); vR = vec4(r.xy*9.+t*(c.w-.5)*3., mix(vK > .5 ? .5*smoothstep(.003,.012,s)+.3*smoothstep(.012,.03,s) : .8*smoothstep(.008,.03,s), min(.25, t*.4), veil), veil);      // vR.z: how ragged a lump is, how far the veil has torn. vF: how far off. vK: 1 for a lump of water, 2 for a thread
          q.xy += (d*position.y*N + vec2(d.y,-d.x)*position.x*W)*.5*smoothstep(.8,1.4,D); gl_Position = projectionMatrix*q; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 fogC; uniform float fogD; varying vec3 vQ; varying vec4 vR, vC; varying float vF, vK;
        void main(){ float r = length(vQ.xy*vec2(1.2-.4*vQ.y,1.)), n = texture2D(t, vQ.xy*mix(vec2(.2), vec2(.30,.06), vR.w)+vR.xy).r, h = 1.-r-vR.z*n, al = vC.a*mix(clamp(h/fwidth(h)+.5, 0., 1.), smoothstep(1.,.2,r)*smoothstep(.35+vR.z,.75+vR.z*.5,n), vR.w); float w_ = .95+.6*vQ.z+.6*n-.7*r*r; if (vK > 1.5) { float x = abs(vQ.x); w_ = .50+.45*smoothstep(.35, .95, x)+1.1*smoothstep(.26, .04, abs(vQ.x+.40)); al *= .50+.50*smoothstep(.10, .85, x); } else if (vK > .5) { float q = smoothstep(.20, .80, r+vR.z*n), g = smoothstep(.34, .06, length(vQ.xy*vec2(1., .7)-vec2(-.26, .22))); w_ = .74+.12*q+.42*vQ.z+.7*g; al *= min(1., .46+.16*q+.5*g); } if (al < .01) discard;      // a thread is clear water: one sees through its middle, its rims are lighter, and down one side of it runs a line of light. Drawn like the lumps it was a string of beads. A lump of water is half clear as well, lighter above and with one glint: white all through they were grains of rice, and with a hole in the middle they were rings
          gl_FragColor = vec4(mix(fogC, vC.rgb*w_, exp(-fogD*fogD*vF*vF)), al); }` });      // lit from above
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  /** x, y, z, time; vx, vy, vz, size; water, light, spread, chance */
  add(...q) { this.A.set(q, this.i * 12); this.i = (this.i + 1) % this.n; this.end = q[3] + 3; }
  send(T) { const { i, sent: j, n, b } = this; if (i !== j) { if (i > j) b.addUpdateRange(j * 12, (i - j) * 12); else { b.addUpdateRange(j * 12, (n - j) * 12); b.addUpdateRange(0, i * 12); } b.needsUpdate = true; this.sent = i; } this.mesh.visible = T < this.end; }
}

export class Fx {
  constructor(scene, world, ladder) {
    this.w = world; this.scene = scene; this.light = { value: new THREE.Color(1, 1, 1) }; this.acc = [0, 0, 0, 0, 0]; this.T = 0; this.go = V(0, 0, 0);
    const sun = this.sun = scene.children.find((o) => o.isDirectionalLight), air = this.air = { L: this.light, S: { value: new THREE.Color() }, sm: { value: null }, sM: { value: sun.shadow.matrix }, fogC: { value: new THREE.Color() }, fogD: { value: 0.01 } };
    this.puff = new Pool(PUFFS, air); this.clod = new Drops(THROWS, air); scene.add(this.puff.mesh, this.clod.mesh);
    // ----- rain: streaks in a box that travels with the camera -----
    { const n = world.arid ? 4200 : 2600, P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); for (let k = 0; k < 2; k++) { P.set([x, y, z], (i * 2 + k) * 3); E[i * 2 + k] = k; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1));
      this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: { value: 0 }, k: { value: 0 }, L: this.light, v: { value: V(0, 0, 0) }, tP: { value: V(0, 0, 0) }, tR: { value: new THREE.Matrix3() }, tB: { value: new THREE.Vector4() }, tF: { value: V(0, 0, 0) }, edge: { value: V(0, 0, 1e6) }, big: { value: world.arid ? 1 : 0 } },      // big: a downpour of the tropics, in long thick streaks. tP, tR: the truck; tB, tF: her cab, as long as one sits in it. It does not rain in there. edge: x, z and how far along that: beyond it it does not rain yet (squall.js)
        vertexShader: 'attribute float e; uniform float T, k, big; uniform vec3 v, tP, tF, edge; uniform mat3 tR; uniform vec4 tB; varying float a; void main(){ vec3 B = vec3(22.,13.,22.); vec3 p = position*B; p.y -= T*(8.5+position.x*2.); p.x += T*1.1; p = mod(p-cameraPosition, B) - B*.5 + cameraPosition; vec3 c = (p-tP)*tR; bool dry = tF.z > 0. && abs(c.x) < tB.x+.10 && abs(c.y-tB.y) < tB.z+.08 && c.z > tB.w && c.z < tF.y-tF.x*c.y; p += e*vec3(-.035-.03*big,.30+.24*big,0.); float d = distance(p,cameraPosition); a = (position.z < k && !dry ? 1. : 0.)*(1.-e*.8)*smoothstep(.5,2.5,d)*smoothstep(11.,6.,d)*smoothstep(1.5,-1.5,dot(p.xz,edge.xy)-edge.z); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }',
        fragmentShader: 'uniform vec3 L; uniform float big; varying float a; void main(){ if (a < .01) discard; gl_FragColor = vec4(L*vec3(.72,.76,.78), a*(.34+.16*big)); }' })); this.rain.frustumCulled = false; this.rain.renderOrder = 6; scene.add(this.rain); }
    // ----- the cable, up to three lengths of it, and whatever it is made fast to -----
    this.steel = new THREE.MeshStandardMaterial({ color: '#8b8a84', metalness: 0.75, roughness: 0.48 }); this.lines = [0, 1].map(() => this.tube(30, 0.0065)); this.gear = new THREE.Group(); scene.add(this.gear);
    this.web = new THREE.MeshStandardMaterial({ color: '#c9a227', roughness: 0.9, side: THREE.DoubleSide }); this.iron = new THREE.MeshStandardMaterial({ color: '#8a2118', metalness: 0.3, roughness: 0.55 });
    this.ladder = ladder; this.flat = [];                                    // sand ladders lying on the ground
  }
  tube(n, r) {
    const S = 6, g = new THREE.BufferGeometry(), id = []; for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; id.push(a, a + S, b, b, a + S, b + S); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * S * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * S * 3), 3)); g.setIndex(id); const m = new THREE.Mesh(g, this.steel); m.frustumCulled = false; m.castShadow = true; m.visible = false; m.userData = { n, r }; this.scene.add(m); return m;
  }
  /** Draw a cable from a to b. slack: how much longer than the straight line it is, in metres. */
  cable(m, a, b, slack, tension) {
    m.visible = true; const { n, r } = m.userData, S = 6, P = m.geometry.attributes.position, N = m.geometry.attributes.normal, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), dir = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = V(-dir.z, 0, dir.x).normalize(), v = u.clone().cross(dir);
    const sag = Math.min(3, Math.max(Math.sqrt(Math.max(0, slack) * L * 0.375), 2.6 * L * L / 8 / Math.max(tension, 60)));
    for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), z = lerp(a[2], b[2], t); let y = lerp(a[1], b[1], t) - sag * 4 * t * (1 - t); if (i && i < n) y = Math.max(y, this.w.height(x, z) + 0.012); for (let k = 0; k < S; k++) { const c = Math.cos(k / S * 6.283), s = Math.sin(k / S * 6.283), j = i * S + k; N.setXYZ(j, u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s); P.setXYZ(j, x + N.getX(j) * r, y + N.getY(j) * r, z + N.getZ(j) * r); } }
    P.needsUpdate = N.needsUpdate = true;
  }
  /** The strop round a tree. Returns where the hook goes. */
  strop(tree, from, block) {
    this.clearGear(); if (tree.anchor && !tree.wheel && !tree.set) this.stake(tree); const y = this.w.height(tree.x, tree.z) + (tree.grip ?? 0.85), d = V(from[0] - tree.x, 0, from[2] - tree.z).normalize(), a0 = Math.atan2(d.z, d.x), r = tree.r + 0.02, pts = [];
    if (tree.wheel) { const e = V(tree.x, this.w.height(tree.x, tree.z) + 0.13, tree.z).addScaledVector(d, 0.88), sh = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 16, 4.6), this.steel); sh.position.copy(e); sh.rotation.y = -a0; this.gear.add(sh); return { x: e.x, y: e.y, z: e.z }; }      // a buried wheel has a strap of its own (spare.js): only the shackle at its end
    for (let i = 0; i <= 14; i++) { const a = a0 + 0.62 + (6.283 - 1.24) * i / 14; pts.push(V(tree.x + Math.cos(a) * r, y + 0.02 * Math.sin(i), tree.z + Math.sin(a) * r)); }
    const e = V(tree.x, y, tree.z).addScaledVector(d, r + 0.42); pts.unshift(e.clone()); pts.push(e.clone());
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.TubeGeometry(cv, 64, 0.03, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y + (p.getY(i) - y) * 1.5); const m = new THREE.Mesh(g, this.web); m.castShadow = true; this.gear.add(m);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 16, 4.6), this.steel); sh.position.copy(e); sh.rotation.y = -a0; this.gear.add(sh);
    if (block) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 20), this.iron); b.position.copy(e).addScaledVector(d, 0.12); this.gear.add(b); e.addScaledVector(d, 0.12); }
    return { x: e.x, y: e.y, z: e.z };
  }
  /** The ground anchor, for where no tree stands: a plate that lies on the slope, with three pins driven through it, leaning away from the pull. */
  stake(t) {
    const y = this.w.height(t.x, t.z), e = 0.3, n = V(this.w.height(t.x - e, t.z) - this.w.height(t.x + e, t.z), 2 * e, this.w.height(t.x, t.z - e) - this.w.height(t.x, t.z + e)).normalize(), at = V(t.x, y, t.z), way = V(t.x - t.from[0], 0, t.z - t.from[2]).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(n, way).normalize(), n, V(0, 0, 0).crossVectors(V(0, 0, 0).crossVectors(n, way), n).normalize())), add = (g, m, x, h, z, tilt = 0) => { const o = new THREE.Mesh(g, m); o.quaternion.copy(q); if (tilt) o.rotateX(tilt); o.position.copy(at).add(V(x, h, z).applyQuaternion(q)); o.castShadow = true; this.gear.add(o); };
    add(new THREE.BoxGeometry(0.42, 0.014, 0.26), this.iron, 0, 0.025, 0); for (const x of [-0.14, 0, 0.14]) { add(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8), this.steel, x, 0.13, 0.02 * (x ? 1 : -2), 0.34); add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8), this.steel, x, 0.29, 0.055 + 0.02 * (x ? 1 : -2), 0.34); }
  }
  clearGear() { for (const o of [...this.gear.children]) { this.gear.remove(o); o.geometry.dispose(); } this.gear.position.set(0, 0, 0); }

  /** Every copy of a sand ladder takes the metal of the ones on this truck's rack. */
  metal(ladder, others) { this.ladder = ladder; for (const m of [...this.flat, ...others]) m.children.forEach((c, i) => { c.material = ladder.children[i].material; }); }
  /** Sand ladders on the ground follow world.items, tilted with the mud they lie on, and pressed into it. */
  ladders() {
    const L = this.w.items; while (this.flat.length < L.length) { const m = this.ladder.clone(); m.visible = true; for (const c of m.children) c.visible = true; this.scene.add(m); this.flat.push(m); }      // the ones on the rack may be hidden just now, because one stands far enough away for her doubles (lean.js)
    this.flat.forEach((m, i) => { const q = L[i]; m.visible = !!q; if (!q) return; if (!q.y) this.w.lay(q); const [b, a] = q.y, f = V(q.fx * 1.4, a - b, q.fz * 1.4).normalize(), s = V(q.fz, 0, -q.fx), u = f.clone().cross(s); m.matrixAutoUpdate = false; m.matrix.makeBasis(s, u, f).setPosition(q.x, (a + b) / 2 - 0.01, q.z); });
  }

  // ---------- a truck throwing things about ----------
  truck(t, dt, wet) {
    this.go.set(t.v[0], t.v[1], t.v[2]); this.puff.mesh.material.uniforms.sea.value = this.w.waterY(t.p[0], t.p[2]);
    const fwd = [t.R[2], t.R[5], t.R[8]], left = [t.R[0], t.R[3], t.R[6]], up = [t.R[1], t.R[4], t.R[7]], R = () => Math.random() - 0.5, now = this.T + dt, clear = ANDES || (PLAIN && t.p[0] > 1470), hue = clear ? [1.02, 1.28, 1.66] : [1, 1, 1]; if (clear !== this.clear) { this.clear = clear; this.clod.mesh.material.uniforms.wet.value.set(...(clear ? [0.86, 0.90, 0.93] : [0.62, 0.50, 0.38])); }      // clear: the lake. Every other water here is brown
    // the bow wave: a sheet of water pushed to both sides, and over the bonnet when she goes in too fast
    if (t.depth > 0.35 && t.speed > 2.2) { const S = t.S, n = t.point([0, 0.9 - S.cg, S.bend(2.15)]), y = this.w.waterY(n[0], n[2]), sp = Math.min(10, t.speed), high = t.wash || 0, hard = Math.min(1, high * 1.6 + Math.max(0, sp - 4) * 0.10); this.acc[5] = (this.acc[5] || 0) + dt * Math.min(520, (sp - 2.2) * 30 + 420 * hard);
      if (y > n[1] - 0.45) while (this.acc[5] > 1) { this.acc[5]--; const s = Math.random() < high ? R() * 1.6 : Math.sign(R()) * (0.5 + 0.5 * Math.random()), out = s * (1.2 + 0.30 * sp), go = sp * (0.45 + 0.45 * Math.random()), rise = 0.5 + 0.17 * sp * Math.random() + 2.9 * hard * Math.sqrt(Math.random());      // height: at most about as high as the roof
        this.clod.add(n[0] + left[0] * s, y + 0.05 + 0.15 * high, n[2] + left[2] * s, now, fwd[0] * go + left[0] * out, rise, fwd[2] * go + left[2] * out, 0.012 + (0.016 + 0.022 * hard) * Math.random(), 1, 1, 1.6 + hard, Math.random());
        if (Math.random() < 0.22 + 0.2 * hard) this.puff.add({ x: n[0] + left[0] * s, y: y + 0.1 + 0.3 * high, z: n[2] + left[2] * s, vx: fwd[0] * go * 0.8 + left[0] * out * 0.7, vy: 0.65 * rise, vz: fwd[2] * go * 0.8 + left[2] * out * 0.7, sz: 0.30 + 0.45 * hard, gr: 1.3, life: 0.55 + 0.3 * hard, r: 0.78 * hue[0], g: 0.70 * hue[1], b: 0.60 * hue[2], al: 0.22 + 0.22 * hard }); } } else this.acc[5] = 0;
    t.wheel.forEach((W, i) => {
      const spin = Math.abs(W.spin || 0), soft = W.soft || 0, thin = shallows(this.w, W).deep, inW = W.wade > 0.05 || thin > 0.006, v = Math.hypot(t.v[0], t.v[2]), c = [W.c[0], W.c[1] - 0.36, W.c[2]], tread = Math.abs(W.om) * 0.405, belt = t.track, C = belt ? [...t.on(W.side * t.S.track / 2, 0.533, i > 1 ? -1.39 : 1.39)] : W.c;      // a belt lets go of it where it rises to the idler behind. In front it only climbs under the guard
      // rooster tails: soft ground sticks to the tread, and leaves it along the tangent of the tyre once the wheel turns fast enough
      const much = W.contact && !inW && !(belt && i < 2) ? smooth(0.03, 0.12, soft) * smooth(2.2, 8, tread) * (belt ? 0.75 + 0.25 * smooth(0.5, 3, spin) : 0.3 + 0.7 * smooth(0.5, 4, spin)) * (0.6 + 0.4 * wet) * (W.g.sand > 0.5 ? 0 : 1) : 0, s = Math.sign(W.om), open = i > 1 === s > 0;      // open: nothing of the truck behind this wheel but its flap
      const F = FLAPS[t.S.kind][i >> 1], hub = t.toBody([0, 1, 2].map((d) => C[d] - t.p[d])), low = t.S.hub + F.h - F.t / 2 - t.S.cg - hub[1] + 0.012 * tread, edge = F.y + F.w / 2 - Math.abs(hub[0]), fly = 18 * (1 - Math.exp(-tread / 18));      // the flap's lower and outer edge, seen from the hub, which moves with the springs. It is rubber: the harder the mud flies, the further it swings up, 12 cm at 10 m/s. fly: the faster the tread, the more of its speed the mud loses in tearing off
      const N = (this.acc[i] = much && this.acc[i] + (open ? 2600 : 1500) * much * dt) | 0; this.acc[i] -= N;
      const cs = Math.cos(W.steer || 0) * s, sn = Math.sin(W.steer || 0) * s, h = [0, 1, 2].map((d) => fwd[d] * cs + left[d] * sn);      // the way the tread rolls
      for (let j = 0; j < N; j++) {
        // two strands squeeze out beside the tyre, and three more leave under the flap where the way is open. Angle, sway and strength of each wander slowly, so the mud flies in ropes
        const q = (j + Math.random()) / N * dt, T = now - q, k = Math.random() * (open ? 5 : 2) | 0, out = k < 2, z = i * 13.7 + k * 29.3;
        if (smooth(-1, 0.2, noise(T * 2.7, z + 7)) < Math.random()) continue;
        const n = clamp(1.3 * noise(T * 1.5, z) + 0.5 * noise(T * 6, z + 3), -1, 1), y = noise(T * 1.1, z + 11), a = out ? 0.42 + 0.22 * n : 0.34 + 0.24 * n;
        const e = Math.random(), sz = e < 0.90 ? 0.010 + 0.020 * e * Math.random() : e < 0.985 ? 0.03 + 0.03 * Math.random() : 0.06 + 0.06 * Math.random(), slop = Math.random() < 0.25, f = fly * (slop ? 0.25 + 0.5 * Math.random() : 0.90 + 0.14 * Math.random()) * (1 - 1.5 * sz), sa = Math.sin(a), ca = Math.cos(a);
        const lat = (out ? W.side * (0.25 + 0.09 * y) : 0.10 * y) * fly, off = ((out ? W.side * 0.10 : 0.07 * y) + 0.05 * R()) * (belt ? 1.9 : 1), V = [0, 1, 2].map((d) => f * (sa * up[d] - ca * h[d]) + lat * left[d] + t.v[d]), P = V.map((_, d) => C[d] - t.v[d] * q - 0.405 * (sa * h[d] + ca * up[d]) + off * left[d]);
        // where it gets to the flap: below it or past its edge it flies on. The rest smacks into it: most sticks, some drops off
        const way = (F.a - 0.405 * sa) / ca; if (s > 0 && way * sa - 0.405 * ca > low && (off + lat * way / f) * W.side < edge) { if (Math.random() < 0.6) continue; for (let d = 0; d < 3; d++) { P[d] += (way - 0.03) * (sa * up[d] - ca * h[d]) + lat * way / f * left[d]; V[d] = t.v[d] + 0.05 * V[d] + 0.9 * R(); } }
        this.clod.add(P[0], Math.max(P[1], W.c[1] - 0.385 + W.sink), P[2], T, ...V, sz, 0, 0.7 + 0.6 * Math.random(), fly * (slop ? 0.16 : 0.05), Math.random());
        if (Math.random() < 0.05) this.puff.add({ x: P[0], y: P[1] + 0.1, z: P[2], vx: V[0] * 0.4 + t.v[0] * 0.3, vy: V[1] * 0.4, vz: V[2] * 0.4 + t.v[2] * 0.3, sz: 0.2, gr: 0.8, life: 0.8 + 0.8 * Math.random(), r: 0.20, g: 0.11, b: 0.06, al: 0.17 });      // and a fine mist that hangs a moment
      }
      if (inW && v + spin > 0.5 && Math.random() < dt * 26 * Math.min(1.5, v * 0.5 + spin * 0.15) * (1 - smooth(0.42, 0.72, this.w.waterY(c[0], c[2]) - c[1]))) {      // only as long as it sticks out of the water: from below it nothing is thrown, there it boils up (stir.js)
        const y = Math.max(this.w.waterY(c[0], c[2]), W.wade > 0.05 ? -1e9 : Math.min(W.g.h ?? 1e9, c[1]) + thin); for (let k = 0; k < 2; k++) this.clod.add(c[0] + left[0] * W.side * 0.2 + R() * 0.4, y + 0.02, c[2] + left[2] * W.side * 0.2 + R() * 0.4, now, left[0] * W.side * (0.6 + Math.random()) + t.v[0] * 0.8, 0.8 + Math.random() * 1.7, left[2] * W.side * (0.6 + Math.random()) + t.v[2] * 0.8, 0.010 + Math.random() * 0.02, 1, 1, 1.5, Math.random()); this.puff.add({ x: c[0] + left[0] * W.side * 0.3, y: y + 0.08, z: c[2] + left[2] * W.side * 0.3, vx: left[0] * W.side * 0.6 + t.v[0] * 0.6, vy: 0.35, vz: left[2] * W.side * 0.6 + t.v[2] * 0.6, sz: 0.28, gr: 0.9, life: 0.8, r: 0.75 * hue[0], g: 0.64 * hue[1], b: 0.52 * hue[2], al: (clear ? 0.17 : 0.28) * smooth(2.5, 7, v + 0.4 * spin) }); }      // mist, and only at speed: at a walk a ball of cotton hung at each wheel
    });
    // exhaust, under the left rear corner: near clear at idle, sooty when the pump over-fuels
    this.acc[4] += dt * (t.engineOn && !t.stalled ? (9 + t.rpm * 0.006) * (t.S.motor?.turbo ? 1 + 2.2 * (t.eng.opacity || 0) : 1) : 0); const e = t.on(...t.S.pipe), ex = t.track ? 0.15 : 0.7, big = t.S.motor?.turbo ? 2 : 1;      // ex: how far it blows to the side, and not straight back. big: how much comes out of it
    while (this.acc[4] > 1) { this.acc[4]--; const o = clamp(t.eng.opacity || 0, 0, 1), under = this.w.waterY(e[0], e[2]) > e[1];
      if (big > 1 && !under) { const q = Math.random(), k = 0.6 + 0.8 * q, s = lerp(0.20, 0.018 + 0.035 * Math.random(), smooth(0.08, 0.5, o)), out = 0.5 + 2.6 * o * Math.random(); this.puff.add({ x: e[0] + R() * 0.05, y: e[1] + 0.05, z: e[2] + R() * 0.05, vx: -left[0] * ex - fwd[0] * out + t.v[0] * 0.6 + R() * (0.3 + 0.7 * o), vy: 0.5 + (0.6 + 2.6 * o) * Math.random(), vz: -left[2] * ex - fwd[2] * out + t.v[2] * 0.6 + R() * (0.3 + 0.7 * o), sz: 0.13 * k, gr: (0.55 + 0.75 * o) * k, life: 0.9 + 2.3 * o * k, r: s, g: s * 0.96, b: s * 0.90, al: (0.06 + 0.60 * smooth(0, 0.7, o)) * (1.15 - 0.5 * q) }); continue; }      // the old six: black as soot when she works
      this.puff.add({ x: e[0], y: Math.max(e[1], this.w.waterY(e[0], e[2])), z: e[2], vx: -left[0] * ex - fwd[0] * (1.2 - ex) + t.v[0] * 0.4 + R() * 0.3, vy: 0.15 + Math.random() * 0.3, vz: -left[2] * ex - fwd[2] * (1.2 - ex) + t.v[2] * 0.4 + R() * 0.3, sz: 0.10 * big, gr: (0.55 + o * 0.7) * big, life: 1.1 + o, r: under ? 0.8 : lerp(0.26, 0.07, smooth(0.2, 0.8, o)), g: under ? 0.75 : lerp(0.25, 0.065, smooth(0.2, 0.8, o)), b: under ? 0.7 : lerp(0.24, 0.06, smooth(0.2, 0.8, o)), al: 0.05 + 0.5 * o + (under ? 0.12 : 0) }); }
  }
  /** cab: the truck one sits in. */
  update(dt, cam, wet, rainK, fog, cab = null) {
    const P = this.puff, A = P.a.array, C = P.c.array, D = P.d.array, q = Math.exp(-dt * 1.3), e = this.air, u = this.clod.mesh.material.uniforms; let n = 0;
    for (const p of P.p) {
      if (p.life <= 0) continue; p.t += dt; if (p.t > p.life) { p.life = 0; continue; }
      p.vx = p.vx * q + 0.25 * dt; p.vz *= q; p.vy = p.vy * q + 0.12 * dt; p.sz += p.gr * dt; p.rot = (p.rot ?? Math.random() * 6) + dt * 0.3;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; A.set([p.x, p.y, p.z, p.sz], n * 4); C.set([p.r, p.g, p.b, p.al * (1 - p.t / p.life) * Math.min(1, p.t * 8)], n * 4); D[n * 3] = p.rot; n++;
    }
    P.g.instanceCount = n; for (const k of [P.a, P.c, P.d]) { k.clearUpdateRanges(); k.addUpdateRange(0, n * k.itemSize); k.needsUpdate = true; }
    e.fogC.value.copy(fog.color); e.fogD.value = fog.density; e.S.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.16); e.sm.value = this.sun.shadow.map?.depthTexture ?? null;
    if (dt) { u.cam.value.lerp(this.go, 0.3); this.go.set(0, 0, 0); } u.T.value = this.T += dt; this.clod.send(this.T);
    this.rain.visible = rainK > 0.001; this.rain.material.uniforms.T.value = (this.rain.material.uniforms.T.value + dt) % 1000; this.rain.material.uniforms.k.value = rainK; { const E = this.w.edge, e = this.rain.material.uniforms.edge.value; if (E) e.set(E[0], E[1], E[2]); else e.set(0, 0, 1e6); } { const q = this.rain.material.uniforms; q.tF.value.z = cab ? 1 : 0; if (cab) { const C = cab.U.cab.value, F = cab.U.pane.value, g = cab.S.cg; q.tP.value.copy(cab.root.position); q.tR.value.setFromMatrix4(cab.root.matrixWorld); q.tB.value.set(C.x, C.y - g, C.z, C.w); q.tF.value.set(F.x, F.y - F.x * g, 1); } }
  }
}
