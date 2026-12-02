import logging
import os
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import pymupdf as fitz  # the `fitz` import name is deprecated as of PyMuPDF 1.24+
import pytesseract

from app.languages import LANGUAGE_REGISTRY, UNKNOWN_LANGUAGE, tesseract_lang_string
from app.pdf import bidi_direction, detect_languages, open_fitz, sample_text
from app.text_cleaning import clean_text

logger = logging.getLogger(__name__)

DEFAULT_DPI = 300

# Below this many characters, a first-pass OCR result is too thin to trust
# a language check against — e.g. a near-blank page. Keep the first pass
# rather than "correct" based on noise.
_MIN_CHARS_FOR_LANG_CHECK = 10

# Starting language when auto mode has nothing to go on.
_FALLBACK_LANGUAGE = "en"

# Pages are OCR'd in parallel (one Tesseract process per page in flight),
# so each Tesseract must stay on one CPU thread — its own OpenMP
# multithreading would otherwise oversubscribe the cores and make
# parallel runs slower, not faster (Tesseract's own docs recommend this
# for parallel use). setdefault: an explicit value in the server's
# environment still wins. pytesseract's subprocesses inherit os.environ.
os.environ.setdefault("OMP_THREAD_LIMIT", "1")

# In auto mode, at most this many leading pages run one at a time to
# establish the languages every parallel chunk then starts from (see
# ocr_pages). Normally just one: only near-blank pages (covers, separators)
# make it look further.
_MAX_LEADING_PAGES = 3

# MuPDF isn't safe to use from several threads at once, so page rendering
# is serialized. It's a small fraction of the time per page next to OCR.
_render_lock = threading.Lock()


def _sample_languages(path: str) -> list[str]:
    """Starting guess for auto mode, as 2-letter codes.

    detect_languages can return a second language when a clearly
    different script is substantially present (e.g. Arabic + Chinese) —
    Tesseract recognizes both in one pass via a "+"-joined pack string.
    The sample is the document's text layer, which a fully scanned
    document doesn't have — then this falls back to English (Tesseract's
    own default), and carry-forward in ocr_pages corrects it from the
    first page's own output onward.
    """
    detected = [
        d["language"]
        for d in detect_languages(sample_text(path))
        if d["language"] != UNKNOWN_LANGUAGE
    ]
    return detected or [_FALLBACK_LANGUAGE]


def _validate_page_index(page_index: int, total_pages: int) -> None:
    if page_index < 0 or page_index >= total_pages:
        raise ValueError(f"page_index must be between 0 and {total_pages - 1}")


def _render_page(doc, page_index: int, dpi: int) -> tuple[str, int, int]:
    """Render a page to a temporary image file for Tesseract and return
    (file path, width px, height px). The caller deletes the file.

    Tesseract runs as a separate program and reads images from disk, so a
    file is needed either way. Writing the rendered pixels as an
    uncompressed PGM skips what passing a PIL image to pytesseract does
    on every call: copy the pixels into PIL, compress them to a PNG file,
    and have Tesseract decompress it again. Same pixels, less work, and
    the one file is reused if the page is retried.

    Grayscale: Tesseract converts to gray internally anyway, so this
    loses nothing it uses, and the image is a third of the RGB size.
    """
    fd, image_path = tempfile.mkstemp(prefix="ocr-page-", suffix=".pgm")

    try:
        with _render_lock:
            pixmap = doc[page_index].get_pixmap(dpi=dpi, colorspace=fitz.csGRAY, alpha=False)
            width, height = pixmap.width, pixmap.height
            samples = pixmap.samples

        with os.fdopen(fd, "wb") as f:
            # PGM ("P5"): a short text header, then one byte per pixel,
            # row by row, which is exactly the layout of a 1-channel pixmap.
            f.write(b"P5\n%d %d\n255\n" % (width, height))
            f.write(samples)
    except BaseException:
        os.remove(image_path)
        raise

    if len(samples) != width * height:
        # Not expected for a gray pixmap without alpha; never hand
        # Tesseract a malformed file.
        os.remove(image_path)
        raise RuntimeError(f"Unexpected pixmap layout rendering page {page_index}.")

    return image_path, width, height


_TESSERACT_MISSING_MESSAGE = (
    "Tesseract is not installed on this server (or not on PATH). "
    "Install the `tesseract-ocr` package plus a language pack for each "
    "language you OCR (e.g. `tesseract-ocr-ara` for Arabic). "
    "See docs/requirements.md."
)

# Tesseract pack name -> our 2-letter code, for error messages only.
_CODE_BY_PACK = {profile.tesseract_lang: code for code, profile in LANGUAGE_REGISTRY.items()}

