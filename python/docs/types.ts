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
export type ResolvedExtractModel = "qalam" | "fitz" | "markitdown";

/**
 * Request-side model selector for /extract-pdf. "auto" picks `qalam` only
 * when the document samples as Arabic, `fitz` otherwise — qalam is built
 * and tested for Arabic specifically (see app/pdf.py's LANGUAGE_REGISTRY
 * comment); it is never selected for any other detected language.
 *
 * "markitdown" (Microsoft MarkItDown) is only used when asked for: "auto" never picks it.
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
  /** Images listed in the page's resources, drawn or not. Not used for classification. */
  images: number;
  /**
   * Fraction of the page's area covered by images actually drawn on it,
   * clipped to the page, 0.0-1.0. Any value above 0 on a page under the
   * text threshold makes it "scanned". `null`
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
   * (20+ chars), else sha256 of its raw embedded image bytes (images
   * cover 30%+ of the page), else a fixed constant. Decided by a frozen
   * rule, NOT by `type`, so fingerprints stay stable when classification
   * changes (see docs/fingerprint-pdf.md). Only present if the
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
// POST /analyze-pages
// ---------------------------------------------------------------------------
//
// OCR lines with their positions, as input for page-layout analysis done
// outside this service. See docs/analyze-pages.md.

/**
 * From the page's top-left corner: x right, y down. In PDF points (1/72 inch), or in pixels at
 * the request's coordinates_dpi for /analyze-pages when it's set.
 */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AnalyzePagesModel = "tesseract" | "paddle";

export interface AnalyzePagesRequest {
  path: string;
  /** Default "tesseract". See docs/analyze-pages.md for the differences. */
  model?: AnalyzePagesModel;
  /** "paddle" only (422 otherwise): lighter models, faster, less accurate regions and boxes. Default false. */
  fast?: boolean;
  /**
   * "paddle" only, default false: read with PaddleOCR-VL instead of PP-StructureV3. One box per
   * block (each part has a single line), tables as "cell | cell" rows, formulas as plain text,
   * confidence and marker null, `language` ignored. Not with fast or markers (422). See
   * docs/analyze-pages.md.
   */
  vl?: boolean;
  /**
   * Any model, default false: re-sort right-to-left pages whose order goes left column first
   * (columns right to left by layout; part and line ids renumbered). Helps two-column text, can
   * hurt grids of exercises. See docs/analyze-pages.md.
   */
  rtl_order?: boolean;
  /** 0-based, at least one. Processed and returned in this order. */
  page_indexes: number[];
  /** OCR languages as 2-letter codes; omit for auto-detection. With "paddle", only the first is used, and "bn" isn't supported. */
  language?: Exclude<LanguageCode, "unknown">[] | null;
  /** OCR render DPI, 72-600. Default 300. Coordinates don't depend on it. */
  dpi?: number;
  /** Pages OCR'd at once, >= 1. Default: the server's CPU count. "tesseract" only. */
  max_workers?: number;
  /**
   * "paddle" only, default false: question markers mode (coloured badges and "2." / "A." text
   * markers start their own parts and come back as `marker`). Tuned to the designs tested.
   * Off: a number in a part of its own is merged into its question's part; `marker` is null.
   */
  markers?: boolean;
  /**
   * Units of every Box and of page_width/page_height, 1-1200. Omit (or null) for PDF points;
   * a number for pixels of the page rendered at that dpi, e.g. 96 for 96-dpi page images.
   */
  coordinates_dpi?: number | null;
  /** Default true. false: every line is a part of its own, with no `lines` array. Any model. */
  group_lines?: boolean;
}

export interface OcrLine {
  /** "l0", "l1", ... unique within the page, in reading order. */
  id: string;
  /** Cleaned line text. */
  content: string;
  /** 0-100. Scores from the two models aren't comparable. */
  confidence: number | null;
  dir: Direction;
  coordinates: Box;
}

/**
 * Model "tesseract": one Tesseract paragraph (lines laid out together), with block/paragraph.
 * Model "paddle": one layout region, with label. Layout only, not meaning, either way.
 */
export interface OcrPart {
  /** "p0", "p1", ... unique within the page, in reading order. */
  id: string;
  /** "tesseract" only: Tesseract's block and paragraph numbers, from 1 per page. Parts sharing a block can be merged. */
  block?: number;
  paragraph?: number;
  /** "paddle" only: layout region type, e.g. "text", "paragraph_title", "formula", "table", "header". */
  label?: string;
  /**
   * "paddle" with markers: true only (otherwise null): the question number or letter at the
   * start of the part (e.g. a number in a coloured circle), kept out of content, lines,
   * confidence and coordinates. null if none.
   * Its place is reliable, its value isn't: digits in circles are often misread or empty.
   * confidence is null when the value came from Tesseract (no PaddleOCR reading of the badge).
   */
  marker?: OcrLine | null;
  /** The part's lines joined with "\n". */
  content: string;
  dir: Direction;
  /** Average of its lines' confidence. */
  confidence: number | null;
  /** Box around all of the part's lines. */
  coordinates: Box;
  /** Absent when the request had group_lines: false (the part is then a single line). */
  lines?: OcrLine[];
}

export interface AnalyzedPageLayout {
  page_index: number;
  /** Page size in the same units as every Box: PDF points, or pixels at coordinates_dpi. */
  page_width: number;
  page_height: number;
  language: LanguageBreakdown[];
  ocr_languages: Exclude<LanguageCode, "unknown">[];
  /** In reading order. Empty if no text was recognized. */
  parts: OcrPart[];
}

export interface AnalyzePagesResponse {
  path: string;
  model: AnalyzePagesModel;
  /** Only present for model "paddle". */
  fast?: boolean;
  /** Only present for model "paddle": the request's markers flag. */
  markers?: boolean;
  /** The request's coordinates_dpi: null when boxes are in PDF points. */
  coordinates_dpi: number | null;
  /** The request's group_lines flag. */
  group_lines: boolean;
  /** The request's vl flag ("paddle" responses only). */
  vl?: boolean;
  /** The request's rtl_order flag. */
  rtl_order?: boolean;
  pages: AnalyzedPageLayout[];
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
