/* The rainforest. Near the camera, photo-scanned plants; past about 25 m the same plants as pictures, taken when the
 * game loads. The big trees are trunks drawn in code, crowned with pictures of leaf clusters. The verge, the leafy edge
 * of the forest, the climbers and the rows of trees that close it off behind are pictures too, made from the same plants. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { clamp, lerp, smooth, noise, rng, ROUTE, TRIAL, PLAIN, ROAM, ND, DD, across, ANDES, GULF } from './world.js'; import { TREES, edge, creek } from './yard.js'; import { CLOUD, SUNLIT } from './ground.js'; import { Timber, clump } from './timber.js'; import { SHOVE, SHOVED } from './brush.js'; import { LAID, MOVERS, Press } from './press.js'; import { clear } from './places/clearing.js'; import { jam } from './jam.js'; import { shoulder } from './shoulder.js'; import { cutBack } from './trail93.js';

const NEAR = 26, ATLAS = 4096;
// name, node letters, how much bigger than the potted specimen it grows here
const SPECIES = [
  ['fern_02', 'fern_02_b', 2.0, 'fern'], ['fern_02', 'fern_02_c', 2.2, 'fern'], ['fern_02', 'fern_02_a', 2.0, 'low'], ['fern_02', 'fern_02_d', 2.0, 'low'],
  ['pachira_aquatica_01', 'b', 2.6, 'big'], ['pachira_aquatica_01', 'c', 2.6, 'big'], ['shrub_02', 'shrub_02_b', 1.7, 'big'], ['shrub_02', 'shrub_02_d', 2.0, 'big'],
  ['calathea_orbifolia_01', 'calathea_orbifolia_01_b', 3.4, 'leaf'], ['calathea_orbifolia_01', 'calathea_orbifolia_01_c', 3.6, 'leaf'], ['calathea_orbifolia_01', 'calathea_orbifolia_01_d', 3.4, 'low'], ['anthurium_botany_01', 'anthurium_botany_04_d', 3.4, 'leaf'], ['anthurium_botany_01', 'anthurium_botany_05_e', 3.4, 'low'],
  ['weed_plant_02', 'weed_plant_02_c', 3.2, 'low'], ['weed_plant_02', 'weed_plant_02_d', 3.4, 'low'], ['shrub_03', 'shrub_03_c', 2.6, 'low'],
];
const TIME = { value: 0 }, GUST = { value: 0.3 }, CLOSE = { value: NEAR }, EYE = { value: new THREE.Vector3() }, WET = { value: 0.3 }, NOW = { value: new THREE.Matrix4() }, WAS = { value: new THREE.Matrix4() };

// ---------- what stands between the eye and what one looks at ----------
/** SEEN: her, and your co-driver while the eye shows him at work: where, and how much what hides them has thinned out, 0 to 1. Leaves within ROOM of the line from the eye to there melt away, the more the nearer they are to it, leaf by leaf as when a plant takes over from its picture (THERE). Worked out for corners and not for pixels, and what is gone is not drawn, so it costs nothing. The shadows stay, and so do the trunks: round those the eye goes by itself (eye.js). */
const SEEN = { value: [new THREE.Vector4(), new THREE.Vector4()] }, ROOM = 1.45, SEE = `
  uniform vec4 uSeen[2]; float inWay(vec3 P, float size){ float k = 1.; for (int i = 0; i < 2; i++) { vec4 s = uSeen[i]; if (s.w < .004) continue; vec3 a = s.xyz-uEye, p = P-uEye; float t = dot(p, a)/dot(a, a), r = length(p-a*clamp(t, 0., 1.)), R = ${ROOM}+size; k *= 1.-s.w*smoothstep(R, R*.62, r)*smoothstep(1., .84, t); } return k; }`;      // size: of a whole picture, which goes as one. .84: what stands right before her stays, for she stands in it
/** The same for a trunk, but only while your co-driver works: 1 it stands, 0 it is gone. For her none ever goes. foot: where it stands, r: how thick it is. It gets thin and is gone, within half a second: no pixel of it is thrown away, for that would cost a tile-based chip (Apple's) more than the trunk itself. */
const BARE = `
  uniform vec4 uSeen[2]; uniform vec3 uEye; float bare(vec3 foot, float r){ vec4 s = uSeen[1]; if (s.w < .004) return 1.; vec2 a = s.xz-uEye.xz, p = foot.xz-uEye.xz; float t = dot(p, a)/dot(a, a), R = .85+r; return 1.-s.w*smoothstep(R, R*.72, length(p-a*clamp(t, 0., 1.)))*smoothstep(1., .92, t); }`;

