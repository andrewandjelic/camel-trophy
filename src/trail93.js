/* The day in Sabah, 1993: the stretches of the trail with what their cards say, the flags and boards where a task begins and ends, what your co-driver says on the way and when, what counts in each task, and the Dutch. The clock and the points are kept by main.js (S.task, S.score); the small map and the arrow are in way93.js, the strip on the pause page in chart93.js.
 *   const sabah = new Sabah({ S, scene, world, truck, ned, pos, foot, stand, say, call, chat, noise, pile: () => the poles beside the bridge, rolls: () => her brakes would not hold her here, lost: () => how many things have come off her, off: () => m to the Dutch, before: () => she stands on the near side of them, astray: () => they lie the wrong way round, free: () => the cable comes off, turn: () => the crew lays them back for nothing, dutch: () => their model });
 *   sabah.build() before stand.raise();  sabah.step(dt) with every step of the game while one drives or walks;  sabah.reset() at every start
 * A stretch: { id, n: its number on the board, from, to: metres between the flags, at: where the support crew sets one down for it, par: s for full points, spot: how one speaks of the place, lead: so many metres before the flags its card comes, more as in the other chapters: tells(task), word(task), shines(task), star }. */
import * as THREE from 'three'; import { ROUTE } from './world.js'; import { sign } from './standing.js'; import { fine } from './points.js';
const LEAD = 30, KMH = 3.6;      // LEAD: at 27 km/h that is four seconds, and whoever stops before the flags reads for as long as he likes
export const STAGES = [
  { id: 'road', from: 0, to: 134, at: ROUTE.start, name: 'The convoy road', brief: 'Six special tasks lie between here and the camp, and one thing nobody has planned. A hundred points for each. This is the easy part. Get the truck warm.' },
  { id: 'ruts', n: 1, from: 146, to: 300, at: 122, par: 80, name: 'The ruts', spot: 'the ruts', brief: 'The trucks ahead have cut the clay knee deep. Stop first: [L] is low range, [K] locks the diff. Then keep a wheel up on the ridges, or she hangs on the middle.', tank: 'The trucks ahead have cut the clay knee deep. Your belts bridge most of it, but the edges throw her about. Keep her straight and take your time.' },
  { id: 'bog', n: 2, from: 334, to: 428, at: 308, par: 200, star: 90, name: 'The bog', spot: 'the bog', brief: 'Forty metres of mud, and deeper with every metre. Speed and soft tyres ([U]) take you further in, but not through. When she stops digging and starts sinking, stop: [Q] puts a cable on a tree.', tank: 'Forty metres of mud, and deeper with every metre. Your belts carry you over it as long as they turn slowly.', shines: (t) => t.t <= 90 && !t.pen },
  { id: 'bridge', n: 3, from: 576, to: 612, at: 550, par: 300, name: 'The log bridge', spot: 'the log bridge', brief: 'Four bare trunks over a five-metre gully, and gaps a wheel drops straight through. Stop at the flags, get out ([E]), and carry three loads of poles across from the pile on the left.',
    shines: (t) => t.hands > 2 && !t.pen && t.t <= 300, tells: (t) => (t.bare ? '' : t.hands > 2 ? 'Three loads, carried by hand' : t.crew ? 'The support crew carried the poles. The star is for your own hands' : ''), word: (t) => (t.bare ? 'Never do that to me again.' : t.hands > 2 ? 'That will still be there next year.' : '') },
  { id: 'side', n: 4, from: 684, to: 800, at: 660, par: 95, calls: true, name: 'The side slope', spot: 'the side slope', brief: 'Six gates across a bank that leans fifteen degrees. She slides downhill, so aim a little above the middle. A pole you touch costs ten points. Stop, and [J] hangs your co-driver out on the high side.', tank: 'Six gates across a bank that leans fifteen degrees. She slides downhill, so aim a little above the middle. A pole you touch costs ten points.' },
  { id: 'river', n: 5, from: 866, to: 934, at: 842, par: 95, name: 'The river crossing', spot: 'the river', brief: 'Walk it first if you want to know the depth. Low range, walking pace, and keep the bow wave in front of you. The current pushes to the right: steer against it.', tank: 'Walk it first if you want to know the depth. Then at walking pace, and keep the bow wave in front of you. The current pushes to the right: steer against it.',
    shines: (t) => !t.pen && t.t <= 95 && !t.wave, tells: (t) => (t.wave ? 'The river came over the bonnet' : '') },
  { id: 'rescue', spirit: 1, from: 984, to: 1034, at: 960, lead: 22, par: 210, name: 'Truck over', brief: 'The Dutch are on their side across the track. Stop two lengths short of them. [Q] takes your cable to their roof cage, and [T] pulls them back on to their wheels.', tells: (t) => (t.pulls === 1 && !t.pen ? 'One pull, and they stood' : '') },
  { id: 'climb', n: 6, from: 1088, to: 1198, at: 1064, par: 390, name: 'The escarpment', spot: 'the escarpment', brief: 'Twenty-three degrees of wet clay with two steps in it. Take a run, then winch what is left. No brake holds her up there: ladders under her wheels ([B]) do, while the cable goes on to the next tree.', tank: 'Twenty-three degrees of wet clay with two steps in it. Take a run, then winch what is left.' },
  { id: 'camp', from: 1198, to: 1e9, at: 1208, name: 'The last mile', brief: 'Camp is over the rise. Bring her in.' },
];
export const leadOf = (q) => q.lead ?? LEAD;
/** The gates of the side slope: where along the road, how far to the left, and half the way between the poles: 65 cm to spare on either side of a truck that is 1.8 m wide. */
export const GATES = [[702, 0], [716, -0.25], [731, -0.1], [746, -0.3], [760, -0.05], [775, 0.05]], GW = 1.55;
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), REACH = 24;      // REACH: from further off than that [Q] does not send the cable to the Dutch, m
/** What is said on the way, once each: from and to which metre, and if there is a condition, as soon as it is true there. how: call at once, say when the line before has been read, chat once it is quiet. again: once more for whoever comes back to try it again. */
const WORDS = [
  { at: 216, to: 262, how: 'chat', text: 'There is the sun. Keep that wheel up on the ridge.', secs: 4, when: (q) => !q.S.job },      // it comes out of the mist there (DAY in main.js)
  { at: 470, to: 530, how: 'chat', text: 'Cicadas. When they go quiet, it rains.', secs: 4.5 },
  { at: 564, to: 588, how: 'call', text: 'TRIPLE CAUTION! Bare trunks!', secs: 2.6, again: 556, when: (q) => q.world.bridge.laid < 6 && q.v > 20 },
  { at: 814, to: 840, how: 'say', text: 'They have gone quiet. Rain coming. Smell it?', secs: 4.5, does: (q) => q.S.weather.bolts.strike(2100, 0.6) },      // the cicadas fall silent from 771 to 794 (hear.js)
  { at: 846, to: 878, how: 'call', text: 'Walking pace! She breathes through that bonnet.', secs: 3.2, again: 840, when: (q) => q.v > 17 && !q.truck.S.dry },
  { at: 940, to: 966, how: 'say', text: 'Slowly. Something is lying across the track.', secs: 4, when: (q) => !q.S.saved },
  { at: 1146, to: 1166, how: 'say', text: 'That is the steep part. [Q] for the cable, then [T].', secs: 5, when: (q) => !q.truck.lineSet && q.v < 9 && !q.S.job && !q.S.task?.cables },
  { at: 1162, to: 1186, how: 'chat', text: 'Smell that? Somebody has a fire going up there.', secs: 4.5, when: (q) => !!q.truck.lineSet && q.truck.winch.power > 0 && q.truck.lineLen() > 8 },      // the camp, long before one sees its lamps. In the middle of a cable: at the end of one there are other things to say, and small talk that has to wait is dropped
  { at: 1248, to: 1290, how: 'say', text: 'I can see lamps.', secs: 4 },      // and so can everybody else: the first one shows from 1,245 on (places/camp.js)
];

