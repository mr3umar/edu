import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { BoardEffect, BoardLines, BoardSound, BoardTransition } from '../../types/book';
import './HtmlBoard.css';
// The board kit's classes (docs/board-content.md), as text for the frame.
import BOARD_KIT_CSS from './boardKit.css?raw';
// The animations beyond replace and highlight (boardMotion.ts).
import BOARD_MOTION_CSS from './boardMotion.css?raw';
import { applyMotion, emphasize, forgetMarks, hideWaiting, placeMarks, settleMarks, swapMotion } from './boardMotion';
import { effectKind, effectSound, transitionSound } from '@edu-ai/core/lib/boardVisuals';
import { playBoardSound } from '../../lib/boardSounds';
import { arabicFontFaces, getArabicFonts } from '@edu-ai/core/lib/arabicFontChoice';
import { mathRtl, mathRtlFixes, orphanMathToMath, textOverlinesToMath, textRootsToMath } from '../../lib/mathRtl';

// Look H's fonts (as the app's; the board is its own document, so loaded
// here, from Google Fonts: the phone's board page has no app files to reach):
// English in Readex Pro, Arabic text in the user's pairing's face (core's
// arabicFontChoice: IBM Plex Sans Arabic one size up, or Noto Naskh Arabic).
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@400;500;600;700&display=swap';
const ARABIC_FACE = { plex: "'IBM Plex Sans Arabic'", naskh: "'Noto Naskh Arabic'" } as const;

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
  font-family: 'Readex Pro', ui-sans-serif, system-ui, sans-serif;
  line-height: 1.5;
}
`;
// The Arabic text's face, ahead of Readex Pro (Plex one size up, as the app's).
const arabicCss = (face: 'plex' | 'naskh') =>
  `html[dir='rtl'] body { font-family: ${ARABIC_FACE[face]}, 'Readex Pro', ui-sans-serif, sans-serif;${face === 'plex' ? ' font-size: 107%;' : ''} }`;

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
[data-instant], [data-instant] * { transition: none !important; }
@media (prefers-reduced-motion: reduce) { ${LINE_ELEMENTS}, [data-line-state] { transition: none; } }
`;

// The board's buttons, which the user can tap to ask about them (see
// HtmlBoard's onElementClick): tappable-looking, a slight press, and no
// ring when focused (keyboard focus: a touch darker, as the app's).
const BUTTONS = 'button, [role="button"]';
const BUTTONS_CSS = `
button, [role="button"] { cursor: pointer; transition: transform 120ms ease, filter 120ms ease; -webkit-tap-highlight-color: transparent; }
button:focus, [role="button"]:focus { outline: none; }
button:focus-visible, [role="button"]:focus-visible { filter: brightness(0.94); }
button:active, [role="button"]:active { transform: scale(0.97); }
svg [role="button"] { transform-box: fill-box; transform-origin: center; }
@media (prefers-reduced-motion: reduce) { button, [role="button"] { transition: none; } }
`;

