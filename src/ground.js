/* Everything underfoot: the deformable track, the land around it, the far escarpment, the river, the log bridge, the sky. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, rng, DS, DD, ND, HALF, CHUNK, ROUTE, mire, RIVER, TRIAL, ROAM, DRY, across } from './world.js'; import { sendRows } from './send.js'; import { backOf } from './rear.js'; import { ready } from './ahead.js'; import { clay } from './dots.js'; import { bogAt, creek } from './yard.js'; import { lumber } from './logs.js'; import { WALL } from './weather.js'; import { WAY, BAND } from './stars.js'; import { TWI, TWILIGHT } from './dusk.js'; import { BREATH } from './hours.js'; import { STAND, STAND_GLSL, stand } from './stand.js'; import { BEAMS } from './halo.js'; import { clay as bared, worn, still, WIDER } from './jam.js'; import { clods } from './shoulder.js'; import { STIR_PARS, STIR_VERT, patch, fine, CELL, SIDE } from './stir.js';

/** Sun this weak is behind cloud: an even light, no shadows, no flecks. Above the second figure it casts both in full. */
export const CLOUD = [0.45, 1.2], SUNLIT = 0.36;      // SUNLIT: how much of the sun's figure in DAY (main.js) falls on things
// Sunlight reaches the track through gaps in the canopy. Every lit material gets it, by patching three's own light loop.
const K = THREE.ShaderChunk;
K.lights_pars_begin += `
  float dH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float dN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(dH(i),dH(i+vec2(1,0)),f.x),mix(dH(i+vec2(0,1)),dH(i+vec2(1,1)),f.x),f.y); }
  vec2 rings(vec2 p, float t, float rain){                               // where raindrops land on water: small rings that spread and fade
    vec2 g = vec2(0.); for (int l = 0; l < 2; l++) { vec2 q = p*(l == 0 ? 3.1 : 4.7) + float(l)*17.3, i = floor(q); float ph = t*(1.7+dH(i+9.)) + dH(i)*7., n = floor(ph), k = ph-n; if (dH(i+n*3.1) > rain) continue;
      vec2 d = q - i - .5 - (vec2(dH(i+n*1.7), dH(i+n*2.3+5.))-.5)*.34; float r = length(d), a = (r-k*.30)*34.; g += d/max(r,.02)*sin(a)*exp(-a*a*.07)*(1.-k); } return g; }
  float dapple(vec3 vp, vec3 l, vec3 c){ vec3 w = cameraPosition - vp*mat3(viewMatrix), L = l*mat3(viewMatrix); vec2 q = w.xz - L.xz*(w.y/max(.2,L.y));
    float n = dN(q*.11)*.6 + dN(q*.55+7.)*.28 + dN(q*1.9+3.)*.12; return mix(.5, smoothstep(.40,.60,n), smoothstep(${CLOUD.map((v) => (v * SUNLIT).toFixed(3))}, max(c.r,c.b))); }`;
K.lights_fragment_begin = K.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= dapple(vViewPosition, directLight.direction, directLight.color);\n#ifdef GROUND\ndirectLight.color *= gSun;\n#endif\n');
K.lights_fragment_begin = K.lights_fragment_begin.replace(/(getSpotLightInfo\([\s\S]*?)(RE_Direct\()/, '$1if (directLight.visible) $2');      // no work for the headlights where they do not shine
K.lights_pars_begin = K.lights_pars_begin.replace(/void getSpotLightInfo\([\s\S]*?light\.visible = false;\s*\}\s*\}/, `${BEAMS}
  void getSpotLightInfo(const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light){ light.color = vec3(0.); light.visible = false; light.direction = vec3(0.,0.,1.); if (spotLight.color.r > 0.) { vec3 l = spotLight.position-geometryPosition; float r = length(l); light.direction = l/r; if (r < spotLight.distance && dot(l, spotLight.direction) > 0.) { light.color = spotLight.color*beams(l, spotLight.direction, (viewMatrix*vec4(0.,1.,0.,0.)).xyz)*getDistanceAttenuation(r, spotLight.distance, spotLight.decay); light.visible = light.color.r > 1e-4; } } }`);      // two lamps with a soft field instead of one cone with an edge, and by day nothing at all is worked out
if (!K.lights_pars_begin.includes('beams(')) throw new Error('three.js has another getSpotLightInfo now');
// The light from the sky leans towards the sun (weather() in main.js), and that shapes whatever is lit by it. What mirrors the sky must not lean with it, or a window would show sky where the forest stands.
K.lights_pars_begin = K.lights_pars_begin.replace(/(vec3 getHemisphereLightRadiance\([\s\S]*?\n\s*\})/, (f) => f.replaceAll('hemiLight.direction', 'normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)'));
// Haze is brighter towards the sun: the drops in it throw the light on forwards. Low in the morning or the evening it turns golden there, and the forest stands dark before it.
K.lights_pars_begin += '\n#define SUNHAZE\n';
if (DRY) K.fog_fragment = K.fog_fragment.replace('fogDensity * fogDensity * vFogDepth * vFogDepth', 'fogDensity * fogDensity * vFogDepth * vFogDepth' + BREATH.replaceAll('Z', 'vFogDepth'));
K.fog_fragment = K.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 hazed = fogColor;
  #if defined( SUNHAZE ) && NUM_DIR_LIGHTS > 0
    { float q = max(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.); float low = 1. - smoothstep(.06, .45, dot(directionalLights[0].direction, (viewMatrix*vec4(0.,1.,0.,0.)).xyz)); hazed += directionalLights[0].color*(1. + 1.5*low)*(.045*pow(q, 8.) + .10*pow(q, 64.)); }
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazed, fogFactor );`);
// The lamps light the ground and the water but leave no glare on them, and clay close in front of them does not burn out to white: no eye or film would let it.
K.lights_fragment_begin = K.lights_fragment_begin.replace('#if ( NUM_SUN_LIGHTS > 0 )', `#ifdef GROUND
  reflectedLight.directSpecular = vec3(0.); { vec3 d = reflectedLight.directDiffuse; reflectedLight.directDiffuse = mix(vec3(dot(d, vec3(.3,.6,.1))), d, .62)/(1. + d.r/LAMPLIT); }
#endif
#if ( NUM_SUN_LIGHTS > 0 )`);
// Shadow edges. Three's own filter scatters its samples differently for every pixel of the screen, so edges boil when the camera moves. This one is a smooth 5 x 5 tent that stays put
// on the ground (Castano's nine samples), and shadows fade out before the border of the map instead of ending there.
K.shadowmap_pars_fragment = K.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, `vec2 st = shadowCoord.xy*shadowMapSize + .5, fr = fract(st), at = (floor(st) - .5)*texelSize;
  vec3 wx = vec3(4.-3.*fr.x, 7., 1.+3.*fr.x), wy = vec3(4.-3.*fr.y, 7., 1.+3.*fr.y), ox = vec3((3.-2.*fr.x)/wx.x-2., (3.+fr.x)/7., fr.x/wx.z+2.)*texelSize.x, oy = vec3((3.-2.*fr.y)/wy.x-2., (3.+fr.y)/7., fr.y/wy.z+2.)*texelSize.y;
  #define SEEN(i, j) textureLod(shadowMap, vec3(at + vec2(ox[i], oy[j]), shadowCoord.z), 0.)
  float a = SEEN(0,0), b = SEEN(2,0), c = SEEN(0,2), d = SEEN(2,2), q = a+b+c+d;      // where the four corners agree there is no edge near, and the other five need not be asked
  if (q < .001) shadow = 0.; else if (q > 3.999) shadow = 144.; else shadow = wx.x*(wy.x*a + wy.y*SEEN(0,1) + wy.z*c) + wx.y*(wy.x*SEEN(1,0) + wy.y*SEEN(1,1) + wy.z*SEEN(1,2)) + wx.z*(wy.x*b + wy.y*SEEN(2,1) + wy.z*d);
  vec2 e = abs(shadowCoord.xy - .5); shadow = mix(shadow/144., 1., smoothstep(.41, .49, max(e.x, e.y)));`);

