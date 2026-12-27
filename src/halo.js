/* Lamps at night, as an eye or a film sees them: a small soft glow round each that burns, large and bright when one looks straight into it, small and red behind her, and twice as strong when she brakes. All of them, hers and those of the other trucks, are one mesh of small squares: one drawing call, and none on a clear day or while no lamp is on. In rain and mist a lamp has one by day as well, but a faint one. The dust behind her is told where her tail lamps are (billow.js).
 *   burn(model, on, brake);      from lights() in defender.js. on: 0 to 2, 2: the lamps on the roof as well
 *   const h = new Halos(scene); h.update(cam, air, red);      once a picture, from dust.js. air: the light the haze lives in (fx.js). red: two vectors for the dust: where the tail lamps of the truck nearest to the eye are, and how strong
 * How large and how bright: ASSUMED, by eye, after films of convoys at night. */
import * as THREE from 'three';
import { smooth } from './world.js';
/** What the two headlamps throw on a place, for every shader that knows the one light that stands for both (beam in main.js). l: from the place to that light, dir: the way back along its beam, up: up, all in one kind of axes. Each lamp is an arm's length to either side and has a bright middle in a soft field, both wider than high, and the field reaches further up than down (trees and signs). So she lights little right before the bumper, more and more up to ten metres, and what stands there all the way up. */
export const BEAMS = `
  float beams(vec3 l, vec3 dir, vec3 up){ float q = dot(l, dir), c = dot(dir, up), f = max(q, .05), y = (dot(l, up)-q*c)*inversesqrt(max(1.-c*c, .01)), v = -y/f, x = sqrt(max(dot(l, l)-q*q-y*y, 0.)); vec2 h = vec2(x-.60, x+.60)/f, k = v > 0. ? vec2(5., 60.) : vec2(34., 260.); v *= v; h *= h; vec2 a = exp(-h*3.2-v*k.x)*.78 + exp(-h*22.-v*k.y)*.50 + exp(-h*1.4-v*4.)*.030; return max(dot(a, vec2(.5))-.004, 0.)*step(.06, f); }`;      // x: how far to the side, either way, for the two lamps are alike. -.004: so the field has an end, fifty degrees to the side, and beyond it nobody has to work out how things shine in it
