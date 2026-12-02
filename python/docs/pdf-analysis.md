# `POST /analyze-pdf`

Full-document, per-page analysis: classifies every page as `text`,
`scanned`, or `empty`, plus per-page language/direction, image coverage,
and optional content fingerprinting. Always covers the entire document —
there's no sampling/`max_pages` option, by design (see below).

## Example

```json
{"path": "files/book.pdf"}
```

```json
{
  "path": "files/book.pdf",
  "sha256": null,
  "metadata": {"title": null, "author": null, "producer": "Adobe InDesign", "...": "..."},
  "language": [{"language": "ar", "percent": 97.4}, {"language": "en", "percent": 2.6}],
  "direction": "rtl",
  "page_direction": "rtl",
  "page_direction_source": "inferred",
  "total_pages": 267,
  "pages_checked": 267,
  "classification": "mixed",
  "fingerprint": null,
  "pages": [
    {"page_index": 0, "text_chars": 436, "images": 2, "image_area_ratio": 1.0,
     "annotation_chars": 0, "language": [{"language": "ar", "percent": 100.0}], "direction": "rtl", "type": "text"},
    {"page_index": 1, "text_chars": 0, "images": 6, "image_area_ratio": 0.993,
     "annotation_chars": 0, "language": [{"language": "unknown", "percent": 100.0}], "direction": "ltr", "type": "scanned"}
  ]
}
```

## Page classification: `text` / `scanned` / `empty`

A page is `"text"` once `text_chars` clears a threshold (20), full stop —
image content is irrelevant at that point. **A page can have both
substantial real text and 100% image coverage at the same time** (e.g. a
full-page background/diagram alongside real body text) and still
correctly classifies as `"text"` — that's not a bug, see the `page_index: 0`
example above (`text_chars: 436`, `image_area_ratio: 1.0`, `type: "text"`).

Below the text threshold, a page is `"scanned"` if **any** image is
visible on it (`image_area_ratio > 0`), however small, and `"empty"`
only if it has no visible image at all. A book cover or title page can
carry its only text (a title, a calligraphy heading) inside images, and
calling it `"empty"` would keep it from ever reaching OCR. The cost is an
occasional OCR call on a page whose images are pure decoration (a logo,
a border), which just returns little or no text.

Only images actually **drawn on the page** count, clipped to the page
edges. The `images` field is a different count: every image listed in
the page's resources, which some PDFs share across all pages. That's why
a page can show `images: 8` and still be `"empty"` if none of them is
actually drawn on it.

`image_area_ratio` is `null`, not `0.0`, on every `"text"`-classified page
— deliberately, because `classify_page` never looks at it once the text
threshold clears, so computing it would be pure wasted work. On a
267-page document this specific skip cut total runtime by ~40%. `null`
here means "not computed," not "no images on this page."

`annotation_chars` is a separate, narrower check: PDF annotations (e.g. a
FreeText overlay added by an editor) live outside the main content
stream, so a page can show real, selectable text in a viewer while
scoring **0 on both** `text_chars` and `annotation_chars` if that text is
neither painted glyphs nor an annotation — i.e. it's a scanned image that
only *looks* like text. This is exactly how we distinguished a genuinely
scanned page from a real extraction gap during development: if a page a
viewer shows text on has `text_chars: 0`, `annotation_chars: 0`, and a
high `image_area_ratio`, there is no digital text anywhere on it — only
real OCR (see [ocr.md](./ocr.md)) can recover anything from it.

`classification` (document-level) rolls up all pages' types, **ignoring
any page classified `"empty"` entirely** — `"scanned"` or `"text"` only
if every non-empty page agrees, `"mixed"` otherwise, `"empty"` only if
every page was empty.

## Language and direction

Both are computed **per page**, from that page's own text — not a single
document-wide sample — so a document with a different-language preface
or appendix doesn't get everything mislabeled as the majority language.

`language` is a `[{language, percent}]` array, the same shape `/ocr-pages`
uses. A page normally has one entry. It gets a second entry only when a
clearly different script is substantially present (e.g. Arabic + Chinese
on one page). Two languages sharing a script, like English + French,
can't be told apart this way.

The top-level `language` combines every page's array, weighted by
`text_chars` so near-blank pages barely count, sorted largest share first.
`"unknown"` is dropped unless nothing else was detected. Top-level
`direction` is a majority vote across pages. Both come from
`app/languages.py`'s `summarize_languages`, not a reclassification of
concatenated text.

To have `/extract-pdf`'s `model: "auto"` decide from exactly the pages
you're extracting, pass each page's `language` array back to it through
its `pages` field (see [extract-pdf.md](./extract-pdf.md#pages-page-selection-plus-per-page-language-hints)).

`page_direction` is a different concept from `direction`: it's which way
*pages* should physically turn/flip (book binding direction), not which
way *text* flows within a line. `page_direction_source` tells you whether
that came from the PDF's own declared `/ViewerPreferences /Direction` (`"declared"`
— rare in practice; most real-world PDFs never set this) or was inferred
from the detected text direction (`"inferred"` — the common case).

## `include_hash` / `sha256`

A SHA-256 of the **raw file bytes**, streamed in chunks (so memory stays
flat regardless of file size). This is the one part of this endpoint
whose cost scales with file size, not page count — opt-in for that
reason. Important: this hash changes if the file's metadata/producer/
timestamps change, even with byte-identical visual content — it answers
"is this the exact same file," not "is this the same document." For the
latter, see `fingerprint` below and [fingerprint-pdf.md](./fingerprint-pdf.md).

## `include_fingerprint`

Attaches a `fingerprint` to each page — `sha256` of the page's raw
extracted text if it's a `"text"` page, `sha256` of its raw embedded image
bytes if `"scanned"`, a fixed constant if `"empty"`. The per-page token is
cheap to add (it reuses text/data already extracted for classification)
and uses the exact same algorithm as [`/fingerprint-pdf`](./fingerprint-pdf.md)
(both import from `app/content_token.py`), so a token from either endpoint
is directly comparable.

The document-level `fingerprint` (`sha256` of every page's own
`fingerprint`, concatenated in order) is always non-null when this flag
is set — guaranteed, since this endpoint always covers every page
(`pages_checked === total_pages` is a structural invariant here, not
something that can vary per call).

Deliberately **not** run through `clean_text()` for the text-page case —
that cleaning pipeline is still being actively tuned in this project, and
any future change to it would silently shift every previously-computed
token. The fingerprint depends only on `fitz`'s raw extraction output,
never on anything in this codebase that's still moving.

## Performance notes

- Above ~30 pages, this endpoint parallelizes across worker processes
  using a persistent pool — see [README.md](./README.md#parallelism)
  for why this is processes (not threads) and why the first call after a
  restart is slow while every later one is fast.
- `max_workers` lets you override the worker count, but doing so spins up
  a separate one-off pool (paying the cold-start cost again) rather than
  resizing the persistent one.
- There's no `max_pages`/sampling option — this endpoint's entire purpose
  is complete, reliable per-page coverage (e.g. for the workflow in
  [workflow.md](./workflow.md), which needs every page classified to
  split work correctly between `/extract-pdf` and `/ocr-pages`). If you
  only want a quick peek at what kind of document something is without
  processing every page, that's a different, lighter-weight need this
  endpoint isn't optimized for.
