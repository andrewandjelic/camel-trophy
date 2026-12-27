/* What stands, hangs and lies along the wide places of the trail of 1993 (jam.js), and round its obstacles, where people stand and look on (waits.js, people).
 * The forest has been sown as if the trail were as narrow there as it always was, every tree and every tuft with its old dice. Only then does it step back here: whatever grows beside a wide place moves away from the road by as much as the road is wider, the further off the less. What grew on the old verge is churned mud now; on the new one it is sown afresh, with dice of its own. And round everybody who may stand there, and between him and the trail, whatever hides him goes: leaves, not trunks, for the cable needs those. Nothing else in the whole forest moves by a hair (tools/test_jam.mjs, trees).
 * No drawing call more: all of it goes into the lists of the forest (jungle.js), of the clods (ground.js) and of what lies about (litter/where.js). s: metres along the trail, d: to the left of it. How much of everything is by eye (ASSUMED). */
import { noise } from './noise.js'; import { rng, lerp, smooth, DS, DD, ND } from './world.js'; import { WAITS } from './waits.js'; import { jam, foot, bridgehead, lines, AXLE, FOLK } from './jam.js';
const { abs, min, max, floor, sin, cos, atan, atan2, hypot, sign, round } = Math, WIDE = WAITS.sabah.filter((q) => q.add), HERE = (s, m = 0) => WIDE.some((q) => s > q.wide[0] - m && s < q.wide[1] + m);
/** A turn as fringe() in jungle.js makes it: first about the upright axis, then forwards, then about itself. */
const turned = (pitch, yaw, roll) => { const a = sin(pitch / 2), b = cos(pitch / 2), c = sin(yaw / 2), d = cos(yaw / 2), e = sin(roll / 2), f = cos(roll / 2); return [a * d * f + b * c * e, b * c * f - a * d * e, b * d * e - a * c * f, b * d * f + a * c * e]; };