const MOST = 48, W = 8, LIT = [], HEAD = 0, TAIL = 1, ROOF = 2;
export function burn(m, on, brake) { let q = null; for (const l of LIT) if (l.m === m) q = l; if (!q) { if (!on && !brake) return; LIT.push(q = { m, on: 0, brake: 0, of: null, at: null }); } q.on = on || 0; q.brake = brake ? 1 : 0; }
/** Where her lamps are, in the axes of her body: [kind, x, y, z, her part, or the place where a blow puts it out]. The tail lamps are looked up in her red glass: its middle on either side. */
function lamps(m) {
  const S = m.S, L = [], H = S.head, r = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (const e of [1, -1]) L.push([HEAD, e * H[0], S.hub + H[1] - S.cg, S.zF - H[2] + 0.02, null]); m.pieces.forEach((p) => { if (p.what === 'roof lamp' || p.what === 'driving lamp' || p.what === 'spot lamp') L.push([ROOF, p.r[0], p.r[1], p.r[2] + 0.04, p]); });
  m.shell.traverse((q) => { if (q.name !== 'red' || !q.isMesh) return; const P = q.geometry.attributes.position.array; for (let i = 0; i < P.length; i += 9) if (P[i + 2] < 0) { const c = r[P[i] > 0 ? 0 : 1]; c[0] += P[i]; c[1] += P[i + 1]; c[2] += P[i + 2]; c[3]++; } }); for (const c of r) if (c[3]) L.push([TAIL, c[0] / c[3], c[1] / c[3] - S.cg, c[2] / c[3] - 0.03, null]); return L;
}
export class Halos {
  constructor(scene) {
    const g = this.g = new THREE.InstancedBufferGeometry(), b = this.b = new THREE.InstancedInterleavedBuffer(this.A = new Float32Array(MOST * W), W).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['a', 'b'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = 0;
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { fogD: { value: 0 }, dark: { value: 0 } },
      vertexShader: `attribute vec4 a, b; uniform float fogD, dark; varying vec2 vQ; varying vec3 vC;      // a: where, which kind. b: the way it shines, how strong
        void main(){ vec3 e = cameraPosition-a.xyz; float d = length(e), k = dot(e /= d, b.xyz), s, l; vQ = position.xy; vec3 c;
          if (a.w < .5 || a.w > 1.5) { float in_ = pow(max(k, 0.), 14.); s = .20+.10*smoothstep(0., .8, k)+.62*in_; l = smoothstep(.02, .55, k)*(.22+1.25*in_); c = a.w < .5 ? vec3(1., .80, .50) : vec3(1., .88, .66); }
          else { s = .17+.05*b.w; l = smoothstep(-.05, .60, k)*.60; c = vec3(1., .055, .025); }
          l *= b.w*dark*exp(-fogD*fogD*d*d); if (l < .004) { gl_Position = vec4(0., 0., 2., 1.); return; } vC = c*l; vec4 q = viewMatrix*vec4(a.xyz+e*min(.20, .3*d), 1.); q.xy += position.xy*s*(1.+.016*d); gl_Position = projectionMatrix*q; }`,
      fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float r = dot(vQ, vQ); if (r > 1.) discard; float o = 1.-r; gl_FragColor = vec4(vC*o*(exp(-r*5.)*.34 + exp(-r*46.)*1.5), 1.); }' });
    const o = this.mesh = new THREE.Mesh(g, m); o.frustumCulled = o.matrixAutoUpdate = false; o.renderOrder = 6; o.visible = false; scene.add(o);
  }
  put(e, L, way, much) { if (this.n >= MOST) return; const A = this.A, i = this.n++ * W, [k, x, y, z] = L; A[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; A[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; A[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; A[i + 3] = k; A[i + 4] = way * e[8]; A[i + 5] = way * e[9]; A[i + 6] = way * e[10]; A[i + 7] = much; }
  update(cam, air, red) {
    const c = air.L.value, l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b, dark = Math.max(smooth(0.40, 0.13, l), 0.6 * smooth(0.003, 0.010, air.fogD.value) * smooth(0.80, 0.50, l)), U = this.m.uniforms, E = cam.position; this.n = 0; let near = 22, back = null; red[0].w = red[1].w = 0; if (dark > 0.01) for (const q of LIT) {
      if (!q.on && !q.brake) continue; const m = q.m, root = m.root, p = root.position, far = Math.hypot(p.x - E.x, p.z - E.z); if (far > 260 || !root.parent) continue; if (q.of !== m.shell) { q.of = m.shell; q.at = lamps(m); } root.updateMatrix(); const e = root.matrix.elements;
      for (const L of q.at) { if (L[0] === HEAD) { if (q.on && m.dents.at(L[1], L[2] + m.S.cg, L[3]) < 0.2) this.put(e, L, 1, 1); } else if (L[0] === ROOF) { if (q.on > 1 && !L[4].gone) this.put(e, L, 1, 1.15); } else { const was = this.n; this.put(e, L, -1, q.brake ? 2 : 0.62); if (far < near) { near = far; back = was; } } }
      if (back !== null && far === near) for (let k = 0; k < 2; k++) { const i = (back + k) * W; if (back + k < this.n && this.A[i + 3] === TAIL) red[k].set(this.A[i], this.A[i + 1], this.A[i + 2], dark * (q.brake ? 0.70 : 0.10)); } }
    const on = this.n > 0; if (on) { this.g.instanceCount = this.n; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * W); this.b.needsUpdate = true; U.dark.value = dark; U.fogD.value = air.fogD.value; } if (this.mesh.visible !== on) this.mesh.visible = on;
  }
}