export class Sabah {
  constructor(o) { Object.assign(this, o); this.wish = { up: 0, secs: 1.2 }; this.reset(); }
  reset() { this.v = 0; this.up = this.flash = 0; this.pull = null; this.lamps = -1; this.hailed = false; this.hands = this.owes = 0; this.crew = false; }
  /** Every step of the game while one drives or walks. v: how fast she is, km/h. */
  step(dt) {
    const { S, truck: T, pos } = this, s = pos.s, t = S.task, id = t?.stage.id; this.v = Math.abs(T.speed) * KMH; if (S.mode !== 'drive') { if (S.mode === 'foot' && Math.abs(s - ROUTE.river) < 60) this.wades(); return this.friends(dt); }
    for (const q of WORDS) { if (q.again && s < q.again) S.said.delete(q.at); if (s > q.at && s < q.to && !S.said.has(q.at) && !(q.when && !q.when(this))) { S.said.add(q.at); this[q.how](q.text, q.secs); q.does?.(this); } }
    if (T.lineSet !== this.line) { this.line = T.lineSet; if (t && T.lineSet) t.cables = (t.cables || 0) + 1; }
    { const k = Math.abs(pos.d) - 5; if (k > 0 && !S.wish) { this.wish.up = 0.12 * Math.min(1, k / 4); S.wish = this.wish; } }      // in the leaves the eye stands a little higher
    if (id === 'side') this.bank(t, s, pos.d); else if (id === 'bridge') this.trunks(t, s); else if (id === 'river' && (T.swamp > 0.3 || T.stalled)) t.wave = true; this.friends(dt);
  }
  /** The side slope: each gate counts as she goes through between its poles; and when she leans too far, the one thing that helps. */
  bank(t, s, d) {
    const T = this.truck, n = t.gates || 0, g = GATES[n], lean = Math.abs(T.rollDeg); if (g && s > g[0]) { const hit = t.fines?.['one pole']?.n || 0, was = t.hit || 0; t.hit = hit; t.gates = n + 1; if (s > g[0] + 6) return; if (Math.abs(d - g[1]) < GW) { t.through = (t.through || 0) + 1; this.noise('tick', n); } else if (hit === was) { fine(t, 10, 'one gate missed', 'gates missed'); this.call('That gate was missed.', 2); } }      // whoever has gone over a pole of it has paid for that already
    if (lean < 22) t.leans = false; else if (lean > 27 && !t.leans && T.up > 0.6) { t.leans = true; this.call('She is going over! Steer down the hill!', 2.6); }      // a clean run leans her by 24 degrees at the most, at any pace
  }
  /** Over the bare trunks: anybody may, and it is quite a sight. But what one has not built does not pay: ten points for each pair of poles that is missing, counted when she is over, and two for each thing that has come off her roof meanwhile. */
  trunks(t, s) {
    t.hands = this.hands; t.crew = this.crew; t.t += this.owes; this.owes = 0; const b = this.world.bridge, on = s + 1.4 > b.s0 && s < b.s1 + 1.6; if (on && b.laid < 6 && !t.over) t.over = { lost: this.lost() }; if (!t.over || on) return; if (s > b.s1) { t.bare = 6 - b.laid; if (t.bare > 0) { fine(t, 10 * t.bare, t.bare > 5 ? 'bare trunks' : 'half a bridge'); for (let i = Math.min(10, this.lost() - t.over.lost); i > 0; i--) fine(t, 2, 'one thing lost', 'things lost'); } } t.over = null;
  }

