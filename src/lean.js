/* Lean doubles of the trucks. One truck is some 280,000 triangles in ninety draw calls: right for one that stands before one's nose, absurd for one a hundred metres off, and for the shadow of any. So each gets doubles, poured into one mesh whose corners are pulled together within a few centimetres, with the colour and the gloss of its paint kept in the corners.
 * `mid`: her solid parts only, a third of the triangles, with sharp edges; what one sees through, her pictures, lamps, tyres and the seats stay as they are. `far` and `dot` take the place of the whole truck. `cast` throws the shadow for all of them and is never seen itself. Mud, dust and dents are those of the truck (the same U and the same shader), so the change does not show. What falls off her falls off her doubles too. */
import * as THREE from 'three'; import { OWNER } from './kit.js';
/** From how many metres on which double is drawn: mid, far, dot. Counted for a camera as wide as the one behind her; a long lens brings them closer. main.js sets it by how fast the graphics chip is. */
export const STEPS = [6.5, 26, 60];
const INSIDE = new Set(['trim', 'belt', 'inner', 'dash', 'lining', 'seat', 'gauges', 'crew', 'dirt', 'mesh', 'mirror', 'tarp']), CLEAR = { glass: [0.018, 0.026, 0.026, 0.22], screen: [0.018, 0.026, 0.026, 0.22], glassd: [0.018, 0.026, 0.026, 0.22], wiper: [0.02, 0.02, 0.02, 0.6], lens: [0.42, 0.41, 0.37, 0.5], spot: [0.42, 0.41, 0.37, 0.5], clear: [0.4, 0.4, 0.37, 0.5], amber: null, red: null, fog: null, back: null }, LADDER = 250;      // what stays as it is close by; what one sees through or what glows: solid from afar, so that nothing shows behind it: colour (linear) and roughness, null: its own. LADDER: whose part the first sand ladder is
const picture = (q) => (q.material.alphaTest && q.material.map) || ['names', 'flag', 'defender', 'number', 'banner', 'plate', 'plate2'].includes(q.name), poured = new Map(), MAT = new THREE.Matrix4();

