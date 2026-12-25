/* The winch switch: held, tapped twice, held for long, stopped in every way there is. node winch.mjs <port> */
import assert from 'assert'; import { open } from './cdp.mjs';
const c = await open(`http://localhost:${process.argv[2] || 8093}/#sabah`, { w: 640, h: 400 });
/** Runs steps in the page without a frame in between, and gives back what the winch did after each: 'T+' presses, 'T-' lets go, a number lets time pass. */
const play = async (steps, m = 20) => JSON.parse(await c.ev(`(async () => { const T = G.truck, S = G.S, R = [], p = document.getElementById('prompt'), C = { T: 'KeyT', G: 'KeyG', S: 'KeyS', _: 'Space' };
  S.mute = true; G.key.clear(); window.P.buttons[5].pressed = false; G.begin(1); T.place(200, 0); G.run(1.2); const a = G.world.at(200 + 2.2 + ${m}, 0); T.hook({ x: a.x, y: G.world.height(a.x, a.z) + 0.6, z: a.z });
  for (const q of ${JSON.stringify(steps)}) { if (typeof q === 'number') G.run(q); else if (q.length === 2 && C[q[0]]) q[1] === '+' ? G.key.add(C[q[0]]) : G.key.delete(C[q[0]]); else { eval(q); S.stop = true; await new Promise((r) => setTimeout(r, 50)); S.stop = false; /* the pad is read every 16 ms of real time */ } if (typeof q === 'number') R.push(T.winch.power); }
  for (let i = 0; i < 8; i++) G.draw();      // the display is refreshed ten times a second
  return JSON.stringify({ R, out: T.winch.out, len: T.lineSet ? T.lineLen() : 0, say: document.getElementById('say').textContent, prompt: p.textContent, mode: S.mode }); })()`));
const is = (name, r, want) => { assert.deepEqual(r.R, want, `${name}: ${JSON.stringify(r)}`); console.log('ok  ', name); }, twice = (k) => [`${k}+`, 0.1, `${k}-`, 0.1, `${k}+`, 0.1, `${k}-`, 0.6], TWICE = [1, 0, 1, 1];
try {
  await c.until('window.ready===true', 25000); await c.ev('window.P = { buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), axes: [0, 0, 0, 0], connected: true }; 1');
  is('held for a moment, it stops with the key', await play(['T+', 0.5, 'T-', 0.1, 1]), [1, 0, 0]);
  let r = await play(twice('T')); is('two taps keep it running', r, TWICE); assert.match(r.say, /Tap T to stop/); assert.match(r.prompt, /Stop the winch/);
  is('two slow taps do not', await play(['T+', 0.1, 'T-', 0.6, 'T+', 0.1, 'T-', 0.5]), [1, 0, 1, 0]);
  is('one tap stops it, and does nothing else', await play([...twice('T'), 'T+', 0.6, 'T-', 0.6]), [...TWICE, 0, 0]);
  is('three quick taps: on, and off again', await play(['T+', 0.1, 'T-', 0.1, 'T+', 0.1, 'T-', 0.1, 'T+', 0.1, 'T-', 0.6]), [1, 0, 1, 1, 0, 0]);
  is('a long press keeps it running', await play(['T+', 1.3, 'T-', 2, 'T+', 0.1, 'T-', 0.1]), [1, 1, 0, 0]);
  is('the other key stops it, then pays out', await play([...twice('T'), 'G+', 0.3, 'G-', 0.3]), [...TWICE, -1, 0]);
  is('paying out keeps running too', await play([...twice('G'), 'G+', 0.1, 'G-', 0.3]), [-1, 0, -1, -1, 0, 0]);
  is('S stops it', await play([...twice('T'), 'S+', 0.2, 'S-', 0.5]), [...TWICE, 0, 0]); is('Space stops it', await play([...twice('T'), '_+', 0.2, '_-', 0.5]), [...TWICE, 0, 0]);
  is('stopped with the key still down, it waits for the next press', await play(['T+', 1.3, 'S+', 0.2, 'S-', 2, 'T-', 0.1, 'T+', 0.2]), [1, 0, 0, 0, 1]);
  is('getting out stops it', await play([...twice('T'), "T.v.fill(0); G.tap('KeyE')", 0.3]), [...TWICE, 0]);
  is('it works from beside the truck, not from far away', await play(["T.v.fill(0); G.tap('KeyE')", ...twice('T'), 'G.foot.x += 9', 0.2, 'G.foot.x -= 9', 0.2]), [...TWICE, 0, 0]);
  is('unhooked and hooked again, it stands still', await play([...twice('T'), 'window.L = T.lineSet; T.unhook()', 0.1, 'T.hook(L.target)', 0.3]), [...TWICE, 0, 0]);
  r = await play([...twice('G'), 'T.winch.out = 37.8', 2]); is('it stops when all the cable is out', r, [-1, 0, -1, -1, 0]);
  r = await play(['T+', 1.3, 'T-', 20], 4); is('it stops when the hook is home', r, [1, 0]); assert(r.len < 2 || await c.ev('!!G.truck.track'), JSON.stringify(r));      // the tank rolls on past the hook: there is no tree here, and the road goes downhill
  await c.ev('navigator.getGamepads = () => [P]; 1'); is('the same from a gamepad', await play(['P.buttons[5].pressed = true', 0.1, 'P.buttons[5].pressed = false', 0.1, 'P.buttons[5].pressed = true', 0.1, 'P.buttons[5].pressed = false', 0.6, 'P.buttons[5].pressed = true', 0.1]), [...TWICE, 0]);
} catch (e) { console.log('BAD', e.message); process.exitCode = 1; }
console.log(c.logs.filter((l) => !l.includes('toNonIndexed')).slice(0, 5).join('\n')); await c.close();
