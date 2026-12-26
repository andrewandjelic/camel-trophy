/* What there is to do on the last bend below the Abra del Acay, April 1994: five trials along one road, one after the other or in any order, and a hundred points each. After what happened there (design-1994/RECON.md, section 6 and 8): engines that choked and boiled, an edge that had slipped away, a hairpin over nothing, snow in the shade, and at the top four mountains and a camera.
 * main.js keeps time and points as everywhere (S.task, S.score); where each of them begins and what costs points is in here. They are measured in metres of the road (andes.js), the drop is on the left on the way up to the hairpin and on the right after it.
 *   const climb = new Climb({ S, world, truck, foot, cam, stand, say, chat, brief, done, noise, album, store }); climb.update(dt); climb.label(cam) */
import * as THREE from 'three'; import { place, reach, drop, APEX, PASS, SLIDE, SNOW, ICE } from './andes.js'; import { sign, part, rod } from './standing.js';
const BEST = 'ct-best-94', V = new THREE.Vector3(), RAD = Math.PI / 180;
export const TRIALS = [
  { id: 'thin', n: 1, name: 'Thin air', from: 84, to: 238, par: 26, brief: 'Uphill, on half the air. With the foot flat down she chokes on her own smoke, and every black cloud costs ten points. Tap [W] and feel for the pedal: less gives more.', tank: 'Uphill, on half the air. With the foot flat down she chokes on her own smoke, and every black cloud costs ten points. Less gives more.' },
  { id: 'edge', n: 2, name: 'The broken edge', from: SLIDE[0] - 10, to: SLIDE[1] + 10, par: 34, slow: 10, brief: 'Ten metres of the outer edge have slipped away, and there are rocks on the inner side. Creep past, 10 km/h at most, left wheels just on the road. Every wheel over the edge costs twenty points.' },
  { id: 'bend', n: 3, name: 'The hairpin', from: APEX - 20, to: APEX + 20, par: 20, back: true, brief: 'Tighter than she likes to turn, and straight ahead there is nothing but air. Come in wide on the right, turn late. Reversing costs ten points, a wheel over the edge twenty.' },
  { id: 'ice', n: 4, name: 'Snow and ice', from: SNOW[0] - 6, to: SNOW[1] + 6, par: 32, ice: true, brief: 'The snow has stayed in the shade, and a spring has frozen across the road. Keep the right wheels on the gravel, keep her rolling, and stay off the brake: on the ice it costs ten points.' },
  { id: 'peaks', n: 5, name: 'Four mountains', at: PASS, par: 1, brief: 'The pass, 4,895 metres. Stop, get out with [E], and take four pictures: Nevado de Acay, San Miguel, Quewar and Tuzgle. Look at each until the camera clicks.' },
];
/** The mountains one sees from the pass: which way, on the compass, how high they are and how far off, m. */
export const PEAKS = [['Nevado de Acay', 75, 5716, 8400], ['San Miguel', 137, 5705, 15800], ['Quewar', 286, 6130, 52000], ['Tuzgle', 330.5, 5486, 49400]].map(([name, b, h, far]) => ({ name, a: (b - 230) * RAD, h, far }));      // a: seen from above, from +x to +z. x points to 230 degrees

export class Climb {
  constructor(o) { Object.assign(this, o); this.list = TRIALS; this.shot = new Set(); this.build(); this.page(); this.reset(); }
  reset() { this.run = null; this.u = 14; this.was = 14; this.v = 0; this.near = 0; this.shot.clear(); this.hold = 0; this.top = false; this.said = false; this.mark(); }
  /** Where the summit stands in the world of the game: as far off as it is drawn (puna.js, peaks). */
  summit(q, eye) { const r = 5200; return V.set(eye.x + r * Math.cos(q.a), eye.y + r * Math.tan((q.h - 4957 - q.far * q.far / 12742000 * 0.87) / q.far), eye.z + r * Math.sin(q.a)); }

