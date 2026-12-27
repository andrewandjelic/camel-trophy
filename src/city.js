/* The city of termites, 1986: on the plain behind the Mitchell their hills stood as high as the trucks, grey and craggy, with small ones by the dozen between them (docs/1986.md). Where each stands is written in towers.js, how it looks in mounds.js.
 * All other trials between here and Darwin are slow. This one is a race: the track winds round the ends of four walls, and through each wall there is a gap, a hand wider than she is. The small ones burst when she runs over them, which costs next to nothing and is worth a little; the big ones stop her dead. */
import { clamp } from './world.js'; import { place, metre } from './gulf.js'; import { CITY as AREA, WALLS, CLEAR } from './towers.js'; const { abs, min, hypot, PI } = Math;
export const CITY = {
  id: 'city', name: 'The city of termites', at: 'the city of termites', par: 24, gate: AREA.from, wide: 6, lift: 686, to: AREA.to,
  brief: 'Termites built all this, and they build well. The track winds round the ends of their walls. Every wall also has a gap between two flags, a hand wider than she is, and that way is a third shorter. The small ones burst. The big ones do not. Go!',
  points: (t) => clamp(24 + 56 * clamp((64 - t.t) / (64 - CITY.par), 0, 1) + 4 * t.doors + min(4, t.burst / 4), 10, 100),
  build(tour) { for (const [w, , g] of WALLS) for (const k of [1, -1]) tour.stand.flag(w - 0.9, g + k * (CLEAR / 2 + 0.25), { h: 3.3, yaw: k > 0 ? PI / 2 : -PI / 2, size: 1.25, tone: 0, of: 'city' }); },
  begin(tour, r) { Object.assign(tour.S.task, { doors: 0, burst: 0, hits: 0 }); r.x = tour.truck.p[0]; },
  /** Always, trial or not: what is small and under her goes to pieces. */
  live(tour, dt) {
    const T = tour.truck, M = tour.mounds; if (!M || !(dt > 0)) return; this.hush = (this.hush || 0) - dt; if (!this.small) { this.small = new Map(); for (const m of M.list) if (m.soft) { const k = this.cell(m.x, m.z); if (!this.small.has(k)) this.small.set(k, []); this.small.get(k).push(m); } }
    if (T.up < 0.3 || abs(T.speed) < 0.8) return; const [W, , , back, front] = T.S.boxes[0], x = T.p[0], z = T.p[2], sp = hypot(T.v[0], T.v[2]); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const m of this.small.get(this.cell(x + 4 * i, z + 4 * j)) || []) {
      if (m.gone) continue; const q = T.toBody([m.x - x, 0, m.z - z]); if (abs(q[0]) > W + 0.04 || q[2] < back || q[2] > front + 0.06) continue; m.gone = true; this.broken.push(m); const run = tour.run; if (run?.q === this) tour.S.task.burst++; M.burst(m.i, [T.v[0], 0, T.v[2]]);
      const y = m.top - m.h, big = clamp(m.h, 0.4, 1.3); for (let k = 0; k < 4; k++) tour.dust().cloud.add(m.x + (Math.random() - 0.5) * 0.5, y + 0.15 + 0.5 * m.h * Math.random(), m.z + (Math.random() - 0.5) * 0.5, 0.45 * T.v[0] + Math.random() - 0.5, 0.6 + 0.5 * Math.random(), 0.45 * T.v[2] + Math.random() - 0.5, 0.20, 1.1 * big, 1.6, 0.34, [0.40, 0.335, 0.25], [0.22, 0.18, 0.13], 0.8);
      if (this.hush < 0) { this.hush = 0.05; tour.noise('mound', clamp(0.25 + 0.05 * sp, 0.3, 0.9) * big, [m.x, y + 0.4, m.z]); } const f = 260 * big / 0.10; T.tugs = { until: 0.10, f, r: [clamp(q[0], -0.7, 0.7), -0.4, T.speed > 0 ? front : back] }; }
    const g = T.tugs; if (g && g.until > 0 && sp > 0.5) { g.until -= dt; const n = Math.max(1, Math.ceil(dt * 240 - 0.05)); (T.extra ||= []).push({ f: [-T.v[0] / sp * g.f * n, 0, -T.v[2] / sp * g.f * n], r: g.r }); }      // a knock of 260 N s for one a metre high: 0.13 m/s for a truck of two tonnes
  },
  cell: (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4), broken: [],
  reset(tour) { for (const m of this.broken) m.gone = false; this.broken.length = 0; tour.mounds?.clear(); },
  step(tour, r, dt) {
    const { S, truck: T } = tour, s = T.p[0], d = -T.p[2]; if (metre(s, d) > (this.end ??= metre(this.to, place(this.to).d))) return 'over'; if (s < AREA.from - 26 || abs(d) > 72) return 'off';
    const n = T.toWorld([0, 0, T.S.zF]), x = T.p[0] + n[0], e = -(T.p[2] + n[2]); for (const [w, , g] of WALLS) if (r.x < w && x >= w && abs(e - g) < CLEAR / 2) { S.task.doors++; tour.noise('bell', 0.6); tour.call(['Through!', 'And again!', 'Threaded!', 'All four!'][min(3, S.task.doors - 1)], 1.4); } r.x = x;
    r.hush = (r.hush || 0) - dt; if (T.knock > 0.5 && r.hush < 0) { r.hush = 2.5; S.task.hits++; tour.say('That one stays where it is. Back off, and round it.', 2.6); }
  },
  line: (tour) => { const t = tour.S.task; return `${t.doors} of 4 gaps`; },
  tells: (t) => `${t.doors} of 4 gaps${t.burst ? `, ${t.burst} small ${t.burst === 1 ? 'one' : 'ones'} flattened` : ''}`,
  word: (t) => (t.burst ? 'They will have rebuilt by Thursday.' : ''),
};
