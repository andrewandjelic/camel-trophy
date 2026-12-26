/* The black rhino who minds the border of Tanzania '91: where she walks, what she makes of whoever comes near, and the blow with which she puts back whoever wants to leave. Pure arithmetic, no three.js: tools/test_rhino.mjs tries it by the hundred in Node. How she looks and sounds is in rhino.js.
 *
 * She lives outside the edge of the land (wide() and thicket() in road/plan.js), on a trail of her own all along it. Far off she grazes. Whoever comes near the edge has her there, beside him and a little ahead: she walks, trots or gallops along, looks, snorts, paws the ground. Whoever goes over it is charged and thrown back into the land, on free ground.
 * Out of anybody's sight she may be somewhere else at once; in sight she only walks. She judges by what a driver can still do: as long as he could brake or turn away in time she does nothing, so nobody is touched who drives where one is meant to drive.
 * A truck with somebody outside of it, one on a cable, one on its side and people on foot she only threatens: she stops three metres off in a cloud of dust. The tank is too heavy for her.
 *
 *   const she = new Warden({ world, truck, foot, S, trees: [{ x, z, r, w, h, kind }], posts: [as in roam.js: what stands about, how thick it is as high as she is; without them the trees alone], outside: () => people out there, busy: () => a course is being driven });
 *   she.tick(h)      // every step of the physics, before the truck takes it: the charge and the blow
 *   she.think(dt, { x, z, c, s, half, far })      // every picture: the eye, the way it looks (c, s: that way in x and z), half the angle it sees, and how far off one would notice her
 *   she.news: [{ what, a, x, y, z }], what one hears and sees of her, for rhino.js: 'snort', 'puff', 'paw', 'step', 'skid', 'ram', 'clang', 'bush', 'shake' */
import { clamp, lerp, smooth, rng } from './world.js'; import { noise } from './noise.js'; import { inside } from './vehicle.js'; import { thicket, wide } from './road/plan.js'; import { RAIL, STANDS } from './road/plots.js'; import { Roam } from './roam.js';
const TAU = Math.PI * 2, G = 9.81, turn = (a) => a - TAU * Math.round(a / TAU);
export const GRAZE = 0, WATCH = 1, CHARGE = 2, BLOW = 3, STAND = 4, HOME = 5, BLUFF = 6;
/** What she can do. top: m/s, 45 km/h. push: m/s2 from a stand. reach: from her middle to the tip of her horn with the head down. grip: what a driver has at most to stop or turn away with, m/s2. near: m from the edge at which she takes notice. off: how far outside of it her trail runs. heavy: kg from which she bounces off. ASSUMED, after what people tell who were charged by one */
export const SHE = { mass: 1100, top: 12.6, push: 7.2, reach: 1.93, grip: 5.6, near: 26, off: 8.2, heavy: 5000, high: 0.84 };

// ---------- her trail ----------
/** The edge of the land as lines of points two metres apart: [s, d, and the way out of it]. The first goes up the right side to the camp, round behind it and down the left side to the forest river; behind the river there is one on either side, as far as the lake; on the right only to where the beach begins. Where people stand beyond the edge a line has a gap, twenty metres to either side of them; kin: pieces of the same line, between which she may charge. */
function edges() {
  const side = (e, a, b) => { const L = [], n = Math.round(Math.abs(b - a) / 2); for (let i = 0; i <= n; i++) { const s = lerp(a, b, i / n); L.push([s, e * wide(s, e), 0, e]); } return L; }, bend = (e, out) => { const L = [], d = e * (wide(12, e) - 3); for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI / 2, c = out ? Math.sin(a) : Math.cos(a), n = out ? Math.cos(a) : Math.sin(a); L.push([12 - 3 * c, d + e * 3 * n, -c, e * n]); } return L; }, back = []; for (let d = -66; d <= 66; d += 2) back.push([9 + 0.8 * noise(d / 7, 2), d, -1, 0]);
  return [[...side(-1, 760, 14), ...bend(-1, 1), ...back, ...bend(1, 0), ...side(1, 14, 760)], side(-1, 798, 1480), side(1, 798, 1558)].flatMap((L, kin) => { const out = [[]]; for (const p of L) if (!STANDS.some((q) => Math.abs(q.d) > 55 && Math.hypot(q.s - p[0], q.d - p[1]) < 20)) out.at(-1).push(p); else if (out.at(-1).length) out.push([]); return out.filter((l) => l.length > 8).map((l) => Object.assign(l, { kin })); });
}
/** From every edge a trail beside it (off: further out beside the palm flat, where a course runs close to the edge): round the trunks, where there is room round the bushes as well, and in no sharper bends than she likes to walk. The bank of the railway comes so close that she walks in front of it, two or three metres from the edge. The cheapest of all ways through a net of places, step by step. more: posts (roam.js) that are thicker than the foot of a trunk. */
function trail(E, trees, more) {
  const N = 31, at = (j) => 0.5 * j - 2, plot = new Map(), key = (a, b) => Math.floor(a / 8) * 4096 + Math.floor(b / 8); for (const t of [...trees, ...more]) { const k = key(t.x, -t.z); if (!plot.has(k)) plot.set(k, []); plot.get(k).push(t); }
  const off = (s, d) => SHE.off + (d < 0 && s > 66 && s < 226 ? 2.8 : 0), bank = (s, d) => { let e = 1e9; if (d > 60 && s > 900 && s < 1100) for (let i = 1; i < RAIL.p.length; i++) { const [a, b] = RAIL.p[i - 1], x = RAIL.p[i][0] - a, y = RAIL.p[i][1] - b, t = clamp(((s - a) * x + (d - b) * y) / (x * x + y * y), 0, 1); e = Math.min(e, Math.hypot(s - a - t * x, d - b - t * y)); } return e; }, cost = (s, d) => { const r = bank(s, d); let c = r < 5.5 ? 80 + 60 * (5.5 - r) : 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of plot.get(key(s + 8 * a, d + 8 * b)) || []) { const r = Math.hypot(t.x - s, -t.z - d); if (r < t.r + (t.post ? 0.8 : 1)) c += 900; else if (t.kind === 3 && r < 0.75 * t.w + 0.5) c += 5; } return c; };
  let was = new Float64Array(N); const from = []; E.forEach(([s, d, a, b], i) => { const now = new Float64Array(N), w = new Uint8Array(N); for (let j = 0; j < N; j++) { let m = 1e9; for (let q = Math.max(0, j - 3); q <= Math.min(N - 1, j + 3); q++) { const c = i ? was[q] + 0.7 * (q - j) ** 2 : 0; if (c < m) { m = c; w[j] = q; } } now[j] = m + 0.05 * (at(j) - off(s, d)) ** 2 + 3 * Math.max(0, 4 - at(j)) + cost(s + a * at(j), d + b * at(j)); } from.push(w); was = now; });
  let j = was.indexOf(Math.min(...was)); const O = new Float64Array(E.length); for (let i = E.length - 1; i >= 0; i--) { O[i] = at(j); j = from[i][j]; } for (let r = 0; r < 2; r++) for (let i = 1; i < O.length - 1; i++) O[i] = (O[i - 1] + 2 * O[i] + O[i + 1]) / 4;
  const X = [], Z = [], U = [0]; E.forEach(([s, d, a, b], i) => { X.push(s + a * O[i]); Z.push(-d - b * O[i]); if (i) U.push(U[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])); }); return { E, X, Z, U, n: E.length - 1, kin: E.kin };
}

