/* The trials between Cooktown and Darwin, 1986 (gulf.js), and what holds them together: which one begins where, the clock, the points, the list in the pause page. What each of them is stands in a file of its own; docs/1986.md tells what is behind them, docs/DESIGN.md how they were chosen.
 * It takes the place of Climb (climb.js) and answers to the same names. A trial: { id, n, name, par, brief, at: how one speaks of the place, gate: metre s at which the yellow flags stand across the road, wide: how far from it they count, lift: where the support crew sets one down for it, points(task), word(task): what your co-driver says to it, lead: how many metres before the flags its card comes up, a number or a function, no more than LEAD (0: only at the flags, because the screen goes black there and it is another day), later: its card comes when the trial wants it (Tour.card), begin(tour, run), step(tour, run, dt): 'over' when it is done, 'off' when he has left it, line(tour): what the corner says, tells(task), build(tour) }. */
import { place, metre, FROM, END } from './gulf.js'; import { sign } from './standing.js'; import { Crossing, RAFT } from './crossing.js'; import { Spare, SAND } from './spare.js'; import { Night } from './night86.js'; import { NEEDLE } from './needle.js'; import { BLIND } from './blind.js'; import { HILL, LAST, SPLIT } from './banks.js'; import { HAT } from './hat.js'; import { CITY } from './city.js'; import { LAWN } from './lawn.js'; import { GOAL, street } from './places/plan.js'; import { list } from './pages.js';
const BEST = 'ct-best-86-2', PI = Math.PI, LEAD = 28;      // LEAD: m before the flags at which a card comes up. At 10 km/h that is ten seconds, and none of them has more than thirty words
/** Between some places lay a whole day's drive. There one sees it go by: from here, to here (metres s), what time it is then, and what your co-driver says. */
const DAYS = [[642, 698, 17.3, 'West again. All day, straight on.'], [1217, 1256, 11.4, ''], [1408, 1500, 16.3, 'Another day on the road.'], [1570, 1622, 18.75, 'Lamps ahead. That is Darwin!']];
/** No later than this as long as she is there, [up to metre s, hour]: the clock waits for whoever takes his time or tries again, so that the river and the termites keep their evening, the rock its noon, and Darwin the last light, when the lamps burn already and one still sees who waves. On the evening at the Mitchell it may get dark round the fire (pass()). Past it (whoever has set the hour himself) it runs on. */
const DUSK = [[640, 18.6], [902, 18.6], [1262, 99], [1412, 17], [1570, 17.6], [1760, 18.75]];
/** The hour at which the road brings one to each trial. The beach and the night camp have hours of their own. */
const HOURS = { hill: 8.6, hat: 9.3, blind: 10, raft: 11, sand: 18.05, city: 17.4, needle: 18.6, lawn: 8.3, split: 11.6, last: 16.4 };
export const TRIALS = [HILL, HAT, BLIND, RAFT, SAND, CITY, NEEDLE, LAWN, SPLIT, LAST]; TRIALS.forEach((q, i) => { q.n = i + 1; });      // in the order in which the road comes to them
export class Tour {
  constructor(o) { Object.assign(this, o); this.list = TRIALS; this.crossing = new Crossing(o); this.spare = new Spare(o); this.night = new Night(this); this.build(); this.page(); this.reset(); }
  get best() { return +this.store(BEST) || Math.round((+this.store('ct-best-86') || 0) * 11 / 10); }
  /** What counts besides the trials (condition() in main.js), as rows and as a sum. */
  get besides() { return this.counts?.() || []; }
  get plus() { return this.besides.reduce((a, [, p]) => a + p, 0); }
  reset() { this.run = null; this.again = null; this.due = null; this.u = undefined; this.was = undefined; this.said = false; this.later = null; this.S.task = null; this.holds = this.late = false; this.crossing.reset(); this.spare.reset(); this.night.reset(); for (const q of TRIALS) q.reset?.(this); this.had = this.best; this.paged = false; this.shown = this.wait = 0; this.mark(); }
  tick(dt) { this.crossing.tick(dt); for (const q of TRIALS) q.tick?.(this, dt); }
  update(dt) {
    const { S, truck: T } = this, s = T.p[0], d = -T.p[2], drive = S.mode === 'drive' || S.mode === 'foot'; this.crossing.update(dt); this.spare.update(dt); if (drive) this.night.update(dt); for (const q of TRIALS) q.live?.(this, dt); if (!drive) return; const u = this.u = metre(s, d), was = this.was ?? u; this.was = u;
    if (this.due && !S.job && !S.own) { const q = this.due; this.due = null; this.over(q); }      // as long as somebody is at work nobody reads his points
    if (!this.run && !this.due && S.mode === 'drive') for (const q of TRIALS) { const g = q.u ??= metre(q.gate, place(q.gate).d); if (was < g && u >= g && u - was < 4 && (Math.abs(d - place(g).d) < q.wide || (q.later && !(q.id in S.score)))) { this.begin(q); break; } if (was < g && u >= g && u - was < 4 && !(q.id in S.score) && !this.again) { const e = d - place(g).d; this.again = q; this.card(q, place(u).yaw); this.say(`Past the yellow flags! “${q.name}” starts between them, ${Math.round(Math.abs(e) / 5) * 5} m to the ${e > 0 ? 'right' : 'left'}. Or hold [R].`, 7); } if (u < g && u >= was && u > g - LEAD && !S.said.has('b' + q.id) && u > g - (typeof q.lead === 'function' ? q.lead(this) : q.lead ?? LEAD)) this.card(q, place(u).yaw); }
    // whoever drives past the flags of one that is still open hears of it: up the beach she lands with her nose to the left, and in the dark nobody sees them at all
    if (this.again && !this.run && u > (this.again.end ??= metre(this.again.to ?? this.again.gate + 60, 0) + 12)) this.again = null;      // she has driven on past all of it: then the way leads on as well
    this.pass(dt, s, T); if (this.world.flood && !this.run && s > 800) { SAND.reset(this); this.crossing.reset(1); } if (s > 1590 && s < 1614 && T.up > 0.8 && !S.said.has('blades')) { S.said.add('blades'); this.chat('Those slabs? Termites as well. They all stand north to south.', 4.5, 5); }
    if (this.later && this.run) this.later = null; if (this.later && !(S.sayT > 0.4)) { this.say(...this.later); this.later = null; }
    if (this.wait > 0 && !this.run && !this.due && !S.job && (this.wait -= dt) <= 0) this.arrive();
    if (this.run) { S.task.t += S.job?.uses === 'cut' ? 0 : dt; const r = this.run, what = r.q.step(this, r, dt); if (what === 'over') { if (S.job || S.own) { this.due = r.q; this.run = null; } else this.over(r.q); } else if (what === 'gone') { this.run = null; S.task = null; } else if (what === 'off') { this.again = r.q; this.run = null; S.task = null; this.say('The clock is stopped. Back to the yellow flags, and it starts again. Or hold [R].', 5); } }
  }
  /** The hours run as fast as she does, so that it is the right time when she gets there: only forwards, not in a trial, and not for somebody who has stopped the clock. */
  pass(dt, s, T) { const { S } = this, cap = this.night.eve ? 19.3 : DUSK.find(([a]) => s < a)?.[1] ?? 99, late = S.flow && S.hour >= cap - 0.01 && S.hour < cap + 0.8 && !(s > 1570 && this.shown); if (late !== !!this.late) { this.late = late; if (this.run?.q !== NEEDLE) this.holds = late; } if (s > 641 && s < 698 && T.let > 0 && !this.run && T.v[0] > 0.5) { if (T.let > 0.5) { S.said.add(DAYS[0][3]); if (!S.said.has('hard')) { S.said.add('hard'); this.say('West again, all day, and on hard tyres. Your co-driver has seen to them.', 4.5); } } T.let = Math.max(0, T.let - T.v[0] * dt / 26); } const q = DAYS.find(([a, b]) => s > a && s < b); if (!q || this.run || !S.flow || S.grab || S.mode !== 'drive' || S.hour > q[2] - 0.05 || S.hour < 4) return; const v = T.v[0]; if (v < 0.5) return; if (q[3] && !S.said.has(q[3])) { S.said.add(q[3]); this.say(q[3], 4); } S.hour = Math.min(q[2], S.hour + (q[2] - S.hour) * Math.min(1, v * dt / Math.max(0.5, q[1] - s))); }
  /** Its card comes up while she drives towards the flags or stands before them; clock and calls begin at the flags. */
  card(q, yaw) { const { S, truck: T } = this; if (S.said.has('b' + q.id) || (yaw !== undefined && T.R[2] * Math.cos(yaw) - T.R[8] * Math.sin(yaw) < 0.3)) return; S.said.add('b' + q.id); this.brief(q); }
  begin(q) { const { S } = this; this.run = { q }; this.again = null; S.task = { stage: q, t: 0, pen: 0 }; this.stand.again(q.id); if (!q.later) this.card(q); q.begin?.(this, this.run); if (!q.hush && !q.calls && this.run?.ready !== false) this.call('Go!', 1.6); }
  /** All the time, in the film of the evening as well. */
  moves(dt) { this.night.step(dt); }
  /** She stands there for the night with nobody in her: then her lamps are out. */
  get asleep() { return this.night.asleep; }
  /** The eye of that film, as long as it runs. */
  get film() { return this.night.on && this.S.mode !== 'drive' && this.S.mode !== 'foot' ? (cam) => this.night.film(cam) : null; }
  over(p) { const { S } = this, best = S.score[p.id] || 0; this.run = null; const L = TRIALS.filter((k) => !(k.id in S.score) && k !== p), on = L.find((k) => k.n > p.n); this.done({ tale: p.tells?.(S.task), word: on?.later && p === RAFT ? '' : p.word?.(S.task), next: (due) => (on && !due && !on.later ? `Next: ${on.name}, ${Math.max(10, Math.round((on.u - this.u) / 10) * 10)} m on.` : '') }); if (best > S.score[p.id]) S.score[p.id] = best; this.sum(p.id); this.mark(); }      // only what lies ahead: before Darwin nobody wants to hear of a rock he has left out. The page of results says that
  /** After every trial: the best sum there has been, and the browser writes the day down. The page on which all of it is added up waits in Darwin (places.js); whoever does the last of them after that gets it five seconds later. */
  sum(id) { const { S } = this, all = !this.left().length, n = TRIALS.reduce((a, q) => a + (S.score[q.id] || 0), this.plus); if (all && n > this.best) this.store(BEST, n); if (this.paged || (all && this.shown === 1)) this.wait = 5; if (!all || this.shown < 2) this.note({ last: id, shown: this.shown }); }
  left() { return TRIALS.filter((q) => !(q.id in this.S.score)); }
  rows() { const { S } = this; return TRIALS.map((q) => ({ n: q.n, name: q.name, p: S.score?.[q.id], star: S.score?.[q.id] === 100, now: this.run?.q === q, go: () => this.lift(q), title: 'The support crew takes you there' })); }
  /** A day that was kept goes on: what has been driven, and she stands in front of the next one. set: puts her there. */
  pickup(from, set) { this.shown = from.shown === 1 ? 1 : 0; if (from.next) this.lift(from.next, set); else { const u = metre(GOAL, 0) - 90; set(place(u)); this.u = this.was = u; } this.mark(); }
  /** Top right while a trial runs: [what counts in it, its clock]. */
  task(clock) { const t = this.S.task, q = t.stage, l = q.line?.(this); return [l ? l[0].toUpperCase() + l.slice(1) : q.name, clock(t.t)]; }
  title() { const u = this.u ?? FROM, l = (this.S.helm && RAFT.line(this)) || this.night.title(); if (l) return l; const b = this.again; if (b) { const p = place(b.u), T = this.truck; return `${Math.max(10, Math.round(Math.hypot(T.p[0] - p.s, T.p[2] + p.d) / 10) * 10)} m ${u > b.u ? 'back ' : ''}to ${b.at}`; } const next = TRIALS.find((q) => (q.u ??= metre(q.gate, place(q.gate).d)) > u - 0.5 && !(q.id in this.S.score)); return next ? `${Math.max(10, Math.round((next.u - u) / 10) * 10)} m to ${next.at}` : this.S.said.has('darwin') ? 'Darwin' : `${Math.max(10, Math.round(((this.banner ??= metre(GOAL, place(END - 60).d)) - u) / 10) * 10)} m to Darwin`; }
  /** The way under the banner in Darwin, for the film at the end, as in climb.js. place(u, v): u metres beyond it along the street, v to the left; beyond(s, d): how far beyond it somebody is, and how far to the left. */
  get goal() { return this.street ||= { place: (u, v = 0) => { const s = GOAL + u, [c, [ts, td]] = street(this.world, s); return { x: s - td * v, z: -(c + ts * v) }; }, beyond: (s, d) => { const [c, [ts]] = street(this.world, s); return [s - GOAL, (d - c) * ts]; } }; }
  helm(y, x, dt) { this.crossing.helm(y, x, dt); }
  key(code) { return this.crossing.key(code) || TRIALS.some((q) => q.key?.(this, code)); }
  offer() { return this.crossing.offer() || TRIALS.reduce((a, q) => a || q.offer?.(this) || null, null); }
  eye(cam, look, dt) { return this.crossing.eye(cam, look, dt); } faces(h, dt) { return this.crossing.faces(h, dt); } folk(cam, dt, how) { this.crossing.model.folk(cam, dt, how); }
  /** What there is to do on foot; what [Q] finds where no tree is; and when that comes out of the ground. */
  actions() { return [...this.spare.actions(), ...this.night.actions(), ...(this.run?.q.actions?.(this) || [])]; }
  /** What comes next for somebody on foot, where there is nothing to do right here. */
  tip() { return this.run?.q.tip?.(this) || this.night.tip(); }
  /** [B]: whether the trial does something of its own with the ladders. */
  ladders() { return SPLIT.ladders(this); }
  anchor() { const q = this.spare.target; return (q && this.spare.far(q.x, q.z) < this.line ? q : null) || (this.run ? this.run.q.mate?.(this) : SAND.mate(this)) || null; }      // the buried wheel, as long as the cable reaches it; or whoever else holds it there
  torn(q) { return q.wheel ? this.spare.torn() : false; }
  fetched() { this.crossing.fetched(); this.was = undefined; this.run?.q.fetched?.(this, this.run); }
  /** [R] in a trial that has a place of its own to begin again at: { text, go: where that is }, as in trials.js. Nothing: the crew does what it always does. */
  rescue() { const r = this.run, q = this.again; return this.crossing.raised() || (r && r.q.rescue?.(this, r)) || (!r && q && { text: 'Back to the flags. Try it again.', go: () => this.before(q) }) || null; }
  /** Where the crew sets her down for a trial. */
  before(q) { return place(Math.max(FROM, metre(q.lift ?? q.gate - 20, 0))); }
  label() {}
  // ---------- flags, boards, the list in the pause page ----------
  build() { const st = this.stand; for (const q of TRIALS) { st.paint('n' + q.n, 512, 256, sign(q.n, q.name)); const u = q.u = metre(q.gate, 0), p = place(u); for (const e of [1, -1]) { const f = place(u, e * 3.3); st.flag(f.s, f.d, { h: 2.2, yaw: p.yaw + PI / 2 * e, size: 1.1, tone: 0, of: q.id }); } const b = place(u - 1.4, q.board ?? 4.4); st.board('n' + q.n, b.s, b.d, { yaw: p.yaw - PI / 2 - 0.35 * Math.sign(q.board ?? 4.4), size: 0.92, of: q.id }); q.build?.(this); } }
  page() {
    const css = document.createElement('style'); css.textContent = `#pause .climb .hint { grid-column: 1 / -1; font-size: .88rem; opacity: .8; margin-top: .1rem; }
`; document.head.append(css);
    this.table = document.createElement('div'); this.table.className = 'climb list'; document.getElementById('pause').append(this.table); this.mark();
  }
  mark() { if (this.table) list(this.table, this.rows(), { more: this.besides.slice(0, 1), hint: 'Click one, and the crew takes you there.', keep: (e) => e.classList.contains('maps') }); }
  /** To the place where a trial begins, at the hour at which the road would bring her there. What the last one has left behind, a slip of paper or a night, goes. */
  lift(q, set = this.set) { const { S } = this, p = this.before(q); if (q.later && set === this.set) { for (const k of TRIALS) if (k !== q) k.reset?.(this); this.run = this.due = null; S.task = null; this.later = this.again = null; this.wait = 0; S.said.delete('b' + q.id); S.said.add('enough'); return this.begin(q); }      // later: there the day before has to come first, behind the same black screen
    this.run = this.due = null; S.task = null; this.later = null; this.wait = 0; S.briefT = 0; S.said.delete('b' + q.id); this.again = null; set(p, () => { const night = this.holds; for (const k of TRIALS) k.reset?.(this); this.holds = false; this.night.byHand = false; this.crossing.fetched(); if (HOURS[q.id] && (S.flow || night)) S.hour = HOURS[q.id]; if (q.soft && !this.truck.track) this.truck.let = 1; }); this.u = this.was = metre(p.s, p.d); }
  /** What to do with the hook in one's hands, and what your co-driver says when all of the cable is out. */
  hint() { const q = this.spare.at === 'buried' || (this.run && this.run.q !== SAND) ? null : SAND.mate(this), f = this.foot; return q ? `Take the hook ${q.pin ? 'to the anchor of the support crew' : 'up to their truck'}, ${Math.round(Math.hypot(f.x - q.x, f.z - q.z))} m` : this.spare.hint(); }
  pull() { return this.crossing.hung > 3 ? '' : this.spare.pull(); }
  short() { return this.spare.hint() ? 'That is all of the cable. Nothing holds it here: hook on to the buried wheel, or to the truck that stands up here.' : null; }
  /** What the way has brought: a row for each trial, what they come to, and what there is to say about it. */
  sheet() {
    const rows = this.rows(), more = this.besides, own = rows.reduce((a, q) => a + (q.p || 0), 0), sum = own + this.plus, open = this.left().length; this.shown = open ? 1 : 2; this.wait = 0; this.paged = false; if (sum > this.best) this.store(BEST, sum);
    return { place: this.truck.p[0] > 1600 ? 'Darwin' : 'Between Cooktown and Darwin', rows: rows.map((q) => ({ ...q, go: () => { q.go(); this.paged = true; } })), more, sum, of: 100 * TRIALS.length + 100, best: this.had, open, tale: this.S.said.has('darwin') ? 'Two thousand miles, and not one of them straight.' : '', verdict: open > 2 ? 'You are there, and some of the way was on the back of the support truck.' : own >= 880 ? 'Good enough to win. In 1986 France did, one point after the other.' : own >= 720 ? 'A strong run. In 1986 the prize for team spirit stayed in the country: the Australians took it.' : 'You brought her in. In 1986 fourteen countries did, and nobody asked which of them had the cleanest boots.' };
  }
}
