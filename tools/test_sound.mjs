/* Puts the sound thread through its paces in Node, with a made-up engine recording. Run: node tools/test_sound.mjs */
import assert from 'assert'; import { Mixer, rng } from '../src/voices.js';
const R = rng(7), srR = 32000, x = [0, 0], runs = [];      // the first cycle of the real recording does not begin with its first sample either
for (const g of 'LPO') for (const rpm of [700, 1100, 1700, 2500, 3400, 4300]) {      // for each stock of cycles, twelve cycles of four soft bangs at each speed
  const n = Math.round(srR * 120 / rpm), at = []; for (let k = 0; k < 13; k++) { at.push(x.length); for (let i = 0; i < n; i++) x.push(0.2 * Math.exp(-((i * 4 / n) % 1) * 9) * (R() * 2 - 1)); } runs.push([g, at]);
}
const part = (secs) => { const a = x.length; for (let i = 0; i < secs * srR; i++) x.push(0.1 * (R() * 2 - 1)); return [a, x.length]; }, rec = { sr: srR, starter: part(0.4), fire: part(1), latch: part(0.3), door: part(0.6), runs }; for (let i = 0; i < 64; i++) x.push(0); rec.x = Float32Array.from(x);

const spot = () => ({ g: 0.3 + 1.5 * R(), pan: R() * 1.6 - 0.8 }), u = (a, b) => a + (b - a) * R();
/** What hear() sends: q = 0 is a parked, silent truck on a dry, still night; q = 1 is anything at all. */
const state = (q) => { const om = q * u(-20, 60), v = om * 0.38, track = q && R() < 0.4 ? { l: u(-12, 23), r: u(-12, 23), turret: R() < 0.5 ? u(0, 1.4) : 0 } : 0; return {      // only what runs on tracks has more than five gears
  cab: R() < 0.5 * q ? 1 : 0, foot: 0, on: q && R() < 0.9 ? 1 : 0, motor: [undefined, 'v8', 'six'][Math.floor(R() * 3)], crank: q && R() < 0.1 ? 1 : 0, rpm: q * u(650, 4600), load: q * u(-1, 1), throttle: q * R(), boost: q * u(0, 1), brake: q * R(), gear: q ? Math.floor(u(-1, track ? 8 : 6)) : 0, track, low: R() < 0.5 ? 1 : 0, lock: R() < 0.5 ? 1 : 0, tq: q * u(-1.5, 1.5), v, prop: om * 3.54,
  w: [0, 1, 2, 3].map(() => ({ om, vf: v, slip: q * u(0, 12), N: 6500, sink: q * u(0, 0.3), soft: q * u(0, 0.5), wade: q * u(0, 1), clog: q * R(), kind: q ? Math.floor(u(0, 3)) : 0, air: q && R() < 0.2 ? 1 : 0, comp: 0.1, ...spot() })), jolt: q * u(-20, 20), scrape: q * R(), depth: q * u(0, 1.4), pipe: q * u(-1, 0.6) - (1 - q), flow: q * u(0, 5),
  winch: q * u(-1, 1), pull: q * R(), slack: 1, mid: spot(), nose: spot(), tail: spot(), rack: spot(), rain: q * R(), wet: q * R(), day: q * R(), gust: q * u(0, 1.6), hour: q ? u(6, 19) : 2, river: { g: q * R(), pan: 0 } }; };
const HITS = ['thunder', 'step', 'dig', 'splash', 'wadestep', 'clank', 'ladder', 'lash', 'belly', 'body', 'tree', 'stop', 'door', 'latch', 'can', 'crate', 'tyre', 'shovel', 'glass', 'gun', 'shell', 'clip', 'hatch', 'boot'];
function play(sr, secs, next, hits, forest = true) {
  const m = new Mixer(sr, rec, 3); if (!forest) m.far = [];
  const two = () => [new Float32Array(128), new Float32Array(128)], out = two(), send = two(); let peak = 0, sum = 0, last = 0, p = next(), n = Math.floor(secs * sr / 128); const t0 = process.cpuUsage();
  for (let b = 0; b < n; b++) { if (b % 6 === 0) p = next(b / n); if (hits && R() < 0.01) m.hit(HITS[Math.floor(R() * HITS.length)], R(), R() < 0.5 ? spot() : {}); m.render(out, send, 128, p); last = 0; for (const c of [...out, ...send]) for (let i = 0; i < 128; i++) assert(Number.isFinite(c[i]), 'a bad number came out'); for (const c of out) for (let i = 0; i < 128; i++) { const a = Math.abs(c[i]); peak = Math.max(peak, a); last = Math.max(last, a); sum += a * a; } }
  return { peak, last, rms: Math.sqrt(sum / n / 256), load: Object.values(process.cpuUsage(t0)).reduce((a, b) => a + b) / 1e6 / secs };
}
const ok = (n, m) => console.log('ok  ', n, m);
for (const sr of [48000, 44100]) { let p = state(1); const r = play(sr, 20, () => (R() < 0.05 ? (p = state(1)) : p), true); assert(r.peak <= 1, `too loud: ${r.peak}`); assert(r.rms > 0.01, 'silent'); ok(`anything goes, ${sr} Hz`, `peak ${r.peak.toFixed(2)}, rms ${r.rms.toFixed(3)}, ${(r.load * 100).toFixed(0)} % of one core`); assert(r.load < 0.5, 'too slow for real time'); }
{ const q = { ...state(0), track: { l: 0, r: 0, turret: 0 } }, r = play(48000, 12, (t = 0) => (t < 0.3 ? { ...state(1), rain: 0, wet: 0, track: { l: 9, r: 6, turret: 1 } } : q), false, false); assert(r.last < 0.003, `the parked tank should fall silent, but still plays ${r.last}`); ok('a parked tank falls silent', r.last.toExponential(1)); }
{ const q = state(0), r = play(48000, 12, (t = 0) => (t < 0.3 ? { ...state(1), rain: 0, wet: 0 } : q), false, false); assert(r.last < 0.003, `the parked truck should fall silent, but still plays ${r.last}`); ok('a parked truck falls silent', r.last.toExponential(1)); }
