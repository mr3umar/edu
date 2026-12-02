# `POST /ocr-pages`

Real OCR (via Tesseract) for pages that genuinely have no digital text
layer — confirmed scanned pages where neither `qalam` nor `fitz` found
anything to extract (see `/analyze-pdf`'s `type: "scanned"`; see
[workflow.md](./workflow.md) for how to get there from an unknown PDF).
This is a fundamentally different operation from text extraction: it
renders the page to an image and reads pixels, rather than reading
encoded text from the PDF.

One call handles one or many pages — `page_indexes` takes a list even
for a single page (`[214]`), sharing one open document handle across all
of them instead of reopening the file per page.

## Example

```json
{"path": "files/book.pdf", "page_indexes": [214]}
```

```json
{
  "path": "files/book.pdf",
  "pages": [
    {
      "page_index": 214,
      "dpi": 300,
      "language": [{"language": "ar", "percent": 100.0}],
      "ocr_languages": ["ar"],
      "retried": false,
      "text": "...",
      "text_chars": 1420
    }
  ]
}
```

A mixed-script page comes back with more than one entry:

```json
"language": [
  {"language": "ar", "percent": 59.6},
  {"language": "zh", "percent": 40.4}
]
```

## Requirement: Tesseract must actually be installed

This needs the **Tesseract binary** on the server plus a **language
pack** for each supported language, including English, which auto mode
falls back to. See [requirements.md](./requirements.md) for the full list
and install command.

If Tesseract or a needed pack is missing, you get a `503` **before any
OCR runs**, naming what to install, e.g. `Tesseract language pack not
installed on this server: chi_sim (for 'zh'). Install
tesseract-ocr-chi-sim…`. A pack installed while the server runs is
picked up on the next request.

## `language`: omit for auto, or a list of 2-letter codes

Like every other endpoint, this one only takes and returns **2-letter
codes** (`"ar"`, `"en"`, `"zh"`, …, the keys of `app/languages.py`'s
registry). Tesseract pack names like `"ara"` or `"chi_sim"` are an
internal detail and get rejected with a 422. Codes are case-insensitive,
and duplicates are dropped.

**Omitted / `null` (auto)** does four things:

1. Samples the document's first couple of pages (cheap, via the `fitz`
   text layer) to guess a starting language. It can also find a **second,
   clearly different script** (e.g. Arabic + Chinese), in which case
   Tesseract runs with both in one pass. A fully scanned document has no
   text layer to sample, so the guess falls back to `["en"]`.
2. Runs OCR on the page with the current guess.
3. Checks the **actual OCR output** and retries **once** if it shows a
   language not already used. The output can show a main language plus a
   second, clearly different script. The retry runs with **everything the
   output showed**, not just the main language, so a mixed page keeps
   both. One catch: Tesseract only produces a script's characters when
   that script's pack is in use. If the starting guess lacks a script,
   that script usually comes out as garbage rather than as itself, so the
   check can't see it. For pages you know mix scripts, pass `language`
   explicitly.
