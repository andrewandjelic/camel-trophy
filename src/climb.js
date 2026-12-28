/* What there is to do on the Abra del Acay, April 1994: six trials along the road up, one after the other or in any order, and five on the way down the other side (downhill.js), a hundred points each. After what happened there (design-1994/RECON.md, section 6 and 8): engines out of breath, an edge that had slipped away, a hairpin over nothing, snow in the shade, and at the top four mountains and a camera.
 * main.js keeps time and points as everywhere (S.task, S.score); where each of them begins and what costs points is in here. They are measured in metres of the road (andes.js), the drop is on the left on the way up to the hairpin and on the right after it.
 *   const climb = new Climb({ S, world, truck, foot, cam, stand, say, chat, brief, done, noise, album, store }); climb.update(dt); climb.label(cam) */
import * as THREE from 'three'; import { place, reach, drop, APEX, PASS, SLIDE, ICE, SHORT, END, GOAL, FROM, metre } from './andes.js'; import { sign, part, rod } from './standing.js'; import { LOWER, GATES, POSTS, LINE, Ice, Train, hand } from './downhill.js'; import { LIP, mid } from './descent.js'; import { fine as takes } from './points.js'; import { list, YEARS } from './pages.js'; import { both } from './eye.js'; import { Ned94, LAMPS, PUSH } from './ned94.js'; import { Chain94, CHAIN } from './chain94.js'; import { Leap94, SEA, shore } from './leap94.js';
const BEST = 'ct-best-94-2', V = new THREE.Vector3(), RAD = Math.PI / 180;
const Q = new THREE.Quaternion(), LEAD = 44, FAR = 70, READ = 8, REST = 3.5;      // m before its flags at which a card comes up: LEAD at the least (a trial may have a lead of its own), and for somebody who comes fast as far as he rolls in READ seconds, but no more than FAR. REST: s between the end of one trial and the clock of the next, however fast one goes on
const AGAIN = new Set(['chain', 'bowl', 'zigzag', 'salt', 'sea']), ONCE = 9;      // those one likes to do once more at once: for so many seconds after them [R] takes her back before their flags
const ALONE = 19, CREEPS = 0.97, BITES = 1.1;      // the anchor on the winch slope: at which metre of that course it begins to move, how hard it still holds then (of what pulls at it: so it goes on creeping, slowly), and for how long nobody may pull until it has bitten again, s
export const TRIALS = [
  LAMPS,
  { id: 'edge', name: 'The broken edge', from: SLIDE[0] - 10, to: SLIDE[1] + 10, par: 20, slow: 10, lead: 52, brief: 'The left half of the road has slipped away, where the striped stakes are. Keep right, close to the slope, and creep past: 10 km/h at most. [+] holds a crawl.', word: () => 'Past it. Now mind the mirror: that is rock.' },
  { id: 'short', ready: (C) => C.lead.mode !== 'leads', name: 'Up on the winch', line: [[SHORT.s, 0.9], [SHORT.s, -31]], top: -28.1, foot: SHORT.low, par: 100, lead: 62, brief: 'Two ways up: on by the road to the hairpin, or right, between the flags, and straight up. Low range ([L]), diff lock ([K]), and drive until she digs in. The winch does the rest.', tank: 'Two ways up: on by the road to the hairpin, or right, between the flags, and straight up through loose rock. Slowly, and straight.', word: (t) => (t.hook ? 'Up she is! [Q] takes the hook off, then on to the right.' : 'Up she is, and all by herself.') },
  CHAIN,
  { id: 'bend', ready: (C) => !C.chain.busy && C.chain.clear !== false, name: 'The hairpin', from: APEX - 20, to: APEX + 20, par: 14, back: true, lead: 36, brief: 'Tight, to the right, and straight ahead there is nothing but air. Stay out on the left, turn late, then all the way. Round in one go pays best.', word: (t) => (t.pen ? 'We are round. That will do.' : 'Round in one go. I had my eyes shut.') },
  PUSH,
  { id: 'peaks', name: 'Four mountains', at: PASS, par: 1, brief: 'The pass, 4,895 metres. Stop, get out with [E], and take four pictures: Nevado de Acay, San Miguel, Quewar and Tuzgle. Look at each until the camera clicks.' },
  ...LOWER,
  SEA,
].filter(Boolean);      // whatever is null is not built yet, or switched off (COAST in leap94.js). ready(C): false, and neither its card nor its clock comes for now. behind: so many metres before its flags the crew sets her down
TRIALS.forEach((q, i) => { q.n = i + 1; });
const LAST = TRIALS.at(-1).id;      // whoever has done that one has come to the end of the road
Object.assign(YEARS.find((y) => y.id === 'andes'), { n: TRIALS.length, of: 100 * TRIALS.length });      // what the first page of every chapter says about this one: as many as there are
/** The mountains one sees from the pass: which way, on the compass, how high they are and how far off, m. */
export const PEAKS = [['Nevado de Acay', 75, 5716, 8400], ['San Miguel', 137, 5705, 15800], ['Quewar', 286, 6130, 52000], ['Tuzgle', 330.5, 5486, 49400]].map(([name, b, h, far]) => ({ name, a: (b - 230) * RAD, h, far }));      // a: seen from above, from +x to +z. x points to 230 degrees

/** The anchor that stands above the winch slope, by a red and white post: [metre of the strip, m to its left]. In firm ground, and within reach of the cable from everywhere on that slope; a little to the right, so that she comes up with her nose where the road goes on. */
const IRON = [SHORT.s - 4, -40.5];
/** Metres of the road at which the cleft begins, the railway, the salt, and where the second crossing is. */
const GOALS = [metre(856, 4), metre(562, 57), END - 60, metre(118, 62)];

