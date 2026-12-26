/* What a tracked vehicle stands on, instead of axles and tyres. On either side five road wheels, each on its own swing arm with a torsion bar, and a belt of steel links that runs round them, over the driven sprocket in front and the idler behind.
 * The belt lays its own road: it bridges holes shorter than the gap between two wheels, spreads her weight over five times the area of a truck's tyres, and its slope in front climbs a ledge half as high as she is.
 * The gearbox turns both sprockets together and adds a difference for steering, so one belt runs faster and the other slower by as much, whatever the ground does. Standing still they run against each other, and she turns on the spot. In a bend the belts have to be dragged sideways over the ground, which is what costs the power.
 * Pure arithmetic, like vehicle.js, which calls this in place of its own springs, tyres and shafts. */
import { clamp, lerp, smooth } from './world.js'; import { dome } from './crag.js';
const G = 9.81, v3 = () => new Float64Array(3), RB = v3(), GT = {}, LOGS = [], SPAN = [[-0.3, 0.07], [-0.15, 0.02], [0.15, 0.02], [0.3, 0.07]], OVER = [[0, 0], ...SPAN], ON = {};      // where else than under the wheel the ground can hold the belt up, and how much higher it has to be there

export class Tracks {
  constructor(T) {
    this.T = T; const K = (this.K = T.S.tracks); this.load = T.S.mass * G / K.z.length / 2; this.push = 0;
    // u: how fast the belt runs, m/s. way: how far it has run. F: what the ground pushes it with
    this.side = [1, -1].map((e) => ({ e, u: 0, way: 0, F: 0, wheels: K.z.map((z, i) => ({ i, z, y: 0, vy: 0, ux: 0, uy: 0, N: 0, slip: 0, sink: 0, soft: 0, vf: 0, contact: false, c: v3(), g: {}, dent: 0, dig: 0 })) }));
  }
  still() { for (const s of this.side) { s.u = 0; for (const W of s.wheels) W.y = W.vy = W.ux = W.uy = 0; } }

