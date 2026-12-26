/* She floats, for a while. Wherever the water is deeper than any ford (DEEP) the numbers of the ford in vehicle.js give way to these: a hull with shut doors that is lifted by the water it pushes aside, a bay for the engine that fills at once, and a cab that fills through the floor, the gaps of the doors, the flaps under the windscreen and at last the windows. The engine is in front, the water in her runs to where she is deepest, and so she goes down nose first.
 * Pure arithmetic, no three.js, so tools/test_water.mjs can sink trucks in Node. Every truck has a Raft of her own from the moment she first gets into deep water (truck.raft); what one sees of it is in splash.js.
 * What the rest of the game may ask her: raft.on (0 to 1: how much of this holds, 0 in every ford), afloat (s since the last wheel left the ground), cab (how full it is, 0 to 1), sunk (she has gone under), dark (battery and lamps are drowned), power (what the water takes out of her, kW). */
import { clamp, lerp, smooth } from './world.js';
const RHO = 1000, G = 9.81, RUN = 0.7, PADDLE = 330;      // RUN: how much of its level the water in her finds between seats and boxes. With all of it she would stand on her nose. PADDLE: how hard one turning wheel pushes her through the water, N, less the faster she goes, nothing at 4 km/h (ASSUMED)
/** m of water: from here to there the deep takes over from the ford. The ford of Sabah is 0.92 m deep and 1.12 where wheels have dug, that of the road 0.5 */
export const DEEP = [1.24, 1.5];
/** What floats of each: floor, waist and roof of the cab (above the ground at rest), how wide it is inside, where it ends behind and in front, and behind which place the engine sits, all along her as on the 110 (S.bend). bay: how much air there is under the bonnet, m2 seen from above. gaps: how leaky doors and floor are. All ASSUMED, so that the 110 floats some 26 s, the short 90 less, the tighter Discovery a little longer, and the racer with her open floor half as long. The tank swims, as the real one did behind a canvas screen, and never sinks */
const RAFT = {
  110: { cab: [0.66, 1.34, 1.98, 1.46, -2.18, 0.94], bay: 0.95, block: 0.28, gaps: 1.9 }, 90: { cab: [0.66, 1.34, 1.98, 1.46, -2.18, 0.94], bay: 0.95, block: 0.28, gaps: 1.9 }, disco: { cab: [0.62, 1.30, 1.96, 1.52, -2.18, 1.0], bay: 1.0, block: 0.28, gaps: 1.7 },
  wildcat: { cab: [0.55, 1.10, 1.70, 1.36, -1.72, 0.80], bay: 0.7, block: 0.18, gaps: 2.4 }, scimitar: { cab: [0.40, 1.52, 1.60, 2.06, -2.0, 2.06], bay: 0, block: 0, gaps: 0 },
};
export class Raft {
  constructor(T) { this.T = T; this.shape(); this.clear(); }
  /** Her hull as upright boxes in body axes: { x, y, z: the middle, w, h, l, v: m3, c: 0 always under or never (tyres, engine), 1 the bay, 2 the cab }. */
  shape() {
    const S = this.kind = this.T.S, q = this.q = RAFT[S.kind], own = !!S.own, at = (z) => (own ? z : S.bend(z)), [floor, , roof, wide, z0, z1] = q.cab, a = at(z0), b = at(z1), C = this.cells = [], put = (x, y0, y1, z, w, l, v, c) => C.push({ x, y: (y0 + y1) / 2 - S.cg, z, w, h: y1 - y0, l, v, c, f: 0 }), n = 4, l = (b - a) / n;
    for (let i = 0; i < n; i++) for (const e of [1, -1]) put(e * wide * 0.2887, floor, roof, a + (i + 0.5) * l, wide / 2, l, wide / 2 * l * (roof - floor), 2);      // 0.2887: so far out two halves hold her upright as the whole does
    const nose = S.boxes[0][4] - 0.12; this.bonnet = S.prow[2]; if (q.bay) for (const e of [1, -1]) put(e * 0.40, 0.55, this.bonnet, (b + nose) / 2, 0.7, nose - b, q.bay / 2 * (this.bonnet - 0.55), 1);
    if (!S.tracks) { for (const W of this.T.wheel) put(W.side * S.track / 2, 0, 2 * S.R, W.ax ? S.zR : S.zF, 0.2, 0.7, 0.078, 0); put(0, 0.50, 1.15, S.zF + 0.05, 0.7, 1.1, q.block, 0); put(0, 0.5, 0.9, S.zR, 1.0, 0.8, own ? 0.03 : 0.08, 0); } else put(0, 0, 0.7, 0, 1.8, 3.6, 0.5, 0);
    const g = q.gaps * 1e-4; this.holes = [[floor, b - 0.25, 34 * g], [floor + 0.12, b - 0.5, 26 * g], [floor + 0.34, b - 0.6, 26 * g], [floor + 0.02, a + 0.03, 24 * g], [q.cab[1] - 0.04, b + 0.02, 120 * g], [q.cab[1] + 0.06, b - 0.7, 420 * g], [q.cab[1] + 0.3, b - 1.2, 700 * g]].map(([y, z, m]) => [y - S.cg, z, m]);      // pedals, doors low and high, rear door, the flaps under the windscreen, and what the windows let in: m2
    this.keel = [[a + l * 0.5, l], [a + l * 1.5, l], [a + l * 2.5, l], [a + l * 3.5, l], [(b + nose) / 2, nose - b]].map(([z, d], i) => ({ z, l: d, y0: 0.42 - S.cg, y1: (i < 4 ? roof : this.bonnet) - S.cg })); this.nose = nose; this.wide = wide + 0.2; this.room = [0, 0, 0]; for (const c of C) this.room[c.c] += c.v;
  }
  clear() { this.on = this.afloat = this.power = this.t = 0; this.way = null; this.in = [0, 0, 0]; this.level = [0, -1e9, -1e9]; this.sunk = this.dark = false; this.deepest = 0; }
  /** How full the cab is. */
  get cab() { return this.room[2] ? this.in[2] / this.room[2] : 0; }
  /** Which way the water gets shallow soonest: [x, z], one long. Looked for once a second. */
  get shore() { if (this.way && this.t - this.looked < 1) return this.way; this.looked = this.t; const { w, p } = this.T; let e = 1e9, o = [0, 1]; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI, x = Math.sin(a), z = Math.cos(a); let m = 0; for (const r of [4, 8, 13]) m += w.waterY(p[0] + x * r, p[2] + z * r) - w.height(p[0] + x * r, p[2] + z * r); if (m < e) { e = m; o = [x, z]; } } return this.way = o; }
  /** How deep the water is under her, at its deepest from nose to tail, m. */
  static depth(T, yW) { const w = T.w, R = T.R, p = T.p; let m = 0; for (const z of [1.9, 0, -1.9]) m = Math.max(m, yW - w.height(p[0] + R[2] * z, p[2] + R[8] * z)); return m; }
  /** One step. k: how much of all this holds here, yW: how high the water stands, cur: the current [x, 0, z] at her nose and at her tail. add(force, place in body axes). */
  step(dt, k, yW, cur, add) {
    if (!k && !this.in[1] && !this.in[2]) { this.on = this.afloat = this.power = 0; this.sunk = this.dark = false; this.way = null; return; }      // on dry land, and dry again
    const T = this.T, { S, R, p } = T, up = [R[3], R[4], R[5]], sw = T.w.water?.swell, rise = [0, 0]; this.on = k; if (this.kind !== S) { this.shape(); this.clear(); this.on = k; } this.t += dt; let took = 0, wet = 0;
    if (sw && k > 0) for (let i = 0; i < 2; i++) { const z = i ? -1.6 : 1.6; rise[i] = sw(p[0] + R[2] * z, p[2] + R[8] * z); }      // she rides over the waves that one sees
    const top = (z) => yW + lerp(rise[1], rise[0], clamp(z / 3.2 + 0.5, 0, 1));
    // what is in her: it lies level, and as deep on her left as on her right (seats and boxes keep it from running to one side, or she would always turn over)
    for (const c of [1, 2]) if (this.in[c] > 0) { let L = this.level[c]; if (!(L > -1e8)) L = 1e9; for (let i = 0; i < 4; i++) { let v = 0, d = 0; if (L > 1e8) { L = 1e9; for (const q of this.cells) if (q.c === c) L = Math.min(L, p[1] + up[1] * q.y + RUN * up[2] * q.z - this.tall(q, up) / 2 + 0.02); } for (const q of this.cells) if (q.c === c) { const h = this.tall(q, up), f = (L - (p[1] + up[1] * q.y + RUN * up[2] * q.z - h / 2)) / h; q.f = clamp(f, 0, 1); v += q.v * q.f; if (f > 0 && f < 1) d += q.v / h; } const e = this.in[c] - v; if (Math.abs(e) < 1e-4) break; L += clamp(e / Math.max(d, 0.15), -0.3, 0.3); } this.level[c] = L; } else { this.level[c] = -1e9; for (const q of this.cells) if (q.c === c) q.f = 0; }
    for (const q of this.cells) {
      const h = this.tall(q, up), y = p[1] + up[0] * q.x + up[1] * q.y + up[2] * q.z, f = clamp((top(q.z) - y + h / 2) / h, 0, 1), at = (u) => { const e = (1 - u) * h / 2; return [q.x - up[0] * e, q.y - up[1] * e, q.z - up[2] * e]; };
      if (f > 0 && k > 0) { const r = at(f), v = T.velAt(r), a = q.v / q.h, w = v[0] * R[1] + v[1] * R[4] + v[2] * R[7], down = k * w * a * (520 + 620 * Math.abs(w)) * Math.min(1, 2.5 * f); add([-down * R[1], k * RHO * G * q.v * f - down * R[4], -down * R[7]], r); wet += q.v * f; }      // down: her floor and her roof are two large plates. They brake her whichever way she lies, and keep her from turning over when she stands on her nose
      if (q.f > 0) add([0, -RHO * G * q.v * q.f, 0], at(q.f));
    }
    // what holds her back: her flanks, board by board, against a current that may be stronger at one end; her nose, and above the bonnet the windscreen. It grows with the square of the speed, and half a metre of her in the water takes 40 kN at 30 km/h
    if (k > 0) { const K = this.keel, last = K.length - 1; let below = 0; K.forEach((q, i) => {
      const h = q.y1 - q.y0, y = p[1] + up[1] * q.y0 + up[2] * q.z, s = clamp((top(q.z) - y) / Math.max(0.25, up[1]), 0, h); if (s <= 0) return; const r = [0, q.y0 + s * 0.45, q.z], v = T.velAt(r), e = clamp(q.z / 3.2 + 0.5, 0, 1), vx = v[0] - lerp(cur[1][0], cur[0][0], e), vz = v[2] - lerp(cur[1][2], cur[0][2], e), a = vx * R[0] + vz * R[6], b = vx * R[2] + v[1] * R[5] + vz * R[8];
      const side = -a * (90 + 640 * Math.abs(a)) * q.l * s, face = (i === last ? s : i === last - 1 ? Math.max(0, s - (this.bonnet - S.cg - q.y0)) : 0), on = -b * ((i === last ? 60 : 30) * s + 470 * this.wide * face * Math.abs(b)); took -= side * a + on * b; add([k * (R[0] * side + R[2] * on), k * R[5] * on, k * (R[6] * side + R[8] * on)], i === last ? [0, r[1], b > 0 ? this.nose : q.z] : r); if (i === last) below = s;
      if (i === last && b > 2) add([0, k * Math.min(9000, 34 * b * b * below), 0], [0, r[1], this.nose]);      // running in, she rides up on the water before her a little
    }); }
    if (k > 0) { T.airT = 0; const alive = T.engineOn && !T.stalled; for (const W of T.wheel) if (!W.contact && W.wade > 0) {      // turning wheels are poor paddles
      const u = Math.min(1, W.wade), rim = W.om * 0.405; W.om -= W.om * Math.min(1, dt * 2.5 * u); if (!alive) continue; if (!T.track) { const F = PADDLE * k * u * clamp((rim - T.speed) / 4, -1, 1) * clamp(1.15 - T.speed * Math.sign(rim), 0, 1); add([R[2] * F, 0, R[8] * F], [0, -0.4, 0]); } }
      if (T.track && T.airT === 0) for (const [i, e] of [[0, 1], [1, -1]]) { const b = T.track.side, mean = (b[0].u + b[1].u) / 2, F = T.wheel.some((W) => W.contact) ? 0 : 520 * k * clamp(clamp(mean - T.speed, -3.5, 3.5) - e * 4 * T.steer * Math.sign(mean || 1), -3.5, 3.5); add([R[2] * F, 0, R[8] * F], [e * S.track / 2, -0.5, -0.2]); }      // both race alike far above her speed, so it is the wheel that says which side pushes less
      const e = 1.5 * k * (1 - Math.min(1, wet / 4)), a = T.w.water?.wind; if (a) add([a[0] * e, 0, a[1] * e], [0, 0.6, this.keel[0].z]); }      // the wind takes hold of her tail, which stands higher
    if (k > 0 && !S.dry && up[2] < -0.72 && Math.abs(up[0]) < 0.5) { const F = k * (4200 * (up[1] < 0 ? 1 : smooth(0.72, 0.94, -up[2])) + 2600 * T.om[0]); add([R[1] * F, R[4] * F, R[7] * F], [0, 0, 1.5]); add([-R[1] * F, -R[4] * F, -R[7] * F], [0, 0, -1.5]); }      // a hidden hand (nothing real does it): in four metres of water and more many a car stands on her nose and comes down on her roof. This one comes down on her wheels
    this.fill(dt, k > 0 || this.in[2] > 0 ? yW : -1e9, up, rise); this.power = k * took / 1000;
    const wheels = T.wheel.some((W) => W.contact); this.afloat = k > 0.5 && !wheels ? this.afloat + dt : wheels && !this.sunk ? 0 : this.afloat; if (!this.sunk && (this.cab > 0.88 || (wheels && T.stalled && T.depth > 1.55 && this.cab > 0.62))) this.sunk = true;      // or she stands on the bed with her roof out, and is as full as the lake is high
    if (this.sunk && this.cab < 0.3) this.sunk = false; this.dark = this.cab > (this.dark ? 0.25 : 0.62);
  }
  /** A dead engine that is still in gear holds the wheels, N m for each: she used to roll on along the bed as if somebody had his foot on the clutch. Not while a cable pulls her: then the driver takes the gear out. */
  holds() { const T = this.T; return this.on > 0 && (T.stalled || !T.engineOn) && (!T.lineSet || this.sunk) ? 1500 * this.on : 0; }
  /** How much height a box takes up, whichever way she lies. */
  tall(q, up) { return Math.max(0.12, Math.abs(up[1]) * q.h + Math.abs(up[0]) * q.w + Math.abs(up[2]) * q.l); }
  /** Water runs in through whatever is under it, and out again where it stands higher inside than outside: then the doors give way outwards, and it goes three times as fast. On dry land they stand open. */
  fill(dt, yW, up, rise) {
    const T = this.T, p = T.p, run = (c, y, z, m) => { const h = p[1] + up[1] * y + up[2] * z, out = Math.max(0, yW + lerp(rise[1], rise[0], clamp(z / 3.2 + 0.5, 0, 1)) - h), own = Math.max(0, this.level[c] - h), e = out - own; if (e === 0) return 0; return 0.6 * m * (e > 0 ? 1 : this.on > 0 ? -3 : -7) * Math.sqrt(2 * G * Math.abs(e)); };
    if (this.room[1]) { const q = this.keel.at(-1), g = 1e-4; const v = run(1, 0.56 - T.S.cg, q.z, 230 * g) * dt; this.in[1] = clamp(this.in[1] + v, 0, this.room[1]); if (v <= 0 && this.in[1] < 0.004) this.in[1] = 0; }
    let v = 0; for (const [y, z, m] of this.holes) v += run(2, y, z, m) * dt; this.in[2] = clamp(this.in[2] + v, 0, this.room[2]); if (v <= 0 && this.in[2] < 0.004) this.in[2] = 0;
  }
}
/** The state of a truck that has none yet, or is in no deep water. */
export const DRY = { on: 0, afloat: 0, cab: 0, sunk: false, dark: false, power: 0 };
