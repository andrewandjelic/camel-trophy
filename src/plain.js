/* How the dry savannah looks underfoot, and the country round it as far as one can see. Where everything lies is in savannah.js; what grows on it is in bush.js.
 * It takes the place of Ground (ground.js) and answers to the same names, but shares no code with it except the sky: dry earth needs no mirrors and no mud, and the forest needs no horizon. */
import * as THREE from 'three';
import { painter } from './early.js';
import { ND, DS, DD, HALF, clamp, smooth, noise, rng } from './world.js'; import { sendRows } from './send.js'; import { NOW } from './grade.js'; import { backOf } from './rear.js'; import { country, hills, rim, SIZE, PART } from './savannah.js'; import { beyond } from './korongo.js'; import { LAKE, clay, turf } from './road/plan.js'; import { Water, SHORE, SHORE_PARS } from './road/water.js'; import { Strand } from './road/strand.js'; import { Heaven, heights } from './clouds.js'; import { PAINT as BANDS } from './stars.js'; import { weather, weathers, ROCK, STONE } from './granite.js'; import { lumber } from './logs.js'; import { STAND, STAND_GLSL, stand } from './stand.js';
const LAST = 5, MOST = 2400, TOP = 6, ROOT = 16 * 2 ** (TOP - 2), MID = (ND - 1) / 2;      // a ladder of squares as in ground.js, two steps longer: 5, 10, 20, 40, 80, 160, 320 cm, up to the distances in LADDERS
const Q = {}, VIEW = new THREE.Frustum(), MAT = new THREE.Matrix4(), BALL = new THREE.Sphere(), TILE = 2.4;

// ---------- six kinds of ground, seen from close by, baked once by the graphics card ----------
/** Height and tone of each, in squares of TILE metres that repeat without a seam. 0 baked earth with stones, 1 the dust of the road, 2 black clay cracked into plates, 3 sand in ripples, 4 the grain of granite (blue: lichen, for the others the height), 5 straw. */
const HEAD = `
  uniform float seed; varying vec2 vUv;
  vec2 h2(vec2 p){ p = fract(p*vec2(.1031,.1030)+seed*.017); p += dot(p, p.yx+33.33); return fract((p.xx+p.yx)*p.yx*vec2(1.,1.37)); }
  float h1(vec2 p){ return h2(p).x; }
  float vn(vec2 p, float n){ p *= n; vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y); }
  float fb(vec2 p, float n){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a*vn(p+float(i)*.137, n); n *= 2.; a *= .5; } return s; }
  /** Stones: domes of all sizes, share of the cells that hold one. x: height, y: which. */
  vec2 stones(vec2 p, float n, float share){ vec2 q = p*n, i = floor(q), b = vec2(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i+vec2(x,y), r = h2(mod(c,n)+n), o = h2(mod(c,n)+n+7.); if (r.x > share) continue; float R = mix(.16,.46,r.y*r.y); vec2 d = q-c-.2-.6*o; float a = o.x*6.28; d = vec2(d.x*cos(a)-d.y*sin(a), (d.x*sin(a)+d.y*cos(a))*(1.2+.6*o.y)); float e = 1.-dot(d,d)/(R*R); e = e > 0. ? pow(e,.42)*R : 0.; if (e > b.x) b = vec2(e, r.y*.7+o.y*.3); } return b; }
  /** Plates of dried clay: how far from the nearest crack (in cells), and which plate. */
  vec2 plates(vec2 p, float n){ vec2 q = p*n, i = floor(q), f = fract(q), mg, mr; float md = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x,y), o = h2(mod(i+g,n)+3.), r = g+o*.86-f; float d = dot(r,r); if (d < md) { md = d; mr = r; mg = g; id = h1(mod(i+g,n)+11.); } } md = 9.; for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) { vec2 g = mg+vec2(x,y), o = h2(mod(i+g,n)+3.), r = g+o*.86-f; if (dot(mr-r,mr-r) > 1e-4) md = min(md, dot(.5*(mr+r), normalize(r-mr))); } return vec2(md, id); }
`, BAKE = `${HEAD}
  void main(){ vec2 p = vUv; float h = 0., t = .5, e = -1.;
    #if LAYER == 0
    { vec2 a = stones(p, 26., .30), b = stones(p+.31, 60., .42), c = stones(p+.67, 130., .5); h = .020*fb(p,5.) + .010*fb(p+.4,22.) + .010*a.x*2. + .0052*b.x*2. + .0024*c.x*2.; t = .30+.42*fb(p+.2,9.)+.16*(vn(p,190.)-.5) + step(.02,a.x)*(.10+.30*(a.y-.4)) + step(.02,b.x)*(b.y-.5)*.34; }
    #elif LAYER == 1
    { vec2 a = stones(p+.11, 30., .07), b = stones(p+.57, 74., .12); h = .013*fb(p,6.) + .0045*fb(p+.4,30.) + .008*a.x*2. + .0040*b.x*2.; t = .42+.34*fb(p+.6,7.)+.08*(vn(p,210.)-.5) + step(.02,a.x)*(a.y-.6)*.4 + step(.02,b.x)*(b.y-.6)*.3; }
    #elif LAYER == 2
    { vec2 w = p + .030*vec2(fb(p,4.)-.5,fb(p+.5,4.)-.5) + .010*vec2(fb(p+.2,14.)-.5,fb(p+.8,14.)-.5); vec2 a = plates(w*vec2(1.,1.), 6.), b = plates(w+.37, 15.), c = plates(w+.71, 36.), s = stones(p+.23, 90., .22); float v = .35+1.3*fb(p+.6,5.), far = smoothstep(.02,.10,a.x);      // great plates 40 cm across with cracks one can lose a finger in, wide here and narrow there; finer ones divide them but seldom run right through; crumbs
      float big = smoothstep(.022*v,.105*v,a.x), mid = mix(1., smoothstep(.0,.060,b.x), (.35+.65*step(.30,h1(vec2(b.y*91.,3.))))*smoothstep(.25,.62,fb(p+.15,7.)+.18)), fine = mix(1., smoothstep(.0,.055,c.x), .60*step(.52,h1(vec2(c.y*57.,8.))));
      h = .030*big*(1.-.20*smoothstep(.10,.40,a.x)) + .011*mid*big + .0045*fine*mid*big + .012*fb(p+.3,12.)*big + .003*s.x*far; t = (.50+.30*(a.y-.5)+.16*(b.y-.5)+.24*(fb(p,30.)-.5)+.10*(vn(p,180.)-.5))*mix(.10,1.,big)*mix(.42,1.,mid)*mix(.70,1.,fine)*(.92+.08*far) + step(.02,s.x)*far*(s.y-.45)*.22; }
    #elif LAYER == 3
    { float w = fb(p,3.), r = p.y*32.+2.6*w+.8*vn(p,9.), s = .5+.5*sin(6.28318*(r+.10*sin(6.28318*r))), k = smoothstep(.40,.66,fb(p+.7,4.)); h = .006*s*s*k + .022*fb(p+.2,5.) + .010*fb(p+.55,11.) + .0020*vn(p,150.); t = .40+.22*s*k+.24*fb(p+.9,12.)+.22*(vn(p,260.)-.5); }
    #elif LAYER == 4
    { vec2 a = plates(p, 210.), b = plates(p+.37, 420.), m = plates(p+.71, 380.); float big = step(.62,a.y)*smoothstep(.04,.26,a.x), mica = step(.76,m.y)*smoothstep(.0,.22,m.x)*smoothstep(.40,.62,vn(p,46.)+.35*(vn(p+.2,150.)-.5));      // granite: feldspars as large as a fingernail in a finer mass, and nests of black mica
      t = mix(mix(.22+.50*b.y+.14*(vn(p+.5,90.)-.5), .62+.34*fract(a.y*7.3), big*.8), .06, .75*mica); h = .0010*big + .0012*smoothstep(0.,.35,b.x)*(.3+b.y) - .0014*mica + .0040*fb(p,34.) + .0060*fb(p+.3,11.); e = 0.;
      for (int l = 0; l < 3; l++) { float n = l == 0 ? 15. : l == 1 ? 38. : 96.; vec2 q = p*n+float(l)*.37, i = floor(q); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i+vec2(x,y), r = h2(mod(c,n)+float(l)*31.+n), o = h2(mod(c,n)+float(l)*17.+n+7.), d = q-c-.2-.6*o; float R = mix(.16,.46,r.y*r.y), w = length(d)/R*(1.+.09*sin(atan(d.y,d.x)*(5.+floor(o.x*6.))+r.y*40.)+.55*(vn(p+.13*float(l),n*5.)-.5)); e = max(e, r.x*smoothstep(1.,.93,w)); } } }      // rosettes of lichen: each has its rank, and the more there is at a place, the more of them show
    #else
    { float b = 0., c = .32; for (int l = 0; l < 3; l++) { float n = 11.+5.*float(l); vec2 q = p*n+float(l)*.37, i = floor(q); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) for (int k = 0; k < 4; k++) { vec2 g = i+vec2(x,y), o = h2(mod(g,n)+float(k*13+l*57)), r = h2(mod(g,n)+float(k*7+l*31)+90.); float a = r.x*6.28318, L = .35+.65*r.y; vec2 d = q-g-o, u = vec2(cos(a),sin(a)); float s = clamp(dot(d,u),-L,L), e = length(d-u*s-vec2(-u.y,u.x)*.12*s*s*(r.y-.5)), H = 1.-e/(.030+.022*r.x); if (H > 0.) { H = sqrt(H)*(.4+.6*o.x)+.35*float(l); if (H > b) { b = H; c = .50+.50*r.y*o.y; } } } } h = .010*b+.010*fb(p,8.); t = c; }
    #endif
    gl_FragColor = vec4(h, t, e, 1.); }`, soil = (i) => `#define LAYER ${i}\n${BAKE}`;      // a shader for each: with all six in one, Windows needs five to fifteen seconds to translate it
