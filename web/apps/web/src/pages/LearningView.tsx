import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ItemDialog, TopicCard } from '../components/learning/KnowledgeItems';
import type { KnowledgeTopic } from '@edu-ai/core/api/knowledgeItem';
import { Button } from '../components/ui/button';
import { JourneyBars, Segmented, WeekCard } from '../components/learning/LearningCards';
import { useKnowledgeItems, type KnowledgeItem } from '@edu-ai/core/api/learning';
import { useLearningPage, type LearnedSection } from '@edu-ai/core/hooks/useLearningPage';
import { LEARNING_WORDS } from '@edu-ai/core/lib/learningWords';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import { getAppLang, type AppLang } from '../lib/appLanguage';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import {
  formatDay,
  formatMonthYear,
  subjectColor,
  subjectName,
  topicLabel,
} from '../lib/learningLabels';
import { useSubjects } from '@edu-ai/core/api/subjects';
import { cn } from '../lib/utils';

// Its words: core's (shared with the mobile app).
const COPY = LEARNING_WORDS;

type Copy = (typeof COPY)[AppLang];

const CARD = 'rounded-lg bg-surface shadow-card';


// The learning page: the week, the journey (learned per week or month; a bar
// narrows the list to that period), and what was learned, by subject and
// topic. Its filters are in the URL (?subject, ?topic, ?by, ?period), so
// Back and a reload keep them.
export default function LearningView() {
  const navigate = useNavigate();
  const lang = getAppLang();
  const listed = useSubjects();
  const t = COPY[lang];
  const [params, setParams] = useSearchParams();
  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };
  // What it shows and how its filters move: core's (shared with the mobile
  // app); the filters are the URL's (?subject, ?topic, ?by, ?period).
  const page = useLearningPage(
    {
      subject: params.get('subject') ?? undefined,
      topic: params.get('topic') ?? undefined,
      by: params.get('by') ?? undefined,
      period: params.get('period') ?? undefined,
    },
    update,
  );
  const { progress, history, granularity, subjects, subjectKey, topicUid, topicChips, items, bucket, thisWeekStart, isThisWeek, isThisMonth } = page;

  useEffect(() => {
    document.title = t.title;
  }, [t.title]);

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <PageHeader title={t.title} onBack={() => navigate('/')} wide />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {progress.data ? (
            <WeekCard progress={progress.data} lang={lang} />
          ) : (
            <CardPlaceholder loading={progress.loading} error={progress.error} onRetry={progress.reload} lang={lang} className="rounded-xl" />
          )}

          <section className={cn(CARD, 'flex flex-col gap-4 p-5')} aria-labelledby="journey-title">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <h2 id="journey-title" className="text-[15px] font-bold text-text">{t.journey}</h2>
                {history.data && (
                  <p className="text-xs text-text-muted">
                    {t.total(history.data.total)}
                    {history.data.since && <> · {t.since(formatMonthYear(history.data.since, lang))}</>}
                  </p>
                )}
              </div>
              <Segmented
                label={t.groupBy}
                value={granularity}
                onChange={page.setGranularity}
                options={[{ value: 'week', label: t.weeks }, { value: 'month', label: t.months }]}
              />
            </div>
            {history.data ? (
              <JourneyBars
                history={history.data}
                granularity={granularity}
                lang={lang}
                selected={bucket?.start}
                onSelect={page.chooseBar}
              />
            ) : (
              <CardPlaceholder loading={history.loading} error={history.error} onRetry={history.reload} lang={lang} className="min-h-[140px] shadow-none" />
            )}
          </section>
        </div>

        <section className="mt-4 flex flex-col gap-3" aria-labelledby="learned-title">
          <h2 id="learned-title" className="text-[17px] font-bold text-text">{t.learnedTitle}</h2>

          <ChipRow label={t.subjects}>
            <Chip on={!subjectKey} onClick={() => page.chooseSubject(undefined)}>{t.all}</Chip>
            {subjects.map(subject => (
              <Chip
                key={subject.subjectKey}
                on={subject.subjectKey === subjectKey}
                onClick={() => page.chooseSubject(subject.subjectKey)}
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: subjectColor(subject.subjectKey, listed) }} />
                {subjectName(subject.subjectKey, lang, listed)}
                <span className="tabular-nums opacity-70">{subject.learned}</span>
              </Chip>
            ))}
          </ChipRow>

          {topicChips.length > 1 && (
            <ChipRow label={t.topics} small>
              <Chip small on={!topicUid} onClick={() => page.chooseTopic(undefined)}>{t.allTopics}</Chip>
              {topicChips.map(group => (
                <Chip key={group.topicUid} small on={group.topicUid === topicUid} onClick={() => page.chooseTopic(group.topicUid)}>
                  {topicLabel(group.topic, lang)}
                  <span className="tabular-nums opacity-70">{group.count}</span>
                </Chip>
              ))}
            </ChipRow>
          )}

          {/* This week, one tap from the list (a period chosen on the
              journey shows here too, to clear it). */}
          <div className="flex flex-wrap gap-2">
            {thisWeekStart && (
              <Chip small on={isThisWeek} onClick={page.toggleThisWeek}>
                {t.thisWeek}
              </Chip>
            )}
            <Chip small on={isThisMonth} onClick={page.toggleThisMonth}>
              {t.thisMonth}
            </Chip>
            {bucket && !isThisWeek && !isThisMonth && (
              <button
                type="button"
                onClick={page.clearPeriod}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent-50 ps-3 pe-2 text-xs font-semibold text-accent-700 transition-colors duration-150 hover:bg-accent-100"
              >
                {granularity === 'month' ? formatMonthYear(bucket.start, lang) : t.weekOf(formatDay(bucket.start, lang))}
                <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-label={t.clearPeriod} />
              </button>
            )}
          </div>

          <ItemsList items={items} sections={page.sections} t={t} lang={lang} showSubject={!subjectKey} emptyText={bucket ? t.emptyPeriod : t.empty} />
        </section>
      </main>
    </div>
  );
}

