/* The list of all files the game consists of, for index.html: with it the browser asks for all of them at once. Without it each file is only found once the one that needs it has arrived and has been read: five trips to the server one after the other.
 * node tools/preload.cjs writes the list anew. tools/lint.cjs says when it is old, so it cannot be forgotten. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), PAGE = path.join(ROOT, 'index.html'), FROM = /(?:^|[;}])[ \t]*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]|(?:^|[;}])[ \t]*import\s*['"]([^'"]+)['"]/gm, MARK = /(<!-- ahead: [^\n]*-->\n)([\s\S]*?)(<!-- \/ahead -->)/;
/** Every module that main.js and map.js need, in the order in which they would be found. */
function files() {
  const page = fs.readFileSync(PAGE, 'utf8'), names = JSON.parse(page.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports, find = (s, by) => { for (const [k, to] of Object.entries(names)) if (s === k || (k.endsWith('/') && s.startsWith(k))) return path.posix.normalize(to + s.slice(k.length)); return path.posix.normalize(path.posix.join(path.posix.dirname(by), s)); };
  const L = [...page.matchAll(/<script type="module" src="([^"]+)"/g)].map((m) => m[1]); for (let i = 0; i < L.length; i++) for (const m of fs.readFileSync(path.join(ROOT, L[i]), 'utf8').matchAll(FROM)) { const f = find(m[1] || m[2], L[i]); if (!L.includes(f)) L.push(f); } return L;
}
const text = () => files().map((f) => `<link rel="modulepreload" href="${f}">`).join('\n') + '\n';
/** What is wrong with the list in the page, or nothing. */
exports.old = () => { const m = fs.readFileSync(PAGE, 'utf8').match(MARK); return !m ? 'index.html has no place for the list of files (<!-- ahead: ... -->)' : m[2] === text() ? '' : 'index.html: the list of files to ask for ahead is old. Run node tools/preload.cjs'; };
if (require.main === module) { const page = fs.readFileSync(PAGE, 'utf8'); if (!MARK.test(page)) throw new Error('index.html has no place for the list'); fs.writeFileSync(PAGE, page.replace(MARK, (_, a, b, c) => a + text() + c)); console.log(`${files().length} files in index.html`); }
