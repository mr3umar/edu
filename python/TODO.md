# TODO

## Future improvements

### Measure extraction accuracy before changing approach

Agreed 2026-11-23. OCR, hybrid, PDF text extraction and Qwen3-VL-4B on
the PC were all compared by eye, one page at a time, and none gave
reliable text and structure on the Arabic textbook pages (stacked
fractions, number badges, columns, side boxes, tables).

Status 2026-11-23: test set in `eval/` (12 pages from two books, math
and science; expected answers are drafts to check). Words found (F1):
PaddleOCR-VL 80%, GPT-5 81% math / 23% science, Qwen3-VL-4B 0% math
(loops) / 67% science. PaddleOCR-VL is now `"vl": true` on
`/analyze-pages`, about 1.5 s per page with `paddle-vl-server` (many
pages per request; 3 s one page per request).

- Check the drafts in `eval/expected/` against the page images and
  add pages from more book designs (15–20 in all).
- PP-StructureV3 (`model: "paddle"`) scored 2026-11-23: words 63%,
  pagetext 50%, order 90%, 40–60 s/page (science p10 almost unread; two
  pages came back as one part). With `rtl_order`: pagetext 52%, order 92%,
  no page worse. `hybrid` not yet scored.
- `rtl_order` with PaddleOCR-VL: pagetext 65% to 68%, but two math pages
  with exercise grids worse. Decide its default with more test pages.
- PaddleOCR-VL gives blocks, not questions or parents. Next step to
  try: rules group sections, then a small local text model assigns
  questions and parents from its blocks.
- PaddleOCR-VL's weak spots on the test pages: stacked fractions, some
  skipped blocks. Line boxes: match its text to Paddle line boxes if
  needed.
- Load PaddleOCR-VL at API startup (or with a warm-up request): the
  first `"vl": true` request after a restart takes about 2 minutes.
- Known issue to check with the test set: on page 15 of the math book
  (screenshot 2026-11-21 2.41.02 PM), paddle parts came out of reading
  order (the "تدرب وحل المسائل" title last; questions 8–13 after the hints
  box).

### Evaluate Tesseract's `tessdata_best` language packs for OCR accuracy

OCR runs Tesseract with its default LSTM engine. Accuracy depends on the
installed language packs. The Debian/Ubuntu `tesseract-ocr-*` packages
usually ship the `tessdata_fast` variant; `tessdata_best` is more
accurate but several times slower.

- Check the current setup: `tesseract --version` and
  `tesseract --list-langs` (the first line shows the pack folder).
- Compare `tessdata_fast` and `tessdata_best` for Arabic (`ara`) on a
  sample of real scanned pages: accuracy and time per page.
- If `best` is worth it, swap `ara.traineddata` in the pack folder (from
  the `tesseract-ocr/tessdata_best` GitHub repository). No code change is
  needed. Re-check `/ocr-pages` timings and `max_workers`, since each page
  takes longer.
- Update `docs/requirements.md` with the chosen variant.

## Automated tests (pytest)

No automated tests exist yet; everything is currently checked by hand.
Add a small suite that runs on the server (real PyMuPDF, qalam,
Tesseract) against 2–3 small sample PDFs: one Arabic text PDF, one
scanned, one mixing Arabic and English pages.

Cover at least:

- **Response shapes:** every page uses a 0-based `page_index`; `language`
  is a `[{language, percent}]` array with 2-letter codes on every
  endpoint.
- **`/analyze-pdf`, `/check-pdf-type`:** per-page `type`, document-level
  `language` weighted by `text_chars`, `max_pages` respected, sequential
  (<30 pages) and parallel (>=30 pages) paths give the same result.
- **`/fingerprint-pdf`:** document fingerprint equals `/analyze-pdf`'s with
  `include_fingerprint: true`.
- **`/extract-pdf`:**
  - per-page model choice (`qalam` for Arabic hints, `fitz` otherwise,
    explicit `model` wins, unhinted pages use the sample);
  - top-level `model` is `"mixed"` when pages differ;
  - results come back in request order, duplicates included;
  - a bad `page_index` fails with 400 before any extraction;
  - `cache: true` reuses qalam's processed document, `cache: false` stores
    nothing.
- **`/ocr-pages`:**
  - invalid language codes (e.g. `"ara"`) are rejected with 422;
  - results come back in request order with any `max_workers`;
  - auto mode on a scanned Arabic document retries only the first page;
  - explicit `language` never retries.
- **`/analyze-pages` with `model: "paddle"`, default mode:** a number
  in a part of its own (e.g. `٢٢` beside question 22) is merged into its
  question's part as the first line; `marker` stays null; nothing split.
- **`/analyze-pages` with `model: "paddle"`, `markers: true`** (fixtures: page 14
  of `01a0daff-af75-71e10-a7be-9c20b4d667ae`, an Arabic math page with red
  number badges; page 55 of `01a0db0a-b9a6-73b00-a436-13215b9ac48d`, an
  English page with "2." / "A." text markers):
  - every red badge becomes a `marker` and starts its own part (33 on the
    math page; exercise grids split one part per badge);
  - a large coloured digit ("3 Grammar") is not a badge;
  - "2. A: Where", "3. A: How", "A. Complete…" get the prefix as marker,
    speaker labels ("A: Which team won?") don't;
  - a part with a marker has `content`/`coordinates` without it; tables
    never get one.
