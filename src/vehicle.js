/* A Defender 110 200Tdi as a moving thing. Pure arithmetic (no three.js), so it also runs in Node.
 *
 * Built on two earlier projects, digital-boost-compensator and oleo-suspension (see README.md):
 *   vendor/sim.js   the Tdi engine and Bosch VE pump (265 N m at 1800, 83 kW at 4000: also the published
 *                   Discovery 200Tdi figures), the LT230 ratios and the flywheel's inertia
 *   oleo-suspension the 110's coil rates, 72 mm of bump and 148 mm of droop, bump stops, tyre rate,
 *                   unsprung weight and the stock shock absorber's measured force curves
 * New here: a body free to move in every direction (it can roll over), two live axles that heave and tilt
 * under it, tyres with a springy carcass that hold a hill without creeping, soft mud the wheels sink into
 * and dig out, water, a winch, and the parts underneath that ground out.
 *
 * Body axes: x left, y up, z forward. Wheels: 0 front left, 1 front right, 2 rear left, 3 rear right.
 */
import { clamp, lerp, smooth, ROUTE, YEAR } from './world.js'; import { left, foot, SLIP } from './thin.js'; import { Tracks } from './tracks.js'; import { heave, run } from './right.js'; import { brink, edge, crags, strike } from './crag.js'; import { DEEP, Raft } from './afloat.js'; import { rubber, answer, fold, knead, HUG, BITE } from './flat.js'; import { drag, CLAW, FEED } from './drum.js';
const G = 9.81, MAN = 85, SWAY = 4.4, ROCK = 0.22, LOOSE = 0.6;           // the co-driver, kg; how he rocks her: rad/s, and how far out and in of his middle, m; and how much less the mud holds her wheels while he does (ASSUMED)
export const SPEC = {
  mass: 2520, axleMass: 229,                       // kg: loaded 110 less its axles; each axle with its wheels (oleo: 114.5 a corner)
  I: [1150, 4550, 4250],                           // pitch (x), yaw (y), roll is index 2 below (ASSUMED from the size of the truck)
  Iroll: 1180,
  zF: 1.36, zR: -1.434,                            // axle positions from the centre of gravity: 2.794 m wheelbase
  track: 1.486, R: 0.405, width: 0.13,             // 7.50 x 16 tyre, half its tread width
  cg: 0.95,                                        // centre of gravity above the ground, roof rack loaded (ASSUMED)
  base: 0.98,                                      // between the springs of an axle
  roll: [34000, 30000],                            // N m per radian on top of the coils: the bushes of the radius arms in front, the anti-roll bar behind. With them she leans as a real 110 did on a test track, allowing for the load on the roof (Cronje and Els, J. Terramechanics 47, 2010: 3 to 4 degrees at 0.7 g, empty)
  link: [0.06, 0.20],                              // how far above the middle of an axle it holds the body sideways: the Panhard rod in front, the ball joint on top of the axle behind. The body leans about these
  coil: [32000, 39400], bump: 0.072, droop: 0.148, tyreK: 250000, tyreC: 1400,
  gears: [3.692, 2.132, 1.397, 1.0, 0.77], reverse: 3.429, high: 1.41, low: 3.32, axle: 3.54, eff: 0.87,
  pull: [[800, 148], [1000, 166], [1200, 190], [1400, 281], [1800, 290], [2300, 277], [3000, 258], [3800, 229], [4200, 188], [4500, 106]],      // N m with the foot down, as the pump bench gives them: what the driver knows about his engine when he picks a gear
  Iwheel: 1.9, Iengine: 0.40, clutch: 440, brake: 3100, steer: 0.56,
  winch: { pull: 36000, speed: 0.48, load: 0.13, max: 38 },       // 8,000 lb drum winch: m/s at the drum with no load, and at full pull
  limit: [0.14, -0.24], Iaxle: 95, damp: 1,        // how far an axle can move up and down at all; its inertia when it tilts; its shock absorbers against the 110's
  air: 0.62 * 2.8 * 0.75,                          // air drag: half the air's density times frontal area times drag coefficient
  // engine speeds. idle and span: what the crawl lever asks for, from closed to open; top: no faster; launch: where the driver slips the clutch in 1st and 2nd with little and with all the pedal, and in the others (rad/s); free: below this the clutch is open while braking (rad/s); easy, up, down: where the automatic changes up with little and with all the pedal, and where it changes down; lug: where it changes down with the brake on; dial: the end of the rev counter; band: how far the engine drops below what the crawl lever asks for until it gets all the fuel, 250 if nothing is said; pivot: the engine speed for turning on the spot
  revs: { idle: 733, span: 3917, top: 5200, launch: [72, 105, 62], free: 88, easy: 3150, up: 3150, down: 1350, lug: 1500, tired: 1450, low: 900, dial: 4500 },
  quick: 1,                                        // how fast the steering is against the 110's
  side: 0.86,                                      // how much of their grip the tyres have sideways, on dirt (ASSUMED)
  change: 0.55, slip: 70, tread: 1, fly: 0,        // seconds for a gear change; friction in the axles' open diffs, N m; how much more mud the tyres press on than the 7.50 x 16; how much of a hand holds her level in the air
  tall: [0.72, 1.10, 1.15, 1.86, 1.94, 2.17], brow: 0.70,       // heights that show marks when she rolls: lower and upper flank, edge of the bonnet, edge of the roof, roof, rail of the rack; and how far out the edges of bonnet and roof are
  lid: [1.17, 1.95, 0.86, 0.74],                   // what lands on her lies on: the bonnet, the roof (heights), and how wide the body and the cab are
  prow: [0.55, 2.1, 1.26, 1.55],                   // where the water meets her: height and place of the nose, and of the bonnet it washes over
  float: [0.55, 1.5, -1.6, 0.62],                  // the six places that water lifts her at: how far out, front, rear, height
  boat: [0.34, 0.07], catch: 1, seal: 1,                              // how well she floats, dry and with the water in; how much of the current she catches; and how fast a wave over the bonnet drowns the engine
  frail: 1,                                        // how much of a knock does damage
  pipe: [0.675, 0.545, -2.40],                     // the end of the exhaust
  exit: [1.35, 0.1], clip: [0.53, 0.62, 2.09],     // where the driver stands when he has got out; the shackle that takes the end of a doubled cable
  soup: 0.32,                                      // how much of the tyres' grip the deep soup of the bog takes away
  berth: 0.7,                                      // m: so close to either end of the bridge there is no room beside her for the co-driver either
  clear: 7.5, light: 0,                            // m: how far off she must stand from a truck that she is to pull upright: closer, and she is dragged to it instead. light: she is dragged from anywhere, unless there are sand ladders under her wheels
  hub: 0.435,                                      // how high the bodywork stands over the ground: where the front hub is in its own measurements
  rack: [2.055, 2.02, 0.768, 0.07, 0, 0.04],       // the sand ladders: height, how far behind the front axle, how far out, how far they lean out at the top, how far they turn in at the back, how much further back the outer one of two hangs
  perch: [0.80, 1.14, 1.75, 0.95, 0], grab: [[0.72, 2.16, 0.42], [0.733, 1.75, 0.90], [-0.05, 0.51, -0.86]],      // where a man stands when he hangs out on her side, on the edge of the front wing: how far out, how high; how high his weight is there and where along her; how much lower he crouches for what he holds on to: the corner of the rack, and the bush wire and the way it runs
  sit: [0, 0], mat: 0.2165, latch: [0.678, 1.05],  // how much lower and further back the seats and the dash are than in the 110; how high the floor lies before them, over the front hub; the handle of his door: how far behind its hinge, and how high above the ground
  hood: [0.93, -0.30], head: [0.533, 0.51, -0.514],      // height and place of the camera on the bonnet; the left headlamp
  cab: [0.725, 1.34, 0.60, -2.27, 0.85, 1.72],     // where no mud gets in: half width, middle and half height, rear, and the raked front: its slope, and how far forward it is at the ground
};
const REB = [[0, 0], [0.1, 260], [0.26, 760], [0.52, 1600], [1, 3250], [1.5, 5100]], CMP = [[0, 0], [0.1, 110], [0.26, 300], [0.52, 620], [1, 1250], [1.5, 1950]];
/** Stock shock absorber, from the oleo project's published curves. v > 0 closes it. */
function shock(v) {
  const T = v > 0 ? CMP : REB, a = Math.abs(v); let i = 1; while (i < T.length - 1 && a > T[i][0]) i++;
  return Math.sign(v) * (T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (a - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
}
// parts that touch the ground or trees: [x, y above the ground at rest, z, kind]. Kind 1 slides on a skid plate, 2 is bodywork.
const HULL = [
  [0.36, 0.52, 0.55, 1], [-0.36, 0.52, 0.55, 1], [0.36, 0.52, -0.3, 1], [-0.36, 0.52, -0.3, 1],                                  // chassis
  [0.32, 0.58, 2.14, 1], [-0.32, 0.58, 2.14, 1], [0.80, 0.58, 1.96, 1], [-0.80, 0.58, 1.96, 1], [0.86, 1.0, 2.04, 2], [-0.86, 1.0, 2.04, 2],   // winch bumper, bull bar
  [0.80, 0.565, 0.3, 2], [-0.80, 0.565, 0.3, 2], [0.80, 0.565, -0.85, 2], [-0.80, 0.565, -0.85, 2],                              // sills
  [0.72, 0.56, -2.38, 1], [-0.72, 0.56, -2.38, 1], [0.81, 1.14, -2.32, 2], [-0.81, 1.14, -2.32, 2],                              // rear cross-member, rear corners
  [0.70, 1.86, 0.32, 2], [-0.70, 1.86, 0.32, 2], [0.70, 1.86, -2.3, 2], [-0.70, 1.86, -2.3, 2], [0.75, 2.18, 0.43, 2], [-0.75, 2.18, 0.43, 2], [0.75, 2.18, -2.30, 2], [-0.75, 2.18, -2.30, 2],   // roof, rack
];
// what runs across the truck, for the logs of the bridge: [from x, to x, y, z, radius, axle]. y is above the ground at rest, or from the axle's own middle
const BEAMS = [
  [-0.64, 0.64, 0, 0, 0.045, 0], [-0.64, 0.64, 0, 0, 0.045, 1], [-0.32, -0.12, -0.055, 0, 0.13, 0], [-0.15, 0.05, -0.055, 0, 0.13, 1],      // axle tubes, diff housings
  [-0.86, 0.86, 0.64, 2.10, 0.06], [-0.80, 0.80, 0.615, 0.45, 0.05], [-0.80, 0.80, 0.615, -0.85, 0.05], [-0.81, 0.81, 0.61, -2.38, 0.05],   // bumper, cross-members and sills, rear cross-member
];
const LEAD = [0.108, 0.67 - SPEC.cg, 2.21], SNORKEL = [0.75, 1.80 - SPEC.cg, 0.61];                                    // where the cable leaves the winch; the snorkel's mouth
const OLD = YEAR === 1986 && { old: 1, grab: [[0.715, 2.192, 0.34], [0.718, 1.877, 0.90], [0, 0.538, -0.843]], from: [0.055, 0.648 - SPEC.cg, 2.187], mouth: [0.72, 1.91 - SPEC.cg, 0.61] };      // the Land Rovers of 1986 (ninety.js): another winch, a longer pipe for the engine's air, a higher rack, and a wire that runs elsewhere for him who hangs on her side
// the truck as something solid for another one, or for somebody on foot: [half width, lowest and highest above the ground at rest, rear, front]
const BOXES = [[0.92, 0.50, 1.18, -2.45, 2.25], [0.80, 1.18, 2.20, -2.36, 0.48], [0.80, 0.24, 0.50, -1.62, 1.55], [0.42, 0.74, 1.56, -2.66, -2.36]].map(([x, a, b, c, d]) => [x, a - SPEC.cg, b - SPEC.cg, c, d]);     // body and bonnet, cab, axles, spare wheel
/** The trucks one can drive. A shape measured on the 110 is carried over to the others by bend(z): the front end moves with the front axle, the rear end with the rear one, and what is lost goes out of the middle.
 * T: pairs of distances behind the front axle, on the 110 and on this one. fore: how far the front end moves. door: his side of the front door, how far out its hinge is, lowest and highest point, how much wider its gaps are cut and how much longer it is than on the 110. chin: how far the lower edge of the front bumper is cut back, so that a longer nose climbs the same ledges. sill: the lower edge of his door where that is no level line (pairs: behind the front axle, above the hub). seat: how much lower the co-driver's seat is. stick, bar: the knob of the gear lever and the bar before the co-driver, to her left, above the front hub, behind the front axle, where they are not those of the 110. rack: height and middle of the sand ladders; in 1991 their tops leaned in over the load. */
const line = (T) => (x) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const a = T[i - 1], b = T[i]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); };
const kind = (o, T, w = 0, up = 0) => {
  const S = { ...SPEC, ...o }, W = line(T); S.fore = o.fore ?? S.zF - SPEC.zF; S.rack = SPEC.rack.map((q, i) => o.rack[i] ?? q); S.wheelbase = S.zF - S.zR; S.bend = (z) => S.zF - W(SPEC.zF - z); const out = (x) => (Math.abs(x) > 0.7 ? x + Math.sign(x) * w : x), hi = (y) => (y > 1.85 ? y + up : y), Z = (y, z) => S.bend(z) - (y < 0.7 && z > 1.9 ? S.chin || 0 : 0);
  S.hull = HULL.map(([x, y, z, k]) => [y > 1.85 ? x : out(x), hi(y), Z(y, z), k]); S.beams = BEAMS.map(([a, b, y, z, r, k]) => [a, b, y, k === undefined ? Z(y, z) : z, r, k]);
  const [f, m] = S.old ? [S.from, S.mouth] : [LEAD, SNORKEL]; S.lead = [f[0], f[1], S.bend(f[2])]; S.snorkel = [m[0], m[1], S.bend(m[2])]; S.boxes = BOXES.map(([x, a, b, c, d], i) => [i < 2 ? x + w : x, a, i === 1 ? b + up : b, S.bend(c), S.bend(d)]);
  if (S.own) { const { hull, beams, lead, snorkel, boxes } = S.own, g = (y) => y - S.cg; S.hull = hull.flatMap(([x, y, z, k]) => (x ? [[x, y, z, k], [-x, y, z, k]] : [[x, y, z, k]])); S.beams = beams; S.lead = [lead[0], g(lead[1]), lead[2]]; S.snorkel = [snorkel[0], g(snorkel[1]), snorkel[2]]; S.boxes = boxes.map(([x, a, b, c, d]) => [x, g(a), g(b), c, d]); }      // a shape that is no Land Rover's: its own points, heights above the ground
  return S;
};
export const KINDS = {
  110: kind({ kind: '110', name: 'Defender 110', door: [0.806, 0.637, 1.770], rack: [2.055, 2.02], ...(OLD ? { ...OLD, name: 'Land Rover One Ten', rack: [2.041, 2.91, 0.757, 0, 0, 0] } : {}) }, [[0, 0], [1, 1]]),      // old: they were not called Defender before 1990. In 1986 the plates hung flat on the rack, hole behind hole
  // the 90: published wheelbase 2.36 m and length 3.883 m; the weight, its spread and the springs are ASSUMED: a tonne and three quarters of truck with less of a load, its axles a little nearer to each other in what they carry
  90: kind({ kind: '90', name: 'Defender 90', mass: 2050, axleMass: 215, clear: 10.5, I: SPEC.I.map((q, i) => q * [0.81, 0.62, 0.62][i]), Iroll: 980, zF: 1.20, zR: -1.16, coil: [28000, 33000], roll: [24000, 19000], door: [0.806, 0.637, 1.770], rack: [2.055, 1.93], ...(OLD ? { ...OLD, name: 'Land Rover Ninety', rack: [2.041, 2.10, 0.757, 0, 0, 0] } : {}) }, [[0, 0], [1.48, 1.48], [2.01, 1.576], [2.96, 2.526], [3.70, 2.984], [4.70, 3.984]]),
  // the Discovery: published wheelbase 2.54 m, track as the 110's, high range 1.22; a softer ride. Weight and spread ASSUMED
  disco: kind({ kind: 'disco', name: 'Discovery', mass: 2360, axleMass: 215, clear: 8, I: SPEC.I.map((q, i) => q * [0.94, 0.84, 0.84][i]), Iroll: 1130, zF: 1.30, zR: -1.24, coil: [28500, 35000], roll: [30000, 20000], high: 1.22, chin: 0.10, seat: 0.07, sit: [0.07, -0.01], mat: 0.2365, latch: [0.830, 1.125], stick: [0.014, 0.722, 1.172], bar: [0.880, 0.850], perch: [0.80, 1.20, 1.81, 0.95, 0], grab: [[0.72, 2.21, 0.39], [0.597, 1.75, 0.92], [0.145, 0.39, -0.91]], hood: [1.04, 0.05], head: [0.609, 0.484, -0.73], door: [0.872, 0.508, 1.787, 0.012, 0.106], ...(YEAR === 1991 ? { rack: [2.075, 2.58, 0.780, -0.21], clip: [0.32, 0.62, 2.21], grab: [[0.675, 2.17, 0.276], [0.72, 1.85, 0.97], [-0.05, 0.48, -0.88]] } : { rack: [2.075, 2.42] }) }, [[-1.5, -1.6], [-0.5, -0.6], [0, 0], [1.48, 1.48], [2.01, 1.756], [3.50, 3.246], [3.70, 3.40], [4.70, 4.40]], 0.05, 0.02),
  // One that nobody drove here: the Bowler Wildcat, a desert racer on Land Rover axles. Published: wheelbase 2.692 m, about 1,450 kg, a 5.0 litre Rover V8 of 333 bhp at 5,000 rpm. With two people, fuel and spares ASSUMED 1,750 kg, half of it on either axle; long soft springs, limited-slip diffs. A frame of tubes with a shell over it: the river runs in at once, so it lifts her only half as much and finds less to push against, and the engine is sealed for a rally (ASSUMED). Its shape is measured from photographs, see wildcat.js
  wildcat: kind({ kind: 'wildcat', name: 'Bowler Wildcat', secret: true, light: 1, soup: 0, mass: 1320, axleMass: 215, I: [0, 1750, 1800], Iroll: 480, zF: 1.34, zR: -1.352, cg: 0.74, track: 1.60, width: 0.13, base: 1.02, coil: [19000, 21000], bump: 0.140, droop: 0.190, limit: [0.208, -0.285], roll: [16000, 11000], damp: 1.35, Iwheel: 2.1,
    gears: [3.321, 2.132, 1.397, 1.0, 0.732], high: 1.222, Iengine: 0.22, clutch: 720, steer: 0.60, quick: 1.7, side: 0.96, slip: 420, change: 0.32, tread: 1.28, fly: 1, air: 0.62 * 2.6 * 0.62,
    motor: { voice: 'v8', peak: 505, pull: [[500, 300], [1500, 415], [2500, 465], [3500, 498], [4200, 505], [5000, 474], [5500, 425], [6200, 330]], drag: [22, 9], cut: 5800 }, revs: { idle: 800, span: 4400, top: 6200, launch: [100, 190, 95], free: 98, easy: 2900, up: 5300, down: 1900, lug: 2300, pulls: [1200, 1700], low: 1100, dial: 6500 },
    hub: 0.410, wide: 1.2, door: [0.800, 0.600, 1.585, 0, 0.0795], sill: [[0.7255, 0.208], [0.849, 0.221], [1.089, 0.282], [1.329, 0.348], [1.547, 0.426], [1.630, 0.465], [1.666, 0.523]], seat: 0.14, sit: [0.14, 0.10], perch: [0.80, 1.09, 1.55, 0.88, 0.26], grab: [[0.65, 1.70, 0.24], [0.735, 1.50, 0.53], [-0.15, 0.81, -0.56]], hood: [0.99, 0.02], head: [0.571, 0.492, -0.47], cab: [0.655, 1.17, 0.42, -0.98, 0.75, 1.53], rack: [1.385, 2.42, 0.768, -0.27, 0.036], tall: [0.64, 1.08, 1.19, 1.72, 1.79, 0], brow: 0.58, lid: [1.20, 1.80, 0.84, 0.62], prow: [0.55, 2.1, 1.20, 1.55], float: [0.60, 1.45, -1.55, 0.56], boat: [0.17, 0.05], catch: 0.55, seal: 0.25, pipe: [0.85, 0.50, -0.60],
    own: { hull: [[0.34, 0.50, 0.55, 1], [0.34, 0.50, -0.35, 1], [0.30, 0.47, 1.80, 1], [0.62, 0.56, 1.76, 1], [0.84, 0.94, 1.68, 2], [0.78, 0.555, 0.55, 2], [0.78, 0.555, -0.72, 2], [0.62, 0.62, -1.80, 1], [0.82, 1.06, -1.78, 2], [0.56, 1.76, 0.42, 2], [0.60, 1.60, -1.55, 2], [0, 1.80, -0.20, 2], [0.62, 1.76, -1.68, 2]],
      beams: [[-0.68, 0.68, 0, 0, 0.045, 0], [-0.68, 0.68, 0, 0, 0.045, 1], [-0.32, -0.12, -0.055, 0, 0.13, 0], [-0.15, 0.05, -0.055, 0, 0.13, 1], [-0.65, 0.65, 0.60, 1.80, 0.05], [-0.78, 0.78, 0.60, 0.45, 0.04], [-0.78, 0.78, 0.60, -0.72, 0.04], [-0.66, 0.66, 0.66, -1.82, 0.05]],
      lead: [0, 0.585, 1.93], snorkel: [0, 1.74, 0.46], boxes: [[0.90, 0.50, 1.18, -1.92, 1.90], [0.70, 1.18, 1.80, -1.72, 0.60], [0.86, 0.24, 0.50, -1.54, 1.53], [0.44, 0.62, 1.42, -2.04, -1.90]] } },
  [[-1.5, -1.18], [-0.89, -0.57], [-0.50, -0.40], [0, 0], [1.48, 1.48], [2.01, 1.908], [2.794, 2.692], [3.70, 3.26], [4.70, 4.26]]),
  // And one that has no business here at all: the FV107 Scimitar, a British reconnaissance vehicle on tracks. Published: 7.8 t, seven gears that change under power, 80 km/h, and 190 bhp from the Jaguar's 4.2 litre six; the army later put in a Cummins diesel, 5.9 litres and as strong, and that is what she has here: at 4,000 rpm she sounded like a car. It pulls at half the speed, so the gears are half as long (torque curve, gears and flywheel ASSUMED). The rest is measured from a scale drawing or ASSUMED, see tracks.js and scimitar.js.
  // Its axles stand for the first and the last road wheels, for what the rest of the game wants to know of an axle. The winch is borrowed from the Samson, the recovery vehicle of the same family
  scimitar: kind({ kind: 'scimitar', name: 'FV107 Scimitar', secret: true, clear: 5, berth: 3.2, fells: 1, mass: 7200, axleMass: 300, I: [0, 12800, 15500], Iroll: 4200, zF: 1.2, zR: -1.2, fore: 0, cg: 0.85, track: 1.70, R: 0.34, width: 0.216, base: 1.7, hub: 0.34, frail: 0.3,
    gears: [30.6, 19.7, 13.4, 9.3, 6.56, 4.48, 2.95], reverse: 23, high: 1, low: 1, axle: 1, eff: 0.84, Iengine: 1.5, clutch: 1150, change: 0.34, hot: 1, dry: 1, air: 0.62 * 3.9,
    motor: { voice: 'six', turbo: 1, peak: 650, pull: [[400, 310], [700, 430], [1000, 545], [1300, 630], [1500, 650], [1800, 640], [2200, 590], [2600, 520], [2750, 170], [2830, 0]], drag: [36, 30] }, revs: { idle: 700, span: 1950, top: 2900, launch: [84, 78, 84], free: 84, easy: 1580, up: 2480, down: 1040, lug: 1150, tired: 1480, low: 800, dial: 3000, pivot: 1650, band: 130 },
    // x: how far out the middle of a belt is. h, R, z: the road wheels: height, radius, places. spring: N/m for each torsion bar; shock, rub: its damper, N s/m, and its friction. bump, droop, limit: travel. tyre: how stiff rubber and belt are. float: how much more of the mud holds a wheel up, with the belt spreading its load, than a tyre. belt: what moves with one, kg. r: the sprocket. brake, steer: N on each belt. over: how hard the driver corrects what she does against what he wants. pivot: how fast she turns on the spot, rad/s. lean: m/s2, how hard her driver dares to take a bend. wide: how much of their grip the links have sideways. slope: points of the belt where it rises to the sprocket and the idler: height, place, and which way is in
    tracks: { x: 0.85, h: 0.34, R: 0.34, z: [1.2, 0.6, 0, -0.6, -1.2], spring: 50000, shock: 7400, rub: 420, bump: 0.13, droop: 0.14, limit: [0.19, -0.19], tyre: 600000, float: 5, belt: 350, r: 0.24, brake: 30000, steer: 42000, over: 1, pivot: 0.65, lean: 3.6, wide: 0.72,
      slope: [[0.107, 1.50, 0.903, -0.43], [0.212, 1.72, 0.903, -0.43], [0.317, 1.94, 0.903, -0.43], [0.472, 2.146, 0.5, -0.866], [0.617, 2.185, 0, -1], [0.125, -1.50, 0.852, 0.524], [0.248, -1.70, 0.852, 0.524], [0.456, -1.976, 0.5, 0.866]] },
    winch: { pull: 58000, speed: 0.40, load: 0.12, max: 38 }, tall: [0.95, 1.08, 1.36, 1.62, 1.92, 0], brow: 0.82, lid: [1.40, 1.93, 0.95, 0.66], prow: [0.62, 2.1, 1.34, 0.9], float: [0.85, 1.7, -1.7, 0.45], boat: [0.60, 0.60], rack: [1.30, 1.70, 0.95, 0, 0], pipe: [-0.955, 1.325, -1.62], head: [0.345, 0.782, -0.94], cab: [0, 0, 0, 0, 0, 0], ring: -0.65, exit: [1.62, 0.78], clip: [0.525, 0.80, 2.15], view: { cab: [0.36, 2.40, -0.74], bonnet: [0.40, 1.60, 0.74] },
    own: { hull: [[0.55, 0.34, 1.65, 1], [0.55, 0.34, 0.6, 1], [0.55, 0.34, -0.6, 1], [0.55, 0.36, -1.75, 1], [0.55, 0.70, 2.08, 1], [0.58, 0.70, -1.93, 1], [1.02, 0.97, 2.08, 2], [1.02, 1.0, -2.0, 2], [1.09, 1.0, 0.9, 2], [1.09, 1.0, -0.9, 2], [0.86, 1.62, 0, 2], [0.86, 1.62, -1.25, 2], [0.66, 1.93, -0.25, 2], [0.66, 1.93, -1.22, 2], [0.56, 1.82, -1.74, 2], [0, 2.06, -0.55, 2]],
      beams: [1.6, 0.8, 0, -0.8, -1.6].map((z) => [-0.6, 0.6, 0.39, z, 0.05]), lead: [0, 0.567, 2.02], snorkel: [-0.45, 1.52, 0.6], boxes: [[1.10, 0.50, 1.385, -2.02, 2.12], [0.84, 1.385, 1.94, -1.76, 0.30], [1.06, 0.06, 0.50, -1.95, 2.10], [0.60, 0.70, 1.36, -2.22, -1.94]] } },
  [[0, -0.16], [1, 0.84]]),
};
const v3 = () => new Float64Array(3); let TICK = 0;
/** How hard a standing tree holds against her, N. It is as good as solid: she is the one that gives, a hand's width at 10 km/h, a third of a metre at 45, and as it grows with her mass, no weight and no speed takes her through. What bends stays bent: it never throws her back faster than a walk. e: how deep it is in her, vn: how fast she is coming out of it.
 * A thin one (most: what it stands, N) leans before her instead, and goes over once she has pushed it LEAN metres at the height of her nose. SNAP: by the cube of its radius, 30 kN for one of 20 cm, 380 for one of 48. ASSUMED, from what it takes to push trees over in wet ground. Only the tank is heavy enough (S.fells). */
