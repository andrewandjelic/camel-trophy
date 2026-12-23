# Handoff

State on 22 December 2026. So far the game was built on a Mac (Apple M2, 16 GB). This file is what a new session on
another computer needs: how to start, what is where, what comes next and how to check it.

**In short:** the game is playable from start to camp. `main` is what players have now. `next` is newer and better, and only
waits to be released. Unfinished work sits on branches of its own.

## 1. Start on a Windows PC

You need Git, Python 3, Node 22 or newer, and Chrome or Edge. There is nothing to install in the project.

```
git clone -c core.autocrlf=false https://github.com/andrewandjelic/camel-trophy.git
cd camel-trophy
git fetch "$HOME/Downloads/sabah93-handoff.bundle" "refs/heads/*:refs/heads/*"
git switch next
py tools/serve.py
```

The `git fetch` line brings the branches from the handoff file, wherever that was saved. Leave it out if GitHub already has a branch
called `next` (then `git switch next` finds it by itself). It refuses to run a second time while you are on `next`: name the branches you
want from a newer file, for example `git fetch <file> better-graphics:better-graphics`. The game is at <http://localhost:8093>. In a second terminal:

```
node tools/test_physics.mjs
node tools/test_sound.mjs
node tools/browser/cost.mjs 8093 pc "1,200" "2,370" "5,890" "7,1120"
```

The last one says which graphics card draws the game and how many milliseconds a frame takes at 2367 x 1200. Read `best`, with nothing
else running. The M2 needs about 18, 16, 12 and 15.

**Nothing here has run on Windows yet.** These things were prepared for it, so look there first if something fails:

- file types: `serve.py` and `pack.py` do not trust the Windows registry, where `.js` can be plain text
- line endings: without `core.autocrlf=false` Git gives half of the files Windows line endings. The game does not mind, but searching and
  replacing over several lines does
- `tools/browser/cdp.mjs` looks for Chrome, then Edge, in the usual folders. `CHROME=<path>` overrides it
- the first start takes longer than on the Mac, because Direct3D first has to make the shaders ready. Chrome keeps them for the next time, but
  the checks start with an empty browser every time, so they wait longer on Windows
- the ground reads textures inside `if`. Direct3D may do that work anyway, so look at the ground first if a frame takes long:
  `node tools/browser/costs.mjs 8093 "1,200,0" nothing track ground`
- popping and sparkling (`flick.mjs`) were measured on the Mac. Measure `next` on the PC before you change anything, and use those numbers
- `serve.py` stops with an error if the port is taken. Then give it another one: `py tools/serve.py 8100`
- hidden browsers may stand still while the PC is locked
- on a PC with two graphics chips, Windows may give Chrome the slow one: Settings, Display, Graphics, add Chrome, "High
  performance". `cost.mjs` shows which one is in use

`PORT=8100 node …` works in Git Bash. In PowerShell it is `$env:PORT=8100; node …`, and every argument with a comma needs its quotes.

## 2. Branches

| Branch | What is in it | State |
|---|---|---|
| `main` | What GitHub showed on 22 December, and what the public game page runs | Old |
| `next` | Measured truck body, mud that is dark when fresh and dries lighter, rooster tails, new ground and jungle, a winch that keeps running, a shorter last climb and a driver who keeps a foot on the brake there, trucks that are solid, lamps that get dirty, a co-driver who gets out and does the work, a progress bar for every job, points for the last climb, one-file download, these checks | Release it, then make it `main` |
| `mud-and-water-sound` | New water and mud sounds, and the bench they were measured on (`tools/sound/`) | Runs. Somebody has to listen and choose |
| `truck-underside` | Measurements for everything below the floor | Numbers only, no code yet |
| `better-graphics` | More picture quality at the same speed, light worked out once instead of every frame | Being built on the Mac |
| `ink-notebook-ui` | The interface as an ink-drawn field notebook, faint until the mouse is over it | Being built on the Mac |

Do not start the last two again: they arrive as branches when they are done. Both were cut off before the latest changes in `next`. When
you merge `better-graphics`, take its `pace.js` in place of `adapt()` in `main.js`, but keep three things from `next`: whole physics steps in
`sim()`, `compileAsync` with the render target set (without it every shader is made twice), and the redrawing after `webglcontextrestored`,
to which its stored light has to be added.

