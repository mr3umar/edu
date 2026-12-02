"""One-off timing check for /analyze-pages fast profile.

Run inside the container:
  docker compose exec api python tmp/paddle_timing.py <pdf path> <page_index>

Times the fast pipeline with and without formula recognition, at 300 and
200 dpi, two runs each (the first run includes warm-up).
"""
import os
import sys
import time

import fitz
import numpy as np
import paddle
from paddleocr import PPStructureV3

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import config

path, page_index = sys.argv[1], int(sys.argv[2])

print("cpus visible:", os.cpu_count())
print("mkldnn compiled:", paddle.base.core.is_compiled_with_mkldnn())
print("PADDLE_CPU_THREADS:", config.PADDLE_CPU_THREADS)

doc = fitz.open(path)


def render(dpi):
    pix = doc[page_index].get_pixmap(dpi=dpi, alpha=False)
    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
    return img[:, :, ::-1].copy()


def build(formulas):
    options = {
        "use_formula_recognition": formulas,
        "use_table_recognition": False,
        "use_seal_recognition": False,
        "use_chart_recognition": False,
        "use_doc_orientation_classify": False,
        "use_doc_unwarping": False,
        "use_textline_orientation": False,
        "text_recognition_model_name": "arabic_PP-OCRv5_mobile_rec",
    }
    for name, value in config.PADDLE_PROFILES["fast"].items():
        if value is not None and not (name == "formula_recognition_model_name" and not formulas):
            options[name] = value
    if config.PADDLE_CPU_THREADS is not None:
        options["cpu_threads"] = config.PADDLE_CPU_THREADS
    return PPStructureV3(**options)


for formulas in (True, False):
    pipeline = build(formulas)
    for dpi in (300, 200):
        image = render(dpi)
        for run in (1, 2):
            t = time.perf_counter()
            res = list(pipeline.predict(image))[0].json
            res = res.get("res", res)
            elapsed = time.perf_counter() - t
            blocks = res.get("parsing_res_list") or []
            n_formula = sum(1 for b in blocks if b.get("block_label") == "formula")
            n_lines = len((res.get("overall_ocr_res") or {}).get("rec_texts") or [])
            print(f"formulas={formulas!s:5} dpi={dpi} run={run} "
                  f"time={elapsed:6.2f}s regions={len(blocks)} formula_regions={n_formula} ocr_lines={n_lines}")
