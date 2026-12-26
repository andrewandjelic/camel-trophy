/* What a tyre is like when some of its air is out, and when all of it is. Pure arithmetic (no three.js): vehicle.js asks it for every wheel, air.js for the truck that somebody plays, tools/test_flat.mjs measures it.
 * truck.let: how far the air is out, from 0, hard (2.2 bar), to 1, let down (0.9). wheel.gone: this one has burst or come off its rim. At 0 every number in here is 1 or 0 and she drives as she always did, to the last bit.
 * Soft tyres are good for everything slow. The print is half as long again: on rock and logs it wraps itself round edges and holds more, in mud she sinks in less, over washboard and stones the wheels stay on the ground. And bad for everything fast: the walls give way sideways, so she answers the wheel late, wallows, and her tail follows after; they are kneaded at every turn, which costs power, and gets them hot, the faster the more, until one bursts; and in a hard bend the outer front tyre folds under and leaves its rim.
 * Known from tyre tests and handbooks: how much longer the print is, 15 to 25 % more grip on rock, two to three times the rolling drag, half the stiffness sideways. ASSUMED: how that is shared out here, and all that has to do with heat: in truth a tyre takes minutes for it, not half of one. */
import { clamp, lerp, smooth } from './world.js';
/** K, C: how stiff the tyre is against her weight, and how much it damps. wall: how stiff sideways, against a hard one. run: how much further it has to roll until it holds sideways. bear: how much better mud carries its longer print. wood: grip on logs. rub: what a burst one drags. grip, side: what is left of its grip, along and across. */
export const FIRM = Object.freeze({ k: 0, K: 1, C: 1, wall: 1, run: 1, bear: 1, wood: 1, rub: 0, grip: 1, side: 1 }), HUG = 0.14, BITE = 0.24;      // HUG, BITE: how much more a soft one holds on the firm ground of trail and yard, and in their mud. In 1991 the kinds of ground have numbers of their own (hug, bite in soil.js)
/** A wheel on its rim: the carcass lies under it like a rag, cuts into anything soft, and drags. */
const GONE = Object.freeze({ k: 0, K: 0.05, C: 0.8, wall: 0.16, run: 1.6, bear: 0.45, wood: 0.6, rub: 0.20, grip: 0.62, side: 0.6 });
const soft = (k, ax) => ({ k, K: 1 - 0.55 * k, C: 1 - 0.40 * k, wall: 1 - (ax ? 0.74 : 0.70) * k, run: 1 + (ax ? 0.85 : 0.70) * k, bear: 1 + 0.55 * k, wood: 1 + 0.18 * k, rub: 0, grip: 1, side: 1 });      // ax 1: the rear ones give way a little more, so her tail swings after
const made = [new Map(), new Map()];
/** This wheel's numbers. let_: truck.let. */
export function rubber(W, let_) { if (W.gone) return W.up > 0 ? mend(W, let_) : GONE; if (!let_) return FIRM; const k = Math.round(let_ * 128) / 128 || 1 / 128, M = made[W.ax]; let q = M.get(k); if (!q) M.set(k, q = soft(k, W.ax)); return q; }
/** Half way: she is on the jack, and the spare comes on (W.up: 0 on the rim, 1 all done). */
const mend = (W, let_) => { const to = let_ ? soft(let_, W.ax) : FIRM, o = {}; for (const c in GONE) o[c] = lerp(GONE[c], to[c], W.up ** 2); return o; };

/** What it costs to knead a soft tyre at v m/s, in parts of the weight on it: at a walk a little more than a hard one costs, at 60 km/h three times that. In mud the ground gives way in its place. */
export const knead = (k, W, v) => (k ? 0.016 * k * clamp((W.flat || 0) / 0.06, 0, 1.4) * (1 + (v / 11) ** 2) : 0);

