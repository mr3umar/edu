"""PaddleOCR backend for /analyze-pages (model="paddle").

Uses PaddleOCR's PP-StructureV3 pipeline, which runs, on each page image:
- layout detection: page regions with a label (text, paragraph_title,
  formula, table, image, header, footer, ...) and a reading order;
- OCR: text lines with their boxes.

Formula recognition (LaTeX) is off: this API needs accurate boxes and
text, not math. A region labeled "formula" holds its OCR lines like any
other region.

Parts are the layout regions, in the layout model's reading order, and
each OCR line is placed in the region that contains it. Coordinates are
converted to PDF points, the same units as the Tesseract backend.

PaddleOCR is imported lazily, so the rest of the service runs without it
installed; /analyze-pages with model="paddle" then returns a 503.
"""

import logging
import re
import threading
import time

from app import config
from app.languages import UNKNOWN_LANGUAGE, tesseract_lang_string
from app.pdf import bidi_direction, detect_languages, open_fitz, sample_text

logger = logging.getLogger(__name__)

# PaddleOCR recognition model per script. One model reads one script
# (plus digits), so a request uses the model of its first language. Codes
# with no entry here aren't supported by this backend.
_REC_MODEL_BY_LANGUAGE = {
    "ar": "arabic_PP-OCRv5_mobile_rec",
    "ur": "arabic_PP-OCRv5_mobile_rec",
    "fr": "latin_PP-OCRv5_mobile_rec",
    "es": "latin_PP-OCRv5_mobile_rec",
    "pt": "latin_PP-OCRv5_mobile_rec",
    "ru": "cyrillic_PP-OCRv5_mobile_rec",
    "hi": "devanagari_PP-OCRv5_mobile_rec",
    # None: the pipeline's default model, which reads Chinese and English.
    "en": None,
    "zh": None,
}

SUPPORTED_LANGUAGES = tuple(_REC_MODEL_BY_LANGUAGE)

# A line belongs to the layout region containing its center.
_UNASSIGNED = -1

# Markers: a question's number or letter (often in a coloured circle),
# moved from its own part into the `marker` of the question next to it.
# A marker is one short line looking like a number or letter (see
# _MARKER_TEXT), no more than this many times as wide as it is tall...
_MARKER_MAX_ASPECT = 2.5
# ...on the question's first row, at its start side (right for Arabic),
# at most this many marker heights away. Boxes are padded, so they may
# overlap by up to half the marker's width.
_MARKER_MAX_GAP = 1.5

# Badges: filled coloured circles holding a question's number (white
# digits on red in the textbooks tested). Found in the page image, each
# one starts a question: see _find_badges and _split_at_badges.
_BADGE_SIZE = (0.7, 2.0)      # badge height, x the page's median line height
_BADGE_ASPECT = (0.75, 1.33)  # width / height: about round
_BADGE_FILL = (0.5, 0.9)      # coloured share of its box (digits are holes)
_BADGE_MAX_CORNER_FILL = 0.25 # a circle leaves its box's corners empty
_BADGE_MIN_RIM_FILL = 0.8     # ...and its rim is solid (a coloured digit's isn't)

# What a marker's text looks like: a number or a single letter, optionally
# in brackets or followed by "." or ")" or "-" ("3", "١٢", "8.", "(ب)").
_MARKER_TEXT = re.compile(r"^\(?(?:[0-9\u0660-\u0669]{1,3}|[A-Za-z\u0621-\u064a])[.)\-]?\)?$")
# A line starting with a marker as text, then a space: "2. A: Where",
# "A. Complete ...", "١- ما ناتج". A colon isn't a marker separator, so
# speaker labels ("A: Where") don't match.
_MARKER_PREFIX = re.compile(r"^\s*(\(?(?:[0-9\u0660-\u0669]{1,3}|[A-Za-z\u0621-\u064a])[.)\-])\s+(\S.*)$")
# The gap after a text marker, as a share of the line height.
_PREFIX_MIN_GAP = 0.25
_BADGE_LINE_OVERLAP = 0.5     # a line mostly inside a badge is a misread of it

# Noise: a line much shorter than the page's typical line and read with
# low confidence, e.g. a stray diacritic or speck read as "س" or "E".
_NOISE_MAX_HEIGHT = 0.45      # x the page's median line height
_NOISE_MAX_CONFIDENCE = 70

# Keyed by (recognition model, profile name).
_pipelines: dict[tuple[str | None, str], object] = {}
_pipelines_lock = threading.Lock()

# PaddleOCR pipelines aren't documented as safe for concurrent predict()
# calls, and each call already uses several CPU threads (or the GPU), so
# pages are processed one at a time, across requests too.
_predict_lock = threading.Lock()


class PaddleUnavailable(RuntimeError):
    """PaddleOCR isn't installed, or its models couldn't be loaded. A
    server setup problem, reported as 503."""


def _profile_name(fast: bool) -> str:
    return "fast" if fast else "accurate"


def _get_pipeline(rec_model: str | None, fast: bool = False):
    # Building a pipeline loads several models (seconds, and a one-time
    # download on first use), so one pipeline per recognition model and
    # profile is kept for the life of the process.
    key = (rec_model, _profile_name(fast))

    with _pipelines_lock:
        if key in _pipelines:
            return _pipelines[key]

        try:
            from paddleocr import PPStructureV3
        except ImportError as e:
            raise PaddleUnavailable(
                "PaddleOCR is not installed on this server. Install `paddlepaddle` "
                "(or `paddlepaddle-gpu`) and `paddleocr`. See docs/requirements.md."
            ) from e

        options = {
            # Not needed for parts, and each adds a model and time per page.
            # Formulas: off because LaTeX isn't needed, and on Arabic math
            # (Arabic-Indic digits, stacked fractions) the formula model
            # returned junk in place of the region's OCR text.
            "use_formula_recognition": False,
            "use_table_recognition": False,
            "use_seal_recognition": False,
            "use_chart_recognition": False,
            "use_doc_orientation_classify": False,
            "use_doc_unwarping": False,
            "use_textline_orientation": False,
        }

        # Profile models from app/config.py; None keeps PaddleOCR's default.
        for name, value in config.PADDLE_PROFILES[key[1]].items():
            if value is not None:
                options[name] = value

        if rec_model is not None:
            options["text_recognition_model_name"] = rec_model

        if config.PADDLE_DEVICE is not None:
            options["device"] = config.PADDLE_DEVICE

        if config.PADDLE_CPU_THREADS is not None:
            options["cpu_threads"] = config.PADDLE_CPU_THREADS

        options["text_recognition_batch_size"] = config.PADDLE_REC_BATCH_SIZE

        try:
            pipeline = PPStructureV3(**options)
        except Exception as e:
            if "dependency" in str(e).lower():
                hint = (
                    "PaddleOCR's document-parsing extras are missing: install "
                    '`pip install "paddleocr[doc-parser]"` with the server\'s Python.'
                )
            else:
                hint = (
                    "On first use the models are downloaded; check the server's internet "
                    "access, or download them ahead of time with "
                    "scripts/download_paddle_models.py."
                )
            raise PaddleUnavailable(
                f"Couldn't load PaddleOCR ({rec_model or 'default'} recognition model, "
                f"{key[1]} profile): {e} "
                f"{hint} See docs/requirements.md."
            ) from e

        _pipelines[key] = pipeline
        logger.info("Loaded PaddleOCR PP-StructureV3 (rec model: %s, profile: %s, device: %s)",
                    rec_model or "default", key[1], config.PADDLE_DEVICE or "auto")
        return pipeline


