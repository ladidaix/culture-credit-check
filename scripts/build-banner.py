#!/usr/bin/env python3
"""Build the README banner and OG image from the CCC mark in public/logo.png.

Balanced centered lockup, full-bleed burgundy (no white corners), white title,
high-contrast pale-pink subtitle. Reproducible: python3 scripts/build-banner.py
"""
from PIL import Image, ImageDraw, ImageFont

BURGUNDY = (88, 1, 28)
PINK = (255, 46, 136)
SUBTITLE = (255, 217, 232)  # pale pink, ~9.5:1 on burgundy
SERIF = "/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/noto/NotoSans-Medium.ttf"
TITLE = "Culture Credit Check"
SUB = "Source-linked credit checks for cultural journalism"


def mark(height):
    logo = Image.open("public/logo.png").convert("RGB")
    # Pink-pixel mask -> tight crop of the CCC mark, burgundy knocked out.
    mask = Image.new("L", logo.size, 0)
    px, mp = logo.load(), mask.load()
    for y in range(logo.height):
        for x in range(logo.width):
            r, g, b = px[x, y]
            if b > 60 and g < 140 and r > 110:
                mp[x, y] = min(255, max(0, round((r - 88) * 255 / 167)))
    box = mask.getbbox()
    cropped = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), PINK + (0,))
    cropped.putalpha(mask.crop(box))
    width = round(cropped.width * height / cropped.height)
    return cropped.resize((width, height), Image.LANCZOS)


def fit_font(path, text, max_width, start):
    size = start
    while size > 10:
        font = ImageFont.truetype(path, size)
        if ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(text, font=font) <= max_width:
            return font
        size -= 2
    return ImageFont.truetype(path, size)


def banner():
    W, H = 1600, 480
    img = Image.new("RGB", (W, H), BURGUNDY)
    d = ImageDraw.Draw(img)
    m = mark(296)
    gap = 72
    text_max = W - 2 * 96 - m.width - gap  # equal 96px outer margins
    title_font = fit_font(SERIF, TITLE, text_max, 118)
    sub_font = fit_font(SANS, SUB, text_max, 44)
    tw = d.textlength(TITLE, font=title_font)
    sw = d.textlength(SUB, font=sub_font)
    text_w = max(tw, sw)
    group_w = m.width + gap + text_w
    x0 = (W - group_w) / 2
    img.paste(m, (round(x0), (H - m.height) // 2), m)
    tx = x0 + m.width + gap
    title_h = title_font.size
    sub_h = sub_font.size
    rule_gap, rule_h = 26, 4
    block_h = title_h + 30 + sub_h + rule_gap + rule_h
    ty = (H - block_h) / 2
    d.text((tx, ty), TITLE, font=title_font, fill=(255, 255, 255))
    sy = ty + title_h + 30
    d.text((tx + 4, sy), SUB, font=sub_font, fill=SUBTITLE)
    ry = sy + sub_h + rule_gap
    d.rectangle([tx + 4, ry, tx + 4 + sw, ry + rule_h], fill=PINK)
    img.save("docs/assets/banner.png")
    print("banner", img.size, "group_w", round(group_w), "margins", round(x0), round(W - x0 - group_w))


def og():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), BURGUNDY)
    d = ImageDraw.Draw(img)
    m = mark(232)
    title_font = fit_font(SERIF, TITLE, W - 160, 96)
    sub_font = fit_font(SANS, SUB, W - 160, 40)
    block_h = m.height + 44 + title_font.size + 26 + sub_font.size
    y = (H - block_h) / 2
    img.paste(m, ((W - m.width) // 2, round(y)), m)
    y += m.height + 44
    tw = d.textlength(TITLE, font=title_font)
    d.text(((W - tw) / 2, y), TITLE, font=title_font, fill=(255, 255, 255))
    y += title_font.size + 26
    sw = d.textlength(SUB, font=sub_font)
    d.text(((W - sw) / 2, y), SUB, font=sub_font, fill=SUBTITLE)
    img.save("public/og-image.png")
    print("og", img.size)


if __name__ == "__main__":
    banner()
    og()
