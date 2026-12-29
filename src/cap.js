/* Snow that lies on a truck, thick and soft: a blanket of its own for each kind of truck (drape.js works out its shape), drawn with one call. How much of it there is says the coat (mud.js), cell by cell: every corner of the blanket lies somewhere between the sheet metal and the place it has when there is as much as there can be.
 * It lives. It grows while it snows, thins in the wind and over the warm engine, thaws in the sun and drips. When she brakes hard a slab slides off the load, down the windscreen and on to the bonnet; bumps shake pieces off roof and arches; when she rolls all of it goes; whoever opens a door gets some of it on the hat. What comes off are lumps that slide, fall, burst and leave a mark in the snow (Caps): one more drawing call, and only while there are any.
 * Only in the Andes: main.js asks for this file there and nowhere else. Rates are ASSUMED, by eye, after photographs. */
import * as THREE from 'three'; import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'; import { clamp, lerp, smooth } from './world.js'; import { OWNER } from './kit.js'; import { LIE } from './jungle.js'; import { CLOD } from './bits.js'; import { MAP } from './mud.js'; import { planeOf } from './pane.js'; import { drape } from './drape.js';
const INSIDE = new Set(['trim', 'inner', 'lining', 'seat', 'dash', 'belt', 'gauges', 'crew', 'dirt', 'mirror', 'mesh', 'wiper', 'rope']), LADDER = 250, FULL = 260, THIN = 0.62;      // INSIDE: what never sees the sky, or is too thin to carry any. LADDER: whose part the first sand ladder is, as in lean.js. FULL: so many seconds of heavy snow until there is as much as there can be. THIN: it is seen to grow fast at first and slowly later

// ---------- its shape ----------
/** Her outside as drape.js wants it, without the mirrors: one is on his door, and the driver looks into the other. C: how fine. */
function job(m, C) {
  const L = [], { S } = m, skip = new Uint8Array(256); m.pieces.forEach((p, i) => { if (/^mirror/.test(p.id)) skip[i + 1] = 1; }); m.root.updateMatrixWorld(true); const inv = m.shell.matrixWorld.clone().invert(), take = (q, whole) => { if (!q.isMesh || q.userData.twin || q.isInstancedMesh || INSIDE.has(q.name)) return; const a = q.geometry.attributes, I = q.geometry.index?.array, own = OWNER.get(a.position); if (a.position && a.normal && I) L.push({ p: a.position.array, u: a.normal.array, I, own, whole, M: whole ? inv.clone().multiply(q.matrixWorld).elements.slice() : null }); };
  m.shell.traverse((q) => take(q, 0)); m.ladders?.forEach((o, i) => o.traverse((q) => take(q, LADDER + i))); const pane = m.shell.children.find((q) => q.name === 'screen'), P = pane && planeOf(pane.geometry, S.kind); return { C, L, skip, glass: P?.w ? { ...P, O: P.O.toArray(), Y: P.Y.toArray() } : null, zF: S.zF, zR: S.zR, tail: S.boxes[0][3], foot: m.U.pane.value.y - m.U.pane.value.x * 1.15, brow: S.lid[1] - 0.12 };
}
let thread = null, last = 0, rest = 0; const waiting = new Map(), made = new Map();
/** A thread works it out beside the page and goes home when nobody has asked for four seconds; without one the page does it itself, a tenth of a second for each kind of truck. */
function hire() {
  if (thread !== null) return thread; const lost = (e) => { e?.preventDefault?.(); thread = false; for (const f of waiting.values()) f(null); waiting.clear(); };
  try { const t = thread = new globalThis.Worker(new URL('./drape.js', import.meta.url), { type: 'module', name: 'drape' }); t.onerror = t.onmessageerror = lost; t.onmessage = ({ data: [no, r] }) => { waiting.get(no)?.(r); waiting.delete(no); clearTimeout(rest); if (!waiting.size) rest = setTimeout(() => { if (thread === t && !waiting.size) { t.terminate(); thread = null; } }, 4000); }; } catch { thread = false; } return thread;
}
/** The shape for one truck, once for each kind and each load. */
function shape(m, C) {
  const key = [m.S.kind, m.pieces.length, C].join(); if (!made.has(key)) { const j = job(m, C), t = hire(); made.set(key, (t ? new Promise((ok) => { waiting.set(++last, ok); t.postMessage([last, j]); }) : Promise.resolve(null)).then((r) => r || drape(j))); } return made.get(key);
}
function sheet(r) { const g = new THREE.BufferGeometry(), at = (k, a, n, unit) => g.setAttribute(k, new THREE.BufferAttribute(a, n, unit)); at('position', r.P, 3); at('base', r.Q, 3); at('normal', r.D, 4, true); at('lay', r.L, 4, true); g.setIndex(new THREE.BufferAttribute(r.I.slice(), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 3.2); return g; }
/** A simple white cap for a truck that is seen from afar, one that is poured into a single mesh (`far`, `dot` in lean.js): { P, N, C, T }, places, directions, colours with the roughness as fourth, triangles, as pour() there gives them, in her axes with heights from the ground. So it can be appended to such a mesh, or drawn as an instance of its own. much: how much of it there is, 0 to 1; C: how fine, m (0.12: some 2,600 triangles, 0.16: 1,500, 0.22: 800). A promise: a thread works it out. */
export const hood = (m, much = 0.7, fine = 0.12) => shape(m, fine).then((r) => { const n = r.P.length / 3, P = [], N = [], K = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P.push(lerp(r.Q[3 * i + k], r.P[3 * i + k], much)); N.push(r.D[4 * i + k] / 127); } const s = 1 - 0.5 * r.L[4 * i] / 255; K.push(0.54 * s, 0.57 * s, 0.62 * s, 1); } return { P, N, C: K, T: Array.from(r.I) }; });

