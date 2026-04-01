"""
Erase BROADWAY / AUTO bands from the embedded PNG in ba-logo-nb-ink.svg and
overlay stroked <text> in the same coordinate system as the raster.

Writes ``ba-logo-nb-ink-light.svg`` and ``ba-logo-nb-ink-dark.svg`` (plus updates
``ba-logo-nb-ink.svg`` as the light variant for backward compatibility).

Run from repo root: python frontend/scripts/rebuild-ba-logo-vector-text.py

If the raster was over-erased (e.g. car roof), restore the PNG from git then rebuild::

    python frontend/scripts/rebuild-ba-logo-vector-text.py --restore-png-from-git b1bf19b
"""
from __future__ import annotations

import base64
import io
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

PUBLIC_DIR = Path(__file__).resolve().parent.parent / "public"
SVG_PATH = PUBLIC_DIR / "ba-logo-nb-ink.svg"
SVG_PATH_LIGHT = PUBLIC_DIR / "ba-logo-nb-ink-light.svg"
SVG_PATH_DARK = PUBLIC_DIR / "ba-logo-nb-ink-dark.svg"
REPO_ROOT = Path(__file__).resolve().parent.parent.parent

# PNG pixel size (must match embedded asset)
IW, IH = 861, 474

# Regions to clear (left, top, right, bottom) in pixels, inclusive-exclusive
# IMPORTANT: rects must not overlap in (x,y) or vector text + strokes will stack.
# BROADWAY wipe extends below the old 108px cut so raster descenders / building edge are gone.
# AUTO is only the letter column so we do not wipe the car roof (x < ~442, y > ~212).
BROADWAY_ERASE = (0, 0, IW, 133)
AUTO_ERASE_LETTERS = (442, 133, IW, 213)
ERASE_REGIONS = [BROADWAY_ERASE, AUTO_ERASE_LETTERS]

# Vertical band for vector BROADWAY (shorter than BROADWAY_ERASE). Shifted down with AUTO.
BROADWAY_TEXT_BAND_PX = (0, 14, IW, 122)

# Vector AUTO: horizontal span matches original glyph bbox (~728). Band lowered so the
# word sits just above the hood (raster car ramps ~y 220+); glow may overlap the hood edge.
AUTO_TEXT_BAND_PX = (442, 138, 728, 216)

# Approximate car graphic height in PNG px (for balancing text vs car visual weight)
CAR_REGION_HEIGHT_PX = 245

# Image placement in layer1 (same as Inkscape <use>)
USE_X = -56.022915
USE_Y = 40.439259
IMG_W = 303.74167
IMG_H = 167.21666

SX = IMG_W / IW
SY = IMG_H / IH

# Opaque span of the car / ground graphic (lower logo). BROADWAY textLength uses this × scale.
CAR_GRAPHIC_WIDTH_PX = 818
# < 1.0 pulls letters closer (less extra tracking to hit textLength).
# Lower ⇒ tighter inter-letter spacing for textLength + lengthAdjust="spacing"
BROADWAY_TEXT_WIDTH_SCALE = 0.86

# BROADWAY textLength fit: "spacing" = uniform letter shapes, wider gaps (more readable).
BROADWAY_LENGTH_ADJUST = "spacing"

# How much of each cleared band height the ink should use (rest = padding)
BAND_FILL = 0.82
# Latin caps ≈ 0.72em; extra budget for thick double strokes (outer extends past glyph bbox)
CAP_TO_EM = 0.72
STROKE_VERTICAL_EM = 0.14

# AUTO tracking
AUTO_SPACING_EM = 0.07
# AUTO caps slightly smaller than BROADWAY (matches original art hierarchy)
AUTO_FONT_SCALE = 0.88

# Hollow tube: no fill — glow comes from feGaussianBlur + feFlood in neonTubePink / neonTubeTeal
NEON_PINK_STROKE = "#e91e8c"
NEON_TEAL_STROKE = "#12d4d4"

# Prefer wide, heavy faces so strokes stay legible; fall back to common UI sans
WORDMARK_FONT_FAMILY = (
    '&quot;Arial Black&quot;, &quot;Helvetica Neue&quot;, Helvetica, '
    'system-ui, &quot;Segoe UI&quot;, Roboto, sans-serif'
)

# Horizontal scale only (wider “base” per letter); keeps stroke width in user units, glow unchanged
NEON_LETTER_SCALE_X = 1.10

