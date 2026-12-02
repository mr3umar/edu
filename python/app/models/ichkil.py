import time
from threading import Lock

import ichkil

_lock = Lock()
_model = None


def load_ichkil():
    global _model

    if _model is not None:
        return

    with _lock:
        if _model is None:
            _model = ichkil.Diacritizer(num_threads=1)


def is_loaded() -> bool:
    return _model is not None


def run_ichkil(text: str):
    load_ichkil()

    with _lock:
        start = time.perf_counter()

        result = _model.diacritize(text)

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }
