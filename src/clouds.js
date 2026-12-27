/* The sky over the dry savannah of 1991: clear air that is deep blue overhead and pale with dust above the horizon, heaps of fair-weather cloud with soft grey undersides, sun, moon and stars, and the shadows of the clouds that wander over the plain.
 * The clouds are worked out once, when the game loads, and laid down in a picture that says for every direction how thick they are, from which side light comes through to the place one sees, and how much of it. From that they are lit afresh by every hour of the day. */
import * as THREE from 'three';
import { painter } from './early.js'; import { ready, job } from './ahead.js';
import { clamp, lerp, smooth, ANDES } from './world.js'; import { SUNS, DRIFT } from './jungle.js'; import { COMPASS, twilight, duskHaze } from './hours.js'; import { TWI, TWILIGHT } from './dusk.js'; import { WALL } from './weather.js'; import { WAY, BAND, THIN as MELT } from './stars.js';
const RAD = Math.PI / 180, BASE = 1500, TOP = 2900, SPAN = 6000;      // m above the plain: undersides and highest tops of the clouds. SPAN: how wide the tile with their shadows is

/** What air of this kind does with light, straight up: how much it scatters of red, green and blue, and how much the dust in it does. 1100 m above the sea. */
const THIN = ANDES ? [0.60, 0.16] : [1, 1], AIR = [0.042, 0.098, 0.240].map((v) => v * THIN[0]), DUST = [0.050, 0.044, 0.036].map((v) => v * THIN[1]);      // THIN: on the pass of 1994, at 4,900 m, more than a third of that air is missing and nearly all of the dust
/** The camera behind her shows the lowest nine degrees of the sky, and there it is palest: by day one drove under a white one. So from one degree above the horizon on a direction gets the colour of one that lies higher, as in a photograph taken with the lens up. HIGHER: by how much (as a part of the way up), DEEP: how much darker. SEAM: how bright the edge of a cloud is against the sun; before the dark sky of the Andes a little is enough. In the Andes it is deep blue (photographs from the Abra del Acay: 22,72,142 to 166,208,242 in their upper edge), elsewhere gentle. LOW: between these heights of the sun (the sine) it all comes: dusk has its own colours, and the evening light of the first page stays what it was. Round the sun dusty air is white, and before white no cloud has a bright edge: there it takes away some red as well. */
const LIFT = { HIGHER: ANDES ? '.24' : '.20', DEEP: ANDES ? '.32' : '.11', SEAM: ANDES ? '1.1' : '2.2', LOW: ANDES ? '-.02,.30' : '.08,.42' };
const mass = (up) => 1 / (up + 0.15 * Math.max(3.885 + Math.asin(clamp(up, 0, 1)) / RAD, 0.2) ** -1.253);      // through how much air one looks, or the light comes: 1 straight up, 38 level (Kasten)
const GLSL = `
  const vec3 AIR = vec3(${AIR}), DUST = vec3(${DUST});
  float mass(float up){ return 1./(up + .15*pow(max(3.885 + degrees(asin(clamp(up,0.,1.))), .2), -1.253)); }
  /** The clear sky in direction d with the sun at s. dusty: 1 on a usual day. */
  vec3 clear(vec3 d, vec3 s, float dusty){ float mu = dot(d,s), up = max(d.y,0.), low = clamp(s.y,0.,1.); vec3 M = DUST*dusty, B = AIR+M; float g = .74;
    vec3 T = exp(-B*mass(low)*mix(.30, .55, exp(-up*6.))), one = (AIR*.75*(1.+mu*mu) + M*(1.-g*g)/pow(1.+g*g-2.*g*mu, 1.5)*.72)/B; vec3 fill = AIR/(AIR+M)*.42*exp(-B*mass(low)*.18);      // fill: light that has been scattered more than once
    return (one*T + fill)*(1.-exp(-B*mass(up)*1.75))*smoothstep(-.12,.10,s.y); }`;

