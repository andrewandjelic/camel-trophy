/* Thin air. At 4,900 m there is little more than half of it, and an engine lives on air: the turbo of a diesel finds nothing to compress, the pump goes on giving fuel all the same, and what cannot burn comes out black. So with the foot flat down she would give a third less than with it half way, and that is how it was at first. The owner: "the altitude penalty, while realistic, is not as fun as other gameplay. I like having it, but the black puff penalty seems unfair for a WASD game." A key has no half way (docs/DESIGN.md, rules 1 and 2). So the driver has a clever foot now (foot()): whoever holds [W] gets the best the engine can do at those revs. The height is felt as less pull, a fifth at good revs and a third at low ones, and seen as a black puff whenever he puts his foot down.
 * What the engine makes of it is worked out by the model of the pump bench (vendor/sim.js), which knows how high it stands: told 4,000 m it loses what turbo diesels were measured to lose at 5,000 (design-1994/RECON.md, section 7); 3,400 is what is fun. The heat is reckoned here: ASSUMED so that nobody boils who drives, only somebody who stands and spins his wheels for a minute.
 *   world.high = HIGH      // on the map: every truck on it breathes that air (vehicle.js)
 *   const thin = new Thin({ S, truck, say, chat, puff, soot: (o) => fx.puff.add(o), wind: () => [x, z] }); thin.step(dt); thin.hud()      // truck.heat: degrees; truck.boil: 0 to 1, how much of her pull is gone because she boils */
import { clamp, lerp, smooth } from './world.js';
export const HIGH = { model: 3400, low: 1200, sea: 27, air: 0.76, up: (y) => smooth(-37, 4, y) }, RED = 104, BOILS = 113, COLD = -5, REST = 90;      // model: how high the pump bench has to stand; sea: degrees at sea level that belong to frost at the pass; air: how dense it is. up: how much of all that is left at height y of the map: on the way down to the salt she gets her breath back, all of it (ASSUMED: at 3,460 m a third of it would still be missing; but after an hour of thin air this is the reward), and there the pump bench is told low. BOILS: water under her cap, 15 psi, at the pass. COLD: outside
const LEFT = [[800, 0.71], [1000, 0.72], [1200, 0.72], [1400, 0.65], [1600, 0.78], [1800, 0.81], [2200, 0.85], [2600, 0.87], [3800, 0.87]], FOOT = [[800, 0.36], [1000, 0.40], [1200, 0.43], [1400, 0.52], [1600, 0.63], [1800, 0.69], [2200, 0.73], [2600, 0.80], [3800, 0.80]];
/** What is left of her pull with the foot flat down, by engine speed. */
const read = (L, rpm) => { let i = 1; while (i < L.length - 1 && rpm > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]]; return lerp(a[1], b[1], clamp((rpm - a[0]) / (b[0] - a[0]), 0, 1)); };
export const left = (rpm) => read(LEFT, rpm);
/** How far he puts the pedal down at the most: where she pulls best up there, by engine speed (measured on the bench). */
export const foot = (rpm) => read(FOOT, rpm);
/** Where the clutch bites up there, rad/s: with little and with all the pedal, and in the higher gears. */
export const SLIP = [95, 125, 150];
const own = new Map();
/** At which speeds the driver changes gear up there: he keeps her above 1,600, where the turbo still finds something. */
export const revs = (S) => { if (S.motor) return S.revs; let R = own.get(S); if (!R) own.set(S, R = { ...S.revs, down: 1600, lug: 1900, tired: 2000 }); return R; };