  /** Every step of the game while one drives or walks. */
  update(dt) {
    const { S, truck: T } = this, s = T.p[0], d = -T.p[2], q = this.world.on(s, d, 12); this.was = this.u; if (S.task) S.task.t += dt; if (q) { this.u = q.u; this.v = q.v; this.near = Math.abs(q.v); } else this.near = 99; const u = this.u, drive = S.mode === 'drive';
    if (!this.run && q) for (const p of TRIALS) { const a = p.at ? p.at - 34 : p.from - 24; if (!(p.id in S.score) && !S.said.has('b' + p.id) && u > a && u < (p.to ?? p.at + 30) && drive) { S.said.add('b' + p.id); this.brief(p); } if (p.from && drive && T.speed > 0.2 && this.was <= p.from && u > p.from && u < p.from + 3) { this.begin(p); break; } }
    if (this.run) this.rules(dt, this.run, q);
    if (q && !this.top && Math.abs(u - PASS) < 9) { this.top = true; if (!this.run) this.say('Abra del Acay, 4,895 metres above the sea. You have made it up. Stop, and look round.', 6); }
    this.photo(dt);
  }
  begin(q) { const { S } = this; this.run = { q, soot: 0, calm: 0, off: 0, back: 0, over: 0 }; S.task = { stage: q, t: 0, pen: 0 }; this.stand.again(q.id); this.say('Go!', 1.6); }
  /** What costs points, and where it ends. */
  rules(dt, r, q) {
    const { S, truck: T } = this, p = r.q, u = this.u, fine = (n, text) => { S.task.pen += n; this.say(text, 2.6); }; for (const k of ['calm', 'over', 'cold']) r[k] = (r[k] || 0) - dt;
    if (!q) { if ((r.off += dt) > 2.5) { this.run = null; S.task = null; this.say('That is off the road. The clock is stopped: go back to the yellow flags and try it again.', 5); } return; } r.off = 0;
    if (p.id === 'thin' && T.eng.opacity > 0.6 && T.input.throttle > 0.4 && (r.soot += dt) > 1.6) { r.soot = 0; fine(10, 'Black smoke. Ten points.'); } if (p.id === 'thin' && T.boil > 0.5 && !r.boiled) { r.boiled = true; fine(30, 'Boiling. Thirty points.'); }
    if (p.slow && T.speed * 3.6 > p.slow + 1 && r.calm < 0) { r.calm = 1.8; fine(10, `Faster than ${p.slow} km/h: the ground shakes loose. Ten points.`); }
    if (p.back) { const b = T.gear < 0 && T.speed < -0.15; if (b && !r.back) fine(10, 'Back and forth: ten points.'); r.back = b; }
    if (p.ice && T.input.brake > 0.3 && Math.abs(T.speed) > 0.6 && r.cold < 0 && this.wheels().some((W) => W.k && this.world.glass[W.k] > 120)) { r.cold = 2.5; fine(10, 'Brakes on the ice. Ten points.'); }
    if (p.id !== 'thin' && r.over < 0 && this.wheels().some((W) => W.v * drop(W.u) > reach(W.u)[0] + 0.12)) { r.over = 2.2; fine(20, 'A wheel over the edge! Twenty points.'); }
    if (u > p.to && this.was <= p.to + 3) { this.run = null; const L = TRIALS.filter((k) => !(k.id in S.score) && k !== p); const best = S.score[p.id] || 0; this.done(L.length ? ` Next: ${L[0].name}.` : ''); if (best > S.score[p.id]) S.score[p.id] = best; this.sum(); this.mark(); } else if (u < p.from - 12) { this.run = null; S.task = null; this.say('Back at the flags. The clock starts again when you cross them.', 3.5); }
  }
  /** Where each wheel stands: metre of the road, how far to the left of its middle, and the square of the ground. */
  wheels() { const W = this.world, T = this.truck; return (T.track ? T.track.side.flatMap((q) => q.wheels) : T.wheel).filter((w) => w.contact).map((w) => { const q = W.on(w.c[0], -w.c[2], 9); return { u: q ? q.u : this.u, v: q ? q.v : 0, k: W.cell(w.c[0], -w.c[2]) }; }); }

