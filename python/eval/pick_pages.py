"""Add test pages spread evenly through each PDF to eval/pages.json, and
save an image of each new page for writing its expected answer.

Run on the Mac from the project folder:

    python3 eval/pick_pages.py ../server/files/pdf/<id> ../server/files/pdf/<id> --per-pdf 5

Pages are picked between 10% and 90% of each document (skipping covers,
contents and indexes), leaving out pages already in the list. Images go to
tmp/eval-pages/<page id>.png.
"""

import argparse
import json
import os

import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("pdfs", nargs="+")
    ap.add_argument("--per-pdf", type=int, default=5)
    ap.add_argument("--pages", default=os.path.join(HERE, "pages.json"))
    ap.add_argument("--images", default=os.path.join(HERE, "..", "tmp", "eval-pages"))
    args = ap.parse_args()

    pages = json.load(open(args.pages, encoding="utf-8"))
    taken = {(os.path.basename(p["path"]), p["page_index"]) for p in pages}
    os.makedirs(args.images, exist_ok=True)

    for path in args.pdfs:
        doc = pymupdf.open(path, filetype="pdf")
        total = len(doc)
        first, last = int(total * 0.1), max(int(total * 0.1), int(total * 0.9) - 1)
        step = (last - first) / max(1, args.per_pdf - 1)
        wanted = sorted({round(first + k * step) for k in range(args.per_pdf)})
        name = os.path.basename(path)
        print(f"{name}: {total} pages, picked {wanted}")

        for index in wanted:
            if (name, index) in taken:
                continue
            page_id = f"{name[:8]}-p{index}"
            pages.append({"id": page_id, "path": path, "page_index": index})
            page = doc[index]
            longest = max(page.rect.width, page.rect.height)
            dpi = min(150, int(1800 * 72 / longest))
            page.get_pixmap(dpi=dpi, alpha=False).save(os.path.join(args.images, page_id + ".png"))
        doc.close()

    with open(args.pages, "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join("  " + json.dumps(p, ensure_ascii=False) for p in pages) + "\n]\n")
    print(f"{len(pages)} pages in {os.path.relpath(args.pages)}; images in {os.path.relpath(args.images)}")


if __name__ == "__main__":
    main()
