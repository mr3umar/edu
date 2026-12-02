import asyncio
import logging
from contextlib import asynccontextmanager

import json
import os
import time
import urllib.error
import urllib.request

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import Response, StreamingResponse

from app.inference import MODEL_RUNNERS, execute_models
from app.languages import summarize_languages
from app.config import EMBED_SERVER_URL, TASHKEEL3_ENABLED, TTS_SAVE_DIR, TTS_SERVER_URL, USAGE_LOG
from app.models import catt, ichkil, mishkal, rawi, tashkeel3
from app.ocr import group_lines_into_parts, ocr_pages
from app import page_numbers, paddle_layout, paddle_vl, reading_order
from app.pdf import (
    bidi_direction,
    detect_languages,
    detect_model,
    extract_pages,
    extract_pages_by_model,
    model_for_languages,
    sample_text,
)
from app.pdf_analysis import analyze_pdf
from app.pdf_fingerprint import fingerprint_pdf
from app.schemas import (
    AnalyzePagesRequest,
    AnalyzeSectionsRequest,
    DiacritizeRequest,
    EmbedRequest,
    OcrPagesRequest,
    PdfAnalysisRequest,
    PdfCheckRequest,
    PdfExtractRequest,
    PdfFingerprintRequest,
    TtsRequest,
)
from app.text_cleaning import inspect_text

logger = logging.getLogger(__name__)

# All of this app's loggers are named "app.*" (app.pdf, app.ocr, etc.),
# children of the "app" logger below — configuring just that one, rather
# than the root logger, keeps this independent of however uvicorn or
# anything else sets up its own logging, with no risk of interfering
# with it. Needed because every logger.info/.warning call in this app
# previously relied on Python's implicit WARNING+ "last resort" handler
# for visibility — switching trace-level logs to INFO would otherwise
# make them silently disappear by default.
_app_logger = logging.getLogger("app")
_app_logger.setLevel(logging.INFO)

if not _app_logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(logging.Formatter("%(levelname)s:%(name)s:%(message)s"))
    _app_logger.addHandler(_handler)

ALL_MODELS = list(MODEL_RUNNERS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Tashkeel-v3 (if enabled, see app/config.py) and Rawi are loaded once
    # when the application starts.
    if TASHKEEL3_ENABLED:
        tashkeel3.load_tashkeel3()

    rawi.init_rawi()
    print("Loaded Rawi model successfully!")

    # Optional, in the background: see PADDLE_PRELOAD_LANGUAGES.
    paddle_layout.preload_in_background()

    yield

    rawi.shutdown_rawi()
    mishkal.shutdown()


app = FastAPI(
    title="Arabic Tashkeel API",
    version="1.0.0",
    lifespan=lifespan,
)

_USAGE_SKIP = {"/health", "/docs", "/openapi.json", "/redoc", "/favicon.ico"}


def _log_usage(record: dict) -> None:
    try:
        os.makedirs(os.path.dirname(USAGE_LOG), exist_ok=True)
        with open(USAGE_LOG, "a", encoding="utf-8") as f:
            f.write(json.dumps(record) + "\n")
    except OSError:
        pass  # usage stats must never break a request


@app.middleware("http")
async def usage_log(request: Request, call_next):
    """One line per request in USAGE_LOG, for the admin panel."""
    t0 = time.time()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        return response
    finally:
        if USAGE_LOG and request.url.path not in _USAGE_SKIP:
            _log_usage({"t": round(t0, 3), "method": request.method, "path": request.url.path,
                        "status": status, "ms": round((time.time() - t0) * 1000)})


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "models": {
            "catt": catt.is_loaded(),
            "tashkeel3": tashkeel3.is_loaded() if TASHKEEL3_ENABLED else "disabled",
            "mishkal": mishkal.is_loaded(),
            "ichkil": ichkil.is_loaded(),
            "rawi": rawi.is_loaded(),
        },
    }


@app.post("/diacritize")
async def diacritize(request: DiacritizeRequest):
    results = await execute_models(request.text, ALL_MODELS)

    return {
        "input": request.text,
        "results": results,
    }


@app.post("/diacritize-all")
async def diacritize_all(request: DiacritizeRequest):
    # Always execute all models, regardless of request.models.
    results = await execute_models(request.text, ALL_MODELS)

    return {
        "input": request.text,
        "results": results,
    }


