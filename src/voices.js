/* The sound thread. One object per family of sounds; this file mixes them, hands them to the cab (voices/cab.js) when you sit inside, and keeps the peaks in range.
 * Runs as an AudioWorklet in the game and as a plain module in Node (tools/test_sound.mjs). */
import Engine from './voices/engine.js'; import Motor from './voices/motor.js'; import Gearbox from './voices/gearbox.js'; import Metal from './voices/metal.js'; import Mud from './voices/mud.js'; import Water from './voices/water.js'; import Rain from './voices/rain.js'; import Wild from './voices/wild.js'; import Plains from './voices/plains.js'; import High from './voices/high.js'; import North from './voices/north.js'; import Outboard from './voices/outboard.js'; import Gear from './voices/gear86.js'; import Railway from './voices/railway.js'; import Armour from './voices/armour.js'; import Wiper from './voices/wiper.js'; import Air from './voices/air.js'; import Beasts, { Llamas } from './voices/beasts.js'; import Passing from './voices/passing.js'; import Shutter from './voices/shutter.js'; import Knocks from './voices/knocks.js'; import Marks from './voices/marks.js'; import Surf from './voices/surf.js'; import Fires from './voices/fires.js'; import Folk from './voices/folk.js'; import Throat from './voices/throat.js'; import Rhino from './voices/rhino.js'; import Column from './voices/column.js'; import Crowd from './voices/crowd.js'; import Radio from './voices/radio.js'; import Cab from './voices/cab.js';
import Haul from './voices/haul.js';      // the horns that lead the chain of 1994

export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class Mixer {
  /** land: 'plain' puts the dry savannah round her in place of the forest, 'high' the bare Andes, 'north' the north of Australia, with the feet of the wallabies */
  constructor(sr, rec, seed = 1, land = '') {
    this.near = [Engine, Gearbox, Metal, Mud, Water].map((V, i) => (rec || i) && new V(sr, rng(seed * 101 + i), rec)).filter(Boolean); this.near.push(new Motor(sr, rng(seed * 101 + 9)), new Armour(sr, rng(seed * 101 + 10)), new Air(sr, rng(seed * 101 + 11)), new Column(sr, rng(seed * 101 + 13), rec), new Crowd(sr, rng(seed * 101 + 14)), new Throat(sr, rng(seed * 101 + 15))); this.still = {}; this.ice = land === 'high'; this.far = [Rain, { plain: Plains, high: High, north: North }[land] || Wild, Wiper, ...(land === 'plain' ? [Beasts, Passing, Shutter, Surf, Folk, Rhino] : land === 'high' ? [Shutter, Railway, Llamas, Surf, Fires] : land === 'north' ? [Shutter, Surf, Outboard, Gear, Folk, Beasts] : []), Knocks, Marks, ...(land === 'plain' || land === 'north' ? [] : [Folk]), Radio].map((V, i) => new V(sr, rng(seed * 101 + 50 + i))); this.all = [...this.near, ...this.far]; this.radio = this.far.at(-1);
    if (land === 'high') { const q = new Haul(sr, rng(seed * 101 + 90)); this.far.splice(-1, 0, q); this.all.push(q); }      // before the radio, which stays the last
    const two = () => [new Float32Array(128), new Float32Array(128)]; this.o = two(); this.c = two(); this.x = two(); this.f = two(); this.e = new Float32Array(128); this.cab = new Cab(sr, rng(seed * 101 + 12)); this.sits = false; this.sr = sr; this.r = null; this.loud = 1; this.calm = {};      // x: the engine as it sounds outside, e: at the bulkhead, f: under the floor: only while somebody sits in the cab
  }
  /** The door is the recorded one, so the metalwork leaves it alone; and what cracks in the Andes is ice (railway.js) and not a trunk. */
  hit(name, a, o) { const C = name === 'door' ? Engine : name === 'crack' && this.ice ? Railway : null; for (const v of this.all) if (!C || v instanceof C) v.hit?.(name, a, o); }
  /** out: what reaches you. send: what the forest throws back (the truck's sounds only). p.rest: a menu is open. The truck and all that works on her stop where they are and go quiet, and the land goes on by itself, so many times as loud: with nothing in front of it, it can come closer */
  render(out, send, n, p) {
    const want = p.rest ? 1 : 0, r0 = this.r ?? want, r = this.r = want > r0 ? Math.min(1, r0 + n / this.sr / 0.15) : Math.max(0, r0 - n / this.sr / 0.08), still = r0 >= 1 && r >= 1; if (p.rest) this.loud = p.rest;      // r: how far she has gone quiet
    const { o, c, x, e, f, cab } = this, here = !!(p.cab || p.hatch), sits = here || cab.k + cab.j > 0.006; for (const b of [...o, ...c]) b.fill(0);
    if (sits) { x[0].fill(0); x[1].fill(0); f[0].fill(0); f[1].fill(0); e.fill(0); if (here) { this.inside = p.cab; this.hatch = p.hatch; } else p = { ...p, cab: this.inside, hatch: this.hatch }; } else if (this.sits) cab.leave(); this.sits = sits;      // whoever has just left the cab hears it fade: until then the voices play on in there
    if (p.motor) { /* the recorded engine is off while another one runs */ Object.assign(this.still, p); this.still.on = this.still.crank = 0; } if (!still) for (const v of this.near) if (!((p.track || p.convoy && !sits && !p.gear && Math.abs(p.v) < 0.3) && v instanceof Gearbox)) { const run = v instanceof Engine || v instanceof Motor; v.render(sits && run ? x : o, sits && v instanceof Mud ? f : c, n, p.motor && v instanceof Engine ? this.still : p, sits ? e : null); }
    if (!still && (r0 > 0 || r > 0)) for (const b of [...o, ...c, ...x, ...f, e]) for (let i = 0; i < n; i++) b[i] *= 1 - r0 - (r - r0) * i / n;
    const land = r > 0 ? Object.assign(this.calm, p, { on: 0, throttle: 0, load: 0, v: 0, others: null, train: null }) : p;
    for (let h = 0; h < 2; h++) if (sits) for (let i = 0; i < n; i++) send[h][i] = (o[h][i] + x[h][i]) * (1 - 0.85 * cab.k); else for (let i = 0; i < n; i++) send[h][i] = o[h][i]; for (const v of this.far) v.render(o, c, n, land);
    if (sits) cab.mix(out, o, x, e, f, c, n, p, here); else for (let h = 0; h < 2; h++) { const x = o[h], y = c[h], d = out[h]; for (let i = 0; i < n; i++) { let m = x[i] + y[i]; const a = Math.abs(m); if (a > 0.6) m = Math.sign(m) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); d[i] = m; } }
    if (r > 0) { const g = 1 + (this.loud - 1) * r; for (const d of out) for (let i = 0; i < n; i++) d[i] *= g; }
  }
}

if (typeof registerProcessor === 'function') registerProcessor('camel', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.m = new Mixer(sampleRate, o.processorOptions.rec, o.processorOptions.seed, o.processorOptions.land); this.port.onmessage = ({ data }) => { if (data.hit) this.m.hit(data.hit, data.a, data.o); else if (data.radio) this.m.radio.load(data.radio); else this.p = data; }; }
  process(_, [out, send]) { if (this.p) this.m.render(out, send, out[0].length, this.p); return true; }
});
