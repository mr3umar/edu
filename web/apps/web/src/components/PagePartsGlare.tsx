import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { partMenu } from '@edu-ai/core/lib/partActions';
import { GLARE_ON_PAGE_MS, GLARE_STILL_MS, glareSchedule, holdUntilAnswered, onGlareRequest, requestGlare, takeGlareRequest } from '@edu-ai/core/lib/partsGlare';
import type { PagePart } from './PagePartMarker';
import PartMenuContent from './PartMenuContent';
import { LIFT_DROP_MS, LIFT_SCALE, partCard, type PartLift } from '../lib/partLift';
import { placeMenu } from '../lib/partMenuPlace';

// A press that moves further than this (px) is dragging the page, not a tap.
const TAP_SLOP_PX = 6;
const TOUCH_TAP_SLOP_PX = 12;
// Between the lifted part and its menu (px).
const MENU_GAP_PX = 8;
// A part taller than this share of the screen has its menu at the tap,
// not by its top or bottom edge (which could be off the screen).
const TALL_PART = 0.6;

// Calls `then` once the reader's pages haven't scrolled for `ms`; returns
// the cancel.
function whenStill(from: Element | null, then: () => void, ms = GLARE_STILL_MS) {
  const container = from?.closest('.reader-container');
  let timer: ReturnType<typeof setTimeout>;
  const done = () => {
    container?.removeEventListener('scroll', restart);
    then();
  };
  const restart = () => {
    clearTimeout(timer);
    timer = setTimeout(done, ms);
  };
  container?.addEventListener('scroll', restart, { passive: true });
  restart();
  return () => {
    clearTimeout(timer);
    container?.removeEventListener('scroll', restart);
  };
}

// Where the menu is anchored, in page units: across, the lifted part's
// width (the menu lines up with its starting edge); down, the part, or the
// tap's line on a tall part.
type Anchor = { x: number; y: number; width: number; height: number };

