import type { BoardColor, BoardEffect } from '../../types/book';

// The board's animations other than its replace and highlight (HtmlBoard's
// own): entrances, pulse, spotlight, focus, marks drawn on it and the
// changes that stay (docs/slides.md; which, and when, is core's
// lib/boardVisuals). Played on the board's document from the app (the frame
// runs no scripts): CSS animations (boardMotion.css) and the app's timers.

const SVG_NS = 'http://www.w3.org/2000/svg';
const SHAPES = 'path, line, polyline, polygon, circle, ellipse, rect';
const INK_MS = 700;
// After a change that moves things (a replace's morph, a move, the board
// fitted again), the marks are placed again as it settles.
const SETTLE_MS = [0, 400, 800, 1250];

type Box = { x: number; y: number; w: number; h: number };
type Mark = { effect: BoardEffect; nodes: Element[] };

// Each board document's marks, placed again whenever the board moves.
const marksOf = new WeakMap<Document, Mark[]>();

const isElement = (node: Node | null | undefined): node is HTMLElement => node?.nodeType === Node.ELEMENT_NODE;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const view = (doc: Document) => doc.defaultView!;

// The marks' layer, made once per document (and again once the board is put
// back as sent, which empties the body).
function overlay(doc: Document) {
  let layer = doc.querySelector<HTMLElement>('[data-board-overlay]');
  if (!layer) {
    layer = doc.createElement('div');
    layer.setAttribute('data-board-overlay', '');
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = `<svg xmlns="${SVG_NS}"><path class="board-shade"/></svg>`;
    doc.body.append(layer);
  }
  return { layer, svg: layer.querySelector('svg')!, shade: layer.querySelector<SVGPathElement>('.board-shade')! };
}

// Where an element is on the board, in the body's own px (as laid out: its
// zoom and the camera's scale taken out).
function boxOf(doc: Document, element: Element): Box {
  const body = doc.body;
  const bodyBox = body.getBoundingClientRect();
  const scale = body.offsetWidth ? bodyBox.width / body.offsetWidth : 1;
  const rect = element.getBoundingClientRect();
  return { x: (rect.left - bodyBox.left) / scale, y: (rect.top - bodyBox.top) / scale, w: rect.width / scale, h: rect.height / scale };
}

const byId = (doc: Document, id: string) => doc.getElementById(id);

// A loop round a box, as drawn by hand: a little past where it started.
function loop(r: Box) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const rx = r.w / 2 + 12;
  const ry = r.h / 2 + 8;
  const points: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = -Math.PI * 0.6 + (i / 40) * Math.PI * 2.12;
    const wobble = 1 + 0.035 * Math.sin(i * 0.9) + i * 0.0012;
    points.push(`${(cx + Math.cos(t) * rx * wobble).toFixed(1)} ${(cy + Math.sin(t) * ry * wobble).toFixed(1)}`);
  }
  return `M ${points.join(' L ')}`;
}

// Where a line from a box's centre towards a point leaves the box (with room).
function edge(r: Box, toward: { x: number; y: number }, pad = 8) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  const scale = 1 / Math.max(Math.abs(dx) / (r.w / 2 + pad) || 0, Math.abs(dy) / (r.h / 2 + pad) || 0, 1e-6);
  return { x: cx + dx * Math.min(1, scale), y: cy + dy * Math.min(1, scale) };
}

const colorOf = (effect: BoardEffect, otherwise: BoardColor): BoardColor => ('color' in effect && effect.color) || otherwise;
const usualColor = (effect: BoardEffect): BoardColor =>
  effect.type === 'check' ? 'good' : effect.type === 'cross' || effect.type === 'strike' ? 'bad' : 'accent';

