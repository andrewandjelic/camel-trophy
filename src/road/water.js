/* The two waters of the road to Burundi. The river is a quiet strip of brown water (River). The lake (Water) is one sheet from the beach to the far shore: clear over sand and stones, then green, then blue; small waves that belong to the wind and get darker where a gust runs over them, the path of the sun, and a low swell out of the south-west that turns round the headland, breaks on the beach, runs up the sand and back again.
 * How high the waters stand and how fast they run is in world.water (plan.js); when a wave gets where, and how much of it, is worked out in shore.js. Behind the lake stand the mountains of the far shore, one range behind the other, as far off as one can see.
 * Everything is one mesh and one drawing call, squares of 1.6 m at the water's edge and of half a kilometre out on the lake. It is drawn after the ground, which shines through it, and before the sky, which need not be drawn behind it.
 * Contract: new Water(world, U, renderer), its group goes into the scene; wind(U of the grass); see(eye) and draw(D, sky) once a picture. SHORE is the piece of the ground's own shader that knows the beach (plain.js). */
import * as THREE from 'three';
import { HALF, DS, DD, ND, clamp, lerp, smooth, rng } from '../world.js'; import { SUNLIT } from '../ground.js'; import { SUNS, DRIFT } from '../jungle.js'; import { LAKE, river } from './plan.js'; import { SEA, PERIOD, BOATS, waves, pond, inland, toShore } from './shore.js';
const f = (v) => v.toFixed(5), TAU = Math.PI * 2;

// ---------- two pictures worked out once ----------
/** Small waves, a tile that repeats without a seam: red and green the slope, blue how steep they are on the whole (its smaller copies then know how rough the water is that one no longer sees), alpha foam: a net of bubbles. */
const STEEP = 0.62; function ripples(n = 256) {
  const S = new Float32Array(n * n * 2), R = rng(1857), sin = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 4096 * TAU)), D = new Uint8Array(n * n * 4); for (let q = 0; q < 64; q++) { const l = 1.4 * 1.052 ** q, a = 0.45 + (R() - 0.5) * 2.3, kx = Math.round(l * Math.cos(a)), ky = Math.round(l * Math.sin(a)); if (!kx && !ky) continue; const s = 0.028 * (l < 4 ? l / 4 : 1) * (l > 22 ? 22 / l : 1), l1 = Math.hypot(kx, ky), sx = s * kx / l1, sy = s * ky / l1, w = R() * 4096 | 0; for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 2) { const v = sin[((kx * x + ky * y) * (4096 / n) + w) & 4095]; S[k] += sx * v; S[k + 1] += sy * v; } }
  // foam: how far it is to the nearest wall between bubbles of two sizes
  const cells = (m, seed) => { const Q = rng(seed), P = Array.from({ length: m * m }, () => [Q(), Q()]), O = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * m, v = y / n * m, i = u | 0, j = v | 0; let a = 9, b = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const c = P[((j + q + m) % m) * m + (i + p + m) % m], e = Math.hypot(i + p + c[0] - u, j + q + c[1] - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; } O[y * n + x] = b - a; } return O; }, A = cells(9, 3), B = cells(23, 5);
  let far = 0; for (const v of S) far = Math.max(far, Math.abs(v)); for (let i = 0; i < n * n; i++) { const x = S[2 * i], y = S[2 * i + 1]; D[4 * i] = 127.5 + 127.5 * clamp(x / STEEP, -1, 1); D[4 * i + 1] = 127.5 + 127.5 * clamp(y / STEEP, -1, 1); D[4 * i + 2] = 255 * clamp((x * x + y * y) / (STEEP * STEEP), 0, 1); D[4 * i + 3] = 255 * clamp(0.62 * smooth(0.34, 0.02, A[i]) + 0.55 * smooth(0.42, 0.04, B[i]), 0, 1); } void far;
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** The square round the bay, a metre a texel: how high the ground lies above the lake, when a wave gets there, how much of it, and where the mud of the lagoon is. */
const MAP = 320; function chart(world) {
  const n = MAP, h = SEA[2] / n, B = new Float32Array(n * n), at = (s, d) => world.height(s, -d) - LAKE; for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < n; j++, k++) B[k] = at(SEA[0] + (i + 0.5) * h, SEA[1] + (j + 0.5) * h);
  const read = (A, m, u, v) => { u = clamp(u, 0, m - 1.001); v = clamp(v, 0, m - 1.001); const i = u | 0, j = v | 0, a = u - i, b = v - j, k = i * m + j; return lerp(lerp(A[k], A[k + 1], b), lerp(A[k + m], A[k + m + 1], b), a); }, W = waves((s, d) => read(B, n, (s - SEA[0]) / h - 0.5, (d - SEA[1]) / h - 0.5), 192), D = new Uint16Array(n * n * 4), H = THREE.DataUtils.toHalfFloat;
  let z = 0, c = 0; W.bed.forEach((b, k) => { if (b < 0.2 && b > -0.5 && W.much[k] > 0.05) { z += W.time[k]; c++; } }); const mid = z / c; W.time.forEach((v, k) => { W.time[k] = v - mid; });      // counted from the middle one: a half float is fine near nought only, and coarse steps of time would make the waves jagged
  for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < n; j++, k++) { const u = (i + 0.5) * h / W.h, v = (j + 0.5) * h / W.h, s = SEA[0] + (i + 0.5) * h, d = SEA[1] + (j + 0.5) * h, g = s < 1552 ? smooth(-9, -3, pond(s, d)) : 0; D[4 * k] = H(clamp(B[k], -60, 60)); D[4 * k + 1] = H(read(W.time, W.n, u, v)); D[4 * k + 2] = H(read(W.much, W.n, u, v) * (1 - g)); D[4 * k + 3] = H(g); }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { map: t, bed: (s, d) => read(B, n, (s - SEA[0]) / h - 0.5, (d - SEA[1]) / h - 0.5), time: (s, d) => read(W.time, W.n, (s - SEA[0]) / W.h, (d - SEA[1]) / W.h), much: (s, d) => read(W.much, W.n, (s - SEA[0]) / W.h, (d - SEA[1]) / W.h) };
}

