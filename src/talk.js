/* One voice at a time: what stands at the bottom edge while one drives, for how long, and what has to wait for it. Only the rules are in here, nothing of the page (tools/test_talk.mjs); how a line looks is main.js's business.
 * Four kinds of lines, from the most urgent down:
 *   call(text, secs)          a call of the course, 'Left!', 'STOP!', 'Slowly over the top': it comes at once, always, and nothing but another call wipes it away before it has been read
 *   answer(text, secs)        what a key that was just pressed has to say, 'Slow down to change range.': at once as well, but not over a call
 *   say(text, secs, big)      what somebody has to read. It waits until the line before it has been read. There is one place to wait in, and who has waited there for LATE seconds is not said any more: by then something else is going on. big: it does not make room there for a smaller one
 *   chat(text, secs, left)    small talk: only once nothing has been said for HUSH seconds, and no later than `left` seconds from now. Everything else may cut it short
 * A word takes 1/3.5 s to read, a line never less than 1.8 s. A line that is cut short in the first half of that comes back afterwards. The same sentence does not come again within SAME seconds after it has gone, unless it is a call or an answer.
 * A line that begins with a shout, 'Stop! She goes over', is a call, whoever says it.
 *   const talk = new Talk(S, { show(text, kind), hide(), mute() }); talk.step(dt) with every step of the game
 * In S it keeps, for whoever looks there: sayT, how long the line still stands, s (set to 0 from outside, it takes the line away and the one that waits behind it); big; chat, the small talk that waits, { t, len, left }. hold: true while nobody could read anything, and then only calls come. */
export const HUSH = 2.6, LATE = 6, SAME = 4, WORDS = 3.5;      // HUSH, ASSUMED: with less the small talk would run into the end of a line one has only just read
const count = (t) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** How long somebody needs to read it, s. */
export const reads = (t) => Math.max(1.8, count(t) / WORDS);
/** 'Stop!', 'Now!', 'Slow!' at the beginning: that cannot wait. */
export const urgent = (t) => /^(stop|now|slow|slower|brake)!/i.test(t);

export class Talk {
  constructor(S, { show, hide, mute = () => false }) {
    Object.assign(this, { S, show, hide, mute, T: 0, quiet: 9, hold: false, now: null, wait: null, left: 0, old: [] }); S.big = false; S.chat = null;
    Object.defineProperty(S, 'sayT', { configurable: true, enumerable: true, get: () => this.left, set: (v) => { this.left = v; if (v > 0) return; this.wait = null; this.gone(); } });
  }
  gone() { if (!this.now) return; const q = this.old.find((o) => o.t === this.now.t); if (q) q.at = this.T; this.now = null; this.quiet = 0; this.hide(); }
  /** Has what stands there been read? Small talk need not be. */
  get read() { const q = this.now; return !q || q.kind === 'chat' || q.age >= q.need; }
  again(t) { return this.old.some((o) => o.t === t && this.T - o.at < SAME); }
  put(q) {
    const { S, now: on } = this; if (on && on.t !== q.t && on.age < 0.6 * on.need && this.left > 0) { if (on.kind === 'chat') S.chat ||= { t: on.t, len: on.len, left: on.late - on.age }; else if (on.kind !== 'call' && !(this.wait && (this.wait.big || !on.big))) this.wait = { ...on, len: Math.max(1.8, this.left), need: Math.max(1.2, on.need - on.age), late: 6, waits: 0 }; }      // cut short before half of it was read: it comes back
    this.now = { ...q, age: 0 }; this.left = q.len; S.big = !!q.big; this.old = [{ t: q.t, at: this.T + q.len }, ...this.old.filter((o) => o.t !== q.t)].slice(0, 6); this.show(q.t, q.kind);
  }
  call(t, len = 2) { this.put({ t, kind: 'call', len, need: Math.min(len, Math.max(1, count(t) / WORDS)) }); }
  answer(t, len = 2.5) { if (!t) return this.say(t); len = Math.max(len, count(t) / WORDS); const q = { t, kind: 'answer', len, need: Math.min(len, reads(t)), late: 2, waits: 0 }; if (this.now?.kind === 'call' && !this.read) this.wait = q; else this.put(q); }
  /** late: for how many seconds it is still true, and may wait. */
  say(t, len = 5.5, big = false, late = big ? 10 : LATE) {
    if (!t) { this.S.sayT = 0; return; } if (urgent(t)) return this.call(t, len); if (this.now?.t === t) { this.left = Math.max(this.left, len); return; } if (this.wait?.t === t || this.again(t)) return;
    len = Math.max(len, count(t) / WORDS); const q = { t, kind: 'say', len, big, need: Math.min(len, reads(t)), late, waits: 0 }; if (this.read && !this.hold) this.put(q); else if (!this.wait?.big || big) this.wait = q;
  }
  chat(t, len = 5, left = 10) { if (this.now?.t !== t && !this.again(t)) this.S.chat = { t, len, left }; }
  step(dt) {
    const { S, wait, now } = this; this.T += dt; this.left -= dt; if (!now) this.quiet += dt; else { now.age += dt; if (this.left <= 0) this.gone(); }
    if (wait) { if ((wait.waits += dt) > wait.late) this.wait = null; else if (this.read && !this.hold) { this.wait = null; this.put(wait); } }
    const c = S.chat; if (!c) return; if ((c.left -= dt) < 0) S.chat = null; else if (!this.now && !this.wait && this.quiet >= HUSH && !this.hold && !this.mute()) { const len = Math.max(c.len, count(c.t) / WORDS); S.chat = null; this.put({ t: c.t, kind: 'chat', len, need: Math.min(len, reads(c.t)), late: c.left }); }
  }
}
