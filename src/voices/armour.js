/* What only the Scimitar sounds like: belts of steel links, the gears that drive and steer them, the turret, the gun, and boots on armour plate.
 *
 * A belt is a heavy chain, and it hops: a link comes down on the sprocket, the idler or the wheels, steel on steel, the blow throws the belt off again, and it takes 130 to 240 ms to come back. So what is heard is blow after blow, and hardly more of them at speed than at a walk, however many links go by.
 * What makes it heavy steel: low notes that ring longer than the high ones, and knocks that differ. The version before had quick knocks round 2000 Hz, all much alike and dying evenly, and the owner heard glass. No two links are worn alike either, so each turn of a belt brings back the same limp.
 * Between the blows the pins chatter, and in a bend the links grind sideways over the ground and along the wheels. Nothing squeaks: dry pins do in some films, but the owner only heard a squeak that did not belong there.
 * The real Scimitar runs on rubber, pads, tyres and bushes, and hardly clanks at all. A tank has to, so this one has the bare steel belts of an older one.
 * The gun is a blast wave, the gases roaring after it, and the hills throwing it back; then the barrel running out again, and the empty case falling on the deck.
 * None of it comes from a recording: how loud everything is, is ASSUMED. The belts hit about as hard at a walk as flat out, and harder the more the engine pulls on them, so that they are heard over it. */
import { Bodies, Body, panel } from './metal.js';

const TAU = Math.PI * 2, PITCH = 0.11588, LINKS = 77, TEETH = 13;            // the belt of scimitar.js
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), K = (dt, t) => 1 - Math.exp(-dt / t), ramp = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// what a link strikes and what rings with it: four sizes of steel, from the idler wheel down to a single link, so that two knocks in a row hardly ever have the same pitch. Size 1 rings strongest round 600 Hz: tracks and heavy steel do so between 250 and 1000 in the films, bottles from 2000 up
const SIZE = [0.45, 0.68, 1.00, 1.50], CRACK = [900, 2300, 4800];