// ---------- who stands there wants to see, and to be seen ----------
/** How far a place is from the clearing round everybody who may stand there, m: less than nothing inside. It opens like a fan from him towards the trail, wide on the side she comes from: whoever sits at the wheel is to see him from twenty metres off. Its edge is not drawn with a ruler. */
const cleared = (s, d, near) => { let m = 9; const a = abs(d); for (const p of near) { const u = s - p.s, P = abs(p.d); if (u > 6 || u < -13 || p.d * d < 0 || a > P + 3) continue; m = min(m, a > P ? hypot(u, a - P) - 1.05 : u < 0 ? (-u - 1.05 - 2.7 * (P - a)) * 0.35 : u - 1.05 - 0.8 * (P - a)); } return m > 3.2 ? m : m + 0.35 * noise(s / 1.3, d / 1.3 + 9); };
/** Those of them who matter for a row of the forest (10 m each), and whether anything is cleared away in it: for them, or beside the log bridge. */
const near_ = (i) => FOLK.filter((p) => p.s - 10 * i > -8 && p.s - 10 * i < 25);
export const tidied = (i) => near_(i).length > 0 || (i > 55 && i < 63);
function clear(J) {
  let near = []; const w = J.w, q = {}, off = (x, z) => { w.locate(x, z, q); return q.far || abs(q.d) > 12 || abs(q.d) < 2.2 ? 9 : cleared(q.s, q.d, near); }, bare = () => bridgehead(q.s, q.d), hides = new Map(), goes = (t) => { if (!t.tf) return false; if (!hides.has(t)) { near = near_(floor(t.s / 10)); hides.set(t, off(t.x, t.z) < 0.7 || bare() > 0.1); } return hides.get(t); }, low = (p) => p.k.h * p.sc < 0.35;
  J.trees = J.trees.filter((t) => !goes(t)); J.ferns = J.ferns.map((L) => L?.filter((t) => !goes(t)));      // tree ferns only: tf
  J.rows.forEach((r, i) => {
    if (!tidied(i)) return; near = near_(i); const kept = new Set(); r.plants = r.plants.filter((p) => { const m = off(p.x, p.z), yes = !(bare() > 0.25 || m < -0.5 || (m < 0.25 && !low(p))); if (yes) kept.add(`${p.x} ${p.z}`); return yes; });
    r.cards = r.cards.filter((c) => (c.of ? !goes(c.of) : c[7] ? kept.has(`${c[0]} ${c[2]}`) : off(c[0], c[2]) > 2.6));      // c[7]: the picture of a plant that stands there; the others are thickets, some seven metres wide
    r.fixed = r.fixed.filter((k) => { if (k.of) return true; const m = off(k[0], k[2]), b = bare(); if (k[7] < 1) return (m > 0.7 && b < 0.05) || k[1] - w.height(k[0], k[2]) > 2.7; if (b < 0.2 && m > 0) return true; const n = 0.5 + 0.5 * noise(k[0] * 3.1, k[2] * 3.1); if (b > 0.45 || n < 0.35 + 0.4 * b) return false; k[3] *= 0.55; return true; });      // k[7]: 1 for a tuft of grass. Boughs higher than a man can reach stay
  });
}
/** What some of them sit on: a trunk under one or under three, a pile of planks beside the log bridge. [s, d, half as long, how thick, which way it lies (0: along the trail), planks]. */
const SEATS = [[581.15, 8.4, 1.25, 0.2, 2.62, 1], [608.6, 6.7, 1.45, 0.22, -1.04, 0], [608.4, -7.2, 1.45, 0.22, 1.05, 0], ...FOLK.filter((p) => p.what === 'sit' && (p.s < 576 || p.s > 614)).map((p) => [p.s, p.d, 0.75, 0.21, atan2(p.ld - p.d, p.ls - p.s) + Math.PI / 2, 0])];
/** One has to walk round them, and nothing else notices them: no cable, no truck, no camera. */
const block = (w) => { for (const [s, d, l, r, a, planks] of SEATS) for (let u = -l; u <= l + 0.01; u += l / 2) { const x = s + u * cos(a), y = d + u * sin(a), p = w.at(x, y); w.trunks.push({ x: p.x, z: p.z, r: planks ? 0.34 : r + 0.04, s: x, d: y, rock: 1, heap: 1, low: 1, seat: 1 }); } };

