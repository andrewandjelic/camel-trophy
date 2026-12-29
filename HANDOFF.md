# Handoff

The game is called **Trophy Years** since 24 December 2026 (before: Sabah ’93, Camel Trophy). Its years are chapters: Tanzania ’91, Sabah ’93, Andes ’94, Australia ’86, more to come (3.6).
The names of the folders are the old ones; the old address of the game page leads to the new one.

State on 28 December 2026. The game was begun on a Mac (Apple M2, 16 GB) and is now built on two computers. This file is what a new session on
another computer needs: how to start, what is where, what comes next and how to check it.

**How we decide** what is fun and what is only correct: `docs/DESIGN.md`, thirteen rules with their sources, a list of where we break them ourselves, and the plan for the rest of the Andes. Read it before you design anything.

**In short:** the game is playable in four chapters: Tanzania 1991 (3.8), Sabah 1993, the Andes of 1994 from a snowstorm below the pass down to the salt and, four days later, over the last dune into the Pacific (3.32, 3.35, 3.38, 3.53 to 3.57, 3.65) and Australia 1986 from Cooktown to Darwin (3.39). `road` is the newest version (`gulf` on the PC is the same commit); `main` is where the Mac's two branches were cut off. The public
game page runs build 2026.12.28.2 since the evening of 28 December, the game files of `road`. Every upload needs the owner's yes, so later it is often an older one. Unfinished work sits on branches of its own.

**How we work since 28 December:** he plays first. After every change `node tools/quick.mjs <port>` says in some ninety seconds whether it can be played, and he gets it at once; then the same command runs what the change touched; everything (`tools/suite.mjs`) only once before something goes online (3.79). What he finds he marks in the game with [`]: `node tools/pins.mjs` lists it (3.78). Few helpers and few browsers at once: with eight of them on one computer a start of the game took 24 s instead of 7.

## 1. Start on a Windows PC

You need Git, Python 3, Node 22 or newer, and Chrome or Edge. There is nothing to install in the project.

```
git clone -c core.autocrlf=false https://github.com/andrewandjelic/camel-trophy.git
cd camel-trophy
py tools/serve.py
```

The game is at <http://localhost:8093>. In a second terminal:

```
node tools/test_physics.mjs
node tools/test_sound.mjs
node tools/browser/cost.mjs 8093 pc "1,200" "2,370" "5,890" "7,1120"
```

The last one says which graphics card draws the game and how many milliseconds a frame takes at 2367 x 1200. Read `best`, with nothing
else running. The M2 needs about 18, 16, 12 and 15.

**It runs on Windows (checked 2026-12-22, RTX 2080 Super, no change was needed).** Two numbers sit on the edge there: `still` at 700 m reads 2.0 to 2.2 %, and one last climb in seven sometimes fails. If something fails on another PC, look here first:

- file types: `serve.py` and `pack.py` do not trust the Windows registry, where `.js` can be plain text
- line endings: without `core.autocrlf=false` Git gives half of the files Windows line endings. The game does not mind, but searching and
  replacing over several lines does
- `tools/browser/cdp.mjs` looks for Chrome, then Edge, in the usual folders. `CHROME=<path>` overrides it
- the first start takes longer than on the Mac, because Direct3D first has to make the shaders ready. Chrome keeps them for the next time, but
  the checks start with an empty browser every time, so they wait longer on Windows
- the ground reads textures inside `if`. Direct3D may do that work anyway, so look at the ground first if a frame takes long:
  `node tools/browser/costs.mjs 8093 "1,200,0" nothing track ground`
- popping and sparkling (`flick.mjs`) were measured on the Mac. Measure `main` on the PC before you change anything, and use those numbers
- `serve.py` stops with an error if the port is taken. Then give it another one: `py tools/serve.py 8100`
- hidden browsers may stand still while the PC is locked
- on a PC with two graphics chips, Windows may give Chrome the slow one: Settings, Display, Graphics, add Chrome, "High
  performance". `cost.mjs` shows which one is in use

`PORT=8100 node …` works in Git Bash. In PowerShell it is `$env:PORT=8100; node …`, and every argument with a comma needs its quotes.

## 2. Branches

| Branch | What is in it | State |
|---|---|---|
| `main` | What the Mac works from. Measured truck body, mud that is dark when fresh and dries lighter, rooster tails, new ground and jungle, a winch that keeps running, a shorter last climb and a driver who keeps a foot on the brake there, trucks that are solid, lamps that get dirty, a co-driver who gets out and does the work, a progress bar for every job, points for the last climb, one-file download, these checks | Finished |
| `next` | The same as `main`. The first start message names it | Delete it when nobody uses it any more |
| `mud-and-water-sound` | New water and mud sounds, and the bench they were measured on (`tools/sound/`) | Runs. Somebody has to listen and choose |
| `all-together` | `main` plus the four branches below, merged and tested as one | Contained in `vehicles` |
| `truck-underside` | Chassis, axles, links that move, drive line, exhaust, tank (`src/under.js`) | Done, in `all-together` |
| `mud-spray` | Lumps of mud hit the wheel wells and the flaps (`FLAPS` in `body.js`) and fly 2 m high at most | Done, in `all-together` |
| `free-roam` | A second map, a clearing to play in: `#trial` in the address, a button on the menu | Done, in `all-together` |
| `pause-and-finish` | The camera goes round her while paused; slow motion over the finish line | Done, in `all-together` |
| `steam-deck` | `vehicles` as it was on the morning of 23 December, plus gamepads and the Steam Deck | Was on itch.io as build 2026.12.23.7. Contained in `vehicles` |
| `trial-ground` | `vehicles` plus the new free roam (3.3): the log yard, hill climbs over logs, a bare bridge, the circuit with laps and a ghost; gearboxes that know a hill | Done on 24 December, contained in `vehicles` |
| `day-night` | `vehicles` plus a stronger sun, a day, a night and rain in the free roam, new paint, more detail on the trucks, a wet windscreen with wipers (3.3j to 3.3l) | Done on 24 December, contained in `vehicles` |
| `savannah` | `vehicles` plus the name Trophy Years, the dry plain of 1991 with its seven trials (3.7, `docs/1991.md`), a photographer and three to choose from as co-driver (3.1) | Was on itch.io as build 2026.12.25.3. Contained in `road` |
| `road` | `savannah` plus the long stage of 1991 from the gate on the plain to Lake Tanganyika, 1.8 km (3.8), and everything the owner asked for after the first drive on 25 December: it runs on a weak graphics chip (3.9), poles and flags fall over, signposts and an arrow show the way, sixty metres of dry river, dust and grass that lies down, weather that takes its course, villages, stones and dead wood, slow ground that wants the winch, a bay with a beach, a rhino that minds the border (3.10 to 3.19) | And since 26 December, 15:27, everything of `andes`: the first piece of 1994 (3.32), a true sky for each year (3.33), dusk, hyenas and vultures (3.34). **On itch.io since then as build 2026.12.26.2 (the package is commit `7f776f0`, but for one comment in `dusk.js`).** Before it: 2026.12.26.1 of the same day, 00:26 (`7333e9f`), and .25.6 of 25 December, 17:20 (`b37a94c`), with Tanzania as the first chapter and all wishes of the owner's second drive (3.21 to 3.31), built on ten branches and joined here. The bare road was build 2026.12.25.4. **The newest version, start here.** The plan with a working sketch and its tests lies on the owner's PC, `design-1991/PLAN.md` beside the folders of the branches |
| `andes` | `road` plus 1994: the last bend below the Abra del Acay, 700 m of road at 4,900 m, thin air, six trials, a ground anchor (3.32, `docs/1994.md`); the way down the other side, two miles of it, with five more (3.35); mud that lies on her in the order she drove through it (3.26); snow after photographs (3.37); and the third of the crew behind the back gate (3.36) | Done on 26 December. The rest of 1994 goes on from here |
| `gulf` | Everything above, the rock of the Andes canyon (3.38) and Australia 1986 with ten trials (3.39, `docs/1986.md`). The newest one; `road` is moved forward to it with every release |
| `quick` | `road` as it was on itch.io, plus nothing but the speed (3.9): for the owner's MacBook, in case the rest takes longer | Contained in `road` |
| `vehicles` | Everything: a choice of trucks, damage, a co-driver who hangs out on the side, a bog, river, ladders and gates that behave, two hidden vehicles, gamepads, day and night, a wet windscreen (3.3b to 3.3l), the first savannah of 1991 (3.7) | Was on itch.io as build 2026.12.24.6. Contained in `savannah` |
| `better-graphics` | More picture quality at the same speed, light worked out once instead of every frame | Being built on the Mac |
| `ink-notebook-ui` | The interface as an ink-drawn field notebook, faint until the mouse is over it | Being built on the Mac |

The last two (`better-graphics`, `ink-notebook-ui`) are not on GitHub yet. Do not start them again: they arrive as branches when they are done. Both were cut off before the latest changes in `main`. When
you merge `better-graphics`, take its `pace.js` in place of `adapt()` in `main.js`, but keep three things from `main`: whole physics steps in
`sim()`, `compileAsync` with the render target set (without it every shader is made twice), and the redrawing after `webglcontextrestored`,
to which its stored light has to be added. From `road` keep `grade.js` (3.9): its pilot and `pace.js` do the same job, one of them has to go; and in every material the few
lines that `dents.js` and `squash()` put into its shader: without them the dents and the flat tyres are gone.

To work on several pieces at once, give each its own folder: `git worktree add ../ct-free-roam -b free-roam main`, and its own
port for `serve.py`. Free roam and better graphics both change
`ground.js` and `jungle.js`: merge one before starting the other. The underside stays in `body.js`, `kit.js` and `defender.js`,
plus one line in `main.js`, and can run beside anything.

## 3. What comes next

All of this was asked for by the owner after playing. The
numbers are decisions already thought through against the code, not yet tried.

### 3.1 The co-driver: small flaws left

He works in every job (`src/crew.js`), all lessons and the whole day pass with him.

- `PORT=8093 node tools/browser/crew/check.mjs lay collectHere cableDouble` measures him frame by frame. Its limits are strict, so the
  ladder cases still say `BAD`: when he crouches, the ladder in his hands goes through his thigh, twice through his hip (`collectFar`,
  6.4 s and 14.4 s); and when a wheel stands on a ladder he picks up, the one he carries goes 0.3 m into that wheel (`collectBog`,
  5.6 s, and 0.2 m at 1.5 s). The 6 to 9 cm at the edge of a tyre in the other cases last up to 10 frames. Run every case afterwards, a
  few at a time; without a name it runs all.
- `node tools/browser/crew/film.mjs lay "at(2,330,0)" "G.tap('KeyB')" 12 1.0 side` makes a sheet of pictures. Look at one.
- Ladder jobs now take 10 to 17 s instead of 5 to 6. Ask the owner if that is still fun.
- **On slopes** (`slope`, `grade`, `ankle`, `thigh` in `crew.js`): the slope ahead sets the pace and the length of each step; his body climbs with the ground instead of lagging behind it (that lag once had him running on his knees); he leans into the hill, his ankle bends only so far, then the heel comes up and he climbs on his toes; past 27 degrees he pushes with a hand on each thigh. Downhill short steps, knees bent, elbows out.
- **Three to choose from** (`ct-mate` in the browser): the man with the hat (`figure.js`), a shorter woman with orange hair, sunglasses and tattoos (`her.js`, her tattoos `ink.js`) and a broad man with long blond hair and a floppy grey hat (`blond.js`). What they are made with is in `limbs.js`: the arithmetic, the skeleton, the loom, gloves, boots, trousers, the badge, locks of hair. Same skeleton, she is 0.915 of his size and the blond one 1.01: what belongs to a body counts in his units and is multiplied by `k`, the ground and the truck are in metres (`me()`, `get k()` in `crew.js`). Only who is needed gets built. `Crew.dress(who)` swaps them, `Defender.crew(mate, driver)` the two in the cab. They are characters of their own and have no names; the tattoos are drawn by the code and are nobody's.
- **What the three share in a pose**: a fist (the seventh number of a hand) goes from 0, open, to 1, closed; at 2 it is closed with the thumb up. `fig.sway` swings the hair of the two who have some. The bones `seat` and `cap` lie half way between hips and thigh, collar bone and arm, for cloth that would pinch there. In the cab everybody is there twice, once on either seat (`cabin()` in `body.js`), and `seat()` shows the right ones: across the little picture lie the colours, down it stands who it is.
- **On the first page** both of the crew wait behind the rear wheel, whoever is the co-driver a step in front (`together()` in `main.js`, `lounge`, `idle`). The man with the hat has a hand on his hip and touches the brim; she waves, then holds a hand flat under her chin (`chin`), which is her pose; the blond one shows both thumbs up (`thumbs`), which is his. The owner likes that the brim of the hat hides the first one's face, "a man of mystery": keep it so. The texts of the game say "your co-driver", never he or she.
- **Who drives** is whoever of the three is not the co-driver: the blond one, or she when he is (`partner()`). The second figure on the first page (`buddy`) is a `Crew` with `guest: true`: it only stands there and touches neither seat nor door. In the menu `frame()` moves the two of them itself, because `sim()` does not run there; before, they stood stiff in the real game while every test picture showed them alive.
- **`crew.abroad`** is where others see the co-driver on foot, or null. `crew.m` is no good for that: a job is planned as a whole, and `m` is where it ends. The convoy once drove right through somebody who was elsewhere on paper.
- Not done: the convoy crew lashing the poles at the bridge (a black screen with a sentence), and what the driver does on foot (only the bar).

### 3.2 A detailed underside

Built, see `docs/UNDERSIDE.md` for the measurements and `node tools/browser/under.mjs <port>` for pictures. The small parts are drawn within 40 m only.

### 3.3 A place to try things: free roam

Built twice. The flat clearing with its straight lanes is gone; since 24 December (branch `trial-ground`) the free roam is an old log yard, 480 x 150 m, that the rain has cut to pieces.

**The plan is `src/yard.js`**: where the ridge stands, where the creek runs, the ways (`WAYS`: points, width, how smooth, how steep beside it), the logs that lie across them (`LOGS`), whoops and jump on the circuit, the bridge
(`SPAN`), the trees that were left. `node tools/make_yard.mjs` heaps the land up from it, lets it rain (water that gathers and cuts, 70 rounds; then single drops for the fine rills), sends the bulldozer along the ways and writes
`assets/yard.bin`: height, bare, wet for every 40 cm. **Whoever changes the plan runs it again** (15 to 30 s; `test_yard.mjs` says so if somebody forgets). `raise()` puts it on the fine grid when the game loads and adds what is finer: ruts,
whoops, holes, the logs with the soil that has gathered above them. Where two ways meet, the one that comes first in `ROW` decides how high both are; the climbs are graded after the trail on the ridge, or that one would lie across their upper ends like a side slope.

**Logs** (`beams` in `world.js`, `touch()` in `vehicle.js`): every tyre has a contact of its own with every log near it, a disc against a round trunk, so she climbs up the round side; belts, boots and skid plates feel a bump in the ground instead (`ground()`).
The trail has no beams and drives as before, to the last bit. **The bare bridge**: two pairs of trunks, each with a thin pole in its groove, or a tyre is squeezed down between them. At a crawl the driver is waved on to it (`waved()` in `hands.js`):
he keeps her in the grooves by himself unless one pulls the wheel hard the other way. `world.bridges` holds both bridges; `turn` is one that runs across the route.

**The bare trunks against her body** (`barred()` in `vehicle.js`, `bars` in `world.js`): until 24 December only her corners felt the trunks of a bridge, so one could slide in through the panels between two corners and then hold her: the owner's picture showed her hanging upside down from a log by her rear cross-member. Now each trunk is a round bar against the same boxes that another truck feels. The frame (`S.beams`) only rests on a trunk that is under her while she stands upright.
What lies on a trunk higher than her middle while she is tipped over loses its grip after about a second (`hung`), and she slides off. `falls()` in `test_physics.mjs` drives crooked over both bridges and checks that no trunk runs through her and none holds her.

**The three climbs**, driven with keys, low range and diff lock (12 to 40 runs each): "easy" works 12 times out of 12 for all three trucks up to 14 km/h, and 34 to 37 out of 40 with W simply held; "logs" 9 to 12 out of 12; "steep" is for the tank (11 of 12) or the winch,
the Bowler makes it only now and then. Every line in `LOGS` has a number of its own for the dice at its end, so a change to one climb leaves the others as they are. In front of a log the rain has washed out a hollow: it grows with how far the log stands out, or on the easy climb a log 3 cm high was a step of 20.
A Defender has no locks in its axles: with one wheel in the air on either axle she stops, as the real one does.

**The automatic** (`drive()` in `main.js`) knows since then what holds her back (`S.load`) and what each gear can push (`truck.push()`, for the trucks from the torque curve of the pump bench): uphill it only changes up if the next gear can hold her after the
change, and drops straight to the one that can, in low range to the first as well, but never to one that would over-rev. What the next gear can push is reckoned with the foot as it is, not flat out: at half throttle the Bowler used to hunt between two gears on 25 of 64 slopes, now on 1, the tank on 10 of 32, now on none. That also counts on the trail, and most with a gamepad or a Steam Deck. **His hands** point the wheels where she is going while the front is light (`fly`): with the lock on she was thrown round on landing, every second run over the whoops ended on her side.

**The diff lock** goes in when front and rear turn alike. Until 24 December that was measured after the ground had had its say, so on a slope of 20 degrees and more it never went in while she stood there. Now what the wheels really turn at counts as well.

**The circuit** (907 m, `race.js`, `map.js`, `trackside.js`): cross the line under the banner and the clock runs; 14 hidden checkpoints, three sector times, the best lap for each vehicle in `ct-lap-<kind>` together with its ghost. Old times stop counting when the
circuit changes. The map on the loading screen and in the pause menu is drawn from the plan; the names on it are placed by hand (`NAMES`). Posts, boards, signs and tape fall when she touches them and stand again after a restart, or once she has been far away for a while (3.10). The idea for map, sector times and ghost came
from a browser rally game the owner likes (RallyBench by Matthew Abides); no code of it is in here. So did the haze that brightens towards the sun and the leaves that let it through (24 December): ideas only, written anew. Whoever translates one of its shaders has to carry its MIT notice in every copy, the one-file download of `pack.py` included.

`R` takes her back to the last place where she stood well (`S.trace`), never past what she failed at. In the open, grass is only a colour on the ground from 40 m on (`FIELD` in `ground.js`), or the yard would look brown from afar.

**What three independent testers found** (24 December, all of it fixed): logs drawn inside out; a shaft 20 m deep where the drops of rain ran away at the edge of the grid (they may now change no place by more than 0.9 m, and the tool complains about a hole); whoops of 28 cm every 7.2 m that rolled the trucks from 35 km/h on (now 20 cm every 9 m);
the tank dropping from 7th to 1st on a gentle rise; the ridge looking like a green hill from afar (in the yard the fine ground now reaches 300 m); dyke walls beside the circuit (`fill`); an edge of 60 cm where the descent leaves the ridge (a way that ends on another one fades into it, `into` in `make_yard.mjs`).

**How often one goes over on the circuit**, with a clumsy keyboard driver (150 to 250 ms late, keys full on or off): at 30 km/h once in 72 laps of the three trucks; at 40 km/h, in 20 laps, the 110 not at all, the 90 nine times and the Discovery six, spread all round. The Scimitar gets round 20 laps at 35 without going over, at 45 she hits the wall beside the cut now and then. On the old convoy road the same driver rolled the 90 twice in 8 runs at 40. The trucks are meant to be tippy.
What made the difference was the line itself: straight through the cut (it opens like a funnel, with a flat apron before it, `far` and `apron` in `make_yard.mjs`), the bends as even arcs of 25 m or more, sides that fall away gently. **After moving the circuit**: put `WHOOPS.from` back behind the ford (the lap gets longer or shorter), run `laps.mjs` with the tank too, and look whether trees or heaps stand in the way.

Seen but not fixed: the ghost has no springs and no mud; the circuit has no other cars on it.

### 3.3b Three trucks (`vehicles`)

`KINDS` in `vehicle.js` holds what differs: weight, axles, springs, gearing, door, rack. `bend(z)` carries a place measured on the 110 over to the
other two, and `truck.on(x, y, z)` gives it in the world. `body.js` builds the 110 and the 90, `disco.js` the Discovery. Pages and tests take the
truck from the menu (`ct-truck` in localStorage), `KIND=disco node tools/browser/...` or `tools/truck.html?kind=disco`.
`node tools/browser/vehicles.mjs <port>` drives all three and puts the co-driver to work on each. Weight and springs of the 90 and the Discovery
are ASSUMED. The Discovery's doors, windows, pillars, arches, bull bar and rear end were measured from photographs: Wikimedia Commons (one of a 1993 event truck) and five of the rear that Andrew supplied, two of them from the event. The Dutch truck stays a 110, so the rescue is the same for every truck. The French trucks in the convoy are Discoverys.

The last climb with the test driver (22 December 2026): 110 up in 15 of 17 runs, 90 in 7 of 7, Discovery in 13 of 18. Most failures are the ledge at
1175.5 m, where the bumper digs in. `chin` in `KINDS` is how far the Discovery's bumper is cut back for it.

### 3.3c Tyres, diff lock, brakes and parked trucks (`vehicles`)

- **Tyres.** The physics always let a tyre give (250 kN/m, about 3 cm under a standing truck; past 11 cm the rim meets the ground). Now it shows: each wheel
  keeps `flat` (metres pressed in), `lean` (tread pushed sideways) and `hit` (where the ground is), and `squash()` in `defender.js` bends the rubber in the
  shader: a flat spot, walls that bulge, tread that leans in a corner. The spare wheel has its own material and stays round.
- **Centre diff.** As in the LT230: open, all four wheels get the same torque; locked, front and rear shafts turn together, and each axle still has an open diff.
  `lock` is the lever, `dog` whether the dog clutch is really in. It goes in only when the shafts turn nearly alike (so before the mud, not in it), and comes
  out only when the wind-up is gone. The lamp blinks while lever and clutch differ.
- **Handbrake.** A drum on the rear output shaft: it holds the rear wheels, and the front ones only through the locked diff. `input.hold` is the driver's foot on the
  brake at a standstill, on all four. On foot only the handbrake is on, so on a steep slope she can roll unless the diff is locked.
- **Trucks touching.** `meet()` keeps a note for each pair, treats corners as round (0.22 m) and pushes out the side they came in. A parked truck gives way when hit hard,
  then sleeps again (`awake`); the trunks that make it solid on foot move with it. "trucks do not stick" in `test_physics.mjs` crashes 48 times and backs out.
- **The co-driver's feet.** When the truck moved while he walked back, `go()` planned a new way and forgot where his feet were: a leg up to 25 m long. Now a new
  way starts from his last footprints, the step he is in ends as planned, and `home()` only plans anew when the truck has moved by a fair share of the way.
- **On foot** you can walk about and get back in while the co-driver works; only your own jobs (digging, lashing poles) hold you: `job(..., mine)`. Check: `walk.mjs`.

### 3.3d How she drives now: tipping, the bog, ladders, the river, the gates

- **Tipping.** She used to roll over on flat ground from 25 km/h with the steering at full lock. Now full lock
  only makes her lean 10 degrees, up to 65 km/h, the fastest that was tried; an abrupt left-right can still roll her from 55. Banks and ledges still do, as in the films of the event. The centre of gravity stayed where it was (0.87 m). What changed: stiffer against roll, real roll centres (`link`), 14 % less grip
  sideways than lengthways on dirt (`side`), less extra grip for a heavily loaded tyre, and a driver who gives her no more lock than the front tyres can use (`hands.js`). Measured on a real
  110: Cronje and Els, Journal of Terramechanics 47, 2010. On her side the shoulders of the tyres dig in (`side` in `step()`), or the Dutch truck slides along instead of coming up.
- **The bog** gets deeper and thinner for its first 34 m (`mire()` in `world.js`), and the soup in the middle slows her down (`thin` in `step()`). Speed takes her further in, never through: the three trucks stick at metre 385 to 390. The
  cable gets them out with two or three trees in two to four minutes, from the middle and from either side. Do not make deep mud carry less than it does: then the wheels in the middle sink, those on the firm edge do not, and she rolls over on the cable. The tank crosses, the Wildcat from about 30 km/h on.
- **Sand ladders** are planks with two ends (`lay`, `rung`, `press` in `world.js`). The tyre finds the edge before its hub is over it, bites there, and her weight presses that end down. Before, a sunk wheel got
  nothing from a ladder until its hub had passed the edge.
- **Ladders get dirty and never get lost.** `truck.caked` is the mud on them: it grows while they lie on the ground, fast when a wheel stands on one, and stays for the day (`caked()` in `defender.js`; those
  that hang low, on the Wildcat and the tank, also catch what flies up). Lying more than `FETCH` = 30 m away, they come back with the support crew for a minute and a half: he used to plan the whole walk back, and
  the picture stood still for up to 50 s. If the support crew steps in while he carries some, all four are back on the rack.
- **The river** pushes at 1.4 m/s, sideways more than from the front, and he says so. Faster than walking pace a bow wave comes over the bonnet: at 18 km/h she coughs, at 23 she drowns (`bow()`).
- **Failed means again** (`recover()`, `AGAIN` in `main.js`). Whoever holds `R` in the bog, at the bridge or in the river is set down in front of it, with the briefing and the hint once more. She used to be put down 3 m behind it: the owner watched a first-time player fail the bridge and the river who was never asked to try again.
  So that nobody is stuck for good, from the second time on the crew offers to take her across (`enough()`): hold `R` again on the spot, 10 points. Everywhere else the crew still sets her upright where she is.
- **The Dutch truck** can be right side down, left side down, on its roof or shoved about. The hook used to go to one fixed place, the left edge of its roof, which was the low side once it had gone right over: the winch only dragged it along the ground. Now it goes to the edge that is on top (`high()` in `vehicle.js`), and comes off as soon as the truck falls on to its wheels by itself, or
  whoever holds the winch key pulls it over to the other side. A pull can only right it while its wheels face us (`eased()`): from every other position it slides or rolls to and fro, tried with four vehicles in twelve positions. Then `Q`, or `R`, has the convoy crew drag it back the way it lay (`drag()`, 30 points), and you try again.
- **The gates** stand where a truck can go, 65 cm wider than she is on either side, on ruts shallow enough to steer out of.
- **Behind the finish** there are 84 m of road, because she may cross the line at 70 km/h. `sow()` in `jungle.js` draws the trees of that last part from a random row of their own: otherwise every tree of the day would move.

### 3.3e The co-driver outside

- `J`, or L1 without a cable: he climbs on to the front wing on her high side and hangs out (`perch`, `flank` in `crew.js`, `balance()` in `vehicle.js`). 85 kg at 1 m are worth about two degrees of slope, no more.
  Stuck and on the throttle, he swings in time and the mud holds her wheels less (`LOOSE`, ASSUMED): 10 to 24 m in 12 seconds, and in a minute and a half through the whole bog, without the winch. The owner knows and wants it so: rocking and winching both get you through.
  Once she has stood on one spot for a few seconds, the mud in front of her wheels caves in as well (`stood`, `slump`): their own holes held her like solid ground, always at metre 390. Not while she leans with her wheels turned uphill, though: with the bank caving in as well, she climbed it and went over. Limits tried and dropped: by her lean alone (then she stood still at metre 392 again), and only what her own wheels had dug (then he could not get her out of the bog in the free roam, whose holes are part of the ground).
- Orders (`ORDERS` in `main.js`) are done one after the other, and you can give them on foot too. While he works you may take the hook, winch, dig or carry; only your own jobs hold you.

### 3.3f Damage

- `dents.js`: every truck carries a coarse picture of itself in three dimensions, 6 cm a cell; a blow pushes the metal there, rubbing takes the paint off, and the shaders look it up. Any number of blows costs the same.
- `loose.js`: whatever is made with `Kit.piece({ what, mass, hold, weak })` can come off: `hold` in g, `weak` is how deep a dent beside it breaks it off. It falls, rolls, floats and stays until the next start.
  Whatever sits on a part that can come off belongs inside the same `piece`, or it stays behind in the air. The places of the turret's parts (`p.c`) turn with the turret, so what has fallen keeps its own copy.
- 11 km/h into a tree costs nothing, 25 km/h five to seven things, a roll about twenty. The numbers are ASSUMED, the folds are after photographs of rolled Land Rovers.
- **Trees are solid** (`stand` in `vehicle.js`). Before, one pushed back with 70 kN at most, whoever came: every vehicle got through any tree from 20 to 40 km/h on, the tank through all of them ("I can run through some trees with enough speed").
  Now the push grows with her mass and with how deep the trunk is in her, and she gets out of it on the side she came in by. Two things in there must stay, reviewers found out what happens without them: no step may send her off faster than a slow walk (`heft`), or a vehicle that rolls back on to its wheels right on top of a trunk is flung away at hundreds of km/h;
  and the bark holds up and down as well, or the tank walks backwards up a stout tree and comes down behind it. Because she stops in a hand's width, the jerk is three times as hard as it was: `ease` in `loose.js` takes most of that away again for what she carries, so a truck loses about as much as before.

### 3.3g Two hidden vehicles

The old code of ten keys on the start menu (up, up, down, down, left, right, left, right, B, A) opens them for good (`ct-secret`). `SECRET=1` does the same for the checks. Ask the owner before you mention them in public.

- **Bowler Wildcat** (`wildcat.js`): her own body, a V8 put together in `voices/motor.js`, long travel, and more grip in mud on purpose: the owner wants her to be fun. A hand holds her level in the air (`fly`), which nothing real does.
- **FV107 Scimitar** (`scimitar.js`, `tracks.js`, `gun.js`, `voices/armour.js`): ten road wheels on torsion bars, belts, steering by the difference of the belts, a turret that follows the view, a gun (`F`, mouse button) that makes craters. It never fires
  at people or while somebody is outside. **Left is left** (`drive` in `tracks.js`): `A` turns her nose to the left forwards, backwards and standing still. It used to turn the other way in reverse, like a car, and stay that way until she drove forwards again; the owner took that for a glitch.
  **Her armour is closed and cannot be damaged**, the owner wants it so ("its a tank!"): it takes scratches, nothing else. What bends and tears off is thin: mudguards, bins, boxes, flaps, lamps, the exhaust (`SOFT`, `BIN`, `FENDER` in `scimitar.js`). The first hard blow crumples a mudguard or a box, the second one tears it off,
  and with it what stands on it (`on`). The plates under the overhang and at the joints in front and behind are there so that nobody can look into her once a mudguard is gone; `damage.mjs` counts the pixels.
  **She pushes thin trees over** (`SNAP`, `LEAN` in `vehicle.js`, `timber.js` draws it): 20 cm at a walking pace, 30 cm from about 10 km/h, 48 cm from about 35; stout ones stop her. A felled tree lies there until the next start and is in nobody's way; its crown is drawn from close by too, unlike those overhead. None falls while somebody works outside, nor the one her cable is on (`world.keeps`). Tree ferns go down under every vehicle.
  She sinks in much less than a car, but her tracks carry the mud up, so she collects three times what the sinking says. ASSUMED: that, the winch, how fast the turret turns, inertia, every sound.

**Gearboxes (24 December, `drive()` in `main.js`).** The automatic goes by the revs. With her wheels spinning it used to stay where it was: a whole launch in first, on the limiter. Now it hangs on the limiter for a moment (0.55 s in the first gear, 0.2 s in the others; the owner loves the noise and the mud, so no traction control) and then takes the next gear, if that one would pull at the speed she really has (`revs.pulls`). Stuck in the mud she stays in her gear as before.
The Scimitar changes under power (`hot`, `ratio()` blends the two gears for a third of a second), as the real gearbox does, and only changes up a hill if the next gear can hold her there (`S.load` against `truck.push(gear)`). The last climb: 31 s with 8 changes instead of 44 s with 18, and she no longer stops. She cannot drown any more (`dry`): it is a tank, said the owner. She smokes black when she works (`diesel()`, `fx.js`); a cloud that is large and close to the camera fades, or one could not see the way.

### 3.3h Gamepads and the Steam Deck

- **The Scimitar's engine and sound.** She has the Cummins diesel that the army put into the later ones, not the Jaguar: at 4,000 rpm that droned at 200 Hz, higher than the Defender, and the owner said "It doesn't sound like a tank" and
  "It should be beefier". Gears, torque and flywheel are scaled together (half the revs, twice the torque), so she drives as before: 0 to 48 km/h in 16 s, a quarter turn on the spot in 3.7 s. If you change one of them, change all three.
  The voice is `six` in `voices/motor.js`: six pulses into a split manifold (the growl an octave below the firing), the block that rings under every firing, and the turbo. Films of the real Mk 2 have their firing tone between 88 and 129 Hz while
  driving, so does she now. Nobody has compared the two by ear yet. `bare`, `gulp` and `CLACK` are measured, not chosen: they make the loudness come out as `db`, `suck` and `clack` say, and have to be measured again after any other change to a voice: `node tools/motor_levels.mjs six`.
  On the crawl throttle the clutch bites the lower, the less the lever asks for (`set` in `tracks.js`); with one speed for
  every setting she stood still on the steep part of the last climb.
- **Her belts** (`voices/armour.js`) clank. The owner's words, version by version: "sounds weird. should be metallic and clanky" (every link at every wheel: a dull rush with bird calls in it), "What is that squeaking in the recording?" (dry pins, and clanks of a few clean notes),
  "the tracks sound very much like glass. I guess their tones are too similar?" and "maybe 30% less loud" (20 to 25 quick knocks a second round 2 kHz, two half tones apart, all notes dying alike). Now a belt hops: after a blow it takes 130 to 240 ms to come down again (`hop`),
  so there are 12 to 15 heavy blows a second at any speed, on four sizes of steel (`SIZE`) four half tones and more apart, strongest at 500 to 1000 Hz, the low notes ringing longest. That is what bulldozers, an M41 and a hammer on a steel tank measure; bottles have their strongest from 2 kHz up.
  A real Scimitar runs on rubber and only rushes, so do not "correct" this. To tune it: `loud` in `belt` (how loud, and how much harder under load and when she turns), `hop` (how many blows), `SIZE` (how high), the `Math.sqrt(f)` line in `blow` (how long they ring), `CRACK` (the hard edge). `tools/test_sound.mjs` fails if they rush, ring on or fall silent.
- `pad.js` gives each button the key that does the same, so a new key needs one entry there and one in `AT_WHEEL`, the name on the screen.
- `deck.js` is for a Deck that sends keys and mouse clicks instead: that is what it does until somebody switches it over. Triggers are the mouse buttons there, the stick is the arrow keys, the rest are buttons on the screen.
- Browsers show a gamepad only after a press on it. Chrome from Flathub needs one permission before it sees any: `flatpak --user override --filesystem=/run/udev:ro com.google.Chrome`.
- Tried with pretended ones only, and by one player on a real Deck, whose reports led to `deck.js`.

### 3.3i What a check by nine testers turned up (23 December)

They played and read everything before build .8. What was wrong is fixed; this is how it works now.

- **Off the trail.** All trees are solid, also deep in the forest (`deep` in `jungle.js`: no cable goes there from the trail). From 36 m to the side the game says so, at 58 m the support crew turns her round, and in a special task every
  metre more than 14 m off the route costs 1.5 points. Before, she could drive round a task and get full points, and far out the game lost her place and set her back to metre 4.
- **`tidy()`** puts everything back before she is moved: cable, strop, hook, ladders, poles, the co-driver. Whatever moves the truck to another place must call it.
- **The Dutch truck.** Too close, and she is dragged to him instead of pulling him up. `clear` in `KINDS` is the distance each vehicle needs; the Wildcat (`light`) needs ladders under her wheels as well. He is worked out wherever she is near him (`nedOff()`), not only at the rescue.
- **The bridge.** Ladders laid on it lie on the poles (`deck()` in `world.js`). There is no room to get out on it: `onBridge()` refuses his orders. He crosses the gully only on the bridge (the boxes from `GULLY` in `web()`), and waits at its end while she stands on it. The same goes for the last bit before and behind it: 0.7 m, for the tank 3.2 m (`berth` in `KINDS`).
- **The way back to her.** He gets in while she creeps along (up to 1.2 m/s) and keeps 4 m away when she lies on her side. 
- **Which tree he takes.** `bestTree()` looks along the trail, not along her nose, which may point anywhere once she has slid: about 17 m away, close to the trail, no other tree beside it or in the way. Before, he often went up the bank, and she tipped over on the
  last climb every time. A tree whose bank would lean her more than 22 degrees on the last metres (`leans()`) he only takes when there is no other. Do not let smaller slopes count: on the last climb that sent her to worse trees, and she went over again.
  If you hook on to such a tree yourself, he shouts at 26 degrees; stop there, and she stays on her wheels.
- **The sides of the bog.** Its muddy floor is 1.3 m wider on each side than the trail (`out` in `world.js`), because she used to climb the bank with one side and go over, and the deep soup takes a third of the tyres' grip (`soup`; not from the Wildcat, she is there for
  fun). Without that there was a way through along the right edge, and with a quarter the 90 still slipped through 0.8 m left of the middle. While he rocks her the grip is all there.
- **Steam Deck.** Its right trigger arrives as a mouse button. A pointer that jumps to a new place and presses within 150 ms is a finger; one that lies still or came in small steps is the trigger (`deck.js`). While a finger lies there its trembling does not count. On the picture it only looks around, and never gives gas. When one trigger is held already, the browser reports the other one, or a finger, only as a `pointermove`.
- **Keys that are still held** when a menu or the result sheet opens do nothing until they are pressed again.

### 3.3j Light, a day and a night, paint (`day-night`)

- **Sun against shade.** The owner: "some areas during the day look very flat". The sun was hardly stronger than the light from the sky, so nothing had a bright and a dark side. Now it is about three times as strong (`DAY` in `main.js`; `ev` is the exposure, or everything would only be brighter), and the light from the sky comes more from the side of the sun (`LEAN`). It must not lean in windows and paint, or the glass turns white: `getHemisphereLightRadiance` in `ground.js`.
- **The free roam has a day** (`hours.js`): `hourAt(h)` gives the same record as `dayAt(s)` on the trail. Once round takes four minutes, the hours after sunrise and before sunset go by slowly (`PACE`). A slider under the clock and one in the pause menu set the hour; Hold stops it. Both are kept in the browser (`ct-hour`, `ct-flow`). The night is ten times as bright as a real one, so that one can drive.
- **Rain in the free roam** (`storm()`): a button beside the slider. Clouds draw up in 6 s, the clay is soaked after a quarter of a minute and stays wet for a minute and a half, so the climbs get harder. It is not kept: every start is dry.
- **Paint.** `SAND` was set by measuring the finished picture against the photographs of 1993: hue 34 to 35, saturation 0.37 to 0.42 in the shade. `GLOSS` puts sky, forest and red ground into the lacquer. Chassis and bumpers are black, and stay black until mud covers them; mud starts at the bottom and climbs.
- **Smoke.** The engine bench counts soot in percent, the game in parts of one: every truck smoked at full strength. Now: none while cruising, half when she pulls away, all of it when she is lugged at low revs.
- **It is dark in the cab at night** (`DIM` in `defender.js`). By day the cab keeps its own light, because an eye gets used to it.

### 3.3k The windscreen (`pane.js`)

- **Two small pictures of the glass, seen square on**, hold what lies on it: water (how high, how misty) and mud (how much, how fresh). A drop is stamped into them once, when it lands, and lies there for nothing. Only what moves is redrawn: drops that run, blades, jets. Cost: 0.1 ms a picture on a GeForce 2080 Super, 0.1 ms of JavaScript.
- **A drop is a lens.** It shows the forest upside down, taken from a small copy of the last picture (`look()`), and towards its lower edge the sky. `seen()` never looks beside the glass or behind the mirror in the cab, or the drops would show the roof.
- **What gets on it:** rain; dew at dawn; splats as the truck gets dirty (`t.mud`); water from puddles at speed; a sheet of brown water when the wave comes over the bonnet (`t.wash`); dust, the painted film the trucks always had.
- **The wipers** start by themselves when the driver can no longer see, and stop at rest. Dry mud he washes off first. `V` washes at any time. They are part of the bodywork and turn in the vertex shader (`swing()`), so they give way with it when it is dented. Their measures are in `WIPERS`; the angles are ASSUMED so that the blades stay on the glass, and the check makes sure they do.
- **Only the truck one drives has this.** The others keep a painted film. The tank has no windscreen. It does not rain into the cab any more (`cab` in `fx.update`).
- **Sound:** `voices/wiper.js`, made by ear memory, not measured. The idea of water on the glass came from RallyBench; the method and the code are our own.

### 3.3l More detail on the trucks

The owner: "look back at the reference images of the vehicles ... some more detail would be good on these trucks". Three builders worked through the photographs of 1993, a critic compared each result with them again. Roughly 18,000 triangles and two draw calls more for each truck; what nobody sees from afar is in `near` and left out past forty metres.

- **Defenders** (`body.js`): snorkel with its ribbed hose, hinges, locks and rubbers of the doors, wire guards on the rear lamps, bolts, clamps and struts at the front, mud flaps with a rim and a steel strip, stickers on the glass that go with it when a pane falls out (`peel()`), number plate in a frame.
- **Discovery** (`disco.js`): the painted band with DISCOVERY above the windscreen, a low wide snorkel cap, names and flags in the size of the photographs, tailgate with its hinges, step and spare wheel as there, black bumpers underneath as well.
- **The roof load** (`rackAndLoad()` in `body.js`): a tarpaulin that drapes over what lies under it, a net, straps, rolled tents, sleeping mats, cases, jack, spades, axe, a roll of tape, the winch with its synthetic rope, the hook and its ribbon. It is one mesh for each material, and what can fall off still does.
- **The co-driver's door** (`hinge()` in `crew.js`) no longer takes the windscreen post, the hoop and the lamp along. (Only the hidden race car still opens hers that way: 3.70.)
- **Mud** reaches the rear wall of the 90, the rear pillars of the Discovery and the gutter of the Defenders. The box in which no mud gets in (`cab` in `materials()`) used to reach their outer skin, so that stayed clean with a hard edge.
- **Pictures** (plates, badges, flags) are drawn four steps of the depth buffer nearer, or they flicker from forty metres on.
- What is ASSUMED, because no photograph shows it, says so in the code.

### 3.4 Sound (`mud-and-water-sound`)

Outside, the levels are within 3 dB of today's sounds. In the cab, mud is 6 to 10 dB quieter, so compare from outside first. Which ones are
better is a question for ears: switch to the branch, drive the bog and the river, and choose. `tools/sound/CONTRACT.md` explains how a sound file is built and measured. Measuring needs `py -m pip install numpy scipy
pillow`; type `py` where it says `python3`.

### 3.5 Seen but not fixed

- A window of 844 x 390 (a phone): texts lie over each other. 1024 x 640 and larger are fine.
- Backing past the very start of the trail, she bumps against a step that cannot be seen.
- From outside, the driver's seat looks empty.
- Contact shadows are missing: the sun throws shadows of the trucks on themselves, but nothing gets darker under the rack or between the boxes when it is cloudy. That is work for `better-graphics`.
- Reversing off the bare logs of the bridge can tip her into the gully. Then only `R` helps.
- The first start in Safari can take much longer than in Chrome. Firefox was never tried.

### 3.6 Other years

Written down on 24 December 2026 at the owner's wish. **1991 has their go-ahead since that evening** and is being built on the Windows PC, branch `savannah`: leave it there. **The others are plans only; do not start before they say so.** Years, vehicles, starts and finishes were checked that day (Wikipedia's table of events, the Camel Trophy Club's pages on 1991 and 1994). Ground, plants, places and routes in between are from memory: check them against photographs and maps before building.

**Next: 1991, Tanzania to Burundi, with Discoverys.** The real one ran from Dar es Salaam to Bujumbura on Lake Tanganyika, 1,600 to 1,800 km (the sources differ), with 17 teams in the first five-door Discovery 200 Tdi and One Tens in support. The rains came late, the tracks through the black cotton soil turned into swamps, and the winches hardly stopped. What the owner wants in the game:

- Dry plains: long views, golden grass, acacias, a trail of dust instead of mud.
- Black cotton soil: hard when dry, like glue after a few minutes of rain. The rain button of the free roam (3.3j) is there for it.
- Dry riverbeds: steep banks, soft sand at the bottom.
- Rocky climbs: granite outcrops, an escarpment of the Rift Valley.
- The finish: down towards Lake Tanganyika, getting greener on the way.

New work: ground, plants, sky, dust, animal sounds, the route. The open view has to stay smooth on a Steam Deck; the forest hides most of the world, a plain does not.

Order: (1) the version with day, night and the wet windscreen online; (2) `better-graphics` from the Mac merged, because it changes the same ground and plant code (it was not on GitHub yet when 1991 began, so the savannah lives in files of its own and touches `ground.js` and `jungle.js` as little as it can); (3) a small savannah test area; (4) photographs and the real route; (5) the trail.

**Later, and the owner wants all of them:**

| Year | Where | Teams drove | Wanted |
|---|---|---|---|
| 1994, **begun** (3.32) | Argentina, Paraguay, Chile: from the Iguazú Falls through the Chaco and over the Andes to the Pacific near Antofagasta | Discovery 200 Tdi | Chaco scrub, Andes, Atacama desert; thin air, scree, snow, soft sand |
| 1986 | Australia, from Cooktown to Darwin | Ninety | Built, see 3.39. Not a red outback, as this table used to say: green and straw-coloured grass, brown rivers, beige dust; red only where the rain has torn the ground open ([docs/1986.md](docs/1986.md)) |
| 1990 | Siberia, around Lake Baikal | Discovery 200 Tdi with three doors (a body the game does not have yet) | Taiga, bogs, rivers |
| 1997 | Mongolia | Discovery 300 Tdi | Steppe and Gobi |
| 1998 | Tierra del Fuego | Freelander (a new vehicle) | Patagonia |

### 3.7 The savannah of 1991 (`savannah`, `#plain`)

**The chapter the page opens with** since 25 December: "tanzania should be first. it is an earlier year and easier than malaysia". The address behind the `#` decides (`where` in `world.js`): nothing, or the old `#plain`, is Tanzania; `#sabah` the trail of 1993; `#trial` the log yard beside it; `#learn` the practice drive, which lies in the mud of the trail: *Learn to drive* on the first page of Tanzania leads there and back again (`visit()` in `main.js`), in the truck one has chosen for Tanzania. In Node, without a page, it is the trail as ever; the checks in `tools/browser/` say `#sabah` when they mean it. `chapters.mjs` walks through all of it.

The first piece of 1991: a plain of 480 by 152 m. **Behind its gate the road to Burundi begins: 3.8.** Since then x points west here (the compass is turned): the start lies in the east. A dust road runs through it to a dry river; right of the road lies a flat of black cotton soil, behind the river a granite hill, along the southern edge the special task. What is known about the real event, with all sources, colours and the best scenes for the trail, is in `docs/1991.md`: **read that before building the trail.**

It lives in files of its own and leaves the trail and the yard alone. `world.js` knows `PLAIN` (this map) and `ROAM` (this one or the yard). The other two maps drive exactly as before, to the last bit, with all five vehicles; that was checked against the live version and has to stay so.

| File | What it is |
|---|---|
| `savannah.js` | The plan and the grid: ways, black flat, granite domes, termite hills, burnt grass, heap and bank of the special task, where every tree and rock stands, what the co-driver says. Takes the place of `yard.js` |
| `korongo.js`, `drift.js`, `air.js` | The dry river, what the flood has left in it, and the air in the tyres: 3.9 |
| `soil.js` | How the ground drives. `Savannah.ground()` says with `earth` what a tyre stands on, and `vehicle.js` then takes its numbers from here. `law(t, top)` sets them: `t` is the rain still in the black soil, `top` in all the others, which are dry again after a minute of sun. `soak()` runs once a picture |
| `plain.js` | The ground as one sees it, near and out to the wall of the rift 4 km away. Takes the place of `ground.js`; colours are measured on photographs (linear, what a surface must throw back under this sun) |
| `granite.js` | How the rock looks. At the start the graphics card paints one map of the whole hill (6 cm a texel, nothing repeats): where sheets of stone end and how thick they are, where water runs down, how old the skin is. `ROCK` turns that into light and colour for every pixel, `STONE` is the stone and its lichen, for hill and boulders alike. It follows the shape in `savannah.js` and changes nothing about it |
| `clouds.js` | The sky: scattering, clouds worked out once and lit afresh by every hour, their shadows on the plain, dusk, and the colour of the haze, so that plain and sky meet without an edge |
| `bush.js`, `grass.js`, `acacia.js`, `rocks.js` | What grows and lies about. Grass is real triangles to 140 m and then only the colour of the ground; trees become pictures of themselves past 95 m. Takes the place of `jungle.js` |
| `dust.js`, `sand.js` | The trail behind every wheel (3.13), dust on the paint (`truck.dust`), what flies in lumps. Sand that a wheel throws is a curtain of its own: dense at the tyre, torn into streaks, then a haze; it piles up behind a spinning wheel (`Savannah.heap()`) |
| `trials.js` | What there is to do: nine trials with boards, flags, a clock and points, in any order (Race the rain, The palm flat, Team spirit, The dry river, The rock, The slalom, The photographer, and since 3.17 The waterhole and The step), the arrow (one bank of the dry river after the other, see 'Tanzania flows' at the end of this chapter), the closed road behind the start (its bar gives way), the gate to Burundi at the other end, and all the rules of the long stage (3.8) |
| `photo.js` | The photographer: once she has stood still for a moment near a herd, he looks for a place some 8 to 20 m from her from which truck and animals are both seen and nothing stands in front, for three frames the eye of the game is his behind a white flash, and the picture is kept: on the screen, on the pause page, under the results. A click saves it. The sound is `voices/shutter.js` |
| `convoy.js` | The two trucks at the start pull out after 22 seconds and drive a round of 389 m, with full physics (0.2 ms each on the PC). They look where everybody stands. What has stood for two seconds they drive round, if there is room between trees, banks and termite hills, never in a hairpin or in the river; otherwise they wait, back up straight if need be, and take a run when they are stuck. One at a time through the river. Only a truck that hangs far from the player is set back on the road. They let the tyres down at the top of the bank, the first time they come to the river |
| `herd.js` | Zebras, wildebeest, giraffes, impala, elephants far off, vultures: grown by code, moved in the shader, pictures of themselves from 90 m. They look up at 80 m, run at 30 to 50 (22 from somebody who creeps), find their way by `roam.js` (3.28), sometimes cross the road before a slow truck, and are never touched. Nobody can shoot one: whoever stands in the line of fire leaps aside before the shot, and the herd runs (`leap`, `burst`) |
| `hyena.js`, `perch.js` | What comes in the dark, the eyes of all animals in the headlamps, vultures and nests in the trees: 3.34 |
| `chart91.js` | The map |
| `voices/plains.js`, `beasts.js`, `passing.js`, `air.js` | Doves, cicadas, francolins, crickets, hyenas, hardly ever a lion, wind in grass and thorn galls. The herds close by. Other trucks that drive past. The valve and the compressor |

How it plays:

- **Black cotton soil** is a road when dry. Rain: greasy after 40 seconds, sliding after two minutes, stuck after four, 36 cm deep at most. The sun dries it at half that speed, ruts stay. After rain the plain turns green within a few minutes (`world.lush`): in truth that takes a week.
- **Sand** holds every truck on hard tyres, however fast she comes; with some air let out ([U]) she floats over it. All of that is in 3.9.
- **Trees** stop everything, the tank too, and the cable goes to them: low round the bole, below the first fork (`grip`). Boulders are for running into only. Three candelabra trees on top of the hill are there for the cable.
- **The trucks of 1991** (`YEAR` in `world.js`): black bull bar and rack, sand ladders outside, names on the wing, that year's stickers and plates, no mud flaps. Built beside slides of the event; what still differs is in `docs/1991.md`. Trail and yard keep those of 1993.
- **The Dutch** lie on their side on the old track, as they did in 1991 (`ROUTE.rescue`, `ROUTE.aside`); the rescue is that of the trail. Reached from the river they lie the wrong way round, and the co-driver sends her round to the other side.
- **The special task**: palm trunks and an earth bank. Jumps longer than two metres are measured.
- Everybody drives a Discovery to begin with; the choice is remembered apart from that of the trail (`ct-truck-91`).

Speed on the PC at 1280 x 800, the same day: savannah 4.6 to 5.6 ms a picture, forest 6.6. The trucks cost more than the land.

Traps: a `sampler2DShadow` read with `textureLod` in a vertex shader kills Chrome's graphics process on Direct3D. The haze is written down twice, in `ground.js` (`K.fog_fragment`) and in `grass.js` (`HAZE`). `grass.js` has a `uTruck` of its own; the ground calls its one `uUnder`. A block of rock on a slope has to sit as low as the ground on its lower side.

Checked by two reviewers on 24 December: 21 points, all of them dealt with; `plain.mjs rules` looks after the worst. Two more on Christmas night, one of them as a complete newcomer: 22 points, dealt with as well; `first`, `first2` and `first3` play that newcomer. What came out of it and should stay:

- **Race the rain** begins with 110 s of rain in the soil (`wet`), and that is levelled and set afresh at every try (`renew()`), while she waits at the line it gets no wetter, and the rain ends with the trial, won or lost. Up to 125 somebody who simply holds [W] gets across; at 170, as it was, only a steady 27 km/h did.
- **What has to be read stays.** `say(text, seconds, true)` is for the welcome, results and the like; `chat()` is small talk and waits until the line is free. The photographer keeps quiet for the first 30 m of the day, during a course and while such a line stands.
- **He works** whenever the sun is above one degree, also in rain, and says so when it is too dark or the truck too far from the animals.
- **The palm flat** counts the trunks and the bank (`past`): thirty points for each one missed. Its bank is 6.6 m wide with flat flanks, its posts fall over like poles.
- **The convoy** goes home when the trial's rain comes; in any other rain it stops, but never on a course.
- **At the edge** she is turned round for nothing, and never set down near the banner that ends the day (`safe()`): there she once stood under it after that, and the day was over by itself. Since the long stage that banner hangs on the beach (3.8). As long as a trial is open the day ends only after five seconds of standing within four metres of it, and after one second the screen says so.
- **A truck of the convoy** that wants to drive and gets no further than twelve metres in 22 seconds is lifted, however fast it was in between: in the ruts of the river bank it once tried for ever (`test_convoy.mjs worn`).

Not there yet: a tank that knows these soils (she drives over all of them) and pushes acacias down (`timber.js` cannot move them), people. The trail itself has begun: 3.8.

### 3.8 The road to Burundi (`road`)

Tanzania '91 is one long stage since Christmas 2026: the plain (3.7) with its nine trials in any order, and behind its gate 1.8 km of road to Lake Tanganyika with six more in a fixed order (the last 550 m of it, the bay with the last lap, are in 3.18). The plan is `design-1991/PLAN.md` beside the worktrees: **read it before you build on.** What stands is its step 1, the skeleton: everything can be driven, from the camp to the sheet at the end. Fifteen of the sixteen trials are there, the twelfth in a simple form by day (the numbers went up by two when the plain got two more: 3.17). **Left out on purpose:** the crust that breaks (10), water that rises (11), the night in the tall grass and your co-driver on the roof (12), alloy ramps (13; a slope of earth lies there), a ghost on the last lap (16), rain-worn ground, forest of its own. Huts, people and the train came later (3.15). A fresh tester has driven it on 25 December; what came of that is below under *Checked by a tester*.

| File | What it is |
|---|---|
| `road/plan.js` | The land as data: `LINE` (the way with its heights, fixed for everybody; its end by the lake comes from `road/shore.js`), `LEDGES`, the river, the gully, the black soil (`clay`), how green, red and overgrown the country is (`zone`, and `ZONE` for shaders), the thicket and what it does to a truck (`thicket`, `hold`), what grows (`TREES` for the cable: dress them, do not move them; `grown`, `hedge`). `raise()` works the new land out in 1.2 s |
| `savannah.js` | `plainGrid()` builds the first 480 m exactly as ever; then the arrays grow to 8,751 rows and `raise()` fills them. `mark()` notes the rows that wheels and spades touch: only those are drawn anew, and only those are put back by `reset()`. `water`, `plates` (boards to drive on), `on()` (where a place lies along the road) |
| `road/water.js` | The river, still and flat, and the lake (3.18) |
| `trials.js` | The nine trials of the plain and all rules. It walks through the trials of the road, each a file in `road/`; what such a file may have is written at the top of `trials.js` |
| `road/third.js`, `river.js`, `roof.js`, `wall.js`, `red.js`, `lap.js` | Trials 10 to 15. (A thirteenth of its own, two alloy ramps laid over a gully, was planned and listed for a while, and then taken out of the count: an idea for later) |
| `road/day.js` | Hour and rain by place. They only run forward, never faster than the clock of the free roam |
| `road/end.js` | The sheet: points out of 1,700, the place among the 17 crews (countries only), three prizes |
| `road/hedge.js` | Empty, for later |

How it works:

- **The day and the free roam** (`S.free`). *Start the day*: the hour belongs to the place, the sliders are hidden, the gate leads to the road, behind the ford what was left out on the plain stays open for good, and the day ends under the banner on the beach. As long as a trial of the road is open she has to stand under it for five seconds, and after one the screen says so. *Free roam*: everything open, no order, no end, hour and rain up to whoever plays.
- **The day is kept** from the first trial on (`ct-91-day`), and the first page offers *Carry on*. The best day is in `ct-best-91-day-3`; days from when there were sixteen trials (`-2`: times 16/17) or fourteen (`ct-best-91-day`: times 16/15) are converted, and a day that was kept before goes on (`v: 1`, `v: 2`).
- **Failing**: [R] sets her down in front of the trial with its card (30 points), on the wall on the bench below; after the second time, after 75 s without headway, or after three times the par (three minutes at least), the crew takes her across for 10 points. After 25 s the co-driver says which key helps.
- **The points of 13** count like the average of the others, so that today's best days can be compared with later ones.
- **The compass** is turned by one number, `COMPASS` in `hours.js`: 180 now, 0 as it was.
- **Borders**: 70 m off the middle (61 m in the hills) groves with gaps begin, and a black rhino puts back whoever goes in between them (3.17). Whoever gets past her is held by the last thorns, softly from four metres past the edge on and firmly at 74.4 m. On foot she sends one back as well, and one gets into water up to the chest (1.3 m).
- **The two trucks** wait behind the ends of the trials ahead, turn and turn about, with their lamps on, where it is level and no tree stands. The convoy drives its rounds on the plain only.
- **The ground one sees**: the ladder of squares has two more steps (160 and 320 cm from 85 and 190 m on). From 15 m on the vertex shader evens the heights out, over half a square, the more the further away (`wide` in `plain.js`): before that every steep bank was cut like a saw. The country round it is three frames of squares, each coarser than the last, 44,000 triangles instead of 106,000, in pieces that are left out when nobody looks that way.
- `?ms` in the address (`?ms#plain`) shows what a picture takes and how much it has been made smaller.

*Checked by a tester* who had never driven it, on 25 December: 16 points, all of them dealt with but one that is the owner's to decide (the names on the wing). What should stay:

- **One wheel beside the road must not turn her over.** `side()` in `raise()` says how steep the land may be there: nearly level at first, on the red road a shoulder of three metres. Before that the road had kerbs, and whoever left it at an angle lay on the roof every other time on the red road. On the hill every leg of the road counts, not only the nearest one, because `around()` leaves out squares on the outside of a tight bend: with the nearest leg alone the hairpins grew spikes. `test_road.mjs verge` and `seam` look after it.
- **No bars in the ledges of the wall,** but for the sixth, which is there for the cable since 3.17. They were meant to be there, but lay 30 to 90 cm under the road. Brought up to the edge, they hung up the One Ten in 17 of 20 climbs at 5 km/h and the others in 5.
- **The gully** has a round, wide slope of earth, and your co-driver calls it (`SAY` in `savannah.js`). With a slope as short and narrow as the alloy ramps will be, 24 of 24 who came with the foot down went over, now none of 24.
- **What a card says has to work.** The red road wants 15 km/h round its hairpins and 35 between them; that makes 50 seconds, and your co-driver calls every hairpin 27 m before it. At the even 28 km/h it used to ask for she slides wide in every bend; with the kerbs the road had then, nobody got to the bottom like that.
- **Cards** have two or three short sentences, at most 40 words and one key, come up 60 to 70 m before the line and stand nine seconds, or longer if they are longer. The photographer's card waits until no other will wipe it away within six seconds, and comes again if one does.
- **The black soil** holds 100 s of rain until she crosses the line, however long somebody reads, and then 110 at most. At 150 to 165 everybody stuck who holds [A] or [D] until her nose points along the road.
- **Stars** are for whoever lost no points on the way. The pars are what a careful driver needs with time to spare, the stars what a quick one needs who makes no mistake; in the river it is walking pace, 15 to 25 s. They fit what stands now: with the crust, the rising water and the night they have to be set again.
- **The tall grass** (12) is a trial by day until the night is built: your co-driver calls the bends, and every time all her wheels leave the road it costs ten points.
- **[R]** sets her down on level ground everywhere, and on the wall the run goes on from the bench below.

Measured on 25 December 2026 on the Windows PC (`cost91.mjs`, 1280 x 800, best of ten, four runs, the lowest and the highest): camp 6.6 to 7.2 ms, plain 5.1 to 5.7, gate 5.2 to 6.1, black soil in the rain 6.2 to 6.6, ford 6.5 to 6.9, tall grass 6.1 to 6.5, foot of the wall in the rain 5.6 to 5.8, pass 6.1 to 6.3, looking back from it 6.2 to 6.4, the palm flat there was before the bay 5.7 to 6.0; the forest in the same runs 5.8 to 7.4. The same place reads up to 0.7 ms more or less from one run to the next; the graphics card itself says 1.5 to 2.8 ms for the road and 2.1 to 2.6 for the forest. Memory: 383 MB of arrays instead of 273, some 80 MB more on the graphics card. Loading takes 1.5 s longer than without the road in an empty browser (19.7 s, of these most for shaders), 1.2 s the next time (8.6 s).

How long it takes: a steady robot needs 407 s from the camp to the sheet with any of the three trucks. A driver made of code who does what the cards say, a fifth of a second late, needs 5:49 to 6:13 and stays on her wheels, if the other six trials of the plain are left out. With [W] held down it is 7 to 17 minutes, for somebody who steers badly 8 to 20.

Known: the wall is a question of pace (a steady robot, 60 climbs each, dry and wet: at 5 and 6 km/h it always got up, at 8 it went over in 3, at 9 in 6, at 10 in 15, nearly always with the Ninety; the star is for 9 and more); the ford can be taken at a run, as long as the water does not rise; at 60 km/h the gully still turns her over; a mound or a bank seen from a hundred metres is a little lower than from close by; the map on the pause page shows the plain in detail and the road as a line only; `plain.mjs trials2` now and then misses one of the four pictures, as it did before.

### 3.9 Speed: three grades of drawing

The owner played the first version with the road on a MacBook Air (M1 or M2) and wrote "lots of lag". There is no Mac here to measure on, but this PC has a weak graphics chip inside its processor (Intel UHD 630, a fifth of a MacBook Air's power): **`WEAK=1` in front of any browser check draws on that one.** Measured there with the chip's own clock at 1920 x 1200 (1600 x 1000 in Medium, 1280 x 800 in Fast), camp / gate / black soil in the rain / tall grass:

| | Camp | Gate | Black soil | Grass |
|---|---|---|---|---|
| Build 2026.12.25.4 | 76 ms | 68 | 79 | 67 |
| Medium | 38 | 35 | 40 | 38 |
| Fast | 23 | 21 | 25 | 21 |

| File | What it does |
|---|---|
| `grade.js` | The three grades (Fine, Medium, Fast) as a table, and `Pace`, the pilot: it guesses the grade from the name of the graphics chip, turns down the lines when the card is late and gives them back, and takes a browser that draws 30 a second to save the battery for what it is (how it decides since 28 December: 3.69). It takes the place of `adapt()` and `coarse()`. Whatever has distances or numbers reads them from `NOW` (`NOW.n` counts the changes). In the pause menu there is a button for it, and one for a line that shows the speed (also `?ms` behind the address): ask for a photo of that line when somebody says it stutters |
| `lean.js` | Lean doubles of the trucks. A truck is 280,000 triangles in 94 calls, with her shadow 540,000 in 169, and there were four or five of them in the picture: that was two thirds of everything. Now `mid` (68,000, sharp edges, glass and pictures stay the real ones), `lump` (the same with cloth, tyres and seats, for the lower grades), `far` and `dot`, and one mesh and four wheels for the shadow. What falls off her falls off them, dents and mud are hers, lit lamps stay the real ones |
| `send.js` | Rows of the ground's pictures that wheels have changed go to the card in one parcel through a buffer of its own. The usual way (`texSubImage2D` from an array, once for every row) lets the script wait on a Mac until the card has finished the last picture |
| `plain.js` | The ladder of squares (`LADDERS`) is as coarse as it can be without a gap; the rule stands beside it. Triangles smaller than a few pixels make the card paint each pixel two to four times. First it is worked out how much soil shows through the grass (`svHid`), then only what shows |
| `main.js` | The glow is worked out once at an eighth of the size (`spill`) instead of with 16 looks for every pixel |

**Loading.** Half of it was waiting for the driver to translate shaders, one after the other. Now `early.js` has the slow ones made as the very first thing, and they are translated beside the script while that lays the land; each of the six soils has a shader of its own (all six in one took Windows five to fifteen seconds); the trucks are built before the land, because theirs are the longest shaders of all; and the reflections are there before the materials are made, so nothing is made twice (`cold`, `compileAsync` in `load()`; whoever adds a lamp, a haze or a kind of reflection later on makes all of them anew). On a PC that was busy with other tests 71 seconds became 28; on the quiet PC Tanzania took 18.4 s where build 2026.12.25.4 took 22.5. What is left is arithmetic: 5 s for the land, 3 for the trucks, 2 for the crew. The next step would be to work out the land in a thread of its own. To find such a thing, wrap `getProgramInfoLog` and `getProgramParameter` before the page loads and write down for which program the script waits how long.

**Learned:** (1) In a shader for Direct3D a `texture()` inside an `if` makes the compiler work out *all* branches for *every* pixel. Say how far the next pixel lies (`textureGrad`), or take a fixed size (`textureLod`): then it can skip. The shadow map is looked up that way too, four corners first and the other five only at an edge. (2) What a buffer sends to a texture has to begin at a whole texel, or Direct3D silently begins at the one before. (3) Corners that melt together from both sides of a thin sheet have no direction left; `normalize()` of nothing is a white spark that the glow blows up. (4) Time single draw calls with `EXT_disjoint_timer_query_webgl2` round `renderBufferDirect`; the time a picture takes in the script says nothing about the card. (5) The numbers of the weak chip rise by half when the processor is busy with other tests: compare within one run.

**The border of the land** is no hedge any more: `hedge()` plants loose groves with gaps, `beyond()` lets the woodland go on behind them and thin out over some 500 m (the density inside is 40 to 57 trees and shrubs to the hectare; outside there were 3), and the cut banks in the hills are slopes now. The trees are asked for by squares of 70 m (`plots()` in `acacia.js`), and small shrubs turn into their pictures sooner than tall trees.

### 3.10 What gives way beside the road (`src/standing.js`)

The owner, after his first drive through Tanzania '91: "Poles, markers, flags, etc, can't get knocked down". Now everything beside the way that is thinner than a wrist, or empty, goes over and stays where it fell: the flags and boards of all trials, the poles of the slalom, the posts beside the bank, the sticks and the painted post at the ford, the banners on all three maps, the gate poles on the side slope of the trail, and in the west the bar and its drums. Trees, rocks, logs and termite hills stay solid. What stands round the circuit of the yard fell already (`trackside.js`) and keeps its own file.

- **One file owns them, one mesh draws them.** 138 things on the savannah, 9,372 triangles, one drawing call and one more for the shadow, of which only the stretch near the camera is drawn. All of them share one picture of 2048 x 1792, painted at the start in place of the four large ones there were. Each has a row of four texels in a small table: place and turn, how much its cloth waves and is turned about its pole, how far it bends. Only what moves is written there.
- **To put something up**, call `stand.flag`, `cane`, `pole`, `stake`, `gauge`, `board`, `drum`, `bar`, `banner`, or `put` with a shape and a picture of its own, before `raise()` at the end of `furniture()` in `main.js`. A trial of the road finds it in its `make(G)` as `G.stand`. `of` is the trial a thing belongs to, `pen` the points it costs in that trial. The head of the file says the rest.
- **How they fall.** A thing turns about its foot, away from the part of her that struck it, and outwards where a corner or a flank did; the quicker, the harder the blow. What cannot go over as quickly as she comes is carried along, foot and all, and a hard blow (over 14 km/h) throws it a little way. While she is over it she presses it down. It ends where some part of it lies on the ground as it runs there, or floats. A cane bends as it is whipped. The cloth of a flag swings round its pole until it lies flat beside it, in folds.
- **A flag she only passes** flaps in the wind of it, and what of its cloth hangs in her way is wiped along the side of the cab and swings back (`brush()`); it used to hang through the windows.
- **A banner** hangs on two poles. When one is down the cloth pulls the other one over, just as far as it has to (25 to 50 degrees), and what is too long lies on the ground. If she is under it, it slides over her bonnet and her roof. Its corners are worked out afresh only while something about it moves.
- **Drums and bar** are bodies in the solver of `loose.js` (20 kg, 14 kg). A drum gets the speed of the blow, topples, rolls, and lies still after a while; grass and thorns slow it down. A truck feels nothing but a hint: at most 0.12 m/s. In `world.trunks` a drum is `solid`, so that trucks go through it there and whoever walks goes round it, wherever it has rolled.
- **Nothing holds her up.** With flags, boards, poles and banners in her way she drives to the last bit as without them (`standing.mjs fall`). A board, a post, a tall pole or a drum leaves a scratch, no damage, and nothing falls off her for it.
- **Points** as before: ten for a pole of the slalom, the side slope or beside the bank, but only in the trial it belongs to. Start and finish flags cost nothing.
- **They stand again** after a new start; when their trial is begun anew (`again()`): at once behind the black screen, otherwise they get up as soon as no truck is within four metres and none of them is less than 14 m before her nose, but not what she has only just run over at the start; and once she has been more than 60 m away for 20 seconds and nobody looks there (`away()`, which the yard uses too).
- **Everybody** knocks them over: the convoy, the tank, the Dutch, a truck that slides along on its side, and a round of the gun that lands within 3.5 m. On its own rounds the convoy touches none of them (five rounds).
- **Sounds:** `voices/knocks.js`: a cane clicks (20 dB down after 40 ms), a board slaps, a tall pole knocks, a drum booms for four tenths of a second. Only measured, nobody has listened yet.

Drawing calls before and after, at the same places (1280 x 800): camp 667 and 596, slalom 245 and 216, gate 250 and 214, start of the palm flat 287 and 222, ford 239 and 217, beach 207 and 194; on the trail 492 and 459 at the start, 325 and 285 on the side slope. Triangles are the same within three thousand. A step costs 0.002 to 0.004 ms while nothing moves, 0.007 ms on average while the convoy drives its rounds. Script time for one picture at the camp, best of 300 with four other browsers at work: 9.2 ms before, 8.0 now.

Not there: tent pegs, because there are no tents (a peg lower than her bumper would be met by a wheel, that much works). The stakes at the ends of the bare bridge in the yard, 13 cm thick, are still only drawn. A cane that lies in the way is no bump for a wheel. Whoever walks passes through canes and cloth, as before.

### 3.11 Which way to go (`way`)

Asked for by the owner after his first drive through all of 1991 (measured: three trucks find every trial of the plain and the way back to the gate by the arrow alone; the script takes 0.09 ms a picture, the small map 0.07 of the page's time): "navigation hints might be good to have". Nobody has to read a map any more, and it should not look like a sat nav: an arrow, one plate before a turn, a word from the co-driver, wooden signposts, a paper map in the corner.

| File | What it is |
|---|---|
| `guide.js` | The net of all ways with its junctions, made from `world.lines` when the game loads, and the best way through it. Pure arithmetic. `netFor()` makes the one of 1991; the yard's is made in `pilot.js`. Everything is counted in metres: open ground costs 2.2 a metre and 10 for leaving a way at all, deep sand up to 7 on a way and three times that beside it, a cut bank 150, another trial's course 5 and against its direction up to 8, turning right round 26. A way that is moved, added or taken away needs nothing done here |
| `trials.js` | Says where to: `next()` (what somebody has clicked on; or the open trial that is nearest **by way**; or the gate; on the road the next in the row) and `hint()`, the arrow. `choose(n)` is the click |
| `pilot.js` | What one sees and hears of it: the plate, the co-driver's words, the number over the goal, the clicks on the map, the arrow of the log yard |
| `mini.js` | The small map: the sheet of the pause page without its names, and the country behind the gate drawn in the same hand |
| `signs.js` | The signposts. `signposts()` finds out by itself what lies behind every arm of a junction and where a post can stand |

How it works:

- **The arrow** points at a place up to 25 m ahead **on the way**, nearer where the way bends or a bank stands beside it (`sight()`, `room()`), so whoever drives straight at it stays on the way. Above 30 km/h it leads into a turn earlier and may cut the corner by up to 5 m where the grass is open; before that whoever never let go of [W] drove past the flags of the first trial. It shows how things will be in a moment (`soon()`): she is turning already, and her front wheels tell how that goes on. Without it everybody who followed the arrow weaved, and some went over.
- **A course counts in one direction only.** So the way leads to a point 13 m before its line, or 26 m before it if she comes from the wrong side; from close by and askew it leads her away first (`through()`, `lost`). `through()` follows the arrow in thought, bend by bend, and once the arrow points straight at a line it does not take that back for a trifle.
- **Over open ground** she is only sent where the way round would be silly, 70 m at most, never over a cut bank or through deep sand, past the trees, and on to the road early enough for a run at the river. Up to 9 m beside a way with nothing in between she counts as on it (`open()`), or the arrow would swing between way and grass. A short cut is priced from its far end, so that it costs the same all the way there.
- **A turn** is only what needs a decision: a bend is none, and neither is an end that goes on as another way. The plate comes from 45 m on, "Turn round" when she has looked the wrong way for a second.
- **The co-driver** says a turn once, 40 to 16 m before it, through `chat()`, which has a third number now: for how many seconds that is still worth saying. Never during a trial, over a card or over points, and it never pushes anybody else's words out.
- **The number over the goal** is drawn by the page, not in the scene. Eight times a second a line is drawn to it through land, trees, rocks and trucks. [Tab] takes it away.
- **The small map** is moved ten times a second with a transform and slides in between by itself. [N] switches it, `ct-mini` remembers; on a gamepad and a Steam Deck a **short** press of View (held, it is still the rescue), and a row to tap. [M] stays the sound.
- **The signposts** are one mesh of some 1,000 triangles. A board never sends anybody through a course the wrong way or down into the river of sand, and no post stands where somebody else would read a wrong arrow on it. To let them fall: `for (const [name, w, h, f] of pictures(L)) stand.paint(name, w, h, f)`, then `for (const p of L) stand.put('board', p.s, p.d, p.parts, { yaw: p.yaw, h: p.h, pts: p.pts, r: 0.5, flat: true })` with `L = trials.signs()`, and leave out `raise()`.
- **In the log yard** there is no arrow until somebody clicks on a name of its map. It keeps to the ways there, for beside them lie logs and stumps, and to the easy ones: twister, bog and steep climbs are for those who look for them. On the trail nothing of all this.
- **After changing a way, a trial or the ground**: `node tools/test_guide.mjs` first (a minute, no browser), then `arrow` and `back` of `guide.mjs`. Both read ways and trials from the game itself. `guide.mjs` also knows the parts `pads`, `deck` and `sizes` (a gamepad, a Steam Deck, windows of several sizes), and `N=4,5` drives to some trials only.

### 3.12 The dry river, sixty metres of sand, and the air in the tyres (`sand`)

The owner, after driving all of Tanzania '91 for the first time: "the sand traps can all be defeated with a high entry speed, so we might want to make the river larger" and "I never used the air down feature because I never got stuck". So the river is a real one now, and [U] is the key to it.

**The rule: no truck gets across on hard tyres by speed alone.** On soft ones she floats, also after a stop. `node B/sand.mjs 8093 table` proves it. With the keys, W held down, how many metres of the 61 her nose gets, or how many seconds from the near foot of the bank to the top of the far one (25 December 2026; with somebody who starts crooked and steers a fifth of a second late the numbers are the same to within a few metres and a second):

| | from a stop | 20 km/h | 35 | 50 | 70 |
|---|---|---|---|---|---|
| Discovery, 2.2 bar | 8 m | 10 m | 19 m | 22 m | 33 m |
| 110, 2.2 bar | 8 m | 10 m | 20 m | 23 m | 34 m |
| 90, 2.2 bar | 8 m | 12 m | 15 m | 24 m | 34 m |
| the one with the V8, 2.2 bar | 8 m | 17 m | 22 m | 33 m | 47 m |
| Discovery, 0.9 bar | 12 s | 11 s | 8 s | 8 s | 7 s |
| 110, 0.9 bar | 14 s | 11 s | 8 s | 8 s | 6 s |
| 90, 0.9 bar | 13 s | 9 s | 10 s | 7 s | 6 s |
| the one with the V8, 0.9 bar | 12 s | 7 s | 6 s | 6 s | 4 s, or on her side on the far bank |
| the tank | 11 s | 9 s | 7 s | 6 s | 5 s |

70 km/h is more than anybody reaches: with the throttle open all the way from the first metre of the road the three trucks come to the bank with 62 to 65 km/h and get 25 to 31 m into the sand, the one with the V8 with 84 and 42 m; from the gate back it is the same.

| File | What it is |
|---|---|
| `korongo.js` | The river as a plan: `section(d)` says for every metre across the plain where its two banks and its three channels are, `floor()`, `carve()` and `bed()` how high the bed lies and what it is made of, `FORDS` where wheels cross it (there the banks are worn down to ramps and the gravel is mixed under), `ISLAND`, `WELLS` (elephants dig for water), `PATHS` (prints of animals), `STRANDED` (whole trees that the tyres feel), `riverside()` (what grows along it, with dice of its own). `old` is the ditch it was before: the plain, its trees and those far outside were sown round that one and stay where they were |
| `drift.js` | Roots, limbs and sticks of what the flood has left. They go into the meshes of `logs.js`: triangles, but not one drawing call |
| `air.js` | The air in the tyres: the key, your co-driver's round from wheel to wheel (`valves`, a job like those in `crew.js`), the gauge above the clinometer, what is said and when; since 3.30 also the heat, the bang and the spare wheel |

How it works:

- **Why speed does not help** (`sand` in `soil.js`). A tyre at 2.2 bar presses with 2.2 bar, wide or narrow (`even`), and sinks to 15 cm; at 0.9 bar its print is two and a half times as large and it sinks to 5 or 6 (`spread`). Whatever lies in front of it has to be thrown aside, and that costs half its weight times speed squared (`fling`), while the faster she goes the higher she skims (`skim`). Together that brakes her at half a g at any speed, as the gravel beds beside steep motorways do with runaway lorries. Whoever touches one of these numbers runs `table` again.
- **Wheels that race dig** (`dig`, `spun`). The walls of the hole are loose and hold nobody back (`hole` in `vehicle.js`), but her axles come to rest on the sand between the wheels. `clear()` in `soil.js` shovels that away and leaves a slope: with [U] as well as before the ladders go down, or a deep hole would keep her off them.
- **Never the end.** From everywhere in the bed [U] alone gets her out, or [B] on hard tyres, six metres at a time (some nine layings and six minutes for all of it), and nearly everywhere [Q]: from the road the cable goes to the first tree of the island and from there to the one beside the far ramp (five minutes). The support crew is the last one.
- **[U] always does what helps.** On firm ground it lets the air out or pumps it up again; in the sand it lets it out and digs her free, and on soft tyres it only digs. Pressed while she rolls, it is kept in mind until she stands. The same key again, or driving off, and the tyres stay at what they are. Nine seconds to let it out, twelve to pump it up, seventeen with the shovel. It is an order like [Q], [B] and [J] now (`ORDERS` in `main.js`), so it also works on foot and waits its turn.
- **What your co-driver says**: some 35 m before any deep sand, once; when she sinks; when she only digs; on firm ground again, unless rock or mud lies ahead (3.30). When the convoy stops at the top of the bank and lets its air out, a hint to do the same.
- **Trial 4** starts its clock at the flags on the near bank. Whoever stops before them and presses [U] has full points and the star with a little care (10 to 14 s, par is 17); whoever sinks in first loses about half.
- **The price on firm ground** is in 3.30 now: it was too small.
- **In the rain** only the skin of the sand gets wet, what is under it stays loose: a run carries hard tyres as far as when it is dry, the one with the V8 ten metres further, and nobody across.
- `node tools/test_road.mjs same` has two rows of fingerprints now: the plain up to s 186 and from s 317 on, which must stay what it was in build 2026.12.25.4, and all of it with the river.

What it costs, against build 2026.12.25.4 with the same camera: in the bed, on the island and looking along the river 70,000 to 100,000 triangles fewer, from the camp and the two banks 19,000 to 38,000 more (of 1.1 to 2.4 million), at the gate the same; five drawing calls more at the most; no difference in milliseconds that stands out from the noise. The driftwood is 15,000 of them. The plain takes a quarter of a second longer to work out on the PC (2.9 to 3.2 s in Node).

Known: driven over the brink of a cut bank at speed she lands on her nose and may roll, there as everywhere; above 75 km/h on soft tyres she may roll over on the far ramp; the tank does not care about any of this; the herds may stand in the bed, and it is them who go away.

### 3.13 What the land does when she drives over it: dust, grass, bushes (`feel`)

Asked for by the owner on 25 December: "If I floor it, there should be a puff of dirt and dust. especially in the bowler. I should see the grass get pushed down in front of the trucks and lay down behind them before it slowly stands back up over a min. ... if I clip a bush that the branches get pushed a bit before I knock it out". All of it works on all three maps, and nothing of it changes how she drives on the trail and in the yard, to the last bit.

| File | What it is |
|---|---|
| `dust.js` | What wheels raise, and why: the wake of a truck that drives, and the *work* of a tyre that spins, slides, stands locked or comes down from a jump. Colours by the ground (`KINDS`, `LUMPS`) and by the country (`under()`: red on the red road, pale on the palm flat) |
| `billow.js` | How a cloud looks and moves: up to 640 puffs, moved and sorted by the processor (0.07 ms), one drawing call |
| `bits.js` | Clods, torn blades, leaves, twigs: 2,000 small things, thrown once, one drawing call |
| `press.js` | The map of what has gone over the grass, and `LAID`, what a shader makes of it |
| `brush.js` | Bushes and ferns that give way, `SHOVE` and `BOW` for their shaders |
| `feel.js` | Asks once who moves, and calls the last two |

**Dust.** `P` in `truck()` is the power that a tyre loses to the ground, in kW: its force times how fast it slips, a little more for one that grips (6 % of its speed) and for pulling away with the foot down. 1 kW at a wheel of the One Ten, 50 at one of the fast car; `q` makes 0 to 1 of it on a scale that goes by doublings, and rate, size, height, thickness and life of the puffs follow from `q`. Whoever wants more or less of all of it turns the 7.2 in there. Closed grass keeps its dust, green grass most of it (`turf`, `green`), on rock there is next to nothing, on wet ground lumps and a brown mist. In the yard it is three quarters as dry as on the savannah, on the trail 0.4, and neither has any once `world.wet` is past 0.6.

**The cloud.** Four heaps of lumps are worked out once as solids, with the light that gets into them from each of six sides, so the sun may stand anywhere (some 0.2 s while the game loads). For every pixel the shader knows how long the way through a puff is: the ground cuts it short, and so does the camera (nothing within 2 m of the eye counts, 3.6 m when it follows her). Beside a truck a puff thins out before it touches her body or a wheel (`clear`). What drives through a cloud pushes it out at her sides and draws it in behind her.
*What costs is the area*, not the shader: one screen full of puffs takes about 1 ms on the small Intel chip at 1280 x 800, three quarters of it for mixing colours four times a pixel. So all puffs together may cover 3.5 screens (`COVER`, less for a larger picture), and those nearest to the camera are left out first, a little more of each with every picture, or they would jump. That also keeps the truck in sight.

**Grass** (`press.js`). One square for every 25 cm: which way it was laid, how hard (wheel, belly, flank, boot), when, and how worn it is. The shader works out how far a blade has come up since: a third within nine seconds, all of it after 66, every blade at its own pace. So a square is written once, and only the changed pieces of rows go to the graphics card: two a picture for a truck at 25 km/h. After 88 s it is forgotten, before the clock of 255 steps comes round. A wheel wears it a little each time; after six runs it stays down for good, and a spinning wheel tears it out. What is under her now and right before her bumper the shader works out from where she stands (`uBody`, the three nearest trucks), for that has to follow her smoothly. Belly and axles hang 30 to 50 cm over the ground: short grass they only brush, elephant grass they lay down. On the savannah the map is as large as the land (16 MB, twice), on trail and yard a square of 128 m that goes round with her.

**Bushes** (`brush.js`). Everything within reach of a truck gets one of 16 places in a table: how far it leans and which way, how much it shakes, how flat it is. That is an elastic rod: pushed while she is there, then it swings (1.75 Hz for one a metre high) until it is still. In the shader every branch is moved out of her outline besides, to the side her foot of the plant stands on. All others cost one comparison: drawn five times over and measured on that chip, grass took 1.06 ms on the plain (before: 1.00) and 5.6 in the elephant grass (5.7), trees and bushes 1.1 (1.25). *Broken off:* one of 0.8 m at 38 km/h, one of 1.5 m at 24, one of 2 m and more at 12 (ASSUMED), if its foot is under her nose. It goes along on the bumper for a moment, is dropped and lies there until the next start. On the savannah a bush holds her (380 N and more by its size, and a knock of 190 N s for one a metre high that breaks): a large one costs 2 to 3 km/h. Not in glue and deep sand: there she has nothing to spare, and whoever steers badly stayed in the black soil of the road because of the thorns beside it (`road.mjs rough`). The thorns at the edge bend and never break. Ferns and leaves of the forest lean the same way as whole plants, and the boughs at its edge are pushed aside.

Traps: `i1.w` in `acacia.js` says four things now: 1 without leaves, 0 nothing, -1 to -16 its place in the table, below -99 that it lies there and which way. `grove.stale = true` has to be set when one of them changes, or the trees are only written down anew when the camera moves. Uniforms are handed over when a shader is made: what `press.js` puts into `sward.U` has to change the *value* there, not the uniform. Bending the lower half of a puff towards the eye, so that the ground does not cut it, brought it in front of her wheels: not beside a truck.

Not there: her lamps do not light the dust; a trunk still cuts a puff with an edge; a bush that lies is in nobody's way, and from some 66 m on it is not drawn; nobody has compared the rustle (`rustle` in `voices/metal.js`) by ear, it was only measured: as loud as a tree fern going down.

### 3.14 Weather that takes its course, and a day that never stops (`sky`)

The owner, after his first drive through the whole of 1991: "Weather should transition, not suddenly change" and "day time should move a bit faster. you can complete an area before even seeing sunset". What 3.3j, 3.7 and 3.8 say about the rain button, the black screen "An hour of rain later", a clock that stops at 10:30, an hour that belongs to the place and a convoy that goes home in the rain no longer holds.

| File | What it is |
|---|---|
| `weather.js` | The weather as a small state. `S.pour` is only the order; then `Weather.step()` moves two edges over the sky, `front` and `back`, neither with a jerk, and everything reads what comes of them: `cloud`, `hid` (how much of the sun is covered), `gloom`, `veil` (how thick the air is), `rain`, `first` (single fat drops), `wind()`, `wet`. `Bolts`: lightning, and its thunder 343 m a second later. `WALL`: the storm in the two skies. `Eased`: the trail, whose weather still belongs to the place |
| `bolt.js` | Lightning one can see: one drawing call for a second |
| `squall.js` | The storm of the first trial |
| `road/day.js` | The hour behind the gate, and between which metres it rains |
| `hours.js` | `PACE`, the moon, and `storm()`: what a storm makes of the hour's light |

- **A storm** comes from where the gusts in the grass come from (`from`; on the road from the west). Gusts, a dark wall on that side of the sky, a gleam in it and a rumble seconds later, the sun goes, some five fat drops a second, and then the downpour: 30 to 45 s from the first sign, 15 with the button. It leaves the same way, on the side it came from first, and while it still drizzles and the sun is lower than 40 degrees there is a rainbow opposite the sun. No number goes from nothing to all in less than three and a half seconds, whoever orders what (`FASTEST`).
- `S.cloud = 1` and `S.damp = 1` make it so at once: for black screens and for checks. `S.weather.clear()`: fair and dry. `S.weather.bolts.off`: no lightning, for whoever measures jumps.
- **Race the rain** (`squall.js`): the storm draws up when the day begins, waits as a dark sky with gusts and rumbling until she drives at the line, and breaks when she is there. Until this trial is won the black soil holds 42 s of the rain of the last nights (`HOLDS`), so it is soap at once; then twelve seconds of rain fall into it in one, up to 100, and after that two (`HASTE`). Who goes at once ends at about 100, who reads the card for ten seconds at 125, and both win with [W] held down, with all three trucks. After 45 s of waiting the Ninety sticks, after a minute the Discovery. When the try is over the storm moves on in 18 s, the sun dries the soil fourteen times as fast as usual and the ruts close (`mend()` in `soil.js`), all in view: after some 30 s the next try begins like the first. In the free roam the storm only comes when she stands before the flags.
- **The convoy** stays off that course as long as its storm is about (`closed()`): it waits beyond the river, or thirty metres behind the flags, and whoever is on the course already pulls over by five metres and lets her pass.
- **The day.** From 6:25 to sunset it takes three minutes, the golden hours half a minute each, the night 45 s, on the plain and in the free roam of both chapters. The moon hardly moves (ASSUMED), or it would drag its shadows round. Behind the gate it is the next morning, 6:48, and there the clock goes so that whoever needs as long as the pars allow (399 s: `Day` adds them up by itself, so new pars need nothing here) sees the sun go down over the lake at the banner. Who is slower meets the night; after it, and for whoever is quicker, the clock runs up to the pace of the plain until it is as late as it should be at that metre, so that hardly anybody comes to the lake at noon.
- **Clouds before she comes:** on the last hundred metres before the gate the storm of the road stands in the west; behind the gate it rains from the beginning until metre 200, and again from metre 552 (its first gusts blow in the tall grass, it breaks at the foot of the wall) to 796 (the sky opens over the pass).
- **Shadows** do not tremble: the sun on the sky runs evenly, but the light follows it in steps smaller than a texel of the shadow map (`SUN` and `sunDir` in `main.js`). Moved in every picture, every edge was worked out anew sixty times a second: that is six times as much to and fro.
- **The photographer** works from one degree above the horizon; that is all day but the 45 s of the night. In the dark he says so, once each night.
- **The trail**: how wet it drives belongs to the place, to the last bit; light, haze, wind, rain and sound follow the place with a lag of two seconds. The sun does not begin to turn before the shadows are gone.

Checks: `node B/sky.mjs 8093`, or one part of it: `plain`, `yard`, `trail`, `road`, `real`. Some sixty numbers of light, haze, sky, wind, rain, sound and wetness every tenth of a second over whole days: none may change by more than 5 % of its range in a tenth of a second. `SHOTS=1` takes rows of pictures of a storm. `node tools/test_convoy.mjs race`: the convoy wherever it is on its round when somebody races the rain. `plain.mjs first` plays the first trial as a newcomer does.

Known: the reflections in the paint are still taken anew only every 110 m, so there her colour can change by 3 of 255 from one picture to the next; nobody has heard the first drops yet, they were only measured.

### 3.15 The villages along the road, and who lives there (`village`)

In 1991 whole villages came to the road to see the cars. Now they do: a small village of the plain right of the start, eight homesteads (*rugos*) round the hairpins of the red road and fifteen more houses on the hills beyond the thorns, a fishing village at the lake, four baobabs at the river, and the pale blue train that has stopped on its bank left of the tall grass. 40 people, most of them where one passes: in their yards, on the hill above the hairpins, and in three groups on the bank beside the red road. 37 cattle, goats and hens.

| File in `src/road/` | What it is |
|---|---|
| `plots.js` | **Where everything stands**, as data, without three.js: `SHORE`, `PLAINS`, `RUGOS`, `BEYOND`, `STANDS`, `GROVES`, `FIELDS`, `PATHS`, `BAOBABS`, `RAIL`. A place has a middle (s, d), a turn and lists in its own axes: `plots` (houses and things), `folk`, `herd`. `lay()` works yards, field steps and paths into the grid (called at the end of `buildGrid` in `savannah.js`), `walls()` puts round things into `world.trunks` and makes `world.give` (3.24), `fence()` is what a hedge does to a truck (called first thing in `hold()` of `plan.js`), `built()` says where no shrub may stand, `worn()` where the grass is trodden away |
| `village.js` | The shapes: houses, granaries, hedges, thorn kraal, mango, baobab, bananas, fields, boats, nets, train. All of them out of dice, each in a fine and a coarse shape |
| `kit91.js` | What they are put together with. `Kit` collects corners, `Stock` keeps all pieces that stand still in **one** list of corners: when the camera has moved, only the list of triangles is written anew, so everything is one drawing call and one for its shadow. `stuff()` is the one material |
| `skins.js` | 23 pictures of 256 x 256 (mud, brick, thatch, cloth, hide ...), painted while loading, in one texture. They hold no colours, only light and shade and how much of the second colour of a thing shows |
| `folk.js` | What people and animals do, without three.js: looking up, turning, waving, running along behind their hedge, going in when it rains and at night, stepping aside, and the noises they make |
| `bodies.js` | How they are built, and the shader that moves them: one call for all of them, 28 numbers each in a small texture |
| `glow.js` | Two calls: soft shadows under people and things, and smoke, lamps and fires |
| `people.js` | Puts all of it into the game. `much` (0.25 to 1) thins it out, `cheer(p)` is there for a horn, `sound()` hands the noises over |
| `src/voices/folk.js` | Talk and laughter without a word, goats, cattle, hens, a cock in the morning, a radio with a tune of its own. **Only measured so far, nobody has listened to it** |

What to know before you change something:

- **Nobody is ever hit.** Everyone sees two seconds ahead where each truck will be and goes in time (`danger`, `escape`); whatever happens, `move()` puts them 0.75 m clear of the bodywork (`KEEP`). `test_village.mjs hit` steers a truck after every single one of them, from seven sides, at 12, 30 and 55 km/h: some 1,200 runs for each vehicle, nobody hit, the nearest 0.42 m. The tank never fires where somebody stands near the line or the end of it (`line()`, asked for in `gun.js`).
- **Nothing stands within three metres of a way**, nobody within five and a half. `test_village.mjs plan` says so for every way there is, so run it whenever a way moves.
- **The village at the lake moves as a whole**: change `s`, `d` and `turn` of `SHORE`. `front` is the low hedge towards the lap, where the thorn trees of the border make room so that one can see it; the thorns still hold a truck there.
- **Hedges** brake what goes in, and only that: at 30 km/h she stops with her nose in them and backs out again, at more than 45 she may break through. With a hedge that pushed back she was tipped over on the banks. The banks themselves are not much steeper than 45 degrees, and the steps of the fields a quarter of a metre: with fields twice as level she stood on her tail at 14 km/h.
- **The same dice for both shapes** of a thing, or it changes its form 25 m off.
- **Whoever plants more trees** asks `built(s, d)` first, or they grow through the roofs. The wild herds do it already (`shunned` in `people.js`).
- Colours are quiet on purpose. The first greens looked like plastic beside the acacias.

Measured on 25 December 2026 (1280 x 800, sixteen places, `village.mjs cost`): 2 to 7 drawing calls and 4,000 to 41,000 triangles, most of them in a yard and at the beach; with `much` 0.25 at most 25,000. On the small graphics chip of the processor (`WEAK=1`) a picture takes 1.3 ms longer on average, and up to 3.7 on the pass, of 37 to 55. The script needs 0.1 to 0.3 ms while the camera turns or somebody moves, and next to nothing otherwise. Everything is built in about a second while the game loads, and drawn once at the start: a kind that is drawn for the first time holds the graphics card up.

Known: the figures have no fingers and walk over steps in the ground without lifting their feet more; whoever is pushed aside at the last moment at 50 km/h jumps half a metre; bananas go down before her, but do not hold her; the faces are painted, and only close by; the train never moves off; there is no horn in the game yet.

### 3.16 What lies and grows on the ground (`litter`)

Stones, dead wood, bones, dung, termite chimneys, herbs, tall grasses with seed heads, aloes, ferns, reeds, and thin layers of gravel, cracked clay, dead leaves, short turf and hoof prints: one system for all of it, on the plain, along the road to Burundi, in the log yard and beside the jungle trail. Shapes and pictures are made by code.

| File | What it is |
|---|---|
| `litter/shapes.js` | 35 hard shapes and 26 that grow, each in a fine and a coarse version, as rows of two number tables |
| `litter/skins.js` | Nine pictures of 512 x 512 for layers, stone and wood: slope, light and dark, and in which order their stones or leaves thin out |
| `litter/where.js` | What lies where (`Strew`). Numbers only, so that Node can look at it. Squares of 16 m, each out of its own dice |
| `litter.js` | Draws it (`Litter`) in seven drawing calls, makes the lists for them, and does what the wheels do to it |

How it works:

- **One call for many shapes.** A corner of a mesh knows only its number. What it looks like it reads out of the table, from the row its thing names, so one call draws a skull beside a stone beside a branch. The calls: hard things fine and coarse, plants fine and coarse, layers near and far, shadows.
- **Where**: `cell()` asks the maps of the savannah (grass, green, black, sand, rock, burnt, road), the zones of `road/plan.js`, the slope, the trees, and the ways and courses themselves. If somebody moves a way, a trial or the river, it follows. Large things have places of their own (`found()`): 37 fallen trees, two of them pushed over by elephants and one in sight of the camp, 30 stumps, some 50 chimneys, 34 boulders, the bones of four buffaloes.
- **Room for houses**: push `[s, d, radius]` into `world.swept` while the page loads, or call `litter.sweep(s, d, r)` later. Nothing lies or grows there then, large things included.
- **What is felt** (in 1991 only): from 12 to 35 cm it lifts a wheel, as a log of `addLog()` that is in the world only within 11 m of her. What is higher stands in `world.trunks` (`litter: 1`) and stops her; the herds go round it (`shunned()` in `bush.js`). Nothing hard within 2.5 m of a way, a course, the convoy's round or the straight line from the camp to a board and from one trial to the next (`lanes()`), on black soil, in the ford, in the gully, or where grass would hide it. In the yard and on the trail nothing is felt: they drive as ever, to the last bit.
- **Wheels and belts**: small stones jump away, branches crack and lie flat, gravel crunches (`W.grit`, for `hear.js`), plants bend with the grass and its map of what is pressed. A new start puts everything back.
- **Layers** are drawn after the ground and before all that stands on it (`renderOrder` 6.2 to 6.4; the ground has 5) and only pretend, for the depth, to lie a few centimetres higher. Near her they are cut into pieces of a metre that follow the ground. From 15 m on they follow it as `plain.js` evens it out: `groundSeen()` is a copy of that, so **whoever changes `wide` in `plain.js` has to change it there too**.
- **The haze** now stands in three places: `ground.js`, `grass.js`, `litter.js`.
- **`litter.much`**, 0.25 to 1, thins it out and lets it end nearer: for slow machines. What is felt always stays in sight.
- `bend()` takes what was laid out along `s` and `d` to the curves of the jungle trail. There are no layers there, because the trail has no map of heights that a shader could ask by x and z.

Measured on 25 December 2026, with several other programs running on the PC, so the graphics card was asked itself (timer queries, middle of 24 to 80 pictures at 1280 x 800). On the small Intel chip (`WEAK=1`) it adds 0.7 to 3.5 ms to pictures of 39 to 51 ms, on the PC's own card 0.2 to 0.4 ms. It is 13,000 (black soil) to 38,000 triangles (the wood before the ford) in 7 calls on the plain and the road, 2,000 in the yard, 3,000 in 5 calls on the trail. The lists take 0.2 to 0.7 ms and are made anew only after 30 cm or one degree; at rest it is 0.02 ms. A square takes 1 to 4 ms, six of them a second at 36 km/h. Loading: half a second for the nine pictures, a tenth for the rest, shaders not counted.

Known: stones and limbs give a jolt (up to 5 g at 30 km/h) but never do damage, because logs in the ground do none; a fallen trunk stops her like a wall, also the tank; in the yard and on the trail things are as good as air, so no stone there is higher than 12 cm, and thin limbs crack; who drives fast and looks for it sees small things grow in 25 to 45 m ahead; hoof prints and gravel lie on the ground as pictures, a wheel does not feel them (but hears the gravel).

### 3.17 Slow ground: twisters, walls for the cable, logs (`hard`)

The owner, after the first drive through all of Tanzania '91: *"The trials sections with the logs aren't very hard, we should add more stuff there like axle twisters, ledges that require winching."* So there are now places where speed does not help. Every one of them can be done by a beginner who does what your co-driver says, and every one has a way round.

| Place | What it is |
|---|---|
| Yard, the twister (`TWISTER`, way `twist`) | 18 holes and heaps over 26 m, left and right in turn, 25 to 50 cm between left and right, five of the heaps with a root across. Signpost TWISTER, on the map |
| Yard, the middle climb (`MIDDLE`, way `logs`) | Logs of all thicknesses and more crooked than before, ten metres that lean 6 degrees to the left, a heap of five logs higher than her belly with room to get past on its left, two loose logs |
| Yard, the steep climb (`RUT`, `BANK`) | A rut like a V, 50 cm deep, that runs across from right to left: keep it between the wheels. Then the slope that no truck climbs (it never could), a landing, and across it a loading bank of trunks, 90 cm. A tree at the twister and one on the crest are there for the cable. One cable goes from the slope to the tree on the crest and brings her up all of it. The easy climb is as it was |
| Plain, trial 8, The waterhole (`PAN`) | The same as the twister, in dry cracked clay: 27 m of holes and heaps, left and right in turn. Par 35 s, and faster than 15 km/h costs ten points every 1.6 s (`slow` in `trials.js`): with the foot down she gets through in ten seconds without a scratch, and nobody shall be better off that way. It lay further to the left until the river grew over its start; now its way leaves the red road on top of the bank and comes round in a wide bend, and the line stands where it runs straight, or the arrow cannot lead anybody up to it |
| Plain, trial 9, The step (`SILL`) | A sill of rock, 99 cm, with a whaleback of granite behind it and an acacia for the cable. Par 130 s; driving round it costs 30 points. Right before a wall your co-driver says nothing about the air in the tyres (`wall` in `air.js`), although there is sand |
| Road, trial 14, The wall (`HIGH`) | The sixth of the eight ledges is 97 cm now instead of 25, right above the last bench, with a candelabra tree 11.6 m behind it. Round it on the left: 30 points. Par 200 s instead of 120, star 130 instead of 75 |

Trial 2 stays what it is, the fast one. The two new ones stand behind the photographer, so that nobody's trial changed its number on the plain; on the road all of them went up by two.

| File | What it is |
|---|---|
| `rough.js` | The tools, pure arithmetic, for both maps: `bumps()` heaps and holes, `rut()`, `grade()` other heights for a piece of a way, `wall()`, `pile()`, `lie()`, `loosen()` |
| `slow91.js` | Where the slow places of 1991 are and how high; `savannah.js` and `road/plan.js` call it while the land is built. The two lanes stand in `PATHS`, at the end of `WAYS`; plants and boulders are sown round `OLD`, the ways without them, or all of them would have come out elsewhere |
| `brink.js` | The broken edge of a wall of rock as one sees it, one mesh each, with the material of the boulders |
| `steps.js` | Your co-driver at these places: what is said, which tree the cable goes to, [Q] on the screen, and the loose logs drawn where they have rolled |

What was learned, by trying some thousand runs in Node:

- **Heights alone stop nobody.** A step in the grid, however high, is climbed by every truck, or she goes over backwards. What holds her is round bars one above the other (`addLog`), nearly upright, with level ground before them. 18 cm of mud or sand at the foot take her run-up; with half of that the One Ten still got up in one run of six, always at 10 to 16 km/h from ten metres off: slower her wheels stop her, faster her bumper does. The earth behind the bars has to rise at 45 degrees (`ramp`), or its edge throws her over when the gas is on.
- **The cable has to pull upwards**: the tree stands 11 to 15 m behind the edge on higher ground, and the strop goes round it at 1.25 m (`grip`). With the usual 0.85 m, or a tree on the same level, she hangs.
- **Ladders under her wheels before a wall** give her the grip to climb it and fall over backwards, so `ladders()` in `main.js` says no there and names the cable.
- **The lock does not help when two wheels hang**, one on each axle: the axles are open. She needs a little way on her. That is what decides over a twister, and why `test_slow.mjs` drives at 5, 6.5 and 8 km/h, on the line and 30 cm beside it, a fifth of a second late. The shapes were bred like that: patience has to get through every time, no lock hardly ever, speed seldom.
- **A single line is just too weak for the bank** now and then (36 kN). Your co-driver sees that and says how to lay it double.
- **A piece of way that begins across another one** needs `ease` in `grade()`: the way round the bank began with an edge of 30 cm across the slope, and that turned the One Ten over on the cable.
- `loosen()` makes a beam roll in a shallow hollow under the tyres: `touch()` in `vehicle.js` asks a log how fast it moves (`vel`) and tells it the force (`feel`). Logs without that take exactly the old numbers.

**Hard, but fair?** Measured on 25 December 2026 (`test_slow.mjs`, three trucks, on the line and 25 to 30 cm beside it):

| | Low range and lock, 5 to 8 km/h, steering late, some with nothing but the key [W] | The same pace, lock open | Lock in, at 15 km/h or with a run-up of 25 |
|---|---|---|---|
| The twister of the yard | 54 of 54 get through, 42 at the first go | 0 of 36 (4 and 8 km/h) | 15 of 36; 17 go over |
| The waterhole | 88 of 90 (five vehicles, 5 to 8 km/h, hands a fifth of a second late), 85 at the first go | every second one stands (5 and 6 km/h) | one in ten goes over at 16 to 25 km/h, and it costs points |
| The middle climb, past its heap | 6 of 6 | 0 of 36 | 25 of 36 |
| The rut, between the wheels | 6 of 6 | 12 of 36 | 32 of 36 |

| | Alone, 90 runs of the three trucks, 4 to 35 km/h | On the cable, nothing but [T], from four places | With the foot on the gas |
|---|---|---|---|
| The bank in the yard, 90 cm | nobody gets up, 2 go over | all, 27 to 36 s, leaning 36 degrees at most | 24 of 24 |
| From the slope below it, one line for both | nobody gets up the slope | all, 85 to 113 s; twice in 21 the line had to be laid double for the bank (126 and 133 s) | there your co-driver says "no gas" |
| The step, 99 cm | nobody, none goes over | all, 29 to 39 s, 31 degrees | 24 of 24 |
| The high ledge, 97 cm | nobody, none goes over; the same in the wet | all, 29 to 37 s, 41 degrees; the same in the wet | 24 of 24 |

The Bowler and the tank drive through both twisters at nearly any pace. The Bowler stands before the walls like the trucks; the tank climbs them and falls over backwards, so it is told to stop before it gets there. On the cable without gas both come up everywhere (Bowler 31 to 38 s, tank 41 to 51). `slow.mjs` plays all of it in the page: the step takes a beginner 1:01 to 1:33 from the board, in real time 82 to 105 s; the whole wall 2:35 to 2:45; the steep climb 2:15 to 2:25.

**What it costs**: no draw call more in the yard (the logs stay one mesh); on the plain one for each broken edge in view, and one more for each of its shadows; 5,750 triangles for the step and 4,200 for the high ledge. Right before the step it comes to 3 draw calls of 283 and 13,500 triangles of 1.08 million. Loading takes 0.2 s longer.

**What stayed the same, to the last bit**: how all five vehicles drive on the trail; the yard outside the three lanes (`test_yard.mjs`, 3.5 % of it changed); the plain outside its two lanes (`test_road.mjs same`); the road outside 10 m round the high ledge.

Known: the way round the bank is a slippery climb that wants a run-up. In the waterhole the lock only decides at a walk: at 8 km/h she rolls through without it. The heads of the files in `road/` still count the trials from 8 to 14.

### 3.18 The bay of Lake Tanganyika and the last lap (`lake`)

The owner found the last lap useless with the banner straight ahead, and the lake a sheet of water with a flat shore. Now the banner stands at the far end of a bay, and the last lap is the only way there: 550 m from the end of the red road, round an arm of the lagoon full of reeds, over fallen palms, through its outlet (30 cm), past the place for the village, up a dune of soft sand, along the open lake and round a point of granite. From the hill one sees all of it, the banner too, across the water.

| File | What it is |
|---|---|
| `road/shore.js` | The bay as data and arithmetic, no three.js: `COAST`, `LAGOON`, `OUTLET`, `WAY` (the last lap, end of `LINE` in `plan.js`), `ROCKS`, `VILLAGE` (s 1570 to 1648, d 45 to 84, kept free for the fishing village of `plots.js`), the land (`up`), what lies on the way (`lay`, `lean`, `TRUNKS`, `DEEP`), what grows (`planted`), boats, nets, leaning palms, stones and reeds as lists, what a truck runs into (`solids`), how long the waves need to every place (`waves`) |
| `road/water.js` | The lake: one mesh of squares, fine at the water's edge, the mountains of the far shore in the same mesh, one draw call. The shaders of the waves, of what the ground makes of the shore (`SHORE`, a piece for `plain.js`), the wake behind her, the lamps on the water, and `wash()`: the waves smooth tracks |
| `road/strand.js` | Boats, nets, palms that lean or have fallen (one mesh, a fine and a coarse version), reeds and stones (instances, two shapes each). `much` (0.25 to 1) thins reeds and small stones |
| `voices/surf.js` | The surf, in step with the waves one sees, and its roar from afar |
| `road/lap.js` | The trial: flags at 1,318 and 1,770 m, 64 s, a star for 45, what your co-driver says where |

How it works:

- **Metres.** `W.lines.west` now runs to 1,823 m and there is no `W.lines.lap` any more. `GOAL` in `plan.js` means: so many metres before the end of the way. `trials.goal` is a place with a direction, `trials.beyond(s, d)` says how far behind the banner and beside its middle something lies, `trials.place(m, v)` the other way round.
- **Short cuts** end in mud, in deep water or on rock. She can wade slowly through 1.4 m, but that takes longer and leaves the course (20 m to either side, then the clock stops).
- **Once more**: behind the last flags [R] takes her back to the first ones for nothing, and the sheet at the end has a button for it. The best time counts.
- **The banner** lets her through anywhere within 9 m of its middle when everything is done, and says so when she has passed beside it.
- **One wave** every 4.4 s (`PERIOD`). The sea map (320 x 320, half floats) holds how high the ground lies and when a wave gets there; the front of every wave, its foam, the wet sand behind it, the sound and `wash()` all go by that. The bay lies in the lee and has hardly any.
- **Firm and soft**: sand the waves reach and sand that wheels have pressed is `strand` in `soil.js`, firm. Beside the way it is soft, at the outside of the bends it is banked and pressed: with soft sand there, whoever came too fast lay on the roof. The dune is the one deep place.
- **What a late driver needs**: whoever holds [W], turns the wheel a fifth of a second late and slows down where your co-driver says *slowly* gets round in 17 of 18 tries (Node, three trucks), without slowing down in half of them.

Measured on this PC while seven other builders used it, so only the differences count: the lake costs 22,000 triangles in one call, what stands on the shore 11,000 to 28,000 in four (one more for shadows). On the small Intel chip (`WEAK=1`) lake and shore together take 1 to 3 ms of 40 to 46. The longer land and the lake take 30 MB more memory (413 MB of arrays instead of 383) and about 15 MB more on the graphics card; loading takes about one second longer here, half of it for the land and half for water and shore. The land now has 8,751 rows: a graphics chip that takes no texture larger than 8,192 (some phones) cannot show it.

Known: the wave that comes in is drawn, she does not feel it; the surf was measured and never heard by anybody.

### 3.19 She who minds the border (`rhino`)

The owner: "Maybe a rhino should follow your truck around the border and if you try to leave the area it smashes into your truck with its horn and sends you knocked back". Only in Tanzania '91. A black rhino, 1.5 m at the shoulder, lives just outside the edge. Far off she grazes; within 26 m of the edge she walks, trots or gallops along with the truck, further out than it and a little ahead; whoever stands before the edge is looked at, snorted at, and sees her paw the ground. Whoever goes over it is charged at up to 45 km/h and thrown back into the land.

| File | What it is |
|---|---|
| `warden.js` | What she does, without three.js: her trail, whom she sees, when she goes, the charge, the blow, what she does with people on foot. All numbers one may want to turn are in `SHE` at the top, in `trip`, and `want` in `shove()` (how fast he is sent back) |
| `rhino.js` | How she looks and moves (rings along her outline, all of her pose worked out in the vertex shader, one mesh with three sizes in it), her dust, leaves and clods, the jolt of the camera, the lines of your co-driver |
| `voices/rhino.js` | Nine sounds. Only measured, nobody has listened yet |
| `hold()` in `road/plan.js` | The last thorns behind her |
| `pierce()` in `dents.js` | A hole where a horn went in, four at most, on all trucks |

- **She judges by what a driver can still do.** As long as he could brake or turn away in time (5.6 m/s2) she only looks. So nobody is touched who stops a metre before the edge or drives along three metres from it. While a trial runs she waits until somebody is 2.6 m past the edge; after every blow she is less patient, by 0.9 m, for 45 seconds.
- **The blow is real physics**: up to 5 g for a tenth of a second where the horn goes in, then she drives on with all four legs and lifts, until he moves at 6 to 7 m/s; tyres and ground do the rest. Further out than three metres she pushes harder. If he still stands outside she comes again. **One thing is not real**: for 2.8 s a hidden hand (`steady()`) keeps him from going over, in 19 of 20 blows. Without it about every third truck lay on its side, because the ground there is rough and the grass deep.
- **Whom she only threatens**: people on foot, a truck with your co-driver outside beside it, one on a cable, one on its side. She stops more than three metres off in a cloud of dust. Whoever is on foot goes four metres back, whether he wants to or not (`steps()`, called by `walk()` in `main.js`). The convoy and the two trucks never come nearer to her trail than 16 m. The tank is too heavy: she bounces off, tries it once more, and lets it be. Shells: she is out of the way in time, like the herds.
- **The photographer** takes her picture if truck and rhino stand still beside each other for 3.5 s on the plain, once a day. Whoever orders a picture does it before the physics (`pictured()`), never while a picture is being drawn: that stopped the game.
- **Out of sight she may be somewhere else at once, in sight she only walks** (`leap()`, `seen()`). That is why she can keep up with a fast truck. If she ever seems to jump, look there.
- **Her trail** is worked out once, at the start: round every trunk, before the bank of the railway, with a gap of twenty metres round the people who stand on the slopes. **Whoever builds, plants or puts people outside the edge** runs `test_rhino.mjs trail` afterwards; **whoever lays a course near the edge** runs `test_rhino.mjs courses`.
- **The last thorns** hold low, near her middle, higher once she leans over them, and give way on slopes: held anywhere else trucks went over, up to 29 of 192 in the hills, now none. `wide()` and `thicket()` are untouched. Where the beach begins `wide()` swings out by 200 m, and nothing holds anybody there.
- **An empty hole is `Vector4(0, 0, 0, 0)`.** The fourth number of a new `THREE.Vector4()` is 1: with that every dent on every truck was painted over with a black and white blotch a metre wide.
- **Courses near the edge**: none has to be moved. The palm flat runs closest, 4 m from it.

Measured on 25 December 2026. Blows without a browser, 17 places, 7 to 58 km/h, forwards, backwards and at an angle: 145 of 146 trucks that left were met, 1.5 to 1.9 m past the edge if they were slow and 2.8 to 3.7 if fast, and thrown back by 6 m as a rule (0.8 to 14); 3 ended on their side, nobody was left outside, nobody got further than 75 m from the middle; 7 to 8 points of damage a blow. She has 5,936 triangles from close by, 1,560 from 13 m and 552 from 44 m on, her shadow at most 1,560, in two drawing calls. With her in the picture it took between 0.4 ms less and 0.4 ms more on the small chip (`WEAK=1`, of 18 to 23), between 0.3 less and 1.1 more on the PC's own card (of 8 to 10): no more than one run differs from the next. Her mind takes 0.06 ms of script. Laying out her trail takes 20 ms while the game loads.

Known: at 60 km/h with the foot down some trucks go over on the slopes of the hills before she has reached them; whoever drives fast along the edge leaves her behind and meets her only when he turns out; in thick grass one sees her back and horns, not her feet; on the right before the beach, where people stand on the slopes and her trail has gaps, she comes later than elsewhere, and met somebody fast 9 m out.

### 3.20 What five fresh pairs of eyes found (build 2026.12.25.6)

Five testers who had never seen the joined version drove it on Christmas Day; each report came with proof and, mostly, a tried repair. What is worth knowing afterwards:

- **The simplified trucks** (`src/lean.js`), which one sees from 5 or 6.5 m on, so in the normal camera always: `REAL` lists what is never poured into them (the film of dust on the glass made a white windscreen on Medium and Fast). They are poured in the axes of the shell, heights from the ground, because the shader of mud and dents counts so; in the axes of the body everything sat 95 cm too high. The co-driver's door stands last in their list of triangles and is left out while the real one swings.
- **A day is kept from the first trial on** (`keep(0)` in `trials.js`, version 3 of the record; 1 and 2 are still read). There are fifteen trials now; `trials.list` and the sheet count them, the best sum of older days is converted.
- **The last lap** has a best time for good (`ct-lap-91`), shown beside the running clock; 0:45 is the star, every second more costs two points. `par` is only for the clock of the day (`day.js`): without it every hour on the road becomes NaN.
- **The arrow** looks no further than the next gate in the slalom, leads back to a trial that was broken off, never contradicts the plate beside it, and in the free drive with everything done there is none.
- **Words are left standing**: a result (`S.big`) is not wiped by hints; "Go!" is only said into silence; after the crew has helped, nothing old stands there.
- **Fishing nets fall** (`fence()` in `standing.js`, `nets()` in `strand.js`): something wide that is drawn elsewhere can ask such a fence how far it has gone over.
- **Plants** are sieved at the end (`sieve()` in `plan.js`): nothing grows in the lagoon, on the railway or on a pole of the slalom. Yards are swept (`W.swept`). Crowns fade from their fine shape into the coarse one (`acacia.js`).
- `tools/browser/newcomer.mjs` checks what a newcomer stumbled over: slalom by the arrow alone, results that can be read, a day kept on the plain, the warning before the gate, the way back to a trial.
### 3.21 The rhino's voice, the old white one, and a fist on the roof (branch `roar`, Christmas 2026)

- **Voices** (`src/voices/rhino.js`): built after what was measured in eight films of rhinos on YouTube (only numbers were taken, no sound). A snort swells for a quarter of a second, is 0.4 to 0.6 s long, has its weight at 250 to 500 Hz (12 dB less at 1 kHz, 20 less at 2 kHz) and flutters 45 to 53 times a second. The old one began at once and was as bright as steam. New: `rhgrowl` (a voice at 210 Hz), `rhsqueal` (from 340 to 1,000 Hz, held for two seconds: how she calls), `rhbellow`. `size` makes any of them deeper and slower.
- **The old white one** (`src/elder.js`): only for whoever sits in the tank, which she bounces off. She squeals, somebody bellows far out, and he comes: twice her length, white, red eyes, 54 km/h. He throws eight tonnes back some 20 m, two metres high, and it comes down on its tracks (`steady()` of hers sees to that). "Pick on someone your own size!" is his line. Whoever backs out in time is left alone. He is drawn by `rhino.js` with her body, her textures and her shader (`size`, `pale`), and is only made once a tank is there. Nothing in any text says that there is a tank.
- **A fist on the roof** (`src/nerves.js`): the speed, more for rough ground, jumps and dents add up to how much your co-driver has to bear. Over 62 "felt" km/h (50 on a road is about 57) the patience runs out. Since 26 December in two manners. **Outside** (on the wing, on the step, out of the turret) a fist on to the bonnet or the roof, with a line that gets angrier over three levels. **Inside** no fist: "codriver complains about speed while inside the car"; there it is a rally co-driver who calls (`CALLS`), the later (over 79) and the louder the worse it gets, by what has happened: "YOU ARE BREAKING THE CAR!", "LISTEN TO MY CALLS!", "TRIPLE CAUTION!" are the owner's own words. After 40 s of sensible driving one level is forgiven. Not in the practice drive, not while there is work to do.
- Check: `tools/browser/rhino.mjs [port] elder` and `fist`.

### 3.22 Back on her wheels with her own winch (`right`)

The owner: "can we add self recovery if you flip? I should be able to pick a winch point from preset locations on the vehicles and go find an object to winch myself over from". So whoever lies on her side or on her roof can get out ([E]) and do it: the hook from the drum on to a place on her, the block out to something that stands fast, then [T]. [R] is still the easy way out. It works on all three maps, in every vehicle; in the practice drive nothing has changed.

| File | What it is |
|---|---|
| `right.js` | The pull and the rules, without three.js: the places on her (`SPOTS`), how the cable runs (`run`), the winch at work on her own body (`heave`), what a place is good for (`worth`), what stands fast near her (`look4`), what the keys do and what is said |
| `sling.js` | What one sees: rings, strop, strap, block, cable, the wheel in the ground; and three jobs for your co-driver (`climbOut`, `bury`, `belay`) |
| `vehicle.js` | Two lines: `winchStep()` and `lineLen()` hand over to `right.js` when `lineSet.own` is set |

How it works:

- **The cable** leaves the drum at her nose, runs to the block and back to the hook, 38 m there and back. So both ends pull at her with what the winch pulls, and the block carries twice as much. Something that stands further off than the cable reaches is taken with a strap of 8 m; the block then hangs in the line of the pull.
- **Eight places** on her, four on each side: both ends of the rack's rail, the sill, the tow eye. A bright ring is best, a pale one will do, a faint one sits on the low side. On her side the ones near her tail are best, because the winch pulls at her nose already; on her roof it is the sill on the far side, which brings her all the way up, while the near one only brings her on to her side.
- **What the block may hang on**: trees, rocks of more than half a metre, termite hills, 6 to 27 m off, within 45 degrees of where her wheels point (`SQUARE`). Not houses, litter or other trucks. The best one gets the bright ring (`cost`): square, some eleven paces off, nothing in between, and from her roof down the hill rather than up.
- **Nothing there?** The spare wheel is taken off her door and dug in (`bury`), 8 s to watch and 75 s more on the clock (`DIG`, ASSUMED). On the trail there was a tree in 59 of 60 places, in the yard in 37, on the plain and its road in 37 of 80.
- **What holds her against the ground** is the one thing that is not real friction (`bite`): the rail of the rack, a mirror and the shoulders of the lower tyres dig in. Without it her bodywork creeps under any pull and she swings round instead of coming up. It counts only while she hangs on her own cable; nothing else drives or slides differently, to the last bit.
- **[G] in time.** Once she is past the balance she comes down by herself, and nothing the winch does can stop her: the cable is slack by then. So your co-driver stands on the side of her roof with a rope from her rack (`belay`, 6.5 kN at most, ASSUMED) and lets it run while [G] is held. On a slope of 15 degrees and more down to the tree this is what keeps her from rolling on.
- **[E] is always the next step, and the right one; [F] goes one back**, or does something of little use, such as a hook on her low side. So whoever only ever presses [E] gets there, and nobody undoes by pressing twice what was just done. [Q] brings all of it in. The hook comes off by itself once she has stood quietly for 0.7 s.
- **Lying there costs nothing any more** once somebody has got out: her damage stands still (before, 2.4 points a second went by for as long as her roof touched the ground, and still do while one only sits in her).
- `winch.power` may only be turned down in `step()`: while somebody stands where she comes down, and once she tips.

Measured on 25 December 2026 (`test_right.mjs`, the best place for the tree, tree 10 and 20 m off, level and ten degrees each way):

| | From her side | From her roof | On each end of the cable |
|---|---|---|---|
| 110 | 20 of 20, 10 to 14 s | 8 of 8, 18 to 24 s | 7.6 to 12.4 kN of the 36 the winch can pull |
| 90 | 20 of 20, 8 to 14 s | 8 of 8, up to 25 s | 12.2 kN at most |
| Discovery | 20 of 20, 8 to 14 s | 8 of 8, up to 24 s | 12.6 kN at most |

On the real plain, at places chosen by dice, tree 8 to 21 m off and up to 40 degrees from square: 60 of 60, and 88 of 90 in a run with other dice and more roofs (both failures from her roof). She lands at 1.7 rad/s if one just pulls, at 0.4 to 0.5 with [G] in time; 18 degrees down to the tree she rolls on without it and stands with it, all three trucks. What a bad choice does in 25 s, on both sides: a hook on her low side drags her 2.5 m, the block on the side of her roof 4 to 5 m or on to her roof, a tree 75 degrees from square turns her round; the cable then carries 14 to 21 kN. From her roof she has to be pulled on the level or down the hill: at 2 degrees up to the tree none of 12 tries failed, at 4 degrees 3, at 6 degrees 8, at 8 degrees 10, so more than three degrees up are never offered as the right thing (`uphill`), and the spare wheel goes in below her. The table leaves out the slope up to the tree for her roof, for that reason.

The whole thing takes somebody who reads for three seconds at every step 37 to 47 s, in real time on the untouched page 46 s; with the spare wheel dug in 35 s and 75 more on the clock. The hidden two can do it as well (Bowler 8 to 16 s, tank 23 s with up to 38 of her 58 kN).

It costs 0.0007 ms of script a picture while nobody needs it, 0.06 ms and up to six drawing calls (some 3,000 triangles) while she hangs on her cable.

Known: the strop goes round a leaning acacia where its foot is, as it does for every other cable; the engine still runs while she lies there, as before; people who live by the road take no notice; between trees that stand close the block may be offered on one that a branch of the cable grazes.

### 3.23 What one hears in the cab (`cab`)

The owner: "Interior audio does not sound right. check the boost pump project for more info". That project, a test bench of their own, has a listening position Cabin, whose engine is the truck this game's recording comes from, and whose balance they have set by ear. Both were rendered at the same speed and load and compared in thirds of octaves, in the depth of the pulses and in loudness. What was wrong: a hole of 9 to 16 dB between 250 and 400 Hz, where the body of the sound is; a clatter above 1.5 kHz that was 7 to 13 dB too bright; gears as loud as the engine, 5 to 13 dB over everything beside them, even while she stood; at idle a hum of 100 Hz in place of thumps; no wind; tyres and load drowned by all that; and a Discovery that sounded just like a 110.

| File | What it is |
|---|---|
| `voices/cab.js` | The ways into the cab. `CABS`: one line of numbers for each vehicle (walls, the boom of the box, bulkhead, loudness, floor, gears, rattle, rain, wind). `mix()` puts everything together, `wind()` is the wind round the gutters |
| `Seat` and `SEAT` in `voices/engine.js` | The low end at the driver's seat. At low revs most of the tailpipe's 100 Hz is taken out, and every firing strikes the box once: 90 Hz, gone after one swing. Fitted to 186 firings of their recorded idle, lined up and averaged; nothing of that recording is in the game |
| `Mixer.render()` in `voices.js` | Three more buses while somebody sits in there: `x` the engine as heard outside, `e` the engine at the bulkhead, `f` what strikes the floor. Every voice still writes `o` (outside) and `c` (in the cab) |
| `hear.js`, `listen()` in `main.js` | Two new words for the thread: `hatch` (heads out of the tank) and `ajar` (your co-driver's door, 0 to 1), and the name of the vehicle |
| `tools/browser/cab.mjs` | The check. The numbers of their bench are in it |

- **The engine goes through the bulkhead as on their bench**: nothing lost below 160 Hz, 7 dB an octave above, a boom near 80 Hz. The recording here has the tailpipe mixed in, so the edge lies at 676 Hz and the hole at 272 Hz is filled by 7.5 dB; that came out of the comparison, third by third. The V8 and the tank's diesel take the same way without the filling (`in` in `motor.js`).
- **Idling and a hard pull lie 12 to 13 dB apart, not 16 to 18** (0.2 dB for every dB): their bench does that with a compressor.
- **Gears are down by 9 dB in the cab**, so that the transfer box stands about as far out of the noise as they have set it, and still more in low range. The recorded engine idles with its own gears rattling along, so `gearbox.js` holds back there, or one hears it twice.
- **The ground**: stones, sand and mud strike floor and arches (`floor` in `keep()` of `mud.js`); washboard, which the physics do not know of, shakes what is loose in the cab (`rib` in `metal.js`).
- **The wind** begins at 50 km/h and grows with the third power of the speed. It is kept dull on purpose: they called the hiss of another position on their bench "terribly harsh".
- **The bonnet camera sounds like the cab too**, as it always has.
- **Outside and on foot every sample was what it was before** (since 27 December 2026 the engine from outside has a filter of its own, see What one hears, put right), to the last bit, until somebody sits in the cab for the first time; from then on the dice of the engine fall differently. Whoever changes a voice for the cab keeps to `e`, `c` and `f`.

Measured on 25 December 2026, before and after, rms of the difference to that cabin over the thirds from 63 Hz to 8 kHz: idle 7.9 and 1.8 dB, 1500 rpm light 9.1 and 3.6, 2500 rpm full 8.5 and 5.5, 60 km/h 8.2 and 5.9, overrun 8.4 and 5.2, a pull through the gears 8.1 and 6.2. (What is left at full load is mostly the bench: its pipe has a gap at 83 Hz that the owner's two microphones do not show.) The firings pulse 23 dB deep at idle (13 before, 26 on the bench). Loudness of a 110 against before: idle +2.5 dB, light +2.3, 60 km/h +1.0, full -0.4, overrun -1.2, pull -2.6; a Discovery is 3 to 4 dB quieter than that, the V8 some 5 dB louder. The limiter has to act on a quarter to three quarters of the samples it did. The thread takes as much as before while driving in the cab (9.9 % of a core on the PC) and 4.9 % standing (4.5 before); there is no audio node more. **`test_sound.mjs` fails with "too slow for real time" on a computer that is busy with other things**, the version before this one just as much: run it alone.

Known: only measured, nobody has listened yet; samples of 20 s, before and now, were made for the owner. The wind, the tyres and the load have no recording behind them. What the other vehicles have in place of a Defender's bare metal is ASSUMED.

### 3.24 The villages are solid (`solid`)

The owner: "you can drive through some structures in the village". Until then only houses, granaries, baobabs and boats held her, as rows of round posts with gaps between them; everything else was air. Now nothing that is drawn there may be driven through unchanged. `src/road/give.js` owns all of it (`world.give`, made by `walls()` in `plots.js`): pure arithmetic, so that Node can drive at every single thing. `village.js` and `strand.js` only ask where the corners have gone.

| What | What she does to it |
|---|---|
| **Holds her**: 28 houses of mud and brick, 9 granaries (on feet of stone now), 4 baobabs with the bark that is drawn, the train; the mango is a trunk as before | Real outlines instead of posts (`far()`), one push for her whole side (`hold()`), so along a wall she scrapes on. Damage at 15 and 40 km/h: brick or mud 9 and 30, a granary 8 and 24, a baobab 22 and 82; the tank a tenth to a third of that |
| 13 pirogues, on the sand and at anchor | Heavy: on the sand they slide 0.8 m at 15 km/h and at most 5 m at 40, the anchored ones up to 9 m. Two convex shapes against each other (`touch()`): with feelers alone she slipped through a hull lengthwise |
| **Goes over**: racks, nets, washing lines, benches, bicycles, the 84 posts under the eaves. **Swings**: 15 doors of planks | `FALLS`, `tip()`, `fall()`, `swing()`. No damage, at most a scratch |
| **Rolls, topples, bursts**: pots and the one on each fire, cans, stools, mortars, balls, radios, every log of a wood pile | `PARTS`, `strike()`, `tumble()`, `burst()`. A body touches the ground with its lowest point only; after 2.5 to 5 seconds it is laid on a side (`lay()`), or a stool would roll 50 m down the hill |
| **Is pressed down**: beans, cassava, hedges, the thorns round the cattle, bananas (these in `people.js`). **Is pushed aside**: the grass of the eaves, by her cab and rack | `pressed()`, `comb()` |

- **It stays as it lies** until she has been 60 m away for 20 s and nobody looks, or until a new start (`renew()`, `stand()`, `reset()`).
- **How a thing in the one static mesh can move**: while it is built, `k.cut('p0')` says that a new part begins; `Stock.bend(piece, key => ...)` asks `pose(t, key)` where each of its corners is now, `flatten()` presses them down, `dent()` pushes grass aside for good. Only the corners of that piece are sent, and only while it moves. A new thing in a yard needs an entry in `FALLS` or `PARTS`, a cut in `village.js`, and nothing else.
- **Who uses what** (`meet()`, `owners()`): the woman steps away from her mortar; the man lets go of his bicycle when he has to run, and picks it up again if nobody has driven over it; what is gone for good, they do without.
- **On foot** one goes round all of it: small things have posts in `world.trunks` (`solid: 1, low: 1`: a truck does not feel them, no camera has to get out of their way), walls are exact (`keep()`, called in `walk()` in `main.js`).
- **Doors on a slope**: the floor lies up to 38 cm over the ground before the door. A sill of clay, and from 17 cm on one or two flat stones to step up on, which a wheel feels (`addLog`). The posts under the eaves go down to the ground.
- **The railway and the river**: the bank ends 16 m before the water on either side, in a wall of stone; the rails go over on a flat deck and three piers. The line runs 7 m further out at the thorns, so that nobody can get to its bank.
- **The heap of logs on the middle climb** (`#trial`): from 6 m before it on, if she would get there the way she points, your co-driver says to back up and go past it on the left, and [Q], [B], [U] are neither offered nor carried out (`atHeap()` in `steps.js`); with the cable on already, he has it taken off.

Measured on 25 December 2026: 0.007 ms a step while nothing moves; 0.2 ms a picture while she rubs along under the eaves; 1 ms while a pile of 21 logs flies apart, for three seconds or so (once 7, on a busy computer). No drawing call more. The jungle trail and the yard drive as before to the last bit, all five vehicles. All masses and how hard things are: ASSUMED.

Known: fallen things do not touch each other, nor does a sliding boat stop at the next one; who is driven at 40 km/h down a bank into a wall may go over her nose; houses never lose a stone; in the coarse shape, 25 m off, a wood pile has five logs, so the others are missing until one is near.

### 3.25 Ledges and boulders have an edge and a shape (`ledge`)

The owner, after some hours in Tanzania '91: "the rear tires kinda bounce on the ledges" and "hitting some larger rocks totally kills momentum and results in a massive crash". Both are in `src/crag.js` now, and only there: `vehicle.js` asks it and does the pushing. It works in 1991 only. The trail, the yard, and every place of 1991 without a ledge or a boulder within reach drive as before, to the last bit.

- **Why she hopped.** A tyre looked at the ground under its hub and a hand's width before and behind it, and took the highest of the three. On a step it jumped from one to the next and the direction it was pushed in jumped with it, so a rear wheel left the ground up to ten times in two seconds, and came down with up to ten times its load. It was pushed nearly straight up as well, so a ledge gave height without asking for speed. **Now** `edge()` feels the ledge with 21 places along the tread; each pushes towards the hub, as the spokes of a wheel would, and what comes out turns smoothly from the upright face over the edge to the top. It is used near the entries of `world.brinks` only, which `raise()` in `road/plan.js` writes down for the seven low ledges of the wall. Whoever cuts another step into the ground adds it there.
- **What calms the axle**: near an edge or a boulder (`axle.rough`, half a second) the rubber of the bump stops gives back 30 % of what it took, the tyre is damped more, and its tread gives a little before it lets go. `EASE` makes up for the lift that was a gift before: with 1 the One Ten did not get up 5 of 28 ledges at 3.5 km/h. From 10 km/h on it fades, and at 20 an edge takes more speed than it gives height, and goes through to the rim (`hurt`): the seven ledges cost nothing at a walk, 2 to 4 points of damage at 18 km/h and 7 at 22. **So the wall is easier for whoever is fast**: at 18 to 28 km/h 15 of 18 runs over one half of it ended on the side or stood still before, now 1 of 18. If speed is to be punished there, `slow` in `trials.js` can do it, as in the waterhole.
- **The two high walls** (the step, the sixth ledge) are bars (`wall()` in `rough.js`), so they needed only the damping. Nobody gets up them alone, everybody does on the cable, in the same time as before.
- **Boulders** (`rock: 1` in `world.trunks`: also stumps, chimneys of termites, fallen trees) were posts without an end. Now each is a dome as high and as wide as one sees it (`shape()`). Under 54 cm (`LOW`) she gets over it: a tyre climbs it like a log, an axle strikes it and jumps, her belly slides over the top. Over 66 cm (`HIGH`) it meets the bumper: it stops her square on and turns her aside when a corner catches it. She never climbs up on such a one: tried, and she hung there with all wheels in the air, and nothing got her down.
- **It gives a little** (`lift`, `SINK`), the more the faster she comes. That is not measured from anything (ASSUMED), but without it trucks went over that met a stone of half a metre with one wheel at 50 km/h.
- **Where it pushes** matters: halfway up what is in the stone. At the lower edge of the body it turned her over. And what falls down on a stone is never thrown back faster than a walk.
- **The tank** lays her belts over low ones as over a hill (`dome()`, asked by `tracks.js`).
- **`rock: 1` now means: round, climb it.** The corner of a house, a post or a wall must not carry it, or she drives up on it; without it a trunk is as solid as ever.

| The seven low ledges, three trucks, 252 runs from a standing start, 3.5 to 12 km/h | before | now |
|---|---|---|
| Rear wheels off the ground | 643 times, up to 10 in two seconds | 8 times, up to 2 |
| How high | 91 cm | 7 cm |
| Load going from 1.4 times to a quarter of what it is at rest | 690 times | 40 times |
| Got up, went over | 243, 9 | 252, 0 |

| One Ten, level ground: speed 1.5 s later, damage | 10 km/h | 20 | 35 | 50 |
|---|---|---|---|---|
| 46 cm, one wheel: before | 0, 12 | 0, 35 | 0, 69 | -3, 98 |
| now | 8, 1 | 16, 1 | 33, 3 | 48, 3 |
| 112 cm, square on: before | 0, 18 | -1, 45 | -4, 85 | -7, 100 |
| now | 0, 5 | 0, 17 | 0, 51 | -1, 100 |
| 112 cm, half a metre of her corner: before | 1, 7 | 5, 23 | 15, 43 | 25, 58 |
| now | 10, 2 | 15, 7 | 20, 18 | 34, 33 |

**What it costs**: 5 microseconds more for a step of the physics while a wheel is at a ledge (60 before), nothing that can be measured among boulders or anywhere else. Nothing is drawn.

Known: between 60 and 64 cm it is a matter of luck whether she gets over. At 65 km/h a stone of 57 cm under one wheel can put the 90 on her side. On sloping ground a boulder can put her on her side, which the old posts never did, as they stopped her dead: run at every boulder of the granite hill and the beach where it lies, the One Ten went over 36 times in 415 runs at 10 to 50 km/h (before: 2). 19 of these go over on the same slope without any boulder, 17 only with it, 5 of them at 30 km/h or less.

**Too high to climb means a post** (evening of 25 December, after all branches were joined): above 66 cm the dome had an upward push in its middle, and whatever was thinner than the reach of her round corners, stumps, chimneys of termites, went up to 76 cm into her bodywork from 25 km/h on or came out behind her. Now such a stone pushes only sideways, and one whose middle is inside her outline already goes out the way it came in (`wall` in `strike()`). The tank still gets over wide ones of up to 90 cm. `test_crag.mjs thin`: 50 cm at most, at 40 km/h, which is what a bumper and a wing give in such a crash.

### 3.26 Mud that lives (`mud`)

The owner, after some hours of driving: "I feel like sometimes there is no mud that gets on the roof", "mud on the truck needs to slowly dry, you pick up new colors and layers depending on terrain", "Water in a river should wash away the mud it touches with some splashing up higher too", "rain should slowly wash away mud". Before, the shader worked all mud out from four numbers and the height above the ground: one colour, everywhere at once, and nothing remembered where it came from.

| File | What it does |
|---|---|
| `mud.js` | `Coat`: what sticks to one truck. A map of 12 x 13 x 28 cells of some 20 cm, eight numbers each: the mud on top (how thick, how bright, how red, how wet), what lies under it (thick, bright, red) and dust. `Grime`: all trucks of a map, called from `sim()`. `COAT_GLSL`: how a shader looks it up |
| `defender.js` | `mudify()` takes thickness, colour and wetness from the map and lays its splats, runs and crusts over them, as before. Trucks, the simplified ones and the hull of the tank all go through it |
| `scimitar.js` | Belts and road wheels of the tank take the colour of her "tyres" |
| `dust.js` | Says how much dust she stirs up (`truck.stirs`), so that it settles in the map as well |

How it works:

- **Where a truck has an outside** is worked out once for each kind from her own triangles (`shape()`, some 90 ms while loading): 1,400 of the 4,368 cells hold some of her. Each knows whether rain, spray and water get at it, and how much of ten ways of throwing mud lands there: four wheels slowly, four fast, and from above on her left and right (`G.W`). Whoever changes her body has nothing to do here.
- **A wheel takes on what it rolls through** within two metres, and is clear of it after some eight metres of hard ground (`CLEAR`; it used to be fifty, and black soil was thrown about on the red road for minutes) (`tyre`: how much, colour, wet). What it carries it throws: slowly it only rubs off in the arches, fast it goes up the flanks behind it, under the floor and round to the tail. Colours come from `under()` in `dust.js`; the banks of a river are grey (`SILT`, ASSUMED).
- **Over the top.** How high a front wheel throws goes by depth times speed (`W.sink * v`). In the ruts of the trail at 28 km/h that is 0.7 and nothing flies; from 0.95 on lumps land on the bonnet and on the roof load, at 2.0 as many as there are. Wheels that race in deep mud and a drop into a bog do it too. Rivers and the lake are clean: they only wash.
- **Layers, the newest on top.** Two colours are kept as two numbers, brightness and redness (`code()`, `plain()`): every soil of the game lies close to that surface. When another earth lands, what lay there goes into the coat below, and the shader shows both. **Dust does the same**: it has the colour of the ground it was stirred up from, settles faster on old mud than on paint (`GRIT`, `POWDER`), mixes with it while it is thin, and once enough of it lies there the old mud becomes the coat below. The owner saw black mud on trucks that had long been on red roads and asked for "layering mud colors based on the order they were driven": before that, dust needed more than a kilometre to show on mud. `B/mud.mjs layers` drives black soil, red road, sand and black soil again, and looks at what lies on top after each.
- **Water**: below the water line all of it goes within seconds while she drives, slowly while she stands; above it streaks, the higher the faster she goes; the wave over the bonnet washes the bonnet. **Rain** begins at the top and carries what it takes one cell further down; what is sheltered stays. A third of what is washed off stays as a brown film.
- **Drying**: thin mud in 45 s of sun, thick mud in some three minutes, sooner while she drives, hardly at night. Bumps make thick dry crusts crumble, and now and then one sees some crumbs fall.
- **She lies on her side**: whatever of her outline (`truck.skin`) touches the ground gets coated.
- **`truck.mud`, `fresh`, `caked` and `dust` live on** exactly as they were (physics is untouched, to the last bit): the windscreen, the crew's boots and the sounds go by them, and signs and names are wiped by them (`sign` in `mudify()`). Whoever sets them by hand, or starts anew, gets a map filled from them (`fill()`, `look()`), which looks as it did before.

What it costs: 0.1 ms of script a picture on the PC, with three more trucks about; nothing while she stands clean and dry; no drawing call. The map is one texture of 35 KB, sent every tenth picture. The shader looks it up twice, and leaves out its finest spots from some five metres on, where they are smaller than a pixel: on the small Intel chip (`WEAK=1`, 1600 x 1000) the normal camera costs the same as before (5.2 ms for her, 5.4 before), a camera 2.6 to 4 m from her 1 to 1.3 ms more.

Known: a cell is 20 cm, so a sheltered edge is as soft as that; the crew inside and the glass get nothing from here; all rates and shares are ASSUMED, by eye. `node B/mud.mjs 8093` looks after it.

### 3.27 Rain on all the windows (`src/windows.js`)

The owner: "No rain effects on side windows". From the cab the side windows and the rear one now get rain like the windscreen, only nobody wipes them; from outside water runs down glass and paint of every vehicle.

- **From the cab** it works like the windscreen (3.3k). All her windows lie side by side in two small pictures, `water` and `dirt`, the ones near the driver finer than those far back (`lay()` in `Windows`). Drops land, the heavy ones run down in crooked tracks, two that meet go on as one, and the wind of driving pushes them back: 39 degrees below level at 30 km/h, 11 at 60 (`BLOW`, ASSUMED). A minute after the rain the glass is dry, with faint rings where drops have been. Fords and puddles throw water and dirt up from below, the front wheels at the front windows, the rear ones at the rest. The breath of the crew mists the edges a little after a minute of rain (ASSUMED).
- **While nobody sits in the cab** nothing is kept but how wet the glass would be. Whoever gets in finds it so (`seed()`).
- **Mud and dust are those of her flanks**: `flank()` has the same lines and the same noise as `mudify()`, so a splash goes on from the door to the window. For the cab a third small picture, `film`, holds it, laid anew when there is a little more or less, twice a second at most. In the rain the glass comes clean within half a minute (`SKY.w`), and only driving brings the dirt back. If a truck has a map of her mud (`U.coat`), `glaze()` wants the code that reads it as its fourth argument: `glaze(pane(...), U, SOIL, COAT_GLSL)`.
- **From outside** `wet()` adds threads of water, beads and broad thin waves to any material that takes mud, up to 14 m; what is rough (cloth, dry mud) only gets darker. The simplified trucks have it as well (`lean.js`). Wheels, wipers and whatever lies in the cab stay dry. The convoy's water runs straight down however fast they drive.
- **Her inside is drawn first** while one sits in the cab (`renderOrder` -1). three.js draws solid things in the order in which their materials were made, so the whole load on the roof was painted before the lining hid it. That alone made the view from the cab much quicker than it was before, see below. And the glass itself needs no lamps, shadows and reflections from there: `wIn.x` leaves them out.

What it costs on the small chip (`WEAK=1`, 1600 x 1000, Medium, the chip's own clock, old and new materials in turn in one run): 

| | Ahead | Left | Back | Behind her, 7.6 m | From 3.2 m |
|---|---|---|---|---|---|
| All this in the rain | +0.6 ms | +0.2 | 0 | +1.4 (of 42) | +3 (of 46) |
| Dry and dusty | +0.5 | -0.4 | +0.7 | +0.5 | 0 |
| Her inside drawn first | -7.7 (of 48) | -3.3 (of 37) | -13.6 (of 44) | | |

No two runs agree to better than half a millisecond. Script: 0.10 to 0.13 ms a picture in the rain, 0.003 when it is dry. Triangles and draw calls: none more, but for one or two calls into the small pictures while something moves on the glass.

Known: whoever looks straight back has the driver's own head rest before most of the rear window; the painted mirrors show no rain; after a picture by the photographer, or a moment in another camera, the drops lie elsewhere; the windscreen from outside is as it was.

### 3.28 Animals that know their way (`herd`)

The owner on 25 December: "Animals get stuck on trees", "animals keep getting stuck in weird places". Every animal used to walk straight at where it wanted to be and was only pushed off a trunk when it touched it; bushes, boulders and fallen trees nobody asked about, and whoever stood where none may stand (a slope, the hedge at the edge) did not get away again.

| File | What it is |
|---|---|
| `roam.js` | **How one of them finds its way**, without three.js: what stands about as posts (`tree()` knows how thick each sort is as high as a zebra's back and as a giraffe's, and how low its crown hangs), firm ground for every square metre, `run()` how far one gets in a direction, `way()` which direction to take, `open()` where whoever is caught has most room, `stands()` whether there is room to stand and turn, `out()` whoever got into something is put beside it |
| `herd.js`, `live()`, `caught()`, `room()`, `spot()` | What they do with it. They look three metres ahead at a walk and ten at a gallop, twelve to thirty-five times a second, go round a thing on the side they have begun with, and close up again behind it. Whoever does not get on for a second turns to where there is most room; at peace it lets that place be. Everybody grazes, rests and is set down only where it can turn without its nose in a bush, over a bank or in somebody's flank |
| `warden.js`, `round()`, `keep()` | The rhino, with the same means: her trail also keeps clear of boulders and of thorn trees with several stems, on a charge she goes round trunks and through bushes. The herds make room for her (`herds.rhino`) and do not run from her |
| `road/folk.js`, `graze()` | Cows, goats and hens a truck has chased off go home by the gate, or are there again when nobody looks; they graze where their nose is out of wall and hedge |
| `photo.js`, `frame()` | Whether a picture is worth taking. At least two animals (or all there are) have to be seen whole, each a sixteenth of the picture's height or more; else your co-driver says to come a little closer, or that something stands in between. He now frames truck and animals by where they really are in the picture, up and down as well |

- **Whoever puts something solid onto the plain** gives it to `posts()` in `bush.js`, or, if nobody at all may walk there, to `ground()`. `shunned()` is only for the herd as a whole: where it settles, whither it runs, where it crosses the road.
- **A walker's pace gets one closer**: up to 4 km/h they let a truck come to 22 m, from 11 km/h on it is 30 as before. A picture of impala from 38 m is a good one two times in three, from 28 m and less nearly nine times in ten; the other three kinds nine times in ten from any distance.
- **A square metre can hide**: `run()` asks every 0.9 m, beginning half a step away. With 1.1 m an impala ran on the spot for three seconds before a single steep square metre.
- **Everyone looks at once** is what costs. So a direction that is free is asked once, the others only when it is not, the ground is worked out once for every metre (0.2 s at the start), and a herd at peace far off lives in every eighth picture.

Measured on 25 December 2026 without a browser, ten situations of ten minutes each with 297 animals (standing truck, convoy, slow and fast hunters, somebody who creeps, shots, night, rain), the same count before and after. Times that somebody who wanted to go stood for more than two seconds: 670, now 1 (an impala 460 m off, 2.7 s; the longest was 45); ran on the spot for longer than that: 391, now none; spun: 226, now 1. Time spent inside of trunks, boulders, fallen trees and bushes: 253 minutes, now one and a third. Script for a picture, old and new in turn in one process: 0.101 and 0.077 ms beside a parked truck, 0.094 and 0.082 on a round at 18 km/h, 0.109 and 0.076 at 50 km/h, 0.036 and 0.024 at night; the rhino 0.036 and 0.043. At the start 0.1 to 0.2 s more for the map of the ground. No triangle and no drawing call more. The rhino: 11.4 s inside a thorn tree beside a walker at s 1110, now nowhere; 106 of 107 trucks that left were met, as before.

Known: hunted into a corner by somebody fast a herd runs to and fro for some seconds; `test_rhino.mjs near` and one line of `plain.mjs first2` (the words before the gate) say BAD, and did so before this; on rough ground a hoof may stand 15 cm in the earth or above it, as before; two zebras that rest head to tail touch, that is meant; the rhino still wades through bushes where her trail has no way round.

### 3.29 Deep water, wet sand, and the top of the dune (`float`)

The owner: "you can drive underwater and steer even though you are stalled. the truck should float for a bit before sinking" and "You can still get sand effects when driving through puddles on the beach". It was so: with a dead engine she rolled on along the bed for 17 m, down to 3.7 m, and ended on her roof; and dust rode out over the lake with her.

| File | What it is |
|---|---|
| `afloat.js` | `Raft`: what deep water does with a truck, without three.js. Each gets one when the water under her is deeper than `DEEP` for the first time. `RAFT` is the table of what floats of each vehicle. What others may ask: `truck.raft?.on`, `afloat`, `cab`, `sunk`, `dark` |
| `splash.js` | How that looks: the wall of water, fans beside the wheels, foam, bubbles, water that runs out of her, all of it one mesh; the water in her cab; a coloured veil when the eye is below the surface; `HOLD`, the cut-out that keeps the lake out of her cab |
| `shallows.js` | How wet it is where a wheel stands (`shallows()`), and whether what flies comes down in water (`over()`). Asked by `sand.js`, `dust.js`, `fx.js` |

- **Every ford is what it was, to the last bit.** Up to 1.24 m of water nothing of this counts (the ford of Sabah has 0.92 m, 1.12 where wheels have dug, that of the road 0.5), from 1.5 m on all of it.
- **She floats**: her hull is a row of upright boxes, each lifted by what it pushes aside. The bay under the bonnet fills at once, the cab through pedals, doors, flaps and at last the windows, and the water in her runs to where she is deepest. So she goes down nose first, by herself.
- **The lake takes her speed**: the resistance grows with the square of it. Turning wheels push her along at 2.6 km/h at most (`PADDLE`), and only while the engine runs. A dead engine is in gear and holds the wheels (`holds()`): nothing moves her on the bed.
- **She can be saved while she floats**: [S] within two or three seconds, as your co-driver says, and she is on the beach after 11 to 14 s; a cable that is on already pulls her out as long as the battery is dry. On land the water runs out of her within half a minute.
- **It is over** (`sunk`) when the cab is full, or when she stands on the bed in more than 1.55 m with a dead engine. Then nobody sits in her any more, the lamps are out, only [R] helps. Everything your co-driver says out there is in `swims()` in `main.js`.
- **One thing is not real**: a hidden hand keeps her from turning over. In four metres and more she stood on her nose and came down on her roof every time, as many a real car does.
- **Why sand still flew in the wet**: the game asked whether the tyre itself stood 2 cm deep in the still lake. On the wet edge, under a wave that runs up and in water a finger deep it did not; and what was thrown on the last dry metres rode on over the water with her. Now it looks a few metres ahead. Wet sand throws clumps.
- **The top of the dune** (`HOLDS` in `shore.js`): nine metres of sand, 22 cm deep, that thin out over the last four. Hard tyres stick there up to 18 or 22 km/h; from 25 on a run carries them over, and whoever keeps his foot down from the village on comes with 33 or more. Soft ones go through at any pace and from a stop. In sand a run helps over a few metres only: what is thrown aside grows with the square of the speed (3.12). Wheels that are turned plough and brake: somebody who swings the wheel from lock to lock (the late drivers of `test_road.mjs` and `road.mjs`) sticks there three times in four, presses [U] as the screen says, and is on his way again after 17 s. Your co-driver gives the choice 60 m before: keep the run, or stop and press [U].

With [W] held down, km/h, and how long she lasts (`node tools/test_water.mjs deep`):

| | at the water's edge | where it gets deep, 13 m on | one length on | two | engine dead after | full after |
|---|---|---|---|---|---|---|
| Discovery | 15 / 30 / 50 | 11 / 17 / 26 | 4.4 / 4.2 / 7.3 | 2.6 / she stands / 1.6 | 17 s / at once / at once | 26 / 30 / 27 s |
| 110 | 15 / 30 / 50 | 11 / 18 / 27 | 4.7 / 4.2 / 7.8 | 2.5 / she stands / 1.6 | 12 s / at once / at once | 20 / 25 / 21 s |
| 90 | 15 / 30 / 50 | 10 / 15 / 24 | 4.3 / 2.6 / 5.8 | 2.6 / she stands / 0.6 | 17 s / at once / at once | 23 / 28 / 25 s |
| the one with the V8 | 15 / 30 / 50 | 14 / 18 / 22 | 4.1 / 4.7 / 5.5 | 2.7 / 2.7 / 2.7 | 17 s | 20 s |

The tank swims, slowly, and never drowns. How long each lasts and how leaky she is, is ASSUMED.

What it costs: nothing is drawn and 0.001 ms of script used while no water flies. In the splash one drawing call, 1,812 triangles, 0.01 ms of script; on the small chip (`WEAK=1 DPR=2`) 7 ms of 49 at its worst moment, for less than a second. A floating truck takes 0.05 ms more physics a picture. The cut-out in the lake's shader cannot be measured.

Known: your co-driver cannot swim, so no cable goes out while she floats; the trucks of the convoy float and sink as well, but throw no sheets; the engine that drowns and the bubbles were measured and never heard by anybody; the mirrors show dry land, as ever.

### 3.30 Soft tyres are a choice for the whole day (`tyres`)

The owner, after some hours with build .6: *"the lowering of air should keep benefits across multiple surface types including bare rock, mud, etc. There should be more severe speed limit punishments + more vague handling."* Until then soft tyres were good for sand and for nothing else, and cost next to nothing. Now they are better at everything slow and worse at everything fast, and whoever goes on too fast loses one.

| File | What it is |
|---|---|
| `flat.js` | What a tyre is like with some of its air out and with none at all, pure arithmetic: `rubber()` gives `vehicle.js` the numbers for a wheel, `answer()` says where the front wheels really point, `knead()` what rolling costs, `fold()` how far the outer one folds under, `wear()` how hot they get and which one goes. All numbers one may want to turn are here (`soft`, `GONE`, `PLAY`, `LATE`, `TUG`, `HEAT`) and in `soil.js` (`hug`, `bite`: how much more a soft one holds on each kind of ground) |
| `air.js` | What is said and where (`PLACES`), the warnings, the bang, the rim, the wheel that is changed (`change`, and `spare`: his work with jack and brace), the gauge with the heat round it |
| `voices/air.js` | The bang, the dull pop of one that leaves its rim, the rag that slaps the ground once a turn. Measured, not heard |

How it works:

- **At 2.2 bar nothing has changed, to the last bit**, on all maps with all five vehicles: `rubber()` hands out ones and zeros there, and nothing is added that is not multiplied by them.
- **Good for**: rock (22 % more grip), mud and black soil (sinks in less, holds more), ledges and logs, washboard (the wheels stay on the ground), sand as before. Her belly hangs 4 to 5 cm lower for it. The one exception is thin slush on a firm road: there a hard narrow tyre cuts through (`hug` of the wet `road` is below nought).
- **Bad for**: anything fast. She answers the wheel late (it twists on its print first, then takes its time), needs more room, her tail comes after; rolling costs two to three times as much, so she gets no faster than 70 to 77 km/h; the outer tyre folds under in hard bends and holds a third less.
- **Heat.** Up to 40 km/h they last for ever. Faster they get hot, and the gauge shows it from 70 °C on. At 84 °C, or nine seconds before the end, your co-driver says so; at 104 it smells and smokes, the wheel shakes in his hands; at 121 one bursts. Below 35 they cool down, in water within seconds. In truth all of that takes minutes, not half of one (ASSUMED).
- **Off its rim** goes the outer one in three seconds of a hard bend above some 40 km/h, or thrown sideways against the wall of a rut at 5 m/s. Never before your co-driver has said so once, and not in the four seconds after that (`told`).
- **On the rim** she drags that corner, pulls to its side, reaches some 40 km/h and wears down. [U] is the key for the spare wheel then: seventeen seconds, she has two. With a third one the prompt names [R], and the crew brings one. Whoever is set down somewhere has whole tyres again.
- **What your co-driver says**, once each, only when the line is free: before the rock, the step, the black soil of the road, the wall (let some out); before the palm flat, the slalom, the pass and the last lap (pump them up). The key stands on the screen at all of them, and before the first trial, where nothing is said because one has to go at once. After the river they may stay soft: the rock comes next.
- **Two walls are there for the cable** (the step and the high ledge). At first a soft tyre sank so far into their bars that the winch could not lift her at all; then, with stiffer ones, she climbed them alone at 10 to 15 km/h, because she floats over the sand in front of them and keeps her run-up. So against the bars of these two (they are marked `stone`) a soft tyre is stiffer than elsewhere (`edge`), and where their rock is upright it finds no hold (`steep`). **Whoever turns `edge`, `steep` or the sand runs `SOFT=1 node tools/test_slow.mjs plain walls`.**

Measured on 25 December 2026 (`test_flat.mjs`; hard / soft, that is 2.2 / 0.9 bar):

| | 110 | 90 | Discovery |
|---|---|---|---|
| Steepest bare rock, dry (54 is all that was tried) | 54 / 54° | 42 / 46° | 42 / 50° |
| The same, wet | 40 / 50° | 42 / 44° | 36 / 46° |
| Ledges of 35 to 85 cm she gets up, dry, of 24 | 19 / 19 | 17 / 20 | 17 / 17 |
| The same, wet | 17 / 20 | 17 / 17 | 17 / 20 |
| Pull in black soil, 3 cm deep | 6.5 / 7.0 kN | 5.5 / 6.1 | 6.2 / 6.8 |
| 8 cm deep | 4.0 / 4.9 kN | 3.2 / 4.4 | 3.8 / 4.5 |
| 18 cm deep | 0 / 4.3 kN | 0 / 3.9 | 0 / 4.0 |
| Pull in red mud, 20 cm | 4.3 / 7.5 kN | 3.8 / 7.1 | 4.3 / 7.4 |
| Thin slush on a firm road | 14.4 / 12.8 kN | 11.3 / 10.6 | 12.7 / 11.9 |
| Washboard at 30 km/h: how hard she shakes | 1.3 / 1.0 m/s² | 1.9 / 1.2 | 1.5 / 1.0 |
| Washboard at 45: a wheel hangs in the air | 5 / 0 % | 9 / 0 | 7 / 0 |
| Palm trunks of the last lap, 10 to 14 km/h | 1.1 / 1.1 m/s² | 1.4 / 1.2 | 1.2 / 1.1 |
| Half the turn is there after, at 30 km/h | 0.19 / 0.43 s | 0.19 / 0.43 | 0.19 / 0.43 |
| At 60 km/h | 0.14 / 0.42 s | 0.14 / 0.35 | 0.15 / 0.40 |
| Goes round in, at 60 km/h, the wheel held | 60 / 66 m | 51 / 84 | 49 / 70 |
| Foot down on the dust road | 111 / 70 km/h | 116 / 77 | 115 / 75 |
| Last lap, never above 30 km/h | 55.0 / 55.3 s | 55.0 / 54.9 | 55.5 / 55.4 |
| Last lap, foot down, three drivers | 44.9 / 52.7 s | 45.3 / 52.9, and one of the three lost a tyre and the way | 44.8 / 61.4 |
| Slalom, the best without missing a gate | 19.1 / 20.0 s | 18.8 / 21.9 | 18.6 / 21.4 |
| A tyre is gone at 40 km/h | never | never | never |
| at 50 | after 58 s | 102 s | 74 s |
| at 60 | 28 s | 39 s | 33 s |
| at 80 | 12 s | 15 s | 13 s |

The wall at 9 km/h, 16 climbs each: the Ninety gets up 10 times on hard tyres and 15 on soft ones, the Discovery 14 and 16; at 5 km/h everybody always does. All fifteen trials can be done on soft tyres by somebody who does what the screen says (`SOFT=1` before a browser check). With the foot down the last lap is 15 to 35 points worse that way, never above 30 km/h it is the same, and somebody who steers badly and never lifts needs up to two minutes for it.

What it costs: 0.001 ms of script a picture on hard tyres and 0.002 on soft ones; a step of the physics takes 0.084 ms with either. No drawing call, no texture. The smoke is at most some hundred puffs in the dust that is drawn anyway: with four smoking tyres at 60 km/h the small graphics chip took 47 to 53 ms a picture, without any 50 to 55 (`WEAK=1`, twice the pixels, seven other builders at work).

Known: the time a tyre lasts depends on her weight, so the One Ten loses one first; after a bang at 60 km/h she leaves her line by 3 to 5 m; one needle stands for all four tyres, the one that is flat only has its name below it; the three sounds were only measured.

### 3.31 What eight fresh pairs of eyes found in the joined version (evening of 25 December)

The ten branches of 3.21 to 3.30 were joined in two hours; then eight people who had built none of it played it, looked at it and read it. Some fifty findings, repaired the same evening. What is worth knowing afterwards:

- **Soft tyres and the cable do not go together** at the two walls: the front wheels jam under the edge. So a tyre counts as hard as long as she hangs on a cable (`rubber()` is asked with 0 in `vehicle.js`), your co-driver no longer recommends soft ones for the step, [U] pumps them up there even though it is sand, and he says so when she hangs. `test_slow.mjs plain walls` winches in neutral, reverse and second as well now; the builder's check always used first gear in low range, the only one in which it worked.
- **A fallen tree is a row of posts again** (`log` in `where.js`, no `rock`): as domes she got over the first branches and hung between them. The same goes for whatever is thinner than 80 cm and higher than 48 (`thin` in `crag.js`, 3.25).
- **The fist** (3.21) could not be seen from behind and his words waited until nobody spoke. Now the view swings to his side for it (`watch()` in `crew.js`), his window is wound down (`gate.down`), and the words are said at once, except over a result.
- **A hut behind her** no longer fills the picture with thatch: `brow()` in `give.js` says how much steeper the camera has to look down.
- **Rain on the paint** ran in strips that were counted along her even when the wind blew them flat: at 40 km/h they lay closer together than a pixel and wove a pattern. Blown back they are counted from below (`strands()` in `windows.js`), are fewer, flatter and fade with the distance. Lines thinner than a pixel and a half break up into dashes in anything that works with `dFdx`.
- **Near water the physics used to raise `truck.mud`** to 0.12 when it was lower. The mud map took that for somebody setting it by hand and began anew: all mud gone in one picture, before a wheel was wet. Water only ever takes mud away now.
- **A job that is broken off** by [R] or a new start calls neither its end nor `quit`: whoever sets a flag for the time of a job has to put it back in `clear()` or `reset()` (`busy` in `right.js`).
- **An undefined value is not `false`**: `fx.clear` does not exist in Malaysia, so the splashes there kept the colour of the lake.
- On windows between 1361 and 1800 pixels, every MacBook Air, the list of keys for walking lay over the instructions for righting her: one rule in `index.html`.
- The old white one may be shot at (he shakes his head), does not come through the standing train, and your co-driver does not scold anybody for a speed the rhino has given them.
- **Righting her** (3.22) counts as done only with a slack cable: against a termite hill she used to "stand" at 44 degrees, held by it, and fell over again when the hook came off. There is no ring in the lake any more, no offer on the bridge of poles, and while somebody is at it (`mute()` in `main.js`) neither photographer nor convoy speaks.
- **What is said about the air in the tyres** knows which trial a place belongs to (`OF` in `air.js`) and is silent once that one has its points; mud driven on hard tyres does not count as soft ground one has come through; and with rock, mud or the undone river ahead the key to pump up is not offered (`soon()`). A beginner was told six times in five minutes to change the air, three times wrongly.
- **[Q] after one of the high steps** gives some slack by itself once your co-driver has said that she is up (`slack()`).
- **It costs nothing**: measured on the quiet PC with the weak chip in Medium, build .6 and this version in turn: camp 34.1 and 34.0 ms, a village 34.0 and 34.2, the beach 34.9 and 34.1, a muddy truck in the rain from behind 39.2 and 39.1; the same number of drawing calls; ready after 17 s, both. The sound thread needs 23 to 29 % of one core.
- Known, left as it is: in the hedged yards on the hills a truck can wedge herself in so that only [R] helps (3 of 130 drives, before as well); the fast car goes over backwards at the step with the foot down; `The rock` can be driven as well on hard tyres.
- Three checks fail now and then or always, the same to the digit in build 2026.12.26.1, and are not worth a day: `guide.mjs arrow` to trial 9 (she has let air out for the river, and at 29 km/h on soft tyres a stone near s 325, d -62 throws her over in some runs and not in others), `test_village.mjs hit disco` (a woman passes 21 cm from the bodywork; nobody is hit), and `sand.mjs out` with the short Defender (14 of 16 places).

### 3.32 The Andes of 1994 (`andes`, `#andes`)

"Let's start building the next area. Time to go to the Andes!" (26 December). It is the last bend below the Abra del Acay in Salta, Argentina, a strip of 500 x 152 m between 4,901 and 4,957 m above the sea: two legs of gravel road, a hairpin with nothing behind it, and the pass. Facts, measurements and sources: `docs/1994.md`. It is the third chapter in the menu.

| File | What it does |
|---|---|
| `src/andes.js` | The land as arithmetic: `LINE` (the road), `slope()`, `land()`, `country()`, and the class `Andes`, a `World` like the others. `place(u, v)` is metre u of the road, v m to its left; `drop(u)` says on which side the drop is; `reach(u)` how wide the road is; `chute()` the short cut; `beyond()` the road where it leaves the strip, which finds its own way round the slope at both ends (`ends()`); `SHEET` the lines of the coarse land outside, to which the strip bends its last metres. `SLIDE`, `WALL`, `SNOW`, `ICE`, `SHORT`, `PASS`: where things are, in metres of the road |
| `assets/andes.bin`, `tools/make_andes.py` | The real heights round it, out to 53 km, in 126 rings of 384 directions, from the open terrain tiles |
| `src/puna.js` | How it looks: the ground of the savannah (`plain.js`) with another painter, put between the marks `//<paint` and `//paint>`; three sheets of slopes to 4.6 km; and a ring of real mountains, drawn as far away as they look (`peaks()`) |
| `src/carve.js` | Gullies, ribs and crags for those slopes, worked out once by the graphics card from the real heights: stripes down the slope, 640 m apart, then 320 and so on down to ten, each set following what the coarser ones have left |
| `src/ichu.js` | Bunch grass, 58,000 tufts in one table, three shapes by distance; it lies down under a wheel and stands up again. It answers to the names of the forest (`jungle.js`) |
| `src/cliff.js` | The wall of rock beside the road: beds that lie aslant, joints across them, a few hundred blocks, one mesh of flat faces with a paint of its own (`STONE`). What the truck feels is the ground a hand's width behind it |
| `src/shingle.js` | Loose stones round the eye, 10,000 of them, not one written down: the vertex shader finds each one's place, size and turn from its square of the ground. Right before the lens they shrink (1.65 to 0.8 m): the camera hangs low over a steep slope, and one of them stood in the first picture of the Andes as a bare lump |
| `litter/where.js`, `high()`, `blocks()`, `shard()` | Blocks that a wheel feels: the rim along the drop, what came down at the broken edge, the stone heap at the pass |
| `src/thin.js` | Thin air: the pull that is left, the gear changes, the clutch, the heat of the engine, its gauge |
| `src/climb.js` | The six trials, their flags and boards, the signs of the pass, the names over the mountains, the photographs |
| `src/voices/high.js` | Nothing but wind |

How it works:

- **Thin air.** The model of the pump bench knows how high it stands (`world.high`, `HIGH.model`). With the foot flat down it gives 194 Nm at 2,200 rpm and black smoke, with 70 % of the pedal 219 and hardly any: less gives more. That was the first trial, and a key cannot do it: since 26 December the driver has a clever foot (`foot()`), [W] gives the best there is, and the smoke is for the eyes (3.36). Below 1,800 rpm there is next to nothing, so the driver changes down earlier (`revs()`) and slips the clutch higher (`SLIP`); without the latter she stood at the foot of the short cut and choked at 1,000 rpm. Petrol and tank engines lose what the thin air takes from them (`diesel()`, `petrol()`).
- **Heat** goes in with the fuel and out with the fan, the road wind and the wind on her nose. Nobody boils who drives (changed on 26 December, see 3.36); somebody who stands and spins his wheels does after a good minute (113 degrees under her cap), pulls less than half, and steams; idling brings the needle back. All rates ASSUMED.
- **The broken edge** is soft and narrow; whoever drives on the outside goes down the mountain. Beyond the edge it is 33 degrees of loose rock for 35 m.
- **There is no tree.** [Q] sends your co-driver up with a ground anchor (`buried()` in `main.js`, `*anchor()` in `crew.js`, `stake()` in `fx.js`). It holds 33 kN in loose rock and 46 in firm ground; beyond that it ploughs through the ground (`hold` in `winchStep`), and after 90 cm it is out. With all of the cable in, one is told so; [Q] then loosens it (`slack()`, the brake holds her even on the loose part) and once more sets the anchor further up. By hand: [E] at her nose takes the hook, [E] where one stands drives the anchor in.
- **Light.** Bare ground in the sun throws more light into the shade up there than the sky does (`up` in `weather()`). In the afternoon half the land lies in the shade: the sky counts for more then and the picture opens up a little, as an eye would, or those slopes are black. Far mountains lose blue first and get blue back: that is why they stand there violet and clear at fifty kilometres.
- **A day** lasts some ten minutes from nine in the morning to sunset (`PACE` times 0.22 in `weather()`), about as long as somebody needs who tries all six.
- **Steep ground.** What is painted on a bank is laid across it and up it (the replacement in `Puna.material`), and its bumps have to be turned the same way: as long as they were taken for bumps on flat ground, every wall was black and full of light cracks.
- **Grass far off** has blades as well (15 of one triangle each); as smooth domes the tufts looked like popcorn. Where the drawn ones end the painted ones begin (`uTuft`).
- **Four mountains.** Nevado de Acay, San Miguel, Quewar and Tuzgle stand where they stand. The net had missed the summit of Tuzgle, whose cone is slimmer than its squares: `peaks()` sets it.

What it costs on the weak chip (`WEAK=1`, medium, 1600 x 1000): 27 to 30 ms a picture, Tanzania 34; 402 MB of script memory against 719.

**What fresh eyes found** on the first evening, all repaired and most of it in `B/andes.mjs`, part `rules`: whoever fell over the side was set down looking downhill; the card of the broken edge came four seconds before its flags, and no card ever came twice; the anchor went in beyond the edge and the winch pulled her over; texts spoke of trees; right behind the start the bank ended in a step and the road stopped dead; blocks hung in the air before the wall; the photographer stood inside a parked truck; night fell after two trials.

Seen but not fixed, or still missing: the tufts do not know wind from the west; snow does not fall, and the rain button is hidden there; nobody is on foot at the pass but you; the gauge in the dash of the Bowler and the tank does not move. **Next**, after `docs/1994.md`, section 8: the bush that holds a truck above the drop, wash-outs by moonlight, Payogasta, Laguna Socompa, the Atacama and the sea.

### 3.33 The sky of each year (`andes`, evening of 26 December)

"I noticed these clouds are a little flat bottomed. Should look into that. Also, what about stars and the Milky Way in each location and time of year?"

- **Clouds** (`clouds.js`): it took three goes. The underside of a heap was one level for all of it, and from below one saw grey plates; with softer undersides the owner still saw them ("I'm still seeing the flat clouds"); round heaps that shade themselves had tops like hats and skittles ("Tops of some of these clouds seem stretched oddly"), because a small cloud was given the height of a large one. Now a cloud is a **heap of balls**: every square of 600 m may have one, the larger the deeper it lies inside the cloud, somewhat flattened underneath, and the largest carry a second one; lumps of 235, 96 and 43 m sit on them (`cloud()` in `BAKE`, sizes in `SHAPE`). The picture that is baked when the game loads says how thick a cloud is and how much light comes through it to the place one sees from the right, the left, above and below; from that it is lit afresh at every hour. The gap along the way of the sun (`gap`) is asked for each ball, not for each pixel, or it cuts straight edges. It is a third less work than before.
  Heaps of fair-weather cloud live on the warmth of the ground: there are few in the morning, most at noon, and after sunset they melt away (`uCalm`, `THIN` in `stars.js`), and their shadows with them (`uDrift.w`). In the Andes their shadows now fall on the ground and the trucks too, not on the stones alone.
- **Stars** (`almanac.js`, `stars.js`): 519 real ones, down to the fourth magnitude and with the colour of their class, the planets of that very day worked out from their orbits, 5,200 faint ones that are made up but thicker towards the Milky Way, and the Milky Way itself with its core, the Great Rift, the Coalsack, Carina and the Clouds of Magellan. `NIGHTS` has the place, the day and the clock of each year; the sky turns about its true pole as the night goes on. Another year needs one line there. `node tools/test_stars.mjs` checks it against the 58 stars sailors steer by and against dates when planets stood in a known place.

| | Place and day | What stands there |
|---|---|---|
| Sabah '93 (the yard) | 5 degrees north, 15 May 1993 (the day ASSUMED) | Jupiter high at dusk, the Southern Cross low over the trees, after midnight the core of the Milky Way in the south |
| Tanzania '91 | 7.2 south, 16 May 1991, when the convoy lay stuck near Mikumi | the new moon, two days old, with Venus, Mars and Jupiter in a row above it in the west at dusk; the Cross in the south, the core high at one in the morning |
| Andes '94 | 24.4 south, 28 April 1994 | Jupiter opposite the sun, rising at dusk; the Cross in the south-south-east; before dawn the core nearly overhead |

- When the first stars are out your co-driver says once what stands there (`say` in `NIGHTS`; the test looks whether it is true).
- **What is not true:** the moonlight later in the night. It hardly moves and shines every night, because somebody has to drive by it; it comes from the north now, so that the south is free. Over Tanzania one sees no moon there, since the true one has gone down after dusk, only a weak light. The night goes by a little slower than it did (`PACE`: 0.34 hours a second, in the Andes half of that), or the stars would whirl.
- **Grain** of the picture is added last now, after the step to screen colours. Before that it was twelve times too strong in the dark and looked like leather.

### 3.34 Dusk, hyenas, vultures and nests (`andes`, 26 December)

The model is Carl Akeley's group of striped hyenas from the 1890s, with a painted sky as it was in Somalia before sunrise on 6 August 1896. Nothing of that picture is in the game; what it shows is.

- **Twilight** (`dusk.js`, `hours.js`): blue overhead, violet, rose, orange over the horizon, dark flat shreds of cloud, and an afterglow that still lights the land when the sun is under it (`afterglow`, down to eight degrees). In all three countries, evening and morning. The colours are by eye.
- **The new moon** over Tanzania is the true one of 16 May 1991 (`moon()` in `almanac.js`), with the light of the earth on its dark side, three times as large as in nature. The same sum says that the moon painted behind those hyenas is right as well: three days later it stood in front of the sun.
- **Three striped hyenas** (`hyena.js`; body and coat in `herd.js`, kind 5): out only in the dark. They come loping up, stand at the edge of the light some twenty metres off, stare, sniff at the ground, go to stare from somewhere else; whoever drives at them sees them run a little way and look back; whoever drives on finds others beside the road. A truck never touches one. By day they are nowhere (`h.away`: every loop over all animals has to ask for it). They live round Ruaha, at the edge of their range (camera traps, Hardouin and others, PLoS ONE 2021). `node tools/test_herd.mjs hyena`.
- **What a fresh reader found in all this** before it went out: the lake kept a path of sunlight after sunset, because the light of the afterglow counted as sun (`uOwn` in `road/water.js` is the share of the sun itself, `beam` in `hours.js`); over Tanzania a glow without a moon stood in the north all night; tufts in the Andes did not answer to the headlamps on the far side of a hill; hyenas appeared out of nothing (`h.show`: they fade in and out). Whatever uses the sun's colour has to ask itself whether it means the light or the disc.
- **Eyes** (`eyes()` in `hyena.js`): two small lights for every animal, wherever its head is, that shine when the beam falls into them and one looks from about where the lamp is. They blink. What colour each kind's eyes have is ASSUMED.
- **Vultures and nests** (`perch.js`): five of the tall umbrella thorns of the plain have two to four vultures on top, seven others the nests of sparrow-weavers, all on the west side, away from the wind, as those birds build them.
- Not built: the giant puya of the Andes. It grows in Peru and Bolivia, not where the event went in 1994; the tall plant of that road is the cardón cactus at Payogasta (docs/1994.md, section 8).

### 3.35 The way down from the pass (`andes`, evening of 26 December)

"the content for the andes seems so limited to me, the least content. What else can we do up there? I'd love more driving in that level. snow also seems so dangerous, I feel like these trucks should be having fun in it, not getting spun by it." So the road goes on behind the pass: 1.9 km of it and a lap of 960 m, five trials (7 to 11), and a new chapter of land every minute. What each stretch is for and in which order they come was decided before anything was built, in `docs/DESIGN.md`, and how it feels came before how it looks: the bare ground was driven first.

| From metre | What | Trial, and what it pays for |
|---|---|---|
| 760 | **The bowl**: snow behind the crest, banks to either side, a lip built by the wind | 7: five gates, 14 points each, and 2.5 for every metre in the air (35 km/h: 7 m; flat out: 27 m, and no truck has rolled). No clock |
| 1,060 | **The zigzag**: five hairpins, 60 m down, banks of snow round the outside | 8: 8 points for each bend, 60 for the time (par 66 s). Straight down through the snow takes half as long and leaves the bends out |
| 1,675 | **The cleft**: a gorge, a frozen brook | 9: white ice holds, black ice breaks after 0.28 s under a wheel (since 28 December in pieces: 3.80). So there are two ways: slowly along the white (22 km/h: 83 points, two holes), or so fast over the black that it has no time (from 30 km/h: dry feet, but there is a bend between two walls; at 24: eight holes, 40 points) |
| 1,875 | Out: the viaduct with the train on it, a stone house, llamas. Rest | |
| 2,020 | **Beside the train**: 460 m between rails and bluff, washboard | 10: be at the second crossing before it is. 60 points, and 8 for every second |
| 2,500 | **The salt**: flat out, and as far out as one likes (480 m beyond the strip, to three sides) | 11: one lap, par 62 s. Dark patches are wet and hold her back |

None of them fines anybody (rule 3 in the guide). A run is broken off only by going back up out of it.

| File | What it does |
|---|---|
| `src/descent.js` | The land of the way down as arithmetic, and its plan: `WAY`, `TURNS`, `LAP`, `RAILS`, `axis` (how high the bottom of the valley is), `fall()` the land, `cutting()` the cleft in it, `lip()`, `snowed()`, `frozen()`, `thin()`, `salty()`, `damp()` |
| `src/andes.js` | Puts both ways together. The strip is 1,750 m long now, the old one lies at its upper end from `OFF` (1,250) on and is the same to the millimetre: whatever belongs to it reckons with s - OFF. `UPWARD` says which squares it lays. `mountain()` and `flat()` lay the new ones |
| `src/downhill.js` | The five trials (`begin`, `step`, `points`, `tells`), the train and what it does to somebody in its way (`Train`). The ice that breaks is in `src/ice94.js`, how that looks in `src/floes.js` (3.80) |
| `src/steady.js` | A hand that steadies a truck which leans too far. For snow and ice up here, and at a walk in the waterhole of Tanzania, where whoever did what the card says went over in one run of two (counted on the version that was online as well) |
| `src/shade94.js` | The shade of the mountain in the cleft and round it, as a picture seen from above: how much of the sky a place sees, and whether the sun gets there. Every lit thing reads it (`OPEN`), and the eye gets used to the dark (`gloom`) |
| `src/depot.js` | What people have built: rails, sleepers, telegraph poles, viaduct with its two gates of stone (`gate()`), train, the house with its oven and pens, fifty cones of salt that burst. What train and viaduct look like, and the paint of all of it: `src/train.js` (3.82) |
| `src/salar.js` | The paint of the salt and the ring of mountains round it: Llullaillaco, Socompa, Aracar and Macón in their true directions, twice as near |
| `src/chart94.js` | The small map ([N]) and the three maps of the pause page, drawn from the ground itself |
| `src/voices/railway.js` | Train, horn, ice, gates (each a step higher than the last), landings |
| `src/herd.js`, `LLAMA` | Llamas and vicuñas in the places of zebra and impala, only in this chapter |

How it works:

- **Two rooms.** From the zigzag one would look over the cleft on to the salt, and from the salt back up. So the land outside of the strip exists twice (`country(…, room)`, `SHEET[0]` and `[1]`), and whoever is above `CUT` sees the mountain, below it the plain; the change comes between two bends of the cleft, where there is only rock to see. `Puna.enter()` picks the room, the rows of the strip that are drawn (`uSpan`), and the lids: the cleft shut behind its first bend, for whoever looks over its rim from outside.
- **Real and made up.** The mountain is the true one, the way down is not: the north side of the pass, the railway and the Salar de Arizaro lie a hundred miles apart (`docs/1994.md`, section 1). Here it is two, as on the road to Burundi. ASSUMED.
- **She gets her breath back** on the way down: `HIGH.up(y)` is 1 at the pass and 0 on the salt.
- **Soft tyres** float on deep snow ([U], 3.30): 39 to 44 km/h in 22 cm of it instead of 24. Nobody has to.
- **Snow** (`soil.js`) was looked for on a flat field among 36 kinds. A **drift** (more than a hand deep) stops a fast truck and lets a slow one out again: it brakes by the square of the speed (`fling`).
- **Failing softly.** Snow round the outside of the hairpins; hollows full of it straight ahead of the ice (`HOLLOWS`); and from the bowl to the mouth of the cleft a hand that steadies her when she leans (`hand()`). Before that every third slide ended on her side. Eight runs each with 90, 110 and Discovery, from careful to mad: nobody rolls, but a mad one takes 110 s instead of 68.
- **Rock laid down in beds.** The slot of the brook is twelve metres deep, and above it the mountain rises more than twice as steep as it is wide, in faces and ledges (`beds()`): steep enough for the cut to have closed again before the edge of the strip, for beyond that nothing is cut. Until then one saw from the pass, of all places, where the fine ground ended and the coarse one began. The colours (brown, rust, ochre, slate, streaks where water runs) come from the height of a bed (`bed_` in `puna.js`) and are the same for the strip, for the land beside it and for the lid, from near and from far: three pieces, one paint. The front looks south and never sees the sun, so it gets more of the light of the snow before it.
- **Banks, not walls.** Outside the hairpins the snow stood upright, up to five metres high, at the very edge of the road: a mistake in the cut, found only on a photograph. Now it begins flat and gets steeper, and one can ride up it and comes down again.
- **Walls.** The cleft has upright ones, and the ground is a height for every square. Two things in `vehicle.js` belong to that, only with `world.high`: how deep a corner of her is in the wall is measured across it, not downwards, and no tyre climbs what is steeper than 65 degrees. Without them she was thrown into the air. Before the rock on either side of the cleft lies a drift, more than a metre deep, on the floor of the valley only (`before()`): it catches whoever misses the way in.
- **The nose stays level** while all four wheels are in the air (`level()` in `steady.js`), from the bowl to the cleft. Straight down the zigzag with [W] held: 2 of 78 runs end on the roof, before that 14 of 39.
- **The lift.** A click on a trial in the pause page and the crew sets her down 34 m before its flags (`Climb.lift`). The road is two miles long.

What it costs on the weak chip (medium, 1600 x 1000): pass 29 ms, bowl 36, zigzag 34, cleft 36, by the rails 33, by the house and on the salt 39 (the first piece had 27 to 33). Memory 521 MB after cleaning up, Tanzania 597. Loading 15 s where the first piece took 10 and Tanzania takes 18; the land alone 5 to 6 (`around()` in `yard.js` looks only at squares that lie abreast now, and the curves of `descent.js` are read from tables).

**Learned here:** every one of my drivers began at a trial, so none of them found the step of 1.37 m that lay in the road forty metres after the start, where the old land met the new; `tools/test_descent.mjs`, which needs no browser, found it at once. Checks: `B/down.mjs`, parts `way` (with every vehicle), `bowl`, `zigzag`, `brook`, `train`, `salt`, `stop`, `look`, `map`.

**And look at it from where one arrives.** All pictures while building were taken inside the cleft and before its mouth. The first one from the pass, which is what everybody sees first, showed the seams.

**What a fresh pair of eyes found** in the evening (somebody who knew nothing and was asked to play it like a guest): a step four metres high right across the plain beside the mouth of the cleft (the floor of the mountain began too high, `block`); a ramp of rock beside the cleft that threw one run in two on her side; smears and a torn edge on the mountain, seen from the salt; black ice that nobody had to look at, because an ordinary pace took it (0.4 s); a race whose opponent was behind one all the time, unseen: now the corner says how far it is to the crossing and how far behind the train is, and the small map shows it in red; numbers on the small map that lay on their side; a trial that said "No clock" and then named the time; the train on the viaduct above the edge of the picture: now the eye goes up while it crosses; a rescue that set her down on the rails. All of it repaired. Every one of these had been driven past by a hundred scripted runs.

Not done yet: the train has no people in its windows; nobody comes out of the house.

### 3.36 Small things the owner found on 26 December (`andes`)

- **"low crawl throttle causes the truck to lurch"**: the clutch pushed the wheels past the engine and pulled them back, 5 km/h to and fro. A slipping clutch never drives further than the engine turns now (`driveline()` in `vehicle.js`), and on the crawl throttle it bites softly.
- **"weirdness trying to crawl in manual up these slopes … gearshifts in crawl mode make little sense"**: in automatic the lever [+] stands for a **pace**, which stays the same through the gears ("Crawl 4.5 km/h"); in manual for the engine speed ("Crawl 12 %"). While the gear changes the revs are held.
- **"the black puff penalty seems unfair for a WASD game"**: see 3.32. The height is felt as a fifth to a third less pull, and seen as a puff.
- **"can we add some ambiance in the menus?"**: the land of the chapter is to be heard in the menu and in the pause, the truck is not (`REST`, `listen()`, `rest` in `voices.js`); from the first touch or key on, for no browser lets a page sound before. [M] or "Sound on" turns it off, and the page remembers it.
- **"subtitles are in the middle of the screen"**: `room()` puts them at the bottom edge between the dash and the list of keys, whatever size the window has.
- **"no daytime control in the pause menu for africa?"**: `daybar`, without the button for rain, for the weather there takes its own course.
- **"lets make the redhead part of the konami code stuff"**: a new player has two co-drivers to choose from. She comes along when the back gate opens (`gate`, `muster()`, `partner()` in `main.js`), and only from then on does she drive for the blond one; until then the man with the hat does. Whoever had chosen her before gets the man with the hat until the code is entered. She is in no text and no picture that a player sees before that.
- Checks: `B/menus.mjs`, parts `plain`, `sabah`, `andes`, `say`, `day`; the crawl in `B/crawlkeys.mjs`; the crew in `B/mates.mjs`, `her`, `blond` and `gate`.

### 3.37 Snow after photographs (branch `snow`, evening of 26 December)

"Snow effects need to be cross referenced with real photos." "Snow accumulation is going to be interesting." About forty photographs of Land Rovers, of tyre tracks and of trucks at speed in snow were looked at, none was copied. What they have in common, and what was missing here:

| In the photographs | In the game now |
|---|---|
| A tyre presses a trench with sharp prints of its lugs into the snow, with raised, crumbling edges and blue shade in it. It stays for days | `src/prints.js`: a picture 30.72 m wide, 1.5 cm to the point, that rolls along with her and holds depth and pressing for every place; the ground reads it for height, shade and colour (`PRINT` in `puna.js`). Every piece of track is remembered and drawn again when one comes back. 3.5 cm deep on firm snow |
| No balls and no smoke, but a thin veil behind the tail, up to the roof, bright against the sun; coarse lumps fly low | `src/powder.js`: handfuls that the graphics card moves by itself: off the tread, stopped by the air after a metre or two, drawn up behind the tail; a wave of it out to the sides in deep snow; a burst when she lands |
| The gaps of the tread are packed white, the lugs stay dark at the edges; thick cakes in the arches and on their lips, on sills and mud flaps; the tail and the rear window frosted; the spare wheel white to one side | The coat (`mud.js`) has a layer of snow over the mud: `S` for every place, `rime` for every wheel. It is thrown on as mud is, holds better where it is cold and rough (`hold`), falls off in lumps when it gets too thick, and thaws from the bonnet first. On a dry road the treads are black again after a few hundred metres |
| When it snows, everything that faces up turns white, the far hills go first, and tracks show the ground | Above 3,000 m rain falls as snow (`src/flakes.js`, `snowfall()` in `main.js`): nothing gets wet and there is no thunder. `LIE` in `jungle.js` is how much lies on the land (0 to 1) and is read by everything that is lit. White after a minute and a half, tracks through to the ground, a white bonnet and roof. The sun takes it away again |

- **[Snow]** is the button beside the time of day (it says "Rain" in Sabah), in the corner and in the pause page.
- On ice there is a breath of rime and nothing else; what splashes out of a hole is clear water, not brown.
- Beside the hairpins the snow bears (6 to 8 cm): whoever slides up the bank comes down again.
- No tuft of grass and no loose stone holds on to a rock wall any more: 1,750 of them did, and it took a snowstorm to see it.
- In the cleft snow and ice climbed the walls in teeth as high as a man, because one square of an upright wall is two metres high and a hand wide, and the mask of the snow is painted from above. Now they end two hands' breadths before the foot of the wall and the rock begins there (`gaps()` in `puna.js`), as snow melts away from warm rock, and whatever is steep and above the brook is rock in any case.
- Looking back up from inside the cleft one saw the closed mountain that is only meant for the view from the salt, as a wall forty metres high with its paint drawn out in stripes. It is left out as long as the eye is in the cleft (`behind`).
- Weak chip, medium: start 36 ms, bowl 34, zigzag 35, house 38; in a snowstorm 41, 36 and 44. There the picture of the tracks has half the points and 8,000 flakes fall instead of 15,000.
- Checks: `B/snow.mjs`, parts `tracks`, `coat`, `fall`, `bank`.

**Learned here:** snow is white on white. Nothing of it can be judged from the side the sun is on, or with the picture shrunk: tracks and veil are only there against the light and in the shade of the truck. And 400 handfuls in the air were a dozen to the eye, because each of them had more holes than body: a veil is many thin layers, not a few thick ones.

### 3.38 Rock after photographs (`andes`, night of 26 December)

"Incredible work with the Andes redux. All I can ask for is more realistic canyon walls and slopes." Looked at: the Garganta del Diablo near Cafayate, a gorge of the right size in the same province, and the Quebrada del Toro, through which the railway to the clouds climbs. Nothing of them was copied. What they have in common, and we had not:

| In the photographs | In the game now |
|---|---|
| Hundreds of thin beds, leaning a little; hard ones stand out like shelves, soft ones sit back in dark gaps | `src/strata.js`: one list of 567 beds in walls (hard, up to a metre thick) and what lies between them (thin, crumbling), each with its hardness and colour. Everything that has to do with rock asks this list, so a ledge and its colour are always at the same place |
| Every bed is cracked into blocks, some are gone; corners from top to bottom where the rock has split; rubble at the foot | `src/gorge.js` (made anew in 3.80: joints, two grades, flat ground under it): a wall of its own on either side of the brook, thirteen metres high, along the traced foot of the rock (`rim()`): columns every 28 cm, rows at the edges of the beds, 217,000 corners in 50 pieces with three grades each. The strip makes room for it (`discard` in `puna.js`). Up to the height of a truck no stone stands further out than the ground she feels. Red blocks along the foot: `blocks()` in `litter/where.js` |
| Slopes cut by gullies with sharp ribs between them; walls and ledges across them; cones of rubble below every chute | `tools/make_gorge.mjs`: chutes in three sizes that run downhill and join, walls and ledges along the beds, then seventy years of rain and frost on every square metre (hard beds hold until they are undercut, what is too steep falls and lies as rubble). It writes only the difference, `assets/gorge.bin`, 794 KB: every metre of the mountain and of the valley sides (`worn`), every eight metres of the mountains behind the salt (`behind`). Road, brook, railway and house stay as they are |
| Brick red above all, lighter and darker, now and then a pale bed | `HUES` and `AGES` in `strata.js`. The first try had stripes like a cake |

- **Shade by height.** A wall is lit above and dark below. OPEN (`shade94.js`) knows now, in blue, how high the shade reaches, and a material that names a place before its wall (`FACE`) is asked for its own height.
- **Finer land where one looks at it**: `F` in `SHEET` (`andes.js`): two metres on the faces of the mountain, two and a half on the bluff by the railway, which has got its gullies by a formula.
- On the strip every steep place above the first ledge has shelves, bed by bed (`bare()`, `shelf()`).
- After a change of the land in `descent.js` or of the beds: `node tools/make_gorge.mjs`, half a minute.
- Weak chip, medium, eight places from the pass to the salt: between 2.3 ms faster and 2.3 ms slower than the version before (38 instead of 36 on the zigzag, 34 instead of 36 in the gorge). Building the walls takes 0.14 s.

**Learned here:** the land was not too smooth because of its paint. As long as the shape was a formula, every better paint made it look more like painted plaster. And water needs something to begin with: rain on an even slope did nothing for a hundred years; on a slope that already had a few channels, fifty years were enough.

### 3.39 Australia 1986, Cooktown to Darwin (`gulf`, `#australia`, 27 December 2026)

"Then let's create the Australian year next." The whole crossing as one drive of 1,760 metres with ten trials, each of which asks for something new from the hands. What is known about that year and what is made up: [docs/1986.md](docs/1986.md). How the trials were chosen, and what the building taught: [docs/DESIGN.md](docs/DESIGN.md).

**The land** is `src/gulf.js`: x = s runs **west**, z = -d **north**, nothing is bent. It is a savannah (`Savannah`) on another plan, so ruts, soils, sand and tyres do what they do in Tanzania. `DRY` in `world.js` means both. The order: lawn by the sea, the red hill, a black creek, tall grass, the Mitchell and its beach, the plain of the termites, scrub, the roadhouse, a gap in an escarpment, bare rock, the last creek, Darwin. Where what stands: `towers.js` (termites), `wood86.js` (trees; `KEEP` keeps them away), `litter/north.js` (what lies on the ground), `places/plan.js` (where people are).

| What | Where |
|---|---|
| Paint of the ground, all waters | `gulfland.js`, `brown.js`: a pixel of water knows how deep it is and which way it runs; the wood on the banks stands in it upside down, and so do she, the raft and whoever wades (`mirrored()`, a ray against a few boxes); froth closes where there is much of it and breaks up into threads (`froth()`); `part()` for what stands in the current, `boat()` for the raft |
| Trees, termite mounds, grass over the bonnet | `gums.js` (nine kinds for the `Grove` of `acacia.js`), `mounds.js`, `scrub.js` |
| What lives there | `fauna.js` (mobs of wallabies), `roo.js`, `croc.js` (a log that is sometimes no log), `wings.js`; insects at dusk and in the lamps: `swarm.js` |
| The trucks | `ninety.js`: Ninety and One Ten as in the photographs, with an upright winch, a flat rack and plates of Queensland. `model.setSpare(false)` takes the wheel off the bonnet |
| People and houses | `places/`: Cooktown, the roadhouse with its lawn, Darwin by lamplight |
| Sounds | `voices/north.js` hour by hour, `voices/outboard.js`, `voices/gear86.js`, what the ear is told: `ear86.js` |

**The trials** are held together by `tour86.js` (`Tour`), which takes the place of `Climb`. A trial is an object in a file of its own; what it may have is written at the top of `tour86.js`. To add one: put it into `TRIALS` in the order of the road, and numbers, flags, board, map, list and points follow by themselves.

| Trial | File | What is new in it |
|---|---|---|
| 1 The torn hill, 9 Split rock, 10 The last creek | `banks.js` | A gully between the wheels (`RUTS`), cracks (`CRACKS`, `GAPS`; `lay()` puts a ladder across one) |
| 2 Follow the hat | `hat.js` | Your co-driver wades ahead while she follows: `crew.lead()`, and `job.pace` lets a job run faster or slower |
| 3 Listen to my calls | `blind.js`, `aloft.js` | She stops, your co-driver climbs on the roof; from there the calls, worked out ahead; the eye is down in the grass (3.83) |
| 4 Across the Mitchell | `ferry.js` (physics), `ferrying.js` (model), `crossing.js` (hand signs, tiller, camera) | Ground that moves: `g.mv` in `vehicle.js`. The raft sinks, tips and swings under every wheel. While she backs up the eye stands behind the raft (`berth()`), or one would not see what one is aiming at |
| 5 Nothing to hold on to | `spare.js` | The spare wheel: on the bonnet or the back door, in the hands, in a hole, buried as an anchor. Works on every beach, trial or not |
| 6 The city of termites | `city.js` | A race; small mounds burst |
| 7 By the needle | `needle.js` | Compass and slip of paper on the page; true stars, moon and Halley's comet (`comet()` in `stars.js`). The four lines are in `legs.js`, and nothing stands on them |
| 8 The lawn | `lawn.js` | The owner waters whoever drives on it |

- **Days that go by.** Between four pairs of places the hours run as fast as she drives (`DAYS` in `tour86.js`), so the termites come at dusk, the roadhouse at sunrise, the rock at noon and Darwin in the last light. Only while the clock runs, only forwards; and where the light belongs to the place the clock waits (`DUSK`).
- **Colours come from slides**, by the ratio of red, green and blue in the sun; the table is in docs/1986.md. Dust and mud follow the ground (`under()` in `dust.js`).
- **What was taken out of the way for it:** bushes bend and break in Australia too (`brush.js`), the hints about air know this land (`BEACH` in `air.js`), and the start page fits on 640 lines again.
- **The end** is under the banner in Darwin: `arrive()` in `places/places.js`, nine seconds later the page with the ten results (`arrived()` in `main.js`, `sheet()` in `tour86.js`). The world stands still behind it, and one can drive on.
- **[R]** never puts her into the Mitchell or over to its other side (`bank()`, `safe()`, `home()` in `gulf.js`): under the raft `waterY` says there is no water, so the river is asked by its plan. A trial may have a place of its own to begin again at (`rescue()` in the trial, as the beach has), and whatever a trial remembers about the way it forgets in `fetched()`.
- **A crack taken at speed** cuts a tyre (`cut()` in `air.js`), with a call before it. The Wildcat may jump; that is what she is for.
- **Films:** scripted drivers tap [W] on and off, and one hears it at once ("the throttle seems to be pulsed", the owner said). For pictures nobody notices; for a film hand the page a gamepad of one's own (`navigator.getGamepads`) and let the pedal follow slowly.
- **Checks:** `tools/test_gulf.mjs` (the land, in Node), `tools/test_ferry.mjs`, `tools/test_north.mjs`, `tools/browser/gulf.mjs` (plays every trial with keys, KIND= for another vehicle), `tools/browser/places.mjs`. All in `suite.mjs`: `gulf*`, `places*`.
- **Speed:** the weak chip needs 29 to 37 ms on medium at 1600 x 1000, and 41 at the ramp of the Mitchell, where the river forest stands. A tree of 1986 costs about a third less than an acacia, its shadow a quarter.

- **State on the morning of 27 December 2026:** all 331 checks were run on this version or, for the other chapters, on the one five small changes before it. What does not pass is old and known: `sand-out-90` (14 of 16 places), `node-village-disco` (a walker 21 cm from the bodywork), `guide-arrow` and `road-lap` (they run out of time). Checks with real keys (`learn-*`, `deckplay-*`, `finish`) want the PC for themselves.
- **Open:** nobody has listened to the new sounds, they are only measured; no person has driven the chapter from end to end; people look plain from close by; the bank of the Mitchell is the most expensive view.

**Learned here:**

- Let somebody play it who has never seen it, from the first page to the last, and write down what happens. In an hour that found what forty checks had not: a trial one could win with one key, ladders nobody could see, no end at the end, and an arrow that led past a trial.
- Then let somebody read the code who asks only "and what if he presses [R] here?". Twelve faults, most of them about what a trial leaves behind when it is left in some other way than through its end.
- A river needs a depth in every pixel, not a colour. As soon as it had one, the same shader made the brown Mitchell and the black creek.
- A check that plays a trial finds what no look at the code does: the [E] beside the door that took the wheel off the bonnet, a tree in front of the flags, towers in the track, a tank that nobody had told what to do with a raft.
- Before believing that something got faster, measure both ways in turns. Thinner leaf shadows looked like a gain of a quarter in Tanzania; it was another program that had stopped. Nothing of it is in the game.
- The archive of the club, to which docs/1991.md and docs/1994.md link so often, went offline. Keep names and numbers of pictures, not only addresses.

### 3.40 Ready in half the time, and no waiting after Drive (`polish-start`, 27 December 2026)

A stranger waited 12 to 20 seconds for the first page, on a fast PC. Everything was done one after the other on one core, and a third of that was waiting for others. Where the time went, and what is done about it:

| What it was | Where the remedy is |
|---|---|
| The land, 25 to 40 % of it (Sabah 10 %), on the page's own core | `src/afar.js`: a thread that `index.html` starts with its first line. It takes up to three helpers along (four threads on 16 cores, one on four), each lays its own blocks of 16 rows, and wherever a step looks at its neighbours they exchange what they have (`*grid()` in `savannah.js`, `gulf.js`, `andes.js` and `raise` in `road/plan.js` stop there: `yield`). Tanzania alone takes 5.0 s, with four threads 2.9 |
| Pictures that are nothing but sums: sand, foam, dust, stones, tufts, the shadows of the clouds, mud and cloth of the villages, thorn leaves, the wet clay of Sabah | `src/dots.js`, `litter/skins.js`, `road/skins.js`, painted by a second thread, `src/painter.js` |
| What needs the page itself (faces, gum leaves) | `src/jobs.js`: done while the page waits for the land, one thing after the other. `src/ahead.js` keeps all of it: `ready(name, make)` hands a thing out if it is there, and makes it if it is not |
| The script waited for shaders at their first use, 3 to 4.6 s | `ask()`, `blank()`, `shades()` in `early.js`: every shader is asked for early, shadows and the pictures of trees and animals as well. `all()` waits for the lot without holding the script |
| Canvases painted by the graphics card held up everything else that wants something from it | `canvas()` in `defender.js` has them painted by the processor (`willReadFrequently`). Letters have softer or harder edges by a shade, nothing else |
| The gloss of a paint stood in the text of its shader, so the driver translated eight long ones that differed in a number | `uGloss`, a uniform |
| Files found one after the other, five trips to the server deep | The list of all 190 files in `index.html`, written by `node tools/preload.cjs`. **Lint says when it is old**: run it after every new file or import |

**It is the same world, to the last bit.** `tools/test_afar.mjs` lays every land with one to four threads and compares every number with the old way; `tools/browser/afar.mjs` does it in a browser, for the pictures too, and first loads the page with a browser that refuses threads: then the page does all of it itself, as it does in the one-file version (`pack.py` takes the lines with the threads out). Whatever a land keeps outside its lists (heights of hedges, the height of the yard, the grid of the shore) has to travel as well: `aside()` gives it, `again()` takes it. A new thing of that kind that is forgotten there shows in `test_afar.mjs`.

**After Drive** single pictures took 200 ms to several seconds. Three kinds: shaders asked for at first use (see above); whole textures sent again at every new day, 17 MB of trodden grass (`Press.clear()`) and 8 MB of mud (`Ground.refresh()`), now only the rows that something has touched; and vertex shaders that Direct3D makes a second time when bytes come in as fractions, at the first drawing and with everything standing, half a second for the people of Tanzania. So: **whole numbers for a shader are `uvec4` with `whole()` (`road/kit91.js`), or they are floats**. What the drive shows and the first page does not goes to the card while nobody has pressed Drive yet, one picture every fourth frame (`errands()`). When a branch tears something off her, her doubles are cleared of it in 5 ms instead of 45 (`Lean.sift()`).

Until `window.ready`, with an empty browser, on this PC (16 threads, RTX 2080 Super). The middle columns were measured while nearly nothing else ran, the right ones while nine other builders used every core, old and new in turns; there the seconds say little, but the work of the page's own thread does:

| | before | now | work before | work now |
|---|---|---|---|---|
| Tanzania | 18.0 to 20.5 s | 10.1 s | 27.4 s | 13.2 s |
| Sabah | 11.6 to 13.2 s | 7.5 s, before the clay went to the thread as well (another 0.9) | 13.4 s | 8.8 s |
| Andes | 19.8 s | 10.1 s | 23.8 s | 10.1 s |
| Australia | 14.8 s | 8.3 s | 19.3 s | 8.4 s |

On the weak chip every chapter gets ready and keeps its card. The steps now begin at these shares of the time (Tanzania, Sabah, Andes, Australia): the truck at 9, 11, 10, 12 %; the ground at 37, 35, 40, 39 (most of that is waiting for the land); the track, Sabah only, 52; grass or forest 60, 56, 64, 55; the crew 71, 72, 76, 66; the glow plugs 86, 84, 83, 81.

- **The click on Drive** used to lay everything out once more, though the first page had just done it: the Dutch truck fell on her side in 700 steps, the trucks settled, the soil was taken anew. Now `reset()` asks whether one of the two trucks has moved since (`S.laid`, `lie()`), and leaves that out if not. A day begun in any other way is laid out in full. That one picture is still the longest of the drive: 195 ms of work for the processor in Tanzania on the full PC, 380 before.
- **Left alone:** in Australia and the Andes that fall is for nothing (she is parked elsewhere right after), 0.12 s of loading. But she keeps its dents, so without it she would look different.
- **Seen once, not understood:** on the weak chip, while nine other browsers had left the PC two gigabytes of memory, everything that `standing.js` paints (banner, boards, drums) stood there black in the Andes. Four more loads were right, three of them read back from the card dot by dot. If it comes again: the picture of 2048 dots width had not reached the card.
- The engine recording is 4.5 MB of the 10.8 MB of a first visit. Nothing waits for it but the sound.

**Learned here:**

- `renderer.compile()` leaves out the shaders of the shadows and of everything that is drawn by the way (skies, photographs of trees). Those are the ones the script then waits for.
- A thread that hands work to another through a third waits for the busiest of the three. The helpers send their rows to the leader only, and he hands them all out at once.
- `section()` in `korongo.js` remembers a value for each millimetre, so what it says depends a little on who asked first. The threads draw the map first, as the page does (`sketch()`), or the land would differ in the last digit.
- On a busy PC look at the time a thread really worked (`tdur` in a trace, `Performance.getMetrics` with `threadTicks`), not at the clock.
### 3.41 The eye behind her (`src/eye.js`, polish round, 27 December)

One looks through it all the time and should never think of it. The chase camera used to stand 7.4 m behind her and 0.24 radians above her, always, and looked at her middle; so her own load hid 9 to 16 m of the road, and downhill all of it; in a bend it looked out of the bend; on the winch slope it looked at the roof; backwards it saw a metre and a half of ground; and every change of view was a jump. Now `src/eye.js` works it out, only arithmetic, and `camera()` in `main.js` sets the real camera from it.

| What | How |
|---|---|
| `Eye`, the view behind her | A few moods, each a number that goes softly to where it should be (`Soft`): **walk**, **fast**, **back**, **slope**, **bend**, **sky**. Distance, height, look and lens are worked out from the same numbers, so they move together. Low range has all of *walk*, high range three fifths of it |
| The ground ahead | `ahead()` takes the mean slope of the next 9 to 22 m of the way her front wheels point. The eye turns with it by four fifths: down it looks over her, up it comes down and sees the top. A wall is no hill, an edge counts like thirty degrees |
| Bends | It looks into them by the way her front wheels point: in a hairpin so far that the road stays in the picture, in an ordinary bend so little that one still sees her flank. In a cleft only as far as there is room (`clear()`) |
| From view to view | `Glide`: on foot, chase, bonnet, cab and tiller go over into each other in 0.5 to 0.8 s, round her or over her load, never through her. Beside the road, black screens, the finish and the pause stay cuts (`SOFTLY` in `main.js`) |
| From the first page into the day | `opens()`, `opening()`, `opened()`: where she stands on the same spot in both, the eye goes round her in 2.1 s while two doors slam and the engine starts, and the light goes from the hour of that picture to the hour of the day, backwards over noon. Any key that drives ends it at once. Only for the two buttons on the first page (`{ glide: true }`), not for `G.begin()`. Where she stands somewhere else it goes through black (`dark()`); in the forest there is no room for it, there it is the cut it was |
| Blows and speed | `Shake`: more than 8 km/h lost within a twentieth of a second, or down from more than half a metre, and the picture jumps with the bang and is still again after a third of a second. At most six tenths of the rhino's blow, and nothing while hers lasts. From 40 to 85 km/h the lens opens from 46 to 54 degrees, and she stays 8 to 9 m off instead of falling back to 10.5. On rough ground at speed it trembles by eight hundredths of a degree at the most, by what she really feels (`accUp`): on the salt not at all |
| The hand on the mouse | It always wins: the height one has chosen stays, also over getting out and in, until one presses [C] or she is put somewhere else; while one looks round, nothing begins to move by itself |
| Beside the road | Faster than 25 km/h that camera waits some fifty metres ahead, lets go of her 8 m after she has passed, and stays on one side three times running (`beside()`) |
| On foot | He has weight: nearly at his pace after a quarter of a second, a hand's breadth further when he stops, and his head goes up and down with his pace |

**A wish: `S.wish`.** A trial often knows better what matters. It sets `S.wish = { yaw, up, far, tilt, at, share, secs }` in every picture for as long as it wants something, and all of it may be left out: how much further round to the left, higher (both radians), further back (m) and looking up more (radians); `at: [x, y, z]` a point that is to be in the picture too, and `share`, how much of the way from her to it the look goes; `secs`, how softly. Whoever no longer sets it lets go, and the view goes back just as softly. The mouse is stronger. `both(W, truck, camYaw.v, [x, y, z])` makes one that has her and a place in the picture: the eye swings round until it looks past her at it. Three use it: the pull on the Dutch truck, in Tanzania and in Sabah (`coming()` in `main.js`), and "By the needle" (`SKY` in `needle.js`: lower and looking up, so that one sees the stars one steers by).

Whoever has asked his computer for less movement (`prefers-reduced-motion`) gets cuts and no shaking (`STILL`).

**As it always was** (mood `calm`): while your co-driver works or hangs out on her side, backing on to the raft, the train on the viaduct, the finish. Whoever builds a view like that hands it in as `crew`, `wide` or `lift`, and everything above steps back.

**Measured**, the same steady driver on the same roads with the old and the new view, picture by picture (Discovery, 145 to 257 s in each chapter; `hidden` is the ground before her nose that she hides herself, in the middle and in nine tenths of the pictures):

| | hidden before | hidden now | road 20 m on is out of the picture |
|---|---|---|---|
| Sabah, the convoy road, 26 km/h | 36.5 / 40 m | 19.5 / 21.5 m | |
| Sabah, the ruts, 13 km/h | 36 / 40 m | 10.5 / 11.5 m; in low range 7 to 8 m | |
| Sabah, down to the river, 13 km/h | 12 / 23 m | 9 / 20 m | |
| Andes, the zigzag, 26 km/h | 29 / 40 m | 15.5 / 40 m | 7.0 %, now 5.1 % |
| Andes, down to the brook, 20 km/h | 18.5 / 40 m | 11 / 18 m | 12.1 %, now 5.6 % |
| Tanzania, the first road, 26 km/h | 15 / 18.5 m | 11 / 12 m | |

No leap in any of it, before or now (one crash in the red road's first hairpin left out): she and the eye move against each other by at most 13 cm from one picture to the next (12 before), it turns by at most 53 degrees a second (53 before), never closer to the ground than 1.9 m (0.6 before), and for one picture out of 40,000 in a tree. One step takes 5 to 8 millionths of a second; at nine places a picture costs the same as with the old view, within what a busy PC makes of it (triangles from -3 to +3 %, the same drawing calls); on the small Intel chip in the middle grade 37.0, 41.3 and 43.5 ms with the old view, 36.2, 41.1 and 42.1 with the new one, in turns.

**Checks:** `node tools/test_eye.mjs` (without a browser: laws on made-up ground, and the hairpin, the zigzag and the way out of the cleft with a real truck) and `node tools/browser/eye.mjs <port>` with `first`, `views`, `blow`, `wish`, `side`; in the suite `node-eye` and `eye-*`. For looking: `G.view.eye` has every mood by its name.

**Known:** in the first quarter of a second the way over the roof passes the tarp by a hand's breadth on the 110 with all her load; branches and leaves are not trunks, so in the forest one may hang before the lens for a moment, as before; on a very narrow ledge of rock the eye may pass half a metre over the stone.
### 3.42 The driving screen in one hand (polish round, 27 December 2026)

What was wrong: the best second of a trial looked like small talk, messages wiped each other out after 0.3 s, and every chapter had its own boxes. What it is now, and where:

- **The end of a trial is a slip of paper** (`src/slip.js`), where its card stood: name, points that count up in 0.6 s, the time, one line. A perfect one gets a red rubber stamp with a star, 1.1 s after the slip has come in; the thud (`noise('star', 1)`) falls together with it, and whoever stands by the road cheers. It stands for 6.2 s, the next card waits for it, and what comes next is said below only when there was time to read. One function for all four chapters, `finishTask({ star, tale, why, word, next, of, after })` in main.js, and all of it may be left out; `word` is what your co-driver says to it a second later ("They will have rebuilt by Thursday.", or at the top of the wall "There it is. The lake.").
- **What the points were taken for** (`src/points.js`): everything that costs something goes through `fine(S.task, 10, 'one pole', 'poles')`. At the end the slip says the two dearest things and the clock: "One pole 10, the clock 2: 0:28 is good." A trial with `tells(task)` speaks for itself, and only the clock is added if it took more than 4 (a trial with sums of its own puts what the clock took into `task.late`, as the raft does). Nobody is told a fine while it happens (docs/DESIGN.md, rule 3): "Ten points" is gone from all calls.
- **A star everywhere.** `S.star[id]` is kept in all chapters now: `star` if it is given, or the trial's own `shines(task)`, or 100 points. On the road to Burundi the rules are the old ones, and the slip says what was missing: "The star is at 0:15.5."
- **One voice at a time** (`src/talk.js`, without a page, checked by `tools/test_talk.mjs`): `call` comes at once and holds the place until it has been read, `answer` is what a key has to say and comes at once too, `say` waits until the line before it has been read (3.5 words a second, at least 1.8 s; one place to wait in, for 6 s at most), `chat` waits for 2.6 s of silence and is dropped rather than late. The same sentence does not come twice in a row, and a line that begins with "Stop!" is a call, whoever says it. A trial that is steered by words has `calls: true`, and then nobody shouts about the car (nerves.js).
- **The card**: as long as she stands before the flags its time stands still. Once she has crossed them it shrinks to its title and is gone two seconds later. If it only comes up at the flags it stays long enough to be read.
- **One look**: a plate for the clock, for the trial (what counts first, its clock always last, every figure in a place of its own width) and for the arrow; behind instruments and keys no boxes but one soft shade in each corner. That shade is a painted picture of 96 x 96 (`--soft`, main.js), stretched. How dark it is follows the ground and the light (`shadow()` in main.js), and over snow it is as blue as the shadows there (`--tone`), or it looks like dirt. Measured against what lies behind each letter: 4.6 and more on snow and salt, where it was 2.2 to 3.1.
- **Every key stays, but quietly**: after four seconds of steady rolling the list and the switches that are off step back to 45 %, and are there at once when she slows down, when a key is pressed that is not for driving, or when the mouse moves. Not in the practice drive, on the cable or while somebody works. `quiet()` in main.js.
- **The practice drive** begins with [W] [S], [A] [D] and [P] in the corners; every lesson brings its own (`keys` in LESSONS, `unfold()`).
- **What is offered can be done**: while she tumbles everything fades but the gauge that tumbles with her; no ladders for a truck that leans at 60 degrees; [S] Back out when something stands before her bumper and pushing did not help; at the tiller of the raft only four keys are left; the hint for the tyres comes when she stands or has slipped for two seconds, and stays for four.

Tried and left: a radial shade over a third of the picture, as in the first mock-up (on snow it looked like smoke), and one of plain dark brown (over snow it looked like dirt). Prompts that wake the keys had been tried on the mock-up: the keys were quiet for 5 of 75 s then. How long small talk waits (2.6 s) is a guess.

What it costs: nothing that can be measured. On the salt at 34 km/h, style and layout 0.31 ms a picture against 0.34 before, script 7.6 against 7.9. On the weak graphics chip, Medium, on the way down from the pass, four times in turns with the version it was begun from: 27.8, 27.9, 34.7 and 20.8 ms a picture in the middle against 27.9, 20.8, 34.7 and 27.8 (the PC was busy with other things, so the runs differ, but the two versions do not). At first the shade was a blurred shadow; since the needles beside it move with every picture, it is a painted picture now.

Known: a call that comes less than a second after another one still wipes it away, on purpose. In the tall grass of Tanzania and on the last lap small talk finds no gap any more. How many metres before its flags a card comes up is up to each chapter.
### 3.43 The pages round the drive (`polish-menus`, 27 December 2026)

Loading page, first page, pause and end were built chapter by chapter: a black page while it loaded, an end in three chapters and a subtitle in the fourth, three names for one button, a day that only Tanzania remembered. Now there is one of each for all four. How they look stands in `index.html`, what is on them in `src/pages.js`.

- **Loading.** A still of the first page of that chapter lies behind the words (`assets/stills`, 1000 x 500, about 43 KB, a little out of focus). It is twice as wide as high because the eye of the first page keeps the height of its picture, so the still lies exactly over the living one in every window up to that shape. When the game is ready the loading page fades in 0.6 s, but only after two real pictures have been drawn behind it (`uncover()` in `map.js`). Over it lies the map of the chapter (3.71). What it says is an inline script in `index.html`, so it stands there from the first picture on; only facts from the notes of each year, nothing ASSUMED. The still of another year begins to load as soon as somebody points at it. **Whenever a first page looks different, take the stills again:** `node tools/browser/stills.mjs <port>`.
- **The bar is honest.** Which share of the waiting is over at each step stands in one place, `SHARES` in `map.js`; `node tools/browser/bar.mjs <port> 3` measures it on a quiet computer and prints the lines to put in. From the second time on what counts is how long it took on this very computer (`ct-load-<chapter>`). Between two steps the bar moves by an animation of the browser's own, so it goes on while the script is busy.
- **All pages begin at the same height** (`--top`), whatever is on them, so the title stands still from the loading page to the first page, and nothing moves when somebody chooses another truck. Texts have fixed heights: four lines for `#lead`, two for `#about`.
- **First page of the Andes:** she stands just below the pass (`PORCH`, metre 686) with the snow, the red hills and the blue mountains behind her. The critic had proposed metre 712 looking back; looking ahead one sees the mountains.
- **A day that goes on** (`keep.js`): after every trial, in every chapter, points, stars, hour, damage and what has come off her go into localStorage, the photographer's pictures and the dents (`kept()` and `wear()` in `dents.js`) into an IndexedDB. `Keep.read()` believes nothing it has not checked. Whoever changes the form counts `V` up. In Australia the hour is that of the next trial and not the one that was kept.
- **The end** is `ending()` in `pages.js`; the chapter hands over its rows (`sheet()` in `climb.js`, `tour86.js`, `trials.js`, `sheet()` in `main.js` for Sabah). A line under each trial is as long as its points, 100 of 100 is a star everywhere but in Tanzania, which has rules of its own, and a click on a row takes one there again. The first button is the next year: the next in the row where nothing has been reached yet, then the one in which most is still to be had (`onwards()`). The Andes: five seconds after the salt, and once more when the very last trial is done later on. While the page is open the picture moves over by 15 % of its width (`room4()` in `main.js`, `setViewOffset`).
- **The pause:** the keys lie on a sheet of paper behind "Controls". Every list is made by `list()`, and its numbers stand on the maps as well: in the Andes and in Australia (`numbers()` in `chart94.js`) and in Sabah, which has a strip of its road now (`chart93.js`). A click on either does the same. "This trial again" shows while one runs; on the road to Burundi it costs what holding [R] costs, and says so.
- **The same words everywhere:** Drive, Carry on, This trial again, Everything again, First page. What throws points away changes its own words for three seconds and waits for the second click (`twice()`).
- **The gauge of the tyres and the loading bar were both called `bar`,** so the last step of the loading had no bar in the Andes, in Australia and in Tanzania. The loading bar is `loadbar` now.
- **Known:** the shares of the loading were measured on a busy computer. What is large in a kept day is written beside the game, so whoever closes the tab in the very second in which a trial ends keeps the points, but perhaps not the last dent. The day of Tanzania still lies under its old name and number (`v: 3`), so days from before this version go on. The keys on the loading page are those of a keyboard; whoever comes from another chapter with a gamepad or a Steam Deck in his hands sees none (`ct-hands`).
- **Checks:** `node B/pages.mjs 8093`, or one part of it: `load`, `first`, `keep`, `pause`, `end`; in `suite.mjs` as `pages-*`.
### 3.44 What one hears, put right (polish round `sound`, 27 December 2026)

A critic had measured a hundred scenes: the messages a page sends to its sound thread, played through `src/voices.js` in Node with the real recording of the engine, once as a whole and once voice by voice. The same drives were recorded again afterwards from this version. Everything here was measured, nobody has heard it yet.

**Left and right.** `pan` above 0 is the listener's right (`from()` in `hear.js`). Seven voices had it the other way round, so convoy, train, herds, people, radio, rhino, valve and camera stood mirrored inside a world that was right. A voice of one's own takes `left = min(1, 1 - pan)`, `right = min(1, 1 + pan)`, or the sine and cosine of the others. `tools/test_sides.mjs` asks every voice of every land for every sound whose name stands in its file.

**The engine from outside** (`OUTSIDE` in `voices/engine.js`, a commit of its own). The recording has a hole of 8 to 20 dB between 150 and 400 Hz and is 4 to 9 dB too bright above 1.5 kHz: the same that was heard in the cab, only there it was repaired (3.23) and outside not. Held against a recording of a real engine of this kind from behind her tailpipe, at 37 speeds and loads, third by third: 7.2 dB apart before, 4.2 now. One bump at 257 Hz (7 dB at tick-over, 12 from 1400 rpm on), one soft step of -7 dB at 1 kHz, and four numbers that keep her as loud as she was at any speed and load, within 1.5 dB. The bulkhead (`e`) and what goes straight into the cab are what they were to the last bit: 4 million samples compared. Above 2 kHz the engine lay 7 to 9 dB over the tyres on a dirt road; now both are about as loud, and that is where gravel, sand and snow differ. `tools/browser/cab.mjs` keeps watch.

**The ground** (`mud.js`, told by `high()` in `hear.js`). Snow: a soft rush without grit or stones, deeper the further she sinks in, a creak below 10 km/h, and the load stops rattling. Ice: next to nothing, a tick now and then, a squeak when a wheel slips. Salt: hard, with a fine dry crackle. Gravel: the road of 1994 is gravel and has more grit than the dirt of 1991. High grass brushes along both sides (`p.brush`, 0 to 1). Any two of them differ by 6 dB or more in at least 7 of 23 thirds. Sand and snow come in surges (`W.swell`), and a wheel that spins in sand chokes on it now and then. From behind her the wheels are set as wide apart as her track fills the picture.

**Three small answers** (`voices/marks.js`, in every chapter): `noise('tick', n)` for a gate, a gap or a post, each a step higher; `noise('done', 0..1)` when a trial is over, a stopwatch and a slip of paper; `noise('star', 1)` when it was perfect, a rubber stamp `STAMP` = 0.75 s after the call and two knocks on the roof 1.30 and 1.47 s after the call (`{ wait: s }` as the fourth argument moves all of it). 'done' and 'star' are made to be called in the same moment: the slip lies still after half a second, then the stamp comes down on it. No fanfare. In the cab they are as loud as outside.

**The balance.** Before and now, LUFS over the loudest 0.4 s, and in brackets the truck or the place around it:

| Sound | Before | Now |
|---|---|---|
| Letting air out (idling -33) | -19 | -31 |
| The photographer's camera (herd -31) | -20 | -30 |
| Fist on the bonnet, first and in a fury (-20) | -37, -33 | -24, -20 |
| Pole struck at 50 km/h (-19) | -33 | -24 |
| Termite hill (-18) | -33 | -23 |
| Raft against a tree (motors -20, now -22) | -33 | -25 |
| Horn of the train (-18) | -28 | -16 |
| Spare wheel falls (-29) | -50 | -27 |
| Hook on a tree 18 m off (idling) | -48 | -35 |
| One's own step (lake -33, forest -38) | -43 | -39 |
| On foot on the pass, by day | -52 | -38 |

- Driving into the last creek the water alone reached -7.5 LUFS over 0.4 s, with peaks of 1.4 that the limiter had to take; now -11.5 and 0.6. Two things did it: where a steep bank brings the eye within three metres of her rear axle, the wheels count as near as from behind her elsewhere (`W.g`), and all water goes through a soft knee of its own at 0.4 (`water.js`). The river of Sabah is as loud as it was (-14).
- A 110 or a Ninety is some 2 LU louder in the cab than behind her, not 3 to 4.5 (`loud`, `floor`, `gears` in `CABS`; the shape of the spectrum is the same).
- Over all hundred scenes together nothing got louder or quieter on the average (0.0 LU), and the limiter of the mixer has 0.10 s to work on instead of 0.13. More than 2 LU apart are only the ones that were meant to be: the pass by day and by night (+14, +10), the valve (-5), the first page of Tanzania (-4), the last creek (-3), the raft and the camera (-2).
- `REST` in `main.js`, how loud the land is while a menu is open: all four first pages between -31 and -32.5 LUFS.
- In the Andes only ice answers to 'crack' (`Mixer.hit()`), and llamas hum (`Llamas` in `beasts.js`) where a zebra would bark.
- `ear94.js`: it always blows on the pass and over the bowl; and the brook gurgles under black ice from 12 m on, before the ice breaks. `ear86.js`: the Mitchell is heard some 55 m before it is seen. `p.rush`: the wind she makes herself, with the third power of the speed.
- **The cicadas of Sabah** fall silent one after the other between metre 771 and 794 (`p.hush`), some fifty metres before the first thunder at 842. Who says so on the screen says the truth from metre 805 on.
- A late splinter of a cane that had already fallen silent asked for a place that did not exist and stopped the whole sound thread. It came up in `test_sound.mjs`; repaired in `knocks.js`.

**Checks:** `tools/test_sides.mjs`; `tools/test_ears.mjs` with its parts `ground`, `marks`, `balance`, `sky`; both in `suite.mjs` (`sides`, `ears-*`). `test_north.mjs same` holds the other three lands against the version of this round (`BASE`): whoever changes a voice on purpose moves it.

Known: only measured. Snow, ice, salt, grass, paper, stamp and llama have no recording behind them. At full load a rest of 5 dB is left between her and the real engine, mostly between 60 and 160 Hz.
### 3.45 Polish: the land, the sky and the light (27 December 2026)

What an art director had written down after 1,250 pictures, repaired in the order of its weight. Nothing here adds a picture, a pass over the whole screen or a shader of its own; the only new drawing call is the trough under the gorge.

| What was wrong | Why | What is done, and where |
|---|---|---|
| The sky shone through the rock of the Andes: 228 holes in 136 of 786 pictures along the whole road | Far off the ground is evened out (`plain.js`) and lay lower than the sheets beside it, whose rims hung down 1.5 m. In the gorge the ground is not drawn where the broken rock stands (`discard` in `puna.js`), but the rock cut the corners | Rims of 12 m, the far ones of 45 (40 in the other two chapters, where there were slits on the horizon). In `gorge.js` the wall looks for the ground from 1.6 m before its foot on, and `under()` lays a floor (`OUT`) under the ground before it and a trough of rock behind every gap, one mesh, drawn last. The free edge of the lid hangs down (`cover()`). (Floor and trough went again with 3.80, where the ground lies flat under the wall.) None is left. **Check: `holes-andes`, `holes-australia`, `holes-plain`** (sky painted magenta, everything that stands on the ground taken away) |
| By day one drove under a white sky | The camera shows the lowest nine degrees, and there every sky is palest | `LIFT` in `clouds.js`: a direction gets the colour of one that lies higher. Deep in the Andes, gentle elsewhere, nothing when the sun is low (`LOW`): dusk is as it was, and the first page nearly |
| Clouds against the sun were grey paper | Before a white sky no edge is bright | `rim`, `SEAM` and a little less white round the sun, same place. Their shapes are untouched |
| A burning sky over grey sand | The light from the sky stayed blue | `ember()` in `hours.js`, one word in `weather()` of `main.js`. Half as much in Australia, where the earth is red by itself |
| The road under the wheels was felt | Its stones were only read for the middle of the road | The same picture for the lines of the wheels as well, within 16 m (`n_` in `plain.js` and `gulfland.js`): free |
| Green hills like a golf course | One green | `svGreen()` in `grass.js`, three of them by two numbers that are read anyway, blades and ground alike; and more mottle far off where it is green |
| The first minutes of the Andes | An even brown slope ahead, stones painted flat that one sees from the side, a white ribbon of ice | `HEAD_` in `puna.js`: on the head of the valley the gullies of `carve.js` twice as deep, and the last snow in them. `low_`: painted stones step back at a flat angle. `trickle()` in `andes.js`: ice of changing width with holes in it; **on the road itself it is to the last bit what it was** |
| The hill at the lake was sawn off, a strip of land hung in the air | Two steps in the heights of the far land: 80 m within 36 m, and the wall of the rift that ended at x = 1650 | `west()` in `road/plan.js` (only beyond 180 m to the left), `hills()` in `savannah.js` |
| Popcorn, paving on beaches, boulders on their tips | Leaves had one colour everywhere; dried mud was laid on sand; blocks stood on the ground | `layer()` in `litter/where.js` mixes in the soil, the edge of a layer is three times as soft, no `clay` where there is sand, and `sunk` in `stone()`: a block goes into the ground by so much and grows by as much, so a wheel finds the same height |
| Rock of trial 13 | One texel of the map of another hill, and an edge as sharp as the grid | `soften()` in `plain.js` (only for the picture), and in `granite.js` streaks, a warmer grey, and the earth it lies in on its rim |
| The wall beside the road in the Andes | The shadow it throws fell on its own front as a comb | `shadowSide` and more joints in `cliff.js` |
| Reeds as a fence, pale ghost leaves round the mango, lilac earth in the rain, streaks instead of leaves, a flat horizon | | `reeds()` in `road/shore.js` (stands and gaps), the leaves of a coarse crown come out of the fine one (`STILL` in `road/kit91.js`), less mirror and less blue in damp soil (`damp` in `plain.js`), sprays seen from their edge go (`acacia.js`), `BREATH` in `hours.js`: a thin haze that begins at once |

**Speed** on the weak chip, medium, 1280 x 720, the old and the new shaders of ground and sky changed every four pictures in the same page, by the clock of the chip itself (`EXT_disjoint_timer_query_webgl2`): Tanzania 28.27 to 28.24 ms (five places), Australia 25.55 to 25.43 (four), the Andes 29.73 to 30.15 (four). Two looks into the soft noise went from the slopes of the Andes to pay for it. Flicker while the camera glides, counted in both versions at six places: the same within five per cent.

**Learned here:**

- **Direct3D works out a branch for every pixel, wherever it lies**, if nothing in it asks for a slope. Eight looks into the soft noise behind `if (vW.x > 1735.)` cost 1.3 ms on the salt, four hundred metres from the nearest place it was meant for. Better to draw something out of what is read there already.
- **Two frames in one page are not a fair race.** The second was 4 to 9 ms slower than the first with the same files in both. Changing the shader within one page is one, and a clock on the chip does not mind who else is using the processor.
- What hangs over a gap must be drawn after what hides it. The floor of the gorge cost 2 ms as long as it came before the ground.
- A hole is easier to count than to see: paint the sky magenta, take away everything that stands on the land, and fill from the upper edge.

**Known faults:** a hairline of light where the beach of the lake falls away, one pixel high, seen from the pass 440 m off; small notches in the outline of the gorge against the sky; close to the bottom of the picture painted stones on the slopes of the Andes are still drawn out a little. Where the thin haze comes from is by eye (ASSUMED), so are the greens and the snow.
### 3.46 How she answers (`polish-hands`, 27 December 2026)

What nine critics found about the hands: a cable that threw her into a tree, a winch one could only watch, a pause of half a second before every start, slides nobody could catch, orders that were refused and forgotten.

| File | What it does |
|---|---|
| `src/drum.js` | The cable while it is on, pure arithmetic: how much her wheels help the winch (`help()`, `truck.claw`), what the driver's foot does for [W] meanwhile (`foot()`), when a double line is laid (`heavy()`), how the weight comes off before the hook does (`ease()`), whether her brakes would hold her without it (`rolls()`), and what happens when she drives off with it (`loose()`, `drag()`, `winch.free`) |
| `src/steady.js` | `watch()`: the hand that is there in every step of the physics, on every land, for whoever drives a truck (not the tank). `gather()` takes out what is too much of her swing back after a slide; `evens()` says how level the ground is; on level ground she does not go over in a slide or in a bend above 20 km/h |
| `main.js` | `slack()`, `letting()`: [Q] and [E] pay out what is needed by themselves; `hauling()`; `soon()`, `waiting()`: an order that comes while she still rolls; `lying()`: the engine dies in a roll; `rush()`: he hurries home |
| `right.js` | `choose()`, `ringed()`: the best ring stays the best one, and the ring on the ground is one that works |

- **The cable that threw her** (the worst fault of the game). On a double line the drum counts what goes there and what comes back, so `winch.out` is `lineLen()` times `parts`. `slack()` forgot that, and half of the cable was gone at one blow: 36 to 42 km/h into the tree, at the very moment the game said "[Q] brings the cable in". Now the drum pays out until there is no weight on the cable any more (0.5 m/s, a second or two), at every tree and at every load, and then he goes for it: 0.7 km/h at most. If she comes along with the cable, her brakes do not hold her there, and he says so. On a slope steeper than what her tyres hold he says it before, once ("Sand ladders under the wheels first, or [Q] all the same").
- **The winch in hand.** Whoever pushes with the wheels while it winds comes nearly twice as fast; whoever leaves the foot down digs, throws mud and gains nothing ("Less gas, she only digs. Short pushes!"). [W] has no half way, so the foot is clever for `PATIENCE` = 2.6 s: it keeps the wheels at 1.25 m/s more than she moves, or on firm ground at the pace of the cable. Then it goes down. A third of a second off the key, and it begins afresh. [Shift] with [W] and half a trigger never get too much. The engine stays cool in the Andes that way (95 degrees; with the foot down it used to reach 116).
- **One line, or two.** He used to lay it double wherever it reached, and she came half as fast for it. Now only before the two walls, up the steps of wet clay on the last climb (a single line was so fast there that she went over more often), where it takes more than 62 % of what the winch can pull, and where a single one has just stood still for three seconds.
- **All of the cable is in** 2.9 m before the tree now (`NIGH` in `main.js`), not 1.5: her nose stood against the trunk, and on the last climb the next cable, to a tree on the other side, pulled her over it (the short one and the Discovery went over there with nothing but [T]). It takes one cable more for that.
- **"Now, on the gas!"** comes once, when the rear wheels get to the wall. That was measured: a push there saves a quarter of the time, at the front wheels a tenth.
- **"THE CABLE!"** and a fist on the roof: she is faster than 8 km/h with the hook still on, and six metres from the tree or already leaving it. The drum runs free then, holds her with 1.5 t over the last six metres, at her middle and not at her nose, and only then comes the jerk. Whoever stops within six seconds has it taken off without asking.
- **The first answer.** Pulling away, the lever goes into first or reverse in 0.30 s instead of 0.55 (`AWAY`), and the engine follows the pedal meanwhile. Who stands and presses [S] does not wait before that any more. Whoever has braked to a stand with a key has 0.75 s to let go of it before she runs the other way (it was 0.9): with less, somebody who only wanted to stop rolled backwards. Changes on the move take what they took.
- **Slides.** A slide builds up as before; the way back is held. The hand only counts for 0.9 s after a slide. In holes and on slopes nothing has changed: at 15 to 25 km/h the waterhole throws her over in 12 of 36 runs, before 14 (`TWIST`; with a kinder number it was 9, and speed would have paid).
- **Careful drivers need the same time as before**: rain 0:13, palm flat 0:10, slalom 0:25, zigzag 1:04 (straight down it still pays 60), the bowl 83 points, the salt 1:05 (1:08), the river, the rock and the arrow from trial to trial to the second. What has changed is what happens to those who steer late: on the last lap 4 of 6 got round it, now 12 of 12, in 58 to 125 s and for 10 to 75 points; a careful one needs 45 to 49.
- **One bend.** The driver takes the wheel back later and less when a tyre lifts (`hands.js`), because the hand above holds her meanwhile. Do both or neither: with the hands alone she went over.
- **Righting her**: the place that is named when one takes the hook stays the best one. The ring on the ground lies square to her, [E] digs the wheel in there, and elsewhere it is [F].
- **After a roll** the engine coughs and dies, it is quiet, and only after 3.4 s your co-driver finds words. [E] and [R] work at once. Back on her wheels, with somebody at the wheel, she starts by herself.

Measured in the game, before and now (110 / 90 / Discovery):

| | [T] alone, before | now | [T] and [W] held, before | [T] and pushes with [W], now |
|---|---|---|---|---|
| The bog, the first 14 m | 75 / 70 / 73 s | 43 / 40 / 42 | 75 / 70 / 73 | 30 / 28 / 30 |
| The step | 52 / 49 / 51 s | 50 / 44 / 48 | 38 / 36 / stands | 30 / 29 / 29 |
| The high ledge of the wall | 52 / 50 / 51 s | 49 / 46 / 47 | 39 / 37 / 37 | 33 / 31 / 31 |
| Up on the winch | 67 / 58 / 62 s | 68 / 58 / 63 | 69 / 45 / 47, up to 116 degrees | 36 / 31 / 34, 95 degrees |
| The beach, wheel 75 cm deep | pulls it out | pulls it out | 60 / - / 60 s | 41 / 40 / 40 |
| The last climb, all of it | stuck / over / over | 507 / 491 / 492 s, 6 cables | 459 / 447 / 451 s, 5 cables | - / 405 / 405 s, 6 cables |

| | Before | Now |
|---|---|---|
| [W] from a stand: the revs move, she moves | 0.57 s, 0.68 s (1.15 at the pass) | 0.03 s, 0.32 to 0.37 s (0.32) |
| [S] from a stand: reverse is in, she moves | 1.00 s, 1.05 s and more | 0.32 s, 0.37 to 0.55 s |
| Handbrake turns on salt and snow, a driver who steers against them well (Discovery): caught, spun | 5 of 12, 4 | 11 of 12, none |
| Handbrake turns on level grass and red earth, three trucks: on her side | 16 of 189 | none |
| [A] held at 36 km/h off the road: dips in a bend | 1.1 / 1.8 / 1.4 | 0.8 / 1.1 / 0.9 |
| Sand ladders collected; 13 m of cable brought in | 22.9 s; 10.9 s | 15.5 s; 8.1 s |

The last climb with the driver of `B/climbs.mjs`, seven run-ups each: everybody up, nobody over. One Ten 397 to 422 s, five cables, 96 to 100 points; Discovery 469 to 494 s, six cables, 87 to 90 points (before 542 to 560 s, six cables, 79 to 81). On slopes of 15 to 27 degrees as many go over in a handbrake turn as before (12 of 36, before 13).

What it costs: 0.001 ms of script a picture.

Checks: `node tools/test_cable.mjs` (`bring`, `help`, `run`, and `hill` for a table), `node tools/test_slide.mjs plain|andes|gulf` (OLD=1: without the hand), `node B/cable.mjs 8093` (`up`, `bog`, `cry`, `soon`, `far`). The drivers of `bench_slow.mjs`, `bench91.mjs`, `test_flat`, `test_road`, `test_guide` and `test_yard` drive with the same hand as the game.

Known: a driver who steers against her turning for as long as she turns, a quarter of a second late, still weaves by some 10 degrees to either side on salt, but never spins; your co-driver runs at 5.4 m/s on the way home; the fist on the roof borrows the sounds of wing and door; on the beach of 1986 whoever keeps [W] down runs ahead of the cable once the sand has let go, and is told so.
### 3.47 The trucks and what they throw up (polish round, 27 December 2026)

Nine critics looked at the game; this is what became of their findings about the trucks.

- **She stands on the ground** (`stand.js`). On grey days she floated, for two reasons: the shade under her was soft and without a dark core, and gravel, leaves and grass knew nothing of it: a patch of pebbles lay bright under her in the middle of it. Now one function says for every pixel near a truck how much light she leaves: dark under her, darkest where a tyre touches, fading over a metre and more. The bare ground of all chapters asks it (`plain.js`, `ground.js`), the thin layers and stones of `litter.js`, and grass gets the same from `svUnder` in `press.js`. It lies beside her when she lies on her side, and gets thin and wide when she flies. In full sun nothing has changed (`old` in there); without sun, in the shade of a cloud or a mountain (`dapple`) the new shade takes over; on snow, ice and salt (`gPale`, set in `puna.js`) it reaches further and is blue. Worked out only for trucks that have moved, and only for pixels where `standBy` says that one is near. On a grey day the ground under her now has 22 % of the brightness of the open ground beside her, as it always had in Sabah; it was 84 %.
- **Dust.** A tyre that has been in mud or water raises none for the first eight metres, and after twelve as much as any other (`soiled()` and `DIRTY` in `dust.js`). On the trail of Sabah there is only a thin haze over the dry convoy road, in the yard hardly any before nine. With a low sun in one's back dust throws back less and paler light (`dull`, `low`, `k_` in `billow.js`); against the light it glows as before.
- **Signs get dirty**: flag, badges and names keep a veil and a third of the splats, plates less (`uKept` in `mudify`). Plates of the Andes say L94, and only the flag stands on the wings there.
- **Thrown water** (`spray.js`, plain numbers, half the time of the old picture): streaks and drops instead of flames. Foam is one froth over the whole water, of which every patch shows a piece with an outline of its own.
- **Flaps and aerial** (`sway.js`): springs worked out once a picture for each truck, the shader of the paint bends whatever of a loose material hangs or stands there. The flaps are drawn in two pieces (`rubber()` in `body.js`), so that they swing below the strip that clamps them.
- **Lamps** (`halo.js`): a glow round each burning lamp of all trucks, one drawing call, none on a clear day; red light in the dust when she brakes (`uRed` in `billow.js`). `BEAMS` is what the headlamps throw on a place: two lamps with a bright middle in a soft field instead of one cone with an edge; the field ends fifty degrees to the side, so that nobody works out how things shine where it does not reach. Every shader with a lamp of its own has to use it (three's own light loop does: `getSpotLightInfo` is replaced in `ground.js`; `grass.js`, `litter.js`).
- **Mirror image in brown water**: the boxes that stand for her get soft edges by how far a ray goes through them (`in_` in `brown.js`).
- **In the cab** the visors lie flat against the roof and hide none of the glass, and dust lies on the dashboard as dust does: evenly, fine as flour, thickest behind the windscreen, as much as `Truck.dust` says; in the morning she is clean.
- **Speed**, small Intel chip, medium, 1280 x 800, asked of the chip itself, with and without in turns picture by picture: the shade 0.1 to 0.2 ms, the glows 0.1 to 0.3 ms (by day nothing), all of what one sees of trucks in brown water 0.2 to 0.3 ms, of pictures of 30 to 40 ms. Drawing calls: one more by night and in rain. Whole pictures, old and new in turns while the PC was quiet: in the sun 24.7 and 24.8 ms, by night 27.9 and 27.8, in rain 0.3 to 1.1 ms more than the 26 to 34 of before. Measure this only when nothing else draws: with other programs on the chip the same picture took anything from 25 to 50 ms.
- **Check:** `tools/browser/stand.mjs` (`stand` in the suite).
- **Known faults:** nothing on her gets darker by herself on a grey day (under the rack, between the boxes). Flaps and aerial throw their shadow where they would hang at rest. In the shade the ground outside the strip (more than 76 m off the middle) knows no trucks.
### 3.48 Places one arrives at, and what lives there (`polish-places`, polish round of 27 December 2026)

What the critics said was one thing in many places: one arrives, and nobody is there. So the ends and the rests of the way got somebody who is glad, or at least smoke from a chimney.

| What | Where | How it works |
|---|---|---|
| **Lost World Camp** (Sabah, metre 1,325 to 1,346, right of the trail) | `src/places/camp.js`, the clearing in `src/places/clearing.js` | A tarp from rack to rack of two trucks, two ridge tents, a fire with a kettle, eight hurricane lamps, four of the crews who look round, one with his thumb up. It takes the place of `people` in main.js (`update`, `sound`, `reset`), as the villages do |
| **Darwin** | `arrived_()`, `hidden()` in `places/places.js`, `uTown` in `places/skins.js` and `places/air.js`, `until` in `standing.js` | Nothing of it is drawn before the eye is down in the last creek and the bank hides the roof of the building (the ground is asked along three lines). Whoever gets past the creek some other way sees it grow out of the haze in a second and a half |
| **The train** | `paint()` in `depot.js` | One material for everything in depot.js; an attribute `kind` says what a corner belongs to (paint, glass, gear, roof, lit window, cloth), so rails and viaduct cost what they did. Dust up to the belt, rust from the corners of the windows, sky in the glass, passengers, louvres, wheels with discs and springs, soot and a plume of ballast dust with the puffs of `dust.js`, only within 120 m |
| **Footprints** | `tread()`, `walks()` in `prints.js` | A second kind of piece in the same list and the same picture: slip 2 or 3 means the sole of a boot. Your co-driver leaves one wherever a foot comes to rest, you one every 72 cm. 5 cm deep in snow, 2 in a fresh fall, 7 mm on salt |
| **The stone house** | `front()` in `depot.js` then, `puesto.js` since 28 December (3.84) | Door with a woven blanket (planks now, the blanket hangs on the line), window lit from dusk on, bench, bucket, washing, an open chimney with the smoke of `road/glow.js` |
| **Llamas** | `herd.js`, hide 6 | Locks that hang down on either side, with relief, a ragged fringe (`hFray`) along belly and throat; the brown ones less red |
| **The pass** | `src/greet.js` | The three trucks look down the road now. When she comes over the last rise for the first time: headlamps twice, one truck after the other, and `noise('toot', 0.8, at, { n })`. Side lamps from dusk on |
| **Along the salt** | `halts()` in `depot.js` | A water tank and a dead goods wagon, in the mesh of the telegraph poles, so no drawing call more. Driven with the train, only metre 2,080 to 2,240 look all the same; from there on it is beside her. A culvert at 2,400 went again for that reason |
| **The veranda** of the roadhouse | `roof()` in `places/house.js` | The ceiling is boards on rafters. It had been given a quarter of the light of a wall and a dark brown: black |

How the camp works:

- **Nothing of it is there before metre 1,150** (`FROM`, by `S.far`). Then `raise()` does one small piece with each picture, about ninety of them: the two trucks (those that stood at the start of the trail in the morning, moved and put back at the next start), the triangles, the painted light, the shaders (asked for with `ask()`, unpacked with `unpack()`). It is drawn from 118 m on.
- **Three drawing calls.** People and things are one mesh with the shader of the people of 1986 (things are limb 9 of somebody who never moves). **Light is painted on**: a sheet over the ground, one behind everything and one before each truck's nose multiply what is there already, so stones and leaves keep their colours. It has to be drawn after the ground (5 to 7) and before the people (`AFTER`), or it lies over their feet. The corners of the people carry whole numbers (`k`, `e`): as bytes they make the driver of Windows translate that shader a second time in the middle of the first drawing, and with a small chip everything stood still for 0.4 to 0.5 s. Here they are floats, in depot.js normalized bytes. `road/kit91.js` still has them as bytes for the villages of 1991 and the places of 1986, where that is paid while loading. The rest (lamps, glow in the mist, flames, smoke, sparks, shade) is one row of squares. A light is seen further through mist than a thing: the halo fades with the distance, not with its square.
- **The first lamp is to be seen from metre 1,245 on** (the one on the right pole of the banner), so 'I can see lamps' is true from there. Whoever knocks a pole over puts its lamp out, mostly both: the cloth pulls the other pole with it. At the next start they burn again.
- **The camera of the last page** is `view()` in camp.js: she in the middle, right of the list, the fire and the people beyond her. The slow motion under the banner is as it was.
- **Paid for:** under the banner and on the last page plants throw no real shadow (main.js, `box` of `jungle.update`): at dusk they are a quarter as dark as at noon, and half of all triangles went into them. While one drives up, its two trucks are drawn as if they were 1.7 times as far away (`dusk`, read where main.js asks `lean`).
- **What it costs** (weak chip, Medium, 1280 x 800, old and new in turns, best of each visit, middle of three rounds): metre 1,245: 46.7 and 47.4 ms; 1,290: 48.6 and 47.8; 1,312: 46.0 and 47.7. The rounds differ by 2 ms and more among themselves, so that is "the same" at the first two and perhaps one or two milliseconds more at the last. Under the banner the same, on the last page 5 ms less (44 and 39). Switched off within one page the camp is worth about 1 ms at 1,290 and 2 to 3 at 1,312.

The check: `B/arrive.mjs`, parts `camp`, `darwin`, `steps`, `pass`. For Darwin it drives through the creek; the pause page (being taken to trials 9 and 10, the view turned all the way round her at metre 1,500, 1,522 and 1,532) and walking through the creek were tried by hand only: nothing comes while it can be seen.

**Learned here:** whatever multiplies light on to a picture shows every edge of its own shape: it has to end at zero on all sides, and it may not lie nearer to the eye than what stands in it. And before putting lamps on something look which way it is facing: the three trucks on the pass had their tails to whoever came up.

Known: the camp has no sound of its own yet (`Camp.sound()` gives `folk.talk`, but the mixer of Sabah has no voice for it); `toot` is silent until somebody makes it; the people of the camp are the plain ones of 1986.
### 3.49 People where people belong (branch `polish-people`, 27 December 2026)

The nine critics of the polish round had missed them in every chapter: a truck on its side and nobody there, a banner with nobody under it, an empty seat beside the driver, not one human being in the Andes.

- **The two Dutch** (`src/dutch.js`): Tanzania, trial 3, and Sabah, metre 1,006. Two more `Crew` figures (`guest`, `like`: whose body and clothes they share, so nothing is loaded for them) in other colours (`dye()` in `figure.js`: six pieces of the picture at most, worked out per corner). They read the situation once a picture (`sense()`: alone, seen, here, hooked, taut, up, saved) and each has a generator for each of these. Where they stand (`post()`): at the end of her that has more room, both together, clear of the way the cable takes; three metres further back while there is weight on it. The orange shirt and scarf are ASSUMED: they say from sixty metres whose truck it is. After the black picture one of them stands beside her, thanks you, waves you past and walks round to her far door; there he goes in when she hides him from the camera (`hidden()`). Hers do not swing: `hinge()` would have to cut one out of her, that is a dozen drawing calls, and after a dent `whole()` would no longer fit her lists. `coming()` in `main.js` waits 2.4 s instead of 1.6 before the picture goes black, so that one sees the arms go up.
  - The convoy, the animals and your co-driver go round them (`dutch.stand()` in `outside()`, `mates` in `crew.js`).
  - Nobody is hit: they look two seconds ahead with `outline()` and `off()` of `road/folk.js`, run (`escape()`), and as a last resort `shift()` moves all of him at once. `node tools/browser/dutchmen.mjs <port> [plain|sabah] [there hit saved]` drives at both from eight sides at 6 to 80 km/h.
  - Cost: 1 ms to make each of them (one a picture, when the camera is 110 m off), 0.12 ms to think and 0.16 ms to draw both, 11,000 triangles and two calls between 95 and 50 m, 22,000 and four (their shadows) nearer than that. While she is more than 62 m off they are worked out in every third picture only. No new shader.
- **Under the banner at the lake** (`STANDS`, id `goal`, in `road/plots.js`): six villagers with three children on the side of the land, where the finish camera has them against the low sun, three of the crew on the other. `keen`: from how many metres on they wave; `wide`: how far their place reaches. `cross()` calls `people.cheer()`, which had been there from the beginning. They are in the one call of all villagers. A whole village that is over 260 m from the camera and has no truck within 60 m is passed over in one step now (`gather()` in `folk.js`). Whoever has `wear` is built by `places/person.js` (until now a part of `crowd.js`).
- **Beside you in the cab** (`rock()` and `passenger()` in `crew.js`): in camera 3 the real figure sits there, for all three trucks and all of the crew. A spring of its own (7.5 rad/s, damped by half) lets the upper body come a moment after her; beyond 15 degrees, in the air or in a hard bend a hand goes to the handle on the dash; whenever `S.sayT` jumps the head turns to you for a second, brim down. On the way out of the seat one posture passes into the other. The simple one behind the glass has his hat back (`cabin()` in `body.js`).
- **Your own hands** (`wheel()` in `crew.js`): in the same camera the figure of whoever drives (`buddy`) is drawn as one sees oneself, without the head: from the first corner up to where the picture of the head begins (`userData.at` in `limbs.js`, `self` in `figure.js`). The hands hold the rim at ten and two, go round with it for a third of a turn and then let it slide; the right one goes to the gear lever for a moment whenever she changes. Both of you together cost 24,000 triangles and two calls more than nobody. If one pauses and looks round her from outside, the simple figure is at the wheel instead (`onBeforeRender` in `figure.js`).
- **The Andes** (`src/places/high.js`): three of the crew at the pass, a woman and a child between the llama pen and the road. `main.js` imports it when one of the two places is 300 m off; `come()` makes everything in pieces between the pictures and waits until the driver has the two shaders. Measured on a busy computer: 2.7 s from beginning to end, no piece longer than 11 ms. 8,600 triangles, one call and one for the shadow. At night, and when it snows hard (`D.snow` over 0.6), they go in and come out again. `tools/pack.py` now takes along what is only asked for by `import('./...')`.
- **Clothes for the cold** (`COLD`, `knit()`, `wool()` in `limbs.js`): in the Andes all three wear ribbed pullovers with patches on shoulders and elbows, painted and shaped when the figure is made, so they cost nothing later. And one sees their breath.
- **Mud on whoever kneels in it** (`soil()` in `crew.js`, `uWork` in `figure.js`: how much, up to where washed off, how wet): about 0.35 for a job with four ladders on soft ground. Boots, knees and gloves first, then shins and forearms, in the soil of the truck (`SOIL`). Wading washes it off up to the water line, rain slowly, a new day at once (`reset()` when `S.clock` is 0).
- **Follow the hat**: the last point of his way was missing in `lead()`, so the feet went to the place beside the road while the hips stayed on the ridge, and then he jumped 2.6 m. Now he stops there, waves her up (`beckon()`) and walks to his door.
- **Small**: hands with a thumb and fingers, or a fist round what is held (`road/hand.js`); children no longer have grey hair; the belt is wider than the trousers and turns in at both edges.
- **Paid for** by a second list of triangles in every figure of the crew (`loom()` in `limbs.js`): every other row and column of the same corners, a quarter as many. It draws all shadows, and the figure itself from 14 m on. Nobody can tell them apart in a picture magnified three times. And whoever is not in the picture at all is not drawn (`shows()` in `figure.js`).

Known: the people of `person.js` still look plain from two metres. In deep night nobody stands at the pass or by the house (they go in). The two Dutch are the figures of the crew in other colours; whoever stands right before them sees that. A truck that shoves the Dutch truck at more than 60 km/h pushes them aside faster than anybody runs.

### 3.50 The convoy (branch `column`, 27 December 2026)

She was alone with two parked trucks; the real event had two dozen to thirty. Now 1986 has 24 trucks, 1991 29, 1993 and 1994 30, hers and the Dutch one included. What the owner said about it stands in chapter 4.

**Files.** `src/waits.js`: the tables, nothing else (waiting places, trials as the convoy drives them, paces, the camp and the line over the waterhole). `src/rails.js`: a line over the land (`Way`), how a truck stands on it (`pose`), how a real `Truck` object takes that over (`lend`), outlines (`box`, `apart`). `src/caravan.js`: who is where and what they do; its head says who calls what and what stands in the 32 numbers of a row. `src/many.js`: draws the rows. `convoy.js` is something else, the round of the two real trucks on the plain, and stays as it was.

**How it goes.** Like trains: a truck stands in a slot, or it is under way from one slot to the next, and nobody leaves before a slot is free where he wants to go. So no queue ever stands on a trial, and the lane of 4.6 m through every place is her way, forwards and back. The way between two slots is one line, out of the row, along the middle, into the next row; backwards it is the same line.
She goes first. The next place is full before she sees it (6 to 16 trucks, some slots at the back stay free, eight where a trial ends right before them), they leave her the lane, and try the same after her. Trials that roll (`COURSES`, roll: the road up to the pass, the zigzag, the tall grass, the red road, the last lap, the termites) they drive 33 m behind her and keep up with her, as fast as the bends let them (3 m/s² to the side at most, those ahead of her as well). One line stands on the road ahead of her where she cannot see it yet and rolls as she comes: six or seven below the first hairpin of the red road. They keep some 55 to 90 m ahead, and drive on round the lap to the beach. In the zigzag of the Andes nobody is ahead: your co-driver says at metre 804 that nobody has been down there since the snow came. She is the first, and they come down behind her.
What nobody sees is not driven: whoever is out of sight hurries, and `deal()` puts the end of the tail into the places far ahead, one truck at a time, only from and to where `seen()` says no (distance, behind the camera, a hill, the forest, tall grass between).

**What a truck makes of her** is all in `mind()` (mended on 27 December, after two testers had been at it). A truck may leave its line to one side: `veer()` lays that, `sway()` reads it, `open()` looks beforehand whether the land carries it (`wide()`, `bears()`), nobody stands there or is about to, and she is not touched. With it they
- go round her where she stands (`skirts()`), or get into the row of their slot before they are at her tail and pass her in there (`into()`, `F.turn`). In Sabah that means a wheel on the bank;
- pull over when she comes back, all to the same side if they can, and leave her three metres (`yields()`); where there is no room, on the way up to the pass and between two rows of trucks, they back up as fast as she comes, looking at who is behind them;
- let her by when she comes up fast from behind, and drive as fast as she does until there is room for that;
- drive past her when she has pulled over beside the way, a little slower, and stop for nobody but her on the road itself;
- look once more before they swing out or back (`bumps()`), whatever was planned, for in the meantime somebody else may have moved;
- pull over beside the road for good if at the end of the day the way to their slot is walled up for twelve seconds. Nobody turns into a slot that would shut the way of one ahead of him (`shuts()`).
**She stays behind a trial to watch** (`looks()`): the next one goes 5 to 13 s after the last one is through (`may()`), as long as he would get away behind it (`outlet()`: past her, round her, into a slot behind her, or as the first one on to the road behind her). That goes on for as long as she likes, and it took more than a full place can hold:
- whoever is parked beside her or a little further on moves up to a free slot at the front (`moves()`), if need be straight on along his row past her before he turns into the lane (`leaves()`, `F.out`);
- the front ones go on over the next trial before her (`sinks()`; out of her sight they are gone at once, for she may come);
- while somebody still has to get past her, nobody parks on that side of her (`lee()`, `keeps()`), and he waits 22 m behind her, for only from there he gets round outside the flags;
- whoever is through and out of sight goes back to the end of the queue (`feed()`), first of all when there is no slot left behind the trial. Not at the Mitchell, for nobody gets any further there: seven of them, then all are through.
In six minutes 3 to 11 get through, by how long the trial takes them. Checked for twenty minutes at 4, 13 and 27 m behind every trial, two seeds: it goes on, or nobody is left before it. Beside or on a road that rolls 5 to 11 trucks go past her, one every four or five seconds. Behind the bog of Sabah it can take a minute and a half until the next one passes: whoever is through stands there as the anchor while the next one winches himself out on his cable (`F.hold`). If nobody gets past her for 24 seconds, somebody honks and your co-driver says so; there are two sentences, one for a way that is blocked and one for a place that is full (`jam`, `packed`).
**She drives on**: then they come after her in a line over any trial (`flows()`), two or three who are through already wait at the side behind the bog, the last climb and the split rock and fall in behind her (`tail` in waits.js), a few follow her as far as the flags of the next trial (`road`), and where fewer than four are on the road within 150 m behind her, `follow()` puts the next one there, out of her sight.

**Going back.** Nothing about places is stored: `arrange(at)` works everybody out of her place and a seed. The seed is drawn on the first page (`menu()`) and goes with the kept day (`line`). `makeRoom()` in main.js is called BEFORE every `truck.place`: near by it clears a strip round her, further than 75 m it arranges anew, and in a trial it puts a copy back: the one that was made when `S.task` appeared if she goes back to the flags, else the one that was made when she was last at the place where she is set down (`note()`: one every eight metres of her way, the last 44). In the Andes and in Australia [R] takes her back only nine metres; the copy from the flags used to put trucks behind her that thought they were ahead, and they pushed her down the road. Whoever is behind her never counts as ahead any more (`F.lead`), also when she comes down on the road over a short cut. Whoever sets her down somewhere new has to call `makeRoom()`.

**A truck on rails** has the middle of its REAR axle on the line, leans 1.14 and 1.21 times as far as the ground, and its axles follow the ground under each wheel. Against real trucks that had settled at the same places (`test_caravan.mjs pose`, 80 of them): at most 47 mm in the mud of Sabah, 35 mm in Australia, 11 mm elsewhere, 0.5 degrees of pitch and 0.9 of roll.

**Solid** are the nearest six within 12 m of her and four round whoever is on foot: light `Truck` objects without an engine at the end of `truck.others` (they are refilled in place, `caravan.base` is where they begin) with `awake` -1, so nobody ever steps them, and three posts each in `world.trunks` marked `lorry`. `Truck.passes()` in vehicle.js asks for the outlines before `meet()` looks at fifty corners: the drives are the same to the last bit. A blow against one of them costs what one against a parked truck costs (`o.lorry` in `meet()`: without the factor 0.56 it was nearly twice as much, for a rock does not give way); `struck()` makes him give way by up to 25 cm, rock on his springs and honk.

**The two real models** (French team, support crew) are kept in a pool: many.js draws number 0 and 1 like all the others, for a real one costs some 30 draw calls. Sabah had two more of them at the camp; they are gone, for the convoy stands there itself.

**On the plain of 1991** some camp left of the start, three each stand at the slalom, the palm flat, the rock and the step, two beside the Dutch, and three take turns over the waterhole. The other trials begin beside the road, and there is no way back to their flags that is not hers too: they wait for recorded drives. Free roam has the same plain, and nobody on the road. The herds are not told about these trucks (`wild.trucks` in main.js), only that nobody can walk where they stand (`Herds.bar`): with a dozen trucks more to shy at, two of the four herds never stood still for the photographer.

**What it costs** (this PC, Medium, Sabah, old and new in turns): in the jam 9 draw calls and 80,000 to 145,000 triangles more with shadows (139 calls before), script no difference one can measure (all of them take 0.02 ms, 99 % of all pictures under 0.08, the same as before; while she stands and watches under 0.07, though ways past her are looked for then: two questions a picture at most, and what is known stays known for three seconds, `known()`), two shader programs more, and Sabah loads no slower, for it builds two real trucks less. With `WEAK=1` 35 ms a picture before and after, looking back at eleven trucks.

**Traps.** A number in `waits.js` is the MIDDLE of a truck, `u` in `st` its rear axle. A slot is only taken if `fits()` likes the land as it is and `reaches()` finds no tree on the way in and out: as long as Sabah is not widened (`jam()`), 13 of 24 slots of the jam are left. Flags and boards are put up after the convoy: `posts` hands them over later, so the tables have to keep clear of them by themselves (`test_caravan.mjs slots`; in Sabah it takes both ends of every trial for flags, 3.2 m to either side and a board at 4.3). Never lay a line without `open()`, and never give a truck another slot in the middle of a bend (`level()`), or it jumps. `fits()` needs the trunks, so the convoy is made after the jungle. A slot whose truck has left is still its own until it arrives: only then it can come back to it. Whoever adds a place has to run `node tools/test_caravan.mjs <chapter>`: it drives the whole chapter and says who touches whom, who jumps in sight, who stands in her way.
**Open.** Whoever turns round right in front of them and comes back at more than 30 km/h may still run into somebody (in the checks 0 of 103 times now, but they do not try everything). A wild player on rails (`on, back, stop, [R], beside the road, taken elsewhere`, 1,049 minutes) still brings two trucks into contact once in three and a half hours, for 1.6 s at most. Whoever is just pulling out when she sets off needs a second or two to get back into his row. On the way up to the pass nobody can get past anybody: they back up before her as far as metre -28. On the plain a herd may cross the line over the waterhole without shying at whoever drives there.

### 3.51 They try the course themselves (branch `convoy-takes`, 27 December 2026)

A truck that crawls over a trial on rails without one mistake looks like a toy. Now each of them stops before it, has a look, and tries it: some get over slowly, some are too fast, some come to a stand, roll back and take it with a run; every third or fourth is stuck for real until five men push, or hangs on the cable of the truck before him. Those are **takes**: real drives with the full physics, recorded without a browser.

**Files.** `tools/make_takes.mjs` drives and writes `assets/takes/<chapter>.bin`; class `Takes` in `src/rails.js` reads them; who tries when, and everything round it, is in `src/caravan.js` (chapter "the trials, as they try them"); `src/tries.js` lets mud, spray, dust and smoke fly and draws the cable, for the one that is nearest to the eye. The files (110 to 460 KB) are fetched three seconds after the first page stands; nobody waits for them, and without them the trucks crawl as before.

**To be run again after every change of the land, the trials or the vehicles:** `node tools/make_takes.mjs sabah` (then `plain`, `andes`, `gulf`), one to five minutes each; with names of trials behind it only those are made anew, the others in the file stay. It looks for every take anew: a script (`SCRIPTS`) says what is to happen, and it may try fourteen times with other hands until that comes about; whatever does not is named BAD and left out. `node tools/make_takes.mjs <chapter> check` only says which takes no longer fit, `... try <trial> [name]` drives one and tells it second by second (`SHOW=1`). If flags, boards or poles have moved: `node tools/browser/caravan.mjs <port> stands` first, it writes them down for the checks (`tools/stands.json`).

**What is in a take.** Twelve times a second, 18 small numbers: metre and side of the rear axle, heading against the way, and how far height, pitch, roll and the four hubs are off what the ground alone would give (`lies()`), so that she always stands on the ground of the moment, also in ruts that are younger than the take; steering, four wheels, revs, load, brake. `marks` say what goes on: `stuck`, `push`, `free`, `back`, `cable`, `loose`. A minute is some 25 KB, squeezed 12.
What helps the drivers along and is not real: mud a little firmer than hers, holes dug under the wheels, something that holds a truck where it is to get stuck (`snag`), and an unseen hand (`heave`, `help`): the five men push with 1.5 to 2.5 kN, as real ones could, but what gets her out in the end is up to 17 kN more, up to 20 kN rock her to and fro, and 7 kN help her up the last climb of Sabah, where the player needs cables. The winch in the takes is nearly twice as fast as hers without a load (0.85 against 0.48 m/s), three times as fast under full pull (0.42 against 0.13) and a quarter stronger (46 against 36 kN). All of it ASSUMED for the look of it; nothing of it touches the player's truck.

**How a take joins.** It begins standing, 7.4 m before the trial, and ends rolling behind it, both on the middle of the way. Whoever comes out of the first rows of a waiting place, which stand too near for that, rolls into it as soon as he is on the middle of the way; whoever is on a trial already when she turns round to him goes on with the take from there, unless its story is over. What is left of the difference between rails and take wears off within a few metres (`F.D`). `F.rate` is how fast it runs: it slows down and stands behind whoever is in the way, also behind her. If she comes back he leaves the take where he is (`leave()`) and backs off on the ordinary line. Out of her sight for ten seconds: no take, he hurries through.

**Who does what** is `plan(id)`: forty tries for each trial, worked out from the seed. Never two in trouble one after the other, never more than one at a time. Meanwhile: whoever stands at the front backs off a little for one that comes rolling back, somebody turns his lamps on, somebody leans on the horn after nine seconds; five jobs `push` with `from` (whose man), `on` (metres ahead and to the left of the truck's middle) and `due` (when they lean on it, `caravan.clock`), a job `tail` at the hook. The truck that holds the cable waits with its tail 4.5 m behind the trial (`F.hold`), at the wall of Tanzania above the ledge, and drives on when nobody comes. Is there none, the cable goes to a tree. Whoever finds her standing where he wants to drive out blows his horn every thirteen seconds.

**On the plain** the slalom is a second closed line now, beside the waterhole: somebody is always just driving in both. Nobody starts while she comes to the flags or stands within thirty metres of them; from further off she may stand and watch.

**Numbers.** 42 takes in Sabah, 32 in Tanzania, 14 in the Andes, 30 in Australia, each trial for both kinds of truck. In an hour of each chapter, with a stop of three minutes behind every trial: 26 tries in Sabah, 12 on the road to Burundi, 4 in the Andes, 17 in Australia; in trouble were 4, 5, 1 and 5 of them. All of the convoy still takes 0.03 to 0.05 ms a picture on average (Node). To draw, the one on the course costs nothing one can measure (9.0 and 9.4 ms with and without, Sabah, Medium), a cable 2 draw calls and 700 triangles; no new shader, no new buffer. `node tools/test_caravan.mjs <chapter> takes`: every take against trunks, flags, boards and the ground of today, an hour in which she stands behind every trial and watches, and at the end of the chapter until the hour is over (nobody stuck for good, nobody touches anybody; a line that waits right behind her, because she stands on the road, does not count as stuck), and she backs up into a trial while somebody sits there.

**Known.** Trials that roll (nearly all of the Andes, the red road, the last lap) have no takes, they drive those in a line. So the Andes show only the bowl and the salt. At the split rock they roll over the cracks on sand ladders that nobody draws. Mud flies for one truck at a time. Sabah has less trouble than one in four: over the log bridge there are only clean takes, and whoever gets on a trial too late for the story of his take drives it on rails. With [R] at the wall of Tanzania one truck goes back a whole place to make room, 189 m; it did so before there were takes. The cable goes to a tree or a peg as long as she stands within 17 m behind the trial: there is no room for a truck to hold it.

### 3.52 How the thirty look (`convoy-many`, 27 December 2026)

From 36 m on they were brown lumps, close by melted toys, one like the other. Now each is a Land Rover down to 3 m: panes one looks through, seats and a dashboard behind them, doors and tail doors that hang open, its own load, flag, plate and country, its own mud, lamps that glow.

| What | Where | How it works |
|---|---|---|
| **Bodies** | `tools/make_many.mjs`, `assets/many/<year>.bin` | Baked without a browser from the real models (`Defender`), two for each chapter. Every triangle learns which part it is (`PART`: wheels, axles, doors, tail, who sits there, snow), what it is made of (`CLS`) and which piece of the load (`GROUPS`). Looked at from 250 directions, shut, with open doors and with parts of the load gone: what nobody can ever see goes (a third), and every corner learns how much light of the sky gets there. Then corners are pulled into their neighbours where that changes the shape least, until 25,000, 10,000, 4,200, 2,000 and 700 triangles are left (off by 5, 9, 17, 28 and 50 mm at most), wheels not counted. No corner is moved, so all five steps share one list of corners. 2.7 MB a year, 1 MB packed |
| **Which step** | `STEPS`, `CLOSE` in `src/many.js` | From 9, 18, 38 and 74 m on (Medium), for a lens as wide as the one behind her; three at most as the finest. A pixel on Medium is 9 mm wide at 10 m: the change is smaller than one |
| **Movement** | `STANCE` | One small picture, a row of 15 texels for each truck: the 32 numbers of `caravan.rows` and what `dress()` adds. The vertex shader turns wheels, axles, doors, hides what is not carried, shakes her while the engine runs. So wheels and doors cost no draw call and no script |
| **Teams** | `pictures()`, `FLAGS`, `LAND` | One picture of 1024 x 1024 for the year: flag, plate, country, a cell for each team; below it what all of them carry, copied from the real ones. The flag at the front edge of the bonnet is new (slides of 1993). Countries instead of names |
| **Loads** | `kit()`, `MAY`, `DYES` | From the eight bits the convoy throws for each: no tarp, no boxes, planks on one side, two or none, seven things of other colours. In the Andes everybody carries the big things, for the snow lies on them |
| **Mud and dust** | `skin()` | The shader of the real ones (`mudify`) with the map of where it lies worked out on the spot, as `Coat.fill()` does it. A height of the line for each (`line`), damp ones shine, panes and signs are wiped. Rain takes the dust off |
| **Snow** | `cap` in make_many.mjs, `PART.cap` | The blanket of cap.js, as much of it as `Coat` says lies there after a storm, baked in at every step; on the metal the same white crust. It comes with `LIE.x` and takes two and a half minutes to thaw |
| **Lamps** | `beams()` | One mesh: a glow round each lamp that burns (small by day), in mist and dusk a shaft before the headlamps, at night the light on the road, which follows the ground (`road()`: eight heights ahead of each truck, every third time) |
| **Shade** | `shade()`, `cast` | Shadows of the sun: one call for all of them, 2,100 triangles each, drawn a finger inside the body that is seen. Under each of them a soft dark place, also where no shadow of the sun reaches; the nearest one gets it from stand.js |
| **Dust, tracks, breath** | `trail()`, `treads()` | The colour of what lies under the wheel there (`dust.under`): snow in the snow. The nearest three that drive leave tracks through `ground.prints`, and so does the last of the line ahead of her, however far off: nobody comes into untouched snow behind nine trucks. In Sabah they tell `ground.mark()`. Whoever is on a trial gets his spray from tries.js and is left out here. In the Andes exhaust in the cold |

**The two real models** no longer stand at the start of a chapter: they cost up to 107 calls. They are kept in a pool (`caravan.real`, `guests.add(i)` brings one out, `part(i)` puts it back).

**Traps.** Whoever changes a body has to bake again (`check` says so). A `pow()` of something below nought in the additive lamps is a pixel that is no number, and the glow of the picture makes white squares of it. The fourth number of a place is a whole number below 32,768: part, class, group, kind; a class more than 32 or a group more than 31 does not fit. Corners are 16 bit: at most 65,535 for a kind. Row 31 of the picture belongs to nobody: the first five pictures draw every mesh once with it, so that its corners are on the graphics card before anybody drives.
**What it costs** (Medium, 1280 x 720, counted at WebGL with shadows, with and without the convoy in the same picture): the widened jam of Sabah, 15 to 18 trucks in view, 7 to 10 calls and 117,000 to 239,000 triangles. Where a chapter begins, against the version before there was a convoy: Cooktown at metre 24, 36 and 48 122, 124 and 127 calls (114, 114, 115 before), 90,000 to 155,000 triangles more; behind the gate of Tanzania 94 and 96 (85, 84), 104,000 and 116,000 more; on Fine 11 to 13 calls more. The small chip (`WEAK=1`): nothing one can measure in Sabah, 1.7 to 4.5 ms of 36 among the 22 trucks of Cooktown, 2.4 of 21 at the gate. Script: `update()` below 0.1 ms, `open()` of the file 8 to 15 ms, once while the page loads. No shader is made on the way.
**Open.** They carry no dents. A pane is dark from 18 m on. Their mirror image is not in the brown water. Who sits in them is one and the same figure in two shirts (`CLS.crew`).

### 3.53 The Andes: a storm to start in, a banner to end under (`polish-and`, polish round of 27 December 2026)

"I feel like the snow should be triggered immediately when you spawn in so you spawn into it. And overall I feel like this level has the least action and content. I feel like it would be rare to see any animals up there. it isn't very fun. Also, is there no finish line for that level?"

| What | Where | How it works |
|---|---|---|
| **The storm** | `src/storm94.js`; read by `snowfall()` in main.js | No second weather: `Weather.set(1)` behind the black screen after Drive, `S.pour` on, all of it lying (`LIE.x = 1`), 1.6 on every truck's coat. This file only says how thick it is at which metre (`thick`), how hard it drifts (`blow`), and when it is over. One sees 75 to 110 m |
| Gusts and gaps | `GUSTS`, `GAPS` | By metres, each once on a climb: at 126, 289 and 506 a gust takes everything for two seconds (20 m), at 196, 397 and 480 one sees the valley for a breath (350 m). None where one looks for a flag, the broken edge, the hairpin, the ice |
| **It tears open** | `OPENS` 622, `TEARS` 9 | In the last bend: two kilometres of sight after 2.5 s, all of it after ten. Whoever comes fast has it up to 22 m sooner. Behind it fewer heaps of cloud (`D.fair`, `clouds.js`), and new snow on the far mountains lowers their snow line instead of whitening all of them |
| Who decides | `at(u)`, `mine` | Set down below the pass by the list or by a kept day: storm at once; at the pass: its snow lies; beyond it: clear, and as it was. Whoever presses the button beside the hour has the weather to himself until the next start. Over the pass the new snow is gone after a minute, so the way down is what it was |
| Flakes | `src/flakes.js` | Each is a stroke along the way it flies past the eye, four corners laid by the graphics card; in the light of the headlamps they glow. Wind up out of the valley (`BLOWS`), against her on the first leg |
| The road in it | `puna.js` (`uLie.z`, `.w`), `litter.js` | The tracks of the trucks ahead, half filled; snow that runs over the ground with the wind; caps on stones, no gravel decals on top of the snow |
| Stakes | `build()` in climb.js | 140 of them, on both edges, as far as the last bend. Whoever keeps between them is safe |
| Grip | `fallen` in soil.js, `world.fresh` | Only on the gravel of the road up, only while new snow lies there. Thrown about at 36 km/h she swings out by 4 to 20 degrees and comes back; on bare gravel the same hand rolls her |
| **The finish** | `GOAL` in andes.js, `goal()` in climb.js, `src/places/goal94.js` | One number says where: banner, flags, camera beside the road, where she rolls out, people, trucks. When the LAST trial of the list is over she is through: `cross()`, slow motion, then the page, as in Tanzania. The second time only when all are driven; otherwise the slip comes as ever |
| Trucks and people there | `goal94.js` | The three of the pass, moved while she is in the cleft, back up there as soon as she is above it again. Eight of the crews, one drawing call, made a piece with each picture from metre 1,745 on. Shader and people are those of 1986 |
| **No animals** | `ichu.js` | Only the nine llamas beside the stone house |
| The first page | `porch()` | New snow under a blue sky; the stills are taken anew |

Also done in this round, on the way up: after a fall or [R] in a trial she stands before its flags (`rescue()`, `before()`), so the next try counts; striped stakes on the broken rim, and a voice before it; the anchor of the winch slope stands there already, begins to come out two thirds of the way up, and bites again when one stops winding for a second; 80 seconds instead of 150, and the hands have something to do; ice right across the road that leans towards the drop; points taken are named; cards shorter, and early enough to be read; the train runs 17.5 m/s and then 15.4, so that it is beside her for the first half and is beaten by a hair; a word and the time at every gate on the salt; a boiling engine is cool after a lift, and she is in high range again; nobody complains about speed where the card says flat out (`races`); black ice is black in the shade (70 of 255 beside 149, before that 120 beside 159); no pictures at the pass as long as it snows. How many trials there are is asked everywhere (`TRIALS.length`): list, maps, last page, its verdict (by the average, 87 and 72 of 100) and the first page of the other years, so more of them need no other change.

**Numbers.** Weak chip, Medium, 1280 x 720, the frozen version with its button "Snow" against this one, in turns, twice: middle 20.8 and 20.7 against 20.8 and 20.8 ms, 99 % 181 and 167 against 62 and 70; once more with the final, denser snow: 20.8 against 20.8, 99 % 56 against 63 (the PC was full, so only the middle says anything). The trials of the way up take the same time in new snow as on gravel, with a calm hand and all five vehicles: thin air 13.4 and 13.4 s, broken edge 13.3 and 13.1, hairpin 15.4 and 15.6, ice 14.9 and 14.8 (Discovery). `node tools/test_storm.mjs` drives the storm at 12, 26 and 43 km/h without a browser: how far one sees, that nothing jumps (at most 10 % thicker or thinner from one picture to the next), where the gusts come; `B/down.mjs salt` has the finish.

**Learned here:** pictures taken by a script that draws only every sixth one showed dark tiles in the snow: the tracks (`prints.js`) are painted beside the picture, and a tool that leaves that out makes faults of its own.

Known: on the last page the powder of the salt hides those who cheer for the first two seconds. Whoever drives over the poles of the banner before he is through brings it down on her; that is as it should be. The mirrors show grey, not snow.
### 3.54 Snow with a body (`polish-cap`, 27 December 2026)

"also, the truck looks painted with frost, not snow." He was right: snow on her was a white film in the shader of her paint. It had no thickness, no edge and no weight. Five photographs of Defenders in snow were looked at in full size and some dozens more as the small pictures of an image search (snow on racks and tails, packed arches, slabs sliding off); none was copied. Ten points stand at the top of `src/drape.js`. Thickness in centimetres, the grain that sparkles, light through thin edges, the wind and the warm engine are general knowledge and by eye (ASSUMED), not measured in a picture. The points that count:

| In the photographs | In the game now |
|---|---|
| Thickest on load and rack, then roof and bonnet, then every ledge, a lamp, the upper edge of the spare wheel. One smooth sheet that has forgotten the small things under it and bridges the gaps between boxes with a dip | `src/drape.js` reads each truck from her own triangles into cubes of four centimetres, lays snow on whatever the sky sees (up to 13 cm on the load, 6 on the bonnet), more in the lee, less behind an edge the wind strikes, bridges gaps up to a foot wide, blurs all of it by a hand's breadth and draws a skin over it |
| At an edge a round shoulder that hangs over by a few centimetres, in lobes | The same blur, and a rim beside every edge that hangs down, further here and less there |
| The windscreen is swept in two fans, round them stands a ridge | The two wipers of `pane.js` say where; from the seat one sees it too |
| Crumbly cakes in the arches, on flaps and bumpers, a crust on the tail with lamps and plate half in it, the spare wheel white to one side | Laid as seen from the hub, from behind and from the front. How much of it there is comes from what the wheels and the air behind her throw (`S` in `mud.js`), as before |
| Upright paint stays paint | What is left of the film in `mudify()` is single flakes and splats, more on whatever faces up. No veil: paint that is seen through white looks frosted |
| Matt and white, blue in the shade, thin edges let light through, a grain that sparkles only close by | A shader of its own, `fleece()` in `src/cap.js` |

How it works:

- **Every corner of the blanket knows two places**: where it lies when there is as much as there can be, and one two to four centimetres under the metal (`base`). How far it is between the two says the map of the coat, which has four numbers for a place now: red, the film; green, how much of the blanket; blue, where a piece has broken off (a bite with a steep, crooked edge); alpha, how much of the film was thrown there and did not come from above. So it grows out of the metal, first in patches, and nothing is ever built anew. The cells are 20 cm wide: at the edge of a roof a place asks the cell that lies flat beside it (`by`), or it would thin out there.
- **`Cap`** (`src/cap.js`) belongs to one truck, `slim()` in `main.js` makes it. `Z`: how deep, for every cell; `grow()` is called by the coat, a tenth of the cells at a time. Heavy snow: something to be seen after half a minute, 2 to 3 cm on the load after one, a hand after four. Over the engine it stays thinner, from 22 km/h on the wind takes it off bonnet and front, in the sun it is gone in two and a half minutes on the salt and in some eight at the pass.
- **A day that begins in a storm**: whenever `LIE.x` (how much lies on the land) rises by more than a tenth between two pictures, or a new start finds snow on the land, all trucks have as much on them at once (`lay()`), those that are parked half as much again. Whoever writes a storm need not do anything for it.
- **It moves** (`Caps`): she brakes with more than 3 m/s² and the slab on the front of the load goes over the lamps, down the windscreen and on to the bonnet, where it stays or goes over the edge; a bump (above 3.4 m/s² up or down) shakes pieces off; a tree, a rock or lying on her side takes all of it; somebody opens his door and gets some on the hat. The lumps feel her brake and lean, slide over what is under them (`high()`, how high she is, in cells), fall, burst with a puff, leave a mark in deep snow, lie for 10 to 24 s and sink away. At speed a thin smoke of it blows off the bonnet, in the sun it drips. The sound is `land` of `voices/railway.js`, very softly.
- What lay on a part that has come off, or on a sand ladder that is in use, is gone with it (`sift()`).
- **Seats, dashboard and the hands at the wheel** turned white in a snowstorm: everything lit does up there where it faces up. Nothing of a truck does so any more (`OWNSNOW` for all of her materials), and the figure at the wheel neither (`uSelf` in `figure.js`).
- **For many trucks at once**: `hood(model, much, fine)` in `cap.js` promises a plain white cap as `{ P, N, C, T }`, in the form `pour()` in `lean.js` gives its doubles, to be added to `far` and `dot`: fine 0.12 has some 2,600 triangles, 0.16 has 1,500, 0.22 has 800.

What it costs: one drawing call and 22,000 to 25,000 triangles for her, a second call while lumps are about; 11,000 to 12,000 for each parked truck within 55 m. On this PC 0.03 ms of the graphics card behind her, 0.07 ms from three metres, 0.04 to 0.09 ms of script a picture. It is drawn before her paint, which is dear and need not be worked out where snow lies on it: on the small chip (medium, 1600 x 1000, old and new in turns) a whole picture in a snowstorm takes 48.1 ms with it and 50.7 without, from four metres 57.5 and 65.8, from the front the same. On a dry day it is not drawn. Loading: the shape is worked out by a thread beside the page (0.25 s for each kind of truck; where no thread can start the page does it), the page itself spends 5 to 8 ms for each kind on handing her triangles over. Only the Andes ask for the two files.

Known: the blanket throws no shadow of its own, and a dent under it does not dent it. The wipers do not push: what they reach is always clear. The flaps swing and the cakes on them do not. No icicles: at the size they have one took them for flaws. All rates are ASSUMED, by eye.

**Check:** `node B/snow.mjs 8093 cap` and `shed`.
### 3.55 The way up, 1994: two red lamps (`andes-lamps`, 27 December 2026)

`src/ned94.js` is the Dutch truck: dead at metre 19.6, fires at 60, leads to 440, `chain94.js` has it until about 475, stuck at 613, shoved to 698, parks at the pass + 21. It is a Tug (`tug.js`): on a line, no physics of its own, pushed by real forces. `behind()` holds her nose on its tail and carries the shove with a soft contact; without that the hulls knock with 5 to 9 g and she loses her load. `brink()` turns her back on the valley side in the white, not at the broken edge and not for the tank. Storm and hour go by the metre (WHITE, DAWN in `storm94.js`); `storm.holds` stops the clock. Tail lamps have a haze of their own (RED, `halo.js`). `gently()` keeps her whole while she shoves. `covers()` lays snow on the frozen brook and the ice: do not take it out. The cough and the bang are `voices/fires.js`.

Checks: `tools/test_ned94.mjs` (shove, lamps, push, brink; five vehicles), `tools/test_storm.mjs`, `B/lamps.mjs` (start, follow, push, set).

### 3.56 On the long one (`andes-chain`, 27 December 2026)

The rescue at the last bend. `chain94.js`: story, sums, keys, view, and what the co-driver does at the rim. `rim94.js`: bush, roots, straps, flares, the key hint. `voices/haul.js`: the horns. The Dutch and the two helpers are Tugs (`tug.js`); the cable is the real winch cable (`truck.hook`); the others are one force at her tail (`truck.extra`), on the long note only. What took time:

- Up there the clutch bites only above some 1,800 rpm, so `foot()` brings the revs up before each note. Without that she pulls half a second late.
- A hard penalty for pulling early keeps clumsy hands down there for ever.
- Set `tug.best = tug.u` before anybody pulls, or the spring of an old best shoots the truck up the slope.
- Once `lead.back()` has been called, `chain94.js` must not step the tug any more (`given`), or it drives at double speed.
- The cable runs free unless `winch.power`, `free` and `fast` are zero and `winch.out` is held in every step.
- `foot()` changes the throttle, so the hand is read before it (`feels()`), or a gamepad cannot pull.
- The beat is counted in steps of the physics, and the horns are told 60 ms ahead (`wait`).

Numbers and laws: `node tools/test_chain.mjs`. `LOUD=1` shows the story of one run, `TRACE=15` four lines a second.

### 3.57 Sand and sea: the last dune of 1994 (branch `andes-coast`, 27 December 2026)

The land at the end of the way: the back of a dune, its edge, a face of sand 65 m high, a beach and the Pacific at five past seven in the evening. How one gets there and what happens there is in `leap94.js`. How the sand, the edge and the mountains behind look has been made anew since: 3.80.

| File | What it does |
|---|---|
| `src/coast.js` | The land as arithmetic: `place(a, b)`, a metres beyond the edge, b to the left. No rows in the grid, so it costs no memory. `hands()` and `sea()` for every step of the physics: her nose follows the ground while she flies, the sand takes the blow, the water takes her speed at her middle and not at her nose |
| `src/coastland.js` | The sand. One mesh for the rectangle she can reach (`IN`, `OUT`, `WIDE`), 63,000 triangles, one row of it exactly on the edge along all its bends (`wander`); one of 6,000 for what lies beyond (`far()`: dunes, gravel, the brown wall of the mountains); the sea; five gulls. Paint: `SAND`, on the material of `puna.js` as `cliff.js` has it. Lanes: a picture of 640 x 816 bytes, a metre by 17 cm, in which wheels leave their mark (`tread`, `dot`), so one sees her two lines on the face from out in the water |
| `src/ocean.js` | One sheet from the sand to the horizon, a child of the lake (`road/water.js`). When a wave gets to a place is written in every corner (`how`): 4.4 s from one to the next, as `voices/surf.js` has it. The large ones break where the shelf begins, some 90 m out, and run in smaller (`most`). For the physics the sea is flat |
| `src/puna.js` | `away(on)`: only the sky is left of the mountain, and nothing of it is worked out. `SEAAIR`: the air and the light there |
| `prints.js`, `dust.js`, `ear94.js` | Tyres and boots leave prints in sand (`SANDY`), two fifths as deep as in snow; pale dust, less of it on the beach; the roar of the sea behind the dune, in step with the waves one sees (`world.swell`) |

- **Ripples.** With the sun low ahead the back of the dune lies in its own shade, and only the crests of the ripples catch the light. Where they are too fine for the eye their mean brightness is worked out (`mean`), or a dark ring would go round whoever looks, and the pattern goes on twice as large, and twice again (`lod`). Photographs of dunes in low sun show it out to a hundred metres; without that the sand looked blurred.
- **The light.** The sky of the Andes is made for 4,900 m: round a low sun it was white. `SEAAIR` darkens the clear sky, adds red round the sun, closes the lens and gives the land the light back. Whoever turns his back to the sun sees the other half of the sky as it is (`looks()`, `facing`), a second later, after a cut at once.
- **Nothing gets late.** `raise()` makes all of it in some 190 pieces, one with each picture. What throws sand and water is asked for as well, for nobody has used it up there before.
- **The sand one sees is the sand one drives on**: at most 1 cm apart on the way, 2 cm beside it (`B/coast.mjs meet`).

**Numbers.** Weak chip, Medium, 1280 x 720, in turns with the salt in one page: the salt 45.6 ms a picture, the way in 28.0, the face 34.9, in the sea 31.8 (the PC was full; the order counts, not the figures). While it is made: 14 ms a picture before, 27 at the latest piece (strong chip, one reading). The sea at the edge of the water -21 LUFS, on the back of the dune -36 to -41, the wind there -35 to -40; measured, not heard. In Node: straight over the edge 14 m of air for the One Ten, 21 the Ninety, 23 the Discovery, over the higher horn 18, 25, 29; water after 11 to 12 s; damage 0. Wild hands: 22 of 24 in the water on their wheels, the other two had turned round and driven off inland.

Changed in `coast.js` after the plan: three metres beyond the edge the ground had a step, 40 cm down on the straight way and up or down elsewhere, because the bumps of the face began all at once (the flights are as long without it); and the horn on the left has softer shoulders, for it stood on the horizon like a table.

**Checks:** `node tools/test_coast.mjs` (land, three trucks, wild hands; `wildcat scimitar` for the other two), `node B/coast.mjs 8093`, parts `grow`, `meet`, `look`, `lane`, `cost`.

Known: ASSUMED is nearly all of it, colours and waves by eye. Few photographs of a dune right above a sea were looked at: two, and some dozens of dunes and beaches as the small pictures of a search. The face is smooth, as a real one is, so from the cab one feels the speed there less than on the ripples. A wave goes through her as a flat sheet; there is no splash where it meets her.
### 3.58 The noise of the convoy, and what it says on the radio (branch `convoy-din`, 27 December 2026)

"Imagine the noise! Motors, yelling", "trucks left running", "so many languages too", said the owner; then he heard samples and decided: read voices only over the radio, never as shouting, warm and full of feeling, clear for calls that matter, a bad soft set for chatter.

**Files.** In the sound thread `src/voices/column.js` (engines, doors, starters, horns), `src/voices/crowd.js` (tail door, bonnet, claps, whistles, men who talk), `src/voices/radio.js` (the set); `folk.js` is now loaded in Sabah and the Andes as well (camp and pass had called for it all along). The men who shout, laugh, groan and heave are in `src/voices/throat.js`, and who does it when in `src/cries.js` (next section). For the page `src/din.js`: what the ear gets of the convoy, once a picture. `src/lines.js`: the play, 251 lines, 27 voices. `src/shouts.js`: who says what and when, and the caption. `tools/make_radio.mjs`: what the voice program is told, and what the game gets out of its takes. `tools/test_din.mjs`: the checks. `listen()` in main.js calls all of it through `talkers()`.

**The engines.** Every truck reads four loops cut out of the recording of the real engine (idling, 1,465 light, 1,800 and 2,650 pulling), at a speed of its own from a place of its own: within 1 dB of `engine.js` at the same speed and load (2 dB at 1,500 under load), and 28 of them cost as much as three of the old `passing.js`. Under the engine run three more loops, tyres in mud, wheels that spin in it, a ford; they are worked out in the first five seconds of the first drive by the voices of her own truck, a few blocks at a time (`Tape`). The one that works in front of her gets a whole Engine, Mud and Metal (`p.work`), as long as she herself does not drive; `din.js` builds that record from the row of the truck, for rails have no slip and no weights. `passing.js` gets nothing any more: the two real ones of the plain are readers like the rest.
**What pays for it**: her gearbox rests while she stands in neutral and nobody sits inside (it lay at -57 LUFS there). While she pulls herself, trucks further off than some 45 m are left out. Measured on scenes of the real game, before and now in turns, the smallest time of every block (ms for a second of sound, `test_din.mjs sound` keeps an eye on it): standing in Sabah 51 and 41 with twenty-eight round her, in Tanzania 61 and 51; driving in the ruts 94 and 101 with twelve near her (93.5 with nobody); in the cab, where the gearbox goes on, 63 and 70, and 73 while the radio speaks; one that works in full costs 35 to 40 more, and only plays while she stands (82). The longest block took 0.3 of the 2.7 ms there are. The loops of mud, ford and men are made during the first drive, a few blocks at a time: in its first five seconds the thread has some 100 ms more to do (147 against 46), then some 20 more until the twelfth.

**Levels** (LUFS). Twenty-eight idling, 7 m behind the last: -29.7; on foot in the middle -26; behind her they are 2 dB softer than on foot, so that one still hears her own (-31.5). Among them she idles at -28.3 in the cab and they lie at -30; when she pulls away she is 8 dB over all of them. A clear call -23 to -26, chatter 11 dB below. Horn -14 at 6.5 m, -18.5 at 20 m.

**What happens** comes from `caravan.news`: open, shut, start (the engine is heard 1.4 s later, when the recorded starter has caught), horn; stuck, free, fall, cheer, through and go are for the men (next section). Two or three short horns greet her at every waiting place. While at least three of them stand near, small scenes go on, with six to seventeen seconds between them: a story and a laugh, a can, a bonnet, a ladder on a roof, somebody plays with the pedal.

**The radio** (how loud it is, where it comes from and who may speak when has changed since: 3.68). `assets/radio/` (9 MB, in git): `table.json` { sr, files, cuts } and one FLAC of 12,000 Hz for each team. Without it there is silence and no caption, and nothing asks twice. The files are fetched when the first drive begins, one after the other. The set (300 to 3,300 Hz, pressed with a third of the usual force, driven, click and rush) is within 1 dB of the sample the owner chose, in every third from 315 Hz to 3 kHz. Rules, all in the head of `shouts.js`: never two clear calls at once, seven seconds and more between them, never while a line of your co-driver stands there; if one comes, the radio steps back by 11 dB; a call of the course switches it off; nothing in trials where words steer. Small talk of your co-driver waits for the radio (`mute` in main.js). The Dutch only speak once they are back on their wheels, except for one call from the ground.
**New recordings**: `node tools/make_radio.mjs cast <file.json>` writes the list for the voice program (Qwen3-TTS, voice design), the most needed first; then `node tools/make_radio.mjs <folder with the takes>`. It chooses the livelier take, trims, levels and joins them; LOOK marks one that is much too long or too short. `fake` writes babble in the rhythm of speech for tests. For languages the program does not speak the text is spelled as a neighbour would read it (`SAY`). `ACT` tells it how exactly a line is to be said where the mood alone does not know that it turns round. A line may be recorded in other words than those in `lines.js`: only its number and the caption count. Before voices go online: a line in the credits of README.md, and the mark for generated sound on the page of the game.
**The two Britons, the Australian, the South African** are read by a second program (`node tools/make_radio.mjs real <file.json> <folder with the clips>`): a voice that is only described in words comes out American, whatever one writes. ZONOS3-Mini takes ten seconds of a real speaker, and Zyphra's own pushes for accent and feeling (`PUSH`; doses after their guide). The speakers are p256 (Birmingham), p281 (Edinburgh), p374 (Australia) and p347 (Johannesburg) of VCTK, CC BY 4.0. Out of ten the owner chose Birmingham and Edinburgh by ear. Not to be used: the ready voices that come with that program, their licence is not clear. Never write a laugh ("Ha!"): both programs read it out as a word.
**These voices are placeholders** (the owner, 28 December 2026, after 38 lines from 22 teams: "are we missing the intonation? The excitement score, making everything high-pitched, was not realistic whatsoever, but some of these deliveries sound very flat"). He is right, and it can be measured: the speakers of VCTK read sentences aloud, 4.6 halftones of melody, so whoever is copied from them stays flat (6.7); the men of the other program speak at 205 Hz in the middle, a real one at 110 to 130. Both know a voice and an accent, neither can act. Do not send him another round from them. What is ready for something better, a service that follows stage directions or real people with a telephone: every line with its mood and its direction (`ACT`), and `make_radio.mjs` takes any folder of `<line>-0.wav`.
**What makes a line** (from the owner's study of what friends laugh at): a turn in the last word and nothing behind it, nine words, what lies in front of everybody's eyes, the speaker as the butt of it; or no joke at all, but honest feeling. About half of them are plain, above all those that are heard most: free, through, strain, comfort.
**The eighty-six of 28 December** go with what happens (`rain`, `night`, `ford`, an animal by its name, `lean`, `fast`, `torn`, and more for `cold`, `dust` and `free`): the owner wants the radio to fit what is around. Three critics read the first draft, for comedy, for language and for kindness and facts; two thirds were written anew. What they found is worth keeping in mind for the next ones:
- A team only speaks in the years in which it drives (`TEAMS` in caravan.js): there is no Malaysia in Sabah '93, no Austria and no Brazil in the Andes '94.
- What a line names has to be there. No giraffe comes nearer than eight metres to a truck, no rhino to one of the convoy, there is no lake to ford, and the stars are not drawn in Sabah.
- Habits one hears quickly and that should not come back: "Oh." and then the correction; "for us this is nothing"; "that is not X, that is Y"; "you have lost something" as a beginning; tea, tidiness and cheese for every Turk, German and Frenchman.
- `gbr`, `sco`, `aus` and `rsa` are read by a program that gets one feeling for the whole line. Where it turns round, as in `gbr-free`, it is recorded in two halves with a feeling each (`gbr-freeA`, `gbr-freeB`) and joined with a breath between them.

**Traps.** `EACH` and `GROUP` stand twice, in din.js for the page and in the voices for the thread; `test_din.mjs ear` holds them together. A number in `p.convoy` always belongs to the same truck, or it jumps from ear to ear. `p.hush` belongs to the cicadas; the radio listens to `p.duck`. What falls on another truck's roof is called 'tool' and not 'ladder': the bodies of `metal.js` rattle in her own cab.
**Open.** Nobody has heard it yet, everything was measured. The spellings of `SAY` are guesses of somebody who reads these languages and does not speak them all; Greek, Turkish and Malay need an ear. There is no echo of the radio in the forest, on purpose.

### 3.59 The men shout (branch `convoy-din`, afternoon of 27 December 2026)

A film about the event of 1991 was measured (nothing of it is in here, only numbers): the men shout at 185 to 363 Hz, strongest between 500 and 1,000 Hz, 13 to 21 dB over an idling truck; one guide at a time, nine calls in nineteen seconds and then next to nothing; all of them together only when something falls or is won. Ours hummed at 101 Hz, 4 dB *under* the convoy, one random noise every few seconds.

**`src/voices/throat.js`: sixteen men.** No words, no recording, no reading voice (the owner wants those on the radio only). Vocal cords (the shape of Liljencrants and Fant, sharper the harder he shouts), six hollows one behind the other, consonants that shut them, breath, and the ground that throws it back. A man has a height, a head, a throat, roughness, breath, pace, swing and taste of his own (`MEN`), truck i always has men 2i and 2i + 1. Forms (`FORMS`, `write()`): two, come, easy, hup, hoi, ola and `say`, a shouted sentence nobody understands: three to six syllables in the rhythm of one of seven kinds of languages (`TONGUE`; `SPEAKS` in cries.js says which team has which). Then yeah, whoo, woo, hey; aah and ooh for many together; hip and hurra; oh, ah, oho; ha and hehe; push, grunt, hop and hoo. Whatever calls for 'call', 'cheer' or 'laugh' with f below 0.7 gets one of them, also the man beside the Dutch truck and the party in Darwin; children and women stay in `folk.js`. The groups of men who only talk are loops of the same throats in half a voice, 12.6 s long.
**`src/cries.js`: who, when.** `go`: a whistle with a pea or a call, then a burst of five to nine calls while it is hard (`hard()`: it leans, stands, spins, or crosses something narrow), 1 to 2.5 s apart, every call of his once before one comes again; then 24 to 40 s of quiet. `stuck`: a groan, and some have to laugh. `push`: one gives the time (hoo, long and short), five throw themselves against it, every 2.1 s, a rest after five. `free` and her own won trials: `joy()`: up to nine at once, for 3.4 s; the one who stands near you claps alone; a second later the others join him, a whistle, laughter; and hip, hip, hurrah, the first time always, then at most every 100 s. She herself is waved into every trial with one burst. Whoever drives into a ford at more than a walk throws the water up, and people who stand there roar, for her as well. Nobody says a word in trials where words steer, and the guide waits while your co-driver speaks.
**The winch and the takes.** `trouble()` reads `caravan.woe()` as soon as there is one, else news and `jobs`: 'cable' gives the working truck a winch whose whine wanders between 440 and 790 Hz with the pull, and an engine that is held at 1,780 to 2,040 rpm; whoever holds the cable (`F.hold`) stands at 1,340.
**The queue** idles at 710 instead of 760 rpm, without the hum at 100 Hz (it stood 16 dB over 1 kHz, now 7), the nearest truck 3 dB up, all others 2 dB down.

**Numbers** (`test_din.mjs men` keeps them). A call from 6.5 m: 15 dB over twenty-eight idling trucks between 500 and 4,000 Hz, before -4. At the bridge the guide stands 10 to 13 dB over the engine. In ten minutes round the jam of Sabah two to six calls a minute, before two to eleven. One voice costs 1.4 ms for a second of sound, a roar of twelve 11 to 17 for its three seconds. In the cab among twelve trucks the thread takes 65.7 ms, 71.9 before this, 64.7 before there was a convoy: the murmur of a village comes out of a loop now (`Folk.hedge`), made when the first village is near. In the ruts there is no difference one can measure.
**Assumed**: the sounds of the mouth, the melodies of the languages, all lengths and pauses of the hurrah but those of the film, the second note of the whistle. **Nobody has heard any of it**: two samples of the same scene at the log bridge, before and now, were made for the owner.
**Traps.** `throat.js` runs at half the sample rate inside. A comment in the middle of a line once switched off all breath; lint found it. The loudness of a form hangs on which overtone meets a hollow: `FIT` evens that out, so do not tune single forms by their level. The film has no bass, because its cameras cut it: do not copy that.
**Open.** With recorded drives (branch `convoy-takes`) stuck, push and cable come by themselves; that was only tried here with made-up ones. 'fall' is told by nobody yet.

### 3.60 The wide places, where thirty trucks wait (`polish-wide`, 27 December 2026)

The owner about a photograph of fourteen trucks jammed on red mud in Borneo: "look how the track is wide here", "just look at this mess!". The trail of Sabah was 5.4 m wide everywhere. Now it is up to 14 m wide in five places **between** the trials, and beside the road to Burundi and between Cooktown and Darwin the ground is worn where the convoy waits (`src/waits.js`; the trucks and the people themselves come from somebody else).

| What | Where |
|---|---|
| The numbers: where, how wide (`add`, 4.2 m on each side, 2.4 before the bridge), from where to where (`wide`), who stands where and how high he sits (`people`) | `src/waits.js`, `jam(s)` |
| The land of Sabah: 5 to 9 ruts beside each other that fan out and cross (`tracks()`), holes of wheels that spun, water along the edges and in the deepest ruts (`still()`), the bank pushed aside, bare and trodden earth beside the log bridge (`bridgehead()`) | `src/jam.js`, pure arithmetic, called at the end of `World.buildGrid()` and of `Ground.pools()` |
| What stands and lies there: the forest steps back by `jam(s)`, a new verge that hangs over the bank, clods, roots, twigs, now and then a plank or four poles in a rut, a clear view from the wheel to every place for people, planks and trunks to sit on | `src/shoulder.js`, called in the constructor of `Jungle`, `Ground.loose()` and `Strew.trail()` |
| 1991: bare earth with ruts that fan out, black mud in them that shines after rain, the lanes worn 60 % less askew, shrubs beside the lanes instead of in them; 1986: worn grass and dust, two crooked gums a step further out | `src/trod.js`, called at the end of the land in `savannah.js` and `gulf.js`, and at the end of the lists of trees in `road/plan.js` and `wood86.js` |

**How it keeps everything else as it was.** The trail, the forest and the clods are first made exactly as before, from the old land (`W.was`, as long as the page loads), and only then changed inside the wide places. So all dice fall as they always did: no tree, no tuft and no stone anywhere else has moved, and within 2.3 m of the middle, in every trial and from 12 m outwards not one height or softness is different. `add: 0` in the table takes a place away again. On the plain and in Australia the same: every stone lies where it lay but for the squares of 16 m with a waiting place in them, and nothing before metre 480 changes.

**How it drives out there** (110, 90 and Discovery, in Node): inner lane 12 to 13 km/h in low range, sinking 6 to 9 cm; outer lane 11 to 12.5, up to 23 cm; along the edge 9 to 13, down to the rims, 21 to 27 cm. From a standstill at 96 places all three came out by themselves, 5 or 6 times only after rocking back and on, and nobody went over. At the foot of the climb it always rains (`wet` 1), so that place is firmer (`firm` in `jam.js`), and all came out there too.

**The water** mirrors trees that stand further off there (`vJam` in `ground.js`: the farther they are, the more sky), and its pattern of leaves is blurred with distance, or it drew contour lines. The clay is a quarter less red there: the photographs are browner than our trail.

**What it costs.** Drawing: nothing that can be measured (weak chip, Medium, 1280 x 720, old and new in turns: by the clock of the chip at six places 36 to 43 ms before and 36 to 41 after; rolling through three of them 27.8 ms in the middle both times, and rather fewer slow pictures; as many drawing calls as before, 50,000 to 170,000 triangles more at the fullest moment). Loading: the page itself 749 ms where it was 775 (the light under the leaves no longer asks for noise deep in the forest, which paid for the rest), the thread that lays the land about 0.1 s more, and nobody waits for that one. 1991: 93 ms in the thread and 9 on the page, 1986: 54 and 5 (what is new, timed alone, the least of 15 to 25 tries). By the clock of the browser this could not be confirmed for those two: with the PC at 100 % the old and the new version both took anything from 17 s to well over a minute.

**Learned here:**

- `delete w.was` made every later look into the world a third slower: an object that has lost a field is looked up like a dictionary for the rest of the day. Set it to null.
- Ruts beside a road are not enough for a parked truck: beside a road worn into the land the ground leans 7 to 8 degrees. The convoy's own test (`fits()` in caravan.js) refuses 10. Level the lanes first, then cut ruts.
- The large things of the plain look for their places one after the other with the same dice: take one square away from them and all that come later lie somewhere else, even the tree the elephants felled was gone. Whoever takes ground away from the litter does it after `found()`.

**Checks:** `node tools/test_jam.mjs` (land, trees, people: 10 s; `drive`: a minute and more), `node tools/test_trod.mjs` and `node tools/test_trod.mjs gulf`, in the suite as `node-jam*` and `node-trod*`.

**Known faults:** there is room for 128 people along the trail (50 before), but thirty at once only at the log bridge (32); bog 17, side slope 18, river 21, the Dutch 13, the climb 19, the ruts 8. The first place begins at the very flag that ends the ruts (metre 300), for there is no more room between the two trials. Whoever turns round in the rain and drives back to one of the four other places finds it softer than it is meant to be: at 12 or 13 of 156 spots only the cable helped there, and nobody went over. `feel.mjs forest` is red, but it was before: the plant it picks (metre 100) grows beside a trunk. Whoever puts a lane elsewhere in the table has to look at the pictures again: the land follows `lanes`, `wide` and `add` by itself, the plants do too, the places for people do not.

### 3.61 The day in Sabah as one piece (`polish-sab`, polish round of 27 December 2026)

The world of this chapter was its best part, and the frame round it was missing: a task had no beginning and no end one could see, the most original one was won with [W], and the emotional peak went black after a second and a half. Most of it is one new file, `src/trail93.js`: the stretches (`STAGES`), the flags, what your co-driver says and at which metre (`WORDS`), what counts in each task, the last climb and the Dutch. main.js asks it (`sabah`, null in the yard and in the other chapters) and keeps the clock and the points.

| What | Where | How it works |
|---|---|---|
| **Flags and boards** | `build()`, `cutBack()` in trail93.js | Two yellow flags and a board at metre 146, 334, 576, 684, 866 and 1,088, two chequered ones at 300, 428, 612, 800, 934 and 1,198, 3.2 m to either side. `cutBack()` takes away the leaves that would hide them, without a random number, so every other plant stands where it stood. The log bridge begins at 576 now, where one stops, and not at 556. Before the Dutch stands nothing: nobody has planned that |
| **What comes next** | `title()`, `task()`; `src/way93.js` | The corner says "60 m to the ruts", in a long task how far it is still, on the slope and at the bridge what counts. A small map ([N]), five sheets drawn as the trail lies in the forest; more than 7.5 m beside the track an arrow back to it. Neither the corner nor the map says anything of the wreck before somebody has seen it |
| **The log bridge** | `trunks()`, `lashed()`, `arms()` | Over bare trunks at 27 or 40 km/h: possible, funny, and 24 to 40 points ("Bare trunks 60, eight things lost 16."), after a shout 26 m before them. Three loads by hand: 100 and the star. The convoy crew: 100, two and a half minutes on the clock, no star. One sees the poles on one's shoulder; the next load can be lashed down from 4.6 m before the end of those that lie there |
| **Leaves before the lens** | `SEEN`, `SEE`, `see()` in jungle.js, `shown` in crew.js | What stands within 1.45 m of the line from the eye to her, or to your co-driver while the eye shows him at work, melts away leaf by leaf. Worked out for corners and not for pixels; what is gone is not drawn. Shadows stay. Trunks give way only for your co-driver (`BARE`) |
| **The edge** | `progress()` in main.js, `fringe()` in jungle.js | Warned at 18 m from the track, fetched at 24 m after two and a half seconds, or at once at 32: there the painted rows of trees begin (they stand 36 m off now) |
| **The Dutch** | `offer()`, `no()`, `friends()`, `drags()` | How far off to stop is said while she still rolls; [Q] never means a tree while they lie before her. On their wheels again they stay in the picture for 3.4 s: she rocks, the engine catches, the lamps come on. Then they stand aside, nose towards her, and flash their lamps when she is 15 m off. If they only slide along on their side for ten seconds, the crew turns them for nothing |
| **The last climb** | `goesOn()`, `allIn()`, `needs()` | The card says that no brake holds her there. At the end of a cable the screen offers one or two keys: [B], if her brakes would not hold her, and [Q], which takes the cable off and straight on to the next tree. [B] with ladders lying behind her brings them up and lays them again. 14 presses instead of some 30 with six cables; the slope, the mud and the winch are what they were |
| **Soft tyres** | `MUD` in air.js, `mire`, `HUG`, `BITE` in flat.js | [U] works in Sabah, in the yard and in the practice drive, where it has a lesson (the two about the crawl throttle are one now). On the trail and in the yard soft tyres count for less than elsewhere, or she drove through the bog with them |
| **An early morning** | `DAY` in main.js, `FAR` and `fade()` in weather.js | The sun stands 17 degrees high ahead of the convoy road. Behind a bank of mist, from metre 100 to 200, it goes to the 48 degrees of the day: never while it throws a shadow, and the light waits until it is there, so whoever drives fast gets the same sun a few metres further on. Between metre 180 and 840 the picture is exposed by a fifth more |
| **Lamps by day** | `beam` in main.js | In the rain of the afternoon the headlamps are there to be seen. With full strength they lit the wreck like a fire |

**Measured.** Soft tyres (`node tools/test_mud.mjs`, no browser), metre reached with the foot down, hard and soft: in the bog 382 and 384 (One Ten), 384 and 387 (Ninety), 383 and 385 (Discovery), right through 0 and 1 of 27 times; in the ruts, which end at 300, 281 and 295, 281 and 300, 282 and 300; up the last climb with a run 1,119 and 1,119, 1,118 and 1,118, 1,118 and 1,119, with the top at 1,188. The last climb by somebody who does what the screen says and no more: One Ten 6:30 with six cables, the Ninety 3:50 with three, the Discovery 6:10 with six. The robot of `climbs.mjs` (One Ten) gets up seven times out of seven in 410 to 471 s, for 91 to 98 points, without tipping over; before this round it was 397 to 422 s and 96 to 100 points. The whole day in one go by somebody who does what the screen says, One Ten: 15:37, 699 of 700 points, five stars, 14 or 15 keys on the last climb.

**Speed.** Small Intel chip, Medium, 1280 x 720, in real time from metre 40 to 230, old and new in turns on a busy PC: 27.8, 34.7 and 27.8 ms a picture in the middle before, 34.8, 27.8 and 27.8 now. Drawing calls at metre 40: 156 before, 148 now; triangles 1,380,000 and 1,547,000, for a low sun throws longer shadows into the picture, and still fewer than in the ruts (1,724,000 before, 1,707,000 now). The sound of the forest is what it was to the last bit as long as the engine of the Dutch does not run.

**Words.** Cards come 30 m before the flags (22 before the Dutch) and wait for the slip of the task before. "Cicadas. When they go quiet, it rains." at 470, "They have gone quiet. Rain coming. Smell it?" at 814: true, for they fall silent from 771 on (hear.js). The river warns on its bank, at more than 17 km/h. "Smell that? Somebody has a fire going up there." comes in the middle of a cable of the last climb (at the end of one it was dropped every time, for small talk does not wait long), "I can see lamps." at 1,248.

**Checks:** `node B/sabah.mjs 8093` with `flags`, `bridge`, `dutch`, `climb`, `edge`, `seen`, `light`; `node tools/test_mud.mjs` with `bog`, `ruts`, `climb`.

**Learned here:**

- `CLOUD` in ground.js is what makes a low sun possible on a trail whose day follows the truck: the sun may move as long as its strength is below 0.45. How far that takes her depends on her speed, so no stretch of road is long enough for everybody: let the light wait for the sun (`FAR`). And weak shadows must fade slowly (`fade()`): with one time constant for all of it they went out like a lamp, and `sky.mjs trail` said so.
- A plant that hides something is better thinned as a whole than cut by a cone in the shader of its pixels: it costs nothing, and it looks like leaves that are pushed aside.

**Known:** the star of the bog is at 1:30, and only whoever has your co-driver rock her gets there, not the cable. Whoever drives off with the hook still on until the drum is empty has to back up a little before it comes off. On a small screen the poles on one's shoulder lie behind the list of keys. A low sun costs some 150,000 triangles on the convoy road. At the third tree of the bog she still leans so far that your co-driver shouts.

### 3.62 Australia, told in time (`polish-aus`, 27 December 2026)

A critic had played the chapter as somebody who has never seen it. Hardly a trial was too hard; what was said came too early, too late, or was not true in the picture one had. So the ground, the raft and the points are nearly what they were, and the words, the offers and what your co-driver does are new.

| What | Where | How it works |
|---|---|---|
| **Out of a trial by accident** | `again`, `rescue()`, `before()`, `title()` in `tour86.js`, `next()` in `chart86.js` | As in Tanzania: the corner says "50 m back to the torn hill", the small map leads there, to a place before the flags, and [R] sets her down before them. Forgotten when any trial begins, or 12 m behind the end of that one |
| **Cards** | `card()`, `LEAD` in `tour86.js`; `lead` in a trial | 28 m before the flags; clock and calls begin at the flags. None has more than thirty words. `lead: 0` where the screen goes black at the flags (beach, night camp), a function for the lawn, which comes in the morning. In `slip.js`: a slip stands only as long as it takes to read while the next card waits, and a card that had to wait stays until it can have been read, except where words steer (`calls`) |
| **Split rock** | `SPLIT` in `banks.js`, `porter.js`, `rift()` in `gulf.js` | One word far off and one at the edge, how far off by how fast she comes. [B] carries the ladders to the crack from 4.6 m, in line with her wheels. A wheel that is down: only the pedal that helps is offered. `lift()` helps in secret: she does not fall over for it at walking pace, and the pedal gets her out. `sill()` in `gulf.js`: before, a tyre just short of a ladder's end took the wall of the crack for the ground and was thrown up, and at thirty degrees she went over |
| **Your co-driver comes along** | `tend()` in `porter.js` | Not a planned job (those need a truck that stands still) but a live one in `crew.jobs`, as the way home is: waits beside the crack, picks up both ladders, runs after her and goes along by her right front wheel with them under one arm. After the last crack they go up on the rack when she stands. Any other order, and they are put down where that happens; driven away from, they are on the rack again |
| **The raft** | `under()` in `crossing.js`, `off` in `ferry.js` | What one must know now and no sooner; it knows bow from stern (by the cells that lie on the sand) and home from the far bank. The wash of the motor digs away the sand under the end it pulls away from: before, whoever had come over stern first was not off again after a minute of [W]; now it takes 8 to 15 s |
| **The crocodile** | `meet()`, `waits` in `croc.js`, `eye()` in `crossing.js` | When the raft casts off for the first time on a day it lies 9 m upstream among two of its logs, where one looks as the raft comes round, keeps its nose towards them, and goes under when they are 4.5 m away. The eye at the tiller turns to it for four seconds |
| **The spare wheel** | `fetch()` in `spare.js`, `wheel()` in `porter.js` | Whoever brings the cable in from it digs it out, rolls it home and straps it on. Whoever unhooks it himself fetches it himself, as before |
| **By the needle** | `needle.js`, `halley()` in `stars.js` | So many metres and no post: it glints from every side and somebody says where. Marks for all sixteen winds, the one that is asked for a little darker. The comet through `S.wish`. Broken headlamps: the ones on the roof, or one the crew has bolted on (`S.torch`) |
| **[H] in the dark** | `tap()` in `main.js` | One press lights the lamps on the roof in every chapter: the headlamps burn already, so the first press changed nothing one could see |

**The first gully** is narrower on the way up (52 cm, was 66), shallower (27 cm, was 33) and winds less; on the way down it begins in the middle of the road and is as wide and deep as before. When less than 12 cm are left beside a wheel somebody says "A little left."

**The beats, before and now.** Seconds of the game, the Ninety, the same scripted driver who does what the screen says, on 27 December (before: the version this branch was begun from; he is quicker than a person). One run each, in three pieces, so a few seconds more or less mean nothing. The time over the river is left out, for before he fell off the ramp. Tension 0 to 10 is a judgement.

| | Before | Now | Tension now |
|---|---|---|---|
| Road to the hill, card | card and clock together at the flags | card 28 m before them, gone 1 s after them | 1, 3 |
| 1 The torn hill | 52 s, first word when a wheel is in | 48 s, "A little right." before it is | 6 |
| 2 Follow the hat | 38 s | 38 s | 6 |
| 3 Listen to my calls | card of 50 words for 14 s over the first eight calls | card gone with the first call; 37 s | 7 |
| 4 Across the Mitchell | crocodile 54 to 68 m from the raft | 10 to 15 m from it, in the picture for more than three seconds, and named | 7, 8 |
| 5 Nothing to hold on to | from "She comes!" to the flags 119 s, some 40 of them the script's own fault, and the wheel still lay down there: the critic needed another 60 for it | 79 s, wheel and all | 9, 4 |
| 6 The city of termites | "Stop, and pump" 6 s before "Go!" | on hard tyres, nothing to do but race | 8 |
| 7 By the needle | comet announced, not seen | the eye rests on it for four seconds | 4, 6 |
| 8 The lawn | 42 s | 46 s | 5 |
| 9 Split rock | 196 s, some 110 of them waiting for the ladders, and two wheels down without a word | 93 s, 21 of them waiting, no wheel down | 6, 7, 6, 7 |
| 10 The last creek | 80 s | 80 s | 8, 9 |
| Darwin | 20:16 to 22:00, black | 18:44, a burning sky, lamps lit | 7 |

**Small, and in other chapters too:** the clock at the top right stands apart from the text before it again (`#task b` in `index.html`: "120 m0:03"). "The current is pushing you" is said in Australia only where there is one: in the Mitchell, not in the black creek.

**Checks:** `node B/care86.mjs 8093`, or one part of it: `back`, `cards`, `cracks`, `stern`, `night`, `light`; in the suite `care86-*`. The trials themselves stay in `gulf.mjs`. `screen-card` says BAD since before this branch: it drives straight on without steering, and in the Andes she now rolls over before the check has looked.

**Known:**

- Nobody has listened to it: nothing here makes a new sound, but what is called (`tick` at each crack, `dig`, `strap`, `ladder`) was only seen to be called.
- `gulf-road` says BAD for "from 640 to 702": set down on hard tyres in the soft sand of the beach she does not pull away. It did so before this branch as well (tried with the version it was begun from), and nobody gets there on hard tyres.
- Whoever stands more than some thirty-five degrees askew before a crack is told so instead of being given ladders: they are 1.6 m long, and would not reach over it.
- A front wheel that is down in a crack comes out with [S] in 70 of 72 tries, a rear wheel with [W] in 49 of 72, and four of those went over (three trucks, four cracks, at 5 and 9 km/h, without a browser). For the rest there is [R], offered after four seconds.
- Whoever drives away from your co-driver faster than he runs finds the ladders on the rack: he has jumped on behind, as everywhere.
### 3.63 The people of the convoy (`convoy-crews`, 27 December 2026)

Two men to a truck, in every support truck a third: 70 to 72 people. After the owner's photographs of the jam and of the log bridge: they stand together and talk, lean into windows, rummage in the open tail, sit on bonnets, loads and boards, photograph, film from a tripod, wave in whoever tries it, push whoever is stuck.

| What | Where | How it works |
|---|---|---|
| What they do | `src/crews.js` | Pure arithmetic. Everybody has one job at a time: `talk` (a ring of two to four), `at` (a place at a truck: window, sill, back, tail, reach, wing, nose, load, edge, sitTail), `post` (a place at the trial), `home`, `can`, `aside`, `push`, `hook`, `stay`, `board`. `aim()` turns a job into a place, a way to look and some postures; `move()` goes there round the trucks (corner to corner, `route()`) |
| Where they stand | tables `people` in `src/waits.js` | Nearly half of those who wait at a place go to its trial, one of each crew first. Each entry gets a neighbour where there is room, a `sit` without a seat gets two boards on blocks, one `photo` in every second place a film camera. Everything is checked against trunks, water, edges and trucks, and shifted or left out |
| The lane | `STAND` 1.75, `LANE` 2.45, `aside()` | As long as nobody comes they stand at its edges, 3.5 m stay free. When a truck comes through (`comes()`) they step into the gaps between those that stand, watch it pass, photograph, and come back |
| **Nobody is hit** | `hazards()`, `danger()`, `escape()`, the end of `move()` | Where each truck that rolls, or has called its crew, will be at six moments up to 2.5 s from now. They run at 5 m/s and keep to the side they have chosen (whoever changed his mind in front of a bumper was caught). Whatever happens, 0.37 m stay between anybody on his feet and her bodywork (she steered at every one of them, 640 to 800 times a chapter). At 11 km/h through the jam nobody was nearer than 0.92 m |
| Back in the truck | `caravan.men`, `aboard(i)`, one phrase in `call()` in caravan.js | A truck leaves only when its people are in. They set its seats and front doors (`F.seats`, `F.want`); the tail door is the convoy's. Out of her sight they are in at once; after half a minute in any case |
| After [R] | `place()` | Nothing is stored. When `truck.puts` counts up, when more than five trucks have jumped or the chapter changes, everybody is put where slot, seed and time say; when one truck is dealt to another place unseen, its own crew goes with it and whoever sat on it stays (`strand()`). The same convoy gives the same people |
| How they look | `src/men.js` | `looks(id)` is the row of dice, `man()` builds him: some 1,750 triangles fine, 370 from 25 m on. One mesh, drawn by the shader of the villagers |
| Postures | `src/postures.js` | 50 rows of numbers: two arms, back, legs, head. `node tools/test_crews.mjs` does not judge them: look at them |
| **The shader has grown** | `MOVE`, `TEXELS` 10 in `src/road/bodies.js` | For all who use it: legs of their own (`f.legs`, `f.set`, `f.down`), a steady turn of the lower arm (waving below nought: hands on the hips, folded arms), things in the hand that can change (`f.hold`), mud as high as `f.mess` (`uSoil`), snow on hats, shoulders and boots (`uFlake`, where a corner has `lamp` 1). Whoever leaves them out looks as before |

**Numbers.** 70 people: built in 0.13 to 0.17 s in the page on this PC at full load, 6.5 MB of corners, sent with the first page. Three drawing calls (people, their shadow, the soft spot under their boots), 46,000 to 60,000 triangles at the bridge and in the jam, shadows included; no new shader once she drives. Thinking 0.4 ms and drawing 0.2 ms a picture (middle of 240 pictures) while the PC was three to four times slower than when it is quiet: some 0.17 ms then. With `WEAK=1`, Medium, a whole picture in the jam 49.1 ms with them and 47.3 without, at the bridge 45.4 and 44.3 (middle of 60 in turns, full PC).
**Traps.** Everybody's number is a byte: 255 rows at most, people and boards together. The dice of `looks()` belong to the number: one throw more and everybody wears something else. A posture with a `seat` puts the hip 8 cm over it. `f.on` is somebody up on a truck: he is no obstacle and cannot be hit. Whoever sits in the cab is not drawn here but by many.js (`FLAG.his`, `FLAG.her`).
**Open.** Whoever sits on a truck stays upright when it leans. Nobody helps to right a truck that has rolled; they only hold their heads. The hands are flat: a thumb up is an arm held up.

### 3.64 Tanzania flows (`polish-tan`, polish round of 27 December 2026)

What the critics said came down to three things: everything spoke at once, the arrow sent one over the dry river again and again, and no peak was given time. What is different now, in the order in which one meets it:

| Where | What | How, and where |
|---|---|---|
| The first minute | The welcome has nine words and is gone when the first card comes, 44 m before the flags. Nobody speaks of [U] before there is sand. What [P] can do is said once, after the first trial, when she rolls again. Its flags count to six metres beside the middle, not 3.6: whoever just holds [W] down passes them at 43 km/h, a metre outside, and was sent back in two of three tries | `begin()` in `main.js`; `card()`, `map()` in `trials.js`; `mud1` in `air.js` only counts in the free roam |
| Race the rain | The rain has an edge. It stands 46 m behind her at "Go!", thunder with it, and overtakes her half way, whatever her pace: the streaks end there, and one hears it come | `chase()` in `squall.js` keeps `world.edge` = [x, z, how far, how loud]; `fx.js` cuts the streaks off there (one uniform), `hear.js` turns the rain down |
| Its end | The flags stand 47 m before the sand (it was 21 m), and she needs 26 to 34 m from 47 to 51 km/h on that wet soil. "Brake right behind the flags: sand!", a board SAND, "Brake! Deep sand.", and for whoever stops in time "Good. That was close." Only then what [U] is for. Everybody slides five to eight metres wide out of the last bend on that clay, so the gate there reaches from 3.3 m inside to 10 m outside; with flags 3.3 m either side a quite ordinary driver was off the course. Its star asks for the same pace as before (18 s for 75 m) | `legs` and `out` of the first trial, `brakes()`; `S.brink` |
| The way | One bank of the dry river after the other: 1, 3, 2, 4, 8, 9, 6, 5, gate. The river is crossed once, and that crossing is trial 4; the rock comes last, for from its top one sees the whole plain and the gate. 818 m between the trials instead of 1,272. What one chooses on the map comes before that | `toll()`, `bank`. Animals the photographer still wants come to her bank (`Herds.bring()` with a smaller `area`), and from the far bank the arrow leads back over the river for them only when one chooses him on the map |
| | The arrow does not lead up a cut bank any more, not even at an angle: whoever followed it out of the bed of the river lay on her side every time. It keeps four metres away from a termite mound (she hung on one), and does not lead through the holes of the waterhole to The step behind it | `rough()` in `guide.js` also looks across the line, `goal()` counts the last metres at their real price; `bushes` in `trials.js`; a link from the end of the first trial to the road |
| | A card comes up only for whoever is on the way to that trial, and so does the advice about tyres; what soft tyres are good for is said once a day | `meant()`, `S.goal`; `elsewhere()`, `done()` in `air.js` |
| Team spirit | The arrow leads to the place from which the cable helps, round them if need be, and points at them only from there: "stop here". No small talk while the cable is on | `hint()`; `S.seen` in `talk`'s `mute` |
| Failing on the plain | [R] sets her down before the flags, nose into them, with the card, for nothing | `again()`, `flagged()` |
| Every clock | shows what a star is: "The slalom, star 0:28". The rock has 48 s, for its card says "at a walk" | `clock()` |
| The photographer | He takes his picture in the bed of the river too, but asks for nothing there, and lets a card that has just come up be read first | `photo()` |
| The gate | An evening: the nine results on a sheet of paper, his pictures, the crew beside her, the sun going down behind the banner; twelve seconds or any key, and it is the next morning | `src/road/evening.js`; `S.mode` is `'evening'` meanwhile, and neither `hud()` nor `progress()` runs. `night()` in `plain.mjs` and `road.mjs` gets a check through it |
| The lake | The flags of the wall stand right behind its last ledge (828, it was 842), so its slip has gone when the lake lies there, at 845. "There it is. The lake. Stop for a moment." Then nine seconds without card, number or arrow, and the eye looks up over her roof | `gaze()`, `view` in `wall.js`; `S.gaze` hurries the slip and silences `air.js` and the rhino |
| Before the last lap | "Stop at the next flags. There the last lap begins." They stand forty metres behind those of the red road, and one comes at 35 km/h: the clock ran before the card was there | `end()` |
| The end of the day | 17:58 for somebody who keeps to the times (it was 17:43). The clock of the road goes slower for whoever is late, down to a quarter: 1.3 times the time of the plan is 18:25, 1.6 times 19:33 | `clock()` in `road/day.js` |
| The convoy | Nose to nose with her where nobody gets past, he backs up, pulls over by 3.3 m and waits until she is past: 14 to 16 s. Each thing is said once for a crossing | `yields()`, `beside()` in `convoy.js` |

**Played by a robot** that reads every card, does what your co-driver says, follows the arrow and is a fifth of a second late with the wheel, twice: the whole chapter in 16:05 and 15:54, 1,529 and 1,441 points of 1,600 (the second time with one of the four pictures), no roll and no rescue. The plain takes 8:35 and 7:58, of which 3:00 inside the clocks and 0:36 and 0:50 with the animals: 42 and 48 per cent. The critic, who drove by hand and made mistakes, had 32 per cent of 26:31, so 18 minutes on the way in between; now it is four to five. The longest stretch in which nothing happens is 39 s, back for the last picture; it was five minutes. The same robot in the version before drove round and round the Dutch and rolled at the bank of the river.

**What it costs** (Discovery, 1280 x 720, old and new in turns, two rounds): draw calls and triangles as before at the camp, behind trial 1, on the far bank and on the pass (126, 116, 115, 136 calls). A picture in real time takes 13.9 and 13.8 ms (middle) before and 20.8 and 7.0 now on the plain, 7.0 and 13.8 before and now on the road: the rounds differ by more than the versions. The rules of the chapter need 0.19 ms a step (0.16 before), the arrow 0.88 ms (0.81) some seven times a second, the search for a herd on her bank 0.6 ms at most, every four seconds. One file and 9 kB (packed) more. No new shader program: one uniform for the edge of the rain.

**Checks:** `node B/beats.mjs 8093` with `order`, `first`, `again`, `evening`, `lake`, `lap` (`beats-*` in the suite), and `node tools/test_convoy.mjs nose`.

**Known:** at the foot of the far bank (180 m of their round) the convoy's own ruts hold them, and making room takes up to a minute. The step begins seven metres behind the waterhole, so its clock runs before its card is there; it has 130 s. On the horizon west of the gate, in the last light, the river of trial 11 throws back a few white dashes. `road-lap` drives its first part in real time: with a full graphics card not a picture comes for ten seconds, and it is BAD for that reason alone.

### 3.65 From the salt to the sea, and the thirteen of 1994 (`andes-leap`, 27 December 2026)

"is there no finish line for that level?" and "before dropping to the coast and the end near the Chilean city of Antofagasta". The salt is no longer the end. Behind it stand two big flags; her own dust closes round her and turns ochre, "Four days later", and when it opens she rolls over the back of the last dune at five past seven in the evening, with two red lamps ahead of her. Over the edge, through the air, 65 m down and into the Pacific: the water is the finish line, and twenty trucks come over the ridge behind her. This part holds the pieces together; the lamps, the chain and the look of the coast have sections of their own.

| File | What it does |
|---|---|
| `src/climb.js` | The list gives itself its numbers: `[LAMPS, edge, short, CHAIN, bend, PUSH, peaks, ...LOWER, SEA]`, whatever is null is left out. `parts`: leap94, ned94, chain94, each with `reset()`, `at(u)` (she has been set down), `tick(h)` (every step of the physics before hers), `step(dt)` (once a picture, whatever the mode but menu and pause), `key(code)`, `offer()`. `dawn()` begins the day, `at(u)` puts all of it where it belongs, `fetched()` does so after [R] |
| Hooks a trial may have | `ready(C)`: neither card nor clock while it says no. `behind`: metres before its flags at which the crew sets her down. `stands(C)`: the place itself, for one that does not begin on the road. `over(C)`: what the dark screen says meanwhile, and how long it lasts. `count(t, clock, C)`: top right while it runs. `sets(C, { flag, pair, board })`: its own things on the ground. `hush`: no "Go!" |
| `src/leap94.js` | The gate on the salt (`GATE`), the ochre in the air (`tints()`, asked by `weather()`), the trial `SEA`, the Dutch ahead (a `Tug` that flies), the flight, the film, the twenty (`Rower`). `COAST = false`: the banner stands on the salt as before and nothing of this is loaded |
| `src/coast.js` | The land there as arithmetic, and three hands nobody sees (see the section on sand and sea). `andes.js` asks it first in `locate`, `at`, `height`, `waterY`, `ground`, `outOf`, `safe`, `home`: the coast lies at x = -4000 and has no rows in the grid |
| `src/mark94.js` | A small flag with her best metres where she came down, below the lip of the bowl and on the dune; the browser keeps one for each vehicle |
| `src/calls.js` | `C.radio(id)`: a line of lines.js whose `when` is `cue`, said at one moment of the story: caption in any case, voice where there is a recording. The convoy is quiet meanwhile |
| `src/places/goal94.js` | The two trucks and eight people of the finish stand on the beach beside the banner now (`BEACH`), on the salt only without the coast (`SALT`) |

How it works:

- **At the coast** (`C.leap.on`) the convoy is off, and what belongs to the mountain is hidden (`veil()` in main.js, `away()` in puna.js); grass, stones, railway and animals are not worked out either. The hour stands still (`C.holds`). Whoever is taken back to the mountain finds the hour he had left.
- **The flight** counts from the last wheel off to the first one down, in the physics. 40 points for the water, 60 for the flight against the best of her kind (`BEST`). The first time of a day time slows down to 0.42 while she is in the air and is itself again a third of a second before she lands (`breathes()`): the blow has its full weight. The sound gets deeper with it (`SLOW` in main.js).
- **The film** stands where she will come to a stand (`rest()` adds up what the sea takes from her) with a long lens: she comes straight at it in her own spray, and above her twenty lamps come over the ridge. The same picture stays behind the last page.
- **The twenty** are rows for `many.js` and nothing else: no physics, 0.05 ms a picture for all of them. The nearest five within 14 m stand in `truck.others` as light trucks, so she cannot drive through them. Their engines go into the same numbers as those of the convoy (`hear()`). `many.c` is a stand-in meanwhile (`stand()`): its own `rows`, and behind it the real convoy, so that whatever many.js asks for besides (its world, its seed, `body3()`) is there.
- **Once more.** For nine seconds after the slip of the chain, the bowl, the zigzag, the salt and the sea [R] takes her back before their flags: held for half a second, dark for less than one, nothing said. At the coast it always does: she rolls already, at 41 km/h, 84 m before the edge and in line with where she went over the last time, so that the next try begins with the next breath.
- **A jerk is a jerk.** Whoever gives her a speed by hand has to count up `truck.puts`, or loose.js takes it for a crash and throws all her luggage off (21 things, every time).
- **Red mud** of Paraguay is on the trucks from the first second in the snow (`red()`: a coat with the colours of laterite), four days of dust lie over it at the coast, and the sea takes it off.
- **How cold it is** stands beside the clock: minus twenty at the start, minus twelve at the pass, twenty-four on the salt, thirty-three on the dune (`WARM`, ASSUMED).
- **The people at the pass** (`places/high.js`) had not been there since the finish on the salt was built: both wanted the same variable. They have one of their own now (`locals`).
- **A day kept before** loses its points for the first and the sixth trial, which are others now (`older()`); the best sum has a new name (`ct-best-94-2`).

Measured (Node, real physics; straight over the edge, over the horn): One Ten 14 and 18 m, Ninety 21 and 26, Discovery 23 and 29; water 11.3 to 11.8 s after the edge, damage 0; from [R] to the edge 7 s, to the water 18 s.

**Checks:** `B/sea.mjs`, parts `gate`, `leap` (also with KIND=110, 90, wildcat, scimitar), `again`, `lift`, `carry`, `beach`; `B/whole94.mjs` drives the whole chapter in one go, with somebody at the wheel who does what the screen says: 7:55 with a Discovery, 7:52 with a One Ten and a pad, 7:44 with a Ninety, without the support crew, some 870 to 970 points of 1,300. `B/andes.mjs`, `down.mjs`, `pages.mjs` and `screen.mjs` ask how many trials there are and no longer count to eleven.

**Found by that drive:** after the chain she stood in neutral and rolled fifty metres down the road with [W] held, for the automatic takes no gear while she rolls the wrong way. In neutral he brakes her first now (`back` in `drive()`, main.js). And `v` in what `note()` keeps is the edition of keep.js: whoever writes his own number there loses the day (`book` is ours).

Known: sand ladders laid at the coast do not carry her (its ground has no list of them); [R] is there. Whoever turns round on top of the dune and drives inland gets stuck in the soft slope behind it, one in sixteen wild drives. The film comes the first time and once more when all thirteen are driven, as on the salt before.

### 3.66 What six fresh pairs of eyes found (evening of 27 December 2026)

Six testers who had never seen the new version played it: one for each chapter, one read every word, one listened. Everything they found twice is repaired. What is worth knowing afterwards:

**Traps that came back out of the joining**
- Whatever is tied into one mesh has no children any more (`tie()` in ground.js): the poles on the shoulder asked for one, and the picture at the log bridge froze for good. Whoever bundles meshes looks for everybody who reaches into them.
- A getter and a plain field of the same name in one class: the chapter does not load at all. After every change load all four chapters (`#plain`, `#sabah`, `#andes`, `#australia`) and look into the log.
- Two methods of the same name: `wheel` was the driver, as one sees himself from behind the wheel (crew.js), and then also the job of carrying the spare wheel (porter.js, by way of `Crew.prototype`). The later one won, and hands, arms and knees were gone from the cab. Hers is called `drives()` now, and `tools/lint.cjs` finds both kinds of mistake.
- What somebody is told because of a key they have just pressed is an `answer()`, not a `say()` (talk.js): a `say()` waits until the line before it has been read, and by then nobody knows what it answers.
- From the first page into the drive the trucks are dealt anew on the same spot, but their crews stay as they are. `caravan.deals` counts that, and `Crews.update()` sets the doors silently. Before that thirty doors slammed together.
- `assets/radio` (9 MB) is in git since this evening. Before that every new working copy played with captions only, and nobody noticed for an hour.

**The convoy**
- Nobody of it stays between her and the flags after a rescue (`room()`), and nobody whose next slot lies beyond the trial right ahead drives past her (`trail()`).
- It knows the boards and poles, not the flags: whoever squeezes past her right behind a finish knocks one over (`posts` in main.js, `standing.step()` gets the trucks near her). With the flags in the way nobody could come through as long as she stood within five metres of the finish.
- A door falls shut before somebody comes through the lane and stays shut for a second and a half (`heed`), or it rattles while somebody creeps. When she sets off they shut one after the other, the nearest first.
- Whoever waits for her sounds its horn three times and then waits.

**The radio** (3.58): half a minute between two clear calls, except when somebody is stuck, comes free, or she needs comfort. No line twice within five minutes, "We are through!" not within ten. Nobody begins while a card is up. Nobody speaks from eighty metres before the Dutch go over the edge until they are up again. Praise only from 60 points on; below that the Dutch say what they think. The support crew speaks with American voices and is called "Support crew": USA is she herself.

**Words that must be true**
- "Give it a few seconds, then hold [W]" only where the engine can drain: `truck.under` says whether the bonnet is under water. Whoever holds [W] in vain is told why.
- The calls in the tall grass stop when she does, and one trunk counts once.
- Whoever drives past the yellow flags of a trial of 1986 is told where they stand. The needle ends eighteen metres before the lawn.
- [R] in the ruts sets her down with one side up on the ridge (measured: she gets away there at every metre), in the frozen brook at the edge of the ice.
- The last lap by the lake can be begun again for nothing, as its card says.

**The eye:** the number on the small map of the Andes is counted from the metre of the road she has left, also out on the salt. The photographer of the four mountains keeps clear of people as well. The light a truck throws on the road lies on the road: its sides are never higher than the middle plus a hand, and beyond ninety metres there is none. In the Andes the clock waits at sunset from the brook on, as long as it runs by itself.

**Real drivers' names** stand on the wings of the trucks of 1991 and 1993, as they did in reality. Whether they should is the owner's decision; he has not been asked yet.

**What the run of all checks found after that** (night to 28 December): an umbrella thorn stood in the third row of the convoy on the pass (a sieve at the end of `grown()` takes it out, `tools/test_trod.mjs` looks for more of them); under a steep bank the ground anchor of the Andes found no place, because the cable would have run through the ground to every one of them (`buried([8])`: a short pull up to the edge); the convoy complained that nobody gets past her while she was hanging on the winch.

**The last repairs before the release** (early on 28 December)
- The two closed lines of the plain (waterhole, slalom) queued right before their flags: they shut her out of the trial, the last one stood on the road to Burundi for minutes, and one drove into her in the water. Now they wait where no way of hers goes (`wait` in waits.js), nobody leaves that place while she comes to the flags or drives the trial, whoever has left it goes on and over, and whoever is about to be crossed by her lets her by. The arrow leads her round the places where they wait (`stops()`).
- When the winch is about to pull her over, it gives her half a metre back, once for each cable (`W.back` in `winding()`), and for that second and a half no key is asked: only to stop it is not enough, for the cable is stretched, and whoever is startled presses [T] or the brake. The second time he is only warned. On a steep bank with a tree to one side it still comes too late (in 32 of 34 places in Sabah where she used to go over), so the line only says what is being done.
- The automatic changed down from the third through the second into the first within a second and a half when somebody let her roll at 40 km/h, and the engine screamed at 3,700: right after a change the revs are still those of neutral. Now it reckons only with what the wheels turn the engine at (41, 29 and 19 km/h). That also gets her out of the second on a steep hill, where the slipping clutch kept the revs up: 32 % with a run of 45 km/h, the Discovery in 14 s instead of rolling back.
- One tap of [+] in the very moment of a change up took the lever for the gear before and pulled her back by ten km/h; now it counts for the gear that is coming.
- [U] is refused at the heap of the yard, as [Q] and [B] are: lower she would only hang on it sooner. A burst tyre is changed anywhere.
- Folded arms lie before the chest (`FOLD` in postures.js). `g` in a posture says how much more of each angle somebody needs for every 5 cm that he is thicker (`girth` in men.js): in winter coats the forearms went ten centimetres deep into the belly.
- **What a first visit is like on Windows** (measured on the last morning with `firstvisit.mjs`, the version before is no better): every check here starts a browser that has never been used, but on a graphics driver that has seen all our shaders a hundred times. A visitor has it the other way round. With a number of its own in every shader (`shaderSource` wrapped, `if (gl_FragCoord.x < -N) discard;`), so that the driver knows none of them, each of the four chapters takes 36 to 55 s to load instead of 10 to 14, and the driver goes on working through its queue for another 20 s, one shader after the other: 106 of them cost 64 s of processor time, the paints and glasses of the truck 1 to 1.5 s each. Whatever else wants a shader in that time waits, and that is mostly Chrome itself, which needs new ones for the text and the buttons of the drive. In a browser that has drawn such things before, the first nine seconds in Sabah lose 1.3 to 1.9 s (the version before: 2.5 to 3.6); in a brand-new one the picture stands still for most of them, in both versions. The loading page says so when it takes long (`firstgo` in map.js: after 13 s on a first visit, or when it takes nearly twice as long as the last time). **The next thing to do for speed is fewer and shorter shaders for the truck** (its 25 materials are 25 programs, because each has another set of maps), and perhaps to draw the pages of the drive once before the first shader is asked for. Drawing every thing of the scene once while loading does not help, and neither does waiting until the queue is empty.
- Whoever sets the player down in a check has to make room first, as the game does (`caravan.down()`): else she stands inside a truck of the convoy, and the check fails with some deals and passes with others.

**Still open from their lists:** a man of the camp says nothing when one hits his truck; the log yard has two parked trucks and nobody beside them.

### 3.68 The set is in her cab, and four volumes (branch `radio2`, 28 December 2026)

The owner after his first long drive with the convoy: "I feel like the radio voices play at a specific point on the road, but they don't stay in your car, and they're not that loud", "the voice lines get cut off as you continue to drive", "the voice lines should play contextually", and "listening to the other crews struggling and having their little wins is very nice to hear". He wants sliders for radio, music, engine and ambience.

**What it was.** The same drives through all four chapters, without a browser, with the version that was online and with this one (`tools/test_radio.mjs`, three dice, with stops and without, 24 drives, 222 minutes):

| | Before | Now |
|---|---|---|
| Sentences broken off (30 black screens in all) | 34 | 1, by a black screen |
| Small talk out of a truck at the roadside, which stays behind | 30 | 0 |
| Begun while a card or a slip was being read | 48 | 0 |
| Struggles and wins of the others | 21 | 141 |
| A minute between the trials | 2.6 | 3.8 |
| Two lines on the wall in the rain of one recorded drive, 300 to 3,300 Hz, against all the rest | small talk -18 dB, clear -2 | +1.5 and +8 |

**The set** (`src/voices/radio.js`). Everything comes out of the one in her cab, in the middle and equally loud, until the sentence is over, whatever camera is on. On foot he carries it, and there the sets of trucks near by that stand open are heard as well: `p.set` says with every picture where that truck is now, so the sound stays with it, and if he gets in, his own set goes on with the sentence. `hit('radio', 0)` fades within a third of a second. Two things make it loud enough. Before he begins, whoever speaks turns his set up by what is loud just then between 300 and 3,300 Hz (`heard()` in voices.js, `lift()` in radio.js: from -31 dB on decibel by decibel, 10 at most (3.74); where it is silent 1 dB down, small talk 2) and leaves it so to the end; and everything else steps back by 3 dB under a clear line, 2 under small talk. `even()` makes all lines equally loud (they lay 6 dB apart): in the page, one line in every other picture, 4 ms, while the voices arrive. In twelve scenes a clear line stands 8.6 to 27 dB in front of the rest, small talk 8 to 26 (part `loud`): least where wheels spin in the rain and in the snowstorm, most in a cab in the jam. Only who begins while she idles and is overtaken by full throttle in the middle of a sentence has less, 1.5 dB in the worst case on record: he does not turn it up while he speaks. An idling engine lies at -33 LUFS, a clear line then at -22, small talk at -24, in a storm both some 6 dB higher, over wheels that spin up to 10; before it was -25 and -36.

**The rules** (`src/shouts.js`, its head tells all of them). Only a menu, a new start or a black screen ends a sentence. Where words steer, while a card or a slip is being read (as long as one needs for it, not as long as it stands there), in the moments of the story of 1994 (`told()` in main.js) and while she is righted nobody begins, and what runs goes on; 'STOP!' takes 3 dB off it. Your co-driver has no voice, so nothing steps back for his text; a clear line, which has a caption, only waits until what he has to say has been read. A wish has `still()`, its reason, and is gone with it, and `fits(secs)`: a greeting begins only if 72 % of it are said before she has left the place. Clear ones begin 12 s apart, answers excepted; from one to the next 12 to 25 s, about half as often when she is alone, less in a trial.
**What for** (`when` in lines.js). As before, and new: `rain` it begins to pour, `night` it has just got dark, `ford` water over the hubs or just out of it, `beast` an animal within 55 m that stands in the picture, `lean` over 30 degrees and back on her wheels with somebody near, `fast` past people at more than 36 km/h, `torn` something has come off her with somebody within 45 m. `src/around.js` tells what is there. As long as there is no line for one of them nothing happens; part `why` tries each with a made-up one. Small talk goes by what is there: mud, dust, cold, waiting. **Stories** (`tale()`): a team she cannot see, with a trial behind her that it can be at, is stuck, they push, and half a minute later it is out; if its truck comes into sight before that, it says so at once.
**The cues of 1994** (`src/calls.js`) used to break off whatever was being said. Now they wait until that is over, for five seconds at most.

**Four volumes** in the pause page (`src/volume.js`, kept as `ct-vol-radio` and so on, for all chapters), under the slider that rules all of it: 0 to 1.5, 1 is as it was made. Which voice obeys which stands at the head of `src/voices.js`: engine is whatever a truck does, tyres, winch, doors and horns too; land is the rest; music is the tune of the small radio in the villages. **There is no other music in the game yet.** Whoever brings some connects it to `Sound.music` and gives `volumes.tune` a function that plays a few seconds of it. Whoever moves a slider hears it although everything stands still: a line, that tune, her engine with a foot on the pedal. With all four at 1 not one sample is another one than without them. A new voice has to go into `IS`, or it counts as land.

**Traps.** `din` must not hear the radio itself, or it would turn itself up: `heard()` waits while `front` is above 0. What a menu makes louder (`REST`) is the land, so the radio is divided by that there. A check that wants to know why something was said reads `why` in the message to the sound thread. `off()` in shouts.js counts metres from the ear, not from her.
**Open.** Only measured, nobody has heard it. The ten lines of the man from Edinburgh have no recording yet. Without recordings for `rain`, `night`, `ford`, `beast`, `lean`, `fast` and `torn` those reasons are silent. The bad signal of small talk is 12 dB louder than the one he chose by ear on 27 December, when it came from the roadside: if that is too much now, turn down `EVEN` in radio.js, the second number.

### 3.69 As sharp as the screen, and it stays that way (branch `sharp`, 28 December 2026)

The owner, on this PC, full screen at 2560 x 1440: "I noticed some really strange drops in resolution [...] In the fine setting, it was very muddy and soft. And then there's just a lot of lag". Three things came together.

**What it was.** (1) Fine never drew more than 1,200 lines, and the browser drew the canvas out to 1,440. (2) Whoever had chosen Fine himself was taken down all the same, to 600 lines, as soon as 45 pictures were slow, and it was never asked why. Ten seconds of another program on the same card, and the picture was muddy for almost four minutes (25 to 255 s in `test_grade.mjs` with the old pilot). Driven for two minutes on a PC that had other work to do, all four chapters ended at 600 lines. And it helped him less than one would think: on his card the jam before the log bridge takes 6.7 ms with 1,200 lines and 5.4 with 600, for corners and shadows cost the same; only where the land is empty does it bring much (the start of the Andes 4.8 and 2.1). (3) Some pictures of the game really let everything stand, the worst of them right after Drive in the Andes.

| What | Where | How it works now |
|---|---|---|
| **The canvas** | `resize()` in `main.js` | As many points as the screen has, counted by the browser itself where it does that (`device-pixel-content-box`). `out` in `GRADES` is where it ends: 2,160 lines on Fine, 1,440 on Medium, 1,080 on Fast. The scene (`rt`) has lines of its own: up to 1,440, 944 and 755. The pilot never touches the canvas, only `rt`: a canvas that changes its size is black until the next picture |
| **The last pass** | `finish`, `drawn` | One point of the scene for each of the screen: `finish`, as it was, but that a single point far brighter than all four beside it is held back (`hold`): a glint on wet metal, which the browser's stretching used to blur and which would now sparkle, 387 of them in one picture of the jam against 23. Not at night, in snow or while the insects of 1986 are about: those are such points by right. Fewer: `drawn`, sharp (Catmull-Rom in five looks) plus what the picture loses on the way (the difference to the half-size picture that is there for the glow), less of it where there is a hard edge. Tried on raw pictures against the same moment with twice the lines: 80 of 100 lines have 1.03 to 1.18 times the edges of the truth, all of them 1.12 to 1.20, the browser's own stretching 0.79 to 0.86. A filter that looks at all sixteen points one by one is no better and cost a small chip 12 ms at 1,080 lines |
| **The pilot** | `Pace` in `grade.js` | Looks at three quarters of a second at a time, without the slowest fifth. Late (over 19.5 ms) for two seconds and more, and it asks who it is: the card's own clock (`Clock`, a timer query for one picture in twelve), the script, or somebody else. Only a late card costs lines, 6 to 10 of 100 at a time. A grade chosen by hand keeps 85 of 100 at the least; Auto goes to 80 and then, if it is late for a quarter of a minute, to the next grade with the same number of lines. Fewer lines and no faster: they come back at once. What the card's clock promises to fit is taken back after a second and a half. Without the clock (Safari) it tries, and more and more seldom |
| **The truth** | `tells()`, under the button in the pause page | "72 frames a second at full resolution, 1,440 lines." or "38 frames a second at 1,224 of 1,440 lines. Turned down for now: the graphics card cannot keep up." The line at the bottom of the picture (`?ms`) has the card's time as well |

**What let the picture stand**, found with `tools/browser/stutter.mjs`, which drives the untouched page in real time and gives every picture over 25 ms a cause:
- **Andes, the first picture after Drive:** the falling snow (`flakes.js`) was made on the first page, where none falls, so its shader was wanted with the first picture of the storm, and the script waited for the driver: 0.8 to 1.6 s, on a full PC 11. It is made while the page loads now, and so are the insects of 1986. Then the people at the pass asked for the shader of their shadow without any lamps (`shades()` takes them from what it is given: `lit` says whose), a shader nobody ever used, and the browser stood for another one to seven seconds.
- **The look round** that paint and mud mirror: six pictures of the land with six maps of shadows, and the blurring, every 110 m and with every change of the light, all in one picture of the game. In Tanzania 23 late pictures in two minutes. Now one side with each picture, with the shadows that are there, and the blurring in three (`mirrors.js`): nine pictures, none much longer than the others.
- **The click on Drive in the Andes:** the Dutch truck was laid on her side once more, 700 steps for a rescue that chapter does not have, four fifths of that picture. There and in Australia she falls once, while the page loads, and the dents of it are put back (`fall` in `layNed()`).
- **The pilot itself:** each of its steps gave the canvas a new size, 30 to 60 ms.
- `Convoy.round()` went through every tree of the plain for each step of the way; now through those that can matter. Same decisions to the last digit.

Driven again for two minutes each, on a PC as full as before (Andes, Tanzania, Sabah): no shader after Drive, not one late picture from the look round, and never under 1,224 lines, where the version before ended at 600 in all of them.

**Numbers for a weak chip** (`WEAK=1`, Sabah near the start, its own clock, the least of sixteen pictures; two runs of the same thing differ by 2 ms):

| | online, 28.12.1 | now |
|---|---|---|
| MacBook Air, whole screen, Medium | 58.9 ms: 1,000 lines, stretched by the browser to 1,912 | 58.4 ms: 944 lines drawn out to 1,440 by the last pass (5.8 ms of it) |
| An old laptop, 1920 x 1080, Fast | 36.9 ms: 800 lines, stretched | 38.6 ms: 755 lines drawn out to 1,080 (3.9 of it) |
| The window on the game page, 1280 x 720, Medium | 41.0 ms | the same picture as before, 40.8 to 43.0 |

On the RTX 2080 Super all 1,440 lines cost about what 1,200 did (the jam: least 5.8 to 6.5 ms against 6.7), for corners and shadows are the larger part there.

**What that means when the card is shared:** whoever has chosen Fine and lets something else work on the same card gets a sharp picture and fewer of them a second. On the full PC of this day the Andes ran at 25 a second with 1,224 to 1,440 lines, and the version before at 44 with 600 (two drives at different hours, so no more than a hint). Auto goes lower. If he would rather have it the other way round, `HAND` in `grade.js` is the number.

**Mind:** whoever draws something into the scene goes by `rt.height`, never by the canvas (`high` in `frame()`). A shader that is not on the first page has to be asked for while loading: `node B/sharp.mjs 8093 shaders` finds the others. `ct-rung` is not read any more; `ct-pace` keeps the grade in which it ran well. A new grade or another `lines` changes what a weak chip has to do: measure.

**Left open:** the pictures a second of whole drives on a quiet PC, old against new: on this day six people were building at once, the processor was full, and what `stutter.mjs` found late was mostly somebody else's doing. Run it for all four chapters when nothing else runs, in this version and the one before. And whether Chrome on a Mac lends the card's clock nobody has seen yet; the pilot does without it, only more slowly.

### 3.70 Doors, and what is behind them (branch `doors`, 28 December 2026)

The owner: "you really need to investigate how these trucks look with the doors open. The crew sits in the back of a Discovery. It just looks very wrong." He was right, and it had four causes. **The seat of the Discovery** was that of the 110 pushed eight centimetres back and seven down on a floor that lay too high: its cushion began at 1.29 m behind the front axle (real: 1.18), its back stood behind the door pillar. **A door was whatever lay in a box** (`hinge()`, and the same box in `make_many.mjs`): the windscreen pillar, the edge of the roof and half the end of the dashboard swung out with it, and behind it was no frame, no sill, no lining. **Nobody had legs**, for one only ever saw them through a window. **The light inside** was baked with the doors shut, so an open truck was a black hole.

**What real ones have** was measured on photographs of a Discovery of 1994 and a One Ten of 1993, looked at only and solved for the camera (off by 3 to 7 pixels). The table stands at the head of `src/doors.js`: hip, wheel, lever, floor and head rest for both, in metres behind the front axle and over its hub.

| What | Where | How it works |
|---|---|---|
| **Whose triangle it is** | `HIS`, `HERS`, `TAIL`, `SHUT`, `LEAF`, `leaf()` in `src/kit.js` | Said where a thing is drawn: `k.leaf(HERS, (k) => ...)`. `mirror()` makes his out of hers. `SHUT` more than that is the black of the gap round a door, which is only there while it is shut. In `finish()` the triangles of a mesh are sorted by door, so each is one stretch of the list |
| **The doors of the real trucks** | `hang()`, `swing(i, u)`, `ajar()` in `src/defender.js` | Three groups on their hinges. As long as a door is shut it is drawn with the truck and costs nothing (his used to be a dozen meshes of its own all the time). The first time it opens, twins of the meshes are made that share corners and list and draw only that stretch. Dents, mud and what has fallen off are the same, for the corners are |
| **Openings and insides** | `src/doors.js` | `opening()`: jamb in her own paint, flange, rubber. `card110()`, `cardDisco()`, `cardTail()`: the lining with handle, winder or arm rest, pocket, speaker, latch. `footwell()`, `pedals()`, `hold()`: mat, sill, toe board, wheel boxes, what is stowed under the two cases. The Discovery has a dashboard, a console, seats and a beige of her own (`dashDisco()`, `consoleDisco()`) |
| **Who sits there** | `cabin()` in `src/body.js`, `sit`, `mat`, `latch`, `stick`, `bar` in `src/vehicle.js` | Hips on the cushion, boots on the floor (`mat`, over the front hub), the driver's at the pedals and his knees below the wheel. `ride()`, `passenger()` and `drives()` in `crew.js` take their heights from the same numbers, and so does the eye of the driver (`viewOf`). His outer hand pulls the door shut. One sees who drives from any distance outside; before, he vanished at 2.8 m |
| **The convoy** | `tools/make_many.mjs`, `PART.gapR` to `gapT` in `src/many.js` | Baked from the same doors. The rim of a door may hardly move, or it ends in splinters against the sky; what is inside weighs more in the two steps one sees from near by. The light inside is measured with the doors open, and the shader takes half of it back while they are shut. What boots have carried in lies on mats and sills. In the Andes the snow on a door goes with it, and what hangs over its edge is gone while it stands open (`leafAt()`) |
| **People at trucks** | `leaves()`, `leans()`, `swept()`, `DOORWAY`, `BY`, `WINDOW` in `src/crews.js` | An open door is a thin obstacle one walks round, and where there is no room it is pushed to. Whoever leans on a window has it wound down first (`F.want` 8 and 16, `FLAG.winR`, `FLAG.winL`: the pane is not drawn). A new job, `door`: whoever wants in where a door stands open stands in the doorway. No door opens while somebody is where it swings. One gets in behind the leaf, not through it |

**What it costs.** Triangles of the real trucks: Discovery 325,000 (301,000 before), One Ten 369,000 (351,000), Ninety of 1986 280,000 (262,000). A truck of the convoy 31,500 at the finest step instead of 29,000, the other four steps as before; the four files 11.6 MB instead of 11.0, packed 50 kB a year more. The whole picture at the start of Sabah takes 134 drawing calls in a Discovery (139 before), 137 in a One Ten (146) and in a Ninety (147), with one to three in a hundred more triangles; his door open costs some 15 calls, all three some 45. To build a truck while the page loads takes a sixth longer.

**Traps.** Whatever is drawn inside `leaf()` swings, whatever is not stays: a new part on a door has to say so. Nothing of `dash`, `steel` or another stiff material (`STIFF` in defender.js) belongs on a door, it would come through as soon as that is dented. `grow()` ties a knot in a corner that is rounder than the step is wide, and the hole of a sheet is lost: `shrink()` in doors.js unties it. Seat, floor and wheel are numbers in `vehicle.js`; whoever changes them runs `tools/test_doors.mjs`, which says when a knee goes through the wheel or a boot through the floor, and bakes again. `make_many.mjs` writes with a cache only if `CACHE=<folder>` is set, and that cache does not notice a changed body. A `//` in the text of a shader swallows the bracket behind it: the whole convoy was gone for half an hour, the people sat in the air, and only the log said so (`doors.mjs` and `many.mjs` read it).

**Open.** The rear side doors do not open, nobody gets out there. Whoever plays gets out through a door one only hears. The people in the seats are simple ones with a hat, no faces; one sees that from two metres. The insides of 1986 and 1991 are those of 1993 and 1994 (ASSUMED), there is no photograph of them. His head rest in the convoy is a dozen triangles.

### 3.71 Every chapter loads with its own map (branch `loadmaps`, 28 December 2026)

"So I noticed that the map style screen was not consistent. Like in the Andes, for example, all you get is the loading bar." Tanzania and the log yard had a drawn map on the loading page because their maps are drawn from a plan, and a plan is there at once. Those of Sabah, the Andes and Australia are drawn from the finished land, and that is only there when the loading is over. The practice drive had none at all. Now all six ways into the game have the same page: the title where it stood, what it says, what is being done just now, and under that a sheet of paper with the map of the chapter, a red dot that drives its road as the loading goes on, the road yellow behind it, and the first keys in a row along the lower edge.

| Where | What |
|---|---|
| `tools/make_sheets.mjs` | Lays the land of a chapter as the game does, looks at it from above and writes what follows. What lies where comes from the game's own lists (roads, trials, rails, trees, termites); by hand are only the places of the names, each so far from the number of its trial, and the coast of 1994 |
| `src/sheets/<chapter>.js` | The lines: the road in pieces with the share of the way each of them has, numbers, names, rivers, rails. 2 to 10 kB. For Tanzania only the numbers, for the rest of its map is drawn from the plan as before (`chart91.js`) |
| `assets/maps/<chapter>.jpg` | The ground under them, 1,900 points wide, 87 to 125 kB: the relief of the pause page (`tint()` in `chart94.js` and `chart86.js`, the same colours for both), in Sabah light and shade over the real heights and a line for every five metres |
| `src/sheet.js` | Draws it. The first script of the page |
| `src/map.js` | The dot, the yellow line, the bar and the steps, as before |

- **How the long ones fit.** 1994 and 1986 are 1,750 m long and 152 wide, so each lies on its sheet in two pieces: the letters are as large as on the map of Tanzania, the road and its numbers a little finer (`broad` in the modules is for those that have room). The Andes are folded: up to the pass and down the zigzag above, then through the margin into the lower piece, which lies the other way round (its light as well, or its hills would look like holes), so the dot never leaps and the day ends at the bottom right, in the Pacific. In Australia one reads on in the next line, as in the pause page.
- **What is not on it:** the Dutch truck of Sabah, which nobody has planned (the small map does the same), and the photographer of Tanzania, who goes where the animals are.
- **Everything has to be there before the game begins.** While a chapter loads, the script is busy for seconds at a time (six are nothing unusual, and on a PC with other work fifteen were seen in Sabah), and nothing new is painted then. The first version had fetched its map after one second and showed an empty sheet until the eighth. So `sheet.js` needs no other file, `index.html` asks for it, its lines and its picture before the two hundred others, and nothing of the map fades in: a fade can stop half way. The dot is an animation of the browser's own, like the bar: it goes on while the script is busy (in a film of the Andes 234 of 334 pictures were drawn while the script was at work, and in 158 of them the dot had moved). Such an animation begins with the next picture, and that may come seconds later: `startTime` ties both to the clock (with `fill: 'both'`, or the dot sits in the corner for one picture whenever that carries an older time than the start). The yellow line is not one, it catches up as soon as there is time.
- **The bar** still lies there, under the map. Whoever never gets the map sees the bar in an empty frame. Where the bar is, the dot is, and both come from `SHARES` and from what the last loading took here.
- **Nothing moves:** three lines are kept free for what the page says, the map has its place and its size before it is there, and the line for a first start (`firstgo`) comes up beside what is being done and no longer below it. In a low window the sheet gets narrower until all of it can be seen.
- **Found on the way:** the one-file version had not started for a while, because `pack.py` did not see an import that takes nothing out of a file (`import './porter.js'` in `banks.js`). It does now, and the maps are in the file as well (tried with `one.mjs` in the Andes).

**After every change of a road, a trial or the ground:** `node tools/make_sheets.mjs check` says which map is not that of the land any more (it asks the game itself where the middle of its road is, compares numbers and names, and the colours at three thousand places, one for every hundred square metres, with those in `tools/sheets.json`), and `node tools/make_sheets.mjs <chapter>` makes it anew, in half a minute, with a hidden browser for the pictures. Look at the page afterwards: a trial that has moved takes its name along, but that may now lie on another one (`B/loading.mjs place` sees that too).

**Checks:** `tools/make_sheets.mjs check`; `B/loading.mjs`, parts `place`, `dot`, `late`, `without` (`SHOTS=1`: pictures of all six at three moments in three sizes); `B/pages.mjs load` with the real thing.

### 3.72 The eye, the edge and the ledge: the way up of 1994 once more (branch `andes-fix`, 28 December 2026)

"The camera is behaving super weirdly in the Andes level. And I think that the gap in the broken edge is a little bit too wide. It should be a bit more challenging. When the Dutch team goes over the lip on the 2 red lamps section, or I guess on the long one, I don't know. They're just hanging on to the edge of the mountain impossibly."

**The eye.** It was measured picture by picture, from the first [W] to the pass, beside the trail of Sabah, where nobody had complained. There the eye is never more than 3 degrees round to the side of her. Up here five wishes (`S.wish`, 3.41) pulled at it, one after the other: 36 degrees for the shove at the start (up on the slope, half a metre over it, with banner poles before the lens), back at the bang while one had to steer, out again at "STOP!" while one had to brake, a wobble while your co-driver ran, then 72 degrees, 21 m off and 14 m up for the rescue, and back at 44 degrees a second.

| | Sabah | Andes before | now |
|---|---|---|---|
| Beside her while she rolls, at most | 2.9 degrees | 73 | 8 |
| Beside her at the rescue, while she stands | | 73 | 31 |
| Over the ground, at least | 3.6 m | 0.5 | 3.5 |
| Turns against her own turning, at most | 12 degrees/s | 44 | 21 |
| Moves against her, at most | 2 m/s | 27 | 9 |

- The rule is now: **behind her as long as she rolls**. What she has to see ahead, the tail she shoves, the two lamps, the broken edge, she sees because the eye goes up a little (`sees()` in ned94.js, `OVER` in climb.js).
- One view of the story is left, `view()` in chain94.js: from the moment she stands until the Dutch are up. She, the strap to the French behind her, your co-driver at the rim and the tail of the Dutch are all in it, it does not move meanwhile, and whoever drives off has the eye behind her again after a second and a half.
- `alone: true` in a wish says that it is a picture of its own: whoever of the crew works out there does not turn the eye to himself, and it does not look behind her when she pulls backwards.
- The banner at metre 34 hangs from 4.0 to 5.5 m over the road. An eye that goes up flies through the cloth, so it has to duck there. Whoever raises the eye somewhere looks for what hangs over the road.
- A truck at her tail is no trunk any more. Every parked or queueing truck is three round posts in `world.near2`, and the eye came down to five metres behind her, at 16 m/s, as soon as one of them stood where it wanted to be: right after the rescue, for one, where the French are at her tail. Now it goes up until it looks over the load on his roof, 3.5 m over the ground (`load` in eye.js); trees are what they were.

**The broken edge** left 3.55 m of road, for nine metres. Whoever came down the middle at 25 km/h was past it before he noticed anything (20 of 20). Now it leaves 2.75 m, for twelve; the Discovery is 1.94 m wide, the other two 1.84. Beyond it there is no wall but a shoulder that has crumbled (`slid()` in andes.js): a wheel over it leans her by 12 degrees and pulls her on out, and 1.3 m further on it is over. A hand nobody sees (`crumbles()` in tug.js) holds whoever does something, that is takes his foot off, brakes, or steers to the slope, and even lifts him out of it; under whoever keeps his foot down and does nothing the ground gives way. Without it it was the wrong way round: whoever slept at 25 km/h got across, and whoever took fright and braked lay on his side. A first try with a step of 28 cm and a ledge behind it was no good: she hung on it with one wheel spinning, and whoever crept was worse off than whoever raced.

Twenty drives each with the One Ten, the Ninety and the Discovery, sixty for each kind of driver (`node tools/test_edge.mjs`):

| Driver | Past it | A wheel over | Leans |
|---|---|---|---|
| keeps right, 8 km/h | 60 of 60 | none | 4 degrees |
| down the middle at 11 to 13, steers to the slope when a wheel goes over | 60 of 60 | all, for 9 s | 12 |
| down the middle at 25, frightened late | 59 of 60 | all, for 6 s | 24 |
| the same, and does nothing | 13 of 60 | all | the others go down the mountain |

The Dutch and the convoy drive past it a metre right of the middle (`keeps()` in andes.js, for ned94.js and caravan.js). And while she hangs there nobody squeezes past her on the side of the slope, for that side is her way out (`skirts()` in caravan.js; `test_caravan.mjs andes edge`): they wait some thirty metres behind her and follow when she is through. The stakes stand a hand beyond the edge: whoever keeps right never touches them, and whoever does not hears each of them go. Stones lie only at the foot of the cut now, where no careful wheel rolls.

**The Dutch** stood on bare scree at 31 degrees, all four wheels on it, and a bush of white balls did not even touch their bumper; and they swung to and fro there. Now there is a place that holds a truck (`ledge()` and `LEDGE` in andes.js): a lip of three metres, a hollow full of snow that leans by 13 degrees, and at its outer edge a bank with five stones in it. They go over the lip, cut two ruts through the snow (`ploughs()`, chain94.js), and come to lie 25 cm deep in it with their nose against bank, stones and bush (`sinks()`); behind that the mountain goes on down. From her seat one sees their tail and both lamps over the rim. On the way up they are dragged through their own ruts and over the lip, tail first. The snow of the hollow holds harder than the scree did (`DEEP`), so the rescue takes as many notes as before: 7 in time, 14 without a hand on the key. The bush is a broom of twigs now.

**Traps.** `where.js` throws dice for its blocks by their number in the row: the five stones of the ledge come last, or every block on the mountain would lie somewhere else (checked: all 401 are where they were). Snow on the ledge made your co-driver speak of soft tyres right before "STOP!" (`S.said.add('ahead')` holds his tongue as far as the pass). The headlamps of those behind her threw the colour of red clay on the snow (`uGround` in many.js): climb.js sets it, for up here it is white.

**Checks:** `node tools/test_up94.mjs [kinds]` (the whole way up without a browser, 45 s: where the eye is, and how the Dutch lie), `node tools/test_edge.mjs [kinds] [runs]`, in the suite `node-up94-*` and `node-edge-*`. `OUT=<file>` writes the way of the eye down, for whoever wants to draw it.

**Found on the way:** at the mouth of the cleft a brown plank lay across the road, a metre up, and she drove through it: the end of the trough of rock under the brook (`under()` in gorge.js). It runs out under the ground now.

**Known:** the hairpin itself is as it was: for some four seconds the road fifteen metres on is out of the picture there, for it lies behind her shoulder.

### 3.73 Two feet that stand somewhere (`gait`, 28 December 2026)

"The people on foot seem to run very strangely." They did. A run was a row of splits: the shader swung two stiff legs like a pair of scissors and let the whole body drop by as much as the legs were apart, 28 cm at each step of a jog and 43 when they ran for their lives. It rose where a runner is lowest, over the foot. The boot turned with the leg, so its tip went up to 14 cm into the ground, and because the legs swung evenly while the ground went by evenly, every foot slid by 34 to 56 cm a step. Somebody who faced the other way glided backwards while he turned, stopped from a walk in one picture, and sprinted at 5 m/s to make half a metre of room for a truck that crept.

| What | Where | How it works |
|---|---|---|
| **The gait** | `src/gait.js`, one `Gait` for each of them (`f.gait`) | Two feet with a place in the world. While a foot carries him it stays there and he goes over it: heel, sole, ball, toes. Then it swings to where he will be when it comes down. Thigh and knee follow from hip and ankle, the height of the hips from the pace (walking he is highest over the foot, running lowest), and they come down further if a leg does not reach. `beat()` and `carry()` are the only two tables: steps a second, and for which share of a stride a foot is down, by pace. Where the numbers of real people come from stands in the head of the file |
| Braking and bolting | `REACH`, `q[FAR]` in `step()` | A leg that is left so far behind that the hips would have to come down by more than 7 cm for it leaves the ground, wherever it is in the stride. On the level nothing comes near that (1.5 cm at most), so it only happens when he brakes, bolts, is pushed or goes up something steep |
| Walk and run | `r` in `step()` | Between 1.95 and 2.45 m/s (for 1.75 m of height) one turns into the other within a fifth of a second: nothing is switched, every number goes from one to the other |
| Standing | `stands()`, `off()` | The feet of a posture are places too (`stand()` works them out from `l` in postures.js). A foot that is more than 5.5 cm or 23 degrees from its place takes one step there, never both at once. So they step round when they turn, and boots stand on the slope that is there. Whoever sits, kneels or pushes still gets his legs from the posture (`hard` in `shape()`, `mix()`) |
| Mud | `lands()`, `mud()` in crews.js | A boot sinks in by half the depth of the mud, 10 cm at most, and is lifted higher; the arms go out a little, and the pace goes down (`toll()`, also uphill and downhill). Now and then a step is a stumble (`trip`): one in forty for whoever jogs through a little of it, one in seven for whoever runs for his life where it is deepest, and more often over an edge of more than 24 cm: he pitches forward, the arms fly out, and he loses pace for a moment |
| **How they get going** | `move()` in crews.js | `f.vx`, `f.vz`: they have weight. 3 m/s2 to get going (4.5 back to the truck, 11 for one's life), 5 to stop. Whoever faces the other way turns first, `d < 0.6` is a step aside without turning. Slower round corners. Up to 2 m nobody runs (`1.45 + 0.55 * (d - 2)`), back to the truck it is 3.4 to 4.1 m/s, a fifth less in the Andes |
| Out of the way | `escape()`, `risk()` | The way is chosen as before, at 5 m/s. Then he looks whether a walk or a jog would do as well (`this.room`), and only before somebody slower than 4.6 m/s. And nobody runs along the lane before a truck if he can step out of it: with her creeping through the lanes of Sabah at 14 km/h, 5 % of those within forty metres run where it was 16, and the longest chase is 17 m instead of 32 |
| The villagers | `move()` in road/folk.js | The same legs, for the pass, the camps and the towns of 1986 as well. What they do is as before, but they turn before they go. Whoever carries a load on the head goes smoothly (`level`) |
| The co-driver | `go()`, `stride()`, `posture()` in crew.js | He had feet that stand still already. He walked with his knees bent by 20 degrees all the time, now by 10; his heel comes up behind when he runs. And at work he took 3.6 steps a second where a man takes 2.9: a job is played 1.2 times as fast as it is planned (`PACE`), so its steps are now planned as long as they are at that pace (`hurry`) |
| The shader | `MOVE` in road/bodies.js | The sines of the stride are gone from it for people (animals have theirs), but it is a good tenth longer than it was; what that costs the graphics card has not been measured. New: a boot rolls by itself and bends at the ball, a leg can be spread and its boot turned (two angles in one number, `two()`), shoulders turn against the hips, and the palm of an empty hand turns to the thigh |

**Measured** (a man of 1.89 m, on the body as the shader draws it; before, then now):

| | slides while it carries | steps a second | body up and down | knee of the swinging leg | nobody on the ground |
|---|---|---|---|---|---|
| walk, 1.3 m/s | 42 cm a step, 3 | 1.5, 1.8 | 9.6 cm, 4.4 | 33 degrees, 63 | 0, 0 |
| brisk, 2.0 | 56, 5 | 1.8, 2.2 | 16, 6.6 | 43, 63 | 0, 0 |
| jog, 2.8 | 50, 1 | 2.0, 2.5 | 28, 8.6 | 69, 96 | 15 % at the wrong moment, 17 |
| run, 4.5 | 43, 2 | 2.9, 2.8 | 43, 7.9 | 105, 115 | 44 % at the wrong moment, 36 |

**What it costs.** Less than before, though the legs are new. Both versions in one program beside the same trucks, one straight after the other, on a full computer, the middle of all pictures at 60 a second: Sabah 0.26 ms before and 0.17 now, Tanzania 0.37 and 0.32, the Andes 0.21 and 0.14, Australia 0.22 and 0.19; Sabah at 143 a second 0.32 and 0.21; the 86 villagers and animals of the savannah 0.19 and 0.15 while she drives by. One step of a gait is some 1.5 microseconds. Two things pay for it. **Every field that anybody ever sets on one of them stands in the first row in the constructor of `Crews`**, those of men.js as well: six of them used to come along the way, so that the seventy had ten to fourteen different layouts and the engine took the slow road for every single number; a field that is added later makes all of them slower by a third and more, so put it there (the villagers have theirs in the constructor of `Folk`, most of them as `undefined`). And what nobody sees is not worked out (`f.none`, `legless()`): whoever is behind the camera (`f.unseen`), out of sight or not drawn has no legs, and behind the camera they move in every third picture only; at more than 80 pictures a second whoever is further off than 24 m is worked out every second one, and the legs less often from 30 and from 45 m on. But within 120 m whoever is near a truck that rolls is worked out in every picture. No new drawing call, no more triangles, the texture is as wide as it was.

**To mind.** Averages do not see what is wrong for a third of a second: all numbers above were good, and still somebody did the splits every four seconds, his feet up to two metres apart, whenever he braked, bolted or came into the picture on his way. One picture of the real game showed it. The day in `tools/test_crews.mjs` looks for that now, in every picture, at everybody, and makes them go out of sight and come back. Two more mistakes that were made here, so that nobody makes them again. `f.back` means that he carries the can home; when it was taken for "behind the camera" as well, whoever went home got a can from nowhere: look for a name before you use it (the day in `tools/test_crews.mjs` watches the can now). And one number that is none freezes a man for good, as every later one comes out of it: a foot that nobody had given a time to land (`LONG`) did that to whoever stopped in the middle of his first step (`feet` in `tools/test_gait.mjs`). When you measure, measure both versions in one program and take the middle: processor time of a whole process has the compiler and the rubbish collector in it, and frozen people cost nothing. `f.px`, `f.pz` is how he really moved, pushes of trucks and walls included, and the feet go by that; `f.vx`, `f.vz` is what he wants to do. When somebody comes into the picture, `place()` puts him in the middle of a step. A posture that is new needs its `l` only for where the boots are; if a foot of it is in the air, look at `kneels()`. While he runs for his life he may change direction at once (20 rad/s): with inertia there, trucks had to push them out of the way eight times as often. `node tools/test_gait.mjs` measures all of this without a browser, `node tools/strip.mjs <folder>` draws it: both run the very text of the shader in Node.
**Open.** Whoever pushes a truck still treads by the numbers of his posture, and his boots slip. A step aside of a metre at once spreads the legs by up to 29 degrees; beyond that the foot comes along. The fingers never close: they run with open hands.

### 3.74 What four testers and four readers found in the joined version (28 December 2026)

Four people who had built none of it played the joined version against the owner's words, four others read its code; 45 points in all. What was mended, by what one would notice:

- **The automatic never left first gear**, in any chapter. The handle of a door was called `pull` in `src/vehicle.js` and overwrote the pull of the engine of the same name. It is `latch` now, the lint finds a name that is there twice in one object, and `test_physics` asks `push()` of every vehicle.
- **Radio:** praises only from 85 points on and right after the slip, never into a black screen; knows on the plain of Tanzania that she is in a trial; speaks of the night when the stars come out and not when the lamps go on, and of the evening camp only there and then; after she has lain on her side nobody says that she nearly went over; up to ten decibels louder in a storm; no syllable lost when the camera leaves the cab.
- **Doors:** an open door of the convoy stays a door from afar (its outer sheet has a back from the third step on), snow on it ends at its edge, one that would swing into a bank stays shut (`bank()` in `crews.js`), his own falls shut when he gets out.
- **People:** your co-driver keeps his pace beside the rolling truck and over the split rock, nobody floats up to a roof, whoever runs has his hands as runners have, on foot he takes three steps a second and not five and a half, whoever stands in a doorway finds his way round the truck.
- **The Andes:** the hand that holds her at the broken edge (`brink`, `crumbles`) stays when the driver gets out, and backing out of it no longer throws her down; the eye looks behind her in the last hairpin; the ruts of the Dutch follow the road; the crumbled stones are there; the card for [Q] comes also to whoever is quick; snow over rock is snow; the photographer has nobody's door before his lens; the last page names the coldest number that was shown.
- **The picture:** Auto no longer jumps to and fro when the script is late and not the card; on a screen of 50 pictures a second, or in a browser that draws 30, lines that were taken away come back (`even`, `free` in `judge()`); no dark picture while the window changes its size; a failed start no longer adds that the engine is cold.

Refuted: a card that just misses 60 a second does not stay at 30.
### 3.78 The owner's notes: the folder, the server and the tool (`pinbox`, 28 December 2026)

He presses [`] in the game, clicks on what is wrong and writes a word to it. This is what becomes of it on the PC, so that nobody has to ask him where something was.

- **The folder** `../pins` lies beside the working copies and outside of Git: all copies share it, and `INDEX.md` in it is made anew with every change. One folder a pin (`0017/`): `pin.json`, `shot.jpg` (as he had it), `marked.jpg` (with the display and the pin), `seen.jpg` (the moment he pressed the key), `strip.jpg` (the eight seconds before). `tools/pinbox.py` looks after it, and nothing else writes a `pin.json`.
- **Never a number twice, never a note lost.** The folder is the number: only one can make `0017`, however many servers there are. Everything else goes one at a time, by a lock of the system that goes with whoever dies holding it. The pictures come first and `pin.json` last, in one piece: a folder without it is no pin yet. No pin is refused for its pictures (`pictures` in it says which are there); a note that is changed keeps the old one (`was`); and the same pin sent again, because the first answer got lost, keeps its number (`key`). Only a full disk is different: then nothing of it is kept, not even the note, and the page gets a 500, because it forgets its own pictures as soon as it is told that the pin is there.
- **The server**: what `GET` and `POST /pins` take and give stands at the top of `tools/serve.py`. Only pages of its own address get anything (`Origin`, `Host` and `Sec-Fetch-Site`, and only as JSON), 60 MB at most, and no name of a file ever comes from the page: there is a list of seven, and all the rest is a 404. The game's own files are served to the last byte as before.
- **No check writes among his notes.** A hidden browser is refused unless the server was started with `PINS=<folder>`. Whoever sends something in another way has to think of that himself.
- **Which version he saw** (`build`) is asked of Git when the page is loaded, not when the pin is dropped: by then somebody may have gone on building in that copy. Git is asked without its lock, or a commit beside it would fail, and without a window, which would throw him out of the full screen. Each kind of browser has a version of its own (`User-Agent`), so a hidden one on his server does not change what his pins say; and only a page that is loaded as a page is looked at (`Sec-Fetch-Dest`), because any site in any tab can ask for ours a thousand times as a picture, and a thousand Gits would stop the PC.
- **The tool**, `node tools/pins.mjs`: the open ones; `17` for everything about one of them, with the twenty seconds before it as a table; `mended 17 "what was done"`, which he reads in the game; `open`, `closed`; `take <file>` for what somebody has saved on the page at itch.io, where there is no server.
- **`again 17`** opens the chapter in a hidden browser, puts her, the convoy, the hour, the weather and the eye where they were and takes the same picture: `again-<commit>.jpg`, and `pair.jpg` with before and after side by side and the place of the pin 1:1 below them. Several numbers in one go cost one browser. A port behind them takes the version served there. Tried with pins made by hand in all four chapters, in the log yard, in the practice drive and on the first page, and with real ones out of the game, from the cab, on foot, on a finish page and far along each chapter: 0.4 to 5 of 255 apart on the whole, 11 in the Pacific, where the waves are at another moment. What it needs of `pin.json` stands at the top of the file: whoever gives a field of `src/pins/what.js` another name has to change it there too. It cannot bring back what she had dug and knocked over by then, dents, where on her the mud lies (a number given in one go is spread evenly), where each man of the crews was standing and what they had unpacked, the lamps of the Dutch truck, where the wipers were, and spray, drops, waves and gusts: look at the place of the pin, not at the number behind the picture. It takes some 20 s for each pin, and waits for a browser like every other check.
- **The number does not see everything.** On the finish page of Sabah the whole camp was missing, fire, lamps and people, and the tool said 3.9 of 255. The camp of 1993 and the coast of 1994 are made a piece with each picture while she comes nearer, and `again` sets her down there at once. Now it waits for both (`look()` in `tools/pins.mjs`). Whoever builds another place that arrives like that has to add it there. The tool now also says where the two pictures differ most: the missing camp was a 47 there, on an ordinary pin it is 3 to 16, and spray, waves or tracks in the snow make 20 to 70. `node tools/test_pins.mjs again` stands at that camp too, in the log yard, in the practice drive and on the first page (four to seven minutes).
- In Sabah the light belongs to the place but only eases into it, so at speed it is some metres behind her. `again` looks for the place further back that has the hour the pin shows.

### 3.78b The owner's notes in the game itself (`pins`, 28 December 2026)

"Would love a debug mode I can activate in game with ` the big feature would be if I could use my mouse to drop pins in problem spots, write notes for those pins, take screenshots." So [`] stops the time wherever he is, a click drops a pin on whatever is there, a box opens with the cursor in it, [Enter] keeps it, [`] goes back. What becomes of it on the PC stands above.

| What | Where | How it works |
|---|---|---|
| **Who has it** | the first lines of `src/main.js` | On localhost always. Elsewhere a tap does nothing; whoever holds the key for two seconds has it in that browser until he holds it again. Nobody else loads a line of it: `import('./pins.js')`, and it is not in the list of files in `index.html` |
| **Standing still** | `pins.on` in `loop()` and `frame()`, `Hold` in `src/pins.js` | The loop returns, `frame(0)` only draws: no step, no camera, no display, no sound. The game's timers (the black screen of a cut, the photograph in the corner) go through a `setTimeout` of ours and wait with the time they had left, fades and other movements of the page are paused. So the picture is the same to the pixel, and nothing of the display changes while he writes about it |
| **Keys and mouse** | `hear()` | The first listener of all, so it has to stay above every other one in `main.js`: what it takes, the game never hears. Afterwards the keys he has let go of meanwhile are let go of. [W] that was still down when he pressed [`] does not fly |
| **The place** | `probe()`, `owner()` in `src/pins/pictures.js` | The scene is drawn once more for five by five points round the mouse, and the depth of that picture says where it is: ground and plants get their shape on the graphics card, a ray would miss them. Which mesh it is: half of all are left out, and if the depth changes it was among those, some ten times. All of it between the click and the first letter |
| **The name** | `src/pins/what.js` | From the mesh, and from what is next to that place: part of a truck by her own axes (`part()`, and `inside()` from her seat), what stands close beside the mouse (`beside()`), who somebody is and what he does, animal, pole, tree, ground by the name its dust has, water by its level. Also all numbers of the moment: `moment()`. Whatever is new in the game and has a list of its own needs a line there, or it is "something 1.2 m over the road" |
| **The seconds before** | `after()` | Four small pictures a second go into one sheet on the graphics card, by a last pass of their own; nobody waits for them, and they are only read when the notes are opened. Ten times a second the numbers of the moment, the last two hundred. Measured in Australia at 2560 x 1440: 0.065 ms of script and 0.003 ms on the card for one small picture, 0.008 ms for everything else in an ordinary picture, and the picture of the game itself takes the card 5.8 ms |
| **The display in the picture** | `display()` | A copy of the page's elements in an SVG with the styles of the page, which Chrome draws like the page itself. Safari may refuse: then the pin goes without that picture |
| **Never lost** | `src/pins/box.js` | In the browser (IndexedDB) from the click on, every letter as it is typed, with the server on [Enter]; if that is gone, it is tried again every five seconds, but not while she drives. A page that dies while he writes sends what was there the next time. Thrown away with words in it is kept as `dropped` |

**To mind.** What is new in `frame()` and moves the camera, the display or the sound belongs behind `!notes`, or it goes on while he writes. Whoever listens on `window` in the capture phase has to do it below the first lines of `main.js`. A material that throws a shadow or takes room of its own is found by the depth, one with `depthWrite: false` is not (dust, glass, water): water is found by its level, and behind a window it is the seat. `document.getElementById('hud')` lets clicks through, so `display()` in `what.js` makes it solid for one question. For checks: `G.pins`, and a hidden browser may only write where the server was started with `PINS=<folder>`.
**Drive there** sets her down standing and on her wheels, whatever she did then, with hour, weather, tyres and view of the pin. Tried over half a mile and more in all four chapters and the log yard, from the drive and from the first page: within three centimetres. In Sabah another stage begins as a practice run, and the day that was kept is still offered on the first page.
**What the first found who used them** (evening of 28 December): somebody who had not built them, with eighty-five pins in all four chapters and the log yard at 2560 x 1440, by keys and mouse as he will do it: at 40 km/h, in the cab, on foot, while the Dutch are pulled back on to their wheels, in the black screen of the crew, on the pause page, at night, in the storm of 1994, with the winch running, twenty in a row, one of 700 letters, a word begun and left, the key pressed twice and ten times quickly, a smaller window, the server gone and the tab shut in the middle of a word. No note got lost, and `seen.jpg` was the screen in all thirteen places where the two were compared point by point. What was wrong, and what one has to mind because of it:

- **Your co-driver and the Dutch could not be pointed at.** `shows()` in `figure.js` asks whether somebody is in the picture, and asked as if the eye looked through the middle of it. The window of five points under the mouse does not. Whatever decides by the camera whether it is drawn has to look at 8 and 9 of the projection as well.
- **Who aims at something thin or far away hits what is behind it.** A click between two giraffes some sixty metres off was "Leaves", those of a tree half a kilometre behind them, and the cable is two points wide. So `beside()` in `what.js` looks who and what stands within twenty points of the mouse and nearer than what was hit: it is the first line of what is near, and within nine points it stands in the name: "The ground, right beside the winch cable".
- **A truck a hundred metres off could be a wheel under the mouse**: the test for a wheel in `part()` looked how far forward and how high, and not how far to the side.
- **From her own seat** everything was a windscreen, a bonnet or a door. `inside()` has the names for whoever sits in her: dials, mirror, dashboard, the arms at her wheel. Banner, raft, cable, sand ladders and what has come off a truck have names now too, and ground under fresh snow says so.
- **The seconds before a note count the time she drove** (`played`), not that of the wall clock. After a note of two minutes the strip of the next one said "160 s before" under pictures of ten seconds ago.
- **Plants are drawn smeared along the way the eye has just moved.** As soon as the free eye stands still it is drawn once more (`rest`), or grass and leaves stayed smeared, on the screen and in the picture that is kept.
- **Marks.** A pin on a text of the display shows only where that text is; the tip of a mark lets a click through, so that a second pin fits on the same place. If the window changes, the display is copied anew (`over()`).
- **Somewhere else** a page that hangs for a moment, or a window that is left with the key held down, no longer counts as two seconds. The check now asks the browser what it loads: the list `performance.getEntriesByType` ends at 250 entries, and the game has more than that.
- **What it costs while it is shut**, in turns of 120 pictures with and without it, in one browser (Australia, 2560 x 1440, six thousand pictures): 10.2 ms of script a picture with it and 10.4 without, so nothing one could tell from chance. Its own share is 0.012 ms.

**Open.** "Drive there" on the beach of 1994, behind the leap, has not been tried. A hidden browser cannot take the mouse either (pointer lock): that he has it back after the notes was only read in the code. In a real full screen the notes ask the browser for [Esc] (`keyboard.lock`), which a hidden browser cannot show; without it [Esc] would leave the full screen, and [`] does the same as ever. Safari has not been looked at: if it does not draw the display, `marked.jpg` has only the pin in it.
### 3.79 From a change to playing in minutes (branch `fewer`, 28 December 2026)

The owner: "these checks take a ton of time before I can test and iterate. I wait hours for the testers to come back." 523 checks, 8.5 hours of work, an hour and a half with six at once, and all of them ran whatever had been changed. Now there are three steps, and he can play after the first.

| Step | How | What it takes |
|---|---|---|
| **1. Can it be played?** | `node tools/quick.mjs <port>`: lint, and beside it one hidden browser with three windows. In every chapter, the log yard and the practice drive somebody presses the button, drives a minute of the game along the way with the keys, gets out, walks, gets in, pauses, looks through all four eyes, is listened to for one step of the sound thread, is set back with [R], goes back to the first page and on with the day that waits there, and goes off once more in another vehicle: with every commit it is the next one's turn (`tools/browser/tour.mjs`) | 72 s when the computer has room, 90 to 157 s with everybody else at work on it, and the waiting for a free browser on top. Three windows side by side load the six places in 34 s, two in 41, one after the other in 67; the browser itself is there after one second |
| **2. What did the change touch?** | The same command goes on by itself, while somebody may be playing already, and runs the checks that say most about what is another one since the last time all was good, or since the commit given behind the port | some five minutes |
| **3. Everything** | `node tools/suite.mjs <port> 3`, once before something goes online, or at night | as before |

**Who runs what** stands in `tools/touch.json` (`tools/touch.mjs`): for every check the functions it really runs, by name, with a short number made of their text. V8 counts them while the checks run: in the page, in the threads that lay the land, paint and play the sound, and in Node. It is made by the way, with `TOUCH=1` before the full run, and costs nothing in Node and about a fifth more time in the page (both measured once, on a full computer). Checks that did not run keep what is known of them, so parts of it can be made anew at any time.

**What has changed** is worked out from the text without its comments: the innermost function that is another one now; whoever uses a constant from the top of a file, also in other files; and of a table such as `SPEC` only those that read the entry that has changed. That is how a new `pull` in `src/vehicle.js` leads to `Truck.push()`, although nobody had touched it. A changed check runs itself, a changed asset those that load it.

**The choice.** Every changed function by three checks, by five if little has changed, and those first that few checks run. Of all that run it those come first that also run what it calls and most of the file it is in, and little else: whoever runs six hundred functions and this one is about it, whoever runs six thousand only comes by. The less there is to look at, the less it matters how long one takes. The same check with another truck counts for a third. At most twenty-five, and no more than five and a half minutes with as many at once as `sabah-slots/most` allows. What it cannot say it names: functions nobody runs, what there was no time for, and the checks that live by the clock on the wall.

**What counts as good.** Only a run in which nothing was left out: all six places, and then all chosen checks, beginning at the last good run and not at some commit after it. The state at its beginning is kept in `tools/browser/out/passed`, and the next run compares with that. `PLACES=` and `RUNG=` are for looking at one thing; they say so and move nothing. The command ends with 0 when it is good, with 1 when the game is not to be played or somebody has mistyped a commit, a place or the name of a check, and with 2 when there is something to look at, which is also the case when nobody runs what has changed. Whoever leads the page into a loop without an end hears after 100 s in which function and line it goes round; a shader that is wrong is named with its line. In the list (`tools/suite.mjs`) a check that does not say `ok` a single time is BAD: until then a part that did not exist was good, and so was `suite.mjs 8093 walk` without the number, which ran nothing at all. `climbs`, `day`, `pad` and `panels` only printed numbers and could not fail; now they say themselves whether they are content.

**Does it find anything?** Eight of the latest mends were undone in a copy, one at a time. Four are found: the handle of the door that had the name of the engine's pull, so that she never left the first gear (step 1, in all six places); walkers who lose their numbers (step 1, in two chapters, and step 2); people who do the splits, and the can out of nowhere (both step 2, by `node-crews-gulf`, in less than a minute). Four are not, by neither step: the hard edge of light the convoy's lamps lay on a road along a mountain, the road that stays unpainted for whoever pauses while the loading page is still going, his knees in the wheel of the Discovery, the bar of the loading page that starts a moment too early. These are only to be seen, and none of them had got a check when it was mended, while those that step 2 finds had. So whoever mends something a number can show puts a check for it into the list with it: that is what brings the next one back in a minute.

Then somebody who had not built any of this undid six more, one of each kind. As it was, the first step found none of them (90 to 157 s each), and the second step one. With what has been added since it is four:

| Undone | Found |
|---|---|
| Play: the day of the Andes was not there any more the next time (`a5db17d`) | Not by either step. Since then the first step looks whether the day waits on the first page and goes on with its points, in all four chapters, and it finds this one |
| Picture: the eye comes down on the load of a truck that stands at her tail (`9722a80`) | Second step, `node-eye`, after 22 s |
| Sound: small talk on the radio is lost under an engine at full throttle (`21450a1`) | Second step, `din-set`, after 8 s, since checks nobody has counted yet are chosen when their script names the changed file. `node-radio-sound`, which one would have thought of, takes 390 s and finds nothing wrong |
| Text: the pause page has two names for the same setting (`5a4e4cb`) | Not at first: the map did not know `sharp-words`, which reads that page. Since it does, that is the first one chosen, and it is BAD after 17 s. That is what the whole map is good for |
| People: they run along the lane before her instead of stepping out of it (`a12d54a`) | Not really. `node-crews-sabah` is BAD after 71 s, and good without the mistake, but it says that somebody does the splits: another day, and another thing in it. Nobody looks for what was wrong |
| The Andes: a plank stands across the mouth of the cleft (`9aa80dd`) | No. It is only to be seen |

So a good answer means that she drives, that nothing breaks and that nothing old is back which has a check. It does not mean that a picture, a sentence or a sound is right.

**Where the time of a check goes** (`TIMES=1` before any browser check prints it). Seconds, on a full computer, when three hidden browsers were allowed for everybody together:

| | waits for a place | the browser starts | the page loads | the check itself |
|---|---|---|---|---|
| `walk` | 57 | 1.5 | 15 | 4 |
| `winch` | 15 | 0.8 | 11 | 12 |
| `standing-roll` | 148 | 0.8 | 20 | 8 |
| `vehicles-110` | 120 | 1.2 | 15 | 62 |
| `climbs` | 76 | 0.6 | 10 | 97 |

So what saves most is to run fewer of them; then, that fewer people at once stand in line for the same three browsers. After that comes loading: 409 checks load a page that takes some 15 s, which is 1.7 of the 8.5 hours. A check that opens a chapter four times (`many-start`: 56 s of loading for 28 s of looking) would save half of the loading with windows side by side, for which `open()` now has `page()`. The start of the browser is one second and not worth a thought.

**To mind.** The map is made of thirty-two checks of all kinds so far, to show that it works. The whole of it comes with the next full run: `TOUCH=1 node tools/suite.mjs <port> 3`, or with `HALF=1` and `HALF=2` in two windows. Until then the second step says how few checks it knows, and chooses among those. A check that is not in the map runs if its own file has changed, if it is new in the list, or if its script names the file that has changed (`crews.js`): at most three for each file, and no longer than there is time. If two branches bring a map each, take either of them. The second step says that what these checks know of the change is good, and no more, and most of what is only to be seen no check knows: that is what one's own eyes and the owner are for. And a check that fails there may have failed before: whoever made the map wrote down which ones were not good then.

### 3.81 The pins of the first evening: the salt, the beach, and night in the Andes (`voices2`, 28 December 2026)

The owner drove the whole of 1994 and a good part of 1986 with the notes of 3.78b and dropped 72 pins in an hour. What several of them had in common is written down here; each of the others is mended where it was (git log, "his pin").

- **The view goes back the short way** (pin 29). `look.x` counted on without end, and after two turns with the mouse the eye flew round her twice on its way back. `turn()` in `main.js` keeps it between -pi and pi.
- **The salt** (31, 32, 33). One sees gate four of the lap first when one comes from the railway, and it looked like the start; the way to the sea stood thirty metres beside gate one with the same yellow flags, seven times as large, and took everybody along who came through. Now: `Climb.salt()` lets the four gates get up from the ground when the lap begins and lie down when it ends (`Standing.stow(of, out)`: what belongs to something is out of sight, touches nobody and is in no picture until it is needed); they carry their numbers; `Climb.bound()` says where to steer for, and `Way94.points()` shows it as the arrow under the small map, the same plate as in the other years; the lap also begins on its own line, wherever one comes from; whoever drives past the start is told. The two flags to the sea are blue, of a normal size, and stand only when the lap has been driven, or when somebody has been about there for eighty seconds without wanting it (`Leap94.opens()`), and then he hears it.
- **Four days later** (34) is a page of its own: `days()` in `leap94.js` draws the heights of the way from the Salar de Arizaro (3,460 m) over the Paso Socompa (3,876 m) down to the sea. The three heights are known, the line between them is ASSUMED. `cut()` in `main.js` takes words or something drawn, and `stays`.
- **The two corners** (30): instruments and keys stand on plates like everything else on the display, as dark as the ground under them asks for (`--shade`). The soft shades they had looked like dirt on the salt.
- **Night in the Andes** (41): the day begins at ten past five in the dead of night (`DAWN` in `storm94.js`), so that one follows the two red lamps in the light of one's own; the first blue comes at the broken edge, the sun over the crest as before. The headlamps are weaker while she stands at somebody's tail, or he was only a white patch. At the other end the sun goes down behind the last page and the stars come out (`Leap94.step()`, up to 21:30).
- **Pictures nobody has to stop for** (36, 39). `S.shot = { p, at, fov }` makes `snap()` in `main.js` draw one picture more in between, from where somebody with a camera stands; the one the player expects is drawn over it at once. `Album.hold()` keeps it until `develop()` says what it is worth. So the moment in which she leaves the edge of the dune, or the lip of the bowl, is in the album when she is down again. **Photo finish**: whoever comes over the last line sideways (more than 23 degrees within the first 2.4 s) gets a picture of it and ten points more, in every year (`photofinish()`); in the sea the hand brake and the wheel still work after the line. Check: `tools/browser/finish2.mjs`.
- **The view at the finish follows the mouse** a little, and the one beside the road can be turned as well (43; `peek` in `main.js`).
- "Beside the train" is called **Race the train**, and somebody says so (27).

### 3.82 The same everywhere (`voices2`, 28 December 2026)

"Can you do a pass making sure ui, vehicle abilities, gameplay mechanics, etc are consistent across all levels?" Three readers went through all six places and found 49 differences, three others doubted each of them and tried the mends. The rules that hold now, in all four years:

- **[R]**: back to the flags with a new clock is free. Helped on while the clock runs costs 30 points of that trial. Outside a trial it costs 10 of the condition of the vehicle. The black screen says it every time (`fee()`), and `points()` in `main.js` takes it off, no trial does that by itself. The road to Burundi carries no debt any more.
- **Leaving the course** stops the clock, with one sentence: "The clock is stopped. Back to the yellow flags, and it starts again. Or hold [R]." Sabah stays as it is on purpose: there is only one track, and it counts the metres beside it.
- **The list of the pause page** takes one there everywhere; the numbers on the map of Tanzania still turn the arrow. She stays as she was (range, lock, tyres, gears, lamps); only for a trial that is a race the crew puts her in high range.
- **A trial is a trial**: "Trial 3 of 13" on card and slip, the time for the star beside the running clock, "Go!", "Next: The zigzag, 140 m on." The plate at the top right names the next trial and how far it is. The word "special task" is gone.
- **The condition of the vehicle** counts everywhere, up to a hundred points: the Andes are out of 1,400 now, Australia out of 1,100. Older best sums are converted (`ct-best-94-3`, `ct-best-86-2`).
- **A better try counts** after the last page as well, and the page comes back for whoever clicked on it. "Drive on" stands on every last page. Darwin has its film under the banner like the other three.
- **A day begins** at its own hour and with a running clock, whatever was set the day before; the log yard and the free roam of Tanzania remember it.
- How far she flew is told everywhere, on foot in the water one hears whether she can take it, soft tyres say their 35 km/h in the snow too, on the far salt and at the coast one can walk and winch, and everything that flies off a shovel, a ladder or a burst tyre is seen again (a call with an object instead of twelve numbers had filled the clods with NaN).

Different on purpose, so do not mend it: "Hold: once more" after some trials of the Andes only (`AGAIN` in `climb.js`), and that the flags of a finished trial start nothing in Sabah.
### 3.80 What her mirrors show (branch `pin-mirror`, 28 December 2026)

The owner's sixth pin, on the zigzag of 1994 in deep snow, on the mirror at her door: "mirror placeholder should update". The glass of every mirror was a picture painted while loading: a road under a blue sky, the same in the snow, at night and in the jungle. Now it shows what is behind her just now, turned over as in a glass, with her own flank at the edge: the road, the trucks that follow with their lamps on, the banner she has just driven under, letters the wrong way round.

| What | Where | How it works |
|---|---|---|
| **The glass** | `looking()` in `src/rear.js`, `look()` in `src/body.js` | One shader for every mirror there is. It is polished metal with the look round in it that paint and chrome mirror too (`mirrors.js`), and over that the small picture, as far as there is one (`uHave`); from one to the other it melts within a sixth of a second. The Dutch truck, those of the convoy and whatever is far off only have the look round: white in the snow, dark at night. A glass is cut from a ball (`BULGE`, 1.3 m at the doors, 3.2 m in the cab, ASSUMED): a flat one of that size shows seven degrees of the land, this one seventeen |
| **The small picture** | `Rear.aim()`, `Rear.take()` | 288 points tall at the doors, 320 wide in the cab, drawn right after the picture of the game, in the same light. The camera stands behind the glass, where a ball-shaped one puts the eye that looks into it, and looks out through it. So a place on the glass is that place in the picture, from wherever one looks, and nothing has to be worked out in the shader. For whoever drives the mirrors are set to his eye, though the glass lies flat in its housing. From outside it is the glass as it lies: set to the driver one would only see his window in it. A door that stands open turns its mirror with it, and one that is torn off is gone |
| **What is in it** | `aft(R)` in `plain.js`, `ground.js`, `puna.js`, `jungle.js`, `acacia.js`, `many.js`; `BACK` in `main.js` | Whoever only lays out what is before the eye has a short list of its own for what is behind her: the squares of ground, the trunks and the pictures of trees round about (they hold for four metres of the way), up to a dozen trucks of each kind in the third of their five steps, and the rhino when she comes after her. She herself is poured into one (the `lump` of `lean.js`) with real panes in it, other real trucks are their doubles for the distance. Left out are grass, stones, rain and flakes, the people of the convoy, animals, and whoever sits in her. The shadows are those of the picture before |
| **How often** | `Rear.draw()`, `RATE`, `PAUSE`, `ROOM` | One glass at a time, and only those one sees: at the most every second picture of the game, on a fast screen every third. A small one far off gets 15 a second, on Medium it is 12 and 5. If the card needs more than 15 ms for a picture as it is, Fine does what Medium does, and Medium (11 ms) nothing; on Fast there are none. Never while the look round is being taken |

**What it costs**, measured in the page with the card's own clock at 2560 x 1440, from the cab, two mirrors in the picture, on a PC on which ten others were at work: one small picture is 21 to 31 drawing calls and 150,000 to 310,000 triangles, 1.1 to 1.7 ms of script and 0.1 to 0.25 ms on the card, where a picture of the game takes 10 to 12 and 6 to 9 there. With one for every third picture that is some 0.5 ms of script and less than 0.1 on the card for a usual one. It began with 58 calls in the Andes: the walls of the cleft behind the haze, and everybody who sits in her. On a quiet PC nobody has measured it yet (`cost`), nor on a small chip: there Medium and Fast draw none at all.

**To mind.** Whatever is new in the scene and is only laid out for the eye itself needs an `aft(R)`, or the mirrors show what is in front of her in the place of what is behind, or nothing. Whatever is hidden or shown for a small picture goes through `R.hide()` and `R.show()`, a number of a shader that has to be another one through `R.lend()`, and all of it is as it was afterwards. A second mesh for the mirrors is made with `backOf()`; it is invisible in the picture of the game, and whoever goes through the children of `ground.group` or `jungle.group` meets it (its name is `behind`). While he looks at his notes nothing in a glass changes, unless he flies somewhere else. All of it is drawn once while the page loads (`warm()`) and when another truck is chosen, so no shader and no buffer is new on the road. `node B/rear.mjs 8093` puts a red ball behind her and looks whether each mirror shows it where the laws of the glass want it.

**Open.** People who stand behind her, the other animals and grass are not in there. The glass itself never gets dirty or wet; the drops one sees on it are those on the window before it, as before. On Medium in a browser that does not lend the card's clock (Safari) there are no small pictures, for nobody knows there whether the card has room.
### 3.80 The brook breaks like ice (branch `pin-ice`, evening of 28 December 2026)

His pins 15, 16 and 17: "would be nice for a copilot callout to watch for the ice and its hazards", "ice doesn't looked cracked into sheets, it looks like a tarp", "not sure if this should be caving in too". All three were right. A hole was a dent in the heights of the ground, whose squares are a hand wide: from eight metres off the ground is evened out as well (`plain.js`), and so it hung down like cloth, over a brown floor of `gorge.js` that shone through. The black ice was blobs and wiggly lines out of soft noise, which is what camouflage is made of. And whoever stood in a hole broke every edge before him, the white ones too, against the card.

What photographs of lake ice show (Wikimedia Commons, only looked at): black ice is nearly black, with few long straight cracks, each a thin white line with a pale veil to one side, for the crack goes down through the clear ice at a slant; a broken piece is a plate as thick as a hand, with corners, straight edges and white rims, and between them is dark water.

| What | Where | How it works |
|---|---|---|
| **What breaks** | `src/ice94.js`, arithmetic only | Under a wheel on black ice: at 0.07 s short cracks run out from where it stands, at 0.17 s all of them and further, at 0.28 s it goes, along those very rays, as a polygon with its wedges (`star()`, `gives()`, `pieces()`). The times and what a hole costs are what they were. A hole ends where the white begins, to the square |
| **White holds** | `step()`, `black()` | Only black ice can be pressed, broken or lowered, and nothing ploughs a furrow into ice any more (`deform`). What she lies on with axles and belly between two holes breaks too, but counts as no hole |
| **Getting out** | `RISE` | What the wheels feel under the water is still the old slope, a gentler one towards the white, and all holes that touch are one pool: with a slope for each she hung on ridges nobody saw. With low range and the diff lock she climbs out over the white in 6 to 7 of 8 places within 4 s, before that in 0 to 3; with [W] alone hardly ever, as before. On through the black: 17 of 20 places in low range with the lock, half of them with [W] alone, before that 4 of 18. Winch, ladders and the man who rocks her as ever |
| **How the holes are drawn** | `far` in `ice94.js`, `hole()`, `FROZEN` and `LEVEL` in `puna.js` | For every place in the black ice, 6 cm apart, a small picture says how far it is to the edge of the nearest hole. Straight edges stay straight in it however close one looks. The painter leaves out what lies in a hole, and the ground there is drawn level (`LEVEL`), whatever the heights say: ice does not sag |
| **Pieces, edges, water, cracks** | `src/floes.js` | Four meshes, nothing of them away from the cleft: pieces that fall, bob, go under where a wheel comes and come up behind it (`move()`), rewritten only while they move; the broken edge; one sheet of water under all of it that shows only in the holes; cracks, those of the frost and those of the wheels |
| **The paint** | `FROZEN` in `puna.js` | Clear ice over dark water, bubbles in two depths, a breath of rime, milky towards the white; no line that is not a crack. Only in the cleft: spring and trickle of the way up are what they were |
| **What he calls** | `warns()` of the trial in `src/downhill.js` | "Ice! White holds. Black does not." at the first of it; on which side the white goes on, 2.3 s before the black begins at her pace; where it changes over; "It is cracking! Keep rolling!" once; and when she stands in it, what gets her out. The sides come from `path()` in `descent.js` and from the way she points |

**To mind.** `ice94.js` makes the ice level when it is built (the land gives it waves of two centimetres), or the broken edge would stand above it here and below it there. The heights in a hole are for the wheels and for whoever asks `world.height()`; what is drawn there is `floes.js`. Stones that lay there go down with it (`sink()` in `litter.js`). The floor under the ice near the walls (`gorge.js`, the mesh with renderOrder 7) is laid lower where ice can break (`floor()`): whoever builds that floor in another way has to look into a hole beside the wall afterwards. After [R] the ice is whole again, for the wheels as well: before, the dents stayed.

**What it costs** (RTX 2080 Super, 2560 x 1440, fine, old and new in turns in one browser, card and script together): the brook whole 8.2 ms a picture, before 8.3; with four holes and fifty pieces 9.2, before 8.9. Loading: 38,000 squares made level, two buffers of a megabyte.

**Learned here:** a hole in a grid of heights can never have a corner. What has edges needs a shape of its own, and the grid is left to the wheels.

**Checks:** `node tools/test_ice.mjs` (a minute, no browser: white for twelve seconds under each truck, crack before break, no piece that was white, eight places to climb out of, both ways of the card with three trucks, the calls in time) and `B/down.mjs brook`.

**Not done:** the trucks of the convoy keep to the middle of the road there and roll over black ice that does not break under them.
### 3.82 The train to the clouds, as it was (branch `pin-train`, his pin 18, 28 December 2026)

The owner: "more detail on train, should check reference pics from the era". What ran over the viaduct were eight pale boxes of eleven metres with smears on their sides, on a plate that lay on thin towers, with the ends of the sleepers in the air.

**The pictures come first.** Three films were taken from this very train, in 1988, 1990 and 1997, and all of them show the same engine and the same coaches in the same colours. What one sees in them, what is ASSUMED, and all the addresses: `docs/1994.md`, section 5b. One thing was not as we had thought: La Polvorilla has no lattice girders. Its rails lie on plates two metres deep with a rib every four feet; the lattice is in the towers.

| What | Where | How it works |
|---|---|---|
| Engine 9740, a GT22CU | `engine()`, `truck3()` in `src/train.js` | Nose with the yellow bib, chevrons, cab with number boxes and two lamps, somebody at the open window, long hood with seven doors a side, intake, radiators, fans, tank, rails and steps. 6,300 triangles near by, 1,000 from beyond 100 m |
| Coaches P. 4063, 4078, 4094 (dining car) | `coach()`, `bogie()` | White, red, blue; doors in a red field with a leaning edge; the board with the name, as in 1990; bellows, ventilators, boxes under the floor; 6,300 triangles near by, 1,700 from beyond 58 m |
| What is behind a pane | `PANE` in `paint()` | A room, not a picture. For every point of a window it is worked out what the eye sees through it: curtain, two rows of seats with people in them, the wall and the windows of the other side, the sky in those. So it moves past itself as it should while the train goes by, and costs only the pixels that are windows. After dusk there is light in it. Whoever leans out is a real figure, and an open window is a hole forty centimetres deep |
| The viaduct | `tower()`, `deck()` | Four towers, every strut laced, plates with ribs, planks and a railing on brackets. 25,000 triangles as far as 105 m, beyond that 5,000 with strips instead of laces |
| Where all of it stands | `src/depot.js` | `make()` builds it in small pieces while the chapter loads (75 ms together, none longer than 10) |

- **Real lengths, same race.** One engine of 14.9 m and four coaches of 19.3 with 0.7 between them are 95.6 m, exactly what `LONG` in `downhill.js` reckons with. So nothing about how the train runs, blows its horn or pushes somebody aside has changed. On the viaduct two more coaches come behind. Whoever changes `CARS` there must look at `CONSIST` in `depot.js`.
- **One geometry, three heaps** (`Kit`): what is only drawn near by, what always is, and what stands for the first from afar. They lie behind each other, and `nearby()` only moves the piece that is drawn (`setDrawRange` in `onBeforeRender`). The shadow always takes the plain piece. No second mesh, no drawing call more: engine, coaches as many as there are, and one call each for all bogies of the coaches and for those of the engine. Those are instanced, for on the bend before the crossing (radius 54 m) they have to turn under the car.
- **It runs smoothly now.** `Train.at()` gives a place every 25 cm, which is good enough for whoever is hit by it, but one saw it jerk from beside. The picture goes between those places.
- **Tubes had been inside out** since the first day (`tube()`): one looked through them at their far side. The poles along the line gain by it too.
- **Its own number must be rounded** before anything is thrown with it (`own`, `dpW` in the shader). What comes out of a corner of a triangle is 12.0001 in one pixel and 11.9999 in the next, and a dice that hangs on it makes the windows glitter.
- The glow round its two lamps by night comes from `halo.js`, which takes lamps now from somebody who is no truck (`m.lamps`).
- **Look at it:** `node tools/browser/train.mjs <port> [views]` takes the pictures from the cleft, from below, from the crossing, from her own camera beside the train and from close by, at noon, `-dusk` and `-night`, and says what each costs.

**Open.** The wheels do not turn: they are plain discs, and one would hardly see it. Nobody waves. The ends of the coaches are those of 1997 (docs), and no picture says how dusty the train was that April.
### 3.84 The level crossings and the horn (branch `pin-cross`, his pins 23 and 24, 28 December 2026)

"Level crossing isn't a jump nor is it level, you phase right through the tracks." The road of the plain was the land evened out over 26 metres, so it went under a railway that lies on a bank a metre high: the rails hung half a metre over her tyres, and no wheel knew that there are rails anywhere. And between metre 412 and 527 of the strip the bank was not even under them: `rails()` took the line for straight there, but its curve swings out by seventy centimetres (Catmull-Rom).

| What | Where | How it works |
|---|---|---|
| **The bank** | `bank()`, `beside()` in `src/track94.js` (new, no three.js) | `beside(s, d)` says how far along the line and how far beside it a place is, for the line as it really runs. The bank is as high as the middle of the sleepers everywhere and falls away at 19 degrees, so that one gets up on it anywhere |
| **The two crossings** | `crosses()`, `ramp()` | The road says itself where it goes over the line. Level with the heads of the rails for `FLAT` to either side, then a ramp of gravel (`RUN`, `SOFT`), 9 and 13 metres before the rails, for each of the two its own: the first has an edge at its top, and from 50 km/h on she hops off it; the second lies in the bend at the end of the race, and with the same edge she was thrown on her side there at 50 km/h. The ramps begin square to the road, though the line crosses at 45 and 38 degrees, or she would tip from one side to the other. On the outer side of both bends the gravel is wider (`APRON`): whoever runs wide used to come down on bare rails at a sharp angle and went over |
| **What a wheel feels** | `felt()`, asked at the end of `ground()` in andes.js | Eight rows of planks, none quite as high as the next; everywhere else each rail as a round bump, 84 cm from where a tyre meets it to where it leaves it, and every 72 cm a sleeper. Nothing of it stands in the grid: only whoever asks `ground()` feels it, the convoy (`floorOf`) goes over the crossings, which are in the grid |
| What one sees | `src/cross94.js` (new), `rails()` in depot.js | The planks (`timbers()`, painted from code), and four white crosses, "Cuidado con los trenes", "Pare, mire, escuche", that belong to standing.js and bend over when she touches them. The rails have a foot, a web and a head that the wheels have rubbed bright; beyond the strip the top of the bank was there, but its faces looked down |

**Measured** (real trucks in Node, all three, both crossings from both sides, `tools/test_crossing.mjs`): at 7 and 20 km/h 0.1 to 0.3 g and no wheel in the air; at 57 one axle is in the air for a sixth of a second, at 65 all four for a third; she leans by 15 degrees at 57 and by 29 at 65 (before: 70, on her side). No tyre is deeper in a rail than it gives way, anywhere. Straight over the rails where there is no crossing: at a walk in low range, or from 12 km/h on. The race: 100 points, 1.4 s before the train (`B/down.mjs train`).

"Train horn doesn't sound realistic." It was three notes of five overtones each, a chord as on an organ, once, from the place where the train had been when it began. Now `src/voices/trumpets.js`. **What was measured, and where:** in the built-in browser, on two films of the engines that pull that train (GT22CU of the Belgrano line; the sound went into the arithmetic and to no loudspeaker, nothing of it was kept). No chord at all: a single trumpet at 336 to 342 Hz each, and where two blow together they lie 1.0187 apart, so that it beats six times a second. More than twenty overtones, the first five as loud as each other, the note itself eight decibels below them. There in 60 ms, one per cent sharp, settled in 150. 353 Hz coming, 327 going. Long, long, short, long. All of that is in there as numbers, and `tools/test_horn.mjs` holds the voice against them (3 dB at most for any overtone).

It is written on a tape as it leaves the trumpets, and the ear reads the tape as late as the sound needs to get there (`p.train.horn`: where the engine is, from `sound()` in depot.js). So the note falls by itself as the train goes by. The echo of the red walls is read from the same tape, five times, later and darker. The signal begins `WHISTLE` (132 m) before the second crossing and its last long one is still blown when the engine is on it; from the viaduct there is a greeting, long and short (`n: 1`). It is 8 dB over her engine at full throttle at 12 m, 4 at 60.

**To mind.** If somebody wants the big chord of American engines: `TRUMPETS` takes as many as one likes (a Nathan P3 has 277, 330 and 440 Hz), but it would not be this train. `tools/stands.json` knows the four crosses, and the takes of the trial `train` were driven anew. **Only measured, not heard:** `sound-samples/train-horn-before-then-after.mp3` beside the worktrees has the old one, the new one from the same place, and the race.
### 3.84 The house on the puna, and mountains that stand still (`pin-hut`, 28 December 2026)

Four of the owner's pins, all of them round the mouth of the cleft: "hut looks two dimensional", "no texture on stones at this distance", "stones need new texture" (20 to 22), "mountaintop flicker" (19).

**The house** was two thousand lumps of twenty faces, each in one colour and lit as if it were round, a beige half ball with a black square on it, and a flat box for a roof. It is a file of its own now, `src/puesto.js`, after photographs of such houses round San Antonio de los Cobres (looked at, nothing copied):

| What | Where | How |
|---|---|---|
| Stones that fit | `laid()` | Somebody who has only what lies about: a seed for every stone, a size in it, and the line between two where both are equally strong. Small ones, large ones, courses that are none; the sharp corners worn first. Holes (door, window, beam, the big stones at the corners) are given to it, and the others are laid up to their edge |
| A stone | `rubble()` | Sides that reach back into the wall, a worn edge, a face that leans its own way, dark where it goes into the joint. Its grain comes from the picture of the litter (`stone` in `litter/skins.js`), laid on from the side it shows, so nothing is drawn out over an edge; weather, lichen, dust on every ledge and earth at the foot are in the shader (`paint()`) |
| Mud | `bed()` | Deep in the joints here, smeared over the stones there. In the dry walls of the pens nothing but darkness |
| Everything else that is one piece | `block()`, `pole()`, `sheet()` | Corner stones, cap stones, planks, mud bricks; beams, cane, wood; the roof, the oven, washing |
| Walls half a metre thick | `reveal()`, `door()`, `window()` | Doors and windows sit 26 cm deep in them, under a beam |
| Light from its shape | `puSun()` | The map of shadows reaches 24 m round the truck, and from the road one is thirty away. So the shade under the eaves and of the whole house on what stands round it is worked out from the way to the sun, for every dot of this material, at any distance. The ground does not know of it |
| Two shapes | `lod()`, `pick()` | Chosen anew for every eye that looks, the mirrors as well. From 34 m on every stone is one flat face: 37,000 triangles for house and pens, as many as before, 160,000 close by. The shadow is always that of the plain one. One drawing call for the house, one for the pens |
| Bare ground | `trodden()`, asked by `ichu.js` | No tufts in the pens, round the walls and on the path to the road. The other tufts stand where they stood |

It is built while the page waits for the land (`masonry` in `jobs.js`), 0.15 to 0.3 s, and only then gets its heights (`settle()`): nobody waits for it. What a truck runs into there is still in `depot.js`, unchanged. The stones used to come out of the row of dice that also puts the heaps of salt and the people in the train in their places: that row is still turned as many times (`dice` in `house()`). **It was the only maker of stone walls**; whoever needs one elsewhere takes `Works`: a wall is a function that says where a place on it lies.

**The mountains.** Nothing was wrong with them but the order in which they were drawn. The lens begins 8 cm before the eye, for the cab, so the map of depths has one step for every 22 m at five kilometres. The far ring is pushed together (what is sixty kilometres off is drawn 5.6 away), and out there ten of its circles lie within one such step. So the white mountain behind came through the brown one before it, in blocks as large as a house wall, others in every picture. `layers()` in `salar.js` (`ring.layers` for others) draws the circles from the last to the first now, each over the one behind it, asks the map only what stands before them and leaves nothing in it: hence `renderOrder` 1000, after the sky. The other ring, the real mountains one sees from the pass (`peaks()` in `puna.js`), was made the same way and had the same fault. What no eye on the road can see behind a nearer ridge is left out: 44,000 triangles instead of 70,000, and 19,000 instead of 35,000.

Measured with `B/horizon.mjs`, which moves the eye eight times by 20 cm, to four sides, and counts what jumps further off than 2.5 km. From his own place, metre 1,837, on a screen like his: before, blocks of the white mountain in every picture, 1,900 dots a time; now none. In ten thousand dots of the far land that jump: Andes 0 to 0.6 (seven places), Tanzania 0 to 0.3 (four), Sabah 0 (three), Australia 0 to 0.4 (two; at the third a palm in the wind stood in the way, since then the check looks past leaves). The other years never had the fault: their far land is not pushed together.

**To mind.** Whatever is drawn far off in a pushed-together land needs `layers()`; a depth test alone cannot tell its ridges apart. The culling assumes an eye within some 500 m of the middle of its land (`ROOM`), and the check looks from seven places whether a single dot is missing.
### 3.80 Sand that is no piste, mountains with gullies, lamps by day (branch `pin-dune`, 28 December 2026)

Five of the owner's notes: "looks more like a ski slope than a sand dune" (38), "texture is not very detailed" (35, the mountains behind the dune), "weird looking texture in the distance" (37), "distant textures look muddy" (28, the snow mountains round the salt), "distant headlights too strong for day. too much glow" (40). The land she drives on is the same to the centimetre: `coast.js` is untouched, everything here is only seen.

| File | What it does |
|---|---|
| `src/slipface.js` | The relief of the last dune, a picture of 2,048 x 2,048 dots seen from above that the graphics card paints once (1,024 on a weak one): bulges and hollows down the face, tongues of sand in four sizes, a channel above and a thick lobe at the end, most of them old and soft; below them, where it is too flat to slide, waves of sand aslant with dark heavy grains between them; wheel tracks of others, half blown over. Red and green are how much steeper it is there, blue the tone, alpha where the wind has worked, and only there are ripples |
| `src/ridge.js` | Gullies and ridges of far mountains, worked out for every dot of the screen (`rgCut` in `RIDGES`), and the same for the script (`cut`), for the large ones that have to be land. Used by the mountains behind the dune, the ring of mountains round the salt (`salar.js`) and the hills near the salt (`puna.js`, `uRoom`) |
| `src/coastland.js` | `SAND` lays the relief on the dune and draws its edge sharp; `ROCK` and `*range()` are the mountains, a mesh of their own: rays that go out from the dune, rows along the coast; `far()` has dunes with a steep side behind the great one, and `swing()` lets the edge of it go out and in beside the sand she can reach. The land goes on as far as the sea is drawn |
| `src/ocean.js` | From some 400 m on the surf is a pale line and no longer waves one can count (`far_`) |
| `src/many.js` | `glare`, 0 by day, 0.6 when the sun has just gone, 1 at night, 0.7 in mist or driving snow: how much of a glow a lamp of the convoy has. By day it is the glass itself, or a dot of the screen where that is smaller |

- **What made a piste of it.** Two things: even stripes from top to bottom, and ripples that were drawn twice as large with every step away, so that a hundred metres off there were lines as wide as a groomer's. Now ripples are a hand wide and end where one cannot tell one from the next, some fifteen metres off, and run aslant, for the wind goes round a dune.
- **Light from the front shows no shape.** At five past seven the sun stands straight behind whoever looks up at the dune or over to the mountains. So what leans to the right is drawn a little lighter and what leans to the left darker (`SIDE`), as if the sun stood a hand further north. ASSUMED, and nothing real does it, but without it the best relief is a flat brown wall.
- **What he saw in the distance** (37) was the surf south of the dune: the land ended 3.6 km off, the sea went on to nine, and its waves, narrower than a dot there, made a comb on the horizon.
- **Nothing flickers**, because every set of gullies fades out before it gets narrower than two dots (`on` in `rgCut`), and the relief of the dune is a picture with its smaller sizes.
- **Loops in shaders.** Both new shaders have loops whose ends come from outside (`two`, `uFine`). With fixed ends the compiler on Windows wrote all of them out in full, and the relief of the dune alone took it a minute.
- **The edge** is drawn sharper than it is (`e_` in `SAND`): the ground bends over it on six metres, for the sake of those who fly off it, and the light does so on ten centimetres.
- **Whoever tests with `pins.mjs again`** in the Andes gets the snow of the storm on everything, also on the salt and the trucks: what lies there is not in a pin. Set `LIE.x` and `climb.storm.lie.x` to 0 first.

**What it takes.** Triangles at the coast: NUMBERS

**Checks:** `B/coast.mjs`, part `still`: the mountains do not tremble while the eye goes sideways, and a lamp has its glow at night only; `grow` counts the new mesh; `meet` as before.

- Photographs looked at (nothing of them is in the game): the coast above Hornitos, Cerro Dragón at Iquique, slip faces in Namibia and Colorado, Llullaillaco from the south and the east.
### 3.80 Water that remembers who has driven through it (branch `pin-water`, 28 December 2026)

Six of the owner's notes from one place, the black creek of Australia (pins 44 to 49). What they were, and what is there now:

- **One looked through the river on to its bed, behind her and beside her** (46, 47). The water is not drawn inside her cab (`HOLD` in `splash.js`), and that box was `S.cab`, which only says where no mud gets in and has the length of the 110 for all of them: behind the short Ninety half a metre of river was missing. It also reached under the raked windscreen as far as the front wheels and into the wheel boxes. And in every ford that is not deep enough for her to float it began a metre too high, so that from the driver's seat the river stood round the pedals. Now `SHELL` has the measures of each body, taken from its own metal, and `room()` makes the uniforms of them. And it gives way with her dents: `inCab()` looks up the same picture as the bodywork does (`BENT` in `dents.js`) and asks where that spot of her was before the blow, so a crumpled corner has the river right up to it.
- **A flat sheet stood in the air behind her** (48). That was the water in her cab, cut to the same box, and without a floor. It is cut by `inCab()` as well now, whichever way she lies, and it mirrors the dark inside of the cab instead of the sky.
- **She drove through glass** (45). The only wake there was a V drawn behind her in the shader, from her place and speed at that moment, and at 8 km/h a fifth of that. `src/stir.js` works the water out: a square of 28 m, 128 x 128 cells, that goes along with her and lies still in the water, so foam drifts with the current and nothing is smeared. The plain wave equation, slower where it gets shallow, so waves run up the bank and come back; her bow wave is held as high as the water before a blunt nose is dammed up (v squared over 2 g), with the hollow at her flanks and behind her. At a walk the waves run ahead of her, at 8 km/h they fold off to both sides, faster they stand off her in a V. F is how churned up it is: over a half white foam, below that a cloud of mud that settles in half a minute. All trucks that are near her and in the water take part, and whoever wades (`SHOVED.uMan`).
- **What dripped from her turned with the view** (49). A drop is drawn as the streak a camera sees, and the speed of the eye was taken off its own, so whoever swung the view round her drew the drops out into feathers. Now it is her speed that is taken off (`Fx.go`). And what runs off her is new: `runs()` in `splash.js`, in threads from all her lower edges (`EDGES`), then in drops further and further apart, for some twenty seconds.
- **"Would be a nice place for some crocs"** (44): two of them, `Lurker` in `croc.js`, kin of the one in the Mitchell. They lie on the far bank, slide in when she comes, wait off to the side with eyes and back on the water, and go under when somebody gets nearer than 20 m. The yellow sign stands on the right before the water (`warning` in `standing.js`), and your co-driver says a word about them while he wades (`hat.js`).

**How a water takes part.** `STIR_PARS` gives its fragment shader `stirred(p)`: slope, churn, height; `stirFoam` and `stirMud` say what is white and what is mud. `patch()` puts a fine sheet of 58 x 58 squares behind its triangles, in the same mesh, so it costs no drawing call: `fine()` in the vertex shader fetches it to where she is and lifts its corners with the waves, and the wide sheet leaves that place out (`inFine`). It is only drawn while she stands in the water, and in a land with two waters only that of the one she is in (`fine(g, at, mine)`). The creeks and the Mitchell, the river and the lake of Tanzania, the river of Sabah and the creek of the log yard have it (what those two keep for each corner is written down anew whenever the sheet has moved: `fill`); the sea of 1994 only takes the slopes, the foam and the mud, for there the waves themselves are drawn by the corners.

**Small things on the way.** Puffs fade towards the water instead of being cut off along a line. A wheel that is wholly under water throws nothing any more, there it boils up. The mud on the bed of the creeks does not show dry cracks under water.

**To mind.** The step runs at most 75 times a second and not at all when nothing has moved for a quarter of a minute; `busy` leaves out the rows where nothing is. What it costs: `node tools/test_stir.mjs cost`. Whoever changes the outline of a truck changes `SHELL` with it. A new water needs `...STIR` in its uniforms and nothing else to be stirred. `Croc` has a method `lie()` now that both kinds share, and one shape (`flesh()`), of which the two in the creek draw only the beginning, without the logs.
### 3.80 Dirt from near by (branch `pin-grain`, 28 December 2026)

The owner's note 42, on the Dutch truck in the last picture of the Andes: "textures look very grainy and pixelated". Whoever looks closely finds the same on every truck that is wet or muddy, most of all in a low sun.

**What it was.** His picture was taken again with a wet truck and each suspect switched off alone, by a uniform, all in one run. Her front wing, in numbers (`tools/browser/grain.mjs` measures them the same way):

| Switched off | Steps inside of squares of two by two points, against those between them. 1: no squares | Points in 10,000 that stand out alone | Grain |
|---|---|---|---|
| nothing | 0.51 | 94 | 26.6 |
| **the relief of the mud** | **0.99** | **8** | 18.9 |
| the dents with their scratches and flat faces | 0.51 | 94 | 26.6 |
| the sharpening of the last pass | 0.50 | 75 | 20.7 |
| nothing, but the noise one size coarser | 0.63 | 14 | 21.0 |

The shader worked out how high the mud stands and took its slope from the difference between one pixel and the next (`dFdx`, `dFdy`). The card gives one such difference to four pixels at a time. Close by nobody sees that; where the lumps are as small as pixels every four of them get a slope by chance, wet mud has a gloss, and a low sun makes white squares of it. The water that runs down in the rain was made the same way, so its drops were squares as well. Not to blame: the size of the coat's map, its filter, thresholds, the smoothing of edges. The sharpening makes grain that is there a quarter stronger, and nothing by itself.

**How it works now.**
- **Slopes are read, not compared.** `slope` in `defender.js` is a second cube beside `grain` (1 MB, 7 ms while the page loads, one for all trucks): how steep the lumps of the noise are, in three directions. One look gives a pixel a slope of its own, and its smaller copies get flatter, so from afar mud is smooth without anybody saying so. `ms()` reads it, `slant` collects what it means for this pixel (how much higher the mud is one pixel to the right and one up: `dot(slope, dFdx(place))`, and a place changes evenly), `TILT` turns the normal by it. Crust, splashes, snow on the metal, sand ladders (`caked`), the convoy (`many.js`) and the belts of the tank (`scimitar.js`) all use it. It fades out between 9 and 14 mm a pixel (some ten to sixteen metres).
- **Running water** (`windows.js`): `thread()`, `strands()` and `running()` give the slope instead of the height, worked out where that is a formula, out of the picture of the beads where it lies in there already.
- **No finer than one can see.** `mg()` takes the noise half a size coarser. `ps` is the size of a pixel in the cubes of the splashes: near a wheel they lie three times as dense as a metre further off, and one number for all was too fine there.
- **Splashes** are thin and long, and bend down with their flight, after photographs of doors behind a wheel: `at = angle * (3 + 6 r)`, 1.2 along the way. Between them hangs a haze (the last factor of `mudK`; less of it where older mud lies, or one would not see that any more), so a splashed panel ends in a soft edge and not in spots like camouflage. On what lies flat drops are as large as a fingernail. The glass has the same lines (`FLANK`).
- **Crust** has lumps of one to two centimetres where it is thick; hollows are not much darker than the rest any more, the light does that.
- **Dust** has clouds a hand wide and nothing finer.
- **Wet mud from afar** is dull (`roughness` 0.24 to 0.44 close by, 0.78 from some ten metres on): what its lumps scatter must not be lost with them.
- **Dents:** the finest part of their folds fades with the distance (`foldH` in `dents.js`); folds themselves are as they were.

**Measured** with the check, by the rails of 1994 two hours before the sun goes down, she 35 degrees off it (squares, 1 is none; before and now): in the rain from 1, 3 and 8 m 0.23, 0.71, 0.74 and 0.98, 1.00, 1.00; wet mud 0.41, 0.47, 0.75 and 0.94, 1.01, 0.94; dry mud 0.55, 0.63, 0.85 and 0.97, 0.97, 1.00; snow from 3 m 0.70 and 0.97; the Dutch truck from 3 and 8 m 0.45, 0.71 and 0.96, 1.00; one of the convoy from 3 m 0.75 and 0.99. Points in 10,000 that stand out alone, in the rain from 1 m: 116 and 51, and those are round drops now.

**What it costs:** nothing one can measure. Nearer than some fourteen metres two looks more into a cube for each pixel with mud on it, in the rain one more into the picture of the beads; no drawing call, no shader more, 1 MB for all trucks together. The card's own clock on the RTX 2080 Super, both versions in one browser in turns, 1920 x 1080, her muddy side from 1.5, 4 and 9 m, 56 pictures each, a quarter of them below: 4.6, 4.8 and 3.7 ms now, 4.7, 5.2 and 4.3 before. The PC was full; the small chip (`WEAK=1`) and a drive with `stutter.mjs` on a quiet PC are still to be measured.

**Mind:** nothing that comes out of noise may go through `dFdx` to become a slope. Whoever changes `at`, `mudK` or the dust in `mudify()` changes them in `many.js` and in `FLANK` as well: three times the same lines, or a splash ends where the glass begins. Whoever uses `MUD_GLSL` hands over `uSlope: LUMPS`.
### 3.83 In the tall grass (branch `pin-grass`, evening of 28 December 2026)

Four of the owner's pins lie in one trial, "Listen to my calls": "driver teleports on top. make us stop" (50), "very easy to see path through in 3rd person" (51), "try lowering camera on purpose to keep this section hard" (52, he had pulled the view down himself), "copilot teleports down" (53). The trial promised blind trust and gave neither: one saw the sunken road, the gap in the grass and every trunk from four metres up, and whoever called had come through the closed window in nine tenths of a second. And when somebody who sees nothing at all was made to drive by the calls alone (`tools/test_calls.mjs`, new), only six of twelve came through, no more than of those who heard nothing. The calls had only looked good because one saw the road.

- **Up and down** (`src/aloft.js`, `lookout()`, `rise()`, `goUp()`, `getDown()` in `crew.js`). At the flags one is asked to stop. Out by the door, along to the wing, a boot on the hub, on to the bonnet, both hands on the front rail of the rack, a knee over it, round; a look over the grass with a hand over the eyes, down on one knee, two knocks: off. 7.8 s, about five from the second time on (`S.said` has `aloft`), and the same way back after the grass. It is no job (`S.job`) but goes on live, in her own axes: if she rolls, whoever is on her goes with her, and whoever is still on the ground comes after her. How far he is stands in one number of the row, `ROOF`: 0 beside her wing, 1 standing up there, 2 on one knee. Every other order (the cable, the ladders) brings him down first, by the same way.
- **Nobody is up there who has not climbed.** Whoever drives on through the flags is asked again every four seconds and told why; the clock stands, nobody calls, and at the end nothing counts. Off her wheels he jumps clear, as from the wing.
- **The eye** (`level` in `S.wish`, `eye.js`). A trial may now say how high the eye is, whatever slope, speed and the player's hand make of it; of the height he has chosen a tenth is left. In the grass it stands a metre and a quarter over the ground. The camera beside the road stands lower there too (`lens()` in `gulf.js`: 2.3 m, it was 4.4).
- **The calls** (`ahead()` in `blind.js`). Eleven times a second each of the seven things one can call (hard, plain or a touch, to either side, or straight) is tried out for the next 2.8 s, by somebody whose hands are `WITS` = 0.6 s behind; the best is called. So "Straight!" comes while she is still turning, and sooner the faster she goes. Over 21 km/h he says that he cannot call that fast, and that is true. Each call has its knock on the roof, on the side it goes to: one for a touch, two, or three for hard. [J], your co-driver's key, has it said once more. Whoever turns the wrong way hears about "the OTHER left".
- **Measured** (twelve drivers with quick and slow ears who hold the key, tap it, or have a stick): 9 to 18 km/h 12 of 12 through, 11 of them clean, 98 points; at 19 km/h 11 of 12 and 80 points; those who hear nothing, or go by what the last three metres show, none.
- **The grass** (`grass.js`). An eye that is lower than the grass pushes it aside, or a stalk a hand's breadth before the lens is a plank across the picture. High grass is green below and dry on top, and its ears are plumes that one sees against the sky. By day seeds and small flies are in the air there (`uDay` in `swarm.js`).

**To mind.** `BLIND.live()` runs with every picture, trial or not; it asks, sends up and calls down. A check that drives through the grass without a stop gets no points for it: `tools/browser/radio.mjs` stops there now. The film of the way up is made for the rack of 1986 and moves with `S.rack[0]` and `S.fore`; whoever changes a rack or a bonnet looks at it again. Only who has a rack (`carries()`) sends somebody up. The knocks are sounds of the bodywork (`wing`, `door`) and were only measured, not heard.
### 3.80 Rock that stands still (`pin-rock`, night of 28 December 2026)

Six of the owner's pins on one evening, all of them on the rock of the Andes: "terrain looks ragged and unrealistic" (8), "textures morph and move as you get glose to the wall" (9), "edge of rock standing straight out of the dirt" (10), "random edge of rock clipping through" (11), "texture kind of melts as I approach" (12), "texture layers seen floating next to rock face" (13). Six pins, four causes, and none of them was a texture.

| What he saw | Why | Now |
|---|---|---|
| A cliff beside the zigzag, white from top to bottom, in facets like crumpled paper (8) | On the strip no snow holds where it is steep, on the sheets beside it (`country()` in `puna.js`) nobody had asked | Not above some forty degrees: by the slope there, by that of ten metres round it, or it lay in scraps on every ledge, and once more by that of every point. What lay under it is the same red rock as beside it |
| Triangles in the dirt and in the snow at the mouth of the cleft (10, 11) | The wall of broken rock went on for eight metres along a line on open ground, where there is no mountain; and the trough of rock under it stuck its end out | The wall follows the rock itself, round the corner and along the face of the mountain (`inside()` in `gorge.js`), and where the ground does not rise by three metres within two there is none. Both ends sink into the rock. The trough and the floor before the wall are gone, nobody needs them any more |
| The foot of the wall in teeth, and plates of rock hanging before it (13) | The ground rises there by five metres for one, on squares of 40 to 160 cm, and what was not cut out of it stood before the rock | **Under the wall the ground lies flat** (`low` and `gone` of `hew()`, in the two bytes of the picture O that mean salt and wet salt elsewhere; `flat_()` in the vertex shader). It ends at the foot of the rock in a line, and snow and ice go up to it. What she feels is `w.h` as ever |
| The wall changes while one drives at it (9, 12) | Three things. Its grades: at 48 m and at 20 m it was given other corners. The ground before it, which is evened out the more the further off it is, and stood there as a ramp that sank while she came. And the paint: between 80 m and 24 m what is large on the rock gave way to what is small | All of it is drawn up to 150 m (70 in Medium and Fast and on a Deck, where a point of the picture is larger), one coarser grade beyond. No evening out near the wall. What is large and what is small are there at every distance, and only what is finer than a point of the picture fades. Scree lies the same way from near as from far |

- **Joints.** The columns of the wall no longer stand 28 cm apart but in pairs, 5 cm apart, wherever the rock has split from top to bottom, every metre or so, with one to three between them. A block begins and ends at such a joint, so its sides are sides; before that they were ramps a foot wide, and the wall was folded out of paper. A thin bed stands out only as far as it is thick.
- **One rock.** The wall has the pictures, measures and beds of the ground (`STONE`, `rok` and `own_` in `puna.js`; `tilt()` has the soft noise of the shaders, number for number), so a pale bed goes on in the ground where the wall ends. Whoever changes one of the two changes both.
- Round a sharp corner the ways into the rock fan out, or the columns lay across each other above. At its upper edge the wall lies on the ground for a foot, where that is cut off, and then goes on below it (`APRON`): from afar the ground is lower than it is, and one would look into the gap.
- The squares of the ground of a metre and a half reach to 260 m here instead of 106 (`ladders` in `Puna.load`): twice as wide they spanned the wall from the ice to its rim.
- **The lid** (`cover()`) had the walls of the brook once more on squares of two metres and stood before the broken rock at the first bend, until she had passed metre 862. Between the walls it lies flat now.
- Known: at the corners of the two hollows the ground she feels has a spur, a foot wide and up to a metre high, right before the rock, that is not drawn.

**Learned here:** a wall and the ground it stands on must not both be drawn where they meet. Every way of cutting the one out of the other by steepness or by height leaves teeth as large as the squares are just then. Lay the ground flat under the wall and let the wall go into it. And false colours without a browser (the land in Node, a painter of forty lines) showed in a second which mesh a triangle belonged to, while the only free browser was five minutes away.

Check: `node tools/test_gorge.mjs`.

## 4. What the owner wants

- As real as possible: the event, the truck, the mud. Fun counts as much. The last climb should stay hard.
- No popping plants, no flickering or wandering shadows, smooth on most computers.
- Every key visible on the screen, but quiet. The notebook look should not shout.
- They play between steps and write down what they notice. Show pictures early, answer short and in plain words.
- They decide what goes public: ask before pushing to GitHub or changing the game page. They upload files themselves.
- Tanzania '91 is the first chapter, Sabah '93 the second, harder one. A newcomer has to find the practice drive from Tanzania as well.
- They often play on a MacBook Air (M1 or M2), from itch.io. Nothing may make that slower: `WEAK=1` (3.9) before and after every change that draws something.
- From their first drive through all of Tanzania (25 December): nothing should jump (weather, light), nothing should stand where a truck has gone through it, speed alone should not solve a trial, a trial needs a reason, and the land needs things in it. The border may be seen, but is no wall: the rhino minds it.
- From their second long drive (the evening of the same day), in their words: "the truck should float for a bit before sinking"; "mud on the truck needs to slowly dry, you pick up new colors and layers depending on terrain", rivers wash it off "with some splashing up higher too", rain slowly; rain on the side windows as well; animals must not get stuck anywhere; nothing in the villages may be driven through; no bouncing rear tyres on the ledges; a larger rock must not kill all momentum; low tyre pressure "should keep benefits across multiple surface types including bare rock, mud", with "more severe speed limit punishments + more vague handling"; the sound in the cab after the test bench of their own pump project; a rhino that sounds like one, and a giant white one for the tank: "pick on someone your own size!"; "codrivers should angrily bang on the hood or roof when you drive too fast"; "self recovery if you flip", with a winch point of one's own choice on the vehicle.

## 5. House rules

- Plain JavaScript modules, no build step, no packages. Three.js 0.188 is in `vendor/`.
- Little code, compact, few files. Comments say in plain English why a number has its value. Texts in the game are short. The truck is "she".
- Assets: only what is here, all CC0 or public data, plus the owner's engine recording. Ask before downloading anything else.
- Photographs, manuals and other people's 3D models are for measuring only. They never go into the game or the repository.
- An AI cannot hear the game. Measure sounds, say that it was only measured, and let the owner listen.
- Look at your own pictures before you call something good.

## 6. Checks

**Begin here, after every change:** start `serve.py`, then `node tools/quick.mjs 8093`. In little more than a minute it says whether the game can be played, with a link or a list of what is wrong; what does not get past that nobody needs to look at. Then it goes on with the checks that say most about what you have changed, some five minutes, and names what they cannot say (3.79). Commit when both are good. The whole list below runs once before something goes online, not after every change.

Start `serve.py` first. The scripts in `tools/browser/` open a hidden Chrome and put pictures into `tools/browser/out/`, which Git ignores.
Each stops after 110 s (300 s on Windows) unless `LIMIT` says otherwise. Run one or two at a time: on the Mac, seven at once brought everything to a stop.

**All of them before a release:** `TOUCH=1 node tools/suite.mjs 8093 3` runs the whole list (523 on 28 December, 8.5 hours of work, more than an hour with six at once) and makes the map of who runs what anew, which the quick way needs, three at a time, and says at the end what to look at; `node tools/suite.mjs 8093 2 'plain-*' day` runs only some. On the Windows PC two runners side by side (`HALF=1` and `HALF=2` before the command) take about 40 minutes. What fails there runs again alone before anybody looks for a mistake: checks in real time (`padplay`, `deckplay`, `mates`, `teachbreak`) lose their way on a busy PC. A check that asks whether she moves looks at `G.truck.p`: `G.pos` is refreshed only every half second, and two checks failed over that for days. Known, and left as they are: `road-lap` (one player who steers late in real time gets round in most runs, not in all, the same in build 2026.12.26.1), `guide-arrow` (the Discovery and trial 9), `sand-out-90` (the short Defender in 14 of 16 places), `node-village-disco` (somebody in the village stands 21 cm from the bodywork). A new check goes into the list in that file, and it has to say `ok` or `BAD` at the beginning of a line for each thing it has looked at: one that says neither counts as BAD.

| Command (`B` = `tools/browser`) | What it looks at | Good is |
|---|---|---|
| `node tools/quick.mjs 8093`, or with a commit behind it; `RUNG=1` or `RUNG=2` for one half, `PLACES=andes,yard`, `SHOW=1`, `SHOTS=1`, `AT=<how many at once>` | Whether the game can be played, and then whatever says most about what has changed (3.79) | "It can be played", and "Good, as far as these checks can say" |
| `node --expose-internals tools/touch.mjs changed <commit>` | What has changed since then and which checks one would run, without running them | |
| `node --expose-internals tools/lint.cjs` | Names that are defined nowhere, and a comment in the middle of a line that switches off the code behind it. That happened three times, once in a version that was almost out | "all good" |
| `node tools/test_physics.mjs` | The truck in every section, trees, the tank's steering, what the automatic reckons with, without a browser | 25 times ok |
| `node tools/test_crews.mjs <sabah, plain, andes or gulf>`, or parts of it: `place`, `day`, `hit`, `cost` | The people of the convoy without a browser: where everybody stands wherever she is set down, a drive through the whole chapter (nobody is hit, stands in the way, jumps in sight or is left behind), and somebody who steers at every single one of them. `node tools/browser/crews.mjs <port> [cost, back]`: calls and triangles, and everybody back in place after [R] |
| `node tools/test_gait.mjs`, or its parts `steps`, `errands`, `feet`, `folk`; `TELL=1` prints every number. `node tools/strip.mjs <folder> [side,front,back,who,land,story]` draws the same as rows of twelve pictures | How the people walk and run (3.73), without a browser, on the body as the shader draws it: whether a boot slides while it carries, steps a second, how high the body goes, the knee, boots in the ground, turning round, starting and stopping | "all good", half a minute |
| `node tools/test_caravan.mjs <sabah, plain, andes or gulf>`, or parts of it: `slots`, `pose`, `day`, `back`, `reset`, `rates`, `cost`, `field`, `takes`; `SEED=<n>`, `BARE=1`: without the recorded drives, `MINUTES=<n>` in place of the hour of `takes`, and `SHOW=1` for a line every ten seconds of who is where | The convoy without a browser: every slot against the land, trials, set-down places, rails, raft; rails against settled trucks; somebody drives the whole chapter, turns back, presses [R]; 20, 60 and 144 pictures a second | all ok, a minute or two each; run it after every change of land, trials or `waits.js`, and `node tools/make_takes.mjs <chapter>` before it if the takes no longer fit |
| `node tools/test_caravan.mjs <sabah, plain, andes or gulf>`, or parts of it: `slots`, `pose`, `day`, `back`, `reset`, `rates`, `cost`, `field`, `undo`, `cut`, `finish`, `edge` (Andes only: nobody squeezes past her on the broken edge), `watch`, `line`, `turns`, `blow`, `takes`; `SEED=<n>`, `BARE=1`: without the recorded drives, `MINUTES=<n>` in place of the hour of `takes` and the six of `watch`, and `SHOW=1` for a line every ten seconds of who is where | The convoy without a browser: every slot against the land, trials, set-down places, rails, raft; rails against settled trucks; somebody drives the whole chapter, turns back, presses [R]; 20, 60 and 144 pictures a second. What two testers found: [R] all along the chapter, short cuts, the twelve metres behind every finish, standing behind every trial at 4, 13 and 27 m, somebody behind her on every road, turning round anywhere, what a blow costs | all ok, three to five minutes each; run it after every change of land, trials or `waits.js`, and `node tools/make_takes.mjs <chapter>` before it if the takes no longer fit |
| `node B/caravan.mjs 8093`, or one part of it: `start`, `jam`, `reset`, `gate`, `raft`, `cost` | The same in the page: everybody there on the first page, through the lane and into one of them, [R], the gate of Tanzania, the morning in the Mitchell, draw calls and triangles | all ok |
| `node tools/make_many.mjs check` | The bodies of the convoy (`assets/many/<year>.bin`) against the trucks of today | all ok, half a minute; BAD after any change of body.js, disco.js, ninety.js or kit.js: run `node tools/make_many.mjs` (some six minutes) |
| `node B/many.mjs 8093`, or one part of it: `start`, `drive` | How they are drawn: calls and triangles at the four starts, ahead and behind, no new shader on the way, no white squares, no two alike | all ok |
| `node tools/test_doors.mjs [sabah, plain, andes or gulf]`, or parts of it: `body`, `many`, `people` | The doors without a browser (3.70): only the door swings, the opening is free, nobody sees the ground through her, the seat stands in the opening, hips on the cushion, boots on the floor, knees clear of the wheel, hands at it, heads under the roof; the same for the baked trucks and what they cost; three minutes of the convoy's people: nobody stands in an open door or leans through a pane | all ok, some two minutes for all four |
| `node B/doors.mjs 8093`, or one part of it: `mine` (KIND=110, 90, disco), `column` | The same in the page: shut doors cost no drawing call, your co-driver gets out and in, one sees who drives, a window that is wound down is gone, whoever leans in has a way in | all ok |
| `node tools/test_yard.mjs [kind]` | The same along every way of the free roam: climbs, both bridges, circuit, whoops, jump, bog; and that the yard outside its three slow lanes is what it was, to the last bit | 34 times ok; a truck that goes over in the whoops at 40 km/h now and then is not a fault |
| `node tools/test_slow.mjs yard`, then `plain`, or parts of it: `twist`, `walls`, `round`, and in the yard `logs`, `rut`, `roll`; and vehicles; `wet` for the plain after rain | The slow places (3.17) as tables: with and without lock and low range, at 4, 8, 15 km/h and with a run-up; every wall alone and on the cable; the ways round. All of it takes some 20 minutes | "all good" |
| `node B/slow.mjs 8093`, or one part of it: `pan`, `step`, `wall`, `twist`, `logs`, `steep`, `weak` (KIND=110), and `real`, `real2`, `real3` | The same places in the page, played by somebody who does what the screen says and no more (`person.mjs`); the last three play the untouched page in real time, and take one to four minutes each | "all good" |
| `node tools/test_crag.mjs`, or its parts `ledges`, `rocks`, `thin`, and vehicles; `print` for the whole table of the rocks | Ledges and boulders (3.25): everybody up without hopping; over a low stone, aside from a high one, stopped only square on, damage by the square of the speed, never hung up on one | 8 times ok |
| `node tools/test_sound.mjs` | Random driving through the sound thread, and the tank's belts | 5 times ok |
| `node tools/test_din.mjs`, or its parts `play`, `ear`, `sound`, `set`, `men`, `rules` | The noise of the convoy and its radio: the table of lines and what the voice program is told; what the sound thread gets at the jam; loudness, sides and cost of thirty trucks; the sound of the set; how high and how loud sixteen men shout, one guide in bursts, five who push in time, the roar when a truck comes free, the winch, the ford; half an hour of who may speak when | "all good", some two minutes |
| `node tools/test_radio.mjs <sabah, plain, andes or gulf>`, or parts of it: `drive`, `why`, `home`, and for Sabah `foot`, `loud`, `vols`, `cues`; `SHOW=1` prints every line with its reason, `SEED=<n>`, `TREE=<folder>`: with the rules of another copy | The radio without a browser (3.68): somebody drives the whole chapter with stops and without, and every line is written down with the moment and place it began, how much of it was said, and why; each reason by itself; the evening at the last camp, and nobody speaks of it at the trial he goes back to; the sets of other trucks on foot; how far the voices stand in front of everything else in twelve scenes; the four volumes; the cues of 1994 break nobody off | "all good", some twenty seconds a chapter, `loud` a minute or two |
| `node B/radio.mjs 8093`, or parts of it: `sabah`, `road`, `andes`, `gulf`, `sliders` | The same in the game: whole chapters with the keys, in the time of the game; the sliders of the pause page with mouse and keys, what one hears of them, that they are kept, five sizes of window. `SCORE=<metre>,<seconds> OUT=<folder>` keeps what the page tells its sound thread, and `node tools/radio_sample.mjs <that file> <sound.mp3> [plain, high, north]` makes a sound of it | "all good", one to four minutes a chapter |
| `node tools/test_sides.mjs` | Every voice of every land: what is on the right is heard on the right (What one hears, put right) | one ok |
| `node tools/test_ears.mjs`, or its parts `ground`, `marks`, `balance`, `sky` | Snow, ice, salt, gravel and grass differ; tick, slip and stamp; nothing important is drowned and nothing small too loud; the wind of the pass, the wind of speed, cicadas before the rain (What one hears, put right) | "all good" |
| `node B/cost.mjs 8093 pc "1,200" "2,370" "5,890" "7,1120"` | Time for a frame, graphics card included | No slower than before your change |
| `node B/costs.mjs 8093 "1,200,0"` | What each part of a frame costs | |
| `node B/still.mjs 8093 x "1,200" "4,700"` | Light on the ground stands still while driving | Under 2 % differ clearly, under 0.5 % strongly |
| `node B/flick.mjs 8093 x "parked:1,200" "creep:1,200" "glide:4,700"` | Popping and sparkling | pop 0, 0, 56 and spark 1.3, 2.0, 11.4, or less |
| `node B/dash.mjs 8093 dash "1470,745" "1024,640" "1280,800"` | Nothing on the screen lies over something else | 4 times ok for each size |
| `node B/panels.mjs 8093 1024 640 panels` | Menus in a small window | `wide false` everywhere. The pause list may scroll |
| `LIMIT=200 node B/learn.mjs 8093 0 7`, then `7 14` | A beginner takes the practice drive with real keys | 14 times ok, each with the name of the lesson |
| `node B/teachbreak.mjs 8093` | Leaving, skipping and pausing it at bad moments | "all good" |
| `node B/crawlkeys.mjs 8093` | Crawl throttle and pause menu | 11 times ok |
| `node B/winch.mjs 8093` | Every way to start the winch, keep it running and stop it | 17 times ok |
| `node B/score.mjs 8093` | The climb counts even if the Dutch are left lying | ok |
| `node B/pad.mjs 8093` | A simulated gamepad: the sticks | Values in between, not only 0 and 1 |
| `node B/padplay.mjs 8093 menu`, then `wheel`, `crew`, `foot`, `lesson` | The whole game with nothing but that gamepad | 17, 11, 12, 8, 9 times ok |
| `node B/deckplay.mjs 8093 menu`, then `wheel stick`, `crew foot`, `lesson` | The same as a Steam Deck that sends keys | 13, 27, 17, 6 times ok |
| `node B/vehicles.mjs 8093` | Each vehicle drives, winches, lays ladders | 8 times ok for each |
| `node B/walk.mjs 8093`, `outside.mjs` | Walking and working outside while he works | 9 and 18 times ok |
| `node B/side.mjs 8093 level`, then `slope`, `bog`, `orders`, `roll`, `drive` | The co-driver out on her side | "all good" |
| `node B/damage.mjs 8093` | Dents and lost parts: none from driving, some from a tree, many from a roll, all repaired at the next start. With the tank also: her armour stays straight and closed | 15 times ok, 19 with the tank |
| `KIND=scimitar node B/timber.mjs 8093`, then `KIND=110` | Trees that go over: thin ones before the tank, none before a truck, ferns before both; all stand again at the next start | 8 and 4 times ok |
| `node tools/test_litter.mjs`, or its parts `shapes`, `places`, `feel`, `fair` | What lies and grows on the ground, without a browser: sound shapes, the same every time, nothing hard near a way, a course or the convoy's round, stones that lift a wheel, three trucks aimed at the highest of them at 30 km/h | "all good"; `fair` takes a minute |
| `node B/litter.mjs 8093`, or its parts `cost`, `rules`, `first`, `yard` | The same in the browser: at most 8 calls and 60,000 triangles more, no work while nothing moves, stones jump, branches break, a start puts it all back, a beginner off the road, and in the log yard and on the trail nothing is felt. `rules` also with `KIND=scimitar SECRET=1` | "all good" |
| `node B/dutch.mjs 8093` | The Dutch truck whichever way it lies: hook on the high side, one pull, hook off in time; dragged back when it lies the wrong way round | 18 times ok, 21 with the tank |
| `node B/again.mjs 8093` | Bog, bridge and river: failed, she is set down in front of it; the offer to be taken across; 10 points | 25 times ok |
| `node B/chapters.mjs 8093`, or one part of it: `first`, `learn`, `sabah`, `andes`, `old` | The order of the years with real clicks: a visitor lands in Tanzania, takes the practice drive and comes back, goes over to Sabah, to the log yard and back, and to the Andes and back | "all good" |
| `node B/pages.mjs 8093`, or one part of it: `load`, `first`, `keep`, `pause`, `end` | The pages round the drive (3.43) at 1280 x 720: the still and a bar that never goes back; all of the first page fits, nothing moves when one chooses, arrow keys; a day that goes on in Sabah, the Andes and Australia, and broken entries that stop nothing; lists, numbers on the maps, the button that asks; the end of the Andes | "all good" |
| `node B/garage.mjs 8093` | The way to the hidden vehicles | 9 times ok |
| `node B/mates.mjs 8093 her`, then `blond` | The three of the crew: choosing, remembering, who drives, every truck, ladders, out on the side | "all good". The crew's own checks take `WHO=her` or `WHO=blond` |
| `node B/stills.mjs 8093`, or a name behind it: `plain`, `sabah`, `andes`, `australia`, `yard` | Takes the stills of the loading pages and the small pictures of the years from the game's own first pages and puts them into `assets/stills`. Run it whenever a first page looks different | "all good", each under 45 kB |
| `node B/bar.mjs 8093 3` | How the time of loading is shared out among its steps, chapter by chapter: the lines for `SHARES` in `src/map.js` | A quiet computer |
| `node tools/make_sheets.mjs check`, or with chapters behind it: `sabah`, `learn`, `andes`, `australia`, `plain` | The maps of the loading pages against the land as it is now: every road, number and name, the colours of the ground | "all good", a minute. BAD after a change of the land: run it without `check` |
| `node B/loading.mjs 8093`, or one part of it: `place`, `dot`, `late`, `without` | The six loading pages with the game held back, in three sizes: the map in the same place in all of them, no name over another, the dot on the road and where the bar is, the line for a first start, what is left without a map | "all good", some two minutes |
| `node B/portraits.mjs 8093`, or with a folder and `blond` behind it for one of them | Takes the three small portraits of the first page from the game's own figures and puts them into `assets/crew`. Run it whenever a figure has changed | "all good", each under 15 kB |
| `node B/hang.mjs 8093` | The bare logs of the bridge | First picture: she lies on the logs, not through them. Then the script reverses: sometimes the winch saves her, sometimes she tips into the gully (3.5) |
| `LIMIT=460 node B/day.mjs 8093` | A robot drives the whole day | Reaches camp, points in every row. The robot is rough: condition 0 is normal |
| `node B/climbs.mjs 8093` | The last climb, seven times | Up nearly every time, rolled back 0 m. About 95 points in 7 minutes if she stays upright, 25 if she tips over twice |
| `PORT=8093 node B/play.mjs bog river` | Single sections; the names are in the file | |
| `PORT=8093 node B/g3.mjs name "ruts=at(1,200)"` | A picture from anywhere: section, metre | |
| `node B/yard.mjs 8093` | The free roam from the menu and back, with keys: climbs, bridges, ford, bog, ladders, winch, rescue, jump, whoops, on foot over the bare logs | "all good" |
| `node B/cab.mjs 8093` | What one hears in the cab, rendered in the page with the real recording: against the numbers of the owner's pump bench, thumps at idle, gears, ground, wind, an open door, fades, no clipping | "all good". The version before this one: 8 BAD |
| `node B/hours.mjs 8093` | The day and the night of the free roam: clock, sliders, Hold, lamps in the dark, nothing of it on the trail | "all good" |
| `node B/mud.mjs 8093`, or one part of it: `soils`, `dry`, `water`, `start`, `cost`, `roof`, `layers` | What sticks to her (3.26): the colours of black soil and red road and which lies on top, drying in the sun and at night, the ford, three minutes of rain, a new start, no work while nothing happens, the roof after a fast run into the bog | "all good" |
| `node B/grain.mjs 8093`, or one part of it: `her`, `dutch`, `convoy` (`KIND=110` and so on) | Rain, wet and dry mud, dust and snow from 1, 3, 8 and 26 m in a low sun (3.80): no squares of two by two, no point that stands out alone, nothing that jumps while the eye moves by a third of a pixel, no grain in dust. Pictures of each in `out/` | "all good". The version before it: 14 BAD at least |
| `node tools/test_talk.mjs` | Who may speak at the bottom edge and when, and what the slip says about the points (3.42), without a browser | "all good" |
| `node B/screen.mjs 8093`, or one part: `slip`, `card`, `keys`, `first`, `pale`, `prompts`, `learn` | The driving screen (3.42) in all chapters: slip and stamp, card, keys that step back, contrast on snow and salt | "all good" |
| `node tools/test_up94.mjs`, with vehicles | The whole way up of 1994 without a browser, driven by somebody careful: the eye is behind her whenever she rolls, leaves that place once, for the rescue, never goes through the banner; the Dutch lie on ground that holds a truck (3.72) | "all good", 45 s for each vehicle |
| `node tools/test_crossing.mjs`, or parts of it: `ground`, `over`, `beside` (`KIND=110`, `KMH=20,50`, `SHOW=1`) | The two level crossings of 1994 and the rails anywhere else (3.84), without a browser: level and nowhere a kerb, the bank under the whole line; each truck over both of them from both sides, from a walk to 65 km/h, and over the rails beside them: does a tyre go into a rail, how hard is it, how long is she in the air, does she lean | "all good", some three minutes |
| `node tools/test_horn.mjs`, with a folder it writes the sample there | The horn of the train (3.84) against what was measured on its engines: note, overtones, how fast it speaks, beat, a train that goes by, the signal, the echo, how loud beside a truck at full throttle, what it costs | "all good" |
| `node tools/test_edge.mjs`, with vehicles and how many drives, for example `110,disco 10` | The broken edge: how wide it is, and four kinds of hands, twenty times each: whoever keeps right gets past, whoever does something gets out again, whoever sleeps goes down | "all good", some three minutes for each vehicle |
| `node tools/test_stars.mjs` | The night sky (3.33): 58 known stars, planets on known dates, how high things stand over each country, and whether what your co-driver says about it is true |
| `node tools/test_ice.mjs` (`KINDS=disco`, `SHOW=1`) | The ice of the brook (3.80): white ice never gives way, black ice cracks and then breaks into pieces, she gets out again, both ways of the card pay as they did, your co-driver warns in time | "all good" |
| `node B/train.mjs 8093`, or some of its views: `mouth`, `under`, `deck`, `cross`, `beside`, `nose`, `tail`, `side`, `door`, `diner`, `bogie`, `afar`, each also with `-dusk` or `-night` | Pictures of the train and the viaduct of 1994 (3.82) as large as the owner's screen, what each of them costs, and how long making them takes | somebody has looked at them |
| `node tools/test_puesto.mjs` without a browser; `node B/horizon.mjs 8093`, or one part: `andes`, `plain`, `sabah`, `australia` (`SHOTS=1`: pictures) | The house on the puna and its pens (3.84): no hole in a wall, nothing seen from behind, near and far as large as each other. The horizon of every chapter: what is far off may not jump when the eye moves by 20 cm, and in the Andes nothing one could see is left out | `ok` in every line |
| `node B/down.mjs 8093` (`KIND=110`, `90`, `wildcat`, `scimitar`), or one part of it: `way`, `bowl`, `zigzag`, `brook`, `train`, `salt`, `stop`, `look`, `map`; `node tools/test_descent.mjs` without a browser | The way down (3.35): the whole road, each trial driven well and badly, cards and help, the camera beside the road, both maps | all good |
| `node tools/test_gorge.mjs`; `SHOW=1` for the worst places | The broken rock of the cleft without a browser (3.80): nothing of it hangs free, both ends lie in the ground, the ground before it is flat, it keeps out of her way, and it is drawn whole as far as one sees a hand's breadth | all good, half a minute |
| `node B/snow.mjs 8093`, or one part: `tracks`, `coat`, `fall`, `bank`, `cap`, `shed` | Snow (3.37): fresh snow is untouched, a tyre presses its track into it and it is still there when she comes back; the bowl packs the treads and cakes on her, the dry road clears them; the button says snow, a minute of it turns land and roof white; into the first hairpin at 22 to 40 km/h; the thick snow on her, how it grows, what it costs, how it slides, falls and thaws | all good |
| `node B/menus.mjs 8093`, or one part: `plain`, `sabah`, `andes`, `say`, `day` | What is to be heard in the menus, where the subtitles stand, the time of day in the pause page | all good |
| `node B/andes.mjs 8093` (`KIND=110`, `90`), or one part of it: `road`, `short`, `foot`, `heat`, `rules`, `start`, `more` | The Andes (3.32): thin air, the broken edge, the hairpin, snow and ice driven well and badly; straight up with the wheels and then with the ground anchor; the four mountains from the pass; foot flat down until she boils; which way she stands after a fall, anchors never beyond the edge, cards in time and once more; page, screen and the edge of the land; whether the camera beside the road sees her everywhere, a second setting of the anchor, the anchor by hand, ten minutes from morning to sunset, the best climb on the page. The numbers are meant for the three trucks: the tank is slow in the hairpin and quick in the snow. Half a minute to a minute and a half a part | "all good" |
| `node tools/test_calls.mjs [vehicle] [drivers]`, `node tools/test_aloft.mjs` (Node); `node B/grass.mjs 8093` (`KIND=110`), or one part of it: `up`, `calls`, `eye` | The tall grass of 1986: drivers who only do what is called, and deaf ones; the stop, the way up on the roof and down again without a jump; how much one can see in there |
| `node B/sea.mjs 8093` (`KIND=110`, `90`, `wildcat`, `scimitar`), or one part of it: `gate`, `leap`, `again`, `lift`, `carry`, `beach`; `node B/whole94.mjs 8093` (`KIND=110`, `90`, `PAD=1`, `GRADE=medium`, `SHOW=1` for all that is said) | The end of the road of 1994: through the two flags on the salt, over the last dune into the sea, the film, the page, [R], from the coast to every trial and back, a kept day that lacks only the sea, along the beach; and the whole chapter in one go, from the first [W] behind the dead truck to the last page | "all good"; the whole of it takes three to four minutes |
| `node B/arrive.mjs 8093`, or one part of it: `camp`, `darwin`, `steps`, `pass` | Places one arrives at: the camp of Sabah is made in time, seen in time and gone at the next start; nobody sees Darwin come; footprints; the trucks on the pass answer once | "all good" |
| `node B/sabah.mjs 8093`, or one part of it: `flags`, `bridge`, `dutch`, `climb`, `edge`, `seen`, `light` | The day in Sabah as one piece: flags dry and out of the way, what the corner says, the small map; bare trunks pay little, three loads bring the star; no tree by mistake before the Dutch, and three seconds to look at them; what the screen asks for on the last climb; no black picture beside the trail; nothing hides your co-driver at work; the sun moves only where there are no shadows | "all good", one to two minutes a part |
| `node tools/test_mud.mjs`, or its parts `bog`, `ruts`, `climb`, and vehicles | Soft tyres in the mud of Sabah, without a browser: a little further on the wheels, and no more | "all good" |
| `node B/pane.mjs 8093` | The windscreen: rain, dew, mud, wave, wipers, washing, no rain in the cab, blades that stay on the glass, the rain button | "all good" |
| `node B/windows.mjs 8093` (`KIND=disco`, `90`, `wildcat`, `scimitar`) | The other windows: dry and no work when it is dry, drops and tracks in the rain, streaks at 30 and 60 km/h, splashes from a ford, a faint trace afterwards, dust and mud of her flanks, washed clean, wet for whoever gets in. `SHOTS=1`: the driver looks ahead, left, right and back in each of these | "all good" |
| `node tools/test_road.mjs`, or its parts `same seam line`, `verge`, `edge`, `black ford wall`, `lap`, and vehicles | The road to Burundi without a browser: the plain unchanged to the last bit (but for the waterhole and the step),  no step in the land beside the road, three trucks from the gate to the banner in one go, nobody on the roof for leaving the road, nobody out through the thicket. `lap` also lets somebody drive it who steers late. `black`, `ford` and `wall` print times and speeds only. All of it takes ten minutes, so take it in parts | "all good" |
| `node B/road.mjs 8093`, or one part of it: `drive`, `rules`, `cards`, `cable`, `rough`, `lap`, `keep`, `free` | The long stage with the keys: from the camp to the sheet (`KIND=110` for another truck), failing and trying again, the cards and what is said, the cable on the wall, somebody who steers badly, the last lap in real time on the untouched page and by five late drivers, its short cuts, the waves that smooth tracks, the day that is carried on and how it ends, the free roam | "all good" |
| `node B/cost91.mjs 8093` | What a picture costs at fourteen places of the long stage, five of them at the lake, beside three of the forest. `SHOTS=1` takes pictures as well | No place dearer than the forest |
| `node B/beats.mjs 8093`, or one part of it: `order`, `first`, `again`, `evening`, `lake`, `lap` | What makes 1991 flow: the arrow crosses the river once; one thing at a time in the first minute, the edge of the rain, the stop before the sand; back to the flags; the evening at the gate, with a key and without; the lake to oneself, also for somebody who comes fast; the last lap's card before its clock | "all good" |
| `node B/plain.mjs 8093`, or one part of it: `pages`, `ground`, `rules`, `dutch`, `convoy`, `trials`, `trials2`, `first`, `first2`, `first3` | The savannah: its first page and map, the sky at four hours, black soil dry and wet, sand with hard and soft tyres, river, granite, special task, dust, the rescue, the convoy's round, every trial driven and won, the photographer's pictures, the gate, the thorns | "all good" |
| `node tools/test_grade.mjs` (`SHOW=1`: every step) | The pilot that picks how many lines are drawn (3.69), on some forty made-up computers, with the card's clock and without, at 60 and 143 pictures a second: a load that comes and goes, a slow script, stalls, another program, a browser that saves the battery | "all good" |
| `node B/sharp.mjs 8093`, or one part of it: `size`, `pilot`, `words`, `round`, `shaders`; `real` on a quiet PC | As many points as the screen has on ten screens, the pilot in the page, what the pause page says, the look round in nine pictures, and no shader made after Drive in any chapter (3.69). `real` lets the card really work for ten seconds | "all good" |
| `node tools/test_rear.mjs [sabah, plain, andes or gulf]` | Her mirrors without a browser (3.80), of all four trucks that have some: things behind her stand on each glass where the look of whoever drives meets them, the road in the middle, her flank at the edge; from outside it is the glass as it lies; an open door takes its mirror along | "all good" |
| `node B/rear.mjs 8093`, or one part of it: `glass` (with `KIND=`), `state`, `lands`, `cheap`; `cost` on a quiet PC; `SHOTS=1` for pictures | Her mirrors (3.80): a red ball behind her stands in each of them where it belongs, an open door turns its mirror with it, one that is torn off shows nothing; after a small picture everything is as it was, the notes do not change it; something in all of them in every chapter and no shader made on the way; fewer on Medium, none on Fast | "all good" |
| `node B/stutter.mjs 8093 sabah 150`, then `andes`, `plain`, `australia` | No check but a measurement: every picture of a drive in real time that took longer than 25 ms, and why: garbage, shader, script (which function), card, driver, or another program. `HEAP=1` says who leaves how much behind | Nothing else running, or most of the causes are the others |
| `node tools/test_flat.mjs`, or its parts `rock`, `ledge`, `pull`, `ride`, `turn`, `top`, `lap`, `slalom`, `heat`, `gone`, and vehicles | Hard tyres against soft ones, without a browser (3.30): prints the table there, and says whether soft is still better at everything slow and worse at everything fast. All of it takes six minutes | "all good" |
| `node B/flat.mjs 8093`, or one part of it: `hot`, `offer`, `cost`, and vehicles | The same in the game: heat, warnings, bang, rim, the wheel that is changed, two spares, what your co-driver says where. `SOFT=1` before any browser check or `test_slow.mjs`, `test_road.mjs line`: with the air let out | "all good" |
| `node B/sand.mjs 8093`, or one part of it: `table`, `out`, `ways`, `person`, `real`, `key`, `price`, with vehicles behind it (`disco,110,90,wildcat,scimitar`) | The wide river and the air in the tyres (3.12): how far everybody gets on hard and on soft tyres from a stop and at 20 to 70 km/h, the ways out from everywhere in the bed, the whole way over with ladders or cable, somebody who does what the screen says, the untouched page in real time, what soft tyres cost on firm ground. All of it takes a quarter of an hour, so take it in parts | "all good" |
| `node B/feel.mjs 8093`, or one part of it: `dust`, `grass`, `bush`, `forest`, `yard` | Dust from spinning, locked and landing wheels, none in the rain, what a thick cloud may cover; the lane in the grass, how it stands up, how little is sent; a bush clipped, driven over, broken off, the thicket; ferns and red dust on trail and yard | "all good" |
| `node tools/test_convoy.mjs`, or one part: `parked`, `close`, `over`, `people`, `river`, `nose`, `laps`, `worn`, `race` | The convoy with something in its way: it passes, or waits, and touches nothing | "all good" |
| `PORT=8093 node B/crew/slopes.mjs`, then `trial`, `plain` | The co-driver on sixty random walks up and down the real ground: knees above it, boots on it, hips never on his heels | 3 times ok |
| `node tools/test_guide.mjs`, or its parts `net`, `goals`, `steady`, `drive`, and vehicles | The way to go without a browser: the net of all three maps, from every trial to every other, the turns one hears, and real trucks that follow the arrow, a fifth of a second late | "all good" |
| `node B/guide.mjs 8093`, or parts of it: `arrow`, `held`, `back` (`KIND=110`), `first`, `page`, `real`, `signs`, `yard`, `cost` | A driver who sees nothing but the arrow, from the start to every trial and back to the gate; what a newcomer sees and hears; the clicks and the key; the untouched page in real time; what the signposts say and where they stand; what it costs | "all good" |
| `node tools/test_plains.mjs` | Animals and wind of the savannah: no bad numbers, silence when it should be silent, no louder than the forest; the photographer's camera; the surf beside the river | 8 times ok |
| `node tools/test_north.mjs`, or its parts `calls`, `hours`, `order`, `creek`, `boat`, `small`, `menu`, `clicks`, `same` | The sounds of 1986 without a browser: every call measured and set beside what others have measured on the real animal (`TELL=1` prints the table), loudness and cost hour by hour beside Tanzania, who begins when, frogs where the water is, the outboards from idling to stuck, the noises of the trials, no edges between blocks, and that the other three lands play the samples they played before (`BASE=<commit>`). `wav <folder>` writes pieces to listen to | "all good"; each part takes up to a minute |
| `node B/sky.mjs 8093`, or one part of it: `plain`, `yard`, `trail`, `road`, `real` | Nothing about the sky jumps (3.14): sixty numbers every tenth of a second over whole days with and without rain; `real` plays the first minute of the day and the rain button in real time, with keys. `SHOTS=1`: rows of pictures of a storm | "all good" |
| `node tools/test_right.mjs`, or its parts `table`, `bad`, `soft`, `land`, `hidden`, and vehicles | Righting her with her own winch, without a browser (3.22): from both sides and the roof, level and on slopes, trees at 10 and 20 m; what a bad choice does; [G] in time; twenty places on the plain for each truck. `table show` prints every run | "all good", some five minutes: run it in parts |
| `node B/right.mjs 8093`, or parts of it: `first`, `roof`, `bad`, `wheel`, `hold`, `pads`, `cost`, `learn`, `trail`, `yard`, `real` (`KIND=110` and the others) | The same in the page, by somebody who does what the screen says: under two minutes, no points lost; what your co-driver says to a bad choice; the spare wheel; [R], [Q] and a new start in the middle of it; a gamepad and a Steam Deck; the untouched page in real time | "all good" |
| `node B/dark.mjs 8093`, or parts of it: `come`, `drive`, `trees` | The night of Tanzania in the game: three hyenas come to the edge of the light, their eyes shine, your co-driver says so once, nobody touches one, by day there are none; vultures and nests | "all good" |
| `node B/studio.mjs beast 8093 5 night` or `clouds 8093 andes 13.2 LUMP=.36` | No check but two test stands: an animal from twelve sides, the clouds in rows with other numbers, each in ten seconds | a picture in `tools/browser/out/` |
| `node tools/test_herd.mjs`, or its parts `still`, `convoy`, `chase`, `creep`, `night`, `rain`, `leap`, `near`, `hyena`, `rhino`, `folk`, `photo`, and minutes | All animals of 1991 without a browser, three minutes for each situation: nobody who wants to go stands for longer than two seconds, nobody stays in a trunk, a rock or somebody else, spins, floats or leaves the land; herds are near the ways and let a slow truck come close; the rhino among real trees; whoever a truck chased is home again; pictures that are worth taking. `TOP=5` shows the worst moments | "all good", some two minutes on a quiet computer |
| `node tools/test_rhino.mjs`, or its parts `trail`, `net`, `out`, `turn`, `near`, `courses`, `tank`, `foot`, `spares`, and vehicles | The rhino at the border without a browser: her trail round trunks, houses, railway and people; what the last thorns hold; blows at 17 places and how often one ends on its side; nobody touched who stays inside, no course disturbed by any vehicle; the tank, people on foot | "all good", some ten minutes in all: run it in parts |
| `node B/rhino.mjs 8093`, or one part of it: `there`, `blow` (vehicles behind it), `foot`, `cost` | The same in the game: she is there and in sight at eight places, never jumps where one can see it, throws whoever leaves back, sooner the second time, the hole in the metal, a walker, the photographer, what she costs | "all good" |
| `node tools/test_village.mjs`, or one part: `plan`, `fence`, `hit`, `ease`, `sound`; vehicles and `s1` to `s3` (a third of the people) behind it | The villages without a browser: nothing on or near a way, no house in a tree, everybody has room; hedges hold her, on her wheels, and let her out again; a truck steered after every single one of them hits nobody; everybody finds home again, goes in when it rains; the voices. `hit disco s1` alone takes one to two minutes | "all good" |
| `node B/village.mjs 8093`, or one part: `cost`, `day`, `drive`, `rough`, `walk`, `hidden`, `real` | The same in the game: what it costs at sixteen places (`WEAK=1` on the small chip), rain, night and a new start, down the red road at two paces and with late hands, into every hedge, on foot into a yard, the hidden vehicles, the untouched page in real time | "all good" |
| `node tools/test_solid.mjs`, or its parts `list`, `hit`, `along`, `foot`, `home`; vehicles; and what: `hard`, `light`, `soft` or a name such as `pots` | The villages are solid (3.24), without a browser: a truck at every single thing from two sides at 15 and 40 km/h, with one line of what happened for each kind; along the walls at a flat angle; on foot; nobody left holding on to nothing, everything back later. `hit disco` takes some two minutes, `hit scimitar` four | "all good" |
| `node B/solid.mjs 8093`, or one part of it: `drawn`, `fall`, `foot`, `heap`, `cost` | The same in the game: nothing is drawn at the height of her body that neither holds nor gives way; fallen things are drawn where they lie, and a new start puts back every corner to the last bit; the heap in the yard as a person plays it; what it costs | "all good" |
| `node B/laps.mjs 8093` | Laps: the clock to a hundredth, sectors, best lap, ghost, cut corners, the map | "all good" |
| `node B/trackside.mjs 8093` | Posts, boards, signs, stumps: nothing in a way, falls and stands again, everybody fits under the banner | "all good" |
| `node B/standing.mjs 8093`, or one part of it: `draw`, `fall`, `roll`, `banner`, `rules`, `others` (`KIND=scimitar` as well), `trail`, `yard`, `first`, `real` | What gives way beside the road: one drawing call, every kind of thing struck at four speeds, drums, banners, points, when things stand again, somebody who steers late, and the untouched page in real time | "all good" |
| `node tools/test_water.mjs`, or its parts `ford`, `deep`, `stay`, `back`, `bed`, `dune`, `sound`; and vehicles | Deep water without a browser (3.29): the ford of the road untouched, how the lake takes her speed and how long she floats, that a dead engine neither drives nor steers, who can still be saved, that she settles on her wheels, whom the sand before the top of the dune holds. All of it takes four minutes | "all good" |
| `node tools/test_pins.mjs`, or its parts `numbers`, `doors`, `broken`, `files`, `tool` | The owner's notes on the PC's side (3.78), with servers and a folder of its own: eight who send at once to two servers, who may write and read, every way out of the folder, broken pictures, half a request, 60 MB, the game's own files to the last byte as before, the tool. The part `again` has to be named, because it opens a browser: a pin made by hand in each of the four chapters, and the same picture once more (`ONLY=andes`, `W=2560` for the size, `KEEP=<folder>` keeps pins and pictures) | "all good", half a minute; `again` three to six minutes |
| `node B/pins.mjs`, or parts of it: `plain`, `sabah`, `andes`, `australia`, `pages`, `later`, `near`, `away`; `SHOTS=1` for pictures | The notes in the game (3.78b) with real keys and a real mouse, and with a server and a folder of its own: the picture stays the same to the pixel, a click on her door, the ground, a truck and a man of the convoy, the sky and the display gives the right place and name, a note full of the keys that drive her, four pictures in the folder, back and on; first page, pause, cab, on foot, black screen, finish; without a server, a page that dies, mended and still wrong, Drive there; on a page like itch.io | "all good", a minute to a minute and a half a part |
| `node tools/test_stir.mjs`, or its parts `waves`, `legs`, `drift`, `cost`, `crocs` | The water round a truck that fords (3.80), without a browser: how high her bow wave stands and which way her wake goes at 4, 8 and 14 km/h, that it dies away and then costs nothing, whoever wades, foam in a current; and the two crocodiles of the black creek: on the bank, slid in in time, never near anybody, never in the air | "all good", some ten seconds |
| `node B/water.mjs 8093`, or one part of it: `sink`, `back`, `beach` (each with `KIND=`), `river`, `cost` (`WEAK=1 DPR=2`) | The same in the page: what your co-driver says and when, the lamps, the eye above the water, [R]; somebody who reads the line and then presses the key; no sand and no dust that comes down in water; the river of Sabah; what it costs | "all good" |
| `node B/finish.mjs 8093` | Turning the camera while paused, slow motion over the line at up to 70 km/h | "all good" |
| `node B/one.mjs "Trophy Years.html" one.jpg`, with `"#sabah"` or `"#andes"` behind it for the other chapters | The one-file version, opened like a double-click | All ok |

`KIND=90` (`110`, `disco`, `wildcat`, `scimitar`) before a command picks the vehicle, and `SECRET=1` opens the hidden ones. Run what concerns driving with all of them.

The game has a door for tests, `window.G`: `G.begin(2)` starts a section (0 road to 8 camp), `G.truck.place(s, d)` puts her on metre `s`, `d` to the
side, `G.run(5)` lets five seconds pass, `G.tap('KeyQ')` and `G.key.add('KeyW')` press keys, `G.S` is the state.

## 7. Learned the hard way

- The sun must not move while it throws shadows. It once followed the distance driven, and every metre dragged all shadows along. Now only
  colours and haze change with the distance (`S.far`).
- `python -m http.server` drops connections, because the game asks for more than 80 files at once. Use `tools/serve.py`.
- Sound starts only after a real click. Scripts must send mouse events (`click()` in `tape.mjs`), not call `click()` in the page.
- In the one-file version the sound thread must come from a `data:` address. Chrome refuses a `blob:` one there. `pack.py` does this. Everything else finds its files through an import map that the page writes for itself: since 25 December some files import each other, and addresses handed out one after another cannot do that.
- The trail is one grid: 0.2 m along, 0.16 m across, 161 points wide. The tyres feel it, dig into it, and it is also what you see. Change one and
  you change both.
- Physics runs about 240 steps a second, whole ones for every picture: a remainder left for the next picture is seen as judder on monitors
  faster than 60 Hz. The scripts step 1/60 s, so numbers from two versions can be compared exactly.
- What is drawn once and kept (the pictures of the plants, the reflections) is lost when the graphics driver starts anew, after an update or
  sleep. `webglcontextrestored` in `main.js` draws it again. Whatever else is worked out once has to be added there.
- She used to roll 40 m back down the last climb when the cable came off. The clay was not to blame, on her brakes she stands anywhere on
  it: the driver let go of the brake as soon as she moved. `idle` in `drive()` (`main.js`) now keeps the foot there.
- Keys pressed while the screen is black count afterwards. Before that fix, holding `W` too early did nothing.
- A `//` comment in the middle of a line swallows the code behind it, and nothing complains: that is how the axle twisters of the free roam went flat, the rescue on the trail stopped and the drops on the windscreen showed nonsense, each time in the very last edit, after the pictures had been looked at. Comments go to the end of a line; `tools/lint.cjs` finds the others. Run it, and look once more, after the last edit.
- A shadow map counts its texels from somewhere. While the sun moves that place has to be near the truck (`nail` in `shade()`), or every edge trembles.
- The ground gets wetter through the day (`wet` in the table at the top of `main.js`: 0.32 at the start, 0.9 at the Dutch truck, 1 on the last climb). A check at the default passed while the rescue had become impossible in the game.
- Test drivers steer by the clock of the PC. With five browsers at once the game runs slower than that clock, and they leave the road. Run a failed lesson again on its own before you look for a mistake.
- Things that come out of one random row (trees, plants) all move when the row gets one more number. Give what is new a row of its own.
- When several people build at once, look first whether the port is free, and read what `serve.py` says: on a port in use it stops at once, and what one then measures is somebody else's version. A server is stopped by whoever has started it.
- `git archive` leaves out what is not committed. Commit before building the upload.
- **A weak graphics card is taken away from the game when one order keeps it busy for some seconds** (Windows does that after two). It shows as "Context Lost" while loading, and on a strong card one never sees it. Whatever is painted once at the start has to be cut into small orders with a `flush()` after each (clouds), or painted bit by bit while the game runs (the Milky Way). Load every map once with `WEAK=1` before an upload.
- **A loop with a fixed end is written out in full by the shader compiler on Windows**, and nested ones take it seconds (the Milky Way: 2.7 s, and then 0.1). An end that comes from a uniform (`nine`) stops that; where speed counts more, only the outermost loop gets one.
- Look at pictures in full size, from the player's own camera, at every hour of the day. On small sheets I had passed grass that looked like popcorn, blocks glued to a wall and slopes that were black from four in the afternoon.

## 8. Release

```
git archive --format=zip -o ../sabah93-itch.zip HEAD index.html src vendor assets
py tools/pack.py "Trophy Years.html"
```

The first file is for playing in the browser on itch.io ("This file will be played in the browser" ticked, 1280 x 720, fullscreen button on).
The second is the download: put it into a ZIP, and run `one.mjs` on it first.

On the Windows PC, itch.io's own tool is signed in: `butler push <folder> andjel-games/trophy-years:html5 --userversion 2026.12.23.8`, with a folder that holds only those four things. Ask the owner before every upload, and look at the live page afterwards.

**The game page** has the new name, cover and look since 26 December 2026, and since that evening the address andjel-games.itch.io/trophy-years; the old one, /sabah-93, leads there. Page `#14110d`, behind the text `#1a150f`, text `#e9dfcc`, headings `#f4e9d2` in Rokkitt, links `#eca43a`, buttons `#d9822b`. itch.io does not scale the picture behind "Run game": it has to be 1280 x 720, the size of the game's window. Screenshots only show when the theme says "Sidebar". The pictures and the texts lie in the folder `itch-trophy-years` beside the working copies on the Windows PC, and `make.py` there makes the pictures anew. The text names the chapters, so it changes when one is added.

The game shows the names of real people on the door, and the badges of Camel Trophy, Land Rover and Defender, which are trademarks of others. The README
says that this is a fan project. No licence has been chosen for the code or the engine recording.
