/* A gamepad, or the built-in controls of a Steam Deck. Each button stands for the key that does the same; sticks and triggers give everything in between.
   In the menus the D-pad or the left stick goes from button to button, A presses and B goes back. The buttons are numbered as in the "standard" layout of the Gamepad API. */
const DRIVE = { 0: 'Space', 1: 'KeyQ', 2: 'KeyB', 3: 'KeyE', 4: 'KeyG', 5: 'KeyT', 8: 'KeyR', 9: 'KeyP', 10: 'KeyH', 11: 'KeyC', 12: 'KeyL', 13: 'KeyK', 14: 'Minus', 15: 'Equal' };
const FOOT = { 0: 'KeyE', 1: 'KeyQ', 2: 'KeyB', 3: 'KeyE', 4: 'KeyG', 5: 'KeyT', 7: 'ShiftLeft', 8: 'KeyR', 9: 'KeyP', 10: 'ShiftLeft', 13: 'KeyF' };
// what the screen calls a key while a pad is in use: at the wheel and, where that differs, on foot. '': the pad has nothing for it
const AT_WHEEL = { W: 'R2', S: 'L2', A: 'L stick', D: '', Space: 'A', Q: 'B', B: 'X', E: 'Y', F: 'R1', T: 'R1', G: 'L1', R: 'View', P: 'Menu', H: 'L3', C: 'R3', L: '▲', K: '▼', J: 'L1', U: 'R1', V: '', '+': '▶', '−': '◀', Shift: '', ',': '', '.': '', X: '', N: '', Tab: '' };
const ON_FOOT = { W: 'L stick', A: '', S: '', E: 'A', F: '▼', Shift: 'R2' };
export const padName = (k, foot) => (foot && k in ON_FOOT ? ON_FOOT[k] : AT_WHEEL[k] ?? k);
/** Another name for a key, on a map where it does something else. */
export const padCalls = (k, name) => { AT_WHEEL[k] = name; };

let at = -1;
/** The pad in use: the one whose button was pressed last, or else the first that the browser can make sense of. Null if there is none. */
export function pad() {
  const all = [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected !== false && p.buttons.length > 9), busy = (p) => p?.buttons.some((b) => b.pressed);
  let p = all.find((q) => q.index === at); if (!busy(p)) p = all.find(busy) || p; p ||= all.find((q) => q.mapping === 'standard') || all[0]; at = p ? p.index : -1; return p || null;
}

const seen = (box) => [...box.querySelectorAll('button, select, summary, input, .pin[tabindex]')].filter((e) => !e.disabled && (e.offsetParent || (pin(e) && e.getClientRects().length))), pin = (e) => !!e.dataset.n;      // pin: a number or a name on the map
/** From the button that has the focus to the next one in that direction. A list and a slider change sideways. */
export function move(box, dx, dy) {
  const all = seen(box), a = document.activeElement; if (!all.includes(a)) return (box.querySelector('.main') || all[0])?.focus();
  if (dx && a.tagName === 'SELECT') { a.selectedIndex = (a.selectedIndex + dx + a.options.length) % a.options.length; return; }
  if (dx && a.type === 'range') { a.value = +a.value + dx * a.step; for (const w of ['input', 'change']) a.dispatchEvent(new Event(w)); return; }
  const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x0, y0] = mid(a); let best = null, least = 1e9;
  const r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); if (dy < 0 ? r.bottom < b.top + 8 : dy > 0 && r.top > b.bottom - 8) return box.scrollBy(0, dy * 160);      // reading further down, or back up
  for (const e of all) { const [x, y] = mid(e), on = (x - x0) * dx + (y - y0) * dy, off = Math.abs((x - x0) * dy - (y - y0) * dx), far = on + (dy ? 0.35 : 2) * off; if (on > 8 && far < least && (dy ? pin(e) === pin(a) : off < 20 || pin(e) || pin(a))) { least = far; best = e; } }      // up and down go to the next row, wherever its buttons are
  if (!best && dx) for (const e of all) { const [x, y] = mid(e), on = (x - x0) * dx, far = on + 2 * Math.abs(y - y0); if (on > 150 && far < least) { least = far; best = e; } }      // nothing in the same row: then what is nearest over there on the other side of the picture, or one would not get out of the long list on the right again. 150 px: never into the row above or below
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); } else if (dy) box.scrollBy(0, dy * 160);
}
/** A in a menu. On a list, that means: this one, and on to the button beside it. */
function choose(box) { const all = seen(box), i = all.indexOf(document.activeElement); if (i < 0) return move(box, 0, 1); if (all[i].tagName === 'SELECT') all[i + 1]?.focus(); else if (pin(all[i])) all[i].dispatchEvent(new MouseEvent('click', { bubbles: true })); else all[i].click(); }

