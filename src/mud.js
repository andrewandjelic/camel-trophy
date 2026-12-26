/* What sticks to a truck, and where. Every truck carries a small map of herself, 12 x 13 x 28 cells of some 20 cm, and in each of them stands how thick the mud is there, what colour it has and how wet it is: the mud on top, what lies under it (older mud of another colour, or what is left once it has been washed down) and the dust over all of it.
 * Each wheel throws what it carries: that lands where it would, new colours over old ones. It dries, thin mud first, and falls off in crusts; rivers wash off what is under water and streak what is above it, rain begins at the top. The wheels have a coat of their own (tyre), which changes at once.
 * All of that is done here, a tenth of the cells at a time, and only while something happens. The shader (mudify() in defender.js) looks a place up with two reads of one small texture and lays its fine splats, runs and crusts over what it finds. Rates and shares are ASSUMED, by eye, after photographs of the event. */
import * as THREE from 'three'; import { clamp, lerp, smooth } from './world.js'; import { CLOD } from './bits.js';
const FLY = 0.32, GRIT = 3.6, POWDER = 5, CLEAR = 8;      // how fast she takes on what she drives through (ASSUMED all, by eye, after photographs of the event). FLY: how much mud a full tyre throws. GRIT: how fast dust settles on her, before that on sills and tail. POWDER: on rough old mud it collects so many times faster than on smooth paint, and lies on top of it: after 150 m that has the colour of the ground she is on. CLEAR: a tyre has lost most of what it carried after twice so many metres of dry ground
const N = [12, 13, 28], LO = [-1.2, 0, -2.9], CELL = [0.2, 0.19, 0.2], ALL = N[0] * N[1] * N[2], PARTS = 10, WAYS = 10, MORE = 9;      // cells across, up and along; where they begin; how large they are, m. PARTS: so many rounds until every cell has had its turn. WAYS: what each wheel throws slowly and fast, and what comes down from above on her left and right. MORE: what else is added up between two turns, see add()
/** Colours are kept as two numbers: how bright (the root of the red), and how red, from the grey of river mud (0) over sand (0.3) and earth (0.7) to laterite (1). Every soil of the game lies close to that surface. */
export const COAT_GLSL = `
  uniform highp sampler3D uCoat; uniform vec4 uTyre[4]; uniform vec3 uDusty; varying float vNo; float damp = 0.;      // uTyre: how much is on each wheel, its colour, how wet. vNo: which wheel this is, below 0 for all the rest
  vec3 soil(vec2 c) { return c.x*c.x*vec3(1., .88-.52*c.y, .76-c.y+.41*c.y*c.y); }
  void coatAt(vec3 p, out vec4 top, out vec4 old) { vec3 q = clamp((p-vec3(${LO.map((v) => v.toFixed(2))}))/vec3(${N.map((n, i) => (n * CELL[i]).toFixed(3))}), vec3(${N.map((n) => (0.5 / n).toFixed(5))}), vec3(${N.map((n) => (1 - 0.5 / n).toFixed(5))})); q.z *= .5; top = textureLod(uCoat, q, 0.); q.z += .5; old = textureLod(uCoat, q, 0.); }`;
/** The mud of the land one drives in, dark and light: red clay, as long as nobody says otherwise (linear). A truck that comes from somewhere else has this on her; how much darker its hollows are holds for all mud. */
export const SOIL = [{ value: new THREE.Vector3(0.235, 0.098, 0.045) }, { value: new THREE.Vector3(0.40, 0.205, 0.11) }];
/** A colour as those two numbers. */
export const code = ([r, g, b], bright = 1) => { let red = 0, best = 9; for (let q = 0; q < 1.01; q += 0.02) { const e = Math.abs(0.88 - 0.52 * q - g / r) + (b ? 0.8 * Math.abs(0.76 - q + 0.41 * q * q - b / r) : 0); if (e < best) { best = e; red = q; } } return [Math.sqrt(clamp(r * bright, 0, 1)), red]; };
/** And back. */
export const plain = (l, r) => [l * l, l * l * (0.88 - 0.52 * r), l * l * (0.76 - r + 0.41 * r * r)];
const CLAY = code([0.40, 0.205, 0.11]), SILT = code([0.250, 0.212, 0.172]);      // the clay of Sabah, dry; the grey mud at the edge of a river (ASSUMED)
const empty = new THREE.Data3DTexture(new Uint8Array(8), 1, 1, 2); empty.needsUpdate = true;
/** What a truck's materials share for it: goes into U in materials(). */
export const bare = () => ({ coat: { value: empty }, tyre: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, CLAY[0], CLAY[1], 0)) }, dusty: { value: new THREE.Vector3(0.365, 0.285, 0.200) }, soilA: { value: new THREE.Vector3(0.235, 0.098, 0.045) }, soilB: { value: new THREE.Vector3(0.40, 0.205, 0.11) } });

