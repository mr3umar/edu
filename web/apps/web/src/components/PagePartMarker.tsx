import { useEffect, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { partKind, partMenu } from '@edu-ai/core/lib/partActions';
import { MENU_GAP_PX, placeMenu, type Placement } from '../lib/partMenuPlace';
import PartMenuContent from './PartMenuContent';

// What each part's menu offers, and its name: core's (shared with the mobile app).


// The marker's radius and its tap area's, in the page's units (it's drawn in
// the page's SVG, so it moves and zooms with the page). The tap area is also
// at least finger-sized on screen (see .page-part-hit).
const MARK_R = 8;
const HIT_R = 16;
// A press that moves further than this (px) is dragging the page, not a tap;
// a finger wobbles more than a mouse.
const TAP_SLOP_PX = 6;
const TOUCH_TAP_SLOP_PX = 12;
// Asks a marker to open its menu (see nearestMarker).
const OPEN_EVENT = 'page-part-open';

// Markers close together have overlapping tap areas, and the one drawn last
// took every tap in the overlap, even one right on the other's sparkle: a
// tap goes to the marker whose centre is nearest it instead (as if the
// areas were split halfway between them).
function nearestMarker(tapped: Element, x: number, y: number) {
  let nearest = tapped;
  let distance = Infinity;
  (tapped as SVGElement).ownerSVGElement?.querySelectorAll('.page-part-chip').forEach((chip: Element) => {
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

export { partKind };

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
      setPlacement(placeMenu(rect, margin, actions.length));
    }
    setMenuOpen(open);
  };

  const { actions, name } = partMenu(part.type, isEnglish ? 'en' : 'ar');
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
      <PartMenuContent partId={part.id} placement={placement} actions={actions} isEnglish={isEnglish} />
    </DropdownMenu.Root>
  );
}
