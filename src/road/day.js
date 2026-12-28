/* The hour and the rain of 1991. The clock never stops: on the plain it runs as in the free roam (PACE in hours.js), one day after the other. Behind the gate a new morning begins, and there it goes slower: whoever drives the road in the time its trials allow sees the sun go down over the lake at the end; whoever needs longer meets the night on the way, and then the next morning.
 * The rain belongs to places along the road, but it is ordered so long before that its clouds are there when she comes (weather.js).
 * u: metres of the way behind the gate, m: metres from the start of the stage; the road begins at 422. */
import { clamp, lerp, smooth } from '../world.js'; import { PACE } from '../hours.js';
export const DAWN = 6 + 25 / 60, MORNING = 6.8, EVENING = 17.97, ROAD = 422, END = 2232;      // DAWN: when she sets off, MORNING: when she comes through the gate, EVENING: when somebody who has kept to the times comes to the banner on the beach: the sun touches the water, the sky is gold and violet and the lamps are on (at 17.72 it was still pale); END: that banner
/** [from, to, how long it takes to come and to go, s]: between these metres it is to rain. Over the black soil it has been raining since before she came; on the wall it breaks at its foot, and over the pass the sky opens on the side of the lake. */
const SHOWERS = [[-60, 200, 30, 36], [552, 796, 32, 34]], WEST = 0, WALK = 7.5;      // WEST: where they come from (radians, x towards z). WALK: m/s she makes between the trials
export class Day {
  /** trials: those of the road in their order (legs, par: trials.js), end: the metre of the banner. A table: when somebody who keeps to the times is at which metre, and what the clock says then. */
  constructor(trials, end) {
    const T = this.T = [0], own = trials.filter((q) => q.legs[0][0] === 'west').map((q) => [q.legs[0][1], q.legs.at(-1)[2], q.par]), laps = trials.filter((q) => q.legs[0][0] !== 'west').map((q) => [q.from ?? end - 60, q.par + (q.legs[0][1] || 0) / WALK]); for (let u = 1; u <= end; u++) { const q = own.find(([a, b]) => u > a && u <= b); T.push(T[u - 1] + (q ? q[2] / (q[1] - q[0]) : 1 / WALK) + laps.reduce((s, [at, secs]) => s + (Math.round(at) === u ? secs : 0), 0)); }
    let t = 0; for (let h = MORNING; h < EVENING; h += PACE(h) * 0.05) t += 0.05; this.rate = Math.min(1, t / T.at(-1)); const H = this.H = [MORNING]; for (let u = 1, h = MORNING; u < T.length; u++) { for (let n = Math.ceil((T[u] - T[u - 1]) / 0.5), k = 0; k < n; k++) h += PACE(h) * this.rate * (T[u] - T[u - 1]) / n; H.push(Math.min(h, EVENING)); } this.reset();
  }
  reset(u = 0) { this.over = SHOWERS.map((q) => u > q[1]); this.was = false; }
  /** What the clock says at that metre, if one keeps to the times. */
  hour(u) { return this.H[clamp(Math.round(u), 0, this.H.length - 1)]; }
  /** One step of the clock on the road. If it is earlier than it should be at that metre, for somebody who is ahead of the times or has a night behind him, it runs faster, up to the pace of the plain, so that hardly anybody comes to the lake at noon. If it is later than it should be, it goes slower, down to a quarter, so that whoever has dug himself out twice or looked at the view still meets the evening there and not the middle of the night: up to some two minutes behind the times are made good that way. It never stands. At night it goes as fast as everywhere. */
  clock(h, u, dt) { const night = smooth(18.0, 18.7, h) + smooth(6.3, 5.7, h), late = h - this.hour(u), wait = h > 6.5 && h < 18.4 ? smooth(0.05, 0.7, late) * smooth(18.4, 18.2, h) : 0; return (h + dt * PACE(h) * lerp(lerp(this.rate, 1, Math.max(night * (1 - wait), smooth(0.2, 4, -late))), 0.25 * this.rate, wait)) % 24; }
  /** Whether it is to rain at that metre. Each shower comes once. W: the weather, which learns how long this one takes. */
  rain(u, W) { let on = null; SHOWERS.forEach((q, i) => { if (u > q[1]) this.over[i] = true; else if (!this.over[i] && u > q[0]) on = q; }); if (on !== this.was) { this.was = on; if (on) W.course(on[2], on[3], WEST); } return !!on; }
  /** Before the gate one sees the clouds that lie over the road: they stand in the west and do not come nearer. */
  loom(W) { W.course(26, 16, WEST); W.most = 0.42; }
}
