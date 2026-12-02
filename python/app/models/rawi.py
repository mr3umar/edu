import time
from threading import Lock

from text2tashkeel import Diacritizer

_lock = Lock()
_model = None


def init_rawi():
    """Rawi is loaded once at application startup, not lazily."""
    global _model
    _model = Diacritizer("rawi-ensemble")


def shutdown_rawi():
    global _model
    _model = None


def is_loaded() -> bool:
    return _model is not None


def run_rawi(text: str):
    if _model is None:
        raise RuntimeError("Rawi model is not initialized")

    with _lock:
        start = time.perf_counter()

        result = _model.diacritize(text)

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }
