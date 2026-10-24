import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ItemDialog, TopicCard } from '../components/learning/KnowledgeItems';
import type { KnowledgeTopic } from '../api/knowledgeItem';
import { Button } from '../components/ui/button';
import { JourneyBars, Segmented, WeekCard } from '../components/learning/LearningCards';
import {
  useKnowledgeItems,
  useLearningHistory,
  useLearningProgress,
  type HistoryGranularity,
  type KnowledgeItem,
  type KnowledgeItemsFilter,
} from '../api/learning';
import { errorMessage } from '../api/rest/apiError';
import { getAppLang, type AppLang } from '../lib/appLanguage';
import { useLoadingPlaceholder } from '../lib/useLoadingPlaceholder';
import {
  formatDay,
  formatMonthYear,
  parseLocalDate,
  subjectColor,
  subjectName,
  topicLabel,
} from '../lib/learningLabels';
import { cn } from '../lib/utils';

const COPY = {
  en: {
    title: 'My learning',
    journey: 'Your journey',
    total: (n: number) => `${n} learned`,
    since: (date: string) => `since ${date}`,
    weeks: 'Weeks',
    months: 'Months',
    groupBy: 'Show by',
    learnedTitle: 'What you learned',
    subjects: 'Subjects',
    topics: 'Topics',
    all: 'All',
    allTopics: 'All topics',
    weekOf: (date: string) => `Week of ${date}`,
    thisWeek: 'This week',
    thisMonth: 'This month',
    clearPeriod: 'Show all dates',
    learnedCount: (n: number) => `${n} learned`,
    showMore: 'Show more',
    empty: 'Nothing learned here yet.',
    emptyPeriod: 'Nothing learned in this period.',
    loadError: 'Could not load',
    retry: 'Try again',
  },
  ar: {
    title: 'تعلم',
    journey: 'رحلتك',
    total: (n: number) => `تعلّمت ${n}`,
    since: (date: string) => `منذ ${date}`,
    weeks: 'أسابيع',
    months: 'أشهر',
    groupBy: 'العرض حسب',
    learnedTitle: 'ما تعلّمته',
    subjects: 'المواد',
    topics: 'المواضيع',
    all: 'الكل',
    allTopics: 'كل المواضيع',
    weekOf: (date: string) => `أسبوع ${date}`,
    thisWeek: 'هذا الأسبوع',
    thisMonth: 'هذا الشهر',
    clearPeriod: 'عرض كل التواريخ',
    learnedCount: (n: number) => `تعلّمت ${n}`,
    showMore: 'عرض المزيد',
    empty: 'لم تتعلّم شيئاً هنا بعد.',
    emptyPeriod: 'لم تتعلّم شيئاً في هذه الفترة.',
    loadError: 'تعذّر التحميل',
    retry: 'حاول مجدداً',
  },
} as const;

type Copy = (typeof COPY)[AppLang];

const CARD = 'rounded-lg bg-surface shadow-card';

