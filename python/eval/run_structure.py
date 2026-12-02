"""Step 1 of the structure experiment: give a text model the parts
PaddleOCR-VL read on each test page (its parts, as /analyze-pages returns
them), get back the page's sections (groups of part ids), the page's type
and its page number, and save the result for eval/score.py.

Runs inside the api container on the GPU machine, from /app, with the
`llm` service running (deploy/dev.sh up llm):

    docker compose -f deploy/docker-compose.gpu.yml exec api sh -c \\
        "python eval/run_structure.py --source paddle-vl-t20 --name llm-4b && \\
         python eval/score.py /server/eval-runs/llm-4b"

--source is a PaddleOCR-VL run (eval/run_paddle_vl.py) under /server/eval-runs:
nothing is read again. Apart from the page number, the model writes no
text: it refers to parts by id (vLLM structured output, a JSON schema), so
its answer is short. Code builds the items (one per part, its own text, its
section). Score the sections with the "section" column.

The instructions are in eval/structure_prompt.md.
"""

import argparse
import base64
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))

PAGE_TYPES = ["cover", "contents", "front_matter", "section_start", "content", "questions", "summary",
              "glossary", "references", "index", "appendix", "blank", "other"]
ITEM_TYPES = ["title", "group", "question", "list_item", "text", "box", "table", "figure", "note", "footer"]
_NULLABLE = {"anyOf": [{"type": "string"}, {"type": "null"}]}

# The model refers to parts by id and writes no text but the page number:
# short answers, and nothing it could misquote.
SCHEMA = {
    "type": "object",
    "properties": {
        "page_type": {"enum": PAGE_TYPES},
        # Written by the model: the page number as printed, or null.
        "page_number": _NULLABLE,
        # Each section: the ids of its parts, in reading order.
        "sections": {"type": "array", "items": {"type": "array", "items": {"type": "string"}}},
    },
    "required": ["page_type", "page_number", "sections"],
    "additionalProperties": False,
}

# Layout labels -> item types (the scorer's "type"; the model doesn't set them).
_LABEL_TYPES = {
    "doc_title": "title", "paragraph_title": "title", "table": "table",
    "image": "figure", "chart": "figure", "figure_title": "figure",
    "header": "footer", "footer": "footer", "number": "footer", "aside_text": "note",
}
_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")


_IMAGE_NOTE = ("\n\nThe page's image is attached. The parts' boxes are in the image's pixels. Use the image to "
               "see the layout (headings, boxes, columns, what sits next to what), and the parts' ids and "
               "texts to answer.")


def page_image(page: dict, dpi: int) -> str:
    """The page rendered at dpi, as a PNG data URL."""
    import pymupdf

    with pymupdf.open(page["path"], filetype="pdf") as doc:
        png = doc[page["page_index"]].get_pixmap(dpi=dpi, alpha=False).tobytes("png")
    return "data:image/png;base64," + base64.b64encode(png).decode()


def page_prompt(parts: list, scale: float = 1.0) -> str:
    """scale: from the parts' boxes (PDF points) to the units shown."""
    lines = []
    for part in parts:
        x, y, x1, y1 = (round(v * scale) for v in (part.get("box") or [0, 0, 0, 0]))
        lines.append(f"[{part['id']}] {part.get('label')}  box: {x}, {y}, {x1 - x}, {y1 - y}\n{part['text']}")
    return "Parts, in reading order:\n\n" + "\n\n".join(lines)


def ask(args, system: str, parts: list, image: str | None = None) -> tuple[dict | None, dict]:
    if image:
        user = [{"type": "image_url", "image_url": {"url": image}},
                {"type": "text", "text": page_prompt(parts, args.image_dpi / 72.0)}]
        system += _IMAGE_NOTE
    else:
        user = page_prompt(parts)
    body = {
        "model": args.model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "response_format": {"type": "json_schema",
                            "json_schema": {"name": "page", "schema": SCHEMA, "strict": True}},
        "max_tokens": args.max_tokens,
        "temperature": args.temperature,
        "chat_template_kwargs": {"enable_thinking": args.thinking},
    }
    request = urllib.request.Request(args.api.rstrip("/") + "/chat/completions", data=json.dumps(body).encode(),
                                     headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=1800) as response:
        reply = json.load(response)
    choice = reply["choices"][0]
    info = {"finish_reason": choice.get("finish_reason"), "usage": reply.get("usage")}
    try:
        return json.loads(choice["message"]["content"]), info
    except (TypeError, json.JSONDecodeError):
        return None, info


