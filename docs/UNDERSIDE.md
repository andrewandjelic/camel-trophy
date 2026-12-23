# Defender 110 (200Tdi, left-hand drive): the underside in numbers

All lengths in metres. Goes with `chassis110.json`, which holds the outlines of the chassis as lists of points.
Line numbers are for `src/` on the branch `next`, evening of 22 December 2026. Those files are still changing: if a line has moved, search for the words behind it. Nothing has been built from this sheet yet.

## 1. Axes

- **Model:** X to the truck's left, Y up from the ground, Z forward. X 0 is the middle of the truck, Z 0 its centre of gravity, Y 0 the ground with the truck at rest.
- **Trace, and the numbers typed in `body.js`:** y to the left, h up from the front hub, a back from the front axle.
- **X = y, Y = 0.435 + h, Z = 1.360 - a.** Backwards: y = X, h = Y - 0.435, a = 1.360 - Z. This is `at()` in `body.js`, line 5.
- `spot()` in line 7 gives the same point with Y - 0.95, because the truck's moving group (`this.body`) has its origin at the centre of gravity. A new file can import `spot` (`at` is not exported) and build with `new Kit(spot)`.
- Front axle Z +1.360, rear axle Z -1.434, tyre radius 0.405. The steering wheel is at X +0.40, so the driver sits on the + side.
- **Mind the 0.030.** The hub in the trace (h 0) is at Y 0.435, but the physics holds the axle centres at Y 0.405 at rest, 0.477 at full bump, 0.257 at full droop. Parts on the chassis follow the formula. Parts on an axle are given below as dX, dY, dZ from the axle's centre, as `ax()` in `defender.js` draws them. Links between the two have to be aimed again in every frame.
- **Example, run through the game's own `SPEC`:** the left rear spring seat is y 0.4975, h 0.290, a 2.776 in the trace. X = 0.4975, Y = 0.435 + 0.290 = 0.725, Z = 1.360 - 2.776 = -1.416: 0.018 in front of the rear axle and 0.320 above its centre. `spot()` gives (0.4975, -0.225, -1.416).

## 2. Parts

How sure. Letters joined by + agree with each other:

- **D** traced from the chassis drawing M77 2127, ±0.01 (where the front axle sits on it: ±0.015).
- **P** measured in a photo of a real truck or chassis with a solved camera, ±0.01.
- **H** read off the handbook's front and side views of a left-hand-drive 110, ±0.01, but heights in the side view ±0.03.
- **U** read off the view from below in the army manual for the 110, scaled to the wheelbase, ±0.015, no heights. That truck is right-hand drive with the older 2.5 diesel: its steering and Panhard rod are mirrored here.
- **M** a published size. **E** an estimate, good enough to start with, not to trust.

