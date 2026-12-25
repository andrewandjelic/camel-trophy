/* The rhino who minds the border of 1991: her breath, her feet, and what it sounds like when her horn goes into a door.
 * hit(name, loudness, { g, pan, far }): 'rhsnort' (a blast of air through wide nostrils), 'rhpuff' (one of the puffs of a charge, like a steam engine that gets under way), 'rhstep' (a foot of a tonne), 'rhpaw' and 'rhskid' (earth that is scraped), 'rhshake' (ears that slap), 'rhbush' (twigs), 'rhram' (the blow: a low thud, tin that caves in and then tears) and 'rhclang' (the same against armour). Up to 14 at a time; the quietest gives way.
 * What a black rhino in earnest does is told as loud snorts and a puffing in time with her stride. Pitches, lengths and loudness ASSUMED, by ear memory of films; the tin after the notes of metal.js: thin sheet, bolted and loaded, that dies away within a tenth of a second. */
const TAU = 2 * Math.PI, LONG = { rhsnort: 0.62, rhpuff: 0.20, rhstep: 0.20, rhpaw: 0.42, rhskid: 0.95, rhshake: 0.75, rhbush: 0.60, rhram: 1.15, rhclang: 1.0 }, LOUD = { rhsnort: 1.05, rhpuff: 0.80, rhstep: 0.80, rhpaw: 0.75, rhskid: 0.80, rhshake: 1.0, rhbush: 0.85, rhram: 0.66, rhclang: 0.95 };
const TIN = [[172, 1, 26], [263, 0.8, 30], [391, 0.75, 36], [577, 0.6, 42], [842, 0.45, 50], [1270, 0.32, 60], [1830, 0.22, 74]], PLATE = [[88, 1, 7], [141, 0.8, 9], [233, 0.6, 13], [402, 0.42, 20], [690, 0.24, 30], [1130, 0.14, 44]];      // Hz, how loud, how fast it dies away
export default class Rhino {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.v = Array.from({ length: 14 }, () => ({ on: '', z: new Float64Array(6) })); }
  hit(name, a = 1, o = {}) {
    if (!LONG[name]) return; const R = this.rnd, left = (x) => x.a * (1 - x.t / x.T); let q = this.v.find((x) => !x.on); if (!q) { q = this.v.reduce((x, y) => (left(y) < left(x) ? y : x)); if (left(q) > a) return; }
    const p = o.pan || 0, g = (o.g ?? 1) * LOUD[name]; q.z.fill(0); Object.assign(q, { on: name, t: 0, T: LONG[name] * (0.88 + 0.24 * R()), a, gl: g * Math.min(1, 1 + p), gr: g * Math.min(1, 1 - p), k: R(), f: 0.9 + 0.2 * R(), ph: 0, low: 0.62 - 0.45 * Math.min(1, (o.far || 0) / 140), next: 0, tick: 0 });
  }
  render(o, c, n, p = {}) {
    const dt = 1 / this.sr, L = o[0], M = o[1], { rnd } = this;
    for (const q of this.v) {
      if (!q.on) continue; const { z, f, k, T, on } = q; for (let i = 0; i < n; i++) {
        const t = (q.t += dt); if (t >= T) { q.on = ''; break; } const x = t / T, w = rnd() * 2 - 1; let s = 0;
        if (on === 'rhsnort' || on === 'rhpuff') {      // air: noise round two broad notes, that of the nostrils and that of the skull, with a flutter while it is strong
          const long = on === 'rhsnort', e = Math.min(1, t * (long ? 28 : 60)) * (1 - x) ** (long ? 1.7 : 1.3), fl = long ? 0.62 + 0.38 * Math.sin(TAU * (23 + 6 * k) * t * (1 - 0.35 * x)) : 1, h = long ? 0.34 - 0.18 * x : 0.24; z[0] += (w - z[0]) * h; z[1] += (z[0] - z[1]) * 0.030; const b = z[0] - z[1], r = 0.965, u = 2 * r * Math.cos(TAU * (long ? 310 : 240) * f * dt); const y = u * z[2] - r * r * z[3] + b * 0.020; z[3] = z[2]; z[2] = y; s = (1.15 * b + 0.90 * y) * e * fl * (long ? 1.25 : 1.35) + (long ? 0 : 0.20 * Math.sin(TAU * 62 * f * t) * Math.exp(-t * 30)); }
        else if (on === 'rhstep') { q.ph += (46 + 34 * Math.exp(-t * 60)) * f * dt; z[0] += (w - z[0]) * 0.10; s = 0.95 * Math.sin(TAU * q.ph) * Math.exp(-t * 24) * Math.min(1, t * 500) + 0.85 * z[0] * Math.exp(-t * 38); }
        else if (on === 'rhpaw' || on === 'rhskid') { const e = on === 'rhpaw' ? Math.sin(Math.PI * Math.min(1, x * 1.05)) ** 0.8 : Math.min(1, t * 30) * (1 - x) ** 1.2; if ((q.next -= dt) < 0) { q.next = 0.002 + 0.012 * rnd(); q.tick = 0.4 + 0.9 * rnd(); } q.tick *= 1 - 340 * dt; z[0] += (w - z[0]) * (0.20 + 0.16 * q.tick); z[1] += (z[0] - z[1]) * 0.05; s = (z[0] - z[1]) * e * (0.55 + 1.1 * q.tick) + (on === 'rhskid' ? 0.25 * Math.sin(TAU * 52 * t) * Math.exp(-t * 14) : 0); }      // earth and small stones under a foot
        else if (on === 'rhshake') { const u = t * 11 % 1, e = Math.exp(-u * 11) * Math.min(1, u * 60) * (1 - x) ** 0.6; z[0] += (w - z[0]) * 0.13; s = 1.5 * z[0] * e; }
        else if (on === 'rhbush') { if ((q.next -= dt) < 0) { q.next = 0.012 + 0.05 * rnd() * (0.4 + x); q.tick = rnd() ** 2; } q.tick *= 1 - 260 * dt; z[0] += (w - z[0]) * 0.62; z[1] += (z[0] - z[1]) * 0.22; s = (z[0] - z[1]) * (0.35 * Math.sin(Math.PI * Math.min(1, x * 1.1)) + 1.6 * q.tick) * (1 - 0.4 * x); }
        else { const tank = on === 'rhclang', modes = tank ? PLATE : TIN, hit = Math.min(1, t * 1400); q.ph += (tank ? 40 : 36 + 44 * Math.exp(-t * 26)) * dt; s = (tank ? 0.55 : 1.0) * Math.sin(TAU * q.ph) * Math.exp(-t * (tank ? 9 : 7.5)) * hit;      // the thud: two and a half tonnes that give way
          for (const [m, a, d] of modes) s += (tank ? 0.34 : 0.26) * a * Math.sin(TAU * m * f * t * (tank ? 1 : 1 - 0.10 * Math.min(1, t * 9)) + m) * Math.exp(-t * d) * hit; z[0] += (w - z[0]) * 0.36; z[1] += (z[0] - z[1]) * 0.06; s += 0.9 * (z[0] - z[1]) * Math.exp(-t * 42);
          if (!tank) { const u = t - 0.07; if (u > 0) { q.next += (150 - 95 * Math.min(1, u * 2.6) + 30 * Math.sin(u * 47 + k * 6)) * dt; const g = q.next % 1, e = Math.min(1, u * 40) * Math.exp(-u * 5.6), r = 0.982, v = 2 * r * Math.cos(TAU * (1450 + 700 * Math.sin(u * 9 + k * 5)) * dt), y = v * z[2] - r * r * z[3] + (g < 0.12 ? w : 0) * 0.30; z[3] = z[2]; z[2] = y; s += 0.55 * y * e + 0.30 * (z[0] - z[1]) * e * (g < 0.4 ? 1 : 0.25); } } }      // and the tin that tears: a row of small cracks, each of which rings in the sheet round it
        z[4] += (s - z[4]) * q.low; z[5] += (z[4] - z[5]) * Math.min(1, q.low * 1.6); const y = z[5] * q.a * 0.46; L[i] += y * q.gl; M[i] += y * q.gr; if (p.cab && (on === 'rhram' || on === 'rhclang')) { c[0][i] += 0.7 * y; c[1][i] += 0.7 * y; }
      }
      for (let i = 0; i < 6; i++) if (!(Math.abs(z[i]) > 1e-15)) z[i] = 0;
    }
  }
}
