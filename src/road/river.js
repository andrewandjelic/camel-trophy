/* 9, The rising river: brown water 17 m wide between two walls of forest, and sticks along the ford. So far it stands still, half a metre deep on the ford and a metre and a half beside it. Still to come (package C): it rises while one looks at it; waves, foam, wake, the sound of it. */
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export default {
  id: 'ford', name: 'The rising river', par: 60, star: 25, far: 70, again: 288, legs: [['west', 300, 358]],
  brief: 'The sticks mark the ford: between them it is knee deep, beside them up to your chest. Low range ([L]) and walking pace, and steer a little to the left, against the current.',
  tank: 'The sticks mark the ford. Walking pace, and steer a little against the current: it pushes to the right.',
  hint: 'Low range: stop and press [L]. Then slowly on, between the sticks.',
  /** The star is for walking pace, 58 metres in 15 to 25 seconds. As long as the water does not rise one can also race through; that is worth the points, but no star. */
  shines(t) { return t.t >= 15 && t.t <= this.star; }, none(t) { return t.t < 15 ? ' No star: that was a run, not a walk.' : ''; },
  /** Sticks on both sides of the ford, and a post painted with half metres where she goes in. */
  make({ world: w, group, shiny, place }) {
    const P = [], stick = (s, d, up, r, lean) => { const y = w.gridH(s, d), g = new THREE.CylinderGeometry(r * 0.7, r, up + 0.4, 6); g.translate(0, up / 2 - 0.2, 0); g.rotateZ(lean); g.rotateY(s * 7 + d); g.translate(s, y, -d); P.push(g); }; for (let u = 311; u < 350; u += 2.6) for (const e of [-1, 1]) { const a = place(u + e * 0.5, e * 3.6), y = w.gridH(a.s, a.d); stick(a.s, a.d, Math.max(1.1, w.level - y + 0.75), 0.022, 0.10 * Math.sin(u * 3 + e)); }
    const cane = new THREE.MeshStandardMaterial({ color: '#8d7a4c', roughness: 0.8 }), m = new THREE.Mesh(mergeGeometries(P), cane); m.castShadow = true; group.add(m); shiny.push(cane);
    const a = place(312, 5), y = w.gridH(a.s, a.d), post = new THREE.Group(); for (let i = 0; i < 5; i++) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), new THREE.MeshStandardMaterial({ color: i % 2 ? '#c0392b' : '#efe9da', roughness: 0.7 })); g.position.y = 0.25 + 0.5 * i; g.castShadow = true; post.add(g); shiny.push(g.material); } post.position.set(a.s, Math.max(y, w.level - 0.6), -a.d); group.add(post);
  },
};