To work on several pieces at once, give each its own folder: `git worktree add ../ct-free-roam -b free-roam next`, and its own
port for `serve.py`. Free roam and better graphics both change
`ground.js` and `jungle.js`: merge one before starting the other. The underside stays in `body.js`, `kit.js` and `defender.js`,
plus one line in `main.js`, and can run beside anything.

## 3. What comes next

Release `next` first, because players still have the old version. All of this was asked for by the owner after playing. The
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
- Not done: the convoy crew lashing the poles at the bridge (a black screen with a sentence), and what the driver does on foot (only the bar).

### 3.2 A detailed underside (`truck-underside`)

Asked for twice. On `main` one can look right through a truck that lies on its side. On `next` the floor, the bulkhead and the engine
bay are closed, but what hangs below is still plain: boxes for gearbox, sump and tank, tubes for the rest.

- Parts to build: chassis, axles with the differential off centre, radius arms, A-frame, springs and shock absorbers, steering,
  propshafts, gearbox, sump, exhaust, tank. `docs/UNDERSIDE.md` on that branch has the positions, sizes and how sure each one is.
  They replace "chassis rails and outriggers" and the section "underneath", both in `body.js`, and the axles in `defender.js`.
- Behind each front wheel, between the mud flap and the first outrigger, one can still see through her.
- `tools/truck.html` shows the truck alone; `look(x, y, z, X, Y, Z)` in the console looks from one point to another.
- Watch the cost: there are up to six trucks. Draw the small parts of the others only when they are near or tipped over (in `main.js`,
  where `c.root.visible` is set).

### 3.3 Free roam

Asked for: a trial ground with normal dirt, deep mud, water crossings, axle twisters, bridges and maybe a jump. Later it is meant
to open once the day is finished, and stay open. In this version it is on the start menu for everybody.

- A second map, not a second game. The button sets `location.hash = 'trial'` and reloads; `world.js` picks the map when it loads. This
  also works in the one-file version and in Node (`globalThis.location?.hash`).
- The map is the same kind of grid as the trail, but straight and wide: about 300 x 100 m in a clearing. The grid width is written as
  fixed numbers in many places of `ground.js`: in the shaders `160`, `159.99`, `159.`, `80.` and `161.`, in the code `80`, `52` to `108`,
  `12.5` and `[-16, 48, 112]`. Make them follow `ND` first, as a change of its own that alters nothing.
- Three traps: the track is drawn with at most 1200 squares and leaves out the rest without a word; the forest starts 3.5 m plus
  `wide(s)` from the middle (`jungle.js`), so the clearing needs that changed too; and the page asks before it is left during a drive, so
  call `menu()` before you reload it.
- Things in it: dirt, a deep bog, a stream with fords of different depth, axle twisters, one or two bridges (`world.js` knows exactly
  one today), a side slope, a small hill, and a jump: a ramp about 12 m long and 1.8 m high with a landing. Try it at 50 to 60 km/h.
- No score, no tasks. The display says "Free roam". Winch, ladders, getting out and the rescue key work as on the trail. Fixed dry weather.
- Tyre prints keep only two tracks for each row of the grid, so they go wrong when driving across it. Switch the prints off there.

### 3.4 Sound (`mud-and-water-sound`)

Outside, the levels are within 3 dB of today's sounds. In the cab, mud is 6 to 10 dB quieter, so compare from outside first. Which ones are
better is a question for ears: switch to the branch, drive the bog and the river, and choose. `tools/sound/CONTRACT.md` explains how a sound file is built and measured. Measuring needs `py -m pip install numpy scipy
pillow`; type `py` where it says `python3`.

### 3.5 Seen but not fixed

- River: the pale foam beside the wheels ends in hard, straight edges. Already better on `better-graphics`.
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
Each stops after 110 s (300 s on Windows) unless `LIMIT` says otherwise. Run one or two at a time: on the Mac, seven at once brought everything to a stop.

