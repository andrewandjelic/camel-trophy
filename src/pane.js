/* The windscreen of the truck one drives: rain, mud and brown water on the glass, and the wipers that clear it.
 * What lies on the glass is kept in two pictures of it, seen square on. `water`: how high the water stands (red), and how misty the glass is between the drops (green). `mud`: how much of the glass it covers (red), and how much of that is fresh (green).
 * Whatever happens is stamped into them: a drop once, when it lands; those that run down, the blades and the splashes as they go. So thousands of drops can lie there and cost nothing, and what a blade has wiped away is gone until something new lands.
 * The glass itself then reads both pictures (LOOK). A drop is a small lens: in it one sees the forest upside down, taken from the last picture on the screen.
 * Places on the glass in metres: x to the left of the truck, y upwards from the lower edge. */
import * as THREE from 'three';
import { clamp, lerp, smooth, PLAIN } from './world.js'; import { Windows } from './windows.js'; import { ask } from './early.js';
const PI = Math.PI, rnd = Math.random, WIDE = 2048, FULL = 0.10;      // WIDE: how many cells the pictures are wide. FULL: water higher than this is a drop

/** The wipers. at: where the spindles are across the glass, y: how far above its lower edge. d: 1, the blade rests with its tip towards the right of the truck; -1, towards the left. rest: the angle it then makes with the lower edge; turn: how far it swings.
 * arm: from the spindle to the middle of the blade, long: the blade, off: how far it runs ahead of its arm. Read off photographs; the angles are ASSUMED so that the blades stay on the glass. */
export const WIPERS = {
  110: { at: [0.389, -0.164], y: -0.027, d: [1, 1], rest: 0.07, turn: 2.15, arm: 0.243, long: 0.325, off: 0.044 },
  disco: { at: [0.430, -0.180], y: -0.035, d: [1, 1], rest: 0.06, turn: 1.90, arm: 0.330, long: 0.440, off: 0.052 },
  wildcat: { at: [0.235, -0.355], y: -0.028, d: [1, -1], rest: 0.96, turn: 1.55, arm: 0.255, long: 0.330, off: 0.010 },
};
WIPERS[90] = WIPERS[110];
/** Draws them at rest. S(y, q, d): the plane of the windscreen in the measures of the bodywork, q0: where the glass begins in it. What moves is of the material `wiper`, see swing(). */
export function wipers(k, S, q0, kind) {
  const W = WIPERS[kind], [s0, s1] = [S(0, 0, 0), S(0, 1, 0)], lean = Math.atan2(s1[2] - s0[2], s1[1] - s0[1]); W.at.forEach((x, i) => {
    const s = W.d[i], c = Math.cos(W.rest), n = Math.sin(W.rest), P = (u, v, e) => S(x + s * (v * n - u * c), q0 + W.y + u * n + v * c, -e), bar = (m, u, v, e, l, w, h, r = 0.0015) => k.box(m, l, w, h, ...P(u, v, e), r, -lean, 0, -s * W.rest), a = W.arm, o = W.off, L = W.long;      // u: along the blade, v: ahead of it, e: out from the glass
    k.cyl('scr', 0.013, 0.022, ...P(0, 0, 0.004), 'z', 10); k.cyl('wiper', 0.0145, 0.012, ...P(0, 0, 0.022), 'z', 10, 0.0115);      // spindle and cap
    k.tube('wiper', [P(0, 0, 0.024), P(a * 0.34, o * 0.35, 0.031), P(a - 0.022, o, 0.0235), P(a, o, 0.0195)], 0.0040, 5, 0.03); bar('wiper', a * 0.24, o * 0.24, 0.0285, a * 0.40, 0.0115, 0.008);      // the arm, and the box with its spring
    bar('wiper', a, o, 0.0165, 0.026, 0.010, 0.008); bar('wiper', a, o, 0.0125, L * 0.56, 0.0055, 0.0045); for (const e of [-1, 1]) bar('wiper', a + e * L * 0.27, o, 0.0085, L * 0.36, 0.0050, 0.0035);      // clip, yoke, and the two smaller ones under it
    bar('wiper', a, o, 0.0045, L, 0.0060, 0.0050, 0.001); bar('wiper', a, o, 0.0012, L, 0.0022, 0.0032, 0);      // the rubber: its back, and the lip on the glass
  });
}
/** The plane of a truck's windscreen, from its two lower and two upper corners: O the middle of the lower edge, Y up along it, H its height, W its width; and its wipers. */
export function planeOf(geo, kind) {
  const p = geo.attributes.position, u = geo.attributes.uv, at = (a, b) => { let k = 0, e = 9; for (let i = 0; i < p.count; i++) { const d = Math.hypot(u.getX(i) - a, u.getY(i) - b); if (d < e) { e = d; k = i; } } return new THREE.Vector3().fromBufferAttribute(p, k); };
  const [A, B, C, D] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], O = A.clone().add(B).multiplyScalar(0.5), Y = C.clone().add(D).multiplyScalar(0.5).sub(O), H = Y.length(); Y.divideScalar(H); return { O, Y, H, W: Math.abs(B.x - A.x), top: Math.abs(C.x - D.x), w: WIPERS[kind] };
}
/** The blades turn in the vertex shader, so they stay part of the bodywork and give way with it when it is dented. U.wipe: at, where the spindles are (x of the first, x of the second, y, z); turn, how far each has turned, and which way the glass leans; cut, what is left of this place belongs to the first. */
export const still = () => ({ at: { value: new THREE.Vector4() }, turn: { value: new THREE.Vector4(0, 0, 1, 0) }, cut: { value: 0 } });
export function swing(m, W) {
  const f = m.onBeforeCompile, c = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { f(s, r); Object.assign(s.uniforms, { uSpin: W.at, uTurn: W.turn, uCut: W.cut });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform vec4 uSpin, uTurn; uniform float uCut; vec3 swung(vec3 v) { float a = position.x > uCut ? uTurn.x : uTurn.y, c = cos(a), s = sin(a), y = v.y*uTurn.z-v.z*uTurn.w, n = v.y*uTurn.w+v.z*uTurn.z; vec2 q = vec2(c*v.x-s*y, s*v.x+c*y); return vec3(q.x, q.y*uTurn.z+n*uTurn.w, n*uTurn.z-q.y*uTurn.w); }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = swung(objectNormal);')
      .replace('#include <project_vertex>', '{ vec3 o = vec3(position.x > uCut ? uSpin.x : uSpin.y, uSpin.zw), gone = transformed-position; transformed = o+swung(position-o)+gone; }\n#include <project_vertex>'); };
  m.customProgramCacheKey = () => c.call(m) + 'swing'; return m;
}

