import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, BookOpen, CheckCircle2, Plus, Upload } from 'lucide-react';
import type { LibraryBook } from '@edu-ai/core/api/learning';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useBookUpload } from '@edu-ai/core/hooks/useLibraryActions';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_STATUS_LABELS, bookProcessingInfo } from '@edu-ai/core/lib/bookStatus';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { LIBRARY_WORDS } from '@edu-ai/core/lib/libraryWords';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { SmallDialog } from '../book/BookDialogs';
import { useLoadedImage } from '../../../lib/useLoadedImage';
import { GemIcon } from '../GemIcon';
import { nightColor } from '@edu-ai/core/lib/sailorNight';
import { contentDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import { useScheme } from '../useScheme';
import tokens from '@edu-ai/tokens/tokens.json';
import { useAppStyle } from '../../../lib/appStyle';
import { SailorIcon } from '../../sailor/SailorIcon';
import { cn } from '../../../lib/utils';
import { Spinner } from '../Button';
import { Loaded, Skeleton } from '../Loaded';
import { Notice } from '../Notice';
import { ProgressBar } from '../ProgressBar';
import { SectionHeader } from '../SectionHeader';

// مكتبتي on home (the web's, in H): Add book (straight to choosing a PDF),
// the books as a grid (2 to 4 across) of cards, each opening the reader,
// with its options
// (now on its page); a book being processed shows its status and bar,
// the list loading again meanwhile (core's). Uploading shows its own dialog
// (blocking while it uploads). Adding and removing: core's.
export function HomeLibrary({ lang, books, loading, error, reload, learnedByBook }: {
  lang: AppLang;
  books: LibraryBook[] | undefined;
  loading: boolean;
  error: unknown;
  reload: () => void;
  learnedByBook: Map<string, number>;
}) {
  const t = useHomeWords(lang);
  const sailor = useAppStyle() === 'sailor';
  const lib = LIBRARY_WORDS[lang];
  const upload = useBookUpload({ lang, onChanged: reload });
  const input = useRef<HTMLInputElement>(null);

  return (
    <section aria-label={t.library} className="flex flex-col gap-2.5 sm:gap-3.5">
      <SectionHeader
        title={t.library}
        action={
          <button
            type="button"
            disabled={upload.state === 'uploading'}
            onClick={() => input.current?.click()}
            className="section-action inline-flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-medium text-text transition-transform duration-100 hover:bg-surface-2 active:scale-97 disabled:opacity-45"
          >
            <Plus className="size-4" strokeWidth={2.25} />
            {lib.addBook}
          </button>
        }
      />
      <input
        ref={input}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) upload.upload(file);
        }}
      />
      <Loaded
        loading={loading}
        placeholder={
          sailor ? (
            // The kids' theme: its upright covers, in its grid (three across, four wider).
            <div className="grid grid-cols-3 gap-x-3.5 gap-y-5 pt-3 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-6">
              {[0, 1, 2, 3].map(i => <Skeleton key={i} className={cn('aspect-[3/4] rounded-[16px]', i === 3 && 'max-sm:hidden')} />)}
            </div>
          ) : (
          // (the books' own grid and gaps, so nothing shifts as they arrive)
          <div className="grid grid-cols-3 gap-x-3.5 gap-y-5 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-5">
            {[0, 1, 2, 3].map(i => <Skeleton key={i} className={cn('aspect-[3/4] rounded-3xl', i >= 2 && 'max-sm:hidden')} />)}
          </div>
          )
        }
      >
        {books ? (
          books.length > 0 ? (
            // The kids' theme: a grid as the standard look's (the user, 2026-11-30, over one row to swipe on a phone), three
            // across, four wider; room above for the stickers.
            <div className={sailor ? 'grid grid-cols-3 gap-x-3.5 gap-y-5 pt-3 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-6' : 'grid grid-cols-3 gap-x-3.5 gap-y-5 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-5'}>
              {books.map((book, index) => (
                <BookCard
                  key={book.uid}
                  index={index}
                  book={book}
                  lang={lang}
                  learned={learnedByBook.get(book.uid)}
                />
              ))}
            </div>
          ) : (
            <Notice text={t.libraryEmpty} icon={sailor ? <SailorIcon name="library" size={64} className="shrink-0" /> : undefined} />
          )
        ) : (
          !!error && <Notice text={errorMessage(error, lang)} action={{ label: t.retry, onClick: reload }} />
        )}
      </Loaded>

      <UploadDialog state={upload.state} fileName={upload.fileName} progress={upload.progress} error={upload.error} lang={lang} onClose={upload.dismiss} />
    </section>
  );
}

