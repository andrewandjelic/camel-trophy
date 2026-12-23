# Sabah '93

A driving game that runs in the browser: one day of the 1993 Camel Trophy in Borneo, in a Land Rover
of your choice: Defender 110, Defender 90 or Discovery. You get a winch, four sand ladders and a co-driver. The track is deep clay, and it keeps
every mark you leave in it.

![A muddy yellow Discovery in knee-deep red ruts, with rainforest on both sides](docs/ruts.jpg)

**Status: playable, three trucks, one route and a clearing to roam in, still being worked on.**
Play it in the browser: <https://andjel-games.itch.io/sabah-93>

## Play it

You need Python 3 and a recent browser. There is nothing to install or build.

```bash
git clone https://github.com/andrewandjelic/camel-trophy.git
cd camel-trophy
python3 tools/serve.py
```

Then open <http://localhost:8093>. On Windows, type `py` instead of `python3`, here and below. So far it has been
tested on an Apple M2 and on a Windows 10 PC, mostly in Chrome.

To get the whole game as one file that opens with a double-click, without a server or the internet:

```bash
python3 tools/pack.py "Sabah 93.html"
```

## The day

The route is 1.3 km long and climbs through rainforest to the foot of the Maliau escarpment. Every
section can be practised on its own from the menu.

| | |
|---|---|
| **1. The ruts** | The trucks ahead have cut the clay knee deep. Keep a wheel up on the ridges, or the axles hang up on the middle. |
| **2. The bog** | Forty metres of soup in a hollow. Sooner or later the cable goes to a tree. |
| **3. The log bridge** | Four round trunks over a five-metre gully, with gaps a wheel drops straight through. Carry poles and lash them across first. |
| **4. The side slope** | Six gates across a bank that wants to roll you. |
| **5. The river** | Walk it first if you want to know the depth. |
| **Team spirit** | The Dutch crew is on its side across the track. Pull them back on to their wheels. |
| **6. The escarpment** | Twenty-three degrees of wet clay with two steps in it. |

The last climb is meant to be hard. Take a run at it, then winch. When the wheels only dig, have the
sand ladders laid (`B`), pull yourself on to them (`T`), then move the cable to the next tree.

<p>
  <img src="docs/bog.jpg" width="49%" alt="The co-driver carrying a sand ladder past a Defender 110 that is stuck in the bog">
  <img src="docs/river.jpg" width="49%" alt="The Discovery wading a brown river in the rain, water up to its bonnet">
  <img src="docs/climb.jpg" width="49%" alt="The Defender 110 pulling itself up the escarpment on the winch cable, the co-driver walking back to his door">
  <img src="docs/jump.jpg" width="49%" alt="A Defender 90 in the air over the jump in the free-roam clearing">
</p>

## Controls

New to it? **Learn to drive**, on the start screen, teaches every key in the mud in about three minutes.
The keys also stay on screen while you drive; `Tab` hides them.

| Key | |
|---|---|
| `W` `S` `A` `D` | Drive, brake and steer. Hold `S` at a stop for reverse |
| `+` `-` | Crawl: a throttle that stays where you set it |
| `Shift` with `W` | Half throttle |
| `Space` | Handbrake |
| `L` / `K` | Low range / centre diff lock |
| `,` `.` / `X` | Gear down, gear up / manual or automatic |
| `Q` | Co-driver rigs or brings in the winch cable |
| `T` / `G` | Winch in / pay out. Hold for a second or tap twice, and it keeps running until the next tap |
| `B` | Co-driver lays or collects the sand ladders |
| `E` | Get out or in, and use what is in front of you |
| Hold `R` | The support crew puts you back on the track, for points |
| `C`, mouse | Camera, look around |
| `H` / `M` / `P` | Lights / sound / pause |
| `Tab` | Show or hide the keys on screen |

## What is real

- **The ground.** Its shape is real elevation data from the foot of the Maliau escarpment. The track
  on it is made up, and so are its ruts, its bridge and its river.
- **The event.** Team USA, Tim Hensley and Michael Hussey, won in Sabah in 1993, the only American win
  ([Camel Trophy Club](https://www.cameltrophyclub.com/history/sabah-malaysia-1993),
  [Wikipedia](https://en.wikipedia.org/wiki/Camel_Trophy)). The teams drove Discoverys that year and the
  Defender 110s carried the support crews. You can choose
  either of them, or a Defender 90, which ran in 1985 and 1986.
- **The truck.** Drawn from published dimensions and from measurements taken off photographs. The springs,
  dampers and axle travel come from [oleo-suspension](https://github.com/andrewandjelic/oleo-suspension),
  the engine and its fuel pump from
  [digital-boost-compensator](https://github.com/andrewandjelic/digital-boost-compensator).
- **The sound.** Rain, mud, water, gears, metal and animals are worked out as they happen, from how such
  sounds are made. The engine is a recording of my own truck, cut into short pieces that follow the
  engine speed.

## What it is not

- **Not a training tool.** How tyres sink, dig and grip in clay is an estimate, set so that the truck
  behaves believably.
- **Not finished.** Three trucks, one route and one clearing. The rest of the convoy only stands and watches. Gamepads are
  in the code but have only been tried with a simulated one.
- **Not official.** Land Rover, Defender and Discovery are trademarks of JLR, and the Camel Trophy name and
  badge belong to their owners. This is a fan project and has no connection with either.

## How it is built

Like my other projects, this is built by directing AI coding agents. It is plain JavaScript and
[Three.js](https://threejs.org), with no build step.

| File | What it does |
|---|---|
| `src/world.js` | The land and the track: a fine grid that the tyres feel, dig into and that you see |
| `src/vehicle.js` | The truck as a moving thing: body, axles, tyres, gears, winch, 240 steps a second |
| `src/main.js` | The day: sections, scoring, cameras, keys |
| `src/crew.js` | The co-driver: the figure, the way it walks and the work it does |
| `src/body.js`, `disco.js`, `under.js`, `kit.js`, `defender.js` | The bodywork of the Defenders and the Discovery, the underside, running gear and mud |
| `src/ground.js`, `jungle.js`, `fx.js` | Mud, water, plants and trees, rain, smoke and spray |
| `src/voices.js`, `src/voices/` | The sound thread, one file per family of sounds |
| `assets/engine/` | The engine recording, and a list of where each piece starts |
| `vendor/sim.js` | The engine model from the pump project |
| `tools/pack.py` | Packs the game into one HTML file |
| `tools/make_dem.py` | Cuts the elevation tiles down to the piece the game uses |
| `tools/truck.html` | The truck on its own, for laying it over photographs |
| `tools/browser/` | Checks that play the game in a hidden Chrome |

Two checks run in Node:

```bash
node tools/test_physics.mjs   # drives the truck through every section
node tools/test_sound.mjs     # throws random driving at the sound thread
```

Where the work stands, what comes next and how to check it is in [HANDOFF.md](HANDOFF.md).

## Credits

- [Three.js](https://threejs.org), MIT (`vendor/three/LICENSE`)
- Plants, ground, bark and sky from [Poly Haven](https://polyhaven.com), CC0
- Elevation from [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/): GMTED2010 and SRTM
  terrain data courtesy of the U.S. Geological Survey

No licence has been chosen for the game's own code or the engine recording yet.
