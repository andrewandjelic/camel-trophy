/* What tyres, boots and a shovel do to wet ground.
 *
 * Mud is heard when a pocket of air is pressed shut or torn open, and when something soft lands. Here both are one kind of event: a push of a certain
 * length, once or many times over, that sets a pocket of air (or a panel, or a pole) ringing for a few cycles and throws up a little wet noise.
 * A squelch is a train of such pushes at uneven intervals, because the sticky gap keeps closing again, while the note of the pocket slides
 * as it opens or is pressed shut. There is no steady noise and no loop anywhere. */
const TAU = Math.PI * 2, PITCH = TAU * 0.405 / 26;                        // metres of tread from one lug to the next on the same side
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ramp = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

class Event {
  constructor() { this.y1 = this.y2 = this.y3 = this.y4 = this.y5 = this.y6 = this.x1 = this.x2 = this.z1 = this.z2 = this.s1 = this.s2 = this.en = this.es = this.seed = 0; this.plain(0, 0); this.on = 0; }
  /** Back to one plain knock, t seconds from now. */
  plain(t, a) {
    this.on = 1; this.new = 1; this.t = t; this.next = 0; this.amp = a; this.gl = this.gr = this.cl = this.cr = 0;
    this.left = 1; this.gap = 0.01; this.gapK = 1; this.gapR = 0;         // pushes: how many, how far apart (s), how that runs, how uneven
    this.ampK = 1; this.R = 0; this.alt = 1;                              // how their strength runs and scatters; alt: every second one weaker and higher, a lug pulling out after it pressed in
    this.last = 1; this.open = 1;                                         // the last push: how much louder, and how far the note leaps as the pocket opens to the air
    this.len = 0.001; this.nz = 0; this.nl = 0.003;                       // length of a push; how much wet noise goes with it, and for how long
    this.f = this.fe = 300; this.tg = 0.05; this.q = 3; this.m1 = 1; this.wob = 0;         // the pocket's note, where it slides to, how fast, how long it rings, how loud, how much it differs from push to push (or a steady wheel hums)
    this.r2 = 2.3; this.m2 = 0.4; this.r3 = 2; this.m3 = 0.2; this.qh = 3; this.spread = 0; this.rise = 1;      // two notes above it; spread > 0: drawn anew for every push, small ones high; rise: they climb, as in a closing bubble
    this.tail = this.k1 = this.k2 = this.k3 = this.d1 = this.d2 = this.d3 = this.up = 0;
  }
}

export default class Mud {
  constructor(sr, rnd) {
    this.sr = sr; this.rnd = rnd; this.dt = 0; this.cab = 0; this.metal = 0; this.at = { g: 1, pan: 0 }; this.pool = Array.from({ length: 160 }, () => new Event()); this.spare = new Event();
    this.W = [0, 1, 2, 3].map((i) => ({ lugs: new Event(), grit: new Event(), tread: new Float32Array(5).fill(1), g: 0, pan: 0, slip: 0, turn: 0, v: 0, sink: -1, soft: 0, was: 0, ph: 0, x: 0, step: 0.2, patch: 0, rev: 0, load: 1, choke: 0, stuck: 0, calm: 0, bed: 0.1, stony: 0.1, sand: 0, rock: 0, glue: 0, snow: 0, ice: 0, salt: 0, swell: 1, to: 1, flow: 1, reed: new Event(), wave: 1, sway: 0, crest: i > 1 ? 0.39 : 0 }));      // crest: the rear wheels run 2.54 m behind the front ones, 3.39 corrugations of 0.75 m
  }
  /** A free event t seconds from now, a loud, heard from place w; cab: how much of it comes through the bodywork. When all are busy it goes unheard. */
  ev(t, a, w, cab = 0, wide = 0.1) {
    let i = 0; while (i < this.pool.length && this.pool[i].on) i++; const v = this.pool[i] ?? this.spare;
    v.plain(t, a); this.aim(v, w.g, clamp(w.pan + (this.rnd() - 0.5) * 2 * wide, -1, 1), cab); return v;
  }
  aim(v, g, pan, cab) { if (this.cab) g *= 0.8; const x = (pan + 1) * Math.PI / 4, l = Math.cos(x), r = Math.sin(x); v.gl = g * l; v.gr = g * r; v.cl = this.cab * cab * l; v.cr = this.cab * cab * r; }

