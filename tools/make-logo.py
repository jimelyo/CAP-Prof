"""Genera todos los iconos de CAP Prof a partir del logo original (fondo transparente).

Uso: python tools/make-logo.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "build" / "logo.png"

im = Image.open(SRC).convert("RGBA")
# Zonas del logo original (2048x2048, fondo transparente)
FULL_BOX = (51, 401, 1643, 1742)     # símbolo + texto "CAP Prof"
SYM_BOX = (482, 405, 1612, 1309)     # solo el símbolo (libro + check)
full = im.crop(FULL_BOX)
sym = im.crop(SYM_BOX)


def fit(img: Image.Image, box_w: int, box_h: int) -> Image.Image:
    r = min(box_w / img.width, box_h / img.height)
    return img.resize((max(1, round(img.width * r)), max(1, round(img.height * r))), Image.LANCZOS)


def canvas(w: int, h: int, bg=(0, 0, 0, 0)) -> Image.Image:
    return Image.new("RGBA", (w, h), bg)


def place_center(base: Image.Image, img: Image.Image, cw: int, ch: int) -> Image.Image:
    layer = canvas(cw, ch)
    layer.paste(img, ((cw - img.width) // 2, (ch - img.height) // 2), img)
    return Image.alpha_composite(base, layer)


def square(w: int, src: Image.Image, pad: float, bg=(0, 0, 0, 0)) -> Image.Image:
    base = canvas(w, w, bg)
    inner = fit(src, round(w * (1 - 2 * pad)), round(w * (1 - 2 * pad)))
    return place_center(base, inner, w, w)


def write(img: Image.Image, rel: str) -> None:
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    img.save(p, optimize=True)
    print("ok", rel, img.size)


# ---------- Web / PWA ----------
write(square(512, full, 0.06), "public/icon.png")
write(square(1024, full, 0.06), "public/logo.png")
write(square(256, sym, 0.08), "public/logo-mark.png")
write(square(160, sym, 0.04), "src/assets/logo-mark.png")

# ---------- Windows (.ico) ----------
ico_sizes = [16, 24, 32, 48, 64, 128, 256]
big = square(256, full, 0.08)
big.save(ROOT / "build/icon.ico", format="ICO", sizes=[(s, s) for s in ico_sizes])
print("ok build/icon.ico")

# ---------- Android ----------
RES = ROOT / "android/app/src/main/res"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}

for name, scale in DENSITIES.items():
    s = round(48 * scale)
    # Icono clásico (cuadrado blanco) y redondo
    write(square(s, full, 0.07, bg=(255, 255, 255, 255)), f"android/app/src/main/res/mipmap-{name}/ic_launcher.png")

    round_img = square(s, full, 0.12, bg=(255, 255, 255, 255))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, s - 1, s - 1), fill=255)
    out = canvas(s, s)
    out.paste(round_img, (0, 0), mask)
    write(out, f"android/app/src/main/res/mipmap-{name}/ic_launcher_round.png")

    # Icono adaptativo (Android 8+): primer plano transparente en zona segura
    fg = round(108 * scale)
    base = canvas(fg, fg)
    inner = fit(sym, round(fg * 0.62), round(fg * 0.62))
    write(place_center(base, inner, fg, fg), f"android/app/src/main/res/mipmap-{name}/ic_launcher_foreground.png")

# Pantallas de inicio (splash): fondo blanco + logo centrado
for f in sorted(RES.glob("drawable*/splash.png")):
    w, h = Image.open(f).size
    base = canvas(w, h, (255, 255, 255, 255))
    inner = fit(full, round(w * 0.5), round(h * 0.55))
    write(place_center(base, inner, w, h).convert("RGB"), str(f.relative_to(ROOT)).replace("\\", "/"))