export class Warden {
  constructor({ world, truck, foot, S, trees = [], posts = null, outside = () => [], busy = () => false, seed = 1991 }) {
    const P = (posts || trees.map((t) => ({ x: t.x, z: t.z, r: t.kind === 3 ? 0.6 * t.w : t.r, bush: t.kind === 3 }))).map((p) => ({ x: p.x, z: p.z, r: p.bush ? 0 : p.r, g: p.bush ? 0.8 * p.r : p.r, post: 1 }));      // g: with the bushes. She walks round them, but on a charge she goes through
    Object.assign(this, { w: world, truck, foot, S, outside, busy, R: rng(seed), trees, news: [], T: 0, wood: new Roam({ posts: P, box: [-80, -160, 1720, 160] }) }); this.trails = edges().map((E) => trail(E, trees, posts ? P.filter((p) => p.r > 0.2 && (Math.abs(p.z) > 48 || p.x < 28)) : [])); this.beside = []; this.reset();
  }
  reset() { Object.assign(this, { here: false, k: 0, u: 0, x: 0, y: 0, z: -300, yaw: 0, v: 0, back: 0, state: GRAZE, t: 0, hits: 0, calm: 0, lead: 5.5, ph: 0, L: 0.6, lift: 0, run: 0, turned: 0, look: 0, low: 0, graze: 1, toss: 0, paw: 0, pawing: 0, shake: 0, sx: 0, sz: 0, rest: 0, puff: 0, idle: 2, b: null, q: null, scare: null, gone: 0, beaten: 0, late: 0, lost: 0, dodge: null, asked: 0, spot: null, side: 1, done: false, facing: false, held: 0, path: { x: 0, z: 0, side: 1, round: 0, off: 0, next: 0, late: 0, due: 0, wx: 0, wz: 0, esc: 0, way: 0 } }); this.news.length = 0; }
  say(what, a = 1, x = this.x, y = this.y, z = this.z) { if (this.news.length < 40) this.news.push({ what, a, x, y, z }); }
  go(state) { this.state = state; this.t = 0; }

  // ---------- what she sees ----------
  /** The nearest place on the edge: which trail, which point of it, how far off. */
  nearest(x, z) { let e = 1e18, k = 0, i = 0; this.trails.forEach(({ E, n }, a) => { for (let b = 0; b <= n; b += 4) { const r = (E[b][0] - x) ** 2 + (E[b][1] + z) ** 2; if (r < e) { e = r; k = a; i = b; } } }); const { E, n } = this.trails[k]; for (let b = Math.max(0, i - 4); b <= Math.min(n, i + 4); b++) { const r = (E[b][0] - x) ** 2 + (E[b][1] + z) ** 2; if (r < e) { e = r; i = b; } } return { k, i, e: Math.sqrt(e) }; }
  /** Whoever matters: the truck, or whoever is out on foot. deep: how far past the edge, m (less than nothing inside), out: how fast that way, m/s, along: how fast along it, must: how much further out it gets whatever the driver does now, brake or turn away. */
  sense() {
    const { truck: T, foot: F, S } = this, on = S.mode === 'foot', q = this.q ||= {}, sp = on ? 0 : Math.hypot(T.v[0], T.v[2]); q.on = on; q.x = on ? F.x : T.p[0]; q.z = on ? F.z : T.p[2]; q.vx = on ? 0 : T.v[0]; q.vz = on ? 0 : T.v[2]; q.sp = sp; q.deep = -1e9;
    if (on) { const [e, a, b] = thicket(F.x, -F.z); q.deep = e; q.ns = a; q.nd = b; } else { const [w, , , r, f] = T.S.boxes[0]; for (const x of [-w, w]) for (const z of [r, f]) { const p = T.point([x, 0, z]), [e, a, b] = thicket(p[0], -p[2]); if (e > q.deep) { q.deep = e; q.ns = a; q.nd = b; } } }
    q.out = q.nd * q.vz - q.ns * q.vx; q.along = q.nd ? q.vx : -q.vz; const k = sp > 0.5 ? clamp(q.out / sp, 0, 1) : 0; q.must = sp * sp * Math.min(1 - Math.sqrt(1 - k * k), k / 2) / SHE.grip; q.up = T.R[4]; return q;
  }
  /** Whether anybody would see her at that place. */
  seen(x, z) { const E = this.eye; if (!E) return false; const a = x - E.x, b = z - E.z, r = Math.hypot(a, b); if (r > E.far) return false; return r < 9 || (a * E.c + b * E.s) / r > Math.cos(E.half + 0.05 + 2 / r); }
  /** How far past the edge somebody may be before she comes. She has less and less patience with one who has tried before; but on a course one may get off the line, or go round something on the outside: there she waits until it is no mistake any more. */
  get trip() { return this.busy() ? 2.6 : -Math.min(2.4, 0.9 * this.hits); }
  /** Whom she would hurt: then she only threatens. */
  get spares() { const { truck: T } = this; return T.R[4] < 0.55 || !!T.lineSet || this.outside().some((p) => Math.hypot(p.x - T.p[0], p.z - T.p[2]) < 5) || !!T.man; }

