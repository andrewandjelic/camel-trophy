/* Who lives along the road of 1991. This file puts the villages (village.js) into the game and draws the people and their animals, all of them in one call; how they are built and move is in bodies.js, what they do in folk.js, where everything stands in plots.js.
 * Contract: new People(G), its group goes into the scene, update(cam, dt, hour) once a picture. */
import * as THREE from 'three';
import { clamp } from '../world.js'; import { uniforms, Eye, stuff, buffers } from './kit91.js'; import { Village } from './village.js'; import { walls, built } from './plots.js'; import { Folk } from './folk.js'; import { Body, build, numbers, MOVE, TEXELS } from './bodies.js'; import { Spots, Air } from './glow.js';
const BALL = new THREE.Sphere(), SMALL = { hen: 70, cock: 75, goat: 200, calf: 230 };      // from how many metres on one is less than three pixels high
export class People {
  /** G: { S, world, jungle (bush.js), trucks: () => every truck that drives about, walker: () => whoever plays, on foot, or null, sun: which way the light comes from }. */
  constructor(G) {
    Object.assign(this, G); this.group = new THREE.Group(); this.U = uniforms(); this.eye = new Eye(this.U); this.much = 1; const { world, jungle } = this, g = jungle?.grove; walls(world);
    if (g) { g.trees = g.trees.filter((t) => !((t.kind === 3 || Math.abs(t.z) > 61) && built(t.x, -t.z))); }      // no shrub stands in a house or in a swept yard
    this.village = new Village(world, this.U, { trees: (g?.trees || []).map((t) => ({ s: t.x, d: -t.z })) }); this.folk = new Folk(world); this.crowd(); this.spots = new Spots(this.U); this.air = new Air(this.U, this.village.fires, this.village.lamps); this.group.add(this.village.group, this.mesh, this.spots.mesh, this.air.mesh); this.old = 0;
  }
  /** Everybody in one list of triangles. Which of them are drawn, and in which shape, is found out when the camera or one of them has moved. */
  crowd() {
    const k = new Body(), L = this.folk.list; for (const f of L) { k.id = f.id; for (const [fine, key] of [[1, 'f'], [0, 'c']]) { k.lod = fine; const a = k.I.length; build(k, f, fine); f[key] = [a, k.I.length - a]; } } k.C.length = 0; const g = buffers(k); g.setAttribute('j', new THREE.BufferAttribute(new Float32Array(k.J), 4)); g.setAttribute('e', new THREE.BufferAttribute(new Uint8Array(k.E), 4)); this.all = new Uint32Array(k.I); g.setIndex(this.index = new THREE.BufferAttribute(new Uint32Array(this.all.length), 1)); this.index.setUsage(THREE.DynamicDrawUsage);
    const A = this.state = new Float32Array(TEXELS * L.length * 4), t = this.tex = new THREE.DataTexture(A, TEXELS, L.length, THREE.RGBAFormat, THREE.FloatType); for (const f of L) numbers(A, f); t.needsUpdate = true; this.corners = k.n; const o = this.mesh = new THREE.Mesh(g, stuff('folk', { ...this.U, uFolk: { value: t } }, MOVE)); o.frustumCulled = o.matrixAutoUpdate = false; o.receiveShadow = true; o.visible = false;
  }
  reset() { this.folk.reset(); this.stir = true; }
  update(cam, dt, hour, { box = null, high = 800, gust = 0.3, wet = 0, rain = 0, D = null, sun = null } = {}) {
    const { eye, folk } = this, v = this.village; v.much = this.much; const moved = eye.moved(cam, high, box, this.much); folk.update(dt, { trucks: this.trucks?.() || [], walker: this.walker?.() || null, hour, rain, eye: eye.p }); v.update(eye, moved, dt, { box, hour, gust, wet });
    if (folk.stirred) { for (const f of folk.list) if (f.dirty) { numbers(this.state, f); f.dirty = false; } this.tex.needsUpdate = true; } if (moved || folk.stirred || this.stir) this.show(); if (this.stir) { for (const f of folk.list) numbers(this.state, f); this.tex.needsUpdate = true; } this.stir = false; if (D && sun) { this.shade(sun, D.shade ?? 0); this.air.update(sun, D, hour, gust, folk.far < 420 || !!this.close); }
  }
  /** Who is in the picture, and in which shape. */
  show() { const { eye } = this, N = eye.near, T = this.index.array; let n = 0; this.close = 0; for (const f of this.folk.list) { if (f.there < 0.02 || (f.id * 0.618) % 1 > 0.35 + 0.65 * this.much) { f.seen_ = false; continue; } const d = Math.hypot(f.x - eye.p.x, f.z - eye.p.z); f.far_ = d; f.seen_ = false; if (d > (SMALL[f.who] || 330) * N / 25) continue; if (d < 330) this.close++; BALL.center.set(f.x, f.y + f.tall * 0.6, f.z); BALL.radius = f.tall * (f.who === 'cow' ? 1.5 : 0.95) + 0.3; if (!eye.view.intersectsSphere(BALL)) continue; f.seen_ = true; for (const [i, l] of d < N - 2.5 ? [f.f] : d > N + 2.5 ? [f.c] : [f.f, f.c]) { T.set(this.all.subarray(i, i + l), n); n += l; } } this.mesh.geometry.setDrawRange(0, n); this.mesh.visible = n > 0; if (n) { this.index.clearUpdateRanges(); this.index.addUpdateRange(0, n); this.index.needsUpdate = true; } }
  /** The dark spots under everybody and under the bananas close by. */
  shade(sun, shade) {
    const S = this.spots, { eye } = this, H = (x, z) => this.world.height(x, z), slope = (q) => { if (Math.abs((q.sx0 ?? 1e9) - q.x) + Math.abs((q.sz0 ?? 1e9) - q.z) > 0.4) { q.sx0 = q.x; q.sz0 = q.z; q.sx = clamp((H(q.x + 0.5, q.z) - H(q.x - 0.5, q.z)), -0.6, 0.6); q.sz = clamp((H(q.x, q.z + 0.5) - H(q.x, q.z - 0.5)), -0.6, 0.6); } return q; }; S.begin();
    for (const f of this.folk.list) { if (!f.seen_ || f.far_ > 110) continue; const q = slope(f), r = f.who === 'cow' ? 0.62 : f.who === 'calf' ? 0.42 : f.who === 'goat' ? 0.30 : f.beast ? 0.13 : 0.22; S.put(f.x, f.y, f.z, f.tall * (1 - 0.3 * f.sit), r, f.there * (1 - clamp((f.far_ - 80) / 30, 0, 1)), q.sx, q.sz); }
    for (const p of this.village.plants) { const d = Math.hypot(p.x - eye.p.x, p.z - eye.p.z); if (d > 46 || p.down > 0.5) continue; const q = slope(p); S.put(p.x, p.y + 0.05, p.z, 2.6 * p.size, 0.62, 0.8 * (1 - clamp((d - 34) / 12, 0, 1)), q.sx, q.sz); } S.end(sun, shade);
  }
  /** What there was to hear since the last call. */
  events() { return this.folk.events(); }
}
