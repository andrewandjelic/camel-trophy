/* What answers when something has gone well. Every chapter has these three, and no more than these three: this is a quiet game.
 * hit('tick', n) or hit('tick', any, { n }): a gate, a gap or a post counts. A wooden bar with a soft mallet, each a step higher than the last; n: which one, from 0 (the eleventh and all after it stay on the highest).
 * hit('done', well): a trial is over. The click of a stopwatch, and 0.17 s later a slip of paper that slides in and lies still 0.5 s after the call. well: 0 to 1, how it went; whoever did badly gets it a little more slowly.
 * hit('star', 1): and it was perfect. STAMP seconds after the call a rubber stamp with a wooden handle comes down on that slip, and half a second later a flat hand knocks twice on the roof from inside. So 'done' and 'star' may be called in the same moment. Whoever wants the stamp at another time says { wait: seconds }.
 * All of it ASSUMED, by what wood, paper and thin sheet of that size have to sound like, and only measured: a tick -29 LUFS, watch and slip -28, stamp and hand -26, while she idles at -33 and pulls away at -19. */
const TAU = 2 * Math.PI, STEPS = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];      // the scale of the gates in the Andes (railway.js), and on upwards
export const STAMP = 0.75;
/** What is struck: [Hz, how loud, how fast it dies away] for each of its notes; then its noise: how loud, how fast it dies away, how bright (1: all of it); and how soft the blow is, s. */
const CROWN = [[[2130, 0.50, 260], [3380, 0.32, 330], [5230, 0.20, 420]], [0.60, 900, 0.7], 0.0002], CROWN2 = [[[2540, 0.30, 300], [4160, 0.20, 400]], [0.35, 900, 0.7], 0.0002], EDGE = [[[330, 0.16, 90]], [0.30, 240, 0.12], 0.0012];
const WOOD = [[[96, 0.62, 38], [148, 0.42, 50], [412, 0.55, 58], [905, 0.40, 84], [1490, 0.22, 120], [2260, 0.10, 170]], [0.50, 210, 0.20], 0.0009], LIFT = [[], [0.16, 230, 0.55], 0.004], ROOF = [[[88, 0.42, 20], [133, 0.52, 24], [187, 0.46, 28], [262, 0.42, 34], [351, 0.33, 40], [480, 0.25, 50], [655, 0.16, 60], [910, 0.09, 75]], [0.55, 240, 0.28], 0.0014];
export default class Marks {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.P = []; }
  hit(name, a = 1, o = {}) {
    if (name !== 'tick' && name !== 'done' && name !== 'star') return; const { P, rnd } = this, g = o.g ?? 1, p = o.pan || 0, l = g * Math.min(1, 1 - p), r = g * Math.min(1, 1 + p), add = (at, [notes, noise, soft], k, up = 1) => { if (P.length < 24) P.push({ t: -at, k, l, r, z: 0, y: 0, soft, noise, notes: notes.map(([f, b, d]) => [f * up * (0.985 + 0.03 * rnd()), b * (0.85 + 0.3 * rnd()), d]), end: 0.45, slip: 0 }); };
    if (name === 'tick') { const f = STEPS[Math.max(0, Math.min(STEPS.length - 1, Math.round(o.n ?? a) || 0))]; P.push({ t: 0, k: 0.072, l, r, z: 0, y: 0, soft: 0.0007, noise: [0.5, 420, 0.22], notes: [[f, 1, 10], [f * 3.93, 0.30, 30], [f * 9.2, 0.08, 75], [365, 0.22, 95], [610, 0.18, 110]], end: 0.7, slip: 0 }); }      // the bar, two of its overtones, and the knock of the mallet
    if (name === 'done') { const well = Math.max(0, Math.min(1, a)), T = 0.44 - 0.12 * well; add(0, CROWN, 0.24); add(0.072, CROWN2, 0.19); P.push({ t: -0.17, k: 0.078 * (0.8 + 0.2 * well), l, r, z: 0, y: 0, soft: 0, noise: null, notes: [], end: T, slip: T, w: 1, to: 1, next: 0 }); add(0.17 + T, EDGE, 0.17); }
    if (name === 'star') { const at = o.wait ?? STAMP; add(at, WOOD, 0.20); add(at + 0.13, LIFT, 0.19); add(at + 0.55, ROOF, 0.155); add(at + 0.72, ROOF, 0.178, 1.04); }
  }
  render(o, c, n, p) {
    if (!this.P.length) return; const { rnd } = this, dt = 1 / this.sr, [L, R] = p.cab ? c : o; let over = false;      // it belongs to nobody's place in the world: whoever sits in the cab hears it as clearly as anybody
    for (const q of this.P) {
      const { notes, noise, soft } = q; for (let i = 0; i < n; i++) {
        const t = (q.t += dt); if (t < 0) continue; if (t >= q.end) { over = q.gone = true; break; } let y = 0;
        if (q.slip) {      // paper over paper: it hisses, faster and then to a stop, and never evenly
          const x = t / q.slip; if ((q.next -= dt) < 0) { q.next = 0.002 + 0.006 * rnd(); q.to = 0.35 + 1.1 * rnd(); } q.w += (q.to - q.w) * 0.012; q.z += (rnd() * 2 - 1 - q.z) * 0.50; q.y += (q.z - q.y) * 0.13; y = (q.z - q.y) * q.w * Math.sin(Math.PI * x ** 1.35) ** 0.8;
        } else { q.z += (rnd() * 2 - 1 - q.z) * noise[2]; const on = 1 - Math.exp(-t / soft); for (const [f, a, d] of notes) y += a * Math.sin(TAU * f * t) * Math.exp(-t * d); y = (y + noise[0] * q.z * Math.exp(-t * noise[1])) * on * Math.min(1, (q.end - t) * 60); }
        y *= q.k; L[i] += y * q.l; R[i] += y * q.r;
      }
    }
    if (over) this.P = this.P.filter((q) => !q.gone);
  }
}
