/* The way to the two hidden vehicles: the old code on the start menu, by keyboard and by gamepad. It must take the right order, open the garage for good, and leave the rest of the menu alone. node garage.mjs <port> */
import assert from 'assert'; import { open } from './cdp.mjs';
delete process.env.SECRET; delete process.env.KIND; const url = `http://localhost:${process.argv[2] || 8107}/`, UP = 'ArrowUp', DN = 'ArrowDown', L = 'ArrowLeft', R = 'ArrowRight', CODE = [UP, UP, DN, DN, L, R, L, R, 'KeyB', 'KeyA'];
const c = await open(url + '#sabah', { w: 1280, h: 720, limit: 150 }), ok = (n, x = '') => console.log('ok  ', n, x);
const press = async (codes) => { for (const code of codes) { const key = code.startsWith('Key') ? code[3].toLowerCase() : code, k = { code, key, windowsVirtualKeyCode: { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[code] || code.charCodeAt(3) }; await c.send('Input.dispatchKeyEvent', { type: 'keyDown', ...k, ...(code.startsWith('Key') ? { text: key } : {}) }); await c.send('Input.dispatchKeyEvent', { type: 'keyUp', ...k }); } };
const kinds = async () => JSON.parse(await c.ev(`JSON.stringify([...document.querySelectorAll('[data-kind]')].map((b) => b.dataset.kind))`)), menu = () => c.until(`window.ready === true && G.S.mode === 'menu'`, 60000);
try {
  await menu(); assert.deepEqual(await kinds(), ['110', '90', 'disco']); ok('at first there are three trucks');
  await press([UP, UP, DN, DN, L, R, L, R, 'KeyA', 'KeyB']); await press(CODE.slice(1)); assert.equal((await kinds()).length, 3); ok('the wrong order, or a key short, opens nothing');
  await press([UP]); await press(CODE); assert.deepEqual(await kinds(), ['110', '90', 'disco', 'wildcat', 'scimitar']); assert.match(await c.ev(`document.getElementById('about').textContent`), /garage/); assert.equal(await c.ev('G.S.mode'), 'menu'); ok('the right one opens the garage, even after a key too many'); await c.sleep(900); await c.shot('look/garage-open.jpg');
  await press(CODE); assert.equal((await kinds()).length, 5); ok('a second time changes nothing');
  for (const k of ['wildcat', 'scimitar']) { await c.ev(`document.querySelector('[data-kind="${k}"]').click(); 1`); await c.until(`G.truck.S.kind === '${k}' && G.S.mode === 'menu'`, 60000); await c.sleep(700); await c.shot(`look/garage-${k}.jpg`); ok(`the ${k} can be chosen`, await c.ev(`document.getElementById('about').textContent`)); }
  assert.equal(await c.ev('G.crew().fig.mesh.visible && !G.buddy().fig.mesh.visible'), true); await c.ev(`G.begin(0); G.key.add('KeyW'); 1`); await c.sleep(1500); await c.ev('G.key.clear(); 1'); assert.equal(await c.ev('G.buddy().fig.mesh.visible'), false); await c.ev(`document.getElementById('quit').click(); 1`); await menu(); ok('one of the crew looks out of the tank, and nobody is left behind in the air');
  await c.send('Page.reload'); await c.sleep(1500); await menu(); assert.equal((await kinds()).length, 5); assert.equal(await c.ev('G.truck.S.kind'), 'scimitar'); ok('after a reload the garage is still open, and she still stands there');
  // with a gamepad, from the beginning
  await c.ev(`localStorage.clear(); 1`); await c.send('Page.reload'); await c.sleep(1500); await menu(); assert.equal((await kinds()).length, 3);
  await c.ev(`window.P = { buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), axes: [0, 0, 0, 0], connected: true }; navigator.getGamepads = () => [P]; 1`);
  for (const b of [12, 12, 13, 13, 14, 15, 14, 15, 1, 0]) { await c.ev(`P.buttons[${b}].pressed = true; 1`); await c.sleep(70); await c.ev(`P.buttons[${b}].pressed = false; 1`); await c.sleep(70); }
  assert.equal((await kinds()).length, 5); assert.equal(await c.ev('G.S.mode'), 'menu'); ok('a gamepad does it too');
} catch (e) { console.log('BAD', e.message); process.exitCode = 1; }
const bad = c.logs.filter((l) => !l.includes('toNonIndexed')); console.log(bad.length ? `BAD messages: ${bad.slice(0, 4).join('\n')}` : 'ok   messages: none'); await c.close();