// What the lines' effects do (see applyEffects): a replacement of text or
// maths morphs (see morphReplace: what stays glides to its new place, what
// goes fades out, what's new fades in with a marker's tint); a drawing's (or
// one with nothing in common) fades in (500ms) with the highlight's glow,
// which then fades (to 1.4s, so the change is seen), a
// moved element glides to its place, a highlighted one glows (a marker's
// yellow; HTML text gets the marker behind it too), in full whatever its
// line's state. Put back all at once (going back through the lines) or with
// reduced motion: no motion.
const EFFECTS_CSS = `
@keyframes board-enter {
  0% { opacity: 0; filter: drop-shadow(0 0 0.12em rgba(255, 179, 0, 0.9)) drop-shadow(0 0 0.3em rgba(255, 179, 0, 0.5)); }
  35% { opacity: 1; filter: drop-shadow(0 0 0.12em rgba(255, 179, 0, 0.9)) drop-shadow(0 0 0.3em rgba(255, 179, 0, 0.5)); }
  100% { opacity: 1; filter: none; }
}
[data-board-enter] { animation: board-enter 2000ms ease-out both; }
@keyframes board-morph-pop {
  0% { opacity: 0; transform: scale(0.4); }
  55% { opacity: 1; transform: scale(1.2); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes board-morph-rise { from { opacity: 0; top: 0.4em; } }
@keyframes board-morph-tint {
  0%, 40% { background-color: rgba(255, 214, 102, 0.55); }
  100% { background-color: rgba(255, 214, 102, 0); }
}
[data-morph-new] { animation: board-morph-pop 900ms cubic-bezier(0.2, 0, 0, 1) 300ms both, board-morph-tint 2600ms ease-out 300ms both; border-radius: 3px; }
[data-morph-new][data-morph-word] { position: relative; animation: board-morph-rise 800ms cubic-bezier(0.2, 0, 0, 1) 300ms both, board-morph-tint 2600ms ease-out 300ms both; }
@keyframes board-morph-out { to { opacity: 0; transform: scale(0.4); } }
@keyframes board-morph-sink { to { opacity: 0; top: -0.4em; } }
[data-morph-out] { animation: board-morph-out 400ms ease-in both; }
[data-morph-out][data-morph-word] { position: relative; animation: board-morph-sink 400ms ease-in both; }
@keyframes board-morph-gone { to { opacity: 0; } }
[data-morph-fade] { animation: board-morph-gone 450ms ease-in both; }
[data-board-moved] { transition: translate 500ms cubic-bezier(0.2, 0, 0, 1); }
[data-board-highlight] {
  opacity: 1 !important;
  filter: drop-shadow(0 0 0.12em rgba(255, 179, 0, 0.9)) drop-shadow(0 0 0.3em rgba(255, 179, 0, 0.5));
}
:not(svg *)[data-board-highlight] { background-color: rgba(255, 214, 102, 0.45); border-radius: 4px; }
[data-board-highlight], [data-board-was-highlighted] { transition: filter 300ms ease, background-color 300ms ease, opacity 300ms ease; }
html[data-board-instant] *, html[data-board-instant] *::before, html[data-board-instant] *::after { transition: none !important; animation: none !important; }
@media (prefers-reduced-motion: reduce) { [data-morph-fade], [data-morph-out], [data-morph-new], [data-board-enter], [data-board-moved], [data-board-highlight], [data-board-was-highlighted] { animation: none; transition: none; } }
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

// A number written in pieces of HTML on a right-to-left board (the AI's
// <span>٠</span><span>،</span><span>٦</span>, often in a flex row, or a
// digit per box): a flex row runs right to left there, so ٠،٦ showed as
// ٦،٠; Arabic writes numbers left to right. Such an element (two or more
// pieces, no other text of its own) gets dir="ltr". Its pieces: digits (a
// blank, ؟ or _, for a missing one), and between them a decimal or
// thousands mark, or a comma only right after a lone zero (١، ٢، ٣ is a
// list, which stays right to left; as in maths, see mathRtl's
// isDecimalComma).
const NUMBER_PIECE = /^[\p{Nd}؟?_□]+$/u;
const DECIMAL_MARK = /^[٫٬.]$/u;
const COMMA_MARK = /^[,،]$/u;
function numberPiecesLtr(body: Element) {
  for (const element of body.querySelectorAll('*')) {
    if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml' || element.hasAttribute('dir') || (element as HTMLElement).style?.direction) continue;
    if (element.closest('math, svg')) continue;
    const pieces = [...element.children];
    if (pieces.length < 2 || pieces.some(piece => piece.children.length)) continue;
    if ([...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) continue;
    const texts = pieces.map(piece => piece.textContent?.trim() ?? '');
    const isNumber = texts.every((text, i) => NUMBER_PIECE.test(text)
      || (i > 0 && i < texts.length - 1 && NUMBER_PIECE.test(texts[i - 1]) && NUMBER_PIECE.test(texts[i + 1])
        && (DECIMAL_MARK.test(text) || (COMMA_MARK.test(text) && /^[0٠]$/u.test(texts[i - 1])))));
    if (isNumber && texts.some(text => /\p{Nd}/u.test(text))) element.setAttribute('dir', 'ltr');
  }
}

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
//   maths right to left (see mathRtl). Arrows in its text are left as
//   written (the AI writes them both ways; it's asked to write them as
//   they should point).
// - Right-to-left maths (on any board) gets its mixed numbers and arrows
//   the right way round (see mathRtlFixes).
export function prepareHtml(html: string, dir: 'rtl' | 'ltr'): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  let changed = false;
  const root = doc.body.firstElementChild;
  if (root instanceof HTMLElement && root.style.height) {
    root.style.minHeight = root.style.height;
    root.style.height = '';
    changed = true;
  }
  const before = doc.body.innerHTML;
  fixDirection(doc.body, dir);
  changed ||= doc.body.innerHTML !== before;
  return changed ? doc.body.innerHTML : html;
}

// The board's direction fixes (see prepareHtml), on the board or on an
// element a line puts on it (see replaceElement).
function fixDirection(body: Element, dir: 'rtl' | 'ltr') {
  // The AI's data-dir meant as dir (2026-11-02, the user's call): taken as
  // the element's direction where it sets none itself.
  for (const element of body.querySelectorAll('[data-dir]')) {
    const value = element.getAttribute('data-dir')?.trim().toLowerCase();
    if ((value === 'rtl' || value === 'ltr') && !element.hasAttribute('dir')) element.setAttribute('dir', value);
    element.removeAttribute('data-dir');
  }
  // Maths written outside a <math>, wrapped in one first (see orphanMathToMath).
  orphanMathToMath(body);
  if (dir === 'rtl') {
    englishLtr(body);
    svgNumbersLtr(body);
    numberPiecesLtr(body);
    // Plain-text roots in Arabic text, as MathML (then right to left and
    // fixed as the board's own maths).
    textRootsToMath(body, true);
    mathRtl(body);
  }
  // Numbers with overlined digits written as text, as MathML (any board).
  textOverlinesToMath(body);
  if (dir === 'rtl') mathRtl(body);
  mathRtlFixes(body);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';

// A line's replacement for a board element (`newElement`, HTML or SVG):
// read in the element's own kind (inside an SVG drawing, as SVG), given the
// board's direction fixes, and put in its place; it keeps the id (on its
// first element, if it brings none), so later lines can reach it.
export function replaceElement(doc: Document, old: Element, markup: string, dir: 'rtl' | 'ltr', animate: boolean) {
  const inSvg = old.namespaceURI === SVG_NS && old.localName !== 'svg';
  // A part of a formula (an <mn> by its id) is read as maths, as a part of
  // a drawing is read as SVG.
  const inMath = old.namespaceURI === MATHML_NS && old.localName !== 'math';
  const wrapper = inSvg ? 'svg' : inMath ? 'math' : undefined;
  const parsed = new DOMParser().parseFromString(wrapper ? `<body><${wrapper}>${markup}</${wrapper}></body>` : `<body>${markup}</body>`, 'text/html');
  const holder = wrapper ? parsed.body.firstElementChild! : parsed.body;
  fixDirection(holder, dir);
  const nodes = Array.from(holder.childNodes, node => doc.importNode(node, true));
  const first = nodes.find((node): node is Element => node.nodeType === Node.ELEMENT_NODE);
  // The same element again (one, of the same tag): it keeps the old one's
  // own attributes (its class, style, dir, line class), only its content
  // changes (2026-11-01, the user's call: the AI rewrote the tag with
  // another class, `placebox` → `note`, and the box lost its look and its
  // line). Another tag, or several, comes as sent.
  const elements = nodes.filter((node): node is Element => node.nodeType === Node.ELEMENT_NODE);
  const textAround = nodes.some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (first && elements.length === 1 && !textAround && first.localName === old.localName && first.namespaceURI === old.namespaceURI) {
    for (const attribute of [...first.attributes]) first.removeAttribute(attribute.name);
    // (Not what an animation still running put on it.)
    for (const attribute of [...old.attributes]) {
      if (!attribute.name.startsWith('data-morph') && attribute.name !== 'data-board-enter') first.setAttribute(attribute.name, attribute.value);
    }
  }
  if (first && !first.id) first.id = old.id;
  // It goes in at the old one's line state (marked again right after, see
  // markLines): new, a line's part starts faint until marked, and measuring
  // it for the morph made that its starting point, so it dipped and faded
  // back up on every replace.
  const lineState = old.getAttribute('data-line-state');
  if (lineState) for (const node of nodes) if (node.nodeType === Node.ELEMENT_NODE) (node as Element).setAttribute('data-line-state', lineState);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (animate && !inSvg && !reduced) {
    morphReplace(doc, old, nodes);
    return;
  }
  if (animate) for (const node of nodes) if (node.nodeType === Node.ELEMENT_NODE) (node as Element).setAttribute('data-board-enter', '');
  old.replaceWith(...nodes);
}

// The pieces a replacement of text or maths is matched by: maths' tokens
// (numbers, letters, signs, text) and, outside maths, words (each put in a
// span for it, see wrapWords).
const MATH_TOKENS = 'mn, mi, mo, mtext, ms';
// An element, of the board's document: `instanceof Element` is the app's
// Element, which the frame's elements aren't (another document's window).
const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;
const MORPH_MOVE_MS = 1100;
const MORPH_DONE_MS = 3100;
const MORPH_LOOK_MS = 1000;
const MORPH_GONE_MS = 500;
function morphPieces(nodes: Node[]): Element[] {
  const pieces: Element[] = [];
  for (const node of nodes) {
    if (!isElement(node)) continue;
    if (node.matches(MATH_TOKENS) || node.hasAttribute('data-morph-word')) pieces.push(node);
    pieces.push(...node.querySelectorAll(`${MATH_TOKENS}, [data-morph-word]`));
  }
  return pieces.filter(piece => piece.textContent?.trim());
}
// Words outside maths and drawings, each in a span for the morph (plain
// inline, so the text lays out and reads in the same order as without it:
// inline blocks wrapped it differently and broke Arabic's order with
// numbers, the box changing size; moved by relative offsets, which inline
// spans take, see morphReplace); unwrapped once it's done (see unwrapWords).
function wrapWords(doc: Document, nodes: Node[]) {
  for (const node of nodes) {
    const walker = doc.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    if (node.nodeType === Node.TEXT_NODE) texts.push(node as Text);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) texts.push(text as Text);
    for (const text of texts) {
      const parent = text.parentElement;
      if (!text.nodeValue?.trim() || (parent && (parent.closest('math, svg, style, script') || parent.hasAttribute('data-morph-word')))) continue;
      const parts = text.nodeValue.split(/(\s+)/);
      const pieces = parts.map(part => {
        if (!part.trim()) return doc.createTextNode(part);
        const span = doc.createElement('span');
        span.setAttribute('data-morph-word', '');
        span.textContent = part;
        return span;
      });
      text.replaceWith(...pieces);
    }
  }
}
function unwrapWords(nodes: Node[]) {
  for (const node of nodes) {
    if (!isElement(node) || !node.isConnected) continue;
    const words = [...(node.matches('[data-morph-word]') ? [node] : []), ...node.querySelectorAll('[data-morph-word]')];
    const parents = new Set<Node>();
    for (const word of words) {
      if (word.parentNode) parents.add(word.parentNode);
      word.replaceWith(...word.childNodes);
    }
    parents.forEach(parent => parent.normalize());
  }
}

// The board's content size (its own px), to tell whether a replacement
// changed it enough to fit the board again: within REFIT_SLACK_PX (a wider
// number, ؟ → ١٥٥) it's kept as it was, the board not resizing by a pixel
// or two each time; the little it grows falls in its padding.
const REFIT_SLACK_PX = 3;
const contentSize = (doc: Document | null | undefined) =>
  doc?.body ? { width: doc.body.scrollWidth, height: doc.body.scrollHeight } : undefined;
const sizeChanged = (before: ReturnType<typeof contentSize>, after: ReturnType<typeof contentSize>) =>
  !before || !after || Math.abs(after.width - before.width) > REFIT_SLACK_PX || Math.abs(after.height - before.height) > REFIT_SLACK_PX;

// How an element looks, as far as a replacement goes (its own box and
// text, not its line's reveal): compared old and new, to tell a restyle.
// What of the look goes from old to new (the rest snaps: padding and
// border widths move the layout).
const LOOK_MOTION = ['color', 'background-color', 'border-color', 'box-shadow', 'border-radius', 'font-size'];
const LOOK = ['color', 'background-color', 'background-image', 'font-size', 'font-weight', 'border-top-color', 'border-top-width', 'border-radius', 'box-shadow', 'padding-top', 'padding-left', 'text-decoration-line'];
const lookOf = (style: CSSStyleDeclaration | undefined) => (style ? LOOK.map(property => style.getPropertyValue(property)).join('|') : '');

// A replacement of text or maths as a "magic move" (docs/tutor-panel.md, The board):
// - pieces in both the old and the new (the same text; the nearest, if it's
//   there more than once) glide from where they were to their new place
//   (800ms); moves of a pixel or two are left out (the text only wobbled);
// - a piece that's gone shrinks away (a word sinks) where it was, from a
//   copy of the old one laid over it; a new one pops in (a word rises), with
//   a marker's tint that then fades: ؟ → ١٥٥ reads as the answer coming in;
// - its look changing (a colour, a fill, a border), the look goes from the
//   old to the new (700ms), not snapping;
// - the box growing or shrinking by more than a few px does so smoothly;
// - nothing in common: the copy fades and the new one comes in as a
//   drawing's does (the glow).
// Positions are measured on the board as drawn (its zoom, see fitFrameToBox),
// against a probe, as browsers report sizes under zoom differently.
function morphReplace(doc: Document, old: Element, nodes: Node[]) {
  const body = doc.body;
  const sizeBefore = contentSize(doc);
  const probe = doc.createElement('div');
  probe.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:0;visibility:hidden';
  body.append(probe);
  const zoom = probe.getBoundingClientRect().width / 100 || 1;
  probe.remove();

  wrapWords(doc, [old]);
  const oldPieces = morphPieces([old]).map(piece => ({ piece, text: piece.textContent!.trim(), box: piece.getBoundingClientRect(), used: false }));
  const oldBox = old.getBoundingClientRect();
  const style = doc.defaultView?.getComputedStyle(old);
  const oldLook = lookOf(style);
  const oldValues = new Map(LOOK_MOTION.map(property => [property, style?.getPropertyValue(property) ?? '']));

  // The old one's copy, to show what goes as it goes: in the new one's
  // container (a part of a formula's, in its formula), so the
  // board's styles that depend on where it is (`#root .box math`) and what
  // it inherits are the same (at the end of the page its maths came out
  // smaller and higher); out of the flow, it moves nothing.
  const copy = old.cloneNode(true) as Element;
  for (const element of [copy, ...copy.querySelectorAll('[id]')]) element.removeAttribute('id');
  const copyStyle = (copy as HTMLElement).style;
  copyStyle.position = 'absolute';
  copyStyle.margin = '0';
  copyStyle.width = `${oldBox.width / zoom}px`;
  copyStyle.boxSizing = 'border-box';
  copyStyle.pointerEvents = 'none';
  copy.setAttribute('aria-hidden', 'true');

  old.replaceWith(...nodes);
  wrapWords(doc, nodes);
  const newPieces = morphPieces(nodes);
  const first = nodes.find(isElement);
  // What the copy is kept against: the new one's container, which doesn't
  // animate (the new one may: a piece popping in, a box growing).
  const anchor = first?.parentElement ?? first;
  const anchorBox = anchor?.getBoundingClientRect();
  const rtl = !!anchor && doc.defaultView?.getComputedStyle(anchor).direction === 'rtl';

  // Matched: by text, the nearest of the old pieces not taken yet.
  const moves: { piece: Element; dx: number; dy: number }[] = [];
  const added: Element[] = [];
  for (const piece of newPieces) {
    const text = piece.textContent!.trim();
    const box = piece.getBoundingClientRect();
    let best: (typeof oldPieces)[number] | undefined;
    let bestDistance = Infinity;
    for (const candidate of oldPieces) {
      if (candidate.used || candidate.text !== text) continue;
      const distance = Math.hypot(candidate.box.left - box.left, candidate.box.top - box.top);
      if (distance < bestDistance) {
        best = candidate;
        bestDistance = distance;
      }
    }
    if (best) {
      best.used = true;
      moves.push({ piece, dx: (best.box.left - box.left) / zoom, dy: (best.box.top - box.top) / zoom });
    } else {
      added.push(piece);
    }
  }
  const farthest = Math.max(0, ...moves.map(({ dx, dy }) => Math.hypot(dx, dy)));
  const restyled = !!first && lookOf(doc.defaultView?.getComputedStyle(first)) !== oldLook;

  // The copy shows only what goes (the rest of it, what's kept, a
  // fraction's bar, a box's fill or edge, hidden, or it flashed), each piece
  // shrinking or sinking away; kept over where the old one was as the board
  // settles around the new one, placed again each frame while it shows.
  const copyPieces = morphPieces([copy]);
  copyStyle.visibility = 'hidden';
  let going = 0;
  oldPieces.forEach((old, i) => {
    const piece = copyPieces[i] as HTMLElement | undefined;
    if (old.used || !piece) return;
    piece.style.visibility = 'visible';
    piece.setAttribute('data-morph-out', '');
    going++;
  });
  copy.setAttribute('data-morph-gone', '');
  // Nothing in common but a piece or three each way (a number for a
  // number, ؟ → ٣٢): a swap, the old pieces shrinking away and the new
  // popping in, as for a piece changed within it. Larger, the old one
  // fades whole and the new one comes in with the glow.
  const swap = !moves.length && newPieces.length > 0 && newPieces.length <= 3 && oldPieces.length <= 3;
  const nothingShared = !moves.length && !swap;
  if (nothingShared) {
    // All of it goes: the whole copy fades (its fill and edges too).
    copyStyle.visibility = '';
    for (const piece of copyPieces) {
      (piece as HTMLElement).style.removeProperty('visibility');
      piece.removeAttribute('data-morph-out');
    }
    copy.setAttribute('data-morph-fade', '');
  }
  if ((going || nothingShared) && first && anchor) {
    // At the end of the container: before the new one, it changed which
    // child the new one is, and the board's styles by position
    // (`:nth-child(2)`, `:first-child`, `.title + .box`) left it or caught
    // it, its size jumping while the copy showed.
    anchor.append(copy);
    const until = performance.now() + MORPH_GONE_MS;
    const place = () => {
      if (!copy.isConnected) return;
      if (performance.now() >= until || !anchor?.isConnected || !anchorBox) {
        copy.remove();
        return;
      }
      // Where its origin is, and the zoom now (the board may have
      // refitted): from a probe beside it (not the copy, which may be the
      // very piece shrinking away).
      const probe = copy.namespaceURI === MATHML_NS ? doc.createElementNS(MATHML_NS, 'mspace') : doc.createElement('div');
      (probe as HTMLElement).style.cssText = 'position:absolute;left:0;top:0;width:100px;height:0;visibility:hidden';
      copy.before(probe);
      const at = probe.getBoundingClientRect();
      probe.remove();
      const now = anchor.getBoundingClientRect();
      const k = at.width / 100 || zoom;
      const scale = k / zoom;
      // From the container's starting edge (the right in Arabic: its
      // content follows that edge as it narrows or widens).
      const x = rtl
        ? now.right + (oldBox.left - anchorBox.right) * scale
        : now.left + (oldBox.left - anchorBox.left) * scale;
      copyStyle.left = `${(x - at.left) / k}px`;
      copyStyle.top = `${(now.top + (oldBox.top - anchorBox.top) * scale - at.top) / k}px`;
      requestAnimationFrame(place);
    };
    place();
  }

  if (nothingShared) {
    for (const node of nodes) if (isElement(node)) node.setAttribute('data-board-enter', '');
    unwrapWords(nodes);
    return;
  }

  for (const piece of added) piece.setAttribute('data-morph-new', '');
  // Moves of a pixel or two aren't seen, only felt as the text wobbling.
  if (farthest < 2) moves.length = 0;
  const ease = `${MORPH_MOVE_MS}ms cubic-bezier(0.2, 0, 0, 1)`;
  const isWord = (piece: Element) => piece.hasAttribute('data-morph-word');
  // Words (inline spans) by relative offsets, maths' pieces by transforms.
  for (const { piece, dx, dy } of moves) {
    const pieceStyle = (piece as HTMLElement).style;
    pieceStyle.transition = 'none';
    if (isWord(piece)) {
      pieceStyle.position = 'relative';
      pieceStyle.left = `${dx}px`;
      pieceStyle.top = `${dy}px`;
    } else {
      pieceStyle.transform = `translate(${dx}px, ${dy}px)`;
    }
  }

  // The box's size (not for a few px: growing it lays the text out at the
  // sizes between, moving it about for nothing) and its look, from the old
  // one's. Its own inline values are kept to put back.
  const box = first && first.namespaceURI === 'http://www.w3.org/1999/xhtml' ? first as HTMLElement : undefined;
  const newSize = box ? { width: box.offsetWidth, height: box.offsetHeight } : undefined;
  const oldSize = { width: oldBox.width / zoom, height: oldBox.height / zoom };
  // Its width is the new one at once (the text wraps once, where it ends
  // up: growing the width laid the text out at every width between, so it
  // moved about), a wider one revealed from the old edge by a clip; its
  // height goes from the old to the new, what's in it clipped to it
  // meanwhile (not over what's below). Not for a few px (REFIT_SLACK_PX).
  const growHeight = !!box && !!newSize && Math.abs(newSize.height - oldSize.height) > REFIT_SLACK_PX;
  const widen = !!box && !!newSize && newSize.width - oldSize.width > REFIT_SLACK_PX;
  const boxStyle = box && doc.defaultView?.getComputedStyle(box);
  const rtlBox = boxStyle?.direction === 'rtl';
  const round = boxStyle?.borderTopLeftRadius && boxStyle.borderTopLeftRadius !== '0px' ? ` round ${boxStyle.borderTopLeftRadius}` : '';
  const hidden = newSize ? newSize.width - oldSize.width : 0;
  const clipFrom = rtlBox ? `inset(0 0 0 ${hidden}px${round})` : `inset(0 ${hidden}px 0 0${round})`;
  const clipTo = `inset(0 0 0 0${round})`;
  // Heights in its own sizing (not switched to border-box: put back, that
  // changed its width at the end), less its padding and border if they're
  // not counted in.
  const extraHeight = boxStyle && boxStyle.boxSizing !== 'border-box'
    ? ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width'].reduce((sum, property) => sum + (parseFloat(boxStyle.getPropertyValue(property)) || 0), 0)
    : 0;
  // (The clip also keeps what's in it from spilling past it while its
  // height grows: overflow: hidden did, but it moved an inline box's
  // baseline, so what's around it jumped when it was put back.)
  const clip = growHeight || widen;
  const animated = [...(growHeight ? ['height'] : []), ...(clip ? ['clip-path'] : []), ...(restyled ? LOOK_MOTION : [])];
  const boxInline = box ? ['transition', ...animated].map(property => [property, box.style.getPropertyValue(property)] as const) : [];
  if (box && animated.length) {
    box.style.transition = 'none';
    if (growHeight) box.style.height = `${oldSize.height - extraHeight}px`;
    if (clip) box.style.setProperty('clip-path', widen ? clipFrom : clipTo);
    if (restyled) for (const property of LOOK_MOTION) box.style.setProperty(property, oldValues.get(property) ?? '');
  }

  // Laid out where it was, then let go. (The page's frame callback: the
  // board's sandbox runs no script, its own included.)
  void body.offsetHeight;
  requestAnimationFrame(() => {
    for (const { piece } of moves) {
      const pieceStyle = (piece as HTMLElement).style;
      if (isWord(piece)) {
        pieceStyle.transition = `left ${ease}, top ${ease}`;
        pieceStyle.left = '0px';
        pieceStyle.top = '0px';
      } else {
        pieceStyle.transition = `transform ${ease}`;
        pieceStyle.transform = '';
      }
    }
    if (box && animated.length) {
      box.style.transition = animated.map(property => `${property} ${property === 'height' || property === 'clip-path' ? MORPH_MOVE_MS : MORPH_LOOK_MS}ms cubic-bezier(0.2, 0, 0, 1)`).join(', ');
      if (growHeight && newSize) box.style.height = `${newSize.height - extraHeight}px`;
      if (clip) box.style.setProperty('clip-path', clipTo);
      if (restyled) for (const property of LOOK_MOTION) {
        const own = boxInline.find(([name]) => name === property)?.[1];
        if (own) box.style.setProperty(property, own);
        else box.style.removeProperty(property);
      }
    }
  });
  // Settled: its own size and look back, and the board fitted to it again
  // if its size changed (see sizeChanged).
  setTimeout(() => {
    if (box && animated.length) for (const [property, value] of boxInline) {
      if (value) box.style.setProperty(property, value);
      else box.style.removeProperty(property);
    }
    if (sizeChanged(sizeBefore, contentSize(doc))) (doc.defaultView?.frameElement as HTMLElement | null)?.dispatchEvent(new Event('load'));
  }, Math.max(MORPH_MOVE_MS, MORPH_LOOK_MS) + 50);
  setTimeout(() => {
    for (const { piece } of moves) {
      for (const property of ['transition', 'transform', 'position', 'left', 'top']) (piece as HTMLElement).style.removeProperty(property);
    }
    for (const piece of added) piece.removeAttribute('data-morph-new');
    unwrapWords(nodes);
    // What the animation set is gone: no empty style="" left behind.
    for (const node of nodes) {
      if (!isElement(node) || !node.isConnected) continue;
      for (const element of [node, ...node.querySelectorAll('[style]')]) {
        if (element.getAttribute('style')?.trim() === '') element.removeAttribute('style');
      }
    }
  }, MORPH_DONE_MS);
}

