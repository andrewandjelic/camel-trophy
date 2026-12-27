/* The cable while it is on: what her own wheels do for the winch, when one line is enough, when her brakes will hold her without it, and what the drum does when she drives off with the hook still round a tree. Pure arithmetic (no three.js, no page), so that tools/test_cable.mjs drives with the same hands.
 * The winch is the heart of the game, and one used to watch it for a minute with idle hands: [W] beside [T] made her no faster. Now wheels that turn a little faster than she moves claw at the mud and break its hold (truck.claw, 0 to 1): it takes less to drag her through it, and with the engine turning the battery feeds the winch better (both ASSUMED, by how it feels: about twice as fast out of a bog). Wheels that race do nothing of the kind: they dig, throw mud, and she comes no faster than on the winch alone.
 * [W] is a key and has no half way (docs/DESIGN.md, rule 2), so the driver's foot is clever at first: foot() keeps the wheels at a clawing pace. But whoever leaves it down for longer than PATIENCE gets what he asks for. So the hands have something to do: push, let go, push. [Shift] with [W], or half a trigger, never gets too much.
 *   main.js, once a picture: truck.claw by help(), the pedal by foot(), loose() for the cable that is still on. vehicle.js reads truck.claw and winch.free. */
import { clamp, lerp, smooth } from './world.js';
export const PATIENCE = 2.6, CLAW = 0.50, FEED = 0.50, SOFTLY = 15000, LAST = 6;      // s that [W] may stay down; how much less the mud holds her then, and how much faster the winch turns; N: what holds her over the last metres of cable, and how many those are
const PACE = 1.25, RACE = [2.4, 4.0], CREEP = 0.85;                          // m/s that a clawing wheel turns faster than she moves, and where that turns into digging; how fast she goes along with the cable where the wheels grip
/** How much faster her tyres turn than she moves, m/s, all four taken together. */
export const turns = (T) => { let u = 0; for (const W of T.wheel) u += W.om; return u / 4 * T.S.R - T.speed; };
/** Once a picture. pull: the winch is winding in. Returns truck.claw: how much her wheels help it. Only as long as it is the cable that pulls: whoever runs ahead of it (SLACK, m) is alone with the mud, and in the sand of a beach on hard tyres she would have driven off on her own. */
const SLACK = [0.25, 0.7];
export function help(T, pull, dt) {
  const on = pull && T.lineSet && !T.lineSet.own && !T.lineSet.target.truck && !T.track && T.gear > 0 && !T.stalled && T.input.throttle > 0.08, to = on ? (1 - smooth(RACE[0], RACE[1], turns(T))) * (1 - smooth(SLACK[0], SLACK[1], T.winch.out / T.lineSet.parts - T.lineLen())) : 0, c = T.claw || 0;
  T.claw = Math.abs(to - c) < 0.01 ? to : c + (to - c) * (1 - Math.exp(-dt / 0.2)); return T.claw;
}
/** How far down the driver's foot goes for the key [W] while the winch pulls, held: s for which the key has been down. Enough for wheels that claw, and where they grip no more than it takes to keep up with the cable: on the level before a step she would drive off and leave it behind. Both only as long as his PATIENCE lasts. */
export const foot = (T, held) => { const more = Math.max(0, held - PATIENCE); return clamp(Math.min(Math.max(0.16, 0.32 + 0.55 * (PACE + 1.9 * more - turns(T))), 0.30 + 0.9 * (CREEP + 0.8 * more - T.speed)), 0, 1); };

