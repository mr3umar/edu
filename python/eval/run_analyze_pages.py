"""Score this service's own /analyze-pages on the test pages: model
"paddle" (PP-StructureV3), "hybrid" or "tesseract".

Runs inside the api container on the GPU machine, from /app, calling the
API there:

    docker compose -f deploy/docker-compose.gpu.yml exec api \
        python eval/run_analyze_pages.py --model paddle
    docker compose -f deploy/docker-compose.gpu.yml exec api \
        python eval/score.py /server/eval-runs/api-paddle

Each part becomes one item (its text, its layout label as the type). Like
PaddleOCR-VL, parts carry no question numbers or parents: compare
"words", "pagetext" and "order".
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))

# Layout labels -> test item types (same as for PaddleOCR-VL).
_TYPES = {
    "doc_title": "title", "paragraph_title": "title",
    "table": "table",
    "image": "figure", "chart": "figure", "figure": "figure",
    "figure_title": "figure", "chart_title": "figure", "table_title": "text",
    "header": "footer", "footer": "footer", "number": "footer",
    "header_image": "footer", "footer_image": "footer", "footnote": "footer",
    "aside_text": "note",
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="paddle", choices=["paddle", "hybrid", "tesseract"])
    ap.add_argument("--name", help="run name (default: api-<model>)")
    ap.add_argument("--api", default="http://localhost:8000")
    ap.add_argument("--language", default="ar")
    ap.add_argument("--pages", default=os.path.join(HERE, "pages.json"))
    ap.add_argument("--out", default="/server/eval-runs")
    ap.add_argument("--rtl-order", action="store_true", help='send "rtl_order": true')
    args = ap.parse_args()

    out_dir = os.path.join(args.out, args.name or f"api-{args.model}" + ("-rtl" if args.rtl_order else ""))
    os.makedirs(out_dir, exist_ok=True)

    for page in json.load(open(args.pages, encoding="utf-8")):
        body = {"path": page["path"], "page_indexes": [page["page_index"]], "model": args.model,
                "language": [args.language], "rtl_order": args.rtl_order}
        request = urllib.request.Request(args.api.rstrip("/") + "/analyze-pages", data=json.dumps(body).encode(),
                                         headers={"Content-Type": "application/json"})
        t0 = time.time()
        try:
            with urllib.request.urlopen(request, timeout=1800) as response:
                reply = json.load(response)
        except urllib.error.HTTPError as e:
            print(f"{page['id']}: HTTP {e.code}: {e.read().decode(errors='replace')[:300]}")
            continue
        seconds = time.time() - t0

        parts = reply["pages"][0]["parts"]
        items = [{
            "id": part["id"],
            "type": _TYPES.get(part.get("label") or "text", "text"),
            "label": part.get("label"),
            "number": None,
            "text": " ".join(part["content"].split()),
            "parent": None,
        } for part in parts]

        with open(os.path.join(out_dir, page["id"] + ".json"), "w", encoding="utf-8") as f:
            json.dump({"page": page["id"], "seconds": round(seconds, 1), "items": items},
                      f, ensure_ascii=False, indent=1)
        print(f"{page['id']}: {len(items)} parts, {seconds:.1f}s")


if __name__ == "__main__":
    sys.exit(main())