const stand = (S, e, vn, most) => (most ? most * Math.min(1, e / 0.25) : Math.max(0, (S.mass + 2 * S.axleMass) * (200 * e * (1 + (e / 0.3) ** 2) - 15 * vn))) * (1 - smooth(0, most ? 0.7 : 1.4, vn)), SNAP = (r) => 2.7e7 * r ** 3, LEAN = 0.5;
/** Where a standing trunk marks the bodywork that it touches at r: at the waist, where that is widest. */
const waist = (r) => (r[1] < 0.3 ? [r[0], 0.05, r[2]] : r);
/** How far a point (body axes) would have to go to be out of the truck: to the left, right, up, down, front, back. No way out leads from one box into the next. Null if it is outside. */
export function inside(S, m, pad = 0) {
  const BOXES = S.boxes, i = BOXES.findIndex(([x, a, b, c, d]) => Math.abs(m[0]) < x + pad && m[1] > a - pad && m[1] < b + pad && m[2] > c - pad && m[2] < d + pad); if (i < 0) return null;
  const [x, a, b, c, d] = BOXES[i], q = [x - m[0], x + m[0], b - m[1], m[1] - a, d - m[2], m[2] - c].map((e) => e + pad);
  if (i === 1 || (i === 0 && m[2] > BOXES[2][3] && m[2] < BOXES[2][4])) q[3] = 9; if (i === 2 || (i === 0 && m[2] < BOXES[1][4])) q[2] = 9; if (i === 3) q[4] = 9; return q;
}