# Stroke-only tube — keep thin enough that counters (A, O, R…) stay open, not blobbed
NEON_EDGE_STROKE_MIN = 1.45
NEON_EDGE_STROKE_MIN_DARK = 1.95
NEON_EDGE_STROKE_EM = 0.055

# Dark header: brighter strokes so small sizes stay legible on --card / navy
NEON_PINK_STROKE_DARK = "#ff9bd6"
NEON_TEAL_STROKE_DARK = "#9ffff7"

# Injected / replaced in SVG — glow from blurred stroke (SourceGraphic).
NEON_FILTERS_LIGHT_XML = """
    <filter id="neonTubePink" x="-150%" y="-150%" width="400%" height="400%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="wide" />
      <feColorMatrix in="wide" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.22 0" result="glowWide" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="mid" />
      <feColorMatrix in="mid" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.48 0" result="glowMid" />
      <feMerge>
        <feMergeNode in="glowWide" />
        <feMergeNode in="glowMid" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="neonTubeTeal" x="-150%" y="-150%" width="400%" height="400%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="wide" />
      <feColorMatrix in="wide" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.22 0" result="glowWide" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="mid" />
      <feColorMatrix in="mid" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.48 0" result="glowMid" />
      <feMerge>
        <feMergeNode in="glowWide" />
        <feMergeNode in="glowMid" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>"""

# Stronger bloom + slightly tighter wide blur so letterforms read at h-10 on dark bg
NEON_FILTERS_DARK_XML = """
    <filter id="neonTubePink" x="-150%" y="-150%" width="400%" height="400%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="wide" />
      <feColorMatrix in="wide" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.34 0" result="glowWide" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="mid" />
      <feColorMatrix in="mid" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.58 0" result="glowMid" />
      <feMerge>
        <feMergeNode in="glowWide" />
        <feMergeNode in="glowMid" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="neonTubeTeal" x="-150%" y="-150%" width="400%" height="400%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="wide" />
      <feColorMatrix in="wide" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.34 0" result="glowWide" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="mid" />
      <feColorMatrix in="mid" type="matrix"
        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.58 0" result="glowMid" />
      <feMerge>
        <feMergeNode in="glowWide" />
        <feMergeNode in="glowMid" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>"""


def px_to_layer(cx: float, by: float) -> tuple[float, float]:
    return USE_X + cx * SX, USE_Y + by * SY


def font_size_user_for_band_height_px(h_px: float) -> float:
    """Max font-size (user units) so caps + strokes fit in a horizontal band of h_px."""
    h_user = h_px * SY
    return h_user * BAND_FILL / (CAP_TO_EM + STROKE_VERTICAL_EM)


def baseline_y_px_for_band(
    top_px: float, bottom_px: float, fs_user: float, stroke_outer_user: float
) -> float:
    """Baseline (px) to vertically center caps in [top_px, bottom_px]; nudge up for outer stroke."""
    mid = (top_px + bottom_px) / 2
    # Pull baseline slightly up so thick outer strokes stay inside the cleared band
    return mid + 0.36 * (fs_user / SY) - 0.55 * (stroke_outer_user / SY)


def erase_regions(im: Image.Image) -> None:
    px = im.load()
    for left, top, right, bottom in ERASE_REGIONS:
        for y in range(top, min(bottom, IH)):
            for x in range(left, min(right, IW)):
                r, g, b, a = px[x, y]
                px[x, y] = (0, 0, 0, 0)


def neon_edge_stroke_width(fs: float, stroke_min: float | None = None) -> float:
    lo = NEON_EDGE_STROKE_MIN if stroke_min is None else stroke_min
    return max(lo, fs * NEON_EDGE_STROKE_EM)


