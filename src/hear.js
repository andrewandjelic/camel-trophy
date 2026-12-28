/* What reaches the ear: every sound source of the truck, the ground and the weather as plain numbers.
 * The game sends this to the sound thread each frame; tools/test_sound.mjs plays it in Node. */
import { ROUTE, RIVER, PLAIN, OPEN, GULF, ANDES, DRY, ROAM, LEARN, DS, DD, ND, clamp, smooth } from './world.js';

/** How loud (1 at 6.5 m) and where between left and right a point of the world is for this ear. */
export const from = (ear, p) => { const dx = p[0] - ear.x, dy = p[1] - ear.y, dz = p[2] - ear.z, d = Math.max(1, Math.hypot(dx, dy, dz)); return { g: Math.min(2.5, 6.5 / d), pan: clamp((dx * ear.rx + dz * ear.rz) / d, -1, 1) * 0.8 }; };

/** What a wheel stands on, for the sound of 1991; nothing of it on the trail and in the yard. grit: 0 fine dust to 1 gravel (more of it where litter.js has strewn some). rib, wave: how far up and down the washboard goes and from crest to crest, m. glue: how thick black cotton soil has packed the arch, 0 to 1. */
const dry = (w) => (!w.g.earth ? null : ANDES ? high(w) : { grit: clamp(0.38 - 0.2 * w.g.road - 0.28 * w.g.black + (w.grit || 0), 0, 1), sand: w.g.sand, rock: w.g.rock, rib: w.g.rib, wave: 0.75, glue: w.cake });
/** The same up in the Andes, where the road is gravel and loose stones lie beside it. snow, ice, salt: how much of it lies over the ground, 0 to 1 each; there is no grit on any of them. */
const high = (w) => { const g = w.g, snow = g.white || 0, ice = g.glass || 0, salt = g.salt || 0; return { grit: clamp((0.28 + 0.14 * g.road + 0.45 * (g.loose || 0)) * (1 - snow) * (1 - ice) * (1 - salt) + (w.grit || 0), 0, 1), sand: g.sand, rock: g.rock, rib: g.rib, wave: 0.75, glue: w.cake, snow, ice, salt }; };
/** How thick the grass stands along her sides, 0 to 1: asked at the four corners of her body. */
const stalks = (T, W) => { const G = W.grass, b = T.S.boxes[0], R = T.R; let s = 0; for (let i = 0; i < 4; i++) { const a = (i & 1 ? -1 : 1) * (b[0] + 0.15), c = i > 1 ? b[3] : b[4], j = Math.round(-(T.p[2] + R[6] * a + R[8] * c) / DD + (ND - 1) / 2), k = Math.round((T.p[0] + R[0] * a + R[2] * c) / DS); if (j >= 0 && j < ND && k >= 0) s += G[k * ND + j] || 0; } return s / 1020; };
/** ear: {x, y, z, rx, rz (unit vector to the listener's right), cab, foot, hatch (the head out of a hatch), ajar (a door stands open, 0 to 1)}. sky: {rain, first (single fat drops, 0 to 1), day, gust, hour}. crank: the starter is turning. */
export function hear(T, W, ear, sky, crank = 0) {
  const at = (x, y, z) => from(ear, T.on(x, y, z));
  const q = W.locate(ear.x, ear.z, {}), a = W.at(q.s, 0), along = ROUTE.river - q.s, off = Math.max(0, Math.abs(along) - RIVER.half);
  const yW = W.waterY(T.p[0], T.p[2]), S = T.S, pipe = T.on(...S.pipe), full = S.motor?.peak || 255;
  return {
    cab: ear.cab ? 1 : 0, foot: ear.foot ? 1 : 0, hatch: ear.hatch ? 1 : 0, ajar: ear.ajar || 0, kind: S.kind,
    on: T.engineOn && !T.stalled ? 1 : 0, crank, rpm: T.rpm, motor: S.motor?.voice, load: clamp((T.eng?.torque || 0) / full, -1, 1), throttle: T.pedal, boost: GULF && !T.S.secret && T.S.kind !== 'disco' ? 0 : T.eng?.boost || 0, brake: T.input.brake,
    gear: T.gear, low: T.low ? 1 : 0, lock: T.dog ? 1 : 0, tq: clamp((T.tq || 0) / full, -1.5, 1.5), v: T.speed, prop: T.wheel.reduce((s, w) => s + w.om, 0) / 4 * S.axle,
    w: T.wheel.map((w, i) => ({ om: w.om, vf: w.vf || 0, slip: w.slip, N: w.N, sink: w.sink, soft: w.soft, wade: w.wade, clog: w.clog, kind: w.g.deck === 1 ? 1 : w.g.fixed ? 2 : 0, air: w.contact ? 0 : 1, ...dry(w), comp: T.axle[i >> 1].comp[i & 1], ...from(ear, T.point([(i & 1 ? -1 : 1) * S.track / 2, 0.4 - S.cg, i > 1 ? S.zR : S.zF])) })),
    track: T.track ? { l: T.track.side[0].u, r: T.track.side[1].u, turret: T.gun?.turned || 0 } : 0, jolt: T.accUp, scrape: T.scrape, depth: T.depth, wash: T.wash || 0, pipe: Math.max(-1, yW - pipe[1]), flow: Math.hypot(T.v[0], T.v[2]),
    winch: T.winch.motor, pull: clamp(T.winch.tension / S.winch.pull, 0, 1.3), slack: T.lineSet ? 0 : 1,
    mid: at(0, 1, 0.9), nose: at(0, 0.7, 2.1), tail: at(...S.pipe), rack: at(0, 2.1, -0.6),
    rain: sky.rain * (W.edge ? W.edge[3] : 1), first: (sky.first || 0) * (W.edge ? W.edge[3] : 1), wet: W.wet, day: sky.day, gust: sky.gust, hush: ROAM || LEARN ? 0 : smooth(771, 794, q.s) * smooth(1060, 1000, q.s), rush: OPEN && !ear.cab && !ear.foot ? clamp((Math.abs(T.speed) / 20.5) ** 3 - 0.08, 0, 1.2) : 0, hour: sky.hour, open: OPEN ? 1 : 0, thorn: PLAIN ? W.thorns?.(q.s, q.d) ?? 0 : 0, brush: DRY && W.grass ? 0.3 * stalks(T, W) : 0, puff: sky.puff, surf: W.surf?.(ear),      // edge: the rain of the first trial of 1991 comes from behind, and one hears it come (squall.js). hush: how many of the cicadas on the trail have stopped: they are silent some fifty metres before the first thunder (metre 842), so that it is true when somebody says so. rush: the wind she makes herself, where nothing stands in its way, 1 at 75 km/h. surf: the waves of the lake (road/water.js). brush: how much grass drags along her sides, 0 to 1; where it only reaches up to her sills a third of that (ear86.js knows the tall one). thorn: how near the whistling thorns are, puff: the gust one sees in the grass 25 m to the left, here, and 25 m to the right, 0 to 1 each
    river: { g: 1 / (1 + (off / 13) ** 2), pan: clamp(along / 14, -1, 1) * 0.7 * (Math.sin(a.yaw) * ear.rx + Math.cos(a.yaw) * ear.rz) },
  };
}
