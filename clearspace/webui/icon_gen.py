"""Generate a crisp multi-resolution ClearSpace .ico app icon using Pillow."""

from __future__ import annotations

from pathlib import Path
import sys

from PIL import Image, ImageDraw

if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
    ICON_PATH = Path(sys._MEIPASS) / "clearspace" / "webui" / "assets" / "clearspace.ico"
else:
    ICON_PATH = Path(__file__).resolve().parent / "assets" / "clearspace.ico"


def ensure_app_icon(out_path: Path | None = None) -> Path:
    dest = Path(out_path) if out_path else ICON_PATH
    png_dest = dest.with_suffix(".png")
    if (
        dest.exists()
        and dest.stat().st_size > 0
        and png_dest.exists()
        and png_dest.stat().st_size > 0
    ):
        return dest

    size = 256
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Diagonal cobalt -> indigo -> violet gradient masked by rounded squircle
    grad = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grad)
    c1 = (37, 99, 235)
    c2 = (124, 58, 237)
    for y in range(size):
        for x in range(0, size, 2):
            t = (x + y) / (2 * size)
            r = int(c1[0] + (c2[0] - c1[0]) * t)
            g = int(c1[1] + (c2[1] - c1[1]) * t)
            b = int(c1[2] + (c2[2] - c1[2]) * t)
            gdraw.line([(x, y), (x + 1, y)], fill=(r, g, b, 255))

    mask = Image.new("L", (size, size), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([12, 12, size - 12, size - 12], radius=58, fill=255)
    img.paste(grad, (0, 0), mask)

    # Crisp isometric cube mark matching the UI logo
    w = 13
    top = (128, 52)
    ur = (194, 90)
    lr = (194, 166)
    bot = (128, 204)
    ll = (62, 166)
    ul = (62, 90)
    ctr = (128, 128)
    white = (255, 255, 255, 255)
    soft = (255, 255, 255, 215)

    draw.polygon([top, ur, lr, bot, ll, ul], outline=white, width=w)
    draw.line([top, ur, lr, bot, ll, ul, top], fill=white, width=w, joint="curve")
    draw.line([ul, ctr, ur], fill=soft, width=10)
    draw.line([ctr, bot], fill=soft, width=10)
    draw.ellipse([112, 112, 144, 144], fill=white)

    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    png_dest = dest.with_suffix(".png")
    img.resize((512, 512), Image.Resampling.LANCZOS).save(png_dest, format="PNG")
    return dest


if __name__ == "__main__":
    p = ensure_app_icon()
    print(f"Generated icon: {p} ({p.stat().st_size} bytes)")
