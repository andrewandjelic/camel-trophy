/* What tyres, boots and a shovel do to wet ground.
 *
 * Wet clay is heard when it lets go of air: a flurry of small pops, each a pocket with a note of its own, very unequal, never evenly spaced, with a smear of wet noise between.
 * (Pops at an even pace through one gliding note are a duck; pops without a pause are rain.) So everything here is one kind of event: a soft push, once or many times over,
 * that sets a pocket of air, a panel or a pole ringing for a few cycles and throws up a little hiss. There is no steady noise and no loop anywhere. */
const TAU = Math.PI * 2, PITCH = TAU * 0.405 / 26;                        // metres of tread from one lug to the next on the same side
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ramp = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const near = (g) => (g > 1 ? Math.sqrt(g) : g);                           // from the seat all four wheels have a g of 2.5, and at that the mud would drown the engine

class Event {
  constructor() { this.y1 = this.y2 = this.y3 = this.y4 = this.y5 = this.y6 = this.x1 = this.x2 = this.z1 = this.z2 = this.s1 = this.s2 = this.en = this.es = this.rest = this.seed = 0; this.plain(0, 0); this.on = 0; }
  /** Back to one plain knock, t seconds from now. */
  plain(t, a) {
    this.on = this.new = 1; this.t = t; this.next = 0; this.amp = a; this.gl = this.gr = this.cl = this.cr = this.tail = this.c1 = this.c2 = this.c3 = this.n1 = this.n2 = this.n3 = 0;
    this.train(1, 0.01, 1, 0, 1, 0); this.wet(0.001, 0, 0.003); this.notes(300, 3, 1, 2, 0, 3);
    this.up = this.alt = this.last = 1;                                   // alt: every second push weaker and higher, a lug pulling out after it pressed in; last: how much louder the last push is
    this.tg = 0.05; this.wob = this.spread = this.tilt = 0;               // the first note slides to fe in about tg seconds; wob: it also differs from push to push
                                                                          // spread > 0: every push opens a pocket with a second note of its own, up to so many times higher; tilt: how much weaker the high ones are
    return this;
  }
  /** Many pushes: how many, seconds apart, how that has changed by the last, how uneven it is; how strong the last is beside the first, how much they scatter. */
  train(n, gap, gapK, gapR, ampK, R) { this.left = n; this.gap = gap; this.gapK = gapK ** (1 / n); this.gapR = gapR; this.ampK = ampK ** (1 / n); this.R = R; return this; }
  /** Seconds a push takes, how much wet noise goes with it, and for how long. */
  wet(len, nz, nl) { this.len = len; this.nz = nz; this.nl = nl; return this; }
  /** The first note, how sharp it is (down to a tenth after 0.7 q cycles) and how loud; the second, r2 times higher, how loud and how sharp; without spread also a third, r3 times higher still. */
  notes(f, q, m1, r2, m2, qh, r3 = 2, m3 = 0) { this.f = this.fe = f; this.q = q; this.m1 = m1; this.r2 = r2; this.m2 = m2; this.r3 = r3; this.m3 = m3; this.qh = qh; return this; }
}