  // ---------- what the ground does ----------
  /** Air pressed out of a pocket (out = 0) or sucked back in (out = 1) past a sticky lip. size 0: the hollow behind one lug, about 900 Hz; 1: a bucketful, 280 Hz.
   * The lip lets go faster and faster. Pressed shut, the note climbs; pulled open it sinks, then leaps when the last seal breaks and the hole stands open. */
  squelch(t, a, size, out, w, slow = 1) {
    const { rnd } = this, n = 6 + (6 + 14 * size) * (0.5 + rnd()) | 0, f = 1000 * 0.28 ** size * (0.8 + 0.45 * rnd()), gap = 0.014 * (0.5 + size) * slow, T = gap * n * 0.6;
    const v = this.ev(t, a * 0.55, w); v.left = n; v.gap = gap; v.gapK = 0.3 ** (1 / n); v.gapR = 0.55; v.R = 0.1; v.len = 0.0002 + 0.0004 * size; v.nz = 1.2; v.nl = 0.003 + 0.004 * size; v.tg = T * 0.5;
    v.q = 4; v.r2 = 1.9; v.spread = 3; v.qh = 4; v.m2 = 0.8; v.r3 = 2.3; v.m3 = 0.4; v.rise = 1.02;
    if (out) { v.f = f; v.fe = f * 0.45; v.ampK = 4 ** (1 / n); v.amp *= 0.25; v.last = 1.2; v.open = 3.2; } else { v.f = f * 0.45; v.fe = f * 1.4; v.ampK = 0.1 ** (1 / n); }
    const c = this.ev(t, a * (out ? 0.04 : 0.2), w); c.gap = (0.7 + size * slow) / 300; c.left = T / c.gap + 3 | 0; c.gapR = 1; c.ampK = (out ? 5 : 0.1) ** (1 / c.left); c.R = 0.45; c.len = 0.00005;         // films and small bubbles tearing meanwhile
    c.m1 = 0; c.f = c.fe = 850 * 0.6 ** size; c.r2 = 1; c.spread = 4; c.m2 = 1; c.r3 = 1.8; c.m3 = 0.4; c.qh = 7; c.nz = 0.3; c.nl = 0.0008; c.rise = 1.02; return v;
  }
  /** Air gulped into a deep hole in a few big bubbles; each note climbs as its neck closes. */
  glug(t, a, size, w) {
    const { rnd } = this, f = 230 * 0.45 ** size * (0.85 + 0.3 * rnd());
    for (let i = 2 + 3.5 * rnd() | 0; i > 0; i--) { const v = this.ev(t, a * (0.5 + 0.6 * rnd()), w); v.f = f * (0.9 + 0.4 * rnd()); v.fe = v.f * 1.9; v.tg = 0.03; v.q = 5; v.len = 0.0012; v.nz = 0.35; v.nl = 0.006; v.r2 = 2.9; v.r3 = 2.4; v.rise = 1.02; t += (0.07 + 0.09 * size) * (0.7 + 0.7 * rnd()); }
  }
  /** A lump of clay s metres across lands at u m/s. It pushes for as long as it takes to flatten, about s / u: big ones thud, small ones tick. */
  slap(t, a, s, u, f, w, cab = 0, wide = 0.1) { const v = this.ev(t, a, w, cab, wide); v.len = clamp(s / u * 0.3, 0.0005, 0.006); v.f = v.fe = f; v.q = 2; v.nz = 0.9; v.nl = v.len * 2; v.r2 = 3 + 2 * this.rnd(); v.m2 = 0.6; v.r3 = 2.6; v.m3 = 0.4; v.qh = 1.8; return v; }
  /** Crumbs coming back down. */
  patter(t, a, n, w) { const { rnd } = this; for (; n > 0; n--) { const s = rnd(); this.slap(t + 0.7 * rnd(), a * (0.25 + s * s), 0.006 + 0.02 * s, 5, 900 - 600 * s * (0.6 + 0.4 * rnd()), w, 0, 0.35); } }
  /** Clay slung off the tread: a dull slap on the thin aluminium of the arch, loud inside, and its crumbs on the ground a moment later. */
  clod(t, a, u, w) {
    const { rnd } = this, s = 0.015 + 0.05 * rnd() ** 2, v = this.slap(t, a * (0.35 + 12 * s), s, u, 110 + 120 * rnd(), w, 1.5, 0.05); v.len *= 0.5; v.q = 4; v.r2 = 2.1; v.r3 = 2.7; v.m3 = 0.5; v.qh = 3; v.nz = 1.4; v.gl *= 0.5; v.gr *= 0.5;
    this.patter(t + 0.3 + 0.4 * rnd(), a * 0.6, 1 + 3 * rnd() | 0, w);
  }
  /** A small stone on the same panel. */
  ping(a, w) { const { rnd } = this, v = this.ev(0, a, w, 1, 0.05); v.f = v.fe = 900 + 1500 * rnd() ** 2; v.q = 13; v.len = 0.00006; v.r2 = 1.6 + 0.6 * rnd(); v.m2 = 0.7; v.r3 = 1.6; v.m3 = 0.45; v.qh = 16; v.left = 1 + 2 * rnd() | 0; v.gap = 0.02 + 0.03 * rnd(); v.ampK = 0.4; v.gl *= 0.6; v.gr *= 0.6; }
  /** Makes an event the crunch of loose grit, every grain with a note of its own; m = 1: clay peeling off instead, stickier and lower. */
  grains(v, m) { v.gapR = 1; v.R = 0.4; v.len = 0.0001; v.f = v.fe = 150; v.m1 = 0.5 * (1 - m); v.q = 1.5; v.r2 = 2.2 + 3 * m; v.spread = 14 - 9 * m; v.m2 = 1; v.r3 = 1.9; v.m3 = 0.8 - 0.3 * m; v.qh = 2.6 + 4 * m; v.nz = 1 - 0.7 * m; v.nl = 0.0012; v.rise = 1 + 0.05 * m; }
  /** Dry sand shears grain by grain, all of a size: too many to tell apart, so it hisses, and the more softly the slower. go: m/s */
  hiss(v, go) { v.gapR = 0.8; v.R = 0.1; v.alt = 1; v.len = 0.00012; v.gap = 1 / clamp(500 + 260 * go, 500, 2400); v.f = v.fe = 210; v.m1 = 0.5; v.q = 0.8; v.r2 = 3.6 + 0.25 * Math.min(go, 8); v.spread = 5; v.m2 = 0.9; v.r3 = 1.8; v.m3 = 0.55; v.qh = 1.1; v.nz = 1.3; v.nl = 0.001; v.rise = 1; }
  /** Snow gives way flake by flake: a soft rush without an edge, no grain of it to be told apart; lower and fuller the deeper she sinks in, 0 to 1. */
  crumple(v, go, deep) { v.gapR = 0.9; v.R = 0.3; v.alt = 1; v.len = 0.0009; v.gap = 1 / clamp(240 + 110 * go, 240, 1500); v.f = v.fe = 190 - 60 * deep; v.m1 = 0.55 + 0.5 * deep; v.q = 0.9; v.r2 = 2.3; v.spread = 2.5; v.m2 = 1; v.r3 = 1.5; v.m3 = 0.16; v.qh = 1.1; v.nz = 0.22; v.nl = 0.0030; v.rise = 1; }
  /** Salt: a hard crust strewn with crystals, all small and all alike. They break by the thousand, high and dry. */
  crackle(v, go) { v.gapR = 1; v.R = 0.42; v.alt = 1; v.len = 0.00005; v.gap = 1 / clamp(60 + 60 * go, 60, 1100); v.f = v.fe = 420; v.m1 = 0.25; v.q = 1; v.r2 = 5.5; v.spread = 3.6; v.m2 = 0.9; v.r3 = 1.55; v.m3 = 0.7; v.qh = 5; v.nz = 0.8; v.nl = 0.0006; v.rise = 1; }
  /** Dry stalks as high as a man that drag along her sides and spring back behind her: many soft hits, none of them hard. */
  stalks(v, go) { v.gapR = 1; v.R = 0.35; v.alt = 1; v.len = 0.00022; v.gap = 1 / clamp(140 + 45 * go, 140, 800); v.f = v.fe = 430; v.m1 = 0.35; v.q = 1.2; v.r2 = 2.5; v.spread = 2.6; v.m2 = 1; v.r3 = 1.6; v.m3 = 0.6; v.qh = 1.6; v.nz = 1.4; v.nl = 0.004; v.rise = 1; }
  /** Snow under a slow tyre, cold and dry: it creaks. */
  creak(a, w) { const { rnd } = this, v = this.ev(0, a, w, 0.4); v.left = 9 + 16 * rnd() | 0; v.gap = 0.0045 + 0.004 * rnd(); v.gapR = 0.4; v.gapK = 1.02; v.R = 0.25; v.ampK = 0.95; v.f = 300 + 150 * rnd(); v.fe = v.f * (1.1 + 0.25 * rnd()); v.tg = 0.05; v.q = 5; v.len = 0.0003; v.nz = 0.9; v.nl = 0.002; v.r2 = 2.4; v.spread = 1.5; v.m2 = 0.7; v.r3 = 1.9; v.m3 = 0.25; v.qh = 4; }
  /** Ice takes her weight: a tick that falls from high to low within a hundredth of a second, as in every large sheet. */
  tick(a, w) { const { rnd } = this, v = this.ev(0, a, w, 0.2); v.f = 2600 + 1400 * rnd(); v.fe = v.f * 0.22; v.tg = 0.006; v.q = 5; v.len = 0.00006; v.nz = 0.15; v.nl = 0.001; v.r2 = 1.5; v.m2 = 0.35; v.r3 = 1.6; v.m3 = 0.15; v.qh = 6; if (rnd() < 0.3) { v.left = 2; v.gap = 0.03 + 0.05 * rnd(); v.ampK = 0.5; } }
  crunch(t, a, n, gap, w) { const v = this.ev(t, a, w); this.grains(v, 0); v.left = n; v.gap = gap; v.ampK = 0.12 ** (1 / n); }
  /** A wheel comes unstuck: one long suck, the clay slapping shut behind it, crumbs. */
  schlop(a, big, w) { const v = this.squelch(0, a, 0.6 + 0.4 * big, 1, w, 1.4); v.last = 2; this.slap(v.left * v.gap * 0.6, a * 0.6, 0.08, 3, 85, w); this.patter(0.45, a * 0.15, 5 + 4 * this.rnd() | 0, w); }
  /** A tyre drops on to the next pole or rung: the thump, its hollow note, and loose ones clattering against their neighbours. al: how likely it is aluminium. */
  knock(a, al, kind, w) {
    const { rnd } = this, m = rnd() < al, v = this.ev(0, a, w, 0.5), c = this.ev(0.01 + 0.03 * rnd(), a * 0.5, w, 0.3); this.slap(0, a * 1.2, 0.05, 2.5, 78, w, 1).nz = 0.1;
    v.f = v.fe = m ? 480 + 500 * rnd() : (kind === 1 ? 150 : 230) * (0.85 + 0.6 * rnd()); v.q = m ? 20 : 9; v.len = m ? 0.0001 : 0.0005; v.r2 = m ? 1.7 + rnd() : 2.76; v.m2 = m ? 0.8 : 0.5; v.r3 = 1.96; v.m3 = m ? 0.5 : 0.2; v.qh = m ? 28 : 11;       // 2.76, 5.4: a free bar
    c.left = 1 + (kind === 1 ? 1.5 : 4) * rnd() | 0; c.gap = 0.036; c.gapK = 0.72; c.gapR = 0.25; c.ampK = 0.6; c.len = 0.00012; c.f = c.fe = m ? 900 + 700 * rnd() : 520 + 420 * rnd(); c.q = m ? 26 : 8; c.r2 = 1.5 + 0.5 * rnd(); c.m2 = 0.7; c.r3 = 1.8; c.m3 = 0.4; c.qh = m ? 30 : 9; c.nz = 0.2; c.nl = 0.002;
  }
  /** Wet rubber dragged across a pole sticks and lets go many times; dry rubber on granite does it higher. */
  rub(a, w, f = 170) { const { rnd } = this, v = this.ev(0, a, w, 0.3); v.left = 8 + 20 * rnd() | 0; v.gap = 0.006 + 0.007 * rnd(); v.gapR = 0.3; v.gapK = 1.03; v.R = 0.2; v.ampK = 0.96; v.f = f + 200 * rnd(); v.fe = v.f * 0.8; v.q = 5; v.len = 0.0004; v.nz = 0.7; v.nl = 0.002; v.r2 = 2.76; v.spread = 1.6; v.m2 = 0.6; v.m3 = 0.3; v.qh = 5; }