| Part | Numbers | How sure | Not known |
|---|---|---|---|
| **Chassis**: X, Y, Z in the model | | | |
| Rails | `rails` in `chassis110.json`: `top_a_h`, `bottom_a_h` and `y`. Closed boxes of 2 mm steel, X ±0.318 to ±0.396, Z +1.926 to -2.272. Top edge Y 0.720 over the front axle, 0.577 in the middle, 0.727 over the rear axle, 0.566 in the dip behind it. Underside at the same places Y 0.616, 0.375 (lowest, Z +0.12), 0.581, 0.441 | D+P, H | - |
| Brackets and holes on the chassis | In `chassis110.json`: `side_a_h` with `holes_side_a_h_radius`, `plan_a_y` with `holes_plan_a_y_radius`, and `plan_right_half_a_y`, to be mirrored. Not in the tables: plates for the front body mounts at X ±0.40, Z +1.72, up to Y 0.764; small boxes on the rails' inner top edge at X ±0.30, Z +0.34 to +0.28, top Y 0.625 to 0.645, likely for the rubber mounts of gearbox and transfer box | D; the rest P | what some of them are for |
| Boxes under the rail ends | As wide as the rail, front face Z +1.97, running out into the rail at Z +1.66, Y 0.53 to 0.56. Hole for the tow ring at Z +1.86 | D+P | - |
| Front cross member | Z +1.832 to +1.715, X ±0.318, Y 0.620 to 0.680. Two towers on it, narrower at the top, at X ±0.24, Z +1.79, up to Y 0.732 | D, heights P | - |
| Gearbox cross member, bolted in | Z +0.665 to +0.550, between end plates on the rails: Z +0.700 to +0.516, Y 0.358 to 0.582, bolts at Z +0.675 and +0.547, Y 0.560 and 0.381. Flat pad 0.32 wide in the middle. It sits on a flange under each rail's inner face, Z +0.687 to +0.520, Y 0.351 to 0.394 | D+P, U | height of the beam; an underside at Y 0.355 is only assumed |
| Arched cross member | Z -0.173 to -0.240, lower lips to -0.288, X ±0.318, about 0.05 deep. Top Y 0.620 on the right (X -0.318 to -0.08), 0.580 on the left (X +0.06 to +0.318); the rear propshaft passes under the high part. Two uprights, X -0.245 to -0.155 and +0.125 to +0.215, Z -0.205 to -0.255, up to Y 0.695 | D+P, U | - |
| A-frame cross member | Z -0.861 to -1.017, rear flange to -1.054, over both rails (X ±0.396), end tabs to X ±0.435. Top Y 0.709 in front, 0.725 behind; front face down to Y 0.585; side gussets down the rails to Y 0.51 to 0.54. Hole 0.025 wide at X 0, Y 0.648, four bolts at X ±0.038, Y 0.620 and 0.680. Upright ribs on the front face at X ±0.17, ±0.22, ±0.28, ±0.33. Bracket on that face, likely for the exhaust, with its tip at X +0.124, Y 0.545, Z -0.798 | D+P, U | - |
| Axle cross member | Z -1.506 to -1.623, X ±0.318, Y 0.590 to 0.730. Oval hole 0.04 wide at X +0.018, Y 0.669 | D+P | - |
| Rear cross member | Z -2.272 to -2.352, X ±0.770, Y 0.550 to 0.692, only 0.058 deep at the ends; the lower edge turns up at X ±0.489. Five tabs on top, 0.055 wide, at X 0, ±0.283, ±0.605, up to Y 0.745. In its back two ovals 0.095 x 0.087 at X ±0.229, Y 0.630, and jacking holes 0.040 across at X ±0.4825, Y 0.595 | D+P, U | - |
| Bulkhead outriggers | From the rail (Z +0.882 to +0.704) to X ±0.770 (Z +0.802 to +0.724). Top Y 0.622, underside Y 0.516 near the rail, 0.570 at the tip | D+P | - |
| Door pillar outriggers | Z -0.316 to -0.417, X ±0.396 to ±0.754, Y 0.398 to 0.577 at the rail, 0.527 to 0.559 at the tip. No outrigger further back, only brackets out to X ±0.430 at Z -0.703 to -0.790 and -0.834 to -0.945 | D+P | - |
| Radius arm brackets | Outside the rails, to X ±0.491. Front plate at Z +0.53, Y 0.391 to 0.578, side running back and in to the rail at Z +0.37. Two braces forward to the bulkhead outrigger, in `plan_right_half_a_y` | D+P | - |
| Spring seats on the chassis | Front X ±0.485, Z +1.353, top Y 0.774, hole 0.112 wide. Rear X ±0.4975, Z -1.416, top Y 0.725, hole 0.128 wide, reaching out to X ±0.60, with a gusset forward to the rail at Z -1.21. (The physics has all springs at X ±0.49) | D+M | - |
| Bump stops | Front pad under the rail, Z +1.413 to +1.289, Y 0.600 to 0.613. Rear bolts at Z -1.353 and -1.507, Y 0.570. Tapered rubbers | D | size of the rubbers |
| Engine mount plates | From the rail's inner edge, X ±0.318, Y 0.705, down to X ±0.25, Y 0.610. Right Z +1.25 to +1.18, left Z +1.23 to +1.14 | P | - |
| **Front axle**: centre at rest X 0, Y 0.405, Z +1.360; dX, dY, dZ from there | | | |
| Casing | Tube 0.072 to 0.088 thick. Flanges at dX ±0.547 to ±0.577, 0.137 across. Swivel balls of radius 0.069 at dX ±0.657 | H, U | - |
| Differential | Right of the middle: dX -0.19 (H), -0.175 (U); physics -0.22. Round housing, radius 0.142, lowest point 0.131 below the centre. Pan of radius 0.116, domed forward to dZ +0.11, with three curved ribs; the oil plug on it reaches +0.15. Pinion nose points back at dX -0.17, propshaft joint at dZ -0.290 | H+U | - |
| Half shafts, both axles | Inside the casing, cannot be seen; one joint inside each front swivel ball | M | lengths: searched for, not found |
| Brakes | Front discs with four-piston callipers. Rear drums, at most 0.281 across inside; discs came only on the last trucks of 1993 | M | where the callipers sit; the year rests on forums and parts lists |
| Radius arms | Straight fore and aft at X ±0.435. Rear bush in a chassis bracket at X ±0.438, Y 0.428, Z +0.525. Forked front end reaches dZ +0.135; its bolts are 0.085 in front of and 0.08 behind the centre. Forged I-section, level with the axle centre, 0.058 deep at Z +0.98, 0.030 at Z +0.61, 0.04 wide. Behind, a threaded end goes through the bracket between two rubbers, nut at the back | D+M, H, U | thickness of web and flanges |
| Panhard rod | **Chassis end on the LEFT**, the steering box side: U bracket at X +0.521, bolt at Y 0.447. **Axle end on the RIGHT**, outside the differential: dX -0.375, dZ +0.144. Rod 0.030 thick, in front of the axle and behind the drag link, bent twice to clear the pan; its left half lies at Y 0.46 | sides: photo+M. Numbers: H, U | Z of the chassis bracket, height of the axle end |
| Steering box | Inside the LEFT rail, on four bolts through it at Z +1.586 and +1.477, Y 0.690 and 0.623. Shaft leaves it to the rear, cover with four bolts on top, a tie bar to the Panhard rod's chassis arm | P; shape M | its size |
| Drop arm | Under the box, pointing forward. Ball at X +0.372, Y 0.40 to 0.42, Z about +1.69 (E) | H | its length |
| Drag link | In FRONT of the axle, 0.024 (H) to 0.032 (U) thick. From the right wheel's arm (dX -0.557, dY +0.022, dZ +0.21) to the drop arm's ball. It falls to dY -0.022 at X +0.29, then bends up to the ball | H, U | - |
| Steering damper | 0.048 thick, from a bracket under the right rail (X -0.30, Y 0.53) to a clamp on the drag link (dX +0.323, dY +0.02) | H | Z |
| Track rod | BEHIND the axle: dZ -0.167, from dX -0.60 to +0.60, 0.028 to 0.030 thick | U+photo | height |
| **Rear axle (Salisbury type)**: centre at rest X 0, Y 0.405, Z -1.434 | | | |
| Casing | Tube 0.087 to 0.096 thick | U | - |
| Differential | Right of the middle: dX -0.13, housing from dX +0.067 to -0.33; physics -0.05. Cover with ten bolts reaches back to dZ -0.12. Pinion nose points forward at dX -0.17, propshaft joint at dZ +0.357. Lowest point 0.17 to 0.185 below the centre (E) | U | heights |
| Lower links | Straight fore and aft at X ±0.44, tube 0.038 to 0.040 thick. Front rubber, a round flange 0.083 across with three bolts, at Z -0.67 to -0.71, Y 0.428, behind a chassis plate (Z -0.644 to -0.681, down to Y 0.345, out to X ±0.522). Rear eye under the axle, dZ +0.01, dY about -0.07 (E) | D+M, H, U | - |
| A-frame | Two I-section arms from bushes on the A-frame cross member, X ±0.28 to ±0.295, Z -0.84 to -0.93, Y 0.54 to 0.57 (E), to one ball joint above the axle: X 0, dZ +0.07 to +0.12, dY +0.17 (E), pin pointing down | U, M | both heights |
| **Springs and shock absorbers**, lengths at rest | | | |
| Front coils | Z +1.353. From 0.092 above the axle centre up to Y 0.747, 0.250 long. 0.152 outside, 9 turns, wire 0.0152 (E) | M, top D | - |
| Rear coils | Z -1.416. From 0.05 above the axle centre (E) up to Y 0.720, 0.265 long. 0.178 outside (M), wire 0.017, 8 turns (E) | E, top D | the real length: the published 0.330 does not fit between these seats and may be for another model |
| Front shock absorbers | Inside the coils. Turret on the spring seat from Y 0.774 to 1.009, 0.174 wide at the foot, 0.151 near the top, four studs on a circle of 0.132. Closed 0.330, open 0.550 | M, H | - |
| Rear shock absorbers | **Both in FRONT of the axle.** Lower end at dX ±0.61, dZ +0.03, next to the brake. They lean in and forward to about X ±0.45, Z -1.16 (E). 0.055 to 0.06 thick, closed 0.348, open 0.5575 | U+M | heights. With 0.45 between the ends, the top is 0.35 above the bottom |
| **Drive line**: X, Y, Z in the model at rest | | | |
| Front propshaft | Flange X -0.13, Z +0.392 on the transfer box to flange X -0.17, Z +1.128 on the axle. 0.045 to 0.05 thick, sliding joint Z +0.87 to +0.98. Y 0.54 falling to about 0.39 (E) | U | length: 0.736 here, a shaft maker says 0.685. Heights |
| Rear propshaft | Flange X -0.13, Z -0.085 to flange X -0.17, Z -1.128. 0.045 to 0.06 thick, sliding joint Z -0.25 to -0.30. Y 0.54 falling to about 0.37 (E) | U+M: 1.043 here, a shaft maker says 1.045 | heights |
| Transfer box (LT230) | X +0.165 to -0.245, Z +0.20 to +0.02. Both outputs at X -0.13. Underside at Y 0.42 (E) | U; a second source agrees on the outputs | heights |
| Transmission brake | Drum 0.254 across on the rear output, X -0.128, Z 0 to -0.115 | U, M | - |
| Gearbox (LT77) | X +0.135 to -0.025, Z +0.54 to +0.29, tail to +0.19. Underside at Y 0.56 (E). Bell housing X +0.215 to -0.13, Z +0.77 to +0.69 | U | heights |
| **Engine, exhaust, tank**: X, Y, Z in the model | | | |
| Sump | For the 200Tdi only a guess from a model of the related 300Tdi: flange 0.264 wide, middle at X +0.055 (from U), Y 0.62; pan 0.215 wide; shallow part down to Y 0.57; deep well Z +1.18 to +0.94, down to Y 0.45. The army diesel's sump: X +0.20 to -0.09, Z +1.25 to +0.79 | E; U | the 200Tdi's own sump |
| Exhaust, front half | On the LEFT. Pipe about 0.05 thick: X +0.24 for Z +1.10 to +0.26, then X +0.19 for Z +0.06 to -0.32; it passes above the gearbox cross member. Silencer 1: X +0.255 to -0.047, Z -0.33 to -0.70. Pipe at X +0.125. Silencer 2: X +0.225 to +0.035, Z -0.83 to -1.10 | U; side: photos too | heights; the 200Tdi's own silencers (a photo shows an oval one just ahead of the axle) |
| Exhaust, rear half | X +0.137 to Z -1.37, up over the axle, then (X, Z): (0.19, -1.48) (0.26, -1.54) (0.36, -1.59) (0.43, -1.64) (0.47, -1.74). Silencer 3: 0.11 thick, X 0.485 to 0.515, Z -1.81 to -2.08. Then (0.51, -2.14) (0.64, -2.21) (0.73, -2.27), end (0.77, -2.34). On a real truck the tail pipe is elsewhere: X 0.65 to 0.70, Y 0.54 to 0.55, 0.068 thick | U; real truck P | heights |
| Fuel tank | Between the rails: X ±0.29, rim to ±0.305, Z -1.64 to -2.24, front left corner cut off from (0.30, -1.75) to (0.19, -1.63). Filler pipe to the RIGHT at Z -2.07, 0.08 thick, out to X -0.80. Sediment bowl outside the left rail at X +0.43, Z -2.12 | U | heights, guard |
| **Body and small parts**: X, Y, Z in the model | | | |
| Floor, tunnel, ribs | Not measured | - | everything |
| Mud flaps | Front Z +0.76, lower edge Y 0.18. Rear Z -2.15, Y 0.17 to 0.59 | H | width and X |
| Tow hitch | Not measured again: the model has a tow pin (section 3). The army truck has a hook there, X 0, back to Z -2.54 | U | - |
| Brake pipes | Not measured. A photo shows one along the top of the rear axle, arching over the differential | photo | everything else |
| Axle breathers | Two thin hoses along the left rail at X +0.35, Z +1.26 to -0.89, one from the middle of the front axle, one from the rear axle at about X +0.24, Z -1.00 | U | heights |

