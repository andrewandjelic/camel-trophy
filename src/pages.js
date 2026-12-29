/* The pages round the drive, the same in all chapters: the four years on the first page with what one has reached there, the list of the trials on the pause page, the page at the end, and the button that asks once. What a page looks like stands in index.html, what is on it comes from the chapter (trials.js, climb.js, tour86.js, main.js). */
import { glance } from './keep.js';
const $ = (id) => document.getElementById(id), mk = (t, c = '', text) => { const e = document.createElement(t); if (c) e.className = c; if (text !== undefined) e.textContent = text; return e; };
/** A number as it stands on every page: 1,374. */
export const num = (n) => Math.round(n).toLocaleString('en-US');

// ---------- the four years ----------
/** In the order in which they stand on the first page. id: that of the button, to: the address behind the #, small: what stands below the year until there is a result, line: what the end of another chapter says about it (on: with another name), n: how many trials, of: how many points can be had, best: the best ever driven in this browser. */
export const YEARS = [
  { id: 'plain', to: '', year: 91, name: 'Tanzania ’91', small: 'Start here', line: 'Black soil, deep sand and a lake', n: 15, of: 1600, best: (store) => +store('ct-best-91-day-3') || Math.round((+store('ct-best-91-day-2') || 0) * 16 / 17) || Math.round((+store('ct-best-91-day') || 0) * 16 / 15) },
  { id: 'sabah', to: 'sabah', year: 93, name: 'Sabah ’93', small: 'Deep mud', line: 'The jungle, and deep mud', n: 7, of: 800, best: (store) => +store('ct-best') || 0 },
  { id: 'andes', to: 'andes', year: 94, name: 'Andes ’94', on: 'the Andes ’94', small: '4,900 m up', line: 'From the snow to the sea, over 4,895 metres', n: 13, of: 1400, best: (store) => +store('ct-best-94-3') || Math.round((+store('ct-best-94-2') || 0) * 14 / 13) || Math.round((+store('ct-best-94') || 0) * 14 / 11) },
  { id: 'australia', to: 'australia', year: 86, name: 'Australia ’86', small: 'Mind the crocs', line: 'Over a river on two rubber boats', n: 10, of: 1100, best: (store) => +store('ct-best-86-2') || Math.round((+store('ct-best-86') || 0) * 11 / 10) },
];
/** Which one comes next after this one: the next in the row where nothing has been reached yet, and once there is a result everywhere, the one in which most is still to be had. */
export function onwards(id, store) { const i = YEARS.findIndex((y) => y.id === id), L = [1, 2, 3].map((k) => YEARS[(i + k) % 4]), share = (y) => y.best(store) / y.of; return L.find((y) => !share(y)) || L.reduce((a, b) => (share(b) < share(a) ? b : a)); }
/** Whether anything has been driven to its end, in whatever year. */
export const known = (store) => YEARS.some((y) => y.best(store));
/** Fills in the four small pictures: assets/stills/<id>-s.jpg, and below the year what one has reached. go: what a click does. The large picture of the loading page begins to load as soon as somebody points at one of them. */
export function years(store, go) {
  for (const y of YEARS) {
    const b = $(y.id), here = b.hasAttribute('aria-current'); if (!b.firstElementChild?.matches('img')) { const i = mk('img'); i.alt = ''; i.decoding = 'async'; i.fetchPriority = 'low'; i.src = `assets/stills/${y.id}-s.jpg`; b.prepend(i); const fetch = () => { if (!here) new Image().src = `assets/stills/${y.id}.jpg`; }; for (const n of ['pointerenter', 'focus']) b.addEventListener(n, fetch, { once: true }); b.onclick = () => { if (!here) go(y.to); }; }
    const best = y.best(store), day = glance(store, y.year), s = b.querySelector('small'); s.textContent = best ? `${num(best)} of ${num(y.of)}` : day ? `${day} of ${y.n} done` : y.small; s.classList.toggle('got', !!best);
  }
}

