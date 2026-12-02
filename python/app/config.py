import os

import torch

torch.set_num_threads(2)

DEVICE = torch.device("cpu")

# Tashkeel-v3 diacritization model. Its Hugging Face repo is gated (needs
# an approved account and a login token), so it's off: not loaded at
# startup and left out of /diacritize and /diacritize-all.
TASHKEEL3_ENABLED = False


# ---------------------------------------------------------------------------
# PaddleOCR: /analyze-pages with model="paddle"
# ---------------------------------------------------------------------------
# Edit these values here; requests don't need to pass any of them.

# Languages whose models are loaded in the background when the server
# starts, so the first request doesn't wait for model loading (seconds,
# plus a download the very first time). [] = load on first use instead.
PADDLE_PRELOAD_LANGUAGES = ["ar"]

# Also preload the fast profile's models for those languages (only worth
# it if requests use "fast": true).
PADDLE_PRELOAD_FAST = False

# Which models to preload: "hybrid" (layout + line detection only, for
# model="hybrid") or "paddle" (the full pipeline, for model="paddle").
# Loading both doubles the layout and detection models in memory, which
# got the Docker container on the Mac killed.
PADDLE_PRELOAD_MODEL = "hybrid"

# model="hybrid": the line detector works on the page shrunk to at most this
# many pixels on its long side (faster on large pages); Tesseract still
# reads each line at full resolution. Raise it if small text is missed.
HYBRID_DET_MAX_SIDE = 1536

# model="paddle" with "vl": true (PaddleOCR-VL): pages render at the request's dpi, but
# never beyond this many pixels on the long side. Its memory and time grow
# with the image; a 12 GB GPU slowed down badly on larger ones.
PADDLE_VL_MAX_SIDE = 2200
# PaddleOCR-VL's reading model served by vLLM (deploy/docker-compose.gpu.yml
# sets it: http://paddle-vl-server:8118/v1). Faster, and reads several
# blocks at once. Unset: Paddle's built-in engine, one block at a time.
PADDLE_VL_SERVER_URL = os.environ.get("PADDLE_VL_SERVER_URL") or None
# Throughput settings, each overridable by an environment variable of the
# same name (for timing runs: set it on the api service and restart).
# Blocks sent to the server at once. Keep at or below the server's
# max-num-seqs (deploy/paddle-vl-server.yml), or the rest just wait there.
PADDLE_VL_MAX_CONCURRENCY = int(os.environ.get("PADDLE_VL_MAX_CONCURRENCY") or 32)
# Pages given to PaddleOCR-VL in one call, so the server reads their
# blocks together (each page image is ~10 MB in memory).
PADDLE_VL_PAGES_PER_CALL = int(os.environ.get("PADDLE_VL_PAGES_PER_CALL") or 8)
# Within a call, run the layout model on the next page while the current
# page's blocks are being read.
PADDLE_VL_USE_QUEUES = (os.environ.get("PADDLE_VL_USE_QUEUES") or "1") != "0"
# PaddleOCR-VL's reading model sometimes loops on a block ("0 0 0 ...")
# until its token limit; PaddleOCR trims the repeats afterwards, so the
# text looks fine but the page takes ~20 s instead of ~2 s. A mild
# repetition penalty and a cap per block stop the loop early. None: the
# model's defaults.
PADDLE_VL_REPETITION_PENALTY = 1.05
PADDLE_VL_MAX_NEW_TOKENS = 1024
# Layout model's minimum box score (None: PaddleOCR-VL's default, about
# 0.3). 0.2 finds more small blocks (footers, side labels): on the 12 test
# pages words read rose from 78% to 81%, with no more noise.
PADDLE_VL_LAYOUT_THRESHOLD = 0.2
# Used when a request gives no `language` and the document has no text
# layer to detect it from (a fully scanned document).
PADDLE_DEFAULT_LANGUAGE = "ar"

# None: GPU 0 if available, otherwise CPU. Or "cpu", "gpu", "gpu:0", ...
PADDLE_DEVICE = None

# CPU threads PaddleOCR uses per page when running on CPU. None keeps
# PaddleOCR's default (10). Usually best at the number of physical cores
# (`sysctl -n hw.physicalcpu` on macOS, `nproc --all` / lscpu on Linux).
PADDLE_CPU_THREADS = None

# Text lines recognized per batch, in both profiles. Text recognition is
# most of a page's time, and PaddleOCR's default reads one line at a time.
# Measured on a 92-line Arabic page in Docker on an 8-core Intel Mac:
# about 20-25 s one at a time, 7-9 s in batches of 8.
PADDLE_REC_BATCH_SIZE = 8


# Models per profile. None = PaddleOCR's own default for that step.
# CPU times are per call, from PaddleOCR's benchmarks (see
# docs/requirements.md for the full table).
PADDLE_PROFILES = {
    # Default: accurate boxes and regions (the first requirement).
    "accurate": {
        "layout_detection_model_name": None,        # PP-DocLayout_plus-L, ~0.63 s
        "text_detection_model_name": None,          # PP-OCRv5_server_det, ~0.38 s
        "use_region_detection": True,               # ~0.51 s, better multi-column reading order
    },
    # Requests with "fast": true. Several times faster on CPU; less
    # accurate regions and boxes.
    "fast": {
        "layout_detection_model_name": "PP-DocLayout-M",       # ~0.04 s
        "text_detection_model_name": "PP-OCRv5_mobile_det",    # ~0.06 s
        "use_region_detection": False,
    },
}


# ---------------------------------------------------------------------------
# /tts: forwarded to the tts service (KittenTTS 2, app/tts_server.py).
# ---------------------------------------------------------------------------
# deploy/docker-compose.gpu.yml sets it: http://tts:8000. Unset: /tts is 503.
TTS_SERVER_URL = os.environ.get("TTS_SERVER_URL") or None
# Every /tts result is also saved here, as <time>-<hash>.wav (the project's
# tmp/, which deploy/dev.sh's sync leaves alone).
TTS_SAVE_DIR = os.environ.get("TTS_SAVE_DIR") or os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tmp", "tts")

# /embed: forwarded to the embed service (app/embed_server.py).
# deploy/docker-compose.gpu.yml sets it: http://embed:8000. Unset: /embed is 503.
EMBED_SERVER_URL = os.environ.get("EMBED_SERVER_URL") or None

# One JSON line per API request (time, method, path, status, ms), read by the
# admin panel's usage page. Empty string: off.
USAGE_LOG = os.environ.get("USAGE_LOG", os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tmp", "usage.jsonl"))
