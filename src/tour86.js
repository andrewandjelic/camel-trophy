/* The trials between Cooktown and Darwin, 1986 (gulf.js), and what holds them together: which one begins where, the clock, the points, the list in the pause page. What each of them is stands in a file of its own; docs/1986.md tells what is behind them, docs/DESIGN.md how they were chosen.
 * It takes the place of Climb (climb.js) and answers to the same names. A trial: { id, n, name, par, brief, at: how one speaks of the place, gate: metre s at which the yellow flags stand across the road, wide: how far from it they count, lift: where the support crew sets one down for it, points(task), begin(tour, run), step(tour, run, dt): 'over' when it is done, 'off' when he has left it, line(tour): what the corner says, tells(task), build(tour) }. */
import { place, metre, FROM, END } from './gulf.js'; import { sign } from './standing.js'; import { Crossing, RAFT } from './crossing.js'; import { Spare, SAND } from './spare.js'; import { NEEDLE } from './needle.js'; import { BLIND } from './blind.js'; import { HILL, LAST, SPLIT } from './banks.js'; import { HAT } from './hat.js'; import { CITY } from './city.js'; import { LAWN } from './lawn.js'; import { GOAL } from './places/plan.js';
const BEST = 'ct-best-86', PI = Math.PI;
/** Between some places lay a whole day's drive. There one sees it go by: from here, to here (metres s), what time it is then, and what your co-driver says. */
const DAYS = [[642, 698, 17.3, 'West again. All day, straight on.'], [1217, 1256, 11.4, ''], [1408, 1500, 16.3, 'Another day on the road.'], [1570, 1622, 19.9, 'Lamps ahead. That is Darwin!']];
/** The hour at which the road brings one to each trial. The beach and the night camp have hours of their own. */
const HOURS = { hill: 8.6, hat: 9.3, blind: 10, raft: 11, sand: 11, city: 17.4, needle: 18.6, lawn: 8.3, split: 11.6, last: 16.4 };
export const TRIALS = [HILL, HAT, BLIND, RAFT, SAND, CITY, NEEDLE, LAWN, SPLIT, LAST]; TRIALS.forEach((q, i) => { q.n = i + 1; });      // in the order in which the road comes to them
export class Tour {
  constructor(o) { Object.assign(this, o); this.list = TRIALS; this.crossing = new Crossing(o); this.spare = new Spare(o); this.build(); this.page(); this.reset(); }
  get best() { return +this.store(BEST) || 0; }
  reset() { this.run = null; this.again = null; this.due = null; this.u = undefined; this.was = undefined; this.said = false; this.later = null; this.S.task = null; this.holds = false; this.crossing.reset(); this.spare.reset(); for (const q of TRIALS) q.reset?.(this); this.mark(); }
  tick(dt) { this.crossing.tick(dt); for (const q of TRIALS) q.tick?.(this, dt); }
  update(dt) {
    const { S, truck: T } = this, s = T.p[0], d = -T.p[2], drive = S.mode === 'drive' || S.mode === 'foot'; this.crossing.update(dt); this.spare.update(dt); for (const q of TRIALS) q.live?.(this, dt); if (!drive) return; const u = this.u = metre(s, d), was = this.was ?? u; this.was = u;
    if (this.due && !S.job && !S.own) { const q = this.due; this.due = null; this.over(q); }      // as long as somebody is at work nobody reads his points
    if (!this.run && !this.due && S.mode === 'drive') for (const q of TRIALS) { const g = q.u ??= metre(q.gate, place(q.gate).d); if (was < g && u >= g && u - was < 4 && Math.abs(d - place(g).d) < q.wide) { this.begin(q); break; } }
    this.pass(dt, s, T);
    if (this.later && !(S.sayT > 0.4)) { this.say(...this.later); this.later = null; }
    if (this.run) { S.task.t += S.job?.uses === 'cut' ? 0 : dt; const r = this.run, what = r.q.step(this, r, dt); if (what === 'over') { if (S.job || S.own) { this.due = r.q; this.run = null; } else this.over(r.q); } else if (what === 'gone') { this.run = null; S.task = null; } else if (what === 'off') { this.again = r.q; this.run = null; S.task = null; this.say('The clock is stopped. It starts again when you cross the yellow flags.', 4); } }
  }
  /** The hours run as fast as she does, so that it is the right time when she gets there: only forwards, not in a trial, and not for somebody who has stopped the clock. */
  pass(dt, s, T) { const { S } = this, q = DAYS.find(([a, b]) => s > a && s < b); if (!q || this.run || !S.flow || S.grab || S.mode !== 'drive' || S.hour > q[2] - 0.05 || S.hour < 4) return; const v = T.v[0]; if (v < 0.5) return; if (q[3] && !S.said.has(q[3])) { S.said.add(q[3]); this.say(q[3], 4); } S.hour = Math.min(q[2], S.hour + (q[2] - S.hour) * Math.min(1, v * dt / Math.max(0.5, q[1] - s))); }
  begin(q) { const { S } = this; this.run = { q }; S.task = { stage: q, t: 0, pen: 0 }; this.stand.again(q.id); if (!S.said.has('b' + q.id)) { S.said.add('b' + q.id); this.brief(q); } q.begin?.(this, this.run); }
  over(p) { const { S } = this, best = S.score[p.id] || 0; this.run = null; const L = TRIALS.filter((k) => !(k.id in S.score) && k !== p), on = L.find((k) => k.n > p.n) || L[0], tale = p.tells?.(S.task), worth = (t) => Math.round(Math.max(10, Math.min(100, p.points(t)))), slow = worth({ ...S.task, sum: undefined, t: Math.min(S.task.t, p.par) }) - worth(S.task); this.done(`${tale ? ` ${tale[0].toUpperCase()}${tale.slice(1)}.` : ''}${slow > 4 && S.task.sum === undefined ? ` The clock took ${slow}: ${Math.floor(p.par / 60)}:${String(p.par % 60).padStart(2, '0')} is good.` : ''}${on ? ` Next: ${on.name}.` : ''}`); if (best > S.score[p.id]) S.score[p.id] = best; this.sum(); this.mark(); }
  sum() { const { S } = this; if (this.said || !TRIALS.every((q) => q.id in S.score)) return; this.said = true; const n = TRIALS.reduce((a, q) => a + S.score[q.id], 0), was = +this.store(BEST) || 0; if (n > was) this.store(BEST, n); }
  task(clock) { const t = this.S.task, q = t.stage, l = q.line?.(this); return `${q.name}${l ? `: ${l}` : ''}  ${clock(t.t)}`; }
  title() { const u = this.u ?? FROM, l = this.S.helm && RAFT.line(this); if (l) return l; const next = TRIALS.find((q) => (q.u ??= metre(q.gate, place(q.gate).d)) > u - 0.5 && !(q.id in this.S.score)); return next ? `${Math.max(10, Math.round((next.u - u) / 10) * 10)} m to ${next.at}` : this.S.said.has('darwin') ? 'Darwin' : `${Math.max(10, Math.round(((this.goal ??= metre(GOAL, place(END - 60).d)) - u) / 10) * 10)} m to Darwin`; }
  helm(y, x, dt) { this.crossing.helm(y, x, dt); }
  key(code) { return this.crossing.key(code) || TRIALS.some((q) => q.key?.(this, code)); }
  offer() { return this.crossing.offer() || TRIALS.reduce((a, q) => a || q.offer?.(this) || null, null); }
  eye(cam, look, dt) { return this.crossing.eye(cam, look, dt); }
  /** What there is to do on foot; what [Q] finds where no tree is; and when that comes out of the ground. */
  actions() { return this.spare.actions(); }
  anchor() { const q = this.spare.target; return q && this.spare.far(q.x, q.z) < this.line ? q : null; }      // the buried wheel, as long as the cable reaches it
  torn(q) { return q.wheel ? this.spare.torn() : false; }
  fetched() { this.crossing.fetched(); this.was = undefined; this.run?.q.fetched?.(this, this.run); }
  /** [R] in a trial that has a place of its own to begin again at: { text, go: where that is }, as in trials.js. Nothing: the crew does what it always does. */
  rescue() { const r = this.run; return (r && r.q.rescue?.(this, r)) || null; }
  label() {}
  // ---------- flags, boards, the list in the pause page ----------
  build() { const st = this.stand; for (const q of TRIALS) { st.paint('n' + q.n, 512, 256, sign(q.n, q.name)); const u = q.u = metre(q.gate, 0), p = place(u); for (const e of [1, -1]) { const f = place(u, e * 3.3); st.flag(f.s, f.d, { h: 2.2, yaw: p.yaw + PI / 2 * e, size: 1.1, tone: 0, of: q.id }); } const b = place(u - 1.4, q.board ?? 4.4); st.board('n' + q.n, b.s, b.d, { yaw: p.yaw - PI / 2 - 0.35 * Math.sign(q.board ?? 4.4), size: 0.92, of: q.id }); q.build?.(this); } }
  page() {
    const css = document.createElement('style'); css.textContent = `#hud .top, #hud #dash > div, #hud .help { text-shadow: 0 0 3px rgb(0 0 0 / .9), 0 1px 5px rgb(0 0 0 / .75); } #hud #task { padding: .35rem .7rem; border-radius: 7px; background: rgb(16 14 9 / .5); } #hud #dash { padding: .8rem 1.1rem .7rem .7rem; margin: -.8rem 0 -.7rem -.7rem; border-radius: 12px; background: rgb(16 14 9 / .38); } #hud #helpD, #hud #helpF { padding: .7rem 1rem; margin: -.7rem -1rem; border-radius: 12px; background: rgb(16 14 9 / .38); } #pause .climb .hint { grid-column: 1 / -1; font-size: .88rem; opacity: .8; margin-top: .1rem; }
      #pause .climb { position: fixed; right: 1.4rem; top: 1.4rem; width: min(26rem, 100vw - 40rem); display: grid; grid-template-columns: auto 1fr auto; gap: .22rem .8rem; padding: .7rem 1.1rem .8rem; border-radius: 8px; background: rgb(16 15 11 / .62); pointer-events: none; } #pause .climb b { color: var(--sand); } #pause .climb em { font-style: normal; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; } #pause .climb .no { opacity: .55; font-weight: 400; } #pause .climb .go { all: unset; cursor: pointer; pointer-events: auto; border-radius: 4px; } #pause .climb .go:hover, #pause .climb .go:focus-visible { color: var(--sand); text-decoration: underline; text-underline-offset: .2em; } @media (max-width: 960px), (max-height: 420px) { #pause .climb { display: none; } }`; document.head.append(css);
    this.table = document.createElement('div'); this.table.className = 'climb'; document.getElementById('pause').append(this.table); this.mark();
  }
  mark() { if (!this.table) return; const { S } = this; for (const e of [...this.table.children]) if (!e.classList.contains('maps')) e.remove(); this.table.prepend(...TRIALS.flatMap((q) => { const p = S.score?.[q.id]; return [['b', q.n], ['button', q.name, 'go'], ['em', p === undefined ? 'open' : p, p === undefined ? 'no' : '']].map(([t, x, c]) => { const e = document.createElement(t); e.textContent = x; if (c) e.className = c; if (t === 'button') { e.type = 'button'; e.title = 'The support crew takes you there'; e.onclick = () => this.lift(q); } return e; }); }), Object.assign(document.createElement('span'), { className: 'hint', textContent: 'Click one, and the crew takes you there.' })); }
  /** To the place where a trial begins, at the hour at which the road would bring her there. What the last one has left behind, a slip of paper or a night, goes. */
  lift(q) { const { S } = this, u = Math.max(FROM, metre(q.lift ?? q.gate - 20, 0)); this.run = this.due = null; S.task = null; this.later = null; S.said.delete('b' + q.id); this.again = null; this.set(place(u), () => { const night = this.holds; for (const k of TRIALS) k.reset?.(this); this.holds = false; this.crossing.fetched(); if (HOURS[q.id] && (S.flow || night)) S.hour = HOURS[q.id]; if (q.soft && !this.truck.track) this.truck.let = 1; }); this.u = this.was = u; }
  /** What to do with the hook in one's hands, and what your co-driver says when all of the cable is out. */
  hint() { return this.spare.hint(); }
  short() { return this.spare.hint() ? 'All of the cable is out, and there is no tree on this beach. The spare wheel: bury it, and hook on to that.' : null; }
  /** What the way has brought: a row for each trial, what they come to, and what there is to say about it. */
  sheet() {
    const { S } = this, L = TRIALS.map((q) => [`${q.n}  ${q.name}`, S.score[q.id] ?? 'not driven', q.id in S.score ? '' : 'faint']), open = TRIALS.filter((q) => !(q.id in S.score)).length, sum = TRIALS.reduce((a, q) => a + (S.score[q.id] || 0), 0), was = +this.store(BEST) || 0; if (sum > was) this.store(BEST, sum);
    return { rows: L, sum, of: 100 * TRIALS.length, best: was, open, verdict: open > 2 ? 'Darwin. Two thousand miles, and some of them on the back of the support truck.' : sum >= 880 ? 'Good enough to win. In 1986 France did, one point after the other.' : sum >= 720 ? 'A strong run. In 1986 the prize for team spirit stayed in the country: the Australians took it.' : 'You brought her in. In 1986 fourteen countries did, and nobody asked which of them had the cleanest boots.' };
  }
}