const SHAPE = { CELL: '600.', LESS: '.12', OWN: '.12', SMALL: '.36', LARGE: '.44', FLAT: '1.8', TOWER: '.62', LUMP: '.42' };
const BAKE = `
  varying vec2 vUv; uniform float cover; uniform int nine;      // nine is 9. Were it a plain number in the loop round the cloud, the driver would write all of that out four times over, and need seconds to translate it
  float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  /** Round heaps: 1 in the middle of each, 0 between them. */
  float heaps(vec3 p){ vec3 i = floor(p), f = fract(p); float m = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 c = vec3(x,y,z), o = vec3(h3(i+c), h3(i+c+17.1), h3(i+c+41.7)); vec3 r = c+o-f; m = min(m, dot(r,r)); } return 1.-sqrt(min(m,1.)); }
  /** Along the way the sun takes there are few: she shall not drive in their shade all day. a: a place in m, seen from the plain. */
  float gap(vec2 a){ vec3 d = normalize(vec3(a.x, 1900., a.y)); return .24*(1.-smoothstep(.08,.30,abs(dot(d, vec3(${ANDES ? [-0.788 * Math.sin(COMPASS * RAD), 0.616, 0.788 * Math.cos(COMPASS * RAD)].map((v) => v.toFixed(3)) : `0.,.559,${(0.829 * Math.cos(COMPASS * RAD)).toFixed(3)}`})))))*smoothstep(.03,.14,d.y); }
  /** How far inside a cloud a point is, in parts of 1,400 m. p: m, H: m above the plain. A cloud is a heap of balls: every square of CELL metres may have one, the larger the deeper it lies inside the cloud, flat underneath, and the largest carry a second one. Lumps of 235, 96 and 43 m sit on them. */
  float cloud(vec3 p, float H, bool fine){ if (H < 1400. || H > ${TOP + 60}.) return -.2; vec2 q = p.xz/1000.; float b = .30*(n2(q*.085+2.)-.5) - .554 + cover*.22 - LESS; if (.80*n2(q*.66+vec2(3.1,8.7)) + b < -.36) return -.24;
    float B = ${BASE + 90}. + 170.*(n2(q*.9+5.)-.5), m = -300.; vec2 i = floor(p.xz/CELL);
    for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec2 k = i+vec2(x,y), a = (k+.12+.76*vec2(h2(k), h2(k+19.3)))*CELL; float n = h2(k+7.7), v = min((.80*n2(a*.00066+vec2(3.1,8.7)) + b + OWN*(n-.5) - gap(a))*3.3, 1.); if (v > 0.) { float h = h2(k+3.3), r = CELL*(SMALL+LARGE*v)*(.86+.28*h); vec3 o = vec3(p.x-a.x, H-B-r*.5, p.z-a.y), e = o; if (e.y < 0.) e.y *= FLAT; float d = r-length(e), s = max(90.-abs(m-d), 0.)/90.; m = max(m,d) + s*s*22.5;
      if (v*(.45+h) > TOWER) { r *= .76; o.y -= r*1.02; o.xz += (vec2(n,h)-.5)*r*.8; d = r-length(o); s = max(90.-abs(m-d), 0.)/90.; m = max(m,d) + s*s*22.5; } } }
    if (m < -190.) return m/1400.; float w = heaps(p/235.+5.)*.50; if (fine) w += heaps(p/96.+9.)*.31 + heaps(p/43.+3.)*.19; else w += .25; return m/1400. + (w-.47)*LUMP; }
  void main(){ float a = vUv.x*6.2831853, e = 1.5707963*vUv.y*vUv.y; vec3 d = vec3(cos(e)*cos(a), sin(e), cos(e)*sin(a)); const float R = 6371000.; float se = d.y*R;
    #define AT(H) (-se + sqrt(se*se + 2.*R*(H) + (H)*(H)))
    float t0 = AT(${BASE - 20}.), t1 = AT(${TOP + 60}.), st = max((t1-t0)/STEPS., 22.), t = t0 + st*h2(gl_FragCoord.xy), T = 1., wt = 0., far = 0., hit = 0.;
    for (int i = 0; i < STEPS; i++) { if (t > t1 || T < .05) break; vec3 p = d*t; float H = sqrt(R*R + t*t + 2.*se*t) - R, D = cloud(p, H, st < 120.);
      if (D > 0.) { float k = 1.-exp(-min(D*7.,1.)*st*.0085), w = k*T; far += w*t; wt += w; T *= 1.-k; if (T < .55 && hit <= 0.) hit = t; t += st; }
      else t += max(st, -D*1400.-190.); }      // where no ball is near it goes on by more than a step at a time
    // how much light comes through the cloud to the place one sees, from the left and the right, from above and below: that makes it round, and dark where it is thick above
    float A = 1.-T; vec3 rt = vec3(-sin(a),0.,cos(a)); vec4 V = vec4(1.); if (wt > .02) { float u = hit > 0. ? mix(far/wt, hit, .6) : far/wt; vec3 p = d*u; float H = sqrt(R*R + u*u + 2.*se*u) - R; for (int k = 0; k < nine-5; k++) { vec3 o = k == 0 ? rt : k == 1 ? -rt : k == 2 ? vec3(0.,1.,0.) : vec3(0.,-1.,0.); float s = 0., x = 38., l = 72.; for (int j = 0; j < nine-5; j++) { s += min(max(cloud(p+o*x, H+o.y*x, false), 0.)*7., 1.)*l; l *= 1.95; x += l; } s = exp(-s*.0036); if (k == 0) V.x = s; else if (k == 1) V.y = s; else if (k == 2) V.z = s; else V.w = s; } }
    gl_FragColor = vec4(.5+.5*(V.x-V.y), .5+.5*(V.z-V.w), dot(V, vec4(.18,.18,.50,.14)), A*mix(1., .25, smoothstep(60000., 130000., wt > 0. ? far/wt : 0.))); }`;