// This month on the device's calendar: its 1st and last day.
function thisMonthRange(): { start: string; end: string } {
  const now = new Date();
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return {
    start: ymd(new Date(now.getFullYear(), now.getMonth(), 1)),
    end: ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

// A local date `days` later, as "YYYY-MM-DD".
function addDays(date: string, days: number): string {
  const d = parseLocalDate(date);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// A local date's first and last instant, as the items' learnedAt range.
function dayStart(date: string): string {
  return parseLocalDate(date).toISOString();
}
function dayEnd(date: string): string {
  const end = parseLocalDate(date);
  end.setDate(end.getDate() + 1);
  return new Date(end.getTime() - 1).toISOString();
}

// The learning page: the week, the journey (learned per week or month; a bar
// narrows the list to that period), and what was learned, by subject and
// topic. Its filters are in the URL (?subject, ?topic, ?by, ?period), so
// Back and a reload keep them.
export default function LearningView() {
  const navigate = useNavigate();
  const lang = getAppLang();
  const t = COPY[lang];
  const [params, setParams] = useSearchParams();
  const subjectKey = params.get('subject') ?? undefined;
  // A topic's uid (the groups' `topicUid`).
  const topicUid = params.get('topic') ?? undefined;
  const granularity: HistoryGranularity = params.get('by') === 'month' ? 'month' : 'week';
  const period = params.get('period') ?? undefined;

  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const progress = useLearningProgress();
  const history = useLearningHistory(granularity, subjectKey);
  // The period: a bar of the journey, this week (its start from the
  // progress, so it works before the journey has loaded, and in months), or
  // this month (`?period=month`: the 1st to its last day, on the device's
  // calendar).
  const thisWeekStart = progress.data?.week.start;
  const isThisMonth = period === 'month';
  const bucket = isThisMonth
    ? thisMonthRange()
    : period
      ? history.data?.buckets.find(b => b.start === period)
        ?? (period === thisWeekStart ? { start: period, end: addDays(period, 6) } : undefined)
      : undefined;
  const isThisWeek = !!period && period === thisWeekStart;

  // Plain objects: useKnowledgeItems keys its requests by their content.
  const baseFilter: KnowledgeItemsFilter = {
    ...(subjectKey && { subjectKey }),
    ...(bucket && { learnedFrom: dayStart(bucket.start), learnedTo: dayEnd(bucket.end) }),
  };
  // By the topic's uid: its id is only local to its book (docs/api.md).
  const filter: KnowledgeItemsFilter = { ...baseFilter, ...(topicUid && { topicUid }) };

  // The topic chips come from the list without a topic, so choosing one
  // keeps the others there (the same request as the list's when none is chosen).
  const topicsSource = useKnowledgeItems(baseFilter);
  const items = useKnowledgeItems(filter);

  useEffect(() => {
    document.title = t.title;
  }, [t.title]);

  const subjects = [...(progress.data?.subjects ?? [])].sort((a, b) => b.learned - a.learned);
  // The subject's topics that have learned items (the groups count every
  // item, learned or not), each with how many learned are loaded.
  const topicChips = useMemo(() => {
    if (!subjectKey) return [];
    const counts = new Map<string, number>();
    for (const item of topicsSource.items) {
      if (item.subjectKey !== subjectKey || !item.topicUid) continue;
      counts.set(item.topicUid, (counts.get(item.topicUid) ?? 0) + 1);
    }
    return [...counts].map(([topicUid, count]) => ({ topicUid, count }));
  }, [subjectKey, topicsSource.items]);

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
                onChange={value => update({ by: value === 'week' ? undefined : value, period: undefined })}
                options={[{ value: 'week', label: t.weeks }, { value: 'month', label: t.months }]}
              />
            </div>
            {history.data ? (
              <JourneyBars
                history={history.data}
                granularity={granularity}
                lang={lang}
                selected={bucket?.start}
                onSelect={start => update({ period: start === period ? undefined : start })}
              />
            ) : (
              <CardPlaceholder loading={history.loading} error={history.error} onRetry={history.reload} lang={lang} className="min-h-[140px] shadow-none" />
            )}
          </section>
        </div>

        <section className="mt-4 flex flex-col gap-3" aria-labelledby="learned-title">
          <h2 id="learned-title" className="text-[17px] font-bold text-text">{t.learnedTitle}</h2>

          <ChipRow label={t.subjects}>
            <Chip on={!subjectKey} onClick={() => update({ subject: undefined, topic: undefined })}>{t.all}</Chip>
            {subjects.map(subject => (
              <Chip
                key={subject.subjectKey}
                on={subject.subjectKey === subjectKey}
                onClick={() => update({ subject: subject.subjectKey, topic: undefined })}
              >
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: subjectColor(subject.subjectKey) }} />
                {subjectName(subject.subjectKey, lang)}
                <span className="tabular-nums opacity-70">{subject.learned}</span>
              </Chip>
            ))}
          </ChipRow>

          {topicChips.length > 1 && (
            <ChipRow label={t.topics} small>
              <Chip small on={!topicUid} onClick={() => update({ topic: undefined })}>{t.allTopics}</Chip>
              {topicChips.map(group => (
                <Chip key={group.topicUid} small on={group.topicUid === topicUid} onClick={() => update({ topic: group.topicUid })}>
                  {topicLabel(group.topicUid ? topicsSource.topics.get(group.topicUid) : undefined, lang)}
                  <span className="tabular-nums opacity-70">{group.count}</span>
                </Chip>
              ))}
            </ChipRow>
          )}

          {/* This week, one tap from the list (a period chosen on the
              journey shows here too, to clear it). */}
          <div className="flex flex-wrap gap-2">
            {thisWeekStart && (
              <Chip small on={isThisWeek} onClick={() => update({ period: isThisWeek ? undefined : thisWeekStart, by: undefined })}>
                {t.thisWeek}
              </Chip>
            )}
            <Chip small on={isThisMonth} onClick={() => update({ period: isThisMonth ? undefined : 'month', by: isThisMonth ? undefined : 'month' })}>
              {t.thisMonth}
            </Chip>
            {bucket && !isThisWeek && !isThisMonth && (
              <button
                type="button"
                onClick={() => update({ period: undefined })}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent-50 ps-3 pe-2 text-xs font-semibold text-accent-700 transition-colors duration-150 hover:bg-accent-100"
              >
                {granularity === 'month' ? formatMonthYear(bucket.start, lang) : t.weekOf(formatDay(bucket.start, lang))}
                <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-label={t.clearPeriod} />
              </button>
            )}
          </div>

          <ItemsList items={items} t={t} lang={lang} showSubject={!subjectKey} emptyText={bucket ? t.emptyPeriod : t.empty} />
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
  t,
  lang,
  showSubject,
  emptyText,
}: {
  items: ReturnType<typeof useKnowledgeItems>;
  t: Copy;
  lang: AppLang;
  showSubject: boolean;
  emptyText: string;
}) {
  const phase = useLoadingPlaceholder(items.loading);
  const [opened, setOpened] = useState<{ item: KnowledgeItem; topic?: KnowledgeTopic }>();

  // By topic uid (the item's `topicUid`): items of different books can share
  // a `topicId`, which is only local to its book's knowledge (docs/api.md).
  // Each card's count is its learned items loaded so far.
  const sections = useMemo(() => {
    const byTopic = new Map<string, { key: string; subjectKey: string; topicUid?: string; topicId?: string; items: KnowledgeItem[] }>();
    for (const item of items.items) {
      const key = item.topicUid ?? `${item.subjectKey}:${item.topicId ?? ''}`;
      let section = byTopic.get(key);
      if (!section) {
        section = { key, subjectKey: item.subjectKey, topicUid: item.topicUid, topicId: item.topicId, items: [] };
        byTopic.set(key, section);
      }
      section.items.push(item);
    }
    return [...byTopic.values()].map(section => ({
      ...section,
      // The learned ones loaded (the groups count every item, learned or not).
      count: section.items.length,
    }));
  }, [items.items]);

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
