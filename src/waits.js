/* Where the convoy waits, and where its people stand: one table for each year. Whoever parks the trucks, widens the track, clears the forest, draws the crowd or checks all of it reads the same numbers. Constants only, no three.js: the threads that lay the land load this file as well.
 * Metres of the way (u) and metres to its left (v), as in world.at(s, d) for Sabah, trials.spot(u, v) for the road to Burundi, andes.place(u, v) and gulf.place(gulf.metre(s, d), v). In Australia the numbers are s and d, for its road has no metre of its own over the Mitchell; on the plain of Tanzania as well.
 *
 * A place: { id, from, to, lanes, spots, gaps, before, full, line, over, tail, add, water, file, people }
 *   from, to   the front of the queue is `to`: the MIDDLE of the truck that stands furthest ahead. The others stand 6.8 m behind each other (gap), those of an outer lane half a length further back: so every door has the gap between two neighbours to open into
 *   lanes      metres to the left of the middle of the way, the nearest to it first. 4.6 m in the middle stay free: she drives through there, and people walk there
 *   spots      [[u, v], ...] instead of from, to and lanes, where no row fits; the first is the first to be taken
 *   gaps       [[from, to, side], ...]: nobody stands with his middle between these metres. side: 1 only on the left, -1 only on the right
 *   before     the trial that begins behind it: as long as she is at it, nobody goes further (but see COURSES, roll). '' : the last place
 *   full       how many of them stand there already when she comes: they leave her the lane and let her go first. Left out: 11. 0: nobody is ahead of her there
 *   line       no place to park: here they stand on the road itself, one behind the other, ahead of her where she cannot see them yet, and roll on as soon as she passes metre `line`: from the hairpin one looks down on them
 *   over       the id of the place such a line drives on to, if it is not the next one
 *   tail       a few who are through already stand at the side of the road behind a trial, get in as she comes and follow her as soon as she is past: no place for anybody to go to
 * Flags, boards and poles are put up after the convoy: keep the slots and the ways into them clear of them by hand (`node tools/test_caravan.mjs <chapter> slots` looks).
 *   add        metres by which the ground is made wider on each side (Sabah only: jam() below), water: standing water along both edges
 *   file       nobody can stand beside anybody there: one behind the other, and whoever is in her way backs up
 *   wade       they may stand in the water there: taken only when she is set down among them
 *   home       here the day ends for them
 *   people     [u, v, what, looks at u, v]: where one can stand, sit, photograph or wave her in while she is at work, out of her way and in her sight. what: 'stand', 'sit', 'photo', 'guide'
 * All of it was worked out from the heights, trunks and lines of sight of the game itself (27 December 2026); where a number is a guess it says ASSUMED. caravan.js leaves out whatever lies under water, in a tree or too far askew on the land as it is now; tools/test_caravan.mjs says how many those are. */
