/* The pass, 1994: three trucks of the convoy have been waiting up there, and when she comes over the last rise for the first time they answer, one after the other: headlamps twice and a short horn. From dusk on their side lamps burn.
 * No lamp of three.js: the glass of their own lamps glows (lights() in defender.js), and the glare in the lens of the camera does the rest. Costs nothing but the moment itself. When, how long, how bright: ASSUMED.
 *   const greet = new Greet({ S, noise, cars: () => [model, ...] }); greet.reset(); greet.update(dt, metre of the road, S.day) */
import { PASS } from './andes.js';
const FROM = PASS - 46, TO = PASS + 6, GAP = 0.42, ON = [[0, 0.17], [0.31, 0.50]];      // FROM: where one sees their roofs over the crest. GAP: s between one truck and the next. ON: when the lamps of each are lit, s
export class Greet {
  constructor(o) { Object.assign(this, o); this.reset(); }
  reset() { this.t = -1; this.done = false; this.state = null; this.told = 0; }
  update(dt, u, D) {
    const dusk = D.dark > 0.5; if (!this.done && this.t < 0 && u > FROM && u < TO && this.S.mode === 'drive') { this.t = 0; this.done = true; }
    if (this.t < 0) { if (this.state !== dusk) { this.state = dusk; for (const m of this.cars()) this.rest(m, dusk); } return; }
    this.t += dt; const L = this.cars(); L.forEach((m, i) => { const t = this.t - i * GAP; if (t < 0) return; if (this.told <= i) { this.told = i + 1; const p = m.root.position; this.noise('toot', 0.8, [p.x, p.y + 0.4, p.z], { n: i }); } if (ON.some(([a, b]) => t >= a && t < b)) { m.lights(1, 0); m.m.lens.emissiveIntensity = dusk ? 7 : 13; m.m.clear.emissiveIntensity = 3; } else this.rest(m, dusk); }); if (this.t > L.length * GAP + 0.6) { this.t = -1; this.state = null; }
  }
  /** Parked: dark by day, side lamps and tail lamps from dusk on. */
  rest(m, dusk) { m.lights(0, 0); if (dusk) { m.m.clear.emissiveIntensity = 1.6; m.m.red.emissiveIntensity = 0.45; } }
}