// ---------- the forest ----------
/** J: the Jungle, after everything has been sown and before it is built. */
export function shoulder(J) {
  const w = J.w, q = {}, R = rng(4812), any = (k) => (R() - 0.5) * k, pick = (a) => a[floor(R() * a.length)], H = (s, d) => (abs(d) < 12.5 ? w.gridH(s, d) : w.height(w.at(s, d).x, w.at(s, d).z)), rows = new Set(); for (const p of WIDE) if (p.add) for (let i = floor(p.wide[0] / 10); i * 10 < p.wide[1]; i++) rows.add(i);
  /** Where something that stood at x, z stands now: [x, z, how much higher, how far behind the foot of the bank], or null if it stays. */
  const back = (x, z) => { w.locate(x, z, q); const a = abs(q.d), j = q.far || a > 19 ? 0 : jam(q.s) * (1 - smooth(8, 19, a)); if (!j) return null; const d = q.d + sign(q.d) * j, p = w.at(q.s, d); return [p.x, p.z, H(q.s, d) - H(q.s, q.d), a + j > 9.5 ? 9 : a + j - foot(q.s, sign(q.d))]; };
  const gone = new Map(); for (const t of J.trees) if (HERE(t.s) && abs(t.d) < 19) { const b = back(t.x, t.z); if (!b) continue; gone.set(t, [b[0] - t.x, b[2], b[1] - t.z]); t.x = b[0]; t.y += b[2]; t.z = b[1]; w.locate(t.x, t.z, q); t.d = q.d; } for (const t of w.trunks) if (gone.has(t.tree)) { t.x = t.tree.x; t.z = t.tree.z; t.d = t.tree.d; }
  const along = (k) => { const m = gone.get(k.of); if (m) { k[0] += m[0]; k[1] += m[1]; k[2] += m[2]; } };      // the leaves of a tree go with it
  for (const i of rows) {
    const r = J.rows[i]; r.plants = r.plants.filter((p) => { const b = back(p.x, p.z); if (b) { p.x = b[0]; p.z = b[1]; p.y += b[2]; } return !b || b[3] > 0.35; });      // nothing grows in the water at its foot
    r.cards = r.cards.filter((c) => { if (c.of) { along(c); return true; } const b = back(c[0], c[2]); if (b) { c[0] = b[0]; c[1] += b[2]; c[2] = b[1]; } return !b || !c[7] || b[3] > 0.35; });
    r.fixed = r.fixed.filter((k) => { if (k.of) { along(k); return true; } if (k[7] === 1) { w.locate(k[0], k[2], q); return q.far || !(jam(q.s) > 0.05); } const b = back(k[0], k[2]); if (b) { k[0] = b[0]; k[1] += b[2]; k[2] = b[1]; } return true; });      // k[7]: 1 for a tuft of grass
  }
  // the new verge: grass and low leaves from the crest of the torn bank backwards
  const fix = (i, x, y, z, sc, pic, shade, far, up, yaw, pitch, roll) => J.rows[i].fixed.push([x, y, z, sc, pic, shade, far, up, ...turned(pitch, yaw, roll)]);
  for (const i of rows) for (const e of [1, -1]) for (let k = 0; k < 215; k++) {
    const s = i * 10 + R() * 10, t = lerp(-0.1, 5.0, R() ** 0.75), a = R(), b = R(), c = R(), yaw = R() * 6.28, far = 24 + 40 * R(); if (jam(s) <= 0.05 || (abs(s - 585) < 3.2 && e > 0 && t < 2)) continue; const d = e * (foot(s, e) + t), thick = smooth(0.5, 2.3, t + 0.9 * noise(s / 1.9, 70 + 9 * e)); if (a > lerp(0.05, 0.95, thick)) continue;      // 585: the pile of poles
    const p = w.at(s, d), y = H(s, d) - 0.04, hs = (H(s + 0.3, d) - H(s - 0.3, d)) / 0.6, hd = (H(s, d + 0.3) - H(s, d - 0.3)) / 0.6, gx = hs * p.tx + hd * p.tz, gz = hs * p.tz - hd * p.tx, sc = lerp(0.45, 1, smooth(0.6, 2.6, t)) * (0.7 + 0.6 * b), pic = c < 0.2 ? pick(J.creep) : pick(J.tuft), shade = 0.6 + 0.3 * R(), pitch = any(0.3); for (const u of [yaw, yaw + 1.4]) fix(i, p.x, y, p.z, sc, pic, shade, far, 1, u, pitch, atan(gx * cos(u) - gz * sin(u)));
  }
  // and the first row of the forest leans out over it: ferns and broad leaves on the crest of the bank, fronds that hang down its face
  const fern = J.kinds.filter((k) => k.kind === 'fern'), leaf = J.kinds.filter((k) => k.kind === 'leaf'), sprig = [...J.bough.slice(6), ...J.bough.slice(6), ...J.bough.slice(4, 6), J.bough[2]];
  for (const i of rows) for (const e of [1, -1]) {
    for (let k = 0; k < 6; k++) { const s = i * 10 + R() * 10, a = R(), b = R(), c = R(), f = R(), g = R(), kind = a < 0.7 ? pick(fern) : pick(leaf); if (jam(s) < 0.7) continue; const o = e * (foot(s, e) + 0.95 + 1.5 * b), p = w.at(s, o), y = H(s, o) - 0.06, sc = 0.65 + 0.6 * c, out = 0.25 + 0.4 * g; J.rows[i].plants.push({ k: kind, x: p.x, y, z: p.z, r: f * 6.28, sc, tilt: 0.2, sh: 0.9 + 0.2 * c, bx: -e * p.tz * out, bz: e * p.tx * out }); J.rows[i].cards.push([p.x, y, p.z, sc, kind.pic, 1, 0, 1, g]); }
    for (let k = 0; k < 9; k++) { const s = i * 10 + R() * 10, a = R(), b = R(), c = R(), f = R(), pic = pick(sprig), u = any(1.6), v = any(0.5), o = any(1.1); if (jam(s) < 0.7) continue; const d = e * (foot(s, e) + 0.8 + 1.3 * a), p = w.at(s, d); fix(i, p.x, H(s, d) + 0.12 + 0.75 * b, p.z, 0.65 + 0.5 * c, pic, 1, 70 + 30 * f, 0.35, atan2(-e * p.tz, e * p.tx) + u, 0.75 + v, o); }
  }
  clear(J); block(w); w.was = null;      // not deleted: that would make every look into the world slower for the rest of the day
}

