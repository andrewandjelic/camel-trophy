/* node check.mjs [case ...]: plays the co-driver's jobs in the headless game, 60 frames a second, and measures what is really drawn. No names: all of them, a few at a time.
   Results are kept in ../out/crew.json; `node check.mjs table` prints them. */
import { open, out } from '../cdp.mjs'; import fs from 'fs'; import { fileURLToPath } from 'url';
const here = (f) => fileURLToPath(new URL(f, import.meta.url)), rd = (f) => fs.readFileSync(here(f), 'utf8'), KEEP = out('crew.json'), kept = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}, names = process.argv.slice(2);
if (names[0] === 'table') { for (const [k, r] of Object.entries(kept)) console.log(k.padEnd(14), r.bad.length ? 'BAD ' + r.bad.join(' | ') : 'ok', `job ${r.all} s, gap ${r.gap}, plan ${r.plan} ms, ${r.ms} ms a frame`); process.exit(); }
const c = await open(`http://localhost:${process.env.PORT || 8093}/#sabah`, { w: 640, h: 480 }); let left = Date.now() + 50000;
try {
  await c.until('window.ready===true', 25000); for (const f of ['./page.js', './measure.js', './check.js', './rough.js']) if (fs.existsSync(here(f))) await c.ev(rd(f)); if (process.env.WHO) await c.ev(`G.crew().dress('${process.env.WHO}'); 1`);      // WHO=her: the other co-driver
  const all = await c.ev('Object.keys(CASES)'); for (const k of names.length ? names : all) {
    if (Date.now() > left) { console.log('out of time before', k); break; } const n0 = c.logs.length; let r; try { r = await c.ev(`CASES[${JSON.stringify(k)}]()`); } catch (e) { r = { bad: ['threw ' + e.message.slice(0, 300)] }; } const errs = c.logs.slice(n0).filter((l) => /error|exception|NaN/i.test(l)); if (errs.length) r.bad.push('console: ' + errs[0].slice(0, 200)); r.when = new Date().toISOString().slice(11, 19); kept[k] = r;
    console.log(`${r.bad.length ? 'BAD' : 'ok '} ${k}: ${r.text || ''} ${r.all ?? ''} s, back in his seat after ${r.secs} s; planned in ${r.plan} ms; picture and timer apart ${r.gap} s; ${r.ms} ms a frame; end ${JSON.stringify(r.end)} home ${JSON.stringify(r.home)}`); if (r.num) console.log('    ', Object.entries(r.num).map(([a, b]) => `${a} ${b}`).join(', ')); for (const q of ['behind', 'notes']) if (r[q]) console.log('    ', q, JSON.stringify(r[q])); for (const b of r.bad) console.log('     !!', b); fs.writeFileSync(KEEP, JSON.stringify(kept, null, 1));
  }
} catch (e) { console.log('ERR', e.message); }
if (c.logs.length) console.log(c.logs.slice(0, 8).join('\n').slice(0, 1500)); await c.close();
