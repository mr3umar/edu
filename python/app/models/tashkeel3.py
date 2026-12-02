import time
from threading import Lock

import torch
from transformers import AutoModel, AutoTokenizer

from app.config import DEVICE

MODEL_ID = "ahmedsamirtarjama/Tashkeel-v3"

_lock = Lock()
_model = None
_tokenizer = None


def load_tashkeel3():
    global _model, _tokenizer

    if _model is not None:
        return

    with _lock:
        if _model is None:
            _tokenizer = AutoTokenizer.from_pretrained(
                MODEL_ID,
                trust_remote_code=True,
                clean_up_tokenization_spaces=False,
            )

            _model = AutoModel.from_pretrained(
                MODEL_ID,
                trust_remote_code=True,
            ).to(DEVICE)

            _model.eval()


def is_loaded() -> bool:
    return _model is not None


def run_tashkeel3(text: str):
    load_tashkeel3()

    with _lock:
        start = time.perf_counter()

        with torch.inference_mode():
            result = _model.diacritize(
                text,
                tokenizer=_tokenizer,
                device=DEVICE,
            )

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }
