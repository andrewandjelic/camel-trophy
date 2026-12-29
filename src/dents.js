/* What a day in the forest does to the bodywork: dents, folds and scratches, exactly where something hit it, adding up until the next start.
 * A truck carries a coarse picture of itself in three dimensions (6 cm a cell, 450 KB), empty at first. Every blow pushes the metal there the way the blow went; everything that rubs along leaves scratches. The bodywork looks itself up in it:
 * how far it has moved, and how much of its paint is gone. So any number of blows costs the same, and a truck that was never hit costs nothing.
 * Thin sheet does not dent softly, it folds: flat faces with sharp edges between them (photographs of rolled Defenders and Discoverys). So the corners of the panels are also shaken about, and lit as flat faces.
 * Coordinates as in the bodywork: x left, y up from the ground, z forward from the centre of gravity. */
import * as THREE from 'three';
const CELL = 0.06, N = [40, 36, 88], LO = [-1.20, 0.25, -2.75], DEEP = 0.20, SHAKE = 0.13;      // cells; where the picture begins; the furthest the metal can be pushed, and how much its folds stand out, m
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`; export const NONE = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 0]), 1, 1, 1); NONE.needsUpdate = true;

/** For whoever else has to know how her metal lies now (the water, splash.js): which way it has been pushed at the place p of the bodywork, 1 for as far as it goes, and how far that is, m. */
export const BENT = `const float PUSHED = ${DEEP.toFixed(2)}; vec3 pushed(highp sampler3D t, vec3 p){ return (textureLod(t, (p-${v3(LO)})/${v3(N.map((n) => n * CELL))}, 0.).rgb-${(128 / 255).toFixed(8)})*${(255 / 127).toFixed(6)}; }`;
const LOOK = `uniform highp sampler3D uDent; uniform float uHurt; vec4 dentAt(vec3 p){ vec4 t = textureLod(uDent, (p-${v3(LO)})/${v3(N.map((n) => n * CELL))}, 0.); return vec4((t.rgb-${(128 / 255).toFixed(8)})*${(255 / 127).toFixed(6)}, t.a); }`;
/** Everything at one place moves the same way: metal, trim and glass stay together. back: what lines the inside gives way a little further, so that it never comes through the paint. stiff: a corner's share of the way that it does not go, for what is full or solid (cans, boxes); nothing on the body has it. */
const PUSH = (back) => `if (uHurt > 0.) { vec3 dq = dentAt(position).xyz; float dk = length(dq); if (dk > .008) transformed += (1.-stiff)*(dq*${DEEP} + (textureLod(uGrain, position*1.3, 0.).rga-.5)*min(dk*1.5, 1.)*${SHAKE})${back ? ' + objectNormal*min(dk, .5)*.07' : ''}; }`;
/** For a vertex shader. A sticker is drawn a little nearer than it is, so that it never sinks into a panel that folds in larger steps than itself. */
const vertex = (s, back) => s.replace('#include <common>', '#include <common>\nuniform highp sampler3D uGrain; attribute float stiff; varying float vStiff; ' + LOOK).replace('#include <begin_vertex>', '#include <begin_vertex>\nvStiff = stiff; ' + PUSH(back));
export const DENT = { vertex, stick: (s) => s.replace('#include <project_vertex>', `#include <project_vertex>
    if (uHurt > 0.) { float way = length(mvPosition.xyz); vec4 q = projectionMatrix*vec4(mvPosition.xyz*(1.-.022/way/max(.1, abs(dot(normalize(normalMatrix*normal), mvPosition.xyz))/way)), 1.); gl_Position.z = q.z/q.w*gl_Position.w; }`), look: `${LOOK} uniform vec4 uHole[8]; varying float vStiff; uniform mat3 normalMatrix; vec3 dentN = vec3(0.); float dentK = 0., bareK = 0., foldH = 0., whole = 1.;`,
  // for a surface that has the mud's noise mg() and lay(), at the place mp seen px large: folds, paint cracked off along them, streaks where something rubbed along. lamp: its glass breaks and it goes out
  paint: (lamp) => `if (uHurt > 0.) { vec4 dn = dentAt(mp); dn.xyz *= 1.-vStiff; dentK = length(dn.xyz); if (dentK+dn.w > .01) {
      vec2 o = vec2(${CELL}, 0.); vec3 nn = normalize(vMN), g = vec3(dot(dentAt(mp+o.xyy).xyz-dentAt(mp-o.xyy).xyz, nn), dot(dentAt(mp+o.yxy).xyz-dentAt(mp-o.yxy).xyz, nn), dot(dentAt(mp+o.yyx).xyz-dentAt(mp-o.yyx).xyz, nn))*(1.-vStiff)*${(DEEP / 2 / CELL).toFixed(4)};
      dentN = -(normalMatrix*(g - nn*dot(g, nn)));
      vec4 F = mg(mR*mp*1.7+uSeed*.21, px*1.7), T = mg(vec3(mp.x*7., mp.y*7., mp.z*.9)+F.rgr*.22, px*7.), P = mg(mp*mR*9., px*9.);
      float fold = abs(F.r-.5), deep = smoothstep(.10, .60, dentK); foldH = deep*(.034*min(fold, .3)*smoothstep(.030, .012, px)+.012*abs(F.g-.5)*smoothstep(.012, .005, px))+dentK*.006*abs(P.r-.5)*smoothstep(.006, .0025, px);
      float gone = clamp(dn.w*.80 + smoothstep(.4, 1., dentK)*.20, 0., .88), worn = lay(T.b, clamp(gone*1.25, 0., .95), px*7.), chip = lay(P.b, .50*deep*smoothstep(.034, .004, fold)*smoothstep(.50, .74, F.g+.25*T.r), px*9.); bareK = max(max(lay(T.b, gone*.66, px*7.), lay(P.b, gone*gone*.45, px*9.))*step(.01, gone), chip);
      vec3 under = diffuseColor.r > .12 ? vec3(.42,.42,.40) : vec3(.10,.10,.105);      // aluminium under the paint, paler plastic and grey steel under black
      diffuseColor.rgb *= 1.-.34*smoothstep(.04, .7, dentK); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.62+.06, worn*step(.01, gone)); diffuseColor.rgb = mix(diffuseColor.rgb, under, bareK);
      diffuseColor.rgb *= 1.-.55*deep*smoothstep(.028, .0, fold)-.9*smoothstep(.62, .85, dentK)*smoothstep(.030, .018, abs(F.a-.5));      // dirt in the folds; where it is worst the sheet has torn
      for (int i = 0; i < 4; i++) { vec4 H = uHole[2*i], W = uHole[2*i+1]; if (H.w <= 0.) break; vec3 o = mp-H.xyz; o -= W.xyz*clamp(dot(o, W.xyz), 0., .45); o.y *= o.y > 0. ? .42 : 1.; float r = length(o)/H.w+(F.a-.5)*.7+(P.b-.5)*.4, e = px/H.w; bareK = max(bareK, .7*smoothstep(1.7, 1.25, r)); diffuseColor.rgb = mix(mix(diffuseColor.rgb, under, smoothstep(1.7+e, 1.2, r)), vec3(.006), smoothstep(1.05+e, .95, r)); }      // where a horn has gone in: a hole that is torn upwards, with a bright rim
      ${lamp ? 'whole = 1.-smoothstep(.17, .23, dentK+(P.r-.5)*.05); diffuseColor.rgb = mix(mix(vec3(.012), vec3(.34), lay(P.b, .16, px*9.)), diffuseColor.rgb, whole);' : ''} } }` };
const bind = (s, U) => Object.assign(s.uniforms, { uDent: U.dent, uHurt: U.hurt, uGrain: U.grain });
/** The shadow must take the same dents, or the panel as it was would keep the sun off the dent. */
export function shadowOf(U) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { bind(s, U); s.vertexShader = vertex(s.vertexShader); }; m.customProgramCacheKey = () => 'dentshadow'; return m; }
/** For what has no mud on it: trim only moves with the metal around it. */
export function follow(m, U, back = false) { const f = m.onBeforeCompile, c = m.customProgramCacheKey; m.onBeforeCompile = (s) => { f(s); bind(s, U); s.vertexShader = vertex(s.vertexShader, back); }; m.customProgramCacheKey = () => c.call(m) + 'dent' + back; }
/** Glass. The windscreen is two panes glued together: it cracks and stays. Any other window falls out as a whole once its frame is bent: each pane carries the place of its middle (x, z) in its texture coordinates, see panes(). */
export function brittle(m, U, glued) {
  const f = m.onBeforeCompile, c = m.customProgramCacheKey; m.onBeforeCompile = (s) => {
    f(s); bind(s, U); s.vertexShader = vertex(s.vertexShader);
    if (!glued) { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'if (uHurt > 0. && max(length(dentAt(vec3(uv.x, 1.5, uv.y)).xyz), .6*length(dentAt(vec3(uv.x, 1.8, uv.y)).xyz)) > .11) transformed = vec3(0., 1., 0.);\n#include <project_vertex>'); return; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPane; ${LOOK}
    float crack(vec2 p) { vec2 n = floor(p), f = fract(p); float a = 8., b = 8., w = length(fwidth(p)); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 g = vec2(i, j), o = fract(sin(vec2(dot(n+g, vec2(127.1, 311.7)), dot(n+g, vec2(269.5, 183.3))))*43758.5453); float d = length(g+o-f); if (d < a) { b = a; a = d; } else b = min(b, d); } return smoothstep(.02+w, .004, b-a)*clamp(.12/w, 0., 1.); }`)
      .replace('#include <opaque_fragment>', `if (uHurt > 0.) { float k = length(dentAt(vPane).xyz), l = max(crack(vPane.xy*vec2(5., 6.)+7.3)*smoothstep(.02, .10, k), max(crack(vPane.xy*17.)*smoothstep(.10, .28, k), crack(vPane.xy*52.)*smoothstep(.26, .55, k)*.8)); vec3 lit = (reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb, .01); outgoingLight = mix(outgoingLight, lit*.55, l); diffuseColor.a = max(diffuseColor.a, l*.85); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => c.call(m) + 'brittle' + glued;
}
/** Every pane of a list of them learns where its middle is. */
export const panes = (L) => (L || []).map((g) => { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, c.x, c.z); return [c.x, c.z]; });

/** Where something pointed has gone through the sheet, four at most: place and half the width; the way it went in. */
export const holes = () => ({ value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) });
/** No dent and no scratch anywhere: 128, 128, 128, 0 in every cell, four numbers at a stroke. */
const even = (D) => { new Uint32Array(D.buffer).fill(0x00808080); return D; };
export class Dents {
  constructor(U) { this.U = U; U.hole ||= holes(); this.holes = 0; this.n = 0; this.panes = []; this.out = new Set(); }
  clear() { if (this.n) { even(this.D); this.tex.needsUpdate = true; } this.n = this.U.hurt.value = 0; this.out.clear(); if (this.holes) for (const h of this.U.hole.value) h.set(0, 0, 0, 0); this.holes = 0; }
  /** Something as thick as r goes in at x, y, z in the direction dx, dy, dz, through every sheet that is in its way. */
  pierce([x, y, z, r, dx, dy, dz]) { const H = this.U.hole.value, k = 2 * (this.holes++ % 4); H[k].set(x, y, z, r); H[k + 1].set(dx, dy, dz, 0); }
  dispose() { this.tex?.dispose(); }
  /** All that has happened to her, for a day that goes on later (keep.js), and back on to her: the windows that have gone fall out again by themselves, without a sound. */
  kept() { return this.n ? { D: this.D.slice(), n: this.n, hole: this.U.hole.value.map((h) => h.toArray()), holes: this.holes } : null; }
  wear(q) { if (q?.D?.length !== 4 * N[0] * N[1] * N[2]) return; this.make(); this.D.set(q.D); this.n = q.n; this.U.hurt.value = 1; this.tex.needsUpdate = true; q.hole?.forEach((h, i) => this.U.hole.value[i]?.fromArray(h)); this.holes = q.holes || 0; this.shards(); }
  /** How far the metal has moved at a place, as a share of the furthest it can. */
  at(x, y, z) { if (!this.n) return 0; const [i, j, k] = [x, y, z].map((v, a) => Math.min(N[a] - 1, Math.max(0, Math.round((v - LO[a]) / CELL - 0.5)))), q = 4 * ((k * N[1] + j) * N[0] + i), D = this.D; return Math.hypot(D[q] - 128, D[q + 1] - 128, D[q + 2] - 128) / 127; }
  /** Which way the metal has been pushed at a place and how far, m, in the axes of the bodywork: for whoever stands on it or holds on to it (aloft.js). Without its folds. */
  shift(x, y, z) { const o = [0, 0, 0]; if (!this.n) return o; const D = this.D, c = [x, y, z].map((v, a) => Math.min(N[a] - 1.001, Math.max(0, (v - LO[a]) / CELL - 0.5))), f = c.map(Math.floor), r = c.map((v, a) => v - f[a]); for (let m = 0; m < 8; m++) { const e = [m & 1, m >> 1 & 1, m >> 2], w = e.reduce((p, b, a) => p * (b ? r[a] : 1 - r[a]), DEEP / 127), q = 4 * (((f[2] + e[2]) * N[1] + f[1] + e[1]) * N[0] + f[0] + e[0]); for (let a = 0; a < 3; a++) o[a] += w * (D[q + a] - 128); } return o; }
  /** How far the metal stands out sideways at a place on her flank, with its folds. side: 1 on her left, -1 on her right. */
  bulge(x, y, z, side) { const l = this.at(x, y, z); if (l < 0.008) return 0; const [i, j, k] = [x, y, z].map((v, a) => Math.min(N[a] - 1, Math.max(0, Math.round((v - LO[a]) / CELL - 0.5)))); return Math.max(0, side * (this.D[4 * ((k * N[1] + j) * N[0] + i)] - 128) / 127 * DEEP + Math.min(1.5 * l, 1) * SHAKE / 2); }
  /** Windows that have gone since the last time somebody asked: where they were. */
  shards() { return this.n && this.panes.length > this.out.size ? this.panes.filter(([x, z], i) => !this.out.has(i) && Math.max(this.at(x, 1.5, z), 0.6 * this.at(x, 1.8, z)) > 0.11 && this.out.add(i)) : []; }
  make() { if (this.tex) return; this.D = even(new Uint8Array(4 * N[0] * N[1] * N[2])); const t = this.tex = new THREE.Data3DTexture(this.D, ...N); t.minFilter = t.magFilter = THREE.LinearFilter; this.U.dent.value = t; }
  /** x, y, z: where. dent: how hard, 0 to 1. rub: how much it scraped along, 0 to 1. tall: by a trunk, so upright. dx, dy, dz: which way the blow pushed (length 1). What lies behind the place that was hit is pushed as well, less and less: a bumper takes the wings behind it along. */
  add([x, y, z, dent, rub, tall, dx = 0, dy = 0, dz = 0]) {
    this.make(); const D = this.D, way = dent > 0.01, c = [x, y, z], d = [dx, dy, dz], R = way ? 0.18 + 0.34 * dent : 0.19, len = way ? 0.40 + 0.75 * dent : 0, ky = tall ? 0.42 : 1.1, far = [R, R / ky, R];
    const a = c.map((v, i) => Math.max(1, Math.floor((v + Math.min(0, d[i] * len) - far[i] - LO[i]) / CELL))), b = c.map((v, i) => Math.min(N[i] - 2, Math.ceil((v + Math.max(0, d[i] * len) + far[i] - LO[i]) / CELL)));      // the outermost cells stay empty: parts drawn in their own axes look up there
    for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) {
      const u = LO[0] + (i + 0.5) * CELL - x, v = LO[1] + (j + 0.5) * CELL - y, w = LO[2] + (k + 0.5) * CELL - z, q = 4 * ((k * N[1] + j) * N[0] + i), s = u * dx + v * dy + w * dz;      // s: how far behind the place that was hit
      if (way) {
        const e = ((u - s * dx) ** 2 + ((v - s * dy) * ky) ** 2 + (w - s * dz) ** 2) / (R * R), f = e < 1 && s < len ? (1 - e) ** 1.5 * Math.min(1, 1 - s / len) : 0;
        if (f > 0) { const V = [(D[q] - 128) / 127, (D[q + 1] - 128) / 127, (D[q + 2] - 128) / 127], g = dent * f * (1 - 0.5 * Math.min(1, Math.hypot(...V))); for (let n = 0; n < 3; n++) V[n] += g * d[n]; const l = Math.max(1, Math.hypot(...V)); for (let n = 0; n < 3; n++) D[q + n] = Math.round(128 + 127 * V[n] / l); }
      }
      const e = (u * u + (v * ky) ** 2 + w * w) / 0.036; if (e < 1) { const r = D[q + 3] / 255; D[q + 3] = 255 * Math.min(1, r + (rub + 0.45 * dent) * (1 - e) ** 2 * (1 - 0.55 * r)); }
    }
    this.n++; this.U.hurt.value = 1; this.tex.needsUpdate = true;
  }
}
