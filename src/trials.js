/* What there is to do on the savannah: seven trials, in whatever order one likes, and a gate in the east where the road to Burundi leaves and the day is added up. main.js keeps time and points as on the trail (S.task, S.score);
 * what begins where, what one sees of it on the ground, on the map and on the screen, and the flags along the edge of the area are in here.
 * A trial that is driven is a course: a line with a beginning and an end. The clock starts as she crosses the one and stops as she crosses the other. */
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smooth, HALF } from './world.js'; import { SIZE, HEAP, BANK, korongo, half } from './savannah.js'; import { canvas } from './defender.js';
/** id, number, name; legs: pieces of ways, from and to in metres of them, or gates: [s, d] of the middle of each; past: what has to be driven over on the way, [metres of it, half its width, what it is]; par: seconds for full points. */
export const TRIALS = [
  { id: 'rain', n: 1, name: 'Race the rain', legs: [['flat', 15, 116]], par: 24, brief: 'A hundred metres of black cotton soil, and here comes the rain. After an hour of it the soil is soap, a little later it is glue. Take a run, keep her rolling, and do not stop.' },
  { id: 'task', n: 2, name: 'The palm flat', legs: [['task', 64, 172]], past: [[HEAP.u, 3.4, 'the trunks'], [BANK.u, 3.5, 'the bank']], par: 12, brief: 'A special task against the clock. Over the heap of palm trunks, then up the bank and off it between the posts. Keep her straight in the air.' },
  { id: 'rescue', n: 3, name: 'Team spirit', at: [137, 45], par: 70, brief: 'The Dutch have rolled. Stop two lengths from them, on the side their wheels point to. Press [Q], and your co-driver takes the cable over. Then pull steadily with [T].' },
  { id: 'river', n: 4, name: 'The dry river', legs: [['road', 236, 290]], par: 9, brief: 'Deep sand between two banks. Take a run and keep her rolling. If she sinks, stop at once: [U] lets the tyres down, and then she floats.' },
  { id: 'rock', n: 5, name: 'The rock', legs: [['slab', 6, 68], ['back', 1, 48]], par: 34, brief: 'Bare granite, up one side and down the other. Stop and press [L] for low range, then slowly. She grips better than you think.', tank: 'Bare granite, up one side and down the other. Slowly: your belts grip better than you think.' },
  { id: 'slalom', n: 6, name: 'The slalom', gates: [[392, -28], [399, -41], [391, -54], [403, -66], [418, -61], [431, -50], [441, -40], [439, -28.5], [427, -25], [413, -28]], par: 28, brief: 'Ten gates across the open plain, and back to where you began. Every pole you touch costs ten points, and so does every gate you miss.' },
  { id: 'photo', n: 7, name: 'The photographer', par: 1, brief: 'Four pictures are wanted: zebra, wildebeest, impala and giraffe. Roll up slowly, stop within forty metres, and wait. Whoever hurries only sees them from behind.' },
];
const NAMES = ['Zebras', 'Giraffes', 'Wildebeest', 'Impala'], LANE = 2.1, GATE = 463;      // LANE: half a gate of the slalom, m. GATE: where the road to Burundi leaves

