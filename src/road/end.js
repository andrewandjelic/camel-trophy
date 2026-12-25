/* The end of the day in Bujumbura: the points of all fourteen trials, where they would have put her among the crews of 1991, and the three prizes there were that year. Countries only, and no points for them: nobody knows those any more. */
import { clamp } from '../world.js';
/** The seventeen crews in the order they came in. The car one drives is the sixth. */
export const CREWS = ['Turkey', 'Switzerland', 'Belgium', 'Greece', 'United Kingdom', 'United States', 'Italy', 'Canary Islands', 'Austria', 'France', 'Yugoslavia', 'Spain', 'Poland', 'Germany', 'Soviet Union', 'Netherlands', 'Japan'], OURS = 5;
const FIRST = 1300, STEP = 45, STARS = 8;      // so many points are first place, so many fewer one place further down, and so many stars win the special tasks (all ASSUMED)
/** Which place so many points are worth. */
export const place = (sum) => clamp(1 + Math.ceil((FIRST - sum) / STEP), 1, CREWS.length);
/** all: [{ n, name, todo, points (or undefined), star }], condition: 0 to 100, spirit: the Dutch are up, there are four pictures and nobody had to call the crew. Returns { rows: [[text, value, class]], sum, place, crews: [[place, country, is it ours]], prizes, verdict }. */
export function sheet({ all, condition, spirit }) {
  const made = all.filter((q) => !q.todo), got = made.reduce((a, q) => a + (q.points || 0), 0), stars = made.filter((q) => q.star).length, rows = all.map((q) => { const p = q.todo ? Math.round(got / made.length) : q.points; return [`${q.n}  ${q.name}${q.star ? ' ★' : ''}`, p ?? 'not driven', q.todo ? 'faint' : '']; }), open = all.filter((q) => q.todo);      // what is still to be built counts as the others do on average, so that the points can be compared later on
  const sum = got + condition + open.reduce((a) => a + Math.round(got / made.length), 0), at = place(sum), others = CREWS.filter((_, i) => i !== OURS), crews = CREWS.map((_, i) => (i + 1 === at ? [at, CREWS[OURS], true] : [i + 1, others[i < at - 1 ? i : i - 1], false]));
  const prizes = [at === 1 && 'the Camel Trophy', spirit && 'the prize for team spirit', stars >= STARS && 'the prize for the special tasks'].filter(Boolean);
  const verdict = prizes.length ? `You take home ${prizes.length > 1 ? prizes.slice(0, -1).join(', ') + ' and ' + prizes.at(-1) : prizes[0]}.` : at < OURS + 1 ? `Place ${at} of 17: better than this car did in 1991.` : at === OURS + 1 ? 'Place 6 of 17: exactly where this car came in 1991.' : `Place ${at} of 17. In 1991 this car came sixth. But you have seen the lake.`;
  return { rows, sum, stars, place: at, crews, prizes, verdict, note: open.length ? `${open.map((q) => q.n).join(' and ')} ${open.length > 1 ? 'are still to be built and count' : 'is still to be built and counts'} like your average.` : '' };
}
