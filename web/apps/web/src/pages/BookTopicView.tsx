import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, LayoutGrid, Rows3 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Notice } from '../components/h/Notice';
import { ItemsHeader } from '../components/h/book/ItemsHeader';
import { openPracticeStart } from '../components/h/practice/practiceStart';
import { ItemDialog, ItemSummary, ItemTile } from '../components/learning/KnowledgeItems';
import { bookTopicPage, levelCounts, useBookDetails } from '@edu-ai/core/api/bookDetails';
import type { KnowledgeItem } from '@edu-ai/core/api/knowledgeItem';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { explainTopicFor } from '@edu-ai/core/api/knowledgeItem';
import { explainToCompanion } from '@edu-ai/core/lib/explainToCompanion';
import { requireConnection } from '../lib/connection';
import { ITEM_PAGE_WORDS, topicSummary } from '@edu-ai/core/lib/learningNames';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { getAppLang } from '../lib/appLanguage';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { cn } from '../lib/utils';
import { goBack } from '../lib/goBack';

// A topic of a book (/books/:bookUid/topics/:topicUid; docs/book-details.md),
// opened from the book page's topic rows and the book's items: the same
// layout as the book's items. The path (book › its sections), its name and
// summary, Practise (the start sheet on the book, this topic picked), the stat card (its items,
// the backend's average level), the type and level chips (in the URL), and
// its items as tiles in one card, by the first page they're on. Tapping one
// opens the item sheet. What it shows is core's (useBookDetails, bookTopicPage).
const VIEW_KEY = 'topicItemsView';