/** Pours meshes into one, seen from `base`: L: [mesh, whose part it is as a whole, or 0]. cell: corners within one such cube and of the same colour become one, with ways only those that are turned the same way, which keeps edges sharp (without, nothing may shine much, or the rounded corners would sparkle). Returns { P, N, C, T, W }: places, directions, colours with the roughness as fourth, triangles, and whose part each of them is. */
function pour(L, base, cell, ways) {
  const inv = base.matrixWorld.clone().invert(), M = new THREE.Matrix4(), K = new Map(), P = [], N = [], C = [], n = [], T = [], W = [], seen = new Set(), k = 1 / cell; let paint = 0;
  for (const [q, whole] of L) {
    const g = q.geometry, p = g.attributes.position.array, u = g.attributes.normal.array, e = M.multiplyMatrices(inv, q.matrixWorld).elements, I = g.index?.array, count = I ? I.length : p.length / 3, own = OWNER.get(g.attributes.position), c = q.material.color, col = CLEAR[q.name] || [c.r, c.g, c.b, ways ? q.material.roughness : Math.max(0.45, q.material.roughness)], to = new Int32Array(p.length / 3).fill(-1); paint++;
    const corner = (i) => {
      if (to[i] >= 0) return to[i]; const a = p[3 * i], b = p[3 * i + 1], d = p[3 * i + 2], A = u[3 * i], B = u[3 * i + 1], D = u[3 * i + 2], x = e[0] * a + e[4] * b + e[8] * d + e[12], y = e[1] * a + e[5] * b + e[9] * d + e[13], z = e[2] * a + e[6] * b + e[10] * d + e[14], X = e[0] * A + e[4] * B + e[8] * D, Y = e[1] * A + e[5] * B + e[9] * D, Z = e[2] * A + e[6] * B + e[10] * D, ax = Math.abs(X), ay = Math.abs(Y), az = Math.abs(Z);
      const way = !ways ? 0 : ax > ay && ax > az ? (X > 0 ? 0 : 1) : ay > az ? (Y > 0 ? 2 : 3) : Z > 0 ? 4 : 5, w = whole || (own ? own[i] : 0), key = ((((Math.floor(x * k) + 512) * 1024 + Math.floor(y * k) + 512) * 1024 + Math.floor(z * k) + 512) * 8 + way) * 32768 + (paint & 127) * 256 + (w & 255); let j = K.get(key);
      if (j === undefined) { K.set(key, j = n.length); n.push(0); P.push(0, 0, 0); N.push(0, 0, 0); C.push(...col); } n[j]++; P[3 * j] += x; P[3 * j + 1] += y; P[3 * j + 2] += z; N[3 * j] += X; N[3 * j + 1] += Y; N[3 * j + 2] += Z; return (to[i] = j);
    };
    for (let i = 0; i < count; i += 3) { const [i0, i1, i2] = I ? [I[i], I[i + 1], I[i + 2]] : [i, i + 1, i + 2]; if (i0 === i1) continue; const a = corner(i0), b = corner(i1), d = corner(i2); if (a === b || b === d || a === d) continue; const lo = Math.min(a, b, d), hi = Math.max(a, b, d), id = (lo * 131072 + (a + b + d - lo - hi)) * 131072 + hi; if (seen.has(id)) continue; seen.add(id); T.push(a, b, d); W.push(whole || (own ? own[i0] : 0)); }
  }
  n.forEach((v, j) => { for (let c = 0; c < 3; c++) P[3 * j + c] /= v; const l = Math.hypot(N[3 * j], N[3 * j + 1], N[3 * j + 2]) || 1; for (let c = 0; c < 3; c++) N[3 * j + c] /= l; }); return { P, N, C, T, W };
}
function shape({ P, N, C, T }) {
  const g = new THREE.BufferGeometry(), n = P.length / 3, D = new Int8Array(4 * n), H = new Uint8Array(4 * n); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) D[4 * i + c] = Math.round(127 * N[3 * i + c]); for (let i = 0; i < 4 * n; i++) H[i] = Math.round(255 * Math.min(1, i % 4 === 3 ? C[i] : Math.sqrt(C[i])));      // the root of the colour: dark ones keep their steps
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(H, 4, true)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(T, 1) : new THREE.Uint16BufferAttribute(T, 1)); g.computeBoundingSphere(); return g;
}

