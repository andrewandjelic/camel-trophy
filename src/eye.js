/* The eye behind her: where the chase camera stands and what it looks at, how one view goes over into another, and what a blow does to the picture. Only arithmetic, without three.js and without the page: main.js, camera(), tells it what she does and sets the real camera, and tools/test_eye.mjs drives it on its own.
 * One looks through it all the time and should never think of it. So:
 * - It has a few moods (walk, fast, back, slope, bend), each a number that goes softly to where it should be. Distance, height and look are worked out from the same numbers, so they move together and never one after the other.
 * - It minds the ground AHEAD of her and not the one she stands on: down before an edge, up before a climb. A wall is no hill.
 * - The player's hand always wins: the height he has chosen stays, and nothing begins to move by itself while he looks round.
 * - While your co-driver works, and while the train goes over the viaduct, it is the view it always was (old). At the raft there is another one (eye() in crossing.js).
 * - S.wish is the door for the trials (see wish() below).
 * Angles in radians, lengths in metres, seconds. A heading is atan2(x, z); more of it is further to the left. up: how high the eye stands over what it looks at. */
const { sin, cos, tan, atan, atan2, hypot, abs, max, min, exp, round, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** An angle the short way round. */
export const turn = (a) => a - 2 * PI * round(a / (2 * PI));
/** A number that goes softly to where it should be: it sets off slowly, arrives slowly, and never runs past it (a spring that is damped just enough). w, 1/s: after 1/w seconds a quarter of the way is done, after 4/w nine tenths. Exact however long a picture takes. */
export class Soft {
  constructor(x = 0) { this.x = x; this.v = 0; }
  to(y, w, dt) { const e = exp(-w * dt), d = this.x - y, c = (this.v + w * d) * dt; this.x = y + (d + c) * e; this.v = (this.v - w * c) * e; return this.x; }
  set(x) { this.x = x; this.v = 0; return x; }
}

/** The view as it has been since the first version, and still is wherever nothing below says otherwise: so far off, so high, so wide. */
export const BASE = { D: 7.4, up: 0.24, fov: 46 };
const WALK = { D: 0.8, up: 0.13, ahead: 2.1 };      // at a walk: further back, higher, and it looks at a point ahead of her. All of it in low range, where every rut counts: there no more than 7 m of the ground before her nose are hidden (it was 9 to 16, and all of it downhill). Three fifths of it in high range, or one would see too much roof and too little sky
const BACK = { D: 2.1, up: 0.21, ahead: -2.7, fov: 5 };     // backwards: a little like looking over one's shoulder. Some three metres of the ground behind the bumper are in the picture (it was one and a half)
const FAST = { D: -0.9, fov: 8, tilt: 0.045 };      // at 85 km/h: a wider lens and closer to her, or the fastest moment of the game would show her smallest. tilt: from 40 km/h on it looks up a little, to the land and the sky
const HAND = 2.5;                                   // s: so long after he has moved the mouse the view is still the player's

export class Eye {
  constructor(world) {
    this.w = world; for (const k of ['walk', 'fast', 'back', 'slope', 'bend', 'sky', 'calm', 'rise', 'yaw', 'high', 'far', 'tilt', 'share', 'alone', 'load', 'low']) this[k] = new Soft(); this.level = 0; this.room = new Soft(BASE.D); this.pos = { x: 0, y: 0, z: 0 }; this.to = { x: 0, y: 0, z: 0 }; this.at = { x: 0, y: 0, z: 0 }; this.lean = 0; this.fov = BASE.fov; this.secs = 1.5; this.rear = false; this.went = this.stood = this.on = 0;
  }
  /** How the ground ahead of her rises (+) or falls (-): the mean over the next metres of the way her front wheels point, as far as she gets in a second or two. What is steeper than she could climb is a wall and no hill, and what lies behind it does not count. An edge counts like a slope of thirty degrees. */
  ahead(q) {
    const { w } = this, b = clamp(tan(q.wheel) / q.long, -0.13, 0.13), n = 6, step = clamp(7 + 0.7 * abs(q.v), 8, 20) / n, y0 = q.up > 0.8 ? q.y - q.tall : w.height(q.x, q.z); let y = y0, sum = 0, k = 0;
    for (let i = 1; i <= n; i++) { const s = 2.2 + i * step, a = q.head + b * s / 2, g = max(w.height(q.x + sin(a) * s, q.z + cos(a) * s), w.waterY(q.x + sin(a) * s, q.z + cos(a) * s)), l = i > 1 ? step : s; if (g - y > 0.75 * l) break; y = max(g, y - 0.6 * l); sum += (y - y0) / s; k++; }
    return k ? atan(sum / k) : 0;
  }
  /** One picture further. q: x, y, z: her middle; tall: how high that is over the ground she stands on; head, v, wheel: her heading, her speed along her nose, the angle of her front wheels; long: her wheelbase; up: 1 upright, 0 on her side; low, gear; track: she turns on the spot, and the gun follows the view;
   *  yaw: the heading the view follows (camYaw); look: { x, y, t }, the player's hand; crew: crew.view; lift: the train on the viaduct; open: no trial is on; deep: how deep she stands in the water; wish: S.wish or null; snap: be there at once.
   *  Afterwards pos is where the eye stands, to what it looks at, lean how far it looks up from there, fov the lens. */
  step(dt, q) {
    const { w, pos, to } = this, T = q.snap ? 1e3 : dt, kmh = abs(q.v) * 3.6, hand = q.look.t < HAND, c = this.crew ||= {}; { const k = 1 - this.alone.to(q.wish?.alone ? 1 : 0, 3, T); for (const n of ['a', 'up', 'x', 'z']) c[n] = q.crew[n] * k; }
    // ----- the moods
    const old = this.calm.to(max(smooth(0, 0.05, c.up), smooth(0.04, 0.3, abs(c.a)), q.lift || 0), 4, T), mine = 1 - old;
    this.went = q.v < -0.5 ? this.went + dt : q.v > 0.3 || !this.rear ? 0 : this.went; this.on = q.v > 0.3 ? this.on + dt : 0; this.stood = abs(q.v) < 0.15 ? this.stood + dt : 0; if (q.snap || (q.wish?.alone && q.wish.yaw)) this.rear = false; else if (!hand) this.rear = this.rear ? this.on < 0.5 && this.stood < 3 : this.went > (q.gear < 0 ? 0.35 : 0.8);      // she may roll back in any gear, down a hill that was too steep. Rocking her free is not driving backwards
    const back = this.back.to(this.rear ? 1 : 0, this.rear ? 2.6 : 1.7, T) * mine, walk = this.walk.to(q.low ? 1 - smooth(25, 45, kmh) : 0.62 * (1 - smooth(15, 35, kmh)), 1.6, T) * mine * (1 - back), fast = this.fast.to(q.v > 0 ? smooth(40, 85, kmh) : 0, 1.8, T);
    const g = this.slope.to(clamp(this.ahead(q), -0.6, 0.6) * (this.rear ? 0.3 : 1), 2.2, T) * (1 - (q.lift || 0)), fall = max(0, -g), hill = max(0, g), down = min(0.36, mix(0.45, 0.86, walk) * fall * fall / (fall + 0.02)), climb = min(0.35, 0.85 * hill * hill / (hill + 0.05)), flat = 1 - smooth(0.02, 0.20, g);      // the eye turns with the slope, by about four fifths of it: down it looks over her, up it comes down and sees the top. Down an open road, faster, only by half of it, or there would be nothing but ground in the picture
    const looks = hand || abs(q.look.x) > 0.04, spin = clamp(tan(q.wheel) / q.long, -0.2, 0.2), bend = this.bend.to(looks || this.rear || q.track || q.v < 0.3 ? 0 : this.clear(q, clamp((1.85 * min(1, q.v / 2.5) + 0.05 * min(q.v, 8)) * spin * smooth(0.012, 0.06, abs(spin)), -0.42, 0.42)), 3.2, T) * mine;      // into the curve, by the way her front wheels point: in a hairpin the road stays in the picture, in an ordinary bend one still sees some of her flank, and small corrections do nothing
    const sky = this.sky.to(q.open ? smooth(14, 40, kmh) : 0, 1.2, T) * mine * (1 - smooth(0.03, 0.14, fall));
    this.wish(q.wish, hand, T); const lies = this.low.to(q.wish?.level === undefined ? 0 : 1, 4.7 / max(0.2, q.wish?.secs || this.secs), T); if (q.wish?.level !== undefined) this.level = q.wish.level;
    // ----- what they make of the view
    const a = q.yaw + q.look.x + c.a + bend + this.yaw.x + PI, sa = sin(a), ca = cos(a), want = BASE.D + WALK.D * walk + (BACK.D + 0.13 * max(0, -q.v)) * back + FAST.D * fast + 2 * (q.lift || 0) + this.far.x;
    let up = clamp(BASE.up + WALK.up * walk * flat + BACK.up * back + down - climb + q.look.y + c.up + this.high.x, -0.14 - climb, 1.3); up = mix(up, this.level + OWN * q.look.y + c.up, lies);
    to.x = q.x + c.x; to.y = q.y + 0.62; to.z = q.z + c.z; up += this.rise.to(max(0, this.free(up, sa, ca, want) - up), 6, T);
    // a truck at her tail (of: whose post that trunk is): the eye goes up until it looks over the load on its roof, 3.5 m over the ground
    { const r = cos(up) * want, x = to.x + sa * r, z = to.z + ca * r, by = w.near2.some((t) => t.of && hypot(t.x - x, t.z - z) < t.r + 1.3); up += this.load.to(by ? max(0, atan((w.height(x, z) + 3.5 - to.y) / r) - up) : 0, by ? 5 : 2, T); }
    // a trunk where the eye would stand: closer to her until it is past, quickly in and slowly out again
    let D = want; const cu = cos(up), su = sin(up); for (; D > 3.4; D -= 0.3) { const x = to.x + sa * cu * D, z = to.z + ca * cu * D, over = to.y + su * D - w.height(x, z) > 2.7; let hit = false; for (const t of w.near2) if (!t.low && !(t.of && over) && hypot(t.x - x, t.z - z) < t.r + 0.3) { hit = true; break; } if (!hit) break; } D = this.room.to(D, D < this.room.x ? 14 : 3.5, T); D = min(D, want + 0.3);
    const N = this.N ||= { x: 0, y: 0, z: 0 }; N.x = to.x + sa * cu * D; N.y = to.y + su * D; N.z = to.z + ca * cu * D;
    { const l = (WALK.ahead * walk + BACK.ahead * back) * max(0, cos(a - PI - q.head)), h = q.head; to.x += sin(h) * l; to.z += cos(h) * l; to.y += l * tan(clamp(g, -0.45, 0.45)) * 0.8; }      // the point it looks at lies ahead of her, on the ground's own slope. Whoever looks at her from the side has her in the middle
    { const wet = w.waterY(N.x, N.z); N.y = max(N.y, w.height(N.x, N.z) + 0.35, wet + 0.45 + 2.6 * smooth(1.5, 4, q.deep)); }
    if (q.snap) { pos.x = N.x; pos.y = N.y; pos.z = N.z; } else { const k = 1 - exp(-dt * mix(7, 11, fast)); pos.x += (N.x - pos.x) * k; pos.y += (N.y - pos.y) * k; pos.z += (N.z - pos.z) * k; const over = w.height(pos.x, pos.z) + 0.22 - pos.y; if (over > 0) pos.y += over; }
    to.y += 1.5 * (q.lift || 0); { const k = this.share.x; if (k > 1e-3) { to.x = mix(to.x, this.at.x, k); to.y = mix(to.y, this.at.y, k); to.z = mix(to.z, this.at.z, k); } }
    this.lean = FAST.tilt * sky + this.tilt.x; this.fov = BASE.fov + FAST.fov * fast + BACK.fov * back + 6 * (q.lift || 0);
  }
  /** As much of that turn into the bend as there is room for: in a cleft the eye would stand in the rock. */
  clear(q, b) { if (abs(b) < 0.03) return b; const { w } = this, y = q.y + 1.6; for (const k of [1, 0.6, 0.3]) { const a = q.yaw + b * k + PI, x = sin(a), z = cos(a); if (w.height(q.x + x * 7.6, q.z + z * 7.6) < y && w.height(q.x + x * 5, q.z + z * 5) < y - 0.4) return b * k; } return 0; }
  /** How high the eye has to stand so that neither a roof nor the ground comes between it and her: up, or more. Over a hill behind her it rises; only where that would be very high does it come closer as well (the trunks are looked after in step()). */
  free(up, sa, ca, D) {
    const { w, to } = this; let need = w.give?.brow ? w.give.brow(to.x, to.y, to.z, atan2(sa, ca), up, D) : up; const c = cos(need); for (const l of LINE) { const r = l * D * c, x = to.x + sa * r, z = to.z + ca * r, s = atan((max(w.height(x, z), w.waterY(x, z)) + 0.25 + 0.25 * l - to.y) / r); if (s > need) need = s; } return min(need, 1.25);
  }
  /** What a trial asks for: S.wish = { yaw, up, level, far, tilt, at, share, secs }, set anew in every picture (before camera(), in update() or step()) by whoever wants something; all of it may be left out.
   *  yaw: further round to the left, up: higher, both in radians; far: further back, m; tilt: looking up more, radians; at: [x, y, z], a point that is to be in the picture too; share: how much of the way from her to it the look goes, 0 to 1 (0.45 if it is left out); secs: how softly, 1.5 if it is left out.
   *  level: this high and no other, radians over what it looks at: whatever slope, speed and the player's hand would make of it. Of the height he has chosen a tenth counts, and moving the mouse does not hold it up (blind.js: from above the way through the grass is there to be seen).
   *  alone: true: it is a picture of its own. Whoever of the crew works out there meanwhile does not turn the eye to himself, and as long as it has turned the eye to the side (yaw) nobody looks behind her when she pulls backwards.
   *  Whoever no longer sets it lets go, and the view goes back just as softly. While the player moves the mouse it stays as it is. both() below makes one that has her and a place in the picture. */
  wish(W, hand, T) {
    if (W?.secs) this.secs = W.secs; if (hand && T < 1e2) return; const r = 4.7 / max(0.2, this.secs); this.yaw.to(W?.yaw || 0, r, T); this.high.to(W?.up || 0, r, T); this.far.to(W?.far || 0, r, T); this.tilt.to(W?.tilt || 0, r, T); this.share.to(W?.at ? W.share ?? 0.45 : 0, r, T);
    if (W?.at) { const k = this.share.x < 0.02 ? 1 : 1 - exp(-6 * min(T, 1)), p = this.at; p.x += (W.at[0] - p.x) * k; p.y += (W.at[1] - p.y) * k; p.z += (W.at[2] - p.z) * k; }
  }
}
const LINE = [0.38, 0.56, 0.78, 1], OWN = 0.1;

/** A wish for her and a place, both in the picture: the eye swings round until it looks past her at it. W: an object that is used again and again; T: the truck; yaw: the heading the view follows (camYaw.v); at: [x, y, z]. beside: how far past her, radians. It passes her on the side it is nearer to, and stays there. W.side = 0 when it is over, so that the next time it chooses anew. */
export function both(W, T, yaw, at, { beside = 0.36, up = 0.10, far = 2.2, share = 0.42, secs = 1.6 } = {}) {
  const a = turn(atan2(at[0] - T.p[0], at[2] - T.p[2]) - yaw), b = W.b = W.side ? W.b + turn(a - W.b) : a; if (!W.side || abs(b) > beside + 0.25) W.side = b > 0 ? -1 : 1; W.yaw = b + W.side * beside; W.up = up; W.far = far; W.at = at; W.share = share; W.secs = secs; return W;
}

/** From one view to another: the eye glides. Where it was and where it is to be are kept in her own axes (r, a: how far from her and on which side; y: how high), so it goes round her and not through her, and she may be on the move. */
export class Glide {
  constructor() { this.t = this.T = 0; this.was = {}; this.last = null; }
  get on() { return this.t < this.T; }
  /** Pose p, { x, y, z, yaw, pitch, roll, fov }, seen from her: at x, y, z with that heading. */
  static own(p, q, o = {}) { const dx = p.x - q.x, dz = p.z - q.z; o.r = hypot(dx, dz); o.a = turn(atan2(dx, dz) - q.head); o.y = p.y - q.y; o.yaw = turn(p.yaw - q.head); o.pitch = p.pitch; o.roll = p.roll; o.fov = p.fov; return o; }
  /** Sets off from where the last picture was taken. over: across her roof and not round her; q.top in step() says how high that is. */
  start(T, over = false) { if (!this.last) return; Object.assign(this.was, this.last); this.t = 0; this.T = T; this.over = over; this.way = 0; }
  stop() { this.t = this.T = 0; }
  /** Changes the pose p that is to be shown into one on the way there, and remembers it. */
  step(dt, p, q) {
    const L = this.last ||= {}; if (this.t < this.T) { this.t += dt; const t = min(1, this.t / this.T), k = t * t * t * (10 - 15 * t + 6 * t * t), n = Glide.own(p, q, this.now ||= {}), a = this.was; this.way ||= Math.sign(turn(n.a - a.a)) || 1; const by = (d) => (abs(d) > 1.6 && d * this.way < 0 ? d + 2 * PI * this.way : d);      // way: once chosen it goes round her on that side, and turns its head the same way. Half round her both were the short way, and with one to the left and the other to the right it looked at the river, and not at her
      let x, z, y = mix(a.y, n.y, k); if (this.over) { const b = n.r < a.r, h = b ? k : 1 - k, hi = b ? a.y : n.y, lo = b ? n.y : a.y; y = mix(mix(hi, q.top, smooth(0, hi < q.top ? 0.30 : 0.62, h)), lo, smooth(0.89, 1, h)); }      // over: across the load on her roof, and down only when that is behind. An eye that comes from below that (in the high grass) has to be up there before it reaches her
      if (this.over) { x = mix(a.r * sin(a.a), n.r * sin(n.a), k); z = mix(a.r * cos(a.a), n.r * cos(n.a), k); } else { const r = mix(a.r, n.r, k), b = a.a + by(turn(n.a - a.a)) * k; x = r * sin(b); z = r * cos(b); }
      const s = sin(q.head), c = cos(q.head); p.x = q.x + x * c + z * s; p.y = q.y + y; p.z = q.z - x * s + z * c; p.yaw = q.head + a.yaw + (this.over ? turn(n.yaw - a.yaw) : by(turn(n.yaw - a.yaw))) * k; p.pitch = mix(a.pitch, n.pitch, k); p.roll = a.roll + turn(n.roll - a.roll) * k; p.fov = mix(a.fov, n.fov, k); }
    Glide.own(p, q, L); return p;
  }
}

/** What a blow does to the picture: it jumps in the same instant, and trembles for a third of a second. And on loose ground at speed it trembles a very little. The rhino has one of her own (rhino.js, jolt()), and hers stays the strongest. */
export class Shake {
  constructor() { this.t = 9; this.a = this.f = this.s = 0; this.rest = this.now = 0; this.V = Array.from({ length: 5 }, () => [0, 0, 0, 0]); this.n = 0; this.air = 0; this.fell = 0; this.mean = this.rough = 0; this.time = 0; this.x = this.y = this.pitch = this.yaw = this.roll = 0; }
  clear() { this.n = 0; this.t = 9; this.rough = 0; }
  /** a: 0 to 1, how hard; f, s: which way she was thrown, seen from the eye: away from it, to the right. */
  hit(a, f = -1, s = 0) { if (this.rest > 0) return; this.a = a; this.f = f; this.s = s; this.t = 0; this.rest = 0.4; }
  /** Looks for a blow: her speed has changed by more than 8 km/h within a twentieth of a second, or she has come down from more than half a metre. now: her own clock, v: her velocity in the world, view: the heading of the eye, air: s since a wheel touched the ground, jerk: how hard the ground shakes her, m/s2, kmh: her speed; quiet: something else shakes the picture already. */
  feel(dt, now, v, view, air, jerk, kmh, quiet) {
    this.time += dt; this.rest -= dt; const V = this.V; if (now - this.now > 0.12 || now < this.now) { this.n = 0; this.air = 0; } this.now = now; const o = V[this.n++ % 5]; o[0] = now; o[1] = v[0]; o[2] = v[1]; o[3] = v[2]; let b = null; for (const q of V) if (this.n > 4 && now - q[0] < 0.058 + 0.5 * dt && (!b || q[0] < b[0])) b = q; if (b && b !== o) { const dx = v[0] - b[1], dz = v[2] - b[3], d = hypot(dx, dz) * 3.6; if (d > 8 && !quiet) { const a = 0.6 * clamp(d / 35, 0.15, 1), f = (dx * sin(view) + dz * cos(view)) * 3.6 / d, s = (dz * sin(view) - dx * cos(view)) * 3.6 / d; if (this.rest <= 0) this.hit(a, f, s); else if (this.t < 0.08 && a > this.a) { this.a = a; this.f = f; this.s = s; } } }      // a blow takes two or three pictures: it grows as long as it comes
    if (air > 0) { this.air = air; this.fell = v[1]; } else { if (this.air > 0.12 && this.fell < -3.2 && !quiet) this.hit(clamp(0.09 * -this.fell, 0.28, 0.5), 0, 0); this.air = 0; }
    this.mean += (jerk - this.mean) * (1 - exp(-dt * 5)); this.rough += (min(12, abs(jerk - this.mean)) * smooth(28, 62, kmh) - this.rough) * (1 - exp(-dt * 3));
  }
  /** Works out how far the picture is off just now: x to the right, y up, z towards the back, m; pitch, yaw, roll. k: how much of the blow, half in the cab and on the bonnet; road: how much of the trembling. There it is none: those views shake with her as it is. */
  step(dt, k = 1, road = 1) {
    this.t += dt; const t = this.t, e = t < 0.7 ? this.a * k * exp(-7.5 * t) : 0, T = this.time, r = road * min(0.0014, 0.0017 * this.rough);      // less than a tenth of a degree at the most: one feels it, and does not see it
    this.x = e * 0.055 * (this.s + 0.35 * sin(t * 64 + 2)) * cos(t * 47); this.y = -e * 0.075 * sin(t * 71 + 1.1); this.z = e * 0.07 * this.f * cos(t * 39); this.pitch = e * (0.024 * this.f * cos(t * 43) + 0.010 * sin(t * 77)) + r * sin(T * 71 + 1.3 * sin(T * 13)); this.yaw = r * 0.5 * sin(T * 57 + 2 + 1.1 * sin(T * 17)); this.roll = e * (-0.026 * this.s * cos(t * 41) + 0.014 * sin(t * 53)) + r * 0.6 * sin(T * 63 + 4); return e > 1e-4 || r > 1e-5;
  }
}
