/* She lies on her side or on her roof, and her own winch puts her back on her wheels. Here are the pull and the rules, pure arithmetic, so that tools/test_right.mjs can try all of it without a browser. What one sees of it, and what your co-driver does with his hands, is in sling.js.
 * The cable leaves the drum at her nose, runs out to a block that hangs on something that stands fast, and comes back to one of the places on her that hold a hook. So both ends of it pull at her, one at her nose and one where the hook is, and the block carries twice what the winch pulls.
 * What follows from that: the block has to hang where her wheels point, or she only slides along or goes on to her roof; the hook belongs up on her high side, or it has no lever; and because the winch already pulls at her nose, a hook near her tail holds her straight, while one far in front swings her round first. */
import { clamp, lerp, smooth } from './world.js';
export const STRAP = 8, NEAR = 5.2, LEAST = 0.42;                           // m: the long strap for something that stands too far off for the cable, there and back; how near to her middle the block may hang, or she would come down on it; and how far from the bark it hangs on its short strop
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
  const p = T.point(q.r), y = p[1] - T.p[1]; if (p[1] - T.w.height(p[0], p[2]) > 2.35) return -1; if (y < 0.25) return 0; if (roof(T)) return Math.abs(q.r[1]) > 0.5 || !to ? 1 : (p[0] - T.p[0]) * (to[0] - T.p[0]) + (p[2] - T.p[2]) * (to[2] - T.p[2]) < 0 ? 2 : 1;
  return Math.abs(q.r[2] + T.S.lead[2]) < 1.3 ? 2 : 1;
}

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
  const up = T.R[4], mu = lerp(0.8, 1.45, smooth(-0.35, -0.7, up)), k = 0.45 * smooth(0.75, 0.5, up), loose = up > 0.75; for (const h of T.hull) { const p = T.point(h.r), o = loose ? null : T.w.ground(p[0], p[2], p[1], O), pen = o ? o.h - p[1] : 0; if (pen <= 0) { h.dug = null; continue; } dug(T, h, h.r, p, Math.min(60000, 38000 * Math.min(pen, o.soft || 0) + 150000 * Math.max(0, pen - (o.soft || 0))), mu, addW); }
  for (const w of T.wheel) { if (loose || !w.contact || !(w.N > 0)) { w.dug = null; continue; } const r = [w.side * (T.S.track / 2 + T.S.width), -T.S.cg, w.ax ? T.S.zR : T.S.zF]; dug(T, w, r, T.point(r), w.N, k, addW); }
}
/** The winch at work on her own body: called by winchStep() in vehicle.js instead of what it does with a cable that goes to something else. The motor is the same. */
export function heave(T, dt, addW) {
  const W = T.winch, S = T.S.winch, o = T.lineSet.own; W.motor = 0; W.heat = Math.max(0, W.heat - dt * 0.012); T.input.hold = 1; if (o.sling) hang(T);      // hold: a gear is in, and lying there no wheel of hers can roll
  const R = run(T), most = S.pull * SLIP; let f = clamp((R.L - W.out) * K, 0, most); if (R.L - W.out > most / K) W.out = R.L - most / K;
  if (W.power > 0 && W.heat < 1) { const load = clamp(f / S.pull, 0, 1); if (f < S.pull) { W.out = Math.max(1.2, W.out - dt * lerp(S.speed, S.load, Math.sqrt(load))); W.motor = 1; W.heat += dt * (0.004 + 0.05 * load * load); } } else if (W.power < 0) { W.out = Math.min(S.max, W.out + dt * 0.5); W.motor = -1; }
  if (f > 0) { const d = unit(sub(R.a, R.f)), e = unit(sub(R.a, R.q)), u = T.velAt(T.S.lead), v = T.velAt(R.at), c = -(u[0] * d[0] + u[1] * d[1] + u[2] * d[2] + v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); f = clamp(f + 2200 * clamp(c, -1.5, 1.5), 0, most); addW([d[0] * f, d[1] * f, d[2] * f], T.S.lead); addW([e[0] * f, e[1] * f, e[2] * f], R.at); }
  W.tension = lerp(W.tension, f, 0.15); bite(T, addW); if (o.stay && W.power < 0) { const r = [Math.sign(o.r[0] || 1) * 0.74, places(T.S)[0].r[1], o.r[2]], p = T.point(r), d = unit(sub(o.stay, p)), v = T.velAt(r), n = clamp(-(v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) * 9000, 0, ROPE); addW([d[0] * n, d[1] * n, d[2] * n], r); o.held = n; } else o.held = 0;      // stay: where your co-driver stands with the rope, on the side of her roof. It runs out through his hands as she comes down
}
