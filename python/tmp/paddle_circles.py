"""One-off: why did circled question numbers 22-25 disappear when formula
recognition was turned off?

  docker compose run --rm api python tmp/paddle_circles.py <pdf path> <page_index> on
  docker compose run --rm api python tmp/paddle_circles.py <pdf path> <page_index> off
  (optional 4th argument: dpi, default 300; 200 needs much less memory)
  (optional 5th argument: text detection unclip ratio, "-" for PaddleOCR's default)
  (optional 6th argument: text detection pixel threshold; default PaddleOCR's)

Stop the API first (docker compose stop): one pipeline per run, to fit in
memory. Prints every OCR line in the question-number column
(x 415-445 pt, y 600-760 pt).
"""
import sys

import numpy as np
import pymupdf
from paddleocr import PPStructureV3

path, page_index, mode = sys.argv[1], int(sys.argv[2]), sys.argv[3]
DPI = int(sys.argv[4]) if len(sys.argv) > 4 else 300
UNCLIP = float(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] != "-" else None
THRESH = float(sys.argv[6]) if len(sys.argv) > 6 else None
assert mode in ("on", "off"), "third argument: on or off (formula recognition)"
scale = 72.0 / DPI

pix = pymupdf.open(path)[page_index].get_pixmap(dpi=DPI, alpha=False)
image = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, ::-1].copy()

base = dict(
    use_table_recognition=False,
    use_seal_recognition=False,
    use_chart_recognition=False,
    use_doc_orientation_classify=False,
    use_doc_unwarping=False,
    use_textline_orientation=False,
    text_recognition_model_name="arabic_PP-OCRv5_mobile_rec",
    text_recognition_batch_size=8,
)

for formulas in (mode == "on",):
    options = dict(base, use_formula_recognition=formulas)
    if UNCLIP is not None:
        options["text_det_unclip_ratio"] = UNCLIP
    if THRESH is not None:
        options["text_det_thresh"] = THRESH
    if formulas:
        options["formula_recognition_model_name"] = "PP-FormulaNet_plus-S"
    print("loading models...", flush=True)
    pipeline = PPStructureV3(**options)
    print("models loaded, running the page...", flush=True)
    data = list(pipeline.predict(image))[0].json
    print("page done", flush=True)
    res = data.get("res", data)
    ocr = res.get("overall_ocr_res") or {}
    texts = ocr.get("rec_texts") or []
    scores = ocr.get("rec_scores") or []
    def in_column(poly):
        xs = [p[0] * scale for p in poly]
        ys = [p[1] * scale for p in poly]
        return 415 <= min(xs) and max(xs) <= 445 and 600 <= min(ys) <= 760, xs, ys

    detected = [poly for poly in (ocr.get("dt_polys") or []) if in_column(poly)[0]]
    print(f"=== formulas={formulas} dpi={DPI} unclip={UNCLIP or 'default'} thresh={THRESH or 'default'}: "
          f"{len(detected)} boxes detected in the column ===", flush=True)
    # The sentence lines of questions 22-25: where their boxes end on the
    # right shows whether the circle got merged in (x > ~424 pt).
    for text, poly in zip(texts, ocr.get("rec_polys") or []):
        xs = [p[0] * scale for p in poly]
        ys = [p[1] * scale for p in poly]
        if max(xs) - min(xs) > 200 and 600 <= min(ys) <= 740:
            print(f"  sentence x={min(xs):.0f}-{max(xs):.0f} y={min(ys):.0f} text={text[:30]!r}")
    for poly in detected:
        _, xs, ys = in_column(poly)
        print(f"  detected x={min(xs):.0f}-{max(xs):.0f} y={min(ys):.0f}-{max(ys):.0f}")
    for text, score, poly in zip(texts, scores, ocr.get("rec_polys") or []):
        ok, xs, ys = in_column(poly)
        if ok:
            print(f"  recognized x={min(xs):.0f}-{max(xs):.0f} y={min(ys):.0f}-{max(ys):.0f} "
                  f"text={text!r} score={float(score):.2f}")
    del pipeline
