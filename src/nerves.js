/* What it is like to sit beside you. Your co-driver bears a lot; but who drives much too fast for the ground, jumps, and bangs into things is told so. Whoever hangs out on her side beats on the bonnet with a fist: first short, then longer, then in a fury; and forgives who drives sensibly for a while. Inside nobody bangs on anything and nobody minds a quick drive. Only somebody who drives really wild (WILD) hears what rally drivers hear, and it fits what has just happened: a crash, a jump, or simply too much of everything.
 * How bad it is: the speed, more for rough ground, against what one puts up with (LIMIT). Measured on the way to Burundi: 45 to 50 km/h is as fast as a good driver gets along, and that is 57 at most; so nothing is said to whoever is only quick (ASSUMED, like the words).
 *
 * While a trial is steered by words (calls, blind.js) nothing of it is said: there they are needed for the way. Nor where the card itself says flat out (races: the train and the salt of 1994).
 *   const nerves = new Nerves({ truck: () => truck, crew: () => crew, S, noise, say });  nerves.reset();  nerves.step(dt) while one drives */
import { smooth } from './world.js';
const LIMIT = { wildcat: 88, scimitar: 62 }, USUAL = 62, WAIT = 11, WILD = 1.28;
/** What is shouted: at first, then, and at the end of all patience. */
const WORDS = [
  ['Hey! Slow down!', 'Not so fast!', 'Easy! The roof rack is coming loose. So am I.'],
  ['SLOW DOWN! I can feel every tooth I have.', 'Hello? There is a brake as well!', 'We want to arrive. In one piece!', 'This is a car, not an aeroplane!'],
  ['That does it. Once more, and I walk.', 'I am not looking any more. Tell me when it is over.', 'Next time I drive!', 'My mother was right about you!'],
];
/** And from the seat beside you, in the owner's own words: after a crash, after a jump, and for the speed. */
const CALLS = { hurt: ['YOU ARE BREAKING THE CAR!', 'YOU ARE BREAKING THE CAR! AGAIN!'], air: ['TRIPLE CAUTION!', 'TRIPLE CAUTION! TRIPLE!'], fast: ['LISTEN TO MY CALLS!', 'PLEASE! LISTEN TO MY CALLS!'] };
export class Nerves {
  constructor(o) { Object.assign(this, o); this.reset(); }
  reset() { this.fear = 0; this.level = 0; this.quiet = 0; this.calm = 0; this.rough = 0; this.air = 0; this.hurt = -1; this.told = [-1, -1, -1]; this.why = { hurt: 0, air: 0 }; this.said = { hurt: 0, air: 0, fast: 0 }; this.due = { hurt: 0, air: 0, fast: 0 }; const c = this.crew(); if (c) c.fury = null; }
  /** ASSUMED: twice the usual limit would be a race. */
  get limit() { return LIMIT[this.truck().S.kind] || USUAL; }
  step(dt) {
    const T = this.truck(), C = this.crew(), { S } = this; if (!T || !C || !(dt > 0)) return; if (S.task?.stage.calls || S.task?.stage.races) { this.hurt = T.damage; this.fear = 0; this.quiet = Math.max(this.quiet, 3); return; } if (C.fury) this.bang(dt, C, T); const g = (T.accUp || 0) / 9.81; this.rough += (Math.min(9, g * g) - this.rough) * Math.min(1, dt / 0.8); const v = Math.abs(T.speed) * 3.6, bad = v * (1 + 1.2 * Math.min(1, Math.sqrt(this.rough))), out = C.perch === 1, sits = C.seat === 1 && !out, lim = this.limit * (C.perch ? 0.55 : WILD), W = this.why, off = !T.wheel.some((w) => w.contact);
    if (off && T.up > 0.4) this.air += S.task?.stage.id === 'task' ? 0 : dt; else { if (this.air > 0.4 && v > 15) { this.fear += sits && this.air > 0.55 ? 1.2 : 0.7; W.air = 2.5; } this.air = 0; } const hit = this.hurt >= 0 ? T.damage - this.hurt : 0; if (hit > 1.5 && v > 12) { this.fear += sits && hit > 4 ? 1.2 : 0.5; W.hurt = 2.5; } this.hurt = T.damage; W.hurt -= dt; W.air -= dt; for (const k in this.due) this.due[k] -= dt;
    this.fear = Math.max(0, Math.min(1.6, this.fear + dt * (bad > lim ? (bad - lim) / 30 + 0.04 : -0.22))); if (bad < 0.7 * this.limit) { if ((this.calm += dt) > 40 && this.level) { this.level--; this.calm = 15; } } else this.calm = 0;
    if ((this.quiet -= dt) > 0 || this.fear < 1 || !(sits || out) || C.fury || S.mode !== 'drive' || S.lesson || S.job || T.up < 0.6 || T.stalled) return;
    if (sits) { const k = W.hurt > 0 ? 'hurt' : W.air > 0 ? 'air' : 'fast'; if (this.due[k] > 0) return; const t = CALLS[k][this.said[k]++ % 2]; this.say(t, 3.2, false, 1.5); this.quiet = 5; this.due[k] = 17; this.fear = 0; W.hurt = W.air = 0; return; }      // what happened within the last two and a half seconds comes first; and the same is not shouted twice in a row
    const L = WORDS[this.level], i = (this.told[this.level] + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length; this.told[this.level] = i; C.fury = { t: 0, n: 3 + 2 * this.level, k: 0, level: this.level }; this.say(L[i], 3.4, false, 1.5); this.quiet = WAIT + 5 * this.level; this.fear = 0.2; this.level = Math.min(2, this.level + 1);
  }
  /** One blow after the other: each is heard where the fist comes down. */
  bang(dt, C, T) { const f = C.fury; f.t += dt; if (f.k < f.n && f.t > beat(f.k)) { const hard = 0.75 + 0.2 * f.level; this.noise('wing', 6 * hard, C.fist(), {}); this.noise('door', 1.7 * hard, C.fist(), {}); f.k++; } if (f.t > beat(f.n - 1) + 0.6 || T.up < 0.5) C.fury = null; }
}
/** When blow k comes down, s after it began. */
export const beat = (k) => 0.42 + 0.235 * k;
/** How far the arm is out there (0..1), and how high the fist is over the metal, m. */
export function arm({ t, n }) { const end = beat(n - 1), w = smooth(0, 0.34, t) * smooth(end + 0.55, end + 0.16, t), p = (t - beat(0)) / 0.235, h = p < 0 ? 0.30 * smooth(-1.8, -0.7, p) * (p > -0.5 ? -2 * p : 1) : p > n - 1 ? 0.16 * smooth(0, 1, p - n + 1) : 0.27 * Math.abs(Math.sin(Math.PI * (p % 1))) ** 0.75; return [w, h]; }
