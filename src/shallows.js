/* How wet it is where a wheel stands. The game used to ask only how deep the tyre itself was in the still water (W.wade > 2 cm). So on the wet edge of the lake, in a puddle a finger deep and wherever a wave had just run up the sand, dry sand and dust flew; and what was thrown up on the last metre of dry beach went on over the water with her. sand.js, dust.js and fx.js ask here now.
 * Pure arithmetic. The waves of the lake are known only where they are drawn (road/water.js puts film() into world.water); in tools/ the lake lies still. */
import { smooth } from './world.js';
const O = { deep: 0, wet: 0, reach: 0 };
/** For a wheel: deep: m of water over the ground there, with the wave that is running up just now. wet: 1 in water, and on the sand as far as waves or the damp get, 0 where it is dry. */
export function shallows(w, W) {
  const x = W.c[0], z = W.c[2], y = w.waterY(x, z); O.deep = O.wet = 0; if (y < -1e8) return O; const up = Math.min(W.g.h ?? 1e9, W.c[1] - 0.36) - y; O.reach = 0.12; const film = w.water?.film?.(x, z, O) || 0; O.deep = Math.max(0, film - up); O.wet = O.deep > 0.004 ? 1 : 1 - smooth(0.9 * O.reach, 1.25 * O.reach + 0.06, up); return O;
}
/** Whether what flies from x, z with the speed vx, vz comes down in water: 1 it does, 0 there is none. Looked at a third of a second and most of a second further on. */
export function over(w, x, z, vx, vz) { if (w.waterY(x + 0.8 * vx, z + 0.8 * vz) < -1e8) return 0; for (const t of [0.35, 0.8]) { const X = x + t * vx, Z = z + t * vz; if (w.height(X, Z) < w.waterY(X, Z) + 0.01) return 1; } return 0; }
