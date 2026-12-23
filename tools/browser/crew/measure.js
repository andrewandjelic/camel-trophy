/* in the page: puts the figure through every recorded row and measures what the solver really did */
window.measure = (rows, opt = {}) => {
  const C = G.crew(), F = C.fig, T = G.truck, W = G.world, FOOT = 16, ARM = 32, PL = 50, SEAT = 75, worst = {}, note = (k, v, i, more) => { const o = worst[k]; if (!o || v > o.v) worst[k] = { v, t: +(i / 60).toFixed(2), more }; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(...a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const names = Object.keys((F.pose(rows[0]), F.at)).filter((k) => Array.isArray(F.at[k]) && !/pole/.test(k)), bones = () => { const m = F.skel.boneMatrices, i = (n) => C.boneIndex[n] * 16; return (n, p) => { const k = i(n); return [0, 1, 2].map((c) => m[k + c] * p[0] + m[k + 4 + c] * p[1] + m[k + 8 + c] * p[2] + m[k + 12 + c]); }; };
  let last = null, last2 = null, hook = null; const plant = [null, null], still0 = [T, G.ned].map((t) => [t, t.p, t.R]);
  rows.forEach((P, i) => {
    if (P.trucks) [T, G.ned].forEach((t, k) => { t.p = P.trucks[k * 2]; t.R = P.trucks[k * 2 + 1]; });          // the trucks where they were then
    F.pose(P); const O = [P[0], P[1], P[2]], A = F.at, w = Object.fromEntries(names.map((k) => [k, add(A[k], O)])), at = bones();
    // feet: a foot is planted while its numbers stand still
    for (const s of [0, 1]) {
      const k = FOOT + s * 8, prev = i && rows[i - 1], still = prev && Math.hypot(P[k] - prev[k], P[k + 1] - prev[k + 1], P[k + 2] - prev[k + 2]) < 1e-4, m = s ? -1 : 1, rho = A['heel' + s], q = add(rho > 0 ? at('foot' + s, [m * 0.094, 0, -0.090]) : at('toe' + s, [m * 0.097, 0, 0.16]), O);
      if (P[SEAT] > 0) { plant[s] = null; continue; }
      if (still) { const p0 = plant[s] ||= {}, side = rho > 0.004 ? 'h' : rho < -0.004 ? 'b' : null; if (side) { if (p0[side]) note('foot slide', len(sub(q, p0[side])), i, 'foot' + s); else p0[side] = q; } } else plant[s] = null;
      note('leg gap', len(sub(at('shin' + s, [m * 0.094, 0.108, -0.022]), at('foot' + s, [m * 0.094, 0.108, -0.022]))), i, 'foot' + s);
      if (!still) { const g = W.height(P[k], P[k + 2]); note('foot under ground', g - P[k + 1] - 0.17, i, 'foot' + s); }
      note('knee bend', A['bend' + s], i); const f = Math.sin(P[k + 3]), c = Math.cos(P[k + 3]); note('knee backwards', -dot(A['kpole' + s], [f, 0, c]), i, 'knee' + s); note('elbow bend', A['flex' + s], i); { const sn = Math.sin(P[3]), cs = Math.cos(P[3]), o = s ? -1 : 1, q = A['pole' + s]; if (A['flex' + s] > 0.35) note('elbow wrong way', -0.25 - (q[0] * cs * o - q[2] * sn * o) * 0.9 + q[1] * 0.45 + (q[0] * sn + q[2] * cs) * 0.45, i, 'arm' + s); }
    }
    note('hips let down', A.low, i);
    if (P[SEAT] <= 0) {
      // hands: a closed hand is at what it holds
      const all = [0, 1].filter((j) => P[PL + j * 10 + 9] > 0), planks = all.map((j) => { const a = PL + j * 10, u = (x) => { const l = len(x) || 1; return x.map((v) => v / l); }; return { E: [P[a], P[a + 1], P[a + 2]], f: u([P[a + 3], P[a + 4], P[a + 5]]), w: u([P[a + 6], P[a + 7], P[a + 8]]), own: P[a + 9] === 1 }; });
      const gap = (p, L = planks) => Math.min(...L.map(({ E, f, w: x }) => { const d = sub(p, E), a = dot(d, f), b = dot(d, x), c = len(sub(sub(d, f.map((v) => v * a)), x.map((v) => v * b))); return Math.hypot(Math.max(0, Math.abs(a) - 0.75), Math.max(0, -b, b - 0.4), c); }));
      if (planks.length) { const d = [0, 1].map((s) => gap(w['bar' + s])), own = planks.filter((q) => q.own); if (own.length) note('nearest hand to ladder', Math.min(...[0, 1].map((s) => gap(w['bar' + s], own))), i); for (const s of [0, 1]) if (P[ARM + s * 9 + 6] > 0.95) note('closed hand to ladder', d[s], i, 'hand' + s); }
      for (const s of [0, 1]) if (P[ARM + s * 9 + 6] > 0.95) note('arm too short', len(sub(w['bar' + s], [P[ARM + s * 9], P[ARM + s * 9 + 1], P[ARM + s * 9 + 2]])), i, 'hand' + s);
      if (P[73] > 0) { const hk = P[77] ? w['bar' + (P[77] - 1)] : [P[70], P[71], P[72]]; if (hook) note('speed of the hook', len(sub(hk, hook)) * 60, i); hook = hk; } else hook = null;
      if (P[73] > 0) for (const s of [0, 1]) if (P[ARM + s * 9 + 6] > 0.95 && P[77] !== s + 1) { const h = [P[70], P[71], P[72]], k = C.tie, c = w['bar' + s], at = [h, T.fairlead(), T.point([0.53, 0.62 - 0.95, 2.13])]; if (k) at.push(k.e, k.at(0.75)); if (P[74] < 0 && c[1] - P[1] > 1.05 || P[74] > 0 && P[74] < 7 && s || P[74] > 10) at.push(c); if (G.ned) at.push(G.ned.point([0.72, 1.80 - 0.95, -0.1]), G.ned.point([0.714, 2.18 - 0.95, -0.40])); const d = Math.min(...at.map((q) => len(sub(c, q)))); if (d < 0.4) note('closed hand to hook', d, i, 'hand' + s); }
      // his body against the truck: how far each part is inside it
      const B = (p) => { const b = T.toBody([p[0] - T.p[0], p[1] - T.p[1], p[2] - T.p[2]]); return [b[0], b[1] + 0.95, b[2]]; }, boxes = [[0.813, 0.60, 1.14, -2.42, 0.75], [0.76, 1.14, 1.93, -2.42, 0.72], [0.80, 0.62, 1.24, 0.75, 1.95], [0.893, 0.68, 0.98, 0.95, 1.80], [0.893, 0.68, 0.98, -1.86, -1.02]], tyre = (p, r) => Math.max(...[1.35, -1.45].map((z) => r - Math.max(Math.abs(p[0]) - 0.925, Math.hypot(p[1] - 0.39, p[2] - z) - 0.39)));
      const parts = [['hips', 'chest', 0.12], ['chest', 'neck', 0.12], ['head', 'head', 0.10], ...[0, 1].flatMap((s) => [['arm' + s, 'elbow' + s, 0.045], ['elbow' + s, 'hand' + s, 0.035], ['hand' + s, 'bar' + s, 0.03], ['thigh' + s, 'knee' + s, 0.07], ['knee' + s, 'foot' + s, 0.055], ['foot' + s, 'toe' + s, 0.045]])];
      for (const [a, b, r] of parts) for (let k = 0; k <= 4; k++) { const p = B(add(w[a], sub(w[b], w[a]), k / 4)); { const v = tyre(p, r); note(/hand/.test(a + b) ? 'hand in the truck' : 'into the truck', v, i, a + ' tyre ' + p.map((v) => v.toFixed(2))); } for (const [x, y0, y1, z0, z1] of boxes) { const d = Math.max(Math.abs(p[0]) - x, y0 - p[1], p[1] - y1, z0 - p[2], p[2] - z1); note(/hand/.test(a + b) ? 'hand in the truck' : 'into the truck', r - d, i, a + ' ' + p.map((v) => v.toFixed(2))); } }
      { const N = G.ned; if (N && Math.hypot(N.p[0] - P[0], N.p[2] - P[2]) < 5) for (const [a, b, r] of parts) { if (/hand/.test(a + b)) continue; for (let k = 0; k <= 4; k++) { const p = add(w[a], sub(w[b], w[a]), k / 4), v = N.toBody([p[0] - N.p[0], p[1] - N.p[1], p[2] - N.p[2]]), q = [v[0], v[1] + 0.95, v[2]]; for (const [x, y0, y1, z0, z1] of boxes) note('into the Dutch truck', r - Math.max(Math.abs(q[0]) - x, y0 - q[1], q[1] - y1, z0 - q[2], q[2] - z1), i, a + ' ' + q.map((v) => v.toFixed(2))); } } }
      for (const t of W.trunks) if (Math.abs(t.x - P[0]) < 3 && Math.abs(t.z - P[2]) < 3) { const q = C.finned(t), R = (a) => { if (!q) return t.r; const b = a + q.yaw; return q.r * (1 + 2.1 * Math.max(0, Math.cos(5 * b + 0.5 * Math.sin(2 * b))) ** 3); }; for (const k of ['hips', 'chest', 'head', 'knee0', 'knee1', 'foot0', 'foot1', 'elbow0', 'elbow1']) { const x = w[k][0] - t.x, z = w[k][2] - t.z; note('into a tree', R(Math.atan2(z, x)) + (/hips|chest|head/.test(k) ? 0.12 : 0.04) - Math.hypot(x, z), i, k + ' r ' + t.r.toFixed(2) + (q ? ' fins' : '')); } }
    }
    // jumps: how hard each part is pulled about
    if (last) { for (const k of names) { const v = len(sub(w[k], last[k])) * 60; note('speed of ' + (/hand|bar|grip|tips|thumb/.test(k) ? 'hands' : /foot|toe/.test(k) ? 'feet' : 'body'), v, i, k); if (last2) { const a = len(sub(add(w[k], last2[k]), [2 * last[k][0], 2 * last[k][1], 2 * last[k][2]])) * 3600; note('jerk of ' + (/hand|bar|grip|tips|thumb|fore|elbow/.test(k) ? 'arms' : /foot|toe|shin|knee/.test(k) ? 'legs' : 'body'), a, i, k); } } }
    last2 = last; last = w;
  });
  for (const [t, p, R] of still0) { t.p = p; t.R = R; } return worst;
};
/** what is drawn now, and where the trucks are */
window.shot1 = () => Object.assign(G.crew().show.slice(), { trucks: [G.truck, G.ned].flatMap((t) => [[...t.p], [...t.R]]) });
window.report = (o) => Object.entries(o).map(([k, q]) => `${k.padEnd(24)} ${q.v.toFixed(3).padStart(9)}  at ${String(q.t).padStart(6)} s  ${q.more || ''}`).join('\n');
window.walks = []; { const C = G.crew(), g = C.go; C.go = function (...a) { const w = g.apply(this, a); walks.push(w); return w; }; }
/** every step of every walk: when it lands, how long it is, where the body is then, along the way */
window.steps = (from = 0, to = 1e9) => { const t00 = walks[0].t0; return walks.map((W) => `walk ${(W.t0 - 0).toFixed(2)}..${W.t1.toFixed(2)} D ${W.D.toFixed(2)}\n` + W.steps.map((q) => { const r = W.path.at(W.S(q.t)); return `   f${q.f} lift ${q.t0.toFixed(2)} land ${q.t.toFixed(2)} len ${q.len.toFixed(2)} run ${q.run.toFixed(2)} S ${W.S(q.t).toFixed(2)} foot-body ${Math.hypot(q.x - r[0], q.z - r[1]).toFixed(2)} yaw ${W.Y(q.t).toFixed(2)}`; }).join('\n')).join('\n'); };

/** what everything is doing at time t of the plan */
window.probe = (t, n = 1, step = 2) => { const C = G.crew(), out = []; for (let i = 0; i < n; i++) { const k = Math.min(C.rows.length - 1, Math.round(t * 60) + i * step), P = C.rows[k], F = C.fig; F.pose(P); const r = (a) => a.map((v) => +v.toFixed(2)), A = F.at, loc = (p) => { const s = Math.sin(P[3]), c = Math.cos(P[3]); return r([p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]); }, H = [0, 1].map((s) => loc([P[32 + s * 9] - P[0], P[33 + s * 9] - P[1], P[34 + s * 9] - P[2]])); out.push(`${(k / 60).toFixed(2)} hips ${loc(A.hips)} side/up/fwd ${r([P[4], P[5], P[6]])} pel ${r([P[7], P[8], P[9]])} chest ${r([P[10], P[11], P[12]])} head ${loc(A.head)} np ${P[14].toFixed(2)} | hand0 want ${H[0]} has ${loc(A.bar0)} f ${P[38].toFixed(2)} | hand1 want ${H[1]} has ${loc(A.bar1)} f ${P[47].toFixed(2)} low ${A.low.toFixed(3)}`); } return out.join('\n'); };
/** when and how far the hips are pulled down because a leg does not reach */
window.lows = () => { const C = G.crew(), out = []; let a = null; C.rows.forEach((P, i) => { if (P[75] > 0) return; C.fig.pose(P); const l = C.fig.at.low; if (l > 0.012) { a ||= { i, m: 0, v: [] }; a.m = Math.max(a.m, l); a.v.push(Math.round(l * 1000)); } else if (a) { out.push(`${(a.i / 60).toFixed(2)}: ${a.v.join(' ')}`); a = null; } }); return out.join('\n'); };

/** The skin itself, every fifth point of it, against the trucks and the trunks. Hands and forearms apart: they reach in where they work. */
window.clip = (rows, every = 3) => {
  const C = G.crew(), F = C.fig, g = F.mesh.geometry, p = g.attributes.position.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, m = F.skel.boneMatrices, names = Object.entries(C.boneIndex).sort((a, b) => a[1] - b[1]).map((e) => e[0]), worst = {}, W = G.world;
  const boxes = [[0.813, 0.60, 1.14, -2.42, 0.75], [0.76, 1.14, 1.93, -2.42, 0.72], [0.80, 0.62, 1.24, 0.75, 1.95], [0.893, 0.68, 0.98, 0.95, 1.80], [0.893, 0.68, 0.98, -1.86, -1.02]], keep = [G.truck, G.ned].map((t) => [t, t.p, t.R]);
  const note = (k, v, i, more) => { if (!worst[k] || v > worst[k].v) worst[k] = { v, t: +(i / 60).toFixed(2), more }; }, IN = (q) => { let d = -1e9; for (const [x, y0, y1, z0, z1] of boxes) d = Math.max(d, -Math.max(Math.abs(q[0]) - x, y0 - q[1], q[1] - y1, z0 - q[2], q[2] - z1)); for (const z of [1.35, -1.45]) d = Math.max(d, -Math.max(Math.abs(q[0]) - 0.925, Math.hypot(q[1] - 0.39, q[2] - z) - 0.39)); return d; };
  for (let i = 0; i < rows.length; i += every) {
    const P = rows[i]; if (P[75] > 0) continue; if (P.trucks) keep.forEach(([t], k) => { t.p = P.trucks[k * 2]; t.R = P.trucks[k * 2 + 1]; }); F.pose(P); const near = keep.map(([t]) => Math.hypot(t.p[0] - P[0], t.p[2] - P[2]) < 4.2), trees = W.trunks.filter((t) => Math.hypot(t.x - P[0], t.z - P[2]) < t.r * 3.2 + 1).map((t) => [t, C.finned(t)]); if (!near[0] && !near[1] && !trees.length) continue;
    for (let v = 0; v < p.length / 3; v += 5) {
      let x = 0, y = 0, z = 0, top = 0, bone = 0; for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k]; if (!w) continue; const b = si[v * 4 + k], o = b * 16, a = p[v * 3], c = p[v * 3 + 1], e = p[v * 3 + 2]; if (w > top) { top = w; bone = b; } x += w * (m[o] * a + m[o + 4] * c + m[o + 8] * e + m[o + 12]); y += w * (m[o + 1] * a + m[o + 5] * c + m[o + 9] * e + m[o + 13]); z += w * (m[o + 2] * a + m[o + 6] * c + m[o + 10] * e + m[o + 14]); }
      x += P[0]; y += P[1]; z += P[2]; const n = names[bone], h = /hand|grip|tips|thumb|fore/.test(n);
      keep.forEach(([t], k) => { if (!near[k]) return; const b = t.toBody([x - t.p[0], y - t.p[1], z - t.p[2]]), q = [b[0], b[1] + 0.95, b[2]]; note((h ? 'hand skin in ' : 'skin in ') + ['the truck', 'the Dutch truck'][k], IN(q), i, n + ' ' + q.map((a) => a.toFixed(2))); });
      for (const [t, f] of trees) { const X = x - t.x, Z = z - t.z, a = Math.atan2(Z, X) + (f ? f.yaw : 0); note((h ? 'hand skin in ' : 'skin in ') + 'a tree', (f ? f.r * (1 + 2.1 * Math.max(0, Math.cos(5 * a + 0.5 * Math.sin(2 * a))) ** 3) : t.r) - Math.hypot(X, Z), i, n + ' r ' + t.r.toFixed(2) + (f ? ' fins' : '')); }
    }
  }
  for (const [t, a, b] of keep) { t.p = a; t.R = b; } return worst;
};

