/* Who is there in the Andes of 1994: beside the trucks that are parked at the pass three of the event's crew in warm jackets, two of whom look at the mountains while the third beats his arms against the cold and lifts a hand to whoever comes by; and at the stone house on the way down the woman who lives there, with her child, between the pen of the llamas and the road: they look up, wave, and turn after her.
 * They move and think like the people of 1991 (road/bodies.js, road/folk.js), so nobody is ever hit here either, and all five are one drawing call. In the dark and in a snowstorm they go in, the three into their trucks, the two into the house.
 * Nothing of this is there when the chapter starts. main.js asks for this file when the pass or the house is some three hundred metres off, and come() then makes everything in small pieces between the pictures, waits until the driver has translated the two shaders, and only then puts them there. It answers to the same names as People in road/people.js: group, much, update(), sound(), reset(), cheer(). Clothes: as on photographs of the event and of the Puna in those years, ASSUMED in every detail. */
import * as THREE from 'three'; import { clamp, lerp, rng } from '../world.js'; import { sendRows } from '../send.js'; import { from } from '../hear.js'; import { ask, shades, unpack } from '../early.js'; import { Eye, stuff, shadow, buffers, whole } from '../road/kit91.js'; import { Body, numbers, MOVE, TEXELS } from '../road/bodies.js'; import { Folk, KINDS, outline, off } from '../road/folk.js'; import { person } from './person.js'; import { place, PASS } from '../andes.js'; import { HUT } from '../descent.js';
const { hypot, abs, cos, sin, atan2, min, PI } = Math, TAU = 2 * PI, RAD = PI / 180, N = 256, turned = (a) => a - TAU * Math.round(a / TAU), SKIN = { plain: 0, stripe: 1 }, CARRY = { laugh: 85, cheer: 110, call: 70 };
/** [who, along the road or the house, to the left of that, which way they look in degrees, what they do, more, wear]. */
const THREE_AT_THE_PASS = [['man', 0.7, 3.6, 176, 'cold', '', 'cold'], ['man', 9.6, 6.6, 82, 'view', '', 'cold'], ['man', 10.7, 6.2, 104, 'view', '', 'cold']], TWO_AT_THE_HOUSE = [['woman', 14.9, -20.0, 215, 'stand', '', 'puna'], ['girl', 13.6, -19.4, 200, 'wave', '', 'puna']];      // these two have come some way towards the road, seven and eight metres from it

