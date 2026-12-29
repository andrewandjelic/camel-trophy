/* The water round her remembers. It used to know only where she is just now, and laid a drawn V behind her: at a walk there was next to nothing of it, and as soon as she stood the river was glass again. Now a square of it, SPAN metres wide, goes along with her and works it out: the wave she pushes before her bumper, which folds away to both sides, the hollow at her flanks and behind her, the two arms that open until they reach the bank and run up it, rings round whoever wades and wherever something falls in; and what has been churned up: white for some seconds, then, where the water is brown, a cloud of mud that settles in half a minute.
 * The square lies still in the water, not over the land: it drifts with the current, and when she gets too far from its middle it is moved by whole cells. So nothing in it is ever smeared.
 * How the water moves is the plain wave equation: every wave runs at the same speed (PACE), slower where it gets shallow. Real ones do not all do so, but at a walk a truck is just about as fast as the waves in half a metre of water, and what makes a ford look like a ford is that: slower than this the waves run ahead of her, faster and they stand off her in a V. Her bow wave is not left to the equation, it is held as high as the water before a blunt nose is dammed up, v squared over 2 g.
 * Pure arithmetic, no three.js, so tools/test_stir.mjs can drive through a creek without a browser. What the graphics card gets are the numbers D: slope along x and z, how churned up, how high. Not as bytes, whose roots it had to square again: it reads four of them at once and mixes them first, and what comes out of that is another curve on either side of the line between two cells. One saw that line, dead straight, in everything the water mirrors. How the waters of all chapters look that up is in the pieces of shader below. Contract: new Stir(world); step(dt, trucks, feet) once a picture gives true if there is something new to send; drop(x, z, a): something falls in there; wipe(). */
