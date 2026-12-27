/* What one touches in 1986, apart from the truck: the raft (its alloy planks, its rubber, the river round it, the bubbles of its motors), a drowned tree, a post in the night, a termite hill, the spare wheel and its strap.
 * hit(name, how hard, { g, pan }): 'ramp' (alloy planks let down on the bank or pulled up), 'snag' (rubber against a drowned tree), 'bell' (two quick knocks on a dry wooden post: here it is, or: through), 'mound' (a termite hill as high as a knee bursts: thick, dry, hollow clay, and then its crumbs), 'wheel' (the spare drops on sand; out: 1, it comes out of it like a cork), 'strap' (pulled tight; off: 1, undone). The spade in wet sand is in mud.js: 'dig' with sand: 1.
 * p.raft: { g, pan, v: m/s through the water, sway: how much it rocks, 0 to 1 }; p.w[i].deck: 1 while that wheel stands on its planks; p.boat: its motor (outboard.js).
 * Built like the bodywork (metal.js): pushes of some length go into bodies that answer with their own notes; the water is that of water.js, bubble by bubble. All notes and all loudness ASSUMED, after what things of that size and stuff have to sound like; nobody has compared them yet. */
import { Bodies, Body, panel } from './metal.js'; import Water from './water.js';
const DRY = { wade: 0, vf: 0, slip: 0, om: 0, g: 1, pan: 0 }, HERE = { g: 1, pan: 0 }, POST = [402, 905, 1490, 2260, 3180, 4400], POT = [205, 338, 512, 760, 1080, 1540];
export default class Gear extends Bodies {
  constructor(sr, rnd) {
    super(sr, rnd); let own = 1986; const mine = () => (own = (own * 16807) % 2147483647) / 2147483647, B = (...a) => new Body(sr, mine, 'here', ...a);
    this.b = { plank: B(panel(235, 4300, 13), 0.021, 0.45, 1, 0, 0.35), frame: B(panel(96, 1500, 10), 0.045, 1.2, 1, 0, 0.2), tube: B([54, 83, 121, 168, 239, 342, 480], 0.17, 1.7, 1), post: B(POST, 0.036, 0.16, 1, 0, 0.3), grit: B([520, 860, 1450, 2300, 3700, 5600], 0.5, 0.3, 1, 0, 0.8), thud: B([47, 71, 104, 152, 230], 0.30, 1.4, 1), web: B([610, 980, 1480, 2250, 3300], 0.16, 0.3, 1, 0, 0.6), buckle: B([1850, 2740, 3960, 5300, 7100], 0.018, 0.08, 1), pot1: B(POT, 0.085, 0.45, 1, 0, 0.5), pot2: B(POT, 0.085, 0.45, 1, 0, 0.5), pot3: B(POT, 0.085, 0.45, 1, 0, 0.5) };
    this.list = Object.values(this.b); this.at = { here: HERE }; this.turn = 0; this.water = new Water(sr, rnd); this.q = { w: [DRY, DRY, DRY, DRY], river: { g: 0, pan: 0 }, on: 0, cab: 0, v: 0, depth: 0, pipe: -1, load: 0, rpm: 0, wash: 0, mid: HERE, nose: HERE, tail: HERE }; this.w = [0, 1, 2, 3].map(() => ({ on: 0, x: 0, step: 0.2 })); this.next = 1; this.creak = 2;
  }
  hit(name, a, o) {
    const { b, rnd: r } = this, at = { g: o?.g ?? 1, pan: o?.pan ?? 0 }, soft = Math.max(a, 0.05) ** -0.2, P = (body, J, ms, t = 0, crush = 0) => { body.at = at; this.push(body, J * a, crush ? ms : ms * soft, t, crush); };
    if (name === 'ramp') { P(b.frame, 0.6, 180, 0, 0.35); P(b.plank, 0.35, 150, 0.03, 0.5); for (const [t, k] of [[0.20, 0.5], [0.34, 1], [0.41, 0.45], [0.50, 0.7], [0.62, 0.22]]) { P(b.plank, 1.1 * k * (0.8 + 0.4 * r()), 0.45, t + 0.02 * r()); P(b.frame, 1.4 * k, 1.6, t + 0.001); } P(b.thud, 3.4, 14, 0.345); }      // it slides over the cross ladders, drops, and rocks on its edges
    if (name === 'snag') { P(b.tube, 11, 26); P(b.tube, 5, 34, 0.09 + 0.03 * r()); P(b.thud, 4, 18, 0.004); P(b.frame, 1.1, 5, 0.012); for (let k = 0, t = 0.05; k < 9; k++) { P(b.web, 0.32 * (1 - k / 10), 2.2, t, 0.4); t += 0.016 + 0.012 * r(); } this.slosh(0.7 * a, at); }      // rubber gives and springs back; and it squeaks along the wood
    if (name === 'bell') { const f = 0.97 + 0.06 * r(); POST.forEach((h, k) => b.post.tune(k, h * f)); P(b.post, 5.0, 0.9); P(b.post, 1.9, 2.6, 0.001); P(b.post, 4.0, 0.8, 0.128 + 0.012 * r()); P(b.post, 1.5, 2.4, 0.130); P(b.post, 0.7, 30, 0.002, 0.10); }
    if (name === 'mound') {      // a dull crack that breaks into two or three, all within 70 ms; then crumbs, bigger ones first. Every hill has a pitch of its own
      const pot = [b.pot1, b.pot2, b.pot3][this.turn = (this.turn + 1) % 3], f = 0.80 + 0.45 * r(); POT.forEach((h, k) => pot.tune(k, h * f * (0.96 + 0.08 * r()))); P(pot, 3.4, 2.0); P(pot, 1.8, 13, 0.001, 0.55); P(pot, 2.1 * (0.5 + 0.5 * r()), 1.1, 0.014 + 0.010 * r()); P(pot, 1.4 * r(), 0.8, 0.034 + 0.014 * r()); P(b.thud, 1.9, 9);
      for (let k = 0; k < 9 + 8 * a; k++) { const u = r(); P(b.grit, 0.42 * (0.25 + r() ** 2) * (1.2 - u), 0.5 + 1.2 * r(), 0.075 + 0.27 * u ** 1.3); } P(b.grit, 0.34, 90, 0.07, 0.75);
    }
    if (name === 'wheel') { if (o?.out) { P(b.thud, 11, 17); P(b.tube, 3, 12, 0.004); P(b.grit, 5, 190, 0.01, 0.85); P(b.thud, 5, 15, 0.30); for (let k = 0; k < 10; k++) P(b.grit, 0.9 * r(), 1, 0.12 + 0.4 * r()); } else { P(b.thud, 7, 17); P(b.tube, 1.6, 7, 0.002); P(b.buckle, 0.10, 0.4, 0.004); P(b.grit, 1.3, 75, 0.004, 0.8); P(b.thud, 2.2, 15, 0.17 + 0.03 * r()); P(b.grit, 0.6, 60, 0.18, 0.8); } }
    if (name === 'strap') {
      if (o?.off) { P(b.buckle, 1.0, 0.3); P(b.buckle, 0.6, 0.25, 0.035); P(b.web, 1.5, 150, 0.05, 0.6); P(b.frame, 1.7, 4, 0.34); P(b.thud, 1.3, 10, 0.342); return; }      // and the wheel comes off the thin sheet of the bonnet
      let t = 0; for (let k = 0; k < 2; k++) { P(b.web, 1.5, 125, t, 0.55 + 0.2 * k); t += 0.23; } for (let k = 0; k < 13; k++) { P(b.web, 0.55 + 0.05 * k, 1.3, t); P(b.frame, 0.12, 1, t); t += 0.019 - 0.0007 * k; } P(b.buckle, 1.2, 0.3, t + 0.03); P(b.buckle, 0.7, 0.25, t + 0.055);      // two pulls, the last of them creaks, and the buckle snaps shut
    }
  }
  /** A small wave claps under a tube: a hollow gulp and what runs back. */
  slosh(a, at) { const r = this.rnd; this.water.once(a, 0, 0.014, 0.06 + 0.05 * r(), 800, 190, 1700, 0.13, 0.05, 480, at.pan, 0.25, 0, 78 + 60 * r()); this.water.once(0.7 * a, 0.08 + 0.08 * r(), 0.05, 0.16 + 0.12 * r(), 700, 420, 2800, 0.055, 0.018, 1500, at.pan, 0.4); }
  render(o, c, n, p) {
    const { b, rnd: r, q, w } = this, s = p.raft, dt = n / this.sr, quiet = p.rest; if (s && !quiet) {
      const at = this.near = { g: s.g, pan: s.pan }, v = s.v || 0; if ((this.next -= dt * (0.55 + 2.4 * Math.min(1.6, v) + 1.8 * (s.sway || 0))) < 0) { this.next = 0.15 - 0.85 * Math.log(1 - r() * 0.97); const side = { g: s.g, pan: Math.max(-1, Math.min(1, s.pan + 0.9 * (r() - 0.5))) }; this.slosh(s.g * (0.12 + 0.30 * r() ** 2) * (0.75 + 0.5 * Math.min(1.5, v) + 0.4 * (s.sway || 0)), side); if (r() < 0.35) { b.tube.at = side; this.push(b.tube, 1.6 + 2 * r(), 22 + 14 * r()); } }
      const m = p.boat; q.on = m?.on && m.live !== 0 ? 1 : 0; q.rpm = q.on ? 500 + 900 * m.rpm : 0; q.load = q.on ? 0.06 + 0.5 * m.rpm : 0; q.pipe = q.on ? 0.10 : -1; q.tail = m && q.on ? { g: 0.55 * m.g, pan: m.pan } : HERE; q.wash = 0.055 * Math.min(1.3, v) ** 1.5; q.nose = at;
    } else { q.on = 0; q.pipe = -1; q.wash = 0; }
    if (!quiet) for (let i = 0; i < 4; i++) {      // her wheels on the planks: a clank when one comes on to them, then every cross ladder, and the whole of it creaks under her
      const d = p.w?.[i], W = w[i]; if (!d?.deck) { W.on = 0; continue; } const v = Math.abs(d.vf || 0), at = { g: d.g, pan: d.pan }, hard = Math.min(1, 0.35 + 0.45 * v) * Math.min(1.2, (d.N || 0) / 6000 + 0.3); if (!W.on) { W.on = 1; W.x = 0; b.plank.at = b.frame.at = at; this.push(b.plank, 1.5 * hard, 0.7); this.push(b.frame, 2.6 * hard, 2.2, 0.001); this.push(b.plank, 0.7 * hard, 0.5, 0.045 + 0.03 * r()); this.push(b.frame, 0.9 * hard, 1.5, 0.05 + 0.03 * r()); }
      W.x += v * dt; if (W.x > W.step) { W.x = 0; W.step = 0.24 + 0.34 * r(); b.plank.at = b.frame.at = at; this.push(b.frame, 1.1 * hard * (0.4 + r()), 2.4); if (r() < 0.5) this.push(b.plank, 0.42 * hard * r(), 0.6, 0.004 + 0.02 * r()); if (r() < 0.45) for (let k = 0, t = 0.02; k < 5; k++) { this.push(b.frame, 0.35 * hard, 1.8, t, 0.25); t += 0.017 + 0.010 * r(); } }
    }
    if (s && !quiet && (this.creak -= dt * (0.4 + 1.6 * (s.sway || 0) + 0.5 * (s.v || 0))) < 0) { this.creak = 1.2 + 3.4 * r(); b.frame.at = b.web.at = this.near; let t = 0; for (let k = 0; k < 6 + 6 * r(); k++) { this.push(r() < 0.6 ? b.web : b.frame, 0.10 + 0.14 * r(), 1.6, t, 0.2); t += 0.022 + 0.018 * r(); } }      // alloy on wet rubber, whenever a wave lifts it
    this.water.render(o, c, n, q); let busy = this.np > 0; for (const B of this.list) busy = busy || B.live; if (!busy) return; this.noise(n); this.pour(n); this.ring(o, c, n, 0, this.at, 0);
  }
}
