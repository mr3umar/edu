import logging
import os
import threading
import time
import unicodedata
from collections import OrderedDict
from pathlib import Path

import py3langid
import pymupdf as fitz  # the `fitz` import name is deprecated as of PyMuPDF 1.24+
import qalam

from app.languages import (
    LANGUAGE_REGISTRY,
    SCRIPT_RANGES,
    UNKNOWN_LANGUAGE,
    get_language_profile,
    primary_language,
)
from app.text_cleaning import clean_text

logger = logging.getLogger(__name__)

# Restricted to the languages we actually have a registry entry for, so
# this never guesses a code we have no extraction/OCR profile for — and
# since new entries are read from the registry, extending one stays in
# sync with the other automatically. Uses py3langid's module-level API
# (a lazily-constructed shared identifier under the hood), rather than
# building a LanguageIdentifier instance directly.
py3langid.set_languages(list(LANGUAGE_REGISTRY.keys()))

# qalam.Document() is eager: it analyzes every page at construction time
# (see https://github.com/misraj-ai/qalam), independent of which pages are
# actually requested afterward. A caller that will extract from the same
# file over several calls can opt in (cache=True on /extract-pdf) to keep
# the processed document between calls. Off by default: repeat extraction
# of the same file is uncommon, so by default nothing is held in memory.
# Bounded by size, and invalidated by (mtime, size) so a replaced file at
# the same path misses.
_QALAM_CACHE_MAX_SIZE = 8
_qalam_doc_cache: "OrderedDict[str, tuple[tuple[int, int], object]]" = OrderedDict()
_qalam_cache_lock = threading.Lock()


def _get_qalam_document(path: str, use_cache: bool = False):
    stat = os.stat(path)
    fingerprint = (stat.st_mtime_ns, stat.st_size)

    with _qalam_cache_lock:
        cached = _qalam_doc_cache.get(path)

        if cached is not None and cached[0] == fingerprint:
            _qalam_doc_cache.move_to_end(path)
            return cached[1], True

    # Construction (the expensive part, ~10s+ for large docs) deliberately
    # happens outside the lock: holding it here would serialize every
    # concurrent request across every file behind one slow build.
    doc = qalam.Document(path)

    # Without opt-in, a valid entry left by an earlier cache=True call is
    # still reused above (free), but nothing new is stored.
    if not use_cache:
        return doc, False

    with _qalam_cache_lock:
        _qalam_doc_cache[path] = (fingerprint, doc)
        _qalam_doc_cache.move_to_end(path)

        while len(_qalam_doc_cache) > _QALAM_CACHE_MAX_SIZE:
            _qalam_doc_cache.popitem(last=False)

    return doc, False

# How many pages to sample from the start of the document for model/
# language detection. Kept small since this cost is paid up front,
# separately from the actual page-range extraction below.
_SAMPLE_PAGES = 2


def open_fitz(path: str):
    if not Path(path).is_file():
        raise FileNotFoundError(path)

    return fitz.open(path)


def sample_text(path: str, pages: int = _SAMPLE_PAGES) -> str:
    """Cheaply read plain text from the first few pages via fitz.

    Used only to decide which backend/language to use, never for the
    actual extracted output, so it stays independent of document size
    (always at most `pages` pages, regardless of total page count).
    """
    doc = open_fitz(path)

    try:
        pages_to_sample = min(pages, len(doc))
        return "".join(doc[i].get_text("text") for i in range(pages_to_sample))
    finally:
        doc.close()


def classify_language(sample: str) -> str:
    # py3langid always returns *some* code from its (restricted) candidate
    # set, even for input with no real letters — so check that up front
    # rather than get a confident-looking wrong answer for e.g. a page of
    # pure numbers/symbols.
    if not any(ch.isalpha() for ch in sample):
        return UNKNOWN_LANGUAGE

    code, _score = py3langid.classify(sample)
    return code


def bidi_direction(sample: str) -> str:
    # Unicode's own bidirectional category, not a per-language table —
    # this gets any RTL script right (Hebrew, Syriac, Urdu's Arabic-based
    # script, etc.) for free, including ones not in LANGUAGE_REGISTRY yet.
    # Kept independent of language detection: direction is binary and
    # doesn't need the mixed-language array treatment detect_languages
    # gives the language itself.
    rtl_count = 0
    ltr_count = 0

    for ch in sample:
        bidi = unicodedata.bidirectional(ch)

        if bidi in ("R", "AL", "AN"):
            rtl_count += 1
        elif bidi == "L":
            ltr_count += 1

    return "rtl" if rtl_count > ltr_count else "ltr"