import { clamp, lerp, smooth, ROUTE } from './world.js';
export const N = 128, CELL = 0.22, SPAN = N * CELL;
const PACE = 0.26, HOLD = 9, FAR = 14, BEAT = 1 / 75, { abs, min, max, hypot, floor, round, exp, random } = Math;      // PACE: the depth that all waves feel at most, m: 1.6 m/s. HOLD: how fast the water is dammed up before her, 1/s. ASSUMED, by looking. FAR: so many seconds it goes on after the last one has left the water. BEAT: no more steps a second than that, however fast the screen is
export class Stir {
  constructor(world) { this.w = world; const f = () => new Float32Array(N * N); this.H = f(); this.V = f(); this.F = f(); this.C = f(); this.Q = f(); this.D = new Float32Array(4 * N * N); this.rows = [new Float32Array(N), new Float32Array(N)]; this.busy = new Uint8Array(N); this.at = [0, 0]; this.live = this.due = 0; this.row = 0; this.was = new Map(); this.level = -1e9; this.blank(); }
  blank() { for (const a of [this.H, this.V, this.F]) a.fill(0); this.busy.fill(1); this.D.fill(0); }
  wipe() { this.blank(); this.live = 0; this.was.clear(); this.fresh = true; }
  /** How high the water stands that truck t has an end of her in, or -1e9: on the way down a bank her nose is in the river two metres before her middle is, and on the way up her tail. */
  dips(t) { if (!t?.R || !t.wheel) return -1e9; const y = this.w.waterY(t.p[0], t.p[2]), B = t.S.boxes[0], R = t.R; return y > -1e8 && y > t.p[1] - (R[4] > 0.5 ? t.S.cg - min(0, R[5] * B[4], R[5] * B[3]) : 1) + 0.02 ? y : -1e9; }
  /** How deep it is at x, z, m; next to a wall of land it is minus. */
  deep(x, z) { const y = this.w.waterY(x, z); return y < -1e8 ? -1 : y - this.w.height(x, z); }
  /** How fast waves run in each cell and how soon they die there: looked up at every other place, a few rows with each picture, for the land drifts by below. */
  bed(from, to) {
    const { C, Q, at } = this, L = this.line ||= [new Float32Array(N + 2), new Float32Array(N + 2)], look = (j, o) => { for (let i = 0; i <= N; i += 2) o[i] = this.deep(at[0] + (i + 0.5) * CELL, at[1] + (j + 0.5) * CELL); for (let i = 1; i < N; i += 2) o[i] = (o[i - 1] + o[i + 1]) / 2; }; look(from, L[0]);
    for (let j = from; j < to; j += 2) { look(j + 2, L[1]); for (let e = 0; e < 2; e++) for (let i = 0, k = (j + e) * N; i < N; i++, k++) { const d = e ? (L[0][i] + L[1][i]) / 2 : L[0][i]; C[k] = d <= 0 ? 0 : 9.81 * min(d, PACE); Q[k] = d <= -0.06 ? 40 : 0.12 + 3.4 * (1 - clamp(d / 0.32, 0, 1)) ** 2; const q = min(i, N - 1 - i, j, N - 1 - j); if (q < 10) Q[k] += 0.09 * (10 - q) ** 2; } L.reverse(); }      // at the rim of the square they die as well, or they would come back from there
  }
  /** Moves the square over the water by whole cells. */
  shift(a, b) {
    const go = (A, empty) => { if (b > 0) A.copyWithin(0, b * N); else if (b < 0) A.copyWithin(-b * N, 0, (N + b) * N); if (b) A.fill(empty, b > 0 ? (N - b) * N : 0, b > 0 ? N * N : -b * N); if (a) for (let j = 0, k = 0; j < N; j++, k += N) { if (a > 0) { A.copyWithin(k, k + a, k + N); A.fill(empty, k + N - a, k + N); } else { A.copyWithin(k - a, k, k + N + a); A.fill(empty, k, k - a); } } }; for (const [A, e] of [[this.H, 0], [this.V, 0], [this.F, 0], [this.C, 0], [this.Q, 1]]) go(A, e); this.at[0] += a * CELL; this.at[1] += b * CELL; this.busy.fill(1); this.bedAll();
  }
  bedAll() { this.bed(0, N); this.row = 0; }
  /** The current at x, z: [m/s along x, along z], as the wheels feel it (vehicle.js). */
  flow(x, z, o) { const w = this.w, d = w.water?.drift?.(x, z); if (d) { o[0] = d[0]; o[1] = d[2]; return o; } const f = w.flowAt?.(x, z) || 0; if (!f) { o[0] = o[1] = 0; return o; } const y = (this.way ||= w.at(ROUTE.river)).yaw; o[0] = -Math.cos(y) * f; o[1] = Math.sin(y) * f; return o; }
  /** Something falls in: a as high as it heaps the water up, m. */
  drop(x, z, a, churn = 0) { if (!this.live) return; const i = round((x - this.at[0]) / CELL - 0.5), j = round((z - this.at[1]) / CELL - 0.5); if (i < 2 || j < 2 || i > N - 3 || j > N - 3) return; const { H, F } = this, k = j * N + i; this.stirs(j, 2); H[k] += a; for (const e of [1, -1, N, -N]) { H[k + e] += 0.5 * a; H[k + 2 * e] -= 0.25 * a; } if (churn) F[k] = max(F[k], churn); this.live = max(this.live, 2); }
  /** Something happens in the rows round j. */
  stirs(j, far) { this.busy.fill(1, max(0, j - far), min(N, j + far + 1)); }
  /** One picture. trucks: first the one the square goes along with, all with p, v, R, S; feet: [{ x, z }] of people. */
  step(dt, trucks, feet = []) {
    this.due += dt; if (this.due < BEAT) return false; dt = min(this.due, 0.1); this.due = 0; const her = trucks[0], w = this.w, hot = this.hot ||= []; let [x, , z] = her.p; hot.length = 0; if (this.dips(her) < -1e8) for (const f of feet) if (f && this.deep(f.x, f.z) > 0.04) { x = f.x; z = f.z; break; }      // she stands on the bank: then it is the water round whoever wades, however far from her
    const [ax, az] = this.at, mid = SPAN / 2;
    for (const t of trucks) { if (!t.R || !t.wheel) continue; const X = t.p[0], Z = t.p[2]; if (t !== her && (!this.live || abs(X - ax - mid) > mid - 4 || abs(Z - az - mid) > mid - 4)) continue; const y = this.dips(t); if (y < -1e8) this.was.delete(t); else hot.push([t, y]); }
    const wade = this.wade ||= []; wade.length = 0; for (const f of feet) if (f && hypot(f.x - x, f.z - z) < mid) { const d = this.deep(f.x, f.z); if (d > 0.04) wade.push([f, min(d, 0.9)]); } if (!hot.length && !wade.length && this.live <= 0) return false;
    // where the square lies: about her, a little towards whoever wades before her
    let cx = x, cz = z; if (wade.length) { const f = wade[0][0]; cx += clamp((f.x - x) / 2, -7, 7); cz += clamp((f.z - z) / 2, -7, 7); } if (this.live <= 0) { this.blank(); this.was.clear(); this.at[0] = round(cx / CELL - N / 2) * CELL; this.at[1] = round(cz / CELL - N / 2) * CELL; this.bedAll(); }
    if (hot.length || wade.length) { this.live = FAR; this.level = hot[0]?.[1] ?? w.waterY(wade[0][0].x, wade[0][0].z); const o = this.flow(cx, cz, this.o ||= [0, 0]); this.at[0] += o[0] * dt; this.at[1] += o[1] * dt; const a = round((cx - this.at[0]) / CELL - N / 2), b = round((cz - this.at[1]) / CELL - N / 2); if (abs(a) > N - 8 || abs(b) > N - 8) { this.blank(); this.was.clear(); this.at[0] += a * CELL; this.at[1] += b * CELL; this.bedAll(); } else if (abs(a) > 4 || abs(b) > 4) this.shift(a, b); } else this.live -= dt;      // it goes on for a while after the last one has left the water
    const n = N / 8; this.bed(this.row * n, (this.row + 1) * n); this.row = (this.row + 1) % 8; for (const [t, y] of hot) this.hull(t, y, dt); for (const [f, d] of wade) this.legs(f, d, dt); for (let q = Math.ceil(dt / 0.026), i = 0; i < q; i++) this.run(dt / q); this.fresh = true; return true;
  }
  /** What a truck does to it: the water she pushes aside at the nose and leaves room for at the tail, dammed up before her and sucked away behind, churned up along her corners and by her wheels. */
  hull(t, y, dt) {
    const { S, R } = t; if (R[4] < 0.3) { this.was.delete(t); return; } const [W, y0, , z0, z1] = S.boxes[0], l = hypot(R[2], R[8]) || 1, fx = R[2] / l, fz = R[8] / l, px = t.p[0], pz = t.p[2], o = this.flow(px, pz, this.o2 ||= [0, 0]), v = (t.v[0] - o[0]) * fx + (t.v[2] - o[1]) * fz, low = t.p[1] + R[4] * y0, nose = clamp(y - low - R[5] * z1, 0, 0.8), tail = clamp(y - low - R[5] * z0, 0, 0.8), was = this.was.get(t), old = was && hypot(px - was[0], pz - was[1]) < 0.6 ? was : null, now = [px, pz, fx, fz, nose, tail], { H, F, at } = this;
    const u = min(abs(v), 6), dam = min(0.32, 0.66 * u * u / 19.6), go = v < -0.05 ? -1 : 1, bow = smooth(0, 0.3, go > 0 ? nose : tail), wake = smooth(0, 0.3, go > 0 ? tail : nose), f0 = go > 0 ? z1 : -z0, r0 = go > 0 ? z0 : -z1, pull = 1 - exp(-HOLD * dt), foam = clamp((u - 0.6) / 1.7, 0, 1), white = 0.62 + 0.38 * foam, take = min(1, dt * 7), E = 0.40, span = z1 - z0;
    /** How deep her body lies in the water at a place, soft at its edges, or the steps of the cells would be seen as waves. */
    const body = (q, X, Z) => { const dx = X - q[0], dz = Z - q[1], a = dx * q[2] + dz * q[3], m = (W - abs(dx * q[3] - dz * q[2])) / E + 0.5, c = (z1 - a) / E + 0.5, d = (a - z0) / E + 0.5; return m <= 0 || c <= 0 || d <= 0 ? 0 : min(1, m) * min(1, c) * min(1, d) * lerp(q[5], q[4], clamp((a - z0) / span, 0, 1)); };
    const reach = max(z1, -z0) + 1.7, i0 = max(1, floor((px - reach - at[0]) / CELL)), i1 = min(N - 2, floor((px + reach - at[0]) / CELL)), j0 = max(1, floor((pz - reach - at[1]) / CELL)), j1 = min(N - 2, floor((pz + reach - at[1]) / CELL)); if (nose + tail > 0) this.busy.fill(1, max(0, j0), max(0, j1 + 1)); if (nose + tail > 0) for (let j = j0; j <= j1; j++) { const Z = at[1] + (j + 0.5) * CELL; for (let i = i0, k = j * N + i0; i <= i1; i++, k++) {
      const X = at[0] + (i + 0.5) * CELL, dx = X - px, dz = Z - pz, b = abs(dx * fz - dz * fx); if (b > W + 0.8) continue; const a = (dx * fx + dz * fz) * go, e = a - f0, g = a - r0; if (e > 1.6 || g < -1.7 || (b < W - 0.45 && e < -0.9 && g > 0.9)) continue; let h = H[k];
      if (old) { const m = 0.20 * (body(now, X, Z) - body(old, X, Z)); h += m > 0.03 ? 0.03 : m < -0.03 ? -0.03 : m; }
      if (dam > 0.003) {
        if (e > -0.5) { const to = dam * bow * smooth(-0.5, 0.1, e) * smooth(1.6, 0.35, e) * smooth(W + 0.8, W - 0.5, b); if (h < to) h += (to - h) * pull; }      // before her nose
        else if (g < 0.7) { const to = -0.70 * dam * wake * smooth(-1.7, -0.4, g) * smooth(0.7, 0, g) * smooth(W + 0.25, W - 0.4, b); if (h > to) h += (to - h) * pull; }      // the hollow behind her
        else if (b > W - 0.3 && e < -0.7) { const to = -0.38 * dam * min(bow, wake) * smooth(W - 0.3, W, b) * smooth(W + 0.8, W + 0.1, b) * smooth(-0.7, -1.5, e); if (h > to) h += (to - h) * pull; } }      // and along her flanks
      H[k] = h; if (foam > 0) { let c = 0; if (e > -1 && e < 0.4) c = smooth(-1, -0.1, e) * smooth(0.4, 0.05, e) * smooth(W + 0.45, W + 0.05, b) * (0.30 + 0.70 * smooth(W - 0.6, W, b)) * bow; if (g > -0.6 && g < 0.3) c = max(c, 0.70 * smooth(-0.6, -0.1, g) * smooth(W + 0.25, W - 0.3, b) * wake); if (c > 0.02) { const q = white * c * (0.60 + 0.40 * random()) * smooth(0, 0.25, foam); if (F[k] < q) F[k] += (q - F[k]) * take; } } } }
    // her wheels: in a shallow ford it is they alone that part the water, and wherever they spin it boils up over them
    const only = 1 - smooth(0.1, 0.4, max(nose, tail)); for (const q of t.wheel) { const c = q.c; if (!c) continue; const d = y - (c[1] - S.R); if (!(d > 0.02)) continue; const i = round((c[0] - at[0]) / CELL - 0.5), j = round((c[2] - at[1]) / CELL - 0.5); if (i < 3 || j < 3 || i > N - 4 || j > N - 4) continue; const part = min(d, 0.4) * only * dam * 26 * dt, boil = clamp((abs(q.spin || 0) - 0.8) / 5, 0, 1) * smooth(1.3, 0.5, d), k = j * N + i; if (part < 1e-5 && !boil && !foam) continue; this.stirs(j, 2);
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const r = hypot(a, b); if (r > 2.3) continue; const m = 1 - r / 2.6, e = k + b * N + a; H[e] += clamp((a * fx + b * fz) * go, -1, 1) * part * m; if (boil) { F[e] = max(F[e], min(0.95, F[e] + dt * 6 * boil * m * random())); H[e] += (random() - 0.46) * 0.05 * boil * m; } else if (foam && d < 0.75) F[e] = max(F[e], min(0.9 * foam * m, F[e] + dt * 7 * foam * m * random())); } }
    this.was.set(t, now);
  }
  /** Two legs. */
  legs(f, d, dt) {
    const { H, F, at } = this, was = f.wet, X = f.x, Z = f.z; f.wet = [X, Z]; if (!was) return; const m = hypot(X - was[0], Z - was[1]); if (m > 0.5 || m < 1e-5) return; const v = min(2.5, m / dt), h = min(0.10, 0.045 * v * min(1, 2 * d)), ux = (X - was[0]) / m, uz = (Z - was[1]) / m, i = round((X - at[0]) / CELL - 0.5), j = round((Z - at[1]) / CELL - 0.5); if (i < 4 || j < 4 || i > N - 5 || j > N - 5) return;
    this.stirs(j, 3); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const x = at[0] + (i + a + 0.5) * CELL - X, z = at[1] + (j + b + 0.5) * CELL - Z, r = hypot(x, z); if (r > 0.6) continue; const s = (x * ux + z * uz) / 0.35, k = (j + b) * N + i + a, to = h * clamp(s, -1, 1) * smooth(0.6, 0.15, r); H[k] += (to - H[k]) * min(1, dt * 9) * smooth(0.6, 0.2, r); if (v > 0.5) F[k] = max(F[k], min(0.62, F[k] + dt * 1.6 * smooth(0.45, 0.1, r))); }
  }
  /** The waves themselves, and all of it into D. One sweep: the new heights of a row are only put in place when the next row has been worked out. busy: the rows in which there is anything at all; the others are passed over. */
  run(dt) {
    const { H, V, F, C, Q, D, busy } = this, a = dt / (CELL * CELL), nu = 0.013 * a, g = 1 / (2 * CELL); let [P, O] = this.rows, most = 0, before = 0; P.fill(0); for (let j = 1; j < N - 1; j++) {
      const now = busy[j]; if (!(before | now | busy[j + 1])) { if (j > 1 && busy[j - 1]) H.set(P, (j - 1) * N); P.fill(0); before = 0; continue; } before = now; let any = 0;
      let k = j * N + 1, o = 4 * k, l = H[k - 1], h = H[k]; for (let i = 1; i < N - 1; i++, k++, o += 4) {
        const r = H[k + 1], s = H[k - N], e = H[k + N], c = C[k]; let f = F[k], v = V[k], n = 0; if (l === 0 && r === 0 && s === 0 && e === 0 && h === 0 && v === 0) D[o] = D[o + 1] = D[o + 3] = 0;
        else { D[o] = (r - l) * g; D[o + 1] = (e - s) * g; D[o + 3] = h;
          if (c) { const L = l + r + s + e - 4 * h, q = 1 - Q[k] * dt; v = (v + c * a * L) * (q > 0 ? q : 0); n = h + v * dt + nu * L; if (n > 0.3) n -= 3 * dt * (n - 0.3); else if (n < -0.3) n -= 3 * dt * (n + 0.3); if (n < 3e-4 && n > -3e-4 && v < 1e-3 && v > -1e-3) n = v = 0; } else v = 0; V[k] = v; if (n > most) most = n; if (n !== 0 || v !== 0) any = 1; }
        if (f > 0) { f = c ? (f > 0.5 ? f - dt * (0.045 + 0.24 * (f - 0.5)) : f - dt * (0.004 + 0.045 * f)) : 0; F[k] = f > 0 ? f : 0; any = 1; } D[o + 2] = f; O[i] = n; l = h; h = r; }
      H.set(P, (j - 1) * N); const w = P; P = O; O = w; busy[j] = any; } H.set(P, (N - 2) * N); this.most = most;
  }
}

