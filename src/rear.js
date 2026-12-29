/* What her mirrors show: what is behind her just now, turned over as in a glass. Until December 2026 they had a painted road under a blue sky in them, also in deep snow and at night.
 * Three steps. A glass that is large enough in the picture shows the land itself: a small picture of the scene, taken from behind the glass (Rear.take()). At most one glass with every second or third picture of the game; fewer when it is small, on Medium, or when the graphics card has enough to do. All others, and all of them on Fast, show what paint and chrome mirror already, the look round of mirrors.js, as sharp as that is. From one to the other they melt within a moment.
 * What is needless in so small a picture is left out: whoever draws only what is before the camera (ground, trees, the convoy) lays out a short list of what is behind her as well: aft(R), R being this. No shadows are drawn for it: those of the picture before are there.
 *   const rear = new Rear({ renderer, scene }); rear.warm(cam, how)      once while loading and with every new truck: nothing of it is made while she drives
 *   rear.draw(cam, how)      once a picture, after it has been drawn: then every wheel and every shadow is where it belongs. how: BACK in main.js */
import * as THREE from 'three'; import { NOW } from './grade.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TALL = 288, LONG = 320, LIFT = 0.055;      // points: how tall the picture in a mirror at the door is, how wide the one in the cab. In the cab of a screen of 1,440 lines the glass is some 220 of them tall. LIFT: m behind the glass the picture begins, or the rim of its own housing would stand in it
/** The radius of the ball a mirror is cut from, in the cab and at the doors, m. A flat one of that size shows seven degrees of the land, one tree and nobody behind her; with this it is seventeen, about what the real ones have (ASSUMED). */
export const BULGE = [3.2, 1.3];
const LARGE = 70, SMALL = 12, RATE = { fine: [36, 15], medium: [12, 5] }, ROOM = { fine: 0.015, medium: 0.011 };      // LARGE, SMALL: how many points tall a glass is in the picture of the game: above the first it gets a new picture so many times a second, above the second fewer (RATE), below it shows the look round. ROOM: what a picture of the game may cost the card, s, by its own clock. If it is more, there are fewer on Fine and none on Medium; and none there either as long as nobody knows
const PAUSE = 0.0195, SOON = 0.7, GLINT = '#eceff0';      // PAUSE: s between two small pictures, whatever they are of: on a screen of 143 pictures a second that is every third one of the game, on one of 60 every second. SOON: s after which a picture is so old that one rather looks at the look round until there is a new one

/** The glass itself: polished metal with the look round in it, and over that the picture of what is behind her, as far as there is one (uHave: in the cab, at her left door, at her right). One shader for every mirror there is. */
export function looking() {
  const m = new THREE.MeshStandardMaterial({ color: GLINT, roughness: 0.04, metalness: 1 }), U = m.userData.U = { uRear0: { value: null }, uRear1: { value: null }, uRear2: { value: null }, uHave: { value: V() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBack;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBack = abs(position.x) < .3 ? vec3(1.-2.*uv.x, uv.y, 0.) : position.x > 0. ? vec3(2.-2.*uv.x, uv.y, 1.) : vec3(2.*uv.x-1., uv.y, 2.);');      // turned over from left to right: that is what makes it a mirror
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBack; uniform sampler2D uRear0, uRear1, uRear2; uniform vec3 uHave;').replace('#include <opaque_fragment>', `{ vec3 a = texture2D(uRear0, vBack.xy).rgb, b = texture2D(uRear1, vBack.xy).rgb, c = texture2D(uRear2, vBack.xy).rgb; outgoingLight = vBack.z < .5 ? mix(outgoingLight, a*diffuse, uHave.x) : vBack.z < 1.5 ? mix(outgoingLight, b*diffuse, uHave.y) : mix(outgoingLight, c*diffuse, uHave.z); }
    #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'looking'; return m;
}

/** A mesh like q, but with instanced lists of its own (those of these names, as long as q's or `most`): for what is behind her. Nobody sees it but the mirrors. */
export function backOf(q, lists = ['at'], most = 0) {
  const a = q.geometry, g = new THREE.InstancedBufferGeometry(); for (const k in a.attributes) { const t = a.attributes[k]; g.setAttribute(k, lists.includes(k) ? new THREE.InstancedBufferAttribute(new Float32Array(t.itemSize * (most || t.count)), t.itemSize).setUsage(THREE.DynamicDrawUsage) : t); } g.setIndex(a.index); g.setDrawRange(a.drawRange.start, a.drawRange.count); g.instanceCount = 0;
  const o = new THREE.Mesh(g, q.material); return Object.assign(o, { name: 'behind', visible: false, frustumCulled: false, matrixAutoUpdate: false, receiveShadow: q.receiveShadow, renderOrder: q.renderOrder });
}
/** So many of its lists go to the graphics card. */
export const laid = (o, n) => { const g = o.geometry; g.instanceCount = n; for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } } return n; };

