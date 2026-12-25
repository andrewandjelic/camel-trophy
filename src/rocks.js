/* Granite: rounded boulders as they lie on and round a kopje, and the hills on the horizon.
 *
 *   const rocks = new Rocks({ height: (x, z) => y, U: sward.U, places: (R) => [{ x, z, r, flat }, ...] }); scene.add(rocks.group); rocks.update(cam, canvas.height);      // flat: 1 a boulder, 0.4 a whaleback one can drive over. rocks.list: [{ x, y, z, r, flat, q }] to run into
 *   grove.casters.push(...rocks.casters());      // their shadows far off (acacia.js)
 *   scene.add(hills({ x, z, U: sward.U })); */
import * as THREE from 'three';
import { rng, clouds, texture, STAND } from './grass.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V = (x, y, z) => new THREE.Vector3(x, y, z);

/** The skin of the granite, 1 cm a texel: slope along both sides, height, large pale and dark patches. */
let SKIN = null; const skin = () => { if (SKIN) return SKIN; const n = 256, H = clouds(n, 41, [6, 14, 30, 64, 128], 0.72, 1.3), at = (x, y) => H[((y + n) % n) * n + (x + n) % n], sl = (f) => Float32Array.from({ length: n * n }, (_, i) => { const x = i % n, y = Math.floor(i / n); return clamp(f(x, y) * 5 + 0.5, 0, 1); }); return SKIN = texture(n, [sl((x, y) => at(x + 1, y) - at(x - 1, y)), sl((x, y) => at(x, y + 1) - at(x, y - 1)), H, clouds(n, 42, [3, 7, 15, 40], 0.6, 1.9)]); };
/** A boulder about 1 m in radius. Granite cracks along planes and then the edges weather off: a body cut by planes, its corners rounded, with a shell that has come loose in places. detail: 7 gives 1,280 triangles, 2 gives 180. */
export function boulder(seed, detail) {
  const R = rng(seed), any = (k) => (R() - 0.5) * k, cuts = Array.from({ length: 13 }, () => [V(any(2), any(1.5), any(2)).normalize(), 0.62 + 0.40 * R()]), axes = V(1.12, 0.66 + 0.24 * R(), 0.86 + 0.2 * R()), f = Array.from({ length: 9 }, () => R() * 9), shell = V(any(1), 0.6 + R(), any(1)).normalize();
  const wave = (d, k, o) => Math.sin(d.x * k + f[o]) * Math.sin(d.y * k * 1.13 + f[o + 1]) + Math.sin(d.z * k * 0.93 + f[o + 2]) * Math.sin(d.x * k * 0.71 - d.y * k * 0.6 + f[o]), t = V();
  const at = (d, out) => { let s = 0; for (const [n, o] of cuts) { const c = Math.max(0, d.dot(n)) / o; s += c ** 11; } let r = Math.min(1.25, s ** (-1 / 11)); r *= 1 + 0.045 * wave(d, 2.7, 0) + 0.018 * wave(d, 7.3, 3); r *= 1 - 0.055 * smooth(-0.02, 0.05, d.dot(shell) - 0.42 + 0.13 * wave(d, 3.9, 6)); return out.copy(d).multiplyScalar(r).multiply(axes); };
  const src = new THREE.IcosahedronGeometry(1, detail).attributes.position, id = [], P = [], N = [], seen = new Map(), d = V(), a = V(), b = V(), c = V(), u = V(), v = V();
  for (let i = 0; i < src.count; i++) { d.fromBufferAttribute(src, i).normalize(); const k = [d.x, d.y, d.z].map((q) => Math.round(q * 2000)).join(); if (!seen.has(k)) { seen.set(k, P.length / 3); at(d, a); u.set(0.31, 0.17, 0.93).cross(d).normalize(); v.crossVectors(d, u); at(t.copy(d).addScaledVector(u, 0.02).normalize(), b).sub(a); at(t.copy(d).addScaledVector(v, 0.02).normalize(), c).sub(a); b.cross(c).normalize(); P.push(a.x, a.y, a.z); N.push(b.x, b.y, b.z); } id.push(seen.get(k)); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(id); return g;
}
const PLACE = `
  attribute vec4 i0, i1, i2; varying vec3 vRo, vRn, vRl; varying vec4 vRh;      // i0: where, how large; i1: how it is turned; i2: ground at its foot, tone, how flat
  vec3 roTurn(vec3 v){ return v + 2.*cross(i1.xyz, cross(i1.xyz, v) + i1.w*v); }`;

export class Rocks {
  constructor({ height, places, U, seed = 5, kinds = 4 }) {
    this.group = new THREE.Group(); const R = rng(seed); this.list = places(R).map((p) => { const y = height(p.x, p.z), flat = p.flat || 0.8 + 0.2 * R(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.7 * flat ** 2, R() * TAU, (R() - 0.5) * 0.7 * flat ** 2, 'YXZ')); return { ...p, flat, y: y + p.r * flat * ((flat < 0.7 ? -0.30 : 0.05) + 0.22 * R()), g: y, q, kind: Math.floor(R() * kinds), tone: R() }; });
    this.U = { ...U, uGranite: { value: skin() } }; this.ball = new THREE.Sphere(); this.eye = V(); this.sets = []; const mat = this.material(), dep = this.depth();
    for (let k = 0; k < kinds; k++) for (const fine of [1, 0]) { const g = boulder(40 + k * 7, fine ? 7 : 2), n = Math.max(8, this.list.filter((r) => r.kind === k).length); for (const name of ['i0', 'i1', 'i2']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); } g.instanceCount = 0; const o = new THREE.Mesh(g, mat), set = { g, o, n: 0, all: 0 }; o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = !!fine; o.receiveShadow = true; o.customDepthMaterial = dep; o.onBeforeShadow = () => { g.instanceCount = set.all; }; o.onBeforeRender = () => { g.instanceCount = set.n; }; this.group.add(o); this.sets.push(set); }
  }
  casters() { return this.list.filter((r) => r.r > 0.6).map((r) => ({ x: r.x, y: r.g, z: r.z, up: r.r * 0.35 * r.flat, r: r.r * 0.95, thick: r.r * 0.7 * r.flat, dark: 0.8 })); }
  material() {
    const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${PLACE}`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = roTurn(normalize(normal/vec3(1., i2.z, 1.)));').replace('#include <begin_vertex>', 'vec3 ro = roTurn(position*vec3(1., i2.z, 1.))*i0.w, transformed = i0.xyz + ro; vRo = transformed; vRn = objectNormal; vRl = position; vRh = vec4(transformed.y - i2.x, i2.y, normalize(ro.xz + 1e-4)*(.30 + .05*i0.w));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        #define TEX(m, u) texture2D(m, u)
        varying vec3 vRo, vRn, vRl; varying vec4 vRh; uniform sampler2D uGranite; vec3 roN; float roSun = 1.;${STAND}`)
        .replace('#include <map_fragment>', `
        { vec3 n = normalize(vRn), w = pow(abs(n), vec3(4.)); w /= w.x+w.y+w.z; vec3 p = vRo; vec4 a = texture2D(uGranite, p.zy*.40), b = texture2D(uGranite, p.xz*.40), c = texture2D(uGranite, p.xy*.40), A = texture2D(uGranite, p.zy*.083+.3), B = texture2D(uGranite, p.xz*.083), C = texture2D(uGranite, p.xy*.083+.6);      // seen from three sides, at two sizes
          vec4 f = a*w.x + b*w.y + c*w.z, g = A*w.x + B*w.y + C*w.z; vec3 s = w.x*vec3(0., a.y-.5 + 1.6*(A.y-.5), a.x-.5 + 1.6*(A.x-.5)) + w.y*vec3(b.x-.5 + 1.6*(B.x-.5), 0., b.y-.5 + 1.6*(B.y-.5)) + w.z*vec3(c.x-.5 + 1.6*(C.x-.5), c.y-.5 + 1.6*(C.y-.5), 0.); roN = normalize(n - (s - n*dot(s,n))*1.15);
          vec3 k = mix(vec3(.300,.258,.212), vec3(.430,.366,.300), f.z*.55 + vRh.y*.45); k = mix(k, vec3(.170,.148,.128), smoothstep(.42, .78, g.w*.8 + f.w*.2)*.50);      // pale grey granite with a little pink in it, and the dark skin that a few thousand years of sun give it
          float run = texture2D(uTufts, vRh.zw + vec2(vRh.y*3., p.y*.010)).a*.7 + f.w*.3; k = mix(k, vec3(.070,.062,.058), smoothstep(.58, .74, run)*smoothstep(.75, .25, n.y)*.55);      // where the rain runs down it has turned black
          k = mix(k, mix(vec3(.40,.385,.27), vec3(.46,.28,.10), step(.55, f.w)), smoothstep(.60, .74, f.z*.6 + g.z*.4)*.45*smoothstep(-.1, .5, n.y));      // lichen
          vec3 q = normalize(vec3(sin(vRh.y*40.), .35, cos(vRh.y*40.))); float d = abs(dot(vRl, q) - .18 + .22*(g.z-.5)), crack = (1.-smoothstep(.004, .020 + fwidth(d), d))*step(.4, fract(vRh.y*7.));      // many have a crack right through them
          k *= (.66 + .68*f.z)*(1.-.75*crack); k = mix(k, vec3(.33,.215,.13), smoothstep(.55, 0., vRh.x + (g.w-.5)*.7)*.55); diffuseColor.rgb = k*(1.-.45*smoothstep(.40, 0., vRh.x)); }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(roN, 0.)).xyz);')
        .replace('#include <lights_fragment_begin>', `{ float inside = 0.;
          #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
            { vec2 e = abs(vDirectionalShadowCoord[0].xy - .5); inside = 1.-smoothstep(.38, .47, max(e.x, e.y)); }
          #endif
          roSun = mix(svTrees(vRo + vec3(0., 1., 0.)), 1., inside); }
        ${THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= roSun;')}`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= .45 + .55*smoothstep(0., .7, vRh.x);'); }; m.customProgramCacheKey = () => 'granite'; return m;
  }
  depth() { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${PLACE}`).replace('#include <begin_vertex>', 'vec3 transformed = i0.xyz + roTurn(position*vec3(1., i2.z, 1.))*i0.w;'); }; m.customProgramCacheKey = () => 'graniteshadow'; return m; }
  /** Only what is in the picture or near it, and nothing smaller than a pixel or two: what gets too small sinks into the ground before it is left out. */
  update(cam, high = 800) {
    const E = this.eye.setFromMatrixPosition(cam.matrixWorld), px = 2 * Math.tan(cam.fov * Math.PI / 360) / high; VIEW.setFromProjectionMatrix(MAT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const s of this.sets) s.n = 0; const late = [];
    const put = (r, s, k) => { const A = s.g.attributes, i = s.n++ * 4; if (i >= A.i0.array.length) { s.n--; return; } A.i0.array.set([r.x, r.y - (1 - k) * r.r, r.z, r.r * k], i); A.i1.array.set([r.q.x, r.q.y, r.q.z, r.q.w], i); A.i2.array.set([r.g, r.tone, r.flat, 0], i); };
    for (const r of this.list) { const d = Math.hypot(r.x - E.x, r.y - E.y, r.z - E.z), k = smooth(1.0, 2.4, r.r / (d * px)); if (k <= 0) continue; const s = this.sets[r.kind * 2 + (d < 14 + 22 * r.r ? 0 : 1)]; this.ball.center.set(r.x, r.y, r.z); this.ball.radius = r.r * 1.4; if (VIEW.intersectsSphere(this.ball)) put(r, s, k); else if (d < 60) late.push([r, s, k]); }
    for (const s of this.sets) s.all = s.n; for (const [r, s, k] of late) { const n = s.n; s.n = s.all; put(r, s, k); s.all = s.n; s.n = n; }
    for (const s of this.sets) { s.o.visible = s.all > 0; for (const n of ['i0', 'i1', 'i2']) { const a = s.g.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, s.all * 4); a.needsUpdate = true; } }
  }
}

/** Hills 5 to 9 km off, three ranges behind each other. The air lies thickest over the plain, so their feet are lost in it and their tops stand out. */
export function hills({ x = 0, z = 0, U, seed = 9 }) {
  const R = rng(seed), P = [], N = [], I = [], n = 360, m = 9, ph = Array.from({ length: 24 }, () => R() * TAU), g = new THREE.BufferGeometry();
  const ridge = (a, l) => { let v = 0, q = 0.5; for (let o = 0; o < 6; o++) { const k = [2, 5, 11, 23, 47, 95][o]; v += q * (1 - Math.abs(Math.sin(a * k / 2 + ph[(o * 3 + l * 5) % 24] + 0.6 * Math.sin(a * (k + 1) + ph[(o + l) % 24])))); q *= 0.52; } return Math.max(0, v - 0.30) * 1.35; };      // sharp crests, wide feet; in places the plain runs through to the sky
  for (let l = 0; l < 3; l++) { const r0 = 5200 + l * 1700, deep = 1500, top = 330 + l * 190, v0 = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU, h = ridge(a, l) * top * (0.35 + 0.65 * smooth(-0.55, 0.5, Math.sin(a + ph[l]))); for (let j = 0; j <= m; j++) { const t = j / m, w = r0 + deep * t + 160 * Math.sin(a * 31 + j * 1.7 + l), y = h * Math.min(1, t * 1.15) ** 1.35 * (1 - 0.10 * Math.sin(a * 83 + j * 2.1) * (1 - t)) - 12; P.push(x + Math.cos(a) * w, y, z + Math.sin(a) * w); if (i < n && j < m) { const k = v0 + i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + m + 1, k + 1, k + m + 2); } } } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const mat = new THREE.MeshLambertMaterial({ color: '#8d7c58', side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHi = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHi;')
    .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace(/float fogFactor = 1\.0 - exp\([^;]*;/, 'float air = clamp(fogDensity*1200., 0., 1.4), fogFactor = clamp(1. - (.46 - .24*air)*smoothstep(-10., 260., vHi) * exp(-vFogDepth*.00006), 0., 1.);')); }; mat.customProgramCacheKey = () => 'hills';
  const o = new THREE.Mesh(g, mat); o.renderOrder = 7; o.frustumCulled = false; return o;
}
const VIEW = new THREE.Frustum(), MAT = new THREE.Matrix4();
