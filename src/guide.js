/* Which way to go. All ways of a map make one net: where two of them meet one can turn off. From wherever she is the best way through that net to a goal is found, and from that the place ahead to steer for, the metres that are left and the next turn.
 * Everything is counted in metres. A metre of way costs one; over open ground it costs GRASS, against a course or through sand more (dear), and a turn right round costs BACK. So she is sent the way round as long as that is not much longer, across the grass where the way round would be silly, and never down a river bank, through a tree or backwards over the palm trunks.
 * s, d and angles are those of the rest of the game: 0 points along s, positive is to the left. Pure arithmetic, no three.js and nothing of the page: tools/test_guide.mjs asks it in Node. What one sees and hears of it is in pilot.js, the signposts at the junctions are in signs.js. */
import { HALF } from './world.js';
const PI = Math.PI, GRASS = 2.2, BACK = 26, FREE = 70, REACH = 6.5, KNOT = 13, BEFORE = 13, ROUND = 26, AHEAD = 25, ROOM = 2, TIGHT = 0.7, WIDE = 5, BESIDE = 9, LEAVE = 10;      // FREE: over how many metres of open ground she is sent at most. REACH: how far apart two ways may end and still belong together. KNOT: junctions closer to each other than that are one. BEFORE: a course is not steered for at its line but so many metres before it, for it counts in one direction only; ROUND: so many when she comes from the wrong side and has to turn right round there. AHEAD: how far on the arrow looks, m. ROOM: how far it may lead her off the middle of the way, TIGHT: where there is a bank beside it, WIDE: where all is open and flat, for somebody who is fast and has to turn in early. BESIDE: so close beside a way, not before its end, with nothing in between, she is as good as on it; LEAVE: what it costs on top to leave a way she is on, or every bend would be cut
export const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), last = (L) => L[L.length - 1];
/** What a turn by that angle costs: nothing up to 70 degrees, then more and more. */
const bend = (a) => { const k = Math.abs(turned(a)); return k < 1.2 ? 0 : k < 2 ? 5 * (k - 1.2) : 4 + (BACK - 4) * Math.min(1, (k - 2) / 0.9); };
/** The point of a way nearest to s, d: [which, how far off]. */
const near = (q, s, d) => { const { S, D } = q.T; let e = 1e18, k = 0; const see = (i) => { const r = (S[i] - s) * (S[i] - s) + (D[i] - d) * (D[i] - d); if (r < e) { e = r; k = i; } }; for (let i = 0; i <= q.n; i += 8) see(i); for (let i = Math.max(0, k - 8), b = Math.min(q.n, k + 8); i <= b; i++) see(i); return [k, Math.sqrt(e)]; };
/** Which way one looks at point i, driving on (f 1) or back (f 0). */
const head = (q, i, f) => Math.atan2(q.T.TD[i], q.T.TS[i]) + (f ? 0 : PI);
/** Metres, or what they cost (C), from point i to point j, on or back. A closed way can be driven round. */
const span = (q, i, j, f, C = q.M) => { const c = f ? C[f][j] - C[f][i] : C[f][i] - C[f][j]; return c < 0 && q.closed ? c + C[f][q.n] : c; };
/** Whether j lies ahead of i. */
const on = (q, i, j, f) => q.closed || (f ? j >= i : j <= i);

