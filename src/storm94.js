/* The snowstorm on the way up, April 1994. She starts in it, it stays with her as far as the last bend below the pass, and there it tears open within some ten seconds. It is the weather that is there anyway (weather.js, snowfall() in main.js): this file only says when it snows, how thick it is at which metre of the road, and when it is over.
 * By metres and not by seconds (docs/DESIGN.md, rule 8): how thick it is (WHITE), the gusts that take everything and the gaps that show how deep it is beside her (GUSTS, GAPS) have their places on the road, each once on a climb. It is so thick because the two red lamps of the Dutch are all there is to be seen (ned94.js), and they shine further through it than anything else (halo.js).
 * And the hour goes with the metres as far as the pass (DAWN): she sets off in the blue dark, and the sun stands behind the crest when she shoves the Dutch over it.
 * Whoever presses the button beside the hour has the weather to himself from then on, until the day begins anew.
 *   const storm = new Storm({ S, lie: LIE (jungle.js, how much lies on the land), call, chat, coats: () => the maps of what lies on the trucks (mud.js), hers first }); storm.begin(); storm.at(metre); storm.step(dt, metre, whether she drives, m/s); storm.thick, storm.blow, storm.fair      // read by snowfall() in main.js */
import { clamp, lerp, smooth, noise } from './world.js'; import { PASS } from './andes.js';
/** OPENS: the metre of the road from which on it tears open, on the last slope, while she shoves; for whoever comes fast up to EARLY metres sooner, so that he too sees it before he is at the top. TEARS: for how many seconds its rear edge draws over her. GUSTS: where one of them comes, and what your co-driver has to say to it; GAPS: where one sees the valley for a breath, and for how long, s. Each from a metre on, and only if she is there in time (ROOM). */
export const OPENS = 640, TEARS = 9, EARLY = 10; const ROOM = 14, GUSTS = [[126, 'Listen for the horn!'], [330, '']], GAPS = [[284, 'Do not look left.', 1.5], [500, 'Look down. That is us.', 2.4]];
/** How thick the air is: the haze is exp(-(d x)^2), so at 1.73 / d metres one part in twenty is left of what stands there. [metre, d]: at first 54 m, on the way behind the two lamps 26, counted from the eye, so that of the truck itself hardly anything is left at fifteen metres, and at the hairpin 64, for there one has to see both trucks. The two lamps themselves shine through a third of that (halo.js). SHUT: 13 m, in a gust; OPEN: 350, in a gap. */
const WHITE = [[78, 0.032], [100, 0.066], [244, 0.066], [256, 0.037], [292, 0.037], [306, 0.058], [426, 0.058], [440, 0.027], [464, 0.027], [476, 0.036], [700, 0.036]].map(([m, d]) => [m, Math.log(d)]), SHUT = Math.log(0.130), OPEN = Math.log(0.0048), rise = (t, a, b, c) => smooth(0, a, t) * smooth(a + b + c, a + b, t);      // rise: comes in a seconds, stays b, goes in c
/** The hour goes by the road as far as the pass, and not by the clock: the blue dark before the lamps, and on the last slope the sun over the crest. [metre, hour]. LATER: how late it is at least for whoever is set down behind the pass. */
const DAWN = [[14, 6.85], [246, 7.10], [440, 7.25], [600, 7.45], [655, 7.75], [700, 7.84]], LATER = [[700, 7.9], [1060, 8.6], [1675, 9.6], [2600, 11.0]], along = (L, u) => { let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++; const [a, b] = [L[i], L[i + 1]]; return lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); };
/** For the glow round tail lamps (halo.js), which needs no more than these two numbers: x: how much of the haze counts for them (1: all of it, as everywhere else), y: how much larger they look. In a gust they are gone as well: then there is nothing but a horn. */
export const RED = { value: { x: 1, y: 0 } };
export const dawn = (u) => along(DAWN, u), white = (u) => Math.exp(along(WHITE, u));
export class Storm {
  constructor(o) { Object.assign(this, o); this.calm(); this.loose = true; }
  /** Nobody has ordered any: the first page, and before the day begins. */
  calm() { this.black = 0; RED.value.x = 1; RED.value.y = 0; this.on = this.mine = this.over = this.still = false; this.t = 0; this.gust = this.gap = 99; this.long = 1.5; this.met = new Set(); this.thick = 0.0068; this.blow = this.fair = this.gustiness = 0; this.fresh = 0; }
  /** The first page: she stands below the pass, the storm has just gone, and nothing melts while somebody reads. */
  porch() { this.calm(); this.lie.x = 0.95; this.still = true; this.fair = 0.78; this.loose = true; }
  /** The day begins, behind a black screen: it has snowed all night, and it snows. */
  begin() { this.calm(); this.set(true); this.thick = white(14); this.strikes(14); }
  /** She is set down at metre u of the road, behind a black screen: there it is as it would be if she had come by the road. */
  at(u) { if (!this.mine) { this.calm(); if (u < OPENS - 10) this.set(true); else { this.set(false, u < PASS + 40 ? 0.9 : 0); this.fair = u < PASS + 40 ? 0.78 : 0; } this.thick = white(u); for (const [m] of [...GUSTS, ...GAPS]) if (m < u - 4) this.met.add(m); this.strikes(u); } }
  /** What the clock says there. From now on it goes with the metres, until she is over the pass or somebody sets it himself. */
  strikes(u) { const { S } = this; this.u = u; this.flow = S.flow; this.loose = u > PASS; S.hour = this.loose ? Math.max(S.hour, along(LATER, u)) : dawn(u); }
  set(snow, lies = 1) { const { S } = this; this.on = snow; this.over = !snow; S.pour = this.want = snow; if (snow) S.weather.set(1); else S.weather.clear(); this.lie.x = lies; this.fresh = snow ? 1.6 : 0; }
  /** Whether the hour is ours just now: main.js stops its clock meanwhile (holds, climb.js). */
  get holds() { return !this.loose; }
  /** The hour of this metre; never back, and never by a jump. Whoever pulls at the slider, stops the clock or chooses his own weather has it to himself. */
  hours(dt, u) { const { S } = this; if (this.loose) return; if (S.grab || this.mine || S.flow !== this.flow || u > PASS + 6) { this.loose = true; return; } this.u = Math.max(this.u, u); S.hour += clamp(dawn(this.u) - S.hour, 0, 0.07 * dt); }
  step(dt, u, drives, v = 0) {
    const { S } = this; if (this.want !== undefined && S.pour !== this.want && !this.mine) { this.mine = true; this.on = false; this.thick = 0.0068; this.gustiness = 0; } this.hours(dt, u); if (this.mine) { RED.value.x = 1; RED.value.y = 0; this.blow = clamp((S.day?.snow || 0) * 0.5, 0, 1); return; }
    if (this.fresh > 0 && this.t > 0.1) { for (const c of this.coats()) if (c?.S) { c.sI[11] += this.fresh; c.live = true; } this.fresh = 0; }      // what has come down on her while she stood there all night, and on those that wait up at the pass
    this.t += dt; this.gust += dt; this.gap += dt; if (this.on && drives) {
      for (const [m, text] of GUSTS) if (u > m && u < m + ROOM && !this.met.has(m)) { this.met.add(m); this.gust = 0; if (text) this.call(text, 2.4); }
      for (const [m, text, long] of GAPS) if (u > m && u < m + ROOM && !this.met.has(m)) { this.met.add(m); this.gap = 0; this.long = long; if (text) this.call(text, 2.8); }
      if (u > OPENS - EARLY * smooth(7.5, 11, v)) { this.on = false; this.over = true; S.pour = this.want = false; S.weather.course(15, TEARS); this.chat('There.', 3, 9); }
    }
    const g = this.gustiness = rise(this.gust, 0.7, 1.5, 1.4), k = rise(this.gap, 1.3, this.long, 1.8), n = 0.09 * noise(this.t * 0.31, 3.1) + 0.06 * noise(this.t * 0.9, 8.3), to = lerp(lerp(along(WHITE, u) + n, OPEN, k), SHUT, g), e = 2.2 * dt; this.thick = Math.exp(Math.log(this.thick) + clamp(to - Math.log(this.thick), -e, e)); const snow = S.day?.snow || 0, thick = this.on || this.over ? smooth(0.010, 0.022, this.thick) * Math.min(1, snow * 1.2) : 0; RED.value.x = lerp(1, lerp(0.09, 0.75, g), thick); RED.value.y = 1.6 * thick; this.blow = clamp(snow * (0.62 + n + 0.4 * g), 0, 1); this.fair = this.on ? 0.78 : Math.max(0, this.fair - dt / 260);      // e: no more than so much thicker or thinner in a picture, also at 40 km/h. fair: how much of the heaps of cloud it has swept away with it: behind it the sky is empty for a while
  }
  /** What the hour before sunrise makes of the storm: blue and dark, and one sees the lamps. D: the day as snowfall() in main.js has just worked it out, for this picture only. veil, cloud: as white overhead as before her (a ninth more than all of the sky takes the last of the twilight away too), or the far mountains would stand in it as shapes of haze. The colours: by eye, after films of snow at dawn (ASSUMED). */
  light(D) { this.daylight(D); const b = this.black; if (b > 0) { D.d = Math.max(D.d, 0.5 * b * b); D.fog = D.fog.map((v) => lerp(v, 0.012, b)); D.sky = D.sky.map((v) => v * (1 - 0.97 * b)); D.A *= 1 - 0.8 * b; } }      // black: 0 to 1, how much of the diesel cloud of the Dutch is round whoever sits in the cab (ned94.js)
  daylight(D) { const k = this.mine ? 0 : smooth(2.5, -4, D.high) * Math.min(1, 1.2 * (D.cloud || 0)); if (!this.mine) { const w = smooth(0.012, 0.024, D.d); D.veil *= 1 + 0.45 * w; if (D.cloud > 0.98) D.cloud += 0.111 * w; } if (!(k > 0)) return; D.A *= lerp(1, 0.52, k); D.sky = D.sky.map((v, i) => lerp(v, [0.50, 0.66, 1.03][i], 0.85 * k)); D.fog = D.fog.map((v, i) => v * lerp(1, [0.305, 0.425, 0.665][i], k)); }
  /** What has fallen goes faster once she is over the pass: on that side the sun has been at it since it rose. By how much each second. */
  melts(u) { return this.over && !this.mine ? 0.020 * smooth(PASS + 30, PASS + 110, u) : 0; }
}