// ---------- stamps ----------
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), box = { value: new THREE.Vector2(1.4, 0.4) };
/** Many small rectangles, drawn into one of the pictures in the order in which they were added: what they carry is added to what is there, after that has been weakened by their alpha. So the same stroke can wipe away and draw anew. */
export class Stamps {
  constructor(n, look, uniforms = {}) {
    this.n = 0; this.max = n; this.A = new Float32Array(n * 12); const b = this.b = new THREE.InstancedInterleavedBuffer(this.A, 12).setUsage(THREE.DynamicDrawUsage), g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['a', 'b', 'c'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { box, ...uniforms },
      vertexShader: 'attribute vec4 a, b, c; uniform vec2 box; varying vec2 p, q; varying vec4 vB, vC; void main(){ p = position.xy; vB = b; vC = c; q = a.xy + a.zw*p.x + b.xy*p.y*(b.z > 1.5 && b.z < 2.5 ? 1.+c.z*p.x : 1.); gl_Position = vec4(q.x/box.x*2., q.y/box.y*2.-1., 0., 1.); }',
      fragmentShader: `varying vec2 p, q; varying vec4 vB, vC; float ha(float x){ return fract(sin(x*12.9898)*43758.5453); } float no(float x){ float i = floor(x), f = fract(x); return mix(ha(i), ha(i+1.), f*f*(3.-2.*f)); } float no2(vec2 v){ vec2 i = floor(v), f = fract(v); f *= f*(3.-2.*f); float k = i.x+i.y*57.; return mix(mix(ha(k), ha(k+1.), f.x), mix(ha(k+57.), ha(k+58.), f.x), f.y); }\n${look}` })); this.mesh.frustumCulled = false;
  }
  /** Middle x, y; half its width as a vector (ux, uy), half its height (vx, vy); what it is, how strong; and what else that needs. */
  add(x, y, ux, uy, vx, vy, what, much, c0 = 0, c1 = 0, c2 = 0, c3 = 0) { if (this.n < this.max) this.A.set([x, y, ux, uy, vx, vy, what, much, c0, c1, c2, c3], 12 * this.n++); }
  dot(x, y, r, what, much, c0, c1) { this.add(x, y, r, 0, 0, r, what, much, c0, c1); }
  all(what, much, c0, c1) { const { x, y } = box.value; this.add(0, y / 2, x / 2, 0, 0, y / 2, what, much, c0, c1); }
  draw(r, to) { if (!this.n) return; this.g.instanceCount = this.n; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * 12); this.b.needsUpdate = true; this.n = 0; r.setRenderTarget(to); r.render(this.mesh, cam); }
}
const DROP = 0, RUN = 1, BLADE = 2, HEAP = 3, FADE = 4, MIST = 5, FILM = 5, WAVE = 6, SNOW = 7;
export const WATER = `void main(){ float k = vB.z, m = vB.w, r = dot(p, p); vec4 o = vec4(0.);
    if (k < .5) { float f = max(1.-r, 0.); o.r = m*f*f; }                                                                      // a drop that lands
    else if (k < 1.5) {                                                                                                       // one that runs. vC: its radius, its tail, half the width and half the length of the stamp
      float s = vC.w-1.15*vC.x-p.y*vC.w, t = p.x*vC.z, b = vC.x*mix(1., .40, smoothstep(0., vC.y, s)), d = t*t/(b*b)+(s < 0. ? s*s/(vC.x*vC.x) : 0.), f = max(1.-d, 0.);
      o = vec4(m*f*(1.-smoothstep(vC.y*.55, vC.y, s)), 0., 0., s < 0. ? smoothstep(1.5, 1.1, d) : smoothstep(1.2, 1., abs(t)/vC.x)); }
    else if (k < 2.5) { float w = no(p.x*70.+vC.x); o.a = m*(1.-smoothstep(.985, 1., abs(p.x)))*(1.-.7*smoothstep(.86, .97, w)); }      // a blade: it takes all with it but what the worn places of the rubber leave
    else if (k < 3.5) { float f = max(1.-p.y*p.y, 0.); o.r = m*f*f*(.35+.9*no(p.x*13.+vC.x))*smoothstep(1., .93, abs(p.x)); }      // what it pushes along
    else if (k < 4.5) o.a = m;
    else { float f = max(1.-r, 0.); o.g = m*(vC.x > .5 ? 1. : f*f); }                                                           // mist, in a patch or all over
    gl_FragColor = o; }`;