_EDGE = {"header", "header_image", "footer", "footer_image", "number"}
_HEADING = {"doc_title", "paragraph_title"}
_EDGE_BAND = 0.06
_PAGE_NUMBER = re.compile(r"^[0-9٠-٩۰-۹]{1,4}$")


def clean_page_number(value) -> str | None:
    """The model's page number if it is 1 to 4 digits, else None (a year
    range like "2025-1447", "1.0", text)."""
    value = str(value).strip() if value is not None else ""
    return value if _PAGE_NUMBER.match(value) else None


def fix_sections(section_of: dict, parts: list, stats: dict) -> dict:
    """Code fixes for the model's usual mistakes, in this order:
    1. running headers, footers and page numbers (by layout label) leave
       their section;
    2. a section of headings only joins the next section (the content under
       them), or the one before if it is the last;
    3. a part in no section joins the section of the part before it in
       reading order (or after it, for parts before the first section),
       unless it lies in the top or bottom band of the page: the model
       rightly leaves out running headers and footers the reader labelled
       as plain text."""
    section_of = dict(section_of)
    labels = {part["id"]: part.get("label") for part in parts}
    for part_id in [p for p in section_of if labels[p] in _EDGE]:
        del section_of[part_id]
        stats["fix_edge"] += 1

    order = [part["id"] for part in parts]
    sections = sorted(set(section_of.values()), key=lambda k: min(order.index(p) for p in section_of if section_of[p] == k))
    for k_index, k in enumerate(sections):
        members = [p for p in section_of if section_of[p] == k]
        if members and all(labels[p] in _HEADING for p in members) and len(sections) > 1:
            target = sections[k_index + 1] if k_index + 1 < len(sections) else sections[k_index - 1]
            for p in members:
                section_of[p] = target
            stats["fix_headings"] += 1

    # The band: _EDGE_BAND of the page's height, the page taken as the
    # space the parts cover (the source runs don't keep the page size).
    boxes = {part["id"]: part.get("box") for part in parts if part.get("box")}
    in_band = set()
    if boxes:
        top = min(b[1] for b in boxes.values())
        bottom = max(b[3] for b in boxes.values())
        band = _EDGE_BAND * (bottom - top)
        in_band = {p for p, b in boxes.items() if b[3] <= top + band or b[1] >= bottom - band}
    body = [p for p in order if labels[p] not in _EDGE]
    for i, part_id in enumerate(body):
        if part_id in section_of or part_id in in_band:
            continue
        before = next((section_of[q] for q in reversed(body[:i]) if q in section_of), None)
        after = next((section_of[q] for q in body[i + 1:] if q in section_of), None)
        target = before if before is not None else after
        if target is not None:
            section_of[part_id] = target
            stats["fix_unassigned"] += 1
    return section_of


