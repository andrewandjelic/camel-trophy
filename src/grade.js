/* How finely the game is drawn, in three grades, and who decides that. The scene is a picture of its own, and the last pass (main.js) draws it out to as many points as the screen has, so a few lines less are hardly seen. A picture that is not ready when the screen wants it is seen as a stutter, and then nobody looks at the stones: if the graphics card is late for longer than a moment, the scene gets fewer lines, a few at a time, and has them back within seconds when the card has room again. Fewer lines help a card that is late and nothing else, so they stay when it is the script that takes long, or the browser, or another program. Whoever has chosen a grade himself gets it: 85 of 100 lines at the least. */
/** lines: the scene has no more than that, or a few more where that makes them as many as the screen has (most()). out: the picture on the screen has no more than that. msaa: samples at an edge. map: points to a side of the map of shadows. squares: which ladder for the ground (plain.js). steps: from how many metres on the lean doubles of a truck are drawn, lump: the first of them with cloth, tyres and seats in it (lean.js). plants, trees: how far and how densely they reach. much: the share of the small things on the ground. */
export const GRADES = {
  fine: { lines: 1440, out: 2160, msaa: 4, map: 3072, squares: 0, steps: [6.5, 26, 60], lump: false, plants: 1, trees: 1, much: 1 },
  medium: { lines: 944, out: 1440, msaa: 4, map: 2048, squares: 1, steps: [5, 20, 48], lump: true, plants: 0.8, trees: 0.8, much: 0.75 },
  fast: { lines: 755, out: 1080, msaa: 2, map: 1536, squares: 1, steps: [3, 13, 34], lump: true, plants: 0.6, trees: 0.62, much: 0.5 }
};      // Medium had 1,000 lines and Fast 800 as long as the browser drew them out. The last pass costs a chip that shares the memory more the more points it fills, and what it takes on a whole MacBook Air (its browser counts up to 1,912 lines) or an old laptop is what these few lines less give back: measured with WEAK=1, a picture takes as long as it did
/** What holds just now. n counts the changes, for whoever has laid something out for the last one. */
export const NOW = { name: 'fine', n: 0, ...GRADES.fine };
/** How many lines the scene gets on a screen that has so many: a twentieth more than the grade allows is better than drawing out. */
export const most = (tall, name = NOW.name) => (tall <= 1.06 * GRADES[name].lines ? tall : GRADES[name].lines);
/** What the graphics chip calls itself, as far as the browser tells. */
export const chip = (gl) => { const x = gl.getExtension('WEBGL_debug_renderer_info'), t = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/\((R|TM)\)|Graphics/g, ''); return (t.match(/ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?([^,(]*?)(?:,| Direct3D| \(0x|\(0x|\)$)/)?.[1] || t).replace(/\s+/g, ' ').trim(); };
/** With which grade to begin: a card of its own is fast, one that shares the memory with the processor is not, and those of phones and old laptops need the third. */
const guess = (name) => (/M\d+ (Pro|Max|Ultra)|RTX|GTX|Quadro|Radeon (RX|Pro)|\bRX \d|Arc|GeForce/i.test(name) ? 'fine' : /Custom GPU 0(405|932)|vangogh|sephiroth|UHD|HD Graphics|\bHD \d|Iris|Adreno|Mali|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(name) ? 'fast' : 'medium');
/** A chip that begins with the least: whoever paints something dear and small may leave it out there (puna.js). The same answer as long as the page is open, whatever the grade is. */
export const weak = (gl) => guess(chip(gl)) === 'fast';
/** Whoever has one of these is not looked up and down first, on a day on which something else keeps it busy. */
const SURE = /RTX|\bRX [5-9]\d{3}|Arc|M\d+ (Pro|Max|Ultra)/i;
const LATE = 0.0195, WELL = 0.0172, SPAN = 0.75;                            // s for a picture: from here on it is seen (51 a second), up to here all is well (58). SPAN: s of pictures that are looked at together, without the slowest fifth of them: a stall is no slow computer
const GOAL = 0.0135, ROOM = 0.0145, FIXED = 0.4, AWAY = 160;                // s: what the card may take after a step down, and at most after one up. AWAY: after so many looks, two minutes, what was in the way counts as how things are. FIXED: the share of its work that does not go by the number of points, shadows and corners (measured: 0.4 to 0.7)
const ORDER = Object.keys(GRADES), LEAST = { fine: 0.8, medium: 0.8, fast: 0.6 }, HAND = 0.85, DEAR = { fine: 1, medium: 0.8, fast: 0.6 };      // the fewest lines of each grade before the next one takes over, and when the grade was chosen by hand. DEAR: what the same number of points costs in it
/** The card's own clock, where the browser lends it: how long it worked on a picture. It is asked for one in so many, and answers some pictures later. */
export class Clock {
  constructor(gl) { this.gl = gl; this.every = 12; this.n = this.took = 0; this.again(); }
  /** Also when the driver has started anew: whatever was asked before that is never answered. */
  again() { this.x = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.asked = []; this.q = null; }
  begin() { const { gl, x } = this; if (!x || ++this.n % this.every || this.asked.length > 6) return; this.q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, this.q); }
  end() { if (!this.q) return; this.gl.endQuery(this.x.TIME_ELAPSED_EXT); this.asked.push(this.q); this.q = null; }
  /** Seconds, if an answer has come, or undefined. */
  read() { const { gl, asked } = this; if (!asked.length || !gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) return; const q = asked.shift(), t = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e9; gl.deleteQuery(q); if (!(t > 0 && t < 1)) return; return (this.took = t); }      // whether the card has changed its own pace meanwhile (GPU_DISJOINT_EXT) is better not asked: for that answer the script would wait until the card has caught up. A number out of the way does no harm, the pilot takes the middle one of several
}
export class Pace {
  /** apply(share): draws at that share of the lines from now on. store: what the browser remembers. tall(): how many lines the screen has. */
  constructor({ gl, store, apply, tall = () => 1440 }) {
    this.name = chip(gl); Object.assign(this, { store, apply, tall }); const own = store('ct-grade'), [ran, part] = (store('ct-pace') || '').split(' '); this.mode = ORDER.includes(own) ? own : 'auto'; const met = ORDER.includes(ran); this.known = met || SURE.test(this.name); this.home = met ? ran : guess(this.name); this.fresh(); this.go(this.mode === 'auto' ? this.home : this.mode, this.mode === 'auto' && part >= 0.5 ? +part : 1);
  }
  fresh() { this.took = []; this.work = []; this.card = []; this.last = []; this.sum = this.late = this.calm = this.cap = this.wait = this.fails = this.away = 0; this.far = 32; this.why = this.because = ''; this.from = this.tried = null; }
  go(name, share = 1) { if (NOW.name !== name) { Object.assign(NOW, GRADES[name], { name }); NOW.n++; } this.share = Math.min(1, share); this.last = []; this.apply(this.share); }
  /** 'auto' or one of the grades: whoever plays has chosen. */
  set(mode) { this.mode = mode; this.store('ct-grade', mode); this.fresh(); this.go(mode === 'auto' ? this.home : mode); }
  next() { const L = ['auto', ...ORDER]; this.set(L[(L.indexOf(this.mode) + 1) % L.length]); }
  /** How many lines a grade draws at most on this screen, and what a picture costs the card in it at that share of them. 1: Fine with 1,440. */
  lines(name = NOW.name) { return most(this.tall(), name); }
  cost(name, share) { return DEAR[name] * (FIXED + (1 - FIXED) * (this.lines(name) * share / 1440) ** 2); }
  /** The finest a card can do in time that takes t for a picture as it is now, no finer than top. */
  fit(t, top) { const u = t / this.cost(NOW.name, this.share); for (const name of ORDER.slice(ORDER.indexOf(top))) { const s = Math.sqrt(Math.max(0, (GOAL / u / DEAR[name] - FIXED) / (1 - FIXED))) * 1440 / this.lines(name); if (s >= LEAST[name] || name === 'fast') return [name, Math.min(1, Math.max(LEAST[name], s))]; } }
  /** Once a picture. dt: since the last one, work: what the script had to do for it, card: what the graphics card (only now and then, and not in every browser), s. */
  frame(dt, work = 0, card) {
    const { took } = this; took.push(dt); this.sum += dt; if (work) this.work.push(work); if (card) this.card.push(card); if (this.sum < SPAN || took.length < 10) return;
    const mid = (L) => L.sort((a, b) => a - b)[L.length >> 1], n = took.length, few = Math.ceil(0.8 * n); took.sort((a, b) => a - b); this.last.push([n, this.sum]); if (this.last.length > 12) this.last.shift(); let f = 0; for (let i = 0; i < few; i++) f += took[i] / few; this.even = took[few - 1] < 1.1 * took[0];
    const w = this.work.length ? mid(this.work) : 0, g = this.card.length ? mid(this.card) : undefined; took.length = this.work.length = this.card.length = this.sum = 0; this.judge(f, w, g);
  }
  /** f: what a usual picture takes, w: the script's part of it, g: the card's, if the browser says so. */
  judge(f, w, g) {
    const auto = this.mode === 'auto', { name } = NOW, { share } = this, i = ORDER.indexOf(name), home = ORDER.indexOf(this.home), free = f > LATE && this.even && g < WELL && w < WELL, late = f > LATE && !free; this.wait--; this.away = auto && i > home ? this.away + 1 : 0; if (this.away > AWAY) { this.home = name; return this.judge(f, w, g); } this.late = late ? this.late + 1 : 0; this.calm = f < WELL || free ? this.calm + 1 : 0;      // free: a screen of 50 pictures a second, or a browser that draws only 30: all as even as a clock, and neither card nor script has much to do. Nobody is late there
    this.why = !late ? '' : g === undefined ? (w > 0.6 * f ? 'script' : 'card') : g > 0.6 * f ? 'card' : w > 0.6 * f ? 'script' : 'other';
    if (this.tried) { const q = this.tried; if (late) { this.tried = null; if (q.finer) { this.wait = this.far; this.far = Math.min(1600, 4 * this.far); } else this.wait = this.away ? 5 : 6 << Math.min(5, this.fails++); return this.go(q.name, q.share); } if (!--q.n) { this.tried = null; if (share === 1) this.fails = 0; } }      // one step too high: back to where it ran well, and longer until the next try. As long as something is only in the way, it asks every four seconds whether it has gone
    if (late) return this.down(f, g ?? f, auto, i); if (this.calm < 2) return; this.cap = 0; this.from = null; const up = (to, s, finer) => { this.tried = { name, share, finer, n: 3 }; this.go(to, s); }, u = g && g / this.cost(name, share), top = g && auto && i > home && this.fit(g, this.home);
    if (top && top[0] !== name && this.wait < 1) up(...top); else if (share < 1) { const s = Math.min(1, share + (auto && i > home ? 0.2 : 0.15)); if (g && u * this.cost(name, s) < ROOM) up(name, s); else if (this.wait < 1 && (!g || this.calm > 40)) up(name, s); }      // what the card's clock promises is done at once, but not again right after it went wrong: that clock knows nothing of the script, and where the script is late on Fine and not on Medium the picture jumped between the two every other second. Without it, or against it, one tries, and seldom again where it went wrong
    else if (auto && i && (i > home || !free)) { const to = ORDER[i - 1], back = i > home, s = Math.max(LEAST[to], this.lines() / this.lines(to)); if (this.wait < 1 && this.calm >= (back ? 2 : g ? 6 : 32) && (!g || u * this.cost(to, s) < GOAL)) up(to, s, !back); }
    if (this.share === 1 && (!auto || NOW.name === this.home)) this.because = ''; if (auto && this.calm === 40) { this.home = name; this.known = true; this.because = ''; this.store('ct-pace', `${name} ${share.toFixed(2)}`); }      // the next time it begins where it ran well
  }
  /** The pictures come late. t: what one of them takes, by the card's clock or by the one on the wall. */
  down(f, t, auto, i) {
    if (this.late < (auto && !this.known ? 2 : 3) || f < 1.12 * this.cap) return; const { name } = NOW, { share, home } = this, was = { name, share, t, home }, card = this.why === 'card', least = auto ? LEAST[name] : HAND;
    if (auto && !this.known && card) { const [to, s] = this.fit(t, name); if (to !== name || s < share - 0.02) { this.from ??= was; this.because = 'card'; this.home = to; return this.go(to, s); } }      // a computer nobody knows yet: straight to what it can do
    if (card && share > least + 0.01) { this.from ??= was; this.because = 'card'; return this.go(name, Math.max(least, share - (f > 0.028 ? 0.1 : 0.06))); }
    if (this.from && t > 0.94 * this.from.t && (!auto || i === 2)) { const q = this.from; this.cap = f; this.from = null; this.because = ''; this.home = q.home; return this.go(q.name, q.share); }      // fewer lines and no faster: it is not the picture. Browsers draw 30 a second to save the battery, some monitors show 50
    if (auto && i < 2 && this.late > (!this.known ? 4 : 20) && this.why !== 'other') { this.from ??= was; this.because = this.why; this.late = 3; const to = ORDER[i + 1]; this.go(to, Math.max(LEAST[to], share * this.lines() / this.lines(to))); }      // the next grade has less of everything, and that helps the script too. The lines stay as many as they were
  }
  says() { const s = (q) => q[0].toUpperCase() + q.slice(1); return this.mode === 'auto' ? `Auto (${s(NOW.name)})` : s(this.mode); }
  /** Pictures a second over the last seconds of driving. 0: not known yet. */
  get rate() { const L = this.last, t = L.reduce((a, q) => a + q[1], 0); return t > 1.4 ? L.reduce((a, q) => a + q[0], 0) / t : 0; }
  /** The truth in plain words, for the pause page: how it ran just now, how many lines are drawn of how many, and whether that was turned down, and why. */
  tells() {
    const all = this.tall(), n = Math.round(this.lines() * this.share), k = (v) => v.toLocaleString('en-US'), r = Math.round(this.rate), less = this.share < 1 || (this.mode === 'auto' && this.because), what = n >= all ? `full resolution, ${k(all)} lines` : `${k(n)} of ${k(all)} lines`, grade = NOW.name[0].toUpperCase() + NOW.name.slice(1);
    return `${r ? `${r} frames a second at ${what}` : n >= all ? what[0].toUpperCase() + what.slice(1) : `${what} are drawn`}${n >= all || less ? '' : `, as many as ${grade} has`}.${less ? ` Turned down for now: the ${this.because === 'script' ? 'processor' : 'graphics card'} cannot keep up.${this.mode !== 'auto' && r && r < 45 ? ' Auto goes lower.' : ''}` : r && this.why === 'script' ? ' The processor is busy: fewer lines would not help.' : r && this.why === 'other' ? ' Something else on this computer holds it up: fewer lines would not help.' : ''}`;
  }
}