export class Guide {
  /** lines: the ways, { name: { S, D, TS, TD, n, step, closed, w } } as trace() in yard.js makes them. dear: [[way, from, to, what a metre costs there driven on, and driven back]], bad ground comes on top. links: [[way, metre, way, metre, how much it costs to get across]], ways that belong together though they do not touch; a metre below 0 is the end. apart: ways that only seem to meet, 'one other'. grass: what a metre over open ground costs. high(s, d): how high the ground is. ground(s, d): how much dearer a metre is on it, 1 on a good road. trees(): lists of { s, d, r }, what stands in the way beside them. */
  constructor(lines, { dear = [], links = [], apart = [], grass = GRASS, high = null, ground = null, trees = () => [] } = {}) {
    Object.assign(this, { grass, high, ground, trees, stops: [], knots: [] });
    this.ways = Object.entries(lines).map(([name, T]) => { const n = T.n, C = [0, 1].map(() => new Float64Array(n + 1)), M = [0, 1].map(() => new Float64Array(n + 1)), own = dear.filter((q) => q[0] === name), soil = Float32Array.from({ length: n + 1 }, (_, i) => (ground ? ground(T.S[i], T.D[i]) : 1)); for (const f of [0, 1]) for (let i = 1; i <= n; i++) { const u = (i - 0.5) * T.step; let k = 1; for (const q of own) if (u > q[1] && u < q[2]) k = Math.max(k, q[f ? 3 : 4]); k += soil[i] - 1; C[f][i] = C[f][i - 1] + k * T.step; M[f][i] = i * T.step; } return { name, T, n, w: T.w || 2, closed: T.closed, C, M, stops: [], room: Float32Array.from({ length: (n >> 2) + 1 }, (_, i) => this.room(T.S[4 * i], T.D[4 * i], Math.atan2(T.TD[4 * i], T.TS[4 * i]))) }; }); this.way = Object.fromEntries(this.ways.map((q) => [q.name, q]));
    // where they meet: wherever two of them come closer than 2.6 m, and at an end that has another way within reach
    const W = this.ways, foe = (p, q) => apart.some((t) => t === `${p.name} ${q.name}` || t === `${q.name} ${p.name}`), join = (p, i, q, j, more = 0) => { const a = this.stop(p, i), b = this.stop(q, j), m = Math.hypot(p.T.S[a.i] - q.T.S[b.i], p.T.D[a.i] - q.T.D[b.i]); if (a.to.some((o) => o.b === b)) return; a.to.push({ b, m, more }); b.to.push({ b: a, m, more }); };
    W.forEach((p, k) => { for (const q of W.slice(k + 1)) { if (foe(p, q)) continue; let run = null; const shut = () => { if (!run) return; let [i, e, j] = run; for (let x = Math.max(0, i - 8); x <= Math.min(p.n, i + 8); x++) { const [y, r] = near(q, p.T.S[x], p.T.D[x]); if (r < e) [i, e, j] = [x, r, y]; } join(p, i, q, j); run = null; }; for (let i = 0; i <= p.n; i += 8) { const [j, e] = near(q, p.T.S[i], p.T.D[i]); if (e > 2.6 + (run ? 0.6 : 0)) shut(); else if (!run || e < run[1]) run = [i, e, j]; } shut(); } });
    for (const p of W) if (!p.closed) for (const i of [0, p.n]) { const L = W.filter((q) => q !== p && !foe(p, q)).map((q) => [q, ...near(q, p.T.S[i], p.T.D[i])]).sort((a, b) => a[2] - b[2]); for (const [q, j, e] of L) if (e >= 2.6 && e < REACH && e < L[0][2] + 2.5) join(p, i, q, j); this.stop(p, i); }
    for (const [a, u, b, v, more] of links) { const p = this.way[a], q = this.way[b]; if (p && q) join(p, u < 0 ? p.n : Math.round(u / p.T.step), q, v < 0 ? q.n : Math.round(v / q.T.step), more); }
    for (const q of W) q.stops.sort((a, b) => a.i - b.i); this.stops.forEach((p, i) => { p.id = i; });
    // a corner of the net is a stop and a direction, 2 id + f. on: [the next corner that way, what it costs, how far it is], over: the corners of other ways there
    this.on = []; this.over = []; for (const p of this.stops) for (const f of [0, 1]) { const b = this.beyond(p.q, p.i, f, true); this.on.push(b ? [2 * b.id + f, span(p.q, p.i, b.i, f, p.q.C), span(p.q, p.i, b.i, f)] : null); this.over.push(p.to.flatMap(({ b, m, more }) => [0, 1].map((g) => [2 * b.id + g, more + m * this.grass + bend(head(p.q, p.i, f) - head(b.q, b.i, g))]))); }
    for (const p of this.stops) { const at = this.spot(p), k = this.knots.find((k) => k.stops.every((o) => { const q = this.spot(o); return Math.hypot(q[0] - at[0], q[1] - at[1]) < KNOT; })); if (k) k.stops.push(p); else this.knots.push({ stops: [p] }); } for (const k of this.knots) this.fork(k);
  }
  stop(q, i) { if (!q.closed) i = i < 5 ? 0 : i > q.n - 5 ? q.n : i; let p = q.stops.find((p) => Math.abs(p.i - i) < 5); if (!p) { p = { q, i, to: [] }; q.stops.push(p); this.stops.push(p); } return p; }
  spot(p) { return [p.q.T.S[p.i], p.q.T.D[p.i]]; }
  /** The next stop from point i of a way, on or back. past: not the one she stands on. */
  beyond(q, i, f, past = false) { const L = q.stops, n = L.length; if (f) { for (const p of L) if (past ? p.i > i : p.i >= i) return p; return q.closed && n ? L[0] : null; } for (let k = n - 1; k >= 0; k--) if (past ? L[k].i < i : L[k].i <= i) return L[k]; return q.closed && n ? L[n - 1] : null; }
  /** The arms of a junction: { q, i, f, a: which way that one leads, over its first ten metres }. Between two of its stops on the same way lies no arm, and where two ways run on side by side they are one. */
  fork(k) { k.arms = []; const far = []; for (const p of k.stops) for (const f of [0, 1]) { const { q, i } = p, j = i + (f ? 1 : -1) * Math.round(10 / q.T.step), e = q.closed ? ((j % q.n) + q.n) % q.n : j; if (e < 0 || e > q.n || k.stops.some((o) => o !== p && o.q === q && on({ closed: false }, i, o.i, f) && Math.abs(o.i - i) * q.T.step < KNOT)) continue; if (far.some(([a, b]) => Math.hypot(a - q.T.S[e], b - q.T.D[e]) < 3)) continue; far.push([q.T.S[e], q.T.D[e]]); k.arms.push({ q, i, f, a: Math.atan2(q.T.D[e] - q.T.D[i], q.T.S[e] - q.T.S[i]) }); } const L = k.stops.map((p) => this.spot(p)); k.s = L.reduce((a, p) => a + p[0], 0) / L.length; k.d = L.reduce((a, p) => a + p[1], 0) / L.length; }

