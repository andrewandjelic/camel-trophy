/* Where the hills of the termites stand, 1986: a city of them on the straw plain behind the Mitchell, single ones all the way to the bare rock, and before Darwin the thin blades that all point north and south (docs/1986.md). kind is a row of mounds.js: 0 a tower like a melted cathedral, 1 a group of columns, 2 a thin spike, 3 a blade. size 1 is the usual one. The same every time. Pure arithmetic; gulf.js, wood86.js, scrub.js and the trial (city.js) read it.
 * The city: the track winds round the ends of WALLS, rows of towers so close that no truck fits between, each with one door in it: CLEAR metres, a hand on either side of her. Whoever keeps to the track drives a third further. */
import { noise } from './noise.js'; import { rng } from './world.js'; import { curve } from './road/plan.js'; import { offLine } from './legs.js'; const { abs, hypot, PI } = Math;
export const CITY = { from: 708, to: 874 }, CLEAR = 2.55;
/** [metre, to which side the track goes round its end, where its door is, m to the left]. */
export const WALLS = [[735, 1, -2], [775, -1, 3], [815, 1, -3], [855, -1, 2]], SWING = 14;
/** Where the track goes there, [metre, m to the left]: a piece of LINE2 in gulf.js. */
export const WEAVE = [[694, -3], [706, -6], [715, -1], [735, 14], [755, 0], [775, -14], [795, 0], [815, 14], [835, 0], [855, -14], [874, -5]], track = curve(WEAVE), aside = (s, d) => abs(d - track(s)) / hypot(1, track(s + 0.5) - track(s - 0.5));      // aside: how far from it a place is, square to it
const FOOT = [1.0, 0.8, 0.10, 1.0];      // half as wide as each stands at the height of a bumper, m: r in HILLS (mounds.js)
let all = null;
export function towers() {
  if (all) return all; const R = rng(1986), out = [], put = (s, d, kind, size, more) => { const q = { s, d, x: s, z: -d, kind, size, yaw: kind === 3 ? 0.06 * (R() - 0.5) : 2 * PI * R(), ...more }; out.push(q); return q; }, room = (s, d, r) => out.every((q) => hypot(q.s - s, q.d - d) > r + FOOT[q.kind] * q.size);
  for (const [w, e, door] of WALLS) {
    const line = (d) => w + (4.2 * noise(d / 11, w) + 1.5 * noise(d / 4, w + 5)) * Math.min(1, abs(d - door) / 7);      // it winds; at the door it stands square to the way through
    for (const k of [1, -1]) put(w, door + k * (CLEAR / 2 + FOOT[0] * 1.12), 0, 1.12, { door: w });      // the two tallest are its posts
    for (const k of [1, -1]) { const end = k === e ? SWING * e - 4.8 * e : -e * 48; let d = door + k * (CLEAR / 2 + 2 * FOOT[0] * 1.12 + 0.3); for (;;) { const kind = R() < 0.6 ? 0 : 1, size = 0.66 + 0.46 * R() ** 1.4, r = FOOT[kind] * size; d += k * (r + 0.15 + 0.7 * R()); if ((end - d) * k < 0) break; put(line(d), d, kind, size); d += k * r; if (R() < 0.4) { const s = line(d) + (R() < 0.5 ? 1 : -1) * (2.4 + 3 * R()), q = d + 2 * (R() - 0.5); if (aside(s, q) > 4.6 && abs(q - door) > 4 && room(s, q, 0.6)) put(s, q, R() < 0.4 ? 0 : 1, 0.45 + 0.35 * R()); } } }
    put(w + 1.5 * (R() - 0.5), e * (SWING + 5.6), 0, 0.95); for (let d = SWING + 8; d < 60; d += 3 + 7 * R()) { const s = w + 13 * (R() - 0.5); if (aside(s, d * e) > 4.8) put(s, e * d, R() < 0.5 ? 0 : 1, 0.5 + 0.55 * R()); }      // and beyond the track they go on, but thinly
  }
  // the small fry between the walls: most of it where one goes who takes the straight way
  const small = (s, d, more) => { const off = aside(s, d); if (off < 2.9 || WALLS.some(([w, , g]) => abs(s - w) < (abs(d - g) < 2 ? 1.5 : 3.4))) return; const kind = R() < 0.94 || more ? 2 : 1; if (kind === 1 && (off < 6 || abs(d) < 6)) return; if (room(s, d, kind === 2 ? 0.45 : 3.2)) put(s, d, kind, kind === 2 ? 0.5 + 0.65 * R() : 0.7 + 0.3 * R()); };
  for (let i = 0; i < 1100; i++) { const s = CITY.from + 2 + 162 * R(), d = 60 * (R() - 0.5) * (1 + 0.6 * R()); if (noise(s / 6, d / 6 + 40) > 0.05) small(s, d); }
  const doors = [[706, -6], ...WALLS.map(([w, , g]) => [w, g]), [874, -5]]; for (let i = 1; i < doors.length; i++) for (let n = 0; n < 15; n++) { const f = R(), [a, p] = doors[i - 1], [b, q] = doors[i]; small(a + (b - a) * f, p + (q - p) * f + 4.4 * (R() - 0.5), true); }
  // single ones in the country round it, on both sides of the fence, and the blades before Darwin
  for (let i = 0; i < 260; i++) { const s = 640 + 560 * R(), d = (R() - 0.5) * 420; if (abs(d) < 19 || (s > CITY.from - 6 && s < CITY.to + 8 && abs(d) < 62) || (s > 1150 && s < 1225 && abs(d) < 60)) continue;      // the road, the city, the roadhouse
    if (noise(s / 40, d / 40 + 70) < -0.15 || !room(s, d, 3)) continue; put(s, d, R() < 0.7 ? 0 : 1, 0.55 + 0.6 * R(), { lone: 1 }); }
  for (let i = 0; i < 240; i++) { const s = 1583 + 34 * R(), d = (R() - 0.5) * 260; if (abs(d) < 7 || !room(s, d, 2.4)) continue; put(s, d, 3, 0.7 + 0.5 * R(), { lone: 1 }); }
  return (all = out.filter((q) => (!q.lone || hypot(q.s - 1190, q.d - 14) > 17) && offLine(q.s, q.d) > 3.0 + FOOT[q.kind] * q.size));      // none before the verandah of the roadhouse (places/plan.js)
}
/** Is there room for a tree of that kind here? */
export const clear = (s, d) => !(s > CITY.from - 2 && s < CITY.to + 2 && abs(d) < 27) && towers().every((q) => q.kind === 2 || abs(q.s - s) > 3.4 || abs(q.d - d) > 3.4);
