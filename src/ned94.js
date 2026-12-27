/* PLUG, still empty: the Dutch truck she shoves, follows up the storm and shoves again (package A brings the real file; tug.js holds what moves it). As long as `mode` is '' nobody leads, and main.js parks the Dutch truck at the pass as ever.
 * What climb.js asks of it: reset() a new day. at(u): she has been set down at metre u, behind a black screen: put the Dutch truck where it belongs then. tick(h): every step of the physics, BEFORE hers. step(dt): once a picture of the game. key(code): true when it has swallowed the key. offer(): [[key, text], ...] for the hints in the middle, or null.
 * For the others: mode, tug, lamps(on, brake), give() hands the Tug to chain94.js, back('ahead', u) takes it back.
 * LAMPS and PUSH are two trials of the list in climb.js, as in downhill.js: pays, begin(C, r), step(C, r, dt), points(t), tells(t), word(t); and, if they want flags of their own on the ground, sets(C, { flag, pair, board }), see lower() in climb.js. ready(C): false, and its card does not come up. */
import { SNOW } from './andes.js';
export const LAMPS = { id: 'thin', name: 'Thin air', from: 72, to: 184, par: 13, lead: 60, brief: 'Uphill, on half the air. The drop is on your left, whether you see it or not: keep between the stakes, and your foot down. What speed you lose comes back slowly.', word: (t) => (!t.pen && t.t < 13 ? 'Not bad, for half an engine.' : '') };
export const PUSH = { id: 'ice', name: 'Snow and ice', from: SNOW[0] - 6, to: SNOW[1] + 6, par: 14, brief: 'Old snow, and a spring that has frozen right across the road. The ice leans towards the drop. Only the gravel on the right holds: right wheels on it, and keep her rolling.', word: () => 'I can see the sign.' };
export class Ned94 {
  constructor(C) { this.C = C; this.mode = ''; this.tug = null; }
  reset() {} at() {} tick() {} step() {} lamps() {} give() { return this.tug; } back() {} key() { return false; } offer() { return null; }
}
