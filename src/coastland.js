/* The coast at the end of the road of 1994 as one sees it: the back of the last dune, its edge, the face of sand below it, the beach, and behind all of it the brown wall of the mountains along that coast. Where the land is and what it drives like is in coast.js, the water in ocean.js.
 * After photographs of the dunes at Iquique and of those that run into the Atlantic in Namibia. What they have in common: with the sun low ahead the back of the dune lies in the shade and every ripple has a bright edge; the edge itself is a thin line of light; the face behind it is smooth, without a ripple, and full of the lanes in which sand has come down; the beach is darker and greyer, and where the waves get it is a mirror.
 * NOTHING OF IT IS THERE before somebody calls raise(), a piece with each picture: while she is down in the cleft, with a mountain round her (leap94.js). It is one mesh for the sand she can reach, one for all that lies beyond, and one for the sea: three drawing calls.
 *   const c = new Coastland({ scene, ground, renderer, cam, world }); for (const _ of c.raise()) ...; c.ready; c.show(true); c.update(dt, day, sun, eye, trucks)      // once a picture. ground: puna.js; day: the record of the hour (S.day); trucks: hers first, whatever has wheels leaves a lane */
import * as THREE from 'three'; import { clamp, lerp, smooth, noise } from './world.js'; import { ask, unpack } from './early.js'; import { STAND, STAND_GLSL } from './stand.js'; import { PRINT } from './puna.js'; import { Ocean, PERIOD } from './ocean.js'; import { SEA, TOP, FOOT, SHORE, HORN, own, back, wander, land } from './coast.js';
const f = (v) => v.toFixed(5), { abs, hypot, max, min } = Math, W0 = back(0), axis = (a, b) => { const [x, z] = back(a, b); return `vec2(${f(x - W0[0])}, ${f(z - W0[1])})`; }, IN = -190, OUT = 520, WIDE = 170;      // IN, OUT, WIDE: the rectangle of the sand she can reach, m beyond the edge and to either side
/** The picture of the lanes: where wheels have been, a metre a row, 17 cm a column, from B0 on. */
const ROWS = 640, COLS = 816, B0 = -66, CELL = 1 / 6;
/** What stands between the marks <paint and paint> in plain.js. vBrine: m beyond the edge (with its bends). M.b: how much rock. */
const SAND = `
        float blk = 0.; vec2 w0 = vW.xz-vec2(${f(W0[0])}, ${f(W0[1])}); float a_ = vBrine, b_ = dot(w0, ${axis(0, 1)}), y_ = vW.y-(${f(SEA)}), steep = 1.-N.y, face_ = smoothstep(.018, .060, steep)*step(0., a_)*step(a_, ${f(FOOT)}), beach = smoothstep(${f(FOOT - 26)}, ${f(FOOT + 12)}, a_), rock_ = M.b;
        vec2 A2 = ${axis(1, 0)}, B2 = ${axis(0, 1)}; vec3 A3 = vec3(A2.x, 0., A2.y), B3 = vec3(B2.x, 0., B2.y); float ar = dot(w0, A2), fw = length(vec2(dFdx(ar), dFdy(ar))), fb_ = length(vec2(dFdx(b_), dFdy(b_)));
        // the colour: pale ochre, a little redder here and greyer there, and in the hollows of the ripples the dark grains the wind leaves lying
        vec3 c = mix(vec3(.365,.250,.140), vec3(.550,.408,.252), clamp(.52+.26*(m1-.5)+.30*(m3-.5)+.26*(m2-.5), 0., 1.)); c *= mix(vec3(1.05,.97,.90), vec3(.97,1.01,1.05), smoothstep(.3,.7,gn(w0*.013+5.)));
        // what wheels have left: near her every lug (prints.js), further off a smooth darker lane
        float lane = 0.; { vec2 q_ = vec2((b_-(${f(B0)}))*${f(1 / CELL / COLS)}, (ar-(${f(IN)}))/${ROWS}.); if (q_.x > .001 && q_.x < .999) lane = texture2D(tLane, q_).r; } float fine_ = smoothstep(14.4, 12.4, max(abs(vW.x-uPr.x), abs(vW.z-uPr.y)))*uPr.w, worked = 0.;
        // ripples: a hand from crest to crest, across the way the wind blows, and longer low ones under them. Nothing of it on the face, for there it all slides
        float up_ = .20+.12*(m1-.5)+.05*(m2-.5), wet = 1.-smoothstep(up_, up_+.30, y_), dry = (1.-face_)*(1.-wet)*(1.-.60*beach)*(1.-rock_), wob = gn(w0*.31), wb2 = gn(w0*1.23+7.); vec2 s_ = vec2(0.);
        float ph = 6.2832*(ar*9.2+4.2*wob+1.35*wb2+.42*gn(w0*vec2(3.1,3.1)+3.)+b_*.55), A1 = .20*dry*(.55+.80*gn(w0*.17+3.))*(1.-.92*lane), k1 = smoothstep(.066,.024,fw), sn = sin(ph+.55*sin(ph)); float n0 = dot(N, uSun);
        s_.x += A1*k1*sn; c *= 1.-.22*k1*A1/.20*smoothstep(-.2,-.95,cos(ph))*(.5+.5*m2);
        { float pm = 6.2832*(ar*2.1+.95*wb2+1.9*wob+b_*.16), km = smoothstep(.30,.10,fw)*smoothstep(.004,.03,fw)*dry*(1.-.9*lane)*smoothstep(.35,.62,gn(w0*.071+21.)); s_.x += .075*km*sin(pm+.7*sin(pm)); }      // coarser ones, where the sand is coarser: they carry the pattern on to where the fine ones are too fine for the eye
        { float pl = ar*.13+2.3*gn(w0*vec2(.037,.029)+11.)+.45*wob+b_*.017, pf = fract(pl), on_ = smoothstep(.44,.66,gn(vec2(b_*.030, ar*.055+floor(pl)*7.3))), lee = smoothstep(.70, .70+max(.02, fw*.20), pf)*smoothstep(1.,.74,pf); s_.x -= .16*on_*lee*smoothstep(2.4,.8,fw)*(1.-face_)*(1.-wet)*(1.-beach)*(1.-rock_); }      // now and then a low step, where a wave of sand is on its way: sharp above, and running out below
        { float to = dot(uSun.xz, A2), am = max(A1*abs(to), 1e-4), n1_ = clamp(n0/am, -1., 1.), mean = am*(sqrt(max(1.-n1_*n1_, 0.))+n1_*acos(-n1_))*.31831; s_.x -= sign(to)*(max(mean, n0)-max(n0, 0.))*(1.-k1)/max(abs(to), .2); }      // too far off to be seen one by one: as bright as they are on the whole, or a ring of dark would go round whoever looks
        // the face: lanes in which sand has come down, paler where it is fresh
        if (face_ > .01) { float w1 = .55*gn(vec2(b_*.21, a_*.030)), l1 = gn(vec2(b_*.85+w1*3., a_*.050)), l2 = gn(vec2(b_*2.7+w1*5., a_*.11+9.)), k = face_*smoothstep(1.2,.25,fb_); c *= 1.+k*(.20*(l1-.5)+.13*(l2-.5)); s_.y += k*.13*(gn(vec2((b_+.35)*.85+w1*3., a_*.050))-l1)+k*.05*(l2-.5); c = mix(c, c*vec3(1.07,1.05,1.02), face_*smoothstep(26., 4., a_)); { float pt = a_*.115+1.5*w1+2.6*gn(vec2(b_*.075, a_*.012+5.)), f_ = fract(pt), id_ = floor(pt), on_ = smoothstep(.47,.60,gn(vec2(b_*.11+id_*5.7, id_*3.3)))*smoothstep(1.6,.5,fw); s_.x -= face_*on_*(.24*smoothstep(.0,.03+fw*.12,f_)*smoothstep(.14,.03,f_) - .16*smoothstep(.93-fw*.12,.985,f_)); } }      // the steps where a sheet of it has come to rest: a bright edge, a dark one above it
        c *= 1.+.16*smoothstep(-1.6,-.2,a_)*smoothstep(1.4,.2,a_);      // the edge itself: loose, dry, pale
        c *= mix(1., .80, lane*(1.-wet)); s_ *= 1.-.55*lane;
        if (fine_ > .01) { ${PRINT.replace('up_ = uSun.y/lo', 'up_ = max(uSun.y/lo + dot(N.xz, uSun.xz)/(lo*N.y), .03)')} worked = h0.g*fine_; float hold = mix(.42-.14*face_, 1., wet); c *= mix(1., mix(.95, .78, smoothstep(.004,.030,-y0)), smoothstep(-.002,-.010,y0)*fine_*(.55+.45*wet)); c *= 1.+.08*smoothstep(.002,.012,y0)*fine_; s_ *= 1.-.85*worked; N = normalize(N - vec3(g_.x, 0., g_.y)*1.15*hold*fine_); gSun *= 1.-.80*hold*sh_*fine_; gA *= 1.-.25*smoothstep(.0,.03,-y0)*fine_; }      // hold: dry sand runs together again at once, and of the lugs only a hint is left; wet it keeps every one
        // grain, close by; and the beach: greyer, trodden flat by the sea, dark where it is wet, with the lines it has left
        { float g1 = gn(p*61.), k = smoothstep(.022,.006,fw); c *= 1.+k*(.22*(g1-.5)+.16*(gn(p*137.)-.5)); } c = mix(c, c*vec3(.86,.90,.96), beach);
        if (y_ < 1.5 && a_ > ${f(FOOT)}) { float w = max(wet, .0), e1 = abs(y_-up_-.34-.10*(m1-.5)-.05*(m2-.5)), tide = smoothstep(.075,.012,e1+.05*(gn(p*5.3)-.5))*smoothstep(.40,.62,gn(p*.35+9.)*.6+.4*m2); c = mix(c, vec3(.060,.042,.026)*(.6+.9*gn(p*9.)), tide*.62*smoothstep(.30,.05,fw)*smoothstep(.42,.60,gn(p*7.1)+.25*tide)); c *= mix(vec3(1.), vec3(.40,.365,.33), w); ro = mix(ro, .40, w*smoothstep(up_+.10, .02, y_)); s_ *= 1.-.9*w; if (y_ < .0) c *= exp(y_*vec3(.62,.16,.20)*1.9); }
        // the mountains behind: bare, brown and violet, in folds from top to bottom
        if (rock_ > .01) { float r1 = gn(vec2(b_*.011+a_*.002, y_*.0022)), r2 = gn(vec2(b_*.034+a_*.004, y_*.006+4.)), r3 = gn(vec2(b_*.10, y_*.016+7.)); vec3 d = mix(vec3(.190,.122,.082), vec3(.330,.230,.160), .5*r1+.3*r2+.2*r3); d = mix(d, vec3(.420,.320,.225), smoothstep(.52,.74,r2)*smoothstep(260., 40., y_)); c = mix(c, d*(.62+.76*r3*.5+.38*r2), rock_); s_.y += rock_*(.9*(r2-.5)+.6*(r3-.5)); }
        N = normalize(N - (A3*s_.x+B3*s_.y)*N.y);
        `;
