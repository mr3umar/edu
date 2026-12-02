"""Text to speech with KittenTTS 2 (KittenML), in its own container (the
`tts` service in deploy/docker-compose.gpu.yml, on the llm service's vLLM
image): it needs CUDA PyTorch and package versions the api image doesn't
have. The api's /tts forwards here.

    uvicorn app.tts_server:app --host 0.0.0.0 --port 8000

POST /tts {"text", "voice", ...} -> audio/wav. Options are passed to the
model only when given; one the model doesn't take is a 400. KittenTTS 2
(kitten-tts-2, GPU): voice, preset, normalize. KittenTTS 2 nano / pico /
mini (CPU, ONNX): voice, language, speed.

POST /tts/stream, same body -> application/x-ndjson, one line per piece of
text as soon as it is spoken: {"index", "audio": base64 16-bit WAV,
"seconds", "elapsed"}, then {"done": true, "chunks", "seconds", "elapsed"}
(or {"error"}). The text is split here, not by the model (kittenml only
splits texts over 380 characters, and only at . ! ?): at sentence ends
(Arabic ones included), then clause marks, then spaces; pieces of at most
chunk_chars characters, the first one shorter so audio starts sooner.
GET /voices -> the model's voice names.
"""

import base64
import io
import itertools
import json
import logging
import os
import re
import threading
import time
from contextlib import asynccontextmanager

import soundfile as sf
from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field

logger = logging.getLogger("uvicorn.error")

# Hugging Face repo: KittenML/kitten-tts-2 (1.7B, GPU, best quality), or
# the small ONNX ones that run on CPU: kitten-tts-2-nano / -pico / -mini.
TTS_MODEL = os.environ.get("TTS_MODEL", "KittenML/kitten-tts-2")
# Weights: "packed" (default, lossless), "emb4" (smaller, lossy), "full".
TTS_WEIGHTS = os.environ.get("TTS_WEIGHTS") or None
# Backend: unset = kittenml's default (PyTorch); "vllm" = its vLLM backend.
TTS_BACKEND = os.environ.get("TTS_BACKEND") or None
# Streaming on the vLLM backend: generate pieces several at once ("0": one
# by one, kittenml's public API only).
TTS_BATCH = (os.environ.get("TTS_BATCH") or "1") != "0"

_model = None
_GENERATE_PARAMS: set = set()
# One generation at a time: the model isn't documented as thread-safe, and
# a 12 GB GPU is shared with other services.
_lock = threading.Lock()


def _load():
    global _model
    from kittenml import KittenTTS

    t0 = time.time()
    options = {k: v for k, v in (("weights", TTS_WEIGHTS), ("backend", TTS_BACKEND)) if v}
    _model = KittenTTS(TTS_MODEL, **options)
    import inspect
    global _GENERATE_PARAMS
    _GENERATE_PARAMS = set(inspect.signature(_model.generate).parameters)
    logger.info("tts: loaded %s %s in %.1fs", TTS_MODEL, options or "(defaults)", time.time() - t0)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await run_in_threadpool(_load)
    yield


app = FastAPI(title="TTS", lifespan=lifespan)


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    voice: str | None = None
    language: str | None = None
    preset: str | None = None
    speed: float | None = Field(default=None, gt=0)
    normalize: bool | None = None
    chunk_chars: int | None = Field(default=None, ge=20, le=1000)
    stream: bool | None = None  # the api's flag; /tts/stream is the streaming route here


def _kwargs(request: TtsRequest) -> dict:
    return request.model_dump(exclude={"text", "chunk_chars", "stream"}, exclude_none=True)


def _limited(text: str, kwargs: dict) -> dict:
    """kitten-tts-2 lets a text short enough to be one piece run to 1000
    tokens (40 s of audio): it sometimes rambles on. Cap it the way kittenml
    caps the pieces of a long text: 1.8x the expected length (20 characters
    a second, 25 tokens a second), at least 200 tokens (8 s). The small
    models have no such option."""
    if "max_new_tokens" not in _GENERATE_PARAMS or "max_new_tokens" in kwargs:
        return kwargs
    return {**kwargs, "max_new_tokens": max(200, int(len(text) / 20 * 25 * 1.8))}


