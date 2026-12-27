/* Where the convoy waits, and where its people stand: one table for each year. Whoever parks the trucks, widens the track, clears the forest, draws the crowd or checks all of it reads the same numbers. Constants only, no three.js: the threads that lay the land load this file as well.
 * Metres of the way (u) and metres to its left (v), as in world.at(s, d) for Sabah, trials.spot(u, v) for the road to Burundi, andes.place(u, v) and gulf.place(gulf.metre(s, d), v). In Australia the numbers are s and d, for its road has no metre of its own over the Mitchell; on the plain of Tanzania as well.
 *
 * A place: { id, from, to, lanes, before, add, water, file, people }
 *   from, to   the front of the queue is `to`: whoever comes first stands there
 *   lanes      metres to the left of the middle of the way, the nearest to it first. 4.6 m in the middle stay free: she drives through there, and people walk there
 *   before     the trial that begins behind it: as long as she is at it, nobody goes further. '' : a hard place without points
 *   add        metres by which the ground is made wider on each side (Sabah only: jam() below), water: standing water along both edges
 *   file       nobody can stand beside anybody there: one behind the other, and whoever is in her way backs up
 *   people     [u, v, what, looks at u, v]: where one can stand, sit, photograph or wave her in while she is at work, out of her way and in her sight. what: 'stand', 'sit', 'photo', 'guide'
 * All of it was worked out from the heights, trunks and lines of sight of the game itself (27 December 2026); where a number is a guess it says ASSUMED. */
