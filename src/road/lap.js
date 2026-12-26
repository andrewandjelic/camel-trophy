/* 14, The last lap: the way along the lake to the banner, against the clock. There is no other: the lagoon, the bay and the rocks lie between. Round the reeds, over the trunks, through the outlet of the lagoon, past the village, up the dune, along the open lake and round the point. The land is in shore.js, the water in water.js.
 * It can be driven as often as one likes, the best time counts: behind its last flags [R] takes her back to the first ones for nothing (twice() in trials.js). Under the banner, some metres further on, the day is over. */
import { pond } from './shore.js';
export const CALLS = [[1334, 'Slowly round the bend, left past the reeds.'], [1394, 'Palm trunks. Straight over them.'], [1427, 'One more trunk, then water. Hold her straight.'], [1484, 'Past the boats, and keep the run.'], [1548, 'Soft sand up to the top. Keep the run, or stop and press [U].', 3.6], [1594, 'Do not lift now.', 1.6], [1612, 'Slowly over the top, then right, along the lake.'], [1704, 'Slowly round the point, to the right. Mind the stones.'], [1750, 'There it is!']];      // at which metre your co-driver says what, and for how many seconds, if not 2.8
export default {
  id: 'lap', name: 'The last lap', par: 64, star: 45, points: (t) => 100 - 2 * Math.max(0, t.t - 45) - t.pen, wide: 20, far: 48, again: 1303, legs: [['west', 1318, 1770]],      // par: for the clock of the day only (day.js), the points go by the star
  brief: 'Once round the bay to the banner, against the clock. 0:45 is a star, every second more costs two points. As often as you like: the best time counts. Watch for trunks, water and soft sand.',
  hint: 'If the sand holds her: [U] lets the tyres down. Or [B] for the ladders.',
  reset() { this.next = 0; this.mud = false; },
  step(dt, u, v, { S, say, truck: { p } }) { if (!this.mud && p[0] < 1545 && pond(p[0], -p[2]) > 1) { this.mud = true; say('Mud and reeds, and deep water behind them. Back out, and go round.', 4); } if (S.task?.stage !== this) return; for (; this.next < CALLS.length && u > CALLS[this.next][0]; this.next++) { const [at, text, secs = 2.8] = CALLS[this.next]; if (u < at + 9) say(text, secs); } },
};
