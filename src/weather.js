/* The weather: a shower that draws up, pours and moves on. One small state with inertia, and all that has to do with it is read off here: light, sky, haze, wind, rain, thunder, wet ground, wet paint. Nothing of it can jump, whoever orders what.
 * Somebody orders rain (S.pour: the button of the free roam, the first trial, the road to Burundi), and from then on it takes its course: gusts, a dark wall on one side of the sky, a rumble far off, the sun goes, the first single drops, and then the downpour. It ends the same way: thinner, a last drizzle, the clouds open on the side they came from, the sun is back, and what is wet dries slowly.
 * Two edges do it all: front, how far the storm has come over the sky, and back, how far its rear edge has, 0 to 1 each. Between them it is dark, and the rain falls once the front is well past overhead, until the rear edge comes up.
 * What it does to the hour's light is in storm() (hours.js). On the trail in Malaysia the weather belongs to the place (DAY in main.js); there Eased takes care that it does not jump either. */
import { clamp, lerp, smooth, noise } from './world.js';
/** Seconds from the first sign to full rain, and from the first gap in the clouds to a clear sky, for a shower that somebody has ordered with the button. One that comes by itself takes 30 to 40 (road/day.js), that of the first trial is timed so that it breaks when she is there (squall.js). */
export const SOON = 15, GONE = 22;
const SOFT = 0.16, RAGGED = 0.10, SOUND = 343, FASTEST = 0.27, PI = Math.PI, CALM = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1;      // FASTEST: none of its numbers goes from nothing to all in less than three seconds. SOFT: half the width of an edge, as a cosine. RAGGED: how far its shreds hang out. CALM: whoever has asked the computer for less movement gets weaker flashes
/** Where an edge stands in the sky, as a cosine: 1 is the horizon the storm comes from, 0 overhead, -1 the other horizon. Far off it rises slowly, overhead it races. */
const edge = (f) => { const g = f ** 1.55; return Math.cos(PI * g) + (SOFT + RAGGED + 0.02) * (1 - 2 * g); };
const past = (w, c) => smooth(c - 0.42, c + 0.42, w), share = (c) => { c = clamp(c, -1, 1); return (Math.acos(c) - c * Math.sqrt(1 - c * c)) / PI; };      // past: how much of a light that stands at w is behind the edge c: thin clouds run ahead of the wall, so the sun does not go out like a lamp. share: how much of the light of the sky comes from behind it
/** For the two skies (clouds.js, ground.js): uFront: x, z: where the storm comes from, then its two edges. uBolt: where it has just lightened, and how brightly. uShow: how strong a rainbow is, how thick the air is with rain, how much of the sky is covered. */
export const WALL = `
  uniform vec4 uFront, uBolt; uniform vec3 uShow;
  vec2 stormAt(vec3 d, float n){ float w = dot(d.xz, uFront.xy) + n*${RAGGED.toFixed(2)}; return vec2(smoothstep(uFront.z-${SOFT}, uFront.z+${SOFT}, w)*(1.-smoothstep(uFront.w-${SOFT}, uFront.w+${SOFT}, w)), w-uFront.z); }      // how much of it stands there, and how deep in it that is. n: -1 to 1
  vec3 lightning(vec3 d){ return uBolt.w*vec3(.70,.78,1.)*(.22 + 1.6*pow(max(dot(d, uBolt.xyz), 0.), 14.)); }
  vec3 rainbow(vec3 d, vec3 s){ float q = -dot(d, s), t = (q-.7385)/.0215; vec3 e = vec3(t)-vec3(.16,.50,.84); return uShow.x*(max(1.-e*e*9., 0.)*vec3(.95,.85,1.) + .16*smoothstep(1., 1.6, t)*(1.-smoothstep(1.6, 9., t))); }      // 42 degrees round the point opposite the sun, red outside, and a little brighter inside of it
`;

