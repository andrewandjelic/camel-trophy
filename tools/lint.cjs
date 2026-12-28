/* Five mistakes that `node --check` lets through: names that are used but defined nowhere, a comment in the middle of a line that switches off the code behind it, in the scripts and in the shaders written inside them, a method that another file replaces with one of the same name, a value written to something that can only be read, and a name that is there twice in one object: the handle of a door was called pull like the pull of the engine, the later one won, and the automatic never left the first gear.
 * Run: node --expose-internals tools/lint.cjs (it uses the parser that comes with Node). */
const acorn = require('internal/deps/acorn/acorn/dist/acorn'), fs = require('fs'), path = require('path'); let bad = 0;
const KNOWN = new Set(`undefined NaN Infinity ${Object.getOwnPropertyNames(globalThis).join(' ')} window document navigator location localStorage sessionStorage addEventListener removeEventListener requestAnimationFrame matchMedia screen innerWidth innerHeight devicePixelRatio Image Audio AudioContext OfflineAudioContext AudioWorkletNode AudioWorkletProcessor registerProcessor sampleRate createImageBitmap OffscreenCanvas Path2D ImageData FileReader XMLSerializer indexedDB getSelection getComputedStyle cancelAnimationFrame Element HTMLElement KeyboardEvent MouseEvent arguments VESim`.split(' '));
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
/** What only code looks like. */
const CODE = /\b(if|for|while) \(|\)\s*\{|=>|\b(const|let|return|float|vec[234]) \w+\s*[=;(]|\w\.\w+\([^)]*\)\s*[;,.]|\w\s[-+*/]?=\s\S+.*;|\}\s*;|;\s*\}/;
/** Classes and what other files hang on to them (X.prototype.name = ..., also by way of const P = X.prototype). Both had happened: the driver's hands on the wheel were gone because of a job called wheel, and the Andes did not load because of a value written to get hush(). */
const METHODS = new Map(), late = [];
function names(ast, file, say) {
  const alias = new Map(), proto = (n) => (n?.type === 'MemberExpression' && n.property.name === 'prototype' && n.object.type === 'Identifier' ? n.object.name : null);
  const see = (n, c) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach((q) => see(q, c)); if (typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && proto(n.init)) alias.set(n.id.name, proto(n.init));
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed) { const o = n.left.object, k = proto(o) || (o.type === 'Identifier' && alias.get(o.name)); if (k) late.push([file, n.loc.start.line, k, n.left.property.name]); if (o.type === 'ThisExpression' && c?.only.has(n.left.property.name)) say(n.loc.start.line, `this.${n.left.property.name} is written to, but the class has only get ${n.left.property.name}()`); }
    if (/^Class(Decl|Expr)/.test(n.type)) { const at = new Map(), get = new Set(), set = new Set(); for (const m of n.body.body) { if (m.type !== 'MethodDefinition' || m.computed || m.static) continue; const k = m.key.name; if (m.kind === 'get') get.add(k); else if (m.kind === 'set') set.add(k); else if (at.has(k)) say(m.loc.start.line, `${n.id?.name}.${k} is there twice (line ${at.get(k)})`); at.set(k, m.loc.start.line); } if (n.id) METHODS.set(n.id.name, new Map([...at].map(([k, l]) => [k, `${file}:${l}`]))); c = { only: new Set([...get].filter((k) => !set.has(k))) }; }
    if (n.type === 'ObjectExpression') { const at = new Map(); for (const p of n.properties) if (p.type === 'Property' && p.kind === 'init' && !p.computed) { const k = `${p.key.name ?? p.key.value}`, l = p.loc.start.line; if (at.has(k)) say(l, `${k} is there twice in one object (line ${at.get(k)}): the later one wins`); at.set(k, l); } }
    for (const k in n) if (k !== 'type' && k !== 'loc') see(n[k], c); }; see(ast, null);
}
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
  }; walk(ast, {}, ''); names(ast, path.basename(f), say); for (const [k, l] of used) if (!decl.has(k) && !KNOWN.has(k)) say(l, `${k} is defined nowhere`);
}
for (const [f, l, c, k] of late) { const m = METHODS.get(c)?.get(k); if (m) { bad++; console.log(`${f}:${l} ${c}.${k} is in the class already (${m}): the later one wins, and the earlier one is never called again`); } }
{ const w = require('./preload.cjs').old(); if (w) { bad++; console.log(w); } }
console.log(bad ? `${bad} BAD` : 'all good'); process.exitCode = bad ? 1 : 0;
