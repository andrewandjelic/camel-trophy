/* Lightning one can see: a crooked line from the cloud down to the ground, far out over the land, bright for a third of a second and gone after one. One drawing call while it stands there, none at all otherwise. When and where it strikes is decided in weather.js; how it lights up sky and land as well. */
import * as THREE from 'three';
const MOST = 80, TALL = 1150;      // MOST: pieces it is made of, TALL: m from the ground to the cloud
export class Bolt {
  constructor(scene) {
    this.P = new Float32Array(MOST * 12); const g = this.g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < MOST; i++) for (const k of [0, 1, 2, 2, 1, 3]) I.push(4 * i + k); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7; scene.add(this.m); this.far = 1e9;
  }
  /** eye: where one stands. far: m, at: which way ([x, y, z], weather.bolts). */
  strike(eye, { far, at: [x, , z] }) {
    const R = () => Math.random() - 0.5, l = Math.hypot(x, z) || 1, X = eye.x + x / l * far, Z = eye.z + z / l * far, sx = -z / l, sz = x / l, P = this.P; let n = 0; this.far = far;
    /** A line from a to b, [to the side, up], bent at every half, again and again. */
    const crooked = (a, b, sway, deep) => { if (!deep) return [a]; const m = [(a[0] + b[0]) / 2 + sway * R(), (a[1] + b[1]) / 2 + 0.25 * sway * R()]; return [...crooked(a, m, sway * 0.55, deep - 1), ...crooked(m, b, sway * 0.55, deep - 1)]; };
    const draw = (L, wide) => { for (let i = 0; i + 1 < L.length && n < MOST; i++, n++) { const [a, b] = [L[i], L[i + 1]], w = far * wide * (1 - 0.5 * i / L.length); [[a, -1], [a, 1], [b, -1], [b, 1]].forEach(([p, e], k) => { const u = p[0] + e * w; P.set([X + sx * u, eye.y + p[1], Z + sz * u], 12 * n + 3 * k); }); } };
    const main = [...crooked([260 * R(), TALL], [0, -60], 330, 5), [0, -60]]; draw(main, 0.0011); for (const k of [7, 13, 20]) if (Math.random() < 0.7) { const a = main[k], side = Math.sign(R()), d = 160 + 260 * Math.random(); draw([...crooked(a, [a[0] + side * d, Math.max(0, a[1] - d * (0.7 + 0.9 * Math.random()))], 110, 3), [a[0] + side * d, Math.max(0, a[1] - d)]], 0.0006); }
    P.fill(0, 12 * n); this.g.attributes.position.needsUpdate = true;
  }
  /** Before every picture. light: 0 to 1, haze: how thick the air is. */
  draw(light, haze) { const k = light < 0.04 ? 0 : Math.min(1, light * 2.5) * Math.exp(-((haze * this.far) ** 2)); this.m.visible = k > 0.02; if (this.m.visible) this.m.material.color.setRGB(5.2 * k, 5.9 * k, 7.5 * k); }
}
