/* How the animals of 1991 find their way: round trees, bushes, rocks and trucks, not down a bank, not into water, not off the land. The herds (herd.js) and the rhino (warden.js) ask here before every step. Pure arithmetic, no three.js: tools/test_herd.mjs lets all of them live for hours in Node.
 * Two things are in an animal's way. Posts are round: { x, z, r: how thick it is where a zebra's body would meet it, g: the same for a giraffe, w: the crown she keeps her neck out of }. And the ground itself: where it is steeper than STEEP, or where ground(x, z) says that nobody sets foot there. That is worked out once for every square metre, when somebody first comes near.
 *
 *   const W = new Roam({ posts, ground, height, box: [x0, z0, x1, z1] });
 *   W.at(x, z)      // the posts round a place, ready to be handed to the others: L
 *   W.way(o, to, need, m, L, g, cars)      // somebody at o.x, o.z wants to go in the direction `to` (radians, as yaw in herd.js: 0 is +x, turning left): which way he really goes, so that he gets `need` metres far. m: how much room he takes to either side. W.far: how far he gets that way
 *   W.out(o, m, L, g)      // whoever has got into a post is put beside it
 *   W.stands(x, z, m, L, g, e)      // whether there is room to stand and turn: no post nearer than m, and firm ground out to e */
const SQ = 8, REACH = 11, STEP = 0.9, FAN = 0.27, STEEP = 0.42, NONE = [], cos = Math.cos, sin = Math.sin, abs = Math.abs, turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));      // SQ: metres to a square of the list of posts, REACH: how far round it that list goes. FAN: radians from one direction that is tried to the next. STEEP: from one corner of a square metre to the next, so no step can hide in it; whoever climbs better sets steep before anybody asks
/** How thick the wood of a tree is as high up as a zebra's back (1.6 m), and as a giraffe's (3 m), how low its leaves hang and how far out, and its wood as high as her head, all for one as large as acacia.js draws it. Measured on its shapes there: umbrella thorns with one stem, with four from the ground up, tall ones, shrubs, palms, candelabra trees. */
const WOOD = [[0.55, 1.4, 5.1, 7.0, 2.7], [1.15, 2.4, 3.6, 5.7, 5.4], [0.45, 0.65, 6.1, 5.6, 1.3], [2.2, 2.2, 2.1, 3.7, 3.7], [0.32, 0.30, 9.7, 2.4, 0.35], [1.3, 3.1, 1.0, 3.2, 3.2]], NECK = 4.9;      // NECK: how high a giraffe carries her horns, m
/** A tree or shrub of acacia.js as a post. Over a low shrub a giraffe walks if it has to, but it does not stop in it. */
export const tree = (t) => { const [low, high, leaves, wide, top] = WOOD[t.kind], s = t.s, low3 = t.kind === 3 && t.h < 1.3; return { x: t.x, z: t.z, r: low * s, g: low3 ? 0 : high * s, w: low3 ? 0.55 * wide * s : t.kind !== 3 && leaves * s > NECK ? top * s : 0.92 * wide * s, tree: t.kind < 3 ? 1 : 0, bush: t.kind === 3, h: t.h }; };

