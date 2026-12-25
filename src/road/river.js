/* 9, The rising river: brown water 17 m wide between two walls of forest, and sticks along the ford. So far it stands still, half a metre deep on the ford and a metre and a half beside it. Still to come (package C): it rises while one looks at it; waves, foam, wake, the sound of it. */
export default {
  id: 'ford', name: 'The rising river', par: 60, star: 25, far: 70, again: 288, legs: [['west', 300, 358]],
  brief: 'The sticks mark the ford: between them it is knee deep, beside them up to your chest. Low range ([L]) and walking pace, and steer a little to the left, against the current.',
  tank: 'The sticks mark the ford. Walking pace, and steer a little against the current: it pushes to the right.',
  hint: 'Low range: stop and press [L]. Then slowly on, between the sticks.',
  /** The star is for walking pace, 58 metres in 15 to 25 seconds. As long as the water does not rise one can also race through; that is worth the points, but no star. */
  shines(t) { return t.t >= 15 && t.t <= this.star; }, none(t) { return t.t < 15 ? ' No star: that was a run, not a walk.' : ''; },
  /** Sticks on both sides of the ford, and a post painted with half metres where she goes in. */
  make({ world: w, stand, place }) {
    for (let u = 311; u < 350; u += 2.6) for (const e of [-1, 1]) { const a = place(u + e * 0.5, e * 3.6); stand.cane(a.s, a.d, { h: Math.max(1.1, w.level - w.gridH(a.s, a.d) + 0.75), of: this.id, lean: 0.12 }); } const a = place(312, 5); stand.gauge(a.s, a.d, { of: this.id });
  },
};
