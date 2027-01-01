"""Cut the bey out of the GURU BP logo, as one flat white shape, into ../logo-bey.js.

    python3 -I tools/build_logo_bey.py        (needs ffmpeg)

Output: window.LOGO_BEY = { src, x, y, w, h } where x/y/w/h is its place in the
1801x1768 logo, so the page can rebuild the logo's arrangement.
"""
import base64
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT.parent / "Guru BP_logo_UTAMA.png"
W, H = 1801, 1768


def run(args, data=None):
    return subprocess.run(["ffmpeg", "-v", "error", *args], input=data, stdout=subprocess.PIPE, check=True).stdout


def silver(r, g, b, a):  # the bey: everything brighter than the navy and its halftone
    return 0 if a < 200 else max(0, min(255, (r - 28) * 7))


def cut(px, x0, y0, w, h):
    m = bytearray(w * h)
    for y in range(h):
        o = ((y + y0) * W + x0) * 4
        for x in range(w):
            m[y * w + x] = silver(*px[o + x * 4:o + x * 4 + 4])
    # Keep whole shapes only: whatever touches the crop edge belongs to a neighbour (sticker border, glow).
    seen, shapes = bytearray(w * h), []
    for start in range(w * h):
        if seen[start] or not m[start]:
            continue
        seen[start] = 1
        stack, shape, edge = [start], [], False
        while stack:
            i = stack.pop()
            shape.append(i)
            x, y = i % w, i // w
            if x in (0, w - 1) or y in (0, h - 1):
                edge = True
                continue
            for j in (i - 1, i + 1, i - w, i + w):
                if m[j] and not seen[j]:
                    seen[j] = 1
                    stack.append(j)
        if not edge and len(shape) > 60:
            shapes.append(shape)
    keep = {i for s in shapes for i in s}
    xs, ys = [i % w for i in keep], [i // w for i in keep]
    x1, y1, cw, ch = min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
    out = bytearray(b"\xff\xff\xff\x00" * (cw * ch))
    for i in keep:
        out[((i // w - y1) * cw + i % w - x1) * 4 + 3] = m[i]
    png = run(["-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{cw}x{ch}", "-i", "-", "-f", "image2pipe", "-c:v", "png", "-pred", "mixed", "-"], bytes(out))
    return {"src": "data:image/png;base64," + base64.b64encode(png).decode(), "x": x0 + x1, "y": y0 + y1, "w": cw, "h": ch}


px = run(["-i", str(LOGO), "-f", "rawvideo", "-pix_fmt", "rgba", "-"])
assert len(px) == W * H * 4, "logo size changed: update W, H and the crops below"
bey = cut(px, 345, 60, 960, 720)
(ROOT / "logo-bey.js").write_text("window.LOGO_BEY=" + json.dumps(bey) + ";\n")
print({k: v for k, v in bey.items() if k != "src"}, f"{len(bey['src']) // 1024} KB")
