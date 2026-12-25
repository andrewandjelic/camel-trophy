"""Packs the whole game into one HTML file that starts with a double-click:

    python3 tools/pack.py "Sabah 93.html"

A page opened from a folder may not load anything else from that folder. So every file goes into the page itself, and a few
lines at its end hand them out again under their old names. The game's own code stays as it is.
"""
import base64
import json
import mimetypes
import pathlib
import posixpath
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://pack.invalid/"  # stands in for the address of a file, where the code asks for its own
FROM = re.compile(r"""((?:^|[;}])[ \t]*(?:import|export)\b[^'";]*?\bfrom\s*)(['"])([^'"]+)\2""", re.M)
TYPES = {".js": "text/javascript", ".gltf": "application/json"}
KNOWN = mimetypes.MimeTypes()  # Python's own list, not what Windows happens to have in its registry

LOADER = """<script type="module">
const url = {}, get = window.fetch.bind(window), here = new URL('.', location).href, where = (u) => url[String(u?.url ?? u).replace('%s', '').replace(here, '')] ?? u;
for (const el of document.querySelectorAll('script[data-file]')) {
  const f = el.dataset.file, type = el.dataset.type; let b = await (await get(`data:${type};base64,${el.textContent}`)).blob(), t; el.remove();
  if (type === 'text/javascript') { t = (await b.text()).replace(/'pack:(.+?)'/g, (_, p) => `"${url[p]}"`); b = new Blob([t], { type }); }
  // opened from a folder, Chrome refuses a sound thread from a blob but takes the text itself
  url[f] = f.startsWith('src/voices') ? `data:${type};charset=utf-8,${encodeURIComponent(t)}` : URL.createObjectURL(b);
}
const img = HTMLImageElement.prototype, src = Object.getOwnPropertyDescriptor(img, 'src'), add = window.AudioWorklet?.prototype.addModule;
window.fetch = (u, o) => get(where(u), o);
Object.defineProperty(img, 'src', { ...src, set(u) { src.set.call(this, where(u)); } });
if (add) AudioWorklet.prototype.addModule = function (u, o) { return add.call(this, where(u), o); };
await import(url['src/main.js']);
</script>""" % BASE


def swap(text, old, new):
    assert text.count(old) == 1, f"expected once in index.html: {old[:60]}"
    return text.replace(old, new)


def pack():
    page = (ROOT / "index.html").read_text("utf-8")
    tag = re.search(r'<script type="importmap">(.*?)</script>\n?', page, re.S)
    names, code = json.loads(tag[1])["imports"], {}

    def find(spec, by):
        for key, to in names.items():
            if spec == key or key.endswith("/") and spec.startswith(key):
                return posixpath.normpath(to + spec[len(key):])
        return posixpath.normpath(posixpath.join(posixpath.dirname(by), spec))

    def add(path, above=()):  # what a file imports goes in before the file itself
        assert path not in above, f"files that import each other: {path}"
        if path in code:
            return
        text = (ROOT / path).read_text("utf-8")
        for _, _, spec in FROM.findall(text):
            add(find(spec, path), (*above, path))
        text = FROM.sub(lambda m: f"{m[1]}'pack:{find(m[3], path)}'", text)
        code[path] = text.replace("import.meta.url", f"'{BASE}{path}'").encode()

    add("src/main.js")
    add("src/voices.js")  # the sound thread, which sound.js asks for by name
    files = code | {p.relative_to(ROOT).as_posix(): p.read_bytes() for p in sorted((ROOT / "assets").rglob("*"))
                    if p.is_file() and p.parent.name != "dem" and not p.name.startswith(".")}
    data = "\n".join(
        f'<script type="text/plain" data-file="{f}" data-type="{TYPES.get(pathlib.Path(f).suffix) or KNOWN.guess_type(f)[0] or "application/octet-stream"}">'
        f"{base64.b64encode(b).decode()}</script>" for f, b in files.items())
    sim = (ROOT / "vendor/sim.js").read_text("utf-8")
    assert not re.search(r"</script|<!--", sim, re.I)
    page = swap(page, tag[0], "")
    page = swap(page, '<script type="module" src="src/map.js"></script>\n', "")  # main.js brings it along
    page = swap(page, '<script src="vendor/sim.js"></script>', f"<script>{sim}</script>")
    return swap(page, '<script type="module" src="src/main.js"></script>', data + "\n" + LOADER), len(files)


if __name__ == "__main__":
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "Sabah 93.html")
    text, n = pack()
    out.write_bytes(text.encode())
    print(f"{out}: {n} files in {out.stat().st_size / 1e6:.1f} MB")
