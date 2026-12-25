/* The day and the night of the free roam, by the clock. On the trail the hour belongs to a place along the route (DAY in main.js); here it runs by itself, once round in about four minutes, or stands still where the slider was put.
 * hourAt(h) gives the same kind of record as dayAt(s) does: el, az: height and compass bearing of the light. I, sun: its strength and colour. A, sky: the light from the whole sky. fog, d, haze: the air. Besides: disc, what the sun or the moon looks like, stars, and shade, how dark the shadows are. */
const RAD = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** The sky and the air, hour by hour. Mist in the morning, clear at noon, a red evening, and a night with a moon that one can still drive in (its light is ASSUMED: a real one would be ten times darker). */
const AIR = [
  { h: 0, A: 0.14, sky: [0.40, 0.52, 0.86], fog: [0.014, 0.020, 0.036], d: 0.0075, haze: 0.55, wet: 0.42, ev: 1.7 },
  { h: 4.7, A: 0.14, sky: [0.40, 0.52, 0.86], fog: [0.015, 0.021, 0.037], d: 0.0105, haze: 0.8, wet: 0.48, ev: 1.7 },
  { h: 5.4, A: 0.19, sky: [0.52, 0.54, 0.76], fog: [0.055, 0.056, 0.082], d: 0.0135, haze: 0.95, wet: 0.5, ev: 1.66 },
  { h: 6.0, A: 0.29, sky: [0.70, 0.68, 0.82], fog: [0.165, 0.135, 0.140], d: 0.0105, haze: 0.85, wet: 0.5, ev: 1.6 },
  { h: 6.45, A: 0.34, sky: [0.74, 0.78, 0.95], fog: [0.250, 0.195, 0.160], d: 0.0084, haze: 0.68, wet: 0.48, ev: 1.52 },
  { h: 7.2, A: 0.41, sky: [0.79, 0.87, 1.00], fog: [0.255, 0.225, 0.180], d: 0.0068, haze: 0.54, wet: 0.45, ev: 1.38 },
  { h: 8.2, A: 0.50, sky: [0.86, 0.93, 1.00], fog: [0.225, 0.232, 0.200], d: 0.0058, haze: 0.48, wet: 0.40, ev: 1.24 },
  { h: 10.7, A: 0.56, sky: [0.86, 0.95, 1.04], fog: [0.175, 0.21, 0.2], d: 0.0042, haze: 0.4, wet: 0.34, ev: 1.07 },
  { h: 14.5, A: 0.57, sky: [0.86, 0.95, 1.04], fog: [0.18, 0.215, 0.205], d: 0.0042, haze: 0.4, wet: 0.32, ev: 1.06 },
  { h: 16.2, A: 0.52, sky: [0.86, 0.94, 1.03], fog: [0.200, 0.215, 0.195], d: 0.0046, haze: 0.42, wet: 0.32, ev: 1.18 },
  { h: 17.1, A: 0.42, sky: [0.80, 0.87, 1.00], fog: [0.245, 0.208, 0.160], d: 0.0052, haze: 0.48, wet: 0.32, ev: 1.36 },
  { h: 17.7, A: 0.34, sky: [0.75, 0.76, 0.92], fog: [0.240, 0.168, 0.120], d: 0.0062, haze: 0.62, wet: 0.33, ev: 1.52 },
  { h: 18.15, A: 0.26, sky: [0.62, 0.60, 0.80], fog: [0.145, 0.108, 0.110], d: 0.0072, haze: 0.74, wet: 0.35, ev: 1.62 },
  { h: 18.8, A: 0.19, sky: [0.46, 0.52, 0.76], fog: [0.044, 0.048, 0.070], d: 0.0084, haze: 0.75, wet: 0.37, ev: 1.68 },
  { h: 19.6, A: 0.14, sky: [0.40, 0.52, 0.86], fog: [0.014, 0.020, 0.036], d: 0.0078, haze: 0.6, wet: 0.38, ev: 1.7 },
];
/** What the sun gives at each height above the horizon, in degrees: low down its way through the damp air is long, and only the red comes through. */
const SUN = [[-1, 0, [1, 0.26, 0.07]], [1.5, 3.2, [1, 0.38, 0.13]], [5, 8.0, [1, 0.52, 0.22]], [10, 11.6, [1, 0.66, 0.36]], [18, 13.2, [1, 0.80, 0.56]], [32, 14.0, [1, 0.91, 0.76]], [60, 14.4, [1, 0.95, 0.86]]];
const row = (T, v, key) => { let i = 0; while (i < T.length - 2 && v > key(T[i + 1])) i++; return [T[i], T[i + 1], clamp((v - key(T[i])) / (key(T[i + 1]) - key(T[i])), 0, 1)]; }, mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t));
/** The same over the dry savannah of 1991: a high blue sky, air one can see through for ten kilometres, dust in it that turns gold and red when the sun is low. */
const WIND = [0.15, 0.10, 0.10, 0.14, 0.17, 0.22, 0.32, 0.58, 0.74, 0.58, 0.46, 0.40, 0.34, 0.27, 0.21];      // how the wind blows there in each row of the table: still before dawn, strongest in the heat (ASSUMED)
const DRY = AIR.map((q, i) => { const n = q.A < 0.2, low = smooth(9.5, 7, q.h) * smooth(5, 6, q.h) + smooth(15.5, 17.4, q.h) * smooth(19.4, 18.3, q.h); return { ...q, gust: WIND[i], d: q.d * (n ? 0.10 : lerp(0.050, 0.085, low)), haze: q.haze * lerp(0.35, 0.7, low), wet: 0, sky: mix(q.sky, n ? q.sky : [0.70, 0.88, 1.12], 0.6), fog: mix(q.fog.map((v) => v * (n ? 1 : 1.5)), n ? q.fog : [0.62, 0.42, 0.24].map((v) => v * (q.A + 0.1)), 0.45 * low) }; });
/** THE COMPASS OF 1991. In May 1991 they drove west, so there the map is turned: she drives away from the sunrise, and the sun goes down over the lake at the end of the road. 180: x, the way the road runs, points west. 0: it points east again, as it did before there was a road; nothing else has to be changed for that. */
export const COMPASS = 180;
/** Where something stands that rises in the east at `up`, twelve hours later sets in the west, and passes `lean` degrees off the zenith (north is positive). */
const path = (h, up, lean) => { const t = (h - up) / 12 * Math.PI, e = Math.cos(t), s = Math.sin(t), y = s * Math.cos(lean * RAD), n = s * Math.sin(lean * RAD); return { el: Math.asin(clamp(y, -1, 1)) / RAD, az: Math.atan2(e, n) / RAD }; };
export function hourAt(h, dry) {
  h = ((h % 24) + 24) % 24; const T = dry ? DRY : AIR, last = T.at(-1), [a, b, t] = h >= last.h ? [last, T[0], (h - last.h) / (24 - last.h)] : row(T, h, (q) => q.h), o = { s: 0, h, rain: 0, gust: 0.35 }; for (const k in a) if (k !== 'h') o[k] = mix(a[k], b[k], t);
  const sun = path(h, 6.1, 34), moon = path(h, 18.3, -40), day = sun.el > -1.2; if (dry) for (const q of [sun, moon]) q.az += COMPASS; o.high = sun.el; o.el = Math.max(day ? sun.el : moon.el, 2.5); o.az = (day ? sun : moon).az; const [p, q, f] = row(SUN, sun.el, (v) => v[0]);      // never below 2.5 degrees: a shadow would reach from one end of the yard to the other
  if (day) { o.I = lerp(p[1], q[1], f); o.sun = mix(p[2], q[2], f); o.shade = smooth(0, 5, sun.el) * 0.96; } else { o.I = 1.6 * smooth(1, 14, moon.el); o.sun = [0.62, 0.78, 1]; o.shade = 0.85 * smooth(1, 14, moon.el); } o.lean = day ? smooth(-1.2, 4, sun.el) : smooth(1, 14, moon.el);      // lean: how much the light from the sky comes from that side. Nothing while sun and moon take turns, or it would jump across the sky
  o.disc = day ? mix([2.2, 0.55, 0.16], [7, 6, 4.6], smooth(0, 16, sun.el)).map((v) => v * smooth(-1.2, 1.5, sun.el)) : [0.62, 0.68, 0.74].map((v) => v * smooth(0, 8, moon.el)); o.moon = day ? 0 : 1; o.stars = smooth(-5, -12, sun.el); o.dark = sun.el < 7 ? 1 : 0;
  { const k = smooth(-9, -1, sun.el) * smooth(16, 3, sun.el); o.dusk = { az: sun.az, red: mix([0.16, 0.05, 0.06], [0.95, 0.42, 0.13], smooth(-7, 3, sun.el)).map((v) => v * k) }; }      // where the sun has gone down, or will come up
  return o;
}
/** Rain over the free roam. k: 0 a clear sky, 1 a downpour under low clouds. damp: how wet the ground has become. The same record as on the trail at the river, only as bright as the hour allows. */
export function storm(D, k, damp) {
  if (k > 0) { const a = Math.min(1, D.A * 1.5 / 0.92); Object.assign(D, { rain: 0.95 * smooth(0.25, 1, k), I: D.I * (1 - 0.96 * smooth(0, 0.7, k)), sun: mix(D.sun, [0.9, 0.95, 1], k), A: lerp(D.A, D.A * 1.38, k), sky: mix(D.sky, [0.74, 0.80, 0.84], k), fog: mix(D.fog, [0.185 * a, 0.205 * a, 0.205 * a], k), d: lerp(D.d, 0.0150, k), haze: lerp(D.haze, 1, k), ev: lerp(D.ev, D.ev * 1.02, k), gust: lerp(D.gust, 1.3, k), shade: D.shade * (1 - k), stars: D.stars * (1 - k), disc: D.disc.map((v) => v * (1 - k) ** 2), dark: k > 0.5 ? 1 : D.dark }); D.dusk.red = D.dusk.red.map((v) => v * (1 - 0.92 * k)); }
  D.wet = lerp(D.wet, 1, damp); return D;
}
/** How many hours go by in a second: a whole day in four minutes. The golden hours after sunrise and before sunset go by slowly, three quarters of a minute each; the night is over in a good minute. */
export const PACE = (h) => { const gold = smooth(5.8, 6.1, h) * smooth(7.6, 7.3, h) + smooth(16.7, 17.0, h) * smooth(18.5, 18.2, h); return lerp(h > 5.8 && h < 18.4 ? 0.116 : 0.172, 0.033, gold); };
export const clockOf = (h) => { const m = Math.floor((((h % 24) + 24) % 24) * 60 + 1e-6); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
