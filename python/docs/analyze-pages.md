# `POST /analyze-pages`

OCRs pages and returns their text as **parts**, each with its **lines**
and their positions on the page. It's the first step of page analysis: the output is meant as input for a
separate step, outside this service, that decides what each part of the
page is (questions, question groups, and so on).

Two models are available, chosen with `model`:

| | `"tesseract"` (default) | `"paddle"` |
|---|---|---|
| Engine | Tesseract, the same OCR as [`/ocr-pages`](./ocr.md) | PaddleOCR (PP-StructureV3): a layout model plus neural text detection and recognition |
| Parts | Tesseract paragraphs, from spacing | **Layout regions** found by a trained model, each with a `label` (`text`, `paragraph_title`, `formula`, `table`, `header`, …) |
| Boxes | Good on clean, simple pages | More accurate, especially on complex layouts (columns, tables, mixed sizes, noisy scans) |
| Math | Read as plain text, poorly | Read as plain text (no LaTeX); stacked fractions come back digit by digit |
| Languages | All 10 supported, several per page | One script per request: `ar`, `ur`, `en`, `zh`, `fr`, `es`, `pt`, `ru`, `hi` |
| Speed | Faster; pages in parallel | Slower; pages one at a time. Much faster on a GPU |
| Setup | Tesseract | PaddleOCR installed, models downloaded once (see [requirements.md](./requirements.md#paddleocr-for-analyze-pages-with-model-paddle)) |

## Example

```json
{"path": "files/exam.pdf", "page_indexes": [0]}
```

The example response below is from `"tesseract"`. See
[The `paddle` model](#the-paddle-model) for its differences.

```json
{
  "path": "files/exam.pdf",
  "pages": [
    {
      "page_index": 0,
      "page_width": 595.2,
      "page_height": 841.9,
      "language": [{"language": "ar", "percent": 100.0}],
      "ocr_languages": ["ar"],
      "parts": [
        {
          "id": "p1", "block": 3, "paragraph": 1,
          "content": "1- ما ناتج 2+2؟\nأ) 3 ب) 4",
          "dir": "rtl", "confidence": 88.9,
          "coordinates": {"x": 336.0, "y": 96.0, "width": 180.0, "height": 24.0},
          "lines": [
            {"id": "l1", "content": "1- ما ناتج 2+2؟", "confidence": 88.2, "dir": "rtl",
             "coordinates": {"x": 336.0, "y": 96.0, "width": 180.0, "height": 9.6}},
            {"id": "l2", "content": "أ) 3 ب) 4", "confidence": 89.6, "dir": "rtl",
             "coordinates": {"x": 336.0, "y": 110.4, "width": 180.0, "height": 9.6}}
          ]
        }
      ]
    }
  ]
}
```

## Request

| Field | Default | Meaning |
|---|---|---|
| `path` | required | PDF on the server's disk |
| `model` | `"tesseract"` | `"tesseract"` or `"paddle"` |
| `markers` | `false` | `paddle` only: question markers mode, see [`marker`](#the-paddle-model). Tuned to the book designs tested, so opt-in. Sending it with `tesseract` is a 422 |
| `fast` | `false` | `paddle` only: lighter models, several times faster on CPU, less accurate regions and boxes. Sending it with `tesseract` is a 422 |
| `vl` | `false` | `paddle` only: read with PaddleOCR-VL instead of PP-StructureV3, see [PaddleOCR-VL](#paddleocr-vl-vl-true). Not with `fast` or `markers` (422). Echoed in the response |
| `rtl_order` | `false` | Fix right-to-left pages read left column first, see [Right-to-left order](#right-to-left-order-rtl_order-true). Any model. Echoed in the response |
| `page_indexes` | required | 0-based pages, processed and returned in this order |
| `language` | auto | 2-letter codes for OCR, e.g. `["ar"]`. With `paddle`, only the first code is used |
| `dpi` | `300` | OCR render resolution, 72–600. Coordinates don't depend on it |
| `max_workers` | CPU count | Pages OCR'd at once. `tesseract` only |
| `coordinates_dpi` | none | Units of every box and of `page_width`/`page_height`. Omitted: PDF points (1/72 inch). A number (1–1200): pixels of the page rendered at that dpi, e.g. `96` to draw boxes directly on 96-dpi page images. Echoed in the response. Unrelated to `dpi` |
| `group_lines` | `true` | `false`: no grouping, every line is a part of its own, with no `lines` array. See [One line per part](#one-line-per-part). Echoed in the response. Any model |

## Response

Per page:

| Field | Meaning |
|---|---|
| `page_width`, `page_height` | Page size in **PDF points** (1/72 inch), the same units as every box |
| `ocr_languages` (paddle) | The one language whose recognition model was used |
| `language` | What the OCR'd text contains, as `[{language, percent}]` |
| `ocr_languages` | 2-letter codes Tesseract ran with for this page |
| `parts` | In reading order. Empty for a page with no recognized text |

### Parts

A part is **one Tesseract paragraph**: lines laid out together on the
page, separated from other text by spacing. It's layout only. It doesn't
say whether a part is a question, a heading or anything else; that's for
the next step, outside this service. On exam pages a part is often one
question with its answer choices, but not always: see
[known-limitations.md](./known-limitations.md#parts-follow-layout-not-meaning).

| Field | Meaning |
|---|---|
| `id` | `p0`, `p1`, … unique within the page, in reading order |
| `block`, `paragraph` | Tesseract's block and paragraph numbers (from 1 per page). A block can hold several paragraphs, so parts sharing a `block` can be merged if a coarser grouping fits your pages better |
| `content` | The part's lines joined with `\n` |
| `dir` | `rtl` or `ltr`, from the part's text |
| `confidence` | Average of its lines' confidence |
| `coordinates` | Box around all of the part's lines |
| `lines` | The part's lines, in reading order |

### Lines

| Field | Meaning |
|---|---|
| `id` | `l0`, `l1`, … unique within the **page** (not just the part), in reading order |
| `content` | The line's text, cleaned (bidi marks and other invisible characters removed) |
| `confidence` | Average word confidence from Tesseract, 0–100. Low values flag lines likely misread |
| `dir` | `rtl` or `ltr`, from the line's text |
| `coordinates` | `{x, y, width, height}` |

**Coordinates** are in PDF points from the page's **top-left** corner:
`x` to the right, `y` down. They don't depend on the OCR `dpi`. To draw
on an image rendered at some DPI, multiply by `dpi / 72`.

## The `paddle` model

```json
{"path": "files/exam.pdf", "page_indexes": [0], "model": "paddle"}
```

The response has the same shape (pages → parts → lines → boxes in PDF
points) and adds `"model": "paddle"` and `"fast"` at the top.

**Speed:** the default (accurate) profile favours accurate boxes and
regions. Add `"fast": true` for lighter models when speed matters more.
Which models each profile uses is set in `app/config.py`; see
[requirements.md](./requirements.md#3-settings-appconfigpy). Differences in each part:

- **`label`** instead of `block`/`paragraph`: the layout region's type,
  such as `text`, `paragraph_title`, `doc_title`, `formula`, `table`,
  `image`, `header`, `footer`, `number`. It's what the layout model
  sees, which helps, but it isn't "question" vs "group": that's still
  the next step's job.
- **`coordinates`** covers the layout region **and** all its lines. The
  region alone can be slightly tighter than its text (seen on titles), so
  the part's box is widened to always contain every line it holds.
- **Question numbers, by default:** a number or single letter the layout
  put in a part of its own (`8`, `٢٢`, `(ب)`) is merged into the question
  it starts: it becomes that part's first line, in its `content`, and the
  part's box covers both. It's merged when it sits at the start of the
  question's first row (its right side for Arabic, within 1.5× its
  height). Nothing is split, and `marker` is always `null`. This relies
  only on position and the number's shape, so it holds for any design.
- **`marker`, with `"markers": true` only:** a question's number or
  letter, kept out of `content`: a line with its own `content`,
  `confidence` and box, or `null`. Tuned to the designs tested (red
  number badges in the ministry math books, `2.` / `A.` in the English
  books); on other designs it can miss questions or split wrongly.
  - **Coloured badges** (a number in a filled coloured circle) are found
    in the page image, not taken from the OCR: filled, roughly round,
    with a solid rim (so a large coloured digit isn't one). Each badge
    **starts a question part**: a layout region holding several badges
    (e.g. a grid of exercises) is split into one part per badge, plus a
    part for any
    lines above the first badge (an instruction, a section label). A
    question part holds the lines from its badge's row down to the next
    badge row, between its badge and the next badge along the row. OCR
    lines that are just a misread badge are dropped; lines that ran into a
    badge are cut at it. The badge's value is PaddleOCR's own reading of
    it when there is one (with its `confidence`), otherwise Tesseract's,
    digits only (`confidence` `null`).
  - **Markers written as text** at the start of a line: a number or a
    single letter followed by `.`, `)` or `-` and a space (`2. A: Where`,
    `A. Complete…`, `١- ما ناتج`, `(أ) اختر`). The prefix is split off
    as the marker, boxed from the page image up to the first word gap,
    and starts a question part like a badge does. A colon isn't a marker
    separator, so speaker labels (`A: Where`) stay text.
  - **Plain markers:** a short OCR line that looks like a number or a
    single letter (`8`, `٢٢`, `(ب)`) becomes the marker of the part it
    starts: the first line in a part with more text on that row, or a
    part of its own at the start of another part's first row (its right
    side for Arabic, within 1.5× its height).

  A marker's **place is reliable, its value isn't**: digits in badges are
  often misread, or empty. A part with a marker has `content` and
  `confidence` from its own lines only. Its `coordinates` cover what's
  printed between its marker and the next one, measured in the page image
  (the next marker along the row, down to the next row of markers):
  digits the OCR missed, such as a fraction's denominator, are inside the
  box even though they're not in `content`. The marker itself is outside
  it, with its own box. Tables are never split and never get one.
- **Formula parts:** a region labeled `formula` holds its OCR lines
  like any other part. There's no LaTeX: this API is for accurate boxes
  and text, and formula recognition is turned off.
- **Order:** parts follow the layout model's reading order. Regions
  without one (headers, footers) and lines outside every region are
  placed where they sit on the page: after the last ordered region that
  starts above them, row by row, right to left within a row. Inside a
  part, lines go top to bottom and, within a row, right to left for
  Arabic.
- **No text is lost:** an OCR line outside every layout region comes back
  as its own `text` part.
- **Noise is dropped:** a line less than 0.45× the page's median line
  height **and** below 70 confidence (a stray diacritic or speck read as
  `س` or `E`) is left out.
- `confidence` is the recognizer's score scaled to 0–100, like
  Tesseract's, but the two models' scores aren't comparable to each other.

**Language:** PaddleOCR reads one script per model, so a request uses
the model for its **first** language (`ar` and `ur` share the Arabic
model; `fr`, `es`, `pt` the Latin one; `en` and `zh` the default one).
Without `language`, it's taken from the document's text layer, and a
fully scanned document defaults to Arabic (configurable, see
requirements.md). Text in another script on the same page, such as
English words on an Arabic page, is read poorly. Bengali isn't
supported (400).

**First use:** each recognition model loads the first time a request
needs it, which takes some seconds (plus a one-time download). After
that it stays loaded.

## PaddleOCR-VL (`"vl": true`)

```json
{"path": "files/exam.pdf", "page_indexes": [0], "model": "paddle", "vl": true}
```

PaddleOCR-VL finds the page's blocks with a layout model that also
predicts their reading order, then reads each whole block with a small
vision-language model (0.9B). It reads text in context instead of line
by line.

On 12 test pages from two Arabic textbooks (math and science), it found
about 80% of the expected words with reading order right 83% of the
time. It doesn't find questions or their parents: like the other
models, it returns layout only.

Differences from the default `paddle`:

- **One box per block, no line boxes.** Each part has a single line
  holding the whole block (same text and box). `group_lines: false`
  changes nothing.
- **`label`** is PaddleOCR-VL's block type (`text`, `paragraph_title`,
  `table`, `formula`, `image`, `header`, `footer`, `number`, …). Image
  blocks with no text are left out.
- **Tables** come back as rows of `cell | cell`, one row per line.
  **Formulas** come back as plain text, not LaTeX: `\frac{a}{b}` becomes
  `a/b`, `\sqrt{x}` becomes `√x`.
- **`confidence`** and **`marker`** are always `null`; `ocr_languages`
  is `[]` (one model reads every language).
- **`language` in the request is ignored** (still validated: an
  unsupported code is a 422). Each page's `language` in the response is
  still detected from the text read.
- **Small blocks:** the layout model keeps boxes scoring 0.2 or more
  (`PADDLE_VL_LAYOUT_THRESHOLD`; PaddleOCR-VL's default is about 0.3),
  and every block is read, headers, footers and page numbers included
  (PaddleOCR-VL skips those by default). On the test pages: words read
  78% to 81%.
- **`dpi`** is capped so the page's longest side is at most 2200 pixels
  (`PADDLE_VL_MAX_SIDE` in `app/config.py`): about 188 dpi for A4, less
  for larger pages. A higher `dpi` (the default 300 included) changes
  nothing; a lower one is faster but reads small text and fractions
  worse (untested). `coordinates_dpi` works as with the other models.
- It can occasionally skip a block's text or repeat it.

**Speed:** with the `paddle-vl-server` container (vLLM, see
[deploy/README.md](../deploy/README.md#paddleocr-vl-server)), about 3 s
per page on an RTX 5070 one page per request, and about **1.5 s per
page when a request has many pages**: the server then reads the blocks
of several pages at once. Send 8 or more `page_indexes` per request
when you can (the output is the same). Pages go to PaddleOCR-VL 8 at a
time, with up to 32 blocks at once (`PADDLE_VL_PAGES_PER_CALL`,
`PADDLE_VL_MAX_CONCURRENCY` in `app/config.py`, also settable as
environment variables). Without it (`PADDLE_VL_SERVER_URL` unset),
Paddle's built-in engine reads the blocks: about 2 minutes per page.
The first request after the API starts also loads the models (several
seconds). A mild repetition penalty and a cap of 1024 tokens per block
stop the model when it loops on a block (`PADDLE_VL_REPETITION_PENALTY`,
`PADDLE_VL_MAX_NEW_TOKENS` in `app/config.py`).

It runs in a helper process, behind the same GPU lock as `paddle`, so
the two never run at once.

## Right-to-left order (`"rtl_order": true`)

The layout models sometimes read a two-column Arabic page **left column
first** (seen most with PaddleOCR-VL, `"vl": true`). With
`"rtl_order": true`, such pages are re-sorted from the parts' positions
alone: bands top to bottom, columns right to
left (recursive XY-cut), headers first, footers last.

It only touches a page whose text is right to left and whose order shows
the left-column-first sign: a part followed by one wholly to its right
that starts well above it (5% of the page's height or more). Other pages
keep the model's order. Any model; part ids and line ids are renumbered
in the new order.

With PaddleOCR-VL on the 12 test pages (`eval/`), page text in reading order improved on
average (65% to 68%), a lot on two-column text pages (one science page
24% to 83%), but two math pages with grids of exercises got worse (83%
to 60%, 52% to 35%): once a page is re-sorted, all of it is. Hence
opt-in: use it for books with flowing two-column text. Not yet measured
with the other models (`eval/run_analyze_pages.py --rtl-order`).

## One line per part

With `"group_lines": false`, every line comes back as a part of its own,
in reading order, for the smallest and most precise boxes:

```json
{"path": "files/exam.pdf", "page_indexes": [0], "model": "paddle", "group_lines": false}
```

- Each part is one line: its `content`, `dir`, `confidence` and
  `coordinates` are the line's. Parts have **no `lines` array**, so line
  ids (`l0`, ...) don't appear; part ids (`p0`, ...) are renumbered.
- Each part keeps the fields of the part its line came from (`label` for
  `paddle`, `block` and `paragraph` for `tesseract`), so lines that were
  grouped together can still be told apart.
- With `markers: true`, a part's `marker` stays on its first line's part;
  the other lines' parts have `marker: null`.
- A line is the smallest unit the OCR returns with its own box: there is
  no word-level option.

## Checking boxes visually

To see whether the boxes fit the text, save a response to a file and
draw it onto the PDF:

```sh
python3.11 scripts/draw_boxes.py response.json path/to/file.pdf
```

It writes `page-<index>-boxes.png` per page next to the response file:
parts in blue (with id and label), lines in red. Works for both models.

## Errors

Same as `/ocr-pages`: `404` file not found, `400` page index out of
range (or, with `paddle`, an unsupported language), `422` invalid request
(e.g. an unsupported language code), `503` Tesseract or a needed language
pack missing, or with `paddle`, PaddleOCR not installed or its models
not loadable. With `"vl": true`, also a `503` when PaddleOCR is older
than 3.3 (no PaddleOCR-VL) or `paddle-vl-server` isn't reachable
(`Connection error`: it's still starting, or keeps restarting; see its
logs). The message says what to fix.

## Limits

See [known-limitations.md](./known-limitations.md#page-analysis-analyze-pages).
