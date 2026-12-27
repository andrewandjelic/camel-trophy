/* What comes out in the dark of Tanzania: three striped hyenas that want a look at the truck, and the eyes of all animals, which shine when the headlamps fall into them. Both belong to the herds (herd.js): the hyenas have a body there like the others, and here a mind of their own.
 * By day they are nowhere. When it is dark they come loping out of the night, stand at the edge of the light some twenty metres off, stare, put their noses to the ground, and go to stare from somewhere else. Whoever drives at them sees them run a little way, stop and look back. Whoever drives on leaves them behind, and before long others stand beside the road. When it gets light they are gone.
 * Striped hyenas live round Ruaha, at the southern edge of their range (camera traps: Hardouin and others, PLoS ONE 2021); 66 to 75 cm high at the shoulder, alone or a few together. How near they come to a truck is ASSUMED, and so is the colour in which each kind's eyes shine. */
import * as THREE from 'three'; import { rng } from './grass.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, SPOT = new THREE.Vector3();
const EASE = 0, RUN = 2, HALT = 3, KIND = 5, DUSK = 18.95, DAWN = 5.2, NOWHERE = 1e7;
/** Whose bearing is taken from where the lamps point, or from where the truck goes. */
const heading = (T) => (T.v > 1.5 ? Math.atan2(T.vz, T.vx) : Math.atan2(T.fz ?? 0, T.fx ?? 1));

