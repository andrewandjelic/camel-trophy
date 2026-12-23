# Handoff

State on 22 December 2026. So far the game was built on a Mac (Apple M2, 16 GB). This file is what a new session on
another computer needs: how to start, what is where, what comes next and how to check it.

**In short:** the game is playable from start to camp. `main` is what players have now. `next` is newer and better, passes
every check below, and only waits to be released. Four pieces of work are unfinished and sit on branches of their own.

## 1. Start on a Windows PC

You need Git, Python 3, Node 22 or newer, and Chrome or Edge. There is nothing to install in the project.

```
git clone https://github.com/andrewandjelic/camel-trophy.git
cd camel-trophy
git fetch ../sabah93-handoff.bundle "refs/heads/*:refs/heads/*"
git switch next
py tools/serve.py
```

The `git fetch` line brings the branches from the handoff file. Leave it out if GitHub already has a branch called `next`
(then `git switch next` finds it by itself). The game is at <http://localhost:8093>. In a second terminal:

```
node tools/test_physics.mjs
node tools/test_sound.mjs
node tools/browser/cost.mjs 8093 pc 1,200 2,370 5,890 7,1120
```

The last one says which graphics card draws the game and how many milliseconds a frame takes at 2367 x 1200. The M2 needs
18, 16, 12 and 17.

**Nothing here has run on Windows yet.** These things were prepared for it, so look there first if something fails:

- file types: `serve.py` and `pack.py` do not trust the Windows registry, where `.js` can be plain text
- line endings: `.gitattributes` keeps every text file as it is in the repository
- `tools/browser/cdp.mjs` looks for Chrome, then Edge, in the usual folders. `CHROME=<path>` overrides it
- on a PC with two graphics chips, Windows may give Chrome the slow one: Settings, Display, Graphics, add Chrome, "High
  performance". `cost.mjs` shows which one is in use

`PORT=8100 node …` works in Git Bash. In PowerShell it is `$env:PORT=8100; node …`.

## 2. Branches

| Branch | What is in it | State |
|---|---|---|
| `main` | What GitHub showed on 22 December, and what the public game page runs | Has the score bug fixed on `next` |
| `next` | Measured truck body, mud that is dark when fresh and dries lighter, rooster tails, new ground and jungle, progress bar for every job, score fix, one-file download, these checks | All checks pass. Release it, then make it `main` |
| `co-driver-at-work` | The co-driver gets out, carries the ladders, runs the cable, walks back and gets in | Works in all three jobs. Two flaws left, see 3.4 |
| `mud-and-water-sound` | New water and mud sounds, and the bench they were measured on (`tools/sound/`) | Runs. Somebody has to listen and choose |
| `truck-underside` | Measurements for everything below the floor | Numbers only, no code yet |
| `better-graphics` | More picture quality at the same speed, light worked out once instead of every frame | Being built on the Mac |
| `ink-notebook-ui` | The interface as an ink-drawn field notebook, faint until the mouse is over it | Being built on the Mac |

Do not start the last two again: they arrive as branches when they are done.

To work on several pieces at once, give each its own folder: `git worktree add ../ct-free-roam -b free-roam next`, and its own
port for `serve.py`. These touch the same files, so merge one before starting the other: free roam with better graphics
(`ground.js`, `jungle.js`), and the quick jobs 3.1 to 3.3 with the co-driver (`main.js`). The truck jobs 3.5 and 3.6 stay in
`body.js`, `kit.js` and `defender.js` and can run beside anything.

## 3. What comes next

The first three are small. Release after them, because players still have the old version. All of it was asked for by the
owner after playing. The numbers are decisions already thought through against the code, not yet tried.

### 3.1 A winch that keeps running

Asked for: double tap or long press switches it on, a short press stops it.

- Holding `T` or `G` works as today. A second tap within 0.4 s, or holding for more than 1 s, keeps it running after you let go.
  Say "Winch running. Tap T to stop." The next press of that key only stops it. The other key stops it too, then works while held.
