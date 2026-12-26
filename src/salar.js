/* What one sees from the plain at the end of the way down (descent.js, room 1): the salt as far as its shore, and round it the mountains of the high desert. The strip, the slopes near it and the light are those of puna.js; in here are the paint of the salt and the ring of mountains beyond it.
 * The mountains are real ones and stand in the right direction from the middle of the Salar de Arizaro, with their real heights; ASSUMED is only that they stand nearer than in truth, half as far off, so that they look twice as high (docs/DESIGN.md: realism for the eyes, but the eyes want something to look at). The black cone on the salt, the Cono de Arita, stands on another side of it in truth, and thirty kilometres further off.
 *   const o = ring(U); scene.add(o)      // U: the uniforms of puna.js */
import * as THREE from 'three'; import { clamp, lerp, smooth, noise } from './world.js'; import { SALT } from './descent.js';
const PI = Math.PI, AZ = 480, RINGS = 74, FROM = 4000, TO = 60000, MID = [275, 0];
/** Plates of salt with raised seams, for the painter of the ground. x: how far from the nearest seam, in plates; yz: which way that seam lies; w: a number for each plate. */
export const SALTY = `
  vec2 pl2(vec2 p){ vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return .12+.76*fract((q.xx+q.yz)*q.zy); }
  vec4 plates(vec2 p){ vec2 i = floor(p), f = p-i, mr = vec2(0.), mg = vec2(0.), dir = vec2(0.,1.); float md = 8., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x),float(y)), o = pl2(i+g), r = g+o-f; float d = dot(r,r); if (d < md) { md = d; mr = r; mg = g; id = o.x; } }
    md = 8.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = mg+vec2(float(x),float(y)), r = g+pl2(i+g)-f, e = r-mr; if (dot(e,e) > 1e-5) { e = normalize(e); float d = dot(.5*(mr+r), e); if (d < md) { md = d; dir = e; } } } return vec4(md, dir, (id-.12)/.76); }`;
/** [name, compass, how far, how high above the salt, how wide its foot, m; how sharp; from which height on it is white]. The first four are the great ones, the others only have to be there. */
export const MOUNTAINS = [['Llullaillaco', 262, 27000, 3280, 13500, 1.35, 1700], ['Socompa', 306, 17500, 2590, 8200, 1.22, 1450], ['Aracar', 2, 20500, 2635, 8000, 1.15, 1700], ['Macón', 68, 34000, 2150, 13000, 1.3, 1900], ['', 288, 41000, 1500, 9000, 1.5, 1300], ['', 325, 33000, 1250, 8000, 1.5, 1500], ['', 340, 39000, 1750, 9500, 1.4, 1500], ['', 20, 27000, 1100, 8000, 1.6, 1500], ['', 45, 25000, 1350, 9000, 1.5, 1500], ['', 100, 17000, 1900, 9000, 1.3, 1300], ['', 135, 15000, 1700, 9500, 1.3, 1300], ['', 170, 19000, 1650, 9500, 1.4, 1400], ['', 205, 14000, 1500, 8500, 1.4, 1300], ['', 235, 17000, 1800, 9500, 1.4, 1400]]
  .map(([name, b, far, high, foot, sharp, white]) => { const a = (b - 230) * PI / 180; return { name, a, far, high, foot, sharp, white, x: far * Math.cos(a), z: far * Math.sin(a) }; });
