import { itemSubjectKey } from '../api/knowledgeItem';
import { useMemo } from 'react';
import {
  useKnowledgeItems,
  useLearningHistory,
  useLearningProgress,
  type HistoryGranularity,
  type KnowledgeItem,
  type KnowledgeItemsFilter,
} from '../api/learning';
import { parseLocalDate } from '../lib/learningNames';

// The learning page, for every platform (moved from the web's LearningView,
// where it was tested): the week, the journey (learned per week or month; a
// bar narrows the list to that period), and what was learned, by subject and
// topic. Its filters come from the platform (the web keeps them in the URL,
// so Back and a reload keep them), with how to change them (`update`).

export type LearningParams = {
  subject?: string;
  // A topic's uid (the groups' `topicUid`).
  topic?: string;
  by?: string;
  // A bar's start, this week's start, or 'month' (this month).
  period?: string;
};

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// This month on the device's calendar: its 1st and last day.
function thisMonthRange(): { start: string; end: string } {
  const now = new Date();
  return { start: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), end: ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
}

// A local date `days` later, as "YYYY-MM-DD".
function addDays(date: string, days: number): string {
  const d = parseLocalDate(date);
  d.setDate(d.getDate() + days);
  return ymd(d);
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

export type LearnedSection = { key: string; subjectKey: string; topicUid?: string; topicId?: string; items: KnowledgeItem[]; count: number };

export function useLearningPage(params: LearningParams, update: (changes: Partial<Record<keyof LearningParams, string | undefined>>) => void) {
  const subjectKey = params.subject;
  const topicUid = params.topic;
  const granularity: HistoryGranularity = params.by === 'month' ? 'month' : 'week';
  const period = params.period;

  const progress = useLearningProgress();
  const history = useLearningHistory(granularity, subjectKey);
  // The period: a bar of the journey, this week (its start from the
  // progress, so it works before the journey has loaded, and in months), or
  // this month (`period: 'month'`: the 1st to its last day).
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
  // The topic chips come from the list without a topic, so choosing one keeps
  // the others there (the same request as the list's when none is chosen).
  const topicsSource = useKnowledgeItems(baseFilter);
  const items = useKnowledgeItems(filter);

  const subjects = [...(progress.data?.subjects ?? [])].sort((a, b) => b.learned - a.learned);
  // The subject's topics that have learned items (the groups count every
  // item, learned or not), each with how many learned are loaded.
  const topicChips = useMemo(() => {
    if (!subjectKey) return [];
    const counts = new Map<string, number>();
    for (const item of topicsSource.items) {
      if (!item.topicUid || itemSubjectKey(item, topicsSource.topics.get(item.topicUid)) !== subjectKey) continue;
      counts.set(item.topicUid, (counts.get(item.topicUid) ?? 0) + 1);
    }
    return [...counts].map(([uid, count]) => ({ topicUid: uid, count, topic: topicsSource.topics.get(uid) }));
  }, [subjectKey, topicsSource.items, topicsSource.topics]);

  // The items under their topic (in the order the newest learned come), by
  // topic uid: items of different books can share a `topicId`, only local to
  // its book's knowledge. Each one's count is its learned items loaded so far.
  const sections = useMemo((): LearnedSection[] => {
    const byTopic = new Map<string, Omit<LearnedSection, 'count'>>();
    for (const item of items.items) {
      // Its subject: the item's, else its topic's (items don't carry it any more).
      const subject = itemSubjectKey(item, item.topicUid ? items.topics.get(item.topicUid) : undefined) ?? '';
      const key = item.topicUid ?? `${subject}:${item.topicId ?? ''}`;
      let section = byTopic.get(key);
      if (!section) {
        section = { key, subjectKey: subject, topicUid: item.topicUid, topicId: item.topicId, items: [] };
        byTopic.set(key, section);
      }
      section.items.push(item);
    }
    return [...byTopic.values()].map(section => ({ ...section, count: section.items.length }));
  }, [items.items, items.topics]);

  return {
    progress, history, granularity, subjects, subjectKey, topicUid, topicChips, items, sections,
    bucket, period, thisWeekStart, isThisWeek, isThisMonth,
    // A bar chosen again shows every date.
    chooseBar: (start: string) => update({ period: start === period ? undefined : start }),
    setGranularity: (value: HistoryGranularity) => update({ by: value === 'week' ? undefined : value, period: undefined }),
    chooseSubject: (key: string | undefined) => update({ subject: key, topic: undefined }),
    chooseTopic: (uid: string | undefined) => update({ topic: uid }),
    toggleThisWeek: () => thisWeekStart && update({ period: isThisWeek ? undefined : thisWeekStart, by: undefined }),
    toggleThisMonth: () => update({ period: isThisMonth ? undefined : 'month', by: isThisMonth ? undefined : 'month' }),
    clearPeriod: () => update({ period: undefined }),
  };
}

// Journey bars as both platforms draw them: oldest first, each one's height
// as a share of the busiest (an empty one a stub), the latest (or the chosen
// one) highlighted.
export function journeyBars(buckets: { start: string; learned: number }[], selected?: string) {
  const max = Math.max(1, ...buckets.map(b => b.learned));
  const highlight = selected ?? buckets[buckets.length - 1]?.start;
  return buckets.map(bucket => ({
    start: bucket.start,
    learned: bucket.learned,
    empty: bucket.learned === 0,
    on: bucket.start === highlight,
    share: bucket.learned / max,
  }));
}
