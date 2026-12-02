import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Network } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ItemFilters } from '../components/h/book/ItemFilters';
import { ItemsHeader } from '../components/h/book/ItemsHeader';
import { useItemFilterParams } from '../components/h/book/itemFilterParams';
import { Notice } from '../components/h/Notice';
import { ItemDialog, TopicCard } from '../components/learning/KnowledgeItems';
import { bookItemGroups, bookItemTypes, levelCounts, useBookDetails } from '@edu-ai/core/api/bookDetails';
import type { KnowledgeItem, KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { bookSubjects } from '@edu-ai/core/lib/planScope';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { getAppLang } from '../lib/appLanguage';
import { bookUi } from '@edu-ai/core/lib/bookDirection';
import { cn } from '../lib/utils';
import { goBack } from '../lib/goBack';
import { useTopicHref } from '../lib/topicLink';


// Everything in a book (/books/:bookUid/items; docs/book-details.md), opened
// from the book page's learned card: the book's title above, the stat card
// (every item, how many learned), chips by type and level (kept in
// the URL: ?type=, ?level=, so Back and a reload keep them), and the items in
// a card per topic (Practise and Explain on each), every one shown, in the book's order. Tapping one opens
// the item sheet. What it shows is core's (useBookDetails, bookItemGroups).
export default function BookItemsView() {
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
  const bookTitle = data?.book.title ?? '';

  // The book's knowledge map: its main subject's (core's bookSubjects; maps are by subject), the user 2026-11-30.
  const mapSubject = useMemo(() => (data ? bookSubjects(data)[0] : undefined), [data]);

  const [filter, setFilter] = useItemFilterParams();
  const topicHrefOf = useTopicHref();

  const types = useMemo(() => (data ? bookItemTypes(data.items) : []), [data]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the filter's two parts
  const groups = useMemo(() => (data ? bookItemGroups(data, filter) : []), [data, filter.type, filter.level]);
  const [opened, setOpened] = useState<{ item: KnowledgeItem; topic?: KnowledgeTopic }>();

  useEffect(() => {
    document.title = bookTitle ? `${t.itemsTitle} · ${bookTitle}` : t.itemsTitle;
  }, [bookTitle, t.itemsTitle]);

  // Back where the user came from (the book page), else the book page.
  const back = () => goBack(navigate, `/books/${encodeURIComponent(bookUid ?? '')}`);

  return (
    <div dir={ui.dir} lang={ui.lang} className="flex min-h-dvh flex-col bg-bg">
      <PageHeader onBack={back} backLabel={t.back} wide />
      <main className="mx-auto flex w-full max-w-[834px] flex-1 flex-col gap-3.5 px-3.5 pb-28 pt-2 sm:px-8">
        {data ? (
          <div className="flex flex-col animate-[h-fade-in_220ms_var(--ease-enter)]">
            <ItemsHeader
              path={bookTitle}
              title={t.itemsTitle}
              counts={levelCounts(data.items)}
              lang={lang}
            />

            {mapSubject && (
              <Link to={`/map/${encodeURIComponent(mapSubject)}`} className="mt-3.5 flex min-h-12 items-center gap-2.5 rounded-[18px] bg-surface px-4 text-[15px] font-semibold text-text transition-transform duration-100 active:scale-[0.98]">
                <Network className="size-5 shrink-0 text-text-muted" strokeWidth={2} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{t.knowledgeMap}</span>
                <ChevronRight className="size-4 shrink-0 text-text-muted rtl:-scale-x-100" strokeWidth={2.25} aria-hidden="true" />
              </Link>
            )}

            <div className="mt-6">
              <ItemFilters types={types} filter={filter} onChange={setFilter} lang={lang} />
            </div>

            <div className="mt-3 flex flex-col gap-3.5">
              {groups.length > 0 ? (
                groups.map(group => (
                  <TopicCard
                    key={group.topic.uid}
                    name={group.topic.translated?.[lang]?.name || group.topic.name}
                    countLabel={t.items(group.items.length)}
                    subjectKey={group.topic.subjectKey}
                    topicUid={group.topic.uid}
                    items={group.items}
                    lang={lang}
                    onOpen={item => setOpened({ item, topic: group.topic })}
                    href={topicHrefOf(data.book.uid, group.topic.uid)}
                    explainBookUid={data.book.uid}
                  />
                ))
              ) : (
                <Notice text={data.total ? t.noMatch : t.noTopics} />
              )}
            </div>
          </div>
        ) : phase !== 'hidden' ? (
          <div aria-busy="true" className={cn('flex flex-col gap-3.5 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
            <div className="h-24 rounded-3xl bg-surface" />
            {[0, 1].map(i => <div key={i} className="h-64 rounded-xl bg-surface" />)}
          </div>
        ) : (
          !!details.error && <Notice text={errorMessage(details.error, lang)} action={{ label: t.retry, onClick: details.reload }} />
        )}
      </main>

      <ItemDialog item={opened?.item} topic={opened?.topic} lang={lang} bookTitle={bookTitle} onClose={() => setOpened(undefined)} />
    </div>
  );
}
