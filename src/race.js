/* The circuit round the log yard, against the clock: laps, three sectors, the best lap of each vehicle, and a see-through copy of her that drives it again.
 * Only the free roam has it. main.js calls step() after every step of the physics and draw() before every picture; nothing here changes how she drives. */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './world.js'; import { WAYS, WHOOPS, JUMPS, CUT } from './yard.js'; import { chart } from './map.js';
const $ = (id) => document.getElementById(id), OFF = 10, BACK = 20, GAP = 60, SECTORS = 3;      // metres: how far off the middle a checkpoint still counts, how far she may roll back, and from one checkpoint to the next
const RATE = 1 / 12, LONG = 720, ROOM = 150e3;      // the recording: seconds from one place to the next, the longest lap it keeps, and how many letters it may take in the browser's store
/** Which circuit the times belong to: another one, and they count no longer. */
const PLAN = (() => { const t = JSON.stringify([WAYS.race, WHOOPS, JUMPS, CUT]); let a = 5381; for (let i = 0; i < t.length; i++) a = (Math.imul(a, 33) ^ t.charCodeAt(i)) >>> 0; return a.toString(36); })();
/** 83.47 s is 1:23.4: like a stop watch, it never shows more than has passed. */
export const clock = (t) => { const n = Math.floor(t * 10 + 1e-6); return `${Math.floor(n / 600)}:${String(Math.floor(n / 10) % 60).padStart(2, '0')}.${n % 10}`; };
const gap = (d) => { const n = Math.round(d * 10); return n ? `${n < 0 ? '\u2212' : '+'}${(Math.abs(n) / 10).toFixed(1)}` : '0.0'; }, hue = (d) => (Math.round(d * 10) < 0 ? 'fast' : Math.round(d * 10) > 0 ? 'slow' : '');
const STYLE = `#lap { position: absolute; right: clamp(.8rem, 2.4vw, 1.7rem); top: clamp(.8rem, 2.4vw, 1.7rem); min-width: 10.6rem; padding: .55rem .9rem .35rem; border-radius: 8px; background: rgb(16 14 9 / .62); text-align: right; font-weight: 600; }
  #lapT { display: block; font: 700 2.7rem/1 var(--slab); white-space: nowrap; } #lapT i { display: inline-block; width: .62em; text-align: center; font-style: normal; } #lapT i.p { width: .3em; } #lap.void #lapT { opacity: .45; }
  #lap p { display: flex; justify-content: space-between; align-items: baseline; gap: .9rem; height: 1.9rem; font-size: 1.02rem; line-height: 1.9rem; font-variant-numeric: tabular-nums; } #lapB { color: var(--dim); } #lapD { font-size: 1.15rem; font-weight: 700; transition: font-size .25s; white-space: nowrap; } #lapD.new { font-size: 1.8rem; } #lapD.fast { color: #a6d672; } #lapD.slow { color: #ff9270; }
  .volrow { display: flex; align-items: center; gap: 1.2rem; margin-block: -.35rem; } .volrow .vol { flex: 1; } .volrow .btn { padding: .42rem .85rem; } @media (prefers-reduced-motion: reduce) { #lapD { transition: none; } }`;

