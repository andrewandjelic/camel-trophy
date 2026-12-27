/* The hills of the termites of north Australia, for 1986. Four kinds: 0 a craggy cone like a melted cathedral, grey crust with ochre patches where it was mended ([036] in design-1986/RECON.md); 1 a group of fluted columns, grey-pink; 2 a thin grey spike, dozens of them stand together on bare earth; 3 the magnetic kind, a blade like a tombstone whose thin edges point north and south.
 *
 *   const mounds = new Mounds({ height: (x, z) => y, U: what Rocks gets, places: [{ x, z, kind, size, yaw }, ...] }); scene.add(mounds.group);      // size: 1 for one as high as HILLS says; yaw: left out, a blade points north and the others as chance has it
 *   grove.casters.push(...mounds.casters());      // their shadows far off (acacia.js), before grove.load()
 *   mounds.update(cam, canvas.height, dt);      // before every picture
 *   mounds.list[i]: { x, z, r, h, kind, top, posts: [{ x, z, r }], soft }      // to run into: r round the whole, posts one by one (columns, a blade in a row). top: how high it reaches, in the world. soft: small enough to go to pieces under a truck
 *   mounds.burst(i, [vx, vy, vz])      // a truck has run over it: crumbs fly and stay lying, a stump is left. Says what broke, for dust and noise, or null. mounds.clear(): all stand again
 *
 * Every shape is there three times, from close by to far off, all of them in one book (acacia.js): four drawing calls for any number, and as many for their shadows. */
import * as THREE from 'three';
import { rng, clouds, STAND, Look } from './grass.js'; import { NOW } from './grade.js'; import { COMPASS } from './hours.js'; import { book, LOOK } from './acacia.js'; import { Quads } from './gums.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, abs, hypot, floor, max, min } = Math;
/** H: height as drawn, r: half its width at the bumper of a truck, m; both for size 1. px: how many pixels high one has to be to be drawn with every lump, and with the larger ones. */
export const HILLS = [{ name: 'cathedral', H: 2.8, r: 1.0, px: [150, 45] }, { name: 'columns', H: 1.9, r: 0.8, px: [150, 45] }, { name: 'spike', H: 1.1, r: 0.10, px: [75, 0] }, { name: 'magnetic', H: 2.0, r: 1.0, px: [150, 45] }];
const SHAPES = 4, SOFT = 1.3;      // SHAPES: of each kind. SOFT: up to this height a spike breaks under a truck, m (ASSUMED: one as high as the bonnet is as thick as a leg and as hard as brick)

