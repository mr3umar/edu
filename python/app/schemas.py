from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, model_validator

from app.inference import MODEL_RUNNERS
from app.languages import LANGUAGE_REGISTRY, UNKNOWN_LANGUAGE

ModelName = Literal["catt", "tashkeel3", "mishkal", "ichkil", "rawi"]
# "markitdown": Microsoft's MarkItDown (text layer as Markdown). Only when
# asked for: "auto" never picks it.
PdfExtractModel = Literal["qalam", "fitz", "markitdown", "auto"]


class DiacritizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=10000)

    models: list[ModelName] = Field(
        default=list(MODEL_RUNNERS),
        min_length=1,
    )

    @model_validator(mode="after")
    def _enabled_models_only(self):
        disabled = [m for m in self.models if m not in MODEL_RUNNERS]
        if disabled:
            raise ValueError(f"model(s) disabled in app/config.py: {', '.join(disabled)}")
        return self


def _registered_code(code: str) -> str:
    code = code.strip().lower()

    if code not in LANGUAGE_REGISTRY:
        raise ValueError(
            f"unsupported language code {code!r}; expected a 2-letter "
            f"code, one of {sorted(LANGUAGE_REGISTRY)}"
        )
    return code


def _registered_or_unknown_code(code: str) -> str:
    if code.strip().lower() == UNKNOWN_LANGUAGE:
        return UNKNOWN_LANGUAGE
    return _registered_code(code)


# Every API input that names a language uses the same 2-letter codes the
# responses use (ISO 639-1, as in LANGUAGE_REGISTRY) — never Tesseract
# pack names like "ara"/"chi_sim".
LanguageCode = Annotated[str, AfterValidator(_registered_code)]
# For echoing back detection results, which may legitimately say "unknown".
DetectedLanguageCode = Annotated[str, AfterValidator(_registered_or_unknown_code)]


class LanguageShare(BaseModel):
    language: DetectedLanguageCode
    percent: float = Field(ge=0, le=100)


class PdfExtractPage(BaseModel):
    """One requested page plus its language breakdown, as /analyze-pdf
    reported it for that page — lets model="auto" decide from the pages
    actually being extracted instead of sampling the document's start.
    """
    page_index: int
    # Optional; only used by model="auto", to pick this page's own model.
    language: list[LanguageShare] | None = Field(default=None, min_length=1)


class PdfExtractRequest(BaseModel):
    path: str = Field(min_length=1)
    # Pages to extract, in the order given. Omit for the whole document.
    pages: list[PdfExtractPage] | None = Field(default=None, min_length=1)
    clean: bool = True
    inspect: bool = False
    model: PdfExtractModel = "auto"
    detect_language: bool = False
    # Keep qalam's processed document in memory for later calls on the
    # same file. Off by default; only worth it when paging through one
    # file over several calls.
    cache: bool = False



class PdfCheckRequest(BaseModel):
    path: str = Field(min_length=1)
    max_pages: int = Field(default=10, ge=1)
    include_hash: bool = False
    max_workers: int | None = Field(default=None, ge=1)
    include_content_token: bool = False


class PdfAnalysisRequest(BaseModel):
    path: str = Field(min_length=1)
    include_hash: bool = False
    max_workers: int | None = Field(default=None, ge=1)
    # Named differently from PdfCheckRequest's include_content_token: this
    # endpoint always covers the whole document (no max_pages), so unlike
    # there, "fingerprint" is never misleading here.
    include_fingerprint: bool = False


class PdfFingerprintRequest(BaseModel):
    path: str = Field(min_length=1)
    max_pages: int | None = Field(default=None, ge=1)
    max_workers: int | None = Field(default=None, ge=1)


class OcrPagesRequest(BaseModel):
    path: str = Field(min_length=1)
    page_indexes: list[int] = Field(min_length=1)
    # 2-letter codes, e.g. ["ar"] or ["en", "fr"]. Omit (null) for
    # auto-detection. Duplicates are dropped, order kept.
    language: list[LanguageCode] | None = Field(default=None, min_length=1)
    # Pages OCR'd at once. Default: the server's CPU count.
    max_workers: int | None = Field(default=None, ge=1)
    dpi: int = Field(default=300, ge=72, le=600)
    clean: bool = True


AnalyzePagesModel = Literal["tesseract", "paddle", "hybrid"]