// ---------- the recording: small whole numbers ----------
/** What is kept of her at one moment, and how finely: place, attitude, then the wheels or the belts. `run` is what only ever goes on, a wheel that turns: it may overflow, the way it went in between is short. */
const LAYOUT = (track) => { const at = [125, 1000, 125, 32767, 32767, 32767, 32767]; return track ? { k: [...at, ...Array(10).fill(1e4), 500, 500], run: 17 } : { k: [...at, 2e4, 1e4, 2e4, 1e4, 2e4, 1e3, 1e3, 1e3, 1e3], run: 12 }; };
function look(T, O, out, was) {
  out[0] = T.p[0] - O.x; out[1] = T.p[1] - O.y; out[2] = T.p[2] - O.z; const q = T.q, s = was && q[0] * was[3] + q[1] * was[4] + q[2] * was[5] + q[3] * was[6] < 0 ? -1 : 1; for (let i = 0; i < 4; i++) out[3 + i] = s * q[i];      // the same attitude has two signs: stay with the one before
  if (T.track) T.track.side.forEach((b, j) => { for (let i = 0; i < 5; i++) out[7 + 5 * j + i] = b.wheels[i].y; out[17 + j] = b.way; }); else { out[7] = T.steer; T.axle.forEach((a, j) => { out[8 + 2 * j] = a.y; out[9 + 2 * j] = a.a; }); T.wheel.forEach((w, j) => { out[12 + j] = w.rot; }); }
}
const pack = (A) => { const B = new Uint8Array(A.buffer, A.byteOffset, A.byteLength); let t = ''; for (let i = 0; i < B.length; i += 8192) t += String.fromCharCode(...B.subarray(i, i + 8192)); return btoa(t); }, unpack = (t) => { const s = atob(t), B = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) B[i] = s.charCodeAt(i); return new Int16Array(B.buffer); };
/** The numbers of the store as places again. */
function reel(data, dt, track) {
  const { k, run } = LAYOUT(track), w = k.length, n = Math.floor(data.length / w), A = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const v = data[i * w + j]; A[i * w + j] = j < run || !i ? v / k[j] : A[(i - 1) * w + j] + ((v - data[(i - 1) * w + j]) << 16 >> 16) / k[j]; }
  /** Where she was t seconds into the lap: a smooth curve through the four places around it. Past the end she rolls straight on. */
  return { n, w, A, dt, at(t, out) {
    const u = Math.max(0, t / dt), i = Math.min(n - 2, Math.floor(u)), f = u - i; for (let j = 0; j < w; j++) { const v = (q) => A[clamp(q, 0, n - 1) * w + j], b = v(i), c = v(i + 1); if (f > 1) { out[j] = c + (c - b) * (f - 1); continue; } const a = i ? v(i - 1) : 2 * b - c, d = i < n - 2 ? v(i + 2) : 2 * c - b; out[j] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
    const l = Math.hypot(out[3], out[4], out[5], out[6]) || 1; for (let j = 3; j < 7; j++) out[j] /= l; return out; } };
}

