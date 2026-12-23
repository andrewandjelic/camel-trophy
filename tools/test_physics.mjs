/* Drives the truck in Node and checks it behaves. Run: node tools/test_physics.mjs */
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
import { World, ROUTE, clamp } from '../src/world.js'; import { Truck, SPEC, inside } from '../src/vehicle.js';
const url = (p) => new URL('../' + p, import.meta.url), b = fs.readFileSync(url('assets/dem.bin'));
const ctx = vm.createContext({ console }); vm.runInContext(fs.readFileSync(url('vendor/sim.js'), 'utf8'), ctx); export const VESim = vm.runInContext('VESim', ctx);
export const world = () => new World(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const H = 1 / 240;
/** A plain tilted plane for checks with a known answer: left side high. */
const plane = (k) => ({ wet: 0, flow: 0, trunks: [], items: [], waterY: () => -1e9, deform() {}, at: () => ({ yaw: 0 }), ground(x, z, y, o) { const n = 1 / Math.hypot(1, k()); o.h = k() * x; o.soft = o.slick = o.deck = o.s = o.d = 0; o.fixed = true; o.nx = -k() * n; o.nz = 0; o.ny = n; return o; } });
/** A plain driver: follows the line `d`, holds a speed. */
export function drive(t, w, secs, kmh, o = {}) {
  const q = {}, log = []; t.input.hand = 0; let gear = o.gear || 2; t.gear = gear; let bad = 0;
  for (let i = 0; i < secs / H; i++) {
    if (i % 8 === 0) {
      w.locate(t.p[0], t.p[2], q); const a = w.at(q.s + 5 + Math.abs(t.speed) * 0.6, o.d || 0), f = t.toBody([a.x - t.p[0], 0, a.z - t.p[2]]);
      t.input.steer = clamp(Math.atan2(2 * 2.794 * f[0], f[0] ** 2 + f[2] ** 2) / SPEC.steer, -1, 1);
      const e = kmh / 3.6 - t.speed; t.input.throttle = clamp(0.25 + e * 0.9, 0, t.wheelSlip > 1.2 && !o.flat ? 0.5 : 1); t.input.brake = clamp(-e * 0.4 - 0.15, 0, 1);
      if (o.until && q.s > o.until) break;
      if (i % (240 * (o.every || 2)) === 0) log.push(`${(i * H).toFixed(0)}s s=${q.s.toFixed(0)} d=${q.d.toFixed(1)} ${(t.speed * 3.6).toFixed(1)}km/h rpm${t.rpm.toFixed(0)} p${t.pitchDeg.toFixed(0)} r${t.rollDeg.toFixed(0)} N${t.wheel.map((x) => (x.N / 1000).toFixed(1)).join('/')} sink${Math.max(...t.wheel.map((x) => x.sink)).toFixed(2)} dmg${t.damage.toFixed(0)}`);
    }
    t.step(H); o.with?.step(H); if (!Number.isFinite(t.p[1]) || Math.abs(t.v[1]) > 30) { bad = 1; break; }
  }
  w.locate(t.p[0], t.p[2], q); return { s: q.s, d: q.d, log, bad };
}
if (process.argv[1].endsWith('test_physics.mjs')) {
  const show = process.argv.includes('-v'), only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
  const T = (n, f) => { if (only && !n.includes(only)) return; const t0 = Date.now(); try { const m = f(); console.log('ok  ', n, m || '', `(${Date.now() - t0} ms)`); } catch (e) { console.log('FAIL', n, e.message); process.exitCode = 1; } };
  const out = (r) => { if (show) console.log(r.log.join('\n')); assert(!r.bad, 'blew up'); return r; };
  T('rest', () => { const w = world(), t = new Truck(w, VESim); t.place(60); for (let i = 0; i < 960; i++) t.step(H); const x = [...t.p]; for (let i = 0; i < 2400; i++) t.step(H); const c = Math.hypot(t.p[0] - x[0], t.p[2] - x[2]); assert(c < 0.03, 'creeps ' + c); const N = t.wheel.reduce((s, q) => s + q.N, 0) / 9.81; assert(Math.abs(N - 2978) < 130, 'weight ' + N); return `creep ${(c * 1000).toFixed(1)} mm, weighs ${N.toFixed(0)} kg, comp ${t.axle.map((a) => (a.y * 1000).toFixed(0))} mm`; });
  /** A gentle slope along the truck, with ice under the wheels in `list`. */
  const icy = (list, slope = 0.105) => { let at = []; const n = 1 / Math.hypot(1, slope), w = { wet: 1, flow: 0, trunks: [], items: [], waterY: () => -1e9, deform() {}, at: () => ({ yaw: 0 }), ground(x, z, y, o) { o.h = slope * z; o.soft = o.deck = o.s = o.d = o.nx = 0; o.nz = -slope * n; o.ny = n; const ice = at.some((q) => Math.hypot(x - q.c[0], z - q.c[2]) < 0.5); o.slick = ice ? 2.2 : 0; o.fixed = !ice; return o; } }, t = new Truck(w, VESim); t.placeAt(0, 0, 0); for (let i = 0; i < 480; i++) t.step(H); at = list.map((i) => t.wheel[i]); return t; };
  T('diff lock', () => {                                                   // one wheel, or a whole axle, on ice: she only climbs with the lock in. One wheel of each axle: not even then, the axle diffs are open
    const go = (list, lock) => { const t = icy(list), z = t.p[2]; Object.assign(t, { lock, dog: lock, gear: 1 }); Object.assign(t.input, { hand: 0, throttle: 0.5 }); for (let i = 0; i < 960; i++) t.step(H); return t.p[2] - z; }, m = [[0], [3], [2, 3], [0, 3]].map((l) => [go(l, false), go(l, true)]);
    m.forEach(([open, shut], i) => { assert(open < 0, 'climbs without the lock ' + open); assert(i < 3 ? shut > 8 : shut < 0, `case ${i} with the lock ${shut}`); }); return m.map((q) => q.map((v) => v.toFixed(1)).join(' / ')).join(', ') + ' m';
  });
  T('diff lock in and out', () => {                                        // not against a spinning wheel, and not out again while the shafts are wound up
    const t = icy([0]); Object.assign(t, { lock: false, dog: false, gear: 1 }); Object.assign(t.input, { hand: 0, throttle: 0.5 }); for (let i = 0; i < 480; i++) t.step(H); t.lock = true; for (let i = 0; i < 240; i++) t.step(H); assert(!t.dog, 'went in against a spinning wheel');
    t.input.throttle = 0; t.input.brake = 1; let n = 0; while (!t.dog && n < 960) { t.step(H); n++; } assert(t.dog, 'never went in');
    const u = icy([], 0); Object.assign(u, { gear: 1, low: false }); Object.assign(u.input, { hand: 0, steer: 1 }); const roll = (s, v) => { for (let i = 0; i < s * 240; i++) { u.input.throttle = clamp(0.12 + (v - Math.abs(u.speed)) * 0.5, 0, 0.6); u.step(H); } }; roll(5, 1.8); u.lock = false; roll(1, 1.8); assert(u.dog, 'came out wound up'); const wind = u.wind; u.input.steer = 0; let k = 0; while (u.dog && k < 40) { roll(0.1, 1.8); k++; } assert(!u.dog, 'never came out'); return `in ${(n * H).toFixed(1)} s after the foot came off, out ${(k / 10).toFixed(1)} s after the wheel was straight (${Math.abs(wind).toFixed(0)} N m a wheel)`;
  });
  T('hand brake', () => { const go = (list, lock) => { const t = icy(list, 0.18), z = t.p[2]; t.lock = t.dog = lock; t.input.hand = 1; for (let i = 0; i < 960; i++) t.step(H); return z - t.p[2]; }, a = go([], false), b = go([2, 3], false), c = go([2, 3], true); assert(a < 0.05 && b > 1 && c < 0.05, [a, b, c].join(' ')); return `rear wheels on ice: slides ${b.toFixed(1)} m, with the diff lock ${c.toFixed(2)} m`; });
  T('trucks do not stick', () => {                                         // into a parked truck from every side, then back out
    let seed = 7, far = 0, hits = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, flat = plane(() => 0), touch = (a, b) => [[a, b], [b, a]].some(([p, q]) => p.hull.some((h) => { const x = p.point(h.r); return inside(q.S, q.toBody([x[0] - q.p[0], x[1] - q.p[1], x[2] - q.p[2]])); }));
    for (let c = 0; c < 48; c++) {
      const b = new Truck(flat, VESim), a = new Truck(flat, VESim, ['110', '90', 'disco'][c % 3]), dir = c / 48 * 6.283, off = (rnd() - 0.5) * 2, yaw = dir + Math.PI + (rnd() - 0.5) * 0.5, v = 2 + rnd() * 5; b.placeAt(0, 0, 0); b.input.hand = 1; for (let i = 0; i < 200; i++) b.step(H); b.still = true; b.awake = 0;
      a.placeAt(Math.sin(dir) * 7 + Math.cos(dir) * off, Math.cos(dir) * 7 - Math.sin(dir) * off, yaw); a.others = [b]; a.v.set([Math.sin(yaw) * v, 0, Math.cos(yaw) * v]); a.wheel.forEach((w) => { w.om = v / 0.405; }); a.gear = 2; Object.assign(a.input, { hand: 0, throttle: 0.4, steer: rnd() - 0.5 }); let hit = 0; for (let i = 0; i < 960 && !(hit && i > hit + 200); i++) { a.step(H); if (!hit && touch(a, b)) hit = i; } if (!hit) continue; hits++;
      Object.assign(a.input, { throttle: 0, brake: 1 }); for (let i = 0; i < 120; i++) a.step(H); a.gear = -1; Object.assign(a.input, { throttle: 0.7, brake: 0, steer: 0 }); let free = 0; for (let i = 0; i < 1200 && free < 150; i++) { a.step(H); free = touch(a, b) ? 0 : free + 1; } assert(free >= 150, `crash ${c} holds her`); far = Math.max(far, Math.hypot(b.p[0], b.p[2]));
    } assert(hits > 40); return `${hits} crashes, a parked truck shoved ${far.toFixed(1)} m at most`;
  });
  T('tilt', () => {                                                        // tips where the geometry says: a loaded 110 goes at 30-odd degrees
    let k = 0; const w = plane(() => k), t = new Truck(w, VESim); t.placeAt(0, 0, 0); let deg = 0;
    for (; deg < 60 && t.wheel[0].N + t.wheel[2].N + (deg < 5 ? 1 : 0) > 0; deg += 1.5 / 240) { k = Math.tan(deg * Math.PI / 180); t.step(H); }
    assert(deg > 28 && deg < 40, 'uphill wheels lift at ' + deg.toFixed(1)); return `uphill wheels lift at ${deg.toFixed(1)} deg`; });
  T('road', () => { const w = world(), t = new Truck(w, VESim); t.place(40); t.low = false; const r = out(drive(t, w, 14, 25, { gear: 2, until: 140 })); assert(r.s > 110 && Math.abs(r.d) < 1.2, `s=${r.s}, d=${r.d}`); return `reached ${r.s.toFixed(0)}`; });
  T('ruts', () => { const w = world(), t = new Truck(w, VESim); t.place(140); const r = out(drive(t, w, 60, 9, { gear: 2, until: 335, every: 5 })); return `reached ${r.s.toFixed(0)} dmg ${t.damage.toFixed(0)}`; });
  T('bog slow', () => { const w = world(), t = new Truck(w, VESim); t.place(338); const r = out(drive(t, w, 40, 8, { gear: 2, until: 420, every: 4 })); return `reached ${r.s.toFixed(0)}`; });
  T('bog winch', () => { const w = world(), t = new Truck(w, VESim); t.place(338); let r = out(drive(t, w, 25, 7, { gear: 2, until: 420, every: 5 })); const a = w.at(r.s + 24, 5); t.lock = true; t.hook({ x: a.x, y: w.height(a.x, a.z) + 0.9, z: a.z }, 1); t.winch.power = 1; r = out(drive(t, w, 45, 4, { gear: 1, every: 5, until: r.s + 17 })); return `winched to ${r.s.toFixed(0)}, line ${(t.winch.tension / 1000).toFixed(0)} kN`; });
  T('bridge', () => { const w = world(), t = new Truck(w, VESim); w.bridge.laid = 6; t.place(578); const r = out(drive(t, w, 30, 6, { gear: 1, until: 612, every: 1 })); assert(r.s > 608 && t.up > 0.9, `s=${r.s}`); return `crossed, dmg ${t.damage.toFixed(1)}`; });
  T('no bridge', () => { const w = world(), t = new Truck(w, VESim); t.place(580); const r = out(drive(t, w, 30, 6, { gear: 1, until: 612, every: 1 })); assert(r.s < 606, 'should not get across bare logs driven down the middle'); return `stopped at ${r.s.toFixed(0)}`; });
  T('side', () => { const w = world(), t = new Truck(w, VESim); t.place(680); const r = out(drive(t, w, 60, 8, { gear: 1, until: 800, d: 0.3, every: 5 })); return `reached ${r.s.toFixed(0)} up ${t.up.toFixed(2)}`; });
  T('river', () => { const w = world(), t = new Truck(w, VESim); t.place(870); const r = out(drive(t, w, 50, 7, { gear: 1, until: 930, d: 0.7, every: 4 })); return `reached ${r.s.toFixed(0)} depth ${t.depth.toFixed(2)}`; });
  T('climb', () => { const w = world(), t = new Truck(w, VESim); w.wet = 0.9; t.place(1085); const r = out(drive(t, w, 50, 12, { gear: 2, until: 1215, every: 4 })); return `reached ${r.s.toFixed(0)}`; });
  T('rescue', () => {                                                      // the Dutch truck lies on its right side; a cable to the high side of its cage brings it back over
    const w = world(); w.wet = 1; const n = new Truck(w, VESim), t = new Truck(w, VESim), a = w.at(ROUTE.rescue + 2, 0.2); n.placeAt(a.x, a.z, a.yaw + Math.PI / 2, 0); n.engineOn = false; n.rpm = 0; n.input.hand = 1;      // it rains by then: on ground this wet she once slid along on the cable instead
    n.layOver(); const lay = n.up; assert(Math.abs(lay) < 0.45, 'should lie on its side, up ' + lay.toFixed(2)); const hook = [0.72, 1.80 - SPEC.cg, -0.1], high = n.point(hook)[1] - w.height(n.p[0], n.p[2]); assert(high > 1.1, 'hook is on the low side: ' + high.toFixed(2) + ' m');
    t.place(ROUTE.rescue - 12); t.input.hand = 1; t.input.brake = 1; for (let i = 0; i < 400; i++) t.step(H); assert(t.hook({ truck: n, r: hook }, 1), 'cable too short'); t.winch.power = 1; let peak = 0, k = 0;
    for (; k < 60 / H && !(n.up > 0.86 && Math.hypot(...n.om) < 0.6); k++) { t.step(H); n.step(H); peak = Math.max(peak, t.winch.tension); if (show && k % 480 === 0) console.log((k * H).toFixed(0), 'up', n.up.toFixed(2), 'pull', (t.winch.tension / 1000).toFixed(1), 'line', t.lineLen().toFixed(1)); }
    assert(n.up > 0.86, 'still over: up ' + n.up.toFixed(2)); return `up ${lay.toFixed(2)} -> ${n.up.toFixed(2)} in ${(k * H).toFixed(0)} s, ${(peak / 1000).toFixed(0)} kN, our truck up ${t.up.toFixed(2)}`; });
  const dutch = (w) => { const n = new Truck(w, VESim), a = w.at(ROUTE.rescue + 2, 0.2); n.placeAt(a.x, a.z, a.yaw + Math.PI / 2, 0); n.engineOn = false; n.rpm = 0; n.input.hand = 1; n.layOver(); return n; }, apart = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
  T('solid', () => {                                                       // she cannot drive through another truck: one on its side, a parked one from behind, a parked one's flank
    const say = [];
    for (const kmh of [8, 25]) { const w = world(), n = dutch(w), t = new Truck(w, VESim); t.others = [n]; t.place(ROUTE.rescue - 12); let near = 99, r = { bad: 0 }; for (let i = 0; i < 90 && !r.bad; i++) { r = drive(t, w, 0.1, kmh, { gear: 2, with: n }); near = Math.min(near, apart(t, n)); }
      assert(!r.bad && Number.isFinite(n.p[1]) && Math.hypot(...n.v) < 3, 'blew up'); assert(near > 2.6, `${kmh} km/h: into the truck on its side, centres ${near.toFixed(2)} m apart`); say.push(near.toFixed(1)); }
    for (const [kmh, d, least] of [[10, 0, 4.4], [35, 0, 4.1], [12, 1.2, 1.7]]) { const w = world(), n = new Truck(w, VESim), t = new Truck(w, VESim); n.place(75, 0); n.input.hand = 1; for (let i = 0; i < 300; i++) n.step(H); n.still = true; const at = [...n.p]; t.others = [n]; t.place(58, d); let near = 99, r; for (let i = 0; i < 60; i++) { r = drive(t, w, 0.1, kmh, { gear: 2, d }); near = Math.min(near, apart(t, n)); if (r.bad) break; }
      assert(!r.bad && t.up > 0.5, `${kmh} km/h: up ${t.up.toFixed(2)}`); assert(near > least, `${kmh} km/h, ${d} m to the side: through a parked truck, centres ${near.toFixed(2)} m apart`); assert.deepEqual([...n.p], at, 'the parked one moved'); say.push(near.toFixed(1)); }
    return `centres stay ${say.join(', ')} m apart`; });
  T('rollover', () => { const w = world(), t = new Truck(w, VESim); t.place(60, 0, 0, 0.6); t.om[2] = 4.2; for (let i = 0; i < 1200; i++) t.step(H); assert(Number.isFinite(t.p[1])); return `up ${t.up.toFixed(2)}`; });
}