export class Lean {
  /** m: a Defender of any kind. skin: makes a material that takes mud, dust and dents as hers does. shadow: the material for the depth of what is dented. */
  constructor(m, { skin, shadow }) {
    this.m = m; this.gone = new Set(); this.rack = 4; this.step = 0; this.group = new THREE.Group(); m.root.add(this.group); m.root.updateMatrixWorld(true);
    const all = (o, w = 0) => { const L = []; o.traverse((q) => { if (q.isMesh && !picture(q)) L.push([q, w]); }); return L; }, body = [m.shell, ...m.axles].flatMap((o) => all(o)).concat(m.ladders.flatMap((o, i) => all(o, LADDER + i))), wheel = all(m.wheels[0].w), outer = ([q]) => !INSIDE.has(q.name) || q.name === 'tarp', solid = ([q]) => !INSIDE.has(q.name) && !(q.name in CLEAR);
    const id = [m.S.name, Object.keys(m.m).length, m.pieces.length].join(), make = (name, L, base, cell, ways) => { const k = `${id} ${name}`; if (!poured.has(k)) poured.set(k, pour(L, base, cell, ways)); const s = poured.get(k); return { s, g: shape(s) }; };
    this.mid = make('mid', body.filter(solid), m.body, 0.03, true); this.far = make('far', body.filter(outer), m.body, 0.07, false); this.dot = make('dot', body.filter(outer), m.body, 0.14, false); const w = m.wheels[0].w, tyre = ([q]) => q.name === 'rubber', rim = make('rim', wheel.filter((q) => !tyre(q)), w, 0.018, true), round = make('wheel', wheel, w, 0.06, false);
    const mat = (this.skin = skin()), none = (this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); none.visible = false; this.list = new THREE.InstancedBufferAttribute(new Float32Array(64), 16); this.list.setUsage(THREE.DynamicDrawUsage);
    const one = (g, k, show) => { const o = new THREE.Mesh(g, k); o.receiveShadow = true; o.visible = show; this.group.add(o); return o; }, four = (g, k, show) => { const o = new THREE.InstancedMesh(g, k, 4); o.instanceMatrix = this.list; o.frustumCulled = false; o.receiveShadow = true; o.visible = show; this.group.add(o); return o; };
    this.shows = [[], [one(this.mid.g, mat, false), four(rim.g, mat, false)], [one(this.far.g, mat, false), four(round.g, mat, false)], [one(this.dot.g, mat, false)]]; this.shows[3].push(this.shows[2][1]);
    this.hides = [m.shell.children.filter((q) => q.isMesh && solid([q]) && !picture(q)), ...m.wheels.map((o) => o.w.children.filter((q) => q.name !== 'rubber'))].flat(); this.hides.push(...m.axles, m.near); const badge = m.shell.children.find((q) => q.name === 'badge'); if (badge) { const o = one(badge.geometry, badge.material, false); o.position.y = -m.S.cg; this.shows[2].push(o); }
    this.cast = [one(this.far.g, none, true), four(round.g, none, true)]; this.cast[0].customDepthMaterial = shadow; m.root.traverse((q) => { if (q.isMesh) { q.userData.cast ??= q.castShadow; q.castShadow = false; } }); for (const o of this.cast) o.castShadow = true;
  }
  drop(ids) { for (const i of ids) this.gone.add(i + 1); this.sift(); }
  whole() { if (!this.gone.size) return; this.gone.clear(); this.sift(); }
  /** Only the triangles of parts that are still on her. */
  sift() { const off = (w) => this.gone.has(w) || (w >= LADDER && w - LADDER >= this.rack); for (const { s, g } of [this.mid, this.far, this.dot]) { const L = []; for (let i = 0; i < s.W.length; i++) if (!off(s.W[i])) L.push(s.T[3 * i], s.T[3 * i + 1], s.T[3 * i + 2]); g.index.array.set(L); g.setDrawRange(0, L.length); g.index.needsUpdate = true; } }
  /** Which of them is to be seen from d metres away, and where the wheels are now. */
  update(d) {
    const m = this.m, was = this.step; let to = 0; for (let i = 0; i < 3; i++) if (d > STEPS[i] * (was > i ? 0.92 : 1)) to = i + 1; const rack = m.ladders.reduce((n, l) => n + l.visible, 0); if (rack !== this.rack) { this.rack = rack; this.sift(); }      // a little closer again before the finer one is back, or it would flicker between two
    if (to !== was) { this.step = to; for (const L of this.shows) for (const o of L) o.visible = false; for (const o of this.shows[to]) o.visible = true; m.body.visible = to < 2; for (const o of this.hides) o.visible = to < 1; for (const l of m.ladders) l.children.forEach((q) => { q.visible = to < 1; }); }
    const A = this.list.array; let moved = false; m.wheels.forEach((o, i) => { for (const q of [o.pivot, o.spin, o.w]) q.updateMatrix(); const e = MAT.multiplyMatrices(o.pivot.matrix, o.spin.matrix).multiply(o.w.matrix).elements; for (let j = 0; j < 16; j++) if (Math.abs(A[16 * i + j] - e[j]) > 1e-5) { A[16 * i + j] = e[j]; moved = true; } }); if (moved) this.list.needsUpdate = true;
  }
}
/** The doubles that only throw shadows are not drawn into the picture itself: they appear when three.js turns from the picture to the shadows, and are gone again before the next one. */
export function shadowsOnly(scene, light, doubles) {
  const s = light.shadow, was = s.updateMatrices, on = (v) => { for (const d of doubles()) d.none.visible = v; }; s.updateMatrices = function (...a) { on(true); return was.apply(this, a); }; const before = scene.onBeforeRender; scene.onBeforeRender = function (...a) { on(false); return before.apply(this, a); };
}