/** Where the mirrors of a truck are, read off the corners of its glass: middle M, from its left edge to the right one X and from the lower one up Y, how wide and tall that is, which way up, which way it faces, which way it is set (n: half-way between the driver's eye and the road behind), and which of her pieces it is. In the axes of the shell. */
function glasses(model) {
  const q = model.shell?.children.find((c) => c.name === 'mirror'); if (!q) return []; const { position: P, uv: T, normal: N } = q.geometry.attributes, L = [0, 1, 2].map(() => []); for (let i = 0; i < P.count; i++) { const x = P.getX(i); L[Math.abs(x) < 0.3 ? 0 : x > 0 ? 1 : 2].push(i); }
  return L.map((I, k) => {
    if (I.length < 3) return null; const st = (i) => { const u = T.getX(i); return [k === 0 ? 2 * u : k === 1 ? 2 * u - 1 : 2 - 2 * u, T.getY(i)]; }, p = (i) => V().fromBufferAttribute(P, i), a = I[0], [s0, t0] = st(a), b = I.reduce((m, i) => (Math.hypot(st(i)[0] - s0, st(i)[1] - t0) > Math.hypot(st(m)[0] - s0, st(m)[1] - t0) ? i : m), a), [s1, t1] = st(b), area = (i) => (s1 - s0) * (st(i)[1] - t0) - (st(i)[0] - s0) * (t1 - t0), c = I.reduce((m, i) => (Math.abs(area(i)) > Math.abs(area(m)) ? i : m), a), [s2, t2] = st(c), D = area(c);      // three corners far apart say where any other point of the glass lies
    const e = p(b).sub(p(a)), f = p(c).sub(p(a)), X = e.clone().multiplyScalar((t2 - t0) / D).addScaledVector(f, -(t1 - t0) / D), Y = f.clone().multiplyScalar((s1 - s0) / D).addScaledVector(e, -(s2 - s0) / D), M = p(a).addScaledVector(X, 0.5 - s0).addScaledVector(Y, 0.5 - t0), n = I.reduce((v, i) => v.add(V().fromBufferAttribute(N, i)), V()).normalize();
    return { k, M, X, Y, n, up: Y.clone().normalize(), W: X.length(), H: Y.length(), face: X.clone().cross(Y).normalize(), piece: model.pieces.findIndex((o) => o.id === ['', 'mirror', 'mirrorR'][k]), have: 0, age: 1e9, px: 0 };
  }).filter(Boolean);
}

