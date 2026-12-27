/* The stills of the loading pages and the four small pictures of the years, taken of the game's own first pages: node tools/browser/stills.mjs <port> [plain | sabah | andes | australia | yard].
 * They go to assets/stills: <name>.jpg, 1000 x 500 and slightly out of focus, for the loading page, and <name>-s.jpg, 240 x 144, for the row of years. Twice as wide as high, so they lie exactly over the living picture in every window up to that shape: the eye of the first page keeps the height of its picture. Take them again whenever a first page has changed. */
import { open } from './cdp.mjs'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const [, , port = 8093, only] = process.argv, TO = fileURLToPath(new URL('../../assets/stills/', import.meta.url)), HASH = { plain: '#plain', sabah: '#sabah', andes: '#andes', australia: '#australia', yard: '#trial' }, MOST = 45000, SMALL = 13000; fs.mkdirSync(TO, { recursive: true }); let bad = 0;
const c = await open(`http://localhost:${port}/${HASH[only || 'plain']}`, { w: 1600, h: 800, limit: 290 }), names = only ? [only] : Object.keys(HASH);
try {
  await c.ev(`localStorage.clear(); localStorage.setItem('ct-grade', 'fine'); 1`);
  for (const name of names) {
    await c.send('Page.navigate', { url: `http://localhost:${port}/?still=${name}${HASH[name]}` }); await c.sleep(1500); await c.until('window.ready === true && G.S.mode === "menu"', 45000); await c.sleep(2500);
    const [large, small] = JSON.parse(await c.ev(`(() => {
      G.S.stop = true; document.querySelector('.mate[aria-pressed=true]').click(); G.S.menuT = 0.5; for (let i = 0; i < 3; i++) G.draw(); const from = G.renderer.domElement, W = from.width, H = from.height, take = (w, h, soft, x, y, k, most) => { let q = from, a = x * W, b = y * H, l = k * W, m = l * h / w; const v = document.createElement('canvas'), n = document.createElement('canvas'), g = v.getContext('2d'), e = n.getContext('2d'); v.width = 2 * w; v.height = 2 * h; n.width = w; n.height = h; g.imageSmoothingQuality = e.imageSmoothingQuality = 'high'; g.drawImage(q, a, b, l, m, 0, 0, 2 * w, 2 * h); if (soft) e.filter = 'blur(' + soft + 'px)'; e.drawImage(v, -6, -6 * h / w, w + 12, h + 12 * h / w); for (let f = 0.86; f > 0.2; f -= 0.03) { const u = n.toDataURL('image/jpeg', f); if (u.length * 0.75 < most * 0.97) return u.split(',')[1]; } return ''; };
      return JSON.stringify([take(1000, 500, 1.1, 0, 0, 1, ${MOST}), take(240, 144, 0, 0.30, 0.115, 0.625, ${SMALL})]); })()`));
    for (const [f, b, most] of [[name + '.jpg', large, MOST], ...(name === 'yard' ? [] : [[name + '-s.jpg', small, SMALL]])]) { const q = Buffer.from(b, 'base64'), ok = q.length > 3000 && q.length < most; bad += !ok; fs.writeFileSync(path.join(TO, f), q); console.log(ok ? 'ok  ' : 'BAD ', f, q.length, 'bytes'); }
  }
} catch (e) { bad++; console.log('BAD ', e.message.slice(0, 600)); }
const log = c.logs.filter((l) => /error|exception/i.test(l) && !/stills/.test(l)); if (log.length) { bad++; console.log('BAD ', log[0].slice(0, 400)); } console.log(bad ? bad + ' BAD' : 'all good'); await c.close(); process.exit(bad ? 1 : 0);
