/* What everything in the villages is put together with. Kit collects corners and triangles: sheets that are bent into walls, roofs and limbs, boxes, rods, cards of leaves. Stock keeps many pieces, each in a fine and a coarse shape, in one long list, and every time the camera has moved it says which of their triangles are drawn: so all of it is one drawing call, however many pieces there are.
 * stuff(): the one material for all of it, lit like everything else in the game, with the pictures of skins.js on it. */
import * as THREE from 'three';
import { clamp } from '../world.js'; import { Look } from '../grass.js'; import { SKIN, COUNT, skins } from './skins.js'; import { ready } from '../ahead.js';
const TAU = Math.PI * 2, MEMO = new Map();
/** A colour as the graphics card gets it, the root of how much light it throws back, in a byte: the dark ones need the finer steps. */
const pale = (h) => { let v = MEMO.get(h); if (!v) { const c = new THREE.Color(h); MEMO.set(h, v = [c.r, c.g, c.b].map((q) => Math.sqrt(q) * 255)); } return v; };
/** Two colours, or one of them lighter and darker. */
export const tint = (a, b, t) => { const p = new THREE.Color(a).lerp(new THREE.Color(b), t); return '#' + p.getHexString(); }, shade = (a, k) => { const p = new THREE.Color(a).multiplyScalar(k); return '#' + new THREE.Color(Math.min(1, p.r), Math.min(1, p.g), Math.min(1, p.b)).getHexString(); };

