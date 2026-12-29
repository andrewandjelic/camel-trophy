/* What one sees fly round whoever of the convoy is on a trial just now: mud from a wheel that spins, dust, the bow wave and the spray of a ford, black smoke when he puts his foot down; and the cable, if he hangs on one. Only the one that is nearest to the eye gets all that (Caravan.star), and it goes through the same rings of drops and puffs as hers, so there is nothing new to draw but one cable.
 *   const tries = new Tries(fx, splash, dust); tries.update(caravan, dt, dry, rain, wet)      // once a picture, after her own */
import { clamp } from './world.js';
export class Tries {
  constructor(fx, splash, dust) {
    this.fx = Object.assign(Object.create(fx), { acc: [0, 0, 0, 0, 0, 0] }); this.splash = splash && Object.assign(Object.create(splash), { acc: [0, 0, 0, 0], v: 0, power: 0, was: 0, air: 0, quiet: 0, edge: null, damp: -99, add: (...a) => splash.add(...a) }); this.dust = dust; this.line = fx.tube(30, 0.0065); this.who = null; this.all = fx; this.hers = splash;      // acc and the like: what has been thrown so far is counted for him alone, the rings are hers
  }
  update(c, dt, dry, rain, wet) {
    const T = c?.star(), { fx, splash } = this; if (this.hers) this.hers.star = T; if (T && dt > 0) { if (T !== this.who) { this.who = T; fx.acc.fill(0); if (splash) { splash.acc.fill(0); splash.v = Math.hypot(T.v[0], T.v[2]); splash.power = splash.air = splash.was = 0; splash.edge = null; splash.damp = -99; } } fx.truck(T, dt, wet); if (splash && (T.depth > 0.05 || splash.T - splash.damp < 28)) splash.truck(T, dt); this.dust?.truck(T, dt, dry, rain); }
    let out = false; if (T) c.wires((i, x, y, z) => { if (out) return; const t = c.body3(i); if (Math.hypot(t.p[0] - T.p[0], t.p[2] - T.p[2]) > 1) return; const pull = clamp(0.3 + c.rows[i * 32 + 18], 0, 1); this.all.cable(this.line, t.point(t.S.lead), [x, y, z], 0.03, 1500 + 16000 * pull); out = true; }); this.line.visible = out;      // it hangs a little between two pulls of the winch
  }
}