const NORMALS = `uniform sampler2D t; uniform float px, steep; varying vec2 vUv; void main(){ vec3 a = texture2D(t, vUv).rgb; float u = steep*${(1 / TILE).toFixed(5)}/px*.5; vec2 g = vec2(texture2D(t, vUv+vec2(px,0.)).r-texture2D(t, vUv-vec2(px,0.)).r, texture2D(t, vUv+vec2(0.,px)).r-texture2D(t, vUv-vec2(0.,px)).r)*u; gl_FragColor = vec4(clamp(.5+.5*g, 0., 1.), a.b < 0. ? clamp(a.r*22., 0., 1.) : a.b, clamp(a.g, 0., 1.)); }`;
export { HEAD, TILE, soil };
export function bake(renderer, size, kinds = [0, 1, 2, 3, 4, 5].map(soil), rise = [1, 1, 0.8, 1.1, 1, 1]) {
  const out = new THREE.WebGLArrayRenderTarget(size, size, 6, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), mid = new THREE.WebGLRenderTarget(size, size, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); for (const q of [out.texture, mid.texture]) q.wrapS = q.wrapT = THREE.RepeatWrapping;
  const A = kinds.map((k) => painter(k, { seed: { value: 3 } })), b = painter(NORMALS, { t: { value: mid.texture }, px: { value: 1 / size }, steep: { value: 1 } });
  for (let i = 0; i < 6; i++) { renderer.setRenderTarget(mid); A[i].render(renderer); b.material.uniforms.steep.value = rise[i]; renderer.setRenderTarget(out, i); b.render(renderer); } renderer.setRenderTarget(null); mid.dispose(); for (const q of [...A, b]) { q.material.dispose(); q.dispose(); } return out;
}
/** Everything that is painted once while loading, for early.js. */
export const paints = (coarse) => [...[0, 1, 2, 3, 4, 5].map(soil), NORMALS, ...heights(coarse), BANDS, ...weathers];

// ---------- the ground ----------
// sRGB, read off photographs of that country in open light; which one is worth what is told where it is used
const col = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
/** Up to how many metres each size of square reaches, for faster and for slower graphics chips (squares in grade.js). As coarse as can be without a gap: up to its limit plus the diagonal of a square of the next size, that one must not begin to melt into the one after it, which it does at 0.8 of its own limit. The numbers of the ground are 20 cm apart, so what is finer than that only serves the bulge round a tyre; and further off, squares finer than these are less than a pixel high, and each pixel is then painted three or four times over. */
const LADDERS = [[0, 4.4, 11, 24.5, 51.5, 106, 1e9], [0, 0, 6.5, 18.5, 44, 97, 1e9]];
export { LAST, NORMALS, LADDERS };
export const GOLD = ['#a4864c', '#c7a865', '#8d6f3f'];      // dry grass: as a whole, its tips in the light, its shaded foot
const SHARED = `
  varying vec3 vW, vWN; varying vec4 vM, vA; varying float vRoad, vLine, vFar; varying vec2 vWide;      // vM: sand, black, rock, grass. vA: how near a truck is (above 0: stand.js; beside the strip: how light it is), hollow (+) or ridge (-), a tyre's print, a tyre standing here. vWide: the slope of the ground as a whole, over 2.4 m
  float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  uniform sampler2D tN; float gn(vec2 p){ vec2 i=floor(p), f=p-i; return textureLod(tN, (i+.5+f*f*(3.-2.*f))/256., 0.).r; }`;      // soft noise, one step to the metre: the four numbers round a place are blended by the graphics card itself