- It must also stop by itself: on `S` or `Space`, on `Q`, when the driver gets out or is more than 7 m away on foot, when the
  winch is too hot, when less than about 1.5 m of cable is out, and at the end of the drum (38 m) when paying out.
- `main.js`: `tap()` gets the two keys, `drive()` computes `pull` and `out` from it. `pull` also decides there about the
  automatic hand brake (`idle`) and reverse. Gamepad buttons 5 and 4 do the same.
- Tell the player: the list under the message in `hud()`, the `#winch` panel, the lessons "Wind in" and "Unhook", the spoken lines
  that say "Hold T", the key lists in `index.html` (`#helpD`, `#keys`) and in the README.

### 3.2 A shorter last climb

Asked for: "a little bit shorter". It should stay as hard for every metre: same slope, same mud.

- `world.js`: steep part `between(1144, 1174, 7, s)` instead of 1190, steps `[1124, 1156]` instead of three, `ROUTE.climb` to 1188.
- `main.js`, `STAGES`: the climb ends at 1198 and the camp starts there (`at` 1208). "Three steps" in the text becomes two, and
  the limit 1214 in `progress()` becomes 1198.
- `par` is 420 s today. Measure it again with the robot: about 330.
- README text, and the targets 1200 to 1218 in `tools/browser/play.mjs` and `day.mjs`. Then look at the top of the climb.

### 3.3 Trucks that are solid

The Dutch truck on its side can be driven through. Parked trucks are only three round posts each (`solid` in `world.trunks`).

- Treat a truck as two boxes in its own axes (metres, y above the ground at rest): lower body x ±0.86, y 0.50 to 1.16, z −2.40 to
  2.16; cab and roof x ±0.76, y 1.16 to 2.18, z −2.32 to 0.45. Push out through the nearest face, never through the face between
  the two boxes.
- `vehicle.js`: test the `HULL` points of each truck against the boxes of the other. 120 to 150 kN per metre with damping and
  friction. The other truck gets the opposite force through `extra`, as the winch cable does. Parked trucks do not move.
- The walking driver (`walk()`) should use the same boxes. Today a truck on its side is only a circle of 1.3 m for them.
- The Dutch truck comes down on your bonnet if you pull from too close: it needs about 5.6 m between the two centres. Say so.
- Keep the round posts for the camera, and ignore them when trucks collide.
- Checks: `test_physics.mjs` case `rescue`, driving into her from both sides, and the whole day.

### 3.4 The co-driver at work (`co-driver-at-work`)

- `node tools/browser/crew/check.mjs lay collectHere cableDouble` measures him frame by frame. Still wrong: for a moment a ladder in
  his hands goes 0.30 m into the truck when laying (at 9.3 s), 0.17 m when collecting (at 7 s), and 6 cm into his thigh. Run every case
  afterwards, a few at a time; without a name it runs all.
- `node tools/browser/crew/film.mjs lay "at(2,330,0)" "G.tap('KeyB')" 12 1.0 side` makes a sheet of pictures. Look at one.
- Ladder jobs now take 12 to 13 s instead of 5 to 6. Run `learn.mjs` again, and see if that is still fun.
- Not done: the convoy crew lashing the poles at the bridge, and what the driver does on foot. Both only show the bar.

### 3.5 Lamps that get dirty but still shine

- `mudify()` in `defender.js` changes colour, roughness, metal and normals, but not the light a material gives off. So lit lamps look
  clean. After `#include <emissivemap_fragment>` add about
  `totalEmissiveRadiance *= mix(vec3(1.), vec3(.50,.26,.11)*(1.-.75*thick), mudK);`
- The beam (`beam.intensity` in `frame()`) gets weaker and warmer with `truck.mud`, to about 45 % at the worst, never dark. The river
  washes the lamps, because it already lowers `truck.mud`.
- Judge it by pictures: on and off, fresh mud and dry, day and rain.

