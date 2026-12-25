/* The air in the tyres, Tanzania 1991: 2.2 bar for the road, 0.9 for deep sand. [U] is the key for it. Your co-driver gets out and goes from wheel to wheel, the air hisses out or the compressor puts it back, and a small gauge shows how far it is; the same key once more, or driving off, and it stays at what it is.
 * In the sand the key always helps: whoever has dug herself in is shovelled free while the air goes out, and with soft tyres she is only shovelled free. What soft tyres do on sand and on firm ground is in soil.js and vehicle.js (truck.let: 0 hard, 1 let down).
 * This file also knows when your co-driver has to say something about it: before the sand, when she sinks, back on firm ground, and when soft tyres get hot. */
import { clamp, lerp, smooth } from './world.js'; import { clear } from './soil.js'; import { beyond } from './korongo.js'; import { Crew } from './crew.js'; import { add, mul } from './limbs.js';
const HARD = 2.2, SOFT = 0.9, OUT = 2.2, IN = 1.6, HOT = 9.8, FROM = 0.4;      // bar; s a valve is open, s the compressor needs for a wheel; m/s from which soft tyres get hot on firm ground, and how hot they are when it is said (1: they smoke, and that wears her down). All ASSUMED: in truth the air takes five minutes to get out and twenty to get in again
export const bar = (k) => `${lerp(HARD, SOFT, k).toFixed(1)} bar`;

/** The round of your co-driver: rear right, rear left, front left, front right, which is beside the door. valve(i) is called as each valve is opened, dug(axle) when both wheels of an axle stand free. stay: s with a hand on it. k: which way she means to drive, 1 or -1. */
Crew.prototype.valves = function* ({ valve, dug, stay = 0.3, k = 1 }) {
  yield* this.leave(); const T = this.truck, l = Math.hypot(T.R[2], T.R[8]), fx = T.R[2] / l, fz = T.R[8] / l, L = [...T.toWorld([1, 0, 0])];
  for (const i of [3, 2, 0, 1]) {
    const W = T.wheel[i], e = W.side, c = [...W.c], hub = add(c, L, 0.11 * e);
    if (valve) { yield* this.bring(this.beside0({ x: c[0], z: c[2], fx, fz }, e, 0.62), 4.1); this.touch(1, () => add(hub, [0, 0.10, 0]), 0.24); this.touch(0, () => add(hub, [fx * 0.20, -0.02, fz * 0.20]), 0.26); yield* this.wait(0.28); this.fire(() => valve(i)); yield* this.wait(stay); }
    if (dug) {      // the sand in front of the wheel: two armfuls, thrown out to the side
      const p = [c[0] + fx * 0.60 * k, 0, c[2] + fz * 0.60 * k]; p[1] = this.floor(p[0], p[2], c[1] + 0.4) + 0.04; yield* this.bring(this.beside0({ x: p[0], z: p[2], fx, fz }, e, 0.60), 4.1); const out = mul(L, e), at = (u, y, o) => () => add(add(add(p, [fx, 0, fz], u), [0, y, 0]), out, o);
      for (let n = 0; n < 2; n++) { this.touch(0, at(0.13 * (e > 0 ? 1 : -1), 0.0, -0.05), 0.22); this.touch(1, at(-0.13 * (e > 0 ? 1 : -1), 0.0, -0.05), 0.22); yield* this.wait(0.24); this.fire(() => { this.noise('dig', 0.55, p); scoop(this.fx, p, out); }); this.pull = 0.3; this.touch(0, at(0.12, 0.30, 0.34), 0.20); this.touch(1, at(-0.12, 0.30, 0.34), 0.20); yield* this.wait(0.22); this.pull = 0; }
      if (i === 2 || i === 1) this.change(() => dug(i >> 1));
    }
    this.rest(0, 0.3); this.rest(1, 0.3);
  }
};
/** An armful of dry sand. */
const scoop = (fx, p, out) => { for (let i = 0; i < 16; i++) { const a = Math.random() - 0.5, v = 0.7 + 1.3 * Math.random(), g = 0.8 + 0.4 * Math.random(); fx.clod.add({ x: p[0] + 0.2 * a, y: p[1] + 0.06, z: p[2] + 0.2 * (Math.random() - 0.5), vx: out[0] * v + a, vy: 0.8 + 1.1 * Math.random(), vz: out[2] * v + a, sz: 0.006 + 0.020 * Math.random() ** 2, life: 1.1, r: 0.46 * g, g: 0.33 * g, b: 0.215 * g }); } };

