"""Score a run's answers against eval/expected/.

    python3 eval/score.py eval/runs/<name> [--details] [--with-footer]

Predicted items are matched to expected items by their number and text
(normalized: no diacritics, Arabic and Latin digits equal). Per page:

- found: expected items matched / expected items (recall);
  extra: predicted items with no match.
- text: average character accuracy over expected items (1 - edit
  distance / length; 0 for items not found).
- page text: character accuracy of all the page's text joined in reading
  order, however it was split into items (a paragraph split in two, or
  two merged, still counts as read right).
- words: words read right, in any order and any item (F1 of the page's
  words: both missing and invented words count). Reading accuracy alone,
  apart from segmentation and order.
- number: expected question/item numbers read right.
- type: matched items given the right type.
- parent: matched items whose parent is the right item (or rightly none).
- order: pairs of matched items in the right reading order.
- section: for runs that give each item a "section" (eval/run_structure.py):
  pairs of matched items rightly put in the same section or in different
  ones. An expected item's section is the title above it in its parent
  chain (none if there is no title).
- ptype, pnum, rfoot: the page fields, for runs that return them
  (eval/run_structure.py): page type right, printed page number right,
  character accuracy of the running footer (section name).

Footers are left out unless --with-footer.
"""

import argparse
import difflib
import glob
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))

_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
_MARKS = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭـ̀-ͯ]")


def norm(text) -> str:
    text = unicodedata.normalize("NFKC", str(text or ""))
    text = _MARKS.sub("", text).translate(_DIGITS)
    text = re.sub("[٫،,]", ",", text)
    text = re.sub("[‐-―−]", "-", text)
    text = re.sub("[\"'«»“”‘’]", "", text)
    # Notation, not reading: x^2 = x², ٪ = %, and a comparison's direction
    # (which flips with right-to-left layout) is not scored.
    text = text.replace("^", "").replace("٪", "%")
    text = re.sub("[<>]", "<", text).replace("≥", "≤")
    return re.sub(r"\s+", " ", text).strip().lower()


def edit_distance(a: str, b: str) -> int:
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        current = [i]
        for j, cb in enumerate(b, 1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (ca != cb)))
        previous = current
    return previous[-1]


def char_accuracy(expected: str, predicted: str) -> float:
    expected, predicted = norm(expected), norm(predicted)
    if not expected:
        return 1.0 if not predicted else 0.0
    return max(0.0, 1 - edit_distance(expected, predicted) / len(expected))


def word_f1(expected: str, predicted: str) -> float:
    from collections import Counter
    words = lambda t: Counter(re.findall(r"\w+(?:[,/]\w+)*", norm(t)))
    e, p = words(expected), words(predicted)
    common = sum((e & p).values())
    if not e or not p or not common:
        return 0.0
    precision, recall = common / sum(p.values()), common / sum(e.values())
    return 2 * precision * recall / (precision + recall)


def match(expected: list, predicted: list) -> dict:
    """Expected index -> predicted index, best text matches first."""
    def key(item):
        return norm(f"{item.get('number') or ''} {item.get('text') or ''}")

    exp_keys, pred_keys = [key(i) for i in expected], [key(i) for i in predicted]
    pairs = []
    for e, ek in enumerate(exp_keys):
        for p, pk in enumerate(pred_keys):
            sm = difflib.SequenceMatcher(None, ek, pk, autojunk=False)
            if sm.real_quick_ratio() >= 0.5 and sm.quick_ratio() >= 0.5:
                ratio = sm.ratio()
                if ratio >= 0.5:
                    pairs.append((ratio, e, p))

    matched, used = {}, set()
    for _, e, p in sorted(pairs, reverse=True):
        if e not in matched and p not in used:
            matched[e] = p
            used.add(p)
    return matched


