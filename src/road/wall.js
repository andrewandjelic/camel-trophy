/* 14, The wall: three steep pitches with benches between them, 26 m up, and eight ledges of rock across them (LEDGES in plan.js). Slow is strong; the sixth is as high as her bonnet, and nobody gets up there without the cable (HIGH in slow91.js). Your co-driver counts the ledges: in the rain the first ones hardly show. Still to come (package E): its stone, its shape, the ground beside it. */
import { LEDGES } from './plan.js'; import { HIGH } from '../slow91.js';
const BESIDE = 4.8, SAY = ['One of eight.', 'Two of eight. Level ground now.', 'Three of eight.', 'Four of eight.', 'Five of eight. The next one, after this bench, is too high for her: stop before it.', 'Six of eight, and that was the high one. [Q] brings the cable in.', 'Seven of eight.', 'All eight. You are up.'];      // BESIDE: m from the middle of the way: further out a ledge has been driven round
export default {
  id: 'wall', name: 'The wall', par: 200, star: 130, far: 70, again: [674, 724, 780], legs: [['west', 678, 842]],
  brief: 'Eight ledges of rock, up at a walk, low range and diff lock ([K]). The sixth is too high for any truck: there the cable has to help. Going round one costs ten points, round that one thirty.',
  tank: 'Eight ledges of rock. Slowly, and square on to every one of them. The sixth is too high for your belts as well: there the cable has to help. Going round one costs ten points, round that one thirty.',
  hint: 'If she hangs on a ledge: back a metre and at it again, or [B] for the ladders, or [Q] for a cable to a tree.',
  reset() { this.next = 0; },
  /** A ledge counts once her rear wheels are over it as well, 1.6 m behind her middle; set down below it, she has it before her again. */
  step(dt, u, v, { S, world, say }) { if (S.task?.stage !== this) return; const at = (k) => world.lines.west.foot + LEDGES[k][0]; while (this.next > 0 && u < at(this.next - 1) - 3) this.next--; while (this.next < LEDGES.length && u > at(this.next) + 1.7) { const k = this.next++; if (u > at(k) + 4) continue; if (Math.abs(v) > BESIDE) { const high = LEDGES[k][0] === HIGH.at; S.task.pen += high ? 30 : 10; say(`You went round ${high ? 'the high one. Thirty' : 'that ledge. Ten'} points.`, 3); } else say(SAY[k], 3); } },
};