  hit(name, a, o) {
    const w = this.at, { rnd } = this, m = clamp(o?.mud ?? 0, 0, 1); w.g = o?.g ?? 1; w.pan = o?.pan ?? 0;
    if (name === 'step') {
      const heel = this.slap(0, a * 0.09, 0.03, 2.5, 95 - 20 * m, w); heel.m2 = 0.35; heel.nz = 0.25 + 0.4 * m;
      if (m < 0.95) { this.crunch(0.004, a * 0.036 * (1 - m), 45, 0.002, w); this.crunch(0.16 + 0.05 * rnd(), a * 0.024 * (1 - m), 30, 0.0025, w); }                    // grit under the heel, then under the toe
      if (m > 0.05) { this.squelch(0.012, a * m * 0.1, 0.45 + 0.3 * m, 0, w); this.squelch(0.33, a * m * 0.11, 0.45 + 0.35 * m, 1, w); this.patter(0.5, a * m * 0.03, 1 + 4 * (o.wet ?? 0.5) * rnd() | 0, w); }
    } else if (name === 'shell') { if (!o?.wood) this.slap(0, a * 0.5, 0.2, 9, 70, w); this.patter(0.35, a * (o?.wood ? 0.05 : 0.09), 22, w);      // what a shot threw up comes down again
    } else if (name === 'dig' && o?.sand) {      // wet sand: the blade goes in with one crisp slice, the spadeful holds together, and it lands beside the hole with a soft flop and falls apart
      const cut = this.ev(0, a * 0.030, w); this.hiss(cut, 6); cut.left = 340; cut.ampK = 0.9955; this.slap(0.015, a * 0.06, 0.04, 2.5, 150, w).nz = 0.4;
      const fly = this.ev(0.24, a * 0.006, w, 0, 0.3); this.hiss(fly, 3); fly.left = 200; this.slap(0.44, a * 0.20, 0.13, 3.2, 84, w).nz = 1.1; const fall = this.ev(0.45, a * 0.034, w, 0, 0.25); this.hiss(fall, 4); fall.left = 420; fall.ampK = 0.9925;
    } else if (name === 'dig') {
      this.crunch(0, a * 0.037, 75, 0.0028, w); this.slap(0.02, a * 0.1, 0.05, 2, 105, w); this.squelch(0.36, a * 0.1, 0.75, 1, w);                                     // the blade slices in, the clay is torn loose
      this.slap(1.02, a * 0.22, 0.16, 4, 72, w).nz = 1.4; this.squelch(1.03, a * 0.1, 0.6, 0, w); this.patter(1.08, a * 0.06, 6, w);                                   // and lands beside the hole
    }
  }

