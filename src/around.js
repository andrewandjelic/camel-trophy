/* What everything mirrors: a look all round from above the road, taken anew every hundred metres and whenever the light has become another one (capture() in main.js says when). It is six pictures of the land, and then the blurring of them for rough paint and wet mud. All of that in one picture of the game made it come late, so whoever drove felt a hitch every hundred metres. Now each picture brings one side, three more the blurring, and until then the last look round holds.
 *   const round = new Round(renderer, pmrem); round.begin(eye); const done = round.step(scene);      // done: the finished one, or null: call step() again with the next picture */
import * as THREE from 'three';
const NEAR = 0.3, FAR = 3000, SOFT = 0.02, ROUGH = [[0, 1], [2, 3, 4, 5]];      // ROUGH: which steps of roughness are worked out together: each point of the second takes 256 looks
export class Round {
  constructor(renderer, pmrem, size = 128) { Object.assign(this, { r: renderer, p: pmrem, size, k: -1, two: [], to: null, eye: new THREE.Vector3() }); }
  /** Whether one is being taken, and whether the next step draws the land. */
  get on() { return this.k >= 0; }
  get looks() { return this.k >= 0 && this.k < 6; }
  begin(eye) { this.eye.copy(eye); this.k = 0; }
  /** One side of it. The shadows are those the picture before has left: a map of them for every side was half of the work, and in a wet wing nobody sees from which picture they are. */
  side(scene, from, k) {
    const { r } = this; if (this.cam?.renderTarget !== from) { const c = this.cam = new THREE.CubeCamera(NEAR, FAR, from); c.coordinateSystem = r.coordinateSystem; c.updateCoordinateSystem(); }
    const c = this.cam, S = r.shadowMap, was = [r.autoClear, S.autoUpdate]; c.position.copy(this.eye); c.updateMatrixWorld(); r.autoClear = true; if (this.shadows) S.autoUpdate = false; from.texture.mipmapsAutoUpdate = false; r.setRenderTarget(from, k); r.render(scene, c.children[k]); [r.autoClear, S.autoUpdate] = was; this.shadows = true;      // shadows: there is a map of them by now. The very first side makes one
  }
  step(scene) {
    const { p, r } = this; p._setSize(this.size); const from = p._getSourceTarget(true), k = this.k++; if (k < 6) this.side(scene, from, k);
    else if (k === 6) { this.to = this.two.length < 2 ? p._allocateTarget() : this.two.shift(); this.two.push(this.to); from.texture.mipmapsAutoUpdate = true; p._blur(this.to, SOFT); }      // two of them take turns: the one in use is never written on
    else { const box = p._cubeMapGenerator, all = box.render, L = ROUGH[k - 7]; box.render = (t, lod, m) => { if (L.includes(lod)) all.call(box, t, lod, m); }; p._applyPMREM(this.to); delete box.render; }
    r.setRenderTarget(null); if (k < 6 + ROUGH.length) return null; this.k = -1; return this.to;
  }
}
