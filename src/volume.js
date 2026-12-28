/* The four volumes of the pause page: radio, music, engine, and the land round her. Each goes from off to one and a half times, 1 is as it was made; the browser keeps them for all chapters, and the slider above them (Sound) rules all four together. Which voice goes by which of them stands in voices.js.
 * Whoever moves one hears at once what it does, although a menu is open and everything stands still: a line out of the set in her cab, the tune of the small radio in the villages (or whatever piece of music the game has: tune), her engine with a foot on the pedal. The land is there anyway.
 *   const volumes = new Volumes({ $, store, sound: () => Sound or null, shouts: () => Shouts or null, noise, wake: () => the pause has to draw pictures again, loud: () => the sound is switched on again }); volumes.send(): as soon as there is a Sound. volumes.hear(p): in a menu, before p goes to the sound thread; it puts in what is being tried. volumes.leave(): back in the game, once a picture
 *   tune: null, or for whoever brings the music: a function that plays a few seconds of it into sound.music */
export const PARTS = ['radio', 'music', 'engine', 'land'], MOST = 1.5;
const TRY = { music: 3.2, engine: 1.9 };      // for how long one hears it after the last move, s
/** What stands on the slider, and how loud that is: below 1 it falls off faster than the slider, as the ear likes it; above 1 it is what it says. */
export const loud = (v) => (v < 1 ? v * v : Math.min(MOST, v));
export class Volumes {
  constructor(o) {
    Object.assign(this, { tune: null }, o); this.v = {}; this.what = ''; this.until = 0; this.t0 = 0; for (const k of PARTS) { const e = this.$(`v-${k}`), was = parseFloat(this.store(`ct-vol-${k}`)); this.v[k] = was >= 0 && was <= MOST ? was : 1; e.value = this.v[k]; this.says(k); e.oninput = () => { this.v[k] = +e.value; this.store(`ct-vol-${k}`, e.value); this.says(k); this.send(); this.loud(); this.try(k); }; }
  }
  says(k) { const e = this.$(`v-${k}`), v = this.v[k], t = v ? `${Math.round(100 * v)} %` : 'off'; e.nextElementSibling.textContent = t; e.setAttribute('aria-valuetext', t); }
  get levels() { return Object.fromEntries(PARTS.map((k) => [k, loud(this.v[k])])); }
  send() { this.sound()?.volumes(this.levels); }
  try(k) { const now = performance.now(); if (k === 'radio') { if (now > (this.line || 0)) this.line = now + 1000 * (this.shouts()?.sample() || 0); } else if (k === 'music' && this.tune) this.tune(); else if (TRY[k]) { if (this.what !== k || now > this.until) this.t0 = now; this.what = k; this.until = now + 1000 * TRY[k]; } this.wake(); }
  leave() { if (this.line) { if (performance.now() < this.line) this.noise('radio', 0); this.line = 0; } this.until = 0; }
  hear(p) {
    const now = performance.now(), t = (now - this.t0) / 1000; if (now > this.until) { this.what = ''; return; } this.wake(); if (this.what === 'music') p.folk = { ...(p.folk || {}), radio: { g: 0.55 / (p.rest || 1), pan: 0, far: 6 } }; else if (this.what === 'engine') { const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.min(1, (t % 1.9) / 1.5)); Object.assign(p, { rest: 0, on: 1, crank: 0, rpm: 900 + 1500 * k, load: 0.08 + 0.55 * k, throttle: k, v: 0, winch: 0, scrape: 0, jolt: 0, w: p.w.map((w) => ({ ...w, om: 0, vf: 0, slip: 0 })) }); if (p.track) p.track = { l: 0, r: 0, turret: 0 }; }
  }
}