export const PROWL = {
  /** Three of them, in a hole of their own: they throw their own dice, so that nothing changes for the herds. */
  dig(many = 3) { const keep = this.R; this.R = rng(this.seed + 77); this.gather(KIND, many, many, [(this.area[0] + this.area[2]) / 2, 0], 0); const h = this.herds.at(-1); h.R = this.R; this.R = keep; this.hole(h, 0); h.told = false; return h; },
  /** Gone, for a while. */
  hole(h, t) { h.away = true; h.told = false; h.t = t; h.state = EASE; h.x = h.z = NOWHERE; for (const a of h.list) { a.x = a.z = NOWHERE; a.y = a.v = 0; a.seen = false; } },
  /** Out of the dark: a place fifty metres off where nobody is looking, ahead rather than behind; when the truck is under way, further on and beside its road. Returns whether there is one. */
  appear(h, T) {
    const R = h.R, to = heading(T), [x0, z0, x1, z1] = this.box; for (let k = 0; k < 12; k++) {
      const s = R() < 0.5 ? 1 : -1, b = to + s * (T.v > 4 ? lerp(0.12, 0.42, R()) : lerp(0.25, 1.35, R())), d = lerp(44, 60, R()) + 3.5 * Math.min(12, T.v), x = T.x + Math.cos(b) * d, z = T.z + Math.sin(b) * d; if (x < x0 + 20 || x > x1 - 20 || z < z0 + 20 || z > z1 - 20 || !this.free(x, z) || !this.roam.firm(x, z) || this.herds.some((q) => q !== h && !q.away && Math.hypot(q.x - x, q.z - z) < q.wide + 9)) continue;
      if (k < 8 && d < 72 && this.view.containsPoint(SPOT.set(x, this.height(x, z) + 0.4, z))) continue; h.away = false; h.show = 0; h.side = s; h.x = x; h.z = z; h.truck = T; h.cars.length = h.parked.length = 0;
      for (const a of h.list) { a.x = a.z = NOWHERE; } let left = 0; h.list.forEach((a, i) => { const p = this.spot(a, x + 2.2 * Math.cos(i * 2.1), z + 2.2 * Math.sin(i * 2.1)); if (!p) { left++; return; } Object.assign(a, { x: p[0], z: p[1], ax: p[0], az: p[1], wx: p[0], wz: p[1], yaw: Math.atan2(T.z - p[1] > 0 ? -1 : 1, T.x - p[0]), v: 0, j: 0, hop: 0, up: 0, go: 0, esc: 0, thru: 0, lie: 0, mode: EASE, act: 5, t: T.v > 4 ? 5 + 3 * R() : 0.8 * i * R(), wait: 0, hx: 1e9 }); }); if (left) { this.hole(h, 0.5); continue; } return true; } return false;
  },
  /** Their herd's mind, once for every picture. */
  prowl(h, dt, trucks) {
    const R = h.R, T = trucks[0], L = h.list, late = (this.hour > DUSK || this.hour < DAWN) && this.wet < 0.4; h.t -= dt; if (h.away) { if (T && late && h.t < 0) { h.t = 0.6; this.appear(h, T); } return; }
    let x = 0, z = 0, w2 = 0, eye = 1e9, seen = false; for (const a of L) { x += a.x / L.length; z += a.z / L.length; eye = Math.min(eye, Math.hypot(a.x - this.eye.x, a.z - this.eye.z)); seen ||= a.seen; } for (const a of L) w2 = Math.max(w2, (a.x - x) ** 2 + (a.z - z) ** 2); h.x = x; h.z = z; h.wide = Math.sqrt(w2); h.truck = T || h.truck; const to = T ? heading(T) : 0, past = T?.v > 3 && (x - T.x) * Math.cos(to) + (z - T.z) * Math.sin(to) < 0;
    const far = eye > 112 || (!late && eye > 66); if ((!seen && eye > (late ? past ? 44 : 100 : 24)) || (far && h.show <= 0)) { this.hole(h, late ? 1.5 + 4 * R() : 0); return; } h.show = clamp(h.show + (far ? -dt : dt) / 1.2, 0, 1);      // show: nobody comes or goes from one picture to the next
    const cars = h.cars, w = this.guest; cars.length = h.parked.length = 0; if (Math.abs(w.x - x) < h.wide + 14 && Math.abs(w.z - z) < h.wide + 14) cars.push(w); let from = null, least = 1e9; for (const t of trucks) { let d = 1e9, c = 0; for (const a of L) { const e = Math.hypot(a.x - t.x, a.z - t.z); if (e < d) { d = e; c = t.v > 0.5 ? ((a.x - t.x) * t.vx + (a.z - t.z) * t.vz) / (t.v * Math.max(1, e)) : 0; } } if (d < 52) { cars.push(t); if (t.v < 0.5) h.parked.push(t); } least = Math.min(least, d); if (t.v > 0.8 && d < lerp(10, 19, smooth(1, 11, t.v)) * (0.55 + 0.45 * smooth(-0.1, 0.75, c))) from = t; }
    if (h.state === RUN) { let go = 0; for (const a of L) go += a.v / L.length; h.gone += go * dt; if (h.t < 0) { h.t = 0.5; this.steer(h, from || T); } if (h.gone > h.limit && !from) { h.state = HALT; h.t = 2.5 + 3 * R(); for (const a of L) { a.wait = 0.7 * R(); a.gaze = R(); } } }
    else if (from) { this.flee(h, from); h.limit = 16 + 12 * R(); } else if (h.state === HALT && h.t < 0) { this.settle(h); for (const a of L) a.t = 1.2 * R(); }
    if (!h.told && least < 34 && seen && h.state === EASE) { h.told = true; this.say('eyes', x, L[0].y + 0.7, z, 1); } if (!late && !h.leave) for (const a of L) a.t = 0.9 * R(); h.leave = !late; for (const a of L) this.live(a, h, Math.min(dt, 0.2), eye);
  },
  /** What one of them does next, h.truck being what it is all about. */
  stalk(a, h) {
    const R = h.R, T = h.truck, r = R(); a.gaze = 0; if (!T) { a.act = 1; a.t = 3; return; } const dx = a.x - T.x, dz = a.z - T.z, d = Math.hypot(dx, dz) || 1, own = Math.atan2(dz, dx), i = h.list.indexOf(a); if (T.v > 3 && !h.leave) { a.act = 5; a.t = 1 + R(); return; }      // it goes by: they stand and watch, and nobody runs after it
    if (h.leave || d > 29 || d < 13 || r < 0.30) for (let k = 0; k < 16; k++) {
      const s = k % 3 === 2 ? -h.side : h.side, away = h.leave ? own + (R() - 0.5) * (0.8 + 0.2 * k) : d > 29 ? heading(T) + s * (0.17 + 0.13 * i + (0.16 + 0.10 * k) * R()) : own + (R() - 0.5) * (0.7 + 0.12 * k), q = h.leave ? d + 45 : 16.5 + (9 + 0.5 * k) * R() + 2 * Math.min(8, T.v), x = T.x + Math.cos(away) * q, z = T.z + Math.sin(away) * q; if (!this.free(x, z) || !this.room(a, x, z)) continue; const m = Math.hypot(x - a.x, z - a.z); Object.assign(a, { act: 2, ax: x, az: z, want: h.leave ? 6 + a.dice : m > 14 ? 4.6 + a.dice : 1.0 + 0.45 * a.dice, t: 5 + m * 0.9, best: 1e9, slow: 0 }); return; }
    if (r < 0.80) { a.act = 5; a.t = 2.5 + 4.5 * R(); } else { a.act = 0; a.t = 1.8 + 2.6 * R(); }      // stares, or sniffs at the ground
  },
};

