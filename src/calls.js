/* What somebody says on the radio at ONE moment of the story, and only then: the Dutch when their engine fires, the French when they hook on behind her. The words are lines of lines.js whose `when` is 'cue', so that shouts.js never picks one of them by itself.
 * The caption stands on the same plate as that of the others. Where a recording has come, one hears it out of her own set and the plate has the English; where there is none, it has the words as they are said, with the English behind them. Meanwhile nobody else begins (main.js, mute). What the convoy is just saying is not broken off: the cue waits until that is over, and after LATE seconds its moment has gone. So that this hardly ever happens, main.js lets nobody begin any more shortly before such moments.
 *   const calls = new Calls({ noise, plate: () => the Caption of shouts.js, shouts: () => Shouts, or null as long as there is no sound }); calls.say(id, secs): the caption stands at least so many seconds. calls.step(dt) with every step of the game; calls.on; calls.stop(): a new start; calls.hush(): a menu, only its voice ends */
import { BY, NAMES } from './lines.js';
const LATE = 5;
export class Calls {
  constructor(o) { Object.assign(this, o); this.left = this.voice = 0; this.next = null; }
  get on() { return this.left > 0 || !!this.next; }
  say(id, secs = 0) { const q = BY[id]; if (!q) return false; this.next = { q, secs, late: LATE }; this.step(0); return true; }
  play(q, secs) {
    const T = this.shouts()?.T, cut = T?.cuts[q.id], heard = !!cut && T.have.has(q.team); let len = 1.1 + 0.055 * (q.text.length + q.en.length); this.voice = 0; if (heard) { this.noise('radio', 1, null, { team: q.team, from: cut[0], to: cut[1], why: 'the story' }); this.voice = (cut[1] - cut[0]) / T.sr + 0.36; len = this.voice + 0.04; }      // voice: s it still speaks
    this.left = Math.max(secs, len); this.plate().show(NAMES[q.team], !q.en ? q.text : heard ? q.en : `${q.text} (${q.en})`);
  }
  step(dt) { this.voice -= dt; if (this.left > 0 && (this.left -= dt) <= 0 && !this.next) this.plate().hide(); const n = this.next; if (!n) return; if (this.voice > 0 || this.shouts()?.busy) { if ((n.late -= dt) < 0) { this.next = null; if (this.left <= 0) this.plate().hide(); } return; } this.next = null; this.play(n.q, n.secs); }
  hush() { if (this.voice > 0) this.noise('radio', 0); this.voice = 0; }
  stop() { if (!this.on) return; this.hush(); this.left = 0; this.next = null; this.plate().hide(); }
}