export class Kit {
  constructor() { this.cuts = null; Object.assign(this, { P: [], N: [], U: [], A: [], B: [], K: [], C: [], I: [], X: [], cx: 0, cz: 0, lod: 1, gone: 255 }); this.pose(0, 0, 0); this.ink('#888888'); }
  get n() { return this.P.length / 3; }
  /** Where the next things stand: x, y, z, turned by yaw (0: x ahead, then to the left), size. */
  pose(x, y, z, yaw = 0, size = 1) { Object.assign(this, { px: x, py: y, pz: z, c: Math.cos(yaw), s: Math.sin(yaw), size }); return this; }
  /** What the next things are made of. a, b: their two colours; skin: which picture; sky: how much light from the sky they get; lamp: how much of the lamp of the house; leaf: 1 leaves, lit from all sides and with light coming through; 2 something that glows when the lamps are on; sway: how much the wind moves them. */
  ink(a, b = a, { skin = 'plain', sky = 1, lamp = 0, leaf = 0, sway = 0 } = {}) { this.a = pale(a); this.b = pale(b); this.skin = SKIN[skin]; this.sky = sky; this.lamp = lamp; this.leaf = leaf; this.sway = sway; return this; }
  /** One corner. own: things that differ from corner to corner: { sky, dark (0 to 1), sway, lamp }. x: more numbers for whoever needs them (people.js). */
  put(p, n, u, v, own) {
    const { c, s, size } = this, i = this.P.length / 3, k = own?.dark ?? 1; this.P.push(this.px + (c * p[0] + s * p[2]) * size, this.py + p[1] * size, this.pz + (c * p[2] - s * p[0]) * size); this.N.push((c * n[0] + s * n[2]) * 127, n[1] * 127, (c * n[2] - s * n[0]) * 127, (own?.sway ?? this.sway) * 127); this.U.push(u, v);
    this.A.push(this.a[0] * k, this.a[1] * k, this.a[2] * k, clamp(own?.sky ?? this.sky, 0, 1) * 255); this.B.push(this.b[0] * k, this.b[1] * k, this.b[2] * k, clamp(own?.lamp ?? this.lamp, 0, 1) * 255); this.K.push(this.skin, this.leaf, this.lod, this.gone); this.C.push(this.cx, this.cz); this.extra?.(p, own); return i;
  }
  tri(a, b, c) { this.I.push(a, b, c); }
  /** From here on it is another part of the thing, one that can move by itself. key: its name (give.js). */
  cut(key) { this.cuts?.push([key, this.n]); return this; }
  /** A sheet of nu by nv squares, f(u, v) gives each corner. Its outer side is the one from which u runs to the right while v runs up. uv(u, v): metres in the picture; own(u, v): as in put(). round: the two ends meet, so they are smoothed into each other. */
  sheet(nu, nv, f, { uv = (u, v) => [u, v], own, round = false, flip = false, us, vs } = {}) {
    const U = us || Array.from({ length: nu + 1 }, (_, i) => i / nu), V = vs || Array.from({ length: nv + 1 }, (_, i) => i / nv), w = U.length, h = V.length, G = []; for (const v of V) for (const u of U) G.push(f(u, v)); const at = (i, j) => G[j * w + i], first = this.n;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const l = round && i === 0 ? at(w - 2, j) : at(Math.max(0, i - 1), j), r = round && i === w - 1 ? at(1, j) : at(Math.min(w - 1, i + 1), j), a = at(i, Math.max(0, j - 1)), b = at(i, Math.min(h - 1, j + 1)), x = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], y = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const m = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), e = (flip ? -1 : 1) / m; n = m > 1e-9 ? [n[0] * e, n[1] * e, n[2] * e] : [0, 1, 0]; const q = uv(U[i], V[j]); this.put(at(i, j), n, q[0], q[1], own?.(U[i], V[j]));
    }
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = first + j * w + i, b = a + 1, c = a + w, d = c + 1; if (flip) this.I.push(a, c, b, b, c, d); else this.I.push(a, b, c, b, d, c); } return first;
  }
  /** A round body: rings [y, r] or [y, rx, rz, x, z], from below up. */
  lathe(rings, sides, { wide = 1, high = 1, own, bend, us } = {}) { const n = rings.length - 1, at = (v) => rings[Math.round(v * n)]; let l = 0; const L = rings.map((r, i) => (i ? (l += Math.hypot(r[0] - rings[i - 1][0], r[1] - rings[i - 1][1])) : 0)), R = Math.max(...rings.map((r) => r[1])); return this.sheet(sides, n, (u, v) => { const r = at(v), a = u * TAU, e = bend ? bend(a, r[0], v) : 1; return [Math.cos(a) * r[1] * e + (r[3] || 0), r[0], -Math.sin(a) * (r[2] ?? r[1]) * e + (r[4] || 0)]; }, { uv: (u, v) => [u * TAU * R / wide, L[Math.round(v * n)] / high], own, round: true, us }); }
  /** A body that lies along x: rings [x, y of its top, y of its underside, half as wide, z of its middle], from behind forwards. */
  loft(P, sides, { wide = 1, high = 1, own, us, from = 0 } = {}) { const n = P.length - 1; let l = 0; const L = P.map((p, i) => (i ? (l += Math.hypot(p[0] - P[i - 1][0], (p[1] + p[2] - P[i - 1][1] - P[i - 1][2]) / 2)) : 0)), R = Math.max(...P.map((p) => p[3])); return this.sheet(sides, n, (u, v) => { const p = P[Math.round(v * n)], a = u * TAU, c = Math.cos(a), s = Math.sin(a); return [p[0], (p[1] + p[2]) / 2 + (p[1] - p[2]) / 2 * c, (p[4] || 0) + p[3] * s]; }, { uv: (u, v) => [u * TAU * R / wide + from * 1.7, L[Math.round(v * n)] / high + from], own, round: true, us }); }
  /** A round bar through the points P: [x, y, z, r]. */
  tube(P, sides, { wide = 1, high = 1, own, close = true } = {}) {
    const n = P.length - 1, T = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }); let l = 0; const L = P.map((p, i) => (i ? (l += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2])) : 0));
    const X = T.map((t) => { const o = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [o[1] * t[2] - o[2] * t[1], o[2] * t[0] - o[0] * t[2], o[0] * t[1] - o[1] * t[0]], m = Math.hypot(...x) || 1; return x.map((q) => q / m); }), first = this.sheet(sides, n, (u, v) => { const i = Math.round(v * n), p = P[i], t = T[i], x = X[i], y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]], a = u * TAU, c = Math.cos(a) * p[3], s = Math.sin(a) * p[3]; return [p[0] + x[0] * c + y[0] * s, p[1] + x[1] * c + y[1] * s, p[2] + x[2] * c + y[2] * s]; }, { uv: (u, v) => [u * TAU * P[0][3] / wide, L[Math.round(v * n)] / high], own, round: true });
    if (close && P[n][3] > 0.004) { const p = P[n], m = this.put([p[0] + T[n][0] * p[3] * 0.4, p[1] + T[n][1] * p[3] * 0.4, p[2] + T[n][2] * p[3] * 0.4], T[n], 0.5, 0.5, own?.(0, 1)), o = first + n * (sides + 1); for (let i = 0; i < sides; i++) this.I.push(o + i, o + i + 1, m); } return first;
  }
  rod(a, b, r, sides = 4, o = {}) { return this.tube([[...a, r], [...b, o.r1 ?? r]], sides, o); }
  /** A box from corner to corner, without its lower side. */
  box(x0, x1, y0, y1, z0, z1, { wide = 1, low = false, own } = {}) { const F = (o, x, y, n) => { const w = Math.hypot(...x), h = Math.hypot(...y), k = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => this.put([o[0] + x[0] * a + y[0] * b, o[1] + x[1] * a + y[1] * b, o[2] + x[2] * a + y[2] * b], n, (a * w + o[0]) / wide, (b * h + o[1] + o[2]) / wide, typeof own === 'function' ? own(b) : own)); this.I.push(k[0], k[1], k[2], k[0], k[2], k[3]); }, X = x1 - x0, Y = y1 - y0, Z = z1 - z0; F([x1, y0, z1], [0, 0, -Z], [0, Y, 0], [1, 0, 0]); F([x0, y0, z0], [0, 0, Z], [0, Y, 0], [-1, 0, 0]); F([x0, y0, z1], [X, 0, 0], [0, Y, 0], [0, 0, 1]); F([x1, y0, z0], [-X, 0, 0], [0, Y, 0], [0, 0, -1]); F([x0, y1, z1], [X, 0, 0], [0, 0, -Z], [0, 1, 0]); if (low) F([x0, y0, z0], [X, 0, 0], [0, 0, Z], [0, -1, 0]); return this; }
  /** A flat card with a picture on it: its middle, half of it to the right (X) and up (Y). n: which way its light comes from, if not square to it. part: [u0, v0, u1, v1]. */
  card(m, X, Y, { n = null, part = [0, 0, 1, 1], own } = {}) { let q = n; if (!q) { q = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; const l = Math.hypot(...q) || 1; q = q.map((v) => v / l); } const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => this.put([m[0] + X[0] * a + Y[0] * b, m[1] + X[1] * a + Y[1] * b, m[2] + X[2] * a + Y[2] * b], q, a < 0 ? part[0] : part[2], b < 0 ? part[1] : part[3], own?.(b))); this.I.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
}

