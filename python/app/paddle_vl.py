"""PaddleOCR-VL backend for /analyze-pages (model "paddle" with "vl": true).

PaddleOCR-VL finds layout blocks with a layout model that also predicts
their reading order, then reads each whole block with a small
vision-language model (0.9B). Compared with PP-StructureV3 (model
"paddle"), it reads text in context, so it usually reads better, but it
returns one box per block, not per line, is slower, and can occasionally
skip or repeat text.

Parts are its blocks, in its reading order. Each part has a single line
holding the whole block (same text and box): there are no line boxes.
Tables come back as rows of "cell | cell", formulas as plain text
(\\frac{a}{b} -> a/b), no LaTeX.

Runs in a helper process (see _predict), behind the same GPU lock as
model "paddle", so the two never run at once.
"""

import html
import logging
import re
import threading
import time

from app import config
from app.paddle_layout import (
    PaddleUnavailable, _predict_lock, _render_page_array, _result_dict, _to_points,
)
from app.pdf import bidi_direction, detect_languages, open_fitz

logger = logging.getLogger(__name__)

# PaddleOCR-VL runs in one long-lived helper process, on that process's
# main thread. Paddle keeps its device and its dynamic-graph mode per
# thread, and only the main thread has them set: in the API's worker
# threads PaddleOCR-VL fails ("Place(undefined)", "int(Tensor) is not
# supported in static graph mode"). The process starts on the first
# request; its first page also loads the models.
_executor = None
_executor_lock = threading.Lock()
_worker_pipeline = None  # in the helper process only


def _worker_predict(images: list, device, server_url) -> list[dict]:
    """Runs in the helper process: load PaddleOCR-VL once, read the pages."""
    global _worker_pipeline
    if _worker_pipeline is None:
        try:
            from paddleocr import PaddleOCRVL
        except ImportError as e:
            raise PaddleUnavailable(
                "This server's PaddleOCR has no PaddleOCR-VL: install "
                '`pip install -U "paddleocr[doc-parser]"` (3.3 or newer). See docs/requirements.md.'
            ) from e
        try:
            options = {"device": device} if device else {}
            if server_url:
                options.update(vl_rec_backend="vllm-server", vl_rec_server_url=server_url,
                               vl_rec_max_concurrency=config.PADDLE_VL_MAX_CONCURRENCY)
            _worker_pipeline = PaddleOCRVL(**options)
        except Exception as e:
            raise PaddleUnavailable(
                f"Couldn't load PaddleOCR-VL: {e} (On first use its models, about 2 GB, are "
                "downloaded: a network error there needs the server's internet access.)"
            ) from e
    options = {k: v for k, v in (("repetition_penalty", config.PADDLE_VL_REPETITION_PENALTY),
                                  ("max_new_tokens", config.PADDLE_VL_MAX_NEW_TOKENS)) if v is not None}
    options["use_queues"] = config.PADDLE_VL_USE_QUEUES
    # Read every block. By default PaddleOCR-VL skips page numbers,
    # headers, footers, footnotes and side text (empty content, so they
    # were dropped): the running footer and page number are needed.
    options["markdown_ignore_labels"] = []
    if config.PADDLE_VL_LAYOUT_THRESHOLD is not None:
        options["layout_threshold"] = config.PADDLE_VL_LAYOUT_THRESHOLD
    return [_result_dict(r) for r in _worker_pipeline.predict(images, **options)]


def _predict(images: list) -> list[dict]:
    global _executor
    import multiprocessing
    from concurrent.futures import ProcessPoolExecutor
    from concurrent.futures.process import BrokenProcessPool

    with _executor_lock:
        if _executor is None:
            _executor = ProcessPoolExecutor(max_workers=1, mp_context=multiprocessing.get_context("spawn"))
        executor = _executor
    try:
        return executor.submit(_worker_predict, images, config.PADDLE_DEVICE,
                               config.PADDLE_VL_SERVER_URL).result()
    except BrokenProcessPool as e:
        # The helper process died (e.g. out of memory): start a new one next time.
        with _executor_lock:
            if _executor is executor:
                _executor = None
        raise PaddleUnavailable(f"PaddleOCR-VL's process stopped unexpectedly ({e}); "
                                "it restarts on the next request.") from e


