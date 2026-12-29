"""Serves the game at http://localhost:8093 (or the port given).

Not `python3 -m http.server`: that one lets only 5 connections wait, and drops some of the 130 files the game asks for at
once, so now and then it would not start. This one also keeps the browser from holding on to old files: two copies of the game
served one after the other on the same port would otherwise get mixed up.

It also takes down the owner's notes from the game, into the folder pinbox.py looks after (../pins, or PINS=<folder>):

    GET  /pins                  { pins: [each pin.json without last, convoy and people], build }, the oldest first. build: the version
                                the page was made of when this kind of browser last loaded it from here: { commit, branch, changed: [files] }
    GET  /pins/0017/shot.jpg    also marked, seen, strip, pair, again-<commit>.jpg and pin.json
    POST /pins                  { pin, pictures: { shot, marked, seen, strip } }, each data:image/jpeg;base64,...
                                gives { id, pictures: [those that could be read] }. A pin that comes twice, because the first
                                answer got lost, keeps its number: by pin.key, if it has one, else by every letter of it
    POST /pins/17               { note?, status?, text? } gives the changed pin. text is what the owner says to it (talk)

All of it only for pages of this very server: anybody else, and whoever sends something other than application/json, gets a 403.
What goes wrong comes as { error }: 400 (not a pin) and 413 (more than 60 MB) stay wrong however often it is sent, 500 or no answer at all
may be better the next time. No name of a file is ever taken from the page.
"""
import functools
import http.server
import io
import json
import mimetypes
import pathlib
import re
import sys
import threading

import pinbox

mimetypes.add_type("text/javascript", ".js")  # Windows may have .js down as plain text, and browsers refuse to run that
MOST = 60_000_000  # bytes of one pin with its pictures: four of them at 4K are some 15 million


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    allow_reuse_address = sys.platform != "win32"  # Windows would let a second server share the port without a word

    def handle_error(self, request, client_address):  # a browser that goes away is not an error
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


class Files(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"  # connections stay open between files
    versions = {}  # what the page was made of when it was last loaded, for each kind of browser: until he drops a pin, somebody may have gone on building here, and looked at that with a hidden one, from the same server

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass

    def send_head(self):
        path = self.path.split("?", 1)[0]
        if path in ("/", "/index.html") and self.headers.get("Sec-Fetch-Dest", "document") == "document":  # as a page. As a picture any site can ask for it a thousand times, and a thousand Gits at once would stop the PC
            threading.Thread(target=self.look, daemon=True).start()
        if path != "/pins" and not path.startswith("/pins/"):
            return super().send_head()
        if not self.ours():
            return self.say(403, {"error": "only for the game itself"})
        if path == "/pins":
            return self.say(200, {"pins": pinbox.pins(), "build": Files.versions.get(self.headers.get("User-Agent"))})
        m = re.fullmatch(r"/pins/([0-9]{1,6})/((?:shot|marked|seen|strip|pair|again-[0-9a-f]{7,40})\.jpg|pin\.json)", path)  # these and no others: nothing else can be reached from here
        try:
            return self.say(200, pinbox.raw(int(m[1]), m[2]), "image/jpeg" if m[2].endswith(".jpg") else "application/json") if m else self.say(404, {"error": "no such picture"})
        except OSError:
            return self.say(404, {"error": "not there"})

    def do_POST(self):
        m = re.fullmatch(r"/pins(?:/([0-9]{1,6}))?", self.path)
        if not m:
            return self.send_error(501, "Unsupported method ('POST')")  # as before
        size = self.headers.get("Content-Length") or ""
        size = int(size) if re.fullmatch("[0-9]{1,15}", size) and not self.headers.get("Transfer-Encoding") else -1
        code, answer = 0, None
        if not self.ours(self.headers.get("Origin", "")) or self.headers.get_content_type() != "application/json":
            code, answer = 403, "only for the game itself, and as application/json"
        elif "Headless" in self.headers.get("User-Agent", "") and not pinbox.APART:
            code, answer = 403, "checks write into a folder of their own: start the server with PINS=<folder>"
        elif size < 0:
            code, answer = 411, "how long is it?"
        elif size > MOST:
            code, answer = 413, f"more than {MOST // 1_000_000} MB"
        self.connection.settimeout(30)  # somebody who stops half way does not hold on to this for ever
        if code:
            self.send(code, {"error": answer}, True)
            while 0 < size < 5 * MOST and (part := self.rfile.read(min(size, 1 << 20))):  # the rest is thrown away: hung up on in the middle of a word, the page would never see the answer
                size -= len(part)
            return
        body = self.rfile.read(size)
        self.connection.settimeout(None)
        if len(body) < size:  # half a request, and nobody there any more
            self.close_connection = True
            return
        try:
            d = json.loads(body, parse_constant=lambda _: None, parse_float=lambda s: v if abs(v := float(s)) < 1e300 else None)  # what JavaScript could not read again would hide the whole list from the game
            what = dict(d if m[1] else d["pin"])
        except (ValueError, TypeError, KeyError, RecursionError):
            return self.send(400, {"error": "not a pin"})
        try:
            if m[1]:
                answer = pinbox.change(int(m[1]), what, "owner")
            else:
                p = pinbox.keep(what, d.get("pictures"), Files.versions.get(self.headers.get("User-Agent")) or pinbox.build())
                answer = {"id": p["id"], "pictures": p.get("pictures")}
        except FileNotFoundError:
            return self.send(404, {"error": "no such pin"})
        except Exception as e:  # the disk is full, say: the page keeps the pin and sends it again
            print(f"a note could not be written: {e!r}", file=sys.stderr, flush=True)
            return self.send(500, {"error": f"could not be written: {e!r}"})
        self.send(200, answer)

    def look(self):
        Files.versions[self.headers.get("User-Agent")] = pinbox.build()

    def ours(self, origin=None):
        """Whether our own page asks. origin: a page always says where it is from when it sends something, so then it has to be there. The name in Host has to be ours as well: a stranger's name can be made to lead to this computer."""
        here = [f"{name}:{self.server.server_port}" for name in ("localhost", "127.0.0.1")]
        return self.headers.get("Host") in here and self.headers.get("Sec-Fetch-Site", "none") in ("same-origin", "none") and (origin is None or origin in [f"http://{h}" for h in here])

    def say(self, code, what, kind="application/json"):
        """The head of an answer; gives the body, as send_head() does."""
        body = what if isinstance(what, bytes) else json.dumps(what, ensure_ascii=False).encode("utf-8", "replace")
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        if self.close_connection:
            self.send_header("Connection", "close")
        self.end_headers()
        return io.BytesIO(body)

    def send(self, code, what, last=False):
        if last:
            self.close_connection = True
        self.copyfile(self.say(code, what), self.wfile)
        self.wfile.flush()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8093
    root = pathlib.Path(__file__).resolve().parent.parent
    print(f"Camel Trophy: http://localhost:{port}", flush=True)
    threading.Thread(target=pinbox.pins, daemon=True).start()  # all of them are read once while the game is still loading: the virus scanner takes some 20 ms for each, and his first pin would wait for that
    Server(("127.0.0.1", port), functools.partial(Files, directory=root)).serve_forever()
