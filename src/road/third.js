/* 8, Third in line: black cotton soil from border to border, and the rain has been there first. So far the whole flat follows the law of the glue in soil.js, as the one on the plain does. Still to come (package D): the crust that carries the first two trucks and breaks under the third, their ruts, the French in them. */
import { renew } from '../soil.js';
/** So much rain is in the soil when she gets there and at every new try, s of a downpour, and there it stops rising. Measured on this flat: at 130 everybody gets through at 12 km/h, at 150 still, at 165 only from 28 km/h on, at 190 nobody. */
const FIRST = 125, MOST = 165;
export default {
  id: 'third', name: 'Third in line', par: 75, star: 35, wide: 62, again: 66, legs: [['west', 78, 222]],
  brief: 'Black cotton soil, and the rain has been here first. It gets softer with every minute you wait. Keep her rolling, do not stop, and do not spin the wheels. If she sticks all the same: [B] lays the ladders, [Q] takes a cable to a tree.',
  tank: 'Black cotton soil, and the rain has been here first. Your belts carry you over most of it. Keep her rolling.',
  hint: 'If she sticks: [B] lays the ladders under her wheels, [Q] takes a cable to a tree.',
  reset({ world, S }, again) { if (again && !S.free) { world.rained = FIRST; renew(world); } },
  step(dt, u, v, { world, S }) { if (!S.free && u < 224) world.rained = Math.min(world.rained, MOST); },
};