export class Trials {
  /** S, world, truck, ned, scene, shiny: as in main.js. herds: () => the animals. go: what main.js does for it: { say, brief, done (S.task is over), leave (through the gate), storm (an hour of rain, and she stands at that place), click }. poles: main.js keeps those that fall over when touched. */
  constructor(o) {
    Object.assign(this, o); const w = this.world, L = w.lines; this.T = { value: 0 }; this.wet = 110; this.things = []; this.S.score ||= {};      // things: where flags and boards stand, for the photographer. wet: how much rain is in the black soil when that trial begins, s of a downpour. By trying, with somebody who holds [W] down and steers late: up to 110 all three trucks get across, from 118 on they begin to stick, at 170 only at a steady 27 km/h
    for (const q of TRIALS) if (q.legs || q.gates) { const P = q.legs ? q.legs.flatMap(([n, a, b]) => { const T = L[n], R = []; for (let u = a; u <= b; u += 0.5) { const i = clamp(Math.round(u / T.step), 0, T.n); R.push([T.S[i], T.D[i]]); } return R; }) : curve(q.gates); q.P = P; q.at = P[0]; }
    this.road = L.road; this.reset(); this.build(); this.page();
  }
  reset() { this.run = this.start = null; this.was = {}; this.shot = new Set(); this.hold = this.tip = this.stay = 0; this.gone = this.warned = this.ready = this.awake = false; this.bar?.up(); this.mark(); }
  /** Which way a course goes at point i. */
  dir(q, i) { const P = q.P, a = P[clamp(i - 3, 0, P.length - 1)], b = P[clamp(i + 3, 0, P.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  /** Where s, d is seen from point i of a course: how far on, how far to its left. */
  from(q, i, s, d) { const [x, y] = q.P[i], [u, v] = this.dir(q, i); return [(s - x) * u + (d - y) * v, (d - y) * u - (s - x) * v]; }
  open(q) { return !(q.id in this.S.score); }
  begin(q) { if (this.run) this.end(false); if (q.gates || q.past) this.go.raise(); this.run = { q, i: 0, next: 1, left: 0 }; this.ready = false; this.S.task = { stage: q, t: 0, pen: 0 }; this.go.say(q.id === 'rescue' ? 'The clock is running. Do it calmly.' : 'Go!', 2); }
  end(won) { const { S } = this, q = this.run.q, was = S.score[q.id]; this.run = null; if (!won) { S.task = null; if (q.id === 'rain') this.go.clear(); return; } this.go.done(); if (was > S.score[q.id]) S.score[q.id] = was; this.mark(); }
  /** The support crew has fetched her: that ends a course, but not the help for the Dutch. */
  fetched() { const q = this.run?.q; if (!q || q.id === 'rescue') return; this.end(false); this.go.say(`The clock is stopped. Start again at the board with the ${q.n}.`, 6, true); }
  /** Every picture while one drives or walks. s, d: where the truck is; dt in seconds. */
  update(dt, s, d) {
    const { S, truck: t, go, world: w0 } = this, drive = S.mode === 'drive', v = t.speed; if (S.task) S.task.t += dt;
    for (const q of TRIALS) if (q.at && !this.run && !S.said.has('b' + q.id) && Math.hypot(s - q.at[0], d - q.at[1]) < (q.id === 'rescue' ? 24 : 17) && this.open(q)) { S.said.add('b' + q.id); go.brief(q); }
    // a course begins where she crosses its first line, and only forwards. Any of them can be driven again, the best counts; only the rain does not come back for somebody who has beaten it
    const help = this.run?.q.id === 'rescue', left = help && !t.lineSet && !S.saved; if (!this.run || left) for (const q of TRIALS) if (q.P && !(q.id === 'rain' && S.score.rain >= 90)) { const [a, b] = this.from(q, 0, s, d), w = this.was[q.id]; this.was[q.id] = a; if (drive && w <= 0 && a > 0 && a < 3 && Math.abs(b) < 3.6 && v > 0.2) { if (q.id === 'rain' && !this.ready) { const L = w0.lines.flat; if (this.run) this.end(false); go.storm([L.S[2], L.D[2], Math.atan2(L.TD[2], L.TS[2])]); this.was[q.id] = 1; this.ready = true; } else this.begin(q); break; } }
    if (this.ready && !this.run && S.mode !== 'cut') { w0.rained = this.wet; if (Math.hypot(s - TRIALS[0].at[0], d - TRIALS[0].at[1]) > 45) { this.ready = false; go.clear(); } }      // it does not get any wetter while she waits at the line, and clears up when she drives away
    // team spirit: from the moment the cable is on them, whether you sit at the wheel or stand beside it, until they are up or you have given up and driven away
    if (!this.run && this.open(TRIALS[2]) && (S.saved || t.lineSet?.target.truck === this.ned)) this.begin(TRIALS[2]);
    const r = this.run; if (r && r.q.id === 'rescue') { if (S.saved) this.end(true); else if (!t.lineSet && Math.hypot(s - TRIALS[2].at[0], d - TRIALS[2].at[1]) > 40) { this.end(false); go.say('The Dutch are still lying there. You can try again whenever you like.', 5); } }
    else if (r) {
      const P = r.q.P; let e = 1e9, k = r.i; for (let i = Math.max(0, r.i - 30); i < Math.min(P.length, r.i + 40); i++) { const c = Math.hypot(P[i][0] - s, P[i][1] - d); if (c < e) { e = c; k = i; } } r.i = k; r.left = P.length / 2 - k / 2;
      if (r.q.gates) for (; r.next < r.q.gates.length; r.next++) { const g = r.q.gates[r.next], i = P.findIndex((p) => p[0] === g[0] && p[1] === g[1]), [a, b] = this.from(r.q, i, s, d); if (a < 0 || k < i - 14) break; if (Math.abs(b) > LANE) { S.task.pen += 10; go.say('Gate missed. Ten points.', 2.5); } }
      if (r.q.past) for (; r.next <= r.q.past.length; r.next++) { const [u, w, what] = r.q.past[r.next - 1], i = Math.round((u - r.q.legs[0][1]) * 2), [a, b] = this.from(r.q, i, s, d); if (a < 0 || k < i - 14) break; if (Math.abs(b) > w) { S.task.pen += 30; go.say(`You went round ${what}. Thirty points.`, 3.5); } }
      const [a, b] = this.from(r.q, P.length - 1, s, d); if (k > P.length - 30 && a > 0 && Math.abs(b) < 7) this.end(true); else if (e > (r.q.id === 'rock' ? 16 : 24)) { this.end(false); go.say(`That is off the course. The clock is stopped: start again at the board with the ${r.q.n}.`, 6, true); }
    }
    this.photo(dt, s, d); this.barrier(dt);
    // the way out
    const T = this.road, off = Math.abs(d - yAt(T, clamp(s, 0, GATE))), n = TRIALS.length - this.count(), still = n === 1 ? 'One trial is still open' : `${n} trials are still open`; if (drive && !this.run && s > GATE - 34 && s < GATE && off < 9 && !this.warned) { this.warned = true; go.say(n ? `The gate to Burundi. ${still}. To end the day all the same, stop under the banner.` : 'The gate to Burundi. You have done it all: drive through.', 7, true); } if (s < GATE - 45 || off > 20) this.warned = false;
    const out = drive && !this.run && !this.gone && off < 4.2; const was = this.stay; this.stay = out && n && s > GATE - 4 && s < GATE + 4 && Math.abs(v) < 0.3 ? this.stay + dt : 0; if (this.stay > 1 && was <= 1) go.say('Stay under the banner, and the day is over. To go on, drive away.', 4, true); if (n ? this.stay > 5 : out && s > GATE && this.last <= GATE) { this.gone = true; go.leave(); } else if (out && n && s > GATE + 4 && this.last <= GATE + 4) go.say(`${still}. To end the day all the same, stop under the banner.`, 5); this.last = s;      // whoever has left something out has to stop there: nobody ends the day by accident
    if ((this.tip -= dt) < 0) { this.tip = 0.12; this.hint(s, d); }
  }
  /** He takes his picture when she stands near them, they are not running and there is light to see by; rain does not stop him. He keeps quiet for the first metres of the day, while a course is on, and as long as something that matters stands on the screen. */
  photo(dt, s, d) {
    const { S, truck: t, go } = this, q = TRIALS[6], H = this.herds()?.herds; if (!H || this.shot.size === 4) return; if ((this.look = (this.look || 0) - dt) < 0) { this.look = 4; for (let k = 0; k < 4; k++) if (!this.shot.has(k)) this.herds().bring(k); }
    if (!this.awake) { this.start ||= [s, d]; if (Math.hypot(s - this.start[0], d - this.start[1]) < 30) return; this.awake = true; } if (this.run || go.busy()) { this.hold = 0; return; }
    const p = S.mode === 'foot' ? this.foot : { x: t.p[0], z: t.p[2] }, once = (id, text) => { if (!S.said.has(id)) { S.said.add(id); go.say(text, 5); } }, light = S.day.high > 1; let best = null, near = 43, car = 1e9; if (light) S.said.delete('dim');
    for (const h of H) { if (h.kind > 3 || this.shot.has(h.kind) || h.state === 2) continue; let e = 1e9, c = 1e9; for (const a of h.list) { e = Math.min(e, Math.hypot(a.x - p.x, a.z - p.z)); c = Math.min(c, Math.hypot(a.x - t.p[0], a.z - t.p[2])); } if (e < near) { near = e; best = h; car = c; } if (e < 95 && !S.said.has('w' + h.kind) && !(S.briefT > 0)) { S.said.add('w' + h.kind); if (!S.said.has('bphoto')) { S.said.add('bphoto'); go.brief(q); } else go.chat(`${NAMES[h.kind]}. Slowly now, and stop within forty metres.`, 4); } }
    if (!best || Math.abs(t.speed) > 0.4) { this.hold = 0; return; } if ((this.hold += dt) < 1.6) return; this.hold = 0; if (!light) return once('dim', 'Too dark for a picture. Come back after sunrise.'); if (car > 60) return once('car', 'The truck has to be in the picture too. Bring her closer.');
    this.shot.add(best.kind); S.score.photo = 25 * this.shot.size; go.click(best, NAMES[best.kind]); const n = 4 - this.shot.size; go.say(n ? `${NAMES[best.kind]}: a good one. ${n} to go.` : `${NAMES[best.kind]}, and that is all four. The photographer is happy.`, 5); this.mark();
  }
  /** The bar across the closed road in the west: as thick as an arm, so she knocks it off its drums. Whoever has gone past it is turned round soon after. */
  barrier(dt) {
    const B = this.bar, t = this.truck; if (!B.k) { if (Math.abs(t.p[0] - B.s) > 5) return; let hit = false; for (let e = -3; e <= 3 && !hit; e += 0.5) { const q = t.toBody([B.s - t.p[0], 0, -(B.d + e) - t.p[2]]); hit = Math.abs(q[0]) < 0.95 && q[2] < 2.35 && q[2] > -2.45; } if (!hit) return; B.k = 1e-3; B.go = Math.sign(t.v[0]) || -1; this.go.knock([B.s, B.y + 1, -B.d]); this.S.said.add('edge'); this.go.say('Closed. The road to Burundi goes the other way.', 4); }
    if (B.k < 1) { B.k = Math.min(1, B.k + dt * 2); const k = B.k; B.m.position.set(B.s + B.go * 1.7 * k, B.y + 0.98 + (0.07 - 0.98) * k * k, -B.d); B.m.rotation.set(0.10 * Math.sin(k * Math.PI), 0.22 * k, 0); }
  }
  /** What to do next: the nearest trial that is still open, or the gate. n, name, m away, and how far to the left of where she looks (radians). */
  next(s, d) {
    let e = 1e9, b = null; for (const q of TRIALS) if (q.at && this.open(q)) { const c = Math.hypot(q.at[0] - s, q.at[1] - d); if (c < e) { e = c; b = q; } }
    if (!b && this.shot.size < 4) for (const h of this.herds()?.herds || []) if (h.kind < 4 && !this.shot.has(h.kind) && Math.abs(h.z) < HALF && h.x > 0 && h.x < SIZE.len) { const c = Math.hypot(h.x - s, -h.z - d); if (c < e) { e = c; b = { n: 7, name: NAMES[h.kind] + ' for the photographer', at: [h.x, -h.z] }; } }
    b ||= { n: 0, name: 'The gate to Burundi', at: [GATE, yAt(this.road, GATE)] }; const x = b.at[0] - s, y = b.at[1] - d; return { ...b, m: Math.hypot(x, y), turn: Math.atan2(y, x) - this.facing() };
  }
  /** Which way one looks: she, or whoever is out on foot. */
  facing() { const R = this.truck.R, f = this.foot; return this.S.mode === 'foot' ? Math.atan2(-Math.cos(f.yaw), Math.sin(f.yaw)) : Math.atan2(-R[8], R[2]); }
  hint(s, d) {
    const r = this.run, el = this.line, f = this.foot; if (this.S.mode === 'foot') { s = f.x; d = -f.z; } el.box.classList.toggle('run', !!r); if (r) { const g = r.q.gates, P = r.q.P, a = P?.[Math.min(P.length - 1, r.i + 24)] || r.q.at; el.a.style.transform = P ? `rotate(${(-(Math.atan2(a[1] - d, a[0] - s) - this.facing()) * 57.3).toFixed(0)}deg)` : ''; el.a.hidden = !r.q.P; el.t.textContent = r.q.P ? (g ? `Gate ${Math.min(r.next + 1, g.length)} of ${g.length}` : `${Math.max(0, Math.round(r.left))} m to go`) : 'Pull them back on their wheels'; return; }
    const n = this.next(s, d); el.a.hidden = false; el.a.style.transform = `rotate(${(-n.turn * 57.3).toFixed(0)}deg)`; el.t.textContent = `${n.n ? n.n + ' ' : ''}${n.name}, ${n.m < 1000 ? Math.round(n.m / 5) * 5 : 1000} m`;
  }
  get list() { return TRIALS; }
  /** Whether a course runs there. The trucks of the convoy do not stop on one. */
  course(s, d) { return TRIALS.some((q) => q.P && q.P.some((p) => Math.abs(p[0] - s) < 6 && Math.abs(p[1] - d) < 6)); }
  count() { return TRIALS.filter((q) => !this.open(q) && (q.id !== 'photo' || this.shot?.size === 4)).length; }
  title() { return `Trials ${this.count()} of ${TRIALS.length}`; }
  rows() { return TRIALS.map((q) => [q.name, this.S.score[q.id] ?? 'not driven']); }
  /** The road ahead, for the last metres behind the gate: world coordinates of a point m further on. */
  ahead(s, m) { const T = this.road; let i = 0; while (i < T.n && T.S[i] < s + m) i++; return { x: T.S[i], z: -T.D[i] }; }

  // ---------- on the page ----------
  page() {
    const css = document.createElement('style'), mk = (t, c, to) => { const e = document.createElement(t); if (c) e.className = c; to?.append(e); return e; }; css.textContent = `#hud:has(#brief.on) #dayhud { visibility: hidden; } #way { display: flex; align-items: center; gap: .7rem; font: 600 1.12rem/1.2 var(--text); } #way i { flex: none; width: 1.7rem; height: 1.7rem; background: var(--sand); clip-path: polygon(50% 0, 92% 100%, 50% 74%, 8% 100%); transition: transform .12s linear; } .top .right { display: grid; gap: .45rem; justify-items: end; padding: .6rem .9rem .65rem; border-radius: 8px; background: rgb(16 14 9 / .62); }
      #way.run { position: fixed; top: clamp(.8rem, 2.4vw, 1.7rem); left: 50%; transform: translateX(-50%); padding: .55rem 1.1rem .55rem .9rem; border-radius: 8px; background: rgb(16 14 9 / .62); font-size: 1.3rem; } #way.run i { width: 2.3rem; height: 2.3rem; }      /* on a course it moves to the middle, where one looks anyway */
     
      #pause .trials { position: fixed; right: 1.4rem; top: calc(1.4rem + min(44rem, 100vw - 40rem) * .325 + .7rem); width: min(44rem, 100vw - 40rem); display: grid; grid-template-columns: auto 1fr auto auto 1fr auto; gap: .28rem .7rem; padding: .7rem 1rem; border-radius: 8px; background: rgb(16 15 11 / .62); font-size: .95rem; pointer-events: none; } #pause .trials b { color: var(--sand); } #pause .trials em { font-style: normal; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; } #pause .trials .no { opacity: .55; font-weight: 400; } @media (max-width: 960px), (max-height: 520px) { #pause .trials { display: none; } }`; document.head.append(css);
    const task = document.getElementById('task'), box = mk('div', 'right'); task.before(box); box.append(task); const w = mk('span', '', box); w.id = 'way'; this.line = { box: w, a: mk('i', '', w), t: mk('span', '', w) }; this.table = mk('div', 'trials', document.getElementById('pause')); this.mark();
  }
  /** The results, on the pause page and on the map. */
  mark() {
    if (!this.table) return; this.table.replaceChildren(); for (const i of [0, 4, 1, 5, 2, 6, 3]) { const q = TRIALS[i], p = this.S.score[q.id]; for (const [t, x, c] of [['b', q.n], ['span', q.name], ['em', p ?? 'open', p === undefined ? 'no' : '']]) { const e = document.createElement(t); e.textContent = x; if (c) e.className = c; this.table.append(e); } }
    this.chart?.pins?.(TRIALS.filter((q) => q.at).map((q) => ({ n: q.n, s: q.at[0], d: q.at[1], done: !this.open(q) })), TRIALS[5].P);
  }

  // ---------- on the ground ----------
  build() {
    const w = this.world, G = this.group = new THREE.Group(), cane = [], cloth = [], board = [], tin = [], H = (s, d) => w.height(s, -d), stick = (s, d, h, r = 0.02, lean = 0) => { const g = new THREE.CylinderGeometry(r * 0.8, r, h + 0.3, 6); g.translate(0, h / 2 - 0.15, 0); g.rotateZ(lean); g.translate(s, H(s, d), -d); cane.push(g); };
    // a flag: its cloth waves, the more the further from the pole (sway)
    const flag = (s, d, h, a, size = 1, tone = 0) => { stick(s, d, h); this.things.push({ x: s, z: -d, r: 0.45 * size }); const g = new THREE.PlaneGeometry(0.62 * size, 0.40 * size, 5, 2), n = g.attributes.position.count, sway = new Float32Array(n), uv = g.attributes.uv; for (let i = 0; i < n; i++) { sway[i] = uv.getX(i); uv.setXY(i, 0.02 + (uv.getX(i) * 0.46 + tone * 0.5), 0.02 + uv.getY(i) * 0.96); } g.setAttribute('sway', new THREE.BufferAttribute(sway, 1)); g.translate(0.32 * size, h - 0.24 * size, 0); g.rotateY(a); g.translate(s, H(s, d), -d); cloth.push(g); };
    // boards with a number and a name, all painted on one picture: [column, row] of eight
    const sheet = canvas(1024, 1024, (g, W) => { g.fillStyle = '#e9ab18'; g.fillRect(0, 0, W, W); const put = (i, big, small) => { const x = (i % 2) * 512, y = (i >> 1) * 256; g.fillStyle = '#e9ab18'; g.fillRect(x, y, 512, 256); g.strokeStyle = '#17224a'; g.lineWidth = 12; g.strokeRect(x + 14, y + 14, 484, 228); g.fillStyle = '#17224a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 128px "Rockwell","Superclarendon",Georgia,serif'; g.fillText(big, x + 256, y + 98, 460); g.font = '700 46px "Rockwell","Superclarendon",Georgia,serif'; g.fillText(small, x + 256, y + 192, 460); }; for (const q of TRIALS.slice(0, 6)) put(q.n - 1, q.n, q.name); put(6, 'CLOSED', 'Dar es Salaam 1,100 km'); put(7, 'BURUNDI', 'Bujumbura, straight on'); });
    const sign = (i, s, d, a, size = 1) => { this.things.push({ x: s, z: -d, r: 0.6 * size }); const x = Math.cos(a), z = -Math.sin(a); for (const e of [-0.42, 0.42]) stick(s + e * size * x, d + e * size * -z, 1.55 * size, 0.026); for (const back of [0, 1]) { const g = new THREE.PlaneGeometry(1.06 * size, 0.53 * size), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 2) + (back ? 0.5 : uv.getX(k) * 0.995)) / 2, 1 - ((i >> 1) + (back ? 0.03 : 1 - uv.getY(k))) / 4); g.translate(0, 1.32 * size, back ? -0.03 : 0.03); if (back) g.rotateY(0); g.rotateY(a); g.translate(s, H(s, d), -d); board.push(g); } };
    for (const q of TRIALS) if (q.P) {
      const n = q.P.length - 1; for (const [i, far] of [[0, 0], [n, 1]]) { const [u, v] = this.dir(q, i), [s, d] = q.P[i], a = Math.atan2(v, u); for (const e of [-1, 1]) flag(s - v * 3.3 * e, d + u * 3.3 * e, 2.3, a + Math.PI / 2 * e, 1.25, far); if (!far) sign(q.n - 1, s + v * 5.1 + u * 0.6, d - u * 5.1 + v * 0.6, a - Math.PI / 2); }
      if (q.gates) q.gates.forEach(([s, d], k) => { if (!k || k === q.gates.length - 1) return; const i = q.P.findIndex((p) => p[0] === s && p[1] === d), [u, v] = this.dir(q, i); for (const e of [-LANE, LANE]) this.poles.push([s - v * e, d + u * e]); });
    }
    { const [s, d] = TRIALS[2].at; sign(2, s - 7, d + 4.6, -Math.PI / 2); }
    // the edge of the area: a flag every ten metres, where neither the river nor a road goes through
    const free = (s, d) => w.trunks.every((t) => Math.hypot(t.x - s, t.z + d) > t.r + 0.8), rim = []; for (let s = 10; s <= SIZE.len - 10; s += 10) for (const e of [-1, 1]) rim.push([s, 73 * e, 0]); for (let d = -63; d <= 63; d += 10.5) for (const s of [9, SIZE.len - 9]) rim.push([s, d, 1]); for (const [s, d, up] of rim) if (free(s, d) && !(up && Math.abs(d - yAt(this.road, s)) < 5)) flag(s, d, 1.75, 0.5 + 0.3 * Math.sin(s * 3.1 + d), 0.95);
    // in the west a bar across the road between two drums, in the east the gate
    { const s = 13, d = yAt(this.road, s); for (const e of [-2.9, 2.9]) for (const [a, b] of [[0, 0], [0.35, 0.72 * Math.sign(e)]]) { const g = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 18); g.translate(s + a, H(s + a, d + e + b) + 0.43, -(d + e + b)); tin.push(g); w.trunks.push({ x: s + a, z: -(d + e + b), r: 0.3, s: s + a, d: d + e + b, heap: 1, top: H(s, d) + 0.9 }); } const bar = new THREE.CylinderGeometry(0.05, 0.05, 6.4, 8); bar.rotateX(Math.PI / 2); this.bar = { s, d, y: H(s, d), k: 0, m: new THREE.Mesh(bar), up() { this.k = 0; this.m.position.set(this.s, this.y + 0.98, -this.d); this.m.rotation.set(0, 0, 0); } }; this.bar.up(); this.bar.m.castShadow = true; sign(6, s + 0.2, d + 5.3, Math.PI / 2, 1.5); }
    { const s = GATE, d = yAt(this.road, s); for (const e of [-1, 1]) for (const k of [0, 5, 10]) flag(s - k, d + e * (4.0 + 0.02 * k), 2.6, Math.PI / 2 * e, 1.35, k ? 0 : 1); }
    const colours = canvas(128, 64, (g) => { g.fillStyle = '#e9ab18'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#17224a'; g.fillRect(0, 0, 64, 9); g.fillRect(0, 55, 64, 9); g.fillStyle = '#f4e9d2'; g.fillRect(64, 0, 64, 64); g.fillStyle = '#17224a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(64 + i * 16, j * 16, 16, 16); });
    const m = [new THREE.MeshStandardMaterial({ color: '#8d7a4c', roughness: 0.75 }), new THREE.MeshStandardMaterial({ map: colours, roughness: 0.9, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.75, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: '#7c3a22', roughness: 0.7, metalness: 0.1 })], T = this.T;
    m[1].onBeforeCompile = (s) => { s.uniforms.uT = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float p = position.x*1.7+position.z*2.3, w = sin(uT*7.+p-sway*4.2)*.075+sin(uT*3.1+p*.7-sway*2.)*.06; transformed.y += -.05*sway*sway+w*.35*sway; transformed.x += w*sway; transformed.z += w*sway; }'); };
    this.bar.m.material = m[0]; G.add(this.bar.m); [cane, cloth, board, tin].forEach((L, i) => { const o = new THREE.Mesh(mergeGeometries(L), m[i]); o.castShadow = i !== 1; o.receiveShadow = true; o.frustumCulled = false; G.add(o); this.shiny.push(m[i]); }); this.scene.add(G);
  }
}
/** How far to the left the road runs at s. */
const yAt = (T, s) => { let i = 0; while (i < T.n && T.S[i] < s) i++; return T.D[i]; };
/** A smooth line through the gates, a point every half metre, and the gates themselves among them. */
function curve(G) {
  const P = [], at = (i) => G[clamp(i, 0, G.length - 1)]; for (let i = 0; i < G.length - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2)); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); P.push(k ? [f(0), f(1)] : [...b]); } } P.push([...G.at(-1)]); return P;
}
export { GATE };
void smooth; void korongo; void half;
