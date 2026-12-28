/* After a change begin with tools/quick.mjs, which runs only what says something about it. This here is every check there is, a few at a time: node tools/suite.mjs <port> [how many at once, 3] [names, also with a star: 'plain-*' day]
   Start the game with tools/serve.py on that port first. SKIP='^gulf|-real$' leaves out what that pattern fits, LIST=1 only prints the names. HALF=1 and HALF=2 share the list between two runners, which a fast PC bears and which takes half the time (all of it: about 40 minutes). TOUCH=1: makes the map of who runs what by the way (tools/touch.mjs), which quick.mjs chooses by; do that with every full run. LIST=2 prints everything that is known of each check.
   One line for each check; what it said stands in tools/browser/out/suite/<name>.txt. Checks in real time (padplay, deckplay, mates, teachbreak) fail when the PC is busy: run them again alone before looking for a mistake. */
import { spawn, spawnSync } from 'child_process'; import fs from 'fs'; import { fileURLToPath, pathToFileURL } from 'url';
if (process.env.TOUCH && !process.execArgv.includes('--expose-internals')) process.exit(spawnSync(process.execPath, ['--expose-internals', ...process.argv.slice(1)], { stdio: 'inherit' }).status ?? 1); const T = process.env.TOUCH ? await import('./touch.mjs') : null;      // the map of who runs what needs the parser that comes with Node
const R = fileURLToPath(new URL('..', import.meta.url)), OUT = R + 'tools/browser/out/suite/', [, , P = '8093', at = '3', ...only] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const B = (f, ...a) => ['tools/browser/' + f + '.mjs', P, ...a], J = [], add = (name, args, env = {}, max = 240) => { const i = J.findIndex((j) => j.name === name); if (i >= 0) J.splice(i, 1); J.push({ name, args, env, max }); };      // each name once: the last one counts
add('physics', ['tools/test_physics.mjs']); add('lint', ['--expose-internals', 'tools/lint.cjs']); add('hours', B('hours')); add('pane', B('pane')); add('soundnode', ['tools/test_sound.mjs']); add('sides', ['tools/test_sides.mjs']); for (const p of ['ground', 'marks', 'balance', 'sky']) add('ears-' + p, ['tools/test_ears.mjs', p]); for (const p of ['play', 'ear', 'sound', 'set', 'rules']) add('din-' + p, ['tools/test_din.mjs', p]);
add('day', B('day'), {}, 420); add('day-disco', B('day'), { KIND: 'disco' }, 420); add('day-90', B('day'), { KIND: '90' }, 420); add('day-scimitar', B('day'), { KIND: 'scimitar', SECRET: '1' }, 420); add('again', B('again')); add('again-scimitar', B('again'), { KIND: 'scimitar', SECRET: '1' }); add('laps', B('laps')); add('laps-scimitar', B('laps'), { KIND: 'scimitar', SECRET: '1' }); add('trackside', B('trackside'));
for (const k of ['110', '90', 'disco', 'wildcat', 'scimitar']) { const e = { KIND: k, SECRET: '1' }; add('vehicles-' + k, B('vehicles', k), { SECRET: '1' }); add('damage-' + k, B('damage'), e); add('timber-' + k, B('timber'), e); add('dutch-' + k, B('dutch'), e); add('yardnode-' + k, ['tools/test_yard.mjs', k]); add('yard-' + k, B('yard'), e); add('learn-' + k, B('learn', '0', '14'), e, 400); }
for (const p of ['menu', 'wheel', 'crew', 'foot', 'lesson']) add('padplay-' + p, B('padplay', p)); for (const p of ['wheel', 'stick', 'crew', 'foot', 'lesson', 'menu']) add('deckplay-' + p, B('deckplay', p));
for (const f of ['pad', 'walk', 'finish', 'winch', 'score', 'outside', 'climbs', 'crawlkeys', 'garage', 'teachbreak']) add(f, B(f)); for (const p of ['level', 'slope', 'bog', 'orders', 'roll', 'drive']) add('side-' + p, B('side', p));
add('mates', B('mates', 'her')); add('mates-blond', B('mates', 'blond')); add('mates-gate', B('mates', 'gate')); for (const p of ['pages', 'ground', 'rules', 'dutch', 'convoy', 'trials', 'trials2', 'first', 'first2', 'first3']) add('plain-' + p, B('plain', p), {}, 300); add('plains', ['tools/test_plains.mjs']); for (const p of ['parked', 'close', 'over', 'people', 'river', 'nose', 'laps']) add('convoy-' + p, ['tools/test_convoy.mjs', p]);
for (const w of ['him', 'her', 'blond']) for (const m of ['', 'trial', 'plain']) add(`slopes-${w}-${m || 'trail'}`, ['tools/browser/crew/slopes.mjs', m, '60'], { WHO: w, PORT: P });
const X = (f, parts, max = 420, env = {}) => { for (const p of parts) add(`${f}-${p}`, B(f, p), env, max); };
for (const f of ['guide', 'grade', 'litter', 'rhino', 'road', 'slow']) add('node-' + f, ['tools/test_' + f + '.mjs'], {}, 900); for (const [n, ...parts] of [['village', 'plan', 'fence'], ['village-disco', 'hit', 'disco'], ['village-wildcat', 'hit', 'wildcat'], ['village-scimitar', 'hit', 'scimitar'], ['village-peace', 'ease', 'sound']]) add('node-' + n, ['tools/test_village.mjs', ...parts], {}, 900);
X('guide', ['arrow', 'back', 'held', 'first', 'page', 'signs', 'yard', 'pads', 'deck', 'sizes', 'cost']); X('standing', ['draw', 'fall', 'roll', 'banner', 'rules', 'others', 'trail', 'yard', 'first']); X('sky', ['plain', 'yard', 'trail', 'road']); X('sand', ['table', 'ways', 'price']); for (const k of ['disco', '110', '90']) add('sand-out-' + k, B('sand', 'out', k), {}, 420); X('village', ['cost', 'day', 'drive', 'rough', 'walk', 'hidden']); X('litter', ['cost', 'rules', 'yard']); X('slow', ['pan', 'step', 'wall', 'twist', 'logs', 'steep']); X('feel', ['dust', 'grass', 'bush', 'forest', 'yard']); X('road', ['drive', 'rules', 'cards', 'cable', 'rough', 'lap', 'keep', 'free'], 600);
X('guide', ['real']); X('standing', ['real']); X('sky', ['real']); X('village', ['real']); X('litter', ['first']); X('slow', ['real']);
X('chapters', ['first', 'learn', 'sabah', 'old']); X('rhino', ['there', 'blow', 'foot', 'cost']); add('sand-key', B('sand', 'key'), {}, 420); add('sand-person', B('sand', 'person'), {}, 420); add('dash', B('dash', 'dash', '1470,745', '1024,640', '1280,800')); add('panels', B('panels', '1024', '640', 'panels'));
X('sea', ['gate', 'leap', 'again', 'lift', 'carry', 'beach'], 420); for (const k of ['110', '90', 'wildcat', 'scimitar']) add('sea-leap-' + k, B('sea', 'leap'), { KIND: k, SECRET: '1' }, 420); for (const k of ['disco', '110', '90']) add('whole94-' + k, B('whole94'), { KIND: k }, 700);      // from the salt to the Pacific, and the whole chapter in one go
X('pages', ['load', 'first', 'keep', 'pause', 'end'], 420); for (const k of ['110', '90', 'disco', 'wildcat', 'scimitar']) add('windows-' + k, B('windows'), { KIND: k, SECRET: '1' }, 420); X('mud', ['soils', 'dry', 'water', 'start', 'cost', 'roof']); X('solid', ['drawn', 'fall', 'foot', 'heap', 'cost']); X('right', ['first', 'roof', 'bad', 'wheel', 'hold', 'pads', 'cost', 'learn', 'trail', 'yard', 'real']); add('cab', B('cab')); X('newcomer', ['slalom', 'flat', 'keep', 'gate', 'back']); X('rhino', ['elder', 'fist'], 420, { SECRET: '1' }); X('afar', ['plain', 'sabah', 'andes', 'australia']); for (const p of ['plain', 'sabah', 'andes', 'australia']) add('node-afar-' + p, ['tools/test_afar.mjs', p], {}, 900); add('node-solid', ['tools/test_solid.mjs'], {}, 900); add('node-crag', ['tools/test_crag.mjs'], {}, 900); add('node-right', ['tools/test_right.mjs', 'table', 'soft'], {}, 900); X('right', ['first', 'rings', 'roof', 'bad', 'wheel', 'hold', 'pads', 'cost', 'learn', 'trail', 'yard', 'real']); add('stand', B('stand'), { KIND: '90' });
X('water', ['sink', 'back', 'beach', 'river', 'cost'], 420, { SECRET: '1' }); for (const k of ['110', '90', 'wildcat', 'scimitar']) add('water-sink-' + k, B('water', 'sink'), { KIND: k, SECRET: '1' }, 420); add('flat-hot', B('flat', 'hot', '110,90,disco'), {}, 600); X('flat', ['offer', 'cost'], 600);
X('andes', ['road', 'short', 'foot', 'heat', 'rules', 'start', 'more']);
X('down', ['way', 'bowl', 'zigzag', 'brook', 'train', 'salt', 'stop', 'look', 'map']);
for (const k of ['110', '90', 'wildcat', 'scimitar']) add('down-way-' + k, B('down', 'way'), { KIND: k, SECRET: '1' }, 420);
add('node-descent', ['tools/test_descent.mjs'], {}, 120);
for (const p of ['plan', 'road', 'hill', 'creek', 'planks', 'towers']) add('gulf-node-' + p, ['tools/test_gulf.mjs', p], {}, 300);
add('gulf-ferry', ['tools/test_ferry.mjs'], {}, 300);
X('gulf', ['hill', 'hat', 'blind', 'raft', 'sand', 'city', 'needle', 'split', 'last', 'road', 'rules', 'leaves', 'darwin', 'jump', 'fetch'], 420);
for (const k of ['110', 'disco', 'wildcat', 'scimitar']) for (const p of ['hill', 'raft', 'city', 'last']) add(`gulf-${p}-${k}`, B('gulf', p), { KIND: k, SECRET: '1' }, 420);
X('places', ['pump', 'grass', 'hose', 'solid', 'darwin', 'coast', 'cost'], 300);
for (const k of ['110', 'disco']) add('places-pump-' + k, B('places', 'pump'), { KIND: k, SECRET: '1' }, 300);
for (const p of ['calls', 'hours', 'order', 'creek', 'boat', 'small', 'menu', 'clicks', 'same']) add('north-' + p, ['tools/test_north.mjs', p], {}, 300);
X('snow', ['tracks', 'coat', 'fall', 'bank']);
X('menus', ['plain', 'sabah', 'andes', 'australia', 'say', 'day']);
X('dark', ['come', 'drive', 'trees'], 300);
add('node-stars', ['tools/test_stars.mjs'], {}, 120);
add('node-roos', ['tools/test_roos.mjs'], {}, 300);
add('node-water', ['tools/test_water.mjs'], {}, 900);
add('node-flat', ['tools/test_flat.mjs'], {}, 900);
add('node-talk', ['tools/test_talk.mjs'], {}, 60);
X('screen', ['slip', 'card', 'keys', 'first', 'pale', 'prompts', 'learn'], 300);
add('node-eye', ['tools/test_eye.mjs']);
X('eye', ['first', 'views', 'blow', 'wish', 'side']);
X('holes', ['andes', 'australia', 'plain'], 300);
X('arrive', ['camp', 'darwin', 'steps', 'pass']);
add('node-storm', ['tools/test_storm.mjs'], {}, 120);
X('snow', ['tracks', 'coat', 'fall', 'bank', 'cap', 'shed']);
for (const c of ['sabah', 'plain', 'andes', 'gulf']) add('node-caravan-' + c, ['tools/test_caravan.mjs', c], {}, 600);
for (const c of ['sabah', 'plain', 'andes', 'gulf']) add('node-crews-' + c, ['tools/test_crews.mjs', c], {}, 900);
X('crews', ['cost', 'back'], 300);      // its people
add('node-gait', ['tools/test_gait.mjs'], {}, 300);      // how all of them walk and run
X('caravan', ['start', 'jam', 'reset', 'gate', 'raft', 'takes', 'cost']);
X('sabah', ['flags', 'bridge', 'dutch', 'climb', 'edge', 'seen', 'light'], 420);
add('node-mud', ['tools/test_mud.mjs'], {}, 600);
X('care86', ['back', 'cards', 'cracks', 'stern', 'night', 'light'], 420);
add('care86-cracks-110', B('care86', 'cracks'), { KIND: '110' }, 420);
X('many', ['start', 'drive']);
add('node-many', ['tools/make_many.mjs', 'check'], {}, 240);
for (const c of ['sabah', 'plain', 'andes', 'gulf']) add('node-doors-' + c, ['tools/test_doors.mjs', c], {}, 300); for (const k of ['110', '90', 'disco']) add('doors-mine-' + k, B('doors', 'mine'), { KIND: k }, 300); add('doors-column', B('doors', 'column'), {}, 300);      // her doors and the convoy's, what is behind them, who sits there and who leans in
X('beats', ['order', 'first', 'again', 'evening', 'lake', 'lap'], 420);
X('loading', ['place', 'dot', 'late', 'without'], 300); add('node-sheets', ['tools/make_sheets.mjs', 'check'], {}, 300);      // the maps of the loading pages, and whether they are still those of the land
for (const [n, ...parts] of [['a', 'hyena', 'near'], ['b', 'still', 'night', '2'], ['c', 'chase', 'leap', '2'], ['d', 'convoy', 'creep', 'rain', '2'], ['e', 'folk', 'photo', 'rhino']]) add('herd-' + n, ['tools/test_herd.mjs', ...parts], {}, 900);
add('node-cable', ['tools/test_cable.mjs', 'bring', 'help', 'run'], {}, 900); for (const l of ['plain', 'andes', 'gulf']) add('node-slide-' + l, ['tools/test_slide.mjs', l], {}, 900); for (const k of ['110', '90', 'disco']) add('cable-up-' + k, B('cable', 'up', k), {}, 420); X('cable', ['bog', 'cry', 'soon', 'far'], 600);      // the winch, a slide, a held key, orders given too early
for (const l of ['plain', 'sabah']) add('dutchmen-' + l, B('dutchmen', l), {}, 420); for (const p of ['cab', 'pass', 'house', 'mud', 'cold']) add('people-' + p, B('people', p), {}, 300); add('node-jam', ['tools/test_jam.mjs'], {}, 120); add('node-jam-drive', ['tools/test_jam.mjs', 'drive'], {}, 300); add('node-trod', ['tools/test_trod.mjs'], {}, 200); add('node-trod-gulf', ['tools/test_trod.mjs', 'gulf'], {}, 200);      // the wide places of Sabah, and those beside the other two roads

