/* The Pacific at the end of the road of 1994: one sheet from the sand to the horizon. Where the land is and how high the water stands is in coast.js; for the physics the sea is flat, what is told here is only what one sees of it.
 * It is a child of the lake of Burundi (road/water.js), with another temper: long swell from the open sea that gets steep over the shelf, breaks half a metre high some fifty metres out, runs in as a row of white fronts, up the sand and back. When a wave gets to a place is written down in every corner of the sheet (how), so nothing has to be looked up for it: the shore is straight, the lake's was not.
 * The sun goes down straight ahead: its path on the water, the wet sand that mirrors the sky, and light that comes through the thin crest of a wave just before it falls.
 *   const o = new Ocean({ renderer, U }); for (const _ of o.raise()) ...; scene.add(o.mesh); o.draw(D, heaven); o.wake(truck, dt)      // U: the uniforms of the ground (uT, uSun, uRain, tN) */
import * as THREE from 'three'; import { clamp, lerp, smooth, noise, rng } from './world.js'; import { SUNLIT } from './ground.js'; import { SUNS, DRIFT } from './jungle.js'; import { Water, STEEP } from './road/water.js'; import { HOLD, HOLD_PARS, HOLDS } from './splash.js'; import { SEA, SHORE, SHELF, BED, own, back, wander, land } from './coast.js';
const f = (v) => v.toFixed(5), TAU = 2 * Math.PI, { sqrt, hypot, abs } = Math, W0 = back(0), OUT = (() => { const [x, z] = back(1); return [x - W0[0], z - W0[1]]; })(), SIDE = (() => { const [x, z] = back(0, 1); return [x - W0[0], z - W0[1]]; })();      // OUT: the way out to sea, SIDE: to the left of it, both in x and z
export const PERIOD = 4.4;                                                  // s from one wave to the next: as in voices/surf.js, so what one hears is what one sees. (On a real day there it is ten to fourteen: ASSUMED, for one stands here for a minute and not for an afternoon)
/** How long a wave still needs from s metres before the shore: it is as fast as the water is deep. */
const ARRIVE = (() => { const L = [0]; let t = 0; for (let i = 1; i < 1200; i++) { const s = i * 0.5, dep = s < SHELF ? s / BED : SHELF / BED + (s - SHELF) / 18; t += 0.5 / sqrt(9.81 * (Math.min(dep, 12) + 0.07)); L.push(t); } return (s) => { if (s <= 0) return 0; const u = Math.min(s / 0.5, 1198.99), i = u | 0; return lerp(L[i], L[i + 1], u - i) + Math.max(0, s - 599) / 10.8; }; })();
const SHARED = `
  uniform sampler2D tN; float gn(vec2 p){ vec2 i=floor(p), f=p-i; return textureLod(tN, (i+.5+f*f*(3.-2.*f))/256., 0.).r; }
  const float PER = ${f(PERIOD)}; const vec2 OUT_ = vec2(${f(OUT[0])}, ${f(OUT[1])}), SIDE_ = vec2(${f(SIDE[0])}, ${f(SIDE[1])});
  float seaR(float n){ return fract(sin(n*12.9898)*43758.5453); }
  /** How high wave number n is at p, m over the still sea: no two are alike, and none is the same all along the beach. */
  float crest(float n, vec2 p){ return (.42 + .80*sqrt(seaR(n)*seaR(n+7.)))*(.45 + 1.1*gn(vec2(dot(p, SIDE_)*.034+seaR(n+3.)*97., n*1.7))); }
  /** The highest a wave can be where it is so deep: over the shelf two fifths of that, before it more. The large ones break out there, and what is left of them runs in. */
  float most(float dep){ return (.40+.38*smoothstep(.80,1.35,dep))*max(dep,0.)+.015; }`;
