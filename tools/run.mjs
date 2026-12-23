/* A patient driver takes the whole route: backs up and tries again when stuck, winches when that fails. */
import { world, VESim, drive } from './test_physics.mjs'; import { Truck } from '../src/vehicle.js'; import { ROUTE } from '../src/world.js';
const w = world(), t = new Truck(w, VESim); w.bridge.laid = 6; t.place(40); let time = 0, s = 40, log = [];
for (let leg = 0; leg < 60 && s < ROUTE.finish; leg++) {
  w.wet = s > 860 ? 0.8 : 0.35; const kmh = s < 140 ? 25 : 10, r = drive(t, w, 12, kmh, { gear: 2, until: ROUTE.finish, d: s > 680 && s < 800 ? 0.3 : 0 }); time += 12; if (r.bad) { log.push('BAD'); break; }
  if (t.up < 0.5) { log.push(`rolled at ${r.s.toFixed(0)}`); t.place(r.s + 6); s = r.s + 6; continue; }
  if (r.s < s + 4) { const a = w.at(r.s + 22, 2.2); t.hook({ x: a.x, y: w.height(a.x, a.z) + 1, z: a.z }, 2); t.winch.power = 1; const q = drive(t, w, 60, 3, { gear: 1, until: r.s + 15 }); t.unhook(); t.winch.power = 0; time += 60; log.push(`winch ${r.s.toFixed(0)}->${q.s.toFixed(0)}`); s = q.s; } else s = r.s;
}
console.log(log.join('\n')); console.log('at', s.toFixed(0), 'after', (time / 60).toFixed(1), 'min, damage', t.damage.toFixed(0));
