/* What flies, falls and pulls: mud, smoke, spray, rain, the winch cable. And what you hear besides the engine. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, ROUTE } from './world.js';
import { canvas } from './defender.js';

const PUFFS = 420, CLODS = 700, V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Camera-facing squares, moved by the CPU: soft = drifting puffs, solid = lumps of mud that fall. */
class Pool {
  constructor(n, soft, light) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.d = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); for (const k of [this.a, this.c, this.d]) k.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('a', this.a); g.setAttribute('c', this.c); g.setAttribute('d', this.d);
    const tex = canvas(128, 128, (x, w) => {
      const im = x.createImageData(w, w), D = im.data;
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const u = i / w * 2 - 1, v = j / w * 2 - 1, r = Math.hypot(u, v), f = noise(i / 9, j / 9) * 0.5 + noise(i / 21, j / 21) * 0.6, k = (j * w + i) * 4; D[k] = D[k + 1] = D[k + 2] = 200 + 50 * f; D[k + 3] = 255 * (soft ? smooth(1, 0.15, r + f * 0.35 * r) ** 1.5 : r + f * 0.35 < 0.72 ? 1 : 0); }
      x.putImageData(im, 0, 0);
    });
    const m = new THREE.ShaderMaterial({ transparent: soft, depthWrite: !soft, uniforms: { t: { value: tex }, L: light, fogC: { value: new THREE.Color() }, fogD: { value: 0.01 } },
      vertexShader: `attribute vec4 a, c; attribute vec3 d; varying vec2 vUv; varying vec4 vC; varying float vF; void main(){ vUv = uv; vC = c; vec4 p = viewMatrix*vec4(a.xyz,1.); vec3 dv = mat3(viewMatrix)*d; float l = length(dv.xy); vec2 e = l > .001 ? dv.xy/l : vec2(0.,1.); vec2 q = position.xy*a.w; ${soft ? 'float s = sin(d.x), k = cos(d.x); p.xy += mat2(k,s,-s,k)*q;' : 'p.xy += e*q.y*(1.+min(l*.16,2.2)) + vec2(-e.y,e.x)*q.x;'} vF = -p.z; gl_Position = projectionMatrix*p; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 L, fogC; uniform float fogD; varying vec2 vUv; varying vec4 vC; varying float vF; void main(){ vec4 k = texture2D(t, vUv); ${soft ? 'float al = k.a*vC.a*smoothstep(.3,1.6,vF); if (al < .004) discard;' : 'if (k.a < .5) discard; float al = 1.;'} vec3 q = k.rgb*vC.rgb*L*(.75+.5*vUv.y); q = mix(fogC, q, exp(-fogD*fogD*vF*vF)); gl_FragColor = vec4(q, al); }` });
    this.u = m.uniforms; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = soft ? 5 : 0;
  }
  add(o) { const p = this.p[this.i = (this.i + 1) % this.n]; Object.assign(p, o); p.t = 0; }
}

