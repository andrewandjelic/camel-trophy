/* Rain on the windows that nobody wipes: the side windows and the rear one of the truck one drives, seen from the cab; and water that runs down glass and paint of every truck, seen from outside.
 * From the cab it works like the windscreen (pane.js): what lies on the glass is kept in two small pictures, with all windows side by side in them, those near the driver finer than those far back. `water`: how high it stands (red), and how much of the glass is covered with fine beads (green, up to 1; above that a curtain of water runs down). `dirt`: what has splashed up from fords and puddles, and what drops leave behind when they dry (red), and where running water has taken the dust along (green).
 * Drops gather, run down in crooked tracks once they are heavy enough, meet others and grow. The wind of driving pushes them back, at 60 km/h nearly level. Without rain they dry and leave a faint trace. While nobody sits in the cab nothing of that is worked out but how wet the glass would be; whoever gets in finds it so (seed()).
 * From outside nothing is kept: wet() adds running water to the shader of whatever it is given, and glaze() lays the mud and the dust of her flanks (mudify in defender.js) on the glass as well, so that they go on from the door to the window.
 * Places on a window in metres of the truck: u to the front (in the rear window to the left), v up from the ground. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './world.js'; import { Stamps, WATER } from './pane.js'; import { viewOf } from './defender.js';
const rnd = Math.random, WIDE = 1536, DROP = 0, RUN = 1, FADE = 4, MIST = 5, SPLAT = 0, TRACK = 1, RING = 2, WASH = 3, DUSTY = 4, HAZE = 5, BLOW = 0.17;      // WIDE: the pictures in cells. DROP to MIST as in WATER (pane.js), SPLAT to HAZE as in DIRT. BLOW: how hard the wind of driving pushes a drop back, times the square of the speed: at 60 km/h five times its weight (ASSUMED: nearly level streaks)

/** The rain for all trucks: how much water runs down them, seconds, how wet they are, and how much dust and mud the rain has washed off their windows. */
export const SKY = { value: new THREE.Vector4() };
// ---------- seen from outside ----------
/** Water on a surface at p that faces n; px: the size of a pixel, m. Returns how high it stands (m) and how much there is. On what stands upright it runs down in crooked threads, on what lies flat the drops strike. */
const RUNNING = `uniform vec4 uSky; uniform float uBlown; uniform highp sampler3D wGrain;
  vec4 wg(vec3 p, float px) { return textureLod(wGrain, p, log2(max(px*45., .01))); }
  vec2 running(vec3 p, vec3 n, float px) { float up = smoothstep(.55, .90, n.y), s = abs(n.x) > abs(n.z) ? p.z-uBlown*(p.y-1.2) : p.x, t = uSky.y; vec2 o = vec2(0.);
    if (up < .99) { vec4 A = wg(vec3(s*1.7, p.y*2.1, .3+.2*sign(p.x)), px*2.1); float a = s*5.2+(A.r-.5)*.62; vec4 B = wg(vec3(a, p.y*.42+t*.36+A.a*.30, .12), px*5.2), D = wg(vec3(a*1.9+.37, p.y*.75+t*.55, .64), px*9.9);
      float r = smoothstep(.52, .92, B.g), f = smoothstep(.55, .95, D.g)*.55; o = vec2(r*.0021+f*.0008, max(r, f))*(1.-up); }
    if (up > .01) { vec4 E = wg(vec3(p.x*8., t*1.7, p.z*8.), px*8.); float k = smoothstep(.86, .99, E.b); o += vec2(k*.0010, k*.8)*up; } return o*uSky.x; }`;
const DRY = 'vec3 wa = abs(vMP-vec3(0., wCab.y, 0.)); if (max(wa.x-wCab.x, max(wa.y-wCab.z, max(vMP.z+wPane.x*vMP.y-wPane.y, wCab.w-vMP.z))) < 0.) on = false;';      // none in the cab
const sheet = (dry) => `{ float wpx = length(fwidth(vMP)), wH = 0., wF = 0.; bool on = uSky.z > .004 && gl_FrontFacing; ${dry}
    if (on) { wF = uSky.z*.62*smoothstep(-.6, -.1, vMN.y); float far = smoothstep(14., 9., length(vViewPosition)); if (far > .01 && uSky.x > .004) { vec2 w = running(vMP, normalize(vMN), wpx)*far; wH = w.x; wF = min(1., wF+.45*w.y); } }
    vec3 a = dFdx(vViewPosition), b = dFdy(vViewPosition), u = cross(b, normal), v = cross(normal, a); float d = dot(a, u), q; u = (dFdx(wH)*u + dFdy(wH)*v)/(abs(d) > 1e-12 ? d : 1e-12); q = dot(u, u); normal = normalize(normal + u/(1.+q*q));
    float thirst = smoothstep(.75, .92, roughnessFactor); diffuseColor.rgb *= 1.-mix(.12, .34, thirst)*wF; roughnessFactor = mix(roughnessFactor, mix(.10, .55, thirst), wF*.85); }      // thirst: cloth and dry mud drink it: they get darker, and shine less
    #include <lights_physical_fragment>`;
