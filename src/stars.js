/* The night sky as it stood over each year of the event (almanac.js): the fixed stars that one can tell apart, the planets among them, some thousands of faint ones that nobody has counted here, and the Milky Way behind them, brightest towards its middle in the Archer, with the dust before it. All of it turns about the pole of the sky as the night goes on.
 * The stars are points, drawn with one call. The Milky Way is painted once, bit by bit while the game already runs, into a picture that the sky's own shader reads (BAND in clouds.js and ground.js). */
import * as THREE from 'three'; import { painter } from './early.js'; import { stars, planets, moon, point, sun, turned, NIGHTS, GALAXY } from './almanac.js'; import { rng, clamp, lerp, PLAIN, ANDES, GULF } from './world.js';
export const NIGHT = ANDES ? NIGHTS.andes : GULF ? NIGHTS.gulf : PLAIN ? NIGHTS.tanzania : NIGHTS.sabah;
const TILES = [16, 8], FAINT = 5200, GAL = new THREE.Matrix3().set(...GALAXY.flat()), M = new THREE.Matrix3(), V = new THREE.Vector3();
/** What the shader of the sky needs for the Milky Way: its picture, how the sky is turned, how bright it is; and how far night has fallen, 0 to 1. */
export const WAY = { tWay: { value: null }, uGal: { value: new THREE.Matrix3() }, uWay: { value: 0 }, uNight: { value: 0 } };
export const BAND = `
  uniform sampler2D tWay; uniform mat3 uGal; uniform float uWay;
  vec3 band(vec3 d){ if (uWay <= 0.) return vec3(0.); vec3 g = uGal*d, c = textureLod(tWay, vec2(atan(g.y,g.x)/6.2831853+.5, asin(clamp(g.z,-1.,1.))/3.14159265+.5), 0.).rgb; return c*c*uWay; }`;
/** Heaps of fair-weather cloud live on the warmth of the ground: after sunset they grow thin from their edges inwards and melt away. a: how thick one is, calm: 0 by day, 1 in the middle of the night. */
export const THIN = `
  float thin(float a, float calm){ return mix(a, smoothstep(.85*calm, 1., a), calm)*mix(1., .05, calm*calm); }`;
