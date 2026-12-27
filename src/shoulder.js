/* What stands, hangs and lies along the wide places of the trail of 1993 (jam.js), and round its obstacles, where people stand and look on (waits.js, people).
 * The forest has been sown as if the trail were as narrow there as it always was, every tree and every tuft with its old dice. Only then does it step back here: whatever grows beside a wide place moves away from the road by as much as the road is wider, the further off the less, and nothing else in the whole forest moves by a hair (tools/test_jam.mjs, trees). What grew on the old verge is churned mud now; on the new one it is sown afresh, with dice of its own.
 * No drawing call more: all of it goes into the lists of the forest (jungle.js), of the clods (ground.js) and of what lies about (litter/where.js). s: metres along the trail, d: to the left of it. */
import { noise } from './noise.js'; import { rng, clamp, lerp, smooth, DS, DD, ND } from './world.js'; import { WAITS } from './waits.js'; import { jam, foot, bridgehead, place, lines, AXLE } from './jam.js';
const { abs, min, max, floor, ceil, sin, cos, atan, atan2, hypot, sign, round } = Math, WIDE = WAITS.sabah.filter((q) => q.add), HERE = (s, m = 0) => WIDE.some((q) => s > q.wide[0] - m && s < q.wide[1] + m);
/** A turn as fringe() in jungle.js makes it: first about the upright axis, then forwards, then about itself. */
const turned = (pitch, yaw, roll) => { const a = sin(pitch / 2), b = cos(pitch / 2), c = sin(yaw / 2), d = cos(yaw / 2), e = sin(roll / 2), f = cos(roll / 2); return [a * d * f + b * c * e, b * c * f - a * d * e, b * d * e - a * c * f, b * d * f + a * c * e]; };
export const cleared = () => false;