  // ---------- at the pass ----------
  /** On foot at the top: whoever looks at one of the four for a second takes its picture, the truck in front of it. */
  photo(dt) {
    const { S, foot: f, cam, album } = this, W = this.world, here = S.mode === 'foot' && Math.hypot(f.x - this.sill.x, f.z - this.sill.z) < 34; this.up = here; if (!here || album.left || this.shot.size === 4) { this.hold = 0; return; } cam.getWorldDirection(V); const yaw = Math.atan2(V.z, V.x); let best = null, off = 5 * RAD; for (const p of PEAKS) { const a = Math.abs(Math.atan2(Math.sin(p.a - yaw), Math.cos(p.a - yaw))); if (a < off && !this.shot.has(p.name)) { off = a; best = p; } }
    if (best !== this.eye) { this.eye = best; this.hold = 0; } if (!best || (this.hold += dt) < 0.9) return; this.hold = 0; const T = this.truck, far = Math.hypot(T.p[0] - this.sill.x, T.p[2] - this.sill.z) > 40; if (S.day.high < 1) { if (!this.dim) this.say('Too dark for a picture. Wait for the sun.', 4); this.dim = true; return; } this.dim = false;
    this.shot.add(best.name); S.score.peaks = 25 * this.shot.size; this.noise('shutter', 1.7, null, { g: 1 }); album.view(best.a, far ? { x: f.x, z: f.z } : { x: T.p[0], z: T.p[2] }, `${best.name}, ${best.h.toLocaleString('en-US')} m`, (x, z) => W.height(x, z)); const n = 4 - this.shot.size; this.say(n ? `${best.name}. ${n} to go.` : 'All four, on a clear day. That does not happen often up here.', 4.5); if (!n) this.sum(); this.mark();
  }
  /** What all of them come to, once every one has been driven. */
  sum() { const { S } = this; if (this.said || !TRIALS.every((q) => q.id in S.score) || this.shot.size < 4) return; this.said = true; const n = TRIALS.reduce((a, q) => a + S.score[q.id], 0), was = +this.store(BEST) || 0; if (n > was) this.store(BEST, n); this.later = [`The climb: ${n} of 500 points. ${was ? (n > was ? `Your best so far, it was ${was}.` : `Your best is still ${was}.`) : 'The road to San Antonio is closed by snow; everything here can be driven again.'}`, 7]; }
  title() { const { S } = this; if (this.later && !(S.sayT > 0)) { this.say(...this.later); this.later = null; } const m = Math.round((PASS - this.u) / 10) * 10; return this.up ? `${this.shot.size} of 4 mountains` : m > 20 ? `${m} m to the pass` : 'Abra del Acay, 4,895 m'; }
  /** Names over the mountains, for whoever stands at the pass. */
  label(w, h) {
    const on_ = this.up && this.S.mode === 'foot' && !this.album.left; this.tags.hidden = !on_; if (!on_) return; const { cam } = this; PEAKS.forEach((p, i) => { const e = this.tag[i], q = this.summit(p, cam.position).project(cam), k = q.z < 1 && Math.abs(q.x) < 1.05; e.hidden = !k; if (!k) return; e.style.transform = `translate(${((q.x + 1) / 2 * w).toFixed(1)}px, ${((1 - q.y) / 2 * h).toFixed(1)}px)`; e.classList.toggle('done', this.shot.has(p.name)); e.classList.toggle('aim', p === this.eye && !this.shot.has(p.name)); });
  }
  page() {
    const css = document.createElement('style'), mk = (t, c, to) => { const e = document.createElement(t); if (c) e.className = c; to.append(e); return e; }; css.textContent = `.peaks { position: fixed; inset: 0; pointer-events: none; overflow: hidden; } .peaks > div { position: absolute; left: 0; top: 0; } .peaks span { position: absolute; left: 0; bottom: 2.9rem; transform: translateX(-50%); white-space: nowrap; font: 600 .98rem/1.25 var(--text); text-align: center; color: #fff8e6; text-shadow: 0 1px 3px rgb(0 0 0 / .75); } .peaks small { display: block; font-weight: 500; font-size: .82rem; opacity: .85; } .peaks i { position: absolute; left: 0; bottom: .45rem; width: 1px; height: 2.2rem; background: rgb(255 248 230 / .8); } .peaks .aim span { color: var(--sand); } .peaks .done { opacity: .5; }
      #pause .climb { position: fixed; right: 1.4rem; top: 1.4rem; width: min(26rem, 100vw - 40rem); display: grid; grid-template-columns: auto 1fr auto; gap: .35rem .8rem; padding: .8rem 1.1rem; border-radius: 8px; background: rgb(16 15 11 / .62); pointer-events: none; } #pause .climb b { color: var(--sand); } #pause .climb em { font-style: normal; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; } #pause .climb .no { opacity: .55; font-weight: 400; } @media (max-width: 960px), (max-height: 420px) { #pause .climb { display: none; } }`; document.head.append(css);
    this.tags = mk('div', 'peaks', document.getElementById('hud')); this.tags.hidden = true; this.tag = PEAKS.map((p) => { const e = mk('div', '', this.tags), t = mk('span', '', e); t.append(p.name); mk('small', '', t).textContent = `${p.h.toLocaleString('en-US')} m`; mk('i', '', e); return e; }); this.table = mk('div', 'climb', document.getElementById('pause')); this.mark();
  }
  mark() { if (!this.table) return; const { S } = this; this.table.replaceChildren(...TRIALS.flatMap((q) => { const p = S.score?.[q.id]; return [['b', q.n], ['span', q.name], ['em', p === undefined ? 'open' : p, p === undefined ? 'no' : '']].map(([t, x, c]) => { const e = document.createElement(t); e.textContent = x; if (c) e.className = c; return e; }); })); }

