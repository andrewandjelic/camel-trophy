/* The hands of the people of 1991 and of 1986 as they are seen from close by: an open one with a thumb and a notch between the fingers, and a closed one round whatever it holds. From further off a hand is a flat end of the arm, as before.
 * Axes of a body: x the way it faces, y up, z to its right; the arm hangs down. A thing that is held goes upright through the middle of the fist, GRIP below the wrist: that is the point round which it is carried along (part 8 in bodies.js). */
export const GRIP = 0.085;
/** wrist: how high, z: how far to the right of the middle, e: 1 the right hand, -1 the left one, s: size against somebody of 1.72 m, b: the same, with how stout he is. fist: closed. The arm and its colour are chosen already. */
export function hand(k, { wrist, z, e, s, b = s, fist = false }) {
  const up = (v) => wrist - v * s; if (fist) {
    k.lathe([[up(0.132), 0.012, 0.016], [up(0.122), 0.033, 0.036], [up(0.098), 0.041, 0.043], [up(0.068), 0.040, 0.043], [up(0.040), 0.031, 0.036], [up(0.012), 0.022, 0.027], [up(-0.006), 0.021, 0.026]].map(([y, x, w]) => [y, x * s, w * s, 0, z]), 7);
    k.tube([[0.014 * s, up(0.030), z - e * 0.030 * s, 0.014 * s], [0.041 * s, up(0.062), z - e * 0.022 * s, 0.0135 * s], [0.047 * s, up(0.088), z + e * 0.006 * s, 0.011 * s]], 4); return;      // the thumb lies over the fingers
  }
  k.lathe([[up(0.108), 0.013, 0.036], [up(0.088), 0.0155, 0.0385], [up(0.052), 0.017, 0.034], [up(0.018), 0.019, 0.0255], [up(-0.006), 0.021, 0.026]].map(([y, x, w]) => [y, x * b, w * b, 0, z]), 6);
  for (const [o, far, r] of [[-0.0275, 0.170, 0.0082], [-0.0092, 0.182, 0.0086], [0.0094, 0.175, 0.0084], [0.0272, 0.154, 0.0074]]) k.lathe([[up(far + 0.004), 0.002, 0.002, -0.026], [up(far - 0.006), 0.0065, r * 0.84, -0.023], [up(0.128), 0.0088, r, -0.009], [up(0.094), 0.0105, r, 0.001]].map(([y, x, w, c]) => [y, x * b, w * b, c * s, z + e * o * b * (0.86 + 0.14 * (wrist - y) / (0.17 * s))]), 4);      // four fingers, a little bent towards the palm, which looks backwards while the arm hangs: stretched out flat they looked as if he carried a tray, and two and two together like a claw
  k.tube([[0.002 * s, up(0.004), z - e * 0.008 * b, 0.0050 * s], [0.006 * s, up(0.032), z - e * 0.024 * b, 0.0125 * s], [0.012 * s, up(0.068), z - e * 0.050 * b, 0.0110 * s], [0.014 * s, up(0.104), z - e * 0.056 * b, 0.0060 * s]], 4);
}