// ---------- the shapes ----------
const H3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Noise in space, -1 to 1. */
const N3 = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = x - i, g = y - j, h = z - k, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), c = h * h * (3 - 2 * h), e = (p, q) => lerp(H3(i, j + p, k + q), H3(i + 1, j + p, k + q), a); return 2 * lerp(lerp(e(0, 0), e(1, 0), b), lerp(e(0, 1), e(1, 1), b), c) - 1; };
/** One tower: a skin round an axis, in n pieces round it and m up it. skin(a, t, p): where it is in the direction a at the share t of its height. lumps: how large (to the metre) and how deep the knobs on it are, and from how many pieces on they can be shown; what is smaller is left to the pixels. dome: from which share of its height on it closes, there the pieces are smaller. calm: how much shallower the knobs are at the top, for what is thin there. */
function tower(Q, n, m, skin, lumps, seed, what, dome = 1, calm = 0) {
  const wide = [], high = (u) => (dome === 1 ? u : u < 0.6 ? u / 0.6 * dome : dome + (1 - dome) * Math.sin((u - 0.6) / 0.4 * Math.PI / 2)), put = (a, t, out) => { skin(a, t, out); let d = 0; for (const [k, deep, fine] of lumps) if (fine <= n) d += deep * (abs(N3(out.x * k + seed, out.y * k * 0.8 + 7, out.z * k)) * 2 - 0.62); const s = smooth(1, 0.93, t) * (1 - calm * t) * d; out.x += cos(a) * 0.94 * s; out.z += sin(a) * 0.94 * s; out.y += 0.33 * s; return d; };
  for (let i = 0; i <= m; i++) { const t = high(i / m), ring = []; for (let j = 0; j <= n; j++) { const a = (j % n) / n * TAU, q = V(0, 0, 0), u = V(0, 0, 0), v = V(0, 0, 0), d = put(a, t, q); put(a + 0.05, t, u); if (t > 0.985) { put(a, t - 0.02, v); v.sub(q).negate(); } else { put(a, t + 0.015, v); v.sub(q); } u.sub(q); const N = v.cross(u); if (N.lengthSq() < 1e-14) N.set(0, 1, 0); N.normalize(); if (i === m) N.set(N.x * 0.4, 1, N.z * 0.4).normalize(); ring.push([q, N, clamp(0.62 + 3.2 * d, 0.25, 1), j / n]); } wide.push(ring); }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const [q, N, deep, u] = wide[i + a][j + b]; Q.corner(q, N, u, q.y, what, deep, 0, 0); } Q.n++; }
}
/** The four kinds. lod: 0 with every lump, 1 with the larger ones, 2 from far off. Heights come out as HILLS says; each reaches 35 cm into the ground. */
const BUILD = [
  (Q, R, lod) => {      // a cone that bulges at its foot and ends in a chimney, with ribs down its flanks and towers of its own leaning against it
    const H = HILLS[0].H, W = 1.02 + 0.18 * R(), f = [R() * TAU, R() * TAU, R() * TAU], ribs = 4 + floor(3 * R()), bx = (R() - 0.5) * 0.5, bz = (R() - 0.5) * 0.5, turn = (R() - 0.5) * 1.6, L = [[1.5, 0.13, 7], [3.4, 0.075, 15], [7.5, 0.038, 30]];
    tower(Q, [36, 16, 7][lod], [28, 11, 4][lod], (a, t, o) => { const r = W * (0.085 + 0.915 * (1 - t) ** 1.12) * (1 + 0.10 * sin(t * 8 + f[0]) * (1 - t)) * (1 + (1 - 0.75 * t) * (0.15 * cos(ribs * a + turn * t * 3 + f[1]) + 0.07 * cos((ribs + 3) * a + f[2]))) * (t > 0.96 ? Math.sqrt(max(0, 1 - ((t - 0.96) / 0.04) ** 2)) : 1); o.set(bx * t * t + cos(a) * r, t * (H + 0.35) - 0.35, bz * t * t + sin(a) * r); }, L, 10 * R(), 0);
    const n = 2 + floor(3 * R()), a0 = R() * TAU; for (let i = 0; i < n; i++) { const b = a0 + i / n * TAU + (R() - 0.5) * 0.8, h = H * (0.42 + 0.36 * R()), d = W * (0.50 + 0.16 * R()), r0 = 0.36 + 0.14 * R(), g = R() * TAU, out = 0.12 * R(), s = 10 * R(); if (lod === 2 && i > 1) break; tower(Q, [15, 8, 4][lod], [14, 6, 2][lod], (a, t, o) => { const r = r0 * (0.16 + 0.84 * (1 - t) ** 0.85) * (1 + 0.14 * cos(3 * a + g)) * (t > 0.92 ? Math.sqrt(max(0, 1 - ((t - 0.92) / 0.08) ** 2)) : 1), e = d * (1 - 0.28 * t) + out * t; o.set(cos(b) * e + cos(a) * r, t * (h + 0.35) - 0.35, sin(b) * e + sin(a) * r); }, L.slice(1), s, 0, 0.9); }
  },
  (Q, R, lod) => {      // six to nine columns of all heights, grown together at their feet
    const H = HILLS[1].H, n = 6 + floor(3.9 * R()), P = [], along = R() * TAU, ca = cos(along), sa = sin(along); for (let k = 0; k < 600 && P.length < n; k++) { const u = (R() - 0.5) * 1.35, v = (R() - 0.5) * 0.85, x = ca * u - sa * v, z = sa * u + ca * v; if (P.every((q) => hypot(q[0] - x, q[1] - z) > 0.30)) P.push([x, z]); }
    const s0 = 10 * R(), g0 = R() * TAU; tower(Q, [24, 10, 5][lod], [6, 3, 1][lod], (a, t, o) => { const u = cos(a), v = sin(a), r = (1.02 - 0.78 * t ** 0.62) * (1 + 0.12 * cos(3 * a + g0) + 0.07 * cos(5 * a - g0)); o.set((ca * u - sa * v * 0.72) * r, t * 0.92 - 0.35, (sa * u + ca * v * 0.72) * r); }, [[3.1, 0.07, 9], [6.5, 0.035, 20]], s0, 0.1);
    P.forEach(([x, z], i) => { const h = i ? H * (0.50 + 0.44 * R()) : H, r0 = (0.135 + 0.075 * R()) * (0.8 + 0.2 * h / H), k = 4 + floor(3 * R()), g = R() * TAU, lx = 0.14 * (R() - 0.5) + 0.05 * x, lz = 0.14 * (R() - 0.5) + 0.05 * z, s = 10 * R(), f = R() * TAU; if (lod === 2 && i > 4) return; tower(Q, [11, 6, 3][lod], [13, 5, 2][lod], (a, t, o) => { const r = r0 * (1 + 0.7 * Math.exp(-5 * t)) * (1 - 0.22 * t) * (1 + 0.10 * sin(t * 11 + f)) * (1 + 0.15 * cos(k * a + g + 1.5 * t)) * (t > 0.86 ? (lod === 2 ? 0.6 : Math.sqrt(max(0, 1 - ((t - 0.86) / 0.14) ** 2))) : 1); o.set(x + lx * t + 0.03 * sin(t * 7 + g) + cos(a) * r, t * (h + 0.35) - 0.35, z + lz * t + 0.03 * cos(t * 6 + g) + sin(a) * r); }, [[3.6, 0.050, 11], [8, 0.030, 11]], s, 0.1, 0.84); });
  },
  (Q, R, lod, no) => {      // one thin spike, or two or three from one foot
    const H = HILLS[2].H, n = [1, 1, 2, 3][no], a0 = R() * TAU; for (let i = 0; i < n; i++) { const b = a0 + i * 2.2, h = i ? H * (0.45 + 0.3 * R()) : H, d = n > 1 ? 0.085 : 0, r0 = (i ? 0.065 : 0.085) + 0.03 * R(), g = R() * TAU, lx = (R() - 0.5) * (no ? 0.34 : 0.12) + cos(b) * d, lz = (R() - 0.5) * (no ? 0.34 : 0.12) + sin(b) * d; tower(Q, lod ? 4 : 9, lod ? 3 : 10, (a, t, o) => { const r = r0 * ((1.06 - 0.80 * t) * (1 + 0.08 * sin(t * 13 + g)) + 0.5 * Math.exp(-9 * t)) * (t > 0.92 ? Math.sqrt(max(0, 1 - ((t - 0.92) / 0.08) ** 2)) : 1); o.set(cos(b) * d + lx * t + 0.025 * sin(t * 6 + g) + cos(a) * r, t * (h + 0.15) - 0.15, sin(b) * d + lz * t + sin(a) * r); }, [[6, 0.050, 9], [14, 0.030, 9]], 10 * R(), 0.2, 0.9, 0.85); }
  },
  (Q, R, lod) => {      // the blade: long along z, a foot thick below and a hand at the top, its sides nearly upright, its crest ragged like a broken comb
    const H = HILLS[3].H, L = 0.92 + 0.14 * R(), f = 10 * R(), tilt = (R() - 0.5) * 0.10, skew = (R() - 0.5) * 0.30; tower(Q, [48, 14, 6][lod], [15, 6, 3][lod], (a, t, o) => { const c = sin(a), s = cos(a), e = c, z = L * e * (1.03 + 0.06 * sin(t * 5 + f) - 0.05 * t * t), teeth = lod === 2 ? 0 : (0.5 + 0.5 * N3(z * 5 + f, 3, 0)) * 0.035 + (lod ? 0 : max(0, N3(z * 15 + f, 9, 0)) * 0.05), crest = 1 - 0.16 * abs(e) ** 5 - 0.05 * e * e + skew * 0.4 * e * (1 - 0.6 * e * e) - teeth * smooth(0.6, 1, t), x = (0.165 * (1 - 0.66 * t) + 0.06 * (1 - t) ** 4) * Math.sign(s) * abs(s) ** 0.5 * (t > 0.985 ? 0.4 : 1); o.set(x + tilt * t, (t * (H + 0.35)) * crest - 0.35, z); }, [[1.6, 0.040, 9], [5.0, 0.030, 30]], 10 * R(), 0.3, 0.9);
  },
];
/** All shapes of a kind, one grade of them. */
const grow = (kind, no, lod) => { const Q = new Quads(); BUILD[kind](Q, rng(1986 + 101 * kind + 13 * no), lod, no); return Q.geometry(); };
/** The crust close by, 90 cm that repeat without a seam: knobs of three sizes that lie against each other like cobbles, with dark cracks between them. Red, green: which way it slopes, blue: how high it stands, alpha: soft patches. */
let CRUST = null; function crust() {
  if (CRUST) return CRUST; const n = 256, R = rng(36), h = new Float32Array(n * n), E = clouds(n, 61, [2, 4, 9, 21], 0.6, 2.1), D = new Uint8Array(n * n * 4);
  for (const [k, deep] of [[9, 0.55], [19, 0.30], [43, 0.15]]) { const C = Array.from({ length: k * k }, () => [0.15 + 0.7 * R(), 0.15 + 0.7 * R(), 0.62 + 0.34 * R()]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * k, v = y / n * k, i = floor(u), j = floor(v); let b = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = C[((j + q + k) % k) * k + (i + p + k) % k], dx = i + p + c[0] - u, dy = j + q + c[1] - v, e = 1 - (dx * dx + dy * dy) / (c[2] * c[2]); if (e > b) b = e; } h[y * n + x] += deep * Math.sqrt(b); } }
  const at = (x, y) => h[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; D[k] = 255 * clamp((at(x + 1, y) - at(x - 1, y)) * 2.2 + 0.5, 0, 1); D[k + 1] = 255 * clamp((at(x, y + 1) - at(x, y - 1)) * 2.2 + 0.5, 0, 1); D[k + 2] = 255 * clamp(at(x, y) * 1.15, 0, 1); D[k + 3] = 255 * E[y * n + x]; }
  const t = CRUST = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------- how they look ----------
