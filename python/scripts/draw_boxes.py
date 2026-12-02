"""Draw /analyze-pages boxes onto the PDF pages, to check them by eye.

Save a response to a file, then run from the project root:

    python3.11 scripts/draw_boxes.py response.json path/to/file.pdf

For each page in the response, writes page-<index>-boxes.png next to the
response file (or into --out DIR):
- blue boxes: parts, labelled with their id (and label, for paddle);
- red boxes: lines.

Works for both models. The page is rendered the same way as for OCR, so
the boxes line up exactly when they're right.
"""

import argparse
import json
import os
import sys

import pymupdf as fitz
from PIL import Image, ImageDraw

DPI = 150  # enough to judge boxes; coordinates are in points, so any DPI works


def _rect(box: dict, scale: float) -> list[float]:
    return [
        box["x"] * scale,
        box["y"] * scale,
        (box["x"] + box["width"]) * scale,
        (box["y"] + box["height"]) * scale,
    ]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("response", help="JSON file with an /analyze-pages response")
    parser.add_argument("pdf", help="the PDF the response is about")
    parser.add_argument("--out", help="output folder (default: next to the response file)")
    args = parser.parse_args()

    with open(args.response, encoding="utf-8") as f:
        response = json.load(f)

    out_dir = args.out or os.path.dirname(os.path.abspath(args.response))
    os.makedirs(out_dir, exist_ok=True)
    scale = DPI / 72.0
    doc = fitz.open(args.pdf)

    try:
        for page in response.get("pages", []):
            index = page["page_index"]
            pixmap = doc[index].get_pixmap(dpi=DPI, alpha=False)
            image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
            draw = ImageDraw.Draw(image)

            for part in page.get("parts", []):
                for line in part.get("lines", []):
                    draw.rectangle(_rect(line["coordinates"], scale), outline=(220, 0, 0), width=1)

                x0, y0, x1, y1 = _rect(part["coordinates"], scale)
                draw.rectangle([x0, y0, x1, y1], outline=(0, 90, 255), width=2)
                tag = part["id"] + (f" {part['label']}" if part.get("label") else "")
                draw.text((x0 + 2, max(0, y0 - 11)), tag, fill=(0, 90, 255))

            path = os.path.join(out_dir, f"page-{index}-boxes.png")
            image.save(path)
            print(f"page {index}: {len(page.get('parts', []))} parts -> {path}")
    finally:
        doc.close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
