/* A Steam Deck whose buttons reach the game as keys and mouse clicks, because nobody has switched it over to being a gamepad, or the browser is not allowed to see one.
   The left stick is four arrow keys then, the triggers are the two mouse buttons, the right stick is the mouse, and there are no letters.
   So the triggers drive and brake, the stick steers, and everything else is a button on the screen, for a finger. */
const LINUX = /Linux/.test(navigator.userAgent) && !/Android|CrOS/.test(navigator.userAgent);
/** Is this a Steam Deck? Its graphics chip says so, unless the browser keeps that to itself (Firefox does). Then its screen has to do. */
export function isDeck(gl) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'); if (/vangogh|sephiroth|Custom GPU 0(405|932)/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return true;
  const k = devicePixelRatio, is = (w, h) => Math.abs(w - 1280) < 3 && Math.abs(h - 800) < 3; return LINUX && (is(screen.width, screen.height) || is(screen.width * k, screen.height * k));
}

/** What its buttons send with Steam's layout for the desktop (A, L1, R1, View, R4, R5), or the one called Keyboard and Mouse (the numbers: its left trackpad), and what they stand for here. */
export const DECK_KEYS = { Enter: 'KeyE', NumpadEnter: 'KeyE', ControlLeft: 'KeyG', AltLeft: 'KeyT', Tab: 'KeyR', PageUp: 'Equal', PageDown: 'Minus', Digit1: 'KeyL', Digit3: 'KeyK', Digit2: 'Equal', Digit4: 'Minus' };

// what a text calls a key: a trigger, a stick, or the button on the screen. '': there is nothing for it, and its row goes
const NAMES = { W: 'R2', S: 'L2', A: 'Stick', D: '', Shift: 'R2', Space: 'Handbrake', Q: 'Winch cable', B: 'Sand ladders', J: 'Co-driver out', E: 'Get out', F: 'Fire', T: 'Winch in', G: 'Pay out', R: 'Support crew', P: 'Pause', N: 'Skip this lesson', H: 'Lights', C: 'Camera', L: 'Low range', K: 'Diff lock', ',': '', '.': '', X: '', Tab: '' };
export const deckName = (k, foot) => (foot && k === 'W' ? 'Stick' : foot && 'ASEF'.includes(k) ? { A: '', S: '', E: 'Use', F: 'Dig' }[k] : NAMES[k] ?? k);
/** The same in a sentence, where the name of a button on the screen needs its quotation marks. */
export const deckSays = (k, foot) => { const n = deckName(k, foot); return /^(R2|L2|Stick)$/.test(n) ? n.replace('S', 's') : `“${n}”`; };

/** The buttons on the screen and the triggers. on: does it count now? code: which key a name stands for. press, release: a key, or 'Gas' and 'Brake' for the triggers. nudge: the crawl throttle, which goes on as long as the finger is there. look: a finger or the right stick over the picture. */
export function fingers({ view, hud, on, code, press, release, nudge, look }) {
  const down = new Map(); let last = null, timer = 0;
  const up = (id) => { const d = down.get(id); if (!d) return; down.delete(id); d.b.classList.remove('down'); clearInterval(timer); if (![...down.values()].some((o) => o.c === d.c)) release(d.c); };
  hud.addEventListener('pointerdown', (e) => {
    if (!on() || e.button > 0) return; const b = e.target.closest('kbd.two, #lesson kbd, .ctl > div:not(.info), #prompt > .do'), k = b && (b.matches('kbd') ? b : b.querySelector('kbd'))?.dataset.k; if (!k) return;
    e.preventDefault(); e.target.releasePointerCapture?.(e.pointerId); const c = code(k); up(e.pointerId); down.set(e.pointerId, { b, c }); b.classList.add('down');
    const n = { Equal: 1, Minus: -1 }[c]; if (!n) return press(c); nudge(n); clearInterval(timer); const t0 = performance.now(); timer = setInterval(() => { if (performance.now() - t0 > 380) nudge(n); }, 110);
  });
  view.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && on()) { e.preventDefault(); last = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });      // preventDefault: or the browser makes a mouse click of it, and that is a trigger
  addEventListener('pointermove', (e) => { if (last?.id !== e.pointerId) return; look((e.clientX - last.x) * 1.4, (e.clientY - last.y) * 1.4); last.x = e.clientX; last.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { up(e.pointerId); if (last?.id === e.pointerId) last = null; });
  const TRIGGER = { 0: 'Gas', 2: 'Brake' };
  addEventListener('mousedown', (e) => { const c = TRIGGER[e.button]; if (c && on() && (e.target === view || (e.button && hud.contains(e.target)))) { e.preventDefault(); view.focus(); press(c); } });
  addEventListener('mouseup', (e) => { const c = TRIGGER[e.button]; if (c) release(c); });
  addEventListener('contextmenu', (e) => { if (on()) e.preventDefault(); });
  addEventListener('blur', () => { for (const id of [...down.keys()]) up(id); last = null; });
}
