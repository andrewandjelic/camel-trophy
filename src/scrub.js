/* What grows and stands about between Cooktown and Darwin (gulf.js): grass (grass.js), gums, paperbarks, palms (gums.js, wood86.js). It takes the place of Bush (bush.js), from which it takes most of what it can do. */
import * as THREE from 'three'; import { clamp, lerp, smooth, HALF } from './world.js'; import { SIZE, land, turf, wet, RIVER, CREEK, GULCH } from './gulf.js'; import { wood, SNAGS } from './wood86.js'; import { Bush } from './bush.js'; import { Sward } from './grass.js'; import { Grove } from './acacia.js'; import { GUMS } from './gums.js'; import { Press } from './press.js'; import { tree } from './roam.js'; import { Mounds } from './mounds.js'; import { towers } from './towers.js';
export class Scrub extends Bush {
  sow() {
    const w = this.w, H = (x, z) => w.height(x, z), far = new Map(), out = (x, z) => { const k = Math.round(x / 3) * 4096 + Math.round(z / 3); let v = far.get(k); if (v === undefined) far.set(k, v = Math.min(0.92, 1.2 * turf(x, -z, 0))); return v; }, cover = (x, z) => (x > 1 && x < SIZE.len - 1 && Math.abs(z) < HALF - 1 ? w.bil(w.grass, x, -z) / 255 : out(x, z));
    this.sward = new Sward({ height: H, cover, box: [-160, -290, SIZE.len + 40, 290] }); this.soil.grass(this.sward); this.soil.water.wind(this.sward.U); this.press = new Press(this.sward.U, [0, -HALF, SIZE.len, HALF]); this.group.add(this.sward.group);
    const L = this.list = wood(w); this.grove = new Grove({ kinds: GUMS, height: H, box: [-420, -620, SIZE.len + 420, 620], n: 0, keep: L.map((p) => [p.s, -p.d, p.kind, p.size]), shade: [SIZE.len / 2, 0, 1900] }); this.group.add(this.grove.group);
    this.grove.trees.forEach((t, i) => { const p = L[i]; if (!p.inside || p.kind === 3) return; const q = { x: t.x, z: t.z, s: p.s, d: p.d, y: t.y, h: t.h, r: t.r, kind: 'umbrella', row: 0 }; this.trees.push(q); for (const b of this.grove.boles(t)) w.trunks.push({ x: b.x, z: b.z, r: b.r * 1.1, s: b.x, d: -b.z, top: t.y + t.h, grip: clamp(0.8 * t.fork, 0.28, 0.85) }); });      // some lean, and a paperbark can have two trunks
    this.rocks = { list: [], group: new THREE.Group(), update() {} }; this.mirror();
    this.mounds = new Mounds({ height: H, U: { ...this.sward.U, tL: this.soil.U.tL, uWet: this.soil.U.uWet }, places: towers() }); this.group.add(this.mounds.group); this.grove.casters.push(...this.mounds.casters()); for (const m of this.mounds.list) if (!m.soft && m.x > 0.5 && m.x < SIZE.len - 0.5 && Math.abs(m.z) < HALF - 0.5) for (const p of m.posts) w.trunks.push({ x: p.x, z: p.z, r: p.r / 1.12, s: p.x, d: -p.z, rock: 1, heap: 1, top: m.top, tower: m.i });      // crag.js makes a stone 1.12 as wide as it is told
  }
  /** What the waters mirror: how high the wood stands on each bank, and what stands in the current. */
  mirror() {
    const T = this.grove.trees, L = this.list, near = [], far = [], black = [], last = []; T.forEach((t, i) => { const { s, d } = L[i], e = wet(s, d), q = [d, 0, Math.max(1.2, 0.8 * t.w), L[i].kind === 1 || L[i].kind === 4 ? 1 : 0]; if (e < -1 && e > -30 && s < RIVER.at(d)) near.push([d, t.y + t.h - RIVER.level, ...q.slice(2)]); else if (e < -52 && e > -86 && s > RIVER.at(d)) far.push([d, t.y + t.h - RIVER.level, ...q.slice(2)]); if (Math.abs(Math.abs(s - CREEK.at(d)) - CREEK.half) < 9) black.push([d, t.y + t.h - CREEK.level, ...q.slice(2)]); if (Math.abs(Math.abs(s - GULCH.at(d)) - GULCH.half) < 10) last.push([d, t.y + t.h - GULCH.level, ...q.slice(2)]); });
    this.soil.water.forest((r) => [near, far, black, last][r]); this.soil.water.part(SNAGS.slice(0, 11).map((q) => [q.s, -q.d, q.r, 0.9]));
  }
  shunned() { return (x, z) => this.w.waterY(x, z) > this.w.height(x, z) - 0.2; }
  posts() { return this.grove.trees.map(tree); }
  ground() { return (x, z) => this.w.waterY(x, z) > this.w.height(x, z) - 0.2; }
  async load(renderer) { this.again(renderer); }
  again(renderer) { const g = this.grove; if (this.up) g.again(renderer); else g.load(renderer); this.up = true; const U = this.sward.U; U.uShade.value = g.shade.texture; U.uShadeBox.value = g.shadeBox; this.r = renderer; }
  update(cam, s, dt, gust, at, shade, sight, more) { this.sward.group.visible = true; this.sward.U.uLush.value = 0.92 * smooth(0.12, 1, this.w.lush || 0); this.sward.update(cam, dt, { gust, sun: more.sun, high: more.high }); this.grove.update(this.r, cam, dt, { gust, sun: more.sun, box: shade }); this.mounds.update(cam, more.high, dt); }
}
void land; void lerp;
