"""The folder with the owner's notes from the game (HANDOFF 3.78): one folder for each pin he drops, and INDEX.md over all of them.

serve.py keeps in it what the game sends. pins.mjs reads it for whoever mends, and writes through this file as well, so that
there is one place that knows how:

    python tools/pinbox.py 17 < change.json      { "status": "mended", "text": "what was done" }, said by the builder
    python tools/pinbox.py take notes.json       what "Save my notes" gives where there is no server: { pins: [{ pin, pictures }] }
    python tools/pinbox.py                       only makes INDEX.md anew

The folder lies beside the working copies, ../pins, so all of them share it: several servers may write at the same moment.
PINS=<folder> puts it elsewhere. Every check does that: the owner's own notes are not to be written into by any of them.
"""
import base64
import contextlib
import datetime
import errno
import hashlib
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import threading
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
APART = os.environ.get("PINS")  # a folder of its own, for a check
BOX = pathlib.Path(APART or ROOT.parent / "pins").resolve()
PICTURES = ("shot", "marked", "seen", "strip")
HEAVY = ("last", "convoy", "people")  # long, and only for whoever mends: the list in the game goes without them
STATUS = ("open", "mended", "closed", "dropped")
CHAPTERS = {"plain": "Tanzania 1991", "sabah": "Sabah 1993", "andes": "Andes 1994", "australia": "Australia 1986", "trial": "log yard", "learn": "practice"}
known = {}  # number of a pin: (time and length of its file, the pin without the heavy parts), so that a list need not read all of them again


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")  # as JavaScript writes it


def folder(n):
    return BOX / f"{n:04d}"


def put(file, data, tries=60):
    """The file is there as a whole or not at all, whatever happens to the server while it writes."""
    part = file.with_name(f"{file.name}-{os.getpid()}-{threading.get_ident()}.part")
    try:
        with open(part, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        for t in range(tries, -1, -1):
            try:
                return os.replace(part, file)
            except PermissionError:  # Windows: somebody is reading the old one just now
                if not t:
                    raise
                time.sleep(0.03)
    finally:
        part.unlink(missing_ok=True)


@contextlib.contextmanager
def alone():
    """One at a time, over all servers: two changes of a pin at the same moment would lose one of them. The lock is the system's own, so it goes with whoever dies while holding it."""
    BOX.mkdir(parents=True, exist_ok=True)
    f, mine = None, False
    try:
        for t in range(1000):  # after some fifteen seconds it goes on without: a note counts for more than good order
            try:
                f = f or open(BOX / ".lock", "a+b")
                f.seek(0)
                if os.name == "nt":
                    import msvcrt
                    msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
                else:
                    import fcntl
                    fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                mine = True
                break
            except OSError:
                if not f and t > 60:  # the file itself cannot be opened: a virus scanner lets go of it at once, whoever does not will not do it later either
                    break
                time.sleep(0.015)
        yield
    finally:
        if mine and os.name == "nt":
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
        if f:
            f.close()


def numbers():
    try:
        return sorted(int(d.name) for d in os.scandir(BOX) if re.fullmatch("[0-9]{4,6}", d.name))
    except (FileNotFoundError, NotADirectoryError):
        return []


def raw(n, name):
    for t in range(20, -1, -1):
        try:
            return (folder(n) / name).read_bytes()
        except PermissionError:  # Windows: it is being replaced just now
            if not t:
                raise
            time.sleep(0.03)


def read(n):
    return json.loads(raw(n, "pin.json"))


def light(n):
    """The pin without its heavy parts."""
    s = (folder(n) / "pin.json").stat()
    if known.get(n, (0,))[0] != (s.st_mtime_ns, s.st_size):
        known[n] = (s.st_mtime_ns, s.st_size), {k: v for k, v in read(n).items() if k not in HEAVY}
    return known[n][1]


def pins():
    """All of them, the oldest first. A folder without a pin.json is a number somebody is just taking, or a pin that was cut off: the browser still has that one, and sends it again."""
    out = []
    for n in numbers():
        with contextlib.suppress(OSError, ValueError, AttributeError):
            out.append(light(n))
    return out


def build():
    """Which version of the game the copy round this file is: { commit, branch, changed: the files that differ from it }, or None where there is no Git."""
    if not (ROOT / ".git").exists():
        return None
    try:
        r = subprocess.run(["git", "--no-optional-locks", "status", "--porcelain=v2", "--branch"], cwd=ROOT, capture_output=True, encoding="utf-8", errors="replace", timeout=20,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)).stdout.splitlines()  # no lock: somebody may be committing here. No window: it would take the screen away from a game that fills it
        head = dict(line[2:].split(" ", 1) for line in r if line.startswith("# "))
        return {"commit": head["branch.oid"][:7], "branch": head["branch.head"], "changed": [line.split(" ", {"1": 8, "2": 9, "u": 10}.get(line[0], 1))[-1].split("\t")[0] for line in r if line[0] != "#"][:40]}
    except (OSError, subprocess.SubprocessError, KeyError, ValueError):
        return None