export default function BookTopicView() {
  const { bookUid, topicUid } = useParams();
  const navigate = useNavigate();
  const details = useBookDetails(bookUid);
  // Its words in the book's language and its layout in the book's direction,
  // else the session's (core's bookUi).
  const ui = bookUi(details.data?.book, getAppLang());
  const lang = ui.lang;
  const t = BOOK_WORDS[lang];
  const data = details.data;
  const phase = useLoadingPlaceholder(details.loading && !data);
  // Every item of the topic (no filters on this page).
  const page = useMemo(() => (data && topicUid ? bookTopicPage(data, topicUid, {}) : undefined), [data, topicUid]);
  const [opened, setOpened] = useState<KnowledgeItem>();
  // Brief (tiles) or detailed (each open: the default), kept on this device for next time.
  const [view, setViewState] = useState<'tiles' | 'summary'>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'tiles' ? 'tiles' : 'summary';
    } catch {
      return 'summary';
    }
  });
  const setView = (next: 'tiles' | 'summary') => {
    setViewState(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Not kept (no storage): it still switches.
    }
  };

  const bookTitle = data?.book.title ?? '';
  const name = page ? page.topic.translated?.[lang]?.name || page.topic.name : '';
  const summary = page ? topicSummary(page.topic, lang) : undefined;
  const path = [bookTitle, ...(page?.sectionTitles ?? [])].filter(Boolean).join(' › ');

  useEffect(() => {
    if (name) document.title = name;
  }, [name]);

  // Back where the user came from, else the book page.
  const back = () => goBack(navigate, `/books/${encodeURIComponent(bookUid ?? '')}`);

  return (
    <div dir={ui.dir} lang={ui.lang} className="flex min-h-dvh flex-col bg-bg">
      <PageHeader onBack={back} backLabel={t.back} wide />
      <main className="mx-auto flex w-full max-w-[834px] flex-1 flex-col gap-3.5 px-3.5 pb-28 pt-2 sm:px-8">
        {data && page ? (
          // The page's rhythm: the heading (path close to the title, the summary
          // given room), the most space before the stat card, then the filters,
          // and the items close under the filters they belong to.
          <div className="flex flex-col animate-[h-fade-in_220ms_var(--ease-enter)]">
            <ItemsHeader
              path={path}
              title={name}
              counts={levelCounts(page.all)}
              lang={lang}
              onPractise={() => openPracticeStart({ from: 'topic', bookUid: data.book.uid, topicUid: page.topic.uid })}
              onExplain={() => explainToCompanion(explainTopicFor(page.topic.uid), () => { requireConnection() })}
            />

            {/* Its summary on the page, under the card: a reading paragraph. */}
            {summary && (
              <section aria-label={t.summary} className="mt-6 flex flex-col gap-2 px-1">
                <h2 className="font-title text-lg font-semibold text-text">{t.summary}</h2>
                <p dir={textDirection(summary)} className="text-[17px] leading-[1.9] text-text">{summary}</p>
              </section>
            )}

            {/* The items: their heading with how to show them (brief: tiles;
                detailed: each open, the default), then them. */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 px-1">
              <h2 className="font-title text-lg font-semibold text-text">{t.itemsHeading}</h2>
              {/* One icon button switching detailed / brief (the panel's
                  knowledge header's): the other view's icon. */}
              <button
                type="button"
                onClick={() => setView(view === 'summary' ? 'tiles' : 'summary')}
                aria-label={view === 'summary' ? t.viewTiles : t.viewSummary}
                title={view === 'summary' ? t.viewTiles : t.viewSummary}
                className="flex size-10 items-center justify-center rounded-full bg-surface text-text transition-transform duration-100 hover:bg-surface-2 active:scale-97"
              >
                {view === 'summary'
                  ? <LayoutGrid className="size-[18px]" strokeWidth={2.25} aria-hidden="true" />
                  : <Rows3 className="size-[18px]" strokeWidth={2.25} aria-hidden="true" />}
              </button>
            </div>
            {page.items.length > 0 && view === 'summary' ? (
              // A card per item, read one after another.
              <section aria-label={name} className="mt-3 flex flex-col gap-3">
                {page.items.map(item => <ItemSummary key={item.uid} item={item} lang={lang} />)}
              </section>
            ) : page.items.length > 0 ? (
              <section aria-label={name} className="mt-3 rounded-xl bg-surface p-4 sm:p-5">
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {page.items.map(item => (
                    <li key={item.uid}>
                      <ItemTile item={item} lang={lang} onOpen={() => setOpened(item)} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <div className="mt-3">
                <Notice text={t.noTopicItems} />
              </div>
            )}

            {/* Its pages, after the items: a button per page its items are
                on, in book order, opening the reader there. */}
            {page.pages.length > 0 && (
              <section aria-label={t.topicPages} className="mt-7 flex flex-col gap-3">
                <div className="flex flex-col gap-1 px-1">
                  <h2 className="font-title text-lg font-semibold text-text">{t.topicPages}</h2>
                  <p className="text-[13px] text-text-muted">{t.topicPagesLine}</p>
                </div>
                <div className="flex flex-wrap gap-2 rounded-xl bg-surface p-4 sm:p-5">
                  {page.pages.map(entry => (
                    <Link
                      key={entry.pageIndex}
                      to={`/book/${encodeURIComponent(data.book.uid)}?at=${entry.pageIndex}`}
                      aria-label={ITEM_PAGE_WORDS[lang].openPage(entry.label)}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-medium tabular-nums text-text transition-transform duration-100 hover:bg-surface-3 active:scale-97"
                    >
                      <BookOpen className="size-4 text-text-muted" strokeWidth={2} aria-hidden="true" />
                      {ITEM_PAGE_WORDS[lang].page(entry.label)}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : data ? (
          <Notice text={t.noTopic} />
        ) : phase !== 'hidden' ? (
          <div aria-busy="true" className={cn('flex flex-col gap-3.5 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
            <div className="h-28 rounded-3xl bg-surface" />
            <div className="h-72 rounded-xl bg-surface" />
          </div>
        ) : (
          !!details.error && <Notice text={errorMessage(details.error, lang)} action={{ label: t.retry, onClick: details.reload }} />
        )}
      </main>

      <ItemDialog item={opened} topic={page?.topic} lang={lang} bookTitle={bookTitle} onClose={() => setOpened(undefined)} />
    </div>
  );
}
