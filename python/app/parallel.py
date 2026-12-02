import atexit
import multiprocessing
import os
from concurrent.futures import ProcessPoolExecutor
from typing import Callable

# PyMuPDF documents that it does not support being used from multiple
# threads — even separate Document instances — because of an internal
# shared cache in the underlying MuPDF library; only separate processes
# are safe. "spawn" (not the Linux default "fork") avoids forking this
# app's process while it already has torch's own native threads alive.
MP_CONTEXT = multiprocessing.get_context("spawn")

# os.cpu_count() reports the host's total CPUs, not any cgroup/container
# quota actually available to this process — measured speedup in practice
# came in well under what a higher count would imply, so this stays a
# deliberate, conservative cap rather than trusting that count directly.
DEFAULT_MAX_WORKERS = min(os.cpu_count() or 4, 4)

_default_executor: ProcessPoolExecutor | None = None


def _get_default_executor() -> ProcessPoolExecutor:
    """A persistent pool, started once and reused across every call.

    Spawning a worker process here is not cheap: each fresh "spawn"
    process has to re-import pymupdf, qalam, py3langid and ftfy from
    scratch before it can do anything — measured at several seconds,
    dwarfing the actual per-page work for anything but very large
    documents. Recreating the pool on every request pays that cost
    every time; reusing one persistent pool pays it once per worker.
    """
    global _default_executor

    if _default_executor is None:
        _default_executor = ProcessPoolExecutor(
            max_workers=DEFAULT_MAX_WORKERS, mp_context=MP_CONTEXT
        )
        atexit.register(_default_executor.shutdown)

    return _default_executor


def page_range_chunks(total: int, num_chunks: int) -> list[tuple[int, int]]:
    num_chunks = max(1, min(num_chunks, total))
    chunk_size = -(-total // num_chunks)  # ceil division

    chunks = []
    start = 0

    while start < total:
        end = min(start + chunk_size, total)
        chunks.append((start, end))
        start = end

    return chunks


def run_parallel(
    worker: Callable[[str, int, int], tuple[list[dict], float]],
    path: str,
    total: int,
    max_workers: int | None,
) -> tuple[list[dict], list[float], int]:
    """Runs `worker(path, start, end) -> (results, elapsed_seconds)` for
    disjoint page-range chunks covering [0, total), returning the merged
    results in order plus each chunk's own elapsed time for visibility.

    Uses the shared persistent pool when `max_workers` is left as the
    default — only spins up a one-off pool (same cold-start cost as
    before) when a caller explicitly asks for a different worker count,
    since a fixed-size persistent pool can't be resized after creation.
    """
    if max_workers is None:
        executor = _get_default_executor()
        num_workers = DEFAULT_MAX_WORKERS
        owns_executor = False
    else:
        executor = ProcessPoolExecutor(max_workers=max_workers, mp_context=MP_CONTEXT)
        num_workers = max_workers
        owns_executor = True

    chunks = page_range_chunks(total, num_workers)

    try:
        futures = [executor.submit(worker, path, start, end) for start, end in chunks]

        results = []
        chunk_times = []

        for future in futures:
            chunk_results, elapsed = future.result()
            results.extend(chunk_results)
            chunk_times.append(elapsed)

        return results, chunk_times, len(chunks)
    finally:
        if owns_executor:
            executor.shutdown()
