/* The pass, 1994: three trucks of the convoy have been waiting up there, noses towards whoever comes up, and when she comes over the last rise for the first time they answer one after the other: headlamps twice and a short horn ('toot'). From dusk on their side lamps burn, and one sees them from far down the road.
 * No lamp of three.js: the glass of their own lamps glows (lights() in defender.js), and a glare lies before it, one drawing call with the shader of the lamps of 1991 (road/glow.js), and only while there is something to see. When, how long, how bright: ASSUMED.
 *   const greet = new Greet({ S, scene, noise, cars: () => [model, ...] }); greet.reset(); greet.update(dt, metre of the road, S.day, cam.position) */
import * as THREE from 'three'; import { PASS, place } from './andes.js'; import { Air } from './road/glow.js';
const FROM = PASS - 41, TO = PASS + 6, GAP = 0.42, ON = [[0, 0.17], [0.31, 0.50]], P = new THREE.Vector3(), HOME = place(PASS + 21, 3.1);      // FROM: where one sees all three. GAP: s between one truck and the next. ON: when the lamps of each are lit, s. HOME: where the Dutch truck stands up there (park() in main.js): as long as it is anywhere else, dead in the snow, ahead of her or before her bumper (ned94.js), it greets nobody, and whoever shoves it up to the pass gets the horns of those behind her instead
export class Greet {
  constructor(o) { Object.assign(this, o); this.reset(); }
  reset() { this.t = -1; this.done = false; this.state = null; this.told = 0; }
  update(dt, u, D, eye) {
    { const q = this.cars().at(-1).root.position; if (Math.hypot(q.x - HOME.s, q.z + HOME.d) > 5) { if (u > FROM && u < TO) this.done = true; this.t = -1; this.state = null; if (this.air) this.air.mesh.visible = false; return; } } const dusk = D.dark > 0.5, L = this.cars(), go = this.S.mode === 'drive'; if (!this.done && this.t < 0 && u > FROM && u < TO && go) { this.t = 0; this.done = true; } if (this.air) this.air.mesh.visible = (this.t >= 0 || dusk) && Math.abs(eye.x - L[0].root.position.x) < 320;
    if (this.t < 0) { if (this.state !== dusk) { this.state = dusk; L.forEach((m, i) => this.set(m, i, dusk ? 1 : 0, dusk)); } return; }
    this.t += dt; L.forEach((m, i) => { const t = this.t - i * GAP; if (t < 0) return; if (this.told <= i) { this.told = i + 1; const p = m.root.position; this.noise('toot', 0.8, [p.x, p.y + 0.4, p.z], { n: i }); } this.set(m, i, ON.some(([a, b]) => t >= a && t < b) ? 2 : dusk ? 1 : 0, dusk); }); if (this.t > L.length * GAP + 0.6) { this.t = -1; this.state = null; }
  }
  /** how: 0 dark, as they stand there by day, 1 side lamps and tail lamps, 2 a flash of the headlamps. */
  set(m, i, how, dusk) {
    m.lights(how > 1 ? 1 : 0, 0); if (how > 1) m.m.lens.emissiveIntensity = 8; else if (how) { m.m.clear.emissiveIntensity = 1.6; m.m.red.emissiveIntensity = 0.45; }
    if (!how && !this.air) return; const A = (this.air ||= this.glare()).q.A, [size, k] = how > 1 ? [1.55, dusk ? 1.1 : 2.1] : how ? [0.36, 0.20] : [0, 0]; this.lens(m).forEach((p, j) => { const o = 16 * (2 * i + j); A.array.set([p[0], p[1], p[2], 5, size, 0.5, k, 0], o); }); A.needsUpdate = true;
  }
  /** Where the glass of its two headlamps is. */
  lens(m) { const o = m.shell.children.find((q) => q.name === 'lens'), g = o?.geometry.attributes.position; if (!g) return []; o.updateWorldMatrix(true, false); const S = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i < g.count; i++) { P.fromBufferAttribute(g, i); if (P.z < 1) continue; const s = S[P.x > 0 ? 0 : 1]; s[0] += P.x; s[1] += P.y; s[2] += P.z; s[3]++; } return S.filter((s) => s[3]).map((s) => P.set(s[0] / s[3], s[1] / s[3], s[2] / s[3] + 0.03).applyMatrix4(o.matrixWorld).toArray()); }
  glare() { const none = { s: 0, d: 0, y: -1e4, g: -1e4, s0: 0, d0: 0 }, a = new Air({ uT: { value: 0 }, uHour: { value: 12 } }, [], Array(6).fill(none)); for (let i = 0; i < 12; i++) a.q.A.array[8 * i + 4] = 0; this.scene.add(a.mesh); return a; }
}
