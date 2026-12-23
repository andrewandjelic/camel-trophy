/* The Camel Trophy Defender 110: materials, mud, running gear and the object the game moves about. The bodywork itself is in body.js.
 * Truck space: x left, y up from the ground, z forward from the centre of gravity. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { SPEC } from './vehicle.js'; import { Kit } from './kit.js'; import { bodyKit, spot } from './body.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

// ---------- drawing surfaces: badges, plates, flags ----------
function canvas(w, h, f, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const SLAB = '"Cooper Black","Bookman Old Style","Rockwell","Georgia",serif';
function badge(g, w, h) {
  const b = h * 0.045, arch = (i) => { g.beginPath(); g.moveTo(i, h - i); g.lineTo(i, h * 0.40); g.quadraticCurveTo(w * 0.08, h * 0.30, w * 0.17, h * 0.25); g.quadraticCurveTo(w / 2, -h * 0.13 + i * 1.6, w * 0.83, h * 0.25); g.quadraticCurveTo(w * 0.92, h * 0.30, w - i, h * 0.40); g.lineTo(w - i, h - i); g.closePath(); };
  arch(2); g.fillStyle = '#e9ab18'; g.fill(); arch(b * 1.6); g.lineWidth = b; g.strokeStyle = '#17224a'; g.stroke();
  g.fillStyle = '#17224a'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const word = 'CAMEL', n = word.length;
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / n; g.save(); g.translate(w / 2 + u * w * 0.83, h * (0.56 + 0.52 * u * u)); g.rotate(u * 0.62); g.font = `900 ${h * (0.36 + 0.10 * Math.abs(u))}px ${SLAB}`; g.fillText(word[i], 0, 0); g.restore(); }
  g.font = `700 ${h * 0.21}px "Times New Roman",serif`; g.fillText('TROPHY', w / 2, h * 0.86);
}
const flags = {
  USA: (g, w, h) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * 0.4, h * 7 / 13); g.fillStyle = '#fff'; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { g.beginPath(); g.arc(w * 0.4 * ((c + (r % 2 ? 1 : 0.5)) / 6), h * 7 / 13 * (r + 0.7) / 9.4, h * 0.016, 0, 7); g.fill(); } },
  NED: (g, w, h) => ['#ae1c28', '#fff', '#21468b'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3 + 1); }),
  FRA: (g, w, h) => ['#0055a4', '#fff', '#ef4135'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 3, 0, w / 3 + 1, h); }),
  SUPPORT: (g, w, h) => { g.fillStyle = '#e9ab18'; g.fillRect(0, 0, w, h); g.fillStyle = '#17224a'; g.font = `800 ${h * 0.5}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUPPORT', w / 2, h / 2, w * 0.9); },
};

// ---------- mud: rises up the bodywork as the day goes on ----------
export const MUD_GLSL = `
  float mh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float mn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
function mudify(m, U, wheel = false) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uMud = U.mud; s.uniforms.uWet = U.wet;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec3 vMN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position; vMN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec3 vMN; uniform float uMud, uWet; float mudK;' + MUD_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float a1 = mn(vMP*2.3), a2 = mn(vMP*9.0), a3 = mn(vMP*31.0), a4 = mn(vMP*vec3(38.0,3.0,38.0));
        ${wheel ? 'mudK = smoothstep(0.75, 0.25, a2*0.6+a3*0.4 - uMud*0.75 + 0.12);' : `
        float line = mix(0.42, 1.62, uMud), y = vMP.y + (a1-0.5)*0.75 + (a2-0.5)*0.35;
        float arch = 0.35*smoothstep(0.75,0.35,min(abs(vMP.z-1.36),abs(vMP.z+1.434)));
        mudK = smoothstep(line+0.22+arch, line-0.28+arch, y + (a3-0.5)*0.22);
        mudK = max(mudK, smoothstep(0.80-0.34*uMud, 0.86-0.30*uMud, a2*0.55+a3*0.45) * smoothstep(2.3, 0.9, vMP.y));
        mudK = max(mudK, 0.45*uMud*smoothstep(0.45,0.8,a4)*smoothstep(0.5,1.6,line - vMP.y + 0.9));
        mudK = max(mudK, 0.55*uMud*smoothstep(0.5,0.95,vMN.y)*(0.5+a2));`}
        vec3 mc = mix(vec3(0.235,0.098,0.045), vec3(0.40,0.205,0.11), a2*0.7+a3*0.3) * mix(1.0, 0.62, uWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, mc, clamp(mudK,0.,1.)*0.95);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor*mix(1.0,0.75,uWet), mix(0.93,0.42,uWet), clamp(mudK,0.,1.));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0-clamp(mudK,0.,1.);');
  };
  m.customProgramCacheKey = () => 'mud' + wheel; return m;
}

/** 7.50 x 16 bar-tread on a plain 5.5F x 16 steel rim (lip 50 mm outboard of the hub face). Unless rot says otherwise its axle is x and +x is outboard. */
function tyre(k, rub, rim, x, y, z, rot = null) {
  const R = SPEC.R, P = (r, h) => new THREE.Vector2(r, h), g = [], lath = (p, n = 36) => new THREE.LatheGeometry(p.map((q) => P(...q)), n);
  g.push([rub, lath([[0.216, -0.072], [0.232, -0.092], [0.275, -0.106], [0.315, -0.1085], [0.352, -0.104], [R - 0.026, -0.088], [R - 0.017, -0.05], [R - 0.017, 0.05], [R - 0.026, 0.088], [0.352, 0.104], [0.315, 0.1085], [0.275, 0.106], [0.232, 0.092], [0.216, 0.072]], 40)]);
  for (let i = 0; i < 26; i++) for (const s of [1, -1]) {                                       // staggered lugs that wrap on to the shoulder
    const a = (i + (s > 0 ? 0 : 0.5)) / 26 * 2 * PI, b = new THREE.BoxGeometry(0.032, 0.094, 0.061); b.rotateX(s * 0.13); b.translate(R - 0.0145, s * 0.052, 0); const c = new THREE.BoxGeometry(0.054, 0.016, 0.054); c.rotateZ(s * -0.25); c.translate(R - 0.046, s * 0.0985, s * 0.012); for (const q of [b, c]) { q.rotateY(a); g.push([rub, q]); }
  }
  g.push([rim, lath([[0.2235, 0.060], [0.2225, 0.077], [0.2145, 0.0790], [0.207, 0.071], [0.204, 0.055], [0.194, 0.044], [0.186, 0.030], [0.181, 0.010], [0.174, 0.006], [0.160, 0.013], [0.142, 0.033], [0.124, 0.046], [0.109, 0.045], [0.099, 0.034], [0.090, 0.0285], [0, 0.0275]])], [rim, lath([[0, 0.018], [0.100, 0.018], [0.165, 0.002], [0.183, 0], [0.187, -0.020], [0.200, -0.045], [0.205, -0.070], [0.2145, -0.0790], [0.2225, -0.077], [0.2235, -0.060]])]);
  for (let i = 0; i < 4; i++) { const c = new THREE.BoxGeometry(0.010, 0.012, 0.058); c.rotateZ(0.75); c.translate(0.1525, 0.0225, 0); c.rotateY((i + 0.5) / 4 * 2 * PI); g.push(['dark', c]); }
  if (!rot) { const hub = (m, r1, r0, l, h, n = 18) => { const c = new THREE.CylinderGeometry(r1, r0, l, n); c.translate(0, h, 0); g.push([m, c]); }; hub('black', 0.055, 0.058, 0.030, 0.042); hub('black', 0.033, 0.036, 0.045, 0.075); hub('steel', 0.15, 0.15, 0.04, -0.06, 24); }
  for (let i = 0; i < 5; i++) { const c = new THREE.CylinderGeometry(0.0125, 0.0135, 0.026, 6); c.translate(0.0826, 0.040, 0); c.rotateY(i / 5 * 2 * PI); g.push(['steel', c]); }
  for (const [m, q] of g) k.add(m, q, x, y, z, ...(rot || [0, 0, -PI / 2]));
}