# Packs reported by `tesseract --list-langs`. Read lazily, and re-read
# whenever a needed pack seems missing, so a pack installed while the
# server is running is picked up without a restart.
_installed_packs: set[str] | None = None


def _ensure_packs_installed(lang: str) -> None:
    """Fail with a clear message if any pack in a "+"-joined Tesseract
    language string isn't installed. Without this, Tesseract's own
    failure surfaces as an unexplained 500."""
    global _installed_packs

    needed = lang.split("+")

    if _installed_packs is None or not set(needed) <= _installed_packs:
        try:
            _installed_packs = set(pytesseract.get_languages(config=""))
        except pytesseract.TesseractNotFoundError as e:
            raise RuntimeError(_TESSERACT_MISSING_MESSAGE) from e

    missing = [pack for pack in needed if pack not in _installed_packs]

    if missing:
        described = ", ".join(
            f"{pack} (for '{_CODE_BY_PACK.get(pack, pack)}')" for pack in missing
        )
        packages = ", ".join(
            f"`tesseract-ocr-{pack.replace('_', '-')}`" for pack in missing
        )
        raise RuntimeError(
            f"Tesseract language pack not installed on this server: {described}. "
            f"Install {packages} (Debian/Ubuntu package names). "
            "See docs/requirements.md."
        )


def _run_tesseract(image: str, lang: str) -> str:
    _ensure_packs_installed(lang)

    try:
        return pytesseract.image_to_string(image, lang=lang)
    except pytesseract.TesseractNotFoundError as e:
        raise RuntimeError(_TESSERACT_MISSING_MESSAGE) from e


def _run_tesseract_lines(image: str, lang: str, dpi: int) -> tuple[str, list[dict]]:
    """Like _run_tesseract, but also returns the page's lines with boxes,
    from the same single Tesseract run (image_to_data), so asking for
    lines doesn't double OCR time.

    Lines come back in Tesseract's reading order. Each has `content`,
    `block` and `paragraph` (Tesseract's own layout grouping, numbered
    from 1 per page), `confidence` (mean word confidence, 0-100) and
    `coordinates` in PDF points (1/72 inch, top-left origin), independent
    of the render DPI.
    The page text is rebuilt from the same lines: one per row, with a
    blank row between paragraphs, close to image_to_string's layout.
    """
    _ensure_packs_installed(lang)

    try:
        data = pytesseract.image_to_data(image, lang=lang, output_type=pytesseract.Output.DICT)
    except pytesseract.TesseractNotFoundError as e:
        raise RuntimeError(_TESSERACT_MISSING_MESSAGE) from e

    scale = 72.0 / dpi
    lines: dict[tuple[int, int, int], dict] = {}

    for i, word in enumerate(data["text"]):
        if data["level"][i] != 5 or not word.strip():
            continue

        key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
        left, top = data["left"][i], data["top"][i]
        right, bottom = left + data["width"][i], top + data["height"][i]
        line = lines.setdefault(key, {"words": [], "confs": [], "box": [left, top, right, bottom]})

        line["words"].append(word.strip())
        line["confs"].append(float(data["conf"][i]))
        box = line["box"]
        box[0], box[1] = min(box[0], left), min(box[1], top)
        box[2], box[3] = max(box[2], right), max(box[3], bottom)

    result = []
    text_rows = []
    previous_paragraph = None

    for (block, paragraph, _), line in lines.items():
        content = " ".join(line["words"])
        x0, y0, x1, y1 = line["box"]

        if previous_paragraph is not None and (block, paragraph) != previous_paragraph:
            text_rows.append("")
        previous_paragraph = (block, paragraph)
        text_rows.append(content)

        result.append({
            "content": content,
            "block": block,
            "paragraph": paragraph,
            "confidence": round(sum(line["confs"]) / len(line["confs"]), 1),
            "coordinates": {
                "x": round(x0 * scale, 1),
                "y": round(y0 * scale, 1),
                "width": round((x1 - x0) * scale, 1),
                "height": round((y1 - y0) * scale, 1),
            },
        })

    return "\n".join(text_rows), result


def _ocr_one_page(
    doc, path: str, page_index: int, languages: list[str], dpi: int, auto: bool, clean: bool,
    include_lines: bool = False,
) -> dict:
    t0 = time.perf_counter()
    image_path, image_width, image_height = _render_page(doc, page_index, dpi)
    t1 = time.perf_counter()

    try:
        return _ocr_rendered_page(
            image_path, image_width, image_height, t0, t1,
            path, page_index, languages, dpi, auto, clean, include_lines,
        )
    finally:
        os.remove(image_path)