  // ---------- open ground ----------
  /** How far beside a line that runs along a there she may get: hardly at all where a bank, a mound or a drop begins next to it, and further where the grass is open. */
  room(s, d, a) { if (!this.high) return ROOM; const h = this.high(s, d), x = Math.sin(a), y = Math.cos(a), steep = (L) => L.some(([v, most]) => Math.abs(this.high(s - v * x, d + v * y) - h) > most); return steep([[2.4, 0.45], [-2.4, 0.45], [3.1, 0.55], [-3.1, 0.55], [3.7, 0.8], [-3.7, 0.8]]) ? TIGHT : steep([[3.7, 0.5], [-3.7, 0.5], [6.4, 0.8], [-6.4, 0.8]]) || this.hemmed(s, d) ? ROOM : WIDE; }
  /** Whether something stands within six metres of there. The net asks it at some ten thousand places, so whatever stands is sorted into squares of sixteen metres first, and again when anything has come or gone. */
  hemmed(s, d) {
    const T = this.trees(), key = (i, j) => i * 4096 + j; let G = this.squares; if (!G || G.T.length !== T.length || T.some((L, i) => L !== G.T[i] || L.length !== G.n[i])) { G = this.squares = { T: [...T], n: T.map((L) => L.length), at: new Map() }; for (const L of T) for (const t of L) if (!t.of) { const k = key(Math.floor(t.s / 16), Math.floor(t.d / 16)), q = G.at.get(k); if (q) q.push(t); else G.at.set(k, [t]); } }
    for (let i = Math.floor((s - 8) / 16); i <= (s + 8) / 16; i++) for (let j = Math.floor((d - 8) / 16); j <= (d + 8) / 16; j++) for (const t of G.at.get(key(i, j)) || []) if (t.s > s - 8 && t.s < s + 8 && t.d > d - 8 && t.d < d + 8 && Math.hypot(t.s - s, t.d - d) < t.r + 6) return true; return false;
  }
  /** What stands within m metres of s, d. */
  wood(s, d, m) { const out = []; for (const L of this.trees()) for (let i = 0; i < L.length; i++) { const t = L[i]; if (t.s > s - m && t.s < s + m && t.d > d - m && t.d < d + m && !t.of) out.push(t); } return out; }
  /** How much dearer the straight line from one place to another is than grass: what is steep, a cut bank above all, also when it is crossed at an angle (whoever followed the arrow out of the bed of the river went up its bank with one side, and over), deep sand and black soil, which nobody should cross but by one of the ways, and what stands in the way. Looked at from its far end, so that on the way there it stays the same. */
  rough([a, b], [s, d], wood) {
    const m = Math.hypot(s - a, d - b), x = (s - a) / (m || 1), y = (d - b) / (m || 1); let c = 0; if (this.high) { let h = this.high(s, d); for (let f = m - 1.8; f > 0; f -= 1.8) { const u = a + x * f, v = b + y * f, g = this.high(u, v), up = Math.abs(g - h), cut = up > 1.05 || (up > 0.35 && Math.abs(this.high(u - 1.2 * y, v + 1.2 * x) - this.high(u + 1.2 * y, v - 1.2 * x)) > 0.7); h = g; if (cut || up > 0.58) c += cut ? 400 : 25 * (up - 0.58); if (this.ground) { const k = this.ground(u, v) - 1; c += 1.8 * (k > 1.5 ? 3 * k : k); } } }
    for (const t of wood) { const f = (t.s - a) * x + (t.d - b) * y; if (f > 0 && f < m && Math.abs((t.d - b) * x - (t.s - a) * y) < t.r + 1.4) c += t.dear || 9; } return c;
  }
  /** Whether nothing lies between two places: no bank and no tree. */
  open([a, b], [s, d], F) { const m = Math.hypot(s - a, d - b), x = (s - a) / (m || 1), y = (d - b) / (m || 1); if (this.high) { let h = this.high(s, d); for (let f = m - 1.8; f > -1.8; f -= 1.8) { const k = Math.max(0, f), g = this.high(a + x * k, b + y * k); if (Math.abs(g - h) > 0.58) return false; h = g; } } return !F.wood.some((t) => { const f = (t.s - a) * x + (t.d - b) * y; return f > 0 && f < m && Math.abs((t.d - b) * x - (t.s - a) * y) < t.r + 1; }); }
  /** Just past a tree that stands on the straight way to p, or p itself. */
  aside([a, b], p, wood) { const m = Math.hypot(p[0] - a, p[1] - b), x = (p[0] - a) / (m || 1), y = (p[1] - b) / (m || 1); let near = Math.min(m, 28), t0 = null, v0 = 0; for (const t of wood) { const f = (t.s - a) * x + (t.d - b) * y, v = (t.d - b) * x - (t.s - a) * y; if (f > 1 && f < near && Math.abs(v) < t.r + 1.9) { near = f; t0 = t; v0 = v; } } if (!t0) return p; const o = (v0 > 0 ? -1 : 1) * (t0.r + 1.9); return [t0.s - y * o, t0.d + x * o]; }