// ---------- how it looks ----------
/** Matt, blue in the shade, a crust of small lumps, light through its thin edges, and close by a grain that sparkles. U: what the materials of that truck share. lump: what has come off, copies of one lump, each with a place of its own. vLay: how little light gets there, how dirty it is, how thick at most. vG: how much of it there is, and how far it stands above the metal, m. */
function fleece(U, lump = false) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', side: lump ? THREE.FrontSide : THREE.DoubleSide }); m.defines = { OWNSNOW: '', ...(lump && { LUMP: '' }) }; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGrain: U.grain, uSoilB: U.soilB, ...(lump ? {} : { uSnow: U.snow, uCab: U.cab, uPane: U.pane }) });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler3D uGrain; varying vec3 vMP, vLay; varying vec2 vG;
      #ifndef LUMP
        attribute vec3 base; attribute vec4 lay; uniform highp sampler3D uSnow; uniform vec4 uCab; uniform vec2 uPane;
      #endif`).replace('#include <begin_vertex>', `
      #ifdef LUMP
        vec3 transformed = position; vG = vec2(1., .06); vLay = vec3(.12*smoothstep(.4, -.8, position.y), .10, .5); vMP = position*vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) + float(gl_InstanceID)*.37;
      #else
        vec4 c_ = textureLod(uSnow, clamp((base-${MAP.lo})/${MAP.size}, 0., 1.), 0.); float n_ = textureLod(uGrain, position*1.9, 0.).r, g_ = min(1., c_.g*(.82+.36*n_))*(1.-smoothstep(.38, .62, c_.b+(n_-.5)*.7*step(.02, c_.b)));      // c_.b: here a piece has broken off, with a crooked edge
        vec3 transformed = mix(base, position, g_); vLay = lay.xyz; vG = vec2(g_, g_*lay.z*.2-lay.w*.05); vMP = position; vec3 t_ = transformed; if (max(abs(t_.x)-uCab.x, max(abs(t_.y-uCab.y)-uCab.z, max(t_.z+uPane.x*t_.y-uPane.y, uCab.w-t_.z))) < -.004) vG.y = -.05;      // not inside the cab, as in mudify()
       
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler3D uGrain; uniform mat3 normalMatrix; uniform vec3 uSoilB; varying vec3 vMP, vLay; varying vec2 vG; const mat3 mR = mat3(.623,-.439,-.647, .391,.891,-.228, .677,-.111,.727); vec4 mg(vec3 p, float px){ return textureLod(uGrain, p, log2(max(px*64., .01))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float px = length(fwidth(vMP)); vec4 A = mg(mR*vMP*.9, px*.9), B = mg(vMP*mR*4.1+A.rga*.3, px*4.1), G = mg(mR*vMP*17., px*17.); if (vG.y < .005+.014*(B.r-.40)+.012*(G.r-.40)) discard;      // where it ends it crumbles
      float cake = smoothstep(.02, .5, vLay.y), lump_ = B.r*.6+A.a*.4; diffuseColor.rgb *= vec3(.455,.480,.522)*(.80+.24*B.g+.16*(A.g-.5)+.10*(G.r-.5)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*mix(vec3(.80,.76,.72), uSoilB*2.2, .25), cake*smoothstep(.30, .75, lump_)); diffuseColor.rgb *= 1.-.55*vLay.x; if (!gl_FrontFacing) diffuseColor.rgb *= .62;      // from inside the cab one sees it from behind, on the windscreen
      #ifndef LUMP
        diffuseColor.rgb *= 1.+.30*(1.-smoothstep(.015, .05, vG.y))*(1.-smoothstep(.25, .65, abs(inverseTransformDirection(normalize(vNormal), viewMatrix).y)))*(1.-cake);      // a thin sheet on her side lies in the snow that is on the metal itself (mudify()), and must be as white as that, or it is a grey rag in it
      #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 face = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normal, face, .85*smoothstep(.75, .30, dot(normal, face)))); }      // the steep face of a bite: there the direction it had as a whole says nothing
      normal = normalize(normal + normalMatrix*((A.rga-.5)*.46 + (B.rga-.5)*mix(.52, .95, cake) + (G.rga-.5)*mix(.42, .55, cake)));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float nl = dot(normal, directLight.direction), wrap = clamp((nl+.45)/1.45, 0., 1.)-clamp(nl, 0., 1.), thin = 1.-smoothstep(.012, .055, vG.y), through = pow(clamp(dot(normalize(vViewPosition), -directLight.direction), 0., 1.), 3.);      // 1.72: the paint round it mirrors the sky as well, and snow must not look like cement beside it. Light goes a finger deep into it: round the edge of the shade, and through what is thin when the sun stands behind it
        reflectedLight.indirectDiffuse *= 1.72; reflectedLight.directDiffuse *= .80+.20*smoothstep(.25, .60, lump_); reflectedLight.directDiffuse += RECIPROCAL_PI*diffuseColor.rgb*(directLight.color*vec3(.80,.92,1.05)*wrap*.55 + directionalLights[0].color*vec3(.86,.95,1.)*(.05+.60*through)*thin);
        if (px < .004) { vec4 s_ = mg(vMP*61., px*61.); reflectedLight.directDiffuse += directLight.color*smoothstep(.86, .97, fract(s_.r*7.+dot(normalize(vViewPosition), vec3(9.,5.,7.))))*smoothstep(.70,.85,s_.a)*smoothstep(.004,.001,px)*.35; } }      // a grain here and there throws the sun into one's eye
      #endif`);
  }; m.customProgramCacheKey = () => 'cap' + lump; return m;
}