/** The way under the last banner. place(u, v): u metres beyond it, v to the left; beyond(s, d): how far beyond it somebody is, and how far to the left. At the end of the road it is the way of the lap on the salt, which the road joins at eleven degrees. */
export const goal = () => { const g = place(GOAL), yaw = GOAL === END ? 0 : g.yaw, c = Math.cos(yaw), n = Math.sin(yaw); return { yaw, place: (u, v = 0) => ({ x: g.s + c * u - n * v, z: -(g.d + n * u + c * v) }), beyond: (s, d) => { const a = s - g.s, b = d - g.d; return [a * c + b * n, b * c - a * n]; } }; };

export class Climb {
  constructor(o) { Object.assign(this, o); this.goal = shore || goal(); this.list = TRIALS; this.shot = new Set(); this.ice = new Ice(this); this.train = new Train(this); this.lead = new Ned94(this); this.chain = new Chain94(this); this.leap = new Leap94(this); this.parts = [this.leap, this.lead, this.chain]; this.build(); this.page(); this.reset(); }
  /** The best climb ever driven in this browser. */
  get best() { return +this.store(BEST) || 0; }
  reset() { this.holds = false; for (const q of this.parts) q.reset(); this.run = null; this.u = 14; this.was = 14; this.v = 0; this.near = 0; this.shot.clear(); this.due = null; this.rests = 0; this.show = null; this.warned = false; this.more = null; this.hold = 0; this.top = false; this.said = false; this.last = 9; this.s = undefined; this.ice.reset(); this.train.reset(); this.had = this.best; this.shown = this.wait = 0; this.mark(); }
  /** Where the summit stands in the world of the game: as far off as it is drawn (puna.js, peaks). */
  summit(q, eye) { const r = 5200; return V.set(eye.x + r * Math.cos(q.a), eye.y + r * Math.tan((q.h - 4957 - q.far * q.far / 12742000 * 0.87) / q.far), eye.z + r * Math.sin(q.a)); }

