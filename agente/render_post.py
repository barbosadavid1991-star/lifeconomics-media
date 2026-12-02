#!/usr/bin/env python3
"""Gera as imagens de um post da Lifeconomics a partir de um ficheiro JSON.

Uso:  python3 agente/render_post.py posts/<id>/spec.json

spec.json:
{
  "id": "2026-12-03-a",
  "slides": [
    {"title": "5 AI tools that save you money", "body": "Swipe to see them ->", "pose": "a_apontar"},
    {"title": "1. Rocket Money", "body": "Finds and cancels forgotten subscriptions.", "pose": null},
    ...
  ]
}
pose: feliz | chocado | a_pensar | a_celebrar | a_apontar | portatil | null

Saída na mesma pasta: slide_1.png ... (1080x1350, feed) e cover_9x16.png (1080x1920, TikTok/Stories).
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POSES = os.path.join(ROOT, "marca", "poses")
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
NAVY, GREEN, INK, GRID = "#1e3a8a", "#16a34a", "#111827", "#eef2f7"
W, H = 1080, 1350


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, fnt, max_w):
    lines = []
    for para in text.split("\n"):
        words, cur = para.split(" "), ""
        for w in words:
            test = (cur + " " + w).strip()
            if draw.textlength(test, font=fnt) <= max_w:
                cur = test
            else:
                if cur:
                    lines.append(cur)
                cur = w
        lines.append(cur)
    return lines


def fit(draw, text, path, start, min_size, max_w, max_h, spacing=1.2):
    size = start
    while size >= min_size:
        f = font(path, size)
        lines = wrap(draw, text, f, max_w)
        if len(lines) * size * spacing <= max_h:
            return f, lines, size
        size -= 4
    f = font(path, min_size)
    return f, wrap(draw, text, f, max_w), min_size


def slide(s, idx, total):
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    for x in range(0, W, 54):
        d.line([(x, 0), (x, H)], fill=GRID)
    for y in range(0, H, 54):
        d.line([(0, y), (W, y)], fill=GRID)
    d.rectangle([0, 0, W, 18], fill=GREEN)

    pose = s.get("pose")
    text_w = W - 140
    body_bottom = H - 150
    if pose:
        p = Image.open(os.path.join(POSES, f"bit_{pose}.png")).convert("RGBA")
        ph = 560
        p = p.resize((int(p.width * ph / p.height), ph), Image.LANCZOS)
        img.paste(p, (W - p.width - 40, H - 120 - p.height), p)
        text_w = W - 140 - (p.width if pose else 0) // 3
        body_bottom = H - 120 - ph - 20

    y = 90
    tf, tl, ts = fit(d, s.get("title", ""), BOLD, 88, 48, W - 140, 420)
    for line in tl:
        d.text((70, y), line, font=tf, fill=NAVY)
        y += int(ts * 1.15)
    y += 30
    if s.get("body"):
        bf, bl, bs = fit(d, s["body"], REG, 48, 30, text_w, max(120, body_bottom - y))
        for line in bl:
            d.text((70, y), line, font=bf, fill=INK)
            y += int(bs * 1.3)

    d.rectangle([0, H - 100, W, H], fill=NAVY)
    d.text((70, H - 72), "@lifeconomicshq", font=font(BOLD, 34), fill="white")
    if total > 1:
        lbl = f"{idx}/{total}" + ("  swipe ->" if idx == 1 else "")
        f2 = font(BOLD, 32)
        d.text((W - 70 - d.textlength(lbl, font=f2), H - 70), lbl, font=f2, fill="#bbf7d0")
    return img


def main(spec_path):
    spec = json.load(open(spec_path))
    out = os.path.dirname(os.path.abspath(spec_path))
    slides = spec["slides"]
    for i, s in enumerate(slides, 1):
        im = slide(s, i, len(slides)).convert("RGB")
        im.save(os.path.join(out, f"slide_{i}.png"))
        im.save(os.path.join(out, f"slide_{i}.jpg"), quality=92)  # Instagram API só aceita JPEG
    first = Image.open(os.path.join(out, "slide_1.png"))
    v = Image.new("RGB", (1080, 1920), "white")
    v.paste(first, (0, 285))
    v.save(os.path.join(out, "cover_9x16.png"))
    v.save(os.path.join(out, "cover_9x16.jpg"), quality=92)
    print(f"ok: {len(slides)} slides em {out}")


if __name__ == "__main__":
    main(sys.argv[1])