  // ---------- every picture ----------
  think(dt, eye) {
    this.eye = eye; if (dt <= 0) return; this.T += dt; this.t += dt; const { S } = this, q = this.sense(), play = S.mode === 'drive' || S.mode === 'foot'; if ((this.calm += dt) > 45 && this.hits) { this.hits--; this.calm = 20; } this.shake = Math.max(0, this.shake - dt); this.toss += ((this.state === BLOW ? 1 : 0) - this.toss) * Math.min(1, dt * (this.state === BLOW ? 11 : 3)); if (this.back > 0) { const m = Math.min(this.back, 9 * dt); this.x -= Math.cos(this.yaw) * this.back * dt; this.z += Math.sin(this.yaw) * this.back * dt; this.back -= m; }
    const st = this.state; if (st === CHARGE || st === BLOW) this.rush(dt, q); else if (st === BLUFF) this.bluff(dt, q); else if (st === STAND) this.stand(dt, q, play); else if (st === HOME) this.home(dt, q, play); else this.mind(dt, q, play);
    if (this.dodge) { const D = this.dodge, k = Math.min(1, dt / D.t); this.x += D.x * D.m * k; this.z += D.z * D.m * k; D.m *= 1 - k; if ((D.t -= dt) <= 0) this.dodge = null; } this.feet(dt); this.keep(dt); this.leaves(dt);
  }
  /** Where she wants to be: where he is on his way out, or beside him and a little ahead, the further the more room there is between them. */
  wish(q) {
    const t = q.out > 0.8 && q.deep < 0 ? clamp(-q.deep / q.out, 0, 8) : 0, N = this.nearest(q.x + clamp(q.vx * t, -130, 130), q.z + clamp(q.vz * t, -130, 130)), { E, U, n } = this.trails[N.k], i = N.i, a = E[Math.max(0, i - 1)], b = E[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, along = (q.vx * (b[0] - a[0]) - q.vz * (b[1] - a[1])) / l; const side = clamp(-q.deep, 0, 26) + SHE.off, waits = Math.abs(along) < 1.2 && q.deep > -15, lead = waits ? this.stage(N.k, U[i], q) : Math.abs(along) > 1.2 ? Math.sign(along) * clamp(1.9 * side - 7, 7, Math.max(12, 28 - Math.abs(along))) : Math.sign(this.lead) * (q.on ? 8.5 : 5.5); this.lead += clamp(lead - this.lead, -0.12, 0.12);      // so far ahead that he sees her: his eyes are seven metres behind him, and take in some 37 degrees to either side. A fast one leaves further on than where he turns: beside him she is nearer to that
    return { k: N.k, u: clamp(U[i] + this.lead * (t > 0 ? 0.6 : 1), 0, U[n]), t, along, e: N.e };
  }
  /** Somebody stands before the edge: she warns him where he can see her, from beside him rather than straight ahead, and not from behind a trunk or a thick bush. Metres along her trail from u. */
  stage(k, u, q) {
    if ((this.asked = (this.asked ?? 0) - 1) > 0) return this.spot ?? this.lead; this.asked = 75; const E = this.eye || { x: q.x, z: q.z, c: 1, s: 0, half: 3 }, [cx, cz] = this.at(k, clamp(u, 0, this.trails[k].U[this.trails[k].n])), mx = (E.x + cx) / 2, mz = (E.z + cz) / 2, far = Math.hypot(cx - E.x, cz - E.z) / 2 + 9, L = this.trees.filter((t) => Math.abs(t.x - mx) < far && Math.abs(t.z - mz) < far); let best = 1e9, b = this.lead;
    for (let l = -9; l <= 9; l += 1.5) { const v = u + l; if (v < 0 || v > this.trails[k].U[this.trails[k].n]) continue; const [x, z] = this.at(k, v), dx = x - E.x, dz = z - E.z, D = Math.hypot(dx, dz) || 1; let c = 0.05 * Math.abs(l - this.lead) + 0.07 * Math.abs(Math.abs(l) - 5) + ((dx * E.c + dz * E.s) / D < Math.cos(Math.max(0.2, E.half - 0.12)) ? 1.2 : 0); for (const t of L) { const f = ((t.x - E.x) * dx + (t.z - E.z) * dz) / D, o = Math.abs((t.x - E.x) * dz - (t.z - E.z) * dx) / D; if (f < 1 || f > D - 0.8) continue; c += t.kind === 3 ? (o < 0.55 * t.w + 0.5 ? clamp((t.h - 0.9) / 1.6, 0, 1) : 0) : o < t.r + 0.9 ? 0.9 : 0; } if (c < best) { best = c; b = l; } }
    return (this.spot = b);
  }
  at(k, u) { const { U, X, Z, n } = this.trails[k]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (U[m] > u) b = m; else a = m; } const f = clamp((u - U[a]) / (U[b] - U[a] || 1), 0, 1); return [lerp(X[a], X[b], f), lerp(Z[a], Z[b], f), Math.atan2(-(Z[b] - Z[a]), X[b] - X[a])]; }
  /** A place on her trail, or so many metres further out, where nothing stands. */
  place(u, away) { const p = this.at(this.k, u), [, , a, b] = this.trails[this.k].E[this.i ?? 0] || [0, 0, 0, 0]; if (away) for (const e of [away, 3, 6, 1.5]) { const x = p[0] + a * e, z = p[1] - b * e; if (this.wood.stands(x, z, 0.8, this.wood.at(x, z), 1)) return [x, z]; } return p; }
  /** She is somewhere else, where nobody looks just now: as near as can be to where she wants to be. Returns whether there is such a place that is better than where she is. */
  leap(W) {
    const { U, n } = this.trails[W.k], now = this.here && this.k === W.k ? Math.abs(this.u - W.u) : 1e9, q = this.q; for (let r = 0; r < Math.min(150, now - 10); r += 3) for (const e of W.along < 0 ? [-1, 1] : [1, -1]) { const u = W.u + e * r; if (u < 0 || u > U[n]) continue; const [x, z, yaw] = this.at(W.k, u); if (Math.hypot(x - q.x, z - q.z) < 13 || this.seen(x, z)) continue; Object.assign(this, { here: true, k: W.k, u, x, z, y: this.w.height(x, z), yaw: e > 0 ? turn(yaw + Math.PI) : yaw, v: 0, back: 0, lift: 0, run: 0, hx: 1e9 }); this.beside.length = 0; return true; } return false;
  }
  /** At her border: she grazes, walks along, stands and warns, and if it has to be she goes. */
  mind(dt, q, play) {
    const W = this.wish(q), gap = -q.deep, near = play && gap < SHE.near + 2.2 * Math.max(0, q.out), soon = near || (play && (gap < 46 || (W.t > 0 && W.t < 6))); if (soon && (!this.here || !this.seen(this.x, this.z)) && (!this.here || this.k !== W.k || Math.abs(this.u - W.u) > 16)) { if ((this.late -= dt) < 0) { this.late = 0.1; this.leap(W); } } if (!this.here) return;
    this.state = near ? WATCH : GRAZE; const mine = this.k === W.k, d = mine ? W.u - this.u : 0, far = Math.abs(d); if (near && play && (mine || (this.trails[this.k].kin === this.trails[W.k].kin && Math.hypot(q.x - this.x, q.z - this.z) < 45)) && this.leaving(q)) return;
    const spot = (u) => this.place(u, q.on ? 4.5 : 0), move = mine && soon && far > (this.v > 0.3 ? 0.9 : 2.4) && !(this.pawing > 0 && far < 5), [sx, sz] = q.on && mine && !move ? spot(this.u) : [this.x, this.z];      // from somebody on foot she keeps more of a distance: she needs it for her run
    if (move) {      // along her trail, as fast as it takes to be there in time
      const time = W.t > 0 ? Math.max(0.5, W.t - 1.3) : near ? 2.4 : 9; let want = clamp(far / time + (near && Math.sign(W.along) === Math.sign(d) ? Math.abs(W.along) : 0), 1.1, near ? SHE.top : W.t > 0 ? SHE.top : 1.5); if (want > 1.7 && want < 2.7) want = this.v > 2 ? 2.7 : 1.6; want = Math.min(want, 0.9 + 1.1 * far + (near && Math.sign(W.along) === Math.sign(d) ? Math.abs(W.along) : 0)); const [x, z] = spot(this.u + Math.sign(d) * Math.min(far, 2.2 + 0.32 * this.v)); this.walk(x, z, want, dt); this.graze = 0; this.pawing = 0; this.rest = 0.5;
    } else if (near && Math.hypot(sx - this.x, sz - this.z) > (this.v > 0.3 ? 0.6 : 2)) { this.walk(sx, sz, 1.4, dt); this.graze = this.pawing = 0; } else { this.v = Math.max(0, this.v - 5 * dt); if (near) this.warn(dt, q); else this.feed(dt); }
    this.along(); this.gaze(q, near ? 1.05 : 0); this.low += ((near && gap < 9 && !move ? 0.35 : 0) - this.low) * Math.min(1, 3 * dt); if (near && (this.puff -= dt) < 0) { this.puff = this.v > 6 ? 0.36 : 3.4 + 4 * this.R(); this.say(this.v > 6 ? 'puff' : gap < 9 && this.R() < 0.4 ? 'growl' : 'snort', this.v > 6 ? 0.6 : 0.8); }
  }
  /** Whether he is going over the edge, or is over it already: then she goes, so that she meets him a metre or two outside of it. A slow one she sees coming half a second before, and stops if he does. */
  leaving(q) {
    if (q.on) { if (q.deep < 0.2 && Math.hypot(q.x - this.x, q.z - this.z) > 7) return false; this.go(BLUFF); this.say('snort', 1); return true; } const trip = this.trip, over = q.deep > trip, will = q.out > 1.2 && q.deep + q.must > trip + 0.5, soon = !this.busy() && q.out > 0.4 && q.deep + 0.5 * q.out > trip; if (!over && !will && !soon) return false;
    if (this.beaten > 1 && this.truck.S.mass > SHE.heavy) return false; const his = clamp((1.6 - q.deep) / Math.max(0.12, q.out), 0, 4), D = Math.max(0, Math.hypot(q.x + q.vx * his - this.x, q.z + q.vz * his - this.z) - SHE.reach - 1.6); if (!over && !soon && this.time(D) < his - 0.15) return false;
    if (this.spares) { this.go(BLUFF); return true; } this.go(CHARGE); this.rest = 0; this.lost = 0; this.pawing = 0; this.say('snort', 1); return true;
  }
  /** How long she takes for so many metres from the speed she has. */
  time(D) { const v = Math.max(0, this.v), a = SHE.push * 0.85, m = (SHE.top ** 2 - v * v) / (2 * a); return D < m ? (Math.sqrt(v * v + 2 * a * D) - v) / a : (SHE.top - v) / a + (D - m) / SHE.top; }
  /** She stands, turned to him, and says so: paws the ground, snorts, tosses her head. Closer than some ten metres from the edge she does it in earnest. */
  warn(dt, q) {
    const to = Math.atan2(-(q.z - this.z), q.x - this.x), r = turn(to - this.yaw), close = -q.deep < 10; this.graze += ((!close && this.rest < -9 && q.sp < 0.5 ? 1 : 0) - this.graze) * Math.min(1, 1.5 * dt); this.rest -= dt; if (Math.abs(r) > (this.facing ? 0.12 : 0.45)) { this.facing = true; this.face(to, close ? 2.2 : 1.3, dt); } else this.facing = false;
    if (this.pawing > 0) { this.pawing -= dt; const was = this.paw; this.paw = (this.paw + dt / 0.72) % 1; if (was < 0.35 && this.paw >= 0.35) this.say('paw', 0.8); if (this.pawing <= 0) this.paw = 0; } else if (close && !this.facing && (this.idle -= dt) < 0) { this.idle = 1.4 + 2.2 * this.R(); if (this.R() < 0.68) { this.pawing = 0.72 * Math.round(2 + 2 * this.R()); this.side = this.R() < 0.5 ? -1 : 1; } else { this.shake = 0.9; this.say('shake', 0.7); } }
  }
  /** Nobody near: she browses, looks up now and then, takes a few steps. */
  feed(dt) { this.pawing = this.paw = 0; if ((this.idle -= dt) < 0) { this.idle = 4 + 8 * this.R(); this.mood = this.R() < 0.72 ? 1 : 0; } this.graze += ((this.mood ?? 1) - this.graze) * Math.min(1, 1.2 * dt); }

