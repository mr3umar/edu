"""The page number printed on a page, from the PDF's text layer.

OCR misreads page numbers often (small, and often drawn in a decorative
style: "107" for "١٥٦", "Y" for "٢٠٠"), and the layout models often don't
find them at all. A text PDF has them exactly: a line that is nothing but a
short number, near the top or bottom edge. Scanned pages, and pages whose
number is drawn as an image, get None.
"""

import re
import unicodedata

# Top and bottom bands searched, as a share of the page's height.
_BAND = 0.12
_NUMBER = re.compile(r"^[0-9٠-٩۰-۹]{1,4}$")


def printed_page(page) -> str | None:
    """The page number printed on `page` (a PyMuPDF page), exactly as
    printed (e.g. "١٥"), or None. A line holding only a number of 1 to 4
    digits, in the top or bottom band; the one nearest the edge wins."""
    height = page.rect.height
    if not height:
        return None
    best, best_distance = None, None
    for block in page.get_text("dict").get("blocks", []):
        for line in block.get("lines", []):
            text = unicodedata.normalize("NFKC", "".join(span["text"] for span in line["spans"])).strip()
            if not _NUMBER.match(text):
                continue
            y0, y1 = line["bbox"][1], line["bbox"][3]
            distance = min(y0, height - y1)
            if distance > _BAND * height:
                continue
            if best_distance is None or distance < best_distance:
                best, best_distance = text, distance
    return best


def printed_pages(path: str, page_indexes: list[int]) -> dict[int, str | None]:
    """printed_page for each index, opening the PDF once."""
    from app.pdf import open_fitz

    with open_fitz(path) as doc:
        return {i: printed_page(doc[i]) if 0 <= i < len(doc) else None for i in page_indexes}