// ---------- the ghost ----------
const INSIDE = new Set(['trim', 'belt', 'inner', 'dash', 'lining', 'seat', 'gauges', 'crew', 'dirt', 'mesh', 'mesh2', 'grid', 'net', 'mirror', 'dark', 'flag2', 'regplate', 'name', 'latch']), PALE = { lens: '#d8d2bc', spot: '#d8d2bc', glass: '#26302f', screen: '#26302f' };      // what one cannot see from outside, or only as a picture; glass becomes solid, so that nothing shows behind it
/** Many parts in one, each with its colour in its corners. They are measured from `base`. */
function fuse(parts, base) {
  const L = parts.filter((q) => { const m = q.material; return !INSIDE.has(q.name) && !m.alphaTest && !(m.map && !PALE[q.name]); }), n = L.reduce((s, q) => s + q.geometry.attributes.position.count, 0), N = L.reduce((s, q) => s + (q.geometry.index?.count ?? q.geometry.attributes.position.count), 0), P = new Float32Array(3 * n), U = new Float32Array(3 * n), C = new Uint8Array(4 * n), I = new Uint32Array(N), inv = base.matrixWorld.clone().invert(), M = new THREE.Matrix4(), c = new THREE.Color(); let a = 0, b = 0;
  for (const q of L) {
    const g = q.geometry, p = g.attributes.position, u = g.attributes.normal, e = M.multiplyMatrices(inv, q.matrixWorld).elements; c.set(PALE[q.name] || q.material.color);
    for (let i = 0; i < p.count; i++) { const x = p.array[3 * i], y = p.array[3 * i + 1], z = p.array[3 * i + 2], X = u.array[3 * i], Z = u.array[3 * i + 2], Y = u.array[3 * i + 1] || (X || Z ? 0 : 1), o = a + i;      // a corner without a direction would come out as no number at all, and the glow of the lens smears that into boxes
      for (let k = 0; k < 3; k++) { P[3 * o + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; U[3 * o + k] = e[k] * X + e[4 + k] * Y + e[8 + k] * Z; } C[4 * o] = 255 * c.r; C[4 * o + 1] = 255 * c.g; C[4 * o + 2] = 255 * c.b; C[4 * o + 3] = 255; }
    const J = g.index?.array, m = J ? J.length : p.count; for (let i = 0; i < m; i++) I[b + i] = a + (J ? J[i] : i); a += p.count; b += m;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(U, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
/** A copy of a vehicle that one can see through. It is a second model of its kind, whose parts are poured into a handful of plain ones; first its depth is drawn, then its colour once, or every bolt inside would show. Made in steps, one for each picture, so that nothing stops for it. */
class Ghost {
  constructor(make, kind) {
    this.kind = kind; this.k = { value: 0 }; this.shapes = [];
    this.deep = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }); const m = this.skin = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => { s.uniforms.uGhost = this.k; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGhost;').replace('#include <opaque_fragment>', `{ float rim = 1. - min(1., abs(dot(normal, normalize(vViewPosition)))); rim *= rim; outgoingLight = mix(outgoingLight, vec3(.90, 1.04, 1.10), .42 + .48*rim); diffuseColor.a = uGhost*(.60 + .34*rim); }\n#include <opaque_fragment>`); };      // paler and denser towards its edges, as a soap bubble is, and cooler than anything on this red ground
    this.work = this.build(make);
  }
  *build(make) {
    const m = this.m = make('USA', this.kind), all = (o) => { const L = []; o.traverse((q) => { if (q.isMesh && !q.isInstancedMesh) L.push(q); }); return L; }; m.root.updateMatrixWorld(true); m.root.visible = false; yield;
    const pair = (g, to, like) => { this.shapes.push(g); for (const [i, mat] of [this.deep, this.skin].entries()) { const q = like ? new THREE.InstancedMesh(g, mat, like.count) : new THREE.Mesh(g, mat); if (like) { q.instanceMatrix = like.instanceMatrix; q.frustumCulled = false; } q.renderOrder = 2 + i; q.layers.set(1); to.add(q); } };      // after the water (1), before the mud that flies (4). The second layer: the cameras that draw what paint mirrors do not see it
    if (m.wheels) {
      const shell = fuse([m.shell, ...m.ladders].flatMap(all), m.body); yield; const wheel = fuse(all(m.wheels[0].w), m.wheels[0].w), axles = m.axles.map((a) => fuse(all(a), a)); yield;
      for (const o of [m.shell, ...m.ladders, m.steer, m.hook, m.near]) m.body.remove(o); pair(shell, m.body); for (const o of m.wheels) { o.w.clear(); pair(wheel, o.w); } m.axles.forEach((a, i) => { a.clear(); pair(axles[i], a); }); m.links = { update() {} };
    } else {
      const shell = fuse([m.shell, ...m.ladders].flatMap(all), m.body); yield; const runs = [m.wheel, m.sprocket, m.idler, m.chain].map((r) => [r, fuse(r.o.children, r.o)]); yield;      // instanced: every one of their parts lies where the first one is made
      for (const o of [m.shell, ...m.ladders, m.near]) m.body.remove(o); pair(shell, m.body); for (const [r, g] of runs) { const like = r.o.children[0]; r.o.clear(); pair(g, r.o, like); }
    }
    this.root = m.root;
  }
  /** Puts every part where it was: the model gets a truck that only knows that. What else it may want to know, the real one answers. */
  pose(v, O, t, T) {
    const f = this.t ||= Object.assign(Object.create(T, Object.fromEntries(['speed', 'up'].map((k) => [k, { value: k === 'up' ? 1 : 0 }]))), { p: [0, 0, 0], q: [0, 0, 0, 1], marks: [], mended: false, lineSet: null, gun: null, velAt: null, gear: 1, rpm: 800, depth: 0, mud: 0, fresh: 0, caked: 0, wheel: [0, 1, 2, 3].map((i) => ({ i, ax: i >> 1, side: i & 1 ? -1 : 1, steer: 0, rot: 0, hit: [0, 1, 0], flat: 0, lean: 0 })), axle: [0, 1].map((i) => ({ i, y: 0, a: 0, z: i ? T.S.zR : T.S.zF })), track: T.track ? { side: [1, -1].map((e) => ({ e, u: 0, way: 0, F: 0, wheels: [0, 1, 2, 3, 4].map(() => ({ y: 0 })) })) } : null });
    f.t = t; f.p[0] = v[0] + O.x; f.p[1] = v[1] + O.y; f.p[2] = v[2] + O.z; for (let i = 0; i < 4; i++) f.q[i] = v[3 + i]; if (f.track) f.track.side.forEach((b, j) => { b.wheels.forEach((w, i) => { w.y = v[7 + 5 * j + i]; }); b.way = v[17 + j]; }); else { f.steer = f.wheel[0].steer = f.wheel[1].steer = v[7]; f.axle.forEach((a, j) => { a.y = v[8 + 2 * j]; a.a = v[9 + 2 * j]; }); f.wheel.forEach((w, j) => { w.rot = v[12 + j]; }); } this.m.update(f, 0);
  }
  drop() { this.root?.removeFromParent(); for (const g of this.shapes) g.dispose(); this.deep.dispose(); this.skin.dispose(); }
}

// ---------- the laps ----------
export class Race {
  /** S: the state of the game. truck: the one she drives. store, say, make: the browser's memory, the line at the bottom of the screen, a new model of a vehicle. rt: the picture that is drawn into. */
  constructor(o) {
    Object.assign(this, o); const L = this.line = this.world.lines.race, a = this.world.at(L.S[0], L.D[0]); this.O = { x: this.world.at(240, 0).x, y: this.world.height(a.x, a.z), z: this.world.at(240, 0).z };
    const n = Math.round(L.len / GAP / SECTORS) * SECTORS; this.posts = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n * L.len); this.each = n / SECTORS; this.lap = this.note = null; this.fresh = true; this.at = { s: 0, d: 0, u: 0, e: 99, along: 0, off: 99, nose: 0 }; this.now = new Float64Array(24); this.was = new Float64Array(24); this.v = new Float64Array(24); this.note = null; this.cam.layers.enable(1);
    const css = document.createElement('style'); css.textContent = STYLE; document.head.append(css); const box = this.box = document.createElement('div'); box.id = 'lap'; box.hidden = true; box.innerHTML = '<b id="lapT"></b><p><span id="lapB"></span><span id="lapD"></span></p>'; $('hud').append(box); this.cells = [];
    const vol = document.querySelector('#pause .vol'), row = document.createElement('div'), b = this.button = document.createElement('button'); row.className = 'volrow'; vol.replaceWith(row); row.append(vol, b); b.className = 'btn'; b.id = 'ghost'; b.onclick = () => { this.on = !this.on; this.store('ct-ghost', this.on ? 1 : 0); this.named(); this.S.still = 0; }; this.on = this.store('ct-ghost') !== '0'; this.named();
  }
  named() { this.button.textContent = `Ghost of your best lap: ${this.on ? 'on' : 'off'}`; this.button.setAttribute('aria-pressed', this.on); }
  /** The best lap of this vehicle, if there is one. */
  best(kind = this.truck.S.kind) {
    if (this.has?.kind === kind) return this.has.lap; let q = null; try { q = JSON.parse(this.store('ct-lap-' + kind)); if (!(q?.plan === PLAN && q.t > 0 && q.splits?.length === SECTORS)) q = null; } catch { q = null; }
    if (q?.g) try { q.reel = reel(unpack(q.g), q.dt, !!this.truck.track); if (q.reel.n < 4) q.reel = null; } catch { q.reel = null; } this.has = { kind, lap: q }; return q;
  }
  /** Keeps a lap as the best one. When the recording is too long, every second place has to do; when it still does not fit, there is no ghost. */
  keep(lap) {
    const kind = this.truck.S.kind, w = LAYOUT(!!this.truck.track).k.length, q = { t: +lap.t.toFixed(4), splits: lap.splits.map((v) => +v.toFixed(4)), plan: PLAN, dt: RATE }; let A = lap.n >= LONG / RATE ? null : lap.rec.slice(0, lap.n * w);
    while (A && A.byteLength * 4 / 3 > ROOM && q.dt < 0.3) { const n = Math.ceil(A.length / w / 2), B = new Int16Array(n * w); for (let i = 0; i < n; i++) B.set(A.subarray(2 * i * w, (2 * i + 1) * w), i * w); A = B; q.dt *= 2; }
    const name = 'ct-lap-' + kind, bare = JSON.stringify(q); let txt = bare; if (A && A.byteLength * 4 / 3 <= ROOM) { txt = JSON.stringify({ ...q, g: pack(A) }); q.reel = reel(A, q.dt, !!this.truck.track); } this.store(name, txt); if (this.store(name) !== txt) this.store(name, bare); this.has = { kind, lap: q };      // the store is full: at least the time
  }
  /** Where her front bumper is: along the circuit (u), how far off its middle (e), and how far past the start line. */
  find(o) {
    const T = this.truck, L = this.line, f = Math.max(...T.S.boxes.map((b) => b[4])), q = this.world.locate(T.p[0] + T.R[2] * f, T.p[2] + T.R[8] * f, {}); o.s = q.far ? -999 : q.s; o.d = q.d; let e = 1e12, j = 0; const near = (i) => { const k = (i + L.n) % L.n, r = (L.S[k] - o.s) ** 2 + (L.D[k] - o.d) ** 2; if (r < e) { e = r; j = k; } };
    for (let i = 0; i < L.n; i += 12) near(i); for (let c = j, i = -12; i <= 12; i++) near(c + i);
    const x = o.s - L.S[j], y = o.d - L.D[j]; o.u = (j * L.step + x * L.TS[j] + y * L.TD[j] + L.len) % L.len; o.e = Math.sqrt(e); const a = o.s - L.S[0], b = o.d - L.D[0]; o.along = a * L.TS[0] + b * L.TD[0]; o.off = Math.abs(b * L.TS[0] - a * L.TD[0]); o.nose = T.R[2] * L.TS[0] - T.R[8] * L.TD[0]; return o;      // the yard lies straight: s is x and d is -z
  }
  quit() { this.lap = null; }
  /** After every step of the physics, dt seconds long. */
  step(dt) {
    const T = this.truck, o = this.at; if (this.S.mode !== 'drive' || T.puts !== this.puts) { this.quit(); this.puts = T.puts; this.fresh = true; if (this.S.mode !== 'drive') return; }      // getting out, being set down by the crew and starting again end the lap
    const u = o.u, was = o.along; this.find(o); [this.now, this.was] = [this.was, this.now]; look(T, this.O, this.now, this.was); if (this.fresh) { this.fresh = false; return; }
    const over = was < 0 && o.along >= 0 && o.along - was < 5 && o.off < OFF && o.nose > 0.3, late = over ? dt * o.along / (o.along - was) : 0; if (this.lap) { this.lap.t += dt; this.record(dt); this.follow(this.lap, o, u, dt); }
    if (was >= 0 && o.along < 0 && was - o.along < 5 && o.off < OFF && o.nose < -0.3 && !this.S.said.has('wrong')) { this.S.said.add('wrong'); this.say('Wrong way round. The clock only runs the other way.', 4); }
    if (over) { const lap = this.lap; if (lap && !lap.void && lap.next === this.posts.length) this.finish(lap, lap.t - late); this.lap = { t: late, run: o.along, far: 0, next: 0, away: 0, splits: [], rec: new Int16Array(4096), n: 0, best: this.best() }; this.record(dt); }      // late: how long ago in this step she crossed the line
  }
  /** Writes down where she is, on the beat: between two steps it is worked out where she was. */
  record(dt) {
    const lap = this.lap, { k } = LAYOUT(!!this.truck.track), w = k.length; while (lap.n * RATE <= lap.t && lap.n < LONG / RATE) { const f = 1 - (lap.t - lap.n * RATE) / dt, i = lap.n++ * w; if (i + w > lap.rec.length) { const B = new Int16Array(lap.rec.length * 2); B.set(lap.rec); lap.rec = B; } for (let j = 0; j < w; j++) lap.rec[i + j] = Math.round(lerp(this.was[j], this.now[j], f) * k[j]); }
  }
  /** The checkpoints, in their order. u: where she was before this step. */
  follow(lap, o, u, dt) {
    const L = this.line.len, before = lap.run, near = o.e < OFF; let d = o.u - u; d -= L * Math.round(d / L); if (Math.abs(d) < 5) lap.run += d; else { lap.run = o.u; if (o.u > L - GAP && before < GAP) lap.run -= L; if (o.u < GAP && before > L - GAP) lap.run += L; }      // a leap: she has left the circuit, and another stretch of it is the nearest now
    lap.away = o.e > 25 ? lap.away + dt : 0; if (near) lap.far = Math.max(lap.far, lap.run); if ((o.e < 35 && lap.run < lap.far - BACK) || lap.away > 8) return this.quit();
    while (!lap.void && lap.next < this.posts.length && lap.run >= this.posts[lap.next]) {
      const at = this.posts[lap.next]; if (!near || before >= at || Math.abs(d) >= 5) { if (o.e >= 35) return; lap.void = true; this.note = null; this.say('You missed a part of the circuit. This lap does not count.', 5); return; }
      if (++lap.next % this.each === 0) this.split(lap, lap.t - dt * (lap.run - at) / d);
    }
  }
  split(lap, t) { const i = lap.splits.push(t) - 1, q = lap.best; this.note = q ? { txt: gap(t - q.splits[i]), hue: hue(t - q.splits[i]), t: 4 } : { txt: clock(t), hue: '', t: 4 }; }
  finish(lap, t) {
    lap.t = t; lap.splits.push(t); const q = lap.best, d = q && t - q.t; this.note = { txt: q ? gap(d) : '', hue: q ? hue(d) : '', t: 5, lap: `Lap ${clock(t)}` };
    if (!q || d < 0) this.keep(lap); const by = q && Math.round(-d * 10) / 10; this.say(!q ? `${clock(t)}. That is the time to beat.` : d < 0 ? `${clock(t)}. A new best lap${by >= 0.1 ? `, by ${by.toFixed(1)} seconds` : ''}.` : `${clock(t)}. The best is still ${clock(q.t)}.`, 6);
  }
  /** Before every picture. real: seconds since the last one. */
  draw(real) {
    const S = this.S, lap = S.mode === 'drive' || S.mode === 'pause' ? this.lap : null, N = this.note; if (this.box.hidden !== !lap) { this.box.hidden = !lap; $('task').hidden = !!lap; } if (!lap) this.note = null; else {
      const txt = clock(lap.t); if (txt.length !== this.cells.length) { this.cells = [...txt].map((c) => { const i = document.createElement('i'); if (!/\d/.test(c)) i.className = 'p'; return i; }); $('lapT').replaceChildren(...this.cells); } this.cells.forEach((c, i) => { if (c.textContent !== txt[i]) c.textContent = txt[i]; });
      if (N) N.t -= S.mode === 'pause' ? 0 : real; const set = (id, k, v) => { if ($(id)[k] !== v) $(id)[k] = v; }; set('lapB', 'textContent', lap.void ? 'Does not count' : N?.lap && N.t > 0 ? N.lap : lap.best ? `Best ${clock(lap.best.t)}` : 'First lap'); set('lapD', 'textContent', N && (lap.best || N.t > 0) ? N.txt : ''); set('lapD', 'className', `${N?.hue || ''}${N?.t > 0 ? ' new' : ''}`); this.box.classList.toggle('void', !!lap.void);
    }
    if (S.mode === 'pause') { const a = S.back === 'foot' ? this.world.locate(this.foot.x, this.foot.z, {}) : this.world.locate(this.truck.p[0], this.truck.p[2], {}), R = this.truck.R; if (!$('pause').contains(chart.svg)) this.button.parentNode.after(chart.svg); chart.here(a.s, a.d, S.back === 'foot' ? this.foot.yaw : Math.atan2(R[2], R[8])); chart.part(lap ? lap.run / this.line.len : 0); }
    this.haunt(lap);
  }
  /** The ghost: made when there is a lap to drive, or when the first one is a third over, one step of the work for each picture. */
  haunt(lap) {
    const T = this.truck, kind = T.S.kind; let g = this.ghost; if (g && (g.kind !== kind || !this.on)) { g.drop(); g = this.ghost = null; } if (!this.on) return;
    if (!g) { if (this.S.mode === 'load' || !(this.best()?.reel || (lap && !lap.void && lap.splits.length))) return; g = this.ghost = new Ghost(this.make, kind); }
    if (g.work) { if (!g.work.next().done) return; g.work = null; this.scene.add(g.root); const r = this.renderer; r.setRenderTarget(this.rt); r.compileAsync(g.root, this.cam, this.scene).then(() => { g.ready = 1; }); r.setRenderTarget(null); return; }
    if (!g.ready) return; const c = this.cam.position, e = this.cam.matrixWorld.elements, p = g.root.position; if (g.ready < 3) { const first = g.ready++ === 1; g.root.traverse((q) => { if (q.isMesh && !q.isInstancedMesh) q.frustumCulled = !first; }); g.k.value = 0; if (first) { p.set(c.x - 300 * e[8], c.y - 300 * e[9], c.z - 300 * e[10]); g.root.visible = true; return; } }      // drawn once, far off and invisible: so the graphics card has its corners before she is needed
    const q = lap?.best, over = q?.reel ? lap.t - q.t : 1; if (over >= 0.8) { g.root.visible = false; return; }
    g.pose(q.reel.at(lap.t, this.v), this.O, lap.t, T); const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, far = Math.hypot(x, y, z), ahead = -(x * e[8] + y * e[9] + z * e[10]), side = Math.sqrt(Math.max(0, far * far - ahead * ahead)), own = Math.hypot(p.x - T.p[0], p.y - T.p[1], p.z - T.p[2]);
    const k = smooth(4.5, 8.5, far) * (ahead > 0 ? lerp(1, smooth(7, 15, far), smooth(2.6, 1.2, side)) : 1) * smooth(1.2, 5, own) * (1 - smooth(0, 0.8, over)); g.k.value = k; g.root.visible = k > 0.01;      // too near, or right before one's eyes, or where she herself is: it makes way
  }
}
