#!/usr/bin/env python3
"""Build branded README link buttons.

GitHub markdown forces its own blue link color, so the README's main
links are button images matching the shields badge row above them:
flat two-segment pills, dark burgundy label segment, raspberry value
segment, clean sans, small pink diamond in the label segment. All
four buttons share one treatment, width, and height so they sit four
across on desktop and wrap two by two on mobile.
Run: python3 scripts/build-readme-buttons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "assets"
FONT = "/usr/share/fonts/truetype/noto/NotoSans-SemiBold.ttf"
FONT_LABEL = "/usr/share/fonts/truetype/noto/NotoSans-Medium.ttf"

# 3x retina source for the 158x32 display size in README.md.
# Four across = 632px plus gaps, fits a half-width GitHub window;
# two across = 316px plus gap, fits a 360px phone.
W, H = 474, 96
LABEL_BG = (0x3D, 0x0A, 0x1E)
VALUE_BG = (0xC2, 0x18, 0x5B)
PINK = (0xFF, 0x7A, 0xB8)
WHITE = (0xFF, 0xFF, 0xFF)

BUTTONS = [
    ("button-live-site.png", "Visit", "Live site"),
    ("button-check-a-link.png", "Check", "a link"),
    ("button-browse.png", "Browse", "Sectors"),
    ("button-the-commons.png", "Join", "The commons"),
]


def build(filename: str, label: str, value: str) -> None:
    s = 2  # supersample, then downscale for crisp edges
    img = Image.new("RGBA", (W * s, H * s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    radius = 18 * s
    split = int(W * 0.34) * s
    # Flat segments, shields style: dark label, raspberry value.
    draw.rectangle([0, 0, split, H * s], fill=LABEL_BG + (255,))
    draw.rectangle([split, 0, W * s, H * s], fill=VALUE_BG + (255,))
    mask = Image.new("L", (W * s, H * s), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, W * s - 1, H * s - 1], radius=radius, fill=255
    )
    img.putalpha(mask)
    draw = ImageDraw.Draw(img)
    cy = H * s / 2
    # Small pink diamond, left of the label word.
    label_font = ImageFont.truetype(FONT_LABEL, 34 * s)
    value_font = ImageFont.truetype(FONT, 37 * s)
    label_w = draw.textlength(label, font=label_font)
    diamond = 8 * s
    gap = 14 * s
    x = (split - (diamond * 2 + gap + label_w)) / 2
    draw.polygon(
        [(x + diamond, cy - diamond), (x + diamond * 2, cy),
         (x + diamond, cy + diamond), (x, cy)],
        fill=PINK + (255,),
    )
    draw.text((x + diamond * 2 + gap, cy), label, font=label_font,
              fill=WHITE + (255,), anchor="lm")
    value_w = draw.textlength(value, font=value_font)
    vx = split + (W * s - split - value_w) / 2
    draw.text((vx, cy), value, font=value_font,
              fill=WHITE + (255,), anchor="lm")
    img = img.resize((W, H), Image.LANCZOS)
    img.save(OUT / filename, optimize=True)
    print(f"wrote docs/assets/{filename}")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for filename, label, value in BUTTONS:
        build(filename, label, value)
