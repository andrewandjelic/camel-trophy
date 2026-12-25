/* What grows and lies about on the dry savannah: acacias, thorn, shrubs, boulders, grass. It takes the place of Jungle (jungle.js) and answers to the same names. Where everything stands is in savannah.js. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, rng } from './world.js'; import { plants, boulders } from './savannah.js'; import { Timber } from './timber.js';
export class Bush {
  constructor(world) { this.w = world; this.group = new THREE.Group(); this.kinds = []; this.trees = []; this.ferns = []; this.rows = [{ plants: [] }]; this.timber = new Timber(this); this.stand(); }
  /** Trunks stop a truck and hold a cable, whether they are drawn already or not. */
  stand() {
    const w = this.w; this.all = plants(w); this.rocks = boulders(w);
    for (const p of this.all) { p.x = p.s; p.z = -p.d; p.y = w.height(p.x, p.z); if (p.kind !== 'umbrella') continue; const t = { ...p, row: 0 }; this.trees.push(t); w.trunks.push({ x: p.x, z: p.z, r: p.r * 1.1, s: p.s, d: p.d, tree: t }); }
    for (const b of this.rocks) { b.x = b.s; b.z = -b.d; b.y = w.height(b.x, b.z); if (b.r > 0.55) w.trunks.push({ x: b.x, z: b.z, r: b.r * 0.86, s: b.s, d: b.d, rock: 1 }); }
  }
  async load() {
    const g = this.group, trunk = new THREE.CylinderGeometry(0.7, 1, 1, 7), crown = new THREE.SphereGeometry(1, 14, 8), o = new THREE.Object3D(), make = (geo, color, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), n); m.castShadow = m.receiveShadow = true; m.count = 0; m.frustumCulled = false; g.add(m); return m; }; trunk.translate(0, 0.5, 0);
    const T = make(trunk, '#5d4c3a', 400), C = make(crown, '#67722f', 400), B = make(new THREE.IcosahedronGeometry(1, 2), '#a39687', 200), add = (m, x, y, z, a, b, c, ry = 0) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); };
    for (const p of this.all) { if (p.kind === 'umbrella') { add(T, p.x, p.y - 0.2, p.z, p.r, p.h * 0.86, p.r); add(C, p.x, p.y + p.h * 0.88, p.z, p.h * 0.55, p.h * 0.10, p.h * 0.52, p.yaw); } else add(C, p.x, p.y + p.h * 0.55, p.z, p.h * 0.5, p.h * 0.5, p.h * 0.5); } for (const b of this.rocks) add(B, b.x, b.y + b.r * (0.75 - b.sink), b.z, b.r, b.r * 0.8, b.r * 0.92, b.yaw); void clamp; void lerp; void smooth; void noise; void rng;
  }
  update() {}
  around() {}
  again() {}
}
