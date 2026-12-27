/* Nothing to hold on to, 1986: the morning after the raft the trucks stood in the Mitchell, and the crews had to run to them over a hundred metres of sand and get them out within half an hour. There was no tree. They took the spare wheel off the bonnet, buried it up the beach with a strap round it, and winched on that. Seven teams of fourteen made it (docs/1986.md).
 * Spare: the wheel, wherever it is: on the bonnet, in one's hands, beside a hole, in it, or pulled out again. It can be used on every beach, trial or not. How deep it lies decides what it holds (HOLD), and before it lets go one sees the sand bulge.
 * SAND: the trial. The river has closed the sand round her wheels: that takes more than her own wheels can give, and more than the winch alone can ask of a wheel in the sand. ASSUMED: all forces; measured on her in the game: 14 kN to drag her through dry sand with dead wheels, 8 with her wheels helping, 5 with soft tyres. */
import * as THREE from 'three'; import { clamp, lerp, smooth, ND, DS, DD } from './world.js'; import { LANDS, RIVER, place, metre } from './gulf.js';
const { sin, cos, hypot, max, min, round, abs, PI } = Math, R = 0.40, SPADE = 0.05, DEEPEST = 0.75;
/** What a wheel buried so deep bears before it ploughs through the sand, N. */
export const HOLD = (deep) => 600 + 30000 * deep ** 1.55;
export class Spare {
  constructor(o) { Object.assign(this, o); this.group = new THREE.Group(); this.scene.add(this.group); const m = new THREE.MeshLambertMaterial({ color: '#c26a1c', side: THREE.DoubleSide }); this.strap = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1, 1, 6), m); this.strap.castShadow = true; this.scene.add(this.strap); this.reset(); }
  reset() { this.at = 'bonnet'; this.deep = 0; this.x = this.z = 0; this.yaw = 0; this.roll = 0; this.target = null; this.tip = 0; this.pulled = 0; if (this.S.carry === 'wheel') this.S.carry = null; this.show(); this.model().setSpare?.(true); }
  /** The wheel by itself: a copy of one of those she stands on. */
  show() { const on = this.at !== 'bonnet'; if (on && !this.wheel) { const w = this.model().wheels?.[3]; this.wheel = w ? w.spin.clone(true) : new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.10, 12, 28), new THREE.MeshLambertMaterial({ color: '#1b1b1a' })); this.wheel.position.set(0, 0, 0); this.group.add(this.wheel); } this.group.visible = on; this.strap.visible = this.at === 'buried'; }
  /** Beside the bonnet, where one can reach the wheel on it: left or right. Not at the door: whoever stands there wants to get in. */
  bonnet() { const T = this.truck, f = this.foot, far = (x, z) => { const p = T.point([x, 0, z]); return hypot(f.x - p[0], f.z - p[2]); }; return [1, -1].some((e) => { const l = far(e * 1.15, T.S.zF + 0.05); return l < 1.15 && l < far(e * abs(T.S.exit[0]), T.S.exit[1]) - 0.15; }); }
  sandy(x, z) { const W = this.world; return abs(z) < 74 && x > 2 && x < W.len - 2 && W.sand[W.cell(x, -z)] > 110 && W.waterY(x, z) < W.gridH(x, -z) - 0.05; }
  far(x, z) { const a = this.truck.fairlead(); return hypot(a[0] - x, a[2] - z); }
  /** What one can do with it on foot: [key, text, what happens]. */
  actions() {
    const { S, foot: f, truck: T } = this, out = [], busy = T.lineSet; if (S.own || T.track) return out;
    if (this.at === 'bonnet') { if (!S.carry && this.bonnet() && abs(T.speed) < 0.3) out.push(['E', 'Take the spare wheel off the bonnet', () => this.work('Undoing the strap', 1.6, () => { this.at = 'hand'; S.carry = 'wheel'; this.model().setSpare?.(false); this.noise('strap', 0.6, null, { off: 1 }); this.show(); if (this.sandy(f.x + 6, f.z) || S.task?.stage.id === 'sand') this.say('Roll it up the beach, as far as the cable reaches, and bury it there.', 5); })]); return out; }
    if (this.at === 'hand') { if (this.bonnet()) out.push(['E', 'Strap it back on the bonnet', () => this.work('Strapping it down', 1.6, () => { this.at = 'bonnet'; S.carry = null; this.model().setSpare?.(true); this.noise('strap', 0.7); this.show(); })]); else { const x = f.x + 0.9 * sin(f.yaw), z = f.z + 0.9 * cos(f.yaw), l = this.far(x, z); if (this.sandy(x, z) && l < 70) out.push(['E', l > this.line - 1.5 ? `Too far for the cable (${round(l)} m)` : `Dig here, ${round(l)} m from her winch`, () => { if (l > this.line - 1.5) return this.say('The cable does not reach that far. Nearer to her.', 3); if (l < 7) return this.say('Too close to her. Further up the beach.', 3); this.at = 'hole'; this.deep = 0; this.pulled = 0; this.x = x; this.z = z; this.yaw = f.yaw; S.carry = null; this.noise('wheel', 0.5, [x, f.y, z]); this.show(); this.spade(); }]); out.push(['F', 'Lay it down', () => { this.at = 'lies'; this.x = x; this.z = z; this.yaw = f.yaw; S.carry = null; this.noise('wheel', 0.8, [x, f.y, z]); this.show(); }]); } return out; }
    if (S.carry || hypot(f.x - this.x, f.z - this.z) > 1.9) return out;
    if (this.at === 'lies') out.push(['E', 'Pick up the spare wheel', () => { this.at = 'hand'; S.carry = 'wheel'; this.show(); }]);
    if (this.at === 'hole') { if (this.deep < DEEPEST - 0.01) out.push(['E', `Dig (${round(100 * this.deep)} cm deep)`, () => this.spade()]); if (this.deep >= 0.15) out.push(['F', `Set the wheel in and cover it: holds ${(HOLD(this.deep) / 9810).toFixed(1)} t`, () => this.work('Covering it', 2.4, () => { this.at = 'buried'; this.fill(); this.target = { x: this.x, z: this.z, r: 0.05, grip: 0.12, anchor: 1, wheel: 1, hold: HOLD(this.deep) }; this.show(); this.say(this.deep < 0.3 ? 'That is not deep. She had better help with her wheels.' : 'That should hold. [Q], and your co-driver brings the cable up. Then winch and wheels together: [T] and [W].', 6); })]); }
    if (this.at === 'buried' && !busy) out.push(['E', 'Dig the wheel out again', () => this.work('Digging it out', 1.4 + 3 * this.deep, () => { this.at = 'hand'; S.carry = 'wheel'; this.target = null; this.show(); })]);
    if (this.at === 'out' && !busy) out.push(['E', 'Pick up the spare wheel', () => { this.at = 'hand'; S.carry = 'wheel'; this.target = null; this.show(); }]);
    return out;
  }
  /** One spadeful after the other, for as long as [E] is held. */
  spade() { this.work('Digging', 0.72, () => { this.deep = min(DEEPEST, this.deep + SPADE); this.carve(-SPADE); if (this.keys.has('KeyE') && this.deep < DEEPEST - 0.01 && this.S.mode === 'foot') this.spade(); }); }
  /** The hole grows by so much, and the heap beside it, on the side away from her. */
  carve(by) { const W = this.world, a = this.truck.fairlead(), l = hypot(this.x - a[0], this.z - a[2]) || 1, hx = this.x + (this.x - a[0]) / l * 0.95, hz = this.z + (this.z - a[2]) / l * 0.95, put = (x, z, r, up) => { const ci = round(x / DS), cj = round(-z / DD + (ND - 1) / 2); for (let i = ci - 5; i <= ci + 5; i++) for (let j = cj - 6; j <= cj + 6; j++) { const e = hypot(i * DS - x, (j - (ND - 1) / 2) * DD + z) / r, k = i * ND + j; if (e >= 1) continue; const q = up * (1 - smooth(0.45, 1, e)); W.h[k] += q; W.soft[k] = max(0.03, W.soft[k] + q); W.tread[k] = 0; } W.mark(ci - 6, ci + 6); }; put(this.x, this.z, 0.55, by); put(hx, hz, 0.75, -by * 0.62); }
  fill() { this.carve(this.deep * 0.92); this.heap = this.world.gridH(this.x, -this.z); }
  /** Out it comes: like a cork. */
  torn() { this.at = 'out'; this.target = null; this.pulled = 1; this.show(); this.carve(-0.18); this.say(this.deep < 0.45 ? 'It has come out like a cork. Deeper next time, and wheels and winch together.' : 'The sand has let go. Let her wheels help, low range, and gently.', 6); this.noise('wheel', 1, [this.x, this.world.gridH(this.x, -this.z), this.z], { out: 1 }); return true; }
  update(dt) {
    const { foot: f, S } = this, q = this.truck.lineSet?.target, W = this.world, g = this.group; if (this.at === 'hand' && S.carry !== 'wheel') { this.at = 'lies'; this.show(); } if (this.at === 'bonnet') return;
    if (this.at === 'hand') { const x = f.x + 0.72 * sin(f.yaw - 0.12), z = f.z + 0.72 * cos(f.yaw - 0.12), v = this.was ? (x - this.was[0]) * sin(f.yaw) + (z - this.was[1]) * cos(f.yaw) : 0; this.was = [x, z]; this.roll += v / R; this.x = x; this.z = z; this.yaw = f.yaw; g.position.set(x, W.height(x, z) + R * 0.95, z); g.rotation.set(0, f.yaw, 0.10 * sin(this.roll * 0.5), 'YXZ'); this.wheel.rotation.set(this.roll, 0, 0); return; }
    this.was = null; const y = W.height(this.x, this.z); if (this.at === 'lies' || this.at === 'out') { g.position.set(this.x, y + 0.13, this.z); g.rotation.set(0.06, this.yaw, PI / 2 - 0.05, 'YXZ'); return; }
    if (this.at === 'hole') { const x = this.x + cos(this.yaw) * 1.0, z = this.z - sin(this.yaw) * 1.0; g.position.set(x, W.height(x, z) + 0.13, z); g.rotation.set(0.05, this.yaw, PI / 2 - 0.05, 'YXZ'); return; }
    // buried: it follows the pull a little before it comes, and the sand over it rises
    { const tight = !!q?.wheel && this.truck.winch.tension > 3000; if (tight && !this.tight) this.noise('strap', 0.7, [this.x, y, this.z]); this.tight = tight; }
    if (q?.wheel) { const give = q.give || 0; if (give > this.tip + 0.02) { const ci = round(q.x / DS), cj = round(-q.z / DD + (ND - 1) / 2), up = (give - this.tip) * 0.22; for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 4; j <= cj + 4; j++) { const e = hypot(i * DS - q.x, (j - (ND - 1) / 2) * DD + q.z) / 0.65; if (e < 1) { W.h[i * ND + j] += up * (1 - e * e); W.soft[i * ND + j] += up * (1 - e * e); } } W.mark(ci - 4, ci + 4); this.tip = give; if (give > 0.25 && !this.warned) { this.warned = true; this.say('The sand bulges! It will not hold for ever. Help with the wheels.', 3.5); } } this.x = q.x; this.z = q.z; } else { this.tip = 0; this.warned = false; }
    g.position.set(this.x, y - this.deep + R * 0.7 + this.tip * 0.35, this.z); g.rotation.set(-0.5 - 0.6 * this.tip, this.yaw, 0, 'YXZ'); const a = this.truck.fairlead(), l = hypot(a[0] - this.x, a[2] - this.z) || 1, st = this.strap; st.position.set(this.x + (a[0] - this.x) / l * 0.42, y + 0.03, this.z + (a[2] - this.z) / l * 0.42); st.rotation.set(-PI / 2 + 0.25, Math.atan2(a[0] - this.x, a[2] - this.z), 0, 'YXZ');
  }
}
/** The trial. */
const L = LANDS[1], SPOT = { s: L.s - 9.5, d: L.d + 13 }, GRIP = 17000, FREE = 1.7;      // where she stands in the river, clear of the raft; with how much force the sand holds her, N, and after how many metres it has let go
export const SAND = {
  id: 'sand', n: 2, name: 'Nothing to hold on to', at: 'the beach', par: 200, gate: 632, wide: 16, lift: 600, board: 5,
  brief: 'Next morning. The organisers have driven the trucks back into the river. Run down to yours and get her up here again, wheels, spare and all. There is no tree on this beach. But there is a wheel on your bonnet, and a spade.',
  tank: 'Next morning. The organisers have driven everything back into the river. Bring her up here again.',
  points: (t) => clamp(100 - 45 * max(0, t.t / SAND.par - 1) - 8 * t.pen, 20, 100),
  begin(tour, r) {
    const { S, spare, foot: f, truck: T, world: W } = tour; r.ready = false; spare.reset(); const p = place(metre(this.gate + 2, 0), 2); tour.set({ s: SPOT.s, d: SPOT.d, yaw: 0 }, () => { tour.crossing.reset(1); T.let = 0; f.x = p.s; f.z = -p.d; f.y = W.height(p.s, -p.d); f.yaw = Math.atan2(SPOT.s - p.s, -SPOT.d + p.d); f.pitch = -0.05; S.hour = 6.95; r.x0 = T.p[0]; r.from = T.p[0]; r.slip = 0; r.ready = true; S.task.t = 0; }, 'Night. In the morning the trucks stand in the river again.', T.track ? 'drive' : 'foot');
  },
  /** The river has closed the sand round her wheels: up to GRIP it does not let her move at all, and it lets go little by little over the first metres. */
  tick(tour, dt) { const r = tour.run; if (r?.q !== SAND || !r.ready || tour.truck.track) return; const T = tour.truck, most = GRIP * (1 - smooth(0.25, FREE, r.slip)) * (T.let > 0.5 ? 0.9 : 1); if (most < 100) return; const K = GRIP / 0.05, e = T.p[0] - r.x0; let F = -K * e - 9000 * T.v[0]; if (abs(F) > most) { const over = (abs(F) - most) / K; r.x0 += Math.sign(e) * min(over, abs(e)); if (e > 0) r.slip += min(over, e); F = Math.sign(F) * most; } (T.extra ||= []).push({ f: [F, 0, 0], r: [0, -0.45, 0] }); void dt; },
  step(tour, r) {
    const { S, truck: T, spare } = tour; if (!r.ready) { S.task.t = 0; return; } if (!r.gone && r.slip > FREE - 0.2) { r.gone = true; tour.say('She comes! Keep the winch running, and keep her rolling.', 4); }
    if (spare.pulled) { spare.pulled = 0; S.task.pen++; } if (!r.hint && S.mode === 'drive' && T.wheelSlip > 1.5 && r.slip < 0.3 && S.task.t > 6) { r.hint = 1; tour.say('The river has closed the sand round her wheels. She needs a pull from up there.', 5); }
    const up = T.p[0] > this.gate + 1.5 && abs(T.p[2]) < 40; if (up && S.mode === 'drive') { if (spare.at === 'bonnet' && !T.lineSet) { S.task.torn = S.task.pen; return 'over'; } if (!r.wait) { r.wait = 1; tour.say(T.lineSet ? 'The cable first. Then the wheel.' : 'The wheel! It has to come home as well.', 5); } } else if (!up) r.wait = 0; if (T.p[0] > this.gate + 30 || T.p[0] < 500) return 'off';
  },
  line(tour) { const r = tour.run, { spare: q, truck: T } = tour; if (!r?.ready) return null; return q.at === 'hole' ? `${round(100 * q.deep)} cm deep` : r.slip > FREE - 0.2 ? `${max(0, round(this.gate - T.p[0]))} m to go` : q.at === 'buried' ? `holds ${(HOLD(q.deep) / 9810).toFixed(1)} t` : null; },
  aim(tour) { const T = tour.truck, q = tour.spare; return tour.S.mode === 'foot' && q.at === 'bonnet' && tour.run.slip < 0.5 ? { s: T.p[0], d: -T.p[2] } : place(this.u); },
  tells: (t) => (t.torn ? `the wheel came out ${t.torn === 1 ? 'once' : `${t.torn} times`}` : 'in 1986 only seven of fourteen teams made it'),
};
void lerp; void RIVER;
