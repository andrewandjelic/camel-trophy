/* The last climb again and again, each time with another run-up. Every run turns out a little different, so look at several.
   node climbs.mjs <port> [run-up km/h ...] */
import fs from 'fs'; import { open } from './cdp.mjs';
const [, , port = 8093, ...runs] = process.argv, c = await open(`http://localhost:${port}/#sabah`, { w: 480, h: 300 });
let up = 0, all = 0; try { await c.until('window.ready===true', 25000); await c.ev(fs.readFileSync(new URL('./bot.js', import.meta.url), 'utf8'));
  for (const kmh of runs.length ? runs : [17, 18, 19, 20, 21, 23, 25]) { const r = await c.ev(`(async () => {
    await B.begin(7); let r = await B.go({ to: 1202, kmh: ${+kmh}, secs: 60, stuck: 2 }), n = 0, over = 0, back = 0, end = 0;
    while (G.S.score.climb == null && n < 13) { n++; if (end) back = Math.max(back, end - G.pos.s); const w = await B.winch(1202); end = 0; if (G.truck.up < 0.4) { over++; G.key.add('KeyR'); await B.wait(1.6); G.key.clear(); await B.wait(6); } else { await B.wait(1); } end = G.pos.s; if (G.pos.s > 1188 || w === 'no tree') { r = await B.go({ to: 1202, kmh: 10, secs: 60, stuck: 2 }); end = 0; } }
    const o = B.out(r); return (o.score.climb ? 'up' : 'NOT UP, at ' + o.s + ' m') + ', ' + o.t + ' s, ' + (o.score.climb ?? 0) + ' points, ' + n + ' cables, tipped over ' + over + ', rolled back ' + back.toFixed(1) + ' m at most'; })()`); console.log(`run-up ${kmh} km/h:`, r); all++; if (/^up/.test(r)) up++; }
} catch (e) { console.log('ERR', e.message); }
console.log(c.logs.slice(0, 6).join('\n')); await c.close(); console.log(up && up >= 0.7 * all ? 'ok  ' : 'BAD ', `she gets up the last climb in ${up} of ${all} runs`);      // it is meant to be hard: two of seven may fail
