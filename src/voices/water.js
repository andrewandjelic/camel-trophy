/* Water: the river, wheels wading, splashes, the drowned exhaust, the fan, and what runs off afterwards.
 * Moving water is nearly silent until it swallows air. Each bubble then rings at 3.26 / radius Hz (Minnaert), fades within a few cycles, and climbs in pitch as it nears the surface
 * (van den Doel, "Physically based models for liquid sounds", 2005). The ear knows water by bubbles that are sparse, independent of each other and very unequal (McDermott & Simoncelli 2011).
 * So every source here is two things: a crowd of bubbles few enough to be heard one by one, and under it a smooth hiss for all those too many to count. */
const MOST = 400, STEP = 32, TAU = 2 * Math.PI;      // most bubbles at once; samples between decisions
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (x, to, k) => (Math.abs(x += (to - x) * k) < 1e-5 ? 0 : x);
const near = (g) => (g > 1 ? Math.sqrt(g) : g);      // a patch of water is metres wide, so sitting right over it is less loud than its distance would make it

export default class Water {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; this.seed = (rnd() * 4294967296) | 0; this.live = false; this.inside = 0;
    // the bubbles ringing now: place on a circle (x, y), turn per sample (c, s), left and right, climb per step, change of its growth per step, samples until it starts, 1 = cab bus
    this.n = 0; this.rows = ['x', 'y', 'c', 's', 'l', 'r', 'up', 'die', 'at', 'cab'].map((k) => (this[k] = new Float64Array(MOST)));
    // A patch of troubled water. Bubbles: `rate` an octave a second from lo to hi Hz, the faintest at a. Hiss: noise of level `hiss` round f. Both follow one strength e, which heads for `to`, times gain g, place pan +- wide.
    // It comes in waves: swell 0 = steady, 1 = nearly silent in between. A patch with a `fall` is an event: it waits, swells once and dies.
    this.patch = []; const patch = (o) => { const q = { e: 0, to: 0, g: 0, pan: 0, wide: 0.2, cab: 0, rate: 0, lo: 300, hi: 3000, a: 0, hiss: 0, f: 1000, swell: 0, wave: 1, top: 1, now: 1, beat: 1, t: 0, rise: 0, fall: 0, k: 0, v: 0, s1: 0, s2: 0, s3: 0, ...o }; this.patch.push(q); return q; };
    const some = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    this.rush = some(4, (i) => patch({ rate: i > 1 ? 30 : 0, lo: 1500, hi: 9000, swell: 0.15 }));
    this.stone = some(7, (i) => patch({ rate: 22, lo: 300 + 60 * i, hi: 4500 + 700 * i, spot: (i / 3 - 1) * 0.95, awake: 0.5, left: 0, next: 0, pitch: 500 }));
    this.wheel = some(4, () => ({ wade: 0, s: 0, om: 0, g: 0, pan: 0, turn: rnd(), store: 0, calm: 0, drip: some(3, () => ({ next: rnd(), f: 1200 + 2600 * rnd(), pace: 0.6 + rnd() })),
      wash: patch({ rate: 40, a: 0.028, hiss: 0.018, swell: 0.9 }), spill: patch({ rate: 90, lo: 900, hi: 8000, a: 0.02, hiss: 0.02, f: 3000, swell: 0.5 }), arch: patch({ rate: 40, lo: 110, hi: 900, a: 0.014, hiss: 0.018, f: 420, cab: 1, swell: 0.8 }) }));
    this.bow = patch({ rate: 40, lo: 120, hi: 1800, a: 0.026, hiss: 0.018, f: 600, wide: 0.5, swell: 0.8 });
    this.gas = patch({ rate: 60, lo: 160, a: 0.02, hiss: 0.036, swell: 0.4 });
    this.fan = patch({ rate: 60, lo: 500, hi: 5000, a: 0.02, hiss: 0.045, f: 1100, swell: 0.4 });
    this.event = some(16, () => patch({}));
    this.river = this.rpan = this.v = this.depth = this.pipe = this.load = this.rpm = this.flow = this.fire = this.slug = this.blade = 0; this.full = 3; this.scoop = this.slosh = this.side = this.lap = 1;
  }

  /** One bubble: pitch, peak, place, cycles until it has faded to a third, how far its pitch climbs meanwhile (1 = an octave), samples from now, 1 = cab bus. */
  bubble(f, a, pan, cycles, climb, at, cab) {
    const sr = this.sr; if (this.n >= MOST || a < 1e-4 || f > sr * 0.4) return; const i = this.n++, w = TAU * f / sr, e = Math.exp(-f / cycles / sr), p = clamp(pan, -1, 1);
    this.x[i] = this.rnd() < 0.5 ? a : -a; this.y[i] = 0; this.c[i] = e * Math.cos(w); this.s[i] = e * Math.sin(w); this.l[i] = Math.sqrt((1 - p) / 2); this.r[i] = Math.sqrt((1 + p) / 2); this.up[i] = w * Math.min(0.1, climb * f / cycles * STEP / sr); this.die[i] = 1; this.at[i] = at | 0; this.cab[i] = cab;
  }

  /** A gulp: water closing over a big pocket. Its note sweeps from f to `to` Hz while it swells and dies in `long` seconds: it starts 17 dB down, grows, and grows a little less every step. */
  gulp(f, to, long, a, pan, at) {
    const i = this.n, sr = this.sr, t = long / 4, e = Math.exp((f + 2 / t) / sr); this.bubble(f, a, pan, 1, 0, at, 0); if (this.n === i) return;      // the first e takes back that bubble's own fading
    this.x[i] *= 0.135; this.c[i] *= e; this.s[i] *= e; this.die[i] = Math.exp(-STEP / (sr * t) ** 2); this.up[i] = TAU * (to - f) / sr * STEP / sr / long;
  }

  /** Something that happens once: gain at its peak, wait, rise, fall (s), its bubbles, its hiss, place, bus. */
  once(g, wait, rise, fall, rate, lo, hi, a, hiss, f, pan, wide = 0.2, cab = 0) {
    let b = this.event[0], least = 9; for (const q of this.event) { const v = !q.fall ? -1 : q.t < 0 ? 8 : q.e * q.g; if (v < least) { least = v; b = q; } }      // a free patch, or the quietest
    const x = rise / (rise + 2 * fall); b.k = 1 / ((1 - x) ** 2 * x ** (rise / fall)); b.g = g; b.e = 0; b.t = -wait; b.rise = rise; b.fall = fall; b.rate = rate; b.lo = lo; b.hi = hi; b.a = a; b.hiss = hiss; b.f = f; b.pan = pan; b.wide = wide; b.cab = cab; this.live = true;
  }

  /** A sheet of water smacking into metal or water, and the air it drove under. */
  slap(g, pan, cab) { const R = this.rnd; this.once(g, 0, 0.003, 0.012 + 0.03 * R(), 700, 260, 5000, 0.1, 0.2, 600 + 1600 * R() ** 2, pan, 0.15, cab); this.once(g, 0.015, 0.02, 0.07 + 0.05 * R(), 250, 200, 3000, 0.08, 0.05, 1700, pan, 0.25, cab); }

  hit(name, a, o) {
    const g = o?.g ?? 1, pan = o?.pan ?? 0, R = this.rnd, f = 140 + 80 * R();
    if (name === 'splash') {                      // the slam and the sheet it throws up; the hole closing on its air 0.1-0.25 s later, a whoomp near 50 Hz; the spray raining down for another second
      const s = g * a, many = 0.4 + 0.9 * a, shut = 0.1 + 0.14 * a; this.once(s, 0, 0.003, 0.03, 900 * many, 150, 5000, 0.025, 0.13, 520, pan, 0.3); this.once(s, 0.01, 0.05, 0.4, 500 * many, 400, 9000, 0.016, 0.085, 1500, pan, 0.5);
      this.once(s, shut, 0.02, 0.08, 300 * many, 90, 1400, 0.018, 0.04, 300, pan, 0.25); this.gulp(60 - 14 * a, 80, 0.14, 0.14 * s, pan, shut * this.sr); this.once(s, 0.12, 0.35 + 0.25 * a, 0.4, 400 * many, 900, 9000, 0.012, 0.05, 2000, pan, 0.6);
    } else if (name === 'wadestep') {             // the leg ploughs in, the hole behind it closes, the water runs off
      const s = g * (0.25 + 0.45 * a); this.once(s, 0, 0.06, 0.12, 250, 260, 5000, 0.035, 0.05, 800, pan); this.once(s * 0.65, 0.17, 0.03, 0.09, 200, 170, 1200, 0.05, 0.02, 420, pan); this.gulp(f, f * (2 + R()), 0.1 + 0.05 * R(), 0.12 * s, pan, 0.16 * this.sr); this.once(s, 0.3, 0.08, 0.25, 120, 500, 5000, 0.016, 0.012, 2500, pan, 0.3);
    }
  }

  // ----- decisions, every STEP samples: what the river and the truck are doing, and which bubbles that starts -----

  /** The river: a rush all round, and stones that each swallow air in their own size, waking and dozing. Far off, the leaves take the top away and single bubbles drown in the rush. */
  flowing(p, dt, m, k) {
    const R = this.rnd, g = this.river = ease(this.river, p.river.g > 0.012 ? p.river.g : 0, k), wide = 0.3 + 0.6 * g, edge = clamp(g * 2 - 1), clear = 0.4 + 0.6 * g; this.rpan = ease(this.rpan, p.river.pan, k); if (g) this.live = true;
    for (let i = 0; i < 4; i++) { const q = this.rush[i], low = i < 2; q.to = g && 1; q.g = g; q.pan = this.rpan + (i & 1 ? wide : -wide); q.f = low ? 240 : 900 + 600 * g; q.hiss = low ? 0.017 : 0.033 * clear; q.a = 0.022 * clear * g; }
    for (const q of this.stone) {
      if (R() < dt / 0.7) q.awake = 10 ** (0.35 * (R() + R()) - 0.4); q.to = g && q.awake; q.g = g; q.a = 0.028 * clear; q.pan = this.rpan + q.spot * wide;
      if (g && R() < dt * 0.4) { q.left = 3 + 6 * R() | 0; q.pitch = 280 + 600 * R() ** 1.5; }                                   // one hole filling several times over
      if (q.left && (q.next -= dt) < 0) { q.left--; q.next = 0.03 + 0.12 * R(); q.pitch *= 0.9 + 0.25 * R(); this.gulp(q.pitch, q.pitch * (1.3 + R()), 0.03 + 0.05 * R(), 0.07 * g * g * (0.3 + R()), q.pan, R() * m); }
    }
    if (edge && (this.lap -= dt) < 0) { this.lap = 0.7 + 2.5 * R(); this.once(edge * (0.4 + 0.6 * R()), 0, 0.04, 0.08 + 0.1 * R(), 200, 420, 5000, 0.03, 0.015, 1900, this.rpan + (R() - R()) * 0.9, 0.15); }      // a wavelet folding at the edge
  }

  /** Each wheel in the water, and draining after it. The river's own 1.3 m/s keeps it gurgling even when the truck stands still. */
  wading(p, dt, m, k, inside) {
    const R = this.rnd;
    for (let i = 0; i < 4; i++) {
      const w = p.w[i], W = this.wheel[i], { wash, spill, arch } = W, old = W.wade, u = W.wade = ease(old, w.wade, k), deep = clamp(u / 0.5), vf = Math.abs(w.vf);
      W.s = ease(W.s, Math.hypot(vf, u > 0.02 ? 1.3 * this.river : 0, 0.45 * w.slip), k); W.om = ease(W.om, Math.abs(w.om), k); W.g = ease(W.g, near(w.g), k); W.pan = ease(W.pan, p.mid.pan + 2.2 * (w.pan - p.mid.pan), k);      // the wash spreads wider than the wheels
      const stir = (1 - 0.7 * clamp((u - 0.7) / 0.4)) * Math.min(3, (W.s / 1.5) ** 1.5) + 0.35 * Math.min(1.5, Math.abs(u - old) / dt), loud = u < 0.01 ? 0 : deep ** 1.1 * stir;                                   // a drowned tyre stirs far less than one breaking the surface; bobbing stirs too
      const fling = clamp((W.om * 0.405 - 1) / 6) * clamp(u * 5) * clamp((1.25 - u) * 4); W.turn = (W.turn + W.om * dt * 30 / TAU) % 1;                                                                               // some 30 tread blocks a turn beat the water and throw it
      wash.to = Math.min(2.3, loud + 0.5 * fling); wash.g = spill.g = W.g; wash.pan = spill.pan = arch.pan = W.pan; wash.beat = arch.beat = 1 + 0.6 * clamp(W.om / 14) * clamp((1.1 - u) * 3) * Math.cos(TAU * W.turn); wash.lo = 600 - 420 * deep * (1 - 0.6 * fling); wash.hi = 9000 - 2000 * deep; wash.f = 2600 - 1100 * deep;
      arch.g = 1; arch.to = inside * (loud * deep + 1.8 * fling);
      if (R() < dt * (1.4 * loud * deep + 9 * fling)) this.slap(W.g * (0.04 + 0.12 * R() ** 2) * Math.min(1, 0.5 + 0.3 * loud), W.pan + 0.2 * (R() - R()), 0);
      if (inside && R() < dt * (1.2 * loud * deep + 10 * fling)) this.slap((0.02 + 0.06 * R() ** 2) * (0.5 + 0.7 * fling), W.pan, 1);
      if (R() < dt * 3 * Math.min(1, loud) * deep) { const f = 170 + 350 * R() ** 2; this.gulp(f, f * (1.3 + 1.7 * R()), 0.04 + 0.08 * R(), W.g * 0.07 * R(), W.pan + 0.3 * (R() - R()), R() * m); }                       // eddies behind the tyre swallow air
      // driving in: the faster the water climbs the wheel, and the faster the wheel meets it, the bigger the splash
      if (W.calm > 0) W.calm -= dt; else if (old < 0.12 && u >= 0.12) { const a = Math.sqrt((u - old) / dt * vf / 5); W.calm = 0.9; if (a > 0.2) this.hit('splash', Math.min(1, a), W); }
      // what the tyre lifts falls back; and out of the water, what wheel, arch and chassis picked up drains in some 12 s, streams first, then drips from a few edges
      if (u > 0.1) { W.store = Math.max(W.store, W.store + (Math.min(1, u * 1.4) - W.store) * dt * 2); spill.to = 0.3 * loud + 1.3 * fling; this.live = true; continue; }
      W.store = W.store < 0.004 ? 0 : W.store * (1 - dt / 3.6); const out = W.store ** 1.5; spill.to = out * out; if (!out) continue; this.live = true;
      for (const d of W.drip) if ((d.next -= dt * out * 14 * d.pace) < 0) {
        d.next = 0.85 + 0.3 * R(); const a = W.g * 0.045 * (0.3 + R()), at = R() * m; this.bubble(2500 + 3500 * R(), a, W.pan, 1.5, 0, at, 0);                                                                      // the tick of the drop, and a moment later its plip where it finds a puddle
        if (R() < 0.6) this.bubble(this.v > 0.3 ? 1000 + 2800 * R() : d.f * (0.93 + 0.14 * R()), a, W.pan, 6, 0.15, at + (0.005 + 0.012 * R()) * this.sr, 0);
      }
    }
  }

  /** The truck itself: bow wave, slosh against the doors, tailpipe, fan. */
  hull(p, dt, m, k, inside) {
    const R = this.rnd; this.v = ease(this.v, Math.abs(p.v), k); this.depth = ease(this.depth, p.depth, k); this.pipe = ease(this.pipe, Math.max(0, p.pipe), k); this.load = ease(this.load, Math.max(0, p.load), k); this.rpm = ease(this.rpm, p.rpm, k);
    const bow = this.bow; bow.to = clamp(this.depth / 0.5) * Math.min(2.5, (Math.max(0, this.v - 0.5) / 1.5) ** 1.5); bow.g = near(p.nose.g); bow.pan = p.nose.pan;
    // slow slosh once the sills are under, left and right in turn
    const swim = clamp((this.depth - 0.5) / 0.35); if (swim && (this.slosh -= dt) < 0) {
      this.slosh = 0.6 + 1.2 * R(); this.side = -this.side; const s = swim * (0.4 + 0.3 * Math.min(2.5, this.v + 0.65 * this.river)) * (0.4 + R()), x = 0.4 * this.side; this.once(s * near(p.mid.g), 0, 0.12, 0.25, 120, 100, 900, 0.028, 0.028, 300, p.mid.pan + x);
      if (inside) { this.once(s, 0.05, 0.08, 0.22, 90, 90, 600, 0.02, 0.014, 230, x, 0.1, 1); this.bubble(62 + 25 * R(), 0.12 * s, x, 3, 0.6, 0.05 * this.sr, 1); }                                                     // and the thump of it on the door
    }
    // the tailpipe under water: every firing stroke pushes a slug of gas; they swell into a pocket that breaks away some 9 times a second whatever the revs, for its size grows with the flow
    const under = clamp(this.pipe * 12), tail = p.tail, L = this.load, gas = this.gas; this.flow += ((p.on ? 0.4 + this.rpm / 1500 : 0) - this.flow) * (1 - Math.exp(-dt / 0.35)); gas.to = under * this.flow * (0.12 + 1.2 * L);
    if (under && this.flow > 0.03) {
      gas.g = tail.g; gas.pan = tail.pan; gas.beat = 0.7 + 0.75 * Math.exp(-3 * this.fire); gas.hi = 2600 - 900 * clamp(this.pipe); gas.f = 420 + 300 * L;
      const beat = Math.max(p.on ? this.rpm / 30 : 0, 12 * this.flow); this.fire += beat * dt;
      if (this.fire >= 1) { this.fire -= 1; if (++this.slug >= this.full) {           // a pocket breaks surface: its note sweeps up as the hole in it opens, smaller ones follow it, and the water it threw falls back
        this.slug = 0; this.full = beat / 9 * (0.4 + 1.2 * R()); const s = under * tail.g * (0.5 + 0.6 * L) * (0.6 + 0.7 * R()), big = s * (1 - 0.5 * L), f = (150 + 130 * R()) / (0.6 + 0.4 * this.flow), T = this.sr;
        this.gulp(f, f * (2 + 3 * R()), 0.05 + 0.09 * R(), 0.2 * big * (0.4 + R()), tail.pan, 0); this.gulp(f * (1.4 + R()), f * (3 + 5 * R()), 0.04 + 0.05 * R(), 0.15 * big * R(), tail.pan, (0.02 + 0.06 * R()) * T);
        for (let i = 0; i < 6; i++) this.bubble(f * (3 + 12 * R() ** 2), 0.07 * s * R(), tail.pan + 0.2 * (R() - R()), 2.5 + 2 * R(), 0.3 + 0.5 * R(), (0.03 + 0.1 * R()) * T, 0);
        this.once(s, 0.03, 0.02, 0.05, 260, 300, 5000, 0.012, 0.015 + 0.04 * L, 700, tail.pan);
      } }
    }
    // the fan: from about 0.8 m its seven blades scoop water, each a different mouthful, and slap it round the cowl
    const fan = this.fan; fan.to = p.on ? clamp((this.depth - 0.78) / 0.14) * clamp(this.rpm / 1300, 0, 2) : 0; fan.g = p.nose.g; fan.pan = p.nose.pan; this.blade += this.rpm / 60 * 7 * dt; if (this.blade >= 1) { this.blade -= 1; this.scoop = 0.4 + 1.2 * R(); } fan.beat = 0.3 + 1.5 * this.scoop * (1 - this.blade) ** 2;
  }

  /** Every patch's strength now, its waves, and the bubbles both make: as many in every octave, all pitches equally loud, most of them faint and one in 64 standing 18 dB over the faintest. With 150 an octave
   *  a second over a hiss of the same power, this has the statistics of a recorded stream. They ring 2.5-7 cycles: shorter ones patter like rain, longer ones chime. */
  patches(dt, m, k, inside) {
    const R = this.rnd; for (const q of this.patch) {
      if (q.cab && !inside) { q.e = q.fall = q.v = 0; continue; }
      if (q.fall) { this.live = true; q.t += dt; if (q.t < 0) continue; q.e = q.k * (1 - Math.exp(-q.t / q.rise)) ** 2 * Math.exp(-q.t / q.fall); if (q.t > 5 * q.rise + 7 * q.fall) q.fall = q.e = 0; } else q.e = ease(q.e, q.to, k);
      if (!q.e) continue; this.live = true;
      if (q.swell) { if (R() < dt / 0.8) q.top = 4 * R() ** 2; q.top -= q.top * dt / 0.1; q.wave += (q.top - q.wave) * dt / (q.top > q.wave ? 0.05 : 0.35); q.now = 1 - 0.75 * q.swell + q.swell * q.wave; }                  // waves: up in no time, slowly down again
      const x = q.e * q.beat * q.now, y = Math.sqrt(x); if (!q.rate || x <= 0) continue; const span = Math.log2(q.hi / q.lo);
      for (let more = q.rate * x * y * span * dt; R() < more; more--) { const big = Math.min(8, 1 / Math.sqrt(R())); this.bubble(q.lo * 2 ** (span * R()), q.a * q.g * Math.sqrt(y) * big, q.pan + q.wide * (R() - R()), 2.5 + 4.5 * R(), big > 2 ? 0.5 * R() : 0, R() * m, q.cab); }      // stronger water makes many more bubbles, hardly louder ones
    }
  }

  /** m samples from i0 on. */
  sound(o, c, i0, m) {
    const end = i0 + m; let z = this.seed;
    for (const q of this.patch) {                 // the hisses: noise through a band an octave or so wide with its top taken off, brighter in each wave
      const g1 = q.hiss * q.e * q.g * q.beat * q.now; let g = q.v; if (g1 < 1e-6 && g < 1e-6) { q.v = q.s1 = q.s2 = q.s3 = 0; continue; }
      const f = Math.min(1, TAU * q.f * Math.sqrt(Math.sqrt(q.now)) / this.sr), top = 2.5 * f / (1 + 2 * f), n = 3.9 / Math.sqrt(f), p = clamp(q.pan, -1, 1), l = Math.sqrt((1 - p) / 2) * n, r = Math.sqrt((1 + p) / 2) * n, dg = (g1 - g) / m, B = q.cab ? c : o, bl = B[0], br = B[1];
      let lo = q.s1, bd = q.s2, h = q.s3; for (let i = i0; i < end; i++) { z = (Math.imul(z, 1664525) + 1013904223) | 0; lo += f * bd; bd += f * (z * 4.6566e-10 - lo - 1.4 * bd); h += top * (bd - h); g += dg; const y = h * g; bl[i] += y * l; br[i] += y * r; }
      q.s1 = lo; q.s2 = bd; q.s3 = h; q.v = g1;
    }
    this.seed = z;
    for (let k = this.n - 1; k >= 0; k--) {       // the bubbles: each a point going round a shrinking circle, a little faster every step
      const late = this.at[k]; if (late >= m) { this.at[k] = late - m; continue; }
      let x = this.x[k], y = this.y[k]; const s = this.s[k], co = this.c[k], l = this.l[k], r = this.r[k], B = this.cab[k] ? c : o, bl = B[0], br = B[1];
      for (let i = i0 + (late | 0); i < end; i++) { const t = x * co - y * s; y = x * s + y * co; x = t; bl[i] += y * l; br[i] += y * r; }
      if (x * x + y * y < 1e-7) { const j = --this.n; for (const A of this.rows) A[k] = A[j]; continue; }                          // 70 dB down: gone, the last one takes its place
      const w = this.up[k], t = (1 - w * w / 2) * this.die[k]; this.x[k] = x; this.y[k] = y; this.c[k] = (co - s * w) * t; this.s[k] = (s + co * w) * t; this.at[k] = 0;
    }
  }

  render(o, c, n, p) {
    const w = p.w; if (!this.live && !this.n && p.river.g < 0.012 && p.pipe <= 0 && p.depth <= 0 && !(w[0].wade || w[1].wade || w[2].wade || w[3].wade)) return;
    const inside = p.cab ? 1 : 0; if (this.inside && !inside) for (let i = 0; i < this.n; i++) if (this.cab[i]) this.x[i] = this.y[i] = 0;      // out of the cab: nothing may ring on in there
    this.inside = inside; for (let i = 0; i < n; i += STEP) {
      const m = Math.min(STEP, n - i), dt = m / this.sr, k = 1 - Math.exp(-dt / 0.04); this.live = false;
      this.flowing(p, dt, m, k); this.wading(p, dt, m, k, inside); this.hull(p, dt, m, k, inside); this.patches(dt, m, k, inside); this.sound(o, c, i, m);
    }
  }
}