export class Air {
  /** As in main.js: S, world, truck, crew, dust, job, say, chat, noise. wall: () => whether she stands before a wall that is too high for her; there the cable helps, not the air. */
  constructor(o) { Object.assign(this, o); this.dial(); this.reset(); }
  reset() { this.quiet(); this.job0 = null; this.open = [-1, -1, -1, -1]; this.want = 0; this.show = 0; this.hot = 0; this.said = {}; this.far = this.wade = this.still = 0; this.T = 0; }
  quiet() { if (this.job0) this.noise('air', 0); }
  /** Down in the bed of the river? There sand is deep sand, also where a wheel has dug down to the firm or hangs in the air. */
  bed() { const p = this.truck.p; return p[0] < 480 && beyond(p[0], -p[2]) < -1; }
  /** On how many wheels she stands in deep sand, and how deep they have dug themselves in, m. */
  sand() { const b = this.bed(); let n = 0; for (const W of this.truck.wheel) if (W.g.sand > 0.35 && (b || (W.contact && W.g.soft > 0.06))) n++; return n; }
  hole() { const w = this.world; let e = 0; for (const W of this.truck.wheel) e = Math.max(e, w.bil(w.h0, W.c[0], -W.c[2]) - w.bil(w.h, W.c[0], -W.c[2])); return e; }
  /** What [U] would do just now: 'out', 'in', 'dig' (on soft tyres already), or '' for nothing. */
  what() { const t = this.truck; return t.track ? '' : this.bed() || this.sand() > 1 ? (t.let < 0.85 ? 'out' : this.hole() > 0.05 || this.still > 1 ? 'dig' : '') : t.let > 0.5 ? 'in' : 'out'; }
  /** For the screen: a key and what it does, when it helps. stuck: her wheels only spin. */
  hint(stuck) { const { S } = this, w = this.want ? '' : this.what(), n = this.sand() > 1; return !w || this.busy || this.wall?.() ? [] : stuck && n ? [['U', w === 'dig' ? 'Dig the wheels out' : 'Let some air out']] : !stuck && w === 'out' && this.near && this.truck.let < 0.5 ? [['U', 'Let some air out']] : !stuck && w === 'in' && S.said.has('firm') && Math.abs(this.truck.speed) < 6 ? [['U', 'Pump the tyres up']] : []; }
  get busy() { return this.job0 && this.job0 === this.S.job; }

  /** A slope out of the holes she has dug, before the ladders go down: over the edge of a deep one no tyre gets on to them. */
  free() { const t = this.truck, k = t.gear < 0 ? -1 : 1, l = Math.hypot(t.R[2], t.R[8]), fx = t.R[2] / l * k, fz = t.R[8] / l * k; if (t.track || this.sand() < 2 || this.hole() < 0.05) return; for (const a of [0, 2]) clear(this.world, t.wheel[a].c, t.wheel[a + 1].c, fx, fz); for (const W of t.wheel) { const p = [W.c[0] + fx * 0.6, this.world.height(W.c[0] + fx * 0.6, W.c[2] + fz * 0.6), W.c[2] + fz * 0.6]; scoop(this.crew.fx, p, [t.R[0] * W.side, 0, t.R[6] * W.side]); } this.noise('dig', 0.6, [...t.p]); }

  // ---------- the key ----------
  key() {
    const { truck: t, S } = this; if (t.track) return this.say('No air to let out: she runs on belts.', 3); if (Math.abs(t.speed) > 0.5) { this.want = 9; return this.say('Stop, and your co-driver sees to the tyres.', 3); }      // it is not forgotten: as soon as she stands it begins
    this.want = 0; const w = this.what(); if (!w) return this.say('Not in the sand: on hard tyres she would sink at once. Pump them up on firm ground.', 5); const to = w === 'in' ? 0 : 1, from = t.let || 0, deep = this.sand() > 1 && this.hole() > 0.035, k = t.gear < 0 ? -1 : 1, l = Math.hypot(t.R[2], t.R[8]);
    this.from = from; this.to = to; this.open.fill(-1); const D = this.D = w === 'in' ? IN : OUT, valve = w === 'dig' ? null : (i) => { this.open[i] = this.T; const n = this.open.filter((v) => v >= 0).length; this.noise('air', w === 'in' ? 0.8 : 1, [...t.wheel[i].c], { up: w === 'in' ? 1 : 0, s: D + (n < 4 ? 1.4 : 0) }); }, dug = deep || w === 'dig' ? (a) => clear(this.world, t.wheel[2 * a].c, t.wheel[2 * a + 1].c, t.R[2] / l * k, t.R[8] / l * k) : null;
    const secs = this.crew.start('valves', { valve, dug, stay: w === 'in' ? 1.35 : 0.15, k }) + (dug ? 0.2 : w === 'in' ? 0.3 : 0.9); this.job(w === 'dig' ? 'Your co-driver is digging the wheels out' : w === 'in' ? 'Pumping the tyres up' : `Letting the tyres down${dug ? ', and digging the wheels out' : ''}`, secs, () => this.done(w), 'air'); this.job0 = S.job; Object.assign(S.job, { again: () => { S.job = null; this.stop(); }, quit: () => this.stop() });
  }
  /** It stays at what it is. */
  stop() { this.quiet(); this.job0 = null; this.say(`Your co-driver comes back in. The tyres are at ${bar(this.truck.let)} now.`, 4); }
  done(w) { this.quiet(); this.job0 = null; if (w !== 'dig') this.truck.let = this.to; this.said.sink = this.said.stuck = 0; this.still = 0; this.say(w === 'in' ? `Tyres hard again, ${bar(0)}.` : this.sand() > 1 ? 'Now gently on, and keep her rolling.' : w === 'dig' ? 'The wheels are free.' : `Tyres at ${bar(1)}. Now she floats over sand. Take it easy on firm ground, and pump them up again there.`, 5); }

