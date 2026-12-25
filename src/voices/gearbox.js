/* Gearbox, transfer box, propshafts, axles and brakes of the Defender.
 *
 * Every pair of gears is played tooth by tooth. Each tooth has its own small error, so a mesh tone carries the wobble of both its
 * shafts, and all of it has to get out through the ringing walls of the casing.
 * Teeth (from parts lists; the ratios agree): LT77 pinion 22 on layshaft 33; pairs 13/32, 19/27, 29/27, 37/19; reverse 14/32, straight
 * cut; 4th is straight through. LT230: 26 on the intermediate gear's 41, then 38/34 in high or 19/40 in low. Axles 13/46.
 * The player's own recording has lines just where these put them: the transfer box pair at 17.25, 24.1 and 31.28 per engine turn in
 * 3rd, 4th and 5th, the axles at 9.21 and (stronger) twice that, the propshaft joints at twice shaft speed. How loud each one is, on
 * the pull and on the overrun, is measured from those lines. Rattle and clonk are small simulations of parts loose in their backlash. */
import { cabOf } from './cab.js';
const TAU = Math.PI * 2, N = 4096, AXLE = 46 / 13, TB = 41 / 26;
const LAY = [0, 13, 19, 29, 0, 37, 14], OUT = [0, 32, 27, 27, 0, 19, 32];                    // teeth by gear, on the layshaft and on the mainshaft; the last is reverse
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), F = (n, x = 0) => new Float64Array(n).fill(x), K = (dt, t) => 1 - Math.exp(-dt / t);

/** Metal parts that ring: resonators at f (Hz) with sharpness q. The high ones reach the two ears out of step, as from all over a casing, and not as from one point. a = loudness, to a steady tone or (struck) to a blow. */
class Bank {
  constructor(sr, rnd, f, q, a, struck) {
    const n = this.n = f.length; this.c = F(n); this.s = F(n); this.l = F(n); this.r = F(n); this.w = F(n); this.x = F(n); this.y = F(n);
    f.forEach((h, i) => {
      const d = Math.exp(-Math.PI * h / q[i] / sr), g = a[i] * (struck ? 160 / sr : 2 * (1 - d)) * (rnd() < 0.5 ? -1 : 1), b = (rnd() - 0.5) * 0.7, w = (rnd() - 0.5) * Math.min(2, h / 400);
      this.c[i] = d * Math.cos(TAU * h / sr); this.s[i] = d * Math.sin(TAU * h / sr); this.l[i] = g * (1 - b); this.r[i] = g * (1 + b); this.w[i] = g * w;
    });
    this.in = new Float32Array(512); this.live = 0;                                             // what drives it, with room for a blow that runs on into the next block
  }
  /** Adds the ringing to L and R; falls asleep when it has died away. */
  run(L, R, n) {
    if (this.live <= 0) return; const u = this.in; let e = 0;
    for (let m = 0; m < this.n; m++) {
      const c = this.c[m], s = this.s[m], l = this.l[m], r = this.r[m], w = this.w[m]; let x = this.x[m], y = this.y[m];
      for (let i = 0; i < n; i++) { const t = x * c - y * s + u[i]; y = x * s + y * c; x = t; const q = y * w; L[i] += t * l + q; R[i] += t * r - q; }
      e += (x * x + y * y) * l * l; this.x[m] = x; this.y[m] = y;
    }
    this.live = e < 1e-12 ? this.live - 1 : 40; if (this.live <= 0) { this.x.fill(0); this.y.fill(0); }
    u.copyWithin(0, n, 512); u.fill(0, 512 - n);
  }
}

