/* The sound thread. One object per family of sounds; this file mixes them, puts the open air behind the cab wall when you sit inside, and keeps the peaks in range.
 * Runs as an AudioWorklet in the game and as a plain module in Node (tools/test_sound.mjs). */
import Engine from './voices/engine.js'; import Motor from './voices/motor.js'; import Gearbox from './voices/gearbox.js'; import Metal from './voices/metal.js'; import Mud from './voices/mud.js'; import Water from './voices/water.js'; import Rain from './voices/rain.js'; import Wild from './voices/wild.js'; import Plains from './voices/plains.js'; import Armour from './voices/armour.js'; import Wiper from './voices/wiper.js'; import Air from './voices/air.js'; import Beasts from './voices/beasts.js'; import Passing from './voices/passing.js'; import Shutter from './voices/shutter.js'; import Knocks from './voices/knocks.js'; import Surf from './voices/surf.js'; import Folk from './voices/folk.js'; import Rhino from './voices/rhino.js';

export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class Mixer {
  /** land: 'plain' puts the dry savannah round her in place of the forest */
  constructor(sr, rec, seed = 1, land = '') {
    this.near = [Engine, Gearbox, Metal, Mud, Water].map((V, i) => (rec || i) && new V(sr, rng(seed * 101 + i), rec)).filter(Boolean); this.near.push(new Motor(sr, rng(seed * 101 + 9)), new Armour(sr, rng(seed * 101 + 10)), new Air(sr, rng(seed * 101 + 11))); this.still = {}; this.far = [Rain, land === 'plain' ? Plains : Wild, Wiper, ...(land === 'plain' ? [Beasts, Passing, Shutter, Surf, Folk, Rhino] : []), Knocks].map((V, i) => new V(sr, rng(seed * 101 + 50 + i))); this.all = [...this.near, ...this.far];
    const two = () => [new Float32Array(128), new Float32Array(128)]; this.o = two(); this.c = two(); this.k = 0; this.kc = 1 - Math.exp(-1 / (0.04 * sr));
    // the cab wall: dull above some 160 Hz, with the boom of the box near 82 Hz
    const w = 2 * Math.PI * 82 / sr, al = Math.sin(w) / 1.6, a0 = 1 + al / 1.41; this.kw = 1 - Math.exp(-2 * Math.PI * 260 / sr); this.b = [(1 + al * 1.41) / a0, -2 * Math.cos(w) / a0, (1 - al * 1.41) / a0, (1 - al / 1.41) / a0]; this.z = [new Float64Array(4), new Float64Array(4)];
  }
  /** The door is the recorded one, so the metalwork leaves it alone. */
  hit(name, a, o) { for (const v of this.all) if (name !== 'door' || v instanceof Engine) v.hit?.(name, a, o); }
  /** out: what reaches you. send: what the forest throws back (the truck's sounds only) */
  render(out, send, n, p) {
    const { o, c, b, kw } = this; for (const x of [...o, ...c]) x.fill(0); if (p.motor) { /* the recorded engine is off while another one runs */ Object.assign(this.still, p); this.still.on = this.still.crank = 0; } for (const v of this.near) if (!(p.track && v instanceof Gearbox)) v.render(o, c, n, p.motor && v instanceof Engine ? this.still : p);
    for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) send[h][i] = o[h][i] * (1 - 0.85 * this.k); for (const v of this.far) v.render(o, c, n, p);
    let k = this.k; for (let h = 0; h < 2; h++) { const z = this.z[h], x = o[h], y = c[h], d = out[h]; k = this.k; for (let i = 0; i < n; i++) {
      k += ((p.cab ? 1 : 0) - k) * this.kc; const v = x[i]; z[0] += (v - z[0]) * kw; z[1] += (z[0] - z[1]) * kw; const s = 0.55 * z[1] + 0.32 * z[0] + 0.05 * v, q = b[0] * s + z[2]; z[2] = b[1] * s - b[1] * q + z[3]; z[3] = b[2] * s - b[3] * q;
      let m = v * (1 - k) + q * k + y[i]; const e = Math.abs(m); if (e > 0.6) m = Math.sign(m) * (0.6 + 0.38 * Math.tanh((e - 0.6) / 0.38)); d[i] = m; } for (let i = 0; i < 4; i++) if (Math.abs(z[i]) < 1e-15) z[i] = 0; }
    this.k = k;
  }
}

if (typeof registerProcessor === 'function') registerProcessor('camel', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.m = new Mixer(sampleRate, o.processorOptions.rec, o.processorOptions.seed, o.processorOptions.land); this.port.onmessage = ({ data }) => { if (data.hit) this.m.hit(data.hit, data.a, data.o); else this.p = data; }; }
  process(_, [out, send]) { if (this.p) this.m.render(out, send, out[0].length, this.p); return true; }
});