### 3.6 Nothing see-through from below, and a detailed underside (`truck-underside`)

Asked for twice. A truck on its side or roof can be looked through: there is no closed floor, and faces show from one side only.

- Close it first: floor, gearbox tunnel, bulkhead, the tub's floor, wheel boxes. This goes for every truck, not only ours.
- Then the parts: chassis, axles with the differential off centre, radius arms, A-frame, springs and shock absorbers, steering,
  propshafts, gearbox, sump, exhaust, tank. `docs/UNDERSIDE.md` on that branch has the positions, sizes and how sure each one is.
- Watch the cost: there are up to six trucks. Draw the small parts of the others only when they are near or tipped over.

### 3.7 Free roam

Asked for: a trial ground with normal dirt, deep mud, water crossings, axle twisters, bridges and maybe a jump. Later it is meant
to open once the day is finished, and stay open. In this version it is on the start menu for everybody.

- A second map, not a second game. The button sets `location.hash = 'trial'` and reloads; `world.js` picks the map when it loads. This
  also works in the one-file version and in Node (`globalThis.location?.hash`).
- The map is the same kind of grid as the trail, but straight and wide: about 300 x 100 m in a clearing. The grid width is written as
  fixed numbers in many places of `ground.js`, in shaders too (`160`, `159.99`, `80.`, `161.`, `[-16, 48, 112]`). Make them follow `ND`
  first, as a change of its own that alters nothing.
- Things in it: dirt, a deep bog, a stream with fords of different depth, axle twisters, one or two bridges (`world.js` knows exactly
  one today), a side slope, a small hill, and a jump: a ramp about 12 m long and 1.8 m high with a landing. Try it at 50 to 60 km/h.
- No score, no tasks. The display says "Free roam". Winch, ladders, getting out and the rescue key work as on the trail. Fixed dry weather.
- Tyre prints keep only two tracks for each row of the grid, so they go wrong when driving across it. Switch the prints off there.

### 3.8 Sound (`mud-and-water-sound`)

The levels are within 3 dB of today's sounds. Which ones are better is a question for ears: switch to the branch, drive the bog and the
river, and choose. `tools/sound/CONTRACT.md` explains how a sound file is built and measured.

### 3.9 Seen but not fixed

- River: the pale foam beside the wheels ends in hard, straight edges.
- A window of 844 x 390 (a phone): texts lie over each other. 1024 x 640 and larger are fine.
- A real gamepad has never been tried, only a simulated one.
- Reversing off the bare logs of the bridge can tip her into the gully. Then only `R` helps.
- The first start in Safari can take much longer than in Chrome. Firefox was never tried.

## 4. What the owner wants

- As real as possible: the event, the truck, the mud. Fun counts as much. The last climb should stay hard.
- No popping plants, no flickering or wandering shadows, smooth on most computers.
- Every key visible on the screen, but quiet. The notebook look should not shout.
- They play between steps and write down what they notice. Show pictures early, answer short and in plain words.
- They decide what goes public: ask before pushing to GitHub or changing the game page. They upload files themselves.

## 5. House rules

- Plain JavaScript modules, no build step, no packages. Three.js 0.188 is in `vendor/`.
- Little code, compact, few files. Comments say in plain English why a number has its value. Texts in the game are short. The truck is "she".
- Assets: only what is here, all CC0 or public data, plus the owner's engine recording. Ask before downloading anything else.
- Photographs, manuals and other people's 3D models are for measuring only. They never go into the game or the repository.
- An AI cannot hear the game. Measure sounds, say that it was only measured, and let the owner listen.
- Look at your own pictures before you call something good.

## 6. Checks

Start `serve.py` first. The scripts in `tools/browser/` open a hidden Chrome and put pictures into `tools/browser/out/`, which Git ignores.
Each stops after 110 s unless `LIMIT` says otherwise. Run one or two at a time: on the Mac, seven at once brought everything to a stop.

