/* What in the villages is only light, shade and smoke: the soft dark spots under people, animals and bananas, longer the lower the sun is; smoke from the cooking fires that drifts off with the wind; lamps at the doors when it gets dark, and the pool of light under each. Two drawing calls: one takes light away, the other one adds some. */
import * as THREE from 'three';
import { clamp, rng } from '../world.js'; import { LAMPS } from './kit91.js';
const QUAD = (n, vecs) => { const g = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedInterleavedBuffer(new Float32Array(n * vecs * 4), vecs * 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < vecs; i++) g.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(A, 4, i * 4)); g.instanceCount = 0; return { g, A, max: n, n: 0, w: vecs * 4 }; };
const FOG = { fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 1e4 } };

/** i0: where it stands, how high it is; i1: half as wide, how dark, slope of the ground along x and z. */
export class Spots {
  constructor(U, n = 220) {
    const q = this.q = QUAD(n, 2); this.U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uShade: { value: 0 }, ...FOG }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: this.U,
      vertexShader: `attribute vec4 i0, i1; uniform vec3 uSun; uniform float fogDensity; varying vec2 vQ; varying vec4 vS; varying float vK;
        void main(){ vec2 l = -normalize(uSun.xz + 1e-4); float cot = min(length(uSun.xz)/max(uSun.y, .05), 4.5), far = i0.w*cot, r = i1.x; vec2 n = vec2(-l.y, l.x); float a = mix(-1.6*r, far + 1.2*r, position.x*.5 + .5), b = position.y*(1.6*r + .10*far); vQ = vec2(a, b); vS = vec4(r, far, i0.w, cot); vec2 o = l*a + n*b; vec4 q = viewMatrix*vec4(i0.x + o.x, i0.y + dot(o, i1.zw) + .045, i0.z + o.y, 1.); gl_Position = projectionMatrix*q; vK = i1.y*exp(-fogDensity*fogDensity*q.z*q.z); }`,
      fragmentShader: `uniform float uShade; varying vec2 vQ; varying vec4 vS; varying float vK;
        void main(){ float r = vS.x, near = exp(-dot(vQ, vQ)/(r*r)*1.5)*.62; float t = clamp(vQ.x/max(vS.y, .01), 0., 1.), w = r*mix(.75, .95, t) + .05*vS.y*t, body = (1.-smoothstep(w*.35, w*1.15, abs(vQ.y)))*smoothstep(-r*.6, 0., vQ.x)*(1.-smoothstep(vS.y*.86, vS.y + r*.7, vQ.x))*mix(.62, .34, t); float a = vK*(1.-(1.-near)*(1.-body*uShade)); if (a < .012) discard; gl_FragColor = vec4(vec3(1.-a), 1.); }` });
    const o = this.mesh = new THREE.Mesh(q.g, m); o.frustumCulled = o.matrixAutoUpdate = false; o.renderOrder = 1; o.visible = false;
  }
  begin() { this.q.n = 0; }
  put(x, y, z, tall, r, dark, sx = 0, sz = 0) { const { q } = this; if (q.n >= q.max || dark < 0.02) return; q.A.array.set([x, y, z, tall, r, dark, sx, sz], q.n++ * 8); }
  end(sun, shade) { const { q } = this; this.U.uSun.value.copy(sun); this.U.uShade.value = shade; q.g.instanceCount = q.n; this.mesh.visible = q.n > 0; if (q.n) { q.A.clearUpdateRanges(); q.A.addUpdateRange(0, q.n * 8); q.A.needsUpdate = true; } }
}

