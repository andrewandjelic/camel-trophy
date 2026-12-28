/* The two pieces of paper of a trial, both at the same place, top left: the card that says what is to be done, and the slip that says how it went.
 * The card (#brief) comes up before the flags. As long as she stands there it stays: whoever wants to read, stops. Once she crosses the flags it shrinks to its title and is gone two seconds later, for from then on there is something else to look at; only a card that has come up at the flags themselves, or so late that nobody can have read it, stays long enough for that. It never covers a slip: it waits.
 * The slip (#result) slides in when a trial is over: points that count up, the time, one line about what was dearest, and for a perfect one a rubber stamp with a star. It stands for STAY seconds. What comes next is said when it has been read, not before.
 *   const cards = new Slip({ S, noise, say, stand: () => she stands });      // S.briefT: how long the card still stands, s, for whoever looks there; set to 0 it goes at once
 *   cards.brief({ id, no: 'Trial 8 of 11', name, nodes, text, calls });  cards.result({ id, no, name, points, time, tale, star, word, next, after });  cards.step(dt, running: the id of the trial that runs, or null);  cards.clear() */
import { reads } from './talk.js';
const $ = (id) => document.getElementById(id), STAY = 6.2, COUNT = [0.22, 0.62], PRESS = 0.98, DOWN = 0.15, LONG = 60, READ = 0.55;      // s. COUNT: when the points begin to count, and for how long. PRESS: when the stamp comes down, and DOWN how long it falls: it must not fall before the 100 stands there. LONG: so long a card stays for somebody who stands before it. READ: a card that had to wait for a slip may come up only just before the flags; if less than this share of its time is over when she crosses them, it stays until it can have been read. Not where words steer (calls): there it goes at once
export class Slip {
  constructor(o) { Object.assign(this, o); this.page(); this.clear(); }
  clear() { this.S.briefT = 0; this.card = this.due = this.slip = null; $('brief').className = 'card'; this.box.className = ''; }
  get on() { return !!this.slip; }
  /** Something to read stands or waits there. */
  brief(q) { q.need = Math.max(9, reads(q.text)); this.S.briefT = q.need; if (this.slip) { this.due = q; $('brief').classList.remove('on'); this.card = null; } else this.open(q); }
  open(q) { const p = $('bText'); this.due = null; this.card = Object.assign(q, { age: 0, met: false }); $('bTask').textContent = q.no; $('bName').textContent = q.name; p.replaceChildren(...q.nodes); p.style.maxHeight = ''; $('brief').className = 'card on'; this.S.briefT = q.need; }
  /** after: seconds it waits before it slides in, for a polaroid that has the first word. next: said once it has been read, a text or a function that makes one, so that the metres in it are true by then; it is told whether the next card waits already, for then nobody has to announce that. */
  result(q) {
    this.S.briefT = 0; this.card = null; $('brief').classList.remove('on'); const e = this.box, [no, name, points, , time, tale] = this.part; e.className = q.star ? 'starred' : '';      // starred: room for the stamp beside the name, from the beginning, or the lines would jump when it comes
    no.textContent = q.no; name.textContent = q.name; points.textContent = '0'; points.style.minWidth = `${0.6 * String(q.points).length}em`; time.textContent = q.time || ''; tale.textContent = q.tale || ''; void e.offsetWidth; this.slip = { ...q, t: -(q.after || 0), shown: -1, read: Math.min(STAY, COUNT[0] + COUNT[1] + 0.9 + (q.tale ? reads(q.tale) : 0)) };
  }
  step(dt, run) {
    const { S, slip: q, card: c } = this; if (q) this.count(q, dt, run);
    if (this.due) { if (S.briefT <= 0) this.due = null; else if (!this.slip) this.open(Object.assign(this.due, { waited: true })); return; } if (!c) { if (S.briefT > 0) S.briefT -= dt; return; }
    c.age += dt; if (S.briefT <= 0) { this.card = null; $('brief').classList.remove('on'); return; }
    if (run && run === c.id && !c.met) { c.met = true; if (c.age > (c.calls ? 0 : c.waited ? READ * c.need : 1.2)) { const p = $('bText'); p.style.maxHeight = p.offsetHeight + 'px'; void p.offsetWidth; p.style.maxHeight = 0; $('brief').classList.add('short'); S.briefT = Math.min(S.briefT, 2.2); } } if (run || c.age > LONG || !this.stand()) S.briefT -= dt;      // met: she has crossed the flags
  }
  count(q, dt, run) {
    const { S } = this, was = q.t, at = (s) => was < s && q.t >= s; q.t += dt; if (q.t < 0) return; if (was <= 0) { this.box.classList.add('on'); this.noise('done', q.points / 100, null, { g: 1 }); }
    const u = Math.min(1, Math.max(0, (q.t - COUNT[0]) / COUNT[1])), n = Math.round(q.points * (1 - (1 - u) ** 3)); if (n !== q.shown) { q.shown = n; this.part[2].textContent = n; }
    if (q.star) { if (at(PRESS)) this.box.classList.add('star'); if (at(PRESS + DOWN - 0.02)) { this.noise('star', 1, null, { g: 1 }); this.glad?.(); } } if (at(1.2) && q.word) this.say(q.word, 3.5); if (at(q.read) && q.next) { const text = typeof q.next === 'function' ? q.next(!!this.due) : q.next; if (text) this.say(text, Math.max(4, reads(text))); }
    if (q.t > (this.due || (run && run !== q.id) || S.gaze ? Math.min(STAY, q.read) : STAY)) { this.slip = null; this.box.classList.remove('on'); }      // the next card waits, its trial has begun, or there is something to look at (gaze() in trials.js): then it stands no longer than it takes to read
  }
  page() {
    const css = document.createElement('style'); css.textContent = `#result { position: absolute; left: clamp(.8rem, 2.4vw, 1.7rem); top: 5rem; width: min(19.5rem, 78vw); padding: .85rem 1.15rem .95rem; background: #efe5c8; color: #2c2a24; font: 500 1rem/1.4 var(--slab); text-shadow: none; box-shadow: 0 3px 12px rgb(0 0 0 / .5); transform: translateX(-125%) rotate(-6deg); visibility: hidden; transition: transform .35s ease-in, visibility 0s .35s; }
      #result.on { transform: rotate(-1.4deg); visibility: visible; transition: transform .45s cubic-bezier(.2, .9, .3, 1.06); }
      #result small { display: block; font-size: .78rem; letter-spacing: .08em; text-transform: uppercase; opacity: .68; } #result h4 { font: 700 1.35rem/1.2 var(--slab); margin: .05rem 0 .4rem; } #result.starred h4 { padding-right: 3.8rem; }
      #result .sum { display: flex; align-items: baseline; gap: .45rem; padding-top: .35rem; border-top: 1px solid rgb(44 42 36 / .28); } #result .sum b { font: 700 2.5rem/1 var(--slab); font-variant-numeric: tabular-nums; } #result .sum span { opacity: .72; } #result .sum time { margin-left: auto; font-weight: 700; font-variant-numeric: tabular-nums; }
      #result p { font: 500 .95rem/1.42 var(--slab); margin-top: .45rem; text-wrap: balance; } #result p:empty { display: none; }
      #result i { position: absolute; right: .75rem; top: .6rem; width: 4rem; height: 4rem; color: #b3261c; opacity: 0; transform: rotate(11deg) scale(1.85); } #result i svg { display: block; width: 100%; height: 100%; } #result.star i { opacity: .86; transform: rotate(11deg); transition: transform ${DOWN}s cubic-bezier(.55, 0, .9, .55), opacity .06s; }
      @media (prefers-reduced-motion: reduce) { #result, #result.on, #result.star i { transition: none; } }`; document.head.append(css);
    const e = this.box = document.createElement('div'); e.id = 'result'; e.setAttribute('role', 'status'); e.innerHTML = `<small></small><h4></h4><div class="sum"><b></b><span>of 100</span><time></time></div><p></p><i aria-hidden="true">${STAMP}</i>`; $('brief').after(e); this.part = ['small', 'h4', 'b', 'span', 'time', 'p'].map((q) => e.querySelector(q));
  }
}
/** A star in two rings, as off a rubber stamp that is a little worn: the ink has not taken everywhere. */
const STAMP = (() => { const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 11.2 : 27, a = -Math.PI / 2 + i * Math.PI / 5; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(51 + r * Math.sin(a)).toFixed(1)}`; }).join('L'), bare = [[17, 34, 3.4], [78, 22, 2.4], [84, 66, 3.8], [31, 86, 2.6], [58, 40, 1.8], [44, 63, 2.2], [66, 58, 1.5], [9, 56, 2], [50, 93, 2.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join(''); return `<svg viewBox="0 0 100 100"><mask id="worn"><rect width="100" height="100" fill="#fff"/>${bare}</mask><g mask="url(#worn)" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="46" stroke-width="5"/><circle cx="50" cy="50" r="38" stroke-width="1.8"/><path d="M${star}Z" fill="currentColor" stroke-width="2" stroke-linejoin="round"/></g></svg>`; })();