  /** Springs and ground: adds what they do to the body to F (world) and T (body). Returns how many wheels stand on something, and how fast the belts slip. */
  stand(dt, F, Q, addW, up, fwd, left, onLogs, press, rocks) {
    const { T, K } = this, { S, w, R, om } = T, vb = T.toBody(T.v), wet = w.wet, y0 = K.h - S.cg, last = K.z.length - 1, m = 2 * S.axleMass / K.z.length / 2; let on = 0, crawl = 0;
    for (const side of this.side) {
      side.F = 0; const x = side.e * K.x; let mean = 0, feet = 0;
      for (const W of side.wheels) {
        const { z, i } = W, end = i === 0 || i === last;
        // ----- torsion bar, shock absorber (only the first and the last wheel have one), stops -----
        let f = this.load + K.spring * W.y + (end ? clamp(K.shock * W.vy, -11000, 11000) : 0) + K.rub * Math.tanh(W.vy / 0.06);
        if (W.y > K.bump - 0.03) f += 160000 * (W.y - K.bump + 0.03) + 1.2e7 * Math.max(0, W.y - K.bump + 0.005) ** 1.5;
        if (W.y > K.bump && !(W.stop > 0)) T.bump('stop', Math.abs(W.vy) / 2, [x, y0, z]); W.stop = W.y > K.bump - 0.01 ? 0.12 : (W.stop || 0) - dt;
        if (W.y < -K.droop) f = Math.min(f, 0) + 300000 * (W.y + K.droop) + 3000 * W.vy;
        F[0] += up[0] * f; F[1] += up[1] * f; F[2] += up[2] * f; Q[0] -= z * f; Q[2] += x * f;

        // ----- the belt on the ground -----
        const r = RB; r[0] = x; r[1] = y0 + W.y; r[2] = z; const c = T.toWorld(r, W.c); c[0] += T.p[0]; c[1] += T.p[1]; c[2] += T.p[2];
        const low = c[1] - K.R, g = w.ground(c[0], c[2], low, W.g); let h = g.h, soft = g.soft, U = 0;
        for (const [q, less] of SPAN) { if ((i === 0 && q > 0.2) || (i === last && q < -0.2)) continue; const o = w.ground(c[0] + fwd[0] * q, c[2] + fwd[2] * q, low, GT), e = o.h - fwd[1] * q - less; if (e > h) { h = e; soft = o.soft; } } if (rocks.length) for (const [q, less] of OVER) { const o = dome(rocks, c[0] + fwd[0] * q, c[2] + fwd[2] * q, GT); if (o && o.h - fwd[1] * q - less > h) { h = o.h - fwd[1] * q - less; soft = 0; } }
        let nx = lerp(g.nx, up[0], 0.6), ny = lerp(g.ny, up[1], 0.6), nz = lerp(g.nz, up[2], 0.6); if (up[1] < 0.5) ({ nx, ny, nz } = g); { const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l; }      // links press on the ground as a flat plate does: at right angles to themselves
        const wx = om[1] * z - om[2] * r[1] + vb[0], wy = om[2] * x - om[0] * z + W.vy + vb[1], wz = om[0] * r[1] - om[1] * x + vb[2], vx = R[0] * wx + R[1] * wy + R[2] * wz, vy = R[3] * wx + R[4] * wy + R[5] * wz, vz = R[6] * wx + R[7] * wy + R[8] * wz;
        let gap = (c[1] - h) * ny - K.R, top = 0, ox = 0; if (onLogs) for (const a of [-0.19, 0, 0.19]) for (const l of w.logs(c[0] + left[0] * a, c[2] + left[2] * a, low, low + 0.4, 0.02, LOGS)) {      // half her belt is as wide as a log is thick, so she may stand on the outer or the inner half of it
          if (l.ny > 0.4) { if (l.pen > -gap) { gap = -l.pen; ({ nx, ny, nz } = l); top = 1; ox = a; } } else press(l, [x + a, r[1] + l.y - c[1], z], [vx, vy, vz], 120000, 6000); }
        if (top) { soft = 0; g.deck = 1; g.fixed = false; g.slick = 0.75; }
        W.contact = gap < 0; W.sink = 0; W.soft = 0; W.N = 0; W.slip = 0; W.spin = 0;
        if (!W.contact) { W.ux *= 0.9; W.uy *= 0.9; W.vf = vx * fwd[0] + vy * fwd[1] + vz * fwd[2]; } else {
          on++; const pen = -gap, inMud = Math.min(pen, soft), firm = Math.max(0, pen - soft), vn = vx * nx + vy * ny + vz * nz; W.sink = inMud; W.soft = soft;
          const Nm = K.float * lerp(40000, 25000, wet) * (0.5 + 4.2 * inMud) * inMud, Nf = firm * K.tyre + 1.6e6 * Math.max(0, firm - 0.06), N = clamp(Nm + Nf - vn * (firm > 0 ? 4200 : 7000 * clamp(inMud / 0.03, 0, 1)), 0, 120000), share = Nf / (Nm + Nf + 1); W.N = N;
          const hn = fwd[0] * nx + fwd[1] * ny + fwd[2] * nz; let fx = fwd[0] - hn * nx, fy = fwd[1] - hn * ny, fz = fwd[2] - hn * nz; const fl = 1 / (Math.hypot(fx, fy, fz) || 1); fx *= fl; fy *= fl; fz *= fl; const lx = ny * fz - nz * fy, ly = nz * fx - nx * fz, lz = nx * fy - ny * fx;
          const vf = vx * fx + vy * fy + vz * fz, vl = vx * lx + vy * ly + vz * lz, slip = vf - side.u; W.vf = vf; W.spin = -slip; mean += vf; feet++;
          // grip: the ribs of the links bite into clay where a tyre only smears over it. On wet logs and planks they are as helpless as skates
          const clay = g.slick * (0.35 + 0.65 * wet), mu = lerp(lerp(0.74, 0.62, wet), g.deck === 1 ? lerp(0.55, 0.32, wet) : g.fixed ? 0.70 : lerp(0.88, 0.64, clay), share);
          const k = 30 * N + 30000, relax = Math.exp(-dt * Math.abs(side.u) / 0.6), slide = Math.hypot(slip, vl), wide = K.wide, lim = mu * N * (1 - 0.12 * smooth(0.4, 3.5, slide)) + 60;
          W.ux = (W.ux + slip * dt) * relax; W.uy = (W.uy + vl * dt) * relax; const e = Math.hypot(W.ux, W.uy / wide) * k; if (e > lim) { W.ux *= lim / e; W.uy *= lim / e; } W.slip = e >= lim * 0.98 ? slide : 0;
          let Fx = -k * W.ux - 900 * clamp(slip, -0.4, 0.4), Fy = -k * W.uy - 1300 * clamp(vl, -0.4, 0.4); const mm = Math.hypot(Fx, Fy / wide); if (mm > lim) { Fx *= lim / mm; Fy *= lim / mm; } side.F += Fx;
          const ahead = vf >= 0 ? i === 0 : i === last, drag = -((ahead ? 9000 : 1500) * inMud * (1 + 3 * inMud) + 0.022 * N) * Math.tanh(vf / 0.22), dl = -14000 * inMud * Math.tanh(vl / 0.3);      // the first wheel pushes the mud aside, the others run in its trench
          FW[0] = fx * (Fx + drag) + lx * (Fy + dl) + nx * N; FW[1] = fy * (Fx + drag) + ly * (Fy + dl) + ny * N; FW[2] = fz * (Fx + drag) + lz * (Fy + dl) + nz * N;
          U = FW[0] * up[0] + FW[1] * up[1] + FW[2] * up[2]; const b = T.toBody(FW, TB), ry = r[1] - K.R; b[1] = 0;                                     // along the body's own up the force goes to the wheel, the rest straight into the hull
          F[0] += R[0] * b[0] + R[2] * b[2]; F[1] += R[3] * b[0] + R[5] * b[2]; F[2] += R[6] * b[0] + R[8] * b[2]; Q[0] += ry * b[2]; Q[1] += z * b[0] - (x + ox) * b[2]; Q[2] += -ry * b[0]; if (ox) Q[2] += ox * U;
          if (g.deck === 0 && !g.fixed) {
            W.dent += inMud * 0.11 * Math.min(1, Math.abs(vf) * dt / 0.3); W.dig += Math.min(0.003, Math.min(W.slip, 6) * dt * 0.0016 * smooth(0, 0.12, soft + 0.03 * wet) * clamp(N / 7600, 0.2, 1.4));
            if (W.dent + W.dig > 0.0025) { w.deform(g.s, g.d, W.dent, W.dig, 0.30); W.dent = W.dig = 0; }
          }
        }
        W.vy = clamp(W.vy + (U - f - m * (G * up[1] + T.accUp)) / m * dt, -9, 9); W.y += W.vy * dt; if (W.y > K.limit[0]) { W.y = K.limit[0]; W.vy = Math.min(0, W.vy); } if (W.y < K.limit[1]) { W.y = K.limit[1]; W.vy = Math.max(0, W.vy); }
      }
      if (feet) crawl = Math.max(crawl, Math.abs(side.u - mean / feet));
      // ----- where it climbs to the sprocket and to the idler, the belt pushes against whatever stands in the way, and pulls itself up on it -----
      for (const [y, z, dy, dz] of K.slope) {
        const r = [x, y - S.cg, z], p = T.point(r), o = w.ground(p[0], p[2], p[1], GT); let pen = o.h - p[1], n = [o.nx, o.ny, o.nz], soft = o.soft || 0, wood = o.deck === 1 || o.fixed; if (rocks.length) { const d = dome(rocks, p[0], p[2], ON); if (d && d.h - p[1] > pen) { pen = Math.min(0.3, d.h - p[1]); n = [d.nx, d.ny, d.nz]; soft = 0; wood = false; } }
        if (onLogs) for (const l of w.logs(p[0], p[2], p[1], p[1], 0.05, LOGS)) if (l.pen > pen) { pen = l.pen; n = [l.nx, l.ny, l.nz]; soft = 0; wood = true; } if (pen <= 0) continue;
        const a = T.toWorld([0, dy, dz]); if (a[1] > 0) n = n.map((q, k) => q + a[k]); { const l = 1 / Math.hypot(...n); n = n.map((q) => q * l); }
        const v = T.velAt(r), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], vn = dot(v, n), mud = Math.min(pen, soft), hard = pen - mud, N = clamp(60000 * mud + 190000 * hard - 9000 * vn, 0, 110000), fn = dot(fwd, n); let t = [fwd[0] - fn * n[0], fwd[1] - fn * n[1], fwd[2] - fn * n[2]]; { const l = 1 / (Math.hypot(...t) || 1); t = t.map((q) => q * l); }
        const s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], mu = (wood ? 0.5 : lerp(0.88, 0.64, (o.slick || 0) * (0.35 + 0.65 * wet))) * (1 - 0.8 * smooth(0.45, 0.75, fwd[1])), A = -Math.tanh((dot(v, t) - side.u) / 0.15), B = -Math.tanh(dot(v, s) / 0.15), l = mu * N / Math.max(1, Math.hypot(A, B)); side.F += A * l;
        addW([n[0] * N + t[0] * A * l + s[0] * B * l, n[1] * N + t[1] * A * l + s[1] * B * l, n[2] * N + t[2] * A * l + s[2] * B * l], r);
        if (vn < -0.5 && !(this.hitT > 0)) { T.bump('belly', Math.min(1, -vn / 3), r); this.hitT = 0.25; } if (vn < -1.6) { T.hurt((-vn - 1.6) * dt * 26); T.knock = Math.max(T.knock, Math.min(1, -vn / 5)); }
      }
    }
    this.hitT = (this.hitT || 0) - dt; return [on, crawl];
  }

  /** Engine, clutch, gears, steering and brakes. */
  drive(dt) {
    const { T, K } = this, { S, input: I } = T, [L, R] = this.side, m = K.belt, alive = T.engineOn && !T.stalled, turn = T.steer / S.steer;
    if (T.shiftT > 0) { T.shiftT -= dt; if (T.shiftT <= 0) T.gear = T.wantGear; }
    const own = (s) => s.u - dt * (s.F + Math.tanh(s.u / 0.1) * (700 + 12 * Math.abs(s.u))) / m, a = own(L), b = own(R); let mean = (a + b) / 2, diff = (a - b) / 2;
    // on the spot the driver gives her gas to turn; under way the belts differ by as much as the bend asks for, and more, because they slip.
    // Left is left: the lever makes one belt run faster than the other, whichever way both of them run. So her nose comes round to the left forwards, backwards and standing still, where a car's would swing the other way in reverse
    const spot = turn * (alive ? 1 - smooth(0.4, 2.8, Math.abs(mean)) : 0); T.gas = Math.abs(spot) * clamp((S.revs.pivot - T.rpm) / 380, 0, 0.95); T.engine(dt);
    const ratio = T.ratio(), wE = T.rpm * Math.PI / 30, IE = S.Iengine, B = 1 / (2 * m * K.r * K.r); let Tc = 0;
    if (ratio && !T.stalled) {
      const go = I.throttle > 0.03 || I.lever > 0, kin = ratio * mean / K.r, [slow, more, rest] = S.revs.launch, set = I.lever > 0 && I.throttle <= 0.03 ? Math.max(62, (S.revs.idle + I.lever * S.revs.span - 0.9 * S.revs.band * (1 + I.lever)) * Math.PI / 30) : 0, low = Math.abs(T.gear) <= 2, launch = set ? (low ? set : Math.min(set, rest)) : low ? slow + more * clamp((I.throttle - 0.1) / 0.9, 0, 1) : rest;      // set: on the crawl throttle the clutch lets the engine come up until its governor gives all the fuel. With one speed for every setting she stood still on the last climb
      const cap = S.clutch * ((I.brake > 0.25 && I.throttle < 0.05 && kin < S.revs.free) || (!go && kin < launch) ? 0 : 1), k = 38;
      Tc = kin < launch ? clamp(T.eng.torque + 4 * (wE - launch), 0, cap) : clamp(k * (wE + dt * T.eng.torque / IE - kin) / (1 + k * dt * (1 / IE + ratio * ratio * S.eff * B)), -cap, cap);
    }
    mean += dt * Tc * ratio * (Tc * ratio * mean >= 0 ? S.eff : 1 / S.eff) / K.r / (2 * m); T.tq = Tc;
    { const h = dt * (2 * K.brake * I.brake + (I.hold || I.hand ? 60000 : 0)) / (2 * m); mean = Math.abs(mean) <= h ? 0 : mean - Math.sign(mean) * h; }
    // how fast she should come round, and by how much the belts have to differ for it: more than the bend itself asks for, as they slip; less, or the other way round, once her tail slides out
    const bend = K.lean / Math.max(1, mean * mean), ask = Math.abs(mean) * clamp(Math.tan(T.steer) / S.wheelbase, -bend, bend) + K.pivot * spot, want = -K.x * (ask + (alive || Math.abs(mean) > 0.5 ? K.over * (ask - T.om[1]) : 0));
    // the power for it comes from the engine, which has to pick up first, and from her own way
    const eng = alive ? 0.8 * wE * 0.77 * S.motor.peak * lerp(0.15, 0.95, smooth(700, 1350, T.rpm)) : 0, way = 14000 * Math.abs(mean), most = Math.min(K.steer, (eng + way) / (2 * Math.abs(diff) + 0.05)) * dt / m, j = clamp(want - diff, -most, most); diff += j; this.push = j * m / dt;
    const need = Math.max(0, this.push * 2 * diff), mine = Math.min(need, eng), slow = dt * (need - mine) / Math.max(1, Math.abs(mean)) / (2 * m); mean = Math.abs(mean) <= slow ? 0 : mean - Math.sign(mean) * slow;
    const e = wE + dt * (T.eng.torque - Tc - mine / 0.8 / Math.max(wE, 40)) / IE; if (alive && e < 38) { T.stalled = true; T.eng.torque = 0; } T.rpm = clamp(e * 30 / Math.PI, 0, S.revs.top); if (T.stalled || !T.engineOn) T.rpm *= Math.exp(-dt * 3);
    L.u = clamp(mean + diff, -26, 26); R.u = clamp(mean - diff, -26, 26); for (const s of this.side) s.way += s.u * dt;
    // what the rest of the game knows as her four wheels: the first and the last on either side
    const n = K.z.length - 1; for (const W of T.wheel) { const s = this.side[W.i & 1], q = s.wheels[W.ax ? n : 0]; W.om = s.u / 0.405; W.rot += W.om * dt; W.c.set(q.c); W.N = q.N * 2; W.slip = q.slip; W.spin = s.u - q.vf; W.vf = q.vf; W.sink = q.sink; W.soft = q.soft; W.contact = q.contact; W.g = q.g; W.wade = clamp((T.w.waterY(q.c[0], q.c[2]) - (q.c[1] - K.R)) / (2 * K.R), 0, 1.6); }
    for (const a of T.axle) { const [l, r] = this.side.map((s) => s.wheels[a.i ? n : 0]); a.comp[0] = l.y; a.comp[1] = r.y; a.y = (l.y + r.y) / 2; a.a = (l.y - r.y) / 2 / K.x; }
  }
}
const TB = v3(), FW = v3();
