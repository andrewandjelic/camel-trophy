/* 12, The wall: three steep pitches with benches between them, 26 m up, and eight ledges of rock across them (LEDGES in plan.js). Slow is strong. Your co-driver counts the ledges: in the rain the first ones hardly show. Still to come (package E): its stone, its shape, the ground beside it. */
import { LEDGES } from './plan.js';
const BESIDE = 4.8, COUNT = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'All'], AFTER = { 1: ' Level ground now.', 4: ' One more pitch after this bench.', 7: ' You are up.' };      // BESIDE: m from the middle of the way: further out a ledge has been driven round. AFTER: what else is said behind that one
export default {
  id: 'wall', name: 'The wall', par: 120, star: 75, far: 70, again: [674, 724, 780], legs: [['west', 678, 842]],
  brief: 'Eight ledges of rock, one above the other, and ten points for each one you drive round. Stop at the foot for low range and the diff lock ([K]), and then go up at a walk.',
  tank: 'Eight ledges of rock, one above the other, and ten points for each one you drive round. Slowly, and square on to every one of them.',
  hint: 'If she hangs on a ledge: back a metre and at it again, or [B] for the ladders, or [Q] for a cable to a tree.',
  reset() { this.next = 0; },
  /** A ledge counts once her rear wheels are over it as well, 1.6 m behind her middle; set down below it, she has it before her again. */
  step(dt, u, v, { S, world, say }) { if (S.task?.stage !== this) return; const at = (k) => world.lines.west.foot + LEDGES[k][0]; while (this.next > 0 && u < at(this.next - 1) - 3) this.next--; while (this.next < LEDGES.length && u > at(this.next) + 1.7) { const k = this.next++; if (u > at(k) + 4) continue; if (Math.abs(v) > BESIDE) { S.task.pen += 10; say('You went round that ledge. Ten points.', 3); } else say(`${COUNT[k]} of eight.${AFTER[k] || ''}`, 3); } },
};
