"""Reading order fixes shared by /analyze-pages' models.

Right-to-left pages (request "rtl_order": true): the layout models
sometimes read a two-column Arabic page left column first. rtl_order
detects that from the order and the block positions, and re-sorts the
page right to left; reorder_parts applies it to a page's parts.
"""

from app.pdf import bidi_direction

_EDGE_FIRST = {"header", "header_image"}
_EDGE_LAST = {"footer", "footer_image", "number", "footnote"}


def _reads_left_column_first(boxes, order: list[int]) -> bool:
    """True if, in this order, a block is followed by one that lies wholly
    to its right and starts well above it (5% of the page's height or
    more): having finished a left column, the reading jumps up to a column
    on the right. A right-to-left reading only ever jumps up to a column
    on the left. Small steps up don't count: a margin note level with the
    text it labels often starts a few pixels higher."""
    top = min(boxes[i][1] for i in order)
    bottom = max(boxes[i][3] for i in order)
    min_jump = 0.05 * (bottom - top)
    for a, b in zip(order, order[1:]):
        ax0, ay0, ax1, ay1 = boxes[a]
        bx0, by0, bx1, by1 = boxes[b]
        tolerance = 0.02 * max(ax1 - ax0, bx1 - bx0)
        if bx0 >= ax1 - tolerance and ay0 - by0 >= min_jump:
            return True
    return False


def rtl_order(boxes: list[tuple[float, float, float, float]], labels: list[str]) -> list[int]:
    """Reading order for a right-to-left page, from block positions alone.

    PaddleOCR-VL's layout model sometimes reads a two-column Arabic page
    left column first. This re-sorts by layout (recursive XY-cut): split
    at the widest empty gap across the blocks, horizontal (bands, read top
    to bottom) or vertical (columns, read right to left), and recurse.
    Where no gap splits a group, the model's own order is kept. Headers go
    first and footers last, each in the model's order. Returns indexes
    into `boxes`. Boxes are (x0, y0, x1, y1).
    """
    first = [i for i, label in enumerate(labels) if label in _EDGE_FIRST]
    last = [i for i, label in enumerate(labels) if label in _EDGE_LAST]
    body = [i for i in range(len(boxes)) if i not in set(first) | set(last)]
    if not body or not _reads_left_column_first(boxes, body):
        # The model's order is kept unless it shows the left-to-right
        # signature: re-sorting every page breaks grids of exercises (read
        # row by row: right cell, left cell, next row), which the model
        # gets right.
        return list(range(len(boxes)))
    span = max(max(boxes[i][2] for i in body) - min(boxes[i][0] for i in body),
               max(boxes[i][3] for i in body) - min(boxes[i][1] for i in body))
    min_gap = 0.004 * span

    def gaps(group: list[int], lo: int, hi: int) -> list[tuple[float, float]]:
        """Empty stretches between the blocks' projections: (size, cut position)."""
        found = []
        intervals = sorted((boxes[i][lo], boxes[i][hi]) for i in group)
        end = intervals[0][1]
        for a, b in intervals[1:]:
            if a - end > min_gap:
                found.append((a - end, (a + end) / 2))
            end = max(end, b)
        return found

    def cut(group: list[int]) -> list[int]:
        if len(group) < 2:
            return group
        horizontal = gaps(group, 1, 3)  # empty rows: bands
        vertical = gaps(group, 0, 2)    # empty columns
        if not horizontal and not vertical:
            return group  # model's order
        if horizontal and (not vertical or max(horizontal)[0] >= max(vertical)[0]):
            at = max(horizontal)[1]
            top = [i for i in group if (boxes[i][1] + boxes[i][3]) / 2 < at]
            bottom = [i for i in group if (boxes[i][1] + boxes[i][3]) / 2 >= at]
            return cut(top) + cut(bottom)
        at = max(vertical)[1]
        right = [i for i in group if (boxes[i][0] + boxes[i][2]) / 2 >= at]
        left = [i for i in group if (boxes[i][0] + boxes[i][2]) / 2 < at]
        return cut(right) + cut(left)

    return first + cut(body) + last


def reorder_parts(parts: list[dict]) -> list[dict]:
    """A page's parts in right-to-left order (rtl_order), if the page reads
    right to left and its order goes left column first; otherwise
    unchanged. Part ids ("p0", ...) and line ids ("l0", ...) are renumbered
    in the new order."""
    if len(parts) < 2 or bidi_direction(" ".join(p["content"] for p in parts)) != "rtl":
        return parts
    boxes = [(p["coordinates"]["x"], p["coordinates"]["y"],
              p["coordinates"]["x"] + p["coordinates"]["width"],
              p["coordinates"]["y"] + p["coordinates"]["height"]) for p in parts]
    order = rtl_order(boxes, [p.get("label") or "text" for p in parts])
    if order == list(range(len(parts))):
        return parts
    parts = [parts[i] for i in order]
    seen, line_counter = set(), 0
    for k, part in enumerate(parts):
        part["id"] = f"p{k}"
        # A marker is a line object too, sometimes the same object as a line.
        for line in ([part["marker"]] if isinstance(part.get("marker"), dict) else []) + part.get("lines", []):
            if id(line) not in seen and "id" in line:
                seen.add(id(line))
                line["id"] = f"l{line_counter}"
                line_counter += 1
    return parts