@app.post("/extract-pdf")
async def extract_pdf(request: PdfExtractRequest):
    try:
        sampled_model = None

        async def sample_model() -> str:
            # Only read the sample if some page actually needs it, and
            # only once per call.
            nonlocal sampled_model
            if sampled_model is None:
                sample = await asyncio.to_thread(sample_text, request.path)
                sampled_model = detect_model(sample)
            return sampled_model

        if request.pages is None:
            # Whole document: nothing per-page to go on, so one model.
            if request.model != "auto":
                model, source = request.model, "request"
            else:
                model, source = await sample_model(), "sample"

            indexes, pages = await asyncio.to_thread(
                extract_pages, request.path, None, request.clean, model, request.cache
            )
            models = [model] * len(indexes)
            sources = [source] * len(indexes)
            overall_model = model
        else:
            # Model chosen per page: an explicit model wins; otherwise the
            # page's own language hint; otherwise the sampled guess. Pages
            # are then extracted in one group per model and merged back
            # into request order (see extract_pages_by_model).
            indexes = [p.page_index for p in request.pages]
            models, sources = [], []

            for page in request.pages:
                if request.model != "auto":
                    models.append(request.model)
                    sources.append("request")
                elif page.language is not None:
                    shares = [share.model_dump() for share in page.language]
                    models.append(model_for_languages(shares))
                    sources.append("page_language")
                else:
                    models.append(await sample_model())
                    sources.append("sample")

            pages = await asyncio.to_thread(
                extract_pages_by_model,
                request.path,
                indexes,
                models,
                request.clean,
                request.cache,
            )
            overall_model = models[0] if len(set(models)) == 1 else "mixed"
    except FileNotFoundError:
        detail = f"File not found: {request.path}"
        logger.warning(detail)
        raise HTTPException(status_code=404, detail=detail)
    except ValueError as e:
        logger.warning(str(e))
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        # An optional extractor (MarkItDown) not installed.
        logger.warning(str(e))
        raise HTTPException(status_code=503, detail=str(e))

    page_entries = []
    page_languages = []
    page_directions = []
    page_weights = []

    for page_index, text, model, source in zip(indexes, pages, models, sources):
        entry = {
            "page_index": page_index,
            "model": model,
            "model_source": source,
            "text": text,
        }

        if request.detect_language:
            # Per page, using the text actually extracted — more accurate
            # than one upfront sample, and reuses text we already have
            # rather than reading the document again.
            languages = detect_languages(text)
            direction = bidi_direction(text)
            entry["language"] = languages
            entry["direction"] = direction
            page_languages.append(languages)
            page_directions.append(direction)
            page_weights.append(len(text.strip()))

        if request.inspect:
            entry["issues"] = inspect_text(text)

        page_entries.append(entry)

    response = {
        "path": request.path,
        # The one model used, or "mixed" if pages used different ones (each
        # page's own `model` says which).
        "model": overall_model,
        "pages": page_entries,
    }

    if request.detect_language:
        response.update(summarize_languages(page_languages, page_directions, page_weights))

    return response


@app.post("/check-pdf-type")
async def check_pdf_type(request: PdfCheckRequest):
    try:
        analysis = await asyncio.to_thread(
            analyze_pdf,
            request.path,
            request.max_pages,
            request.include_hash,
            request.max_workers,
            request.include_content_token,
        )
    except FileNotFoundError:
        detail = f"File not found: {request.path}"
        logger.warning(detail)
        raise HTTPException(status_code=404, detail=detail)

    return {
        "path": request.path,
        **analysis,
    }


@app.post("/analyze-pdf")
async def analyze_pdf_endpoint(request: PdfAnalysisRequest):
    try:
        # No max_pages param here, unlike /check-pdf-type — this endpoint's
        # whole point is full-document coverage, so it's always None.
        analysis = await asyncio.to_thread(
            analyze_pdf,
            request.path,
            None,
            request.include_hash,
            request.max_workers,
            request.include_fingerprint,
        )
    except FileNotFoundError:
        detail = f"File not found: {request.path}"
        logger.warning(detail)
        raise HTTPException(status_code=404, detail=detail)

    return {
        "path": request.path,
        **analysis,
    }


