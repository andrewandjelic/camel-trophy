/* What only the Scimitar sounds like: belts of steel links, the gears that drive and steer them, the turret, the gun, and boots on armour plate.
 *
 * The belts are played link by link. Each link is caught by a tooth of the sprocket in front, laid down on the ground, run over by five wheels and folded round the idler behind, and slaps along the tops of the wheels on its way back.
 * No two links are worn alike, so each turn of a belt brings back the same limp, and a few pins are dry: they squeak whenever they are bent. The two belts never run at quite the same speed, so they beat against each other. In a bend they are dragged sideways and groan.
 * The gun is a blast wave, the gases roaring after it, and the hills throwing it back; then the barrel running out again, and the empty case falling on the deck.
 * None of it comes from a recording: how loud everything is, is ASSUMED. The real belts get some 9 dB louder with every doubling of her speed; here it is 6, or they would drown everything else on the road and be lost at a crawl. */
import { Bodies, Body, panel } from './metal.js';

const TAU = Math.PI * 2, PITCH = 0.11588, LINKS = 77, TEETH = 13;            // the belt of scimitar.js
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), K = (dt, t) => 1 - Math.exp(-dt / t), ramp = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// where along the belt a link meets something, in links from the sprocket; what rings there, how hard, for how long (ms). The wheels stand 0.6 m apart
const PLACES = [[0, 'link', 1, 0.75], [9.3, 'pad', 0.75, 1.2], [14.1, 'hull', 0.75, 7], [19.3, 'hull', 0.6, 7], [24.5, 'hull', 0.6, 7], [29.7, 'hull', 0.6, 7], [34.8, 'hull', 0.75, 7], [42.6, 'back', 0.8, 0.8]];

