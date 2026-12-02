import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useDocumentLang } from '../../lib/useDocumentLang';
import { cn } from '../../lib/utils';
import { useSwipeToClose } from './useSwipeToClose';

// The web's `small-sheet` (docs/overlays.md): a short choice or a little detail, out of the companion's reach. On a
// phone it rises from the bottom over everything, the companion's panel too (28 top corners, the grabber, swiped down
// to close); from 640 wide, a card centred over the page (at most 560 wide, 28 corners). The page behind dimmed by
// the scrim; a tap on it, or Escape, closes it. Its content scrolls past its height. First used for a plan stop's
// details (the new plan page, 2026-11-28); the phone's counterpart is ui/bottom-sheet.
export function SmallSheet({ open, onOpenChange, title, children, className, lang: ownLang }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // For screen readers, when the content has no Dialog.Title of its own.
  title?: string;
  children: ReactNode;
  className?: string;
  lang?: 'ar' | 'en';
}) {
  const documentLang = useDocumentLang();
  const lang = ownLang ?? documentLang;
  const [sheetRef, swipeBind] = useSwipeToClose(
    () => window.matchMedia('(max-width: 639.98px)').matches,
    () => onOpenChange(false),
  );
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Above the companion's panel (z-index 100) and its menus: out of its reach. */}
        <Dialog.Overlay className="h-sheet-scrim fixed inset-0 z-[300] bg-scrim" />
        <Dialog.Content
          ref={sheetRef}
          aria-describedby={undefined}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          lang={lang}
          className={cn(
            'h-sheet fixed z-[300] flex flex-col bg-surface outline-none',
            'inset-x-0 bottom-0 max-h-[92dvh] rounded-t-sheet pb-[env(safe-area-inset-bottom,0px)]',
            'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[82dvh] sm:w-[min(560px,calc(100vw-64px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-sheet sm:pb-0 sm:shadow-[var(--shadow-floating)]',
            className,
          )}
        >
          {title !== undefined && <Dialog.Title className="sr-only">{title}</Dialog.Title>}
          <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-surface-3 sm:hidden" />
          {/* Its grab strip over the top: dragged down, it closes. */}
          <div aria-hidden {...swipeBind} className="absolute inset-x-0 top-0 z-[5] h-6 cursor-grab touch-none active:cursor-grabbing sm:hidden" />
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
