"""
Swap BROADWAY (pink) and AUTO (teal) fills with white, and their light halos
with solid pink / teal — only in bounded regions (excludes center monogram).
Run from repo root: python frontend/scripts/swap-ba-logo-text-colors.py
"""
from __future__ import annotations

import base64
import re
import sys
from pathlib import Path

from PIL import Image

SVG_PATH = Path(__file__).resolve().parent.parent / "public" / "ba-logo-nb-ink.svg"
PINK_OUT = (188, 9, 99)
TEAL_OUT = (7, 96, 106)
WHITE = (255, 255, 255)


def pink_body(r: int, g: int, b: int, a: int) -> bool:
    return a > 200 and r > 140 and g < 100 and b < 150 and r > g + 40


def pink_halo(r: int, g: int, b: int, a: int) -> bool:
    if a < 100 or pink_body(r, g, b, a):
        return False
    return (r + g + b) > 500 and r > 160 and g > 80 and b > 140


def teal_body(r: int, g: int, b: int, a: int) -> bool:
    if a < 80:
        return False
    # Anti-aliased AUTO letters can reach r≈90 while staying teal-dominant
    if r < 115 and g > 55 and b > 55 and (g + b) > (r * 2) + 40:
        return True
    # Dark teal fill (g can be <55); exclude navy where blue dominates over green
    if (
        r < 75
        and 18 < g < 95
        and 28 < b < 100
        and (g + b) > r + 55
        and not (b > 80 and g < 45 and b > g + 25)
    ):
        return True
    return False


def teal_halo(r: int, g: int, b: int, a: int) -> bool:
    if a < 80 or teal_body(r, g, b, a):
        return False
    # Mid-tone cyan ring
    if g > 115 and b > 115 and r < 200 and (r + g + b) > 400:
        return True
    # Near-white outline with a cool / cyan cast (anti-alias)
    return r > 180 and g > 215 and b > 215 and (g + b) > r + 140


def navy_bg_auto(r: int, g: int, b: int) -> bool:
    """Navy backdrop to the right of the monogram — do not recolor."""
    return r < 60 and g < 58 and b > 58 and b >= g + 12


def clean_auto_speckles(im: Image.Image) -> None:
    """After swap, snap stray AA / missed pixels in AUTO to white or brand teal."""
    px = im.load()
    w, h = im.size
    for y in range(136, 211):
        for x in range(380, w):
            r, g, b, a = px[x, y]
            if a < 12:
                continue
            if navy_bg_auto(r, g, b):
                continue
            if r > 245 and g > 245 and b > 245:
                px[x, y] = (*WHITE, a)
                continue
            if abs(r - 7) <= 5 and abs(g - 96) <= 8 and abs(b - 106) <= 8:
                px[x, y] = (*TEAL_OUT, a)
                continue
            if r + g + b > 430:
                px[x, y] = (*WHITE, a)
                continue
            if g > 82 and b > 82 and r < 195 and (g + b) > r + 90:
                px[x, y] = (*TEAL_OUT, a)
                continue
            if r < 75 and g > 18 and b > 25 and b < 100 and (g + b) > r + 45:
                px[x, y] = (*WHITE, a)
                continue
            px[x, y] = (*TEAL_OUT, a)


def swap_pixels(im: Image.Image) -> Image.Image:
    px = im.load()
    w, h = im.size
    for y in range(h):
        broadway_row = 18 <= y <= 132
        auto_row = 136 <= y <= 210
        for x in range(w):
            r, g, b, a = px[x, y]
            if broadway_row:
                if pink_body(r, g, b, a):
                    px[x, y] = (*WHITE, a)
                elif pink_halo(r, g, b, a):
                    px[x, y] = (*PINK_OUT, a)
            elif auto_row and x >= 380:
                if teal_body(r, g, b, a):
                    px[x, y] = (*WHITE, a)
                elif teal_halo(r, g, b, a):
                    px[x, y] = (*TEAL_OUT, a)
    clean_auto_speckles(im)
    return im


def main() -> None:
    if not SVG_PATH.is_file():
        print("Missing", SVG_PATH, file=sys.stderr)
        sys.exit(1)
    text = SVG_PATH.read_text(encoding="utf-8")
    m = re.search(
        r'xlink:href="data:image/png;base64,([^"]+)"',
        text,
    )
    if not m:
        print("Could not find embedded PNG", file=sys.stderr)
        sys.exit(1)
    b64 = m.group(1).replace("&#10;", "")
    raw = base64.b64decode(b64)
    im = Image.open(__import__("io").BytesIO(raw)).convert("RGBA")
    swap_pixels(im)
    buf = __import__("io").BytesIO()
    im.save(buf, format="PNG", optimize=True)
    new_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    # Inkscape-style line breaks every ~76 chars in data URL (optional)
    chunk = 76
    wrapped = "&#10;".join(new_b64[i : i + chunk] for i in range(0, len(new_b64), chunk))
    new_text = text[: m.start(1)] + wrapped + text[m.end(1) :]
    SVG_PATH.write_text(new_text, encoding="utf-8")
    print("Updated", SVG_PATH, "png bytes", len(buf.getvalue()))


if __name__ == "__main__":
    main()