const PLACE = `
  attribute vec4 i0, i1, i2; ${LOOK} vec3 moP, moN; vec4 moA, moB, moC;      // i0: foot, and which way it is turned; i1: size, chance, share of it that is there, above which height it has broken off; i2: the slope it stands on, and its page
  vec3 moTurn(vec3 v){ float c = cos(i0.w), s = sin(i0.w); return vec3(c*v.x + s*v.z, v.y, c*v.z - s*v.x); }
  vec3 moPlace(){ look(position.x, i2.z, moA, moB, moC); vec3 p = moA.xyz; moN = moB.xyz; if (p.y > i1.w) { p.y = i1.w + .03*sin(p.x*60. + i1.y*9.) + .03*sin(p.z*47.); moN = normalize(vec3(.3*sin(p.x*90.), 1., .3*sin(p.z*80.))); } moP = p; p = moTurn(p)*i1.x; p.y += dot(p.xz, i2.xy)*(1.-smoothstep(.0, .9, p.y)); return i0.xyz + p; }`;      // on a slope its foot goes along with the ground, and further up it stands straight
export class Mounds {
  constructor({ height, U = {}, places, soil = [0.25, 0.17, 0.105], seed = 12 }) {
    this.group = new THREE.Group(); this.height = height; this.T = 0; const R = rng(seed), north = -COMPASS * Math.PI / 180; this.list = places.map(({ x, z, kind = 0, size = 1, yaw }, i) => { const K = HILLS[kind], e = 0.7 * K.r * size + 0.3, y = height(x, z), no = floor(SHAPES * R()), turn = yaw ?? (kind === 3 ? north + (R() - 0.5) * 0.16 : R() * TAU), h = K.H * size, slope = [(height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e)], c = cos(turn) * size, s = sin(turn) * size;
      const at = (a, b, r) => ({ x: x + c * a + s * b, z: z + c * b - s * a, r: r * size }), posts = kind === 3 ? [-0.8, -0.4, 0, 0.4, 0.8].map((b) => at(0, b, 0.20)) : [at(0, 0, K.r * (kind === 1 ? 0.9 : 0.85))]; return { i, x, z, y, r: K.r * size, h, kind, top: y + h, posts, soft: kind === 2 && h <= SOFT, no, size, yaw: turn, slope, tone: R(), cut: 99 }; });      // a blade turned by a few degrees from north, as compass and wind have it
    this.U = { ...U, uCrust: { value: crust() }, uSoil: { value: V(...soil) } }; this.eye = V(0, 0, 0); this.ball = new THREE.Sphere(); this.look = new Look(); this.sets = []; const all = (kinds, lod) => kinds.flatMap((k) => Array.from({ length: SHAPES }, (_, no) => grow(k, no, lod))), big = [0, 1, 3];
    const count = (f) => this.list.filter(f).length, make = (list, page, n) => { if (!n) return null; const [g, own] = book(list); const lay = (...names) => ({ n: 0, A: names.map((name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }) }), seen = lay('i0', 'i1', 'i2'), cast = lay('j0', 'j1', 'j2'), o = new THREE.Mesh(g, this.material(own)); o.customDepthMaterial = this.depth(own); o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true; o.onBeforeShadow = () => { g.instanceCount = cast.n; }; o.onBeforeRender = () => { g.instanceCount = seen.n; }; this.group.add(o); const s = { g, o, seen, cast, page, max: n }; this.sets.push(s); return s; };
    const nb = count((m) => m.kind !== 2), ns = count((m) => m.kind === 2), row = (k) => big.indexOf(k) * SHAPES; this.near = make(all(big, 0), row, nb); this.mid = make(all(big, 1), row, nb); this.thin = make(all([2], 0), () => 0, ns); this.far = make([...all(big, 2), ...all([2], 1)], (k) => (k === 2 ? big.length * SHAPES : row(k)), nb + ns);
  }
  /** Their shadows in the map of far shadows: a disc as high as their middle. */
  casters() { return this.list.filter((m) => m.h > 0.8).map((m) => ({ x: m.x, y: m.y, z: m.z, up: 0.38 * m.h, r: [0.62, 0.7, 1, 0.55][m.kind] * m.r, thick: 0.42 * m.h, dark: 0.85, stem: 0.6 * m.r })); }
  material(own) {
    const m = new THREE.MeshLambertMaterial({ alphaToCoverage: true }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.U, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        varying vec3 vMo, vMn, vMw; varying vec4 vMi, vMk;      // where on it and which way that faces, before it was turned and set down; where in the world; vMi: which kind, how deep in a crack, chance, share of it that is there; vMk: how it is turned, how high over the ground, round it${PLACE}`).replace('#include <beginnormal_vertex>', 'vec3 moAt = moPlace(), objectNormal = moTurn(moN);').replace('#include <begin_vertex>', 'vec3 transformed = moAt; vMo = moP*i1.x + vec3(i1.y*17., 0., i1.y*31.); vMn = moN; vMw = transformed; vMi = vec4(moA.w, moB.w, i1.yz); vMk = vec4(cos(i0.w), sin(i0.w), moP.y*i1.x, moC.x);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        #define TEX(m, u) texture2D(m, u)
        varying vec3 vMo, vMn, vMw; varying vec4 vMi, vMk; uniform sampler2D uCrust; uniform vec3 uSoil, uGo; uniform float uWet; vec3 moN; float moSun = 1., moSky = 1.;${STAND}`)
        .replace('#include <map_fragment>', `
        { vec3 n = normalize(vMn), w = pow(abs(n), vec3(4.)), p = vMo; w /= w.x+w.y+w.z; float px = length(fwidth(p)), go = clamp(log2(max(length(uGo)/px, 1.))*.6, 0., 2.), up = n.y, h = vMk.z, kind = vMi.x*10.;      // the knobs seen from three sides. go: softer where it runs past, as on film (rush() in granite.js)
          vec4 a = texture2D(uCrust, p.zy*1.1, go), b = texture2D(uCrust, p.xz*1.1, go), c = texture2D(uCrust, p.xy*1.1, go), A = texture2D(uCrust, p.zy*.27+.3), B = texture2D(uCrust, p.xz*.27+.1), C = texture2D(uCrust, p.xy*.27+.6), f = a*w.x + b*w.y + c*w.z, g = A*w.x + B*w.y + C*w.z;
          float rough = kind < .5 ? 1. : kind < 1.5 ? .75 : .6, deep = mix(1., smoothstep(.06, .56, f.b), rough), run = texture2D(uCrust, vec2(vMk.w*1.5, h*.07 + vMi.z)).a;      // run: where rain has run down it
          a.xy = a.xy*2.-1. + .5*(A.xy*2.-1.); b.xy = b.xy*2.-1. + .5*(B.xy*2.-1.); c.xy = c.xy*2.-1. + .5*(C.xy*2.-1.); vec3 s = w.x*vec3(0., a.y, a.x) + w.y*vec3(b.x, 0., b.y) + w.z*vec3(c.x, c.y, 0.); n = normalize(n - (s - n*dot(s,n))*1.05*rough); moN = vec3(vMk.x*n.x + vMk.y*n.z, n.y, vMk.x*n.z - vMk.y*n.x);
          vec3 k; float mend = smoothstep(.62, .70, g.a*.78 + .22*f.a + .16*(vMi.z-.5) - .16*smoothstep(1.2, 2.4, h));
          if (kind < .5) k = mix(mix(vec3(.078,.072,.050), vec3(.262,.246,.176), .6*f.b+.4*f.a), mix(vec3(.215,.150,.085), vec3(.455,.340,.205), .7*f.b+.3*f.a), mend);      // crust and mended patches: what [036] shows in the sun (#656f69, #a79573), turned round through this light
          else if (kind < 1.5) k = mix(vec3(.430,.340,.265), vec3(.270,.235,.195), smoothstep(.35,.75,run*.7+.3*g.a))*(.70+.50*f.a);
          else if (kind < 2.5) k = mix(vec3(.310,.272,.222), vec3(.195,.182,.156), smoothstep(.3,.7,g.a))*(.70+.50*f.a);
          else k = mix(vec3(.430,.375,.290), vec3(.150,.142,.120), smoothstep(.55,.85, run*.8 + .30*smoothstep(.5, 2., h) - .10))*(.76+.40*f.a);
          k *= mix(.34, 1., deep); moSky = mix(.62, 1., vMi.y)*mix(.70, 1., deep); k = mix(k, uSoil*(.7+.6*f.a), .75*smoothstep(.32, .02, h + .25*(g.a-.5)));      // rain splashes the ground up against its foot
          float wet = clamp(uWet*1.25-.25, 0., 1.); diffuseColor.rgb = k*(1.-.42*wet)*(1.-.40*smoothstep(.35, 0., h)); diffuseColor.a = vMi.w; if (diffuseColor.a < .03) discard; }`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(moN, 0.)).xyz);')
        .replace('#include <lights_fragment_begin>', `{ float inside = 0.;
          #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
            { vec2 e = abs(vDirectionalShadowCoord[0].xy - .5); inside = 1.-smoothstep(.38, .47, max(e.x, e.y)); }
          #endif
          moSun = mix(svTrees(vMw + vec3(0., 1.2, 0.)), 1., inside)*mix(.45, 1., vMi.y); }
        ${THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= moSun;')}`)
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= moSky*mix(.72, 1., smoothstep(0., vMi.x > .15 && vMi.x < .25 ? .3 : .7, vMk.z));
          #if NUM_DIR_LIGHTS > 0
          reflectedLight.indirectDiffuse += directionalLights[0].color*max(uSunW.y, 0.)*uSoil*(.5-.5*moN.y)*.8*moSky*diffuseColor.rgb*RECIPROCAL_PI;      // what the sunlit ground round about throws back: without it they stand black against the evening
          #endif`); }; m.customProgramCacheKey = () => 'mound'; return m;
  }
  depth(own) { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n#define i0 j0\n#define i1 j1\n#define i2 j2\n${PLACE}`).replace('#include <begin_vertex>', 'vec3 transformed = moPlace();'); }; m.customProgramCacheKey = () => 'moundshadow'; return m; }
  /** Which of them are drawn, and how finely: by how many pixels high they are. The coarser shape comes up behind the finer one before that goes. */
  update(cam, high = 800, dt = 1 / 60) {
    this.crumble(dt); if (!this.look.moved(cam) && !this.stale) return; this.stale = false; const VIEW = this.look.view, E = this.eye.setFromMatrixPosition(cam.matrixWorld), px = 2 * Math.tan(cam.fov * Math.PI / 360) / high / NOW.trees; for (const s of this.sets) s.seen.n = s.cast.n = 0;
    const add = (L, s, m, there, k) => { const i = L.n++ * 4; L.A[0].array.set([m.x, m.y - (1 - k) * m.h, m.z, m.yaw], i); L.A[1].array.set([m.size, m.tone, there, m.cut], i); L.A[2].array.set([m.slope[0], m.slope[1], s.page(m.kind) + m.no, 0], i); };
    for (const m of this.list) { const d = hypot(m.x - E.x, m.y + 0.5 * m.h - E.y, m.z - E.z), q = m.h / (d * px), k = smooth(1.0, 2.4, q); if (k <= 0) continue; const [a, b] = HILLS[m.kind].px, small = m.kind === 2, fine = small ? this.thin : this.near, next = small ? this.far : this.mid; this.ball.center.set(m.x, m.y + 0.45 * m.h, m.z); this.ball.radius = 0.6 * m.h + m.r;
      if (VIEW.intersectsSphere(this.ball)) { if (q > a) add(fine.seen, fine, m, smooth(a, 1.1 * a, q), k); if (q < 1.2 * a && q > b) add(next.seen, next, m, (1 - smooth(1.1 * a, 1.2 * a, q)) * (b ? smooth(b, 1.1 * b, q) : 1), k); if (b && q < 1.2 * b) add(this.far.seen, this.far, m, 1 - smooth(1.1 * b, 1.2 * b, q), k); }
      if (d < 70) { const s = q > 1.1 * a ? fine : q > b ? next : this.far; add(s.cast, s, m, 1, k); } }
    for (const s of this.sets) { s.o.visible = s.seen.n + s.cast.n > 0; s.o.castShadow = s.cast.n > 0; for (const L of [s.seen, s.cast]) if (L.n) for (const a of L.A) { a.clearUpdateRanges(); a.addUpdateRange(0, L.n * 4); a.needsUpdate = true; } }
  }

  // ---------- one goes to pieces ----------
  /** v: how fast whatever struck it was going, m/s. */
  burst(i, v = [0, 0, 0]) {
    const m = this.list[i]; if (!m || !m.soft || m.cut < 90) return null; const K = HILLS[m.kind], any = (k) => (Math.random() - 0.5) * k, go = hypot(v[0], v[2]), n = Math.round(14 + 22 * m.size); m.cut = (0.05 + 0.08 * Math.random()) * K.H; this.stale = true; this.dirt ||= this.crumbs();
    for (let j = 0; j < n; j++) { const u = Math.random(), a = Math.random() * TAU, s = (0.020 + 0.065 * Math.random() ** 2.2) * (0.8 + 0.5 * m.size), out = (0.4 + 0.10 * go) * Math.random(); this.drop(m.x + any(0.1), m.y + (0.1 + 0.85 * u) * m.h, m.z + any(0.1), (0.35 + 0.5 * Math.random()) * v[0] * (0.4 + 0.6 * u) + cos(a) * out, 0.3 + 0.14 * go * Math.random(), (0.35 + 0.5 * Math.random()) * v[2] * (0.4 + 0.6 * u) + sin(a) * out, s); }
    return { x: m.x, y: m.y, z: m.z, r: m.r, h: m.h, kind: m.kind };
  }
  /** One crumb, a lump of s metres: where, how fast. When it will strike the ground, and how high that is there, is worked out once; the graphics card does the rest. */
  drop(x, y, z, vx, vy, vz, s) { let t = 0, g = -1e9; for (let i = 0; i < 90; i++) { t += 0.02; g = this.height(x + vx * t, z + vz * t); if (y + vy * t - 4.905 * t * t < g + 0.3 * s) break; } const D = this.dirt, k = D.i % D.max * 4; D.A[0].array.set([x, y, z, this.T], k); D.A[1].array.set([vx, vy, vz, s], k); D.A[2].array.set([t, g, Math.random(), (0.12 + 0.5 * Math.random()) * Math.min(1, 0.25 * hypot(vx, vz))], k); D.i++; for (const a of D.A) a.needsUpdate = true; D.o.visible = true; D.g.instanceCount = Math.min(D.i, D.max); }
  crumbs() {
    const max = 480, g = new THREE.InstancedBufferGeometry(), src = new THREE.IcosahedronGeometry(1, 0), P = src.attributes.position.array.slice(); for (let i = 0; i < P.length; i += 3) { const k = 0.72 + 0.5 * H3(Math.round(P[i] * 9), Math.round(P[i + 1] * 9), Math.round(P[i + 2] * 9)); P[i] *= k * 1.15; P[i + 1] *= k * 0.72; P[i + 2] *= k; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', src.attributes.position);      // lit as if it were round: flat faces look like cut stone
     const A = ['c0', 'c1', 'c2'].map((name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }); g.instanceCount = 0;
    const m = new THREE.MeshLambertMaterial(), own = this.dust = { uNow: { value: this.T }, uCrust: this.U.uCrust }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 c0, c1, c2; uniform float uNow; varying vec4 vCr; vec3 crTurn(vec3 v){ float t = min(max(uNow-c0.w, 0.), c2.x + c2.w), a = c2.z*40. + (3. + 9.*c2.z)*t, b = c2.z*70. + (2. + 7.*fract(c2.z*7.))*min(t, c2.x); v.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*v.xz; v.yz = mat2(cos(b), -sin(b), sin(b), cos(b))*v.yz; return v; }`)      // c0: from where and when, c1: how fast and how large, c2: when it strikes the ground, how high that is, chance, how long it rolls on
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = crTurn(normal);').replace('#include <begin_vertex>', 'float crT = uNow - c0.w, crF = min(crT, c2.x), crR = clamp(crT - c2.x, 0., c2.w); vec3 crP = c0.xyz + c1.xyz*(crF + .35*crR*(1. - .5*crR/max(c2.w, .001))) - vec3(0., 4.905*crF*crF, 0.); if (crT > c2.x) crP.y = c2.y + .30*c1.w; vec3 transformed = crP + crTurn(position)*c1.w; vCr = vec4(position*c1.w*2.6 + c2.z*9., c2.z);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCr; uniform sampler2D uCrust;').replace('#include <map_fragment>', 'vec4 crA = texture2D(uCrust, vCr.xy), crB = texture2D(uCrust, vCr.zy + .4); diffuseColor.rgb = mix(vec3(.190,.140,.092), vec3(.350,.275,.195), vCr.w)*(.45 + .5*crA.b + .5*crB.b);'); }; m.customProgramCacheKey = () => 'crumb';      // dry earth from its inside: lighter and warmer than its skin
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.visible = false; this.group.add(o); return { g, o, A, i: 0, max };
  }
  crumble(dt) { this.T += dt; if (this.dust) this.dust.uNow.value = this.T; }
  /** All of them stand again, and no crumb lies about. */
  clear() { for (const m of this.list) m.cut = 99; this.stale = true; if (this.dirt) { this.dirt.i = 0; this.dirt.g.instanceCount = 0; this.dirt.o.visible = false; } }
}
