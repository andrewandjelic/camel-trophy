# Sound voices for the Camel Trophy game: what every voice file must be

The game: a browser driving game (three.js, plain ES modules, no build step). You drive a loaded 1993 Land Rover Defender 110
200Tdi along one jungle track in Sabah, Borneo: dawn on a logging road, knee-deep clay ruts, a bog where you winch, a log bridge, a river
ford about 0.95 m deep, a tropical downpour from the river to a mud climb, dusk at camp. The player said: "I'd like better
sounding rain, mud, water, gearbox, etc". Today those are looped white noise through one filter each. That is what we are replacing.

One sound family = one file `src/voices/<name>.js`. You own that one file and no other.

```js
export default class Rain {
  constructor(sr, rnd) {}          // sample rate (48000 in the game; must also work at 44100), rnd() = uniform 0..1, repeatable
  hit(name, a, o) {}               // optional: something happened once. a = strength 0..1. o may hold {g, pan, ...}. Ignore names you do not know
  render(o, c, n, p) {}            // ADD n samples (n <= 128) to o[0], o[1] (left, right: open air) and c[0], c[1] (inside the cab)
}
```
It runs sample by sample inside an AudioWorklet and, unchanged, in Node for tests. So: plain JavaScript, no imports, no DOM, no Date/Math.random
(use rnd), no allocation inside render (preallocate pools and typed arrays in the constructor; constructor under 60 ms), no NaN ever, no denormals left
ringing (flush tiny states), silent and nearly free when there is nothing to hear. Budget: about 2 % of one core on this Mac in ordinary scenes and
6 % in its busiest one, as render.mjs reports it (other jobs run at the same time, so measure twice). Real-time synthesis, not baked loops: nothing may audibly repeat.

`p` is refreshed 60 times a second and jumps between refreshes, so smooth anything you use as a level or a frequency. Fields:

- ear: `cab` 1 = sitting inside, `foot` 1 = standing outside
- engine: `on` 0/1, `crank` 1 = starter motor turning, `rpm`, `load` -1..1, `throttle` 0..1, `boost` bar, `brake` 0..1
- driveline: `gear` -1..5 (0 = neutral, also for 0.55 s during every change), `low` 1 = low range, `lock` 1 = centre diff locked, `tq` torque through the
  clutch as a share of the engine's maximum (-1.5..1.5, negative = engine braking), `v` m/s along the truck (negative = backwards), `prop` propshaft rad/s
- `w` [4 wheels: front left, front right, rear left, rear right], each: `om` wheel rad/s (tyre radius 0.405 m), `vf` m/s over the ground, `slip` m/s the tread slides (0 = gripping),
  `N` newtons, `sink` m into the mud, `soft` m of soft mud here, `wade` 0..1.6 share of the wheel's height under water, `clog` 0..1 tread full of clay,
  `kind` 0 earth, 1 = round logs of the bridge, 2 = aluminium ladder or lashed poles, `air` 1 = off the ground, `comp` m of spring compression, `g` and `pan` (see below)
- `jolt` m/s2 up through the body, `scrape` 0..1 belly dragging, `depth` m of water at the truck, `pipe` m the tailpipe mouth is under water (negative = clear), `flow` m/s through it
- winch: `winch` -1 paying out, 0, 1 pulling; `pull` 0..1.3 share of stall load; `slack` 1 = no cable out
- places on the truck, each `{g, pan}`: `mid` (engine, gearbox), `nose` (winch), `tail` (exhaust), `rack` (roof)
- weather: `rain` 0..1 (1 = tropical downpour), `wet` 0..1, `day` 0..1 how much daytime insects sing, `gust` 0..1.5 wind, `hour` 6.6..18.4
- `river` `{g, pan}`: g = 1 at the water's edge, falling with distance

`g` is loudness by distance: 1 at 6.5 m (the usual chase camera), up to 2.5 close by. Multiply the amplitude of anything on the truck by it. `pan` -1 left .. 1 right (equal-power).
Sitting inside, the game puts the open-air bus through the cab wall (dull above 160 Hz) and adds the cab bus. Write what is heard outside to `o`, always. Write to `c` only sounds that start
inside or come straight through the bodywork (rain on the roof, gear whine through the floor, mud hitting the arches), and only when `p.cab` is 1.

## Levels (dBFS RMS at the ear, both channels), so the voices sit together
Engine idling outside -36, pulling hard -19; in the cab idle -30, pulling hard -17. Then: downpour (rain 1) outside -25, light rain (0.3) -36, on the cab roof at rain 1: -24.
River at the edge -26. Wading at 1.5 m/s with the wheels half under -25, splash peaks up to -8. Wheel spinning at 4 m/s in deep mud (one wheel, g 1) -26, squelch peaks -12; rolling through mud at 2 m/s -33 with
squelches peaking -18; firm wet dirt at 25 km/h -34. Gear whine in low second at 3000 rpm on load: outside -38, cab -27; gear lever and driveline clunks peak -16 in the cab, -24 outside. Winch at full load -26.
Belly or bump-stop thud of strength 1 peaks -8. Insects at their loudest -34, birds peak -26. Close thunder peaks -6. Footstep peaks -20.

## How to work
- Start from how the thing really makes its sound (sources, resonances, rates, sizes), from published work where it exists; look things up. Then make it with the least code that does it well.
- You cannot listen, so look and measure. In `tools/sound`, after making the scenes once with `node scenes.mjs`:
  `node render.mjs <name> <scene> [options]` plays a recorded drive through your voice (read the head of the file for options; scenes: road ruts bog bridge river climb still blank),
  `python3 measure.py out/x.wav` prints levels, spikiness, clicks and loops, `python3 spec.py out/x.wav out/x.png [from] [to]` draws a spectrogram: open it with the Read tool, zoomed in to 1-2 s as well as whole.
  Prefix your output files with your voice's name. Keep each command under a minute.
- Ask of every picture: would someone who knows this sound accept it? White noise with a volume knob is a failure. So are chimes: pure tones that ring too long or too evenly spaced.
- House style of the code: compact, few helpers, short plain-English comments that say what a part is and why a number has its value. Around 80-180 lines. No frameworks, no config objects, no unused options.
- Never touch anything outside your own file and `tools/sound/out/`. Do not download audio or any other file. Only the engine voice needs the recording as a WAV: `ffmpeg -i ../../assets/engine/drive.flac drive.wav`.
