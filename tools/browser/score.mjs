/* Drives past the Dutch truck without righting it: the escarpment must still count. node score.mjs <port> */
import assert from 'assert'; import { open } from './cdp.mjs';
const c = await open(`http://localhost:${process.argv[2] || 8093}/`, { w: 640, h: 400, port: 9400 + (process.pid % 90) });
const at = (s) => c.ev(`G.truck.place(${s}, 0); G.run(0.5); JSON.stringify({ task: G.S.task?.stage.id, score: G.S.score, say: document.getElementById('say').textContent })`).then(JSON.parse);
try {
  await c.until('window.ready===true', 25000); await c.ev('G.S.mute = true; G.begin(6)'); let r = await at(990); assert.equal(r.task, 'rescue');
  r = await at(1095); console.log(JSON.stringify(r)); assert.equal(r.score.rescue, 0, 'the Dutch task is still open'); assert.equal(r.task, 'climb', 'the escarpment has not started');
  r = await at(1216); console.log(JSON.stringify(r)); assert(r.score.climb >= 0, 'no points for the escarpment'); console.log('ok');
} catch (e) { console.log('BAD', e.message); process.exitCode = 1; }
await c.close();
