/* The photographer's pictures: the truck with the animals behind her, from where somebody with a camera would go and stand. For three pictures the eye of the game is his, behind a white flash; what the last of them shows is kept as a print, on the screen for some seconds, then in the album on the pause page and under the results. A click on one of them saves it. */
const W = 1200, H = 800, SMALL = 0.06, RAD = Math.PI / 180, turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), BODY = [[-1, -2.4], [1, -2.4], [-1, 2.4], [1, 2.4]], DOORS = [...BODY, [-1, -3.3], [1, -3.3], [-1.8, 0.8], [1.8, 0.8]];      // SMALL: an animal that takes up less of the picture's height is a speck. BODY: the corners of a truck, seen from above, to its left and ahead, m. DOORS: and of one with its doors open
export class Album {
  constructor({ world, truck, cam, S, sun, front, where = 'Tanzania, May 1991' }) { Object.assign(this, { world, truck, cam, S, sun, front, where, left: 0, prints: [] }); this.page(); }
  /** Where he stands and which way he looks: truck and animals both in the picture, beside each other, and as many of the animals as he can really see from there. He steps back and takes a long lens: that brings them up to the truck. L: the animals, tall: how high they are. */
  pose(L, tall) {
    const { world: w, truck: t } = this, X = t.p[0], Z = t.p[2], G = (x, z) => w.height(x, z), n = L.length, long1 = 1.6 * tall ** 0.6, mx = L.reduce((s, a) => s + a.x, 0) / n, mz = L.reduce((s, a) => s + a.z, 0) / n, a0 = Math.atan2(mz - Z, mx - X), nose = Math.atan2(t.R[8], t.R[2]), top = t.p[1] + 1.55, D = Math.hypot(mx - X, mz - Z) + 24, { bushes, things } = this.front(D), wood = w.trunks.filter((q) => !q.of && Math.hypot(q.x - X, q.z - Z) < D); let best = -1e9, b = null;
    for (const side of [-1, 1]) for (const e of [4, 7, 11, 16, 22, 30, 40]) for (const r of [8, 10.5, 13.5, 17, 21]) {
      const a = a0 + Math.PI + side * e * RAD, x = X + r * Math.cos(a), z = Z + r * Math.sin(a), eye = Math.max(G(x, z) + 1.45, t.p[1] - 0.2), aT = Math.atan2(Z - z, X - x), long = Math.abs(Math.sin(turn(aT - nose))), half = 1.0 + 1.5 * long, hT = Math.atan(half / r);
      /** Is that place, y high, to be seen from here? Hills, trunks, bushes and the truck itself may be in between. How much is hidden, 0 to 1. */
      const hidden = (px, pz, y, own) => { const far = Math.hypot(px - x, pz - z), c = (px - x) / far, s = (pz - z) / far; let k = 0; for (let f = 2.5; f < far - 2.5; f += 1.3) if (G(x + f * c, z + f * s) > eye + (y - eye) * f / far) return 1; for (const q of wood) { const f = (q.x - x) * c + (q.z - z) * s, o = Math.abs((q.z - z) * c - (q.x - x) * s); if (f > -1 && f < far - 1 && o < q.r + (f < 5 ? 1.6 : 0.35)) k += f < 5 ? 1 : 0.6; } for (const q of bushes) { const f = (q.x - x) * c + (q.z - z) * s, o = Math.abs((q.z - z) * c - (q.x - x) * s); if (f > -1 && f < far - 1 && o < 0.6 * q.w + 0.3 && q.y + 0.9 * q.h > eye + (y - eye) * Math.max(0, f) / far) k += 1; } if (own && far > r) { const f = (X - x) * c + (Z - z) * s, o = Math.abs((Z - z) * c - (X - x) * s); if (o < half + 0.3 && eye + (y - eye) * f / far < top) k += 1; } return Math.min(1, k); };
      const bad = 5 * hidden(X, Z, t.p[1] + 0.4, false) + (Math.abs(G(x, z) - (t.p[1] - 0.9)) > 2 ? 6 : 0) + (things.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.2) ? 16.8 : 0); if (12.4 - bad < best) continue;      // whatever the animals look like from there, it cannot be better than what there is
      const on = []; for (const q of L) { const v = 1 - hidden(q.x, q.z, q.y + 0.72 * tall, true); if (v < 0.5) continue; const d = Math.hypot(q.x - x, q.z - z); on.push([turn(Math.atan2(q.z - z, q.x - x) - aT), Math.atan(0.5 * long1 / d), d, v, (q.y - eye) / d, (q.y + tall - eye) / d]); } on.sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])); const foot = (t.p[1] - 1.05 - eye) / r, roof = (top + 0.35 - eye) / r;
      /** The picture with the truck and the first m of them in it, counted from the truck outwards, and how good it is: how many, how large, how much of it is the truck. Everyone more makes it wider and all of them smaller. half: half its height, pitch: how far up he looks, both for one metre of way. fit: how many are no specks. */
      const take = (m) => {
        let lo = -hT, hi = hT, a = foot, b = roof, seen = 0, sum = 0, fit = 0, cut = 0; for (let i = 0; i < m; i++) { const [o, h, d, v, f, g] = on[i]; lo = Math.min(lo, o - h); hi = Math.max(hi, o + h); a = Math.min(a, f); b = Math.max(b, g); seen += v; sum += d * v; }
        const wide = Math.max(15 * RAD, 1.12 * (hi - lo)), need = 0.54 * (b - a), half = Math.max(Math.tan(Math.min(wide, 60 * RAD) / 2) * H / W, need), all = 2 * Math.atan(half * W / H), mid = (lo + hi) / 2, size = m ? tall * seen / sum / (2 * half) : 0; on.forEach(([o, h, d], i) => { const e = Math.abs(o - mid); if (i < m && e + 0.6 * h < all / 2 && tall / d / (2 * half) >= SMALL) fit++; if (e < all / 2 + h && e > all / 2 - 0.6 * h) cut++; });
        return { seen, fit, size, all, half, mid, far: m ? sum / seen : 60, pitch: (a + b) / 2 + 0.35 * (half - need), s: 3.4 * Math.min(seen, 4) / Math.min(n, 4) + 2.6 * Math.min(1, size / 0.15) + 2.2 * Math.min(fit, 2, n) - 4 * Math.abs(2 * hT / all - 0.46) - 0.3 * Math.max(0, wide / RAD - 52) - 0.5 * cut };
      }; let u = take(0); for (let m = 1; m <= on.length; m++) { const q = take(m); if (q.s > u.s) u = q; } const { all, mid } = u;
      let s = u.s + 0.9 * Math.min(long, 0.85) - bad; let cover = 0; for (const q of things) { const d = Math.hypot(q.x - x, q.z - z); if (d < q.r + 1.2 || d > r + 1) continue; const o = Math.abs(turn(Math.atan2(q.z - z, q.x - x) - aT - mid)), h = Math.atan(q.r / d); if (o < all / 2 + h) cover += Math.min(2 * h, all / 2 + h - o) / all; } s -= 14 * Math.min(cover, 1.2) - 0.9 * (Math.cos(aT + mid) * -this.sun.x + Math.sin(aT + mid) * -this.sun.z) / Math.max(0.2, Math.hypot(this.sun.x, this.sun.z));      // the animals large enough, the truck a little less than half of it, she rather from the side than from straight behind, nothing between him and her anywhere in the picture, and the sun rather behind him
      if (s > best) { best = s; b = { ...u, x, y: eye, z, yaw: aT + mid, wide: all, s }; }
    } return b;
  }
  /** Whether a picture of this herd would be worth taking now, and from where: '' if it is, 'small' if its animals would only be specks, 'hidden' if there is something in between. Two of them are enough. */
  frame(herd) {
    const t = this.truck, L = [...herd.list].sort((p, q) => Math.hypot(p.x - t.p[0], p.z - t.p[2]) - Math.hypot(q.x - t.p[0], q.z - t.p[2])).slice(0, 8), two = Math.min(2, L.length);
    this.at = this.pose(L, herd.high ?? [1.4, 4.4, 1.35, 0.95][herd.kind]); this.of = herd; return this.at.fit >= two ? '' : this.at.seen < two ? 'hidden' : 'small';
  }
  /** Takes the picture: herd as in herd.js, name for the line below it. */
  shoot(herd, name) {
    if (this.of !== herd) this.frame(herd); this.of = null; this.name = name; this.left = 3; this.flash.classList.add('on');
  }
  /** A mountain, with the truck beside it in front: a, which way it stands, t: { x, z } of the truck, name for the line below. She is to be in the picture whole, with nobody else before her, the mountain free, and nobody's tail right before the lens. So for every place where he might stand it is worked out between which angles one sees her from there, and each of the others: with their doors, which may stand open behind them and on both sides. If she needs more room he takes a wider lens. */
  view(a, t, name, G) {
    const { truck: T } = this, folk = (this.folk?.() || []).filter(([u, v]) => Math.hypot(u - t.x, v - t.z) < 40), by = (x, z, b, far) => folk.reduce((m, [u, v]) => { const f = (u - x) * Math.cos(b) + (v - z) * Math.sin(b), o = Math.abs((v - z) * Math.cos(b) - (u - x) * Math.sin(b)); return Math.min(m, f > -1 && f < far ? o + 0.05 * Math.max(0, f - 3) : 9); }, 9);      // whoever stands about before the lens. Beside the truck they may stand, that is what such a picture looked like
    const at = (o, P) => P.map(([u, v]) => [o.p[0] + o.R[0] * u + o.R[2] * v, o.p[2] + o.R[6] * u + o.R[8] * v]), she = Math.hypot(T.p[0] - t.x, T.p[2] - t.z) < 1 ? at(T, BODY) : [[t.x, t.z]], them = (this.about?.() || T.others).filter((o) => Math.hypot(o.p[0] - t.x, o.p[2] - t.z) < 60).map((o) => at(o, DOORS)), y0 = G(t.x, t.z), both = (p, q) => Math.max(0, Math.min(p[1], q[1]) - Math.max(p[0], q[0])); let best = null, c0 = 1e9;
    /** From where to where one sees it from there, in radians left and right of c, and how far off it is. */
    const seen = (x, z, L, c) => { const m = turn(Math.atan2((L[0][1] + L.at(-1)[1]) / 2 - z, (L[0][0] + L.at(-1)[0]) / 2 - x) - c); let lo = 9, hi = -9, d = 99; for (const [u, v] of L) { const q = m + turn(Math.atan2(v - z, u - x) - c - m); lo = Math.min(lo, q); hi = Math.max(hi, q); d = Math.min(d, Math.hypot(u - x, v - z)); } return [lo, hi, d]; };
    for (const k of [11, 14, 8, 18, 21, 24, 28, 32]) for (const e of [-1, 1]) for (const far of [12.5, 10, 8.4, 15, 18, 7, 6]) {
      const b = a + e * k * RAD, x = t.x - far * Math.cos(b), z = t.z - far * Math.sin(b), y = Math.max(G(x, z) + 1.5, y0 + 0.9), yaw = a + e * k * RAD * 0.42, me = seen(x, z, she, yaw), wide = me[1] - me[0] + 1e-3, m = turn(a - yaw), top = [m - 0.1, m + 0.1], half = Math.min(0.35, Math.max(0.225, Math.tan(Math.min(1.2, Math.max(-me[0], me[1]) + 0.03)) * H / W)), H2 = Math.atan(half * W / H) - 0.01, all = [-H2, H2];
      let c = Math.abs(G(x, z) - y0) * 2 + Math.abs(k - 11) * 0.12 + Math.abs(far - 12.5) * 0.15 + 60 * (half - 0.225) + 34 * Math.max(0, 1.4 - by(x, z, b, far - 2.6)) + 20 * Math.max(0, 1.2 - by(x, z, a, 14)) + 60 * (1 - both(me, all) / wide) + 10 * Math.max(0, both(top, me) / 0.2 - 0.35);      // she may cover a third of the mountain, or its foot would be all one sees
      for (const L of them) { const q = seen(x, z, L, yaw); c += (q[2] < 2.2 ? 40 : 0) + (q[2] < far - 1 ? 60 * both(q, me) / wide : 0) + 24 * both(q, top) / 0.2 + (q[2] < 8 ? 30 * both(q, all) / (2 * H2) : 0); } if (c < c0) { c0 = c; best = { x, y, z, yaw, pitch: 0.035, half }; }
    }
    this.at = best; this.of = null; this.name = name; this.left = 3; this.flash.classList.add('on');
  }
  /** After the game has set its camera for this picture, and before anything is drawn. */
  before() {
    if (!this.left) return; const { cam, S, at } = this; this.was = [cam.position.clone(), cam.quaternion.clone(), cam.fov, S.cam]; S.cam = 0; cam.position.set(at.x, at.y, at.z); cam.fov = 2 * Math.atan(at.half * W / H / Math.min(cam.aspect, W / H)) / RAD; cam.updateProjectionMatrix(); cam.lookAt(at.x + Math.cos(at.yaw) * 10, at.y + 10 * at.pitch, at.z + Math.sin(at.yaw) * 10); cam.updateMatrixWorld();
  }
  /** After it is drawn: the last of the three is kept. */
  after(canvas) {
    if (!this.left) return; const { cam, S } = this; if (!--this.left) this.keep(canvas); [cam.fov, S.cam] = [this.was[2], this.was[3]]; cam.position.copy(this.was[0]); cam.quaternion.copy(this.was[1]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  keep(canvas) { this.add(this.name, this.paper(canvas), `${this.name}, ${this.at.where || this.where}`); }
  /** What is on the screen just now, on paper. */
  paper(canvas) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), w = Math.min(canvas.width, canvas.height * W / H), h = w * H / W; c.width = W; c.height = H; g.filter = 'saturate(1.14) contrast(1.05)'; g.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, W, H); g.filter = 'none';      // slide film: a little richer than the eye
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(20,10,0,0)'); v.addColorStop(1, 'rgba(20,10,0,.34)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c;
  }
  /** Into the album. Of one name there is only one. quiet: nobody holds it out to him now, he finds it on the last page. */
  add(name, c, text, quiet = false) { const url = c.toDataURL('image/jpeg', 0.9); this.prints = this.prints.filter((p) => p.name !== name); this.prints.push({ name, url, text, fresh: quiet }); this.flash.classList.remove('on'); if (!quiet) this.show(url, text); this.lay(); }
  /** A picture taken in passing, from a place of its own, while the player sees what he always sees (snap() in main.js). It is kept back until somebody says what it is worth: develop(name, text), or drop(). */
  hold(canvas) { this.held = this.paper(canvas); }
  develop(name, text, quiet) { const c = this.held; this.held = null; if (c) this.add(name, c, text, quiet); return !!c; }
  drop() { this.held = null; }
  /** The white of a flash, for a moment. */
  click() { const f = this.flash.classList; f.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.remove('on'))); }
  /** The print slides in where the captions of the radio stand (shouts.js). So it waits as long as one of them is up (waits(), from main.js), and nobody there begins from the click until it has gone again (shown). */
  show(url, text) { const p = this.print; clearTimeout(this.t); if (this.due = !!this.waits?.()) { this.t = setTimeout(() => this.show(url, text), 200); return; } p.firstChild.src = url; p.lastChild.textContent = text; p.classList.add('on'); this.t = setTimeout(() => p.classList.remove('on'), 5600); }
  get shown() { return this.left > 0 || !!this.due || this.print.classList.contains('on'); }
  clear() { this.prints = []; this.held = null; this.left = 0; this.due = false; clearTimeout(this.t); this.print.classList.remove('on'); this.flash.classList.remove('on'); this.lay(); }
  /** The album: on the pause page and beside the results. */
  lay() { for (const box of this.boxes) { box.replaceChildren(...this.prints.map((p) => { const a = document.createElement('a'), i = document.createElement('img'); a.href = p.url; a.download = `Trophy Years, ${p.text}.jpg`; a.title = 'Save this picture'; a.classList.toggle('fresh', !!p.fresh); i.src = p.url; i.alt = p.text; a.append(i); return a; })); box.hidden = !this.prints.length; } }
  page() {
    const css = document.createElement('style'), mk = (t, c, to) => { const e = document.createElement(t); e.className = c; to.append(e); return e; }, hud = document.getElementById('hud'); css.textContent = `.flash { position: fixed; inset: 0; background: #fffdf6; opacity: 0; pointer-events: none; transition: opacity .45s ease-out; } .flash.on { opacity: 1; transition: none; }
      .print { position: fixed; right: 2.2rem; top: 7.6rem; width: min(25rem, 36vw); padding: .7rem .7rem .5rem; background: #f6f1e4; box-shadow: 0 .6rem 2rem rgb(0 0 0 / .5); transform: translate(130%, -1rem) rotate(9deg); transition: transform .55s cubic-bezier(.2,.9,.3,1.1); pointer-events: none; } .print.on { transform: rotate(-2deg); } .print img { display: block; width: 100%; aspect-ratio: 3 / 2; } .print figcaption { padding: .4rem .2rem 0; color: #2b2a4a; font: 500 1.02rem/1.3 "Segoe Print", "Bradley Hand", "Noteworthy", cursive; text-shadow: none; }
      .album { display: grid; grid-template-columns: repeat(5, 1fr); gap: .6rem; } .album img { display: block; width: 100%; aspect-ratio: 3 / 2; border: 4px solid #f6f1e4; border-bottom-width: 12px; box-shadow: 0 2px 8px rgb(0 0 0 / .45); } .album a:hover img, .album a:focus-visible img { outline: 2px solid var(--sand); } #end .album a.fresh { grid-column: span 2; grid-row: span 2; order: -1; animation: lands .6s .5s cubic-bezier(.2, .9, .3, 1.15) both; } @keyframes lands { from { opacity: 0; transform: translateY(-3rem) rotate(9deg) scale(1.7); } }
      #pause .album, #end .album { position: fixed; right: 1.4rem; bottom: 1.4rem; width: min(44rem, 100vw - 40rem); } #pause:has(.climb) .album { right: calc(2.4rem + min(26rem, 100vw - 40rem)); width: clamp(8.6rem, 100vw - 60.4rem, 27rem); grid-template-columns: repeat(auto-fill, minmax(8.4rem, 1fr)); } @media (max-width: 960px), (max-height: 600px) { #pause .album { display: none; } #end .album { position: static; width: 100%; } }
      #end .row { margin-bottom: auto; } #end .album { margin-bottom: 0; }`; document.head.append(css);
    this.flash = mk('div', 'flash', document.body); this.print = mk('figure', 'print', hud); mk('img', '', this.print).alt = ''; mk('figcaption', '', this.print); const box = document.createElement('div'); box.className = 'album'; document.getElementById('end').append(box); this.boxes = [mk('div', 'album', document.getElementById('pause')), box]; this.lay();
  }
}
