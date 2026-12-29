/* What a trial is worth, and what it was that cost the points. Every place that takes something off a running trial goes through fine() and says for what in two or three words; nobody is told while it happens (docs/DESIGN.md, rule 3), but the slip at the end can say it (slip.js). A trial may keep other sums than these: points(task) in main.js asks the trial first.
 *   fine(S.task, 10, 'one pole', 'poles')     // ten points off. Three of them are 'three poles' afterwards
 *   why(S.task, points)                       // 'Three poles 30, the clock 4: 0:28 is good.' */
import { clamp } from './world.js';
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], up = (t) => t[0].toUpperCase() + t.slice(1);
/** task: S.task, or null when none runs. one: what it was, many: the same as a plural, if it can happen more than once. */
export function fine(task, n, one, many) { if (!task || !(n > 0)) return; task.pen += n; const f = ((task.fines ||= {})[one] ||= { one, many, n: 0, sum: 0 }); f.n++; f.sum += n; }
export const clock = (t, fine_ = false) => { const s = fine_ ? Math.floor(t * 10) / 10 : Math.floor(t); return `${Math.floor(s / 60)}:${fine_ ? (s % 60).toFixed(1).padStart(4, '0') : String(s % 60).padStart(2, '0')}`; };
/** What it comes to by the usual sums: full points up to par, half of them gone at twice that time, less the fines, and never under 10. */
export const usual = (t) => clamp(100 - Math.max(0, t.t - t.stage.par) / t.stage.par * 50 - t.pen, 10, 100);
/** The time that brings full points, s, or 0 where no clock counts: par, or where that would not be enough the time of the star. */
export function goal(task, points) { const q = task.stage; if (q.clock === false || !(q.par > 1)) return 0; const L = [q.par, q.star].filter((s) => s > 0).map((s) => [points({ ...task, t: s, sum: undefined }), s]).sort((a, b) => b[0] - a[0] || b[1] - a[1]); return L[0][1]; }
/** What the clock alone has cost. A trial that adds up its points in a way of its own says so itself (task.late). */
export function late(task, points) { if (task.late !== undefined) return task.late; const s = goal(task, points); return s && task.sum === undefined ? Math.max(0, Math.round(points({ ...task, t: s })) - Math.round(points(task))) : 0; }
/** One short line about what was dearest: at most two things, and if the clock is one of them it comes last, with the time that would have been good. told: the trial has said the rest itself, so only the clock is left to speak of. */
export function why(task, points, told = false) {
  const c = late(task, points), good = `${clock(goal(task, points))} is good`; if (told) return [task.fines?.['the crew'] && `The crew took ${task.fines['the crew'].sum}.`, c > (task.stage.star ? 0 : 4) && `The clock took ${c}: ${good}.`].filter(Boolean).join(' '); if (Math.round(points(task)) >= 100) return 'Clean.';
  const L = Object.values(task.fines || {}).map((f) => [f.n > 1 && f.many ? `${COUNT[f.n] || f.n} ${f.many}` : f.one, Math.round(f.sum)]).concat([['the clock', c]]).filter((f) => f[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).sort((a, b) => (a[0] === 'the clock') - (b[0] === 'the clock')); if (!L.length) return '';
  if (L.some((f) => f[1] >= 1e3)) return 'The crew took her across.'; const end = L.at(-1)[0] === 'the clock' ? `: ${good}.` : '.'; return up(L.length > 1 ? L.map((f) => f.join(' ')).join(', ') : `${L[0][0]} took ${L[0][1]}`) + end;
}
/** What stands on the slip below the points, one or two short sentences: what the trial itself tells of it (tale), what was dearest, or how far off the star was. */
export function verdict(task, points, star, tale = '') {
  const p = points(task), q = task.stage, text = tale.trim().replace(/\.$/, ''), L = text ? [up(text) + '.'] : [];
  if (p < 100) L.push(why(task, points, !!text)); else if (!star && q.star) L.push(`The star is at ${clock(q.star, q.star % 1 > 0)}.`); else if (!text) L.push('Clean.'); return L.filter(Boolean).join(' ');
}
