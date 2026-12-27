/* PLUG, still empty: how the last dune, its beach and the sea look (package C brings the real file; the land itself is arithmetic, in coast.js).
 * new Coastland({ scene, ground, renderer, cam, world }); *raise() makes it, a piece with each picture, while she is in the cleft; ready: whether all of it is there; show(on): it is there and the mountains are not, or the other way round; update(dt, day, sun, eye, trucks) once a picture while she is at the coast: day: S.day, sun: which way it stands (sunDir), eye: cam.position, trucks: those that move there, hers first. */
import { Ocean } from './ocean.js';
export class Coastland {
  constructor(o) { Object.assign(this, o); this.ready = false; this.sea = Ocean; }
  *raise() { this.ready = true; yield; }
  show() {} update() {}
}