let shared = null;
function parts() {
  if (shared) return shared;
  const w = new Kit(); tyre(w, 'rubber', 'rim', 0, 0, 0);
  const ax = (front) => { const k = new Kit(), o = front ? -0.19 : -0.17; k.cyl('black', 0.042, 1.24, 0, 0, 0, 'x', 14); k.add('black', new THREE.SphereGeometry(front ? 0.145 : 0.165, 18, 12), o, 0, 0); k.cyl('black', 0.075, 0.24, o, 0.02, front ? -0.17 : 0.17, 'z', 12, 0.05); k.mirror((k) => { k.cyl(front ? 'chrome' : 'black', 0.095, 0.1, 0.56, 0, 0, 'x', 16); k.cyl('black', 0.07, 0.04, SPEC.base / 2, 0.10, 0, 'y', 16); k.tube('black', [[0.42, -0.02, 0], [0.40, 0.10, front ? -0.85 : 0.85]], 0.028); }); if (front) { k.tube('steel', [[0.60, 0.0, 0.17], [-0.60, 0.0, 0.17]], 0.016); k.tube('steel', [[0.55, 0.02, -0.15], [-0.5, 0.12, -0.13]], 0.016); } return k; };
  const spring = (() => { const C = new THREE.Curve(); C.getPoint = (t) => V(Math.cos(t * 16 * PI) * 0.062, t, Math.sin(t * 16 * PI) * 0.062); const damper = new THREE.CylinderGeometry(0.026, 0.026, 1, 10); damper.translate(0, 0.5, 0); return mergeGeometries([new THREE.TubeGeometry(C, 150, 0.0085, 6), damper]); })();
  const ladder = new Kit();                                                                        // a pierced steel plank, 1.5 x 0.4 m
  ladder.box('psp', 0.40, 0.004, 1.5, 0, 0, 0, 0); for (const x of [-0.10, 0.10]) for (const y of [-0.008, 0.008]) ladder.box('psp', 0.05, 0.014, 1.5, x, y, 0, 0.006); ladder.mirror((k) => k.box('psp', 0.006, 0.034, 1.5, 0.20, 0, 0, 0)); for (let i = 0; i < 15; i++) for (const x of [-0.155, 0, 0.155]) { ladder.cyl('dark', 0.024, 0.0075, x, 0, -0.70 + i * 0.1, 'y', 10); for (const s of [1, -1]) ladder.add('psp', new THREE.TorusGeometry(0.027, 0.0045, 4, 10), x, s * 0.003, -0.70 + i * 0.1, PI / 2); }
  const steer = new Kit(); steer.add('dash', new THREE.TorusGeometry(0.205, 0.013, 8, 36)); steer.box('dash', 0.39, 0.040, 0.02, 0, -0.01, 0); steer.box('dash', 0.05, 0.2, 0.02, 0, -0.10, 0); steer.box('dash', 0.13, 0.09, 0.035, 0, -0.01, 0.008, 0.012); steer.cyl('black', 0.02, 0.30, 0, 0, -0.15, 'z', 10);
  return (shared = { body: bodyKit(tyre), wheel: w, front: ax(true), rear: ax(false), spring, ladder, steer });
}