/** The Milky Way in its own measures: along its middle line from left to right, the middle of the galaxy in the middle of the picture. Where its clouds of stars, its dust and its nebulae lie is known; what they look like in detail is noise. */
export const PAINT = `
  varying vec2 vUv; uniform int nine; const float D = .01745329;      // nine is 9: loops whose end the driver does not know are not written out in full (clouds.js)
  float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float f3(vec3 p){ float s = 0., a = .53; for (int i = 0; i < nine-4; i++) { s += a*n3(p); p = p*2.07+3.1; a *= .49; } return s; }
  float G(float x, float w){ return exp(-x*x/(2.*w*w)); }
  vec3 at(float l, float b){ return vec3(cos(b*D)*cos(l*D), cos(b*D)*sin(l*D), sin(b*D)); }
  float spot(vec3 g, float l, float b, float r){ vec3 q = g-at(l,b); return exp(-dot(q,q)/(r*r*D*D)); }
  void main(){
    float l = (vUv.x-.5)*360., b = (vUv.y-.5)*180.; vec3 g = at(l,b), Q[9]; float F[9]; Q[0] = g*7.+2.; Q[1] = g*19.+9.; Q[2] = g*53.+4.; Q[3] = g*13.+3.; Q[4] = g*13.+23.; Q[5] = g*13.+47.; Q[6] = g*140.+8.; Q[7] = g*38.+7.; Q[8] = g*45.+5.; for (int k = 0; k < nine; k++) F[k] = f3(Q[k]);
    float c1 = F[0], c2 = F[1], c3 = F[2], fine = F[6], lmc = F[7], smc = F[8], core = G(l,42.), y = (b-.5*sin(l*D*1.6+.5)+.7)/mix(4.4, 8.6, G(l,34.));
    float disc = exp(-abs(y)*1.2)*(.24+.76*core)*(1.+1.00*G(l+73.,9.)+.45*G(l+53.,7.)+.70*G(l-77.,11.)+.55*G(l-27.,6.)+.30*G(l+30.,8.)), heart = 1.25*exp(-l*l/162.-(b+2.4)*(b+2.4)/82.), light = disc*(.25+1.05*c1+.75*(c2-.45)) + heart*(.55+.75*c2);
    // the dust before it: the Great Rift from the Swan down to the middle, frayed towards the Serpent Bearer, thinner on the other side, and the Coalsack beside the Southern Cross
    vec3 w3 = vec3(F[3], F[4], F[5])-.5, gs = g + .060*w3; Q[0] = gs*vec3(9.,9.,13.)+31.; Q[1] = gs*29.+17.; Q[2] = gs*15.+61.; for (int k = 0; k < nine-6; k++) F[k] = f3(Q[k]); float line = l > 0. ? mix(2.6, .3, smoothstep(8., 78., l)) : mix(2.6, -.4, smoothstep(0., -42., l)), wide = mix(4.6, 2.3, smoothstep(6., 95., abs(l))), rift = G(b-line-9.*w3.x, wide)*mix(1., .45, smoothstep(85., 140., abs(l))), dust = 1.05*rift*smoothstep(.45, .80, .62*F[0]+.42*F[1]+.15*rift) + .85*G(b-6.5-9.*w3.y, 2.6)*G(l-1., 16.)*smoothstep(.47, .62, F[2]) + .95*smoothstep(.30, .85, spot(gs, -58.4, -.7, 3.1)*(.75+.5*c2)) + .7*smoothstep(.2, .8, spot(gs, -1.5, 5., 2.4));
    vec3 c = mix(vec3(.76,.86,1.), vec3(1.,.85,.64), clamp(.95*heart/max(light,.05)+.30*core, 0., 1.))*light; c *= mix(vec3(1.), vec3(1.05,.83,.66), clamp(dust,0.,1.)*.7)*exp(-2.4*dust)*(.62+.40*c3+.36*fine);
    // two small galaxies beside it, one far off, bright clusters, and the glow of hydrogen
    vec3 q = g-at(-79.5,-32.9); float big = exp(-(q.x*q.x*1.5+q.y*q.y+q.z*q.z*1.8)/(2.7*2.7*D*D)); c += vec3(.86,.92,1.)*(.62*big*clamp(2.6*lmc-.75, .1, 1.3)+.20*spot(gs,-80.1,-33.,1.2)+.16*spot(gs,-79.2,-33.6,.9) + .42*spot(gs,-57.2,-44.3,1.3)*clamp(2.4*smc-.6, .2, 1.3) + .26*spot(g,-54.1,-44.9,.28)) + vec3(1.,.92,.80)*(.20*spot(g,121.2,-21.6,.7)+.30*spot(g,121.2,-21.6,.25));
    c += vec3(.80,.90,1.)*(.07*spot(g,166.6,-23.5,.8) + .34*spot(g,-4.1,-4.5,.45) + .22*spot(g,-3.4,-.7,.28) + .34*spot(g,-70.4,1.4,.5) + .16*spot(g,-70.4,-4.9,.7) + .20*spot(g,134.9,-3.7,.4) + .16*spot(g,-154.1,32.5,.6)); c += vec3(1.,.40,.46)*(.50*spot(g,-72.4,-.6,.8)+.30*spot(g,6.,-1.2,.42)+.20*spot(g,-7.4,.8,.5)+.16*spot(g,15.1,-.7,.35)+.13*spot(g,17.,.8,.4)+.10*spot(g,85.,-1.,1.2)+.22*spot(g,-151.,-19.4,.4));
    gl_FragColor = vec4(sqrt(clamp(c*.55, 0., 1.)), 1.); }`;
/** What colour a star has, by its class: 0 is O0, 10 B0, 69 M9. */
const TINTS = [[0, [0.60, 0.72, 1]], [15, [0.71, 0.81, 1]], [20, [0.83, 0.89, 1]], [30, [0.95, 0.96, 1]], [42, [1, 0.95, 0.85]], [50, [1, 0.85, 0.64]], [55, [1, 0.74, 0.48]], [66, [1, 0.62, 0.38]]];
const tint = (k) => { let i = 0; while (i < TINTS.length - 2 && k > TINTS[i + 1][0]) i++; const [a, p] = TINTS[i], [b, q] = TINTS[i + 1], t = clamp((k - a) / (b - a), 0, 1); return p.map((v, j) => lerp(v, q[j], t)); };

