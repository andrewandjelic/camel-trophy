/* node film.mjs <prefix> "<setup js>" "<trigger js>" <seconds> [every=0.3] [cams=follow,wide] [from=0]: contact sheets of a job, one per camera */
import { open, out } from '../cdp.mjs'; import fs from 'fs';
const [, , pre, setup, go, secs, every = '0.3', cams = 'side,wide', from = '0'] = process.argv, W = +(process.env.W || 800), H = +(process.env.H || 600), cols = +(process.env.COLS || 4), rows = +(process.env.ROWS || 3), tw = +(process.env.TW || 400);
const c = await open(`http://localhost:${process.env.PORT || 8093}/`, { w: W, h: H, port: 9500 + (process.pid % 90) });
try {
  await c.until('window.ready===true', 25000); await c.ev(fs.readFileSync(new URL('./page.js', import.meta.url), 'utf8')); await c.ev(setup); await c.ev(go);
  console.log('job', await c.ev('JSON.stringify({text:G.S.job&&G.S.job.text, all:G.S.job&&G.S.job.all, rows:G.crew().rows&&G.crew().rows.length, ev:G.crew().events.length})'));
  const n = Math.max(1, Math.round((+secs - +from) / +every) + 1), per = cols * rows, list = cams.split(','); await c.ev(`film.start(${JSON.stringify(list)}, ${cols}, ${rows}, ${tw}, ${Math.round(tw * H / W)}); film.skip(${+from})`);
  for (let i = 0; i < n; i++) { await c.ev(`film.shot(${i % per}, ${+every})`); if (i % per === per - 1 || i === n - 1) for (const k of list) { const u = await c.ev(`film.data('${k}')`); fs.writeFileSync(out(`${pre}-${k}-${Math.floor(i / per)}.jpg`), Buffer.from(u.split(',')[1], 'base64')); } }
  console.log(await c.ev('JSON.stringify({items:G.world.items.length, ladders:G.S.ladders, rack:G.model.ladders.map(l=>l.visible), job:!!G.S.job, seat:G.crew().seat, line:!!G.truck.lineSet})'));
} catch (e) { console.log('ERR', e.message); }
console.log(c.logs.slice(0, 12).join('\n').slice(0, 3000)); await c.close();