const LAYERS = ['forest_leaves_02', 'brown_mud_leaves_01'];      // in the second stack the two of clay() follow: 2 torn, 3 smeared
async function arrays(size = 1024) {
  const img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + u)); i.src = u; });
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  const px = (i) => { g.drawImage(i, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; };
  const n = size * size * 4, D = new Uint8Array(n * LAYERS.length), N = new Uint8Array(n * (LAYERS.length + 2)), grain = Promise.all(['diff', 'nor'].map((k) => img(`assets/tex/red_dirt_mud_01_${k}.jpg`))); N.set(ready('clay', clay), n * LAYERS.length);
  { const [a, b] = await grain, A = px(a), B = px(b), o = n * (LAYERS.length + 1), u8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v), lum = (i) => A[i] * 0.3 + A[i + 1] * 0.6 + A[i + 2] * 0.1; let m = 0; for (let i = 0; i < n; i += 4) m += lum(i); m /= n / 4; for (let i = 0; i < n; i += 4) { N[o + i] = u8(N[o + i] - (B[i] - 128) * 0.30); N[o + i + 1] = u8(N[o + i + 1] + (B[i + 1] - 128) * 0.30); N[o + i + 3] = u8(N[o + i + 3] + (lum(i) / m - 1) * 80); } }      // smeared clay has a little grit in it
  await Promise.all(LAYERS.map(async (name, l) => {
    const [a, b, r] = await Promise.all(['diff', 'nor', 'arm'].map((k) => img(`assets/tex/${name}_${k}.jpg`)));
    const A = px(a); D.set(A, n * l); const B = px(b); N.set(B, n * l); const R = px(r); for (let i = 0; i < n; i += 4) { D[n * l + i + 3] = R[i]; N[n * l + i + 2] = R[i + 1]; N[n * l + i + 3] = 255; }
  }));
  const T = (d, srgb) => { const t = new THREE.DataArrayTexture(d, size, size, d.length / n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return [T(D, true), T(N, false)];
}
const LAST = 5;      // the ground is the dearest thing to shade: drawn after all that stands on it, it is only worked out where it can be seen
const EXT = TRIAL ? 0 : 320, MOST = TRIAL ? 2400 : 1200, LOD = [5, 9.5, 17.5, 33, 1e9], AXLE = 0.76;      // EXT: rows of road drawn behind the start. MOST: squares of ground in one picture. LOD: up to what distance the track is drawn in squares of 5, 10, 20, 40, 80 cm
const MID = (ND - 1) / 2;      // the column of the grid that runs down the middle of the track
const Q = {}, VIEW = new THREE.Frustum(), MAT = new THREE.Matrix4(), BALL = new THREE.Sphere();
const wander = (s) => 0.34 * noise(s / 13, 0.5) + 0.12 * noise(s / 4, 9.5), older = (s) => 0.9 + 0.5 * noise(s / 17, 4.4);      // where the ruts run: the same lines as in World.buildGrid

// What both halves of the ground shader need. vS: metres along the route and to the left of it. vT: the way the route runs. vD: churn, soft mud, hollow (+) or ridge (-) in fifths of a metre, road (1) or forest floor (0).
// vA: how near a truck is (above 0: stand.js; elsewhere how light it is), water level above the mud, sun that gets over the edge of a rut, a tyre standing here. vR: metres from the middle of the last two wheel tracks, and how fresh they are.
const SHARED = `
  varying vec2 vS, vT; varying vec3 vW, vWN; varying vec4 vD, vA, vR; varying float vJam;      // vJam: by how much the trail is wider here on each side, m (jam.js)
  float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
  float torn(vec4 D, vec2 sd, float ax){ return smoothstep(.10, .46, D.x*.8 + .17 - max(D.z,0.)*.5 + max(-D.z,0.)*.7 + (gn(sd*vec2(.7,1.2)+5.)-.5)*(.38+D.x*.9) - .22*(1.-smoothstep(.13,.34,ax))); }      // 0 smeared, 1 torn up; the lines the wheels take are smooth
  float tall(vec4 D){ return mix(.34, 1., smoothstep(.05, .5, D.x)); }      // where little has driven the lumps are small
  vec2 relief(float a, float b, float k, float t){ float h = a*.12+.01 - mix(.095,-.01,k), w = smoothstep(-.006,.006,h); return vec2(mix(b*.04-.023, h*t, w) - k*.055*t, w); }      // height of the clay above what the wheels feel; y: 1 on lumps that stand out of the smeared clay
`;
// What still water shows: the forest on both sides, and the sky only where nothing stands before it. t: along the gap in the trees; a, b: how far the trees are to the left and to the right of it; bank: height of the bare bank at their feet; soft: how blurred it all is.
const MIRROR = `
  uniform vec4 uTruck[5];
  vec3 mirror(vec3 p, vec3 r, vec2 t, float a, float b, float bank, float soft){
    float c = dot(r.xz, vec2(t.y,-t.x)), D = min(max(c > 0. ? a : b, .5)/max(abs(c), .012), AFAR), u = dot(p.xz, t) + D*dot(r.xz, t), y = D*r.y, g = sign(c)*7.;
    float top = (17. + 12.*mix(dN(vec2(u*.12, g)), .5, BLUR*smoothstep(38., 64., D)) + 6.*mix(dN(vec2(u*.55, g+3.)), .5, BLUR*smoothstep(24., 50., D)))*TOPS;
    #ifdef TRAIL
    top *= mix(1., smoothstep(1.5, 5., abs(u-TRAIL)), .97);                 // but where the trail leaves the river there are no trees
    #endif
    float v = mix(dN(vec2(u*.8, y*.20+g))*.6 + dN(vec2(u*2.9, y*.7+g))*.4, .5, max(soft, BLUR*smoothstep(30., 60., D))), lit = fogColor.g*1.5;
    vec3 k = mix(vec3(.012,.017,.010), vec3(.110,.135,.065), v*v*1.5); k = mix(vec3(.085,.036,.020)*(.5+v), k, smoothstep(bank*.6, bank*(1.01+soft), y))*lit;
    k = mix(k, fogColor, 1.-exp(-fogDensity*fogDensity*D*D)); k = mix(k, OVERHEAD, smoothstep(top-5.-3.*soft, top+5.+3.*soft, y + (v-.5)*18.));
    vec4 q = uTruck[0]; vec2 o = p.xz-q.xy, F = q.zw, S = vec2(F.y,-F.x); vec3 O = vec3(dot(o,S), 0., dot(o,F)), iR = 1./(vec3(dot(r.xz,S), r.y, dot(r.xz,F))+1e-5), A = (vec3(-.9,.35,-2.3)-O)*iR, B = (vec3(.9,2.1,2.2)-O)*iR, lo = min(A,B), hi = max(A,B);      // and our own truck
    float n = max(max(lo.x,lo.y),lo.z), f = min(min(hi.x,hi.y),hi.z); if (f > max(n,0.)) k = mix(vec3(.30,.19,.05), vec3(.03), step(1.2, n*r.y)*step(n*r.y, 1.75))*lit*.7;
    return k; }
`;

export class Ground {
  constructor(world) { this.w = world; this.group = new THREE.Group(); this.U = { uRain: { value: 0 }, uWet: { value: 0.3 }, uT: { value: 0 }, uTruck: { value: Array.from({ length: 5 }, () => new THREE.Vector4(1e6, 0, 0, 1)) }, uWheel: { value: Array.from({ length: 4 }, () => new THREE.Vector4(1e6, 0, 0, 0)) }, uEye: { value: new THREE.Vector3() }, uBelt: { value: 0 }, uFog: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) } }; }
  async load(sky) {
    [this.U.tD, this.U.tN] = (await arrays()).map((value) => ({ value }));
    this.mat = this.material(); this.behind(); this.track();
    this.loose(); this.land(); this.far(); this.water(); this.bridge(); this.skyDome(sky);
  }
  material(kind) {
    const w = this.w, b = w.at(ROUTE.river), m = new THREE.MeshStandardMaterial({ roughness: 1 }), n = `${this.rows || 2}.`; if (kind) m.defines[kind] = ''; if (TRIAL) m.defines.FIELD = '';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.U, STAND);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        ${SHARED}
        uniform vec3 uSun;
        #ifdef TRACK
        ${TRIAL ? '' : WIDER}
        attribute vec4 at; uniform highp sampler2D tH, tP, tS; uniform highp sampler2DArray tN; uniform vec3 uEye; uniform vec4 uWheel[4]; uniform float uWet; ${STAND_GLSL}
        #define HT(a, b) texelFetch(tH, ivec2(clamp(i.y+(b), 0, ${ND - 1}), clamp(i.x+(a), 0, int(${n})-1)), 0)
        float hAt(vec2 g){ g = clamp(g, vec2(0.), vec2(${n}-1.01, ${ND - 1.01})); ivec2 i = ivec2(g); vec2 f = g-vec2(i); return mix(mix(HT(0,0).r, HT(0,1).r, f.y), mix(HT(1,0).r, HT(1,1).r, f.y), f.x); }
        #endif`)
        .replace('#include <beginnormal_vertex>', `
        #ifdef TRACK                                                          // a square of the track: where it lies comes out of the textures. Towards the edge of its zone every second line slides on to the next one, until it fits the coarser squares beyond: nothing jumps
        vec2 g = at.xy + position.xy*at.z; float e = length(vec3((g.x-${EXT}.)*${DS}-uEye.x, (g.y-${MID}.)*${DD}-uEye.y, uEye.z)); g -= mod(position.xy, 2.)*at.z*smoothstep(.80, .97, e/at.w); g = clamp(g, vec2(0.), vec2(${n}-1., ${ND - 1}.));
        ivec2 i = ivec2(min(floor(g), vec2(${n}-2., ${ND - 2}.))); vec2 f = g-vec2(i); vec4 h0 = HT(0,0), h1 = HT(0,1), h2 = HT(1,0), h3 = HT(1,1); vec2 h = mix(mix(h0,h1,f.y), mix(h2,h3,f.y), f.x).rg;
        vec2 sl = vec2(mix(mix(h2.r-HT(-1,0).r, HT(2,0).r-h0.r, f.x), mix(h3.r-HT(-1,1).r, HT(2,1).r-h1.r, f.x), f.y)/${2 * DS}, mix(mix(h1.r-HT(0,-1).r, HT(0,2).r-h0.r, f.y), mix(h3.r-HT(1,-1).r, HT(1,2).r-h2.r, f.y), f.x)/${2 * DD});
        vec4 p = mix(texelFetch(tP, ivec2(0,i.x), 0), texelFetch(tP, ivec2(0,i.x+1), 0), f.x), k0 = texelFetch(tP, ivec2(1,i.x), 0), k1 = texelFetch(tP, ivec2(1,i.x+1), 0);
        vS = vec2((g.x-${EXT}.)*${DS}, (g.y-${MID}.)*${DD}); vT = p.zw; vD = textureLod(tS, vec2((g.y+.5)/${ND}., (g.x+.5)/${n}), 0.); vD.z = vD.z*2.-1.;
        vR = mix(k0, k1, f.x); vR.zw *= step(abs(k1.xy-k0.xy), vec2(.3)); vR.xy = vS.y - vR.xy; vJam = ${TRIAL ? '0.' : 'wider(vS.x)'};
        float ax = min(abs(vR.x), abs(vR.y)), kr = abs(vR.x) < abs(vR.y) ? vR.z : vR.w, near = (1.-smoothstep(6.5, 11., e))*vD.w, y = h.r, foot = 0.;
        for (int q = 0; q < 4; q++) { vec2 a = abs(vS-uWheel[q].xy); float r = length(max(a-vec2(.12,.07), 0.)); foot = max(foot, uWheel[q].z*(1.-smoothstep(.02,.24,r))); y += uWheel[q].w*smoothstep(.02,.10,r)*(1.-smoothstep(.12,.30,r)); }      // mud a sunk wheel has squeezed up round itself
        if (near > 0.) { float l = log2(at.z*85.)-.5, k = torn(vD, vS, ax)*(1.-kr*(1.-smoothstep(.10,.16,ax))); vec2 u = vS/2.4; y += relief(textureLod(tN, vec3(u,2.), l).b, textureLod(tN, vec3(u,3.), l).b, k, tall(vD)).x*near*(1.-foot); }
        vA.y = h.g + uWet*.02 - h.r; vA.w = foot; y = max(y, h.r + vA.y);      // where water stands it is flat
        vA.x = standBy(p.xy + vec2(p.w,-p.z)*vS.y);
        vec2 su = vec2(dot(uSun.xz, p.zw), dot(uSun.xz, vec2(p.w,-p.z))); float sn = max(length(su), .01), up = uSun.y/sn, sh = 0.; su /= sn*vec2(${DS},${DD}); if (e < 40.) for (float t = .22; t < 1.8; t *= 1.9) sh = max(sh, smoothstep(-.03, .12, (hAt(g+su*t)-h.r)/t - up)); vA.z = 1.-sh*(1.-smoothstep(28.,40.,e));      // the edge of a rut keeps the low sun out of it
        vec3 objectNormal = normalize(vec3(-(sl.x*p.z+sl.y*p.w), 1., -(sl.x*p.w-sl.y*p.z)));
        #else
        vec3 objectNormal = normal; vS = position.xz; vT = vec2(1.,0.); vD = vec4(0.); vA = vec4(1.,-1.,1.,0.); vR = vec4(9.,9.,0.,0.); vJam = 0.;
        #endif`)
        .replace('#include <begin_vertex>', `
        #ifdef TRACK
        vec3 transformed = vec3(p.x+p.w*vS.y, y, p.y-p.z*vS.y);
        #else
        vec3 transformed = position;
        #endif
        vW = transformed; vWN = objectNormal;
        #ifdef CLOD
        vW = (instanceMatrix*vec4(position,1.)).xyz; vWN = normalize(mat3(instanceMatrix)*normal);
        #endif`)
        .replace('#include <shadowmap_vertex>', `
        #ifdef CLOD
        worldPosition.xyz += uSun*.14;                                        // or its own blurred shadow would blacken a clod
        #endif
        #include <shadowmap_vertex>`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        #define GROUND
        #define LAMPLIT .17
        #define AFAR (38. + 14.*vJam)
        #define OVERHEAD mix(fogColor*1.1+.02, hemisphereLights[0].skyColor*.44, min(1., vJam*.4))
        #define TOPS (1. - .08*vJam)
        #define BLUR min(1., vJam*.4)
        precision highp sampler2DArray; uniform sampler2DArray tD, tN; uniform float uWet, uT, uRain, uBelt; uniform vec3 uSun; ${SHARED}
        #ifdef TRACK
        ${STAND_GLSL}
        #endif
        vec3 gN; float gR, gA, gSun = 1., gP = 0.;
        vec3 clayC(float s){ s = clamp(s, 0., 1.); return s < .5 ? mix(vec3(.040,.014,.009), vec3(.205,.080,.044), s*2.) : mix(vec3(.205,.080,.044), vec3(.375,.180,.118), s*2.-1.); }      // wet clay, from the cracks to the backs: measured in photos of the event`)
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${MIRROR}`)
        .replace('#include <map_fragment>', `
        float m1 = gn(vW.xz*.31), m2 = gn(vW.xz*1.7), road = 0., ro = .9, wet = uWet; vec3 N = normalize(vWN), c = vec3(0.); vec2 sl = vec2(0.); gA = vA.x; gSun = vA.z;
        #ifdef TRACK
        gA = vA.x > 0. ? standing(vW.xz, 0., dapple(vViewPosition, directionalLights[0].direction, directionalLights[0].color)).x : 1.;
        #endif
        #ifdef CLOD                                                 // a clod: seen from whichever side it faces
        { vec3 a = abs(N); vec4 k = texture(tN, vec3((a.y > max(a.x,a.z) ? vW.xz : a.x > a.z ? vW.zy : vW.xy)*.9, 2.)); c = clayC(k.a*.8+.14)*mix(1.,.55,wet*.8); ro = mix(.9,.6,wet); road = 1.; gA *= .75+.25*N.y; sl = (k.xy-.502)*2.5; }
        #endif
        #ifdef TRACK
        road = smoothstep(.25,.75, clamp(vD.w + (m1*.6+m2*.4-.5)*3.2*vD.w*(1.-vD.w), 0., 1.));
        if (road > .01) {
          float x = vR.x, k = vR.z; if (abs(vR.y) < abs(x)) { x = vR.y; k = vR.w; } float ax = abs(x), tr = k*(1.-smoothstep(.11+.10*uBelt,.15+.10*uBelt,ax)), px = fwidth(vS.x);
          vec2 u = vS/2.4; vec4 a = texture(tN, vec3(u,2.)), b = texture(tN, vec3(u,3.)); float A = tall(vD), band = 1.-smoothstep(.16,.36,ax); vec2 h = relief(a.b, b.b, torn(vD,vS,ax)*(1.-tr), A);
          { vec2 q = vec2(dot(uSun.xz, vT), dot(uSun.xz, vec2(vT.y,-vT.x))); float n = max(length(q), .01); gSun *= 1. - h.y*smoothstep(-.15, .35, (texture(tN, vec3(u + q*(.035/2.4/n), 2.)).b - a.b)*A*(.12/.035) - uSun.y/n); }      // a lump keeps the sun off what lies behind it
          float t = mix(b.a + (a.a-.5)*.3 + .08, .5+(a.a-.5)*(.6+.4*A), h.y) + (m1-.5)*.30 + band*.10 - max(vD.z,0.)*.22 + max(-vD.z,0.)*.25; wet = clamp(uWet*.7 + vD.y*.3 + max(vD.z,0.)*.5 + tr*.35 + .28*smoothstep(.50,.62, m2*.5+m1*.5 + (b.b-.58)*.6) + .16*min(1., vJam*.5), 0., 1.);
          c = clayC(t); sl = mix((b.xy-.502)*2. + (a.xy-.502)*.6, (a.xy-.502)*5.*A, h.y); ro = mix(mix(.75,.44,wet), mix(.95,.62,wet), h.y) - .20*min(1., vJam*.5)*(1.-h.y)*smoothstep(.35,.8,wet);      // where thirty trucks have smeared it the wet clay shines
         
          if (uBelt > .5 && k > .02 && ax < .34) {                            // a belt of steel links: two rows of rubber pads side by side, the bar between one link and the next, a clean edge
            float f = 1.-smoothstep(.02,.06,px), q = fract(vS.x/.1159), in0 = 1.-smoothstep(.205,.217,ax), pad = smoothstep(.10,.20,q)*(1.-smoothstep(.74,.84,q))*smoothstep(.030,.045,ax)*(1.-smoothstep(.165,.180,ax)), dq = (smoothstep(.10,.16,q)-smoothstep(.16,.22,q)) - (smoothstep(.72,.78,q)-smoothstep(.78,.84,q)), lip = smoothstep(.205,.22,ax)*(1.-smoothstep(.23,.29,ax));
            sl.x -= dq*f*in0*k*1.2*smoothstep(.030,.045,ax); sl.y = mix(sl.y, sl.y*.4, in0*k); c *= 1. - k*in0*mix(.28, .16+.34*pad, f) + lip*k*.35; ro = mix(ro, .34, k*in0*(.35+.4*pad)); }
          else if (k > .02 && ax < .42) {                                          // what the tyre left: bars across the bottom, scraped ribs up the sides, a paler lip
            float f = 1.-smoothstep(.02,.05,px), q = fract((vS.x + (x > 0. ? .049 : 0.) + ax*.4)/.098), bar = smoothstep(0.,.14,q)*(1.-smoothstep(.48,.62,q)), db = (smoothstep(.48,.55,q)-smoothstep(.55,.62,q)) - (smoothstep(0.,.07,q)-smoothstep(.07,.14,q));
            float fl = k*(1.-smoothstep(.104,.118,ax)), side = k*smoothstep(.11,.16,ax)*(1.-smoothstep(.28,.40,ax))*smoothstep(.25,.6,length(vWN.xz)), lip = k*smoothstep(.105,.13,ax)*(1.-smoothstep(.14,.20,ax));
            sl.x += db*f*(fl*1.3 + side*.8); sl.y *= 1.-fl*.5; c *= 1. - fl*mix(.25,.42*bar,f) - side*f*bar*.25 + lip*.35; ro = mix(ro, .30, fl*.6); }
          c *= mix(1.02, .55, wet); c = mix(c, dot(c, vec3(.3,.6,.1))*vec3(1.42,.90,.74), .26*min(1., vJam*.5));      // trodden and wet the red goes out of it a little, as in the photographs
          #ifdef FIELD                                                      // old laterite: no two places have quite the same red, and where the rain has cut into it one sees the layers
          { float cutK = smoothstep(.10,.34, 1.-N.y), y = vW.y*2.6 + 1.6*gn(vW.xz*.13) + .5*gn(vW.xz*.9), s = gn(vec2(y, 3.5))*.65 + gn(vec2(y*2.7, 9.))*.35; c *= mix(vec3(1.), mix(vec3(.62,.52,.50), vec3(1.22,1.10,.98), smoothstep(.25,.75,s)), cutK*.75); c *= mix(vec3(.84,.74,.70), vec3(1.10,1.06,1.0), smoothstep(.2,.8, gn(vW.xz*.052)*.7+gn(vW.xz*.21)*.3)); }
          #endif
          float d = vA.y - h.x, rim = smoothstep(-.045, 0., d); gP = smoothstep(0., .005+min(fwidth(d), .02), d); c *= 1.-.55*rim*(1.-gP); ro = mix(ro, .36, rim);
          if (gP > .01) { vec2 w = (vec2(gn(vW.xz*5.+uT*.3), gn(vW.xz*5.+20.-uT*.25))-.5)*.035; if (uRain > .02 && vViewPosition.z < 18.) w += rings(vW.xz*1.3, uT, uRain)*.5*(1.-smoothstep(7.,18.,vViewPosition.z)); c = mix(c, mix(c, vec3(.062,.032,.019), 1.-exp(-max(d,0.)*60.)), gP); sl = mix(sl, w, gP); N = normalize(mix(N, vec3(0.,1.,0.), gP)); ro = mix(ro, .05, gP); }
          c *= 1.-.66*vA.w; gA *= mix(1., (1.-.45*clamp(vD.z,0.,1.)*(1.-gP))*(1.-.4*vA.w), road); ro = mix(ro, .3, vA.w*.7);
        }
        #endif
        if (road < .99) {                                                     // cut banks of bare clay, leaves where they can lie
          float st = 1.-smoothstep(.62,.88,N.y);
          #ifdef TRACK
          vec2 q = vec2(vS.x, vS.y + sign(vS.y)*vW.y);                         // a bank is measured up its own face, or the picture is drawn out down the slope
          #else
          vec2 q = st > .5 ? vec2(vW.x+vW.z, vW.y*1.2) : vW.xz;
          #endif
          vec4 a = texture(tN, vec3(q*.42, 2.)); vec3 f = clayC(a.a*.85 + (m1-.5)*.35)*vec3(.55,.52,.52); vec2 s2 = (a.xy-.502)*3.; float r2 = mix(.95,.6,uWet), leaf = smoothstep(.30,.62, (1.-st)*.75 + (m2*.5+m1*.5-.5)*.9 + (a.b-.3)*.3);
          if (leaf > .02) { float l = smoothstep(.42,.58, m1*.6+m2*.4); vec4 p = vec4(0.), n = vec4(0.); if (l < .98) { p = texture(tD, vec3(q*.33,0.))*(1.-l); n = texture(tN, vec3(q*.33,0.))*(1.-l); } if (l > .02) { p += texture(tD, vec3(q*.40,1.))*l; n += texture(tN, vec3(q*.40,1.))*l; }
            vec3 L = mix(vec3(dot(p.rgb, vec3(.3,.6,.1))), p.rgb, .45)*vec3(.50,.27,.20); f = mix(f, L, leaf); s2 = mix(s2, vec2(1.,-1.)*(1.-2.*n.xy), leaf); r2 = mix(r2, mix(n.z,.6,uWet*.6), leaf); gA *= mix(1., p.a, leaf*.7*(1.-road)); }
          #ifdef FIELD                                                      // in the open there is no carpet of leaves, but grass: near by it stands there blade by blade (jungle.js), further off only its colour is left
          { float far = smoothstep(12., 46., vViewPosition.z), lush = (1.-st)*smoothstep(.12, .42, m1*.55+m2*.45), b = gn(vW.xz*3.3+5.), t, low; { vec2 p = mat2(.8,-.6,.6,.8)*vW.xz; t = gn(p*5.3)*.42 + gn(p.yx*13.7+7.)*.35 + gn(mat2(.6,.8,-.8,.6)*p*29.)*.23; t = mix(clamp((t-.5)*1.6+.5, 0., 1.), .5, smoothstep(30., 100., vViewPosition.z)*.65); } low = smoothstep(.38, .62, t*.5+b*.5); f = mix(f, mix(vec3(.036,.052,.016), vec3(.100,.122,.042), b*.65+m1*.35)*(.62+.76*t), lush*mix(.10+.45*low, .90, far)); }
          #endif
          f *= mix(1.1, .60, uWet); c = mix(f, c, road); sl = mix(s2*.8, sl, road); ro = mix(r2, ro, road);
        }
        { float a = abs(dot(vW.xz-vec2(${b.x.toFixed(2)},${b.z.toFixed(2)}), vec2(${b.tx.toFixed(5)},${b.tz.toFixed(5)}))), k = (1.-smoothstep(.10,.45, vW.y-${w.riverY.toFixed(3)} + (m2-.5)*.25))*step(a, 40.); c *= 1.-.5*k; ro = mix(ro, .28, k*.8); }      // the river keeps its banks wet
        vec3 T = vec3(vT.x, 0., vT.y), S = vec3(vT.y, 0., -vT.x);
        #ifndef TRACK
        S = vec3(0.,0.,1.);
        #endif
        gN = normalize(N - (T*sl.x + S*sl.y)*.85); gR = ro; { vec3 v = fwidth(gN); gR = min(1., sqrt(gR*gR + min(.35, dot(v,v)*.5))); }      // bumps smaller than a pixel make it duller, or wet mud glitters as one moves
        diffuseColor.rgb = c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(mix(.028, .02, gP));')
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #ifdef TRACK
        if (gP > .01) { vec3 r = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); r.y = abs(r.y)+.01; radiance = mix(radiance, mirror(vW, r, vT, 7.+1.6*vJam-vS.y, 7.+1.6*vJam+vS.y, .8, 0.), gP); }
        #endif`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gA; reflectedLight.indirectSpecular *= gA*mix(gA*.6, 1., gP); reflectedLight.directSpecular *= mix(.5, 1., gP); reflectedLight.directDiffuse *= mix(1.,gA,.5);');
    };
    return m;
  }

  // ---------- the track: textures say how high it is and what state it is in, squares of a few sizes are laid out over it ----------
  /** The road behind the start, only drawn: it leaves up the hill and bends away to the left, round out of sight. */
  behind() {
    const w = this.w, a = w.at(0), X = this.ex = { px: new Float64Array(EXT), pz: new Float64Array(EXT), tx: new Float64Array(EXT), tz: new Float64Array(EXT), h: new Float32Array(EXT * ND) }; let x = a.x, z = a.z, th = 0, y = w.py[0];
    for (let l = 1; l <= EXT; l++) {
      const i = EXT - l, m = l * DS; th += smooth(3, 14, m) / 36 * DS; const tx = a.tx * Math.cos(th) - a.tz * Math.sin(th), tz = a.tz * Math.cos(th) + a.tx * Math.sin(th); x -= tx * DS; z -= tz * DS; X.px[i] = x; X.pz[i] = z; X.tx[i] = tx; X.tz[i] = tz;
      y += clamp((w.demAt(x, z) - y) * 0.06, -0.12, lerp(0.02, 0.17, smooth(0, 9, m))) * DS; const hw = lerp(4.4, 3, smooth(0, 25, m)), k = l * ND, on = smooth(0, 7, m);
      for (let j = 0; j < ND; j++) { const d = (j - MID) * DD, ad = Math.abs(d), land = w.demAt(x + tz * d, z - tx * d) + 0.25 * noise((x + tz * d) * 0.6, (z - tx * d) * 0.6) * smooth(3, 6, ad), t = smooth(hw, hw + clamp(Math.abs(land - y) * 1.1 + 1, 1.5, 5.5), ad); X.h[i * ND + j] = lerp(w.h[j] - w.py[0] + y, lerp(y + clamp(w.h[k + j] - w.py[l], -0.3, 0.3), land, t), on); }
    }
  }
  track() {
    const w = this.w, n = this.rows = w.ns + EXT, H = this.H = new Float32Array(n * ND * 2), S = this.S = new Uint8Array(n * ND * 4), P = this.P = new Float32Array(n * 8), T = (a, wd, f, t) => { const x = new THREE.DataTexture(a, wd, n, f, t); x.minFilter = x.magFilter = t === THREE.FloatType ? THREE.NearestFilter : THREE.LinearFilter; x.generateMipmaps = false; x.needsUpdate = true; return { value: x }; };
    this.U.tH = T(H, ND, THREE.RGFormat, THREE.FloatType); this.U.tS = T(S, ND, THREE.RGBAFormat, THREE.UnsignedByteType); this.U.tP = T(P, 2, THREE.RGBAFormat, THREE.FloatType);
    for (let i = 0; i < n; i++) { const e = i < EXT ? this.ex : w, k = i < EXT ? i : i - EXT; P.set([e.px[k], e.pz[k], e.tx[k], e.tz[k]], i * 8); }
    this.level = w.pool = this.pools(); this.age = new Float64Array(n * 2); this.marks = new Set(); this.pass = 0;
    const feel = w.deform; w.deform = (s, d, press, dig, width) => { feel.call(w, s, d, press, dig, width); if (width <= 0.3) this.mark(s, d); };      // a tyre has been here: that is all the drawing needs to know
    const g = new THREE.InstancedBufferGeometry(), v = [], id = []; for (let a = 0; a <= 16; a++) for (let b = 0; b <= 16; b++) { v.push(a, b, 0); if (a < 16 && b < 16) { const q = a * 17 + b; id.push(q, q + 17, q + 1, q + 1, q + 17, q + 18); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('at', this.at = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4)); this.at.setUsage(THREE.DynamicDrawUsage); g.setIndex(id);
    const m = new THREE.Mesh(g, this.soil = this.material('TRACK')); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = LAST; m.onBeforeRender = (r, sc, c) => { this.cam = c; this.whole = false; }; this.group.add(m); this.back = backOf(m); this.group.add(this.back); this.chunks = new Map([[0, m]]); this.refresh();
  }
  /** Where water stands: along the bottom of the ruts, in pools with dry places between, less of it where the road is steep, next to none on the side slope; and all over the bog. */
  pools() {
    const w = this.w, W = new Float32Array(w.h.length), n = w.ns, h = w.was?.h || w.h; for (let k = 0; k < W.length; k++) W[k] = h[k] - 0.2;
    if (TRIAL) {                                                            // the yard: in every hollow that is lower than the ground around it, where the soil is bare and not steep; and in the bog
      const m = ND + 1, A = new Float64Array((n + 1) * m), M = (i, j, p, q) => { const a = Math.max(0, i - p), b = Math.min(n, i + p + 1), c = Math.max(0, j - q), d = Math.min(ND, j + q + 1); return (A[b * m + d] - A[a * m + d] - A[b * m + c] + A[a * m + c]) / (b - a) / (d - c); }; for (let i = 0; i < n; i++) { let r = 0; for (let j = 0; j < ND; j++) { r += h[i * ND + j]; A[(i + 1) * m + j + 1] = A[i * m + j + 1] + r; } }
      for (let i = 4; i < n - 4; i++) for (let j = 5; j < ND - 5; j++) { const k = i * ND + j, s = i * DS, d = (j - MID) * DD, b = bogAt(s, d); if (b > -0.2) { W[k] = Math.max(W[k], M(i, j, 5, 5) - 0.035 + 0.09 * noise(s / 3.1, d / 2.4) - 0.085 * (1 - smooth(0, 0.5, b)) - 0.3 * smooth(0.05, -0.2, b)); continue; } if (w.bare[k] < 120) continue;
        const e = Math.hypot(M(i + 6, j, 2, 4) - M(i - 6, j, 2, 4), M(i, j + 8, 4, 2) - M(i, j - 8, 4, 2)) / 2.5, v = M(i, j, 5, 6) - 0.028 - 0.07 * smooth(0.25, -0.35, noise(s / 11, d / 11 + 60)) - 1.1 * Math.max(0, e - 0.035); if (e < 0.11 && v > W[k]) W[k] = v; }
      return W; }
    [[AXLE, 0], [-AXLE, 0], [AXLE, 1], [-AXLE, 1]].forEach(([c, old], q) => {
      const col = (i) => (c + wander(i * DS) + old * older(i * DS)) / DD + MID, low = new Float32Array(n); for (let i = 0; i < n; i++) { const j = Math.round(col(i)); let v = 1e9; for (let b = -2; b <= 2; b++) v = Math.min(v, h[i * ND + j + b]); low[i] = v; }
      for (let i = 9; i < n - 9; i++) { let m = 0; for (let b = -9; b <= 9; b++) m += low[i + b] / 19; const s = i * DS, g = Math.abs(w.py[i + 6] - w.py[i - 6]) / (12 * DS), L = m + lerp(-0.07, 0.075, smooth(-0.35, 0.45, noise(s / 2.9, q * 7 + 0.5) + 0.35 * noise(s / 1.1, q * 5 + 40))) - 0.02 * old - 0.045 * (1 - smooth(100, 165, s)) - 0.075 * smooth(ROUTE.side[0], ROUTE.side[0] + 14, s) * (1 - smooth(ROUTE.side[1] - 14, ROUTE.side[1], s)) - 0.7 * Math.max(0, g - 0.125), c0 = col(i), j0 = Math.round(c0); for (let j = j0 - 7; j <= j0 + 7; j++) W[i * ND + j] = Math.max(W[i * ND + j], L - 0.11 * smooth(1.5, 7, Math.abs(j - c0)) + 0.02 * noise(s / 0.7, j * DD / 0.5 + q * 9)); }
    });
    for (let i = Math.round(348 / DS); i < 406 / DS; i++) for (let j = MID - 37; j <= MID + 37; j++) { let m = 0; for (let a = -5; a <= 5; a++) for (let b = -4; b <= 4; b++) m += h[(i + a) * ND + j + b] / 99; const s = i * DS, d = (j - MID) * DD; W[i * ND + j] = Math.max(W[i * ND + j], m - 0.25 * (1 - smooth(348, 358, s) * (1 - smooth(396, 406, s))) - 0.2 * smooth(4.2, 5.6, Math.abs(d)) + 0.05 * noise(s / 2.3, d / 1.5) - 0.035 - 0.085 * (1 - mire(s))); }      // the deeper it gets, the less of the clay looks out of the water
    if (w.was) still(w, W, { DS, DD, ND }); return W;
  }
  /** One row of the textures, from what the world says now. */
  row(i) {
    const w = this.w, H = this.H, S = this.S, r = i - EXT, X = this.ex; let k = i * ND;
    if (r < 0) { const l = -r, m = l * DS, hw = lerp(4.6, 3, smooth(0, 25, m)); for (let j = 0; j < ND; j++, k++) { const y = X.h[k], ad = Math.abs((j - MID) * DD); H[2 * k] = y; H[2 * k + 1] = y - 0.2; S[4 * k] = w.churn[l * ND + j] * 235 + 20; S[4 * k + 1] = 20; S[4 * k + 2] = 128; S[4 * k + 3] = (1 - smooth(hw + 0.1, hw + 1.5, ad)) * (1 - smooth(46, 60, m)) * 255; } return; }
    const s = r * DS, wide = Math.max(1 - smooth(110, 165, s), smooth(1282, 1296, s)), hw = lerp(2.7, 4.6, wide) + 0.35 * noise(s / 9, 3.1), J = bared(s), left = J ? J[0] : hw, right = J ? J[1] : hw, T = TRIAL ? null : worn(s);
    for (let j = 0, q = r * ND; j < ND; j++, k++, q++) { const y = w.h[q], hol = (w.h[q - Math.min(j, 4)] + w.h[q + Math.min(ND - 1 - j, 4)]) / 2 - y; H[2 * k] = y; H[2 * k + 1] = this.level[q]; S[4 * k] = w.churn[q] * 255; S[4 * k + 1] = Math.min(255, w.soft[q] * 510); S[4 * k + 2] = clamp(hol * 2.5 + 0.5, 0, 1) * 255; { const f = j > MID ? left : right; S[4 * k + 3] = (1 - smooth(f + 0.1, f + 1.5, Math.abs((j - MID) * DD))) * 255; } if (T) S[4 * k + 3] = Math.max(S[4 * k + 3], 255 * T((j - MID) * DD)); if (TRIAL) S[4 * k + 3] = w.bare[q]; }
  }
  /** Of the wheel tracks across a row the two last ones are kept, the right one first, so the print follows the tyre and not the squares of the grid. deep: 1 in mud, less on hard ground. */
  mark(s, d, deep = 1) {
    if (TRIAL) return;                                                      // two tracks to a row do for a road, not for a field where one drives across the rows
    const i = Math.round(s / DS) + EXT, P = this.P, k = i * 8 + 4, A = this.age, a = Math.abs(P[k] - d), b = Math.abs(P[k + 1] - d), old = Math.min(a, b) < 0.5, q = old ? +(b < a) : +(A[2 * i + 1] < A[2 * i]);
    P[k + 2 + q] = old && Math.min(a, b) < 0.12 ? Math.max(deep, P[k + 2 + q]) : deep; P[k + q] = d; A[2 * i + q] = ++this.pass; this.marks.add(i);
    if (P[k] > P[k + 1]) { [P[k], P[k + 1], P[k + 2], P[k + 3]] = [P[k + 1], P[k], P[k + 3], P[k + 2]]; [A[2 * i], A[2 * i + 1]] = [A[2 * i + 1], A[2 * i]]; }
  }
  /** All textures as the world is now: the first time every row, later only the pieces that something has touched since then (felt; whoever changes the soil says so in World.dirty), or the first picture of every new day would have to wait for all of them. */
  refresh() {
    const n = this.rows, w = this.w, A = this.age, print = (i) => { const s = (i - EXT) * DS, c = s < 0 ? 0 : wander(s); this.P.set(TRIAL ? [999, 999, 0, 0] : [c - AXLE, c + AXLE, 0.45, 0.45], i * 8 + 4); }, { tH, tS } = this.U;
    if (this.felt && !this.whole) { const L = new Set(); for (const c of [...this.felt, ...w.dirty]) for (let r = Math.max(0, c * CHUNK - 1); r <= Math.min(w.ns - 1, (c + 1) * CHUNK); r++) L.add(r + EXT); for (const i of L) this.row(i); for (let i = 0; i < n; i++) if (A[2 * i] || A[2 * i + 1]) { print(i); this.marks.add(i); } A.fill(0); this.felt.clear(); w.dirty.clear(); sendRows([[tH.value, L], [tS.value, L]]); return; }
    for (let i = 0; i < n; i++) { this.row(i); print(i); } A.fill(0); this.marks.clear(); w.dirty.clear(); this.felt = new Set();
    for (const t of [this.U.tH, this.U.tS, this.U.tP]) { t.value.clearUpdateRanges(); t.value.needsUpdate = true; } this.whole = true;      // until this has gone to the graphics card, single rows must not: they would go alone
  }
  update(s, dt, eye, far) {                                                  // s: where the camera is along the route; far: how far one sees in this haze
    this.U.uT.value += dt; for (const m of this.tiles) m.visible = Math.hypot(m.userData.x - eye.x, m.userData.z - eye.z) < far + 70; this.wood.visible = Math.abs(ROUTE.bridge - s) < far + 15; this.river.visible = Math.abs(ROUTE.river - s) < far + 45;
    const w = this.w, H = this.H, m = this.soil, { tH, tS, tP } = this.U; for (const o of [m, this.clod.material]) if (o.envMap !== this.mat.envMap) { o.needsUpdate = !o.envMap; o.envMap = this.mat.envMap; o.envMapIntensity = this.mat.envMapIntensity; }
    const fresh = []; for (const c of w.dirty) this.felt?.add(c); for (const c of w.dirty) for (let r = Math.max(0, c * CHUNK - 1); r <= Math.min(w.ns - 1, (c + 1) * CHUNK); r++) { let j = 0; const i = r + EXT; while (j < ND && H[2 * (i * ND + j)] === w.h[r * ND + j]) j++; if (j === ND) continue; this.row(i); fresh.push(i); } w.dirty.clear();
    if (!this.whole) sendRows([[tH.value, new Set(fresh)], [tS.value, new Set(fresh)], [tP.value, this.marks]]); this.marks.clear();
    // which squares to draw, and how fine: by their distance from the camera, whichever way it looks
    w.locate(eye.x, eye.z, Q); const d = Q.far ? 0 : Q.d, up = Math.max(0.3, eye.y - w.height(eye.x, eye.z)), c = this.cam, F = c && c.position === eye; this.U.uEye.value.set(s, d, up); if (F) VIEW.setFromProjectionMatrix(MAT.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); this.from = [s, d, up, Math.min(TRIAL ? 300 : 170, far + 12)]; this.chunks.get(0).geometry.instanceCount = this.lay(this.at, F ? VIEW : null);
  }
  /** Into the list `to`, only those that view sees, if there is one. */
  lay(to, view) {
    const { P, H } = this, A = to.array, F = !!view, [s, d, up, far] = this.from; let n = 0;
    const put = (l, i, j) => {
      const q = 2 ** (l - 2), z = 16 * q, a = z / 2 * DS, b = z / 2 * DD; if (j >= ND - 1 || j + z <= 0 || i >= this.rows - 1 || i + z <= 0) return; const ms = (i + z / 2 - EXT) * DS, md = (j + z / 2 - MID) * DD, e = Math.hypot(Math.max(0, Math.abs(ms - s) - a), Math.max(0, Math.abs(md - d) - b), up); if (e > far) return;
      if (F) { const r = clamp(Math.round(i + z / 2), 0, this.rows - 1); BALL.center.set(P[r * 8] + P[r * 8 + 3] * md, H[2 * (r * ND + clamp(Math.round(j + z / 2), 0, ND - 1))], P[r * 8 + 1] - P[r * 8 + 2] * md); BALL.radius = Math.hypot(a, b) + 0.3 + z * 0.06; if (!view.intersectsSphere(BALL)) return; }
      if (l && e < LOD[l - 1]) { const k = z / 2; put(l - 1, i, j); put(l - 1, i + k, j); put(l - 1, i, j + k); put(l - 1, i + k, j + k); } else if (n < MOST) { A[4 * n] = i; A[4 * n + 1] = j; A[4 * n + 2] = q; A[4 * n++ + 3] = LOD[l]; }
    };
    for (let i = Math.floor(((s - far) / DS + EXT) / 64) * 64; i < (s + far) / DS + EXT; i += 64) for (let j = MID % 64 - 32; j < ND - 1; j += 64) put(4, i, j);
    to.clearUpdateRanges(); to.addUpdateRange(0, n * 4); to.needsUpdate = true; return n;
  }
  /** For her mirrors (rear.js): the same ground as far as R sees it. */
  aft(R) { if (!this.from) return; const g = this.back.geometry; R.hide(this.chunks.get(0)); g.instanceCount = this.lay(g.attributes.at, R.view); R.show(this.back); }

  // ---------- clods the wheels have thrown up: on the lips of the ruts and between them ----------
  loose() {
    const w = this.w, R = rng(12), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3(), cut = Array.from({ length: 9 }, () => [new THREE.Vector3(R() - 0.5, (R() - 0.5) * 0.8, R() - 0.5).normalize(), 0.62 + 0.4 * R()]);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 1.08; for (const [n, o] of cut) r = Math.min(r, o / Math.max(0.05, v.dot(n))); r *= 0.9 + 0.22 * noise(v.x * 2.6 + 9, v.y * 2.6 + v.z * 1.7); p.setXYZ(i, v.x * r, v.y * r * 0.8, v.z * r); } g.computeVertexNormals();
    { const n = g.attributes.normal, u = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { u.fromBufferAttribute(p, i).normalize(); v.fromBufferAttribute(n, i).addScaledVector(u, 0.9).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }      // wet clay has faces, but no edges like a cut stone
    const was = w.was || w; this.clodRows = []; for (let r = 0; r * 10 < w.len; r++) {
      const row = []; this.clodRows.push(row); for (let k = 0; k < (TRIAL ? 4200 : 420); k++) {
        const s = (r + R()) * 10, lip = !TRIAL && R() < 0.55, d = TRIAL ? (R() - 0.5) * (2 * HALF - 14) : lip ? wander(s) + (R() < 0.5 ? 1 : -1) * (AXLE + (R() < 0.5 ? 1 : -1) * (0.30 + 0.34 * R())) : (R() + R() - 1) * 3.9, i = Math.round(s / DS), j = Math.round(d / DD + (ND - 1) / 2), q = i * ND + j, sz = R() ** 3; if (i >= w.ns || was.churn[q] * (lip ? 1.1 : 0.75) < R() || was.h[q - 4] + was.h[q + 4] > 2 * was.h[q] + 0.05) continue;
        const a = w.at(s, d); row.push({ x: a.x, z: a.z, y: w.h[q], r: 0.016 + 0.085 * sz, ry: R() * 6.28, rx: (R() - 0.5) * 1.4, flat: 0 }); } } if (!TRIAL) clods(w, this.clodRows);
    this.clod = new THREE.InstancedMesh(g, this.material('CLOD'), 900); this.clod.frustumCulled = false; this.clod.castShadow = this.clod.receiveShadow = true; this.clod.count = 0; this.group.add(this.clod); this.o = new THREE.Object3D();
  }
  /** Clods near the camera, set down on the mud as it is now; a wheel over one flattens it. And where the wheels stand. */
  strew(cam, s, truck) {
    this.U.uBelt.value = truck.track ? 1 : 0; stand(this.w, truck, 0);
    let n = 0; const o = this.o, m = this.clod, w = this.w; for (let r = Math.max(0, Math.floor((s - 16) / 10)); r <= Math.min(this.clodRows.length - 1, Math.floor((s + 16) / 10)); r++) for (const c of this.clodRows[r]) {
      const e = Math.hypot(c.x - cam.x, c.z - cam.z); if (e > 16 || n >= 900) continue; if (Math.abs(c.x - truck.p[0]) < 3 && Math.abs(c.z - truck.p[2]) < 3) { c.y = w.height(c.x, c.z); for (const W of truck.wheel) if (W.contact && Math.hypot(c.x - W.c[0], c.z - W.c[2]) < 0.2) c.flat = 0.7; }
      const k = c.r * smooth(16, 12, e); o.position.set(c.x, c.y + k * (0.15 - c.flat * 0.5), c.z); o.rotation.set(c.rx, c.ry, 0); o.scale.set(k, k * (1 - c.flat), k * 0.85); o.updateMatrix(); m.setMatrixAt(n++, o.matrix);
    } m.count = n; m.instanceMatrix.needsUpdate = true;
    truck.wheel.forEach((W, i) => { w.locate(W.c[0], W.c[2], Q); const on = Q.far ? 0 : smooth(0.12, 0, W.c[1] - 0.4 - (W.g.h ?? -1e9)), was = this.U.uWheel.value[i]; if (on > 0.5 && Math.abs(Q.s - was.x) < 2) for (let t = 0; t <= 1; t += 0.25) this.mark(lerp(was.x, Q.s, t), lerp(was.y, Q.d, t), 0.6); was.set(Q.s, Q.d, on, on * Math.min(0.06, W.sink * 0.7)); });      // by its height, not by contact: that comes and goes from frame to frame
  }

  // ---------- the land either side, 4 m apart, tucked under the track ----------
  land() {
    const w = this.w, S = 4, T = 24, q = {}, X = this.ex, nx = Math.floor(w.gw * w.cell / S), nz = Math.floor(w.gh * w.cell / S), H = new Float32Array((nx + 1) * (nz + 1));
    for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) {
      const x = w.gx0 + a * S, z = w.gz0 + b * S, k = b * (nx + 1) + a; w.locate(x, z, q);
      if (q.far) { let i = 0, e = 1e9; if (Math.hypot(x - w.px[0], z - w.pz[0]) < 90) for (let p = 0; p < EXT; p += 3) { const c = Math.hypot(X.px[p] - x, X.pz[p] - z); if (c < e) { e = c; i = p; } } H[k] = e < HALF ? X.h[i * ND + clamp(Math.round(((x - X.px[i]) * X.tz[i] - (z - X.pz[i]) * X.tx[i]) / DD) + MID, 0, ND - 1)] - (e < HALF - 0.8 ? 2.6 : 0) : w.demAt(x, z); continue; }      // beside the road behind the start
      const d = Math.abs(q.d); H[k] = (d < HALF ? w.gridH(q.s, clamp(q.d, 0.3 - HALF, HALF - 0.3)) : w.shape(q.s, q.d, x, z)) - (d < HALF - 0.8 ? 2.6 : 0); }
    this.box = [w.gx0, w.gz0, w.gx0 + nx * S, w.gz0 + nz * S]; this.tiles = [];
    for (let tb = 0; tb < nz; tb += T) for (let ta = 0; ta < nx; ta += T) {
      const W = Math.min(T, nx - ta), B = Math.min(T, nz - tb), P = [], N = [], I = [];
      for (let b = 0; b <= B; b++) for (let a = 0; a <= W; a++) { const i = ta + a, j = tb + b, k = j * (nx + 1) + i, h = (u, v) => H[clamp(v, 0, nz) * (nx + 1) + clamp(u, 0, nx)], gx = (h(i - 1, j) - h(i + 1, j)) / (2 * S), gz = (h(i, j - 1) - h(i, j + 1)) / (2 * S), l = 1 / Math.hypot(gx, 1, gz); P.push(w.gx0 + i * S, H[k], w.gz0 + j * S); N.push(gx * l, l, gz * l); if (a < W && b < B) { const v = b * (W + 1) + a; I.push(v, v + W + 1, v + 1, v + 1, v + W + 1, v + W + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); m.renderOrder = LAST + 1; m.userData = { x: w.gx0 + (ta + W / 2) * S, z: w.gz0 + (tb + B / 2) * S }; this.group.add(m); this.tiles.push(m);
    }
  }
  far() {                                                                    // the escarpment beyond, seen as unbroken canopy
    const w = this.w, Q = 3, n = Math.floor(511 / Q), P = [], C = [], I = [], [x0, z0, x1, z1] = this.box;
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) {
      const x = (a * Q - 130) * 9.52, z = (b * Q - 195) * 9.52, inside = x > x0 + 30 && x < x1 - 30 && z > z0 + 30 && z < z1 - 30; let near = 1e9; if (x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60) for (let i = 0; i < w.ns; i += 60) near = Math.min(near, Math.hypot(w.px[i] - x, w.pz[i] - z));
      P.push(x, w.demAt(x, z) + (near < 125 ? -40 : 16 + 8 * noise(x / 21, z / 21)), z); const v = 0.75 + 0.35 * noise(x / 17 + 9, z / 23); C.push(0.050 * v, 0.085 * v, 0.030 * v); void inside;
      if (a < n && b < n) { const v0 = b * (n + 1) + a; I.push(v0, v0 + n + 1, v0 + 1, v0 + 1, v0 + n + 1, v0 + n + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <map_fragment>', 'float cn = dN(vW.xz*.09)*.5+dN(vW.xz*.31)*.3+dN(vW.xz*.9)*.2; diffuseColor.rgb *= .35+1.3*cn*cn*2.;').replace('#include <common>', '#include <common>'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix*vec4(dN(vW.xz*.2)-.5,0.,dN(vW.xz*.2+40.)-.5,0.)).xyz*1.6);'); };
    const o = new THREE.Mesh(g, m); o.renderOrder = LAST + 2; this.group.add(o);
  }

  // ---------- the river ----------
  water() {
    const w = this.w, S0 = -RIVER.reach - 6, S1 = RIVER.reach + 6, a0 = 64, b0 = 110, P = [], D = [], I = [];
    for (let i = 0; i <= a0; i++) for (let j = 0; j <= b0; j++) { const u = j / b0 * 2 - 1, d = Math.sign(u) * (Math.abs(u) ** 1.7) * 118, s = lerp(S0, S1, i / a0) + (TRIAL ? creek(d) : ROUTE.river), p = w.at(s, d); P.push(p.x, w.riverY, p.z); D.push(w.riverY - w.height(p.x, p.z), across(s, d) - (TRIAL ? 0 : 0.0022 * d * Math.abs(d))); if (i < a0 && j < b0) { const v = i * (b0 + 1) + j; I.push(v, v + b0 + 1, v + 1, v + 1, v + b0 + 1, v + b0 + 2); } }
    const v0 = P.length / 3, more = patch(P, I, () => { D.push(1, 0); }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(D, 2)); g.setIndex(I);
    // the fine sheet round her (stir.js): how deep, and how far past the middle, looked up at every fourth corner
    const K = 4, L = Math.ceil((SIDE - 1) / K) + 1, near = [new Float32Array(L * L), new Float32Array(L * L)], q = {}; fine(g, more, undefined, (g, x, z) => { for (let j = 0, k = 0; j < L; j++) for (let i = 0; i < L; i++, k++) { const X = x + i * K * CELL, Z = z + j * K * CELL; w.locate(X, Z, q); near[0][k] = w.riverY - w.height(X, Z); near[1][k] = across(q.s, q.d) - (TRIAL ? 0 : 0.0022 * q.d * Math.abs(q.d)); }
      const A = g.attributes.deep, D = A.array; for (let j = 0, k = 2 * v0; j < SIDE; j++) { const b = Math.min(L - 2, j / K | 0), v = j / K - b; for (let i = 0; i < SIDE; i++) { const a = Math.min(L - 2, i / K | 0), u = i / K - a, o = b * L + a; for (const n of near) D[k++] = lerp(lerp(n[o], n[o + 1], u), lerp(n[o + L], n[o + L + 1], u), v); } } A.clearUpdateRanges(); A.addUpdateRange(2 * v0, 2 * SIDE * SIDE); A.needsUpdate = true; });
    const t = w.at(ROUTE.river, 0), fl = new THREE.Vector2(-t.tz, t.tx);                          // it runs from the left bank to the right across the track
    const m = new THREE.MeshStandardMaterial({ roughness: 0.05, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      for (const k of ['uT', 'uTruck', 'uWet', 'uRain']) s.uniforms[k] = this.U[k]; s.uniforms.uFl = { value: fl };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 deep; varying vec2 vDp; centroid varying vec3 vW; varying float vFine; ${STIR_VERT}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDp = deep; vFine = 0.; if (fineOn(position)) { transformed = fine(position); vFine = 1.; } vW = transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        #define GROUND
        #define LAMPLIT .018
        #define AFAR 38.
        #define OVERHEAD (fogColor*1.1+.02)
        #define TOPS 1.
        #define BLUR 0.
        #define TRAIL ${(t.x * fl.x + t.z * fl.y).toFixed(2)}
        varying vec2 vDp; centroid varying vec3 vW; varying float vFine; uniform float uT, uWet, uRain; uniform vec2 uFl; float gSun = 1.; ${STIR_PARS}      // vDp: how deep, and how far past the middle of the river`)
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${MIRROR}
        vec3 dG(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), v=6.*f*(1.-f); float a=dH(i), b=dH(i+vec2(1,0)), c=dH(i+vec2(0,1)), d=dH(i+vec2(1,1)); return vec3(mix(mix(a,b,u.x),mix(c,d,u.x),u.y), v*vec2(mix(b-a,d-c,u.y), mix(c-a,d-b,u.x))); }      // noise with its slope`)
        .replace('#include <map_fragment>', `if (vFine < .5 && inFine(vW.xz)) discard; vec2 f = uFl, sd = vec2(-f.y,f.x), q = vec2(dot(vW.xz,f) - uT*1.3, dot(vW.xz,sd)); float z = vViewPosition.z, px = length(fwidth(q)), big = 1.-smoothstep(.10, .45, px), small = 1.-smoothstep(.03, .15, px);
          vec3 a = dG(q*vec2(.55,1.5) + vec2(uT*.35, 0.)), b = dG(q*vec2(1.9,4.2) + vec2(uT*.8, uT*.3)); vec2 gr = (a.yz*vec2(.55,1.5)*.070*big + b.yz*vec2(1.9,4.2)*.034*small)*(1.+uWet*.3);      // long soft waves and small ones on them; each fades before it is finer than a pixel and only blurs the mirror from there on
          if (uRain > .02 && z < 18.) { vec2 g = rings(vW.xz, uT, uRain)*.42*(1.-smoothstep(6.,18.,z)); gr += vec2(dot(g,f), dot(g,sd)); }
          vec4 S_ = stirred(vW.xz); { float n_ = a.x*.6+b.x*.4; if (S_.z > .01) S_.z = stirred(vW.xz+(vec2(b.x, a.x)-.5)*.9).z; gr += vec2(dot(S_.xy,f), dot(S_.xy,sd)); S_.w = stirMud(S_, a.x); S_.z = stirFoam(S_, n_); }      // what she and whoever wades have done to it (stir.js)
          vec2 fq = q + (a.yz*.10 + b.yz*.05); float n1 = dG(fq*vec2(3.1,7.5) + vec2(uT*.9, 0.)).x, n2 = dG(fq*vec2(9.,21.) + vec2(uT*1.4, 7.)).x, n3 = dG(fq*vec2(26.,47.) + 3.).x, lace = smoothstep(.34,.80,a.x*.30+b.x*.35+n1*.35)*mix(.34, .85*smoothstep(.46,.86, n1*.36+n2*.38+n3*.26), small);      // foam: streaks and flecks drawn out along the current, not a carpet
          float foam = clamp((1.-smoothstep(.01,.10,vDp.x + (b.x-.5)*.12))*.30 + smoothstep(.84-S_.z, 1.22-S_.z, .16+lace*1.05)*smoothstep(.02, .16, S_.z), 0., 1.);
          diffuseColor.rgb = mix(mix(vec3(.085,.054,.030), vec3(.052,.043,.027), smoothstep(.1,.9,vDp.x)) + vec3(.050,.032,.016)*S_.w, vec3(.34,.27,.19), foam);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.05 + .16*(1.-big) + uRain*.05, .7, foam);')
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(-gr.x*f.x-gr.y*sd.x, 1., -gr.x*f.y-gr.y*sd.y, 0.)).xyz);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(.02);')
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          { vec3 r = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); r.y = abs(r.y)+.01; radiance = mirror(vW, r, f, 19.-vDp.y, 19.+vDp.y, 1.1, .7-.4*big-.3*small); }`);
    };
    const o = this.river = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; this.group.add(o);      // before the ground: the bed under it need not be shaded
  }

  // ---------- the bridge: four felled trunks, and what the crew lashes across them ----------
  bridge() {
    this.wood = new THREE.Group(); this.group.add(this.wood); const w = this.w, b = w.bridge, T = new THREE.TextureLoader(), t = (n, s) => { const x = T.load(`assets/tex/japanese_camphor_bark_${n}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(1, s); if (n === 'diff') x.colorSpace = THREE.SRGBColorSpace; return x; };
    const bark = this.bark = new THREE.MeshStandardMaterial({ map: t('diff', 6), normalMap: t('nor', 6), roughness: 0.85, color: '#b39a80' }), end = new THREE.MeshStandardMaterial({ color: '#a8835a', roughness: 0.8 });
    const A = (s, d, y) => { const p = w.at(s, d); return new THREE.Vector3(p.x, y, p.z); }, log = (a, c, r, m = bark) => { const L = a.distanceTo(c), g = new THREE.CylinderGeometry(r * 0.94, r, L, 16, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.05 * noise(p.getY(i) * 1.3 + r * 90, Math.atan2(p.getZ(i), p.getX(i)) * 1.5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const o = new THREE.Mesh(g, [m, end, end]); o.position.copy(a).add(c).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()); o.castShadow = o.receiveShadow = true; return o; };
    const tie = (L) => {      // several of them in one piece, bark first and then all cut ends: the bundles beside the log bridge alone were 250 drawing calls, and now they are a dozen
      const g = new THREE.BufferGeometry(), c = L[0].position.clone(), A = { position: [], normal: [], uv: [] }, I = [[], []]; let n = 0; for (const o of L) { o.position.sub(c); o.updateMatrix(); const q = o.geometry.applyMatrix4(o.matrix), x = q.index.array; for (const k in A) A[k].push(q.attributes[k].array); q.groups.forEach((p, i) => { const t = I[i ? 1 : 0]; for (let j = p.start; j < p.start + p.count; j++) t.push(x[j] + n); }); n += q.attributes.position.count; }
      for (const k in A) { const s = k === 'uv' ? 2 : 3, a = new Float32Array(n * s); let i = 0; for (const p of A[k]) { a.set(p, i); i += p.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); } g.setIndex([...I[0], ...I[1]]); g.addGroup(0, I[0].length, 0); g.addGroup(I[0].length, I[1].length, 1); const o = new THREE.Mesh(g, [bark, end]); o.position.copy(c); o.castShadow = o.receiveShadow = true; return o; };
    this.wood.add(tie(b.logs.map((d) => log(A(b.s0 - 0.5, d, b.y0), A(b.s1 + 0.5, d, b.y1), b.r))));
    const at = (s) => lerp(b.y0, b.y1, (s - b.s0) / (b.s1 - b.s0)) + b.r, R = rng(5); this.bays = [];
    for (let i = 0; i < 6; i++) { const Q = [], L = (b.s1 - b.s0) / 6; for (let k = 0; k < 9; k++) { const s = b.s0 + L * (i + (k + 0.5) / 9), e = 0.10 * (R() - 0.5), r = 0.055 + 0.018 * R(); Q.push(log(A(s + e, -1.62 - 0.2 * R(), at(s) + 0.02), A(s - e, 1.62 + 0.2 * R(), at(s) + 0.02), r)); } const g = tie(Q); g.visible = false; this.wood.add(g); this.bays.push(g); }
    const p = w.at(b.s0 - 5, 3.6); this.pile = new THREE.Group(); this.pileAt = { x: p.x, z: p.z, s: b.s0 - 5, d: 3.6 }; this.poles = [];
    for (let i = 0; i < 6; i++) { const Q = []; for (let k = 0; k < 6; k++) { const y = w.height(p.x, p.z) + 0.07 + Math.floor((i * 6 + k) / 9) * 0.12, d = ((i * 6 + k) % 9) * 0.125; Q.push(log(A(b.s0 - 6.7, 3.1 + d, y), A(b.s0 - 3.3, 3.12 + d, y + 0.02), 0.058)); } const g = tie(Q); this.pile.add(g); this.poles.push(g); } this.wood.add(this.pile);
    if (TRIAL) this.group.add(this.lumber = lumber(w));
  }
  setBridge(laid, left) { this.bays.forEach((g, i) => { g.visible = i < laid; }); this.poles.forEach((g, i) => { g.visible = i < left; }); }

  skyDome(tex) {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, defines: ROAM ? { DAYS: '' } : {}, uniforms: { t: { value: tex }, uFog: this.U.uFog, uSun: this.U.uSun, k: { value: new THREE.Color(1, 1, 1) }, haze: { value: 0.5 }, uDisc: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: new THREE.Color(0, 0, 0) }, uDusk: { value: new THREE.Vector3(1, 0, 0) }, uRed: { value: new THREE.Color(0, 0, 0) }, ...(ROAM && { ...WAY, ...TWI }), uFront: { value: new THREE.Vector4(1, 0, 2, 2) }, uBolt: { value: new THREE.Vector4(0, 1, 0, 0) }, uShow: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position*50., 1.); gl_Position.z = gl_Position.w; }',
      fragmentShader: `varying vec3 v; uniform sampler2D t; uniform vec3 uFog, k, uSun, uDisc, uGlow, uDusk, uRed; uniform float haze${ROAM ? ', uNight' : ''};${WALL}${ROAM ? BAND + TWILIGHT : ''}
        void main(){ vec3 d = normalize(v); vec2 st = vec2(0.), uv = vec2(atan(d.z,d.x)/6.2831853+.5, asin(clamp(d.y,-1.,1.))/3.14159265+.5); vec3 c = min(textureLod(t, uv, 0.).rgb, 6.)*k;
        #ifdef DAYS
        c = c*(1.-.90*uNight) + vec3(.0048,.0078,.0160)*uNight;      // at night the clouds of the day have thinned out to a veil, and one sees the stars
        if (uTwi.x > 0.) { float thick = clamp(dot(textureLod(t, uv, 0.).rgb, vec3(.33)), 0., 1.4), side = pow(max(.5+.5*dot(normalize(d.xz+1e-5), uDusk.xz), 0.), 2.); vec3 w = twilight(d, uDusk); c = mix(c, mix(w*(.50+.55*thick), w*.30 + vec3(.9,.30,.13)*side*.16*smoothstep(-9.,-1.,uTwi.y), smoothstep(.42, .60, rags(d.xz/(max(d.y,0.)+.11)*1.4))*.75), uTwi.x*.92); }      // and between day and night the same twilight as over the savannah, behind torn cloud
        #endif
        if (uFront.z < 1.27) { float a = atan(d.z,d.x); st = stormAt(d, .6*sin(a*7.+d.y*5.)+.4*sin(a*17.-d.y*11.)); c = mix(c, mix(k*vec3(.30,.335,.40)*(1.+.35*smoothstep(.5,.0,st.y)), c, uShow.z), st.x); }      // a storm stands on one side of the sky. When it has covered all of it, the picture of the clouds is dark enough
        c += lightning(d); float h = exp(-max(d.y,0.)*mix(9., 2.2, haze)); c = mix(c, uFog, clamp(h*1.05,0.,1.)); c += k*pow(max(dot(d,uSun),0.),24.)*.5*(1.-haze);
        #ifdef DAYS
        { float q = dot(d,uSun), air = clamp(h*1.05,0.,1.); if (uShow.x > 0.) c += rainbow(d, uSun)*(.35+.65*st.x)*(1.-air)*k*.5; c += (1.-st.x)*uDisc*smoothstep(.99990,.99995,q)*(1.-.5*air) + uGlow*(.045*pow(max(q,0.),8.) + .10*pow(max(q,0.),64.) + .16*pow(max(q,0.),900.))*mix(.4,1.,air);      // the sun or the moon, and its glow: the same as in the haze before the trees
          c += (1.-.92*st.x)*uRed*pow(max(dot(normalize(vec3(d.x,.0001,d.z)),uDusk),0.),2.)*exp(-abs(d.y)*5.);                                          // the red over the horizon, before the sun is up and after it has gone
          c += (1.-st.x)*(1.-air)*band(d); }
        #endif
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.sky.frustumCulled = false; this.sky.renderOrder = LAST + 3; this.group.add(this.sky);
  }
}
