/* Blind, 1986: between Laura and the Mitchell the grass stood higher than the bonnet, single stalks two and a half metres (docs/1986.md). The old road is in there somewhere. Whoever drives sees nothing but grass; the co-driver stands on the roof rack, sees where it has sunk in a little, and calls. Beside it lie trunks and holes (hide() in gulf.js).
 * "LISTEN TO MY CALLS!" The owner's words, and here it is meant. The small map is off, or one would drive by that. */
import { place, metre, ROADS } from './gulf.js'; import { clamp } from './world.js'; const { atan2, abs, hypot, round } = Math;
export const BLIND = {
  id: 'blind', n: 4, calls: true, name: 'Listen to my calls', at: 'the tall grass', par: 30, gate: 337, wide: 5, lift: 322, to: 446,
  brief: 'The grass is higher than you are. Your co-driver is on the roof and sees the road. You do not. Do what is called, at once.',
  points: (t) => clamp(60 + 40 * clamp((70 - t.t) / (70 - BLIND.par), 0, 1) - 12 * t.hits, 10, 100),
  begin(tour, r) { r.call = ''; r.wait = 0; r.hit = 0; r.same = 0; tour.S.task.hits = 0; document.getElementById('hud').classList.add('blind'); this.end = ROADS.at(this.to); },
  reset(tour) { document.getElementById('hud')?.classList.remove('blind'); const c = tour?.crew?.(); if (c) c.scout = null; },
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2], q = W.on(s, d, 30), u = q ? q.u : metre(s, d), v = q ? q.v : 99, speed = Math.max(0, T.speed); if (u > this.end || s > this.to + 4) { this.reset(tour); return 'over'; } if (s < this.gate - 14 || abs(v) > 26) { this.reset(tour); return 'off'; }
    // what is struck: a trunk under a wheel, or one wheel in a hole
    r.still = abs(T.speed) > 0.3 ? 0 : (r.still || 0) + dt; if (T.up < 0.5) { r.wait = 1; r.call = ''; return; }      // on her side nobody calls: there [E] and [R] are what counts
    r.hit -= dt; { const log = T.wheel.some((w) => w.bark && w.contact), hole = !log && W.hidden.some((h) => !h.log && hypot(h.s - s, h.d - d) < 1.9), fresh = !r.at && r.hit < 0; if (log || hole) r.at = r.at && r.still > 0 ? r.at : Math.max(r.at || 0, 0.8); else r.at = Math.max(0, (r.at || 0) - dt);      // at: she is still at the one she has struck. It counts once, until she has got off it
      if ((log || hole) && !fresh && r.still > 1.2) { if ((r.help = (r.help || 0) - dt) < 0) { r.help = 7; tour.call(log ? 'She stands against a trunk. Back off it with [S].' : 'Back out of that hole with [S].', 3); r.wait = 2.6; } return; }
      if ((log || hole) && fresh) { const mine = r.good > 1.2 && speed < 7.5; if (!mine) S.task.hits++; r.hit = 2.6; tour.call(mine ? `${log ? 'That was a trunk' : 'A hole'}. Sorry, that one was mine.` : speed > 4 ? 'YOU ARE BREAKING THE CAR!' : log ? 'That was a trunk. LISTEN TO MY CALLS!' : 'A hole! Out of it, and listen to me!', 2.2); r.wait = 1.9; r.call = ''; return; } }
    if (r.still > 1.2 && r.wait > -3) { r.wait -= dt; return; } r.wait -= dt; const far = 4.6 + 0.95 * speed, p = place(u + far), f = T.toBody([p.s - s, 0, -p.d - T.p[2]]), a = atan2(f[0], f[2]), side = a > 0 ? 'left' : 'right', k = abs(a), scout = (tour.crew().scout ||= { a: 0 }), next = place(u + far + 7), g = T.toBody([next.s - s, 0, -next.d - T.p[2]]), b = atan2(g[0], g[2]) - a;
    const t = T.gear < 0 ? 'Back. Back. A little more.' : k > 1.9 ? 'You are going the wrong way!' : k > 0.75 ? `HARD ${side.toUpperCase()}!` : k > 0.27 ? `${side === 'left' ? 'Left' : 'Right'}!` : k > 0.11 ? `A little ${side}.` : abs(v) > 2.3 && k < 0.3 ? `Off the road! Come ${v > 0 ? 'right' : 'left'}.` : abs(b) > 0.30 && speed > 1 ? `Straight. And now ${b > 0 ? 'left' : 'right'}.` : speed > 7.5 ? 'Slower! I cannot call that fast.' : 'Straight on.';
    scout.a = k > 0.11 ? clamp(2.1 * a, -1.45, 1.45) : 0; r.good = k < 0.27 && abs(v) < 2.3 ? (r.good || 0) + dt : 0; r.same += dt; const loud = /^(HARD|You are|Off)/.test(t); if (r.wait > (!loud ? 0 : side === r.side ? 0.2 : 0.5) || (t === r.call && r.same < 2.6)) return; r.same = 0; r.call = t; r.side = side; tour.call(t, 1.6); r.wait = 1.05;      // so long that one can hear it out; only what is urgent comes sooner. good: for how long he has done what was called
  },
  line(tour) { const T = tour.truck; return `${Math.max(0, round((ROADS.at(this.to) - metre(T.p[0], -T.p[2])) / 5) * 5)} m of grass`; },
  aim() { return null; },
  tells: (t) => (t.hits ? `${t.hits === 1 ? 'one trunk or hole' : `${t.hits} trunks and holes`} on the way` : 'every call heard'),
};
