/* Trees that go over. The tank leans on the thin ones and pushes them down: vehicle.js works out the forces and says how far one leans (world.leant) and which have gone (world.down). Tree ferns are soft, they fall before anything that drives.
 * A tree turns about its foot, with its crown, its climbers and the clump of roots it tears out of the wet ground, and comes to rest on the ground as it really runs there. It lies until the next start; what drives over it presses it into the mud. Only a picture: from the moment it falls it is in nobody's way. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, noise, rng } from './world.js';
const G = 9.81, NOSE = 0.9, V = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);      // NOSE: how high up a trunk she meets it, m

/** A clump of roots and the earth between them, its top level with the ground: 1 from its middle to its edge, 1 deep. */
export function clump() {
  const R = rng(31), L = [], tint = (g, a, b) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); const n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const k = R(); for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) C[(i + j) * 3 + c] = lerp(a[c], b[c], k); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.80 + 0.28 * noise(x * 2.3 + 5 * y, z * 2.3 + 9) + 0.12 * noise(x * 6 + 3, z * 6 + 4 * y); p.setXYZ(i, x * k, (y - 1) * 0.5 * k, z * k); } L.push(tint(g, [0.050, 0.024, 0.012], [0.115, 0.058, 0.030]));
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + R(), d = 0.25 + 0.9 * R(), l = 0.35 + 0.5 * R(), c = new THREE.CylinderGeometry(0.012, 0.055, l, 5); c.translate(0, l / 2, 0); c.applyQuaternion(Q.setFromUnitVectors(UP, V.set(Math.cos(a), -d, Math.sin(a)).normalize())); c.translate(0.62 * Math.cos(a), -0.25 - 0.45 * R(), 0.62 * Math.sin(a)); L.push(tint(c, [0.11, 0.075, 0.045], [0.21, 0.150, 0.095])); }
  return mergeGeometries(L);
}

export class Timber {
  constructor(jungle) { this.j = jungle; this.w = jungle.w; this.moving = new Set(); this.lying = new Set(); }

  /** Every tree stands again. */
  clear() {
    this.w.raise(); for (const q of [...this.moving, ...this.lying]) { q.m = q.m0; q.ball = q.dir = q.push = null; q.fall = false; q.th = q.om = q.sunk = q.heard = 0; for (const [A, C, i, k, B] of q.leaves || []) { A.setXYZ(i, k[0], k[1], k[2]); touch(A, i); if (C) { C.setXYZW(i, k[8], k[9], k[10], k[11]); touch(C, i); } else { B.setW(i, k[7]); touch(B, i); } } }
    this.moving.clear(); this.lying.clear();
  }