X('coast', ['grow', 'meet', 'look', 'lane', 'cost']); add('node-coast', ['tools/test_coast.mjs'], {}, 900); add('node-chain', ['tools/test_chain.mjs'], {}, 900); X('chain', ['time', 'hands', 'past', 'again', 'deaf', 'cost']); X('lamps', ['start', 'follow', 'push', 'set']); for (const p of ['shove', 'lamps', 'push', 'brink']) add('node-ned94-' + p, ['tools/test_ned94.mjs', p], {}, 600); for (const k of ['110', '90', 'disco']) { add('node-edge-' + k, ['tools/test_edge.mjs', k], {}, 600); add('node-up94-' + k, ['tools/test_up94.mjs', k], {}, 300); }      // the dune and the Pacific at the end of 1994; the rescue at the hairpin; the Dutch truck on the way up; the broken edge with three kinds of hands; the whole way up, and what the eye does
for (const c of ['sabah', 'plain', 'andes', 'gulf']) add('node-radio-' + c, ['tools/test_radio.mjs', c, 'drive', 'why'], {}, 300); add('node-radio-sound', ['tools/test_radio.mjs', 'sabah', 'foot', 'loud', 'vols', 'cues'], {}, 600); X('radio', ['sabah', 'road', 'andes', 'gulf', 'sliders'], 1200);      // who says what on the radio and why, how loud, the four volumes; and the same in the page
X('sharp', ['size', 'pilot', 'words', 'round', 'shaders'], 420);      // a picture as fine as the screen, and nothing that lets it stand after Drive
const half = +process.env.HALF, some = (j) => !only.length || only.some((o) => j.name === o || (o.endsWith('*') && j.name.startsWith(o.slice(0, -1)))), skip = process.env.SKIP && new RegExp(process.env.SKIP), todo = J.filter(some).filter((j) => !skip?.test(j.name)).filter((j, i, L) => !half || (i < L.length / 2) === (half === 1)), t0 = Date.now(), wrong = []; let left = todo.length;
if (process.env.LIST) { console.log(process.env.LIST === '2' ? JSON.stringify(todo) : todo.map((j) => j.name).join(' ')); process.exit(0); }
const run = (j) => new Promise((ok) => {
  if (T) fs.rmSync(`${OUT}raw/${j.name}`, { recursive: true, force: true });      // what one left behind that was cut off
  const file = OUT + j.name + '.txt', f = fs.openSync(file, 'w'), t = Date.now(), raw = T && `${OUT}raw/${j.name}`, spy = T ? { TOUCH_TO: raw, NODE_OPTIONS: `--import=${pathToFileURL(R + 'tools/touch.mjs').href}` } : {}, sec = (q) => ((Date.now() - q) / 1000).toFixed(0), p = spawn('node', j.args, { cwd: R, env: { ...process.env, LIMIT: '420', ...j.env, ...spy }, stdio: ['ignore', f, f] }), k = setTimeout(() => { p.kill(); fs.writeSync(f, '\nTOO LONG, stopped\n'); }, j.max * 1000);
  p.on('exit', (code) => { clearTimeout(k); fs.closeSync(f); const x = fs.readFileSync(file, 'utf8'), bad = x.split('\n').filter((l) => /^(not ok|ERR|NO )|FAIL|Error|TOO LONG|\bBAD\b/.test(l)); if (bad.length || code) wrong.push(j.name); const n = T?.kept(j.name, raw, (Date.now() - t) / 1000, !!(bad.length || code));
    console.log(`${sec(t0)}s ${j.name}: ${bad.length || code ? 'BAD' : 'ok'}, exit ${code}, ${sec(t)} s, ok ${(x.match(/^\s*ok/gm) || []).length}, bad ${bad.length}${bad.length ? ' | ' + bad.slice(0, 3).join(' | ').slice(0, 300) : ''}${T ? `, ${n} functions` : ''} (${--left} left)`); ok(); });
});
await Promise.all(Array.from({ length: +at }, async () => { while (todo.length) await run(todo.shift()); })); if (T) console.log('the map of who runs what:', JSON.stringify(T.join(J.map((j) => j.name)))); console.log(`${wrong.length ? 'to look at: ' + wrong.join(' ') : 'all good'}, after ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(wrong.length ? 1 : 0);
