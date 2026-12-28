/* A beginner takes the practice drive with real keys, doing only what each card says. node learn.mjs <port> <from lesson> <to lesson> */
import { open } from './cdp.mjs'; import { click } from './tape.mjs';
const [, , port, from = 0, to = 14] = process.argv, c = await open(`http://localhost:${port}/#sabah`, { w: 960, h: 600 }), t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
const K = { KeyW: [87, 'w'], KeyA: [65, 'a'], KeyS: [83, 's'], KeyD: [68, 'd'], KeyC: [67, 'c'], KeyL: [76, 'l'], KeyK: [75, 'k'], KeyQ: [81, 'q'], KeyT: [84, 't'], KeyG: [71, 'g'], KeyB: [66, 'b'], KeyE: [69, 'e'], KeyR: [82, 'r'], KeyU: [85, 'u'], KeyN: [78, 'n'], KeyP: [80, 'p'], Equal: [187, '+'], Minus: [189, '-'], Space: [32, ' '], ShiftLeft: [16, 'Shift'] };
const down = (k) => c.send('Input.dispatchKeyEvent', { type: 'keyDown', code: k, key: K[k][1], text: K[k][1].length === 1 ? K[k][1] : undefined, windowsVirtualKeyCode: K[k][0] }), up = (k) => c.send('Input.dispatchKeyEvent', { type: 'keyUp', code: k, key: K[k][1], windowsVirtualKeyCode: K[k][0] });
const press = async (k, ms = 60) => { await down(k); await c.sleep(ms); await up(k); await c.sleep(60); }, held = async (k, ms) => { await down(k); await c.sleep(ms); await up(k); };
const q = async () => JSON.parse(await c.ev("JSON.stringify({i:G.S.lesson?.i??-1, ok:!!G.S.lesson?.ok, mode:G.S.mode, kmh:+(G.truck.speed*3.6).toFixed(1), s:+G.pos.s.toFixed(1), slip:+G.truck.wheelSlip.toFixed(1), line:!!G.truck.lineSet, items:G.world.items.length, job:G.S.job?.text||'', lever:G.S.lever, crawl:G.S.lesson?.crawl||0, low:G.truck.low, lock:G.truck.lock, say:document.getElementById('say').classList.contains('on')?document.getElementById('say').textContent:'', name:document.getElementById('lName').textContent, stalled:G.truck.stalled})"));
const stop = async () => { await down('KeyS'); for (let i = 0; i < 60 && Math.abs((await q()).kmh) > 0.4; i++) await c.sleep(60); await up('KeyS'); await c.sleep(200); };
const past = async (i, ms, act) => { const t = Date.now(); while (Date.now() - t < ms) { const z = await q(); if (z.ok || z.i > i || z.i < 0) { console.log('ok  ', i + 1, z.i === i ? z.name : '', sec()); while ((await q()).i === i) await c.sleep(80); return true; } if (act) await act(z); await c.sleep(80); } console.log('FAIL', i + 1, JSON.stringify(await q())); await c.shot(`learnfail-${i + 1}.jpg`); throw new Error('lesson ' + (i + 1)); };
/** Looks at the road, like a person: a short tap towards a spot 9 m ahead in the middle of it. */
const road = async () => { const w = await c.ev("(() => { const T = G.truck, a = G.world.at(G.pos.s + 9, 0), b = T.toBody([a.x - T.p[0], 0, a.z - T.p[2]]); return Math.atan2(b[0], b[2]); })()"); if (Math.abs(w) > 0.1) await held(w > 0 ? 'KeyA' : 'KeyD', 70); };
const DO = [
  async () => { const slow = async (ms) => { for (const t = Date.now(); Date.now() - t < ms;) { if ((await q()).kmh < 12) await held('KeyW', 150); await road(); } };      // a beginner does not go faster, not even with 300 hp
    await slow(1800); await press('KeyA', 300); await press('KeyD', 450); await press('KeyA', 150); await slow(800); await press('KeyS', 300); await slow(800); },
  async () => { for (let i = 0; i < 4; i++) await press('KeyC', 90); },
  async () => { if (!(await q()).low) { await press('KeyL'); await c.sleep(200); console.log('     L while rolling:', JSON.stringify((await q()).say)); } await stop(); if (!(await q()).low) await press('KeyL'); },
  async () => { if (!(await q()).lock) await press('KeyK'); },
  async () => { for (let i = 0; i < 5; i++) await press('Equal'); await press('Minus'); },
  async () => { await c.sleep(1500); await down('KeyW'); let z; for (let i = 0; i < 150; i++) { z = await q(); if (z.ok || z.i > 5 || (z.slip > 1.2 && z.kmh < 1)) break; await c.sleep(100); } await c.until('G.S.lesson.spin > 1.3 || G.S.lesson.ok || G.S.lesson.i > 5', 12000).catch(() => {}); await up('KeyW');      // by the game's clock: on a busy computer it runs slower than ours. The tank never sticks: there the lesson is over after 14 m
    console.log('     after digging:', JSON.stringify(await q())); },
  async () => { await stop(); await press('KeyU'); },
  async () => { await stop(); await press('KeyQ'); },
  async () => { await down('KeyT'); await held('KeyW', 600); },
  async () => { await up('KeyT'); await held('KeyG', 900); await stop(); await press('KeyQ'); },
  async () => { await stop(); await press('KeyB'); for (let i = 0; i < 300; i++) { const z = await q(); if (z.items && !z.job) break; await c.sleep(100); } await down('ShiftLeft'); await down('KeyW'); },
  async () => { await up('KeyW'); await up('ShiftLeft'); await stop(); await press('KeyB'); },
  async () => { await press('KeyE'); await c.sleep(900); await held('KeyW', 500); await held('KeyS', 700); await press('KeyE'); },
  async () => { await down('KeyR'); await c.until("G.S.mode === 'cut' || G.S.lesson?.saved || !G.S.lesson", 15000).catch(() => {}); await up('KeyR'); },      // until the picture goes dark: on a busy computer that takes longer than the 1.4 s it needs by the game's clock
];
try {
  await c.until("window.ready===true && document.getElementById('load').hidden", 60000); console.log('main button:', await c.ev("document.activeElement.id")); await click(c, '#learn'); await c.sleep(400); await c.ev('G.S.mute=true');
  if (+from) { for (let i = 0; i < +from; i++) { await press('KeyN'); await c.sleep(150); await c.until("G.S.mode !== 'cut'"); } await c.sleep(1200); console.log('skipped to', JSON.stringify(await q())); }
  for (let i = +from; i < +to; i++) { const z = await q(); if (z.i > i) { console.log('     lesson', i + 1, 'left out'); continue; } await DO[i](); let n = 0; await past(i, 60000, async (z) => { if (++n % 60 === 0) console.log('     waiting', JSON.stringify(z)); if (i === 0 && z.kmh < 12) await held('KeyW', 150); if (i === 0 || (i === 4 && z.crawl < 5.2)) await road(); if (i === 4 && z.crawl >= 5.2) await stop(); if (i === 0 && n % 25 === 20) { await press('KeyA', 300); await press('KeyD', 450); await press('KeyA', 150); await press('KeyS', 200); } if (i === 1 && n % 25 === 20) await press('KeyC', 90); if (i === 2 && !z.low && n % 25 === 20) { await stop(); if (!(await q()).low) await press('KeyL'); } if (i === 4 && z.crawl < 5.2 && n % 25 === 20) await press('Equal'); if (i === 6 && !z.job && n % 25 === 20) { await stop(); await press('KeyU'); } if (i === 8) { if (n % 25 === 10) await held('KeyW', 500); } if (i === 9 && z.line && !z.job && n % 12 === 11) { await held('KeyG', 600); await press('KeyQ'); } if (i === 11 && z.items && !z.job && n % 12 === 11) { await stop(); await press('KeyB'); } if (i === 12 && z.mode === 'foot' && n % 12 === 11) await press('KeyE'); }); }
  await c.sleep(700); console.log('end:', await c.ev("JSON.stringify([G.S.mode, document.getElementById('menu').hidden, document.getElementById('best').textContent, document.activeElement.id, localStorage.getItem('ct-learned')])"), sec()); await c.shot('learned.jpg');
} catch (e) { console.log('stopped:', e.message); }
console.log(c.logs.filter((l) => !l.includes('toNonIndexed')).slice(0, 8).join('\n')); await c.close();