/** Water runs down m when it rains. U: what belongs to its truck: grain, cab and pane (materials() in defender.js); blown: how far the wind of driving pushes it back, metres for each metre down. cab: part of it may be inside, where it stays dry. */
export function wet(m, U, cab = true) {
  U.blown ||= { value: 0 }; const f = m.onBeforeCompile, c = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => {
    f.call(m, s, r); Object.assign(s.uniforms, { uSky: SKY, uBlown: U.blown, wGrain: U.grain, wCab: U.cab, wPane: U.pane }); const has = /varying vec3 vMN/.test(s.fragmentShader), V = has ? '' : 'varying vec3 vMP, vMN;';
    if (!has) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position; vMN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${V} uniform vec4 wCab; uniform vec2 wPane; ${RUNNING}`).replace('#include <lights_physical_fragment>', sheet(cab ? DRY : '')); };
  m.customProgramCacheKey = () => c.call(m) + 'wet' + cab; return m;
}

// ---------- the glass ----------
const HEAD = `varying vec4 vAt, vBox, vClip; uniform vec4 wIn, wX, wY, wZ, uAxles; uniform vec3 wSky, uSoilA, uSoilB; uniform vec2 wPx; uniform float uMud, uFresh, uDust, uSeed; uniform sampler2D wWater, wMud, wSeen; const mat3 wR = mat3(.623,-.439,-.647, .391,.891,-.228, .677,-.111,.727);
  float wlay(float v, float d, float px) { float w = clamp(px*6., .05, .5); return smoothstep(-w, w, v-1.-w+d*(1.+2.*w)); }      // as lay() in the mud of the bodywork
  vec4 wover(vec4 a, vec3 c, float k) { return vec4(mix(a.rgb, c, k), 1.-(1.-a.a)*(1.-k)); }
  /** What one sees through the place q+d of this window, out of focus: the last picture on the screen. Never beside the glass, or a drop would show the lining. */
  vec3 wsee(vec2 q, vec2 d, float l) { vec2 m = .92*vBox.zw; d = clamp(q+d, vBox.xy-m, vBox.xy+m)-q; vec4 c = vClip+(vAt.w < 1.5 ? wZ : wX)*d.x+wY*d.y; return textureLod(wSeen, clamp(c.xy/max(c.w, .4*vClip.w), -.985, .985)*.5+.5, l).rgb; }`;
const LOOK = `{ float in1 = gl_FrontFacing ? 0. : 1., px = length(fwidth(vMP)), h = vMP.y; vec2 q = vAt.w < 1.5 ? vMP.zy : vMP.xy, mu = vec2(0.); vec4 n = vec4(.5), sum = vec4(outgoingLight*diffuseColor.a, diffuseColor.a); vec3 lit = (reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb, .01);
    bool own = wIn.y > .5, cab = in1*wIn.x > .5; if (own) { n = textureLod(wGrain, vMP*9., 0.); mu = textureLod(wMud, vAt.xy+(n.rg-.5)*.0032/vAt.z*wPx, 0.).rg; }
    // water. Its edge is never quite round
    if (cab) { vec2 w = vAt.xy+(n.rg-.5)*.0028/vAt.z*wPx, o = textureLod(wWater, w, 0.).rg; float T = smoothstep(.10, .15, o.r)*(1.-smoothstep(.0040, .0080, px));
      float fine = min(o.g, 1.)*.40*(1.-smoothstep(.0018, .0040, px)); if (fine > .02) { vec3 z = wR*vec3(q*31., 3.1); float b = textureLod(wGrain, z, 0.).b, t = smoothstep(0., .14, b-1.+fine); if (t > .01) { vec2 g = clamp((vec2(textureLod(wGrain, z+wR[0]*.017, 0.).b, textureLod(wGrain, z+wR[1]*.017, 0.).b)-b)*3.2, -.9, .9); sum = wover(sum, mix(wsee(q, g*.22, 2.), wSky, .55*smoothstep(.05, .6, g.y))*(1.10-.55*smoothstep(.35, .95, length(g))), t*.80); } }      // fine beads between the drops. The cube is cut at an angle, so nothing repeats
      if (o.g > 1.) { vec2 f = textureLod(wGrain, vec3(q*vec2(6., 3.)+vec2(0., uSky.y*.4), .55), 0.).ra-.5; float k = min(o.g-1., 1.); sum = wover(sum, mix(wsee(q, f*.10*k, 1.8)*(1.03+.3*f.x), wSky*.55, .25*k), .80*k); }      // a curtain that runs off: one sees through it, but nothing keeps its shape
      if (T > .01) { vec2 g = .5*vec2(textureLod(wWater, w+vec2(wPx.x, 0.), 0.).r-textureLod(wWater, w-vec2(wPx.x, 0.), 0.).r, textureLod(wWater, w+vec2(0., wPx.y), 0.).r-textureLod(wWater, w-vec2(0., wPx.y), 0.).r)*(.00068/vAt.z); g *= 1.7/sqrt(max(o.r-.10, 0.)+.012); float l = length(g), s = l/sqrt(1.+l*l); g *= s/max(l, 1e-4);
        float R = min(.40, .75*length(vViewPosition)); vec3 c = mix(wsee(q, g*R, 1.6), wSky, mix(.75, .40, min(1., abs(uBlown)*.6))*smoothstep(.55, 1.15, (q.y+g.y*R-vBox.y)/vBox.w*.5+.5)*smoothstep(.15, .6, g.y)); sum = wover(sum, c*(1.12-.90*smoothstep(.70, 1., s)), T*mix(.50, .95, smoothstep(.12, .45, o.r))); } }      // a drop is a small lens: the land upside down, and towards its lower edge the sky
    // dust and mud as on her flanks: the same lines and the same noise as in mudify(), so they go on from the door
    float M = 0.; vec3 C = mix(uSoilA, uSoilB, n.g), dry = vec3(.365,.285,.200); if (max(uDust, uMud-.15)*(1.-uSky.w) > .004) {
      vec4 A = wg(wR*vMP*.43+uSeed*.37, px*.43), B = wg(vMP*wR*5.5+A.rga*.6, px*5.5); float line = mix(.35, 1.28, uMud), some = min(1., uMud*2.2), hf = vMP.z-uAxles.x, hr = vMP.z-uAxles.y, zw = vMP.z > uAxles.w ? hf : hr, back = hr > .5 ? -hf : -hr, fan = (h-.40-.42*back)/.34, tail = smoothstep(uAxles.z, uAxles.z-.22, vMP.z), lump = B.r*.42+B.g*.34+.12; fan = exp(-fan*fan)*smoothstep(.4, .7, back)*smoothstep(1.9, .8, back);
      float d = clamp(.5+.55*((line-h)/.75+some*(.65*fan+.25*tail)-(1.-some)*1.7)+.5*(A.r-.5), 0., 1.); vec4 S = wg(vAt.w < 1.5 ? vec3(atan(h-.2, abs(zw)+.05)*4., length(vec2(min(abs(hf), abs(hr)), h-.42))*1.7, vMP.x) : vec3(vMP.x*4., h*2., vMP.z), px*6.);
      float mud = 1.-(1.-wlay(S.b, d*d, px*6.))*(1.-wlay(B.b, d*.7, px*5.5)), film = clamp(uMud*(.95*smoothstep(line+.9, line-.4, h)+.3*tail+.4*fan)*(.6+.45*A.g+.3*B.r), 0., .65), dust = clamp(uDust*(.40+.30*smoothstep(1.5, .3, h))*(.62+.76*A.g)+uDust*.25*(B.r-.5), 0., .65), soft = mix(1., .72, in1);
      C = mix(uSoilA, uSoilB, clamp((A.g*.4+lump*.6-.5)*1.8+.5, 0., 1.)); M = 1.-(1.-mud*.97)*(1.-film*soft); C = mix(dry*(.86+.28*B.g), C, M/max(1.-(1.-M)*(1.-dust*soft), .001)); M = (1.-(1.-M)*(1.-dust*soft))*(1.-uSky.w)*(1.-.94*mu.g); }
    C *= mix(vec3(1.), vec3(.40,.28,.19), smoothstep(.1, .8, uFresh)*smoothstep(.2, .6, M)); { float e = mu.r*(.78+.44*n.g); vec3 D = mix(dry, mix(uSoilA, uSoilB, n.r)*mix(1., .42, wIn.w), smoothstep(.12, .45, mu.r)); float a = 1.-(1.-M)*(1.-e); C = mix(C, D, e/max(a, .001)); M = min(a, .97); }
    if (M > .004) sum = wover(sum, lit*C*mix(1., .7, in1)+(cab ? wsee(q, vec2(0.), 4.)*C*(1.-.6*M)*1.7 : vec3(0.)), M);      // where it is thin, light comes through
    if (cab && wIn.z > .01) { vec2 e = vBox.zw-abs(q-vBox.xy); float m = min(e.x, e.y), k = wIn.z*.30*smoothstep(.010, .030, m)*smoothstep(.115, .018, m+(n.a-.5)*.09)*(.55+.9*n.r); if (k > .004) sum = wover(sum, mix(wsee(q, vec2(0.), 4.2), wSky*.6, .35), k); }      // the breath of the crew, at the edges only
    diffuseColor.a = sum.a; outgoingLight = sum.rgb/max(sum.a, .001); }
    #include <opaque_fragment>`;
/** A window of any truck: water that runs down it, the mud and the dust of her flanks; and for whoever sits behind it all that lies on it. wIn: somebody sits behind it, it is her windows that the two pictures belong to, breath, how fresh the splashes are. */
export function glaze(m, U, soil) {
  const W = m.userData.win = { wIn: { value: new THREE.Vector4() }, wX: { value: new THREE.Vector4() }, wY: { value: new THREE.Vector4() }, wZ: { value: new THREE.Vector4() }, wSky: { value: new THREE.Color() }, wPx: { value: new THREE.Vector2(1, 1) }, wWater: { value: null }, wMud: { value: null }, wSeen: { value: null } };
  wet(m, U, false); const f = m.onBeforeCompile, c = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => {
    f(s, r); Object.assign(s.uniforms, W, { uMud: U.mud, uFresh: U.fresh, uDust: U.dust, uSeed: U.seed, uAxles: U.axles, uSoilA: soil[0], uSoilB: soil[1] });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aAt, aBox; varying vec4 vAt, vBox, vClip;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = aAt; vBox = aBox; vClip = gl_Position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <opaque_fragment>', LOOK); };
  m.customProgramCacheKey = () => c.call(m) + 'glaze'; return m;
}

// ---------- seen from the cab ----------
const DIRT = `void main(){ float k = vB.z, m = vB.w, r = length(p); vec4 o = vec4(0.);
    if (k < .5) { float a = atan(p.y, p.x), s = vC.x*6.28, e = r*(1.+.12*sin(a*3.+s)+.10*sin(a*5.+s*3.)+.10*sin(a*9.+s*7.)), c = m*smoothstep(.86, .66, e)*(.62+.38*smoothstep(.15, .7, e)); o = vec4(c, 0., 0., c); }      // a splash. vC: chance
    else if (k < 1.5) { float a = m*smoothstep(1., .55, abs(p.x))*smoothstep(1., .75, abs(p.y)); o = vec4(0., a, 0., a); }      // where water ran it is clean
    else if (k < 2.5) { float c = m*(smoothstep(.50, .84, r)*smoothstep(1., .90, r)+.30*smoothstep(1., .8, r)); o = vec4(c, 0., 0., c); }      // the rim that a drop leaves when it has dried
    else if (k < 3.5) o = vec4(0., m, 0., m);      // rain washes everything
    else if (k < 4.5) o = vec4(0., 0., 0., m);      // new dust lies on all of it
    else { float c = m*no2(q*vec2(38., 9.)+vC.x*50.)*smoothstep(1., .5, abs(p.y)); o = vec4(c, 0., 0., c); }      // what a curtain of brown water leaves
    gl_FragColor = o; }`;
export class Windows {
  constructor(renderer, coarse = false) {
    this.r = renderer; this.coarse = coarse ? 1.6 : 1; const T = (type) => new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGFormat, type }); this.water = T(THREE.HalfFloatType); this.dirt = T(THREE.UnsignedByteType);
    this.box = { value: new THREE.Vector2(1, 1) }; this.W = new Stamps(3600, WATER, { box: this.box }); this.M = new Stamps(1400, DIRT, { box: this.box }); this.kinds = new Map(); this.panes = []; this.runs = []; this.model = null; this.most = coarse ? 110 : 190; this.near = new Uint16Array(512); this.rest();
  }
  rest() { Object.assign(this, { damp: 0, breath: 0, fresh: 0, was: null, dusty: null, sitting: false, turn: 0, acc: 0, idle: 99, slow: 0, splat: 0, sow: 0, thin: 0, runs: [] }); }
  /** Her windows: where each lies on her, and in the pictures. ox, oy: its corner there, f: how much finer or coarser it is drawn than one cell a millimetre. */
  fit(model) {
    if (this.model === model) return; const old = this.win; if (old) old.wIn.value.set(0, 0, 0, 0); this.model = model; this.meshes = []; model.shell?.traverse((q) => { if (q.isMesh && q.name === 'glass') this.meshes.push(q); }); const g = this.meshes[0]?.geometry, kind = model.S.kind; this.win = g && model.m.glass?.userData.win; if (!this.win) { this.win = null; this.panes = []; return; }
    let K = this.kinds.get(kind); if (!K) this.kinds.set(kind, K = this.lay(g, viewOf(model.S).cab.map((v, i) => v + (i === 1 ? model.S.cg : 0)))); for (const { geometry: q } of this.meshes) { q.setAttribute('aAt', K.at); q.setAttribute('aBox', K.box); }
    this.panes = K.panes; this.box.value.set(K.w / 1000, K.h / 1000); this.water.setSize(K.w, K.h); this.dirt.setSize(K.w >> 1, K.h >> 1); const W = this.win; W.wPx.value.set(1 / K.w, 1 / K.h); W.wWater.value = this.water.texture; W.wMud.value = this.dirt.texture; W.wIn.value.y = 1; this.area = K.panes.reduce((s, w) => s + w.much, 0);
  }
  lay(g, eye) {
    const p = g.attributes.position, uv = g.attributes.uv, id = (i) => `${uv.getX(i).toFixed(3)} ${uv.getY(i).toFixed(3)}`, B = new Map(); for (let i = 0; i < p.count; i++) { const b = B.get(id(i)) || B.set(id(i), new THREE.Box3()).get(id(i)); b.expandByPoint(EYE.fromBufferAttribute(p, i)); }      // every pane carries the place of its middle, see panes() in dents.js
    const L = [...B].map(([key, { min: a, max: b }]) => { const side = b.z - a.z > b.x - a.x ? Math.sign(a.x) : 0, u0 = side ? a.z : a.x, u1 = side ? b.z : b.x, c = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], cell = clamp(0.0016 * Math.hypot(...c.map((v, i) => v - eye[i])), 0.00072, 0.0026) * this.coarse, r = Math.max(0.0013, 1.2 * cell); return { key, side, u0, u1, v0: a.y, v1: b.y, W: u1 - u0, H: b.y - a.y, cell, r, f: 0.001 / cell, much: (u1 - u0) * (b.y - a.y) * (0.0013 / r) ** 2, z: c[2], w: Math.ceil((u1 - u0) / cell) + 16, h: Math.ceil((b.y - a.y) / cell) + 16 }; }).sort((a, b) => b.h - a.h);      // cell: how large one of the picture is on the glass, m: as large as two pixels or so from where the driver sits. r: the smallest drop that shows there. much: how many of them there is room for
    const wide = Math.max(this.coarse > 1 ? 1024 : WIDE, ...L.map((w) => w.w)), rows = []; let h = 0; for (const w of L) { let q = rows.find((q) => q.x + w.w <= wide && w.h <= q.h); if (!q) { rows.push(q = { x: 0, y: h, h: w.h }); h += w.h; } w.x = q.x; w.y = q.y; q.x += w.w; w.ox = (w.x + 8 - wide / 2) / 1000; w.oy = (w.y + 8) / 1000; }
    const at = new Float32Array(p.count * 4), box = new Float32Array(p.count * 4), by = new Map(L.map((w) => [w.key, w])); for (let i = 0; i < p.count; i++) { const w = by.get(id(i)), u = w.side ? p.getZ(i) : p.getX(i); at.set([(w.x + 8 + (u - w.u0) / w.cell) / wide, (w.y + 8 + (p.getY(i) - w.v0) / w.cell) / h, w.cell, w.side ? 1 : 2], 4 * i); box.set([(w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2, w.W / 2, w.H / 2], 4 * i); }
    return { panes: L, w: wide, h, at: new THREE.BufferAttribute(at, 4), box: new THREE.BufferAttribute(box, 4) };
  }
  empty(q) { const r = this.r, a = r.getClearAlpha(); r.getClearColor(TINT); r.setClearColor(0, 0); r.setRenderTarget(q); r.clear(true, false, false); r.setClearColor(TINT, a); }
  /** A clean start. dew: 1 in the early morning. */
  clear(dew = 0) { this.rest(); SKY.value.set(0, 0, 0, 0); if (!this.win) return; this.win.wIn.value.set(0, 1, 0, 0); this.empty(this.water); this.empty(this.dirt); this.damp = 0.7 * dew; this.dew = dew; this.first = true; }
  /** Whoever gets in finds the glass as wet as it would be by now: sown in four pictures, a quarter in each. */
  seed() {
    if (this.sow === 4) { this.empty(this.water); this.runs = []; } const k = Math.min(1, this.damp * 1.25), dew = this.dew || 0; if (k < 0.03) { this.sow = 0; return; } this.sow--; for (const w of this.panes) { for (let n = 2500 * w.much * k | 0; n > 0; n--) this.dot(w, lerp(w.u0, w.u1, rnd()), lerp(w.v0, w.v1, rnd()), w.r * (dew ? 1 + 0.5 * rnd() : 1 + 2.4 * rnd() ** 3), 0.25 + 0.85 * rnd()); if (this.sow) continue; this.add(w, (w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2, w.W / 2 + 0.004, 0, 0, w.H / 2 + 0.004, MIST, dew ? 1.1 * dew : 0.7 * k, 1); if (!dew) for (let n = 26 * w.much / 0.3 * k * rnd() | 0; n > 0; n--) this.run(w, lerp(w.u0, w.u1, rnd()), lerp(w.v0, w.v1, rnd()), 0.003 + 0.0025 * rnd()); }
    if (!this.sow) this.dew = 0; this.breath = Math.max(this.breath, 0.6 * smooth(0.5, 1, k) * (dew ? 0 : 1)); this.idle = 0;
  }
  // a stamp on the window w, in metres on her: its middle, half its width and half its height as vectors
  add(w, u, v, au, av, bu, bv, what, much, c0, c1, c2, c3, to = this.W) { const f = w.f; to.add(w.ox + (u - w.u0) * f, w.oy + (v - w.v0) * f, au * f, av * f, bu * f, bv * f, what, much, c0, c1, c2, c3); }
  dot(w, u, v, r, m) { this.add(w, u, v, r, 0, 0, r, DROP, m); }
  /** A drop that is drawn out along (du, dv). */
  dash(w, u, v, du, dv, long, wide, m) { this.add(w, u, v, du * long, dv * long, -dv * wide, du * wide, DROP, m); }
  splash(w, u, v, du, dv, r, m) { const l = 1 + 0.8 * rnd(); this.add(w, u, v, dv * r, -du * r, du * r * l, dv * r * l, SPLAT, m, rnd(), 0, 0, 0, this.M); }
  /** A drop heavy enough to run. */
  run(w, u, v, r) { if (this.runs.length < this.most) this.runs.push({ w, u, v, r: Math.max(r, 1.25 * w.r), s: 0, want: 0, go: 0.2 * rnd(), way: 0.004 * rnd(), du: 0, dv: -1, mu: u, mv: v }); }

  /** Once a picture, after the physics. dt: seconds. t: the truck. The rest as for the windscreen. */
  update(dt, t, { rain = 0, first = 0, cab = false, cam, sky, seen }) {
    const K = SKY.value, W = this.win; if (dt) { if (this.first) { this.first = false; if (rain > 0.1) { K.set(1, 0, 1, 0.8); this.damp = 1; this.dew = 0; } } const pour = smooth(0, 0.25, rain); K.x = Math.max(0, K.x + clamp(pour - K.x, -dt / 9, dt / 2.5)); if (K.x > 0) K.y = (K.y + dt) % 1000; K.z = clamp(K.z + dt * (rain > 0.02 ? Math.min(1, rain * 2) / 5 : -1 / 45), 0, 1); K.w = clamp(K.w + dt * (rain > 0.02 ? rain / 24 : -1 / 260), 0, 1); this.model.U.blown.value = clamp(BLOW * (t.speed || 0) * Math.abs(t.speed || 0) / 9.8, -1.8, 1.8); }
    if (!W) return; const sits = cab && !!cam; W.wIn.value.x = +sits; for (const q of this.meshes) q.renderOrder = sits ? 7 : 0;
    if (sits) { if (sky) W.wSky.value.copy(sky); W.wSeen.value = seen; const m = MAT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.model.shell.matrixWorld).elements; W.wX.value.fromArray(m, 0); W.wY.value.fromArray(m, 4); W.wZ.value.fromArray(m, 8); }
    if (!dt) { if (sits && !this.sitting) { this.sitting = true; this.sow = 4; } if (sits && this.sow) { this.seed(); this.stamp(true); } return; } const v = t.speed || 0, fast = Math.abs(v), up = t.up ?? 1, R = t.R, some = (k) => (k = k * dt) + rnd() | 0, dry = rain < 0.02;
    this.damp = clamp(this.damp + dt * (dry ? -1 / 42 : Math.min(1, rain * 2) / 14), 0, 1); this.breath = clamp(this.breath + dt * (dry ? -1 / 35 : smooth(0.2, 0.7, rain) / 70), 0, 1); this.fresh = Math.max(0, this.fresh - dt / (dry ? 55 : 400)); if (this.damp < 0.08) this.dew = 0; if (!sits && this.sitting) this.sitting = false; else if (sits && !this.sitting) { this.sitting = true; this.sow = 4; } if (sits && this.sow) this.seed();
    // which way a drop is pulled on each window: by its weight, as she stands, and by the wind of driving; and how much rain it gets: more on the side that looks at the sky
    for (const w of this.panes) { const s = w.side; w.gu = s ? -9.8 * R[5] - BLOW * v * fast : -9.8 * R[3] + 0.02 * v * fast * Math.sin(K.y * 0.9); w.gv = -9.8 * R[4] * (s ? 1 : 1 - 0.45 * smooth(5, 16, fast)); w.G = Math.max(0.5, Math.hypot(w.gu, w.gv)); w.sky = s ? s * R[3] : -R[5]; w.rain = rain * clamp((s ? 0.62 : 0.50) + 0.022 * fast + 1.6 * w.sky, 0, 1.8); }
    if (sits) this.fall(dt, rain, first, fast, dry, some); this.dirty(dt, t, v, fast, rain, some); if (sits) this.flow(dt, fast, dry); this.stamp(sits);
  }
  /** What lands, and what goes again. */
  fall(dt, rain, first, fast, dry, some) {
    const long = 1 + 0.11 * fast, thin = 1 / Math.sqrt(long), far = smooth(9, 16, fast); let mist = 0; if (rain > 0.02 && (this.thin += dt) > 0.25) { mist = this.thin; this.thin = 0; } for (const w of this.panes) { const U = () => lerp(w.u0, w.u1, rnd()), V = () => lerp(w.v0, w.v1, rnd()); if (w.rain > 0.004 || first > 0.01) {
      const du = w.gu / w.G, dv = w.gv / w.G, wind = Math.min(1, Math.abs(w.gu) / w.G), n = w.rain * w.much; for (let k = some(1100 * n * (1 + 0.04 * fast)); k > 0; k--) { const r = w.r * (1 + 2.4 * rnd() ** 3); if (w.side && fast > 3) this.dash(w, U(), V(), du, dv + 0.10 * (rnd() - 0.5), r * long * lerp(1, 0.6 + 2.2 * rnd() ** 3, far), r * thin * lerp(1, 0.72, far), lerp(0.55, 0.24, far) + 0.6 * rnd()); else this.dot(w, U(), V(), r, 0.55 + 0.6 * rnd()); }
      for (let k = some(5 * first * w.much / 0.3); k > 0; k--) { const u = U(), v = V(); this.dot(w, u, v, 0.0052 + 0.003 * rnd(), 1.15); if (rnd() < 0.5) this.run(w, u, v, 0.0045); }
      for (let k = some(15 * n * (1 + 0.20 * fast)); k > 0; k--) { const e = rnd(); if (e < 0.55 * wind) this.run(w, w.gu < 0 ? w.u1 - 0.03 * rnd() : w.u0 + 0.03 * rnd(), V(), 0.0026 + 0.0022 * rnd()); else if (e < 0.6) this.run(w, U(), w.v1 - 0.02 * rnd(), 0.0032 + 0.0026 * rnd()); else this.run(w, U(), V(), 0.0032 + 0.0026 * rnd()); } }      // from the gutter down, or at speed from the front edge back
      if (mist) this.add(w, (w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2, w.W / 2 + 0.004, 0, 0, w.H / 2 + 0.004, MIST, mist * 0.12 * Math.min(1.2, w.rain * 1.6) * (1 - 0.72 * far), 1);
      if (dry && this.damp > 0.04) for (let k = some(38 * w.much / 0.3 * smooth(0, 0.4, this.damp)); k > 0; k--) { const r = w.r * (1.1 + 1.5 * rnd() ** 2); this.add(w, U(), V(), r, 0, 0, r, RING, 0.10 + 0.16 * rnd(), 0, 0, 0, 0, this.M); } }
  }
  /** What comes up from below, and what the rain takes off again. The front wheels throw along the flank, the rear ones on to the last windows. */
  dirty(dt, t, v, fast, rain, some) {
    const L = this.panes, H = t.wheel, low = (w, k) => w.v0 + w.H * rnd() ** k; if (H) for (const w of L) { const front = w.z > -1.1, i = w.side < 0 ? 1 : 0, W = w.side ? H[front ? i : i + 2] : H[2 + (rnd() < 0.5)], wade = Math.min(1, (W?.wade || 0) * 4), kick = wade * smooth(2, 9, fast) * (w.side ? 1 : 0.35); if (kick < 0.02) continue; const f = v < 0 ? 1 : -1;
      for (let k = some(70 * kick * w.W); k > 0; k--) { const u = lerp(w.u0, w.u1, rnd()), y = low(w, 2.6 - 1.4 * kick), a = 0.55 + 0.7 * rnd(), du = w.side ? f * Math.cos(a) : 0.5 * (rnd() - 0.5), dv = Math.sin(a), r = 0.0035 + 0.0085 * rnd() ** 2; this.dash(w, u, y, du, dv, r * (1.4 + rnd()), r, 1.1); this.splash(w, u + 0.004 * rnd(), y, du, dv, r * (0.8 + 0.5 * rnd()), 0.35 + 0.45 * rnd()); for (let c = 2 + 5 * rnd() | 0; c > 0; c--) { const e = r * (2 + 7 * rnd()), q = r * (0.16 + 0.30 * rnd()); this.splash(w, u + du * e + 0.006 * (rnd() - 0.5), y + dv * e + 0.006 * (rnd() - 0.5), du, dv, q, 0.6); } if (rnd() < 0.6) this.run(w, u, y, 0.0032 + 0.003 * rnd()); this.fresh = 1; this.damp = Math.max(this.damp, 0.25); } }
    const slap = smooth(0.05, 0.22, t.wash || 0) * smooth(1.5, 3.5, fast); if (slap > 0.02) for (const w of L) if (w.side && w.z > -1.1) { this.damp = Math.max(this.damp, 0.8); this.fresh = 1; const u = (w.u0 + w.u1) / 2, y = (w.v0 + w.v1) / 2; if (some(8 * slap)) this.add(w, u, y, w.W / 2, 0, 0, w.H / 2, MIST, 0.26 * slap, 1); if (some(6 * slap)) this.add(w, u, y, w.W / 2, 0, 0, w.H / 2, HAZE, 0.22 * slap, rnd(), 0, 0, 0, this.M); for (let k = some(150 * slap * w.W); k > 0; k--) this.dot(w, lerp(w.u0, w.u1, rnd()), lerp(w.v0, w.v1, rnd()), 0.002 + 0.005 * rnd() ** 2, 0.9); for (let k = some(24 * slap * w.W); k > 0; k--) this.run(w, lerp(w.u0, w.u1, rnd()), lerp(w.v0, w.v1, rnd()), 0.003 + 0.003 * rnd()); }      // the bow wave comes round the windscreen posts
    const deep = t.depth || 0; for (const w of L) if (deep > w.v0 + 0.01) { const y = Math.min(w.v1, deep), h = (y - w.v0) / 2; this.damp = 1; this.add(w, (w.u0 + w.u1) / 2, w.v0 + h, w.W / 2, 0, 0, h, FADE, 0.10); this.add(w, (w.u0 + w.u1) / 2, w.v0 + h, w.W / 2, 0, 0, h, MIST, 0.09, 1); this.add(w, (w.u0 + w.u1) / 2, w.v0 + h, w.W / 2, 0, 0, h, WASH, 0.06, 0, 0, 0, 0, this.M); for (let k = some(40 * w.W); k > 0; k--) this.run(w, lerp(w.u0, w.u1, rnd()), y - 0.01 * rnd(), 0.004); }      // she stands in it up to the glass
    // as much as she is getting dirty elsewhere
    const got = this.was === null ? 0 : Math.max(0, t.mud - this.was), more = this.dusty === null ? 0 : Math.max(0, (t.dust || 0) - this.dusty); this.was = t.mud; this.dusty = t.dust || 0; const K = SKY.value; if (got || more) { K.w = Math.max(0, K.w - 2.2 * got - 1.6 * more); this.slow += got * 0.8 + more; if (this.slow > 0.04) { this.all(this.M, DUSTY, Math.min(0.5, this.slow * 1.5)); this.slow = 0; } }
    this.splat += got * 900 * smooth(1.5, 6, fast + 0.25 * Math.abs(t.wheelSlip || 0)); while (this.splat > 1) { this.splat--; const w = L[rnd() * L.length | 0]; if (!w.side && rnd() < 0.4) continue; const y = low(w, 2.2), u = w.side ? lerp(w.u0, w.u1, rnd() ** 1.3) : lerp(w.u0, w.u1, rnd()), a = 0.5 + 0.9 * rnd(), r = 0.002 + 0.011 * rnd() ** 3, du = w.side ? -Math.cos(a) : 0, dv = w.side ? Math.sin(a) : 1; this.splash(w, u, y, du, dv, r, 0.9); this.fresh = 1; for (let c = 3 * rnd() | 0; c > 0; c--) this.splash(w, u + du * r * (1 + 4 * rnd()), y + dv * r * (1 + 4 * rnd()), du, dv, r * 0.3, 0.9); }
    if (rain > 0.02 && (this.rinse = (this.rinse || 0) + dt) > 1) { this.all(this.M, WASH, 0.06 * Math.min(1, rain * 1.3)); this.rinse = 0; }
  }
  all(to, what, much) { const { x, y } = this.box.value; to.add(0, y / 2, x / 2, 0, 0, y / 2, what, much); }
  /** Drops that run: where weight and wind pull them, in fits and starts. They take along what lies in their way, grow, leave small ones behind, and two that meet go on as one. */
  flow(dt, fast, dry) {
    const L = this.runs, keep = [], hold = this.damp > 0.3, near = this.near; this.turn = (this.turn + 1) % 4; if (this.turn & 1) { near.fill(0); for (let i = 0; i < L.length; i++) { const a = L[i], k = (this.panes.indexOf(a.w) * 977 + Math.floor(a.u * 110) * 31 + Math.floor(a.v * 90) * 397) & 511, b = L[near[k] - 1]; if (b && b.w === a.w && Math.abs(a.u - b.u) < 0.009 && Math.abs(a.v - b.v) < 0.011) { b.r = Math.min(0.0068, Math.cbrt(a.r ** 3 + b.r ** 3)); b.go = 0; a.gone = true; } else near[k] = i + 1; } }
    for (const d of L) {
      if (d.gone) continue; const w = d.w, G = Math.min(32, w.G), wind = w.side ? Math.min(1, Math.abs(w.gu) / w.G) : 0, least = 0.0026 * Math.sqrt(9.8 / Math.min(45, w.G));      // least: the lightest drop that moves
      if ((d.go -= dt) < 0) { d.go = (0.08 + 0.5 * rnd() ** 2) * (1 - 0.5 * wind); d.want = Math.max(0, d.r - least) * (rnd() < 0.22 * (1 - wind) ? 0 : 6 + 32 * rnd()) * G / 9; const e = 0.9 * (rnd() - 0.5) * (rnd() < 0.5 ? 1 : 0.25) * (1 - 0.72 * wind); d.du = (w.gu - w.gv * e) / w.G; d.dv = (w.gv + w.gu * e) / w.G; const l = Math.hypot(d.du, d.dv) || 1; d.du /= l; d.dv /= l; }      // e: aside, so the track gets crooked
      d.s += (d.want - d.s) * Math.min(1, dt * 14); const s = d.s * dt, u = d.u, v = d.v, { du, dv } = d; d.u += du * s; d.v += dv * s; d.r = Math.min(0.0062, d.r + s * 0.0032); d.way -= s;
      if (d.way < 0) { const e = 0.20 + 0.22 * rnd(), r = Math.max(d.r * e * 1.35, 1.1 * w.cell); d.way = (0.0045 + 0.010 * rnd()) * (1 + 1.2 * wind); if (wind > 0.5 && fast > 3) this.dash(w, u - du * d.r * 5, v - dv * d.r * 5, du, dv, d.r * (1.5 + 3 * rnd()), r * 0.75, 0.7); else this.dot(w, u - du * d.r * 3.2 + (rnd() - 0.5) * d.r, v - dv * d.r * 3.2, r, 0.8); d.r *= 1 - 0.06 * e; }
      if (d.u < w.u0 - 0.004 || d.u > w.u1 + 0.004 || d.v < w.v0 - 0.004 || d.v > w.v1 + 0.004) { d.end = (d.end ?? 1) - dt / 0.14; d.u = clamp(d.u, w.u0 - 0.004, w.u1 + 0.004); d.v = clamp(d.v, w.v0 - 0.004, w.v1 + 0.004); } const tail = d.r * (1.8 + Math.min(4 + 9 * wind, d.s * (26 + 44 * wind))), h = (tail + 2.3 * d.r + s) / 2, b = d.r * 1.25, x = d.u - du * (h - 1.15 * d.r), y = d.v - dv * (h - 1.15 * d.r); this.add(w, x, y, -dv * b, du * b, du * h, dv * h, RUN, 1.05 * Math.max(0, d.end ?? 1), d.r * w.f, tail * w.f, b * w.f, h * w.f);
      if (d.end <= 0) continue; if (!this.turn) { const X = d.u - d.mu, Y = d.v - d.mv, l = Math.hypot(X, Y); if (l > 0.0008) { this.add(w, d.u - X / 2, d.v - Y / 2, -Y / l * d.r, X / l * d.r, X * 0.5 + X / l * d.r, Y * 0.5 + Y / l * d.r, TRACK, 0.85, 0, 0, 0, 0, this.M); d.mu = d.u; d.mv = d.v; } } if (d.s > 0.0005 || d.want > 0 || hold) keep.push(d); else if (dry) this.add(w, d.u, d.v, d.r, 0, 0, d.r, RING, 0.22, 0, 0, 0, 0, this.M);
    } this.runs = keep; if (this.W.n) this.idle = 0; else this.idle += dt; if ((this.acc += dt) > 0.25 && this.idle < 70) { this.all(this.W, FADE, 1 - Math.exp(-this.acc / (dry ? 14 : lerp(10, 5, smooth(4, 16, fast))))); this.acc = 0; }      // it does not stay for ever: some runs off, some dries
  }
  stamp(sits) { const r = this.r, a = r.autoClear; r.autoClear = false; if (sits) this.W.draw(r, this.water); else this.W.n = 0; this.M.draw(r, this.dirt); r.autoClear = a; const q = this.win.wIn.value; q.z = this.breath; q.w = this.fresh; r.setRenderTarget(null); }
}
const TINT = new THREE.Color(), MAT = new THREE.Matrix4(), EYE = new THREE.Vector3();
