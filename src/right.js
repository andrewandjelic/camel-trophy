/* She lies on her side or on her roof, and her own winch puts her back on her wheels. Here are the pull and the rules, pure arithmetic, so that tools/test_right.mjs can try all of it without a browser. What one sees of it, and what your co-driver does with his hands, is in sling.js.
 * The cable leaves the drum at her nose, runs out to a block that hangs on something that stands fast, and comes back to one of the places on her that hold a hook. So both ends of it pull at her, one at her nose and one where the hook is, and the block carries twice what the winch pulls.
 * What follows from that: the block has to hang where her wheels point, or she only slides along or goes on to her roof; the hook belongs up on her high side, or it has no lever; and because the winch already pulls at her nose, a hook near her tail holds her straight, while one far in front swings her round first. */
import { clamp, lerp, smooth } from './world.js';
export const STRAP = 8, NEAR = 5.8, LEAST = 0.42;                           // m: the long strap for something that stands too far off for the cable, there and back; how near to her middle the block may hang, or she would come down on it; and how far from the bark it hangs on its short strop
const K = 52000, SLIP = 1.12, ROPE = 6500;                                  // N/m: how stiff the cable is, as in winchStep(); the drum slips at so much more than the winch can pull; N: what your co-driver holds with a rope that runs round the spade in the ground (ASSUMED)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, flat = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

// ---------- where a hook holds ----------
/** The places on each of them, for her left side: name, how far out, how high over the ground as she stands, how far ahead of her middle. The other side is the same. On the Land Rovers: both ends of the rail of the rack, the middle of the sill, the tow eye at the back. Those of the two hidden ones are ASSUMED. */
const SPOTS = {
  wildcat: () => [['roof cage, front', 0.57, 1.76, 0.38], ['roof cage, rear', 0.60, 1.74, -1.60], ['sill,', 0.80, 0.56, -0.08], ['tow eye at the back,', 0.45, 0.62, -1.84]],
  scimitar: () => [['lifting eye, front', 1.03, 1.02, 1.55], ['lifting eye, rear', 1.03, 1.02, -1.65], ['edge of her hull,', 1.09, 0.96, -0.05], ['tow eye at the back,', 0.55, 0.70, -1.94]],
  truck: (S) => { const y = Math.max(...S.hull.map((h) => h[1])) - 0.01; return [['roof rack, front', 0.75, y, S.bend(0.32)], ['roof rack, rear', 0.75, y, S.bend(-2.22)], ['sill,', 0.87, 0.58, (S.bend(0.30) + S.bend(-0.85)) / 2], ['tow eye at the back,', 0.42, 0.60, S.bend(-2.42)]]; } };
const made = new Map();
/** All eight of them, in her own axes: { name, r, side: 1 left, -1 right }. */
export function places(S) { if (!made.has(S)) made.set(S, (SPOTS[S.kind] || SPOTS.truck)(S).flatMap(([name, x, y, z]) => [1, -1].map((side) => ({ name: `${name} ${side > 0 ? 'left' : 'right'}`, r: [side * x, y - S.cg, z], side })))); return made.get(S); }
/** Which way her wheels point along the ground, as she lies there. On her roof that is nowhere, and either side will do. */
export const belly = (T) => flat(-T.R[1], -T.R[7]);
export const roof = (T) => T.up < -0.5, over = (T) => T.up < 0.35;
/** What a place is good for as she lies: 2 best, 1 will do, 0 only drags her along, -1 out of reach. to: where the block hangs, if that is known already: on her roof the sill on the far side brings her all the way up, the near one only on to her side. */
export function worth(T, q, to = null) {
  const p = T.point(q.r), y = p[1] - T.p[1]; if (p[1] - T.w.height(p[0], p[2]) > 2.35) return -1; if (y < 0.1) return 0; if (roof(T)) return Math.abs(q.r[1]) > 0.5 || !to ? 1 : (p[0] - T.p[0]) * (to[0] - T.p[0]) + (p[2] - T.p[2]) * (to[2] - T.p[2]) < 0 ? 2 : 1;
  return Math.abs(q.r[2] + T.S.lead[2]) < 1.3 ? 2 : 1;
}

/** How far her middle is past the edge of the tyres that she turns about, m: less than nothing, and she would fall back; more, and she comes down on her wheels by herself. */
export function past(T) { if (T.up < -0.3) return -1; const R = T.R, s = R[3] < 0 ? -1 : 1, p = T.toWorld([-s * (T.S.track / 2 + T.S.width), -T.S.cg, 0]), d = flat(s * R[0] - R[1], s * R[6] - R[7]); return -(p[0] * d[0] + p[2] * d[1]); }
/** She stands on her wheels again, and quietly. On a slope she may look upright while two of them still hang in the air. */
export const stands = (T) => T.up > 0.72 && Math.hypot(T.om[0], T.om[1], T.om[2]) < 0.45 && (T.track ? T.up > 0.9 : T.wheel.filter((w) => w.contact).length > 2);