function placeMark(doc: Document, dir: 'rtl' | 'ltr', mark: Mark) {
  const { effect, nodes } = mark;
  const target = byId(doc, effect.elementId);
  if (!target) return;
  const r = boxOf(doc, target);
  const rtl = dir === 'rtl';
  const width = doc.body.offsetWidth;
  const [first, second, third] = nodes;
  switch (effect.type) {
    case 'underline': {
      const y = r.y + r.h + 3;
      const [a, b] = rtl ? [r.x + r.w, r.x] : [r.x, r.x + r.w];
      first.setAttribute('d', `M ${a} ${y} Q ${(a + b) / 2} ${y + 4} ${b} ${y - 1}`);
      break;
    }
    case 'circle':
      first.setAttribute('d', loop(r));
      break;
    case 'strike': {
      const y = r.y + r.h / 2;
      const [a, b] = rtl ? [r.x + r.w + 3, r.x - 3] : [r.x - 3, r.x + r.w + 3];
      first.setAttribute('d', `M ${a} ${y + 2} L ${b} ${y - 2}`);
      break;
    }
    case 'check':
    case 'cross': {
      const size = Math.max(18, Math.min(36, r.h * 0.8));
      // Beside it at its end; inside the board if there's no room there.
      let x = rtl ? r.x - 10 - size : r.x + r.w + 10;
      x = Math.max(2, Math.min(width - size - 2, x));
      const y = r.y + r.h / 2 - size / 2;
      if (effect.type === 'check') first.setAttribute('d', `M ${x} ${y + size * 0.55} L ${x + size * 0.38} ${y + size * 0.9} L ${x + size} ${y + size * 0.08}`);
      else first.setAttribute('d', `M ${x} ${y} L ${x + size} ${y + size} M ${x + size} ${y} L ${x} ${y + size}`);
      break;
    }
    case 'arrow': {
      const to = byId(doc, effect.to);
      if (!to) return;
      const t = boxOf(doc, to);
      const start = edge(r, { x: t.x + t.w / 2, y: t.y + t.h / 2 });
      const end = edge(t, { x: r.x + r.w / 2, y: r.y + r.h / 2 }, 12);
      const length = Math.hypot(end.x - start.x, end.y - start.y) || 1;
      // Bowed to one side, as drawn by hand.
      const bow = Math.min(50, length * 0.22);
      const control = { x: (start.x + end.x) / 2 - ((end.y - start.y) / length) * bow, y: (start.y + end.y) / 2 + ((end.x - start.x) / length) * bow };
      first.setAttribute('d', `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`);
      const angle = Math.atan2(end.y - control.y, end.x - control.x);
      const head = (turn: number) => `${end.x - 14 * Math.cos(angle + turn)} ${end.y - 14 * Math.sin(angle + turn)}`;
      second.setAttribute('d', `M ${head(0.45)} L ${end.x} ${end.y} L ${head(-0.45)}`);
      if (third) {
        third.setAttribute('x', String((start.x + 2 * control.x + end.x) / 4));
        third.setAttribute('y', String((start.y + 2 * control.y + end.y) / 4 - 8));
      }
      break;
    }
    case 'callout': {
      const note = first as HTMLElement;
      const above = r.y > 50;
      note.dataset.side = above ? 'above' : 'below';
      note.style.left = `${Math.max(70, Math.min(width - 70, r.x + r.w / 2))}px`;
      note.style.top = above ? '' : `${r.y + r.h + 10}px`;
      note.style.bottom = '';
      if (above) note.style.top = `${r.y - 10 - note.offsetHeight}px`;
      break;
    }
  }
}

