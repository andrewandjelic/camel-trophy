/* Soft sand on the shore of Lake Tanganyika: the wind has blown it over the bend of the last lap that runs along the water, and over the last metres to the banner. It is no deeper than a hand is long, with firm ground under it, so nobody gets stuck there for good: on hard tyres she only wades through at the pace of a bicycle, with some air out of them she runs over it. Pure arithmetic; plan.js calls drifts() once the land is finished. */
import { noise } from '../noise.js'; import { clamp, lerp, smooth, DS, DD, ND, HALF } from '../world.js';
export const SHORE = { s: 1561, d: 31, deep: 0.09 };      // from where on it lies, how far to either side of the middle, and how deep it is loose, m
/** How much of it lies at a place, 0 to 1: a tongue with a ragged edge that thins out towards the land. */
export const drift = (s, d) => { if (s < SHORE.s - 6) return 0; const e = Math.min(s - SHORE.s + 3.0 * noise(d / 7, 21) + 1.1 * noise(d / 2.3, 5), SHORE.d - Math.abs(d) + 2.5 * noise(s / 5, 13)); return smooth(-1.2, 2.6, e); };
export function drifts(W) {
  for (let i = Math.round((SHORE.s - 6) / DS); i < Math.min(W.ns, Math.round(1579 / DS)); i++) for (let j = Math.round((HALF - SHORE.d - 5) / DD); j <= (HALF + SHORE.d + 5) / DD; j++) {
    const k = i * ND + j, s = i * DS, d = j * DD - HALF, t = drift(s, d) * smooth(1579, 1575, s); if (t <= 0) continue; const u = (s * 0.8 + d * 0.6 + 1.4 * noise(s / 5, d / 5)) / 3.1, v = u - Math.floor(u);
    W.h[k] += t * (0.035 + 0.05 * (v < 0.72 ? smooth(0, 0.72, v) : 1 - smooth(0.72, 1, v)) + 0.02 * noise(s / 1.3, d / 1.3)); W.soft[k] = lerp(W.soft[k], SHORE.deep * (1 + 0.15 * noise(s / 3, d / 3)), t); W.sand[k] = Math.max(W.sand[k], 255 * clamp(1.15 * t, 0, 1)); W.grass[k] *= 1 - 0.9 * t; W.road[k] *= 1 - 0.7 * t; W.line[k] *= 1 - 0.5 * t;
  }
}
