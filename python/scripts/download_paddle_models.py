"""Download the PaddleOCR models /analyze-pages (model="paddle") uses.

Run from the project root, once per machine:

    python3.11 scripts/download_paddle_models.py ar en
    python3.11 scripts/download_paddle_models.py --fast ar   # also the "fast" profile's models

Downloads the shared layout and text detection models plus the
recognition model for each language given (default: ar), using exactly
the settings the service uses, into ~/.paddlex/official_models of the
user running it. Already-downloaded models are reused.

Without internet on the server: run this on a machine with internet,
then copy ~/.paddlex/official_models to the same place in the home folder
of the user that runs the server.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.paddle_layout import SUPPORTED_LANGUAGES, preload  # noqa: E402


def main() -> int:
    args = sys.argv[1:]
    fast = "--fast" in args
    languages = [code.lower() for code in args if code != "--fast"] or ["ar"]
    unknown = [code for code in languages if code not in SUPPORTED_LANGUAGES]

    if unknown:
        print(f"Unsupported language(s): {unknown}. Supported: {sorted(SUPPORTED_LANGUAGES)}")
        return 2

    print(f"Downloading/loading PaddleOCR models for: {', '.join(languages)}")
    preload(languages)

    if fast:
        print("Also the fast profile's models")
        preload(languages, fast=True)
    print("Done. Models are in ~/.paddlex/official_models")
    return 0


if __name__ == "__main__":
    sys.exit(main())
