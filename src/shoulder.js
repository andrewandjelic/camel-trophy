/* What stands, hangs and lies along the wide places of the trail of 1993 (jam.js), and round its obstacles, where people stand and look on (waits.js, people).
 * The forest has been sown as if the trail were as narrow there as it always was, every tree and every tuft with its old dice. Only then does it step back here: whatever grows beside a wide place moves away from the road by as much as the road is wider, the further off the less, and nothing else in the whole forest moves by a hair (tools/test_jam.mjs, trees). What grew on the old verge is churned mud now; on the new one it is sown afresh, with dice of its own.
 * No drawing call more: all of it goes into the lists of the forest (jungle.js), of the clods (ground.js) and of what lies about (litter/where.js). s: metres along the trail, d: to the left of it. */
import { noise } from './noise.js'; import { rng, clamp, lerp, smooth, DS, DD, ND } from './world.js'; import { WAITS } from './waits.js'; import { jam, foot, bridgehead } from './jam.js';
const { abs, min, max, floor, ceil, sin, cos, atan, atan2, hypot, sign, round } = Math, WIDE = WAITS.sabah.filter((q) => q.add), HERE = (s, m = 0) => WIDE.some((q) => s > q.wide[0] - m && s < q.wide[1] + m);
/** A turn as fringe() in jungle.js makes it: first about the upright axis, then forwards, then about itself. */
const turned = (pitch, yaw, roll) => { const a = sin(pitch / 2), b = cos(pitch / 2), c = sin(yaw / 2), d = cos(yaw / 2), e = sin(roll / 2), f = cos(roll / 2); return [a * d * f + b * c * e, b * c * f - a * d * e, b * d * e - a * c * f, b * d * f + a * c * e]; };
export const cleared = () => false;

/** The forest steps back. J: the Jungle, after everything has been sown and before it is built. */
export function shoulder(J) {
  const w = J.w, q = {}, any = (k) => (R() - 0.5) * k, R = rng(4812), pick = (a) => a[floor(R() * a.length)], H = (x, z) => w.height(x, z), rows = new Set(); for (const p of WIDE) if (p.add) for (let i = floor(p.wide[0] / 10); i * 10 < p.wide[1]; i++) rows.add(i);
  /** Where something that stood at x, z stands now: [x, z, how much higher], or null if it stays. */
  const back = (x, z) => { w.locate(x, z, q); const a = abs(q.d), j = q.far || a > 19 ? 0 : jam(q.s) * (1 - smooth(8, 19, a)); if (!j) return null; const p = w.at(q.s, q.d + sign(q.d) * j); return [p.x, p.z, H(p.x, p.z) - H(x, z)]; };
  const gone = new Map(); for (const t of J.trees) if (HERE(t.s) && abs(t.d) < 19) { const b = back(t.x, t.z); if (!b) continue; gone.set(t, [b[0] - t.x, b[2], b[1] - t.z]); t.x = b[0]; t.y += b[2]; t.z = b[1]; w.locate(t.x, t.z, q); t.d = q.d; } for (const t of w.trunks) if (gone.has(t.tree)) { t.x = t.tree.x; t.z = t.tree.z; t.d = t.tree.d; }
  const with_ = (k) => { const m = gone.get(k.of); if (m) { k[0] += m[0]; k[1] += m[1]; k[2] += m[2]; } };
  for (const i of new Set([...rows].flatMap((i) => [i - 1, i, i + 1]))) {
    const r = J.rows[i]; if (!r) continue; for (const p of r.plants) { const b = back(p.x, p.z); if (b) { p.x = b[0]; p.z = b[1]; p.y += b[2]; } }
    for (const c of r.cards) { if (c.of) { with_(c); continue; } const b = back(c[0], c[2]); if (b) { c[0] = b[0]; c[1] += b[2]; c[2] = b[1]; } }
    r.fixed = r.fixed.filter((k) => { if (k.of) { with_(k); return true; } if (k[7] === 1) { w.locate(k[0], k[2], q); return q.far || !(jam(q.s) > 0.05); } const b = back(k[0], k[2]); if (b) { k[0] = b[0]; k[1] += b[2]; k[2] = b[1]; } return true; });      // k[7]: 1 for a tuft of grass
  }
  // the new verge: grass and low leaves from the crest of the torn bank backwards, and ferns that hang over it
  const fix = (i, x, y, z, sc, pic, shade, far, up, yaw, pitch, roll) => J.rows[i].fixed.push([x, y, z, sc, pic, shade, far, up, ...turned(pitch, yaw, roll)]);
  for (const i of rows) for (const e of [1, -1]) {
    for (let k = 0; k < 215; k++) {
      const s = i * 10 + R() * 10, t = lerp(-0.1, 5.0, R() ** 0.75), a = R(), b = R(), c = R(), yaw = R() * 6.28, far = 24 + 40 * R(); if (jam(s) <= 0.05 || (abs(s - 585) < 3.2 && e > 0 && t < 2)) continue; const d = e * (foot(s, e) + t), thick = smooth(0.5, 2.3, t + 0.9 * noise(s / 1.9, 70 + 9 * e)); if (a > lerp(0.05, 0.95, thick)) continue;
      const p = w.at(s, d), y = H(p.x, p.z) - 0.04, gx = (H(p.x + 0.3, p.z) - H(p.x - 0.3, p.z)) / 0.6, gz = (H(p.x, p.z + 0.3) - H(p.x, p.z - 0.3)) / 0.6, sc = lerp(0.45, 1, smooth(0.6, 2.6, t)) * (0.7 + 0.6 * b), pic = c < 0.2 ? pick(J.creep) : pick(J.tuft), shade = 0.6 + 0.3 * R(), pitch = any(0.3); for (const u of [yaw, yaw + 1.4]) fix(i, p.x, y, p.z, sc, pic, shade, far, 1, u, pitch, atan(gx * cos(u) - gz * sin(u)));
    }
  }
  delete w.was; void DS; void DD; void ND; void clamp; void min; void max; void ceil; void atan2; void hypot; void round; void bridgehead;
}
