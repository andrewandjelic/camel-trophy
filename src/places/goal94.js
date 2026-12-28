/* The end of the Andes of 1994: on the beach before the Pacific, beside the banner, the two trucks that waited up at the pass, lamps lit, and eight of the crews, who go wild when she comes down to the water. Without the coast (COAST in leap94.js) all of it stands on the shore of the salt, and the Dutch truck with it.
 * It answers to the same names as the camp of 1993 (people in main.js): group, much, update(), sound(), reset(), cheer(). Where it is comes from ONE number, GOAL in andes.js, by goal() in climb.js: u metres beyond the banner, v to the left of the way.
 * NOTHING OF IT IS THERE before she is down in the cleft (FROM): then it is made, a piece with each picture, while there is a mountain between her and it. One drawing call for the people; the trucks are those of the pass, and stand up there again as soon as she is taken back to the other side (home()).
 * Who stands where, what they wear and that they go this mad: ASSUMED, after films of the finishes of those years. */
import * as THREE from 'three';
import { lerp, rng } from '../world.js'; import { sendRows } from '../send.js'; import { ask, unpack } from '../early.js'; import { buffers, whole } from '../road/kit91.js'; import { numbers, MOVE, TEXELS } from '../road/bodies.js'; import { KINDS } from '../road/folk.js'; import { Body86, cloth, BULBS } from './skins.js'; import { Crowd, build } from './crowd.js'; import { patterns } from './camp.js'; import { metre } from '../andes.js';
const FROM = metre(800, -3), BACK = metre(1000, 30), SEEN = 420, TAU = 2 * Math.PI, { hypot } = Math;      // FROM: the metre of the road from which on it is made, inside the cleft; BACK: before that one the trucks are up at the pass
/** Where the trucks stand: [u, v, how they are turned against the way, in degrees]: noses to the way, on the right of it, for there the last page leaves room beside its list. She rolls out twenty to forty metres, and then they are beside her. */
const SALT = { cars: [[39.6, -11.8, 97], [44.8, -12.4, 85], [50.2, -11.6, 102]],
/** who, u, v, what they have in their hands, the dice for their looks. */
  fans: [['man', 2.6, 7.4, 'flag', 41], ['woman', 4.4, -7.6, '', 57], ['man', 13.6, 7.6, '', 23], ['man', 15.4, 8.2, 'flag', 35], ['woman', 31.6, -7.7, '', 12], ['man', 37.4, -8.1, 'flag', 77], ['man', 39.0, -7.7, '', 64], ['man', 44.6, -7.9, '', 91]], way: 5.6, mid: 26 };
/** On the beach they stand before the banner, which hangs 33 m before the water is as deep as a hand. She comes down anywhere between the straight way (v -4) and the one over the higher edge (v 23), the Dutch at v -13: both sides of that stay free, and whoever is in the way all the same runs. */
const BEACH = { cars: [[-39.0, -25.4, 96], [-32.6, -25.8, 84]], fans: [['man', -35.5, 30.4, 'flag', 41], ['woman', -33.0, 31.2, '', 57], ['man', -27.4, 30.0, '', 23], ['man', -21.0, 31.6, 'flag', 35], ['woman', -37.4, -21.6, '', 12], ['man', -30.6, -21.4, 'flag', 77], ['man', -26.0, -21.8, '', 64], ['man', -20.4, -22.6, '', 91]], way: 18.5, mid: -30 }, PLACE = { id: 'goal94' };

class Fans extends Crowd {
  static make(W, at, yaw, plan) { const c = Object.assign(Object.create(Fans.prototype), { w: W, plan, R: rng(1994), list: [], news: [[], []], t: 0, fields: new Map([[PLACE, { map: new Map(), houses: [] }]]), party: 0, spray: null, home: PLACE, at }), D = rng(17);
    plan.fans.forEach(([who, u, v, more, look], i) => { const K = KINDS[who], p = at(u, v), a = yaw + (v > 0 ? -1 : 1) * 1.45 + 0.4 * (D() - 0.5) + (u < 10 && u > plan.mid ? 0 : v > 0 ? -0.5 : 0.5); c.list.push({ id: i, look, who, K, q: PLACE, does: 'stand', more, wear: 'crew', x: p.x, z: p.z, y: c.floor(p.x, p.z), yaw: a, hx: p.x, hz: p.z, hyaw: a, tall: lerp(...K.tall, D()), dice: D(), v: 0, dx: 0, dz: 0, ph: D() * TAU, A: 0, run: 0, sit: 0, seat: 0, gaze: 0, nod: 0, there: 1, hop: 0, pose: new Float32Array(11), mode: 'ease', t: 2 + 8 * D(), calm: 0, plan: 0, tx: p.x, tz: p.z, go: 0, pen: null, gone: false, head: 0, act: 0, wave: 1.5 * D(), stir: true, slip: 0, call: D(), near: 99, up: 0 }); }); return c; }
  /** Nobody walks on to the course, and nobody through a truck. */
  what(q, x, z) { const [u, v] = this.own(x, z); const { way, cars, mid } = this.plan; return Math.abs(v) < way ? 8 : cars.some(([a, b]) => Math.abs(u - a) < 1.6 && Math.abs(v - b) < 3) ? 1 : hypot(u - mid, v) > 42 ? 4 : 0; }
}