  /** Three armfuls of poles, lashed across by whoever plays. The clock of the bridge runs from the flags on, or from the first load if the truck still stands before them. */
  lashed() { this.hands++; }
  /** The support crew has done it, and took so many seconds. If the clock has not begun yet, it begins with those. */
  crewed(secs) { this.crew = true; this.owes = this.S.task ? 0 : secs; }
  /** He stands on the logs or right before them: then the poles go out to the end of those that lie there. */
  onBridge(foot) { const q = this.world.locate(foot.x, foot.z, this.at ||= {}), b = this.world.bridge; return q.s > b.s0 - 3 && q.s < b.s1 + 1 && Math.abs(q.d) < 2.6; }
  /** The armful one carries: three poles over the right shoulder, their ends in the picture, swaying with each step. They are made of the wood of the pile, and drawn only while somebody has them. */
  arms(cam, foot, on) {
    if (!on) { if (this.load) this.load.visible = false; return; } let g = this.load; if (!g) { const q = this.pile()[0], m = (q.children[0] ?? q).material, wood = Array.isArray(m) ? m[0] : m; g = this.load = new THREE.Group(); for (const [x, y, z, a, b] of [[0, 0, 0, 0, 0], [0.115, 0.012, 0.10, 0.020, 0.012], [0.052, 0.104, -0.12, -0.014, -0.010]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.056, 3.3, 9), wood); m.rotation.set(Math.PI / 2 + a, 0, b, 'YXZ'); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; g.add(m); } g.rotation.order = 'YXZ'; this.scene.add(g); }
    const k = foot.walk * 8.05, h = Math.min(1, foot.bob / 0.02); g.visible = true; g.quaternion.copy(cam.quaternion).multiply(Q.setFromEuler(E.set(0.13 + 0.008 * h * Math.sin(k), 0.115 + 0.010 * h * Math.sin(k / 2), 0.02))); g.position.set(0.42 + 0.012 * h * Math.sin(k / 2), -0.33 + 0.020 * h * Math.cos(k), -0.55).applyQuaternion(cam.quaternion).add(cam.position);      // sin(k): his head goes up and down with it (camera() in main.js), and what lies on his shoulder a little later
  }
  early(q) { return q.id === 'bridge' && this.pos.s > q.from - 16 && (this.S.carry === 'poles' || this.hands > 0 || this.crew); }

  // ---------- the last climb ----------
  /** On the escarpment one cable follows the other, and no brake holds her there. So [Q] at the end of one takes it off and straight on to the next tree, and [B] brings the ladders up from behind and lays them under her wheels again (coDriver() and ladders() in main.js): three keys for a tree, and none of them a riddle. */
  goesOn() { const T = this.truck, t = this.S.task; return t?.stage.id === 'climb' && this.pos.s > 1112 && this.pos.s < 1181 && !T.track && !T.lineSet?.target.truck; }
  /** All of the cable is in: what comes now. */
  allIn() { return !this.goesOn() ? '' : this.needs() ? 'That is all of the cable, and no brake holds her here. [B]: ladders under her wheels first.' : 'That is all of the cable. [Q] takes it on to the next tree.'; }
  /** And once they lie there. */
  laid() { return this.truck.lineSet && this.goesOn() ? 'Ladders are down, and she will stand. [Q] takes the cable on to the next tree.' : ''; }
  /** Her brakes would not hold her without the cable, and no ladders lie where she stands. */
  needs() { return this.rolls() && !this.under(); }
  under() { const T = this.truck; return this.world.items.some((q) => Math.hypot(q.x - T.p[0], q.z - T.p[2]) < 3.5); }

  // ---------- the river, on foot ----------
  /** What the water one stands in means for her: her snorkel ends 1.80 m over the ground, and before her bonnet the river stands half a metre higher (that much ASSUMED). */
  deep(m) { const T = this.truck, most = T.S.dry ? 9 : T.S.snorkel[1] + T.S.cg - 0.65; return m < 0.25 ? '' : `${m.toFixed(1)} m deep. ${m < most ? 'At walking pace she can take that.' : 'Too deep for her.'}`; }
  /** Whoever has waded across the middle of it has found the ford. */
  wades() { const q = this.world.locate(this.foot.x, this.foot.z, this.at ||= {}), s = q.s - ROUTE.river; if (Math.abs(s) > 16 || Math.abs(q.d) > 9) { this.wet = null; return; } const w = this.wet ||= { from: s, most: 0 }; w.most = Math.max(w.most, Math.abs(q.d - 0.7)); if (w.from * s < 0 && Math.abs(s) > 9 && !this.S.said.has('ford')) { this.S.said.add('ford'); this.say(w.most < 2.6 ? 'That is the ford: firm ground all the way, down the middle of the track.' : 'It gets deep on either side. The ford is in the middle of the track.', 5); } }

  // ---------- the Dutch ----------
  /** What the screen offers. At the end of a cable on the last climb: what comes now, and nothing else. Before the Dutch: how far off to stop. While she still rolls up to them it says so too, and [Q] never means a tree there (no()). */
  offer(still) {
    const { S, truck: T } = this, off = this.off(); if (T.lineSet) return still && !S.wind.run && this.goesOn() && T.lineLen() < 3.4 ? [...(this.needs() ? [['B', 'Ladders under her wheels']] : []), ['Q', 'Cable on to the next tree']] : null; if (S.saved || off > 46 || !this.before() || this.v > 11 || T.up < 0.6) return null; if (this.ned.up > 0.84) return []; if (this.astray()) return still ? [['Q', 'Have them dragged back the way they lay'], ['E', 'Get out']] : null;
    return off > REACH ? [['', 'Drive up to two lengths from them']] : off < T.S.clear ? [['S', 'Too close for the cable: back up']] : [['Q', 'Send the cable across'], ...(still ? [['E', 'Get out']] : [])];
  }
  /** She stands before them, and [Q] cannot reach them: what your co-driver says instead of going to a tree. */
  no() { const off = this.off(); return this.S.saved || off > 60 || !this.before() ? '' : this.ned.up > 0.84 ? 'They stand. Give them a moment.' : off >= REACH ? 'Too far for the cable. Drive up to two lengths from them.' : ''; }
  /** Once in a while they only slide along on their side, and nobody can see why (seen once in seven tries): after ten seconds of that the crew turns them, and it costs nothing. */
  drags(dt) {
    const T = this.truck, N = this.ned; if (T.lineSet?.target.truck !== N) { this.pull = null; return; } if (!this.pull && this.S.task) this.S.task.pulls = (this.S.task.pulls || 0) + 1; const p = this.pull ||= { x: N.p[0], z: N.p[2], t: 0 }; if (T.winch.power > 0) p.t += dt; if (p.t < 10 || N.up > 0.3 || Math.hypot(N.p[0] - p.x, N.p[2] - p.z) < 1.5) return; this.pull = null; this.free(); this.turn();
  }
  /** On her wheels again: she rocks on her springs, the engine catches, the lamps come on (seconds after she has come over). Aside later, she flashes them at whoever comes past. */
  friends(dt) {
    const { S, ned: N, truck: T } = this, near = this.off(); if (!S.saved) { this.drags(dt); if (N.up > 0.86 && near < 60) { this.up += dt; if (this.up > 0.7 && this.up - dt <= 0.7) this.noise('latch', 0.5, [...N.p]); } else this.up = 0; this.light(this.up > 1.1 ? 1 : 0); return; }
    if (!this.hailed && near < 15 && this.v > 2 && S.mode === 'drive') { this.hailed = true; this.flash = 1.05; this.chat('\u201cDank je wel!\u201d Now they owe us one.', 4.5); } if (this.flash > 0) this.flash -= dt; const f = this.flash, on = f > 0 && ((f < 0.95 && f > 0.72) || (f < 0.50 && f > 0.24)); this.light(near > 150 ? 0 : on ? 2 : 1);
  }
  light(how) { if (how === this.lamps) return; this.lamps = how; const m = this.dutch(); m.lights(how, 0); if (how > 1) m.m.lens.emissiveIntensity = 9; }
  /** Their engine, for the ear: null as long as it does not run. */
  hum() { return this.S.saved ? this.off() < 60 : this.up > 0.9; }

  // ---------- what the corner says ----------
  metres(to) { return Math.max(10, Math.round((to - this.pos.s) / 10) * 10); }
  /** Between two tasks: what comes next. The Dutch are not in it: whoever sees them first is to see them himself. */
  title() { const s = this.pos.s, q = STAGES.find((x) => x.spot && x.from > s && !(x.id in this.S.score)); return q ? `${this.metres(q.from)} m to ${q.spot}` : s < ROUTE.finish - 5 ? `${this.metres(ROUTE.finish)} m to camp` : 'Lost World Camp'; }
  /** While one runs: what counts in it. */
  task() { const t = this.S.task, q = t.stage, b = this.world.bridge; return q.id === 'side' ? `${t.through || 0} of 6 gates` : q.id === 'bridge' && this.pos.s < b.s0 && this.hands && b.laid < 6 ? `${b.laid / 2} of 3 loads` : ['ruts', 'bog', 'climb'].includes(q.id) ? `${q.name}, ${Math.max(0, Math.round((q.to - this.pos.s) / 5) * 5)} m to go` : q.name; }
  /** What comes after this one, said once its slip has been read. due: the next card waits already, and says so itself. */
  next(q, due) { if (due) return ''; const n = STAGES.find((x) => x.spot && x.from >= q.to && !(x.id in this.S.score)); return n && q.id !== 'river' ? `Next: ${n.name}, ${this.metres(n.from)} m on.` : ''; }

  // ---------- on the ground ----------
  /** Two yellow flags and a board where a task begins, two chequered ones where it ends, as in the other chapters. 3.2 m to either side, at the foot of the banks: the way itself is 5.4 m wide. Before the Dutch stands nothing, for nobody has planned that. */
  build() {
    const st = this.stand, W = this.world, place = (s, d) => { const p = W.at(s, 0); return { s, d, yaw: Math.atan2(-p.tz, p.tx) }; };      // yaw: turned so that x points along the way
    for (const q of STAGES) if (q.n) { st.paint('n' + q.n, 512, 256, sign(q.n, q.name)); for (const [s, tone] of [[q.from, 0], [q.to, 1]]) for (const e of [1, -1]) { const p = place(s, 3.2 * e); st.flag(p.s, p.d, { h: 2.2, yaw: p.yaw + Math.PI / 2 * e, size: 1.1, tone, of: q.id }); } const e = BOARD[q.id] || -1, p = place(q.from - 1.4, 4.3 * e); st.board('n' + q.n, p.s, p.d, { yaw: p.yaw - Math.PI / 2 - 0.35 * e, size: 0.92, of: q.id }); }
  }
}
/** On which side a board stands, 1: left. The right-hand bank is the lower one. */
const BOARD = {};
/** Where flags and boards stand: metre, m to the left, how far about it nothing tall grows, and from how far before it on nothing hides it. */
const SIGNS = STAGES.filter((q) => q.n).flatMap((q) => [[q.from, 3.2, 0.9, 14], [q.from, -3.2, 0.9, 14], [q.to, 3.2, 0.9, 14], [q.to, -3.2, 0.9, 14], [q.from - 1.4, 4.3 * (BOARD[q.id] || -1), 1.1, 34]]);
/** Whoever has put up a flag has cut the leaves away from it: takes out what jungle.js has sown before them, as places/clearing.js does for the camp. No trunk goes, and no random number is used, so all else stays where it was. */
export function cutBack(J) {
  const q = {}, hides = (x, z, wide) => { J.w.locate(x, z, q); return !q.far && SIGNS.some(([s, d, r, far]) => { const a = s - q.s; if (a < -r || a > far) return false; return Math.abs(q.d - d * (1 - 0.75 * Math.max(0, a) / far)) < r * (a < 0.8 ? 1 : 0.7) + wide; }); }, fern = (t) => t.tf && hides(t.x, t.z, 1.7);
  const by = J.rows.map((_, i) => SIGNS.some(([s, , , far]) => 10 * i + 22 > s - far && 10 * i - 12 < s)); J.trees = J.trees.filter((t) => !by[t.row] || !fern(t)); J.ferns = J.ferns.map((L, i) => (by[i] ? L?.filter((t) => !fern(t)) : L));      // by: the rows, ten metres each, in which there is anything to cut
  for (const [i, r] of J.rows.entries()) { if (!by[i]) continue; const gone = new Set(); r.plants = r.plants.filter((p) => { const h = p.k.h * p.sc, out = h > 0.75 && hides(p.x, p.z, Math.min(0.9, 0.5 * p.k.r * p.sc)); if (out) gone.add(`${p.x} ${p.z}`); return !out; }); r.cards = r.cards.filter((c) => (c.of ? !fern(c.of) : !gone.has(`${c[0]} ${c[2]}`))); r.fixed = r.fixed.filter((k) => k.of || (k[7] === 1 ? !(k[3] > 0.8 && hides(k[0], k[2], 0)) : !hides(k[0], k[2], 0.45 * k[3]))); }      // k[7]: 1 for a tuft of grass, k[3]: how large
}
