# Known limitations

Limits of the current design that are understood and accepted. Each one
has a workaround or is judged not worth fixing for now. If one of them
starts to matter for real documents, revisit it here first.

## Language detection

### Two languages sharing an alphabet can't be told apart

A second language on a page is detected by counting characters per
**alphabet** (Unicode script): Arabic letters, Latin letters, Chinese
characters, and so on.

- Arabic + Chinese: two different alphabets, so both are detected.
- English + French: both Latin, so the counts show one alphabet and the
  page is reported as a single language.
- Arabic + Urdu: both Arabic script, same problem.

**Effect:**

- `/ocr-pages` runs with only one of the two languages, so the other one
  loses accuracy (e.g. French accents misread, `é` → `e`; Urdu-specific
  letters such as `ے ڑ ٹ` misread).
- `/extract-pdf` can mistake an Urdu page for Arabic and use `qalam`, or
  the other way round. The text is still read from the PDF; only the
  extractor choice may be off.

**Workaround:** pass the languages explicitly to `/ocr-pages`, e.g.
`"language": ["en", "fr"]`.

### At most two languages per page

Detection reports a main language plus at most one second language, and
the second one only if it has at least 10 characters. A few foreign words
on a page (a name, a short quote) are ignored.

### Only 10 languages are supported

`ar`, `en`, `zh`, `hi`, `es`, `fr`, `bn`, `pt`, `ru`, `ur`. Text in any
other language is labelled as whichever of these it looks most like,
never as `unknown`.

**Workaround:** add a new language as one entry in `LANGUAGE_REGISTRY`
(`app/languages.py`), plus its Tesseract language pack on the server.

### Short text is unreliable

Headings, captions and near-blank pages give unreliable language results.
For OCR, output under 10 characters is never used to correct or carry
forward the language guess.

## OCR (`/ocr-pages`)

### OCR can't find an alphabet it wasn't told to look for

Tesseract only recognizes the alphabets of the languages it runs with. In
auto mode, each page starts with languages guessed from the document's
text layer or carried over from the previous page.

**Example:** a scanned Arabic book where page 50 also has a Chinese
quotation.

1. Page 50 starts with Arabic only, carried over from page 49.
2. Tesseract doesn't know Chinese, so it reads the Chinese characters as
   garbage Arabic-looking letters.
3. The retry check sees only Arabic in that output, so there's no retry.
4. The Chinese text is lost on that page, with no warning.

This only happens when the second alphabet isn't already in the page's
starting languages.

**Workaround:** for documents known to contain a second alphabet, pass it
explicitly, e.g. `"language": ["ar", "zh"]`.

**Possible improvement (not planned):** Tesseract's orientation and script
detection (OSD) reports a page's main alphabet from the image alone. It
would catch a whole page in an unexpected alphabet, but not a short
quotation in a second one.

### Scanned documents start from an English guess

A fully scanned document has no text layer to sample, so OCR starts in
English. The first page with usable text corrects it, and the correction
carries forward, so the cost is one extra OCR pass on that page.

### Recognition errors can't be repaired

Characters Tesseract misreads (logos, stylized fonts, Latin letters
inside Arabic words) stay misread. Cleaning only removes formatting
noise; it can't recover the correct text.

### Parallelism trade-offs

- Carrying languages forward works within each parallel chunk, so it
  works best when pages are sent in reading order.
- Each Tesseract process uses one CPU thread, so a single-page call can be
  somewhat slower than with Tesseract's own multithreading.
- Concurrent requests each get their own workers. Lower `max_workers` if
  OCR shares the server with other heavy work.

## Extraction (`/extract-pdf`)

### `qalam` processes the whole document

Even for one requested page, `qalam` processes every page of the document
(10+ seconds for a few hundred pages). This is inherent to the library.
`cache: true` avoids repeating it across calls on the same file; it's off
by default.

### Pages without a language hint use one guess for the call

Pages sent without `language` get their model from the document's first
couple of pages, which may not represent pages far from the start.

**Workaround:** send each page's `language` from `/analyze-pdf`.

### An empty `text` is ambiguous

A blank page and a page the extractor couldn't read both come back as
`""`. Use `/analyze-pdf`'s per-page `type` to tell them apart.

### Broken font encodings can't be repaired

Text drawn with a font that has no usable character mapping (seen on some
chart and axis labels) comes out garbled. There's nothing to recover it
from.

## Analysis (`/analyze-pdf`, `/check-pdf-type`)

### Scanned pages have no language

Language comes from the PDF's text layer, so scanned pages are always
`unknown`. A fully scanned document reports `unknown` overall. The real
language only becomes known after `/ocr-pages`.

### Page classification is rule-based

A page is `text` at 20+ characters; below that it's `scanned` if any
image is visible on it, otherwise `empty`. So:

- A page with a few real words (under 20 characters) and no images is
  `empty`.
