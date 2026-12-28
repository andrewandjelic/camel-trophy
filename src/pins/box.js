/* Where the owner's notes (pins.js) are kept: in this browser from the moment a pin is there, and with the server of this copy (tools/serve.py) as soon as that has it. If the server is gone they wait here and are sent later. Away from the computer the game is built on there is none: then they stay here, until somebody saves them as a file.
 * A record: { key, pin, pictures: { shot, marked, seen, strip }, state }. pin: what becomes pin.json. pictures: Blobs. state: 'draft', its box is still open; 'due', to be sent; 'here', this browser is its only place. A change of an older pin that could not be sent is one as well: { key, id, what, state: 'due' }. */
const WORDS = 'ct-pins-words', NAMES = ['shot', 'marked', 'seen', 'strip'], said = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/** A picture as text, the way the server takes it. */
export const text = (blob) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(blob); });
export class Box {
  /** server: whether there is one to ask. */
  constructor(server) {
    this.server = server; this.kept = new Map(); this.pins = []; this.busy = null;
    this.db = new Promise((ok) => { try { const r = indexedDB.open('trophy-pins', 1); r.onupgradeneeded = () => r.result.createObjectStore('pins', { keyPath: 'key' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });      // private window: then they last as long as the page does
    this.ready = this.wake();
  }
  store(mode) { return this.db.then((d) => d?.transaction('pins', mode).objectStore('pins')); }
  /** What was still here from the last time. Whatever had its box open when the page went is a note like any other: the last word that was typed is there too. */
  async wake() {
    let L = []; try { L = await said((await this.store('readonly')).getAll()); } catch { /* nothing there */ } let words = null; try { words = JSON.parse(localStorage.getItem(WORDS)); } catch { /* none */ }
    for (const r of L) { if (this.kept.has(r.key)) continue; if (r.state === 'draft') { if (words?.key === r.key) r.pin.note = words.note; if (!r.pin.note) { this.wipe(r.key); continue; } r.state = this.server ? 'due' : 'here'; this.put(r); } this.kept.set(r.key, r); }
  }
  /** Down it goes. A pin is never lost for one of its pictures: if the browser has no room for them, it is kept without. */
  async put(r) { this.kept.set(r.key, r); const { work, going, ...q } = r; try { await said((await this.store('readwrite')).put(q)); } catch { try { await said((await this.store('readwrite')).put({ ...q, pictures: {} })); } catch { /* it is still in kept */ } } }
  async wipe(key) { this.kept.delete(key); try { await said((await this.store('readwrite')).delete(key)); } catch { /* never was there */ } }
  /** Every letter as it is typed: that costs next to nothing, and outlasts a page that dies. */
  words(key, note) { try { if (key) localStorage.setItem(WORDS, JSON.stringify({ key, note })); else localStorage.removeItem(WORDS); } catch { /* private window */ } }
  /** The box of that one is shut: it counts from now on. Gives its number, or 0 if it has to wait for the server. */
  async keep(r) { if (!this.server) { r.pin.id ||= 1 + Math.max(0, ...[...this.kept.values()].map((q) => q.pin?.id || 0)); r.state = 'here'; await this.put(r); this.words(); return r.pin.id; } r.state = 'due'; await this.put(r); this.words(); return (await this.send(r)) || 0; }
  async ask(path, body) { const r = await fetch(path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); if (!r.ok) throw Object.assign(new Error(`${path}: ${r.status}`), { status: r.status }); return r.json(); }
  /** Each only once at a time, whoever asks for it. */
  send(r) { return r.going ||= this.post(r).finally(() => { r.going = null; }); }
  async post(r) {
    if (!this.server) return 0; try {
      if (r.what) { await this.ask(`pins/${r.id}`, JSON.stringify(r.what)); await this.wipe(r.key); return r.id; }
      const P = []; for (const k of NAMES) if (r.pictures[k]) P.push(`"${k}":"${await text(r.pictures[k])}"`); const { id } = await this.ask('pins', new Blob(['{"pin":', JSON.stringify(r.pin), ',"pictures":{', P.join(','), '}}'], { type: 'application/json' })); r.pin.id = id; await this.wipe(r.key); if (!this.pins.some((p) => p.id === id)) this.pins.push(r.pin); return id;
    } catch (e) {      // gone, or busy: it stays here, and the next time it is tried again. 400 and 413 would be the same every time: then once more without the pictures, and if that is not it, only this browser has it
      this.why = e.message; if (r.what) { if (e.status === 404 || e.status === 400) await this.wipe(r.key); return 0; } if (e.status !== 400 && e.status !== 413) return 0; console.warn('the server does not take this note:', e.message); if (!Object.keys(r.pictures).length) { r.state = 'here'; await this.put(r); return 0; } r.pictures = {}; return this.post(r);
    }
  }
  /** Whether something is still waiting for the server. */
  get due() { for (const r of this.kept.values()) if (r.state === 'due') return true; return false; }
  /** Sends what is still waiting, one after the other. */
  flush() { return this.busy ||= (async () => { await this.ready; for (const r of [...this.kept.values()]) if (r.state === 'due' && !(await this.send(r))) break; this.busy = null; })(); }
  /** All there are, the newest last: those of the server, and those that are only here. */
  async fetch() { await this.ready; await this.flush(); if (this.server) try { this.pins = (await this.ask('pins')).pins; this.there = true; } catch (e) { this.there = false; this.why = e.message; } return this.list(); }
  list() { const L = [...this.pins]; for (const r of this.kept.values()) if (r.pin && r.state !== 'draft' && !L.some((p) => p.key && p.key === r.key)) L.push(r.pin); return L; }
  /** Another status or another word for one of them. */
  async change(pin, what) {
    if (what.status) pin.status = what.status; if (what.text) (pin.talk ||= []).push({ who: 'owner', when: new Date().toISOString(), text: what.text, status: pin.status }); const mine = this.kept.get(pin.key); if (mine) return void await this.put(mine);
    const r = { key: `change-${Date.now().toString(36)}`, id: pin.id, what, state: 'due' }; await this.put(r); await this.send(r);
  }
  /** One file with everything that is only here, in the words the server takes: somebody who gets it can send each of them to it. */
  async file() { const L = []; for (const r of this.kept.values()) if (r.pin && r.state !== 'draft') { const pictures = {}; for (const k of NAMES) if (r.pictures[k]) pictures[k] = await text(r.pictures[k]); L.push({ pin: r.pin, pictures }); } return new Blob([JSON.stringify({ v: 1, game: 'Trophy Years', pins: L })], { type: 'application/json' }); }
}