function CardPlaceholder({
  loading,
  error,
  onRetry,
  lang,
  className,
}: {
  loading: boolean;
  error?: unknown;
  onRetry: () => void;
  lang: AppLang;
  className?: string;
}) {
  const t = COPY[lang];
  const phase = useLoadingPlaceholder(loading);
  if (error && !loading) {
    return (
      <div className={cn(CARD, 'flex min-h-[212px] flex-col items-center justify-center gap-3 p-5 text-center text-[13px] text-text-muted', className)}>
        <span role="alert">{t.loadError}: {errorMessage(error, lang)}</span>
        <Button variant="secondary" size="sm" onClick={onRetry}>{t.retry}</Button>
      </div>
    );
  }
  return (
    <div
      aria-busy={loading}
      className={cn(
        'min-h-[212px] rounded-lg bg-surface-2 transition-opacity duration-180',
        phase === 'shown' ? 'animate-pulse' : 'opacity-0',
        className,
      )}
    />
  );
}

function ChipRow({ label, small, children }: { label: string; small?: boolean; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6', small && '-mt-1')}>
      {children}
    </div>
  );
}

function Chip({ on, small, onClick, children }: { on: boolean; small?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.97]',
        small ? 'h-8 rounded-md px-3 text-xs' : 'h-9 rounded-full px-3.5 text-[13px]',
        on
          ? small ? 'bg-accent-50 text-accent-700' : 'bg-accent-600 text-accent-foreground'
          : small ? 'bg-surface-2 text-text-muted hover:text-text' : 'bg-surface text-text shadow-card hover:bg-surface-2',
      )}
    >
      {children}
    </button>
  );
}

// The items, under their topic (in the order the newest learned come), as
// the subject page's: a card per topic, its items as tiles, a tile opening
// the item. A page at a time.
function ItemsList({
  items,
  sections,
  t,
  lang,
  showSubject,
  emptyText,
}: {
  items: ReturnType<typeof useKnowledgeItems>;
  // The items under their topic (core's useLearningPage).
  sections: LearnedSection[];
  t: Copy;
  lang: AppLang;
  showSubject: boolean;
  emptyText: string;
}) {
  const phase = useLoadingPlaceholder(items.loading);
  const [opened, setOpened] = useState<{ item: KnowledgeItem; topic?: KnowledgeTopic }>();


  if (items.loading || phase !== 'hidden') {
    return (
      <div aria-busy="true" className={cn('flex flex-col gap-3 transition-opacity duration-180', phase === 'leaving' && 'opacity-0')}>
        {phase !== 'hidden' && [0, 1].map(i => <div key={i} className="h-44 animate-pulse rounded-lg bg-surface-2" />)}
      </div>
    );
  }

  if (items.error && items.items.length === 0) {
    return (
      <div className={cn(CARD, 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] text-text-muted')}>
        <span role="alert">{t.loadError}: {errorMessage(items.error, lang)}</span>
        <Button variant="secondary" size="sm" onClick={items.reload}>{t.retry}</Button>
      </div>
    );
  }

  // None learned among those loaded: more may come in the next pages (the
  // list sends every item), so Show more before saying there's nothing.
  if (sections.length === 0) {
    if (items.hasMore) {
      return (
        <div className={cn(CARD, 'flex flex-col items-center gap-3 px-5 py-8 text-center text-[14px] text-text-muted')}>
          <span>{emptyText}</span>
          <Button variant="secondary" size="sm" onClick={items.loadMore} disabled={items.loadingMore}>
            {items.loadingMore && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
            {t.showMore}
          </Button>
        </div>
      );
    }
    return <p className={cn(CARD, 'px-5 py-10 text-center text-[14px] text-text-muted')}>{emptyText}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {sections.map(section => {
        const topic = section.topicUid ? items.topics.get(section.topicUid) : undefined;
        const description = topic && (topic.translated?.[lang]?.description || topic.description);
        return (
          <TopicCard
            key={section.key}
            name={topicLabel(topic, lang, section.topicId)}
            description={description || undefined}
            countLabel={t.learnedCount(section.count)}
            subjectKey={section.subjectKey}
            showSubject={showSubject}
            items={section.items}
            lang={lang}
            onOpen={item => setOpened({ item, topic })}
          />
        );
      })}

      {items.hasMore && (
        <Button variant="secondary" className="self-center" onClick={items.loadMore} disabled={items.loadingMore}>
          {items.loadingMore && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.25} aria-hidden="true" />}
          {t.showMore}
        </Button>
      )}
      {!!items.error && items.items.length > 0 && (
        <p role="alert" className="text-center text-[13px] text-text-muted">{t.loadError}: {errorMessage(items.error, lang)}</p>
      )}

      <ItemDialog item={opened?.item} topic={opened?.topic} lang={lang} onClose={() => setOpened(undefined)} />
    </div>
  );
}
