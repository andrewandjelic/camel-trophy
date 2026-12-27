/* The land, worked out by a thread of its own. index.html starts this file with its very first line, long before the rest of the game has arrived; while the page builds the trucks and paints, the land grows here, and is then handed over whole, without being copied. The page builds nothing twice: where this thread cannot start (the one-file version, an old browser) it gets null and does the work itself, as it always did (land() in ahead.js).
 * Only files without three.js can be asked for from here: a thread knows no import map. The address of this file carries what stands behind the # of the page, and world.js reads the country from it. */
import { World, TRIAL, PLAIN, ANDES, GULF } from './world.js';
const say = (...a) => globalThis.postMessage(...a), get = async (f) => { const r = await fetch(new URL(`../assets/${f}`, import.meta.url)); if (!r.ok) throw new Error(`${f} is missing (${r.status})`); return r.arrayBuffer(); }; say('here');
/** Draws the map on nothing. The page draws it before anything else (map.js), and the river remembers each of its rows to the millimetre as whoever asks for it first has it (section() in korongo.js): without the same questions in the same order the land would come out a hair's breadth different. */
function sketch(draw) { const e = { style: {}, setAttribute() {}, append() {}, replaceChildren() {} }; globalThis.document = { createElementNS: () => e }; draw(); }
async function build() {
  if (PLAIN) { const [{ Savannah }, { plains }] = await Promise.all([import('./savannah.js'), import('./chart91.js')]); sketch(plains); return new Savannah(); }
  if (GULF) return new (await import('./gulf.js')).Gulf();
  if (ANDES) { const [m, net, worn] = await Promise.all([import('./andes.js'), get('andes.bin'), get('gorge.bin')]); m.feed(net); m.wear(worn); return new m.Andes(); }
  return TRIAL ? null : new World(await get('dem.bin'));      // the logs of the yard roll, and carry functions that cannot travel
}
/** Everything a land consists of, without its functions (World.again puts them back), and the memory all of its numbers lie in, which moves over with them. */
export function parcel(W) {
  const out = { ...W, kept: W.aside() }, bufs = new Set(), seen = new Set(), go = (v) => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (ArrayBuffer.isView(v)) return bufs.add(v.buffer); if (v instanceof Map || v instanceof Set) return v.forEach(go); for (const k of Object.keys(v)) if (typeof v[k] === 'function') delete v[k]; else go(v[k]); };
  go(out); return [out, [...bufs]];
}
build().then((W) => (W ? say(...parcel(W)) : say(null)), (e) => { console.warn('the land is worked out by the page itself:', e.message); say(null); });
