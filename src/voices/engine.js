/* The engine: a real one, played back one engine cycle at a time.
 * The recording is the truck from the pump-bench project (a 300Tdi with its rebuilt fuel pump), cut at the start of every cycle: four firings, two turns of the crank.
 * Any speed and load is then put together from cycles that were really recorded close to that speed, joined at the same crank angle so the firing never stumbles.
 * Three stocks of cycles: L no load (idle, free revs), P full pull, O overrun. The turbo whine on top is the pump bench's own model, fitted to the same truck. */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** What the bulkhead gets while somebody sits in the cab. The low end of the recording is the tailpipe's steady 100 Hz, which hums. In the pump bench's cabin every firing of the idling engine is a thump of its own: the box swings once at 90 Hz, and is quiet till the next one comes. So at low revs most of the hum is taken out and the box is struck once for every firing; from 1300 rpm on the recording has its own again. Pitch, damping and softness are fitted to 186 firings of that idle, lined up and averaged: 50 to 125 Hz come out within 1 dB. HANDOFF, What one hears in the cab. */
// push: how hard one firing strikes the box, less: how much softer from 1500 rpm on, where the recording has its own. cut, hum: how much of the 100 Hz goes at tick-over and later. load: how far the clean thump gives way to a longer shove when she pulls. four: the cylinders, no two alike
export const SEAT = { push: 0.16, less: 0.4, cut: 0.95, hum: 0.3, load: 0.4, four: [1, 0.86, 1.10, 0.93] };
/** The engine from outside. The recording has a hole of 8 to 20 dB between 150 and 400 Hz, deepest at 250, where the body of the sound is, and is 4 to 9 dB too bright from 1.5 kHz on: that is the clatter which covered the ground. Held against a recording of a real engine of this kind, heard from behind her tailpipe. One bump fills the hole, less of it at tick-over, and one soft step takes the edge off; worked out third by third at 37 speeds and loads: 7.2 dB between the two before, 4.1 now. Nothing of this goes to the bulkhead (e). HANDOFF, The engine from outside. */
// hole: Hz, how sharp, and what is added there while she idles and from 1400 rpm on, in shares of what there is (7 and 12 dB). step: Hz, and what is left above it (-7 dB). all: how loud; pull, over, fast: how much less of everything while she pulls, on the overrun, and for every thousand turns above 3000, so that she is as loud as she was at any speed and load, within 1.5 dB. boom: how much the tailpipe is held back at high revs, and between which: from here its 100 Hz are tamer than right beside it
export const OUTSIDE = { hole: [257, 2.5, 1.24, 2.98], step: [1000, 0.447], all: 1.045, pull: 0.29, over: 0.24, fast: 0.16, boom: [1.05, 2050, 3150] };
class Seat {
  constructor(sr) { this.sr = sr; this.z = new Float64Array(10); this.lo = new Float32Array(128); this.kick = new Float32Array(128); this.shot = this.wait = -1; }
  /** The crank stands at th: is it a firing? No two cylinders push alike, none does it twice the same, and none is quite on time: up to 1 ms */
  fires(i, th, rnd) { const k = th * 4 | 0; if (k !== this.shot) { this.shot = k; this.wait = 0.001 * this.sr * rnd() | 0; } if (this.wait >= 0 && this.wait-- === 0) this.kick[i] = SEAT.four[k] * (0.82 + 0.36 * rnd()); }
  /** e: the bulkhead. push: how hard one firing hits, idle: 1 at tick-over to 0, cut: how much of the hum goes, gain: loudness */
  run(e, n, push, idle, cut, gain) {
    const { sr, z, lo, kick } = this, f = 74 + 16 * idle, r = Math.exp(-Math.PI * f / (1.6 + 0.6 * idle) / sr), turn = 2 * r * Math.cos(2 * Math.PI * f / sr), rr = r * r, soft = 1 - Math.exp(-1000 / ((1.6 - 0.54 * idle) * sr)), all = push * (1 - idle), change = push * idle * sr / (2 * Math.PI * f), w = 2 * Math.PI * 100 / sr, al = Math.sin(w), kb = al / (1 + al), c1 = 2 * Math.cos(w) / (1 + al), c2 = (1 - al) / (1 + al), k = 1 - Math.exp(-1 / (0.03 * sr)); let [p, a, b, x1, x2, y1, y2, cu, g, q] = z;
    for (let i = 0; i < n; i++) { p += kick[i]; kick[i] = 0; const v = p * soft; p -= v; q += v; const u = q * soft; q -= u; const s = u + turn * a - rr * b, x = lo[i], y = kb * (x - x2) + c1 * y1 - c2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; cu += (cut - cu) * k; g += (gain - g) * k; e[i] = (e[i] + x - cu * y + all * s + change * (s - a)) * g; b = a; a = s; }
    z[0] = p; z[1] = a; z[2] = b; z[3] = x1; z[4] = x2; z[5] = y1; z[6] = y2; z[7] = cu; z[8] = g; z[9] = q; for (let i = 0; i < 10; i++) if (Math.abs(z[i]) < 1e-15) z[i] = 0;
  }
}