4. **Carries the result forward**: the next page starts from the
   languages this page ended up OCR'd with (`ocr_languages`). Output too
   short to trust (under 10 characters) doesn't move the guess, so a
   near-blank page never resets it. With parallel OCR (see "Speed and
   parallelism" below), this happens within each chunk of pages, and the
   first page with usable text sets the start for every chunk.

Step 4 matters most for scanned documents, where step 1 has nothing to
go on. Without it, every page of a scanned Arabic book would be OCR'd
twice (English first, then the Arabic retry). With it, only the first
page is. A page in a different language still corrects itself in step 3,
and the pages after it in the same chunk follow it.

**The real limitation**: auto-detection works by Unicode *script* range.
It can tell Arabic apart from Chinese (different scripts) but has **no
way** to tell English apart from French (both Latin). If you know a
document mixes two same-script languages, pass both yourself
(`"language": ["en", "fr"]`). Auto-detection can't discover that case on
its own.

An **explicit** `language` list is always used exactly as given, never
second-guessed, retried or carried forward. Use it when you already
know the answer, or to override a wrong auto guess, or for reproducible
testing.

`retried` in the response says whether step 3 fired for that page. It's
always `false` with an explicit `language`.

## `language` and `ocr_languages` in the response

- `language` is what the **final OCR output actually contains**, as a
  `[{language, percent}]` array: the same shape and codes as
  `/analyze-pdf` and `/extract-pdf`. A page with no recognized text is
  `[{"language": "unknown", "percent": 100.0}]`, as on those endpoints.
  Percentages come from Unicode script-range character counts in the
  output, not from a classifier confidence score.
- `ocr_languages` is the list of 2-letter codes Tesseract was **run
  with** to produce the final text (after any retry). It's the input
  side, where `language` is the output side. In auto mode, it's also
  what the next page started from.

## `clean` (default `true`)

Runs OCR output through the same `clean_text()` used by `/extract-pdf`
(see [extract-pdf.md](./extract-pdf.md)). This matters more for OCR
output than you might expect: Tesseract emits invisible bidi control
marks (LRM `U+200E`, RLM `U+200F`, ALM `U+061C`) inline to preserve
left-to-right/right-to-left ordering, which `clean_text()` strips as
pure formatting noise.

What cleaning **cannot** fix: genuine OCR misrecognition. A stylized
logo/emblem graphic, for example, can produce text like `"plage"`
appearing where it clearly doesn't belong, or Latin letters bleeding into
what should be an Arabic word — that's the OCR engine misreading a
glyph, not a formatting artifact, and no post-processing pass can
recover what the correct text should have been from already-garbled
output.

## `dpi` (default `300`, range 72-600)

Rendering resolution before OCR. Higher generally improves recognition
accuracy on small/dense text at the cost of more render + OCR time; 300
is Tesseract's own commonly-recommended baseline.

## Batching behavior

- All `page_indexes` are validated **before** any OCR work starts — a bad
  index fails the whole request immediately rather than after already
  OCR-ing earlier pages in the list.
- The auto-mode sample is taken **once** for the whole call, not per
  page.
- Results always come back **in the order given**, however the work was
  split up.
- Each page still **independently** checks its own output and can retry
  on its own, so a page in a different language than its neighbours is
  never stuck with their guess.

## Speed and parallelism

Pages are OCR'd in parallel, up to `max_workers` at a time (default: the
server's CPU count).

- **Auto mode:** the first page runs alone. If it's near-blank (a cover,
  a separator), the next one does too, up to 3 pages, until one gives
  usable text. Its languages become the start for everything else, so a
  scanned book pays its English-to-Arabic correction once, not once per
  worker. The remaining pages are split into **contiguous chunks**, one
  per worker. Each worker goes through its chunk in order, carrying
  languages forward within it.
- **Explicit `language`:** no leading pages and nothing to carry, so all
  pages go straight into the parallel chunks.
- **Send pages in reading order.** Chunks are contiguous slices of your
  list, so carrying languages forward works best when neighbours in the
  list are neighbours in the book.
- **Each Tesseract process uses one CPU thread** (`OMP_THREAD_LIMIT=1`,
  unless the server's environment already sets it). Tesseract's own
  multithreading fights with parallel pages for cores and makes the whole
  run slower. The trade-off is that a **single-page** call can be
  somewhat slower than before.
- **Pages are rendered in grayscale.** Tesseract converts to gray
  internally anyway, so recognition is unaffected, and the images are a
  third of the size.
- **Rendered pages go to Tesseract as uncompressed files** (PGM). Passing
  an image object would make `pytesseract` compress it to PNG on every
  call, only for Tesseract to decompress it again. A retried page reuses
  the same file. The temporary file is deleted after the page is done.
- **Concurrent requests each get their own workers.** Two large calls at
  once can run up to twice the CPU count of Tesseract processes. Lower
  `max_workers` if OCR shares the server with other heavy work.

Speed-up is close to the number of workers for long page lists. It's
less in auto mode for short lists, because of the leading page(s) and
any retries.
