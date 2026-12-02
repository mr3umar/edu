import functools
import hashlib
import logging
import time

import pymupdf as fitz  # the `fitz` import name is deprecated as of PyMuPDF 1.24+

from app.content_token import page_content_token
from app.languages import summarize_languages
from app.parallel import run_parallel
from app.pdf import bidi_direction, detect_languages, open_fitz, read_declared_page_direction

logger = logging.getLogger(__name__)

_HASH_CHUNK_SIZE = 1024 * 1024

# Below this, process-spawn overhead would cost more than it saves — the
# default max_pages=10 case stays sequential and fast. Above it, run_parallel
# reuses a persistent worker pool (see app/parallel.py), so this threshold
# is really about whether splitting get_text() across processes is worth
# it at all for a given call, not about spawn cost (that's amortized away
# by the pool once it's warm).
_MIN_PAGES_FOR_PARALLEL = 30


def _file_sha256(path: str) -> str:
    """Stream the file in chunks so memory stays flat regardless of size.

    Unlike everything else in this module, this reads the entire file
    once, so its cost scales with file size rather than page count.
    """
    hasher = hashlib.sha256()

    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(_HASH_CHUNK_SIZE), b""):
            hasher.update(chunk)

    return hasher.hexdigest()


# Pages with fewer extractable characters than this are treated as having
# no real text layer.
TEXT_CHAR_THRESHOLD = 20



def page_image_area_ratios(page) -> tuple[float, float]:
    """(clipped, unclipped) fraction of the page covered by images drawn
    on it, each 0.0-1.0.

    Only images actually drawn on the page (get_image_info) count, not
    every image listed in its resources (get_images) — some PDFs share
    one resource list across all pages. `clipped` counts only the part of
    each image inside the page and is what classification uses.
    `unclipped` is the original calculation, kept only for the frozen
    fingerprint rule (see fingerprint_page_type).
    """
    rect = page.rect
    page_area = rect.width * rect.height

    if page_area <= 0:
        return 0.0, 0.0

    clipped_area = 0.0
    unclipped_area = 0.0

    for image in page.get_image_info():
        x0, y0, x1, y1 = image["bbox"]
        unclipped_area += max(0.0, x1 - x0) * max(0.0, y1 - y0)
        width = min(x1, rect.x1) - max(x0, rect.x0)
        height = min(y1, rect.y1) - max(y0, rect.y0)
        clipped_area += max(0.0, width) * max(0.0, height)

    # Overlapping images can push these past 1.0; cap them since anything
    # beyond "covers the whole page" doesn't carry more meaning.
    return min(clipped_area / page_area, 1.0), min(unclipped_area / page_area, 1.0)


def page_annotation_chars(page) -> int:
    """Char count of annotation content, separate from the page's text layer.

    get_text("text") only reads the page's main content stream, never
    annotation content (/Contents on each annotation dict) — so a page
    can visually show real, selectable text while scoring 0 here *and*
    0 on text_chars, if that text lives entirely in annotations (e.g. a
    FreeText overlay added by an editor) rather than being painted glyphs.
    """
    total = 0

    for annot in page.annots():
        content = (annot.info or {}).get("content") or ""
        total += len(content.strip())

    return total


def classify_page(text_chars: int, image_area_ratio: float) -> str:
    if text_chars >= TEXT_CHAR_THRESHOLD:
        return "text"

    # Any visible image on a page without text makes it "scanned", however
    # small: a cover or title page can carry its only text (a title, a
    # calligraphy heading) inside images, and calling it "empty" would
    # keep it from ever reaching OCR. The cost is an occasional OCR call
    # on a page whose images turn out to be pure decoration.
    if image_area_ratio > 0:
        return "scanned"

    return "empty"