const SAND = '#c39550';                                                                                    // Sandglow, as photographed in overcast light
export function materials(team) {
  const U = { mud: { value: 0.2 }, wet: { value: 0.3 } }, S = (color, rough, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o }), M = (...a) => mudify(S(...a), U);
  const cut = (map, side = THREE.DoubleSide) => mudify(new THREE.MeshStandardMaterial({ map, roughness: 0.5, alphaTest: 0.5, side }), U), letters = (g, t, w, h, c, k) => { g.fillStyle = c; g.font = `900 ${h * k}px "Arial Black",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * 0.54, w * 0.95); };
  const lamp = (logo) => canvas(256, 256, (g, w) => {                                               // reflector and fluted glass, seen from the front
    const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [t, c] of [[0, '#5b6064'], [0.12, '#3c4043'], [0.17, '#c9ced2'], [0.45, '#8d9498'], [0.72, '#d5dadd'], [0.9, '#8a9093'], [1, '#34373a']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(0, 0, w, w);
    for (let i = 0; i < w; i += 11) { g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(i, 0, 4, w); g.fillStyle = 'rgba(20,24,28,0.22)'; g.fillRect(i + 5, 0, 3, w); } g.fillStyle = 'rgba(30,34,38,0.25)'; g.fillRect(0, w * 0.5, w, w * 0.18); if (logo) { g.fillStyle = '#1f3f8f'; g.fillRect(w * 0.44, w * 0.44, w * 0.12, w * 0.12); }
  });
  const reg = { USA: 'K93 USA', NED: 'K93 NED', FRA: 'K93 FRA' }[team] || 'K93 SBH';
  const wire = canvas(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 5, h); g.fillRect(0, 0, w, 9); }); wire.wrapS = wire.wrapT = THREE.RepeatWrapping; wire.repeat.set(1 / 0.05, 1 / 0.03); wire.offset.set(0.5, 0.5);      // one cell of 50 x 30 mm wire mesh
  const m = {
    paint: M(SAND, 0.38), black: M('#141518', 0.5), beam: M('#16171a', 0.45), panel: M('#0f1012', 0.42), flare: M('#2a2b2e', 0.72), trim: S('#3b3a37', 0.9), lining: S('#8d8a80', 0.95), blue: M('#1d3a6b', 0.55), can: M('#c2912c', 0.6), winch: M('#8f1a18', 0.45), mirror: S('#cfd8dc', 0.05, 1), psp: S('#5f5e57', 0.55, 0.55), dark: S('#0b0b0c', 0.9), alloy: M('#a9adb0', 0.42, 0.75), steel: M('#3a3b3e', 0.5, 0.5), chrome: S('#dfe3e6', 0.16, 0.95), rope: M('#8f8878', 0.7, 0.2), rubber: mudify(S('#17171a', 0.88), U, true), rim: mudify(S(SAND, 0.5), U, true), snork: M(SAND, 0.42),
    olive: M('#33382a', 0.7), pelican: M('#1c1d20', 0.6), strap: M('#d07a1c', 0.8), tarp: M('#6a6448', 0.9), wood: M('#8a6238', 0.7), scr: M('#17181a', 0.6), dash: S('#17181a', 0.75), seat: S('#3a3c3f', 0.95), belt: S('#101012', 0.7),
    glass: new THREE.MeshStandardMaterial({ color: '#1b2624', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), screen: new THREE.MeshStandardMaterial({ color: '#26302e', roughness: 0.05, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false }), glassd: S('#111514', 0.08),
    lens: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.5, map: lamp(false), emissive: '#ffe2a8', emissiveIntensity: 0 }), spot: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0.5, map: lamp(true), emissive: '#fff0cc', emissiveIntensity: 0 }),
    clear: S('#e6e8e4', 0.2, 0, { emissive: '#fff0cc', emissiveIntensity: 0 }), amber: S('#d9690c', 0.25), red: S('#a5120c', 0.28, 0, { emissive: '#ff1408', emissiveIntensity: 0 }),
    badge: cut(canvas(512, 300, badge)), flag: M('#ffffff', 0.5, 0, { map: canvas(256, 136, flags[team] || flags.SUPPORT) }),
    defender: M('#ffffff', 0.5, 0, { map: canvas(512, 74, (g, w, h) => { g.fillStyle = '#101113'; g.fillRect(0, 0, w, h); letters(g, 'DEFENDER', w, h, '#c9ccce', 0.72); }) }), oval: cut(canvas(256, 122, (g, w, h) => { g.fillStyle = '#0c4a2c'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#dfe5dc'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 11, h / 2 - 11, 0, 0, 7); g.stroke(); g.fillStyle = '#dfe5dc'; g.textAlign = 'center'; g.font = `800 ${h * 0.25}px Arial`; g.fillText('LAND', w * 0.42, h * 0.46, w * 0.5); g.fillText('ROVER', w * 0.56, h * 0.74, w * 0.6); })),
    strip: cut(canvas(1024, 112, (g, w, h) => letters(g, 'DEFENDER', w, h, '#f2f3f0', 0.95)), THREE.FrontSide), tdi: cut(canvas(128, 64, (g, w, h) => letters(g, 'Tdi', w, h, '#3a2c1a', 0.9))),
    names: M('#ffffff', 0.5, 0, { map: canvas(512, 54, (g, w, h) => { g.fillStyle = '#e9ab18'; g.fillRect(0, 0, w, h); g.fillStyle = '#17224a'; g.font = `800 ${h * 0.66}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ USA: 'T. HENSLEY   M. HUSSEY', NED: 'NETHERLANDS', FRA: 'FRANCE' }[team] || 'SABAH - MALAYSIA 93', w / 2, h / 2 + 2, w * 0.94); }) }),
    plate: M('#ffffff', 0.5, 0, { map: canvas(512, 110, (g, w, h) => { g.fillStyle = '#eceae0'; g.fillRect(0, 0, w, h); letters(g, reg, w, h, '#111', 0.80); }) }), plate2: M('#ffffff', 0.5, 0, { map: canvas(256, 186, (g, w, h) => { g.fillStyle = '#d9b52a'; g.fillRect(0, 0, w, h); const [a, b] = reg.split(' '); letters(g, a, w, h / 2, '#111', 0.82); g.translate(0, h / 2); letters(g, b, w, h / 2, '#111', 0.82); }) }),
    mesh: new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.6, side: THREE.DoubleSide, transparent: true, depthWrite: false, map: wire }),
    dirt: new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.9, map: canvas(1024, 288, (g, w, h) => {
      g.fillStyle = 'rgba(120,72,42,0.80)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${95 + Math.random() * 45 | 0},${52 + Math.random() * 28 | 0},${28 + Math.random() * 18 | 0},${Math.random() * 0.55})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() ** 3 * 14 + 1, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'destination-out'; for (const y of [0.389, -0.164]) { const x = (y + 0.70) / 1.40 * w, r = 0.49 / 1.40 * w, b = h * 1.07, q = g.createRadialGradient(x, b, r * 0.28, x, b, r); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.05, 'rgba(0,0,0,0.97)'); q.addColorStop(0.96, 'rgba(0,0,0,0.97)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, b); g.arc(x, b, r, 1.05 * PI, 1.86 * PI); g.closePath(); g.fill(); } }) }),
    gauges: new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.25, map: null }),
  };
  m.gauges.map = canvas(512, 128, (g, w, h) => { g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h); for (const [x, r] of [[0.16, 0.42], [0.42, 0.42], [0.66, 0.3], [0.86, 0.3]]) { g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.arc(w * x, h / 2, h * r, 0, 7); g.stroke(); for (let i = 0; i < 11; i++) { const a = 2.4 + i * 0.45; g.beginPath(); g.moveTo(w * x + Math.cos(a) * h * r * 0.8, h / 2 + Math.sin(a) * h * r * 0.8); g.lineTo(w * x + Math.cos(a) * h * r * 0.95, h / 2 + Math.sin(a) * h * r * 0.95); g.stroke(); } } }); m.gauges.emissiveMap = m.gauges.map;
  return { m, U };
}

