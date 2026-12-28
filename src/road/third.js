/* 8, First in line (until the convoy came: Third in line): black cotton soil from border to border, and the rain has been there first. So far the whole flat follows the law of the glue in soil.js, as the one on the plain does. Still to come (package D): the crust that carries the first two trucks and breaks under the third, their ruts, the French in them. */
import { renew } from '../soil.js';
/** So much rain is in the soil when she comes through the gate and at every new try, s of a downpour. No more falls into it until she has crossed the line, so nobody is punished for reading the card; from there on it rises to MOST. The numbers of Race the rain, until the crust is there (package D). Tried with somebody who holds [A] or [D] until her nose points along the road: at 150 and 165, as it was, all of 18 runs stuck, now 16 of 18 get through. */
const FIRST = 100, MOST = 110;
export default {
  id: 'third', name: 'First in line', par: 40, star: 12.5, far: 36, wide: 62, again: 66, legs: [['west', 78, 222]],
  brief: 'Black cotton soil, and only the rain was here before you. Keep her rolling, and steer gently: front wheels turned hard dig her in. If she sticks, [B] lays the ladders.',
  tank: 'Black cotton soil, and the rain was here first. Your belts carry you over most of it. Keep her rolling.',
  hint: 'If she sticks: [B] lays the ladders under her wheels, [Q] takes a cable to a tree.',
  first: FIRST, most: MOST,      // trials.js puts so much into the ground at the gate, and holds it there
  reset({ world, S }, again) { if (again && !S.free) { world.rained = FIRST; renew(world); } },
};