  // ---------- the wheels ----------
  chance(perSecond) { return this.rnd() < perSecond * this.dt; }
  render(o, c, n, p) {
    const { rnd } = this, dt = this.dt = n / this.sr, k = 1 - Math.exp(-dt / 0.02); this.cab = p.cab;
    const soft = Math.max(p.w[0].soft, p.w[1].soft, p.w[2].soft, p.w[3].soft); this.metal += (ramp(0.08, 0.14, soft) - this.metal) * (1 - Math.exp(-dt / 2));       // kind 2 does not say which: ladders lie in bogs, poles on firmer ground
    for (let i = 0; i < 4; i++) {
      const w = p.w[i], W = this.W[i]; if (W.sink < 0) W.was = W.sink = w.sink;
      W.g += (w.g - W.g) * k; { const e = w.pan - p.mid.pan, a = Math.abs(e); W.pan += (clamp(p.mid.pan + Math.sign(e) * (p.cab ? a : Math.max(a, Math.min(0.36, 4.5 * a))), -1, 1) - W.pan) * k; }      // from behind her all four lie within a tenth of the middle: they are set as wide apart as her track fills the picture
       W.slip += (Math.abs(w.slip) - W.slip) * k; W.turn += (Math.abs(w.om) * 0.405 - W.turn) * k; W.v += (Math.abs(w.vf) - W.v) * k; W.sink += (w.sink - W.sink) * k; W.soft += (w.soft - W.soft) * k;
      W.sand += ((w.sand || 0) - W.sand) * k; W.rock += ((w.rock || 0) - W.rock) * k; W.glue += ((w.glue || 0) - W.glue) * k; W.snow += ((w.snow || 0) - W.snow) * k; W.ice += ((w.ice || 0) - W.ice) * k; W.salt += ((w.salt || 0) - W.salt) * k; const { sand, rock, glue, snow, ice, salt } = W, bare = (1 - snow) * (1 - ice) * (1 - salt);      // dry ground, 0 to 1 each; the jungle has none of it, and there these change nothing. bare: no snow, ice or salt over the ground
      const { slip, turn, v } = W, go = Math.max(turn, slip), lug = clamp(2 * go / PITCH, 1, 600), crawl = 1 - ramp(0.4, 1.6, v);                                       // lug: lugs a second, both sides of the tread
      const dry = 1 - ramp(0.15, 0.8, w.wade), press = w.air ? 0 : clamp(w.N / 6500, 0, 1.3) ** 0.5 * dry, spin = 1.45 * slip / (slip + 1.6);                            // spin: 1 at 4 m/s
      const deep = clamp((W.sink - 0.012) / 0.1, 0, 1.1) * (1 - sand) * (1 - snow), big = clamp(0.3 * deep + 1.2 * W.soft, 0, 1), firm = (w.kind ? 0.4 : 1) * (1 - ramp(0.006, 0.045, W.sink)), throws = dry * deep * Math.min(1.3, spin);

      // Clay rides round on the tread in patches about half a metre long and loads the lugs unevenly: the beat of a churning wheel. Now and then a patch is flung off,
      // or the side of the trench slumps in and chokes the wheel until it has dug itself clear.
      W.rev += 2.8 * go * dt; if (W.rev > 1) {
        W.rev = -0.8 * rnd(); W.patch = (W.patch + 1) % 5; const was = W.tread[W.patch];
        if (glue > 0.05 && was > 0.4 && go > 0.4 && !w.air) this.slap(0, 0.13 * glue * was * Math.min(1, 0.25 + go / 7) * (0.8 + 0.4 * rnd()), 0.05, 1.5 + 0.4 * go, 88 + 45 * rnd(), W, 1.4, 0.05).nz = 1.3;
        if (rnd() < 0.5 - 0.4 * glue) { const q = W.tread[W.patch] = 0.15 + 0.75 * ramp(0.2, 0.6, rnd()); if (throws > 0.05 && was - q > 0.2) this.clod(0.1 * rnd(), 0.3 * throws * (was - q), 2 + 0.7 * slip, W); }
      }
      // Nothing under a tyre is even for long: what flows there, sand and snow, comes in surges, and a wheel that spins in sand chokes on it now and then until it is clear again
      if (sand + snow > 0.05) { if (rnd() < dt / 0.20) W.to = 0.30 + 1.15 * rnd(); if (sand > 0.4 && slip > 1.2 && W.choke < 0 && this.chance(1.3 + 0.07 * slip)) W.choke = 0.10 + 0.28 * rnd(); W.swell += ((W.choke > 0 ? 0.10 : W.to) * (1 + 0.4 * Math.min(1, slip) * Math.cos(TAU * 5 * W.rev)) - W.swell) * (1 - Math.exp(-dt / 0.045)); }
      W.choke -= dt; if (throws > 0.05 && W.choke < 0 && this.chance(1.8 + 0.1 * slip)) {
        const T = W.choke = 0.1 + 0.3 * rnd(), a = press * throws; this.squelch(0, a * (0.34 + 0.14 * rnd()), 0.3 + 0.7 * big * rnd(), rnd() < 0.5 ? 1 : 0, W, 0.6 + 2 * T); if (rnd() < 0.3 + 0.7 * w.clog) this.clod(T, 0.25 * a, 2 + 0.7 * slip, W);
      }
      W.load += ((W.choke > 0 ? 0.12 : W.tread[W.patch]) - W.load) * (1 - Math.exp(-dt / 0.012));
      if (throws > 0.05 && this.chance(0.3 * slip * (0.3 + w.clog))) this.clod(0, 0.13 * throws, 2 + 0.7 * slip, W);

      // A dirt road changes every couple of metres: washed firm and fine, or loose and coarse, with stones to throw.
      if (this.chance(0.5 * go)) W.bed = w.grit === undefined ? rnd() ** 3 : clamp(w.grit * (0.55 + 0.9 * rnd()), 0, 1); W.stony += (W.bed - W.stony) * (1 - Math.exp(-dt / 0.03)); const loose = Math.max(0.3 + 2.2 * W.stony, 0.9 * rock);

      // The tread itself, lug by lug. Spinning: slaps, with the trench behind them ringing lower the more clay is in it. Rolling in mud: small pockets pressed shut and pulled open. On the road: a dull crunch.
      const L = W.lugs, spinA = 0.52 * press * spin * deep * W.load * (1 - 0.4 * w.clog), rollA = 0.058 * press * deep * W.load * Math.min(turn, 4) ** 0.5 / (1 + 2 * slip), roadA = 0.0046 * press * firm * loose * Math.min(go, 12) ** 0.6 * (1 + 0.1 * slip) * (1 - 0.15 * rock) * (1 - snow) * (1 + 0.5 * ice) * (1 + 1.5 * salt), snowA = snow * 0.0056 * press * Math.min(go, 13) ** 0.6 * (0.55 + 5 * Math.min(0.12, W.sink)) * (1 + 0.05 * slip) * (0.6 + 0.4 * W.swell), sum = spinA + rollA + roadA + snowA;
      if (this.keep(L, sum, W, 0.12 + 0.4 * deep)) {
        const m = spinA / sum, q = roadA / sum; L.gap = 1 / lug; L.gapR = 0.14 + 0.35 * q * (1 - 0.9 * rock) + 0.2 * w.clog + (turn < 0.5 * slip ? 0.6 : 0); L.R = 0.5 - 0.38 * m; L.alt = 0.6; L.len = clamp(0.006 / (go + 0.5), 0.0005, 0.004);
        L.fe = (m * (230 - 100 * big) + (1 - m - q) * 330) * (1.5 - 0.7 * W.load) + q * (85 + 60 * rock); L.wob = 0.35; L.q = 1.7; L.m1 = 1 - 0.5 * m; L.r2 = 2.2; L.spread = 1.5 + 2.5 / (1 + lug / 80); L.m2 = 1; L.r3 = 2.2; L.m3 = 0.5; L.qh = 2.4; L.nz = 1.2; L.nl = clamp(0.22 / lug, 0.0008, 0.0018 + 0.002 * m); L.rise = 1 + 0.02 * (1 - q); if (snow > 0.01) { const s = snowA / sum; L.fe += s * (165 - L.fe); L.gapR += 0.25 * s; L.q -= 0.6 * s; L.m2 -= 0.45 * s; L.m3 -= 0.4 * s; L.qh -= 1.3 * s; L.len += 0.0012 * s; L.nl += 0.004 * s; L.rise += s * (1 - L.rise); }
      }
      // Loose grit under the tread and stones thrown at the arches; in mud, clay peeling off the rubber.
      const G = W.grit, sandA = 0.0024 * sand * Math.min(1, 0.4 + 8 * W.sink) * Math.min(go, 12) ** 0.7 * (1 + 0.12 * slip) * W.swell, gritA = 0.0056 * firm * loose * Math.min(go, 12) ** 0.7 * (1 + 0.1 * slip) * (1 - 0.85 * rock) * bare, rushA = 0.0032 * snow * (0.30 + 9 * Math.min(0.12, W.sink)) * Math.min(go, 14) ** 0.8 * (1 + 0.10 * slip) * W.swell, crustA = 0.0026 * salt * firm * Math.min(go, 16) ** 0.75 * (1 + 0.1 * slip), shaveA = 0.0011 * ice * Math.min(9, slip) ** 0.8, peelA = deep * (0.021 * spin + 0.008 * Math.min(1, v));
      if (rushA > gritA + peelA) { if (this.keep(G, press * rushA, W, 0.45)) this.crumple(G, go, clamp(W.sink / 0.1, 0, 1)); } else if (crustA > gritA + peelA) { if (this.keep(G, press * crustA, W, 0.35)) this.crackle(G, go); } else if (shaveA > gritA + peelA) { if (this.keep(G, press * shaveA, W, 0.1)) this.hiss(G, 8); }
      else if (sandA > gritA + peelA) { if (this.keep(G, press * sandA, W, 1.2)) this.hiss(G, go); } else if (this.keep(G, press * (gritA + peelA), W, 0.06 + 0.55 * W.stony + 0.4 * deep)) { this.grains(G, peelA / (gritA + peelA)); G.gap = (0.7 + W.stony) / clamp(20 + 45 * go, 20, 600); G.f = G.fe = 190 - 90 * W.stony; }
      if (firm * dry * v > 2 && this.chance(0.008 * v * v * firm * loose * (1 - rock) * bare)) this.ping(0.1 * (0.3 + rnd()) * Math.min(1, v / 8), W);

      // Rolling, most lugs make next to no noise; one in ten lands with a smack, one in fifty has caught a pocket of air and sucks as it pulls out.
      W.ph += 2 * turn / PITCH * dt; if (W.ph > 1) {
        W.ph -= Math.floor(W.ph); const u = rnd(), a = press * deep * (0.4 + 0.3 * Math.min(v, 3)) / (1 + slip);
        if (u < 0.1 && a > 0.15) { this.slap(0, a * 0.07 * (0.3 + rnd()), 0.02, 1 + v, 420 - 200 * big + 260 * rnd(), W); if (u < 0.018) this.squelch(0.25 / (v + 0.3), a * 0.23 * (0.7 + 0.5 * rnd()), 0.1 + 0.3 * rnd() + 0.25 * big, 1, W, 0.9 + 0.6 * crawl); }
      }
      // A bigger hollow under the tyre now and then; slow, heavy and followed by gulps when the wheel has sunk deep and hardly moves.
      const move = deep * Math.min(1, 3 * turn + 0.6 * v) / (1 + slip);
      if (press * move > 0.02 && this.chance((0.1 + 0.25 * v + 0.35 * crawl) * move)) {
        const a = press * Math.min(1, deep) * (0.12 + 0.08 * rnd()) * (0.6 + 0.4 * big) * (1 + 0.5 * crawl); this.squelch(0, a, clamp(0.3 + 0.6 * big * rnd() + 0.2 * crawl, 0, 1), rnd() < 0.6 ? 1 : 0, W, 1 + 1.4 * crawl); if (rnd() < 0.7 * crawl) this.glug(0.1 + 0.2 * rnd(), a * 0.9, big, W);
      }
      // Dropping into it; and pulling free after more than a second of being stuck, each wheel in its own time.
      const fall = (W.sink - W.was) / dt; W.was = W.sink; W.calm -= dt;
      if (fall > 0.35 && W.calm < 0 && press && sand < 0.5) { W.calm = 0.25; const a = 0.1 * press * Math.min(1, fall); this.slap(0, a, 0.07, 2, 90, W); this.squelch(0.02, a, 0.4 + 0.4 * big, 0, W); }
      if (deep > 0.5 && (slip > 1.5 || v < 0.3)) W.stuck = Math.min(1, W.stuck + 0.35 * dt); else if (v > 0.6 && slip < 0.5 && this.chance(4)) { if (W.stuck > 0.4 && dry) this.schlop(0.3 * W.stuck * deep * dry, big, W); W.stuck = 0; }

      // Corrugations: w.rib metres up and down, w.wave from crest to crest. The game speaks to this thread 60 times a second and at 40 km/h they come 14 times, so they are counted here. From 50 km/h on the wheels begin to skip from crest to crest, and it gets quieter.
      if (w.rib > 0.002 && press) { W.crest += v * dt / (w.wave || 0.75); if (W.crest > 1) { W.crest -= Math.floor(W.crest); const a = 0.15 * press * Math.min(1.3, w.rib / 0.02) * Math.min(1, v / 9) * (1 - 0.6 * ramp(13, 20, v)); this.slap(0, a * (0.75 + 0.5 * rnd()), 0.04, 2.5, 64 + 20 * rnd(), W, 0.7, 0.05).nz = 0.5; } }
      if (rock > 0.2 && press && slip > 0.35 && this.chance(7 * rock * Math.min(1, slip))) this.rub(0.05 * press * rock * (0.3 + Math.min(1.2, slip)) * (0.4 + rnd()), W, 480);
      if (snow > 0.5 && press && v > 0.12 && v < 2.8 && this.chance(1 + 2.4 * v)) this.creak(0.055 * press * snow * (0.35 + 0.65 * rnd()) * (1 - ramp(1.4, 2.8, v)) * (0.6 + 4 * Math.min(0.1, W.sink)), W);
      if (ice > 0.4 && press) { if (slip > 0.5 && this.chance(3.2 * ice * Math.min(1, 0.4 * slip))) this.rub(0.040 * press * ice * (0.4 + Math.min(1, 0.2 * slip)) * (0.4 + rnd()), W, 780); if (this.chance(0.25 + 0.35 * Math.min(v, 4))) this.tick(0.10 * press * ice * rnd() ** 2 + 0.01, W); }
      // Logs lie a tyre's width or more apart, lashed poles 0.226 m, rungs 0.155 m.
      if (w.kind && press) {
        W.x += v * dt; if (W.x > W.step) { W.x = 0; const al = w.kind === 2 ? this.metal : 0; W.step = w.kind === 1 ? 0.35 + 0.8 * rnd() : (al > 0.5 ? 0.155 : 0.226) * (0.85 + 0.3 * rnd()); this.knock(0.065 * press * (0.4 + 0.35 * Math.min(v, 3)) * (0.6 + 0.7 * rnd()), al, w.kind, W); }
        if (this.chance(0.4 * v + 5 * Math.min(1, slip))) this.rub(0.04 * press * (0.4 + Math.min(1, slip)) * (0.4 + rnd()), W);
      }
      // Grass as high as she is brushes along both her sides, louder the faster she goes, and swells two or three times a second as one tuft follows the other
      if (i < 2) { const S = W.reed, tall = p.brush || 0; if (rnd() < dt / 0.36) W.wave = 0.25 + 1.15 * rnd(); W.sway += (W.wave - W.sway) * (1 - Math.exp(-dt / 0.09)); if (this.keep(S, tall > 0.02 ? 0.0128 * tall * Math.min(v, 5) ** 0.35 * W.sway : 0, W, 1.1)) this.stalks(S, v); this.ring(S, o, c, n); }
      this.ring(L, o, c, n); this.ring(G, o, c, n);
    }
    for (let i = 0; i < this.pool.length; i++) this.ring(this.pool[i], o, c, n);
  }
  /** Keeps a wheel's endless train of pushes running at strength a, or lets it ring out when there is nothing to hear. floor: how much of it strikes the floor and the arches, heard in the cab only. */
  keep(v, a, W, floor = 0) {
    if (a < 1e-4) { if (v.left > 0) { v.left = 0; v.tail = 0.1 * this.sr; } return false; }
    if (!v.on) v.plain(0, a); if (v.left < 2) v.left = 1e9; this.aim(v, W.g, W.pan, floor); v.amp = a; v.next = Math.min(v.next, 2.5 * v.gap * this.sr); return true;
  }