export class Thin {
  constructor(o) { Object.assign(this, o); this.clear(); this.page(); }
  clear() { const T = this.truck; this.trod = this.black = 0; this.off = 9; T.heat = REST; T.boil = 0; this.hot = false; this.now = this.quiet = 0; this.due = {}; }
  /** Heat goes in with the fuel, the more the worse it burns; it goes out with the fan, with the wind of the road, and with the wind if her nose stands in it. */
  step(dt) {
    const T = this.truck, on = T.engineOn && !T.stalled, e = T.eng, v = Math.abs(T.speed) * 3.6, kw = on ? (e.fuel ?? Math.max(1, Math.max(0, e.torque) * T.rpm / 9550 / 0.33 / 9.95)) * 9.95 : 0, [wx, wz] = this.wind(), nose = clamp(-(wx * T.R[2] + wz * T.R[8]), 0, 1);
    const give = (0.20 + (on ? 0.10 * T.rpm / 1000 : 0) + 0.012 * v + 0.16 * nose) * 0.75, warm = smooth(80, 88, T.heat), power = kw * (T.S.motor ? 0.19 : 0.36); T.heat = clamp(T.heat + (power - give * (T.heat - COLD) * lerp(0.35, 1, warm)) / 60 * dt, 40, BOILS + 3);
    if (T.heat >= BOILS) this.hot = true; else if (T.heat < RED - 1) this.hot = false; T.boil = clamp(T.boil + (this.hot ? dt / 1.5 : -dt / 4), 0, 1);
    if (this.hot && T.boil > 0.2) { if ((this.steam = (this.steam || 0) - dt) < 0) { this.steam = 0.05; const f = 1.75 + 0.35 * Math.random(), a = 0.5 * (Math.random() - 0.5), R = T.R, u = 0.55; this.puff(T.p[0] + R[2] * f + R[0] * a + R[1] * u, T.p[1] + R[5] * f + R[3] * a + R[4] * u, T.p[2] + R[8] * f + R[6] * a + R[7] * u, T); } }
    if (this.soot && !T.S.motor && dt > 0) this.smoke(T, on, dt);
    this.now += dt; if (this.S.mode !== 'drive' || this.S.lesson) return; const line = (id, text, len, again) => { if ((this.due[id] || 0) > this.now) return; this.due[id] = this.now + again; this.quiet = this.now + 6; this.say(text, len); };      // each has its time until it may come again
    if (this.hot) { if (!this.was) { line('boil', 'She is boiling! Foot off, and let her idle until the bar is no longer red.', 6, 2); this.boils?.(); } } else if (this.was) this.say('She has cooled down. Gently now.', 3.5); else if (T.heat > RED) line('red', T.lineSet && T.winch.power > 0 ? 'She is running hot. Shorter pushes, the winch does the rest.' : 'She is running hot. Foot off for a while.', 5, 24);
    this.was = this.hot;
  }
  /** What the thin air makes visible, and only that: a black cloud for a second whenever his foot goes down after a while off it (off, s), and a thin dark plume as long as she works hard. It costs her nothing (docs/DESIGN.md, rule 1). Out of the pool of puffs that is there anyway (fx.js). Sizes ASSUMED, by eye from films of old diesels pulling away at such heights. */
  smoke(T, on, dt) {
    const g = T.input.throttle, up = HIGH.up(T.p[1]); if (on && g > 0.15 && !(this.trod > 0.15)) { this.black = Math.max(this.black, up * smooth(0, 1.8, this.off)); T.puff = Math.max(T.puff || 0, this.black); } this.off = g > 0.15 ? 0 : Math.min(9, this.off + dt); this.trod = g; this.black *= Math.exp(-dt / 0.75); const hard = on ? up * smooth(0.3, 0.8, g) * smooth(1100, 1900, T.rpm) : 0; if (!on || this.black + hard < 0.04) return; this.owed = (this.owed || 0) + dt * (46 * smooth(0.04, 0.5, this.black) + 9 * hard);
    const R = T.R, e = T.on(...T.S.pipe), r = Math.random; for (; this.owed > 1; this.owed--) { const k = this.black, q = r(), out = 0.7 + 0.5 * k, side = 0.4 + 1.5 * k * r(), c = 0.034 + 0.034 * r(); this.soot({ x: e[0], y: e[1] + 0.06, z: e[2], vx: R[0] * side - R[2] * out + T.v[0] * 0.55 + (r() - 0.5) * 0.9, vy: 0.55 + 3.0 * k * r() + 0.3 * r(), vz: R[6] * side - R[8] * out + T.v[2] * 0.55 + (r() - 0.5) * 0.9, sz: 0.16 + 0.22 * k * q, gr: 0.85 + 1.35 * k * (0.5 + q), life: 1.1 + 1.6 * k * q + 0.5 * r(), r: c, g: c * 0.96, b: c * 0.90, al: 0.13 + 0.36 * k }); }
  }
  /** Beside the engine speed: how warm she is, from 60 to 115 degrees, red from where it gets dangerous. */
  page() { const css = document.createElement('style'); css.textContent = '#heat { display: flex; align-items: center; gap: .55rem; margin-top: .5rem; font-size: .86rem; color: rgb(244 233 210 / .85); } #heat .track { width: 7.5rem; } #heat .track i { transition: none; } #heat.red, #heat.red b { color: #ff7a5c; } #heat.red .track i { background: #e0452a; } #heat b { font-weight: 600; font-variant-numeric: tabular-nums; min-width: 3.1rem; }'; document.head.append(css); const e = this.el = document.createElement('div'); e.id = 'heat'; e.innerHTML = '<span>Engine</span><div class="track"><i></i></div><b></b>'; document.querySelector('#dash .revs').after(e); this.bar = e.querySelector('i'); this.num = e.querySelector('b'); }
  hud() { const h = this.truck.heat; this.bar.style.transform = `scaleX(${clamp((h - 60) / 55, 0, 1).toFixed(3)})`; const t = `${Math.round(h)} °C`; if (t !== this.num.textContent) this.num.textContent = t; this.el.classList.toggle('red', h > RED); }
}
/** Where the needle of the gauge stands in the dash (defender.js), for so many degrees. */
export const needle = (h) => lerp(3.93, 5.5, clamp(h < 88 ? (h - 55) / 33 * 0.44 : 0.44 + (h - 88) / 27 * 0.52, 0, 1));
