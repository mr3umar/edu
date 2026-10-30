import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BoardLines } from '../../types/book';
import './HtmlBoard.css';
import { mathRtl, mathRtlFixes, ownDirection, textOverlinesToMath, textRootsToMath } from '../../lib/mathRtl';

// The app's web fonts, as loaded in index.html, so board text matches the app.
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

// The board's starting point inside the frame; the HTML's own styles build on it.
// - transparent, and light colour-scheme on both sides of the frame: a
//   mismatch makes browsers paint the frame opaque
// - the body is what gets measured for fitting: flow-root keeps its
//   children's margins inside it, and nothing scrolls (the page clips at
//   the frame). The body shows what overflows a fixed-size board (a box
//   whose content is taller than its height): the fit makes room for it.
const BASE_CSS = `
:root { color-scheme: light; }
html, body { margin: 0; padding: 0; background: transparent; }
html { overflow: hidden; }
body { overflow: visible; }
body {
  display: flow-root;
  color: #1a1a1a;
  font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
  line-height: 1.5;
}
html[dir='rtl'] body { font-family: 'Noto Sans Arabic', 'Plus Jakarta Sans', ui-sans-serif, sans-serif; }
`;

// An element whose class looks like a line's (`line-…`), whether or not
// that line's class name is known yet.
const LINE_ELEMENTS = '[class^="line-"], [class*=" line-"]';

// Revealing a board line by line (see markLines): a line's parts show faint
// before it, in full while it's heard, and half-faded after it; everything
// else on the board shows as it is. Until marked, `line-…` elements are
// faint, so none flash up in full as the frame loads. Only their opacity
// changes, so the board's size (and fit) stays the same throughout.
// Always in the frame, so going between revealing and showing everything
// (playing and paused) only re-marks it, with a fade, instead of reloading.
const LINES_CSS = `
${LINE_ELEMENTS} { opacity: 0.25; }
${LINE_ELEMENTS}, [data-line-state] { transition: opacity 300ms ease; }
[data-line-state="upcoming"] { opacity: 0.25; }
[data-line-state="current"], [data-line-state="none"] { opacity: 1; }
[data-line-state="past"] { opacity: 0.5; }
@media (prefers-reduced-motion: reduce) { ${LINE_ELEMENTS}, [data-line-state] { transition: none; } }
`;

type LineState = 'current' | 'past' | 'upcoming' | 'none';

// Not text that shows: never given a direction.
const NOT_TEXT = new Set(['STYLE', 'SCRIPT', 'TEMPLATE']);
const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const LATIN_LETTER = /\p{Script=Latin}/u;
// Numbers (any digits) and maths symbols: such text is left in the board's
// direction, as maths in an Arabic board is written right to left. Not the
// hyphen or slash, common in words.
const NUMBER_OR_MATH = /[\p{N}=+−×÷*^<>≤≥≈≠±√∑∫∞]/u;

// Whether an element's text is words only, in English: Latin letters, none
// Arabic, no numbers, maths symbols or maths elements.
const isEnglishWords = (element: HTMLElement) => {
  const text = element.textContent ?? '';
  return LATIN_LETTER.test(text) && !RTL_LETTER.test(text) && !NUMBER_OR_MATH.test(text)
    && !element.querySelector('math');
};

// On a right-to-left board, an element of English words runs left to right,
// a block (a line, a cell) or inline (a <span> or <b> in an Arabic sentence:
// `dir` isolates it, so its punctuation stays with it rather than landing on
// the Arabic side); any other is looked into, so its English parts do. One
// that sets its own direction is left as it is, and maths (not HTML
// elements) to mathRtl.
function englishLtr(element: Element) {
  for (const child of element.children) {
    if (!(child instanceof HTMLElement) || NOT_TEXT.has(child.tagName) || child.hasAttribute('dir') || child.style.direction) continue;
    if (isEnglishWords(child)) child.dir = 'ltr';
    else englishLtr(child);
  }
}