/** Halley's comet, where it stood (comet in almanac.js: right ascension and declination, degrees): a soft star of the third magnitude, and behind it, away from the sun, a tail eight degrees long, a fist at arm's length. Small and pale, as it was in 1986: it wants to be found. */
function comet([ra, dec], day, u, clouds) {
  const h = new THREE.Vector3(...point(ra, dec)), s = new THREE.Vector3(...point(...sun(day))), t = h.clone().multiplyScalar(h.dot(s)).sub(s).normalize(), w = new THREE.Vector3().crossVectors(h, t), P = [], Q = [], I = [], N = 10; for (let i = 0; i <= N; i++) for (let j = -2; j <= 2; j++) { const a = lerp(-0.022, 0.145, i / N), b = j / 2 * 0.030; const v = h.clone().addScaledVector(t, Math.tan(a)).addScaledVector(w, b).normalize(); P.push(v.x, v.y, v.z); Q.push(a, b); if (i < N && j < 2) { const k = i * 5 + j + 2; I.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, defines: clouds ? { CLOUDS: '' } : {}, vertexShader: `attribute vec2 q; uniform mat3 uSky; uniform float uShown, uAir; varying vec2 vQ; varying float vL;
    #ifdef CLOUDS
    uniform sampler2D tC; uniform float uTurn, uCalm; ${THIN}
    #endif
    void main(){ vec3 d = uSky*position; float up = clamp(d.y, 0., 1.), air = 1./(up + .15*pow(max(3.885 + degrees(asin(up)), .2), -1.253)); vQ = q; vL = pow(10., -.30*uAir*(air-1.))*uShown*smoothstep(.0, .03, d.y);
      #ifdef CLOUDS
      vL *= 1.-thin(textureLod(tC, vec2(atan(d.z,d.x)/6.2831853+uTurn, sqrt(asin(up)/1.5707963)), 0.).a, uCalm);
      #endif
      gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*d*50., 1.); gl_Position.z = gl_Position.w*.999999; }`, fragmentShader: `varying vec2 vQ; varying float vL; void main(){ float r = length(vQ), a = max(vQ.x, 0.), core = exp(-r*r/(.0021*.0021)), coma = .30*exp(-r/.0052), wide = .0035+.125*a, tail = .115*smoothstep(-.002, .006, vQ.x)*exp(-a/.050)*exp(-vQ.y*vQ.y/(wide*wide))*(.8+.4*exp(-vQ.y*vQ.y/(wide*wide*.06))), edge = smoothstep(.145, .10, a)*smoothstep(.030, .020, abs(vQ.y)); vec3 c = (vec3(1.,.95,.84)*(core*1.15+coma) + vec3(.80,.90,1.)*tail)*edge*vL; if (max(c.r, c.b) < .0008) discard; gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -19; m.name = 'comet'; return m;
}
export class Stars {
  /** look: the uniforms of the sky's shader, for the clouds before the stars, if it has any (clouds.js). */
  constructor(renderer, look, coarse) {
    this.r = renderer; this.wide = coarse ? 1024 : 2048; const R = rng(1994), P = [], C = [], K = [], add = ([v, mag, k], planet = 0) => { P.push(...v); C.push(...tint(k), mag); K.push(R() * 100, planet); }; for (const s of stars()) add(s); for (const s of Object.values(planets(NIGHT.day))) if (s[1] < 3) add(s, 1);
    const back = GAL.clone().transpose(); for (let n = 0; n < FAINT;) { const z = 2 * R() - 1, a = 2 * Math.PI * R(), c = Math.sqrt(1 - z * z), b = Math.asin(z) * 57.3; if (R() > 0.24 + 0.76 * Math.exp(-Math.abs(b) / 13) * (0.72 + 0.28 * Math.cos(a))) continue; V.set(c * Math.cos(a), c * Math.sin(a), z).applyMatrix3(back); const mag = 4.05 + Math.log10(1 + R() * (10 ** (0.50 * 2.75) - 1)) / 0.50; add([[V.x, V.y, V.z], mag, 14 + 44 * R() ** 1.2]); n++; }      // the fainter, the more of them, and most of them near the Milky Way
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('look', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 2));
    const u = this.u = { uSky: { value: new THREE.Matrix3() }, uShown: { value: 0 }, uPx: { value: 1 }, uT: { value: 0 }, uAir: { value: NIGHT.air }, uMoon: look.uSun, uMoonK: { value: 0 }, ...(look.tC && { tC: look.tC, uTurn: look.uTurn, uCalm: look.uCalm }) }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, defines: look.tC ? { CLOUDS: '' } : {},
      vertexShader: `attribute vec4 look; attribute vec2 kind; uniform mat3 uSky; uniform float uShown, uPx, uT, uAir, uMoonK; uniform vec3 uMoon; varying vec3 vC;
        #ifdef CLOUDS
        uniform sampler2D tC; uniform float uTurn, uCalm; ${THIN}
        #endif
        void main(){ vec3 d = uSky*position; float up = clamp(d.y, 0., 1.); if (d.y < .004 || uShown <= 0.) { gl_Position = vec4(0., 0., 2., 1.); gl_PointSize = 1.; return; }
          float air = 1./(up + .15*pow(max(3.885 + degrees(asin(up)), .2), -1.253)), m = look.a + uAir*(air-1.), light = pow(10., -.256*m)*uShown;      // through how much air it shines. An eye makes large differences smaller
          #ifdef CLOUDS
          light *= 1.-thin(textureLod(tC, vec2(atan(d.z,d.x)/6.2831853+uTurn, sqrt(asin(up)/1.5707963)), 0.).a, uCalm);
          #endif
          light *= 1.-.85*uMoonK*smoothstep(.970, .996, dot(d, uMoon)); light *= 1. + (1.-kind.y)*min(.50, .055*air)*(sin(uT*(6.+7.*fract(kind.x)) + kind.x*31.) + .6*sin(uT*(13.+9.*fract(kind.x*3.7)) + kind.x*17.));      // stars twinkle, the lower the more; planets do not
          vC = mix(vec3(1.), look.rgb, .45+.55*smoothstep(4.2, 1.2, look.a))*light*2.3; gl_PointSize = max(2.6, (3.9 + 6.8*smoothstep(3.2, -2.6, m))*uPx); gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*d*50., 1.); gl_Position.z = gl_Position.w*.999999; }`,
      fragmentShader: `varying vec3 vC; void main(){ vec2 q = gl_PointCoord*2.-1.; float r = dot(q,q); if (r > 1.) discard; gl_FragColor = vec4(vC*(exp(-r*5.5)-.004), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.matrixAutoUpdate = false; this.points.renderOrder = -20; this.points.visible = false; this.points.name = 'stars'; if (NIGHT.comet) this.points.add(this.comet = comet(NIGHT.comet, NIGHT.day, u, !!look.tC));
    this.look = look; this.crescent = NIGHT.crescent && look.uCres ? new THREE.Vector3(...point(...moon(NIGHT.day, NIGHT.crescent))) : null; this.points.onBeforeRender = (r) => { u.uPx.value = (r.getRenderTarget()?.height || r.domElement.height) / 1080; }; this.again();
  }
  /** Which way the comet stands now, [x, y, z] of length one, or null in a year without one. */
  halley() { if (!NIGHT.comet) return null; V.set(...point(...NIGHT.comet)).applyMatrix3(this.u.uSky.value); return [V.x, V.y, V.z]; }
  /** Begins the picture of the Milky Way, and again when the graphics card has forgotten it. */
  again() { this.map?.dispose(); this.brush?.material.dispose(); this.brush?.dispose(); const w = this.wide, t = this.map = new THREE.WebGLRenderTarget(w, w / 2, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); t.texture.wrapS = THREE.RepeatWrapping; t.scissorTest = true; this.brush = painter(PAINT, { nine: { value: 9 } }); this.done = 0; WAY.tWay.value = t.texture; }
  /** Goes on painting: a few of its TILES at a time, the middle first. All at once would keep a weak graphics card busy for seconds, and then the system takes it away from the game. */
  paint(few) {
    const t = this.map, w = t.width / TILES[0], h = t.height / TILES[1], was = this.r.getRenderTarget(); for (let n = 0; n < few && this.done < TILES[0] * TILES[1]; n++) { const k = this.done++, i = k % TILES[0], j = Math.floor(k / TILES[0]), row = TILES[1] / 2 + (j & 1 ? -1 - (j >> 1) : j >> 1); t.scissor.set(i * w, row * h, w, h); this.r.setRenderTarget(t); this.brush.render(this.r); }
    this.r.setRenderTarget(was); if (this.done >= TILES[0] * TILES[1]) { this.brush.material.dispose(); this.brush.dispose(); this.brush = null; }
  }
  /** Turns the sky to an hour of the game's clock. shown: how far night has fallen, from 0 to 1. high: how high the sun stands, degrees. moon: how strongly a moon shines there where the light comes from; the stars beside it are hard to see. */
  turn(hour, shown, dt, high, moon = 0) { const u = this.u; u.uMoonK.value = moon; if (this.brush) this.paint(shown > 0 ? 6 : 1); this.points.visible = shown > 0; WAY.uNight.value = shown; WAY.uWay.value = shown * NIGHT.way * 0.16; const c = this.crescent, w = c && this.look.uCres.value; if (w) w.w = 0; if (!(shown > 0) && !(c && high < 6)) return; M.set(...turned(NIGHT, hour).flat()); if (w) { V.copy(c).applyMatrix3(M); w.set(V.x, V.y, V.z, V.y > -0.02 ? clamp((6 - high) / 5, 0, 1) * clamp((V.y + 0.02) * 20, 0, 1) : 0); } if (!(shown > 0)) return; u.uShown.value = shown; u.uT.value = (u.uT.value + dt) % 1000; u.uSky.value.copy(M); WAY.uGal.value.copy(GAL).multiply(M.transpose()); }
}
