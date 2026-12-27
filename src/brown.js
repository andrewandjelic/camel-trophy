/* The waters of 1986: the Mitchell, brown and never quite still, the black creek under its paperbarks, the last creek between high banks, and a strip of sea behind Cooktown. Where they lie, how high they stand and how fast they run is in gulf.js.
 * One mesh, one drawing call. How deep it is under a pixel the shader reads out of the ground itself (tH in plain.js), so the line of the shore goes round every rut and footprint. The forest on the banks stands in the water upside down: see bank().
 * Contract: new Brown(world, U, renderer), its group goes into the scene; wind(U of the grass); draw(D, heaven) once a picture; wake(uTruck, dt); stakes: what stands in the current, [x, z, r]. */
import * as THREE from 'three';
import { ND, DS, DD, HALF, clamp, lerp, smooth } from './world.js'; import { SUNLIT } from './ground.js'; import { SUNS, DRIFT } from './jungle.js'; import { Water, ripples, STEEP } from './road/water.js'; import { HOLD, HOLD_PARS, HOLDS } from './splash.js'; import { RIVER, CREEK, GULCH, land } from './gulf.js';
const f = (v) => v.toFixed(5), MID = (ND - 1) / 2, SPAN = 256, HIGH = 22;      // SPAN: so many metres of bank to either side are in the picture of the forest, HIGH: so high it reaches
const VERT = `
  attribute vec4 how; attribute vec2 run; varying vec3 vW; varying vec4 vK; varying vec2 vRun;
  void main(){ vW = position; vK = vec4(how.x, how.y, how.z, 0.); vRun = run; vec4 q = viewMatrix*vec4(position, 1.); vK.w = -q.z; gl_Position = projectionMatrix*q; }`;
