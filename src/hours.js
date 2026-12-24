/* The day and the night of the free roam, by the clock. On the trail the hour belongs to a place along the route (DAY in main.js); here it runs by itself, once round in about four minutes, or stands still where the slider was put.
 * hourAt(h) gives the same kind of record as dayAt(s) does: el, az: height and compass bearing of the light. I, sun: its strength and colour. A, sky: the light from the whole sky. fog, d, haze: the air. Besides: disc, what the sun or the moon looks like, stars, and shade, how dark the shadows are. */
const RAD = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** The sky and the air, hour by hour. Mist in the morning, clear at noon, a red evening, and a night with a moon that one can still drive in (its light is ASSUMED: a real one would be ten times darker). */
const AIR = [
  { h: 0, A: 0.10, sky: [0.40, 0.52, 0.86], fog: [0.014, 0.020, 0.036], d: 0.0075, haze: 0.55, wet: 0.42, ev: 1.7 },
  { h: 4.7, A: 0.10, sky: [0.40, 0.52, 0.86], fog: [0.015, 0.021, 0.037], d: 0.0105, haze: 0.8, wet: 0.48, ev: 1.7 },
  { h: 5.4, A: 0.17, sky: [0.52, 0.54, 0.76], fog: [0.055, 0.056, 0.082], d: 0.0135, haze: 0.95, wet: 0.5, ev: 1.66 },
  { h: 6.0, A: 0.30, sky: [0.84, 0.66, 0.62], fog: [0.22, 0.150, 0.125], d: 0.0145, haze: 1, wet: 0.5, ev: 1.6 },
  { h: 6.7, A: 0.42, sky: [0.94, 0.80, 0.68], fog: [0.40, 0.285, 0.185], d: 0.0130, haze: 0.9, wet: 0.47, ev: 1.46 },
  { h: 8.0, A: 0.52, sky: [0.90, 0.91, 0.92], fog: [0.27, 0.26, 0.21], d: 0.0080, haze: 0.62, wet: 0.40, ev: 1.3 },
  { h: 10.7, A: 0.56, sky: [0.86, 0.95, 1.04], fog: [0.175, 0.21, 0.2], d: 0.0042, haze: 0.4, wet: 0.34, ev: 1.16 },
  { h: 14.5, A: 0.57, sky: [0.86, 0.95, 1.04], fog: [0.18, 0.215, 0.205], d: 0.0042, haze: 0.4, wet: 0.32, ev: 1.15 },
  { h: 16.4, A: 0.52, sky: [0.91, 0.91, 0.90], fog: [0.235, 0.23, 0.19], d: 0.0054, haze: 0.5, wet: 0.32, ev: 1.24 },
  { h: 17.5, A: 0.40, sky: [0.94, 0.77, 0.64], fog: [0.40, 0.250, 0.145], d: 0.0080, haze: 0.75, wet: 0.33, ev: 1.44 },
  { h: 18.1, A: 0.28, sky: [0.78, 0.63, 0.62], fog: [0.190, 0.135, 0.118], d: 0.0084, haze: 0.85, wet: 0.35, ev: 1.6 },
  { h: 18.8, A: 0.16, sky: [0.46, 0.52, 0.76], fog: [0.044, 0.048, 0.070], d: 0.0084, haze: 0.75, wet: 0.37, ev: 1.68 },
  { h: 19.6, A: 0.10, sky: [0.40, 0.52, 0.86], fog: [0.014, 0.020, 0.036], d: 0.0078, haze: 0.6, wet: 0.38, ev: 1.7 },
];
/** What the sun gives at each height above the horizon, in degrees: low down its way through the damp air is long, and only the red comes through. */
const SUN = [[-1, 0, [1, 0.28, 0.08]], [2, 2.0, [1, 0.42, 0.16]], [7, 7.0, [1, 0.60, 0.32]], [15, 11.0, [1, 0.78, 0.55]], [30, 13.6, [1, 0.90, 0.75]], [60, 14.4, [1, 0.95, 0.86]]];
const row = (T, v, key) => { let i = 0; while (i < T.length - 2 && v > key(T[i + 1])) i++; return [T[i], T[i + 1], clamp((v - key(T[i])) / (key(T[i + 1]) - key(T[i])), 0, 1)]; }, mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t));
/** Where something stands that rises in the east at `up`, twelve hours later sets in the west, and passes `lean` degrees off the zenith (north is positive). */
const path = (h, up, lean) => { const t = (h - up) / 12 * Math.PI, e = Math.cos(t), s = Math.sin(t), y = s * Math.cos(lean * RAD), n = s * Math.sin(lean * RAD); return { el: Math.asin(clamp(y, -1, 1)) / RAD, az: Math.atan2(e, n) / RAD }; };
export function hourAt(h) {
  h = ((h % 24) + 24) % 24; const last = AIR.at(-1), [a, b, t] = h >= last.h ? [last, AIR[0], (h - last.h) / (24 - last.h)] : row(AIR, h, (q) => q.h), o = { s: 0, h, rain: 0, gust: 0.35 }; for (const k in a) if (k !== 'h') o[k] = mix(a[k], b[k], t);
  const sun = path(h, 6.1, 34), moon = path(h, 18.3, -40), day = sun.el > -1.2; o.el = Math.max(day ? sun.el : moon.el, 2.5); o.az = (day ? sun : moon).az; const [p, q, f] = row(SUN, sun.el, (v) => v[0]);      // never below 2.5 degrees: a shadow would reach from one end of the yard to the other
  if (day) { o.I = lerp(p[1], q[1], f); o.sun = mix(p[2], q[2], f); o.shade = smooth(0, 5, sun.el) * 0.96; } else { o.I = 1.15 * smooth(1, 14, moon.el); o.sun = [0.62, 0.78, 1]; o.shade = 0.85 * smooth(1, 14, moon.el); }
  o.disc = day ? mix([2.2, 0.55, 0.16], [7, 6, 4.6], smooth(0, 16, sun.el)).map((v) => v * smooth(-1.2, 1.5, sun.el)) : [0.62, 0.68, 0.74].map((v) => v * smooth(0, 8, moon.el)); o.moon = day ? 0 : 1; o.stars = smooth(-5, -12, sun.el); o.dark = sun.el < 7 ? 1 : 0;
  { const k = smooth(-9, -1, sun.el) * smooth(16, 3, sun.el); o.dusk = { az: sun.az, red: mix([0.16, 0.05, 0.06], [0.95, 0.42, 0.13], smooth(-7, 3, sun.el)).map((v) => v * k) }; }      // where the sun has gone down, or will come up
  return o;
}
/** How many hours go by in a second: a whole day in four minutes, and of those a good minute and a quarter are night. */
export const PACE = (h) => (h > 5.6 && h < 18.6 ? 13 / 163 : 11 / 77);
export const clockOf = (h) => { const m = Math.floor((((h % 24) + 24) % 24) * 60 + 1e-6); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
