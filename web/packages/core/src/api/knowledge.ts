import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { getStoredUser, subscribeStoredUser } from './rest/token';
import { unwrap } from './auth';
import { useActiveProfileUid } from './profiles';
import type { GetResourceAssessmentSummary } from '../domain';
import type { KnowledgeItem, KnowledgeLevel, KnowledgeTopic } from './knowledgeItem';
import { activeSince } from '../lib/userActivity';

// What the learner knows of a resource (a book, for now): its knowledge
// items (terms, concepts, formulas, …), each with the learner's level (low /
// medium / high), none until the tutor has assessed it. Each item lists the
// pages it's on (`pageReferences`: the page's position in the book, as
// getCurrentPageIndex, and what the page does with it).

export type { KnowledgeLevel } from './knowledgeItem';
export type PageKnowledgeItem = KnowledgeItem & { level?: KnowledgeLevel };
export type { KnowledgeTopic } from './knowledgeItem';
// The topics come with the items (`include: ['topics']`), by uid, for their
// names (an item's `topicUid`).
export type Summary = { items: PageKnowledgeItem[]; topics: ReadonlyMap<string, KnowledgeTopic> };

const getResourceAssessmentSummary = createRestService<GetResourceAssessmentSummary>('getResourceAssessmentSummary', params => ({
  method: 'POST',
  path: '/api/getResourceAssessmentSummary',
  body: { params },
}));

// --- Loaded summaries, by learner and resource ---------------------------------

let _summaries: Readonly<Record<string, Summary>> = {};
const _loading = new Map<string, Promise<void>>();
const _listeners = new Set<() => void>();
const notify = () => _listeners.forEach(listener => listener());
const keyOf = (userUid: string, resourceUid: string) => `${userUid}:${resourceUid}`;

function subscribeSummaries(listener: () => void): () => void {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
}

// Loads (again) in the background: what's loaded stays shown meanwhile, and
// a failure keeps it (there's nothing to tell the user: the chip just isn't
// there until it loads). Concurrent callers share one request.
export function refreshKnowledge(userUid: string, resourceUid: string): Promise<void> {
  const key = keyOf(userUid, resourceUid);
  let loading = _loading.get(key);
  if (!loading) {
    loading = unwrap(getResourceAssessmentSummary({ userUid, resourceUid, include: ['topics'] }, {}))
      .then(data => {
        const topics = (data.topics ?? []) as KnowledgeTopic[];
        _summaries = {
          ..._summaries,
          [key]: {
            items: ((data.knowledgeItems ?? []) as PageKnowledgeItem[]).map(withKnownLevel),
            topics: new Map(topics.map(topic => [topic.uid, topic])),
          },
        };
        notify();
      })
      .catch(() => {})
      .finally(() => _loading.delete(key));
    _loading.set(key, loading);
  }
  return loading;
}

// The level as one of ours: the backend's may differ in case or spelling
// ("Medium", "mid", "midium"); anything else counts as not started.
const LEVEL_ALIASES: Record<string, KnowledgeLevel> = {
  low: 'low',
  medium: 'medium',
  mid: 'medium',
  midium: 'medium',
  high: 'high',
};
function knownLevel(level: unknown): KnowledgeLevel | undefined {
  return typeof level === 'string' ? LEVEL_ALIASES[level.trim().toLowerCase()] : undefined;
}
export function withKnownLevel<T extends { level?: KnowledgeLevel }>(item: T): T {
  return { ...item, level: knownLevel(item.level) };
}

// --- Progress ------------------------------------------------------------------

// A level as a share of knowing it: not started 0, low ⅓, medium ⅔, high 1.
export const LEVEL_STEPS: Record<KnowledgeLevel, number> = { low: 1, medium: 2, high: 3 };
export function levelSteps(level: KnowledgeLevel | undefined): number {
  return (level && LEVEL_STEPS[level]) || 0;
}

// The average over the items, 0..1 (0 with none).
export function averageProgress(items: { level?: KnowledgeLevel }[]): number {
  if (items.length === 0) return 0;
  const sum = items.reduce((total, item) => total + levelSteps(item.level), 0);
  return sum / (items.length * 3);
}

// --- Hook ----------------------------------------------------------------------

const ACTIVE_REFRESH_MS = 30_000;