export default class Armour extends Bodies {
  constructor(sr, rnd) {
    super(sr, rnd); const dice = (own) => () => (own = (own * 16807) % 2147483647) / 2147483647, mine = dice(107), plate = dice(1116749332), B = (...a) => new Body(sr, mine, ...a), P = (...a) => new Body(sr, plate, ...a);      // this one's own belts and plates, the same every day
    const b = (this.b = {
      hull: P('mid', panel(46, 860, 13), 0.08, 1.8, 1, 0, 0.35), turret: P('rack', panel(112, 2700, 12), 0.035, 1, 1, 0, 0.4), breech: P('rack', panel(330, 5600, 11), 0.022, 0.35, 1, 0, 0.3), brass: P('nose', [1630, 2390, 3420, 4370, 5950], 0.011, 0.16, 1),
      wood: P('mid', [92, 133, 171, 236, 311, 402, 540, 717, 960, 1310, 1820], 0.06, 0.8, 1, 0, 0.6),
    }); this.steel = [1, -1].map((side) => SIZE.map((q, i) => {
      let f = 215 * q; const F = Array.from({ length: 20 }, () => (f += (60 + 190 * mine()) * q ** 0.25)), s = B(['tail', 'mid', 'nose', 'mid'][i], F, 0.02, 0.6, 1, 0, 1); s.side = side; s.f = F; F.forEach((f, k) => (s.w[k] *= 0.16 + 0.9 * Math.exp(-(Math.log2(f / 600 / q) ** 2) / 1.2)));
      CRACK.forEach((f, k) => { const r = Math.exp(-Math.PI * f * q / 2 / sr); s.h.set([2 * r * Math.cos(TAU * f * q / sr), -r * r, 0.30, Math.exp(-85 / sr)], 4 * k); }); return s;
    })); this.list = [...Object.values(b), ...this.steel.flat()]; b.brass.side = 0.6;
    this.belts = [0, 1].map((s) => ({ s, u: 0, x: mine() * LINKS, hop: 0, wear: Float32Array.from({ length: LINKS }, () => 0.55 + 0.6 * mine() + 0.85 * mine() ** 9), tone: Float32Array.from({ length: LINKS }, () => 0.92 + 0.16 * mine()), kind: Uint8Array.from({ length: LINKS }, () => 4 * mine()) })); this.pull = this.calm = 0;
    const spot = () => ({ g: 1, pan: 0 }); this.at = { mid: spot(), nose: spot(), tail: spot(), rack: spot() }; this.fresh = true; this.jl = this.crank = 0; this.gear = 0;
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
  /** One blow of a link: the steel rings, the low notes for a third of a second and the high ones a tenth, the hull thuds under it, and a lighter piece rattles after. */
  blow(B, l, J, soft, t, i = B.kind[l]) {
    const { rnd } = this, m = this.steel[B.s][i], q = SIZE[i]; for (let k = 0; k < m.n; k++) { const f = m.f[k] * B.tone[l], r = Math.exp(-(6 + 0.56 * Math.sqrt(f)) / this.sr); m.a1[k] = 2 * r * Math.cos(TAU * f / this.sr); m.a2[k] = -r * r; }
    J *= q ** -0.4; this.push(m, J, (0.24 + 0.26 * rnd()) * q ** -0.7 + 1.5 * soft, t); this.push(this.b.hull, 1.5 * J, 3, t);
    if (rnd() < 0.35) this.push(this.steel[B.s][(i + 1 + 3 * rnd() | 0) % 4], J * (0.12 + 0.25 * rnd()), 0.3 + soft, t + 0.012 + 0.03 * rnd());
  }
  /** One belt, for n samples. ground: 1 hard, 0 deep clay or under water. drag: how much it is pulled sideways, which twists the links and makes them strike harder. */
  belt(B, u, n, p, ground, drag) {
    const { rnd } = this, dt = n / this.sr; B.u += (u - B.u) * K(dt, 0.025); const v = Math.abs(B.u), go = v * dt / PITCH; if (v < 0.01) return;
    const loud = 0.54 * (1 - Math.exp(-(v + 0.5 * drag) / 1.1)) * (1 + 0.9 * Math.min(1, Math.max(Math.abs(p.tq), 0.5 * drag))) * (0.75 + 0.25 * ground), soft = 0.12 * (1 - ground), chat = 0.05 / (1 + v / 9); B.hop -= dt;
    for (let k = Math.floor(B.x) + 1; k <= B.x + go; k++) {
      const l = ((k % LINKS) + LINKS) % LINKS, when = (k - B.x) / go * dt; this.push(this.steel[B.s][k & 3], loud * chat * B.wear[l] * (0.5 + rnd()), 0.3 + soft, when + 0.002 * rnd());
      if (B.hop <= 0) { this.blow(B, l, loud * B.wear[l] * (0.7 + 0.6 * rnd()), soft, when + 0.5 * rnd() * PITCH / Math.max(v, 1)); B.hop = rnd() < 0.22 ? 0.040 + 0.030 * rnd() : 0.13 + 0.11 * rnd(); }
    }
    B.x = (B.x + go) % LINKS;
    // dragged sideways, the horns grind along the wheels: a run of small knocks close together. One long push whistles in the links' own notes
    if (drag > 0.1 && rnd() < 5 * drag * dt) for (let k = 4 + 8 * rnd() | 0, d = dt * rnd(), a = loud * 0.17 * drag * (0.4 + rnd()); k > 0; k--, d += 0.003 + 0.009 * rnd()) this.push(this.steel[B.s][4 * rnd() | 0], a * (0.5 + rnd()), 0.25 + 0.2 * rnd(), d);
  }
  /** The slack runs through the belts from front to back, faster and faster, until the last link is snatched tight. */
  run(J) {
    const { rnd } = this; if (this.calm > 0) return; this.calm = 0.4;
    for (const B of this.belts) for (let k = 0, m = 5 + 2 * rnd() | 0, t = 0.015 * rnd(); k < m; k++) { this.blow(B, (B.x + k | 0) % LINKS, J * (k === m - 1 ? 1.3 : 0.4 + 0.5 * k / m) * (0.8 + 0.4 * rnd()), 0, t); t += (0.055 - 0.035 * k / m) * (0.75 + 0.5 * rnd()); }
  }
  render(o, c, n, p) {
    const { b, at, rnd, sr, D } = this, t = p.track, dt = n / sr; let busy = !!t || this.np > 0 || this.loud; for (const B of this.list) busy = busy || B.live; if (!busy) { this.fresh = true; return; }
    for (const q in at) { const a = at[q], z = p[q], f = this.fresh ? 1 : K(dt, 0.02); a.g += (z.g - a.g) * f; a.pan += (z.pan - a.pan) * f; } if (this.fresh) this.jl = p.jolt; this.fresh = false; this.noise(n); this.wide = (p.w[0].pan - p.w[1].pan) / 2; { const near = 1 - 0.45 * ramp(1.2, 2.4, at.mid.g); for (const s of this.steel) for (const B of s) B.out = near; }      // with your head out of the hatch they are right below you
    if (t) {
      const w = p.w, apart = Math.abs(t.l - t.r), v = (Math.abs(t.l) + Math.abs(t.r)) / 2, drag = clamp(apart / (0.5 + 0.35 * v), 0, 1.5) * (1 - 0.5 * ramp(0.02, 0.1, w[0].soft + w[1].soft));
      for (const B of this.belts) { const F = w[B.s], R = w[B.s + 2]; this.belt(B, B.s ? t.r : t.l, n, p, (1 - ramp(0.004, 0.07, (F.sink + R.sink) / 2)) * (1 - ramp(0.2, 0.9, p.depth)), F.air && R.air ? 0 : drag); }
      const jump = Math.abs(p.jolt - this.jl); this.jl += (p.jolt - this.jl) * K(dt, 0.06); if (jump > 3 && rnd() < Math.min(25, 2 * jump) * dt) this.blow(this.belts[2 * rnd() | 0], LINKS * rnd() | 0, 0.03 * Math.min(jump, 14) * (0.3 + rnd()), 0, 0.01 * rnd());      // knocked about, everything on her rattles
      if (p.gear !== this.gear) { this.gear = p.gear; if (p.gear) { this.push(b.hull, 1.5, 9, 0.02); this.run(0.08 + 0.14 * Math.min(1, v / 1.5)); } }      // the next gear takes hold, and the slack in the belts goes with it
      this.calm -= dt; { const pull = p.tq > 0.15 ? 1 : p.tq < -0.08 || p.brake > 0.3 ? -1 : 0; if (pull && pull !== this.pull) { if (v > 0.4) this.run(pull < 0 ? 0.26 : 0.16); this.pull = pull; } }
      if (t.turret > 0.02 && (this.crank -= t.turret * 40 * dt) < 0) { this.crank += 1; const J = 0.05 + 0.05 * rnd(); this.push(b.turret, 1.3 * J, 1.5, dt * rnd()); this.push(b.breech, 0.6 * J, 0.4, dt * rnd()); }      // two men at the cranks, tooth after tooth
      // the gears. How many teeth is ASSUMED; that the final drives sing in step with the belts is not
      const load = Math.min(1.2, Math.abs(p.tq)), e = p.rpm / 60, G = [[e * 23, (p.on ? 0.0024 : 0) * (0.25 + load) * (e / 40) ** 1.2], [apart / PITCH / TEETH * 118, 0.006 * ramp(0.2, 1.6, apart)], ...[t.l, t.r].map((u) => [Math.abs(u) / PITCH / TEETH * 57, 0.015 * (0.35 + 0.65 * load) * Math.min(1.4, (Math.abs(u) / 10) ** 0.9)])];
      G.forEach(([f, a], i) => {
        const m = this.mesh[i], x = (clamp(at.mid.pan + (i < 2 ? 0 : i === 2 ? 1 : -1) * this.wide, -1, 1) + 1) * Math.PI / 4, g = 1.414 * at.mid.g, l = g * Math.cos(x), r = g * Math.sin(x), z = i === 1 ? 118 : i ? 57 : 23, df = (f - m.f) / n, da = (Math.min(1, f / 60) * a - m.a) / n; if (m.a < 1e-6 && a < 1e-6) { m.f = f; return; }
        for (let j = 0; j < n; j++) { m.f += df; m.a += da; m.ph += m.f / sr; if (m.ph >= z) m.ph -= z; const q = TAU * m.ph, y = m.a * (Math.sin(q) + 0.5 * Math.sin(2 * q + 1) + 0.24 * Math.sin(3 * q)) * (1 + 0.28 * Math.cos(q / z) + 0.16 * Math.cos(3 * q / z + 1) + 0.6 * D[j]); o[0][j] += y * l; o[1][j] += y * r; }
      });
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