/** Lightning, and the thunder that comes after it, 343 m a second. */
class Bolts {
  constructor() { this.off = false; this.clear(); }      // off: for checks that look for jumps
  clear() { this.light = 0; this.fresh = false; this.t = 99; this.power = 0; this.gap = 0.2; this.at = [1, 0.3, 0]; this.due = []; this.wait = 4 + 8 * Math.random(); }
  /** It has lightened far metres off, in the direction a (radians, x towards z). Two flickers at most: more of them in a second are bad for some people. */
  strike(far, a) { if (this.off) return; this.fresh = true; const up = clamp(500 / far, 0.10, 0.5), l = Math.hypot(1, up); this.at = [Math.cos(a) / l, up / l, Math.sin(a) / l]; this.power = CALM * clamp((420 / far) ** 0.75, 0.10, 1); this.far = far; this.t = 0; this.gap = 0.17 + 0.16 * Math.random(); this.due.push({ t: far / SOUND, a: clamp(1 - 0.8 * Math.log(Math.max(90, far) / 90) / Math.log(55), 0.12, 1), x: Math.cos(a), z: Math.sin(a) }); }
  /** rain: how hard it pours. Returns the thunder that is to be heard now: [{ a: how near, x, z }]. */
  step(dt, rain) {
    this.t += dt; const p = (t) => (t < 0 ? 0 : t < 0.03 ? t / 0.03 : Math.exp((0.03 - t) / 0.085)); this.light = this.t > 1.6 ? 0 : this.power * Math.min(1, p(this.t) + 0.7 * p(this.t - this.gap) + 0.16 * smooth(0, 0.1, this.t) * smooth(1.5, 0.3, this.t));
    if (rain > 0.6 && !this.off && (this.wait -= dt) < 0) { this.wait = 9 + 17 * Math.random(); this.strike(330 * 11 ** Math.random(), 2 * PI * Math.random()); }
    if (!this.due.length) return this.due; const now = this.due.filter((q) => (q.t -= dt) <= 0); if (now.length) this.due = this.due.filter((q) => q.t > 0); return now;
  }
}

export class Weather {
  constructor() { this.bolts = new Bolts(); this.time = 0; this.clear(); }
  /** Fair and dry, at once. from: where the storms come from, that is where the gusts in the grass come from (grass.js), if nobody says otherwise. */
  clear() { Object.assign(this, { arc: 0, step1: 1, from: [-0.83, -0.56], front: 0, back: 0, vf: 0, vb: 0, wet: 0, most: 1, come: SOON, leave: GONE, told: 0, want: false }); this.bolts.clear(); this.read(null, 1); }
  /** At once, for a black screen and for checks: 1 a downpour, 0 a clear sky. How wet everything is stays as it is. */
  set(k) { this.front = clamp(k, 0, 1); this.back = this.vf = this.vb = 0; this.told = 9; this.read(null, 1); }
  /** How long the next shower takes to come and to go, and from where: a: radians, x towards z. Only a sky without clouds can turn round. */
  course(come, leave, a) { this.come = come; this.leave = leave; if (a !== undefined && !this.front) this.from = [Math.cos(a), Math.sin(a)]; }
  /** One step. want: it is to rain. sun: where the light comes from. Returns the thunder that is to be heard now. */
  step(dt, want, sun) {
    if (dt <= 0) { this.read(sun, 0); return []; } this.time += dt; if (want && !this.want) this.told = this.front > 0.3 ? 9 : 0; this.want = want;
    const F = want && this.front < this.most ? 1 / this.come : 0, B = want ? (this.back > 0 ? -1.6 / this.come : 0) : this.front > 0 ? 1 / this.leave : 0, e = 1 - Math.exp(-dt / 0.7); this.vf += (F - this.vf) * e; this.vb += (B - this.vb) * e;      // neither edge starts or stops with a jerk
    this.front = clamp(this.front + this.vf * dt, 0, Math.max(this.most, this.front)); this.back = Math.max(0, this.back + this.vb * dt); if (this.back > 0 && (this.back >= 1 || edge(this.back) < edge(this.front) - 2 * SOFT)) this.front = this.back = this.vf = this.vb = 0;      // it has moved on
    this.read(sun, 1 - Math.exp(-dt / 0.5), this.step1 = dt * FASTEST); this.wet = clamp(this.wet + dt * (this.rain > 0.04 ? this.rain / 15 : -1 / 90), 0, 1);      // the clay is soaked after a quarter of a minute, and dries in a minute and a half
    for (const [k, at, far] of [[1, 0.13, 2500], [2, 0.36, 2100], [3, 0.55, 1500]]) if (want && this.told < k && this.front > at) { this.told = k; this.bolts.strike(far * (0.9 + 0.25 * Math.random()), Math.atan2(this.from[1], this.from[0]) + 0.9 * (Math.random() - 0.5)); }      // it announces itself: a gleam in the wall, and seconds later a rumble
    if (want && this.most < 1 && this.front > this.most - 0.03 && (this.bolts.wait -= dt) < 0) { this.bolts.wait = 7 + 9 * Math.random(); this.bolts.strike(1900 + 1200 * Math.random(), Math.atan2(this.from[1], this.from[0]) + 1.1 * (Math.random() - 0.5)); }      // a storm that waits grumbles
    return this.bolts.step(dt, this.rain);
  }
  /** What comes of it. e: how far these numbers follow in this step, 1: all the way; most: and by no more than this. */
  read(sun, e, most = 0) {
    const f = this.front, b = this.back, c = edge(f), d = edge(b), w = sun ? sun.x * this.from[0] + sun.z * this.from[1] : 0.4, to = (k, v) => { this[k] = e === 1 ? v : this[k] + clamp((v - this[k]) * e, -most, most); }; this.edges = [...this.from, c, d];
    to('cloud', clamp(share(c) - share(d), 0, 1));                                                       // how much of the sky is covered
    to('hid', past(w, c) * (1 - past(w, d)));                                                            // how much of the sun is
    to('rain', 0.95 * (0.03 * smooth(0.60, 0.74, f) + 0.97 * smooth(0.70, 1, f)) * (0.93 * (1 - smooth(0.03, 0.38, b)) + 0.07 * (1 - smooth(0.36, 0.68, b))));      // single drops first and last
    to('veil', smooth(0.62, 1, f) * (1 - smooth(0.03, 0.55, b)));                                        // how thick the air is with it
    to('first', smooth(0.57, 0.63, f) * (1 - smooth(0.76, 0.92, f)) * (1 - smooth(0, 0.1, b)));           // the first drops: few, but fat
    to('gloom', smooth(0.25, 0.62, f) * (1 - smooth(0.74, 1, f)) * (1 - smooth(0, 0.3, b)));              // it gets dark before it breaks
    const rim = (x) => Math.acos(clamp(x, -1, 1)) / PI; to('pall', smooth(0.04, 0.30, rim(c) - rim(d)) * (1 - this.cloud));      // how much of the horizon it stands on, as long as the rest of the sky is clear: hills under a storm are dark
    to('windy', smooth(0.03, 0.28, f) * (1 - smooth(0.12, 0.75, b))); to('blow', 0.80 + 0.70 * smooth(0.30, 0.62, f) - 0.30 * smooth(0.80, 1, f));      // gusts run ahead of it, and are hardest right before the rain
  }
  /** The wind: base, as it would blow at this hour without a storm. */
  wind(base) { return lerp(base, this.blow * (1 + 0.20 * noise(this.time * 0.43, 7.7) + 0.09 * noise(this.time * 1.3, 2.1)), this.windy); }
  /** How strong a rainbow stands in it: the sun has to be out, and not too high, while it still rains. high: degrees above the horizon. */
  bow(high) { const v = smooth(0.35, 0.95, 1 - this.hid) * smooth(0.10, 0.45, this.back) * smooth(0.001, 0.03, this.rain) * smooth(0.5, 4, high) * smooth(41, 34, high); return this.arc = clamp(v, this.arc - this.step1, this.arc + this.step1); }
}