// ---------- the pull ----------
/** How the cable runs just now: f where it leaves the drum, a the block, q where it leaves her on its way back, at: the same in her own axes, L: how long all of it is. From the rack it lies over the lower edge of her flank as long as that is in the way. */
export function run(T) {
  const o = T.lineSet.own, S = T.S, t = T.lineSet.target, a = [t.x, t.y, t.z], f = T.fairlead(), P = o.r, m = T.toBody(sub(a, T.p)), s = Math.sign(P[0]), low = S.boxes[0][1], X = S.boxes[0][0]; let at = P;
  if (P[1] > 0.3 && m[1] < low - 0.3) { const k = (P[1] - low) / (P[1] - m[1]); if (s * (P[0] + (m[0] - P[0]) * k) < X) at = [s * X, low, P[2] + (m[2] - P[2]) * k]; }
  const q = T.point(at); return { f, a, q, at, over: at !== P, L: len(sub(a, f)) + len(sub(a, q)) + (at === P ? 0 : len(sub(at, P))) };
}
/** The hook at place r of hers, the block at a: { x, y, z }. sling: { x, y, z, l } what it hangs on, and how far from that. Returns whether the cable reaches. */
export function rig(T, r, a, sling = null) { T.lineSet = { target: { ...a }, parts: 1, own: { r, sling } }; if (sling) for (let i = 0; i < 6; i++) hang(T); const L = run(T).L; T.winch.out = L + 0.15; return L <= T.S.winch.max - 0.4; }
/** The block hangs in the line of the pull: between the two ends of the cable, as far from what it is tied to as its strap is long. */
function hang(T) { const t = T.lineSet.target, { sling: s } = T.lineSet.own, a = [t.x, t.y, t.z], f = unit(sub(T.fairlead(), a)), q = unit(sub(T.point(T.lineSet.own.r), a)), d = unit([f[0] + q[0], f[1] + q[1], f[2] + q[2]]); t.x = s.x + d[0] * s.l; t.y = s.y + d[1] * s.l; t.z = s.z + d[2] * s.l; }
const O = {}, dug = (T, h, r, p, N, mu, addW) => { const lim = mu * N, d = (h.dug ||= [p[0], p[2]]); let x = d[0] - p[0], z = d[1] - p[2]; const f = 2e5 * Math.hypot(x, z); if (f > lim) { const k = lim / f; x *= k; z *= k; d[0] = p[0] + x; d[1] = p[2] + z; } addW([2e5 * x, 0, 2e5 * z], r); };
/** What she lies on digs in: the rail of the rack, a mirror, the flanks of the lower tyres, and most of all, on her roof, the front edge of the rack and the bull bar with all her weight on them. Without it her bodywork would creep under any pull, however small, and swing round before it lifts. ASSUMED: how much. It holds only while she is on her own cable, so nothing else drives or slides differently for it. */
function bite(T, addW) {
  const up = T.R[4], mu = lerp(0.8, 1.8, smooth(-0.35, -0.7, up)), k = 0.45 * smooth(0.75, 0.5, up), loose = up > 0.75; for (const h of T.hull) { const p = T.point(h.r), o = loose ? null : T.w.ground(p[0], p[2], p[1], O), pen = o ? o.h - p[1] : 0; if (pen <= 0) { h.dug = null; continue; } dug(T, h, h.r, p, Math.min(60000, 38000 * Math.min(pen, o.soft || 0) + 150000 * Math.max(0, pen - (o.soft || 0))), mu, addW); }
  for (const w of T.wheel) { if (loose || !w.contact || !(w.N > 0)) { w.dug = null; continue; } const r = [w.side * (T.S.track / 2 + T.S.width), -T.S.cg, w.ax ? T.S.zR : T.S.zF]; dug(T, w, r, T.point(r), w.N, k, addW); }
}
/** The winch at work on her own body: called by winchStep() in vehicle.js instead of what it does with a cable that goes to something else. The motor is the same. */
export function heave(T, dt, addW) {
  const W = T.winch, S = T.S.winch, o = T.lineSet.own; W.motor = 0; W.heat = Math.max(0, W.heat - dt * 0.012); T.input.hold = 1; if (o.sling) hang(T);      // hold: a gear is in, and lying there no wheel of hers can roll
  const R = run(T), most = S.pull * SLIP; let f = clamp((R.L - W.out) * K, 0, most); if (R.L - W.out > most / K) W.out = R.L - most / K;
  if (W.power > 0 && W.heat < 1) { const load = clamp(f / S.pull, 0, 1); if (f < S.pull) { W.out = Math.max(1.2, W.out - dt * lerp(S.speed, S.load, Math.sqrt(load))); W.motor = 1; W.heat += dt * (0.004 + 0.05 * load * load); } } else if (W.power < 0) { W.out = Math.min(S.max, W.out + dt * 0.5); W.motor = -1; }
  if (f > 0) { const d = unit(sub(R.a, R.f)), e = unit(sub(R.a, R.q)), u = T.velAt(T.S.lead), v = T.velAt(R.at), c = -(u[0] * d[0] + u[1] * d[1] + u[2] * d[2] + v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); f = clamp(f + 2200 * clamp(c, -1.5, 1.5), 0, most); addW([d[0] * f, d[1] * f, d[2] * f], T.S.lead); addW([e[0] * f, e[1] * f, e[2] * f], R.at); }
  W.tension = lerp(W.tension, f, 0.15); bite(T, addW); if (o.stay && W.power < 0 && past(T) > 0.06) { const r = [Math.sign(o.r[0] || 1) * 0.74, places(T.S)[0].r[1], o.r[2]], p = T.point(r), d = unit(sub(o.stay, p)), v = T.velAt(r), n = clamp(-(v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) * 9000, 0, ROPE); addW([d[0] * n, d[1] * n, d[2] * n], r); o.held = n; } else o.held = 0;      // stay: where your co-driver stands with the rope, on the side of her roof. It runs out through his hands as she comes down
}