STREAM_CHUNK_CHARS = 120  # default piece size when streaming
FIRST_CHUNK_CHARS = 60    # the first piece at most: the time to the first audio
_SENTENCE_END = re.compile(r"(?<=[.!?؟؛…])[\"'”’»)\]]*\s+|\n+")
_CLAUSE_END = re.compile(r"(?<=[،,;:؛])\s+")


def _cut(text: str, limit: int, pattern: re.Pattern) -> list[str]:
    """Pack the pattern's segments greedily into pieces of at most limit
    characters (a segment longer than that is one piece)."""
    out, current = [], ""
    for segment in (s.strip() for s in pattern.split(text)):
        if not segment:
            continue
        if current and len(current) + 1 + len(segment) > limit:
            out.append(current)
            current = segment
        else:
            current = f"{current} {segment}" if current else segment
    return out + ([current] if current else [])


def split_text(text: str, limit: int, first_limit: int) -> list[str]:
    """Pieces at sentence ends, then clause marks, then spaces; never inside
    a word. The first piece is at most first_limit characters."""
    pieces = []
    for sentence_group in _cut(text, limit, _SENTENCE_END):
        for clause_group in (_cut(sentence_group, limit, _CLAUSE_END) if len(sentence_group) > limit
                             else [sentence_group]):
            pieces += (_cut(clause_group, limit, re.compile(r"\s+")) if len(clause_group) > limit
                       else [clause_group])
    if pieces and len(pieces[0]) > first_limit:
        head = split_text(pieces[0], first_limit, first_limit) if first_limit < limit else [pieces[0]]
        if len(head) > 1:  # e.g. the first clause alone, the rest of the sentence next
            pieces = [head[0], " ".join(head[1:])] + pieces[1:]
    return pieces


def _wav(audio) -> bytes:
    buffer = io.BytesIO()
    sf.write(buffer, audio, _model.sample_rate, format="WAV", subtype="PCM_16")
    return buffer.getvalue()


@app.get("/health")
async def health():
    return {"status": "ok" if _model is not None else "loading", "model": TTS_MODEL}


@app.get("/voices")
async def voices():
    if _model is None:
        raise HTTPException(status_code=503, detail="model still loading")
    voices = _model.available_voices  # a method on kitten-tts-2, a property on the small ones
    return {"voices": voices() if callable(voices) else voices}


def _generate(request: TtsRequest) -> bytes:
    kwargs = _kwargs(request)
    t0 = time.time()
    with _lock:
        audio = _model.generate(request.text, **_limited(request.text, kwargs))
    seconds = time.time() - t0
    duration = len(audio) / _model.sample_rate
    logger.info("tts: %d chars -> %.1fs audio in %.1fs (%s)", len(request.text), duration, seconds, kwargs)
    return _wav(audio)


def _batched_pieces(texts: list[str], kwargs: dict):
    """kitten-tts-2 on its vLLM backend: the pieces' speech tokens are
    generated several at once (vLLM batches them), in growing groups (the
    first piece alone, then 2, then the rest), each group's generation
    running while the previous group is decoded to audio. Waveforms, in
    order. None when this path doesn't apply (another model or backend, or
    options it doesn't handle): the caller then generates piece by piece.

    Uses kittenml internals (0.9.8, pinned in deploy/Dockerfile.tts),
    following KittenTTS2._synthesize."""
    m = _model
    lm = getattr(m, "model", None)
    if not (hasattr(lm, "prepare_request") and hasattr(lm, "engine")):
        logger.info("tts: one by one: no vLLM engine (TTS_BACKEND=%r; model %s, backend attr %r, language model %s)",
                    TTS_BACKEND, type(m).__name__, getattr(m, "backend", None), type(lm).__name__)
        return None
    if set(kwargs) - {"voice", "preset", "normalize"}:
        logger.info("tts: one by one: options %s", sorted(set(kwargs) - {"voice", "preset", "normalize"}))
        return None
    from concurrent.futures import ThreadPoolExecutor
    from kittenml.kittentts2 import text as text_utils
    from kittenml.kittentts2.prompt import build_generation_prompt

    reference = m._speaker(kwargs.get("voice"), None, None)
    settings = m._resolve_preset(kwargs.get("preset") or m.default_preset, {})
    advanced = m._resolve_advanced(None)
    prefix = reference["prefix"] if m.use_reference_prompt else None
    low, high = m.token_map.audio_id_base, m.token_map.audio_id_end

    def tokens(group: list[str]) -> list[list[int]]:
        requests, params = [], []
        for text in group:
            spoken = text_utils.normalize_text(text, normalize=kwargs.get("normalize", True))
            prompt = build_generation_prompt(m.token_map, m.tokenizer.encode(spoken, add_special_tokens=False),
                                             reference_prefix=prefix)
            budget = _limited(text, {})["max_new_tokens"]
            request, param = m.model.prepare_request(prompt, reference["embedding"], settings, budget, advanced)
            requests.append(request)
            params.append(param)
        outputs = m.model.engine.generate(requests, params, use_tqdm=False)
        return [[t - low for t in o.outputs[0].token_ids if low <= t < high] for o in outputs]

    groups = [g for g in (texts[:1], texts[1:3], texts[3:]) if g]

    def pieces():
        with ThreadPoolExecutor(1) as worker:  # one thread drives the engine
            pending = worker.submit(tokens, groups[0])
            for k in range(len(groups)):
                ids = pending.result()
                if k + 1 < len(groups):
                    pending = worker.submit(tokens, groups[k + 1])
                for piece_ids in ids:
                    wav = m.codec.decode(reference["conditioning"], piece_ids)
                    if wav is not None:
                        yield m._join([wav], advanced["chunk_gap_s"])

    return pieces()