@app.post("/fingerprint-pdf")
async def fingerprint_pdf_endpoint(request: PdfFingerprintRequest):
    try:
        result = await asyncio.to_thread(
            fingerprint_pdf,
            request.path,
            request.max_pages,
            request.max_workers,
        )
    except FileNotFoundError:
        detail = f"File not found: {request.path}"
        logger.warning(detail)
        raise HTTPException(status_code=404, detail=detail)

    return {
        "path": request.path,
        **result,
    }


@app.post("/ocr-pages")
async def ocr_pages_endpoint(request: OcrPagesRequest):
    try:
        results = await asyncio.to_thread(
            ocr_pages,
            request.path,
            request.page_indexes,
            list(dict.fromkeys(request.language)) if request.language else None,
            request.dpi,
            request.clean,
            request.max_workers,
        )
    except FileNotFoundError:
        detail = f"File not found: {request.path}"
        logger.warning(detail)
        raise HTTPException(status_code=404, detail=detail)
    except ValueError as e:
        logger.warning(str(e))
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        logger.warning(str(e))
        raise HTTPException(status_code=503, detail=str(e))

    return {
        "path": request.path,
        "pages": results,
    }


def _scale_coordinates(node, factor: float):
    """Multiply every box ("coordinates" dicts, wherever they are: parts,
    lines, markers) and page_width/page_height by `factor`, in place."""
    if isinstance(node, list):
        for item in node:
            _scale_coordinates(item, factor)
    elif isinstance(node, dict):
        for key in ("page_width", "page_height"):
            if isinstance(node.get(key), (int, float)):
                node[key] = round(node[key] * factor, 1)
        box = node.get("coordinates")
        if isinstance(box, dict):
            for key in ("x", "y", "width", "height"):
                box[key] = round(box[key] * factor, 1)
        for key, value in node.items():
            if key != "coordinates" and isinstance(value, (list, dict)):
                _scale_coordinates(value, factor)


def _drop_private_keys(node) -> None:
    """Remove internal keys ("_coloured", ...) from a response, in place."""
    if isinstance(node, list):
        for item in node:
            _drop_private_keys(item)
    elif isinstance(node, dict):
        for key in [k for k in node if k.startswith("_")]:
            del node[key]
        for value in node.values():
            _drop_private_keys(value)


def _one_line_per_part(parts: list[dict]) -> list[dict]:
    """Split every part into parts of one line each, in reading order,
    with no "lines" array: the part is the line. Each keeps its part's
    other fields (label, block, ...); a part's marker stays on its first
    line's part."""
    out = []
    for part in parts:
        rest = {k: v for k, v in part.items() if k != "lines"}
        for k, line in enumerate(part["lines"]):
            out.append({
                **rest,
                "id": f"p{len(out)}",
                **({"marker": part["marker"] if k == 0 else None} if "marker" in part else {}),
                "content": line["content"],
                "dir": line["dir"],
                "confidence": line["confidence"],
                "coordinates": line["coordinates"],
                **{key: v for key, v in line.items() if key.startswith("_")},
            })
    return out


@app.post("/analyze-pages")
async def analyze_pages_endpoint(request: AnalyzePagesRequest):
    response = await _analyze_pages(request)
    if not request.group_lines:
        for page in response["pages"]:
            page["parts"] = _one_line_per_part(page["parts"])
    response["group_lines"] = request.group_lines
    response["printed_page"] = request.printed_page
    if request.printed_page:
        numbers = await asyncio.to_thread(page_numbers.printed_pages, request.path,
                                          [page["page_index"] for page in response["pages"]])
        for page in response["pages"]:
            page["printed_page"] = numbers.get(page["page_index"])
    _drop_private_keys(response)
    response["coordinates_dpi"] = request.coordinates_dpi

    if request.coordinates_dpi is not None:
        _scale_coordinates(response["pages"], request.coordinates_dpi / 72.0)

    return response


@app.post("/analyze-sections")
async def analyze_sections_endpoint(request: AnalyzeSectionsRequest):
    # Same analysis as /analyze-pages, then each page's parts grouped into
    # sections. Text only: no parts or coordinates in the response.
    response = await _analyze_pages(AnalyzePagesRequest(**request.model_dump()))

    pages = []
    for page in response["pages"]:
        parts = page["parts"]
        pages.append({
            "page_index": page["page_index"],
            "language": page["language"],
            "ocr_languages": page["ocr_languages"],
            **paddle_layout.group_sections(parts),
        })

    return {"path": request.path, "model": request.model, "pages": pages}