const MUD = `uniform sampler2D film; uniform vec2 box; void main(){ float k = vB.z, m = vB.w, r = length(p); vec4 o = vec4(0.);
    if (k < .5) { float a = atan(p.y, p.x), s = vC.x*6.28, e = r*(1.+.10*sin(a*3.+s)+.09*sin(a*5.+s*3.)+.10*sin(a*9.+s*7.)+.07*sin(a*17.+s*5.)), c = m*smoothstep(.84, .70, e)*(.66+.34*no2(q*520.))*(.80+.20*smoothstep(.2, .7, e)); o = vec4(c, c*vC.y, 0., c); }      // a splat. vC: chance, how fresh
    else if (k < 1.5) { float s = vC.w-1.15*vC.x-p.y*vC.w; o.a = m*smoothstep(1.2, .7, abs(p.x)*vC.z/vC.x)*step(-vC.x, s); }      // water that runs takes some along
    else if (k < 2.5) { float w = no(p.x*46.+vC.x*3.); o.a = m*(1.-smoothstep(.985, 1., abs(p.x)))*(1.-.75*smoothstep(.62, .95, w)); }
    else if (k < 3.5) { float f = max(1.-p.y*p.y, 0.), c = m*f*smoothstep(.25, .8, no(p.x*17.+vC.x)*f)*smoothstep(1., .9, abs(p.x)); o = vec4(c, c*vC.y, 0., c); }      // the dirt they push together
    else if (k < 4.5) o.a = m;
    else if (k < 5.5) { float c = m*texture2D(film, vec2(q.x/box.x+.5, q.y/box.y)).a; o = vec4(c, 0., 0., c); }      // dust
    else if (k > 6.5) { float a = atan(p.y, p.x), t = vC.x*6.28, c = m*smoothstep(.95, .55, r*(1.+.12*sin(a*3.+t)+.10*sin(a*7.+t*3.)+.08*sin(a*13.+t*5.))); o = vec4(c*.5, c, 0., c); }      // snow. Twice as fresh as anything wet: that is how LOOK knows it
    else { float n = no2(vec2(q.x*70.+vC.x*50., q.y*9.+vC.x*9.))*.6+no2(vec2(q.x*190.+vC.x*90., q.y*24.))*.4, c = m*smoothstep(.25, .85, n+.35*(1.-q.y/box.y)); o = vec4(c, c*.75, 0., c); }      // what brown water leaves behind when it runs off
    gl_FragColor = o; }`;

// ---------- the glass ----------
const HEAD = `uniform sampler2D gWater, gMud, gSeen; uniform vec4 gBox, gC0, gCx, gCy, gWave, gHide; uniform vec3 gO, gY, gSky; uniform highp sampler3D uGrain;
    /** What one sees through a place on the glass, out of focus: the last picture on the screen. Never anything beside the glass or the mirror in front of it (gHide), or a drop would show the roof. */
    vec3 seen(vec2 q, float l) { q = clamp(q, vec2(-.455*gBox.x, .05*gBox.y), vec2(.455*gBox.x, .94*gBox.y)); vec2 m = abs(q-gHide.xy)-gHide.zw; if (max(m.x, m.y) < 0.) q.y = gHide.y-gHide.w; vec4 c = gC0+gCx*q.x+gCy*q.y; return textureLod(gSeen, c.xy/c.w*.5+.5, l).rgb; }
    vec4 over(vec4 a, vec3 c, float k) { return vec4(mix(a.rgb, c, k), 1.-(1.-a.a)*(1.-k)); }`;