export class Rear {
  constructor({ renderer, scene }) {
    Object.assign(this, { r: renderer, scene, wait: 0, since: 0, n: 0, hid: [], shown: [], lent: [], toil: 0, late: false, lists: new Map() }); const cam = this.cam = new THREE.PerspectiveCamera(20, 1, 0.1, 6000); cam.aft = true; cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; this.view = new THREE.Frustum(); this.eye = cam.position; this.stood = V();
    this.pics = [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(8, 8, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.texture.anisotropy = 4; return t; });
  }
  hide(o) { if (o?.visible) { o.visible = false; this.hid.push(o); } }
  show(o) { if (o && !o.visible) { o.visible = true; this.shown.push(o); } }
  /** These numbers of a shader, [uniform, what else it is for this picture]: a number or a place. */
  lend(u, v) { const old = u.value; this.lent.push([u, old]); u.value = v; }
  /** Whether any of a ball of r metres round that place is in this small picture. */
  sees(x, y, z, r) { return this.view.intersectsSphere(BALL.set(E.set(x, y, z), r)); }
  /** Whether a list of things round about, which q keeps for the mirrors, has to be laid out anew: she is some metres further on, a second has passed, or it is one of so many now. */
  stale(q, many) { const l = this.lists.get(q); if (l && l.many === many && this.n - l.n < 40 && l.at.distanceToSquared(this.eye) < 16) return false; this.lists.set(q, { many, n: this.n, at: this.eye.clone() }); return true; }
  /** The mirrors of this truck, and her glass gets the three pictures. seat: where the driver's eye is, as viewOf() in defender.js has it. */
  fit({ model, seat }) { if (this.of === model) return; if (this.L) for (const g of this.L) g.have = 0; this.of = model; this.L = model.glasses ||= glasses(model); const [x, y, z] = seat(); this.seat = V(x, y + model.S.cg, z); const U = model.m?.mirror?.userData.U; if (U) this.pics.forEach((t, i) => { U[`uRear${i}`].value = t.texture; }); }
  /** Where a glass is in the world just now: that of the shell, or of its door, once that has been opened. */
  at(g) { const { of } = this, d = g.k === 2 ? of.gate : g.k ? of.leaves?.[1] : null; return d && Math.abs(d.rotation.y) > 0.004 ? MAT.makeTranslation(-d.position.x, 0, -d.position.z).premultiply(d.matrixWorld) : MAT.copy(of.shell.matrixWorld); }
  /** How large each of them is in the picture of cam. 0: not to be seen, off her, or seen from behind. */
  look(cam, high) {
    VIEW.setFromProjectionMatrix(PROJ.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const wide = high * cam.projectionMatrix.elements[5] / 2;
    for (const g of this.L) { g.px = 0; if (this.of.pieces[g.piece]?.gone || !this.of.root.visible) { g.gone = true; g.have = 0; continue; } g.gone = false; const M = this.at(g); BALL.center.copy(g.M).applyMatrix4(M); BALL.radius = Math.max(g.W, g.H) / 2; if (!VIEW.intersectsSphere(BALL)) continue; E.copy(cam.position).applyMatrix4(INV.copy(M).invert()).sub(g.M); const D = E.length(), f = E.dot(g.face) / D; if (f < 0.08 || E.dot(g.n) < 0.05 * D || (g.k === 0 && D > 2.6)) continue; g.D = D; g.px = wide * Math.max(g.W, g.H) / D * Math.min(1, 1.6 * f); }      // the one in the cab only from the seats: from further off there are two panes and her load before it
  }
  /** From where the glass g shows the land to an eye at cam, as a camera that looks through it from behind. A flat glass shows it from as far behind itself as the eye is before it. One that bulges, from less: 1/there = 1/eye + 2/BULGE. For whoever drives it is set as he needs it, though it lies flat in its housing. From outside one would see his window in it then, and nothing else: so out there it is the glass as it lies. */
  aim(g, cam) {
    const M = this.at(g), c = this.cam, e = E.copy(cam.position).applyMatrix4(INV.copy(M).invert()), out = clamp((e.distanceTo(this.seat) - 0.8) / 1.4, 0, 1), n = N.copy(g.n).lerp(g.face, out * out * (3 - 2 * out)).normalize(), v = UP.copy(g.up).addScaledVector(n, -g.up.dot(n)).normalize(), r = SIDE.copy(n).cross(v), D = e.sub(g.M).length(), k = 1 / (1 + 2 * D / BULGE[g.k ? 1 : 0]), h = e.dot(n);
    e.addScaledVector(n, -2 * h).multiplyScalar(k); const d = -e.dot(n), x = -e.dot(r), y = -e.dot(v), near = d + LIFT, s = near / d; if (!(d > 0.01)) return false;
    c.near = near; c.projectionMatrix.makePerspective((x - g.W / 2) * s, (x + g.W / 2) * s, (y + g.H / 2) * s, (y - g.H / 2) * s, near, c.far, c.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.fov = 2 * Math.atan(1 / c.projectionMatrix.elements[5]) * 180 / Math.PI; c.aspect = g.W / g.H;
    c.matrixWorld.makeBasis(r, v, Z.copy(n).negate()).setPosition(e.add(g.M)).premultiply(M); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.position.setFromMatrixPosition(c.matrixWorld); c.quaternion.setFromRotationMatrix(c.matrixWorld); this.view.setFromProjectionMatrix(PROJ.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); return true;
  }
  /** One small picture of the scene, for one glass. Whatever is changed for it is as it was afterwards. */
  take(g, cam, how) {
    if (!this.aim(g, cam)) return; const { r, scene } = this, t = this.pics[g.k], S = r.shadowMap, was = [r.getRenderTarget(), S.autoUpdate, r.autoClear, scene.matrixWorldAutoUpdate], tall = g.k ? TALL : Math.round(LONG * g.H / g.W), wide = g.k ? Math.round(TALL * g.W / g.H) : LONG; if (t.width !== wide || t.height !== tall) t.setSize(wide, tall);
    this.sight = how.sight; this.inn = !g.k; const glass = this.of.m.mirror; glass.visible = false;
    try {
      for (const o of how.away()) this.hide(o); this.dress(this.of, true); for (const m of how.others()) this.dress(m, false); for (const l of how.lands()) l.aft(this);
      S.autoUpdate = false; r.autoClear = true; scene.matrixWorldAutoUpdate = false; r.setRenderTarget(t); r.render(scene, this.cam); this.tris = r.info.render.triangles; this.calls = r.info.render.calls; g.age = 0; this.n++;
    } finally { r.setRenderTarget(was[0]); [, S.autoUpdate, r.autoClear, scene.matrixWorldAutoUpdate] = was; glass.visible = true; for (const o of this.hid) o.visible = true; for (const o of this.shown) o.visible = false; for (const [u, v] of this.lent) u.value = v; this.hid.length = this.shown.length = this.lent.length = 0; }      // finally: a mistake in one of those lists must not leave the land hidden
  }
  /** A truck in a mirror: poured into one (lean.js), her own with real panes in it. From the cab nobody sees her wheels (inn). */
  dress(m, own) {
    const l = m.lean; if (!l || !m.root.visible) return; if (!own && !this.view.intersectsSphere(BALL.set(m.root.position, 3.4))) return this.hide(m.root); const as = !own ? l.shows[2] : this.inn ? l.shows[4].slice(0, 1) : l.shows[4]; for (const L of l.shows) for (const o of L) if (!as.includes(o)) this.hide(o); for (const o of as) this.show(o);
    if (!own) return this.hide(m.body); for (const o of m.body.children) if (o !== m.shell) this.hide(o); for (const o of m.shell.children) if (o.name !== 'glass') this.hide(o);
  }
  /** Every shader and every list once, while nobody drives. */
  warm(cam, how) { this.fit(how); for (const g of this.L) { const C = WARM.copy(cam, false); C.position.copy(g.M).addScaledVector(g.n, 1).applyMatrix4(this.at(g)); this.take(g, C, how); g.age = 1e9; } }
  /** Once a picture. */
  draw(cam, how) {
    this.fit(how); const { L } = this, U = this.of.m?.mirror?.userData.U; if (!L.length) return; if (!how.still) this.stood.copy(cam.position); else if (this.stood.distanceToSquared(cam.position) < 1e-8) return; const dt = clamp(how.real, 0.004, 0.1); this.look(cam, how.high);      // still: he looks at his notes, and the picture stays as it is to the last point, unless he goes somewhere else
    this.toil += (how.took - this.toil) * (this.toil && how.took ? 0.03 : 1); if (this.toil > 1.2 * ROOM[NOW.name]) this.late = true; else if (this.toil < ROOM[NOW.name]) this.late = false; const fine = NOW.name === 'fine', R = this.off ? null : fine ? RATE[this.late ? 'medium' : 'fine'] : NOW.name === 'medium' && how.took && !this.late ? RATE.medium : null; let best = null, most = 0.98; this.wait++; this.since += dt;
    for (const g of L) { g.age += dt; const on = !!R && g.px > SMALL * (g.on ? 0.85 : 1); g.on = on; if (on) { const due = g.age * (g.px > LARGE ? R[0] : R[1]); if (due > most) { most = due; best = g; } } g.have = clamp(g.have + (on && g.age < SOON ? dt / 0.16 : -dt / 0.25), 0, 1); }
    if (best && this.wait > 1 && this.since > PAUSE && !how.busy) { this.wait = this.since = 0; this.take(best, cam, how); } L.forEach((g) => { U.uHave.value.setComponent(g.k, g.have * g.have * (3 - 2 * g.have)); });
  }
}
const MAT = new THREE.Matrix4(), INV = new THREE.Matrix4(), PROJ = new THREE.Matrix4(), VIEW = new THREE.Frustum(), BALL = new THREE.Sphere(), E = V(), Z = V(), N = V(), UP = V(), SIDE = V(), WARM = new THREE.PerspectiveCamera();
