/* 13, The red road: three hairpins down to the lake, against a time that has to be met, not beaten. Your co-driver calls every hairpin before it comes, and in it the time. Still to come (package F): banks, whoever stands beside it, lamps. */
import { clamp } from '../world.js';
const TIME = 50, FAST = 35, SLOW = 15, BENDS = [[944, 972, 956], [1069, 1101, 1080], [1190, 1212, 1202]], NAME = ['First', 'Second', 'Third'], AHEAD = 27;      // BENDS: where each hairpin begins, where it ends, where it is tightest. Its radius is 7 to 9 m: at 24 km/h she keeps to the road, at an even 28 she slides wide over the shoulder, and some get stuck there. AHEAD: m before it that it is called, enough to brake from FAST to SLOW, km/h
const from = 885, to = 1272, walk = (u) => { const s = BENDS.reduce((q, [a, b]) => q + clamp(u - a, 0, b - a), 0); return (u - from - s) / FAST + s / SLOW; }, due = (u) => TIME * walk(u) / walk(to);      // due: when she should be at u, if she drives as the card says
export default {
  id: 'red', name: 'The red road', par: TIME, star: TIME, far: 70, again: 868, legs: [['west', 885, 1272]],
  brief: `Three hairpins down to the lake in ${TIME} seconds, no faster and no slower: ${SLOW} km/h round them, ${FAST} in between. Your co-driver calls the time. The first second either way is free, every other one costs five points.`,
  hint: `${SLOW} km/h round the hairpins, ${FAST} between them.`,
  reset() { this.next = 0; },
  step(dt, u, v, { S, call }) {
    const t = S.task; if (t?.stage !== this) return; for (; this.next < 6; this.next++) { const k = this.next >> 1, [a, , c] = BENDS[k], at = this.next % 2 ? c : a - AHEAD; if (u < at) return; if (u > at + 8) continue;      // more than 8 m past it, it is too late to say so
      if (this.next % 2 === 0) { call(`${NAME[k]} hairpin ahead: down to ${SLOW}.`, 3); continue; } const e = t.t - due(c), n = Math.round(Math.abs(e)); call(n < 1 ? 'Right on time.' : `${n} second${n > 1 ? 's' : ''} ${e < 0 ? 'early. Take it easy' : 'late. A little faster after the bend'}.`, 3); }
  },
  /** 100 for the time to a second either way, and 5 less for each second more. */
  points(t) { return 100 - 5 * Math.max(0, Math.abs(t.t - TIME) - 1) - t.pen; },
  shines(t) { return Math.abs(t.t - TIME) <= 0.5; },
};
