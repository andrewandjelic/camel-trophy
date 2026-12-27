/* The land of 1991 with trucks on it, without a browser: what tools/test_road.mjs drives with, and whoever builds a trial of the road. world() makes the land, truck() a vehicle, go() drives it along a way as a steady driver would. SOFT=1 in front of a check: with the air let out of her tyres. */
import fs from 'fs'; import vm from 'vm'; globalThis.location = { hash: '#plain' }; const R = new URL('../', import.meta.url);
export const M = await import(new URL('src/savannah.js', R)), Wd = await import(new URL('src/world.js', R)), { Truck, KINDS } = await import(new URL('src/vehicle.js', R)), Soil = await import(new URL('src/soil.js', R)), Road = await import(new URL('src/road/plan.js', R)), { watch } = await import(new URL('src/steady.js', R)); export const { clamp, lerp, smooth, ND, DS, DD, HALF, noise } = Wd, H = 1 / 240;
const ctx = vm.createContext({ console }); vm.runInContext(fs.readFileSync(new URL('vendor/sim.js', R), 'utf8'), ctx); export const VESim = vm.runInContext('VESim', ctx);
export const truck = (W, kind = 'disco') => { const t = new Truck(W, VESim, kind); t.others = []; if (!t.track) t.let = +(process.env.SOFT || 0); return t; };
export const world = () => { const W = new M.Savannah(); W.items = []; W.trunks = []; W.near2 = []; W.wet = 0; return W; };
/** So much rain is in the ground: seconds of it in the black soil, and in all the others. */
export const rain = (W, t, top = Math.min(t, 60)) => { if (!t) { Soil.dry(W); return; } W.rained = t; Soil.soak(W, 1, 0, 0, true); W.top = top; Soil.law(t, top); };
/** Drives along the line L (as trace() makes them) from metre u0 to u1. pace: km/h, grip: m/s2 he takes in a bend, off: m to the left of the line, thorns: with the thicket. each(u, t, time) may give { want: km/h, low }. Returns { u, time, stuck, lean, top, off, damage }. */
export function go(W, L, t, u0, u1, { pace = 36, grip = 3, most = 400, each = null, place = true, low = false, off = 0, thorns = false } = {}) {
  const at = (u) => { const i = L.closed ? ((Math.round(u / L.step) % L.n) + L.n) % L.n : clamp(Math.round(u / L.step), 0, L.n); return [L.S[i] - L.TD[i] * off, L.D[i] + L.TS[i] * off, L.TS[i], L.TD[i]]; };
  if (place) { const [s, d, a, b] = at(u0); t.place(s, d, Math.atan2(b, a)); t.v.fill(0); t.om.fill(0); Object.assign(t, { gear: 1, wantGear: 1, shiftT: 0, low, lock: true, dog: low, stalled: false, damage: 0 }); t.input.hand = 1; for (let i = 0; i < 160; i++) t.step(H); t.damage = 0; } t.input.hand = 0;
  let u = u0, steer = 0, time = 0, still = 0, stuck = null, worst = 1, top = 0, far = 0;
  while (time < most && u < u1) {
    let e = 1e9, b = u; for (let q = u - 3; q < u + 6; q += 0.25) { const [x, y] = at(q), r = Math.hypot(x - t.p[0], y + t.p[2]); if (r < e) { e = r; b = q; } } u = b; far = Math.max(far, e); if (e > 12) { stuck = 'lost at ' + u.toFixed(0); break; }
    const v = t.speed, [x, y] = at(u + 4.2 + 0.7 * Math.max(0, v)), f = t.toBody([x - t.p[0], 0, -y - t.p[2]]), st = clamp(Math.atan2(2 * t.S.wheelbase * f[0], f[0] ** 2 + f[2] ** 2) / t.S.steer, -1, 1); steer += clamp(st - steer, -2.6 / 60, 2.6 / 60); t.input.steer = steer;
    let want = pace / 3.6; for (let a = 0; a < 26; a += 2) { const p = at(u + a - 2), q = at(u + a + 2), c = Math.abs(Math.atan2(p[2] * q[3] - p[3] * q[2], p[2] * q[2] + p[3] * q[3])) / 4; want = Math.min(want, Math.sqrt(grip / Math.max(0.006, c)) + a * 0.12); }
    const o = each?.(u, t, time) || {}; if (o.want) want = Math.min(want, o.want / 3.6); if (o.low !== undefined && o.low !== t.low) { t.low = o.low; t.gear = t.wantGear = 1; t.shiftT = 0; }
    t.input.throttle = clamp((want - v) * 0.7 + 0.15, 0, 1); t.input.brake = clamp((v - want - 0.5) * 0.4, 0, 0.8); if (t.stalled) { t.stalled = false; t.rpm = 750; }
    if (!(t.shiftT > 0)) { if (t.gear < 1) t.shift(1); else if (t.rpm > 3100 && t.gear < 5 && t.wheelSlip < 1.5) t.shift(t.gear + 1); else if (t.rpm < 1250 && t.gear > 1) t.shift(t.gear - 1); }
    for (let s = 0; s < 4; s++) { if (thorns) Road.hold(t); watch(t); t.step(H); } time += 1 / 60; worst = Math.min(worst, t.up); top = Math.max(top, v); still = Math.abs(v) < 0.2 ? still + 1 / 60 : 0; if (still > 5) { stuck = 'stands at ' + u.toFixed(0); break; } if (t.up < 0.4) { stuck = 'OVER at ' + u.toFixed(0); break; }
  } return { u: Math.round(u), time: +time.toFixed(1), stuck, lean: +(Math.acos(clamp(worst, -1, 1)) * 57.3).toFixed(0), top: Math.round(top * 3.6), off: +far.toFixed(1), damage: +t.damage.toFixed(1) };
}