const shapes = {}, bell = (x, w) => Math.exp(-((x / w) ** 2));
/** Where one kind of truck has any of her outside: worked out once from her own triangles (m: a Defender of any kind). For every cell that holds some of it: its place, which way it faces, whether rain, spray and water get at it, and how much of each way of throwing mud lands there. */
function shape(m) {
  const S = m.S; if (shapes[S.kind]) return shapes[S.kind];
  const A = new Float32Array(ALL), P = new Float32Array(3 * ALL), F = new Float32Array(6 * ALL), cab = m.U.cab.value, pane = m.U.pane.value;
  const put = (x, y, z, nx, ny, nz, a) => {
    if (Math.max(Math.abs(x) - cab.x, Math.abs(y - cab.y) - cab.z, z + pane.x * y - pane.y, cab.w - z) < 0 && !(ny < -0.9 && y < cab.y - 0.27)) return; const i = Math.floor((x - LO[0]) / CELL[0]), j = Math.floor((y - LO[1]) / CELL[1]), k = Math.floor((z - LO[2]) / CELL[2]); if (i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2]) return;      // not inside the cab, as in the shader
    const c = (k * N[1] + j) * N[0] + i; A[c] += a; P[3 * c] += a * x; P[3 * c + 1] += a * y; P[3 * c + 2] += a * z; F[6 * c + (nx > 0 ? 0 : 1)] += a * Math.abs(nx); F[6 * c + (ny > 0 ? 2 : 3)] += a * Math.abs(ny); F[6 * c + (nz > 0 ? 4 : 5)] += a * Math.abs(nz); };
  for (const o of [m.shell, m.near]) o?.traverse((q) => {
    if (!q.isMesh || q.isInstancedMesh || ['trim', 'inner', 'lining', 'seat', 'dash', 'belt', 'gauges', 'crew', 'dirt', 'mirror'].includes(q.name)) return; const p = q.geometry.attributes.position?.array, I = q.userData.all || q.geometry.index?.array, u = q.geometry.attributes.normal?.array; if (!p || !I || !u) return; const skip = 3 * Math.max(1, Math.round(I.length / 90000));      // of a mesh with very many triangles only some
    for (let t = 0; t < I.length; t += skip) {
      const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], area = 0.5 * Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) * skip / 3; if (!area) continue;
      const n = Math.min(12, Math.ceil(Math.max(Math.hypot(ax, ay, az), Math.hypot(bx, by, bz), Math.hypot(ax - bx, ay - by, az - bz)) / 0.11)), k = 3 / n, x = u[a], y = u[a + 1], z = u[a + 2]; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { const e = (i + 1 / 3) / n, f = (j + 1 / 3) / n; put(p[a] + e * ax + f * bx, p[a + 1] + e * ay + f * by, p[a + 2] + e * az + f * bz, x, y, z, 2 * area / n / (n + 1)); } }
  });
  const cells = [], who = new Int16Array(ALL).fill(-1); for (let c = 0; c < ALL; c++) if (A[c] > 4e-4) { who[c] = cells.length; cells.push(c); }
  const n = cells.length, G = { n, X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n), top: new Float32Array(n), rain: new Float32Array(n), bath: new Float32Array(n), air: new Float32Array(n), dust: new Float32Array(n), most: new Float32Array(n), under: new Int16Array(n).fill(-1), W: new Float32Array(n * WAYS), rnd: Float32Array.from({ length: n }, (_, i) => (Math.sin(i * 127.1 + 3.7) * 43758.5453 % 1 + 1) % 1) };
  const free = (i, j, k, di, dj, dk) => { for (;;) { i += di; j += dj; k += dk; if (i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2]) return 1; if (A[(k * N[1] + j) * N[0] + i] > 0.02) return 0; } }, foot = pane.y - pane.x * 1.15;      // free: whether anything stands in the way there; tubes, ropes and nets do not. foot: where the windscreen begins
  G.who = who; G.cell = Int32Array.from(cells); G.old = new Float32Array(n * 4); cells.forEach((c, q) => {
    const i = c % N[0], j = Math.floor(c / N[0]) % N[1], k = Math.floor(c / N[0] / N[1]), a = A[c], x = G.X[q] = P[3 * c] / a, y = G.Y[q] = P[3 * c + 1] / a, z = G.Z[q] = P[3 * c + 2] / a, sum = F.subarray(6 * c, 6 * c + 6).reduce((s, v) => s + v, 0) || 1, f = (d) => F[6 * c + d] / sum, s = x > 0 ? 1 : -1;
    const sky = free(i, j, k, 0, 1, 0), left = s > 0 ? free(i, j, k, 1, 0, 0) : free(i, j, k, -1, 0, 0), nose = free(i, j, k, 0, 0, 1), wake = smooth(m.U.axles.value.z + 0.12, m.U.axles.value.z - 0.10, z), rear = Math.max(wake, free(i, j, k, 0, 0, -1)), open = left || nose || rear > 0.5, up = f(2), flat = f(s > 0 ? 0 : 1);
    G.top[q] = sky * up; G.air[q] = sky || open ? 1 : 0.45; G.bath[q] = open || sky ? 1 : 0.35; G.rain[q] = sky ? (0.35 + 0.65 * smooth(0.1, 0.4, up)) / 48 : open ? (0.55 + 0.85 * smooth(0.6, 1.7, y)) / 165 : 0; G.dust[q] = 0.55 + 1.4 * f(5) * rear + 0.95 * smooth(1.4, 0.5, y); if (j > 0) G.under[q] = who[c - N[0]];
    // the ways. Slowly it only drops off the tyre and rubs off in the arches; fast it flies up behind the wheels and along the flanks, and the air she drags along carries it round to the tail
    for (let w = 0; w < 4; w++) { const e = w & 1 ? -1 : 1, r = w > 1, zw = r ? S.zR : S.zF, out = x * e, back = zw - z, near = Math.hypot(back, y - 0.42), arch = smooth(0.95, 0.5, near) * lerp(y < 0.75 ? 0.45 : 0, 1, smooth(0.10, 0.5, out)), side = smooth(0.45, 0.7, out) * (0.35 + 0.65 * left), sill = smooth(0.95, 0.5, y) * smooth(-0.5, 0.2, back) * smooth(3.0, 1.2, back), low = (0.40 + 0.60 * f(3)) * (1 - 0.8 * left * flat) * smooth(1.0, 0.65, y) * smooth(-0.6, 0.1, back) * smooth(3.8, 1.2, back) * smooth(-0.8, 0.2, out);      // low: frame, tank, axles and floor, which get the most of all
      G.W[q * WAYS + 2 * w] = Math.min(1, arch + side * (0.85 * bell(y - 0.42 - 0.30 * back, 0.28) * smooth(0.25, 0.6, back) * smooth(1.6, 0.6, back) + 0.22 * sill) + 0.95 * low + (r ? 0.75 * wake * (0.5 + 0.5 * f(5)) * smooth(1.45, 0.6, y) * smooth(-0.9, 0.2, out) : 0.15 * f(4) * nose * smooth(0.9, 0.5, y)));
      G.W[q * WAYS + 2 * w + 1] = Math.min(1, arch + side * (bell(y - 0.46 - 0.44 * back, 0.38) * smooth(0.25, 0.6, back) * smooth(2.4, 0.8, back) + 0.38 * sill) + 1.3 * low + (r ? 1.30 * wake * (0.5 + 0.5 * f(5)) * lerp(1, 0.30, smooth(0.9, 2.0, y)) * smooth(-1.0, 0.2, out) : 0.40 * f(4) * nose * smooth(1.5, 0.6, y) * smooth(-0.5, 0.4, out) + 0.12 * G.top[q] * smooth(0.3, 0.7, out) * smooth(0, 0.5, z))); }
    for (const e of [1, -1]) { const out = x * e, back = S.zF - z, lid = Math.min(1, sky * up + 0.6 * f(4) * nose), over = y < 1.36 && z > foot - 0.15 ? lid * lerp(0.45, 1, smooth(0.05, 0.6, out)) : y > 1.5 ? Math.min(1, 1.8 * lid) * (0.35 + 0.65 * Math.exp(-Math.max(0, foot - 0.3 - z) / 1.5)) * lerp(0.6, 1, smooth(-0.5, 0.3, out)) : 0;      // what comes down from above: on the bonnet, the roof and its load, most of it in front, and high up on the flank beside it
      G.W[q * WAYS + (e > 0 ? 8 : 9)] = Math.min(1, 0.05 * lid + over + 0.75 * smooth(0.5, 0.7, out) * left * bell(y - 1.05, 0.62) * smooth(-1.0, 0, back) * smooth(2.3, 0.3, back)); }
    let most = 0; for (let w = 0; w < 8; w++) most = Math.max(most, G.W[q * WAYS + w]); G.most[q] = Math.min(1, 0.12 + 1.35 * most + 0.22 * smooth(1.45, 0.8, y));
    // how the mud lay on her before there was a map: arches, the fans behind the wheels, the tail, and how much of it faces up. fill() still begins with that
    const hf = z - S.zF, hr = z - S.zR, back = hr > 0.5 ? -hf : -hr, near = Math.hypot(Math.min(Math.abs(hf), Math.abs(hr)), y - 0.42); G.old[4 * q] = smooth(0.95, 0.5, near); G.old[4 * q + 1] = bell(y - 0.40 - 0.42 * back, 0.34) * smooth(0.4, 0.7, back) * smooth(1.9, 0.8, back); G.old[4 * q + 2] = smooth(m.U.axles.value.z, m.U.axles.value.z - 0.22, z) * (0.10 + 0.40 * smooth(0.2, 0.7, Math.abs(x))); G.old[4 * q + 3] = up;
  });
  // a texel with nothing of her in it takes what the nearest one has, or the colours would fade at every surface. The lowest ones in the middle are looked up by parts that are drawn in their own axes, axles and hubs: they get what both axles have between them
  G.from = Int16Array.from(who, (v, c) => {
    if (v >= 0) return v; const i = c % N[0], j = Math.floor(c / N[0]) % N[1], k = Math.floor(c / N[0] / N[1]), y = (j + 0.5) * CELL[1], z = LO[2] + (k + 0.5) * CELL[2]; if (y < 0.38 && Math.abs(z) < 0.45) return n + i; let best = 9, b = -1;
    for (let dk = -2; dk < 3; dk++) for (let dj = -2; dj < 3; dj++) for (let di = -2; di < 3; di++) { const a = i + di, d = j + dj, e = k + dk, l = di * di + dj * dj + dk * dk; if (l >= best || a < 0 || d < 0 || e < 0 || a >= N[0] || d >= N[1] || e >= N[2]) continue; const w = who[(e * N[1] + d) * N[0] + a]; if (w >= 0) { best = l; b = w; } } return b; });
  G.hubs = Array.from({ length: N[0] }, (_, i) => cells.map((c, q) => (c % N[0] === i && G.Y[q] < 0.75 && Math.min(Math.abs(G.Z[q] - S.zF), Math.abs(G.Z[q] - S.zR)) < 0.45 ? q : -1)).filter((q) => q >= 0)); return (shapes[S.kind] = G);
}

