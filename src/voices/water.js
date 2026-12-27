/* Water: the river, wheels wading, splashes, the drowned exhaust, the fan, and what runs off afterwards.
 * Moving water is nearly silent until it swallows air. Each bubble then rings at 3.26 / radius Hz (Minnaert), fades within a few cycles, and climbs in pitch
 * as it nears the surface (van den Doel, "Physically based models for liquid sounds", 2005). So everything here is crowds of bubbles, and under each crowd a
 * hiss for the turbulence, the spray and the bubbles too fine to count. */
const MOST = 640, STEP = 32, TAU = 2 * Math.PI;      // most bubbles at once; samples between decisions
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (x, to, k) => (Math.abs(x += (to - x) * k) < 1e-5 ? 0 : x);

export default class Water {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; this.seed = (rnd() * 4294967296) | 0; this.live = false;
    // the bubbles ringing now: place on a circle (x, y), turn per sample (c, s), left and right, climb, samples until it starts, bus
    this.n = 0; this.rows = ['x', 'y', 'c', 's', 'l', 'r', 'up', 'at', 'cab'].map((k) => (this[k] = new Float64Array(MOST)));
    // A patch of troubled water. Bubbles: `rate` a second from lo up to about hi Hz, loud ones peaking near a. Hiss: noise of level `hiss` around f. Both follow one swell e (0..1 or so) times
    // gain g, and share its unrest: a quick flutter (rough) and slow surges (swell). A patch with a `fall` is an event: it waits, swells once and dies.
    this.patch = []; const patch = (o) => { const q = { e: 0, to: 0, g: 0, pan: 0, wide: 0.2, cab: 0, rate: 0, lo: 300, hi: 3000, a: 0, hiss: 0, f: 1000, rough: 0.8, swell: 0, fl: 1, ft: 1, sl: 1, st: 1, beat: 1, t: 0, rise: 0, fall: 0, k: 0, big: 0, thud: 0, v: 0, s1: 0, s2: 0, s3: 0, ...o }; this.patch.push(q); return q; };
    const some = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    this.rush = some(4, (i) => patch({ rate: i > 1 ? 1800 : 0, lo: 2200, hi: 6000, rough: 0.3, swell: 0.25 }));
    this.stone = some(7, (i) => patch({ rate: 1700, lo: 200 + 45 * i, hi: 1150 + 270 * i, a: 0.052, spot: (i / 3 - 1) * 0.95, awake: 0.5, left: 0, next: 0, pitch: 500 }));
    this.wheel = some(4, () => ({ wade: 0, s: 0, om: 0, g: 0, pan: 0, turn: rnd(), store: 0, calm: 0, drip: some(3, () => ({ next: rnd(), f: 1200 + 2600 * rnd(), pace: 0.6 + rnd() })),
      wash: patch({ rate: 1800, a: 0.064, hiss: 0.029, swell: 0.4 }), spill: patch({ rate: 1500, lo: 600, hi: 4000, a: 0.055, hiss: 0.032, f: 3000, rough: 1.7 }), arch: patch({ rate: 200, lo: 110, hi: 800, a: 0.034, hiss: 0.02, f: 420, cab: 1, swell: 0.6 }) }));
    this.bow = patch({ rate: 1000, lo: 120, hi: 1500, a: 0.048, hiss: 0.05, f: 300, wide: 0.5, swell: 0.7 });
    this.gas = patch({ rate: 1000, lo: 110, a: 0.042, hiss: 0.036, rough: 0.5, swell: 0.3 });
    this.fan = patch({ rate: 400, lo: 500, a: 0.035, hiss: 0.055, f: 1100, rough: 0.4, swell: 0.3 });
    this.event = some(16, () => patch({}));
    this.river = this.rpan = this.v = this.depth = this.pipe = this.load = this.rpm = this.flow = this.fire = this.slug = this.blade = 0; this.full = 3; this.scoop = this.slosh = this.side = this.lap = this.surge = this.heave = 1;
  }

  /** One bubble: pitch, peak, place, cycles until it has faded to a third, how far it climbs meanwhile, samples from now, 1 = cab bus. A lone round one rings some 10 cycles. */
  bubble(f, a, pan, cycles, climb, at, cab) {
    if (this.n >= MOST || a < 1e-4 || f > this.sr * 0.4) return; const i = this.n++, w = TAU * f / this.sr, e = Math.exp(-f / cycles / this.sr), q = (clamp(pan, -1, 1) + 1) * Math.PI / 4;
    this.x[i] = this.rnd() < 0.5 ? a : -a; this.y[i] = 0; this.c[i] = e * Math.cos(w); this.s[i] = e * Math.sin(w); this.l[i] = Math.cos(q); this.r[i] = Math.sin(q); this.up[i] = w * Math.min(0.1, climb * f / cycles * STEP / this.sr); this.at[i] = at | 0; this.cab[i] = cab;
  }

  /** A step's worth of bubbles. Turbulence tears air into r^-10/3 as many bubbles of radius r (Deane & Stokes 2002), hence f = hi * u^0.43: very many small, few large, the large ones louder.
   *  Squeezed and jostled they fade in 2.5 to 6 cycles at any pitch; listeners stop hearing water when crowds ring longer (Geffen and others 2011). */
  crowd(rate, lo, hi, a, pan, wide, cab, dt, m) {
    const R = this.rnd; for (let k = 0.8 * rate * dt + R(); k >= 1; k--) {
      const f = hi * R() ** 0.43 * (1 + 1.6 * R() ** 3); if (f < lo) continue; const loud = R();                       // loudness spread evenly over 24 dB, as depth and luck have it
      this.bubble(f, a * (hi / f) ** 0.4 * 10 ** (-1.2 * loud), pan + wide * (R() - R()), 2.5 + 3.5 * R() ** 2, loud < 0.3 ? 0.14 * R() : 0, R() * m, cab);
    }
  }

  /** Something that happens once: gain at its peak, wait, rise, fall (s), its bubbles, its hiss, place, bus, and the pitch of one big bubble that opens it. */
  once(g, wait, rise, fall, rate, lo, hi, a, hiss, f, pan, wide = 0.2, cab = 0, big = 0) {
    let b = this.event[0], least = 9; for (const q of this.event) { const v = !q.fall ? -1 : q.t < 0 ? 8 : q.e * q.g; if (v < least) { least = v; b = q; } }      // a free patch, or the quietest
    const x = rise / (rise + 2 * fall); b.g = g; b.k = 1 / ((1 - x) ** 2 * x ** (rise / fall)); b.thud = 0.2 * g; b.fl = b.ft = 1; b.e = 0; b.t = -wait; b.rise = rise; b.fall = fall; b.rate = rate; b.lo = lo; b.hi = hi; b.a = a; b.hiss = hiss; b.f = f; b.pan = pan; b.wide = wide; b.cab = cab; b.big = big; this.live = true;
  }

  /** A sheet of water smacking into metal or water, and the air it drove under. */
  slap(g, pan, cab) { const R = this.rnd; this.once(g, 0, 0.003, 0.012 + 0.03 * R(), 1500, 260, 2600, 0.36, 0.26, 600 + 1600 * R() ** 2, pan, 0.15, cab); this.once(g, 0.015, 0.02, 0.07 + 0.05 * R(), 1100, 200, 2400, 0.26, 0.09, 1700, pan, 0.25, cab); }

  hit(name, a, o) {
    const g = o?.g ?? 1, pan = o?.pan ?? 0, R = this.rnd;
    if (name === 'splash') {                      // the slam, the sheet thrown up, the hole closing on its air 0.1-0.25 s later (that whoomp near 50 Hz), the spray coming down again
      const s = g * a, many = 0.4 + 0.9 * a; this.once(s, 0, 0.003, 0.03, 1500 * many, 150, 2500, 0.17, 0.16, 520, pan, 0.3, 0, 90 + 40 * R()); this.once(s, 0.01, 0.03, 0.18, 2600 * many, 260, 3600, 0.10, 0.12, 1500, pan, 0.45);
      this.once(s, 0.1 + 0.14 * a, 0.02, 0.11, 900 * many, 70, 1000, 0.14, 0.06, 300, pan, 0.25, 0, 62 - 14 * a); this.once(s, 0.14 + 0.1 * a, 0.14, 0.32, 5000 * many, 900, 4600, 0.08, 0.05, 3400, pan, 0.6); this.once(s, 0.4, 0.25, 0.6, 1100 * many, 900, 4600, 0.055, 0.012, 4200, pan, 0.6);
    } else if (name === 'gulp') {                 // air that leaves a sinking truck: a few round pockets, each a little higher than the last, and what they tear open at the top
      const s = g * a, n = 3 + 4 * R() | 0, f = 95 + 90 * R(); for (let i = 0; i < n; i++) this.once(s * (0.6 + 0.5 * R()), 0.09 * i + 0.05 * R(), 0.012, 0.07, 700, 240, 2100, 0.07, 0.035, 900, pan, 0.25, 0, f * (1 + 0.16 * i)); this.once(0.5 * s, 0.1, 0.1, 0.4, 1200, 900, 4200, 0.05, 0.02, 3200, pan, 0.4);
    } else if (name === 'hiss') {                 // hot iron goes under: the engine drowns with a gulp, and steams
      const s = g * a; this.once(s, 0, 0.02, 0.10, 900, 120, 1500, 0.16, 0.10, 420, pan, 0.2, 0, 70); this.once(s, 0.12, 0.10, 0.9, 600, 1500, 6000, 0.03, 0.10, 5200, pan, 0.35); this.once(0.7 * s, 0.35, 0.03, 0.12, 700, 150, 1300, 0.12, 0.05, 480, pan, 0.2, 0, 88);
    } else if (name === 'wadestep') {             // the leg ploughs in, the hole behind it closes, the water runs off
      const s = g * (0.3 + 0.55 * a); this.once(s, 0, 0.06, 0.12, 1100, 260, 2600, 0.07, 0.065, 800, pan); this.once(s * 0.65, 0.17, 0.03, 0.09, 600, 170, 900, 0.12, 0.025, 420, pan, 0.2, 0, 150 + 60 * R()); this.once(s, 0.3, 0.08, 0.25, 450, 900, 4000, 0.055, 0.009, 3500, pan, 0.3);
    }
  }

  /** Decisions, every STEP samples: what the river and the truck are doing, and which bubbles that starts. */
  step(p, dt, m) {
    const R = this.rnd, k = 1 - Math.exp(-dt / 0.04), inside = p.cab ? 1 : 0; let live = false;
    this.river = ease(this.river, p.river.g > 0.012 ? p.river.g : 0, k); this.rpan = ease(this.rpan, p.river.pan, k); this.v = ease(this.v, Math.abs(p.v), k); this.depth = ease(this.depth, p.depth, k); this.pipe = ease(this.pipe, Math.max(0, p.pipe), k); this.load = ease(this.load, Math.max(0, p.load), k); this.rpm = ease(this.rpm, p.rpm, k);
    // ----- the river: a deep rush all round, and stones that each swallow air in their own size, waking and dozing. Shaped on a rapid measured in air (Chaos Rapid, North Fork Payette): even power
    // per Hz up to some 600 Hz, then some 6 dB an octave down. Far off, the leaves take the top away -----
    const g = this.river, wide = 0.3 + 0.6 * g, near = clamp(g * 2 - 1);
    for (let i = 0; i < 4; i++) { const q = this.rush[i], top = i > 1 ? 0.3 + 0.7 * g : 0; q.to = g ? 1 : 0; q.g = g; q.pan = this.rpan + (i & 1 ? wide : -wide); q.f = top ? 1500 + 1100 * g : 220; q.hiss = top ? 0.015 * top : 0.03; q.a = 0.028 * top; }
    for (const q of this.stone) {
      if (R() < dt / 0.7) q.awake = 10 ** (0.35 * (R() + R()) - 0.4); q.to = g && q.awake; q.g = g; q.pan = this.rpan + q.spot * wide;
      if (g && R() < dt * 0.4) { q.left = 3 + 6 * R() | 0; q.pitch = 280 + 600 * R() ** 1.5; }                                        // a gulp: one hole filling several times over
      if (q.left && (q.next -= dt) < 0) { q.left--; q.next = 0.02 + 0.07 * R(); q.pitch *= 0.9 + 0.25 * R(); this.bubble(q.pitch, 0.05 * g * (0.3 + R()), q.pan, 6, 0.12, R() * m, 0); }
    }
    if (near && (this.lap -= dt) < 0) { this.lap = 0.7 + 2.5 * R(); this.once(near * (0.4 + 0.6 * R()), 0, 0.04, 0.08 + 0.1 * R(), 800, 420, 3600, 0.04, 0.02, 2300, this.rpan + (R() - R()) * 0.9, 0.15); }                 // a wavelet folding at the edge
    // ----- each wheel. The river's own 1.4 m/s keeps it gurgling even when the truck stands still, and as the truck rocks all its water surges together -----
    const cur = 1.4 * g; if (R() < dt / 0.6) this.heave = 0.65 + 0.65 * R(); this.surge += (this.heave - this.surge) * dt / 0.15;
    for (let i = 0; i < 4; i++) {
      const w = p.w[i], W = this.wheel[i], { wash, spill, arch } = W, old = W.wade, u = W.wade = ease(old, w.wade, k), deep = clamp(u / 0.5), vf = Math.abs(w.vf);
      W.s = ease(W.s, Math.hypot(vf, u > 0.02 ? cur : 0, 0.45 * w.slip), k); W.om = ease(W.om, Math.abs(w.om), k); W.g = ease(W.g, inside ? w.g : Math.min(0.95, w.g), k); W.pan = ease(W.pan, p.mid.pan + 2.2 * (w.pan - p.mid.pan), k);                          // the wash spreads wider than the wheels; and where a steep bank brings the eye within three metres of her rear axle, that is no reason for water to become the loudest thing of the whole drive
      const loud = u < 0.01 ? 0 : this.surge * deep ** 1.1 * ((1 - 0.7 * clamp((u - 0.7) / 0.4)) * Math.min(3, (W.s / 1.5) ** 1.5) + 0.35 * Math.min(1.5, Math.abs(u - old) / dt));     // a drowned tyre stirs far less than one breaking the surface; bobbing stirs too
      const fling = clamp((W.om * 0.405 - 1) / 6) * clamp(u * 5) * clamp((1.25 - u) * 4); W.turn = (W.turn + W.om * dt * 30 / TAU) % 1;                                            // some 30 tread blocks a turn beat the water and throw it
      wash.to = Math.min(2, loud + 0.8 * fling); wash.g = spill.g = W.g; wash.pan = spill.pan = arch.pan = W.pan; wash.beat = arch.beat = 1 + (0.15 + 0.5 * clamp(W.om / 14)) * Math.cos(TAU * W.turn); wash.lo = 700 - 520 * deep; wash.hi = 3600 - 1400 * deep; wash.f = 3400 - 2500 * deep;
      arch.g = 1; arch.to = inside * (loud * deep + 3 * fling);
      if (R() < dt * (1.4 * loud * deep + 9 * fling)) this.slap(W.g * (0.04 + 0.12 * R() ** 2) * Math.min(1, 0.5 + 0.3 * loud), W.pan + 0.2 * (R() - R()), 0);
      if (inside && R() < dt * (1.2 * loud * deep + 10 * fling)) this.slap((0.02 + 0.06 * R() ** 2) * (0.5 + fling), W.pan, 1);
      // driving in: the faster the water climbs the wheel, and the faster the wheel meets it, the bigger the splash
      if (W.calm > 0) W.calm -= dt; else if (old < 0.12 && u >= 0.12) { const a = Math.sqrt((u - old) / dt * vf / 5); W.calm = 0.9; if (a > 0.2) this.hit('splash', Math.min(1, a), W); }
      // what the tyre lifts falls back; and out of the water, what wheel, arch and chassis picked up drains in some 12 s, streams first, then drips from a few edges
      if (u > 0.1) { W.store = Math.max(W.store, W.store + (Math.min(1, u * 1.4) - W.store) * dt * 2); spill.to = 0.3 * loud + 0.5 * fling; live = true; continue; }
      W.store = W.store < 0.004 ? 0 : W.store * (1 - dt / 3.3); const out = W.store ** 1.5; spill.to = out * out; if (!out) continue; live = true;
      for (const d of W.drip) if ((d.next -= dt * out * 14 * d.pace) < 0) {
        d.next = 0.85 + 0.3 * R(); const a = W.g * 0.045 * (0.3 + R()), at = R() * m; this.bubble(2500 + 3500 * R(), a, W.pan, 1.5, 0, at, 0);                                    // the tick of the drop, and a moment later its plip where it finds a puddle
        if (R() < 0.6) this.bubble(this.v > 0.3 ? 1000 + 2800 * R() : d.f * (0.93 + 0.14 * R()), a, W.pan, 6, 0.15, at + (0.005 + 0.012 * R()) * this.sr, 0);
      }
    }
    // ----- the hull: a bow wave, and slow slosh against the doors once the sills are under -----
    const bow = this.bow; bow.to = this.surge * clamp(this.depth / 0.5) * Math.min(2.5, (Math.max(0, this.v - 0.5) / 1.5) ** 1.5) + 1.2 * clamp((p.wash || 0) * 2.5); bow.g = p.nose.g; bow.pan = p.nose.pan;
    const swim = clamp((this.depth - 0.5) / 0.35); if (swim && (this.slosh -= dt) < 0) {
      this.slosh = 0.6 + 1.2 * R(); this.side = -this.side; const s = swim * (0.4 + 0.3 * Math.min(2.5, this.v + cur * 0.5)) * (0.4 + R()), x = 0.4 * this.side; this.once(s * p.mid.g, 0, 0.12, 0.25, 500, 100, 620, 0.025, 0.028, 300, p.mid.pan + x);
      if (inside) this.once(s, 0.05, 0.08, 0.22, 360, 90, 480, 0.016, 0.014, 230, x, 0.1, 1, 62 + 25 * R());                                           // and the thump of it on the door
    }
    // ----- the tailpipe under water: every firing stroke pushes a slug of gas; they swell into a pocket that breaks away some 7 times a second whatever the revs, for its size grows with the flow -----
    const under = clamp(this.pipe * 12), tail = p.tail, L = this.load, gas = this.gas; this.flow += ((p.on ? 0.4 + this.rpm / 1500 : 0) - this.flow) * (1 - Math.exp(-dt / 0.35)); gas.to = under * this.flow * (0.12 + 1.2 * L);
    if (under && this.flow > 0.03) {
      gas.g = tail.g; gas.pan = tail.pan; gas.beat = 0.4 + 1.5 * Math.exp(-3 * this.fire); gas.hi = 1500 - 700 * clamp(this.pipe); gas.f = 420 + 300 * L;
      const beat = Math.max(p.on ? this.rpm / 30 : 0, 12 * this.flow); this.fire += beat * dt; if (this.fire >= 1) {
        this.fire -= 1; const s = under * tail.g * (0.5 + 0.6 * L) * (0.6 + 0.7 * R()); this.bubble(50 + 45 * R(), 0.022 * s, tail.pan, 3, 0.3, R() * m, 0);
        if (++this.slug >= this.full) {
          this.slug = 0; this.full = beat / 7 * (0.6 + 0.8 * R()); const f = (90 + 80 * R()) / (0.6 + 0.4 * this.flow);                       // the pocket tears as it goes; its pieces climb about an octave while they break the surface
          for (let i = 0; i < 9; i++) this.bubble(f * (1 + 0.06 * i * i * (0.6 + 0.8 * R())), 0.12 * s * (0.4 + 0.6 * R()) / (1 + 0.15 * i), tail.pan, 3 + 2 * R(), 0.3 + 0.6 * R(), R() * (i < 3 ? 0.01 : 0.03) * this.sr, 0); this.once(s, 0.05 + 0.1 * R(), 0.01, 0.045, 1000, 250, 1900, 0.032, 0.022, 1100, tail.pan);        // and the burst on top
        }
      }
    }
    // ----- the fan: from about 0.8 m its seven blades scoop water, each a different mouthful, and slap it round the cowl -----
    const fan = this.fan; fan.to = p.on ? clamp((this.depth - 0.78) / 0.14) * clamp(this.rpm / 1300, 0, 2) : 0; fan.g = p.nose.g; fan.pan = p.nose.pan; this.blade += this.rpm / 60 * 7 * dt; if (this.blade >= 1) { this.blade -= 1; this.scoop = 0.7 + 0.6 * R(); } fan.beat = 0.3 + 1.5 * this.scoop * (1 - this.blade) ** 2;

    for (const q of this.patch) {
      if (q.cab && !inside) { q.e = q.fall = 0; continue; }                                       // nobody in there to hear it
      if (q.fall) {
        live = true; q.t += dt; if (q.t < 0) continue; if (q.big) { this.bubble(q.big, q.thud, q.pan, 3, 0.4, 0, q.cab); q.big = 0; }
        q.e = q.k * (1 - Math.exp(-q.t / q.rise)) ** 2 * Math.exp(-q.t / q.fall); if (q.t > 5 * q.rise + 7 * q.fall) q.fall = q.e = 0;
      } else q.e = ease(q.e, q.to, k);
      if (!q.e) continue; live = true;                                                        // the unrest is lopsided: long lulls, limited crests
      if (R() < dt / 0.018) q.ft = Math.exp(q.rough * (1.3 * (R() + R()) - 1.7)); if (R() < dt / 0.45) q.st = Math.exp(q.swell * (1.3 * (R() + R()) - 1.7)); q.fl += (q.ft - q.fl) * dt / 0.006; q.sl += (q.st - q.sl) * dt / 0.12;
      if (q.rate) this.crowd(q.rate * q.e ** 1.5 * q.beat * q.fl * q.sl, q.lo, q.hi, q.a * q.g * q.e ** 0.25, q.pan, q.wide, q.cab, dt, m);                // stronger water makes many more bubbles, hardly louder ones
    }
    this.live = live || g > 0;
  }

  sound(o, c, i0, m) {
    const end = i0 + m, sr = this.sr, d = 1.4; let z = this.seed;
    for (const q of this.patch) {                 // the hisses: noise through a broad band with its top taken off, brighter as it strengthens
      const g1 = q.hiss * q.e * q.g * q.beat * q.fl * q.sl; let g = q.v; if (g1 < 1e-6 && g < 1e-6) { q.v = q.s1 = q.s2 = q.s3 = 0; continue; }
      const fc = Math.min(q.f * (q.fl * q.sl) ** 0.25, sr / 6), f = 2 * Math.sin(Math.PI * fc / sr), n = 2.34 * d / Math.sqrt(3.14 * fc * d / sr), a = (clamp(q.pan, -1, 1) + 1) * Math.PI / 4, l = Math.cos(a) * n, r = Math.sin(a) * n, dg = (g1 - g) / m, top = 1 - Math.exp(-TAU * 2.5 * fc / sr), B = q.cab ? c : o, bl = B[0], br = B[1];
      let lo = q.s1, bd = q.s2, h = q.s3; for (let i = i0; i < end; i++) { z = (Math.imul(z, 1664525) + 1013904223) | 0; lo += f * bd; bd += f * (z * 4.6566e-10 - lo - d * bd); h += top * (bd - h); g += dg; const y = h * g; bl[i] += y * l; br[i] += y * r; }
      q.s1 = lo; q.s2 = bd; q.s3 = h; q.v = g1;
    }
    this.seed = z;
    for (let k = this.n - 1; k >= 0; k--) {       // the bubbles: each a point going round a shrinking circle, a little faster every step
      const late = this.at[k]; if (late >= m) { this.at[k] = late - m; continue; }
      let x = this.x[k], y = this.y[k]; const s = this.s[k], co = this.c[k], l = this.l[k], r = this.r[k], B = this.cab[k] ? c : o, bl = B[0], br = B[1];
      for (let i = i0 + (late | 0); i < end; i++) { const t = x * co - y * s; y = x * s + y * co; x = t; bl[i] += y * l; br[i] += y * r; }
      if (x * x + y * y < 1e-7) { const j = --this.n; for (const A of this.rows) A[k] = A[j]; continue; }
      const w = this.up[k], t = 1 - w * w / 2; this.x[k] = x; this.y[k] = y; this.c[k] = (co - s * w) * t; this.s[k] = (s + co * w) * t; this.at[k] = 0;
    }
  }

  render(o, c, n, p) {
    const w = p.w; if (!this.live && !this.n && p.river.g < 0.012 && p.pipe <= 0 && p.depth <= 0 && !(w[0].wade || w[1].wade || w[2].wade || w[3].wade)) return;
    const O = this.O ||= [new Float32Array(128), new Float32Array(128)], C = this.C ||= [new Float32Array(128), new Float32Array(128)]; for (const b of [...O, ...C]) b.fill(0); for (let i = 0; i < n; i += STEP) { const m = Math.min(STEP, n - i); this.step(p, m / this.sr, m); this.sound(O, C, i, m); }
    for (let h = 0; h < 2; h++) for (const [d, s] of [[o[h], O[h]], [c[h], C[h]]]) for (let i = 0; i < n; i++) { const v = s[i], a = Math.abs(v); d[i] += a > 0.4 ? Math.sign(v) * (0.4 + 0.2 * Math.tanh((a - 0.4) / 0.2)) : v; }      // four wheels, the bow and a splash at once are no louder than one big sheet of water: a soft knee, as at the end of the mixer
  }
}