function addMark(doc: Document, dir: 'rtl' | 'ltr', effect: BoardEffect, animate: boolean) {
  const { layer, svg } = overlay(doc);
  const nodes: Element[] = [];
  const color = colorOf(effect, usualColor(effect));
  const ink = (isNew: boolean) => {
    const path = doc.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', `ink c-ink-${color}`);
    path.setAttribute('pathLength', '1');
    if (isNew) path.setAttribute('data-new', '');
    return path;
  };
  if (effect.type === 'callout') {
    const note = doc.createElement('div');
    note.className = `board-callout c-${color}`;
    note.dir = 'auto';
    note.textContent = effect.text;
    if (animate) note.setAttribute('data-new', '');
    layer.append(note);
    nodes.push(note);
  } else {
    nodes.push(ink(animate));
    if (effect.type === 'arrow') {
      const head = ink(false);
      if (animate) {
        head.style.opacity = '0';
        setTimeout(() => (head.style.opacity = ''), INK_MS - 120);
      }
      nodes.push(head);
      if (effect.text) {
        const label = doc.createElementNS(SVG_NS, 'text');
        label.setAttribute('class', `ink-label c-ink-${color}`);
        label.setAttribute('text-anchor', 'middle');
        label.textContent = effect.text;
        if (animate) label.setAttribute('data-new', '');
        nodes.push(label);
      }
    }
    svg.append(...nodes);
  }
  const mark = { effect, nodes };
  const marks = marksOf.get(doc) ?? [];
  marks.push(mark);
  marksOf.set(doc, marks);
  placeMark(doc, dir, mark);
}

// The marks placed again (the board moved, or was fitted again).
export function placeMarks(doc: Document | null | undefined, dir: 'rtl' | 'ltr') {
  if (!doc?.body) return;
  for (const mark of marksOf.get(doc) ?? []) placeMark(doc, dir, mark);
}

export function settleMarks(doc: Document, dir: 'rtl' | 'ltr') {
  for (const ms of SETTLE_MS) setTimeout(() => placeMarks(doc, dir), ms);
}

// The board put back as sent: its marks gone with its body.
export function forgetMarks(doc: Document) {
  marksOf.delete(doc);
}

// Entrances
function enter(doc: Document, dir: 'rtl' | 'ltr', element: HTMLElement | SVGElement, type: string, effect: BoardEffect, animate: boolean) {
  element.removeAttribute('data-wait');
  if (!animate) return;
  if (['rise', 'slide', 'zoom'].includes(type) && view(doc).getComputedStyle(element).display === 'inline') element.setAttribute('data-inline-motion', '');
  if (effect.type === 'slide') {
    const from = effect.from ?? 'start';
    const startSide = dir === 'rtl' ? 1 : -1;
    const dx = from === 'start' ? startSide * 1.6 : from === 'end' ? -startSide * 1.6 : 0;
    const dy = from === 'top' ? -1 : from === 'bottom' ? 1 : 0;
    element.style.setProperty('--dx', `${dx}em`);
    element.style.setProperty('--dy', `${dy}em`);
  }
  // (The wipe's direction: its own name, taken off after, so it isn't
  // mistaken for the board's own attributes.)
  element.setAttribute('data-enter-dir', dir);
  element.setAttribute('data-enter', type);
  setTimeout(() => {
    element.removeAttribute('data-enter');
    element.removeAttribute('data-enter-dir');
    element.removeAttribute('data-inline-motion');
  }, 1000);
}

// type: the text written out a letter at a time (with maths or a drawing:
// wiped in).
function typeOut(doc: Document, dir: 'rtl' | 'ltr', element: HTMLElement, effect: BoardEffect, animate: boolean) {
  element.removeAttribute('data-wait');
  if (!animate) return;
  if (element.querySelector('math, svg')) return enter(doc, dir, element, 'wipe', effect, true);
  const walker = doc.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const texts: { node: Text; full: string }[] = [];
  while (walker.nextNode()) texts.push({ node: walker.currentNode as Text, full: walker.currentNode.textContent ?? '' });
  const total = texts.reduce((sum, { full }) => sum + full.length, 0);
  // It keeps its size as it fills.
  const box = element.getBoundingClientRect();
  element.style.minHeight = `${element.offsetHeight || box.height}px`;
  for (const { node } of texts) node.textContent = '';
  const step = Math.max(16, Math.min(45, 1600 / Math.max(1, total)));
  let shown = 0;
  const tick = () => {
    if (!element.isConnected) return;
    shown++;
    let left = shown;
    for (const { node, full } of texts) {
      node.textContent = full.slice(0, Math.max(0, left));
      left -= full.length;
    }
    if (shown < total) setTimeout(tick, step);
    else element.style.minHeight = '';
  };
  tick();
}