export class Roam {
  /** Without height every ground is firm: only the posts count then. */
  constructor({ posts = [], ground = () => false, height = null, box }) {
    const [x0, z0, x1, z1] = this.box = box; this.ground = ground; this.height = height; this.nx = Math.ceil((x1 - x0) / SQ); this.nz = Math.ceil((z1 - z0) / SQ); this.lists = new Array(this.nx * this.nz); this.raw = new Map(); this.steep = STEEP; this.wide = Math.ceil(x1 - x0); this.long = Math.ceil(z1 - z0); this.far = 0; if (height) { this.map = new Uint8Array(this.wide * this.long); this.high = new Float32Array((this.wide + 1) * (this.long + 1)).fill(NaN); } else this.firm = () => true; for (const p of posts) this.add(p);
  }
  add(p) { const i = Math.floor((p.x - this.box[0]) / SQ), j = Math.floor((p.z - this.box[1]) / SQ), k = i * 4096 + j, L = this.raw.get(k); p.g ??= p.r; p.w ??= p.g; if (L) L.push(p); else this.raw.set(k, [p]); }
  /** All posts that may matter to somebody in that square. The list is made once. */
  at(x, z) {
    const i = Math.floor((x - this.box[0]) / SQ), j = Math.floor((z - this.box[1]) / SQ); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return NONE; const k = i * this.nz + j; let L = this.lists[k]; if (L) return L; L = []; const a = this.box[0] + i * SQ, b = this.box[1] + j * SQ;
    for (let u = i - 3; u <= i + 3; u++) for (let v = j - 3; v <= j + 3; v++) for (const p of this.raw.get(u * 4096 + v) || NONE) { const dx = Math.max(a - p.x, p.x - a - SQ, 0), dz = Math.max(b - p.z, p.z - b - SQ, 0); if (Math.hypot(dx, dz) < REACH + Math.max(p.r, p.w)) L.push(p); } return (this.lists[k] = L.length ? L : NONE);
  }
  /** Whether one may set foot there: worked out once for every square metre. */
  firm(x, z) { const i = Math.floor(x - this.box[0]), j = Math.floor(z - this.box[1]); if (i < 0 || j < 0 || i >= this.wide || j >= this.long) return false; return (this.map[i * this.long + j] || this.judge(i, j)) === 1; }
  judge(i, j) { const n = this.long + 1, H = this.high, x = this.box[0] + i, z = this.box[1] + j, at = (u, v) => { const k = (i + u) * n + j + v, y = H[k]; return y === y ? y : (H[k] = this.height(x + u, z + v)); }; let bad = this.ground(x + 0.5, z + 0.5); if (!bad) { const a = at(0, 0), b = at(1, 0), c = at(0, 1), d = at(1, 1); bad = Math.hypot(Math.max(abs(b - a), abs(d - c)), Math.max(abs(c - a), abs(d - b))) > this.steep; } return (this.map[i * this.long + j] = bad ? 2 : 1); }
  /** How far one gets from x, z in the direction c, s, at most `far` metres, before a post, a truck or bad ground is in the way. g: 0 for everybody, 1 for a giraffe, 2 for one that minds its neck as well. */
  run(x, z, c, s, far, m, L, g, cars) {
    let best = far; for (let i = 0; i < L.length; i++) { const p = L[i], r = g ? (g > 1 ? p.w : p.g) : p.r; if (!r) continue; const dx = p.x - x, dz = p.z - z, f = dx * c + dz * s, R = r + m; if (f <= 0 || f > best + R) continue; const o = dx * s - dz * c, q = R * R - o * o; if (q > 0) { const e = f - Math.sqrt(q); if (e < best) best = e; } }
    if (cars) for (let i = 0; i < cars.length; i++) { const p = cars[i], dx = p.x - x, dz = p.z - z, f = dx * c + dz * s, R = p.room; if (f <= 0 || f > best + R) continue; const o = dx * s - dz * c, q = R * R - o * o; if (q > 0) { const e = f - Math.sqrt(q); if (e < best) best = e; } }
    if (best <= 0) return 0; for (let t = STEP / 2; t < best + 0.6; t += STEP) if (!this.firm(x + c * t, z + s * t)) return Math.max(0, Math.min(best, t - 0.6)); return best;      // no square metre is stepped over
  }
  /** The way that is free and leads least away from where he wants to go. o.side: on which side he goes round things; he keeps to it until he is past (o.round), or he would stand before every tree and turn to and fro. */
  way(o, to, need, m, L, g = 0, cars = null) {
    const { x, z } = o; let r = this.run(x, z, cos(to), -sin(to), need, m, L, g, cars); if (r >= need) { this.far = r; return to; }
    let cost = 1e9, b = to, far = 0; for (let k = 1; k < 13; k++) { const e = k * FAN; if (e > cost) break; for (let q = 1; q > -2; q -= 2) { const a = to + q * o.side * e, c = e + (q < 0 && o.round > 0 ? 1.1 : 0) + (q < 0 ? 0.02 : 0); if (c > cost) continue; r = this.run(x, z, cos(a), -sin(a), need, m, L, g, cars); const d = c + 3.4 * (1 - r / need); if (d < cost) { cost = d; b = a; far = r; } } }
    if (far >= need) { let a = b - Math.sign(b - to) * FAN; for (let k = 0; k < 2; k++) { const e = (a + b) / 2; if (this.run(x, z, cos(e), -sin(e), need, m, L, g, cars) >= need) b = e; else a = e; } }      // so close past it as there is room
    if (b !== to && far > 0) { const q = Math.sign(b - to) || 1; if (q !== o.side) o.side = q; o.round = 0.9; } this.far = far; return b;
  }
  /** The direction in which one gets furthest: for whoever is caught. not: a direction that has not helped. */
  open(o, not, need, m, L, g = 0, cars = null) { let best = -1e9, b = not + Math.PI; for (let k = 0; k < 16; k++) { const a = not + Math.PI + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 0.3927, r = this.run(o.x, o.z, cos(a), -sin(a), need, m, L, g, cars), s = r - 0.25 * need * cos(a - not); if (s > best) { best = s; b = a; this.far = r; } } return turn(b); }
  /** Whoever stands where nobody can (a truck has pushed him down the bank): the direction of the nearest firm ground, or as near to `to` as may be. */
  land(x, z, to) { let best = 1e9, b = to; for (let k = 0; k < 16; k++) { const a = k * 0.3927, c = cos(a), s = -sin(a); for (let r = 1; r < 12; r++) if (this.firm(x + c * r, z + s * r)) { const e = r + 0.6 * abs(turn(a - to)); if (e < best) { best = e; b = a; } break; } } return b; }
  /** Whoever has got into a post stands beside it now. Returns how far he was moved. */
  out(o, m, L, g = 0) { let far = 0; for (let i = 0; i < L.length; i++) { const p = L[i], r = g ? p.g : p.r; if (!r) continue; const x = o.x - p.x, z = o.z - p.z, R = r + m; if (abs(x) >= R || abs(z) >= R) continue; const d = Math.hypot(x, z); if (d < R) { const k = d > 1e-3 ? R / d : 0; far += R - d; if (k) { o.x = p.x + x * k; o.z = p.z + z * k; } else o.x = p.x + R; } } return far; }
  /** Whether somebody has room to stand and turn there. */
  stands(x, z, m, L, g = 0, e = 0) { for (let i = 0; i < L.length; i++) { const p = L[i], r = g ? (g > 1 ? p.w : p.g) : p.r; if (r && Math.hypot(p.x - x, p.z - z) < r + m) return false; } return this.firm(x, z) && (!e || (this.firm(x + e, z) && this.firm(x - e, z) && this.firm(x, z + e) && this.firm(x, z - e))); }
}
