"""Render all publication pages and group thumbnails for visual review."""
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw

manifest = Path(sys.argv[1])
output = manifest.parent / "visual"
output.mkdir(exist_ok=True)
for document in json.loads(manifest.read_text(encoding="utf-8"))["documents"]:
    id = document["document_id"]
    pages = output / id
    pages.mkdir(exist_ok=True)
    subprocess.run([
        "pdftoppm", "-r", "105", "-png", str(manifest.parent / document["filename"]), str(pages / "page")
    ], check=True)
    images = sorted(pages.glob("page-*.png"), key=lambda path: int(path.stem.split("-")[-1]))
    assert len(images) == document["pages"], id
    for offset in range(0, len(images), 6):
        subset = images[offset:offset + 6]
        sheet = Image.new("RGB", (1440, 1416), "#e8edf2")
        draw = ImageDraw.Draw(sheet)
        for index, file in enumerate(subset):
            with Image.open(file) as page:
                page.thumbnail((456, 672))
                column, row = index % 3, index // 3
                x, y = column * 480 + (480 - page.width) // 2, row * 708 + 28
                sheet.paste(page, (x, y))
                draw.text((column * 480 + 18, row * 708 + 7), f"{id} / {offset + index + 1}", fill="#152032")
        sheet.save(output / f"{id}-{offset+1:02d}-{offset+len(subset):02d}.png")
