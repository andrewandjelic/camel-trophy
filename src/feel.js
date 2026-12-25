/* What the land feels of whoever moves over it: grass that lies down (press.js), bushes that bend and break (brush.js). main.js calls step() before the physics and draw() before every picture; who moves is asked for here, once. */
import { Brush } from './brush.js';
export class Feel {
  /** g: { world, truck, ned, convoy, jungle, dust, noise }. out: who is on foot just now, [{ x, z }]. */
  constructor(g, out) { Object.assign(this, g); this.out = out; this.brush = new Brush(g); }
  get trucks() { return [this.truck, this.ned, ...this.convoy.map((c) => c.t)]; }
  step(dt, eye) { this.brush.step(dt, this.trucks, this.out(), eye); }
  draw(dt, eye) { const all = this.trucks, feet = this.out(); this.jungle.press?.update(dt, all, feet, eye); this.brush.draw(all, feet, eye); }
  clear() { this.jungle.press?.clear(); this.brush.clear(); }
}