// ---------- the material ----------
/** The pictures of skins.js as one texture. After a lost WebGL context three.js sends it up again by itself, so it is kept. */
let TEX = null; const pictures = () => { if (TEX) return TEX; const t = TEX = new THREE.DataArrayTexture(ready('skins', skins), 256, 256, COUNT); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
/** The uniforms that everything shares: the pictures, the hour, how wet it is, the wind, and where the eye is. */
export const uniforms = () => ({ uSkins: { value: pictures() }, uDamp: { value: 0 }, uHour: { value: 12 }, uEye: { value: new THREE.Vector3() }, uNear: { value: 25 }, uT: { value: 0 }, uGust: { value: 0.3 } });
/** Whether the lamps of a house burn: from dusk on one after the other, each at a time of its own, until people go to bed; some before sunrise. uHour: the hour, c: where the house stands. */
export const LAMPS = `uniform float uHour; float vlLamp(vec2 c){ float q = fract(sin(dot(floor(c), vec2(12.99,78.23)))*43758.5), a = 17.02 + .62*q, b = 21.4 + 1.6*fract(q*7.3); return max(smoothstep(a, a + .10, uHour)*(1.-smoothstep(b, b + .1, uHour)), step(.55, q)*smoothstep(4.9, 5.0, uHour)*(1.-smoothstep(5.9, 6.1, uHour))); }`;
/** head, body: GLSL that puts a corner where it belongs: body has to declare vec3 objectNormal and vec3 transformed, and vKo.x for what is fading. tail: more for the pixels, after their colour is known. U: uniforms besides the common ones. */
export function stuff(name, U, { head = '', body, tail = '', frag = '', defines = {} }) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }); m.defines = { ...defines }; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 nv, ca, cb; attribute uvec4 k; varying vec4 vCa, vCb; varying vec3 vKo; varying vec2 vPic; varying float vLamp; ${LAMPS} ${head}`).replace('#include <beginnormal_vertex>', `vec4 k = vec4(k); vCa = ca; vCb = cb; vKo = vec3(1., k.xy); vPic = uv; vLamp = 0.; ${body}`).replace('#include <begin_vertex>', '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uSkins; uniform float uDamp; varying vec4 vCa, vCb; varying vec3 vKo; varying vec2 vPic; varying float vLamp; vec4 vlS; ${frag}`)
      .replace('#include <map_fragment>', `vlS = texture(uSkins, vec3(vPic, floor(vKo.y + .5))); { vec2 a = dFdx(vPic)*256., b = dFdy(vPic)*256.; float small = max(0., .5*log2(max(dot(a,a), dot(b,b)))), al = vlS.a*(1. + step(.5, vKo.z)*step(vKo.z, 1.5)*small*.22), f = fwidth(al); al = mix(smoothstep(.5-f, .5+f, al), min(1., al*1.1), min(1., small))*vKo.x; if (al < .04) discard; diffuseColor = vec4(mix(vCa.rgb*vCa.rgb, vCb.rgb*vCb.rgb, vlS.g)*vlS.r*2., al); }
        diffuseColor.rgb *= 1.-.34*uDamp; ${tail}`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; if (vKo.z < .5) { if (!gl_FrontFacing) normal = -normal; vec2 tx = dFdx(vPic)*256., ty = dFdy(vPic)*256.; float h = vlS.b*.012*(1.-smoothstep(.5, 1.6, sqrt(max(dot(tx,tx), dot(ty,ty))))); vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(-sy, normal), r2 = cross(normal, -sx); float d = dot(-sx, r1); vec3 g = sign(d)*(dFdx(h)*r1 + dFdy(h)*r2); normal = normalize(max(abs(d), 1e-9)*normal - g); }')
      .replace('#include <emissivemap_fragment>', 'if (vLamp > .001) totalEmissiveRadiance += (vKo.z > 1.5 ? diffuseColor.rgb*7. : diffuseColor.rgb*vec3(1.5,.72,.24)*vCb.a*vCb.a*2.2)*vLamp;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (vKo.z > .5 && vKo.z < 1.5) { float back = max(-dot(normal, directLight.direction), 0.), to = pow(max(-dot(geometryViewDir, directLight.direction), 0.), 3.); reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*vec3(1.2,1.15,.55)*RECIPROCAL_PI*(.04 + .34*back + .55*to)*vCa.a; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vCa.a; reflectedLight.directDiffuse *= .35 + .65*vCa.a;');
  }; m.customProgramCacheKey = () => 'village' + name; return m;
}
/** The same corners, seen from the sun. */
export function shadow(name, U, { head = '', body }) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 nv, ca, cb; attribute uvec4 k; varying vec3 vKo; varying vec2 vPic; varying float vLamp; ${LAMPS} ${head}`).replace('#include <begin_vertex>', `vec4 k = vec4(k); vKo = vec3(1., k.xy); vPic = uv; ${body}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uSkins; varying vec3 vKo; varying vec2 vPic;').replace('#include <alphatest_fragment>', 'if (texture(uSkins, vec3(vPic, floor(vKo.y + .5))).a < .5) discard;'); }; m.customProgramCacheKey = () => 'villageshadow' + name; return m;
}
/** Four small whole numbers for every corner, which the shader takes as such (uvec4). Taken as fractions, Direct3D needs a vertex shader of its own for them, and the browser only has that made when the first of these things comes into view: half a second in which everything stands. */
export const whole = (a) => Object.assign(new THREE.BufferAttribute(a, 4), { gpuType: THREE.IntType });
/** The corners of a Kit as the graphics card takes them. nv: the way a corner faces, and how much the wind moves it; under the name normal as well, or three.js would light every triangle by itself. */
export function buffers(q, g = new THREE.BufferGeometry()) { const A = (T, l, n, norm) => new THREE.BufferAttribute(new T(l), n, norm); g.setAttribute('position', A(Float32Array, q.P, 3)); const nv = A(Int8Array, q.N, 4, true); g.setAttribute('normal', nv); g.setAttribute('nv', nv); g.setAttribute('uv', A(Float32Array, q.U, 2)); g.setAttribute('ca', A(Uint8Array, q.A, 4, true)); g.setAttribute('cb', A(Uint8Array, q.B, 4, true)); g.setAttribute('k', whole(new Uint8Array(q.K))); if (q.C.length) g.setAttribute('c', A(Float32Array, q.C, 2)); return g; }