const VERT = `
  attribute vec3 how; uniform float uT; varying vec3 vW; varying vec4 vK; ${SHARED}
  void main(){ vec3 P = position; vK = vec4(how, 0.); float dep = -how.x, a = 0., far = distance(cameraPosition, P);
    if (dep < 5. && how.z > .02 && far < 1100.) { float ph = (uT+how.y)/PER, n = floor(ph), x = ph-n, H = min(mix(crest(n+1.,P.xz), crest(n,P.xz), smoothstep(.62,.38,x))*how.z, most(dep))*smoothstep(.0,.30,dep), w = min(x, 1.-x)*PER, on = x > .5 ? mix(1.1, 4.6, smoothstep(2.4,.9,dep)) : mix(.7, 1.7, smoothstep(2.4,.6,dep)); a = H*exp(-w*w*on)*smoothstep(5., 2.2, dep)*smoothstep(1100., 380., far); }
    P.y += a; P.y = max(P.y, ${f(SEA)} + min(how.x, .9) + .035 + .0007*far); vW = P; vec4 q = viewMatrix*vec4(P, 1.); vK.w = -q.z; gl_Position = projectionMatrix*q; }`;
const FRAG = `
  uniform sampler2D tWav, tSky, uSuns; uniform vec4 uAir, uDrift, uHull; uniform vec3 uSun, uSunC, uSkyC, uFogC; uniform float uT, uRain, uFogD, uOwn; varying vec3 vW; varying vec4 vK; ${SHARED}${HOLD_PARS}
  vec3 hazed(vec3 V){ float q = max(-dot(V, uSun), 0.), low = 1.-smoothstep(.06, .45, uSun.y); return uFogC + uSunC*(1.+1.5*low)*(.045*pow(q, 8.) + .10*pow(q, 64.)); }      // the haze of ground.js (K.fog_fragment there)
  vec3 sky(vec3 r, float lod){ return textureLod(tSky, vec2(atan(r.z, r.x)*.15915494, sqrt(asin(clamp(r.y, 0., 1.))*.63661977)), lod).rgb; }
  /** The froth at p, 1 on the walls between the bubbles, 0 in the holes: three sizes of them, pulled out of shape, so that no hole is like the next. */
  float froth(vec2 p, float D){ vec2 w = p + (vec2(gn(p*.83), gn(p*.83+31.))-.5)*.80 + (vec2(gn(p*2.9+7.), gn(p*2.9+43.))-.5)*.26; return textureLod(tWav, w*.31, max(0., log2(D*.19))).a*.40 + textureLod(tWav, w*.83+.3, max(0., log2(D*.5))).a*.35 + textureLod(tWav, w.yx*2.1+.6, max(0., log2(D*1.3))).a*.25 + (gn(p*.41+3.)-.5)*.50; }
  void main(){ ${HOLDS}
    vec3 E = cameraPosition - vW; float D = length(E); vec3 V = E/D; vec2 p = vW.xz; float bed = vK.x, much = vK.z, dep = -bed, lev = 0., foam = 0., sheen = 0., glow = 0.; vec2 g = vec2(0.);
    // the swell: where the water gets as shallow as the wave is high it breaks, and runs on as a white front; on the sand it runs up, stands still for a moment and runs back
    if (dep < 5.) {
      float ph = (uT+vK.y)/PER, n = floor(ph), x = ph-n, ta = x*PER, tb = PER-ta, Ha = crest(n,p)*much, Hb = crest(n+1.,p)*much, c = sqrt(9.81*(clamp(dep, 0., 4.)+.07)), sh = smoothstep(2.6,1.1,dep), lace = froth(p, D), big = gn(p*.23+.6);
      float ba = smoothstep(.40,.72,Ha/max(dep,.03)), bb = smoothstep(.40,.72,Hb/max(dep,.03)), lim = most(dep), ha = min(Ha, lim), hb = min(Hb, lim), wa = mix(1.15,.76,sh), wb = mix(1.0,mix(.44,.17,bb),sh), ea = ha*exp(-ta*ta/(wa*wa)), eb = hb*exp(-tb*tb/(wb*wb)); lev = ea+eb;
      g += -OUT_*clamp(ea*2.*ta/(wa*wa) - eb*2.*tb/(wb*wb), -.85, .5)/c;
      float on = smoothstep(.03,.12,Ha)*ba*sh, old = .06+.24*ta+.30*(big-.35); foam = on*exp(-ta*.36)*smoothstep(old, old+.30, lace+.10); foam = max(foam, bb*smoothstep(.03,.12,Hb)*sh*smoothstep(.55,.12,tb)*smoothstep(.0,.30,lace+.22)); glow = smoothstep(.16,.62,lev)*smoothstep(4.,1.2,dep)*(1.-.75*bb);      // glow: how thin the water is there that the sun shines through
      if (bed > -.30) { float q = x/.78, R = min(Ha*.42,.42)*.80+.03, L = q < 1. ? R*4.*q*(1.-q) : 0., k = smoothstep(-.28,-.03,bed), film; lev = mix(lev, L, k); film = lev-bed; float go = smoothstep(.75,.30,q)*smoothstep(.0,.06,q), late = max(q-.5, 0.);
        foam = max(foam*mix(1., .75, k), k*step(0.,film)*go*smoothstep(.060,.004,film)*smoothstep(.05,.35,lace+.22)); foam = max(foam, k*step(.44,q)*exp(-late*2.6)*smoothstep(.040,.004,abs(bed-R*.95+.05*(lace-.4)))*smoothstep(.25+.5*late,.55+.5*late,lace));      // the white edge that runs up the sand, and the line it leaves at the highest place
        if (bed > 0.) { float R1 = min(crest(n-1.,p)*much*.42,.42)*.80+.03; vec2 gone = .39+.39*sqrt(max(vec2(0.), 1.-bed/vec2(R,R1))), since = (vec2(x,x+1.)-gone)*PER, wet2 = exp(-max(since,0.)*.34)*smoothstep(vec2(R,R1)*1.08, vec2(R,R1)*.80, vec2(bed)); sheen = film > 0. ? 1. : max(x > gone.x ? wet2.x : 0., wet2.y); } }
      float far_ = smoothstep(380., 1100., D); if (far_ > 0.) { foam = mix(foam, .40*smoothstep(2.0, .7, dep)*smoothstep(-.10, .06, dep), far_); lev = mix(lev, .05, far_); sheen = mix(sheen, .5*smoothstep(.40, .0, bed), far_); glow *= 1.-far_; g *= 1.-far_; }      // far along the beach a wave is narrower than a dot of the screen, and one saw a comb of them on the horizon: there the surf is a pale line, as bright as it is on the whole
    } else lev = .004;
    float film = lev-bed, wet = smoothstep(0.,.018,film); if (film <= 0. && sheen < .01) discard;
    // the swell further out, seen as long bands of light, and the small waves of the wind: near by one sees each, further off only how rough they make the water
    { float s_ = dot(p, OUT_), t_ = dot(p, SIDE_), k = smoothstep(1.2, 4., dep)*(1.-smoothstep(700., 2600., D)); vec2 w1 = OUT_*.98+SIDE_*.17, w2 = OUT_*.86-SIDE_*.50; g += k*(w1*.055*cos(dot(p,w1)*.117+uT*.92+2.*gn(vec2(t_*.006,.5))) + w2*.034*cos(dot(p,w2)*.171+uT*1.24+2.*gn(vec2(s_*.006,3.5)))); }
    float still = smoothstep(-.02,.6,film), gust = gn((p-uAir.xy)*.016)*.6+gn((p-uAir.xy)*.0053+9.)*.4, amp = still*(.50+.70*uAir.z)*mix(.55,1.45,smoothstep(.30,.72,gust));
    vec4 a = texture2D(tWav, p*.196 + OUT_*uT*.120), b = texture2D(tWav, mat2(.80,.60,-.60,.80)*p*.0713 - vec2(.093,.021)*uT), d = texture2D(tWav, mat2(.28,-.96,.96,.28)*p*.0187 + vec2(.017,-.031)*uT); const float S1 = ${f(2 * STEEP)}, S2 = ${f(STEEP * STEEP)};
    vec2 ga = (a.xy-.5)*S1, gb = (b.xy-.5)*S1*mat2(.80,.60,-.60,.80), gd = (d.xy-.5)*S1*mat2(.28,-.96,.96,.28); ga *= 1.-smoothstep(30.,110.,D); gb *= 1.-smoothstep(60.,240.,D); gd *= 1.-smoothstep(150.,520.,D); vec3 all_ = vec3(a.b*S2-dot(ga,ga), b.b*S2-dot(gb,gb), d.b*S2-dot(gd,gd)); vec3 k = vec3(1.0,.85,.60)*amp; g += ga*k.x+gb*k.y+gd*k.z; float var = max(dot(max(all_, vec3(0.)), k*k), 0.) + .0009 + .0016*smoothstep(700., 2600., D);
    if (D < 24.) { float q = amp*.62*smoothstep(24.,9.,D); vec4 e = textureLod(tWav, mat2(.60,.80,-.80,.60)*p*.71 - vec2(.17,.29)*uT, max(0., log2(D*.47))); vec2 ge = (e.xy-.5)*S1; g += ge*mat2(.60,.80,-.80,.60)*q; var += max(e.b*S2-dot(ge,ge), 0.)*q*q; } g *= mix(1., .25, (1.-wet));
    if (uHull.w > .01) { vec2 o = p-uHull.xy, F = vec2(sin(uHull.z), cos(uHull.z)), S = vec2(F.y,-F.x); float q = 2.4-dot(o,F), y = dot(o,S), s = abs(y), e = s-.80-.36*q; if (q > -.4 && q < 26. && s < 10.) { float lo = max(0., log2(D*.14)), fine_ = textureLod(tWav, p*.55, lo).a*.6 + textureLod(tWav, p*1.23+.4, lo+1.).a*.4 + .45*(a.a-.42), arm = exp(-e*e*7./(1.+.45*q))*smoothstep(-.4,.5,q)*exp(-q*.15), tail = smoothstep(1.55+.12*q,.35,s)*smoothstep(3.0,4.8,q)*exp(-(q-4.)*.13); g += S*sign(y)*(-e)*arm*1.1*uHull.w; foam = max(foam, uHull.w*max(arm*smoothstep(.16,.54,fine_), tail*smoothstep(.12,.58,fine_))); } }      // her bow wave, which falls away to both sides, and the stirred water behind her
    vec3 N = normalize(vec3(-g.x, 1., -g.y)); float cv = max(dot(V,N), .02), sg = sqrt(var), F = .02 + .98*pow(1.-cv, 5.*exp(-2.69*sg))/(1.+22.7*pow(sg, 1.5)); vec3 r = reflect(-V, N); r.y = abs(r.y) + .5*sg*(1.-cv);
    float cloud = mix(textureLod(uSuns, (p - uSun.xz*(vW.y/max(.2,uSun.y)) - uDrift.xy)/uDrift.z, 0.).r, 1., uDrift.w); vec3 sun = uSunC*cloud, back = sky(normalize(r), 1.2+min(sg*14., 3.6));
    // the sun in the water: how many of the small waves are turned so that they throw it into the eye
    vec3 H = normalize(V+uSun); vec2 z = -H.xz/max(H.y,.02) - g; float s2 = var + .0012, P = exp(-min(dot(z,z)/s2, 60.))/(3.14159*s2), fs = .02+.98*pow(1.-max(dot(V,H),0.), 5.), hy = H.y*H.y; float glit = fs*P/(4.*hy*hy*max(max(V.y,uSun.y), .06))*smoothstep(0.,.03,uSun.y); vec3 spec = min(sun*glit*uOwn, vec3(26.))*(1.-.8*foam);
    // the water itself: light that comes back out of it. Over the sand it is green, further out the cold blue-green of that sea
    float path = film*(1.+1./sqrt(1.-(1.-V.y*V.y)*.5653)), thick = 1.-exp(-path*.42); vec3 deep = mix(vec3(.046,.118,.098), vec3(.0060,.034,.052), 1.-exp(-max(film,0.)*.30)), in_ = uSkyC*.85 + sun*max(uSun.y,0.)*.9;
    vec3 col = deep*in_*.31831*thick*(1.-F) + back*F + spec; float al = 1.-(1.-thick)*(1.-F); { float q = pow(max(-dot(V, normalize(uSun+vec3(0.,.10,0.))), 0.), 5.); vec3 th = vec3(.095,.200,.120)*sun*glow*q*.75*(1.-foam); col += th; al = min(1., al+.35*glow*q); }      // th: the crest, lit from behind
    vec3 white = vec3(.80,.82,.83)*(uSkyC*.8 + sun*(.24+.7*max(uSun.y,0.)))*.31831; foam = clamp(foam, 0., 1.); col = mix(col, white*(.8+.4*a.a), foam); al = mix(al, 1., foam*.94);
    if (wet < 1.) { float Fw = F*.80*sheen; vec3 c0 = back*Fw + spec*sheen*.5; float a0 = Fw + .30*sheen; col = mix(c0, col, wet); al = mix(a0, al, wet); }      // sand that a wave has just left shines for a moment
    float hz = 1.-exp(-uFogD*uFogD*vK.w*vK.w); al = mix(al, 1., smoothstep(.97, .999, hz)); col = mix(col, hazed(V)*al, hz); gl_FragColor = vec4(min(col, vec3(8.)), al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Ocean {
  constructor({ renderer, U }) {
    this.r = renderer; this.was = {}; this.near = true; const C = () => ({ value: new THREE.Color() });
    this.U = { tWav: { value: null }, tSky: { value: null }, tN: U.tN, uSuns: { value: SUNS }, uDrift: { value: DRIFT }, uAir: { value: new THREE.Vector4(0, 0, 0.35, 0) }, uT: U.uT, uRain: U.uRain, uSun: U.uSun, uSunC: C(), uSkyC: C(), uFogC: C(), uOwn: { value: 1 }, uFogD: { value: 0.0006 }, uHull: { value: new THREE.Vector4(1e6, 0, 0, 0) }, ...HOLD };
    const m = this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, depthWrite: true })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; m.name = 'ocean';      // after the ground, before the sky
  }
  /** Everything, a piece at a time. ground(a, b): how high the land stands further off than coast.js knows it (coastland.js). */
  *raise(ground = land) { yield* this.ripples(); yield* this.build(ground); }
  /** The picture of small waves and of froth: ripples() of road/water.js, in pieces, for that takes a twelfth of a second at a stretch. */
  *ripples(n = 256) {
    const S = new Float32Array(n * n * 2), R = rng(1857), sin = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 4096 * TAU)), D = new Uint8Array(n * n * 4); for (let q = 0; q < 64; q++) { const l = 1.4 * 1.052 ** q, a = 0.45 + (R() - 0.5) * 2.3, kx = Math.round(l * Math.cos(a)), ky = Math.round(l * Math.sin(a)); if (!kx && !ky) continue; const s = 0.028 * (l < 4 ? l / 4 : 1) * (l > 22 ? 22 / l : 1), l1 = hypot(kx, ky), sx = s * kx / l1, sy = s * ky / l1, w = R() * 4096 | 0; for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 2) { const v = sin[((kx * x + ky * y) * (4096 / n) + w) & 4095]; S[k] += sx * v; S[k + 1] += sy * v; } if (q % 6 === 5) yield; }
    const O = [[9, 3], [23, 5]].map(([m, seed]) => { const Q = rng(seed); return { m, P: Array.from({ length: m * m }, () => [Q(), Q()]), A: new Float32Array(n * n) }; }); for (const { m, P, A } of O) for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const u = x / n * m, v = y / n * m, i = u | 0, j = v | 0; let a = 9, b = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const c = P[((j + q + m) % m) * m + (i + p + m) % m], e = hypot(i + p + c[0] - u, j + q + c[1] - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; } A[y * n + x] = b - a; } if (y % 32 === 31) yield; }
    for (let i = 0; i < n * n; i++) { const x = S[2 * i], y = S[2 * i + 1]; D[4 * i] = 127.5 + 127.5 * clamp(x / STEEP, -1, 1); D[4 * i + 1] = 127.5 + 127.5 * clamp(y / STEEP, -1, 1); D[4 * i + 2] = 255 * clamp((x * x + y * y) / (STEEP * STEEP), 0, 1); D[4 * i + 3] = 255 * clamp(0.62 * smooth(0.34, 0.02, O[0].A[i]) + 0.55 * smooth(0.42, 0.04, O[1].A[i]), 0, 1); }
    const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; this.U.tWav.value = t; yield;
  }
  /** The squares: 1.2 m from wave to wave where they break, wider along them, and wider and wider out to the horizon. */
  *build(ground) {
    const A = [], B = [0]; for (let s = -15, st = 1.2; s < 9000; s += st) { A.push(s); if (s > 84) st *= 1.26; } A.push(9000); { let b = 0, st = 2.4; while (b < 9000) { b += st; if (b > 84) st *= 1.30; B.push(Math.min(b, 9000)); } } const L = [...B.slice(1).map((v) => -v).reverse(), ...B].map((v) => v + 8), n = L.length, r = A.length, P = new Float32Array(3 * r * n), K = new Float32Array(3 * r * n), I = new Uint32Array(6 * (r - 1) * (n - 1)); let q = 0, k = 0;
    for (let i = 0; i < r; i++) { const s = A[i], t = ARRIVE(s), in_ = smooth(-6, 14, s); for (let j = 0; j < n; j++, k += 3) { const b = L[j], a = SHORE + s + wander(b); P[k] = W0[0] + a * OUT[0] + b * SIDE[0]; P[k + 1] = SEA; P[k + 2] = W0[1] + a * OUT[1] + b * SIDE[1]; K[k] = s < 300 ? clamp(ground(a, b) - SEA, -14, 6) : -14; K[k + 1] = t + (1.5 * noise(b / 74, s / 160 + 3) + 0.5 * noise(b / 23, s / 60 + 9)) * in_ * smooth(620, 200, abs(b - 8)); K[k + 2] = 1 + 0.25 * noise(b / 90, 5.5); if (i && j) { const v = i * n + j; I[q++] = v - n - 1; I[q++] = v - n; I[q++] = v - 1; I[q++] = v - 1; I[q++] = v - n; I[q++] = v; } } if (i % 5 === 4) yield; }
    const g = this.mesh.geometry; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('how', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.count = I.length / 3; yield;
  }
  /** Where a truck drives through it: her bow wave and the stirred water behind her. */
  wake(T, dt) { const q = this.U.uHull.value, x = T.p[0], z = T.p[2], v = dt > 0 ? hypot(x - q.x, z - q.y) / dt : 0, deep = clamp((SEA - land(...own(x, z))) * 4, 0, 1), to = v < 60 ? deep * smooth(0.6, 6, v) : 0; q.w += (to - q.w) * Math.min(1, dt * (to > q.w ? 12 : 1.6)); if (q.w < 0.005) q.w = 0; q.x = x; q.y = z; q.z = Math.atan2(T.R[2], T.R[8]); }
  /** The hour's light and sky in the water: D is the record of the hour, heaven the sky (clouds.js). That is painted small and all the way round whenever it has changed. */
  draw(D, heaven, dt) {
    const u = this.U, g = heaven.u.uGrey.value, w = this.was, A = u.uAir.value; u.uSunC.value.setRGB(...D.sun).multiplyScalar(D.I * SUNLIT); u.uSkyC.value.setRGB(...D.sky).multiplyScalar(D.A * 2.5); u.uFogC.value.setRGB(...D.fog); u.uFogD.value = D.d; u.uOwn.value = D.beam ?? 1; A.z = 0.30 + 0.35 * (D.gust || 0); A.x -= dt * 5.5 * A.z * OUT[0]; A.y -= dt * 5.5 * A.z * OUT[1];      // the wind comes in from the sea
    if (!this.pic || !(abs(w.high - D.high) < 0.06 && abs(w.g - g) < 0.015 && abs(w.A - D.A) < 0.01)) { Object.assign(w, { high: D.high, g, A: D.A, more: 2 }); this.paint(heaven); } else if (w.more > 0) { w.more--; this.paint(heaven); }
  }
  again() { this.pic?.dispose(); this.pic = null; this.was = {}; }
}
Ocean.prototype.paint = Water.prototype.paint; Ocean.prototype.ready = Water.prototype.ready;
