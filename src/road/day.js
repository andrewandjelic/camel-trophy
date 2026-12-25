/* The hour and the sky of the long stage: on the road they belong to the place, as on the trail in Malaysia. They only ever run forward, and never faster than the clock of the free roam does, so no shadow jumps. One single day so far; the night in the tall grass comes with trial 10.
 * m: metres from the start of the stage. The road begins at 422. */
import { clamp, lerp } from '../world.js'; import { PACE } from '../hours.js';
export const DAWN = 6 + 25 / 60, NOON = 10.5, ROAD = 422, END = 2234;      // DAWN: when she sets off, NOON: on the plain the clock runs and stops there, END: the banner on the beach
/** [m, hour, how much cloud: 1 is rain]. */
const SKY = [[ROAD, 11.5, 1], [600, 12.0, 1], [648, 12.25, 0], [790, 13.2, 0], [852, 13.8, 0], [1044, 14.5, 0], [1084, 14.7, 0], [1096, 14.8, 1], [1240, 16.4, 1], [1256, 16.7, 0], [1307, 17.05, 0], [1694, 17.5, 0], [END, 17.85, 0]];
/** Hour and cloud for the furthest place she has been to. */
export const skyAt = (m) => { let i = 0; while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((m - a[0]) / (b[0] - a[0]), 0, 1); return { hour: lerp(a[1], b[1], t), cloud: a[2] }; };
/** One step of the clock: m as above, was: the hour it is. Returns { hour, cloud }; cloud is null on the plain, where only the first trial brings rain. */
export function sky(m, was, dt) {
  if (m < ROAD) return { hour: was < NOON ? Math.min(NOON, was + dt * PACE(was)) : was, cloud: null };
  const { hour, cloud } = skyAt(m); return { hour: Math.max(was, Math.min(hour, was + dt * PACE(was))), cloud };
}
