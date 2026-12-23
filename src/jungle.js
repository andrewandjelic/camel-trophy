/* The rainforest. Near the camera, photo-scanned plants; past about 25 m the same plants as pictures, taken when the
 * game loads. The big trees are trunks drawn in code, crowned with pictures of leaf clusters. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, noise, rng, ROUTE, HALF } from './world.js';

const NEAR = 26, CELLS = 8, ATLAS = 2048;
// name, node letters, how much bigger than the potted specimen it grows here
const SPECIES = [
  ['fern_02', 'fern_02_b', 2.0, 'fern'], ['fern_02', 'fern_02_c', 2.2, 'fern'], ['fern_02', 'fern_02_a', 2.0, 'low'], ['fern_02', 'fern_02_d', 2.0, 'low'],
  ['pachira_aquatica_01', 'b', 2.6, 'big'], ['pachira_aquatica_01', 'c', 2.6, 'big'], ['shrub_02', 'shrub_02_b', 1.7, 'big'], ['shrub_02', 'shrub_02_d', 2.0, 'big'],
  ['calathea_orbifolia_01', 'calathea_orbifolia_01_b', 3.4, 'leaf'], ['calathea_orbifolia_01', 'calathea_orbifolia_01_c', 3.6, 'leaf'], ['calathea_orbifolia_01', 'calathea_orbifolia_01_d', 3.4, 'low'], ['anthurium_botany_01', 'anthurium_botany_04_d', 3.4, 'leaf'], ['anthurium_botany_01', 'anthurium_botany_05_e', 3.4, 'low'],
  ['weed_plant_02', 'weed_plant_02_c', 3.2, 'low'], ['weed_plant_02', 'weed_plant_02_d', 3.4, 'low'], ['shrub_03', 'shrub_03_c', 2.6, 'low'],
];
const TIME = { value: 0 }, GUST = { value: 0.3 }, CLOSE = { value: NEAR }, EYE = { value: new THREE.Vector3() };

// A plant takes over from its picture leaf by leaf, never all at once: first it grows in over the picture (k 0 to 1), then the picture goes.
const THERE = `
  float pH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float pN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(pH(i),pH(i+vec2(1,0)),f.x),mix(pH(i+vec2(0,1)),pH(i+vec2(1,1)),f.x),f.y); }
  float there(vec2 p, float k){ float n = pN(p); return smoothstep(n-.12, n+.12, k*1.24-.12); }`;
/** Wind and fading in. The shadow pass needs both as well, or leaves blow in and out of their own shadows. leaf: light comes through from behind. */
function plant(m, leaf) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: TIME, uG: GUST, uNear: CLOSE, uEye: EYE });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uG, uNear; uniform vec3 uEye; varying float vK; varying vec2 vPl;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vK = 1.; vPl = vec2(position.x*9.+position.z*5., position.y*11.-position.z*7.);
      #ifdef USE_INSTANCING
      { vec3 b = instanceMatrix[3].xyz; float k = position.y*position.y*.02; transformed.x += k*(sin(uT*1.6+b.x+position.y*2.)+.5*sin(uT*4.1+b.z*3.))*uG; transformed.z += k*cos(uT*1.9+b.z+position.x*3.)*uG; vK = smoothstep(uNear, uNear-2.5, distance(uEye.xz, b.xz)); }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK; varying vec2 vPl;' + THERE).replace('#include <alphatest_fragment>', `
      #ifdef USE_ALPHAMAP
      { vec2 dx = dFdx(vAlphaMapUv)*1024., dy = dFdy(vAlphaMapUv)*1024.; diffuseColor.a *= 1.+max(0., .5*log2(max(dot(dx,dx),dot(dy,dy))))*.22; }      // seen small, a leaf's outline is a blur: without this, plants thin out with distance
      #endif
      if (vK < .999) { float t = there(vPl, vK); if (t < .5) discard; diffuseColor.a *= t; }
      #include <alphatest_fragment>`);
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += directionalLights[0].color*diffuseColor.rgb*vec3(.55,.75,.25)*pow(max(dot(-normal, directionalLights[0].direction),0.),1.)*.16*dapple(vViewPosition, directionalLights[0].direction, directionalLights[0].color);\n#endif');
  }; m.customProgramCacheKey = () => 'plant' + !!leaf; return m;
}