def neon_word(
    label: str,
    cx: float,
    by: float,
    fs: float,
    letter_spacing_em: float,
    tube_stroke: str,
    filter_id: str,
    text_length_units: float | None = None,
    length_adjust: str | None = None,
    scale_x: float = NEON_LETTER_SCALE_X,
    edge_stroke_min: float | None = None,
) -> str:
    """Transparent fill; colored stroke only — filter blurs stroke color for even bloom + crisp line."""
    stroke_w = neon_edge_stroke_width(fs, edge_stroke_min)
    ls = f"{letter_spacing_em:.3f}em"
    stretch = ""
    if text_length_units is not None and length_adjust:
        stretch = (
            f' textLength="{text_length_units:.4f}" lengthAdjust="{length_adjust}"'
        )
    base = (
        f'font-family="{WORDMARK_FONT_FAMILY}" '
        f'font-weight="800" font-size="{fs:.2f}" letter-spacing="{ls}" '
        f'text-anchor="middle" fill="none" stroke="{tube_stroke}" '
        f'stroke-width="{stroke_w:.2f}" paint-order="stroke" '
        f'stroke-linejoin="round" stroke-linecap="round" '
        f'text-rendering="geometricPrecision"'
    )
    inner = f"""      <g transform="translate({cx:.4f},{by:.4f}) scale({scale_x:.4f},1) translate({-cx:.4f},{-by:.4f})">
        <text x="{cx:.4f}" y="{by:.4f}" {base}{stretch}>{label.upper()}</text>
      </g>"""
    return f"""    <g id="logo-{label}" filter="url(#{filter_id})">
{inner}
    </g>"""


def replace_neon_tube_filters(svg: str, filters_xml: str) -> str:
    """Swap neonTubePink / neonTubeTeal with the given filter block."""
    pat = re.compile(
        r'<filter id="neonTubePink"[\s\S]*?</filter>\s*<filter id="neonTubeTeal"[\s\S]*?</filter>',
        re.MULTILINE,
    )
    m = pat.search(svg)
    if not m:
        return svg
    block = filters_xml.strip("\n")
    return svg[: m.start()] + block + svg[m.end() :]


def ensure_neon_text_filters(svg: str) -> str:
    if 'id="neonTubePink"' in svg:
        return svg
    if "    </filter>\n  </defs>" in svg:
        return svg.replace(
            "    </filter>\n  </defs>",
            "    </filter>" + NEON_FILTERS_LIGHT_XML + "\n  </defs>",
            1,
        )
    if "    </filter>\r\n  </defs>" in svg:
        return svg.replace(
            "    </filter>\r\n  </defs>",
            "    </filter>" + NEON_FILTERS_LIGHT_XML + "\r\n  </defs>",
            1,
        )
    print("Warning: could not insert neon filters before </defs>", file=sys.stderr)
    return svg


def strip_existing_wordmarks(text: str) -> str:
    """Allow re-running after a previous vector-text build."""
    token = '<g id="logoWordmarks"'
    i = text.find(token)
    if i == -1:
        return text
    start = text.rfind("\n", 0, i) + 1
    tail = "    </g>\n  </g>\n</svg>"
    j = text.find(tail, i)
    if j == -1:
        tail = "    </g>\r\n  </g>\r\n</svg>"
        j = text.find(tail, i)
    if j == -1:
        return text
    end = j + len("    </g>\n")
    return text[:start] + text[end:]


def restore_embedded_png_from_git(svg_path: Path, rev: str) -> None:
    """Replace the embedded PNG with the one from ``git show rev:frontend/public/ba-logo-nb-ink.svg``."""
    r = subprocess.run(
        ["git", "show", f"{rev}:frontend/public/ba-logo-nb-ink.svg"],
        capture_output=True,
        text=True,
        cwd=str(REPO_ROOT),
        check=True,
    )
    m_src = re.search(r'xlink:href="data:image/png;base64,([^"]+)"', r.stdout)
    if not m_src:
        raise SystemExit(f"No embedded PNG in git revision {rev}")
    text = svg_path.read_text(encoding="utf-8")
    m_dst = re.search(r'xlink:href="data:image/png;base64,([^"]+)"', text)
    if not m_dst:
        raise SystemExit("No embedded PNG in current SVG")
    text = text[: m_dst.start(1)] + m_src.group(1) + text[m_dst.end(1) :]
    svg_path.write_text(text, encoding="utf-8")
    print("Restored embedded PNG from git", rev)