// ---------- the rules ----------
const PACES = 11, SQUARE = 0.71, CALM = 0.7;                                // m: how far off the block hangs best; how square the pull has to be, 1 straight from where her wheels point (45 degrees to either side will do); s she has to stand quietly before the hook comes off by itself
const DIG = 75;                                                             // s on the clock for a wheel dug in as an anchor, on top of the time one watches (ASSUMED: in truth a quarter of an hour. Camel Trophy crews did it)
/** The tank has no spare wheel: they dig in a steel plate, which is what armies use. */
const T0 = (T) => !!T.track, NOWHERE = 'Only water where her wheels point: nothing to pull against. Hold [R], and the support crew rights her.';
const WAY = { tree: 'tree', rock: 'rock', hill: 'termite hill', wheel: 'spare wheel' };
/** From the moment she lies there until she stands again. Whoever gets out is led through it: the hook from the drum to a place on her, then the block out to something that stands fast, then [T]. On the screen: actions(), tip(), marks().
 * at: the place on her that has the hook. held: what the block hangs on. S.carry: 'hook' or 'block' while one of them is in the driver's hands. */
export class Right {
  /** From main.js: S, world, truck, foot, crew, say, noise, off (cable, strop and block come home), job, look (sling.js draws it), hills: the termite hills, [metre, m to the left, radius, height]. */
  constructor(o) { Object.assign(this, o); this.clear(); }
  /** Nothing is rigged any more. */
  clear() { this.at = this.held = this.best = this.wheel = this.free = this.pick = null; this.list = []; this.said = {}; this.T = this.look0 = this.quiet = 0; this.from = null; this.done = this.shown = this.busy = false; if (this.S.carry === 'block') this.S.carry = null; this.look?.clear(); }
  /** She lies there, and it is up to the driver. Not in the practice drive, where the crew does it. */
  get can() { const T = this.truck, r = T.raft; return !this.S.lesson && over(T) && !(r && (r.afloat > 0 || r.sunk)) && !(T.depth > 1.55) && !this.barred?.(); }      // not where nobody can stand beside her, nor on a bridge of poles
  get on() { return !!this.truck.lineSet?.own; }
  /** One foot on the ground, and she lies there or hangs on her own cable: then the keys mean something else than usual. */
  get live() { return this.S.mode === 'foot' && !this.S.lesson && (this.on || (over(this.truck) && !this.truck.lineSet)); }
  /** Once each. It answers what somebody has just done with his hands, so it does not wait until the sentence before it has been read: whoever hooks on to the wrong ring has to hear that before he winches. */
  tell(id, text, len = 5) { if (this.said[id]) return false; this.said[id] = 1; (this.answer || this.say)(text, len); return true; }

