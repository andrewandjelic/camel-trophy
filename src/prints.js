/* The tracks a tyre leaves in snow and on salt, as fine as one sees them: the lugs, the groove they press, the heaps beside it, and what a spinning wheel smears. After photographs of tyre tracks in snow: the bottom is pressed smooth and a little darker, the lugs stand deeper in it, the edges are broken and raised, and with a low sun half of the groove lies in blue shade.
 * The ground itself is kept in squares of a hand's breadth (world.js), far too coarse for that. So there is a picture of the ground round whoever plays, some thirty metres wide, a point for every centimetre and a half, in which every wheel writes how high the snow stands: red, the height, green, how much it has been worked. The ground reads it (puna.js). The picture is a roll of tiles: what lies behind her is taken out and used again in front. Nothing is lost by that, for every piece of every track is written down as well (log), and drawn anew when one comes back.
 *   const prints = new Prints(renderer, world); prints.update(trucks, x, z); prints.reset(); ground: U.tPr = prints.map, U.uPr = prints.at */
import * as THREE from 'three'; import { clamp, smooth } from './world.js'; import { LIE } from './jungle.js';
export const SIZE = 30.72, HIGH = 0.24;      // SIZE: how wide the picture is, m. HIGH: the heights it can hold, from -12 to +12 cm
const TILES = 16, TILE = SIZE / TILES, WIDE = 0.30, STEP = 0.10, ROOM = 1024, MOST = 120000, DATA = 12;      // WIDE: half the width of what a wheel writes, m, with the heaps at the sides. STEP: how long a piece is. MOST: pieces that are remembered, some three kilometres of four wheels
/** What a piece looks like from above. x: across, m, l: along the track, m. */
const LOOK = `precision highp float; varying vec2 vL; varying vec4 vC;
  float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = p-i; f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1.,0.)), f.x), mix(h1(i+vec2(0.,1.)), h1(i+1.), f.x), f.y); }
  void main(){ float x = vL.x, l = vL.y, ax = abs(x), sd = x < 0. ? -1. : 1., deep = vC.x, slip = vC.y, push = vC.z, seed = vC.w;
    float half_ = .106 + .010*(vn(vec2(l*9., 3.+sd*2.+seed))-.5)*2., in_ = smoothstep(half_+.012, half_-.010, ax);
    // the tread: heavy lugs at the shoulders, left and right in turn, two rows of blocks in the middle, channels between them
    float p = l/.105 + (x < 0. ? .5 : 0.) - ax*1.6, sh = smoothstep(.02, .12, fract(p))*smoothstep(.66, .56, fract(p))*smoothstep(.050, .058, ax);
    float c = l/.0525 + (x < 0. ? .5 : 0.) + ax*5., ce = smoothstep(.02, .16, fract(c))*smoothstep(.74, .60, fract(c))*smoothstep(.046, .038, ax)*smoothstep(.003, .009, ax), lug = max(sh, ce);
    float rough = vn(vec2(x*46., l*46.)+seed)*.6 + vn(vec2(x*110., l*110.)+seed)*.4, floor_ = -deep + mix((1.-lug)*.017, .010*vn(vec2(x*70., l*5.)+seed), slip) + .004*(rough-.5);      // a wheel that spins wipes out its lugs and leaves furrows
    // beside it: what has been pressed out and thrown up, in crumbs, more of it on the side she pushes towards
    float o = ax-half_, side = 1. + .9*push*sd, heap = exp(-pow((o-.030)/.026, 2.))*(.010+.42*deep)*side*(.35+1.3*vn(vec2(l*21., sd*7.+seed))) + smoothstep(.0,.04,o)*smoothstep(.19,.05,o)*(.006+.16*deep)*(1.+2.*slip)*smoothstep(.45,.85,rough)*side;
    float a = max(in_, clamp(heap/.006, 0., 1.)*step(0., o)*.92*smoothstep(.29, .22, ax)); if (a < .01) discard;
    gl_FragColor = vec4(${(128 / 255).toFixed(6)} + mix(heap, floor_, in_)/${HIGH.toFixed(2)}, mix(.35*clamp(heap*60., 0., 1.), 1., in_), 0., a); }`;