  // ---------- the one engine: a push, smoothed to its length, and noise into three resonances ----------
  tune(v, j) {
    const { sr } = this, f = Math.min(j === 1 ? v.f : j === 2 ? v.f * v.r2 * v.up : v.f * v.r2 * v.up * v.r3, sr * 0.42), d = Math.exp(-TAU * f / ((j === 1 ? v.q : v.qh) * sr)), k = 2 * Math.sqrt(d) * Math.cos(TAU * f / sr);
    if (j === 1) { v.k1 = k; v.d1 = d; } else if (j === 2) { v.k2 = k; v.d2 = d; } else { v.k3 = k; v.d3 = d; }
  }
  ring(v, o, c, n) {
    if (!v.on) return; const { sr, rnd } = this;
    if (v.new) { v.new = 0; v.t = Math.round(v.t * sr); v.next = 0; v.up = 1; v.y1 = v.y2 = v.y3 = v.y4 = v.y5 = v.y6 = v.x1 = v.x2 = v.z1 = v.z2 = v.s1 = v.s2 = v.en = v.es = 0; v.seed = rnd() * 4e9 | 0; this.tune(v, 1); this.tune(v, 2); this.tune(v, 3); }
    let i = v.t; if (i >= n) { v.t -= n; return; } v.t = 0;
    const ka = 1 - Math.exp(-1 / (v.len * sr)), kn = Math.exp(-1 / (v.nl * sr)), comp = ka * (1 + (TAU * v.f * v.len) ** 2), L = o[0], R = o[1], CL = c[0], CR = c[1], { gl, gr, cl, cr, m1, m2, m3 } = v, cab = this.cab && cl + cr > 0;       // comp: a long push is as loud as a short one
    let { s1, s2, x1, x2, z1, z2, en, es, y1, y2, y3, y4, y5, y6, next, seed } = v;
    while (i < n && v.on) {
      const end = Math.min(n, i + 32), slide = v.f !== v.fe;              // notes are moved every 32 samples
      if (slide) { v.f += (v.fe - v.f) * (1 - Math.exp(-32 / (v.tg * sr))); if (Math.abs(v.f - v.fe) < 0.5) v.f = v.fe; this.tune(v, 1); }
      if (v.rise !== 1) v.up *= v.rise; if (v.rise !== 1 || (slide && !v.spread)) { this.tune(v, 2); this.tune(v, 3); }
      let { k1, d1, k2, d2, k3, d3 } = v;
      for (; i < end; i++) {
        if (v.left > 0) {
          if (--next < 0) {
            const u = rnd(), odd = v.left & 1; let a = v.amp * (u + 0.06) ** -v.R * (odd ? v.alt : 1);                                  // most are small, a few are big
            next = v.gap * sr * (1 - v.gapR - v.gapR * Math.log(rnd() + 1e-6)); v.amp *= v.ampK; v.gap *= v.gapK;
            if (--v.left < 1) { a *= v.last; if (v.open !== 1) { v.fe = v.f * v.open; v.tg = 0.012; } v.tail = sr * Math.max(0.01, 7 * v.nl, 12 * v.len, 7 * v.q / (Math.PI * Math.min(v.f, v.fe))); }
            if (v.spread) { v.up = v.spread ** u * (odd ? v.alt ** -1.5 : 1); this.tune(v, 2); this.tune(v, 3); ({ k2, d2, k3, d3 } = v); }
            if (v.wob) { v.f = v.fe * (1 + v.wob * (2 * rnd() - 1)); this.tune(v, 1); ({ k1, d1 } = v); }
            s1 += a * comp; en += a * 1.7 * v.nz * Math.sqrt(1 - Math.sqrt(d2));
          }
        } else if (--v.tail < 0) { v.on = 0; break; }
        seed = Math.imul(seed, 1664525) + 1013904223 | 0; s1 -= s1 * ka; s2 += (s1 - s2) * ka; en *= kn; es += (en - es) * ka;
        const d = 0.5 * (s2 - x2), z = seed * 4.6566e-10 * es, h = d + 0.5 * (z - z2); x2 = x1; x1 = s2; z2 = z1; z1 = z;
        const a = d + k1 * y1 - d1 * y2, b = h + k2 * y3 - d2 * y4, e = h + k3 * y5 - d3 * y6; y2 = y1; y1 = a; y4 = y3; y3 = b; y6 = y5; y5 = e;
        const y = m1 * a - m2 * b + m3 * e; L[i] += y * gl; R[i] += y * gr; if (cab) { CL[i] += y * cl; CR[i] += y * cr; }                // signs alternate so the three do not all peak at once
      }
    }
    if (Math.abs(y1) + Math.abs(y3) + Math.abs(y5) + en + es + s2 < 1e-9) y1 = y2 = y3 = y4 = y5 = y6 = en = es = s1 = s2 = x1 = x2 = z1 = z2 = 0;
    v.s1 = s1; v.s2 = s2; v.x1 = x1; v.x2 = x2; v.z1 = z1; v.z2 = z2; v.en = en; v.es = es; v.y1 = y1; v.y2 = y2; v.y3 = y3; v.y4 = y4; v.y5 = y5; v.y6 = y6; v.next = next; v.seed = seed;
  }
}
