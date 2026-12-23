import fs from 'fs'; import { World, ROUTE, HALF } from '../src/world.js';
const b = fs.readFileSync(new URL('../assets/dem.bin', import.meta.url)); console.time('build');
const w = new World(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); console.timeEnd('build');
console.log('length', w.len.toFixed(0), 'river water', w.riverY.toFixed(2), 'bridge', w.bridge);
let minR = 1e9; for (let i = 20; i < w.ns - 20; i++) { const c = Math.abs(w.tx[i - 10] * w.tz[i + 10] - w.tz[i - 10] * w.tx[i + 10]); minR = Math.min(minR, 20 * 0.2 / Math.max(c, 1e-9)); } console.log('tightest radius', minR.toFixed(1));
for (let s = 0; s < w.len; s += 25) { const p = w.at(s); console.log(String(s).padStart(5), 'dem', w.demAt(p.x, p.z).toFixed(1), 'track', w.gridH(s, 0).toFixed(2), 'grade', ((w.pathY(s + 2) - w.pathY(s - 2)) / 4 * 100).toFixed(0) + '%', 'cross', [-12, -6, -3, -0.76, 0, 0.76, 3, 6, 12].map((d) => (w.gridH(s, d) - w.gridH(s, 0)).toFixed(2)).join(' '), 'soft', w.bil(w.soft, s, 0.76).toFixed(2)); }
