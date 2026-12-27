/* The snowstorm on the way up, April 1994. She starts in it, it stays with her as far as the last bend below the pass, and there it tears open within some ten seconds. It is the weather that is there anyway (weather.js, snowfall() in main.js): this file only says when it snows, how thick it is at which metre of the road, and when it is over.
 * By metres and not by seconds (docs/DESIGN.md, rule 8): the gusts that take everything and the gaps that show how deep it is beside her have their places on the road (GUSTS, GAPS), each once on a climb, and none of them where somebody has to look for a flag or a wheel's width of ground.
 * Whoever presses the button beside the hour has the weather to himself from then on, until the day begins anew.
 *   const storm = new Storm({ S, lie: LIE (jungle.js, how much lies on the land), call, chat, coats: () => the maps of what lies on the trucks (mud.js), hers first }); storm.begin(); storm.at(metre); storm.step(dt, metre, whether she drives, m/s); storm.thick, storm.blow, storm.fair      // read by snowfall() in main.js */
import { clamp, lerp, smooth, noise } from './world.js'; import { PASS } from './andes.js';
/** OPENS: the metre of the road from which on it tears open, over the ice and in the last bend; for whoever comes fast up to EARLY metres sooner, so that he too sees it before he is at the top. TEARS: for how many seconds its rear edge draws over her. GUSTS: where one of them comes, and what your co-driver has to say to it; GAPS: where one sees the valley for a breath. Each from a metre on, and only if she is there in time (ROOM). */
export const OPENS = 622, TEARS = 9, EARLY = 22; const ROOM = 14, GUSTS = [[126, 'Keep between the stakes!'], [289, ''], [506, '']], GAPS = [196, 397, 480];
/** How thick the air is: the haze is exp(-(d x)^2), so at 1.73 / d metres one part in twenty is left of what stands there. From 110 to 75 metres, now more and now less; 20 in a gust, 350 in a gap. */
const FAR = Math.log(0.0157), NEAR = Math.log(0.0230), SHUT = Math.log(0.085), OPEN = Math.log(0.0048), rise = (t, a, b, c) => smooth(0, a, t) * smooth(a + b + c, a + b, t);      // rise: comes in a seconds, stays b, goes in c
export class Storm {
  constructor(o) { Object.assign(this, o); this.calm(); }
  /** Nobody has ordered any: the first page, and before the day begins. */
  calm() { this.on = this.mine = this.over = this.still = false; this.t = 0; this.gust = this.gap = 99; this.met = new Set(); this.thick = 0.0068; this.blow = this.fair = 0; this.fresh = 0; }
  /** The first page: she stands below the pass, the storm has just gone, and nothing melts while somebody reads. */
  porch() { this.calm(); this.lie.x = 0.95; this.still = true; this.fair = 0.78; }
  /** The day begins, behind a black screen: it has snowed all night, and it snows. */
  begin() { this.calm(); this.set(true); }
  /** She is set down at metre u of the road, behind a black screen: there it is as it would be if she had come by the road. */
  at(u) { if (this.mine) return; this.calm(); if (u < OPENS - 10) this.set(true); else { this.set(false, u < PASS + 40 ? 0.9 : 0); this.fair = u < PASS + 40 ? 0.78 : 0; } for (const [m] of GUSTS) if (m < u - 4) this.met.add(m); for (const m of GAPS) if (m < u - 4) this.met.add(m); }
  set(snow, lies = 1) { const { S } = this; this.on = snow; this.over = !snow; S.pour = this.want = snow; if (snow) S.weather.set(1); else S.weather.clear(); this.lie.x = lies; this.fresh = snow ? 1.6 : 0; }
  step(dt, u, drives, v = 0) {
    const { S } = this; if (this.want !== undefined && S.pour !== this.want && !this.mine) { this.mine = true; this.on = false; this.thick = 0.0068; } if (this.mine) { this.blow = clamp((S.day?.snow || 0) * 0.5, 0, 1); return; }
    if (this.fresh > 0 && this.t > 0.1) { for (const c of this.coats()) if (c?.S) { c.sI[11] += this.fresh; c.live = true; } this.fresh = 0; }      // what has come down on her while she stood there all night, and on those that wait up at the pass
    this.t += dt; this.gust += dt; this.gap += dt; if (this.on && drives) {
      for (const [m, text] of GUSTS) if (u > m && u < m + ROOM && !this.met.has(m)) { this.met.add(m); this.gust = 0; if (text) this.call(text, 2.4); }
      for (const m of GAPS) if (u > m && u < m + ROOM && !this.met.has(m)) { this.met.add(m); this.gap = 0; }
      if (u > OPENS - EARLY * smooth(7.5, 11, v) && u < PASS + 40) { this.on = false; this.over = true; this.gust = 0; S.pour = this.want = false; S.weather.course(15, TEARS); this.chat('It is breaking up. Look at that!', 3.5); }
    }
    const g = this.gustiness = rise(this.gust, 0.7, 1.5, 1.4), k = rise(this.gap, 1.3, 1.5, 1.8), n = clamp(0.5 + 0.9 * noise(this.t * 0.13, 3.1) + 0.35 * noise(this.t * 0.47, 8.3), 0, 1); this.thick = Math.exp(lerp(lerp(lerp(FAR, NEAR, n), OPEN, k), SHUT, g)); const snow = S.day?.snow || 0; this.blow = clamp(snow * (0.55 + 0.25 * n + 0.4 * g), 0, 1); this.fair = this.on ? 0.78 : Math.max(0, this.fair - dt / 260);      // fair: how much of the heaps of cloud it has swept away with it: behind it the sky is empty for a while
  }
  /** What has fallen goes faster once she is over the pass: on that side the sun has been at it since it rose. By how much each second. */
  melts(u) { return this.over && !this.mine ? 0.020 * smooth(PASS + 30, PASS + 110, u) : 0; }
}
