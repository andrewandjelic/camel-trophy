/* Sound, the game's side: loads the engine recording and the sound thread, and passes on what hear() reports every frame. */
import { PLAIN, ANDES, GULF } from './world.js'; import { BY } from './lines.js'; import { even } from './voices/radio.js';
/** The engine recording. Fetched and decoded while the game loads, at its own sample rate, so that nothing shifts against the cycle marks. */
export async function recording() {
  const get = async (f) => { const r = await fetch(new URL(`../assets/engine/${f}`, import.meta.url)); if (!r.ok) throw new Error(`${f} is missing (${r.status})`); return r; };
  const [m, b] = await Promise.all([get('drive.json').then((r) => r.json()), get('drive.flac').then((r) => r.arrayBuffer())]); return { ...m, x: (await new OfflineAudioContext(1, 1, m.sr).decodeAudioData(b)).getChannelData(0) };
}

export class Sound {
  /** Make it in a click or key press: browsers only let sound start there. */
  constructor() { this.c = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000, latencyHint: 'interactive' }); this.c.resume(); }
  async start(rec) {
    const c = this.c; await c.audioWorklet.addModule(new URL('./voices.js', import.meta.url));
    const n = new AudioWorkletNode(c, 'camel', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [2, 2], processorOptions: { rec, seed: (Math.random() * 1e6) | 0, land: PLAIN ? 'plain' : ANDES ? 'high' : GULF ? 'north' : '' } }); n.onprocessorerror = (e) => console.error('sound thread stopped', e.message || e);
    this.out = c.createGain(); this.out.connect(c.destination); n.connect(this.out, 0); this.music = c.createGain(); this.music.connect(this.out);      // music: whoever plays a recorded piece connects it here, and the slider for the music rules it
    // the forest: trunks and leaves throw back a dense, dark tail, first echoes after some 12 ms
    const len = Math.round(1.1 * c.sampleRate), ir = c.createBuffer(2, len, c.sampleRate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); let l = 0; for (let i = 0; i < len; i++) { const t = i / c.sampleRate; l += ((Math.random() * 2 - 1) * (Math.random() < 0.05 + t * 4 ? 1 : 0) - l) * (0.08 + 0.42 * Math.exp(-t * 7)); d[i] = t < 0.012 ? 0 : l * Math.exp(-t * 5.5); } }
    const v = c.createConvolver(), g = c.createGain(); v.buffer = ir; g.gain.value = PLAIN ? 0.03 : ANDES ? 0.05 : GULF ? 0.06 : 0.22;      // nothing stands on a plain that could throw her sounds back, and not much in an open wood
     n.connect(v, 1); v.connect(g); g.connect(this.out); this.n = n; if (this.vol) this.volumes(this.vol);
  }
  /** What the crews say on the radio: assets/radio/table.json { sr, files: { team: name }, cuts: { line: [from, to] } } and one file for each of these teams, asked for while the game already runs and handed to the thread as they come. The folder need not be there: then this gives null, and nobody says anything. Returns { sr, cuts, have }, have: the teams that have arrived so far. talk.bin beside it says where the words in them are, for all who stand about and talk (voices/chatter.js). */
  async radio(teams) {
    const at = (f) => fetch(new URL(`../assets/radio/${f}`, import.meta.url)).then((r) => (r.ok ? r : null), () => null), T = await at('table.json').then((r) => r?.json()).catch(() => null); if (!T?.cuts) return null; const have = new Set(), get = async (t) => { try { const b = await (await at(T.files[t])).arrayBuffer(), x = (await new OfflineAudioContext(1, 1, T.sr).decodeAudioData(b)).getChannelData(0), y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.max(-32768, Math.min(32767, x[i] * 32768)); const fit = {}; for (const id in T.cuts) if (BY[id]?.team === t) { await new Promise((r) => setTimeout(r, 25)); fit[T.cuts[id][0]] = [0, 1].map((k) => even(y, ...T.cuts[id], T.sr, k)); } this.n.port.postMessage({ radio: { team: t, x: y, sr: T.sr, fit } }, [y.buffer]); have.add(t); } catch (e) { console.warn(`the voices of ${t} are missing`, e.message); } };
    at('talk.bin').then((r) => r?.arrayBuffer()).then((b) => b && this.n.port.postMessage({ words: b }, [b])).catch(() => {}); (async () => { for (const t of teams) if (T.files[t]) await get(t); })(); return { sr: T.sr, cuts: T.cuts, have };      // one after the other: nobody waits for them. And one line in every other picture is made as loud as the rest, which takes four thousandths of a second
  }
  /** The four volumes of the pause page, { radio, music, engine, land }, each 0 to 1.5. Which voice goes by which of them stands in voices.js. */
  volumes(v) { this.vol = { ...this.vol, ...v }; if (!this.n) return; this.n.port.postMessage({ vol: this.vol }); this.music.gain.setTargetAtTime(this.vol.music, this.c.currentTime, 0.05); }
  update(p) { this.n?.port.postMessage(p); }
  hit(name, a = 1, o = {}) { this.n?.port.postMessage({ hit: name, a, o }); }
  /** slow: seconds it takes to come up, on the first page */
  level(v, slow) { if (!this.out) return; if (slow) this.out.gain.setValueAtTime(0, this.c.currentTime); this.out.gain.setTargetAtTime(v, this.c.currentTime, slow || 0.03); }
  /** stop or go on with the game: the thread sleeps meanwhile */
  /** Browsers keep a page silent until somebody touches it. Whoever has started with the pad hears it from the first touch at the latest. */
  wake() { if (this.on !== false && this.c.state === 'suspended') this.c.resume(); }
  run(on) { if (this.c && on !== this.on) { this.on = on; if (on) this.c.resume(); else this.c.suspend(); } }
}