# FROZEN. The classification rule page fingerprints were originally built
# with. Fingerprints hash a page's text, its image bytes or a fixed empty
# value depending on this type, so changing anything here changes stored
# fingerprints for existing documents. classify_page (the `type` callers
# see) can evolve freely; this must not, short of a deliberate fingerprint
# version change with stored values recomputed.
_FINGERPRINT_TEXT_CHAR_THRESHOLD = 20
_FINGERPRINT_IMAGE_AREA_RATIO_THRESHOLD = 0.3


def fingerprint_page_type(text_chars: int, unclipped_image_area_ratio: float) -> str:
    if text_chars >= _FINGERPRINT_TEXT_CHAR_THRESHOLD:
        return "text"

    if unclipped_image_area_ratio >= _FINGERPRINT_IMAGE_AREA_RATIO_THRESHOLD:
        return "scanned"

    return "empty"


def classify_page_full(page, text_chars: int) -> tuple[float | None, str, str]:
    """Returns (image_area_ratio, type, fingerprint_type) for one page.

    The image area is only computed when some rule needs it: get_image_info
    is the costly part (~40% of analysis time on a 267-page document), and
    neither rule looks at images once a page has enough text. Reported as
    None in that case, meaning "not computed" rather than "no images".
    """
    if text_chars >= max(TEXT_CHAR_THRESHOLD, _FINGERPRINT_TEXT_CHAR_THRESHOLD):
        return None, "text", "text"

    clipped, unclipped = page_image_area_ratios(page)
    return (
        clipped,
        classify_page(text_chars, clipped),
        fingerprint_page_type(text_chars, unclipped),
    )


def _analyze_page(
    page, page_index: int, doc=None, include_content_token: bool = False
) -> tuple[dict, tuple[float, float, float, float]]:
    """Shared by both the sequential and the parallel-worker code paths,
    so there is exactly one place that defines what a page's analysis is.

    `doc` is only needed when include_content_token is set (scanned-page
    tokens hash raw image bytes via doc.xref_stream).
    """
    t0 = time.perf_counter()
    text = page.get_text("text")
    t1 = time.perf_counter()

    text_chars = len(text.strip())
    image_count = len(page.get_images())

    image_area_ratio, page_type, fingerprint_type = classify_page_full(page, text_chars)
    t2 = time.perf_counter()

    annotation_chars = page_annotation_chars(page)
    t3 = time.perf_counter()

    page_languages = detect_languages(text)
    page_direction = bidi_direction(text)
    t4 = time.perf_counter()

    result = {
        "page_index": page_index,
        "text_chars": text_chars,
        "images": image_count,
        "image_area_ratio": round(image_area_ratio, 3) if image_area_ratio is not None else None,
        "annotation_chars": annotation_chars,
        "language": page_languages,
        "direction": page_direction,
        "type": page_type,
    }

    # Scoped to whatever pages were actually checked (max_pages) — not a
    # whole-document identity token. Use /fingerprint-pdf for that; this
    # is a cheap, reuses-what-we-already-extracted convenience only.
    if include_content_token:
        # fingerprint_type, not page_type: fingerprints follow the frozen
        # rule so stored values stay valid (see fingerprint_page_type).
        result["fingerprint"] = page_content_token(doc, page, fingerprint_type, text)

    return result, (t1 - t0, t2 - t1, t3 - t2, t4 - t3)


def _analyze_pages_sequential(
    doc, pages_checked: int, include_content_token: bool = False
) -> tuple[list[dict], tuple[float, float, float, float]]:
    pages = []
    totals = [0.0, 0.0, 0.0, 0.0]

    for i, page in enumerate(doc[:pages_checked]):
        result, timings = _analyze_page(page, i, doc=doc, include_content_token=include_content_token)
        pages.append(result)

        for idx, elapsed in enumerate(timings):
            totals[idx] += elapsed

    return pages, tuple(totals)