const row = (list, what, at) => list.map(([u, v]) => [u, v, what, ...at]);
export const WAITS = {
  // ---------- 1993. Only 5.4 m between the banks; wide at the start and at the camp, and where jam() makes it so. Yellow flags and a board stand at metre 146, 334, 576, 684, 866 and 1088, chequered flags at 300, 428, 612, 800, 934 and 1198 (trail93.js), 3.2 m to either side, the board 4.3 m to the right: no truck stands on them, and none with its nose closer than two metres
  sabah: [
    { id: 'dawn', from: 16, to: 104, lanes: [3.3, -3.3], before: 'ruts', people: [[108, 4.6, 'stand', 120, 0], [110, -4.4, 'photo', 100, 0]] },
    { id: 'bog', from: 304, to: 327, lanes: [3.3, -3.3, 5.8, -5.8], before: 'bog', add: 3.8, people: [...row([[354, 6.4], [358, 7.2], [364, 6.6], [371, 7.4], [378, 6.8], [388, 7.6]], 'stand', [372, 0]), [367, 6.0, 'guide', 366, 0], [383, 6.3, 'photo', 376, 0], [396, 7.0, 'sit', 380, 0]] },
    { id: 'bridge', from: 507, to: 569, lanes: [3.3, -3.3], before: 'bridge', add: 2.4, people: [...row([[582, 6.2], [584, 7.6], [586, 5.4], [588, 8.4]], 'stand', [595, 0]), ...row([[583, -5.6], [586, -7.0]], 'stand', [595, 0]), [604, 5.8, 'photo', 594, 0], [606, 7.0, 'stand', 595, 0], [605, -5.6, 'guide', 594, 0], [608, -6.8, 'sit', 595, 0], [609, 6.4, 'sit', 595, 0], [610, -5.2, 'photo', 596, 0]] },
    { id: 'jam', from: 634, to: 672, lanes: [3.3, -3.3, 5.8, -5.8], before: 'side', add: 3.8, water: 1, people: [...row([[704, 7.4], [718, 7.8], [736, 7.2], [752, 7.8], [770, 7.4]], 'stand', [740, 0]), [727, 7.2, 'photo', 716, 0], [744, 7.6, 'guide', 736, 0], [784, 7.6, 'sit', 760, 0]] },
    { id: 'river', from: 806, to: 850, lanes: [3.3, -3.3, 5.8, -5.8], before: 'river', add: 3.8, water: 1, people: [...row([[873, 7.2], [875, 8.8], [874, -7.4], [876, -9.0]], 'stand', [900, 0]), [872, 6.2, 'photo', 896, 0], [920, 6.0, 'guide', 906, 0], [924, -6.2, 'stand', 902, 0], [928, 7.2, 'photo', 904, 0]] },
    { id: 'dutch', from: 936, to: 966, lanes: [0], before: 'rescue', file: 1, people: [...row([[996, 6.4], [1002, 6.8], [1016, 6.6]], 'stand', [1010, 0]), [1007, 6.2, 'guide', 1010, 0]] },
    { id: 'foot', from: 1036, to: 1072, lanes: [3.3, -3.3, 5.8, -5.8], before: 'climb', add: 3.8, people: [...row([[1122, 6.4], [1126, -6.4], [1154, 6.6], [1158, -6.6]], 'stand', [1140, 0]), [1124, 7.2, 'photo', 1116, 0], [1156, 6.2, 'guide', 1150, 0], [1172, 6.6, 'sit', 1150, 0]] },
    { id: 'camp', from: 1300, to: 1312, lanes: [3.3, -3.3], before: '', home: 1 } ],

  // ---------- 1991, the road to Burundi. Nearly level beside these stretches, no tree within seven metres
  road: [
    { id: 'gate', from: 4, to: 64, lanes: [3.4, -3.4], before: 'third' },
    { id: 'ford', from: 232, to: 290, lanes: [3.4, -3.4, 6.2], before: 'ford', people: [...row([[318, 10], [320, 12], [317, -10], [319, -12]], 'stand', [336, 0]), [321, 9.4, 'photo', 334, 0], [346, 9.6, 'guide', 338, 0], [349, -10.4, 'stand', 336, 0], [350, 11.4, 'photo', 338, 0]] },      // the banks are 3.5 m over the water; ASSUMED from s 764-768 and 813-820, d 9 to 14
    { id: 'grass', from: 370, to: 418, lanes: [3.4, -3.4], before: 'roof' },
    { id: 'gully', from: 596, to: 646, lanes: [3.4, -3.4, 6.2], before: '', people: [] },
    { id: 'foot', from: 658, to: 672, lanes: [0], before: 'wall', file: 1, people: [...row([[802, -5.6], [804, -7.2], [806, -6.2]], 'stand', [798, 0]), [800, -6.6, 'photo', 794, 0]] },
    { id: 'pass', from: 846, to: 872, lanes: [3.4, -3.4], before: 'red' },
    { id: 'lagoon', from: 1276, to: 1306, lanes: [3.4, -3.4], before: 'lap' },
    { id: 'shore', from: 1840, to: 1860, lanes: [6, 9.5], before: '', home: 1 } ],      // ASSUMED: beyond the banner, on the beach

  // ---------- 1991, the plain: s and d. The camp beside the start is empty and level
  plain: [{ id: 'camp', from: 8, to: 62, lanes: [12, 17.5, 25, 30.5], before: '', camp: 1 }],

  // ---------- 1994. Going up nothing gets past anything: one behind the other, well behind her
  andes: [
    { id: 'climb', from: -60, to: 20, lanes: [0], before: 'thin', file: 1, gap: 45 },
    { id: 'pass', from: 668, to: 742, lanes: [5.2, -5.2, 8.2], before: '', people: [] },      // the three that stand there now, and the place of the photographer, stay free: rules.md
    { id: 'lip', from: 960, to: 1010, lanes: [5.5, 8.6], before: 'zigzag', people: [...row([[1016, 5], [1019, 6.6], [1023, 8.2]], 'stand', [1060, 0]), [1021, 4.6, 'photo', 1070, 0]] },
    { id: 'rails', from: 1900, to: 1990, lanes: [4.2, -4.2], before: 'train', people: [...row([[2012, 7], [2016, 9]], 'stand', [2028, 0]), [2014, -8, 'photo', 2028, 0]] },
    { id: 'salt', from: 2560, to: 2600, lanes: [6, 9.5], before: '', home: 1 } ],      // ASSUMED: before the shore of the salt

  // ---------- 1986: s and d. Room for a second row beside every trial; single trees 5 to 7 m off
  gulf: [
    { id: 'lawn', from: 14, to: 86, lanes: [3.6, -3.6], before: 'hill' },
    { id: 'creek', from: 250, to: 258, lanes: [0], before: 'hat', file: 1, people: [...row([[273, 4.6], [276, -4.8], [313, 4.8]], 'stand', [288, 0]), [316, -5.0, 'photo', 292, 0]] },
    { id: 'grass', from: 316, to: 332, lanes: [3.6, -3.6], before: 'blind' },
    { id: 'mitchell', from: 440, to: 488, lanes: [3.6, -3.6], before: 'raft', people: [...row([[501, 11], [504, 13], [502, -5.4], [506, 12]], 'stand', [512, 4]), [507, -5.8, 'photo', 512, 4]] },      // nobody drives over the Mitchell: some are over already, the others wait here
    { id: 'split', from: 1210, to: 1262, lanes: [3.8, -3.8], before: 'split', people: [...row([[1296, 5], [1302, -6], [1340, 6]], 'stand', [1312, 0]), [1318, 7, 'photo', 1312, 0]] },
    { id: 'last', from: 1471, to: 1510, lanes: [3.8, -3.8], before: 'last', people: [...row([[1526, 6], [1528, -6], [1555, 6]], 'stand', [1540, 0]), [1529, 7.4, 'photo', 1540, 0], [1557, -5.6, 'guide', 1544, 0]] } ] };

/** Sabah: by how much further out the banks and the forest stand at metre s. Nought within the trials behind the places, and within 2.3 m of the middle nothing changes at all. */
const RAMP = 12, WIDE = WAITS.sabah.filter((q) => q.add); export const jam = (s) => { let w = 0; for (const q of WIDE) if (s > q.from - RAMP && s < q.to + RAMP) { const a = Math.min(1, (s - q.from + RAMP) / RAMP, (q.to + RAMP - s) / RAMP), k = a * a * (3 - 2 * a); w = Math.max(w, q.add * k); } return w; };
