/* What somebody says on the radio at ONE moment of the story, and only then: the Dutch when their engine fires, the French when they hook on behind her. The words are lines of lines.js whose `when` is 'cue', so that shouts.js never picks one of them by itself.
 * The caption stands on the same plate as that of the others. Where a recording has come, one hears it out of her own set and the plate has the English; where there is none, it has the words as they are said, with the English behind them. The convoy keeps quiet meanwhile, and what it was just saying breaks off.
 *   const calls = new Calls({ noise, plate: () => the Caption of shouts.js, shouts: () => Shouts, or null as long as there is no sound }); calls.say(id, secs): at least so many seconds. calls.step(dt) once a picture; calls.on; calls.stop() */
import { BY, NAMES } from './lines.js';
const GAP = 0.24;      // s a set needs until it has fallen silent, before the next voice can come out of it
export class Calls {
  constructor(o) { Object.assign(this, o); this.left = 0; this.next = null; }
  get on() { return this.left > 0 || !!this.next; }
  say(id, secs = 0) { const q = BY[id], S = this.shouts(); if (!q) return false; const busy = this.voice || (S?.talks ?? false) || S?.soft > 0; S?.stop(); if (this.voice) this.noise('radio', 0); this.voice = false; if (busy) { this.left = 0; this.next = { q, secs, t: GAP }; } else this.play(q, secs); return true; }
  play(q, secs) {
    const T = this.shouts()?.T, cut = T?.cuts[q.id], heard = !!cut && T.have.has(q.team); let len = 1.1 + 0.055 * (q.text.length + q.en.length); if (heard) { this.noise('radio', 1, null, { team: q.team, from: cut[0], to: cut[1] }); len = (cut[1] - cut[0]) / T.sr + 0.4; }
    this.voice = heard; this.next = null; this.left = Math.max(secs, len); this.plate().show(NAMES[q.team], !q.en ? q.text : heard ? q.en : `${q.text} (${q.en})`);
  }
  step(dt) { if (this.next && (this.next.t -= dt) <= 0) this.play(this.next.q, this.next.secs); else if (this.left > 0 && (this.left -= dt) <= 0) { this.voice = false; this.plate().hide(); } }
  stop() { if (!this.on) return; if (this.voice) this.noise('radio', 0); this.voice = false; this.left = 0; this.next = null; this.plate().hide(); }
}
