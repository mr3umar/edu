import re
import time
from concurrent.futures import ThreadPoolExecutor

# Mishkal is not thread-safe, so it is initialized and used in one
# dedicated worker thread rather than via asyncio.to_thread.
executor = ThreadPoolExecutor(max_workers=1)

_model = None


def load_mishkal():
    global _model

    if _model is None:
        from mishkal.tashkeel import TashkeelClass
        _model = TashkeelClass()


def is_loaded() -> bool:
    return _model is not None


def _clean_output(text: str) -> str:
    text = re.sub(r"[\x00-\x08\x0B-\x1F\x7F]", "", text)
    return text.strip()


def run_mishkal(text: str):
    load_mishkal()

    start = time.perf_counter()

    result = _clean_output(_model.tashkeel(text))

    elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }


def shutdown():
    executor.shutdown(wait=False)
