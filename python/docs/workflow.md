# Recommended workflow: getting text out of an unknown PDF

The common task this API is actually built around: given a PDF you know
nothing about, get real text out of every page — real extraction where
possible, OCR where it's genuinely necessary — without wasting work.

## The flow

```
1. POST /analyze-pdf  (alone, first)
       |
       v
   split pages by `type`; each page's `page_index`
   goes straight into the next two calls (0-based
   everywhere, no conversion)
       |
       +--> type: "text"    --> 2a. POST /extract-pdf  (pages: text pages)
       |
       +--> type: "scanned" --> 2b. POST /ocr-pages     (page_indexes: scanned pages)
       |
       +--> type: "empty"   --> nothing to extract or OCR; skip
```

Steps 2a and 2b are independent of each other (disjoint page sets) and
can run concurrently — only step 1 is a hard prerequisite, since you
can't target either call correctly without first knowing which pages are
which.

## Why this order, and not something else

**Don't run `/analyze-pdf` and `/extract-pdf` in parallel as a
shortcut.** That would mean blindly extracting *every* page via
`/extract-pdf`, including ones that turn out to be scanned (where
extraction returns nothing useful anyway), instead of only extracting the
pages that actually have real text. `/analyze-pdf` has no
sampling/`max_pages` option at all, by design (see
[pdf-analysis.md](./pdf-analysis.md)) — it's the one endpoint that
reliably classifies every single page, which is exactly what makes it
safe to use as the prerequisite here.

## Page numbering: 0-based everywhere

Every endpoint numbers pages from **0**, in both requests and responses,
and always under the name `page_index`. `/extract-pdf` takes a `pages`
list of `{page_index, language?}` objects; `/ocr-pages` takes a plain
`page_indexes` list.
The first page of the PDF is `page_index: 0`. Values pass between
endpoints unchanged:

```ts
const textPages = analysis.pages.filter(p => p.type === "text").map(p => p.page_index);
const scannedPages = analysis.pages.filter(p => p.type === "scanned").map(p => p.page_index);
```

If you show page numbers to people, add 1 at display time only.

## A note on `/extract-pdf`'s `model`

Leave `model` as `"auto"` (the default) and send each of step 2a's
`pages` entries with the `language` array
`/analyze-pdf` returned for it. `"auto"` then picks the backend from
exactly the pages you're extracting, with no extra sampling read. Pass
`model` explicitly only if you want to override that choice.

```ts
const textPages = analysis.pages
  .filter(p => p.type === "text")
  .map(p => ({ page_index: p.page_index, language: p.language }));
// POST /extract-pdf  { path, pages: textPages }
```
