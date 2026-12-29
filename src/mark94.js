/* A small flag with her best metres on it, where she came down: one below the lip of the bowl, one on the face of the last dune. The browser keeps them, for each vehicle its own; whoever flies further sees it move there. No points, only something to beat.
 *   const mark = new Mark({ scene, world, store, id: 'bowl' }); mark.of(kind) whose it is; mark.flew(x, z, metres) after every flight: true if that was the best so far; mark.look(eye) once a picture
 *   as: another name for what the browser keeps, once the place has changed so much that the old metres say nothing any more */
import * as THREE from 'three';
const W = 1.30, H = 0.74, TALL = 2.5, NEAR = 170;      // the cloth and how high it hangs, m; NEAR: from there on one sees that there is one
let cloth = null;
/** A pole, and a cloth that has two sides, on one picture: its lower edge is the wood of the pole. */
function shape() {
  const P = [], N = [], T = [], I = [], quad = (a, b, c, d, n, u0, v0, u1, v1) => { const k = P.length / 3; for (const q of [a, b, c, d]) P.push(...q); for (let i = 0; i < 4; i++) N.push(...n); T.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, r = 0.016;
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) quad([x * r - z * r, -0.3, z * r + x * r], [x * r + z * r, -0.3, z * r - x * r], [x * r + z * r, TALL, z * r - x * r], [x * r - z * r, TALL, z * r + x * r], [x, 0, z], 0.02, 0.01, 0.06, 0.05);
  const y0 = TALL - 0.03 - H, y1 = TALL - 0.03; for (let i = 0; i < 4; i++) { const at = (k) => [r + W * k / 4, 0.045 * Math.sin(k * 1.7)], [a, p] = at(i), [b, q] = at(i + 1), n = [-(q - p), 0, b - a], l = Math.hypot(...n); quad([a, y0, p], [b, y0, q], [b, y1, q], [a, y1, p], n.map((v) => v / l), i / 4, 0.1, (i + 1) / 4, 1); quad([b, y0, q], [a, y0, p], [a, y1, p], [b, y1, q], n.map((v) => -v / l), 1 - (i + 1) / 4, 0.1, 1 - i / 4, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
export class Mark {
  constructor(o) {
    Object.assign(this, o); const c = this.canvas = document.createElement('canvas'); c.width = 128; c.height = 80; this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; this.mesh = new THREE.Mesh(cloth ||= shape(), new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.9, emissive: '#4a4336' })); this.mesh.visible = false; this.mesh.name = `mark ${this.id}`; this.scene.add(this.mesh); this.kind = ''; this.best = null; this.paint(0);
  }
  paint(m) { const g = this.canvas.getContext('2d'); g.fillStyle = '#8d7a4c'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 128, 72); g.fillStyle = '#c22a1c'; g.fillRect(0, 0, 128, 9); g.fillRect(0, 63, 128, 9); g.fillStyle = '#17224a'; g.font = '800 38px "Rockwell","Superclarendon",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${m.toFixed(1)} m`, 64, 38, 118); this.map.needsUpdate = true; }
  /** Whose flag it is: read from the browser when she has become another vehicle. */
  of(kind) { if (kind === this.kind) return; this.kind = kind; let q = null; try { q = JSON.parse(this.store(`ct-mark-${this.as || this.id}-${kind}`) || 'null'); } catch { /* somebody has written something else there */ } this.set(q && q.every?.(Number.isFinite) ? q : null); }
  set(q) { this.best = q; if (!q) return; const [x, z, m, a = 0] = q; this.mesh.position.set(x, this.world.height(x, z), z); this.mesh.rotation.y = a; this.paint(m); }
  /** turn: which way the cloth hangs, so that one reads it as one comes. */
  flew(x, z, m, turn = 0) { if (m < 3 || (this.best && m <= this.best[2])) return false; const q = [x, z, m, turn].map((v) => +v.toFixed(2)); this.store(`ct-mark-${this.as || this.id}-${this.kind}`, JSON.stringify(q)); this.next = q; return true; }      // it is moved only once she has gone on: nobody lands on his own flag
  look(eye, x, z) { if (this.next && Math.hypot(this.next[0] - x, this.next[1] - z) > 26) { this.set(this.next); this.next = null; } const b = this.best; this.mesh.visible = !!b && Math.hypot(b[0] - eye.x, b[1] - eye.z) < NEAR; }
}
