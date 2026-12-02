import time
from threading import Lock

_lock = Lock()
_model = None


def load_catt():
    global _model

    if _model is not None:
        return

    with _lock:
        if _model is None:
            from catt_tashkeel import CATTEncoderOnly
            _model = CATTEncoderOnly()


def is_loaded() -> bool:
    return _model is not None


def run_catt(text: str):
    load_catt()

    with _lock:
        start = time.perf_counter()

        result = _model.do_tashkeel(text, verbose=False)

        elapsed = (time.perf_counter() - start) * 1000

    return {
        "text": result,
        "time_ms": round(elapsed, 2),
    }