def _ocr_rendered_page(
    image_path: str, image_width: int, image_height: int, t0: float, t1: float,
    path: str, page_index: int, languages: list[str], dpi: int, auto: bool, clean: bool,
    include_lines: bool,
) -> dict:
    def run(langs: list[str]) -> tuple[str, list[dict] | None]:
        if include_lines:
            return _run_tesseract_lines(image_path, tesseract_lang_string(langs), dpi)
        return _run_tesseract(image_path, tesseract_lang_string(langs)), None

    initial_languages = languages
    text, lines = run(languages)

    retried = False

    # Only second-guess the starting guess when the caller asked for auto
    # in the first place — an explicit language list is always respected.
    if auto and len(text.strip()) >= _MIN_CHARS_FOR_LANG_CHECK:
        # Everything the output shows — the primary language plus, if a
        # clearly different script is substantially present, a second one.
        detected = [
            d["language"]
            for d in detect_languages(text)
            if d["language"] != UNKNOWN_LANGUAGE
        ]

        # Retry only if the output shows a language not already used.
        # The retry runs with everything detected (not just the primary),
        # so a mixed page keeps both scripts instead of collapsing to one.
        # A language already in use but absent from this page's output is
        # simply not re-run — the page's result stays as it is, and
        # carry-forward still passes on what was actually used.
        if any(code not in languages for code in detected):
            retried = True
            languages = detected
            text, lines = run(languages)

    if clean:
        # Strips, among other things, the invisible bidi control marks
        # (LRM/RLM) Tesseract emits to preserve left-to-right/right-to-left
        # ordering — meaningful for rendering, just noise in plain text.
        text = clean_text(text)

        if lines is not None:
            for line in lines:
                line["content"] = clean_text(line["content"])
            lines = [line for line in lines if line["content"].strip()]

    if lines is not None:
        # Ids and direction once the final set of lines is known.
        lines = [
            {"id": f"l{i}", **line, "dir": bidi_direction(line["content"])}
            for i, line in enumerate(lines)
        ]

    t3 = time.perf_counter()
    text_chars = len(text.strip())

    # Computed from the actual final text, not the languages Tesseract was
    # run with — reports what the output appears to actually contain.
    # Same shape and codes as /analyze-pdf and /extract-pdf (an empty page
    # is [{"unknown", 100}] there too, not []).
    language_breakdown = detect_languages(text)

    logger.info(
        "ocr_one_page timing [%s] page_index=%d dpi=%d initial_lang=%s "
        "final_lang=%s retried=%s: render=%.3fs ocr=%.3fs total=%.3fs chars=%d",
        path, page_index, dpi, initial_languages, languages, retried,
        t1 - t0, t3 - t1, t3 - t0, text_chars,
    )
    # DEBUG, not INFO: this dumps the full extracted text on every call,
    # which is both verbose and a potential sensitive-content concern if
    # OCR'd material is ever private — opt-in only (set the "app" logger
    # to DEBUG explicitly), not part of default-visible operational logs.
    logger.debug(
        "ocr_one_page TEXT [%s] page_index=%d:\n%s",
        path, page_index, text,
    )

    result = {
        "page_index": page_index,
        "dpi": dpi,
        "language": language_breakdown,
        # The 2-letter codes Tesseract was actually run with for the final
        # text (after any retry) — what the next page starts from in auto.
        "ocr_languages": languages,
        "retried": retried,
        "text": text,
        "text_chars": text_chars,
    }

    if include_lines:
        # Page size in the same units as the line coordinates (PDF points).
        result["page_width"] = round(image_width * 72.0 / dpi, 1)
        result["page_height"] = round(image_height * 72.0 / dpi, 1)
        result["lines"] = lines

    return result


def _union_box(boxes: list[dict]) -> dict:
    x0 = min(b["x"] for b in boxes)
    y0 = min(b["y"] for b in boxes)
    x1 = max(b["x"] + b["width"] for b in boxes)
    y1 = max(b["y"] + b["height"] for b in boxes)
    return {"x": round(x0, 1), "y": round(y0, 1), "width": round(x1 - x0, 1), "height": round(y1 - y0, 1)}


def group_lines_into_parts(lines: list[dict]) -> list[dict]:
    """Group OCR lines into parts, one per Tesseract paragraph.

    Lines arrive in reading order, and Tesseract reports each paragraph's
    lines together, so consecutive lines sharing (block, paragraph) form
    one part. This is layout only (lines laid out together, separated
    from others by spacing); it says nothing about meaning, such as
    whether a part is a question.
    """
    parts: list[dict] = []

    for line in lines:
        key = (line["block"], line["paragraph"])

        if not parts or parts[-1]["_key"] != key:
            parts.append({"_key": key, "lines": []})

        parts[-1]["lines"].append({
            "id": line["id"],
            "content": line["content"],
            "confidence": line["confidence"],
            "dir": line["dir"],
            "coordinates": line["coordinates"],
        })

    result = []

    for i, part in enumerate(parts):
        part_lines = part["lines"]
        content = "\n".join(line["content"] for line in part_lines)
        result.append({
            "id": f"p{i}",
            "block": part["_key"][0],
            "paragraph": part["_key"][1],
            "content": content,
            "dir": bidi_direction(content),
            "confidence": round(sum(line["confidence"] for line in part_lines) / len(part_lines), 1),
            "coordinates": _union_box([line["coordinates"] for line in part_lines]),
            "lines": part_lines,
        })

    return result