  /** The convoy does the same at the top of the bank: one hears it, and somebody who still drives on hard tyres gets a hint. */
  watch(column) { if (column) column.hiss = (t, s) => { const far = Math.hypot(t.p[0] - this.truck.p[0], t.p[2] - this.truck.p[2]); if (far < 70 && !this.busy) this.noise('air', 0.9, [...t.p], { up: 0, s }); if (far < 120 && !(this.truck.let > 0.5) && !this.truck.track && !this.said.seen) { this.said.seen = 1; this.chat('See that? They let air out of their tyres before the sand.', 5); } }; }

  // ---------- all the time ----------
  /** Every picture while one plays. */
  step(dt) {
    const { S, truck: t, world: w } = this, v = Math.abs(t.speed); this.T += dt; if (this.job0 && S.job !== this.job0) { this.quiet(); this.job0 = null; }      // whoever set her down somewhere else has ended it
    if (this.busy) { let p = 0; for (const o of this.open) if (o >= 0) p += clamp((this.T - o) / this.D, 0, 1) / 4; t.let = lerp(this.from, this.to, p); this.show = 1.6; } else this.show = Math.max(0, this.show - dt); this.draw(); if (t.track) return;
    if (this.want > 0 && S.mode === 'drive') { this.want -= dt; if (v < 0.35 && !S.job) this.key(); }
    const n = this.sand(), s = t.p[0], d = -t.p[2], say = (id, text, secs, big) => { if (this.said[id]) return; this.said[id] = 1; this.say(text, secs, big); }; if (S.mode !== 'drive') return;
    // before the sand: some three seconds ahead, the way she goes
    this.near = !n && t.let < 0.5 && (this.fresh = (this.fresh || 0) - dt) > 0; if (!n && t.let < 0.5) for (const a of [6, 6 + 1.6 * v, 9 + 3.4 * v]) { const l = Math.hypot(t.v[0], t.v[2]), [x, y] = l > 1 ? [t.v[0] / l, -t.v[2] / l] : [t.R[2], -t.R[8]], p = s + x * a, q = d + y * a; if (Math.abs(q) > 72 || p < 2 || p > w.len - 2) continue; if (loose(w, p, q) && loose(w, p + 3 * x, q + 3 * y)) { this.near = true; this.fresh = 1.5; if (v > 1.5 && !S.task && !S.said.has('ahead') && !(S.big && S.sayT > 0)) { S.said.add('ahead'); this.far = 0; this.say(s < 480 ? 'Sixty metres of sand. Let some air out first: stop, and press [U].' : 'Soft sand by the lake. Hard tyres dig in there: [U] lets some air out.', 6, true); } break; } }
    if (n) { this.wade += v * dt; this.far = 0; } else { this.far += v * dt; if (this.far > 60 && !this.near) { this.wade = this.said.sink = this.said.stuck = this.said.hedge = 0; S.said.delete('ahead'); } }      // far: m on firm ground since, wade: m through sand before that
    // she sinks
    this.still = n > 1 && v < 0.3 && t.wheelSlip > 0.6 ? this.still + dt : v > 1 || !n ? 0 : this.still; if (n > 1 && !S.job && !this.want && !t.lineSet && !(w.steps || []).some((q) => Math.hypot(t.p[0] - q.x, t.p[2] - q.z) < 8)) { if (t.hedge > 0.3 && v < 1 && t.input.throttle > 0.3) say('hedge', 'The hedge holds her. Back out.', 4); else if (t.let < 0.5 && v < 2 && t.input.throttle > 0.3) say('sink', 'She sinks in on hard tyres. Off the gas, and press [U]: air out, and she gets dug free.', 7, true); else if (this.still > 2.2) say('stuck', t.let < 0.5 ? 'Off the gas. [U] lets the air out and digs her free, [B] lays the ladders.' : 'Off the gas. [U] digs the wheels out, [B] lays the ladders.', 6); }
    // and firm ground again
    if (n) S.said.delete('firm'); else if (t.let > 0.5 && this.wade > 8 && this.far > 22 && !S.task && !(S.sayT > 0) && !S.said.has('firm')) { S.said.add('firm'); this.say('Firm ground again. Stop, and [U] pumps the tyres up.', 6); }
    this.warm(dt, v, n);
  }
  /** Soft tyres knead themselves hot on firm ground, the faster the more. Your co-driver says so long before it does any harm. */
  warm(dt, v, n) {
    const { truck: t, say } = this, k = n ? 0 : (t.let || 0) * Math.max(0, (v - HOT) / 6) ** 1.5, was = this.hot; this.hot = clamp(was + dt * (k / 26 - (k ? 0 : lerp(0.012, 0.03, smooth(9, 0, v)))), 0, 1.05); if (was < FROM && this.hot >= FROM) say('Slower on soft tyres: above 35 they get hot. Or stop, and [U] pumps them up.', 6); if (this.hot > 1) { t.hurt(1.1 * dt); if (was <= 1) say('The tyres are smoking, and that wears her down. Slower!', 5); }
    if (this.hot > 0.85 && this.dust && Math.random() < 14 * dt * smooth(4, 12, v)) { const c = t.wheel[Math.floor(Math.random() * 4)].c; this.dust.add(c[0], c[1] - 0.2, c[2], t.v[0] * 0.5, 0.5, t.v[2] * 0.5, 0.35, [0.30, 0.29, 0.28], 0.34, c[1] - 0.4, 1.7, 1.4); }
  }