// ---------- what the shaders share ----------
/** Where a place lies in the map of the bay. p: x and z of the world. */
const WHERE = `vec2 seaAt(vec2 p){ return vec2((-p.y-(${f(SEA[1])}))/${f(SEA[2])}, (p.x-${f(SEA[0])})/${f(SEA[2])}); }`;
/** How high wave number n is at p: no two are alike, and none is the same all along the beach. */
const CREST = `
  float toShore(float h){ return 8.5*(sqrt(max(h,0.)+.04)-.2); }      // as in shore.js
  float seaR(float n){ return fract(sin(n*12.9898)*43758.5453); }
  float crest(float n, vec2 p){ return (.07 + .17*seaR(n)*seaR(n+7.))*(.35 + 1.3*textureLod(uLand, p*.0061 + vec2(seaR(n+3.), seaR(n+5.)), 0.).w); }`;
/** What the ground makes of the shore, for every pixel (a piece of the shader in plain.js, whose names it uses: vW where, c the colour, sl the slope of what is small, ro how dull, gSun the sun that gets there, snd how much of it is sand): pale sand, dark where the waves get, the lines of straw and shells they have left, and under the water stones, weed and the net of light that the waves throw on the bed. */
export const SHORE = `// the lake
        if (vW.x > 1446.) { float y = vW.y - (${f(LAKE)}); vec4 S = textureLod(tSea, seaAt(vW.xz), 0.); bool in_ = abs(vW.z) < 159. && vW.x < 1759.; float much = in_ ? S.b : .8, mud = in_ ? S.a : 0., lo = log2(max(dist*.0010/sqrt(max(V.y,.10)), .0024)/.0024), n2 = gn(vW.xz*3.7), n3 = gn(vW.xz*.55+3.), up = .10 + .30*much + (m2-.5)*.07;
          vec3 dry = mix(vec3(.290,.216,.140), vec3(.525,.410,.278), clamp(textureLod(tL, vec3(u*.8, 3.), lo).a*.75 + (m1-.5)*.35 + (n3-.5)*.3 + .16, 0., 1.));
          float wet = 1.-smoothstep(up*.72, up*1.12+.03, y); { float w = vLine*smoothstep(.2,.7,vRoad+.4*(n2-.5)); dry *= (1.-.05*vRoad)*(1.-.34*w); sl *= 1.-.7*w*snd; } c = mix(c, dry*mix(vec3(1.), vec3(.42,.385,.345), wet), snd); sl *= mix(1., mix(1., .22, wet), snd); ro = mix(ro, .42, wet*snd);
          float steep = max(length(N.xz), .035), tide = max(smoothstep(.34,.06,abs(y-up*1.10-.05*(n3-.5)-.02*(n2-.5))/steep), .75*smoothstep(.30,.05,abs(y-up*1.10-.17-.09*(n3-.5)-.02*(n2-.5))/steep))*smoothstep(.30,.62,gn(vW.xz*1.9+9.)+.25*(n2-.5))*snd; if (tide > .01) { vec4 b = textureLod(tL, vec3(u*2.1, 5.), lo); c = mix(c, mix(vec3(.060,.038,.020), vec3(.200,.130,.066), b.a), tide*smoothstep(.18,.50,b.b+.3*n2)*.9); if (dist < 14.) { vec2 q = vW.xz*17., i = floor(q); float r = gh(i), e = length((q-i-.5-.5*(vec2(gh(i+7.),gh(i+13.))-.5))*vec2(1., .6+r)); c = mix(c, r > .93 ? vec3(.66,.60,.52) : vec3(.33,.22,.15), step(.86,r)*smoothstep(.26,.14,e)*(1.-smoothstep(6.,14.,dist))*tide); } }      // broken shells among the straw
          if (mud > .01) { vec3 k = mix(vec3(.030,.025,.017), vec3(.086,.068,.044), textureLod(tL, vec3(u*1.3, 0.), lo).a*.6+.4*n2); float a = mud*smoothstep(1.25,.45,y+.3*(m1-.5)); c = mix(c, k, a); ro = mix(ro, .30, a*smoothstep(.5,.05,y)); sl = mix(sl, vec2(n2-.5, gn(vW.xz*3.7+19.)-.5)*.5, a*.6); }
          if (y < .02) { float dep = max(-y, 0.); vec4 a = textureLod(tL, vec3(u*.55+.2, 0.), lo); float stony = smoothstep(.52,.74,m1*.55+n3*.45+.25*(m2-.5))*smoothstep(.12,.55,dep)*(1.-mud), weed = smoothstep(.55,.72,gn(vW.xz*.16+31.)*.6+n3*.4)*smoothstep(.7,1.5,dep)*(1.-mud); c = mix(c, mix(vec3(.050,.045,.036), vec3(.230,.200,.158), a.a)*(.7+.6*n2), stony*smoothstep(.30,.62,a.a+.35*(n2-.5))); c = mix(c, mix(vec3(.012,.020,.007), vec3(.042,.058,.018), n2), weed*smoothstep(.25,.6,n2+.3*m2));
            vec2 q = vW.xz*.29, t = vec2(.031,.017)*uT; float w = min(textureLod(tWav, q+t, 1.+dist*.05).b, textureLod(tWav, mat2(.8,.6,-.6,.8)*q*1.21-t*1.3+.4, 1.+dist*.05).b); gSun *= mix(1., .62+2.6*smoothstep(.05,.34,w), smoothstep(0.,.10,dep)*exp(-dep*.55)*(1.-mud)*smoothstep(46., 14., dist)); c *= exp(-dep*mix(vec3(.62,.13,.17), vec3(.9,1.1,1.9), mud)*1.9); } }`;