def _stream_lines(request: TtsRequest):
    """NDJSON lines, one per piece of audio. Holds the model's lock until
    the last piece (or until the client goes away and the generator is
    closed)."""
    kwargs = _kwargs(request)
    limit = request.chunk_chars or STREAM_CHUNK_CHARS
    texts = split_text(request.text, limit, min(limit, FIRST_CHUNK_CHARS))
    t0 = time.time()
    total, count = 0.0, 0
    _lock.acquire()
    try:
        pieces = None
        if TTS_BATCH:
            try:
                pieces = _batched_pieces(texts, kwargs)
            except (TypeError, ValueError, KeyError):
                raise  # e.g. an unknown voice: a 400
            except Exception:  # noqa: BLE001 - kittenml internals changed: the public API instead
                logger.exception("tts: batched streaming unavailable, generating piece by piece")
        batched = pieces is not None
        if pieces is None:
            pieces = (_model.generate(piece, **_limited(piece, kwargs)) for piece in texts)
        while True:
            try:
                audio = next(pieces)
            except StopIteration:
                break
            except Exception as e:  # noqa: BLE001
                if count == 0:
                    raise  # before any audio: the endpoint turns it into a 400
                logger.exception("tts stream failed after %d pieces", count)
                yield json.dumps({"error": str(e)}) + "\n"
                return
            count += 1
            seconds = len(audio) / _model.sample_rate
            total += seconds
            yield json.dumps({"index": count - 1, "audio": base64.b64encode(_wav(audio)).decode(),
                              "seconds": round(seconds, 3), "elapsed": round(time.time() - t0, 3)}) + "\n"
        logger.info("tts stream: %d chars -> %.1fs audio in %d pieces, %.1fs (%s, %s)",
                    len(request.text), total, count, time.time() - t0, kwargs,
                    "batched" if batched else "one by one")
        yield json.dumps({"done": True, "chunks": count, "seconds": round(total, 3),
                          "elapsed": round(time.time() - t0, 3)}) + "\n"
    finally:
        _lock.release()


@app.post("/tts")
async def tts(request: TtsRequest):
    if _model is None:
        raise HTTPException(status_code=503, detail="model still loading")
    try:
        wav = await run_in_threadpool(_generate, request)
    except (TypeError, ValueError, KeyError) as e:  # e.g. an unknown voice or preset
        raise HTTPException(status_code=400, detail=str(e))
    return Response(content=wav, media_type="audio/wav")


@app.post("/tts/stream")
async def tts_stream(request: TtsRequest):
    if _model is None:
        raise HTTPException(status_code=503, detail="model still loading")
    lines = _stream_lines(request)
    try:
        # The first piece here, so a bad option is a 400, not a broken stream.
        first = await run_in_threadpool(next, lines)
    except StopIteration:
        raise HTTPException(status_code=400, detail="no audio")
    except (TypeError, ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))
    return StreamingResponse(itertools.chain([first], lines), media_type="application/x-ndjson")