/** One kind of thing that stands in many places, one drawing call for each of its parts. Written down anew every frame: first those in the picture, then those outside it
 *  whose shadow falls into it. The second lot is drawn into the shadow map and nowhere else. */
class Crowd {
  constructor(group, parts, n, tint) {
    this.n = n; this.seen = this.all = 0; this.late = [];
    this.m = parts.map((p) => { const im = new THREE.InstancedMesh(p.geo, p.mat, n); im.count = 0; im.frustumCulled = false; im.castShadow = p.cast !== false; im.receiveShadow = true; im.customDepthMaterial = p.depth; if (tint) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      im.onBeforeShadow = () => { im.count = this.all; }; im.onBeforeRender = () => { im.count = this.seen; }; group.add(im); return im; });
  }
  put(q, seen) { if (!seen) this.late.push(q); else if (this.all < this.n) this.write(q); }
  write(q) { const i = this.all++; for (const im of this.m) { q.m.toArray(im.instanceMatrix.array, i * 16); if (im.instanceColor) im.instanceColor.array.fill(q.sh, i * 3, i * 3 + 3); } }
  start() { this.all = 0; }
  done() { this.seen = this.all; for (const q of this.late) if (this.all < this.n) this.write(q); this.late.length = 0; for (const im of this.m) for (const a of [im.instanceMatrix, im.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.all * a.itemSize); a.needsUpdate = true; } }
}

