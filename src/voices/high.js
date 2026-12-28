/* The Andes at 4,900 m: nothing sings there and nothing chirps. What one hears is wind: over bare stones and round tufts of hard grass it is lower and rounder than in the grass of the plains, and in a gust the rack, the ladders and the aerial begin to howl. In air that is half as dense every sound is weaker too, by some 3 dB.
 * It is the wind of plains.js with other numbers. All of them ASSUMED: nobody has stood there with a microphone for this game. */
import Plains from './plains.js';
const TUFTS = [[-55, 620, 0.9], [-9, 1150, 0.75], [11, 980, 0.75], [60, 540, 0.9]], HOWL = [[294, 0.55, -0.5], [392, 0.8, 0.35], [554, 1.05, -0.2], [660, 1.3, 0.6]];      // metres to one side, Hz, loudness. Then what whistles on the truck: Hz, from which strength of a gust on, left or right; none of it a note of the three horns (haul.js: 262, 349, 440, 466), which have to be heard through it
export default class High extends Plains {
  constructor(sr, rnd) { super(sr, rnd); this.fast = 0.35; this.all.length = 0; this.field.forEach((q, i) => { [, q.f, q.g] = TUFTS[i]; }); this.gall = HOWL.map(([f, at, pan]) => ({ f, at, pan, y: 0, z: 0, v: 0 })); }
  /** No cicadas in the heat and no crickets at night. */
  far() {}
  /** The wind of the plains, three times as loud (10 dB) for whoever stands in it: there it lies under birds, up here it is all there is, and on foot on the pass one heard next to nothing. Behind her engine 6 dB are enough, in the cab 3. */
  render(o, c, n, p) { p.thorn = 0.5; const b = this.own ||= [new Float32Array(128), new Float32Array(128)], to = p.cab ? 1.4 : p.foot || p.rest ? 3.2 : 2, g0 = this.near ?? to, g1 = this.near = g0 + (to - g0) * Math.min(1, n / this.sr / 0.5); b[0].fill(0); b[1].fill(0); super.render(b, c, n, p); for (let h = 0; h < 2; h++) { const d = o[h], s = b[h]; for (let i = 0; i < n; i++) d[i] += (g0 + (g1 - g0) * i / n) * s[i]; } }
}