const row = (list, what, at) => list.map(([u, v]) => [u, v, what, ...at]);
export const WAITS = {
  // ---------- 1993. Only 5.4 m between the banks; wide at the start and at the camp, and where jam() makes it so
  sabah: [
    { id: 'dawn', from: 16, to: 104, lanes: [3.3, -3.3], gaps: [[34, 45, 1]], before: 'ruts', people: [[108, 4.6, 'stand', 120, 0], [110, -4.4, 'photo', 100, 0]] },
    { id: 'bog', from: 304, to: 327, lanes: [3.3, -3.3, 6.1, -6.1], before: 'bog', add: 3.8, people: [...row([[354, 6.4], [358, 7.2], [364, 6.6], [371, 7.4], [378, 6.8], [388, 7.6]], 'stand', [372, 0]), [367, 6.0, 'guide', 366, 0], [383, 6.3, 'photo', 376, 0], [396, 7.0, 'sit', 380, 0]] },
    { id: 'dry', from: 443, to: 460, lanes: [-2.8], gap: 7.6, before: '', full: 3, tail: 1 },      // behind the bog: three who are through, a wheel on the bank. They fall in behind her as she passes, or the road to the bridge would be empty behind her
    { id: 'bridge', from: 507, to: 569, lanes: [3.3, -3.3], before: 'bridge', add: 2.4, people: [...row([[582, 6.2], [584, 7.6], [586, 5.4], [588, 8.4]], 'stand', [595, 0]), ...row([[583, -5.6], [586, -7.0]], 'stand', [595, 0]), [604, 5.8, 'photo', 594, 0], [606, 7.0, 'stand', 595, 0], [605, -5.6, 'guide', 594, 0], [608, -6.8, 'sit', 595, 0], [609, 6.4, 'sit', 595, 0], [610, -5.2, 'photo', 596, 0]] },
    { id: 'jam', from: 634, to: 672, lanes: [3.3, -3.3, 6.1, -6.1], before: 'side', full: 16, add: 3.8, water: 1, people: [...row([[704, 7.4], [718, 7.8], [736, 7.2], [752, 7.8], [770, 7.4]], 'stand', [740, 0]), [727, 7.2, 'photo', 716, 0], [744, 7.6, 'guide', 736, 0], [784, 7.6, 'sit', 760, 0]] },
    { id: 'river', from: 806, to: 848, lanes: [3.3, -3.3, 6.1, -6.1], before: 'river', add: 3.8, water: 1, people: [...row([[873, 7.2], [875, 8.8], [874, -7.4], [876, -9.0]], 'stand', [900, 0]), [872, 6.2, 'photo', 896, 0], [920, 6.0, 'guide', 906, 0], [924, -6.2, 'stand', 902, 0], [928, 7.2, 'photo', 904, 0]] },
    { id: 'dutch', from: 945, to: 975, lanes: [-2.9, 2.9, -6.1, 6.1], gap: 7.4, before: 'rescue', full: 3, people: [...row([[996, 6.4], [1002, 6.8], [1016, 6.6]], 'stand', [1010, 0]), [1007, 6.2, 'guide', 1010, 0]] },
    { id: 'foot', from: 1043, to: 1072, lanes: [3.3, -3.3, 6.1, -6.1], before: 'climb', full: 8, add: 3.8, people: [...row([[1122, 6.4], [1126, -6.4], [1154, 6.6], [1158, -6.6]], 'stand', [1140, 0]), [1124, 7.2, 'photo', 1116, 0], [1156, 6.2, 'guide', 1150, 0], [1172, 6.6, 'sit', 1150, 0]] },
    { id: 'top', from: 1213, to: 1236, lanes: [-2.9], gap: 7.6, before: '', full: 3, tail: 1 },
    { id: 'camp', from: 1300, to: 1392, lanes: [3.3, -3.3], gaps: [[1313, 1340]], before: '', full: 16, home: 1 } ],      // a street of lamps into the camp. Between 1313 and 1340 stand the banner, the two cameras of the finish, and she herself

  // ---------- 1991, the road to Burundi. Nearly level beside these stretches, no tree within seven metres
  road: [
    { id: 'gate', from: 4, to: 64, lanes: [3.4, -3.4], before: 'third', full: 16 },
    { id: 'ford', from: 232, to: 290, lanes: [3.4, -3.4, 6.6], before: 'ford', people: [...row([[303, 10], [305, 12], [302, -10], [304, -12]], 'stand', [336, 0]), [306, 9.4, 'photo', 334, 0], [346, 9.6, 'guide', 338, 0], [349, -10.4, 'stand', 336, 0], [350, 11.4, 'photo', 338, 0]] },      // the banks are 3.5 m over the water; ASSUMED from s 764-768 and 813-820, d 9 to 14
    { id: 'grass', from: 370, to: 418, lanes: [3.4, -3.4], before: 'roof' },
    { id: 'gully', from: 596, to: 646, lanes: [3.4, -3.4, 6.6], before: 'wall', people: [...row([[802, -5.6], [804, -7.2], [806, -6.2]], 'stand', [798, 0]), [800, -6.6, 'photo', 794, 0]] },      // for the gully and the wall behind it: at the foot of the wall there is no room, and she is set down there
    { id: 'pass', from: 846, to: 872, lanes: [3.4, -3.4, 6.6, -6.6], before: 'red' },
    { id: 'bends', from: 985, to: 1110, lanes: [0], gap: 21, before: '', full: 7, line: 878, over: 'shore' },      // the line of lamps below her, seen from the first hairpin (u 960). They are off the hill before she is, and drive on round the lap to the beach: nobody turns off behind the finish while she comes down there
    { id: 'lagoon', from: 1285, to: 1307, lanes: [3.4, -3.4, 6.6, -6.6], before: 'lap' },
    { id: 'shore', from: 1789, to: 1837, spots: [[1837, -9], [1837, -12.5], [1830.2, -9], [1830.2, -12.5], [1823.4, -9], [1823.4, -12.5], [1803, -9], [1803, -12.5], [1796.2, -9], [1789.4, -9], [1789.4, -12.5]], before: '', full: 4, home: 1 } ],      // on the right of the banner (metre 1,810), on the beach: dry, level, no bush

  // ---------- 1991, the plain: s and d. The camp beside the start is empty and level
  plain: [{ id: 'camp', from: 8, to: 62, lanes: [12, 17.5, 25, 30.5], before: '', camp: 1 }],      // the trials there: LOOPS and SPOTS below

  // ---------- 1994. Going up nothing gets past anything: one behind the other, well behind her
  andes: [
    { id: 'climb', from: -27, to: 0, lanes: [0], gap: 6.75, before: 'thin', full: 0, file: 1 },      // behind metre -30 the land of the game ends. She starts at 14, and all the others are at the pass already
    { id: 'pass', from: 660, to: 756, lanes: [5.2, -5.2, 8.2], gaps: [[682, 732]], before: 'bowl', full: 14, people: [] },      // between 682 and 732 stands the photographer, and there she waits on the first page
    { id: 'rails', from: 1900, to: 1990, lanes: [4.2, -4.2], before: 'train', people: [...row([[2012, 7], [2016, 9]], 'stand', [2028, 0]), [2014, -8, 'photo', 2028, 0]] },
    { id: 'salt', from: 2548, to: 2590, lanes: [6, 9.5, 13, 16.5], before: '', home: 1 } ],      // ASSUMED: inside the lap, before the last banner (GOAL in andes.js, metre 2,622). Beyond that the three of the pass and eight people stand on the right (places/goal94.js), 40 to 50 m on; the first 30 m behind it and 5.6 m to either side of its middle stay free

  // ---------- 1986: s and d. Room for a second row beside every trial; single trees 5 to 7 m off
  gulf: [
    { id: 'lawn', from: 14, to: 86, lanes: [3.6, -3.6], gaps: [[15, 28, 1], [54, 60]], before: 'hill' },      // the banner of Cooktown hangs at 56; on the left of her the camera of the first page goes round
    { id: 'creek', from: 249, to: 254, spots: [[256.3, 3.5], [256.3, -3.5], [249.2, -11], [250.2, 9.5], [250.2, 6.4], [250.2, -6.4], [250.2, 3.4], [250.2, -3.4]], before: 'hat', full: 4, people: [...row([[273, 4.6], [276, -4.8], [313, 4.8]], 'stand', [288, 0]), [316, -5.0, 'photo', 292, 0]] },
    { id: 'grass', from: 316, to: 332, lanes: [3.6, -3.6], before: 'blind' },
    { id: 'mitchell', from: 449, to: 467.5, spots: [[467.5, 10.2], [467.5, -9.6], [467.5, 6.9], [467.5, -6.6], [467.5, 3.6], [467.5, -3.6], [460.7, 10.4], [460.7, -11], [460.7, 6.9], [460.7, 3.6], [460.7, -3.6], [453.9, 12], [453.9, -12], [453.9, 9], [453.9, -9], [453.9, 3.6], [453.9, -3.6]], full: 6, before: 'raft', people: [...row([[501, 11], [504, 13], [502, -5.4], [506, 12]], 'stand', [512, 4]), [507, -5.8, 'photo', 512, 4]] },      // nobody drives over the Mitchell: some are over already, the others wait here
    { id: 'swim', from: 575, to: 575, spots: [18.5, 24, 29.5, 35, 40.5, 46, -9.5, -15].map((v) => [575, v]), before: '', full: 0, wade: 1 },      // in the morning the trucks stand in the river again, side by side, in 40 cm of water: only then, on either side of her (spare.js)
    { id: 'beach', from: 590, to: 618, lanes: [-8.5, -12, 19, 22.5], before: 'sand', people: [] },      // on the left the strip in which she is pulled up from the river stays free (d 8)
    { id: 'city', from: 650, to: 690, lanes: [3.6, -3.6], before: 'city', people: [] },
    { id: 'dusk', from: 879, to: 886, lanes: [3.6, -3.6, 6.6, -6.6], before: 'needle' },
    { id: 'garden', from: 1115.6, to: 1122.4, lanes: [3.6, -3.6, 6.6, -6.6, 9.8, -9.8], gaps: [[1100, 1114]], before: 'lawn' },
    { id: 'split', from: 1210, to: 1262, lanes: [3.8, -3.8], before: 'split', people: [...row([[1296, 5], [1302, -6], [1340, 6]], 'stand', [1312, 0]), [1318, 7, 'photo', 1312, 0]] },
    { id: 'dust', from: 1411, to: 1428, lanes: [-3.6], gap: 8, before: '', full: 3, tail: 1 },
    { id: 'last', from: 1471, to: 1510, lanes: [3.8, -3.8], before: 'last', people: [...row([[1526, 6], [1528, -6], [1555, 6]], 'stand', [1540, 0]), [1529, 7.4, 'photo', 1540, 0], [1557, -5.6, 'guide', 1544, 0]] },
    { id: 'darwin', from: 1617, to: 1685.5, lanes: [3.6, -3.6], gaps: [[1676, 1681]], before: '', full: 16, home: 1 } ] };      // ASSUMED: houses and people there are not checked