  /** Whoever comes on to a way from the side needs forty metres of it to get straight and up to speed before the going gets hard, the ford through a river of sand above all: too slow she sinks in, and beside its line the bank turns her over. */
  run(q, i, f) { const n = Math.round(40 / q.T.step), x = f ? i + n : i - n, j = q.closed ? ((x % q.n) + q.n) % q.n : clamp(x, 0, q.n); return 4 * Math.max(0, span(q, i, j, f, q.C) - 1.25 * span(q, i, j, f)); }

  // ---------- goals ----------
  /** Makes a goal ready: at: [s, d]; a: which way one has to cross it, if that matters; half: how far beside it that still counts, m. It returns itself, with the places on the ways where one leaves them for it (ends). */
  goal(o) {
    const { at, a = null } = o, ends = []; for (const back of a === null ? [0] : [BEFORE, ROUND]) {
      const A = a === null ? at : [at[0] - back * Math.cos(a), at[1] - back * Math.sin(a)], L = this.ways.map((q) => [q, ...near(q, ...A)]).sort((p, q) => p[2] - q[2]), n0 = ends.length, round = back === ROUND;
      for (const [q, i, e] of L) {
        if (ends.length > n0 && (e > FREE || ends.length > n0 + 2)) break; const T = q.T; if (a !== null) { const [j, r] = near(q, ...at), k = Math.cos(head(q, j, 1) - a); if (r < 1.6 && Math.abs(k) > 0.8) { const f = +(k > 0), n = Math.round(back / T.step), x = f ? j - n : j + n, y = q.closed ? (x + q.n) % q.n : clamp(x, 0, q.n), m = span(q, y, j, f); if (!round || m > back - 5) ends.push({ q, i: y, h: head(q, y, f), c: m, tail: [this.leg(q, y, j, f)], round }); continue; } }      // the course begins on that way. Where the way itself begins shortly before it, there is no room to turn round on it
        const p = [T.S[i], T.D[i]], m = Math.hypot(A[0] - p[0], A[1] - p[1]), tail = [...(m > 2 ? [free(p, A)] : []), ...(back ? [free(m > 2 ? A : p, at)] : [])]; ends.push({ q, i, h: tail.length ? tail[0].h : null, c: tail.reduce((c, l) => c + l.m, 0) * this.grass + (m > q.w + 1.6 ? this.rough(p, A, this.wood(...A, m + 9)) : 0) + (tail[1] ? bend(tail[1].h - tail[0].h) : 0), tail, round });
      } if (round) o.A = A;
    } Object.assign(o, { a, ends }); for (const e of ends) e.fits = [0, 1].map((f) => a === null || e.round || [0, 4, 8, 12, 16].some((m) => { const { q } = e, x = e.i - (f ? 1 : -1) * Math.round(m / q.T.step), i = q.closed ? ((x % q.n) + q.n) % q.n : clamp(x, 0, q.n); return this.through(o, [q.T.S[i], q.T.D[i]], head(q, i, f)); })); return o;      // fits: whether somebody who comes along that way, on or back, has room enough there to turn towards the line
  }
  /** Whether somebody who steers straight for a goal from there gets over its line the right way: he follows the arrow, which looks some 13 m ahead, and in no tighter bend than one of 8.5 m. spare: so many metres from the end of the line. */
  through(G, [s, d], h, spare = 0.5) {
    const c = Math.cos(G.a), n = Math.sin(G.a), half = Math.min(G.half ?? 3.3, 8) - spare; let x = (s - G.at[0]) * c + (d - G.at[1]) * n, y = (d - G.at[1]) * c - (s - G.at[0]) * n, a = h === null ? 0 : turned(h - G.a); if (x > 0) return false; if (h === null) return Math.abs(y) < half + spare - 0.8 * x;
    for (let k = 0; k < 60; k++) { a += clamp(turned(Math.atan2(-y, Math.max(0, clamp(Math.hypot(x, y) + 1.5, 7, 13) - Math.hypot(x, y)) - x) - a), -1 / 8.5, 1 / 8.5); x += Math.cos(a); y += Math.sin(a); if (x > 0) return Math.abs(y) < half && Math.abs(a) < 1; } return false;
  }
  leg(q, i, j, f) { return { q, i, j, f, m: span(q, i, j, f) }; }
  soon(t) { return soon(t); }