// ---------- the eyes ----------
/** Behind the retina of an animal of the night lies a mirror: it sends the light back to where it came from. What colour it has, and how far to the side the eye looks (degrees), for each kind. */
const SHINE = { zebra: [[0.78, 1.00, 0.74], 62], giraffe: [[1.00, 0.72, 0.46], 62], gnu: [[0.72, 1.00, 0.78], 58], impala: [[1.00, 0.86, 0.52], 60], hyena: [[0.86, 1.00, 0.42], 30], wallaby: [[1.00, 0.60, 0.34], 64], kangaroo: [[1.00, 0.66, 0.40], 64] };
export const shines = (name) => name in SHINE;
/** What the lamps are, for the eyes: where, which way, how bright (0: off, or it is day). uPix: how wide a pixel is, one metre away. */
export const lamps = () => ({ uLampAt: { value: new THREE.Vector3() }, uLampTo: { value: new THREE.Vector3(1, 0, 0) }, uLampK: { value: 0 }, uPix: { value: 0.001 } });
/** Two small lights for every animal that g draws: g has their places and poses, POSE (herd.js) puts the eyes where the head is. */
export function eyes(POSE, g, K, uniforms) {
  const P = g.attributes.position.array, B = g.attributes.b.array, [ex, ey] = K.eye, [colour, side] = SHINE[K.name]; let best = 1e9, z = 0, c = 1.5; for (let i = 0; i < P.length / 3; i++) if (B[i * 3] < 0.5 && P[i * 3 + 2] > 0.01) { const e = Math.hypot(P[i * 3] - ex, P[i * 3 + 1] - ey); if (e < best) { best = e; z = P[i * 3 + 2]; c = B[i * 3 + 1]; } }
  const p = [], n = [], b = [], k = [], I = []; for (const s of [1, -1]) { const o = p.length / 3, a = side * Math.PI / 180; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(ex, ey, s * z); n.push(Math.cos(a), 0.05, s * Math.sin(a)); b.push(0, c, 1); k.push(u, v); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const q = new THREE.InstancedBufferGeometry(), F = (l, m) => new THREE.Float32BufferAttribute(l, m); q.setAttribute('position', F(p, 3)); q.setAttribute('normal', F(n, 3)); q.setAttribute('b', F(b, 3)); q.setAttribute('k', F(k, 2)); q.setIndex(I); for (const m of ['i0', 'i1', 'i2', 'i3']) q.setAttribute(m, g.attributes[m]); q.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uniforms, uShine: { value: new THREE.Color(...colour) }, uWide: { value: 0.017 + 0.007 * K.high } },
    vertexShader: `${POSE} attribute vec2 k; uniform vec3 uLampAt, uLampTo, uShine; uniform float uLampK, uPix, uWide; varying vec2 vP; varying vec3 vC;
      void main(){ vec3 n, p = hPlace(n), l = uLampAt - p, e = normalize(cameraPosition - p); float d = length(l); l /= d; float lid = fract(uTime*.21 + fract(i3.z)*7.), open = 1. - smoothstep(0., .010, lid)*smoothstep(.036, .024, lid);      // lid: they blink, each in its own time
        float shine = uLampK*open*i3.w*smoothstep(.78, .94, dot(-l, uLampTo))*smoothstep(.10, .60, dot(n, l))*smoothstep(.80, .95, dot(e, l))*exp(-d*d/2600.); vP = k; vC = uShine*shine*5.; vec4 v = viewMatrix*vec4(p, 1.); v.z += .05; v.xy += k*max(uWide, 2.1*uPix*-v.z); gl_Position = shine < .01 ? vec4(0., 0., 2., 1.) : projectionMatrix*v; }`,
    fragmentShader: 'varying vec2 vP; varying vec3 vC; void main(){ float r = dot(vP, vP); if (r > 1.) discard; gl_FragColor = vec4(vC*(exp(-r*9.) + .22*exp(-r*2.6)*(1. - r)), 1.); }' }), o = new THREE.Mesh(q, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; o.renderOrder = 9; return o;
}