/** The whole truck as a scene object. update(truck) puts every part where the physics says it is. */
export class Defender {
  constructor(team = 'USA') {
    const P = parts(), { m, U } = materials(team); this.m = m; this.U = U; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    const b = P.body.build(m); b.position.y = -SPEC.cg; this.body.add(b); this.shell = b;
    this.wheels = [0, 1, 2, 3].map((i) => { const pivot = new THREE.Group(), w = P.wheel.build(m); const spin = new THREE.Group(); if (i & 1) w.rotation.y = PI; spin.add(w); pivot.add(spin); this.body.add(pivot); return { pivot, spin }; });
    this.axles = [P.front, P.rear].map((k) => { const g = k.build(m); this.body.add(g); return g; });
    this.springs = [0, 1, 2, 3].map(() => { const s = new THREE.Mesh(P.spring, m.black); this.body.add(s); return s; });
    this.ladders = [0, 1, 2, 3].map((i) => { const l = P.ladder.build(m), s = i & 1 ? 1 : -1; l.rotation.set(0, 0, PI / 2 - s * 0.07); l.position.set(...spot(s * (0.768 + (i >> 1) * 0.045), 1.62, 2.02 + (i >> 1) * 0.04)); this.body.add(l); return l; });
    this.steer = P.steer.build(m); this.steer.position.set(...spot(0.40, 0.813, 1.083)); this.steer.rotation.order = 'YXZ'; this.steer.rotation.set(-0.49, PI, 0); this.body.add(this.steer);
    this.q = new THREE.Quaternion();
  }
  setLadders(n) { this.ladders.forEach((l, i) => { l.visible = i < n; }); }
  lights(on, brake) { this.m.lens.emissiveIntensity = on ? 3.2 : 0; this.m.spot.emissiveIntensity = on > 1 ? 4 : 0; this.m.clear.emissiveIntensity = on ? 0.9 : 0; this.m.red.emissiveIntensity = brake ? 2.2 : on ? 0.35 : 0; }
  update(t, wet = 0.3) {
    this.root.position.set(t.p[0], t.p[1], t.p[2]); this.root.quaternion.set(...t.q); this.U.mud.value = t.mud; this.m.dirt.opacity = Math.min(0.9, 0.12 + t.mud * 1.1); this.U.wet.value = Math.max(wet, t.depth > 0.2 ? 0.9 : 0);
    const y0 = SPEC.R - SPEC.cg;
    t.axle.forEach((a, i) => { this.axles[i].position.set(0, y0 + a.y, a.z); this.axles[i].rotation.z = a.a; });
    this.wheels.forEach((o, i) => { const w = t.wheel[i], a = t.axle[i >> 1], s = w.side * SPEC.track / 2; o.pivot.position.set(s * Math.cos(a.a), y0 + a.y + s * Math.sin(a.a), a.z); o.pivot.rotation.set(0, w.steer || 0, a.a, 'ZYX'); o.spin.rotation.x = w.rot; });
    this.springs.forEach((o, i) => { const a = t.axle[i >> 1], s = (i & 1 ? -1 : 1) * SPEC.base / 2, y = y0 + a.y + s * a.a + 0.11; o.position.set(s, y, a.z); o.scale.y = Math.max(0.1, 0.80 - SPEC.cg + 0.13 - y); });
    this.steer.rotation.z = t.steer * 6;
  }
}
export { canvas, badge };
/** Where the cameras sit, in the truck's own axes from its centre of gravity. */
export const VIEW = { cab: spot(0.40, 1.215, 1.47), bonnet: spot(0, 0.985, -0.20) };