def detect_model(sample: str) -> str:
    return get_language_profile(classify_language(sample)).extraction_model


def model_for_languages(shares: list[dict]) -> str:
    """Extraction model for one page, from its [{language, percent}] array
    (as /analyze-pdf reports it): the largest real language decides.
    """
    return get_language_profile(primary_language(shares)).extraction_model


# Below this many characters in a clearly different script, it's not
# worth treating the page as genuinely mixed — avoids flagging a page
# that just has a few stray foreign characters (a quoted phrase, a brand
# name) as needing dual-language OCR.
_MIN_SECONDARY_SCRIPT_CHARS = 10


def detect_languages(
    sample: str, min_chars: int = _MIN_SECONDARY_SCRIPT_CHARS
) -> list[dict[str, object]]:
    """Primary language via py3langid, plus a second language only when a
    clearly different script (not just a different language sharing the
    primary's script, e.g. Arabic vs Urdu) is substantially present —
    e.g. a page mixing Arabic and Chinese. Deliberately doesn't try to
    detect more than two; beyond that this is diminishing-returns territory
    for what it's used for (building a combined OCR language string).

    Returns [{"language": code, "percent": float}, ...], percent computed
    from script-matched character counts (not py3langid's classifier
    score, which isn't comparable across the two languages this way).
    """
    primary = classify_language(sample)

    if primary == UNKNOWN_LANGUAGE:
        return [{"language": UNKNOWN_LANGUAGE, "percent": 100.0}]

    primary_ranges = SCRIPT_RANGES.get(primary)

    if primary_ranges is None:
        return [{"language": primary, "percent": 100.0}]

    primary_count = 0
    other_script_counts: dict[str, int] = {}

    for ch in sample:
        if not ch.isalpha():
            continue

        code = ord(ch)

        if any(start <= code <= end for start, end in primary_ranges):
            primary_count += 1
            continue

        for lang, ranges in SCRIPT_RANGES.items():
            if lang == primary or ranges == primary_ranges:
                continue  # same script as primary (e.g. ar/ur) — not a second script

            if any(start <= code <= end for start, end in ranges):
                other_script_counts[lang] = other_script_counts.get(lang, 0) + 1
                break

    if not other_script_counts:
        return [{"language": primary, "percent": 100.0}]

    secondary = max(other_script_counts, key=other_script_counts.get)
    secondary_count = other_script_counts[secondary]

    if secondary_count < min_chars:
        return [{"language": primary, "percent": 100.0}]

    total = primary_count + secondary_count

    if total == 0:
        return [{"language": primary, "percent": 100.0}]

    return [
        {"language": primary, "percent": round(primary_count / total * 100, 1)},
        {"language": secondary, "percent": round(secondary_count / total * 100, 1)},
    ]


def read_declared_page_direction(doc) -> str | None:
    """Read the publisher-declared page-turn direction, if any.

    PDFs may set /ViewerPreferences /Direction (/R2L or /L2R) in the
    document catalog to say which way pages should be turned. Most
    PDFs never set this, so any failure here just means "not declared"
    rather than a real error.
    """
    try:
        catalog_xref = doc.pdf_catalog()
        vp_type, vp_value = doc.xref_get_key(catalog_xref, "ViewerPreferences")

        if vp_type == "xref":
            vp_xref = int(vp_value.split()[0])
            _, direction_value = doc.xref_get_key(vp_xref, "Direction")
        elif vp_type == "dict":
            import re
            match = re.search(r"/Direction\s*/(\w+)", vp_value)
            direction_value = f"/{match.group(1)}" if match else None
        else:
            direction_value = None
    except Exception:
        return None

    if direction_value == "/R2L":
        return "rtl"

    if direction_value == "/L2R":
        return "ltr"

    return None


def _resolve_indexes(page_indexes: list[int] | None, total_pages: int) -> list[int]:
    if page_indexes is None:
        return list(range(total_pages))

    for idx in page_indexes:
        if idx < 0 or idx >= total_pages:
            raise ValueError(f"page index {idx} must be between 0 and {total_pages - 1}")

    return page_indexes


