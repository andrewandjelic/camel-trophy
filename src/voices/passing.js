/* The other trucks of the convoy, as they drive past: a four-cylinder diesel at work and tyres on a dirt road. The truck one sits in has its own, far richer voices (engine.js, gearbox.js, metal.js, mud.js); this is what is left of all that at ten metres and more.
 * p.others: [{ g, pan, far, rpm, load, v }]: how loud and where, m away, and what they are doing. A diesel of four cylinders fires twice a turn; every shot is a thud below 200 Hz and a knock around 1.5 kHz, no two alike. Levels ASSUMED, set against the player's own truck. */
const TAU = 2 * Math.PI, MOST = 3;
export default class Passing {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.v = Array.from({ length: MOST }, () => ({ g: 0, l: 0, r: 0, rpm: 800, ph: 0, shot: 1, load: 0, v: 0, far: 50, z: new Float64Array(8) })); }
  render(o, c, n, p) {
    const S = p.others || [], dt = 1 / this.sr, L = o[0], R = o[1], { rnd } = this, k = 1 - Math.exp(-n * dt / 0.12);
    for (let j = 0; j < MOST; j++) {
      const q = this.v[j], s = S[j]; if (!s && q.g < 1e-4) continue; const { z } = q, g0 = q.l, h0 = q.r, to = s ? s.g : 0; q.g += (to - q.g) * k; if (s) { q.rpm += (s.rpm - q.rpm) * k; q.load += (s.load - q.load) * k; q.v += (s.v - q.v) * k; q.far += (s.far - q.far) * k; } const pan = s ? s.pan : 0; q.l = q.g * Math.min(1, 1 + pan); q.r = q.g * Math.min(1, 1 - pan);
      const f = q.rpm / 30, air = Math.exp(-q.far / 90), kn = 0.10 + 0.34 * air, tyre = Math.min(1.4, q.v / 11) ** 1.8;
      for (let i = 0; i < n; i++) {
        q.ph += f * dt; if (q.ph >= 1) { q.ph -= 1; q.shot = 0.72 + 0.5 * rnd(); } const x = q.ph, w = rnd() * 2 - 1, fire = Math.exp(-x * 9) * Math.min(1, x * 40);
        z[0] += (w - z[0]) * 0.30; z[1] += (z[0] - z[1]) * 0.045; const knock = (z[0] - z[1]) * Math.exp(-x * 16) * q.shot * (0.35 + 0.65 * q.load);      // the knock of the injection
        z[2] += (w - z[2]) * 0.075; z[3] += (z[2] - z[3]) * 0.012; const roll = (z[2] - z[3]) * tyre;                                      // tyres on dirt
        const thud = q.shot * fire * Math.sin(TAU * x * 1.4) * (0.55 + 0.45 * q.load); let y = 0.30 * thud + 0.55 * kn * knock + 0.50 * (0.5 + 0.5 * air) * roll; z[4] += (y - z[4]) * (0.10 + 0.55 * air); y = z[4];
        const u = i / n; L[i] += y * (g0 + (q.l - g0) * u); R[i] += y * (h0 + (q.r - h0) * u);
      }
      for (let i = 0; i < 8; i++) if (!(Math.abs(z[i]) > 1e-15)) z[i] = 0; if (!s && q.g < 1e-4) q.g = q.l = q.r = 0;
    }
  }
}