/** What the ground meets when she rolls: points along the flanks, the edges of bonnet and roof, the rail of the rack and the roof itself (body axes). They only take marks; the forces act on the hull. */
const outline = (S) => {
  const [W, , , b, f] = S.boxes[0], [, , , c, d] = S.boxes[1], [lo, hi, bonnet, edge, roof, rail] = S.tall, e = S.brow, L = [], up = S.hull.reduce((y, h) => Math.max(y, h[1]), 0) > 2.1, run = (a, e, step, F) => { const n = Math.max(1, Math.round((e - a) / step)); for (let i = 0; i <= n; i++) F(a + (e - a) * i / n); };
  for (const s of [1, -1]) { run(b + 0.15, f - 0.35, 0.3, (z) => L.push([s * (W - 0.05), hi, z], [s * (W - 0.07), lo, z])); run(d + 0.2, f - 0.4, 0.3, (z) => L.push([s * 0.70, bonnet, z])); run(c + 0.05, d - 0.1, 0.3, (z) => L.push([s * e, edge, z])); if (up) run(c + 0.05, d - 0.05, 0.4, (z) => L.push([s * 0.73, rail, z])); run(c + 0.1, d - 0.15, 0.45, (z) => L.push([s * 0.30, roof, z])); }
  return L.map(([x, y, z]) => [x, y - S.cg, z]);
};

/** The engine speed the crawl lever holds, 0 to 1. */
export const leverRpm = (k, S = SPEC) => S.revs.idle + k * S.revs.span;
/** A turbo diesel, as simple as it can be: without boost the pump gives less than two thirds of the fuel, the turbo takes half a second to come up, and what it cannot burn until then is smoke. Worn injectors and a pump turned up: working hard she smokes as well, most of all when the revs are low. The governor closes the pump by itself above 2,600 (motor.pull). */
const diesel = (S, rpm, pedal, dt, boost, thin) => {
  const { pull, drag } = S.motor, full = line(pull)(Math.max(rpm, pull[0][0])), loss = drag[0] + drag[1] * rpm / 1000, ask = Math.max(pedal ** 0.85, rpm < S.revs.idle * 1.4 ? clamp((S.revs.idle - rpm) / 120 + loss / (full + loss), 0, 1) : 0), most = thin ? 0.44 + 0.42 * boost : 0.62 + 0.38 * boost, fuel = Math.min(ask, most);
  const to = clamp(1.1 * fuel, 0, 1) * smooth(650, 1600, rpm); return { torque: fuel * (full + loss) - loss, boost: boost + (to - boost) * (1 - Math.exp(-dt / (to > boost ? 0.45 : 1.6))), opacity: clamp(0.06 * fuel + 3 * (ask - most) * smooth(0.3, 0.9, pedal) + 0.62 * smooth(0.45, 1, fuel) * (1 - 0.35 * smooth(1500, 2400, rpm)), 0, 1) };
};
/** A petrol engine, as simple as it can be: what it pulls with the throttle open (motor.pull, over rpm), its own friction and pumping, a governor for idling, and a limiter that cuts the sparks. There is no turbo and no smoke. */
const petrol = (S, rpm, pedal, t, air = 1) => { const { pull, drag, cut } = S.motor, full = line(pull)(Math.max(rpm, pull[0][0])), loss = drag[0] + drag[1] * rpm / 1000, open = Math.max(pedal ** 0.85, clamp((S.revs.idle - rpm) / 260 + loss / (full + loss) * 0.9, 0, 1) * (rpm < S.revs.idle * 1.4 ? 1 : 0)); return rpm > cut && Math.sin(t * 95) > -0.4 ? -loss : open * (full + loss) * air - loss; };

/** s from the pedal to the first gear in it, or the reverse, when she stands. */
const AWAY = 0.30;
export class Truck {
  constructor(world, VESim, kind = '110') {
    this.w = world; this.p = v3(); this.v = v3(); this.om = v3(); this.q = [0, 0, 0, 1]; this.R = new Float64Array(9);
    this.S = KINDS[kind]; this.axle = [0, 1].map((i) => ({ i, z: 0, y: 0, vy: 0, a: 0, va: 0, comp: [0, 0] }));
    this.wheel = [0, 1, 2, 3].map((i) => ({ i, ax: i >> 1, side: i & 1 ? -1 : 1, om: 0, rot: 0, ux: 0, uy: 0, N: 0, slip: 0, spin: 0, sink: 0, clog: 0.3, wade: 0, c: v3(), g: {}, F: v3(), soft: 0, contact: false, flat: 0, lean: 0, hit: [0, 1, 0] }));      // flat: how far the tyre is pressed in, lean: how far its tread is pushed to the left of the rim, hit: which way the ground pushes
    this.become(kind);
    this.steer = 0; this.input = { throttle: 0, brake: 0, steer: 0, clutch: 0, hand: 1, hold: 0, lever: 0 };
    this.gear = 0; this.low = true; this.lock = this.dog = true; this.wind = 0; this.engineOn = true; this.stalled = false; this.wantGear = 0; this.shiftT = 0;
    this.lineSet = null; this.winch = { out: 0, tension: 0, heat: 0, power: 0, motor: 0, broken: 0 };
    this.damage = 0; this.knock = 0; this.scrape = 0; this.wetIn = 0; this.depth = 0; this.wash = this.swamp = 0; this.under = false; this.mud = 0.15; this.fresh = this.caked = 0; this.t = 0; this.airT = 0; this.hung = this.barT = 0; this.gForce = 0; this.accUp = 0; this.hits = []; this.marks = []; this.mended = false;
    if (VESim) {
      const W = new VESim.World(); this.rig = new VESim.Rig('mech', W); this.sky = W.cfg.env; W.cfg.env.altitude = world.high?.model ?? 280; W.cfg.env.seaLevelC = world.high?.sea ?? 31;      // world.high: thin air (thin.js)
      this.eng = { torque: 0, boost: 0, opacity: 0 }; this.engT = 0;
    }
    this.rpm = 760; this.pedal = 0;                                       // pedal: foot or crawl lever, whichever asks for more
  }
  /** Another vehicle under the same driver. */
  become(kind) { const S = this.S = KINDS[kind]; this.axle.forEach((a, i) => { a.z = i ? S.zR : S.zF; }); this.hull = S.hull.map(([x, y, z, k]) => ({ r: [x, y - S.cg, z], k, hit: 0 })); this.skin = outline(S); this.lies = []; this.lain = -9; this.track = S.tracks ? new Tracks(this) : null; this.gas = 0; }
  place(s, d = 0, yaw = 0, y = 0) {
    const a = this.w.at(s, d); this.placeAt(a.x, a.z, a.yaw + yaw, y);
  }
  placeAt(x, z, yaw, lift = 0) { this.puts = (this.puts || 0) + 1;
    const S = this.S, F = S.zF, B = Math.round(S.zR * 100) / 100, f = [Math.sin(yaw), Math.cos(yaw)], h = (a, b) => this.w.ground(x + f[0] * a + f[1] * b, z + f[1] * a - f[0] * b, 1e9, {}).h;
    const hf = (h(F, 0.7) + h(F, -0.7)) / 2, hr = (h(B, 0.7) + h(B, -0.7)) / 2, hl = (h(F, 0.7) + h(B, 0.7)) / 2, hR = (h(F, -0.7) + h(B, -0.7)) / 2;
    const pitch = -Math.atan2(hf - hr, Math.round(S.wheelbase * 100) / 100), roll = Math.atan2(hl - hR, 1.4);
    const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    this.q = qm(qm([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]), [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]);
    this.p.set([x, (hf + hr) / 2 + S.cg + 0.03 + lift, z]); this.v.fill(0); this.om.fill(0);
    for (const a of this.axle) { a.y = a.vy = a.a = a.va = 0; } for (const w of this.wheel) { w.om = 0; w.ux = w.uy = 0; } this.raft?.clear(); this.dog = this.lock; this.wind = 0; this.touch = this.extra = null; this.track?.still();
    this.rot();
  }
  rot() {
    const [x, y, z, w] = this.q, R = this.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
    R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
    R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
  }
  /** Over on its right side, for the crew to pull back on to its wheels. */
  layOver() {
    const [x, y, z, w] = this.q, s = Math.SQRT1_2; this.q = [(x + y) * s, (y - x) * s, (z + w) * s, (w - z) * s]; this.p[1] += 0.15; this.rot();
    for (let i = 0; i < 700; i++) this.step(1 / 240); this.v.fill(0); this.om.fill(0);
  }
  toWorld(r, o = v3()) { const R = this.R; for (let i = 0; i < 3; i++) o[i] = R[3 * i] * r[0] + R[3 * i + 1] * r[1] + R[3 * i + 2] * r[2]; return o; }
  toBody(f, o = v3()) { const R = this.R; for (let i = 0; i < 3; i++) o[i] = R[i] * f[0] + R[3 + i] * f[1] + R[6 + i] * f[2]; return o; }
  point(r) { const o = this.toWorld(r); o[0] += this.p[0]; o[1] += this.p[1]; o[2] += this.p[2]; return o; }
  get speed() { const b = this.toBody(this.v); return b[2]; }
  get up() { return this.R[4]; }                                            // 1 upright, 0 on its side
  get pitchDeg() { return Math.asin(clamp(this.R[5], -1, 1)) * 180 / Math.PI; }
  get rollDeg() { return Math.atan2(this.R[3], this.R[4]) * 180 / Math.PI; }
  /** From the engine to the wheels. S.hot: a gearbox that changes under power, as the one in the Scimitar does: one gear lets go while the next one takes hold, and she never stops pulling */
  ratio() { const S = this.S, q = (g) => (g < 0 ? -S.reverse : g ? S.gears[g - 1] : 0); return (S.hot && this.shiftT > 0 && this.gear > 0 && this.wantGear > 0 ? lerp(q(this.gear), q(this.wantGear), smooth(0, 1, 1 - this.shiftT / S.change)) : q(this.gear)) * (this.low ? S.low : S.high) * S.axle; }
  /** How hard she would push in gear g at v m/s, foot right down, N. */
  push(g, v = Math.abs(this.speed)) { const S = this.S, q = S.gears[g - 1] * (this.low ? S.low : S.high) * S.axle, r = S.tracks?.r || S.R; const n = clamp(v / r * q * 9.55, S.revs.low, S.revs.top), thin = this.w.high; return line(S.motor?.pull || S.pull)(n) * (thin ? lerp(1, S.motor ? (S.motor.turbo ? 0.86 : thin.air) : left(n), thin.up(this.p[1])) : 1) * q * S.eff / r; }

  /** From a stand the lever is through the gate in half the time: nobody waits for that. On the move a change takes what it takes, and after braking to a stand as well (slow). */
  shift(g, slow = false) { if (g !== this.gear && this.shiftT <= 0) { this.quickly = !slow && (g < 1 || this.gear < 1) && Math.abs(this.speed) < 0.6; this.wantGear = g; this.shiftT = this.quickly ? Math.min(this.S.change, AWAY) : this.S.change; if (!(this.S.hot && this.gear > 0 && g > 0)) this.gear = 0; } }

  /** Where the clutch will bite when she pulls away, rad/s (driveline()). */
  wants() { const thin = this.w.high && !this.S.motor, [slow, more] = thin ? SLIP : this.S.revs.launch; return slow + more * clamp((this.input.throttle - 0.1) / 0.9, 0, 1) * (this.low && !thin ? 0.35 : 1); }

  // ---------- engine: the pump bench's model at 100 Hz, between which torque is held ----------
  engine(dt) {
    const I = this.input;
    if (!this.engineOn || this.stalled) { this.eng.torque = this.rpm > 30 ? -60 : 0; this.eng.opacity = this.pedal = 0; return; }
    this.engT += dt;
    if (this.engT >= 0.01) {
      // the crawl lever asks for an engine speed, and the pump finds the fuel to hold it: the all-speed governor of the bench. The foot can always give more
      const set = I.lever ? clamp((leverRpm(I.lever, this.S) - this.rpm) / ((this.S.revs.band || 250) * (1 + I.lever)), 0, 1) : 0;
      // the lever holds the engine speed while the gears change as well. puff: high up he has put his foot down (thin.js)
      const revs = this.quickly && this.shiftT > 0 && !this.gear ? Math.min(I.throttle, clamp((this.wants() * 30 / Math.PI - this.rpm) / 160, 0, 1)) : 0;      // pulling away, he brings her up to the speed at which the clutch will bite while the gear goes in: one hears the foot in the first picture
      this.pedal = this.shiftT > 0 && !this.gear ? Math.max(set, revs) : Math.max(set, I.throttle, this.gas); const high = this.w.high, up = high ? high.up(this.p[1]) : 0; if (high && !this.S.motor) { this.sky.altitude = lerp(high.low, high.model, up); if (I.throttle > (this.trod || 0) + 0.3) this.puff = up; this.trod = I.throttle; this.puff = (this.puff || 0) * Math.exp(-this.engT / 0.8); this.pedal = Math.min(this.pedal, lerp(1, foot(this.rpm), up)); } this.rig.gear = 0; const o = this.S.motor?.turbo ? diesel(this.S, this.rpm, this.pedal, this.engT, this.eng.boost || 0, up > 0.4 ? high : null) : this.S.motor ? { torque: petrol(this.S, this.rpm, this.pedal, this.t, high ? lerp(1, high.air, up) : undefined), boost: 0, opacity: 0 } : this.rig.step(this.pedal, this.engT, clamp(this.rpm, 420, 5200)); this.engT = 0;
      this.eng.torque = o.torque - (this.swamp > 0.25 ? Math.max(0, o.torque) * Math.min(0.9, this.swamp * (0.55 + 0.45 * Math.sin(this.t * 23) * Math.sin(this.t * 7.3))) : 0); if (this.boil > 0 && this.eng.torque > 0) this.eng.torque *= 1 - 0.6 * this.boil; this.eng.fuel = o.fuelLph; this.eng.boost = o.boost; this.eng.opacity = this.S.motor ? o.opacity : Math.max(o.opacity / 100, this.w.high ? 0.95 * (this.puff || 0) : 0);      // the bench counts its smoke in percent
    }
  }

