/* Everything small that lies and grows on the ground: stones, dead wood, bones, dung, termite chimneys, herbs, grasses with their seed heads, aloes, ferns, reeds, and thin layers of gravel, mud, leaves and tracks. What lies where is worked out in litter/where.js, square by square, as she comes near; the shapes are in litter/shapes.js, the pictures in litter/skins.js.
 * Seven drawing calls for all of it: hard things fine and coarse, plants fine and coarse, the layers fine and coarse, and the soft shadows under things (none of them throws a real one). Every shape is a row of a table that the vertex shader reads, so one call holds any mixture.
 *
 *   const litter = new Litter({ world, jungle, ground, noise, much: 1 }); scene.add(litter.group);      // much: 0.25 to 1, how much of it there is. Turn it down on a slow machine: litter.much = 0.5
 *   litter.step(dt, truck, foot);      // for every step of the game: what the wheels feel, stones that jump away, branches that break
 *   litter.update(cam, dt, { gust, sun, high: canvas.height, trucks, wet });      // before the picture
 *   litter.clear();      // everything lies where it lay in the beginning
 *   litter.sweep(s, d, r);      // nothing within r metres of that place: for whoever builds a house there. Before the first picture, or world.swept = [[s, d, r], ...] before all this is made */
import * as THREE from 'three';
import { clamp, DS, DD, ND, HALF, PLAIN, TRIAL, ANDES, GULF, ROAM, ROUTE } from './world.js'; import { Look, grows, land } from './grass.js'; import { BREATH } from './hours.js'; import { LAID } from './press.js'; import { SUNS, OPEN, BOX, DRIFT, LIE } from './jungle.js'; import { CLOUD, SUNLIT } from './ground.js'; import { trace } from './yard.js'; import { Strew, lanes, CELL, NUM, NAKED } from './litter/where.js'; import { hardTable, leafyTable, wrap, quads, leafy, SIDES, RINGS, LOW, QUADS, FEW } from './litter/shapes.js'; import { paint, N as PIC, SKINS } from './litter/skins.js'; import { TRIALS } from './trials.js'; import { STAND, STAND_GLSL } from './stand.js'; import { BEAMS } from './halo.js';
const FAR = 132, GRID = [5, 3], CLOSE = [10, 24], MOST = { hard: 420, hardlow: 1500, leafy: 420, leafylow: 2400, layers: 440, layerslow: 900, shades: 1100 }, FINE = 25, SEEN = 3, { hypot, abs, min, max, floor, sqrt } = Math;      // FAR: so far out squares are kept, m. GRID: how finely a layer follows the ground, squares to a side: up to CLOSE[0] m it is cut into pieces of a metre, up to CLOSE[1] into larger ones, further off it is one piece. FINE: up to here a thing has its fine shape, if it is large enough. SEEN: pixels; what would be smaller is left out
const KEY = (i, j) => (i + 64) * 256 + j + 64, V4 = (...v) => ({ value: new THREE.Vector4(...v) }), LOUD = new Set(['fern', 'bracken', 'reed', 'thatch', 'sisal', 'snake', 'bush', 'spray', 'twigs'].map((k) => leafy[k].row)), SNAPS = new Set([leafy.spray.row, leafy.twigs.row]), STANDS = new Set(['sisal', 'aloe', 'snake', 'herb', 'bush', 'bloom', 'fern', 'bracken', 'thorn', 'sedge', 'reed', 'thatch', 'redtop', 'finger', 'tussock', 'frond', 'spray'].map((k) => leafy[k].row));      // STANDS: those that get a shadow
/** The one litter there is, for whoever puts something on the land after it (depot.js): its pictures (skin), and sweep(). */
export const LITTER = { it: null };
/** What lies where in this world: made once, before the animals choose their places, because they have to go round the large things. */
export function strewn(world, jungle) {
  if (world.strew) return world.strew; const things = [], courses = PLAIN ? TRIALS.filter((q) => q.gates).map((q) => { const T = trace({ p: q.gates }); return Array.from({ length: floor(T.n / 2) }, (_, i) => [T.S[i * 2], T.D[i * 2]]); }) : [];
  if (PLAIN) for (const q of TRIALS) { if (q.legs && !q.todo) for (const [n, a, b] of [[q.legs[0][0], q.legs[0][1], 0], [q.legs.at(-1)[0], q.legs.at(-1)[2], 1]]) { const T = world.lines[n], i = clamp(Math.round(a / T.step), 0, T.n); for (const e of b ? [-3.3, 3.3] : [-3.3, 3.3, -5.1]) things.push({ x: T.S[i] - T.TD[i] * e, z: -(T.D[i] + T.TS[i] * e), r: 0.5 }); } if (q.gates) for (const [s, d] of q.gates) things.push({ x: s, z: -d, r: 2.6 }); }      // flags and boards
  if (PLAIN) things.push({ x: 88, z: -11, r: 3.4 }, { x: 97, z: -11.5, r: 3.4 }, { x: 148, z: -46, r: 5 }, { x: 155, z: -50.7, r: 4 });      // the two trucks at the start, the Dutch, and where they pull over afterwards
  if (!ROAM) { const at = (q) => { const o = world.locate(q.x, q.z, {}); return { x: o.s, z: -o.d, r: q.r, h: q.h, kind: 9 }; }; return world.strew = new Strew(world, { trees: jungle.trees.filter((t) => abs(t.d) < 14).map((t) => ({ x: t.s, z: -t.d, r: t.r, h: t.h, kind: 9 })), rocks: (jungle.rocks?.list || []).map(at) }); }      // along the winding trail everything is reckoned in s and d
  return world.strew = new Strew(world, { trees: (jungle.grove?.trees || jungle.trees || []).filter((t) => !PLAIN || (abs(t.z) < HALF + 6 && t.x > -10 && t.x < world.len + 10)).map((t) => ({ x: t.x, z: t.z, r: t.r, h: t.h, w: t.w ?? 3, kind: t.kind === undefined || typeof t.kind === 'string' ? 9 : t.kind })), rocks: (jungle.rocks?.list || []).map((r) => ({ x: r.x, z: r.z, r: r.r })), things, courses, lanes: PLAIN ? lanes(world, TRIALS, ROUTE.start, [[148, 46]]) : [], grows: PLAIN ? grows : null });      // the last of the lanes goes to the Dutch
}