def _rtl_order(pages: list[dict], enabled: bool) -> list[dict]:
    """Request "rtl_order": re-sort right-to-left pages read left column first."""
    if enabled:
        for page in pages:
            page["parts"] = reading_order.reorder_parts(page["parts"])
    return pages


async def _analyze_pages(request: AnalyzePagesRequest) -> dict:
    languages = list(dict.fromkeys(request.language)) if request.language else None

    try:
        if request.model == "paddle" and request.vl:
            pages = await asyncio.to_thread(paddle_vl.analyze_pages, request.path, request.page_indexes,
                                            request.dpi)
            return {"path": request.path, "model": request.model, "vl": True,
                    "rtl_order": request.rtl_order, "pages": _rtl_order(pages, request.rtl_order)}

        if request.model in ("paddle", "hybrid"):
            pages = await asyncio.to_thread(
                paddle_layout.analyze_pages,
                request.path,
                request.page_indexes,
                languages,
                request.dpi,
                request.fast,
                request.markers,
                request.model == "hybrid",
            )
            return {"path": request.path, "model": request.model, "fast": request.fast,
                    "markers": request.markers, "vl": False, "rtl_order": request.rtl_order,
                    "pages": _rtl_order(pages, request.rtl_order)}

        results = await asyncio.to_thread(
            ocr_pages,
            request.path,
            request.page_indexes,
            languages,
            request.dpi,
            True,
            request.max_workers,
            True,  # include_lines
        )
    except FileNotFoundError:
        detail = f"File not found: {request.path}"
        logger.warning(detail)
        raise HTTPException(status_code=404, detail=detail)
    except ValueError as e:
        logger.warning(str(e))
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        # Tesseract or a language pack missing, or PaddleOCR not installed
        # or its models not loadable.
        logger.warning(str(e))
        raise HTTPException(status_code=503, detail=str(e))

    return {
        "path": request.path,
        "model": "tesseract",
        "rtl_order": request.rtl_order,
        "pages": _rtl_order([
            {
                "page_index": r["page_index"],
                "page_width": r["page_width"],
                "page_height": r["page_height"],
                "language": r["language"],
                "ocr_languages": r["ocr_languages"],
                "parts": group_lines_into_parts(r["lines"]),
            }
            for r in results
        ], request.rtl_order),
    }


def _tts_open(body: bytes, path: str = "/tts"):
    request = urllib.request.Request(TTS_SERVER_URL.rstrip("/") + path, data=body,
                                     headers={"Content-Type": "application/json"})
    return urllib.request.urlopen(request, timeout=600)


def _tts_call(body: bytes) -> bytes:
    with _tts_open(body) as response:
        return response.read()


def _tts_save(wav: bytes, text: str) -> str:
    """Write the WAV to TTS_SAVE_DIR; returns its path."""
    import hashlib
    os.makedirs(TTS_SAVE_DIR, exist_ok=True)
    name = f"{time.strftime('%Y%m%d-%H%M%S')}-{hashlib.sha1(text.encode()).hexdigest()[:8]}.wav"
    path = os.path.join(TTS_SAVE_DIR, name)
    with open(path, "wb") as f:
        f.write(wav)
    return path


def _join_wavs(pieces: list[bytes]) -> bytes:
    """One WAV from same-format WAV pieces."""
    import io
    import wave
    out = io.BytesIO()
    with wave.open(out, "wb") as joined:
        for k, piece in enumerate(pieces):
            with wave.open(io.BytesIO(piece), "rb") as w:
                if k == 0:
                    joined.setparams(w.getparams())
                joined.writeframes(w.readframes(w.getnframes()))
    return out.getvalue()