export const SHORE_PARS = `uniform sampler2D tSea, tWav; ${WHERE}`;

// ---------- the river ----------
class River {
  constructor(world, U) {
    this.U = U; const P = [], I = []; let n = 0; for (let d = -296; d <= 296; d += Math.abs(d) < HALF + 20 ? 4 : 10, n++) { const s = river(d); P.push(s - 21, world.level, -d, s + 21, world.level, -d); if (n) { const v = 2 * n; I.push(v - 2, v - 1, v, v, v - 1, v + 1); } }      // a strip along its bends, wider than its bed. Where it ends the land has risen above it
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); const m = this.mesh = new THREE.Mesh(g, this.material()); m.receiveShadow = true; m.renderOrder = 1;      // drawn before the ground: the bed under it need not be shaded
  }
  material() {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform float uT, uRain; uniform vec3 uSun, uLow, uHigh; vec3 waN;`)
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>
        vec3 waG(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f), v=6.*f*(1.-f); float a=dH(i), b=dH(i+vec2(1,0)), c=dH(i+vec2(0,1)), d=dH(i+vec2(1,1)); return vec3(mix(mix(a,b,u.x),mix(c,d,u.x),u.y), v*vec2(mix(b-a,d-c,u.y), mix(c-a,d-b,u.x))); }      // noise with its slope`)
        .replace('#include <map_fragment>', `float dist = length(vViewPosition), px = dist*.0022/max(.05, abs(cameraPosition.y-vW.y)/dist); vec2 q = vW.xz - vec2(0., 1.1)*uT;
          vec3 a = waG(q*vec2(1.5,.55)), b = waG(q*vec2(4.2,1.9) + uT*.4), c = waG(vW.xz*.045 + uT*.02); vec2 gr = a.yz*vec2(1.5,.55)*.055*(1.-smoothstep(.15,.9,px)) + b.yz*vec2(4.2,1.9)*.026*(1.-smoothstep(.05,.3,px));      // long waves and small ones on them: each fades before it is finer than a pixel
          if (uRain > .02 && dist < 18.) gr += rings(vW.xz, uT, uRain)*.42*(1.-smoothstep(6.,18.,dist)); waN = normalize(vec3(-gr.x, 1., -gr.y));
          diffuseColor.rgb = mix(vec3(.175,.118,.058), vec3(.118,.082,.041), .5*a.x+.5*c.x);`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(waN, 0.)).xyz);')
        .replace('#include <aomap_fragment>', `{ vec3 V = normalize(cameraPosition-vW), r = reflect(-V, waN); r.y = abs(r.y); float f = .02+.98*pow(1.-clamp(dot(V,waN),0.,1.), 5.), wide = smoothstep(.1,1.5,px); f = mix(f, .02+.62*pow(1.-clamp(V.y,0.,1.), 5.), wide)*.62; reflectedLight.directDiffuse *= 1.-f; reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse*(1.-f)*1.35 + mix(uLow*vec3(.60,.62,.50), uHigh*vec3(.80,.74,.62), smoothstep(.0,.55,r.y))*f;      // the river lies between trees
          float g = clamp(dot(r,uSun),0.,1.); reflectedLight.directDiffuse += directLight.color*(pow(g, mix(420., 90., wide))*mix(5., 1.6, wide) + .10*pow(g, 12.)*wide)*(.15+f); }      // the path of light under the sun`);
    }; m.customProgramCacheKey = () => 'water1'; return m;
  }
}