- A page whose only images are decoration (a logo, a border) is
  `scanned`, and costs an OCR call that returns little or no text.

### Fingerprints ignore small images

Page fingerprints use a frozen rule that predates the current
classification, so stored fingerprints stay valid. Under it, a page with
no text and images covering under 30% of it (e.g. a cover with logos)
gets a fixed token. Two documents that differ only in such a page share a
fingerprint. See [fingerprint-pdf.md](./fingerprint-pdf.md).

### Text that exists only in annotations isn't counted

A page whose visible text lives entirely in annotations (e.g. a text box
added in an editor) can be classified `scanned` or `empty`.

### `/check-pdf-type` only looks at the first `max_pages` pages

Its classification and language describe those pages only (default 10).
Use `/analyze-pdf` for the whole document.

## Page analysis (`/analyze-pages`)

### OCR errors carry through

Line text is OCR text. Misread characters stay misread. Use each line's
`confidence` to spot lines likely misread. Scanned quality and the OCR
language packs (see the `tessdata_best` item in `TODO.md`) set the
ceiling.

### Lines can be merged or split wrongly

Tesseract decides where lines start and end. Text from two columns at the
same height can come back as one line, and one visual line can be split
in two. Boxes always match what Tesseract decided, not necessarily what a
person would see.

### Reading order on complex layouts

Lines come in Tesseract's reading order. On multi-column pages, tables or
boxed layouts, that order can differ from the order a person would read.
Use the coordinates to re-sort if needed.

### Word order inside right-to-left lines needs a check

A line's text is its words joined in the order Tesseract reports them. For
Arabic this should be reading order, but it hasn't been confirmed on real
scans yet. Compare a few lines with `/ocr-pages` output for the same
page.

### Parts follow layout, not meaning

A part is one Tesseract paragraph, decided from spacing alone. It doesn't
always match one question: a question and its answer choices can come
back as separate parts if they're spaced apart, and two closely spaced
questions can come back as one part. Deciding what each part is, and
regrouping where needed, is the next step's job, outside this service.
Each part's `block` number allows merging parts Tesseract placed in the
same block.

### `paddle`: one script per request

PaddleOCR's recognition models each read one script, and a request uses
the model of its first language. English words on an Arabic page, or
Arabic inside a French document, are read poorly. Send pages of a
different script as a separate request with that `language`.

### `paddle`: pages are processed one at a time

The pipeline runs one page at a time, across requests too, because each
page already uses several CPU threads or the GPU. On CPU it's much
slower than `tesseract`; a GPU makes the biggest difference.

### `paddle`: no LaTeX for math

Formula recognition is off: the API is for accurate boxes and text. Math
comes back as OCR lines, which read Arabic math notation (`س`, `ص`, `جا`,
Arabic-Indic digits, stacked fractions) only partly. With formula
recognition on, PaddleOCR's formula model returned junk on Arabic
exercise pages, in place of whole question sentences the layout model had
labeled `formula`.

### `paddle`: built from the documentation, first tested on the server

The integration follows PaddleOCR 3.x's documented API but couldn't be
run in development. Check the first real results: boxes landing on the
right text, labels, and Arabic reading order.

### `paddle`: Arabic-digit fractions and circled question numbers

Stacked fractions written with Arabic-Indic digits (`٤` over `٥`) aren't
read as fractions: the numerator and denominator come back as
separate single-digit parts, and some digits are misread as Latin letters
(`٥` as `O`, `٧` as `V`). Question numbers inside coloured circles are
often missed or misread the same way. These are limits of the Arabic
recognition model, which reads lines of text well but isolated small
digits poorly.

### `paddle` with `markers`: tuned to the designs tested

`"markers": true` finds red number badges and `2.` / `A.` text markers,
as in the ministry math and English books it was built on. Book designs
vary: on others it can miss questions or split parts wrongly, so it's
opt-in. Without it, the only question handling is merging a number that
the layout put in a part of its own into its question's part.

### `paddle` with `markers`: marker values are unreliable

A question's `marker` is placed consistently, but its value often isn't
right: white digits in coloured circles are misread (`٢٣` as `٣٣`) or come
back empty. The calling step can fall back on question order.

Badges are found as filled, roughly round, **coloured** shapes about one
to two lines tall. Black, outlined or very small badges aren't found;
their numbers stay ordinary OCR lines, and a region holding several such
questions stays one part. A coloured round icon of the same size would be
taken for a badge.

A marker the OCR didn't detect at all (seen: a `1.` before a dialogue
exercise) can't be recovered, and a marker only becomes its own part's
start: a question spread over several layout regions (e.g. one part per
dialogue line) isn't grouped back together; that's the calling step's
job.

### `paddle` with `fast`: few layout regions

The fast profile's smaller layout model can find very few regions on a
dense page (in one test, only the section titles). Text outside every
region comes back one line per part, so related lines aren't grouped.
Use the default (accurate) profile when grouping matters.

