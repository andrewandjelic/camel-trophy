/* A hand that steadies a truck which leans too far, from the side: nothing real does that (ASSUMED, for the fun of it), and it is only there where somebody plays by the rules and would end on his side by bad luck: in the snow and on the ice of the Andes (downhill.js), and at a walk in the waterhole of Tanzania (trials.js). Who is over already is not lifted up.
 *   steady(truck, from), level(truck)      // every step of the physics, before the truck takes it. from: how far she may lean by herself, radians */
import { clamp, smooth } from './world.js';
export function steady(T, from = 0.14, k = 24, damp = 9, most = 15) {
  if (T.track || T.R[4] < 0.45) return; const roll = Math.atan2(T.R[3], T.R[4]), a = Math.abs(roll); if (a < from) return; const M = T.S.mass, up = [T.R[1], T.R[4], T.R[7]], f = -clamp((k * Math.sign(roll) * smooth(from, from + 0.31, a) + damp * T.om[2]) * M / 3.9, -most * M, most * M); (T.extra ||= []).push({ f: up.map((e) => e * f), r: [0.7, 0, 0] }, { f: up.map((e) => -e * f), r: [-0.7, 0, 0] });
}
/** And in the air: she keeps her nose about where she is flying to, so that she comes down on her wheels and not on her bumper. Off the edges of the zigzag at 65 km/h one flight in five ended on the roof. */
export function level(T, k = 5, damp = 4, most = 9) {
  if (T.track || T.R[4] < 0.1 || T.wheel.some((W) => W.contact)) return; const M = T.S.mass, up = [T.R[1], T.R[4], T.R[7]], to = clamp(0.75 * Math.atan2(T.v[1], Math.max(3, Math.hypot(T.v[0], T.v[2]))), -0.5, 0.35), e = Math.asin(clamp(T.R[5], -1, 1)) - to, f = -clamp((k * e - damp * T.om[0]) * M, -most * M, most * M); (T.extra ||= []).push({ f: up.map((v) => v * f), r: [0, 0, 1.3] }, { f: up.map((v) => -v * f), r: [0, 0, -1.3] });
}