  step(dt) {
    const S = this.S, w = this.w, R = this.R, I = this.input, F = [0, -(S.mass) * G, 0], T = [0, 0, 0], axles = this.track ? [] : this.axle, tyres = this.track ? [] : this.wheel;     // force (world), torque (body)
    this.t += dt; TICK++;
    const up = [R[1], R[4], R[7]], fwd = [R[2], R[5], R[8]], left = [R[0], R[3], R[6]];
    const om = this.om, vb = this.toBody(this.v);
    const addW = (f, r) => { F[0] += f[0]; F[1] += f[1]; F[2] += f[2]; const b = this.toBody(f, TB); T[0] += r[1] * b[2] - r[2] * b[1]; T[1] += r[2] * b[0] - r[0] * b[2]; T[2] += r[0] * b[1] - r[1] * b[0]; };
    const turn = (this.track ? 1.15 : S.quick * lerp(1.15, 0.55, smooth(3, 9, Math.abs(vb[2])))) * (1 - 0.45 * (this.let || 0)) * dt; this.steer += clamp(I.steer * S.steer - this.steer, -turn, turn);      // at speed the wheel is heavy: about one and a half turns of it a second, and heavier still on soft tyres
    const onLogs = w.bridges?.find((b) => Math.abs(this.p[0] - b.x) < 10 && Math.abs(this.p[2] - b.z) < 10), beams = w.beams?.length ? w.beams : null, tipped = !!onLogs && up[1] < 0.6, grasp = tipped ? 1 - smooth(0.4, 1.3, this.hung) : 1; let hung = false;      // hung: something of her that is higher than her middle lies on a trunk while she is on her side or her roof. No round log holds a truck like that for long: its grasp lets go
    /** Something solid at r (body), moving at v, pressed l.pen deep into a log: pushed out, and rubbed. Returns the push. */
    const press = (l, r, v, k, c, lift = 1) => { const vn = v[0] * l.nx + v[1] * l.ny + v[2] * l.nz, n = clamp(k * l.pen - c * vn, 0, 80000), tx = v[0] - vn * l.nx, ty = v[1] - vn * l.ny, tz = v[2] - vn * l.nz, vt = Math.hypot(tx, ty, tz) + 1e-6, fr = -0.35 * n * Math.tanh(vt / 0.12) / vt; addW([l.nx * n + tx * fr, (l.ny * n + ty * fr) * lift, l.nz * n + tz * fr], r); this.scrape = Math.max(this.scrape, clamp(n * vt / 9000, 0, 0.8));
      if (vn < -0.5 && !(this.logT > 0)) { this.bump('belly', Math.min(1, -vn / 3), r); this.logT = 0.25; } if (vn < -1.2) this.hurt((-vn - 1.2) * dt * 26); return n; }; this.logT -= dt;

    // ----- springs, shocks and stops between body and axles -----
    const y0 = S.R - S.cg;                                                  // axle height in the body at rest
    const Fax = [[0, 0], [0, 0]];                                           // on each axle: up force, tilt moment
    for (const a of axles) {
      if (a.rough > 0) a.rough -= dt; const k = S.coil[a.i], stat = S.mass * G * (a.i ? S.zF : -S.zR) / (S.zF - S.zR) / 2; let Fs = 0, M = 0;
      for (let q = 0; q < 2; q++) {
        const e = (q ? -1 : 1) * S.base / 2, x = a.y + a.a * e, vx = a.vy + a.va * e; a.comp[q] = x;
        let f = stat + k * x + S.damp * shock(vx);
        if (x > S.bump && !(a.stop?.[q] > 0)) this.bump('stop', Math.abs(vx) / 2, [e, y0, a.z]); (a.stop = a.stop || [0, 0])[q] = x > S.bump - 0.01 ? 0.12 : a.stop[q] - dt;
        if (x > S.bump - 0.03) f += (60000 * (x - S.bump + 0.03) + 4.2e6 * Math.max(0, x - S.bump + 0.005) ** 1.5) * (a.rough > 0 && vx < 0 ? 0.3 : 1);      // rough: just now at an edge or a boulder (crag.js). There the rubber of the stops gives back only a part of what it took, or they throw the axle up again
        if (f < 0 && x > -S.droop) f = Math.max(f, -900);
        if (x < -S.droop) f = Math.min(f, 0) + 260000 * (x + S.droop) + 2500 * vx;
        Fs += f; M += f * e;
        T[0] += -a.z * f; T[2] += e * f;                                      // r x (0,f,0): x = -z f, z = x f
      }
      F[0] += up[0] * Fs; F[1] += up[1] * Fs; F[2] += up[2] * Fs;
      const arb = S.roll[a.i] * a.a + 700 * a.va; M += arb; T[2] += arb;      // radius arm bushes in front, anti-roll bar behind
      Fax[a.i][0] = -Fs - S.axleMass * (G * up[1] + this.accUp); Fax[a.i][1] = -M;
    }

    // ----- tyres on the ground -----
    const rest = (S.mass + 2 * S.axleMass) * G / 4; let crawl = 0; this.scrape *= Math.exp(-dt * 6); this.knock *= Math.exp(-dt * 8);
    const wet = w.wet, delta = answer(this, dt), swing = this.man?.swing || 0, free = 1 - Math.max(LOOSE * swing, CLAW * (this.claw || 0)), slump = 0.8 * swing * smooth(4, 10, this.man?.stood || 0) * (1 - smooth(6, 12, Math.abs(R[3]) * 57.3) * smooth(0.1, 0.4, delta / S.steer * Math.sign(R[3]))), side = lerp(1.45, S.side, smooth(0.35, 0.65, R[4])); let onGround = 0;      // side: tipped far over she stands on the shoulders of her tyres, and those dig in instead of sliding (ASSUMED). Without it the Dutch truck would slide along on the cable, and never come up
    const rocks = beams && w.arid ? crags(this, w.near2 || w.trunks) : FEW;      // boulders within reach (crag.js)
    for (const W of tyres) {
      const air = rubber(W, this.lineSet && !this.lineSet.own ? 0 : this.let || 0), TK = S.tyreK * air.K, a = this.axle[W.ax], sx = W.side * S.track / 2, cx = sx * Math.cos(a.a), cy = y0 + a.y + sx * Math.sin(a.a), r = RB; r[0] = cx; r[1] = cy; r[2] = a.z;
      const c = this.toWorld(r, W.c); c[0] += this.p[0]; c[1] += this.p[1]; c[2] += this.p[2];
      // the wheel's own directions, steered (Ackermann: the inside wheel turns further)
      let st = 0; if (!W.ax && delta) { const t = Math.tan(delta), L = S.zF - S.zR; st = Math.atan(L / (L / t - W.side * S.track / 2)); }
      W.steer = st; const cs = Math.cos(st), sn = Math.sin(st);
      const hx = fwd[0] * cs + left[0] * sn, hy = fwd[1] * cs + left[1] * sn, hz = fwd[2] * cs + left[2] * sn;
      const Rw = lerp(S.R, 0.11, smooth(0.6, 0.98, Math.abs(left[1]))), g = w.ground(c[0], c[2], c[1] - Rw, W.g, beams);        // a wheel on its side is only as tall as it is wide
      // a step ahead of or behind the hub lifts the tyre before the hub reaches it. While it stands on a sand ladder, the mud beyond the ladder's end is no step: only what is firm under it. Nor is loose sand (even), which gives way
      let hB = g.h, soft = g.soft, ex = 0;
      for (const q of [-0.27, 0.27]) { const o = w.ground(c[0] + hx * q, c[2] + hz * q, c[1] - Rw, GT, beams), e = o.h - 0.103 - (g.on && !o.on ? o.soft : g.earth?.even && !o.on ? 0.8 * o.soft : 0); if (e > hB) { hB = e; soft = o.soft; ex = q; } }
      let nx = lerp(g.nx, ex ? -hx * Math.sign(ex) * 0.55 : g.nx, ex ? 0.6 : 0), nz = lerp(g.nz, ex ? -hz * Math.sign(ex) * 0.55 : g.nz, ex ? 0.6 : 0), ny = Math.sqrt(Math.max(0.05, 1 - nx * nx - nz * nz));
      // the end of a sand ladder under the tyre: firm, as far as the mud holds the ladder up, with whatever mud is above it
      const rung = w.items.length && !g.on && w.rung(c[0], c[2], Rw, RUNG) && RUNG.h > hB - soft ? RUNG : null; if (rung) { soft = Math.max(0, hB - rung.h); hB = Math.max(hB, rung.h); }
      let gap = (c[1] - hB) * ny - Rw, top = null;                          // < 0: the tyre is in the ground
      const lip = w.brinks && Rw > S.R - 0.01 && !rung && !g.on && brink(w, c[0], c[2]) ? edge(w, c, hx, hz, Rw, LIP, Math.abs(vb[2])) : null; if (lip) { gap = lip.pen ? -lip.pen : 1; if (lip.pen) ({ nx, ny, nz } = lip); soft = g.soft; a.rough = 0.5; }      // near a ledge the tyre feels its edge with every bit of its tread (crag.js)
      // speed of the hub over the ground
      const wx = om[1] * r[2] - om[2] * r[1], wy = om[2] * r[0] - om[0] * r[2] + a.vy + sx * a.va, wz = om[0] * r[1] - om[1] * r[0];
      const bx = wx + vb[0], by = wy + vb[1], bz = wz + vb[2];
      let vx = R[0] * bx + R[1] * by + R[2] * bz, vy = R[3] * bx + R[4] * by + R[5] * bz, vz = R[6] * bx + R[7] * by + R[8] * bz; if (g.mv) { vx -= g.mv[0]; vy -= g.mv[1]; vz -= g.mv[2]; }      // mv: the ground moves itself, for it is a raft (ferry.js)
      if (onLogs && !onLogs.turn) for (const l of w.logs(c[0], c[2], c[1] - Rw + 0.09, c[1] + Rw - 0.09, 0.09, LOGS)) {        // the tyre stands on a log, or rubs along its flank
        if (l.ny > 0.4) { if (l.pen > -gap) { gap = -l.pen; ({ nx, ny, nz } = l); top = l; } } else press(l, [cx, cy + l.y - c[1], a.z], [vx, vy, vz], 120000, 4000);
      }
      if (top) { soft = 0; g.deck = 1; g.fixed = false; g.slick = 0.75; }
      const vn = vx * nx + vy * ny + vz * nz;
      W.contact = gap < 0; W.sink = 0; W.F.fill(0); W.wade = clamp((w.waterY(c[0], c[2]) - (c[1] - S.R)) / (2 * S.R), 0, 1.6);
      const ease = Math.min(1, dt * 50);
      // logs that lie in the ground: the tyre feels each of them for itself, beside whatever soil it stands on. Every one pushes it away from its middle, so she climbs up the round side of it. Where there is no soil under the tyre, the deepest one carries it like the ground
      let wood = 0; if (beams) {
        TOUCH.length = 0; for (const B of w.beamsAt(c[0], c[2])) { const l = touch(B, c, [cs * left[0] - sn * fwd[0], cs * left[1] - sn * fwd[1], cs * left[2] - sn * fwd[2]], Rw); if (l) { TOUCH.push(l); if (B.stone) a.rough = 0.5; } } for (const B of rocks) { const l = touch(B, c, [cs * left[0] - sn * fwd[0], cs * left[1] - sn * fwd[1], cs * left[2] - sn * fwd[2]], Rw); if (l) { TOUCH.push(l); a.rough = 0.5; } } if (!TOUCH.length) W.bark = null;
        if (TOUCH.length) { TOUCH.sort((p, q) => q.pen - p.pen); if (!W.contact) { W.flat -= W.flat * ease; W.lean -= W.lean * ease; W.N = W.slip = W.soft = W.Fx = 0; } let n = 0, slip = 0, load = 0;
          for (const l of TOUCH) {
            const B = l.B, [Bx, , Bz] = B.vel || FAST, vn = (vx - Bx) * l.nx + vy * l.ny + (vz - Bz) * l.nz, N = clamp(l.pen * (B.stone ? S.tyreK * air.edge : TK) * 0.9 + 1.4e6 * Math.max(0, l.pen - 0.10) - vn * (S.tyreC + 1400) * (B.stone ? 1.8 : 1) * air.C, 0, B.most || 60000) * (B.rock ? 1 - 0.65 * smooth(0.3, 1.5, vn) : 1), q = l.t, vf = (vx - Bx) * q[0] + vy * q[1] + (vz - Bz) * q[2], ll = [l.ny * q[2] - l.nz * q[1], l.nz * q[0] - l.nx * q[2], l.nx * q[1] - l.ny * q[0]], vl = (vx - Bx) * ll[0] + vy * ll[1] + (vz - Bz) * ll[2], Re = Rw - 0.4 * Math.min(l.pen, 0.08), sv = vf - W.om * Re, slide = Math.hypot(sv, vl);
            const above = tipped && c[1] > this.p[1] + 0.2; if (above) hung = true; const mu = lerp(0.88, 0.62, wet) * (B.stone ? lerp(air.steep, air.wood, smooth(0.2, 0.6, l.ny)) : air.wood) * (1 - 0.15 * W.clog) * (above ? grasp : 1), lim = mu * N * (1 - 0.16 * smooth(0.4, 3.5, slide)) + 20; let fx, fy;      // bark, with the lugs of a mud tyre hooked over it: more than on the peeled poles of the bridge (ASSUMED)
            if (!n) { const C = W.contact ? (W.bark ||= { ux: 0, uy: 0 }) : W, K = 26 * N + 20000, relax = Math.exp(-dt * Math.abs(W.om * Re) / 0.32); C.ux = (C.ux + sv * dt) * relax; C.uy = (C.uy + vl * dt) * relax; const m = Math.hypot(C.ux, C.uy) * K; if (m > lim) { C.ux *= lim / m; C.uy *= lim / m; } if (m >= lim * 0.98) slip = Math.max(slip, slide); fx = -K * C.ux - 600 * clamp(sv, -0.4, 0.4); fy = -K * C.uy - 900 * clamp(vl, -0.4, 0.4); const e = Math.hypot(fx, fy); if (e > lim) { fx *= lim / e; fy *= lim / e; } }
            else { const f = -lim * Math.tanh(slide / 0.12) / (slide + 1e-6); fx = f * sv; fy = f * vl; if (slide > 0.4) slip = Math.max(slip, slide * 0.7); } n++;
            wood += fx * Re / S.R; load += N; const f = [q[0] * fx + ll[0] * fy, q[1] * fx + ll[1] * fy, q[2] * fx + ll[2] * fy]; if (B.rock && f[1] + N * l.ny > B.lift) f[1] = B.lift - N * l.ny; if (B.feel) B.feel([f[0] + l.nx * N, f[1] + l.ny * N, f[2] + l.nz * N], [l.nx, l.ny, l.nz]); const U = f[0] * up[0] + f[1] * up[1] + f[2] * up[2] + N * (l.nx * up[0] + l.ny * up[1] + l.nz * up[2]), a1 = this.toBody(f, TB), f0 = a1[0], f1 = a1[1], f2 = a1[2], a2 = this.toBody([l.nx * N, l.ny * N, l.nz * N], TB), n0 = a2[0], n2 = a2[2], b0 = f0 + n0, b2 = f2 + n2, h = this.toBody([-l.nx * Re, -l.ny * Re, -l.nz * Re], TB);
            Fax[W.ax][0] += U; Fax[W.ax][1] += sx * U + (S.link[W.ax] - h[1]) * f0 + S.link[W.ax] * n0; F[0] += R[0] * b0 + R[2] * b2; F[1] += R[3] * b0 + R[5] * b2; F[2] += R[6] * b0 + R[8] * b2; const yc = y0 + a.y + S.link[W.ax]; T[0] += cy * n2 + (cy + h[1]) * f2 - h[2] * f1; T[1] += a.z * b0 - cx * b2; T[2] += -yc * b0;
            if (vn < -0.7 && !(W.knock > 0)) { this.bump('belly', Math.min(0.7, -vn / 4), [cx, cy, a.z]); W.knock = 0.2; } if (B.rock && l.pen > 0.10 && vn < 0) this.hurt(0.4 * N * -vn * dt / S.mass);      // the rim strikes the stone
          }
          W.knock = (W.knock || 0) - dt; const l = TOUCH[0], m = Math.min(0.12, l.pen); if (m > W.flat || !W.contact) { W.flat += (m - W.flat) * ease; W.hit[0] += (l.nx - W.hit[0]) * ease; W.hit[1] += (l.ny - W.hit[1]) * ease; W.hit[2] += (l.nz - W.hit[2]) * ease; }
          if (!W.contact) { W.contact = true; W.sink = 0; W.N = Math.min(60000, load); W.Fx = wood; W.slip = slip; W.vf = vx * hx + vy * hy + vz * hz; g.deck = 1; g.fixed = false; onGround++; crawl = Math.max(crawl, slip); continue; }
        }
      }
      if (!W.contact) { W.flat -= W.flat * ease; W.lean -= W.lean * ease; W.N = 0; W.ux *= 0.9; W.uy *= 0.9; W.slip = 0; W.soft = 0; W.Fx = 0; continue; }
      onGround++;
      // soft mud carries the tyre a little for every centimetre it sinks; the firm ground beneath carries the rest. The deeper the mud, the thinner it is: past knee-deep it is soup. That only brakes her: soup that carried less as well let one side drop in, and on the winch she went over
      const pen = -gap, inMud = Math.min(pen, soft), firm = Math.max(0, pen - soft), E = g.on || top ? null : g.earth; W.sink = inMud; W.soft = soft;
      const thin = E ? 0 : smooth(0.30, 0.64, soft), Km = S.tread * (E ? E.carry(vx * hx + vz * hz, this.let || 0, S.tread) : lerp(40000, 25000, wet)) * (E ? (E.even ? 1 : air.bear) : air.mire) * (0.5 + 4.2 * inMud), Nm = Km * inMud, Nf = firm * TK + 1.6e6 * Math.max(0, firm - 0.11);      // past 11 cm the rim itself comes down on the tyre
      { const mm = Rw < S.R - 0.03 ? 0 : Math.min(0.12, firm + 0.4 * Nm / TK); W.flat += (mm - W.flat) * ease; W.hit[0] += (nx - W.hit[0]) * ease; W.hit[1] += (ny - W.hit[1]) * ease; W.hit[2] += (nz - W.hit[2]) * ease; }
      let Nn = Math.max(0, Nm + Nf - vn * (firm > 0 ? (S.tyreC + 1600) * air.C : 2600 * clamp(inMud / 0.04, 0, 1)) * (lip ? 2.5 : 1));
      Nn = Math.min(Nn, 60000); W.N = Nn; const share = Nf / (Nm + Nf + 1); if (lip && vn < -1) this.hurt(Nn * (-vn - 1) * dt / S.mass);      // taken fast, an edge goes through to the rim
      if (rung) { const e = rung.k * rung.e / Rw, m = rung.m; nx = lerp(nx, m.fx * e, share); nz = lerp(nz, m.fz * e, share); ny = Math.sqrt(Math.max(0.05, 1 - nx * nx - nz * nz)); }      // the weight on that end pushes the tyre back, away from it
      if (slump) { const k = 1 - slump * (1 - share); nx *= k; nz *= k; ny = Math.sqrt(Math.max(0.05, 1 - nx * nx - nz * nz)); }      // hung up in the holes her own wheels have dug: he rocks her until the mud in front of them caves in. Not while she leans with her wheels turned uphill: with the bank caving in as well, she climbed it and went over
      if (g.hole > 0.02 && !g.on && !rung) { const k = 1 - 0.7 * smooth(0.02, 0.12, g.hole); nx *= k; nz *= k; ny = Math.sqrt(Math.max(0.05, 1 - nx * nx - nz * nz)); }      // hole: how deep the wheels have already dug here. Its walls are loose sand: they run down before her and do not hold her like a bank
      // directions along the ground
      const hn = hx * nx + hy * ny + hz * nz; let fx = hx - hn * nx, fy = hy - hn * ny, fz = hz - hn * nz; const fl = 1 / Math.hypot(fx, fy, fz); fx *= fl; fy *= fl; fz *= fl;
      const lx = ny * fz - nz * fy, ly = nz * fx - nx * fz, lz = nx * fy - ny * fx;                    // n x f = left
      const vf = vx * fx + vy * fy + vz * fz, vl = vx * lx + vy * ly + vz * lz, Re = top ? c[1] - top.y : S.R - 0.4 * Math.min(pen, 0.08);
      const slipV = vf - W.om * Re; W.spin = -slipV; W.vf = vf;
      // grip. Treads fill with clay and lose their bite; spinning them fast throws it off again
      const clay = g.slick * (0.35 + 0.65 * wet);
      const muFirm = (E ? E.firm * (1 + E.hug * air.k) : (g.deck === 1 ? lerp(0.55, 0.3, wet) : g.fixed ? 0.78 : lerp(0.76, 0.42, clay)) * (1 + HUG * air.k)) * air.grip, muMud = (E ? E.mud * (1 + E.bite * (this.let || 0)) : lerp(0.54, 0.42, wet) * (1 - S.soup * thin * (1 - swing)) * (1 + BITE * air.k)) * air.grip;      // in deep soup the lugs find less to hold on to: that is what stops her, on whichever line she tries it. Rocked, they bite afresh with every swing
      const mu = (lerp(muMud, g.on ? 1.02 : rung ? 1.3 : muFirm, share) * (1 - (E ? E.bald : 0.24) * W.clog * (g.fixed ? 0.4 : 1))) * (1 - 0.12 * clamp(W.wade, 0, 1)) * (1 - 0.13 * share * clamp(Nn / rest - 1, -0.6, 1.4)) * (w.high && ny < 0.6 ? 0.12 + 0.88 * smooth(0.22, 0.6, ny) : 1);      // up an upright wall no tyre climbs: it slides along it. And a tyre with twice the load grips less than twice as well: that is what makes the more heavily loaded end run wide first
      // a sand ladder: the lugs hook into its rungs, and best of all over its edge. Her weight presses that end down into the mud
      if (g.on || rung) { w.press(g.on || rung.m, rung ? rung.a : g.a, Nf, dt); if (g.on && g.over > 0.01) w.deform(g.s, g.d, Math.min(g.over, 0.6 * dt), 0, 0.22); }
      W.clog = E ? E.fill(W, inMud, vf, dt) : clamp(W.clog + dt * ((inMud > 0.03 ? 0.25 : 0.02) * (0.3 + wet) * Math.min(1, Math.abs(W.om) * 0.4) * (1 - W.clog) - (0.05 * Math.max(0, Math.abs(W.om) - 16) + 0.5 * W.wade * Math.min(1, Math.abs(W.om) * 0.2) + (g.soft < 0.03 ? 0.04 : 0)) * W.clog), 0, 1);
      // the carcass: a spring between rim and tread that winds up, then lets go
      const K = (26 * Nn * (1 - 0.3 * clamp(Nn / rest - 1, -0.8, 1.2)) + 20000) * (E ? E.give : 1), relax = Math.exp(-dt * Math.abs(W.om * Re) / 0.32);
      W.ux = (W.ux + slipV * dt) * relax; W.uy = (W.uy + vl * dt) * (air.run > 1 ? Math.exp(-dt * Math.abs(W.om * Re) / (0.32 * air.run)) : relax);
      const wall = air.wall, slide = Math.hypot(slipV, vl), sd = (E ? side * E.side : side) * air.side * (air.k ? 1 - 0.34 * fold(W, air.k, W.uy, Nn / rest, vf, dt, vl, Nf / rest) : 1), lim = mu * Nn * (1 - (E ? (E.even ? lerp(E.spun, 0.16, share) : E.spun) : 0.16) * smooth(0.4, 3.5, slide)) + 40;      // even: river sand. Once the wheels have dug down to firm ground, racing them costs no more than anywhere else
      const m = Math.hypot(W.ux, W.uy * wall / sd) * K; if (m > lim) { W.ux *= lim / m; W.uy *= lim / m; }      // wall: with little air in it a tyre gives way sideways, and she wallows
      W.slip = m >= lim * 0.98 ? slide : 0;
      let Fx = -K * W.ux - (lip ? 2500 : 600) * clamp(slipV, -0.4, 0.4), Fy = -K * wall * W.uy - 900 * clamp(vl, -0.4, 0.4);
      const mm = Math.hypot(Fx, Fy / sd); if (mm > lim) { Fx *= lim / mm; Fy *= lim / mm; }
      W.Fx = Fx + wood; W.lean += (clamp(-W.uy, -0.035 - 0.03 * air.k, 0.035 + 0.03 * air.k) - W.lean) * ease;
      // pushing a bow wave of mud, plus the tyre's own rolling drag. Soup has to be thrown aside, and that takes the speed out of her: half its density times the front of the tyre in it times speed squared
      const push = E ? E.drag(W, inMud, Nn, vf, free, this.let || 0) + air.rub * Nn : 6000 * inMud * (1 + 3 * inMud) * lerp(1, 0.8, wet) * free + (0.02 + knead(air.k, W, vf) + air.rub) * Nn + 300 * thin * inMud * vf * vf, dragF = -push * Math.tanh(vf / 0.22), dragL = -9000 * inMud * (E ? E.plough : 1) * Math.tanh(vl / 0.3);
      const Wx = fx * (Fx + dragF) + lx * (Fy + dragL) + nx * Nn, Wy = fy * (Fx + dragF) + ly * (Fy + dragL) + ny * Nn, Wz = fz * (Fx + dragF) + lz * (Fy + dragL) + nz * Nn;
      W.F[0] = Wx; W.F[1] = Wy; W.F[2] = Wz; g.bed?.bears(W.F, g);
      // Along the axle's own freedom (body up) the force goes to the axle; the rest reaches the body through the links.
      const U = Wx * up[0] + Wy * up[1] + Wz * up[2]; Fax[W.ax][0] += U;
      if (lip) { const [n0, , n2] = this.toBody([nx * Nn, ny * Nn, nz * Nn], TB), [f0, f1, f2] = this.toBody([Wx - nx * Nn, Wy - ny * Nn, Wz - nz * Nn], TB), h = this.toBody([-nx * Re, -ny * Re, -nz * Re], TB), b0 = n0 + f0, b2 = n2 + f2, yc = y0 + a.y + S.link[W.ax]; Fax[W.ax][1] += sx * U + (S.link[W.ax] - h[1]) * f0 + S.link[W.ax] * n0; F[0] += R[0] * b0 + R[2] * b2; F[1] += R[3] * b0 + R[5] * b2; F[2] += R[6] * b0 + R[8] * b2; T[0] += cy * b2 + h[1] * f2 - h[2] * f1; T[1] += a.z * b0 - cx * b2; T[2] += -yc * b0; } else {      // on an edge the push goes through the hub, and the tread pulls where it touches
      const b = this.toBody(W.F, TB); b[1] = 0; const ry = top ? top.y - c[1] : -S.R + Math.min(pen, 0.1);
      Fax[W.ax][1] += sx * U + (S.link[W.ax] - ry) * b[0];                      // tilts the axle: weight on one side, side force at the tread, and the link that holds against it
      F[0] += R[0] * b[0] + R[2] * b[2]; F[1] += R[3] * b[0] + R[5] * b[2]; F[2] += R[6] * b[0] + R[8] * b[2];
      const yc = y0 + a.y + S.link[W.ax];                                        // where the links hand the side force to the body
      T[0] += (cy + ry) * b[2]; T[1] += a.z * b[0] - cx * b[2]; T[2] += -yc * b[0]; }
      // ----- what this does to the trail -----
      if (g.deck === 0 && !g.fixed) {
        const roll = Math.abs(vf) * dt / 0.3, press = inMud * 0.30 * Math.min(1, roll), dig = Math.min(0.004, Math.min(W.slip, 6) * dt * 0.0028 * smooth(0, 0.12, soft + 0.03 * wet) * clamp(Nn / 6000, 0.2, 1.4) * (E ? E.dig : 1));
        W.acP = (W.acP || 0) + press; W.acD = (W.acD || 0) + dig;
        if (W.acP + W.acD > 0.0025) { w.deform(g.s, g.d, W.acP, W.acD, 0.19); if (E && E.id === 'sand' && W.acD > 0.0008) { const q = Math.sign(W.om) * (0.62 + 0.45 * ((this.p[0] * 7.3 + W.om) % 1 + 1) % 1); w.heap(g.s - fwd[0] * q, g.d + fwd[2] * q, 0.75 * W.acD); } W.acP = W.acD = 0; }
      }
      crawl = Math.max(crawl, W.slip);
    }
    if (this.track) [onGround, crawl] = this.track.stand(dt, F, T, addW, up, fwd, left, onLogs, press, rocks); if (w.rolls) for (const b of w.rolls) b.roll(dt);      // logs that lie loose: what the tyres have just done to them (rough.js)
    this.airT = onGround ? 0 : this.airT + dt;

    if (rocks.length) strike(this, rocks, up, Fax, addW, dt);
    // ----- the diff housings plough when the ruts are deeper than the wheels are tall: then she rests on them, and the wheels turn with little weight on them -----
    for (const a of axles) for (const [ox, oy] of [[a.i ? -0.05 : -0.22, -0.185], [a.i ? 0.35 : 0.3, -0.1]]) {
      const r = [ox, y0 + a.y + ox * a.a + oy, a.z], pw = this.point(r), o = w.ground(pw[0], pw[2], pw[1], GT), pen = o.h - pw[1];
      if (pen > 0 && (o.deck === 0 || o.log)) {
        const mud = Math.min(pen, o.soft), hard = pen - mud, f = 26000 * mud * free + 160000 * hard, v = this.velAt(r), n = Math.max(0, f - 3500 * v[1]);
        const vp = Math.hypot(v[0], v[2]) + 1e-6, fr = (0.42 * n + 7000 * mud * free) * Math.tanh(vp / 0.12);
        if (vp > 0.05) { a.plough = (a.plough || 0) + Math.min(pen, 0.2) * vp * dt * 0.9; if (a.plough > 0.004) { w.deform(o.s, o.d, a.plough, a.plough * 0.5, 0.42); a.plough = 0; } }
        Fax[a.i][0] += n * up[1]; addW([-v[0] / vp * fr, 0, -v[2] / vp * fr], r); this.scrape = Math.max(this.scrape, hard > 0 ? 0.6 : 0.2);
        if (hard > 0.02 && vp > 1.8) this.hurt((vp - 1.8) * dt * 1.6);
      }
    }
    // ----- with a wheel dropped between the logs of the bridge, whatever runs across the truck comes to lie on them. Only on a log that is under her: tipped over, she would hang from it by her frame like a coat from a hook -----
    if (onLogs && up[1] > 0.4) for (const [x0, x1, y, z, rad, k] of this.S.beams) {
      const a = this.axle[k], r = [(x0 + x1) / 2, a ? y0 + a.y + y : y - S.cg, a ? a.z : z], m = this.point(r), q = w.locate(m[0], m[2], LQ), t = w.at(q.s, 0), x = r[0], b = onLogs, tx = b.turn ? t.tz : t.tx, tz = b.turn ? -t.tx : t.tz, off = b.turn ? b.s - q.s : q.d, cs = left[0] * tz - left[2] * tx;
      for (const c of b.logs) {
        r[0] = clamp(x + (c - off) / cs, x0, x1); if (a) r[1] = y0 + a.y + r[0] * a.a + y; const pw = this.point(r), l = w.logs(pw[0], pw[2], pw[1], pw[1], rad, LOGS).find((o) => o.c === c); if (!l || l.nx * up[0] + l.ny * up[1] + l.nz * up[2] < 0.1) continue;
        const v = this.velAt(r); if (!a) { press(l, r, v, 150000, 5200); continue; }
        const u = a.vy + r[0] * a.va; for (let n = 0; n < 3; n++) v[n] += up[n] * u; const n = press(l, r, v, 180000, 5000, 0) * l.ny; Fax[k][0] += n; Fax[k][1] += r[0] * n;      // the springs feel an axle being held up
      }
    }
    // ----- chassis, bumpers, bodywork, roof -----
    const yW = w.waterY(this.p[0], this.p[2]);
    for (const h of this.hull) {
      h.hit = Math.max(0, h.hit - dt); const pw = this.point(h.r), o = w.ground(pw[0], pw[2], pw[1], GT); o.pen = (o.h - pw[1]) * (w.high ? Math.min(1, 1.6 * o.ny) : 1);      // high: in the Andes there are walls. How deep she is in one is measured across it, not downwards, or it would throw her into the air
     
      if (o.pen > 0) {
        const pen = o.pen, v = this.velAt(h.r), mud = Math.min(pen, o.soft || 0), hard = pen - mud, vn = v[0] * o.nx + v[1] * o.ny + v[2] * o.nz;
        const n = clamp(38000 * mud + 150000 * hard - 5200 * vn, 0, 90000), tx = v[0] - vn * o.nx, ty = v[1] - vn * o.ny, tz = v[2] - vn * o.nz, vt = Math.hypot(tx, ty, tz) + 1e-6, fr = -(h.k === 1 ? 0.4 : 0.55) * n * Math.tanh(vt / 0.12) / vt;
        addW([o.nx * n + tx * fr, o.ny * n + ty * fr, o.nz * n + tz * fr], h.r); this.scrape = Math.max(this.scrape, clamp(n * vt / 9000, 0, 1));
        if (vn < -0.35 && !h.hit) { this.bump(h.k === 1 ? 'belly' : 'body', -vn / 3, h.r); if (h.k === 2) this.mark(h.r, (-vn - 0.5) * 0.2 * (1 - clamp((o.soft || 0) * 5, 0, 0.6)), 0, 0, [o.nx, o.ny, o.nz]); if (h.k === 2 && R[4] < 0.8 && vn < -0.5) this.lie(); } h.hit = 0.25; if (h.k === 2) this.rub(h, vt * n * dt * (o.deck ? 1 : 0.4), this.lies.length && R[4] < 0.8 ? this.lies[TICK % this.lies.length] : h.r);
        if (vn < -1.1) { this.hurt((-vn - 1.1) * (h.k === 1 ? 1.2 : 3.2) * dt * 22); this.knock = Math.max(this.knock, Math.min(1, -vn / 4)); }
        if (h.k === 2 && h.r[1] > 0.5) this.hurt(dt * 1.2);
      }
      // trees and posts: the ends of the front bumper, and the roof. While she stands upright the outline below sees to the rest
      if (h.k === 1 ? h.r[2] > S.boxes[0][4] - 0.35 : h.r[1] > 0.5 || R[4] < 0.6) for (const t of w.near2 || w.trunks) {
        if (t.solid || t.rock || (R[4] > 0.6 && this.fells(t))) continue;             // solid: stands for a parked truck, see meet()
        const dx = pw[0] - t.x, dz = pw[2] - t.z, D = Math.hypot(dx, dz), e = t.r + 0.06 - D;
        if (e > 0 && D > 1e-3) {
          const v = this.velAt(h.r), ax = dx / D, az = dz / D, vn = v[0] * ax + v[2] * az, n = clamp(90000 * e - 5000 * vn, 0, 70000), vs = v[0] * -az + v[2] * ax, fr = -0.35 * n * Math.tanh(vs / 0.2);
          addW([ax * n - az * fr, 0, az * n + ax * fr], h.r); if (vn < -0.25 && !h.hit) { this.bump('tree', -vn / 2.5, h.r); this.mark(waist(h.r), (-vn - 0.3) * (h.k === 1 ? 0.14 : 0.22), 0, 1, [ax, 0, az]); } h.hit = 0.25; this.rub(h, Math.abs(vs) * n * dt, waist(h.r), 1); if (vn < -0.8) { this.hurt((-vn - 0.8) * 60 * dt); this.knock = Math.max(this.knock, Math.min(1, -vn / 3)); }
        }
      }
    }
    // the outline of the bodywork at waist height, all the way round
    if (R[4] > 0.6) for (const t of w.near2 || w.trunks) {
      if (t.solid || t.rock || Math.abs(t.x - this.p[0]) > 4 + Math.max(0, t.r - 1) || Math.abs(t.z - this.p[2]) > 4 + Math.max(0, t.r - 1)) continue;      // a baobab is thicker than she is wide: her nose was half a metre inside it before she felt it
      const m = this.toBody([t.x - this.p[0], 0, t.z - this.p[2]]), k = (0.05 - m[1]) / R[4], x = m[0] + R[3] * k, z = m[2] + R[5] * k, [W, , , back, front] = S.boxes[0], a = W - 0.10, b = back + 0.13, c = front - 0.21;
      const r = [clamp(x, -a, a), 0.05, clamp(z, b, c)], v = this.velAt(r); let nx = r[0] - x, nz = r[2] - z, D = Math.hypot(nx, nz), e = t.r + 0.06 - D; if (e <= 0) continue;
      if (D < 1e-3) {                                                        // so deep that its middle is inside the outline: out again the way it came in, however deep it got. That is the side it must have crossed last, going as she does
        const o = [a - x, a + x, c - z, z - b]; if (!(t.side >= 0 && t.last > TICK - 8)) { const u = this.toBody(v), q = [u[0], -u[0], u[2], -u[2]].map((s, i) => o[i] / Math.max(0.05, s)); t.side = q.indexOf(Math.min(...q)); }
        const i = t.side; nx = i > 1 ? 0 : i ? 1 : -1; nz = i < 2 ? 0 : i > 2 ? 1 : -1; e = t.r + 0.06 + o[i];
      } else t.side = -1;
      let ax = R[0] * nx + R[2] * nz, az = R[6] * nx + R[8] * nz; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
      const vn = v[0] * ax + v[2] * az, vs = v[0] * -az + v[2] * ax, hit = t.last > TICK - 60, most = this.fells(t) ? SNAP(t.r) : 0, part = most ? Math.min(1, 0.3 + most / 4e5) : 1; t.last = TICK;
      // however deep it is in her, one step never sends her off faster than a slow walk (rolled back on to her wheels right on top of a tree she would be thrown a hundred metres). heft: how much of her weight is behind that place
      const q = this.toBody([ax, 0, az]), M = S.mass + 2 * S.axleMass, heft = 1 / (1 / M + (r[1] * q[2] - r[2] * q[1]) ** 2 / S.I[1] + (r[2] * q[0] - r[0] * q[2]) ** 2 / S.I[2] + (r[0] * q[1] - r[1] * q[0]) ** 2 / S.Iroll), held = most > 0 && !!w.keeps?.(t), n = Math.min((stand(S, e, vn, most) + (held && e > LEAN ? stand(S, e - LEAN, vn) : 0)) * smooth(0.5, 0.7, R[4]), Math.max(0, 0.6 - vn) * heft / dt);      // held: somebody is at work out there, so it leans, but does not go over
      if (most) { t.lean = [-ax, -az, Math.min(e, LEAN)]; w.leant.add(t); if (e > LEAN && !held) { w.fell(t, -ax, -az, -vn); this.bump('crack', 0.35 + most / 6e5, r); } }
      // bark holds in every direction: up and down as well, or with the tracks pushing she would walk up the trunk
      const sl = Math.hypot(vs, v[1]) + 1e-6, fr = -Math.min(0.5 * n * Math.tanh(sl / 0.2), 0.8 * sl / dt / (1 / M + (r[0] * r[0] + r[2] * r[2]) / S.I[1])) / sl; addW([ax * n - az * vs * fr, v[1] * fr, az * n + ax * vs * fr], r); if (vn < -0.25 && !hit) { this.bump('tree', -vn / 2.5, r); this.mark(r, (-vn - 0.3) * 0.22 * part, 0, 1, [ax, 0, az]); } this.rub(t, Math.abs(vs) * n * dt, r, 1); if (vn < -0.8) { this.hurt((-vn - 0.8) * (most ? 30 : 210) * dt * part); this.knock = Math.max(this.knock, Math.min(1, -vn / 3)); }
    }
    // ----- water: lift, drag, and the current -----
    this.depth = Math.max(0, yW - (this.p[1] - S.cg));
    if (yW > this.p[1] - S.cg - 1.2) {
      const fl = w.at(ROUTE_RIVER).yaw, fw = w.flowAt(this.p[0], this.p[2]), cur = [-Math.cos(fl) * fw, 0, Math.sin(fl) * fw], k = smooth(DEEP[0], DEEP[1], Raft.depth(this, yW)), o = 1 - k; let under = 0;      // k: how much of what holds for deep water (afloat.js) holds here, o: how much of the ford. In every ford o is 1
      const [fx, zA, zB, fy] = S.float; for (const [x, z] of [[fx, zA], [-fx, zA], [fx, 0], [-fx, 0], [fx, zB], [-fx, zB]]) {
        const r = [x, fy - S.cg, z], pw = this.point(r), sub = clamp(yW - pw[1], 0, 1.35); if (sub <= 0) continue; under += sub / 6;
        const v = this.velAt(r), rx = v[0] - cur[0], rz = v[2] - cur[2], fb = 1000 * G * sub * 1.15 * lerp(S.boat[0], S.boat[1], this.wetIn), q = 330 * S.catch * sub * Math.hypot(rx, rz), sl = rx * R[0] + rz * R[6], qs = 620 * S.catch * sub * Math.abs(sl);       // her side catches three times as much of the current as her nose: wheels, sills and doors against a bonnet
        addW([(-rx * q - R[0] * sl * qs) * o, (fb - v[1] * 900 * sub) * o, (-rz * q - R[6] * sl * qs) * o], r);
      }
      this.bow(dt, yW, cur, addW, o); if (k > 0) this.raft ||= new Raft(this); this.raft?.step(dt, k, yW, this.stream(cur), addW);
      this.wetIn = clamp(this.wetIn + dt * (under > 0.35 ? 0.03 * under : -0.02), 0, 1);
      if (this.mud > 0.12) this.mud = Math.max(0.12, this.mud - dt * 0.05 * under); this.fresh = Math.min(1, this.fresh + dt * under);       // the river washes it off, and leaves the rest wet
      if (!S.dry && this.point(this.S.snorkel)[1] < yW) { if (!this.stalled) { this.hurt(25); this.hits.push(['hiss', 0.8, 0, 0, S.prow[3]]); } this.stalled = true; }        // the snorkel went under
    } else { this.wetIn = Math.max(0, this.wetIn - dt * 0.03); this.wash = 0; this.under = false; this.swamp = Math.max(0, this.swamp - dt * 0.14); this.raft?.step(dt, 0, -1e9, null, addW); }

    if (onLogs && this.barred(onLogs.bars, up, grasp, dt, addW)) hung = true;
    this.hung = hung ? this.hung + dt : Math.max(0, this.hung - dt); if (hung && this.hung > 0.8) {      // and she tips off it, away from the bridge
      const b = onLogs, q = w.locate(this.p[0], this.p[2], LQ), t = w.at(q.s, 0), ax = b.turn ? t.tz : t.tx, az = b.turn ? -t.tx : t.tz, x = this.p[0] - b.x, z = this.p[2] - b.z, e = Math.sign(x * az - z * ax) || 1, f = e * S.mass * 1.6 * smooth(0.8, 2, this.hung); F[0] += az * f; F[2] -= ax * f; }
    if (this.others) for (const o of this.others) if (Math.hypot(o.p[0] - this.p[0], o.p[2] - this.p[2]) < 5.6 && !this.passes(o, dt)) this.meet(o, addW, dt);
    this.winchStep(dt, addW); if (this.man) this.balance(dt, addW);
    if (this.extra) for (const e of this.extra) { addW(e.f, e.r); } this.extra = null;       // what another truck does to it, by cable or by contact

    // ----- air -----
    const sp = Math.hypot(this.v[0], this.v[1], this.v[2]); for (let i = 0; i < 3; i++) F[i] -= S.air * sp * this.v[i];

    // Only the secret ones have this: a hand that turns the nose along the way she flies and keeps her level, so that she comes down on her wheels. Nothing real does it (ASSUMED for the fun of it)
    if (S.fly && this.airT > 0.04 && up[1] > 0.2) { const k = S.fly * (this.leap && !this.leap.meant ? 0.35 : 1), flat = Math.hypot(this.v[0], this.v[2]), go = this.v[0] * fwd[0] + this.v[2] * fwd[2]; T[0] -= k * S.I[1] * (go > 2 ? 16 * (clamp(Math.atan2(this.v[1], flat), -0.30, 0.16) - Math.asin(clamp(fwd[1], -1, 1))) : 0) + k * S.I[1] * 6 * om[0]; T[2] -= k * S.Iroll * (12 * Math.atan2(left[1], up[1]) + 5 * om[2]); }      // a third of it where nobody has built a jump (leaps.js)

    // ----- driveline -----
    this.driveline(dt);

    // ----- move the axles -----
    const Ia = S.Iaxle, [hi, lo] = S.limit;
    for (const a of axles) {
      a.vy += Fax[a.i][0] / S.axleMass * dt; a.va += Fax[a.i][1] / Ia * dt; a.vy = clamp(a.vy, -9, 9); a.va = clamp(a.va, -14, 14);
      a.y += a.vy * dt; a.a += a.va * dt;
      if (a.y > hi) { a.y = hi; a.vy = Math.min(0, a.vy); } if (a.y < lo) { a.y = lo; a.vy = Math.max(0, a.vy); } a.a = clamp(a.a, -0.42, 0.42);
    }
    // ----- move the body (side forces carry the axles' weight too) -----
    const M = S.mass, av = [F[0] / (M + 2 * S.axleMass), F[1] / M, F[2] / (M + 2 * S.axleMass)];
    // gravity along a slope also pulls on the axles, which the links hand to the body
    const gs = 2 * S.axleMass * G / (M + 2 * S.axleMass); for (let i = 0; i < 3; i++) av[i] += gs * (up[i] * up[1] - (i === 1 ? 1 : 0));
    this.accUp = clamp(av[0] * up[0] + av[1] * up[1] + av[2] * up[2], -60, 60); this.gForce = lerp(this.gForce, Math.hypot(av[0], av[1], av[2]) / G, 0.1);
    for (let i = 0; i < 3; i++) this.v[i] += av[i] * dt;
    const Ix = S.I[1], Iy = S.I[2], Iz = S.Iroll;
    om[0] += (T[0] - (Iz - Iy) * om[1] * om[2]) / Ix * dt; om[1] += (T[1] - (Ix - Iz) * om[2] * om[0]) / Iy * dt; om[2] += (T[2] - (Iy - Ix) * om[0] * om[1]) / Iz * dt;
    for (let i = 0; i < 3; i++) { om[i] *= 1 - 0.05 * dt; om[i] = clamp(om[i], -9, 9); this.p[i] += this.v[i] * dt; }
    const [qx, qy, qz, qw] = this.q, h = dt / 2, ox = om[0], oy = om[1], oz = om[2];      // q' = q * (omega/2) with omega in the body
    const n = [qx + h * (qw * ox + qy * oz - qz * oy), qy + h * (qw * oy + qz * ox - qx * oz), qz + h * (qw * oz + qx * oy - qy * ox), qw - h * (qx * ox + qy * oy + qz * oz)], l = 1 / Math.hypot(...n);
    this.q = n.map((c) => c * l); this.rot();
    if (this.others && this.awake === undefined) for (const o of this.others) if (o.awake > 0) {        // a parked truck that has been shoved slides on its locked wheels until it lies still again
      o.step(dt); o.awake = Math.hypot(...o.v) + Math.hypot(...o.om) > 0.05 ? 0.6 : o.awake - dt; if (o.awake <= 0) { o.awake = 0; o.still = true; o.v.fill(0); o.om.fill(0); }
    }
    this.wheelSlip = crawl; const inMud = this.wheel.reduce((s, W) => { const k = W.g.earth ? W.g.earth.dirt : 1; return s + W.sink * k + (W.slip > 1 ? 0.03 : 0) * k; }, 0) * (this.track ? 3 : 1); this.cake = ((this.wheel[0].cake || 0) + (this.wheel[1].cake || 0)) / 2; this.mud = clamp(this.mud + dt * 0.03 * inMud * Math.min(1, sp + crawl * 0.3), 0, 1); if (w.items.length) this.caked = Math.min(1, this.caked + dt * (this.wheel.some((W) => W.g.on) ? 0.4 : 0.03));      // tracks carry it up. caked: the mud on her sand ladders, which lie in it and get driven over
    this.fresh = clamp(this.fresh + dt * (0.35 * Math.min(1, sp + crawl * 0.3) * Math.max(0, Math.min(1, inMud * 2.2 - 0.1) - this.fresh) - this.fresh / lerp(75, 400, smooth(0.45, 0.8, wet))), 0, 1);      // new mud is dark and wet; it dries, slowly in the rain
  }
  /** Whether that one stands so far off, seen from above, that no corner of one can be in the other: 0.4 m and more between their outlines, more still if one leans another way than the other. Then nobody has to look at fifty corners 240 times a second. It leaves behind what meet() would have. */
  passes(o, dt) {
    const reach = (S) => (S.flat ||= S.hull.reduce(([w, b, f], h) => [Math.max(w, Math.abs(h[0])), Math.min(b, h[2]), Math.max(f, h[2])], [0, 0, 0])), out = (a, b) => { const A = reach(a.S), B = reach(b.S), P = a.R, Q = b.R, dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], z = dx * P[2] + dz * P[8], x = dx * P[0] + dz * P[6], c = Math.abs(Q[2] * P[2] + Q[8] * P[8]), s = Math.abs(Q[2] * P[0] + Q[8] * P[6]), L = Math.max(-B[1], B[2]), rx = B[0] * c + L * s + gap, rz = L * c + B[0] * s + gap; return Math.abs(x) > A[0] + rx || z > A[2] + rz || z < A[1] - rz; }, U = this.R, V = o.R, gap = 0.4 + 2.4 * Math.hypot(U[1] - V[1], U[7] - V[7]) + 0.5 * Math.abs(o.p[1] - this.p[1]);
    if (U[4] < 0.85 || V[4] < 0.85 || !(out(this, o) || out(o, this))) return false; const was = this.touch?.get(o); if (was) { was[0].fill(-1); was[1].fill(-1); } this.metT -= dt; return true;
  }
  /** This truck and another one touching: the corners of each in the body of the other. Both are pushed apart. One that is parked (still) wakes up when it is pushed hard enough, so that nobody gets wedged between trucks that cannot move. */
  meet(o, addW, dt) {
    const came = (this.touch ||= new Map()).get(o) || this.touch.set(o, [[], []]).get(o);           // for every corner the side it came in by: kept for each other truck, as two can be close at once
    for (const [a, b, face] of [[this, o, came[0]], [o, this, came[1]]]) {
      const mid = b.toBody([a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]]), way = [mid[0] > -0.2, mid[0] < 0.2, mid[1] > 0.5, mid[1] < -0.5, mid[2] > -0.3, mid[2] < 0.3];      // it can only leave towards the side it stands on, never right through
      for (let c = 0; c < a.hull.length; c++) {
        const h = a.hull[c], pw = a.point(h.r), m = b.toBody([pw[0] - b.p[0], pw[1] - b.p[1], pw[2] - b.p[2]]), q = inside(b.S, m); if (!q) { face[c] = -1; continue; }
        const v = a.velAt(h.r); if (!b.still) { const u = b.velAt(m); for (let k = 0; k < 3; k++) v[k] -= u[k]; }
        if (!(face[c] >= 0) || q[face[c]] === 9 || !way[face[c]]) {                                 // out the way it came in, however deep it got: the side it must have crossed last, going as it does
          const u = b.toBody(v); let t = 1e9; for (let i = 0; i < 6; i++) { const e = q[i] / Math.max(0.05, (i & 1 ? 1 : -1) * u[i >> 1]); if (way[i] && q[i] !== 9 && e < t) { t = e; face[c] = i; } }
        }
        // the corners of a truck are round: two of them slide off each other. With square ones a bumper hooks in behind the other's, and the trucks drag each other along
        const f = face[c], RND = 0.22, x = f < 2 ? f : mid[0] > 0 ? 0 : 1, z = f > 3 ? f : mid[2] > 0 ? 4 : 5; let deep = q[f]; const n = [0, 0, 0], out = (i, l) => { const s = i & 1 ? -l : l; for (let k = 0; k < 3; k++) n[k] += s * b.R[3 * k + (i >> 1)]; };
        if (f >> 1 !== 1 && q[x] < RND && q[z] < RND) { const e = RND - q[x], g = RND - q[z], l = Math.hypot(e, g); if (l >= RND) continue; deep = RND - l; out(x, e / l); out(z, g / l); face[c] = e > g ? x : z; } else out(f, 1);
        const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], N = clamp(320000 * deep - 14000 * vn, 0, 200000), t = [0, 1, 2].map((k) => v[k] - vn * n[k]), vt = Math.hypot(...t) + 1e-6, fr = 0.25 * N * Math.tanh(vt / 0.12) / vt; if (N > 2500 && o.still && o.awake === 0) { o.awake = 0.6; o.still = false; }
        const F = [0, 1, 2].map((k) => (n[k] * N - t[k] * fr) * (a === this ? 1 : -1)), mine = a === this ? h.r : m; addW(F, mine); if (o.lorry) { const q = (o.blow ||= [0, 0]); q[0] -= F[0] * dt; q[1] -= F[2] * dt; } if (!o.still) (o.extra = o.extra || []).push({ f: F.map((x) => -x), r: a === this ? m : h.r });
        this.scrape = Math.max(this.scrape, clamp(N * vt / 9000, 0, 1)); if (vn < -0.3 && !(this.metT > 0)) { this.bump('body', -vn / 3, mine); this.metT = 0.25; const q = (-vn - 0.3) * 0.2; const w = n.map((x) => (a === this ? x : -x)); this.mark(mine, q, 0, 0, w); o.mark(a === this ? m : h.r, q, 0, 0, w.map((x) => -x)); } if (N * vt > 400) { h.rub = (h.rub || 0) + N * vt * dt; if (h.rub > 500) { this.mark(mine, 0, h.rub / 5000); o.mark(a === this ? m : h.r, 0, h.rub / 5000); h.rub = 0; } } if (vn < -0.8) { this.hurt((-vn - 0.8) * 60 * dt * (o.lorry ? 0.56 : 1)); this.knock = Math.max(this.knock, Math.min(1, -vn / 3)); }      // lorry: a truck of the convoy (caravan.js) gives only by a hand's width, so the blow lasts longer; it may cost no more than one into a real truck
      }
    }
    this.metT -= dt;
  }
  /** Whether that tree gives before her: she has to be a tank, and it has to be thin. */
  fells(t) { return !!this.S.fells && t.r < 0.25 && !!t.tree; }
  /** Notes a knock for the sound: what hit, how hard 0..1, where on the truck. */
  bump(kind, a, r) { if (this.hits.length < 12) this.hits.push([kind, clamp(a, 0, 1), r[0], r[1], r[2]]); }
  /** The bow wave. It stands as high as the speed through the water lets it (v²/2g, half of it lost to the sides). At a walking pace it stays in front of her; faster, it comes over the bonnet. There the fan throws it over the engine:
   * she coughs, and with enough of it (swamp = 1) she drowns, whatever the snorkel does. It drains in some seconds, but not while the bonnet itself is under water (under). Hitting water hard also bends things. ASSUMED: how much is too much; tuned so that 15 km/h is safe and 30 is not. */
  bow(dt, yW, cur, addW, o = 1) {
    const S = this.S, R = this.R, [n0, n1, b0, b1] = S.prow, n = [0, n0 - S.cg, S.bend(n1)], b = [0, b0 - S.cg, S.bend(b1)], v = this.velAt(n), sp = Math.max(0, (v[0] - cur[0]) * R[2] + v[1] * R[5] + (v[2] - cur[2]) * R[8]), dip = clamp((yW - this.point(n)[1]) / 0.3, 0, 1);
    const over = clamp(yW + dip * 0.026 * sp * sp - this.point(b)[1], 0, 1.2); this.wash = dip * sp > 0.5 ? over : 0; this.under = dip > 0 && yW > this.point(b)[1];
    if (over > 0 && dip > 0) {
      if (!S.dry) this.swamp = Math.min(1, this.swamp + dt * over * 1.9 * S.seal * lerp(0.22, 1, o)); addW([0, -9000 * over * o, 0], b);      // dry: her engine deck is sealed, and she wades through whatever there is. The real ones even swam, with a screen put up all round (ASSUMED without one)
      if (sp > 5) this.hurt((sp - 5) * over * dt * 9);
      if (this.swamp >= 1 && !this.stalled) { this.stalled = true; this.hits.push(['hiss', 0.8, 0, 0, S.prow[3]]); }
    } else this.swamp = Math.max(0, this.swamp - dt * 0.14);
  }
  /** The current at her nose and at her tail, where she is in deep water: in the middle of a river it is faster than along the banks, and that turns her. On the lake wind and waves carry her along. */
  stream(cur) { const { w, p, R } = this, drift = w.water?.drift?.(p[0], p[2]); if (drift) return [drift, drift]; const f0 = w.flowAt(p[0], p[2]) || 1; return [1.6, -1.6].map((z) => { const f = w.flowAt(p[0] + R[2] * z, p[2] + R[8] * z) / f0; return [cur[0] * f, 0, cur[2] * f]; }); }
  /** Rubbing along something: work, collected until it shows. */
  rub(h, work, r = h.r, tall = 0) { h.rub = (h.rub || 0) + work; if (h.rub > 500) { this.mark(r, 0, h.rub / 5000, tall); h.rub = 0; } }
  /** A mark on the bodywork at r: dent, how hard it was hit; rub, how much scraped along; tall, whether it was a trunk, which leaves an upright one; way: which way she was pushed there (in the world). The model draws it (dents.js). */
  mark(r, dent, rub, tall = 0, way = [0, 0, 0]) { if (Math.max(0, dent) + rub > 0.015 && this.marks.length < 48) this.marks.push([r[0], r[1], r[2], clamp(dent, 0, 0.9), clamp(rub, 0, 1), tall, ...this.toBody(way)]); }
  /** The edge of her roof that is on top when she lies on her side: there a cable has to take hold to pull her back on to her wheels. */
  high() { return [this.R[3] < 0 ? -0.72 : 0.72, 1.80 - this.S.cg, -0.1]; }
  /** Whether a pull from x, z can do that: she lies on her side with her wheels that way, give or take 40 degrees. With her roof that way or end on she would only slide, or roll on over her roof. */
  eased(x, z) { const R = this.R, a = -R[1], b = -R[7], c = x - this.p[0], d = z - this.p[2]; return Math.abs(R[4]) < 0.7 && (a * c + b * d) / (Math.hypot(a, b) * Math.hypot(c, d) || 1) > 0.77; }
  /** The bare trunks of a bridge against her body, which is made of the same boxes that another truck feels. Her corners alone will not do: a trunk went in between them, through the panels, and then held her. For a round bar and a box, whatever way they lie, one of three directions square to the bar is the shortest way out. True if one of them holds her from above while she lies on her side or her roof. */
  barred(bars, up, grasp, dt, addW) {
    let held = false; this.barT -= dt; for (const { a, u, L, r } of bars) {
      const A = this.toBody([a[0] - this.p[0], a[1] - this.p[1], a[2] - this.p[2]]), U = this.toBody(u); for (let k = 0; k < this.S.boxes.length; k++) { if (k === 2) continue;      // not the axles: tyres and frame feel the trunks for themselves
        const [x, y0, y1, z0, z1] = this.S.boxes[k], H = [x, (y1 - y0) / 2, (z1 - z0) / 2], C = [0, (y0 + y1) / 2, (z0 + z1) / 2]; let t0 = 0, t1 = L;
        for (let i = 0; i < 3 && t0 < t1; i++) { const d = C[i] - A[i], e = H[i] + r; if (Math.abs(U[i]) < 1e-5) { if (Math.abs(d) > e) t1 = -1; } else { const p = (d - e) / U[i], q = (d + e) / U[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } } if (t0 >= t1) continue;
        let pen = 1e9, N = null; for (const n of [[0, U[2], -U[1]], [-U[2], 0, U[0]], [U[1], -U[0], 0]]) { const l = Math.hypot(...n); if (l < 0.05) continue; const s = ((C[0] - A[0]) * n[0] + (C[1] - A[1]) * n[1] + (C[2] - A[2]) * n[2]) / l, e = (Math.abs(n[0]) * H[0] + Math.abs(n[1]) * H[1] + Math.abs(n[2]) * H[2]) / l + r - Math.abs(s); if (e < pen) { pen = e; const f = (s < 0 ? -1 : 1) / l; N = [n[0] * f, n[1] * f, n[2] * f]; } }
        if (!N || pen <= 0 || (N[1] > 0.6 && up[1] > 0.4)) continue; const nw = this.toWorld(N);      // a trunk under her while she stands upright: then the frame rests on it, see above
        for (const q of [0.15, 0.85]) {
          const t = t0 + (t1 - t0) * q, P = [0, 1, 2].map((i) => A[i] + U[i] * t + N[i] * r), v = this.velAt(P), vn = v[0] * nw[0] + v[1] * nw[1] + v[2] * nw[2], n = clamp(170000 * Math.min(pen, 0.3) - 4200 * vn, 0, 60000), h = this.point(P)[1] > this.p[1] + 0.2 && up[1] < 0.6; if (h && n > 0) held = true;
          const s = [0, 1, 2].map((i) => v[i] - vn * nw[i]), vt = Math.hypot(...s) + 1e-6, f = -0.3 * (h ? grasp : 1) * n * Math.tanh(vt / 0.12) / vt; addW([0, 1, 2].map((i) => nw[i] * n + s[i] * f), P); this.scrape = Math.max(this.scrape, clamp(n * vt / 9000, 0, 1));
          if (vn < -0.5 && !(this.barT > 0)) { this.barT = 0.25; this.bump('body', Math.min(1, -vn / 3), P); this.mark(P, (-vn - 0.4) * 0.16, 0, 0, nw); } if (vn < -1.1) this.hurt((-vn - 1.1) * dt * 30);
        }
      }
    } return held;
  }
  /** She comes down on her side or her roof: everything along her that touches the ground is pressed in, not just the corners that carry her. */
  lie() {
    if (this.t - this.lain < 0.1) return; this.lain = this.t; const o = {}, L = [];
    for (const r of this.skin) { const p = this.point(r); this.w.ground(p[0], p[2], p[1], o); if (o.h - p[1] < -0.12) continue; L.push(r); const v = this.velAt(r), vn = v[0] * o.nx + v[1] * o.ny + v[2] * o.nz; if (vn < -0.5) this.mark(r, (-vn - 0.4) * 0.19 * (1 - clamp((o.soft || 0) * 3, 0, 0.35)), 0.12 * Math.min(1, Math.hypot(v[0], v[2]) / 3), 0, [o.nx, o.ny, o.nz]); }
    if (L.length) this.lies = L;
  }
  hurt(x) { this.damage = clamp(this.damage + x * this.S.frail, 0, 100); }
  velAt(r) {
    const o = this.om; const b = [o[1] * r[2] - o[2] * r[1], o[2] * r[0] - o[0] * r[2], o[0] * r[1] - o[1] * r[0]], v = this.toWorld(b);
    v[0] += this.v[0]; v[1] += this.v[1]; v[2] += this.v[2]; return v;
  }

  driveline(dt) {
    if (this.track) return this.track.drive(dt); const S = this.S, I = this.input, W = this.wheel; this.engine(dt);
    if (this.shiftT > 0) { this.shiftT -= dt; if (this.shiftT <= 0) this.gear = this.wantGear; }
    const ratio = this.ratio();
    // each wheel with the ground pulling on it, before the engine has its say
    const A = [], B = 1 / S.Iwheel;
    for (const w of W) A.push(w.om + dt * B * (w.contact ? -w.Fx * S.R : -0.4 * w.om));
    let front = (A[0] + A[1]) / 2, rear = (A[2] + A[3]) / 2;
    // clutch: slips below idle speed rather than stall, unless the engine is lugged right down
    let Tc = 0; const wE = this.rpm * Math.PI / 30, IE = S.Iengine;
    if (ratio && !this.stalled) {
      const kin = ratio * (front + rear) / 2, thin = this.w.high && !S.motor, [slow, more, rest] = thin ? SLIP : S.revs.launch, low = Math.abs(this.gear) <= 2;      // thin: high up in the Andes nothing comes from below 1,800 rpm, and he lets the clutch bite above that
      // walk: on the crawl throttle the clutch bites the lower, the less the lever asks for, as in the tank (tracks.js), and the springs in its plate give. Held stiff, engine and truck rocked against each other through the tyres, three times a second, and the governor kept them going: at a walking pace of 3 km/h she lurched between 0.5 and 5.5
      const walk = I.lever > 0 && I.throttle <= 0.03, bite = walk ? Math.max(62, (S.revs.idle + I.lever * S.revs.span - 0.9 * (S.revs.band || 250) * (1 + I.lever)) * Math.PI / 30) : 0, launch = walk ? (low ? bite : Math.min(bite, rest)) : low ? slow + more * clamp((I.throttle - 0.1) / 0.9, 0, 1) * (this.low && !thin ? 0.35 : 1) : rest;
      const cap = S.clutch * (1 - I.clutch) * (I.brake > 0.25 && I.throttle < 0.05 && kin < S.revs.free ? 0 : 1), k = walk ? 10 : 38, lock = clamp(k * (wE + dt * this.eng.torque / IE - kin) / (1 + k * dt * (1 / IE + ratio * ratio * S.eff * B / 4)), -cap, cap);
      // pulling away, the driver slips the clutch: the engine sits at the launch speed and all its torque goes through. But a clutch that slips never drives the wheels faster than the engine turns (lock): kin is what the ground leaves them before the engine has its say, and by that alone she shot off at 1,900 rpm of the wheels with the engine at 700, until the clutch took hold and stopped her with a jolt
      Tc = kin < launch ? Math.min(clamp(this.eng.torque + 4 * (wE - launch), 0, cap), Math.max(0, lock)) : lock;
    }
    let e = wE + dt * (this.eng.torque - Tc) / IE;
    if (this.engineOn && !this.stalled && e < 38) { this.stalled = true; this.eng.torque = 0; }
    this.rpm = clamp(e * 30 / Math.PI, 0, S.revs.top); if (this.stalled || !this.engineOn) this.rpm *= Math.exp(-dt * 3);
    this.tq = Tc;                                                          // N m through the clutch, for the sound
    const Tw = Tc * ratio * (Tc * ratio * (front + rear) >= 0 ? S.eff : 1 / S.eff) / 4;
    for (let i = 0; i < 4; i++) A[i] += dt * B * Tw;
    // The centre diff shares the torque equally, so without its lock the wheel with the least grip decides for all four. The lock is a dog clutch between the two output shafts: the lever (lock) only
    // moves it in once both turn at nearly the same speed, never against a spinning wheel. (What they really turn at counts as well: standing on a slope, the ground pulls harder on one axle than on the other, and front and rear are never alike here.) It comes out (dog) once the shafts are no longer wound up against each other: roll straight, or back up a little.
    front = (A[0] + A[1]) / 2; rear = (A[2] + A[3]) / 2; if (this.lock && (Math.abs(front - rear) < 0.9 || Math.abs(W[0].om + W[1].om - W[2].om - W[3].om) < 0.6)) this.dog = true; else if (!this.lock && Math.abs(this.wind) < 260) this.dog = false;
    if (this.dog) { const t = clamp((front - rear) / 2, -6000 * dt * B, 6000 * dt * B); A[0] -= t; A[1] -= t; A[2] += t; A[3] += t; this.wind += (t / dt / B - this.wind) * Math.min(1, dt * 12); } else this.wind = 0;      // wind: N m that the lock carries for each wheel
    for (let i = 0; i < 4; i += 2) { const d = clamp((A[i] - A[i + 1]) / 2, -S.slip * dt * B, S.slip * dt * B); A[i] -= d; A[i + 1] += d; }     // friction in the axle diffs
    // The hand brake is a drum on the rear output shaft of the transfer box: it holds the rear wheels between them, and the front ones only through the diff lock
    if (I.hand) { const n = this.dog ? 0 : 2, h = (n ? 3000 : 1500) * dt * B, m = n ? (A[2] + A[3]) / 2 : (A[0] + A[1] + A[2] + A[3]) / 4, c = clamp(m, -h, h); for (let i = n; i < 4; i++) A[i] -= c; }
    // brakes
    for (let i = 0; i < 4; i++) {
      const tb = (S.brake * I.brake * (i < 2 ? 0.62 : 0.38) * 2 * (1 - 0.45 * clamp(W[i].wade, 0, 1)) + (I.hold ? 1500 : 0) + (this.raft?.holds() || 0)) * dt * B;
      A[i] = Math.abs(A[i]) <= tb ? 0 : A[i] - Math.sign(A[i]) * tb;
      W[i].om = clamp(A[i], -140, 140); W[i].rot += W[i].om * dt;
    }
  }

  // ---------- winch ----------
  /** Hook the cable to something: {x, y, z} or {truck, r}. parts = 2 through a snatch block: twice the pull, half the speed. */
  hook(target, parts = 1) { this.winch.free = 0; this.lineSet = { target, parts }; const L = this.lineLen(); this.winch.out = L * parts + 0.15; return L * parts <= this.S.winch.max; }
  unhook() { this.lineSet = null; this.winch.tension = 0; }
  /** A place measured on the 110, y from the ground at rest, where it is on this truck: nose and tail move with their ends, the rest with the front doors. */
  on(x, y, z) { return this.point([x, y - this.S.cg, Math.abs(z) > 1.5 ? this.S.bend(z) : z + this.S.fore]); }
  /** A man who hangs out over her side: his weight is there, not in his seat. When he rocks her he swings out and in, and she feels it at either end, where his arms and legs turn him round.
   * man: { e: 1 her left, -1 her right, on: how much of him she carries already, out: 0 close in .. 1 as far out as he can, rock: 0 or 1 } */
  balance(dt, addW) {
    const m = this.man, { S, R } = this, [x, , y, z] = S.perch, k = 1 - Math.exp(-dt * 3), on = m.on ?? 1; m.lean = (m.lean ?? 0.3) + (m.out - (m.lean ?? 0.3)) * k; m.swing = (m.swing || 0) + (m.rock - (m.swing || 0)) * k; m.t = (m.t || 0) + dt * SWAY; m.s = ROCK * m.swing * Math.sin(m.t);
    const a = m.e * on * MAN * SWAY ** 2 * m.s, g = on * MAN * G; addW([R[0] * a, R[3] * a - g, R[6] * a], [m.e * (x + 0.10 + 0.19 * m.lean + m.s), y - S.cg, z + S.fore]); addW([0, g, 0], [-0.40, 1.05 - S.cg, 0.1]);
  }
  /** Where the four sand ladders go, the way she means to drive: one before each wheel, or two in a row before each belt. */
  beds() {
    const l = Math.hypot(this.R[2], this.R[8]), fx = this.R[2] / l, fz = this.R[8] / l, k = this.gear < 0 ? -1 : 1;
    return this.wheel.map((W, i) => { const c = this.track ? this.wheel[(k > 0 ? 0 : 2) + (i & 1)].c : W.c, a = (0.95 + (this.track ? 1.42 * (i >> 1) : 0)) * k; return this.w.lay({ x: c[0] + fx * a, z: c[2] + fz * a, fx, fz, k, side: W.side }, this.track ? [] : this.wheel, this.S.R); });
  }
  fairlead() { return this.point(this.S.lead); }
  anchor() { const t = this.lineSet.target; return t.truck ? t.truck.point(t.r) : [t.x, t.y, t.z]; }
  lineLen() { if (this.lineSet.own) return run(this).L; const a = this.fairlead(), b = this.anchor(); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  winchStep(dt, addW) {
    if (this.lineSet?.own) return heave(this, dt, addW);                      // out to a block and back to herself, when she lies on her side: right.js
    const W = this.winch, S = this.S.winch; W.motor = 0; W.heat = Math.max(0, W.heat - dt * 0.012);
    if (!this.lineSet) { W.tension = 0; return; }
    const n = this.lineSet.parts, L = this.lineLen(); let soft = 0; if (W.free) { const was = W.out; W.out = Math.min(S.max, Math.max(was, L * n)); soft = drag(S.max - W.out, (W.out - was) / dt); }      // the drum runs free (drum.js)
    const stretch = L * n - W.out; let f = stretch > 0 ? Math.min(stretch * 26000 / n * 2, 62000) : 0;            // pull in one part of the cable
    if (W.power > 0 && W.heat < 1) {
      const load = clamp(f / S.pull, 0, 1); if (f < S.pull) { W.out = Math.max(1.2 * n, W.out - dt * lerp(S.speed, S.load, Math.sqrt(load)) * (1 + FEED * (this.claw || 0)) * (W.haste || 1)); W.motor = 1; W.heat += dt * (0.004 + 0.05 * load * load); }
    } else if (W.power < 0) { W.out = Math.min(S.max, W.out + dt * 0.5); W.motor = -1; }
    if (f > S.pull * 1.25) { W.out += dt * 0.6; }                                 // the drum brake slips before the cable parts
    const a = this.fairlead(), b = this.anchor(), l = Math.max(L, 0.01), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], r = this.S.lead, v = this.velAt(r);
    if (f > 0) { const c = -(v[0] * d[0] + v[1] * d[1] + v[2] * d[2]); f = Math.max(0, f + 2200 * clamp(c, -1.5, 1.5)); }
    W.tension = lerp(W.tension, Math.max(f, soft / n), 0.15); if (soft > 0) addW([d[0] * soft, 0, d[2] * soft], MIDDLE);      // at her middle, and not at her nose: it is to hold her, not to throw her round
    if (f > 0) {
      const F = f * n; addW([d[0] * F, d[1] * F, d[2] * F], r);
      const t = this.lineSet.target; if (t.hold && F > t.hold) { const c = dt * Math.min(0.9, 0.12 + 0.9 * (F / t.hold - 1)); t.x -= d[0] * c; t.z -= d[2] * c; t.give = (t.give || 0) + c; }      // a ground anchor holds so much and no more: then it ploughs through the ground
      if (t.truck) (t.truck.extra = t.truck.extra || []).push({ f: [-d[0] * F, -d[1] * F, -d[2] * F], r: t.r });
    }
  }
}

