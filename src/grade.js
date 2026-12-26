/* How finely the game is drawn, in three grades, and who decides that. A picture that is not ready when the screen wants it is seen as a stutter, and then nobody looks at the stones. So the game climbs down rung by rung until it runs smoothly: to a smaller picture first, which is drawn out to the size of the window, then to the next grade. It climbs up again when it has run smoothly for a while. */
/** lines: the picture is no higher than that. msaa: samples at an edge. map: points to a side of the map of shadows. squares: which ladder for the ground (plain.js). steps: from how many metres on the lean doubles of a truck are drawn, lump: the first of them with cloth, tyres and seats in it (lean.js). plants, trees: how far and how densely they reach. much: the share of the small things on the ground. */
export const GRADES = {
  fine: { lines: 1200, msaa: 4, map: 3072, squares: 0, steps: [6.5, 26, 60], lump: false, plants: 1, trees: 1, much: 1 },
  medium: { lines: 1000, msaa: 4, map: 2048, squares: 1, steps: [5, 20, 48], lump: true, plants: 0.8, trees: 0.8, much: 0.75 },
  fast: { lines: 800, msaa: 2, map: 1536, squares: 1, steps: [3, 13, 34], lump: true, plants: 0.6, trees: 0.62, much: 0.5 }
};
/** What holds just now. n counts the changes, for whoever has laid something out for the last one. */
export const NOW = { name: 'fine', n: 0, ...GRADES.fine };
const RUNGS = { auto: [['fine', 1], ['fine', 0.86], ['medium', 1], ['medium', 0.86], ['fast', 1], ['fast', 0.86], ['fast', 0.73], ['fast', 0.6]] }; for (const g in GRADES) RUNGS[g] = [1, 0.9, 0.8, 0.7, 0.6, 0.5].map((k) => [g, k]);
/** What the graphics chip calls itself, as far as the browser tells. */
export const chip = (gl) => { const x = gl.getExtension('WEBGL_debug_renderer_info'), t = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/\((R|TM)\)|Graphics/g, ''); return (t.match(/ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?([^,(]*?)(?:,| Direct3D| \(0x|\(0x|\)$)/)?.[1] || t).replace(/\s+/g, ' ').trim(); };
/** With which grade to begin: a card of its own is fast, one that shares the memory with the processor is not, and those of phones and old laptops need the third. */
const guess = (name) => (/M\d+ (Pro|Max|Ultra)|RTX|GTX|Quadro|Radeon (RX|Pro)|\bRX \d|Arc|GeForce/i.test(name) ? 'fine' : /Custom GPU 0(405|932)|vangogh|sephiroth|UHD|HD Graphics|\bHD \d|Iris|Adreno|Mali|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(name) ? 'fast' : 'medium');
export class Pace {
  /** apply(share): draws at that share of the lines from now on. store: what the browser remembers. */
  constructor({ gl, store, apply }) {
    this.name = chip(gl); this.store = store; this.apply = apply; this.from = this.cap = this.top = this.tries = this.good = 0; this.wall = -1; this.hold = 26; const kept = store('ct-grade'); this.mode = Object.hasOwn(RUNGS, kept) ? kept : 'auto'; const r = parseInt(store('ct-rung'), 10); this.at = this.mode !== 'auto' ? 0 : r >= 0 && r < RUNGS.auto.length ? r : RUNGS.auto.findIndex((q) => q[0] === guess(this.name)); this.go(this.at);
  }
  go(at) { this.at = at; this.calm = 0; const [name, share] = RUNGS[this.mode][at]; if (NOW.name !== name) { Object.assign(NOW, GRADES[name], { name }); NOW.n++; } this.apply(share); }
  /** 'auto' or one of the grades: whoever plays has chosen. */
  set(mode) { this.mode = mode; this.store('ct-grade', mode); this.hold = this.from = this.cap = this.tries = this.good = 0; this.wall = -1; this.go(mode === 'auto' ? RUNGS.auto.findIndex((q) => q[0] === guess(this.name)) : 0); }
  next() { const L = ['auto', ...Object.keys(GRADES)]; this.set(L[(L.indexOf(this.mode) + 1) % L.length]); }
  /** Once a picture. A few long stalls are not a slow computer, so it goes by the average of 45 without the five slowest. */
  frame(dt) {
    const Q = this.took ||= []; if (Q.push(dt) < 45) return; Q.sort((a, b) => a - b); let f = 0; for (let i = 0; i < 40; i++) f += Q[i] / 40; Q.length = 0; const L = RUNGS[this.mode], last = L.length - 1; this.hold--;
    if (f < 0.0172 && ++this.calm > 8) this.good = this.at;
    if (f > 0.0195 && f > this.cap * 1.12 && this.at < last) {
      if (!this.from) { this.from = f; this.top = this.at; } const at = this.good > this.at ? this.good : Math.min(last, this.at + (f > 0.028 ? 2 : 1)); this.hold = 80 * 2 ** Math.min(3, this.tries++); this.wall = this.at;      // from a rung that was one too high back to the one before it, where it ran well
      this.go(at); this.low = at === last ? 2 : 0;
    } else if (this.low && !--this.low && f > this.from * 0.93) { this.cap = f; this.from = 0; this.go(this.top); }      // a quarter of the work and no faster: it is not the picture. Browsers draw 30 a second to save the battery, some monitors show 50
    else if (f < 0.0172 && this.at > 0 && this.hold < (this.at - 1 === this.wall ? -400 : 0)) { this.hold = 14; this.from = 0; this.go(this.at - 1); }      // where it has stumbled before it tries again after five minutes only
    if (this.mode === 'auto' && this.at !== this.kept && this.hold < 66) { this.kept = this.at; this.store('ct-rung', this.at); }      // the next time it begins where it ran well
  }
  says() { const s = (q) => q[0].toUpperCase() + q.slice(1); return this.mode === 'auto' ? `Auto (${s(NOW.name)})` : s(this.mode); }
}