  // ---------- the way there ----------
  /** Everything that can be known from one place: what it costs from there to every corner of the net (cost; long: metres since she last turned round), and to have just turned off on to that way there (turnoff, aside). Whoever has turned off drives on first: or a junction would do for turning round on the spot, half on one way and half on the other. a: which way she looks; null for somebody on foot, who turns round for nothing. ways: never over open ground. goals: which ones one has to choose from; then only those short cuts are looked into that could make one of them the nearest, or the nearest one nearer, for that is what takes the time. */
  from(s, d, a = null, ways = false, goals = null) {
    const here = [s, d], on = [], leads = [], L = this.ways.map((q) => [q, ...near(q, s, d)]), most = Math.max(FREE, 4 + Math.min(...L.map((q) => q[2]))), F = { here, a, ways, most, guide: this, face: (h) => (a === null ? 0 : bend(h - a)), get wood() { return this.trees ||= this.guide.wood(s, d, most + 9); } }; for (const l of L) { const [q, i, e] = l; const T = q.T, x = s - T.S[i], y = d - T.D[i]; if (e < q.w + 1.6 || (!ways && e < BESIDE && Math.abs(x * T.TS[i] + y * T.TD[i]) < 2 && this.open(here, [T.S[i], T.D[i]], F))) { l.on = true; for (const f of [1, 0]) on.push({ q, i, f, c: 0.6 * e + F.face(head(q, i, f)), lead: null, off: e > q.w + 1.6 ? e : 0 }); } } F.on = on.length > 0;
    if (on.length || ways) { this.spread(F, on); if (ways) return F; } const C = on.length && goals ? goals.map((g) => this.price(F, g).c) : null, low = C && Math.min(...C) + 20, best = C && goals.map((g, i) => [g.at, Math.min(C[i], low)]);
    for (const l of L) { const [q, i, e] = l; if (e > most || l.on) continue;
      for (const k of [0, 0.35, -0.35, 0.7, -0.7, 1.2, -1.2, ...(this.entry?.q === q ? [null] : [])]) { const x = k === null ? this.entry.i : i + Math.round(k * e / q.T.step), j = q.closed ? ((x % q.n) + q.n) % q.n : clamp(x, 0, q.n); if (k && j !== x && !q.closed) continue; const p = [q.T.S[j], q.T.D[j]], m = Math.hypot(p[0] - s, p[1] - d); if ((k && m > most) || (best && best.every(([g, c]) => m * this.grass + Math.hypot(g[0] - p[0], g[1] - p[1]) > c))) continue; const lead = free(here, p), c = m * this.grass + this.rough(here, p, F.wood) + 0.6 * F.face(lead.h) + (F.on ? LEAVE : 0); for (const f of [1, 0]) leads.push({ q, i: j, f, c: c + bend(head(q, j, f) - lead.h) + this.run(q, j, f), lead }); } }      // from beside a way she comes on to it straight or at an angle, whichever leads on; and where it was a moment ago (entry), or the arrow would wander along the way while she drives towards it
    return leads.length || !on.length ? this.spread(F, [...on, ...leads]) : F;
  }
  spread(F, starts) {
    const n = this.on.length, cost = new Float64Array(n).fill(1e9), by = new Array(n).fill(null), turnoff = new Float64Array(n).fill(1e9), via = new Int32Array(n).fill(-1), long = new Float64Array(n), aside = new Float64Array(n), done = new Uint8Array(n);
    for (const p of starts) { const b = this.beyond(p.q, p.i, p.f), k = b && 2 * b.id + p.f, c = b && p.c + span(p.q, p.i, b.i, p.f, p.q.C); if (b && c < cost[k]) { cost[k] = c; by[k] = p; long[k] = (p.lead?.m || 0) + span(p.q, p.i, b.i, p.f); } }
    for (;;) { let k = -1, c = 1e9; for (let i = 0; i < n; i++) if (!done[i] && cost[i] < c) { c = cost[i]; k = i; } if (k < 0) break; done[k] = 1; const l = long[k], go = (j, m, w, l) => { if (m < cost[j]) { cost[j] = m; by[j] = w; long[j] = l; } }, o = this.on[k]; if (o) go(o[0], c + o[1], k, l + o[2]); go(k ^ 1, c + BACK, k, 0); for (const [j, m] of this.over[k]) if (c + m < turnoff[j]) { turnoff[j] = c + m; via[j] = k; aside[j] = l; const o = this.on[j]; if (o) go(o[0], c + m + o[1], -1 - j, l + o[2]); } }
    return Object.assign(F, { cost, by, turnoff, via, long, aside, starts });
  }
  /** What it costs from there to a goal: { c, and how: end, f, from }. */
  price(F, G) {
    let best = { c: 1e9 }; const take = (c, o) => { if (c < best.c) best = { c, ...o }; }, m = Math.hypot(G.at[0] - F.here[0], G.at[1] - F.here[1]);
    const kept = this.aimed === G, lost = !F.ways && G.a !== null && m < ROUND && !this.through(G, F.here, F.a, kept ? -0.4 : 0.5);      // so close to the line and so askew that she has to drive away from it first. kept: the arrow points straight at it already, and does not take that back for a trifle
    const wide = (p, x) => G.a !== null && p?.off > 0 && x < 2.5 * p.off;      // so far beside the way that she will not be on it when she gets to the line
    for (const end of G.ends) for (const f of [1, 0]) { const { q, i } = end; if (!end.fits[f]) continue; const c = end.c + (end.h === null ? 0 : bend(end.h - head(q, i, f))), b = this.beyond(q, i, 1 - f), at = b && 2 * b.id + f, near = lost && !end.round, tail = end.tail.reduce((a, l) => a + l.m, 0);
      if (b) { const u = span(q, b.i, i, f), m = span(q, b.i, i, f, q.C) + c; if ((!near || F.aside[at] + u + tail > ROUND) && !wide(F.by[F.via[at]], F.aside[at] + u + tail)) take(F.turnoff[at] + m, { end, f, at, off: true }); if ((!near || F.long[at] + u + tail > ROUND) && !wide(F.by[at], F.long[at] + u + tail) && (F.by[at] !== (at ^ 1) || end.round || G.a === null || u + tail > ROUND)) take(F.cost[at] + m, { end, f, at }); } for (const p of F.starts) if (p.q === q && p.f === f && on(q, p.i, i, f) && (!near || span(q, p.i, i, f) + tail > ROUND) && !wide(p, span(q, p.i, i, f) + tail)) take(p.c + span(q, p.i, i, f, q.C) + c, { end, f, start: p }); }
    // straight there: over open ground, or over the last metres to its line
    if (F.ways) return best; const leave = F.on ? LEAVE : 0; if (G.a === null) { if (m < FREE) { const l = free(F.here, G.at); take(m * this.grass + this.rough(F.here, G.at, F.wood) + 0.6 * F.face(l.h) + leave, { legs: [l] }); } } else {
      if (m < 40 && !lost && this.through(G, F.here, F.a, kept ? -0.4 : 1.3) && (kept || this.open(F.here, G.at, F))) take(Math.min(m, 16) + Math.max(0, m - 16) * this.grass + this.rough(F.here, G.at, F.wood) + (m > 16 ? leave : 0), { legs: [free(F.here, G.at)] }); const l = free(F.here, G.A), t = free(G.A, G.at); if (l.m < FREE) take((l.m + t.m) * this.grass + this.rough(F.here, G.A, F.wood) + 0.6 * F.face(l.h) + bend(t.h - l.h) + leave, { legs: [l, t] }); }
    return best;
  }
  /** The way itself, as price() has found it. */
  route(F, G, o = this.price(F, G)) {
    if (o.c > 1e8) return null; let L = o.legs, off = 0; if (!L) { L = []; const { q, i } = o.end; let k = o.at, p = o.start; const steps = []; if (o.off) { steps.push(k); k = F.via[k]; } while (!p) { const b = F.by[k]; steps.push(k); if (typeof b !== 'number') p = b; else if (b < 0) { steps.push(-1 - b); k = F.via[-1 - b]; } else k = b; } steps.reverse(); off = p.off; if (p.lead) L.push(p.lead);
      let at = p.i, w = p.q, f = p.f; const go = (j) => { if (j === at) return; const l = last(L); if (l?.q === w && l.f === f) { l.j = j; l.m += span(w, at, j, f); } else L.push(this.leg(w, at, j, f)); at = j; }; for (const k of steps) { const b = this.stops[k >> 1], g = k & 1; if (b.q === w && g === f) go(b.i); else { if (b.q !== w) { const x = [w.T.S[at], w.T.D[at]], y = this.spot(b); if (Math.hypot(x[0] - y[0], x[1] - y[1]) > 0.8) L.push(free(x, y)); } w = b.q; at = b.i; f = g; } } go(i); L.push(...o.end.tail); }
    L = L.filter((l) => l.m > 0.01); this.entry = L[0] && !L[0].q && L[1]?.q ? { q: L[1].q, i: L[1].i } : null; if (L.length === 1 && L[0].p === G.at) this.aimed = G; else if (this.aimed === G) this.aimed = null; return Object.assign(new Route(this, L, F, G, o.c), { off });
  }
  /** The next turn on a way there that is a decision, and not only a bend: { m: metres to it, side: 1 left, -1 right, 0 straight on, to: the way it leads on to, null over open ground, knot, last: she turns off for the goal itself, join: she comes on to it from open ground }. Null if there is none before the goal. all: also where one drives straight on and nobody has to be told. */
  turn(R, all = false) {
    const X = []; let x = 0; for (const [i, l] of R.legs.entries()) { const n = R.legs[i + 1]; if (l.q) for (const k of this.knots) for (const p of k.stops) if (p.q === l.q && on(l.q, l.i, p.i, l.f)) { const m = span(l.q, l.i, p.i, l.f); if (m <= l.m + 0.1) X.push([x + m, x + m, k]); } x += l.m; if (n && (!n.q || !l.q)) X.push([x, x, null]); }
    X.sort((a, b) => a[0] - b[0]); const J = []; for (const [a, , k] of X) { const j = last(J); if (j && (a - j.x1 < KNOT * 0.7 || (k && j.k === k && a - j.x1 < KNOT))) { j.x1 = a; j.k ||= k; } else J.push({ x0: a, x1: a, k }); }
    for (const { x0, x1, k } of J) {
      const a = x0 > 2.5 ? R.look(Math.max(0, x0 - 7), x0 - 0.5) : R.F.a ?? R.look(0, 3), b = R.look(x1 + 1.5, x1 + 10), t = turned(b - a), to = R.on(x1 + 4), k0 = Math.abs(t);
      const others = !k ? [] : k.arms.filter((m) => !(to?.q === m.q && Math.abs(turned(m.a - b)) < 0.6) && Math.abs(turned(m.a - a - PI)) > 0.6).map((m) => Math.abs(turned(m.a - a))), straight = Math.min(9, ...others); if (to && !others.length && k0 < 1) continue;      // an end that only goes on as another way
      const plain = k0 < 0.17 || (k0 < 0.7 && straight > k0 + 0.25); if (plain && (!all || !k)) continue; const [s, d] = R.at(x0); return { m: x0, side: plain ? 0 : Math.sign(t), by: t, to: to?.q || null, f: to?.f ?? 1, knot: k, last: !to && x1 > R.m - BEFORE - 8, join: !k && !!to, s, d };      // straight on, or nearly so while nothing else goes straighter: nobody has to be told
    } return null;
  }
}
/** The net of the savannah and its road. trials: as in trials.js, bushes: [{ s, d, r }], what one would rather drive round. Nobody is sent through a trial to get somewhere else, and least of all against its direction, over the palm trunks and the bank or through the mud of the first one; and over the river by the road, where one can take a run at the sand: on the way over the black flat there is a bend before it, and she sinks in. links: from the end of the first trial over the open grass to the road; without it nobody who stands in the sand behind those flags is led back up the way he has come down. */
export function netFor(w, trials, bushes = []) {
  const dear = trials.flatMap((q) => (q.legs || []).map(([n, a, b]) => (n === 'road' || n === 'west' ? [n, a, b, 1.15, 1.2] : q.past || q.id === 'rain' ? [n, a, b, 8, 8] : [n, a, b, 5, 6]))).concat([['flat', 132, 172, 4, 4], ['north', 47, 66, 14, 14]]), dutch = [{ s: 150.5, d: 46, r: 3.2, dear: 240 }];      // north, dutch: there they lie across the old track, and whoever comes from the river is led round them
 
  return new Guide(w.lines, { dear, links: [['flat', 111, 'road', 215, 20]], high: (s, d) => w.height(s, -d), ground: (s, d) => (Math.abs(d) > HALF - 1 || s < 1 || s > w.len - 1 ? 1 : 1 + 6 * w.bil(w.sand, s, d) / 255 + 3 * w.bil(w.black, s, d) / 255 + 0.6 * w.bil(w.rock, s, d) / 255), trees: () => [w.trunks, bushes, dutch] });
}
/** The place on a line to steer for: up to AHEAD metres on, and less where it bends, so that whoever drives straight at it stays within room(x) metres of the line. at(x): where the line is after x metres, here: where she is, v: how fast, m/s; the faster, the further one has to look and the earlier one has to turn in. */
export function sight(at, [s, d], v = 0, room = () => ROOM, most = AHEAD) {
  const least = Math.min(most, clamp(8 + v, 9, 24)), fast = ROOM + 1.1 * Math.max(0, v - 8.5), [a, b] = at(0), off = Math.min(6, Math.hypot(a - s, b - d)); for (let L = Math.max(most, least); L >= least; L -= 2) { const p = at(L), m = Math.hypot(p[0] - s, p[1] - d) || 1, x = (p[0] - s) / m, y = (p[1] - d) / m; let good = true; for (let f = 3; f < L && good; f += 2) { const [u, w] = at(f), k = clamp((u - s) * x + (w - d) * y, 0, m); good = Math.hypot(u - s - k * x, w - d - k * y) < Math.min(room(f), fast) + off * (1 - f / L); } if (good) return p; } return at(least);
}
/** How far she will have turned to the left, radians, by the time somebody has seen the arrow and done something about it: she is turning already, and her front wheels tell how that goes on. An arrow that does not allow for it makes whoever follows it weave. */
export const soon = (t) => clamp(t.track ? 0.5 * t.om[1] : 0.6 * clamp(t.speed * Math.tan(t.steer) / t.S.wheelbase, -0.9, 0.9) - 0.2 * t.om[1], -0.7, 0.7);
const free = (o, p) => ({ o, p, m: Math.hypot(p[0] - o[0], p[1] - o[1]), h: Math.atan2(p[1] - o[1], p[0] - o[0]) });

