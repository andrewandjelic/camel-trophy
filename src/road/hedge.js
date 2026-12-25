/* The thicket as one sees it. So far it is made of the shrubs of acacia.js, two rows along its edge: hedge() in plan.js says where, bush.js plants them. Still to come (package H): clumps of its own that follow thicket() = 0, in two drawing calls.
 * Contract: new Hedge(G), its group goes into the scene, update(cam, dt) once a picture. */
export class Hedge { constructor() { this.group = null; } update() {} }