/** The record of a place on the trail (dayAt() in main.js), but no part of it faster than an eye would believe. D: as the table has it, now: at once, and so it is when she has been set down somewhere else behind a black screen. */
/** The sun of the trail moves only while it throws no shadows: early in the morning behind a bank of mist, in the afternoon behind the rain. FAR: from so many degrees on it has to move, and then its light goes first and comes back once it stands where it should. So whoever drives fast gets the same sun as everybody else, a few metres further on. */
const FAR = 4, turn = (a) => ((a + 540) % 360) - 180;
/** How much stronger or weaker its light may get in a second. As long as the shadows are weak that is little, or they would go out like a lamp: from full to none in three seconds. */
const fade = (I) => (I > 2.8 ? 9 : 0.5 + 0.45 * Math.max(0, I - 1));
export class Eased {
  step(D, dt, now) {
    if (Math.abs(D.s - this.s) > 25) now = true; this.s = D.s; const o = this.o ||= {}, still = !now && o.I > 0.45, far = !now && o.I !== undefined && Math.abs(turn(D.az - o.az)) + Math.abs(D.el - o.el) > FAR, step = dt * fade(o.I); for (const k in D) { const v = far && k === 'I' ? Math.min(D.I, 0.25) : D[k], e = now ? 1 : 1 - Math.exp(-dt / (far && (k === 'I' || k === 'el' || k === 'az') ? 1 : 2.4)); o[k] = now || o[k] === undefined ? (Array.isArray(v) ? [...v] : v) : Array.isArray(v) ? v.map((x, i) => lerp(o[k][i], x, e)) : k === 'az' || k === 'el' ? (still ? o[k] : o[k] + turn(v - o[k]) * e) : k === 'I' ? o[k] + clamp((v - o[k]) * e, -step, step) : lerp(o[k], v, e); }      // still: as long as the sun throws shadows it does not move
    const r = o.rain / 0.95, first = smooth(0.005, 0.03, r) * (1 - smooth(0.10, 0.4, r)), most = FASTEST * dt; this.first = now ? first : clamp(first, (this.first || 0) - most, (this.first || 0) + most); return { ...o, rain: o.rain * lerp(0.25, 1, smooth(0.02, 0.35, r)), first: this.first };      // single drops first
  }
}
