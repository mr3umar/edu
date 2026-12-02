"""Run PaddleOCR-VL on the test pages and save its answers in the test
format, to score with eval/score.py.

Runs inside the api container on the GPU machine (PaddleOCR is installed
there), from /app. Answers go under /server (outside the synced project
folder, so the next `deploy/dev.sh` doesn't delete them):

    docker compose -f deploy/docker-compose.gpu.yml exec api \
        python eval/run_paddle_vl.py --name paddle-vl
    docker compose -f deploy/docker-compose.gpu.yml exec api \
        python eval/score.py /server/eval-runs/paddle-vl --details

PaddleOCR-VL returns layout blocks in reading order, each with a label
and text. It doesn't find questions or parents, so items come back as
title/text/table/figure/footer with no number and no parent: compare its
"pagetext", "text", "found" and "order" scores, not "number" or "parent".
"""

import argparse
import html
import json
import os
import re
import sys
import time

import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))

# PaddleOCR-VL block labels -> test item types.
_TYPES = {
    "doc_title": "title", "paragraph_title": "title",
    "table": "table",
    "image": "figure", "chart": "figure", "figure": "figure",
    "figure_title": "figure", "chart_title": "figure", "table_title": "text",
    "header": "footer", "footer": "footer", "number": "footer",
    "header_image": "footer", "footer_image": "footer", "footnote": "footer",
    "aside_text": "note",
}


def table_text(content: str) -> str:
    """An HTML table as rows of "cell | cell"."""
    rows = []
    for row in re.findall(r"<tr.*?>(.*?)</tr>", content, flags=re.S | re.I):
        cells = re.findall(r"<t[dh].*?>(.*?)</t[dh]>", row, flags=re.S | re.I)
        rows.append(" | ".join(html.unescape(re.sub(r"<.*?>", "", c)).strip() for c in cells))
    return "\n".join(rows) if rows else re.sub(r"<.*?>", " ", content)


def plain_math(content: str) -> str:
    """Simple LaTeX to the test's plain form: \\frac{a}{b} -> a/b."""
    content = re.sub(r"\\(begin|end)\{[^{}]*\}|\balign\*?", " ", content)
    content = content.replace("&", " ").replace("\\\\", " ")
    content = re.sub(r"\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}", r"\1/\2", content)
    content = content.replace("$", "")
    return re.sub(r"\\[a-zA-Z]+", "", content).replace("{", "").replace("}", "")


def page_dpi(page, dpi: int, max_side: int) -> int:
    """`dpi`, lowered so the long side stays within `max_side` pixels."""
    longest = max(page.rect.width, page.rect.height)
    return max(50, min(dpi, int(max_side * 72 / longest))) if longest else dpi