// ---------- the clods ----------
/** For the lanes and for the torn bank, those of the trail itself are in Ground.loose(): thrown out by wheels, most of them beside the ruts and at the foot of the bank. rows: ten metres of the trail to each. */
export function clods(w, rows) {
  const R = rng(1207), MID = (ND - 1) / 2; for (const p of WIDE) if (p.add) for (let r = floor(p.wide[0] / 10); r * 10 < p.wide[1]; r++) for (let k = 0; k < 260; k++) {
    const s = (r + R()) * 10, e = R() < 0.5 ? 1 : -1, a = R(), b = R(), big = R(), c = R(), f = R(), j = jam(s), E = foot(s, e), d = c < 0.42 ? E + 1.5 * a - 0.35 : lerp(2.35, E, a), i = round(s / DS), q = i * ND + MID + e * round(d / DD); if (j < 0.4 || i >= w.ns || w.churn[q] < 0.75 * b || w.h[q - 4] + w.h[q + 4] > 2 * w.h[q] + 0.05) continue;      // none in the bottom of a rut
    const at = w.at(s, e * d); rows[r]?.push({ x: at.x, z: at.z, y: w.h[q], r: 0.022 + (c < 0.42 && a > 0.25 ? 0.17 : 0.11) * big ** 2.6, ry: f * 6.28, rx: (b - 0.5) * 1.4, flat: 0 });
  }
}