/** Where the front wheels really point, rad, for all that the driver turns the wheel: a soft tyre twists on its print before it follows (play), and takes its time (LATE). Hot and fast, they shimmy. */
const PLAY = 0.030, LATE = 0.17, BACK = 9;      // rad, s: at 50 km/h, with the air all out; m: over so many the print has turned after all. All ASSUMED. At a walk she goes where he steers
export function answer(T, dt) {
  const to = T.steer * (1 - 0.5 * (T.cake || 0)), k = T.let || 0; if (!k || T.track) { T.tread = to; return to; }
  const v = Math.hypot(T.v[0], T.v[2]), p = PLAY * k * smooth(3, 13, v), late = LATE * k * smooth(4, 14, v); let a = clamp(T.tread ?? to, -0.7, 0.7); a += (to - a) * (1 - Math.exp(-dt * v / BACK)); const aim = clamp(a, to - p, to + p); a += (aim - a) * (late > 1e-4 ? 1 - Math.exp(-dt / late) : 1); T.tread = a;
  return a + (T.shimmy ? 0.016 * T.shimmy * Math.sin(T.t * 46) : 0);
}
/** The outer tyre folds under: pushed far to the side, with much weight on it, at speed. 0 to 1. push: how far its tread has moved sideways, m; load: how much weight is on it against standing. And thrown sideways against something firm, the wall of a rut, it is off its rim at one blow: slip, m/s sideways over the ground; edge: as load, but only what stands on firm ground. */
export function fold(W, k, push, load, v, dt, slip, edge) { const a = Math.abs(slip) - 1.8, b = edge - 1.7; if (a > 0 && b > 0) W.peel = Math.min(1.2, (W.peel || 0) + 10 * k * a * b * dt); const to = (W.ax ? 0.7 : 1) * k * smooth(0.030, 0.062, Math.abs(push)) * smooth(0.9, 1.4, load) * smooth(8, 15, Math.abs(v)), f = W.fold || 0; return (W.fold = f + (to - f) * (1 - Math.exp(-dt / (to > f ? 0.12 : 0.35)))); }

// ---------- heat, and the end of a tyre ----------
/** degrees C. A soft tyre at a steady speed would in the end be so much hotter than the air: AT50 at 50 km/h, and by the power MORE of the speed. It gets there within some TAU seconds. WARM: your co-driver says so; HOT: it smokes and shimmies; BURST: it goes. */
export const HEAT = { air: 30, AT50: 116, MORE: 2.5, TAU: 45, WARM: 84, HOT: 104, BURST: 121 };
/** How hot that tyre would get in the end. */
const ends = (W, k, v) => HEAT.air + HEAT.AT50 * (v * 3.6 / 50) ** HEAT.MORE * k ** 1.5 * clamp((W.flat || 0) / 0.062, 0, 1.5) * (1 + 0.6 * (W.fold || 0));      // flat: how far it is pressed in: in sand and mud the ground gives way in its place
const LATER = [0, 3, 2, 5];      // degrees more that each of the four stands, or two would go at once
/** Every picture, for the truck somebody plays: heat, the bead that works loose, and what a burst one does to her. Returns the wheels that have just gone: [{ W, why: 'heat' or 'rim' }]. T.left: s until the first one goes if she drives on like this, 60 at most. */
export function wear(T, dt) {
  const k = T.let || 0, v = Math.hypot(T.v[0], T.v[2]), out = []; let most = HEAT.air, f = 0, left = 60; if (T.track) return out;
  for (const W of T.wheel) {
    const hot = W.hot ?? HEAT.air; if (!k && hot <= HEAT.air + 0.5 && !W.gone) { W.hot = HEAT.air; W.peel = 0; continue; }      // hard and cold: nothing to do
    const to = W.contact && !W.gone ? ends(W, k, v) : HEAT.air, tau = to > hot ? HEAT.TAU : (W.wade > 0.1 ? 5 : lerp(60, 32, smooth(0, 6, v))); W.hot = hot + (to - hot) * (1 - Math.exp(-dt / tau)); if (W.gone) continue; const goes = HEAT.BURST + LATER[W.i]; if (to > goes && hot < goes) left = Math.min(left, tau * Math.log((to - hot) / (to - goes)));
    W.peel = clamp((W.peel || 0) + dt * (0.65 * smooth(0.45, 0.85, W.fold || 0) - 0.12), 0, 1); most = Math.max(most, W.hot); f = Math.max(f, W.fold || 0);      // two seconds of a hard bend at 45 km/h and more, and the bead is off its seat
    const why = W.hot > goes ? 'heat' : W.peel >= 1 && k > 0.4 ? 'rim' : ''; if (why && !out.length && !(T.flats > 1)) { W.gone = 1; W.up = W.peel = W.fold = 0; T.flats = (T.flats || 0) + 1; out.push({ W, why }); }
  }
  T.hot = most; T.folds = f; T.left = (T.left ?? 60) + (left - (T.left ?? 60)) * (1 - Math.exp(-dt / 0.8)); T.shimmy = k * smooth(HEAT.WARM + 8, HEAT.BURST, most) * smooth(9, 14, v); return out;
}
/** All her tyres are whole again, cold, and hard or as soft as they were. */
export function whole(T, let_ = T.let) { if (T.track) { T.let = 0; return; } for (const W of T.wheel) { W.gone = W.up = W.off = W.peel = W.fold = 0; W.hot = HEAT.air; } T.flats = T.shimmy = T.folds = 0; T.left = 60; T.hot = HEAT.air; T.let = let_; T.tread = undefined; }