export default class Gearbox {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; let own = 33669; const mine = () => (own = own * 16807 % 2147483647) / 2147483647;   // this truck's gears and casing come from their own dice, the same every day; rnd is for what happens
    // harmonics of the tooth force. Helical gears share the load between teeth, so they fall off fast; the big low-range teeth less so, straight-cut reverse hardly. The axle's second is stronger than its first
    const wave = (...h) => { const t = new Float32Array(N); h.forEach((a, k) => { const q = mine() * TAU; for (let i = 0; i < N; i++) t[i] += a * Math.cos(TAU * (k + 1) * i / N + q); }); return t; };
    this.hel = wave(1, 0.42, 0.22, 0.12, 0.07, 0.04); this.big = wave(1, 0.6, 0.42, 0.26, 0.16, 0.1, 0.06); this.spur = wave(1, 0.85, 0.62, 0.5, 0.36, 0.27, 0.2, 0.14, 0.1);
    this.coast = wave(1, 0.45, 0.34, 0.2, 0.16, 0.1); this.bev = wave(0.55, 1, 0.3, 0.32, 0.14, 0.12); this.bevc = wave(1, 0.72, 0.4, 0.25, 0.15, 0.1);
    this.err = Float32Array.from({ length: 1024 }, () => mine() + mine() - 1);                    // what is wrong with each tooth
    // the casing. The recorded lines swell near 830, 1010 and 1160 Hz; the rest is what a cast aluminium box of that size has. Bolted up and full of oil it rings for 5-15 ms
    this.box = new Bank(sr, mine, [118, 187, 262, 341, 418, 537, 655, 742, 836, 1012, 1158, 1390, 1655, 1930, 2290, 2760, 3380, 4200, 5400], [5, 7, 8, 9, 10, 11, 12, 12, 13, 14, 14, 13, 12, 11, 10, 9, 8, 7, 6], [0.5, 0.6, 0.8, 0.8, 0.85, 0.9, 0.9, 0.9, 1.3, 1.1, 1.15, 0.8, 0.7, 0.58, 0.47, 0.37, 0.28, 0.2, 0.13]);
    // floor and chassis (up to 165 Hz), then the propshaft tubes, 1.2 m and 0.7 m of 51 mm steel: bending, twist, and ovalling at 2.5 kHz. Greasy, so they clonk and do not chime
    this.tube = new Bank(sr, mine, [64, 97, 165, 214, 391, 547, 590, 720, 1156, 1333, 1509, 1911, 2490, 3230], [2.5, 3, 6, 16, 18, 30, 34, 20, 38, 30, 40, 40, 44, 40], [0.7, 0.8, 1.2, 2, 2.6, 3.2, 3.4, 2.4, 3.2, 2.2, 2.4, 1.8, 1.8, 0.9], 1);
    // the levers, their gates and the selector rails: small, hard, dry
    this.gate = new Bank(sr, mine, [310, 610, 905, 1420, 2130, 2890, 3760, 5200, 7100], [5, 8, 12, 16, 20, 22, 24, 24, 22], [0.4, 0.6, 0.9, 1, 1, 0.9, 0.8, 0.6, 0.4], 1);
    // brake discs clamped between muddy pads: dull
    this.pad = new Bank(sr, mine, [290, 640, 1150, 1900, 2800, 4200], [4, 5, 7, 8, 8, 6], [0.6, 0.9, 1, 0.8, 0.5, 0.25]);
    for (const k of ['S', 'Y', 'X', 'L', 'R', 'OL', 'OR']) this[k] = new Float32Array(128);
    // shafts (turns a second), clutch and torque; one entry per mesh; loose gears; backlash; things about to happen; brakes; the way out
    this.e = this.inp = this.main = this.load = this.push = this.grip = this.fl = this.th = this.cyl = this.pair = this.was = 0; this.rev = 750; this.out = 9; this.nT = 9; this.gear = null; this.homed = 0; this.axle = F(2); this.amp = F(4, 1);
    this.ph = F(6); this.f = F(6); this.A = F(6); this.B = F(6); this.w = F(6); this.k1 = F(6); this.k2 = F(6); this.a0 = F(6, 1); this.a1 = F(6, 1); this.d0 = F(6); this.d1 = F(6); this.G = 0.03;
    this.gv = F(4); this.gy = F(4); this.gl = F(4, 1.5e-4); this.lv = F(3); this.ly = F(3); this.fast = 0; this.fresh = 1; this.evT = F(8); this.evK = F(8); this.evA = F(8); this.cl = this.rub = this.gr = this.grP = 0; this.gr0 = 1;
    this.wh = F(4); this.ba = F(4); this.dirt = Float32Array.from({ length: 192 }, () => 3 * rnd() ** 3); this.bl = this.br = this.spike = this.sq = this.sqP = this.sqF = this.sqW = this.dice = 0;
    this.nl = this.lo = this.pa = this.c1 = this.c2 = this.o1 = this.pan = 0; this.g = 1;
  }
  /** One blow of momentum a on a bank at sample i: a rough half-sine as long as the parts stay in contact (ms). Short is hard and bright. */
  knock(bank, i, a, ms) { const w = clamp(ms * this.sr / 1000 | 0, 3, 300), u = bank.in, q = a * this.sr / 5300 / w; for (let k = 0; k < w; k++) u[i + k] += q * Math.sin(Math.PI * (k + 0.5) / w) * (0.6 + 0.8 * this.rnd()); bank.live = 40; }
  later(t, k, a) { for (let j = 0; j < 8; j++) if (this.evT[j] <= 0) { this.evT[j] = t; this.evK[j] = k; this.evA[j] = a; return; } }

  render(o, c, n, p) {
    const sr = this.sr, dt = n / sr, rnd = this.rnd, { S, Y, X, L, R, OL, OR, box, tube, gate, pad } = this, prop = Math.abs(p.prop) / TAU, low = p.low;
    // ----- levers. A change: out of the gate with a clack, across, the synchro drags the shaft to its new speed, home; only then can the driveline clonk. A change of range leaves the main box in neutral -----
    if (this.gear === null) { this.gear = p.gear; this.low = low; this.lock = p.lock; }
    const flip = low !== this.low, moved = p.gear !== this.gear; this.nT = p.gear ? 0 : this.nT + dt; this.gear = p.gear; this.homed -= dt;   // homed: s for which the lever is already home, waiting for the clutch
    if (moved) {
      if (!p.gear) this.later(0.06, 1, 1); else if (this.homed <= 0) this.later(0.001, 3, 1);
      this.homed = !p.gear && !flip ? 0.65 : 0; if (this.homed) { this.later(0.21, 1, 0.35); if (prop > 0.3) this.later(0.27, 2, clamp(this.main / 12, 0.25, 1)); this.later(0.42, 3, 1); }
    } else if (this.nT > 0.6 && p.throttle > 0.02) { if (this.homed <= 0) { this.later(0.1, 1, 0.4); this.later(0.36, 3, 1); } this.homed = 0.65; }                             // in neutral the throttle means: clutch down, first gear, away
    if (flip) { const t = moved ? 0.14 : 0, g = prop > 0.2 ? 0.1 + Math.min(0.2, prop / 20) : 0; this.low = low; this.later(t + 0.004, 1, 0.6); if (g) this.later(t + 0.02, 6, g); this.later(t + 0.03 + g, 4, 1); }   // range: the dogs graunch if they still turn, then drop in
    if (p.lock !== this.lock) { this.lock = p.lock; this.later(0.004, 1, 0.7); this.later(0.09, 5, 1); }                                                                                // centre diff lock
    for (let j = 0; j < 8; j++) if (this.evT[j] > 0 && (this.evT[j] -= dt) <= 0) {
      const a = this.evA[j], k = this.evK[j];
      if (k === 1) { this.cl = 0.8 * a; this.knock(gate, 0, 1.6 * a, 0.3); this.knock(box, 0, 0.6 * a, 0.4); } else if (k === 2) this.rub = a;
      else if (k === 3) { this.cl = 0.2; this.knock(gate, 0, 0.7, 0.7); this.knock(box, 0, 1, 1.3); this.knock(tube, 0, 0.45, 3); }
      else if (k === 4) { this.knock(tube, 0, 0.8, 1.4); this.knock(box, 0, 1, 1); this.knock(gate, 0, 0.3, 0.5); } else if (k === 5) { this.knock(tube, 0, 0.35, 5); this.knock(box, 0, 0.4, 1.8); } else this.gr = this.gr0 = a;
    }
    // the crank, summed just as engine.js sums it, so that the gears answer the very knocks you hear and do not drift past them like a second engine
    const kR = K(1 / sr, p.on ? 0.012 : 0.12), want = p.on ? Math.max(500, p.rpm) : 260, run = Math.min(1, this.e / 5), seat = p.cab ? cabOf(p) : null; if (p.on && !this.was) this.rev = want; this.was = p.on; this.out = p.on ? 0 : this.out + dt;
    if (this.out < 1.476) for (let i = 0; i < n; i++) {                                            // engine.js turns on for 1.474 s after the engine is switched off
      this.rev += (want - this.rev) * kR; this.th += this.rev / 120 / sr; if (this.th >= 1) this.th -= 1; const k = this.th * 4 | 0; if (k !== this.cyl) { this.cyl = k; this.amp[k] += (0.5 + rnd() - this.amp[k]) * 0.4; }
      S[i] = -run * Math.cos(TAU * 4 * this.th) * this.amp[k];                                     // four pushes a cycle, never quite alike. The crank is slowest where a cylinder fires
    }
    // nothing turns and nothing rings: nothing to do
    if (!p.on && p.rpm < 20 && prop < 0.01 && this.e < 0.5 && this.main < 0.02 && box.live + tube.live + gate.live <= 0) return;

    // ----- shafts, in turns a second. In gear the box turns with the wheels, whatever the clutch does; in neutral the clutch comes up after the change and the engine turns it -----
    const gi = p.gear < 0 ? 6 : p.gear, ratio = !gi ? 0 : gi === 4 ? 1 : 1.5 * OUT[gi] / LAY[gi], rT = TB * (low ? 40 / 19 : 34 / 38), k3 = K(dt, 0.03), k7 = K(dt, 0.07), idle = !ratio && this.nT > 0.6 && this.homed <= 0;
    this.e += (p.rpm / 60 - this.e) * k3; this.main += (prop * rT - this.main) * k7; for (let i = 0; i < 2; i++) this.axle[i] += (Math.abs(p.w[2 * i].om + p.w[2 * i + 1].om) / 2 * AXLE / TAU - this.axle[i]) * k7;
    this.inp += ((ratio ? this.main * ratio : idle ? this.e : this.inp * 0.8) - this.inp) * K(dt, ratio ? 0.03 : idle ? 0.09 : 0.5); if (LAY[gi]) this.pair = gi;
    this.load += (Math.abs(p.tq) - this.load) * K(dt, 0.13); this.push += ((p.tq > 0.02 ? 1 : p.tq < -0.02 ? 0 : this.push) - this.push) * k7;              // how hard the teeth are pressed, and on which flank
    this.grip += ((ratio ? 0.1 + 0.35 * Math.min(1, this.load) : idle ? 1 : 0) - this.grip) * K(dt, 0.08);                                                   // how much of the engine's unevenness reaches the box
    const e = Math.max(this.e, 9), swing = this.grip * 0.05 * (12 / e) ** 2.2, V = swing * TAU * this.e * 0.04;                                              // those pushes swing the crank's speed by 5 % at tick-over, next to nothing above 2000 rpm. V: m/s at the teeth

    // ----- rattle: gears that carry no load are thrown to and fro across 0.1-0.2 mm of backlash. They hit both flanks at every push, and bounce -----
    if (V > 0.004) for (let g = 0; g < 4; g++) {
      if (ratio && g === (gi & 3)) continue;
      let v = this.gv[g], y = this.gy[g], lash = this.gl[g]; const drag = (9 + 4 * g) / sr, m = (1.5 - 0.25 * g) * (seat ? 0.3 : 1);      // the recorded engine idles with its own gears rattling along: in the cab, where nothing else covers it, that was heard twice
      for (let i = 0; i < n; i++) {
        const vd = V * S[i]; v -= drag; y += (v - vd) / sr; if (y >= 0 && y <= lash) continue;
        const d = Math.abs(v - vd), back = y > 0; if ((v > vd) === back) { v = vd + (back ? -0.45 : 0.45) * d; if (d > 0.012) this.knock(box, i, m * d, 0.14); }
        if (back) y = lash; else { y = 0; lash = 1e-4 * (0.6 + 0.3 * g + 1.1 * rnd()); }        // no two teeth have the same gap
      }
      this.gv[g] = v; this.gy[g] = y; this.gl[g] = lash;
    }

    // ----- the meshes: input pair, gear pair, transfer box input, transfer box range pair, front axle, rear axle -----
    const { load, push, err } = this, kA = k3 / n, rough = 0.22 + 0.38 * (1 - push), ripple = Math.min(0.45, 0.42 * (20 / e) ** 2.4), zl = LAY[this.pair] || 13, jog = Math.sqrt(dt * 60);
    this.fl += (rnd() - 0.5) * 0.7 * jog - this.fl * dt * 5; Y.fill(0, 0, n); X.fill(0, 0, n);
    for (let m = 0; m < 6; m++) {
      // f tooth rate, t share of the torque, up / dn loudness on the pull and on the overrun, z1 / z2 teeth, D / C tooth force on either flank, am how far the firing pulses shake it
      let f, t, up, dn, z1, z2, D = this.hel, C = this.coast, am = 1;
      if (m === 0) { f = 22 * this.inp; t = gi === 4 ? 0.5 : 1; up = 0.375; dn = 0.42; z1 = 22; z2 = 33; }
      else if (m === 1) { f = zl * this.inp / 1.5; t = LAY[gi] ? 1.5 : 0; up = 0.2; dn = 0.16; z1 = zl; z2 = OUT[this.pair] || 32; if (this.pair === 6) { D = C = this.spur; up = dn = 0.9; } }
      else if (m === 2) { f = 26 * this.main; t = ratio; up = low ? 0.5 : 0.36; dn = up * 0.7; z1 = 26; z2 = 41; }
      else if (m === 3) { z1 = low ? 19 : 38; z2 = low ? 40 : 34; f = z1 * this.main / TB; t = ratio * TB; up = low ? 1.3 : 0.456; dn = up * 0.6; if (low) D = this.big; am = 0.7; }
      else { f = 13 * this.axle[m - 4]; t = ratio * rT / 2; up = 0.7; dn = 0.8; z1 = 13; z2 = 46; D = this.bev; C = this.bevc; am = 0.35; }
      f *= 1 + 0.005 * this.fl; const w = this.w[m] += (rnd() - 0.5) * 0.4 * jog - this.w[m] * dt * 2.5;                                                     // nothing turns, or shares its load, perfectly evenly
      const v = (f / 600) ** (m < 4 ? 0.8 : 1.2) * ((ratio ? 0.1 : 0.04) + (load * t) ** 0.7) * Math.exp(0.5 * w), W = m < 4 ? Y : X, rp = ripple * am, fm = m < 3 ? swing * 0.5 : 0;
      let A = this.A[m], B = this.B[m], q = this.f[m] / sr; const dA = (up * v * push - A) * kA, dB = (dn * v * (1 - push) - B) * kA, dq = (f / sr - q) / n;
      this.f[m] = f; this.A[m] += dA * n; this.B[m] += dB * n; if (f < 2 || A + B + this.A[m] + this.B[m] < 1e-5) continue;
      let ph = this.ph[m], a0 = this.a0[m], a1 = this.a1[m], d0 = this.d0[m], d1 = this.d1[m];
      for (let i = 0; i < n; i++) {
        const s = S[i]; q += dq; A += dA; B += dB; ph += q * (1 + fm * s);
        if (ph >= 1) {                                                                          // the next pair of teeth. The gears run out of true, and every tooth has its own error in height (a) and spacing (d)
          ph -= 1; const i1 = this.k1[m] = (this.k1[m] + 1) % z1, i2 = this.k2[m] = (this.k2[m] + 1) % z2, j1 = i1 + 64 * m, j2 = i2 + 64 * m + 400; a0 = a1; d0 = d1;
          a1 = 1 + rough * (0.7 * Math.cos(TAU * i1 / z1) + 0.6 * Math.cos(TAU * i2 / z2 + m) + err[j1] + err[j2] + 2.2 * (rnd() + rnd() - 1)); d1 = rough * (0.08 * (err[j1 + 31] + err[j2 + 49]) + 0.16 * (rnd() - 0.5));
        }
        const j = (ph + 1 + d0 + (d1 - d0) * ph) * N & N - 1; W[i] += (A * D[j] + B * C[j]) * (a0 + (a1 - a0) * ph) * (1 + rp * s);
      }
      this.ph[m] = ph; this.a0[m] = a0; this.a1[m] = a1; this.d0[m] = d0; this.d1[m] = d1;
    }

    // ----- into the metal: the meshes, with oil and rolling bearings that hiss a little by themselves and a lot between loaded teeth; the synchro's rub, the dogs' graunch, the lever's clatter -----
    const u = box.in, t = tube.in, turn = this.inp + this.main, oil = 0.05 * Math.min(1.5, turn / 80), kn = 1 - Math.exp(-TAU * 2600 / sr), kr = Math.exp(-20 / sr), kl = Math.exp(-28 / sr), G = this.G += ((low ? 0.035 : 0.024) * (seat ? 0.36 : 1) - this.G) * k3, ax = seat ? 0.45 : 0.9;          // in low the casing strains hardest. In the seat over it the tones of the teeth were as loud as the engine: on the pump bench they lie 12 to 14 dB under it
    if (turn > 0.3) box.live = tube.live = 40;
    for (let i = 0; i < n; i++) {
      this.nl += (rnd() * 2 - 1 - this.nl) * kn; const nz = this.nl * 2.6; let x = Y[i] * (1 + 0.9 * nz) + nz * oil;
      if (this.rub > 0.004) { this.rub *= kr; this.grP += (60 + 420 * this.rub) / sr; if (this.grP >= 1) this.grP -= 1; x += 1.8 * nz * this.rub * (0.4 + 0.6 * Math.abs(1 - 2 * this.grP)); }
      if (this.gr > 0) { this.gr -= 1 / sr; this.grP += (40 + 500 * this.gr) / sr; if (this.grP >= 1) { this.grP -= 0.6 + 0.8 * rnd(); const a = rnd() * Math.sin(Math.PI * this.gr / this.gr0); this.knock(box, i, 0.7 * a, 0.3); this.knock(gate, i, 0.4 * a, 0.2); } }
      if (this.cl > 0.003) { this.cl *= kl; if (rnd() < 110 / sr) { const a = this.cl * (0.3 + rnd()); this.knock(gate, i, a, 0.12 + 0.3 * rnd()); this.knock(box, i, 0.4 * a, 0.4); } }
      u[i] += x * G; t[i] += X[i] * (1 + 0.8 * nz) * G * ax;
    }

    // ----- backlash in transfer box, propshaft splines and joints, and diffs. Torque, and the spring of the shafts it had wound up, throw the slack across in some 10, 15 and 25 ms, so it is k-lo-nk and not a click. Faster is louder; torque that hunts wears the clonk out for a while -----
    const reach = 0.95 * (ratio * rT / 7.08) ** 0.25, kt = 1 - Math.exp(-170 / sr), t0 = this.fast; this.fresh += (1 - this.fresh) * K(dt, 0.8);
    for (let j = 0; j < 3; j++) {
      const acc = 13000 / (1 + 2 * j), top = Math.sqrt(4 * acc); let v = this.lv[j], y = this.ly[j], q = t0;
      for (let i = 0; i < n; i++) {
        const d = (p.tq - q) * kt; q += d; v = (v + (q - 0.01) * acc / sr + 0.6 * top * d) * (1 - 12 / sr); y += v / sr; if (y <= 1 && y >= -1) continue;
        y = y > 0 ? 1 : -1; const h = v * y / top; if (h <= 0) continue; v *= -0.28; if (h < 0.05) { v = 0; continue; }
        const a = h ** 1.4 * reach * this.fresh * (0.85 + 0.3 * rnd()); this.fresh *= 0.9; this.knock(tube, i, a * (0.4 + 0.2 * j), 0.4 + 0.3 * j); this.knock(box, i, a * 0.3, 0.6);
      }
      this.lv[j] = v; this.ly[j] = y; this.fast = q;
    }

    // ----- brakes: clay and grit between pads and discs. No disc runs true, and each carries a few bad patches round and round, slowly wearing off, so it grinds in time with its wheel. One stop in three squeals over the last half metre a second -----
    if (p.brake < 0.05) this.dice = 0; else if (!this.dice) { this.dice = rnd() < 0.35 ? 1 : -1; this.sqF = 1900 + 800 * rnd(); this.sqW = rnd() * 4 | 0; }
    let bl = 0, br = 0, roll = 0;
    for (let i = 0; i < 4; i++) {
      const w = p.w[i], r = Math.min(Math.abs(w.om), 60), was = i * 48 + (this.wh[i] * 48 | 0); this.wh[i] = (this.wh[i] + r * dt / TAU) % 1; const k = i * 48 + (this.wh[i] * 48 | 0); if (k !== was) this.dirt[k] += (3 * rnd() ** 3 - this.dirt[k]) * 0.2;
      this.ba[i] += (p.brake * clamp(0.1 + 0.7 * w.clog + 3 * w.sink + 0.3 * p.wet, 0, 1) * (r / 12) ** 0.7 * w.g - this.ba[i]) * k3; roll += r / 4;
      const a = this.ba[i] * (0.15 + this.dirt[k]) * (1 + 0.7 * Math.cos(TAU * this.wh[i] + i)), th = (w.pan + 1) * Math.PI / 4; bl += a * Math.cos(th); br += a * Math.sin(th);
    }
    const bl0 = this.bl, br0 = this.br, sq0 = this.sq, W = p.w[this.sqW], B = pad.in; this.bl = bl; this.br = br;
    this.sq += ((this.dice > 0 && roll > 0.12 && roll < 1.4 ? 0.4 + 0.3 * this.dirt[this.sqW * 48 + (this.wh[this.sqW] * 48 | 0)] : 0) - sq0) * K(dt, 0.025);
    if (bl + br + bl0 + br0 > 1e-4 || sq0 > 0.01) {
      const th = (W.pan + 1) * Math.PI / 4, sl = 0.02 * W.g * Math.cos(th), sR = 0.02 * W.g * Math.sin(th); X.fill(0, 0, n); Y.fill(0, 0, n); pad.live = 40;
      for (let i = 0; i < n; i++) { if (rnd() < 60 * roll / sr) this.spike = rnd() ** 2; this.spike *= 1 - 700 / sr; B[i] += (rnd() * 2 - 1) * (0.09 + 0.3 * this.spike); }
      pad.run(X, Y, n);
      for (let i = 0; i < n; i++) {
        const k = i / n, sq = sq0 + (this.sq - sq0) * k; let y = 0; if (sq > 0.01) { this.sqP += this.sqF * (0.95 + 0.05 * sq + 0.012 * this.fl + X[i]) / sr; if (this.sqP >= 1) this.sqP -= 1; const s = Math.sin(TAU * this.sqP); y = sq * (s + 0.6 * s * s - 0.3) * (1 + 25 * X[i]); }   // rough: it slips on the same grit
        const l = X[i] * (bl0 + (bl - bl0) * k) + y * sl, r = Y[i] * (br0 + (br - br0) * k) + y * sR; o[0][i] += l; o[1][i] += r; if (p.cab) { c[0][i] += l * 0.1; c[1][i] += r * 0.1; }
      }
    }

    // ----- the way out: through the floor into the cab (the driver sits left of it), and, much fainter and duller, out from under the truck -----
    L.fill(0, 0, n); R.fill(0, 0, n); OL.fill(0, 0, n); OR.fill(0, 0, n); box.run(L, R, n); tube.run(OL, OR, n); gate.run(OL, OR, n);
    const g0 = this.g; this.g += (p.mid.g - g0) * k3; this.pan += (p.mid.pan - this.pan) * k3; const th = (this.pan + 1) * Math.PI / 4, gl = Math.cos(th) * 1.414, gr = Math.sin(th) * 1.414;
    const much = seat ? seat.gears : 0, kc = 1 - Math.exp(-TAU * 2400 * Math.sqrt(much) / sr), ko = 1 - Math.exp(-TAU * 1500 / sr), kw = 1 - Math.exp(-TAU * 130 / sr), hum = 0.01 * Math.min(1, (prop / 30) ** 1.5); if (!p.cab) this.c1 = this.c2 = 0;
    for (let i = 0; i < n; i++) {
      // the propshaft joints speed up and slow down twice a turn: a faint thrum
      this.pa += 2 * prop / sr; if (this.pa >= 1) this.pa -= 1; this.lo += (rnd() * 2 - 1 - this.lo) * kw; const tw = Math.sin(TAU * this.pa), thrum = hum * (tw * 0.5 + this.lo * 5 * (1 + tw));
      this.o1 += ((L[i] + R[i]) * 0.15 + (OL[i] + OR[i]) * 0.38 + thrum - this.o1) * ko; const y = this.o1 * (g0 + (this.g - g0) * i / n); o[0][i] += y * gl; o[1][i] += y * gr;
      if (p.cab) { this.c1 += (L[i] + OL[i] - this.c1) * kc; this.c2 += (R[i] + OR[i] - this.c2) * kc; c[0][i] += (this.c1 * gl + thrum) * much; c[1][i] += (this.c2 * gr + thrum) * much; }
    }
  }
}