// ---------- how the waters look it up ----------
const g = (v) => v.toFixed(5);
/** uStir: the corner of the square, x and z, one over its width, and whether there is anything to see (0 to 1). uFine: the corner, the width (0: none) and the height of the water of the fine sheet, see patch(). */
const LOOK = `uniform sampler2D tStir; uniform vec4 uStir, uFine;
  vec4 stirAt(vec2 u){ return textureLod(tStir, u, 0.); }`;
/** For a vertex shader. fine(p) is where a corner of the fine sheet lies: it is made of such squares as she needs near her, and rises and falls with the waves. Its rim lies a hair lower than the wide sheet, which reaches a pixel or two over it and is drawn first: where both were drawn, one over the other, a thin dark line went across the shallows. fineOn(): whether this corner belongs to it. */
export const STIR_VERT = `${LOOK}
  bool fineOn(vec3 p){ return p.y < -900.; }
  vec3 fine(vec3 p){ vec2 q = uFine.xy+p.xz, u = (q-uStir.xy)*uStir.z, e = min(p.xz, uFine.zz-p.xz); float k = min(e.x, e.y); return vec3(q.x, uFine.w+(uFine.z > 0. ? stirAt(u).w*uStir.w*smoothstep(0., 1.6, k)-.004*step(k, .001) : -1e4), q.y); }`;
