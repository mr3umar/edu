from PIL import Image

from surya.ocr import run_ocr
from surya.model.detection.segformer import (
    load_model as load_det_model,
    load_processor as load_det_processor,
)
from surya.model.recognition.model import load_model as load_rec_model
from surya.model.recognition.processor import load_processor as load_rec_processor

import os

os.environ["TORCH_DEVICE"] = "cpu"

# Load image
image = Image.open("./tmp/16.png").convert("RGB")

# Load models
det_processor = load_det_processor()
det_model = load_det_model()

rec_model = load_rec_model()
rec_processor = load_rec_processor()

# Run OCR
results = run_ocr(
    [image],
    [["ar", "en"]],
    det_model,
    det_processor,
    rec_model,
    rec_processor,
)

# Extract text only
for page in results:
    for line in page.text_lines:
        print(line.text)