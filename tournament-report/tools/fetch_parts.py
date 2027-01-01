"""Download the Beyblade X parts list from beybladehub.app/en/parts into ../parts.

Run again any time new parts are released; images already on disk are skipped.
    python3 -I tools/fetch_parts.py

Output (relative to report-turnamen/):
  parts/img/<id>.webp   original photos (also handy for Figma)
  parts/js/<id>.js      same image wrapped as a script, so the page can draw it
                        on canvas and export PNG even when opened from file://
  parts/index.js        metadata list: window.BH_PARTS = [...]
"""
import base64
import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

BASE = "https://beybladehub.app/en/parts/"
PAGES = ["blades", "ratchets", "bits"]
IMG_HOST = "https://img.beybladehub.app/"
UA = {"User-Agent": "Mozilla/5.0 (report-turnamen parts sync)"}
ROOT = Path(__file__).resolve().parent.parent / "parts"
SAFE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$")
SAFE_IMG = re.compile(r"^[A-Za-z0-9_/.-]+\.(webp|png)$")
CX_KINDS = {"chip": "lock_chip", "main": "main_blade", "assist": "assist_blade",
            "over": "over_blade", "metal": "metal_blade"}
VOID = {"img", "br", "hr", "input", "meta", "link", "source", "area", "wbr", "col", "embed", "track"}


class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    def text(self):
        return "".join(k if isinstance(k, str) else k.text() for k in self.kids)

    def walk(self):
        for k in self.kids:
            if isinstance(k, Node):
                yield k
                yield from k.walk()

    def find(self, pred):
        return next((n for n in self.walk() if pred(n)), None)


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = self.cur = Node("root", [], None)

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs, self.cur)
        self.cur.kids.append(node)
        if tag not in VOID:
            self.cur = node

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def parse_page(page):
    """Return metadata for every part card on one list page. The page is untrusted input."""
    tree = Tree()
    tree.feed(get(BASE + page).decode("utf-8"))
    by_id = {n.attrs.get("id"): n for n in tree.root.walk() if n.attrs.get("id")}
    prefix = page[:-1] + "-"  # blade- / ratchet- / bit-
    parts = []
    for node in tree.root.walk():
        pid, src = node.attrs.get("id") or "", None
        if node.attrs.get("role") != "button" or not pid.startswith(prefix):
            continue
        img = node.find(lambda n: n.tag == "img")
        src = img.attrs.get("src", "") if img else ""
        if not src.startswith(IMG_HOST) or not SAFE_IMG.match(src[len(IMG_HOST):]) or ".." in src:
            continue
        pid = pid[len(prefix):]
        if not SAFE_ID.match(pid):
            continue
        label = node.find(lambda n: "font-bold" in n.attrs.get("class", ""))
        name = label.text().strip() if label else pid
        meta = node.find(lambda n: "data-card-name" in n.attrs)
        tags = [s.text().strip() for s in meta.walk() if s.tag == "span"] if meta else []
        kind, code = page[:-1], ""
        m = re.match(r"cx-(\w+?)-", pid)
        if page == "blades" and m:
            kind = CX_KINDS.get(m.group(1), "cx_" + m.group(1))
        if page == "bits":  # the card shows the code (B); the panel holds the full name (Ball)
            code = name
            panel = by_id.get(node.attrs.get("aria-controls"))
            names = [n.text().strip() for n in panel.walk() if n.tag == "span" and n.attrs.get("translate") == "no"] if panel else []
            name = next((t for t in names if t and t != code), name)
        series = next((t.split()[0] for t in tags if re.match(r"^(BX|UX|CX)", t)), "")
        parts.append({"id": prefix + pid,"k": kind, "n": name[:60], "c": code[:8],
                      "t": tags[0][:20] if tags else "", "s": series[:20], "src": src})
    return parts


def fetch(part):
    ext = part["src"].rsplit(".", 1)[1]
    img = ROOT / "img" / f"{part['id']}.{ext}"
    js = ROOT / "js" / f"{part['id']}.js"
    if not img.exists():
        data = get(part["src"])
        ok = data[:4] == b"RIFF" and data[8:12] == b"WEBP" if ext == "webp" else data[:8] == b"\x89PNG\r\n\x1a\n"
        if not ok:
            raise ValueError("not a valid image")
        img.write_bytes(data)
        time.sleep(0.05)
    if not js.exists():
        b64 = base64.b64encode(img.read_bytes()).decode("ascii")
        js.write_text(f'window.__bhPart({json.dumps(part["id"])},"data:image/{ext};base64,{b64}");\n')
    part["f"] = f"{part['id']}.{ext}"
    return part


def main():
    parts = [p for page in PAGES for p in parse_page(page)]
    if not parts:
        sys.exit("No parts found: the site layout may have changed.")
    seen, unique = set(), []
    for p in parts:
        if p["id"] not in seen:
            seen.add(p["id"])
            unique.append(p)
    (ROOT / "img").mkdir(parents=True, exist_ok=True)
    (ROOT / "js").mkdir(parents=True, exist_ok=True)
    ok, failed = [], []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for part, fut in [(p, pool.submit(fetch, p)) for p in unique]:
            try:
                ok.append(fut.result())
            except Exception as e:  # keep going; report at the end
                failed.append(f"{part['n']} ({part['src']}): {e}")
    meta = [{k: p[k] for k in ("id", "k", "n", "c", "t", "s", "f")} for p in ok]
    (ROOT / "index.js").write_text(
        "// Generated by tools/fetch_parts.py from beybladehub.app/en/parts. Do not edit by hand.\n"
        "window.BH_PARTS = " + json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + ";\n")
    kinds = {}
    for p in ok:
        kinds[p["k"]] = kinds.get(p["k"], 0) + 1
    print(f"{len(ok)} parts saved to {ROOT}: {kinds}")
    if failed:
        print(f"{len(failed)} failed:\n  " + "\n  ".join(failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