/** The forest steps back. J: the Jungle, after everything has been sown and before it is built. */
export function shoulder(J) {
  const w = J.w, q = {}, any = (k) => (R() - 0.5) * k, R = rng(4812), pick = (a) => a[floor(R() * a.length)], H = (x, z) => w.height(x, z), rows = new Set(); for (const p of WIDE) if (p.add) for (let i = floor(p.wide[0] / 10); i * 10 < p.wide[1]; i++) rows.add(i);
  /** Where something that stood at x, z stands now: [x, z, how much higher], or null if it stays. */
  const back = (x, z) => { w.locate(x, z, q); const a = abs(q.d), j = q.far || a > 19 ? 0 : jam(q.s) * (1 - smooth(8, 19, a)); if (!j) return null; const p = w.at(q.s, q.d + sign(q.d) * j); return [p.x, p.z, H(p.x, p.z) - H(x, z)]; };
  const gone = new Map(); for (const t of J.trees) if (HERE(t.s) && abs(t.d) < 19) { const b = back(t.x, t.z); if (!b) continue; gone.set(t, [b[0] - t.x, b[2], b[1] - t.z]); t.x = b[0]; t.y += b[2]; t.z = b[1]; w.locate(t.x, t.z, q); t.d = q.d; } for (const t of w.trunks) if (gone.has(t.tree)) { t.x = t.tree.x; t.z = t.tree.z; t.d = t.tree.d; }
  const with_ = (k) => { const m = gone.get(k.of); if (m) { k[0] += m[0]; k[1] += m[1]; k[2] += m[2]; } };
  for (const i of new Set([...rows].flatMap((i) => [i - 1, i, i + 1]))) {
    const r = J.rows[i]; if (!r) continue; for (const p of r.plants) { const b = back(p.x, p.z); if (b) { p.x = b[0]; p.z = b[1]; p.y += b[2]; } }
    for (const c of r.cards) { if (c.of) { with_(c); continue; } const b = back(c[0], c[2]); if (b) { c[0] = b[0]; c[1] += b[2]; c[2] = b[1]; } }
    r.fixed = r.fixed.filter((k) => { if (k.of) { with_(k); return true; } if (k[7] === 1) { w.locate(k[0], k[2], q); return q.far || !(jam(q.s) > 0.05); } const b = back(k[0], k[2]); if (b) { k[0] = b[0]; k[1] += b[2]; k[2] = b[1]; } return true; });      // k[7]: 1 for a tuft of grass
  }
  // the new verge: grass and low leaves from the crest of the torn bank backwards, and ferns that hang over it
  const fix = (i, x, y, z, sc, pic, shade, far, up, yaw, pitch, roll) => J.rows[i].fixed.push([x, y, z, sc, pic, shade, far, up, ...turned(pitch, yaw, roll)]);
  for (const i of rows) for (const e of [1, -1]) {
    for (let k = 0; k < 215; k++) {
      const s = i * 10 + R() * 10, t = lerp(-0.1, 5.0, R() ** 0.75), a = R(), b = R(), c = R(), yaw = R() * 6.28, far = 24 + 40 * R(); if (jam(s) <= 0.05 || (abs(s - 585) < 3.2 && e > 0 && t < 2)) continue; const d = e * (foot(s, e) + t), thick = smooth(0.5, 2.3, t + 0.9 * noise(s / 1.9, 70 + 9 * e)); if (a > lerp(0.05, 0.95, thick)) continue;
      const p = w.at(s, d), y = H(p.x, p.z) - 0.04, gx = (H(p.x + 0.3, p.z) - H(p.x - 0.3, p.z)) / 0.6, gz = (H(p.x, p.z + 0.3) - H(p.x, p.z - 0.3)) / 0.6, sc = lerp(0.45, 1, smooth(0.6, 2.6, t)) * (0.7 + 0.6 * b), pic = c < 0.2 ? pick(J.creep) : pick(J.tuft), shade = 0.6 + 0.3 * R(), pitch = any(0.3); for (const u of [yaw, yaw + 1.4]) fix(i, p.x, y, p.z, sc, pic, shade, far, 1, u, pitch, atan(gx * cos(u) - gz * sin(u)));
    }
  }
  // and the first row of the forest leans out over it: ferns and broad leaves on the crest of the bank, fronds that hang down its face
  const fern = J.kinds.filter((k) => k.kind === 'fern'), leaf = J.kinds.filter((k) => k.kind === 'leaf'), sprig = [...J.bough.slice(6), ...J.bough.slice(6), ...J.bough.slice(4, 6), J.bough[2]];
  for (const i of rows) for (const e of [1, -1]) {
    for (let k = 0; k < 6; k++) { const s = i * 10 + R() * 10, a = R(), b = R(), c = R(), f = R(), g = R(), kind = a < 0.7 ? pick(fern) : pick(leaf); if (jam(s) < 0.7) continue; const p = w.at(s, e * (foot(s, e) + 0.95 + 1.5 * b)), y = H(p.x, p.z) - 0.06, sc = 0.65 + 0.6 * c, out = 0.25 + 0.4 * g; J.rows[i].plants.push({ k: kind, x: p.x, y, z: p.z, r: f * 6.28, sc, tilt: 0.2, sh: 0.9 + 0.2 * c, bx: -e * p.tz * out, bz: e * p.tx * out }); J.rows[i].cards.push([p.x, y, p.z, sc, kind.pic, 1, 0, 1, g]); }
    for (let k = 0; k < 9; k++) { const s = i * 10 + R() * 10, a = R(), b = R(), c = R(), pic = pick(sprig), u = any(1.6), v = any(0.5), o = any(1.1); if (jam(s) < 0.7) continue; const p = w.at(s, e * (foot(s, e) + 0.8 + 1.3 * a)), h = 0.12 + 0.75 * b; fix(i, p.x, H(p.x, p.z) + h, p.z, 0.65 + 0.5 * c, pic, 1, 70 + 30 * R(), 0.35, atan2(-e * p.tz, e * p.tx) + u, 0.75 + v, o); }
  }
  delete w.was;
}

/** Clods for the lanes and for the torn bank, those of the trail itself are in Ground.loose(): thrown out by wheels, most of them beside the ruts and at the foot of the bank. rows: ten metres of the trail to each. */
export function clods(w, rows) {
  const R = rng(1207), MID = (ND - 1) / 2; for (const p of WIDE) if (p.add) for (let r = floor(p.wide[0] / 10); r * 10 < p.wide[1]; r++) for (let k = 0; k < 260; k++) {
    const s = (r + R()) * 10, e = R() < 0.5 ? 1 : -1, a = R(), b = R(), big = R(), c = R(), f = R(), j = jam(s), E = foot(s, e), d = c < 0.42 ? E + 1.5 * a - 0.35 : lerp(2.35, E, a), i = round(s / DS), q = i * ND + MID + e * round(d / DD); if (j < 0.4 || i >= w.ns || w.churn[q] < 0.75 * b || w.h[q - 4] + w.h[q + 4] > 2 * w.h[q] + 0.05) continue;      // none in the bottom of a rut
    const at = w.at(s, e * d); rows[r]?.push({ x: at.x, z: at.z, y: w.h[q], r: 0.022 + (c < 0.42 && a > 0.25 ? 0.17 : 0.11) * big ** 2.6, ry: f * 6.28, rx: (b - 0.5) * 1.4, flat: 0 });
  }
}

