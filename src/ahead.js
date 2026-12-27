/* What is worked out ahead of time, so that nobody waits for it: the land and the pictures by other threads (afar.js, painter.js), and what needs neither by the page itself, as long as the land is not there yet. index.html starts the threads: window.afar. */
const nap = (ms) => new Promise((r) => setTimeout(r, ms, null)), kept = new Map();
/** Lets whatever has arrived in the meantime have its turn, and costs nothing (a timer costs four milliseconds). */
export const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
/** A thing that needs no land: it has been made ahead of time, by its job or by the painter, and is handed out once; or it is made only now. */
export const ready = (name, make) => { const G = globalThis.afar?.got || {}, v = kept.get(name) ?? G[name]; if (v === undefined) return make(); kept.delete(name); delete G[name]; return v; };
/** The job that makes it ahead of time (jobs.js has the list of them). */
export const job = (name, make) => () => { if (!kept.has(name) && globalThis.afar?.got?.[name] === undefined) kept.set(name, make()); };
/** The land as the other threads have worked it out, or null: then the page has to do it. Until it is here the jobs are done, one after the other; what is left of them is done later, by whoever needs it. A thread that has not even answered five seconds after it was needed never will. */
export async function land(jobs = []) {
  const A = globalThis.afar; if (!A) return null; let W; A.land.then((v) => { W = v; }); await breathe(); for (const f of jobs) { if (W !== undefined) break; f(); await breathe(); }
  if (W === undefined && !A.here) await Promise.race([A.land, nap(5000)]); if (W === undefined && !A.here) { A.stop(); return null; } return A.land;
}