// The "glare" look of the page's parts (on trial, lib/pagePartsLook): no
// markers. (The glare is drawn by PageGlareLayer, in HTML; this runs it.) A light sweeps across every part at once (each its own sweep),
// every time the page becomes the current one and every time a touch
// on the page lets go (when and in what order: core's partsGlare). A tap on a
// part opens its menu by it, lining up with its starting edge, the part
// lifting off the page (PagePartLift, drawn in its own layer under the
// laser); picked, the part stays raised while the companion answers.
// Drawn in the page's parts SVG, in the page's units.
export default function PagePartsGlare({ parts, size, isEnglish, settled, lift, setLift, glare, setGlare }: {
  // The parts, tapped and glaring: every one with a box, of any type,
  // biggest first (core's tappableParts).
  parts: PagePart[];
  size: { w: number; h: number };
  isEnglish: boolean;
  // The page is the current one and showing: its glares may run.
  settled: boolean;
  lift: PartLift | undefined;
  setLift: React.Dispatch<React.SetStateAction<PartLift | undefined>>;
  // The glare running (a count, each run its own; 0: none), drawn by
  // PageGlareLayer.
  glare: number;
  setGlare: React.Dispatch<React.SetStateAction<number>>;
}) {
  const layerRef = useRef<SVGGElement>(null);
  const glaring = useRef(false);
  const [open, setOpen] = useState<{ part: PagePart; anchor: Anchor }>();
  const [placement, setPlacement] = useState({ side: 'bottom' as 'top' | 'bottom', offset: MENU_GAP_PX });
  const anchorRef = useRef<SVGRectElement>(null);
  // A press on a part (to tell a tap from a drag).
  const pressedAt = useRef<{ x: number; y: number; touch: boolean }>(undefined);
  // A menu was open as the page was pressed (that touch closes it, no glare).
  const menuOpenAtPress = useRef(false);
  const openedOnPress = useRef(false);
  // Letting a held part down when its answer ends (cancelled by a new lift).
  const releaseHold = useRef<() => void>(undefined);
  const lang = isEnglish ? 'en' : 'ar';

  const schedule = useMemo(() => glareSchedule(parts), [parts]);

  // One glare at a time, each to its end (a new one while it sweeps is ignored).
  const hasParts = schedule.steps.length > 0;
  const runGlare = useCallback(() => {
    if (glaring.current || !hasParts) return;
    glaring.current = true;
    setGlare(n => n + 1);
  }, [hasParts, setGlare]);
  useEffect(() => {
    if (!glare) return;
    const timer = setTimeout(() => {
      glaring.current = false;
      setGlare(0);
    }, schedule.totalMs);
    return () => clearTimeout(timer);
  }, [glare, schedule.totalMs, setGlare]);

  // Every time this page becomes the current one and stays so a moment, the
  // pages still (GLARE_ON_PAGE_MS: paging on through it doesn't glare it),
  // taking any glare a touch let go asked for (the swipe that brought it).
  const settledRef = useRef(settled);
  useEffect(() => {
    settledRef.current = settled;
  }, [settled]);
  useEffect(() => {
    if (!settled || !hasParts) return;
    return whenStill(layerRef.current, () => {
      takeGlareRequest();
      runGlare();
    }, GLARE_ON_PAGE_MS);
  }, [settled, hasParts, runGlare]);

  // A glare asked for while this page is already the current one (a tap,
  // or a scroll that stayed on it): once the pages are still, if it still is.
  useEffect(() => {
    if (!hasParts) return;
    let cancel: (() => void) | undefined;
    const off = onGlareRequest(() => {
      if (!settledRef.current) return;
      cancel?.();
      cancel = whenStill(layerRef.current, () => {
        if (settledRef.current && takeGlareRequest()) runGlare();
      });
    });
    return () => {
      off();
      cancel?.();
    };
  }, [hasParts, runGlare]);

  // Every touch on the page that lets go (a tap, or after scrolling or
  // dragging it), off the parts and not the one closing an open menu: a
  // glare again, on the page that's current once the pages are still. A finger's release is its touchend
  // (a scroll cancels its pointer events before it lets go); a mouse's or
  // pen's, its pointerup.
  useEffect(() => {
    const shell = layerRef.current?.closest('.page-shell') as HTMLElement | null;
    if (!shell) return;
    const down = () => {
      menuOpenAtPress.current = !!open;
    };
    const released = (e: Event) => {
      if ((e.target as Element).closest('.page-part-area') || menuOpenAtPress.current) return;
      requestGlare();
    };
    const touchUp = (e: TouchEvent) => { if (e.touches.length === 0) released(e) };
    const pointerUp = (e: PointerEvent) => { if (e.pointerType !== 'touch') released(e) };
    shell.addEventListener('pointerdown', down);
    shell.addEventListener('touchend', touchUp);
    shell.addEventListener('pointerup', pointerUp);
    return () => {
      shell.removeEventListener('pointerdown', down);
      shell.removeEventListener('touchend', touchUp);
      shell.removeEventListener('pointerup', pointerUp);
    };
  });

  // Stops following an answer when the page goes away.
  useEffect(() => () => releaseHold.current?.(), []);

  // Opens a part's menu (tapped at clientY, on screen).
  const openPart = (part: PagePart, clientY: number, target: SVGGraphicsElement) => {
    const ctm = target.ownerSVGElement?.getScreenCTM();
    if (!ctm) return;
    releaseHold.current?.();
    releaseHold.current = undefined;
    // A glare still sweeping ends: it made the lift slow to come.
    glaring.current = false;
    setGlare(0);
    // The card as lifted (a little bigger, round its centre).
    const card = partCard(part, size);
    const width = card.width * LIFT_SCALE;
    const height = card.height * LIFT_SCALE;
    const x = card.x - (width - card.width) / 2;
    const y = card.y - (height - card.height) / 2;
    const tapY = new DOMPoint(0, clientY).matrixTransform(ctm.inverse()).y;
    const tall = height * ctm.d > window.innerHeight * TALL_PART;
    setOpen({ part, anchor: tall ? { x, y: tapY, width, height: 1 } : { x, y, width, height } });
    setLift({ part, phase: 'menu' });
    // A light tick where the device has one (Android; the phone app uses
    // its own haptics).
    navigator.vibrate?.(8);
  };

  // The anchor is drawn: place the menu against it.
  useEffect(() => {
    if (!open) return;
    const rect = anchorRef.current?.getBoundingClientRect();
    if (rect) {
      const p = placeMenu(rect, 0, partMenu(open.part.type, lang).actions.length);
      setPlacement({ side: p.side, offset: p.offset - 4 + MENU_GAP_PX });
    }
  }, [open, lang]);

  // Closed without a pick: the part is let down. (A pick has already made
  // it held, which stays.)
  const close = () => {
    setOpen(undefined);
    setLift(l => (l?.phase === 'menu' ? { part: l.part, phase: 'leaving', was: 'menu' } : l));
  };
  const picked = () => {
    if (!open) return;
    const part = open.part;
    setLift({ part, phase: 'held' });
    releaseHold.current = holdUntilAnswered(() => {
      releaseHold.current = undefined;
      setLift(l => (l?.phase === 'held' && l.part.id === part.id ? { part, phase: 'leaving', was: 'held' } : l));
    });
  };
  useEffect(() => {
    if (lift?.phase !== 'leaving') return;
    const timer = setTimeout(() => setLift(l => (l?.phase === 'leaving' ? undefined : l)), LIFT_DROP_MS);
    return () => clearTimeout(timer);
  }, [lift, setLift]);

  const openMenu = open && partMenu(open.part.type, lang);

  return (
    <g ref={layerRef} className='page-parts-glare'>
      {/* Each part's tap area: its box, invisible (no hover tint). The
          smaller ones last, on top. */}
      {parts.map(part => {
        return (
          <rect
            key={part.id}
            className='page-part-area'
            {...partCard(part, size)}
            role='button'
            tabIndex={0}
            aria-label={partMenu(part.type, lang).name}
            aria-haspopup='menu'
            aria-expanded={open?.part.id === part.id}
            onPointerDown={e => {
              e.preventDefault();
              // A mouse opens it on the press, as menus do (it doesn't drag
              // the page); a finger or pen waits for the tap.
              if (e.pointerType === 'mouse') {
                if (e.button !== 0) return;
                openedOnPress.current = true;
                openPart(part, e.clientY, e.currentTarget);
                return;
              }
              pressedAt.current = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
            }}
            onClick={e => {
              if (openedOnPress.current) {
                openedOnPress.current = false;
                return;
              }
              const from = pressedAt.current;
              pressedAt.current = undefined;
              if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > (from.touch ? TOUCH_TAP_SLOP_PX : TAP_SLOP_PX)) return;
              openPart(part, e.clientY, e.currentTarget);
            }}
            onKeyDown={e => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              openPart(part, e.currentTarget.getBoundingClientRect().bottom, e.currentTarget);
            }}
          />
        );
      })}

      <DropdownMenu.Root open={!!open} onOpenChange={next => { if (!next) close() }} dir={isEnglish ? 'ltr' : 'rtl'} modal={false}>
        <DropdownMenu.Trigger asChild>
          <rect ref={anchorRef} className='page-part-anchor' {...(open?.anchor ?? { x: 0, y: 0, width: 1, height: 1 })} tabIndex={-1} aria-hidden='true' />
        </DropdownMenu.Trigger>
        {open && openMenu && (
          <PartMenuContent
            // Placed afresh for each part (moving the anchor alone didn't move it).
            key={open.part.id}
            partId={open.part.id}
            placement={placement}
            actions={openMenu.actions}
            isEnglish={isEnglish}
            // A press on another part moves the menu to it (it isn't closed
            // first, which raced the mouse's open-on-press).
            onPointerDownOutside={e => { if ((e.target as Element | null)?.closest?.('.page-part-area')) e.preventDefault() }}
            onPicked={picked}
          />
        )}
      </DropdownMenu.Root>
    </g>
  );
}
