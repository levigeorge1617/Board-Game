#!/usr/bin/env python3
"""Small copies of the game art, for everywhere it is shown small.

The originals are 1-2 MB each. Board pieces, seat chips, hand cards and deck
backs only need a fraction of that, which matters on a phone. This writes
thumbs/<original path>.jpg; js/art.js picks the small copy and falls back to the
original when there isn't one.

    pip install pillow
    python3 tools/thumbs.py        # run again after adding or changing art
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "thumbs"
# folder (or file) -> width in pixels. Board pieces reach 120 CSS px at full zoom.
JOBS = [("players/*", 320), ("cards/*", 480), ("css/CardBACK*.png", 240)]

before = after = count = 0
for pattern, width in JOBS:
    for src in sorted(ROOT.glob(pattern)):
        if src.suffix.lower() not in (".jpg", ".jpeg", ".png"):
            continue
        rel = src.relative_to(ROOT)
        dst = OUT / rel.parent / (rel.name + ".jpg")
        dst.parent.mkdir(parents=True, exist_ok=True)
        img = Image.open(src)
        if img.mode in ("RGBA", "LA", "P"):           # JPEG has no transparency: put it on the card colour
            img = img.convert("RGBA")
            flat = Image.new("RGB", img.size, (21, 24, 26))
            flat.paste(img, mask=img.getchannel("A"))
            img = flat
        img = img.convert("RGB")
        if img.width > width:
            img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        img.save(dst, "JPEG", quality=80, optimize=True, progressive=True)
        before += src.stat().st_size
        after += dst.stat().st_size
        count += 1
print(f"{count} images: {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")