def _extract_with_qalam(
    path: str, page_indexes: list[int] | None, use_cache: bool = False
) -> tuple[list[int], list[str]]:
    t0 = time.perf_counter()
    doc, cache_hit = _get_qalam_document(path, use_cache)
    t1 = time.perf_counter()

    total_pages = len(doc.pages)
    t2 = time.perf_counter()

    indexes = _resolve_indexes(page_indexes, total_pages)
    doc_pages = doc.pages
    selected = [doc_pages[idx] for idx in indexes]
    t3 = time.perf_counter()

    pages = [page.text for page in selected]
    t4 = time.perf_counter()

    logger.info(
        "_extract_with_qalam timing [%s]: cache_hit=%s construct=%.3fs "
        "len_pages=%.3fs select=%.3fs read_text=%.3fs total=%.3fs pages=%d",
        path, cache_hit, t1 - t0, t2 - t1, t3 - t2, t4 - t3, t4 - t0, len(pages),
    )

    return indexes, pages


def _extract_with_fitz(
    path: str, page_indexes: list[int] | None, use_cache: bool = False
) -> tuple[list[int], list[str]]:
    # use_cache is accepted for a uniform extractor signature; opening a
    # PDF with fitz is cheap, so there's nothing worth caching here.
    doc = open_fitz(path)

    try:
        total_pages = len(doc)
        indexes = _resolve_indexes(page_indexes, total_pages)

        pages = [doc[idx].get_text("text") for idx in indexes]
        return indexes, pages
    finally:
        doc.close()


def _extract_with_markitdown(
    path: str, page_indexes: list[int] | None, use_cache: bool = False
) -> tuple[list[int], list[str]]:
    """Microsoft's MarkItDown: the page's text layer as Markdown (headings,
    lists, tables where it can tell). Like fitz, no OCR and no Arabic
    repair. MarkItDown converts whole files, so each page is copied into a
    one-page PDF first."""
    import tempfile

    try:
        from markitdown import MarkItDown
    except ImportError as e:
        raise RuntimeError(
            'MarkItDown is not installed on this server: `pip install "markitdown[pdf]"`.'
        ) from e

    converter = MarkItDown()
    doc = open_fitz(path)

    try:
        indexes = _resolve_indexes(page_indexes, len(doc))
        pages = []
        with tempfile.TemporaryDirectory() as tmp:
            for idx in indexes:
                single = fitz.open()
                try:
                    single.insert_pdf(doc, from_page=idx, to_page=idx)
                    page_file = os.path.join(tmp, f"page-{idx}.pdf")
                    single.save(page_file)
                finally:
                    single.close()
                result = converter.convert(page_file)
                pages.append(getattr(result, "markdown", None) or result.text_content or "")
        return indexes, pages
    finally:
        doc.close()


_EXTRACTORS = {
    "qalam": _extract_with_qalam,
    "fitz": _extract_with_fitz,
    "markitdown": _extract_with_markitdown,
}


def extract_pages(
    path: str,
    page_indexes: list[int] | None = None,
    clean: bool = True,
    model: str = "qalam",
    cache: bool = False,
) -> tuple[list[int], list[str]]:
    extractor = _EXTRACTORS.get(model)

    if extractor is None:
        raise ValueError(f"model must be one of {list(_EXTRACTORS)}")

    t0 = time.perf_counter()
    indexes, pages = extractor(path, page_indexes, cache)
    t1 = time.perf_counter()

    if clean:
        pages = [clean_text(text) for text in pages]

    t2 = time.perf_counter()

    logger.info(
        "extract_pages timing [%s] model=%s: extract=%.3fs clean=%.3fs total=%.3fs pages=%d",
        path, model, t1 - t0, t2 - t1, t2 - t0, len(pages),
    )

    return indexes, pages


def page_count(path: str) -> int:
    doc = open_fitz(path)

    try:
        return len(doc)
    finally:
        doc.close()


def extract_pages_by_model(
    path: str,
    page_indexes: list[int],
    models: list[str],
    clean: bool = True,
    cache: bool = False,
) -> list[str]:
    """Extract page_indexes[i] with models[i]; texts come back in the same
    order as page_indexes (duplicates allowed).

    Pages are grouped by model and each group is extracted in one
    extract_pages call — so qalam's whole-document processing still
    happens at most once per call, however its pages are interleaved
    with fitz ones.
    """
    if len(page_indexes) != len(models):
        raise ValueError("page_indexes and models must be the same length")

    # Validate every index before extracting anything, so a bad index
    # fails fast instead of after a slow qalam pass over another group.
    _resolve_indexes(page_indexes, page_count(path))

    positions_by_model: dict[str, list[int]] = {}

    for position, model in enumerate(models):
        positions_by_model.setdefault(model, []).append(position)

    texts: list[str | None] = [None] * len(page_indexes)

    for model, positions in positions_by_model.items():
        _, group_texts = extract_pages(
            path, [page_indexes[p] for p in positions], clean, model, cache
        )

        for position, text in zip(positions, group_texts):
            texts[position] = text

    return texts
