/* 10, the tall grass. One day this is "Eyes on the roof": at night, your co-driver on the rack with a lamp, and one steers for the light (package J). Until then the same road by day, with nothing to go by but your co-driver's calls: from the wheel one does not see over the grass. The grass itself: zone() in plan.js, grass.js. */
import { fine } from '../points.js';
const OFF = 4.2, CALLS = [[434, 'Left, an easy one.'], [461, 'And left again.'], [504, 'Right, and tighter.'], [535, 'Right again.'], [570, 'Straight on now.']];      // OFF: m from the middle where all her wheels are in the grass. CALLS: at which metre what is said, some 18 m before the bend
export default {
  id: 'roof', name: 'The tall grass', par: 24, star: 15.5, far: 60, wide: 30, again: 418, legs: [['west', 430, 588]],
  brief: 'The grass stands higher than her roof, and the road winds through it. Your co-driver calls the bends: listen, and stay on the road, for every time you leave it costs ten points.',
  hint: 'Back up a little, and look for the wheel marks.', then: ['gully', 'a dry gully, slowly down and straight up'],      // or your co-driver would talk over the points: the line about the gully comes 27 m behind the flags (SAY in savannah.js)
  reset() { this.next = 0; this.out = false; },
  step(dt, u, v, { S, call }) { if (S.task?.stage !== this) return; const e = Math.abs(v); if (!this.out && e > OFF) { this.out = true; fine(S.task, 10, 'one trip into the grass', 'trips into the grass'); call(`Off the road. Back to the ${v > 0 ? 'right' : 'left'}.`, 2); } else if (e < 2.4) this.out = false; while (this.next < CALLS.length && u > CALLS[this.next][0]) { const [at, text] = CALLS[this.next++]; if (u < at + 10) call(text, 2.6); } },
};