const LOOK = `{ vec2 q = vec2(vPane.x, dot(vPane-gO, gY)), uv = vec2(q.x/gBox.x+.5, q.y/gBox.y), e = gBox.zw; float in1 = gl_FrontFacing ? 0. : gWave.z, px = max(fwidth(q.x), fwidth(q.y)); vec4 n = textureLod(uGrain, vec3(q*9., .37), 0.), n2 = textureLod(uGrain, vec3(q*9., .81), 0.);
      vec4 sum = vec4(outgoingLight*diffuseColor.a, diffuseColor.a); vec3 lit = (reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb, .01);
      // water. Its edge is never quite round
      vec2 w = uv+(vec2(n.g, n2.g)-.5)*vec2(.0024, .0034)/gBox.xy; vec2 o = texture2D(gWater, w).rg; float h = o.r, clear = 1.-smoothstep(.0026, .0050, px);
      vec2 g = .5*vec2(texture2D(gWater, w+vec2(e.x,0.)).r-texture2D(gWater, w-vec2(e.x,0.)).r, texture2D(gWater, w+vec2(0.,e.y)).r-texture2D(gWater, w-vec2(0.,e.y)).r)*(.00068/(e.x*gBox.x));
      float T = smoothstep(${FULL.toFixed(2)}, ${(FULL + 0.05).toFixed(2)}, h)*clear; g *= 1.7/sqrt(max(h-${FULL.toFixed(2)}, 0.)+.012); float l = length(g), s = l/sqrt(1.+l*l); g *= s/max(l, 1e-4);
      if (in1 > .5) {
        float mist = clamp(o.g, 0., 1.)*clear; if (mist > .01) { vec2 f = q*vec2(7., 3.2)+vec2(0., gWave.y*.42); f = vec2(textureLod(uGrain, vec3(f, .55), 0.).r, textureLod(uGrain, vec3(f, .05), 0.).a)-.5; sum = over(sum, mix(seen(q+f*vec2(.07, .10)*mist, 1.1)*(1.03+.35*f.x), gSky*.55, .30*smoothstep(1., 1.6, o.g)), .80*mist); }      // a film of water that streams down: one sees through it, but nothing keeps its shape
        if (T > .01) { vec2 to = q+g*.40; vec3 c = seen(to, 1.6); c = mix(c, gSky, .75*smoothstep(.55, 1.15, to.y/gBox.y)*smoothstep(.15, .6, g.y)); sum = over(sum, c*(1.12-.90*smoothstep(.70, 1., s)), T*.95); }      // towards its lower edge a drop shows what is above the roof: the sky
      }
      #ifdef USE_ENVMAP
      else if (T > .01) { vec3 N = inverseTransformDirection(normal, viewMatrix), E = inverseTransformDirection(geometryViewDir, viewMatrix), M = normalize(N-vec3(g.x, gY.y*g.y, gY.z*g.y)*1.1); sum.rgb += T*textureLod(envMap, envMapRotation*reflect(-E, M), 1.).rgb*envMapIntensity*(.06+.6*pow(1.-max(dot(M, E), 0.), 4.)); }
      #endif
      // mud lies on the glass, so from the cab it hides the water on it. Where it is thin, light comes through
      vec2 mu = texture2D(gMud, uv+(vec2(n.g, n2.g)-.5)*.0016/gBox.xy).rg; float fresh = mu.g/max(mu.r, .02), snow = smoothstep(1.3, 1.8, fresh), M = clamp(mu.r*(1.+snow)*(.86+.28*n.g), 0., .97); vec3 C = mix(mix(vec3(.350,.255,.175), vec3(.150,.062,.030), min(fresh, 1.)), vec3(.72,.76,.82), snow); if (M > .004) sum = over(sum, lit*C*(1.-.35*o.r*T)+in1*seen(q, 3.5)*C*(1.-M)*1.3, M);
      // a wave over the bonnet: a sheet of brown water that tears from the top down and runs off. gWave.w: 1 in the clear lake of 1991, which leaves no mud behind
      if (gWave.x > .004) { float F = gWave.x, t = gWave.y; vec4 a = textureLod(uGrain, vec3(q.x*2.1, q.y*1.0+t*1.25, t*.06), 0.), b = textureLod(uGrain, vec3(q.x*5.5+a.r*.35, q.y*2.1+t*2., .4), 0.), d = textureLod(uGrain, vec3(q.x*15.+a.a*.9, q.y*3.4+t*2.7, .7), 0.); float m = a.r*.45+b.r*.30+d.r*.25, k = smoothstep(.02, .26, 1.55*F-.9*(1.-F)*q.y/gBox.y-.68*(1.-m));
        float foam = smoothstep(.42, .74, a.a*.5+b.a*.5+.35*(F-.6))*smoothstep(.40, .75, d.g)*smoothstep(.35, .70, textureLod(uGrain, vec3(q.x*19.+q.y*5.+a.r*3.1+d.r, q.y*13.-q.x*3.+b.a*2.3+t*3., a.g*.8+b.r*.5), 0.).b); vec3 L = vec3(dot(seen(q+(a.ra-.5)*.3+(d.rg-.5)*.06, 3.6), vec3(.2126,.7152,.0722))), W = mix(mix(vec3(.085,.056,.034), vec3(.285,.205,.138), smoothstep(.28, .72, m)), mix(vec3(.022,.085,.082), vec3(.200,.330,.320), smoothstep(.28, .72, m)), gWave.w)*(lit*1.1+in1*L*1.6); sum = over(sum, mix(W, (lit+in1*L*1.3)*mix(vec3(.52,.47,.40), vec3(.62,.67,.68), gWave.w), foam*mix(.8, .95, gWave.w)), k*.96); }
      diffuseColor.a = sum.a; outgoingLight = sum.rgb/max(sum.a, .001); }
    #include <opaque_fragment>`;