/** The ladder in his hands against the truck, and against his own legs and trunk. */
window.held = (rows) => {
  const C = G.crew(), F = C.fig, T = G.truck, worst = {}, keep = [T, T.p, T.R], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], U = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, note = (k, v, i, more) => { if (!worst[k] || v > worst[k].v) worst[k] = { v, t: +(i / 60).toFixed(2), more }; };
  const boxes = [[0.813, 0.60, 1.14, -2.42, 0.75], [0.76, 1.14, 1.93, -2.42, 0.72], [0.80, 0.62, 1.24, 0.75, 1.95], [0.893, 0.68, 0.98, 0.95, 1.80], [0.893, 0.68, 0.98, -1.86, -1.02]];
  rows.forEach((P, i) => {
    if (P[75] > 0) return; if (P.trucks) { T.p = P.trucks[0]; T.R = P.trucks[1]; } let posed = false;
    for (const a of [50, 60]) {
      if (P[a + 9] !== 1) continue; const E = [P[a], P[a + 1], P[a + 2]], f = U([P[a + 3], P[a + 4], P[a + 5]]), w = U([P[a + 6], P[a + 7], P[a + 8]]), n = [f[1] * w[2] - f[2] * w[1], f[2] * w[0] - f[0] * w[2], f[0] * w[1] - f[1] * w[0]];
      for (let u = -0.75; u < 0.76; u += 0.25) for (const v of [0, 0.2, 0.4]) { const p = E.map((e, k) => e + f[k] * u + w[k] * v - T.p[k]), b = T.toBody(p), q = [b[0], b[1] + 0.95, b[2]]; let d = -9; for (const [x, y0, y1, z0, z1] of boxes) d = Math.max(d, -Math.max(Math.abs(q[0]) - x, y0 - q[1], q[1] - y1, z0 - q[2], q[2] - z1)); for (const z of [1.35, -1.45]) d = Math.max(d, -Math.max(Math.abs(q[0]) - 0.925, Math.hypot(q[1] - 0.39, q[2] - z) - 0.39)); note('ladder in the truck', d, i, q.map((x) => x.toFixed(2)).join(',')); }
      if (!posed) { F.pose(P); posed = true; } const A = F.at; for (const [a0, b0, r] of [['hips', 'chest', 0.11], ['chest', 'neck', 0.11], ['head', 'head', 0.09], ...[0, 1].flatMap((s) => [['thigh' + s, 'knee' + s, 0.06], ['knee' + s, 'foot' + s, 0.05]])]) for (let k = 0; k <= 6; k++) { const p = A[a0].map((v, j) => v + (A[b0][j] - v) * k / 6 + P[j] - E[j]), x = dot(p, f), y = dot(p, w), z = dot(p, n), d = Math.hypot(Math.max(0, Math.abs(x) - 0.75), Math.max(0, -y, y - 0.4), Math.max(0, Math.abs(z) - 0.02)); note('ladder in his body', r - d, i, a0); }
    }
  });
  [T.p, T.R] = [keep[1], keep[2]]; return worst;
};
