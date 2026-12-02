# Assumptions

Things this service takes for granted about how it's deployed and used.
The design depends on them. If one stops being true, the related
behaviour needs revisiting, and the "If this changes" notes say where to
look.

## Deployment

- **Internal use only.** The API runs on a server reachable only by
  trusted internal services. It has no authentication, no rate limits and
  no request-size limits.
  *If this changes:* add authentication and limits before exposing it
  (`main.py` currently listens on `0.0.0.0:8000`).
- **Files are already on the server's disk.** Callers send a local `path`;
  there is no upload or URL input, and `path` is not restricted to any
  folder. Any file the server process can read can be requested.
  *If this changes:* restrict `path` to an allowed base folder.
- **One server process.** `main.py` runs uvicorn with `workers=1`. The
  opt-in qalam cache and the analysis worker pool live inside that
  process.
  *If this changes:* each extra process gets its own cache and pool,
  which multiplies memory use.
- **Tesseract is installed**, with the language pack for every language
  in `LANGUAGE_REGISTRY` (`app/languages.py`); see
  [requirements.md](./requirements.md). If Tesseract or a needed pack is
  missing, `/ocr-pages` returns a 503 naming what to install.

- **PaddleOCR (optional) can download its models once**, or they're
  copied in manually on an offline server. Development runs it on CPU;
  production is expected to have a GPU.

## Workload

- **Long-running work is queued and managed outside this service.** Calls
  are synchronous and hold the HTTP request open until done. There is no
  job queue, background processing or progress reporting here, by design.
- **The same document is rarely extracted repeatedly**, so the qalam cache
  is opt-in (`cache: true`) and nothing is kept in memory by default.
- **Callers follow the recommended flow** in [workflow.md](./workflow.md):
  `/analyze-pdf` first, then `/extract-pdf` for text pages (passing each
  page's `language`) and `/ocr-pages` for scanned pages.
- **OCR pages are sent in reading order**, so neighbours in the list are
  neighbours in the document. Carrying languages forward depends on it.

## Documents

- **Mostly Arabic.** `qalam` is used only for Arabic, the language it's
  built and tested for; everything else uses `fitz`.
- **Pages rarely mix more than two languages**, and when they do, the
  languages usually use different alphabets. See
  [known-limitations.md](./known-limitations.md) for what happens
  otherwise.
- **A document's first couple of pages represent its language.** This is
  only relied on when no per-page language is available: `/extract-pdf`
  pages without a `language`, and OCR's starting guess.
- **Neighbouring pages usually share a language.** OCR's carry-forward
  relies on this to avoid retrying every page.

## API conventions

- **Pages are 0-based everywhere**, always named `page_index`
  (`page_indexes` for `/ocr-pages`' request list). Add 1 only when
  showing page numbers to people.
- **Languages are 2-letter codes everywhere** (`ar`, `en`, `zh`, …), in
  requests and responses. Tesseract pack names (`ara`, `chi_sim`) are an
  internal detail and are rejected as input.
- **Detected languages are `[{language, percent}]` arrays** on every
  endpoint, with `unknown` when there's no text to classify.

## Out of scope

- **Diacritization** (`/diacritize`, `/diacritize-all`, `/health`) is
  planned for deprecation and isn't covered by these documents.
- **Job queueing and orchestration** are handled by the calling system.
- **Deciding what parts of a page are** (questions, question groups and
  so on) is done outside this service, e.g. by an AI model in the calling
  system. `/analyze-pages` only provides the OCR lines and their
  positions as input for that step. No document content leaves the
  server.