def _analyze_page_range(
    path: str, start: int, end: int, include_content_token: bool = False
) -> tuple[list[dict], float]:
    """Runs in its own worker process — opens its own Document handle.

    Module-level (not a closure) so it can be pickled to the worker.
    """
    t_start = time.perf_counter()
    doc = fitz.open(path)

    try:
        pages = [
            _analyze_page(doc[idx], idx, doc=doc, include_content_token=include_content_token)[0]
            for idx in range(start, end)
        ]
        return pages, time.perf_counter() - t_start
    finally:
        doc.close()


def analyze_pdf(
    path: str,
    max_pages: int | None = 10,
    include_hash: bool = False,
    max_workers: int | None = None,
    include_content_token: bool = False,
) -> dict:
    t_start = time.perf_counter()

    doc = open_fitz(path)
    sha256 = _file_sha256(path) if include_hash else None

    metadata = {
        key: (value.strip() or None)
        for key, value in doc.metadata.items()
        if isinstance(value, str)
    }
    total_pages = len(doc)
    pages_checked = total_pages if max_pages is None else min(max_pages, total_pages)
    declared_direction = read_declared_page_direction(doc)

    use_parallel = pages_checked >= _MIN_PAGES_FOR_PARALLEL

    if use_parallel:
        doc.close()  # each worker opens its own handle on the same path
        worker = functools.partial(_analyze_page_range, include_content_token=include_content_token)
        pages, chunk_times, workers_used = run_parallel(
            worker, path, pages_checked, max_workers
        )
    else:
        pages, page_timings = _analyze_pages_sequential(doc, pages_checked, include_content_token)
        doc.close()

    page_languages = [p["language"] for p in pages]
    page_directions = [p["direction"] for p in pages]
    # Weighted by each page's text_chars so a near-blank page (a title
    # page, a page of footnotes) doesn't count as much as a full one.
    page_weights = [p["text_chars"] for p in pages]
    language_info = summarize_languages(page_languages, page_directions, page_weights)

    if declared_direction is not None:
        page_direction_info = {"page_direction": declared_direction, "page_direction_source": "declared"}
    else:
        page_direction_info = {"page_direction": language_info["direction"], "page_direction_source": "inferred"}

    t_end = time.perf_counter()

    if use_parallel:
        logger.info(
            "analyze_pdf timing [%s]: parallel pages=%d workers=%d "
            "chunk_times=%s total=%.3fs",
            path, pages_checked, workers_used, [round(t, 3) for t in chunk_times], t_end - t_start,
        )
    else:
        text_time, image_ratio_time, annotation_time, language_time = page_timings
        logger.info(
            "analyze_pdf timing [%s]: sequential pages=%d get_text=%.3fs "
            "image_ratio=%.3fs annotation_chars=%.3fs detect_language=%.3fs total=%.3fs",
            path, pages_checked, text_time, image_ratio_time, annotation_time, language_time, t_end - t_start,
        )

    non_empty = [p for p in pages if p["type"] != "empty"]

    if not non_empty:
        classification = "empty"
    elif all(p["type"] == "scanned" for p in non_empty):
        classification = "scanned"
    elif all(p["type"] == "text" for p in non_empty):
        classification = "text"
    else:
        classification = "mixed"

    # Only a valid whole-document identity token when every page was
    # actually checked — max_pages can still cap this to a partial sample,
    # and a token over a subset would misleadingly look like a complete
    # fingerprint. Cheap either way: just hashing the per-page tokens
    # already computed above, no new reads.
    if include_content_token and pages_checked == total_pages:
        document_fingerprint = hashlib.sha256(
            "".join(p["fingerprint"] for p in pages).encode("utf-8")
        ).hexdigest()
    else:
        document_fingerprint = None

    return {
        "sha256": sha256,
        "metadata": metadata,
        "language": language_info["language"],
        "direction": language_info["direction"],
        "page_direction": page_direction_info["page_direction"],
        "page_direction_source": page_direction_info["page_direction_source"],
        "total_pages": total_pages,
        "pages_checked": pages_checked,
        "classification": classification,
        "fingerprint": document_fingerprint,
        "pages": pages,
    }