class Few extends Folk {
  /** Its own constructor would fill the villages of 1991. */
  static at(G) {
    const c = Object.assign(Object.create(Few.prototype), { w: G.world, G, R: rng(1994), list: [], news: [[], []], t: 0, fields: new Map(), much: 1 }), D = rng(94), p = place(PASS), k = cos(HUT.a), n = sin(HUT.a), pass = { id: 'pass', at: (a, b) => { const q = place(PASS + a, b); return [q.s, -q.d]; }, x: p.s, z: -p.d, yaw: p.yaw, wide: 24, folk: THREE_AT_THE_PASS }, hut = { id: 'hut', at: (a, b) => [HUT.s + a * k + b * n, -HUT.d - a * n + b * k], x: HUT.s, z: -HUT.d, yaw: HUT.a, wide: 32, keen: 58, folk: TWO_AT_THE_HOUSE };
    for (const q of [pass, hut]) { c.fields.set(q, { map: new Map(), houses: [] }); for (const [who, a, b, look, does, more, wear] of q.folk) { const K = KINDS[who], [x, z] = q.at(a, b), yaw = turned(q.yaw + look * RAD), f = { id: c.list.length, who, K, q, does, more, wear, beast: false, x, z, y: 0, yaw, hx: x, hz: z, hyaw: yaw, tall: who === 'girl' ? 1.14 : who === 'woman' ? 1.55 : lerp(1.72, 1.83, D()), dice: D(), v: 0, dx: 0, dz: 0, ph: D() * TAU, A: 0, run: 0, sit: 0, seat: 0, gaze: 0, nod: 0, there: 1, hop: 0, pose: Float32Array.from([0.08, 0.10, 0.22, 0, 0.06, 0.10, 0.20, 0, 0, 0, 0]), mode: 'ease', t: 1 + 5 * D(), calm: 0, plan: 0, tx: x, tz: z, go: 0, pen: null, gone: false, head: 0, act: 0, wave: 1.5 * D(), stir: true, slip: 0, call: 5 + 9 * D(), near: 99 }; f.y = c.floor(x, z); c.list.push(f); } } return c;
  }
  /** What is at a place: a parked truck, a wall, the road, a slope nobody walks on, or ground too far from where they belong. */
  what(q, x, z) {
    const M = this.fields.get(q).map, i = Math.floor(x * 2), j = Math.floor(z * 2), key = i * 8192 + j; let c = M.get(key); if (c !== undefined) return c; c = 0; x = (i + 0.5) / 2; z = (j + 0.5) / 2; const W = this.w; if (hypot(x - q.x, z - q.z) > q.wide) c |= 4; if (W.trunks.some((t) => (t.solid || t.r > 0) && abs(t.x - x) < 6 && hypot(t.x - x, t.z - z) < t.r + 0.25) || this.G.parked().some((t) => hypot(t.p[0] - x, t.p[2] - z) < 5 && off(outline(t, 0), x, z) < 0.35) || abs(W.height(x, z) - W.height(q.x, q.z)) > 3) c |= 1;
    if (q.id === 'pass') { const u = (x - q.x) * cos(q.yaw) - (z - q.z) * sin(q.yaw), p = place(PASS + u); if (abs((-z - p.d) * cos(p.yaw) - (x - p.s) * sin(p.yaw)) < 2.5) c |= 8; } M.set(key, c); return c;
  }
  /** Where they go in: behind the parked truck next to them, or by the door of the house. */
  door(f) { if (f.q.id === 'hut') return f.q.at(-0.45, 3.0); const [t] = [...this.G.parked()].sort((a, b) => hypot(a.p[0] - f.x, a.p[2] - f.z) - hypot(b.p[0] - f.x, b.p[2] - f.z)); return t ? [...t.on(1.45, 0, 0.1)].filter((_, i) => i !== 1) : [f.hx, f.hz]; }
  live(f, dt, T, trucks, walker, night, wet) {
    super.live(f, dt, T, trucks, walker, night, wet); if (f.mode === 'flee' || f.gone || f.mode === 'in') return; const n = f.near, close = n < (f.does === 'view' ? 17 : 30);
    if (f.does === 'view') { f.go = hypot(f.x - f.hx, f.z - f.hz) > 0.4 ? f.go : 0; const look = close && (this.t + 7 * f.dice) % 9 < 4.4; f.face = f.hyaw + (look ? clamp(turned(f.towards(T) - f.hyaw), -0.9, 0.9) : 0); f.gazeTo = look ? clamp(turned(f.towards(T) - f.yaw), -1.15, 1.15) : 0.35 * sin(this.t * 0.23 + 9 * f.dice); f.act = look ? (f.dice < 0.5 ? 'wave' : 'hand') : f.dice < 0.5 ? 'hips' : 'shade'; }      // the view first; only when somebody drives by behind them they look round
    if (f.does === 'cold' && f.go === 0) { const greet = close && (this.t + f.wave) % 8 < 3.2; f.act = greet ? 'wave' : (this.t + 5 * f.dice) % 11 < 7.5 ? 'cold' : 'rest'; if (close && T) { f.gazeTo = clamp(turned(f.towards(T) - f.yaw), -1.1, 1.1); if (abs(turned(f.towards(T) - f.yaw)) > 0.9) f.face = f.towards(T); } }
  }
}
const towards = function (T) { return T ? atan2(-(T.p[2] - this.z), T.p[0] - this.x) : this.hyaw; };