def score_page(expected: list, predicted: list) -> tuple[dict, list[str]]:
    m = match(expected, predicted)
    exp_index = {item["id"]: k for k, item in enumerate(expected)}
    pred_to_exp = {p: e for e, p in m.items()}
    pred_index = {str(item.get("id")): k for k, item in enumerate(predicted)}
    notes = []

    text = sum(char_accuracy(expected[e]["text"], predicted[m[e]].get("text")) if e in m else 0.0
               for e in range(len(expected))) / max(1, len(expected))

    numbered = [e for e, item in enumerate(expected) if item.get("number")]
    numbers_ok = sum(1 for e in numbered
                     if e in m and norm(predicted[m[e]].get("number")) == norm(expected[e]["number"]))

    types_ok = sum(1 for e, p in m.items() if predicted[p].get("type") == expected[e]["type"])

    parents_ok = 0
    for e, p in m.items():
        want = expected[e]["parent"]
        got = predicted[p].get("parent")
        got_exp = pred_to_exp.get(pred_index.get(str(got))) if got is not None else None
        ok = (want is None and got is None) or (
            want is not None and got_exp is not None and expected[got_exp]["id"] == want)
        parents_ok += ok
        if not ok:
            shown = expected[got_exp]["id"] if got_exp is not None else got
            notes.append(f"parent of {expected[e]['id']}: expected {want}, got {shown}")

    # Sections: expected from each item's parent chain up to a title.
    by_id = {item["id"]: item for item in expected}

    def expected_section(item):
        seen = set()
        while item is not None and item["id"] not in seen:
            seen.add(item["id"])
            if item["type"] == "title":
                return item["id"]
            item = by_id.get(item.get("parent"))
        return None

    section = None
    if any("section" in item for item in predicted):
        pairs_ok, pairs_all = 0, 0
        matched = list(m.items())
        for i in range(len(matched)):
            for j in range(i + 1, len(matched)):
                (e1, p1), (e2, p2) = matched[i], matched[j]
                want = expected_section(expected[e1]) == expected_section(expected[e2])
                got = predicted[p1].get("section") == predicted[p2].get("section")
                pairs_ok += want == got
                pairs_all += 1
        section = pairs_ok / pairs_all if pairs_all else None

    order = sorted(m.items(), key=lambda pair: pair[1])  # by predicted position
    seq = [e for e, _ in order]
    pairs = len(seq) * (len(seq) - 1) // 2
    in_order = sum(1 for i in range(len(seq)) for j in range(i + 1, len(seq)) if seq[i] < seq[j])

    for e, item in enumerate(expected):
        if e not in m:
            notes.append(f"not found: {item['id']} {item.get('number') or ''} {item['text'][:50]}")
    for p, item in enumerate(predicted):
        if p not in pred_to_exp:
            notes.append(f"extra: {item.get('type')} {item.get('number') or ''} {str(item.get('text'))[:50]}")

    page_text = char_accuracy(" ".join(i["text"] for i in expected),
                              " ".join(str(i.get("text") or "") for i in predicted))

    return {
        "found": len(m) / max(1, len(expected)),
        "pagetext": page_text,
        "words": word_f1(" ".join(i["text"] for i in expected),
                         " ".join(str(i.get("text") or "") for i in predicted)),
        "extra": len(predicted) - len(m),
        "text": text,
        "number": numbers_ok / len(numbered) if numbered else None,
        "type": types_ok / max(1, len(m)),
        "parent": parents_ok / max(1, len(m)),
        "order": in_order / pairs if pairs else 1.0,
        "section": section,
    }, notes


def score_page_fields(expected: dict | None, predicted: dict | None) -> dict:
    """Page type, printed page number and running footer, or None each if
    either side lacks them."""
    if not expected or not isinstance(predicted, dict):
        return {"ptype": None, "pnum": None, "rfoot": None}
    return {
        "ptype": float(predicted.get("page_type") == expected["page_type"]),
        "pnum": (float(norm(predicted.get("printed_page")) == norm(expected["printed_page"]))
                 if "printed_page" in predicted else None),
        "rfoot": (char_accuracy(expected["running_footer"], predicted.get("running_footer") or "")
                  if "running_footer" in predicted else None),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("run_dir")
    ap.add_argument("--expected", default=os.path.join(HERE, "expected"))
    ap.add_argument("--details", action="store_true", help="list items not found, extra, and wrong parents")
    ap.add_argument("--with-footer", action="store_true")
    args = ap.parse_args()

    keep = (lambda i: True) if args.with_footer else (lambda i: i.get("type") != "footer")
    columns = ["found", "extra", "text", "pagetext", "words", "number", "type", "parent", "order",
               "section", "ptype", "pnum", "rfoot"]
    print(f"{'page':<16}" + "".join(f"{c:>9}" for c in columns) + f"{'secs':>7}")
    totals, count = {c: 0.0 for c in columns}, {c: 0 for c in columns}

    for path in sorted(glob.glob(os.path.join(args.expected, "*.json"))):
        page = os.path.basename(path)[:-5]
        expected_page = json.load(open(path, encoding="utf-8"))
        expected = [i for i in expected_page["items"] if keep(i)]
        run_file = os.path.join(args.run_dir, page + ".json")
        if not os.path.exists(run_file):
            print(f"{page:<16}  no answer")
            continue
        run = json.load(open(run_file, encoding="utf-8"))
        predicted = [i for i in run["items"] if isinstance(i, dict) and keep(i)]
        scores, notes = score_page(expected, predicted)
        scores.update(score_page_fields(expected_page.get("page_fields"), run.get("page_fields")))
        if args.details and isinstance(run.get("page_fields"), dict):
            got, want = run["page_fields"], expected_page.get("page_fields") or {}
            notes += [f"{k}: expected {want.get(k)!r}, got {got.get(k)!r}" for k in want
                      if norm(got.get(k)) != norm(want.get(k))]

        row = f"{page:<16}"
        for c in columns:
            v = scores[c]
            row += f"{'-':>9}" if v is None else (f"{v:>9}" if c == "extra" else f"{v:>9.0%}")
            if v is not None:
                totals[c] += v
                count[c] += 1
        cut = "  (answer cut off)" if run.get("complete") is False else ""
        print(row + f"{run.get('seconds', ''):>7}" + cut)
        if args.details:
            for note in notes:
                print("    " + note)

    row = f"{'average':<16}"
    for c in columns:
        v = totals[c] / count[c] if count[c] else None
        row += f"{'-':>9}" if v is None else (f"{v:>9.1f}" if c == "extra" else f"{v:>9.0%}")
    print(row)


if __name__ == "__main__":
    sys.exit(main())