/** How far the salt reaches, m: to the north-west, where one looks from the lap, for eleven kilometres. a: seen from above, from +x to +z. */
const shore = (a) => 6900 - 2500 * Math.cos(a - 0.35) + 700 * noise(Math.cos(a) * 3 + 5, Math.sin(a) * 3);
/** How high it stands there, m above the salt. */
function rise(a, r) {
  const x = r * Math.cos(a), z = r * Math.sin(a), out = r - shore(a); let y = out <= 0 ? 0 : 0.010 * out + smooth(0, 9000, out) * 160 * (1 + noise(x / 5200, z / 5200)); if (out > 0) { const n = 1 - Math.abs(noise(x / 4300 + 9, z / 4300)), m = 1 - Math.abs(noise(x / 1700, z / 1700 + 4)); y += smooth(1500, 9000, out) * (430 * n ** 3 + 150 * m * m * n); }
  for (const q of MOUNTAINS) { const e = Math.hypot(x - q.x, z - q.z) / q.foot; if (e >= 1) continue; const t = Math.atan2(z - q.z, x - q.x), rib = 1 + 0.13 * noise(t * 3.1 + q.far, e * 2.2) * smooth(0.03, 0.3, e) + 0.07 * noise(t * 8 + 3, e * 5) * smooth(0.05, 0.4, e); y = Math.max(y, y * 0.4 + q.high * (1 - e) ** q.sharp * rib); } return y;
}
export function ring(U) {
  const P = [], N = [], F = [], I = [], n = AZ + 1, K = (TO / FROM) ** (1 / (RINGS - 1)), R = Array.from({ length: RINGS }, (_, k) => FROM * K ** k), H = R.map((r) => Array.from({ length: n }, (_, j) => rise(2 * PI * j / AZ, r))), squeeze = (r) => 4000 + 1650 * (1 - Math.exp(-(r - 4000) / 9000)), EYE = SALT + 2;
  R.forEach((r, k) => { for (let j = 0; j < n; j++) { const a = 2 * PI * j / AZ, y = H[k][j] - r * r / 12742000 * 0.87, q = squeeze(r), c = Math.cos(a), s = Math.sin(a), b = (p, m) => H[clamp(p, 0, RINGS - 1)][(m + AZ) % AZ], dr = (b(k + 1, j) - b(k - 1, j)) / (r * (K - 1 / K)), da = (b(k, j + 1) - b(k, j - 1)) / (4 * PI / AZ * r), l = 1 / Math.hypot(dr, 1, da); P.push(MID[0] + q * c, EYE + (y + SALT - EYE) * q / r, MID[1] + q * s); N.push((-dr * c + da * s) * l, l, (-dr * s - da * c) * l); F.push(r, H[k][j], r - shore(a)); } });      // pushed together as in puna.js: what lies sixty kilometres off is drawn five and a half away, as high as it looks
  for (let k = 0; k < RINGS - 1; k++) for (let j = 0; j < AZ; j++) { const v = k * n + j; I.push(v, v + 1, v + n, v + 1, v + n + 1, v + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('far', new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); const V = () => new THREE.Color(0, 0, 0);
  const m = new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { uFog: U.uFog, uSun: U.uSun, tN: U.tN, uBeam: { value: V() }, uSky: { value: V() }, uD: { value: 0.00002 } },
    vertexShader: 'attribute vec3 far; varying vec3 vN, vP, vF; void main(){ vN = normal; vP = position; vF = far; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: `varying vec3 vN, vP, vF; uniform sampler2D tN; uniform vec3 uFog, uSun, uBeam, uSky; uniform float uD; float gn(vec2 p){ vec2 i=floor(p), f=p-i; return textureLod(tN, (i+.5+f*f*(3.-2.*f))/256., 0.).r; }
      void main(){ vec3 n = normalize(vN); vec2 d0 = vP.xz-vec2(${MID[0]}.,${MID[1]}.); float r = length(d0), k = vF.x/r; vec2 p = d0*k; float an = atan(d0.y, d0.x), a = gn(p*.0009), b = gn(p*.0031+9.), c1 = gn(p*.009+4.), rib = gn(vec2(an*70., vF.y*.0011+a*3.)), bed = gn(vec2(vF.y*.007+a*2.4, 4.5));
        n = normalize(n+vec3(b-.5, 0., c1-.5)*.55*smoothstep(40.,300.,vF.y)); vec3 c = mix(vec3(.260,.180,.130), vec3(.205,.176,.170), smoothstep(.35,.65,a*.6+b*.4)); c = mix(c, vec3(.300,.135,.090), .7*smoothstep(.58,.78,bed)); c = mix(c, vec3(.120,.105,.108), .6*smoothstep(.36,.18,bed)); c *= .72+.56*rib;      // rust, ochre and slate, in ribs
        c = mix(vec3(.380,.290,.200)*(.85+.3*b), c, smoothstep(60., 420., vF.y)); float white = smoothstep(1250., 1850., vF.y+520.*(b-.5)+300.*(rib-.5)); c = mix(c, vec3(.84,.87,.92), white*.93); c = mix(c, vec3(.74,.73,.70)*(.92+.16*b), smoothstep(250., -150., vF.z+500.*(a-.5)));      // the foot of the slopes is pale gravel, and before it lies the salt
        c *= uBeam*.32*max(dot(n,uSun),0.) + uSky*(.22+.20*n.y); vec3 f = 1.-exp(-uD*vF.x*.72*vec3(.40,.66,1.20)); gl_FragColor = vec4(mix(c, uFog*vec3(.80,.92,1.06), f), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1000; return o;
}
void lerp;
