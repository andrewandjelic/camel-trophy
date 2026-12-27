/* Dry grass from the bumper to the horizon.
 *
 * Three things that nobody may tell apart: tufts with every blade (to 62 m), broad fans of spikes (46 to 140 m), and from there on nothing but the colour of the ground. All of them ask
 * the same functions in STAND what grows at a place, what colour it has and how much light it gives back, so there is no ring where one takes over from the other. Nothing here is a picture with holes:
 * plain triangles, all the light worked out per corner, so a pixel costs next to nothing and MSAA smooths the edges.
 *
 *   const sward = new Sward({ height: (x, z) => y, cover: (x, z) => 0..1, box: [x0, z0, x1, z1] }); scene.add(sward.group);
 *   material.onBeforeCompile = (s) => sward.onGround(s);      // the ground under it and far behind it (any lit material of three.js)
 *   sward.update(cam, dt, { gust, sun: directionalLight, high: canvas.height });      // every frame, before the picture */
import * as THREE from 'three';
import { SUNS, DRIFT } from './jungle.js'; import * as ROAD91 from './road/plan.js'; import * as ROAD86 from './gulf.js'; import { GULF } from './world.js'; import { BREATH } from './hours.js'; import { NOW } from './grade.js'; import { LAID, MOVERS } from './press.js';
const { ZONE, zone } = GULF ? ROAD86 : ROAD91, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- what grows where: two seamless pictures that the graphics card and JavaScript both read ----------
export const TILE = 16, WIDE = 512;      // metres that the picture of the tufts and the picture of the land cover before they repeat
/** Seamless noise, 0 to 1 round 0.5: one layer for each number of cells, the finer ones weaker. */
export function clouds(n, seed, cells, gain = 0.55, punch = 1.5) {
  const R = rng(seed), out = new Float32Array(n * n); let sum = 0, amp = 1;
  for (const c of cells) { const G = Float32Array.from({ length: c * c }, R); sum += amp; for (let y = 0; y < n; y++) { const v = (y + 0.5) / n * c, j = Math.floor(v), g = v - j, t = g * g * (3 - 2 * g), a = (j % c) * c, b = ((j + 1) % c) * c; for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * c, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f), p = i % c, q = (i + 1) % c; out[y * n + x] += amp * lerp(lerp(G[a + p], G[a + q], s), lerp(G[b + p], G[b + q], s), t); } } amp *= gain; }
  for (let i = 0; i < out.length; i++) out[i] = clamp((out[i] / sum - 0.5) * punch + 0.5, 0, 1); return out;
}
export const texture = (n, layers) => { const D = new Uint8Array(n * n * 4); layers.forEach((L, k) => { for (let i = 0; i < n * n; i++) D[i * 4 + k] = clamp(L[i] * 255 + 0.5, 0, 255); }); const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
let LAND = null, TUFTS = null;
/** The land, 2 m a texel. Red: how thick the grass stands. Green: how tall. Blue: pale straw to red oat grass. Alpha: gusts, and where it is still a little green. */
export const land = () => LAND ||= texture(256, [clouds(256, 21, [8, 16, 32, 64, 128], 0.7, 1.9), clouds(256, 22, [6, 16, 40, 100], 0.6, 1.7), clouds(256, 23, [3, 7, 16, 48], 0.6, 2.0), clouds(256, 24, [5, 13, 32, 64], 0.55, 1.9)]);
/** The tufts, 3 cm a texel, and the list of them: 5 to the square metre, in some places close together and in others half a metre apart, or from above they look like scales. Red: the foot of a tuft. Green, blue, alpha: crumbs of soil at three sizes. */
export function tufts() {
  if (TUFTS) return TUFTS; const R = rng(1991), n = 512, L = [], foot = new Float32Array(n * n), near = (x, z, m) => L.some((q) => { const a = Math.abs(q.x - x), b = Math.abs(q.z - z); return Math.hypot(Math.min(a, TILE - a), Math.min(b, TILE - b)) < m; });
  const N = clouds(64, 34, [7, 15, 31], 0.8, 2.2); for (let k = 0; k < 30000 && L.length < 1280; k++) { const x = R() * TILE, z = R() * TILE, v = N[Math.floor(z * 4) * 64 + Math.floor(x * 4)]; if (!near(x, z, lerp(0.50, 0.17, v) + 0.08 * R())) L.push({ x, z, size: 0.55 + 0.75 * R() ** 1.6, rank: R(), spin: R() }); }
  for (const q of L) { const r = 0.27 * q.size, m = r / TILE * n, cx = q.x / TILE * n, cz = q.z / TILE * n; for (let j = Math.floor(cz - m); j <= cz + m; j++) for (let i = Math.floor(cx - m); i <= cx + m; i++) { const e = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / m, k = ((j + n) % n) * n + (i + n) % n; foot[k] = Math.max(foot[k], smooth(1, 0.25, e)); } }
  return TUFTS = { list: L, map: texture(n, [foot, clouds(n, 31, [32, 64, 128, 256], 0.8, 1.9), clouds(n, 32, [128, 256, 256], 0.9, 1.8), clouds(n, 33, [8, 20, 48], 0.7, 1.8)]) };
}
/** The same numbers in JavaScript as svGrows() gives in the shader. */
export function grows(x, z) {
  const D = land().image.data, at = (u, v, k) => { u = (u - Math.floor(u)) * 256 - 0.5; v = (v - Math.floor(v)) * 256 - 0.5; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = (p, q) => D[(((q + 256) & 255) * 256 + ((p + 256) & 255)) * 4 + k]; return lerp(lerp(a(i, j), a(i + 1, j), f), lerp(a(i, j + 1), a(i + 1, j + 1), f), g) / 255; };
  const p = x / WIDE, q = z / WIDE, u = (0.8 * x + 0.6 * z) / 2310 + 0.37, v = (-0.6 * x + 0.8 * z) / 2310 + 0.37; return [0.68 * at(p, q, 0) + 0.32 * at(u, v, 0), 0.65 * at(p, q, 1) + 0.35 * at(u, v, 1)];
}

/** What all three have in common. TEX is textureLod(.., 0.) at the corners and texture() in the pixels. The names begin with sv, so that nothing in ground.js or jungle.js has the same. */
export const STAND = `
  uniform sampler2D uLand, uShade, uTufts; uniform vec4 uShadeBox, uAir; uniform vec3 uSunW; uniform float uLush; float svLush = 0., svTall = 0.;      // uAir: how the gusts have moved on (x, z), how strong, seconds. uLush: how green the rain has made it, svLush: that and the greener country in the west (zone() in road/plan.js), svTall: elephant grass
  ${ZONE}
  vec4 svGrows(vec2 p){ vec4 z = zone(vec2(p.x, -p.y)); svTall = z.z; vec4 a = TEX(uLand, p*${(1 / WIDE).toFixed(8)}), b = TEX(uLand, mat2(.8,-.6,.6,.8)*p*${(1 / 2310).toFixed(8)} + .37); vec4 g = vec4(a.xy*vec2(.68,.65) + b.xy*vec2(.32,.35), a.z*.45 + b.z*.55, a.w*.5 + b.w*.5); svLush = max(uLush, z.x*(.50 + .75*g.w)); return g; }      // two sizes, turned against each other: nobody sees that it repeats
  float svMottle(vec2 p){ return TEX(uTufts, p*.0625).a*.45 + TEX(uTufts, mat2(.6,.8,-.8,.6)*p*.0143).a*.55; }      // lighter and darker tufts, some 30 cm to 10 m across: they keep the plain from looking like sand from afar
  float svThick(vec4 g){ return smoothstep(.16, .58, g.x); }                 // 0 bare, 1 closed
  vec3 svGreen(vec4 g){ return mix(mix(vec3(.228,.196,.082), vec3(.130,.149,.051), smoothstep(.34,.60,g.z)), vec3(.074,.095,.035), .82*smoothstep(.50,.70,g.w)); }      // grass that is green is not one green: yellow where the soil is thin, dark in the hollows. By the same two numbers as the straw
  vec3 svStraw(vec4 g, float m){ vec3 c = mix(vec3(.440,.325,.165), vec3(.385,.245,.092), smoothstep(.25,.58,g.z)); c = mix(c, vec3(.300,.178,.092), smoothstep(.52,.82,g.z)*.7); return mix(c, svGreen(g), clamp(smoothstep(.58,.80,g.w)*.42 + svLush, 0., 1.))*(.62 + .76*m); }      // pale straw, gold, red oat grass; a little green in the hollows
  float svGust(vec2 p){ return TEX(uLand, (p - uAir.xy)*.0125).w; }          // squalls some 15 to 40 m long that run over the plain
  // Shadows of trees and rocks far away: a map of the ground at height 0 seen from the sun (Shade in acacia.js). Whatever stands higher is moved along the light down to it.
  float svTrees(vec3 w){ vec2 q = (w.xz - uSunW.xz*((w.y - uShadeBox.w)/max(uSunW.y, .04)) - uShadeBox.xy)*uShadeBox.z; return 1. - TEX(uShade, q).r*step(max(abs(q.x-.5), abs(q.y-.5)), .498); }      // nothing beyond its rim, or a crown on it would be drawn out to the horizon
  // The light that comes back from standing grass, to be multiplied by its colour / PI. up: the slope, e: towards the eye, t: how far up the stalk (0 to 1), S: the sun, A, G: light from the sky and from below.
  // Stalks stand upright, so a low sun lights them as well as a high one while bare ground goes dark: that is the glow of the evening. Against the sun it shines through them. Lower down they stand in each other's shade, the deeper the lower the sun.
  vec3 svLight(vec3 up, vec3 e, float t, float sun, vec3 S, vec3 A, vec3 G){
    float s = dot(up, uSunW), k = sqrt(max(0., 1.-s*s)), q = dot(e, uSunW), n = 1.-t, day = smoothstep(-.10, .10, s);
    float back = pow(max(-q, 0.), 5.), front = pow(max(q, 0.), 8.);
    return S*(.62*k + .55*max(s, 0.))*day*sun*(1. + 1.15*back + .20*front)*exp(-n*(1. + .34*k/(max(s, 0.)+.24)))*mix(vec3(1.), vec3(1.10,.98,.78), .8*back) + mix(G, A, .46+.40*t)*(.42 + .62*t); }
`;
/** The haze of ground.js (K.fog_fragment there), worked out per corner: whoever changes one of them changes both. */
const HAZE = `
  uniform vec3 fogColor; uniform float fogDensity;
  vec3 svHaze(vec3 c, vec3 e, float z, vec3 S){ float q = max(-dot(e, uSunW), 0.), low = 1.-smoothstep(.06, .45, uSunW.y); return mix(c, fogColor + S*(1.+1.5*low)*(.045*pow(q, 8.) + .10*pow(q, 64.)), 1.-exp(-fogDensity*fogDensity*z*z${BREATH.replaceAll('Z', 'z')})); }
`;

// ---------- the blades ----------
// cell: squares the ground is sown in. to: how far this kind is drawn. n: blades, seg: pieces of a blade. A tuft loses blades with the distance and the others get broader, one by one, so changing from one kind to the next shows nothing
const KINDS = [{ to: 10, n: 36, seg: 3 }, { to: 24, n: 15, seg: 2 }, { to: 62, n: 7, seg: 1 }, { from: 40, to: 140, n: 16, seg: 1, fan: 1 }], CELL = 4, FAR = 32, FANS = 0.17;      // FANS: to the square metre
/** One tuft: blades that spring from a round foot and lean outwards. Of every kind the first blades are the same ones. */
function tuft({ n, seg, fan }) {
  const R = rng(fan ? 7 : 5), P = [], A = [], B = [], I = []; let v = 0;
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, r = Math.sqrt(R()), out = a + (R() - 0.5) * 1.6, culm = !fan && i % 4 === 1, bend = culm ? 0.10 + 0.25 * R() : 0.18 + 0.75 * R() ** 1.3, tall = culm ? 1.0 + 0.32 * R() : 0.50 + 0.42 * R(), hue = R(), wide = culm ? 0.62 : 0.8 + 0.5 * R(), rank = i / n;      // culm: a stalk with an ear on it, higher than the leaves
    const x = fan ? (i + 0.5 + 0.7 * (R() - 0.5)) / n * 2 - 1 : Math.cos(a) * r * 0.15, z = fan ? R() - 0.5 : Math.sin(a) * r * 0.15, k = fan ? ((i * 7) % n) / n : rank;      // the spikes of a fan stand side by side and go in turns
    for (let s = 0; s <= seg; s++) { const t = seg === 3 ? [0, 0.42, 0.78, 1][s] : seg === 2 ? [0, 0.6, 1][s] : s; for (const side of s === seg ? [0] : [-1, 1]) { P.push(t, side, tall); A.push(x, z, bend, k); B.push(Math.cos(out), Math.sin(out), hue, culm ? -wide : wide); } if (s < seg) { const o = v + 2 * s; I.push(o, o + 1, o + 2); if (s < seg - 1) I.push(o + 1, o + 3, o + 2); } } v += 2 * seg + 1;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('p', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('q', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return g;
}
const VERTEX = `
  #define TEX(m, u) textureLod(m, u, 0.)
  #define PI 3.14159265
  precision highp sampler2DShadow;
  attribute vec4 p, q, a, b;      // blade: root x, z, how much it bends, rank | the way it leans, hue, width (an ear: minus). Tuft: where, how tall | rank, slope x, z, spin
  uniform float uPx, uReach; uniform vec3 uGo; uniform vec4 uDrift; uniform sampler2D uSuns; varying vec3 vC;      // uPx: metres to a pixel at 1 m; uGo: how far the camera moves in 1/60 s
  struct DirectionalLight { vec3 direction; vec3 color; }; struct HemisphereLight { vec3 direction; vec3 skyColor; vec3 groundColor; }; struct SpotLight { vec3 position; vec3 direction; vec3 color; float distance; float decay; float coneCos; float penumbraCos; };
  #if NUM_DIR_LIGHTS > 0
    uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
  #endif
  #if NUM_HEMI_LIGHTS > 0
    uniform HemisphereLight hemisphereLights[NUM_HEMI_LIGHTS];
  #endif
  #if NUM_SPOT_LIGHTS > 0
    uniform SpotLight spotLights[NUM_SPOT_LIGHTS];
  #endif
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS]; uniform sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
  #endif
  ${STAND}${HAZE}${LAID}
  void main(){
    vec3 eye = cameraPosition - a.xyz; float d = length(eye), l = d*uReach, t = position.x, side = position.y; eye /= d; float cs = cos(b.w*6.2832), sn = sin(b.w*6.2832); mat2 spin = mat2(cs, sn, -sn, cs);
    vec4 g = svGrows(a.xz); float thick = svThick(g), w, H = a.w*position.z*(1. + 2.*svTall), big = 1. + .8*svTall; vec2 way = spin*q.xy; vec3 up = normalize(vec3(b.y*2.-1., 1., b.z*2.-1.)), at;
    #ifdef FAN
      // from 46 m on: spikes side by side, seen square on. They grow out of the ground from 52 to 40 m before the last tufts go, and sink back into it from 108 to 140 m
      float there = smoothstep(40., 54., l - b.x*4.)*(1.-smoothstep(108., 138., l + b.x*6.)), own = smoothstep(p.w + .12, p.w, smoothstep(60., 150., l)*.7 - .02); vec2 across = normalize(vec2(-eye.z, eye.x) + 1e-5);
      H *= there*mix(.35, 1., own); w = .024*big*(1. + l*.028); at = vec3(across.x*p.x*1.15, 0., across.y*p.x*1.15) + vec3(eye.x, 0., eye.z)*p.y*1.4;
    #else
      // fewer tufts from 16 m on, fewer blades from 5 m on; those that stay get broader, so that the plain stays as closed as it is
      float there = smoothstep(b.x - .10, b.x + .02, mix(1.02, .34, smoothstep(16., 52., l)))*(1.-smoothstep(50., 60., l + b.x*3.)), keep = l < 10. ? mix(1.05, .42, smoothstep(4., 9., l)) : l < 24. ? mix(.42, .195, smoothstep(12., 22., l)) : .195, own = smoothstep(p.w - .02, p.w + .05, keep);
      H *= there*own; w = .0028*big*abs(q.w)*(1. + max(0., l - 3.)*.125); at = vec3(spin*p.xy, 0.).xzy*(1. + .02*d);
    #endif
    // what has gone over it: which way it lies, how flat, and what is torn out (press.js)
    float gone, tall = a.w*(1. + 2.*svTall); vec3 laid = svLaid(a.xz + at.xz, tall, vec2(fract(q.z*7.3 + b.w*3.1), fract(q.z*13.7 + b.w*5.9)), gone); float flat_ = laid.z; if (gone > 0.) H *= step(gone, fract(q.z*5.3 + b.w*9.7)*.9 + .06);
    float gust = svGust(a.xz)*uAir.z, ph = b.w*17. + q.z*6., sway = gust*(.16 + .10*sin(uAir.w*2.3 + ph + a.x*.7)) + uAir.z*.030*sin(uAir.w*(5.+3.*q.z) + ph*3.), bend = min(p.z, 1.6);
    vec3 blade = vec3(way.x*bend, 0., way.y*bend)*t*t; blade.xz += vec2(.83,.56)*sway*t*t*1.4; blade.y = t*(1. - .30*min(1., bend*bend)*t); vec2 lay = vec2(1.,0.);
    if (flat_ > 0.) { lay = normalize(laid.xy + way*.30 + 1e-4); float up_ = 1. - .985*flat_; blade = vec3(blade.x*(1.-.92*flat_), blade.y*up_ + flat_*(.012 + .035*q.z)*sin(t*3.1)/max(tall, .3), blade.z*(1.-.92*flat_)); blade.xz += lay*t*sqrt(1. - up_*up_)*.94; }      // pressed down it lies along the ground, and no wind moves it. Pressed by a half it stands half as high
    vec3 P = a.xyz + at + blade*H; P.y -= (.03 + .10*length(at.xz))*(1.-.7*flat_); P.y -= dot(up.xz, at.xz + blade.xz*H*flat_)/up.y;
    w = max(w, .58*uPx*d)*step(.02, H);                                       // never thinner than a pixel and a bit, or it sparkles
    float ear = step(q.w, 0.), taper = mix(1.-t*t*.75, .55 + 1.1*smoothstep(.55, .8, t), ear); vec3 flatSide = vec3(-way.y, 0., way.x), face = normalize(cross(vec3(0.,1.,0.), eye)); if (dot(flatSide, face) < 0.) flatSide = -flatSide;
    P += normalize(mix(flatSide, face, .35 + .55*smoothstep(4., 24., d)))*side*w*taper;      // a blade turned edge-on would come and go: it is turned towards the eye, a little near by and nearly all the way further off
    vec4 mv = viewMatrix*vec4(P, 1.); gl_Position = projectionMatrix*mv;
    #if NUM_DIR_LIGHTS > 0
      vec3 S = directionalLights[0].color*mix(textureLod(uSuns, (a.xz - uSunW.xz*(a.y/max(.2, uSunW.y)) - uDrift.xy)/uDrift.z, 0.).r, 1., uDrift.w);      // the shadow of a cloud
    #else
      vec3 S = vec3(0.);
    #endif
    #if NUM_HEMI_LIGHTS > 0
      vec3 A = hemisphereLights[0].skyColor, G = hemisphereLights[0].groundColor;
    #else
      vec3 A = vec3(.5), G = vec3(.2);
    #endif
    float sun = 1., inside = 0.;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      { vec4 c = directionalShadowMatrix[0]*vec4(P + uSunW*.06, 1.); vec2 e = abs(c.xy - .5); inside = 1.-smoothstep(.38, .47, max(e.x, e.y)); if (inside > 0.) sun = mix(1., texture(directionalShadowMap[0], c.xyz), inside); }
    #endif
    if (inside < 1.) sun = min(sun, mix(svTrees(vec3(P.x, a.y, P.z)), 1., inside));
    // near by every blade has its own colour and is dark at its foot; far off all of that runs together to the same even tone that the ground has there. So it does where the grass rushes past by more than a few pixels a picture, as on film: sharp blades that jump from place to place are what one sees as flicker
    float far = max(smoothstep(9., 58., d), .72*smoothstep(1.5, 14., length(uGo - eye*dot(uGo, eye))/(d*uPx))), tt = mix(t, .30 + .62*t, far), hue = mix(q.z, .5, far*.7); vec3 c = svStraw(g, svMottle(a.xz))*mix(.74, 1.24, hue); c = mix(c, c*vec3(.86,.80,.74), step(.86, q.z)*(1.-far)); c = mix(c, mix(vec3(.30,.185,.105), vec3(.46,.37,.23), q.z), ear*smoothstep(.55, .75, t)*(1.-far*.7)*(1.-.75*svTall));
    if (flat_ > 0.) { c *= 1. + flat_*(.27 - .30*dot(lay, normalize(eye.xz + 1e-4))); tt = mix(tt, .92, flat_*.7); } vec3 N = normalize(vec3(way.x, .55 + bend*t + 3.*flat_, way.y)); float turn = mix(1., .62 + .62*abs(dot(N, uSunW)), 1.-far);
    vec3 L = svLight(up, eye, tt, sun*turn, S, A, G);
    #if NUM_SPOT_LIGHTS > 0
      { vec3 l = spotLights[0].position - mv.xyz; float r = length(l), k = smoothstep(spotLights[0].coneCos, spotLights[0].penumbraCos, dot(l/r, spotLights[0].direction)); L += spotLights[0].color*k*.30*(.4+.6*t)/max(pow(r, spotLights[0].decay), .01)*max(0., 1.-pow(r/max(spotLights[0].distance, 1.), 4.)); }
    #endif
    c *= L*(1. + .16*(gust - .45*uAir.z))/PI;
    vC = svHaze(c, eye, -mv.z, S);
  }`;

/** What is in the picture has to be found out anew only when the camera has moved 30 cm or turned by one degree. view is a little wider than the picture, so nothing is missing at its edges until then. */
export class Look {
  constructor() { this.p = new THREE.Vector3(1e9, 0, 0); this.q = new THREE.Quaternion(); this.lens = 0; this.wide = new THREE.PerspectiveCamera(); this.view = new THREE.Frustum(); }
  moved(cam) { const lens = cam.fov * 1000 + cam.aspect + NOW.n * 1e7;      // another grade: everything is laid out anew
    P0.setFromMatrixPosition(cam.matrixWorld); Q0.setFromRotationMatrix(cam.matrixWorld); if (lens === this.lens && P0.distanceToSquared(this.p) < 0.09 && Math.abs(Q0.dot(this.q)) > 0.99996) return false; this.p.copy(P0); this.q.copy(Q0); this.lens = lens; Object.assign(this.wide, { fov: cam.fov + 5, aspect: cam.aspect, near: cam.near, far: cam.far }).updateProjectionMatrix(); this.view.setFromProjectionMatrix(MAT.multiplyMatrices(this.wide.projectionMatrix, cam.matrixWorldInverse)); return true; }
}
const P0 = new THREE.Vector3(), Q0 = new THREE.Quaternion();

export class Sward {
  constructor({ height, cover = () => 1, box, seed = 3, most = [1300, 4200, 12000, 4200] }) {
    this.height = height; this.cover = cover; this.group = new THREE.Group(); this.cells = new Map(); this.fans = new Map(); this.seed = seed; this.time = 0; this.eye = new THREE.Vector3(); this.look = new Look();
    const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; const V = (...v) => ({ value: new THREE.Vector4(...v) });
    this.U = { uLand: { value: land() }, uTufts: { value: tufts().map }, uCover: { value: this.coverMap(box) }, uCoverBox: V(box[0], box[1], 1 / (box[2] - box[0]), 1 / (box[3] - box[1])), uShade: { value: none }, uShadeBox: V(0, 0, 1e-6, 0), uAir: V(0, 0, 0.3, 0), uSunW: { value: new THREE.Vector3(0, 1, 0) }, uLush: { value: 0 }, uPx: { value: 0.001 }, uGo: { value: new THREE.Vector3() }, uSuns: { value: SUNS }, uDrift: { value: DRIFT }, uPress: { value: none }, uPressBox: V(1e6, 1e6, 1, 1), uReach: { value: 1 }, uPressN: { value: new THREE.Vector3() }, uBody: { value: Array.from({ length: 2 * MOVERS }, () => new THREE.Vector4(1e6, 0, 0, 1)) } };
    this.levels = KINDS.map((k, i) => {
      const g = tuft(k), n = most[i], A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', A); g.setAttribute('b', B); g.instanceCount = 0;
      const m = new THREE.ShaderMaterial({ lights: true, side: THREE.DoubleSide, defines: k.fan ? { FAN: '' } : {}, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]), vertexShader: VERTEX, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); Object.assign(m.uniforms, this.U); m.fog = true;
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; this.group.add(o); return { ...k, o, g, A, B, n: 0, max: n };
    });
  }
  /** cover() as a picture for the ground, 50 cm a texel and no larger than 4096: outside of it everything is grown over. */
  coverMap([x0, z0, x1, z1]) {
    const w = Math.min(4096, Math.ceil((x1 - x0) * 2)), h = Math.min(4096, Math.ceil((z1 - z0) * 2)), D = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) D[j * w + i] = i && j && i < w - 1 && j < h - 1 ? clamp(this.cover(x0 + (i + 0.5) / w * (x1 - x0), z0 + (j + 0.5) / h * (z1 - z0)), 0, 1) * 255 : 255;
    const t = new THREE.DataTexture(D, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  /** One square of ground, sown when somebody first comes near: the tufts in it, those that stay longest first. */
  sow(i, j, fan) {
    const S = fan ? FAR : CELL, x0 = i * S, z0 = j * S, L = [], H = this.height, put = (x, z, size, rank, spin, edge) => {
      const c = this.cover(x, z); if (c <= 0) return; const [thick, tall] = grows(x, z), k = smooth(0.16, 0.58, thick) * c; if (rank > 0.12 + 0.95 * k || c < 0.5 * edge) return;      // the same limits as svThick
      const y = H(x, z), sx = (H(x - 0.6, z) - H(x + 0.6, z)) / 1.2, sz = (H(x, z - 0.6) - H(x, z + 0.6)) / 1.2; L.push([x, y, z, size * lerp(0.40, 1.02, smooth(0.15, 0.85, tall)) * lerp(0.62, 1, k) * lerp(0.55, 1, c), rank, sx, sz, spin]); };
    if (fan) { const R = rng(Math.imul(i + 4001, 73856093) ^ Math.imul(j + 4001, 19349663) ^ this.seed); for (let k = 0, n = Math.round(S * S * FANS); k < n; k++) put(x0 + R() * S, z0 + R() * S, 0.95 + 0.25 * R(), R(), R(), 1.6); } else { const a = ((x0 % TILE) + TILE) % TILE, b = ((z0 % TILE) + TILE) % TILE; for (const q of tufts().list) if (q.x >= a && q.x < a + S && q.z >= b && q.z < b + S) put(x0 + q.x - a, z0 + q.z - b, q.size, q.rank, q.spin, 0); }
    L.sort((p, q) => p[4] - q[4]); const n = L.length, A = new Float32Array(n * 4), B = new Uint8Array(n * 4); let lo = 1e9, hi = -1e9; L.forEach((q, k) => { A.set(q.slice(0, 4), k * 4); B.set([q[4] * 255, clamp(q[5] * 0.5 + 0.5, 0, 1) * 255, clamp(q[6] * 0.5 + 0.5, 0, 1) * 255, q[7] * 255], k * 4); lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); });
    return { A, B, n, box: new THREE.Box3(new THREE.Vector3(x0 - 0.6, lo - 0.2, z0 - 0.6), new THREE.Vector3(x0 + S + 0.6, hi + 1.4 + 2.6 * Math.max(zone(x0).tall, zone(x0 + S).tall), z0 + S + 0.6)) };
  }
  /** Which squares are in the picture, and with how many blades. */
  /** How hard a gust blows at a place just now, 0 to 1: what one sees running over the grass is what one hears. */
  blows(x, z) { const D = land().image.data, A = this.U.uAir.value, f = (v) => Math.floor((v - Math.floor(v)) * 256); return D[(f((z - A.y) * 0.0125) * 256 + f((x - A.x) * 0.0125)) * 4 + 3] / 255; }
  update(cam, dt, { gust = 0.35, sun = null, high = 800 } = {}) {
    const U = this.U, E = GO.setFromMatrixPosition(cam.matrixWorld).clone(); GO.sub(this.eye).multiplyScalar(dt > 0 ? Math.min(1, 1 / 60 / dt) : 0); if (GO.length() < 1.5) U.uGo.value.lerp(GO, 0.35); this.eye.copy(E); this.time += dt; U.uAir.value.set(U.uAir.value.x + dt * 6.2 * 0.83, U.uAir.value.y + dt * 6.2 * 0.56, gust, this.time % 6283); if (sun) U.uSunW.value.copy(sun.position).sub(sun.target.position).normalize(); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / high;
    U.uReach.value = 1 / NOW.plants; if (!this.look.moved(cam)) return; const VIEW = this.look.view, near = 1 / NOW.plants; for (const l of this.levels) l.n = 0;      // near: with a lower grade everything counts as further away
    for (const [S, map, fan] of [[CELL, this.cells, 0], [FAR, this.fans, 1]]) {
      const to = (fan ? KINDS[3].to : KINDS[2].to) * NOW.plants, r = Math.ceil(to / S), ci = Math.floor(E.x / S), cj = Math.floor(E.z / S);
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        const dx = Math.max(i * S - E.x, 0, E.x - (i + 1) * S), dz = Math.max(j * S - E.z, 0, E.z - (j + 1) * S), flat = Math.hypot(dx, dz); if (flat > to) continue; const key = i * 65536 + j; let c = map.get(key); if (!c) { map.set(key, c = this.sow(i, j, fan)); } if (!c.n || !VIEW.intersectsBox(c.box)) continue;
        const d = Math.hypot(flat, Math.max(0, E.y - c.box.max.y + 1.2)) * near; if (d * NOW.plants > to || (fan && Math.hypot(Math.max(E.x - i * S, (i + 1) * S - E.x), Math.max(E.z - j * S, (j + 1) * S - E.z)) * near < KINDS[3].from)) continue;
        const l = this.levels[fan ? 3 : d < KINDS[0].to ? 0 : d < KINDS[1].to ? 1 : 2]; let n = c.n; if (!fan) { const keep = lerp(1.02, 0.34, smooth(16, 52, d)) + 0.1; let k = n; while (k > 0 && c.B[k * 4 - 4] > keep * 255) k--; n = k; } n = Math.min(n, l.max - l.n); if (n <= 0) continue;      // sorted by rank: whoever has gone at this distance is at the end of the list
        l.A.array.set(n === c.n ? c.A : c.A.subarray(0, n * 4), l.n * 4); l.B.array.set(n === c.n ? c.B : c.B.subarray(0, n * 4), l.n * 4); l.n += n;
      }
    }
    for (const l of this.levels) { l.g.instanceCount = l.n; l.o.visible = l.n > 0; for (const a of [l.A, l.B]) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * 4); a.needsUpdate = true; } }
  }
  /** Teaches the shader of any lit material of the ground to go on where the blades end. Call it at the end of onBeforeCompile. Its own colour is the bare soil; where grass grows that gets the dark feet of the tufts near by, and the look of the whole stand further off. */
  onGround(s) {
    Object.assign(s.uniforms, this.U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSv;').replace('#include <project_vertex>', '#include <project_vertex>\nvSv = (modelMatrix*vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      #define TEX(m, u) texture2D(m, u)
      varying vec3 vSv; uniform sampler2D uCover; uniform vec4 uCoverBox; ${STAND}
      float svSun = 1., svC = 0., svFoot = 0., svHid = 0.; vec4 svG = vec4(0.);
      /** may: how much of the grass can stand here. Leaves in svC how thick it stands, in svFoot how close the next tuft is, and in svHid how much of the ground the stand hides: half of it from above, tuft by tuft, and all of it at a low angle; nothing close by, where the blades themselves do it. */
      void svStand(float may){ vec2 q = (vSv.xz - uCoverBox.xy)*uCoverBox.zw; vec3 e = cameraPosition - vSv; float d = length(e), low = clamp(e.y/d, .015, 1.); svC = clamp(q, 0., 1.) == q ? texture2D(uCover, q).r : 1.; svG = svGrows(vSv.xz); svC *= (.12 + .88*svThick(svG))*may; svFoot = texture2D(uTufts, vSv.xz*${(1 / TILE).toFixed(6)}).r; svHid = (1.-exp(-svC*mix(.60, 1.15, svFoot)/low))*smoothstep(9., 46., d); }`)
      .replace('#include <lights_fragment_begin>', `
      { float inside = 0.;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          { vec2 e = abs(vDirectionalShadowCoord[0].xy - .5); inside = 1.-smoothstep(.38, .47, max(e.x, e.y)); }
        #endif
        svSun = mix(svTrees(vSv), 1., inside); }
      ${THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= svSun;')}
      #if NUM_DIR_LIGHTS > 0
        svSun *= directLight.color.g/max(directionalLights[0].color.g*svSun, 1e-4);      // what three's own shadow has left of it
      #endif`)
      .replace('#include <opaque_fragment>', `
      { vec3 e = cameraPosition - vSv; float d = length(e); e /= d; float near = 1.-smoothstep(9., 46., d), low = clamp(e.y, .015, 1.);
        outgoingLight *= mix(1., mix(.52, 1., 1.-svFoot), svC*near);             // among the tufts it is dark
        #if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
        vec2 pX = dFdx(vSv.xz), pY = dFdy(vSv.xz); if (svHid > .01) {
          mat2 T = mat2(.6,.8,-.8,.6); vec2 w = vSv.xz; float mottle = textureGrad(uTufts, w*.0625, pX*.0625, pY*.0625).a*.45 + textureGrad(uTufts, T*w*.0143, T*pX*.0143, T*pY*.0143).a*.55, gust = textureGrad(uLand, (w - uAir.xy)*.0125, pX*.0125, pY*.0125).w*uAir.z; mottle = .5 + (mottle-.5)*(1. + 1.5*min(svLush, 1.)*smoothstep(45., 170., d));      // svMottle() and svGust(), told how far the next pixel lies. Green slopes far off need more of it, or trees stand on them as on a cloth
          vec3 up = normalize((vec4(nonPerturbedNormal, 0.)*viewMatrix).xyz), c = svStraw(svG, mottle)*svLight(up, e, mix(.80, .52, smoothstep(.02, .55, low)) + (svFoot-.35)*.10*(1.-smoothstep(30., 90., d)), svSun, directionalLights[0].color, hemisphereLights[0].skyColor, hemisphereLights[0].groundColor)*(1. + .16*(gust - .45*uAir.z))*RECIPROCAL_PI;
          outgoingLight = mix(outgoingLight, c, svHid); }
        #endif
      }
      #include <opaque_fragment>`);
  }
}
const MAT = new THREE.Matrix4(), GO = new THREE.Vector3();