// ---------- the snow on one truck ----------
const STUB = { P: new Float32Array(9), Q: new Float32Array(9), D: new Int8Array(12), L: new Uint8Array(12), I: Uint16Array.of(0, 1, 2) };
export class Cap {
  /** m: a Defender of any kind. fine: for the one that is driven; the others get a coarser one. */
  constructor(m, fine = true) {
    this.m = m; this.any = 0; this.clock = 0; this.mark = new Float64Array(10); const o = this.mesh = new THREE.Mesh(sheet(STUB), fleece(m.U)); o.name = 'snow'; o.position.y = -m.S.cg; o.receiveShadow = true; o.renderOrder = -1; m.root.add(o);      // the stub is there so that its shader is made with all the others. -1: drawn before her, for her paint is dear, and what lies under the snow need not be worked out
    shape(m, fine ? 0.0425 : 0.064).then((r) => { this.r = r; o.geometry.dispose(); o.geometry = sheet(r); this.kept = -1; this.sift(); }, (e) => console.warn('no snow for her:', e.message));
  }
  /** What lay on a part that has come off, or on a sand ladder that is in use, is gone with it. */
  sift() {
    const { r, m } = this, gone = m.lean?.gone, rack = m.lean?.rack ?? 4; let now = rack; if (gone) for (const i of gone) now = (now * 31 + i) % 1e9; if (!r || now === this.kept) return; this.kept = now; const A = this.mesh.geometry.index.array, { I, W } = r, off = new Uint8Array(256); if (gone) for (const i of gone) off[i] = 1; for (let i = rack; i < 4; i++) off[LADDER + i] = 1; let k = 0;
    for (let i = 0; i < I.length; i += 3) if (!(off[W[I[i]]] || off[W[I[i + 1]]] || off[W[I[i + 2]]])) { A[k++] = I[i]; A[k++] = I[i + 1]; A[k++] = I[i + 2]; } this.mesh.geometry.setDrawRange(0, k); this.mesh.geometry.index.needsUpdate = true;
  }
  /** What each cell of the coat is to the snow, once its shape is known (G, see shape() in mud.js). up: how much of it the sky sees. warm: over the engine. bow: where the wind strikes first. */
  know(G) {
    const { m } = this, { n } = G, foot = m.U.pane.value.y - m.U.pane.value.x * 1.15, brow = m.S.lid[1] - 0.12; this.G = G; this.Z = new Float32Array(n); this.B = new Float32Array(n); this.g = new Float32Array(n + 12); this.up = Float32Array.from({ length: n }, (_, q) => (G.Y[q] > 0.5 ? smooth(0.06, 0.40, G.top[q]) : 0)); this.warm = Float32Array.from({ length: n }, (_, q) => (G.Z[q] > foot - 0.05 && G.Y[q] < 1.45 && G.Y[q] > 0.9 ? lerp(0.45, 1, smooth(0.75, 0.1, Math.abs(G.X[q]))) : 0)); let front = -9; for (let q = 0; q < n; q++) if (this.up[q] > 0.4 && G.Y[q] > brow) front = Math.max(front, G.Z[q]); this.front = front; this.brow = brow; this.foot = foot;
    this.bow = Float32Array.from({ length: n }, (_, q) => (this.warm[q] ? 0.8 : G.Y[q] > brow ? 0.7 * smooth(front - 0.7, front, G.Z[q]) : 0)); this.crest = new Float32Array(12 * 28).fill(-9); for (let q = 0; q < n; q++) if (this.up[q] > 0.25) { const c = G.cell[q], i = c % 12 + 12 * Math.floor(c / 156); this.crest[i] = Math.max(this.crest[i], G.Y[q]); }
    this.by = Int16Array.from({ length: 12 * 13 * 28 }, (_, e) => { const own = G.from[e]; if (own >= 0 && own < n && this.up[own] > 0.55) return own; const i = e % 12, j = Math.floor(e / 12) % 13, k = Math.floor(e / 156); let best = 0.3, b = own < n ? own : -1; for (let dk = -1; dk < 2; dk++) for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const a = i + di, d = j + dj, l = k + dk; if (a < 0 || d < 0 || l < 0 || a > 11 || d > 12 || l > 27) continue; const q = G.who[(l * 13 + d) * 12 + a]; if (q < 0) continue; const s = this.up[q] - 0.08 * (Math.abs(di) + Math.abs(dk)); if (s > best) { best = s; b = q; } } return b; });      // whom a place asks how much there is: at the edge of a roof, and above and below it, the cell that lies flat beside it, or the blanket would thin out there by the width of a cell
  }
  /** As much on her as has fallen on the land (lies, 0 to 1): whoever begins in a snowstorm has been standing in it. long: more than 1 for those who have been parked in it with a cold engine. */
  lay(c, lies, long = 1) {
    if (!c.G) return; if (this.G !== c.G) this.know(c.G); const { G, Z, B, up } = this, { S } = c; this.mark.fill(this.clock); for (let q = 0; q < G.n; q++) { const r = G.rnd[(q * 7 + 5) % G.n]; B[q] = 0; Z[q] = lies > 0.02 ? clamp(up[q] * lies * (0.42 + 0.20 * r) * (long > 1 ? long : 1 - 0.45 * this.warm[q]), 0, 1) : 0; if (lies > 0.02) S[q] = Math.max(S[q], G.hold[q] * Math.min(1, 1.25 * lies) * (up[q] > 0.3 ? 0.95 : (0.30 + 0.45 * r) * smooth(0.40, 0.80, G.hold[q]))); } if (lies > 0.3) c.rime.fill(Math.max(c.rime[0], 0.75 * lies)); if (lies > 0.02) c.live = true;
  }
  /** How much a new start finds on her: as much as lies on the land. */
  deep() { return LIE.x; }
  /** A tenth of the cells, called with them by the coat. air: { snow, sun }. In the sun all of it is gone within three minutes on the salt; at the pass, eighty metres higher here and two miles in the world, it takes ten. */
  grow(c, part, a0, a1, t, air) {
    if (this.G !== c.G) this.know(c.G); const dt = Math.min(12, this.clock - this.mark[part]); this.mark[part] = this.clock; if (!(dt > 0)) return; const { G, Z, B, up, warm, bow } = this, { S } = c, v = Math.hypot(t.v[0], t.v[2]), snow = (air.snow || 0) / 0.0085, fall = dt * snow / FULL * lerp(1, 0.6, smooth(6, 16, v)), thaw = dt * (0.0006 + 0.0052 * air.sun) * (snow > 0.05 ? 0.12 : lerp(1, 0.30, smooth(-25, 45, t.p[1]))), wind = dt * 0.0055 * Math.max(0, v - 6), on = t.rpm > 300 ? 1 : 0.2;
    for (let q = a0; q < a1; q++) { if (B[q] > 0) B[q] = Math.max(0, B[q] - dt / 45); if (!(up[q] > 0.02)) continue; const r = G.rnd[(q * 11 + 3) % G.n]; let z = Z[q] + fall * up[q] * (0.7 + 0.6 * r); if (z <= 0) continue; z -= thaw * (0.6 + 0.8 * r) * (1 + 1.6 * warm[q]) + dt * 0.0016 * on * warm[q] * smooth(0.30, 0.75, z) + wind * bow[q] * z; Z[q] = z < 0 ? 0 : z > 1 ? 1 : z; if (snow > 0.05 && S[q] < 0.8 * G.hold[q] && z > 0.05) S[q] = Math.min(0.8 * G.hold[q], S[q] + 0.4 * z); }
  }
  /** Into the picture of the coat: green, how much of the blanket is there; blue, where a piece has broken off. */
  write(c, E) {
    if (!this.G) return; const { G, Z, B, g, up, by } = this, { S } = c, { n, hold, from } = G; let any = 0; for (let q = 0; q < n; q++) { const s = S[q], a = Z[q] > 0 ? Z[q] ** THIN : 0, b = s > 0.12 ? smooth(0.22, 0.95, s / hold[q]) * smooth(0.12, 0.45, s) * (1 - up[q]) : 0, v = a > b ? a : b; g[q] = v; if (v > any) any = v; } this.any = any; for (let e = 0, i = 0; e < by.length; e++, i += 4) { const q = by[e], o = from[e], own = o >= 0 && o < n; E[i + 1] = 255 * Math.max(q < 0 ? 0 : g[q], own ? g[o] : 0); E[i + 2] = q < 0 ? 0 : 255 * B[q]; E[i + 3] = own ? 255 * (1 - up[o]) : 255; }
  }
  /** How high she is there, seen from above: x to her left, z ahead, her axes, heights from the ground. */
  high(x, z) { const i = (x + 1.2) / 0.2 - 0.5, k = (z + 2.9) / 0.2 - 0.5, a = Math.floor(i), b = Math.floor(k), at = (p, q) => (p < 0 || q < 0 || p > 11 || q > 27 ? -9 : this.crest[q * 12 + p]); return Math.max(at(a, b), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)); }
}

