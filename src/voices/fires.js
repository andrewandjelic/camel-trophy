/* An engine that will not start, and then does (ned94.js): a cold diesel with a flat battery, turned by its own wheels while somebody shoves.
 * hit('cough', loudness, { g, pan, far, n }): the clutch comes in, the tyres scrape over the snow, and the wheels drag the engine round: a row of dull puffs, each a compression, that gets slower; at the end one weak shot, or two of them (n: 1), and it is dead again.
 * hit('bang', loudness, { g, pan, far }): what had gathered in the pipe goes off at once: a crack, a boom under it, the slope on the other side of the valley throws it back twice, and then it runs, on three cylinders first, more and more evenly, until din.js has its engine.
 * Made of noise and falling tones, no recording. All of it ASSUMED, by ear memory of cold diesels, and only measured. */
const TAU = 2 * Math.PI, { exp, sin, min, max, abs } = Math;
/** When it fires after the bang, s, and how hard: raggedly at first. */
const RAGGED = [[0.17, 0.62], [0.31, 0.30], [0.40, 0.55], [0.47, 0.18], [0.56, 0.50], [0.62, 0.40], [0.69, 0.20], [0.74, 0.46], [0.79, 0.38], [0.84, 0.34], [0.89, 0.30], [0.94, 0.24], [0.985, 0.19], [1.03, 0.14], [1.07, 0.10]], ECHO = [[0.36, 0.30], [0.71, 0.15]];      // ECHO: s, and how much of it: a wall of rock some sixty metres off, and one twice as far
/** The puffs of a cough: when each of them comes and how hard. The engine is dragged round four compressions at a time; the friction of the cold oil slows it. */
const puffs = (n) => { const L = [], end = n ? 0.60 : 0.44; let t = 0.03, gap = 0.052; for (let k = 0; t < end; k++) { L.push([t, 0.30 * (1 - 0.45 * t / end) * (k & 1 ? 0.85 : 1), 0]); t += gap; gap *= 1.13; } if (n) L.push([0.31, 0.78, 1], [0.60, 0.92, 1], [0.70, 0.45, 1]); else L.push([0.42, 0.62, 1]); return L; };      // [s, how hard, 1: it fires]
/** Something that dies away: v is its loudness now, k by how much it shrinks with every sample. */
const dies = (v, rate, sr) => ({ v, k: exp(-rate / sr) }), N = 128;
export default class Fires {
  constructor(sr, rnd) { this.sr = sr; this.rnd = rnd; this.L = []; this.A = new Float32Array(N); this.B = new Float32Array(N); this.C = new Float32Array(N); this.D = new Float32Array(N); this.y = new Float32Array(N); this.z = new Float64Array(5); }
  hit(name, a = 1, o = {}) {
    if (name !== 'cough' && name !== 'bang') return; const { sr } = this, p = o.pan || 0, g = a * min(1.4, o.g ?? 1) ** 0.5, big = name === 'bang', c = 0.95 + 0.1 * this.rnd(); if (this.L.length > 3) this.L.shift(); const own = () => 0.9 + 0.2 * this.rnd();
    const P = (big ? RAGGED.map(([t, k]) => [t, 1.15 * k, 1]) : puffs(o.n | 0)).map(([t, k, fires]) => ({ at: Math.round(t * (big ? 1 : c) * sr), n: 0, ph: 0, f: (fires ? 62 : 47) * own() / sr, down: fires ? 68 / sr / sr : 0, tone: dies(k * (fires ? 1.0 : 0.85), fires ? 15 : 30, sr), hiss: dies(fires ? 2.4 * k : 0, 90, sr), breath: dies((fires ? 6.2 : 5.2) * k, fires ? 25 : 38, sr), up: 0, step: 1 / (fires ? 40 : 160) }));      // tone: the shot in the cylinder, hiss and breath: the pipe
    if (big) P.unshift({ at: 0, n: 0, ph: 0, f: 98 / sr, down: 0, to: 40 / sr, tone: dies(1.7, 6.0, sr), hiss: dies(4.4, 46, sr), breath: dies(10.5, 10.5, sr), up: 0, step: 1 / 24, crack: dies(1.5, 420, sr) }, ...ECHO.map(([t, k]) => ({ at: Math.round(t * sr), n: 0, ph: 0, f: 74 / sr, down: 0, to: 41 / sr, tone: dies(k, 6, sr), hiss: dies(0, 90, sr), breath: dies(0, 20, sr), far: dies(26 * k, 7, sr), up: 0, step: 1 / 900 })));
    else P.push({ at: 0, n: 0, ph: 0, f: 0, down: 0, tone: dies(0, 9, sr), hiss: dies(0.55, 7, sr), breath: dies(0, 9, sr), up: 0, step: 1 / 900 });      // the tyres stand still for a moment and scrape
    this.L.push({ t: 0, P, l: (big ? 0.52 : 0.62) * g * min(1, 1 - p), r: (big ? 0.52 : 0.62) * g * min(1, 1 + p), low: max(0.25, 0.85 - 0.4 * (o.far || 0) / 60), z: 0, end: Math.round((big ? 2.1 : 1.05) * sr) });
  }
  render(o, c, n) {
    if (!this.L.length) return; const { rnd, A, B, C, D, y, z } = this, L = o[0], R = o[1]; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; z[0] += (w - z[0]) * 0.34; z[1] += (z[0] - z[1]) * 0.085; z[2] += (z[1] - z[2]) * 0.030; z[3] += (w - z[3]) * 0.022; z[4] += (z[3] - z[4]) * 0.022; A[i] = z[0] - z[1]; B[i] = z[1] - z[2]; C[i] = z[3] - z[4]; D[i] = w; }      // hiss, breath, and the rumble that comes back from the rock, each darker than the last
    for (const q of this.L) {
      y.fill(0); for (const p of q.P) {
        if (p.gone || q.t + n <= p.at) continue; const { tone, hiss, breath, far, crack } = p; let up = p.up; for (let i = max(0, p.at - q.t); i < n; i++) { if (up < 1) up += p.step; if (p.to) p.f += (p.to - p.f) * 0.00045; else p.f = max(0.0003, p.f - p.down); p.ph += p.f; const e = min(1, up); y[i] += e * (max(-1, min(1, 1.5 * sin(TAU * p.ph))) * tone.v + A[i] * hiss.v + B[i] * breath.v); tone.v *= tone.k; hiss.v *= hiss.k; breath.v *= breath.k; if (far) { y[i] += e * C[i] * far.v; far.v *= far.k; } if (crack) { y[i] += D[i] * crack.v; crack.v *= crack.k; } }
        p.up = up; if (up >= 1 && tone.v + hiss.v + breath.v + (far ? far.v : 0) < 2e-3) p.gone = true; }      // 1.5: a wave with its heads cut off has notes above it, and those are all a small loudspeaker has of a boom
      let m = q.z; for (let i = 0; i < n; i++) { m += (y[i] - m) * q.low; const v = m * min(1, (q.end - q.t - i) / 4000), a = abs(v), s = a > 0.9 ? (v > 0 ? 1 : -1) * (0.9 + 0.6 * Math.tanh((a - 0.9) / 0.6)) : v; if (q.t + i < q.end) { L[i] += s * q.l; R[i] += s * q.r; } } q.z = abs(m) < 1e-15 ? 0 : m; q.t += n;
    } if (this.L[0].t >= this.L[0].end) this.L = this.L.filter((q) => q.t < q.end);
  }
}
