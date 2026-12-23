/* The driver's hands on the wheel. The keys (or the stick) only say left or right; how far he turns it is up to him. Standing still or crawling he uses all the lock there is. On the move the wheel pushes back as soon as the front tyres start to slide sideways, and he goes no further than that:
 * more lock would only plough, or throw her over. If her tail comes round he follows with the wheel, and if he feels the inside wheels go light he lets it run back, as anybody does. Apart from three.js and the page, so that tools/ can drive with the same hands. */
import { clamp, lerp, smooth } from './world.js';
const MOST = 0.17;                                                          // rad: how far across their own way the front tyres still bite, about ten degrees (ASSUMED)
/** want: -1 (right) to 1 (left). Returns how much of the lock she gets. */
export function hands(want, T, dt) {
  const S = T.S, b = T.toBody(T.v), v = b[2]; if (T.track || v < 1) { T.light = 0; return want * lerp(1, 0.45, smooth(4, 14, Math.abs(v))); }
  const W = T.wheel, l = W[0].N + W[2].N, r = W[1].N + W[3].N, light = l + r > 4000 ? 1 - smooth(0.03, 0.17, (want > 0 ? l : r) / (l + r)) : 0; T.light = (T.light || 0) + (light - (T.light || 0)) * (1 - Math.exp(-dt * 9));      // it takes him a moment to feel it
  const way = Math.atan2(b[0] + S.zF * T.om[1], v), most = lerp(S.steer * 2, MOST * (1 - T.light), smooth(2, 6.5, v));      // way: where the front axle is going, seen from the truck
  return clamp(clamp(want * S.steer, way - most, way + most) / S.steer, -1, 1);
}