  /** Every step of the physics. */
  tick(h) { this.train.tick(); if (this.leap.on) return this.leap.tick(h); for (const q of this.parts) q.tick(h); if (this.S.mode === 'drive') hand(this.truck); }
  /** Once a picture, also while the screen is black and after the last banner: whatever has a part to play besides her (ned94.js, chain94.js, leap94.js). */
  moves(dt) { if (this.leap.on) this.leap.step(dt); else for (const q of this.parts) q.step(dt); }      // at the coast there is nothing left for the others to do
  /** The day begins, behind a black screen: the storm, and the Dutch with their engine dead before her bumper. */
  dawn() { this.storm.begin(); this.belong(this.u); }
  belong(u) { this.leap.at(u); if (!this.leap.on) for (const q of [this.lead, this.chain]) q.at(u); }
  /** The first page: she stands just below the pass, the storm has gone, and the Dutch are up there already. */
  porch(u) { this.storm.porch(); this.lead.at(u); }
  /** She has been set down at metre u of the road, behind a black screen: everything is there as it would be if she had come by the road. */
  at(u) { this.leap.at(u); this.storm.at(u); this.belong(u); }
  /** Whether one of them has swallowed that key, and what they have to offer in the middle of the screen: [[key, text], ...] or null. Whoever comes first in the list goes first. */
  key(code) { return this.S.mode === 'drive' && this.parts.some((q) => q.key?.(code)); }
  offer() { for (const q of this.parts) { const L = q.offer?.(); if (L?.length) return L; } return this.more ? [['R', 'Hold: once more']] : null; }
  /** After [R], or wherever else the crew has set her down: the Dutch truck and the rest belong somewhere else now. */
  fetched() { const q = this.world.on(this.truck.p[0], -this.truck.p[2], 30); if (q) { this.u = this.was = q.u; this.v = q.v; } this.belong(this.u); }
  /** Once more: for some seconds after the slip of a trial that is worth it (once), and at the coast at any time, [R] needs hardly to be held, and nothing is said. */
  get quick() { return !!this.more || this.leap.on; }
  /** Whether that trial may come up at all just now. */
  may(p) { return this.chain.busy ? p.id === 'chain' : !p.ready || !!p.ready(this); }
  /** Every step of the game while one drives or walks. */
  update(dt) {
    const { S, truck: T } = this, s = T.p[0], d = -T.p[2], q = this.world.on(s, d, 12); this.was = this.u; if (S.task) S.task.t += dt; if (q) { this.u = q.u; this.v = q.v; this.near = Math.abs(q.v); } else this.near = 99; const u = this.u, drive = S.mode === 'drive'; if (drive || S.mode === 'foot') { this.train.step(dt); if (drive) this.ice.step(T, dt); } this.storm.step(dt, u, drive, T.speed); this.rests -= dt; if (this.leap.on) this.leap.begins(); if (this.more && ((this.more.t -= dt) < 0 || this.run)) this.more = null;
    if (this.show && drive) { const p = this.show; this.show = null; if (!S.said.has('b' + p.id)) { S.said.add('b' + p.id); this.brief(p); } }      // the crew has set her down before it: then its card is there at once
    if (!this.run) for (const p of TRIALS) if (this.comes(p, u, s, q)) { S.said.add('b' + p.id); this.brief(p); break; }
    if (!this.run && q && drive) for (const p of TRIALS) if (p.from && !p.sill && T.speed > 0.2 && this.was <= p.from && u > p.from && u < p.from + 3 && this.may(p) && this.starts(p)) break;
    if (!this.run && drive) for (const p of TRIALS) if (p.sill && (this.s ?? s) > p.sill && s <= p.sill && this.s - s < 3 && Math.abs(d) < 70 && this.starts(p)) break; this.s = s;      // sill: those can be begun anywhere across the slope
    if (!this.run && drive) for (const p of TRIALS) if (p.line) { const [m, side] = this.along(p, s, d), w = this.last ?? 9; this.last = m; if (w <= 0 && m > 0 && m < 3 && Math.abs(side) < SHORT.wide + 0.5 && this.may(p)) this.starts(p); }
    if (this.due && !this.run && drive && this.rests <= 0) { const p = this.due; this.due = null; if (p.sill ? s < p.sill + 1 && s > p.sill - 60 : q && u > p.from - 1 && u < p.from + 30) this.begin(p); }
    if (this.run?.q.pays) this.pays(dt, this.run); else if (this.run?.q.line) this.climbs(dt, this.run, s, d); else if (this.run) this.rules(dt, this.run, q); if (drive && q) this.warns(u, q.v, T);
    if (q && !this.top && Math.abs(u - PASS) < 9) { this.top = true; if (!this.run) this.say('Abra del Acay, 4,895 metres above the sea. You have made it up. Stop, and look round.', 6); }
    this.photo(dt); if (this.wait > 0 && !this.run && !this.album.left && !S.job && !S.own && (this.wait -= dt) <= 0) this.arrive();
  }
  /** Whether the card of a trial comes up now: before its flags, so early that one can read it (LEAD), and again for whoever has gone back from it. After the leap in the bowl she is anywhere on the slope: there the metre of the strip counts and not that of the road. */
  comes(p, u, s, q) {
    const { S, truck: T } = this, b = 'b' + p.id; if (p.id in S.score || !this.may(p)) return false; const first = p.at ?? p.foot ?? p.from, a = first - (p.at ? 36 : Math.max(p.lead ?? LEAD, p.id === 'bend' ? 0 : Math.min(FAR, READ * T.speed))); if (S.said.has(b)) { if (!q || !(u < a - 6 || (this.again === p && u < first))) return false; S.said.delete(b); if (this.again === p) this.again = null; }
    if (S.mode !== 'drive') return false; if (p.sill && this.near > 5) return s < p.sill + 24 && s > p.sill - 60 && T.R[2] < 0.3; const yaw = q && place(u).yaw; return !!q && u > a && u < (p.at ? p.at + 30 : first + 2) && this.near < 5 && T.R[2] * Math.cos(yaw) - T.R[8] * Math.sin(yaw) > 0.3;
  }
  /** She has crossed the flags. Right behind another trial its clock waits a moment: nobody looks at a clock while he is glad that he has landed. */
  starts(p) { if (this.rests > 0) { this.due = p; return false; } this.begin(p); return true; }
  /** What your co-driver calls out before it is too late, by where she really is: before the broken edge. */
  warns(u, v, T) {
    const at = SLIDE[0] - 16, on = this.run?.q.id; if (this.chain.busy) return; if (u < at - 6 || u > ICE[1] + 4 || T.speed < 0.3) { this.warned = 0; return; } if (this.warned < 1 && u > at && u < SLIDE[0] - 6) { this.warned = 1; this.call('Keep right! Close to the slope!', 2.2); } else if (on === 'edge' && this.warned < 2 && u > SLIDE[0] - 5 && u < SLIDE[0] + 3 && v > -0.3) { this.warned = 2; this.call('Further right!', 1.8); }
  }
  begin(q) { const { S } = this; this.run = { q, calm: 0, off: 0, back: 0, over: 0 }; this.again = this.due = null; S.task = { stage: q, t: 0, pen: 0 }; this.stand.again(q.id); if (q.line && this.iron) this.stand.plant(this.iron); this.more = null; if (!S.said.has('b' + q.id)) { S.said.add('b' + q.id); this.brief(q); } if (!q.hush) this.call('Go!', 1.6); q.begin?.(this, this.run); }      // whoever has come flying over the road without seeing the card gets it now
  /** One of those that pay (downhill.js). Whoever goes back up out of it has broken off, and may try again. */
  pays(dt, r) { const what = r.q.step(this, r, dt); if (what === 'over') return this.over(r.q); if (what !== 'off') return; this.again = r.q; this.run = null; this.S.task = null; this.say('The clock is stopped. It starts again when you cross the flags.', 4); }
  /** How far up a line that runs across the land, and how far to its left. */
  along(p, s, d) { const [[a, b], [c, e]] = p.line, l = Math.hypot(c - a, e - b), x = (c - a) / l, y = (e - b) / l; return [(s - a) * x + (d - b) * y, (d - b) * x - (s - a) * y, l]; }
  climbs(dt, r, s, d) {
    const { S, truck: T } = this, [m, side, l] = this.along(r.q, s, d), L = T.lineSet && !T.lineSet.own ? T.lineSet : null; this.last = m; if (m > l && Math.abs(side) < 8) { S.wind.run = 0; S.wind.off = true; S.task.hook = !!L; return this.over(r.q); }      // up on the road: the winch stops by itself
    if (m < -9 || Math.abs(side) > 10) { this.again = r.q; this.run = null; S.task = null; return this.say('That is off the course. The clock is stopped: begin again at the yellow flags.', 4.5); }
    r.digs = m > 7 && T.gear > 0 && T.input.throttle > 0.3 && Math.abs(T.speed) < 0.25 && !L && !S.job ? (r.digs || 0) + dt : 0; if (r.digs > 0.9 && !r.told) { r.told = true; this.say(T.track ? 'Even the tracks only dig here. Back, and try it straighter.' : 'That is as far as wheels go. [Q]: there is an anchor up there, by the red and white post.', 6); } if (L?.target.hold) this.anchored(dt, r, m, L.target);
  }
  /** Where [Q] finds something to hook on to on the winch slope: the anchor above it, from everywhere on it and with her nose uphill. No tree grows here, and he need not carry one up and hammer it in. */
  anchor() { const { truck: T, iron: I } = this, s = T.p[0], d = -T.p[2]; if (!I || I.down || Math.abs(s - SHORT.s) > 7 || d > 1.5 || d < -26 || T.R[8] < 0.5) return null; return { x: I.p[0], z: I.p[2], r: 0.07, grip: 0.24, anchor: 1, set: 1, from: T.fairlead(), hold: 46000 }; }
  /** Two thirds of the way up the anchor begins to come: a jerk, dust, the post leans over, and as long as the winch pulls it creeps on. Whoever stops winding for a second has it back; whoever does not sees it come out (give, in main.js), and the cable has to go up once more. */
  anchored(dt, r, m, A) {
    const { S, truck: T, iron: I } = this, pull = T.winch.power > 0; if (!r.slips && pull && m > ALONE) { r.slips = 1; r.calm = r.dust = 0; const f = T.fairlead(), l = Math.hypot(f[0] - A.x, f[2] - A.z); A.x += (f[0] - A.x) / l * 0.25; A.z += (f[2] - A.z) / l * 0.25; A.give = (A.give || 0) + 0.25; this.call('Stop winding! The anchor is moving!', 3); this.noise('dig', 1, [A.x, A.y, A.z]); this.noise('clank', 0.9, [A.x, A.y, A.z]); }
    if (r.slips === 1) { const w = S.wind; w.t = 0; if (w.run > 0 && w.hand > 0) w.run = 0; S.wish = both(this.look ||= {}, T, Math.atan2(T.R[2], T.R[8]), [A.x, A.y, A.z], { beside: 0.30, up: 0.02, far: 1.2, share: 0.55, secs: 0.8 }); if (pull) { A.hold = CREEPS * Math.max(4000, T.winch.tension); r.calm = 0; if ((r.dust -= dt) < 0) { r.dust = 0.25; this.stand.puff(A.x, A.y - 0.15, A.z, 1); this.noise('dig', 0.5, [A.x, A.y, A.z]); } } else { A.hold = 46000; if ((r.calm += dt) > BITES) { r.slips = 2; this.say('It has bitten again. Gently on.', 3); } } }      // the wind switch: whoever holds [T] down and lets go now stops it by that, though it would run on by itself otherwise
    if (I && A.was && r.gave !== A.give) { r.gave = A.give; const x = A.x - A.was[0], z = A.z - A.was[1], g = Math.min(1, (A.give || 0) / 0.9); I.p[0] = I.x + x; I.p[2] = I.z + z; I.p[1] = this.world.height(I.p[0], I.p[2]); I.q.copy(I.q0).premultiply(Q.setFromAxisAngle(V.set(z, 0, -x).normalize(), 0.45 * g)); this.stand.write(I); }
  }
  /** One of them has been driven. The best counts. */
  over(p) {
    const { S } = this, best = S.score[p.id] || 0; this.run = null; this.rests = REST; this.done({ tale: p.tells?.(S.task), word: p.word?.(S.task), after: p.after || 0, next: (due) => this.onward(p, due) }); if (best > S.score[p.id]) S.score[p.id] = best; this.sum(p.id); this.mark(); if (AGAIN.has(p.id)) this.more = { q: p, t: ONCE }; this.due = TRIALS.find((k) => k.ready && !k.stands && k.from && !(k.id in S.score) && k !== p && this.u > k.from && this.u < k.from + 28) || this.due; if (p === TRIALS.at(-1) && this.wait > 0) { this.wait = 0; this.noise(S.star?.[p.id] ? 'star' : 'done', S.star?.[p.id] ? 1 : S.score[p.id] / 100); this.finish(); }      // the last of them ends under the last banner: no slip of paper, but the film and then the page (cross() in main.js). Whoever has seen that already gets his slip
  }
  /** What comes next, said when the slip has been read. Of the two ways up everybody has left one out, and hears which. due: the next card waits already, and says the rest itself. */
  onward(p, due) {
    if (p.id === 'sea') return ''; if (p.id === 'salt' && SEA && !(SEA.id in this.S.score)) { this.leap.points = 3.4; return 'Right, between the two big flags. That way lies the sea.'; }
    const { S } = this, L = TRIALS.filter((k) => !(k.id in S.score) && k !== p), at = (k) => k.at ?? k.foot ?? k.from, on = L.find((k) => at(k) > this.u - 1 && k.id !== 'short'), P = on && place(at(on)), far = P ? Math.round(Math.hypot(P.s - this.truck.p[0], P.d + this.truck.p[2]) / 10) * 10 : 0, left = { short: ['bend', 'The hairpin you have left out.'], bend: ['short', 'The winch slope you have left out.'] }[p.id], out = left && !(left[0] in S.score) ? left[1] : '';      // as the crow flies: whoever has taken the short way is somewhere else than the road thinks
    if (due) return out; const next = on ? `Next: ${on.name}${far > 15 ? `, ${far} m on` : ''}.` : L.length > 4 ? `${L.length} are still open. In the pause menu the crew takes you to any of them.` : L.length ? `Still open: ${L.map((k) => k.name).join(', ')}. In the pause menu the crew takes you there.` : ''; return [on && out, next].filter(Boolean).join(' ');
  }
  /** What takes something off, and where it ends. Nobody is told a fine (docs/DESIGN.md, rule 3): the card says what pays, and the voice only what happens. */
  rules(dt, r, q) {
    const { S, truck: T } = this, p = r.q, u = this.u, fine = (n, text, one, many) => { takes(S.task, n, one, many); this.call(text, 2.6); }; for (const k of ['calm', 'over']) r[k] = (r[k] || 0) - dt;
    if (!q) { if ((r.off += dt) > 2.5) { this.again = p; this.run = null; S.task = null; this.say('That is off the road. The clock is stopped: go back to the yellow flags and try it again.', 5); } return; } r.off = 0;
    if (p.slow && T.speed * 3.6 > p.slow + 1 && r.calm < 0) { r.calm = 1.8; const n = 10 * Math.min(5, Math.ceil((T.speed * 3.6 - p.slow) / 6)); fine(n, 'Gently! The ground shakes loose.', 'too much speed'); }
    if (p.back) { const b = T.gear < 0 && T.speed < -0.15; if (b && !r.back) fine(10, 'Back a little, and once more.', 'backing up'); r.back = b; }
    if (r.over < 0 && this.wheels().some((W) => W.v * drop(W.u) > reach(W.u)[0] + 0.12)) { r.over = 2.2; fine(20, 'A wheel over the edge!', 'a wheel over the edge', 'times a wheel over the edge'); }
    if (u > p.to && this.was <= p.to + 3) this.over(p); else if (u < p.from - 12) { this.again = p; this.run = null; S.task = null; this.say('Back at the flags. The clock starts again when you cross them.', 3.5); }
  }
  /** Where each wheel stands: metre of the road, how far to the left of its middle, and the square of the ground. */
  wheels() { const W = this.world, T = this.truck; return (T.track ? T.track.side.flatMap((q) => q.wheels) : T.wheel).filter((w) => w.contact).map((w) => { const q = W.on(w.c[0], -w.c[2], 9); return { u: q ? q.u : this.u, v: q ? q.v : 0, k: W.cell(w.c[0], -w.c[2]) }; }); }