export default class Armour extends Bodies {
  constructor(sr, rnd) {
    super(sr, rnd); let own = 107; const mine = () => (own = (own * 16807) % 2147483647) / 2147483647, B = (...a) => new Body(sr, mine, ...a), link = () => panel(410, 5400, 12);      // this one's own belts and plates, the same every day
    const b = (this.b = {
      linkL: B('nose', link(), 0.045, 0.3, 1, 0, 0.5), linkR: B('nose', link(), 0.045, 0.3, 1, 0, 0.5), backL: B('tail', link(), 0.05, 0.3, 1, 0, 0.5), backR: B('tail', link(), 0.05, 0.3, 1, 0, 0.5),
      hull: B('mid', panel(46, 860, 13), 0.08, 1.8, 1, 0, 0.35), turret: B('rack', panel(112, 2700, 12), 0.035, 1, 1, 0, 0.4), breech: B('rack', panel(330, 5600, 11), 0.022, 0.35, 1, 0, 0.3), brass: B('nose', [1630, 2390, 3420, 4370, 5950], 0.011, 0.16, 1),
      wood: B('mid', [92, 133, 171, 236, 311, 402, 540, 717, 960, 1310, 1820], 0.06, 0.8, 1, 0, 0.6),
    }); this.list = Object.values(b); b.linkL.side = b.backL.side = 1; b.linkR.side = b.backR.side = -1; b.brass.side = 0.6;
    this.belts = [0, 1].map((s) => ({ s, u: 0, x: mine() * LINKS, flap: 1, wear: Float32Array.from({ length: LINKS }, () => 0.7 + 0.45 * mine() + 1.5 * mine() ** 12), dry: Array.from({ length: 4 }, () => mine() * LINKS | 0), note: [0, 0, 0, 0].map(() => 1350 + 1500 * mine()) }));
    const spot = () => ({ g: 1, pan: 0 }); this.at = { mid: spot(), nose: spot(), tail: spot(), rack: spot() }; this.fresh = true; this.jl = this.crank = 0; this.gear = 0;
    this.squeaks = Array.from({ length: 6 }, () => ({ T: 0, t: 0, f: 0, a: 0, ph: 0, l: 0, r: 0, rise: 0 })); this.wob = 0;
    this.mesh = [0, 1, 2, 3].map(() => ({ ph: 0, f: 0, a: 0, z: 0 }));      // engine to gearbox, steering, the two final drives
    this.bangs = Array.from({ length: 24 }, () => ({ on: false, wait: 0, t: 0, a: 0, l: 0, r: 0, hard: 0, dur: 0, tail: 0, f0: 0, f1: 0, fall: 0, z1: 0, z2: 0, h: 0 })); this.loud = false;
  }
  /** A shot, or what comes back of one: when (s), how loud, from where, how much of a blast wave is in front of it, how long it roars, and from how bright to how dull (Hz). */
  bang(wait, a, at, hard, dur, tail, f0, f1, fall) { const q = this.bangs.find((q) => !q.on); if (!q) return; const x = (at.pan + 1) * Math.PI / 4; Object.assign(q, { on: true, wait: Math.round(wait * this.sr), t: 0, a: a * at.g, l: Math.cos(x), r: Math.sin(x), hard, dur, tail, f0, f1, fall, z1: 0, z2: 0, h: 0 }); this.loud = true; }
  hit(name, a, o) {
    const { b, rnd: r } = this, at = { g: o?.g ?? 1, pan: o?.pan ?? 0 }, P = (body, J, ms, t = 0, crush = 0, here = true) => { if (here) body.at = at; this.push(body, J * a, ms, t, crush); };
    if (name === 'gun') {
      this.bang(0, 1.5 * a, at, 1, 0.05, 0.2, 5200, 260, 0.045); for (const [t, g] of [[0.5, 0.2], [0.85, 0.13], [1.45, 0.10], [2.3, 0.06]]) this.bang(t * (0.85 + 0.3 * r()), g * a, { g: 1, pan: 1.4 * r() - 0.7 }, 0, 0.16 + 0.1 * r(), 0.5, 900, 170, 0.12);
      P(b.hull, 6, 9, 0.002, 0, false); P(b.turret, 5, 2.5, 0.001, 0, false); P(b.breech, 1.6, 0.6, 0.03, 0, false); P(b.breech, 2, 0.8, 0.30 + 0.03 * r(), 0, false); P(b.turret, 2.2, 3, 0.31, 0, false);      // the barrel comes back, and runs out again
      let t = 0.52 + 0.08 * r(); for (let k = 0; k < 5; k++) { P(b.brass, 0.6 * 0.62 ** k, 0.2, t, 0, false); P(b.hull, 0.3 * 0.6 ** k, 2, t, 0, false); t += (0.16 + 0.05 * r()) * 0.72 ** k; }
    }
    if (name === 'shell') {
      this.bang(0, (o?.wood ? 0.5 : 0.8) * a, at, 0.7, 0.045, 0.1, o?.wood ? 3800 : 2400, 170, 0.03); if (!o?.wood) return;
      P(b.wood, 9, 0.7); for (let k = 0; k < 9; k++) P(b.wood, 2.4 * r() ** 2, 0.3 + 5 * r() ** 2, 0.004 + 0.32 * r() ** 1.6, r() < 0.5 ? 0.4 : 0);
    }
    if (name === 'clip') { P(b.breech, 0.35, 90, 0, 0.3); P(b.breech, 0.9, 0.5, 0.10); P(b.brass, 0.25, 0.2, 0.115); P(b.turret, 1.1, 1.6, 0.17); P(b.breech, 1.5, 0.7, 0.175); P(b.breech, 0.8, 0.4, 0.31 + 0.05 * r()); }
    if (name === 'hatch') { P(b.breech, 0.3, 0.5); P(b.turret, 0.3, 60, 0.02, 0.06); P(b.turret, 2.2, 2.2, 0.42); P(b.hull, 2, 8, 0.422); P(b.turret, 0.7, 1.8, 0.47); P(b.breech, 0.4, 0.5, 0.60 + 0.05 * r()); }
    if (name === 'boot') { P(b.turret, 1.8, 6); P(b.hull, 2.6, 13, 0.001); P(b.turret, 0.4, 40, 0.01, 0.12); }
  }
  /** s seconds of a squeak at f Hz. */
  squeak(q, f, s, a, rise = 0.05) { const v = this.squeaks.find((v) => v.T <= 0); if (!v || q.g * a < 1e-4) return; const x = (clamp(q.pan, -1, 1) + 1) * Math.PI / 4; Object.assign(v, { T: s, t: 0, f, a: a * q.g, ph: this.rnd(), l: Math.cos(x), r: Math.sin(x), rise }); }
  /** One belt, for n samples. ground: 1 hard, 0 deep clay. drag: how much it is pulled sideways. */
  belt(B, u, n, p, ground, drag) {
    const { b, rnd, at } = this, dt = n / this.sr, s = B.s ? 'R' : 'L'; B.u += (u - B.u) * K(dt, 0.025); const v = Math.abs(B.u), go = v * dt / PITCH; if (v < 0.01) return;
    const loud = 0.25 * (1 - Math.exp(-v / 0.6)), hard = clamp(1.25 * v ** -0.2, 0.62, 1.7), wet = 1 - 0.4 * p.wet * (1 - 0.5 * ground), near = { g: at.tail.g, pan: at.tail.pan + (B.s ? -1 : 1) * this.wide };
    for (const [off, name, J, ms] of PLACES) {
      const a = B.x + off, body = name === 'hull' ? b.hull : name === 'back' ? b['back' + s] : b['link' + s], f = name === 'pad' ? ground : name === 'link' || name === 'back' ? 0.55 + 0.45 * ground : 1;      // clay between the links takes the edge off them
      for (let k = Math.floor(a) + 1; k <= a + go; k++) {
        const l = ((k % LINKS) + LINKS) % LINKS, w = B.wear[l], when = ((k - a) + 0.07 * rnd()) / go * dt; this.push(body, loud * J * f * w * (0.82 + 0.36 * rnd()), ms * hard * (name === 'pad' ? 1.9 - 0.9 * ground : 1), when, 0, rnd() < 0.85); if (name === 'pad') this.push(b.hull, loud * 0.4 * w, 5, when, 0, true);
        if (name === 'back' && v < 9) { const d = B.dry.indexOf(l); if (d >= 0 && rnd() < 0.85 * wet) this.squeak(near, B.note[d] * (0.97 + 0.06 * rnd()), clamp(0.22 / (0.6 + v), 0.04, 0.26), 0.045 * wet * (0.5 + rnd()) * ramp(0.15, 0.9, v) * (1 - 0.6 * ramp(5, 9, v)), 0.12); }
      }
    }
    B.x = (B.x + go) % LINKS;
    if ((B.flap -= v * dt) < 0) { B.flap = 0.12 + 0.7 * rnd(); const J = loud * (0.4 + 0.9 * rnd() ** 2), t = dt * rnd(); this.push(b.hull, 0.55 * J, 5, t); this.push(b['back' + s], 0.7 * J, 0.8, t); this.push(b['link' + s], 0.4 * J, 0.7, t + 0.004 * rnd()); }      // the slack on top
    if (drag > 0.1 && rnd() < 4 * drag * dt * wet) this.squeak({ g: at.mid.g, pan: near.pan }, 430 + 900 * rnd() ** 1.5, 0.10 + 0.45 * rnd(), 0.040 * drag * (0.4 + rnd()) * wet, 0.18 * (rnd() - 0.3));
  }
  render(o, c, n, p) {
    const { b, at, rnd, sr, N, D } = this, t = p.track, dt = n / sr; let busy = !!t || this.np > 0 || this.loud; for (const B of this.list) busy = busy || B.live; if (!busy) { this.fresh = true; return; }
    for (const q in at) { const a = at[q], z = p[q], f = this.fresh ? 1 : K(dt, 0.02); a.g += (z.g - a.g) * f; a.pan += (z.pan - a.pan) * f; } if (this.fresh) this.jl = p.jolt; this.fresh = false; this.noise(n); this.wide = (p.w[0].pan - p.w[1].pan) / 2;
    if (t) {
      const w = p.w, apart = Math.abs(t.l - t.r), v = (Math.abs(t.l) + Math.abs(t.r)) / 2, drag = clamp(apart / (0.5 + 0.35 * v), 0, 1.5) * (1 - 0.5 * ramp(0.02, 0.1, w[0].soft + w[1].soft));
      for (const B of this.belts) { const F = w[B.s], R = w[B.s + 2]; this.belt(B, B.s ? t.r : t.l, n, p, 1 - ramp(0.004, 0.07, (F.sink + R.sink) / 2), F.air && R.air ? 0 : drag); }
      const jump = Math.abs(p.jolt - this.jl); this.jl += (p.jolt - this.jl) * K(dt, 0.06); if (jump > 3 && rnd() < Math.min(60, 4 * jump) * dt) { const J = 0.05 * Math.min(jump, 14) * (0.3 + rnd()), S = rnd() < 0.5 ? 'L' : 'R'; this.push(b['back' + S], J, 0.5, 0); this.push(b['link' + S], J * rnd(), 0.6, 0.02 * rnd()); }      // knocked about, everything on her rattles
      if (p.gear !== this.gear) { this.gear = p.gear; if (p.gear) { this.push(b.hull, 1.5, 9, 0.02); this.push(b.linkL, 0.16, 1.4, 0.025); this.push(b.linkR, 0.16, 1.4, 0.035); } }      // the next gear takes hold, and the slack in the belts goes with it
      if (t.turret > 0.02 && (this.crank -= t.turret * 40 * dt) < 0) { this.crank += 1; const J = 0.05 + 0.05 * rnd(); this.push(b.turret, 1.3 * J, 1.5, dt * rnd()); this.push(b.breech, 0.6 * J, 0.4, dt * rnd()); }      // two men at the cranks, tooth after tooth
      // the gears. How many teeth is ASSUMED; that the final drives sing in step with the belts is not
      const load = Math.min(1.2, Math.abs(p.tq)), e = p.rpm / 60, G = [[e * 23, (p.on ? 0.0024 : 0) * (0.25 + load) * (e / 40) ** 1.2], [apart / PITCH / TEETH * 118, 0.010 * ramp(0.2, 1.6, apart)], ...[t.l, t.r].map((u) => [Math.abs(u) / PITCH / TEETH * 57, 0.024 * (0.35 + 0.65 * load) * Math.min(1.4, (Math.abs(u) / 10) ** 0.9)])];
      G.forEach(([f, a], i) => {
        const m = this.mesh[i], x = (clamp(at.mid.pan + (i < 2 ? 0 : i === 2 ? 1 : -1) * this.wide, -1, 1) + 1) * Math.PI / 4, g = 1.414 * at.mid.g, l = g * Math.cos(x), r = g * Math.sin(x), z = i === 1 ? 118 : i ? 57 : 23, df = (f - m.f) / n, da = (Math.min(1, f / 60) * a - m.a) / n; if (m.a < 1e-6 && a < 1e-6) { m.f = f; return; }
        for (let j = 0; j < n; j++) { m.f += df; m.a += da; m.ph += m.f / sr; if (m.ph >= z) m.ph -= z; const q = TAU * m.ph, y = m.a * (Math.sin(q) + 0.5 * Math.sin(2 * q + 1) + 0.24 * Math.sin(3 * q)) * (1 + 0.28 * Math.cos(q / z) + 0.16 * Math.cos(3 * q / z + 1) + 0.6 * D[j]); o[0][j] += y * l; o[1][j] += y * r; }
      });
    }
    for (const v of this.squeaks) if (v.T > 0) {
      const g = 1.414 * v.a; for (let i = 0; i < n; i++) { v.t += 1 / sr; const x = v.t / v.T; if (x >= 1) { v.T = 0; break; } this.wob += (N[i] - this.wob) * 0.01; v.ph += v.f * (1 + v.rise * x + 0.5 * this.wob) / sr; if (v.ph >= 1) v.ph -= 1; const q = TAU * v.ph, y = g * Math.min(1, 6 * x, 2.5 * (1 - x)) * (Math.sin(q) + 0.55 * Math.sin(2 * q) + 0.35 * Math.sin(3 * q) + 0.2 * Math.sin(5 * q)) * (0.8 + 0.7 * D[i]); o[0][i] += y * v.l; o[1][i] += y * v.r; }
    }
    if (this.loud) this.blast(o, n); this.pour(n); this.ring(o, c, n, 0, at, this.wide);
  }
  blast(o, n) {
    const { sr, N } = this; this.loud = false;
    for (const q of this.bangs) if (q.on) {
      this.loud = true; if (q.wait >= n) { q.wait -= n; continue; } const k = 1 - Math.exp(-TAU * (q.f1 + (q.f0 - q.f1) * Math.exp(-q.t / q.fall)) / sr), up = 0.55 / Math.sqrt(k), kh = 1 - Math.exp(-TAU * 45 / sr), T = 0.0026, hiss = q.hard ? 0.001 : 0.05;
      for (let i = q.wait; i < n; i++) {
        const t = q.t; q.t += 1 / sr; q.z1 += (N[i] - q.z1) * k; q.z2 += (q.z1 - q.z2) * k; let y = up * q.z2 * (1 - Math.exp(-t / hiss)) * (0.85 * Math.exp(-t / q.dur) + 0.15 * Math.exp(-t / q.tail));
        if (q.hard && t < 0.4) { const x = t / T, z = (t - 0.0045) / T; y += q.hard * ((1 - x) * Math.exp(-1.5 * x) + (z > 0 ? 0.5 * (1 - z) * Math.exp(-1.2 * z) : 0) + 0.65 * Math.sin(TAU * 57 * t) * Math.exp(-t / 0.10) + 0.45 * Math.sin(TAU * 91 * t) * Math.exp(-t / 0.06)); }
        q.h += (y - q.h) * kh; y = (y - q.h) * q.a * 1.414; o[0][i] += y * q.l; o[1][i] += y * q.r;
      }
      q.wait = 0; if (q.t > 6 * Math.max(q.dur, q.tail)) q.on = false;
    }
  }
}
