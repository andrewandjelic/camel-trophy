/* What flies up there at the end of the rains, 1986: at dusk the young termites leave their hills by the thousand, on wings that shine in the last sun, and after dark all that has wings comes to the lamps of a truck. On that crossing the windscreens had to be scraped (docs/1986.md).
 * One cloud of points round whoever looks, always the same ones: each has a place of its own in a box that repeats itself, so one drives through them and they stay where they are. How bright each is, the shader works out: by the lamps in their cone, by the low sun against the light. What hits the glass goes to the windscreen (pane.js). Numbers and sizes ASSUMED. */
import * as THREE from 'three'; import { smooth } from './world.js'; 
const N = 1500, BOX = [30, 5.2, 30], { hypot, random } = Math;
const VERT = `
  attribute vec4 seed; uniform vec3 uC, uLamp, uDir, uSunD, uSunC; uniform float uT, uNight, uDusk, uPx; varying vec3 vC;
  void main(){ vec3 B = vec3(${BOX.map((v) => v.toFixed(1)).join()}), w = seed.w*6.283 + uT*vec3(.9, 1.7, 1.1)*(.6+seed.w), d = .55*vec3(sin(w.x), .5*sin(w.y), cos(w.z)) + .16*vec3(sin(w.y*5.3), sin(w.x*6.1), cos(w.x*4.7)); vec3 p = mod(seed.xyz*B + d + vec3(uT*.25*(seed.w-.5), 0., uT*.2) - uC, B) - .5*B + uC; p.y = uC.y - .5*B.y + seed.y*B.y + d.y;
    vec4 m = viewMatrix*vec4(p, 1.); float D = -m.z, edge = smoothstep(.5, .34, max(abs(p.x-uC.x)/B.x, abs(p.z-uC.z)/B.z)); vec3 l = p-uLamp; float r = length(l), cone = smoothstep(.80, .965, dot(l, uDir)/r), lit = uNight*cone*260./(r*r+20.), glow = uDusk*(.12 + 8.*pow(max(dot(normalize(p-cameraPosition), uSunD), 0.), 5.))*step(seed.w, .55);
    float s = (.016+.020*fract(seed.w*7.))*uPx/max(D, .3); vC = (vec3(1.,.92,.74)*lit + uSunC*glow)*edge*min(1., s*s)*(.55+.45*sin(uT*(38.+30.*seed.w)+seed.x*40.)); gl_Position = projectionMatrix*m; gl_PointSize = clamp(s, 1., 7.); if (vC.r < .01 || D < .35) gl_Position = vec4(2., 2., 2., 1.); }`;
export class Swarm {
  constructor(scene) {
    const g = new THREE.BufferGeometry(), a = Float32Array.from({ length: N * 4 }, () => random()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(a, 4)); const V = () => new THREE.Vector3(0, 1, 0);
    this.U = { uC: { value: V() }, uLamp: { value: V() }, uDir: { value: V() }, uSunD: { value: V() }, uSunC: { value: V() }, uT: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uPx: { value: 700 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT, fragmentShader: 'varying vec3 vC; void main(){ vec2 q = gl_PointCoord-.5; gl_FragColor = vec4(vC*smoothstep(.5, .12, length(q)), 1.); }' })); this.o.frustumCulled = false; this.o.visible = false; scene.add(this.o); this.due = 0;
  }
  /** night: the lamps are on, 0 to 1. h: the hour: by daylight nobody sees them in the lamps. Returns what has hit the glass: [[m across, m up, size], …]. */
  update(dt, { T, night, h, sun, at, cam, high, still }) {
    const U = this.U, s = T.p[0], out = [], dry = 1 - 0.75 * smooth(1280, 1390, s) * (1 - smooth(1400, 1430, s)); U.uNight.value = night * dry * (h < 12 ? 1 - smooth(5.3, 6.1, h) : smooth(18.5, 19.2, h)); U.uDusk.value = smooth(17.35, 17.75, h) * (1 - smooth(18.35, 18.6, h)) * smooth(640, 690, s) * (1 - smooth(1000, 1080, s)); this.o.visible = U.uNight.value > 0.02 || U.uDusk.value > 0.02;  if (!this.o.visible) return out;
    if (!still) U.uT.value = (U.uT.value + dt) % 900; const F = [T.R[2], T.R[5], T.R[8]], n = hypot(F[0], F[2]) || 1, a = T.point([0, 1.02 - T.S.cg, T.S.boxes[0][4]]), W = cam.matrixWorld.elements; U.uLamp.value.set(...a); U.uDir.value.set(F[0], F[1] - 0.03, F[2]).normalize(); U.uC.value.set(cam.position.x - W[8] * 10, a[1] + 1.1, cam.position.z - W[10] * 10); U.uSunD.value.copy(at); U.uSunC.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(0.30 * sun.intensity); U.uPx.value = high / 2 / Math.tan(cam.fov * Math.PI / 360);
    const v = still ? 0 : (T.v[0] * F[0] + T.v[2] * F[2]) / n; if (v > 1.5) { this.due += dt * v * 0.30 * (U.uNight.value + 0.45 * U.uDusk.value); while (this.due > 1) { this.due--; out.push([1.2 * (random() - 0.5), 0.05 + 0.36 * random(), 0.004 + 0.006 * random() ** 2]); } } return out;
  }
}
