/* Blind, 1986: between Laura and the Mitchell the grass stood higher than the bonnet, single stalks two and a half metres (docs/1986.md). The old road is in there somewhere. Whoever drives sees nothing but grass; the co-driver stands on the roof rack, sees where it has sunk in a little, and calls. Beside it lie trunks and holes (hide() in gulf.js).
 * "LISTEN TO MY CALLS!" The owner's words, and here it is meant. The small map is off, or one would drive by that, and the eye goes down behind her until the grass closes in front of it (LOW): from above the way is there to be seen ("very easy to see path through in 3rd person").
 * Before the flags one stops, and your co-driver climbs up (aloft.js); after the grass one stops once more. Nobody is up there who has not been seen climbing.
 * The calls: ahead() tries out, six times a second, what would become of her with each thing one can call, by somebody who needs WITS seconds to hear it and to move his hands. The best one is called, so "Straight!" comes while she is still turning, and earlier the faster she goes. test_calls.mjs drives by them, with quick ears and with slow ones, and without any. */
import { place, metre, ROADS } from './gulf.js'; import { clamp, lerp, smooth } from './world.js'; const { abs, hypot, round, max, min, sin, cos, tan, atan2, sign, PI } = Math, turn = (a) => a - 2 * PI * round(a / (2 * PI));
const WITS = 0.6, SEE = 2.8, ASK = 21, LOW = { level: -0.035, far: -1.2, tilt: 0.03, secs: 1.8 }, CLIMB = { yaw: 0.27, level: 0.12, far: -0.9, tilt: 0.06, secs: 1.4 };      // WITS, SEE: s: so long a call takes from the roof to the wheel, and so far ahead he looks. ASK: so many metres before the flags he asks for the stop. LOW: the eye a metre and a quarter over the ground, the horizon of the grass above her roof
/** What can be called, to the left, and what hands on keys make of it: how far the wheel goes, and for how long (s; 9: until something else is called). UP, BACK: how fast it goes there and back, of all the lock a second (drive() in main.js). */
const HANDS = [[0, 9], [1, 0.22], [0.75, 9], [1, 9]], UP = 1.5, BACK = 2.4;
/** What he sees from up there, once each, when there is nothing to call: [how far through the grass, 0 to 1, what]. */
const STORY = [[0.30, 'All grass. As far as I can see.'], [0.55, 'Good. I can see the river from up here.'], [0.86, 'There is the end of it. Straight on!']];
const TOUCH = ['A little *.', 'A touch more *.', 'A little *, again.', 'A hair *.'], QUIET = ['Straight on.', 'Good. Straight on.', 'Just like that.', 'Keep her like that.'], NAGS = ['STOP! From down here I see no more than you do. Let me up on the roof.', 'Stop! In here lie trunks and holes. I have to get up on that roof.', 'STOP! Nobody drives blind. I climb up, and I call.'], DOWN = ['Stop, please. I am coming down.', 'I am still up here! Stop, and I climb down.', 'HEY! Stop! I would like to have a seat again.'];
/** Who has a rack that carries somebody. */
const carries = (T) => !T.track && /^(90|110|disco)$/.test(T.S.kind);
const css = `#hud.calls #say { font-size: 1.7rem; padding: .3rem 1rem; }`, hud = (on) => { const h = document.getElementById('hud'), j = document.getElementById('helpJ'); if (!document.getElementById('callsize') && document.head?.append) { const e = document.createElement('style'); e.id = 'callsize'; e.textContent = css; document.head.append(e); } h?.classList.toggle('blind', on); h?.classList.toggle('calls', on); if (j?.lastChild) j.lastChild.textContent = on ? 'Say it again' : 'Co-driver out'; }, quick = (S) => S.said.has('aloft');
const ROOF = 'Stop at the flags. Your co-driver climbs on the roof and sees the road. You do not. Do what is called, at once. A knock on the left is left.', SEAT = 'The grass is higher than you are. Your co-driver leans out and sees the road. You do not. Do what is called, at once.';      // the second for whoever drives something without a rack
export const BLIND = {
  id: 'blind', n: 4, calls: true, name: 'Listen to my calls', at: 'the tall grass', par: 36, gate: 337, wide: 5, lift: 322, to: 446,
  brief: ROOF,
  points: (t) => clamp(60 + 40 * clamp((84 - t.t) / (84 - BLIND.par), 0, 1) - 12 * t.hits - 10 * (t.lost || 0), 10, 100),
  /** What he keeps in mind while he calls. He begins before the flags, for the road bends right behind them. */
  mind: () => ({ past: [[-9, 0]], clock: 0, now: 0, wait: 0, since: 9, still: 0, good: 0, think: 0, touch: 0, side: 0 }),
  begin(tour, r) { r.m = this.m ||= this.mind(); r.hit = r.out = 0; tour.S.task.hits = tour.S.task.lost = 0; hud(true); this.goal = ROADS.at(this.to); },
  reset(tour) { hud(false); this.m = null; this.asked = this.nags = 0; this.rest = 0; const c = tour?.crew?.(); if (c) c.scout = null; },
  /** Is somebody up there who sees the road? In a tank he sits in the hatch, and that is high enough; where there is no rack he leans out of his window. */
  up(tour) { const c = tour.crew(); return carries(tour.truck) ? c.roof === 1 && c.ready : !!tour.truck.track || c.seat === 1 || c.perch === 1; },
  /** With every picture, trial or not: up before it, down after it. */
  live(tour, dt) {
    const { S, truck: T } = tour, c = tour.crew(), s = T.p[0]; this.brief = carries(T) ? ROOF : SEAT; const run = tour.run?.q === this ? tour.run : null, u = tour.u ?? 0, before = this.from ??= ROADS.at(this.gate); if (S.mode !== 'drive' || !c || (s < this.gate - 60 && !c.roof) || (s > 700 && !c.roof)) return;
    const u1 = this.goal ??= ROADS.at(this.to), on = carries(T), v = abs(T.speed), up = c.roof === 1 && c.ready, busy = c.climbs, way = T.R[2] > 0.3, near = u > before - ASK && u < before + 0.5 && way && abs(-T.p[2] - place(u).d) < 6; this.rest = (this.rest || 0) - dt; this.stood = v < 0.3 ? (this.stood || 0) + dt : 0; if (!on || S.job || S.own || T.up < 0.8 || T.raft?.on > 0.3) return;
    const wants = near || (run && u < u1 - 4);
    if (wants && !up) {
      if (busy) { S.wish = CLIMB; if (v > 0.9 && this.rest < 0) { this.rest = 3; tour.call(c.roof > 0 ? 'Hold still! I am not up yet.' : 'Wait for me!', 2.4); } return; } if (run) S.wish = LOW;
      if (this.stood > 0.35) { this.stood = 0; this.nags = 0; this.rest = 2; tour.call(quick(S) ? 'Up I go. Wait for the knock.' : 'Stay like that. I am going up on the roof.', 3.2); c.goUp({ quick: quick(S) }); S.said.add('aloft'); this.talked = 0; return; }
      if (this.rest < 0) { if (run) { this.rest = 4.2; tour.call(NAGS[(this.nags = (this.nags || 0) + 1) % 3], 3.6); } else if (!this.asked) { this.asked = 1; this.rest = 5; tour.call(u > before - 9 ? 'Stop here! I am going up on the roof.' : 'Stop at the yellow flags. I am going up on the roof.', 4); } } return;
    }
    if (up && !run && near) { S.wish = { ...LOW, level: 0.05 }; if (!this.talked) { this.talked = 1; tour.call('Knock, knock. Off we go, and gently!', 3); } if (u > before - 9 && v > 0.3) { const q = tour.world.on(s, -T.p[2], 30); if (q) this.speaks(tour, this.m ||= this.mind(), dt, q.u, q.v); } }      // he has knocked, and she still stands before the flags
    if (run || !c.roof || (u < u1 + 1 && u > before - ASK - 6) || tour.crossing?.aboard) return;
    // after the grass, or somewhere else altogether: she stops, and he comes down the same way. Not on the raft: there is water all round it
    if (busy) { if (v < 3) S.wish = CLIMB; if (v > 0.9 && this.rest < 0) { this.rest = 3; tour.call('Hold still! I am not down yet.', 2.4); } return; } if (this.stood > 0.35) { this.stood = 0; this.nags = 0; c.getDown(S.said.has('down86')); tour.say(quick(S) && S.said.has('down86') ? 'One moment.' : 'One moment. Down is harder than up.', 3); S.said.add('down86'); return; }
    if (this.rest < 0) { const n = this.nags = (this.nags || 0) + 1; this.rest = n > 2 ? 9 : 5; tour.call(v > 9 ? 'Slower! Somebody is on your roof!' : DOWN[min(n - 1, 2)], 3.2); }
  },
  /** [J], your co-driver's key: what was that? */
  key(tour, code) { const r = tour.run; if (code !== 'KeyJ' || tour.S.mode !== 'drive' || !tour.crew().roof) return false; if (r?.q !== this || !this.up(tour)) { if (tour.u > this.goal && abs(tour.truck.speed) < 0.3 && !tour.crew().climbs) tour.crew().getDown(quick(tour.S)); return true; } r.m.wait = 0.8; const t = r.m.last || 'Straight on.'; tour.call(`I said: ${t[0] === t[0].toLowerCase() ? t : /^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1)}`, 2); if (r.m.now) this.raps(tour, r.m.now); return true; },
  offer(tour) { const { S } = tour, c = tour.crew(), run = tour.run?.q === this; if (!carries(tour.truck)) return null; if (c.climbs) return [['', c.jobs.length && c.coming ? 'Your co-driver is climbing down…' : 'Your co-driver is climbing on the roof…']]; if (!this.up(tour) && (run || (this.asked && tour.u > this.from - ASK && tour.u < this.from))) return [['S', 'Stop, and your co-driver climbs up']]; if (run && !(S.job || S.own) && abs(tour.truck.speed) > 0.4) return [['J', 'What was that?']]; return !run && c.roof === 1 && tour.u > this.goal ? [abs(tour.truck.speed) > 0.3 ? ['S', 'Stop, and your co-driver climbs down'] : ['J', 'Call your co-driver in']] : null; },
  raps(tour, n) { const c = tour.crew(); if (c.roof) c.raps(sign(n), [0.35, 0.45, 0.65, 0.9][abs(n)], [1, 1, 2, 3][abs(n)]); },
  /** What to call now: she as she is, and every call tried out for three seconds. past: what has been called so far, [when, what]: his hands are always WITS seconds behind it. Returns the best call, minus three to three. */
  ahead(T, past, now) {
    const L = T.S.wheelbase, v = max(T.speed, 1.2), most = lerp(T.S.steer, 0.17, smooth(3.5, 6.5, v)), D = 0.1, head = atan2(-T.R[8], T.R[2]), u0 = metre(T.p[0], -T.p[2]), last = past[past.length - 1], age = now - last[0]; let best = last[1], cost = 1e9;      // head: in the map, s to the right and d up
    const s0 = T.input?.steer || 0, of = (n, t) => { const [w, to] = HANDS[abs(n)]; return t < to ? sign(n) * w : 0; }, was = (t) => { let k = past.length - 1; while (k > 0 && past[k][0] > t) k--; const w = of(past[k][1], t - past[k][0]); return w * s0 > 0 && abs(s0) > abs(w) ? s0 : w; };      // whoever holds the key down longer than he was told has the wheel further round
    for (let n = -3; n < 4; n++) {
      const same = n === last[1] && (abs(n) !== 1 || age < WITS + 0.3); let x = T.p[0], y = -T.p[2], a = head, st = (T.steer || 0) / T.S.steer, u = u0, c = same ? 0 : 0.45 + 0.05 * abs(n) + 0.9 * smooth(1.0, 0.35, age); for (let i = 1; i <= SEE / D; i++) {
        const t = i * D, w = t < WITS || same ? was(now + t - WITS) : of(n, t - WITS); { const r = (abs(w) > abs(st) && w * st >= 0 ? UP : BACK) * D; st += clamp(w - st, -r, r); } a += v * tan(clamp(st * T.S.steer, -most, most)) / L * D * 0.9; x += v * cos(a) * D; y += v * sin(a) * D; if (i % 3) continue; const p = place(u += v * 3 * D), dx = x - p.s, dy = y - p.d; u += dx * cos(p.yaw) + dy * sin(p.yaw); const e = dy * cos(p.yaw) - dx * sin(p.yaw), b = turn(a - p.yaw), k = smooth(0.4, 1.6, t); c += k * (0.16 * e * e + 0.9 * max(0, abs(e) - 1.2) ** 2 + 1.1 * b * b);
      } if (c < cost) { cost = c; best = n; }
    } return best;
  },
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2], q = W.on(s, d, 30), u = q ? q.u : metre(s, d), v = q ? q.v : 99, speed = max(0, T.speed), c = tour.crew(), up = this.up(tour);
    if (u > this.goal || s > this.to + 4) { const seen = r.from < this.from + 30; this.reset(tour); if (seen) return 'over'; S.sayT = 0; tour.say('Nobody called, so nobody counts. Back to the yellow flags, and stop there. Or hold [R].', 6); tour.again = this; return 'gone'; } if (s < this.gate - 14 || abs(v) > 13) { this.reset(tour); return 'off'; }
    if (!up) { S.task.t = 0; this.m = r.m = this.mind(); if (c) c.scout = null; } else r.from ??= u; S.wish ||= LOW; const m = r.m;
    // what is struck: a trunk under a wheel, or one wheel in a hole
    r.still = abs(T.speed) > 0.3 ? 0 : (r.still || 0) + dt; if (T.up < 0.5) { m.wait = 1; return; }      // on her side nobody calls: there [E] and [R] are what counts
    r.hit -= dt; { const log = T.wheel.some((w) => w.bark && w.contact), hole = !log && W.hidden.some((h) => !h.log && hypot(h.s - s, h.d - d) < 1.9), fresh = !r.at && r.hit < 0; if (log || hole) r.at = r.at && r.still > 0 ? r.at : max(r.at || 0, 0.8); else r.at = max(0, (r.at || 0) - dt);      // at: she is still at the one she has struck. It counts once, until she has got off it
      if ((log || hole) && !fresh && r.still > 1.2) { if ((r.help = (r.help || 0) - dt) < 0) { r.help = 7; tour.call(log ? 'She stands against a trunk. Back off it with [S].' : 'Back out of that hole with [S].', 3); m.wait = 2.6; } return; }
      if ((log || hole) && fresh) { const mine = up && m.good > 1.4 && speed < 7; if (!mine) S.task.hits++; r.hit = 2.6; tour.call(mine ? `${log ? 'That was a trunk' : 'A hole'}. Sorry, that one was mine.` : speed > 4 ? 'YOU ARE BREAKING THE CAR!' : log ? 'That was a trunk. LISTEN TO MY CALLS!' : 'A hole! Out of it, and listen to me!', 2.2); m.wait = 1.7; m.since = 0; m.now = 0; m.past.push([m.clock, 0]); return; } }
    if (!up) return; r.out = abs(v) > 3.1 ? r.out + dt : abs(v) < 1.8 ? 0 : r.out; if (r.out > 0.5 && r.out < 90) { r.out = 99; S.task.lost++; }      // off the road counts as well, once until she is back on it
    this.speaks(tour, r.m, dt, u, v);
  },
  /** What he says from up there. m: mind(), u: metre of the road, v: m to its left. */
  speaks(tour, m, dt, u, v) {
    const { S, truck: T } = tour, c = tour.crew(), speed = max(0, T.speed), scout = c && (c.scout ||= { a: 0 }); m.clock += dt; m.since += dt; m.wait -= dt; m.think -= dt; m.still = abs(T.speed) > 0.3 ? 0 : m.still + dt;
    if (m.still > 1.2) { if (scout) scout.a = 0; if (m.still > 7 && !m.told && !S.job && !T.stalled && tour.run) { m.told = 1; tour.say('Go on, gently. I have the road.', 3); } return; } if (m.think > 0) return; m.think = 0.09;
    const say = (n, t, loud) => { if (n !== m.now || abs(n) === 1) { m.past.push([m.clock, n]); if (m.past.length > 6) m.past.shift(); } m.now = n; m.since = 0; m.side = sign(n) || m.side; m.last = t; m.wait = loud ? 0.5 : 0.75; tour.call(t, clamp(0.35 * t.split(' ').length + 0.8, 1.4, 2.2)); if (scout) scout.a = [0, 0.34, 0.85, 1.35][abs(n)] * sign(n); if (loud || n) this.raps(tour, n); };
    if (T.gear < 0) { if (m.wait < -1.4) say(0, 'Back. Back. Now on again, with [W].'); return; } const away = turn(atan2(-T.R[8], T.R[2]) - place(u).yaw); if (abs(away) > 2) { if (m.wait < -1.6) say(-3 * sign(away), `Turn her round! HARD ${away > 0 ? 'RIGHT' : 'LEFT'}!`, true); return; }
    if (speed > 5.9 && m.wait < -0.4 && !(m.fast > 0)) { m.fast = 3.2; say(m.now, 'Slower! I cannot call that fast.'); return; } m.fast = (m.fast || 0) - 0.09;
    if (abs(m.now) === 1 && m.since > WITS + 0.4) m.now = 0; const n = this.ahead(T, m.past, m.clock), side = n > 0 ? 'LEFT' : 'RIGHT', word = side[0] + side.slice(1).toLowerCase(), more = m.now && sign(n) === sign(m.now); m.good = n === m.now && abs(v) < 2 ? m.good + 0.09 : 0; if (scout && !n && !m.now) scout.a = lerp(scout.a, 0, 0.3);
    const hand = T.input?.steer || 0; if (m.now && hand * m.now < -0.2 && m.since > 0.75 && m.since < 1.6 && !(m.joke > m.clock)) { m.joke = m.clock + 6; return say(m.now, `No! The OTHER ${m.now > 0 ? 'left' : 'right'}!`, true); }      // he turns the wrong way
    if (n !== m.now) { if (m.wait > (abs(n) === 3 || (m.now && !n) || (n && m.now && !more) ? 0.45 : 0)) return; const back = abs(v) > 2.5 && !m.back; m.back = abs(v) > 2.5; if (!n) return say(0, 'Straight!', true); return say(n, back ? `Off the road! ${n > 0 ? 'Left' : 'Right'}!` : abs(n) === 3 ? `HARD ${side}!` : abs(n) === 2 ? `${word}!` : TOUCH[m.touch = more || sign(n) === m.side ? (m.touch + 1) % 4 : 0].replace('*', word.toLowerCase()), abs(n) > 1); }
    if (m.now) { if (m.since > 1.7 && abs(m.now) > 1) say(m.now, abs(hand) < 0.12 ? `I said ${side}!` : abs(m.now) === 3 ? `HARD ${side}!` : `${word}, ${word.toLowerCase()}!`); return; }
    if (m.since > 1.3 && m.wait < -0.3 && !(m.near > m.clock) && speed > 1.5) { const b = turn(place(u + 3 + 2.4 * speed).yaw - atan2(-T.R[8], T.R[2])); if (abs(b) > 0.26) { m.near = m.clock + 7; return say(0, 'Wait for it...'); } }      // a bend is coming, and it is not time yet. Which way it goes is not said: somebody would steer at once
    if (m.wait < -2.2) { const k = STORY.findLastIndex(([at], i) => u > lerp(this.from, this.goal, at) && !(m.seen >= i)); if (tour.run && k >= 0) { m.seen = k; return say(0, STORY[k][1]); } m.words = ((m.words || 0) + 1) % 4; say(0, QUIET[m.words]); }
  },
  line(tour) { const T = tour.truck; return `${max(0, round((ROADS.at(this.to) - metre(T.p[0], -T.p[2])) / 5) * 5)} m of grass`; },
  aim() { return null; },
  tells: (t) => [t.hits && (t.hits === 1 ? 'one trunk or hole' : `${t.hits} trunks and holes`), t.lost && `off the road ${t.lost === 1 ? 'once' : `${t.lost} times`}`].filter(Boolean).join(', ') || 'every call heard',
};