// ---------- many pieces, one call ----------
const NEAR = 25, BALL = new THREE.Sphere();
/** Where the camera is and what it sees, found out anew only when it has moved by a foot or turned by a degree (Look in grass.js), and how far off fine shapes give way to coarse ones: with a longer lens or a larger picture further. */
export class Eye {
  constructor(U) { this.U = U; this.look = new Look(); this.p = new THREE.Vector3(); this.near = NEAR; }
  get view() { return this.look.view; }
  moved(cam, high = 800, box = null, much = 1) { const at = `${box ? Math.round(box.x) + ',' + Math.round(box.y) : ''} ${much}`, m = this.look.moved(cam); if (!m && at === this.was) return false; this.was = at; this.U.uEye.value.copy(this.p.setFromMatrixPosition(cam.matrixWorld)); this.near = this.U.uNear.value = NEAR * clamp(0.4245 / Math.tan(cam.fov * Math.PI / 360) * clamp(high / 800, 0.8, 1.35), 0.75, 3); return true; }
}
/** How things stand still, or sway a little: vertex code for Stock. A fine shape goes as far off as the coarse one comes up behind it; what is small goes for good where it would be three pixels high. */
const STILL = { head: 'attribute vec2 c; uniform vec3 uEye; uniform float uNear, uT, uGust;', body: `
  float vlD = distance(uEye.xz, c); vKo.x = k.z > .5 ? 1.-smoothstep(uNear, uNear + 2.5, vlD) : smoothstep(uNear - 2.5, uNear, vlD); vKo.x *= 1.-smoothstep(k.w*2. - 7., k.w*2. - 1., vlD); vLamp = cb.a > 0. || k.y > 1.5 ? vlLamp(c) : 0.;
  vec3 objectNormal = nv.xyz, transformed = position; if (k.z < .5 && k.y > .5 && k.y < 1.5 && vKo.x < 1.) { vec2 o = position.xz-c; float l = length(o); transformed.xz -= o/max(l, .1)*min(.30*l, 1.3)*(1.-vKo.x); transformed.y -= .9*(1.-vKo.x); }      // the large leaves of a coarse crown come out of the fine one, which hides them until they are there for good. Half there and round it they stood against the sky like the ghost of a second tree
  if (nv.w > .004) { float w = nv.w*uGust; transformed += w*vec3(.10*sin(uT*1.5 + c.x + position.y*1.3) + .04*sin(uT*4.3 + position.x*3.), .03*sin(uT*3.1 + position.z*2.), .08*cos(uT*1.7 + c.y + position.y) + .03*sin(uT*5.1 + position.z*4.)); }` };
