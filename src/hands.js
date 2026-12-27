/* The driver's hands on the wheel. The keys (or the stick) only say left or right; how far he turns it is up to him. Standing still or crawling he uses all the lock there is. On the move the wheel pushes back as soon as the front tyres start to slide sideways, and he goes no further than that:
 * more lock would only plough, or throw her over. If her tail comes round he follows with the wheel, and if he feels the inside wheels go light he lets it run back, as anybody does. Apart from three.js and the page, so that tools/ can drive with the same hands. */
import { clamp, lerp, smooth } from './world.js';
const MOST = 0.13;                                                          // rad: how far across their own way the front tyres still bite, about seven degrees (ASSUMED)
/** want: -1 (right) to 1 (left). Returns how much of the lock she gets. */
export function hands(want, T, dt) {
  const aim = T.w.span ? waved(T) : null; if (aim !== null) want = lerp(aim, want, smooth(0.5, 0.9, Math.abs(want)));
  const S = T.S, b = T.toBody(T.v), v = b[2]; if (T.track || v < 1) { T.light = 0; return want * lerp(1, 0.45, smooth(4, 14, Math.abs(v))); }
  const W = T.wheel, l = W[0].N + W[2].N, r = W[1].N + W[3].N, light = l + r > 4000 ? 1 - smooth(0.03, 0.17, (want > 0 ? l : r) / (l + r)) : 0; T.light = (T.light || 0) + (light - (T.light || 0)) * (1 - Math.exp(-dt * 5));      // it takes him a moment to feel it
  const load = (W[0].N + W[1].N) / ((S.mass + 2 * S.axleMass) * 4.9), fly = 1 - smooth(0.25, 0.75, load); T.fly = (T.fly || 0) + (fly - (T.fly || 0)) * (1 - Math.exp(-dt * 8));      // the front wheels hardly touch, over a crest or a hump: he points them where she is going, or they would throw her round when they come down
  const way = Math.atan2(b[0] + S.zF * T.om[1], v), most = lerp(S.steer * 2, MOST * (1 - 0.3 * T.light) * (1 - 0.8 * T.fly), smooth(2, 6.5, v));      // way: where the front axle is going, seen from the truck
  return clamp(clamp(want * S.steer, way - most, way + most) / S.steer, -1, 1);
}
/** On to the bare logs over the cut his co-driver waves him in: at a crawl, and if she stands more or less straight in front of them, he keeps her wheels in the two grooves by himself. Whoever pulls the wheel hard the other way gets his way. How far to steer, or null: nobody waves. */
function waved(T) {
  const b = T.w.span, q = T.w.locate(T.p[0], T.p[2], Q), v = T.speed; if (Math.abs(q.s - b.s) > 1.6 || T.p[1] < b.y0 || Math.abs(v) > 4.2) return null; const f = [T.R[2], T.R[8]], a = T.w.at(q.s, 0), m = f[0] * a.tz - f[1] * a.tx > 0 ? 1 : -1, to = m * (v < -0.2 ? -1 : 1) > 0 ? b.s0 : b.s1, near = (to - q.d) * (to === b.s0 ? 1 : -1); if (near > 9 || near < -(b.s1 - b.s0) - 1) return null;      // near: how far she still is from the end that she comes to
  const e = T.w.at(b.s, q.d + m * (v < -0.2 ? -4.2 : 4.6)), p = T.toBody([e.x - T.p[0], 0, e.z - T.p[2]]), d = p[0] ** 2 + p[2] ** 2; return Math.abs(p[0] / p[2]) > 0.45 ? null : clamp(Math.atan2(2 * T.S.wheelbase * p[0], d) * (v < -0.2 ? -1 : 1) / T.S.steer * 1.2, -1, 1);
}
const Q = {};