export type PageKnowledge = {
  items: PageKnowledgeItem[];
  // The book's topics by uid (the items' `topicUid`).
  topics: ReadonlyMap<string, KnowledgeTopic>;
  total: number;
  progress: number;
  // Loads it again (e.g. as the details open, or after an answer).
  refresh: () => void;
  // Set when these are a section's (useSectionKnowledge): its title, and
  // its topics in the section's order (group the items in that order).
  sectionTitle?: string;
  topicOrder?: string[];
  // Where the open page is (the panel's knowledge header): its sub-section's
  // title, else its main section's; none outside sections.
  placeTitle?: string;
  // The main section the open page is in (its index: practising it).
  sectionIndex?: number;
  // A page's printed number by its index (else its position + 1).
  pageLabel?: (pageIndex: number) => string;
};

// The reader's knowledge tab: the items whose page references include the
// open page.
// The tab shows the open page's section (useSectionKnowledge, bookDetails.ts);
// the page's own items are its fallback for a book without sections.
const onPage = (pageIndex: number) => (item: Pick<KnowledgeItem, 'pageReferences'>) =>
  !!item.pageReferences?.some(ref => ref.pageIndex === pageIndex);

// The knowledge items of the open page, for the learner acting now (the
// active profile, else the account). Undefined until loaded, outside a book,
// and for a page with none.
// The learner acting now: the active profile, else the account.
export function useLearnerUid(): string | undefined {
  const account = useSyncExternalStore(subscribeStoredUser, getStoredUser);
  return useActiveProfileUid() ?? account?.uid;
}

// What the learner knows of a resource, loaded and kept fresh: loaded on
// first use, again every 30s while they're active. Shared by the page's and
// the section's knowledge (the panel's knowledge tab).
export function useResourceSummary(bookUid: string | undefined): { userUid?: string; summary?: Summary } {
  const userUid = useLearnerUid();
  const summaries = useSyncExternalStore(subscribeSummaries, () => _summaries);

  useEffect(() => {
    if (!userUid || !bookUid) return;
    void refreshKnowledge(userUid, bookUid);
    // Again every 30s while the user is active (sent the tutor something
    // since the last time): what they're doing may be assessed meanwhile.
    let checkedAt = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      if (activeSince(checkedAt)) void refreshKnowledge(userUid, bookUid);
      checkedAt = now;
    }, ACTIVE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [userUid, bookUid]);

  const summary = userUid && bookUid ? summaries[keyOf(userUid, bookUid)] : undefined;
  return { userUid, summary };
}

export function usePageKnowledge(bookUid: string | undefined, pageIndex: number | undefined): PageKnowledge | undefined {
  const { userUid, summary } = useResourceSummary(bookUid);
  return useMemo(() => {
    if (!summary || !userUid || !bookUid || pageIndex === undefined) return undefined;
    const items = summary.items.filter(onPage(pageIndex));
    if (items.length === 0) return undefined;
    return {
      items,
      topics: summary.topics,
      total: items.length,
      progress: averageProgress(items),
      refresh: () => void refreshKnowledge(userUid, bookUid),
    };
  }, [summary, userUid, bookUid, pageIndex]);
}

// The page's items by topic (matched by `topicUid`, the topic's uid: its `id`
// is only local, docs/api.md), in the topics' order (`order`, else as the
// page has them); items without a known topic last. For every platform's
// knowledge tab (the web's PageKnowledge's, which the phone had again).
export type PageTopicGroup = { topic?: KnowledgeTopic; items: PageKnowledgeItem[] };
export function pageTopicGroups(items: PageKnowledgeItem[], topics: ReadonlyMap<string, KnowledgeTopic>, topicOrder?: string[]): PageTopicGroup[] {
  const groups = new Map<string, PageTopicGroup>();
  for (const item of items) {
    const topic = item.topicUid ? topics.get(item.topicUid) : undefined;
    const key = topic?.uid ?? '';
    let group = groups.get(key);
    if (!group) {
      group = { topic, items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  // A section's own order when given (useSectionKnowledge), else the topics'.
  const ranked = topicOrder ? new Map(topicOrder.map((uid, i) => [uid, i])) : undefined;
  const rank = (group: PageTopicGroup) =>
    !group.topic ? Number.MAX_SAFE_INTEGER : ranked ? ranked.get(group.topic.uid) ?? Number.MAX_SAFE_INTEGER - 1 : group.topic.order ?? Number.MAX_SAFE_INTEGER - 1;
  // A stable sort: same rank keeps the page's order.
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}