const ROUTE_RIVER = ROUTE.river, TB = v3(), RB = v3(), GT = {}, RUNG = {}, LIP = {}, LQ = {}, LOGS = [], TOUCH = [], FEW = [], FAST = [0, 0, 0], MIDDLE = [0, 0, 0], RIM = 0.09;
/** Where a tyre and a log touch. The tyre: a disc round the hub c that turns about ax, R high, its edge rounded by RIM. The distance from a place on the log's middle line to the disc first falls and then rises again along the log: halving finds the nearest one.
 * Returns how deep it is, n: away from the log, t: the way the tread would run over it there, y: how high that is. */
function touch(B, c, ax, R) {
  const { a, u, L, r } = B, w0 = a[0] - c[0], w1 = a[1] - c[1], w2 = a[2] - c[2], t0 = -(w0 * u[0] + w1 * u[1] + w2 * u[2]), far = R + r; if (t0 < -far || t0 > L + far) return null; { const e0 = w0 + u[0] * t0, e1 = w1 + u[1] * t0, e2 = w2 + u[2] * t0; if (e0 * e0 + e1 * e1 + e2 * e2 > far * far) return null; }
  const Rc = R - RIM; let d0 = 0, d1 = 0, d2 = 0; const at = (t) => { const p0 = w0 + u[0] * t, p1 = w1 + u[1] * t, p2 = w2 + u[2] * t, h = p0 * ax[0] + p1 * ax[1] + p2 * ax[2], q0 = p0 - ax[0] * h, q1 = p1 - ax[1] * h, q2 = p2 - ax[2] * h, l = Math.hypot(q0, q1, q2), k = l > Rc ? Rc / l : 1; d0 = p0 - q0 * k; d1 = p1 - q1 * k; d2 = p2 - q2 * k; return d0 * u[0] + d1 * u[1] + d2 * u[2]; };
  let lo = clamp(t0 - 0.7, 0, L), hi = clamp(t0 + 0.7, 0, L), t = lo; if (at(lo) < 0) { t = hi; if (at(hi) > 0) { for (let i = 0; i < 13; i++) { t = (lo + hi) / 2; if (at(t) < 0) lo = t; else hi = t; } at(t); } }
  const D = Math.hypot(d0, d1, d2), pen = r + RIM - D; if (pen <= 0 || D < 1e-4) return null; const nx = -d0 / D, ny = -d1 / D, nz = -d2 / D; let q0 = ax[1] * nz - ax[2] * ny, q1 = ax[2] * nx - ax[0] * nz, q2 = ax[0] * ny - ax[1] * nx; const l = Math.hypot(q0, q1, q2) || 1; q0 /= l; q1 /= l; q2 /= l;
  return { B, pen: Math.min(pen, 0.16), nx, ny, nz, t: [q0, q1, q2], y: c[1] - ny * R };
}