// ---------- what lies about ----------
const ROOT = [[0.155, 0.098, 0.060], [0.205, 0.135, 0.085], [0.120, 0.078, 0.050]], CUT = [[0.235, 0.140, 0.080], [0.205, 0.115, 0.066], [0.180, 0.104, 0.062]], FELLED = [0.170, 0.112, 0.072];      // roots, sawn wood, a trunk without its bark: linear, by eye
/** Whether fallen twigs and leaves may lie there: nothing lies long where thirty trucks have been. */
export const quiet = (s, d) => !(jam(s) > 0.05 && abs(d) < foot(s, d < 0 ? -1 : 1) + 0.5) && bridgehead(s, d) < 0.3;
/** The line whose rut c is, out of D. */
const whose = (D, c) => D.reduce((m, d) => (abs(abs(d - c) - AXLE) < abs(abs(m - c) - AXLE) ? d : m), 99);
/** For a square of 16 m beside the trail (Strew.trail() in litter/where.js): roots that hang out of the torn bank, stems that have been pushed aside with the earth, now and then a handful of poles or a plank that somebody has laid into a rut, and the seats. L: the Strew, e: which side, r: its dice for this square. */
export function rubble(L, e, s0, r) {
  const H = (s, d) => L.H(s, d), at = (s, d, up = 0) => [L.o[0] + s, H(s, d) + up, L.o[1] - d], pick = (a) => a[floor(r() * a.length)], S = () => s0 + 16 * r(), board = (A, B, w, tint, o) => { const q = L.limb('sawn', A, B, w, r, { tint, thin: 60, ...o }); q[10] = 0.24; return q; };      // board: a round stem pressed flat
  for (const [s, d, l, q, a, planks] of SEATS) if (s >= s0 && s < s0 + 16 && d * e > 0) {
    const x = cos(a), y = sin(a), ends = (t, v, up, l1 = l) => [-l1, l1].map((u) => [L.o[0] + s + t + u * x - v * y, H(s, d) + up + (H(s + u * x, d + u * y) - H(s, d)) * 0.6, L.o[1] - (d + u * y + v * x)]); if (!planks) { const [A, B] = ends(0, 0, -0.07); L.limb('sawn', A, B, q, r, { tint: FELLED, thin: 90 }); continue; }
    for (let n = 0; n < 3; n++) for (let m = 0; m < 3; m++) { const [A, B] = ends(0.06 * (r() - 0.5), (m - 1) * 0.27 + 0.04 * (r() - 0.5), 0.04 + 0.105 * n, l * (0.9 + 0.2 * r())); board(A, B, 0.125, pick(CUT), { thin: 90 }); }
  }
  if (jam(s0 + 1) < 0.3 && jam(s0 + 8) < 0.3 && jam(s0 + 15) < 0.3) return;
  for (let n = 0; n < 11; n++) { const s = S(), a = r(), b = r(), c = r(), f = r(); if (jam(s) < 1.2) continue; const d = e * (foot(s, e) + 0.35 + 0.7 * a), l = 0.35 + 0.85 * b * b, turn = (c - 0.5) * 2.2, A = at(s, d, -0.05 + 0.02 * f), B = [A[0] + l * sin(turn), 0, A[2] + e * l * cos(turn)]; B[1] = max(H(B[0] - L.o[0], L.o[1] - B[2]) + 0.02 + 0.10 * f, A[1] - (0.15 + 0.35 * f) * l); L.limb('limb' + (1 + floor(5 * r())), A, B, 0.015 + 0.021 * r() ** 2, r, { tint: pick(ROOT), thin: 13 + 12 * r(), air: 1, brittle: true }); }      // out of the bank, towards the road and down
  for (let n = 0; n < 3; n++) { const s = S(), a = r(), b = r(), l = 1.2 + 2.0 * r(), q = 0.035 + 0.055 * r(); if (jam(s) < 1.2 || jam(s + l) < 1.2) continue; const t = 0.3 + 1.0 * a, y = (b - 0.5) * 0.5, u = s + l * cos(y); L.limb(r() < 0.6 ? 'log2' : 'limb4', at(s, e * (foot(s, e) + t), -0.6 * q), at(u, e * (foot(u, e) + t + l * sin(y)), -0.2 * q), q, r, { tint: pick(ROOT), thin: 60 + 30 * r() }); }
  if (r() > 0.45 || s0 > 1000) return; const s = S(), D = lines(s).filter((d) => d * e > 2.9); if (!D.length || jam(s) < 1.5) return; const c = pick(D) + (r() < 0.5 ? AXLE : -AXLE);
  if (r() < 0.55) for (let n = 0, m = 5 + floor(5 * r()); n < m; n++) { const x = s + 0.19 * n + 0.05 * r(), l = 0.45 + 0.25 * r(), a = 0.10 * (r() - 0.5), q = 0.026 + 0.016 * r(), y = max(H(x, c), min(H(x, c - 0.4), H(x, c + 0.4))) + 0.01, end = (u) => [L.o[0] + x + a * u, y, L.o[1] - (c + u)]; L.limb('sawn', end(-l), end(l), q, r, { tint: pick(ROOT), thin: 40 + 15 * r(), brittle: true }); }      // poles across it, side by side
  else { const l = 1.5 + 1.1 * r(), side = c > whose(D, c) ? AXLE : -AXLE, u = lines(s + l).reduce((m, d) => (abs(d + side - c) < abs(m - c) ? d + side : m), 99); board(at(s, c), at(s + l, abs(u - c) < 0.5 ? u : c), 0.105 + 0.03 * r(), pick(CUT)).brittle = true; }      // or a plank along it, to where the rut runs. None in the rain at the foot of the climb: wet wood shines white there
}
