"""Upscale and sharpen the time-of-day tree fort backgrounds.

Runs fully offline (Pillow + OpenCV, no API). Low-resolution source art is
resampled with Lanczos, gently denoised, then sharpened so the browser does
not have to stretch a 736px image across a 1440p screen.

By default only images narrower than 1920px are rebuilt; the daylight and
sunrise art is already high resolution and is left untouched.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "attached_assets"
TARGET_WIDTH = 2560

SOURCES = [
    "bmo-bg-sunrise-treefort.webp",
    "bmo-bg-daylight-treefort.webp",
    "bmo-bg-noon-treefort.webp",
    "bmo-bg-night-treefort.webp",
]


def enhance(path: Path, out_dir: Path, quality: int = 90) -> Path:
    img = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if img is None:
        raise SystemExit(f"could not read {path}")

    height, width = img.shape[:2]
    target = (TARGET_WIDTH, round(TARGET_WIDTH * height / width))

    # Remove a little of the compression noise before enlarging. Strength is
    # deliberately low so the clean cartoon line work stays intact.
    img = cv2.fastNlMeansDenoisingColored(img, None, 3, 3, 7, 21)
    upscaled = cv2.resize(img, target, interpolation=cv2.INTER_LANCZOS4)

    # A small unsharp pass restores the edges that Lanczos softens.
    rgb = cv2.cvtColor(upscaled, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(rgb)
    pil = pil.filter(ImageFilter.UnsharpMask(radius=1.4, percent=90, threshold=3))

    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / path.name
    pil.save(out, "WEBP", quality=quality, method=6)
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(ASSETS))
    parser.add_argument("--force", action="store_true", help="rebuild images that are already large")
    args = parser.parse_args()
    out_dir = Path(args.out)
    for name in SOURCES:
        src = ASSETS / name
        if not src.exists():
            print(f"skip missing {src}")
            continue
        width, height = Image.open(src).size
        if width >= 1920 and not args.force:
            print(f"skip {name}: already {width}x{height}")
            continue
        out = enhance(src, out_dir)
        after = Image.open(out).size
        print(f"{name}: {width}x{height} -> {after[0]}x{after[1]} ({out.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    main()