  // ---------- the gauge ----------
  dial() {
    const css = document.createElement('style'), at = (p, r) => { const a = Math.PI * (1 - p / 3); return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 - r * Math.sin(a)).toFixed(1)}`; }, arc = (a, b, c, w = 5) => `<path d="M${at(a, 41)}A41 41 0 0 1 ${at(b, 41)}" stroke="${c}" stroke-width="${w}"/>`; css.textContent = '#bar { position: absolute; left: clamp(.8rem, 2.4vw, 1.7rem); bottom: calc(clamp(.8rem, 2.4vw, 1.7rem) + 7rem); display: grid; justify-items: center; width: 6.4rem; padding: .5rem .5rem .45rem; border-radius: 3.2rem 3.2rem .6rem .6rem; background: radial-gradient(circle at 50% 60%, rgb(40 36 26 / .82), rgb(12 11 8 / .86)); box-shadow: 0 0 0 2px rgb(244 233 210 / .34); } #bar[hidden] { display: none; } #bar svg { width: 100%; } #bar b { font: 700 1.05rem/1 var(--slab); font-variant-numeric: tabular-nums; margin-top: -.15rem; } #helpU.lit kbd { background: var(--sand); color: #221d14; box-shadow: none; }'; document.head.append(css);
    const E = this.el = document.createElement('div'); E.id = 'bar'; E.hidden = true; E.innerHTML = `<svg viewBox="0 6 100 50" fill="none" stroke-linecap="butt">${arc(0, 3, 'rgb(244 233 210 / .28)', 2)}${arc(0.78, 1.02, '#e2aa52')}${arc(2.08, 2.32, '#f4e9d2')}<path d="${[0, 0.5, 1, 1.5, 2, 2.5, 3].map((p) => `M${at(p, 36)}L${at(p, 31)}`).join('')}" stroke="#f4e9d2" stroke-opacity=".7" stroke-width="1.6"/><path id="barN" d="M50 50L14 50" stroke="#d4482c" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="4.5" fill="#f4e9d2"/></svg><b></b>`; document.getElementById('dash').before(E); this.needle = E.querySelector('#barN'); this.text = E.querySelector('b');
  }
  draw() { const on = this.show > 0; if (this.el.hidden === on) this.el.hidden = !on; if (!on) return; const p = lerp(HARD, SOFT, this.truck.let || 0), id = p.toFixed(2); if (id === this.id) return; this.id = id; this.needle.setAttribute('transform', `rotate(${(p / 3 * 180).toFixed(1)} 50 50)`); this.text.textContent = bar(this.truck.let || 0); }
}
/** Whether the sand lies deep there. */
const loose = (w, s, d) => beyond(s, d) < 1 && s < 480 ? w.bil(w.soft, s, d) > 0.12 : s > 480 && w.bil(w.sand, s, d) > 128 && w.bil(w.soft, s, d) > 0.06;