// A book (the phone's BookCard, a grid's): its cover (the page's top,
// cropped, fading in once loaded, on the accent's tint), title, its pages and
// what's learned; while processed, its status and bar. Tapping it opens the
// book's page (/books/:uid, its options there); the round button on the
// cover's trailing side opens the reader (not while it's processed).
// The kids' theme «البحّار» (docs/kids-theme.md): the same card in its
// look: the cover upright, framed in the surface colour and a little tilted,
// on a colour of the world when there's no picture (its title on it); what's
// learned as a sticker on its corner; the open button on its foot.
// The covers' colours, in turn (the tokens' sailor.covers).
const SAILOR_COVERS = tokens.sailor.covers.fill;
const SAILOR_TILTS = [-3, 2, -2, 3];
// The picture's foot, a gentle wave (two crests across).
const SAILOR_WAVE_EDGE = 'polygon(0 0, 100% 0, 100% 90.0%, 97.5% 91.5%, 95% 92.9%, 92.5% 94.0%, 90% 94.8%, 87.5% 95.0%, 85% 94.8%, 82.5% 94.0%, 80% 92.9%, 77.5% 91.5%, 75% 90.0%, 72.5% 88.5%, 70% 87.1%, 67.5% 86.0%, 65% 85.2%, 62.5% 85.0%, 60% 85.2%, 57.5% 86.0%, 55% 87.1%, 52.5% 88.5%, 50% 90.0%, 47.5% 91.5%, 45% 92.9%, 42.5% 94.0%, 40% 94.8%, 37.5% 95.0%, 35% 94.8%, 32.5% 94.0%, 30% 92.9%, 27.5% 91.5%, 25% 90.0%, 22.5% 88.5%, 20% 87.1%, 17.5% 86.0%, 15% 85.2%, 12.5% 85.0%, 10% 85.2%, 7.5% 86.0%, 5% 87.1%, 2.5% 88.5%, 0% 90.0%)';
function seedOf(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// A Sailor cover (the library's card, the book's page): a sticker, tilted by
// the book, white-edged; the book's picture edge to edge on its top, its foot
// a gentle wave over the cover's colour (the user's choice, 2026-11-16), the
// title on the colour; without a picture the title on the colour alone.
// `index`: the book's place in the library (the colours go in turn by it);
// by night the colour deeper, the title white (the night boards).
// `bare`: no title on it (a thumbnail beside the title, the wizard's book rows).
export function SailorCover({ uid, title, url, index, small = false, bare = false, className }: { uid: string; title: string; url?: string; index: number; small?: boolean; bare?: boolean; className?: string }) {
  const dark = useScheme() === 'dark';
  const color = SAILOR_COVERS[index % SAILOR_COVERS.length];
  const cover = dark ? nightColor(color, 0.52, false) : color;
  return (
    <span
      className={cn('relative flex aspect-[3/4] items-end overflow-hidden rounded-[16px] border-[3px] border-surface p-2.5 shadow-[var(--sailor-shadow-sticker)]', !url && !small && !bare && 'pb-7', className)}
      style={{ background: cover, transform: `rotate(${SAILOR_TILTS[seedOf(uid) % 4]}deg)` }}
    >
      {/* The picture down to its wave: 20 points lower than the 54% it was (the user, 2026-11-30); the open button a little lower, at 62% (2026-11-30). */}
      {url && (
        <span className="absolute inset-x-0 top-0 h-[74%] overflow-hidden" style={{ clipPath: SAILOR_WAVE_EDGE }}>
          <Cover url={url} className="absolute inset-0 aspect-auto bg-transparent" />
        </span>
      )}
      {!bare && <span dir={textDirection(title)} className={cn('w-full font-semibold leading-tight', dark ? 'text-white' : 'text-text', url ? 'line-clamp-2 text-[13px] leading-4' : 'line-clamp-3 text-[17px]')}>{title}</span>}
    </span>
  );
}

// `index`: its place in the library, so neighbours differ in colour (until
// the backend sends each subject's island, docs/waiting.md).
function SailorBookCard({ book, lang, learned, index = 0 }: { book: LibraryBook; lang: AppLang; learned?: number; index?: number }) {
  const t = useHomeWords(lang);
  const { status, processing, percent } = bookProcessingInfo(book);
  return (
    <div className="group relative min-w-0">
      <Link to={`/books/${encodeURIComponent(book.uid)}`} className="flex h-full flex-col gap-2.5 transition-transform duration-100 active:scale-97">
        <SailorCover uid={book.uid} title={book.title ?? ''} url={book.thumbnailUrl} index={index} />
        {/* (no page count in Sailor, both: the user, 2026-11-30; room under the cover only for a processing book's status,
            or for the open button hanging below a cover with no picture — none otherwise, the next section not pushed down) */}
        {(processing || !book.thumbnailUrl) && (
        <span className="flex flex-col gap-1 px-1">
          {processing ? (
            <>
              <span className="flex items-center gap-1.5 text-[13px] text-text-muted">
                <Spinner className="size-3 border-[1.5px]" />
                <span className="truncate">{BOOK_STATUS_LABELS[lang][status!]}</span>
              </span>
              <ProgressBar percent={percent} fill="bg-accent-fill" label={BOOK_STATUS_LABELS[lang][status!]} />
            </>
          ) : (
            <span className="h-4" />
          )}
        </span>
        )}
      </Link>
      {!!learned && (
        <span className="pointer-events-none absolute -end-2 -top-2.5 inline-flex h-7.5 items-center gap-1 rounded-full sailor-gem-chip border-[3px] border-surface px-2.5 text-[13px] font-semibold tabular-nums shadow-[var(--sailor-shadow-sticker)]">
          <GemIcon size={14} />
          <span aria-hidden="true">{learned}</span>
          <span className="sr-only">{t.learned(learned)}</span>
        </span>
      )}
      {!processing && (
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[3/4]">
          <Link
            to={`/book/${encodeURIComponent(book.uid)}`}
            aria-label={`${BOOK_WORDS[lang].openBook}: ${book.title ?? ''}`}
            className={cn('pointer-events-auto absolute flex size-11 items-center', book.thumbnailUrl ? 'end-2 top-[62%] -translate-y-1/2' : 'bottom-0 -end-1.5 translate-y-1/2', ' justify-center transition-transform duration-100 active:scale-95')}
          >
            {/* A 36 circle in its 44 tap area (smaller over the picture; the user's screenshot). */}
            <span className="flex size-9 items-center justify-center rounded-full bg-white text-[var(--sailor-ink)] shadow-[var(--sailor-shadow-sticker)]">
              <BookOpen className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

function BookCard(props: { book: LibraryBook; lang: AppLang; learned?: number; index?: number }) {
  return useAppStyle() === 'sailor' ? <SailorBookCard {...props} /> : <StandardBookCard {...props} />;
}

function StandardBookCard({ book, lang, learned }: { book: LibraryBook; lang: AppLang; learned?: number }) {
  const t = useHomeWords(lang);
  const { status, processing, percent } = bookProcessingInfo(book);
  return (
    <div className="group relative">
      <Link
        to={`/books/${encodeURIComponent(book.uid)}`}
        className="flex h-full flex-col overflow-hidden rounded-3xl bg-surface transition-transform duration-100 active:scale-97"
      >
        <Cover url={book.thumbnailUrl} />
        <span className="flex min-h-23 flex-1 flex-col gap-2 p-3 sm:p-3.5">
          {/* The whole width (not beside the Open button, which only dips a
              quarter below the cover: within the card's padding). */}
          <span dir={contentDirection(book.title, book)} className="line-clamp-2 text-start text-[15px] font-semibold leading-[1.35] text-text sm:text-[16px]">{book.title}</span>
          <span className="mt-auto flex flex-col gap-1.5">
            {processing ? (
              <>
                <span className="flex items-center gap-1.5 text-[11px] text-text-muted">
                  <Spinner className="size-3 border-[1.5px]" />
                  <span className="truncate">{BOOK_STATUS_LABELS[lang][status!]}</span>
                </span>
                <ProgressBar percent={percent} fill="bg-accent-fill" label={BOOK_STATUS_LABELS[lang][status!]} />
              </>
            ) : (
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {!!book.pages?.length && <span className="text-[11px] text-text-faint">{t.pages(book.pages.length)}</span>}
                {/* What's learned: the knowledge icon and the count (the words for screen readers). */}
                {!!learned && (
                  <span className="flex items-center gap-1">
                    <GemIcon size={14} />
                    <span aria-hidden="true" className="text-[12px] font-semibold tabular-nums text-text">{learned}</span>
                    <span className="sr-only">{t.learned(learned)}</span>
                  </span>
                )}
              </span>
            )}
          </span>
        </span>
      </Link>
      {!processing && (
        // Over the cover (its size), the button on its bottom edge at the
        // trailing side, a quarter of it below the edge; a sibling of the
        // card's link, not inside it. White with the book in the accent (the user, 2026-11-25: the ink one was heavy).
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[100/70]">
          <Link
            to={`/book/${encodeURIComponent(book.uid)}`}
            aria-label={`${BOOK_WORDS[lang].openBook}: ${book.title ?? ''}`}
            className="pointer-events-auto absolute bottom-0 end-3 flex size-11 sm:end-3.5 translate-y-1/4 items-center justify-center rounded-full bg-surface text-accent shadow-[0_0_0_1px_var(--color-card-ring),0_6px_14px_-8px_rgba(18,20,28,0.4)] transition-transform duration-100 active:scale-95"
          >
            <BookOpen className="size-5" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

export function Cover({ url, className }: { url?: string; className?: string }) {
  // The url that failed (another one tries again).
  const [failedUrl, setFailedUrl] = useState<string>();
  const failed = !!url && failedUrl === url;
  const loaded = useLoadedImage(url);
  const showing = !!url && !failed;
  // H in light: a faint grey wash down the picture (the user, 2026-11-25),
  // nothing at the head and deepest at the foot, where a pale cover would
  // otherwise melt into the card's white; multiplied, so it greys the whites
  // and leaves the darks be. Not in dark (the card is already darker than any
  // cover), not in Sailor (its sticker).
  const sailor = useAppStyle() === 'sailor';
  const dark = useScheme() === 'dark';
  const wash = !sailor && !dark;
  return (
    <span className={cn('relative flex aspect-[100/70] items-center justify-center overflow-hidden bg-accent-tint', className)}>
      {showing ? (
        loaded && <img src={loaded} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} className="size-full object-cover object-top animate-[h-fade-in_220ms_var(--ease-enter)]" />
      ) : (
        <BookOpen className="size-8 text-accent" strokeWidth={1.75} aria-hidden />
      )}
      {showing && wash && !!loaded && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_30%,var(--color-surface-3))] opacity-70 mix-blend-multiply" />}
    </span>
  );
}

function UploadDialog({ state, fileName, progress, error, lang, onClose }: {
  state: 'idle' | 'uploading' | 'done' | 'error';
  fileName?: string;
  progress: number;
  error?: string;
  lang: AppLang;
  onClose: () => void;
}) {
  const lib = LIBRARY_WORDS[lang];
  const uploading = state === 'uploading';
  return (
    <SmallDialog open={state !== 'idle'} onOpenChange={open => !open && !uploading && onClose()} blocking={uploading}>
      <div className="flex flex-col items-center gap-4 text-center">
        <span className={cn('flex size-12 items-center justify-center rounded-full', state === 'done' ? 'bg-live-tint text-live-ink' : state === 'error' ? 'bg-danger-tint text-danger-ink' : 'bg-accent-tint text-accent')}>
          {state === 'done' ? <CheckCircle2 className="size-6" strokeWidth={2} /> : state === 'error' ? <AlertCircle className="size-6" strokeWidth={2} /> : <Upload className="size-6" strokeWidth={2} />}
        </span>
        <div className="min-w-0">
          <Dialog.Title className="text-base font-semibold text-text">{state === 'done' ? lib.uploadDone : state === 'error' ? lib.uploadError : lib.uploading}</Dialog.Title>
          <Dialog.Description className="mt-1 max-w-[260px] truncate text-xs text-text-muted">{state === 'error' ? error : fileName}</Dialog.Description>
        </div>
        {uploading && (
          <div className="flex w-full flex-col gap-2">
            <ProgressBar percent={progress} fill="bg-accent-fill" label={lib.uploading} />
            <p className="text-xs text-text-faint tabular-nums">{Math.round(Math.min(progress, 100))}%</p>
          </div>
        )}
      </div>
    </SmallDialog>
  );
}