// the same buttons as the keys of a certain code
const CODE = { 0: 'KeyA', 1: 'KeyB', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
/** Reads the pad sixty times a second. off: true as long as nobody is to hear of it. mode: what the game is doing. as: which key a button stands for just now, if not the one in the table. code: told what is pressed in a menu; true when that was the end of the code, so that A does not press a button as well. press, release: a key. nudge: the crawl throttle. turn, zoom: the camera. aside: the pause menu makes room for the picture. back: B in a menu. used: called when somebody takes up the pad; with true, when a button goes down. hit: a lesson shows which stick or trigger has been moved. */
export function gamepad({ off, mode, as, code, press, release, nudge, turn, zoom, aside, back, used, hit }) {
  const was = [], held = {}; let again = 0, dir = null, away = false; const panel = () => document.querySelector('.panel:not([hidden]):not(#load)');
  const step = (b) => { const box = panel(), [x, y] = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] }[b]; if (box) move(box, x, y); else if (mode() === 'drive' && x) nudge(x); };
  const down = (b) => {
    used(true); const m = mode(), box = panel(); if (box && CODE[b] && code(CODE[b])) return; if (b > 11 && b < 16 && (box || (m === 'drive' && b > 13))) { dir = b; again = performance.now() + 380; hit({ 14: 'Minus', 15: 'Equal' }[b]); return step(b); }
    if (box || m === 'finish') { if (b === 0 && box) choose(box); else if (b === 0 || b === 1 || b === 9) back(b); return; }
    const k = as((m === 'foot' ? FOOT : DRIVE)[b]); if (k && ['drive', 'foot', 'cut'].includes(m)) { held[b] = k; press(k); }
  };
  const up = (b) => { if (dir === b) dir = null; const k = held[b]; delete held[b]; if (k && !Object.values(held).includes(k)) release(k); };
  setInterval(() => { if (off?.()) return;
    const p = pad(); if (!p) { was.forEach((d, b) => { if (d) { was[b] = false; up(b); } }); if (away) aside(away = false); return; }      // unplugged or asleep: nothing is held any more
    const v = (b) => p.buttons[b]?.value || +!!p.buttons[b]?.pressed || 0, [x, y, X, Y] = [0, 1, 2, 3].map((i) => p.axes[i] || 0), m = mode(), menu = !!panel(), now = performance.now();
    // in the menus the left stick does what the D-pad does
    const lean = menu && Math.hypot(x, y) > 0.55 ? (Math.abs(x) > Math.abs(y) ? (x < 0 ? 14 : 15) : y < 0 ? 12 : 13) : -1;
    for (let b = 0; b < 16; b++) { const d = v(b) > 0.4 || b === lean; if (d !== !!was[b]) { was[b] = d; (d ? down : up)(b); } }
    if (dir !== null && now > again) { again = now + 110; step(dir); }
    if (Math.hypot(x, y) > 0.4 || Math.hypot(X, Y) > 0.4 || v(6) > 0.4 || v(7) > 0.4) used();
    if (m === 'drive') { if (v(7) > 0.1) hit('KeyW'); if (v(6) > 0.1) hit('KeyS'); if (Math.abs(x) > 0.25) hit(x < 0 ? 'KeyA' : 'KeyD'); }
    const far = Math.hypot(X, Y), look = far > 0.2, near = m === 'pause' ? v(7) - v(6) : 0; if (look) { const k = (far - 0.2) / 0.8 / far; turn(X * 9 * k, Y * 6 * k); } if (Math.abs(near) > 0.1) zoom(-0.03 * near);
    if (m === 'pause' && (look || Math.abs(near) > 0.1) !== away) aside(away = !away); else if (m !== 'pause') away = false;
  }, 16);
}