/** The trials as the convoy drives them after her, in the metres of the places above: { id, from, to, kmh, roll, stop }. roll: they do not wait until she is through, but follow her in a line, 40 m behind her and 15 to 25 m apart, lamps lit, and stop when she stops. All others are driven one at a time, and only once she has left them. stop: the metre at which they wait if no place lies before it. tall: grass higher than a bonnet, nobody sees through it.
 * The bridge begins for them at its poles and not at the flags (556), for beside the lane between the two the queue stands.
 * kmh: how fast a truck on rails goes there, as measured with drivers that got through (27 December 2026). Whoever records real drives of them (tools/make_takes.mjs) names them by these. */
export const COURSES = {
  sabah: [{ id: 'ruts', from: 146, to: 300, kmh: 11 }, { id: 'bog', from: 334, to: 428, kmh: 6 }, { id: 'bridge', from: 576, to: 612, kmh: 6 }, { id: 'side', from: 684, to: 800, kmh: 8 }, { id: 'river', from: 866, to: 934, kmh: 7 }, { id: 'rescue', from: 984, to: 1034, kmh: 8 }, { id: 'climb', from: 1088, to: 1198, kmh: 9 }],
  road: [{ id: 'third', from: 78, to: 222, kmh: 26 }, { id: 'ford', from: 300, to: 358, kmh: 8 }, { id: 'roof', from: 430, to: 588, kmh: 14, roll: 1, tall: 1 }, { id: 'wall', from: 652, to: 842, kmh: 7 }, { id: 'red', from: 885, to: 1272, kmh: 24, roll: 1 }, { id: 'lap', from: 1318, to: 1770, kmh: 34, roll: 1 }],
  andes: [{ id: 'thin', from: 72, to: 200, kmh: 22, roll: 1 }, { id: 'edge', from: 252, to: 282, kmh: 8, roll: 1 }, { id: 'bend', from: 434, to: 474, kmh: 8, roll: 1 }, { id: 'ice', from: 548, to: 644, kmh: 14, roll: 1 }, { id: 'bowl', from: 887, to: 1054, kmh: 14 }, { id: 'zigzag', from: 1059, to: 1659, kmh: 16, roll: 1 }, { id: 'brook', from: 1672, to: 1867, kmh: 13, roll: 1 }, { id: 'train', from: 2006, to: 2476, kmh: 24 }],
  gulf: [{ id: 'hill', from: 119, to: 246, kmh: 9 }, { id: 'hat', from: 262, to: 313, kmh: 7 }, { id: 'blind', from: 337, to: 446, kmh: 11, tall: 1 }, { id: 'raft', from: 490, to: 575, kmh: 5 }, { id: 'sand', from: 622, to: 648, kmh: 16 }, { id: 'city', from: 708, to: 874, kmh: 24, roll: 1 }, { id: 'needle', from: 890, to: 1112, kmh: 20 }, { id: 'lawn', from: 1125, to: 1200, kmh: 24 }, { id: 'split', from: 1269, to: 1397, kmh: 7 }, { id: 'last', from: 1518, to: 1566, kmh: 6 }] };
