/* What the land feels of whoever moves over it: grass that lies down (press.js). main.js calls step() before the physics and draw() before every picture; who moves is asked for here, once. */
export class Feel {
  /** g: { world, truck, ned, convoy, jungle, dust, noise }. out: who is on foot just now, [{ x, z }]. */
  constructor(g, out) { Object.assign(this, g); this.out = out; }
  get trucks() { return [this.truck, this.ned, ...this.convoy.map((c) => c.t)]; }
  step(dt) { void dt; }
  draw(dt, cam) { const all = this.trucks, feet = this.out(); this.jungle.press?.update(dt, all, feet, cam.position); }
  clear() { this.jungle.press?.clear(); }
}
