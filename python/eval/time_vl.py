"""Time /analyze-pages with "vl": true.

Runs inside the api container on the GPU machine, from /app:

    docker compose -f deploy/docker-compose.gpu.yml exec api python eval/time_vl.py

Default: the test pages (eval/pages.json), one request per page against
one request per PDF with all its test pages.

With --pdf: a run of consecutive pages of one book, sent in requests of
each --batch size, to find the best number of pages per request:

    docker compose -f deploy/docker-compose.gpu.yml exec api python eval/time_vl.py \\
        --pdf ../server/files/pdf/<id> --start 20 --count 64 --batch 8 16 32

The same pages are read once per batch size. vLLM caches page images it
has seen, so later sizes are slightly flattered; use --order to change
which goes first. A first request warms the models up (not timed). The
API log's per_page= lines show each call. To also try more pages per
call inside a request, set PADDLE_VL_PAGES_PER_CALL on the api service.
"""

import argparse
import json
import os
import time
import urllib.request
from collections import OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))


def call(api: str, path: str, indexes: list[int]) -> float:
    body = {"path": path, "page_indexes": indexes, "model": "paddle", "vl": True}
    request = urllib.request.Request(api.rstrip("/") + "/analyze-pages", data=json.dumps(body).encode(),
                                     headers={"Content-Type": "application/json"})
    t0 = time.time()
    with urllib.request.urlopen(request, timeout=3600) as response:
        response.read()
    return time.time() - t0


def test_pages(args) -> None:
    by_pdf = OrderedDict()
    for page in json.load(open(args.pages, encoding="utf-8")):
        by_pdf.setdefault(page["path"], []).append(page["page_index"])
    total_pages = sum(len(v) for v in by_pdf.values())

    first_path, first_indexes = next(iter(by_pdf.items()))
    print(f"warm-up: {call(args.api, first_path, first_indexes[:1]):.1f}s")

    per_page = 0.0
    for path, indexes in by_pdf.items():
        for index in indexes:
            per_page += call(args.api, path, [index])
    print(f"per page: {per_page:.1f}s for {total_pages} pages ({per_page / total_pages:.2f}s/page)")

    together = 0.0
    for path, indexes in by_pdf.items():
        together += call(args.api, path, indexes)
    print(f"together: {together:.1f}s for {total_pages} pages ({together / total_pages:.2f}s/page), "
          f"{per_page / together:.1f}x")


def book_run(args) -> None:
    pages = list(range(args.start, args.start + args.count))
    print(f"warm-up: {call(args.api, args.pdf, [max(0, args.start - 1)]):.1f}s")
    print(f"{args.count} pages ({args.start}-{pages[-1]})")
    sizes = args.batch if args.order == "asc" else list(reversed(args.batch))
    for size in sizes:
        total, slowest = 0.0, 0.0
        for k in range(0, len(pages), size):
            seconds = call(args.api, args.pdf, pages[k:k + size])
            total += seconds
            slowest = max(slowest, seconds)
        print(f"batch {size:>3}: {total:6.1f}s total, {total / len(pages):.2f}s/page, "
              f"slowest request {slowest:.1f}s")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", default="http://localhost:8000")
    ap.add_argument("--pages", default=os.path.join(HERE, "pages.json"))
    ap.add_argument("--pdf", help="time a run of consecutive pages of this PDF instead of the test pages")
    ap.add_argument("--start", type=int, default=20, help="first page index (with --pdf)")
    ap.add_argument("--count", type=int, default=64, help="number of pages (with --pdf)")
    ap.add_argument("--batch", type=int, nargs="+", default=[8, 16, 32], help="pages per request to try")
    ap.add_argument("--order", choices=["asc", "desc"], default="asc", help="order of batch sizes")
    args = ap.parse_args()
    if args.pdf:
        book_run(args)
    else:
        test_pages(args)


if __name__ == "__main__":
    main()
