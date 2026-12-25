/* 12, The wall: three steep pitches with benches between them, 26 m up, and eight ledges of rock across them (LEDGES in plan.js). Slow is strong. Still to come (package E): its stone, its shape, the ground beside it. */
import { LEDGES } from './plan.js';
const BESIDE = 4.8;      // m from the middle of the way: further out a ledge has been driven round
export default {
  id: 'wall', name: 'The wall', par: 150, star: 95, again: [668, 724, 780], legs: [['west', 678, 842]],
  brief: 'Eight ledges of rock, one above the other. Stop at the foot: [L] for low range, [K] for the diff lock. Then up at a walk, wheel by wheel. Slow is strong, and whoever takes a run at it lies on the roof. Whoever drives round a ledge pays ten points.',
  tank: 'Eight ledges of rock, one above the other. Slowly, and square on to every one of them. Whoever drives round a ledge pays ten points.',
  hint: 'If she hangs on a ledge: back a metre and at it again, or [B] for the ladders, or [Q] for a cable to a tree.',
  reset() { this.next = 0; },
  step(dt, u, v, { S, world, say }) { if (S.task?.stage !== this) return; const f = world.lines.west.foot; while (this.next < LEDGES.length && u > f + LEDGES[this.next][0] + 0.5) { if (u < f + LEDGES[this.next][0] + 3 && Math.abs(v) > BESIDE) { S.task.pen += 10; say('You went round that ledge. Ten points.', 3); } this.next++; } },
};
