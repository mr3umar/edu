// One page of a Reducto /parse result -> parts: id, parentId, content, dir,
// coordinates, type, blockType, in reading order (right to left for Arabic
// pages). Reducto's docs say nothing about
// right-to-left text and offer no reading-order option for r-1 (the legacy
// enhance.intelligent_ordering is ignored by r-1); its blocks come in
// left-to-right order, so the order is rebuilt here from the boxes.

export interface ReductoBBox {
  left: number; // 0..1 of the page width
  top: number; // 0..1 of the page height
  width: number;
  height: number;
  page: number; // 1-based
  original_page?: number;
}

export interface ReductoBlock {
  type: string; // "Title", "Section Header", "Text", "List Item", "Table", "Figure", "Header", "Footer", ...
  bbox: ReductoBBox;
  content: string;
  [key: string]: unknown;
}

// One page's chunk (retrieval.chunking.chunk_mode "page"):
// response.result.chunks[k].
export interface ReductoChunk {
  blocks: ReductoBlock[];
  [key: string]: unknown;
}

// blockType: a short, source-independent summary of the block's type.
// Reducto's types and PaddleOCR-VL's layout labels are put in kebab-case
// ("Section Header" -> "section-header", "paragraph_title" ->
// "paragraph-title") and mapped here; anything not listed is "other".
export type BlockType =
  | "title" | "heading" | "text" | "list-item" | "table" | "figure" | "caption"
  | "formula" | "note" | "reference" | "header" | "footer" | "page-number" | "other";

export const BLOCK_TYPES: Record<string, BlockType> = {
  // Reducto
  title: "title",
  "section-header": "heading",
  text: "text",
  "key-value": "text",
  "list-item": "list-item",
  table: "table",
  figure: "figure",
  signature: "figure",
  comment: "note",
  header: "header",
  footer: "footer",
  "page-number": "page-number",
  // PaddleOCR-VL (text, table, header and footer as above)
  "doc-title": "title",
  "paragraph-title": "heading",
  content: "text",
  abstract: "text",
  algorithm: "text",
  "aside-text": "text",
  "vertical-text": "text",
  image: "figure",
  chart: "figure",
  seal: "figure",
  "figure-title": "caption",
  formula: "formula",
  "display-formula": "formula",
  "inline-formula": "formula",
  "formula-number": "formula",
  footnote: "note",
  "vision-footnote": "note",
  reference: "reference",
  "reference-content": "reference",
  "header-image": "header",
  "footer-image": "footer",
  number: "page-number",
};

export function kebab(type: string): string {
  return type.trim().split(/[\s_-]+/).filter(Boolean).map((w) => w.toLowerCase()).join("-");
}

// Any source's type (Reducto or PaddleOCR-VL) -> BlockType.
export function blockTypeOf(type: string): BlockType {
  return BLOCK_TYPES[kebab(type)] ?? "other";
}

export interface Part {
  id: string; // "p0", "p1", ... in reading order
  parentId: string | null;
  content: string;
  dir: "rtl" | "ltr";
  // bbox in pixels of a pageWidth × pageHeight page image, rounded.
  coordinates: { x: number; y: number; width: number; height: number };
  type: "unknown"; // left for the consumer to classify
  blockType: BlockType; // the source's type, summarized (BLOCK_TYPES)
}

// Nesting level per blockType: a part's parent is the nearest earlier part
// with a lower level. null: no parent and never a parent (running headers,
// footers, page numbers). Reducto has no heading levels: every heading below
// the title is "Section Header".
export const LEVELS: Record<BlockType, number | null> = {
  title: 0,
  heading: 1,
  text: 2,
  table: 2,
  figure: 2,
  caption: 2,
  formula: 2,
  note: 2,
  reference: 2,
  other: 2,
  "list-item": 3,
  header: null,
  footer: null,
  "page-number": null,
};

// Placed before / after the page body, in their own top-to-bottom order.
const FIRST = new Set(["header"]);
const LAST = new Set(["footer", "page-number"]);