/** For a fragment shader. stirred(p): the slope of the water along x and z, how much it is churned up, how high it stands. Read through a smooth curve and not from corner to corner: in a mirror one sees every kink. inFine(p): there the fine sheet lies, and the wide one leaves that place to it, but for a pixel or two at the edge: else one looks through between the two. stirFoam, stirMud: what of the churned water is white, and what is mud; and a wave that gets too steep breaks, here and there along its crest and never along all of it, or a white rope lies on the river. n: slow noise, 0 to 1, for neither of them has a straight edge. */
export const STIR_PARS = `${LOOK}
  bool inFine(vec2 p){ vec2 q = abs(p-uFine.xy-.5*uFine.z), w = fwidth(p); return uFine.z > 0. && max(q.x, q.y) < .5*uFine.z-.004-1.5*max(w.x, w.y); }
  vec4 stirred(vec2 p){ vec2 u = (p-uStir.xy)*uStir.z, e = min(u, 1.-u); float k = uStir.w*smoothstep(.01, .09, min(e.x, e.y)); if (k <= 0.) return vec4(0.);
    vec2 t = u*${N}.-.5, i = floor(t), f = t-i, a = 1.-f, w0 = a*a*a/6., w1 = (4.-6.*f*f+3.*f*f*f)/6., w3 = f*f*f/6., g0 = w0+w1, g1 = 1.-g0, h0 = (i-.5+w1/g0)*${g(1 / N)}, h1 = (i+1.5+w3/g1)*${g(1 / N)};
    return k*(g0.y*(g0.x*stirAt(h0)+g1.x*stirAt(vec2(h1.x,h0.y)))+g1.y*(g0.x*stirAt(vec2(h0.x,h1.y))+g1.x*stirAt(h1))); }
  float stirFoam(vec4 s, float n){ return max(.70*smoothstep(.36, .84, s.z*(.80+.40*n)), .80*smoothstep(.145, .43, length(s.xy)*(.50+1.0*n))); }
  float stirMud(vec4 s, float n){ return .62*smoothstep(.06, .62, s.z*(.45+1.1*n)); }`;
