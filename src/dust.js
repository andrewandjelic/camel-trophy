/* What wheels raise, on all three maps. On dry ground dust: low and thick right behind the tyre, then wider and thinner while the wind carries it off, and golden when the sun stands behind it; clods and grit with it, and torn grass where some grows. On wet ground lumps and a brown spray.
 * There are two reasons for it. The wake: she drives, and every tyre stirs up what lies there. And work: a tyre that spins, slides, stands locked or comes down from a jump throws the ground about, and how much of it goes by the power that is lost there, some 1 kW at the wheel of a 110 with the foot down, 50 at one of the fast car.
 * How a cloud looks and moves is in billow.js, the small things that fly in bits.js, the curtain of river sand in sand.js. */
import { clamp, lerp, smooth, ND, DS, DD, TRIAL } from './world.js'; import { SOIL } from './defender.js'; import { Sand } from './sand.js'; import { Billow } from './billow.js'; import { Bits, CLOD, BLADE } from './bits.js'; import { zone } from './road/plan.js';
/** What the dust of each kind of ground looks like (linear), how much of it a wheel raises, and how long it hangs: the powder of the road, baked earth, dry black clay, river sand, rock. ASSUMED, by eye from films of rallies there. */
export const KINDS = { road: [[0.50, 0.250, 0.140], 1, 1], earth: [[0.47, 0.262, 0.150], 0.42, 0.9], black: [[0.235, 0.198, 0.166], 0.62, 1], sand: [[0.43, 0.315, 0.205], 0.90, 0.80], rock: [[0.42, 0.36, 0.30], 0.05, 0.5], clay: [[0.36, 0.165, 0.088], 0.62, 0.8] };      // clay: the red one of Sabah, which is never as dry
/** What flies in lumps off the tyres: dry, and soaked (linear). */
const LUMPS = { road: [[0.26, 0.125, 0.070], [0.075, 0.034, 0.018]], earth: [[0.21, 0.11, 0.062], [0.066, 0.034, 0.020]], black: [[0.085, 0.072, 0.063], [0.030, 0.0265, 0.0225]], sand: [[0.46, 0.33, 0.215], [0.17, 0.125, 0.085]], rock: [[0.2, 0.15, 0.11], [0.08, 0.06, 0.05]], clay: [[0.20, 0.090, 0.045], [0.050, 0.024, 0.012]] };
export const lump = (g, wet) => { const [a, b] = LUMPS[kindOf(g)]; return a.map((v, i) => lerp(v, b[i], wet)); };
/** Which one a wheel stands on. */
export const kindOf = (g) => (g.rock > 0.5 ? 'rock' : g.sand > 0.5 ? 'sand' : g.black > 0.5 ? 'black' : g.road > 0.4 ? 'road' : 'earth');

