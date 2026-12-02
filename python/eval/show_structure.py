"""Print a run_structure.py run for checking by eye: per page, its type,
page number and sections, each section's parts as short text lines.

    docker compose -f deploy/docker-compose.gpu.yml exec api python eval/show_structure.py qwen-4b [page-id]
"""

import glob
import json
import os
import sys

RUNS = "/server/eval-runs"


def main() -> None:
    run, only = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else None)
    for path in sorted(glob.glob(os.path.join(RUNS, run, "*.json"))):
        page = json.load(open(path, encoding="utf-8"))
        if only and page["page"] != only:
            continue
        fields = page.get("page_fields") or {}
        print(f"\n=== {page['page']}  type={fields.get('page_type')}  page={fields.get('printed_page')}  "
              f"{page.get('seconds')}s")
        groups: dict = {}
        for item in page["items"]:
            groups.setdefault(item.get("section"), []).append(item)
        for key in sorted(groups, key=lambda k: (k is None, k if k is not None else 0)):
            print(f"  -- section {key}" if key is not None else "  -- no section")
            for item in groups[key]:
                text = " ".join(item["text"].split())
                print(f"     {item['id']:>4} {item['type']:<6} {text[:70]}")


if __name__ == "__main__":
    main()