export class Stock {
  constructor(U) { this.kit = new Kit(); this.pieces = []; this.U = U; }
  /** One piece round x, y, z, r wide. fine, coarse: (kit) => builds it. cast: whether it throws a real shadow. gone: from how many metres on nobody sees it any more. rank: 0 always there, up to 1: what is left out first on a slow machine. */
  add(x, y, z, r, fine, coarse, { cast = true, gone = 500, rank = 0 } = {}) { const { kit } = this, p = { x, y, z, r, cast, gone: Math.min(gone, 504), rank }; kit.cx = x; kit.cz = z; kit.gone = Math.ceil(p.gone / 2); for (const [f, lod, key] of [[fine, 1, 'f'], [coarse, 0, 'c']]) { kit.lod = lod; const a = kit.I.length, n = kit.n, C = kit.cuts = []; f?.(kit); p[key] = [a, kit.I.length - a]; if (!C.length || C[0][1] > n) C.unshift(['', n]); p[key + 'v'] = C.map(([k, i], j) => [k, i, j + 1 < C.length ? C[j + 1][1] : kit.n]); } kit.cuts = null; this.pieces.push(p); return p; }
  /** The corners of a piece, for whoever moves it: as they were built, and where they are now. */
  corners_(p) { const g = this.mesh.geometry.attributes, a = p.fv[0][1], b = p.cv.at(-1)[2]; p.was ||= { P: g.position.array.slice(3 * a, 3 * b), N: g.normal.array.slice(4 * a, 4 * b) }; return { a, b, P: g.position, N: g.normal, was: p.was }; }
  sent({ a, b, P, N }) { P.addUpdateRange(3 * a, 3 * (b - a)); P.needsUpdate = true; N.addUpdateRange(4 * a, 4 * (b - a)); N.needsUpdate = true; }
  /** Puts a piece where f says: f(key) gives for each of its parts (Kit.cut) a function that changes a place and the way it faces, or null for where it was built. Only the corners of this piece are worked out and sent. */
  bend(p, f) {
    const C = this.corners_(p), { a, P, N, was } = C, q = [0, 0, 0], m = [0, 0, 0, 0], whole = (v) => Math.max(-127, Math.min(127, Math.round(v))); for (const [key, i0, i1] of [...p.fv, ...p.cv]) { if (i1 <= i0) continue; const h = f(key); if (!h) { P.array.set(was.P.subarray(3 * (i0 - a), 3 * (i1 - a)), 3 * i0); N.array.set(was.N.subarray(4 * (i0 - a), 4 * (i1 - a)), 4 * i0); continue; } for (let i = i0; i < i1; i++) { const u = 3 * (i - a), w = 4 * (i - a); for (let k = 0; k < 3; k++) q[k] = was.P[u + k]; for (let k = 0; k < 4; k++) m[k] = was.N[w + k]; h(q, m); for (let k = 0; k < 3; k++) P.array[3 * i + k] = q[k]; for (let k = 0; k < 4; k++) N.array[4 * i + k] = whole(m[k]); } } this.sent(C);
  }
  /** Grass that something has been pushed through stays as it lies, whatever else of the piece moves: f(x, y, z) says where a corner of it goes, or null. Only what is higher than low, and nothing of the parts that move by themselves. Without f it is as it was built. Says whether anything has changed. */
  dent(p, f, low) {
    const C = this.corners_(p), { a, P, was } = C; let any = false; if (!f) { const F = p.first; if (F) for (let j = 0; j < F.length; j++) if (was.P[j] !== F[j]) { P.array[3 * a + j] = was.P[j] = F[j]; any = true; } p.first = null; } else for (const [key, i0, i1] of [...p.fv, ...p.cv]) if (!key) for (let i = i0; i < i1; i++) { const j = 3 * (i - a); if (was.P[j + 1] < low) continue; const q = f(was.P[j], was.P[j + 1], was.P[j + 2]); if (!q) continue; p.first ||= was.P.slice(); for (let k = 0; k < 3; k++) P.array[3 * i + k] = was.P[j + k] = q[k]; any = true; } if (any) this.sent(C); return any;
  }
  /** Presses a piece down where f says, on top of what is pressed already: f(x, z, h) as pressed() in give.js returns it, h: so high above the ground a corner stood. Without f it stands again. */
  flatten(p, f, height) {
    const C = this.corners_(p), { a, b, P, N, was } = C; if (!f) { p.low = null; P.array.set(was.P, 3 * a); N.array.set(was.N, 4 * a); return this.sent(C); } const L = p.low ||= new Float32Array(b - a).fill(1); let any = false; for (let i = a; i < b; i++) { const j = i - a, x = was.P[3 * j], y = was.P[3 * j + 1], z = was.P[3 * j + 2], q = f(x, z, 1); if (!q) continue; const g = height(x, z), h = y - g; if (h < 0.03) continue; const [k, dx, dz] = f(x, z, h) || q; if (k >= L[j]) continue; L[j] = k; const e = 0.55 * h * (1 - k); P.array[3 * i] = x + dx * e; P.array[3 * i + 1] = g + h * k; P.array[3 * i + 2] = z + dz * e; N.array[4 * i + 3] = 0; any = true; } if (any) this.sent(C);
  }
  load(name = 'still') {
    const g = buffers(this.kit); this.all = new Uint32Array(this.kit.I); g.setIndex(this.index = new THREE.BufferAttribute(new Uint32Array(this.all.length), 1)); this.index.setUsage(THREE.DynamicDrawUsage); this.corners = this.kit.n; this.kit = null; const o = this.mesh = new THREE.Mesh(g, stuff(name, this.U, STILL)); o.customDepthMaterial = shadow(name, this.U, STILL); o.frustumCulled = o.matrixAutoUpdate = false; o.receiveShadow = true; o.visible = false; this.main = [0, 0]; this.dark = [0, 0];
    o.onBeforeRender = () => g.setDrawRange(...this.main); o.onBeforeShadow = () => g.setDrawRange(...this.dark); return o;
  }
  /** Which pieces are drawn, and how. eye, view: the camera and what it sees; near: up to where the fine shapes go; box: the square of real shadows. In the list first come those that are only seen, then those that are seen and throw a shadow, then those of which only the shadow is seen: so each of the two pictures finds what it needs in one piece. */
  update(eye, view, near, box, much = 1) {
    const S = [], C = [], L = []; let n = 0; this.much = much;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z); if (d > p.gone || p.rank > much) continue; BALL.center.set(p.x, p.y, p.z); BALL.radius = p.r; const seen = view.intersectsSphere(BALL); let dark = false; if (box && p.cast && d < 90) { const { X, Y, x, y, R } = box, u = p.x * X.x + p.y * X.y + p.z * X.z - x, v = p.x * Y.x + p.y * Y.y + p.z * Y.z - y; dark = Math.abs(u) < R + p.r && Math.abs(v) < R + 2 * p.r; }
      if (!seen && !dark) continue; const T = seen ? (dark ? C : S) : L; if (d < near + 2.5) T.push(p.f); if (d > near - 2.5) T.push(p.c);
    }
    const D = this.index.array, put = (T) => { const a = n; for (const [i, l] of T) { D.set(l < 40 ? this.all.subarray(i, i + l) : this.all.subarray(i, i + l), n); n += l; } return a; }; put(S); const a = put(C), b = n; put(L); this.main = [0, b]; this.dark = [a, n - a]; this.mesh.visible = n > 0; this.mesh.castShadow = n > a; if (n) { this.index.clearUpdateRanges(); this.index.addUpdateRange(0, n); this.index.needsUpdate = true; }
  }
  /** For her mirrors (../rear.js): the pieces that R sees. */
  aft(R) { const E = R.eye, much = this.much ?? 1; R.strew(this.mesh, this.all, this.pieces, (p, B) => { if (p.rank > much || Math.hypot(p.x - E.x, p.z - E.z) > p.gone) return false; B.center.set(p.x, p.y, p.z); B.radius = p.r; return true; }, this.U.uNear); }
}
