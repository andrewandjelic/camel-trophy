/* A table from whole numbers (0 to 2^53) to small ones, for the loops that build her: some ten times as quick as a Map or a Set, which put every large number into a box of its own. */
export class Tally {
  constructor(room = 1024) { let n = 16; while (n < room * 2) n *= 2; this.make(n); }
  make(n) { this.k = new Float64Array(n).fill(-1); this.v = new Int32Array(n); this.mask = n - 1; this.n = 0; this.most = n >> 1; }
  /** Where a number lies, or where there is room for it. */
  at(q) { const { k, mask } = this; let h = Math.imul(q | 0, 0x9e3779b1) ^ Math.imul((q / 4294967296) | 0, 0x85ebca6b); h ^= h >>> 15; for (let i = h & mask; ; i = (i + 1) & mask) if (k[i] === q || k[i] === -1) return i; }
  /** What stands there, or undefined. */
  get(q) { const i = this.at(q); return this.k[i] === q ? this.v[i] : undefined; }
  set(q, v) { const i = this.at(q); if (this.k[i] === q) { this.v[i] = v; return; } this.k[i] = q; this.v[i] = v; if (++this.n > this.most) this.grow(); }
  /** Whether it was not there yet; now it is. */
  add(q) { const i = this.at(q); if (this.k[i] === q) return false; this.k[i] = q; if (++this.n > this.most) this.grow(); return true; }
  grow() { const { k, v } = this; this.make(2 * k.length); for (let j = 0; j < k.length; j++) if (k[j] !== -1) { const i = this.at(k[j]); this.k[i] = k[j]; this.v[i] = v[j]; this.n++; } }
}
