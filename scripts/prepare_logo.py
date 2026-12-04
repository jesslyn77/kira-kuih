#!/usr/bin/env python3
"""
One-off picture preparation for the Kira Kuih logo (2026-12-04).

Input : design/original/Glossy_Ang_Ku_Kuih_on_Banana_Leaf.png (kept untouched)
Output: src/assets/ang-ku-kuih-logo.png        (transparent logo for Home)
        public/apple-touch-icon.png             (180x180, cream square)
        public/icon-192.png, public/icon-512.png, public/icon-512-maskable.png
        public/favicon.png                      (48x48, cream square)

Method (as agreed with the project owner):
1. Take the background colour from the median of the 6px outer border.
2. A pixel belongs to the OBJECT (kuih + banana leaf + its dark outline) when
   it is saturated (max-min channel difference >= 40) or dark (luminance <= 200).
   Object pixels keep their original colour, fully opaque.
3. Remaining pale pixels (background and the soft shadow) become a brown
   shadow: colour #462E24, alpha from how much darker than the background
   the pixel is (0 where equal, up to ~55% in the darkest shadow part).
4. The object mask is grown (dilated) by ~2px and its edge feathered ~1.5px
   so no white halo and no hard cut line survives.
5. Crop to content (object + whole visible shadow) with ~4% padding per side,
   resize the longest side to 900px, save an optimised PNG.

Run with:  python3 scripts/prepare_logo.py
Requires: Pillow + numpy (already installed on this machine; NOT app deps).
"""

import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ORIGINAL = ROOT / "design" / "original" / "Glossy_Ang_Ku_Kuih_on_Banana_Leaf.png"

SHADOW_COLOUR = np.array([70, 46, 36], dtype=float)      # #462E24 main brown
CREAM = np.array([243, 229, 194], dtype=float)          # #F3E5C2 page cream

OBJECT_SAT_MIN = 40   # max-min channel difference: leaf/kuih are far above this
OBJECT_LUM_MAX = 200  # luminance: dark outlines and dark leaf parts
SHADOW_MAX_ALPHA = 0.55
DILATE_PX = 2
FEATHER_PX = 1.5


def luminance(arr):
    return arr.mean(axis=2)


def saturation(arr):
    return arr.max(axis=2) - arr.min(axis=2)


