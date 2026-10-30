import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { unwrap } from './auth';
import { listMyBooks } from './rest/services/books';
import { BOOK_PROCESSING_POLL_MS, bookProcessingInfo } from '../lib/bookStatus';
import { useLearnerUid } from './knowledge';
import type { CreateTarget, DeleteTarget, GetLearningHistory, GetLearningProgress, ListMyBooks, ListTargets, ListUserKnowledgeItems, UpdateTarget } from '../domain';
import { sameData } from '../lib/sameData';
import type { KnowledgeItem, KnowledgeTopic } from './knowledgeItem';
import { listPractices, type PracticeSession } from './practice';

// What the learner has learned, across books: the week and streak, counts by
// subject and book, the journey (learned per week or month), and the items
// themselves. An item counts as learned at medium or high (the backend's
// default filter). Days and weeks follow the device's time zone.

export type LearningProgress = GetLearningProgress['Data'];
export type LearningHistory = GetLearningHistory['Data'];
export type HistoryGranularity = GetLearningHistory['Params']['granularity'];
export type { KnowledgeItem } from './knowledgeItem';
export type KnowledgeGroup = NonNullable<ListUserKnowledgeItems['Data']['groups']>[number];
type ItemsQuery = NonNullable<ListUserKnowledgeItems['Params']['query']>;
export type KnowledgeItemsFilter = NonNullable<ItemsQuery['filter']>;

const getLearningProgress = createRestService<GetLearningProgress>('getLearningProgress', params => ({
  method: 'POST',
  path: '/api/getLearningProgress',
  body: { params },
}));

const getLearningHistory = createRestService<GetLearningHistory>('getLearningHistory', params => ({
  method: 'POST',
  path: '/api/getLearningHistory',
  body: { params },
}));

const listUserKnowledgeItems = createRestService<ListUserKnowledgeItems>('listUserKnowledgeItems', params => ({
  method: 'POST',
  path: '/api/listUserKnowledgeItems',
  body: { params },
}));

export const learnerTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

// --- Cached loads --------------------------------------------------------------

// The last result per learner (and request), shown at once when a page comes
// back (home ↔ learning) while it loads again in the background.
const _cache = new Map<string, unknown>();
// Requests on their way, so two parts of a page asking the same share one.
const _inflight = new Map<string, Promise<unknown>>();

function loadOnce<T>(key: string, load: () => Promise<T>): Promise<T> {
  let request = _inflight.get(key) as Promise<T> | undefined;
  if (!request) {
    request = load().finally(() => _inflight.delete(key));
    _inflight.set(key, request);
  }
  return request;
}

type Load<T> = {
  data?: T;
  loading: boolean;
  error?: unknown;
  reload: () => void;
  // Loaded again quietly: what shows stays (not loading) until it's back.
  refresh: () => void;
};

// `key` names the request; `cacheKey` (default the same) what's shown while
// it loads: a request asked again after a change (the targets' revision)
// keeps showing the last result rather than a placeholder.
function useCachedLoad<T>(key: string | undefined, load: () => Promise<T>, cacheKey: string | undefined = key): Load<T> {
  const [state, setState] = useState<{ key?: string; data?: T; error?: unknown; loading: boolean }>(() => ({
    key,
    data: cacheKey ? (_cache.get(cacheKey) as T | undefined) : undefined,
    loading: !!key,
  }));
  const [attempt, setAttempt] = useState(0);

  // Another learner or request: start from what's cached for it.
  if (state.key !== key) {
    setState({ key, data: cacheKey ? (_cache.get(cacheKey) as T | undefined) : undefined, loading: !!key });
  }

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    loadOnce(key, load)
      .then(loaded => {
        // Unchanged since last time: the same object kept, so what shows it
        // doesn't render again for nothing (a page coming back refreshes).
        const before = _cache.get(cacheKey ?? key) as T | undefined;
        const data = before !== undefined && sameData(before, loaded) ? before : loaded;
        _cache.set(cacheKey ?? key, data);
        if (!cancelled) setState(prev => (prev.key === key && prev.data === data && !prev.loading && !prev.error ? prev : { key, data, loading: false }));
      })
      .catch(error => {
        if (!cancelled) setState(prev => ({ ...prev, key, error, loading: false }));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `load` and `cacheKey` follow `key`
  }, [key, attempt]);

  const reload = useCallback(() => {
    setState(prev => ({ ...prev, error: undefined, loading: true }));
    setAttempt(n => n + 1);
  }, []);
  const refresh = useCallback(() => setAttempt(n => n + 1), []);

  return { data: state.data, loading: state.loading, error: state.error, reload, refresh };
}

