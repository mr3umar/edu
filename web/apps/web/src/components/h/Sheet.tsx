import { useRef, type CSSProperties, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useDocumentLang } from '../../lib/useDocumentLang';
import { SIDE_ROOM, useCompanionSide } from '../../lib/useCompanionSide';
import { cn } from '../../lib/utils';
import { askDiscard } from '@edu-ai/core/lib/discard';
import { showMessage } from '../ui/message-dialog';
import { useSwipeToClose } from './useSwipeToClose';

// Look H's sheet (design-system.md, Overlays): on a phone it rises from the
// bottom, ending at the top of the companion's panel, its top corners the
// sheet radius (28), a grabber; from 640 wide, a card centred over the page
// above the panel (at most 560 wide, as tall as that room leaves); beside
// the panel's side column, centred on the page's area. The page behind
// dimmed by the scrim; Escape or a tap on the page closes it, a tap in the
// panel doesn't; from the bottom, a swipe down on its top closes it too.
// Its content scrolls past its height.
export function Sheet({ open, onOpenChange, title, description, children, className, lang: ownLang, docked = false, persistent: persistentProp = false, bottom: bottomProp = false, confirmClose = false }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // For screen readers, when the content has no Dialog.Title of its own.
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  // Its own language (a book's screens: core's bookUi), else the document's.
  lang?: 'ar' | 'en';
  // Closed only by its × (drawn at its top trailing corner): no scrim (the
  // page behind stays as it is, usable), no closing by a tap elsewhere or
  // Escape. For what's read alongside the page (the reader's knowledge).
  persistent?: boolean;
  // A sheet from the bottom at every width (as a phone's), not the centred
  // card from 640: as wide as a reading column there (at most 720, centred
  // on the page's area), ending at the top of the companion's panel, at
  // most 40% of the window's height above it.
  bottom?: boolean;
  // The docked sheet (design-system.md, Overlays): both, a standard
  // (persistent) bottom sheet docked to the companion's panel, as wide as
  // it, read alongside the page (the reader's knowledge).
  docked?: boolean;
  // A form with changes (core's `dirty`): closing it — a swipe, the scrim, Escape or its × — asks first (core's
  // lib/discard; the user, 2026-11-30). Untouched, it closes at once.
  confirmClose?: boolean;
}) {
  const persistent = persistentProp || docked;
  const bottom = bottomProp || docked;
  const documentLang = useDocumentLang();
  const lang = ownLang ?? documentLang;
  // The companion a column beside the page (landscape, wide): the sheet is
  // centred on the page's area, not the screen (design-system.md, Overlays:
  // the side column's overlays cover the page area only). The column is at
  // the app's trailing side (the left in Arabic), whatever the sheet's own
  // language.
  const side = useCompanionSide();
  const appRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  const room = side ? SIDE_ROOM : 0;
  const shift = side ? (appRtl ? SIDE_ROOM / 2 : -SIDE_ROOM / 2) : 0;
  // Swiped down to close (core's lib/swipeToClose), where it's a sheet from
  // the bottom (`bottom`, docked, or a narrow screen), from its grab strip at
  // the top; the docked one too (as its ×).
  // (one question at a time: a tap on its own buttons is outside the sheet, and was asking again)
  const asking = useRef(false);
  const close = () => {
    if (!confirmClose) return onOpenChange(false);
    if (asking.current) return;
    asking.current = true;
    void askDiscard(showMessage, lang).then(discard => {
      asking.current = false;
      if (discard) onOpenChange(false);
    });
  };
  const [sheetRef, swipeBind] = useSwipeToClose(
    () => bottom || window.matchMedia('(max-width: 639.98px)').matches,
    close,
    () => confirmClose,
  );
  return (
    // Not modal, so the companion's panel (over the scrim) stays usable while
    // it's open, as the design system has it (Overlays: the panel is always
    // usable): a tap or focus in the panel (or what it opens) doesn't close
    // it; a tap on the page (the scrim) or Escape does.
    <Dialog.Root open={open} onOpenChange={next => (next ? onOpenChange(true) : close())} modal={false}>
      <Dialog.Portal>
        {open && !persistent && <div data-state="open" aria-hidden className="h-sheet-scrim fixed inset-0 z-50 bg-scrim" onClick={close} />}
        <Dialog.Content
          ref={sheetRef}
          onEscapeKeyDown={persistent ? event => event.preventDefault() : undefined}
          onInteractOutside={event => {
            if (persistent) return event.preventDefault();
            const target = event.target as Element | null;
            // In the panel (or what it opens); or gone from the page by now:
            // the panel's own buttons re-mount as it opens from its icon
            // (the icon and search move), so a tap there lands on one no
            // longer in the page.
            const original = (event.detail as { originalEvent?: Event } | undefined)?.originalEvent;
            const path = original?.composedPath?.() ?? [];
            const inPanel = path.some(node => node instanceof Element && node.matches('.panel, [data-radix-popper-content-wrapper], .companion-bubble, .message-dialog'));
            if (inPanel || target?.closest?.('.panel, [data-radix-popper-content-wrapper], .companion-bubble, .message-dialog') || (target && !target.isConnected)) event.preventDefault();
          }}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          lang={lang}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'h-sheet fixed z-50 flex flex-col bg-surface shadow-[var(--shadow-sheet)] outline-none',
            // (Docked, its × is outside it: not clipped.)
            !docked && 'overflow-hidden',
            // Docked: lifted as the panel it's docked to (styles.css).
            docked && 'h-sheet-docked',
            // On a phone, a sheet rising from the bottom of the screen, its
            // content ending at the top of the companion's panel
            // (--panel-room, set by it): the room under it (the panel's, or
            // round its collapsed icon) is the sheet's colour, not a gap;
            // from 640 wide, a card centred in the window's height above the
            // panel, as tall as that leaves.
            'inset-x-0 bottom-0 max-h-[92dvh] pb-[var(--panel-room,0px)] rounded-t-sheet',
            // `bottom`: as wide as the companion's panel and over it
            // (--panel-width, --panel-center, set by it; not yet measured,
            // e.g. collapsed since the page opened: the open panel's own
            // width, --panel-open-width in Panel.css, centred; 2026-11-28,
            // the user: always the panel's width, it was 560 at most), at most 40% of the window's height above
            // it (the page stays in view above it).
            bottom
              ? 'h-sheet-bottom max-h-[calc(40dvh+var(--panel-room,0px))] inset-x-auto left-[var(--panel-center,calc(50%+var(--sheet-shift)))] w-[var(--panel-width,var(--panel-open-width))] -translate-x-1/2'
              : 'sm:inset-x-auto sm:bottom-auto sm:pb-0 sm:left-[calc(50%+var(--sheet-shift))] sm:top-[calc((100dvh-var(--panel-room,0px))/2)] sm:max-h-[min(82dvh,calc(100dvh-var(--panel-room,0px)-32px))] sm:w-[min(560px,calc(100vw-64px-var(--sheet-room)))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-sheet',
            className,
          )}
          style={{ '--sheet-shift': `${shift}px`, '--sheet-room': `${room}px` } as CSSProperties}
        >
          {title !== undefined && <Dialog.Title className="sr-only">{title}</Dialog.Title>}
          {description ? <Dialog.Description className="sr-only">{description}</Dialog.Description> : null}
          <div aria-hidden className={cn('mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border-strong', !bottom && 'sm:hidden')} />
          {/* Its grab strip over the top (the grabber's row): dragged down, it closes. */}
          <div aria-hidden {...swipeBind} className={cn('absolute inset-x-0 top-0 z-[5] h-6 cursor-grab touch-none active:cursor-grabbing', !bottom && 'sm:hidden')} />
          {/* (Docked, its × is its content's, in its header's row: the user's
              call, 2026-11-14; it floated above its corner.) */}
          {persistent && !docked && (
            <Dialog.Close
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="absolute end-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97 sm:top-3.5"
            >
              <X className="size-5" strokeWidth={2} />
            </Dialog.Close>
          )}
          <div className="h-sheet-body min-h-0 flex-1 overflow-y-auto pe-1">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