// ---------- the list of the pause page ----------
/** rows: [{ n, name, p: points or undefined, star, no: a word in place of the points, now: she is in it, go: what a click does, title }]. What comes behind them is the sum, and one line that says what a click does. part: a gap before it, for another part of the road begins. keep: what else stands in the box (the maps) and stays. */
export function list(box, rows, { of, more = [], hint = '', keep = () => false } = {}) {
  const was = document.activeElement?.closest?.('.go') && box.contains(document.activeElement) ? document.activeElement.textContent : null; for (const e of [...box.children]) if (!keep(e)) e.remove(); const L = [];
  for (const q of rows) { const b = mk(q.go ? 'button' : 'span', `${q.go ? 'go' : ''}${q.now ? ' now' : ''}`, q.name); if (q.go) { b.type = 'button'; b.title = q.title || ''; b.onclick = q.go; } const p = mk('em', q.p === undefined ? 'no' : '', q.p === undefined ? q.no || 'open' : q.p); if (q.star) p.prepend(mk('i', 'star', '★')); L.push(mk('b', '', q.n), b, p); if (q.part) for (const e of L.slice(-3)) e.classList.add('part'); }
  for (const [t, p] of more) L.push(mk('b'), mk('span', '', t), mk('em', '', p));
  const R = rows, done = R.filter((q) => q.p !== undefined), sum = mk('div', 'sum'); sum.append(mk('span', '', `${done.length} of ${R.length} driven`), mk('span', '', `${num(done.reduce((a, q) => a + q.p, 0) + more.reduce((a, [, p]) => a + p, 0))} of ${num(of || 100 * (R.length + more.length))}`)); L.push(sum); if (hint) L.push(mk('span', 'hint', hint)); box.prepend(...L); if (was) [...box.querySelectorAll('.go')].find((b) => b.textContent === was)?.focus();
}

// ---------- the end ----------
/** One sentence about where most is still to be had. rows as above. */
export function missing(rows, click) {
  const open = rows.filter((q) => q.p === undefined), L = rows.filter((q) => q.p < 85).sort((a, b) => a.p - b.p).slice(0, open.length ? 2 : 3), and = (T) => (T.length > 1 ? `${T.slice(0, -1).join(', ')} and ${T.at(-1)}` : T[0]), stars = rows.filter((q) => q.star).length, tail = click && (open.length || L.length) ? ` ${click}` : '';
  const a = open.length > 3 ? `${open.length} trials are still open.` : open.length ? `Still open: ${and(open.map((q) => q.name))}.` : '', b = L.length ? `Most points are left in ${and(L.map((q) => `${q.name} (${q.p})`))}.` : ''; return `${stars ? `${stars} star${stars > 1 ? 's' : ''} of ${rows.length}. ` : ''}${[a, b].filter(Boolean).join(' ') || (stars < rows.length ? 'Hardly anything is left to be had here.' : 'There is nothing left to be had here.')}${tail}`;
}
/** The page itself. place: where one is and when; rows; more: what counts as well and is no trial, [[text, points]]; sum, of; verdict; crews: [[place, country, is it ours]]; tale: what else there is to say; note: where most is to be had; next: the year that comes now, go: how one gets there. */
export function ending({ place, rows, more = [], sum, of, verdict, crews, tale = '', note = '', next, go }) {
  $('camp').textContent = place; $('total').replaceChildren(num(sum), mk('small', '', `of ${num(of)}`)); const tb = $('sheet'); tb.replaceChildren(); $('end').classList.toggle('long', rows.length > 12);
  const line = (n, name, p, star, click) => { const r = tb.insertRow(), [a, b, c] = [0, 1, 2].map(() => r.insertCell()); r.style.setProperty('--p', p ?? 0); a.textContent = n; if (click) { const e = mk('button', 'go', name); e.type = 'button'; e.title = 'The support crew takes you there once more'; e.onclick = click; b.append(e); } else b.textContent = name; if (star) c.append(mk('i', 'star', '★')); c.append(String(p ?? 'not driven')); if (p === undefined) r.className = 'faint'; };
  for (const q of rows) line(q.n, q.name, q.p, q.star, q.go); for (const [t, p] of more) line('', t, p);
  $('verdict').textContent = verdict; $('crews').hidden = !crews; if (crews) $('crews').replaceChildren(...crews.flatMap(([n, c, ours]) => [mk(ours ? 'b' : 'span', '', `${n} ${c}${ours ? ', that is you' : ''}`), ' '])); $('note').textContent = note; $('tale').textContent = tale; $('next').firstElementChild.textContent = `On to ${next.on || next.name}`; $('next').lastElementChild.textContent = next.line; $('next').onclick = () => go(next.to); new Image().src = `assets/stills/${next.id}.jpg`;
}

// ---------- the button that asks ----------
/** A click on something that throws points away changes its own words for three seconds; only the next click does it. words: () => what it asks, in two lines, or '' if there is nothing to lose. It keeps its size meanwhile, so nothing round it moves. */
export function twice(b, words, act) { let t = 0, own = ''; const back = () => { clearTimeout(t); t = 0; if (own) b.textContent = own; own = b.style.width = b.style.height = ''; b.classList.remove('sure'); }; b.addEventListener('blur', back); b.onclick = () => { const w = t ? '' : words(); if (!w) { back(); return act(); } own = b.textContent; const { offsetWidth: x, offsetHeight: y } = b; b.style.width = `${x}px`; b.style.height = `${y}px`; b.textContent = w; b.classList.add('sure'); t = setTimeout(back, 3000); }; return back; }
