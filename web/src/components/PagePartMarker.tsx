import { useEffect, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { clarifyPart, type PartAction } from '../api/books';
import { requireConnection } from '../lib/connection';

type MenuAction = { action: PartAction; en: string; ar: string };

const EXPLAIN: MenuAction = { action: 'clarify-part', en: 'Explain', ar: 'اشرح' };

// What each part's menu offers: a question can also be solved or answered
// from options; the others can be explained.
const QUESTION_ACTIONS: MenuAction[] = [
  EXPLAIN,
  { action: 'solve', en: 'Solve', ar: 'حل' },
  { action: 'show-options', en: 'Show options', ar: 'اعرض الخيارات' },
];
const OTHER_ACTIONS: MenuAction[] = [EXPLAIN];

// How each part type is named, for screen readers and tooltips.
const PART_NAMES: Record<string, { en: string; ar: string }> = {
  question: { en: 'Question', ar: 'سؤال' },
  concept: { en: 'Concept', ar: 'مفهوم' },
  example: { en: 'Example', ar: 'مثال' },
};

// The marker's radius and its tap area's, in the page's units (it's drawn in
// the page's SVG, so it moves and zooms with the page). The tap area is also
// at least finger-sized on screen (see .page-part-hit).
const MARK_R = 8;
const HIT_R = 16;
// A press that moves further than this (px) is dragging the page, not a tap;
// a finger wobbles more than a mouse.
const TAP_SLOP_PX = 6;
const TOUCH_TAP_SLOP_PX = 12;
// Between the menu and the marker (px).
const MENU_GAP_PX = 4;
// The menu's size before it's shown (px), to choose its side: its width
// (min-w-40), and its padding plus each item's height.
const MENU_WIDTH_PX = 160;
const MENU_PADDING_PX = 14;
const MENU_ITEM_PX = 40;

type Box = { left: number; top: number; right: number; bottom: number };
const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

type Placement = { side: 'top' | 'bottom'; offset: number };

// Asks a marker to open its menu (see nearestMarker).
const OPEN_EVENT = 'page-part-open';

// Markers close together have overlapping tap areas, and the one drawn last
// took every tap in the overlap, even one right on the other's sparkle: a
// tap goes to the marker whose centre is nearest it instead (as if the
// areas were split halfway between them).
function nearestMarker(tapped: Element, x: number, y: number) {
  let nearest = tapped;
  let distance = Infinity;
  tapped.ownerSVGElement?.querySelectorAll('.page-part-chip').forEach(chip => {
    const rect = chip.getBoundingClientRect();
    const d = Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2));
    const marker = chip.closest('.page-part');
    if (marker && d < distance) {
      distance = d;
      nearest = marker;
    }
  });
  return nearest;
}

// The same for hovering (mouse): the marker nearest the pointer shows as
// hovered (data-hover), not the one whose tap area is on top (CSS :hover
// went to that one, even right over the other's sparkle). Once a frame.
let hovered: Element | undefined;
let hoverFrame = 0;
function hoverNearest(over: Element, x: number, y: number) {
  cancelAnimationFrame(hoverFrame);
  hoverFrame = requestAnimationFrame(() => {
    const nearest = nearestMarker(over, x, y);
    if (nearest === hovered) return;
    hovered?.removeAttribute('data-hover');
    nearest.setAttribute('data-hover', '');
    hovered = nearest;
  });
}
function hoverNone() {
  cancelAnimationFrame(hoverFrame);
  hovered?.removeAttribute('data-hover');
  hovered = undefined;
}

export type PagePart = {
  id: string;
  type: string;
  coordinates: { x: number; y: number; width: number; height: number };
};

export const partKind = (type: string | undefined) =>
  Object.keys(PART_NAMES).find(kind => type?.includes(kind));

