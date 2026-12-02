# Arabic Tashkeel API

FastAPI service for two things: Arabic diacritization (the original purpose)
and a PDF processing toolkit (extraction, analysis, fingerprinting, OCR)
that grew around it.

TypeScript types for every request/response shape: [`types.ts`](./types.ts).

Putting several endpoints together to actually get text out of an unknown
PDF (real extraction where possible, OCR only where needed): see
[workflow.md](./workflow.md).

What the server needs installed: [requirements.md](./requirements.md).
Running it locally in Docker (recommended on a Mac for PaddleOCR speed):
[development.md](./development.md).
What the service takes for granted about deployment and usage:
[assumptions.md](./assumptions.md). Accepted limits and their
workarounds: [known-limitations.md](./known-limitations.md).

## Endpoints

| Endpoint | Purpose | Docs |
|---|---|---|
| `GET /health` | Model load status | [diacritization.md](./diacritization.md) |
| `POST /diacritize` | Add diacritics, chosen models | [diacritization.md](./diacritization.md) |
| `POST /diacritize-all` | Add diacritics, always all models | [diacritization.md](./diacritization.md) |
| `POST /extract-pdf` | Extract page text | [extract-pdf.md](./extract-pdf.md) |
| `POST /analyze-pdf` | Classify every page: text/scanned/empty | [pdf-analysis.md](./pdf-analysis.md) |
| `POST /fingerprint-pdf` | Content-based duplicate detection | [fingerprint-pdf.md](./fingerprint-pdf.md) |
| `POST /ocr-pages` | OCR one or more pages | [ocr.md](./ocr.md) |
| `POST /analyze-pages` | OCR pages into parts and lines with their positions, for page-layout analysis (Tesseract or PaddleOCR) | [analyze-pages.md](./analyze-pages.md) |

## Cross-cutting concerns

These apply to several endpoints at once — documented once here rather than
repeated per file.

### `qalam` vs `fitz` — two extraction backends, not interchangeable

- **`qalam`** is purpose-built for Arabic: correct logical reading order,
  ligature folding, and (internally) an honest per-page reliability
  judgment instead of silently returning garbage on a page it distrusts
  — this app doesn't surface that judgment via the API though, since it
  only ever exists for `qalam` and would be confusingly absent for every
  other language this API supports; use `/analyze-pdf`'s per-page `type`
  instead; it's model-agnostic and covers the same practical need. It is
  **only** ever selected for Arabic — not for Urdu, despite sharing
  Arabic's script, because qalam's own docs don't claim support beyond
  Arabic specifically, and nothing here has verified it on other
  languages.
- **`fitz`** (PyMuPDF) is the general-purpose fallback for every other
  language. It has no equivalent internal reliability signal and no
  special handling for complex scripts.
- **`qalam.Document()` is eager**: it analyzes the *entire* document at
  construction time, regardless of which pages you actually request
  afterward. There is no way to limit this at the library level. A fresh,
  never-seen file can take 10+ seconds on a few hundred pages before any
  text comes back — this is inherent to the library, not something this
  API can optimize away.
- `/extract-pdf` can keep the processed `qalam.Document` in memory
  between calls, but only when the caller sends `cache: true`. It's off
  by default, because extracting the same file over several calls is
  uncommon and the cache holds memory. When used, entries are keyed by
  `(path, mtime, size)` (so a replaced file at the same path correctly
  invalidates) and bounded to 8 entries LRU. Later calls on the same,
  unchanged file are near-instant. A call with `cache: false` still
  reuses an entry a `cache: true` call left behind, but never stores a
  new one.

### Language detection

- Real language identification (not just "Arabic or not") via `py3langid`,
  restricted to the ten languages in `app/languages.py`'s registry
  (Arabic, English, Chinese, Hindi, Spanish, French, Bengali, Portuguese,
  Russian, Urdu — chosen as the top 10 most-spoken globally). Adding
  language #11 is one new registry entry, not a multi-file change.
- RTL/LTR direction is **not** a per-language lookup table — it's computed
  from Unicode's own bidirectional character property on whatever text is
  actually present. This is why Urdu (Arabic script) correctly reports
  `rtl` without needing its own entry in any direction table, and why it
  generalizes to any future RTL script automatically.
- Mixed-script detection (used by OCR to build a combined Tesseract
  language string like `"ara+chi_sim"`) can only detect a mix of two
  *different scripts*. It cannot detect two languages sharing one script
  (English+French, both Latin) — that case has no character-level signal
  to go on; only an explicit `language` list on `/ocr-pages` (e.g.
  `["en", "fr"]`) covers it. See [ocr.md](./ocr.md).

### Parallelism

Applies to `/analyze-pdf` and `/fingerprint-pdf`.

- Large page counts are split across **separate OS processes**, not
  threads — PyMuPDF's own documentation says it does not support being
  used from multiple threads, even with separate `Document` instances
  (an internal shared cache in the underlying MuPDF library), and warns
  this can corrupt results or crash the process. Processes are the only
  safe option.
- Worker processes are started with Python's `"spawn"` method (not the
  Linux default `"fork"`) specifically because this app's main process
  already has `torch`'s own native threads running — forking a
  multi-threaded process is a classic deadlock hazard.
- The worker pool is **persistent**, created once on first use and reused
  across every later call with the default worker count. This matters a
  lot: a fresh pool's workers each have to cold-import `pymupdf`, `qalam`,
  `py3langid`, and `ftfy` before doing any work, which cost several
  seconds *by itself* — recreating the pool per request made small
  requests dramatically slower than not parallelizing at all. Expect the
  **first** call after a server restart to be slow (one-time warm-up);
  every call after that should land close to the slowest individual
  chunk's time.
- Passing an explicit `max_workers` spins up a separate, one-off pool
  instead (since a running pool can't be resized) — fine for a one-off
  experiment, but it pays that cold-start cost again.
- `/analyze-pdf` only parallelizes above ~30 pages; below that,
  process-spawn overhead isn't worth it even with a warm pool and it runs
  sequentially in-process.

### Logging

All of this app's loggers live under the `"app"` namespace (`app.pdf`,
`app.ocr`, etc.) and are configured once in `app/api.py`, independent of
however the host process (uvicorn or otherwise) configures its own
logging. Default level is `INFO`. Two things worth knowing:

- Every extraction/analysis/fingerprint/OCR call logs a timing breakdown
  at `INFO` — useful for diagnosing slow requests, not actionable
  warnings.
- `/ocr-pages` logs the **full extracted text** of every page it
  processes, but at `DEBUG` specifically (not visible at the default `INFO`
  level) — it's both verbose and a potential sensitive-content concern if
  OCR'd material is ever private. Set the `"app"` logger to `DEBUG`
  explicitly if you need to see it.

### Error shapes

Every endpoint uses the same error conventions: `404` with
`{"detail": "File not found: <path>"}` for a missing file, `400` for bad
input values (e.g. an out-of-range page index), `503` specifically from
the OCR endpoints if Tesseract or a needed language pack isn't installed
on the server (the message names what to install), and the
standard FastAPI `422` for a request body that fails schema validation
before any endpoint code runs. See `ErrorResponse` /
`ValidationErrorResponse` in [`types.ts`](./types.ts).