  // ---------- how she moves ----------
  face(to, rate, dt) { const y = clamp(turn(to - this.yaw), -rate * dt, rate * dt); this.yaw = turn(this.yaw + y); this.turned = y / dt; }
  /** Which way she really goes who has so many metres before her in the direction to: round trunks and boulders, and round bushes as well as long as that leads anywhere (soft: 1), and round whoever is out on foot. If she does not get on for a second, to where there is most room (roam.js). */
  round(to, far, dt, soft) {
    const o = this.path, W = this.wood; o.x = this.x; o.z = this.z; if (o.round > 0) o.round -= dt; o.due += Math.abs(this.v) * dt; if ((o.late += dt) > 1) { if (o.due > 0.5 && Math.hypot(o.x - o.wx, o.z - o.wz) < 0.35 * o.due) { o.way = W.open(o, to, 7, 0.6, W.at(o.x, o.z)); o.esc = 0.9; } o.late = o.due = 0; o.wx = o.x; o.wz = o.z; } if (o.esc > 0) { o.esc -= dt; to = o.way; far = 7; }
    if ((o.next -= dt) < 0) { const need = Math.min(far, 2.4 + 0.55 * this.v), L = W.at(o.x, o.z); let e = to, him = null; if (soft && this.q?.on && this.state !== BLUFF) { him = this.him ||= [{ x: 0, z: 0, room: 3.6 }]; him[0].x = this.q.x; him[0].z = this.q.z; } if (need > 0.4) { e = W.way(o, to, need, 0.62, L, soft, him); if (soft && W.far < 0.5 * need) e = W.way(o, to, need, 0.62, L, 0, him); } o.next = 0.05; o.off = turn(e - to); } return turn(to + o.off);
  }
  walk(x, z, want, dt) { const to = this.round(Math.atan2(-(z - this.z), x - this.x), Math.hypot(x - this.x, z - this.z), dt, 1), r = Math.abs(turn(to - this.yaw)); this.face(to, lerp(2.6, 1.9, clamp(this.v / 9, 0, 1)), dt); if (r > 0.9) want = Math.min(want, r > 1.8 ? 0.25 : 1.4); this.v += clamp(want - this.v, -9 * dt, SHE.push * 0.8 * dt); this.x += Math.cos(this.yaw) * this.v * dt; this.z -= Math.sin(this.yaw) * this.v * dt; }
  /** Which metre of her trail she is on. */
  along() { const { X, Z, U, n } = this.trails[this.k]; let i = Math.min(n, Math.max(0, this.i ?? 0)); if (!(Math.abs((U[i] ?? 1e9) - this.u) < 12)) { i = 0; while (i < n && U[i] < this.u) i++; } let e = 1e9, b = i; for (let j = Math.max(0, i - 8); j <= Math.min(n, i + 8); j++) { const r = (X[j] - this.x) ** 2 + (Z[j] - this.z) ** 2; if (r < e) { e = r; b = j; } } this.i = b; const c = Math.max(0, b - 1), d = Math.min(n, b + 1), l = Math.hypot(X[d] - X[c], Z[d] - Z[c]) || 1; this.u = clamp(U[b] + ((this.x - X[b]) * (X[d] - X[c]) + (this.z - Z[b]) * (Z[d] - Z[c])) / l, 0, U[n]); }
  gaze(q, most) { const r = turn(Math.atan2(-(q.z - this.z), q.x - this.x) - this.yaw); this.look += (clamp(r, -most, most) - this.look) * 0.09; }
  /** Her stride: how long it is, how far on in it she is, and which gait: 0 a walk, 0.5 a trot, 1 a gallop. */
  feet(dt) {
    const v = Math.max(Math.abs(this.v), this.back, Math.min(0.8, Math.abs(this.turned) * 0.5)), on = v > 0.08, g = v < 1.95 ? 0 : v < 6.4 ? 0.5 : 1, r = this.run; this.run += clamp(g - r, -1.8 * dt, 2.4 * dt); const long = r < 0.5 ? lerp(0.80 + 0.60 * v, 1.20 + 0.29 * v, r * 2) : lerp(1.20 + 0.29 * v, 1.95 + 0.18 * v, r * 2 - 1); this.lift += clamp((on ? 1 : 0) - this.lift, -3.5 * dt, 5 * dt); this.turned *= 0.7;
    if (on) { this.L += (long - this.L) * Math.min(1, 7 * dt); const was = this.ph; this.ph = (this.ph + (this.back > 0.1 && this.v < 0.1 ? -1 : 1) * v * dt / Math.max(0.3, this.L) + 1) % 1; const n = r > 0.7 ? 3 : r > 0.25 ? 2 : 4; if (v > 0.5 && Math.floor(was * n) !== Math.floor(this.ph * n)) this.say('step', clamp(v / 11, 0.08, 1)); }
    const H = this.w.height.bind(this.w), h = H(this.x, this.z); if (!(Math.abs(this.x - this.hx) + Math.abs(this.z - this.hz) < 0.4)) { const e = 0.85, l = H(this.x - e, this.z), m = H(this.x + e, this.z), a = H(this.x, this.z - e), b = H(this.x, this.z + e); this.hx = this.x; this.hz = this.z; this.gx = clamp((m - l) / (2 * e), -0.6, 0.6); this.gz = clamp((b - a) / (2 * e), -0.6, 0.6); this.mean = (l + m + a + b) / 4 - h; } const k = 1 - Math.exp(-9 * dt); this.sx += (this.gx - this.sx) * k; this.sz += (this.gz - this.sz) * k; const y = h + clamp(this.mean, -0.12, 0.12); this.y = Math.abs(y - this.y) > 2 ? y : y > this.y ? lerp(this.y, y, 1 - Math.exp(-16 * dt)) : Math.max(y, this.y - Math.max(2.5, 0.9 * v) * dt);
  }
  /** Nobody ever drives through her, nor does she walk through trunks. */
  keep(dt) {
    const T = this.truck, c = Math.cos(this.yaw), s = Math.sin(this.yaw); if (this.state !== BLOW && this.state !== CHARGE && Math.abs(T.p[0] - this.x) < 5.5 && Math.abs(T.p[2] - this.z) < 5.5) for (const a of [0.95, 0, -0.95]) { const x = this.x + c * a, z = this.z - s * a, m = T.toBody([x - T.p[0], 0.2, z - T.p[2]]); if (!inside(T.S, [m[0], 0, m[2]], 0.62)) continue; const u = x - T.p[0], w = z - T.p[2], l = Math.hypot(u, w) || 1, f = Math.max(5, 1.3 * Math.hypot(T.v[0], T.v[2])) * dt; this.x += u / l * f; this.z += w / l * f; }
    if ((this.near2 = (this.near2 || 0) - dt) < 0) { this.near2 = 0.4; this.beside = this.trees.filter((t) => Math.abs(t.x - this.x) < 12 && Math.abs(t.z - this.z) < 12); } if (this.state !== BLOW) { const L = this.wood.at(this.x, this.z), o = this.spare ||= {}, fast = this.v > 3; let u = 0, w = 0; if (L.length) for (const a of [0, 0.95, -0.95]) { const x = this.x + c * a, z = this.z - s * a; o.x = x + u; o.z = z + w; if (this.wood.out(o, a && fast ? 0.35 : 0.5, L) > 0) { u = o.x - x; w = o.z - z; } } const l = Math.hypot(u, w); if (l > 0) { const k = Math.min(1, Math.max(3, 1.3 * Math.abs(this.v)) * dt / l); this.x += u * k; this.z += w * k; } }      // from chest to rump
  }
  /** Bushes she breaks through. */
  leaves(dt) { if (this.v < 2.6 || (this.gone -= dt * this.v) > 0) return; for (const t of this.beside) if (t.kind === 3 && Math.hypot(t.x - this.x - Math.cos(this.yaw) * 0.9, t.z - this.z + Math.sin(this.yaw) * 0.9) < 0.55 * t.w + 0.45) { this.gone = 0.9; this.say('bush', clamp(this.v / 10, 0.2, 1), t.x, t.y + 0.55 * t.h, t.z); return; } }