def picture(data):
    """The bytes of a data:image/jpeg;base64,... or None."""
    if isinstance(data, str) and data.startswith("data:image/jpeg;base64,"):
        with contextlib.suppress(ValueError):
            b = base64.b64decode(data[23:], validate=True)
            return b if b[:3] == b"\xff\xd8\xff" and len(b) > 100 else None


def words(text):
    return text.strip() if isinstance(text, str) else ""


def keep(pin, pictures=None, version=None):
    """A new pin, with the next number. What is wrong with its pictures never costs the note: pin.pictures says which ones are there. The same pin sent again, because the answer to the first time got lost, has the same key (or, without a key, not one letter changed) and is given the number it already has."""
    key = str(pin.get("key") or hashlib.sha1(json.dumps(pin, sort_keys=True).encode()).hexdigest()[:20])[:80]
    with alone():
        for old in pins():
            if old.get("key") == key:
                more = {k: v for k, v in (("note", words(pin.get("note"))), ("status", pin.get("status"))) if v and v != old.get(k) and v != "open"}  # what he wrote or threw away since then. "open" is only what it was when it was dropped: meanwhile it may have been mended
                return change(old["id"], more, "owner", True) if more else old
        n = max(numbers(), default=0) + 1
        while True:
            try:
                folder(n).mkdir()  # the folder takes the number: only one can make it
                break
            except FileExistsError:
                n += 1
        try:
            there = []
            for name in PICTURES:
                b = picture(pictures.get(name)) if isinstance(pictures, dict) else None
                if b:
                    try:
                        (folder(n) / f"{name}.jpg").write_bytes(b)
                        there.append(name)
                    except OSError as e:
                        if e.errno == errno.ENOSPC:  # the disk is full: then all of it stays with the page, which forgets its own pictures as soon as it is told that the pin is kept
                            raise
                        (folder(n) / f"{name}.jpg").unlink(missing_ok=True)
            pin = {"v": 1, **pin, "id": n, "when": pin.get("when") or now(), "status": pin["status"] if pin.get("status") in STATUS else "open", "note": words(pin.get("note")),
                   "talk": [t for t in pin["talk"] if isinstance(t, dict)] if isinstance(pin.get("talk"), list) else [], "key": key, "pictures": there, "build": version}
            put(folder(n) / "pin.json", json.dumps(pin, ensure_ascii=False).encode("utf-8", "replace"))
        except BaseException:
            shutil.rmtree(folder(n), ignore_errors=True)
            raise
        index()
        return light(n)


def change(n, what, who, inside=False):
    """Another note, status, or a word added to the talk. who: 'owner' from the game, 'builder' from pins.mjs."""
    version = (build() or {}).get("commit") if who == "builder" else None  # before the lock: Git may take its time, and he may be dropping a pin just now
    with contextlib.nullcontext() if inside else alone():
        pin, note, text, status = read(n), what.get("note"), words(what.get("text")), what.get("status")
        if isinstance(note, str) and words(note) != pin.get("note"):
            if pin.get("note"):
                pin["was"] = [*pin.get("was", []), pin["note"]]  # what he wrote first is kept as well
            pin["note"] = words(note)
        if status in STATUS and status != pin.get("status"):
            pin.update(status=status, since=now())
        said = {"who": who, "text": text, "status": pin.get("status")}
        if text and not (pin.get("talk") and said.items() <= pin["talk"][-1].items()):  # the very same once more: the page sends a word again when the answer got lost
            pin["talk"] = [*pin.get("talk", []), {"who": who, "when": now(), "text": text, "status": pin.get("status"), **({"commit": version} if who == "builder" else {})}]
        put(folder(n) / "pin.json", json.dumps(pin, ensure_ascii=False).encode("utf-8", "replace"))
        index()
        return light(n)


