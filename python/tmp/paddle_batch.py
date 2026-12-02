"""One-off: does PP-StructureV3 use text_recognition_batch_size?

  docker compose exec api python tmp/paddle_batch.py <pdf path> <page_index>

Keep the API idle while this runs.
"""
import inspect
import statistics
import sys
import time

import numpy as np
import pymupdf
from paddleocr import PPStructureV3

path, page_index = sys.argv[1], int(sys.argv[2])

params = inspect.signature(PPStructureV3.__init__).parameters
print("accepts text_recognition_batch_size:", "text_recognition_batch_size" in params)
print("batch-related params:", [p for p in params if "batch" in p])

pix = pymupdf.open(path)[page_index].get_pixmap(dpi=300, alpha=False)
image = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, ::-1].copy()

base = dict(
    use_formula_recognition=True,
    use_table_recognition=False,
    use_seal_recognition=False,
    use_chart_recognition=False,
    use_doc_orientation_classify=False,
    use_doc_unwarping=False,
    use_textline_orientation=False,
    layout_detection_model_name="PP-DocLayout-M",
    text_detection_model_name="PP-OCRv5_mobile_det",
    formula_recognition_model_name="PP-FormulaNet_plus-S",
    use_region_detection=False,
    text_recognition_model_name="arabic_PP-OCRv5_mobile_rec",
)

for batch in (1, 8):
    pipeline = PPStructureV3(**base, text_recognition_batch_size=batch)
    list(pipeline.predict(image))  # warm-up, not timed
    times = []
    for _ in range(3):
        t = time.perf_counter()
        list(pipeline.predict(image))
        times.append(time.perf_counter() - t)
    print(f"batch={batch} runs={[round(x, 1) for x in times]} median={statistics.median(times):.1f}s", flush=True)
