/* Each vehicle in the real game: node vehicles.mjs <port> [kind ...]. Picks it on the first page, starts the day, looks from every camera, has the co-driver lay the ladders, collect them and run the cable out and in, and winches. */
import { open } from './cdp.mjs'; const [, , port, ...only] = process.argv; if (only.some((k) => !['110', '90', 'disco'].includes(k))) process.env.SECRET = '1'; const c = await open(`http://localhost:${port}/#sabah`, { w: 1280, h: 720 }); let bad = 0; const say = (ok, t) => { console.log(ok ? 'ok  ' : 'BAD ', t); bad += !ok; };
try {
  await c.until('window.ready && G.S.mode === "menu"', 60000); await c.sleep(500);
  for (const k of only.length ? only : ['110', '90', 'disco']) {
    const ms = await c.ev(`(() => { const t = performance.now(); document.querySelector('[data-kind="${k}"]').click(); return performance.now() - t; })()`); await c.sleep(2500); await c.shot(`veh-${k}-menu.jpg`);
    say(await c.ev(`G.truck.S.kind === '${k}' && G.model.S.kind === '${k}' && G.S.mode === 'menu'`), `${k} chosen, ${ms.toFixed(0)} ms`);
    await c.ev('G.begin(0); 1'); await c.sleep(300); await c.ev('G.S.stop = true; 1');
    for (const [i, n] of [[0, 'behind'], [1, 'bonnet'], [2, 'cab']]) { await c.ev(`G.S.cam = ${i}; G.S.snap = 1; G.key.add('KeyW'); G.run(1.2); G.key.clear(); G.draw(); 1`); await c.shot(`veh-${k}-${n}.jpg`); }
    say(await c.ev('G.truck.speed > 1'), `${k} drives: ${(await c.ev('G.truck.speed')).toFixed(1)} m/s`);
    await c.ev('G.S.cam = 0; G.key.add("KeyS"); for (let i = 0; i < 60 && G.truck.speed > 0.3; i++) G.run(0.1); G.key.clear(); G.run(1); 1');
    const job = async (key, test, name, at) => { await c.ev(`G.tap('${key}'); 1`); let t = 0, done = false, shots = [...at]; while (t < 45 && !done) { await c.ev('G.run(0.5); 1'); t += 0.5; if (shots.length && t >= shots[0]) { shots.shift(); await c.ev(`(() => { const T = G.truck, q = T.on(-4.6, 1.9, 3.2), p = T.on(-0.6, 0.9, 0.3); G.cam.position.set(...q); G.cam.lookAt(...p); G.cam.fov = 45; G.cam.updateProjectionMatrix(); G.renderer.setRenderTarget(null); G.renderer.render(G.scene, G.cam); })()`); await c.shot(`veh-${k}-${name}-${t}.jpg`); } done = await c.ev(`!G.S.job && (${test})`); } say(done, `${k} ${name}: ${t} s${done ? '' : ' - ' + await c.ev('document.getElementById("say").textContent + " pull " + G.truck.winch.tension.toFixed(0)')}`); await c.ev('G.run(6); 1'); };
    await job('KeyB', 'G.world.items.length === 4', 'lay', [0.5, 2.5, 4]); await job('KeyB', 'G.world.items.length === 0 && G.S.ladders === 4', 'collect', []);
    await job('KeyQ', '!!G.truck.lineSet', 'cable', [1.5]); if (await c.ev('!!G.truck.lineSet')) { const a = await c.ev('G.truck.lineLen()'); await c.ev('G.key.add("KeyT"); G.run(5); G.key.clear(); G.run(1); 1'); const b = await c.ev('G.truck.lineLen()'); say(b < a - 0.3, `${k} winches: ${a.toFixed(1)} -> ${b.toFixed(1)} m`); await c.ev('G.key.add("KeyG"); G.run(6); G.key.clear(); G.key.add("KeyS"); for (let i = 0; i < 60 && Math.abs(G.truck.speed) > 0.3; i++) G.run(0.1); G.key.clear(); G.run(1); G.key.add("KeyG"); G.run(2); G.key.clear(); G.run(1); 1'); await job('KeyQ', '!G.truck.lineSet', 'stow', []); }
    await c.ev('G.S.stop = false; 1');
  }
  say(!c.logs.length, `messages: ${c.logs.slice(0, 6).join(' | ') || 'none'}`);
} catch (e) { say(false, e.message); console.log(c.logs.slice(0, 6).join('\n')); } console.log(bad ? `${bad} BAD` : 'all good'); await c.close();