export class Goal94 {
  /** o: { S, world, scene, cam, renderer, cars: () => [[truck, model], ...] the three of the pass, again: puts them back there, truck: () => hers, walker: () => whoever is on foot, goal: () => { place(u, v), beyond(s, d), yaw }, metre: () => where she is on the road }. */
  constructor(o) { Object.assign(this, o); this.w = this.world; this.group = new THREE.Group(); this.group.visible = false; this.much = 1; this.step = 0; this.moved = false; this.cold = 0; this.glee = 0; }
  reset() { this.work = null; this.moved = false; this.step = 0; this.glee = 0; this.group.visible = false; this.folk?.reset(); if (this.folk) this.folk.party = 0; }      // the trucks are put back by whoever begins the day anew (dress() and park() in main.js)
  home() { this.reset(); this.again(); }
  *raise() {
    const G = this.goal(), yaw = G.yaw, plan = G.free ? BEACH : SALT; this.moved = true; for (const [i, [t, m]] of this.cars().slice(0, plan.cars.length).entries()) { const [u, v, turn] = plan.cars[i], p = G.place(u, v); t.place(p.x, -p.z, yaw + turn * Math.PI / 180); t.input.hand = 1; t.input.throttle = t.input.steer = 0; t.still = false; for (let k = 0; k < 20; k++) { for (let j = 0; j < 10; j++) t.step(1 / 240); yield; } t.v.fill(0); t.om.fill(0); t.still = true; t.awake = 0; t.moved = true; m.update(t, 0.1); m.lights(2, 0); yield; }
    if (!this.mesh) { yield* this.build(G, plan); this.group.traverse((o) => { o.frustumCulled = false; }); ask(this.renderer, this.group, this.cam, this.scene); yield; } for (let n = 0; n < 900 && unpack(this.renderer); n++) yield;
  }
  *build(G, plan) {
    const k = new Body86(), folk = this.folk = Fans.make(this.w, (u, v) => G.place(u, v), G.yaw, plan); folk.own = (x, z) => G.beyond(x, -z); k.lod = 1; for (const f of folk.list) { k.id = f.id; build(k, { ...f, id: f.look }, 1); yield; }
    k.C.length = 0; const g = buffers(k); g.setAttribute('j', new THREE.BufferAttribute(new Float32Array(k.J), 4)); g.setAttribute('e', whole(new Uint8Array(k.E))); g.setIndex(k.I); const N = folk.list.length, S = this.state = new Float32Array(TEXELS * N * 4), t = this.tex = new THREE.DataTexture(S, TEXELS, N, THREE.RGBAFormat, THREE.FloatType); for (const f of folk.list) numbers(S, f); t.needsUpdate = true; yield;
    this.U = { uSkins: { value: patterns() }, uFolk: { value: t }, uDamp: { value: 0 }, uEye: { value: new THREE.Vector3() }, uNear: { value: 1e5 }, uT: { value: 0 }, uGust: { value: 0.3 }, uOn: { value: 0 }, uBulb: { value: Array.from({ length: BULBS }, () => new THREE.Vector4(0, -1e4, 0, 1)) } }; const o = this.mesh = new THREE.Mesh(g, cloth('goal94', this.U, MOVE)); o.matrixAutoUpdate = false; o.receiveShadow = true; this.group.add(o);
  }
  /** She is through under the banner. */
  won() { this.glee = 14; }
  update(cam, dt, hour, { gust = 0.2 } = {}) {
    const { S } = this, u = this.metre(); if (this.moved && u < BACK && S.mode !== 'cut') this.home(); if (this.step < 1000) { if (u > FROM && S.mode !== 'load' && S.mode !== 'menu') { this.step = 1; this.work ||= this.raise(); if (this.work.next().done) { this.work = null; this.step = 1000; this.cold = 3; } } return; }
    const p = this.folk.list[0], d = hypot(cam.position.x - p.hx, cam.position.z - p.hz); if (this.cold > 0) this.cold--; if (!(this.group.visible = d < SEEN || this.cold > 0)) return; const { U, folk } = this; U.uT.value = (U.uT.value + dt) % 6283; U.uEye.value.copy(cam.position); U.uGust.value = 0.15 + 0.6 * gust; this.glee = Math.max(0, this.glee - dt); folk.party = this.glee;
    if (dt > 0) folk.update(dt, { trucks: [this.truck()], walker: this.walker(), eye: cam.position }); const news = []; for (const f of folk.list) if (f.dirty) { numbers(this.state, f); f.dirty = false; news.push(f.id); } if (news.length) { if (this.cold > 0) this.tex.needsUpdate = true; else sendRows([[this.tex, news]]); }
  }
  sound(ear, noise) { if (this.step < 1000 || !this.group.visible) return undefined; for (const q of this.folk.events()) noise(q.what, 0.8 * q.a, [q.x, q.y, q.z], { f: q.f }); return undefined; }
  cheer(p) { if (p && this.step >= 1000) this.folk.cheer(p[0], p[2]); }
}
