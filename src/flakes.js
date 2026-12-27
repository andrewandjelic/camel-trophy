/* Falling snow, in place of the rain of the other chapters: flakes in a box that travels with the camera, each sinking at its own pace, pushed by the wind and turning round itself. On the ground it stays lying: LIE (jungle.js) says how much, and everything that is lit whitens where it faces up (snowcap there, PAINT in puna.js). Up there it snows instead of raining at any time of the year.
 *   const flakes = new Flakes(scene, light); flakes.update(dt, cam, snow, gust, high, cab) */
import * as THREE from 'three'; import { clamp } from './world.js';
const BOX = [21, 12, 21];
export class Flakes {
  constructor(scene, light, n = 15000) {
    const P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.go = new THREE.Vector3(); this.T = 0;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: { value: 0 }, k: { value: 0 }, px: { value: 800 }, go: { value: this.go }, L: light, tP: { value: new THREE.Vector3() }, tR: { value: new THREE.Matrix3() }, tB: { value: new THREE.Vector4() }, tF: { value: new THREE.Vector3() } },
      vertexShader: `uniform float T, k, px; uniform vec3 go, tP, tF; uniform mat3 tR; uniform vec4 tB; varying float a; void main(){ const vec3 B = vec3(${BOX.map((v) => v.toFixed(1))}); float s = fract(position.x*7.13+position.z*3.1), w = fract(position.y*11.7+position.x*5.3); vec3 p = position*B; p.xz += go.xz*(.75+.5*s); p.y -= go.y*(.65+.7*w); p.xz += .30*vec2(sin(T*(1.1+s)+s*40.), cos(T*(.9+w)+w*70.));
        p = mod(p-cameraPosition, B)-B*.5+cameraPosition; vec3 c = (p-tP)*tR; bool dry = tF.z > 0. && abs(c.x) < tB.x+.10 && abs(c.y-tB.y) < tB.z+.08 && c.z > tB.w && c.z < tF.y-tF.x*c.y; float d = distance(p, cameraPosition), size = px*(.012+.022*w*w)/max(d,.3); a = (s < k && !dry ? 1. : 0.)*smoothstep(.45,1.3,d)*smoothstep(10.4,6.5,d)*min(1., size/2.2); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = clamp(size, 2.2, 22.); }`,
      fragmentShader: 'uniform vec3 L; varying float a; void main(){ float r = length(gl_PointCoord-.5)*2.; float q = a*smoothstep(1.,.25,r); if (q < .01) discard; gl_FragColor = vec4(L*vec3(1.02,1.05,1.10), q*.92); }' });
    this.points = new THREE.Points(g, this.m); this.points.frustumCulled = false; this.points.renderOrder = 6; this.points.visible = false; scene.add(this.points);
  }
  /** snow: 0 to 1. gust: how hard the wind blows. high: how many pixels the picture is high. cab: the truck one sits in. */
  update(dt, cam, snow, gust, high, cab = null) {
    const u = this.m.uniforms; this.T = (this.T + dt) % 1000; u.T.value = this.T; const w = 0.9 + 5.5 * gust, wrap = (v, b) => v % (b * 40); this.go.x = wrap(this.go.x + 1.0 * w * dt, BOX[0]); this.go.z = wrap(this.go.z + 0.45 * w * dt, BOX[2]); this.go.y = wrap(this.go.y + (1.25 + 0.5 * gust) * dt, BOX[1]);      // wrap: forty boxes on, where every flake stands as it did, but for a hair
    u.k.value = clamp(snow, 0, 1); u.px.value = high / Math.tan(cam.fov * Math.PI / 360); u.tF.value.z = cab ? 1 : 0; if (cab) { const C = cab.U.cab.value, F = cab.U.pane.value, g = cab.S.cg; u.tP.value.copy(cab.root.position); u.tR.value.setFromMatrix4(cab.root.matrixWorld); u.tB.value.set(C.x, C.y - g, C.z, C.w); u.tF.value.set(F.x, F.y - F.x * g, 1); } this.points.visible = snow > 0.002;
  }
}