// ---------- the lake ----------
const VERT = `
  attribute float bed, kind; uniform sampler2D tSea, uLand; uniform float uT; uniform vec4 uAir; varying vec3 vW; varying vec3 vK; ${WHERE}${CREST}
  void main(){ vec3 P = position; vK = vec3(bed, kind, 0.);
    if (kind > .5) { P = vec3(cameraPosition.x + position.x, position.y, cameraPosition.z + position.z); }      // the mountains are so far off that they go along with whoever looks at them
    else { vec2 m = seaAt(P.xz); if (all(lessThan(abs(m-.5), vec2(.497)))) { vec4 S = textureLod(tSea, m, 0.); vK.x = S.r; float dep = -S.r, a = 0.;
        if (S.b > .02 && dep < 5.) { float ph = (uT-S.g+toShore(dep))/${f(PERIOD)}, n = floor(ph), x = ph-n, H = min(mix(crest(n+1.,P.xz), crest(n,P.xz), smoothstep(.62,.38,x))*S.b, .6*max(dep,0.)+.02), w = min(x, 1.-x)*${f(PERIOD)}; a = H*exp(-w*w*mix(.7, 3.4, smoothstep(2.,.4,dep)))*smoothstep(5., 2.5, dep); }
        P.y += a; float far = distance(cameraPosition, P); P.y = max(P.y, ${f(LAKE)} + min(S.r, .8) + .022 + .0009*far); } }
    vW = P; vK.z = -(viewMatrix*vec4(P, 1.)).z; gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.); }`;