def _ocr_sequence(
    doc, path: str, page_indexes: list[int], start_languages: list[str],
    dpi: int, auto: bool, clean: bool, include_lines: bool = False,
) -> tuple[list[dict], list[str]]:
    """OCR pages one after another, in order. In auto mode each page
    starts from the languages the previous page ended up OCR'd with:
    neighbouring pages almost always share a language, so a wrong guess
    costs one retry, not one per page. A page in a different language
    still corrects itself via its own retry check, and the pages after it
    follow it. Only output long enough to be trusted by that check moves
    the guess, so a near-blank page never resets it.

    Returns the results and the languages the next page would start from.
    """
    current = start_languages
    results = []

    for page_index in page_indexes:
        result = _ocr_one_page(doc, path, page_index, current, dpi, auto, clean, include_lines)
        results.append(result)

        if auto and result["text_chars"] >= _MIN_CHARS_FOR_LANG_CHECK:
            current = result["ocr_languages"]

    return results, current


def _split_contiguous(items: list[int], parts: int) -> list[list[int]]:
    """Split into `parts` contiguous, near-equal chunks, keeping order —
    contiguous so each chunk's pages are neighbours, which is what makes
    carrying languages forward within a chunk work."""
    size, extra = divmod(len(items), parts)
    chunks, start = [], 0

    for i in range(parts):
        end = start + size + (1 if i < extra else 0)
        chunks.append(items[start:end])
        start = end

    return [chunk for chunk in chunks if chunk]


def ocr_pages(
    path: str,
    page_indexes: list[int],
    languages: list[str] | None = None,
    dpi: int = DEFAULT_DPI,
    clean: bool = True,
    max_workers: int | None = None,
    include_lines: bool = False,
) -> list[dict]:
    t_start = time.perf_counter()
    doc = open_fitz(path)

    try:
        total_pages = len(doc)

        # Validate every index up front so a bad one fails fast, rather
        # than erroring midway after already OCR-ing earlier pages.
        for page_index in page_indexes:
            _validate_page_index(page_index, total_pages)

        auto = languages is None
        current = _sample_languages(path) if auto else languages

        # Fail before any rendering or OCR if Tesseract or a starting
        # pack is missing. Languages that only come up later (a retry)
        # are checked again right before they're used.
        _ensure_packs_installed(tesseract_lang_string(current))

        results: list[dict] = []
        remaining = list(page_indexes)

        if auto:
            # Run the first page(s) alone until one gives trustworthy text.
            # Its languages become the start for every parallel chunk, so
            # e.g. a fully scanned Arabic book (sample says nothing ->
            # English guess) pays one retry here instead of one per chunk.
            while remaining and len(results) < _MAX_LEADING_PAGES:
                page_results, current = _ocr_sequence(
                    doc, path, remaining[:1], current, dpi, auto, clean, include_lines
                )
                results += page_results
                remaining = remaining[1:]

                if page_results[0]["text_chars"] >= _MIN_CHARS_FOR_LANG_CHECK:
                    break

        workers = min(max_workers or os.cpu_count() or 1, len(remaining)) if remaining else 0

        if workers <= 1:
            if remaining:
                results += _ocr_sequence(
                    doc, path, remaining, current, dpi, auto, clean, include_lines
                )[0]
        else:
            # Each worker takes one contiguous chunk and works through it in
            # order (carrying languages forward within it), all chunks
            # starting from the same languages. Results are joined back in
            # request order.
            chunks = _split_contiguous(remaining, workers)
            executor = ThreadPoolExecutor(max_workers=len(chunks))

            try:
                futures = [
                    executor.submit(
                        _ocr_sequence, doc, path, chunk, current, dpi, auto, clean, include_lines
                    )
                    for chunk in chunks
                ]

                for future in futures:
                    results += future.result()[0]
            except BaseException:
                # e.g. Tesseract missing: don't start chunks still queued.
                executor.shutdown(wait=True, cancel_futures=True)
                raise
            else:
                executor.shutdown(wait=True)

        logger.info(
            "ocr_pages timing [%s]: pages=%d workers=%d total=%.3fs",
            path, len(page_indexes), max(workers, 1), time.perf_counter() - t_start,
        )

        return results
    finally:
        doc.close()