// draw: a drawing's lines drawn in turn, then filled (not a drawing: wiped in).
function draw(doc: Document, dir: 'rtl' | 'ltr', element: HTMLElement, effect: BoardEffect, animate: boolean) {
  element.removeAttribute('data-wait');
  if (!animate) return;
  const shapes = [...(element.matches(SHAPES) ? [element] : []), ...element.querySelectorAll<SVGElement>(SHAPES)];
  if (!shapes.length) return enter(doc, dir, element, 'wipe', effect, true);
  shapes.forEach((shape, i) => {
    const hadLength = shape.getAttribute('pathLength');
    const delay = Math.min(i * 140, 1400);
    shape.setAttribute('pathLength', '1');
    shape.style.animationDelay = `${delay}ms`;
    shape.setAttribute('data-drawing', '');
    setTimeout(() => {
      shape.removeAttribute('data-drawing');
      shape.style.animationDelay = '';
      if (hadLength === null) shape.removeAttribute('pathLength');
      else shape.setAttribute('pathLength', hadLength);
    }, 1300 + delay);
  });
  element.querySelectorAll('text').forEach(text => {
    text.setAttribute('data-drawing-text', '');
    setTimeout(() => text.removeAttribute('data-drawing-text'), 1300);
  });
}

// count: its number counted up to.
const DIGITS = /[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?/;
function count(doc: Document, dir: 'rtl' | 'ltr', element: HTMLElement, effect: BoardEffect, animate: boolean) {
  element.removeAttribute('data-wait');
  if (!animate) return;
  const walker = doc.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node: Text | undefined;
  while (walker.nextNode()) if (DIGITS.test(walker.currentNode.textContent ?? '')) { node = walker.currentNode as Text; break; }
  if (!node) return enter(doc, dir, element, 'fade', effect, true);
  const text = node;
  const full = text.textContent!;
  const match = full.match(DIGITS)!;
  const arabicDigits = /[٠-٩]/.test(match[0]);
  const western = match[0].replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660));
  const mark = western.match(/[.,٫]/)?.[0];
  const decimals = mark ? western.split(mark)[1].length : 0;
  const target = Number(western.replace(/[,٫]/, '.'));
  const from = effect.type === 'count' ? effect.countFrom ?? 0 : 0;
  const shown = (value: number) => {
    let digits = value.toFixed(decimals);
    if (mark && mark !== '.') digits = digits.replace('.', mark);
    if (arabicDigits) digits = digits.replace(/[0-9]/g, d => String.fromCharCode(0x660 + Number(d)));
    return full.slice(0, match.index) + digits + full.slice(match.index! + match[0].length);
  };
  element.setAttribute('data-enter', 'fade');
  const started = performance.now();
  const DURATION = 1100;
  const frame = () => {
    if (!text.isConnected) return;
    const t = Math.min(1, (performance.now() - started) / DURATION);
    text.textContent = t >= 1 ? full : shown(from + (target - from) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) setTimeout(frame, 30);
    else element.removeAttribute('data-enter');
  };
  frame();
}

// Plays an entrance, mark or change (`animate`: else its end state at once).
export function applyMotion(doc: Document, dir: 'rtl' | 'ltr', effect: BoardEffect, animate: boolean) {
  const element = byId(doc, effect.elementId) as HTMLElement | null;
  if (!element) {
    console.warn(`[board] no element '${effect.elementId}' for the line's ${effect.type}; skipping it`);
    return;
  }
  const moving = animate && !reduced();
  switch (effect.type) {
    case 'appear':
      element.removeAttribute('data-wait');
      break;
    case 'fade':
    case 'rise':
    case 'slide':
    case 'zoom':
    case 'wipe':
      enter(doc, dir, element, effect.type, effect, moving);
      break;
    case 'type':
      typeOut(doc, dir, element, effect, moving);
      break;
    case 'draw':
      draw(doc, dir, element, effect, moving);
      break;
    case 'build':
      [...element.children].forEach((child, i) => {
        if (!isElement(child)) return;
        child.removeAttribute('data-wait');
        if (!moving) return;
        // Held back until its turn (its own mark: the board's hidden parts
        // are marked again after this, see hideWaiting).
        child.setAttribute('data-build-wait', '');
        setTimeout(() => {
          child.removeAttribute('data-build-wait');
          enter(doc, dir, child, 'rise', effect, true);
        }, i * 450);
      });
      break;
    case 'count':
      count(doc, dir, element, effect, moving);
      break;
    case 'underline':
    case 'circle':
    case 'check':
    case 'cross':
    case 'callout':
    case 'arrow':
      addMark(doc, dir, effect, moving);
      break;
    case 'strike':
      element.setAttribute('data-dim', 'strike');
      addMark(doc, dir, effect, moving);
      break;
    case 'color':
      element.setAttribute('data-color', effect.color ?? 'accent');
      break;
    case 'dim':
      element.setAttribute('data-dim', '');
      break;
    case 'hide':
      element.setAttribute('data-gone', '');
      break;
    default:
      break;
  }
}