// A number in an SVG drawing (`<text>`, `<tspan>`): digits, decimal or
// thousands separators, spaces and blanks to fill in (٠, _ _ _ _), at least
// one digit. On a right-to-left board it took that direction, the
// separators and blanks being neutral: drawn _ _ _ _ ,٠, the zero on the
// wrong side. Not with an operator or a letter: ٣ + ٤ reads right to left,
// as Arabic equations do.
const SVG_NUMBER = /^[\p{Nd}\s,.٫٬_]*\p{Nd}[\p{Nd}\s,.٫٬_]*$/u;
// Its anchor swapped with the direction, so it stays where it was drawn
// (`start` is the right edge in RTL, the left in LTR); `middle` is the same.
const SWAPPED_ANCHOR: Record<string, string> = { start: 'end', end: 'start' };

// On a right-to-left board, SVG numbers run left to right, as Arabic writes
// numbers (see SVG_NUMBER). One that sets its own direction is left as it is.
function svgNumbersLtr(body: Element) {
  for (const text of body.querySelectorAll('svg text, svg tspan')) {
    if (text.hasAttribute('direction') || (text as SVGElement).style?.direction) continue;
    if (text.localName === 'text' && text.querySelector('tspan')) continue;
    if (!SVG_NUMBER.test(text.textContent ?? '')) continue;
    const anchor = text.getAttribute('text-anchor') ?? (text as SVGElement).style?.textAnchor ?? '';
    const swapped = SWAPPED_ANCHOR[anchor || 'start'];
    if (swapped) {
      (text as SVGElement).style?.removeProperty('text-anchor');
      text.setAttribute('text-anchor', swapped);
    }
    text.setAttribute('direction', 'ltr');
    text.setAttribute('unicode-bidi', 'embed');
  }
}

// Readies a board's HTML before it's shown:
// - Its root box usually has a fixed size (350 x 250), and its content can
//   be taller than that: it would spill out below the box's border and
//   background. Its height becomes its least height instead, so the box
//   grows around all of it; the panel fits the result to the board (see
//   fitToBox).
// - On a right-to-left board, English-only elements run left to right (see
//   englishLtr), as do numbers in SVG drawings (see svgNumbersLtr), and
//   maths right to left (see mathRtl).
// - Right-to-left maths (on any board) gets its mixed numbers and arrows
//   the right way round (see mathRtlFixes).
function prepareHtml(html: string, dir: 'rtl' | 'ltr'): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  let changed = false;
  const root = doc.body.firstElementChild;
  if (root instanceof HTMLElement && root.style.height) {
    root.style.minHeight = root.style.height;
    root.style.height = '';
    changed = true;
  }
  const before = doc.body.innerHTML;
  if (dir === 'rtl') {
    englishLtr(doc.body);
    svgNumbersLtr(doc.body);
    // Plain-text roots in Arabic text, as MathML (then right to left and
    // fixed as the board's own maths).
    textRootsToMath(doc.body, true);
    mathRtl(doc.body);
  }
  // Numbers with overlined digits written as text, as MathML (any board).
  textOverlinesToMath(doc.body);
  if (dir === 'rtl') mathRtl(doc.body);
  mathRtlFixes(doc.body);
  changed ||= doc.body.innerHTML !== before;
  return changed ? doc.body.innerHTML : html;
}

// Marks the elements that have a line's class name for LINES_CSS: in full
// while its line is heard ('current'), half-faded once the board has moved
// on from it ('past'), faint until its line ('upcoming'). One with several
// lines' classes takes the most shown of them. A `line-…` class that isn't a
// line's is faint while some of the step's class names aren't known yet (it
// may be a line still to come), and otherwise just shows ('none'), as
// everything does without `lines`.
function markLines(doc: Document | null | undefined, lines: BoardLines | undefined) {
  if (!doc?.body) return;
  // Each class name (a line's may be several) and the lines that have it.
  const linesOf = new Map<string, number[]>();
  lines?.classNames.forEach((className, index) => {
    for (const name of className?.split(/\s+/) ?? []) {
      if (name) linesOf.set(name, [...(linesOf.get(name) ?? []), index]);
    }
  });
  const allKnown = lines?.classNames.every(Boolean) ?? true;
  const selector = [LINE_ELEMENTS, '[data-line-state]', ...[...linesOf.keys()].map(name => `.${CSS.escape(name)}`)].join(', ');

  doc.querySelectorAll(selector).forEach(element => {
    let state: LineState = 'none';
    for (const name of lines ? element.classList : []) {
      const indices = linesOf.get(name);
      if (!indices) {
        if (!allKnown && name.startsWith('line-') && state === 'none') state = 'upcoming';
        continue;
      }
      if (indices.includes(lines!.activeIndex)) {
        state = 'current';
        break;
      }
      if (indices.some(index => index < lines!.activeIndex)) state = 'past';
      else if (state === 'none') state = 'upcoming';
    }
    element.setAttribute('data-line-state', state);
  });
}