export class Prints {
  /** fine: 2048 points across, or half of that for a weak chip. */
  constructor(renderer, world, fine = 2048) {
    this.r = renderer; this.w = world; this.at = new THREE.Vector4(0, 0, 1 / SIZE, 1); this.seg = new Float32Array(MOST * DATA); this.owner = new Int32Array(TILES * TILES * 2).fill(1e8); this.size(fine); this.reset();
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(ROOM * DATA), DATA).setUsage(THREE.DynamicDrawUsage); ['a', 'b', 'c'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = 0;
    const tile = this.tile = { value: new THREE.Vector3() }, m = new THREE.ShaderMaterial({ uniforms: { tile }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec4 a, b, c; uniform vec3 tile; varying vec2 vL; varying vec4 vC;      // a: from where to where. b: which way is across, there and there. c: how far along the track it begins (whole pieces of ${STEP} m), how deep, how much the wheel slipped, and which way she pushed (whole part) with a chance (the rest)
        void main(){ vec2 n = mix(b.xy, b.zw, position.x), p = mix(a.xy, a.zw, position.x) + n*position.y*${WIDE.toFixed(2)}; vL = vec2(position.y*${WIDE.toFixed(2)}, c.x + position.x*distance(a.xy, a.zw)); float k = floor(c.w); vC = vec4(c.y, c.z, (k-8.)/8., (c.w-k)*50.); gl_Position = vec4((p-tile.xy)*tile.z*2.-1., 0., 1.); }`, fragmentShader: LOOK });
    const wipe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `void main(){ gl_FragColor = vec4(${(128 / 255).toFixed(6)}, 0., 0., 1.); }` })); this.ribbon = new THREE.Mesh(g, m); wipe.frustumCulled = this.ribbon.frustumCulled = false; wipe.renderOrder = 0; this.ribbon.renderOrder = 1; this.wipe = wipe; this.scene = new THREE.Scene(); this.scene.add(wipe, this.ribbon); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  /** How fine it is; everything is drawn anew. */
  size(n) { if (n === this.n) return; this.n = n; this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); this.map ||= { value: null }; this.map.value = this.rt.texture; this.owner.fill(1e8); }
  /** A new start: the snow lies untouched. */
  reset() { this.k = 0; this.sum = 0; this.log = new Map(); this.last = new Map(); this.fresh = []; this.owner.fill(1e8); }
  /** One more piece of the track of a wheel, from p to q (x, z), with the directions across there. */
  add(px, pz, qx, qz, nx, nz, mx, mz, l, deep, slip, push) {
    const i = this.k++ % MOST, o = i * DATA, S = this.seg; S[o] = px; S[o + 1] = pz; S[o + 2] = qx; S[o + 3] = qz; S[o + 4] = nx; S[o + 5] = nz; S[o + 6] = mx; S[o + 7] = mz; S[o + 8] = l; S[o + 9] = deep; S[o + 10] = slip; S[o + 11] = Math.round(8 + 7 * clamp(push, -1, 1)) + Math.random() * 0.98;
    const x0 = Math.floor((Math.min(px, qx) - WIDE) / TILE), x1 = Math.floor((Math.max(px, qx) + WIDE) / TILE), z0 = Math.floor((Math.min(pz, qz) - WIDE) / TILE), z1 = Math.floor((Math.max(pz, qz) + WIDE) / TILE); for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const key = a * 65536 + b; let L = this.log.get(key); if (!L) this.log.set(key, L = []); L.push(this.k - 1); this.fresh.push(a, b, this.k - 1); }
  }
  /** What the wheels of a truck have done since the last picture. */
  roll(t) {
    const key = t.uid ??= Math.random(), M = this.last.get(key) || this.last.set(key, [0, 1, 2, 3].map(() => ({ on: false, l: Math.random() * 9 }))).get(key), left = [t.R[0], t.R[6]], side = t.v[0] * left[0] + t.v[2] * left[1]; if (t.track) return;
    t.wheel.forEach((W, i) => {
      const q = M[i], g = W.g, snow = W.contact && !(g?.on || g?.deck) ? Math.max((g?.white || 0) > 0.45 ? 1 : 0, (g?.salt || 0) > 0.5 ? 0.12 : 0, LIE.x > 0.3 && !((g?.glass || 0) > 0.5) ? 0.3 : 0) : 0; if (!snow) { q.on = false; return; } const x = W.c[0], z = W.c[2];
      if (!q.on || Math.hypot(x - q.x, z - q.z) > 3) { Object.assign(q, { on: true, x, z, nx: 0, nz: 0, far: 0, slip: 0 }); return; } const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); q.slip = Math.max(q.slip * 0.9, smooth(0.6, 3.5, Math.abs(W.spin || 0) + 0.5 * (W.slip || 0))); if (d < STEP) { if (q.slip > 0.5 && d < 0.02 && this.sum++ % 6 === 0) this.add(x - 0.05 * left[1], z + 0.05 * left[0], x + 0.05 * left[1], z - 0.05 * left[0], left[0], left[1], left[0], left[1], q.l += 0.05, 0.05 + clamp(W.sink, 0, 0.05), 1, 0); return; }      // dug in: it spins on the spot
      let nx = dz / d, nz = -dx / d; if (nx * left[0] + nz * left[1] < 0) { nx = -nx; nz = -nz; } if (!q.nx && !q.nz) { q.nx = nx; q.nz = nz; } const n = Math.ceil(d / 0.35), deep = snow > 0.5 ? clamp(0.020 + 0.85 * W.sink, 0.022, 0.085) : snow > 0.2 ? 0.012 : 0.004, push = clamp(side / 1.6, -1, 1) * (snow > 0.5 ? 1 : 0); let ax = q.x, az = q.z, bx = q.nx, bz = q.nz; for (let j = 1; j <= n; j++) { const f = j / n, cx = q.x + dx * f, cz = q.z + dz * f, ex = q.nx + (nx - q.nx) * f, ez = q.nz + (nz - q.nz) * f; this.add(ax, az, cx, cz, bx, bz, ex, ez, q.l, deep, q.slip, push); q.l = (q.l + d / n) % 210; ax = cx; az = cz; bx = ex; bz = ez; } q.x = x; q.z = z; q.nx = nx; q.nz = nz;
    });
  }
  /** One tile of the roll: a, b: which tile of the land. L: the pieces to draw. anew: over clean snow. */
  paint(a, b, L, anew) {
    const { r, rt, n, seg, buf } = this, px = n / TILES, i = ((a % TILES) + TILES) % TILES, j = ((b % TILES) + TILES) % TILES; rt.viewport.set(i * px, j * px, px, px); rt.scissor.set(i * px, j * px, px, px); rt.scissorTest = true; this.tile.value.set(a * TILE, b * TILE, 1 / TILE); this.wipe.visible = anew; let from = 0;
    do { let c = 0; for (; from < L.length && c < ROOM; from++) { if (L[from] < this.k - MOST) continue; const o = (L[from] % MOST) * DATA; buf.array.set(seg.subarray(o, o + DATA), c++ * DATA); } this.g.instanceCount = c; this.ribbon.visible = c > 0; if (!c && !this.wipe.visible) break; buf.clearUpdateRanges(); buf.addUpdateRange(0, c * DATA); buf.needsUpdate = true; r.setRenderTarget(rt); r.render(this.scene, this.cam); this.wipe.visible = false; } while (from < L.length);
  }
  /** Every picture, before the ground is drawn. x, z: the middle of what one looks at. */
  update(trucks, x, z) {
    for (const t of trucks) this.roll(t); this.at.x = x; this.at.y = z; const { r, owner, fresh } = this, old = r.getRenderTarget(), clear = r.autoClear, tone = r.toneMapping, A = Math.round(x / TILE) - TILES / 2, B = Math.round(z / TILE) - TILES / 2; r.autoClear = false; r.toneMapping = THREE.NoToneMapping;
    const has = (a, b) => { const o = 2 * ((((b % TILES) + TILES) % TILES) * TILES + ((a % TILES) + TILES) % TILES); return owner[o] === a && owner[o + 1] === b; };
    if (fresh.length) { const T = new Map(); for (let k = 0; k < fresh.length; k += 3) { const a = fresh[k], b = fresh[k + 1]; if (!has(a, b)) continue; const key = a * 65536 + b; let L = T.get(key); if (!L) T.set(key, L = [a, b, []]); L[2].push(fresh[k + 2]); } fresh.length = 0; for (const [a, b, L] of T.values()) this.paint(a, b, L, false); }
    let left = owner[0] === 1e8 ? 1e9 : 24; for (let ring = 0; ring < TILES && left > 0; ring++) for (let b = B; b < B + TILES && left > 0; b++) for (let a = A; a < A + TILES && left > 0; a++) { const c = Math.max(Math.abs(a - A - (TILES - 1) / 2), Math.abs(b - B - (TILES - 1) / 2)); if (Math.floor(c) !== ring || has(a, b)) continue; const o = 2 * ((((b % TILES) + TILES) % TILES) * TILES + ((a % TILES) + TILES) % TILES); owner[o] = a; owner[o + 1] = b; this.paint(a, b, this.log.get(a * 65536 + b) || [], true); left--; }
    r.setRenderTarget(old); r.autoClear = clear; r.toneMapping = tone;
  }
}
