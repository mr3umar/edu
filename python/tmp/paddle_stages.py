"""One-off: time each PaddleOCR stage and compare CPU thread counts.

  docker compose exec api python tmp/paddle_stages.py <pdf path> <page_index>

Keep the API idle while this runs. Each setting runs 3 times; the
median is reported, since single runs vary a lot.
"""
import statistics
import sys
import time

import numpy as np
import pymupdf
from paddleocr import LayoutDetection, TextDetection, TextRecognition

path, page_index = sys.argv[1], int(sys.argv[2])
DPI = 300
RUNS = 3

pix = pymupdf.open(path)[page_index].get_pixmap(dpi=DPI, alpha=False)
image = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, ::-1].copy()


def timed(fn):
    times = []
    out = None
    for _ in range(RUNS):
        t = time.perf_counter()
        out = fn()
        times.append(time.perf_counter() - t)
    return statistics.median(times), out


def crops_from(det_result):
    polys = det_result.json["res"]["dt_polys"]
    crops = []
    for poly in polys:
        xs = [int(p[0]) for p in poly]
        ys = [int(p[1]) for p in poly]
        crop = image[max(min(ys), 0):max(ys), max(min(xs), 0):max(xs)]
        if crop.size:
            crops.append(crop)
    return crops


for threads in (10, 8, 6, 4):
    print(f"--- cpu_threads={threads} ---", flush=True)
    try:
        layout = LayoutDetection(model_name="PP-DocLayout-M", cpu_threads=threads)
        det = TextDetection(model_name="PP-OCRv5_mobile_det", cpu_threads=threads)
        rec = TextRecognition(model_name="arabic_PP-OCRv5_mobile_rec", cpu_threads=threads)

        t_layout, _ = timed(lambda: list(layout.predict(image)))
        t_det, det_out = timed(lambda: list(det.predict(image)))
        crops = crops_from(det_out[0])
        t_rec1, _ = timed(lambda: list(rec.predict(crops, batch_size=1)))
        t_rec8, _ = timed(lambda: list(rec.predict(crops, batch_size=8)))

        print(f"layout={t_layout:6.2f}s det={t_det:6.2f}s lines={len(crops)} "
              f"rec(batch 1)={t_rec1:6.2f}s rec(batch 8)={t_rec8:6.2f}s", flush=True)
    except Exception as e:
        print("failed:", type(e).__name__, e, flush=True)
