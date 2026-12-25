"""Serves the game at http://localhost:8093 (or the port given).

Not `python3 -m http.server`: that one lets only 5 connections wait, and drops some of the 130 files the game asks for at
once, so now and then it would not start. This one also keeps the browser from holding on to old files: two copies of the game
served one after the other on the same port would otherwise get mixed up.
"""
import functools
import http.server
import mimetypes
import pathlib
import sys

mimetypes.add_type("text/javascript", ".js")  # Windows may have .js down as plain text, and browsers refuse to run that


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    allow_reuse_address = sys.platform != "win32"  # Windows would let a second server share the port without a word

    def handle_error(self, request, client_address):  # a browser that goes away is not an error
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


class Files(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"  # connections stay open between files

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8093
    root = pathlib.Path(__file__).resolve().parent.parent
    print(f"Camel Trophy: http://localhost:{port}", flush=True)
    Server(("127.0.0.1", port), functools.partial(Files, directory=root)).serve_forever()