def build_wordmarks(theme: str) -> str:
    dark = theme == "dark"
    pink = NEON_PINK_STROKE_DARK if dark else NEON_PINK_STROKE
    teal = NEON_TEAL_STROKE_DARK if dark else NEON_TEAL_STROKE
    edge_min = NEON_EDGE_STROKE_MIN_DARK if dark else NEON_EDGE_STROKE_MIN

    b_left, b_top, b_right, b_bottom = BROADWAY_TEXT_BAND_PX
    a_left, a_top, a_right, a_bottom = AUTO_TEXT_BAND_PX

    h_b = b_bottom - b_top
    h_a = a_bottom - a_top

    fs_max_b = font_size_user_for_band_height_px(h_b)
    fs_max_a = font_size_user_for_band_height_px(h_a)

    # Match text weight to car: aim for cap height ≈ half the car graphic height (tunable)
    car_h_user = CAR_REGION_HEIGHT_PX * SY
    target_fs = (car_h_user * 0.52) / CAP_TO_EM
    fs_b = min(fs_max_b, target_fs)
    fs_a = min(fs_max_a, target_fs) * AUTO_FONT_SCALE

    edge_b = neon_edge_stroke_width(fs_b, edge_min)
    edge_a = neon_edge_stroke_width(fs_a, edge_min)

    bcx_px = (b_left + b_right) / 2
    bby_px = baseline_y_px_for_band(b_top, b_bottom, fs_b, edge_b)
    acx_px = (a_left + a_right) / 2
    aby_px = baseline_y_px_for_band(a_top, a_bottom, fs_a, edge_a)

    bcx, bby = px_to_layer(bcx_px, bby_px)
    acx, aby = px_to_layer(acx_px, aby_px)

    broadway_width = CAR_GRAPHIC_WIDTH_PX * SX * BROADWAY_TEXT_WIDTH_SCALE

    lines = [
        '    <g id="logoWordmarks" aria-hidden="true">',
        neon_word(
            "broadway",
            bcx,
            bby,
            fs_b,
            0.0,
            pink,
            "neonTubePink",
            text_length_units=broadway_width,
            length_adjust=BROADWAY_LENGTH_ADJUST,
            edge_stroke_min=edge_min,
        ),
        neon_word(
            "auto",
            acx,
            aby,
            fs_a,
            AUTO_SPACING_EM,
            teal,
            "neonTubeTeal",
            edge_stroke_min=edge_min,
        ),
        "    </g>",
    ]
    return "\n".join(lines)


def main() -> None:
    if not SVG_PATH.is_file():
        print("Missing", SVG_PATH, file=sys.stderr)
        sys.exit(1)
    argv = sys.argv[1:]
    if "--restore-png-from-git" in argv:
        i = argv.index("--restore-png-from-git")
        rev = argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith("-") else "b1bf19b"
        restore_embedded_png_from_git(SVG_PATH, rev)
    text = SVG_PATH.read_text(encoding="utf-8")
    m = re.search(r'xlink:href="data:image/png;base64,([^"]+)"', text)
    if not m:
        print("No embedded PNG", file=sys.stderr)
        sys.exit(1)
    b64 = m.group(1).replace("&#10;", "")
    raw = base64.b64decode(b64)
    im = Image.open(io.BytesIO(raw)).convert("RGBA")
    if im.size != (IW, IH):
        print("Unexpected PNG size", im.size, "expected", (IW, IH), file=sys.stderr)
        sys.exit(1)
    erase_regions(im)
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    new_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    chunk = 76
    wrapped = "&#10;".join(new_b64[i : i + chunk] for i in range(0, len(new_b64), chunk))
    text = text[: m.start(1)] + wrapped + text[m.end(1) :]
    text = strip_existing_wordmarks(text)

    old_use = """    <use
       href="#baLogoRaster"
       xlink:href="#baLogoRaster"
       x="-56.022915"
       y="40.439259"
       filter="url(#broadwayNeon)" />"""
    if old_use not in text:
        print("Could not find expected <use> block — file layout changed?", file=sys.stderr)
        sys.exit(1)

    def finalize(theme: str, filters_xml: str) -> str:
        block = (
            """    <use
       href="#baLogoRaster"
       xlink:href="#baLogoRaster"
       x="-56.022915"
       y="40.439259"
       filter="url(#broadwayNeon)" />
"""
            + build_wordmarks(theme)
        )
        t = text.replace(old_use, block, 1)
        t = replace_neon_tube_filters(t, filters_xml)
        return ensure_neon_text_filters(t)

    light_svg = finalize("light", NEON_FILTERS_LIGHT_XML)
    dark_svg = finalize("dark", NEON_FILTERS_DARK_XML)

    SVG_PATH_LIGHT.write_text(light_svg, encoding="utf-8")
    SVG_PATH_DARK.write_text(dark_svg, encoding="utf-8")
    SVG_PATH.write_text(light_svg, encoding="utf-8")
    print(
        "Updated",
        SVG_PATH_LIGHT.name,
        ",",
        SVG_PATH_DARK.name,
        ",",
        SVG_PATH.name,
        "png",
        len(buf.getvalue()),
        "bytes",
    )


if __name__ == "__main__":
    main()
