/* The land, worked out by threads of its own. index.html starts this file with its very first line, long before the rest of the game has arrived; while the page builds the trucks and paints, the land grows here, and is then handed over whole, without being copied. Where this thread cannot start (the one-file version, an old browser) the page gets null and does the work itself, as it always did (land() in ahead.js).
 * On a computer with enough cores this thread takes one to three helpers, which are this same file once more: all of them run the same sums over the same plan, but in the long loops each does only its own rows (skip() and grid() in world.js), and then they swap them. What comes out is the same to the last bit, however many they are: tools/test_afar.mjs.
 * Only files without three.js can be asked for from here: a thread knows no import map. The address of this file carries what stands behind the # of the page, and world.js reads the country from it. */
import { World, TRIAL, PLAIN, ANDES, GULF } from './world.js';
const say = (...a) => globalThis.postMessage(...a), get = async (f) => { const r = await fetch(new URL(`../assets/${f}`, import.meta.url)); if (!r.ok) throw new Error(`${f} is missing (${r.status})`); return r.arrayBuffer(); };
/** A land without its ground: grid() lays that. */
async function plan() {
  World.apart = true; if (GULF) return new (await import('./gulf.js')).Gulf();
  if (ANDES) { const [m, net, worn] = await Promise.all([import('./andes.js'), get('andes.bin'), get('gorge.bin')]); m.feed(net); m.wear(worn); return new m.Andes(); }
  const [{ Savannah }, { plains }] = await Promise.all([import('./savannah.js'), import('./chart91.js')]); sketch(plains); return new Savannah();
}
/** Draws the map on nothing. The page draws it before anything else (map.js), and the river remembers each of its rows to the millimetre as whoever asks for it first has it (section() in korongo.js): without the same questions in the same order the land would come out a hair's breadth different. */
function sketch(draw) { const e = { style: {}, setAttribute() {}, append() {}, replaceChildren() {} }; globalThis.document = { createElementNS: () => e }; draw(); }

// ---------- together ----------
const BLOCK = 16, whose = (i, n) => (i >> 4) % n;      // rows go round in blocks of sixteen, so that everybody gets some of every kind of country
/** Those of these rows that belong to number q of n, one array for each array; and puts them back in their places. */
const cut = ({ of, from, to }, q, n) => { let rows = 0; for (let i = from; i < to; i++) if (whose(i, n) === q) rows++; return of.map(([A, w]) => { const B = new A.constructor(rows * w); runs(from, to, q, n, (i, e, at) => B.set(A.subarray(i * w, e * w), at * w)); return B; }); };
const paste = ({ of, from, to }, q, n, parts) => of.forEach(([A, w], p) => runs(from, to, q, n, (i, e, at) => A.set(parts[p].subarray(at * w, (at + e - i) * w), i * w)));
const runs = (from, to, q, n, f) => { let at = 0; for (let b = Math.floor(from / BLOCK); b * BLOCK < to; b++) if (b % n === q) { const i = Math.max(from, b * BLOCK), e = Math.min(to, (b + 1) * BLOCK); f(i, e, at); at += e - i; } };
/** Goes through the plan with the others: number `me` of n, 0 leads. mail(step, whose rows): what somebody sends, sooner or later. A helper sends his rows to the leader and gets those of all the others from him, for he knows only him; after the last long loop the leader goes on alone. */
async function together(W, me, n, post, mail) {
  if (n > 1) W.skip = (i) => whose(i, n) !== me; const others = Array.from({ length: n }, (_, i) => i).filter((i) => i !== me); let step = 0;
  for (const q of W.grid()) {
    if (n < 2) continue; step++; const mine = cut(q, me, n), all = []; all[me] = mine; if (me) post(0, [step, me, mine], q.last ? mine.map((a) => a.buffer) : []); if (me && q.last) return;
    for (const i of others) { all[i] = await mail(step, i); paste(q, i, n, all[i]); } if (!me && !q.last) for (const to of others) for (const i of [me, ...others]) if (i !== to) post(to, [step, i, all[i]]); if (q.last) { delete W.skip; n = 1; }
  }
}
/** A letter box: whoever waits for something gets it as soon as it is there. */
const box = () => { const M = new Map(), at = (k) => { let q = M.get(k); if (!q) { q = {}; q.p = new Promise((ok) => { q.ok = ok; }); M.set(k, q); } return q; }; return { put: ([step, i, rows]) => at(`${step} ${i}`).ok(rows), take: (step, i) => at(`${step} ${i}`).p }; };
async function lead() {
  if (TRIAL) return null; if (!PLAIN && !ANDES && !GULF) return new World(await get('dem.bin'), false);      // TRIAL: the logs of the yard roll, and carry functions that cannot travel
  const cores = globalThis.navigator?.hardwareConcurrency || 2, n = globalThis.Worker ? Math.max(1, Math.min(4, (cores >> 1) - 1)) : 1; if (n > 1) { const team = []; try { return await crew(n, team); } catch (e) { console.warn('the land is worked out by one thread:', e.message); } finally { for (const w of team) w.terminate(); } } const W = await plan(); await together(W, 0, 1); return W;      // as many as half the cores, less one: the page itself and the driver, which translates shaders at the same time, need theirs
}
async function crew(n, team) {
  const mail = box(), lost = new Promise((_, no) => { for (let i = 1; i < n; i++) { const u = new URL(import.meta.url); u.search = `?${i}of${n}&for=${location.hash.slice(1)}`; u.hash = location.hash; const w = new globalThis.Worker(u, { type: 'module' }); team.push(w); w.onmessage = (e) => mail.put(e.data); w.onerror = w.onmessageerror = (e) => { e.preventDefault?.(); no(new Error(e.message || 'a helper is gone')); }; } });
  const W = await Promise.race([plan(), lost]); await Promise.race([together(W, 0, n, (to, ...m) => team[to - 1].postMessage(...m), mail.take), lost]); return W;
}
async function help(me, n) { const mail = box(); globalThis.onmessage = (e) => mail.put(e.data); await together(await plan(), me, n, (to, ...m) => say(...m), mail.take); globalThis.close(); }

// ---------- handing over ----------
/** Everything a land consists of, without its functions (World.again puts them back), and the memory all of its numbers lie in, which moves over with them. */
export function parcel(W) {
  const out = { ...W, kept: W.aside() }, bufs = new Set(), seen = new Set(), go = (v) => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (ArrayBuffer.isView(v)) return bufs.add(v.buffer); if (v instanceof Map || v instanceof Set) return v.forEach(go); for (const k of Object.keys(v)) if (typeof v[k] === 'function') delete v[k]; else go(v[k]); };
  go(out); return [out, [...bufs]];
}
/** In a browser that hides from its threads what stands behind the #, they would work out another country. So the page says it once more in front of it (for=), and where the two differ it does the work itself. */
export const astray = () => { const f = new URLSearchParams(location.search).get('for'); return f !== null && f !== location.hash.slice(1); };
const part = location.search.match(/^\?(\d)of(\d)/); if (part) { if (astray()) throw new Error('a helper does not know which country it is'); help(+part[1], +part[2]); } else if (astray()) say(null); else { say('here'); lead().then((W) => (W ? say(...parcel(W)) : say(null)), (e) => { console.warn('the land is worked out by the page itself:', e.message); say(null); }); }