| Command (`B` = `tools/browser`) | What it looks at | Good is |
|---|---|---|
| `node tools/test_physics.mjs` | The truck in every section, without a browser | 14 times ok |
| `node tools/test_sound.mjs` | Random driving through the sound thread | 3 times ok |
| `node B/cost.mjs 8093 pc "1,200" "2,370" "5,890" "7,1120"` | Time for a frame, graphics card included | No slower than before your change |
| `node B/costs.mjs 8093 "1,200,0"` | What each part of a frame costs | |
| `node B/still.mjs 8093 x "1,200" "4,700"` | Light on the ground stands still while driving | Under 2 % differ clearly, under 0.5 % strongly |
| `node B/flick.mjs 8093 x "parked:1,200" "creep:1,200" "glide:4,700"` | Popping and sparkling | pop 0, 0, 56 and spark 1.3, 2.0, 11.4, or less |
| `node B/dash.mjs 8093 dash "1470,745" "1024,640"` | Nothing on the screen lies over something else | 8 times ok |
| `node B/panels.mjs 8093 1024 640 panels` | Menus in a small window | `wide false` everywhere. The pause list may scroll |
| `LIMIT=200 node B/learn.mjs 8093 0 7`, then `7 14` | A beginner takes the practice drive with real keys | 14 times ok, each with the name of the lesson |
| `node B/teachbreak.mjs 8093` | Leaving, skipping and pausing it at bad moments | "all good" |
| `node B/crawlkeys.mjs 8093` | Crawl throttle and pause menu | 11 times ok |
| `node B/winch.mjs 8093` | Every way to start the winch, keep it running and stop it | 17 times ok |
| `node B/score.mjs 8093` | The climb counts even if the Dutch are left lying | ok |
| `node B/pad.mjs 8093` | A simulated gamepad | Values in between, not only 0 and 1 |
| `node B/hang.mjs 8093` | The bare logs of the bridge | First picture: she lies on the logs, not through them. Then the script reverses: sometimes the winch saves her, sometimes she tips into the gully (3.5) |
| `LIMIT=460 node B/day.mjs 8093` | A robot drives the whole day | Reaches camp, points in every row. The robot is rough: condition 0 is normal |
| `node B/climbs.mjs 8093` | The last climb, seven times | Up nearly every time, rolled back 0 m. About 95 points in 7 minutes if she stays upright, 25 if she tips over twice |
| `PORT=8093 node B/play.mjs bog river` | Single sections; the names are in the file | |
| `PORT=8093 node B/g3.mjs name "ruts=at(1,200)"` | A picture from anywhere: section, metre | |
| `node B/one.mjs "Sabah 93.html" one.jpg` | The one-file version, opened like a double-click | All ok |

The game has a door for tests, `window.G`: `G.begin(2)` starts a section (0 road to 8 camp), `G.truck.place(s, d)` puts her on metre `s`, `d` to the
side, `G.run(5)` lets five seconds pass, `G.tap('KeyQ')` and `G.key.add('KeyW')` press keys, `G.S` is the state.

## 7. Learned the hard way

- The sun must not move while it throws shadows. It once followed the distance driven, and every metre dragged all shadows along. Now only
  colours and haze change with the distance (`S.far`).
- `python -m http.server` drops connections, because the game asks for more than 80 files at once. Use `tools/serve.py`.
- Sound starts only after a real click. Scripts must send mouse events (`click()` in `tape.mjs`), not call `click()` in the page.
- In the one-file version the sound thread must come from a `data:` address. Chrome refuses a `blob:` one there. `pack.py` does this.
- The trail is one grid: 0.2 m along, 0.16 m across, 161 points wide. The tyres feel it, dig into it, and it is also what you see. Change one and
  you change both.
- Physics runs about 240 steps a second, whole ones for every picture: a remainder left for the next picture is seen as judder on monitors
  faster than 60 Hz. The scripts step 1/60 s, so numbers from two versions can be compared exactly.
- What is drawn once and kept (the pictures of the plants, the reflections) is lost when the graphics driver starts anew, after an update or
  sleep. `webglcontextrestored` in `main.js` draws it again. Whatever else is worked out once has to be added there.
- She used to roll 40 m back down the last climb when the cable came off. The clay was not to blame, on her brakes she stands anywhere on
  it: the driver let go of the brake as soon as she moved. `idle` in `drive()` (`main.js`) now keeps the foot there.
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