def make_transparent_logo():
    image = Image.open(ORIGINAL).convert("RGB")
    rgb = np.asarray(image).astype(float)
    h, w = rgb.shape[:2]

    # 1. Background colour from the median of the 6px outer border.
    border = np.concatenate([
        rgb[:6, :, :].reshape(-1, 3),
        rgb[-6:, :, :].reshape(-1, 3),
        rgb[:, :6, :].reshape(-1, 3),
        rgb[:, -6:, :].reshape(-1, 3),
    ])
    bg = np.median(border, axis=0)
    bg_lum = float(bg.mean())
    print(f"background colour (border median): {bg.round(1)}")

    # 2. Object mask: saturated or dark pixels.
    sat = saturation(rgb)
    lum = luminance(rgb)
    obj = (sat >= OBJECT_SAT_MIN) | (lum <= OBJECT_LUM_MAX)
    print(f"object pixels: {obj.sum()} ({100 * obj.mean():.1f}% of the picture)")

    # 3. Pale pixels -> brown shadow, alpha from darkness vs background.
    # DEAD_ZONE: the background itself is not perfectly even (noise ~1-2
    # levels), so anything less than 5 levels darker than the background is
    # treated as plain background -> fully transparent.
    DEAD_ZONE = 5.0 / 255.0
    darkness = np.clip((bg_lum - lum) / 255.0, 0.0, 1.0)
    shadow_alpha = np.zeros((h, w), dtype=float)
    pale = ~obj
    shadow_alpha[pale] = (
        np.clip((darkness[pale] - DEAD_ZONE) / (0.22 - DEAD_ZONE), 0.0, 1.0)
        * SHADOW_MAX_ALPHA
    )
    # 0.22 of full-range darkness (~56/255, the darkest measured shadow) maps
    # to the maximum alpha; anything darker than that inside pale areas is
    # clamped, so the soft shadow stays soft.

    # 4. Dilate the object mask ~2px, then feather its edge ~1.5px.
    obj_img = Image.fromarray((obj * 255).astype(np.uint8))
    grown = obj_img.filter(ImageFilter.MaxFilter(2 * DILATE_PX + 1))  # 3x3
    feathered = grown.filter(ImageFilter.GaussianBlur(FEATHER_PX))
    obj_alpha = np.asarray(feathered).astype(float) / 255.0

    # Final alpha: object where the grown mask says object, shadow elsewhere.
    alpha = np.maximum(obj_alpha, shadow_alpha)

    # Final colour: original colour under the object, brown in the shadow,
    # blended on the edge ring (feather) between object colour and brown.
    colour = rgb.copy()
    ring = np.clip(obj_alpha - (obj_alpha > 0), 0.0, 1.0)  # unused, kept simple
    obj_strict = obj_alpha >= 0.99
    colour[~obj_strict] = SHADOW_COLOUR
    # Strict object pixels keep original colour; feather ring + shadow are brown.

    out = np.dstack([colour, alpha * 255]).astype(np.uint8)
    logo = Image.fromarray(out, "RGBA")

    # 5. Crop to content + whole shadow, 4% padding per side.
    content = alpha > 0.02
    ys, xs = np.nonzero(content)
    pad = 0.04
    x0 = max(int(xs.min() - pad * w), 0)
    x1 = min(int(xs.max() + 1 + pad * w), w)
    y0 = max(int(ys.min() - pad * h), 0)
    y1 = min(int(ys.max() + 1 + pad * h), h)
    logo = logo.crop((x0, y0, x1, y1))
    print(f"cropped to ({x1 - x0}x{y1 - y0}) from ({w}x{h})")

    # Resize longest side to 900px (LANCZOS keeps edges clean).
    long_side = max(logo.size)
    if long_side > 900:
        scale = 900 / long_side
        logo = logo.resize((round(logo.width * scale), round(logo.height * scale)), Image.LANCZOS)
    print(f"logo size: {logo.size}")

    dest = ROOT / "src" / "assets" / "ang-ku-kuih-logo.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Palette PNG (128 colours + alpha) keeps the quality but shrinks the
    # file from ~480 KB to well under the 400 KB target.
    quantized = logo.quantize(colors=128, method=Image.FASTOCTREE)
    quantized.save(dest, optimize=True)
    print(f"saved {dest} ({dest.stat().st_size / 1024:.0f} KB)")
    return logo


def make_icon(logo, size, content_ratio, dest):
    """Icon = logo centred on a solid cream square, at ~content_ratio width."""
    icon = Image.new("RGBA", (size, size), tuple(CREAM.astype(int)) + (255,))
    target = round(size * content_ratio)
    scaled = logo.resize((target, target), Image.LANCZOS)
    icon.alpha_composite(scaled, ((size - target) // 2, (size - target) // 2))
    icon.convert("RGB").save(dest, optimize=True)
    print(f"saved {dest} ({dest.stat().st_size / 1024:.0f} KB)")


def main():
    logo = make_transparent_logo()

    # App icons: kuih + shadow on a cream square, ~70% of the width
    # (55% for the maskable one so the round crop keeps everything).
    icons = [
        (180, 0.70, ROOT / "public" / "apple-touch-icon.png"),
        (192, 0.70, ROOT / "public" / "icon-192.png"),
        (512, 0.70, ROOT / "public" / "icon-512.png"),
        (512, 0.55, ROOT / "public" / "icon-512-maskable.png"),
        (48, 0.70, ROOT / "public" / "favicon.png"),
    ]
    for size, ratio, dest in icons:
        make_icon(logo, size, ratio, dest)

    # Verification composites (not used by the app, just for checking).
    for name, back in [("cream", CREAM), ("dark", np.array([29, 18, 14]))]:
        comp = Image.new("RGBA", logo.size, tuple(back.astype(int)) + (255,))
        comp.alpha_composite(logo)
        comp.convert("RGB").save(ROOT / "design" / f"check-on-{name}.png")
    print("composites saved to design/check-on-cream.png and design/check-on-dark.png")


if __name__ == "__main__":
    main()
