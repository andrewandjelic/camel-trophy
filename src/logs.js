/* The logs across the ways of the yard, half buried, and the bridge over the cut: two pairs of bare trunks, a thinner pole in either groove, held by stakes and wire rope. What the wheels feel is in world.js (beams); this only draws it, all of it in a few meshes. */
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { clamp, lerp, smooth, noise, rng } from './world.js'; import { canvas } from './defender.js'; import { BANK } from './savannah.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), M = 14;

/** One trunk along a beam. tint(x, y, z, t, up): the colour of its bark there; up: 1 on top, -1 below. */
function trunk({ a, u, r, L }, seed, tint, taper = 0.05) {
  const n = Math.max(5, Math.round(L / 0.34)), P = [], N = [], T = [], C = [], I = [], U = V(...u), p = V(-U.z, 0, U.x).normalize(), q = p.clone().cross(U).normalize(); if (q.y < 0) q.negate();
  const lump = (t, k) => 1 + 0.055 * noise(t * 1.4 + seed * 9, Math.cos(k) * 1.6 + 5) * Math.sin(k + seed) + 0.035 * noise(t * 4 + seed, k * 1.3) + taper * (0.5 - t / L);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= M; j++) {
    const t = i / n * L, k = (j % M) / M * Math.PI * 2, c = Math.cos(k), s = Math.sin(k), R = r * lump(t, k), sag = 0.03 * r / 0.2 * Math.sin(t / L * 5 + seed * 3), x = a[0] + u[0] * t + p.x * (c * R + sag) + q.x * s * R, y = a[1] + u[1] * t + q.y * s * R, z = a[2] + u[2] * t + p.z * (c * R + sag) + q.z * s * R;
    P.push(x, y, z); N.push(p.x * c + q.x * s, q.y * s, p.z * c + q.z * s); T.push(j / M, t / 1.7 + seed); C.push(...tint(x, y, z, t, s)); if (i < n && j < M) { const v = i * (M + 1) + j; I.push(v, v + M + 1, v + 1, v + 1, v + M + 1, v + M + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  // the sawn ends
  const E = new THREE.BufferGeometry(), eP = [], eN = [], eT = [], eC = [], eI = []; for (const e of [0, 1]) { const b = eP.length / 3, t = e * L, d = e ? 1 : -1; for (let j = -1; j < M; j++) { const k = j / M * Math.PI * 2, R = j < 0 ? 0 : r * lump(t, k) * 1.005, sag = 0.03 * r / 0.2 * Math.sin(t / L * 5 + seed * 3), c = j < 0 ? 0 : Math.cos(k) * R, s = j < 0 ? 0 : Math.sin(k) * R, x = a[0] + u[0] * t + p.x * (c + sag) + q.x * s, y = a[1] + u[1] * t + q.y * s, z = a[2] + u[2] * t + p.z * (c + sag) + q.z * s; eP.push(x, y, z); eN.push(u[0] * d, u[1] * d, u[2] * d); eT.push(0.5 + c / r * 0.47, 0.5 + s / r * 0.47); eC.push(...tint(x, y, z, t, 0).map((v) => 0.45 + 0.5 * v)); if (j >= 0) { const o = b + 1 + j, o2 = b + 1 + (j + 1) % M; if (e) eI.push(b, o2, o); else eI.push(b, o, o2); } } }
  E.setAttribute('position', new THREE.Float32BufferAttribute(eP, 3)); E.setAttribute('normal', new THREE.Float32BufferAttribute(eN, 3)); E.setAttribute('uv', new THREE.Float32BufferAttribute(eT, 2)); E.setAttribute('color', new THREE.Float32BufferAttribute(eC, 3)); E.setIndex(eI); return [g, E];
}
/** Year rings, cracks from the middle outwards, and grey where the weather has been at it for years. */
const rings = () => canvas(256, 256, (g, w) => {
  g.fillStyle = '#8c6d4b'; g.fillRect(0, 0, w, w); const c = w / 2; for (let r = c; r > 2; r -= 2.2 + 2.4 * (0.5 + 0.5 * noise(r / 3, 1))) { g.strokeStyle = `rgba(${70 + 40 * noise(r, 3)},${48 + 25 * noise(r, 3)},30,${0.35 + 0.25 * noise(r / 5, 7)})`; g.lineWidth = 1 + 0.8 * Math.abs(noise(r, 9)); g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 2, q = r * (1 + 0.03 * noise(Math.cos(a) * 2 + 4, Math.sin(a) * 2) + 0.01 * noise(a * 3, r)); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.stroke(); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.5 * noise(i, 2); g.strokeStyle = 'rgba(30,20,12,.7)'; g.lineWidth = 1 + 1.6 * Math.abs(noise(i, 5)); g.beginPath(); g.moveTo(c + 5 * Math.cos(a), c + 5 * Math.sin(a)); g.lineTo(c + c * (0.5 + 0.45 * Math.abs(noise(i, 8))) * Math.cos(a + 0.06), c + c * (0.5 + 0.45 * Math.abs(noise(i, 8))) * Math.sin(a + 0.06)); g.stroke(); }
  g.fillStyle = 'rgba(120,112,100,.28)'; g.fillRect(0, 0, w, w);
});

export function lumber(w) {
  const G = new THREE.Group(), L = new THREE.TextureLoader(), t = (n, f) => { const x = L.load(`assets/tex/${n}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; if (f) x.colorSpace = THREE.SRGBColorSpace; return x; }, R = rng(71), skins = [], cuts = [], loops = [];
  const bark = new THREE.MeshStandardMaterial({ map: t('bark_willow_02_diff', 1), normalMap: t('bark_willow_02_nor'), roughness: 0.92, vertexColors: true, color: '#9c8468' }), end = new THREE.MeshStandardMaterial({ map: rings(), roughness: 0.9, vertexColors: true }), wire = new THREE.MeshStandardMaterial({ color: '#4a4642', roughness: 0.55, metalness: 0.6 }); bark.normalScale.set(1.4, 1.4);
  w.beams.forEach((B, i) => {
    const old = 0.62 + 0.5 * R(), moss = R() < 0.5 ? 0.6 * R() : 0, mid = B.L / 2, seed = R() * 7;
    const tint = (x, y, z, s, up) => {                                      // red clay round its foot and wherever wheels get to it, bark worn off on top there, moss where nobody drives
      const h = B.air ? 1 : y - w.height(x, z), clay = Math.max(B.air ? 0 : 1 - smooth(0.0, 0.13, h + 0.05 * noise(x * 5, z * 5)), 0.55 * smooth(0.1, 0.7, up) * (B.air ? smooth(-0.2, 0.3, noise(x * 1.3, z * 1.3)) * 0.8 : 1)), worn = B.air ? 0.5 * smooth(0.3, 0.9, up) : smooth(0.35, 0.85, up) * (1 - smooth(0.75, 1.5, Math.abs(Math.abs(s - mid) - 0.35))), g = moss * smooth(0, 0.6, up) * (1 - worn) * smooth(-0.1, 0.4, noise(x * 2.1 + 7, z * 2.1)); let c = [old, old * 0.96, old * 0.92];
      c = c.map((v, k) => lerp(v, [1.25, 1.02, 0.80][k] * old * 1.15, 0.6 * worn)); c = c.map((v, k) => lerp(v, [0.42, 0.62, 0.26][k], g)); return c.map((v, k) => clamp(lerp(v, [1.02, 0.50, 0.31][k] * (0.85 + 0.3 * noise(x * 3, z * 3)), 0.78 * clay), 0, 1.4));
    }; const [g, e] = trunk(B, seed, tint, B.air ? 0.02 : 0.08); skins.push(g); cuts.push(e);
  });
  if (w.arid) for (const u of [BANK.u - 5.5, BANK.u - 1.5, BANK.u + 2.4]) for (const v of [-3.4, 3.4]) { const T = w.task, i = Math.round(u / T.step), s = T.S[i] - T.TD[i] * v, d = T.D[i] + T.TS[i] * v, y = w.gridH(s, d), [g, c] = trunk({ a: [s, y - 0.4, -d], u: [0.03 * (R() - 0.5), 0.999, 0.03 * (R() - 0.5)], r: 0.075, L: 1.15 }, R() * 7, () => [0.62, 0.58, 0.54]); skins.push(g); cuts.push(c); }      // the posts beside the earth bank
  // stakes on either side of the ends of the bridge, and wire rope round each pair of trunks
  if (w.span) { const b = w.span, at = (v, d, y) => { const p = w.at(b.s - v, d); return V(p.x, y, p.z); }, yc = (d) => lerp(b.y0, b.y1, (d - b.s0) / (b.s1 - b.s0)); for (const [d, e] of [[b.s0, 1], [b.s1, -1]]) for (const v of [-1.30, 1.30]) for (const f of [0.35, 1.05]) { const p = at(v + 0.05 * (R() - 0.5), d + e * f, 0), y = w.height(p.x, p.z); if (y < yc(d) - 0.7) continue; const [g, c] = trunk({ a: [p.x, y - 0.5, p.z], u: [0.05 * (R() - 0.5), 0.998, 0.05 * (R() - 0.5)], r: 0.065, L: 0.95 + 0.25 * R() }, R() * 7, (x, Y) => { const k = 1 - smooth(0, 0.2, Y - y); return [lerp(0.8, 0.9, k), lerp(0.74, 0.46, k), lerp(0.66, 0.30, k)]; }); skins.push(g); cuts.push(c); }
  for (const d of [b.s0 + 1.5, b.s0 + 1.62, (b.s0 + b.s1) / 2, b.s1 - 1.62, b.s1 - 1.5]) for (const e of [-1, 1]) { const m = e * (b.logs[2] + b.logs[3]) / 2, h = (b.logs[3] - b.logs[2]) / 2, r = b.r + 0.012, Y = yc(d), pts = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 2 - k / 7 * Math.PI; pts.push([m + h + Math.cos(a) * r, Math.sin(a) * r]); } for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 - k / 7 * Math.PI; pts.push([m - h + Math.cos(a) * r, Math.sin(a) * r]); } loops.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([v, y]) => at(v, d + 0.02 * Math.sin(v * 9), Y + y)), true, 'catmullrom', 0.3), 48, 0.009, 5, true)); }
  }
  for (const [list, m] of [[skins, bark], [cuts, end], [loops, wire]]) { if (!list.length) continue; const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; G.add(o); }
  return Object.assign(G, { mats: [bark, end, wire] });
}
