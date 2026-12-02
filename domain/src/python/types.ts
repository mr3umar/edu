/**
 * TypeScript types for the Arabic Tashkeel API.
 *
 * These mirror the FastAPI/Pydantic schemas in app/schemas.py and the
 * response shapes built in app/api.py. There is no code generation here —
 * if the Python side changes, these need to be updated by hand.
 */

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/**
 * Internal language code (ISO 639-1-ish), used consistently across every
 * endpoint that reports a detected language. NOT the same as a Tesseract
 * pack name (e.g. this is "zh", Tesseract's own name is "chi_sim") — the
 * mapping lives server-side in app/languages.py's LANGUAGE_REGISTRY.
 *
 * "unknown" means no alphabetic content was found to classify (e.g. a
 * blank or purely numeric/symbolic page) — not a failed classification.
 */
export type LanguageCode =
  | "ar" // Arabic — the only language routed to the `qalam` extraction backend
  | "en" // English
  | "zh" // Chinese
  | "hi" // Hindi
  | "es" // Spanish
  | "fr" // French
  | "bn" // Bengali
  | "pt" // Portuguese
  | "ru" // Russian
  | "ur" // Urdu — uses the Arabic script, but is NOT routed to `qalam`
  | "unknown";

export type Direction = "rtl" | "ltr";

/** A page's extractable-text classification. */
export type PageType = "text" | "scanned" | "empty";

/**
 * Document-level roll-up of all sampled pages' PageType.
 * "mixed" means the sampled pages disagree (some text, some scanned) —
 * pages classified "empty" are excluded from this decision entirely.
 */
export type DocClassification = "text" | "scanned" | "empty" | "mixed";

/** Which extraction backend actually produced a page's text. */
export type ResolvedExtractModel = "qalam" | "fitz";

/**
 * Request-side model selector for /extract-pdf. "auto" picks `qalam` only
 * when the document samples as Arabic, `fitz` otherwise — qalam is built
 * and tested for Arabic specifically (see app/pdf.py's LANGUAGE_REGISTRY
 * comment); it is never selected for any other detected language.
 */
export type PdfExtractModel = ResolvedExtractModel | "auto";

/** Where a page-turn direction came from. */
export type PageDirectionSource = "declared" | "inferred";

// ---------------------------------------------------------------------------
// GET /health
// ---------------------------------------------------------------------------

export interface HealthResponse {
  status: "ok";
  /** Whether each diacritization model has been loaded into memory yet. */
  models: {
    catt: boolean;
    tashkeel3: boolean;
    mishkal: boolean;
    ichkil: boolean;
    rawi: boolean;
  };
}

// ---------------------------------------------------------------------------
// POST /diacritize, POST /diacritize-all
// ---------------------------------------------------------------------------

export type DiacritizeModelName =
  | "catt"
  | "tashkeel3"
  | "mishkal"
  | "ichkil"
  | "rawi";

export interface DiacritizeRequest {
  /** 1-10,000 characters. */
  text: string;
  /**
   * Which models to run. Default: all five.
   * NOTE: /diacritize-all ignores this field entirely and always runs
   * all five models regardless of what's sent — that's existing behavior
   * from before this field was introduced, preserved intentionally.
   */
  models?: DiacritizeModelName[];
}

/** One model's result: either a successful diacritization, or an error. */
export type DiacritizeModelResult =
  | { text: string; time_ms: number }
  | { error: string };

export interface DiacritizeResponse {
  input: string;
  results: Record<DiacritizeModelName, DiacritizeModelResult>;
}

// ---------------------------------------------------------------------------
// POST /extract-pdf
// ---------------------------------------------------------------------------

export interface InspectIssue {
  index: number;
  /** Python repr() of the character, e.g. "'\\ufffd'". */
  character: string;
  /** e.g. "U+FFFD". */
  codepoint: string;
  reason:
    | "Unicode replacement character"
    | "Private-use character"
    | "Surrogate character"
    | "Unexpected control character";
  /** ~20 characters of surrounding text on each side. */
  context: string;
}

export interface InspectResult {
  has_issues: boolean;
  issue_count: number;
  issues: InspectIssue[];
}

export interface ExtractedPage {
  /** 0-indexed, matches what you sent in pages[].page_index (or 0..N-1 if pages was omitted). */
  page_index: number;
  /** The backend that extracted this page. */
  model: ResolvedExtractModel;
  /**
   * How this page's model was decided: "request" (explicit qalam/fitz),
   * "page_language" (auto, from this page's own `language` hint), or
   * "sample" (auto, from the document's first pages).
   */
  model_source: "request" | "page_language" | "sample";
  /**
   * Cleaned (via clean_text) unless clean: false was sent. An empty
   * string is ambiguous on its own (genuinely blank page, or a page the
   * backend couldn't extract anything reliable from) — use
   * /analyze-pdf's per-page `type` to tell those apart, not anything on
   * this response (see docs/workflow.md).
   */
  text: string;
  /** Only present if detect_language: true. Computed from this page's own extracted text. */
  language?: LanguageBreakdown[];
  /** Only present if detect_language: true. */
  direction?: Direction;
  /** Only present if inspect: true. */
  issues?: InspectResult;
}

