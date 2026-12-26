/* Opens the one-file version from a folder, as a double-click does: node one.mjs <file> <picture> [#sabah or #andes, another chapter than the first] */
import { pathToFileURL } from 'url'; import { open } from './cdp.mjs';
const [, , file, pic, map = ''] = process.argv, t0 = Date.now(), href = pathToFileURL(file).href + map, c = await open(href, { w: 1280, h: 720 });
const say = (n, ok, more = '') => console.log(`${ok ? 'ok ' : 'BAD'} ${n} ${more}`);
try {
  console.log('address', await c.ev('location.href'), '| server in between:', (await c.ev('location.protocol')) !== 'file:');
  for (let i = 0; !(await c.ev('window.ready===true')); i++) { if (i > 600 || c.logs.some((l) => /^\[(error|exception)/.test(l))) throw new Error('the game did not get ready'); await c.sleep(200); } say('start screen up', true, `after ${((Date.now() - t0) / 1000).toFixed(1)} s, browser start included`);
  say('nothing fetched from the internet', (await c.ev(`performance.getEntriesByType('resource').filter((e) => /^https?:/.test(e.name)).length`)) === 0);
  say('packed text is gone from the page', (await c.ev(`document.querySelectorAll('script[data-file]').length`)) === 0);
  const at = await c.ev(`(() => { const r = document.getElementById('go').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 }); await c.sleep(6000);
  const s = await c.ev(`({ mode: G.S.mode, sound: !!G.sound, state: G.sound?.c.state, time: G.sound?.c.currentTime, thread: !!G.sound?.n, best: (() => { try { localStorage.setItem('t', '1'); const v = localStorage.getItem('t'); localStorage.removeItem('t'); return v; } catch (e) { return e.message; } })() })`);
  say('driving', s.mode === 'drive', JSON.stringify(s)); say('sound thread runs', s.thread && s.state === 'running' && s.time > 1);
  await c.ev(`window.an = G.sound.c.createAnalyser(); an.fftSize = 32768; G.sound.out.connect(an); G.key.add('KeyW')`); await c.sleep(4000);
  const q = await c.ev(`(() => { const x = new Float32Array(an.fftSize); an.getFloatTimeDomainData(x); return { rms: Math.sqrt(x.reduce((a, b) => a + b * b, 0) / x.length), kmh: Math.abs(G.truck.speed ?? 0) * 3.6 }; })()`);
  say('sound comes out', q.rms > 1e-4, `level ${(20 * Math.log10(q.rms + 1e-9)).toFixed(1)} dB`); say('she moves', q.kmh > 1, `${q.kmh.toFixed(1)} km/h`);
  await c.ev(`G.key.clear()`); await c.shot(pic);
} catch (e) { say('stopped', false, e.message); await c.shot(pic).catch(() => {}); }
const L = c.logs.filter((l) => !/toNonIndexed/.test(l)); say('no messages in the console', !L.length, L.slice(0, 6).join(' // ').slice(0, 900)); await c.close();
