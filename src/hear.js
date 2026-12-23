/* What reaches the ear: every sound source of the truck, the ground and the weather as plain numbers.
 * The game sends this to the sound thread each frame; tools/test_sound.mjs plays it in Node. */
import { ROUTE, RIVER, clamp } from './world.js';

/** How loud (1 at 6.5 m) and where between left and right a point of the world is for this ear. */
export const from = (ear, p) => { const dx = p[0] - ear.x, dy = p[1] - ear.y, dz = p[2] - ear.z, d = Math.max(1, Math.hypot(dx, dy, dz)); return { g: Math.min(2.5, 6.5 / d), pan: clamp((dx * ear.rx + dz * ear.rz) / d, -1, 1) * 0.8 }; };

/** ear: {x, y, z, rx, rz (unit vector to the listener's right), cab, foot}. sky: {rain, day, gust, hour}. crank: the starter is turning. */
export function hear(T, W, ear, sky, crank = 0) {
  const at = (x, y, z) => from(ear, T.on(x, y, z));
  const q = W.locate(ear.x, ear.z, {}), a = W.at(q.s, 0), along = ROUTE.river - q.s, off = Math.max(0, Math.abs(along) - RIVER.half);
  const yW = W.waterY(T.p[0], T.p[2]), S = T.S, pipe = T.on(...S.pipe), full = S.motor?.peak || 255;
  return {
    cab: ear.cab ? 1 : 0, foot: ear.foot ? 1 : 0,
    on: T.engineOn && !T.stalled ? 1 : 0, crank, rpm: T.rpm, motor: S.motor?.voice, load: clamp((T.eng?.torque || 0) / full, -1, 1), throttle: T.pedal, boost: T.eng?.boost || 0, brake: T.input.brake,
    gear: T.gear, low: T.low ? 1 : 0, lock: T.dog ? 1 : 0, tq: clamp((T.tq || 0) / full, -1.5, 1.5), v: T.speed, prop: T.wheel.reduce((s, w) => s + w.om, 0) / 4 * S.axle,
    w: T.wheel.map((w, i) => ({ om: w.om, vf: w.vf || 0, slip: w.slip, N: w.N, sink: w.sink, soft: w.soft, wade: w.wade, clog: w.clog, kind: w.g.deck === 1 ? 1 : w.g.fixed ? 2 : 0, air: w.contact ? 0 : 1, comp: T.axle[i >> 1].comp[i & 1], ...from(ear, T.point([(i & 1 ? -1 : 1) * S.track / 2, 0.4 - S.cg, i > 1 ? S.zR : S.zF])) })),
    track: T.track ? { l: T.track.side[0].u, r: T.track.side[1].u, turret: T.gun?.turned || 0 } : 0, jolt: T.accUp, scrape: T.scrape, depth: T.depth, wash: T.wash || 0, pipe: Math.max(-1, yW - pipe[1]), flow: Math.hypot(T.v[0], T.v[2]),
    winch: T.winch.motor, pull: clamp(T.winch.tension / S.winch.pull, 0, 1.3), slack: T.lineSet ? 0 : 1,
    mid: at(0, 1, 0.9), nose: at(0, 0.7, 2.1), tail: at(...S.pipe), rack: at(0, 2.1, -0.6),
    rain: sky.rain, wet: W.wet, day: sky.day, gust: sky.gust, hour: sky.hour,
    river: { g: 1 / (1 + (off / 13) ** 2), pan: clamp(along / 14, -1, 1) * 0.7 * (Math.sin(a.yaw) * ear.rx + Math.cos(a.yaw) * ear.rz) },
  };
}