def _tts_stream(response, text: str):
    """Pass the tts service's NDJSON lines on as they come; at the end, save
    the pieces as one WAV and add its path to the last line."""
    import base64
    pieces = []
    try:
        for raw in response:
            line = raw.decode().strip()
            if not line:
                continue
            item = json.loads(line)
            if "audio" in item:
                pieces.append(base64.b64decode(item["audio"]))
                yield line + "\n"
            elif item.get("done"):
                if pieces:
                    item["saved"] = _tts_save(_join_wavs(pieces), text)
                yield json.dumps(item) + "\n"
            else:
                yield line + "\n"
    except Exception as e:  # noqa: BLE001 - the stream has started: report in it
        yield json.dumps({"error": f"tts stream broke: {e}"}) + "\n"
    finally:
        response.close()


def _tts_error(e: Exception) -> HTTPException:
    if isinstance(e, urllib.error.HTTPError):
        detail = e.read().decode(errors="replace")
        try:
            detail = json.loads(detail).get("detail", detail)
        except (ValueError, AttributeError):
            pass
        return HTTPException(status_code=e.code, detail=detail)
    return HTTPException(status_code=503, detail=f"tts service unavailable: {getattr(e, 'reason', e)}")


@app.post("/tts")
async def tts_endpoint(request: TtsRequest):
    """Speech for the text (KittenTTS, run by the tts service): one WAV
    file, or with stream: true NDJSON lines, one per piece as soon as it is
    spoken. Also saved under TTS_SAVE_DIR: the X-Saved-Path header, or the
    last line's "saved", names the file."""
    if not TTS_SERVER_URL:
        raise HTTPException(status_code=503, detail="TTS_SERVER_URL is not set (the tts service)")
    body = json.dumps(request.model_dump(exclude_none=True, exclude={"stream"})).encode()
    if request.stream:
        try:
            response = await asyncio.to_thread(_tts_open, body, "/tts/stream")
        except (urllib.error.HTTPError, urllib.error.URLError) as e:
            raise _tts_error(e)
        return StreamingResponse(_tts_stream(response, request.text), media_type="application/x-ndjson")
    try:
        wav = await asyncio.to_thread(_tts_call, body)
    except (urllib.error.HTTPError, urllib.error.URLError) as e:
        raise _tts_error(e)
    path = await asyncio.to_thread(_tts_save, wav, request.text)
    return Response(content=wav, media_type="audio/wav", headers={"X-Saved-Path": path})


def _embed_call(path: str, body: bytes | None = None) -> dict:
    request = urllib.request.Request(EMBED_SERVER_URL.rstrip("/") + path, data=body,
                                     headers={"Content-Type": "application/json"} if body else {})
    with urllib.request.urlopen(request, timeout=600) as response:
        return json.loads(response.read())


def _embed_error(e: Exception) -> HTTPException:
    if isinstance(e, urllib.error.HTTPError):
        return _tts_error(e)
    return HTTPException(status_code=503, detail=f"embed service unavailable: {getattr(e, 'reason', e)}")


@app.post("/embed")
async def embed_endpoint(request: EmbedRequest):
    """Embedding vectors (and with sparse: true, keyword weights) for one or
    more texts, from one of the started embedding models (embed service).
    {"model", "dimensions", "data": [{"index", "embedding", "sparse"}], "ms"}."""
    if not EMBED_SERVER_URL:
        raise HTTPException(status_code=503, detail="EMBED_SERVER_URL is not set (the embed service)")
    texts = [request.input] if isinstance(request.input, str) else request.input
    if not 1 <= len(texts) <= 256:
        raise HTTPException(status_code=422, detail="input: 1 to 256 texts")
    body = json.dumps({**request.model_dump(exclude_none=True), "input": texts}).encode()
    try:
        return await asyncio.to_thread(_embed_call, "/embed", body)
    except (urllib.error.HTTPError, urllib.error.URLError) as e:
        raise _embed_error(e)


@app.get("/embed/models")
async def embed_models_endpoint():
    """The embedding models known (app/embed_models.json: dimensions, sizes,
    keyword support) and which are started."""
    from app.embed_server import catalog
    try:
        state = await asyncio.to_thread(_embed_call, "/models") if EMBED_SERVER_URL else {}
    except (urllib.error.HTTPError, urllib.error.URLError):
        state = {}
    started = {m["model"] for m in state.get("loaded", [])}
    return {"models": [{"model": repo, "started": repo in started,
                        **{k: info[k] for k in ("name", "dims", "dims_options", "max_tokens", "sparse")}}
                       for repo, info in catalog().items()]}