export default class Mud {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; this.dt = 0; this.cab = 0; this.metal = 0; this.claw = this.heave = 1; this.at = { g: 1, pan: 0 }; this.pool = Array.from({ length: 160 }, () => new Event()); this.spare = new Event();
    this.W = [0, 1, 2, 3].map(() => ({ lugs: new Event(), grit: new Event(), tread: new Float32Array(5).fill(1), g: 0, pan: 0, slip: 0, turn: 0, v: 0, sink: -1, soft: 0, was: 0, ph: 0, x: 0, step: 0.2, patch: 0, rev: 0, load: 1, choke: 0, stuck: 0, calm: 0, bed: 0.1, stony: 0.1 }));
  }
  /** A free event t seconds from now, a loud, heard from place w; cab: how much of it comes through the bodywork. When all are busy it goes unheard. */
  ev(t, a, w, cab = 0) {
    let i = 0; while (i < this.pool.length && this.pool[i].on) i++; const v = (this.pool[i] ?? this.spare).plain(t, a);
    this.aim(v, w.g, clamp(w.pan + 0.2 * (this.rnd() - 0.5), -1, 1), cab); return v;
  }
  aim(v, g, pan, cab) { const x = (pan + 1) * Math.PI / 4, l = g * Math.cos(x), r = g * Math.sin(x); v.gl = l; v.gr = r; v.cl = this.cab * cab * l; v.cr = this.cab * cab * r; }

  // ---------- what the ground does ----------
  /** Air pressed out of a pocket (out = 0) or sucked back in (out = 1) past a sticky lip. size 0: the hollow behind one lug, about 1000 Hz; 1: a bucketful, 300 Hz.
   * The pops come faster and faster. Pressed shut, they fade as the note climbs; pulled open, they swell to the last seal breaking. */
  squelch(t, a, size, out, w, slow = 1) {
    const { rnd } = this, n = 11 + (11 + 27 * size) * (0.5 + rnd()) | 0, f = 1000 * 0.3 ** size * (0.8 + 0.45 * rnd()), T = 0.0045 * (0.5 + size) * slow * n, v = this.ev(t, a * (out ? 0.15 : 0.6), w);
    v.train(n, 1.65 * T / n, 0.4, 1, out ? 4 : 0.1, 0.15).wet(0.0013 * (0.5 + size), 1.2, 0.014 * (0.6 + size)).notes(f * (out ? 1 : 0.45), 5, 0.15, 1.8, 0.35, 8.5);
    v.fe = f * (out ? 0.6 : 1.4); v.tg = T * 0.5; v.spread = 8; v.tilt = 1.1; v.last = out ? 1.2 : 1; return v;
  }
  /** A deep hole filling with air in a few big gulps. */
  glug(t, a, size, w) { const { rnd } = this; for (let i = 2 + 3.5 * rnd() | 0; i > 0; i--) { this.squelch(t, a * (0.2 + 0.25 * rnd()), 1.3, 0, w, 0.6); t += (0.07 + 0.09 * size) * (0.7 + 0.7 * rnd()); } }
  /** Something soft s metres across lands at u m/s. It pushes for as long as it takes to flatten, about s / u: big ones thud, small ones tick. */
  slap(t, a, s, u, f, w) { const len = clamp(s / u * 0.3, 0.0005, 0.006); return this.ev(t, a, w).wet(len, 0.9, len * 2).notes(f, 2, 1, 3 + 2 * this.rnd(), 0.6, 1.8, 2.6, 0.4); }
  /** Crumbs coming back down. */
  patter(t, a, n, w) { const { rnd } = this; for (; n > 0; n--) { const s = rnd(); this.squelch(t + 0.7 * rnd(), a * (0.25 + s * s), 0.5 * s, 0, w); } }
  /** Clay slung off the tread at u m/s lands on the thin aluminium of the arch in a few lumps, loud inside. Most of it sticks; now and then crumbs reach the ground a moment later. */
  clod(t, a, u, w) {
    const { rnd } = this, s = 0.015 + 0.05 * rnd() ** 2, n = 2 + 6 * rnd() | 0, v = this.ev(t, a * (0.085 + 1.6 * s), w, 2.8);
    v.train(n, 0.012, 1, 1, 0.5, 0.15).wet(clamp(0.08 * s / u, 0.0003, 0.001), 3, 0.005).notes(160 * (0.7 + 0.8 * rnd()), 3, 0.5, 1.4 + 0.6 * rnd(), 1, 4).spread = 1.8;
    v.gl *= 0.5; v.gr *= 0.5; if (rnd() < 0.3) this.patter(t + 0.3 + 0.4 * rnd(), a * 0.6, 1 + 3 * rnd() | 0, w);
  }
  /** A small stone on the same panel. */
  ping(a, w) { const { rnd } = this, v = this.ev(0, a, w, 1).train(1 + 2 * rnd() | 0, 0.02 + 0.03 * rnd(), 1, 0, 0.16, 0).wet(0.00006, 0, 0.003).notes(900 + 1500 * rnd() ** 2, 13, 1, 1.6 + 0.6 * rnd(), 0.7, 16, 1.6, 0.45); v.gl *= 0.6; v.gr *= 0.6; }
  /** Grit crushed under a boot or a blade, every grain with a note of its own. */
  crunch(t, a, n, gap, w) { this.ev(t, a, w).train(n, gap, 1.3, 1, 0.43, 0.5).wet(0.001, 1.4, 0.005).notes(110, 2.6, 0.085, 4.2, 1, 2.6).spread = 12; }
  /** A wheel comes unstuck: one long suck, the clay slapping shut behind it, crumbs. */
  schlop(a, big, w) { const v = this.squelch(0, a, 0.6 + 0.4 * big, 1, w, 1.4); v.last = 2; this.slap(v.left * v.gap * 0.6, a * 0.6, 0.08, 3, 85, w); this.patter(0.45, a * 0.15, 5 + 4 * this.rnd() | 0, w); }
  /** A tyre drops on to the next log, pole or rung: a hollow knock at f that hardly rings, wet as the wood is, loose neighbours clattering, and the thump. A rung clanks high and bright against its rail. */
  knock(a, rung, f, w) {
    const { rnd } = this, v = this.ev(0, a, w, 0.5).wet(0.0004, rung ? 1.3 : 0.04, 0.015), c = this.ev(0.01 + 0.03 * rnd(), a * 0.2, w, 0.3); this.ev(0, a * 0.73, w, 1).wet(0.001, 1, 0.006).notes(85, 2.7, 1, 3, 0.3, 1.8);
    if (rung) { v.notes(f, 3.7, 0.4, 2.6, 0.18, 7, 1.86, 0.25); c.train(1 + 7 * rnd() | 0, 0.005, 0.6, 0.7, 0.3, 0.5).wet(0.00013, 1.1, 0.004).notes(3700 + 600 * rnd(), 45, 1, 1.46, 0.64, 60).spread = 1.5; }
    else { v.notes(f, 3.8, 0.23, 1.3, 1.2, 2.7, 2.3, 0.12); c.train(1 + 8 * rnd() | 0, 0.009, 0.3, 0.5, 0.1, 0.3).wet(0.00026, 0.04, 0.015).notes(f * 1.4, 3.8, 0.23, 1.3, 1.2, 2.7, 2.3, 0.12); }
  }
  /** Wet rubber dragged across wood sticks and lets go many times. */
  rub(a, w) { const { rnd } = this; this.ev(0, a, w, 0.3).train(8 + 20 * rnd() | 0, 0.006 + 0.007 * rnd(), 1.5, 0.8, 0.6, 0.4).wet(0.0004, 3, 0.002).notes(170 + 200 * rnd(), 2, 0.3, 2.8, 1, 3).spread = 6; }

  hit(name, a, o) {
    const w = this.at, { rnd } = this, m = clamp(o?.mud ?? 0, 0, 1); w.g = near(o?.g ?? 1); w.pan = o?.pan ?? 0;
    if (name === 'step') {
      this.slap(0, a * (0.03 + 0.06 * m), 0.01, 3, 100 - 30 * m, w);
      if (m < 0.95) {                                                     // packed dirt: grit crushed as the weight rolls from heel to toe, and trickling back
        const T = 0.16 + 0.08 * rnd(), g = 0.42 * a * (1 - m); this.crunch(0.04, g * 0.05, 140 * T | 0, 0.005, w); this.crunch(0.003, g * 0.003, 66, 0.007, w); this.slap(T, g * 0.02, 0.01, 3, 110, w); this.crunch(T, g * 0.001, 50, 0.009, w);
      }
      if (m > 0.05) { this.squelch(0.012, a * m * 0.13, 0.45 + 0.3 * m, 0, w); this.squelch(0.33, a * m * 0.145, 0.45 + 0.35 * m, 1, w); this.patter(0.5, a * m * 0.04, 1 + 4 * (o.wet ?? 0.5) * rnd() | 0, w); }
    } else if (name === 'dig') {                                          // the blade slices in, the clay is torn loose and lands beside the hole; the next stroke comes 0.95 s later
      this.crunch(0, a * 0.014, 40, 0.004, w); this.squelch(0.02, a * 0.06, 0.4, 0, w); this.squelch(0.2, a * 0.1, 0.75, 1, w);
      this.slap(0.6, a * 0.2, 0.16, 4, 72, w).nz = 1.4; this.squelch(0.6, a * 0.1, 0.6, 0, w); this.patter(0.64, a * 0.06, 5, w);
    }
  }

  // ---------- the wheels ----------
  chance(perSecond) { return this.rnd() < perSecond * this.dt; }
  render(o, c, n, p) {
    const { rnd } = this, dt = this.dt = n / this.sr, k = 1 - Math.exp(-dt / 0.02); this.cab = p.cab;
    const soft = Math.max(p.w[0].soft, p.w[1].soft, p.w[2].soft, p.w[3].soft); this.metal += (ramp(0.08, 0.14, soft) - this.metal) * (1 - Math.exp(-dt / 2));       // kind 2 does not say which: ladders lie in bogs, poles on firmer ground
    if (this.chance(6)) this.claw = Math.min(1, 0.02 + 1.8 * rnd() ** 4); this.heave += (this.claw - this.heave) * (1 - Math.exp(-dt / 0.04));       // the truck rocks as it claws at the mud, so its wheels bite and let go together: a few big bites, with little between
    for (let i = 0; i < 4; i++) {
      const w = p.w[i], W = this.W[i]; if (W.sink < 0) W.was = W.sink = w.sink;
      W.g += (near(w.g) - W.g) * k; W.pan += (w.pan - W.pan) * k; W.slip += (Math.abs(w.slip) - W.slip) * k; W.turn += (Math.abs(w.om) * 0.405 - W.turn) * k; W.v += (Math.abs(w.vf) - W.v) * k; W.sink += (w.sink - W.sink) * k; W.soft += (w.soft - W.soft) * k;
      const { slip, turn, v } = W, go = Math.max(turn, slip), lug = clamp(2 * go / PITCH, 1, 600), crawl = 1 - ramp(0.4, 1.6, v);                    // lug: lugs a second, both sides of the tread
      const dry = 1 - ramp(0.15, 0.8, w.wade), press = w.air ? 0 : clamp(w.N / 6500, 0, 1.3) ** 0.5 * dry, deep = clamp((W.sink - 0.012) / 0.1, 0, 1.1), big = clamp(0.3 * deep + 1.2 * W.soft, 0, 1);
      const firm = (w.kind ? 0.4 : 1) * (1 - ramp(0.006, 0.045, W.sink)), churn = dry * deep * Math.min(1.1, 1.45 * slip / (slip + 1.6)), throws = churn * (0.5 + 0.5 * this.heave);        // churn: 1 when slipping at 4 m/s

      // Clay rides round on the tread in patches about half a metre long and loads the lugs unevenly: the beat of a churning wheel. Now and then a patch is flung off,
      // or the side of the trench slumps in and chokes the wheel until it has dug itself clear.
      W.rev += 2.8 * go * dt; if (W.rev > 1) {
        W.rev = -0.8 * rnd(); W.patch = (W.patch + 1) % 5; const was = W.tread[W.patch];
        if (rnd() < 0.5) { const q = W.tread[W.patch] = 0.15 + 0.75 * ramp(0.2, 0.6, rnd()); if (churn > 0.05 && was - q > 0.2) this.clod(0.1 * rnd(), 0.2 * throws * (was - q), 2 + 0.7 * slip, W); }
      }
      W.choke -= dt; if (churn > 0.05 && W.choke < 0 && this.chance(14)) {
        const T = 0.04 + 0.3 * rnd() ** 2, a = press * Math.min(0.9, churn * this.heave); W.choke = 0.6 * T; this.slap(0, a * 0.38 * (0.5 + 0.6 * rnd()), 0.07, 3, 65 * 5 ** rnd(), W); this.squelch(0, a * (0.6 + 1.7 * T), 0.2 + 0.8 * big * rnd(), rnd() < 0.5 ? 1 : 0, W, 0.6 + 2 * T);
        if (rnd() < 0.3 + 0.7 * w.clog) this.clod(T, (0.045 + 0.2 * T) * throws, 2 + 0.7 * slip, W);
      }
      W.load += ((W.choke > 0 ? 0.12 : W.tread[W.patch]) - W.load) * (1 - Math.exp(-dt / 0.012));
      if (churn > 0.05 && this.chance(0.3 * slip * (0.3 + w.clog))) this.clod(0, 0.1 * throws, 2 + 0.7 * slip, W);

      // A dirt road changes every couple of metres: washed firm and fine, or loose and coarse, with stones to throw.
      if (this.chance(0.5 * go)) W.bed = rnd() ** 3; W.stony += (W.bed - W.stony) * (1 - Math.exp(-dt / 0.03)); const loose = 0.3 + 2.2 * W.stony;

      // The tread itself, lug by lug. Spinning: slaps, with the trench behind them ringing lower the more clay is in it; weaker each as they come faster. Rolling in mud: small pockets pressed shut and pulled open. On the road: a dull crunch.
      const L = W.lugs, spinA = 1.15 * press * throws * W.load * (1 - 0.4 * w.clog) * Math.min(1, 60 / lug) ** 0.25, rollA = 0.21 * press * deep * W.load * Math.min(turn, 4) ** 0.5 / (1 + 2 * slip);
      const roadA = 0.01 * press * firm * loose * Math.min(go, 12) ** 0.6 * (1 + 0.1 * slip), sum = spinA + rollA + roadA;
      if (this.keep(L, sum, W)) {
        const q = roadA / sum, s = spinA / sum;                            // how much of it is road, and how much spinning
        L.gap = 1 / lug; L.gapR = 0.15 + 0.45 * q; L.R = 0.15 + 0.2 * q; L.alt = 0.4 + 0.2 * q; L.wet(0.0004 + 0.0011 * q, 1.3, 0.0085 - 0.007 * q).notes(L.f, 1.2 + 0.5 * q, 0.05 + 0.95 * q + 0.4 * s, 2.8 - 0.5 * q + 0.6 * s, 0.64 + 0.36 * q, 2.6);
        L.fe = (1 - q) * (500 - 200 * s) * (1.5 - 0.7 * W.load) + q * 130; L.wob = 0.3; L.spread = 10 - 5 * q - 2 * s; L.tilt = 1.1;
      }
      // Loose grit under the tread, and stones thrown at the arches.
      const G = W.grit;
      if (this.keep(G, 0.0074 * press * firm * loose * Math.min(go, 12) ** 0.7 * (1 + 0.1 * slip), W)) { G.gap = (0.7 + W.stony) / clamp(20 + 45 * go, 20, 600); G.gapR = 1; G.R = 0.15; G.spread = 14; G.wet(0.0001, 0.8, 0.0012).notes(190 - 90 * W.stony, 1.5, 0.5, 2.6, 1, 2.6); }
      if (firm * dry * v > 2 && this.chance(0.008 * v * v * firm * loose)) this.ping(0.1 * (0.3 + rnd()) * Math.min(1, v / 8), W);

      // Rolling, most lugs make next to no noise; one in ten lands with a soft thud and squeezes a little air out, one in fifty has caught a pocket and sucks as it pulls out.
      W.ph += 2 * turn / PITCH * dt; if (W.ph > 1) {
        W.ph -= Math.floor(W.ph); const u = rnd(), a = press * deep * (0.4 + 0.3 * Math.min(v, 3)) / (1 + slip);
        if (u < 0.1 && a > 0.15) { this.slap(0, a * 0.06 * rnd(), 0.05, 2, 90 * 4 ** rnd(), W); this.squelch(0, a * 0.11 * (0.3 + rnd()), 0.3 * rnd(), 0, W, 0.5); if (u < 0.018) this.squelch(0.25 / (v + 0.3), a * 0.32 * (0.7 + 0.5 * rnd()), 0.5 + 0.5 * rnd(), 1, W, 0.9 + 0.6 * crawl); }
      }
      // A bigger hollow under the tyre now and then; slow, heavy and followed by gulps when the wheel has sunk deep and hardly moves.
      const move = deep * Math.min(1, 3 * turn + 0.6 * v) / (1 + slip);
      if (press * move > 0.02 && this.chance((0.1 + 0.25 * v + 0.35 * crawl) * move)) {
        const a = press * Math.min(1, deep) * (0.16 + 0.11 * rnd()) * (0.6 + 0.4 * big) * (1 + 1.4 * crawl);
        this.squelch(0, a, clamp(0.3 + 0.6 * big * rnd() + 0.2 * crawl, 0, 1), rnd() < 0.6 ? 1 : 0, W, 1 + 1.4 * crawl); if (rnd() < 0.2 * crawl) this.glug(0.1 + 0.2 * rnd(), a * 0.9, big, W);
      }
      // Dropping into it; and pulling free after more than a second of being stuck, each wheel in its own time.
      const fall = (W.sink - W.was) / dt; W.was = W.sink; W.calm -= dt;
      if (fall > 0.35 && W.calm < 0 && press) { W.calm = 0.25; const a = 0.1 * press * Math.min(1, fall); this.slap(0, a, 0.07, 2, 90, W); this.squelch(0.02, a, 0.4 + 0.4 * big, 0, W); }
      if (deep > 0.5 && (slip > 1.5 || v < 0.3)) W.stuck = Math.min(1, W.stuck + 0.35 * dt); else if (v > 0.6 && slip < 0.5 && this.chance(4)) { if (W.stuck > 0.4 && dry) this.schlop(0.3 * W.stuck * deep * dry, big, W); W.stuck = 0; }

      // Logs touch down a tyre's width or more apart, lashed poles 0.226 m, rungs 0.155 m, none of them quite even; one in a few sits proud and takes the weight.
      if (w.kind && press) {
        W.x += v * dt; if (W.x > W.step) {
          W.x = 0; const al = w.kind === 2 ? this.metal : 0; W.step = w.kind === 1 ? 0.35 + 0.8 * rnd() : (al > 0.5 ? 0.155 : 0.226) * (0.65 + 0.7 * rnd()); const rung = rnd() < al;
          this.knock(0.09 * press * (0.4 + 0.35 * Math.min(v, 3)) * (0.1 + 1.8 * rnd() ** 2), rung, (rung ? 236 : w.kind === 1 ? 200 : 310) * (0.9 + 0.2 * rnd()), W);
        }
        if (this.chance(0.4 * v + 5 * Math.min(1, slip))) this.rub(0.025 * press * (0.4 + Math.min(1, slip)) * (0.4 + rnd()), W);
      }
      this.ring(L, o, c, n); this.ring(G, o, c, n);
    }
    for (let i = 0; i < this.pool.length; i++) this.ring(this.pool[i], o, c, n);
  }
  /** Keeps a wheel's endless train of pushes running at strength a, or lets it ring out when there is nothing to hear. */
  keep(v, a, W) {
    if (a < 1e-4) { if (v.left > 0) { v.left = 0; v.tail = 0.1 * this.sr; } return false; }
    if (!v.on) v.plain(0, a); if (v.left < 2) v.left = 1e9; this.aim(v, W.g, W.pan, 0); v.amp = a; v.next = Math.min(v.next, 2.5 * v.gap * this.sr); return true;
  }

  // ---------- the one engine: a push, smoothed to its length, and noise into three resonances ----------
  /** Sets one of the three. Each turns a pair of numbers round a shrinking circle, so a note that slides while it rings keeps its loudness (the usual two-pole filter multiplies it by the ratio of the notes). */
  tune(v, j) {
    const f = Math.min(j === 1 ? v.f : v.f * v.r2 * v.up * (j === 2 || v.spread ? 1 : v.r3), this.sr * 0.42), r = Math.exp(-Math.PI * f / ((j === 1 ? v.q : v.qh) * this.sr)), w = TAU * f / this.sr, c = r * Math.cos(w), s = r * Math.sin(w);
    if (j === 1) { v.c1 = c; v.n1 = s; } else if (j === 2) { v.c2 = c; v.n2 = s; } else { v.c3 = c; v.n3 = s; }
  }
  /** With spread, the third resonance is the pocket just opened and the second the one before, ringing on; what is left of the one before that dies away within the push (rest).
   * The hiss under way when a pocket opens strikes it like a knock, the harder the lower its note: the few big pops among the many small ones. */
  ring(v, o, c, n) {
    if (!v.on) return; const { sr, rnd } = this;
    if (v.new) { v.new = 0; v.t = Math.round(v.t * sr); v.y1 = v.y2 = v.y3 = v.y4 = v.y5 = v.y6 = v.x1 = v.x2 = v.z1 = v.z2 = v.s1 = v.s2 = v.en = v.es = v.rest = 0; v.seed = rnd() * 4e9 | 0; this.tune(v, 1); this.tune(v, 2); this.tune(v, 3); }
    let i = v.t; if (i >= n) { v.t -= n; return; } v.t = 0;
    const ka = 1 - Math.exp(-1 / (v.len * sr)), kn = Math.exp(-1 / (v.nl * sr)), comp = ka * (1 + (TAU * v.f * v.len) ** 2), L = o[0], R = o[1], CL = c[0], CR = c[1], { gl, gr, cl, cr, m1, m2 } = v, m3 = v.spread ? -m2 : v.m3, cab = this.cab && cl + cr > 0;       // comp: a long push is as loud as a short one
    let { s1, s2, x1, x2, z1, z2, en, es, rest, y1, y2, y3, y4, y5, y6, next, seed } = v;
    while (i < n && v.on) {
      const end = Math.min(n, i + 32);                                    // notes are moved every 32 samples
      if (v.f !== v.fe) { v.f += (v.fe - v.f) * (1 - Math.exp(-32 / (v.tg * sr))); if (Math.abs(v.f - v.fe) < 0.5) v.f = v.fe; this.tune(v, 1); if (!v.spread) { this.tune(v, 2); this.tune(v, 3); } }
      let { c1, n1, c2, n2, c3, n3 } = v, k1 = 0.5 / n1, k2 = v.spread ? 0 : 0.5 / n2, k3 = 0.5 / n3;
      for (; i < end; i++) {
        if (v.left > 0) {
          if (--next < 0) {
            const u = rnd(), odd = v.left & 1; let a = v.amp * (u + 0.06) ** -v.R * (odd ? v.alt : 1);                                  // most are small, a few are big
            next = v.gap * sr * (1 - v.gapR - v.gapR * Math.log(rnd() + 1e-6)); v.amp *= v.ampK; v.gap *= v.gapK;
            if (--v.left < 1) { a *= v.last; v.tail = sr * Math.max(0.01, 7 * v.nl, 12 * v.len, 7 * v.q / (Math.PI * Math.min(v.f, v.fe))); }
            if (v.spread) { v.up = v.spread ** u * (odd ? v.alt ** -1.5 : 1); a *= v.up ** -v.tilt; rest -= m2 * (n2 * y3 + c2 * y4); y3 = y5; y4 = y6; y5 = y6 = 0; v.c2 = c2 = c3; v.n2 = n2 = n3; this.tune(v, 3); ({ c3, n3 } = v); k3 = 0.5 / n3; }
            if (v.wob) { v.f = v.fe * (1 + v.wob * (2 * rnd() - 1)); this.tune(v, 1); ({ c1, n1 } = v); k1 = 0.5 / n1; }
            a /= 1 + 0.6 * a; s1 += a * comp; en += a * 1.7 * v.nz * Math.sqrt(1 - Math.hypot(c3, n3));
          }
        } else if (--v.tail < 0) { v.on = 0; break; }
        seed = Math.imul(seed, 1664525) + 1013904223 | 0; s1 -= s1 * ka; s2 += (s1 - s2) * ka; en *= kn; es += (en - es) * ka;
        const d = s2 - x2, z = seed * 4.6566e-10 * es, h = d + z - z2; x2 = x1; x1 = s2; z2 = z1; z1 = z;
        const a = n1 * y1 + c1 * y2, b = n2 * y3 + c2 * y4, e = n3 * y5 + c3 * y6; y1 = c1 * y1 - n1 * y2 + d * k1; y2 = a; y3 = c2 * y3 - n2 * y4 + h * k2; y4 = b; y5 = c3 * y5 - n3 * y6 + h * k3; y6 = e;
        const y = m1 * a - m2 * b + m3 * e + rest; rest -= rest * ka; L[i] += y * gl; R[i] += y * gr; if (cab) { CL[i] += y * cl; CR[i] += y * cr; }                // signs alternate so the three do not all peak at once
      }
    }
    if (Math.abs(y1) + Math.abs(y2) + Math.abs(y3) + Math.abs(y4) + Math.abs(y5) + Math.abs(y6) + en + es + s2 + Math.abs(rest) < 1e-9) rest = y1 = y2 = y3 = y4 = y5 = y6 = en = es = s1 = s2 = x1 = x2 = z1 = z2 = 0;
    v.s1 = s1; v.s2 = s2; v.x1 = x1; v.x2 = x2; v.z1 = z1; v.z2 = z2; v.en = en; v.es = es; v.rest = rest; v.y1 = y1; v.y2 = y2; v.y3 = y3; v.y4 = y4; v.y5 = y5; v.y6 = y6; v.next = next; v.seed = seed;
  }
}
