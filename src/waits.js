/* Where the convoy waits, and where its people stand: one table for each year. Whoever parks the trucks, widens the track, clears the forest, draws the crowd or checks all of it reads the same numbers. Constants only, no three.js: the threads that lay the land load this file as well.
 * Metres of the way (u) and metres to its left (v), as in world.at(s, d) for Sabah, trials.spot(u, v) for the road to Burundi, andes.place(u, v) and gulf.place(gulf.metre(s, d), v). In Australia the numbers are s and d, for its road has no metre of its own over the Mitchell; on the plain of Tanzania as well.
 *
 * A place: { id, from, to, lanes, before, add, water, file, people }
 *   from, to   the front of the queue is `to`: whoever comes first stands there
 *   lanes      metres to the left of the middle of the way, the nearest to it first. 4.6 m in the middle stay free: she drives through there, and people walk there
 *   before     the trial that begins behind it: as long as she is at it, nobody goes further. '' : a hard place without points
 *   add, wide  metres by which the ground is made wider on each side, and between which metres of the trail anything of that is to be seen (Sabah only: jam() below; what it looks like is in jam.js). It lies between the trials, never in one. water: standing water along both edges
 *   file       nobody can stand beside anybody there: one behind the other, and whoever is in her way backs up
 *   people     [u, v, what, looks at u, v, seat]: where one can stand, sit, photograph or wave her in while she is at work, out of her way and in her sight. what: 'stand', 'sit', 'photo', 'guide'. seat: how high over the ground whoever sits there sits, m: a trunk or a pile of planks lies under him. In Sabah nothing taller than a hand grows there nor between there and the trail (shoulder.js); person() in jam.js gives place, height and which way he looks
 * All of it was worked out from the heights, trunks and lines of sight of the game itself (27 December 2026); where a number is a guess it says ASSUMED. */