class Stock {
  constructor(runs, x, sr) {
    const A = [], N = [], live = []; for (const m of runs) { for (let k = 0; k < m.length; k++) { const last = k === m.length - 1; A.push(m[k]); N.push(last ? m[k] - m[k - 1] : m[k + 1] - m[k]); live.push(last ? 0 : 1); } }   // the entry after a run's last cycle is only there to fade out on
    this.a = Float64Array.from(A); this.n = Float64Array.from(N); this.live = Uint8Array.from(live); this.rpm = this.n.map((n) => sr * 120 / n); this.x = x;
    this.order = [...A.keys()].filter((i) => live[i]).sort((i, j) => this.rpm[i] - this.rpm[j]);
    // even out loudness over engine speed, judged above 200 Hz where the ear does its judging; differences between neighbouring cycles stay
    const L = this.a.map((a, i) => { let s = 0, l = x[a | 0], e = (a + this.n[i]) | 0; for (let k = a | 0; k < e; k++) { l += (x[k] - l) * 0.039; s += (x[k] - l) ** 2; } return s / this.n[i]; });
    this.gain = new Float32Array(A.length); this.order.forEach((i, r) => { let s = 0, c = 0; for (let k = Math.max(0, r - 12); k <= Math.min(this.order.length - 1, r + 12); k++) { s += L[this.order[k]]; c++; } this.gain[i] = 1 / Math.sqrt(s / c); }); for (let i = 1; i < A.length; i++) if (!live[i]) this.gain[i] = this.gain[i - 1];
    this.i = this.order[0]; this.j = -1; this.w = 0; this.used = [-1, -1, -1, -1, -1];
  }
  /** a cycle recorded near this speed, not one just heard */
  pick(rpm, rnd) {
    const o = this.order; let lo = 0, hi = o.length - 1; while (lo < hi) { const k = (lo + hi) >> 1; if (this.rpm[o[k]] < rpm) lo = k + 1; else hi = k; }
    let a = lo, b = lo; while (b - a < 40 && ((a > 0 && this.rpm[o[a - 1]] > rpm * 0.965) || (b < o.length - 1 && this.rpm[o[b + 1]] < rpm * 1.035) || b - a < 9)) { if (a > 0) a--; if (b < o.length - 1) b++; if (a === 0 && b === o.length - 1) break; }
    let c = o[lo]; for (let k = 0; k < 8; k++) { c = o[a + Math.floor(rnd() * (b - a + 1))]; if (!this.used.includes(c)) break; } this.used[this.used.p = ((this.used.p | 0) + 1) % 5] = c; return c;
  }
  /** the crank has come round: carry on through the recording while its speed still fits, otherwise cross to another cycle */
  turn(rpm, rnd) { const k = this.i + 1; if (this.live[k] && Math.abs(this.rpm[k] / rpm - 1) < 0.035 && rnd() > 0.07) { this.i = k; this.j = -1; } else { this.j = k; this.i = this.pick(rpm, rnd); } }
  read(i, th) { const x = this.x, p = this.a[i] + th * this.n[i], k = p | 0, f = p - k, a = x[k - 1], b = x[k], c = x[k + 1], d = x[k + 2]; return (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) * this.gain[i]; }
  at(th) { let v = this.read(this.i, th); if (this.j >= 0) { const f = th / 0.45; if (f >= 1) this.j = -1; else { const s = Math.sin(f * 1.5708); v = v * s + this.read(this.j, th) * Math.cos(f * 1.5708) * (1.12 - 0.12 * f); } } return v; }
}