def preload(languages: list[str], fast: bool = False) -> None:
    """Load (and on first use, download) the models for these languages,
    with exactly the settings requests use. For installing ahead of time,
    see scripts/download_paddle_models.py."""
    unknown = [code for code in languages if code not in _REC_MODEL_BY_LANGUAGE]

    if unknown:
        raise ValueError(f"unsupported language(s) {unknown}; supported: {sorted(_REC_MODEL_BY_LANGUAGE)}")

    for rec_model in dict.fromkeys(_REC_MODEL_BY_LANGUAGE[code] for code in languages):
        _get_pipeline(rec_model, fast)


def resolve_language(path: str, languages: list[str] | None) -> str:
    """The one language whose recognition model this request uses."""
    if languages:
        return languages[0]

    detected = [
        d["language"]
        for d in detect_languages(sample_text(path))
        if d["language"] != UNKNOWN_LANGUAGE
    ]

    for code in detected:
        if code in _REC_MODEL_BY_LANGUAGE:
            return code

    return config.PADDLE_DEFAULT_LANGUAGE


# PaddleOCR shrinks larger images to this long side anyway; rendering
# bigger only costs memory (a large page at 300 dpi got the container
# killed).
_MAX_RENDER_SIDE = 4000


def _page_dpi(doc, page_index: int, dpi: int) -> int:
    """The requested dpi, lowered if the page would render beyond
    _MAX_RENDER_SIDE pixels."""
    rect = doc[page_index].rect
    longest = max(rect.width, rect.height)
    return max(72, min(dpi, int(_MAX_RENDER_SIDE * 72 / longest))) if longest else dpi


def _render_page_array(doc, page_index: int, dpi: int):
    import numpy as np

    pixmap = doc[page_index].get_pixmap(dpi=dpi, alpha=False)  # RGB
    image = np.frombuffer(pixmap.samples, dtype=np.uint8).reshape(
        pixmap.height, pixmap.width, pixmap.n
    )
    # PaddleOCR reads arrays in OpenCV's channel order (BGR).
    return image[:, :, ::-1].copy(), pixmap.width, pixmap.height


def _to_points(box, scale: float) -> dict:
    x0, y0, x1, y1 = (float(v) for v in box)
    return {
        "x": round(x0 * scale, 1),
        "y": round(y0 * scale, 1),
        "width": round((x1 - x0) * scale, 1),
        "height": round((y1 - y0) * scale, 1),
    }


def _poly_to_box(poly) -> list[float]:
    xs = [float(p[0]) for p in poly]
    ys = [float(p[1]) for p in poly]
    return [min(xs), min(ys), max(xs), max(ys)]


def _union_box(boxes: list[dict]) -> dict:
    x0 = min(b["x"] for b in boxes)
    y0 = min(b["y"] for b in boxes)
    x1 = max(b["x"] + b["width"] for b in boxes)
    y1 = max(b["y"] + b["height"] for b in boxes)
    return {"x": round(x0, 1), "y": round(y0, 1), "width": round(x1 - x0, 1), "height": round(y1 - y0, 1)}


def _result_dict(result) -> dict:
    data = result.json
    # Printed results are wrapped as {"res": {...}}.
    return data.get("res", data) if isinstance(data, dict) else {}


def _ink_mask(crop):
    """Pixels that are dark, or strongly coloured (e.g. a red badge).
    White or light grey paper and white digits are not ink."""
    import numpy as np

    pixels = crop.astype(np.int16)
    brightest = pixels.max(axis=2)
    darkest = pixels.min(axis=2)
    return (brightest < 150) | ((brightest - darkest > 90) & (darkest < 100))


def _find_badges(image, line_height: float) -> list[list[float]]:
    """Boxes (pixels) of filled coloured circles about a line tall."""
    import cv2
    import numpy as np

    pixels = image.astype(np.int16)
    brightest = pixels.max(axis=2)
    darkest = pixels.min(axis=2)
    coloured = ((brightest - darkest > 90) & (darkest < 100)).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(coloured, connectivity=8)

    badges = []
    for k in range(1, count):
        x, y, w, h, area = (int(v) for v in stats[k])
        if not (_BADGE_SIZE[0] * line_height <= h <= _BADGE_SIZE[1] * line_height):
            continue
        if not (_BADGE_ASPECT[0] <= w / h <= _BADGE_ASPECT[1]):
            continue
        if not (_BADGE_FILL[0] <= area / (w * h) <= _BADGE_FILL[1]):
            continue
        shape = labels[y:y + h, x:x + w] == k
        c = max(1, round(min(w, h) * 0.15))
        corners = np.concatenate([
            shape[:c, :c].ravel(), shape[:c, -c:].ravel(),
            shape[-c:, :c].ravel(), shape[-c:, -c:].ravel(),
        ])
        if corners.mean() > _BADGE_MAX_CORNER_FILL:
            continue
        yy, xx = np.mgrid[0:h, 0:w]
        r = ((xx + 0.5 - w / 2) / (w / 2)) ** 2 + ((yy + 0.5 - h / 2) / (h / 2)) ** 2
        rim = (r >= 0.65) & (r <= 0.9)
        if not rim.any() or shape[rim].mean() < _BADGE_MIN_RIM_FILL:
            continue
        badges.append([float(x), float(y), float(x + w), float(y + h)])

    return badges


