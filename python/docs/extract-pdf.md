# `POST /extract-pdf`

Extracts plain text from specific pages (or the whole document) of a PDF.

```json
{
  "path": "files/book.pdf",
  "pages": [
    {"page_index": 0},
    {"page_index": 5, "language": [{"language": "ar", "percent": 100.0}]},
    {"page_index": 17, "language": [{"language": "ar", "percent": 72.3}, {"language": "zh", "percent": 27.7}]}
  ]
}
```

```json
{
  "path": "files/book.pdf",
  "model": "mixed",
  "pages": [
    {"page_index": 0,  "model": "qalam", "model_source": "sample",        "text": "..."},
    {"page_index": 5,  "model": "qalam", "model_source": "page_language", "text": "..."},
    {"page_index": 17, "model": "qalam", "model_source": "page_language", "text": "..."}
  ]
}
```

## Page selection

`pages` is a list of `{page_index, language?}` objects. Pages are
processed and returned **in the order you give them**: not sorted,
duplicates allowed. Omit `pages` entirely to extract the whole document.

- `page_index` is 0-based, like everywhere in this API, so copy it
  straight from [`/analyze-pdf`](./pdf-analysis.md)'s `page_index`.
- `language` is optional: that page's `[{language, percent}]` array
  **exactly as `/analyze-pdf` returned it**. It's used only to choose the
  model when `model` is `"auto"` (see below).

There's no `start`/`end` range parameter. For a contiguous range, build
the list client-side. That's deliberate: it supports non-contiguous
requests (e.g. "exactly the pages `/analyze-pdf` flagged as text")
without forcing a range shape that doesn't fit them.

## `model`: `"qalam"` | `"fitz"` | `"markitdown"` | `"auto"` (default `"auto"`)

The model is chosen **per page**, and each page in the response reports
its own `model` and `model_source`:

- **Explicit `"qalam"`, `"fitz"` or `"markitdown"`** applies to every page
  (`model_source: "request"`), even pages that carry a `language`.
- **`"auto"` with a `language` on the page** (`model_source:
  "page_language"`): `qalam` if that page's largest language is Arabic,
  `fitz` otherwise.
- **`"auto"` without a `language` on the page** (`model_source:
  "sample"`): uses one guess for the whole call, from language detection
  on the document's first couple of pages. That guess can be wrong for
  pages far from the start, which is why sending each page's `language`
  is better. The sample is only read if at least one page needs it.
- Omitting `pages` (the whole document) always uses one model for every
  page, from `model` or the sample.

So one call can mix backends: Arabic pages go through `qalam` and the
rest through `fitz`. Pages are grouped by model, each group is extracted
in one pass, and the results are put back in your original order.
`qalam` still processes the entire document when it's used at all, but
only once per call. Every `page_index` is validated before any
extraction starts.

### `"markitdown"`

Microsoft's [MarkItDown](https://github.com/microsoft/markitdown): the
page's text layer converted to Markdown (headings, lists, and tables
where it can tell them apart). Like `fitz`, it reads the PDF's text
layer only: no OCR (scanned pages come back empty) and no Arabic repair.
`"auto"` never picks it.

**Not usable for Arabic** (tested on the science book): lines come back
reversed and in presentation-form letters (`ﻢﺴﳉا` for `الجسم`), bold
terms are dropped, and vertical side text comes out one letter per
line. It reads PDFs through pdfminer, which does no Arabic handling.
Use `qalam` or `fitz` for Arabic; `markitdown` is only worth trying on
other languages, for its Markdown headings and lists. Each page is copied into a one-page PDF and
converted on its own, so it's slower than `fitz`. Needs the
`markitdown[pdf]` package; without it the request is a `503` naming
what to install.

## `cache` (default `false`)

