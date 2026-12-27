/* What only the ear of 1994 gets; the rest is in hear.js. Up on the pass, and over the bowl, it always blows; and where the brook runs under black ice one can hear it, before the ice gives way. One call a picture, from listen() in main.js. */
import { from } from './hear.js'; import { place, PASS } from './andes.js'; import { axis, THIN } from './descent.js'; import { smooth, DS, DD, ND } from './world.js';
const TOP = place(PASS), me = { t: 9, at: null }, { hypot, max, round } = Math;
/** p: what hear() has said. T: the truck, W: the land. holes: where the ice has broken, [{ x, z, r }] */
export function above(p, ear, T, W, holes, dt) {
  const s = ear.x, d = -ear.z, wind = max(smooth(85, 45, hypot(s - TOP.s, d - TOP.d)), smooth(1090, 1130, s) * smooth(1330, 1285, s)); if (wind > 0) p.gust = max(p.gust, 0.6 * wind);
  const foot = ear.foot, a = foot ? s : T.p[0] + 1.6 * T.R[2], b = foot ? d : -(T.p[2] + 1.6 * T.R[8]); if (a < THIN.s0 - 14 || a > THIN.s1 + 14 || s > THIN.s1 + 40) return p; let g = 0, q = me.at;      // the nearest square of black ice to her front wheels, or to whoever walks, looked for five times a second: loudest from a metre off, nothing from 12 m on
  if ((me.t += dt) > 0.2) { me.t = 0; q = me.at = null; let far = 12; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { const x = a + 0.85 * i, y = b + 0.85 * j, k = round(x / DS) * ND + round(y / DD + (ND - 1) / 2), e = hypot(x - a, y - b); if (e < far && W.black[k] > 110) { far = e; q = me.at = [x, axis(x) - 0.2, -y]; } } }
  if (q) g = 0.24 * smooth(12, 1.5, hypot(q[0] - a, q[2] + b)); for (const h of holes || []) { const e = hypot(h.x - a, h.z + b); if (e < 16) { const v = 0.34 / (1 + (e / 4) ** 2); if (v > g) { g = v; q = [h.x, axis(h.x) - 0.2, h.z]; } } }
  if (q && g > 0) p.river = { g, pan: from(ear, q).pan }; return p;
}