/** A way from where she is to a goal. legs: pieces of ways ({ q, i, j, f }) and of open ground ({ o, p }). m: how long it is. c: what it cost. off: so many metres she is beside the way it begins with, and she needs a good two and a half times as many to get on to it before a line. */
export class Route {
  constructor(guide, legs, F, G, c) { Object.assign(this, { guide, legs, F, G, c, m: legs.reduce((a, l) => a + l.m, 0) }); }
  /** On which piece of it one is after x metres. Null: over open ground. */
  on(x) { for (const l of this.legs) { if (x <= l.m) return l.q ? l : null; x -= l.m; } const l = last(this.legs); return l?.q ? l : null; }
  /** The place after x metres. Beyond the goal it goes straight on. */
  at(x) {
    for (const l of this.legs) { if (x > l.m) { x -= l.m; continue; } if (!l.q) { const k = l.m ? Math.max(0, x) / l.m : 0; return [l.o[0] + (l.p[0] - l.o[0]) * k, l.o[1] + (l.p[1] - l.o[1]) * k]; } const { q, i, f } = l, j = i + (f ? 1 : -1) * Math.round(Math.max(0, x) / q.T.step), e = q.closed ? ((j % q.n) + q.n) % q.n : clamp(j, 0, q.n); return [q.T.S[e], q.T.D[e]]; }
    const l = last(this.legs), a = this.G.a ?? (l ? (l.q ? head(l.q, l.j, l.f) : l.h) : 0); return [this.G.at[0] + x * Math.cos(a), this.G.at[1] + x * Math.sin(a)];
  }
  /** Which way it runs between metre a and metre b. */
  look(a, b) { const [s, d] = this.at(a), [x, y] = this.at(b); return Math.atan2(y - d, x - s); }
  /** The place to steer for. Over open ground it lies beside the next tree, and never far beyond a line one has to cross, or a bend before it would lead her past its end. */
  ahead(v = 0) { const { here, wood } = this.F, p = sight((x) => this.at(x), here, v, (x) => { for (const l of this.legs) { if (x <= l.m) return l.q ? l.q.room[clamp(l.q.closed ? ((l.i + (l.f ? 1 : -1) * Math.round(x / l.q.T.step)) % l.q.n + l.q.n) % l.q.n : l.i + (l.f ? 1 : -1) * Math.round(x / l.q.T.step), 0, l.q.n) >> 2] : l.m < REACH ? WIDE : ROOM; x -= l.m; } return ROOM; }, this.G.a === null ? AHEAD : Math.min(AHEAD, Math.max(7, this.m + 1.5))); return this.off || (this.legs[0] && !this.legs[0].q) ? this.guide.aside(here, p, wood) : p; }
  /** Points along it, one every step metres, from metre a to metre b. */
  line(step = 3, a = 0, b = this.m) { const P = []; for (let x = a; x < b; x += step) P.push(this.at(x)); P.push(this.at(b)); return P; }
}
