/* Where one is meant to jump. The owner on 29 December 2026, after a friend of his had tried it: "some areas that should be allowed to jump and have no problems so that's the intention but then there should be consequences other areas". Until then a hand held every truck level in the air and upright on landing from the bowl to the cleft of 1994, whatever edge of the zigzag she had flown off.
 * Now somebody has built a jump, or the wind has, and there she is helped (flies() in steady.js): the lip of the bowl and the last dune of 1994, the table and the whoops of the log yard, the heap and the bank of the palm flat of 1991. Everywhere else she turns over in the air as she has left the ground, and comes down as she may.
 *   const jumps = places(world)      // once the land is there
 *   jumps(truck)      // asked at the moment the last wheel leaves the ground. NONE: nobody helps. NOSE: her nose stays where she is flying to, and she is kept upright. UP: only upright, the nose is free: the level crossings of the race over the salt, which are no jumps, but it is a race. OWN: the dune has hands of its own (coast.js) */
import { PLAIN, ANDES, TRIAL, clamp } from './world.js'; import { JUMPS, WHOOPS } from './yard.js'; import { BANK, HEAP } from './savannah.js'; import { LIP } from './descent.js'; import { here } from './coast.js'; import { rails } from './track94.js';
export const NONE = 0, UP = 1, NOSE = 2, OWN = 3;
export function places(W) {
  if (ANDES) return (T) => { const s = T.p[0], d = -T.p[2]; return here(s) ? OWN : s > LIP - 14 && s < LIP + 5 && Math.abs(d) < 80 ? NOSE : s < 600 && rails(s, d) < 7 ? UP : NONE; };
  const L = [], add = (line, u, r) => { const i = clamp(Math.round(u / line.step), 0, line.n); const p = W.at(line.S[i], line.D[i]); L.push([p.x, p.z, r * r]); }, { race, task } = W.lines || {};      // [x, z, how far round it, squared]: in Borneo the land is laid along the trail, and s is not x
  if (TRIAL && race) { for (const q of JUMPS) { add(race, q.at + q.up, 10); add(race, q.at + q.up + q.flat, 8); } for (const q of WHOOPS) for (let i = 0; i <= q.n; i++) add(race, q.from + i * q.gap, 7); }
  if (PLAIN && task) { add(task, BANK.u, 8); add(task, BANK.u + BANK.flat, 7); add(task, HEAP.u, 5); }
  return (T) => { for (const [x, z, r] of L) if ((T.p[0] - x) ** 2 + (T.p[2] - z) ** 2 < r) return NOSE; return NONE; };
}