/** 256 x 256 numbers between 0 and 1 by chance, for the soft noise in the shaders. */
let speck = null; export const SPECK = () => { if (speck) return speck; const R = rng(77), D = new Uint8Array(65536); for (let i = 0; i < 65536; i++) D[i] = 256 * R(); speck = new THREE.DataTexture(D, 256, 256, THREE.RedFormat); speck.wrapS = speck.wrapT = THREE.RepeatWrapping; speck.magFilter = speck.minFilter = THREE.LinearFilter; speck.needsUpdate = true; return speck; };
export class Plain {
  constructor(world, renderer, coarse) {
    this.w = world; this.r = renderer; this.size = coarse ? 512 : 1024; this.group = new THREE.Group(); const V4 = (n, z = 0) => Array.from({ length: n }, () => new THREE.Vector4(1e6, 0, z, 1));
    this.U = { uRain: { value: 0 }, uWet: { value: 0 }, uSoak: { value: 0 }, uT: { value: 0 }, uTruck: { value: V4(5) }, uWheel: { value: V4(4) }, uEye: { value: new THREE.Vector3() }, uFog: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uLevel: { value: world.level }, tL: { value: null }, tK: { value: null }, tN: { value: SPECK() }, uEven: { value: 0.14 } }; this.pileAt = { x: 1e6, z: 1e6 }; this.river = { material: {} }; this.clod = { material: {} };
  }
  async load() { this.again(); this.track(); this.country(); this.group.add(this.lumber = lumber(this.w)); this.water = new Water(this.w, this.U, this.r); this.group.add(this.water.group); this.heaven = new Heaven(this.r, this.U, this.size < 1024); this.sky = this.heaven.mesh; this.sky.renderOrder = LAST + 3; this.group.add(this.sky); this.water.ready(this.heaven); }
  /** The hour's light and air, before anything is lit by them. */
  air(D, sun, grey, dt) { this.heaven.air(D, sun, grey, dt); this.water.draw(D, this.heaven); this.D = D; }
  /** What the graphics card has made itself has to be made again when it was taken away. */
  again() { this.baked?.dispose(); this.baked = bake(this.r, this.size); this.U.tL.value = this.baked.texture; this.worn?.dispose(); this.worn = weather(this.r); this.U.tK.value = this.worn.texture; this.heaven?.again(); this.water?.again(); if (this.S) this.kinds(); }
  setBridge() {}
  /** The grass goes on where its blades end. */
  grass(sward) { this.sward = sward; this.water.wind(sward.U); this.strand = new Strand(this.w, this.U); this.group.add(this.strand.group); for (const m of [this.soil, this.mat]) m.needsUpdate = true; }

