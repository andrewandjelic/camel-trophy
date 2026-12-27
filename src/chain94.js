/* PLUG, still empty: the rescue at the hairpin (package B brings the real file). CHAIN is null, so it is not in the list yet.
 * What climb.js asks of it: reset(), at(u), tick(h) every step of the physics before hers, step(dt) once a picture, key(code) true when it has swallowed the key, offer() [[key, text], ...] or null. busy: from the drop until they are up: meanwhile no other card comes up and the course calls nothing. The card of the hairpin waits as long as it is busy, or as long as clear is false, if there is such a thing.
 * From A it takes C.lead.give() and C.lead.back('ahead', u); A calls takes() when the lamps go straight on. */
export const CHAIN = null;
export class Chain94 {
  constructor(C) { this.C = C; this.busy = false; this.done = true; }
  reset() {} at() {} takes() {} tick() {} step() {} key() { return false; } offer() { return null; }
}