  // ---------- the charge ----------
  rush(dt, q) {
    this.low += (1 - this.low) * Math.min(1, 7 * dt); this.graze = 0; this.look *= 1 - Math.min(1, 6 * dt); if (this.state === CHARGE) { if ((this.puff -= dt) < 0) { this.puff = 0.33; this.say('puff', 1); }
      // he has thought better of it, or stands before the edge: she breaks off in a cloud of dust, and never follows anybody into the land
      this.lost = (q.deep + q.must < this.trip - 1.2 && q.out < 0.6) || (q.deep < this.trip - 0.1 && q.out < 0.3) ? this.lost + dt : 0; if (this.lost > 0.12 || this.t > 4.5 || thicket(this.x, -this.z)[0] < -3.5 || this.spares) { this.say('skid', 0.9); this.go(STAND); this.rest = 1.2; } }
  }
  /** Every step of the physics. */
  tick(h) { if (this.state === CHARGE) this.dash(h); else if (this.state === BLOW) this.shove(h); if (this.held > 0) this.steady(h); }
  /** At him: to where the two will meet, a metre and a half outside of the edge as long as he is not that far, and in a bow from outside, so that the blow throws him back into the land and not along its edge. */
  dash(h) {
    const T = this.truck, q = this.q, his = q.out > 0.8 && q.deep < 1.6 ? (1.6 - q.deep) / q.out : 0, far = (t) => Math.hypot(T.p[0] + T.v[0] * t - this.x, T.p[2] + T.v[2] * t - this.z) - SHE.reach - 1.2; let t = this.time(Math.max(0, far(0))); t = this.time(Math.max(0, far(t))); t = Math.min(2.2, Math.max(t, his));
    const ox = -q.ns, oz = q.nd, u = T.p[0] + T.v[0] * t - this.x, w = T.p[2] + T.v[2] * t - this.z, off = Math.abs(u * oz - w * ox), bow = clamp(0.42 * off - 0.5, 0, 3.2), to = this.round(Math.atan2(-(w + oz * bow), u + ox * bow), Math.hypot(u, w) - SHE.reach - 1.4, h, 0), r = turn(to - this.yaw), rate = lerp(5.2, 2.6, clamp(this.v / SHE.top, 0, 1)) * h; this.yaw = turn(this.yaw + clamp(r, -rate, rate));
    const most = Math.abs(r) > 1.1 ? 2.5 : SHE.top; this.v += clamp(most - this.v, -14 * h, SHE.push * (1 - 0.35 * (this.v / SHE.top) ** 2) * h); this.x += Math.cos(this.yaw) * this.v * h; this.z -= Math.sin(this.yaw) * this.v * h;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), y = SHE.high - T.S.cg; for (const [a, b] of [[SHE.reach, 0], [SHE.reach - 0.35, 0.22], [SHE.reach - 0.35, -0.22], [SHE.reach - 0.8, 0]]) { const m = T.toBody([this.x + c * a + s * b - T.p[0], 0, this.z - s * a + c * b - T.p[2]]); m[1] = y; if (inside(T.S, m, 0.05)) return this.strike(m, c, -s); }
  }
  /** Her horn is in the metal. m: where, seen from the truck. fx, fz: the way she runs. */
  strike(m, fx, fz) {
    const T = this.truck, q = this.q, S = T.S, [w, , , r, f] = S.boxes[0], e = [w - m[0], w + m[0], f - m[2], m[2] - r], i = e.indexOf(Math.min(...e)), at = [i === 0 ? w : i === 1 ? -w : clamp(m[0], -w + 0.12, w - 0.12), m[1], i === 2 ? f : i === 3 ? r : clamp(m[2], r + 0.15, f - 0.15)], ix = q.ns, iz = -q.nd, a = 0.45, l = Math.hypot(fx * (1 - a) + ix * a, fz * (1 - a) + iz * a) || 1, n = [(fx * (1 - a) + ix * a) / l, (fz * (1 - a) + iz * a) / l], M = S.mass + 2 * S.axleMass, v = T.velAt(at), hard = Math.max(2, this.v * (fx * n[0] + fz * n[1]) - v[0] * n[0] - v[2] * n[1]);
    this.b = { r: at, n, M, side: i < 2, hard, t: 0, slow: Math.max(0, -(T.v[0] * n[0] + T.v[2] * n[1])), v0: this.v, lift: 0.92 + 0.22 * this.R(), down: this.fall(n), more: 0.35 * clamp(q.deep - 3, 0, 6), luck: this.R() < 0.05 ? 0.2 : 1 }; this.held = 2.8; this.hits++; this.calm = 0; const deep = clamp(0.55 + 0.03 * hard, 0.6, 0.95), way = [n[0], 0.15, n[1]];
    if (S.mass > SHE.heavy) { const j = 1.3 * SHE.mass * this.v * 240; (T.extra ||= []).push({ f: [n[0] * j, 0, n[1] * j], r: at }); T.bump('body', 1, at); T.mark(at, 0, 0.5, 0, way); this.say('clang', 1, ...T.point(at)); this.back = 4.2; this.v = 0; this.beaten++; this.go(STAND); this.rest = 3.4; this.shake = 1.6; return; }
    // tin gives where the horn goes in, tears upwards as she lifts her head, and the wing beside it folds. Before a wheel there is none at that height: the horn slides up to the edge of the arch and catches above it
    const y = at[1] + (i < 2 ? 0.20 * Math.max(...[S.zF, S.zR].map((z) => smooth(0.66, 0.46, Math.abs(at[2] - z)))) : 0); T.mark([at[0], y, at[2]], deep, 0.7, 0, way); T.mark([at[0], y + 0.20, at[2]], 0.45 * deep, 0.6, 1, way); T.bump('body', 1, at); T.hurt(3.2 + 0.35 * hard); T.knock = 1; (T.holes ||= []).push([at[0], y + S.cg, at[2], 0.045, ...T.toBody([fx, 0, fz])]); this.say('ram', clamp(0.5 + hard / 24, 0.6, 1), ...T.point(at)); this.go(BLOW);
  }
  /** How steeply the land falls the way she pushes, 0 on the level: downhill he goes further by himself, and over sooner. */
  fall(n) { const T = this.truck, H = (a) => this.w.height(T.p[0] + n[0] * a, T.p[2] + n[1] * a); return clamp((H(-1) - H(5)) / 6, 0, 0.4); }
  /** The blow: a tenth of a second in which metal gives and both come to one speed; then she drives on with all four legs and her head under it. Her horn holds him: what speed he had along the edge goes as well. The lift takes weight off his tyres, so he slides the further. When he leans too far she pushes lower down and lifts no more, as if she knew. more: further out than three metres she pushes the harder, or it would take her half a dozen blows to have him back inside. */
  shove(h) {
    const T = this.truck, b = this.b, { r, n, M } = b, t = (b.t += h), R = T.R, go = T.v[0] * n[0] + T.v[2] * n[1], slip = T.v[2] * n[0] - T.v[0] * n[1], tip = R[1] * n[0] + R[7] * n[1], rate = b.side ? T.om[2] * Math.sign(r[0]) : -T.om[0] * Math.sign(r[2]), want = (b.side ? 6.5 : r[2] > 0 ? 6.0 : 7.2) * (1 - 1.5 * b.down) + b.more, most = (t < 0.11 ? 5.2 : t < 0.45 ? 2.5 : 1.7) * G * M * smooth(0, 0.018, t) + b.slow * M * 2.2, f = clamp(26 * M * (want - go), 0, most), g = clamp(-7 * M * slip, -0.45 * most, 0.45 * most), calm = 1 - (b.side ? smooth(0.18, 0.42, tip + 0.16 * Math.max(0, rate)) : smooth(0.06, 0.20, tip + 0.22 * Math.max(0, rate))), up = (b.side ? 0.56 : r[2] > 0 ? 0.34 : 0.26) * (1 - 2 * b.down) * M * G * b.lift * smooth(0.03, 0.14, t) * (1 - smooth(0.34, 0.52, t)) * calm, low = smooth(0.10, 0.34, tip + 0.14 * rate);
    (T.extra ||= []).push({ f: [n[0] * f - n[1] * g, up, n[1] * f + n[0] * g], r: [r[0] * (b.side ? 1 : 0.55), lerp(r[1], -T.S.cg + 0.42, low), r[2] * (b.side ? 0.45 : 1)] });
    const p = T.point(r), v = T.velAt(r), to = Math.atan2(-n[1], n[0]); this.yaw = turn(this.yaw + clamp(turn(to - this.yaw), -1.6 * h, 1.6 * h)); const reach = SHE.reach - 0.16 * smooth(0, 0.3, t); this.x += (p[0] - Math.cos(this.yaw) * reach - this.x) * Math.min(1, 60 * h); this.z += (p[2] + Math.sin(this.yaw) * reach - this.z) * Math.min(1, 60 * h); this.v = clamp(v[0] * Math.cos(this.yaw) - v[2] * Math.sin(this.yaw), -4, 8);
    if (t > 0.66 || (t > 0.3 && go > want * 0.97) || T.R[4] < 0.45) { this.go(STAND); this.v = Math.min(this.v, 3.4); this.rest = 2.0 + 1.2 * this.R(); this.shake = 0; this.say('skid', 0.7); }
  }
  /** For some seconds after a blow a hand steadies him as he slides over rough ground, or one in three would end on his side, and some on their noses. Nothing real does that (ASSUMED, for the fun of it); now and then it is not there. */
  steady(h) {
    const T = this.truck, { M, luck, down } = this.b, up = [T.R[1], T.R[4], T.R[7]], roll = Math.atan2(T.R[3], T.R[4]), nod = Math.asin(clamp(T.R[5], -1, 1)), lift = (f, r) => (T.extra ||= []).push({ f: up.map((e) => e * f), r }, { f: up.map((e) => -e * f), r: r.map((e) => -e) }); this.held -= h; if (T.R[4] < 0.3) return;
    if (Math.abs(roll) > 0.12) lift(-clamp(((13 + 30 * down) * Math.sign(roll) * smooth(0.12, 0.42, Math.abs(roll)) + (5.5 + 8 * down) * T.om[2]) * M / 2.8 * luck / 1.4, -11 * M, 11 * M), [0.7, 0, 0]);
    if (Math.abs(nod) > 0.26) lift(-clamp((26 * Math.sign(nod) * smooth(0.26, 0.60, Math.abs(nod)) - 9 * T.om[0]) * M / 2.8 * luck / 2.4, -9 * M, 9 * M), [0, 0, 1.2]);
  }
  /** Afterwards: she stops, shakes her head, looks after him, and goes home. Whoever comes again finds her still there. */
  stand(dt, q, play) {
    const was = this.v; this.v = Math.max(0, this.v - 11 * dt); this.x += Math.cos(this.yaw) * (was + this.v) / 2 * dt; this.z -= Math.sin(this.yaw) * (was + this.v) / 2 * dt; this.low += (0.1 - this.low) * Math.min(1, 3 * dt); this.graze = 0; this.gaze(q, 1); if (this.t > 0.5 && this.t - dt <= 0.5) { this.shake = Math.max(this.shake, 1.3); this.say('shake', 1); } if (this.t > 0.9 && (this.puff -= dt) < 0) { this.puff = 1.1 + this.R(); this.say('snort', 0.9); }
    if (play && this.t > 1.1 && this.again(q)) return; if (this.t > (this.rest || 2)) this.go(HOME);
  }
  /** He tries it once more while she is still out here. */
  again(q) { const e = thicket(this.x, -this.z)[0]; if (!q.on && q.deep > this.trip && e > q.deep + 0.5 && !(this.beaten > 1 && this.truck.S.mass > SHE.heavy)) { this.go(this.spares ? BLUFF : CHARGE); this.lost = 0; this.say('snort', 1); return true; } return false; }
  /** Back to her trail, at a trot. */
  home(dt, q, play) {
    const N = this.nearest(this.x, this.z), { U, n } = this.trails[N.k]; this.k = N.k; this.u = clamp(U[N.i], 0, U[n]); this.i = N.i; const [x, z] = this.at(this.k, this.u), d = Math.hypot(x - this.x, z - this.z); this.low += (0 - this.low) * Math.min(1, 2 * dt); this.graze = 0; this.gaze(q, 0.7); if (play && this.again(q)) return; if (d < 1.6 || this.t > 9) { this.go(WATCH); this.rest = 0; return; } this.walk(x, z, Math.min(3.4, 0.8 + 1.2 * d), dt);
  }

  // ---------- somebody on foot, or a truck she spares ----------
  /** She comes at him as if she meant it, and stops three metres off in a cloud of dust. Nobody is ever touched: whoever is out there walks some steps back (steps()). */
  bluff(dt, q) {
    const gap = q.on ? 3.1 : 5.4, dx = q.x - this.x, dz = q.z - this.z, d = Math.hypot(dx, dz) - SHE.reach, stop = this.v * this.v / 30; this.low += ((this.done ? 0.2 : 0.8) - this.low) * Math.min(1, 6 * dt); this.graze = 0; this.look *= 0.9;
    if (!this.done && d > gap + stop && this.t < 4) { this.walk(q.x, q.z, SHE.top * 0.8, dt); this.v = Math.min(SHE.top, this.v + 2.5 * dt); if ((this.puff -= dt) < 0) { this.puff = 0.33; this.say('puff', 1); } return; }
    if (!this.done) { this.done = true; this.t = 0; this.say('skid', 1); if (q.on) this.scare = { x: q.ns, z: -q.nd, t: 1.7 }; } this.v = Math.max(0, this.v - 15 * dt); this.x += Math.cos(this.yaw) * this.v * dt; this.z -= Math.sin(this.yaw) * this.v * dt; this.face(Math.atan2(-dz, dx), 1.6, dt); if (this.t > 0.4 && this.t - dt <= 0.4) { this.shake = 0.8; this.say('snort', 1); } if (this.t > 2.6) { this.done = false; this.go(HOME); }
  }
  /** Where somebody on foot really gets to who wants to go to x, z: back, as long as the fright lasts, and never close to her. */
  steps(F, x, z, dt) {
    const s = this.scare; if (s && s.t > 0) { s.t -= dt; const v = 2.9 * smooth(0, 0.35, s.t) * smooth(1.75, 1.5, s.t); x = F.x + s.x * v * dt; z = F.z + s.z * v * dt; } if (!this.here) return [x, z]; const c = Math.cos(this.yaw), n = Math.sin(this.yaw); for (const a of [1.5, 0.4, -0.8]) { const u = x - this.x - c * a, w = z - this.z + n * a, l = Math.hypot(u, w), m = 1.9; if (l < m && l > 1e-3) { x += u / l * Math.min(m - l, 3.5 * dt); z += w / l * Math.min(m - l, 3.5 * dt); } } return [x, z];
  }

  // ---------- shells ----------
  /** Somebody is about to shoot from p in the direction d: if she stands near that line she is out of it before the round goes. Returns for how long it is not clear yet, s. As in herd.js. */
  leapAside([px, , pz], [dx, , dz], far) { if (!this.here) return 0; const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, x = this.x - px, z = this.z - pz, u = x * ux + z * uz, c = z * ux - x * uz, need = 4.2; if (u < 1 || u > far + 8 || Math.abs(c) > need) return 0; const s = Math.sign(c) || 1; this.dodge = { x: -uz * s, z: ux * s, m: need - Math.abs(c) + 0.6, t: 0.45 }; return Math.abs(c) < 0.6 * need ? 0.4 : 0; }
  /** One has gone off at x, z. */
  burst(x, z) { if (!this.here) return; const u = this.x - x, w = this.z - z, l = Math.hypot(u, w) || 1; if (l < 14) this.dodge = { x: u / l, z: w / l, m: 5, t: 0.6 }; }
}
