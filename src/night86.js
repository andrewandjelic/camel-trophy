/* The night at the Mitchell, 1986. Everybody has been ferried over by sundown, and they camp on the far beach, close to the water. One fire, thirty trucks, gin. In the morning the river has come up, and they stand in it. The owner told it like that, and that is how it goes:
 *   the raft     the day runs out while she is ferried over: she lands in the last light (ROWS, sinks()). Whoever has stopped the clock keeps his hour.
 *   the camp     is there when the raft comes near (places/bivouac.js). Your co-driver says that it is enough for today, and she is parked with the others: wherever on that beach she stands still for a moment (MEANT), and whoever drives past all of it up to the yellow flags has her parked.
 *   the evening  some seconds of film round the fire, with what is said there. Any key ends it. It comes once: whoever tries the trial again wakes up at once.
 *   the morning  the river stands half a metre higher (floods() in gulf.js), she sits in the silt to her axles, as dirty as the others, half of the camp is afloat, and he stands beside his tent with dry feet. Then the trial begins (SAND in spare.js, wakes()).
 * All of it is ASSUMED but for the trucks in the river, and that there was no tree. */
import { clamp, lerp, smooth } from './world.js'; import { LANDS, bank } from './gulf.js'; import { SAND, SPOT } from './spare.js';
const { abs, hypot, max, min, atan2 } = Math;
/** The hour while she waits for the raft and is on it: [metre s, hour]. Only forwards, as in DAYS (tour86.js). EVE: from when to when it goes in the film; DAWN: when he wakes up. RACE: hours a second at most. He comes to the river before noon, and at the flags three hours went by in two seconds. LATE: whoever has walked about the camp until it was dark does not see the sun go down once more; no later than this it begins. DUSTY: so much dust that day leaves on her, as much as lies on the others: the black creek has washed her, and she came to thirty dusty trucks as if out of the shop. */
const ROWS = [[452, 14.2], [474, 15.2], [506, 16.4], [522, 16.9], [560, 17.75], [579, 18.05]], EVE = [18.30, 19.25], DAWN = 6.95, RACE = 0.16, LATE = 19.2, DUSTY = 0.62;
const MEANT = [1.1, 6], LONG = 10.5, SURE = 0.8, DUG = 2.6;      // s she has to stand with nobody on the pedals, in the gap that is left for her and anywhere else on that beach, where he may still be reading what to do; s the film goes on; s in which no key counts, for whoever still holds down the one that has brought her here; s her wheels spin on the spot until they leave her there
/** What is said round the fire: [from which second, who, what]. */
const SAID = [[0.7, '', 'The far bank of the Mitchell, March 1986. Everybody is over.'], [3.9, 'Somebody at the fire', 'One more gin? The river isn\u2019t going anywhere.'], [7.4, 'Your co-driver', 'Go on, then. A small one.']];
const mk = (t, c, to, text) => { const e = document.createElement(t); if (c) e.className = c; if (text !== undefined) e.textContent = text; to?.append(e); return e; };
export class Night {
  /** tour: Tour in tour86.js, with what main.js has given it: black (cut), tidy, put, camp: () => the camp. */
  constructor(tour) { this.tour = tour; this.on = false; this.seen = false; this.page(); this.reset(); }
  reset() { this.close(); this.stood = this.spun = 0; this.why = ''; this.last = undefined; this.byHand = this.asleep = false; this.tour.camp?.()?.shows('day'); }
  /** Whether she has landed and the evening has not come yet. */
  get eve() { const { S, truck: T, run, due } = this.tour, s = T.p[0]; return !this.on && !run && !due && !('sand' in S.score) && !S.helm && bank(s, -T.p[2]) === 1 && s < 640; }
  /** Whether the others have made their camp over there already. One sees it from the near bank on, tents and smoke, and that is where one is going: it used to be there only once the raft trial was over, and three tents stood up out of the sand before his bonnet. */
  get sees() { const { S, truck: T, run } = this.tour, s = T.p[0]; return !this.on && s > 446 && s < 640 && !('sand' in S.score) && run?.q !== SAND && !this.tour.world.flood; }
  /** Once a picture while one plays: the hour over the river, and whether she has been parked. */
  update(dt) {
    const { tour } = this, { S, truck: T } = tour, s = T.p[0]; this.sinks(s, dt); if (S.mode === 'drive') this.asleep = false; if (this.sees) tour.camp?.()?.shows('eve', true); if (!this.eve) { this.stood = this.spun = 0; return; } const F = tour.crossing.ferry, off = !(F.wheels > 0) && s > LANDS[1].s + 1.5, sits = S.mode === 'drive';      // sits: whoever has got out to look at the camp is not sent to bed while he stands before a tent (actions())
    if (off && !S.said.has('enough')) { S.said.add('enough'); tour.say(T.track ? 'Over! That is enough for today. Park her with the others, close to the water.' : 'That is enough for today. Park her with the others, close to the water.', 6); }
    this.stood = off && sits && T.up > 0.7 && hypot(T.v[0], T.v[2]) < 0.25 && !(T.input.throttle > 0.05) && !S.job && !S.own && !T.lineSet && abs(T.p[2]) < 45 && s < 626 ? this.stood + dt : 0; if (this.stood > MEANT[this.lane(s, -T.p[2]) ? 0 : 1]) { this.why = ''; tour.begin(SAND); return; }
    this.spun = off && sits && T.wheelSlip > 1.2 && hypot(T.v[0], T.v[2]) < 0.5 ? this.spun + dt : max(0, this.spun - dt); if (this.spun > DUG) { this.why = 'She has dug herself in. That will do for tonight.'; tour.begin(SAND); }      // on hard tyres nobody gets further than a metre here. After such a day that is no task, it is a place to sleep
  }
  /** The day goes by while she is ferried over: thirty trucks, one after the other. Whoever moves the slider meanwhile has his own hour from then on (byHand). */
  sinks(s, dt) { const { S } = this.tour; if (!(S.task?.stage.id === 'raft' || S.helm)) { this.last = undefined; return; } if (abs(S.hour - (this.last ?? S.hour)) > 0.2) this.byHand = true; this.last = S.hour; if (!S.flow || S.grab || this.byHand || S.hour < 5 || s < ROWS[0][0] || s > ROWS.at(-1)[0] + 6 || 'sand' in S.score) return; let i = 1; while (i < ROWS.length - 1 && s > ROWS[i][0]) i++; const [a, b] = [ROWS[i - 1], ROWS[i]], h = lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); if (h > S.hour) { const T = this.tour.truck, was = S.hour; this.last = S.hour = min(h, S.hour + min(RACE * dt, (h - S.hour + 0.15) * (1 - Math.exp(-0.9 * dt)))); T.dust = max(T.dust || 0, min(DUSTY, (T.dust || 0) + 0.10 * (S.hour - was))); } }      // it follows softly, and never faster than RACE: nobody sees the sun jump
  /** On foot nobody is hurried: he walks round the camp for as long as he likes. Whoever sits down at the fire stays there for the evening, wherever she stands. */
  get fire() { const { S, foot: f } = this.tour, q = this.tour.camp?.()?.hearth; return q && S.mode === 'foot' && this.eve ? hypot(f.x - q.s, f.z + q.d) : -1; }
  actions() { const m = this.fire; return m < 0 || m > 3.4 || this.tour.S.carry || this.tour.S.job || this.tour.S.own ? [] : [['E', 'Sit down with them', () => { this.why = ''; this.tour.begin(SAND); }]]; }
  tip() { const m = this.fire; return m < 0 ? '' : `${this.tour.camp().hearth.out ? 'They are setting the chairs up again' : 'They keep a chair for you at the fire'}, ${Math.round(m)} m`; }
  /** Top right, and where the arrow leads, as long as she is not parked. */
  title() { return this.eve ? 'Park her with the others' : ''; }
  aim() { return this.eve ? { s: SPOT.s + 7, d: SPOT.d } : null; }
  /** Whether that is in the strip that is left free for her, between the raft and the camp, from the water some lengths up. From the raft she cannot turn into the row itself: it is five metres to the side. */
  lane(s, d) { return s > SPOT.s - 2.4 && s < SPOT.s + 13 && abs(d - SPOT.d) < 3.6; }
  /** Where she stands in the morning: at the water, in the line and at the angle in which he has parked her, if her nose looks up the beach; or else where your co-driver has put her. */
  berth() { const T = this.tour.truck, s = T.p[0], d = -T.p[2], yaw = atan2(-T.R[8], T.R[2]); return bank(s, d) && this.lane(s, d) && abs(d - SPOT.d) < 2.6 && abs(yaw) < 0.35 ? { s: clamp(s, SPOT.s - 1.4, SPOT.s + 1.0), d, yaw } : { ...SPOT }; }
  /** The trial has begun: black, and then the evening, or at once the morning for somebody who knows the evening. */
  open(r) {
    const { tour } = this, { S, truck: T } = tour, p = this.berth(); this.p = p; this.r = r; this.kept = S.flow && !this.byHand ? null : S.hour; if (this.seen) return this.sleep('Some hours later.');
    tour.black(() => { tour.tidy(); S.trace = []; tour.world.floods(false); tour.dust().clear(); tour.put({ ...p }); T.stalled = true; T.rpm = 0; S.saidStall = 1; S.lights = 0; this.asleep = true; tour.grubby?.(); tour.settles?.(); this.show(); }, this.why, 'evening');
  }
  /** The film. */
  show() {
    const { S, camp } = this.tour; this.on = true; this.t = 0; this.line = -1; S.hour = this.from = S.flow && !this.byHand ? clamp(S.hour, EVE[0], LATE) : EVE[0]; S.weather.clear(); S.pour = false; document.exitPointerLock?.(); document.getElementById('hud').hidden = true; this.box.hidden = false; this.text.textContent = this.who.textContent = ''; camp?.()?.shows('night'); }
  step(dt) {
    if (!this.on) return; const { S } = this.tour; if (S.mode !== 'evening') return; this.t += dt; S.hour = lerp(this.from, max(EVE[1], this.from + 0.4), smooth(0, LONG, this.t)); const i = SAID.findLastIndex(([t]) => this.t > t); if (i !== this.line) { this.line = i; const [, who, what] = SAID[i]; this.who.textContent = who; this.text.textContent = what; this.box.classList.remove('go'); void this.box.offsetWidth; this.box.classList.add('go'); } if (this.t > LONG) this.leave();
  }
  leave() { if (!this.on || this.t < SURE || this.gone) return; this.gone = true; this.seen = true; this.sleep('Some hours later.'); }
  /** Black, and it is morning. */
  sleep(text) {
    const { tour, r, p } = this, { S, truck: T, foot: f, world: W } = tour; tour.black(() => {
      this.close(); tour.tidy(); S.trace = []; tour.spare.reset(); W.floods(true); tour.dust().clear(); tour.crossing.reset(1); if (!T.track) { T.let = 1; T.low = T.lock = true; } tour.put({ ...p }); T.stalled = false; T.rpm = 760; S.lights = 0; this.asleep = true; tour.grubby?.(); S.hour = this.kept ?? DAWN; tour.camp?.()?.shows('morning');
      const b = tour.camp?.()?.bed || { s: p.s + 15, d: p.d + 7 }; f.x = b.s; f.z = -b.d; f.y = W.height(f.x, f.z); f.yaw = atan2(T.p[0] - f.x, T.p[2] - f.z); f.pitch = -0.05; SAND.wakes(tour, r, p); tour.look.x = tour.look.y = 0; S.sayT = 0; tour.say('The river has come up in the night. That is what we get for having gin late.', 6.5, true); S.said.delete('b' + SAND.id); tour.card(SAND);
    }, text, T.track ? 'drive' : 'foot');
  }
  close() { if (!this.box) return; this.on = this.gone = false; this.box.hidden = true; if (this.tour.S.mode !== 'menu' && this.tour.S.mode !== 'load') document.getElementById('hud').hidden = false; }
  /** Where the eye is during the film (camera() in main.js). Returns how wide the lens is, degrees. */
  film(cam) { return this.tour.camp?.()?.view(cam, this.t) || 0; }
  page() {
    const css = document.createElement('style'); css.textContent = `#eve86 { position: fixed; inset: auto 0 0 0; padding: 0 1.5rem clamp(2rem, 9vh, 5.5rem); display: grid; justify-items: center; gap: .3rem; text-align: center; pointer-events: none; text-shadow: 0 1px 3px rgb(0 0 0 / .9), 0 0 18px rgb(0 0 0 / .6); } #eve86[hidden] { display: none; } #eve86 b { font: 600 .95rem/1.2 var(--text); color: var(--sand); } #eve86 b:empty { display: none; } #eve86 p { margin: 0; max-width: 44rem; font: 600 1.5rem/1.35 var(--text); color: #f4e9d2; } #eve86.go b, #eve86.go p { animation: eve86 .5s ease-out; } @keyframes eve86 { from { opacity: 0; } to { opacity: 1; } } #eve86 small { position: absolute; right: 1.6rem; bottom: 1.3rem; font: 500 .9rem/1 var(--text); color: #f4e9d2; opacity: .55; }`; document.head.append(css);
    const e = this.box = mk('div', ''); e.id = 'eve86'; e.hidden = true; e.setAttribute('role', 'status'); document.getElementById('fade').before(e); this.who = mk('b', '', e, ''); this.text = mk('p', '', e, ''); mk('small', '', e, 'Any key: the next morning');
    addEventListener('keydown', (k) => { if (!this.on || k.repeat || k.metaKey || k.ctrlKey || k.altKey || this.tour.S.mode !== 'evening' || k.code === 'Backquote') return; k.preventDefault(); this.leave(); }, true); addEventListener('pointerdown', () => { if (this.on && this.tour.S.mode === 'evening') this.leave(); });
  }
}