const PUFFS = 11, HIGH = 9;      // so many puffs to a fire, and how high they rise, m
/** i0: where, which kind: 0 smoke, 1 a lamp, 2 the light on the ground under it; i1: size, dice, where the house stands (for the hour at which its lamp is lit). */
export class Air {
  /** fires: [{ s, d, y }], lamps: [{ s, d, y, s0, d0 }], as village.js lists them. */
  constructor(U, fires, lamps) {
    const R = rng(808), q = this.q = QUAD(fires.length * PUFFS + lamps.length * 2, 2), put = (...v) => q.A.array.set(v, q.n++ * 8); fires.forEach((f, k) => { for (let i = 0; i < PUFFS; i++) put(f.s, f.y + 0.3, -f.d, 0, 0.7 + 0.5 * R(), (i + 0.6 * R()) / PUFFS + k * 7, k, 0.6 + 0.4 * R()); }); for (const l of lamps) { put(l.s, l.y, -l.d, 1, 0.42, R(), l.s0, -l.d0); put(l.s, l.y - 1.38, -l.d, 2, 2.1, R(), l.s0, -l.d0); } q.g.instanceCount = q.n; q.A.needsUpdate = true;
    this.U = { uT: U.uT, uHour: U.uHour, uSmoke: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uWind: { value: 0.3 }, uFires: { value: 0 }, ...FOG }; this.fires = fires; this.lamps = lamps;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: this.U,
      vertexShader: `attribute vec4 i0, i1; uniform float uT, uWind, uFires, fogDensity; varying vec2 vQ; varying vec4 vS; ${LAMPS}
        void main(){ vQ = position.xy; vec3 c = i0.xyz, r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(0.,1.,0.); vec4 q; if (i0.w < .5) { float t = fract(uT*.050*(.8 + .4*i1.w) + i1.y), up = ${HIGH}.*pow(t, .82), dr = uWind*t*t*7.; c += vec3(.83*dr + .5*t*sin(uT*.31 + i1.y*40.), up, .56*dr + .5*t*cos(uT*.27 + i1.y*31.)); float s = i1.x*(.22 + 2.1*t), a = i1.y*50. + uT*.1, co = cos(a), si = sin(a); vec2 p = mat2(co, si, -si, co)*position.xy*s; vec3 e = normalize(cameraPosition - c); r = normalize(cross(u, e)); q = viewMatrix*vec4(c + r*p.x + cross(e, r)*p.y, 1.); vS = vec4(0., smoothstep(0., .10, t)*pow(1.-t, 1.4)*uFires*smoothstep(1.5, 5., distance(cameraPosition, c)), t, i1.y*9.); }
          else { float on = vlLamp(i1.zw), f = .90 + .10*sin(uT*9. + i1.y*50.)*sin(uT*5.3 + i1.y*20.); if (i0.w < 1.5) { vec3 e = cameraPosition - c; float d = length(e); c += e/d*.12; q = viewMatrix*vec4(c, 1.); q.xy += position.xy*i1.x*(1. + .012*d); } else q = viewMatrix*vec4(c + vec3(position.x, 0., position.y)*i1.x, 1.); vS = vec4(i0.w, on*f, 0., 0.); }
          if (vS.y < .004) { gl_Position = vec4(0., 0., 2., 1.); return; } vS.y *= exp(-fogDensity*fogDensity*q.z*q.z); gl_Position = projectionMatrix*q; }`,
      fragmentShader: `uniform vec3 uSmoke, uGlow; varying vec2 vQ; varying vec4 vS; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float r = dot(vQ, vQ); if (r > 1.) discard; if (vS.x < .5) { float k = n(vQ*2.1 + vS.w)*.65 + n(vQ*4.7 + vS.w*1.7)*.35, a = smoothstep(1., .05, r + (k - .5)*.9)*vS.y*mix(.42, .20, vS.z); if (a < .004) discard; gl_FragColor = vec4(uSmoke*a, a); } else if (vS.x < 1.5) { float a = exp(-r*9.)*.55 + exp(-r*160.)*6. ; gl_FragColor = vec4(vec3(1.,.55,.20)*a*vS.y*uGlow, 0.); } else gl_FragColor = vec4(vec3(1.,.50,.18)*(1.-r)*(1.-r)*.16*vS.y*uGlow, 0.); }` });
    const o = this.mesh = new THREE.Mesh(q.g, m); o.frustumCulled = o.matrixAutoUpdate = false; o.renderOrder = 4; o.visible = false;
  }
  /** D: the hour's light (hours.js): I, sun, A, sky. on: whether any of them is near enough to be seen. */
  update(sun, D, hour, gust, on) { this.mesh.visible = on; if (!on) return; const U = this.U, up = (a, b) => clamp((hour - a) / (b - a), 0, 1), cook = Math.max(up(5.6, 6.3) * (1 - up(8.2, 9.2)), 0.35 * up(11, 12) * (1 - up(13, 14)), up(15.6, 16.8) * (1 - up(20.4, 21.4))) * (1 - 0.9 * (D.rain || 0)); U.uFires.value = Math.max(0.18, cook); U.uSun.value.copy(sun); U.uWind.value = 0.25 + gust; const k = Math.min(1, D.I / 9); U.uSmoke.value.setRGB(...[0, 1, 2].map((i) => 0.52 * D.sky[i] * D.A + 0.16 * D.sun[i] * D.I * 0.36 * k)); U.uGlow.value.setScalar(1.25 - 0.5 * clamp(D.A / 0.4, 0, 1)); }
}
