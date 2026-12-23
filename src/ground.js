/* Everything underfoot: the deformable track, the land around it, the far escarpment, the river, the log bridge, the sky. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, rng, DS, DD, ND, HALF, CHUNK, ROUTE, RIVER } from './world.js';

/** Sun this weak is behind cloud: an even light, no shadows, no flecks. Above the second figure it casts both in full. */
export const CLOUD = [0.45, 1.2];
// Sunlight reaches the track through gaps in the canopy. Every lit material gets it, by patching three's own light loop.
const K = THREE.ShaderChunk;
K.lights_pars_begin += `
  float dH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float dN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(dH(i),dH(i+vec2(1,0)),f.x),mix(dH(i+vec2(0,1)),dH(i+vec2(1,1)),f.x),f.y); }
  vec2 rings(vec2 p, float t, float rain){                               // where raindrops land on water: small rings that spread and fade
    vec2 g = vec2(0.); for (int l = 0; l < 2; l++) { vec2 q = p*(l == 0 ? 3.1 : 4.7) + float(l)*17.3, i = floor(q); float ph = t*(1.7+dH(i+9.)) + dH(i)*7., n = floor(ph), k = ph-n; if (dH(i+n*3.1) > rain) continue;
      vec2 d = q - i - .5 - (vec2(dH(i+n*1.7), dH(i+n*2.3+5.))-.5)*.34; float r = length(d), a = (r-k*.30)*34.; g += d/max(r,.02)*sin(a)*exp(-a*a*.07)*(1.-k); } return g; }
  float dapple(vec3 vp, vec3 l, vec3 c){ vec3 w = cameraPosition - vp*mat3(viewMatrix), L = l*mat3(viewMatrix); vec2 q = w.xz - L.xz*(w.y/max(.2,L.y));
    float n = dN(q*.11)*.6 + dN(q*.55+7.)*.28 + dN(q*1.9+3.)*.12; return mix(.5, smoothstep(.40,.60,n), smoothstep(${CLOUD.map((v) => v.toFixed(2))}, max(c.r,c.b))); }`;