const row = (list, what, at) => list.map(([u, v]) => [u, v, what, ...at]);
export const WAITS = {
  // ---------- 1993. Only 5.4 m between the banks; wide at the start and at the camp, and where jam() makes it so
  sabah: [
    { id: 'dawn', from: 16, to: 104, lanes: [3.3, -3.3], before: 'ruts', people: [[108, 4.6, 'stand', 120, 0], [110, -4.4, 'photo', 100, 0], ...row([[164.5, 5.7], [166.3, 6.7], [170.4, 6.8], [163.8, -5.6], [165.6, -6.8]], 'stand', [178, 0]), [168.6, 5.6, 'photo', 178, 0]] },
    { id: 'bog', from: 304, to: 334, lanes: [3.3, -3.3, 5.8, -5.8], before: 'bog', add: 4.2, wide: [300, 346], people: [...row([[366.4, 6.4], [367.6, 7.5], [371.6, 6.8], [374.4, 7.4]], 'stand', [383, 0]), [369.4, 6.2, 'photo', 383, 0], [373.2, 6.1, 'guide', 384, 0], ...row([[390.6, 6.3], [392, 7.6], [395, 6.9], [396.6, 6.1], [388.9, -6.3], [390.4, -7], [395.6, -6.2], [396.9, -7]], 'stand', [385, 0]), [393.2, 6.2, 'photo', 385, 0], [391.8, -5.9, 'photo', 385, 0], [397.4, 7.6, 'sit', 385, 0, 0.36]] },
    { id: 'bridge', from: 507, to: 572, lanes: [3.3, -3.3], before: 'bridge', add: 2.4, wide: [495, 584], people: [...row([[579.4, 5.7], [580.4, 6.9], [583.2, 6.8], [584.6, 5.5], [585.4, 7.6], [588.2, 7.4], [579.6, -5.5], [581.4, -6.3], [583.9, -7], [605.3, 7.3], [606.4, 5.3], [610.3, 5.3], [611.2, 6.8], [606.3, -5.4], [610.2, -5.2], [611.4, -6.6]], 'stand', [595, 0]), ...row([[582.2, 5.6], [586.8, 6.3], [583.2, -5.4], [604.6, 6], [605, -6.6]], 'photo', [595, 0]), ...row([[588, 5.3], [587.4, -5], [603.9, -5.3]], 'guide', [594, 0]), ...[[580.8, 8.6], [581.5, 8.2]].map(([u, v]) => [u, v, 'sit', 595, 0, 0.38]), ...[[608.2, 7.4], [608.6, 6.7], [609, 6], [608, -7.9], [608.4, -7.2], [608.8, -6.5]].map(([u, v]) => [u, v, 'sit', 595, 0, 0.36])] },
    { id: 'jam', from: 634, to: 672, lanes: [3.3, -3.3, 5.8, -5.8], before: 'side', add: 4.2, wide: [622, 684], water: 1, people: [...row([[713.6, 6.5], [715, 7.6], [718.2, 6.9], [719.4, 8]], 'stand', [726, 0]), [716.4, 6.2, 'photo', 726, 0], ...row([[733.9, 6.4], [735.4, 7.5], [738.6, 6.9]], 'stand', [746, 0]), [736.9, 6.2, 'guide', 746, 0], [740, 6.1, 'photo', 748, 0], ...row([[752.6, 6.3], [754.2, 7.4], [759.5, 7.5]], 'stand', [766, 0]), [755.8, 6.1, 'photo', 766, 0], [757.9, 6.6, 'sit', 766, 0, 0.36], ...row([[781.4, 5.7], [782.8, 6.7], [783.8, 5.5]], 'stand', [776, 0])] },
    { id: 'river', from: 802, to: 850, lanes: [3.3, -3.3, 5.8, -5.8], before: 'river', add: 4.2, wide: [800, 862], water: 1, people: [...row([[865.2, 5.9], [866.3, 7.1], [871.3, 7.6], [866.2, -5.9], [867.6, -7.1], [870.6, -6.9]], 'stand', [892, 0]), [870.2, 6, 'photo', 890, 0], [869.3, -5.7, 'photo', 890, 0], [872.3, -5.9, 'guide', 884, 0], ...row([[922.6, 7], [925.6, 6.9], [927.4, 5.8], [921.6, -5.7], [924.6, -5.6], [926.2, -6.9], [927.9, -5.8]], 'stand', [902, 0]), [921.4, 5.6, 'guide', 906, 0], [924.2, 5.5, 'photo', 904, 0], [923, -7, 'photo', 904, 0], [928.2, 7.4, 'sit', 904, 0, 0.36], [929, -7.2, 'sit', 904, 0, 0.36]] },
    { id: 'dutch', from: 936, to: 966, lanes: [0], before: 'rescue', file: 1, people: [...row([[1002.4, 5.4], [1003, 7.6], [1008.6, 7.4], [1012.2, 7.2], [1018, 6], [1019.6, 7.2], [1000.6, -5.4], [1002, -6.6], [1009.4, -6.8], [1018.6, -5.6]], 'stand', [1010, 0]), [1007.4, 6, 'guide', 1010, 0], [1010.4, 6.2, 'photo', 1010, 0], [1007.6, -5.6, 'photo', 1010, 0]] },
    { id: 'foot', from: 1036, to: 1072, lanes: [3.3, -3.3, 5.8, -5.8], before: 'climb', add: 4.2, wide: [1034, 1084], people: [...row([[1118.2, 6], [1119.6, 7.2], [1122.8, 6.9], [1118.9, -5.8], [1120.4, -7], [1123.9, -6.7], [1126, -5.7]], 'stand', [1114, 0]), [1121.4, 5.9, 'photo', 1112, 0], [1122.2, -5.7, 'photo', 1112, 0], [1124.2, 5.7, 'guide', 1114, 0], ...row([[1149, 6.2], [1150.4, 7.3], [1148.8, -6], [1150.3, -7.1], [1160.2, -5.9]], 'stand', [1146, 0]), [1152, 6, 'photo', 1144, 0], [1161.6, -7, 'photo', 1148, 0], [1158.4, 6.2, 'guide', 1148, 0], [1159.8, 7.3, 'sit', 1148, 0, 0.36]] },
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

/** Sabah: by how much further out the banks and the forest stand at metre s. Nought within the trials before and behind the places, and within 2.3 m of the middle nothing changes at all. It takes RAMP metres to get that wide. */
export const RAMP = 12; const WIDE = WAITS.sabah.filter((q) => q.add); export const jam = (s) => { for (const { add, wide: [a, b] } of WIDE) if (s > a && s < b) { const k = Math.min(1, (s - a) / RAMP, (b - s) / RAMP); return add * k * k * (3 - 2 * k); } return 0; };