def _read_badge(image, badge_box: list[float], tesseract_lang: str) -> str:
    """The light marks inside a filled badge (its digits), read with
    Tesseract as dark text on white. May be empty or wrong."""
    import numpy as np
    import pytesseract
    from PIL import Image

    x0, y0, x1, y1 = (int(v) for v in badge_box)
    crop = image[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # Inside an ellipse at 80% of the badge, so the paper around a round
    # badge doesn't count as a mark.
    inside = ((xx - w / 2) / (0.4 * w)) ** 2 + ((yy - h / 2) / (0.4 * h)) ** 2 <= 1
    marks = inside & ~_ink_mask(crop)

    canvas = np.full((h + 20, w + 20), 255, dtype=np.uint8)
    canvas[10:10 + h, 10:10 + w][marks] = 0
    picture = Image.fromarray(canvas).resize(((w + 20) * 3, (h + 20) * 3), Image.Resampling.NEAREST)

    try:
        # Digits only: these are number badges, and without the limit
        # Tesseract returns letters and quotes for unclear digits.
        return pytesseract.image_to_string(
            picture, lang=tesseract_lang,
            config="--psm 8 -c tessedit_char_whitelist=0123456789\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669",
        ).strip()
    except Exception as e:
        logger.warning("badge OCR failed: %s", e)
        return ""


def _apply_badges(lines: list[dict], badges: list[list[float]], image, tesseract_lang: str) -> list[dict]:
    """Make each badge a line of its own (flagged, read with Tesseract),
    drop OCR lines that are just a misread badge, and trim lines that run
    into one (the text detector sometimes merges a badge into the text
    next to it)."""
    out = []
    # OCR lines that are a reading of a badge, per badge: PaddleOCR often
    # reads the badge's number right, and better than Tesseract does.
    readings: dict[int, list[dict]] = {k: [] for k in range(len(badges))}

    for line in lines:
        x0, y0, x1, y1 = line["box"]
        area = max((x1 - x0) * (y1 - y0), 1.0)
        keep = True

        for k, (bx0, by0, bx1, by1) in enumerate(badges):
            ix = min(x1, bx1) - max(x0, bx0)
            iy = min(y1, by1) - max(y0, by0)
            if ix <= 0 or iy <= 0:
                continue
            if ix * iy / area >= _BADGE_LINE_OVERLAP:
                readings[k].append(line)
                keep = False
                break
            if iy >= (by1 - by0) / 2:
                # Cut the line at the badge, keeping the side with its text.
                if (x0 + x1) / 2 < (bx0 + bx1) / 2:
                    x1 = min(x1, bx0 - 1)
                else:
                    x0 = max(x0, bx1 + 1)

        if keep and x1 > x0:
            out.append({**line, "box": [x0, y0, x1, y1]})

    for k, box in enumerate(badges):
        if readings[k]:
            best = max(readings[k], key=lambda line: line["confidence"])
            content, confidence = best["content"], best["confidence"]
        else:
            content, confidence = _read_badge(image, box, tesseract_lang), None
        out.append({"content": content, "confidence": confidence, "box": box, "_badge": True})

    return out


# A line is coloured (e.g. a blue or red heading) when most of its ink is
# strongly coloured rather than dark.
_COLOURED_MIN_SHARE = 0.5


def _is_coloured(image, box: list[float]) -> bool:
    import numpy as np

    height_px, width_px = image.shape[:2]
    x0, y0 = max(int(box[0]), 0), max(int(box[1]), 0)
    x1, y1 = min(int(round(box[2])), width_px), min(int(round(box[3])), height_px)
    if x1 - x0 < 2 or y1 - y0 < 2:
        return False
    pixels = image[y0:y1, x0:x1].astype(np.int16)
    brightest, darkest = pixels.max(axis=2), pixels.min(axis=2)
    coloured = (brightest - darkest > 90) & (darkest < 100)
    ink = coloured | (brightest < 150)
    return bool(ink.any()) and coloured.sum() / ink.sum() >= _COLOURED_MIN_SHARE


def _split_text_markers(lines: list[dict], image) -> list[dict]:
    """Split a marker written as text at the start of a line ("2. A:
    Where") into a line of its own, boxed from the page image: the first
    run of ink up to the first word gap. Lines where the gap can't be
    found are left as they are."""
    out = []
    height_px, width_px = image.shape[:2]

    for line in lines:
        match = _MARKER_PREFIX.match(line["content"])
        if not match or line.get("_badge"):
            out.append(line)
            continue

        x0, y0, x1, y1 = line["box"]
        c0, r0 = max(int(x0), 0), max(int(y0), 0)
        c1, r1 = min(int(round(x1)), width_px), min(int(round(y1)), height_px)
        h = r1 - r0
        if h < 4 or c1 - c0 < 2 * h:
            out.append(line)
            continue

        cols = _ink_mask(image[r0:r1, c0:c1]).any(axis=0)
        rtl = bidi_direction(line["content"]) == "rtl"
        order = list(range(len(cols) - 1, -1, -1)) if rtl else list(range(len(cols)))

        i = 0
        while i < len(order) and not cols[order[i]]:
            i += 1
        start = i
        while i < len(order):
            if cols[order[i]]:
                i += 1
                continue
            gap_start = i
            while i < len(order) and not cols[order[i]]:
                i += 1
            if i - gap_start >= max(2, _PREFIX_MIN_GAP * h):
                break
        else:
            out.append(line)
            continue

        if i >= len(order):
            out.append(line)
            continue
        marker_cols = sorted(order[start:gap_start])
        text_edge = order[i]
        m0, m1 = c0 + marker_cols[0], c0 + marker_cols[-1] + 1

        out.append({
            "content": match.group(1),
            "confidence": line["confidence"],
            "box": [float(m0), y0, float(m1), y1],
            "_badge": True,
        })
        text_box = [x0, y0, float(c0 + text_edge + 1), y1] if rtl else [float(c0 + text_edge), y0, x1, y1]
        out.append({**line, "content": match.group(2), "box": text_box})

    return out


# Columns inside a region: a vertical gap (any clean one: gutters can be
# much narrower than a line is tall) crossed by no line except lines
# spanning most of the region, with real text lines on every side, so a
# grid of short items (fraction digits) isn't taken for columns.
_COLUMN_MIN_GAP = 0.1         # x the median line height
_COLUMN_SPANNING = 0.6        # a line wider than this share of the region spans it
_COLUMN_MIN_TEXT_LINES = 2    # per column: lines at least...
_COLUMN_TEXT_LINE_ASPECT = 3  # ...this many times as wide as they are tall


def _column_order(lines: list[dict]) -> list[list[dict]] | None:
    """Groups of lines in reading order if the region has columns: for
    each stretch between spanning lines, its columns (right first for
    right-to-left text), then the spanning line. None if no columns."""
    if len(lines) < 4:
        return None
    x0 = min(l["box"][0] for l in lines)
    x1 = max(l["box"][2] for l in lines)
    width = x1 - x0
    heights = sorted(l["box"][3] - l["box"][1] for l in lines)
    min_gap = _COLUMN_MIN_GAP * heights[len(heights) // 2]

    spanning = [l for l in lines if l["box"][2] - l["box"][0] > _COLUMN_SPANNING * width]
    spanning_ids = {id(l) for l in spanning}
    narrow = [l for l in lines if id(l) not in spanning_ids]
    if len(narrow) < 4:
        return None

    # Gaps in the horizontal coverage of the narrow lines.
    intervals = sorted((l["box"][0], l["box"][2]) for l in narrow)
    cuts, reach = [], intervals[0][1]
    for start, end in intervals[1:]:
        if start - reach >= min_gap:
            cuts.append((reach + start) / 2)
        reach = max(reach, end)
    if not cuts:
        return None

    def column(line: dict) -> int:
        center = (line["box"][0] + line["box"][2]) / 2
        return sum(center > cut for cut in cuts)

    for c in range(len(cuts) + 1):
        text_lines = [
            l for l in narrow if column(l) == c
            and l["box"][2] - l["box"][0] >= _COLUMN_TEXT_LINE_ASPECT * (l["box"][3] - l["box"][1])
        ]
        if len(text_lines) < _COLUMN_MIN_TEXT_LINES:
            return None

    rtl = bidi_direction(" ".join(l["content"] for l in lines)) == "rtl"
    spanning.sort(key=lambda l: l["box"][1])
    tops = [l["box"][1] for l in spanning] + [float("inf")]

    groups, previous = [], float("-inf")
    for k, top in enumerate(tops):
        stretch = [l for l in narrow if previous <= (l["box"][1] + l["box"][3]) / 2 < top]
        for c in sorted({column(l) for l in stretch}, reverse=rtl):
            groups.append([l for l in stretch if column(l) == c])
        if k < len(spanning):
            groups.append([spanning[k]])
            previous = top
    return groups


def _build_parts(res: dict, scale: float, image=None, language: str | None = None,
                 markers: bool = False) -> list[dict]:
    ocr = res.get("overall_ocr_res") or {}
    texts = ocr.get("rec_texts") or []
    scores = ocr.get("rec_scores") or []
    boxes = ocr.get("rec_boxes")

    if boxes is None or len(boxes) != len(texts):
        boxes = [_poly_to_box(poly) for poly in (ocr.get("rec_polys") or [])]

    lines = []

    for text, score, box in zip(texts, scores, boxes):
        content = (text or "").strip()

        if content:
            lines.append({
                "content": content,
                "confidence": round(float(score) * 100, 1),  # 0-1 -> 0-100, as with Tesseract
                "box": [float(v) for v in box],
            })

    if lines:
        heights = sorted(line["box"][3] - line["box"][1] for line in lines)
        median = heights[len(heights) // 2]
        lines = [
            line for line in lines
            if line["box"][3] - line["box"][1] >= _NOISE_MAX_HEIGHT * median
            or line["confidence"] >= _NOISE_MAX_CONFIDENCE
        ]

    if image is not None:
        for line in lines:
            if _is_coloured(image, line["box"]):
                line["_coloured"] = True

    if markers and image is not None and lines:
        try:
            heights = sorted(line["box"][3] - line["box"][1] for line in lines)
            badges = _find_badges(image, heights[len(heights) // 2])
            lines = _apply_badges(lines, badges, image, tesseract_lang_string([language] if language else []))
            lines = _split_text_markers(lines, image)
        except Exception:
            # Never fail a page over this: return the lines as they were.
            logger.exception("badge detection failed; parts are built without it")

    blocks = list(res.get("parsing_res_list") or [])
    # Reading order from the layout model; regions without an order (e.g.
    # headers, footers) go after, top to bottom.
    blocks.sort(key=lambda b: (
        b.get("block_order") is None,
        b.get("block_order") if b.get("block_order") is not None else 0,
        float(b["block_bbox"][1]),
    ))

    def block_for(line_box) -> int:
        cx = (line_box[0] + line_box[2]) / 2
        cy = (line_box[1] + line_box[3]) / 2
        best, best_area = _UNASSIGNED, None

        for i, block in enumerate(blocks):
            x0, y0, x1, y1 = (float(v) for v in block["block_bbox"])

            if x0 <= cx <= x1 and y0 <= cy <= y1:
                area = (x1 - x0) * (y1 - y0)
                # Nested regions: the smallest one containing the line wins.
                if best_area is None or area < best_area:
                    best, best_area = i, area

        return best

    lines_by_block: dict[int, list[dict]] = {}

    for line in lines:
        lines_by_block.setdefault(block_for(line["box"]), []).append(line)

    # Most of the page's text outside every layout region (the layout model
    # found no regions, or missed the body text): those lines become one
    # region of their own, placed where it sits on the page, so they're
    # ordered as text (columns included) rather than one line per part.
    outside = lines_by_block.get(_UNASSIGNED, [])
    if len(outside) >= 2 and len(outside) * 2 > len(lines):
        x0 = min(l["box"][0] for l in outside)
        y0 = min(l["box"][1] for l in outside)
        x1 = max(l["box"][2] for l in outside)
        y1 = max(l["box"][3] for l in outside)
        blocks.append({"block_label": "text", "block_bbox": [x0, y0, x1, y1], "block_order": None})
        lines_by_block[len(blocks) - 1] = lines_by_block.pop(_UNASSIGNED)

    def reading_sorted(block_lines: list[dict]) -> list[dict]:
        # A region holding two or more columns (the layout model doesn't
        # always split them): each column in turn, lines spanning the
        # columns (e.g. a title) where they sit.
        columns = _column_order(block_lines)
        if columns is not None:
            return [line for group in columns for line in rows_sorted(group)]
        return rows_sorted(block_lines)

    def rows_sorted(block_lines: list[dict]) -> list[dict]:
        # Rows top to bottom; within a row, right-to-left text starts at
        # the right. Lines whose vertical centers are within half a line
        # height count as one row.
        rows: list[list[dict]] = []

        for line in sorted(block_lines, key=lambda l: (l["box"][1] + l["box"][3]) / 2):
            cy = (line["box"][1] + line["box"][3]) / 2
            height = line["box"][3] - line["box"][1]

            if rows and abs(cy - rows[-1][0]["_cy"]) <= height / 2:
                rows[-1].append({**line, "_cy": cy})
            else:
                rows.append([{**line, "_cy": cy}])

        ordered = []

        for row in rows:
            rtl = bidi_direction(" ".join(l["content"] for l in row)) == "rtl"
            ordered += sorted(row, key=lambda l: l["box"][0], reverse=rtl)

        return ordered

    parts = []
    line_counter = 0

    def add_part(label, block_box, part_lines):
        nonlocal line_counter
        out_lines = []

        for line in part_lines:
            out_lines.append({
                "id": f"l{line_counter}",
                "content": line["content"],
                "confidence": line["confidence"],
                "dir": bidi_direction(line["content"]),
                "coordinates": _to_points(line["box"], scale),
                **({"_badge": True} if line.get("_badge") else {}),
                **({"_coloured": True} if line.get("_coloured") else {}),
            })
            line_counter += 1

        content = "\n".join(l["content"] for l in out_lines)
        # The layout region's box can be slightly tighter than the text lines
        # in it (seen on titles), so a part's box is the union of the region
        # and its lines: it always contains everything the part holds.
        boxes = [l["coordinates"] for l in out_lines]
        if block_box is not None:
            boxes.append(_to_points(block_box, scale))
        coordinates = _union_box(boxes)
        parts.append({
            "id": f"p{len(parts)}",
            "label": label,
            "block_type": BLOCK_TYPES.get(label, "other"),
            "marker": None,
            "content": content,
            "dir": bidi_direction(content),
            "confidence": (
                round(sum(confs) / len(confs), 1)
                if (confs := [l["confidence"] for l in out_lines if l["confidence"] is not None])
                else None
            ),
            "coordinates": coordinates,
            "lines": out_lines,
        })

    def emit_block(i: int) -> None:
        block = blocks[i]
        label = block.get("block_label") or "text"
        block_lines = reading_sorted(lines_by_block.get(i, []))

        if block_lines:
            add_part(label, [float(v) for v in block["block_bbox"]], block_lines)

    # Final order. Regions with a reading order from the layout model keep
    # it. Everything else ("floating": regions without an order, such as
    # headers and footers, and lines outside every region) is placed where
    # it sits on the page: after the last ordered region that starts above
    # it. Appending floating items at the end instead would put e.g. text
    # at the top of the page after a title halfway down.
    ordered = [i for i, block in enumerate(blocks) if block.get("block_order") is not None]
    floating = []  # (kind, value, top, bottom, right)

    for i, block in enumerate(blocks):
        if block.get("block_order") is None:
            x0, y0, x1, y1 = (float(v) for v in block["block_bbox"])
            floating.append(("block", i, y0, y1, x1))

    for line in lines_by_block.get(_UNASSIGNED, []):
        x0, y0, x1, y1 = line["box"]
        floating.append(("line", line, y0, y1, x1))

    def anchor(top: float) -> int:
        # Index in `ordered` of the last ordered region starting above.
        found = -1
        for k, i in enumerate(ordered):
            if float(blocks[i]["block_bbox"][1]) <= top:
                found = k
        return found

    after: dict[int, list] = {}
    for item in floating:
        after.setdefault(anchor(item[2]), []).append(item)

    def emit_floating(items: list) -> None:
        # Rows top to bottom: an item joins the current row when its vertical
        # center is within half a height of the row's first item (the same
        # rule as lines inside a part). Within a row, right first (Arabic).
        rows: list[list] = []

        for item in sorted(items, key=lambda it: (it[2] + it[3]) / 2):
            center = (item[2] + item[3]) / 2

            if rows:
                first = rows[-1][0]
                first_center = (first[2] + first[3]) / 2
                half = max(item[3] - item[2], first[3] - first[2]) / 2

                if abs(center - first_center) <= half:
                    rows[-1].append(item)
                    continue

            rows.append([item])

        for row in rows:
            for kind, value, _, _, _ in sorted(row, key=lambda it: -it[4]):
                if kind == "block":
                    emit_block(value)
                else:
                    # Lines outside every region still come back, so no text is lost.
                    add_part("text", None, [value])

    emit_floating(after.get(-1, []))

    for k, i in enumerate(ordered):
        emit_block(i)
        emit_floating(after.get(k, []))

    if markers:
        _attach_markers(parts, image, scale)
    else:
        _merge_markers(parts)
    return parts


def _center_y(box: dict) -> float:
    return box["y"] + box["height"] / 2


def _same_row(a: dict, b: dict) -> bool:
    return abs(_center_y(a) - _center_y(b)) <= max(a["height"], b["height"]) / 2


def _first_row(lines: list[dict]) -> list[dict]:
    """A part's top row of lines. Tiny lines (less than half the median
    height, e.g. a stray diacritic read as a letter) don't set the row."""
    heights = sorted(line["coordinates"]["height"] for line in lines)
    median = heights[len(heights) // 2]
    anchors = [line for line in lines if line["coordinates"]["height"] >= median / 2] or lines
    top = min(anchors, key=lambda line: line["coordinates"]["y"])
    return [line for line in lines if _same_row(line["coordinates"], top["coordinates"])]


def _is_marker_line(line: dict) -> bool:
    if line.get("_badge"):
        return True
    box = line["coordinates"]
    return (
        _MARKER_TEXT.match(line["content"].strip()) is not None
        and box["height"] > 0
        and box["width"] <= _MARKER_MAX_ASPECT * box["height"]
    )


def _gap(marker: dict, line: dict, rtl: bool) -> float | None:
    """Distance from a marker box to the start of a line box on the same
    row, if the marker sits at that line's start side within reach."""
    if not _same_row(marker, line):
        return None
    if rtl:
        gap = marker["x"] - (line["x"] + line["width"])
    else:
        gap = line["x"] - (marker["x"] + marker["width"])
    if gap < -marker["width"] / 2 or gap > _MARKER_MAX_GAP * marker["height"]:
        return None
    return gap


def _restate(part: dict) -> None:
    """Recompute a part's text fields and box from its lines (the marker
    excluded)."""
    lines = part["lines"]
    part["content"] = "\n".join(line["content"] for line in lines)
    part["dir"] = bidi_direction(part["content"])
    confs = [line["confidence"] for line in lines if line["confidence"] is not None]
    part["confidence"] = round(sum(confs) / len(confs), 1) if confs else None
    part["coordinates"] = _union_box([line["coordinates"] for line in lines])


def _ink_box(image, scale: float, cell: list[float], exclude: list[dict]) -> dict | None:
    """Tight box (points) around the ink inside `cell` ([x0, y0, x1, y1] in
    points), ignoring the boxes in `exclude` (other lines, badges). None if
    the cell holds no ink."""
    height_px, width_px = image.shape[:2]
    x0, y0 = max(int(cell[0] / scale), 0), max(int(cell[1] / scale), 0)
    x1, y1 = min(int(round(cell[2] / scale)), width_px), min(int(round(cell[3] / scale)), height_px)
    if x1 - x0 < 2 or y1 - y0 < 2:
        return None

    ink = _ink_mask(image[y0:y1, x0:x1])
    for box in exclude:
        ex0 = max(int(box["x"] / scale) - x0, 0)
        ey0 = max(int(box["y"] / scale) - y0, 0)
        ex1 = min(int(round((box["x"] + box["width"]) / scale)) - x0, x1 - x0)
        ey1 = min(int(round((box["y"] + box["height"]) / scale)) - y0, y1 - y0)
        if ex1 > ex0 and ey1 > ey0:
            ink[ey0:ey1, ex0:ex1] = False

    rows = ink.any(axis=1).nonzero()[0]
    cols = ink.any(axis=0).nonzero()[0]
    if len(rows) == 0:
        return None
    return _to_points([x0 + cols[0], y0 + rows[0], x0 + cols[-1] + 1, y0 + rows[-1] + 1], scale)


def _split_at_badges(part: dict, image=None, scale: float | None = None) -> list[dict]:
    """Split a part at its badges: each badge starts a question, which gets
    the badge as `marker` and the lines from the badge's row down to the
    next badge row, between the badge and the next badge along the row
    (e.g. a grid of exercises). Lines above the first badge row stay in a
    header part. A part with a lone badge and no text is left for the
    cross-part rule in _attach_markers."""
    badges = [l for l in part["lines"] if l.get("_badge")]
    others = [l for l in part["lines"] if not l.get("_badge")]

    if not badges or not others or part["label"] == "table":
        return [part]

    rtl = part["dir"] == "rtl"
    rows: list[list[dict]] = []
    for badge in sorted(badges, key=lambda l: _center_y(l["coordinates"])):
        if rows and _same_row(rows[-1][0]["coordinates"], badge["coordinates"]):
            rows[-1].append(badge)
        else:
            rows.append([badge])

    def owner(line: dict):
        box = line["coordinates"]
        cy, cx = _center_y(box), box["x"] + box["width"] / 2
        row = None
        for candidate in rows:
            top = min(b["coordinates"]["y"] for b in candidate)
            height = max(b["coordinates"]["height"] for b in candidate)
            # Slightly above the badge still counts: a fraction's numerator.
            if cy >= top - 0.75 * height:
                row = candidate
        if row is None:
            return None
        if rtl:
            ahead = [b for b in row if b["coordinates"]["x"] + b["coordinates"]["width"] >= cx]
            return min(ahead, key=lambda b: b["coordinates"]["x"] + b["coordinates"]["width"], default=None)
        ahead = [b for b in row if b["coordinates"]["x"] <= cx]
        return max(ahead, key=lambda b: b["coordinates"]["x"], default=None)

    header, items = [], {id(b): [] for b in badges}
    for line in others:
        badge = owner(line)
        (items[id(badge)] if badge is not None else header).append(line)

    outer = part["coordinates"]
    ox0, oy0 = outer["x"], outer["y"]
    ox1, oy1 = ox0 + outer["width"], oy0 + outer["height"]

    # A row's content reaches about 3/4 of a badge above and below it (a
    # fraction's numerator and denominator), even past the layout region.
    def row_top(row: list[dict]) -> float:
        top = min(b["coordinates"]["y"] for b in row)
        return top - 0.75 * max(b["coordinates"]["height"] for b in row)

    def row_bottom(row: list[dict]) -> float:
        bottom = max(b["coordinates"]["y"] + b["coordinates"]["height"] for b in row)
        return bottom + 0.75 * max(b["coordinates"]["height"] for b in row)

    pieces, cells = [], []
    if header:
        pieces.append({**part, "marker": None, "lines": header})
        cells.append(None)
    for k, row in enumerate(rows):
        ordered = sorted(row, key=lambda b: b["coordinates"]["x"], reverse=rtl)
        top = row_top(row)
        bottom = row_top(rows[k + 1]) if k + 1 < len(rows) else max(row_bottom(row), oy1)
        for j, badge in enumerate(ordered):
            b = badge["coordinates"]
            after = ordered[j + 1]["coordinates"] if j + 1 < len(ordered) else None
            # The question's cell: from its badge to the next badge along
            # the row (or the region's edge), down to the next badge row.
            if rtl:
                cell = [after["x"] + after["width"] if after else ox0, top, b["x"], bottom]
            else:
                cell = [b["x"] + b["width"], top, after["x"] if after else ox1, bottom]
            if items[id(badge)]:
                pieces.append({**part, "marker": badge, "lines": items[id(badge)]})
                cells.append(cell)
            else:
                # A badge with no text of its own: keep it as a line, so the
                # cross-part rule can still attach it.
                pieces.append({**part, "marker": None, "lines": [badge]})
                cells.append(None)

    for piece, cell in zip(pieces, cells):
        _restate(piece)
        if cell is None or image is None or scale is None:
            continue
        # The box covers everything printed in the cell, not just what the
        # OCR read: e.g. a fraction whose denominator it missed.
        own = {id(l) for l in piece["lines"]}
        exclude = [l["coordinates"] for l in part["lines"] if id(l) not in own]
        try:
            ink = _ink_box(image, scale, cell, exclude)
        except Exception:
            logger.exception("ink box failed; the part keeps its lines' box")
            ink = None
        if ink is not None:
            piece["coordinates"] = _union_box([piece["coordinates"], ink])
    return pieces


def _attach_markers(parts: list[dict], image=None, scale: float | None = None) -> None:
    """Give each question its number (or letter) as `marker`, kept out of
    its `content`, whichever way OCR and layout returned it:

    - the number is the first line inside the question's part;
    - the number is a part of its own, next to the question's part;
    - the number is a coloured badge found in the page image (see
      _find_badges and _split_at_badges).

    The marker's value can be misread; its place is what's consistent.
    Renumbers part and line ids."""
    # 0. A part holding badges is split at them: one part per badge.
    parts[:] = [piece for part in parts for piece in _split_at_badges(part, image, scale)]

    # 1. Inside a part: its first row starts with a marker line, followed
    # by more text on that row.
    for part in parts:
        if part["marker"] is not None or part["label"] == "table" or len(part["lines"]) < 2:
            continue
        rtl = part["dir"] == "rtl"
        row = _first_row(part["lines"])
        # A badge cut off a line anywhere in the first row (a section label
        # like "المثال ٣" can come before it); otherwise a short line at
        # the row's start.
        badges = [l for l in row if l.get("_badge")]
        if badges:
            candidates = badges
        else:
            start = max(row, key=lambda l: l["coordinates"]["x"] + l["coordinates"]["width"]) if rtl \
                else min(row, key=lambda l: l["coordinates"]["x"])
            candidates = [start] if _is_marker_line(start) else []
        for candidate in candidates:
            rest = [l for l in row if l is not candidate]
            if any(_gap(candidate["coordinates"], l["coordinates"], rtl) is not None for l in rest):
                part["marker"] = candidate
                part["lines"] = [l for l in part["lines"] if l is not candidate]
                _restate(part)
                break

    # 2. A part holding just a marker line, at the start of another part's
    # first row.
    moved = set()
    for i, j in _marker_pairs(parts):
        parts[j]["marker"] = parts[i]["lines"][0]
        _restate(parts[j])
        moved.add(i)

    parts[:] = [part for k, part in enumerate(parts) if k not in moved]
    _renumber(parts)


def _marker_pairs(parts: list[dict]) -> list[tuple[int, int]]:
    """(marker part, question part) index pairs: a part holding just a
    marker line (see _is_marker_line) at the start of another part's first
    row (_gap). Closest pairs first, badges before other short lines; each
    part is used at most once."""
    pairs = []
    for i, candidate in enumerate(parts):
        if len(candidate["lines"]) != 1 or not _is_marker_line(candidate["lines"][0]):
            continue
        box = candidate["lines"][0]["coordinates"]
        for j, part in enumerate(parts):
            # A part that is just a cut-off badge is a marker, never a question.
            if j == i or part["marker"] is not None or all(l.get("_badge") for l in part["lines"]):
                continue
            rtl = part["dir"] == "rtl"
            gaps = [g for l in _first_row(part["lines"])
                    if (g := _gap(box, l["coordinates"], rtl)) is not None]
            if gaps:
                pairs.append((not candidate["lines"][0].get("_badge"), min(gaps), i, j))

    used, accepted = set(), []
    for _, _, i, j in sorted(pairs):
        if i in used or j in used:
            continue
        accepted.append((i, j))
        used.update((i, j))
    return accepted


def _merge_markers(parts: list[dict]) -> None:
    """The default (no `markers` mode): a question number the layout put in
    a part of its own goes into the question's part, as its first line, so
    number and question always come back together. Nothing is split and
    `marker` stays null."""
    moved = set()
    for i, j in _marker_pairs(parts):
        parts[j]["lines"] = [parts[i]["lines"][0]] + parts[j]["lines"]
        _restate(parts[j])
        moved.add(i)

    parts[:] = [part for k, part in enumerate(parts) if k not in moved]
    _renumber(parts)


def _renumber(parts: list[dict]) -> None:
    line_counter = 0
    for k, part in enumerate(parts):
        part["id"] = f"p{k}"
        for line in ([part["marker"]] if part["marker"] else []) + part["lines"]:
            line.pop("_badge", None)
            # "_coloured" stays: /analyze-sections reads it; the API drops
            # private keys from /analyze-pages responses.
            line["id"] = f"l{line_counter}"
            line_counter += 1


# block_type: the layout label summarized into a short, model-independent
# type (the same values as docs/reducto-parts.ts's blockType, kebab-case).
# Labels not listed are "other".
BLOCK_TYPES = {
    "doc_title": "title",
    "paragraph_title": "heading",
    "text": "text", "content": "text", "abstract": "text", "algorithm": "text",
    "aside_text": "text", "vertical_text": "text",
    "table": "table",
    "image": "figure", "chart": "figure", "seal": "figure",
    "figure_title": "caption",
    "formula": "formula", "display_formula": "formula", "inline_formula": "formula",
    "formula_number": "formula",
    "footnote": "note", "vision_footnote": "note",
    "reference": "reference", "reference_content": "reference",
    "header": "header", "header_image": "header",
    "footer": "footer", "footer_image": "footer",
    "number": "page-number",
}


# Layout labels that start a section, and those that are page furniture
# (kept out of sections).
_TITLE_LABELS = {"doc_title", "paragraph_title"}
_FURNITURE_LABELS = {"header", "footer", "header_image", "footer_image", "number", "footnote"}


# A line counts as a title when its part is a layout title, or when it's
# short and either mostly coloured (blue/red headings) or at least this
# many times as tall as the page's median line (a larger font): this works when the layout model gives one region for the
# whole page, or none (model "tesseract", or a busy page).
_TITLE_MIN_HEIGHT = 1.3
_TITLE_MIN_CONFIDENCE = 40
_TITLE_MAX_WORDS = 8          # a heading is short; a long coloured line is text
# Three or more letters in a row (any script), ignoring Arabic diacritics.
_REAL_WORD = re.compile(r"(?:[^\W\d_][\u064b-\u0652\u0670]*){3,}")


def group_sections(parts: list[dict]) -> dict:
    """Group a page's lines (in reading order) into sections: each title
    line starts one, and the lines after it belong to it until the next
    title. Consecutive title lines stay in one section (a title and its
    subtitle). Lines before the first title form a section without a
    title (e.g. one continued from the previous page). Headers, footers
    and page numbers go to `furniture`. Within a section, lines from
    different parts are separated by a blank line."""
    furniture = [p["content"] for p in parts if p.get("label") in _FURNITURE_LABELS]
    body = [p for p in parts if p.get("label") not in _FURNITURE_LABELS]

    heights = sorted(l["coordinates"]["height"] for p in body for l in p["lines"])
    median = heights[len(heights) // 2] if heights else 0

    def is_title(part: dict, line: dict) -> bool:
        if part.get("label") in _TITLE_LABELS:
            return True
        # Large text that's really text: an icon or a figure read as large
        # letters ("ا ل ا") has low confidence and no real word.
        confidence = line.get("confidence")
        ratio = line["coordinates"]["height"] / median if median > 0 else 0
        large = ratio >= _TITLE_MIN_HEIGHT
        coloured = line.get("_coloured", False)
        # Coloured headings are read with low confidence (bold, coloured
        # text), so confidence only screens lines flagged by size alone.
        confident = confidence is None or confidence >= _TITLE_MIN_CONFIDENCE
        decision = (
            (coloured or (large and confident))
            and len(line["content"].split()) <= _TITLE_MAX_WORDS
            and _REAL_WORD.search(line["content"]) is not None
        )
        if large or coloured:
            logger.debug(
                "title candidate %r: height=%.2fx coloured=%s confidence=%s words=%d real_word=%s -> %s",
                line["content"][:40], ratio, coloured, confidence, len(line["content"].split()),
                _REAL_WORD.search(line["content"]) is not None, decision,
            )
        return decision

    sections = []  # each: {"titles": [...], "blocks": [[line text, ...] per part]}
    current = None
    for part in body:
        for line in part["lines"]:
            title = is_title(part, line)
            if current is None or (title and current["blocks"]):
                current = {"titles": [], "blocks": []}
                sections.append(current)
            if title:
                current["titles"].append(line["content"])
                continue
            if not current["blocks"] or current["blocks"][-1][0] is not part:
                current["blocks"].append((part, []))
            current["blocks"][-1][1].append(line["content"])

    out = []
    for k, section in enumerate(sections):
        body_text = "\n\n".join("\n".join(lines) for _, lines in section["blocks"])
        title = "\n".join(section["titles"]) or None
        out.append({
            "id": f"s{k}",
            "title": title,
            "content": "\n\n".join(t for t in (title, body_text) if t),
        })
    return {"sections": out, "furniture": furniture}


# ---------------------------------------------------------------------------
# model="hybrid": PaddleOCR layout + line detection, Tesseract reading
# ---------------------------------------------------------------------------
# PaddleOCR finds the layout regions and the text lines (keeping columns
# apart); Tesseract reads each line's image. PaddleOCR's own recognition,
# most of its time per page, isn't run.

_detectors: dict[str, tuple] = {}
_RTL_LANGUAGES = {"ar", "ur"}
_LINE_PADDING_PX = 3


def _get_detectors(fast: bool = False):
    key = _profile_name(fast)

    with _pipelines_lock:
        if key in _detectors:
            return _detectors[key]

        try:
            from paddleocr import LayoutDetection, TextDetection
        except ImportError as e:
            raise PaddleUnavailable(
                "PaddleOCR is not installed on this server. Install `paddlepaddle` "
                "(or `paddlepaddle-gpu`) and `paddleocr`. See docs/requirements.md."
            ) from e

        profile = config.PADDLE_PROFILES[key]
        common = {}
        if config.PADDLE_DEVICE is not None:
            common["device"] = config.PADDLE_DEVICE
        if config.PADDLE_CPU_THREADS is not None:
            common["cpu_threads"] = config.PADDLE_CPU_THREADS

        layout_name = profile.get("layout_detection_model_name") or "PP-DocLayout_plus-L"
        det_name = profile.get("text_detection_model_name") or "PP-OCRv5_server_det"

        try:
            layout = LayoutDetection(model_name=layout_name, **common)
            # Lines are found on the page shrunk to config.HYBRID_DET_MAX_SIDE
            # (boxes come back in full-page pixels); Tesseract then reads
            # each line from the full-resolution page.
            detector = TextDetection(
                model_name=det_name, limit_side_len=config.HYBRID_DET_MAX_SIDE, limit_type="max", **common
            )
        except Exception as e:
            raise PaddleUnavailable(
                f"Couldn't load PaddleOCR detection models ({layout_name}, {det_name}): {e} "
                "See docs/requirements.md."
            ) from e

        _detectors[key] = (layout, detector)
        logger.info("Loaded PaddleOCR detectors for hybrid (%s, %s)", layout_name, det_name)
        return _detectors[key]


def _reading_order(boxes: list[list[float]], rtl: bool) -> list[int]:
    """Indexes of `boxes` ([x0, y0, x1, y1]) in reading order, by recursive
    XY-cut: split at horizontal gaps first (a full-width title above two
    columns), then at vertical gaps (columns: right first for right-to-left
    pages)."""
    def split(idx: list[int], lo: int, hi: int) -> list[list[int]]:
        ordered = sorted(idx, key=lambda i: boxes[i][lo])
        groups = [[ordered[0]]]
        edge = boxes[ordered[0]][hi]
        for i in ordered[1:]:
            if boxes[i][lo] >= edge - 1:
                groups.append([i])
            else:
                groups[-1].append(i)
            edge = max(edge, boxes[i][hi])
        return groups

    def cut(idx: list[int]) -> list[int]:
        if len(idx) <= 1:
            return idx
        rows = split(idx, 1, 3)
        if len(rows) > 1:
            return [i for row in rows for i in cut(row)]
        columns = split(idx, 0, 2)
        if len(columns) > 1:
            if rtl:
                columns.reverse()
            return [i for column in columns for i in cut(column)]
        return sorted(idx, key=lambda i: (boxes[i][1], -boxes[i][2] if rtl else boxes[i][0]))

    return cut(list(range(len(boxes))))


# Tesseract's Arabic model guesses Latin letters for words it can't read
# ("tb Sait"); when only Arabic-script languages were asked for, Latin
# words scored below this are dropped. Real English (a footer) scores high.
_LATIN_NOISE_MAX_CONFIDENCE = 70
_LATIN_WORD = re.compile(r"^[\x21-\x7e]*[A-Za-z][\x21-\x7e]*$")


# Line images are scaled to this height for Tesseract: enough for
# diacritics, and much faster than reading large text at full size.
_TESSERACT_LINE_HEIGHT = 48


def _line_crop(image, box: list[float]):
    """One line's image (PIL, RGB), padded and scaled for Tesseract, or
    None if empty."""
    from PIL import Image

    height_px, width_px = image.shape[:2]
    x0 = max(int(box[0]) - _LINE_PADDING_PX, 0)
    y0 = max(int(box[1]) - _LINE_PADDING_PX, 0)
    x1 = min(int(round(box[2])) + _LINE_PADDING_PX, width_px)
    y1 = min(int(round(box[3])) + _LINE_PADDING_PX, height_px)
    if x1 - x0 < 2 or y1 - y0 < 2:
        return None

    crop = Image.fromarray(image[y0:y1, x0:x1, ::-1])  # BGR -> RGB
    h = y1 - y0
    if h > _TESSERACT_LINE_HEIGHT:
        w = max(1, round((x1 - x0) * _TESSERACT_LINE_HEIGHT / h))
        crop = crop.resize((w, _TESSERACT_LINE_HEIGHT), Image.Resampling.LANCZOS)
    return crop


def _tesseract_lines(image, boxes: list[list[float]], lang: str, arabic_only: bool) -> list[tuple[str, float]]:
    """Read every line's image with Tesseract (one text line each). Lines
    are split across one Tesseract run per CPU, each run given a list of
    line images, so the language model loads once per run, not per line."""
    import os
    import tempfile
    from concurrent.futures import ThreadPoolExecutor

    import pytesseract

    results: list[tuple[str, float]] = [("", 0.0)] * len(boxes)
    crops = [_line_crop(image, box) for box in boxes]
    valid = [k for k, crop in enumerate(crops) if crop is not None]
    if not valid:
        return results

    workers = min(os.cpu_count() or 4, len(valid))
    chunks = [valid[w::workers] for w in range(workers)]

    with tempfile.TemporaryDirectory() as tmp:
        def run(chunk: list[int]) -> None:
            paths = []
            for k in chunk:
                path = os.path.join(tmp, f"{k}.png")
                crops[k].save(path)
                paths.append(path)
            listing = os.path.join(tmp, f"lines_{chunk[0]}.txt")
            with open(listing, "w") as f:
                f.write("\n".join(paths) + "\n")

            data = pytesseract.image_to_data(
                listing, lang=lang, config="--psm 7", output_type=pytesseract.Output.DICT
            )
            words: dict[int, list[tuple[str, float]]] = {}
            for page, word, conf in zip(data["page_num"], data["text"], data["conf"]):
                word, conf = word.strip(), float(conf)
                if not word or conf < 0:
                    continue
                if arabic_only and conf < _LATIN_NOISE_MAX_CONFIDENCE and _LATIN_WORD.match(word):
                    continue
                words.setdefault(int(page), []).append((word, conf))

            for n, k in enumerate(chunk, start=1):
                line = words.get(n, [])
                if line:
                    results[k] = (" ".join(w for w, _ in line), sum(c for _, c in line) / len(line) / 100)

        with ThreadPoolExecutor(max_workers=workers) as pool:
            list(pool.map(run, chunks))

    return results


_on_gpu: bool | None = None


def _paddle_on_gpu() -> bool:
    """Whether PaddleOCR runs on a GPU (config.PADDLE_DEVICE, or auto).
    Imports paddle under the model-loading lock: importing it while the
    background preload imports PaddleOCR fails ("PDX has already been
    initialized")."""
    global _on_gpu
    if config.PADDLE_DEVICE is not None:
        return str(config.PADDLE_DEVICE).startswith("gpu")
    with _pipelines_lock:
        if _on_gpu is None:
            try:
                import paddle

                _on_gpu = bool(paddle.device.is_compiled_with_cuda() and paddle.device.cuda.device_count() > 0)
            except Exception:
                _on_gpu = False
        return _on_gpu


def _hybrid_detect(image, fast: bool, languages: list[str]) -> tuple[list[dict], list[list[float]]]:
    """PaddleOCR layout regions (with a reading order) and line boxes."""
    layout, detector = _get_detectors(fast)

    t0 = time.perf_counter()
    with _predict_lock:
        layout_out = _result_dict(list(layout.predict(image))[0])
        t1 = time.perf_counter()
        det_out = _result_dict(list(detector.predict(image))[0])
    t2 = time.perf_counter()

    regions = [
        {"block_label": b.get("label") or "text", "block_bbox": [float(v) for v in b["coordinate"]]}
        for b in (layout_out.get("boxes") or [])
    ]
    logger.info(
        "hybrid layout: %d regions (%s); detected lines: %d%s",
        len(regions), ", ".join(sorted({r["block_label"] for r in regions})),
        len(det_out.get("dt_polys") or []),
        "" if regions else f"; layout result keys: {sorted(layout_out)}",
    )
    body = [k for k, r in enumerate(regions) if r["block_label"] not in _FURNITURE_LABELS]
    rtl = bool(set(languages) & _RTL_LANGUAGES)
    for order, k in enumerate(_reading_order([regions[k]["block_bbox"] for k in body], rtl)):
        regions[body[k]]["block_order"] = order + 1

    boxes = [_poly_to_box(poly) for poly in (det_out.get("dt_polys") or [])]
    logger.info("hybrid timing: layout=%.2fs detection=%.2fs (%d lines)", t1 - t0, t2 - t1, len(boxes))
    return regions, boxes


def _hybrid_read(image, regions: list[dict], boxes: list[list[float]], languages: list[str]) -> dict:
    """A PP-StructureV3-shaped result (what _build_parts reads): the
    detected regions and lines, each line read by Tesseract."""
    from app.ocr import _ensure_packs_installed

    lang = tesseract_lang_string(languages)
    _ensure_packs_installed(lang)
    t0 = time.perf_counter()
    read = _tesseract_lines(image, boxes, lang, set(languages) <= _RTL_LANGUAGES)
    logger.info("hybrid timing: tesseract=%.2fs (%d lines)", time.perf_counter() - t0, len(boxes))

    return {
        "overall_ocr_res": {
            "rec_texts": [text for text, _ in read],
            "rec_scores": [score for _, score in read],
            "rec_boxes": boxes,
        },
        "parsing_res_list": regions,
    }



def analyze_pages(
    path: str,
    page_indexes: list[int],
    languages: list[str] | None = None,
    dpi: int = 300,
    fast: bool = False,
    markers: bool = False,
    hybrid: bool = False,
) -> list[dict]:
    """model="paddle", or model="hybrid" (hybrid=True): PaddleOCR layout and
    line detection, Tesseract reading each line, in every requested
    language (Tesseract reads several at once)."""
    language = resolve_language(path, languages)
    ocr_languages = list(languages) if hybrid and languages else [language]

    if not hybrid and language not in _REC_MODEL_BY_LANGUAGE:
        raise ValueError(
            f"model 'paddle' doesn't support language {language!r}; "
            f"supported: {sorted(_REC_MODEL_BY_LANGUAGE)}"
        )

    doc = open_fitz(path)

    try:
        total_pages = len(doc)

        # Before loading models (seconds), so a bad index fails fast.
        for page_index in page_indexes:
            if page_index < 0 or page_index >= total_pages:
                raise ValueError(f"page_index must be between 0 and {total_pages - 1}")

        pipeline = None if hybrid else _get_pipeline(_REC_MODEL_BY_LANGUAGE[language], fast)
        pages = []

        def render(page_index: int) -> dict:
            t0 = time.perf_counter()
            page_dpi = _page_dpi(doc, page_index, dpi)
            image, width, height = _render_page_array(doc, page_index, page_dpi)
            return {"page_index": page_index, "dpi": page_dpi, "image": image,
                    "width": width, "height": height, "t0": t0, "t1": time.perf_counter()}

        def finish(ctx: dict, res: dict) -> dict:
            scale = 72.0 / ctx["dpi"]
            t2 = time.perf_counter()
            parts = _build_parts(res, scale, ctx["image"], language, markers)
            t3 = time.perf_counter()
            text = "\n".join(p["content"] for p in parts)
            logger.info(
                "%s analyze_page [%s] page_index=%d dpi=%d image=%dx%d lang=%s profile=%s parts=%d "
                "render=%.3fs ocr=%.3fs build=%.3fs total=%.3fs",
                "hybrid" if hybrid else "paddle", path, ctx["page_index"], ctx["dpi"], ctx["width"],
                ctx["height"], "+".join(ocr_languages), _profile_name(fast), len(parts),
                ctx["t1"] - ctx["t0"], t2 - ctx["t1"], t3 - t2, t3 - ctx["t0"],
            )
            return {
                "page_index": ctx["page_index"],
                "page_width": round(ctx["width"] * scale, 1),
                "page_height": round(ctx["height"] * scale, 1),
                "language": detect_languages(text),
                "ocr_languages": ocr_languages,
                "parts": parts,
            }

        if not hybrid:
            for page_index in page_indexes:
                ctx = render(page_index)
                with _predict_lock:
                    results = list(pipeline.predict(ctx["image"]))
                pages.append(finish(ctx, _result_dict(results[0]) if results else {}))
            return pages

        def read_and_finish(ctx: dict, regions: list[dict], boxes: list[list[float]]) -> dict:
            return finish(ctx, _hybrid_read(ctx["image"], regions, boxes, ocr_languages))

        if not _paddle_on_gpu():
            # On CPU, detection and Tesseract compete for the same cores:
            # overlapping them was slower (measured), so one page at a time.
            for page_index in page_indexes:
                ctx = render(page_index)
                regions, boxes = _hybrid_detect(ctx["image"], fast, ocr_languages)
                pages.append(read_and_finish(ctx, regions, boxes))
            return pages

        # On GPU: PaddleOCR detects the next page while Tesseract reads the
        # current one on the CPU (two pages in memory at most).
        from concurrent.futures import ThreadPoolExecutor

        with ThreadPoolExecutor(max_workers=1) as reader:
            previous = None
            for page_index in page_indexes:
                ctx = render(page_index)
                regions, boxes = _hybrid_detect(ctx["image"], fast, ocr_languages)
                if previous is not None:
                    pages.append(previous.result())
                previous = reader.submit(read_and_finish, ctx, regions, boxes)
            if previous is not None:
                pages.append(previous.result())

        return pages
    finally:
        doc.close()


def preload_in_background() -> None:
    """Load the models for config.PADDLE_PRELOAD_LANGUAGES in a background
    thread at server start, so the first request doesn't pay the
    model-loading time. Failures are only logged: the server must start
    either way, and requests will retry loading."""
    languages = [code.lower() for code in config.PADDLE_PRELOAD_LANGUAGES]

    if not languages:
        return

    def run():
        try:
            if config.PADDLE_PRELOAD_MODEL == "hybrid":
                # Detection models don't depend on the language.
                _get_detectors()
                if config.PADDLE_PRELOAD_FAST:
                    _get_detectors(fast=True)
                logger.info("PaddleOCR detection models preloaded for hybrid")
                return

            preload(languages)

            if config.PADDLE_PRELOAD_FAST:
                preload(languages, fast=True)

            logger.info("PaddleOCR models preloaded for: %s", ", ".join(languages))
        except Exception as e:
            logger.warning("PaddleOCR preload failed (requests will retry loading): %s", e)

    threading.Thread(target=run, name="paddle-preload", daemon=True).start()