// Emphasis other than highlight, for its line: what undoes it.
export function emphasize(doc: Document, effect: BoardEffect): (() => void) | undefined {
  const element = byId(doc, effect.elementId) as HTMLElement | null;
  if (!element) {
    console.warn(`[board] no element '${effect.elementId}' for the line's ${effect.type}; skipping it`);
    return undefined;
  }
  switch (effect.type) {
    case 'pulse': {
      if (reduced()) return undefined;
      if (view(doc).getComputedStyle(element).display === 'inline') element.setAttribute('data-inline-motion', '');
      element.setAttribute('data-pulse', '');
      const end = () => {
        element.removeAttribute('data-pulse');
        element.removeAttribute('data-inline-motion');
      };
      setTimeout(end, 1250);
      return end;
    }
    case 'spotlight': {
      const { shade } = overlay(doc);
      const r = boxOf(doc, element);
      const W = Math.max(doc.body.offsetWidth, doc.body.scrollWidth);
      const H = Math.max(doc.body.offsetHeight, doc.body.scrollHeight);
      const pad = 10;
      const x = r.x - pad, y = r.y - pad, w = r.w + pad * 2, h = r.h + pad * 2, k = 12;
      shade.setAttribute('d', `M-40 -40 H${W + 40} V${H + 40} H-40 Z M${x + k} ${y} H${x + w - k} Q${x + w} ${y} ${x + w} ${y + k} V${y + h - k} Q${x + w} ${y + h} ${x + w - k} ${y + h} H${x + k} Q${x} ${y + h} ${x} ${y + h - k} V${y + k} Q${x} ${y} ${x + k} ${y} Z`);
      shade.setAttribute('data-on', '');
      return () => shade.removeAttribute('data-on');
    }
    case 'focus': {
      const body = doc.body;
      const r = boxOf(doc, element);
      const W = body.offsetWidth;
      const H = Math.max(body.offsetHeight, 1);
      const scale = Math.max(1.15, Math.min(1.8, (W * 0.7) / Math.max(1, r.w), (H * 0.6) / Math.max(1, r.h)));
      // Centred, but never past the board's edges.
      const tx = Math.min(0, Math.max(W - W * scale, W / 2 - (r.x + r.w / 2) * scale));
      const ty = Math.min(0, Math.max(H - H * scale, H / 2 - (r.y + r.h / 2) * scale));
      doc.documentElement.setAttribute('data-board-focus', '');
      body.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      return () => {
        body.style.transform = '';
      };
    }
    default:
      return undefined;
  }
}

// Elements that come in later, hidden until then (`waiting`: by id; a
// build's parts, its children; `later`: the kit's class, while lines play);
// those already in (`entered`) shown.
export function hideWaiting(doc: Document, waiting: { id: string; parts?: boolean }[] | undefined, entered: Set<string>) {
  const hidden = new Set<Element>();
  if (waiting) {
    for (const { id, parts } of waiting) {
      if (entered.has(id)) continue;
      const element = byId(doc, id);
      if (!element) continue;
      if (parts) for (const child of element.children) hidden.add(child);
      else hidden.add(element);
    }
    doc.querySelectorAll('.later').forEach(element => {
      if (!entered.has(element.id)) hidden.add(element);
    });
  }
  doc.querySelectorAll('[data-wait]').forEach(element => {
    if (!hidden.has(element)) element.removeAttribute('data-wait');
  });
  for (const element of hidden) element.setAttribute('data-wait', '');
}

