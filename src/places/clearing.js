/* Where the Lost World Camp of Sabah stands, as data: a landing on the right of the trail, behind the line, pushed level by those who cut the road, where nothing grows any more. What stands on it is in camp.js.
 * Pure arithmetic, no three.js, because the threads that work out the land need it as well. s: metres along the trail, d: to the left of it. All of it ASSUMED. */
import { noise } from '../noise.js';
const { hypot } = Math, smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Its middle, half as long, half as wide. from: the metre behind which there may be anything of it at all. */
export const CAMP = { s: 1336.4, d: -11, a: 9.8, b: 6.9, from: 1325 };
/** How many metres inside of it a place is; outside less than nothing. Its edge is not drawn with a ruler. */
export const within = (s, d) => (1 - (Math.abs((s - CAMP.s) / CAMP.a) ** 3 + Math.abs((d - CAMP.d) / CAMP.b) ** 3) ** (1 / 3)) * CAMP.b + 0.5 * noise(s * 0.45, d * 0.45);
/** The same for the way in, between the banner and the fire: two trucks and a dozen boots have been over the verge there. */
const way = (s, d) => (1 - hypot((s - 1330.5) / 6.2, (d + 5.2) / 3)) * 3 + 0.4 * noise(s * 0.6, d * 0.6);
/** The ground there: as high as the road beside it, and falling a little away from it, so that rain runs off. y: how high it was, road: how high the trail lies at that metre. */
export const level = (s, d, y, road) => { const k = Math.max(smooth(-1.6, 0.5, within(s, d)), smooth(-0.3, 1.2, way(s, d))); return k ? y + (road + 0.14 + 0.03 * (d + 4) - y) * k : y; };
/** Takes away what jungle.js has sown there: plants with their pictures, thickets, tree ferns, boughs and branches. No trunk stands on it. Of the grass some tufts are left along the edge, and a few that were trodden small. */
export function clear(J) {
  const q = {}, at = (x, z) => { J.w.locate(x, z, q); return q.far ? -99 : Math.max(within(q.s, q.d), way(q.s, q.d)); }, fern = (t) => t.tf && at(t.x, t.z) > -0.6, rows = J.rows.slice(Math.floor(CAMP.from / 10) - 1, Math.floor((CAMP.s + CAMP.a) / 10) + 2);
  J.trees = J.trees.filter((t) => t.s < CAMP.from - 10 || !fern(t)); J.ferns = J.ferns.map((L) => L?.filter((t) => t.s < CAMP.from - 10 || !fern(t)));
  for (const r of rows) {
    r.plants = r.plants.filter((p) => at(p.x, p.z) < -0.4); r.cards = r.cards.filter((c) => (c.of ? !fern(c.of) : at(c[0], c[2]) < (c[7] ? -0.4 : -1.9)));      // c[7]: the picture of a plant that stands there; the others are thickets, some seven metres wide
    r.fixed = r.fixed.filter((k) => { if (k.of) return true; const m = at(k[0], k[2]); if (k[7] < 1) return m < -0.9; if (m < 0) return true; const e = 0.5 + 0.5 * noise(k[0] * 3.1, k[2] * 3.1); if (e < 0.35 + 0.5 * Math.min(1, m / 1.6)) return false; k[3] *= 0.45; return true; });      // k[7]: 1 for a tuft of grass
  }
}