def day(when):
    """In the time of this place: 28 Dec 15:31."""
    with contextlib.suppress(ValueError, TypeError, OSError, OverflowError):
        t = datetime.datetime.fromtimestamp(when / 1000) if isinstance(when, (int, float)) else datetime.datetime.fromisoformat(str(when).replace("Z", "+00:00")).astimezone()  # Python knows the Z only since 3.11
        return f"{t.day} {t:%b %H:%M}"
    return ""


def index():
    """INDEX.md: all of them, the newest first. If it cannot be written, because somebody has it open, the pins are safe all the same, and the next change makes it."""
    cell = lambda t: re.sub(r"\s*\n\s*", "<br>", str(t).strip()[:1500].replace("<", "&lt;")).replace("|", "\\|")  # somebody may paste half a page into it: all of it stands in pin.json
    number = lambda v: isinstance(v, (int, float)) and v == v
    rows, count = [], dict.fromkeys(STATUS, 0)
    for p in reversed(pins()):
        try:
            n, at, what, b = p["id"], p.get("at") or {}, p.get("what") or {}, p.get("build") or {}
            count[p.get("status")] = count.get(p.get("status"), 0) + 1
            there = p.get("pictures") or []
            pic = next((k for k in ("marked", "shot", "seen") if k in there), None)
            way = at.get("way") or {"u": at.get("s"), "v": at.get("d")}  # way: the metre of the road; s and d are only the same on the trail of Sabah
            where = f"metre {way['u']:,.0f}" + (f" of {way['name']}" if way.get("name") else "") + (f", {abs(way['v']):.1f} m {'left' if way['v'] > 0 else 'right'}" if number(way.get("v")) else "") if number(way.get("u")) else ""
            if number(way.get("v")) and abs(way["v"]) > 60:  # the dune of 1994, say, lies four kilometres from the road
                where = f"{abs(way['v']):,.0f} m from {way.get('name') or 'the way'}"
            said = "".join(f"<br>*{cell(t.get('who', ''))}, {day(t.get('when'))}:* {cell(t.get('text', ''))}" for t in p.get("talk") or [] if isinstance(t, dict))
            rows.append(f"| [{n}]({n:04d}/{pic}.jpg) " if pic else f"| {n} ")
            rows[-1] += f"| {p.get('status')} | {cell(CHAPTERS.get(p.get('chapter'), p.get('chapter') or ''))} | {where} | {cell(what.get('name') or '')} | {cell(p.get('note') or '(no word)')}{said} | {day(p.get('when'))} | {b.get('commit', '')}{' and changes' if b.get('changed') else ''} |"
        except Exception as e:  # written by hand, or by a game that is newer than this file
            rows.append(f"| {p.get('id')} | {p.get('status')} | | | | not readable here: {type(e).__name__} | | |")
    head = "# Notes from the game\n\n" + ("There are none yet. In the game, on this PC: the key left of the 1 stops it, and a click drops a pin.\n" if not rows else
        ", ".join(f"{c} {k}" for k, c in count.items() if c) + ". The newest first. `node tools/pins.mjs` in a working copy says more. This file is made anew with every change: write nothing in here.\n\n"
        "| Pin | Status | Chapter | Where | What | Note | When | Version |\n|---|---|---|---|---|---|---|---|\n")
    text = re.sub(r"[\x00-\x09\x0b-\x1f\x7f]", " ", head + "\n".join(rows) + ("\n" if rows else ""))  # what is no letter stands only in pin.json
    with contextlib.suppress(OSError):
        put(BOX / "INDEX.md", text.encode("utf-8", "replace"), 5)  # not for long: whoever has it open may keep it open, and he waits for his number


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # a Windows console does not know every letter he may write
    if len(sys.argv) < 2:
        with alone():
            index()
        print(BOX / "INDEX.md")
    elif sys.argv[1] == "take":
        for i, q in enumerate(json.loads(pathlib.Path(sys.argv[2]).read_bytes())["pins"]):
            try:
                p = keep(q["pin"], q.get("pictures"), q["pin"].get("build"))
                print(f"pin {p['id']}: {p['note'][:80] or '(no word)'}")
            except (TypeError, KeyError, AttributeError) as e:
                print(f"number {i + 1} in that file is not a pin: {e!r}")
    else:
        print(json.dumps(change(int(sys.argv[1]), json.loads(sys.stdin.buffer.read()), "builder")))