// Boards changing in place (a step's transition, push or morph): the new
// board's `html` put in the body, the old one's content leaving over it (its
// marks with it).
export function swapMotion(doc: Document, dir: 'rtl' | 'ltr', html: string, transition: 'push' | 'morph') {
  const body = doc.body;
  const scale = body.offsetWidth ? body.getBoundingClientRect().width / body.offsetWidth : 1;
  const old = [...body.children];
  // Where what has an id was (a morph's starting points), before it goes out
  // of the flow; its ids taken off, so the new board's are its own.
  const oldBoxes = new Map<string, DOMRect>();
  for (const element of old) {
    for (const withId of [element, ...element.querySelectorAll('[id]')]) {
      if (!withId.id) continue;
      if (transition === 'morph') oldBoxes.set(withId.id, withId.getBoundingClientRect());
      withId.setAttribute('data-morph-id', withId.id);
      withId.removeAttribute('id');
    }
  }
  const leaving = doc.createElement('div');
  leaving.setAttribute('data-board-leaving', transition);
  leaving.setAttribute('aria-hidden', 'true');
  leaving.style.width = `${body.offsetWidth}px`;
  leaving.style.setProperty('--push', dir === 'rtl' ? '-1' : '1');
  leaving.append(...old);
  forgetMarks(doc);
  body.innerHTML = html;
  const fresh = [...body.children];
  body.prepend(leaving);
  setTimeout(() => leaving.remove(), 900);
  if (transition === 'push') {
    for (const element of fresh) {
      (element as HTMLElement).style.setProperty('--push', dir === 'rtl' ? '-1' : '1');
      element.setAttribute('data-board-coming', 'push');
      setTimeout(() => element.removeAttribute('data-board-coming'), 700);
    }
    return;
  }
  // morph: what's on both (by id) glides from where it was; the rest of the
  // new fades in after, the old fading out.
  const matched: Element[] = [];
  const glides: { element: HTMLElement; transform: string }[] = [];
  for (const root of fresh) {
    for (const element of [root, ...root.querySelectorAll('[id]')] as HTMLElement[]) {
      const before = element.id ? oldBoxes.get(element.id) : undefined;
      if (!before || element.hasAttribute('data-wait')) continue;
      if (matched.some(parent => parent.contains(element))) continue;
      matched.push(element);
      leaving.querySelector(`[data-morph-id="${CSS.escape(element.id)}"]`)?.setAttribute('style', 'visibility: hidden');
      if (view(doc).getComputedStyle(element).display === 'inline') continue;
      const now = element.getBoundingClientRect();
      const sx = now.width ? before.width / now.width : 1;
      const sy = now.height ? before.height / now.height : 1;
      glides.push({ element, transform: `translate(${(before.left - now.left) / scale}px, ${(before.top - now.top) / scale}px) scale(${sx}, ${sy})` });
    }
  }
  const fadeIn = (element: Element) => {
    if (matched.includes(element)) return;
    if (!matched.some(kept => element.contains(kept))) {
      element.setAttribute('data-morph-in', '');
      return;
    }
    for (const child of element.children) fadeIn(child);
  };
  fresh.forEach(fadeIn);
  for (const { element, transform } of glides) element.style.transform = transform;
  body.getBoundingClientRect();
  for (const { element } of glides) {
    element.setAttribute('data-morph-glide', '');
    element.style.transform = '';
  }
  setTimeout(() => {
    doc.querySelectorAll('[data-morph-in], [data-morph-glide]').forEach(element => {
      element.removeAttribute('data-morph-in');
      element.removeAttribute('data-morph-glide');
    });
  }, 1000);
}