// ---------- how it is lit: the same sun, shade, cloud and haze as everything else ----------
const AIR = `
  #define PI 3.14159265
  precision highp sampler2DShadow;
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
  uniform sampler2D uSuns, uOpen, uShade; uniform vec4 uDrift, uBox, uShadeBox; uniform vec3 uSunW; uniform vec3 fogColor; uniform float fogDensity;
  /** The sun at a place, without the shadow map: clouds, or the gaps in the forest; and how much sky is open there. */
  vec4 sunAt(vec3 w){
    #if NUM_DIR_LIGHTS > 0
      vec3 S = directionalLights[0].color;
    #else
      vec3 S = vec3(0.);
    #endif
    vec2 q = w.xz - uSunW.xz*(w.y/max(.2, uSunW.y));
    #ifdef FOREST
      float o = textureLod(uOpen, (w.xz - uBox.xy)*uBox.zw, 0.).r; return vec4(S*mix(.5, mix(textureLod(uSuns, q/64., 0.).r, 1., ${ROAM ? 'smoothstep(.6, 1., o)' : '0.'}), smoothstep(${CLOUD.map((v) => (v * SUNLIT).toFixed(3))}, max(S.r, S.b)))*o, o);
    #else
      ${ANDES ? 'vec2 hill = textureLod(uOpen, (w.xz - uBox.xy)*uBox.zw, 0.).rg; return vec4(S*mix(textureLod(uSuns, (q - uDrift.xy)/uDrift.z, 0.).r, 1., uDrift.w)*hill.g, hill.r);' : 'return vec4(S*mix(textureLod(uSuns, (q - uDrift.xy)/uDrift.z, 0.).r, 1., uDrift.w), 1.);'}
    #endif
  }
  float farShade(vec3 w){ vec2 q = (w.xz - uSunW.xz*((w.y - uShadeBox.w)/max(uSunW.y, .04)) - uShadeBox.xy)*uShadeBox.z; return 1. - textureLod(uShade, q, 0.).r*step(max(abs(q.x-.5), abs(q.y-.5)), .498); }      // as svTrees in grass.js
  /** Whether the sun reaches it: the shadow map near by, the map of the trees beyond. */
  float shadeAt(vec3 w){ float sun = 1., inside = 0.;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      { vec4 c = directionalShadowMatrix[0]*vec4(w + uSunW*.05, 1.); vec2 e = abs(c.xy - .5); inside = 1.-smoothstep(.38, .47, max(e.x, e.y)); if (inside > 0.) sun = mix(1., texture(directionalShadowMap[0], c.xyz), inside); }
    #endif
    #ifndef FOREST
      if (inside < 1.) sun = min(sun, mix(farShade(w), 1., inside));
    #endif
    return sun; }
  vec3 skyLight(float up){
    #if NUM_HEMI_LIGHTS > 0
      return mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, .5 + .5*up);
    #else
      return vec3(.4);
    #endif
  }
  ${BEAMS}
  vec3 lamps(vec3 mv, vec3 n){
    #if NUM_SPOT_LIGHTS > 0
      vec3 l = spotLights[0].position - mv; float r = length(l), k = spotLights[0].color.r > 0. ? beams(l, spotLights[0].direction, (viewMatrix*vec4(0.,1.,0.,0.)).xyz) : 0.; l /= r; return spotLights[0].color*k*max(dot(n, l), 0.)/max(pow(r, spotLights[0].decay), .01)*max(0., 1.-pow(r/max(spotLights[0].distance, 1.), 4.));
    #else
      return vec3(0.);
    #endif
  }
  /** The haze of ground.js and grass.js: its colour times how much of it there is, and what is left of the thing behind it. */
  vec4 hazeAt(vec3 e, float z, vec3 S){ float q = max(-dot(e, uSunW), 0.), low = 1.-smoothstep(.06, .45, uSunW.y), k = exp(-fogDensity*fogDensity*z*z${BREATH.replaceAll('Z', 'z')}); return vec4((fogColor + S*(1.+1.5*low)*(.045*pow(q, 8.) + .10*pow(q, 64.)))*(1.-k), k); }
`, RUSH = `
  uniform vec3 uGo; float rush(vec3 p){ return clamp(log2(max(length(uGo)/max(length(fwidth(p)), 1e-5), 1.))*.7, 0., 2.4); }      // how much softer a picture gets where it runs past by more than a pixel a picture, as on film (granite.js)`, OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', REACH = `
  uniform float uPx, uMuch, uNear;
  /** How much of a thing is there from d metres off: far, at most so far, vis: its size. It shrinks into the ground before it goes. */
  float reach(float d, float far, float vis){ far = min(far*(far > 300. ? 1. : mix(.55, 1., uMuch)), vis/(${SEEN}.*uPx)); return 1. - smoothstep(.78*far, far, d); }`, GROUND = `
  uniform highp sampler2D tH; uniform vec4 uGrid;      // uGrid: x and z of the first corner, rows before it, 1 if there is such a map
  float groundAt(vec2 p, float else_){ if (uGrid.w < .5) return else_; vec2 g = vec2((p.x - uGrid.x)*${(1 / DS).toFixed(4)} + uGrid.z, (uGrid.y - p.y)*${(1 / DD).toFixed(4)} + ${(ND - 1) / 2}.); ivec2 n = textureSize(tH, 0).yx; g = clamp(g, vec2(0.), vec2(n) - 1.001); ivec2 i = ivec2(g); vec2 f = g - vec2(i); return mix(mix(texelFetch(tH, i.yx, 0).r, texelFetch(tH, ivec2(i.y + 1, i.x), 0).r, f.y), mix(texelFetch(tH, ivec2(i.y, i.x + 1), 0).r, texelFetch(tH, ivec2(i.y + 1, i.x + 1), 0).r, f.y), f.x); }
  /** The same as it is drawn: from 15 m on plain.js evens it out, the more the further away. */
  float groundSeen(vec2 p, float d, float else_){ float y = groundAt(p, else_), w = clamp((d - 15.)*.10, 0., 8.); if (w > .2) { vec2 r = vec2(w*${DS}, w*${DS}), o = vec2(r.x, -r.y); y = mix(y, (y + groundAt(p + r, else_) + groundAt(p - r, else_) + groundAt(p + o, else_) + groundAt(p - o, else_))*.2, smoothstep(.2, 1.4, w)); } return y; }`;

// ---------- hard things ----------
const HARD = [`
  attribute vec4 i0, i1, i2, i3, i4; uniform highp sampler2D uForm; ${AIR}${REACH}${STAND_GLSL}
  varying vec3 vP, vN, vM, vO, vT, vE, vV; varying vec4 vI, vH, vS; varying vec3 vU;      // vM, vO: the way it faces and where it is in the thing's own measures; vI: grain, crisp, light or dark, m over the ground; vU: round it and along it, for the grain of wood, and how thick it is; vS: the sun there, and how much of the sky the leaves leave free, vV: place before the camera
  vec3 turn(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
  void main(){
    int id = int(position.x + .5), row = int(i2.x + .5); vec4 a = texelFetch(uForm, ivec2(2*id, row), 0), b = texelFetch(uForm, ivec2(2*id + 1, row), 0); float d = distance(cameraPosition, i0.xyz), there = reach(d, i2.w, i4.w);
    if (there <= 0.) { gl_Position = vec4(0., 0., 2., 1.); return; }
    vec3 k = vec3(i2.y, i0.w*i2.z, i0.w), o = a.xyz*k; vP = i0.xyz + turn(i1, o)*there; vN = turn(i1, normalize(b.xyz/k)); vM = b.xyz; vO = o + fract(i0.xyz*.37)*7.; vT = i3.rgb; vE = i4.rgb; float g = floor(i3.w); vI = vec4(g, fract(i3.w)/.9, floor(a.w)*.01, max(0., o.y)*there);
    vU = vec3(fract(a.w)*max(1., floor(i0.w*14. + .5)), b.w*i2.y*.9 + fract(i0.x*.7), i0.w); vec4 mv = viewMatrix*vec4(vP, 1.); vV = mv.xyz; vS = sunAt(vP); vH = hazeAt(normalize(cameraPosition - vP), -mv.z, vS.rgb); if (standBy(i0.xz) > 0.) vS.a *= standing(vP.xz, 0., clamp(vS.r/max(directionalLights[0].color.r, 1e-3), 0., 1.)).x; gl_Position = projectionMatrix*mv;
  }`, `
  precision highp sampler2DArray; uniform sampler2DArray uSkin; uniform float uWet; ${ANDES ? 'uniform vec4 uLie; ' : ''}${AIR}${RUSH}
  varying vec3 vP, vN, vM, vO, vT, vE, vV, vU; varying vec4 vI, vH, vS;
  void main(){
    vec3 fx = dFdx(vP), fy = dFdy(vP), n = normalize(vN), f = normalize(cross(fx, fy)); if (dot(f, n) < 0.) f = -f; n = normalize(mix(n, f, vI.y));
    bool wood = vI.x > .5 && vI.x < 1.5; vec3 m = abs(vM); vec2 u = wood ? vU.xy : (m.y > max(m.x, m.z) ? vO.xz : m.x > m.z ? vO.zy : vO.xy)*(vI.x > 1.5 ? 3.1 : 1.9); vec4 t = texture(uSkin, vec3(u, wood ? ${SKINS.indexOf('wood')}. : ${SKINS.indexOf('stone')}.), rush(vP)); vec2 d1 = dFdx(u), d2 = dFdy(u), s = (t.rg - .5)*4.;
    { float det = d1.x*d2.y - d1.y*d2.x; vec3 T = (fx*d2.y - fy*d1.y)*sign(det), B = (fy*d1.x - fx*d2.x)*sign(det); n = normalize(n - (T/max(length(T), 1e-6)*s.x + B/max(length(B), 1e-6)*s.y)*(wood ? .34 : .42)); }
    vec3 c = vT*(.42 + 1.16*t.b); float tone = vI.z, h = vI.w, ao = 1.;
    if (vI.x < .5) { float old = smoothstep(.25, .75, t.a*.7 + .45*n.y); c *= mix(vec3(1.12), vec3(.66,.64,.62), old*.75); c = mix(c, vec3(.235,.225,.165)*(.6 + .8*t.b), smoothstep(.80, .92, t.a)*smoothstep(.1, .7, n.y)*.6); }      // weather has darkened the top; lichen on it
    else if (wood) { c = mix(c, c*vec3(.44,.38,.34), smoothstep(.52, .70, t.a)*step(.02, vT.r - .06)); c = mix(c, vec3(.46,.335,.205)*(.5 + .8*t.b), smoothstep(.55, .95, tone)*.8*step(.06, vT.r)); }      // bark that still clings to it, and the pale wood where it broke
    if (tone < .4) c *= .12 + 2.*tone; if (!wood) { float e = min(.055, .4*vU.z); c = mix(c, vE*(.65 + .5*t.b), smoothstep(e, 0., h)*.72); ao = mix(.42, 1., smoothstep(0., .5*vU.z, h)); } else ao = .62 + .38*smoothstep(-.6, .5, n.y);
    ${ANDES ? 'c = mix(c, vec3(.70,.74,.80), smoothstep(.02, .40, uLie.x*1.15*smoothstep(.10, .85, n.y) - .10)*.96); ' : ''}c *= 1. - .42*uWet; vec3 e = normalize(cameraPosition - vP), L = vS.rgb*max(dot(n, uSunW), 0.)*shadeAt(vP) + skyLight(n.y)*vS.a*ao + lamps(vV, normalize((viewMatrix*vec4(n, 0.)).xyz)); c *= L/PI; if (uWet > .02) c += skyLight(1.)*vS.a*uWet*ao*(.012 + .16*pow(1. - max(dot(e, n), 0.), 5.));
    gl_FragColor = vec4(min(c, vec3(8.))*vH.a + vH.rgb, 1.);${OUT}}`];

// ---------- what grows, and handfuls of small things ----------
const LEAFY = [`
  attribute vec4 i0, i1, i2, i3, i4; uniform highp sampler2D uForm; uniform sampler2D uLand; uniform vec4 uAir; uniform float uLush, uWet; uniform vec3 uGo; ${LAID}${AIR}${REACH}${GROUND}
  varying vec3 vC;      // both sides of a leaf are drawn: a dry one, through which no light shines, is lit from above whichever way it lies
  void main(){
    int id = int(position.x + .5), row = int(i1.w + .5); vec4 a = texelFetch(uForm, ivec2(3*id, row), 0), b = texelFetch(uForm, ivec2(3*id + 1, row), 0), c = texelFetch(uForm, ivec2(3*id + 2, row), 0); vec3 eye = cameraPosition - i0.xyz; float d = length(eye), size = i0.w, there = reach(d, i2.w, i4.x)*(i4.z > 0. ? smoothstep(i4.z - .25, i4.z, uLush) : 1.);
    if (there <= 0.) { gl_Position = vec4(0., 0., 2., 1.); return; } eye /= d;
    float cs = cos(i1.x), sn = sin(i1.x), own = floor(c.w)/127., sway = fract(c.w)*1.53, edge = min(${FINE}., size*uNear), k; bool level = i4.y > .5;
    #ifdef LOW
      k = smoothstep(.78*edge, .96*edge, d);
    #else
      k = smoothstep(own - .12, own + .02, 1.14*(1. - smoothstep(.84*edge, edge, d)));      // its leaves go one after the other while those of the coarse one grow
    #endif
    vec3 o = a.xyz*size*there; o = vec3(cs*o.x + sn*o.z, o.y, cs*o.z - sn*o.x); vec3 n = vec3(cs*b.x + sn*b.z, b.y, cs*b.z - sn*b.x), side = vec3(cs*c.x + sn*c.z, c.y, cs*c.z - sn*c.x); float w = a.w*size*there*k; if (a.w != 0.) w = sign(a.w)*max(abs(w), .55*uPx*d*step(.001, k)); else if (k <= 0.) o = vec3(0.);
    // wheels and belly press it down the way she goes, and it stays down behind them for a while, as the grass does (press.js)
    float gone; vec3 laid = svLaid(i0.xz + o.xz, size, vec2(fract(i0.x*3.7 + own), fract(i0.z*5.3 + own*7.)), gone); float down = laid.z; if (gone > fract(own*9.7 + i0.x)*.9 + .06) { o = vec3(0.); w = 0.; }
    float gust = textureLod(uLand, (i0.xz - uAir.xy)*.0125, 0.).w*uAir.z, ph = i0.x*3.1 + i0.z*2.3 + own*5., blow = sway*(1. - .8*down)*(gust*(.11 + .06*sin(uAir.w*2.1 + ph)) + uAir.z*.022*sin(uAir.w*(4.5 + 2.*own) + ph*3.)); if (!level) { o.xz += laid.xy*o.y*.62*down; o.y *= 1. - .80*down; } o += vec3(.83, -.25*sway, .56)*blow*size;
    vec3 P = i0.xyz + o + side*w; if (level) P.y = groundAt(P.xz, i0.y + dot(i1.yz, o.xz)) + o.y*(1. - .7*down) + side.y*w; else P.y += dot(i1.yz, o.xz);
    vec4 mv = viewMatrix*vec4(P, 1.); gl_Position = projectionMatrix*mv; vec4 S = sunAt(P); float leaf = i4.w; if (leaf < .5 && n.y < 0.) n = -n; n = normalize(n + vec3(0., leaf*SOFT, 0.)); float s = dot(n, uSunW), day = shadeAt(P), dark = mix(floor(b.w)/127., .80, .7*smoothstep(1.5, 14., length(uGo - eye*dot(uGo, eye))/(d*uPx))), back = pow(max(-dot(eye, uSunW), 0.), 4.);
    vec3 col = mix(i2.rgb, i3.rgb, fract(b.w)/.99)*(.30 + .74*dark*dark); col *= 1. - .30*uWet*(1. - .5*leaf); vec3 L = S.rgb*day*(max(s, 0.) + leaf*(.42*max(-s, 0.) + .20)*(1. + 1.3*back)) + skyLight(n.y)*S.a*(level ? .92 : .42 + .58*dark) + lamps(mv.xyz, normalize((viewMatrix*vec4(n, 0.)).xyz))*.8;
    vec4 H = hazeAt(eye, -mv.z, S.rgb); vC = min(col*svUnder*L/PI, vec3(8.))*H.a + H.rgb;
  }`, `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.);${OUT}}`];

// ---------- thin layers ----------
/** Moves only the depth: it is drawn where the ground is, but reckoned as lying e metres above it, or the bumps between its corners would come through. */
const LIFT = 'void lay(vec3 P, float e){ gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.); vec4 q = projectionMatrix*viewMatrix*vec4(P.x, P.y + e, P.z, 1.); gl_Position.z = q.z/q.w*gl_Position.w; }', LAYER = [`
  attribute vec4 i0, i1, i2, i3, i4; uniform sampler2D uTread; uniform vec4 uTreadBox; uniform float uSoak, uWet; ${ANDES ? 'uniform vec4 uLie; ' : ''}${AIR}${REACH}${GROUND}${LIFT}${STAND_GLSL} varying float vBy;
  varying vec2 vQ, vUv; varying vec3 vP, vN, vT, vE; varying vec4 vH, vK, vS; varying vec3 vV;      // vQ: -1 to 1 over the layer; vK: which picture, how much of it is there, its turn (cosine, sine)
  void main(){
    float d = distance(cameraPosition, i0.xyz), there = reach(d, i2.w, i3.y); if (there <= 0.) { gl_Position = vec4(0., 0., 2., 1.); return; } float cs = cos(i1.x), sn = sin(i1.x), r = i0.w; float m = floor(i4.w/512.), l = floor(mod(i4.w, 512.)/64.), c = mod(i4.w, 64.); vec2 a = m > 0. ? (position.xy*.5 + .5 + vec2(mod(c, 8.), floor(c/8.)))/vec2(l, m)*2. - 1. : position.xy, o = a*vec2(i1.y, 1.)*r, p = i0.xz + vec2(cs*o.x + sn*o.y, cs*o.y - sn*o.x);
    float e = .35, y = groundSeen(p, distance(cameraPosition.xz, p), i0.y); vN = normalize(vec3(groundAt(p - vec2(e, 0.), i0.y) - groundAt(p + vec2(e, 0.), i0.y), 2.*e, groundAt(p - vec2(0., e), i0.y) - groundAt(p + vec2(0., e), i0.y))); vP = vec3(p.x, y, p.y); vBy = standBy(p); lay(vP, mix(.034, .080, smoothstep(5., 11., d)) + .0014*d);
    vQ = a; vUv = o/i3.z + vec2(i1.w, i1.w*2.7); vT = i2.rgb; vE = i4.rgb; vS = sunAt(vP); float worn = 0.; { vec2 q = (p - uTreadBox.xy)*uTreadBox.zw; if (clamp(q, 0., 1.) == q) worn = mod(i3.w, 2.)*.85*smoothstep(.12, .6, textureLod(uTread, q.yx, 0.).r); } worn = max(worn, step(2., i3.w)*smoothstep(.08, .45, uSoak)); if (abs(i1.z - ${SKINS.indexOf('tracks')}.) < .5) worn = max(worn, .8*uWet);      // rain washes tracks away, and on black soil it covers all of it
    vK = vec4(i1.z, there*i3.x*(1. - worn)${ANDES ? '*smoothstep(.70, .25, uLie.x)' : ''}, cs, sn); vV = (viewMatrix*vec4(vP, 1.)).xyz; vH = hazeAt(normalize(cameraPosition - vP), -vV.z, vS.rgb);
  }`, `
  precision highp sampler2DArray; uniform sampler2DArray uSkin; uniform float uWet; ${AIR}${RUSH}${STAND_GLSL} varying float vBy;      // vBy: whether a truck stands near: then these layers are as dark under her as the ground they lie on
  varying vec2 vQ, vUv; varying vec3 vP, vN, vT, vE, vV; varying vec4 vH, vK, vS;
  void main(){
    float q = 1. - length(vQ); if (q <= 0.) discard; vec4 t = texture(uSkin, vec3(vUv, vK.x), rush(vP)); float n = texture(uSkin, vec3(vUv*.17 + .37, ${SKINS.indexOf('earth')}.)).a, p = q*2.3 + (n - .62)*1.9, bit = smoothstep(.20, .27, t.a), al = max(smoothstep(1. - p, ${PLAIN || GULF ? '1.34' : '1.12'} - p, t.a)*bit, smoothstep(.30, 1.5, p)*.72*step(.5, vE.r + 1.))*smoothstep(0., .22, q); if (vK.x > .5 && vK.x < 1.5) al = smoothstep(.25, 1.35, p + (t.a - .5)*.9)*smoothstep(0., .55, q); al *= vK.y; if (al < .012) discard;      // the further out, the fewer of its stones or leaves are left. bit: one of those, and not the soil between them, which fades out softly
    vec2 s = (t.rg - .5)*4.; vec3 X = vec3(vK.z, 0., -vK.w), Z = vec3(vK.w, 0., vK.z), N = normalize(vN - (X*s.x + Z*s.y)*.62), c = mix(vE, vT, vE.r < 0. ? 1. : bit)*(.32 + 1.30*t.b); c *= 1. - .42*uWet;
    vec2 un = vBy > 0. ? standing(vP.xz, 0., clamp(vS.r/max(directionalLights[0].color.r, 1e-3), 0., 1.)) : vec2(1.); vec3 L = vS.rgb*max(dot(N, uSunW), 0.)*shadeAt(vP)*un.y + skyLight(N.y)*vS.a*un.x + lamps(vV, normalize((viewMatrix*vec4(N, 0.)).xyz)); c *= L/PI; if (uWet > .02) { vec3 e = normalize(cameraPosition - vP), r = reflect(-e, N); float w = clamp(uWet*1.25 - .25, 0., 1.)*.38*un.x; c += skyLight(1.)*vS.a*w*(.03 + .72*pow(1. - clamp(dot(e, N), 0., 1.), 5.))*(.25 + .75*clamp(r.y*2., 0., 1.)); } gl_FragColor = vec4(min(c, vec3(8.))*vH.a + vH.rgb, al);${OUT}}`];
/** The shadow under a thing, on a slope as short or as long as it falls there (up: which way it rises, and how steeply): where the sun stands high a dark spot, in the evening drawn out along its light, and hardly anything in the shade. i0: where, how thick; i1: half its length and which way (x, z), how high it stands, how dark. */
const SHADE = [`
  attribute vec4 i0, i1; ${AIR}${GROUND}${LIFT} uniform float uPx; varying vec2 vQ; varying vec3 vK;      // vQ: along and across, m; vK: half its length, how wide, how dark
  void main(){
    vec3 w = vec3(i0.x, i0.y + i1.z*.5, i0.z); vec4 S = sunAt(w); float d = distance(cameraPosition, i0.xyz), lit = shadeAt(w)*dot(S.rgb, vec3(.33)), sky = dot(skyLight(1.)*S.a, vec3(.33)); vec2 up = vec2(0.); if (uGrid.w > .5) up = vec2(groundAt(i0.xz + vec2(.35, 0.), i0.y) - groundAt(i0.xz - vec2(.35, 0.), i0.y), groundAt(i0.xz + vec2(0., .35), i0.y) - groundAt(i0.xz - vec2(0., .35), i0.y))/.7; float lean = inversesqrt(1. + dot(up, up)), high = uSunW.y - dot(up, uSunW.xz), on = max(high*lean, .12), part = lit*on/(lit*on + sky + 1e-3); vec2 o = -uSunW.xz/max(high, .22)*i1.z*smoothstep(0., .35, part), l = i1.xy; float r = i0.w, ll = length(l), lo = length(o);
    vec2 u; float L; if (ll > r) { u = l/ll; L = ll; r += .42*abs(o.x*u.y - o.y*u.x); } else { u = lo > .02 ? o/lo : vec2(1., 0.); L = .42*lo; } vec2 q = position.xy*vec2(L + r*1.5, r*1.5), v = vec2(-u.y, u.x), go = o*.42 + u*q.x + v*q.y, p = i0.xz + go - up*dot(up, go)/max(dot(up, up), 1e-6)*(1. - lean); vQ = q; vK = vec3(L, r*1.5, i1.w*(.30 + .52*part)*(1. - smoothstep(26., 40., d))); lay(vec3(p.x, groundSeen(p, d, i0.y), p.y), .06 + .002*d);
  }`, 'varying vec2 vQ; varying vec3 vK; void main(){ float d = length(vec2(max(abs(vQ.x) - vK.x, 0.), vQ.y))/vK.y; float a = vK.z*(1. - smoothstep(.18, 1., d)); if (a < .01) discard; gl_FragColor = vec4(0., 0., 0., a); }'];

export class Litter {
  constructor({ world, jungle, ground, noise = () => {}, much = 1 }) {
    LITTER.it = this; this.w = world; this.group = new THREE.Group(); this.noise = noise; this.strew = strewn(world, jungle); this.cells = new Map(); this.look = new Look(); this.moved = new Map(); this.fly = []; this.wait = []; this.news = true; this.at = null; this.time = 0; this.E = new THREE.Vector3(1e9, 0, 0); this.ball = new THREE.Sphere(); this.made = 0;
    const T = (D, w, h) => { const t = new THREE.DataTexture(D, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, h = hardTable(), l = leafyTable(), skin = this.skin = new THREE.DataArrayTexture(paint(), PIC, PIC, SKINS.length), none = new THREE.DataTexture(new Uint8Array(4), 1, 1), full = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1); Object.assign(skin, { format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true }); none.needsUpdate = full.needsUpdate = true;
    const G = jungle.sward?.U || jungle.U || {}, g = ground.U; this.U = { uSkin: { value: skin }, uSuns: { value: SUNS }, uOpen: { value: OPEN }, uBox: { value: BOX }, uDrift: { value: DRIFT }, uShade: G.uShade || { value: none }, uShadeBox: G.uShadeBox || V4(0, 0, 1e-6, 0), uSunW: { value: new THREE.Vector3(0, 1, 0) }, uAir: G.uAir || V4(0, 0, 0.3, 0), uLand: { value: PLAIN ? land() : full }, uPress: G.uPress, uPressBox: G.uPressBox, uPressN: G.uPressN, uBody: G.uBody, uTread: PLAIN ? g.tS : { value: none }, uTreadBox: PLAIN ? V4(-0.5 * DS, HALF + 0.5 * DD, 1 / (world.ns * DS), -1 / (ND * DD)) : V4(1e6, 1e6, 1, 1), uLush: G.uLush || { value: 0 }, uGo: G.uGo || { value: new THREE.Vector3() }, uWet: { value: 0 }, uSoak: g.uSoak || { value: 0 }, uPx: { value: 0.001 }, uMuch: { value: much }, uNear: { value: 26 }, ...STAND, tH: g.tH || { value: none }, uGrid: V4(PLAIN ? 0 : world.px[0], PLAIN ? 0 : world.pz[0], 0, ROAM && g.tH ? 1 : 0), ...(ANDES && { uLie: { value: LIE } }) };
    const forms = { hard: { value: T(h.data, h.width, h.height) }, leafy: { value: T(l.data, l.width, l.height) } }, ids = (from, n) => Float32Array.from({ length: n }, (_, i) => from + i), id = (from, n) => new THREE.BufferAttribute(ids(from, n), 1), plate = (n) => { const P = [], I = []; for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { P.push(a / n * 2 - 1, b / n * 2 - 1); if (a < n && b < n) { const k = a * (n + 1) + b; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } } return [new THREE.BufferAttribute(new Float32Array(P), 2), I]; };
    const make = (name, pos, index, [vs, fs], size, { form, ...more } = {}) => {
      const n = MOST[name], q = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); q.boundingSphere = this.ball; q.setAttribute('position', pos); q.setIndex(index); for (let i = 0; i < size / 4; i++) q.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(b, 4, 4 * i)); q.instanceCount = 0;
      const m = new THREE.ShaderMaterial({ lights: true, fog: true, vertexShader: vs, fragmentShader: fs, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]), ...more, defines: { ...(PLAIN || ANDES || GULF ? {} : { FOREST: '' }), ...more.defines } }); Object.assign(m.uniforms, this.U, form ? { uForm: form } : {}); const o = new THREE.Mesh(q, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = true; o.renderOrder = name.startsWith('layers') ? 6.2 : name === 'shades' ? 6.3 : 6.4; o.name = name;      // they come after the ground (5, and 6 for the country round it): first the layers, which do not count for the depth, then the shadows, then what stands on them. As see-through things the layers would be drawn last, over the feet of the stones
      this.group.add(o); return this[name] = { g: q, o, b, A: b.array, n: 0, most: n, size };
    };
    make('hard', id(0, h.fine), wrap(SIDES, RINGS), HARD, NUM, { form: forms.hard }); make('hardlow', id(h.fine, h.low), wrap(LOW[0], LOW[1]), HARD, NUM, { form: forms.hard }); make('leafy', id(0, l.fine), quads(QUADS), LEAFY, NUM, { form: forms.leafy, side: THREE.DoubleSide, defines: { SOFT: '.40' } }); make('leafylow', id(l.fine, l.low), quads(FEW), LEAFY, NUM, { form: forms.leafy, side: THREE.DoubleSide, defines: { LOW: '', SOFT: '1.1' } });
    const thin = { depthWrite: false, blending: THREE.CustomBlending }; GRID.forEach((n, k) => make(k ? 'layerslow' : 'layers', ...plate(n), LAYER, NUM, thin)); make('shades', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2), [0, 2, 1, 0, 3, 2], SHADE, 8, { ...thin, side: THREE.DoubleSide });
    for (const q of this.strew.large) if (!this.strew.swept(...q.site)) world.trunks.push({ x: q.x, z: q.z, r: q.r, s: q.x, d: -q.z, rock: q.log ? 0 : 1, heap: 1, top: q.top, litter: 1, site: q.site });      // site: where the middle of the thing is that it belongs to
  }
  get much() { return this.U.uMuch.value; }
  set much(v) { this.U.uMuch.value = clamp(v, 0.25, 1); this.news = true; }
  /** Nothing lies or grows within r of that place any more, large things included. */
  sweep(s, d, r) { this.strew.bare.push([s, d, r]); const L = this.w.trunks; for (let i = L.length - 1; i >= 0; i--) if (L[i].litter && this.strew.swept(...L[i].site)) L.splice(i, 1); this.cells.clear(); this.ci = null; this.news = true; this.at = null; }

  // ---------- squares ----------
  /** The square i, j; made if nobody has been near it yet. What wheels have moved in it stays where it went. */
  cell(i, j) { const k = KEY(i, j); let c = this.cells.get(k); if (!c) { c = this.strew.cell(i, j); c.k = k; c.i = i; c.j = j; for (const [n, v] of this.moved.get(k) || []) c.hard.set(v, n * NUM); this.cells.set(k, c); this.made++; } return c; }
  /** Which square a place lies in. */
  of(x, z) { if (!ROAM) { const q = this.w.locate(x, z, Q0); return [floor(q.s / CELL), floor((clamp(q.d, -HALF, HALF - 0.01) + HALF) / CELL)]; } const [a, b] = this.strew.o; return [floor((x - a) / CELL), floor((b - z + HALF) / CELL)]; }
  /** Makes what is missing round the eye, the nearest first: all of it within 40 m at once, the rest one or two squares a picture. Forgets what lies far behind. */
  fill(E, all) {
    const [ci, cj] = this.of(E.x, E.z), r = Math.ceil(FAR / CELL); if (this.ci !== ci || this.cj !== cj) { this.ci = ci; this.cj = cj; this.wait.length = 0; const m = Math.ceil(this.w.len / CELL); for (let i = max(0, ci - r); i <= min(m, ci + r); i++) for (let j = max(0, cj - r); j <= min(floor(2 * HALF / CELL), cj + r); j++) if (!this.cells.has(KEY(i, j))) { const d = hypot(i - ci, j - cj) * CELL; if (d <= FAR) this.wait.push([d, i, j]); } this.wait.sort((a, b) => b[0] - a[0]); for (const [k, c] of this.cells) if (hypot(c.x - E.x, c.z - E.z) > FAR + 40) this.cells.delete(k); }
    if (!this.wait.length) return false; let n = all ? 1e9 : 1; while (this.wait.length && (this.wait.at(-1)[0] < (all ? 80 : 26) || n > 0)) { const [d, i, j] = this.wait.pop(); this.cell(i, j); n--; if (all && d > 80) break; } return true;
  }

  // ---------- before the picture ----------
  /** sun: the light itself. high: how many pixels high the picture is. trucks: [[x, z, sine, cosine of the way she points], ...]. wet: 0 dry to 1. */
  update(cam, dt, { gust = 0.3, sun, high = 800, wet = 0 } = {}) {
    const U = this.U, E = P0.setFromMatrixPosition(cam.matrixWorld); this.time += dt; if (!PLAIN) U.uAir.value.set(0, 0, gust, this.time % 6283); U.uSunW.value.copy(sun.position).sub(sun.target.position).normalize(); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / high; U.uNear.value = 22 * clamp(0.00118 / U.uPx.value, 0.7, 2.2); U.uWet.value = clamp(wet * 1.25 - 0.25, 0, 1);
    const leap = E.distanceToSquared(this.E) > 400, more = this.fill(E, leap); this.E.copy(E); if (!this.look.moved(cam) && !more && !this.news) return; this.news = false; this.list(cam, E);
  }
  /** Which things are in the picture, and in which of their two shapes. */
  list(cam, E) {
    const { hard: H, hardlow: h, leafy: L, leafylow: l, layers: Y, layerslow: y0, shades: S } = this, all = [H, h, L, l, Y, y0, S], VIEW = this.look.view, px = this.U.uPx.value, much = this.much, wide = mix55(much), e = cam.matrixWorld.elements, fl = hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl, tan = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 1.1, near = this.U.uNear.value, lim = 1 / (SEEN * px); for (const q of all) q.n = 0;
    const put = (q, F, o, k) => { if (q.n >= q.most) return; const A = q.A; for (let i = 0, n = q.n++ * k; i < k; i++) A[n + i] = F[o + i]; }, spot = (x, y, z, r, lx, lz, up, dark) => { if (S.n >= S.most) return; const A = S.A, n = S.n++ * 8; A[n] = x; A[n + 1] = y; A[n + 2] = z; A[n + 3] = r; A[n + 4] = lx; A[n + 5] = lz; A[n + 6] = up; A[n + 7] = dark; };
    // whoever looks down on it from above sees more of it to the sides than one who looks out over it: 1.2 times as far as it lies below the eye (under)
    const order = []; for (const c of this.cells.values()) { const d = hypot(c.x - E.x, c.z - E.z), m = max(0, d - c.r - 1); if (m > FAR + 10) continue; this.ball.center.set(c.x, (c.y0 + c.y1) / 2 + 0.6, c.z); this.ball.radius = hypot(c.r, (c.y1 - c.y0) / 2 + 1.5); if (VIEW.intersectsSphere(this.ball)) order.push([m, c]); } order.sort((a, b) => a[0] - b[0]);
    for (const [m, c] of order) {
      let F = c.hard; for (let o = 0; o < F.length; o += NUM) {
        const thin = F[o + 11], big = thin > 300; if ((big ? 200 : thin * wide) < m) break; const x = F[o] - E.x, y = F[o + 1] - E.y, z = F[o + 2] - E.z, d = sqrt(x * x + y * y + z * z), long = F[o + 9]; if (d > min(big ? 400 : thin * wide, F[o + 19] * lim) || (!big && much < 1 && rank(F[o], F[o + 2]) > much)) continue; const a = x * fx + z * fz + 1.2 * max(0, -y); if (abs(x * fz - z * fx) > a * tan + 3 + long) continue;
        const size = F[o + 3], wood = F[o + 15] >= 1 && F[o + 15] < 2, fine = d < min(FINE, near * (wood ? 9 * size + 0.35 * long : 1.5 * size)); put(fine ? H : h, F, o, NUM); if (d < 40 && size > (wood ? 0.02 : 0.06) && thin !== NAKED) { if (wood || long > 2 * size) { const qx = F[o + 4], qy = F[o + 5], qz = F[o + 6], qw = F[o + 7], ux = 1 - 2 * (qy * qy + qz * qz), uy = 2 * (qx * qy + qz * qw), uz = 2 * (qx * qz - qy * qw), mx = F[o] + ux * long / 2, mz = F[o + 2] + uz * long / 2, up = max(size, F[o + 1] + uy * long / 2 - this.w.height(mx, mz)); spot(mx, F[o + 1], mz, size * 1.35, ux * long / 2, uz * long / 2, min(up, 1.6), 0.95); } else spot(F[o], F[o + 1], F[o + 2], size * 0.52, 0, 0, size * F[o + 10] * (F[o + 10] > 1.4 ? 1 : 0.55), 1); }
      }
      F = c.leafy; for (let o = 0; o < F.length; o += NUM) {
        const thin = F[o + 11]; if (thin * wide < m) break; const x = F[o] - E.x, y = F[o + 1] - E.y, z = F[o + 2] - E.z, d = sqrt(x * x + y * y + z * z), size = F[o + 3]; if (d > min(thin * wide, F[o + 16] * lim) || (much < 1 && rank(F[o], F[o + 2]) > much)) continue; const a = x * fx + z * fz + 1.2 * max(0, -y); if (abs(x * fz - z * fx) > a * tan + 3 + size) continue; if (F[o + 18] > 0 && this.U.uLush.value < F[o + 18] - 0.25) continue;
        const edge = min(FINE, size * near); if (d < edge) put(L, F, o, NUM); if (d > 0.78 * edge) put(l, F, o, NUM); if (d < 26 && STANDS.has(F[o + 7])) spot(F[o], F[o + 1], F[o + 2], size * 0.30, 0, 0, size * 0.45, 0.72);
      }
      F = c.layers; for (let o = 0; o < F.length; o += NUM) { const thin = F[o + 11]; if (thin * wide < m) break; const x = F[o] - E.x, z = F[o + 2] - E.z, under = 1.2 * max(0, E.y - F[o + 1]), d = hypot(x, F[o + 1] - E.y, z), r = F[o + 3] * F[o + 5]; if (d > min(thin * wide, F[o + 13] * lim) || (much < 1 && rank(F[o], F[o + 2]) > much)) continue; const a = x * fx + z * fz + under; if (abs(x * fz - z * fx) > a * tan + 3 + r) continue; const w = F[o + 3], close = d - r, Q = close < CLOSE[0] ? Y : y0, per = close < CLOSE[0] ? 1.9 : close < CLOSE[1] ? 1.0 : 0; if (!per) { put(y0, F, o, NUM); continue; }
        const l = min(7, Math.ceil(per * r)), n = min(7, Math.ceil(per * w)), cs = Math.cos(F[o + 4]), sn = Math.sin(F[o + 4]); for (let p = 0; p < l; p++) for (let q = 0; q < n; q++) {      // near by in pieces: only those that lie in the round of it and in the picture
          const u = (2 * p + 1) / l - 1, v = (2 * q + 1) / n - 1; if (hypot(max(0, abs(u) - 1 / l), max(0, abs(v) - 1 / n)) > 0.98 || Q.n >= Q.most) continue; const X = x + cs * u * r + sn * v * w, Z = z + cs * v * w - sn * u * r, A = X * fx + Z * fz + under; if (abs(X * fz - Z * fx) > A * tan + 2.6) continue; put(Q, F, o, NUM); Q.A[Q.n * NUM - 1] = p + 8 * q + 64 * l + 512 * n;
        }
      }
    }
    for (const q of all) { q.g.instanceCount = q.n; q.o.visible = q.n > 0; q.b.clearUpdateRanges(); q.b.addUpdateRange(0, q.n * q.size); q.b.needsUpdate = true; }
  }

  // ---------- what the wheels do ----------
  step(dt, T) {
    const x = T.p[0], z = T.p[2]; if (!this.at || hypot(x - this.at[0], z - this.at[1]) > 1.2) { this.at = [x, z]; if (PLAIN || ANDES) this.strew.feel(x, z, (i, j) => this.cell(i, j)); this.gather(x, z); }
    const v = hypot(T.v[0], T.v[2]); this.quiet = (this.quiet || 0) - dt; if (v > 0.25) this.tread(T, T.track ? T.track.side.flatMap((q) => q.wheels) : T.wheel, T.track ? 0.20 : 0.10, v); this.flight(dt);
  }
  /** Small things close to her: those that can jump, break or rustle. */
  gather(x, z) { const L = this.close = { loose: [], brittle: [], grit: [], loud: [] }, [ci, cj] = this.of(x, z), by = (F, o, r) => abs(F[o] - x) < r && abs(F[o + 2] - z) < r; for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const c = this.cell(i, j); if (abs(c.x - x) > max(CELL / 2, c.r) + 6 || abs(c.z - z) > max(CELL / 2, c.r) + 6) continue; for (const n of c.loose) if (by(c.hard, n * NUM, 4.2)) L.loose.push([c, n]); for (const n of c.brittle) if (by(c.hard, n * NUM, 6)) L.brittle.push([c, n]); for (let o = 0; o < c.layers.length; o += NUM) if ((c.layers[o + 6] === 0 || c.layers[o + 6] === 6) && by(c.layers, o, 6)) L.grit.push([c.layers[o], c.layers[o + 2], c.layers[o + 3]]); for (let o = 0; o < c.leafy.length; o += NUM) if (LOUD.has(c.leafy[o + 7]) && by(c.leafy, o, 4)) L.loud.push([c.leafy[o], c.leafy[o + 2], c.leafy[o + 3], c.leafy[o + 7]]); } }
  /** on: the wheels, or the road wheels inside the belts of a tank. wide: half as wide as what they stand on, m. */
  tread(T, on, wide, v) {
    const L = this.close, R = T.R, left = [R[0], R[6]], fwd = [R[2], R[8]]; for (const W of on) {
      W.grit = 0; if (!W.contact) continue; const c = W.c; for (const [x, z, r] of L.grit) if (hypot(x - c[0], z - c[2]) < r) W.grit = 0.45;
      for (let i = L.loose.length - 1; i >= 0; i--) { const [q, n] = L.loose[i], F = q.hard, o = n * NUM, x = F[o] - c[0], z = F[o + 2] - c[2], a = x * left[0] + z * left[1], b = x * fwd[0] + z * fwd[1], s = F[o + 3]; if (abs(a) > wide + 0.4 * s || abs(b) > 0.16 + 0.3 * s || abs(F[o + 1] - c[1] + T.S.R) > 0.3) continue; L.loose.splice(i, 1); W.grit = 0.8; this.kick(q, n, W, T, v, a, left, fwd); }
      for (let i = L.brittle.length - 1; i >= 0; i--) { const [q, n] = L.brittle[i], F = q.hard, o = n * NUM, qx = F[o + 4], qy = F[o + 5], qz = F[o + 6], qw = F[o + 7], ux = 1 - 2 * (qy * qy + qz * qz), uz = 2 * (qx * qz - qy * qw), l = F[o + 9], t = clamp(((c[0] - F[o]) * ux + (c[2] - F[o + 2]) * uz) / (ux * ux + uz * uz || 1), 0, l), e = hypot(c[0] - F[o] - ux * t, c[2] - F[o + 2] - uz * t); if (e > wide + 0.07 || t < 0.04 * l) continue; L.brittle.splice(i, 1); this.snap(q, n, v); }
    }
    if (this.quiet <= 0) for (const [x, z, s, k] of L.loud) { if (!on.some((W) => W.contact && hypot(W.c[0] - x, W.c[2] - z) < wide + 0.06 + 0.35 * s)) continue; const a = clamp(v / 9, 0.1, 1); if (SNAPS.has(k)) this.noise('crack', 0.05 + 0.10 * a, [x, this.w.height(x, z), z]); else this.noise('fern', 0.10 + 0.22 * a, [x, this.w.height(x, z), z]); this.quiet = 0.16 + 0.3 * Math.random(); break; }
  }
  /** A stone shoots out from under a tyre. */
  kick(c, n, W, T, v, a, left, fwd) { const F = c.hard, o = n * NUM, r = Math.random, go = min(1, v / 5), out = (a < 0 ? -1 : 1) * (0.5 + 2.4 * r()) * go, on = (0.35 * v * (0.3 + 0.7 * r()) - 0.12 * abs(W.spin || 0)) * Math.sign(T.speed || 1); this.fly.push({ c, n, v: [left[0] * out + fwd[0] * on, 0.4 + 1.9 * r() * go, left[1] * out + fwd[1] * on], w: 9 * (r() - 0.5) }); if (this.quiet <= 0) { this.quiet = 0.05 + 0.08 * r(); this.noise('crack', 0.02 + 0.03 * go * F[o + 3] / 0.1, [F[o], F[o + 1], F[o + 2]]); } }
  /** A branch breaks under her: it lies flat from now on. */
  snap(c, n, v) { const F = c.hard, o = n * NUM, r = F[o + 3]; F[o + 10] = 0.45; F[o + 1] -= 0.35 * r; this.store(c, n); this.news = true; this.noise('crack', clamp(0.06 + 5 * r, 0.06, 0.3) * (0.7 + 0.3 * min(1, v / 6)), [F[o], F[o + 1], F[o + 2]]); }
  store(c, n) { let m = this.moved.get(c.k); if (!m) this.moved.set(c.k, m = new Map()); m.set(n, c.hard.slice(n * NUM, n * NUM + NUM)); }
  /** The ground has gone from under them (the ice of the brook, ice94.js): what lay within r of x, z where gone(x, z) says so has gone down with it. */
  sink(x, z, r, gone) { const [ci, cj] = this.of(x, z); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const c = this.cell(i, j), F = c.hard; for (let o = 0; o < F.length; o += NUM) if (hypot(F[o] - x, F[o + 2] - z) < r && gone(F[o], F[o + 2])) { F[o + 1] = this.w.height(F[o], F[o + 2]) - 1; this.store(c, o / NUM); this.news = true; } } }
  /** Stones in the air: they come down, roll a little and lie there. */
  flight(dt) { if (!this.fly.length) return; this.news = true; this.fly = this.fly.filter((q) => { const F = q.c.hard, o = q.n * NUM, v = q.v; v[1] -= 9.81 * dt; F[o] += v[0] * dt; F[o + 1] += v[1] * dt; F[o + 2] += v[2] * dt; const c = Math.cos(q.w * dt), s = Math.sin(q.w * dt), [x, y, z, w] = [F[o + 4], F[o + 5], F[o + 6], F[o + 7]]; F[o + 4] = x * c + w * s; F[o + 5] = y * c + z * s; F[o + 6] = z * c - y * s; F[o + 7] = w * c - x * s; const h = this.w.height(F[o], F[o + 2]); if (F[o + 1] > h) return true; F[o + 1] = h; if (v[1] < -0.9) { v[1] *= -0.25; v[0] *= 0.55; v[2] *= 0.55; return true; } this.store(q.c, q.n); return false; }); }
  /** Everything lies where it lay in the beginning. */
  clear() { for (const k of this.moved.keys()) this.cells.delete(k); this.moved.clear(); this.fly.length = 0; this.ci = null; this.at = null; this.news = true; }
}
const P0 = new THREE.Vector3(), Q0 = {}, rank = (x, z) => { const v = abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453); return v - floor(v); }, mix55 = (m) => 0.55 + 0.45 * m;