## 3. What the model has today

`kit.js` only has the helpers (lines 24 to 67). Positions are X, Y, Z in the model, or dX, dY, dZ from the axle's centre.

| Where | There today | Wrong or missing |
|---|---|---|
| `body.js` 99, `[-0.55, 0.075]` | Rails X ±0.332 to ±0.408, top dead straight at Y 0.650, underside Y 0.510 in front, 0.353 in the middle, 0.535 at the back | No arches over the axles. The top is 0.07 too high in the middle and 0.07 too low over the axles. 0.013 too far out |
| the same line | Three outriggers a side at Z +0.64, -0.26, -0.94, X ±0.40 to ±0.80 | Should be two, tips at Z +0.76 and -0.37 |
| `body.js` 186, `[-0.42, 0.95` | Four equal cross members, 0.72 wide, at Y 0.575, Z +1.78, +0.41, -0.59, -1.09 | Only the first is in place. Should be five different ones, middles at Z +1.77, +0.61, -0.21, -0.94, -1.56 |
| `body.js` 161 to 163, `// tow pin` | Rear cross member; tow pin at X 0, Z -2.39, Y 0.56 to 0.71 | Fits the drawing within 0.02. Keep |
| the same line as the cross members | Gearbox 0.34 x 0.33 x 0.85 at (0, 0.600, +0.36), transfer box 0.30 x 0.30 x 0.40 at (-0.05, 0.555, -0.34) | Plain blocks, the transfer box 0.45 too far back |
| the same line | Tank 0.62 x 0.24 x 0.50 at (0, 0.635, -1.92) | Place is right, 0.10 too short, no cut corner, no filler pipe |
| the same line | Exhaust starts on the RIGHT at X -0.28 and crosses to the left at Z -0.44 to -0.94. Tail pipe X +0.787, Y 0.590 | The front half is on the propshaft's side. No silencers. Tail pipe: X agrees with the army view, a photo of a real truck has it 0.09 to 0.14 further in and 0.04 lower |
| `body.js` 187, `engine, sump` | Engine and sump are blocks, sump down to Y 0.495. Front propshaft Z +1.08 to -0.16, rear Z -0.52 to -1.16 | The front shaft ends 0.55 too far back, the rear one starts 0.44 too far back |
| `body.js` 188 to 191, `the floor, seen` | Flat floor X ±0.77: Y 0.780 from Z +0.66 to -0.94, Y 1.055 from there to Z -2.30. Bulkhead at Z +0.65 | No tunnel, no seat box, no ribs |
| `body.js` 62, `// sill`; 85, `'flare', 0.36` | Sill Y 0.564 to 0.632. Flaps: front 0.24 x 0.30 at X ±0.70, Z +0.82, down to Y 0.305; rear 0.36 x 0.42 at X ±0.68, Z -2.03, down to Y 0.185 | The sill agrees with a photo. The handbook has the flaps 0.06 and 0.12 further back and the front ones 0.13 lower |
| `body.js` 130, 131, `G1 =` | Steering guard 0.90 wide, boxes under the rail ends | Keep |
| `defender.js` 130, `ax = (front)` | Axle tubes radius 0.042. Balls: front radius 0.145 at dX -0.19, rear 0.165 at dX -0.17. Nose on each | The front is close. The rear housing is wider (dX +0.067 to -0.33) and has a cover |
| the same line | Track rod at dZ +0.17, drag link at dZ -0.15 | Swapped front to back |
| the same line | Front arms from dZ +0.05 to -0.78, rear links from dZ -0.05 to +0.79, radius 0.028 | They tilt with the axle and end in the air. Chassis ends: front dX ±0.438, dZ -0.835; rear dX ±0.44, dZ +0.74; both dY +0.02 at rest |
| `defender.js` 131, `spring = (`; 255, `this.springs` | One coil for all four wheels, radius 0.062, wire 0.017, a shock absorber inside each, up to Y 0.930 | 0.18 too high in front, 0.21 behind. The rear shock absorbers do not belong inside |
| `defender.js` 122, `0.15, 0.15` | A dark disc of radius 0.15 in each wheel | Stands in for the brakes: no callipers, no drums |
| not there at all | | Panhard rod, A-frame, steering box, drop arm, steering damper, turrets, chassis spring seats, bump stops, rear shock absorbers, silencers, transmission brake, brake pipes, breathers |