let mine = null;      // the glass of the truck one drives: there is only one
/** The Dutch engine has fired, right before her nose (ned94.js): a black breath over all of the glass, and drops of diesel in it. The wipers do the rest. */
export const soot = (k = 1) => mine?.soot(k);
/** A ball of snow bursts on it, x metres to the left of its middle: a white patch that melts into drops, until the blades come. */
export const snowball = (x = 0) => mine?.snowball(x);
export class Pane {
  constructor(renderer, coarse = false) {
    mine = this; this.r = renderer; this.wide = coarse ? WIDE / 2 : WIDE; const T = (o) => new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    this.water = T({ format: THREE.RGFormat, type: THREE.HalfFloatType }); this.mud = T({ format: THREE.RGFormat, type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.seen = T({ format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.film = { value: null }; this.W = new Stamps(1400, WATER); this.M = new Stamps(500, MUD, { film: this.film }); this.copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = vec4(min(textureLod(t, v, 2.).rgb, vec3(6.)), 1.); }' })); this.copy.frustumCulled = false;
    this.U = { gWater: { value: this.water.texture }, gMud: { value: this.mud.texture }, gSeen: { value: this.seen.texture }, gBox: { value: new THREE.Vector4() }, gC0: { value: new THREE.Vector4() }, gCx: { value: new THREE.Vector4() }, gCy: { value: new THREE.Vector4() }, gWave: { value: new THREE.Vector4() }, gHide: { value: new THREE.Vector4() }, gO: { value: new THREE.Vector3() }, gY: { value: new THREE.Vector3() }, gSky: { value: new THREE.Color() } };
    this.sides = new Windows(renderer, coarse); this.runs = []; this.news = []; this.model = null; this.wipe = { p: 0, on: false, fast: 0, wait: 0, want: 0, load: 0 }; this.rest(); for (const q of [this.W.mesh, this.M.mesh, this.copy]) ask(renderer, q);
  }
  rest() { Object.assign(this, { blur: 0, muck: 0, wave: 0, damp: 0, jet: 0, dust: 0, acc: 0, idle: 0, splat: 0, flock: 0, was: null, t: 0, runs: [], news: [] }); Object.assign(this.wipe, { p: 0, on: false, wait: 0.8, want: 0, load: 0 }); const u = this.model?.U.wipe.turn.value; if (u) u.x = u.y = 0; }
  /** The truck one sits in. Its windscreen gets all this; the ones of other trucks stay as they are, with a painted film of dust. */
  fit(model) {
    this.sides.fit(model); if (this.model === model) return; this.model = model; const m = model.m.screen, mesh = m && model.shell.children.find((c) => c.name === 'screen'); this.mesh = mesh || null; if (!mesh) return;
    const P = this.P = planeOf(mesh.geometry, model.S.kind), h = Math.round(this.wide * P.H / P.W); box.value.set(P.W, P.H); this.water.setSize(this.wide, h); this.mud.setSize(this.wide, h); this.U.gBox.value.set(P.W, P.H, 1 / this.wide, 1 / h); this.U.gO.value.copy(P.O); this.U.gY.value.copy(P.Y); this.film.value = model.m.dirt.map; for (const c of model.shell.children) if (c.name === 'dirt') c.visible = false; { const b = new THREE.Box3(), v = new THREE.Vector3(), a = model.shell.children.find((c) => c.name === 'mirror').geometry.attributes.position; for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) < 0.3) b.expandByPoint(v.fromBufferAttribute(a, i)); this.glass = { c: b.getCenter(new THREE.Vector3()), s: b.getSize(new THREE.Vector3()) }; }
    if (!m.userData.wet) { m.userData.wet = true; const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { f(s, r); Object.assign(s.uniforms, this.U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <opaque_fragment>', LOOK); }; m.customProgramCacheKey = () => k.call(m) + 'wet'; m.needsUpdate = true; }
    const w = P.w, y = P.O.y + P.Y.y * w.y, z = P.O.z + P.Y.z * w.y; model.U.wipe.at.value.set(w.at[0], w.at[1], y, z); model.U.wipe.turn.value.set(0, 0, P.Y.y, -P.Y.z); { const far = (i) => { const e = [w.at[i] + 0.0155, w.at[i] - 0.0155, w.at[i] - w.d[i] * (w.arm + w.long / 2) * Math.cos(w.rest)]; return [Math.min(...e), Math.max(...e)]; }; model.U.wipe.cut.value = (far(0)[0] + far(1)[1]) / 2; }
  }
  /** A clean start: a film of dust, as much as the truck is dirty, and in the early morning dew. */
  clear(mud = 0.1, dew = 0) {
    this.sides.clear(dew); this.rest(); if (!this.mesh) return; const r = this.r, a = r.getClearAlpha(); r.getClearColor(TINT); r.setClearColor(0, 0); for (const q of [this.water, this.mud]) { r.setRenderTarget(q); r.clear(true, false, false); } r.setClearColor(TINT, a); this.dust = Math.min(0.9, 0.12 + mud * 1.1); this.M.all(FILM, this.dust);
    if (dew) { const { W, H } = this.P; for (let i = 0; i < 1390; i++) this.W.dot((rnd() - 0.5) * W, rnd() * H, 0.0018 + 0.0030 * rnd() ** 2, DROP, 0.4 + 0.6 * rnd()); this.W.all(MIST, 1.7 * dew, 1); this.blur = 0.5 * dew; this.damp = dew; this.wipe.wait = 2.5; } this.stamp(); this.r.setRenderTarget(null);
  }
  stamp() { const r = this.r, a = r.autoClear; r.autoClear = false; this.W.draw(r, this.water); this.M.draw(r, this.mud); r.autoClear = a; }
  /** The blade's angle at a moment of its round: 0 at rest, 0.5 at the far end. A crank drives it, so it is slow at both ends. */
  angle(p) { return this.P.w.rest + this.P.w.turn * 0.5 * (1 - Math.cos(2 * PI * p)); }
  /** A place on blade i when it stands at the angle a: u along it from the spindle, v ahead of it. */
  on(i, a, u, v) { const w = this.P.w, s = w.d[i], c = Math.cos(a), n = Math.sin(a); return [w.at[i] + s * (v * n - u * c), w.y + u * n + v * c]; }
  /** A drop big enough to run. */
  run(x, y, r) { if (this.runs.length < 170) this.runs.push({ x, y, r, v: 0, want: 0, go: rnd() * 0.2, n: rnd() * 99, way: 0.004 * rnd(), dx: 0, dy: -1 }); }
  /** One splat of mud, with crumbs round it. */
  hit(x, y, r, fresh = 1) { const l = 1 + 0.7 * rnd(), a = PI / 2 + 0.9 * (rnd() - 0.5) + (x > 0 ? -0.35 : 0.35), c = Math.cos(a), n = Math.sin(a), e = r * 1.3; this.M.add(x, y, -n * e, c * e, c * e * l, n * e * l, DROP, 0.9 + 0.1 * rnd(), rnd(), fresh); for (let k = 3 + 7 * rnd() | 0; k > 0; k--) { const d = r * (1.2 + 3.2 * rnd()) * (rnd() < 0.7 ? 1 : -0.6), s = r * 2.2 * (rnd() - 0.5), q = r * (0.10 + 0.34 * rnd() ** 2); this.M.add(x + c * d - n * s, y + n * d + c * s, -n * q, c * q, c * q * (1 + 1.4 * rnd()), n * q * (1 + 1.4 * rnd()), DROP, 0.9, rnd(), fresh); } this.muck += 110 * r * r * (Math.abs(x - 0.3) < 0.4 ? 2 : 0.6); }
  /** See soot() above. */
  soot(k) { if (!this.mesh) return; const { P } = this; this.M.all(FILM, 0.9 * k); for (let i = 0; i < 14 * k; i++) this.M.add((rnd() - 0.5) * P.W, P.H * rnd(), 0.14 + 0.14 * rnd(), 0, 0, 0.08 + 0.09 * rnd(), DROP, 0.34, rnd(), 1); for (let i = 0; i < 62 * k; i++) this.hit((rnd() - 0.5) * P.W, P.H * rnd() ** 1.2, 0.002 + 0.016 * rnd() ** 2.4, 1); this.muck = Math.max(this.muck, 0.9); this.wipe.want = Math.max(this.wipe.want, 3); this.wipe.wait = 0.55; }
  snowball(x) { if (!this.mesh) return; const { P, W, M } = this, y = 0.60 * P.H, dot = (X, Y, r, m) => M.add(X, Y, r, 0, 0, r * (0.85 + 0.3 * rnd()), SNOW, m, rnd(), 1); for (let i = 0; i < 9; i++) dot(x + 0.09 * (rnd() - 0.5), y + 0.07 * (rnd() - 0.5), 0.045 + 0.05 * rnd(), 0.75 + 0.25 * rnd()); for (let i = 0; i < 70; i++) { const a = 2 * PI * rnd(), r = 0.10 + 0.24 * rnd() ** 1.6; dot(x + r * Math.cos(a), y + 0.75 * r * Math.sin(a), 0.004 + 0.020 * rnd() ** 2.4, 0.9); } for (let i = 0; i < 7; i++) this.run(x + 0.18 * (rnd() - 0.5), y - 0.06 * rnd(), 0.0042 + 0.003 * rnd()); this.blur = Math.max(this.blur, 0.7); this.muck = Math.max(this.muck, 0.4); this.wipe.want = Math.max(this.wipe.want, 2); this.wipe.wait = 1.5; this.flock = 75; }
  /** Water from the two jets in the bonnet, and three strokes of the wipers. */
  wash() { if (!this.mesh || this.jet > 0) return false; this.jet = 0.9; this.wipe.want = Math.max(this.wipe.want, 3); if (!this.wipe.on) this.wipe.wait = 0.45; return true; }

  /** dt: seconds. t: the truck. o: rain 0..1; first: 0..1, the first drops of a shower, few and fat; cab: one sits behind this glass (gWave.z); cam: the camera; sky: its light. */
  update(dt, t, { rain = 0, first = 0, cab = false, cam: eye, sky }) {
    this.sides.update(dt, t, { rain, first, cab, cam: eye, sky, seen: this.seen.texture }); if (!this.mesh) return; this.mesh.renderOrder = cab ? 7 : 0; const { P, W, M, U } = this; U.gWave.value.z = +cab; if (sky) U.gSky.value.copy(sky); if (cab) { this.mesh.updateWorldMatrix(true, false); const m = MAT.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(MAT2.copy(this.mesh.matrixWorld)); U.gC0.value.set(P.O.x, P.O.y, P.O.z, 1).applyMatrix4(m); U.gCx.value.set(1, 0, 0, 0).applyMatrix4(m); U.gCy.value.set(P.Y.x, P.Y.y, P.Y.z, 0).applyMatrix4(m); { const e = EYE.setFromMatrixPosition(eye.matrixWorld).applyMatrix4(MAT2.invert()), c = this.glass.c, d = AIM.copy(c).sub(e), N = OUT.set(0, -P.Y.z, P.Y.y), k = N.dot(AT.copy(P.O).sub(e)) / N.dot(d); AT.copy(d).multiplyScalar(k).add(e); U.gHide.value.set(AT.x, AT.sub(P.O).dot(P.Y), this.glass.s.x * k * 0.5 + 0.035, this.glass.s.y * k * 0.5 + 0.030); } }
    if (!dt) return; this.t += dt; const v = Math.abs(t.speed || 0), up = t.up ?? 1, some = (k) => (k = k * dt) + rnd() | 0, X = () => (rnd() - 0.5) * P.W, Y = () => rnd() * P.H, w = P.w, q = this.wipe;
    // rain: what a pane this size catches, more of it the faster she drives into it
    const pour = rain * (0.8 + 0.05 * v) * clamp(up * 1.5, 0, 1); this.damp = Math.max(this.damp - dt / 12, Math.min(this.damp + dt * 0.4, smooth(0, 0.15, rain))); for (let k = some(7 * first * clamp(up * 1.5, 0, 1)); k > 0; k--) { const x = X(), y = Y(); W.dot(x, y, 0.0072 + 0.0044 * rnd(), DROP, 1.15); this.blur += 0.010; if (rnd() < 0.6) this.run(x, y, 0.0042 + 0.0020 * rnd()); }
    if (rain > 0.0005) { for (let k = some(1700 * pour); k > 0; k--) { const e = rnd(); W.dot(X(), Y(), 0.0019 + 0.0056 * e ** 3, DROP, 0.55 + 0.6 * rnd()); } for (let k = some(60 * pour); k > 0; k--) W.dot(X(), Y(), 0.05 + 0.10 * rnd(), MIST, 0.24); for (let k = some(34 * pour); k > 0; k--) this.run(X(), P.H * (0.15 + 0.85 * rnd()), 0.0034 + 0.0030 * rnd()); this.blur += dt * 1.5 * pour; }
    // it does not stay for ever: some runs off, some dries
    if (W.n || this.runs.length || q.on) this.idle = 0; else this.idle += dt; if ((this.acc += dt) > 0.25 && this.idle < 70) { const k = this.acc; this.acc = 0; W.all(FADE, 1 - Math.exp(-k / lerp(16, 7, smooth(0, 0.05, rain)))); if (rain > 0.2) M.all(FADE, 0.012 * rain * k / 0.25); }
    if (this.flock > 0) { const k = this.flock / 1.5 | 0; this.flock -= dt; if (this.flock < 45 && (this.flock / 1.5 | 0) < k) { M.all(FADE, 0.12); this.idle = 0; } }      // snow melts, where no blade gets to it, in steps that eight bits can count
    // mud: as much as she is getting dirty elsewhere, and dust that settles
    const dirt = this.was === null ? 0 : Math.max(0, t.mud - this.was); this.was = t.mud; this.splat += dirt * 1100 * smooth(1.5, 6, v + 0.25 * Math.abs(t.wheelSlip || 0)); while (this.splat > 1) { this.splat--; const y = P.H * rnd() ** 1.35; this.hit(X(), y, 0.0025 + 0.013 * rnd() ** 3); } this.dust += dirt; if (dirt && this.dust < 0.9 && (this.fine = (this.fine || 0) + dirt * 1.1) > 0.02) { M.all(FILM, this.fine); this.fine = 0; }
    // water from the ground: a front wheel that runs into a puddle, and the river over the bonnet
    const wade = t.wheel ? Math.max(t.wheel[0].wade || 0, t.wheel[1].wade || 0) : 0; if (wade > 0.05 && v > 3.5) for (let k = some(9 * (v - 3) * Math.min(1, wade * 4)); k > 0; k--) { const x = X(), y = P.H * rnd() ** 1.5; W.dot(x, y, 0.004 + 0.008 * rnd(), DROP, 1.1); if (rnd() < 0.5) this.run(x, y, 0.003 + 0.003 * rnd()); if (rnd() < 0.35) this.hit(x + 0.02 * rnd(), y, 0.002 + 0.004 * rnd(), 0.8); this.blur += 0.02; }
    const slap = smooth(0.05, 0.22, t.wash || 0) * smooth(1.5, 3.5, v); this.wave = clamp(this.wave + dt * (slap > this.wave ? 7 : -0.62), 0, slap > this.wave ? slap : 1); const lake = PLAIN && t.p[0] > 1470; U.gWave.value.set(this.wave, this.t % 400, U.gWave.value.z, lake ? 1 : 0); if (this.wave > 0.02) { this.damp = 1; if (slap > 0.05) { this.blur = Math.max(this.blur, 1); if (!lake) this.muck = Math.max(this.muck, 0.7 * slap); } if ((this.sheet = (this.sheet || 0) + dt) > 0.12) { this.sheet = 0; if (!lake) M.all(WAVE, 0.20 * this.wave, rnd()); W.all(MIST, 0.25 * this.wave, 1); } for (let k = some(420 * this.wave); k > 0; k--) W.dot(X(), Y(), 0.002 + 0.005 * rnd() ** 2, DROP, 0.8); for (let k = some(50 * this.wave); k > 0; k--) this.run(X(), Y(), 0.003 + 0.0035 * rnd()); }
    if (this.jet > 0) { this.jet -= dt; this.damp = 1; for (const x of [0.33, -0.27]) for (let k = some(400); k > 0; k--) { const a = rnd() * 2 * PI, d = 0.10 * Math.sqrt(rnd()), X2 = x + Math.cos(a) * d * 1.4, Y2 = P.H * 0.62 + Math.sin(a) * d * 0.8; W.dot(X2, Y2, 0.0035 + 0.0085 * rnd() ** 2, DROP, 1); M.add(X2, Y2, 0.02, 0, 0, 0.02, RUN, 0.10, 0.02, 0.02, 0.02, 0.023); if (rnd() < 0.16) this.run(X2, Y2, 0.0035 + 0.003 * rnd()); if (rnd() < 0.10) W.dot(x + 0.14 * (rnd() - 0.5), Y2 - 0.12 * rnd(), 0.17, MIST, 0.11); } this.blur = Math.max(this.blur, 0.3); }
    this.flow(dt, t, v); this.stroke(dt, rain, up); const k = this.dirtier = Math.min(1, this.muck); if (k > 0.55 && up > 0.3 && !q.on && this.jet <= 0 && this.damp < 0.5) { this.wash(); q.wait = 0.9; }      // dry mud in front of his eyes: the driver washes it off by himself
    this.stamp(); this.r.setRenderTarget(null);
  }
  /** Drops that run: down, wherever that is as she stands, unless the wind holds them up. They go in fits and starts, take along what lies in their way and leave small ones behind. */
  flow(dt, t, v) {
    const { P, W, M } = this, R = t.R, gx = -9.8 * R[3], gy = -9.8 * (P.Y.y * R[4] + P.Y.z * R[5]) + 0.043 * v * v, G = Math.hypot(gx, gy), keep = [];
    for (const d of this.runs) {
      if ((d.go -= dt) < 0) { d.go = 0.08 + 0.5 * rnd() ** 2; d.want = Math.max(0, d.r - 0.0026) * (rnd() < 0.22 ? 0 : 6 + 32 * rnd()) * G / 9; d.dx = gx / G + 0.9 * (rnd() - 0.5) * (rnd() < 0.5 ? 1 : 0.25); d.dy = gy / G; const l = Math.hypot(d.dx, d.dy) || 1; d.dx /= l; d.dy /= l; }
      d.v += (d.want - d.v) * Math.min(1, dt * 14); const s = d.v * dt, x0 = d.x, y0 = d.y; d.x += d.dx * s; d.y += d.dy * s; d.r = Math.min(0.0080, d.r + s * 0.0035); d.way -= s;
      if (d.way < 0) { const e = 0.24 + 0.22 * rnd(); d.way = 0.006 + 0.016 * rnd(); W.dot(x0 - d.dx * d.r * 3.2 + (rnd() - 0.5) * d.r, y0 - d.dy * d.r * 3.2, d.r * e * 1.35, DROP, 0.8); d.r *= 1 - 0.10 * e; }
      if (Math.abs(d.x) > P.W / 2 + 0.01 || d.y < -0.01 || d.y > P.H + 0.01) continue; const tail = d.r * (1.6 + Math.min(4, d.v * 22)), h = (tail + 2.3 * d.r + s) / 2, b = d.r * 1.25; W.add(d.x - d.dx * (h - 1.15 * d.r), d.y - d.dy * (h - 1.15 * d.r), -d.dy * b, d.dx * b, d.dx * h, d.dy * h, RUN, 1.05, d.r, tail, b, h);
      if (s > 1e-5) M.add(d.x - d.dx * (h - 1.15 * d.r), d.y - d.dy * (h - 1.15 * d.r), -d.dy * b, d.dx * b, d.dx * h, d.dy * h, RUN, Math.min(0.5, 60 * s), d.r, tail, b, h); if (d.v > 0.0005 || d.want > 0 || this.damp > 0.4) keep.push(d);
    } this.runs = keep;
  }
  /** The wipers. They start when the driver can no longer see properly, pause while the glass stays clear, and always end their round at rest. */
  stroke(dt, rain, up) {
    const { P, W, M } = this, q = this.wipe, w = P.w, need = this.blur + (this.damp > 0.3 ? this.muck : 0); if (!q.on) { q.wait -= dt; if ((need > 0.24 || q.want > 0) && q.wait < 0 && up > 0.3) { q.on = true; q.p = 0; } else return; }
    const T = lerp(1.38, 0.96, smooth(0.45, 0.85, Math.max(rain, need - 0.6))); q.T = lerp(q.T || T, T, Math.min(1, dt * 2)); const p0 = q.p, p1 = Math.min(1, p0 + dt / q.T), n = Math.max(1, Math.ceil(Math.abs(this.angle(p1) - this.angle(p0)) / 0.09)), wet = smooth(0.1, 0.5, this.damp), take = lerp(0.5, 0.94, wet), r0 = w.arm - w.long / 2, r1 = w.arm + w.long / 2;
    if (p0 === 0 || (p0 < 0.5 && p1 >= 0.5)) { this.news.push(['wiper', wet, q.T / 2]); if (this.news.length > 4) this.news.shift(); }
    for (let j = 0; j < n; j++) {
      const a = this.angle(lerp(p0, p1, j / n)), b = this.angle(lerp(p0, p1, (j + 1) / n)), way = lerp(p0, p1, (j + 0.5) / n) < 0.5 ? 1 : -1, m = (a + b) / 2, turn = Math.abs(b - a) / 2;      // way: 1 on the way up
      for (let i = 0; i < 2; i++) {
        const [x, y] = this.on(i, m, w.arm, w.off + way * 0.003), [ux, uy] = this.on(i, m, r1, w.off), [cx, cy] = this.on(i, m, w.arm, w.off), [vx, vy] = this.on(i, m, w.arm, w.off + 1), half = w.arm * turn + 0.0055; W.add(x, y, ux - cx, uy - cy, (vx - cx) * half, (vy - cy) * half, BLADE, 1, 3 + i * 7, 0, w.long / 2 * turn / half); M.add(x, y, ux - cx, uy - cy, (vx - cx) * half, (vy - cy) * half, BLADE, take, 3 + i * 7, 0, w.long / 2 * turn / half);
        if (j === n - 1) { const g = 0.0045, [hx, hy] = this.on(i, b, w.arm, w.off + way * (0.003 + g)); W.add(hx, hy, ux - cx, uy - cy, (vx - cx) * g, (vy - cy) * g, HEAP, Math.min(1.1, q.load), i * 9 + 1.7); }
      }
    }
    // drops in the way of a blade are gone
    const a0 = Math.min(this.angle(p0), this.angle(p1)) - 0.03, a1 = Math.max(this.angle(p0), this.angle(p1)) + 0.03; this.runs = this.runs.filter((d) => !w.at.some((x, i) => { const dx = (d.x - x) * -w.d[i], dy = d.y - w.y, r = Math.hypot(dx, dy); if (r < r0 || r > r1) return false; const e = Math.atan2(dy, dx) - Math.asin(Math.min(1, w.off / r)); return e > a0 && e < a1; }));
    q.load = lerp(q.load, 0.25 * wet + Math.min(1, this.blur), dt * 5); const past = (e) => p0 < e && p1 >= e;
    if (past(0.25) || past(0.75)) { this.blur *= 0.25; this.muck *= 1 - take; }
    if (past(0.5) || past(1)) { const e = p1 < 0.75 ? 1 : 0, a = this.angle(e / 2); for (let i = 0; i < 2; i++) { const at = (u) => this.on(i, a, u, w.off + (e ? 0.008 : -0.008)); for (let k = q.load * 5 * wet + rnd() | 0; k > 0; k--) { const [x, y] = at(lerp(r0, r1, rnd())); this.run(x, y, 0.003 + 0.0025 * rnd()); } if (this.muck > 0.1) { const [x, y] = at(w.arm), [X, Y] = at(r1), [Q, Z] = this.on(i, a, w.arm, w.off + 1), [q0, z0] = this.on(i, a, w.arm, w.off); M.add(x, y, X - x, Y - y, (Q - q0) * 0.007, (Z - z0) * 0.007, HEAP, Math.min(0.8, this.muck), rnd() * 9, 0.8); } } }      // what they pushed along stays where they turn round, and runs down from there
    q.p = p1; if (p1 >= 1) { q.p = 0; if (q.want > 0) q.want--; if (q.want <= 0 && this.blur + this.muck < 0.24) { q.on = false; q.wait = 0.25; } } const u = this.model.U.wipe.turn.value, a = this.angle(q.p) - w.rest; u.x = -w.d[0] * a; u.y = -w.d[1] * a;
  }
  /** After the picture is drawn: what the drops of the next one show. */
  look(rt) { if (!this.mesh) return; const r = this.r, w = rt.width >> 2, h = rt.height >> 2, a = r.autoClear; if (this.seen.width !== w || this.seen.height !== h) this.seen.setSize(w, h); this.copy.material.uniforms.t.value = rt.texture; r.autoClear = false; r.setRenderTarget(this.seen); r.render(this.copy, cam); r.autoClear = a; }
}
const TINT = new THREE.Color(), MAT = new THREE.Matrix4(), MAT2 = new THREE.Matrix4(), [EYE, AIM, OUT, AT] = [0, 1, 2, 3].map(() => new THREE.Vector3());