  material(track) {
    const m = new THREE.MeshLambertMaterial(), n = this.w.ns; if (track) m.defines = { TRACK: '' };
    m.onBeforeCompile = (s) => {
      const { uTruck, ...U } = this.U; Object.assign(s.uniforms, U, STAND, { uUnder: uTruck });      // the grass has a uTruck of its own
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        ${SHARED}
        #ifdef TRACK
        attribute vec4 at; uniform highp sampler2D tH, tS; uniform vec3 uEye; uniform float uEven; uniform vec4 uWheel[4]; ${STAND_GLSL}
        #define HT(a, b) texelFetch(tH, ivec2(clamp(i.y+(b), 0, ${ND - 1}), clamp(i.x+(a), 0, ${n - 1})), 0).r
        float hAt(vec2 g){ g = clamp(g, vec2(0.), vec2(${n - 1}., ${ND - 1}.)); ivec2 i = ivec2(min(floor(g), vec2(${n - 2}., ${ND - 2}.))); vec2 f = g-vec2(i); return mix(mix(HT(0,0), HT(0,1), f.y), mix(HT(1,0), HT(1,1), f.y), f.x); }
        #else
        attribute vec4 mat;
        #endif`).replace('#include <beginnormal_vertex>', `
        #ifdef TRACK                                                          // a square of the grid: where it lies comes out of the textures. Towards the edge of its zone every second line slides on to the next one, until it fits the coarser squares beyond: nothing jumps
        vec2 g = at.xy + position.xy*at.z; float e = length(vec3(g.x*${DS}-uEye.x, (g.y-${MID}.)*${DD}-uEye.y, uEye.z)); g -= mod(position.xy, 2.)*at.z*smoothstep(.80, .97, e/at.w); g = clamp(g, vec2(0.), vec2(${n - 1}., ${ND - 1}.));
        ivec2 i = ivec2(min(floor(g), vec2(${n - 2}., ${ND - 2}.))); vec2 f = g-vec2(i); float h0 = HT(0,0), h1 = HT(0,1), h2 = HT(1,0), h3 = HT(1,1), y = mix(mix(h0,h1,f.y), mix(h2,h3,f.y), f.x);
        vec2 sl = vec2(mix(mix(h2-HT(-1,0), HT(2,0)-h0, f.x), mix(h3-HT(-1,1), HT(2,1)-h1, f.x), f.y)/${2 * DS}, mix(mix(h1-HT(0,-1), HT(0,2)-h0, f.y), mix(h3-HT(1,-1), HT(1,2)-h2, f.y), f.x)/${2 * DD}), vS = vec2(g.x*${DS}, (g.y-${MID}.)*${DD});
        float far = length(vec3(vS-uEye.xy, uEye.z)), wide = clamp((far-15.)*.10, 0., 8.), R = clamp(far*uEven, 1., 12.); if (far > 6.) { vec2 r = vec2(R, R*${(DS / DD).toFixed(3)}), o = vec2(r.x, -r.y); float a = hAt(g+r), b = hAt(g+o), c = hAt(g-o), d = hAt(g-r), k = smoothstep(.2, 1.4, wide), up = max(abs(a-d), abs(b-c))/(R*${(2.83 * DS).toFixed(3)}), edge = smoothstep(.32, .75, up)*smoothstep(6., 12., far), w = wide/R; y = mix(y, (a+b+c+d)*.25, mix(k*w*w, 1., edge)*.8); sl = mix(sl, vec2((a+b-c-d)/(4.*r.x*${DS}), (a+c-b-d)/(4.*r.y*${DD})), mix(k*w, 1., edge)); }      // further off the squares are larger than an edge is wide, and every bank would be cut like a saw. So the ground is evened out there: a little everywhere, the more the further, and wholly over the width of a square (R) where it is steep. It depends on the place alone and not on the square, so nothing gapes
        vec4 S = textureLod(tS, vec2((g.y+.5)/${ND}., (g.x+.5)/${n}.), 0.); float foot = 0.; for (int q = 0; q < 4; q++) { vec2 a = abs(vS-uWheel[q].xy); float r = length(max(a-vec2(.12,.07), 0.)); foot = max(foot, uWheel[q].z*(1.-smoothstep(.02,.24,r))); y += uWheel[q].w*smoothstep(.02,.10,r)*(1.-smoothstep(.12,.30,r)); }
        vWide = vec2((HT(6,0)-HT(-6,0))/${(12 * DS).toFixed(2)}, (HT(0,7)-HT(0,-7))/${(14 * DD).toFixed(2)}); vA = vec4(standBy(vec2(vS.x,-vS.y)), S.z*2.-1., S.x, foot); vM = vec4(0.); vRoad = S.w; vLine = S.y; vFar = 0.; vec3 objectNormal = normalize(vec3(-sl.x, 1., sl.y));
        #else
        vec3 objectNormal = normal; vM = mat; vA = vec4(1.,0.,0.,0.); vRoad = vLine = 0.; vFar = 1.; vWide = vec2(0.);
        #endif`).replace('#include <begin_vertex>', `
        #ifdef TRACK
        vec3 transformed = vec3(vS.x, y, -vS.y);
        #else
        vec3 transformed = position;
        #endif
        vW = transformed; vWN = objectNormal;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        #define GROUND
        #define LAMPLIT .22
        precision highp sampler2DArray; uniform sampler2DArray tL; uniform float uWet, uSoak, uT, uRain, uLevel; uniform vec3 uSun; ${SHARED}${SHORE_PARS}
        #ifdef TRACK
        uniform sampler2D tM, tO, tK, tS; ${STAND_GLSL}
        #endif
        vec3 gN; vec2 gUnder = vec2(1.); float gA = 1., gSun = 1., gWet = 0., gGrass = 1., gPale = 0.;      // gUnder: what a truck leaves of the light (stand.js). gPale: snow, ice, salt
        vec2 gX, gY; vec4 L(float l, vec2 u){ return texture(tL, vec3(u, l)); } vec4 L(float l, vec2 u, float k){ return textureGrad(tL, vec3(u, l), gX*k, gY*k); } vec4 L(float l, vec2 u, vec2 x, vec2 y){ return textureGrad(tL, vec3(u, l), x, y); }      // gX, gY: how far the next pixel lies, in squares of TILE metres. Whatever is looked up in a branch is told so (k: how much finer than that): left to find out by itself, Direct3D works out every kind of ground for every pixel, whichever it is${STONE}
        float edge(float w, float n){ return smoothstep(.30, .70, w + (n-.5)*2.4*w*(1.-w)); }`)
        .replace('#include <map_fragment>', `
        vec4 M = vM, O = vec4(0.); float dist = length(vViewPosition), m1 = gn(vW.xz*.23), m2 = gn(vW.xz*1.3), m3 = gn(vW.xz*.047+7.); vec3 N = normalize(vWN), V = normalize(cameraPosition-vW);
        #ifdef TRACK
        M = texture(tM, vec2((-vW.z*${(1 / DD).toFixed(4)}+${MID + 0.5})/${ND}., (vW.x*${(1 / DS).toFixed(4)}+.5)/${n}.)); O = texture(tO, vec2((-vW.z*${(1 / DD).toFixed(4)}+${MID + 0.5})/${ND}., (vW.x*${(1 / DS).toFixed(4)}+.5)/${PART / DS + 1}.));      // what lies on the plain only: its last row, which is empty, goes on over the road
        #endif
        #ifdef TRACK
        float hard = smoothstep(46., 30., dist); vec4 T4 = hard > 0. ? textureLod(tS, vec2((-vW.z*${(1 / DD).toFixed(4)}+${MID + 0.5})/${ND}., (vW.x*${(1 / DS).toFixed(4)}+.5)/${n}.), 0.) : vec4(0.);      // near by the road, its pale lines and the prints of tyres are read for every pixel: the corners of the squares lie too far apart to show their edges
        vec2 rl = mix(vec2(vRoad, vLine), T4.wy, hard), pr = mix(vA.yz, vec2(T4.z*2.-1., T4.x), hard);
        #else
        vec2 rl = vec2(vRoad, vLine), pr = vA.yz;
        #endif
        float cut = smoothstep(.86, .62, N.y)*(1.-M.b); vec2 p = vW.xz, u = p/${TILE}, q = mix(u, vec2((vW.x+vW.z)/${TILE}, vW.y/${TILE}), step(.5, cut)), sl = vec2(0.); float ro = 1.; gX = dFdx(u); gY = dFdy(u); vec2 qX = dFdx(q), qY = dFdy(q), upX = dFdx(vW.yy)/${TILE}, upY = dFdy(vW.yy)/${TILE};
        //<paint
        // The colours are measured: what photographs of that country show, turned round into what a surface must throw back under this sun to look like that (linear). Baked earth first, and straw where tufts have been: that is what one sees between them
        // how much there is of each: road, black soil, sand, granite. From that and from the grass standing on it one knows how much of the soil shows (svHid 1: nothing), and what does not show is not worked out
        float vL = rl.y, vR = rl.x, road = smoothstep(.30, .70, vR + (m2-.5)*.45*(1.-abs(2.*vR-1.)) + (m1-.5)*.25*(1.-abs(2.*vR-1.))), blk = edge(M.g, m2*.5+m1*.5), snd = edge(M.r, m2*.6+m1*.4), rok = smoothstep(.35, .65, M.b + (m2-.5)*.25); if (vW.x > 480. && M.b > .01 && M.b < .99) rok = smoothstep(.38, .62, M.b + ((m2-.5)*.95+(m1-.5)*.50+(gn(vW.xz*4.7)-.5)*.45)*min(1., 3.*M.b*(1.-M.b)));      // on the road to Burundi the edge of the rock is torn over a metre and a half, and red earth lies on it (soften)
        gGrass = (vM.a > 0. ? vM.a : (1.-rok)*(1.-snd)*(1.-.9*road))*(1.-cut); svStand(gGrass); vec3 c = vec3(.26,.15,.08);
        if (svHid < .985) { vec4 zo = zone(vec2(vW.x, -vW.z)), a = L(0., q, qX, qY); float t = a.a*.72 + (m1-.5)*.34 + (m2-.5)*.16 + .10; c = mix(mix(vec3(.140,.074,.041), vec3(.262,.137,.073), clamp(t*2.,0.,1.)), vec3(.405,.232,.125), clamp(t*2.-1.,0.,1.)); c *= mix(vec3(.96,1.,1.05), vec3(1.05,.97,.92), m3); sl = a.xy*2.-1.;
        float straw = smoothstep(.10, .60, M.a + (m2-.5)*.3)*(1.-cut); if (straw > .01) { vec4 b = L(5., u*1.12+.3, 1.12); float k = straw*smoothstep(.28, .55, b.b + b.a*.35 + (m2-.5)*.3); c = mix(c, mix(vec3(.118,.072,.036), vec3(.330,.205,.108), b.a)*(.72+.5*b.b), k*.85); sl = mix(sl, (b.xy*2.-1.)*.8, k); }
        { float herb = zo.x*(1.-.6*zo.y)*smoothstep(.12, .75, M.a + (m2-.5)*.5 + (m1-.5)*.4)*(1.-cut)*(1.-smoothstep(1440., 1470., vW.x)); c = mix(c, mix(vec3(.040,.047,.016), vec3(.120,.128,.046), a.a*.8 + (m2-.5)*.3), herb*.72); }      // where it is green, low herbs cover the ground between the tufts
        if (cut > .01) { float y = vW.y*3.1 + 1.3*gn(vec2(vW.x+vW.z,vW.y)*.4), l = gn(vec2(y, 3.5))*.6+gn(vec2(y*2.9, 9.))*.4; c = mix(c, vec3(.235,.128,.070)*mix(.62, 1.25, l)*mix(.8, 1.2, a.a), cut); }      // where it has broken off one sees its layers
        // what a fire has left: ash, black stubs, and the red earth coming through
        if (O.g > .01) { float k = smoothstep(.25,.7,O.g+(m2-.5)*.3); c = mix(c, mix(vec3(.040,.036,.036), vec3(.105,.090,.082), a.a*.7+m2*.4)*(.8+.4*m1), k*.92); }
        // the hills of the termites
        if (O.r > .01) { float k = smoothstep(.2,.6,O.r); vec4 b = L(0., q*1.7, qX*1.7, qY*1.7); c = mix(c, mix(vec3(.085,.048,.026), vec3(.205,.112,.056), b.a*.8+gn(vW.xz*3.+vW.y*4.)*.35), k); gA *= 1.-.35*k*(1.-b.b); }
        // the road: two smooth pale lines where the wheels go, stones and tufts between them, darker patches; where a tyre has just been one sees its print
        if (road > .01) { vec4 b = L(1., u*.93+.17, .93), s = L(0., u*1.21+.4, 1.21); float line = clamp(vL*1.15 + (m2-.5)*.35, 0., 1.), dust = clamp(b.a*.9 + (m1-.5)*.5 + .12 - pr.x*.30, 0., 1.); vec3 crown = mix(vec3(.185,.088,.049), vec3(.345,.168,.096), s.a*1.1 + (m1-.5)*.3), way = mix(vec3(.330,.150,.084), vec3(.470,.252,.128), dust); float w = clamp(pr.y*1.4, 0., 1.); way *= 1.-.14*w; c = mix(c, mix(crown, way, smoothstep(.15,.75,line)), road); sl = mix(sl, mix(s.xy, b.xy, line)*2.-1., road*(1.-.5*w)); float n_ = smoothstep(16., 5., dist)*road; c *= 1.+n_*.85*(s.a-.5); sl += n_*(s.xy*2.-1.)*.75*(.3+line); }      // n_: near the eye the small stones of s show in the lines of the wheels as well, or the road looks like felt under a sharp truck. No further look into a picture for that
        // towards the west: darker and damp where it is green, the red earth of Burundi, pale dust on the palm flat; wet and dark along the river (the edge of the lake: SHORE in road/water.js)
        c *= mix(vec3(1.), vec3(.74,.78,.82), zo.x*(1.-zo.y)*(1.-smoothstep(1440., 1470., vW.x))); c *= mix(vec3(1.), vec3(.84,.60,.55), zo.y); c *= mix(vec3(1.), vec3(1.22,1.58,1.45), smoothstep(1440., 1470., vW.x));
        float shore = (1.-smoothstep(.02,.40, vW.y-uLevel+(m2-.5)*.25))*step(abs(vW.x-790.), 45.); c *= 1.-.52*shore; ro = mix(ro, .6, shore*.6);
        // black cotton soil: mid-grey and cracked when it is dry. Soaked, the cracks close, it gets a dark kneaded skin, and puddles in every hollow mirror the sky. Where a tyre has been (prt) it is squeezed lumpy and shiny, and no water stands
        if (blk > .01) { vec4 b = L(2., u, 1.); float worn = road*smoothstep(.2,.8,vL); vec3 d = mix(vec3(.034,.029,.026), vec3(.158,.134,.116), clamp(b.a*1.75 + (m1-.5)*.26 + (m2-.5)*.14, 0., 1.)); d = mix(d, mix(vec3(.122,.103,.089), vec3(.200,.167,.139), b.a*.5+m2*.5), worn*.85); float pool = smoothstep(.50,.66, gn(vW.xz*.41+3.)*.55+gn(vW.xz*1.27)*.3+gn(vW.xz*4.1)*.15+.22*pr.x+.05*worn)*smoothstep(.35,.95,uSoak), prt = clamp(pr.y*1.5-.15,0.,1.)*smoothstep(.1,.6,uSoak); pool *= 1.-.85*prt; vec3 mud = mix(vec3(.047,.0415,.032)*(.62+.35*m2+.45*mix(b.a,.45,uSoak*.8)), vec3(.020,.018,.013), pool); vec2 knead = vec2(gn(vW.xz*13.), gn(vW.xz*13.+19.))-.5; mud *= 1.+prt*(.55*knead.x-.22); c = mix(c, mix(d, mud, uSoak), blk); sl = mix(sl, mix((b.xy*2.-1.)*mix(1.10*(1.-.75*worn), .12, uSoak) + uSoak*.55*(vec2(gn(vW.xz*7.3), gn(vW.xz*7.3+19.))-.5), rings(vW.xz, uT, uRain)*.10, pool) + prt*1.7*knead, blk); ro = mix(ro, mix(1., mix(mix(.62,.40,prt),.03,pool), uSoak), blk); gA *= mix(1., mix(.62+.38*b.b, 1., max(uSoak, worn)), blk); }
        // sand of the river
        if (snd > .01) { bool lies = abs(N.y) > .8; vec4 b = L(3., lies ? u : q, lies ? gX : qX, lies ? gY : qY); vec3 d = mix(vec3(.222,.163,.109), vec3(.392,.297,.202), clamp(b.a*1.05 + (m1-.5)*.22 + .06, 0., 1.)); d *= mix(vec3(1.), vec3(.84,.80,.76), smoothstep(.15,.75,pr.x)); c = mix(c, d, snd); sl = mix(sl, (b.xy*2.-1.)*(1.-.5*pr.y), snd); }
        ${ROCK.replaceAll('TILE', TILE.toFixed(2))}
        ${SHORE}
        }
        //paint>
        float damp = clamp(uWet*1.25-.25, 0., 1.)*(1.-blk); c *= mix(vec3(1.), vec3(.615,.555,.51), damp); ro = mix(ro, .5, damp*.48);      // rain makes earth darker and redder: water takes the blue out of it first. It only shines where it stands in puddles; a damp slope is no mirror, or red soil turns lilac under a grey sky
        #ifdef TRACK
        if (vA.x > 0.) gUnder = standing(vW.xz, gPale, dapple(vViewPosition, directionalLights[0].direction, directionalLights[0].color)); gA *= gUnder.x;
        #else
        gA *= vA.x;
        #endif
        c *= 1.-.45*vA.w; gA *= 1.-.30*clamp(pr.x,0.,1.); gWet = (1.-ro);
        gN = normalize(N - vec3(sl.x, 0., -sl.y)*mix(.55, .0, smoothstep(40., 160., dist))*vec3(1.,1.,-1.)); diffuseColor.rgb = c;`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);')
        .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= gA; reflectedLight.directDiffuse *= mix(1., gA/max(gUnder.x, .01), .35)*gUnder.y*gSun;
        if (gWet > .02) { vec3 r = reflect(-V, gN); float f = .03+.72*pow(1.-clamp(dot(V,gN),0.,1.), 5.); reflectedLight.indirectDiffuse += hemisphereLights[0].skyColor*f*gWet*gUnder.x*(.25+.75*clamp(r.y*2.,0.,1.)); reflectedLight.directDiffuse += directLight.color*pow(clamp(dot(r,uSun),0.,1.), mix(26., 340., gWet*gWet))*(.10 + f)*mix(.1, 4.5, gWet*gWet)*smoothstep(.02, .16, gWet); }`);      // the sun on wet ground comes in slowly: it began at once, and ran along every bank as a dead straight line where the mud was hardly damp
      if (this.sward) this.sward.onGround(s); else s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat svHid = 0.; void svStand(float g){}');
    }; m.customProgramCacheKey = () => 'plain' + !!track; return m;
  }

  // ---------- the area: textures say how high it is and what it is made of, squares of a few sizes are laid out over it ----------
  track() {
    const w = this.w, n = w.ns, T = (a, f, t, mip) => { const x = new THREE.DataTexture(a, ND, n, f, t); x.minFilter = t === THREE.FloatType ? THREE.NearestFilter : mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.magFilter = t === THREE.FloatType ? THREE.NearestFilter : THREE.LinearFilter; x.generateMipmaps = !!mip; if (mip) x.anisotropy = 4; x.needsUpdate = true; return { value: x }; };
    this.S = new Uint8Array(n * ND * 4); this.U.tH = T(w.h, THREE.RedFormat, THREE.FloatType); this.U.tS = T(this.S, THREE.RGBAFormat, THREE.UnsignedByteType); this.U.tM = T(null, THREE.RGBAFormat, THREE.UnsignedByteType, true); this.U.tO = T(null, THREE.RGBAFormat, THREE.UnsignedByteType, true); this.kinds();
    const g = new THREE.InstancedBufferGeometry(), v = [], id = []; for (let a = 0; a <= 16; a++) for (let b = 0; b <= 16; b++) { v.push(a, b, 0); if (a < 16 && b < 16) { const q = a * 17 + b; id.push(q, q + 17, q + 1, q + 1, q + 17, q + 18); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('at', this.at = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4)); this.at.setUsage(THREE.DynamicDrawUsage); g.setIndex(id);
    const m = this.fine = new THREE.Mesh(g, this.soil = this.material(true)); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = LAST; m.onBeforeRender = (r, sc, c) => { this.cam = c; this.whole = false; }; this.group.add(m); this.back = backOf(m); this.group.add(this.back); this.mat = this.material(false); this.refresh();
  }
  /** The two pictures that say what the ground is made of: M for all of it, O for what lies on the plain only. The graphics card keeps them; here they are let go of again, and made anew when it has lost them. */
  kinds() {
    const w = this.w, n = w.ns * ND, m = (PART / DS + 1) * ND, M = new Uint8Array(n * 4), O = new Uint8Array(m * 4), up = (t, data, height) => { t.image = { data, width: ND, height }; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; }; for (let k = 0, q = 0; k < n; k++, q += 4) { M[q] = w.sand[k]; M[q + 1] = w.black[k]; M[q + 2] = w.rock[k] && (k < m && (k % ND) > MID ? w.rock[k] * rim(Math.floor(k / ND) * DS, (k % ND) * DD - HALF) : w.rock[k]); M[q + 3] = w.grass[k]; } for (let k = 0, q = 0; k < m; k++, q += 4) { O[q] = w.clay[k]; O[q + 1] = w.burnt[k]; O[q + 2] = w.green[k]; } this.soften(M); up(this.U.tM.value, M, w.ns); up(this.U.tO.value, O, m / ND);      // rim: where the granite hill ends. The step lies on the other side of the road and has an edge of its own (slow91.js)
  }
  /** The rock that lies bare on the road to Burundi: in the picture its edge gets a slope of a metre and a half, for the painter to tear. What wheels feel stays as it is. */
  soften(M) {
    const w = this.w, a = Math.round(480 / DS), b = Math.min(w.ns, Math.round(1452 / DS)), rows = []; for (let i = a; i < b; i++) for (let k = i * ND, e = k + ND; k < e; k++) if (w.rock[k]) { rows.push(i); break; } if (!rows.length) return; const r = 4, q = 5, T = new Float32Array(ND);      // r: rows of 20 cm to either side, q: columns of 16
    const at = new Set(); for (const i of rows) for (let j = -r; j <= r; j++) if (i + j >= a && i + j < b) at.add(i + j); for (const i of at) { T.fill(0); for (let j = -r; j <= r; j++) { const m = clamp(i + j, 0, w.ns - 1) * ND; for (let c = 0; c < ND; c++) T[c] += w.rock[m + c]; } let s = 0; for (let c = 0; c < q; c++) s += T[c]; for (let c = 0; c < ND; c++) { s += T[Math.min(ND - 1, c + q)] - (c > q ? T[c - q - 1] : 0); M[4 * (i * ND + c) + 2] = s / ((2 * r + 1) * (2 * q + 1)); } }
  }
  row(r) { const w = this.w, S = this.S; for (let j = 0, q = r * ND, k = q * 4; j < ND; j++, q++, k += 4) { const hol = (w.h[q - Math.min(j, 4)] + w.h[q + Math.min(ND - 1 - j, 4)]) / 2 - w.h[q]; S[k] = 255 * w.tread[q]; S[k + 1] = w.line[q]; S[k + 2] = clamp(hol * 2.5 + 0.5, 0, 1) * 255; S[k + 3] = w.road[q]; } }
  refresh() { for (let i = 0; i < this.w.ns; i++) this.row(i); this.w.dirty.clear(); this.w.rows.clear(); for (const t of [this.U.tH, this.U.tS]) { t.value.clearUpdateRanges(); t.value.needsUpdate = true; } this.whole = true; }
  update(s, dt, eye, far) {
    this.U.uT.value += dt; const w = this.w, { tH, tS } = this.U; this.U.uSoak.value = w.soaked || 0;
    for (const r of w.rows) this.row(r); if (!this.whole) sendRows([[tH.value, w.rows], [tS.value, w.rows]]); w.rows.clear(); w.dirty.clear();      // rows: those that wheels, spades and shells have touched (Savannah.mark)
    w.locate(eye.x, eye.z, Q); this.water?.see(eye); this.water?.wake(this.U.uTruck.value[0], dt); s = clamp(eye.x, -200, w.len + 200); const d = clamp(-eye.z, -300, 300), up = Math.max(0.3, eye.y - w.height(eye.x, eye.z)), c = this.cam, F = c && c.position === eye; if (F && this.D && this.strand) { this.strand.much = NOW.much; this.strand.update(c, this.D, this.U.uTruck.value[0]); } this.U.uEye.value.set(s, d, up); if (F) VIEW.setFromProjectionMatrix(MAT.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this.U.uEven.value = [0.14, 0.17][NOW.squares]; this.from = [s, d, up]; this.fine.geometry.instanceCount = this.lay(this.at, F ? VIEW : null);
  }
  /** Which squares to draw, and how fine: into the list `to`, only those that view sees, if there is one. */
  lay(to, view) {
    const w = this.w, A = to.array, F = !!view, [s, d, up] = this.from; let n = 0;
    const LOD = (this.ladders || LADDERS)[NOW.squares], put = (l, i, j) => {
      const q = 2 ** (l - 2), z = 16 * q, a = z / 2 * DS, b = z / 2 * DD; if (j >= ND - 1 || j + z <= 0 || i >= w.ns - 1 || i + z <= 0 || (this.span && (i >= this.span[1] || i + z <= this.span[0]))) return; const ms = (i + z / 2) * DS, md = (j + z / 2 - MID) * DD, e = Math.hypot(Math.max(0, Math.abs(ms - s) - a), Math.max(0, Math.abs(md - d) - b), up);
      if (F) { const r = clamp(Math.round(i + z / 2), 0, w.ns - 1); if (this.tall) { const [lo, hi] = this.tall(l, i, j); BALL.center.set(ms, (lo + hi) / 2, -md); BALL.radius = Math.hypot(a, b, (hi - lo) / 2) + 0.6; } else { BALL.center.set(ms, w.h[r * ND + clamp(Math.round(j + z / 2), 0, ND - 1)], -md); BALL.radius = Math.hypot(a, b) + 0.6 + z * 0.10; } if (!view.intersectsSphere(BALL)) return; }
      if (l && e < LOD[l - 1]) { const k = z / 2; put(l - 1, i, j); put(l - 1, i + k, j); put(l - 1, i, j + k); put(l - 1, i + k, j + k); } else if (n < MOST) { A[4 * n] = i; A[4 * n + 1] = j; A[4 * n + 2] = q; A[4 * n++ + 3] = LOD[l]; }
    };
    for (let i = 0; i < w.ns; i += ROOT) for (let j = MID % ROOT - ROOT; j < ND - 1; j += ROOT) put(TOP, i, j); to.clearUpdateRanges(); to.addUpdateRange(0, n * 4); to.needsUpdate = true; return n;
  }
  /** For her mirrors (rear.js): the same ground as far as R sees it, as fine as it is for the eye itself. */
  aft(R) { if (this.gone || !this.from) return; const g = this.back.geometry; R.hide(this.fine); g.instanceCount = this.lay(g.attributes.at, R.view); R.show(this.back); }
  /** Where the wheels stand. */
  strew(cam, s, truck) { const w = this.w; stand(w, truck, 1 - smooth(0.15, 0.85, this.D?.shade ?? 1)); truck.wheel.forEach((W, i) => { w.locate(W.c[0], W.c[2], Q); const on = Q.far ? 0 : smooth(0.12, 0, W.c[1] - 0.4 - (W.g.h ?? -1e9)); this.U.uWheel.value[i].set(Q.s, Q.d, on, on * Math.min(0.05, W.sink * 0.7)); }); }

  // ---------- the country round it, out to the wall of the rift and the far shore of the lake ----------
  /** Three frames of squares round the strip, each coarser than the last, and one of fine ones where the dry river leaves the plain. Every sheet is cut into pieces that are left out when nobody looks that way; at its rim it hangs down, the far ones by forty metres, so that nothing gapes where the squares of the next one are larger. */
  country() {
    const w = this.w, L = SIZE.len, H = (x, z) => { const d = Math.abs(z); return x > 1 && x < L - 1 && d < HALF - 1 ? w.gridH(x, -z) - (x > 4 && x < L - 4 && d < HALF - 3 ? 6 : 0.10) : country(x, -z) + hills(x, z) + (d < HALF + 1 && x > -1 && x < L + 1 ? 0.05 : 0); }, both = (A) => [...A.map((v) => -v).reverse(), ...A], out = (from, to, st, k) => { const A = []; for (let v = from; v < to; v += st, st *= k) A.push(v); A.push(to); return A; }, even = (a, b, st) => Array.from({ length: Math.round((b - a) / st) + 1 }, (_, i) => a + i * st), merge = (...A) => { const B = A.flat().sort((a, b) => a - b); return B.filter((v, i) => !i || v - B[i - 1] > 0.6); };      // 0.05: where it meets the fine ground a finger higher: lower, one saw the sky through the slit from outside
    /** X, Z: the lines of a sheet, holes: [x0, x1, z0, z1] that other sheets fill, cuts: where along x it is cut into pieces. */
    const sheet = (X, Z, holes, cuts, drop) => { const nx = X.length, nz = Z.length, piece = new Map(), of = (x) => cuts.filter((c) => x > c).length;
      const point = (g, a, b) => { const k = b * nx + a; let v = g.at.get(k); if (v !== undefined) return v; const x = X[a], z = Z[b], near = Math.hypot(Math.max(-x, x - L, 0), Math.max(0, Math.abs(z) - HALF)), e = clamp(0.012 * (near + 250), 2, 60), at = (p, q) => country(p, -q) + hills(p, q), gx = (at(x - e, z) - at(x + e, z)) / (2 * e), gz = (at(x, z - e) - at(x, z + e)) / (2 * e), l = 1 / Math.hypot(gx, 1, gz), y = H(x, z); v = g.P.length / 3; g.at.set(k, v); g.P.push(x, y, z); g.N.push(gx * l, l, gz * l);
        const d = -z, ad = Math.abs(d), riv = smooth(1.5, -1.5, beyond(x, d)) * (1 - smooth(150, 230, ad)), up = smooth(12, 60, hills(x, z)); g.C.push(x > 1452 ? smooth(1.34, 0.95, y - LAKE) : riv, clay(x, d) * (1 - smooth(130, 240, ad)), 0.75 * up * smooth(0.95, 0.80, l), x > PART ? Math.max(0.004, turf(x, d, 0)) : clamp((0.75 + 0.35 * noise(x / 60, z / 60)) * (1 - riv) * (1 - 0.35 * up), 0, 1)); return v; };
      const solid = (a, b) => { if (a < 0 || b < 0 || a >= nx - 1 || b >= nz - 1) return false; const x = (X[a] + X[a + 1]) / 2, z = (Z[b] + Z[b + 1]) / 2; return !holes.some(([p, q, r, s]) => x > p && x < q && z > r && z < s) && !(x > 1470 && Math.max(H(X[a], Z[b]), H(X[a + 1], Z[b]), H(X[a], Z[b + 1]), H(X[a + 1], Z[b + 1])) < LAKE - 7); };      // what lies deep under the lake nobody sees
      for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) { if (!solid(a, b)) continue; const id = of((X[a] + X[a + 1]) / 2); let g = piece.get(id); if (!g) piece.set(id, g = { P: [], N: [], C: [], I: [], at: new Map() }); const v = point(g, a, b), r = point(g, a + 1, b), u = point(g, a, b + 1), t = point(g, a + 1, b + 1); g.I.push(v, u, r, r, u, t);
        const hang = (p, q) => { const i = g.P.length / 3; for (const o of [p, q]) { g.P.push(g.P[3 * o], g.P[3 * o + 1] - drop, g.P[3 * o + 2]); g.N.push(...g.N.slice(3 * o, 3 * o + 3)); g.C.push(...g.C.slice(4 * o, 4 * o + 4)); } g.I.push(p, i, q, q, i, i + 1, p, q, i, q, i + 1, i); }; if (drop) { if (!solid(a, b - 1)) hang(v, r); if (!solid(a, b + 1)) hang(u, t); if (!solid(a - 1, b)) hang(v, u); if (!solid(a + 1, b)) hang(r, t); } }
      for (const { P, N, C, I } of piece.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.renderOrder = LAST + 1; this.group.add(m); this.far.push(m); } }; this.far = [];
    const side = [HALF - 4, HALF, 81, 87, 94, 102, 112, 124, 138, 154, 172, 192, 214, 238, 270, 306], K = [208, 304];      // K: where the dry river runs out of the plain. Its banks need squares of a metre and a half
    sheet(merge(even(-130, L + 130, 8), [0, 4, L - 4, L, ...K], even(762, 822, 2), even(1068, 1092, 3)), merge(both(side), even(-60, 60, 12)), [[4, L - 4, 4 - HALF, HALF - 4], [...K, 72, 238], [...K, -238, -72]], [K[0], 480, 740, 1080, 1400], 1.2);
    for (const e of [1, -1]) sheet(even(...K, 1.6), (e > 0 ? (A) => A : (A) => A.map((v) => -v).reverse())([HALF - 4, HALF, ...out(HALF + 2.4, 150, 2.5, 1), ...out(154, 238, 4, 1.06)]), [], [], 0.6);
    sheet(merge(both(out(130, 1300, 40, 1.14)).filter((v) => v < 0), even(-130, L + 130, 31), out(L + 130, 2900, 40, 1.14)), merge(both(out(306, 1500, 40, 1.14)), even(-270, 270, 45)), [[-130, L + 130, -306, 306]], [200, 800, 1400], 40);
    sheet(merge(both(out(1300, 9000, 130, 1.12)).filter((v) => v < 0), even(-1300, 2900, 140), out(2900, 10600, 130, 1.12)), merge(both(out(1500, 9000, 130, 1.12)), even(-1500, 1500, 150)), [[-1300, 2900, -1500, 1500]], [-1300, 800, 2900], 40);
  }
}