const SOFT = `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec4 s = vec4(0.); float k = 0.; for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) { vec4 c = texture2D(t, vUv+px*vec2(x,y)); float g = exp(-float(x*x+y*y)*.95); s += vec4(c.rgb*c.a, c.a)*g; k += g; } gl_FragColor = vec4(s.a > 1e-3 ? s.rgb/s.a : vec3(.5,1.,1.), s.a/k); }`;
/** The two shaders that make the picture of the clouds: how high they stand on every side, and the grain taken out of it. */
export const heights = (coarse) => [Object.entries(SHAPE).reduce((t, [k, v]) => t.replaceAll(k, v), BAKE).replaceAll('STEPS', coarse ? 64 : 92), SOFT];

/** The pattern of their shadows (Heaven.shadows). */
function cast() {
  const n = SUNS.image.width, A = new Uint8Array(SUNS.image.data.length), h = (x, y, p) => { x = ((x % p) + p) % p; y = ((y % p) + p) % p; const v = Math.sin(x * 127.1 + y * 311.7 + p * 7.7) * 43758.5453; return v - Math.floor(v); }, vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return lerp(lerp(h(i, j, p), h(i + 1, j, p), s), lerp(h(i, j + 1, p), h(i + 1, j + 1, p), s), t); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let s = 0, a = 0.5; for (let p = 7; p < 120; p *= 2) { s += a * vn(u * p, v * p, p); a *= 0.5; } A[y * n + x] = 255 * (1 - (ANDES ? 0.66 * smooth(0.60, 0.70, s) : 0.80 * smooth(0.55, 0.66, s))); } return A;
}
export const patches = job('cloud shadows', cast);
export class Heaven {
  /** U: the uniforms of the ground: of these uFog and uSun are shared. */
  constructor(renderer, U, coarse) {
    this.r = renderer; this.w = coarse ? 2048 : 4096; const V = () => new THREE.Color(0, 0, 0);
    const u = this.u = { tC: { value: null }, uFog: U.uFog, uSun: U.uSun, uTrue: { value: new THREE.Vector3(0, 1, 0) }, k: { value: new THREE.Color(1, 1, 1) }, haze: { value: 0.5 }, uDisc: { value: V() }, uGlow: { value: V() }, uDusk: { value: new THREE.Vector3(1, 0, 0) }, uRed: { value: V() }, ...WAY, ...TWI, uCres: { value: new THREE.Vector4(0, 1, 0, 0) }, uBeam: { value: V() }, uSky: { value: V() }, uGrey: { value: 0 }, uTurn: { value: 0 }, uCalm: { value: 0 }, uDay: { value: 1 }, uDim: { value: 0 }, uDusty: { value: 1 }, uFront: { value: new THREE.Vector4(1, 0, 2, 2) }, uBolt: { value: new THREE.Vector4(0, 1, 0, 0) }, uShow: { value: new THREE.Vector3() } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position*50., 1.); gl_Position.z = gl_Position.w; }',
      fragmentShader: `#define HIGHER ${LIFT.HIGHER}
#define DEEP ${LIFT.DEEP}
#define SEAM ${LIFT.SEAM}
#define LOW ${LIFT.LOW}
varying vec3 v; uniform sampler2D tC; uniform vec4 uCres; uniform vec3 uFog, uSun, uTrue, uDisc, uGlow, uDusk, uRed, uBeam, uSky; uniform float haze, uCalm, uTurn, uDay, uDusty, uDim; ${GLSL}${WALL}${BAND}${MELT}${TWILIGHT}
        void main(){ vec3 d = normalize(v); float up = max(d.y, 0.), air = exp(-up*mix(26., 7., haze)), q = dot(d,uSun); float lift = smoothstep(.012,.16,up)*smoothstep(LOW,uTrue.y); vec3 c = clear(normalize(d+vec3(0.,HIGHER*lift,0.)), uTrue, uDusty)*uDay*(1.-DEEP*min(lift*1.3,1.))${ANDES ? '' : '*mix(vec3(1.), vec3(.55,.68,.86), smoothstep(.08,.95,q)*lift*smoothstep(0.,.45,uTrue.y))'} + vec3(.0052,.0085,.0180)*(1.-.75*smoothstep(-.18,.06,uTrue.y))*(1.+2.2*air);      // lift: LIFT
          c += band(d)*(1.-air);      // the Milky Way. The stars are points (stars.js)
          { float low = smoothstep(.22,.02,abs(uTrue.y+.02)); c *= mix(vec3(1.), vec3(1.05,.90,1.06), low); float side = dot(normalize(vec3(d.x,.0001,d.z)),uDusk); c += (1.-uTwi.x)*(uRed*pow(max(side,0.),2.)*exp(-abs(d.y)*6.) + uDim*vec3(.066,.040,.075)*(exp(-up*3.2)+.35)*(1.-.35*side)); c = mix(c, twilight(d, uDusk), uTwi.x); }      // the red where the sun has gone, and the violet that rises on the other side for a quarter of an hour
          if (uCres.w > 0.) { float k = dot(d, uCres.xyz); if (k > .9998) { vec3 ax = normalize(cross(vec3(0.,1.,0.), uCres.xyz)), ay = cross(uCres.xyz, ax); vec2 p = vec2(dot(d,ax), dot(d,ay))/.0135; float r = dot(p,p); if (r < 1.) c = mix(c, c*.94 + vec3(.011,.013,.019) + vec3(2.3,2.1,1.75)*smoothstep(-.03, .16, dot(ax*p.x+ay*p.y-uCres.xyz*sqrt(1.-r), uTrue)), smoothstep(1., .90, r)*uCres.w); } }      // the new moon, three times as large as it is: its lit side looks to where the sun has gone, and the light of the earth shows the rest of it
                    // the clouds, which go to pieces at dusk (rag: into shreds that lie flat, like the clouds themselves): lit from where the sun stands, blue-white from the sky above, brownish grey underneath from the plain
          vec2 h = normalize(d.xz+1e-6); vec4 m = textureLod(tC, vec2(atan(d.z,d.x)/6.2831853+uTurn, sqrt(asin(clamp(d.y,0.,1.))/1.5707963)), 0.); float rag = .5; if (uTwi.x > 0. && m.a > 0.) { vec2 p = d.xz/(up+.11)*1.7 + uTurn*40.; rag = rags(p); m.a *= mix(1., smoothstep(.43, .60, rag), uTwi.z*uTwi.x)*(1.-uCres.w*smoothstep(.9925, .9980, dot(d, uCres.xyz))); }
          m.a = thin(m.a, uCalm); float s = 0., b = 0.; vec2 st = vec2(0.), o = st; if (uFront.z < 1.27) { o = vec2(atan(d.z,d.x)/6.2831853+uTurn*9., sqrt(asin(up)/1.5707963)); s = textureLod(tC, o, 6.).a*.6 + textureLod(tC, o*vec2(2.,1.)+.37, 5.).a*.4; b = textureLod(tC, o*vec2(1.,.8)+vec2(.13,.10), 4.5).a*.6 + textureLod(tC, o*vec2(3.,.9)+vec2(.61,.05), 4.).a*.4; st = stormAt(d, b*2.4-1.); } float a = m.a*(1.-st.x); c += (uDisc*3.*smoothstep(.99990,.99995,q)*(1.-.5*air) + uGlow*(.020*pow(max(q,0.),8.) + .07*pow(max(q,0.),64.) + .30*pow(max(q,0.),900.)))*(1.-.96*smoothstep(.2,.9,a));
          if (a > .004) { vec2 e = m.rg*2.-1.; float out_ = sqrt(max(1.-dot(e,e), 0.)); vec3 n = vec3(-h.y*e.x - h.x*out_, e.y, h.x*e.x - h.y*out_); float l = dot(n,uSun), lit = smoothstep(-.62, .90, l)*mix(.16, 1., smoothstep(.12, .96, m.b)), up3 = max(q,0.)*q*q, rim = up3*((1.-a)*2.4 + SEAM*smoothstep(.98,.45,a)*smoothstep(.05,.5,a));      // rim: against the sun the edges shine, a seam as wide as light comes through them
            vec3 w = uDim*vec3(.055,.024,.050)*(.6+.4*m.b) + uBeam*(vec3(.036,.031,.026) + lit*.30 + rim*.22) + uSky*(.24+.80*m.b+.34*(1.-m.b)*up3)*(.84+.16*n.y); float dist = 1.-exp(-.055/max(up,.012)*mix(.45,1.4,haze)); w = mix(w, shreds(d, uDusk, a, m.b, n.y, rag), uTwi.x); w = mix(w, mix(uFog, c, mix(.35, .75, uTwi.x)), clamp(dist*(1.-.55*uTwi.x), 0., .96)); c = mix(c, w, smoothstep(0.,1.,a)); }
          if (st.x > 0.) { vec3 g = uSky*mix(1.16, .80, smoothstep(.0,.6,up))*(1.12-.42*s); float w = (1.-uShow.z)*smoothstep(-.12,.20,st.y), rain = textureLod(tC, vec2(o.x*7., .42), 4.5).a*smoothstep(.24,.03,up); g = mix(g, uSky*(vec3(.205,.225,.25)+vec3(.12)*b+vec3(.07)*rain+vec3(.20,.20,.19)*smoothstep(.40,.0,st.y)*(.4+.6*b)) + uBeam*(.012+.05*b*smoothstep(.45,.0,st.y))*max(-dot(uSun.xz, uFront.xy), 0.), w); c = mix(c, g + lightning(d), st.x); }      // rain: one low grey ceiling. As long as it covers only one side of the sky it is a dark wall there, paler along its edge, with rain hanging out of it, and lit by a sun that stands opposite
          if (uShow.x > 0.) c += rainbow(d, uSun)*(.35+.65*st.x)*uSky*.55;
          c = mix(c, uFog, clamp(exp(-up*mix(mix(60., 12., haze), 7., uShow.y))*1.02, 0., 1.)*(1.-.88*uTwi.x)); gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); this.mesh.frustumCulled = false; this.shadows(); this.again();
  }
  /** The picture of the clouds, in strips so that no graphics card has to work on it for long at a stretch. */
  again() {
    this.map?.dispose(); const w = this.w, h = w / 4, t = this.map = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); t.texture.wrapS = THREE.RepeatWrapping;
    const raw = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); raw.texture.wrapS = THREE.RepeatWrapping; raw.scissorTest = true;
    const [far, soft] = heights(w < 4096), q = painter(far, { cover: { value: ANDES ? 0.02 : 0.36 }, nine: { value: 9 } }); for (let i = 0; i < 64; i++) { raw.scissor.set(i * w / 64, 0, w / 64, h); this.r.setRenderTarget(raw); q.render(this.r); this.r.getContext().flush(); }      // flush: each strip is an order of its own. A weak graphics card needs seconds for all of them, and when one order keeps it busy that long the system takes it away from the game
    const b = painter(soft, { t: { value: raw.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) } });      // the second pass takes away the grain of the first
    this.r.setRenderTarget(t); b.render(this.r); this.r.setRenderTarget(null); for (const o of [q, b]) { o.material.dispose(); o.dispose(); } raw.dispose(); this.u.tC.value = t.texture;
  }
  /** Where the clouds keep the sun off the plain: a tile six kilometres wide that drifts with the wind. */
  shadows() { SUNS.image.data.set(ready('cloud shadows', cast)); SUNS.needsUpdate = true; }
  /** The clear sky in one direction, as the graphics card works it out. */
  clear(d, s, dusty) {
    const mu = d[0] * s[0] + d[1] * s[1] + d[2] * s[2], up = Math.max(d[1], 0), low = clamp(s[1], 0, 1), g = 0.74, e = mass(low), f = mass(up), p = (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5 * 0.72;
    return AIR.map((a, i) => { const m = DUST[i] * dusty, b = a + m, T = Math.exp(-b * e * lerp(0.30, 0.55, Math.exp(-up * 6))); return ((a * 0.75 * (1 + mu * mu) + m * p) / b * T + a / b * 0.42 * Math.exp(-b * e * 0.18)) * (1 - Math.exp(-b * f * 1.75)) * smooth(-0.12, 0.10, s[1]); });
  }
  /** The record of the hour gets the colour of its haze from this sky, so that plain and sky run into each other at the horizon. grey: 0 fair, 1 rain. */
  air(D, sunDir, grey, dt) {
    const u = this.u, e = D.high * RAD, a = D.dusk.az * RAD, s = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], x = D.A / 0.56, day = smooth(-7, 4, D.high); u.uTrue.value.set(...s); u.uDay.value = 1.0; const calm = u.uCalm.value = (D.h < 12 ? (D.high < 0 ? smooth(-6, -12, D.high) : 0.7 * smooth(0, 5, D.high) * smooth(30, 8, D.high)) : smooth(-6, -13, D.high)) * (1 - grey); const q = this.clear([s[2] * 0.995, 0.055, -s[0] * 0.995], s, u.uDusty.value), dusk = D.dusk.red.map((v) => v * 0.16), dim = u.uDim.value = smooth(-9, -3, D.high) * smooth(3.5, -1.5, D.high) * (1 - grey);
    const tw = twilight(D.high) * (1 - grey), H = duskHaze(D.high); D.fog = D.fog.map((v, i) => lerp(lerp(lerp(v * 0.8, q[i] * 0.94 + dusk[i], day) + dim * [0.060, 0.038, 0.066][i], v, grey), H[i], tw)); u.uGrey.value = smooth(0.05, 0.9, grey); u.uSky.value.setRGB(...D.sky).multiplyScalar(D.A * 0.95); u.uBeam.value.setRGB(...D.sun).multiplyScalar(D.I * 0.36); void x; void sunDir;
    this.t = (this.t || 0) + dt; u.uTurn.value = this.t * 0.000035; DRIFT.set(this.t * 9.5, this.t * 4.2, SPAN, calm);
  }
}
