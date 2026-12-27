/* What gives way beside the road: bamboo canes, boards on stakes, the tall poles of a banner, empty drums. main.js calls them by name: hit('cane' | 'reed' | 'plank' | 'drum', how hard, { g, pan }).
 * Built like the bodywork (metal.js): a blow of some length goes into a body, and the body answers with its own notes. A cane is a tube shut by its knots: short, dry, high, 20 dB down after 30 to 40 ms. A drum is a big thin can full of air: a boom between 90 and 400 Hz, clanging hoops and lids over it, and it rings on for some four tenths of a second.
 * All notes and all loudness ASSUMED, by ear memory and by what tubes and cans of that size have to sound like; nobody has compared them yet. */
import { Bodies, Body, panel } from './metal.js';
const RING = [92, 131, 178, 236, 318, 402, 530, 668, 845, 1060, 1390, 1820, 2450, 3300];
export default class Knocks extends Bodies {
  constructor(sr, rnd) {
    super(sr, rnd); let own = 1991; const mine = () => (own = (own * 16807) % 2147483647) / 2147483647, B = (...a) => new Body(sr, mine, ...a);
    this.b = { cane: B('mid', [870, 1420, 2130, 2890, 3950, 5200], 0.045, 0.10, 1, 0, 0.5), reed: B('mid', [265, 420, 655, 930, 1380, 1990, 2900], 0.05, 0.25, 1, 0, 0.5), ply: B('mid', panel(140, 1900, 10), 0.085, 0.7, 1, 0, 0.7), drum: B('mid', RING, 0.016, 0.7, 1, 0, 0.35) }; this.list = Object.values(this.b); this.at = { mid: { g: 1, pan: 0 } };      // where the last blow was: what has already fallen silent and is struck once more by a late splinter asks for it, and without an answer the whole sound thread stopped
    const d = this.b.drum; for (let k = 0; k < d.n; k++) { const f = RING[k], r = Math.exp(-(Math.PI * d.loss * f / (1 + f / 2500) + 4) / sr); d.a1[k] = 2 * r * Math.cos(2 * Math.PI * f / sr); d.a2[k] = -r * r; }      // no bolts and no straps hold it, so it loses less than what sits on a truck
  }
  hit(name, a, o) {
    const { b, rnd: r } = this, at = this.at.mid = { g: o?.g ?? 1, pan: o?.pan ?? 0 }, soft = Math.max(a, 0.05) ** -0.2, P = (body, J, ms, t = 0, crush = 0) => { body.at = at; this.push(body, J * a, ms * soft, t, crush); };
    if (name === 'cane') { P(b.cane, 7.5, 0.35); P(b.cane, 3.2, 0.3, 0.006 + 0.005 * r()); P(b.reed, 2.3, 1.2); if (a > 0.4) for (let k = 0; k < 3; k++) P(b.cane, 2.6 * r(), 0.25, 0.012 + 0.05 * r(), 0.5); }      // struck hard, it splinters. It costs points, so it has to be heard over her engine
    if (name === 'reed') { P(b.reed, 3.4, 0.9); P(b.cane, 1.0, 0.4, 0.002); P(b.reed, 1.4, 1.3, 0.02 + 0.03 * r()); }
    if (name === 'plank') { P(b.ply, 3.6, 2.2); P(b.ply, 1.6, 1.2, 0.010 + 0.015 * r()); P(b.reed, 1.3, 0.8, 0.003); P(b.cane, 0.8, 0.35, 0.016 + 0.02 * r()); }
    if (name === 'drum') { P(b.drum, 3.2, 2.6); P(b.drum, 1.1, 0.6, 0.002); P(b.drum, 0.9, 1.4, 0.035 + 0.04 * r()); }
  }
  render(o, c, n) { let busy = this.np > 0; for (const B of this.list) busy = busy || B.live; if (!busy) return; this.noise(n); this.pour(n); this.ring(o, c, n, 0, this.at, 0); }
}
