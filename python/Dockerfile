# syntax=docker/dockerfile:1
# Linux development/runtime image for this service.
#
# Why Linux: PaddlePaddle's Linux builds include MKL-DNN (Intel's CPU
# acceleration library); its macOS builds don't, which makes PaddleOCR many
# times slower on a Mac. See docs/development.md.
#
# CPU image. For an NVIDIA GPU server, see the GPU notes in
# docs/development.md.

FROM python:3.11-slim-bookworm

# Tesseract with a language pack for every language in LANGUAGE_REGISTRY
# (app/languages.py), plus the system libraries PaddleOCR / OpenCV need.
RUN apt-get update && apt-get install -y --no-install-recommends \
        tesseract-ocr \
        tesseract-ocr-ara tesseract-ocr-eng tesseract-ocr-chi-sim \
        tesseract-ocr-hin tesseract-ocr-spa tesseract-ocr-fra \
        tesseract-ocr-ben tesseract-ocr-por tesseract-ocr-rus \
        tesseract-ocr-urd \
        libgl1 libglib2.0-0 libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Dependencies before the code, so code changes don't reinstall them, in
# two layers:
# 1. requirements-stable.txt: the large packages (PaddleOCR, torch, ...).
#    This layer is rebuilt only when that file changes.
# 2. requirements.txt: everything else. Editing it doesn't touch layer 1
#    (pip sees layer 1's packages as already installed).
# The pip cache is a BuildKit cache mount: it persists across builds, so
# even a rebuilt layer reuses downloaded wheels instead of downloading
# them again. The extra index gives CPU-only torch (the default torch
# wheel bundles several GB of CUDA libraries this image doesn't use).
ENV PIP_EXTRA_INDEX_URL=https://download.pytorch.org/whl/cpu

COPY requirements-stable.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements-stable.txt

COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["python", "main.py"]