/** The plain of Tanzania, s and d. There the trials lie side by side. At the waterhole and in the slalom somebody is always just driving, while two more wait behind each other at the flags: each is a closed line, over the course and back to its beginning. The others begin beside the road, and there is no way back to their flags that is not hers as well. way: pieces of ways of the land [name, from metre, to metre] and places [s, d] between them. from, to: where the course begins and ends, kmh: how fast.
 * They keep off the round of the two real trucks (convoy.js). rain and river lie on that round, and the photographer wants to be alone. */
export const LOOPS = [
  { id: 'pan', way: [['pan', 29, 71], [333.2, -60.2], [337.7, -57], [338.6, -53.4], [335.8, -49.8], [329, -48.6], [318, -48.6], [306, -46.6], [298.5, -45], [293.3, -47.4]], from: [303.8, -63], to: [328, -60.5], kmh: 7 },
  { id: 'slalom', way: [[399, -16.6], [391, -16.2], [385.6, -18.8], [384.2, -23.6], [387, -27], [392, -28], [396.6, -33], [399, -41], [391, -54], [403, -66], [418, -61], [431, -50], [441, -40], [439, -28.5], [427, -25], [413, -28], [407, -21]], from: [392, -28], to: [413, -28], kmh: 18 }];      // the slalom ends where it begins: back round the first gate, and there they wait
