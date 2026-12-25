/* Loudness as BS.1770 weighs it (LUFS, ungated and gated), octave bands and processor time of anything with render(o, c, n, p). */
export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SR = 48000, K1 = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], K2 = [1, -2, 1, -1.99004745483398, 0.99007225036621];
class Bi { constructor(k) { this.k = k; this.a = this.b = 0; } go(x) { const [b0, b1, b2, a1, a2] = this.k, y = b0 * x + this.a; this.a = b1 * x - a1 * y + this.b; this.b = b2 * x - a2 * y; return y; } }
const peakf = (f, q = 1.414) => { const w = 2 * Math.PI * f / SR, al = Math.sin(w) / 2 / q, a0 = 1 + al; return [al / a0, 0, -al / a0, -2 * Math.cos(w) / a0, (1 - al) / a0]; };
export const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export function listen(V, secs, state, { bands = false, skip = 1 } = {}) {
  const two = () => [new Float32Array(128), new Float32Array(128)], o = two(), c = two(), n = Math.floor(secs * SR / 128), f = [0, 1].map(() => [new Bi(K1), new Bi(K2)]), B = bands ? [0, 1].map(() => BANDS.map((x) => new Bi(peakf(x)))) : null, E = BANDS.map(() => 0);
  let peak = 0, sum = 0, m = 0, blk = 0, nb = 0, bad = 0, cpu = 0, last = 0; const blocks = [], hop = 75, sec = [];      // 75 x 128 samples = 0.2 s
  for (let b = 0; b < n; b++) {
    for (const x of [...o, ...c]) x.fill(0); const p = typeof state === 'function' ? state(b * 128 / SR) : state; const t0 = process.hrtime.bigint(); V.render(o, c, 128, p); cpu += Number(process.hrtime.bigint() - t0); if (b * 128 / SR < skip) continue; last = 0;
    for (let h = 0; h < 2; h++) for (let i = 0; i < 128; i++) { const x = o[h][i] + c[h][i]; if (!Number.isFinite(x)) bad++; const a = Math.abs(x); if (a > peak) peak = a; if (a > last) last = a; const y = f[h][1].go(f[h][0].go(x)); sum += y * y; blk += y * y; if (B) for (let q = 0; q < BANDS.length; q++) { const z = B[h][q].go(x); E[q] += z * z; } }
    m += 128; if (++nb === hop) { blocks.push(blk / hop / 128); blk = 0; nb = 0; }
  }
  const L = (z) => -0.691 + 10 * Math.log10(z + 1e-20), avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), g1 = blocks.filter((z) => L(z) > -80), g2 = L(avg(g1)) - 20, s = [...blocks].sort((a, b) => a - b), pc = (q) => L(s[Math.floor(q * (s.length - 1))]);
  return { lufs: L(sum / m), gated: L(avg(g1.filter((z) => L(z) > g2))), p10: pc(0.1), p50: pc(0.5), p95: pc(0.95), power: sum / m, peak, bad, last, cpu: cpu / 1e9 / secs, bands: E.map((e) => 10 * Math.log10(e / m + 1e-20)) };
}
/** several seeds put together: energy mean */
export const many = (make, seeds, secs, state, o) => { const r = seeds.map((s) => listen(make(s), secs, state, o)), av = (k) => r.reduce((a, x) => a + x[k], 0) / r.length; return { lufs: -0.691 + 10 * Math.log10(av('power')), p10: av('p10'), p50: av('p50'), p95: av('p95'), peak: Math.max(...r.map((x) => x.peak)), cpu: av('cpu'), bad: r.reduce((a, x) => a + x.bad, 0), each: r.map((x) => +x.lufs.toFixed(1)), bands: BANDS.map((_, i) => 10 * Math.log10(r.reduce((a, x) => a + 10 ** (x.bands[i] / 10), 0) / r.length)) }; };
export const quiet = (q = {}) => ({ on: 0, rpm: 0, load: 0, throttle: 0, v: 0, mid: { g: 1, pan: 0 }, rack: { g: 1, pan: 0 }, cab: 0, rain: 0, wet: 0.33, day: 1, gust: 0.35, hour: 12, w: [], ...q });
