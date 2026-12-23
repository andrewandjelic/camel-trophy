/* Records what the ear would get on stretches of the real route: node scenes.mjs -> scenes/<name>.json {dt, frames[], events[]} */
import fs from 'fs'; import { world, VESim } from '../test_physics.mjs'; import { Truck, SPEC } from '../../src/vehicle.js'; import { ROUTE, clamp, smooth } from '../../src/world.js'; import { hear } from '../../src/hear.js';
fs.mkdirSync(new URL('scenes/', import.meta.url), { recursive: true }); const H = 1 / 240, CAB = [0.42, 1.68 - SPEC.cg, -0.12], R4 = (v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(R4) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, R4(x)])) : v;
function scene(name, o) {
  const w = world(), t = new Truck(w, VESim); w.wet = o.wet ?? 0.35; if (o.bridge) w.bridge.laid = 6; t.place(o.s, o.d || 0); t.low = o.low ?? true; t.lock = o.low ?? true; t.gear = 0; const frames = [], events = [], q = {}; let yaw = null, tGear = 0;
  for (let i = 0; i < o.secs / H; i++) {
    const T = i * H; if (i % 4 === 0) {
      const c = o.act(T, t, w, w.locate(t.p[0], t.p[2], q)) || {}, kmh = c.kmh ?? 0, a = w.at(q.s + 5 + Math.abs(t.speed) * 0.6, o.d || 0), f = t.toBody([a.x - t.p[0], 0, a.z - t.p[2]]);
      t.input.steer = clamp(Math.atan2(2 * 2.794 * f[0], f[0] ** 2 + f[2] ** 2) / SPEC.steer, -1, 1); const e = kmh / 3.6 - t.speed;
      const want = c.throttle ?? (kmh ? clamp(0.25 + e * 0.9, 0, t.wheelSlip > 1.2 && !o.flat ? 0.55 : 1) : 0); t.input.throttle += clamp(want - t.input.throttle, -0.06, 0.02); t.input.brake = c.brake ?? (kmh ? clamp(-e * 0.4 - 0.15, 0, 1) : 0.6); t.input.hand = kmh || c.throttle ? 0 : 1;
      const first = t.low ? 2 : 1; if (kmh && t.gear < 1 && t.shiftT <= 0) t.shift(first); if (t.shiftT <= 0 && t.gear > 0 && T > tGear) { const loose = t.wheelSlip > 1.1; if (t.rpm > (o.up || 3150) && t.gear < 5 && t.input.throttle > 0.2 && !loose) { t.shift(t.gear + 1); tGear = T + 0.9; } else if (t.rpm < 1350 && t.gear > first && !loose) { t.shift(t.gear - 1); tGear = T + 0.9; } }
      if (!kmh && t.gear && Math.abs(t.speed) < 0.3 && c.throttle === undefined) t.shift(0);
      t.winch.power = c.winch || 0;
    }
    t.step(H);
    if (i % 4 === 3) {
      const h = Math.atan2(t.R[2], t.R[8]); if (yaw === null) yaw = h; yaw += (((h - yaw + Math.PI * 5) % (Math.PI * 2)) - Math.PI) * (1 - Math.exp(-2.4 / 60)); const s = q.s ?? o.s, rain = o.rain ?? 0, sky = { rain, gust: o.gust ?? 0.3, day: (1 - rain) * clamp(o.A ?? 1, 0.4, 1), hour: o.hour ?? 9 };
      const a = yaw + Math.PI, up = 0.24, chase = { x: t.p[0] + Math.sin(a) * Math.cos(up) * 7.2, y: t.p[1] + 0.62 + Math.sin(up) * 7.2, z: t.p[2] + Math.cos(a) * Math.cos(up) * 7.2, rx: -Math.cos(yaw), rz: Math.sin(yaw) }, c = t.point(CAB), l = Math.hypot(t.R[0], t.R[6]);
      frames.push(R4({ t: T, s: q.s, ...hear(t, w, chase, sky), in: hear(t, w, { x: c[0], y: c[1], z: c[2], rx: -t.R[0] / l, rz: -t.R[6] / l, cab: 1 }, sky) })); for (const k of t.hits) events.push([R4(T), ...k.map(R4)]); t.hits.length = 0;
    }
  }
  const S = { name, dt: 1 / 60, frames, events }; fs.writeFileSync(new URL(`scenes/${name}.json`, import.meta.url), JSON.stringify(S)); const m = (f) => Math.max(...frames.map(f));
  console.log(name.padEnd(7), 's', frames[0].s?.toFixed(0), '->', frames.at(-1).s.toFixed(0), 'v max', m((f) => f.v).toFixed(1), 'slip', m((f) => Math.max(...f.w.map((x) => x.slip))).toFixed(1), 'sink', m((f) => Math.max(...f.w.map((x) => x.sink))).toFixed(2), 'wade', m((f) => Math.max(...f.w.map((x) => x.wade))).toFixed(2), 'depth', m((f) => f.depth).toFixed(2), 'pipe', m((f) => f.pipe).toFixed(2), 'gears', [...new Set(frames.map((f) => f.gear))].join(','), 'rpm', m((f) => f.rpm).toFixed(0), 'pull', m((f) => f.pull).toFixed(2), 'hits', events.length, [...new Set(events.map((e) => e[1]))].join(','));
}
const only = process.argv[2], go = (n, o) => { if (!only || only === n) scene(n, o); };
go('road', { s: 38, low: false, secs: 26, hour: 6.8, act: (T, t, w, q) => ({ kmh: T < 2 ? 0 : q.s < 122 ? 34 : 0 }) });
go('ruts', { s: 148, secs: 28, hour: 8.4, act: (T) => ({ kmh: T < 1 ? 0 : 9 }) });
let H1 = 0; go('bog', { s: 352, secs: 44, hour: 10.7, act: (T, t, w, q) => { if (T < 16) return { kmh: T < 1 ? 0 : 7 }; if (T < 19) return { kmh: 0 }; if (!H1) { H1 = 1; const a = w.at(q.s + 24, 5); t.hook({ x: a.x, y: w.height(a.x, a.z) + 0.9, z: a.z }, 2); } return { kmh: 3, winch: 1 }; } });
go('bridge', { s: 584, bridge: 1, secs: 18, hour: 12.5, act: (T) => ({ kmh: T < 1 ? 0 : 6 }) });
go('river', { s: 872, d: 0.7, wet: 0.8, rain: 0.85, gust: 1.3, hour: 16, A: 0.95, secs: 40, act: (T) => ({ kmh: T < 1 ? 0 : 7 }) });
let H2 = 0; go('climb', { s: 1100, wet: 1, rain: 1, gust: 1.1, hour: 17, A: 0.85, secs: 44, act: (T, t, w, q) => { if (T < 20) return { kmh: T < 1 ? 0 : 12 }; if (T < 22) return { kmh: 0, brake: 1 }; if (!H2) { H2 = 1; const a = w.at(q.s + 22, 4); t.hook({ x: a.x, y: w.height(a.x, a.z) + 0.9, z: a.z }, 2); } return { kmh: 3, winch: 1 }; } });
go('still', { s: 1296, wet: 0.95, rain: 0.05, hour: 18.2, A: 0.35, gust: 0.2, secs: 12, act: () => ({ kmh: 0 }) });
