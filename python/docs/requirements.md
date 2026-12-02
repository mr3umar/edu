# Requirements

What the server needs to run the PDF and OCR endpoints. For what the
service assumes about how it's deployed and used, see
[assumptions.md](./assumptions.md).

## Python

- **Python 3.10 or newer.** The code uses `X | None` type syntax, which
  pydantic evaluates at runtime.
  The server runs on **Python 3.11**, which is supported by everything
  below, PaddlePaddle included.
- **Use the same Python for everything.** With several Python versions
  installed, `pip` and `python` can point to different ones. Install
  packages and run scripts through the server's interpreter explicitly:
  `python3.11 -m pip install …` and `python3.11 scripts/…`.
- **Packages:** install with `python3.11 -m pip install -r requirements.txt`.

| Package | Used for |
|---|---|
| `fastapi`, `uvicorn`, `pydantic` | The HTTP API and request validation |
| `pymupdf==1.28.2` | Reading PDFs, text layer, rendering pages for OCR. Pinned: the code relies on this version's API. |
| `qalam` | Arabic text extraction |
| `py3langid` | Language detection |
| `ftfy` | Fixing broken text encoding during cleaning |
| `pytesseract`, `Pillow` | Calling Tesseract and passing it page images |
| `markitdown[pdf]` | `/extract-pdf` with `model: "markitdown"` only |

`requirements.txt` also installs `requirements-stable.txt`, which lists
`torch`, `transformers` and the diacritization model packages.
Diacritization is out of scope for these docs, but `app/api.py` loads
those models at startup, so the packages must still be installed for the
server to start.

## Tesseract (for `/ocr-pages` and `/analyze-pages`)

- **Tesseract 4 or newer**, on the server's `PATH`. Debian/Ubuntu:
  `apt install tesseract-ocr`.
- **A language pack for every supported language.** One pack per entry
  in `LANGUAGE_REGISTRY` (`app/languages.py`):

| Code | Language | Tesseract pack | Debian/Ubuntu package |
|---|---|---|---|
| `ar` | Arabic | `ara` | `tesseract-ocr-ara` |
| `en` | English | `eng` | `tesseract-ocr-eng` |
| `zh` | Chinese | `chi_sim` | `tesseract-ocr-chi-sim` |
| `hi` | Hindi | `hin` | `tesseract-ocr-hin` |
| `es` | Spanish | `spa` | `tesseract-ocr-spa` |
| `fr` | French | `fra` | `tesseract-ocr-fra` |
| `bn` | Bengali | `ben` | `tesseract-ocr-ben` |
| `pt` | Portuguese | `por` | `tesseract-ocr-por` |
| `ru` | Russian | `rus` | `tesseract-ocr-rus` |
| `ur` | Urdu | `urd` | `tesseract-ocr-urd` |

All at once on Debian/Ubuntu:

```sh
apt install tesseract-ocr tesseract-ocr-ara tesseract-ocr-eng \
  tesseract-ocr-chi-sim tesseract-ocr-hin tesseract-ocr-spa \
  tesseract-ocr-fra tesseract-ocr-ben tesseract-ocr-por \
  tesseract-ocr-rus tesseract-ocr-urd
```

Check what's installed with `tesseract --list-langs`.

**English is required even for Arabic-only documents.** Auto mode falls
back to English when it has nothing to go on (e.g. a fully scanned
document), so a missing `eng` pack makes those calls fail.

**If something is missing,** `/ocr-pages` returns a `503` before doing
any OCR, saying exactly what to install:

- Tesseract itself: `Tesseract is not installed on this server (or not on PATH)…`
- A language pack: `Tesseract language pack not installed on this server: chi_sim (for 'zh'). Install tesseract-ocr-chi-sim…`

A pack installed while the server is running is picked up on the next
request, without a restart.

## PaddleOCR (for `/analyze-pages` with `model: "paddle"`)

Optional: everything else works without it, and `model: "paddle"` returns
a `503` naming what to install.

### 1. Install the packages

**Development (CPU):**

```sh
python3.11 -m pip install paddlepaddle==3.2.2 "paddleocr[doc-parser]"
```

Keep `paddlepaddle` at **3.2.2**: version 3.3.0 fails on CPU with MKL-DNN
(`ConvertPirAttribute2RuntimeAttribute not support
[pir::ArrayAttribute<pir::DoubleAttribute>]`). Only move up once a newer
release fixes it.