// One page's chunk -> its parts, sorted in reading order. pageWidth, pageHeight: the
// page image's size in pixels (e.g. 794 × 1123 for A4 at 96 DPI). pageDir:
// the page's direction if known (e.g. /analyze-pdf's page_direction);
// omitted, it's detected from the page's text. "rtl" re-sorts the blocks
// right to left; "ltr" keeps Reducto's order. Also the dir of parts with no
// letters (only numbers or symbols).
export function reductoToParts(
  chunk: ReductoChunk,
  pageWidth: number,
  pageHeight: number,
  pageDir?: "rtl" | "ltr",
  levels: Record<BlockType, number | null> = LEVELS,
): Part[] {
  const blocks = chunk.blocks;
  pageDir ??= direction(blocks.map((b) => b.content).join(" ")) ?? "ltr";
  const order = pageDir === "rtl" ? readingOrder(blocks, "rtl") : blocks.map((_, i) => i);
  const stack: { level: number; id: string }[] = [];

  return order.map((index, k) => {
    const block = blocks[index];
    const own = (key: string) => block[key] !== undefined; // already set on the block
    const id = own("id") ? String(block.id) : `p${k}`;
    const blockType = blockTypeOf(block.type);
    const level = levels[blockType];
    let parentId: string | null = null;
    if (level !== null) {
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      parentId = stack.length ? stack[stack.length - 1].id : null;
      stack.push({ level, id });
    }
    return {
      id,
      parentId: own("parentId") ? (block.parentId as string | null) : parentId,
      content: block.content,
      dir: own("dir") ? (block.dir as "rtl" | "ltr") : direction(block.content) ?? pageDir,
      coordinates: own("coordinates") ? (block.coordinates as Part["coordinates"]) : {
        x: Math.round(block.bbox.left * pageWidth),
        y: Math.round(block.bbox.top * pageHeight),
        width: Math.round(block.bbox.width * pageWidth),
        height: Math.round(block.bbox.height * pageHeight),
      },
      type: "unknown",
      blockType,
    };
  });
}

// "rtl" / "ltr" by strong letters (Unicode bidi classes), HTML tags ignored;
// null if the text has none (only numbers or symbols). Arabic-Indic digits
// count as right to left.
const RTL_CHARS = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/gu;
const LTR_LETTERS = /(?![\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF])\p{L}/gu;

export function direction(html: string): "rtl" | "ltr" | null {
  const text = html.replace(/<[^>]*>/g, " ");
  const rtl = (text.match(RTL_CHARS) ?? []).length;
  const ltr = (text.match(LTR_LETTERS) ?? []).length;
  if (rtl === 0 && ltr === 0) return null;
  return rtl > ltr ? "rtl" : "ltr";
}

// Reading order from block positions alone (recursive XY-cut): split at the
// widest empty gap, into bands (read top to bottom) or columns (read right to
// left for "rtl"), and recurse. Blocks no gap separates: by top, then by the
// side the reading starts from. Headers first, footers last.
export function readingOrder(blocks: ReductoBlock[], dir: "rtl" | "ltr"): number[] {
  const box = blocks.map((b) => [b.bbox.left, b.bbox.top, b.bbox.left + b.bbox.width, b.bbox.top + b.bbox.height]);
  const all = blocks.map((_, i) => i);
  const byTop = (a: number, b: number) => box[a][1] - box[b][1];
  const types = blocks.map((b) => blockTypeOf(b.type));
  const first = all.filter((i) => FIRST.has(types[i])).sort(byTop);
  const last = all.filter((i) => LAST.has(types[i])).sort(byTop);
  const body = all.filter((i) => !FIRST.has(types[i]) && !LAST.has(types[i]));
  const minGap = 0.004; // of the page size (bbox is 0..1)

  // Empty stretches between the boxes' projections on one axis: [size, cut position].
  const gaps = (group: number[], lo: number, hi: number): [number, number][] => {
    const spans = group.map((i) => [box[i][lo], box[i][hi]]).sort((a, b) => a[0] - b[0]);
    const found: [number, number][] = [];
    let end = spans[0][1];
    for (const [a, b] of spans.slice(1)) {
      if (a - end > minGap) found.push([a - end, (a + end) / 2]);
      end = Math.max(end, b);
    }
    return found;
  };
  const widest = (g: [number, number][]) => g.reduce((m, x) => (x[0] > m[0] ? x : m));

  const cut = (group: number[]): number[] => {
    if (group.length < 2) return group;
    const rows = gaps(group, 1, 3);
    const cols = gaps(group, 0, 2);
    if (!rows.length && !cols.length) {
      // Overlapping boxes: top first, then from the starting side.
      return [...group].sort((a, b) =>
        Math.abs(box[a][1] - box[b][1]) > 0.01 ? box[a][1] - box[b][1] : dir === "rtl" ? box[b][2] - box[a][2] : box[a][0] - box[b][0]);
    }
    const middle = (i: number, lo: number, hi: number) => (box[i][lo] + box[i][hi]) / 2;
    if (rows.length && (!cols.length || widest(rows)[0] >= widest(cols)[0])) {
      const at = widest(rows)[1];
      return [...cut(group.filter((i) => middle(i, 1, 3) < at)), ...cut(group.filter((i) => middle(i, 1, 3) >= at))];
    }
    const at = widest(cols)[1];
    const right = group.filter((i) => middle(i, 0, 2) >= at);
    const left = group.filter((i) => middle(i, 0, 2) < at);
    return dir === "rtl" ? [...cut(right), ...cut(left)] : [...cut(left), ...cut(right)];
  };

  return [...first, ...cut(body), ...last];
}
