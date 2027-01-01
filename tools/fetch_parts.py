"""Download Beyblade X parts and accessories from beybladehub.app/en/parts into public/parts/.

Run again any time new parts are released; existing catalog entries and images
already on disk are preserved by default (merge mode, add-only).

Usage:
    python3 -I tools/fetch_parts.py
    python3 -I tools/fetch_parts.py --report /tmp/parts-report.md
    python3 -I tools/fetch_parts.py --update-meta --report /tmp/parts-report.md

Flags:
    --update-meta   Overwrite k, n, c, t, s of existing entries from the site
                    (keeps id and f).
    --report PATH   Write a Markdown summary report to PATH.

Environment:
    GITHUB_OUTPUT   When set, appends `new_count=<n>` and `changed=<true|false>`.

Output (relative to repo root):
    public/parts/img/<id>.<ext>   original photos (served with crossOrigin='anonymous')
    public/parts/index.json       metadata array formatted with indent=4, no trailing newline:
                                  [{ id, k, n, c, t, s, f }, ...]

Schema:
    id  unique part identifier matching the image stem (e.g. blade-DrSw, accessory-BX-09)
    k   kind: blade, ratchet, bit, lock_chip, main_blade, assist_blade, over_blade,
        metal_blade, or accessory
    n   display name (up to 60 chars)
    c   short bit code (up to 8 chars; "" for non-bits)
    t   type (Attack/Balance/Stamina/Defense) or capitalized accessory category
    s   series/product code (e.g. BX-01, CX-13, BXG-02)
    f   image filename under public/parts/img/
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

BASE = "https://beybladehub.app/en/parts/"
PAGES = ["blades", "ratchets", "bits", "accessories"]
IMG_HOST = "https://img.beybladehub.app/"
UA = {"User-Agent": "Mozilla/5.0 (gurubp-posting parts sync)"}
ROOT = Path(__file__).resolve().parent.parent / "public" / "parts"
SAFE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$")
SAFE_IMG = re.compile(r"^[A-Za-z0-9_/.-]+\.(webp|png)$")
SERIES_RE = re.compile(r"^(BXG|BX|UX|CX)-\d+")
CX_KINDS = {
    "chip": "lock_chip",
    "main": "main_blade",
    "assist": "assist_blade",
    "over": "over_blade",
    "metal": "metal_blade",
}
META_KEYS = ("k", "n", "c", "t", "s")
ALL_KEYS = ("id", "k", "n", "c", "t", "s", "f")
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


def is_safe_img(src):
    return src.startswith(IMG_HOST) and bool(SAFE_IMG.match(src[len(IMG_HOST):])) and ".." not in src


def parse_accessories(tree):
    """Return metadata for every accessory card on the accessories page."""
    parts = []
    seen = set()
    prefixes = ("/parts/accessories/", "/en/parts/accessories/")
    for node in tree.root.walk():
        if node.tag != "a":
            continue
        href = node.attrs.get("href", "")
        if not href.startswith(prefixes):
            continue
        code = href.rstrip("/").rsplit("/", 1)[-1]
        if not SAFE_ID.match(code):
            continue
        pid = f"accessory-{code}"
        if pid in seen:
            continue
        img = node.find(lambda n: n.tag == "img")
        src = img.attrs.get("src", "") if img else ""
        if not is_safe_img(src):
            continue
        section = node.parent
        while section is not None and section.tag != "section":
            section = section.parent
        cat_id = (section.attrs.get("id") or "").strip() if section is not None else ""
        category = cat_id.capitalize() if cat_id else ""
        label = node.find(lambda n: "font-bold" in n.attrs.get("class", ""))
        alt = (img.attrs.get("alt") or "").strip() if img else ""
        name = label.text().strip() if label else (alt or code)
        series = ""
        for span in node.walk():
            if span.tag != "span":
                continue
            m = SERIES_RE.match(span.text().strip())
            if m:
                series = m.group(0)
                break
        seen.add(pid)
        parts.append({
            "id": pid,
            "k": "accessory",
            "n": name[:60],
            "c": "",
            "t": category[:20],
            "s": series[:20],
            "src": src,
        })
    return parts


def parse_page(page):
    """Return metadata for every part card on one list page. The page is untrusted input."""
    tree = Tree()
    tree.feed(get(BASE + page).decode("utf-8"))
    if page == "accessories":
        return parse_accessories(tree)
    by_id = {n.attrs.get("id"): n for n in tree.root.walk() if n.attrs.get("id")}
    prefix = page[:-1] + "-"  # blade- / ratchet- / bit-
    parts = []
    for node in tree.root.walk():
        pid = node.attrs.get("id") or ""
        if node.attrs.get("role") != "button" or not pid.startswith(prefix):
            continue
        img = node.find(lambda n: n.tag == "img")
        src = img.attrs.get("src", "") if img else ""
        if not is_safe_img(src):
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
            names = [
                n.text().strip()
                for n in panel.walk()
                if n.tag == "span" and n.attrs.get("translate") == "no"
            ] if panel else []
            name = next((t for t in names if t and t != code), name)
        series = next((t.split()[0] for t in tags if re.match(r"^(BX|UX|CX)", t)), "")
        parts.append({
            "id": prefix + pid,
            "k": kind,
            "n": name[:60],
            "c": code[:8],
            "t": tags[0][:20] if tags else "",
            "s": series[:20],
            "src": src,
        })
    return parts


def download_image(src, dest, ext):
    data = get(src)
    ok = (
        data[:4] == b"RIFF" and data[8:12] == b"WEBP"
        if ext == "webp"
        else data[:8] == b"\x89PNG\r\n\x1a\n"
    )
    if not ok:
        raise ValueError("not a valid image")
    dest.write_bytes(data)
    time.sleep(0.05)


def fetch(part):
    ext = part["src"].rsplit(".", 1)[1]
    img = ROOT / "img" / f"{part['id']}.{ext}"
    if not img.exists():
        download_image(part["src"], img, ext)
    part["f"] = f"{part['id']}.{ext}"
    return part


def load_existing(index_path):
    if not index_path.exists():
        return [], None
    raw = index_path.read_text(encoding="utf-8")
    return json.loads(raw), raw


def build_report(added, repaired, updated_meta, failed):
    lines = ["## Parts Sync Report", ""]
    if not added and not repaired and not updated_meta and not failed:
        lines.append("No new parts.")
        return "\n".join(lines) + "\n"

    if added:
        lines.append(f"Added **{len(added)}** new part(s):")
        lines.append("")
        lines.append("| id | kind | name | type | series | image file |")
        lines.append("| --- | --- | --- | --- | --- | --- |")
        for p in added:
            row = [p[k].replace("|", "\\|") for k in ("id", "k", "n", "t", "s", "f")]
            lines.append(f"| `{'` | `'.join(row[:1])}` | {row[1]} | {row[2]} | {row[3]} | {row[4]} | `{row[5]}` |")
        lines.append("")
    else:
        lines.append("No new parts.")
        lines.append("")

    if repaired:
        lines.append(f"Repaired **{len(repaired)}** missing image(s):")
        lines.append("")
        for p in repaired:
            lines.append(f"- `{p['id']}` (`{p['f']}`)")
        lines.append("")

    if updated_meta:
        lines.append(f"Updated metadata for **{len(updated_meta)}** existing part(s):")
        lines.append("")
        for pid, changes in updated_meta:
            detail = ", ".join(f"`{k}`: `{old}` → `{new}`" for k, old, new in changes)
            lines.append(f"- `{pid}`: {detail}")
        lines.append("")

    if failed:
        lines.append(f"Failed **{len(failed)}** download(s):")
        lines.append("")
        for msg in failed:
            lines.append(f"- {msg}")
        lines.append("")

    return "\n".join(lines)


def write_github_output(new_count, changed):
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if not gh_out:
        return
    with open(gh_out, "a", encoding="utf-8") as fh:
        fh.write(f"new_count={new_count}\n")
        fh.write(f"changed={'true' if changed else 'false'}\n")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Sync Beyblade X parts from beybladehub.app.")
    parser.add_argument(
        "--update-meta",
        action="store_true",
        help="Overwrite k, n, c, t, s of existing entries from scraped data (keep id and f).",
    )
    parser.add_argument(
        "--report",
        metavar="PATH",
        help="Write a Markdown summary report to PATH.",
    )
    args = parser.parse_args(argv)

    scraped = []
    seen = set()
    for page in PAGES:
        page_parts = parse_page(page)
        if not page_parts:
            sys.exit(f"No parts found on {page}: the site layout may have changed.")
        for p in page_parts:
            if p["id"] not in seen:
                seen.add(p["id"])
                scraped.append(p)

    scraped_by_id = {p["id"]: p for p in scraped}
    index_path = ROOT / "index.json"
    img_dir = ROOT / "img"
    img_dir.mkdir(parents=True, exist_ok=True)

    existing, raw_existing = load_existing(index_path)
    existing_ids = {p["id"] for p in existing}

    merged = [dict(p) for p in existing]
    new_candidates = [p for p in scraped if p["id"] not in existing_ids]
    repair_candidates = []
    for p in merged:
        f_name = p.get("f", "")
        if f_name and not (img_dir / f_name).exists() and p["id"] in scraped_by_id:
            repair_candidates.append((p, scraped_by_id[p["id"]]))

    added, repaired, failed = [], [], []
    with ThreadPoolExecutor(max_workers=4) as pool:
        new_futs = [(p, pool.submit(fetch, dict(p))) for p in new_candidates]
        repair_futs = []
        for entry, src_part in repair_candidates:
            ext = src_part["src"].rsplit(".", 1)[1]
            dest = img_dir / entry["f"]
            repair_futs.append((entry, src_part, pool.submit(download_image, src_part["src"], dest, ext)))

        for part, fut in new_futs:
            try:
                res = fut.result()
                added.append(res)
                merged.append({k: res[k] for k in ALL_KEYS})
            except Exception as e:
                failed.append(f"{part['n']} ({part['src']}): {e}")

        for entry, src_part, fut in repair_futs:
            try:
                fut.result()
                repaired.append(entry)
            except Exception as e:
                failed.append(f"{entry['id']} repair ({src_part['src']}): {e}")

    updated_meta = []
    if args.update_meta:
        for entry in merged:
            if entry["id"] not in existing_ids:
                continue
            src_part = scraped_by_id.get(entry["id"])
            if not src_part:
                continue
            changes = []
            for k in META_KEYS:
                if entry.get(k) != src_part[k]:
                    changes.append((k, entry.get(k, ""), src_part[k]))
                    entry[k] = src_part[k]
            if changes:
                updated_meta.append((entry["id"], changes))

    serialized = json.dumps(merged, ensure_ascii=False, indent=4)
    index_changed = serialized != raw_existing
    if index_changed:
        index_path.write_text(serialized, encoding="utf-8", newline="\n")

    changed = bool(added or repaired or index_changed)
    report = build_report(added, repaired, updated_meta, failed)
    if args.report:
        report_path = Path(args.report)
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(report, encoding="utf-8")

    write_github_output(len(added), changed)

    kinds = {}
    for p in merged:
        kinds[p["k"]] = kinds.get(p["k"], 0) + 1
    print(
        f"{len(merged)} parts in {index_path} "
        f"(+{len(added)} new, {len(repaired)} repaired, {len(updated_meta)} meta updated): {kinds}"
    )
    if failed:
        print(f"{len(failed)} failed:\n  " + "\n  ".join(failed))
        sys.exit(1)


if __name__ == "__main__":
    main()