export class Jungle {
  constructor(world) { this.w = world; this.group = new THREE.Group(); this.kinds = []; this.plants = []; this.trees = []; }
  async load(renderer) {
    const L = new GLTFLoader(), T = new THREE.TextureLoader(), names = [...new Set(SPECIES.map((s) => s[0]))];
    const files = Object.fromEntries(await Promise.all(names.map(async (n) => { const g = await L.loadAsync(`assets/plants/${n}/${n}.gltf`), a = await T.loadAsync(`assets/plants/${n}/textures/${n}_${n.startsWith('pachira') ? 'leaves_' : ''}alpha_1k.jpg`); a.flipY = false; a.anisotropy = 4; return [n, { g, a }]; })));
    const mats = {};
    for (const [file, node, scale, kind] of SPECIES) {
      const { g, a } = files[file], parts = []; let h = 0, r = 0; g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return; const hit = file.startsWith('pachira') ? o.name.endsWith('_' + node) : o.name.startsWith(node) || o.parent.name.startsWith(node); if (!hit) return;
        const geo = o.geometry.clone(), mw = o.matrixWorld.clone(), e = mw.elements; e[12] = e[13] = e[14] = 0; geo.applyMatrix4(mw.premultiply(new THREE.Matrix4().makeScale(scale, scale, scale))); geo.computeBoundingBox(); h = Math.max(h, geo.boundingBox.max.y); r = Math.max(r, geo.boundingBox.max.x, -geo.boundingBox.min.x, geo.boundingBox.max.z, -geo.boundingBox.min.z);
        const mn = o.material.name; if (!mats[mn]) { const m = mats[mn] = new THREE.MeshStandardMaterial({ map: o.material.map, normalMap: o.material.normalMap, roughness: 0.62, side: THREE.DoubleSide }); if (!mn.includes('bark')) { m.alphaMap = a; m.alphaTest = 0.45; if (file.startsWith('shrub_02')) m.color.set('#8fae62'); if (file.startsWith('anth')) m.color.set('#b9d79a'); if (file.startsWith('cala')) m.color.set('#b4d69a'); m.alphaToCoverage = true; } plant(m, !mn.includes('bark')); m.userData.depth = plant(new THREE.MeshDepthMaterial()); }
        parts.push({ geo, mat: mats[mn] });
      });
      if (!parts.length) throw new Error('no plant called ' + node);
      this.kinds.push({ node, kind, parts, h, r });
    }
    this.photograph(renderer); this.sow(); this.build();
  }

  // ---------- pictures of every plant, and of clusters of them, for use far away ----------
  photograph(renderer) {
    const rt = new THREE.WebGLRenderTarget(ATLAS, ATLAS, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }), S = ATLAS / CELLS, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -50, 50), R = rng(11), old = renderer.toneMapping;
    sc.add(new THREE.HemisphereLight('#ffffff', '#6d7a58', 2.6)); const sun = new THREE.DirectionalLight('#ffffff', 1.1); sun.position.set(0.4, 1, 0.6); sc.add(sun);
    const flat = new Map(), M = (m) => { if (!flat.has(m)) flat.set(m, new THREE.MeshLambertMaterial({ map: m.map, alphaMap: m.alphaMap, alphaTest: 0.4, side: THREE.DoubleSide, color: m.color })); return flat.get(m); };
    renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.setClearColor(new THREE.Color(0.035, 0.06, 0.02), 0); renderer.clear(); this.cells = [];
    const shot = (objs, w, h, y0) => { const i = this.cells.length, x = i % CELLS, y = Math.floor(i / CELLS); const g = new THREE.Group(); objs.forEach((o) => g.add(o)); sc.add(g); cam.left = -w / 2; cam.right = w / 2; cam.bottom = y0; cam.top = y0 + h; cam.position.set(0, 0, 0); cam.rotation.set(-0.12, 0, 0); cam.updateProjectionMatrix(); rt.viewport.set(x * S + 2, y * S + 2, S - 4, S - 4); rt.scissor.set(x * S + 2, y * S + 2, S - 4, S - 4); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam); sc.remove(g); this.cells.push({ w, h }); return i; };
    const inst = (k, m) => k.parts.map((p) => { const o = new THREE.Mesh(p.geo, M(p.mat)); o.matrixAutoUpdate = false; o.matrix.copy(m); return o; });
    renderer.autoClear = false;
    for (const k of this.kinds) { const s = Math.max(k.r * 2, k.h) * 1.04; k.cell = shot(inst(k, new THREE.Matrix4()), s, s, -0.02 * s); k.size = s; }
    const by = (n) => this.kinds.filter((k) => k.kind === n), pick = (a) => a[Math.floor(R() * a.length)], X = (p, e, s) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), new THREE.Vector3(s, s, s));
    // thickets: 7 m of undergrowth in one picture
    const big = by('big'), all = [...big, ...big, ...by('fern'), ...by('leaf')], keep = (x, k, s, lean) => { const m = Math.max(0, 3.4 - s * (k.r + k.h * lean)); return clamp(x, -m, m); };      // a plant that sticks out of the picture would be cut off dead straight
    this.thicket = []; for (let v = 0; v < 6; v++) { const o = []; for (let i = 0; i < 46; i++) { const k = pick(all), x = (R() - 0.5) * 5.0, y = Math.max(0, R() ** 1.5 * 4.4 * (1 - Math.abs(x) / 3.4) - 0.3); const z = (R() - 0.5) * 3, e = [(R() - 0.5) * 0.7, R() * 6.3, (R() - 0.5) * 0.7], s = Math.min(0.8 + R() * 0.7, 3 / k.r); o.push(...inst(k, X([keep(x, k, s, 0.2), y, z], e, s))); } this.thicket.push(shot(o, 7, 7, -0.1)); }
    // crown clusters: leaves on every side of a branch end
    this.crown = []; for (let v = 0; v < 8; v++) { const o = [], src = v < 5 ? big.slice(0, 2) : big.slice(2); for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 2.5, y = 2.6 + r * Math.sin(a) * 0.62; const k = pick(src), z = (R() - 0.5) * 2, e = [(R() - 0.5) * 1.6, R() * 6.3, (R() - 0.5) * 1.6], s = 0.42 + R() * 0.34; o.push(...inst(k, X([keep(r * Math.cos(a), k, s, 0.5), y, z], e, s))); } this.crown.push(shot(o, 7, 7, 0)); }
    this.frond = []; for (let v = 0; v < 2; v++) { const o = [], f = by('fern')[v]; for (let i = 0; i < 5; i++) o.push(...inst(f, X([0, 0.8, 0], [(R() - 0.5) * 0.3, i * 1.3, (R() - 0.5) * 0.3], 1.9))); this.frond.push(shot(o, 4.4, 4.4, 0)); }
    renderer.setRenderTarget(null); renderer.toneMapping = old; renderer.autoClear = true; renderer.setClearColor(0, 1); this.atlas = rt.texture;
  }

  // ---------- where everything grows ----------
  sow() {
    const w = this.w, R = rng(1993), n = Math.ceil(w.len / 10), q = {}; this.rows = []; const low = this.kinds.filter((k) => k.kind === 'low'), fern = this.kinds.filter((k) => k.kind === 'fern'), leaf = this.kinds.filter((k) => k.kind === 'leaf'), big = this.kinds.filter((k) => k.kind === 'big'), pick = (a) => a[Math.floor(R() * a.length)];
    const wide = (s) => 2.4 * (1 - smooth(60, 150, s)) + 2.6 * smooth(1296, 1312, s) + 1.8 * (1 - smooth(8, 16, Math.abs(s - ROUTE.rescue - 4))) + 1.2 * (1 - smooth(8, 16, Math.abs(s - ROUTE.bridge + 8)));
    const ok = (s, d, x, z, m) => { if (s < -2 || s > w.len + 2) return false; const rv = Math.abs(s - ROUTE.river - 5 * noise(d / 40, 5.5)); if (rv < 17 + m) return false; if (Math.abs(s - ROUTE.bridge) < 5.5 + Math.abs(d) * 0.16) return false; w.locate(x, z, q); return !q.far && Math.abs(Math.abs(q.d) - Math.abs(d)) < 2; };
    for (let i = 0; i < n; i++) {
      const row = { s: i * 10 + 5, plants: [], cards: [] }; this.rows.push(row);
      const card = (x, y, z, sz, cell, shade, face = 0, near = 0) => row.cards.push([x, y, z, sz, cell, shade, face, near, R()]);
      const put = (k, d, sc) => { const s = i * 10 + R() * 10, p = w.at(s, d); if (!ok(s, d, p.x, p.z, 0)) return; const y = w.height(p.x, p.z), sh = lerp(1, 0.45, smooth(5, 16, Math.abs(d))); row.plants.push({ k, x: p.x, y: y - 0.05, z: p.z, r: R() * 6.28, sc, tilt: (R() - 0.5) * 0.25, sh }); card(p.x, y - 0.05, p.z, k.size * sc, k.cell, sh, 0, 1); };
      for (const sd of [1, -1]) {
        const e = 3.5 + wide(i * 10 + 5), D = (a, b, pw = 1) => sd * (e + a + (b - a) * R() ** pw);
        for (let k = 0; k < 11; k++) put(pick(low), D(-0.3, 4), 0.8 + R() * 0.7); for (let k = 0; k < 7; k++) put(pick(fern), D(0.5, 9), 0.7 + R() * 0.7); for (let k = 0; k < 5; k++) put(pick(leaf), D(0.7, 8), 0.8 + R() * 0.7); for (let k = 0; k < 7; k++) put(pick(big), D(1.1, 9), 0.7 + R() * 0.9);
        const spot = (d, m) => { const s = i * 10 + R() * 10, p = w.at(s, d); return ok(s, d, p.x, p.z, m) ? { x: p.x, y: w.height(p.x, p.z), z: p.z, s, d } : null; };
        for (let k = 0; k < 9; k++) { const p = spot(D(4.6, 22, 1.4), 1); if (p) card(p.x, p.y - 0.4, p.z, 5 + R() * 4, pick(this.thicket), lerp(0.85, 0.34, smooth(8, 24, Math.abs(p.d)))); }
        for (let k = 0; k < 5; k++) { const p = spot(D(22, 75), 4); if (p) card(p.x, p.y - 1, p.z, 9 + R() * 8, pick(this.thicket), 0.30); }
        for (let k = 0; k < 2; k++) { const p = spot(D(1.6, 8), 1); if (p) { const h = 1.6 + R() * 3; this.trees.push({ ...p, h, r: 0.10, tf: 1, row: i }); card(p.x, p.y + h - 0.55, p.z, 4 + R() * 1.4, pick(this.frond), 0.9); } }          // tree ferns
        for (let k = 0; k < 6; k++) {
          const p = spot(D(1.4, 62, 1.35), 3); if (!p) continue; const ad = Math.abs(p.d), young = R() < 0.5, h = young ? 8 + R() * 9 : 22 + R() * 16, r = young ? 0.09 + R() * 0.12 : 0.24 + R() * 0.42; this.trees.push({ ...p, h, r, row: i, lean: (R() - 0.5) * 0.09, yaw: R() * 6.28, but: !young && r > 0.4 });
          if (ad < 14) w.trunks.push({ x: p.x, z: p.z, r: r * 1.15, s: p.s, d: p.d });
          const m = young ? 6 : 12, cr = young ? 1.7 : 4.8; for (let c = 0; c < m; c++) { const a = R() * 6.28, q2 = Math.sqrt(R()) * cr, top = h * (young ? 0.55 + 0.5 * R() : 0.72 + 0.33 * R()); card(p.x + Math.cos(a) * q2 - Math.sign(p.d) * 0, p.y + top - 2.5, p.z + Math.sin(a) * q2, (young ? 3.2 : 6) + R() * (young ? 2 : 4.5), pick(this.crown), lerp(0.55, 1, (top / h - 0.55) * 2) * 0.95, 1); }
        }
      }
    }
    // past both ends of the route the forest closes in, or the view back would open on bare land
    { const R3 = rng(77); for (const [s0, i, g] of [[0, 0, -1], [w.len, n - 1, 1]]) { const a = w.at(s0), row = this.rows[i];
      for (let k = 0; k < 190; k++) {
        const u = g * (5 + 85 * R3() ** 1.3), d = (R3() - 0.5) * 160, x = a.x + a.tx * u + a.tz * d, z = a.z + a.tz * u - a.tx * d, y = w.height(x, z); if (Math.abs(d) < 5 && Math.abs(u) < 24) continue;
        if (k < 130) { row.cards.push([x, y - 0.7, z, 6 + R3() * 7, this.thicket[k % 6], lerp(0.7, 0.32, Math.min(1, Math.abs(u) / 40)), 0, 0, R3()]); continue; }
        const h = 22 + R3() * 16; this.trees.push({ x, y, z, s: s0, d, h, r: 0.24 + R3() * 0.4, row: i, lean: (R3() - 0.5) * 0.09, yaw: R3() * 6.28, but: k % 3 === 0 });
        for (let c = 0; c < 12; c++) { const b = R3() * 6.28, q2 = Math.sqrt(R3()) * 4.8, top = 0.72 + 0.33 * R3(); row.cards.push([x + Math.cos(b) * q2, y + h * top - 2.5, z + Math.sin(b) * q2, 6 + R3() * 4.5, this.crown[Math.floor(R3() * 8)], lerp(0.55, 1, (top - 0.55) * 2) * 0.95, 1, 0, R3()]); }
      } } }
    // the bog, the climb and the river must always have something to winch from
    for (const [a, b] of [[356, 428], [1100, 1216], [908, 926], [560, 570], [1015, 1030], [700, 800], [160, 300]]) for (let s = a; s <= b; s += 11) for (const sd of [1, -1]) if (!w.trunks.some((t) => Math.abs(t.s - s) < 7 && Math.sign(t.d) === sd && Math.abs(t.d) < 8 && t.r > 0.2)) { const d = sd * (4.6 + R() * 1.6), p = w.at(s, d), y = w.height(p.x, p.z), h = 26 + R() * 10; this.trees.push({ x: p.x, y, z: p.z, s, d, h, r: 0.32 + R() * 0.12, row: clamp(Math.floor(s / 10), 0, n - 1), lean: (R() - 0.5) * 0.05, yaw: R() * 6, but: true }); w.trunks.push({ x: p.x, z: p.z, r: 0.42, s, d }); const row = this.rows[clamp(Math.floor(s / 10), 0, n - 1)]; for (let c = 0; c < 12; c++) { const q3 = R() * 6.28, r = Math.sqrt(R()) * 4.5; row.cards.push([p.x + Math.cos(q3) * r, y + h * (0.74 + 0.3 * R()) - 2.5, p.z + Math.sin(q3) * r, 6 + R() * 4, pick(this.crown), 0.6 + 0.4 * R(), 1, 0, R()]); } }
  }

  build() {
    // ----- the pictures, 30 m to a batch -----
    const quad = new THREE.PlaneGeometry(1, 1); quad.translate(0, 0.5, 0);
    const m = this.cardMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, map: this.atlas });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT: TIME, uG: GUST, uNear: CLOSE, uEye: EYE });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uNear; uniform vec3 uEye; attribute vec4 a, b; attribute float c; varying float vS, vH, vK; varying vec2 vC; uniform float uT, uG;')
        .replace('#include <uv_vertex>', `float cx = mod(b.x,${CELLS}.), cy = floor(b.x/${CELLS}.); vec2 u0 = uv; if (c > .5) u0.x = 1.-u0.x; vMapUv = (vec2(cx,cy) + (u0*${(ATLAS / CELLS - 6).toFixed(1)}+3.)/${(ATLAS / CELLS).toFixed(1)})/${CELLS}.; vS = b.y; vH = uv.y; vC = uv-.5;`)
        .replace('#include <beginnormal_vertex>', `vec3 toC = cameraPosition - a.xyz; toC.y *= b.z*.55; toC = normalize(toC); vec3 rt = normalize(cross(vec3(0.,1.,0.), toC)), upv = cross(toC, rt); vec3 objectNormal = normalize(rt*position.x*1.5 + upv*(position.y-.35)*1.3 + toC*.45 + vec3(0.,.35,0.));`)
        .replace('#include <begin_vertex>', `vK = b.w > .5 ? smoothstep(uNear-5., uNear-2.5, distance(uEye.xz, a.xz)) : 1.; vec3 transformed = a.xyz + (rt*position.x + upv*position.y)*a.w*step(.001, vK); transformed += rt*sin(uT*1.1+a.x+position.y)*uG*.05*position.y*position.y*a.w*.3;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS, vH, vK; varying vec2 vC;' + THERE)
        .replace('#include <map_fragment>', `vec4 t = texture2D(map, vMapUv); vec2 dx = dFdx(vMapUv)*${ATLAS}., dy = dFdy(vMapUv)*${ATLAS}.; float lod = max(0., .5*log2(max(dot(dx,dx),dot(dy,dy)))); t.a *= 1.+lod*.32; if (vK < .999) t.a *= there(vC*24., vK); diffuseColor = vec4(t.rgb/max(t.a > .0 ? 1. : 1., .001)*1.15*vS*mix(.38,1.,smoothstep(-.05,.6,vH)), t.a);`)
        .replace('#include <opaque_fragment>', 'outgoingLight *= 1.; \n#include <opaque_fragment>');
    };
    this.batches = []; const R = 3;
    for (let i = 0; i < this.rows.length; i += R) {
      const c = this.rows.slice(i, i + R).flatMap((r) => r.cards); if (!c.length) continue; const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.setAttribute('normal', quad.attributes.normal);
      g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(c.flatMap((k) => k.slice(0, 4))), 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(c.flatMap((k) => k.slice(4, 8))), 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(c.map((k) => k[8])), 1)); g.instanceCount = c.length;
      const b = new THREE.Box3(); for (const k of c) b.expandByPoint(new THREE.Vector3(k[0], k[1], k[2])); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 9; const o = new THREE.Mesh(g, m); o.userData.s = i * 10 + 15; this.group.add(o); this.batches.push(o);
    }
    // ----- trunks: plain, buttressed, and the fibrous stems of tree ferns -----
    const T = new THREE.TextureLoader(), t = (n, k) => { const x = T.load(`assets/tex/${n}_${k}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; if (k === 'diff') x.colorSpace = THREE.SRGBColorSpace; return x; };
    const mk = (n, col) => { const q = new THREE.MeshStandardMaterial({ map: t(n, 'diff'), normalMap: t(n, 'nor'), roughness: 0.92, color: col }); q.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvY = position.y*length(instanceMatrix[1].xyz);\n#endif').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vec2 su = vec2(floor(1.+length(instanceMatrix[0].xyz)*3.5), length(instanceMatrix[1].xyz)*.42); vMapUv *= su; vNormalMapUv *= su;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <map_fragment>', '#include <map_fragment>\n float mo = dN(vec2(vMapUv.x*2.,vY*.8))*.6+dN(vMapUv*7.)*.4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.105,.03), smoothstep(.42,.72,mo+.28*smoothstep(4.,0.,vY))*.75); diffuseColor.rgb *= mix(.45,1.,smoothstep(-.2,2.5,vY));'); }; return q; };
    const plain = new THREE.CylinderGeometry(0.55, 1, 1, 10, 5, true); plain.translate(0, 0.5, 0);
    const but = [[30, 22], [15, 9]].map(([nr, nh]) => { const g = new THREE.CylinderGeometry(0.62, 1, 1, nr, nh, true), p = g.attributes.position; g.translate(0, 0.5, 0); for (let i = 0; i < p.count; i++) { const y0 = p.getY(i), y = y0 ** 2, a = Math.atan2(p.getZ(i), p.getX(i)), f = Math.exp(-y * 14), k = (1 + f * 2.1 * Math.max(0, Math.cos(a * 5 + 0.5 * Math.sin(a * 2))) ** 3) * (0.62 + 0.38 * (1 - y)) / (0.62 + 0.38 * (1 - y0)); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i)); return g; });      // with buttress roots: from close by, and from 45 m on
    const M = [mk('bark_willow_02', '#8d8a7c'), mk('japanese_camphor_bark', '#9d8f80')], sets = [[plain, M[0], (q) => !q.tf && !q.but && q.r < 0.15], [plain, M[1], (q) => !q.tf && !q.but && q.r >= 0.15], [but[0], M[0], (q) => q.but, but[1]], [plain, new THREE.MeshStandardMaterial({ color: '#2b1c12', roughness: 1 }), (q) => q.tf]];
    const o = this.o = new THREE.Object3D(); o.rotation.order = 'YXZ'; for (const q of this.trees) { if (q.r > 0.2) for (let k = 0, y0 = q.y, e = q.r * (q.but ? 3 : 1.1); k < 10; k++) q.y = Math.min(q.y, Math.max(y0 - 2.5, this.w.height(q.x + Math.cos(k) * e, q.z + Math.sin(k) * e)));      // on a slope the roots go down to the low side
      o.position.set(q.x, q.y - 0.5, q.z); o.rotation.set(q.lean || 0, q.yaw || 0, 0); o.scale.set(q.r, q.h + 0.5, q.r); o.updateMatrix(); q.m = o.matrix.clone(); }
    this.stands = sets.map(([g, mat, f, far]) => { const list = this.trees.filter(f), C = (geo) => new Crowd(this.group, [{ geo, mat }], list.length); return { list, near: C(g), far: far && C(far) }; });
    // ----- lianas -----
    { const P = [], R2 = rng(4); for (const q of this.trees) if (!q.tf && q.h > 20 && Math.abs(q.d) < 26 && R2() < 0.7) for (let v = 0; v < 2; v++) { const a = R2() * 6.28, b = R2() * 6.28, r = q.r + 0.4 + R2() * 2.4, top = q.y + q.h * 0.8, pts = [[q.x + Math.cos(a) * r, top, q.z + Math.sin(a) * r], [q.x + Math.cos(b) * r * 0.7, q.y - 0.3, q.z + Math.sin(b) * r * 0.7]], bow = R2() * 2.4, rad = 0.018 + R2() * 0.03; let prev = null; for (let i = 0; i <= 9; i++) { const f = i / 9, c = [lerp(pts[0][0], pts[1][0], f) + Math.sin(f * 3.1) * bow, lerp(pts[0][1], pts[1][1], f), lerp(pts[0][2], pts[1][2], f) + Math.sin(f * 6.3 + a) * 0.4]; if (prev) for (let k = 0; k < 3; k++) { const e = (n) => [Math.cos(n * 2.09) * rad, Math.sin(n * 2.09) * rad], [x0, z0] = e(k), [x1, z1] = e(k + 1); P.push(prev[0] + x0, prev[1], prev[2] + z0, c[0] + x0, c[1], c[2] + z0, prev[0] + x1, prev[1], prev[2] + z1, prev[0] + x1, prev[1], prev[2] + z1, c[0] + x0, c[1], c[2] + z0, c[0] + x1, c[1], c[2] + z1); } prev = c; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); this.group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#3d3322', roughness: 1, side: THREE.DoubleSide }))); }
    // ----- the plants themselves -----
    for (const k of this.kinds) k.crowd = new Crowd(this.group, k.parts.map((p) => ({ ...p, depth: p.mat.userData.depth, cast: k.h > 0.3 })), 160, true);
  }

  /** What is drawn this frame. s: where the camera is along the route; sun: the square the shadow map covers; far: how far one sees in this haze. */
  update(cam, s, dt, gust, truck, sun, far) {
    TIME.value += dt; GUST.value = gust; const near = CLOSE.value = NEAR * clamp(0.466 / Math.tan(cam.fov * Math.PI / 360), 1, 1.6);      // a long lens brings pictures close enough to give them away
    this.fill(cam.position, s, far, near, VIEW.setFromProjectionMatrix(MAT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), sun, truck);
  }
  /** Pictures only, and in every direction: for the reflections, which look all round. */
  around(eye, s, far) { this.fill(eye, s, far, CLOSE.value = 1.5, null, null, null); }

  fill(eye, s, far, near, view, sun, truck) {
    EYE.value.copy(eye); const crowds = [...this.kinds.map((k) => k.crowd), ...this.stands.flatMap((t) => (t.far ? [t.near, t.far] : [t.near]))]; for (const c of crowds) c.start();
    const seen = (q, h, r) => { if (!view) return true; BALL.center.set(q.x, q.y + h / 2, q.z); BALL.radius = Math.hypot(h / 2, r); return view.intersectsSphere(BALL); };
    const casts = (q, h, r) => { if (!sun || !(h > 0.3)) return false; const { X, Y } = sun, R = sun.R + r, b = q.x * Y.x + q.y * Y.y + q.z * Y.z - sun.y; return Math.abs(q.x * X.x + q.z * X.z - sun.x) < R && b < R && b + h * Y.y > -R; };      // does the sun see any of it
    const add = (c, q, h, r) => { const v = seen(q, h, r); if (v || casts(q, h, r)) c.put(q, v); };
    for (let i = Math.max(0, Math.floor((s - near - 6) / 10)), end = Math.min(this.rows.length - 1, Math.floor((s + near + 6) / 10)); i <= end; i++) for (const p of this.rows[i].plants) {
      if ((p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 > near * near) continue;
      if (truck) { const f = Math.hypot(p.x - truck[0], p.z - truck[2]); if (f < 1.7 && 1 - f / 1.8 > (p.flat || 0)) { p.flat = 1 - f / 1.8; p.m = null; } }                     // driven over, it stays down
      if (!p.m) { const o = this.o; o.position.set(p.x, p.y, p.z); o.rotation.set(p.tilt, p.r, 0); o.scale.set(p.sc, p.sc * (1 - 0.85 * (p.flat || 0)), p.sc); o.updateMatrix(); p.m = o.matrix.clone(); }
      add(p.k.crowd, p, p.k.h * p.sc, p.k.r * p.sc);
    }
    for (const t of this.stands) for (const q of t.list) { const e = (q.x - eye.x) ** 2 + (q.z - eye.z) ** 2; if (e < far * far) add(t.far && e > 2025 ? t.far : t.near, q, q.h, 1); }
    for (const c of crowds) c.done(); for (const b of this.batches) b.visible = Math.abs(b.userData.s - s) < far + 15;
  }
}
const VIEW = new THREE.Frustum(), MAT = new THREE.Matrix4(), BALL = new THREE.Sphere();
void HALF;