// ---------- light under a canopy ----------
// Every lit thing gets it, by patching three's own light loop as ground.js does. OPEN is a map of how much of the sky the leaves leave free: all of it over the road, little inside
// the forest. SUNS is the pattern of sun patches, read from a tile of 64 m instead of being worked out for every pixel. A material may define LIFT: how far a point has risen out of the dark below.
const K = THREE.ShaderChunk, share = (v) => { v.clone = () => v; return v; };      // three copies the uniforms of its own materials: these stay one and the same
const map = (n) => { const t = share(new THREE.DataTexture(new Uint8Array(n * n).fill(255), n, n, THREE.RedFormat)); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = t.needsUpdate = true; return t; };
/** In the Andes OPEN is the shade of the mountain in the cleft (shade94.js): red the sky, green the sun, and blue how high the shade reaches there (from -60 to 80 m), for walls: FACE, where a material names it, is the place before the wall that is asked instead. Above the walls it ends, for there lies the lid of the cleft (puna.js), which is not the ground that was measured. */
const pair = (n, m) => { const t = share(new THREE.DataTexture(new Uint8Array(n * m * 4).fill(255), n, m, THREE.RGBAFormat)); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
const SUNS = map(512), OPEN = ANDES ? pair(256, 512) : map(1024), BOX = share(new THREE.Vector4(0, 0, 1, 1)); SUNS.wrapS = SUNS.wrapT = THREE.RepeatWrapping;
/** On the savannah and in the Andes (HEAVEN) there are no leaves overhead, but clouds: SUNS is then the pattern of their shadows (clouds.js), and this is how far the wind has carried it, how wide it is, and how many of them have melted away (0 to 1). */
const HEAVEN = PLAIN || ANDES || GULF, DRIFT = share(new THREE.Vector4(0, 0, 6000, 0)); /** x: how much fresh snow lies on the land, 0 to 1 (flakes.js). y: from where on a lid lies over the cleft that knows nothing of the shade in it: beyond that metre, or below it where the number is negative; 0: there is none (Puna.enter). There it goes by the height up to which the shade reaches (shut_): with the whole sun on it a splinter of the lid shone behind the mouth of the cleft. -5000: she is at the coast (away() in puna.js), three hundred metres lower and four kilometres off, and no shade of the cleft gets there: by its height all of the dune lay in it. */
const LIE = share(new THREE.Vector4(0, 0, 0, 0)); export { SUNS, OPEN, BOX, DRIFT, LIE };
for (const id of ['physical', 'lambert']) Object.assign(THREE.ShaderLib[id].uniforms, { uSuns: { value: SUNS }, uOpen: { value: OPEN }, uBox: { value: BOX }, ...(HEAVEN && { uDrift: { value: DRIFT } }), ...(ANDES && { uLie: { value: LIE } }) });
K.lights_pars_begin = K.lights_pars_begin.replace('float dapple(', 'float dappleSlow(') + (HEAVEN ? `
  uniform sampler2D uSuns, uOpen; uniform vec4 uBox, uDrift; ${ANDES ? 'uniform vec4 uLie;' : ''}
  ${ANDES ? 'float lidded(vec3 w){ return max(smoothstep(18., 32., w.y), uLie.y > 1. ? smoothstep(uLie.y-3., uLie.y+1., w.x) : uLie.y < -1. ? smoothstep(3.-uLie.y, -1.-uLie.y, w.x) : 0.); }' : ''}
  #ifdef FACE
  float open(vec3 w){ return mix(texture2D(uOpen, (FACE - uBox.xy)*uBox.zw).r, 1., clamp((w.y+34.)/46., 0., .55)); }
  float shut_(vec3 w){ return 1.-smoothstep(-.5, 1., texture2D(uOpen, (FACE - uBox.xy)*uBox.zw).b*140.-60.-w.y); }
  #else
  float open(vec3 w){ return ${ANDES ? 'mix(texture2D(uOpen, (w.xz - uBox.xy)*uBox.zw).r, 1., lidded(w))' : 'texture2D(uOpen, (w.xz - uBox.xy)*uBox.zw).r'}; }
  ${ANDES ? 'float shut_(vec3 w){ if (uLie.y < -4000.) return 1.; vec4 o = texture2D(uOpen, (w.xz - uBox.xy)*uBox.zw); return mix(mix(o.g, 1.-smoothstep(-.5, 1., o.b*140.-60.-w.y), lidded(vec3(w.x, 0., w.z))), 1., smoothstep(18., 32., w.y)); }' : ''}
  #endif
  float dapple(vec3 vp, vec3 l, vec3 c){ vec3 w = cameraPosition - vp*mat3(viewMatrix), L = l*mat3(viewMatrix); return mix(texture2D(uSuns, (w.xz - L.xz*(w.y/max(.2,L.y)) - uDrift.xy)/uDrift.z).r, 1., uDrift.w)${ANDES ? '*shut_(w)' : ''}; }` : `
  uniform sampler2D uSuns, uOpen; uniform vec4 uBox;
  float open(vec3 w){ return texture2D(uOpen, (w.xz - uBox.xy)*uBox.zw).r; }
  float dapple(vec3 vp, vec3 l, vec3 c){ vec3 w = cameraPosition - vp*mat3(viewMatrix), L = l*mat3(viewMatrix); float o = open(w); return mix(.5, mix(texture2D(uSuns, (w.xz - L.xz*(w.y/max(.2,L.y)))/64.).r, 1., ${ROAM ? 'smoothstep(.6, 1., o)' : '0.'}), smoothstep(${CLOUD.map((v) => (v * SUNLIT).toFixed(3))}, max(c.r,c.b)))*o; }`);      // in the clearing no leaves are overhead, so no flecks either
/** Fresh snow on whatever faces up, but for the ground and the trucks, which know better where it lies. */
if (ANDES) for (const k of ['lights_lambert_fragment', 'lights_physical_fragment']) K[k] = `#if !defined(GROUND) && !defined(OWNSNOW)
  { float up_ = dot(normal, (viewMatrix*vec4(0.,1.,0.,0.)).xyz); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70,.74,.80), smoothstep(.02, .40, uLie.x*1.15*smoothstep(.10, .85, up_)-.10)*.96); }
#endif
` + K[k];
K.lights_fragment_end = `#define FREE
  float free = open(cameraPosition - vViewPosition*mat3(viewMatrix));
  #ifdef LIFT
    free = mix(free, 1., LIFT);
  #endif
  #ifdef RE_IndirectDiffuse
    irradiance *= free;
  #endif
  #ifdef RE_IndirectSpecular
    radiance *= free;
  #endif
` + K.lights_fragment_end;

// A plant takes over from its picture leaf by leaf, never all at once: first it grows in over the picture (k 0 to 1), then the picture goes.
const THERE = `
  float pH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float pN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(pH(i),pH(i+vec2(1,0)),f.x),mix(pH(i+vec2(0,1)),pH(i+vec2(1,1)),f.x),f.y); }
  float there(vec2 p, float k){ float n = pN(p); return smoothstep(n-.12, n+.12, k*1.24-.12); }`;
// What passes by faster than a pixel a frame is smeared along its way, as on film at 1/60 s: sharp leaves that jump from place to place are what one sees as flicker. The texture unit does it,
// by reading a strip instead of a square. go: over how many pixels.
const SMEAR = [`
  uniform mat4 uNow, uWas; varying vec2 vGo;
  void smear(vec3 p){ vec4 a = uNow*vec4(p,1.), b = uWas*vec4(p,1.); vGo = (a.xy/max(a.w,.1) - b.xy/max(b.w,.1))*a.w/vec2(projectionMatrix[0][0], projectionMatrix[1][1]); }`, `
  varying vec2 vGo;
  vec4 smear(sampler2D m, vec2 u, vec3 v, out float go){
    vec2 a = dFdx(u), b = dFdy(u), f = vGo/(v.z*abs(dFdx(v.x/v.z))); vec4 t = texture2D(m, u); go = length(f); if (go < .7) return t;
    vec2 g = (a*f.x + b*f.y)*min(1., 12./go); float p = a.x*a.x+b.x*b.x+g.x*g.x, q = a.x*a.y+b.x*b.y+g.x*g.y, r = a.y*a.y+b.y*b.y+g.y*g.y, k = .5*(p+r), d = sqrt(.25*(p-r)*(p-r)+q*q), h = .5*atan(2.*q, p-r); vec2 e = vec2(cos(h), sin(h));
    return mix(t, textureGrad(m, u, e*sqrt(k+d), vec2(-e.y, e.x)*sqrt(max(k-d, 0.))), smoothstep(.7, 1.5, go)); }`];
/** Wind and fading in. The shadow pass needs both as well, or leaves blow in and out of their own shadows. leaf: light comes through from above and behind, and a wet leaf mirrors a little of the sky. */
function plant(m, leaf) {
  const dark = m.isMeshDepthMaterial; m.defines = { LIFT: 'vUp' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, SHOVED, { uT: TIME, uG: GUST, uNear: CLOSE, uEye: EYE, uWet: WET, uSeen: SEEN });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + SHOVE + '\nuniform float uT, uG, uNear; uniform vec3 uEye; varying float vK, vUp; varying vec2 vPl;' + (dark ? '' : SEE)).replace('#include <begin_vertex>', `#include <begin_vertex>
      vK = 1.; vUp = 0.; vPl = vec2(position.x*9.+position.z*5., position.y*11.-position.z*7.);
      #ifdef USE_INSTANCING
      { vec3 b = instanceMatrix[3].xyz; float k = position.y*position.y*.02; transformed.x += k*(sin(uT*1.6+b.x+position.y*2.)+.5*sin(uT*4.1+b.z*3.))*uG; transformed.z += k*cos(uT*1.9+b.z+position.x*3.)*uG; vK = smoothstep(uNear, uNear-2.5, distance(uEye.xz, b.xz)); vUp = .25 + .55*smoothstep(0., 3., position.y*instanceMatrix[1].y);
        if (uTouch > 0. && distance(b.xz, uCarP[0].xz) < 6.4) { mat3 M = mat3(instanceMatrix); vec3 P = b + M*transformed; transformed += inverse(M)*(shove(P, b)-P)*uTouch; } ${dark ? '' : 'vK *= inWay((instanceMatrix*vec4(transformed, 1.)).xyz, 0.);'} }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet; varying float vK, vUp; varying vec2 vPl;' + THERE).replace('#include <alphatest_fragment>', `
      #ifdef USE_ALPHAMAP
      { vec2 dx = dFdx(vAlphaMapUv)*1024., dy = dFdy(vAlphaMapUv)*1024.; diffuseColor.a *= 1.+max(0., .5*log2(max(dot(dx,dx),dot(dy,dy))))*.22; }      // seen small, a leaf's outline is a blur: without this, plants thin out with distance
      #endif
      if (vK < .999) { float t = there(vPl, vK); if (t < .5) discard; diffuseColor.a *= t; }
      #include <alphatest_fragment>`);
    if (!leaf) return; Object.assign(s.uniforms, { uNow: NOW, uWas: WAS }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + SMEAR[0]).replace('#include <project_vertex>', '#include <project_vertex>\nsmear((modelMatrix*instanceMatrix*vec4(transformed, 1.)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + SMEAR[1]).replace('#include <map_fragment>', 'float go; diffuseColor *= smear(map, vMapUv, vViewPosition, go);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, min(.7, go*.12)));')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 thru = diffuseColor.rgb*vec3(.9,1.1,.35)*RECIPROCAL_PI, sky = hemisphereLights[0].skyColor*free; float grazing = 1.-saturate(dot(normal, geometryViewDir));
        reflectedLight.directDiffuse += directLight.color*thru*max(-dot(normal, directLight.direction), 0.)*.8;
        reflectedLight.indirectDiffuse += sky*thru*max(-dot(normal, hemisphereLights[0].direction), 0.)*.8 + getHemisphereLightRadiance(hemisphereLights[0], reflect(-geometryViewDir, normal), .55)*free*(.025+.22*pow4(grazing))*(.4+uWet); }`);
  }; m.customProgramCacheKey = () => 'plant' + !!leaf; return m;
}
/** The scans are finer than one ever gets to see here: points closer together than 4 cm become one. */
function thin(g, e = 0.04) {
  const P = g.attributes.position, U = g.attributes.uv, I = g.index.array, seen = new Map(), to = [], id = [], had = new Set();
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i) / e, P.getY(i) / e, P.getZ(i) / e, U.getX(i) * 20, U.getY(i) * 20].map(Math.round).join(); if (!seen.has(k)) seen.set(k, i); to.push(seen.get(k)); }
  for (let i = 0; i < I.length; i += 3) { const t = [to[I[i]], to[I[i + 1]], to[I[i + 2]]], k = [...t].sort().join(); if (new Set(t).size === 3 && !had.has(k)) { had.add(k); id.push(...t); } }
  g.setIndex(id); return g;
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

/** The light in which the plants are photographed, and what they are painted with there. */
const lit = (sc) => { const sun = new THREE.DirectionalLight('#fff', 2.0); sun.position.set(3, 12, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); sun.shadow.bias = -0.002; sc.add(new THREE.HemisphereLight('#fff', '#8a9a62', 1.9), sun); sc.fog = new THREE.Fog('#0b1407'); return sc; };
const leafy = (map, normalMap, alphaMap, color = '#fff') => new THREE.MeshStandardMaterial({ map, normalMap, alphaMap, alphaTest: alphaMap ? 0.4 : 0, side: THREE.DoubleSide, color, roughness: 0.5 }), grassy = () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }), woody = () => new THREE.MeshStandardMaterial({ color: '#4a3d2a', roughness: 0.9 });
/** Stand-ins for all of that, so that its shaders can be asked for while the plants are still on their way (ask() in early.js). */
export const sitters = () => { const sc = lit(new THREE.Scene()), t = new THREE.Texture(), g = new THREE.PlaneGeometry(), c = g.clone(); c.setAttribute('color', new THREE.Float32BufferAttribute(12, 3)); for (const [q, m] of [[g, leafy(t, t, t)], [g, leafy(t, t, null)], [c, grassy()], [g, woody()]]) { const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; sc.add(o); } return sc; };

export class Jungle {
  constructor(world) { this.w = world; this.U = { uPress: { value: null }, uPressBox: { value: new THREE.Vector4() }, uPressN: { value: new THREE.Vector3() }, uBody: { value: Array.from({ length: 2 * MOVERS }, () => new THREE.Vector4(1e6, 0, 0, 1)) } }; this.press = new Press(this.U); this.group = new THREE.Group(); this.kinds = []; this.trees = []; this.ferns = []; this.timber = new Timber(this); }      // ferns: the tree ferns of every row
  async load(renderer) {
    const L = new GLTFLoader(), T = new THREE.TextureLoader(), names = [...new Set(SPECIES.map((s) => s[0]))];
    const files = Object.fromEntries(await Promise.all(names.map(async (n) => { const g = await L.loadAsync(`assets/plants/${n}/${n}.gltf`), a = await T.loadAsync(`assets/plants/${n}/textures/${n}_${n.startsWith('pachira') ? 'leaves_' : ''}alpha_1k.jpg`); a.flipY = false; a.anisotropy = 4; return [n, { g, a }]; })));
    const mats = {};
    for (const [file, node, scale, kind] of SPECIES) {
      const { g, a } = files[file], parts = []; let h = 0, r = 0; g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return; const hit = file.startsWith('pachira') ? o.name.endsWith('_' + node) : o.name.startsWith(node) || o.parent.name.startsWith(node); if (!hit) return;
        const geo = o.geometry.clone(), mw = o.matrixWorld.clone(), e = mw.elements; e[12] = e[13] = e[14] = 0; thin(geo.applyMatrix4(mw.premultiply(new THREE.Matrix4().makeScale(scale, scale, scale)))); geo.computeBoundingBox(); h = Math.max(h, geo.boundingBox.max.y); r = Math.max(r, geo.boundingBox.max.x, -geo.boundingBox.min.x, geo.boundingBox.max.z, -geo.boundingBox.min.z);
        const mn = o.material.name; if (!mats[mn]) { const m = mats[mn] = new THREE.MeshLambertMaterial({ map: o.material.map, normalMap: o.material.normalMap, side: THREE.DoubleSide }); if (!mn.includes('bark')) { m.alphaMap = a; m.alphaTest = 0.45; m.color.set(file.startsWith('shrub_02') ? '#8fae62' : file.startsWith('shrub_03') ? '#7d9a58' : file.startsWith('anth') ? '#d2f0b4' : file.startsWith('cala') ? '#b4d69a' : '#fff'); m.alphaToCoverage = true; } plant(m, !mn.includes('bark')); m.userData.depth = plant(new THREE.MeshDepthMaterial()); }
        parts.push({ geo, mat: mats[mn] });
      });
      if (!parts.length) throw new Error('no plant called ' + node);
      this.kinds.push({ node, kind, parts, h, r });
    }
    this.photograph(renderer); this.canopy(); this.sow(); this.fringe(); if (!TRIAL) { clear(this); shoulder(this); cutBack(this); } this.build();
  }

  // ---------- pictures of every plant, and of tufts, boughs, thickets, crowns and rows of trees made of them ----------
  photograph(renderer) {
    const N = 2048, T = (n, o) => new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.LinearMipmapLinearFilter, ...o }), rough = T(256), pic = T(N, { type: THREE.HalfFloatType, generateMipmaps: true }), rt = this.rt ||= T(ATLAS, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, depthBuffer: false });
    const R = rng(11), px = new Uint8Array(4 * 256 ** 2), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -60, 60), old = renderer.toneMapping, by = (n) => this.kinds.filter((k) => k.kind === n), pick = (a) => a[Math.floor(R() * a.length)], any = (k) => (R() - 0.5) * k;
    // light from above with real shadows, some from below for what shines through leaves, and those further back in the dark: that is what makes a heap of leaves look deep
    lit(sc);
    const flat = new Map(), M = (m) => { if (!flat.has(m)) flat.set(m, leafy(m.map, m.normalMap, m.alphaMap, m.color)); return flat.get(m); };
    // twice the size and then halved, colour without its transparent surroundings; those take the colour of the leaves nearest to them, or small copies would get dark rims
    const copy = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, blending: THREE.NoBlending, uniforms: { t: { value: pic.texture }, k: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v; uniform vec2 k; void main(){ v = uv*k; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ vec4 c = textureLod(t, v, 1.), f = c; for (float l = 2.; l < 9. && f.a < .02; l++) f = textureLod(t, v, l); gl_FragColor = vec4(f.rgb/max(f.a, .001), c.a); }' }));
    renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.clear(); this.pics = []; this.atlas = rt.texture; const full = new Array(64).fill(0), C = ATLAS / 64;      // how far up each strip of the atlas is taken
    const take = (to, x, y, w, h, pw, ph) => { Object.assign(cam, { left: x, right: x + w, bottom: y, top: y + h }); cam.updateProjectionMatrix(); to.viewport.set(0, 0, pw, ph); renderer.setRenderTarget(to); renderer.clear(); renderer.render(sc, cam); };
    /** One picture: ppm pixels to the metre, the things in it leaning towards the viewer. A rough one first, to see how far the leaves reach: the frame goes round all of them. */
    const shot = (objs, ppm, lean = 0.12, last = false) => {
      const g = new THREE.Group(); g.rotation.x = lean; g.add(...objs); sc.add(g); g.updateMatrixWorld(true); new THREE.Box3().setFromObject(g).getBoundingSphere(BALL); const { x, y, z } = BALL.center, r = BALL.radius, q = r / 128; sc.fog.near = -z - r * 0.35; sc.fog.far = -z + r * 1.1;
      take(rough, x - r, y - r, 2 * r, 2 * r, 256, 256); renderer.readRenderTargetPixels(rough, 0, 0, 256, 256, px); let a = 256, b = 0, c = 256, d = 0; for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) if (px[(j * 256 + i) * 4 + 3]) { a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); d = j; }
      const gap = 3.5 * q + 2.5 / ppm, x0 = x - r + a * q - gap, y0 = y - r + c * q - gap, W = (b - a + 1) * q + 2 * gap, H = (d - c + 1) * q + 2 * gap, w = Math.ceil(W * ppm), h = Math.ceil(H * ppm); take(pic, x0, y0, W, H, w * 2, h * 2); sc.remove(g);
      const n = Math.ceil(w / C); let X = 0, Y = 1e9; for (let i = 0; i + n <= 64; i++) { const t = Math.max(...full.slice(i, i + n)); if (t < Y) { Y = t; X = i * C; } } if (Y + h > ATLAS || w * 2 > N || h * 2 > N) throw new Error(`picture ${this.pics.length} of the plants does not fit: ${w} x ${h}`); full.fill(Y + h, X / C, X / C + n); rt.texture.generateMipmaps = last; copy.material.uniforms.k.value.set(w * 2 / N, h * 2 / N); rt.viewport.set(X, Y, w, h); renderer.setRenderTarget(rt); copy.render(renderer);
      this.pics.push({ at: new THREE.Vector4(X / ATLAS, Y / ATLAS, w / ATLAS, h / ATLAS), m: new THREE.Vector4(x0, y0, W, H) }); return this.pics.length - 1;
    };
    const mesh = (geo, mat, m) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; if (m) { o.matrixAutoUpdate = false; o.matrix.copy(m); } return o; }, set = (k, p, e, s) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e, 'ZXY')), new THREE.Vector3(s, s, s)); return k.parts.map((q) => mesh(q.geo, M(q.mat), m)); };
    const heap = (n, from, f) => Array.from({ length: n }, () => set(pick(from), ...f())).flat(), some = (n, f) => Array.from({ length: n }, (_, i) => f(i)), big = by('big'), low = by('low'), leaf = by('leaf'), fern = by('fern'), node = (n) => this.kinds.find((k) => k.node.endsWith(n));
    // a clump of grass: bent blades, some of them dead. Broad ones, as they grow in the forest; thin ones would only flicker
    const green = grassy(), blades = (n, r0, h0, h1, wide = 1) => {
      const P = [], C = [], c = new THREE.Color(); for (let i = 0; i < n; i++) {
        const a = R() * 6.28, b = R() * 6.28, r = r0 * Math.sqrt(R()), h = lerp(h0, h1, R()), bow = h * (0.15 + 1.1 * R() ** 1.5), w = (0.006 + 0.008 * R()) * wide, ca = Math.cos(b), sa = Math.sin(b); c.setHSL(R() < 0.1 ? 0.11 : 0.23 + 0.06 * R(), 0.55, 0.075 + 0.085 * R()); let p = null;
        for (let k = 0; k <= 5; k++) { const t = k / 5, u = w * (1 - t ** 3), q = [Math.cos(a) * r + ca * bow * t * t, h * t - bow * 0.45 * t ** 3, Math.sin(a) * r + sa * bow * t * t]; const l = [q[0] - sa * u, q[1], q[2] + ca * u], m = [q[0] + sa * u, q[1], q[2] - ca * u]; if (p) { P.push(...p[0], ...p[1], ...l, ...l, ...p[1], ...m); for (let j = 0; j < 6; j++) C.push(c.r * (0.25 + 0.75 * t), c.g * (0.25 + 0.75 * t), c.b * (0.25 + 0.75 * t)); } p = [l, m]; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return mesh(g, green); };
    for (const k of this.kinds) k.pic = shot(set(k, [0, 0, 0], [0, 0, 0], 1), 95);
    this.tuft = [[80, 0.36, 0.15, 0.62], [90, 0.42, 0.1, 0.42], [44, 0.24, 0.3, 0.95, 1.5], [130, 0.55, 0.06, 0.28, 0.8]].map((b) => shot([blades(...b)], 420));
    this.tuft.push(...some(4, (v) => shot([blades(26, 0.35, 0.1, 0.4), ...heap(5, v < 2 ? [...fern, ...low.slice(0, 2)] : low.slice(2), () => [[any(0.7), 0, any(0.4)], [any(0.3), R() * 6.3, any(0.5)], (v < 2 ? 0.28 : 0.4) + 0.22 * R()])], 420)));
    this.creep = some(2, () => shot([blades(20, 0.6, 0.06, 0.26, 0.8), ...heap(34, low, () => [[any(1.5), -0.02, any(0.8)], [any(0.5), R() * 6.3, any(0.6)], 0.22 + 0.2 * R()])], 330));
    // boughs: leafy branch ends that spread from one point
    this.bough = some(8, (v) => shot(heap(v > 5 ? 7 : 11, v < 2 ? big.slice(0, 2) : v < 4 ? [...big, ...leaf] : v < 6 ? leaf : fern, () => { const a = any(2.6); return [[Math.sin(a) * 0.25, Math.cos(a) * 0.15, any(0.4)], [any(0.9), R() * 6.3, -a], 0.3 + 0.26 * R()]; }), 300));
    // branches that hang over the edge of the road, growing to the right
    const twig = woody(); this.branch = some(3, (v) => { const at = (t) => new THREE.Vector3(2.9 * t, 0.75 * Math.sin(t * 2.4) - 1.0 * t * t, 0.15 * Math.sin(t * 5 + v)); return shot([mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(some(8, (i) => at(i / 7))), 24, 0.016, 5), twig), ...some(15, (i) => { const t = 0.12 + 0.88 * i / 14, p = at(t); return set(pick(v === 1 ? big.slice(2) : big.slice(0, 2)), [p.x, p.y, p.z], [any(1.2), R() * 6.3, -1.5 - 1.1 * t + any(1.4)], 0.2 + 0.16 * R()); }).flat()], 230); });
    // climbers: big leaves laid like tiles up a trunk
    this.climb = some(3, () => shot(heap(16, [node('04_d'), node('05_e'), node('_01_c')], () => [[any(0.6), any(1.7), 0], [0.7 + any(0.5), R() * 6.3, any(1.6)], 0.2 + 0.14 * R()]), 300));
    this.thicket = some(6, () => shot(heap(150, [...big, ...big, ...fern, ...leaf], () => { const x = any(4.8); return [[x, Math.max(0, R() ** 1.4 * 3.9 * (1 - (x / 2.8) ** 2) - 0.3), any(2.6)], [any(0.9), R() * 6.3, any(0.9)], 0.36 + 0.36 * R()]; }), 115));
    this.frond = some(2, (v) => shot(some(6, (i) => set(fern[v], [0, 0, 0], [any(0.3), i * 1.3, any(0.3)], 1.9)).flat(), 90));
    // crowns: leaves on every side of a branch end, seen from below
    this.crown = some(6, (v) => shot(heap(130, v < 4 ? big.slice(0, 2) : big, () => { const a = R() * 6.28, r = Math.sqrt(R()) * 2.6; return [[r * Math.cos(a), r * Math.sin(a) * 0.62, any(2.6)], [any(2), R() * 6.3, any(2)], 0.24 + 0.26 * R()]; }), 80, -0.3, v === 5));
    // rows of whole trees that close the forest off behind, put together from the pictures taken so far
    const card = (i, x, y, z, s, c) => { const { at, m } = this.pics[i], g = new THREE.PlaneGeometry(m.z * s, m.w * s), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, at.x + u.getX(k) * at.z, at.y + u.getY(k) * at.w); g.translate(x, y, z); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rt.texture, alphaTest: 0.5, color: new THREE.Color(c, c, c) })); };
    this.wall = some(3, (v) => shot([...some(9, () => { const h = 13 + 11 * R(), g = new THREE.CylinderGeometry(0.12, 0.2 + 0.2 * R(), h, 6); g.translate(any(19), h / 2, any(5)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#17150d' })); }), ...some(74, () => { const x = any(20), t = R(), y = 0.5 + t * 22 * (1 - 0.35 * noise(x * 0.23 + v * 9, 3.3) ** 2 - 0.1 * R()); return card(pick(y < 5 ? this.thicket : this.crown), x, y, any(6), 1 + 0.7 * R(), lerp(0.3, 0.95, y / 22)); })], 28, 0, v === 2));
    renderer.setRenderTarget(null); renderer.toneMapping = old; renderer.autoClear = true; renderer.setClearColor(0, 1); rough.dispose(); pic.dispose();
  }

  /** The graphics driver has started anew and the pictures are gone. They are taken in full light, as the first time. */
  again(renderer) { for (const t of [SUNS, OPEN]) { t.image.data.fill(255); t.needsUpdate = true; } this.photograph(renderer); this.canopy(); }

  // ---------- how the light falls ----------
  canopy() {
    { const n = 512, D = SUNS.image.data, R = rng(7), L = [[7, 0.6], [35, 0.28], [122, 0.12]].map(([c, k]) => [c, k, Float32Array.from({ length: c * c }, R)]);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [c, k, V] of L) { const a = x / n * c, b = y / n * c, i = Math.floor(a), j = Math.floor(b), f = smooth(0, 1, a - i), g = smooth(0, 1, b - j), at = (p, q) => V[(q % c) * c + p % c]; v += k * lerp(lerp(at(i, j), at(i + 1, j), f), lerp(at(i, j + 1), at(i + 1, j + 1), f), g); } D[y * n + x] = 255 * smooth(0.36, 0.64, v); } SUNS.needsUpdate = true; }
    const w = this.w, n = OPEN.image.width, D = OPEN.image.data, q = {}, X = w.gw * w.cell, Z = w.gh * w.cell; BOX.set(w.gx0, w.gz0, 1 / X, 1 / Z);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { w.locate(w.gx0 + (i + 0.5) / n * X, w.gz0 + (j + 0.5) / n * Z, q); D[j * n + i] = 255 * this.open(q.s, q.d); } OPEN.needsUpdate = true;
  }
  /** How far the forest stands back from the track, beyond the usual 3.5 m. */
  wide(s, sd) { if (TRIAL) return edge(s, sd); return 2.4 * (1 - smooth(60, 150, s)) + 2.6 * smooth(1296, 1312, s) + 1.8 * (1 - smooth(8, 16, Math.abs(s - ROUTE.rescue - 4))) + 1.2 * (1 - smooth(8, 16, Math.abs(s - ROUTE.bridge + 8))); }
  /** How far from the middle of the river. */
  river(s, d) { return Math.abs(across(s, d)); }
  /** The part of the sky the leaves leave free: less over the soil of the verge, little in the forest. Beyond the forest that is planted it is all free again. Most places are deep in the forest, and there no soft noise has to be asked. */
  open(s, d) { const a = Math.abs(d); if (!TRIAL && a > 30) return Math.max(lerp(1, 0.3, 1), lerp(1, 0.3, smooth(12, 22, this.river(s, d))), smooth(95, 125, a)); const j = TRIAL ? 0 : jam(s), e = this.wide(s, Math.sign(d)) + j, x = a + 0.6 * noise(s / 3, d / 3); return Math.max(lerp(1, 0.3, Math.max(0.6 * smooth(2, 4.2, TRIAL ? x - e : x - j), smooth(3 + e, 8.5 + e, x), smooth(-2, -9, s))), lerp(1, 0.3, smooth(12, 22, this.river(s, d))), smooth(95, 125, a)); }

  // ---------- where everything grows ----------
  sow() {
    const w = this.w, n = Math.ceil(w.len / 10), q = {}, OLD = TRIAL ? n : 134, first = rng(1993), late = rng(1994); let rnd = first, end = w.len + 2; const R = () => rnd(); this.rows = [];      // the road behind the finish came later: its rows have random numbers of their own, so that every tree before it stayed where it was
    const low = this.kinds.filter((k) => k.kind === 'low'), fern = this.kinds.filter((k) => k.kind === 'fern'), leaf = this.kinds.filter((k) => k.kind === 'leaf'), big = this.kinds.filter((k) => k.kind === 'big'), pick = (a) => a[Math.floor(R() * a.length)];
    const ok = this.ok = (s, d, x, z, m) => { if (s < -2 || s > end) return false; if (this.river(s, d) < (TRIAL ? 10 : 17) + m) return false; if (!TRIAL && Math.abs(s - ROUTE.bridge) < 5.5 + Math.abs(d) * 0.16) return false; w.locate(x, z, q); return !q.far && Math.abs(Math.abs(q.d) - Math.abs(d)) < 2; };
    for (let i = 0; i < n; i++) {
      const row = { plants: [], cards: [], fixed: [] }; this.rows.push(row); rnd = i < OLD ? first : late; end = i < OLD && !TRIAL ? 1336 : w.len + 2;
      const card = (x, y, z, sc, pic, up = 0, near = 0) => row.cards.push([x, y, z, sc, pic, 1, up, near, R()]);
      const put = (k, d, sc) => { const s = i * 10 + R() * 10, p = w.at(s, d); if (!ok(s, d, p.x, p.z, 0)) return; const y = w.height(p.x, p.z) - 0.05; row.plants.push({ k, x: p.x, y, z: p.z, r: R() * 6.28, sc, tilt: (R() - 0.5) * 0.25, sh: 1 + 0.2 * noise(p.x * 3, p.z * 3) }); card(p.x, y, p.z, sc, k.pic, 0, 1); };
      for (const sd of [1, -1]) {
        const e = 3.5 + this.wide(i * 10 + 5, sd), D = (a, b, pw = 1) => sd * (e + a + (b - a) * R() ** pw);
        for (let k = 0; k < 11; k++) put(pick(low), D(-0.3, 4), 0.8 + R() * 0.7); for (let k = 0; k < 7; k++) put(pick(fern), D(0.5, 9), 0.7 + R() * 0.7); for (let k = 0; k < 5; k++) put(pick(leaf), D(0.7, 8), 0.8 + R() * 0.7); for (let k = 0; k < 7; k++) put(pick(big), D(1.1, 9), 0.7 + R() * 0.9);
        const spot = (d, m) => { const s = i * 10 + R() * 10, p = w.at(s, d); return ok(s, d, p.x, p.z, m) ? { x: p.x, y: w.height(p.x, p.z), z: p.z, s, d } : null; };
        for (let k = 0; k < 9; k++) { const p = spot(D(4.6, 22, 1.4), 1); if (p) { const o = Math.abs(p.d) < e + 6 ? w.at(p.s, p.d + sd * 1.6) : p; card(o.x, w.height(o.x, o.z) - 0.5, o.z, (5 + R() * 4) / 6.4, pick(this.thicket)); } }          // a picture this big shows how flat it is from close by: behind the leafy edge with it
        for (let k = 0; k < 5; k++) { const p = spot(D(22, 75), 4); if (p) card(p.x, p.y - 1, p.z, (9 + R() * 8) / 6.4, pick(this.thicket)); }
        for (let k = 0; k < 2; k++) { const p = spot(D(1.6, 8), 1); if (p) { const h = 1.6 + R() * 3; const t = { ...p, h, r: 0.10, tf: 1, row: i }; this.trees.push(t); (this.ferns[i] ||= []).push(t); card(p.x, p.y + h + 0.05, p.z, (4 + R() * 1.4) / 4.4, pick(this.frond), 0.7); row.cards.at(-1).of = t; } }          // tree ferns
        for (let k = 0; k < 6; k++) {
          const p = spot(D(1.4, 62, 1.35), 3); if (!p) continue; const ad = Math.abs(p.d), young = R() < 0.5, h = young ? 8 + R() * 9 : 22 + R() * 16, r = young ? 0.09 + R() * 0.12 : 0.24 + R() * 0.42, t = { ...p, h, r, row: i, lean: (R() - 0.5) * 0.09, yaw: R() * 6.28, but: !young && r > 0.4 }; this.trees.push(t);
          if (!TRIAL || ad < e + 12) w.trunks.push({ x: p.x, z: p.z, r: r * 1.15, s: p.s, d: p.d, tree: t, deep: !TRIAL && ad > 14 });      // deep: too far into the forest for a cable from the track
          this.crowns(row, t, young ? 6 : 12, young ? 1.7 : 4.8, R);
        }
      }
    }
    rnd = first; end = w.len + 2;
    // past both ends of the route the forest closes in, or the view back would open on bare land
    { const R3 = rng(77); for (const [s0, i, g] of [[0, 0, -1], [w.len, n - 1, 1]]) { const a = w.at(s0), row = this.rows[i];
      for (let k = 0; k < 190; k++) {
        const u = g * (5 + 85 * R3() ** 1.3), d = (R3() - 0.5) * 160, x = a.x + a.tx * u + a.tz * d, z = a.z + a.tz * u - a.tx * d, y = w.height(x, z); if (Math.abs(d) < 5 && Math.abs(u) < 24) continue;
        if (k < 130) { row.cards.push([x, y - 0.7, z, (6 + R3() * 7) / 6.4, this.thicket[k % 6], 1, 0, 0, R3()]); continue; }
        const t = { x, y, z, s: s0, d, h: 22 + R3() * 16, r: 0.24 + R3() * 0.4, row: i, lean: (R3() - 0.5) * 0.09, yaw: R3() * 6.28, but: k % 3 === 0 }; this.trees.push(t); this.crowns(row, t, 12, 4.8, R3); w.trunks.push({ x, z, r: t.r * 1.15, s: s0 + u, d, tree: t, deep: Math.abs(d) > 14 });
      } } }
    // the bog, the climb and the river must always have something to winch from; in the river itself nothing stands. (The spare R() keep the row of random numbers in step: every tree stays where it was.)
    if (TRIAL) { const R4 = rng(88); for (const e of [1, -1]) for (let k = 0; k < 64; k++) {      // where the creek comes out of the forest and goes back into it one would look straight through the gap at the bare hills
      const tall = k > 45, d = e * (tall ? 100 + 16 * R4() : 84 + 30 * R4()), s = creek(d) + (tall ? (k - 54.5) * 3.2 + R4() * 3 : (R4() - 0.5) * 36), p = w.at(s, d), y = w.height(p.x, p.z), row = this.rows[clamp(Math.floor(s / 10), 0, n - 1)]; if (k < 30 || tall) { row.cards.push([p.x, y - 0.6, p.z, ((tall ? 13 : 5) + R4() * 6) / 6.4, this.thicket[k % 6], 1, 0, 0, R4()]); continue; } const t = { x: p.x, y, z: p.z, s, d, h: 18 + R4() * 14, r: 0.2 + R4() * 0.3, row: Math.floor(s / 10), lean: (R4() - 0.5) * 0.09, yaw: R4() * 6.28, but: k % 2 === 0 }; this.trees.push(t); this.crowns(row, t, 12, 4.8, R4); } }
    if (TRIAL) { const R2 = rng(400); for (const [s, d] of TREES) { const p = w.at(s, d), t = { x: p.x, y: w.height(p.x, p.z), z: p.z, s, d, h: 20 + R2() * 12, r: 0.28 + R2() * 0.14, row: Math.floor(s / 10), lean: (R2() - 0.5) * 0.08, yaw: R2() * 6, but: true }; this.crowns(this.rows[t.row], t, 12, 4.2, R2); this.trees.push(t); w.trunks.push({ x: p.x, z: p.z, r: 0.42, s, d, tree: t }); } return; }      // what they left standing when they cleared it
    for (const [a, b] of [[356, 428], [1100, 1216], [908, 926], [560, 570], [1015, 1030], [700, 800], [160, 300]]) for (let s = a; s <= b; s += 11) for (const sd of [1, -1]) if (!w.trunks.some((t) => Math.abs(t.s - s) < 7 && Math.sign(t.d) === sd && Math.abs(t.d) < 8 && t.r > 0.2)) {
      const i = clamp(Math.floor(s / 10), 0, n - 1), d = sd * (4.6 + R() * 1.6), p = w.at(s, d), dry = this.river(s, d) > 14, t = { x: p.x, y: w.height(p.x, p.z), z: p.z, s, d, h: 26 + R() * 10, r: 0.32 + R() * 0.12, row: i, lean: (R() - 0.5) * 0.05, yaw: R() * 6, but: true }; this.crowns(dry ? this.rows[i] : { cards: [] }, t, 12, 4.5, R); for (let k = 0; k < 12; k++) R(); if (dry) { this.trees.push(t); w.trunks.push({ x: p.x, z: p.z, r: 0.42, s, d, tree: t }); } }
  }
  /** The leaves at the top of a tree: one lot right on the end of the trunk, the rest round it. */
  crowns(row, t, m, wide, R) { for (let c = 0; c < m; c++) { const a = R() * 6.28, u = R(), v = R(), young = wide < 3, q = c ? Math.sqrt(u) * wide : 0, top = t.h * (!c ? 0.97 : young ? 0.36 + 0.68 * v : 0.72 + 0.33 * v), k = top * Math.sin(t.lean); row.cards.push(Object.assign([t.x + Math.sin(t.yaw) * k + Math.cos(a) * q, t.y + top, t.z + Math.cos(t.yaw) * k + Math.sin(a) * q, (young ? 3.2 + R() * 2 : 6 + R() * 4.5) / 6, this.crown[Math.floor(R() * this.crown.length)], lerp(0.6, 1, clamp((top / t.h - 0.55) * 2, 0, 1)), 1, 1, R()], { of: t })); } }

  /** What closes the gaps: tufts on the verge, the leafy edge of the forest, branches over it, climbers, rows of trees behind. With random numbers of its own, so that no trunk moves. */
  fringe() {
    const w = this.w, R = rng(4711), n = this.rows.length, q = {}, E = new THREE.Euler(), Q = new THREE.Quaternion(), any = (k) => (R() - 0.5) * k, pick = (a) => a[Math.floor(R() * a.length)], L = w.len;
    for (let k = 0; k < 7; k++) this.rows.push({ plants: [], cards: [], fixed: [] });      // the last seven: behind the start, where the route itself does not reach
    const row = (s) => this.rows[s < 0 ? n + Math.min(6, Math.floor(-s / 10)) : Math.min(n - 1, Math.floor(s / 10))], at = (s, d) => { const c = clamp(s, 0, L), a = w.at(c, d); return { x: a.x + a.tx * (s - c), z: a.z + a.tz * (s - c), tx: a.tx, tz: a.tz }; };
    const eyes = []; for (let k = 0; k * 26 + 3 < L; k++) eyes.push(w.at(k * 26 + 3, k % 2 ? 4.4 : -4.1)); const lens = (x, z) => eyes.some((e) => Math.hypot(x - e.x, z - e.z) < 2.3);      // the cameras beside the road: nothing tall right in front of them
    for (const r of this.rows) { r.plants = r.plants.filter((k) => !lens(k.x, k.z)); r.cards = r.cards.filter((c) => !c[7] || c[6] || !lens(c[0], c[2])); }
    const fix = (s, x, y, z, sc, pic, shade, far, up, yaw, pitch, roll, of = null) => { Q.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')); const k = [x, y, z, sc, pic, shade, far, up, Q.x, Q.y, Q.z, Q.w]; if (of) k.of = of; row(s).fixed.push(k); };      // of: the tree it grows on
    const kept = [[47, 3.55], [55.5, 3.5], [1303, 3.5], [1311, -3.5], [ROUTE.rescue + 9, 4.7], [ROUTE.bridge - 11, 3.7]], taken = (s, d, m = 0) => this.river(s, d) < (TRIAL ? 5 : 15) + m || (!TRIAL && Math.abs(s - ROUTE.bridge) < 5.5 + Math.abs(d) * 0.16) || kept.some(([a, b]) => Math.abs(s - a) < 3 && Math.abs(d - b) < 1.6);      // parked trucks, the pile of poles
    for (let i = -6; i < n; i++) for (const sd of [1, -1]) {
      const wild = i < 0, e = wild ? 1 : 3.5 + this.wide(i * 10 + 5, sd), S = () => i * 10 + R() * 10;
      // tufts: a closed carpet with a wavy edge half a metre to a metre and a half outside the ruts, none in churned mud, a few small ones in front of it
      for (let k = 0, m = wild ? 150 : TRIAL ? 1900 : 56 * (e + 0.45); k < m; k++) {
        const s = S(), a = lerp(wild ? 0 : 1.95, e + (wild ? 11 : 2.4), R() ** 0.7), d = sd * a, bare = R(), far = 24 + 40 * R(), yaw = R() * 6.28, edge = 2.45 + 0.7 * noise(s * 0.4, sd * 20) + 0.25 * noise(s * 1.7, sd * 31), out = !wild && a < edge; if (s > L || (wild && s > -3) || taken(s, d) || (TRIAL && w.bare[Math.round(clamp(s / 0.2, 0, w.ns - 1)) * ND + Math.round(clamp(d / DD + (ND - 1) / 2, 0, ND - 1))] > 90) || (out && bare < 0.9) || (!wild && bare < smooth(0.12, 0.55, w.bil((w.was || w).churn, s, d)) + 2 * w.bil((w.was || w).soft, s, d) - 0.1)) continue;
        const p = at(s, d), sc = (out ? 0.35 : lerp(0.55, 1, smooth(0, 1.6, a - edge))) * (0.7 + 0.6 * R()), pic = R() < 0.2 ? pick(this.creep) : pick(this.tuft), y = w.height(p.x, p.z) - 0.04, gx = (w.height(p.x + 0.3, p.z) - w.height(p.x - 0.3, p.z)) / 0.6, gz = (w.height(p.x, p.z + 0.3) - w.height(p.x, p.z - 0.3)) / 0.6;
        for (const t of [yaw, yaw + 1.4]) fix(s, p.x, y, p.z, sc, pic, 0.6 + 0.3 * R(), far, 1, t, any(0.3), Math.atan(gx * Math.cos(t) - gz * Math.sin(t)));      // its foot lies along the slope
      }
      // the edge of the forest: low leaves in front, higher ones behind, facing the road or along it
      for (const [m, a0, a1, h0, h1, k0, k1] of [[15, 0.6, 1.9, 0, 0.7, 0.6, 1], [16, 1.3, 3.2, 0.5, 3, 0.85, 1.35], [15, 2.2, 5.4, 2.4, 7, 1.1, 1.8]]) for (let k = 0; k < m; k++) {
        const s = S(), d = sd * (e + lerp(a0, a1, R())), h = lerp(h0, h1, R()), sc = lerp(k0, k1, R()), a = any(2.4), b = any(1.1), c = any(1.3), pic = pick(this.bough), far = 70 + 30 * R(); if (s > L || (wild && s > -2.5) || taken(s, d, 1.5)) continue;
        const p = at(s, d); if (!lens(p.x, p.z)) fix(s, p.x, w.height(p.x, p.z) + h, p.z, sc, pic, 1, far, 0.3 + 0.5 * smooth(0, 5, h), Math.atan2(-sd * p.tz, sd * p.tx) + a, 0.3 + b, c);
      }
      for (let k = 0; k < 2; k++) { const s = S(), d = sd * (e + 1.2 + 1.2 * R()), h = 3.1 + 3 * R(), sc = 0.65 + 0.35 * R(), a = any(1.3), pic = pick(this.branch); if (wild || s > L || taken(s, d, 2)) continue; const p = at(s, d); fix(s, p.x, w.height(p.x, p.z) + h, p.z, sc, pic, 1, 95, 0.4, Math.atan2(-sd * p.tx, -sd * p.tz) + a, any(0.5), any(0.4)); }
    }
    for (const t of this.trees) if (!t.tf && Math.abs(t.d) < 16 + (TRIAL ? 66 : 0) && R() < (t.r > 0.2 ? 0.8 : 0.4)) for (let y = 0.2, H = t.r > 0.2 ? 3 + 7 * R() : 2 + 3 * R(); y < H; y += 0.24 + 0.2 * R()) {
      const a = R() * 6.28, r = t.r * lerp(1, 0.6, y / t.h) * (1 + (t.but ? 1.1 : 0) * Math.exp(-14 * y / t.h)) + 0.05, k = y * Math.sin(t.lean), x = t.x + Math.sin(t.yaw) * k + Math.cos(a) * r, z = t.z + Math.cos(t.yaw) * k + Math.sin(a) * r; fix(t.s, x, t.y + y, z, (0.45 + 0.5 * R()) * (t.r > 0.2 ? 1 : 0.6), pick(this.climb), 1, 60 + 35 * R(), 0.25 + 0.5 * smooth(0, 6, y), Math.atan2(Math.cos(a), Math.sin(a)), -0.2 + any(0.3), any(0.8), t);
    }
    // whole rows of trees, staggered, wherever they do not stand in another bend of the route
    for (const [D, o] of [[TRIAL ? 32 : 36, 0], [54, 7]]) for (let s = -60; s < L + 60; s += 13) for (const sd of [1, -1]) {
      const u = s + o + any(4), d = sd * (D + (TRIAL ? 66 : 0) + any(7)), p = at(u, d), sc = 0.8 + 0.4 * R(), pic = pick(this.wall), m = R(); w.locate(p.x, p.z, q); if (this.river(u, d) < 26 || Math.abs(u - ROUTE.bridge) < 13 || (!q.far && Math.abs(q.d) < D - 8 + (TRIAL ? 66 : 0))) continue; row(u).cards.push([p.x, w.height(p.x, p.z) - 0.8, p.z, sc, pic, 1, 0, 0, m]);
    }
    // behind the start: a bank grown over from side to side, plants that one can walk up to, rows of trees across, and no way through
    for (let k = 0; k < 190; k++) { const s = -2.4 - 4 * R(), d = any(24), p = at(s, d), h = 0.5 * R(), sc = 0.8 + 0.6 * R(); fix(s, p.x, w.height(p.x, p.z) + h, p.z, sc, pick(this.bough), 1, 70 + 30 * R(), 0.45, Math.atan2(p.tx, p.tz) + any(2), 0.1 + any(0.9), any(1.2)); }
    for (let k = 0; k < 9; k++) { const p = at(-5.5 - any(1.5), -14 + 3.5 * k + any(1)); row(-5).cards.push([p.x, w.height(p.x, p.z) - 0.7, p.z, 0.6 + 0.35 * R(), pick(this.thicket), 1, 0, 0, R()]); }
    for (const u of [-42, -66]) for (let d = -72; d < 73; d += 13) { const p = at(u, d + any(5)); row(u).cards.push([p.x, w.height(p.x, p.z) - 0.8, p.z, 0.8 + 0.4 * R(), pick(this.wall), 1, 0, 0, R()]); }
    for (let k = 0; k < 150; k++) { const s = -3.5 - 26 * R(), d = any(30), p = at(s, d), kind = pick(this.kinds), sc = 0.8 + 0.7 * R(), y = w.height(p.x, p.z) - 0.05, r = R() * 6.28, m = R(); this.rows[0].plants.push({ k: kind, x: p.x, y, z: p.z, r, sc, tilt: any(0.25), sh: 1 + any(0.3) }); row(s).cards.push([p.x, y, p.z, sc, kind.pic, 1, 0, 1, m]); if (k < 22) { const o = at(-9 - 0.6 * k, any(13)); row(-9).cards.push([o.x, w.height(o.x, o.z) - 0.5, o.z, 0.7 + 0.5 * m, this.thicket[k % 6], 1, 0, 0, m]); } }
  }

  /** Pictures standing in the forest, 30 m of route to a batch. turned: each at an angle of its own, or else they all face the camera. */
  sheets(list, turned) {
    const quad = new THREE.PlaneGeometry(1, 1); quad.translate(0.5, 0.5, 0); const N = this.pics.length, I = (c, n, i) => new THREE.InstancedBufferAttribute(new Float32Array(c.flatMap((k) => k.slice(i, i + n))), n);
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, map: this.atlas }); m.defines = { LIFT: '(vUp < 0. ? .7 : vUp)' }; if (turned) m.defines.TURNED = 1;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, SHOVED, this.U, { uT: TIME, uG: GUST, uNear: CLOSE, uEye: EYE, uWet: WET, uSeen: SEEN, uNow: NOW, uWas: WAS, uAt: { value: this.pics.map((p) => p.at) }, uM: { value: this.pics.map((p) => p.m) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform float uNear, uT, uG; uniform vec3 uEye; uniform vec4 uAt[${N}], uM[${N}]; attribute vec4 a, b, c; varying float vS, vK, vUp; varying vec2 vC;          // a: where, how big; b: picture, shade. Facing: how far out of the dark, whether a plant takes its place close by. Turned: how far it is seen, how far out of the dark; 1 for a tuft, which a wheel presses down
        vec3 turn(vec3 v){ return v + 2.*cross(c.xyz, cross(c.xyz, v) + c.w*v); }` + SEE + SMEAR[0] + SHOVE + (turned ? LAID : ''))
        .replace('#include <uv_vertex>', 'vec4 A = uAt[int(b.x)], M = uM[int(b.x)]; vMapUv = A.xy + uv*A.zw; vS = b.y; vC = uv;')
        .replace('#include <beginnormal_vertex>', `vec3 toC = uEye - a.xyz; float dist = length(toC); vec2 p = (M.xy + uv*M.zw)*a.w;
          #ifdef TURNED
            toC /= dist; vec3 rt = turn(vec3(1.,0.,0.)), upv = turn(vec3(0.,1.,0.)), out_ = cross(rt, upv); float on = dot(out_, toC); float soft = step(.9, b.w); vUp = soft > .5 ? -max(p.y-.03, .001) : b.w;
            vK = smoothstep(.14, .42, abs(on))*smoothstep(b.z, b.z*.7, dist)*smoothstep(1., 2.4, dist); if (soft > .5 && dist < 62.) { float gone; vec3 l = svLaid(a.xz, a.w*.6, fract(a.xz*vec2(3.7, 5.3)), gone); if (l.z > 0.) { upv = normalize(mix(upv, vec3(l.x, .10, l.y), l.z*.96)); p *= 1.-gone; } } vec3 objectNormal = normalize(out_*sign(on)*.5 + rt*(uv.x-.5)*.9 + upv*(uv.y-.4)*.5 + vec3(0.,.7+soft,0.));
          #else
            toC.y *= b.z*.55; toC = normalize(toC); if (c.x > .5) p.x = -p.x; vec3 rt = normalize(cross(vec3(0.,1.,0.), toC)), upv = cross(toC, rt); vK = b.w > .5 ? smoothstep(uNear-5., uNear-2.5, distance(uEye.xz, a.xz)) : 1.; vUp = max(b.z, .15 + .55*smoothstep(0., 5., p.y));
            vec3 objectNormal = normalize(rt*(uv.x-.5)*1.5 + upv*(uv.y-.35)*1.3 + toC*.45 + vec3(0.,.35,0.));
          #endif`)
        .replace('#include <begin_vertex>', `vK *= inWay(a.xyz + (rt*(M.x+.5*M.z) + upv*(M.y+.5*M.w))*a.w, .36*max(M.z, M.w)*a.w); vec3 transformed = a.xyz + (rt*p.x + upv*p.y)*step(.001, vK);
          #ifndef TURNED
            transformed += toC*b.z*.45;      // leaves in front of the end of the trunk, not behind it
          #else
            if (uTouch > 0. && distance(a.xz, uCarP[0].xz) < 6.4) transformed += (shove(transformed, a.xyz)-transformed)*uTouch;      // the boughs at the edge of the forest
          #endif
          transformed += rt*(sin(uT*1.1+a.x+uv.y) + .4*sin(uT*2.7+a.z*3.))*uG*.035*uv.y*uv.y*min(a.w, 1.); smear(transformed);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet; varying float vS, vK, vUp; varying vec2 vC;' + THERE + SMEAR[1])
        .replace('#include <map_fragment>', `float go; vec4 t = smear(map, vMapUv, vViewPosition, go); vec2 dx = dFdx(vMapUv)*${ATLAS}., dy = dFdy(vMapUv)*${ATLAS}.; float small = .5*log2(max(dot(dx,dx),dot(dy,dy))); t.a *= 1.+max(0., small)*.32; float k = vK*smoothstep(.6, 1.7, vViewPosition.z), l = dot(t.rgb, vec3(.3,.6,.1)); if (k < .999) t.a *= there(vC*24., k)*min(1., k*2.); if (vUp < 0.) t.a *= smoothstep(.02, .15, .07*pN(vC*vec2(40.,9.))-vUp);          // nothing right in front of the lens; the foot of a tuft melts into the ground
          diffuseColor = vec4(mix(t.rgb, vec3(l)*vec3(1.02,1.06,1.), (.12+.45*uWet)*smoothstep(.03, .18, l))*mix(1.15+11.*l, clamp(.1/max(l, .004), .5, 5.), max(min(.75, go*.27), vUp < 0. ? .45 : 0.))*vS, t.a);`)      // dark gaps, and wet leaves pale where the sky shines on them; in fine grass, and in all that rushes past, light and dark run together
        .replace('#include <alphatest_fragment>', `float a = diffuseColor.a, w = fwidth(a); diffuseColor.a = mix(smoothstep(.5-w, .5+w, a), min(1., a), max(smoothstep(1., 3., go), smoothstep(-.5, 1., small))); if (diffuseColor.a < .02) discard;`)      // an outline is sharp from close by, half see-through where it is smeared or finer than the screen
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')      // the same light on both sides: the normal faces the viewer already
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { float back = max(-dot(normal, directLight.direction), 0.), to = max(-dot(geometryViewDir, directLight.direction), 0.); reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*vec3(1.35,1.25,.42)*RECIPROCAL_PI*back*(.35 + 1.5*to*to*to); }`);      // the sun behind the leaves: it comes through them, yellow-green
    }; m.customProgramCacheKey = () => 'sheet' + !!turned;
    for (let i = 0; i < this.rows.length; i += 3) {
      const c = list(this.rows.slice(i, i + 3)); if (!c.length) continue; const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; for (const k of ['position', 'uv', 'normal']) g.setAttribute(k, quad.attributes[k]);
      g.setAttribute('a', I(c, 4, 0)); g.setAttribute('b', I(c, 4, 4)); g.setAttribute('c', I(c, turned ? 4 : 1, 8)); g.instanceCount = c.length; const { a: A, b: B, c: C } = g.attributes; c.forEach((k, n) => { if (k.of && k.of.r < 0.22) (k.of.leaves ||= []).push([A, turned && C, n, k, B]); });      // where the leaves of a thin tree are kept: timber.js moves them
      const b = new THREE.Box3(); for (const k of c) b.expandByPoint(new THREE.Vector3(k[0], k[1], k[2])); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += turned ? 2 : 14; const o = new THREE.Mesh(g, m); o.receiveShadow = !!turned; o.userData.far = turned ? 100 : 1e9; this.group.add(o); this.batches.push(o);
    }
  }

  build() {
    this.batches = []; this.sheets((r) => r.flatMap((q) => q.fixed), true); this.sheets((r) => r.flatMap((q) => q.cards));
    // ----- trunks: plain, buttressed, and the fibrous stems of tree ferns -----
    const T = new THREE.TextureLoader(), t = (n, k) => { const x = T.load(`assets/tex/${n}_${k}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; if (k === 'diff') x.colorSpace = THREE.SRGBColorSpace; return x; };
    const mk = (n, col) => { const q = new THREE.MeshStandardMaterial({ map: t(n, 'diff'), normalMap: t(n, 'nor'), roughness: 0.92, color: col }); q.defines = { STANDARD: '', LIFT: 'smoothstep(1., 14., vY)*.8' }; q.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSeen: SEEN, uEye: EYE }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;' + BARE).replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvY = position.y*length(instanceMatrix[1].xyz); transformed.xz *= bare(instanceMatrix[3].xyz, length(instanceMatrix[0].xyz));\n#endif').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vec2 su = vec2(floor(1.+length(instanceMatrix[0].xyz)*3.5), length(instanceMatrix[1].xyz)*.42); vMapUv *= su; vNormalMapUv *= su;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <map_fragment>', '#include <map_fragment>\n float mo = dN(vec2(vMapUv.x*2.,vY*.8))*.6+dN(vMapUv*7.)*.4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.105,.03), smoothstep(.42,.72,mo+.28*smoothstep(4.,0.,vY))*.75); diffuseColor.rgb *= mix(.45,1.,smoothstep(-.2,2.5,vY));'); }; return q; };
    const plain = new THREE.CylinderGeometry(0.55, 1, 1, 10, 5, true); plain.translate(0, 0.5, 0);
    const but = [[30, 22], [15, 9]].map(([nr, nh]) => { const g = new THREE.CylinderGeometry(0.62, 1, 1, nr, nh, true), p = g.attributes.position; g.translate(0, 0.5, 0); for (let i = 0; i < p.count; i++) { const y0 = p.getY(i), y = y0 ** 2, a = Math.atan2(p.getZ(i), p.getX(i)), f = Math.exp(-y * 14), k = (1 + f * 2.1 * Math.max(0, Math.cos(a * 5 + 0.5 * Math.sin(a * 2))) ** 3) * (0.62 + 0.38 * (1 - y)) / (0.62 + 0.38 * (1 - y0)); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i)); return g; });      // with buttress roots: from close by, and from 45 m on
    const M = [mk('bark_willow_02', '#8d8a7c'), mk('japanese_camphor_bark', '#9d8f80')], sets = [[plain, M[0], (q) => !q.but && q.r < 0.15], [plain, M[1], (q) => !q.but && q.r >= 0.15], [but[0], M[0], (q) => q.but, but[1]]];
    const o = this.o = new THREE.Object3D(); o.rotation.order = 'YXZ'; for (const q of this.trees) { const y0 = q.y; if (q.r > 0.2) for (let k = 0, e = q.r * (q.but ? 3 : 1.1); k < 10; k++) q.y = Math.min(q.y, Math.max(y0 - 2.5, this.w.height(q.x + Math.cos(k) * e, q.z + Math.sin(k) * e))); q.h += y0 - q.y;      // on a slope the roots go down to the low side; the top stays up in its crown
      o.position.set(q.x, q.y - 0.5, q.z); o.rotation.set(q.lean || 0, q.yaw || 0, 0); o.scale.set(q.r, q.h + 0.5, q.r); o.updateMatrix(); q.m = o.matrix.clone(); }
    this.stands = sets.map(([g, mat, f, far]) => { const list = this.trees.filter(f), C = (geo) => new Crowd(this.group, [{ geo, mat }], list.length); return { list, near: C(g), far: far && C(far) }; }); this.backs = sets.map(([g, mat, , far]) => { const o = new THREE.InstancedMesh(far || g, mat, 500); o.name = 'behind'; o.visible = o.frustumCulled = false; o.count = 0; o.receiveShadow = true; this.group.add(o); return o; });      // backs: the trunks behind her, for the mirrors
    // ----- lianas: slack, never straight, on the side away from the road. Thinner than a pixel they fade instead of flickering -----
    { const R = rng(4), sets = []; for (const q of this.trees) if (!q.tf && q.h > 20 && Math.abs(q.d) < 22 && R() < 0.6) for (let v = 0; v < 2; v++) {
      const g = this.w.at(clamp(q.s, 0, this.w.len)), sd = Math.sign(q.d), a = Math.atan2(-sd * g.tx, sd * g.tz) + (R() - 0.5) * 3, b = R() * 6.28, r = q.r + 0.3 + R() * 2.2, top = q.y + q.h * 0.74, low = q.y + (R() < 0.35 ? 3 + R() * 5 : -0.4), bow = 0.5 + R() * 1.3, rad = 0.008 + R() * 0.013, k = Math.floor(clamp(q.s, 0, this.w.len) / 60), S = sets[k] ||= { p: [], n: [], r: [], i: [] };
      for (let i = 0; i <= 15; i++) { const f = i / 15, c = [q.x + Math.cos(a) * (r + bow * Math.sin(f * 3.14)) + 0.16 * Math.sin(f * 11 + b) + 0.05 * Math.sin(f * 31), lerp(top, low, f), q.z + Math.sin(a) * (r + bow * Math.sin(f * 3.14)) + 0.16 * Math.cos(f * 9 + b)], v0 = S.r.length; for (let e = 0; e < 3; e++) { S.p.push(...c); S.n.push(Math.cos(e * 2.09), 0, Math.sin(e * 2.09)); S.r.push(rad); if (i) { const u = v0 + e, w = v0 + (e + 1) % 3; S.i.push(u - 3, u, w - 3, w - 3, u, w); } } }
    }
      const m = new THREE.MeshLambertMaterial({ color: '#6b5a42', side: THREE.DoubleSide, alphaToCoverage: true }); m.defines = { LIFT: '.4' }; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rad; varying float vA;').replace('#include <begin_vertex>', 'float e = distance(cameraPosition, position), px = e/(projectionMatrix[1][1]*1100.); vec3 transformed = position + normal*max(rad, px); vA = min(1., rad/px)*smoothstep(48., 30., e);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <map_fragment>', 'diffuseColor.a = vA; if (vA < .02) discard;'); };
      for (const S of sets) if (S) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); g.setAttribute('rad', new THREE.Float32BufferAttribute(S.r, 1)); g.setIndex(S.i); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.userData.far = 48; this.group.add(o); this.batches.push(o); } }
    { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.defines = { LIFT: '.25' }; this.clumps = new Crowd(this.group, [{ geo: clump(), mat: m }], 60); }      // torn out by trees that fell
    // ----- the plants themselves -----
    for (const k of this.kinds) k.crowd = new Crowd(this.group, k.parts.map((p) => ({ ...p, depth: p.mat.userData.depth, cast: k.h > 0.3 })), 160, true);
  }

  /** What is drawn this frame. s: where the camera is along the route; sun: the square the shadow map covers; far: how far one sees in this haze. */
  update(cam, s, dt, gust, truck, sun, far) {
    TIME.value += dt; GUST.value = gust; WET.value = this.w.wet; const near = CLOSE.value = NEAR * clamp(0.466 / Math.tan(cam.fov * Math.PI / 360), 1, 1.6);      // a long lens brings pictures close enough to give them away
    const a = NOW.value.elements, b = WAS.value.elements, k = Math.min(1, 1 / 60 / dt || 1); MAT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); for (let i = 0; i < 16; i++) b[i] = lerp(MAT.elements[i], a[i], k); NOW.value.copy(MAT);
    this.fill(cam.position, s, far, near, VIEW.setFromProjectionMatrix(MAT), sun, truck);
  }
  /** Before update(), in every picture: her: where she is, or null when the eye is not behind her; mate: where your co-driver works while the eye shows him, or null. They come and go within half a second. */
  see(dt, her, mate) { const k = 1 - Math.exp(-dt * 5), M = this.melts ||= [0, 0]; for (let i = 0; i < 2; i++) { const p = i ? mate : her, s = SEEN.value[i]; M[i] += ((p ? 1 : 0) - M[i]) * k; if (p) s.set(p[0], p[1] + (i ? 0 : 0.35), p[2], 0); s.w = M[i] < 0.004 ? 0 : M[i]; } }      // melts: how far they are on their way. The uniform itself is put to nought for the reflections, around()
  /** For her mirrors (rear.js): plants are pictures there from a metre and a half on, for they were laid out for the eye itself; the trunks round about stand in a list of their own that holds for some metres of the way. Nothing is smeared, whatever the eye does. */
  aft(R) {
    const E = R.eye, far = 95; R.lend(EYE, E); R.lend(CLOSE, 1.5); R.lend(WAS, NOW.value); R.lend(SEEN, NOBODY); for (const c of [this.clumps, ...this.kinds.map((k) => k.crowd), ...this.stands.flatMap((t) => (t.far ? [t.near, t.far] : [t.near]))]) for (const im of c.m) R.hide(im);
    if (R.stale(this, 0)) this.stands.forEach((t, i) => { const o = this.backs[i], A = o.instanceMatrix, m = A.count; let n = 0; for (const q of t.list) { const x = q.x - E.x, z = q.z - E.z; if (x * x + z * z < far * far && n < m) q.m.toArray(A.array, 16 * n++); } o.count = n; A.clearUpdateRanges(); A.addUpdateRange(0, 16 * n); A.needsUpdate = true; }); for (const o of this.backs) if (o.count) R.show(o);
  }
  /** Pictures only, and in every direction: for the reflections, which look all round. */
  around(eye, s, far) { for (const q of SEEN.value) q.w = 0; this.fill(eye, s, far, CLOSE.value = 1.5, null, null, null); }

  fill(eye, s, far, near, view, sun, truck) {
    EYE.value.copy(eye); const crowds = [this.clumps, ...this.kinds.map((k) => k.crowd), ...this.stands.flatMap((t) => (t.far ? [t.near, t.far] : [t.near]))]; for (const c of crowds) c.start();
    const seen = (q, h, r) => { if (!view) return true; BALL.center.set(q.x, q.y + h / 2, q.z); BALL.radius = Math.hypot(h / 2, r); return view.intersectsSphere(BALL); };
    const casts = (q, h, r) => { if (!sun || !(h > 0.3)) return false; const { X, Y } = sun, R = sun.R + r, b = q.x * Y.x + q.y * Y.y + q.z * Y.z - sun.y; return Math.abs(q.x * X.x + q.z * X.z - sun.x) < R && b < R && b + h * Y.y > -R; };      // does the sun see any of it
    const add = (c, q, h, r) => { const v = seen(q, h, r); if (v || casts(q, h, r)) c.put(q, v); };
    for (let i = Math.max(0, Math.floor((s - near - 6) / 10)), end = Math.min(this.rows.length - 1, Math.floor((s + near + 6) / 10)); i <= end; i++) for (const p of this.rows[i].plants) {
      if ((p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 > near * near) continue;
      if (truck) { const f = Math.hypot(p.x - truck[0], p.z - truck[2]); if (f < 1.7 && 1 - f / 1.8 > (p.flat || 0)) { p.flat = 1 - f / 1.8; p.m = null; } }                     // driven over, it stays down
      if (!p.m) { const o = this.o, t = p.k.h * p.sc < 1.2 ? 1 : 0.3, H = (a, b) => this.w.height(p.x + a, p.z + b); o.position.set(p.x, p.y, p.z);      // low plants lie along a slope, or half of each would be buried in it; tall ones stand up
        o.quaternion.setFromUnitVectors(UP, LEAN.set((H(-0.4, 0) - H(0.4, 0)) * t + p.tilt * Math.sin(p.r) + (p.bx || 0), 1, (H(0, -0.4) - H(0, 0.4)) * t + p.tilt * Math.cos(p.r) + (p.bz || 0)).normalize()).multiply(TURN.setFromAxisAngle(UP, p.r)); o.scale.set(p.sc, p.sc * (1 - 0.85 * (p.flat || 0)), p.sc); o.updateMatrix(); p.m = o.matrix.clone(); }
      add(p.k.crowd, p, p.k.h * p.sc, p.k.r * p.sc);
    }
    for (const t of this.stands) for (const q of t.list) { const e = (q.x - eye.x) ** 2 + (q.z - eye.z) ** 2; if (!(e < far * far)) continue; if (!q.ball) { add(t.far && e > 2025 ? t.far : t.near, q, q.h, 1); continue; } const v = !view || view.intersectsSphere(BALL.set(EYES.copy(q.ball), q.ball.r)); if (v || sun) { t.near.put(q, v); if (q.fall) this.clumps.put({ m: q.clump }, v); } }      // one that leans or lies is not where its foot says
    for (const c of crowds) c.done(); for (const b of this.batches) { const { center: c, radius } = b.geometry.boundingSphere; b.visible = Math.hypot(c.x - eye.x, c.z - eye.z) < Math.min(far, b.userData.far) + radius; }
  }
}
const NOBODY = [0, 1].map(() => new THREE.Vector4()), EYES = new THREE.Vector3(), VIEW = new THREE.Frustum(), MAT = new THREE.Matrix4(), BALL = new THREE.Sphere(), UP = new THREE.Vector3(0, 1, 0), LEAN = new THREE.Vector3(), TURN = new THREE.Quaternion();
