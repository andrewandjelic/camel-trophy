/* What only the ear of 1986 gets; the rest is in hear.js. Where the next water lies, with its frogs; the surf of Cooktown and its palms; the stillness of the black creek; how long one has stood still on foot, for flies and mosquitoes; the raft, her wheels on its planks, and its motors. One call a picture, from listen() in main.js.
 * Pure arithmetic, so that tools/test_north.mjs can ask it in Node. */
import { from } from './hear.js'; import { CREEK, GULCH, RIVER, zone } from './gulf.js'; import { clamp, smooth } from './world.js';
const WATERS = [CREEK, RIVER, GULCH], SHORE = -44, WAVE = 4.4, { abs, hypot, max, min } = Math;      // SHORE: where the sea begins behind the lawn, m. WAVE: from one wave to the next, s (surf.js)
const me = { x: 0, z: 0, still: 0, t: 0, cav: 0 };
/** p: what hear() has said. S: helm, mode. ferry: the raft, if there is one. */
export function around(p, ear, { S, truck, ferry, dt }) {
  const { x, z, rx, rz } = ear, d = clamp(-z, -400, 400); me.t += dt;
  // the nearest of the three waters: how far its middle is, how wide it is, and which way we look. The frogs do the rest (north.js)
  let W = null; for (const q of WATERS) { const c = q.at(d) - x, far = max(0, abs(c) - q.half); if (far < (W ? W.far : 160)) W = { x: c, z: -z, half: q.half, far, rx, rz, toads: q === GULCH ? 0 : 1 }; } p.marsh = W; p.drip = 1 - smooth(30, 44, abs(x - 292));
  const r = max(0, x - SHORE); if (r < 260) { const pan = -0.8 * rx; p.surf = { g: 3.4 * Math.exp(-r / 90) / Math.sqrt(1 + r / 4), pan, big: 0.34, beat: me.t / WAVE % 1, roar: 0.55 / (1 + (r / 45) ** 1.2), rpan: pan }; } p.palms = 1 - smooth(62, 105, x); if (p.palms > 0) p.gust = max(p.gust, 0.42 * p.palms);      // behind the reef the sea is small. There is always a little wind from it, A
  { const mid = RIVER.at(d), off = max(0, abs(mid - x) - RIVER.half); if (off < 60) p.river = { g: 0.24 / (1 + (off / 13) ** 2), pan: 0.7 * clamp((mid - x) / 25, -1, 1) * rx }; }      // the Mitchell: wide and slow, just under the birds on its bank; one hears it some 55 m before one sees it
  if (p.brush) p.brush *= 1 + 2.33 * zone(x).tall;      // higher than she is, it takes in all of her side
  const v = hypot(x - me.x, z - me.z) / max(dt, 1e-3); me.x = x; me.z = z; me.still = ear.foot && v < 0.3 ? Math.min(1, me.still + dt / 1.8) : max(0, me.still - dt / 0.3); p.still = ear.foot ? 0.35 + 0.65 * me.still : S.mode === 'drive' && !ear.cab && abs(truck.speed) < 0.3 ? 0.3 : 0;      // flies come to whoever is there; for a mosquito one has to stand still
  if (!ferry) return p; const F = ferry, at = from(ear, F.point(0, 0, 0.3)), go = hypot(F.vx, F.vz); if (at.g > 0.1) p.raft = { ...at, v: go, sway: clamp(4 * abs(F.vy) + 3 * abs(F.wa) + 3 * abs(F.wb), 0, 1), hiss: min(1, F.hiss || 0) };
  truck.wheel.forEach((w, i) => { if (w.g.bed && w.contact) { p.w[i].kind = 0; p.w[i].deck = 1; } });      // to the other voices a plank of alloy is firm ground, not a bridge of logs
  if (S.helm) { const T = abs(F.throttle), stuck = T > 0.5 && go < 0.25 && F.aground > 900, q = F.point(0, -2.7, 0.4); me.cav += ((stuck ? 1 : 0) - me.cav) * Math.min(1, dt / (stuck ? 0.8 : 0.3)); p.boat = { ...from(ear, q), far: hypot(q[0] - x, q[2] - z), rpm: T ** 0.75 * (0.82 + 0.18 * clamp(go / 1.6, 0, 1)), load: T * (1 - 0.6 * me.cav), cav: T * me.cav, on: 1 }; } else me.cav = 0;
  return p;
}
