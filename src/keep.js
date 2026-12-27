/* The day so far, so that nobody has to begin again because he has closed the lid of the laptop: written down after every trial, one entry for each chapter, offered on the first page ("Carry on: ...") and thrown away when the day is over.
 * What is small, points, stars, hour, damage, lies in localStorage and is there at once. What is large, the photographer's pictures and the dents, lies in an IndexedDB and comes a moment later. Where a browser keeps neither, the game runs as if this file did not exist; and an entry that is old, broken or made up is left out, never believed.
 *   const keep = new Keep(94, store); keep.save({ score, hour, ... }, { prints, dents }); keep.read(ids); await keep.large(); keep.clear() */
const V = 1, NAME = 'trophy-years', fair = (v, a, b, or) => (Number.isFinite(v) && v >= a && v <= b ? v : or), table = (q) => !!q && typeof q === 'object' && !Array.isArray(q);      // V: what the entries look like today. Whoever changes that counts it up, and what has been written until then is not read any more
const read = (store, year) => { try { const k = JSON.parse(store(`ct-${year}-day`) || 'null'); return table(k) && table(k.score) ? k : null; } catch { return null; } };
/** How many trials have been driven in a day that is not over yet, for the small line below the year on the first page. */
export const glance = (store, year) => { const k = read(store, year); return k && (year === 91 ? k.v <= 3 : k.v === V) ? Object.values(k.score).filter((p) => fair(p, 0, 100) !== undefined).length : 0; };      // the days of 1991 count their editions by themselves (trials.js)
/** The cellar for what is large: one table, one entry for each chapter. Null where there is none. */
let cellar = null; const down = () => (cellar ||= new Promise((ok) => { try { const q = window.indexedDB.open(NAME, 1); q.onupgradeneeded = () => q.result.createObjectStore('day'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); } catch { ok(null); } }));
const ask = async (how, f) => { try { const db = await down(); if (!db) return null; return await new Promise((ok) => { const q = f(db.transaction('day', how).objectStore('day')); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); q.transaction.onabort = () => ok(null); }); } catch { return null; } };

export class Keep {
  /** year: 91, 93, 94 or 86. store: (name) reads and (name, text) writes, as in main.js. */
  constructor(year, store) { this.year = year; this.store = store; }
  /** small: whatever JSON can hold, with score: { id: points } in it. large: { prints, dents }, or nothing. */
  save(small, large) { const at = large ? Date.now() : 0; this.store(`ct-${this.year}-day`, JSON.stringify({ v: V, at, ...small })); if (large) ask('readwrite', (s) => s.put({ ...large, at }, this.year)); }      // at: large and small have to belong together. 0: nothing large is there
  /** What was kept, or null. ids: the trials there are. Everything in it can be relied upon: points from 0 to 100, an hour of the day, a list of names. v: which editions the caller understands, if it counts its own. */
  read(ids, v = V) {
    const k = read(this.store, this.year); if (!k || ![].concat(v).includes(k.v)) return null; const score = {}, star = {}; for (const id of ids) { const p = fair(k.score[id], 0, 100); if (p === undefined) continue; score[id] = Math.round(p); if (k.star?.[id] === true) star[id] = true; }
    const shot = Array.isArray(k.shot) ? k.shot.filter((q) => typeof q === 'string' || Number.isInteger(q)) : []; return { ...k, score, star, shot, hour: fair(k.hour, 0, 24), damage: fair(k.damage, 0, 100, 0), penalty: fair(k.penalty, 0, 1e4, 0), clock: fair(k.clock, 0, 1e6, 0), helped: fair(k.helped, 0, 1e4, 0), lost: Array.isArray(k.lost) ? k.lost.filter((q) => typeof q === 'string') : [] };
  }
  /** The pictures and the dents that belong to it, or null. */
  async large() { const k = read(this.store, this.year), q = k?.at && await ask('readonly', (s) => s.get(this.year)); return k?.at && table(q) && q.at === k.at ? q : null; }
  clear() { if (read(this.store, this.year)) this.store(`ct-${this.year}-day`, ''); ask('readwrite', (s) => s.delete(this.year)); }
}