/** The steepest piece on the way to a tree, as a slope (0.5: half a metre up for each metre), over as much as she is long. */
export function rise(world, T, t) {
  const x = T.p[0], z = T.p[2], L = Math.hypot(t.x - x, t.z - z) || 1, u = (t.x - x) / L, v = (t.z - z) / L, h = (a) => world.height(x + u * a, z + v * a); let m = 0;
  for (let a = -1.4; a < L - 4; a += 0.6) m = Math.max(m, (h(a + 2.8) - h(a)) / 2.8); return m;
}
/** Whether it takes a double line: twice the pull, half the speed. What has to be moved is her weight up the steepest piece, and what drags at her besides; a single line takes that as long as the winch has a good third left (ASSUMED: a quarter of her weight for mud, stones and steps). And up the steps of wet clay on the last climb of Sabah (CLAY) it is laid double all the same: on a single one she came so fast that she went over there more often. */
const CLAY = 0.45;
export function heavy(world, T, t) { const s = rise(world, T, t), a = Math.atan(s), M = (T.S.mass + 2 * T.S.axleMass) * 9.81; return M * (Math.sin(a) + 0.25 * Math.cos(a)) > 0.62 * T.S.winch.pull || (s > CLAY && !T.track && !T.wheel.some((W) => W.g.earth)); }

/** What her four wheels hold on to with the brakes on, as a slope: from what they stand on, by the numbers of vehicle.js. */
export function grip(T) {
  const wet = T.w.wet; let m = 0, n = 0; for (const W of T.wheel) { if (!W.contact) continue; const g = W.g, E = g.on || g.deck ? null : g.earth, firm = g.on ? 1.02 : E ? E.firm : g.fixed ? 0.78 : lerp(0.76, 0.42, g.slick * (0.35 + 0.65 * wet)); m += firm; n++; } return n ? m / n : 1;
}
/** Without the cable her brakes would not hold her here. */
export const rolls = (T) => !T.track && Math.tan(Math.abs(T.pitchDeg) / 57.3) > 0.90 * grip(T);

/** Before the hook comes off the drum lets out what holds her, as slowly as the winch pays out: { at: where she stood, t, free } is e, and what the winch has to do meanwhile is -1. Returns '' as long as it goes on, 'free' once there is no weight on the cable any more, 'rolls' if she comes along with it (her brakes do not hold her), 'out' if there is no cable left on the drum. It used to be let go at one blow, and on a double line only half of it was counted. */
export function ease(T, e, dt) {
  const W = T.winch; e.at ||= [...T.p]; e.t = (e.t || 0) + dt; e.free = W.tension < 350 ? (e.free || 0) + dt : 0; if (e.free > 0.15) return 'free'; if (W.out > T.S.winch.max - 0.05 && e.t > 1) return 'out';
  return Math.hypot(T.p[0] - e.at[0], T.p[1] - e.at[1], T.p[2] - e.at[2]) > 0.9 || e.t > 7 ? 'rolls' : '';
}
/** She drives with the cable still on. Faster than FAST, the cable slack, and only NIGH metres from what it is tied to or already on her way from there, there is a shout and the drum runs free (winch.free): it pays out as fast as she goes, holds her softly over the last LAST metres, and only then comes the jerk. As soon as she stands, or slides back, the drum holds again. at: somebody sits at the wheel; whether his foot is on the gas does not matter, she may only roll. Returns true in the picture in which he has to shout. */
const FAST = 2.2, NIGH = 6;                                                 // m/s, 8 km/h: nobody winches as fast as that; m. Further off she may run ahead of the cable as she likes, and the drum takes up the slack
const leaves = (T) => { const a = T.fairlead(), b = T.anchor(), x = b[0] - a[0], z = b[2] - a[2]; return Math.hypot(x, z) < NIGH || T.v[0] * x + T.v[2] * z < 0; };
export function loose(T, at, dt) {
  const W = T.winch, v = T.speed * (T.gear < 0 ? -1 : 1); if (!T.lineSet || T.lineSet.own) { W.free = W.fast = 0; return false; }
  if (W.free) { W.slow = v < 0.5 ? (W.slow || 0) + dt : 0; if (v < -0.15 || W.slow > 0.3) W.free = 0; return false; }
  W.fast = at && v > FAST && W.tension < 1500 && leaves(T) ? (W.fast || 0) + dt : 0; if (W.fast < 0.1) return false; W.fast = W.slow = 0; W.free = 1; return true;
}
/** What the free drum does to her in one step of the physics (winchStep()): on: m of cable that are still on it, out: how fast she pulls it off, m/s. Returns N, in the whole cable. */
export const drag = (on, out) => lerp(350, SOFTLY, smooth(LAST, LAST - 3.5, on)) * clamp(out / 0.4, 0, 1);