/** The coat of one truck. In Q eight numbers for each cell, as in the texture: thickness, brightness, redness and wetness of the mud on top; the same three of what lies under it; dust. */
export class Coat {
  constructor(m) { this.m = m; this.tyre = [0, 1, 2, 3].map(() => ({ k: 0, l: CLAY[0], r: CLAY[1], w: 0 })); this.found = [0, 1, 2, 3].map(() => ({ k: 0, l: CLAY[0], r: CLAY[1], w: 0 })); this.I = new Float64Array(WAYS + MORE); this.J = Array.from({ length: PARTS }, () => new Float64Array(WAYS + MORE)); this.d = new Float64Array(WAYS + MORE); this.part = this.turn = 0; this.live = false; this.now = [...CLAY, 1]; this.air = [0, 0, 0, 0]; this.powder = CLAY; }
  /** Everything from the numbers of the truck alone, as it was before there was a map: for a new start, and whenever somebody sets them by hand. */
  fill(t) {
    const m = this.m, G = (this.G ||= shape(m)), { n } = G; if (!this.Q) { this.Q = new Float32Array((n + N[0]) * 8); this.spot = new Float32Array(n); const D = new Uint8Array(ALL * 8); this.pair = [0, 1].map(() => Object.assign(new THREE.Data3DTexture(D, N[0], N[1], 2 * N[2]), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); }
    const { Q } = this, mud = t.mud || 0, fresh = t.fresh || 0, dust = t.dust || 0, [l, r] = code(SOIL[1].value.toArray()), line = lerp(0.35, 1.28, mud), some = Math.min(1, mud * 2.2); this.spot.fill(0); this.live = fresh > 0.02;
    for (let q = 0; q < n; q++) { const y = G.Y[q], [arch, fan, tail, up] = G.old.subarray(4 * q, 4 * q + 4), coat = (line - y) / 0.75 + some * (0.95 * arch * some + 0.65 * fan + tail) + 0.5 * up * smooth(1, 0.6, y) - (1 - some) * 1.7; Q.set([clamp((0.75 + 0.55 * coat) / 1.3, 0, 1), l, r, clamp((lerp(0.1, 1.2, fresh) - y) * 2 + 0.9 * arch, 0, 1) * smooth(0, 0.25, fresh), clamp(mud * (0.95 * smooth(line + 0.9, line - 0.4, y) + 0.5 * up + 0.6 * tail + 0.4 * fan), 0, 1), l, r, dust], 8 * q); }
    for (const w of this.tyre) Object.assign(w, { k: Math.max(mud, fresh * 0.75), l, r, w: fresh }); this.now = [l, r, 1]; for (const J of this.J) J.set(this.I); this.mud = mud; this.dust = dust; this.t = t.t; m.U.dusty.value.set(0.365, 0.285, 0.200); m.U.soilA.value.copy(SOIL[0].value); m.U.soilB.value.copy(SOIL[1].value); this.paint();
  }
  /** Called for every picture of the truck: whether somebody has set her numbers since, which physics cannot have done in that time. */
  look(t) { const dt = Math.abs((t.t || 0) - (this.t || 0)), far = (a, b, most) => Math.abs((a || 0) - b) > most * dt + 0.004; if (!this.Q || t.mended || far(t.mud, this.mud, 0.2) || far(t.dust, this.dust, 0.3)) this.fill(t); this.mud = t.mud || 0; this.dust = t.dust || 0; this.t = t.t || 0; }
  /** Into the texture, 35 KB. There are two, taken in turn: the one that is written has not been read for ten pictures, or some drivers would let the script wait for the card (send.js). */
  paint() {
    const { G, Q } = this, tex = this.pair[this.odd = 1 - (this.odd || 0)], D = tex.image.data, { n, from } = G; for (let i = 0; i < N[0]; i++) { const L = G.hubs[i], a = 8 * (n + i); for (let k = 0; k < 8; k++) { let s = 0; for (const q of L) s += Q[8 * q + k]; Q[a + k] = L.length ? s / L.length : 0; } }
    for (let c = 0, e = 4 * ALL; c < 4 * ALL; c += 4, e += 4) { const q = 8 * from[c >> 2]; if (q < 0) continue; for (let k = 0; k < 4; k++) { D[c + k] = Q[q + k] * 255 + 0.5; D[e + k] = Q[q + k + 4] * 255 + 0.5; } } tex.needsUpdate = true; this.m.U.coat.value = tex;
    G.roof ||= Array.from({ length: n }, (_, c) => c).filter((c) => G.Y[c] > 1.75); let sum = 0; for (const c of G.roof) sum += Q[8 * c]; this.roof = G.roof.length ? sum / G.roof.length : 0;      // how much has come down on her load: the ladders up there take it from here
    this.m.U.tyre.value.forEach((v, i) => { const w = this.tyre[i]; v.set(w.k, w.l, w.r, w.w); });
  }
  /** What a wheel stands in: how much of it sticks (0 to 1), its colour when it is dry, how wet it is. */
  find(W, q, w, dust) {
    const g = W.g, { kind, col } = dust.under(g), sink = W.sink + (W.slip > 1 ? 0.012 : 0); let c = CLAY;
    if (!w.arid) { const wet = smooth(0.25, 0.75, w.wet); q.k = kind === 'rock' ? 0.12 * wet : smooth(0.005, 0.11, sink) * lerp(0.8, 1, wet); q.w = Math.max(lerp(0.6, 1, wet), smooth(0.04, 0.14, sink)); }
    else { const d = g.earth?.dirt || 0, wet = Math.min(1, (w.top || 0) / 40); c = code(col, kind === 'sand' ? 0.70 : 0.78); q.w = Math.max(0.35, wet); q.k = kind === 'black' ? d * (0.45 + 0.55 * smooth(0.005, 0.04, sink)) : kind === 'sand' ? Math.max(0.30 * wet, 0.42 * (g.damp || 0)) : kind === 'rock' ? 0.12 * wet : d / 0.7 * (0.40 + 0.60 * smooth(0.006, 0.030, sink));
      if (kind !== 'sand' && kind !== 'rock' && w.waterY(W.c[0], W.c[2]) > (g.h ?? 1e9) - 0.35) { q.k = Math.max(q.k, 0.8); q.w = 1; c = SILT; } else if (g.damp > 0.4) q.w = 1; }      // the banks of a river are wet in the driest weather
    [q.l, q.r] = c; q.loose = { road: 1, earth: 0.7, black: 0.8, sand: 0.9, salt: 0.8 }[kind] || 0.1;      // loose: how much dry powder of it stays in the tread
  }
  /** What has come together since the last picture. air: { rain, sun, dust, world }. Everything is added up in I, and each cell takes what has been added since its last turn, so it does not matter how often that comes. */
  add(dt, t, air) {
    const { I } = this, w = air.world, v = Math.hypot(t.v[0], t.v[2]), wheel = t.wheel, i0 = this.turn++ & 3; if (wheel[i0].contact) this.find(wheel[i0], this.found[i0], w, air.dust); let busy = false;
    if (w.items?.length && this.found[i0].k > 0.05) { const { soilA: A, soilB: B } = this.m.U, m = Math.min(1, 1.5 * dt), C = plain(this.found[i0].l, this.found[i0].r); ['x', 'y', 'z'].forEach((k, j) => { B.value[k] += (C[j] - B.value[k]) * m; A.value[k] = B.value[k] * SOIL[0].value[k] / SOIL[1].value[k]; }); }      // the sand ladders come back with the colour of what they lay in
    for (let i = 0; i < 4; i++) {
      const W = wheel[i], y = this.tyre[i], q = this.found[i], u = Math.abs(W.om) * 0.405, go = u * dt, wade = W.wade > 0.02, e = i & 1;
      if (W.contact && !wade) { if (q.k > 0.04) { const to = 0.35 + 0.65 * Math.min(1, q.k), h = 1 - Math.exp(-go / 1.8), m = h * Math.min(1, 2.2 * q.k); y.k += (to - y.k) * (to > y.k ? h : go / 25); y.l += (q.l - y.l) * m; y.r += (q.r - y.r) * m; y.w += (q.w - y.w) * m; } else { const loose = w.arid && t.stirs > 0.001 ? 0.05 + 0.20 * q.loose + (q.loose === 0.9 ? 0.5 * y.w : 0) : 0; y.k += ((loose || Math.min(y.k, 0.05)) - y.k) * (1 - Math.exp(-go / CLEAR)); y.w *= Math.exp(-go / (loose > 0.25 ? 12 : 40)); if (loose) { const m = 1 - Math.exp(-go / 5), P = this.powder; y.l += (P[0] - y.l) * m; y.r += (P[1] - y.r) * m; } } }      // it takes on what it rolls through within a few metres, and loses it again over the next twenty; then there is the powder of the road in its tread. Dry sand sticks to a wet tyre
      if (wade) { y.k *= Math.exp(-dt * Math.min(1, 1.6 * W.wade) * (0.25 + 1.7 * smooth(0.3, 4, u))); y.w = 1; } else y.w = Math.max(0, y.w - dt * (1 - air.rain) * (0.004 + 0.008 * air.sun));
      const deep = smooth(0.8, 1.9, W.sink * Math.max(v, 0.4 * u)) * q.k, fly = smooth(0.18, 0.9, y.k) * (0.06 + 0.94 * y.w) * smooth(0.8, 7, u) * dt * FLY * (0.3 + 0.7 * q.k + 3 * deep) * (t.track ? 2.4 : 1), f = smooth(3, 10, u); if (fly > 1e-7) { I[2 * i] += fly * (1 - f); I[2 * i + 1] += fly * f; I[WAYS] += fly * y.l; I[WAYS + 1] += fly * y.r; I[WAYS + 2] += fly * y.w; I[WAYS + 3] += fly; busy = true; }
      // over the top: a front wheel that ploughs into a bog at speed, any that races in deep mud, and coming down in it from a drop. How high it flies goes by depth times speed: in the ruts of the trail at 28 km/h that is 0.7, in the bog at 40 it is 1.5. Water is no mud: rivers and the lake are clean
      let z = i < 2 ? smooth(0.95, 2.0, W.sink * v) * q.k : 0; if (!wade) z += 0.12 * smooth(5, 20, W.slip) * smooth(0.05, 0.14, W.sink); let n = z * dt * 5000;
      if (W.contact) { if (this.air[i] > 0.13) n += 2500 * smooth(1.2, 4, this.fall || 0) * deep; this.air[i] = 0; } else { this.air[i] += dt; this.fall = Math.max(0, -t.v[1]); }
      if (n > 0) { busy = true; const { G, spot } = this; for (n += Math.random(); n >= 1; n--) { const c = Math.random() * G.n | 0; if (Math.random() < G.W[c * WAYS + 8 + e]) { const m = 0.34 + 0.42 * Math.random(); spot[c] += m; for (let j = 0; j < 2; j++) { const b = G.who[G.cell[c] + NEXT[Math.random() * 6 | 0]]; if (b >= 0) spot[b] += 0.5 * m; } } } if (y.k > 0.3) { this.now[0] = y.l; this.now[1] = y.r; } }
    }
    if (t.R[4] < 0.8 && t.skin && Math.hypot(t.v[0], t.v[1], t.v[2]) > 0.05 && t.hull.some((h) => h.hit > 0)) { busy = true; for (let j = this.turn % 3; j < t.skin.length; j += 3) this.lie(t.skin[j], t, 3 * dt, air); }
    const dusty = t.stirs || 0; t.stirs = 0; if (dusty > 0) this.powder = code(air.dust.under(wheel[2].g).col, 0.86); const dry = (0.22 + 0.78 * air.sun) * (1 + 0.10 * Math.min(v, 14)) * (1 - air.rain) * (w.arid ? 1 : 1.25 - 0.95 * w.wet); I[WAYS + 4] += dt; I[WAYS + 5] += dt * air.rain; I[WAYS + 6] += dt * dry; I[WAYS + 7] += dt * dusty; I[WAYS + 8] += dt * (0.010 * v + 1.6 * Math.max(0, (t.gForce || 1) - 1.35));      // the last one: how much she is shaken. stirs: dust.js sets it anew for every picture in which she raises some
    if (dusty > 0) { const c = air.dust.under(wheel[2].g).col, m = Math.min(1, dt * dusty * 24), k = this.m.U.dusty.value; k.x += (c[0] * 0.76 - k.x) * m; k.y += (c[1] * 0.86 - k.y) * m; k.z += (c[2] * 0.95 - k.z) * m; }      // dust in the air is redder than what lies: there it has begun to mix with what was there
    return busy || dusty > 0 || air.rain > 0.02;
  }
  /** She lies on her side or her roof, and slides: what is under her sticks to her there. r: a point of her outside, body axes. */
  lie(r, t, dt, air) {
    const { G, spot } = this, y0 = r[1] + t.S.cg, p = t.point(r), g = air.world.ground(p[0], p[2], p[1] + 0.5, LIE); if (p[1] > g.h + 0.08) return; const sticky = !air.world.arid ? 1 : Math.max(g.earth?.dirt || 0, 0.12), k = dt * (0.25 + Math.min(2, Math.hypot(...t.v))) * 1.6 * sticky; const c = air.world.arid ? code(air.dust.under(g).col, 0.82) : CLAY; this.now[0] = c[0]; this.now[1] = c[1]; this.now[2] = air.world.arid ? Math.min(1, (air.world.top || 0) / 40) : 0.9;
    for (let q = 0; q < G.n; q++) { const e = (G.X[q] - r[0]) ** 2 + (G.Y[q] - y0) ** 2 + (G.Z[q] - r[2]) ** 2; if (e < 0.14) spot[q] += k * (1 - e / 0.14); }
  }
  /** One tenth of the cells: what has landed on them, what the water takes, what dries, what falls off. */
  some(t, w, air) {
    const c = this.part = (this.part + 1) % PARTS, { G, Q, I, d, spot, now } = this, J = this.J[c], a0 = Math.floor(c * G.n / PARTS), a1 = Math.floor((c + 1) * G.n / PARTS); for (let k = 0; k < I.length; k++) { d[k] = I[k] - J[k]; J[k] = I[k]; }
    const sum = d[WAYS + 3], ln = sum ? d[WAYS] / sum : now[0], rn = sum ? d[WAYS + 1] / sum : now[1], wn = sum ? d[WAYS + 2] / sum : now[2], dt = Math.min(2, d[WAYS + 4]), rain = d[WAYS + 5] * (t.R[4] > 0.5 ? 1 : 0.3), dry = d[WAYS + 6], dust = d[WAYS + 7], shake = d[WAYS + 8], v = Math.hypot(t.v[0], t.v[2]);
    const yW = w.waterY(t.p[0], t.p[2]), R = t.R, y0 = t.p[1] - R[4] * t.S.cg - yW, under = y0 < 1.0, stream = under ? Math.min(3, v + (w.flow ? 0.7 : 0)) : 0, bath = 0.10 + 0.55 * smooth(0.2, 3, stream), high = 0.12 + 0.11 * Math.min(8, v), wave = Math.min(1, 2 * (t.wash || 0)); if (!c) this.wet = 0;      // high: how far above the water it splashes. wave: it comes over the bonnet
    for (let q = a0; q < a1; q++) {
      const o = 8 * q, u = q * WAYS; let a = 0; if (sum) for (let k = 0; k < 8; k++) a += d[k] * G.W[u + k]; a *= (0.45 + 1.1 * G.rnd[(q * 7 + this.turn) % G.n]) * Math.max(0, 1 - Q[o] / G.most[q]); const s = spot[q]; if (s) { spot[q] = 0; a += s * (1 - Q[o]); }
      if (a > 1e-6) {      // something has landed. If it is another earth, what lay there becomes the coat under it
        const l = s && !sum ? now[0] : ln, r = s && !sum ? now[1] : rn, far = Math.abs(l - Q[o + 1]) + 0.5 * Math.abs(r - Q[o + 2]); if (far > 0.05 && Q[o] > 0.02) { const x = Math.min(Q[o], a * 1.6 * Math.min(1, 7 * far)); this.sink(o, x, 0.9); Q[o] -= x; }
        const f = a / (a + 0.35 * Q[o] + 0.004); Q[o + 1] += (l - Q[o + 1]) * f; Q[o + 2] += (r - Q[o + 2]) * f; Q[o] = Math.min(1, Q[o] + a); Q[o + 3] += (Math.max(wn, s ? 0.9 : 0) - Q[o + 3]) * Math.min(1, 8 * a); Q[o + 7] *= 1 - Math.min(1, 3 * a);
        const g = 0.30 * a, h = g / (g + 0.5 * Q[o + 4] + 0.004); if (Q[o + 4] < 0.5) { Q[o + 5] += (l - Q[o + 5]) * h; Q[o + 6] += (r - Q[o + 6]) * h; Q[o + 4] += g * (1 - 2 * Q[o + 4]); }      // the brown water in it spreads further than the lumps
      }
      if (under) { const h = y0 + R[3] * G.X[q] + R[4] * G.Y[q] + R[5] * G.Z[q]; if (h < high || wave > 0) { const k = h < 0 ? 1 : Math.max(h < high ? 0.30 * (1 - h / high) ** 2 * (G.rnd[(q * 3) % G.n] < 0.6 ? 1.5 : 0.1) * smooth(0.5, 3, stream) : 0, wave > 0 && G.Z[q] > 0.45 ? wave * smooth(1.7, 1.2, G.Y[q]) : 0); if (k > 0.004) { this.wash(o, bath * k * G.bath[q] * dt, 0.5); Q[o + 3] = Math.max(Q[o + 3], h < 0 ? 1 : Math.min(1, 6 * k)); } } }
      if (rain > 0) { const k = G.rain[q] * rain; if (k > 0) { const x = this.wash(o, k, 0.55), n = G.under[q]; if (n >= 0 && x > 0) this.run(8 * n, Q[o + 5], Q[o + 6], 0.4 * x); } Q[o + 3] += (Math.min(1, 40 * G.rain[q] + 0.35) - Q[o + 3]) * Math.min(1, rain * (k > 0 ? 0.14 : 0.02)); }
      if (dry > 0 && Q[o + 3] > 0) Q[o + 3] = Math.max(0, Q[o + 3] - dry * G.air[q] / (42 + 145 * Q[o]));
      if (dust > 0) {      // on paint a veil that grows for a mile. On mud of another colour it is ground in and cakes: what lay on top becomes the coat below, and shows through where little gets to
        const p = GRIT * dust * G.dust[q], far = Q[o] > 0.03 ? Math.abs(this.powder[0] - Q[o + 1]) + 0.5 * Math.abs(this.powder[1] - Q[o + 2]) : 0; Q[o + 7] += p * (1 - Q[o + 3]) * Math.max(0, 1 - Q[o + 7] / 0.95);
        if (far > 0.02) { const a = POWDER * p * G.air[q] * (0.4 + 1.2 * G.rnd[(q * 5) % G.n]) * (1 - 0.6 * Q[o + 3]), x = Math.min(Q[o], a * Math.min(1, 6 * far)), f = Math.min(1, a / (0.35 * Q[o] + 0.004)); this.sink(o, x, 0.9); Q[o + 1] += (this.powder[0] - Q[o + 1]) * f; Q[o + 2] += (this.powder[1] - Q[o + 2]) * f; Q[o] -= 0.25 * x; Q[o + 3] *= 1 - Math.min(1, 1.5 * a); }
      }
      if (shake > 0 && Q[o] > 0.45 && Q[o + 3] < 0.3) { Q[o] -= (Q[o] - 0.45) * Math.min(0.3, 0.004 * shake); if (Math.random() < 0.006 * shake) { const x = Q[o] * (0.25 + 0.4 * Math.random()); if (air && G.air[q] === 1) this.crumbs(t, q, air.dust); this.sink(o, x, 0.35); Q[o] -= x; } }      // dry crusts: they crumble, and now and then a piece drops off and leaves its stain
      if (Q[o + 3] > this.wet) this.wet = Q[o + 3];
    }
    if (c === PARTS - 1) this.paint();
  }
  /** What one sees of it: three or four crumbs that fall beside her. */
  crumbs(t, q, dust) { const { G, Q } = this, R = () => Math.random() - 0.5, p = t.point([G.X[q], G.Y[q] - t.S.cg, G.Z[q]]), col = plain(Q[8 * q + 1], Q[8 * q + 2]).map((v) => 0.85 * v); for (let j = 0; j < 4; j++) dust.bits.add(dust.T, p[0] + 0.16 * R(), p[1] + 0.12 * R(), p[2] + 0.16 * R(), 0.92 * t.v[0] + 0.8 * R(), t.v[1] + 0.3, 0.92 * t.v[2] + 0.8 * R(), 0.007 + 0.016 * Math.random() ** 2, CLOD, col); }
  /** x of what is on top goes into the coat under it, or so much of that (keep) as stays. */
  sink(o, x, keep) { this.run(o, this.Q[o + 1], this.Q[o + 2], keep * x); }
  run(o, l, r, x) { const { Q } = this, h = x / (x + 0.6 * Q[o + 4] + 0.004); Q[o + 5] += (l - Q[o + 5]) * h; Q[o + 6] += (r - Q[o + 6]) * h; Q[o + 4] += x * (1 - Q[o + 4]); }
  /** Water: takes a share of what is on top and leaves a third of that as a film, which goes more slowly (slow), and dust turns to mud before it goes. Returns how much went. */
  wash(o, k, slow) { const { Q } = this, e = 1 - Math.exp(-k), x = Q[o] * e, y = Q[o + 7] * (1 - Math.exp(-2.5 * k)); Q[o] -= x; Q[o + 4] *= 1 - slow * e; if (x > 1e-5) this.run(o, Q[o + 1], Q[o + 2], 0.30 * x); if (y > 1e-5) { Q[o + 7] -= y; Q[o + 4] = Math.min(1, Q[o + 4] + 0.10 * y); } return x; }
}
const LIE = {}, NEXT = [1, -1, N[0], -N[0], N[0] * N[1], -N[0] * N[1]];      // the six cells next to one

/** All trucks of a map. The one that is driven gets a turn in every picture, the others one in ten, and only while something happens to them. */
export class Grime {
  /** world, dust (dust.js: it knows the soil under a wheel); cars: [[truck, model], ...], the one that is driven first. */
  constructor(world, dust, cars) { this.w = world; this.dust = dust; this.cars = cars; this.n = 0; this.air = { rain: 0, sun: 1, world, dust }; }
  /** dt: seconds. D: the day as main.js has it (rain, I: how strong the sun is). */
  step(dt, D) {
    if (!(dt > 0)) return; const A = this.air, L = this.cars(); A.rain = D.rain || 0; A.sun = clamp(D.I / 12, 0, 1); this.n++;
    L.forEach(([t, m], i) => {
      const c = m.coat; if (!c) return; c.look(t); if (i && (this.n + i) % 10) { c.owes = (c.owes || 0) + dt; return; } const all = i ? (c.owes || 0) + dt : dt; c.owes = 0; if (i && t.still && A.rain < 0.02 && !c.live) return;
      const busy = c.add(all, t, A) || (this.w.waterY(t.p[0], t.p[2]) > t.p[1] - t.S.cg + 0.1); if (busy) c.live = true; if (!c.live) return; c.some(t, this.w, i ? null : A); if (!busy && c.part === PARTS - 1 && c.wet < 0.01) c.live = false; });
  }
}
