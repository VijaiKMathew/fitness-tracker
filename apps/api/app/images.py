"""Accepts JPEG, PNG and WebP only, and re-encodes so no EXIF or GPS data survives."""

import io
import secrets
from pathlib import Path

from PIL import Image, ImageOps

from .config import MAX_IMAGE_BYTES, MAX_IMAGE_SIDE, data_dir

FORMATS = {"JPEG": ("jpg", "image/jpeg"), "PNG": ("png", "image/png"), "WEBP": ("webp", "image/webp")}
Image.MAX_IMAGE_PIXELS = 50_000_000


class BadImage(ValueError):
    pass


def clean_image(raw: bytes) -> tuple[bytes, str, str]:
    if len(raw) > MAX_IMAGE_BYTES:
        raise BadImage("Image must be 15 MB or smaller.")
    try:
        with Image.open(io.BytesIO(raw), formats=list(FORMATS)) as img:
            kind = img.format
            img = ImageOps.exif_transpose(img)  # keep phone photos upright
            img.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE))
            if kind == "JPEG":
                img = img.convert("RGB")
            elif img.mode not in ("RGB", "RGBA", "L"):
                img = img.convert("RGBA")
            img.info.clear()
            out = io.BytesIO()
            img.save(out, kind, **({"quality": 92} if kind != "PNG" else {}))
    except Exception as exc:
        raise BadImage("Only JPEG, PNG or WebP photos can be saved.") from exc
    ext, mime = FORMATS[kind]
    return out.getvalue(), ext, mime


def user_dir(user_id: str) -> Path:
    return data_dir() / "private-photos" / user_id


def store(user_id: str, raw: bytes) -> tuple[str, str]:
    content, ext, mime = clean_image(raw)
    folder = user_dir(user_id)
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    name = f"{secrets.token_hex(16)}.{ext}"
    (folder / name).write_bytes(content)
    return name, mime


def remove(user_id: str, names: list[str]) -> None:
    for name in names:
        (user_dir(user_id) / name).unlink(missing_ok=True)