// ---------- what comes off ----------
const MOST = 64, G = 9.81, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M0 = new THREE.Matrix4(), R = () => Math.random() - 0.5;
/** One lump of snow, eighty triangles, flat rather than round; no two copies stand alike. */
function lump() { let g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); const p = g.attributes.position, h = (x, y, z) => 0.16 * Math.sin(3.1 * x + 1.7 * y) * Math.sin(2.3 * z + 0.9) + 0.10 * Math.sin(5.3 * y + 2.9 * z + 1.3) + 0.09 * Math.sin(6.1 * x - 3.7 * z); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.92 + h(x, y, z), e = 0.86 + 0.14 * Math.abs(y); p.setXYZ(i, x * f * e, y * f * (y < 0 ? 0.8 : 1), z * f * e); } g.computeVertexNormals(); return g; }
/** All of it: the blankets of every truck here, and what comes off the one that is driven.
 *   const caps = new Caps({ scene, world, dust, noise, prints, cars }); caps.step(dt, S.day); caps.draw(cam) */
export class Caps {
  /** dust: its clock, its small bits and its powder. prints: the picture of the tracks. cars(): [[truck, model], ...], the one that is driven first. */
  constructor({ scene, world, dust, noise, prints, cars }) {
    Object.assign(this, { w: world, dust, noise, prints, cars }); this.list = []; this.was = LIE.x; this.v = null; this.a = [0, 0, 0]; this.calm = this.quiet = this.drip = this.puff = 0; this.lain = 0;
    const U = cars()[0][1].U; this.mesh = new THREE.InstancedMesh(lump(), fleece(U, true), MOST); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.count = 1; this.mesh.setMatrixAt(0, M0.makeScale(0, 0, 0)); scene.add(this.mesh);
  }
  clear() { this.list.length = 0; this.v = null; }
  /** A lump. p: where, in her axes with heights from the ground while on is set, else in the world. v: how fast, the same. size: half its width, height and length, m. */
  add(p, v, size, on = false) { if (this.list.length >= MOST) { const i = this.list.findIndex((b) => b.still); this.list.splice(i < 0 ? 0 : i, 1); } const b = { p, v, size, on, q: [0, 0, 0, 1], turn: [4 * R(), 3 * R(), 4 * R()], yaw: 6.28 * Math.random(), age: 0, life: 10 + 14 * Math.random(), still: false, rest: 0 }; this.list.push(b); return b; }
  /** The snow within r of a place on her comes off (her axes, heights from the ground). go(x, y, z): how fast it leaves her there, m/s, or null: it only slides. share: for how many cells of it one sees a lump. stays: how much is left lying. Returns how many cells. */
  shed(t, m, x, y, z, r, go = null, share = 0.6, stays = 0.10) {
    const { cap, coat: c } = m; if (!cap?.g || !c.S) return 0; const H = c.G, { g, Z, B, up } = cap; let n = 0; for (let q = 0; q < H.n; q++) {
      const d = (H.X[q] - x) ** 2 + (H.Y[q] - y) ** 2 + (H.Z[q] - z) ** 2; if (d > r * r || g[q] < 0.26 || B[q] > 0.5) continue; n++; const k = g[q]; Z[q] *= stays; c.S[q] *= up[q] > 0.3 ? 0.55 : 0.30; B[q] = 1; if (Math.random() > share) continue;
      const w = 0.05 + 0.05 * Math.random() + 0.03 * k, h = clamp(0.022 + 0.032 * k, 0.02, 0.06) * (0.8 + 0.4 * Math.random()), p = [H.X[q] + 0.10 * R(), H.Y[q] + h, H.Z[q] + 0.10 * R()]; if (!go || up[q] > 0.3) { const e = go ? go(p[0], p[1], p[2]) : [0.3 * R(), 0.2, 0.3 * R()]; this.add(p, e, [w * 1.15, h, w], true); } else { const e = go(p[0], p[1], p[2]), f = t.velAt([p[0], p[1] - t.S.cg, p[2]]), o = t.toWorld(e); this.add(t.point([p[0], p[1] - t.S.cg, p[2]]), [f[0] + o[0], f[1] + o[1], f[2] + o[2]], [w * 0.8, h * 1.1, w * 0.8]); }
      if (this.dust && Math.random() < 0.5) { const o = t.point([p[0], p[1] - t.S.cg, p[2]]); this.dust.powder.add(this.dust.T, o[0], o[1], o[2], 0.9 * t.v[0] + R(), 0.4 * Math.random(), 0.9 * t.v[2] + R(), 0.10 + 0.10 * Math.random(), 0.5 + 0.6 * Math.random(), o[1] - 2.4, 0.4 + 0.3 * k); }
    }
    if (n) c.paint(); return n;
  }
  /** All at once: she lies on her side, or something has struck her hard. */
  all(t, m, share = 0.35) { return this.shed(t, m, 0, 1.2, 0, 4, (x, y, z) => [1.4 * R() + 0.6 * x, 0.8 * Math.random(), 1.4 * R()], share, 0); }
  /** The slab on the front of the load gives way. */
  slab(t, m, a) { const { cap } = m; if (!cap?.G) return 0; const n = this.shed(t, m, 0.25 * R(), cap.brow + 0.35, cap.front - 0.25, 0.44 + 0.20 * Math.random(), () => [0.15 * R(), 0, 0.5 + 0.12 * a], 0.85); if (n > 1) { this.sound(t, m, 0, cap.brow, cap.front, 0.10 + 0.02 * n); this.calm = 5; } return n; }
  sound(t, m, x, y, z, loud) { if (this.quiet > 0) return; this.quiet = 0.10; this.noise('land', Math.min(0.5, loud), t.point([x, y - t.S.cg, z])); }
  /** What loosens it, and what falls. D: the day as main.js has it. */
  step(dt, D) {
    if (!(dt > 0)) return; const [t, m] = this.cars()[0], { cap, coat: c } = m; if (!(cap?.any > 0.2) && !this.list.length) { this.v = null; return; } this.calm -= dt; this.quiet -= dt;
    const vb = t.toBody(t.v, this.v === V1 ? V2 : V1), v = Math.hypot(t.v[0], t.v[2]); if (this.v && this.on === t.puts) { const k = Math.min(1, 14 * dt); for (let i = 0; i < 3; i++) this.a[i] += (clamp((vb[i] - this.v[i]) / dt, -60, 60) - this.a[i]) * k; } else this.a.fill(0); const leap = this.v && this.on === t.puts ? Math.hypot(vb[0] - this.v[0], vb[1] - this.v[1], vb[2] - this.v[2]) : 0; this.v = vb; this.on = t.puts;
    if (cap?.any > 0.2 && c?.S) {
      if (t.R[4] < 0.35) { if (this.lain <= 0) { this.lain = 6; if (this.all(t, m)) this.sound(t, m, 0, 1, 0, 0.4); } else this.lain -= dt; } else { this.lain -= dt;
        if (leap > 1.5) { if (this.all(t, m, 0.5)) this.sound(t, m, 0, 1.5, 0, 0.45); }      // a tree, a rock
        else if (this.a[2] < -3.1 && vb[2] > -0.5 && this.calm <= 0) { if (!this.slab(t, m, -this.a[2])) this.calm = 1.5; }
        const g = Math.abs(this.a[1]) - 3.4; if (g > 0 && Math.random() < dt * 3.2 * g) { const H = c.G; let q = 0; for (let k = 0; k < 8; k++) { q = Math.random() * H.n | 0; if (cap.g[q] > 0.35 && !(cap.B[q] > 0.5)) break; q = -1; } if (q >= 0) { const x = H.X[q], n = this.shed(t, m, x, H.Y[q], H.Z[q], 0.13 + 0.12 * Math.random() + 0.012 * g, (a) => [0.9 * Math.sign(a || 1) * (0.3 + Math.random()), 0.8 * Math.random(), 0.5 * R()]); if (n > 1) this.sound(t, m, x, H.Y[q], H.Z[q], 0.03 + 0.012 * n); } } }      // a bump: how hard she is thrown up or drops, m/s². On this road at 30 km/h one second in a hundred is above five
      const open = m.gate ? Math.abs(m.gate.rotation.y) > 0.06 : false; if (open && !this.open && v < 1) { const n = this.shed(t, m, -0.72, 1.85, m.gate.position.z - 0.45, 0.50, (x) => [-0.5 * Math.random() - 0.2 * (x < 0), 0.1, 0.3 * R()], 0.9) + this.shed(t, m, -0.85, 1.35, m.gate.position.z - 0.1, 0.35, () => [-0.4, 0, 0.2 * R()]); if (n) this.sound(t, m, -0.8, 1.8, m.gate.position.z, 0.05 + 0.01 * n); } this.open = open;
      if (v > 7 && this.dust) for (this.puff += dt * 26 * smooth(7, 14, v); this.puff > 1; this.puff--) { const H = c.G, q = Math.random() * H.n | 0; if (cap.Z[q] * cap.bow[q] < 0.04) continue; const o = t.point([H.X[q], H.Y[q] - t.S.cg + 0.05, H.Z[q]]); this.dust.powder.add(this.dust.T - dt * Math.random(), o[0], o[1], o[2], 0.72 * t.v[0] + 0.6 * R(), 0.72 * t.v[1] + 0.5, 0.72 * t.v[2] + 0.6 * R(), 0.10 + 0.14 * Math.random(), 0.45 + 0.5 * Math.random(), o[1] - 1.5, 0.35 * Math.min(1, 2 * cap.Z[q])); }      // the wind takes it off bonnet and load, a thin smoke of it
      if (D.I > 5 && !(D.snow > 0.02) && this.dust) for (this.drip += dt * 9 * cap.any * clamp(D.I / 12, 0, 1); this.drip > 1; this.drip--) { const H = c.G, q = Math.random() * H.n | 0; if (cap.g[q] < 0.15 || H.under[q] >= 0 && cap.g[H.under[q]] > 0.1) continue; const o = t.point([H.X[q], H.Y[q] - t.S.cg - 0.08, H.Z[q]]); this.dust.bits.add(this.dust.T, o[0], o[1], o[2], t.v[0], t.v[1], t.v[2], 0.0035 + 0.002 * Math.random(), CLOD, [0.55, 0.60, 0.64], 0.3); }      // it drips
    }
    for (let i = this.list.length; i--;) { const b = this.list[i]; b.age += dt; if (b.on) this.slide(b, dt, t, m); else if (!b.still) this.fall(b, dt); if (b.gone || b.age > b.life + 2) this.list.splice(i, 1); }
  }
  /** On her: it feels her brake and lean, slides over whatever is under it, down the windscreen, and stays on the bonnet or goes over the edge. */
  slide(b, dt, t, m) {
    const { p, v, size } = b, { cap } = m, g = t.toBody([0, -G, 0]), h = 0.7 * size[1]; for (let i = 0; i < 3; i++) v[i] += (g[i] - this.a[i]) * dt; let y = cap.high(p[0], p[2]); if (y > 0 && p[1] < y + h + 0.02) {
      const ex = clamp((cap.high(p[0] + 0.12, p[2]) - cap.high(p[0] - 0.12, p[2])) / 0.24, -2.5, 2.5), ez = clamp((cap.high(p[0], p[2] + 0.12) - cap.high(p[0], p[2] - 0.12)) / 0.24, -2.5, 2.5), l = Math.hypot(ex, 1, ez), n = [-ex / l, 1 / l, -ez / l], vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (vn < 0) for (let i = 0; i < 3; i++) v[i] -= vn * n[i]; const s = Math.hypot(...v), f = s > 1e-4 ? Math.max(0, 1 - dt * 0.20 * G * n[1] / s) : 0; for (let i = 0; i < 3; i++) v[i] *= f; b.n = n; b.rest = s < 0.12 ? b.rest + dt : 0; if (vn < -1.2) this.sound(t, m, ...p, 0.05 - 0.03 * vn); }
    else if (y < 0 || p[1] < y - 0.25) { const o = [p[0], p[1] - t.S.cg, p[2]], q = t.velAt(o), e = t.toWorld(v); b.p = t.point(o); b.v = [q[0] + e[0], q[1] + e[1], q[2] + e[2]]; b.on = false; b.age = 0; b.life = 10 + 14 * Math.random(); q0.set(...t.q); q1.setFromAxisAngle(UP, b.yaw); b.q = q0.multiply(q1).toArray(); return; }      // over the edge
    for (let i = 0; i < 3; i++) p[i] += v[i] * dt; y = cap.high(p[0], p[2]); if (y > 0 && p[1] < y + h && p[1] > y - 0.25) p[1] += (y + h - p[1]) * Math.min(1, 18 * dt); b.life = 1e9;
    if (b.rest > 1.6) { const { G: H, Z } = cap; b.gone = true; for (let q = 0; q < H.n; q++) if (cap.up[q] > 0.3 && (H.X[q] - p[0]) ** 2 + (H.Z[q] - p[2]) ** 2 < 0.03 && Math.abs(H.Y[q] - p[1]) < 0.25) { Z[q] = Math.min(1, Z[q] + 0.22); cap.B[q] *= 0.3; } }      // it lies there now: part of the blanket
  }
  /** In the air: it falls, bursts on the ground and leaves a mark. */
  fall(b, dt) {
    const { p, v, size } = b; v[1] -= G * dt; const k = Math.exp(-0.25 * dt); v[0] *= k; v[2] *= k; for (let i = 0; i < 3; i++) p[i] += v[i] * dt; q0.set(...b.q); q1.set(b.turn[0] * dt / 2, b.turn[1] * dt / 2, b.turn[2] * dt / 2, 1).normalize(); b.q = q1.multiply(q0).normalize().toArray(); const y = this.w.height(p[0], p[2]); if (p[1] > y + 0.5 * size[1]) return;
    const hard = -v[1], d = this.dust, big = size[0]; if (hard > 1 && !b.piece) {      // it bursts
      if (d) d.powder.burst(d.T, p[0], y, p[2], 0.5 * v[0], 0.5 * v[2], clamp(big * 1.6, 0.05, 0.3)); const l = Math.hypot(v[0], v[2]) || 1; if (big > 0.06 && (this.w.ground(p[0], p[2], y + 0.3, SPOT).white || 0) > 0.45) this.prints?.add(p[0], p[2], p[0] + 0.10 * (v[0] / l || 0) + 0.02, p[2] + 0.10 * (v[2] / l || 0), v[2] / l || 0, -v[0] / l || 1, v[2] / l || 0, -v[0] / l || 1, 0, 0.012 + 0.10 * big, 1, 0);      // a mark in deep snow; on what has only just fallen it would be a hole down to the gravel
     
      if (this.quiet <= 0) { this.quiet = 0.09; this.noise('land', clamp(0.7 * big, 0.02, 0.16), [...p]); }
      for (let j = 0, n = 2 + 2 * Math.random() | 0; j < n; j++) { const s = 0.42 + 0.22 * Math.random(), c = this.add([p[0] + 0.05 * R(), y + 0.04, p[2] + 0.05 * R()], [0.45 * v[0] + 1.3 * R(), 0.5 + 0.7 * Math.random(), 0.45 * v[2] + 1.3 * R()], size.map((q, i) => q * s * (i === 1 ? 1.2 : 1))); c.piece = true; c.q = [R(), R(), R(), R()]; const e = Math.hypot(...c.q) || 1; c.q = c.q.map((q) => q / e); } for (let i = 0; i < 3; i++) size[i] *= i === 1 ? 0.7 : 0.75; b.piece = true; v[0] *= 0.3; v[1] = 0.3; v[2] *= 0.3; p[1] = y + 0.5 * size[1]; return; }
    p[1] = y + 0.35 * size[1]; if (hard > 0.7) { v[1] = 0.12 * hard; v[0] *= 0.4; v[2] *= 0.4; b.turn = b.turn.map((q) => 0.4 * q); } else { b.still = true; b.age = 0; }
  }
  /** Where everything is, for this picture; near: the distance up to which the others wear more than the white of their paint. */
  draw(cam, near = 55) {
    const L = this.cars(), lies = LIE.x; if (lies > this.was + 0.10) for (const [i, [, q]] of L.entries()) if (q.cap && q.coat?.G) { q.cap.lay(q.coat, lies, i ? 1.5 : 1); q.coat.paint(); } this.was = lies;      // so much snow in one moment: the day begins in a storm, and all of them have been standing in it
    for (const [i, [, m]] of L.entries()) { const { cap } = m; if (!cap) continue; cap.sift(); cap.mesh.visible = cap.any > 0.16 && (!i || m.root.position.distanceTo(cam.position) < near); }
    const [t] = L[0], { mesh, list } = this; let n = 0; for (const b of list) { const s = b.still ? 1 - smooth(b.life - 3, b.life, b.age) : b.rest > 1.1 ? 1 - smooth(1.1, 1.6, b.rest) : 1; v1.set(...b.size).multiplyScalar(s); if (b.on) { const o = t.point([b.p[0], b.p[1] - t.S.cg, b.p[2]]); v0.set(...o); q0.set(...t.q); if (b.n) q0.multiply(q1.setFromUnitVectors(UP, v2.set(...b.n))); q0.multiply(q1.setFromAxisAngle(UP, b.yaw)); } else { v0.set(...b.p); if (b.still) v0.y -= 0.6 * (1 - s) * b.size[1]; q0.set(...b.q); } mesh.setMatrixAt(n++, M0.compose(v0, q0, v1)); }
    mesh.visible = n > 0; if (n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
  }
}
const v2 = new THREE.Vector3(), SPOT = {}, V1 = [0, 0, 0], V2 = [0, 0, 0];      // V1, V2: how fast she is now and was before, in turn
