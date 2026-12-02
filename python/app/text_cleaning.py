import re
import unicodedata

import ftfy

# Zero-width / invisible formatting characters that regularly leak into
# PDF-extracted text (e.g. from Arabic ligature shaping) but carry no
# meaning once the text is treated as plain text. Includes the bidi
# control marks (LRM/RLM/ALM) Tesseract emits to preserve left-to-right/
# right-to-left ordering — meaningful for rendering, not for plain text.
_ZERO_WIDTH_CHARS = "﻿​‌‍⁠‎‏؜"

# Letters and combining marks only, never digits/punctuation/space, so
# a genuine run of repeated digits (e.g. "1000") is never touched.
_STUTTER_CATEGORIES = {"Lo", "Mn", "Lm"}

# Minimum run length before a repeated character is treated as a
# duplication artifact rather than legitimate text (e.g. the real
# double-lam in "الله" is a run of 2, so this must stay above that).
_MIN_STUTTER_RUN = 3


def _collapse_stutter(text: str) -> str:
    """Collapse runs of a character repeated 3+ times in a row.

    Some PDFs fake bold Arabic text by drawing each glyph's strokes
    multiple times, which extracts as the same letter/diacritic
    repeated several times in a row (e.g. "إإإذذذااا" for "إذا").
    """
    result = []
    i = 0
    n = len(text)

    while i < n:
        ch = text[i]
        j = i + 1

        while j < n and text[j] == ch:
            j += 1

        run_length = j - i

        if run_length >= _MIN_STUTTER_RUN and unicodedata.category(ch) in _STUTTER_CATEGORIES:
            result.append(ch)
        else:
            result.append(text[i:j])

        i = j

    return "".join(result)


def clean_text(text: str) -> str:
    if not text:
        return ""

    # Fix common Unicode encoding problems (mojibake, etc.)
    text = ftfy.fix_text(text)

    # Canonical Unicode normalization
    text = unicodedata.normalize("NFC", text)

    # Remove BOM and other zero-width formatting characters
    text = "".join(ch for ch in text if ch not in _ZERO_WIDTH_CHARS)

    # Drop the Unicode replacement character: it marks a glyph (often an
    # icon/figure marker) with no text equivalent, not a fixable encoding
    # error, so there is nothing to recover here.
    text = text.replace("�", "")

    # Collapse fake-bold letter/diacritic stuttering (see _collapse_stutter)
    text = _collapse_stutter(text)

    # Normalize line endings
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    # Drop control characters (except \n\t) and collapse any other
    # whitespace to a plain space, in a single pass.
    chars = []
    for ch in text:
        if ch == "\n" or ch == "\t":
            chars.append(ch)
        elif unicodedata.category(ch) == "Cc":
            continue
        elif ch.isspace():
            chars.append(" ")
        else:
            chars.append(ch)
    text = "".join(chars)

    # Collapse repeated spaces without merging lines
    text = re.sub(r"[^\S\n]+", " ", text)

    # Remove trailing/leading spaces from each line
    text = "\n".join(line.strip() for line in text.split("\n"))

    # Limit excessive blank lines while preserving paragraph breaks
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


def inspect_text(text: str) -> dict:
    suspicious = []

    for i, ch in enumerate(text):
        category = unicodedata.category(ch)

        if ch == "�":
            reason = "Unicode replacement character"
        elif category == "Co":
            reason = "Private-use character"
        elif category == "Cs":
            reason = "Surrogate character"
        elif category == "Cc" and ch not in "\n\r\t":
            reason = "Unexpected control character"
        else:
            continue

        suspicious.append({
            "index": i,
            "character": repr(ch),
            "codepoint": f"U+{ord(ch):04X}",
            "reason": reason,
            "context": text[max(0, i - 20):i + 20],
        })

    return {
        "has_issues": bool(suspicious),
        "issue_count": len(suspicious),
        "issues": suspicious,
    }
