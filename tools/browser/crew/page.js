/* helpers inside the page: stages, cameras of my own, sheets of pictures */
G.S.mute = true; G.S.stop = true;
window.at = (i, s, d = 0, cam = 0, yaw = 0) => { G.begin(i); document.getElementById('brief').style.display = 'none'; document.getElementById('hud').style.display = 'none'; if (s != null) { G.truck.place(s, d, yaw); for (let k = 0; k < 200; k++) G.truck.step(1 / 240); } G.S.cam = cam; G.S.snap = 1; G.truck.v.fill(0); G.S.held = 1; G.truck.input.hand = 1; for (let k = 0; k < 5; k++) G.sim(1 / 60); };
window.stand = (s, d, S, D, p = -0.05, h = 0) => { const w = G.world, a = w.at(s, d), b = w.at(S, D); if (G.S.mode !== 'foot') G.tap('KeyE'); const f = G.foot; f.x = a.x; f.z = a.z; f.y = w.height(a.x, a.z) + h; f.yaw = Math.atan2(b.x - a.x, b.z - a.z); f.pitch = p; };
window.down = () => { for (const W of G.truck.wheel) { const R = G.truck.R, l = Math.hypot(R[2], R[8]); G.world.items.push({ x: W.c[0] + R[2] / l * 0.95, z: W.c[2] + R[8] / l * 0.95, fx: R[2] / l, fz: R[8] / l }); } G.S.ladders = 0; G.model.setLadders(0); G.fx().ladders(); };   // ladders already laid
window.move = (dz, dx = 0) => { const T = G.truck, R = T.R; const yaw = Math.atan2(R[2], R[8]); T.placeAt(T.p[0] + R[2] * dz + R[0] * dx, T.p[2] + R[8] * dz + R[6] * dx, yaw); for (let k = 0; k < 200; k++) T.step(1 / 240); T.v.fill(0); T.om.fill(0); G.S.held = 1; G.crew().last = null; for (let k = 0; k < 3; k++) G.sim(1 / 60); };
{ const cam = G.cam, base = Object.getPrototypeOf(cam).updateMatrixWorld; window.lens = null; cam.updateMatrixWorld = function (f) { if (window.lens) { const l = lens(); this.position.set(...l.eye); this.fov = l.fov || 40; this.updateProjectionMatrix(); this.lookAt(...l.to); } return base.call(this, f); }; }
const man = () => { const o = G.crew().out; return [o[0], o[1], o[2], o[3]]; }, tr = (x, y, z) => { const T = G.truck; return [...T.point([x, y - 0.95, z])]; };
window.LENS = {
  chase: null,
  /** beside the truck, on his side of it, some metres out */
  side: () => { const [x, y, z] = man(), T = G.truck, b = T.toBody([x - T.p[0], 0, z - T.p[2]]), s = window.sideOf = Math.abs(b[0]) > 0.5 ? Math.sign(b[0]) : (window.sideOf || -1), e = tr(b[0] + s * 4.4, 1.7, b[2] + 1.6); e[1] = Math.max(e[1], G.world.height(e[0], e[2]) + 0.5); return { eye: e, to: [x, y + 0.95, z], fov: 40 }; },
  back: () => { const [x, y, z] = man(), T = G.truck, b = T.toBody([x - T.p[0], 0, z - T.p[2]]), s = Math.abs(b[0]) > 0.5 ? Math.sign(b[0]) : 1, e = tr(b[0] + s * 1.8, 1.8, b[2] - 4.0); e[1] = Math.max(e[1], G.world.height(e[0], e[2]) + 0.5); return { eye: e, to: [x, y + 0.95, z], fov: 40 }; },
  front: () => { const [x, y, z] = man(), T = G.truck, b = T.toBody([x - T.p[0], 0, z - T.p[2]]), e = tr(b[0] * 1.2, 1.6, b[2] + 4.2); e[1] = Math.max(e[1], G.world.height(e[0], e[2]) + 0.5); return { eye: e, to: [x, y + 0.95, z], fov: 40 }; },
  wide: () => { const T = G.truck, e = tr(-6.5, 3.0, -5.5); e[1] = Math.max(e[1], G.world.height(e[0], e[2]) + 0.6); return { eye: e, to: tr(0, 0.9, 0.3), fov: 46 }; },
  left: () => { const e = tr(6.5, 3.0, 5.0); e[1] = Math.max(e[1], G.world.height(e[0], e[2]) + 0.6); return { eye: e, to: tr(0, 0.9, 0.3), fov: 46 }; },
  near: () => { const [x, y, z, a] = man(), r = window.nearAt || [2.2, 1.5, 1.6], s = Math.sin(a), c = Math.cos(a), e = [x + c * r[0] + s * r[2], y + r[1], z - s * r[0] + c * r[2]]; e[1] = Math.max(e[1], G.world.height(e[0], e[2]) + 0.4); return { eye: e, to: [x, y + 0.95, z], fov: 42 }; },
};
window.film = {
  t: 0,
  start(cams, cols, rows, tw, th) { this.cams = cams; this.s = Object.fromEntries(cams.map((k) => { const c = document.createElement('canvas'); c.width = cols * tw; c.height = rows * th; return [k, c]; })); Object.assign(this, { cols, tw, th, t: 0 }); },
  skip(T) { for (let i = 0; i < Math.round(T * 60); i++) G.sim(1 / 60); this.t = T; },
  /** take the picture of now with every camera, then let the game run on */
  shot(i, every) {
    const v = document.getElementById('view'), S = G.S, m = S.mode; this.cams.forEach((k, j) => { window.lens = LENS[k]; if (j) S.mode = 'pause'; else { S.mode = m; G.crew().draw(); } if (!j) { S.mode = 'drive' === m || 'foot' === m ? m : m; } S.mode = 'pause'; G.crew().draw(); G.draw(); S.mode = m; const g = this.s[k].getContext('2d'), x = (i % this.cols) * this.tw, y = Math.floor(i / this.cols) * this.th; if (!i) { g.fillStyle = '#222'; g.fillRect(0, 0, 9999, 9999); } g.drawImage(v, x, y, this.tw, this.th); g.fillStyle = '#fff'; g.font = '16px Arial'; g.shadowColor = '#000'; g.shadowBlur = 3; g.fillText(this.t.toFixed(2), x + 6, y + 18); g.shadowBlur = 0; });
    window.lens = null; const n = Math.round(every * 60); for (let q = 0; q < n; q++) G.sim(1 / 60); this.t += every;
  },
  data(k) { return this.s[k].toDataURL('image/jpeg', 0.88); },
};