// ---------- made in small pieces ----------
const nap = (ms = 0) => new Promise((r) => setTimeout(r, ms)), PAINT = {
  plain: (g, ink, R, spot) => { ink(0.5, 0.12, 0.5); g.fillRect(0, 0, N, N); for (let i = 0; i < 70; i++) spot(R() * N, R() * N, 8 + 34 * R(), ink(0.44 + 0.12 * R(), 0.30 * R(), 0.5, 0.07)); },
  // wool from the loom: broad and narrow stripes, and the threads across them
  stripe: (g, ink, R) => { ink(0.5, 0.06, 0.5); g.fillRect(0, 0, N, N); for (const [y, h, k, t] of [[10, 18, 0.95, 0.52], [32, 4, 0.8, 0.40], [40, 4, 0.8, 0.40], [74, 9, 0.9, 0.36], [96, 30, 0.10, 0.36], [102, 5, 0.95, 0.55], [115, 5, 0.95, 0.55], [150, 18, 0.95, 0.52], [172, 4, 0.8, 0.40], [204, 9, 0.9, 0.36], [226, 5, 0.95, 0.55]]) { ink(t, k, 0.5); g.fillRect(0, y, N, h); } for (let y = 0; y < N; y += 3) { ink(0.30, 0.3, 0.2, 0.16); g.fillRect(0, y, N, 1); } for (let i = 0; i < 260; i++) { ink(0.3 + 0.4 * R(), R(), 0.5, 0.10); g.fillRect(R() * N, 0, 1, N); } },
};
async function skins() {
  const L = Object.keys(SKIN), D = new Uint8Array(N * N * 4 * L.length), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), u8 = (v) => Math.round(clamp(v, 0, 1) * 255), ink = (t, k, h, a = 1) => (g.fillStyle = `rgba(${u8(t)},${u8(k)},${u8(h)},${a})`), spot = (x, y, r, style) => { g.fillStyle = style; for (const o of [0, x < r ? N : -N]) { g.beginPath(); g.ellipse(x + o, y, r, 0.7 * r, 0, 0, TAU); g.fill(); } };
  for (const name of L) { PAINT[name](g, ink, rng(940 + SKIN[name]), spot); const I = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer), out = new Uint32Array(D.buffer, SKIN[name] * N * N * 4, N * N); for (let y = 0; y < N; y++) out.set(I.subarray(y * N, (y + 1) * N), (N - 1 - y) * N); await nap(); }
  const t = new THREE.DataArrayTexture(D, N, N, L.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
class Body94 extends Body { ink(a, b = a, o = {}) { super.ink(a, b, { ...o, skin: 'plain' }); this.skin = SKIN[o.skin] || 0; return this; } }

class High {
  constructor(G) { Object.assign(this, G); this.group = new THREE.Group(); this.much = 1; this.folk = Few.at(G); for (const f of this.folk.list) f.towards = towards; G.world.folk = this.folk; }
  async make() {
    const U = this.U = { uSkins: { value: await skins() }, uDamp: { value: 0 }, uHour: { value: 12 }, uEye: { value: new THREE.Vector3() }, uNear: { value: 25 }, uT: { value: 0 }, uGust: { value: 0.3 } }, k = new Body94(), L = this.folk.list; this.eye = new Eye(U); for (const f of L) { k.id = f.id; for (const [fine, key] of [[1, 'f'], [0, 'c']]) { k.lod = fine; const a = k.I.length; person(k, f, fine); f[key] = [a, k.I.length - a]; } await nap(); }
    k.C.length = 0; const g = buffers(k); g.setAttribute('j', new THREE.BufferAttribute(new Float32Array(k.J), 4)); g.setAttribute('e', whole(new Uint8Array(k.E))); this.all = new Uint32Array(k.I); g.setIndex(this.index = new THREE.BufferAttribute(new Uint32Array(this.all.length), 1)); this.index.setUsage(THREE.DynamicDrawUsage); const A = this.state = new Float32Array(TEXELS * L.length * 4), t = this.tex = new THREE.DataTexture(A, TEXELS, L.length, THREE.RGBAFormat, THREE.FloatType); for (const f of L) numbers(A, f); t.needsUpdate = true;
    const V = { ...U, uFolk: { value: t } }, o = this.mesh = new THREE.Mesh(g, stuff('folk', V, MOVE)); o.customDepthMaterial = shadow('folk', V, MOVE); o.frustumCulled = o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true; this.group.add(o); await nap(); return this;
  }
  reset() { this.folk.reset(); this.stir = true; }
  cheer(p) { this.folk.cheer(p[0], p[2]); }
  update(cam, dt, hour, { box = null, high = 800, gust = 0.3, wet = 0, D = null } = {}) {
    const { U, eye, folk } = this, moved = eye.moved(cam, high, box, this.much); U.uT.value = (U.uT.value + dt) % 3600; U.uGust.value = gust; U.uDamp.value = wet; folk.update(dt, { trucks: this.trucks(), walker: this.walker(), hour, rain: D?.snow > 0.6 ? 1 : 0, eye: eye.p });      // a few flakes do not send them in
    if (folk.stirred) { const news = []; for (const f of folk.list) if (f.dirty) { numbers(this.state, f); f.dirty = false; news.push(f.id); } sendRows([[this.tex, news]]); } if (this.stir) { for (const f of folk.list) numbers(this.state, f); this.tex.needsUpdate = true; } if (moved || folk.stirred || this.stir) this.show(); this.stir = false;
  }
  show() { const near = this.eye.near, p = this.eye.p, T = this.index.array; let n = 0, least = 1e9; for (const f of this.folk.list) { const d = hypot(f.x - p.x, f.z - p.z); if (f.there < 0.02 || d > 300) continue; BALL.center.set(f.x, f.y + 0.6 * f.tall, f.z); BALL.radius = f.tall + 0.6; if (!this.eye.view.intersectsSphere(BALL)) continue; least = min(least, d); for (const [i, l] of d < near - 2.5 ? [f.f] : d > near + 2.5 ? [f.c] : [f.f, f.c]) { T.set(this.all.subarray(i, i + l), n); n += l; } } this.mesh.geometry.setDrawRange(0, n); this.mesh.visible = n > 0; this.mesh.castShadow = least < 50; if (n) { this.index.clearUpdateRanges(); this.index.addUpdateRange(0, n); this.index.needsUpdate = true; } }
  /** For her mirrors (../rear.js): who stands behind her. */
  aft(R) { const E = R.eye; R.strew(this.mesh, this.all, this.folk.list, (f, B) => { if (f.there < 0.02 || hypot(f.x - E.x, f.z - E.z) > 120) return false; B.center.set(f.x, f.y + 0.6 * f.tall, f.z); B.radius = f.tall + 0.6; return true; }, this.U.uNear); }
  sound(ear, noise) { for (const q of this.folk.events()) { const far = hypot(q.x - ear.x, q.z - ear.z); if (far < (CARRY[q.what] || 0)) noise(q.what, 0.7 * q.a, [q.x, q.y, q.z], { far, f: q.f }); } }
}
const BALL = new THREE.Sphere();
/** G: { world, scene, cam, renderer, trucks: () => all that drive or stand about, parked: () => those at the pass, walker: () => whoever plays, on foot, or null }. */
export async function come(G) {
  const q = await new High(G).make(), { renderer, cam, scene } = G; ask(renderer, q.group, cam, scene); shades(renderer, q.group, cam, scene); renderer.getContext().flush(); for (let i = 0; i < 400 && unpack(renderer); i++) await nap(16); unpack(renderer); scene.add(q.group); q.stir = true; return q;
}