const ROOT = [[0.155, 0.098, 0.060], [0.205, 0.135, 0.085], [0.120, 0.078, 0.050]], CUT = [[0.235, 0.140, 0.080], [0.205, 0.115, 0.066], [0.180, 0.104, 0.062]];      // roots, sawn wood: linear, by eye
/** Whether fallen twigs and leaves may lie there: nothing lies long where thirty trucks have been. */
export const still_ = (s, d) => !(jam(s) > 0.05 && abs(d) < foot(s, d < 0 ? -1 : 1) + 0.5) && bridgehead(s, d) < 0.3;
/** What lies about there, for a square of 16 m (Strew.trail() in litter/where.js): roots that hang out of the torn bank, stems that have been pushed aside with the earth, and now and then somebody has laid planks or a handful of poles into a rut. L: the Strew, e: which side, r: its dice for this square. */
export function rubble(L, e, s0, r) {
  const w = L.w, H = (s, d) => L.H(s, d), at = (s, d, up = 0) => [L.o[0] + s, H(s, d) + up, L.o[1] - d], pick = (a) => a[floor(r() * a.length)], S = () => s0 + 16 * r(); void w;
  if (jam(s0 + 1) < 0.3 && jam(s0 + 8) < 0.3 && jam(s0 + 15) < 0.3) return;
  for (let n = 0; n < 15; n++) { const s = S(), a = r(), b = r(), c = r(), f = r(); if (jam(s) < 1.2) continue; const t = 0.35 + 0.7 * a, d = e * (foot(s, e) + t), l = 0.35 + 0.85 * b * b, turn = (c - 0.5) * 2.2, A = at(s, d, -0.05 + 0.02 * f), B = [A[0] + l * sin(turn), 0, A[2] + e * l * cos(turn)], y = H(B[0] - L.o[0], L.o[1] - B[2]); B[1] = max(y + 0.02 + 0.10 * f, A[1] - (0.15 + 0.35 * f) * l); L.limb('limb' + (1 + floor(5 * r())), A, B, 0.008 + 0.018 * r() ** 2, r, { tint: pick(ROOT), thin: 24 + 22 * r(), air: 1, brittle: true }); }      // out of the bank, towards the road and down
  for (let n = 0; n < 3; n++) { const s = S(), a = r(), b = r(), l = 1.2 + 2.0 * r(), q = 0.035 + 0.055 * r(); if (jam(s) < 1.2 || jam(s + l) < 1.2) continue; const t = 0.3 + 1.0 * a, y = (b - 0.5) * 0.5, A = at(s, e * (foot(s, e) + t), -0.6 * q), B = at(s + l * cos(y), e * (foot(s + l * cos(y), e) + t + l * sin(y)), -0.2 * q); L.limb(r() < 0.6 ? 'log2' : 'limb4', A, B, q, r, { tint: pick(ROOT), thin: 60 + 30 * r() }); }
  if (r() < 0.75) { const s = S(), D = lines(s).filter((d) => d * e > 2.9); if (D.length && jam(s) > 1.5) { const c = pick(D) + (r() < 0.5 ? AXLE : -AXLE), many = r() < 0.55; if (many) for (let n = 0, m = 5 + floor(5 * r()); n < m; n++) { const x = s + 0.19 * n + 0.05 * r(), l = 0.45 + 0.25 * r(), a = 0.10 * (r() - 0.5), q = 0.026 + 0.016 * r(), y = max(H(x, c), min(H(x, c - 0.4), H(x, c + 0.4))) + 0.01, o = (u) => [L.o[0] + x + a * u, y, L.o[1] - (c + u)]; L.limb('sawn', o(-l), o(l), q, r, { tint: pick(ROOT), thin: 40 + 15 * r(), brittle: true }); }      // poles across a rut, side by side
    else { const l = 1.5 + 1.1 * r(), u = (jam(s + 1) ? lines(s + 1.2).filter((d) => d * e > 2.5) : []).reduce((m, d) => (abs(d + (c - D[0]) - c) < abs(m - c) ? d + (c - D[0]) : m), c), A = at(s, c, 0.0), B = at(s + l, abs(u - c) < 0.5 ? u : c, 0.0), q = L.limb('sawn', A, B, 0.105 + 0.03 * r(), r, { tint: pick(CUT), thin: 60 }); q[10] = 0.24; q.brittle = true; } } }      // or a plank along it: the same round stem, pressed flat
}
void clamp; void ceil; void min; void max; void atan2; void hypot; void place;