// An HTML whiteboard, isolated in a sandboxed frame: its styles can't reach
// the app (nor the app's reach it), and with no `allow-scripts` nothing in it
// runs, inline event handlers included. `allow-same-origin` (safe without
// scripts) lets the panel read the frame to fit it to the board (see
// fitFrameToBox), and mark its parts by `lines` (see markLines): revealed
// line by line with them, all shown without.
//
// A new board stays hidden until it's ready (loaded, its web fonts and images
// in, at most READY_WAIT_MS), then fitted once more and faded in: shown as it
// loads, it flickered as its fonts arrived and it re-wrapped and re-fitted.
const READY_WAIT_MS = 1500;

export default function HtmlBoard({ html, dir, lines }: { html: string; dir: 'rtl' | 'ltr'; lines?: BoardLines }) {
  const srcDoc = useMemo(
    // translate="no": board content (numbers, maths) shouldn't be machine-
    // translated, and it keeps the browser's translator from trying to run its
    // script in the sandboxed frame.
    () => `<!doctype html><html dir="${dir}" translate="no"><head><meta charset="utf-8">`
      + `<link rel="stylesheet" href="${FONTS_URL}"><style>${BASE_CSS}${LINES_CSS}</style></head>`
      + `<body>${prepareHtml(html, dir)}</body></html>`,
    [html, dir],
  );

  // Marked when the frame loads (a new board) and whenever the line changes.
  const frameRef = useRef<HTMLIFrameElement>(null);
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const mark = useCallback(() => markLines(frameRef.current?.contentDocument, linesRef.current), []);
  const linesKey = lines ? `${lines.activeIndex}|${lines.classNames.join('|')}` : '';
  useEffect(mark, [linesKey, mark]);

  // The board (by its document) that's ready to show.
  const [readyDoc, setReadyDoc] = useState<string>();
  const onLoad = () => {
    mark();
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    // A tap in the frame stays in its own document: passed on as a click on
    // the frame, so the panel sees a tap on the board (it pauses what's
    // playing, see Panel's onBoardTap). Not one on a link, nor the end of
    // selecting text. (Each board loads a new document, so once each.)
    doc?.addEventListener('click', event => {
      if ((event.target as Element | null)?.closest?.('a, button, input')) return;
      if (doc.getSelection()?.toString()) return;
      frame?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const loaded = srcDoc;
    const images = Array.from(doc?.images ?? []).filter(image => !image.complete).map(image =>
      new Promise(resolve => { image.addEventListener('load', resolve); image.addEventListener('error', resolve); }));
    const ready = Promise.all([doc?.fonts?.ready, ...images]);
    const timeout = new Promise(resolve => setTimeout(resolve, READY_WAIT_MS));
    void Promise.race([ready, timeout]).then(() => {
      if (frameRef.current !== frame) return;
      // Fitted with everything in (useBoardFit listens for the frame's load),
      // then shown.
      frame?.dispatchEvent(new Event('load'));
      setReadyDoc(loaded);
    });
  };

  return (
    <iframe
      ref={frameRef}
      className="html-board"
      data-board-frame=""
      sandbox="allow-same-origin"
      srcDoc={srcDoc}
      data-ready={readyDoc === srcDoc ? '' : undefined}
      onLoad={event => { if (event.isTrusted) onLoad(); }}
      title={dir === 'rtl' ? 'السبورة' : 'Whiteboard'}
    />
  );
}