| Command (`B` = `tools/browser`) | What it looks at | Good is |
|---|---|---|
| `node tools/test_physics.mjs` | The truck in every section, without a browser | 13 times ok |
| `node tools/test_sound.mjs` | Random driving through the sound thread | 3 times ok |
| `node B/cost.mjs 8093 pc 1,200 2,370 5,890 7,1120` | Time for a frame, graphics card included | No slower than before your change |
| `node B/costs.mjs 8093 1,200,0` | What each part of a frame costs | |
| `node B/still.mjs 8093 x 1,200 4,700` | Light on the ground stands still while driving | Under 2 % differ clearly, under 0.5 % strongly |
| `node B/flick.mjs 8093 x parked:1,200 creep:1,200 glide:4,700` | Popping and sparkling | pop 0, 0, 56 and spark 1.3, 2.0, 11.4, or less |
| `node B/dash.mjs 8093 dash 1470,745 1024,640` | Nothing on the screen lies over something else | 8 times ok |
| `node B/panels.mjs 8093 1024 640 panels` | Menus in a small window | Nothing cut off |
| `node B/learn.mjs 8093 0 7`, then `7 14` | A beginner takes the practice drive with real keys | 14 times ok |
| `node B/teachbreak.mjs 8093` | Leaving, skipping and pausing it at bad moments | "all good" |
| `node B/crawlkeys.mjs 8093` | Crawl throttle and pause menu | 11 times ok |
| `node B/score.mjs 8093` | The climb counts even if the Dutch are left lying | ok |
| `node B/pad.mjs 8093` | A simulated gamepad | Values in between, not only 0 and 1 |
| `node B/hang.mjs 8093` | The bare logs of the bridge | She lies on the logs, not through them |
| `LIMIT=460 node B/day.mjs 8093` | A robot drives the whole day | Reaches camp, points in every row |
| `PORT=8093 node B/play.mjs bog river` | Single sections; the names are in the file | |
| `PORT=8093 node B/g3.mjs name "ruts=at(1,200)"` | A picture from anywhere: section, metre | |
| `node B/one.mjs "Sabah 93.html" one.jpg` | The one-file version, opened like a double-click | All ok |

The game has a door for tests, `window.G`: `G.begin(2)` starts a section (0 road to 8 camp), `G.truck.place(s, d)` puts her on metre `s`, `d` to the
side, `G.run(5)` lets five seconds pass, `G.tap('KeyQ')` and `G.key.add('KeyW')` press keys, `G.S` is the state.

## 7. Learned the hard way

- The sun must not move while it throws shadows. It once followed the distance driven, and every metre dragged all shadows along. Now only
  colours and haze change with the distance (`S.far`).
- `python -m http.server` drops connections, because the game asks for about 130 files at once. Use `tools/serve.py`.
- Sound starts only after a real click. Scripts must send mouse events (`click()` in `tape.mjs`), not call `click()` in the page.
- In the one-file version the sound thread must come from a `data:` address. Chrome refuses a `blob:` one there. `pack.py` does this.
- The trail is one grid: 0.2 m along, 0.16 m across, 161 points wide. The tyres feel it, dig into it, and it is also what you see. Change one and
  you change both.
- Physics runs 240 steps a second and gives the same result every time, so numbers from two versions can be compared exactly.
- Keys pressed while the screen is black count afterwards. Before that fix, holding `W` too early did nothing.
- `git archive` leaves out what is not committed. Commit before building the upload.

## 8. Release

```
git archive --format=zip -o ../sabah93-itch.zip HEAD index.html src vendor assets
py tools/pack.py "Sabah 93.html"
```

The first file is for playing in the browser on itch.io ("This file will be played in the browser" ticked, 1280 x 720, fullscreen button on).
The second is the download: put it into a ZIP, and run `one.mjs` on it first. The owner uploads both.

The game shows the names of real people on the door, and the badges of Camel Trophy, Land Rover and Defender, which are trademarks of others. The README
says that this is a fan project. No licence has been chosen for the code or the engine recording.