class AnalyzePagesRequest(BaseModel):
    path: str = Field(min_length=1)
    # "tesseract": Tesseract lines grouped by its paragraphs (default).
    # "paddle": PaddleOCR layout regions as parts, with labels. See
    # docs/analyze-pages.md.
    model: AnalyzePagesModel = "tesseract"
    # "paddle" only: lighter models, several times faster on CPU, less
    # accurate regions and boxes. Models per profile: app/config.py.
    fast: bool = False
    # "paddle" only: question markers mode. Coloured number badges and
    # "2." / "A." text markers are found, each starts its own part and is
    # returned as the part's `marker`. Tuned to the designs tested (see
    # docs/analyze-pages.md), so opt-in. Off: a number the layout put in a
    # part of its own is only merged into its question's part.
    markers: bool = False
    # "paddle" only, opt-in because it's slower: PaddleOCR-VL instead of
    # PP-StructureV3. Reads text in context (usually better), but returns
    # one box per block, not per line, and can occasionally skip text.
    vl: bool = False
    # Opt-in, any model: on right-to-left pages whose reading order goes
    # left column first, re-sort the parts right to left by layout.
    # Helps two-column text; can hurt pages with grids of exercises.
    rtl_order: bool = False
    # Opt-in, any model: each page's "printed_page", the page number as
    # printed, read from the PDF's text layer (null for scanned pages or
    # numbers drawn as images). Adds a few ms per page.
    printed_page: bool = False
    page_indexes: list[int] = Field(min_length=1)
    # Same as /ocr-pages: 2-letter codes, or omit for auto-detection.
    language: list[LanguageCode] | None = Field(default=None, min_length=1)
    dpi: int = Field(default=300, ge=72, le=600)
    # OCR pages processed at once. Default: the server's CPU count.
    max_workers: int | None = Field(default=None, ge=1)
    # Units of every box and of page_width/page_height. None: PDF points
    # (1/72 inch). A number: pixels of the page rendered at that dpi, e.g.
    # 96 for a viewer showing 96-dpi page images. Unrelated to `dpi`,
    # which only sets the OCR render resolution.
    coordinates_dpi: int | None = Field(default=None, ge=1, le=1200)
    # False: no grouping, every line is a part of its own (same response
    # shape, each part holding one line). For the smallest, most precise
    # boxes. Any model.
    group_lines: bool = True

    @model_validator(mode="after")
    def _fast_needs_paddle(self):
        if self.fast and self.model not in ("paddle", "hybrid"):
            raise ValueError('"fast" only applies to models "paddle" and "hybrid"')
        if self.markers and self.model not in ("paddle", "hybrid"):
            raise ValueError('"markers" only applies to models "paddle" and "hybrid"')
        if self.vl and self.model != "paddle":
            raise ValueError('"vl" only applies to model "paddle"')
        if self.vl and (self.fast or self.markers):
            raise ValueError('"fast" and "markers" don\'t apply with "vl"')
        return self


class AnalyzeSectionsRequest(BaseModel):
    """/analyze-sections: /analyze-pages with model "paddle", its parts
    grouped into sections (a title and the parts under it)."""
    # Unknown fields (e.g. "model") are an error, not silently ignored:
    # this endpoint always uses PaddleOCR.
    model_config = ConfigDict(extra="forbid")

    path: str = Field(min_length=1)
    # "paddle": layout titles start sections. "tesseract": no layout
    # labels, so titles are found by size (short parts in a larger font).
    model: AnalyzePagesModel = "paddle"
    page_indexes: list[int] = Field(min_length=1)
    language: list[LanguageCode] | None = Field(default=None, min_length=1)
    dpi: int = Field(default=300, ge=72, le=600)
    fast: bool = False
    markers: bool = False

    @model_validator(mode="after")
    def _paddle_only_options(self):
        if self.model == "tesseract" and (self.fast or self.markers):
            raise ValueError('"fast" and "markers" only apply to models "paddle" and "hybrid"')
        return self


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    # KittenTTS 2 voice name, e.g. "Arabic" (its Arabic voice). Omitted:
    # the model's default voice.
    voice: str | None = None
    # Language code, e.g. "ar": KittenTTS 2 nano / pico / mini only.
    language: str | None = None
    # Decoding preset, "stable" or "expressive": kitten-tts-2 only.
    preset: str | None = None
    # Speaking rate, 1.0 = normal: nano / pico / mini only.
    speed: float | None = Field(default=None, gt=0)
    # The model's text normalizer is tuned for English: false for other languages.
    normalize: bool | None = None
    # stream only: the most characters per piece (default 120; the first
    # piece at most 60). Split at sentence ends, then clause marks, then
    # spaces. Smaller: first audio sooner, more joins.
    chunk_chars: int | None = Field(default=None, ge=20, le=1000)
    # true: application/x-ndjson, one line per piece as soon as it is spoken
    # ({"index", "audio": base64 WAV, "seconds", "elapsed"}), then
    # {"done": true, ..., "saved": path} or {"error"}. false: one WAV file.
    stream: bool = False


class EmbedRequest(BaseModel):
    # A model from app/embed_models.json, started in the admin panel
    # (Models → Embedding models), e.g. "Qwen/Qwen3-Embedding-0.6B".
    model: str
    # One text or up to 256.
    input: str | list[str] = Field(min_length=1)
    # "query" for search queries (the model's query instruction is added),
    # "document" for the texts searched.
    input_type: Literal["document", "query"] = "document"
    # Shorter vectors, for models that allow it (Qwen3, EmbeddingGemma); see
    # GET /embed/models. Omitted: the model's full size.
    dimensions: int | None = Field(default=None, ge=32)
    # Keyword weights per token as well ({token: weight}): BGE-M3 only.
    sparse: bool = False
    # Unit-length vectors (cosine similarity = dot product).
    normalize: bool = True
