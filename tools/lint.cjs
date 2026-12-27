/* Two mistakes that `node --check` lets through: names that are used but defined nowhere, and a comment in the middle of a line that switches off the code behind it, in the scripts and in the shaders written inside them.
 * Run: node --expose-internals tools/lint.cjs (it uses the parser that comes with Node). */
const acorn = require('internal/deps/acorn/acorn/dist/acorn'), fs = require('fs'), path = require('path'); let bad = 0;
const KNOWN = new Set(`undefined NaN Infinity ${Object.getOwnPropertyNames(globalThis).join(' ')} window document navigator location localStorage sessionStorage addEventListener removeEventListener requestAnimationFrame matchMedia screen innerWidth innerHeight devicePixelRatio Image Audio AudioContext OfflineAudioContext AudioWorkletNode AudioWorkletProcessor registerProcessor sampleRate createImageBitmap OffscreenCanvas Path2D getSelection Element HTMLElement KeyboardEvent MouseEvent arguments VESim`.split(' '));
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
/** What only code looks like. */
const CODE = /\b(if|for|while) \(|\)\s*\{|=>|\b(const|let|return|float|vec[234]) \w+\s*[=;(]|\w\.\w+\([^)]*\)\s*[;,.]|\w\s[-+*/]?=\s\S+.*;|\}\s*;|;\s*\}/;
for (const f of files(path.join(__dirname, '../src'))) {
  const text = fs.readFileSync(f, 'utf8'), decl = new Set(), used = new Map(), say = (line, what) => { bad++; console.log(`${path.basename(f)}:${line}: ${what}`); }, look = (line, c) => { if (CODE.test(c.replace(/\([^()]*\)/g, (q) => (/[=;]/.test(q) ? q : '()')))) say(line, `code after a comment? //${c.slice(0, 160)}`); };
  const ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true, onComment: (block, c, a, b, p) => { if (!block) look(p.line, c); } });
  const pat = (p) => { if (!p) return; if (p.type === 'Identifier') decl.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pat(q.type === 'RestElement' ? q.argument : q.value)); else if (p.type === 'ArrayPattern') p.elements.forEach(pat); else if (p.type === 'AssignmentPattern') pat(p.left); else if (p.type === 'RestElement') pat(p.argument); };
  const walk = (n, up, key) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach((c) => walk(c, up, key)); if (typeof n.type !== 'string') return;
    if (n.type === 'TemplateElement') n.value.raw.split('\n').forEach((l, i) => { const k = l.search(/(?<!:)\/\//); if (k >= 0) look(n.loc.start.line + i, l.slice(k + 2)); });
    if (n.type === 'VariableDeclarator') pat(n.id); if (/Function/.test(n.type)) { if (n.id) decl.add(n.id.name); n.params.forEach(pat); } if (/^Class/.test(n.type) && n.id) decl.add(n.id.name); if (/^Import.*Specifier$/.test(n.type)) decl.add(n.local.name); if (n.type === 'CatchClause') pat(n.param);
    if (n.type === 'Identifier') { const skip = (up.type === 'MemberExpression' && key === 'property' && !up.computed) || (/^(Property|MethodDefinition|PropertyDefinition)$/.test(up.type) && key === 'key' && !up.computed && !up.shorthand) || /Specifier$/.test(up.type) || /^(Labeled|Break|Continue)/.test(up.type) || up.type === 'MetaProperty'; if (!skip && !used.has(n.name)) used.set(n.name, n.loc.start.line); }
    for (const k in n) if (k !== 'type' && k !== 'loc') walk(n[k], n, k);
  }; walk(ast, {}, ''); for (const [k, l] of used) if (!decl.has(k) && !KNOWN.has(k)) say(l, `${k} is defined nowhere`);
}
{ const w = require('./preload.cjs').old(); if (w) { bad++; console.log(w); } }
console.log(bad ? `${bad} BAD` : 'all good'); process.exitCode = bad ? 1 : 0;