export class Fx {
  constructor(scene, world, ladder) {
    this.w = world; this.scene = scene; this.light = { value: new THREE.Color(1, 1, 1) }; this.acc = [0, 0, 0, 0, 0];
    this.puff = new Pool(PUFFS, true, this.light); this.clod = new Pool(CLODS, false, this.light); scene.add(this.puff.mesh, this.clod.mesh);
    // ----- rain: streaks in a box that travels with the camera -----
    { const n = 2600, P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); for (let k = 0; k < 2; k++) { P.set([x, y, z], (i * 2 + k) * 3); E[i * 2 + k] = k; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1));
      this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: { value: 0 }, k: { value: 0 }, L: this.light, v: { value: V(0, 0, 0) } },
        vertexShader: 'attribute float e; uniform float T, k; uniform vec3 v; varying float a; void main(){ vec3 B = vec3(22.,13.,22.); vec3 p = position*B; p.y -= T*(8.5+position.x*2.); p.x += T*1.1; p = mod(p-cameraPosition, B) - B*.5 + cameraPosition; p += e*vec3(-.035,.30,0.); float d = distance(p,cameraPosition); a = (position.z < k ? 1. : 0.)*(1.-e*.8)*smoothstep(.5,2.5,d)*smoothstep(11.,6.,d); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }',
        fragmentShader: 'uniform vec3 L; varying float a; void main(){ if (a < .01) discard; gl_FragColor = vec4(L*vec3(.72,.76,.78), a*.34); }' })); this.rain.frustumCulled = false; this.rain.renderOrder = 6; scene.add(this.rain); }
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
    this.clearGear(); const y = this.w.height(tree.x, tree.z) + 0.85, d = V(from[0] - tree.x, 0, from[2] - tree.z).normalize(), a0 = Math.atan2(d.z, d.x), r = tree.r + 0.02, pts = [];
    for (let i = 0; i <= 14; i++) { const a = a0 + 0.62 + (6.283 - 1.24) * i / 14; pts.push(V(tree.x + Math.cos(a) * r, y + 0.02 * Math.sin(i), tree.z + Math.sin(a) * r)); }
    const e = V(tree.x, y, tree.z).addScaledVector(d, r + 0.42); pts.unshift(e.clone()); pts.push(e.clone());
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.TubeGeometry(cv, 64, 0.03, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y + (p.getY(i) - y) * 1.5); const m = new THREE.Mesh(g, this.web); m.castShadow = true; this.gear.add(m);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 16, 4.6), this.steel); sh.position.copy(e); sh.rotation.y = -a0; this.gear.add(sh);
    if (block) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 20), this.iron); b.position.copy(e).addScaledVector(d, 0.12); this.gear.add(b); e.addScaledVector(d, 0.12); }
    return { x: e.x, y: e.y, z: e.z };
  }
  clearGear() { for (const o of [...this.gear.children]) { this.gear.remove(o); o.geometry.dispose(); } }

  /** Sand ladders on the ground follow world.items, tilted with the mud they lie on. */
  ladders() {
    const L = this.w.items; while (this.flat.length < L.length) { const m = this.ladder.clone(); m.visible = true; this.scene.add(m); this.flat.push(m); }
    this.flat.forEach((m, i) => { const q = L[i]; m.visible = !!q; if (!q) return; const h = (a) => this.w.height(q.x + q.fx * a, q.z + q.fz * a), a = h(0.7), b = h(-0.7), f = V(q.fx * 1.4, a - b, q.fz * 1.4).normalize(), s = V(q.fz, 0, -q.fx), u = f.clone().cross(s); m.matrixAutoUpdate = false; m.matrix.makeBasis(s, u, f).setPosition(q.x, (a + b) / 2 + 0.035, q.z); });
  }

  // ---------- a truck throwing things about ----------
  truck(t, dt, wet) {
    const fwd = [t.R[2], t.R[5], t.R[8]], left = [t.R[0], t.R[3], t.R[6]], R = () => Math.random() - 0.5;
    t.wheel.forEach((W, i) => {
      const spin = Math.abs(W.spin || 0), soft = W.soft || 0, inW = W.wade > 0.05, v = Math.hypot(t.v[0], t.v[2]); let rate = 0;
      if (W.contact && !inW) rate = Math.min(120, (spin > 0.8 ? spin * 16 : 0) * (0.25 + 6 * soft) + v * v * 0.5 * (soft > 0.03 ? 1 : 0.1) * (0.4 + wet));
      this.acc[i] += rate * dt; const s = Math.sign(W.om) || 1, c = [W.c[0], W.c[1] - 0.36, W.c[2]];
      while (this.acc[i] > 1) { this.acc[i]--; const k = 0.8 + Math.random() * Math.min(7, spin * 0.7 + v * 0.45), up = 0.8 + Math.random() * Math.min(4.5, 1.2 + spin * 0.5), g = 0.55 + Math.random() * 0.5; this.clod.add({ x: c[0] - fwd[0] * 0.25 * s + left[0] * R() * 0.18, y: c[1] + 0.05, z: c[2] - fwd[2] * 0.25 * s + left[2] * R() * 0.18, vx: -fwd[0] * k * s + left[0] * R() * 1.6 + t.v[0] * 0.5, vy: up, vz: -fwd[2] * k * s + left[2] * R() * 1.6 + t.v[2] * 0.5, sz: 0.012 + Math.random() ** 3 * 0.075, life: 1.6, r: 0.30 * g, g: 0.135 * g, b: 0.062 * g }); }
      if (inW && v + spin > 0.5 && Math.random() < dt * 26 * Math.min(1.5, v * 0.5 + spin * 0.15)) { const y = this.w.waterY(c[0], c[2]); for (let k = 0; k < 4; k++) this.clod.add({ x: c[0] + left[0] * W.side * 0.2 + R() * 0.4, y: y + 0.02, z: c[2] + left[2] * W.side * 0.2 + R() * 0.4, vx: left[0] * W.side * (0.6 + Math.random()) + t.v[0] * 0.8, vy: 0.8 + Math.random() * 1.7, vz: left[2] * W.side * (0.6 + Math.random()) + t.v[2] * 0.8, sz: 0.010 + Math.random() * 0.02, life: 1, r: 0.62, g: 0.5, b: 0.38 }); this.puff.add({ x: c[0] + left[0] * W.side * 0.3, y: y + 0.08, z: c[2] + left[2] * W.side * 0.3, vx: left[0] * W.side * 0.6 + t.v[0] * 0.6, vy: 0.35, vz: left[2] * W.side * 0.6 + t.v[2] * 0.6, sz: 0.28, gr: 0.9, life: 0.8, r: 0.75, g: 0.64, b: 0.52, al: 0.28 }); }
      if (wet < 0.3 && W.contact && !inW && v > 4 && soft < 0.06 && Math.random() < dt * v * 1.6) this.puff.add({ x: c[0], y: c[1] + 0.1, z: c[2], vx: t.v[0] * 0.25 + R(), vy: 0.35, vz: t.v[2] * 0.25 + R(), sz: 0.4, gr: 1.3, life: 1.8, r: 0.66, g: 0.44, b: 0.28, al: 0.16 });
    });
    // exhaust, under the right rear corner: near clear at idle, sooty when the pump over-fuels
    this.acc[4] += dt * (t.engineOn && !t.stalled ? 9 + t.rpm * 0.006 : 0); const e = t.point([0.79, 0.53 - 0.95, -2.36]);
    while (this.acc[4] > 1) { this.acc[4]--; const o = clamp(t.eng.opacity || 0, 0, 1), under = this.w.waterY(e[0], e[2]) > e[1]; this.puff.add({ x: e[0], y: Math.max(e[1], this.w.waterY(e[0], e[2])), z: e[2], vx: -left[0] * 0.7 - fwd[0] * 0.5 + t.v[0] * 0.4 + R() * 0.3, vy: 0.15 + Math.random() * 0.3, vz: -left[2] * 0.7 - fwd[2] * 0.5 + t.v[2] * 0.4 + R() * 0.3, sz: 0.10, gr: 0.55 + o * 0.7, life: 1.1 + o, r: under ? 0.8 : 0.26, g: under ? 0.75 : 0.25, b: under ? 0.7 : 0.24, al: 0.05 + 0.5 * o + (under ? 0.3 : 0) }); }
  }
  update(dt, cam, wet, rainK, fog) {
    const w = this.w; for (const P of [this.puff, this.clod]) {
      const A = P.a.array, C = P.c.array, D = P.d.array, soft = P === this.puff; P.u.fogC.value.copy(fog.color); P.u.fogD.value = fog.density; let n = 0;
      for (const p of P.p) {
        if (p.life <= 0) continue; p.t += dt; if (p.t > p.life) { p.life = 0; continue; }
        if (soft) { const q = Math.exp(-dt * 1.3); p.vx = p.vx * q + 0.25 * dt; p.vz *= q; p.vy *= q; p.vy += 0.12 * dt; p.sz += p.gr * dt; p.rot = (p.rot ?? Math.random() * 6) + dt * 0.3; } else { p.vy -= 9.81 * dt; if (p.y < w.height(p.x, p.z) + 0.005 && p.t > 0.08) { p.life = 0; continue; } }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; A.set([p.x, p.y, p.z, p.sz], n * 4); C.set([p.r, p.g, p.b, soft ? p.al * (1 - p.t / p.life) * Math.min(1, p.t * 8) : 1], n * 4); D.set(soft ? [p.rot, 0, 0] : [p.vx, p.vy, p.vz], n * 3); n++;
      }
      P.g.instanceCount = n; for (const k of [P.a, P.c, P.d]) { k.clearUpdateRanges(); k.addUpdateRange(0, n * k.itemSize); k.needsUpdate = true; }
    }
    this.rain.visible = rainK > 0.02; this.rain.material.uniforms.T.value = (this.rain.material.uniforms.T.value + dt) % 1000; this.rain.material.uniforms.k.value = rainK;
  }
}