  // ---------- on the ground ----------
  build() {
    const st = this.stand, side = (u, m) => { const p = place(u, m); return [p.s, p.d, p.yaw]; }; for (const q of TRIALS) if (q.from) { st.paint('n' + q.n, 512, 256, sign(q.n, q.name));
      for (const [u, tone] of [[q.from, 0], [q.to, 1]]) for (const e of [1, -1]) { const m = e * drop(u) > 0 ? reach(u)[0] + 0.32 : reach(u)[1] + 0.55, [s, d, yaw] = side(u, e * m); st.flag(s, d, { h: 2.2, yaw: yaw + Math.PI / 2 * e, size: 1.1, tone, of: q.id }); }
      { const [s, d, yaw] = side(q.from - 1.2, -drop(q.from) * (reach(q.from)[1] + 1.15)); st.board('n' + q.n, s, d, { yaw: yaw - Math.PI / 2 + 0.35 * drop(q.from), size: 0.92, of: q.id }); } }
    // the signs of 1994: a white one on a post, and a black one that leans at its foot
    const text = (rows, back, ink) => (g, w, h) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, z] of rows) { g.font = `700 ${z}px "DIN Condensed","Arial Narrow",Arial,sans-serif`; g.fillText(t, w / 2, h * y, w - 60); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 3 ? '120,92,66' : '40,34,30'},${0.04 + 0.10 * ((i * 0.618) % 1)})`; const r = 2 + 16 * ((i * 0.377) % 1) ** 3; g.beginPath(); g.ellipse(w * ((i * 0.7548) % 1), h * ((i * 0.5698) % 1), r, r * 0.8, 0, 0, 7); g.fill(); } };
    st.paint('altura', 320, 500, text([['ALTURA', 0.16, 78], ['4895 M', 0.34, 88], ['SOBRE', 0.52, 70], ['NIVEL DEL', 0.68, 66], ['MAR', 0.84, 74]], '#eceae2', '#1c1c1c')); st.paint('abra', 480, 290, text([['ABRA', 0.30, 96], ['EL ACAY', 0.68, 96]], '#1d1d1e', '#e9e6dc')); st.paint('rear', 64, 64, (g, w, h) => { g.fillStyle = '#8b8a85'; g.fillRect(0, 0, w, h); });
    const plate = (w, h, y, z, tilt, cell) => { const a = new THREE.PlaneGeometry(w, h), b = new THREE.PlaneGeometry(w, h); b.rotateY(Math.PI); for (const g of [a, b]) { if (tilt) g.rotateX(-tilt); g.translate(0, y, z); } return [part(a, cell), part(b, 'rear')]; }; { const [s, d, yaw] = side(PASS - 3, -drop(PASS) * 3.7); st.put('board', s, d, [...plate(0.49, 0.77, 1.62, 0.045, 0, 'altura'), ...rod(2.0, 0.034, 0.032, 'stake', { foot: 0.4 })], { yaw: yaw - Math.PI / 2 - 0.55, h: 2.0, feet: [0], r: 0.4, flat: true, most: 7, give: 0.15, lean: 0.03 }); const [s2, d2] = side(PASS - 3.55, -drop(PASS) * 3.62); st.put('board', s2, d2, plate(0.75, 0.45, 0.24, 0.10, 0.42, 'abra'), { yaw: yaw - Math.PI / 2 - 0.5, h: 0.45, feet: [-0.3, 0, 0.3], r: 0.4, flat: true, most: 9, give: 0.5, lean: 0 }); }
    // where the road leaves the land: a bar on two drums, below because one has come from there, above because of the snow
    for (const [k, u, big, small] of [['below', 3, 'LA POMA', '46 km'], ['above', PASS + 74, 'CLOSED', 'Snow. San Antonio 45 km']]) { st.paint(k, 512, 256, sign(big, small)); const p = place(u), c = Math.cos(p.yaw), n = Math.sin(p.yaw), at = (e, f = 0) => [p.s - n * e + c * f, p.d + c * e + n * f], L = [-2.05, 2.05].map((e) => st.drum(...at(e), { of: k })); st.bar(p.s, p.d, L, { l: 4.9, of: k }); const e = -drop(u) * 2.9; st.board(k, ...at(e, k === 'below' ? 0.3 : -0.3), { yaw: p.yaw + (k === 'below' ? Math.PI / 2 : -Math.PI / 2), size: 1.1, of: k }); }
    const p = place(PASS); this.sill = { x: p.s, z: -p.d };
  }
}