def _table_text(content: str) -> str:
    """An HTML table as rows of "cell | cell"."""
    rows = []
    for row in re.findall(r"<tr.*?>(.*?)</tr>", content, flags=re.S | re.I):
        cells = re.findall(r"<t[dh].*?>(.*?)</t[dh]>", row, flags=re.S | re.I)
        rows.append(" | ".join(_plain_math(html.unescape(re.sub(r"<.*?>", "", c))).strip() for c in cells))
    return "\n".join(rows) if rows else re.sub(r"<.*?>", " ", content).strip()


def _plain_math(content: str) -> str:
    """LaTeX to plain text: \\frac{a}{b} -> a/b, environments and markup removed."""
    if "\\" not in content and "$" not in content:
        return content
    content = re.sub(r"\\(begin|end)\{[^{}]*\}|\balign\*?", " ", content)
    content = content.replace("&", " ").replace("\\\\", " ").replace("$", "")
    content = re.sub(r"\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}", r"\1/\2", content)
    content = re.sub(r"\\sqrt\{([^{}]*)\}", r"√\1", content)
    content = re.sub(r"\\(times|cdot)\b", "×", content)
    content = re.sub(r"\\[a-zA-Z]+", "", content).replace("{", "").replace("}", "")
    return re.sub(r"[ \t]+", " ", content).strip()


def _block_text(label: str, content: str) -> str:
    if label == "table":
        return _table_text(content)
    text = _plain_math(content)
    # Lines inside a block: kept, each cleaned.
    return "\n".join(" ".join(line.split()) for line in text.split("\n") if line.strip())


def _parts(res: dict, scale: float) -> list[dict]:
    parts = []
    for block in res.get("parsing_res_list") or []:
        label = block.get("block_label") or block.get("label") or "text"
        text = _block_text(label, block.get("block_content") or block.get("content") or "")
        bbox = block.get("block_bbox") or block.get("bbox")
        if not text or not bbox:
            continue
        box = _to_points(bbox, scale)
        k = len(parts)
        parts.append({
            "id": f"p{k}",
            "label": label,
            "marker": None,
            "content": text,
            "dir": bidi_direction(text),
            # PaddleOCR-VL gives no per-block confidence.
            "confidence": None,
            "coordinates": box,
            "lines": [{"id": f"l{k}", "content": text, "confidence": None,
                       "dir": bidi_direction(text), "coordinates": dict(box)}],
        })
    return parts


def analyze_pages(path: str, page_indexes: list[int], dpi: int = 300) -> list[dict]:
    doc = open_fitz(path)
    try:
        total = len(doc)
        for page_index in page_indexes:
            if page_index < 0 or page_index >= total:
                raise ValueError(f"page_index must be between 0 and {total - 1}")

        pages = []
        step = config.PADDLE_VL_PAGES_PER_CALL
        for k in range(0, len(page_indexes), step):
            t0 = time.perf_counter()
            batch = []
            for page_index in page_indexes[k:k + step]:
                rect = doc[page_index].rect
                longest = max(rect.width, rect.height)
                # Large pages render at a lower dpi: the model's memory and
                # time grow with the image, and more pixels don't help it read.
                page_dpi = max(72, min(dpi, int(config.PADDLE_VL_MAX_SIDE * 72 / longest))) if longest else dpi
                image, width, height = _render_page_array(doc, page_index, page_dpi)
                batch.append((page_index, page_dpi, image, width, height))
            with _predict_lock:
                results = _predict([b[2] for b in batch])
            seconds = time.perf_counter() - t0
            for (page_index, page_dpi, _, width, height), res in zip(batch, results):
                scale = 72.0 / page_dpi
                parts = _parts(res, scale)
                text = "\n".join(p["content"] for p in parts)
                pages.append({
                    "page_index": page_index,
                    "page_width": round(width * scale, 1),
                    "page_height": round(height * scale, 1),
                    "language": detect_languages(text),
                    # PaddleOCR-VL reads every supported language with one model.
                    "ocr_languages": [],
                    "parts": parts,
                })
            logger.info("paddle-vl analyze_pages [%s] pages=%s engine=%s total=%.3fs per_page=%.3fs",
                        path, [b[0] for b in batch], "vllm-server" if config.PADDLE_VL_SERVER_URL else "built-in",
                        seconds, seconds / len(batch))
        return pages
    finally:
        doc.close()
