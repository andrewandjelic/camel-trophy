/* Runs in the page: plays the game through its own keys, faster than real time. */
(async () => {
  const { SPEC } = await import('/src/vehicle.js'), { ROUTE } = await import('/src/world.js'), { S, key, tap, foot, pos, sim } = G, T = G.truck, W = G.world, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rest = (ms) => new Promise((r) => setTimeout(r, ms));
  const B = window.B = { log: [], t: 0, ROUTE, SPEC }; let say0 = ''; S.stop = true;
  const said = () => { const t = document.getElementById('say').textContent, b = document.getElementById('bName').textContent, on = document.getElementById('brief').classList.contains('on'); const k = t + '|' + (on ? b : ''); if (k !== say0) { say0 = k; B.log.push(`  ${B.t.toFixed(0)}s s=${pos.s.toFixed(0)} "${t}"${on ? ' [' + b + ']' : ''}`); } };
  /** one tick; waits in real time through the black-outs */
  const tick = async () => { sim(1 / 60); if (T.marks.length) G.model.update(T, W.wet); B.t += 1 / 60; if (S.mode === 'cut') { key.clear(); said(); while (S.mode === 'cut') { await rest(60); } said(); } if (Math.round(B.t * 60) % 12 === 0) said(); if (Math.round(B.t * 60) % 1800 === 0) { S.stop = false; await rest(40); S.stop = true; } };
  B.wait = async (secs, f) => { for (let i = 0; i < secs * 60; i++) { if (f?.()) return true; await tick(); } return !f; };
  const K = (k, on) => { if (on) key.add(k); else key.delete(k); };
  /** Drive with the keyboard: o = {to, kmh, d (number or f(s)), secs, winch, stuck: give up after this many still seconds} */
  B.go = async (o) => {
    let still = 0; const t0 = B.t; for (;;) {
      if (B.t - t0 > (o.secs || 120)) { key.clear(); return 'time'; } if (pos.s > o.to) { key.clear(); return 'there'; } if (S.mode === 'end') return 'end';
      const d = typeof o.d === 'function' ? o.d(pos.s) : o.d || 0, a = W.at(pos.s + 4.5 + Math.abs(T.speed) * 0.6, d), f = T.toBody([a.x - T.p[0], 0, a.z - T.p[2]]), want = clamp(Math.atan2(2 * 2.794 * f[0], f[0] ** 2 + f[2] ** 2) / SPEC.steer, -1, 1), v = T.speed * 3.6;
      K('KeyA', want > T.input.steer + 0.06); K('KeyD', want < T.input.steer - 0.06); K('KeyW', v < o.kmh); K('ShiftLeft', T.wheelSlip > 1.2 && o.gentle); K('KeyS', v > o.kmh + 6); K('KeyT', !!o.winch);
      if (o.stop?.()) { key.clear(); return 'stop'; } for (let i = 0; i < 4; i++) await tick(); still = Math.abs(T.speed) < 0.22 ? still + 4 / 60 : 0; if (still > (o.stuck || 3)) { key.clear(); return 'stuck'; }
    }
  };
  /** Lets go of everything, the winch that keeps running too. */
  const letGo = async () => { key.clear(); await tick(); if (S.wind?.run) { K('KeyT', 1); await tick(); key.clear(); await tick(); } };
  B.halt = async () => { key.clear(); for (let i = 0; i < 600 && Math.abs(T.speed) > 0.12; i++) { K('KeyS', T.speed > 0.4); await tick(); } key.clear(); await B.wait(0.6); };
  /** Pays out until there is no weight on the cable, and has it brought in. Asks again if she was still rolling. */
  const unhook = async () => { for (let i = 0; i < 5 && T.lineSet; i++) { await B.halt(); K('KeyG', 1); await B.wait(6, () => T.winch.tension < 700); key.clear(); await tick(); tap('KeyQ'); await B.wait(30, () => !S.job); } };
  /** Winch from a tree with the co-driver, until s > to or the cable is in. If the game says that one line is too weak here, he does what it says and lays it double. */
  B.winch = async (to) => {
    await B.halt(); await unhook(); const s0 = pos.s; tap('KeyQ'); if (!S.job) return 'no tree'; await B.wait(30, () => !S.job); if (!T.lineSet) return 'not hooked'; let len = T.lineLen(), parts = T.lineSet.parts, r = ''; const t0 = B.t;
    for (let i = 0; i < 1500; i++) { if (!T.lineSet) { r = 'lost'; break; } if (S.slim && parts === 1) { await letGo(); await unhook(); tap('KeyQ'); if (!S.job) return 'no tree'; await B.wait(30, () => !S.job); if (!T.lineSet) return 'not hooked'; len = T.lineLen(); parts = Math.max(2, T.lineSet.parts); } const a = T.anchor(), f = T.toBody([a[0] - T.p[0], 0, a[2] - T.p[2]]); K('KeyT', 1); K('KeyW', T.speed < 0.7); K('KeyA', f[0] > 0.6); K('KeyD', f[0] < -0.6); for (let j = 0; j < 6; j++) await tick(); if (T.lineLen() < 3.6 || pos.s > to) { r = 'in'; break; } B.peak = Math.max(B.peak || 0, T.winch.tension); }
    await letGo(); await unhook(); B.log.push(`  winch ${s0.toFixed(0)}->${pos.s.toFixed(0)} ${parts}-part ${len.toFixed(0)} m, ${(B.t - t0).toFixed(0)} s, ${r}${T.lineSet ? ' STILL HOOKED' : ''}`); return r;
  };
  /** Winch to the next tree, put the ladders under the wheels while the cable holds her, then unhook. */
  B.ladderWinch = async (to) => {
    const s0 = pos.s, W0 = G.world; tap('KeyQ'); if (!S.job) return 'no tree'; await B.wait(30, () => !S.job); if (!T.lineSet) return 'not hooked';
    const pull = async (f) => { for (let i = 0; i < 1500; i++) { const a = T.anchor(), q = T.toBody([a[0] - T.p[0], 0, a[2] - T.p[2]]); K('KeyT', 1); K('KeyW', T.speed < 0.7); K('KeyA', q[0] > 0.6); K('KeyD', q[0] < -0.6); for (let j = 0; j < 6; j++) await tick(); if (f()) break; } await letGo(); await B.wait(0.5); };
    await pull(() => T.lineLen() < 5.6 || pos.s > to); if (W0.items.length) { tap('KeyB'); await B.wait(30, () => !S.job); }
    tap('KeyB'); await B.wait(30, () => !S.job); const n = W0.items.length, s1 = pos.s; await pull(() => pos.s > s1 + 1.0 || T.lineLen() < 3); K('KeyG', 1); await B.wait(6, () => T.winch.tension < 700); key.clear(); const on = T.wheel.filter((w) => w.g.fixed).length; tap('KeyQ'); await B.wait(30, () => !T.lineSet && !S.job); await B.wait(3);
    B.log.push(`  ladder winch ${s0.toFixed(0)}->${s1.toFixed(0)}, ladders ${n}, wheels on them ${on}, 3 s after unhooking at ${pos.s.toFixed(1)}, up ${T.up.toFixed(2)}`); return 'ok';
  };
  B.walk = async (x, z, r = 0.7, secs = 60) => { let best = 1e9, bad = 0; for (let i = 0; i < secs * 60; i++) { const dx = x - foot.x, dz = z - foot.z, d = Math.hypot(dx, dz); if (d < r) { key.clear(); await tick(); return true; } foot.yaw = Math.atan2(dx, dz) + (bad > 0 ? 1.2 * (B.side || 1) : 0); K('KeyW', 1); await tick(); if (d < best - 0.01) { best = d; B.still = 0; } else if (++B.still > 40) { bad = 50; B.still = 0; best = d; B.side = -(B.side || 1); } bad--; } key.clear(); return false; };
  /** round the truck to a spot beside it, by its corners */
  B.round = async (x, z) => { const c = [[1.9, 3.2], [1.9, -3.5], [-1.9, -3.5], [-1.9, 3.2]], at = (q) => { const p = T.point([q[0], 0, q[1]]); return [p[0], p[2]]; }, me = T.toBody([foot.x - T.p[0], 0, foot.z - T.p[2]]), near = (u, v) => c.map((q, i) => [Math.hypot(q[0] - u, q[1] - v) + (Math.sign(q[0]) !== Math.sign(u) ? 9 : 0), i]).sort((a, b) => a[0] - b[0])[0][1]; let i = near(me[0], me[2]); const j = near(x, z), step = (j - i + 4) % 4 === 3 ? 3 : 1; for (;;) { await B.walk(...at(c[i]), 0.6, 12); if (i === j) break; i = (i + step) % 4; } return B.walk(...at([x, z]), 0.5, 12); };
  B.press = async (code, label) => { await B.wait(0.12); const list = [...document.querySelectorAll('#prompt span')].map((s) => s.textContent); if (label && !list.some((t) => t.includes(label))) { S.stop = false; await rest(140); S.stop = true; } const l2 = [...document.querySelectorAll('#prompt span')].map((s) => s.textContent), ok = !label || l2.some((t) => t.includes(label)); B.log.push(`  ${ok ? 'press' : 'MISSING PROMPT'} ${code} "${label}"${ok ? '' : ' have ' + JSON.stringify(l2)}`); if (ok) tap(code); await B.wait(0.1); return ok; };
  B.begin = async (i) => { key.clear(); G.begin(i); S.stop = true; S.mute = true; B.t = 0; say0 = ''; B.peak = 0; await rest(30); await tick(); };
  B.out = (x) => { const r = { result: x, s: +pos.s.toFixed(1), t: +B.t.toFixed(0), clock: +S.clock.toFixed(0), mode: S.mode, score: S.score, task: S.task && [S.task.stage.id, +S.task.t.toFixed(0), S.task.pen], damage: +T.damage.toFixed(1), up: +T.up.toFixed(2), hits: B.hits, log: B.log.splice(0) }; B.hits = {}; return r; };
  // count the sounds the truck asks for, instead of playing them
  B.hits = {}; const push = T.hits.push.bind(T.hits); T.hits.push = (...a) => { for (const h of a) { const q = B.hits[h[0]] ||= [0, 0]; q[0]++; q[1] = Math.max(q[1], +h[1].toFixed(2)); } return push(...a); };
  return 'bot ready';
})()