/** The froth of foam where a water has no better one: t: the picture of ripples() in road/water.js, whose alpha is a net of bubbles. f: how much there is; where there is much the holes close, where there is little only threads are left. */
export const STIR_LACE = `float stirLace(sampler2D t, vec2 p, float f, float far){ if (f < .02) return 0.; float n = textureLod(t, p*.31+.05*sin(p.yx*1.7), max(0., log2(far*.19))).a*.40+textureLod(t, p*.83+.3, max(0., log2(far*.5))).a*.35+textureLod(t, p.yx*2.1+.6, max(0., log2(far*1.3))).a*.25; return smoothstep(1.02-f, 1.36-f, n+.12)*smoothstep(.02, .16, f); }`;
const M = 58;      // the fine sheet: so many squares of the size of a cell each way, 12.8 m
export const FINE = M * CELL;
/** The waters that have the fine sheet in their mesh. at: [how many corners of triangles without it, and with it]; mine(x): whether it is this water that lies there, in a land that has two; fill(g, x, z): writes down what else that water keeps for the corners, whenever the sheet has moved (its first corner lies at x, z). */
export const SHEETS = []; export function fine(g, at, mine = () => true, fill = null) { Object.assign(g.userData, { fine: at, mine, fill }); g.setDrawRange(0, at[0]); SHEETS.push(g); }
export const SIDE = M + 1;
/** Puts the fine sheet behind the corners P (x, y, z) and triangles I of a water, in the same mesh, so that it costs no drawing call. each(): what else that water keeps for every corner. Gives [how many corners of triangles there were, and are]. It lies far under the ground until fine() fetches it. */
export function patch(P, I, each = () => {}) { const v = P.length / 3, n = I.length; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { P.push(i * CELL, -1000, j * CELL); each(); if (i < M && j < M) { const a = v + j * (M + 1) + i; I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); } } return [n, I.length]; }
