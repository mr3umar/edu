import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { Notice } from '../components/h/Notice';
import { RemoveDialog } from '../components/h/book/BookDialogs';
import { BookHero, BookMenu, BookPlans, BookPractice, BookSections, RenameDialog } from '../components/h/book/BookParts';
import { useBookDetails } from '@edu-ai/core/api/bookDetails';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { useBookRemoval, useBookRename } from '@edu-ai/core/hooks/useLibraryActions';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { getAppLang } from '../lib/appLanguage';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { cn } from '../lib/utils';
import { goBack } from '../lib/goBack';
import { useAppStyle } from '../lib/appStyle';

// The plans section is hidden on the book page (the user, 2026-11-30); kept in code.
const SHOW_PLANS = false;

// A book's page (/books/:bookUid; docs/book-details.md), opened from its
// library card: the header card (cover, title, what's learned, Open,
// Practise, New plan), the book's plans and practice, then its sections and their
// topics. ⋯ holds Rename and Remove (archived: core's useBookRemoval). What
// it shows is core's (useBookDetails, useBookPlans, useBookPractices).

export default function BookDetailsView() {
  const { bookUid } = useParams();
  const navigate = useNavigate();
  const details = useBookDetails(bookUid);
  // Its words in the book's language and its layout in the book's direction,
  // else the session's (core's bookUi).
  const ui = bookUi(details.data?.book, getAppLang());
  const lang = ui.lang;
  const t = BOOK_WORDS[lang];
  const data = details.data;
  const phase = useLoadingPlaceholder(details.loading && !data);
  const title = data?.book.title ?? '';
  // The kids' theme: the sky's tint at the top, fading into the page (docs/kids-theme.md).
  const sailor = useAppStyle() === 'sailor';

  const [renaming, setRenaming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const rename = useBookRename({ lang, onChanged: details.refresh });
  const removal = useBookRemoval({ lang, onChanged: () => navigate('/', { replace: true }) });

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  // Back where the user came from (home), else home.
  const back = () => goBack(navigate, '/');

  return (
    <div dir={ui.dir} lang={ui.lang} className={cn('flex min-h-dvh flex-col bg-bg', sailor && 'sailor-sky-page')}>
      <PageHeader
        onBack={back}
        backLabel={t.back}
        wide
        action={data && (
          <BookMenu
            lang={lang}
            onRename={() => {
              rename.setError(undefined);
              setRenaming(true);
            }}
            onRemove={() => {
              removal.setError(undefined);
              setRemoving(true);
            }}
          />
        )}
      />
      <main className="mx-auto flex w-full max-w-[834px] flex-1 flex-col gap-3.5 px-3.5 pb-28 pt-2 sm:px-8">
        {data ? (
          <div className="flex flex-col gap-3.5 animate-[h-fade-in_220ms_var(--ease-enter)]">
            <BookHero details={data} lang={lang} />
            {SHOW_PLANS && <BookPlans book={data.book} lang={lang} />}
            <BookPractice bookUid={data.book.uid} lang={lang} />
            <BookSections details={data} lang={lang} />
          </div>
        ) : phase !== 'hidden' ? (
          <div aria-busy="true" className={cn('flex flex-col gap-3.5 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
            <div className="h-56 rounded-[28px] bg-surface" />
            <div className="h-40 rounded-2xl bg-surface" />
            <div className="h-64 rounded-3xl bg-surface" />
          </div>
        ) : (
          !!details.error && <Notice text={errorMessage(details.error, lang)} action={{ label: t.retry, onClick: details.reload }} />
        )}
      </main>

      <RenameDialog
        open={renaming}
        title={title}
        lang={lang}
        saving={rename.saving}
        error={rename.error}
        onCancel={() => setRenaming(false)}
        onSave={value => void rename.rename(bookUid!, value).then(failed => !failed && setRenaming(false))}
      />
      <RemoveDialog
        book={removing ? { title } : undefined}
        lang={lang}
        removing={removal.removing}
        error={removal.error}
        onCancel={() => !removal.removing && setRemoving(false)}
        onConfirm={() => void removal.remove(bookUid!)}
      />
    </div>
  );
}