export interface ExtractPageRequest {
  /** 0-based, the same as /analyze-pdf's page_index. */
  page_index: number;
  /** Optional. This page's breakdown from /analyze-pdf's AnalyzedPage.language. Codes are validated: 2-letter registry codes or "unknown". */
  language?: LanguageBreakdown[];
}

export interface ExtractPdfRequest {
  path: string;
  /**
   * Pages to extract, in the order given (not sorted; duplicates
   * allowed). Omit entirely to extract the whole document. Each entry can
   * carry its language breakdown exactly as /analyze-pdf returned it;
   * with model "auto", that page's own model is chosen from it (qalam
   * if its largest language is Arabic, fitz otherwise). Pages without a
   * `language` fall back to a guess from the document's first pages.
   */
  pages?: ExtractPageRequest[];
  /** Run extracted text through clean_text(). Default true. */
  clean?: boolean;
  /** Attach an InspectResult to each page. Default false. */
  inspect?: boolean;
  /** Default "auto". An explicit "qalam"/"fitz" always wins over any page language hints. */
  model?: PdfExtractModel;
  /**
   * Attach a per-page language/direction, computed from that page's own
   * extracted text (not a document-wide sample). Does NOT influence
   * `model: "auto"` resolution, which is decided beforehand (from `pages`
   * language hints, or else a small upfront sample), since
   * qalam.Document() must commit to processing the whole document
   * eagerly before any page's text exists.
   */
  detect_language?: boolean;
  /**
   * Keep qalam's processed document in memory so later calls on the same
   * unchanged file skip the slow whole-document pass. Default false.
   * Only worth it when extracting from one file over several calls.
   */
  cache?: boolean;
}

export interface ExtractPdfResponse {
  path: string;
  /** The single backend used for every page, or "mixed" if pages used different ones (see each page's `model`). */
  model: ResolvedExtractModel | "mixed";
  pages: ExtractedPage[];
  /**
   * All returned pages' breakdowns combined, weighted by each page's
   * character count, largest share first. Only present if
   * detect_language: true. "unknown" is dropped unless nothing else was
   * detected.
   */
  language?: LanguageBreakdown[];
  /** Majority vote across all returned pages' directions. Only present if detect_language: true. */
  direction?: Direction;
}

// ---------------------------------------------------------------------------
// POST /analyze-pdf
// ---------------------------------------------------------------------------
//
// Always covers the entire document — no sampling/max_pages option. This
// is what makes its `fingerprint` field (when requested) always valid
// (non-null): coverage is a structural guarantee here, not something
// that can vary per call.

export interface AnalyzedPage {
  /** 0-based, like every page_index in this API; pass it to /extract-pdf or /ocr-pages unchanged. */
  page_index: number;
  text_chars: number;
  images: number;
  /**
   * Fraction of the page's area covered by image(s), 0.0-1.0. `null`
   * when not computed — specifically, pages already classified "text"
   * (text_chars above threshold) skip this computation entirely, since
   * classify_page never uses it once the text threshold is cleared.
   * This is a real cost optimization (~40% of this endpoint's time on a
   * text-heavy 267-page document), not a data omission bug.
   */
  image_area_ratio: number | null;
  /**
   * Char count found in PDF annotations (e.g. a FreeText overlay),
   * separate from the page's main text layer (text_chars). A page can
   * show real, selectable text while scoring 0 on both text_chars AND
   * this field, if that text lives entirely in an annotation rather than
   * being painted glyphs in the content stream.
   */
  annotation_chars: number;
  /** Primary language plus, if a clearly different script is substantially present, a second one. Same shape as /ocr-pages. */
  language: LanguageBreakdown[];
  direction: Direction;
  type: PageType;
  /**
   * Content hash of this specific page: sha256 of its raw extracted text
   * if type is "text", sha256 of its raw embedded image bytes if
   * "scanned", a fixed constant if "empty". Only present if the
   * fingerprint flag was set on the request.
   */
  fingerprint?: string;
}

export interface AnalyzePdfResponse {
  path: string;
  /** Hash of the raw file bytes — changes if metadata/producer/timestamps change, even with identical visual content. Only non-null if include_hash: true. */
  sha256: string | null;
  /** Raw PDF Info dictionary entries, e.g. { title, author, creator, producer, creationDate, ... }. Empty strings normalized to null. */
  metadata: Record<string, string | null>;
  /** All pages' breakdowns combined, weighted by text_chars, largest share first. */
  language: LanguageBreakdown[];
  direction: Direction;
  /** Which way pages should be turned/flipped when reading the book. */
  page_direction: Direction;
  /** "declared" if the PDF's own /ViewerPreferences /Direction said so (rare in practice); "inferred" from `direction` otherwise. */
  page_direction_source: PageDirectionSource;
  total_pages: number;
  /** Always equal to total_pages on this endpoint (no sampling option). */
  pages_checked: number;
  classification: DocClassification;
  /**
   * Whole-document content hash (sha256 of all pages' own `fingerprint`
   * values, in order). Non-null whenever include_fingerprint: true was
   * sent — guaranteed, since this endpoint always has full coverage.
   */
  fingerprint: string | null;
  pages: AnalyzedPage[];
}