  // ---------- at the pass ----------
  /** On foot at the top: whoever looks at one of the four for a second takes its picture, the truck in front of it. */
  photo(dt) {
    const { S, foot: f, cam, album } = this, W = this.world, here = S.mode === 'foot' && Math.hypot(f.x - this.sill.x, f.z - this.sill.z) < 34; this.up = here; if (!here || album.left || this.shot.size === 4) { this.hold = 0; return; } cam.getWorldDirection(V); const yaw = Math.atan2(V.z, V.x); let best = null, off = 5 * RAD; for (const p of PEAKS) { const a = Math.abs(Math.atan2(Math.sin(p.a - yaw), Math.cos(p.a - yaw))); if (a < off && !this.shot.has(p.name)) { off = a; best = p; } }
    if (best !== this.eye) { this.eye = best; this.hold = 0; } if (!best || (this.hold += dt) < 0.9) return; this.hold = 0; const T = this.truck, far = Math.hypot(T.p[0] - this.sill.x, T.p[2] - this.sill.z) > 40; const thick = S.day.cloud > 0.45; if (thick || S.day.high < 1) { if (!this.dim) this.say(thick ? 'Nothing but snow to be seen. Wait until it clears.' : 'Too dark for a picture. Wait for the sun.', 4); this.dim = true; return; } this.dim = false;
    this.shot.add(best.name); S.score.peaks = 25 * this.shot.size; this.noise('shutter', 1.7, null, { g: 1 }); album.view(best.a, far ? { x: f.x, z: f.z } : { x: T.p[0], z: T.p[2] }, `${best.name}, ${best.h.toLocaleString('en-US')} m`, (x, z) => W.height(x, z)); const n = 4 - this.shot.size; this.say(n ? `${best.name}. ${n} to go.` : 'All four, on a clear day. That does not happen often up here.', 4.5); if (!n) { const of = TRIALS.find((q) => q.id === 'peaks'); this.done({ of, after: 1.6, tale: 'Four mountains, four pictures', next: (due) => this.onward(of, due) }); } this.sum('peaks'); this.mark();
  }
  /** After every trial: the best sum there has been, and the browser writes the day down. Once she has done the last one of the road, the page comes up on which all of it is added up, five seconds later: first she rolls out, and one reads what the last of them has brought; and once more when the very last of them is done, wherever that is. */
  sum(id) { const { S } = this, all = !this.left().length, n = TRIALS.reduce((a, q) => a + (S.score[q.id] || 0), 0); if (all && n > this.best) this.store(BEST, n); if (all ? this.shown < 2 : LAST in S.score && !this.shown) this.wait = 5; if (!all || this.shown < 2) this.note({ last: id, shot: [...this.shot], shown: this.shown, book: 2 }); }
  /** A day that was kept before there were lamps to follow and a sea: two of its trials are others now, and the end lies further on. book: which list of trials it belongs to (v is taken, by keep.js). */
  older(k) { if (k && !(k.book >= 2)) { for (const id of ['thin', 'ice']) { delete k.score[id]; if (k.star) delete k.star[id]; } k.shown = 0; } return k; }
  /** Those that are still open. The four mountains are done when there are four pictures. */
  left() { return TRIALS.filter((q) => !(q.id in this.S.score) || (q.id === 'peaks' && this.shot.size < 4)); }
  rows() { const { S } = this; return TRIALS.map((q) => ({ n: q.n, name: q.name, p: S.score?.[q.id], star: S.score?.[q.id] === 100, now: this.run?.q === q, go: () => this.lift(q), title: 'The support crew takes you there' })); }
  /** What the way over the mountains has brought, for the page at the end: arrived() in main.js. What was won in 1994 stands in docs/1994.md. */
  sheet() {
    const rows = this.rows(), sum = rows.reduce((a, q) => a + (q.p || 0), 0), each = sum / rows.length, open = this.left().length, s = this.truck.p[0]; this.shown = open ? 1 : 2; this.wait = 0; if (sum > this.best) this.store(BEST, sum);
    return { place: this.leap.on ? 'Hornitos, on the Pacific' : s < 620 ? 'Salar de Arizaro' : this.u < PASS + 90 && this.u > PASS - 60 ? 'Abra del Acay' : 'On the Acay', rows, sum, of: 100 * TRIALS.length, best: this.had, open, tale: [this.leap.flew > 1 ? `${Math.round(this.leap.flew)} metres through the air.` : '', SEA && 'Coldest \u221220 °C (\u22124 °F), warmest 38 °C (100 °F).'].filter(Boolean).join(' '), verdict: open > 2 ? `Over the Andes and down to the ${SEA ? 'sea' : 'salt'}, and some of it on the back of the support truck.` : each >= 87 ? 'Good enough to win. In 1994 Spain did, with 865 points.' : each >= 72 ? 'A strong run. In 1994 the prize for team spirit went to South Africa, and nobody gets that one for being fast.' : 'From the snow to the sea, and she still runs. That is most of the job.' };
  }
  /** A day that was kept goes on: what has been driven, and she stands in front of the next one. set: puts her there. */
  pickup(from, set) { this.shot = new Set(from.shot); this.shown = from.shown === 1 ? 1 : 0; if (from.next) this.lift(from.next, (p) => set(p)); else { set(place(END - 90)); this.u = this.was = END - 90; this.wait = 2; } this.at(this.u); this.mark(); }
  /** Top right while a trial runs: [what counts in it, its clock]. clock: how that is written. */
  task(clock) {
    const t = this.S.task, q = t.stage, r = this.run, c = clock(t.t), own = q.count?.(t, c, this); if (own) return own; if (q.id === 'bowl') return [`${t.gates} of 5 gates${t.leap > 1 ? `, ${t.leap.toFixed(1)} m of air` : ''}`]; if (q.id === 'zigzag') return [`${t.bends} of 5 bends`, c]; if (q.id === 'brook' && t.holes) return [`${t.holes} ${t.holes === 1 ? 'hole' : 'holes'}`, c]; if (q.id === 'salt' && r) return [`${r.next} of 4 gates`, c];
    if (q.id === 'train' && this.train.on && !t.won && !t.lost) { const far = Math.max(0, Math.round((GOALS[3] - this.u) / 10) * 10), gap = Math.round(this.train.gap()); return [`${far} m to the crossing, train ${Math.abs(gap) < 6 ? 'beside you' : `${Math.abs(gap)} m ${gap > 0 ? 'behind' : 'ahead'}`}`]; } return [q.name, c];
  }
  title() { const { S } = this; if (this.leap.on) return 'Hornitos, the Pacific'; const far = (u) => Math.round((u - this.u) / 10) * 10, m = far(PASS), t = S.task, q = this.run?.q.id; if (this.up) return `${this.shot.size} of 4 mountains`; if (q === 'bowl') return `${t.gates} of 5 gates${t.leap > 1 ? `, ${t.leap.toFixed(1)} m of air` : ''}`; if (q === 'zigzag') return `${t.bends} of 5 bends`; if (q === 'train') return this.train.on && !t.won && !t.lost ? `${Math.max(0, far(GOALS[3]))} m to the crossing` : 'The crossing'; if (m > 20) return `${m} m to the pass`; if (m > -60) return 'Abra del Acay, 4,895 m'; const list = [['the cleft', GOALS[0]], ['the railway', GOALS[1]], ['the salt', GOALS[2]]].find(([, u]) => far(u) > 20); return list ? `${far(list[1])} m to ${list[0]}` : 'Salar de Arizaro, 3,460 m'; }
  /** Names over the mountains, for whoever stands at the pass. */
  label(w, h) {
    const on_ = this.up && this.S.mode === 'foot' && !this.album.left && !(this.S.day.cloud > 0.45); this.tags.hidden = !on_; if (!on_) return; const { cam } = this; PEAKS.forEach((p, i) => { const e = this.tag[i], q = this.summit(p, cam.position).project(cam), k = q.z < 1 && Math.abs(q.x) < 1.05; e.hidden = !k; if (!k) return; e.style.transform = `translate(${((q.x + 1) / 2 * w).toFixed(1)}px, ${((1 - q.y) / 2 * h).toFixed(1)}px)`; e.classList.toggle('done', this.shot.has(p.name)); e.classList.toggle('aim', p === this.eye && !this.shot.has(p.name)); });
  }
  page() {
    const css = document.createElement('style'), mk = (t, c, to) => { const e = document.createElement(t); if (c) e.className = c; to.append(e); return e; }; css.textContent = `#pause .climb .hint { grid-column: 1 / -1; font-size: .88rem; opacity: .8; margin-top: .1rem; }
      .peaks { position: fixed; inset: 0; pointer-events: none; overflow: hidden; } .peaks > div { position: absolute; left: 0; top: 0; } .peaks span { position: absolute; left: 0; bottom: 2.9rem; transform: translateX(-50%); white-space: nowrap; font: 600 .98rem/1.25 var(--text); text-align: center; color: #fff8e6; text-shadow: 0 1px 3px rgb(0 0 0 / .75); } .peaks small { display: block; font-weight: 500; font-size: .82rem; opacity: .85; } .peaks i { position: absolute; left: 0; bottom: .45rem; width: 1px; height: 2.2rem; background: rgb(255 248 230 / .8); } .peaks .aim span { color: var(--sand); } .peaks .done { opacity: .5; }
`; document.head.append(css);
    this.tags = mk('div', 'peaks', document.getElementById('hud')); this.tags.hidden = true; this.tag = PEAKS.map((p) => { const e = mk('div', '', this.tags), t = mk('span', '', e); t.append(p.name); mk('small', '', t).textContent = `${p.h.toLocaleString('en-US')} m`; mk('i', '', e); return e; }); this.table = mk('div', 'climb list', document.getElementById('pause')); this.mark();
  }
  /** Flags, boards and stakes on the way down. */
  lower(q) {
    const st = this.stand, of = q.id, flag = (s, d, yaw, tone = 0, h = 2.2, size = 1.1) => st.flag(s, d, { h, yaw, size, tone, of }), pair = (u, tone, w = 3.4) => { for (const e of [1, -1]) { const p = place(u, e * w); flag(p.s, p.d, p.yaw + Math.PI / 2 * e, tone); } }, board = (u, e, w = 4.2) => { const p = place(u - 1.4, e * w); st.board('n' + q.n, p.s, p.d, { yaw: p.yaw - Math.PI / 2 + 0.35 * (e > 0 ? -1 : 1), size: 0.92, of }); };
    if (of === 'bowl') { GATES.forEach(([s, d], i) => { for (const e of [1, -1]) flag(s, d + e * 2.7, e > 0 ? Math.PI / 2 : -Math.PI / 2, i ? 0 : 0); }); board(q.from - 6, 1, 4.6); const c = mid(LIP); for (const e of [-25, 3]) flag(LIP + 1.5, c + e, e > 0 ? Math.PI / 2 : -Math.PI / 2, 1, 2.6); for (let u = PASS + 190; u < metre(1136, 9); u += 13) for (const e of [1, -1]) { const p = place(u + (e > 0 ? 0 : 6.5), e * 3.6); st.pole(p.s, p.d, { h: 1.7, band: [1.1, 1.6], of: 'way' }); } }
    if (of === 'zigzag') { pair(q.from, 0, 3.9); board(q.from, -1, 5); pair(metre(886, 30), 1, 4); } if (of === 'brook') { pair(q.from, 0, 4.2); board(q.from, 1, 5); pair(metre(700, 0), 1, 4.4); }
    q.sets?.(this, { flag, pair, board }); if (of === 'train') { pair(q.from, 0, 3.6); board(q.from, -1, 4.6); } if (of === 'salt') { board(q.from - 8, 1, 6); POSTS.forEach(([s, d, w, turn]) => { for (const e of [1, -1]) flag(turn ? s + e * w : s, turn ? d : d + e * w, turn ? (e > 0 ? 0 : Math.PI) : e * Math.PI / 2, 0, 4.2, 2.2); }); for (let i = 0; i < LINE.n; i += Math.round(LINE.n / 46)) { const w = 7.5; st.pole(LINE.S[i] - LINE.TD[i] * w, LINE.D[i] + LINE.TS[i] * w, { h: 1.2, band: [0.7, 1.15], of: 'lap' }); } }      // the lap goes round to the left: its poles stand inside
  }
  mark() { if (this.table) list(this.table, this.rows(), { hint: 'Click one, and the crew takes you there.', keep: (e) => e.classList.contains('maps') }); }
  /** Somebody has picked one of them in the pause page: the support crew takes him to its flags. The road is two miles long. */
  lift(q, set = this.set) { this.wipe?.(); set(this.before(q, q.behind ?? (q.at ? 22 : 34)), ...(q.over?.(this) || [])); }
  /** She stands so many metres before its flags, nothing runs, and its card comes up as soon as one sees again. */
  before(q, m) { const u = Math.max(FROM, (q.at ?? q.foot ?? q.from) - m); this.run = this.again = this.due = null; this.S.task = null; this.S.said.delete('b' + q.id); this.show = q; this.wait = this.rests = 0; this.warned = 0; this.u = this.was = u; this.s = this.last = undefined; return q.stands ? q.stands(this, m) : place(u); }      // stands: a trial that does not begin on the road says itself where she stands
  /** [R] in one of the trials of the way up, or a fall out of it: the support crew sets her down before its yellow flags, so that the next try counts. On the way down it pulls her out where she is, and the clock runs on. */
  rescue() { const m = this.more; this.more = null; if (this.leap.on) return { text: '', go: () => { this.wipe?.(); this.run = this.again = this.due = this.show = null; this.S.task = null; return this.leap.again(); } }; if (m) return { text: '', go: () => { this.wipe?.(); const p = this.before(m.q, m.q.behind ?? 14); this.show = null; this.S.said.add('b' + m.q.id); return p; } }; const on = this.run?.q, q = on || this.again; return !q || (q.pays && !((q.from ?? 1e9) < PASS)) || (!on && Math.abs(this.u - (q.from ?? q.foot)) > 60) ? null : { text: 'The support crew sets you down before the flags. Once more.', go: () => this.before(q, q.behind ?? 14) }; }

