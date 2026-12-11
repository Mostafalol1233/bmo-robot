"""Resize downloaded episode stills to 640x360 WebP for the wiki cards."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "client/public/episodes/_raw"
OUT = ROOT / "client/public/episodes"
SIZE = (640, 360)


def crop_16_9(image: Image.Image) -> Image.Image:
    width, height = image.size
    if abs(width / height - 16 / 9) < 1e-3:
        return image
    if width / height > 16 / 9:
        new_width = round(height * 16 / 9)
        left = (width - new_width) // 2
        return image.crop((left, 0, left + new_width, height))
    new_height = round(width * 9 / 16)
    top = (height - new_height) // 2
    return image.crop((0, top, width, top + new_height))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    converted = 0
    for source in sorted(RAW.iterdir()):
        if source.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        try:
            image = Image.open(source).convert("RGB")
            image = crop_16_9(image).resize(SIZE, Image.LANCZOS)
            image.save(OUT / f"{source.stem}.webp", "WEBP", quality=82, method=6)
            converted += 1
        except Exception as error:  # noqa: BLE001 - report and keep going
            print(f"  convert failed {source.name}: {error}")
        finally:
            source.unlink(missing_ok=True)
    try:
        RAW.rmdir()
    except OSError:
        pass
    print(f"converted {converted} episode stills")


if __name__ == "__main__":
    main()