def to_items(res: dict, scale: float, rtl: bool = False) -> list:
    blocks = res.get("parsing_res_list") or []
    if rtl:
        # Same re-sorting as the API with "rtl_order": true.
        sys.path.insert(0, os.path.dirname(HERE))
        from app.reading_order import rtl_order
        blocks = [b for b in blocks if b.get("block_bbox") or b.get("bbox")]
        text = " ".join(b.get("block_content") or "" for b in blocks)
        if len(blocks) > 1 and sum(1 for c in text if "\u0600" <= c <= "\u06ff") > len(text) * 0.3:
            boxes = [tuple(float(v) for v in (b.get("block_bbox") or b.get("bbox"))[:4]) for b in blocks]
            labels = [b.get("block_label") or b.get("label") or "text" for b in blocks]
            order = rtl_order(boxes, labels)
            if order != list(range(len(blocks))):
                print(f"  re-sorted right to left: {order}")
            blocks = [blocks[i] for i in order]
    items = []
    for k, block in enumerate(blocks):
        label = block.get("block_label") or block.get("label") or "text"
        content = block.get("block_content") or block.get("content") or ""
        if label == "table":
            text = table_text(content)
            text = "\n".join(plain_math(row) if "\\" in row else row for row in text.split("\n"))
        elif label in ("formula", "display_formula", "inline_formula") or "\\" in content:
            text = plain_math(content)
        else:
            text = content
        bbox = block.get("block_bbox") or block.get("bbox")
        items.append({
            "id": str(k + 1),
            "type": _TYPES.get(label, "text"),
            "label": label,
            "number": None,
            "text": re.sub(r"\s+", " ", text).strip() if label != "table" else text.strip(),
            "parent": None,
            # PDF points, like /analyze-pages, for later use.
            "box": [round(float(v) * scale, 1) for v in bbox] if bbox else None,
        })
    return items


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", default="paddle-vl")
    ap.add_argument("--dpi", type=int, default=200)
    ap.add_argument("--max-side", type=int, default=2200,
                    help="pixels on the long side at most: large pages render at a lower dpi")
    ap.add_argument("--pages", default=os.path.join(HERE, "pages.json"))
    ap.add_argument("--out", default="/server/eval-runs")
    ap.add_argument("--only", help="run one page id only")
    ap.add_argument("--repetition-penalty", type=float, default=1.05,
                    help="stops loops on a block early (0: the model's default)")
    ap.add_argument("--max-new-tokens", type=int, default=1024,
                    help="token cap per block (0: the model's default)")
    ap.add_argument("--server-url", default=os.environ.get("PADDLE_VL_SERVER_URL"),
                    help="PaddleOCR-VL's vLLM server (default: $PADDLE_VL_SERVER_URL, set in the api "
                         "container); 'none' uses Paddle's built-in engine")
    ap.add_argument("--skip-done", action="store_true", help="leave out pages that already have an answer")
    ap.add_argument("--layout-threshold", type=float, default=0,
                    help="layout model's minimum box score (0: PaddleOCR-VL's default); lower finds "
                         "small boxes such as page numbers, and more noise")
    ap.add_argument("--rtl-order", action="store_true",
                    help="re-sort blocks right to left by layout (the API's rtl_order: true)")
    ap.add_argument("--source", help="with --convert-only: read the .raw.json files of this run, "
                                     "write the answers under --name")
    ap.add_argument("--convert-only", action="store_true",
                    help="rebuild the answers from the saved .raw.json files, without running the model")
    args = ap.parse_args()
    out_dir = os.path.join(args.out, args.name)

    if args.convert_only:
        source_dir = os.path.join(args.out, args.source) if args.source else out_dir
        os.makedirs(out_dir, exist_ok=True)
        for page in json.load(open(args.pages, encoding="utf-8")):
            raw = os.path.join(source_dir, page["id"] + ".raw.json")
            if not os.path.exists(raw):
                continue
            answer = json.load(open(os.path.join(source_dir, page["id"] + ".json"), encoding="utf-8"))
            answer_file = os.path.join(out_dir, page["id"] + ".json")
            # Boxes only (unused by the scorer): rendered dpi isn't saved, so points may be off on large pages.
            answer["items"] = to_items(json.load(open(raw, encoding="utf-8")), 72.0 / args.dpi, args.rtl_order)
            with open(answer_file, "w", encoding="utf-8") as f:
                json.dump(answer, f, ensure_ascii=False, indent=1)
            print(f"{page['id']}: {len(answer['items'])} blocks converted")
        return

    try:
        from paddleocr import PaddleOCRVL
    except ImportError:
        import paddleocr
        sys.exit(f"This PaddleOCR ({getattr(paddleocr, '__version__', '?')}) has no PaddleOCRVL. In the "
                 "container: pip install -U 'paddleocr[doc-parser]'")

    os.makedirs(out_dir, exist_ok=True)
    t = time.time()
    server = None if (args.server_url or "none") == "none" else args.server_url
    pipeline = (PaddleOCRVL(vl_rec_backend="vllm-server", vl_rec_server_url=server, vl_rec_max_concurrency=16)
                if server else PaddleOCRVL())
    print(f"engine: {server or 'built-in'}")
    print(f"model loaded in {time.time() - t:.0f}s")

    for page in json.load(open(args.pages, encoding="utf-8")):
        if args.only and page["id"] != args.only:
            continue
        if args.skip_done and os.path.exists(os.path.join(out_dir, page["id"] + ".json")):
            continue
        doc = pymupdf.open(page["path"], filetype="pdf")
        png = os.path.join(out_dir, page["id"] + ".png")
        dpi = page_dpi(doc[page["page_index"]], args.dpi, args.max_side)
        pix = doc[page["page_index"]].get_pixmap(dpi=dpi, alpha=False)
        pix.save(png)
        doc.close()
        print(f"{page['id']}: rendered {pix.width}x{pix.height} at {dpi} dpi")

        t0 = time.time()
        # Read every block, page numbers, headers and footers included
        # (skipped by default), as the API does.
        options = {"markdown_ignore_labels": []}
        if args.layout_threshold:
            options["layout_threshold"] = args.layout_threshold
        if args.repetition_penalty:
            options["repetition_penalty"] = args.repetition_penalty
        if args.max_new_tokens:
            options["max_new_tokens"] = args.max_new_tokens
        results = list(pipeline.predict(png, **options))
        seconds = time.time() - t0
        data = results[0].json
        res = data.get("res", data) if isinstance(data, dict) else {}
        items = to_items(res, 72.0 / dpi, args.rtl_order)

        with open(os.path.join(out_dir, page["id"] + ".raw.json"), "w", encoding="utf-8") as f:
            json.dump(res, f, ensure_ascii=False, indent=1, default=str)
        with open(os.path.join(out_dir, page["id"] + ".json"), "w", encoding="utf-8") as f:
            json.dump({"page": page["id"], "seconds": round(seconds, 1), "items": items},
                      f, ensure_ascii=False, indent=1)
        print(f"{page['id']}: {len(items)} blocks, {seconds:.1f}s")


if __name__ == "__main__":
    sys.exit(main())
