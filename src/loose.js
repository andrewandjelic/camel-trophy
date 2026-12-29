/* What comes off the truck: the load, lamps, mirrors, the spare wheels. Every such part (Kit.piece in body.js) says how many g its lashing or its bolts stand, and how deep a dent beside it breaks it off.
 * A roll or a tree tears off what is held too weakly, and each hard knock loosens the rest a little. A hard landing on the wheels pulls at the load just as much, but the crew has tied it down for that: it counts for a quarter. What has come off is a body of its own: it falls, bounces, slides, rolls if it is a wheel, floats or drifts off in the river, is pushed aside by the wheels, and stays where it came to rest until the next start.
 * The truck itself does not feel any of it: next to two tonnes even a full can is light. */
import { clamp, ROUTE } from './world.js';
const G = 9.81, STEP = 1 / 120, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A tree stops her within a hand's width, in a third of the time it takes on anything else. Lashings give and lids flex in so short a jerk: past 2.5 g less than a third of it reaches what she carries, and she loses about as much as she always did. */
const ease = (g, tree) => (tree && g > 2.5 ? 2.5 + (g - 2.5) * 0.3 : g);
const COUNT = ['no', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const WEIGHT = {};
/** "two jerry cans, the tarp and a mirror": the heavy things first, and no more than five kinds of them */
export function names(list) {
  const n = new Map(); for (const w of list) n.set(w, (n.get(w) || 0) + 1); const L = [...n].sort((a, b) => WEIGHT[b[0]] - WEIGHT[a[0]]), rest = L.length > 6 ? L.splice(5).reduce((s, q) => s + q[1], 0) : 0;
  const T = L.map(([w, c]) => (/^the /.test(w) ? w : c > 1 ? `${COUNT[c] || c} ${w}${/(ch|x)$/.test(w) ? 'es' : 's'}` : `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`)); if (rest) T.push(`${COUNT[rest] || rest} more things`); return T.length > 1 ? `${T.slice(0, -1).join(', ')} and ${T.at(-1)}` : T[0] || '';
}

export class Loose {
  constructor(scene, world) { this.scene = scene; this.w = world; this.list = []; this.hits = []; this.lost = []; this.news = []; this.C = []; }
  /** Everything is back on the truck. */
  clear() { for (const b of this.list) this.scene.remove(b.o); this.list.length = this.lost.length = this.news.length = this.hits.length = 0; this.v = null; this.blow = this.wood = 0; }

  /** What the parts of truck T (drawn by M) felt in the last dt seconds: the force at each of them, and the blows beside it. Those it was too much for come off. */
  feel(T, M, dt) {
    const P = M.pieces, now = P.map((p) => (p.gone ? null : T.velAt(p.r))), was = this.v, gap = Math.abs(T.t - this.t - dt) > 0.002 || this.M !== M || this.puts !== T.puts || !was; this.v = now; this.t = T.t; this.M = M; this.puts = T.puts; if (gap || dt < 1e-4) return;      // she was put somewhere, not driven there
    const off = [], fresh = T.marks.filter((q) => !q.felt); for (const q of fresh) q.felt = true; if (T.R[4] < 0.5 || fresh.some((q) => q[3] > 0.06)) this.blow = T.t + 0.25; if (fresh.some((q) => q[5] && q[3] > 0.06)) this.wood = T.t + 0.25; const struck = T.t < this.blow && T.t > this.blow - 1; P.forEach((p, i) => {
      if (p.gone || !p.mass || !was[i]) return; const a = [0, 1, 2].map((k) => (now[i][k] - was[i][k]) / dt + (k === 1 ? G : 0)), f = T.toBody(a), g = ease((Math.hypot(f[0], f[2]) + Math.max(0, -f[1])) / G, T.t < this.wood && T.t > this.wood - 1) / p.hold * (struck ? 1 : 0.25); let s = g > 1 ? 9 : g > 0.55 && struck && T.t > p.rest ? 0.7 * (g - 0.55) : 0; if (s && s < 9) p.rest = T.t + 0.4;
      for (const [x, y, z, dent, rub, tall] of fresh) { const d = [x, y, z].map((v, k) => (tall && k === 1 ? 0 : Math.max(0, Math.abs(v - p.r[k]) - p.h[k]))), D = Math.hypot(...d); if (D < 0.12 + 0.3 * dent) s += (dent + (tall ? 0.5 : 0.12) * rub) / p.weak * (D < 0.12 ? 1 : 0.5); }
      p.worn += s; if (p.worn >= 1) off.push(i);
    });
    for (let n = 0; n < off.length; n++) P.forEach((p, i) => { if (p.on && !p.gone && p.on === P[off[n]].id && !off.includes(i)) off.push(i); });      // what stands on a mudguard goes with it
    if (off.length) this.drop(T, M, off, was);
  }
  drop(T, M, ids, was) {
    const om = T.toWorld(T.om), r = () => Math.random() - 0.5; M.shed(ids).forEach((o, n) => {
      const p = M.pieces[ids[n]], [a, b, c] = p.h.map((h) => Math.max(h, 0.012)), m = p.mass, v = was?.[ids[n]] || T.velAt(p.r); let pts = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * a, y * b, z * c]))), I = [m / 3 * (b * b + c * c), m / 3 * (a * a + c * c), m / 3 * (a * a + b * b)];
      if (p.round) { const k = p.h.indexOf(Math.min(...p.h)), R = Math.max(...p.h), e = p.h[k] * 0.62, [i, j] = [0, 1, 2].filter((q) => q !== k); pts = []; for (let q = 0; q < 24; q++) { const t = Math.floor(q / 2) / 12 * 2 * Math.PI, u = [0, 0, 0]; u[i] = R * Math.cos(t); u[j] = R * Math.sin(t); u[k] = q & 1 ? e : -e; pts.push(u); } I = [0, 1, 2].map((q) => m * R * R * (q === k ? 0.7 : 0.4)); }
      o.traverse((q) => { q.frustumCulled = false; }); this.scene.add(o); const least = m * 0.0012; this.list.push({ o, c: [...p.c], m, I: I.map((q) => 1 / Math.max(q, least)), pts, s: Math.max(0.03, Math.min(a, b, c)), light: p.light || 0.2, noise: p.noise || 'crate', round: p.round, p: T.point(p.r), q: [...T.q], v: v.map((q) => q + 0.8 * r()), om: om.map((q) => q + 2.4 * r()), rest: 0, still: false, free: false, mute: 0 });
      this.lost.push(p.what); this.news.push(p.what); WEIGHT[p.what] = Math.max(m, WEIGHT[p.what] || 0);
    });
    this.calm = 0; for (const t of M.pieces) if (t.of && !t.gone && ids.some((i) => M.pieces[i].id.startsWith(t.of))) M.shed([M.pieces.indexOf(t)]);      // a strap goes with the first thing it held
  }

  /** For her mirrors (rear.js): only what R sees of it. A load that has come down is some fifteen things of three or four materials each. */
  aft(R) { for (const b of this.list) if (!R.sees(...b.p, 0.8)) R.hide(b.o); }
  /** calm: how long ago the last part came off. */
  step(dt, T) {
    this.calm += dt; const hole = this.w.shot; this.w.shot = null; for (const b of this.list) {
      if (b.still && hole && Math.hypot(b.p[0] - hole[0], b.p[2] - hole[1]) < 2.2) { b.still = false; b.rest = 0; }      // a shell has dug the ground away under it
      if (b.still) { if (Math.abs(b.p[0] - T.p[0]) > 3.6 || Math.abs(b.p[2] - T.p[2]) > 3.6 || Math.hypot(...T.v) < 0.15 || !this.touched(b, T)) continue; b.still = false; b.rest = 0; }
      const n = Math.max(1, Math.round(dt / STEP)); b.mute -= dt; for (let i = 0; i < n && !b.still; i++) this.move(b, dt / n, T);
      const [x, y, z, w] = b.q, [cx, cy, cz] = b.c, tx = 2 * (y * cz - z * cy), ty = 2 * (z * cx - x * cz), tz = 2 * (x * cy - y * cx); b.o.quaternion.set(x, y, z, w); b.o.position.set(b.p[0] - (cx + w * tx + y * tz - z * ty), b.p[1] - (cy + w * ty + z * tx - x * tz), b.p[2] - (cz + w * tz + x * ty - y * tx));
    }
  }
  touched(b, T) { return T.wheel.some((W) => Math.hypot(W.c[0] - b.p[0], W.c[2] - b.p[2]) < 0.9) || (b.free && b.pts.some((q) => this.solid(T, b.p.map((v, i) => v + q[i])))); }
  /** The truck as something to land on: bonnet and body, and the cab up to its roof. Which way out of it, and how far, for a place in the world. */
  solid(T, x) {
    const m = T.toBody([x[0] - T.p[0], x[1] - T.p[1], x[2] - T.p[2]]), [, , , r0, f0] = T.S.boxes[0], [, , , r1, f1] = T.S.boxes[1], cg = T.S.cg, L = T.S.lid, roof = L[1] - cg, waist = L[0] - cg; if (Math.abs(m[0]) > L[2] || m[1] < 0.5 - cg || m[1] > roof) return null;
    const cab = m[1] > waist, [w, top, a, b] = cab ? [L[3], roof, r1 + 0.06, f1 - 0.12] : [L[2], m[2] < f1 ? 9 : waist, r0 + 0.08, f0 - 0.32]; if (Math.abs(m[0]) > w || m[2] < a || m[2] > b) return null;
    const q = [w - m[0], w + m[0], top - m[1], m[2] - a, b - m[2]], i = q.indexOf(Math.min(...q)); return { m, e: q[i], n: T.toWorld([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]][i]) };
  }
  move(b, h, T) {
    const { p, v, om, w = this.w } = { ...b, w: this.w }; v[1] -= G * h;
    const yW = w.waterY(p[0], p[2]), sub = clamp((yW - p[1]) / (2.4 * b.s) + 0.5, 0, 1); if (sub > 0) { const fl = w.at(ROUTE.river).yaw, f = w.flowAt(p[0], p[2]), cur = [-Math.cos(fl) * f, 0, Math.sin(fl) * f], k = 1 - Math.exp(-h * 4 * sub); v[1] += G * h * sub * b.light; for (let i = 0; i < 3; i++) { v[i] += (cur[i] - v[i]) * k; om[i] *= 1 - 0.7 * k; } }
    for (let i = 0; i < 3; i++) { p[i] += v[i] * h; om[i] = clamp(om[i] * (1 - 0.15 * h), -30, 30); }
    { const [x, y, z, s] = b.q, a = h / 2 * om[0], c = h / 2 * om[1], d = h / 2 * om[2], q = [x + a * s + c * z - d * y, y + c * s + d * x - a * z, z + d * s + a * y - c * x, s - a * x - c * y - d * z], l = 1 / Math.hypot(...q); b.q = q.map((e) => e * l); }
    const [x, y, z, s] = b.q, R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * s), 2 * (x * z + y * s), 2 * (x * y + z * s), 1 - 2 * (x * x + z * z), 2 * (y * z - x * s), 2 * (x * z - y * s), 2 * (y * z + x * s), 1 - 2 * (x * x + y * y)];
    const inv = (a) => { const e = [0, 1, 2].map((i) => (R[i] * a[0] + R[3 + i] * a[1] + R[6 + i] * a[2]) * b.I[i]); return [0, 1, 2].map((i) => R[3 * i] * e[0] + R[3 * i + 1] * e[1] + R[3 * i + 2] * e[2]); };
    // where it touches something: r from its middle, n out of what it touches, how deep, and how fast that is moving
    const C = this.C; C.length = 0; const add = (r, n, pen, mu, u = [0, 0, 0]) => { const k = cross(r, n); C.push({ r, n, pen, mu, u, K: 1 / (1 / b.m + dot(cross(inv(k), r), n)), j: 0, f: [0, 0, 0] }); }; let on = false;
    for (const q of b.pts) {
      const r = [0, 1, 2].map((i) => R[3 * i] * q[0] + R[3 * i + 1] * q[1] + R[3 * i + 2] * q[2]), a = [p[0] + r[0], p[1] + r[1], p[2] + r[2]], g = w.ground(a[0], a[2], a[1], this.g ||= {}), pen = (g.h - Math.min(0.05, (g.soft || 0) * 0.4) - a[1]) * g.ny; if (pen > -0.004) add(r, [g.nx, g.ny, g.nz], pen, 0.62);
      const t = b.near === false ? null : this.solid(T, a); if (t) { on = true; if (b.free) add(r, t.n, Math.min(t.e, 0.06), 0.28, T.velAt(t.m)); }
    }
    if (!on) b.free = true; b.near = Math.hypot(p[0] - T.p[0], p[2] - T.p[2]) < 3.8;
    if (b.near) for (const W of T.wheel) { const d = [p[0] - W.c[0], p[1] - W.c[1] + 0.1, p[2] - W.c[2]], l = Math.hypot(...d) || 1, e = T.S.R + b.s * 0.7 - l; if (e > 0 && b.free) { const n = [d[0] / l, Math.max(0, d[1] / l), d[2] / l], k = 1 / (Math.hypot(...n) || 1); add(n.map((c) => -c * k * b.s), n.map((c) => c * k), Math.min(e, 0.08), 0.4, T.velAt([W.side * T.S.track / 2, T.S.R - T.S.cg, W.ax ? T.S.zR : T.S.zF])); } }
    for (const t of w.near2 || w.trunks) { if (t.solid && !t.house) continue; const dx = p[0] - t.x, dz = p[2] - t.z, D = Math.hypot(dx, dz), e = t.r + b.s - D; if (e > 0 && D > 1e-3) { const n = [dx / D, 0, dz / D]; add(n.map((c) => -c * b.s), n, Math.min(e, 0.08), 0.4); } }
    let hit = 0; for (let it = 0; it < 5; it++) for (const c of C) {
      const { r, n } = c, vel = () => { const o = cross(om, r); return [0, 1, 2].map((i) => v[i] + o[i] - c.u[i]); }, push = (J) => { const o = inv(cross(r, J)); for (let i = 0; i < 3; i++) { v[i] += J[i] / b.m; om[i] += o[i]; } };
      let e = vel(), vn = dot(e, n); if (!it) { hit = Math.max(hit, -vn); c.up = Math.max(vn < -0.7 ? -vn * (b.round ? 0.42 : 0.22) : 0, c.pen > 0.004 ? Math.min(2.2, (c.pen - 0.004) * 0.18 / h) : 0); }
      const j = Math.max(0, c.j + (c.up - vn) * c.K), d = j - c.j; c.j = j; if (d) push(n.map((q) => q * d));
      e = vel(); vn = dot(e, n); const t = e.map((q, i) => q - vn * n[i]), f = c.f.map((q, i) => q - t[i] * c.K * 0.8), l = Math.hypot(...f), k = l > c.mu * c.j ? c.mu * c.j / l : 1, F = f.map((q) => q * k); push(F.map((q, i) => q - c.f[i])); c.f = F;
    }
    if (hit > 0.9 && b.mute <= 0) { b.mute = 0.09; this.hits.push([b.noise, clamp(hit / 6, 0.05, 1) * clamp(0.35 + b.m / 30, 0.35, 1), [...p]]); }
    if (C.length && !on && dot(v, v) + dot(om, om) * b.s * b.s < 0.012 && sub <= 0) { if ((b.rest += h) > 0.45) { b.still = true; v.fill(0); om.fill(0); } } else b.rest = 0; if (C.length) for (let i = 0; i < 3; i++) om[i] *= 1 - 1.2 * h;      // rolling resistance
  }
}
