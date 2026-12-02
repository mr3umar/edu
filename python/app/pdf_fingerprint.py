import hashlib
import logging
import time

import pymupdf as fitz  # the `fitz` import name is deprecated as of PyMuPDF 1.24+

from app.content_token import page_content_token
from app.parallel import run_parallel
from app.pdf import open_fitz
from app.pdf_analysis import classify_page_full

logger = logging.getLogger(__name__)


def _fingerprint_page_range(path: str, start: int, end: int) -> tuple[list[dict], float]:
    """Runs in its own worker process — opens its own Document handle.

    Module-level (not a closure) so it can be pickled to the worker.
    """
    t0 = time.perf_counter()
    doc = fitz.open(path)

    try:
        pages = []

        for idx in range(start, end):
            page = doc[idx]
            text = page.get_text("text")
            text_chars = len(text.strip())

            _, page_type, fingerprint_type = classify_page_full(page, text_chars)

            pages.append({
                "page_index": idx,
                # Same `type` as /analyze-pdf reports...
                "type": page_type,
                # ...but hashed by the frozen fingerprint rule, so stored
                # fingerprints stay valid (see fingerprint_page_type).
                "fingerprint": page_content_token(doc, page, fingerprint_type, text),
            })

        return pages, time.perf_counter() - t0
    finally:
        doc.close()


def fingerprint_pdf(path: str, max_pages: int | None = None, max_workers: int | None = None) -> dict:
    t_start = time.perf_counter()

    # Validate the file exists and get the page count; each worker below
    # opens its own independent handle on the same path.
    doc = open_fitz(path)
    total_pages = len(doc)
    doc.close()
    t_opened = time.perf_counter()

    pages_checked = total_pages if max_pages is None else min(max_pages, total_pages)

    pages, chunk_times, num_chunks = run_parallel(
        _fingerprint_page_range, path, pages_checked, max_workers
    )

    t_loop_done = time.perf_counter()

    document_fingerprint = hashlib.sha256(
        "".join(p["fingerprint"] for p in pages).encode("utf-8")
    ).hexdigest()

    t_end = time.perf_counter()

    logger.info(
        "fingerprint_pdf timing [%s]: open=%.3fs parallel_wall=%.3fs "
        "chunk_times=%s doc_hash=%.3fs total=%.3fs pages=%d workers=%d",
        path,
        t_opened - t_start,
        t_loop_done - t_opened,
        [round(t, 3) for t in chunk_times],
        t_end - t_loop_done,
        t_end - t_start,
        pages_checked,
        num_chunks,
    )

    return {
        "total_pages": total_pages,
        "pages_checked": pages_checked,
        "fingerprint": document_fingerprint,
        "pages": pages,
    }
