/* Turns measured outlines into parts: folded sheet metal, smooth skins, bent tube, rounded boxes. Everything of one material ends up in one mesh. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'; import { Tally } from './tally.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Straight lines between the points of a table [[x, y], ...]. */
export const lin = (T) => (x) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); };
/** The same outline with its corners rounded. A point may carry its own radius: [u, v, r]. */
export const round = (P, r = 0, n = 5) => P.flatMap((p, i) => {
  const R = p[2] ?? r; if (!R) return [[p[0], p[1]]]; const a = P.at(i - 1), b = P[(i + 1) % P.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), A = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], B = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
  const half = Math.acos(clamp(A[0] * B[0] + A[1] * B[1], -1, 1)) / 2, t = Math.min(R / Math.tan(half), la * 0.48, lb * 0.48); return Array.from({ length: n + 1 }, (_, j) => { const k = j / n, c = t * (1 - k) ** 2, d = t * k * k; return [p[0] + A[0] * c + B[0] * d, p[1] + A[1] * c + B[1] * d]; });
});
const area = (L) => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** Moves every edge of an outline to its left by e: inwards when it runs anticlockwise. */
const shift = (L, e) => L.map((p, i) => { const a = L.at(i - 1), b = L[(i + 1) % L.length], n = unit(a[1] - p[1], p[0] - a[0]), m = unit(p[1] - b[1], b[0] - p[0]), c = unit(n[0] + m[0], n[1] + m[1]), k = e / Math.max(0.45, c[0] * n[0] + c[1] * n[1]); return [p[0] + c[0] * k, p[1] + c[1] * k]; });
/** An outline made larger (e > 0) or smaller (e < 0) all round. */
export const grow = (L, e) => shift(L, area(L) > 0 ? -e : e);
/** n points evenly spread along a line of points. */
export const spread = (P, n) => { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: n }, (_, j) => { const t = d.at(-1) * j / (n - 1); let i = 1; while (i < P.length - 1 && d[i] < t) i++; const k = (t - d[i - 1]) / (d[i] - d[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; }); };

