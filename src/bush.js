/* What grows and lies about on the dry savannah: grass (grass.js), acacias, whistling thorn and shrubs (acacia.js), granite (rocks.js). It takes the place of Jungle (jungle.js) and answers to the same names. Where everything stands is in savannah.js. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, ND, DS, HALF } from './world.js'; import { plants, boulders, korongo, SIZE } from './savannah.js'; import { Timber } from './timber.js'; import { Sward } from './grass.js'; import { Grove } from './acacia.js'; import { Rocks } from './rocks.js';
const TALL = [7.4, 5.6, 9.2, 4.3, 14, 7.2];      // the heights of the sorts of tree in acacia.js, m
/** Which of them a tree of this height is grown from, and how large it is then. */
const sort = (p) => { const k = p.kind === 'palm' ? 4 : p.kind === 'candle' ? 5 : p.kind !== 'umbrella' ? 3 : p.h > 8.4 ? 2 : p.h > 6.4 ? (p.s * 7 + p.d) % 3 > 1 ? 1 : 0 : 1; return [k, p.h / TALL[k]]; };
export class Bush {
  /** soil: how the ground is drawn (plain.js), which has to know where grass grows. */
  constructor(world, soil) { this.w = world; this.soil = soil; this.group = new THREE.Group(); this.kinds = []; this.trees = []; this.ferns = []; this.rows = [{ plants: [] }]; this.timber = new Timber(this); this.sow(); }
  sow() {
    const w = this.w, H = (x, z) => w.height(x, z), river = (x, z) => Math.abs(x - korongo(clamp(-z, -260, 260))) < 12 && Math.abs(z) < 260;
    // grass: how thick it stands is written down in the grid. Outside of it only the river bed is bare
    const cover = (x, z) => { const s = x, d = -z; return s > 1 && s < SIZE.len - 1 && Math.abs(d) < HALF - 1 ? w.bil(w.grass, s, d) / 255 : river(x, z) ? 0 : 0.92; };
    this.sward = new Sward({ height: H, cover, box: [-160, -290, 640, 290] }); this.soil.grass(this.sward); this.group.add(this.sward.group);
    // trees: inside, each in its place. Outside, loose groups by the thousand, out to where one cannot tell them from the haze
    const P = plants(w), inside = (x, z) => x > -14 && x < SIZE.len + 14 && Math.abs(z) < HALF + 8, road = (x, z) => (x < 0 || x > SIZE.len) && Math.abs(z + (x < 0 ? 5 : -5)) < 9;
    this.grove = new Grove({ height: H, avoid: (x, z) => inside(x, z) || river(x, z) || road(x, z), box: [-1100, -1300, 1700, 1300], keep: P.map((p) => [p.s, -p.d, ...sort(p)]) }); this.group.add(this.grove.group);
    this.grove.trees.forEach((t, i) => { const p = P[i]; if (p ? !['umbrella', 'palm', 'candle'].includes(p.kind) : t.kind === 3 || t.x < -130 || t.x > SIZE.len + 130 || Math.abs(t.z) > 130) return; const q = { x: t.x, z: t.z, s: t.x, d: -t.z, y: t.y, h: t.h, r: t.r, kind: 'umbrella', row: 0 }; this.trees.push(q); w.trunks.push({ x: q.x, z: q.z, r: q.r * 1.1, s: q.s, d: q.d, tree: q, solid: 1 }); });
    const B = boulders(w); this.rocks = new Rocks({ height: H, U: this.sward.U, places: () => { const set = B.map((b) => { const mid = H(b.s, -b.d); let low = mid; for (let a = 0; a < 8; a++) low = Math.min(low, H(b.s + 0.75 * b.r * Math.cos(a * 0.785), -b.d + 0.75 * b.r * Math.sin(a * 0.785))); const up = 0.7 * (low - mid) - 0.10 * b.r; return { x: b.s, z: -b.d, r: b.r, mid, up, foot: lerp(mid, low, 0.8), top: mid + up + 0.80 * b.r }; });
      B.forEach((b, i) => { if (!b.up) return; const q = set[i]; let y = -1e9; set.forEach((o, j) => { if (!B[j].up && Math.hypot(o.x - q.x, o.z - q.z) < 0.85 * o.r) y = Math.max(y, o.top); }); if (y > -1e8) { q.up = y + 0.42 * b.r - q.mid; q.foot = -99; } }); return set; } }); this.group.add(this.rocks.group); this.grove.casters.push(...this.rocks.casters()); for (const b of this.rocks.list) if (b.r > 0.5) w.trunks.push({ x: b.x, z: b.z, r: b.r * 0.86, s: b.x, d: -b.z, rock: 1 });
  }
  async load(renderer) { this.again(renderer); }
  again(renderer) { const g = this.grove; if (this.up) g.again(renderer); else g.load(renderer); this.up = true; const U = this.sward.U; U.uShade.value = g.shade.texture; U.uShadeBox.value.copy(g.shadeBox); this.r = renderer; }
  /** sun: the light itself. sight: 1 in clear air. */
  update(cam, s, dt, gust, at, shade, sight, more) {
    this.sward.group.visible = true; this.sward.U.uLush.value = 0.92 * smooth(0.12, 1, this.w.lush || 0); this.sward.update(cam, dt, { gust, sun: more.sun, high: more.high, trucks: more.trucks }); this.grove.update(this.r, cam, dt, { gust, sun: more.sun, box: shade }); this.rocks.update(cam, more.high);
  }
  /** Before the surroundings are photographed for the reflections. */
  around() { this.sward.group.visible = false; }      // its blades were laid out for the last camera
  /** How hard the wind blows left of the ear, at it and right of it. */
  puffs(ear) { return [-25, 0, 25].map((a) => this.sward.blows(ear.x + ear.rx * a, ear.z + ear.rz * a)); }
}
void noise; void ND; void DS;
