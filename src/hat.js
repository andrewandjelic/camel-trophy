/* Follow the hat, 1986: the creeks between Cooktown and Laura were black and still, and nobody could see the bottom. A barefoot man in a white hat sat on the wing and steered with his hands (docs/1986.md). Here your co-driver wades ahead of her and feels for the ground, and what one sees of him is mostly the hat. Under the water runs one firm ridge, and it bends (CREEK in gulf.js); beside it she floats, and drowns.
 * Two things for the hands: go where the hat has gone, and keep her rolling. Whoever stands still in there, or creeps, lets the creek in; whoever hurries pushes it over his bonnet, and over the man in front. */
import { clamp } from './world.js'; import { place, metre, CREEK, ROADS } from './gulf.js'; import { warning } from './standing.js'; const { abs, max, round, atan2 } = Math;
export const HAT = {
  id: 'hat', n: 2, hush: true, name: 'Follow the hat', at: 'the black creek', par: 46, gate: 262, wide: 6, lift: 246, to: 313,
  brief: 'Black water. Stop at its edge. Your co-driver wades ahead: where the hat goes it is firm, and nowhere else. Stay behind it, and keep her rolling.',
  points: (t) => clamp(60 + 40 * clamp((120 - t.t) / (120 - HAT.par), 0, 1) - 12 * t.off - 6 * t.near - (t.drowned ? 25 : 0), 10, 100),
  begin(tour, r) { r.rest = r.still = r.nags = 0; r.man = null; tour.S.task.off = tour.S.task.near = 0; document.getElementById('hud').classList.add('blind'); },
  reset() { document.getElementById('hud')?.classList.remove('blind'); },
  /** The yellow sign that stands at every creek up there, on the right as one comes down to the water. */
  build(tour) { const p = place(283, -4.3); tour.stand.paint('crocodiles', 512, 256, warning); tour.stand.board('crocodiles', p.s, p.d, { yaw: p.yaw - Math.PI / 2 + 0.30, size: 0.95 }); },
  /** wades: your co-driver has been seen out there. Whoever floats has the co-driver on board again (crew.js), and then nobody goes ahead any more. */
  step(tour, r, dt) {
    const { S, truck: T, world: W } = tour, s = T.p[0], d = -T.p[2], u = metre(s, d), edge = ROADS.at(CREEK.at(8) - CREEK.half - 1.5); if ((s > this.to || (r.man && !S.job && s > this.to - 5.5 && abs(T.speed) < 0.3 && tour.crew().seat < 1)) && T.up > 0.6) { this.reset(); return 'over'; }      // up the bank, and stopped where the hat waits: that is the end of it. From there your co-driver may as well climb straight on to the roof (blind.js)
    if (s < this.gate - 16 || abs(d) > 40) { this.reset(); return 'off'; }
    if (!r.man && !S.job && abs(T.speed) < 0.3 && u > edge - 14 && u < edge + 2 && S.mode === 'drive') this.send(tour, r, u); else if (!r.man && !r.told && u > edge - 13) { r.told = 1; tour.call('Stop here. Your co-driver goes first.', 3); }
    if (r.man && S.job?.ahead && r.far > 4 && !r.eyes && !(S.sayT > 0.3) && tour.croc?.()?.kin?.some((k) => k.watches)) { r.eyes = 1; tour.chat('Two of those logs have eyes. They stay over there, and I stay on the ridge.', 4.5, 5); }      // the crocodiles (croc.js) keep their distance
    const deep = T.wheel.some((w) => W.waterY(w.c[0], w.c[2]) - (w.c[1] - T.S.R) > 1.26), wet = T.depth > 0.5; r.rest = deep ? 2 : r.rest - dt; if (deep && !r.out && !T.lineSet) { S.task.off++; tour.call(r.man ? 'Off the ridge! Back to where the hat went.' : 'Too deep! Back, and wait for your co-driver: the hat goes first.', 3.5); } r.out = r.rest > 0;
    if (wet && abs(T.speed) < 0.35 && !S.job && !T.stalled) { r.still += dt; if (r.still > 2.6 && !(r.warn > 0)) { r.warn = 14; if (T.lineSet) { if (!r.drips) { r.drips = 1; tour.say('Slowly. Let it run out of her.', 3); } } else if ((r.nags = (r.nags || 0) + 1) < 3) tour.call('Keep her rolling! She is filling up.', 3); } } else r.still = 0; if (T.lineSet && wet) r.hauled = 1; else if (r.hauled && !T.lineSet && !S.job && T.depth < 0.1 && u < edge + 3) { r.hauled = r.told = r.nags = r.drips = 0; r.man = null; tour.say('That was the deep side. Back to the edge: your co-driver goes ahead once more.', 4); } r.warn = (r.warn || 0) - dt; if (T.stalled && wet) S.task.drowned = 1;
    const c = r.man && tour.crew().abroad; if (c) r.wades = 1; else if (r.wades && S.job?.ahead) { S.job = null; r.man = null; r.wades = 0; } if (c && S.job?.ahead) { const f = T.toBody([c[0] - T.p[0], 0, c[1] - T.p[2]]), far = f[2] - T.S.zF - 0.75; r.far = far; S.job.pace = clamp(1 + (5.5 - far) * 0.3, 0.45, 2.3); if (abs(f[0]) < 1.4 && far < 1.5 && far > -1 && T.speed > 0.4 && !(r.near > 0)) { r.near = 4; S.task.near++; tour.call('Not so close! There is somebody under that hat.', 2.5); } } r.near = (r.near || 0) - dt;
  },
  /** He gets out and wades along the ridge to the other side: faster when she pushes, slower when she falls back (pace). */
  send(tour, r, u) {
    const crew = tour.crew(), way = [], end = ROADS.at(this.to - 1.5); for (let x = u + 4.4; x < end; x += 0.8) { const p = place(x); way.push([p.s, -p.d]); } const p = place(end, 2.6), q = place(end - 2), G = { x: p.s, z: -p.d, yaw: atan2(q.s - p.s, -(q.d - p.d)), wide: 0.18, split: 0.10 }; r.man = 1; tour.job('Your co-driver wades ahead', crew.start('lead', { way, G }), () => { if (tour.crew().abroad) tour.say('The hat is over. Up the bank after it, and stop there.', 3.5); }, 'lead'); tour.S.job.ahead = true; tour.say('Wait until the hat is well out, then go where it goes.', 4);
  },
  /** The crew has set her down again: from the edge on it begins anew. */
  fetched(tour, r) { r.man = null; r.told = r.wades = r.far = r.nags = r.hauled = r.drips = 0; r.rest = r.still = 0; },
  line(tour) { const r = tour.run; return r.man && tour.S.job?.ahead && r.far > 0 ? `${round(max(0, r.far))} m behind the hat` : null; },
  aim() { return null; },
  tells: (t) => (t.off ? `off the ridge ${t.off === 1 ? 'once' : `${t.off} times`}` : t.near ? 'on the ridge, and too close to the hat' : 'never off the ridge'),
};
