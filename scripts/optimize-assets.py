"""Resize and recompress runtime textures used by the island."""

from __future__ import annotations

import io
import json
import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def compress_image(data: bytes, max_size: int, quality: int) -> tuple[bytes, str]:
    image = Image.open(io.BytesIO(data))
    image.load()
    if max(image.size) > max_size:
        image.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)

    has_alpha = image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info)
    output = io.BytesIO()
    if has_alpha:
        image.save(output, format="PNG", optimize=True)
        mime = "image/png"
    else:
        if image.mode != "RGB":
            image = image.convert("RGB")
        image.save(output, format="JPEG", quality=quality, optimize=True, progressive=True)
        mime = "image/jpeg"
    compressed = output.getvalue()
    if len(compressed) >= len(data) and max(image.size) <= max_size:
        return data, ""
    return compressed, mime


def pad4(data: bytes, fill: bytes) -> bytes:
    extra = (4 - (len(data) % 4)) % 4
    return data + fill * extra


def optimize_glb(path: Path, max_size: int, quality: int) -> None:
    raw = path.read_bytes()
    json_len = struct.unpack_from("<I", raw, 12)[0]
    document = json.loads(raw[20 : 20 + json_len])
    bin_start = 20 + json_len + 8
    binary = raw[bin_start:]

    image_views = {image["bufferView"]: image for image in document.get("images", []) if "bufferView" in image}
    rebuilt = bytearray()

    for index, view in enumerate(document.get("bufferViews", [])):
        start = view.get("byteOffset", 0)
        chunk = binary[start : start + view["byteLength"]]
        image = image_views.get(index)
        if image is not None:
            compressed, mime = compress_image(chunk, max_size, quality)
            if mime:
                chunk = compressed
                image["mimeType"] = mime
        while len(rebuilt) % 4:
            rebuilt.append(0)
        view["byteOffset"] = len(rebuilt)
        view["byteLength"] = len(chunk)
        rebuilt.extend(chunk)

    document["buffers"][0]["byteLength"] = len(rebuilt)
    json_bytes = pad4(json.dumps(document, separators=(",", ":")).encode("utf-8"), b" ")
    bin_bytes = pad4(bytes(rebuilt), b"\x00")
    total = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    out = bytearray()
    out.extend(struct.pack("<III", 0x46546C67, 2, total))
    out.extend(struct.pack("<II", len(json_bytes), 0x4E4F534A))
    out.extend(json_bytes)
    out.extend(struct.pack("<II", len(bin_bytes), 0x004E4942))
    out.extend(bin_bytes)
    path.write_bytes(out)
    print(f"{path.name}: {len(raw)} -> {len(out)}")


def optimize_pngs() -> None:
    folder = ROOT / "public" / "models" / "retail-tex"
    for source in sorted(folder.glob("*.png")):
        image = Image.open(source)
        image.load()
        target = source.with_suffix(".webp")
        image.save(target, format="WEBP", quality=80, method=6)
        print(f"{source.name}: {source.stat().st_size} -> {target.name} {target.stat().st_size}")
        source.unlink()


if __name__ == "__main__":
    optimize_glb(ROOT / "public" / "models" / "seacoast.glb", 1024, 82)
    optimize_glb(ROOT / "public" / "models" / "van.glb", 1024, 86)
    optimize_pngs()