// --- Progress ------------------------------------------------------------------

export function useLearningProgress(): Load<LearningProgress> {
  const userUid = useLearnerUid();
  const timeZone = learnerTimeZone();
  return useCachedLoad(
    userUid && `progress:${userUid}:${timeZone}`,
    () => unwrap(getLearningProgress({ userUid: userUid!, timeZone }, {})),
  );
}

// --- History -------------------------------------------------------------------

export const HISTORY_PERIODS = 8;

export function useLearningHistory(granularity: HistoryGranularity, subjectKey?: string): Load<LearningHistory> {
  const userUid = useLearnerUid();
  const timeZone = learnerTimeZone();
  return useCachedLoad(
    userUid && `history:${userUid}:${timeZone}:${granularity}:${subjectKey ?? ''}`,
    () => unwrap(getLearningHistory({ userUid: userUid!, timeZone, granularity, count: HISTORY_PERIODS, subjectKey }, {})),
  );
}

// --- Items ---------------------------------------------------------------------

export const ITEMS_PAGE_SIZE = 30;

export type KnowledgeItems = {
  // The learned items loaded so far (in the filter's period, when it has
  // one); every item loaded, with `learnedOnly` false.
  items: KnowledgeItem[];
  // All items loaded so far, learned or not (the list sends both).
  loadedCount: number;
  // Counts per subject + topic (`topicUid`): every item, learned or not.
  groups: KnowledgeGroup[];
  // The topics of the items and groups, by uid (`include: ['topics']`).
  topics: ReadonlyMap<string, KnowledgeTopic>;
  loading: boolean;
  loadingMore: boolean;
  error?: unknown;
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
};

// The learner's level on each item, and when it was learned, from the list's
// `assessmentItems` (one per item, by `knowledgeItemUid`). The list sends
// every item, learned or not: an item is learned only with an assessment at
// medium or high. When: the assessment's `createdAt`. An unknown level
// counts as none.
type ItemAssessment = { knowledgeItemUid: string; level?: string; createdAt?: string };
const LEVELS = new Set(['low', 'medium', 'high']);
function withAssessments(items: unknown, assessments: unknown): KnowledgeItem[] {
  const byItem = new Map(((assessments ?? []) as ItemAssessment[]).map(a => [a.knowledgeItemUid, a]));
  return ((items ?? []) as KnowledgeItem[]).map(item => {
    const assessment = byItem.get(item.uid);
    if (!assessment) return item;
    const level = assessment.level?.toLowerCase();
    return {
      ...item,
      level: level && LEVELS.has(level) ? (level as KnowledgeItem['level']) : undefined,
      learnedAt: assessment.createdAt ?? item.learnedAt,
    };
  });
}

export const isLearned = (item: KnowledgeItem) => item.level === 'medium' || item.level === 'high';

// The items the filter asks for, as the UI must pick them while the list
// sends every item: learned ones only, and with `learnedFrom` / `learnedTo`
// (a week, a month) those learned then.
function pickLearned(items: KnowledgeItem[], filter: KnowledgeItemsFilter): KnowledgeItem[] {
  const from = filter.learnedFrom ? Date.parse(filter.learnedFrom) : undefined;
  const to = filter.learnedTo ? Date.parse(filter.learnedTo) : undefined;
  return items.filter(item => {
    if (!isLearned(item)) return false;
    if (from === undefined && to === undefined) return true;
    const at = item.learnedAt ? Date.parse(item.learnedAt) : NaN;
    if (Number.isNaN(at)) return false;
    return (from === undefined || at >= from) && (to === undefined || at <= to);
  });
}