export class Dust {
  /** air: the light the other puffs live in (fx.js). sun: where it stands. */
  constructor(scene, world, air, sun) {
    if (world.arid) { SOIL[0].value.set(0.120, 0.078, 0.050); SOIL[1].value.set(0.330, 0.245, 0.170); }      // here the mud is grey-brown, and dries pale
    const H = (x, z) => world.height(x, z); this.w = world; this.T = 0; this.mem = new Map(); this.wind = [1.5, 0.7]; this.cloud = new Billow(scene, air, sun, H, world.arid || TRIAL ? 0 : 0.45); this.mesh = this.cloud.mesh; this.bits = new Bits(scene, air, sun, H); if (world.arid) this.sand = new Sand(scene, air, sun);
  }
  /** One puff by itself, for the hooves of the herds. */
  add(x, y, z, vx, vy, vz, size, col, thick, ground, life, grow) { this.cloud.add(x, y, z, vx, vy, vz, 0.55 * size, 0.55 * grow, life, 0.7 * thick, col); }
  /** What a wheel stands on: which kind it is, its colours there (the earth of Burundi is red, the palm flat pale), how much grass grows. */
  under(g) {
    if (!this.w.arid) return { kind: g.deck || g.fixed ? 'rock' : 'clay', col: KINDS.clay[0], dark: LUMPS.clay, turf: 0, green: 0 }; const kind = kindOf(g), s = g.s || 0, col = [...KINDS[kind][0]], dark = LUMPS[kind].map((c) => [...c]);
    if (s > 480) { const z = zone(s), pale = smooth(1440, 1470, s); [[0.92, 0.70, 0.62], [1.06, 1.16, 1.14]].forEach((c, j) => { const k = j ? pale : z.red; for (const q of [col, ...dark]) q.forEach((v, i) => { q[i] = v * lerp(1, c[i], k); }); }); }
    const k = Math.round(s / DS) * ND + Math.round((g.d || 0) / DD + (ND - 1) / 2); return { kind, col, dark, turf: (this.w.grass?.[k] || 0) / 255, green: s > 480 ? zone(s).green : 0 };
  }
  /** What the wheels of a truck raise in dt seconds. dry: 1 after weeks without rain, 0 when all is wet. */
  truck(t, dt, dry, rain = 0) {
    const w = this.w, R = () => Math.random() - 0.5, v = Math.hypot(t.v[0], t.v[2]), fwd = [t.R[2], t.R[5], t.R[8]], left = [t.R[0], t.R[3], t.R[6]], C = this.cloud, T = this.T, floor = t.input.throttle; if (!(dt > 0)) return; if (!w.arid) dry = (TRIAL ? 0.75 : 0.40) * (1 - smooth(0.37, 0.62, w.wet));      // under the trees the ground never gets as dry as in the open yard
    if (w.arid) { if (t.dust > 0) t.dust = Math.max(0, t.dust - dt * (0.02 * rain + 0.25 * Math.min(1, t.depth || 0))); this.sand.truck(t, dt, T, 1 - dry); if (dry > 0.05) t.dust = clamp((t.dust || 0) + dt * dry * smooth(2, 14, v) * 0.010 * KINDS[kindOf(t.wheel[2].g)][1], 0, 0.95); }      // it settles on her as well: after a mile one no longer sees what colour she is. Rain washes it off, and a ford
    const key = t.uid ??= Math.random(), M = this.mem.get(key) || this.mem.set(key, { wake: [0, 0, 0, 0], work: [0, 0, 0, 0], grit: [0, 0, 0, 0], air: [0, 0, 0, 0], fall: [0, 0, 0, 0] }).get(key);
    t.wheel.forEach((W, i) => {
      if (!W.contact) { M.air[i] += dt; M.fall[i] = -t.v[1]; return; } const flew = M.air[i]; M.air[i] = 0; if (W.wade > 0.02) return; const g = W.g, c = W.c, { kind, col, dark, turf, green } = this.under(g), [, much, hang] = KINDS[kind], rear = i > 1, y = g.h ?? c[1] - 0.4, soak = kind === 'black' ? 1 - smooth(0.02, 0.25, w.soaked || 0) : 1, soft = w.arid ? 1 : 1 - smooth(0.03, 0.10, W.soft || 0), k0 = dry * soak * much * soft * (1 - turf * (0.45 + 0.40 * green));
      const spin = W.spin || 0, tread = Math.abs(W.om) * 0.405, cs = Math.cos(W.steer || 0), sn = Math.sin(W.steer || 0), h = [0, 1, 2].map((d) => fwd[d] * cs + left[d] * sn), side = t.v[0] * left[0] + t.v[1] * left[1] + t.v[2] * left[2] + t.om[1] * t.axle[i >> 1].z, skid = W.slip > 0.3 ? side : 0;
      // the wake
      const go = v + 0.3 * Math.abs(spin), k = k0 * smooth(1.6, 11, go) * (rear ? 1 : 0.55); if (k > 0.02 && (M.wake[i] += dt * (2 + Math.min(16, go) * 0.65) * (rear ? 1 : 0.45)) > 1) { M.wake[i] = Math.min(1, M.wake[i] - 1); const s = Math.sign(W.om) || 1, f = Math.min(2.2, 0.08 * v);
        C.add(c[0] - h[0] * 0.30 * s + R() * 0.2, y + 0.22, c[2] - h[2] * 0.30 * s + R() * 0.2, t.v[0] * 0.34 - h[0] * f * s + R() * 1.1, 0.35 + 0.10 * Math.min(12, go) * Math.random(), t.v[2] * 0.34 - h[2] * f * s + R() * 1.1, 0.34 + 0.22 * Math.random(), (0.75 + 1.75 * k) * (0.6 + 0.8 * Math.random()), (2.4 + 4.2 * k * Math.random() + 1.6 * k) * hang, 0.12 + 0.32 * k, col, dark[0], 0.25); }
      // the work: the power that goes into the ground there, kW. A tyre that grips shears it a little too, most of all while she pulls away with the foot down
      const F = t.track ? Math.min(0.6 * W.N, Math.abs(t.track.side[i & 1].F) / 2) : Math.abs(W.Fx || 0), P = (F * (Math.abs(spin) + 0.06 * tread + 0.35 * smooth(0.6, 1, floor) * smooth(9, 2, v)) + 0.5 * W.N * Math.abs(skid)) / 1000, q = clamp(Math.log2(1 + P / 0.35) / 7.2, 0, 1), hard = smooth(0.12, 0.30, q), ux = -spin * h[0] + skid * left[0], uz = -spin * h[2] + skid * left[2], u = Math.hypot(ux, uz) || 1e-6, throwS = Math.min(6.5, 0.42 * u) / u, wet = 1 - dry * soak;      // ux, uz: how the tread moves over the ground, which is the way it throws things
      if (hard > 0 && soft > 0 && much > 0.1) {
        if (dry * soak > 0.08) { M.work[i] += dt * hard * (2 + 15 * q) * (rear ? 1 : 0.8); while (M.work[i] > 1) { M.work[i]--; const s = Math.random(), high = rear && q > 0.6 && spin > 3 && s < 0.4 ? 1 : 0, a = Math.random(), way = 0.5 + 0.9 * a, out = rear ? 0 : W.side * (0.6 + 1.3 * Math.random());      // high: the rooster tail. out: under the front wheels it comes out at her side
          C.add(c[0] + ux * throwS * 0.05 + R() * 0.24, y + 0.10 + 0.12 * a, c[2] + uz * throwS * 0.05 + R() * 0.24, 0.28 * t.v[0] + ux * throwS * way + out * left[0] + R() * 1.0, 0.30 + 0.9 * q * a + high * (0.8 + 2.6 * q * a), 0.28 * t.v[2] + uz * throwS * way + out * left[2] + R() * 1.0, 0.15 + 0.23 * q + 0.10 * a, (0.30 + 2.0 * q) * (0.65 + 0.7 * Math.random()), (1.7 + 2.6 * q + 3.6 * q * Math.random()) * hang, (0.06 + 0.76 * q) * lerp(0.35, 1, Math.min(1, 1.6 * k0)), col, dark[0], 0.45 + 0.55 * q); } }
        if (wet > 0.3 && q > 0.3) { M.work[i] += dt * (4 + 12 * q) * wet; if (M.work[i] > 1) { M.work[i] = 0; C.add(c[0] + R() * 0.2, y + 0.12, c[2] + R() * 0.2, 0.3 * t.v[0] + ux * throwS + R(), 0.5 + 1.3 * q, 0.3 * t.v[2] + uz * throwS + R(), 0.14 + 0.12 * q, 0.35 + 0.5 * q, 0.6 + 0.6 * q, 0.16 + 0.22 * q, dark[1].map((v) => 3.2 * v)); } }      // wet: a brown mist that is gone again at once
        const n = (M.grit[i] += dt * hard * (rear ? 1 : 0.55) * (20 + 300 * q * q) * (kind === 'sand' ? 0.12 : kind === 'rock' ? 0.05 : 1) * smooth(0.25, 1.2, u + 0.25 * tread)); for (let j = 1; j <= n; j++) { M.grit[i]--; this.clod(W, i, h, left, ux, uz, u, q, y, t, dark, wet); }
        if (turf > 0.2 && u > 0.8 && Math.random() < dt * 26 * q * turf) for (let j = 0; j < 2; j++) { const lush = Math.max(w.lush || 0, 0.8 * zone(g.s || 0).green); this.bits.add(T, c[0] + R() * 0.3, y + 0.05, c[2] + R() * 0.3, 0.3 * t.v[0] + ux * throwS * 1.2 + R() * 1.6, 1.2 + 2.6 * q * Math.random(), 0.3 * t.v[2] + uz * throwS * 1.2 + R() * 1.6, 0.07 + 0.13 * Math.random(), BLADE, [lerp(0.42, 0.17, lush), lerp(0.30, 0.19, lush), lerp(0.14, 0.06, lush)].map((v) => v * (0.7 + 0.6 * Math.random())), 9); }
      }
      // down from a jump: it is pressed out from under her on all sides
      if (flew > 0.13 && M.fall[i] > 0.9 && soft > 0) { const a = clamp((M.fall[i] - 0.7) / 3.2, 0, 1), n = Math.round((3 + 6 * a) * Math.min(1, 1.6 * k0)); for (let j = 0; j < n; j++) { const e = (j + Math.random()) / n * 6.283, f = 1.2 + 3 * a * Math.random(); C.add(c[0] + Math.cos(e) * 0.25, y + 0.14, c[2] + Math.sin(e) * 0.25, 0.4 * t.v[0] + Math.cos(e) * f, 0.4 + 0.9 * a * Math.random(), 0.4 * t.v[2] + Math.sin(e) * f, 0.22 + 0.16 * a, 0.7 + 1.0 * a, (2 + 3.5 * a * Math.random()) * hang, 0.22 + 0.5 * a, col, dark[0], 0.7); }
        for (let j = 0; j < 14 * a && kind !== 'rock'; j++) { const e = Math.random() * 6.283, f = 1 + 3 * Math.random(); this.bits.add(T, c[0] + Math.cos(e) * 0.2, y + 0.04, c[2] + Math.sin(e) * 0.2, 0.5 * t.v[0] + Math.cos(e) * f, 0.8 + 2 * a * Math.random(), 0.5 * t.v[2] + Math.sin(e) * f, 0.010 + 0.022 * Math.random(), CLOD, dark[0].map((v, d) => lerp(v, dark[1][d], wet) * (0.7 + 0.7 * Math.random()))); } }
    });
  }
  /** A clod or a grain off a tyre. The tread carries it up a little way round, and it leaves along the tangent, the fine stuff in a fan, a few pieces high up: that is the rooster tail. */
  clod(W, i, h, left, ux, uz, u, q, y, t, dark, wet) {
    const R = () => Math.random() - 0.5, e = Math.random(), a = 0.16 + 0.75 * Math.random() ** 1.6, f = Math.min(17, u + 0.25 * Math.abs(W.om) * 0.405) * (0.30 + 0.55 * Math.random()), dx = ux / u, dz = uz / u, s = e < 0.78 ? 0.007 + 0.012 * Math.random() : e < 0.965 ? 0.018 + 0.024 * Math.random() : 0.040 + 0.040 * Math.random(), c = W.c, k = Math.random();
    this.bits.add(this.T, c[0] + dx * 0.26 + left[0] * R() * 0.22, y + 0.03 + 0.12 * a, c[2] + dz * 0.26 + left[2] * R() * 0.22, t.v[0] + dx * f * Math.cos(a) + left[0] * R() * 1.6, f * Math.sin(a) + 0.4, t.v[2] + dz * f * Math.cos(a) + left[2] * R() * 1.6, s, CLOD, dark[0].map((v, d) => lerp(v, dark[1][d], wet) * (0.65 + 0.8 * k)), 1.7);
  }
  /** near: 1 while the camera follows her from behind. gust: how hard the wind blows. cam: the camera of this picture. trucks: whatever drives. high: how many pixels the picture is high. */
  update(dt, sun, near, gust, cam, trucks = [], high = 800) {
    this.T += dt; const wx = this.wind[0] * (0.5 + 1.4 * gust), wz = this.wind[1] * (0.5 + 1.4 * gust), C = this.cloud; this.near = (this.near ?? near) + (near - (this.near ?? near)) * Math.min(1, dt * 3); C.step(dt, wx, wz, trucks); C.draw(cam, sun, lerp(2.0, 3.6, this.near), trucks); this.bits.update(this.T, sun, wx, wz, 2 * Math.tan(cam.fov * Math.PI / 360) / high); this.sand?.update(this.T, sun, 1 - (this.dry ?? 1));
  }
  clear() { this.sand?.clear(); this.cloud.clear(); this.bits.clear(); this.mem.clear(); }
}
