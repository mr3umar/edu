import logging
from collections import Counter
from dataclasses import dataclass

logger = logging.getLogger(__name__)

# Sentinel for "no real text to classify" (e.g. a blank or purely numeric/
# symbolic page) — distinct from a real language code we simply haven't
# registered, so it never logs the "missing profile" warning below.
UNKNOWN_LANGUAGE = "unknown"


@dataclass(frozen=True)
class LanguageProfile:
    code: str               # ISO 639-1, matches py3langid's output
    name: str                # human-readable, for logs
    tesseract_lang: str      # Tesseract language pack name
    extraction_model: str    # "qalam" or "fitz"


# Single source of truth for everything per-language. Adding a new
# language later is one new entry here (plus installing its Tesseract
# language pack on the server) — no other file needs to change.
LANGUAGE_REGISTRY: dict[str, LanguageProfile] = {
    "ar": LanguageProfile("ar", "Arabic", "ara", "qalam"),
    "en": LanguageProfile("en", "English", "eng", "fitz"),
    "zh": LanguageProfile("zh", "Chinese", "chi_sim", "fitz"),
    "hi": LanguageProfile("hi", "Hindi", "hin", "fitz"),
    "es": LanguageProfile("es", "Spanish", "spa", "fitz"),
    "fr": LanguageProfile("fr", "French", "fra", "fitz"),
    "bn": LanguageProfile("bn", "Bengali", "ben", "fitz"),
    "pt": LanguageProfile("pt", "Portuguese", "por", "fitz"),
    "ru": LanguageProfile("ru", "Russian", "rus", "fitz"),
    "ur": LanguageProfile("ur", "Urdu", "urd", "fitz"),
}

DEFAULT_PROFILE = LanguageProfile(UNKNOWN_LANGUAGE, "Unknown", "eng", "fitz")

# Representative Unicode script ranges per registered language — used
# only as a secondary, deterministic signal for detecting a clearly
# different second script substantially present in the same sample (e.g.
# Arabic + Chinese on one page), never for primary language ID (that
# stays py3langid's job, since script alone can't distinguish languages
# sharing a script — Arabic vs Urdu here, deliberately identical).
SCRIPT_RANGES: dict[str, tuple[tuple[int, int], ...]] = {
    "ar": ((0x0600, 0x06FF), (0x0750, 0x077F), (0x08A0, 0x08FF), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF)),
    "ur": ((0x0600, 0x06FF), (0x0750, 0x077F), (0x08A0, 0x08FF), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF)),
    "en": ((0x0041, 0x005A), (0x0061, 0x007A), (0x00C0, 0x00FF)),
    "fr": ((0x0041, 0x005A), (0x0061, 0x007A), (0x00C0, 0x00FF)),
    "es": ((0x0041, 0x005A), (0x0061, 0x007A), (0x00C0, 0x00FF)),
    "pt": ((0x0041, 0x005A), (0x0061, 0x007A), (0x00C0, 0x00FF)),
    "ru": ((0x0400, 0x04FF),),
    "zh": ((0x4E00, 0x9FFF), (0x3400, 0x4DBF)),
    "hi": ((0x0900, 0x097F),),
    "bn": ((0x0980, 0x09FF),),
}


def get_language_profile(code: str) -> LanguageProfile:
    if code == UNKNOWN_LANGUAGE:
        return DEFAULT_PROFILE

    profile = LANGUAGE_REGISTRY.get(code)

    if profile is None:
        # Shouldn't happen via detect_model/detect_languages, since those
        # restrict py3langid to LANGUAGE_REGISTRY's own keys — but stays
        # safe if this is ever called directly with an unexpected code.
        logger.warning("No language profile for code=%r, using defaults", code)
        return DEFAULT_PROFILE

    return profile


def tesseract_lang_string(codes: list[str]) -> str:
    """Our 2-letter codes -> Tesseract's "+"-joined pack string, e.g.
    ["ar", "zh"] -> "ara+chi_sim". The API only ever speaks 2-letter
    codes; Tesseract pack names stay an internal detail of this mapping.
    "unknown" is dropped; an empty result falls back to the default pack.
    """
    packs = [
        get_language_profile(code).tesseract_lang
        for code in codes
        if code != UNKNOWN_LANGUAGE
    ]

    if not packs:
        return DEFAULT_PROFILE.tesseract_lang

    return "+".join(dict.fromkeys(packs))


def merge_language_shares(
    page_shares: list[list[dict]], weights: list[float] | None = None
) -> list[dict]:
    """Combine per-page [{language, percent}] arrays into one array.

    Each page's shares are scaled by its weight (e.g. its character count,
    so a near-blank page doesn't count as much as a full one), then
    renormalized to percentages. Without weights, every page counts
    equally. "unknown" is dropped whenever any real language is present —
    a blank page says nothing about the rest of the document — and is
    only returned on its own if nothing else was detected.
    """
    if weights is None:
        weights = [1.0] * len(page_shares)

    totals: dict[str, float] = {}

    for shares, weight in zip(page_shares, weights):
        for share in shares:
            if share["language"] == UNKNOWN_LANGUAGE:
                continue

            totals[share["language"]] = (
                totals.get(share["language"], 0.0) + share["percent"] * weight
            )

    grand_total = sum(totals.values())

    if grand_total <= 0:
        return [{"language": UNKNOWN_LANGUAGE, "percent": 100.0}]

    return [
        {"language": lang, "percent": round(amount / grand_total * 100, 1)}
        for lang, amount in sorted(totals.items(), key=lambda kv: kv[1], reverse=True)
    ]


def primary_language(shares: list[dict]) -> str:
    """The largest real (non-"unknown") share, or "unknown" if none."""
    known = [s for s in shares if s["language"] != UNKNOWN_LANGUAGE]

    if not known:
        return UNKNOWN_LANGUAGE

    return max(known, key=lambda s: s["percent"])["language"]


def summarize_languages(
    page_shares: list[list[dict]],
    directions: list[str],
    weights: list[float] | None = None,
) -> dict:
    """Document-level summary, derived from per-page results rather than
    reclassifying concatenated text — a mixed-language document read as
    one blob can give an answer that matches neither page's real language.
    """
    language = merge_language_shares(page_shares, weights)
    direction = Counter(directions).most_common(1)[0][0] if directions else "ltr"

    return {"language": language, "direction": direction}
