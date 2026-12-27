/* What is worked out ahead of time, so that nobody waits for it: the land by another thread (afar.js), and whatever needs no land by the page itself, as long as that is not there yet. */
const nap = (ms) => new Promise((r) => setTimeout(r, ms, null)), breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });      // breathe: lets whatever has arrived in the meantime have its turn, and costs nothing (a timer costs four milliseconds)
const kept = new Map();
/** A thing that needs no land: made ahead of time by its job, and then handed out once, or made only now. */
export const ready = (name, make) => { if (!kept.has(name)) return make(); const v = kept.get(name); kept.delete(name); return v; };
/** The job that makes it ahead of time (jobs.js has the list of them). */
export const job = (name, make) => () => { if (!kept.has(name)) kept.set(name, make()); };
/** The land as the other thread has worked it out, or null: then the page has to do it. Until it is here the jobs are done, one after the other; what is left of them is done later, by whoever needs it. A thread that has not even answered five seconds after it was needed never will. */
export async function land(jobs = []) {
  const A = window.afar; if (!A) return null; let W; A.land.then((v) => { W = v; }); await breathe(); for (const f of jobs) { if (W !== undefined) break; f(); await breathe(); }
  if (W === undefined && !A.here) await Promise.race([A.land, nap(5000)]); if (W === undefined && !A.here) { A.stop(); return null; } return A.land;
}