export default class Engine {
  /** rec: the recording {x: samples, sr, runs: [[stock, cycle starts...]], starter, fire, door, latch: [from, to]} */
  constructor(sr, rnd, rec) {
    this.sr = sr; this.rnd = rnd; this.rec = rec; this.k = rec.sr / sr; for (const g of 'LPO') this[g] = new Stock(rec.runs.filter((r) => r[0] === g).map((r) => r[1]), rec.x, rec.sr);
    this.th = 0; this.rpm = 750; this.on = 0; this.lv = 0; this.lo = 0; this.lo2 = 0; this.gm = [0, 0]; this.gt = [0, 0]; this.turbo = 0; this.ph = 0; this.fm = 0; this.was = 0; this.crank = 0; this.gr = [{ p: 0, t: 0 }, { p: 0, t: 0.5 }]; this.stroke = 0; this.fire = -1; this.play = -1; this.end = 0; this.amp = 0; this.y = new Float64Array(4); this.dim = OUTSIDE.all; this.more = OUTSIDE.hole[2]; { const [f, q] = OUTSIDE.hole, w = 2 * Math.PI * f / sr, al = Math.sin(w) / 2 / q; this.hole = [al / (1 + al), -2 * Math.cos(w) / (1 + al), (1 - al) / (1 + al)]; }
  }
  hit(k, a, o) { const s = k === 'door' ? this.rec.door : k === 'latch' ? this.rec.latch : 0; if (s) { this.play = s[0]; this.from = s[0]; this.end = s[1] - 2; let m = 1e-6; for (let i = s[0]; i < s[1]; i++) m = Math.max(m, Math.abs(this.rec.x[i])); this.amp = a * 0.2 / m * (o?.g ?? 1); const p = o?.pan || 0; this.sL = Math.min(1, 1 - p); this.sR = Math.min(1, 1 + p); } }
  raw(p) { const x = this.rec.x, k = p | 0, f = p - k; return x[k] + (x[k + 1] - x[k]) * f; }
  /** e: what goes to the bulkhead while somebody sits in the cab (cab.js), one channel, with nothing taken off for distance */
  render(o, c, n, p, e) {
    const { sr, rnd, L, P, O, rec } = this, K = (t) => 1 - Math.exp(-1 / (t * sr)), kR = K(0.012), kG = K(0.03), kS = 1 - Math.exp(-2 * Math.PI * 320 / sr), kB = 1 - Math.exp(-n / sr / 0.05);
    const pull = step(0.12, 0.6, p.load), over = step(0.02, 0.22, -p.load), high = step(2350, 2700, this.rpm), want = p.on ? Math.max(500, p.rpm) : 260;   // free revs were only recorded to 2550: above that, light load is a quieter pull
    const wP = pull + (1 - pull - Math.min(over, 1 - pull)) * high, wO = Math.min(over, 1 - pull), wL = Math.max(0, 1 - wP - wO);
    if (p.on && !this.was) { if (this.crank > 0.3) this.fire = rec.fire[0]; this.rpm = Math.max(500, p.rpm); for (const s of [L, P, O]) { s.i = s.pick(this.rpm, rnd); s.j = -1; } } this.was = p.on;
    // loudness (dB at 6.5 m): idle -36, a hard pull at 3000 rpm -18
    const x = clamp((this.rpm - 750) / 2000, -0.1, 1.5), level = 10 ** ((-39.5 + 10 * x + 7.5 * Math.max(0, p.load) ** 0.7) / 20), kOn = K(p.on ? (this.fire >= 0 ? 0.45 : 0.08) : 0.16);
    const pan = (q, g, m) => { const a = (clamp(q.pan, -1, 1) + 1) * 0.7854; g[0] += (q.g * Math.cos(a) * 1.414 * m - g[0]) * kB; g[1] += (q.g * Math.sin(a) * 1.414 * m - g[1]) * kB; }; pan(p.mid, this.gm, 1); pan(p.tail, this.gt, 1 - 0.8 * step(-0.02, 0.15, p.pipe));
    const low = 1 / (1 + 1.7 * (wP + wO) * step(2300, 3100, this.rpm));   // the exhaust microphone sat right at the tailpipe: at the driver's seat its 100 Hz boom is tamer; outside: boom in OUTSIDE
    const seat = e ? this.seat || (this.seat = new Seat(sr)) : null;
    const N0 = p.on ? Math.min(1.12, Math.sqrt(Math.max(0, (1 + p.boost) ** 0.286 - 1) / 0.253) * (0.94 + 0.06 * p.rpm / 4000)) : 0, kT = K(N0 > this.turbo ? 0.35 : 0.9), live = this.on > 1e-4 || p.on, crank = p.crank || this.crank > 1e-3 || this.fire >= 0;
    if (!live && !crank && this.play < 0) return; const [h0, h1, h2] = this.hole, [, , m0, m1] = OUTSIDE.hole, more = m0 + (m1 - m0) * step(800, 1400, this.rpm), [edge, left] = OUTSIDE.step, kE = 1 - Math.exp(-2 * Math.PI * edge / sr), dim = OUTSIDE.all * (1 - OUTSIDE.pull * wP * step(850, 1500, this.rpm)) * (1 - OUTSIDE.over * wO * step(1050, 1500, this.rpm)) / (1 + OUTSIDE.fast * Math.max(0, this.rpm - 3000) / 1000); const tame = 1 / (1 + OUTSIDE.boom[0] * (wP + wO) * step(OUTSIDE.boom[1], OUTSIDE.boom[2], this.rpm)); let [b0, b1, dull, deep] = this.y;
    for (let i = 0; i < n; i++) {
      let v = 0, t = 0; this.on += ((p.on ? 1 : 0) - this.on) * kOn; this.rpm += (want - this.rpm) * (p.on ? kR : kR * 0.1);
      if (live) {
        this.th += this.rpm / 120 / sr; if (this.th >= 1) { this.th -= 1; L.turn(this.rpm, rnd); P.turn(this.rpm, rnd); O.turn(this.rpm, rnd); }
        L.w += (wL - L.w) * kG; P.w += (wP - P.w) * kG; O.w += (wO - O.w) * kG; this.lv += (level - this.lv) * kG;
        if (L.w > 1e-3) v += L.at(this.th) * L.w; if (P.w > 1e-3) v += P.at(this.th) * P.w; if (O.w > 1e-3) v += O.at(this.th) * O.w; v *= this.lv * this.on;
        // turbo: shaft tone 2650 Hz at full speed, spooling up fast and running down slowly
        this.turbo += (N0 - this.turbo) * kT; const q = this.turbo; if (q > 0.15) { this.fm += (rnd() * 2 - 1 - this.fm) * 0.002; this.ph += 2650 * q * (1 + 0.05 * this.fm) / sr; this.ph -= this.ph | 0; t = Math.sin(6.2832 * this.ph) * q * q * q * (0.55 + 0.45 * Math.max(0, p.load)) * 0.0075 * this.on; }
      }
      if (crank) {   // the starter: overlapping snatches of the recorded one, heaving at each compression; then the recorded catch, straight into idle
        this.crank += (p.crank - this.crank) * K(0.03); this.stroke += 8.2 / sr; this.stroke -= this.stroke | 0; const heave = Math.cos(6.2832 * this.stroke);
        if (this.crank > 1e-3) for (const g of this.gr) { g.t += 1 / (0.16 * sr); if (g.t >= 1) { g.t -= 1; g.p = rec.starter[0] + rnd() * (rec.starter[1] - rec.starter[0] - 0.17 * rec.sr); } if (g.p) { g.p += this.k * (1 - 0.05 * heave); v += this.raw(g.p) * Math.sin(3.1416 * g.t) ** 2 * this.crank * (1 - 0.35 * heave); } }
        if (this.fire >= 0) { const f = (this.fire - rec.fire[0]) / (rec.fire[1] - rec.fire[0]); v += this.raw(this.fire) * 1.3 * (1 - step(0.45, 1, f)); this.fire += this.k; if (this.fire >= rec.fire[1]) this.fire = -1; }
      }
      // outside: the hole filled, the edge off. Below about 320 Hz it is mostly exhaust and comes from the tailpipe, above it is mostly the engine itself
      this.dim += (dim - this.dim) * kG; this.more += (more - this.more) * kG; const z = v + t, b = h0 * z + b0; b0 = b1 - h1 * b; b1 = -h0 * z - h2 * b; const q = z + this.more * b; dull += (q - dull) * kE; const u = (dull + left * (q - dull)) * this.dim; deep += (u - deep) * kS; const out = u - deep; let l = deep * tame * this.gt[0] + out * this.gm[0], r = deep * tame * this.gt[1] + out * this.gm[1];
      if (this.play >= 0) { const q = this.raw(this.play) * this.amp * Math.min(1, (this.play - this.from) / 60, (this.end - this.play) / 2500); if (e) { c[0][i] += 0.55 * q; c[1][i] += 0.8 * q; } else { l += q * this.sL; r += q * this.sR; } this.play += this.k; if (this.play >= this.end) this.play = -1; }
      o[0][i] += l; o[1][i] += r; this.lo += (v - this.lo) * kS; if (seat) { seat.lo[i] = this.lo * low; e[i] = v - this.lo + t + 2.6 * t; if (live) seat.fires(i, this.th, rnd); }
    }
    if (Math.abs(this.lo) < 1e-15) this.lo = 0; const y = this.y; y[0] = b0; y[1] = b1; y[2] = dull; y[3] = deep; for (let i = 0; i < 4; i++) if (Math.abs(y[i]) < 1e-15) y[i] = 0;
    // what separates idling from a hard pull is drawn together a little, as by the pump bench's compressor: 0.2 dB of every dB away from -28
    if (seat) { const idle = 1 - step(900, 1350, this.rpm), hard = Math.max(0, p.load); seat.run(e, n, this.on * level * SEAT.push * (0.62 + 0.38 * hard) * (1 - SEAT.less * step(1100, 1500, this.rpm)) * (1 - 0.92 * step(1300, 2200, this.rpm)), idle * (1 - SEAT.load * step(0.15, 0.7, hard)), SEAT.hum + (SEAT.cut - SEAT.hum) * idle, 10 ** ((-0.2 * (20 * Math.log10(level) + 28) - 1.5 * idle) / 20)); }
  }
}
