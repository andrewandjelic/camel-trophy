/* Opens the game in a hidden Chrome (or Edge) and drives it: const c = await open(url); await c.ev('G.S.mode'); await c.shot('a.jpg'); await c.close().
 * Works on macOS, Windows and Linux. CHROME=<path> picks another browser, LIMIT=<seconds> how long a script may run, KIND=<110, 90 or disco> the truck. Pictures go to tools/browser/out/. */
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const E = process.env, dirs = [E.PROGRAMFILES, E['PROGRAMFILES(X86)'], E.LOCALAPPDATA].filter(Boolean);
const BROWSER = E.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ...dirs.map((d) => `${d}/Google/Chrome/Application/chrome.exe`), ...dirs.map((d) => `${d}/Microsoft/Edge/Application/msedge.exe`), '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => fs.existsSync(f));
const WIN = process.platform === 'win32', ANGLE = { darwin: ['--use-angle=metal'], win32: ['--use-angle=d3d11'] }[process.platform] || [];      // every script starts with an empty browser, and Direct3D takes long to make the shaders ready: more patience there
/** where a picture or a sound goes: tools/browser/out/<file>, unless the path is a full one */
export const out = (file) => { const f = path.resolve(fileURLToPath(new URL('./out/', import.meta.url)), file); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };

export async function open(url, { w = 1280, h = 800, dpr = 1, limit = +E.LIMIT || (WIN ? 300 : 110) } = {}) {
  if (!BROWSER) throw new Error('No Chrome or Edge found: set CHROME to its path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sabah-')), wipe = () => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch { /* the browser is still letting go of it */ } };
  const p = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, ...ANGLE, '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-extensions', '--disable-background-networking', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  /* a script that is stopped or takes too long must take its browser with it */
  const stop = () => { p.kill('SIGKILL'); wipe(); process.exit(142); }; for (const g of ['SIGALRM', 'SIGTERM', 'SIGINT', 'SIGHUP']) process.once(g, stop); const late = setTimeout(() => { console.log(`stopped after ${limit} s`); stop(); }, limit * 1000);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let t; for (let i = 0; i < 100 && !t; i++) { await sleep(150); try { const [port] = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n'); t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === 'page'); } catch { /* not up yet */ } }
  if (!t) { p.kill(); clearTimeout(late); wipe(); throw new Error('The browser did not start: ' + BROWSER); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); let id = 0; const wait = new Map(), logs = [], ctx = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); } else if (d.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }); else if (d.method === 'Runtime.executionContextCreated') ctx.push(d.params.context); else if (d.method === 'Runtime.consoleAPICalled') { const l = `[${d.params.type}] ` + d.params.args.map((a) => a.value ?? a.description).join(' '); if (!/^\[warning\].*Program Info Log/.test(l)) logs.push(l); } else if (d.method === 'Runtime.exceptionThrown') logs.push('[exception] ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false }); if (E.KIND) await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('ct-truck', '${E.KIND}'); } catch {}` }); await send('Page.navigate', { url });
  const run = async (o) => { const r = await send('Runtime.evaluate', { ...o, awaitPromise: true, returnByValue: true }), x = r.result?.exceptionDetails; if (x) throw new Error(x.exception?.description || x.text); return r.result?.result?.value; }, ev = (expression) => run({ expression });
  const shot = async (file, clip) => { const jpg = file.endsWith('.jpg'), r = await send('Page.captureScreenshot', { format: jpg ? 'jpeg' : 'png', ...(jpg ? { quality: 90 } : {}), ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }), f = out(file); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); return f; };
  const until = async (expr, ms = 60000) => { if (WIN) ms *= 4; const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(expr)) return true; } catch { /* page still loading */ } await sleep(200); } throw new Error('timed out waiting for ' + expr); };
  const close = async () => { clearTimeout(late); send('Browser.close'); await sleep(500); p.kill(); await sleep(200); wipe(); };
  /** The same in the frame that comes from this origin. */
  const inside = (origin) => (expression) => { const x = ctx.findLast((k) => k.origin === origin && k.auxData?.isDefault); if (!x) throw new Error('no frame from ' + origin); return run({ expression, contextId: x.id }); };
  return { ev, shot, sleep, until, close, logs, send, inside };
}