`qalam` processes the whole document on every call (10+ seconds for a
few hundred pages). Send `cache: true` when you'll extract from the same
file over several calls: the processed document is kept in memory (up to
8 files, least recently used dropped first), so later calls on that
unchanged file are near-instant. Leave it off for one-off extractions,
so nothing is held in memory. It has no effect on `fitz` pages.

The top-level `model` is the single model used, or `"mixed"` if pages
used different ones.
- See [README.md](./README.md#qalam-vs-fitz--two-extraction-backends-not-interchangeable)
  for why these two backends behave very differently and aren't
  interchangeable quality-wise.

## `clean` (default `true`)

Runs extracted text through `clean_text()` (`app/text_cleaning.py`), which
fixes a specific set of real-world PDF extraction artifacts:

- Unicode encoding problems (mojibake) via `ftfy`.
- Zero-width/invisible formatting characters (BOM, ZWSP, ZWNJ, ZWJ, word
  joiner, and the LRM/RLM/ALM bidi control marks — the latter three
  specifically because Tesseract's OCR output emits them, see
  [ocr.md](./ocr.md)).
- The Unicode replacement character (`�`) — dropped, not "fixed," since it
  marks an unmappable glyph (often an icon/figure marker) with nothing
  recoverable.
- **"Fake-bold" letter stuttering**: some PDFs simulate bold Arabic text
  by drawing each glyph's strokes multiple times, which extracts as the
  same letter/diacritic repeated 3+ times in a row (`"إإإذذذااا"` for
  `"إذا"`). Collapsed back to a single occurrence — but only for runs of
  **3 or more**, deliberately, so a genuine double letter (e.g. the real
  double-lām in `"الله"`) is never touched.

What it deliberately does **not** fix: garbled text from a PDF's broken
font encoding (seen in practice on chart/axis-label text using a custom
symbolic font with no `ToUnicode` CMap) — there's no recoverable mapping
without the font's actual glyph table, so this is left as-is rather than
guessed at.

## An empty `text` is ambiguous on its own

A page can come back with `text: ""` for two very different reasons: a
genuinely blank page, or a page the extraction backend couldn't get
anything reliable out of. `/extract-pdf` doesn't tell you which — use
[`/analyze-pdf`](./pdf-analysis.md)'s per-page `type` field instead
(`"scanned"` means there's a real page there with no usable text layer)
to tell the two apart, and feed exactly those page indices into
[`/ocr-pages`](./ocr.md) if you need real text from them. See
[workflow.md](./workflow.md) for the full recommended flow.

(`qalam` does expose its own per-page reliability judgment internally —
a `verdict`/`confidence`/`reasons` signal — but it isn't surfaced here:
it only exists for `qalam`, so it would always come back empty/`null`
for every other language this API supports, which was more likely to
confuse than help. `/analyze-pdf`'s `type` field is model-agnostic and
covers the same practical need.)

## `detect_language` (default `false`)

Attaches `language` (a `[{language, percent}]` array, the same shape as
`/analyze-pdf` and `/ocr-pages`) and `direction` to each page, computed
from **that page's own extracted text**, not a single document-wide guess.
The response also gets top-level `language`/`direction` fields: the pages'
breakdowns combined and weighted by character count (largest share first),
plus a majority vote for direction. This is not a reclassification of all the text
concatenated together (which can give a misleading answer for a
mixed-language document that neither individual page actually matches).

This is independent of `model: "auto"` resolution, which has to happen
before extraction starts (from `pages` hints or an upfront sample), for
the reason explained above.

## `inspect` (default `false`)

Attaches a diagnostic report to each page, flagging genuinely suspicious
characters that survived cleaning: the Unicode replacement character,
private-use characters, surrogate characters, or unexpected control
characters. This is a different, narrower check than `clean_text()` — it
flags problems it finds, it doesn't try to fix anything.

```json
{"has_issues": true, "issue_count": 1, "issues": [
  {"index": 42, "character": "'\\ufffd'", "codepoint": "U+FFFD",
   "reason": "Unicode replacement character", "context": "...surrounding text..."}
]}
```
