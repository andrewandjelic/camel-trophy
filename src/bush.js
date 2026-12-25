/* What grows and lies about on the dry savannah: grass (grass.js), acacias, whistling thorn and shrubs (acacia.js), granite (rocks.js). It takes the place of Jungle (jungle.js) and answers to the same names. Where everything stands is in savannah.js. */
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, ND, DS, HALF } from './world.js'; import { sown, boulders, granite, SIZE, PART } from './savannah.js'; import { old, beyond, isle, riverside } from './korongo.js'; import { grown, hedge, woodland, river, turf } from './road/plan.js'; import { Timber } from './timber.js'; import { Sward } from './grass.js'; import { Grove } from './acacia.js'; import { Rocks } from './rocks.js'; import { Herds } from './herd.js'; import { Press } from './press.js';
import { strewn } from './litter.js';      // fallen trees, boulders and the like: they are laid out before the animals choose their places
const TALL = [7.4, 5.6, 9.2, 4.3, 14, 7.2];      // the heights of the sorts of tree in acacia.js, m
/** Which of them a tree of this height is grown from, and how large it is then. */
const sort = (p) => { const k = p.kind === 'palm' ? 4 : p.kind === 'candle' ? 5 : p.kind !== 'umbrella' ? 3 : p.h > 8.4 ? 2 : p.h > 6.4 ? (p.s * 7 + p.d) % 3 > 1 ? 1 : 0 : 1; return [k, p.h / TALL[k]]; };
export class Bush {
  /** soil: how the ground is drawn (plain.js), which has to know where grass grows. */
  constructor(world, soil) { this.w = world; this.soil = soil; this.group = new THREE.Group(); this.kinds = []; this.trees = []; this.ferns = []; this.rows = [{ plants: [] }]; this.timber = new Timber(this); this.sow(); }
  sow() {
    const w = this.w, H = (x, z) => w.height(x, z), bed = (x, z) => beyond(x, -z) < 1 && Math.abs(z) < 260, ditch = (x, z) => Math.abs(x - old.mid(clamp(-z, -260, 260))) < 12 && Math.abs(z) < 260;      // ditch: the river as it was when the trees out there were sown: they stay where they are, but for those that would stand in the new one
    // grass: how thick it stands is written down in the grid. Outside of it only the river beds are bare, and the lake
    const wide = [], out = (x, z) => { const k = Math.round((x + 200) * 4), v = wide[k] ??= Math.min(0.92, 1.2 * turf(x, 1e3, 0)); return v * (Math.abs(x - 790) < 30 && Math.abs(z) < 300 ? smooth(9, 14, Math.abs(x - river(-z))) : 1); };      // beside the road, where nobody gets to, it is the same from left to right
    const lake = new Map(), shore = (x, z) => { const k = Math.round(x / 3) * 4096 + Math.round(z / 3); let v = lake.get(k); if (v === undefined) lake.set(k, v = Math.min(0.92, 1.2 * turf(x, -z, 0))); return v; }, cover = (x, z) => { const s = x, d = -z; return s > 1 && s < SIZE.len - 1 && Math.abs(d) < HALF - 1 ? w.bil(w.grass, s, d) / 255 : x < PART ? (bed(x, z) ? 0 : 0.92) : x > 1452 ? shore(x, z) : out(x, z); };      // shore: by the lake the land is not the same from left to right
    this.sward = new Sward({ height: H, cover, box: [-160, -290, SIZE.len + 40, 290] }); this.soil.grass(this.sward); this.press = new Press(this.sward.U, [0, -HALF, SIZE.len, HALF]); this.group.add(this.sward.group);
    // trees: inside, each in its place. Outside, loose groups by the thousand, out to where one cannot tell them from the haze
    const P = sown(w), Q = [...grown(w), ...hedge(w, beyond), ...riverside(w)], Z = woodland(beyond), place = (p) => [p.s, -p.d, ...sort(p)], inside = (x, z) => x > -14 && x < PART + 14 && Math.abs(z) < HALF + 8;
    this.grove = new Grove({ height: H, avoid: (x, z) => inside(x, z) || ditch(x, z), box: [-1100, -1300, 1700, 1300], keep: P.map(place), clear: (x, z) => bed(x, z) || (x > PART && x < SIZE.len && Math.abs(z) < HALF + 6) || x > 1568 || (Math.abs(x - river(-z)) < 14 && Math.abs(z) < 300), more: [...Q, ...Z].map(place) }); this.group.add(this.grove.group); const first = this.grove.trees.length - Q.length - Z.length;
    this.grove.trees.forEach((t, i) => { if (i >= first + Q.length) return; const p = P[i] || Q[i - first]; if (p?.gone) return; if (p ? !['umbrella', 'palm', 'candle'].includes(p.kind) : t.kind === 3 || t.x < -130 || t.x > SIZE.len || Math.abs(t.z) > 130) return; const q = { x: t.x, z: t.z, s: t.x, d: -t.z, y: t.y, h: t.h, r: t.r, kind: 'umbrella', row: 0 }; this.trees.push(q); w.trunks.push({ x: q.x, z: q.z, r: q.r * 1.1, s: q.s, d: q.d, top: q.y + q.h, grip: clamp(0.8 * t.fork, 0.28, 0.85) }); });      // to run into, and for the cable. grip: how high the strop lies on it, below the first fork. Not even the tank pushes one down: timber.js cannot move these
    this.grove.trees = this.grove.trees.filter((t, i) => !P[i]?.gone);
    const B = boulders(w); this.rocks = new Rocks({ height: H, U: { ...this.sward.U, tL: this.soil.U.tL, uWet: this.soil.U.uWet }, places: () => { const set = B.map((b) => { const mid = H(b.s, -b.d); let low = mid; for (let a = 0; a < 8; a++) low = Math.min(low, H(b.s + 0.75 * b.r * Math.cos(a * 0.785), -b.d + 0.75 * b.r * Math.sin(a * 0.785))); const up = 0.7 * (low - mid) - 0.10 * b.r; return { x: b.s, z: -b.d, r: b.r, mid, up, foot: lerp(mid, low, 0.8), top: mid + up + 0.80 * b.r, bare: granite(b.s, b.d) > 0 }; });
      B.forEach((b, i) => { if (!b.up) return; const q = set[i]; let y = -1e9; set.forEach((o, j) => { if (!B[j].up && Math.hypot(o.x - q.x, o.z - q.z) < 0.85 * o.r) y = Math.max(y, o.top); }); if (y > -1e8) { q.up = y + 0.42 * b.r - q.mid; q.foot = -99; } }); return set; } }); this.group.add(this.rocks.group); this.grove.casters.push(...this.rocks.casters(), ...this.soil.strand.casters()); for (const b of this.rocks.list) if (b.r > 0.5) { const top = b.top ?? H(b.x, b.z) + 0.7 * b.r; w.trunks.push({ x: b.x, z: b.z, r: b.r * 0.86, s: b.x, d: -b.z, rock: 1, top, heap: 1 }); }      // heap: nothing for the strop, it slips off over the top
  }
  /** Where no animal may stand: at trees, bushes and rocks, on the granite, where it is steep, and in the river to the west. The dry one they like. Herds asks once for every metre and a half. */
  shunned() {
    const w = this.w, near = new Map(), key = (x, z) => Math.floor(x / 8) * 65536 + Math.floor(z / 8), note = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(x + i * 8, z + j * 8); if (!near.has(k)) near.set(k, []); near.get(k).push([x, z, r]); } };
    for (const t of this.grove.trees) note(t.x, t.z, t.kind === 3 ? 0.5 + t.w * 0.55 : 1.1 + t.r); for (const b of this.rocks.list) if (b.r > 0.25) note(b.x, b.z, b.r + 0.7);
    for (const q of strewn(w, this).large) note(q.x, q.z, q.r + 0.6);
    return (x, z) => { if (near.get(key(x, z))?.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r)) return true; if (granite(x, -z) > 0.1 || (Math.abs(x - river(-z)) < 16 && Math.abs(z) < 300)) return true; if (Math.abs(z) < 262 && isle(x, -z) > 0.1) return true; const e = 0.9, H = (a, b) => w.height(a, b); return Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e) > 0.42; };
  }
  async load(renderer) { this.herds = new Herds({ height: (x, z) => this.w.height(x, z), avoid: this.shunned(), box: [-420, -480, 900, 480], area: [0, -HALF, PART, HALF], seed: 1991, U: this.sward.U }); this.group.add(this.herds.group); this.again(renderer); }
  again(renderer) { const g = this.grove; if (this.up) g.again(renderer); else g.load(renderer); this.up = true; const U = this.sward.U; U.uShade.value = g.shade.texture; U.uShadeBox.value = g.shadeBox; if (this.herds.sets) this.herds.again(renderer); else this.herds.load(renderer); this.r = renderer; }
  /** sun: the light itself. sight: 1 in clear air. */
  update(cam, s, dt, gust, at, shade, sight, more) {
    this.sward.group.visible = true; this.sward.U.uLush.value = 0.92 * smooth(0.12, 1, this.w.lush || 0); this.sward.update(cam, dt, { gust, sun: more.sun, high: more.high }); this.grove.update(this.r, cam, dt, { gust, sun: more.sun, box: shade }); this.rocks.update(cam, more.high); this.herds.update(this.r, cam, dt, { gust, sun: more.sun, box: shade, high: more.high, ...more.wild });
  }
  /** Before the surroundings are photographed for the reflections. */
  around() { this.sward.group.visible = false; }      // its blades were laid out for the last camera
  /** How hard the wind blows left of the ear, at it and right of it. */
  puffs(ear) { return [-25, 0, 25].map((a) => this.sward.blows(ear.x + ear.rx * a, ear.z + ear.rz * a)); }
}
void noise; void ND; void DS;
