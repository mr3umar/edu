# `POST /fingerprint-pdf`

Content-based identity for duplicate detection — "is this the same
document as one I already have," even if it's been renamed or re-saved
with different metadata/timestamps.

```json
{"path": "files/book.pdf"}
```

```json
{
  "total_pages": 267,
  "pages_checked": 267,
  "fingerprint": "4cf316a9c6658398ebb14b730cfd5bbdadb4a330fb7b3f06108903f796f647e9",
  "pages": [
    {"page_index": 0, "type": "text", "fingerprint": "..."},
    {"page_index": 1, "type": "scanned", "fingerprint": "..."}
  ]
}
```

## Why this exists, and why it's different from `sha256`

`/analyze-pdf`'s `include_hash`/`sha256` hashes the **raw file
bytes** — it changes if a file is re-saved with different metadata, a
different producer, or a new timestamp, even when the actual content is
pixel/character-identical. This endpoint instead hashes **extracted
content**, ignoring metadata entirely:

Each page's token depends on what the page holds, decided by a
**frozen fingerprint rule** (see below):

- A page with 20+ characters of text: `sha256` of its **raw** extracted
  text (`fitz`'s output, not run through `clean_text()` — see below).
- Otherwise, if images cover at least 30% of the page (measured without
  clipping to the page edges): `sha256` of its raw embedded image bytes,
  read via `xref_stream` (the literal compressed stream already stored
  in the PDF) rather than `extract_image` (which can silently re-encode
  certain formats like CCITT-fax/JBIG2 scans to PNG — much more
  expensive, and pointless here since nothing needs to view the image).
- Otherwise: a fixed constant token.

### Why the fingerprint rule is frozen

This rule is deliberately **not** the same as the page `type` reported
next to it. `type` follows the current classification (e.g. any visible
image makes a no-text page `"scanned"`) and can keep improving. The
fingerprint rule stays exactly as fingerprints were first built, so a
document's fingerprint never changes when classification changes, and
stored fingerprints stay valid.

The trade-off: a page with only small images (under 30% coverage, e.g.
a cover with logos) gets the fixed constant token. Two documents that
differ only in such a page get the same fingerprint. Fixing that would
mean a new fingerprint version, with every stored value recomputed.

The rule lives in `fingerprint_page_type` in `app/pdf_analysis.py`.
Don't change it without planning that recomputation.
- The document-level `fingerprint` is `sha256` of every page's own
  token, concatenated in order.

Two files that are visually/textually identical but differ in metadata
will have **different** `sha256` but the **same** `fingerprint`. Two
files that differ in even one character of content will have different
`fingerprint`s no matter how similar their metadata is.

## Why the whole document, by default

`max_pages` defaults to `null` — the entire document — and this is
deliberate, not just "a bigger default sample." A fingerprint computed
over only *some* pages would silently miss a difference on any unsampled
page, meaning two genuinely different documents could incorrectly
fingerprint as identical. Passing an explicit `max_pages` here is a real,
conscious trade of that guarantee for speed: this endpoint will still
compute and return a `fingerprint`, but it's then a "probably identical,
unchecked past page N" result, not a hard guarantee — there's no safety
net withholding it the way [`/analyze-pdf`](./pdf-analysis.md#include_fingerprint)
would, since returning a fingerprint at all is this endpoint's entire
purpose. If that distinction matters to you, leave `max_pages` unset.

## Why raw text, not `clean_text()`-processed text

Deliberately **not** cleaned. `clean_text()` (`app/text_cleaning.py`) is
still being actively tuned as a project — any future change to it (a new
stutter-collapse rule, a new stripped character) would silently shift
every token computed from cleaned text, breaking comparisons against
previously-stored fingerprints with no warning. Hashing `fitz`'s raw
output instead means a token is stable as long as the installed
`pymupdf` version doesn't change — which is why that dependency is
version-pinned in `requirements.txt`, specifically for this reason.

## Why always `fitz`, never `qalam`

Even if you'd use `qalam` for actual text extraction via `/extract-pdf`,
this endpoint always uses `fitz` internally for both page types. Two
reasons: `qalam` is Arabic-only, so it's not a general solution anyway;
and more importantly, using whatever model the *caller* happened to
request elsewhere would mean the same physical content could fingerprint
differently depending on an unrelated choice made in a different API
call — the whole point of a fingerprint is that identical content always
produces the identical token, independent of anything else.

## Performance

Parallelizes across worker processes above a page-count threshold, using
the same persistent pool described in
[README.md](./README.md#parallelism).
Measured on a real 267-page document: ~2.8x speedup with the pool warm
(4 workers on a host that turned out to have fewer real usable cores than
`os.cpu_count()` reported — hence the conservative default worker cap).
The very first call after a server restart pays a one-time pool warm-up
cost; every call after that is fast.