  // ---------- on the ground ----------
  build() {
    const st = this.stand, side = (u, m) => { const p = place(u, m); return [p.s, p.d, p.yaw]; }; for (const q of TRIALS) if (q.from) { st.paint('n' + q.n, 512, 256, sign(q.n, q.name)); if (q.pays) { this.lower(q); continue; }
      for (const [u, tone] of [[q.from, 0], [q.to, 1]]) for (const e of [1, -1]) { const m = e * drop(u) > 0 ? reach(u)[0] + 0.32 : reach(u)[1] + 0.55, [s, d, yaw] = side(u, e * m); st.flag(s, d, { h: 2.2, yaw: yaw + Math.PI / 2 * e, size: 1.1, tone, of: q.id }); }
      { const [s, d, yaw] = side(q.from - 1.2, -drop(q.from) * (reach(q.from)[1] + 1.15)); st.board('n' + q.n, s, d, { yaw: yaw - Math.PI / 2 + 0.35 * drop(q.from), size: 0.92, of: q.id }); } }
    for (const q of TRIALS) if (q.line) { st.paint('n' + q.n, 512, 256, sign(q.n, q.name)); const [[a, b], [c]] = q.line, e = q.top; for (const [s, d, tone] of [[a, b, 0], [c, e, 1]]) for (const k of [-1, 1]) st.flag(s + k * (SHORT.wide - 0.4), d, { h: 2.2, yaw: k > 0 ? 0 : Math.PI, size: 1.1, tone, of: q.id }); st.board('n' + q.n, a - SHORT.wide - 1.1, b - 0.5, { yaw: -0.75, size: 0.92, of: q.id }); }
    // striped stakes along the rim where the road has slipped away: one sees from the bend before it where the road ends
    for (const [u, m] of [[SLIDE[0] - 2.6, 1.72], [SLIDE[0] + 0.4, 0.92], [SLIDE[0] + 3.4, 0.74], [SLIDE[0] + 6.6, 0.74], [SLIDE[0] + 9.6, 0.92], [SLIDE[1] + 2.6, 1.72]]) { const [s, d] = side(u, m); st.pole(s, d, { h: 1.6, band: [0.75, 1.5], wide: 0.034, of: 'edge' }); }
    // and all the way up to the last bend, a little beyond either edge of the road: in the storm one sees the next three or four of them, and whoever keeps between them is safe. None where flags stand, at the rim that has its own, and where the winch slope begins and ends
    for (let i = 0; i < 154; i++) { const e = i % 2 ? -1 : 1, u = 20 + 4 * i, down = e * drop(u) > 0, m = down ? reach(u)[0] + 0.30 : reach(u)[1] + 0.45; if (TRIALS.some((q) => q.to && (Math.abs(u - q.from) < 2.6 || Math.abs(u - q.to) < 2.6)) || Math.abs(u - 34) < 2.5 || (u > SLIDE[0] - 5 && u < SLIDE[1] + 5 && e > 0) || Math.abs(u - (e < 0 ? SHORT.low : SHORT.high)) < (e < 0 ? 6 : down ? 7 : 0)) continue; const [s, d] = side(u, e * m); st.pole(s, d, { h: 1.95, r: [0.034, 0.028], band: [1.15, 1.9], wide: 0.040, of: 'way' }); }
    // the anchor above the winch slope: a plate with three pins, and a red and white post beside it that one sees from below
    { const post = new THREE.BoxGeometry(0.13, 2.1, 0.13), iron = new THREE.BoxGeometry(0.42, 0.03, 0.30), yaw = 0; post.translate(0.42, 1.0, 0); iron.translate(0, 0.02, 0); st.paint('rust', 64, 64, (g, w, h) => { g.fillStyle = '#8a2118'; g.fillRect(0, 0, w, h); }); this.iron = st.put('post', IRON[0], IRON[1], [part(post, 'metre'), part(iron, 'rust'), ...[-0.14, 0, 0.14].flatMap((x) => rod(0.34, 0.016, 0.016, 'rear', { x, z: -0.03, foot: 0.1 }))], { yaw, h: 2.1, feet: [0.42], most: 7, give: 0.15, lean: 0, of: 'anchor' }); }
    // the line of the lap on the salt: a pair of chequered flags on either side of it; and the banner, if the road ends there (else it hangs before the sea: flags() in leap94.js)
    { const G = goal(), [l, r] = [6.2, -6.2].map((v) => G.place(0, v)); if (!shore) st.banner('YOU MADE IT', [l.x, l.z], [r.x, r.z]); for (const e of [1, -1]) for (const [u, v] of [[-5, 7.4], [5, 7.4]]) { const p = G.place(u, e * v); st.flag(p.x, -p.z, { h: 4.2, yaw: G.yaw + (e > 0 ? Math.PI / 2 : -Math.PI / 2), size: 2.2, tone: 1, of: 'goal' }); } }
    // the signs of 1994: a white one on a post, and a black one that leans at its foot
    const text = (rows, back, ink) => (g, w, h) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, z] of rows) { g.font = `700 ${z}px "DIN Condensed","Arial Narrow",Arial,sans-serif`; g.fillText(t, w / 2, h * y, w - 60); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 3 ? '120,92,66' : '40,34,30'},${0.04 + 0.10 * ((i * 0.618) % 1)})`; const r = 2 + 16 * ((i * 0.377) % 1) ** 3; g.beginPath(); g.ellipse(w * ((i * 0.7548) % 1), h * ((i * 0.5698) % 1), r, r * 0.8, 0, 0, 7); g.fill(); } };
    st.paint('altura', 320, 500, text([['ALTURA', 0.16, 78], ['4895 M', 0.34, 88], ['SOBRE', 0.52, 70], ['NIVEL DEL', 0.68, 66], ['MAR', 0.84, 74]], '#eceae2', '#1c1c1c')); st.paint('abra', 480, 290, text([['ABRA', 0.30, 96], ['EL ACAY', 0.68, 96]], '#1d1d1e', '#e9e6dc')); st.paint('rear', 64, 64, (g, w, h) => { g.fillStyle = '#8b8a85'; g.fillRect(0, 0, w, h); });
    const plate = (w, h, y, z, tilt, cell) => { const a = new THREE.PlaneGeometry(w, h), b = new THREE.PlaneGeometry(w, h); b.rotateY(Math.PI); for (const g of [a, b]) { if (tilt) g.rotateX(-tilt); g.translate(0, y, z); } return [part(a, cell), part(b, 'rear')]; }; { const [s, d, yaw] = side(PASS - 3, -drop(PASS) * 3.7); st.put('board', s, d, [...plate(0.49, 0.77, 1.62, 0.045, 0, 'altura'), ...rod(2.0, 0.034, 0.032, 'stake', { foot: 0.4 })], { yaw: yaw - Math.PI / 2 - 0.55, h: 2.0, feet: [0], r: 0.4, flat: true, most: 7, give: 0.15, lean: 0.03 }); const [s2, d2] = side(PASS - 3.55, -drop(PASS) * 3.62); st.put('board', s2, d2, plate(0.75, 0.45, 0.24, 0.10, 0.42, 'abra'), { yaw: yaw - Math.PI / 2 - 0.5, h: 0.45, feet: [-0.3, 0, 0.3], r: 0.4, flat: true, most: 9, give: 0.5, lean: 0 }); }
    // where the road comes from: a bar on two drums, for one has just come from there
    for (const [k, u, big, small] of [['below', 3, 'LA POMA', '46 km']]) { st.paint(k, 512, 256, sign(big, small)); const p = place(u), c = Math.cos(p.yaw), n = Math.sin(p.yaw), at = (e, f = 0) => [p.s - n * e + c * f, p.d + c * e + n * f], L = [-2.05, 2.05].map((e) => st.drum(...at(e), { of: k })); st.bar(p.s, p.d, L, { l: 4.9, of: k }); const e = -drop(u) * 2.9; st.board(k, ...at(e, 0.3), { yaw: p.yaw + Math.PI / 2, size: 1.1, of: k }); }
    const p = place(PASS); this.sill = { x: p.s, z: -p.d };
  }
}