  // ---------- what stands fast ----------
  /** Everything within reach that would hold her: { what, x, y, z, r, D: how far off, fit: how square, l: how long the strap has to be, cost }. y: how high the strop lies. */
  look4() {
    const T = this.truck, W = this.world, [px, , pz] = T.p, L = [], was = this.best; this.look0 = this.T; const put = (what, x, z, r, y, as = what) => { const dx = x - px, dz = z - pz, D = Math.hypot(dx, dz); if (D > 27 + r || D < NEAR) return; const c = { what, as, x, y, z, r, D, fit: this.fit(dx / D, dz / D) }; c.l = this.strap(c); if (!c.l) return; const up = this.rise(x, z), far = D - c.l; c.fair = c.fit > SQUARE && !this.uphill(x, z); c.cost = 4 * Math.acos(clamp(c.fit, -1, 1)) + 0.16 * Math.abs(far - PACES) + (c.l > r + 1.2 ? 0.5 : 0) + (what === 'tree' ? 0 : 0.3) + (roof(T) ? 0.3 * Math.max(0, up) : 0.35 * Math.max(0, -up - 9)) + (this.shut(c) ? 6 : 0) + (c.l > r + STRAP - 1.2 ? 3 : 0) - (was && was.x === x && was.z === z ? 2 : 0); L.push(c); };      // on her side, a steep slope down to it lets her roll on
    for (const t of W.trunks) { if (t.solid || Math.abs(t.x - px) > 28 || Math.abs(t.z - pz) > 28) continue; const g = W.height(t.x, t.z), h = t.top === undefined ? 99 : t.top - g; if (t.rock) { if (t.r > 0.55 && !t.litter && h > 0.7) put('rock', t.x, t.z, t.r * 1.12, g + Math.min(0.42, 0.4 * h), t.tower === undefined ? 'rock' : 'hill'); } else if (!t.heap && t.r >= 0.14 && h > 0.35) put('tree', t.x, t.z, t.r, g + Math.min(t.grip ?? 0.85, h - 0.12)); }
    for (const [s, d, r] of this.hills || []) { if (Math.abs(s - px) > 28 || Math.abs(d + pz) > 28) continue; let y = 0; for (let i = 0; i < 8; i++) y += W.height(s + 1.9 * r * Math.cos(i * 0.785), -d + 1.9 * r * Math.sin(i * 0.785)) / 8; y += 0.40; put('hill', s, -d, girth(W, s, -d, Math.atan2(pz + d, px - s), y, r), y); }
    L.sort((a, b) => a.cost - b.cost); this.list = L; const kept = this.S.carry && was && L.find((c) => c.x === was.x && c.z === was.z && c.fit > SQUARE - 0.1 && !this.uphill(c.x, c.z) && c.cost < 7); if (kept) { this.best = kept; return L; } this.best = L.find((c) => (c.fair || (was && was.x === c.x && was.z === c.z && c.fit > SQUARE - 0.1 && !this.uphill(c.x, c.z))) && c.cost < 6) || null; return L;
  }
  /** How much higher than she lies that is, in degrees. */
  rise(x, z) { const p = this.truck.p; return Math.atan2(this.world.height(x, z) - this.world.height(p[0], p[2]), Math.hypot(x - p[0], z - p[2]) || 1) * 57.3; }
  /** From her roof she has to be pulled on the level or down the hill: from four degrees up on she mostly turns round instead of coming over (measured with all three trucks). */
  uphill(x, z) { return roof(this.truck) && this.rise(x, z) > 3; }
  /** How square a pull from there would be, 1 to -1: on her side against where her wheels point, on her roof to either side. */
  fit(x, z) { const T = this.truck, b = roof(T) ? flat(T.R[0], T.R[6]) : belly(T), f = x * b[0] + z * b[1]; return roof(T) ? Math.abs(f) : f; }
  /** The place on her that the cable is measured to: the one that has the hook, or the best of them. */
  get spot() { return this.at || this.good()[0] || places(this.truck.S)[0]; }
  /** How far from its middle the block has to hang so that the cable reaches there and back: on the short strop if it can, else on the long strap. 0: not at all. */
  strap(c) { const T = this.truck, f = T.fairlead(), p = T.point(this.spot.r), m = [(f[0] + p[0]) / 2 - c.x, 0, (f[2] + p[2]) / 2 - c.z], D = Math.hypot(m[0], m[2]), most = T.S.winch.max - 1; for (let l = c.r + LEAST; l < c.r + STRAP; l += 0.2) { const a = [c.x + m[0] / D * l, c.y, c.z + m[2] / D * l]; if (Math.hypot(a[0] - T.p[0], a[2] - T.p[2]) < NEAR) return 0; if (len(sub(a, f)) + len(sub(a, p)) < most) return l; } return 0; }
  /** Something else stands in the way of the cable. */
  shut(c) { const T = this.truck; return [T.fairlead(), T.point(this.spot.r)].some((p) => { const dx = c.x - p[0], dz = c.z - p[2], L = Math.hypot(dx, dz); return this.world.trunks.some((q) => { if (q.solid || Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < 0.1) return false; const a = ((q.x - p[0]) * dx + (q.z - p[2]) * dz) / L; return a > 1 && a < L - c.r - 0.6 && Math.abs((q.x - p[0]) * dz - (q.z - p[2]) * dx) / L < q.r; }); }); }
  /** The places on her, the best first; only those within reach of a hand. */
  good() { const T = this.truck, to = this.best && [this.best.x, 0, this.best.z], L = places(T.S).map((q) => ({ ...q, q, worth: worth(T, q, to) })).filter((q) => q.worth >= 0).sort((a, b) => b.worth - a.worth || Math.abs(a.r[2] + T.S.lead[2]) - Math.abs(b.r[2] + T.S.lead[2])).map((q) => Object.assign(q.q, { worth: q.worth })), k = this.S.carry === 'hook' && this.pick, q = k && Math.abs(T.up - k.up) < 0.25 && L.find((o) => o === k.q && o.worth > 0); if (q && q !== L[0]) { L.splice(L.indexOf(q), 1); L.unshift(q); } if (q) q.worth = 2; return L; }
  /** The place that is named when somebody takes the hook: the nearest of the best. It stays that one until the hook is on her, or she has rolled: it used to go from left to right and back while one walked. */
  choose() { this.pick = null; const G = this.good(), T = this.truck, far = (q) => { const p = T.point(q.r); return Math.hypot(p[0] - this.foot.x, p[2] - this.foot.z); }, q = G.filter((o) => o.worth === G[0].worth).sort((a, b) => far(a) - far(b))[0]; if (q) this.pick = { q, up: T.up }; }
  /** A free place for the spare wheel, some paces off where her wheels point, and square to her, seen from her middle: it gets the ring; null: there is only water or trees. */
  ground() { const T = this.truck, W = this.world, b = roof(T) ? flat(T.R[0], T.R[6]) : belly(T), f = T.fairlead(), p = T.point(this.spot.r), mx = (f[0] + p[0]) / 2, mz = (f[2] + p[2]) / 2, free = (x, z) => W.waterY(x, z) < W.height(x, z) && !W.trunks.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.8), all = []; for (const D of [10, 8.5, 12, 14]) for (const a of [0, 0.25, -0.25, 0.5, -0.5]) for (const e of roof(T) ? [1, -1] : [1]) { const c = Math.cos(a), s = Math.sin(a), x = mx + e * (b[0] * c - b[1] * s) * D, z = mz + e * (b[1] * c + b[0] * s) * D; if (free(x, z)) all.push([x, z, roof(T) ? W.height(x, z) : 0, this.fit(...flat(x - T.p[0], z - T.p[2]))]); } const fair = all.filter((q) => q[3] > SQUARE + 0.06); if (!fair.length) return all.sort((p, q) => q[3] - p[3])[0] || null; fair.sort((p, q) => p[2] - q[2]); return fair[0]; }

  // ---------- what one can do there ----------
  /** The hook goes on to her at q. */
  hook(q) { this.S.carry = 'block'; this.at = q; this.free = null; this.look4(); this.noise('clank', 0.8, this.truck.point(q.r)); this.said.at = 0; if (!q.worth) this.tell('at', 'That is her low side. Pulled there she only slides along. Better take the bright ring.', 6); else this.tell('at', this.best ? `Good. Now carry the block to the ${WAY[this.best.as]} with the ring.` : (this.free ||= this.ground()) ? `Good. Nothing to hang the block on here. Carry it out to the ring on the ground, and ${T0(this.truck) ? 'an anchor' : 'the spare wheel'} gets dug in.` : NOWHERE, 6); }
  /** The block hangs on c, and all of it is ready. */
  set(c) {
    const T = this.truck, f = T.fairlead(), p = T.point(this.at.r), m = flat((f[0] + p[0]) / 2 - c.x, (f[2] + p[2]) / 2 - c.z); if (!c.l || !rig(T, this.at.r, { x: c.x + m[0] * c.l, y: c.y, z: c.z + m[1] * c.l }, { x: c.x, y: c.y, z: c.z, l: c.l })) { T.lineSet = null; (this.answer || this.say)('The cable does not reach there and back. Nearer to her.', 4); return false; }
    this.S.carry = null; this.held = c; this.from = [...T.p]; for (const k of ['come', 'nearly', 'bad', 'now', 'weak', 'back']) this.said[k] = 0; this.quiet = 0; this.look?.rig(this, c); this.noise('clank', 0.9, [c.x, c.y, c.z]); this.stay(); c.fit = this.fit(...flat(c.x - T.p[0], c.z - T.p[2])); const r = roof(T), down = Math.atan2(this.world.height(T.p[0], T.p[2]) - this.world.height(c.x, c.z), c.D || 10) * 57.3;
    (this.answer || this.say)(c.fit < -0.3 ? 'Not there! That pulls her on to her roof. The block has to hang where her wheels point.' : c.fit < SQUARE - 0.12 && !c.shown ? 'Too flat an angle: she will only swing round. Better something that her wheels point at.' : !this.at.worth ? 'The hook sits on her low side. That will only drag her along.' : this.uphill(c.x, c.z) ? 'That pulls her up the hill, and from her roof she would only turn round. Better something further down.' : down > 11 && !r ? 'Stand clear, and hold [T]. Mind the slope: when she tips over, [G] at once, or she rolls on.' : r ? 'Stand clear, and hold [T]. First she comes over on to her side, then up.' : 'Stand clear. Hold [T], and pull her up.', 7); return true;
  }
  /** Hook and block come off again. what: 'hook' or 'block' stays in the driver's hands. */
  undo(what) { const T = this.truck; if (T.lineSet && T.winch.tension > 900 && T.up > 0.25) return this.say('She hangs on it. Let her down first, with [G].', 4); const at = this.at; this.off(); this.clear(); if (what === 'block') this.at = at; this.S.carry = what || null; if (what === 'hook') { this.look4(); this.choose(); } }
  /** [Q] from anywhere: all of it comes home. */
  home() { if (this.at || this.on || this.S.carry) { this.undo(null); if (!this.on && !this.S.carry) this.say('Hook and block are back on the truck.', 3); } else this.say('This one is up to you: take the hook from the winch, at her nose.', 4); }
  /** A place where a wheel can be dug in: far enough from her, and within reach of the cable there and back. */
  fits(x, z) { const T = this.truck, D = Math.hypot(x - T.p[0], z - T.p[2]), W = this.world; return D > NEAR + 0.6 && W.waterY(x, z) < W.height(x, z) && this.strap({ x, z, y: W.height(x, z), r: 0.12 }) > 0; }
  /** One stands at the ring on the ground: that is where it is meant to go in. */
  ringed() { const g = !this.best && this.free; return g && Math.hypot(this.foot.x - g[0], this.foot.z - g[1]) < 2.4 && this.fits(g[0], g[1]) ? g : null; }
  /** The spare wheel, dug in at the ring, or where one stands. */
  bury() {
    const { foot, S, world: W } = this, g = this.ringed(), [x, z] = g || [foot.x, foot.z], c = { what: 'wheel', shown: !!g, x, z, r: 0.12, y: W.height(x, z) + 0.05, D: Math.hypot(x - this.truck.p[0], z - this.truck.p[2]) }; c.l = this.strap(c); if (!c.l) return; S.carry = null; this.busy = true;
    this.job(`Your co-driver digs ${T0(this.truck) ? 'an anchor' : 'the spare wheel'} in`, this.look.dig(this, c), () => { this.busy = false; S.clock += DIG; if (S.task) S.task.t += DIG; if (!this.at || !over(this.truck)) return; this.wheel = c; S.carry = 'block'; this.set(c); }, 'hook'); Object.assign(S.job, { quit: () => { this.busy = false; S.carry = this.at ? 'block' : null; } });
  }
  /** [E] is always the next step, and the right one; [F] goes one back, or does something that is of little use. So nobody undoes by pressing twice what was just done, and whoever only ever presses [E] gets there.
   * What the keys do on foot while she lies there: [[key, text, what happens], ...], as in main.js. more: { in: get in, nose: strop this tree for a pull at her nose alone }. */
  actions(more) {
    const { S, foot, world: W, truck: T } = this, c = S.carry, by = (p, r) => Math.hypot(foot.x - p[0], foot.z - p[2]) < r, a = [], lead = T.fairlead(), nose = Math.hypot(foot.x - lead[0], foot.z - lead[2]); if (this.busy) return a;
    if (this.on) { if (T.winch.tension > 900 || S.wind.run) return a; if (by([this.held.x, 0, this.held.z], this.held.r + 1.6)) a.push(['F', 'Take the block down again', () => this.undo('block')]); else if (by(T.point(this.at.r), 1.3)) a.push(['F', 'Take the hook off again', () => this.undo('hook')]); }
    else if (!c) { if (nose < 1.7) a.push(['E', 'Take the winch hook', () => { S.carry = 'hook'; this.look4(); this.choose(); this.noise('clank', 0.5, lead); this.tell('hook', 'Now up on her high side with it. The bright ring is the best place.', 6); }]); }
    else if (c === 'hook') {
      const L = this.good().map((q) => [q, Math.hypot(foot.x - T.point(q.r)[0], foot.z - T.point(q.r)[2])]).filter((q) => q[1] < (q[0].worth ? 1.45 : 0.85)).sort((p, q) => p[1] - 0.25 * p[0].worth - q[1] + 0.25 * q[0].worth); const far = L[0]?.[0].worth === 1 && roof(T) && this.good()[0]?.worth === 2; if (L[0]?.[0].worth) a.push([far ? 'F' : 'E', `Hook to the ${L[0][0].name}`, () => this.hook(L[0][0])]); if (nose < 1.5) a.push(['F', 'Put the hook back', () => { S.carry = null; }]); else if (L.length && !L[0][0].worth) a.push(['F', `Hook to the ${L[0][0].name}, her low side`, () => this.hook(L[0][0])]);
      const t = this.list.find((q) => q.what === 'tree' && by([q.x, 0, q.z], q.r + 1.1)); if (t && !L.length) a.push(['F', 'Hook her nose to this tree, and only drag her', () => more.nose(t)]); }
    else if (c === 'block') {
      const t = this.list.filter((q) => by([q.x, 0, q.z], q.r + 1.3) || (q.l > q.r + LEAST + 0.1 && by([q.x, 0, q.z], q.l + 1.5))).sort((p, q) => p.cost - q.cost)[0]; const well = t && (t === this.best || t.fair), hill = (x, z) => (this.uphill(x, z) ? ', up the hill' : ''); if (t) a.push([well ? 'E' : 'F', `${t.what === 'tree' ? 'Hang the block on this tree' : `Hang the block round this ${WAY[t.as]}`}${!well ? hill(t.x, t.z) || (t.fit < -0.3 ? ', on the wrong side of her' : ', at a flat angle') : t.l > t.r + LEAST + 0.1 ? ', on the long strap' : ''}`, () => this.set(t)]); else if (by(T.point(this.at.r), 1.4)) a.push(['F', 'Take the hook off again', () => { this.at = null; S.carry = 'hook'; this.choose(); }]);
      if (!well && !a.length && this.fits(foot.x, foot.z)) a.push([this.best || hill(foot.x, foot.z) || !this.ringed() ? 'F' : 'E', `Have ${T0(T) ? 'an anchor' : 'the spare wheel'} dug in here${hill(foot.x, foot.z) || (!this.ringed() && this.fit(...flat(foot.x - T.p[0], foot.z - T.p[2])) < SQUARE ? ', at a flat angle' : '')} (${Math.floor(DIG / 60)}:${DIG % 60} on the clock)`, () => this.bury()]); }
    if (!a.some((q) => q[0] === 'E') && !c) for (const e of [1, -1]) if (by(T.on(e * (T.S.exit[0] - 0.05), 1, T.S.exit[1]), 1.15)) { a.push(['E', 'Get in', more.in]); break; } return a;
  }
  /** The keys for the winch while she hangs on her own cable. Once she tips over by herself there is only one thing left to do. */
  wind() { const { S, truck: T } = this, tips = T.lineSet.own.over; return tips ? (T.lineSet.own.stay ? [['G', 'Pay out, gently']] : []) : [['T', S.wind.run > 0 ? 'Stop the winch' : 'Winch in'], ['G', S.wind.run < 0 ? 'Stop the winch' : 'Pay out'], ['Q', 'Bring it all in']]; }
  /** Where something is, seen from the driver: "12 m, behind you". */
  where(x, z) { const f = this.foot, D = Math.hypot(x - f.x, z - f.z), a = ((Math.atan2(x - f.x, z - f.z) - f.yaw + 9.4248) % 6.2832) - 3.1416; return `${Math.max(1, Math.round(D))} m, ${Math.abs(a) < 0.5 ? 'straight on' : Math.abs(a) > 2.3 ? 'behind you' : a > 0 ? 'on your left' : 'on your right'}`; }
  /** The next step, in a few words, while no key does it yet. */
  tip() {
    const { S, truck: T } = this, c = S.carry; if (this.busy) return ''; if (this.on) return this.close() ? 'Stand clear of her first' : ''; if (!c) { const p = T.fairlead(); return `Take the hook from the winch, at her nose: ${this.where(p[0], p[2])}`; }
    if (c === 'hook') { const q = this.good()[0]; if (!q) return ''; const p = T.point(q.r); return `Take the hook to the bright ring, ${q.name}: ${this.where(p[0], p[2])}`; } if (c !== 'block') return ''; if (this.best) return `Carry the block to the ${WAY[this.best.as]} with the ring: ${this.where(this.best.x, this.best.z)}`; const g = this.free ||= this.ground(); if (!g) return NOWHERE; return `Carry the block out to the ring on the ground: ${this.where(g[0], g[1])}`;
  }
  /** What gets a ring: [x, y, z, size, bright]. */
  marks() {
    const { S, truck: T } = this, c = S.carry, L = []; if (!this.live || this.busy || this.on) return L; if (!c) { const p = T.fairlead(); L.push([p[0], p[1], p[2], 0.10, 1]); } else if (c === 'hook') { const G = this.good(); for (const q of G) { const p = T.point(q.r); L.push([p[0], p[1], p[2], 0.09, q === G[0] ? 1 : q.worth ? 0.4 : 0.15]); } }
    else if (c === 'block') { if (this.best) for (const q of this.list.slice(0, 9)) if ((q.fair || q === this.best) && q.cost < 6) L.push([q.x, q.y + 0.35, q.z, 0.30, q === this.best ? 1 : 0.4]); if (!this.best) { const g = this.free ||= this.ground(); if (g) L.push([g[0], this.world.height(g[0], g[1]) + 0.4, g[1], 0.30, 1]); } } return L;
  }
  /** How far the driver may walk with the cable in his hand. */
  reach(x, z) { const T = this.truck, f = T.fairlead(), d = Math.hypot(x - f[0], z - f[2]); if (this.S.carry !== 'block' || !this.at) return true; const p = T.point(this.at.r); return d + Math.hypot(x - p[0], z - p[2]) < T.S.winch.max - 1.6; }
  /** Somebody stands where she comes down. */
  close() { const T = this.truck, { foot } = this, b = roof(T) ? [0, 0] : belly(T), x = foot.x - T.p[0], z = foot.z - T.p[2], f = flat(T.R[2], T.R[8]); return this.S.mode === 'foot' && Math.hypot(x, z) < 6 && x * b[0] + z * b[1] > 0 && x * b[0] + z * b[1] < 3 && Math.abs(x * f[0] + z * f[1]) < 2.9; }
  /** Your co-driver takes a rope on the side of her roof, to let her down with. */
  stay() { const T = this.truck, b = roof(T) ? flat(T.p[0] - this.held.x, T.p[2] - this.held.z) : belly(T).map((v) => -v), at = [5.8, 5, 6.6].map((D) => [T.p[0] + b[0] * D, T.p[2] + b[1] * D]).find(([x, z]) => !this.world.trunks.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.5) && Math.abs(this.world.height(x, z) - this.world.height(T.p[0], T.p[2])) < 2.6); if (!at) return; const own = T.lineSet.own; own.stay = [at[0], this.world.height(at[0], at[1]) + 1.05, at[1]]; this.look?.belay(this); }

  /** Where the driver stands when he has climbed out of her as she lies there: before her nose, where the hook is, on the side of her roof if there is room. [x, y, z, which way he looks]. */
  exit() { const T = this.truck, W = this.world, p = T.fairlead(), f = flat(T.R[2], T.R[8]), b = roof(T) ? [0, 0] : belly(T), room = (x, z) => !W.trunks.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.4) && Math.abs(W.height(x, z) - W.height(p[0], p[2])) < 0.9 && W.waterY(x, z) - W.height(x, z) < 1.2, q = [[1.15, -0.5], [1.15, 0.5], [0.4, -1.4], [0.4, 1.4], [1.5, 0]].map(([u, v]) => [p[0] + f[0] * u + b[0] * v, p[2] + f[1] * u + b[1] * v]).find(([x, z]) => room(x, z)) || [p[0] + f[0] * 1.15, p[2] + f[1] * 1.15]; return [q[0], 0, q[1], Math.atan2(p[0] - q[0], p[2] - q[1])]; }
  /** Your co-driver climbs out as well, keeps clear of her and says how it begins. */
  out() { const { crew: c } = this; if (!c.rows && c.seat >= 1) c.jobs = [c.climbOut()]; this.look4(); this.tell('out', this.truck.lineSet ? 'The cable is still out. Unhook it first, then her own winch can right her.' : this.S.righted ? 'Once more, then. The hook is at her nose.' : 'Her own winch can do it. First take the hook, it sits right there at her nose.', 5); }

  // ---------- as it goes ----------
  /** Once a picture, after the driver and before the physics. */
  step(dt) {
    const { S, truck: T } = this, W = T.winch; this.T += dt; const v = Math.hypot(T.v[0], T.v[1], T.v[2]), lies = over(T); if (S.mode === 'drive' && this.done) this.done = false; if (this.done && S.mode === 'foot') T.input.hold = 1;      // a gear is in and the hand brake on: she does not roll off before somebody sits in her
    if (S.lesson || !(S.mode === 'foot' || S.mode === 'drive')) return;
    if (lies && v < 0.35 && (S.mode === 'foot' || this.on)) { this.worn ??= T.damage; T.damage = Math.min(T.damage, this.worn); } else if (!this.on) this.worn = null; if (lies && !this.on && S.mode === 'foot' && v < 0.08 && Math.hypot(T.om[0], T.om[1], T.om[2]) < 0.08) { T.v.fill(0); T.om.fill(0); }      // she gets no worse for lying there while somebody sees to it, and lies still: her bodywork creeps a little otherwise, and what stood square to her soon would not
    if (!this.on) { if (!lies && (this.at || S.carry === 'block') && !this.busy && T.up > 0.8) { this.clear(); this.say('She has come down on her wheels by herself.', 4); } if (this.live && S.carry && this.T - this.look0 > 1.5) this.look4(); return; }
    if (W.power > 0 && this.close()) { W.power = 0; if (this.T - (this.warned ?? -9) > 4) { this.warned = this.T; this.say('Stand clear first! She comes down on that side.', 3); } }
    const p = past(T), up = T.up, slid = Math.hypot(T.p[0] - this.from[0], T.p[2] - this.from[2]), own = T.lineSet.own, c = this.held; own.worst = Math.min(own.worst ?? up, up);
    if (W.power > 0) {      // short, and only once each
      if (up > 0.10 && up < 0.6 && !roof(T) && this.at.worth && c.fit > SQUARE - 0.12) this.tell('come', 'She is coming, slowly.', 3); if (up > 0.45 && p < 0.02) this.tell('nearly', own.stay ? 'Nearly! Keep holding [T].' : 'Nearly there!', 4);
      if (!this.said.bad && up < 0.2) { const low = !roof(T) && T.point(this.at.r)[1] < T.p[1] + 0.1, front = !low && this.at.worth === 1 && slid > 1, flatly = this.fit(...flat(c.x - T.p[0], c.z - T.p[2])); if (up < -0.35 && own.first !== 'roof') this.tell('bad', 'Stop! She goes over on to her roof. [G], and hang the block where her wheels point.', 6); else if (slid > 0.9 && low) this.tell('bad', 'She only slides along. The hook has to go up on her high side.', 6); else if (slid > 0.9 && flatly < SQUARE && !c.shown) this.tell('bad', 'Too flat an angle: she only swings round. Pay out with [G], and hang the block where her wheels point.', 7); else if (front && slid > 1.4) this.tell('bad', own.first === 'roof' ? 'From there she only turns round. The sill on the far side brings her all the way: [Q], and hook on there.' : 'Her nose comes round first, the winch pulls there already. Take a place near her tail.', 6); }
      if (own.first === 'roof' && !roof(T) && !this.at.worth && this.T - (this.lowT ?? -9) > 8) { this.lowT = this.T; this.say('The hook is down on her low side: pay out with [G], and move it up to the high side.', 6); }
      if (W.tension > 0.97 * T.S.winch.pull) this.tell('weak', 'That is all the winch can do.', 4); }
    own.first ??= roof(T) ? 'roof' : 'side'; if (own.first === 'roof' && !roof(T) && up > -0.3 && !this.said.half) { this.said.half = 1; if (v < 0.5) { this.at.worth = worth(T, this.at); this.say(this.at.worth ? 'On her side now, that is half of it. Go on with [T].' : 'On her side now. The hook is down on her low side: pay out with [G], and move it up to the high side.', 6); this.from = [...T.p]; this.stay(); } else this.said.half = 0; }
    if (p > 0.08 && up > 0.4) { if (!own.over) { own.over = this.T; own.soft = 0; } if (W.power < 0) own.soft += dt; this.tell('now', own.stay ? 'Now! Pay out with [G], gently.' : 'There she goes!', own.stay ? 2.6 : 1.6); W.power = Math.min(0, W.power); S.wind.run = Math.min(0, S.wind.run); if (S.wind.hand > 0) S.wind.off = true; } else if (own.over && p < -0.1) { own.over = 0; this.said.now = 0; this.tell('back', 'Too soon. Once more, hold [T].', 4); }      // over: she comes down by herself from here, so the drum stands still
    if (own.over && own.hit === undefined && T.wheel.every((w) => w.contact)) { own.hit = Math.abs(T.om[2]); this.noise(own.hit > 0.9 ? 'crate' : 'clank', own.hit > 0.9 ? 1 : 0.4, [...T.p]); this.look?.land(this, own.hit); }
    const four = stands(T); if (four && W.tension > 600) { W.power = Math.min(0, W.power); S.wind.run = Math.min(0, S.wind.run); if (S.wind.hand > 0) S.wind.off = true; W.out = Math.min(T.S.winch.max, W.out + 0.35 * dt); own.leans = this.T; }      // on her wheels, but it is the cable that holds her there, against a termite hill perhaps: first it goes slack, then one sees whether she stands
    if (up > (own.peak ?? -1)) own.peak = up; else if (up < 0.1 && own.peak > 0.4 && !own.over) { own.peak = up; this.said.back = 0; this.tell('back', own.leans ? 'She cannot stand on that slope. [Q] brings the cable in; then hook her nose to a tree and drag her off it, or hold [R].' : 'Back on her side. Once more, hold [T].', own.leans ? 8 : 4); own.leans = 0; }
    this.quiet = four && W.tension < 600 ? this.quiet + dt : 0; if (this.quiet > CALM) this.up(own.soft > 0.25);
  }
  /** She stands. The hook comes off by itself, cable and block come home, and nobody takes points for it. */
  up(softly) { const first = !this.S.righted; this.S.righted = (this.S.righted || 0) + 1; this.off(); this.clear(); this.S.carry = null; this.done = true; this.worn = null; this.say(`${softly ? 'Down as soft as an egg' : 'On all four again'}, and nobody had to help you. ${first ? 'Well done!' : 'Well done, once more.'} ${this.S.mode === 'foot' ? 'Get in, and on we go.' : 'On we go.'}`, 6, true); }
}
/** How thick a termite hill is at the height y, seen from its middle in the direction a. */
export function girth(W, x, z, a, y, r) { let q = 2.6 * r; const c = Math.cos(a), s = Math.sin(a); while (q > 0.3 && W.height(x + c * q, z + s * q) < y) q -= 0.04; return q; }