// What's been done to each board document (by the lines' effects): its
// HTML as sent, the lasting effects applied to it, in order (entrances,
// marks, changes), what's come in, and the emphasis on it now (highlight
// aside), with what undoes each.
type Applied = { html: string; done: string[]; entered: Set<string>; emphasis: Map<string, () => void> };
const applied = new WeakMap<Document, Applied>();
const effectKey = (effect: BoardEffect) => JSON.stringify(effect);
const freshApplied = (html: string): Applied => ({ html, done: [], entered: new Set(), emphasis: new Map() });

// Applies the lines' effects to the board (see core's lib/boardVisuals and
// docs/slides.md): the lasting ones stay, so going on to a later line only
// adds what it brings (animated, with its sound, `onSound`); going back puts
// the board back as sent and does them all again, at once. Emphasis is only
// what's given now. An effect whose element isn't on the board is reported
// and skipped. Whether the board's size may have changed. `still`: all at once, nothing animated (a board drawn at
// once: just loaded, a new source — the chat's old messages at their end; 2026-11-26, the user: they still played
// their replacements' morph and fade-in, and it cost).
function applyEffects(doc: Document | null | undefined, effects: BoardEffect[] | undefined, dir: 'rtl' | 'ltr', onSound?: (sound: BoardSound) => void, still = false): boolean {
  if (!doc?.body) return false;
  let state = applied.get(doc);
  if (!state) applied.set(doc, state = freshApplied(doc.body.innerHTML));
  const lasting = (effects ?? []).filter(effect => effectKind(effect) !== 'emphasis');
  const keys = lasting.map(effectKey);
  const goesOn = state.done.length <= keys.length && state.done.every((key, i) => key === keys[i]);
  let resized = false;
  if (!goesOn) {
    // Put back as sent (marked again after this, see markLines), no motion.
    for (const undo of state.emphasis.values()) undo();
    state.emphasis.clear();
    doc.documentElement.setAttribute('data-board-instant', '');
    doc.body.innerHTML = state.html;
    doc.body.style.transform = '';
    forgetMarks(doc);
    state.done = [];
    state.entered.clear();
    resized = true;
    requestAnimationFrame(() => requestAnimationFrame(() => doc.documentElement.removeAttribute('data-board-instant')));
  }
  if (still && goesOn && lasting.length > state.done.length) {
    // (CSS animations too, not only transitions: a replacement's fade-in is one)
    doc.documentElement.setAttribute('data-board-instant', '');
    requestAnimationFrame(() => requestAnimationFrame(() => doc.documentElement.removeAttribute('data-board-instant')));
  }
  for (const effect of lasting.slice(state.done.length)) {
    const element = doc.getElementById(effect.elementId);
    if (!element) {
      console.warn(`[board] no element '${effect.elementId}' for the line's ${effect.type}; skipping it`);
      continue;
    }
    if (effect.type === 'replace') {
      replaceElement(doc, element, effect.newElement, dir, goesOn && !still);
      resized = true;
    } else if (effect.type === 'move') {
      element.setAttribute('data-board-moved', '');
      (element as HTMLElement | SVGElement).style.translate = `${effect.x}px ${effect.y}px`;
    } else {
      applyMotion(doc, dir, effect, goesOn);
    }
    if (effectKind(effect) === 'entrance') state.entered.add(effect.elementId);
    const sound = goesOn ? effectSound(effect) : undefined;
    if (sound) onSound?.(sound);
  }
  state.done = keys;
  if (resized || lasting.some(effect => effect.type === 'move')) settleMarks(doc, dir);

  const highlighted = new Set((effects ?? []).flatMap(effect => effect.type === 'highlight' ? [effect.elementId] : []));
  doc.querySelectorAll('[data-board-highlight]').forEach(element => {
    if (highlighted.has(element.id)) return;
    element.removeAttribute('data-board-highlight');
    element.setAttribute('data-board-was-highlighted', '');
  });
  for (const id of highlighted) {
    const element = doc.getElementById(id);
    if (!element) console.warn(`[board] no element '${id}' for the line's highlight; skipping it`);
    else element.setAttribute('data-board-highlight', '');
  }

  // The rest of the emphasis (pulse, spotlight, focus): what's no longer
  // given undone, what's new done.
  const wanted = new Map((effects ?? []).filter(effect => effectKind(effect) === 'emphasis' && effect.type !== 'highlight').map(effect => [effectKey(effect), effect]));
  for (const [key, undo] of state.emphasis) {
    if (wanted.has(key)) continue;
    undo();
    state.emphasis.delete(key);
  }
  for (const [key, effect] of wanted) {
    if (state.emphasis.has(key)) continue;
    state.emphasis.set(key, emphasize(doc, effect) ?? (() => {}));
  }
  return resized;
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

// The board frame's head: its fonts and styles (the kit, the lines', the
// effects', the buttons'). Also the slides lab's (slidesLab/, docs/slides.md).
export const boardFrameHead = (face: 'plex' | 'naskh') =>
  `<link rel="stylesheet" href="${FONTS_URL}"><style>${BASE_CSS}${arabicCss(face)}${BOARD_KIT_CSS}${LINES_CSS}${EFFECTS_CSS}${BOARD_MOTION_CSS}${BUTTONS_CSS}</style>`;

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

// `arabicText`: the pairing's text face (the phone's board page is told it;
// the web reads the saved choice).
// `onElementClick`: a button on the board was tapped (see BUTTONS), with its
// id and what it says.
// `transition`: how a new board (`html` changing) comes in after the one up
// (docs/slides.md): push and morph in place, in the same document (see
// swapMotion); fade (and none), as boards always have, a new document faded
// in once ready.
// `sounds`: the effects' and transitions' sounds play (core's effectSound;
// the main board, the companion not muted).
// `source`: whose board it is (see BoardView); a new one is marked at once.
export default function HtmlBoard({ html, dir, lines, arabicText, onElementClick, transition, sounds, source }: { html: string; dir: 'rtl' | 'ltr'; lines?: BoardLines; arabicText?: 'plex' | 'naskh'; onElementClick?: (elementId: string, text: string) => void; transition?: BoardTransition; sounds?: boolean; source?: string }) {
  const onElementClickRef = useRef(onElementClick);
  onElementClickRef.current = onElementClick;
  const soundsRef = useRef(sounds);
  soundsRef.current = sounds;
  const onSound = useCallback((sound: BoardSound) => {
    if (soundsRef.current) playBoardSound(sound);
  }, []);
  const face = arabicText ?? arabicFontFaces(getArabicFonts()).text;
  // The board the document was made with; a board swapped in place (push,
  // morph) keeps the document (`docVersion` unchanged).
  const htmlRef = useRef(html);
  htmlRef.current = html;
  const [docVersion, setDocVersion] = useState(0);
  const srcDoc = useMemo(
    // translate="no": board content (numbers, maths) shouldn't be machine-
    // translated, and it keeps the browser's translator from trying to run its
    // script in the sandboxed frame.
    () => `<!doctype html><html dir="${dir}" translate="no"><head><meta charset="utf-8">`
      + `${boardFrameHead(face)}</head>`
      + `<body>${prepareHtml(htmlRef.current, dir)}</body></html>`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docVersion, dir, face],
  );

  // Marked when the frame loads (a new board) and whenever the line changes.
  const frameRef = useRef<HTMLIFrameElement>(null);
  const linesRef = useRef(lines);
  linesRef.current = lines;
  // The lines' effects go first, so what they put on the board is marked
  // too; a replacement may change the board's size: fitted again (as on
  // load, see useBoardFit).
  const dirRef = useRef(dir);
  dirRef.current = dir;
  // Marked at once, not faded to (the lines' 300ms fades): a board just
  // loaded (its first state, before it shows: faded to, it showed all of it
  // and then hid what comes later as it appeared) and a board whose source
  // changed (opening a step whose board was up already). No sounds then.
  const instant = useRef(false);
  const lastSource = useRef(source);
  if (source !== lastSource.current) {
    lastSource.current = source;
    instant.current = true;
  }
  const mark = useCallback((atOnce = false) => {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    const still = atOnce === true || instant.current;
    instant.current = false;
    const root = doc?.documentElement;
    if (still) root?.setAttribute('data-instant', '');
    const before = contentSize(doc);
    const resized = applyEffects(doc, linesRef.current?.effects, dirRef.current, still ? () => {} : onSound, still);
    markLines(doc, linesRef.current);
    // What comes in later, hidden (only while lines play: else all shows).
    if (doc?.body) hideWaiting(doc, linesRef.current?.waiting, applied.get(doc)?.entered ?? new Set());
    if (still && root) {
      // Its styles worked out while transitions are off, then back on.
      void root.offsetWidth;
      root.removeAttribute('data-instant');
    }
    if (resized && sizeChanged(before, contentSize(doc))) frame?.dispatchEvent(new Event('load'));
  }, [onSound]);
  const linesKey = lines
    ? `${lines.activeIndex}|${lines.classNames.join('|')}|${(lines.effects ?? []).map(effectKey).join('|')}|${(lines.waiting ?? []).map(({ id }) => id).join(',')}|${lines.waiting ? 'w' : ''}`
    : '';
  useEffect(() => mark(), [linesKey, mark]);
  // A source change with nothing to mark: the next line's change animates.
  useEffect(() => {
    instant.current = false;
  });

  // Fitted again (the frame's load, ours too: useBoardFit), its marks are
  // placed again (its width may have changed its layout).
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const place = () => placeMarks(frame.contentDocument, dirRef.current);
    frame.addEventListener('load', place);
    return () => frame.removeEventListener('load', place);
  }, []);

  // The board (by its document) that's ready to show.
  const [readyDoc, setReadyDoc] = useState<string>();
  const shownRef = useRef(false);
  shownRef.current = readyDoc === srcDoc;

  // A new board: in place with its transition (push, morph) if one is up and
  // shown, else a new document. Before the box is fitted (a layout effect),
  // so it's fitted to the new one.
  const lastHtml = useRef(html);
  const transitionRef = useRef(transition);
  transitionRef.current = transition;
  useLayoutEffect(() => {
    if (html === lastHtml.current) return;
    lastHtml.current = html;
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    const how = transitionRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ((how === 'push' || how === 'morph') && doc?.body && shownRef.current && !reduced) {
      const state = applied.get(doc);
      for (const undo of state?.emphasis.values() ?? []) undo();
      doc.body.style.transform = '';
      const prepared = prepareHtml(html, dirRef.current);
      swapMotion(doc, dirRef.current, prepared, how);
      applied.set(doc, freshApplied(prepared));
      mark();
      const sound = transitionSound(how);
      if (sound) onSound(sound);
      frame?.dispatchEvent(new Event('load'));
      return;
    }
    setDocVersion(version => version + 1);
  }, [html, mark, onSound]);
  const onLoad = () => {
    mark(true);
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    // A tap in the frame stays in its own document: passed on as a click on
    // the frame, so the panel sees a tap on the board (it pauses what's
    // playing, see Panel's onBoardTap). Not one on a link, nor the end of
    // selecting text. (Each board loads a new document, so once each.)
    doc?.addEventListener('click', event => {
      // A button on the board asks the companion something (its id, see
      // sendBoardElementClick); one without an id (its own or an
      // enclosing element's) can't say which it is: skipped.
      const button = (event.target as Element | null)?.closest?.(BUTTONS);
      if (button) {
        const id = button.id || button.parentElement?.closest('[id]')?.id;
        if (id) onElementClickRef.current?.(id, (button.textContent ?? '').trim());
        else console.warn('[board] a button with no id was tapped; not sent', button);
        return;
      }
      if ((event.target as Element | null)?.closest?.('a, input')) return;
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