/** Trucks that only stand there with their crews: at the palm flat, at the foot of the rock, below the step, beside the Dutch. [s, d, which way they look, degrees to the left of +s]. No course, no way and no tree within reach (looked for by a script, 27 December 2026). */
export const SPOTS = [[80, -66, 6], [81, -62, -13], [78, -69, -4], [336, 12, 16], [337, 16, -2], [330, 14, 22], [351, -67, 140], [356, -66, 138], [348, -69, 123], [140, 58, -50], [144, 59, -52]];
/** How fast they roll everywhere else, km/h. */
export const PACE = { sabah: 15, road: 32, andes: 22, gulf: 32, plain: 20 };
/** The places in a waiting place where a truck can stand, in the order in which they are filled: row by row from the front, in each row the outer lanes first, for whoever stands on the inner one shuts the way to them. They leave in the opposite order within a row. [{ u, v, k }], k: the row. */
export const OUTER = 5, PITCH = 6.8;
export function slots(q) {
  const free = (u, v) => !(q.gaps || []).some(([a, b, e]) => u > a && u < b && (!e || Math.sign(v) === e)); if (q.spots) return q.spots.map(([u, v], k) => ({ u, v, k })); const out = [], gap = q.gap || PITCH, lanes = [...q.lanes].sort((a, b) => Math.abs(b) - Math.abs(a)), two = q.lanes.some((v) => Math.abs(v) < OUTER);
  for (let k = 0; q.to - k * gap >= q.from - 0.01; k++) for (const v of lanes) { const u = q.to - k * gap - (two && Math.abs(v) > OUTER ? gap / 2 : 0); if (free(u, v)) out.push({ u, v, k }); } return out;
}

/** Sabah: by how much further out the banks and the forest stand at metre s. Nought within the trials behind the places, and within 2.3 m of the middle nothing changes at all. */
const RAMP = 12, WIDE = WAITS.sabah.filter((q) => q.add); export const jam = (s) => { let w = 0; for (const q of WIDE) if (s > q.from - RAMP && s < q.to + RAMP) { const a = Math.min(1, (s - q.from + RAMP) / RAMP, (q.to + RAMP - s) / RAMP), k = a * a * (3 - 2 * a); w = Math.max(w, q.add * k); } return w; };