def to_items(answer: dict, parts: list, fix: bool = True) -> tuple[list, dict]:
    """One item per part, with "section": the section's number on the page,
    None for parts in no section (running headers, footers, page numbers).
    A part listed twice counts in its first section. With fix, the code
    fixes in fix_sections are applied."""
    ids = {part["id"] for part in parts}
    section_of = {}
    stats = {"sections": 0, "unassigned": 0, "repeated": 0, "fix_edge": 0, "fix_headings": 0, "fix_unassigned": 0}
    for k, members in enumerate(answer.get("sections") or []):
        if not isinstance(members, list):
            continue
        stats["sections"] += 1
        for member in map(str, members):
            if member not in ids:
                continue
            if member in section_of:
                stats["repeated"] += 1
                continue
            section_of[member] = k
    stats["unassigned"] = sum(1 for part in parts if part["id"] not in section_of)
    if fix:
        section_of = fix_sections(section_of, parts, stats)
    items = []
    for part in parts:
        items.append({"id": part["id"], "type": _LABEL_TYPES.get(part.get("label"), "text"), "number": None,
                      "text": part["text"], "section": section_of.get(part["id"]), "parent": None})
    return items, stats


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default="paddle-vl-1024", help="PaddleOCR-VL run under --out")
    ap.add_argument("--name", required=True, help="this run's name under --out")
    ap.add_argument("--out", default="/server/eval-runs")
    ap.add_argument("--api", default="http://llm:8000/v1")
    ap.add_argument("--model", default=os.environ.get("LLM_MODEL", "Qwen/Qwen3-4B-Instruct-2507-FP8"))
    ap.add_argument("--thinking", action="store_true",
                    help="let Qwen3's hybrid models (1.7B, 4B base) reason first; needs the llm service "
                         "started with --reasoning-parser=qwen3")
    ap.add_argument("--temperature", type=float, default=0.3)
    ap.add_argument("--max-tokens", type=int, default=0, help="default: 1500, 6000 with --thinking")
    ap.add_argument("--workers", type=int, default=4, help="pages sent at once")
    ap.add_argument("--only", help="one page id")
    ap.add_argument("--raw", action="store_true", help="the model's answer as is, without the code fixes")
    ap.add_argument("--image", action="store_true",
                    help="also send the page image (needs a vision model, e.g. Qwen/Qwen3-VL-4B-Instruct-FP8)")
    ap.add_argument("--image-dpi", type=int, default=96)
    args = ap.parse_args()
    args.max_tokens = args.max_tokens or (6000 if args.thinking else 1500)

    system = open(os.path.join(HERE, "structure_prompt.md"), encoding="utf-8").read()
    source_dir, out_dir = os.path.join(args.out, args.source), os.path.join(args.out, args.name)
    os.makedirs(out_dir, exist_ok=True)
    page_list = [p for p in json.load(open(os.path.join(HERE, "pages.json"), encoding="utf-8"))
                 if not args.only or p["id"] == args.only]
    page_info = {p["id"]: p for p in page_list}
    pages = [p["id"] for p in page_list]

    def run(page_id: str) -> str:
        source = json.load(open(os.path.join(source_dir, page_id + ".json"), encoding="utf-8"))
        # Parts as /analyze-pages names them: p0, p1, ... in reading order.
        parts = [{"id": f"p{k}", "label": i.get("label"), "text": i["text"], "box": i.get("box")}
                 for k, i in enumerate(source["items"])]
        t0 = time.time()
        try:
            image = page_image(page_info[page_id], args.image_dpi) if args.image else None
            answer, info = ask(args, system, parts, image)
        except urllib.error.URLError as e:
            return f"{page_id}: request failed: {e}"
        seconds = round(time.time() - t0, 1)
        if answer is None:
            items, stats, fields = [], {}, None
        else:
            items, stats = to_items(answer, parts, fix=not args.raw)
            page_number = answer.get("page_number") if args.raw else clean_page_number(answer.get("page_number"))
            fields = {"page_type": answer.get("page_type"), "printed_page": page_number}
        with open(os.path.join(out_dir, page_id + ".json"), "w", encoding="utf-8") as f:
            json.dump({"page": page_id, "seconds": seconds, "complete": info["finish_reason"] == "stop",
                       "page_fields": fields, "checks": stats, "usage": info["usage"], "items": items},
                      f, ensure_ascii=False, indent=1)
        tokens = (info["usage"] or {}).get("completion_tokens")
        return (f"{page_id}: {len(items)} items, {seconds}s, {tokens} tokens, {info['finish_reason']}"
                + (f", {stats}" if stats else ", no JSON"))

    print(f"model {args.model}, thinking {'on' if args.thinking else 'off'}, "
          f"image {f'{args.image_dpi} dpi' if args.image else 'off'}")
    t0 = time.time()
    with ThreadPoolExecutor(args.workers) as pool:
        for line in pool.map(run, pages):
            print(line)
    print(f"total {time.time() - t0:.0f}s")


if __name__ == "__main__":
    sys.exit(main())
