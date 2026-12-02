import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useBookDetails } from '@edu-ai/core/api/bookDetails';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import type { AppLang } from '@edu-ai/core/lang';
import { BookSections } from './h/book/BookParts';
import { Notice } from './h/Notice';
import { Sheet } from './h/Sheet';
import { cn } from '../lib/utils';

// The reader's contents in the shared sheet (trial 'contents',
// lib/readerContents): the book page's contents card, its sections only
// (folding, their pages, learned of all and the gem; no topics: the user's
// call, 2026-11-13). A section's pages turn the reader there and close it.
// Loaded as it opens (core's useBookDetails, the book page's).
export function ReaderContents({ open, onOpenChange, bookUid, lang, onOpenPage }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookUid: string;
  lang: AppLang;
  // A section's first page (its position), in the reader.
  onOpenPage: (pageIndex: number) => void;
}) {
  const t = BOOK_WORDS[lang];
  // The shared sheet (design-system.md, Overlays): from the bottom on a
  // phone, a card centred over the page from 640 wide.
  return (
    <Sheet open={open} onOpenChange={onOpenChange} lang={lang}>
      <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-3.5 sm:px-5 sm:pt-4">
        <Dialog.Title className="font-title text-lg font-semibold text-text">{t.sections}</Dialog.Title>
        <Dialog.Close aria-label={t.close} className="flex size-9 items-center justify-center rounded-full bg-surface-2 text-text-muted transition-transform duration-100 hover:text-text active:scale-97">
          <X className="size-[18px]" strokeWidth={2} />
        </Dialog.Close>
      </div>
      {/* A link followed from it (a topic) closes it too. */}
      <div onClickCapture={event => { if ((event.target as Element).closest('a[href]')) onOpenChange(false); }}>
        {open && <Contents bookUid={bookUid} lang={lang} onOpenPage={pageIndex => { onOpenPage(pageIndex); onOpenChange(false); }} />}
      </div>
    </Sheet>
  );
}

function Contents({ bookUid, lang, onOpenPage }: { bookUid: string; lang: AppLang; onOpenPage: (pageIndex: number) => void }) {
  const t = BOOK_WORDS[lang];
  const details = useBookDetails(bookUid);
  const phase = useLoadingPlaceholder(details.loading && !details.data);
  if (details.data) {
    return (
      <div className="animate-[h-fade-in_220ms_var(--ease-enter)] px-1 pb-1">
        <BookSections details={details.data} lang={lang} onOpenPage={onOpenPage} bare />
      </div>
    );
  }
  if (phase !== 'hidden') {
    return (
      <div aria-busy="true" className={cn('flex flex-col gap-2.5 p-4 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
        {[0, 1, 2].map(i => <div key={i} className="h-16 rounded-2xl bg-surface-2" />)}
      </div>
    );
  }
  return details.error ? <div className="p-4"><Notice text={errorMessage(details.error, lang)} action={{ label: t.retry, onClick: details.reload }} /></div> : null;
}