/** Halves the edges longer than L, wherever zone(x, y, z) says so, until there are none: a flat panel needs corners in its middle to take a dent. Both triangles at an edge halve it alike, so no gap opens. */
function refine(g, L, zone) {
  const A = Object.entries(g.attributes).map(([k, a]) => [k, a.itemSize, Array.from(a.array)]), P = A.find((a) => a[0] === 'position')[2], SURE = L * L * (1 - 1e-9), SAFE = L * L * (1 + 1e-9); let T = Array.from(g.index.array);
  for (let cut = true, turn = 0; cut && turn < 5; turn++) {      // five halvings are enough for five metres; without an end it would cut ever thinner slivers along the border of the zone
    cut = false; const M = new Tally(T.length >> 2), N = [], mid = (a, b) => {
      const x = P[3 * a], y = P[3 * a + 1], z = P[3 * a + 2], u = P[3 * b], v = P[3 * b + 1], w = P[3 * b + 2], l = (x - u) * (x - u) + (y - v) * (y - v) + (z - w) * (z - w); if (l < SURE || (l < SAFE && !(Math.hypot(x - u, y - v, z - w) > L))) return -1;      // most edges are short: a few sums say so, and only the long ones are remembered
      const q = a < b ? a * 1e6 + b : b * 1e6 + a; let i = M.get(q); if (i !== undefined) return i; i = -1;
      if (zone((x + u) / 2, (y + v) / 2, (z + w) / 2)) { i = P.length / 3; for (const [, n, D] of A) for (let c = 0; c < n; c++) D.push((D[n * a + c] + D[n * b + c]) / 2); cut = true; } M.set(q, i); return i; };
    for (let i = 0; i < T.length; i += 3) {
      const v0 = T[i], v1 = T[i + 1], v2 = T[i + 2], e0 = mid(v0, v1), e1 = mid(v1, v2), e2 = mid(v2, v0), n = (e0 >= 0) + (e1 >= 0) + (e2 >= 0); if (!n) { N.push(v0, v1, v2); continue; } const v = [v0, v1, v2], e = [e0, e1, e2];
      if (n === 3) N.push(v[0], e[0], e[2], e[0], v[1], e[1], e[2], e[1], v[2], ...e);
      else { const k = n === 1 ? e.findIndex((x) => x >= 0) : e.findIndex((x) => x < 0), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3]; if (n === 1) N.push(a, e[k], c, e[k], b, c); else { const bc = e[(k + 1) % 3], ca = e[(k + 2) % 3]; N.push(a, b, bc, a, bc, ca, ca, bc, c); } }
    }
    T = N;
  }
  const o = new THREE.BufferGeometry(); for (const [k, n, D] of A) o.setAttribute(k, new THREE.Float32BufferAttribute(D, n)); o.setIndex(T); return o;
}
export const OWNER = new WeakMap();
/** What belongs to a door and swings with it: HIS the front one on the right, HERS on the left, TAIL. SHUT more than that: the black of the gap round it, which is only there as long as that door is shut. LEAF: for the places of a mesh, whose each corner is (of), and where in its list of triangles they begin (at), for they lie sorted in it: first what never moves, then the leaves in the order of LEAVES. */
export const HIS = 1, HERS = 2, TAIL = 3, SHUT = 3, LEAF = new WeakMap(), LEAVES = [TAIL + SHUT, TAIL, HERS + SHUT, HERS, HIS + SHUT, HIS], OTHER = [0, 2, 1, 3, 5, 4, 6];
export class Kit {
  /** pos: from the coordinates the parts are given in to those of the finished model (which may shift and mirror axes, not scale). */
  constructor(pos = (x, y, z) => [x, y, z], door = 0) { this.g = {}; this.off = []; this.pos = pos; this.door = door; }
  /** Whatever f draws belongs to that door. */
  leaf(door, f) { const was = this.door; this.door = door; f(this); this.door = was; return this; }
  push(mat, geo) { geo = geo.index ? geo.toNonIndexed() : geo; if (this.door) geo.door ??= this.door; for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); (this.g[mat] ||= []).push(geo); return this; }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.push(mat, geo.applyMatrix4(new THREE.Matrix4().compose(V(...this.pos(x, y, z)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)))); }
  box(m, w, h, d, x, y, z, r = 0.012, rx = 0, ry = 0, rz = 0) { return this.add(m, r ? new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 0.3 && r > 0.012 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  cyl(m, r, l, x, y, z, axis = 'x', seg = 16, r2 = r) { return this.add(m, new THREE.CylinderGeometry(r2, r, l, seg), x, y, z, axis === 'z' ? PI / 2 : 0, 0, axis === 'x' ? -PI / 2 : 0); }
  /** Whatever f draws on the left, on the right as well. */
  mirror(f) {
    const k = new Kit(this.pos, this.door), flip = (g) => { const q = g.clone(); if (g.door) q.door = OTHER[g.door]; for (const n of ['position', 'normal', 'uv']) { const A = q.attributes[n], s = A.itemSize, a = A.array; if (s === 3) for (let i = 0; i < a.length; i += 3) a[i] *= -1; for (let i = 0; i < a.length; i += s * 3) for (let j = 0; j < s; j++) { const t = a[i + s + j]; a[i + s + j] = a[i + 2 * s + j]; a[i + 2 * s + j] = t; } } return q; };
    f(k); for (const m in k.g) for (const g of k.g[m]) { this.push(m, g); this.push(m, flip(g)); }
    for (const p of k.off) { this.part(p, p.g); this.part({ ...p, id: p.id + 'R', ...(p.on ? { on: p.on + 'R' } : {}) }, Object.fromEntries(Object.entries(p.g).map(([m, L]) => [m, L.map(flip)]))); } return this;
  }
  /** A part that can come off the truck. f draws it; o says what it is and how well it holds: see loose.js. on: the part it is fixed to, and goes with. Drawn in several places, it is one part as long as its id is the same. */
  piece(o, f) { const k = new Kit(this.pos, this.door); f(k); return this.part(o, k.g); }
  part({ g: _, ...o }, g) { let p = this.off.find((q) => q.id === o.id); if (p) Object.assign(p, o); else this.off.push(p = { ...o, g: {} }); for (const m in g) { if (this.door) for (const q of g[m]) q.door ??= this.door; (p.g[m] ||= []).push(...g[m]); } return this; }
  /** Everything another kit has drawn. */
  take(k) { for (const m in k.g) for (const g of k.g[m]) this.push(m, g); for (const p of k.off) this.part(p, p.g); return this; }
  /** Bent tube through the points: straight runs with bends of radius ~b, as a tube bender makes it. */
  tube(m, pts, r = 0.02, seg = 8, b = 0.06, closed = false) {
    let P = pts.map((q) => V(...this.pos(...q))); const n = P.length, out = []; if (closed) P = [P[n - 1], ...P, P[0]];
    for (let i = closed ? 1 : 0; i < P.length - (closed ? 1 : 0); i++) { const p = P[i], a = P[i - 1], c = P[i + 1]; if (!a || !c) { out.push(p); continue; } const A = a.clone().sub(p), C = c.clone().sub(p), la = A.length(), lc = C.length(), t = Math.min(b, la * 0.48, lc * 0.48), turn = PI - A.angleTo(C); if (turn < 0.02) { out.push(p); continue; } A.multiplyScalar(t / la); C.multiplyScalar(t / lc); const N = Math.max(2, Math.ceil(turn / 0.3)); for (let j = 0; j <= N; j++) { const k = j / N; out.push(p.clone().addScaledVector(A, (1 - k) ** 2).addScaledVector(C, k * k)); } }
    if (closed) out.push(out[0].clone()); const M = out.length, pos = [], nor = [], idx = [], T = out.map((_, i) => (closed && (i === 0 || i === M - 1) ? out[1].clone().sub(out[M - 2]) : out[Math.min(M - 1, i + 1)].clone().sub(out[Math.max(0, i - 1)])).normalize()); let u = Math.abs(T[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    out.forEach((p, i) => { u.addScaledVector(T[i], -u.dot(T[i])).normalize(); const w = V(0, 0, 0).crossVectors(T[i], u); for (let j = 0; j <= seg; j++) { const a = j / seg * 2 * PI, q = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); nor.push(q.x, q.y, q.z); pos.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); if (i && j) { const e = i * (seg + 1) + j; idx.push(e - seg - 2, e, e - 1, e - seg - 2, e - seg - 1, e); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return this.push(m, g);
  }
  /** A smooth skin through rows of points. Its outside faces away from the point c, or towards it when inside is set. */
  skin(m, rows, c, inside = false) {
    const R = rows.length, C = rows[0].length, p = rows.flat().flatMap((q) => this.pos(...q)), uv = [], idx = []; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) uv.push(j / (C - 1), i / (R - 1)); for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j; idx.push(a, a + 1, a + C + 1, a, a + C + 1, a + C); }
    const o = V(...this.pos(...c)), P = (i) => V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); let s = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, d] = [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])]; s += b.clone().sub(a).cross(d.clone().sub(a)).dot(a.sub(o)); } if (s < 0 !== inside) idx.reverse();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return this.push(m, g);
  }
  /** Four corners, bottom left first, anticlockwise as seen from outside: for pictures and glass. The last argument is the part of the picture to show. */
  quad(m, A, B, C, D, [u0, v0, u1, v1] = [0, 0, 1, 1]) { const [a, b, c, d] = [A, B, C, D].map((v) => this.pos(...v)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2)); g.computeVertexNormals(); return this.push(m, g); }
  /** Sheet metal cut to an outline with holes and laid over a surface. map(u, v, depth) gives the point; depth goes into the truck.
   * e: radius of the rolled edge. d: how far the edge turns in. cu, cv: where the surface bends, so that it is folded there. crease: bends that stay sharp. back: material of the inner face. */
  sheet(m, loop, holes, map, { e = 0.003, d = 0.012, cu = [], cv = [], crease = [], back = null } = {}) {
    const fine = (L) => L.flatMap((p, i) => { const q = L[(i + 1) % L.length], t = [0]; for (const [k, C] of [[0, cu], [1, cv]]) for (const c of C) { const x = (c - p[k]) / (q[k] - p[k]); if (x > 1e-4 && x < 1 - 1e-4) t.push(x); } return t.sort((a, b) => a - b).map((x) => [p[0] + (q[0] - p[0]) * x, p[1] + (q[1] - p[1]) * x]); });
    const O = [loop, ...holes].map((L, i) => { L = fine(L); return area(L) > 0 === (i === 0) ? L : L.reverse(); }), I = O.map((L) => (e ? shift(L, e) : L)), F = I.flat(), at = (u, v, w) => V(...this.pos(...map(u, v, w))), pos = [], nor = [], uv = [], pb = [], nb = [], ub = [];
    const normal = (u, v, vc = v) => { let lo = v - 0.004, hi = v + 0.004; for (const c of crease) { if (vc > c) { lo = Math.max(lo, c + 1e-5); hi = Math.max(hi, c + 0.002); } else { hi = Math.min(hi, c - 1e-5); lo = Math.min(lo, c - 0.002); } } const n = at(u + 0.002, v, 0).sub(at(u - 0.002, v, 0)).cross(at(u, hi, 0).sub(at(u, lo, 0))).normalize(); return n.dot(at(u, v, 0.002).sub(at(u, v, 0))) > 0 ? n.negate() : n; };
    const tri = (T, P, N, U) => { const [a, b, c] = T, x = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)); if (x.lengthSq() < 1e-16) return; for (const q of x.dot(V(0, 0, 0).add(a.n).add(b.n).add(c.n)) < 0 ? [a, c, b] : T) { P.push(q.p.x, q.p.y, q.p.z); N.push(q.n.x, q.n.y, q.n.z); U.push(q.u, q.v); } };
    const v2 = (L) => L.map((p) => new THREE.Vector2(p[0], p[1]));
    for (const f of THREE.ShapeUtils.triangulateShape(v2(I[0]), I.slice(1).map(v2))) {
      let S = [f.map((i) => F[i])]; for (const [k, C] of [[0, cu], [1, cv]]) for (const c of C) S = S.flatMap((T) => { if (!(T.some((p) => p[k] < c - 1e-7) && T.some((p) => p[k] > c + 1e-7))) return [T]; const A = [], B = []; T.forEach((p, i) => { const q = T[(i + 1) % T.length]; if (p[k] <= c) A.push(p); if (p[k] >= c) B.push(p); if ((p[k] < c && q[k] > c) || (p[k] > c && q[k] < c)) { const x = (c - p[k]) / (q[k] - p[k]), y = [p[0] + (q[0] - p[0]) * x, p[1] + (q[1] - p[1]) * x]; A.push(y); B.push(y); } }); return [A, B]; });
      for (const T of S) { const vc = T.reduce((s, p) => s + p[1], 0) / T.length; const Q = T.map(([u, v]) => ({ p: at(u, v, 0), n: normal(u, v, vc), u, v })); for (let i = 2; i < Q.length; i++) tri([Q[0], Q[i - 1], Q[i]], pos, nor, uv); if (back) { const W = Q.map((q) => ({ ...q, p: at(q.u, q.v, d), n: q.n.clone().negate() })); for (let i = 2; i < W.length; i++) tri([W[0], W[i - 1], W[i]], pb, nb, ub); } }
    }
    if (d) O.forEach((L, li) => { const n = L.length, dir = L.map((p, i) => { const q = L[(i + 1) % n]; return unit(q[1] - p[1], p[0] - q[0]); }), out = (p, w) => at(p[0] + w[0] * 0.002, p[1] + w[1] * 0.002, 0).sub(at(p[0], p[1], 0)).normalize();
      L.forEach((p, i) => { const j = (i + 1) % n, q = L[j], w = dir[i], soft = (o) => (o[0] * w[0] + o[1] * w[1] > 0.7 ? unit(o[0] + w[0], o[1] + w[1]) : w), s1 = out(p, soft(dir.at(i - 1))), s2 = out(q, soft(dir[j])), vc = (p[1] + q[1]) / 2, a = I[li][i], b = I[li][j], n1 = normal(...a, vc), n2 = normal(...b, vc), P = (x, k, nn) => ({ p: at(x[0], x[1], k), n: nn, u: x[0], v: x[1] });
        const A = P(a, 0, n1), B = P(b, 0, n2), C = P(p, e, n1.clone().add(s1).normalize()), D = P(q, e, n2.clone().add(s2).normalize()), E = P(p, d, s1), G = P(q, d, s2); if (e) { tri([A, B, D], pos, nor, uv); tri([A, D, C], pos, nor, uv); } tri([C, D, G], pos, nor, uv); tri([C, G, E], pos, nor, uv);
        if (back && e) { const m1 = n1.clone().negate(), m2 = n2.clone().negate(), Q = [P(a, d, m1), P(b, d, m2), P(q, d, m2), P(p, d, m1)]; tri([Q[0], Q[1], Q[2]], pb, nb, ub); tri([Q[0], Q[2], Q[3]], pb, nb, ub); } }); });                 // the inner face out to the folded edge, or daylight shows beside it
    const put = (mm, P, N, U) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); this.push(mm, g); }; put(m, pos, nor, uv); if (back) put(back, pb, nb, ub); return this;
  }
  /** One geometry for each material. Those that hold parts which can come off keep a list of whose each corner is (OWNER): 0 the truck's own, 1 the first part's, and so on. */
  finish() {
    const V3 = (g) => { g.computeBoundingBox(); return g.boundingBox; }; this.pieces = this.off.map(({ g, ...p }) => { const b = new THREE.Box3(); for (const m in g) for (const q of g[m]) b.union(V3(q)); const c = b.getCenter(V(0, 0, 0)), h = b.getSize(V(0, 0, 0)).multiplyScalar(0.5); return { ...p, c: [c.x, c.y, c.z], h: [h.x, h.y, h.z] }; });
    const all = (g, k, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(n), 1)), tag = (n) => (g) => { all(g, 'piece', n); all(g, 'door', g.door || 0); return g; };
    return Object.fromEntries([...new Set([this, ...this.off].flatMap((p) => Object.keys(p.g)))].map((k) => {
      let g = mergeVertices(mergeGeometries([...(this.g[k] || []).map(tag(0)), ...this.off.flatMap((p, i) => (p.g[k] || []).map(tag(i + 1)))]), 1e-5); const s = this.supple?.(k); if (s) g = refine(g, ...s);
      const who = Uint8Array.from(g.attributes.piece.array), of = Uint8Array.from(g.attributes.door.array); g.deleteAttribute('piece'); g.deleteAttribute('door'); if (of.some((n) => n)) { const I = g.index.array, L = [0, ...LEAVES].map((d) => { const T = []; for (let i = 0; i < I.length; i += 3) if (of[I[i]] === d) T.push(I[i], I[i + 1], I[i + 2]); return T; }), at = []; let n = 0; for (const T of L) { at.push(n); n += T.length; } g.setIndex(L.flat()); LEAF.set(g.attributes.position, { of, at: [...at.slice(1), n] }); } if (who.some((n) => n)) OWNER.set(g.attributes.position, who); if (who.some((n) => this.off[n - 1]?.stiff)) g.setAttribute('stiff', new THREE.BufferAttribute(Float32Array.from(who, (n) => this.off[n - 1]?.stiff || 0), 1)); return [k, g]; }));
  }
  build(mats, shadow = true) {
    this.done ||= this.finish(); const o = new THREE.Group();
    for (const k in this.done) { if (!mats[k]) throw new Error(`no material called ${k}`); const mm = new THREE.Mesh(this.done[k], mats[k]); mm.name = k; mm.castShadow = shadow && !['glass', 'dirt', 'screen', 'wiper', 'lens', 'mesh', 'crew', 'badge', 'names', 'flag', 'tdi', 'oval', 'strip', 'plate', 'plate2', 'defender', 'number', 'banner', 'gauges', 'inner'].includes(k); mm.receiveShadow = k !== 'dirt'; o.add(mm); } return o;
  }
}
