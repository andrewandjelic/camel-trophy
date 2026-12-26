/* The Andes at 4,900 m: nothing sings there and nothing chirps. What one hears is wind: over bare stones and round tufts of hard grass it is lower and rounder than in the grass of the plains, and in a gust the rack, the ladders and the aerial begin to howl. In air that is half as dense every sound is weaker too, by some 3 dB.
 * It is the wind of plains.js with other numbers. All of them ASSUMED: nobody has stood there with a microphone for this game. */
import Plains from './plains.js';
const TUFTS = [[-55, 620, 0.9], [-9, 1150, 0.75], [11, 980, 0.75], [60, 540, 0.9]], HOWL = [[262, 0.55, -0.5], [349, 0.8, 0.35], [466, 1.05, -0.2], [592, 1.3, 0.6]];      // metres to one side, Hz, loudness. Then what whistles on the truck: Hz, from which strength of a gust on, left or right
export default class High extends Plains {
  constructor(sr, rnd) { super(sr, rnd); this.all.length = 0; this.field.forEach((q, i) => { [, q.f, q.g] = TUFTS[i]; }); this.gall = HOWL.map(([f, at, pan]) => ({ f, at, pan, y: 0, z: 0, v: 0 })); }
  /** No cicadas in the heat and no crickets at night. */
  far() {}
  render(o, c, n, p) { p.thorn = 0.5; super.render(o, c, n, p); }
}
