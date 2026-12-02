"""Run a vision model on the test pages and save its answers.

Run on the Mac from the project folder, with the tunnel open
(`deploy/dev.sh tunnel`) or with any OpenAI-compatible API:

    python3 eval/run_vlm.py --name qwen4b-pc
    OPENAI_API_KEY=... python3 eval/run_vlm.py --name gpt5 --base-url https://api.openai.com/v1 \
        --model gpt-5 --temperature -1 --repetition-penalty 0 --max-tokens 20000

Each page from eval/pages.json is rendered from its PDF at --dpi, sent with
eval/prompt.md, and the answer saved to eval/runs/<name>/<page id>.json
(plus .raw.txt with the model's text and timing). Then score it:

    python3 eval/score.py eval/runs/<name>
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

import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))


def render_pngs(path: str, page_index: int, dpi: int, strips: int, max_side: int = 2200) -> list[bytes]:
    """The page as one image, or as `strips` horizontal strips top to
    bottom, each overlapping the next a little so no line is cut in half
    without also appearing whole. Strips keep full resolution where an API
    would shrink a whole page (OpenAI scales images to ~768 px on the
    short side)."""
    doc = pymupdf.open(path, filetype="pdf")
    try:
        page = doc[page_index]
        # Large pages render at a lower dpi: the long side stays within max_side pixels.
        longest = max(page.rect.width, page.rect.height)
        if longest:
            dpi = max(50, min(dpi, int(max_side * 72 / longest)))
        if strips <= 1:
            return [page.get_pixmap(dpi=dpi, alpha=False).tobytes("png")]
        r = page.rect
        height = r.height / strips
        overlap = height * 0.08
        out = []
        for k in range(strips):
            clip = pymupdf.Rect(r.x0, max(r.y0, r.y0 + k * height - overlap),
                                r.x1, min(r.y1, r.y0 + (k + 1) * height + overlap))
            out.append(page.get_pixmap(dpi=dpi, alpha=False, clip=clip).tobytes("png"))
        return out
    finally:
        doc.close()


def parse_items(text: str) -> tuple[list, bool]:
    """The answer's items, and whether it was complete. A cut-off answer
    (token limit) keeps every item that was written out in full."""
    # Models sometimes wrap JSON in ``` fences or add words around it.
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    start, end = text.find("{"), text.rfind("}")
    try:
        data = json.loads(text[start:end + 1])
        return (data["items"] if isinstance(data, dict) else data), True
    except (ValueError, KeyError):
        pass

    items, decoder = [], json.JSONDecoder()
    pos = text.find("[")
    while pos != -1:
        pos = text.find("{", pos + 1)
        if pos == -1:
            break
        try:
            item, end_pos = decoder.raw_decode(text, pos)
        except ValueError:
            break
        if isinstance(item, dict) and "text" in item:
            items.append(item)
        pos = end_pos
    if not items:
        raise ValueError("no complete item in the answer")
    return items, False


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True, help="run name: answers go to eval/runs/<name>/")
    ap.add_argument("--base-url", default="http://localhost:8001/v1")
    ap.add_argument("--model", default="Qwen/Qwen3-VL-4B-Instruct-FP8")
    ap.add_argument("--dpi", type=int, default=150)
    ap.add_argument("--max-tokens", type=int, default=4000,
                    help="answer limit; for reasoning models it includes their thinking, so give more")
    ap.add_argument("--temperature", type=float, default=0.0,
                    help="-1 leaves it out (reasoning models only accept their default)")
    ap.add_argument("--repetition-penalty", type=float, default=1.05,
                    help="vLLM only; 0 leaves it out (for hosted APIs that don't accept it)")
    ap.add_argument("--pages", default=os.path.join(HERE, "pages.json"))
    ap.add_argument("--only", help="run one page id only")
    ap.add_argument("--max-side", type=int, default=2200,
                    help="pixels on the long side at most: large pages render at a lower dpi")
    ap.add_argument("--strips", type=int, default=1,
                    help="send the page as N horizontal strips (several images; not for vLLM on the PC, "
                         "which takes one image per request)")
    args = ap.parse_args()

    prompt = open(os.path.join(HERE, "prompt.md"), encoding="utf-8").read()
    pages = json.load(open(args.pages, encoding="utf-8"))
    out_dir = os.path.join(HERE, "runs", args.name)
    os.makedirs(out_dir, exist_ok=True)
    headers = {"Content-Type": "application/json"}
    if os.environ.get("OPENAI_API_KEY"):
        headers["Authorization"] = "Bearer " + os.environ["OPENAI_API_KEY"]

    for page in pages:
        if args.only and page["id"] != args.only:
            continue
        pngs = render_pngs(page["path"], page["page_index"], args.dpi, args.strips, args.max_side)
        # The exact images sent, to check by eye.
        for k, png in enumerate(pngs):
            suffix = f"-{k + 1}" if len(pngs) > 1 else ""
            with open(os.path.join(out_dir, page["id"] + suffix + ".png"), "wb") as f:
                f.write(png)
        page_prompt = prompt
        if len(pngs) > 1:
            page_prompt = (f"The page is given as {len(pngs)} horizontal strips, top to bottom. Neighbouring "
                           "strips overlap slightly: treat them as one page and never repeat text that "
                           "appears in two strips.\n\n" + prompt)
        images = [{"type": "image_url", "image_url": {
            "url": "data:image/png;base64," + base64.b64encode(png).decode(), "detail": "high"}} for png in pngs]
        body = {
            "model": args.model,
            "messages": [{"role": "user", "content": images + [{"type": "text", "text": page_prompt}]}],
            "max_completion_tokens": args.max_tokens,
            "response_format": {"type": "json_object"},
        }
        if args.temperature >= 0:
            body["temperature"] = args.temperature
        if args.repetition_penalty:
            body["repetition_penalty"] = args.repetition_penalty
        request = urllib.request.Request(args.base_url.rstrip("/") + "/chat/completions",
                                         data=json.dumps(body).encode(), headers=headers)
        t0 = time.time()
        try:
            with urllib.request.urlopen(request, timeout=900) as response:
                reply = json.load(response)
        except urllib.error.HTTPError as e:
            print(f"{page['id']}: HTTP {e.code}: {e.read().decode(errors='replace')[:300]}")
            continue
        seconds = time.time() - t0
        text = reply["choices"][0]["message"]["content"] or ""
        usage = reply.get("usage", {})
        finish = reply["choices"][0].get("finish_reason")

        with open(os.path.join(out_dir, page["id"] + ".raw.txt"), "w", encoding="utf-8") as f:
            f.write(f"seconds={seconds:.1f} usage={json.dumps(usage)} "
                    f"finish={finish}\n\n{text}")
        summary = (f"{seconds:.0f}s, {usage.get('prompt_tokens')} tokens in, "
                   f"{usage.get('completion_tokens')} out, stopped: {finish}")
        try:
            items, complete = parse_items(text)
        except ValueError as e:
            print(f"{page['id']}: no usable answer ({e}); {summary}; see the .raw.txt")
            continue
        with open(os.path.join(out_dir, page["id"] + ".json"), "w", encoding="utf-8") as f:
            json.dump({"page": page["id"], "seconds": round(seconds, 1), "usage": usage,
                       "complete": complete, "items": items}, f, ensure_ascii=False, indent=1)
        cut = "" if complete else " (cut off: only the complete items were kept)"
        print(f"{page['id']}: {len(items)} items{cut}; {summary}")


if __name__ == "__main__":
    sys.exit(main())