/** Away from the sun the haze of the evening is thinner to the eye, and violet: the same for all directions it made snow of the mountains. */
const HAZE = `vec3 raw_ = gl_FragColor.rgb;
  #include <fog_fragment>
  { float far_ = smoothstep(.35, -.45, dot(normalize(vW.xz-cameraPosition.xz), normalize(uSun.xz+1e-4))); if (far_ > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(raw_, fogColor*vec3(.58,.56,.76), 1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.55)), far_); }`;
const swap = (t, a, b) => { if (!t.includes(a)) throw new Error('coastland.js: the painter has changed: ' + a); return t.replace(a, b); };
/** Lines from a to b, so far apart to begin with, each step so many times as wide as the last, but never wider than `most`. */
const lines = (a, b, st, k = 1, most = 1e9) => { const L = [], n = b > a ? 1 : -1; for (let v = a; n * (b - v) > 0.4 * st; v += n * st, st = min(most, st * k)) L.push(v); L.push(b); return L; };
/** The land further off than anybody gets: the edge goes on, now higher and now lower, dunes behind it, a plain of gravel, and then the wall of the mountains. a without the bends of the edge, as everything here. The same to the centimetre where it meets the sand she can reach. */
export function far(a, b) {
  const y0 = land(a + wander(b), b), e = max(IN - a, abs(b) - WIDE, 0); if (e <= 0) return y0; const k = smooth(0, 150, e), in_ = max(0, IN - a), side = max(0, abs(b) - WIDE), h = y0 - SEA; let y = h * lerp(1, 0.62 + 0.60 * noise(b / 310, 2.7), k * smooth(0, 200, side)); if (a < 0) { const r = 1 - abs(noise(a / 170 + 0.3 * noise(b / 90, 1), b / 260)); y += k * (15 * (r * r - 0.45) + 5 * noise(a / 61, b / 83)) * smooth(-14, -120, a); }
  if (in_ > 0) { const rib = 1 - abs(noise(b / 420 + 0.4 * noise(a / 500, b / 300), 7.7)), rib2 = 1 - abs(noise(b / 150 + 0.25 * noise(a / 240, 3), 1.3)), foot = 640 + 260 * noise(b / 700, 9.1), up = smooth(foot, foot + 1150, in_ + 330 * (rib - 0.6) + 120 * (rib2 - 0.6)); y = lerp(y, 44 + 5 * noise(a / 300, b / 300), smooth(260, 620, in_)) + up * (430 + 210 * noise(b / 900, 4.4) + 120 * rib); } return SEA + y;
}
const STONE = (a, b) => { const in_ = max(0, IN - a); return smooth(560, 900, in_ + 160 * noise(b / 260, 3.1)); };      // how much of it is rock
export class Coastland {
  /** splash, dust: () => what throws water (splash.js) and what hangs in the air (dust.js), for the spray at speed. */
  constructor({ scene, ground, renderer, cam, world, splash = () => globalThis.G?.splash?.(), dust = () => globalThis.G?.dust?.() }) {
    Object.assign(this, { scene, ground, r: renderer, cam, w: world, splash, dust }); this.group = new THREE.Group(); this.group.visible = false; this.group.name = 'coast'; scene.add(this.group); this.ocean = new Ocean({ renderer, U: ground.U }); this.ready = this.on = false; this.last = new Map(); this.news = false; this.sent = 0; world.swell = () => ground.U.uT.value / PERIOD;      // swell: for the ear (ear94.js)
    this.D = new Uint8Array(ROWS * COLS); const t = this.lane = new THREE.DataTexture(this.D, COLS, ROWS, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  }
  /** The ground of the Andes (puna.js) with sand painted on it. */
  material() {
    const m = this.ground.material(false, SAND, 'dune'), first = m.onBeforeCompile; m.onBeforeCompile = (s) => { first(s); s.uniforms.tLane = { value: this.lane }; Object.assign(s.uniforms, STAND); s.vertexShader = swap(swap(s.vertexShader, '#include <common>', `#include <common>\n${STAND_GLSL}`), 'vA = vec4(1.,0.,0.,0.);', 'vA = vec4(standBy(position.xz),0.,0.,0.);');
      s.fragmentShader = swap(swap(s.fragmentShader, '#include <common>', `#include <common>\n${STAND_GLSL}\nuniform sampler2D tLane;`), 'gA *= vA.x;', 'if (vA.x > 0.) gUnder = standing(vW.xz, .30, dapple(vViewPosition, directionalLights[0].direction, directionalLights[0].color)); gA *= gUnder.x;'); s.fragmentShader = swap(s.fragmentShader, '#include <fog_fragment>', HAZE); }; return m;
  }
  /** All of it, a piece with every step: call next() once a picture. */
  *raise() {
    if (this.ready) return; if (!this.work) this.work = this.make(); for (;;) { if (this.work.next().done) break; yield; }
  }
  *make() {
    const m = this.mat = this.material(); yield* this.sand(m); yield* this.apron(m); yield* this.ocean.raise((a, b) => far(a - wander(b), b)); this.group.add(this.ocean.mesh); this.ocean.ready(this.ground.heaven); yield; const on = this.group.visible; this.group.visible = true; ask(this.r, this.group, this.cam, this.scene); this.group.visible = on; yield; for (let n = 0; n < 900 && unpack(this.r); n++) yield; this.ready = true;
  }
  put(P, N, B, C, I, m, name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('brine', new THREE.Float32BufferAttribute(B, 1)); g.setAttribute('mat', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.matrixAutoUpdate = false; o.renderOrder = 5; o.name = name; g.computeBoundingSphere(); this.group.add(o); return o; }
  /** Rows A across the way (without the bends of the edge), lines B along it; H: how high; hole: what others fill; rim: which edges hang down, so that nothing gapes. */
  *sheet(A, B, H, hole, m, name, step, drop) {
    const n = B.length, P = [], N = [], Q = [], C = [], I = [], solid = (i, j) => { if (i < 0 || j < 0 || i >= A.length - 1 || j >= n - 1) return false; const a = (A[i] + A[i + 1]) / 2, b = (B[j] + B[j + 1]) / 2; return !(hole && a > hole[0] && a < hole[1] && b > hole[2] && b < hole[3]); };
    for (let i = 0; i < A.length; i++) { const a = A[i]; for (let j = 0; j < n; j++) { const b = B[j], e = hole ? clamp(0.03 * (max(IN - a, abs(b) - WIDE, 0) + 20), 0.6, 30) : a > -20 && a < 10 ? 0.25 : 0.5, y = H(a, b), ga = (H(a + e, b) - H(a - e, b)) / (2 * e), gb = (H(a, b + e) - H(a, b - e)) / (2 * e), wb = (wander(b + e) - wander(b - e)) / (2 * e), [x, z] = back(a + wander(b), b), sb = gb - ga * wb, l = 1 / hypot(ga, 1, sb), [x1, z1] = [back(1)[0] - W0[0], back(1)[1] - W0[1]], [x2, z2] = [back(0, 1)[0] - W0[0], back(0, 1)[1] - W0[1]]; P.push(x, y, z); N.push(-(ga * x1 + sb * x2) * l, l, -(ga * z1 + sb * z2) * l); Q.push(a); C.push(0, 0, hole ? STONE(a, b) : 0, 0.004); } if (i % step === step - 1) yield; }
    const hang = (p, q) => { const i = P.length / 3; for (const o of [p, q]) { P.push(P[3 * o], P[3 * o + 1] - drop, P[3 * o + 2]); N.push(N[3 * o], N[3 * o + 1], N[3 * o + 2]); Q.push(Q[o]); C.push(...C.slice(4 * o, 4 * o + 4)); } I.push(p, i, q, q, i, i + 1, p, q, i, q, i + 1, i); };
    for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (!solid(i, j)) continue; const v = i * n + j; I.push(v, v + n, v + 1, v + 1, v + n, v + n + 1); if (!solid(i, j - 1)) hang(v, v + n); if (!solid(i, j + 1)) hang(v + 1, v + n + 1); if (!solid(i - 1, j)) hang(v, v + 1); if (!solid(i + 1, j)) hang(v + n, v + n + 1); } yield; this.put(P, N, Q, C, I, m, name); yield;
  }
  /** The sand she can reach: one line lies on the edge, along all its bends, or that would be a saw. Fine beside the way, coarser to the sides. */
  *sand(m) {
    const A = [...lines(IN, -30, 2.8), ...lines(-30, -16, 1.4).slice(1), ...lines(-16, 8, 0.5).slice(1), ...lines(8, 30, 1).slice(1), ...lines(30, 232, 2.4).slice(1), ...lines(232, 334, 2.6).slice(1), ...lines(334, 404, 3.5).slice(1), ...lines(404, OUT, 6, 1.3).slice(1)], B = [...lines(-32, -WIDE, 1.7, 1.07, 7).reverse(), ...lines(-32, 48, 1.7).slice(1), ...lines(48, WIDE, 1.7, 1.07, 7).slice(1)]; yield* this.sheet(A, B, (a, b) => land(a + wander(b), b), null, m, 'sand', 5, 8);
  }
  *apron(m) {
    const A = [...lines(IN, -3000, 26, 1.17).reverse(), -150, -112, -80, -52, -32, -18, -9, -4, -1, 0, 1, 2.5, 4.5, 7, 12, 20, 32, 50, 75, 105, 140, 175, 210, 232, 262, 292, 312, 322, 334, 360, 400, 450, OUT], side = lines(WIDE, 3600, 12, 1.24), B = [...side.map((b) => -b).reverse(), ...lines(-WIDE, WIDE, 24.3).slice(1, -1), ...side]; yield* this.sheet(A, B, far, [IN, OUT, -WIDE, WIDE], m, 'beyond', 6, 30);
  }
  /** It is there and the mountains are not, or the other way round. */
  show(on) { this.on = this.group.visible = !!on; this.ground.away(on); if (on) { this.last.clear(); this.D.fill(0); this.news = true; this.sent = 0; } }
  /** Where wheels roll, the ripples go and the sand gets darker: two lanes for each truck, wider down the face, where it goes on trickling after her. */
  tread(t, key) {
    const W = t.wheel; if (!W) return; const M = this.last.get(key) || this.last.set(key, W.map(() => null)).get(key); W.forEach((w, i) => { const [a, b] = own(w.c[0], w.c[2]), was = M[i]; if (!w.contact || a < IN || a > SHORE + 4) { M[i] = null; return; } if (was && hypot(a - was[0], b - was[1]) < 0.12) return; M[i] = [a, b]; if (!was || abs(a - was[0]) > 9) return; const n = max(1, Math.ceil(abs(a - was[0]))); for (let k = 0; k <= n; k++) this.dot(lerp(was[0], a, k / n), lerp(was[1], b, k / n)); });
  }
  dot(a, b) { const r = Math.floor(a - IN), u = (b - B0) / CELL, on = smooth(4, 30, a) * smooth(FOOT, FOOT - 60, a), wide = 0.85 + 1.5 * on; if (r < 0 || r >= ROWS || u < 6 || u > COLS - 7) return; for (let j = Math.ceil(u - 5); j <= u + 5; j++) { const e = abs(j + 0.5 - u), v = max(smooth(wide + 0.8, wide * 0.5, e), 0.36 * on * smooth(5, 1, e)) * 255, k = r * COLS + j; if (v > this.D[k]) { this.D[k] = v; this.news = true; } } }
  /** The fans from her four wheels: splash.js throws as much as belongs to a ford, forty handfuls a second. At a hundred that is one for every two metres, and one saw them singly; here come those between them, and the fine mist that hangs over it for a while and drifts back over the beach (powder.js, that of the snow). */
  spray(t, dt) {
    const q = this.splash?.(), d = this.dust?.(), m = d?.powder, v = hypot(t.v[0], t.v[2]); if (!q?.add || v < 4 || !(t.depth > 0) || t.track) return; const L = [t.R[0], t.R[6]], F = [t.R[2], t.R[8]], R = Math.random; for (const w of t.wheel) { if (!w.contact) continue; const deep = SEA - (w.g.h ?? 1e9); if (deep < 0.01) continue; const k = min(1, deep / 0.10) * smooth(4, 18, v), [x, , z] = w.c;
      for (let n = dt * 80 * k * (1 - 0.7 * smooth(0.35, 0.75, deep)); n > R(); n--) { const e = w.side * (R() < 0.86 ? 1 : -0.6), out = v * (0.14 + 0.24 * R()), up = v * (0.08 + 0.15 * R() ** 1.5), go = v * (0.55 + 0.35 * R()), late = -R() * dt; q.add(x + L[0] * e * 0.14 + t.v[0] * late, SEA + 0.04, z + L[1] * e * 0.14 + t.v[2] * late, L[0] * e * out + F[0] * go, up, L[1] * e * out + F[1] * go, 0.30 + 0.50 * R(), 0.40 + 0.035 * v * R(), SEA, 0, 0.22 + 0.26 * R()); }
      if (m) for (let n = dt * 150 * k; n > R(); n--) { const e = w.side * (R() < 0.8 ? 1 : -0.7), out = v * (0.16 + 0.36 * R()), up = v * (0.08 + 0.26 * R()), go = v * (0.40 + 0.45 * R()), late = -R() * dt; m.add(d.T, x + L[0] * e * 0.2 + t.v[0] * late, SEA + 0.12, z + L[1] * e * 0.2 + t.v[2] * late, L[0] * e * out + F[0] * go, up, L[1] * e * out + F[1] * go, 0.42 + 0.50 * R(), 0.9 + 1.5 * R(), SEA, (0.38 + 0.40 * R()) * min(1, 0.5 + 0.03 * v)); } }
  }
  update(dt, day, sun, eye, trucks = []) {
    if (!this.on) return; this.ocean.draw(day, this.ground.heaven, dt); if (!(dt > 0)) return; if (trucks[0]) { this.ocean.wake(trucks[0], dt); this.spray(trucks[0], dt); } trucks.forEach((t, i) => this.tread(t, t.uid ?? i)); if ((this.sent -= dt) < 0 && this.news) { this.sent = 0.2; this.news = false; this.lane.needsUpdate = true; }
  }
  /** The graphics card has lost its pictures. */
  again() { this.ocean.again(); this.lane.needsUpdate = true; }
}
void TOP; void HORN;