export interface AnalyzePdfRequest {
  path: string;
  /** Hash the whole file — see sha256 above. Default false. */
  include_hash?: boolean;
  /** Default: min(cpu_count, 4), via a persistent worker-process pool. Only used above ~30 pages (see docs/pdf-analysis.md). */
  max_workers?: number;
  /** Attach a per-page `fingerprint` and a document-level `fingerprint`. Default false. */
  include_fingerprint?: boolean;
}

// ---------------------------------------------------------------------------
// POST /fingerprint-pdf
// ---------------------------------------------------------------------------

export interface FingerprintPage {
  /** 0-based, like every page_index in this API. */
  page_index: number;
  type: PageType;
  /** Same token semantics as AnalyzedPage.fingerprint above. */
  fingerprint: string;
}

export interface FingerprintPdfRequest {
  path: string;
  /** Default: the whole document. Capping this is a deliberate trade of identity-guarantee strength for speed — see docs/fingerprint-pdf.md. */
  max_pages?: number;
  /** Default: min(cpu_count, 4), via a persistent worker-process pool shared across calls (see docs/pdf-analysis.md on why this matters). */
  max_workers?: number;
}

export interface FingerprintPdfResponse {
  path: string;
  total_pages: number;
  pages_checked: number;
  /** Whole-document token: sha256 of all pages[].fingerprint values, in order. Always non-null here, regardless of max_pages (see docs/fingerprint-pdf.md on why that's a real tradeoff worth knowing about). */
  fingerprint: string;
  pages: FingerprintPage[];
}

// ---------------------------------------------------------------------------
// POST /ocr-pages
// ---------------------------------------------------------------------------

/**
 * One language's estimated share of a page's (or document's) text. Used
 * by /ocr-pages, /analyze-pdf, /check-pdf-type and /extract-pdf alike.
 * On /ocr-pages it's computed from the actual final OCR output for that
 * page (after any retry and cleaning), not from the document-level sample
 * used to pick Tesseract pack(s). A single-language page still comes back
 * as a one-element array: [{ language: "ar", percent: 100.0 }].
 */
export interface LanguageBreakdown {
  language: LanguageCode;
  /** 0.0-100.0, rounded to 1 decimal place. */
  percent: number;
}

export interface OcrPagesRequest {
  path: string;
  /**
   * Required, at least one entry (even for a single page, e.g. [214]).
   * Every index is validated before any page is OCR'd (fails fast on a
   * bad index, before OCR-ing earlier pages in the list).
   */
  page_indexes: number[];
  /**
   * Omit (or null) for auto-detection: samples the document's first pages
   * for a starting guess (["en"] if there's no text layer), then each
   * page checks its own OCR output, retries once with the detected
   * language if it isn't already covered, and passes the languages it
   * ended up using on to the next page in the list.
   *
   * Or pass 2-letter codes to use exactly, never retried, e.g. ["ar"] or
   * ["en", "fr"]. This is the only way to get two same-script languages
   * (e.g. English + French, both Latin) recognized together, since auto
   * detection works by Unicode script range. Tesseract pack names
   * ("ara", "chi_sim") are rejected with a 422.
   */
  language?: Exclude<LanguageCode, "unknown">[] | null;
  /** Render DPI, 72-600. Default 300. */
  dpi?: number;
  /**
   * Pages OCR'd at once, >= 1. Default: the server's CPU count. Results
   * always come back in request order. See docs/ocr.md "Speed and
   * parallelism" for how auto-mode language carry-forward works per chunk.
   */
  max_workers?: number;
  /** Run OCR output through clean_text(). Default true. */
  clean?: boolean;
}

export interface OcrPageResult {
  page_index: number;
  dpi: number;
  /** What the final text actually appears to contain — see LanguageBreakdown. */
  language: LanguageBreakdown[];
  /** 2-letter codes Tesseract was run with for the final text (after any retry). In auto mode, the next page's starting guess. */
  ocr_languages: Exclude<LanguageCode, "unknown">[];
  /** True if the first OCR pass's language guess was corrected after checking the actual output. Always false when an explicit language was given. */
  retried: boolean;
  text: string;
  text_chars: number;
}

export interface OcrPagesResponse {
  path: string;
  pages: OcrPageResult[];
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/** 404 (file not found), 400 (bad input, e.g. an out-of-range page index), 422 (invalid request body, e.g. an unsupported language code), or 503 (Tesseract or a needed language pack not installed; the message names what to install). */
export interface ErrorResponse {
  detail: string;
}

/** 422 — request body failed Pydantic validation before reaching any endpoint logic. */
export interface ValidationErrorResponse {
  detail: Array<{
    type: string;
    loc: Array<string | number>;
    msg: string;
    input?: unknown;
  }>;
}