const FRAG = `
  uniform sampler2D tSea, tWav, tSky, uLand, uSuns; uniform vec4 uAir, uDrift, uHull; uniform vec3 uSun, uSunC, uSkyC, uFogC, uGo2; uniform float uT, uRain, uFogD; uniform vec4 uLamps[3]; varying vec3 vW; varying vec3 vK; ${WHERE}${CREST}
  const float PER = ${f(PERIOD)};
  vec3 hazed(vec3 V){ float q = max(-dot(V, uSun), 0.), low = 1.-smoothstep(.06, .45, uSun.y); return uFogC + uSunC*(1.+1.5*low)*(.045*pow(q, 8.) + .10*pow(q, 64.)); }      // the haze of ground.js (K.fog_fragment there)
  vec3 sky(vec3 r, float lod){ return textureLod(tSky, vec2(atan(r.z, r.x)*.15915494, sqrt(asin(clamp(r.y, 0., 1.))*.63661977)), lod).rgb; }
  void main(){
    vec3 E = cameraPosition - vW; float D = length(E); vec3 V = E/D;
    if (vK.y > .5) { float k = vK.y-1., up = vW.y/max(vK.x, 1.), clear = exp(-uFogD*uFogD*6.5e5), h = mix(1., mix(.36+.145*k, .96, exp(-max(up,0.)*(3.1-.3*k))), clear); vec3 m = vec3(.030,.040,.050)*(uSkyC*.9 + uSunC*(.10+.35*max(dot(V.xz, uSun.xz), 0.))); gl_FragColor = vec4(mix(m, mix(sky(-V, 0.), hazed(V), clear), clamp(h, 0., 1.)), 1.);      // in the rain they are nothing but sky
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return; }
    vec2 p = vW.xz; float bed = vK.x, much = 0., mud = 0., T = 0.; { vec2 m = seaAt(p); if (all(lessThan(abs(m-.5), vec2(.497)))) { vec4 S = textureLod(tSea, m, 0.); bed = S.r; T = S.g; much = S.b; mud = S.a; } else much = -1.; }
    // the swell: one wave every few seconds. Where the water gets as shallow as the wave is high it breaks, and runs on as a white front; on the sand it runs up, stands still for a moment and runs back
    float dep = -bed, lev = 0., foam = 0., sheen = 0.; vec2 g = vec2(0.);
    if (much > .02 && dep < 4.) {
      float ph = (uT-T+toShore(dep))/PER, n = floor(ph), x = ph-n, ta = x*PER, tb = PER-ta, Ha = crest(n,p)*much, Hb = crest(n+1.,p)*much, c = sqrt(9.81*(clamp(dep, 0., 4.)+.06)), sh = smoothstep(1.9,.35,dep), lace = texture2D(tWav, p*.31+.1*vec2(sin(p.y*.7),sin(p.x*.6))).a*.55 + texture2D(tWav, p*.83+.3).a*.45, big = texture2D(tWav, p*.037+.6).a;
      float ba = smoothstep(.40,.80,Ha/max(dep,.03)), bb = smoothstep(.40,.80,Hb/max(dep,.03)), ha = min(Ha, .6*max(dep,0.)+.015), hb = min(Hb, .6*max(dep,0.)+.015), wa = mix(1.1,.62,sh), wb = mix(1.0,mix(.34,.12,bb),sh), ea = ha*exp(-ta*ta/(wa*wa)), eb = hb*exp(-tb*tb/(wb*wb)); lev = ea+eb;
      vec2 m = seaAt(p), e = vec2(1.6/${f(SEA[2])}, 0.); vec4 s1 = textureLod(tSea,m+e.yx,0.)-textureLod(tSea,m-e.yx,0.), s2 = textureLod(tSea,m+e.xy,0.)-textureLod(tSea,m-e.xy,0.); vec2 dir = vec2(s1.r, -s2.r)*4.25/sqrt(max(dep,0.)+.04) + vec2(s1.g, -s2.g); dir /= max(length(dir), 1e-3); g += dir*clamp(ea*2.*ta/(wa*wa) - eb*2.*tb/(wb*wb), -.75, .5)/c;      // dir: which way they run
      float on = smoothstep(.010,.045,Ha)*ba*sh, old = .10+.27*ta+.22*(big-.35); foam = on*exp(-ta*.55)*smoothstep(old, old+.26, lace); foam = max(foam, bb*smoothstep(.010,.045,Hb)*sh*smoothstep(.20,.05,tb)*smoothstep(.05,.40,lace+.2));
      if (bed > -.22) { float q = x/.78, R = Ha*1.25+.018, L = q < 1. ? R*4.*q*(1.-q) : 0., k = smoothstep(-.20,-.02,bed), film; lev = mix(lev, L, k); film = lev-bed; float go = smoothstep(.75,.30,q)*smoothstep(.0,.06,q), late = max(q-.5, 0.);
        foam = max(foam*mix(1., .75, k), k*step(0.,film)*go*smoothstep(.040,.004,film)*smoothstep(.05,.35,lace+.22)); foam = max(foam, k*step(.44,q)*exp(-late*2.6)*smoothstep(.034,.004,abs(bed-R*.95+.05*(lace-.4)))*smoothstep(.25+.5*late,.55+.5*late,lace));      // the white edge that runs up the sand, and the line it leaves at the highest place
        if (bed > 0.) { float R1 = crest(n-1.,p)*much*1.25+.018; vec2 gone = .39+.39*sqrt(max(vec2(0.), 1.-bed/vec2(R,R1))), since = (vec2(x,x+1.)-gone)*PER, wet2 = exp(-max(since,0.)*.75)*smoothstep(vec2(R,R1)*1.08, vec2(R,R1)*.80, vec2(bed)); sheen = film > 0. ? 1. : max(x > gone.x ? wet2.x : 0., wet2.y); sheen = max(sheen, .16*smoothstep(.34,.05,bed/max(much,.2))); } }
    } else if (much >= 0.) lev = .004;
    float film = lev-bed, wet = smoothstep(0.,.018,film); if (film <= 0. && sheen < .01) discard;
    // small waves of the wind: near by one sees each, further off only how rough they make the water
    float still = much < 0. ? 1. : mix(mix(.36, 1., much), .14, mud)*smoothstep(-.02,.5,film), gust = mix(texture2D(uLand, (p-uAir.xy)*.0125).w, texture2D(uLand, mat2(.80,.60,-.60,.80)*(p-uAir.xy)*.00173).w*.6+texture2D(uLand, mat2(.28,-.96,.96,.28)*(p-uAir.xy)*.0047).w*.4, smoothstep(60.,260.,D)), amp = still*(.42+.75*uAir.z)*mix(.45,1.55,smoothstep(.36,.70,gust))*(1.+.8*uRain); vec2 w = vec2(.83,.56);
    vec4 a = texture2D(tWav, p*.196 - w*uT*.155), b = texture2D(tWav, mat2(.80,.60,-.60,.80)*p*.0713 - vec2(.093,.021)*uT), d = texture2D(tWav, mat2(.28,-.96,.96,.28)*p*.0187 + vec2(.017,-.031)*uT); const float S1 = ${f(2 * STEEP)}, S2 = ${f(STEEP * STEEP)};
    vec2 ga = (a.xy-.5)*S1, gb = (b.xy-.5)*S1*mat2(.80,.60,-.60,.80), gd = (d.xy-.5)*S1*mat2(.28,-.96,.96,.28); ga *= 1.-smoothstep(30.,110.,D); gb *= 1.-smoothstep(60.,240.,D); gd *= 1.-smoothstep(150.,520.,D); vec3 all_ = vec3(a.b*S2-dot(ga,ga), b.b*S2-dot(gb,gb), d.b*S2-dot(gd,gd)); vec3 k = vec3(1.0,.80,.42)*amp; g += ga*k.x+gb*k.y+gd*k.z; float var = max(dot(max(all_, vec3(0.)), k*k), 0.) + .0009 + .004*uRain; g *= mix(1., .25, (1.-wet));
    if (uHull.w > .01) { vec2 o = p-uHull.xy; float r = length(o); if (r < 9.) { g += o/max(r,.1)*sin(r*3.4-uT*6.)*.10*uHull.w*exp(-r*.34); foam = max(foam, uHull.w*smoothstep(3.6,1.6,r)*smoothstep(.35,.7,a.a)*.9); } }      // the rings that she sends out herself
    vec3 N = normalize(vec3(-g.x, 1., -g.y)); float cv = max(dot(V,N), .02), sg = sqrt(var), F = .02 + .98*pow(1.-cv, 5.*exp(-2.69*sg))/(1.+22.7*pow(sg, 1.5)); vec3 r = reflect(-V, N); r.y = abs(r.y) + .5*sg*(1.-cv);
    float cloud = textureLod(uSuns, (p - uSun.xz*(vW.y/max(.2,uSun.y)) - uDrift.xy)/uDrift.z, 0.).r; vec3 sun = uSunC*cloud;
    vec3 back = sky(normalize(r), 1.2+min(sg*14., 3.6));
    // the sun in the water: how many of the small waves are turned so that they throw it into the eye
    vec3 H = normalize(V+uSun); vec2 z = -H.xz/max(H.y,.02) - g; float s2 = var + .0012, P = exp(-min(dot(z,z)/s2, 60.))/(3.14159*s2), fs = .02+.98*pow(1.-max(dot(V,H),0.), 5.), hy = H.y*H.y; float glit = fs*P/(4.*hy*hy*max(max(V.y,uSun.y), .06))*smoothstep(0.,.03,uSun.y); vec3 spec = min(sun*glit, vec3(26.))*(1.-.8*foam);
    if (uLamps[0].w > 0.) for (int i = 0; i < 3; i++) { vec3 l = uLamps[i].xyz-vW; float r2 = dot(l,l); l /= sqrt(r2); vec3 h = normalize(V+l); vec2 y = -h.xz/max(h.y,.02) - g; spec += vec3(1.,.60,.24)*uLamps[i].w*exp(-min(dot(y,y)/(s2*1.6), 60.))/(3.14159*s2)*(.02+.98*pow(1.-max(dot(V,h),0.), 5.))/(4.*max(V.y,.05))*260./(r2+60.); }      // the lamps of the fishermen
    // the water itself: light that comes back out of it. Shallow it is green from the sand, deep it is blue; the lagoon is brown
    float path = film*(1.+1./sqrt(1.-(1.-V.y*V.y)*.5653)), thick = 1.-exp(-path*mix(.13, 1.5, mud)); vec3 deep = mix(vec3(.020,.128,.110), vec3(.0040,.028,.058), 1.-exp(-max(film,0.)*.115)); deep = mix(deep, vec3(.040,.036,.018), mud); vec3 in_ = uSkyC*.85 + sun*max(uSun.y,0.)*.9;
    vec3 col = deep*in_*.31831*thick*(1.-F) + back*F + spec; float al = 1.-(1.-thick)*(1.-F); vec3 white = vec3(.80,.82,.83)*(uSkyC*.8 + sun*(.24+.7*max(uSun.y,0.)))*.31831;
    foam = clamp(foam, 0., 1.)*step(D, 900.); col = mix(col, white*(.8+.4*a.a), foam); al = mix(al, 1., foam*.94);
    if (wet < 1.) { float Fw = F*.72*sheen; vec3 c0 = back*Fw + spec*sheen*.5; float a0 = Fw + .34*sheen; col = mix(c0, col, wet); al = mix(a0, al, wet); }      // sand that a wave has just left shines for a moment
    float hz = 1.-exp(-uFogD*uFogD*vK.z*vK.z); col = mix(col, hazed(V)*al, hz); gl_FragColor = vec4(min(col, vec3(8.)), al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Water {
  /** U: the uniforms of the ground (uT, uRain, uSun). They get two more from here, tSea and tWav, for SHORE. */
  constructor(world, U, renderer) {
    this.w = world; this.r = renderer; this.group = new THREE.Group(); this.river = new River(world, this.RU = { uT: U.uT, uRain: U.uRain, uSun: U.uSun, uLow: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() } }); this.group.add(this.river.mesh); this.sea = chart(world); U.tSea = { value: this.sea.map }; U.tWav = { value: ripples() }; const C = () => ({ value: new THREE.Color() });
    this.U = { tSea: U.tSea, tWav: U.tWav, tSky: { value: null }, uLand: { value: null }, uSuns: { value: SUNS }, uDrift: { value: DRIFT }, uAir: { value: new THREE.Vector4(0, 0, 0.3, 0) }, uT: U.uT, uRain: U.uRain, uSun: U.uSun, uSunC: C(), uSkyC: C(), uFogC: C(), uFogD: { value: 0.0005 }, uHull: { value: new THREE.Vector4(1e6, 0, 0, 0) }, uLamps: { value: BOATS.filter((b) => b[5] === 2).map(([s, d]) => new THREE.Vector4(s, LAKE + 1.5, -d, 0)) } }; this.near = false; this.was = {}; this.build(); world.surf = (ear) => this.hear(ear);
  }
  /** The squares: a tree of them, fine where water and sand meet, coarse far out. Where a small one lies beside a large one the large one is cut into a fan that has the same corners, so nothing gapes. In front of them in the list are the mountains, for the far away see nothing else of all this. */
  build() {
    const P = [], B = [], K = [], I = [], sea = this.sea, inMap = (s, d) => s > SEA[0] + 2 && s < SEA[0] + SEA[2] - 2 && Math.abs(d) < SEA[2] / 2 - 2, bed = (x, z) => (inMap(x, -z) ? sea.bed(x, -z) : clamp(this.w.height(x, z) - LAKE, -60, 60)), vert = (x, y, z, b, k) => { P.push(x, y, z); B.push(b); K.push(k); return B.length - 1; };
    { const R = rng(77), n = 220, ph = Array.from({ length: 40 }, () => R() * TAU), ridge = (a, l) => { let v = 0, q = 0.5; for (let o = 0; o < 6; o++) { const k = [3.1, 7.3, 15.7, 34, 71, 143][o]; v += q * (1 - Math.abs(Math.sin(a * k / 2 + ph[(o * 3 + l * 7) % 40] + 0.5 * Math.sin(a * k * 0.7 + ph[(o + l * 5) % 40])))); q *= 0.5; } return v; }, FAR = 5500; for (let l = 0; l < 4; l++) { const v0 = B.length, r = FAR + 140 * (l - 1.5); for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 3.7, low = 1 - 0.50 * Math.exp(-(((a - 0.04) / 0.34) ** 2)), top = r * Math.tan((1.15 + 0.95 * l) * (0.40 + 1.05 * ridge(a, l)) * low * smooth(1.85, 1.45, Math.abs(a)) / 57.3 * lerp(0.8, 1.25, smooth(-0.6, 1.0, -a))), x = Math.cos(a) * r, z = Math.sin(a) * r; vert(x, LAKE - 30, z, top, 1 + l); vert(x, LAKE + top, z, top, 1 + l); if (i) { const k = v0 + 2 * i; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } } } this.hills = I.length; }      // a: 0 straight across the lake, to the left the higher
    const S = 1.6, N = 4096, X0 = 1420, Z0 = -N * S / 2, leaf = new Map(), key = (i, j) => i * 65536 + j, look = (i, j, q) => { let lo = 1e9, hi = -1e9; const m = q > 8 ? 6 : 3; for (let a = 0; a <= m; a++) for (let b = 0; b <= m; b++) { const v = bed(X0 + (i + q * a / m) * S, Z0 + (j + q * b / m) * S); if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
    const split = (i, j, q) => { const size = q * S, x = X0 + (i + q / 2) * S, z = Z0 + (j + q / 2) * S, off = Math.hypot(Math.max(0, Math.abs(x - 1610) - 150), Math.max(0, Math.abs(z) - 90)), [lo, hi] = look(i, j, q); if (lo > 0.6 && q <= 64) return; const fine = off < 40 + size && lo < 0.55 && hi > -1.2, coast = lo < 0.6 && hi > -4, big = q > 1 && ((fine) || (coast && size > 7 + 0.07 * off) || size > 40 + 0.32 * off); if (big) { const h = q / 2; for (const [a, b] of [[0, 0], [h, 0], [0, h], [h, h]]) split(i + a, j + b, h); } else if (lo <= 0.6) leaf.set(key(i, j), [i, j, q]); }; split(0, 0, N);
    const id = new Map(), at = (i, j) => { const k = key(i, j); let v = id.get(k); if (v === undefined) { const x = X0 + i * S, z = Z0 + j * S; id.set(k, v = vert(x, LAKE, z, bed(x, z), 0)); } return v; }, used = new Set(); for (const [i, j, q] of leaf.values()) for (const [a, b] of [[0, 0], [q, 0], [0, q], [q, q]]) used.add(key(i + a, j + b));
    const side = (i, j, di, dj, q) => { const L = []; for (let t = 1; t < q; t++) if (used.has(key(i + di * t, j + dj * t))) L.push(at(i + di * t, j + dj * t)); return L; }; for (const [i, j, q] of leaf.values()) { const a = at(i, j), b = at(i + q, j), c = at(i + q, j + q), d = at(i, j + q); const ring = q === 1 ? [a, d, c, b] : [a, ...side(i, j, 0, 1, q), d, ...side(i, j + q, 1, 0, q), c, ...side(i + q, j + q, 0, -1, q), b, ...side(i + q, j, -1, 0, q)]; if (ring.length === 4) I.push(a, d, b, b, d, c); else { const x = X0 + (i + q / 2) * S, z = Z0 + (j + q / 2) * S, m = vert(x, LAKE, z, bed(x, z), 0); ring.forEach((v, k) => I.push(m, v, ring[(k + 1) % ring.length])); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('bed', new THREE.Float32BufferAttribute(B, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); this.count = I.length;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, depthWrite: true })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; this.group.add(m);      // after the ground (5, 6), before the sky (8)
  }
  /** The wind, as the grass feels it: the same gusts run over grass and water. */
  wind(G) { this.U.uLand.value = G.uLand.value; this.U.uAir = this.mesh.material.uniforms.uAir = G.uAir; }
  /** From where one looks: behind the hills there is no lake, only the mountains beyond it. */
  see(eye) { const near = eye.x > 1150 || eye.y > 24; if (near !== this.near || !this.set) { this.set = true; this.near = near; this.g.setDrawRange(0, near ? this.count : this.hills); } if (eye.x > 1440) this.wash(); }
  /** What one hears of the waves: the nearest piece of the shore (how loud, on which side, how high its waves are, and how long ago the last one got there) and the roar of the open beach further off. */
  hear(ear) {
    const s = ear.x, d = -ear.z; if (s < 1230) return undefined; const q = inland(s, d), e = 1.5, a = inland(s + e, d) - inland(s - e, d), b = inland(s, d + e) - inland(s, d - e), l = Math.hypot(a, b) || 1, x = -q * a / l, y = -q * b / l, r = Math.abs(q), near = Math.abs(d + y) < 158 && s + x > SEA[0] && s + x < SEA[0] + SEA[2] - 1, side = (u, v) => clamp((u * ear.rx - v * ear.rz) / Math.max(3, Math.hypot(u, v)), -1, 1) * 0.85, [os, od] = [[1746, 66], [1748, 34], [1749, 2], [1746, -28], [1735, -56]].reduce((m, p) => (Math.hypot(p[0] - s, p[1] - d) < Math.hypot(m[0] - s, m[1] - d) ? p : m)), far = Math.hypot(os - s, od - d);
    return { g: 1 / (1 + (r / 8) ** 2), pan: side(x, y), big: near ? Math.max(0.1, this.sea.much(s + x, d + y)) : 0.7, beat: (((near ? this.U.uT.value - this.sea.time(s + x, d + y) : this.U.uT.value) / PERIOD) % 1 + 1) % 1, roar: 1 / (1 + (far / 34) ** 1.5), rpan: side(os - s, od - d) };
  }
  /** The waves smooth the sand they run over: tracks go within a few of them. A handful of the rows that wheels have touched are looked at in every picture, and of these only the squares that lie under water just now. */
  wash() {
    const w = this.w, T = this.U.uT.value, L = this.rows ||= { list: [], i: 0, n: 0, at: new Map() }; if (w.trod.size !== L.n) { L.n = w.trod.size; L.list = [...w.trod].filter((r) => r * DS > 1482); } if (!L.list.length) return; const { h, h0, soft, soft0, tread } = w;
    for (let c = 0; c < Math.min(5, L.list.length); c++) { const r = L.list[L.i = (L.i + 1) % L.list.length], s = r * DS, a = 1 - Math.exp(-Math.min(2, T - (L.at.get(r) ?? T)) / 1.6); L.at.set(r, T); if (a <= 0) continue; let any = false; for (let j = 0, k = r * ND; j < ND; j++, k++) { const e = h[k] - h0[k]; if (e < 0.0012 && e > -0.0012 && tread[k] < 0.01) continue; const b = h0[k] - LAKE; if (b > 0.33 || b < -1) continue; const d = j * DD - HALF, m = Math.max(0, this.sea.much(s, d)), q = ((T - this.sea.time(s, d) + toShore(-b)) / PERIOD % 1 + 1) % 1 / 0.78; if (b > 0 && (q > 1 || b > (0.24 * m + 0.018) * 4 * q * (1 - q))) continue; h[k] -= e * a; soft[k] += (soft0[k] - soft[k]) * a; tread[k] *= 1 - a; any = true; } if (any) w.rows.add(r); }
  }
  /** The hour's light and sky in the water: D is the record of the hour, heaven the sky (clouds.js). The sky is painted small, all the way round, whenever it has changed: that is what the water mirrors. */
  draw(D, heaven) {
    const u = this.U, g = heaven.u.uGrey.value; u.uSunC.value.setRGB(...D.sun).multiplyScalar(D.I * SUNLIT); u.uSkyC.value.setRGB(...D.sky).multiplyScalar(D.A * 2.5); u.uFogC.value.setRGB(...D.fog); u.uFogD.value = D.d; for (const l of u.uLamps.value) l.w = D.dark ? 1 : 0;
    { const s = this.RU.uSun.value, l = Math.hypot(s.x, s.z) || 1, at = (up) => { const c = heaven.clear([-s.x / l * Math.sqrt(1 - up * up), up, -s.z / l * Math.sqrt(1 - up * up)], heaven.u.uTrue.value.toArray(), 1); return c.map((v, i) => (v + [0.0085, 0.0135, 0.0290][i] * (D.high < 0 ? 1 : 0.25)) * (1 - g) + D.sky[i] * D.A * 0.9 * g); }; this.RU.uLow.value.setRGB(...at(0.10).map((v, i) => 0.35 * v + 0.65 * D.fog[i])); this.RU.uHigh.value.setRGB(...at(0.75)); }
    const w = this.was; if (this.pic && !this.near) return; if (!this.pic || !(Math.abs(w.high - D.high) < 0.06 && Math.abs(w.g - g) < 0.015 && Math.abs(w.A - D.A) < 0.01)) { Object.assign(w, { high: D.high, g, A: D.A, more: 2 }); this.paint(heaven); } else if (w.more > 0) { w.more--; this.paint(heaven); }      // more: some of the sky's own colours are set only after this (weather() in main.js), so it is painted once more
  }
  paint(heaven) {
    if (!this.pic) { this.pic = new THREE.WebGLRenderTarget(256, 64, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.pic.texture.wrapS = THREE.RepeatWrapping; this.U.tSky.value = this.pic.texture; const q = heaven.mesh.material; this.easel = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 96, 24), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...q.uniforms, uDisc: { value: new THREE.Color(0, 0, 0) } }, vertexShader: 'varying vec3 v; void main(){ float a = uv.x*6.2831853, e = uv.y*uv.y*1.5707963; v = vec3(cos(e)*cos(a), sin(e), cos(e)*sin(a)); gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: q.fragmentShader })); m.frustumCulled = false; this.easel.add(m); this.lens = new THREE.Camera(); }
    const r = this.r, old = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.pic); r.render(this.easel, this.lens); r.setRenderTarget(old); r.shadowMap.autoUpdate = auto;
  }
  /** The graphics card has lost its pictures. */
  again() { this.pic?.dispose(); this.pic = null; this.was = {}; }
}