// A part of the page the tutor can help with (a question, a concept, an
// example): the same small sparkle for every type, at the part's top corner on
// the side its text starts. The tap area around it is bigger than it looks.
// A tap opens a menu of what to ask about it.
export default function PagePartMarker({ part, rtl, isEnglish }: { part: PagePart; rtl: boolean; isEnglish: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement>({ side: 'bottom', offset: MENU_GAP_PX });
  const markerRef = useRef<SVGGElement>(null);
  const pressedAt = useRef<{ x: number; y: number; touch: boolean } | undefined>(undefined);
  const openedOnPress = useRef(false);

  // Opens the menu below the marker, or above it (its bottom edge meeting
  // the marker's top) when below it would cover the tutor's panel or run off
  // the screen; if both sides would, the one with more room. The menu is
  // placed against the marker itself, not its bigger tap area.
  const openMenu = (open: boolean) => {
    const rect = markerRef.current?.getBoundingClientRect();
    if (open && rect) {
      // The tap area's margin around the marker, in pixels at this zoom.
      const margin = (HIT_R - MARK_R) * (rect.height / (HIT_R * 2));
      const offset = MENU_GAP_PX - margin;
      const height = MENU_PADDING_PX + actions.length * MENU_ITEM_PX;
      // Where it could go across: it starts at the marker on either side.
      const across = { left: rect.left - MENU_WIDTH_PX, right: rect.right + MENU_WIDTH_PX };
      const below = { ...across, top: rect.bottom - margin + MENU_GAP_PX, bottom: rect.bottom - margin + MENU_GAP_PX + height };
      const above = { ...across, top: rect.top + margin - MENU_GAP_PX - height, bottom: rect.top + margin - MENU_GAP_PX };
      const panel = document.querySelector('.panel')?.getBoundingClientRect();
      const clear = (box: Box) =>
        box.top >= 0 && box.bottom <= window.innerHeight && !(panel && overlaps(box, panel));
      // The room each side has before the panel (if it's that way) or the screen's edge.
      const panelTop = panel && panel.top > rect.bottom ? panel.top : window.innerHeight;
      const roomBelow = panelTop - rect.bottom;
      const panelBottom = panel && panel.bottom < rect.top ? panel.bottom : 0;
      const roomAbove = rect.top - panelBottom;
      const side = clear(below) ? 'bottom'
        : clear(above) ? 'top'
        : roomAbove > roomBelow ? 'top' : 'bottom';
      setPlacement({ side, offset });
    }
    setMenuOpen(open);
  };

  const kind = partKind(part.type) ?? 'question';
  const actions = kind === 'question' ? QUESTION_ACTIONS : OTHER_ACTIONS;
  const name = isEnglish ? PART_NAMES[kind].en : PART_NAMES[kind].ar;
  const x = part.coordinates.x + (rtl ? part.coordinates.width : 0);
  const y = part.coordinates.y;

  // Opened by a tap meant for it that landed on a neighbour's tap area.
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    const open = () => openMenu(true);
    marker.addEventListener(OPEN_EVENT, open);
    return () => marker.removeEventListener(OPEN_EVENT, open);
  });

  const marker = (
    <g
      ref={markerRef}
      className='page-part'
      transform={`translate(${x}, ${y})`}
      role='button'
      tabIndex={0}
      aria-label={name}
      // Only a tap opens it (not the press itself, like a menu button
      // usually does), so a press that drags the page doesn't.
      onPointerMove={e => { if (e.pointerType === 'mouse') hoverNearest(e.currentTarget, e.clientX, e.clientY) }}
      // Out of this one: into a neighbour's area (its move sets it), or off
      // them all.
      onPointerLeave={e => { if (e.pointerType === 'mouse') hoverNone() }}
      // With a mouse, on the press, as menus open (no waiting for the
      // release): a mouse press on a marker doesn't drag the page (its
      // default is prevented). A finger or pen waits for the tap.
      onPointerDown={e => {
        e.preventDefault();
        if (e.pointerType === 'mouse') {
          if (e.button !== 0) return;
          openedOnPress.current = true;
          const nearest = nearestMarker(e.currentTarget, e.clientX, e.clientY);
          if (nearest !== e.currentTarget) nearest.dispatchEvent(new Event(OPEN_EVENT));
          else openMenu(true);
          return;
        }
        pressedAt.current = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
      }}
      onClick={e => {
        // Already opened by the press.
        if (openedOnPress.current) {
          openedOnPress.current = false;
          return;
        }
        const from = pressedAt.current;
        pressedAt.current = undefined;
        const slop = from?.touch ? TOUCH_TAP_SLOP_PX : TAP_SLOP_PX;
        if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > slop) return;
        // A tap (not a key, which has no place) nearer another marker: that one.
        const nearest = e.detail > 0 ? nearestMarker(e.currentTarget, e.clientX, e.clientY) : e.currentTarget;
        if (nearest !== e.currentTarget) {
          nearest.dispatchEvent(new Event(OPEN_EVENT));
          return;
        }
        openMenu(true);
      }}
    >
      <title>{name}</title>
      <circle className='page-part-hit' r={HIT_R} />
      <circle className='page-part-chip' r={MARK_R} strokeWidth={1} />
      {/* A four-point sparkle (the AI can help with this). */}
      <path
        className='page-part-sparkle'
        d='M0 -3.8C0.4 -1.2 1.2 -0.4 3.8 0C1.2 0.4 0.4 1.2 0 3.8C-0.4 1.2 -1.2 0.4 -3.8 0C-1.2 -0.4 -0.4 -1.2 0 -3.8Z'
        transform={`scale(${MARK_R / 6})`}
      />
    </g>
  );

  return (
    // Not modal: a modal menu hides the rest of the page from screen readers
    // as it opens (an attribute on every element) and locks scrolling, which
    // on a page full of parts and words made it slow to come up. A tap
    // outside still closes it.
    <DropdownMenu.Root open={menuOpen} onOpenChange={openMenu} dir={isEnglish ? 'ltr' : 'rtl'} modal={false}>
      <DropdownMenu.Trigger asChild>{marker}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side={placement.side}
          align='start'
          sideOffset={placement.offset}
          collisionPadding={12}
          // Don't put focus back on the marker after a choice: it isn't
          // needed for a tap, and it would show the focus state.
          onCloseAutoFocus={e => e.preventDefault()}
          // Above the tutor's panel (z-index 100), should it still be near.
          className='z-[110] min-w-40 rounded-2xl border border-border bg-surface p-1.5 shadow-e2'
        >
          {actions.map(action => (
            <DropdownMenu.Item
              key={action.action}
              // Offline, the user is asked to check their connection instead.
              onSelect={() => { if (requireConnection()) void clarifyPart(part.id, action.action) }}
              // Highlighted at once (no colour transition: it lagged behind the
              // pointer).
              className='flex min-h-10 cursor-pointer items-center rounded-xl px-3 text-[14px] text-text outline-none data-[highlighted]:bg-surface-2'
            >
              {isEnglish ? action.en : action.ar}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