K.lights_fragment_begin = K.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= dapple(vViewPosition, directLight.direction, directLight.color);');
K.lights_fragment_begin = K.lights_fragment_begin.replace(/(getSpotLightInfo\([\s\S]*?)(RE_Direct\()/, '$1if (directLight.visible) $2');      // no work for the headlights where they do not shine
// Shadow edges. Three's own filter scatters its samples differently for every pixel of the screen, so edges boil when the camera moves. This one is a smooth 5 x 5 tent that stays put
// on the ground (Castano's nine samples), and shadows fade out before the border of the map instead of ending there.
K.shadowmap_pars_fragment = K.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, `vec2 st = shadowCoord.xy*shadowMapSize + .5, fr = fract(st), at = (floor(st) - .5)*texelSize;
  vec3 wx = vec3(4.-3.*fr.x, 7., 1.+3.*fr.x), wy = vec3(4.-3.*fr.y, 7., 1.+3.*fr.y), ox = vec3((3.-2.*fr.x)/wx.x-2., (3.+fr.x)/7., fr.x/wx.z+2.)*texelSize.x, oy = vec3((3.-2.*fr.y)/wy.x-2., (3.+fr.y)/7., fr.y/wy.z+2.)*texelSize.y;
  shadow = 0.; for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) shadow += wx[i]*wy[j]*texture(shadowMap, vec3(at + vec2(ox[i], oy[j]), shadowCoord.z));
  vec2 e = abs(shadowCoord.xy - .5); shadow = mix(shadow/144., 1., smoothstep(.41, .49, max(e.x, e.y)));`);

/** Churned clay: lumps of three sizes, some places bare. 2.4 m square, seamless; slopes in N, shade in the crevices in D. */
function clods(D, N, at, size) {
  const M = size / 2, H = new Float32Array(M * M), R = rng(31), F = [9, 19, 41].map((n) => Array.from({ length: n * n }, () => [R(), R(), 0.25 + 0.75 * R()])), amp = [0.070, 0.036, 0.015];
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const a = x / M, b = y / M, wx = a + 0.012 * Math.sin(b * 37.7 + 2 * Math.sin(a * 25.1)), wy = b + 0.012 * Math.sin(a * 31.4 + 2 * Math.sin(b * 18.85)); let h = 0;
    [9, 19, 41].forEach((n, l) => { const u = wx * n, v = wy * n, i = Math.floor(u), j = Math.floor(v); let m = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const f = F[l][((j + q + n) % n) * n + (i + p + n) % n], dx = i + p + f[0] - u, dy = j + q + f[1] - v, t = 1 - (dx * dx + dy * dy) / (0.72 * f[2]); if (t * f[2] > m) m = t * f[2]; } h += amp[l] * Math.sqrt(m); }); H[y * M + x] = h;
  }
  const u8 = (v) => clamp(Math.round(v * 255), 0, 255), g = M / 2.4 / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = x % M, j = y % M, h = H[j * M + i], sx = (H[j * M + (i + 1) % M] - H[j * M + (i + M - 1) % M]) * g, sy = (H[((j + 1) % M) * M + i] - H[((j + M - 1) % M) * M + i]) * g, k = at + (y * size + x) * 4;
    N[k] = u8(0.5 - sx * 0.4); N[k + 1] = u8(0.5 + sy * 0.4); N[k + 2] = 200; N[k + 3] = 255; D[k] = D[k + 1] = D[k + 2] = u8(0.50 + h * 4.6); D[k + 3] = 255;
  }
}
const LAYERS = ['red_laterite_soil_stones', 'red_mud_stones', 'forest_leaves_02', 'brown_mud_leaves_01', 'red_dirt_mud_01'];
async function arrays(size = 1024) {
  const img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + u)); i.src = u; });
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  const px = (i) => { g.drawImage(i, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; };
  const n = size * size * 4, D = new Uint8Array(n * (LAYERS.length + 1)), N = new Uint8Array(D.length); clods(D, N, n * LAYERS.length, size);
  await Promise.all(LAYERS.map(async (name, l) => {
    const [a, b, r] = await Promise.all(['diff', 'nor', 'arm'].map((k) => img(`assets/tex/${name}_${k}.jpg`)));
    const A = px(a); D.set(A, n * l); const B = px(b); N.set(B, n * l); const R = px(r); for (let i = 0; i < n; i += 4) { D[n * l + i + 3] = R[i]; N[n * l + i + 2] = R[i + 1]; N[n * l + i + 3] = 255; }
  }));
  const T = (d, srgb) => { const t = new THREE.DataArrayTexture(d, size, size, LAYERS.length + 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return [T(D, true), T(N, false)];
}

const LAST = 5;      // the ground is the dearest thing to shade: drawn after all that stands on it, it is only worked out where it can be seen
export class Ground {
  constructor(world) { this.w = world; this.group = new THREE.Group(); this.chunks = new Map(); this.U = { uRain: { value: 0 }, uWet: { value: 0.3 }, uT: { value: 0 }, uTruck: { value: Array.from({ length: 5 }, () => new THREE.Vector4(1e6, 0, 0, 1)) }, uFog: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) } }; }
  async load(sky) {
    [this.U.tD, this.U.tN] = (await arrays()).map((value) => ({ value }));
    this.mat = this.material(); this.index = [1, 2, 4].map((q) => { const id = []; for (let i = 0; i < CHUNK; i += q) for (let j = 0; j < ND - 1; j += q) { const a = i * ND + j, b = a + q, c = a + q * ND, d = c + q; id.push(a, c, b, b, c, d); } return new THREE.BufferAttribute(new Uint16Array(id), 1); });
    this.loose(); this.land(); this.far(); this.water(); this.bridge(); this.skyDome(sky);
  }
  material() {
    const m = new THREE.MeshStandardMaterial({ roughness: 1 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 data, more; attribute vec2 sd; varying vec4 vD; varying vec3 vW, vWN, vM; varying vec2 vS;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vD = data; vM = vec3(more.x, more.yz*2.-1.); vS = sd; vW = position; vWN = normal;
        #ifdef USE_INSTANCING
        vW = (instanceMatrix*vec4(position,1.)).xyz; vWN = normalize(mat3(instanceMatrix)*normal); vM = vec3(0.); vD = vec4(.7,.3,0.,1.);
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray tD, tN; uniform float uWet, uT, uRain; uniform vec4 uTruck[5]; varying vec4 vD; varying vec3 vW, vWN, vM; varying vec2 vS;
        vec3 gN; float gR, gA;
        float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
        void lay(float l, vec2 uv, float w, float k, inout vec4 c, inout vec4 n){ if (w < .03) return; vec4 a = texture(tD, vec3(uv,l)), b = texture(tN, vec3(uv,l));
          vec2 u2 = mat2(.8,-.6,.6,.8)*uv*.37+.31; a = mix(a, texture(tD, vec3(u2,l)), k); c += a*w; n += b*w; }`)
        .replace('#include <map_fragment>', `
          vec2 q = vW.xz; float steep = 1.-smoothstep(.62,.86,vWN.y); if (steep > .5) q = vec2(vW.x+vW.z, vW.y*1.2);
          float m1 = gn(vW.xz*.31), m2 = gn(vW.xz*1.7), m3 = gn(vW.xz*6.5), churn = vD.x, soft = vD.y, trk = clamp(vD.w + (m1*.6+m2*.4-.5)*.9*(vD.w*(1.-vD.w)*4.), 0., 1.);
          float floorK = (1.-trk)*(1.-steep*.8), mud = clamp(smoothstep(.12,.55,churn + soft*.6 + (m2-.5)*.35), 0., 1.)*trk, edge = floorK*smoothstep(.35,.75,m1*.6+m2*.4)*.8;
          float w2 = floorK - edge, w3 = edge, wt = 1.-floorK, w1 = wt*mud, w4 = wt*(1.-mud)*smoothstep(.35,.65,m1), w0 = wt*(1.-mud) - w4;
          { float a = w0*w0, b = w1*w1, e = w2*w2, f = w3*w3, g = w4*w4, t = a+b+e+f+g; w0 = a/t; w1 = b/t; w2 = e/t; w3 = f/t; w4 = g/t; }
          vec4 c = vec4(0.), n = vec4(0.); float far = smoothstep(5., 40., vViewPosition.z)*.6 + .2*m2;
          lay(0., q*.42, w0, far, c, n); lay(1., q*.36, w1, far, c, n); lay(2., q*.33, w2, far, c, n); lay(3., q*.40, w3, far, c, n); lay(4., q*.5, w4, far, c, n);
          vec3 earth = mix(vec3(1.18,.86,.62), vec3(1.42,.98,.60), m1); c.rgb *= mix(vec3(.62,.66,.48), earth, wt);
          c.rgb *= mix(.80, 1.14, m1*.5+m3*.5);
          float wet = clamp(uWet*.9 + mud*.55 - steep*.15, 0., 1.);
          float pud = smoothstep(.40, .62, vD.z*(.55+.75*uWet) + mud*.10 + (m2-.5)*.22)*trk*(1.-steep)*smoothstep(.15,.4,uWet+soft*.5);
          float cl = clamp(smoothstep(.10,.55,churn)*1.15, 0., 1.)*wt*(1.-pud)*(1.-.55*vM.x); vec2 cn = vec2(0.);               // churned clay, broken into lumps
          if (cl > .01) { vec4 k = texture(tN, vec3(vW.xz*.417,5.)); cn = (k.xy*2.-1.)*1.8*cl; c.rgb *= mix(1., texture(tD, vec3(vW.xz*.417,5.)).r*1.62, cl); }
          float pr = vM.x*(1.-pud)*(1.-smoothstep(.25,.6,fwidth(vS.x)/.11));                                                   // the print of a bar tread
          if (pr > .02) { float b = fract((vS.x+.3*vS.y)/.11); cn += vec2(vM.y,-vM.z)*(smoothstep(.02,.1,b)*(1.-smoothstep(.1,.2,b)) - smoothstep(.5,.58,b)*(1.-smoothstep(.58,.68,b)))*1.5*pr; c.rgb *= mix(1., mix(1.08,.62,smoothstep(.06,.2,b)*(1.-smoothstep(.5,.64,b))), pr); }
          c.rgb *= mix(1., .52, wet*(1.-.35*floorK)); c.rgb = mix(c.rgb, vec3(.155,.080,.040), pud*.80);
          vec2 nn = (n.xy/max(.01, w0+w1+w2+w3+w4)*2.-1.)*mix(1.25, .9, wet)*(1.-far*.4) + cn; nn = mix(nn, uRain > .02 && pud > .05 ? rings(vW.xz, uT, uRain)*.55*smoothstep(16., 5., vViewPosition.z) : vec2(0.), pud);
          gN = normalize(vWN + vec3(nn.x, 0., -nn.y)*(steep > .5 ? .5 : .85)); if (pud > .01) gN = normalize(mix(gN, vec3(nn.x,1.,nn.y), pud));
          gR = mix(mix(clamp(n.z, .55, 1.), .36 + .3*m3, wet*(.45+.55*mud)*(1.-.6*floorK)), .06, smoothstep(.6,.98,pud)); gA = mix(c.a, 1., .3); { vec3 v = fwidth(gN); gR = min(1., sqrt(gR*gR + min(.35, dot(v,v)*.5))); }      // bumps smaller than a pixel make it duller, or wet mud glitters as one moves
          for (int i = 0; i < 5; i++) { vec2 d = vW.xz - uTruck[i].xy; if (dot(d,d) > 30.) continue; vec2 l = abs(vec2(d.x*uTruck[i].w - d.y*uTruck[i].z, dot(d, uTruck[i].zw))); // under a truck it is dark
            float e = length(max(l - vec2(.55, 1.75), 0.)); gA *= mix(.22, 1., smoothstep(0., 1.05, e)); }
          diffuseColor.rgb = c.rgb;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(gN,0.)).xyz);')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gA; reflectedLight.indirectSpecular *= gA*gA; reflectedLight.directDiffuse *= mix(1.,gA,.5);');
    };
    return m;
  }

  // ---------- the track, in pieces 12 m long ----------
  fill(c, g) {
    const w = this.w, P = g.attributes.position.array, N = g.attributes.normal.array, D = g.attributes.data.array, M = g.attributes.more.array, h = w.h; let v = 0;
    for (let a = 0; a <= CHUNK; a++) {
      const i = Math.min(w.ns - 1, c * CHUNK + a), i0 = Math.max(0, i - 1), i1 = Math.min(w.ns - 1, i + 1), tx = w.tx[i], tz = w.tz[i], px = w.px[i], pz = w.pz[i];
      for (let j = 0; j < ND; j++, v++) {
        const d = (j - (ND - 1) / 2) * DD, k = i * ND + j, j0 = j ? j - 1 : 0, j1 = j < ND - 1 ? j + 1 : j, y = h[k];
        P[3 * v] = px + tz * d; P[3 * v + 1] = y; P[3 * v + 2] = pz - tx * d;
        const hs = (h[i1 * ND + j] - h[i0 * ND + j]) / ((i1 - i0) * DS), hd = (h[i * ND + j1] - h[i * ND + j0]) / ((j1 - j0) * DD), nx = -(hs * tx + hd * tz), nz = -(hs * tz - hd * tx), l = 127 / Math.hypot(nx, 1, nz);
        N[3 * v] = nx * l; N[3 * v + 1] = l; N[3 * v + 2] = nz * l;
        const jl = Math.max(0, j - 4), jr = Math.min(ND - 1, j + 4), hol = (h[i * ND + jl] + h[i * ND + jr]) / 2 - y, ad = Math.abs(d);
        D[4 * v] = w.churn[k] * 255; D[4 * v + 1] = Math.min(255, w.soft[k] * 510); D[4 * v + 2] = clamp(hol * 5, 0, 1) * 255; D[4 * v + 3] = (1 - smooth(2.3, 5.2, ad)) * 255; M[4 * v] = w.tread[k] * 255;
      }
    }
    for (const n of ['position', 'normal', 'data', 'more']) g.attributes[n].needsUpdate = true;
  }
  chunk(c) {
    const g = new THREE.BufferGeometry(), n = (CHUNK + 1) * ND;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n * 3), 3, true)); g.setAttribute('data', new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true));
    const sd = new Float32Array(n * 2), M = new Uint8Array(n * 4), w = this.w; for (let a = 0, v = 0; a <= CHUNK; a++) { const i = Math.min(w.ns - 1, c * CHUNK + a); for (let j = 0; j < ND; j++, v++) { sd[2 * v] = i * DS; sd[2 * v + 1] = (j - (ND - 1) / 2) * DD; M[4 * v + 1] = (w.tx[i] * 0.5 + 0.5) * 255; M[4 * v + 2] = (w.tz[i] * 0.5 + 0.5) * 255; } }
    g.setAttribute('sd', new THREE.BufferAttribute(sd, 2)); g.setAttribute('more', new THREE.BufferAttribute(M, 4, true));       // where on the route; a tyre's print and which way it runs
    this.fill(c, g); g.setIndex(this.index[0]); g.computeBoundingSphere(); g.boundingSphere.radius += 1;
    const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = LAST; this.group.add(m); this.chunks.set(c, m); return m;
  }
  refresh() { for (const [c, m] of this.chunks) this.fill(c, m.geometry); this.w.dirty.clear(); }
  update(s, dt, eye, far) {                                                  // s: where the camera is along the route; far: how far one sees in this haze
    this.U.uT.value += dt; for (const m of this.tiles) m.visible = Math.hypot(m.userData.x - eye.x, m.userData.z - eye.z) < far + 70; const w = this.w, last = Math.floor((w.ns - 1) / CHUNK); let made = 0;
    for (let c = Math.max(0, Math.floor((s - 110) / 12)); c <= Math.min(last, Math.floor((s + 150) / 12)); c++) if (!this.chunks.has(c)) { if (made++ > 2 && Math.abs(c * 12 - s) > 40) continue; this.chunk(c); }
    let n = 0; for (const c of w.dirty) { const m = this.chunks.get(c); w.dirty.delete(c); if (m) { this.fill(c, m.geometry); if (++n > 2) break; } }
    for (const [c, m] of this.chunks) { const e = Math.abs(c * 12 + 6 - s); m.visible = e < 170; const q = this.index[e < 30 ? 0 : e < 60 ? 1 : 2]; if (m.geometry.index !== q) m.geometry.setIndex(q); }
  }

  // ---------- clods the wheels have thrown up: on the berms and between the ruts ----------
  loose() {
    const w = this.w, R = rng(12), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.36 * noise(p.getX(i) * 2.1 + 9, p.getY(i) * 2.1 + p.getZ(i) * 1.3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals();
    this.clodRows = []; for (let r = 0; r * 10 < w.len; r++) {
      const row = []; this.clodRows.push(row); for (let k = 0; k < 170; k++) { const s = (r + R()) * 10, d = (R() + R() - 1) * 3.9, i = Math.round(s / DS), j = Math.round(d / DD + (ND - 1) / 2), q = i * ND + j, sz = R() ** 3; if (i >= w.ns || w.churn[q] * 0.75 < R() || w.h[q - 4] + w.h[q + 4] > 2 * w.h[q] + 0.05) continue; const a = w.at(s, d); row.push({ x: a.x, z: a.z, y: w.h[q], r: 0.022 + 0.075 * sz, ry: R() * 6.28, rx: R() * 0.8, flat: 0 }); } }
    this.clod = new THREE.InstancedMesh(g, this.mat, 900); this.clod.frustumCulled = false; this.clod.castShadow = this.clod.receiveShadow = true; this.clod.count = 0; this.group.add(this.clod); this.o = new THREE.Object3D();
  }
  /** Clods near the camera, set down on the mud as it is now; a wheel over one flattens it. */
  strew(cam, s, truck) {
    let n = 0; const o = this.o, m = this.clod, w = this.w; for (let r = Math.max(0, Math.floor((s - 16) / 10)); r <= Math.min(this.clodRows.length - 1, Math.floor((s + 16) / 10)); r++) for (const c of this.clodRows[r]) {
      const e = Math.hypot(c.x - cam.x, c.z - cam.z); if (e > 16 || n >= 900) continue; if (Math.abs(c.x - truck.p[0]) < 3 && Math.abs(c.z - truck.p[2]) < 3) { c.y = w.height(c.x, c.z); for (const W of truck.wheel) if (W.contact && Math.hypot(c.x - W.c[0], c.z - W.c[2]) < 0.2) c.flat = 0.7; }
      const k = c.r * smooth(16, 12, e); o.position.set(c.x, c.y + k * (0.25 - c.flat * 0.5), c.z); o.rotation.set(c.rx, c.ry, 0); o.scale.set(k, k * (1 - c.flat), k * 0.85); o.updateMatrix(); m.setMatrixAt(n++, o.matrix);
    } m.count = n; m.instanceMatrix.needsUpdate = true;
  }

  // ---------- the land either side, 4 m apart, tucked under the track ----------
  land() {
    const w = this.w, S = 4, T = 24, q = {}, nx = Math.floor(w.gw * w.cell / S), nz = Math.floor(w.gh * w.cell / S), H = new Float32Array((nx + 1) * (nz + 1)), use = new Uint8Array(H.length);
    for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const x = w.gx0 + a * S, z = w.gz0 + b * S, k = b * (nx + 1) + a; w.locate(x, z, q); if (q.far) { H[k] = w.demAt(x, z); use[k] = 1; continue; } const d = Math.abs(q.d); use[k] = 1; H[k] = (d < HALF ? w.gridH(q.s, clamp(q.d, -12.5, 12.5)) : w.shape(q.s, q.d, x, z)) - (d < 12 ? 2.6 : 0); }
    this.box = [w.gx0, w.gz0, w.gx0 + nx * S, w.gz0 + nz * S]; this.tiles = [];
    for (let tb = 0; tb < nz; tb += T) for (let ta = 0; ta < nx; ta += T) {
      const W = Math.min(T, nx - ta), B = Math.min(T, nz - tb), P = [], N = [], D = [], I = [];
      for (let b = 0; b <= B; b++) for (let a = 0; a <= W; a++) { const i = ta + a, j = tb + b, k = j * (nx + 1) + i, h = (u, v) => H[clamp(v, 0, nz) * (nx + 1) + clamp(u, 0, nx)], gx = (h(i - 1, j) - h(i + 1, j)) / (2 * S), gz = (h(i, j - 1) - h(i, j + 1)) / (2 * S), l = 1 / Math.hypot(gx, 1, gz); P.push(w.gx0 + i * S, H[k], w.gz0 + j * S); N.push(gx * l, l, gz * l); D.push(0, 0, 0, 0); if (a < W && b < B) { const v = b * (W + 1) + a; I.push(v, v + W + 1, v + 1, v + 1, v + W + 1, v + W + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('data', new THREE.Float32BufferAttribute(D, 4)); g.setIndex(I); const m = new THREE.Mesh(g, this.mat); m.renderOrder = LAST + 1; m.userData = { x: w.gx0 + (ta + W / 2) * S, z: w.gz0 + (tb + B / 2) * S }; this.group.add(m); this.tiles.push(m);
    }
  }
  far() {                                                                    // the escarpment beyond, seen as unbroken canopy
    const w = this.w, Q = 3, n = Math.floor(511 / Q), P = [], C = [], I = [], [x0, z0, x1, z1] = this.box;
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) {
      const x = (a * Q - 130) * 9.52, z = (b * Q - 195) * 9.52, inside = x > x0 + 30 && x < x1 - 30 && z > z0 + 30 && z < z1 - 30; let near = 1e9; if (x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60) for (let i = 0; i < w.ns; i += 60) near = Math.min(near, Math.hypot(w.px[i] - x, w.pz[i] - z));
      P.push(x, w.demAt(x, z) + (near < 125 ? -40 : 16 + 8 * noise(x / 21, z / 21)), z); const v = 0.75 + 0.35 * noise(x / 17 + 9, z / 23); C.push(0.050 * v, 0.085 * v, 0.030 * v); void inside;
      if (a < n && b < n) { const v0 = b * (n + 1) + a; I.push(v0, v0 + n + 1, v0 + 1, v0 + 1, v0 + n + 1, v0 + n + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <map_fragment>', 'float cn = dN(vW.xz*.09)*.5+dN(vW.xz*.31)*.3+dN(vW.xz*.9)*.2; diffuseColor.rgb *= .35+1.3*cn*cn*2.;').replace('#include <common>', '#include <common>'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix*vec4(dN(vW.xz*.2)-.5,0.,dN(vW.xz*.2+40.)-.5,0.)).xyz*1.6);'); };
    const o = new THREE.Mesh(g, m); o.renderOrder = LAST + 2; this.group.add(o);
  }

  // ---------- the river ----------
  water() {
    const w = this.w, S0 = ROUTE.river - 40, S1 = ROUTE.river + 40, a0 = 64, b0 = 110, P = [], D = [], I = [];
    for (let i = 0; i <= a0; i++) for (let j = 0; j <= b0; j++) { const u = j / b0 * 2 - 1, d = Math.sign(u) * (Math.abs(u) ** 1.7) * 118, p = w.at(lerp(S0, S1, i / a0), d); P.push(p.x, w.riverY, p.z); D.push(w.riverY - w.height(p.x, p.z)); if (i < a0 && j < b0) { const v = i * (b0 + 1) + j; I.push(v, v + b0 + 1, v + 1, v + 1, v + b0 + 1, v + b0 + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
    const t = w.at(ROUTE.river, 0), fl = new THREE.Vector2(-t.tz, t.tx);                          // it runs from the left bank to the right across the track
    const m = new THREE.MeshStandardMaterial({ color: '#5a3a20', roughness: 0.08, transparent: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = this.U.uT; s.uniforms.uTruck = this.U.uTruck; s.uniforms.uFl = { value: fl }; s.uniforms.uWet = this.U.uWet; s.uniforms.uRain = this.U.uRain;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float deep; varying float vDp; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDp = deep; vW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vDp; varying vec3 vW; uniform float uT, uWet, uRain; uniform vec2 uFl; uniform vec4 uTruck[5];`)
        .replace('#include <map_fragment>', `vec2 f = uFl, sd = vec2(-f.y,f.x); vec2 q = vec2(dot(vW.xz,f) - uT*1.3, dot(vW.xz,sd)); float fp = smoothstep(.05,.45,max(length(dFdx(q)),length(dFdy(q)))); float a1 = dN(q*vec2(.7,1.6)), a2 = dN(q*vec2(2.3,4.)+uT*.35), a3 = dN(q*vec2(6.,9.)-uT*.6);
          float wake = 0.; { vec2 d = vW.xz-uTruck[0].xy; float al = dot(d,f), cr = abs(dot(d,sd)); wake = smoothstep(1.2,.2,abs(cr-1.6-.35*max(al,0.)))*smoothstep(9.,0.,al)*step(-2.6,al)*step(-6.,-abs(vDp)); }
          float foam = smoothstep(.24,.02,vDp + (a2-.5)*.22)*.55 + mix(smoothstep(.70,.86,a1*.6+a2*.4),.12,fp)*.35 + wake*smoothstep(.45,.7,a2*.5+a3*.5)*.8;
          diffuseColor.rgb = mix(mix(vec3(.150,.088,.046), vec3(.078,.047,.026), smoothstep(.1,1.2,vDp)), vec3(.40,.31,.22), clamp(foam,0.,1.)*.75); diffuseColor.a = smoothstep(-.01,.16,vDp)*mix(.86,.97,smoothstep(.2,.9,vDp));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.07,.34,fp) + uRain*.10*smoothstep(8.,30.,vViewPosition.z),.7,clamp(foam,0.,1.));')
        .replace('#include <normal_fragment_maps>', `vec2 e = vec2(.06,0.); vec2 k = q*vec2(1.2,2.6), k2 = q*vec2(5.,8.)+uT*.7; float n0 = dN(k), n1 = dN(k2); vec2 gr = (vec2(dN(k+e.xy)-n0, dN(k+e.yx)-n0)*.075 + vec2(dN(k2+e.xy)-n1, dN(k2+e.yx)-n1)*.055)/.06*(1.+uWet*.4)*(1.-fp); if (uRain > .02 && vViewPosition.z < 18.) { vec2 g = rings(vW.xz, uT, uRain)*.42*smoothstep(18., 6., vViewPosition.z); gr += vec2(dot(g,f), dot(g,sd)); } normal = normalize((viewMatrix*vec4(-gr.x*f.x-gr.y*sd.x, 1., -gr.x*f.y-gr.y*sd.y, 0.)).xyz);`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>                                        // what it mirrors: the forest on both banks, sky only above the trees and along the river
          { vec3 rw = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float ac = abs(dot(normalize(rw.xz+1e-4), sd)), tr = mix(.10,.60,ac*ac) + (dN(vec2(atan(rw.z,rw.x)*9., 3.))-.5)*.22; radiance = mix(mix(vec3(.030,.040,.026), fogColor*.42, .45)*(.6+.8*dN(rw.xz*14.)), radiance, smoothstep(tr-.07, tr+.09, rw.y)); }`);
    };
    const o = this.river = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 1; this.group.add(o);
  }

  // ---------- the bridge: four felled trunks, and what the crew lashes across them ----------
  bridge() {
    const w = this.w, b = w.bridge, T = new THREE.TextureLoader(), t = (n, s) => { const x = T.load(`assets/tex/japanese_camphor_bark_${n}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(1, s); if (n === 'diff') x.colorSpace = THREE.SRGBColorSpace; return x; };
    const bark = this.bark = new THREE.MeshStandardMaterial({ map: t('diff', 6), normalMap: t('nor', 6), roughness: 0.85, color: '#b39a80' }), end = new THREE.MeshStandardMaterial({ color: '#a8835a', roughness: 0.8 });
    const A = (s, d, y) => { const p = w.at(s, d); return new THREE.Vector3(p.x, y, p.z); }, log = (a, c, r, m = bark) => { const L = a.distanceTo(c), g = new THREE.CylinderGeometry(r * 0.94, r, L, 16, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.05 * noise(p.getY(i) * 1.3 + r * 90, Math.atan2(p.getZ(i), p.getX(i)) * 1.5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const o = new THREE.Mesh(g, [m, end, end]); o.position.copy(a).add(c).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()); o.castShadow = o.receiveShadow = true; return o; };
    for (const d of b.logs) this.group.add(log(A(b.s0 - 0.5, d, b.y0), A(b.s1 + 0.5, d, b.y1), b.r));
    const at = (s) => lerp(b.y0, b.y1, (s - b.s0) / (b.s1 - b.s0)) + b.r, R = rng(5); this.bays = [];
    for (let i = 0; i < 6; i++) { const g = new THREE.Group(), L = (b.s1 - b.s0) / 6; for (let k = 0; k < 9; k++) { const s = b.s0 + L * (i + (k + 0.5) / 9), e = 0.10 * (R() - 0.5), r = 0.055 + 0.018 * R(); g.add(log(A(s + e, -1.62 - 0.2 * R(), at(s) + 0.02), A(s - e, 1.62 + 0.2 * R(), at(s) + 0.02), r)); } g.visible = false; this.group.add(g); this.bays.push(g); }
    const p = w.at(b.s0 - 5, 3.6); this.pile = new THREE.Group(); this.pileAt = { x: p.x, z: p.z, s: b.s0 - 5, d: 3.6 }; this.poles = [];
    for (let i = 0; i < 6; i++) { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const y = w.height(p.x, p.z) + 0.07 + Math.floor((i * 6 + k) / 9) * 0.12, d = ((i * 6 + k) % 9) * 0.125; g.add(log(A(b.s0 - 6.7, 3.1 + d, y), A(b.s0 - 3.3, 3.12 + d, y + 0.02), 0.058)); } this.pile.add(g); this.poles.push(g); } this.group.add(this.pile);
  }
  setBridge(laid, left) { this.bays.forEach((g, i) => { g.visible = i < laid; }); this.poles.forEach((g, i) => { g.visible = i < left; }); }

  skyDome(tex) {
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: tex }, uFog: this.U.uFog, uSun: this.U.uSun, k: { value: new THREE.Color(1, 1, 1) }, haze: { value: 0.5 } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position*50., 1.); gl_Position.z = gl_Position.w; }',
      fragmentShader: `varying vec3 v; uniform sampler2D t; uniform vec3 uFog, k, uSun; uniform float haze; void main(){ vec3 d = normalize(v); vec2 uv = vec2(atan(d.z,d.x)/6.2831853+.5, asin(clamp(d.y,-1.,1.))/3.14159265+.5); vec3 c = min(textureLod(t, uv, 0.).rgb, 6.)*k;
        float h = exp(-max(d.y,0.)*mix(9., 2.2, haze)); c = mix(c, uFog, clamp(h*1.05,0.,1.)); c += k*pow(max(dot(d,uSun),0.),24.)*.5*(1.-haze); gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.sky.frustumCulled = false; this.sky.renderOrder = LAST + 3; this.group.add(this.sky);
  }
}
void RIVER;