Where the physics (`vehicle.js`) disagrees, the physics wins:
- `HULL`, line 37: the chassis touches the ground at X ±0.36, Y 0.52, Z +0.55 and -0.30. The real rail's underside is at Y 0.395 and 0.379 there, so true rails will sink up to 0.14 into a hump before the truck feels it.
- `BEAMS`, line 45: the differentials touch from dX -0.32 to -0.12 in front and -0.15 to +0.05 behind, down to 0.185 below the axle centre. The real housings reach over both ranges, but the front one ends 0.131 below: a log will stop 0.05 under it. The axle tubes have radius 0.045.
- Room at full bump: 0.09 between front tube and rail arch, 0.06 at the back.
- Limit set for all of this: at most 45,000 triangles and 16 more draw calls per truck.

## 4. Open questions

The work stopped while it was looking for the missing heights in one small photo taken from below a 110. The solved camera missed known points by up to 15 pixels, several centimetres, so none of those heights are used here.

- Heights of sump, gearbox, transfer box, propshafts, silencers and tank. A sharp photo from below that shows both rails and both axles would settle most of them.
- Front propshaft: 0.736 between the flanges in the view from below, 0.685 from a shaft maker. For the rear one a second supplier says 1.075 closed, longer than the 1.043 and 1.045 used here.
- The front axle line on the chassis drawing: two lines 0.025 apart, so the whole chassis may sit up to 0.015 further forward or back.
- Steering box bolts: 0.109 x 0.067 apart in the photo, 0.073 x 0.047 in the drawing. The photo is used.
- Z of the Panhard rod's chassis bracket and of the steering damper, length of the drop arm, height of the track rod.
- A-frame: heights of its bushes and its ball joint. Rear coils: their real length on a 110.
- Rear shock absorbers: the upper pin is not on the chassis drawing. The rail bulges at Z -1.13 to -1.19 in the view from below, probably for it.
- The 200Tdi's own sump, silencers and tail pipe. The Z of the real tail pipe's end is not known, which is why its X is a range.
- Never looked for or never found: floor ribs, tunnel, battery side, brake pipes, callipers, tank guard, width of the mud flaps.