function withTopics(map: ReadonlyMap<string, KnowledgeTopic>, topics: unknown): ReadonlyMap<string, KnowledgeTopic> {
  const list = (topics ?? []) as KnowledgeTopic[];
  if (list.length === 0) return map;
  const next = new Map(map);
  for (const topic of list) next.set(topic.uid, topic);
  return next;
}

const NO_TOPICS: ReadonlyMap<string, KnowledgeTopic> = new Map();

// The learner's items for a filter, newest learned first, grouped by topic
// (the groups' counts are the totals, the items come a page at a time), with
// their topics.
// `pageSize`: items per page (a topic group on the subject page asks a few);
// `enabled` false: nothing loaded (yet); `learnedOnly` false: every item,
// learned or not, each with its level when it has an assessment (the
// subject page, which shows all a subject holds).
export function useKnowledgeItems(
  filter: KnowledgeItemsFilter,
  pageSize = ITEMS_PAGE_SIZE,
  enabled = true,
  learnedOnly = true,
): KnowledgeItems {
  const userUid = useLearnerUid();
  const filterKey = JSON.stringify(filter);
  const first = useCachedLoad(
    enabled && userUid ? `items:${userUid}:${filterKey}:${pageSize}` : undefined,
    () => unwrap(listUserKnowledgeItems({
      userUid: userUid!,
      groupBy: 'topic',
      include: ['topics'],
      query: { filter, sortBy: 'learnedAt', sort: 'DESC', limit: pageSize },
    }, {})).then(data => ({ ...data, items: withAssessments(data.items, data.assessmentItems) })),
  );

  // Pages after the first, for this filter only.
  const [more, setMore] = useState<{
    key: string;
    items: KnowledgeItem[];
    topics: ReadonlyMap<string, KnowledgeTopic>;
    next?: string;
    loading: boolean;
    error?: unknown;
  }>();
  const key = `${userUid}:${filterKey}:${pageSize}`;
  const extra = more?.key === key ? more : undefined;
  const next = extra ? extra.next : first.data?.next;

  const loadMore = useCallback(() => {
    if (!userUid || !next || extra?.loading) return;
    const base = extra ?? { key, items: [] as KnowledgeItem[], topics: NO_TOPICS };
    setMore({ ...base, key, next, loading: true, error: undefined });
    unwrap(listUserKnowledgeItems({
      userUid,
      groupBy: 'topic',
      include: ['topics'],
      query: { filter, sortBy: 'learnedAt', sort: 'DESC', limit: pageSize, offset: next },
    }, {}))
      .then(data => setMore(prev => prev?.key === key
        ? {
            key,
            items: [...prev.items, ...withAssessments(data.items, data.assessmentItems)],
            topics: withTopics(prev.topics, data.topics),
            next: data.next,
            loading: false,
          }
        : prev))
      .catch(error => setMore(prev => prev?.key === key ? { ...prev, loading: false, error } : prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `filter` follows `key`
  }, [userUid, key, next, extra]);

  const firstTopics = first.data?.topics;
  const extraTopics = extra?.topics;
  const topics = useMemo(
    () => withTopics(withTopics(NO_TOPICS, firstTopics), extraTopics ? [...extraTopics.values()] : undefined),
    [firstTopics, extraTopics],
  );

  const loaded = [...((first.data?.items ?? []) as KnowledgeItem[]), ...(extra?.items ?? [])];

  return {
    // Learned ones only (and in the filter's period): see pickLearned;
    // or all of them.
    items: learnedOnly ? pickLearned(loaded, filter) : loaded,
    loadedCount: loaded.length,
    groups: first.data?.groups ?? [],
    topics,
    loading: first.loading && !first.data,
    loadingMore: !!extra?.loading,
    error: first.error ?? extra?.error,
    hasMore: !!next,
    loadMore,
    reload: () => {
      setMore(undefined);
      first.reload();
    },
  };
}

// --- Targets -------------------------------------------------------------------

// A learner's target: learn the items on a book's page range within a time
// frame. The target itself, and apart (`include: ['progress']`) how it's
// going, which the backend counts (`total` items on the pages, `learned` of
// them, pace and status); its book too (`include: ['books']`), for its title
// and pages. Written out (domain.d.ts's TargetM resolves to `any` here, as
// KnowledgeItemM does).
export type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';
export type TargetDurationUnit = 'day' | 'week' | 'month';
export type TargetProgress = {
  targetUid: string;
  total: number;
  learned: number;
  pacePerDay: number;
  neededPerDay: number;
  status: TargetStatus;
};
export type TargetBookInfo = {
  uid: string;
  title?: string;
  pages?: { index: number }[];
};
export type LearningTarget = {
  uid: string;
  userUid: string;
  type: 'book';
  bookUid?: string;
  // 0-based positions in the book's pages (getCurrentPageIndex), not printed numbers.
  fromPageIndex?: number;
  toPageIndex?: number;
  duration: { value: number; unit: TargetDurationUnit };
  startAt: string;
  dueAt: string;
  timeZone: string;
  completedAt?: string;
  archived?: boolean;
  daysElapsed: number;
  daysLeft: number;
  // Joined here from the list's `targetProgresses` and `books`.
  progress?: TargetProgress;
  book?: TargetBookInfo;
};

const listTargetsService = createRestService<ListTargets>('listTargets', params => ({
  method: 'POST',
  path: '/api/listTargets',
  body: { params },
}));
const createTargetService = createRestService<CreateTarget>('createTarget', params => ({
  method: 'POST',
  path: '/api/createTarget',
  body: { params },
}));
const updateTargetService = createRestService<UpdateTarget>('updateTarget', params => ({
  method: 'POST',
  path: '/api/updateTarget',
  body: { params },
}));
const deleteTargetService = createRestService<DeleteTarget>('deleteTarget', params => ({
  method: 'POST',
  path: '/api/deleteTarget',
  body: { params },
}));

// Bumped by a create or delete, so every list of targets loads again.
let _targetsRevision = 0;
const _targetsListeners = new Set<() => void>();
function subscribeTargets(listener: () => void) {
  _targetsListeners.add(listener);
  return () => {
    _targetsListeners.delete(listener);
  };
}
function targetsChanged() {
  _targetsRevision += 1;
  _targetsListeners.forEach(listener => listener());
}

// The learner's targets that aren't archived (the backend's order), each
// with its progress and book.
export function useTargets(): Load<LearningTarget[]> {
  const userUid = useLearnerUid();
  const timeZone = learnerTimeZone();
  const revision = useSyncExternalStore(subscribeTargets, () => _targetsRevision);
  return useCachedLoad(
    userUid && `targets:${userUid}:${timeZone}:${revision}`,
    () => unwrap(listTargetsService({ userUid: userUid!, timeZone, include: ['books', 'progress'], query: { filter: { archived: false } } }, {}))
      .then(data => {
        const progress = new Map(((data.targetProgresses ?? []) as TargetProgress[]).map(p => [p.targetUid, p]));
        const books = new Map(((data.books ?? []) as TargetBookInfo[]).map(b => [b.uid, b]));
        return ((data.items ?? []) as LearningTarget[]).map(target => ({
          ...target,
          progress: progress.get(target.uid),
          book: target.bookUid ? books.get(target.bookUid) : undefined,
        }));
      }),
    userUid && `targets:${userUid}:${timeZone}`,
  );
}

// When a target of `value` units started now is due: the end of that day,
// in the device's time zone (as the backend's dueAt).
export function targetDueAt(start: Date, value: number, unit: TargetDurationUnit): Date {
  const due = new Date(start);
  if (unit === 'day') due.setDate(due.getDate() + value);
  else if (unit === 'week') due.setDate(due.getDate() + value * 7);
  else due.setMonth(due.getMonth() + value);
  due.setHours(23, 59, 59, 999);
  return due;
}

export type NewTarget = {
  bookUid: string;
  fromPageIndex: number;
  toPageIndex: number;
  duration: { value: number; unit: TargetDurationUnit };
};

export async function createTarget(profileUid: string, target: NewTarget): Promise<string> {
  const start = new Date();
  const data = await unwrap(createTargetService({
    profileUid,
    type: 'book',
    bookUid: target.bookUid,
    fromPageIndex: target.fromPageIndex,
    toPageIndex: target.toPageIndex,
    duration: target.duration,
    startAt: start.toISOString(),
    dueAt: targetDueAt(start, target.duration.value, target.duration.unit).toISOString(),
    timeZone: learnerTimeZone(),
  }, {}));
  targetsChanged();
  return data.uid;
}

export async function deleteTarget(uid: string): Promise<void> {
  await unwrap(deleteTargetService({ uid }, {}));
  targetsChanged();
}

export type TargetChanges = {
  fromPageIndex: number;
  toPageIndex: number;
  duration: { value: number; unit: TargetDurationUnit };
};

// Changes a target's pages or how long it runs: it keeps its start, its due
// date following (start + the new duration, the end of that day). Nothing
// changed (`NoChanges`) is no error.
export async function updateTarget(target: LearningTarget, changes: TargetChanges): Promise<void> {
  const dueAt = targetDueAt(new Date(target.startAt), changes.duration.value, changes.duration.unit);
  try {
    await unwrap(updateTargetService({
      uid: target.uid,
      fromPageIndex: changes.fromPageIndex,
      toPageIndex: changes.toPageIndex,
      duration: changes.duration,
      dueAt: dueAt.toISOString(),
      timeZone: learnerTimeZone(),
    }, {}));
  } catch (err) {
    if ((err as { code?: string })?.code !== 'NoChanges') throw err;
  }
  targetsChanged();
}

// --- Library -------------------------------------------------------------------

export type LibraryBook = ListMyBooks['Data']['items'][number];

// The learner's books (the active profile's), loaded once per learner and
// cached, as the other loads; `enabled` false: not yet (only once needed).
// The learner's books. `whileProcessing`: while one is still being processed
// (the server reading its PDF), the list is loaded again quietly, so its
// status and progress stay current (the web's home and the phone's did it
// each on their own).
export function useMyBooks(enabled = true, { whileProcessing = false }: { whileProcessing?: boolean } = {}): Load<LibraryBook[]> {
  const userUid = useLearnerUid();
  const books = useCachedLoad(
    enabled && userUid ? `library:${userUid}` : undefined,
    () => unwrap(listMyBooks({}, {})).then(data => data.items ?? []),
  );
  const processing = whileProcessing && (books.data ?? []).some(book => bookProcessingInfo(book).processing);
  const { refresh } = books;
  useEffect(() => {
    if (!processing) return;
    const timer = setInterval(refresh, BOOK_PROCESSING_POLL_MS);
    return () => clearInterval(timer);
  }, [processing, refresh]);
  return books;
}

// The learner's books by uid, for a book's title where only its uid is known
// (an item's `resourceUid` in the item view).
export function useLibraryTitles(enabled = true): ReadonlyMap<string, string> {
  const books = useMyBooks(enabled);
  return useMemo(
    () => new Map((books.data ?? []).filter(book => book.title).map(book => [book.uid, book.title!])),
    [books.data],
  );
}

// --- Practice sessions ------------------------------------------------------------

// Bumped when a session changes (started, answered, ended), so home's list
// loads again when it shows.
let _practicesRevision = 0;
const _practicesListeners = new Set<() => void>();
export function subscribePractices(listener: () => void) {
  _practicesListeners.add(listener);
  return () => {
    _practicesListeners.delete(listener);
  };
}
export const practicesRevision = () => _practicesRevision;
export function practicesChanged() {
  _practicesRevision += 1;
  _practicesListeners.forEach(listener => listener());
}

// The learner's latest sessions, newest first (home's practice section).
export function useRecentPractices(limit = 30): Load<PracticeSession[]> {
  const userUid = useLearnerUid();
  const revision = useSyncExternalStore(subscribePractices, () => _practicesRevision);
  return useCachedLoad(
    userUid && `practices:${userUid}:${limit}:${revision}`,
    () => listPractices(userUid!, {}, limit).then(page => page.items),
    userUid && `practices:${userUid}:${limit}`,
  );
}