**Production (GPU):** install `paddlepaddle-gpu` built for the server's
CUDA version instead of `paddlepaddle`. The exact command depends on the
CUDA version, so take it from PaddlePaddle's install page
(<https://www.paddlepaddle.org.cn/en/install/quick>), then:

```sh
python3.11 -m pip install "paddleocr[doc-parser]"
```

**PaddleOCR-VL (`"vl": true`)** needs `paddleocr` **3.3 or newer**
(`requirements-stable.txt` asks for it). It downloads its own models on
first use (about 2 GB, to `~/.paddlex/official_models`). On a GPU
machine, run its reading model in the `paddle-vl-server` container for
speed; see [deploy/README.md](../deploy/README.md#paddleocr-vl-server).

`[doc-parser]` matters: it adds the extra dependencies of the
document-parsing pipeline (PP-StructureV3: layout analysis) that
`/analyze-pages` uses. Plain `paddleocr` covers only
basic OCR, and creating the pipeline then fails with *"A dependency error
occurred during pipeline creation"*.

Check that PaddlePaddle works (and, on a GPU server, that it sees the
GPU):

```sh
python3.11 -c "import paddle; paddle.utils.run_check()"
```

### 2. Download the models

PaddleOCR downloads its models the first time they're used. Do it once,
ahead of time, so the first real request isn't slow and the server
doesn't need internet afterwards. From the project root, list the
languages you'll use:

```sh
python3.11 scripts/download_paddle_models.py ar en
```

This downloads the shared layout and text detection models,
plus one recognition model per script (`ar`/`ur` share one; `fr`/`es`/`pt`
share one; `en`/`zh` use the default one), with exactly the settings the
service uses. Models are stored in `~/.paddlex/official_models` of the
user who runs the command, so **run it as the same user that runs the
server**. Running it again reuses what's already there.

- **Server without internet:** run the script on a machine with
  internet, then copy `~/.paddlex/official_models` into the same place
  in the server user's home folder.
- **Hugging Face blocked or slow:** models come from Hugging Face by
  default. Set `PADDLE_PDX_MODEL_SOURCE=BOS` before running the script to
  download from PaddlePaddle's own servers instead.

### 3. Settings (`app/config.py`)

All PaddleOCR settings are plain values in `app/config.py`, in the
"PaddleOCR" section. Edit them there and restart the server; requests
don't need to pass any of them.

| Setting | Default | Meaning |
|---|---|---|
| `PADDLE_PRELOAD_LANGUAGES` | `["ar"]` | Languages whose models load in the background when the server starts, so the first request doesn't wait. `[]` = load on first use |
| `PADDLE_PRELOAD_FAST` | `False` | Also preload the fast profile's models (only if requests use `"fast": true`) |
| `PADDLE_DEFAULT_LANGUAGE` | `"ar"` | Used when a request gives no `language` and the document has no text layer |
| `PADDLE_DEVICE` | `None` | `None` = GPU 0 if available, otherwise CPU. Or `"cpu"`, `"gpu"`, `"gpu:0"` |
| `PADDLE_CPU_THREADS` | `None` | CPU threads per page on CPU. `None` = PaddleOCR's default (10). Usually best at the number of physical cores |
| `PADDLE_REC_BATCH_SIZE` | `8` | Text lines recognized per batch, in both profiles. Recognition is most of a page's time: batches of 8 were about 3x faster than one line at a time on CPU |
| `PADDLE_PROFILES` | see below | Which models the `accurate` (default) and `fast` profiles use |

**Profiles.** A request uses the `accurate` profile, or `fast` when it
sends `"fast": true`. CPU times are per call, from PaddleOCR's own
benchmarks:

| Step | `accurate` | `fast` |
|---|---|---|
| Layout | `PP-DocLayout_plus-L` (PaddleOCR default), ~0.63 s | `PP-DocLayout-M`, ~0.04 s, much less accurate regions |
| Text detection (boxes) | `PP-OCRv5_server_det` (default), ~0.38 s | `PP-OCRv5_mobile_det`, ~0.06 s, less accurate boxes (Hmean 83.8 vs 79.0) |
| Region grouping | on, ~0.51 s, better multi-column reading order | off |

Formula recognition (LaTeX) is off in both profiles: the API needs
accurate boxes and text, not math. A `None` in a profile means
PaddleOCR's own default for that step.

A model you change is downloaded on first use. Run the download script
again to fetch it ahead of time (add `--fast` for the fast profile):

```sh
python3.11 scripts/download_paddle_models.py --fast ar
```

**GPU means NVIDIA with CUDA.** PaddlePaddle's GPU support used here is
for **NVIDIA GPUs with CUDA on Linux** (`paddlepaddle-gpu`). Other GPUs
don't help:

- **macOS:** no GPU support at all, whatever the GPU (AMD Radeon, Intel
  UHD, Apple silicon). A Mac always runs PaddleOCR on CPU.
- **AMD GPUs:** only on Linux through ROCm, and only models on ROCm's
  support list; not covered by this setup.
- **Intel integrated graphics:** not supported.

On a Mac, use `"fast": true` for day-to-day development and the accurate
profile only to check box quality on a few pages. Judge production speed
on the NVIDIA GPU server.

### 4. Check

Send one request and look for the `paddle analyze_page … total=…s` log
line:

```json
{"path": "files/exam.pdf", "page_indexes": [0], "model": "paddle", "language": ["ar"]}
```

### Resources

Each loaded recognition model stays in memory for the life of the
process, together with the shared layout and text detection models. Plan for a
few GB of RAM (or GPU memory) when using several languages.

## Server resources

- **CPU.** OCR runs one Tesseract process per page in flight, up to the
  CPU count by default (`max_workers` lowers it per request). Each uses
  one CPU thread: the app sets `OMP_THREAD_LIMIT=1` unless the
  environment already sets it. Full-document analysis (`/analyze-pdf`
  over 30+ pages, `/fingerprint-pdf`) uses a separate pool of up to 4
  worker processes.
- **Memory.**
  - Each OCR page in flight holds one rendered grayscale image: about
    9 MB for an A4 page at the default 300 DPI, about 35 MB at 600 DPI.
  - `qalam` holds a whole processed document in memory while extracting.
    With `cache: true`, up to 8 processed documents stay in memory between
    calls.
- **Disk access.** The server process needs read access to the PDFs
  callers send by `path`.
- **Network.** `main.py` serves on port `8000`, on all interfaces.

### Hardware for PaddleOCR-VL (`"vl": true`)

Measured on the RTX 5070 PC (12 GB), with the `api` and
`paddle-vl-server` containers (see
[deploy/README.md](../deploy/README.md#paddleocr-vl-server)), reading the
12 test pages of `eval/` (`eval/time_vl.py`):

| | One page per request | Many pages per request |
|---|---|---|
| Time per page | 2.7–3.4 s | **1.15–1.9 s** (typically ~1.35 s) |
| 200-page book | ~10 min | **~4–5 min** |

Times vary between runs on the PC by up to ~50%.

Use while reading (one snapshot):

| | Used | Notes |
|---|---|---|
| GPU memory | 8.6 of 12.2 GB | ~3.6 GB reserved by `paddle-vl-server` (`gpu-memory-utilization: 0.3`; it needs ~2.5 GB plus cache), the rest the `api`'s models and Windows' own use of the card. At 0.5: 11.6 GB, no faster |
| GPU compute | 38% | not the limit |
| CPU | ~1.3 cores (`api` ~0.5, `paddle-vl-server` ~0.8) | |
| RAM | ~7.7 GB (`api` 4.3 GB, `paddle-vl-server` 3.4 GB) | |

Needed for this speed:

| | Minimum | Comfortable |
|---|---|---|
| GPU | 12 GB, CUDA (~9 GB used; room left for little else) | 16–24 GB |
| CPU | 4 cores | 8 cores |
| RAM | 16 GB on the machine; **9 GB at least** for the containers (WSL `memory=9GB` on the PC; below ~8 GB a container gets killed) | 32 GB |
| Disk | ~35 GB: `paddle-vl-server` image ~13 GB, `api` image, models ~4 GB | |

On AWS, `g6.xlarge` (L4 24 GB, 4 vCPU, 16 GB RAM) meets the minimum;
`g6.2xlarge` (8 vCPU, 32 GB) if the CPU turns out to be the limit. The L4
is expected to be slower per page than the RTX 5070 (its memory is about
half as fast); not yet measured.

## Adding a language

1. Add one entry to `LANGUAGE_REGISTRY` in `app/languages.py` (2-letter
   code, name, Tesseract pack, extraction model), plus its alphabet's
   Unicode ranges in `SCRIPT_RANGES` if it uses a new alphabet.
2. Install its Tesseract pack on the server.
3. Add a row to the table above.