const FRAG = `
  uniform highp sampler2D tH; uniform sampler2D tWav, tSky, tTop, uLand, uSuns; uniform vec4 uAir, uDrift, uHull, uFerry; uniform float uBeam; uniform vec4 uStake[STAKES]; uniform vec3 uSun, uSunC, uSkyC, uFogC; uniform float uT, uRain, uFogD, uOwn; varying vec3 vW; varying vec4 vK; varying vec2 vRun; ${HOLD_PARS}
  vec3 hazed(vec3 V){ float q = max(-dot(V, uSun), 0.), low = 1.-smoothstep(.06, .45, uSun.y); return uFogC + uSunC*(1.+1.5*low)*(.045*pow(q, 8.) + .10*pow(q, 64.)); }      // the haze of ground.js (K.fog_fragment there)
  vec3 sky(vec3 r, float lod){ return textureLod(tSky, vec2(atan(r.z, r.x)*.15915494, sqrt(asin(clamp(r.y, 0., 1.))*.63661977)), lod).rgb; }
  float bedAt(vec2 p){ vec2 g = clamp(vec2(p.x*${f(1 / DS)}, -p.y*${f(1 / DD)}+${f(MID)}), vec2(0.), vec2(ROWS-1.001, ${ND - 1}.-.001)); ivec2 i = ivec2(floor(g)); vec2 q = g-vec2(i);
    #define HT(a, b) texelFetch(tH, ivec2(i.y+(b), i.x+(a)), 0).r
    return mix(mix(HT(0,0), HT(0,1), q.y), mix(HT(1,0), HT(1,1), q.y), q.x); }
  const float S1 = ${f(2 * STEEP)}, S2 = ${f(STEEP * STEEP)};
  /** Small waves at p: their slope, and in z how rough they are on the whole that one no longer sees them one by one. */
  vec3 wave(vec2 p, float D){ vec4 a = texture2D(tWav, p*.231), b = texture2D(tWav, mat2(.80,.60,-.60,.80)*p*.0713); vec2 ga = (a.xy-.5)*S1, gb = (b.xy-.5)*S1*mat2(.80,.60,-.60,.80); ga *= 1.-smoothstep(30.,110.,D); gb *= 1.-smoothstep(60.,240.,D); return vec3(ga*.62+gb, max(a.b*S2-dot(ga,ga), 0.)*.38 + max(b.b*S2-dot(gb,gb), 0.)); }
  /** What the mirror sees of the banks: the ray r from p meets the edge of the forest on the side it goes to, and there stand trees so and so high (tTop). a: how much forest, rgb: its colour. */
  vec4 bank(vec2 p, float y0, vec3 r, float rough){ float k = vK.y; if (k > 2.5) return vec4(0.); float to = r.x < 0. ? vK.z*0. - 1. : 1., x0 = to < 0. ? (k < .5 ? NEAR_ : 0.) : (k < .5 ? FAR_ : 0.); float gap = k < .5 ? abs(x0 + BEND(p.y) - p.x) : 13.; float t = min(gap/max(abs(r.x), .03), 160.); vec2 q = p + r.xz*t; float h = r.y*t; q.y += (texture2D(uLand, vec2(q.y*.043, h*.060)).g-.5)*5.5 + (texture2D(uLand, vec2(q.y*.19+.4, h*.23)).r-.5)*2.6;
    float u = clamp((-q.y+${f(SPAN)})/${f(2 * SPAN)}, .001, .999), v = k < .5 ? (to < 0. ? .125 : .375) : k < 1.5 ? .625 : .875; vec4 T = texture2D(tTop, vec2(u, v)); float top = T.r*${f(HIGH)}, soft = .5 + top*.16 + rough*t*1.2, in_ = smoothstep(top+soft, top-soft, h)*step(.02, T.r); float n = texture2D(uLand, vec2(q.y*.11, h*.13)).r*.6+texture2D(uLand, vec2(q.y*.037, h*.045+.3)).g*.4; vec3 c = mix(vec3(.018,.026,.010), vec3(.075,.095,.030), smoothstep(.30,.75,n)*(.45+.55*h/max(top,1.))); float stem = smoothstep(.72,.80,texture2D(uLand, vec2(q.y*.21, .37)).b)*smoothstep(.75,.35,h/max(top,1.)); c = mix(c, vec3(.30,.27,.21), stem*T.g*.8); return vec4(c, in_); }
  void main(){ ${HOLDS}
    { vec2 o = vW.xz-uFerry.xy, l = vec2(abs(o.x*uFerry.w-o.y*uFerry.z), o.x*uFerry.z+o.y*uFerry.w); if (l.y > -2.42 && l.y < 2.55 && abs(l.x-.98) < .64*(1.-smoothstep(1.3, 2.6, l.y))) discard; }      // no river inside the rubber boats
    vec3 E = cameraPosition - vW; float D = length(E); vec3 V = E/D; vec2 p = vW.xz; float kind = vK.y, film = p.x > .2 && p.x < LONG-.2 && abs(p.y) < ${f(HALF - 0.4)} ? vW.y-bedAt(p) : vK.x; if (film <= .0) discard;
    // the current carries the waves along. They cannot be carried for ever, or they would be torn: so there are two sets of them, and each is put back while only the other one shows
    vec2 run = vRun*smoothstep(0., .8, film); float n0 = textureLod(uLand, p*.0131, 0.).r, a = fract(uT*.22+n0*1.7), b = fract(a+.5), wa = 1.-abs(2.*a-1.); vec3 g1 = wave(p-run*(a-.5)*4.55, D), g2 = wave(p+vec2(37.,11.)-run*(b-.5)*4.55, D), gg = mix(g2, g1, wa);
    float sea_ = step(2.5, kind), calm = kind < .5 ? .34 : sea_ > .5 ? 1.1 : .10, gust = texture2D(uLand, (p-uAir.xy)*.0125).w, amp = calm*(.55+.60*uAir.z)*mix(.5,1.5,smoothstep(.36,.70,gust))*(1.+1.2*uRain) + .30*clamp(length(run),0.,1.)*(kind < .5 ? 1. : 0.);
    float var = gg.z*amp*amp + .0006 + .004*uRain; vec2 g = gg.xy*amp;
    if (kind < .5) { float s = texture2D(uLand, p*.021-run*uT*.021).g, s2 = texture2D(uLand, p*.021-run*uT*.021+vec2(.004,0.)).g, s3 = texture2D(uLand, p*.021-run*uT*.021+vec2(0.,.004)).g; g += (vec2(s2,s3)-s)*.55*smoothstep(.4,2.,film); }      // water that wells up from the deep: smooth round patches that drift by
    if (D < 26.) { float q = (.55*amp+.05)*smoothstep(26.,8.,D); vec4 e = textureLod(tWav, mat2(.60,.80,-.80,.60)*(p-run*(a-.5)*4.55)*.83 - vec2(.05,.09)*uT, max(0., log2(D*.5))); vec2 ge = (e.xy-.5)*S1; g += ge*mat2(.60,.80,-.80,.60)*q*wa; var += max(e.b*S2-dot(ge,ge), 0.)*q*q; }
    float foam = 0., lace = texture2D(tWav, (p-run*(a-.5)*4.55)*.31).a*.6 + texture2D(tWav, (p-run*(b-.5)*4.55)*.83+.3).a*.4;
    // whatever stands in the current: water heaped up before it, a trail of small waves and foam behind
    for (int i = 0; i < STAKES; i++) { vec4 k = uStake[i]; if (k.w <= 0.) continue; vec2 o = p-k.xy, w = normalize(run+vec2(1e-4)); if (dot(o,o) > 400.) continue; float along = dot(o,w), side = abs(o.x*w.y-o.y*w.x), e = side-k.z-.22*max(along,0.), v = k.w; g += (o/max(length(o),.1))*.9*v*exp(-pow((length(o)-k.z)*2.2/(k.z+.4),2.))*step(along,.3); if (along > -.4) { g += vec2(w.y,-w.x)*sign(o.x*w.y-o.y*w.x)*(-e)*2.2*v*exp(-e*e*9.)*exp(-along*.16); foam = max(foam, v*smoothstep(.30,.75,lace+.25*exp(-along*.5))*smoothstep(k.z+.10+.10*along, k.z*.4, side)*exp(-along*.24)); } foam = max(foam, v*smoothstep(k.z+.22, k.z, length(o))*.7*smoothstep(.2,.6,lace)); }
    if (uHull.w > .01) { vec2 o = p-uHull.xy, F = vec2(sin(uHull.z), cos(uHull.z)), S = vec2(F.y,-F.x); float q = 2.4-dot(o,F), y = dot(o,S), s = max(0., abs(y)-uBeam), e = s-.80-.36*q; if (q > -.4 && q < 17. && s < 7.) { float arm = exp(-e*e*7./(1.+.45*q))*smoothstep(-.4,.5,q)*exp(-q*.17), tail = smoothstep(1.35+.10*q,.35,s)*smoothstep(3.4,5.2,q)*exp(-(q-4.)*.24); g += S*sign(y)*(-e)*arm*1.1*uHull.w; foam = max(foam, uHull.w*max(arm*smoothstep(.22,.60,lace), tail*smoothstep(.20,.66,lace))); } }      // her bow wave, and the stirred water behind her
    float edge = smoothstep(.10,.0,film); foam = max(foam, .30*edge*smoothstep(.35,.7,lace)*(kind < .5 ? 1. : sea_ > .5 ? 2.5 : .3));
    vec3 N = normalize(vec3(-g.x, 1., -g.y)); float cv = max(dot(V,N), .02), sg = sqrt(var), F = .02 + .98*pow(1.-cv, 5.*exp(-2.69*sg))/(1.+22.7*pow(sg, 1.5)); vec3 r = reflect(-V, N); r.y = abs(r.y) + .5*sg*(1.-cv); r = normalize(r);
    float cloud = textureLod(uSuns, (p - uSun.xz*(vW.y/max(.2,uSun.y)) - uDrift.xy)/uDrift.z, 0.).r; vec3 sun = uSunC*cloud, back = sky(r, 1.2+min(sg*14., 3.6)), lit = uSkyC*.8 + sun*(.18+.5*max(uSun.y,0.));
    { vec4 B = bank(p, vW.y, r, sg); back = mix(back, B.rgb*lit*.31831*1.5, B.a); }
    vec3 H = normalize(V+uSun); vec2 z = -H.xz/max(H.y,.02) - g; float s2 = var + .0009, P = exp(-min(dot(z,z)/s2, 60.))/(3.14159*s2), fs = .02+.98*pow(1.-max(dot(V,H),0.), 5.), hy = H.y*H.y, glit = fs*P/(4.*hy*hy*max(max(V.y,uSun.y), .06))*smoothstep(0.,.03,uSun.y); vec3 spec = min(sun*glit*uOwn, vec3(22.))*(1.-.8*foam);
    // the water itself. The Mitchell is full of clay and throws light back like thin milk with coffee; the creeks are dark as tea; the sea is green over its sand and blue further out
    float path = film*(1.+1./sqrt(1.-(1.-V.y*V.y)*.5653)); vec3 own = kind < .5 ? mix(vec3(.215,.145,.080), vec3(.150,.098,.052), smoothstep(.3,2.2,film)) : sea_ > .5 ? mix(vec3(.050,.170,.150), vec3(.008,.050,.095), 1.-exp(-film*.35)) : vec3(.016,.011,.006); float murk = kind < .5 ? 2.6 : sea_ > .5 ? .35 : 1.35, thick = 1.-exp(-path*murk);
    vec3 in_ = uSkyC*.85 + sun*max(uSun.y,0.)*.95, col = own*in_*.31831*thick*(1.-F) + back*F + spec; float al = 1.-(1.-thick)*(1.-F); vec3 white = mix(vec3(.62,.54,.42), vec3(.80,.82,.83), sea_)*(uSkyC*.8 + sun*(.24+.7*max(uSun.y,0.)))*.31831; foam = clamp(foam, 0., 1.)*step(D, 600.); col = mix(col, white, foam*.85); al = mix(al, 1., foam*.85);
    float thin = smoothstep(0., .015, film); col *= thin; al *= thin; float hz = 1.-exp(-uFogD*uFogD*vK.w*vK.w); col = mix(col, hazed(V)*al, hz); gl_FragColor = vec4(min(col, vec3(8.)), al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const STAKES = 14;
export class Brown {
  /** U: the uniforms of the ground (tH, uT, uRain, uSun). */
  constructor(world, U, renderer) {
    this.w = world; this.r = renderer; this.group = new THREE.Group(); const C = () => ({ value: new THREE.Color() }); this.was = {}; U.tWav = { value: ripples() };
    this.U = { tH: U.tH, tWav: U.tWav, tSky: { value: null }, tTop: { value: this.tops(() => null) }, uLand: { value: null }, uSuns: { value: SUNS }, uDrift: { value: DRIFT }, uAir: { value: new THREE.Vector4(0, 0, 0.3, 0) }, uT: U.uT, uRain: U.uRain, uSun: U.uSun, uSunC: C(), uSkyC: C(), uFogC: C(), uOwn: { value: 1 }, uFogD: { value: 0.0005 }, uHull: { value: new THREE.Vector4(1e6, 0, 0, 0) }, uFerry: { value: new THREE.Vector4(1e6, 0, 0, 1) }, uBeam: { value: 0 }, uStake: { value: Array.from({ length: STAKES }, () => new THREE.Vector4(1e6, 0, 0, 0)) }, ...HOLD }; this.near = true; this.build();
  }
  build() {
    const P = [], A = [], R = [], I = [], W = this.w, vert = (s, y, d, depth, kind, vs, vd) => { P.push(s, y, -d); A.push(depth, kind, 0); R.push(vs, -vd); return P.length / 3 - 1; }, spread = (near, st, k, far) => { const L = [0]; let v = 0, e = st; while (v < far) { if (v > near) e *= k; v += e; L.push(Math.min(v, far)); } return [...L.slice(1).map((q) => -q).reverse(), ...L]; };
    /** A river as a ribbon: at(d) its middle, half its width, m beyond its banks. */
    const ribbon = (Q, kind, far, cols, over, run) => { const D = spread(96, 4, 1.09, far); let last = null; for (const d of D) { const c = Q.at(d), sl = (Q.at(d + 1) - Q.at(d - 1)) / 2, row = []; for (let j = 0; j <= cols; j++) { const e = lerp(-Q.half - over, Q.half + over, j / cols), s = c + e, k = Math.max(0, 1 - (e / Q.half) ** 2), l = Math.hypot(sl, 1); row.push(vert(s, Q.level, d, Q.level - land(s, d), kind, -sl / l * run * k, -1 / l * run * k)); } if (last) for (let j = 0; j < cols; j++) { const [a, b, u, v] = [last[j], last[j + 1], row[j], row[j + 1]]; I.push(a, b, u, u, b, v); } last = row; } };
    ribbon(RIVER, 0, 1480, 30, 4, RIVER.run); ribbon(CREEK, 1, 395, 10, 4, 0.03); ribbon(GULCH, 2, 395, 8, 3.5, 0.06);
    { const X = [-26, -31, -36, -44, -60, -90, -160, -400, -1200, -4000, -9000], Z = spread(300, 60, 1.35, 9000); const row = X.map((x) => Z.map((z) => vert(x, -2.4, -z, Math.max(-0.5, -2.4 - land(x, -z)), 3, 0.10, 0))); for (let i = 1; i < X.length; i++) for (let j = 1; j < Z.length; j++) { const [a, b, u, v] = [row[i - 1][j - 1], row[i - 1][j], row[i][j - 1], row[i][j]]; I.push(a, b, u, u, b, v); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('how', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('run', new THREE.Float32BufferAttribute(R, 2)); g.setIndex(I); const at = RIVER.at, bend = `(${f(546 - 10)}+15.*sin(-(y_)/150.+.25)+7.*sin(-(y_)/61.+1.9))`;
    const frag = FRAG.replaceAll('STAKES', STAKES).replaceAll('ROWS', `${W.ns}.`).replaceAll('LONG', f(W.len)).replaceAll('NEAR_', f(-RIVER.half - 5)).replaceAll('FAR_', f(RIVER.half + 64)).replace(/BEND\(p\.y\)/g, bend.replaceAll('y_', 'p.y')); void at;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: VERT, fragmentShader: frag, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, depthWrite: true })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; this.group.add(m);      // after the ground (5, 6), before the sky (8)
  }
  /** How high the forest stands on each bank, metre by metre, as a strip of a picture: four rows, near and far bank of the river, the black creek, the last one. of(row): a list of trees [d, height above the water, half the width of the crown, 1 for a pale trunk] or null. */
  tops(of) {
    const n = 2 * SPAN, D = new Uint8Array(n * 4 * 4); for (let r = 0; r < 4; r++) { const L = of(r); for (let i = 0; i < n; i++) { let h = 0, pale = 0; if (L) for (const [d, up, w, p] of L) { const e = Math.abs(d - (i + 0.5 - SPAN)) / w; if (e < 1) { const t = up * (1 - 0.45 * e * e); if (t > h) { h = t; pale = p; } } } D[4 * (r * n + i)] = clamp(h / HIGH, 0, 1) * 255; D[4 * (r * n + i) + 1] = pale * 255; } }
    for (let r = 0; r < 4; r++) for (const c of [0, 1]) for (let k = 0; k < 2; k++) { const A = Array.from({ length: n }, (_, i) => D[4 * (r * n + i) + c]); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let e = -3; e <= 3; e++) { const g = 4 - Math.abs(e), q = A[clamp(i + e, 0, n - 1)]; s += g * q; w += g; } D[4 * (r * n + i) + c] = s / w; } }      // crowns have no corners
    const t = new THREE.DataTexture(D, n, 4); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  forest(of) { this.U.tTop.value.dispose(); this.U.tTop.value = this.tops(of); }
  wind(G) { this.U.uLand.value = G.uLand.value; this.U.uAir = this.mesh.material.uniforms.uAir = G.uAir; }
  see() {}
  /** What stands in the current: [x, z, r, how strongly it parts the water]. */
  part(L) { this.U.uStake.value.forEach((v, i) => { const q = L[i]; if (q) v.set(...q); else v.set(1e6, 0, 0, 0); }); }
  /** Where she drives through the water. t: x, z, and the sine and cosine of the way she points. */
  wake(t, dt) { if (this.ship) return; const q = this.U.uHull.value, v = dt > 0 ? Math.hypot(t.x - q.x, t.y - q.y) / dt : 0, y = this.w.waterY(t.x, t.y), deep = y > -1e8 && !this.w.ferry?.inside(t.x, t.y) ? clamp((y - this.w.height(t.x, t.y)) * 4, 0, 1) : 0, to = v < 40 ? deep * smooth(0.6, 6, v) : 0; q.w += (to - q.w) * Math.min(1, dt * 4); if (q.w < 0.005) q.w = 0; q.x = t.x; q.y = t.y; q.z = Math.atan2(t.z, t.w); }
  /** Where the raft is (ferry.js): there is no river inside its boats, and while it runs the wake is its own. */
  boat(F, dt) { const u = this.U, v = Math.hypot(F.vx, F.vz), on = !F.rope; u.uFerry.value.set(F.x, F.z, F.F[0], F.F[1]); if (!on) { if (this.ship) { this.ship = false; u.uHull.value.w = 0; u.uBeam.value = 0; } return; } this.ship = true; u.uBeam.value = 0.95; const q = u.uHull.value; q.x = F.x; q.y = F.z; q.z = F.yaw; q.w += (Math.max(smooth(0.3, 2.2, v), 0.35 * Math.abs(F.throttle)) - q.w) * Math.min(1, dt * 3); }
  /** The hour's light and sky in the water: D is the record of the hour, heaven the sky (clouds.js). */
  draw(D, heaven) {
    const u = this.U, g = heaven.u.uGrey.value; u.uSunC.value.setRGB(...D.sun).multiplyScalar(D.I * SUNLIT); u.uSkyC.value.setRGB(...D.sky).multiplyScalar(D.A * 2.5); u.uFogC.value.setRGB(...D.fog); u.uFogD.value = D.d; u.uOwn.value = D.beam ?? 1;
    const w = this.was; if (!this.pic || !(Math.abs(w.high - D.high) < 0.06 && Math.abs(w.g - g) < 0.015 && Math.abs(w.A - D.A) < 0.01)) { Object.assign(w, { high: D.high, g, A: D.A, more: 2 }); this.paint(heaven); } else if (w.more > 0) { w.more--; this.paint(heaven); }
  }
  again() { this.pic?.dispose(); this.pic = null; this.was = {}; }
}
Brown.prototype.paint = Water.prototype.paint;      // the sky, painted small and all the way round: that is what water mirrors
