import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, Trash2 } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { Button } from '../Button';

// The book dialogs shared by the library and the book page (moved from home's
// Library, 2026-11-06).

// A small dialog's frame (H: the surface, 24 corners, the floating shadow,
// over the scrim; the sheet's motion).
// `lang`: its own language and direction (a book's screens: core's bookUi), else the document's.
export function SmallDialog({ open, onOpenChange, blocking = false, lang, children }: { open: boolean; onOpenChange: (open: boolean) => void; blocking?: boolean; lang?: AppLang; children: React.ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="h-sheet-scrim fixed inset-0 z-50 bg-scrim" />
        <Dialog.Content
          {...(lang && { dir: lang === 'ar' ? 'rtl' : 'ltr', lang })}
          onEscapeKeyDown={event => blocking && event.preventDefault()}
          onPointerDownOutside={event => blocking && event.preventDefault()}
          className="h-dialog fixed left-1/2 top-1/2 z-50 w-[min(380px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-[0_16px_40px_-12px_rgba(18,20,28,0.35)] outline-none"
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Remove, asked first: the book moves to the archive (core's useBookRemoval).
export function RemoveDialog({ book, lang, removing, error, onCancel, onConfirm }: {
  book?: { title?: string };
  lang: AppLang;
  removing: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const lib = LIBRARY_WORDS[lang];
  return (
    <SmallDialog open={!!book} onOpenChange={open => !open && onCancel()} blocking={removing} lang={lang}>
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger-tint text-danger-ink"><Trash2 className="size-6" strokeWidth={2} /></span>
        <div>
          <Dialog.Title className="text-base font-semibold text-text">{lib.removeTitle}</Dialog.Title>
          <Dialog.Description className="mt-1 text-[13.5px] leading-[21px] text-text-muted">{lib.removeDescription(book?.title ?? '')}</Dialog.Description>
        </div>
        {error && (
          <p role="alert" className="flex w-full items-start gap-2 rounded-lg bg-danger-tint px-3 py-2.5 text-start text-xs text-danger-ink">
            <AlertCircle className="mt-px size-4 shrink-0" strokeWidth={2} />
            <span>{lib.removeError}: {error}</span>
          </p>
        )}
        <div className="mt-1 flex w-full gap-2">
          <Button variant="secondary" className="flex-1" onClick={onCancel} disabled={removing}>{lib.cancel}</Button>
          <Button variant="danger" className="flex-1" onClick={onConfirm} loading={removing}>{removing ? lib.removing : lib.removeConfirm}</Button>
        </div>
      </div>
    </SmallDialog>
  );
}