  /** dt seconds later. T: what drives, s: where along the route. Returns what there is to hear and see: { what, q, a: how hard, at }. */
  step(dt, T, s) {
    const w = this.w, news = []; if (!(dt > 0)) return news;
    for (const t of w.leant) { const q = t.tree, [x, z, e] = t.lean; if (q.fall) continue; q.dir = [x, z]; q.push = Math.atan2(e, NOSE); this.moving.add(q); } w.leant.clear();
    for (const t of w.down) if (!t.tree.fall) this.go(t.tree, ...t.fall);
    const v = Math.hypot(T.v[0], T.v[2]), [W, , , b, f] = T.S.boxes[0]; if (v > 0.4 && T.R[4] > 0.3) for (let i = Math.floor(s / 10) - 1; i < Math.floor(s / 10) + 2; i++) for (const q of this.j.ferns[i] || []) {
      if (q.fall || Math.abs(q.x - T.p[0]) > 3.5 || Math.abs(q.z - T.p[2]) > 3.5) continue; const m = T.toBody([q.x - T.p[0], 0, q.z - T.p[2]]); if (Math.abs(m[0]) > W + 0.06 || m[2] < b - 0.08 || m[2] > f + 0.08) continue; this.go(q, T.v[0] / v, T.v[2] / v, v); news.push({ what: 'fern', q, a: clamp(v / 8, 0.2, 1), at: [q.x, q.foot + 1, q.z] }); }
    for (const q of this.moving) {
      if (!q.fall) {                                                         // she leans on it: it goes with her nose, and swings back when she lets go
        const was = q.th || 0; if (q.push != null) { q.th = q.push; q.om = clamp((q.th - was) / dt, -2, 2); q.push = null; if (q.th > (q.heard || 0) + 0.10) { q.heard = q.th; news.push({ what: 'creak', q, a: q.th, at: [q.x, this.foot(q) + 0.6, q.z] }); } }
        else { q.om = (q.om || 0) - (40 * was + 2.4 * (q.om || 0)) * dt; q.th = was + q.om * dt; if (Math.abs(q.th) < 0.002 && Math.abs(q.om) < 0.02) { q.th = q.om = q.heard = 0; this.pose(q); q.ball = null; q.m = q.m0; this.moving.delete(q); continue; } }
        this.pose(q); continue;
      }
      q.om += (1.5 * G / q.h * Math.sin(q.th) - 0.35 * q.om * Math.abs(q.om)) * dt; const was = q.th; q.th += q.om * dt;
      const e = this.reach(T, q); if (e > 0) { const p = Math.min(Math.atan2(e, NOSE), q.end); if (q.th < p) { q.th = Math.min(p, was + 5 * dt); q.om = Math.max(q.om, Math.min(2.4, (q.th - was) / dt)); } }      // her nose goes on pushing it down
      if (q.th >= q.end) { const hit = q.om; q.th = q.end; q.om *= -0.2; if (hit > 0.25 && !q.struck) { q.struck = true; const l = q.h * 0.62 * Math.sin(q.th), x = q.x + q.dir[0] * l, z = q.z + q.dir[1] * l; if (!q.tf) news.push({ what: 'timber', q, a: clamp(hit * q.h / 18, 0.25, 1), at: [x, this.w.height(x, z) + 0.3, z] }); } if (Math.abs(q.om) < 0.12) { q.om = 0; this.moving.delete(q); this.lying.add(q); } }
      this.pose(q);
    }
    for (const q of this.lying) { const most = q.r * 1.3; if (q.sunk >= most) continue; const x = T.p[0] - q.x, z = T.p[2] - q.z, u = clamp(x * q.dir[0] + z * q.dir[1], 0, q.h * Math.sin(q.th)); if (Math.hypot(x - q.dir[0] * u, z - q.dir[1] * u) < 2 && v > 0.1) { q.sunk = Math.min(most, q.sunk + 0.35 * dt); this.pose(q); } }
    return news;
  }
  /** It has lost its hold, and goes over towards x, z. */
  go(q, x, z, v) {
    const l = Math.hypot(x, z) || 1; q.fall = true; q.struck = false; q.dir = [x / l, z / l]; q.foot = this.foot(q); q.th = Math.max(0.05, q.th || 0); q.om = clamp(v * 0.35, 0.35, 1.6); q.sunk = 0; for (const [, C, i, , B] of q.leaves || []) if (!C) { B.setW(i, 0); touch(B, i); }      // high up, a crown close to the camera is left out (jungle.js): one that comes down must be seen
    if (!q.tf) this.w.crater(q.x, q.z, 1.6 * q.r + 0.16, 0.10); let a = 1.9; for (let k = 1; k <= 12; k++) { const r = q.h * k / 12; a = Math.min(a, Math.atan2(r, this.w.height(q.x + q.dir[0] * r, q.z + q.dir[1] * r) + (q.tf ? 0.01 * k : Math.min(0.06 * r, 0.06) + 0.54 * smooth(0.35, 0.8, k / 12)) - q.foot)); } q.end = Math.max(0.6, a); this.moving.add(q);      // until its trunk lies on something, or its boughs
  }
  foot(q) { return (q.foot ??= this.w.height(q.x, q.z)); }
  /** How far her outline has got past its foot, on the line it falls along. */
  reach(T, q) {
    const [W, , , b, f] = T.S.boxes[0], [x, z] = q.dir; if (Math.abs(T.p[0] - q.x) > 6 || Math.abs(T.p[2] - q.z) > 6) return 0;
    const C = [[W, f], [-W, f], [-W, b], [W, b]].map(([a, c]) => { const p = T.point([a, 0, c]), u = p[0] - q.x, v = p[2] - q.z; return [u * x + v * z, u * z - v * x]; }); let far = 0; C.forEach((a, i) => { const c = C[(i + 1) % 4]; if (a[1] * c[1] < 0) far = Math.max(far, lerp(a[0], c[0], a[1] / (a[1] - c[1]))); }); return far;
  }
  /** Puts it where it is now: trunk, roots, leaves. */
  pose(q) {
    const [x, z] = q.dir, y = this.foot(q), sunk = q.sunk || 0; Q.setFromAxisAngle(V.set(z, 0, -x), q.th); M.makeRotationFromQuaternion(Q); V.set(q.x, y, q.z).applyMatrix4(M); M.setPosition(q.x - V.x, y - V.y - sunk, q.z - V.z); q.m0 ||= q.m; if (q.m === q.m0) q.m = new THREE.Matrix4(); q.m.multiplyMatrices(M, q.m0);
    if (q.fall) { const R = 2.6 * q.r + 0.14; q.clump = (q.clump || new THREE.Matrix4()).multiplyMatrices(M, N.compose(V.set(q.x, y + 0.01, q.z), P.setFromAxisAngle(UP, (q.x * 7 + q.z) % 6.28), new THREE.Vector3(R, 0.62, R))); }
    q.ball = { x: q.x + x * Math.sin(q.th) * q.h / 2, y: y + Math.cos(q.th) * q.h / 2, z: q.z + z * Math.sin(q.th) * q.h / 2, r: q.h / 2 + 2 };
    for (const [A, C, i, k] of q.leaves || []) {
      V.set(k[0] - q.x, k[1] - y, k[2] - q.z).applyQuaternion(Q); const a = q.x + V.x, c = q.z + V.z; let h = y + V.y - sunk; if (q.fall) h = Math.max(h, this.w.height(a, c) + (C ? 0.05 : q.tf ? 0.5 : 0.9 * k[3]));      // boughs keep the leaves off the ground
      A.setXYZ(i, a, h, c); touch(A, i); if (C) { P.set(k[8], k[9], k[10], k[11]).premultiply(Q); C.setXYZW(i, P.x, P.y, P.z, P.w); touch(C, i); }
    }
  }
}
const touch = (A, i) => { A.addUpdateRange(i * A.itemSize, A.itemSize); A.needsUpdate = true; };
