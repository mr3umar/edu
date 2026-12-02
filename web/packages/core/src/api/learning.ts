import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createRestService } from './rest/createRestService';
import { unwrap } from './auth';
import { listMyBooks } from './rest/services/books';
import { BOOK_PROCESSING_POLL_MS, bookProcessingInfo } from '../lib/bookStatus';
import { useLearnerUid } from './knowledge';
import type { CreateTarget, DeleteTarget, GetLearningHistory, GetTarget, GetLearningProgress, ListMyBooks, ListTargets, ListUserKnowledgeItems, UpdateTarget } from '../domain';
import { sameData } from '../lib/sameData';
import { itemPageIndexes, type KnowledgeItem, type KnowledgeTopic } from './knowledgeItem';
import { listPractices, type PracticeSession } from './practice';
import { bookSectionRanges } from '../lib/planScope';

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

// One request shared and kept as useCachedLoad keeps it (the same key): for
// a hook that asks for several at once (the plan wizard's books), so what it
// loads is there for the screens that ask for one (a book's page).
export function cachedRequest<T>(key: string, load: () => Promise<T>): Promise<T> {
  return loadOnce(key, load).then(loaded => {
    _cache.set(key, loaded);
    return loaded;
  });
}

export type Load<T> = {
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
export function useCachedLoad<T>(key: string | undefined, load: () => Promise<T>, cacheKey: string | undefined = key): Load<T> {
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

// A learner's target (a plan): learn the items in its scope within a time
// frame. The scope (docs/plan-wizard.md): a subject, one or more books, in
// one book its sections or a page range, and maybe only some topics. Apart
// (`include: ['progress']`) how it's going, which the backend counts over
// the scope (`total`, `learned`, pace and status). Its books come from the
// learner's library (listMyBooks, cached), not the list. Written out
// (domain.d.ts's TargetM resolves to `any` here, as KnowledgeItemM does).
export type TargetStatus = 'ahead' | 'onTrack' | 'behind' | 'overdue' | 'done';
export type TargetDurationUnit = 'day' | 'week' | 'month';
export type TargetScope = CreateTarget['Params']['scope'];
export type TargetBookScope = TargetScope['books'][number];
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
  // The learner's name for it (2026-11-07); none: named by its books (planTitle).
  title?: string | null;
  scope: TargetScope;
  duration: { value: number; unit: TargetDurationUnit };
  startAt: string;
  dueAt: string;
  timeZone: string;
  completedAt?: string;
  archived?: boolean;
  daysElapsed: number;
  daysLeft: number;
  // Joined here: its progress (`targetProgresses`) and its books (the library's).
  progress?: TargetProgress;
  books: TargetBookInfo[];
  // Worked out from the scope, for what shows one book's pages (the card's
  // page line, Continue reading): with one book, it, and its pages as
  // positions (0-based, not printed): its range, its sections' when they
  // follow each other, all of it when whole. Several books: none.
  bookUid?: string;
  book?: TargetBookInfo;
  fromPageIndex?: number;
  toPageIndex?: number;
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

// One book's part as positions: its range, its sections' when they follow
// each other, all of it when whole; undefined otherwise.
function partPositions(part: TargetBookScope, book: LibraryBook | undefined): { from: number; to: number } | undefined {
  if (part.fromPageIndex !== undefined && part.toPageIndex !== undefined) return { from: part.fromPageIndex, to: part.toPageIndex };
  if (!book) return undefined;
  if (part.sectionIndexes?.length) {
    const ranges = bookSectionRanges(book, part.sectionIndexes);
    return ranges.length === 1 ? ranges[0] : undefined;
  }
  const count = book.pages?.length ?? 0;
  return count ? { from: 0, to: count - 1 } : undefined;
}

// A plan made before the scope (2026-11-07) may come back without one, with
// its old one-book fields (bookUid, fromPageIndex, toPageIndex) instead:
// read as that book's page range (no subject known), so every plan has a
// scope from here on. With neither, an empty scope.
type ListedTarget = Omit<LearningTarget, 'books' | 'progress' | 'scope'> & { scope?: TargetScope };
function withScope(target: ListedTarget): ListedTarget & { scope: TargetScope } {
  if (target.scope?.books) return target as ListedTarget & { scope: TargetScope };
  const old = target as { bookUid?: string; fromPageIndex?: number; toPageIndex?: number };
  const books: TargetBookScope[] = old.bookUid
    ? [{ bookUid: old.bookUid, ...(old.fromPageIndex !== undefined && old.toPageIndex !== undefined && { fromPageIndex: old.fromPageIndex, toPageIndex: old.toPageIndex }) }]
    : [];
  return { ...target, scope: { subjectKey: target.scope?.subjectKey ?? '', books } };
}

// The learner's targets that aren't archived (the backend's order), each
// with its progress and its books.
export function useTargets(): Load<LearningTarget[]> {
  const userUid = useLearnerUid();
  const timeZone = learnerTimeZone();
  const revision = useSyncExternalStore(subscribeTargets, () => _targetsRevision);
  const library = useMyBooks();
  const listed = useCachedLoad(
    userUid && `targets:${userUid}:${timeZone}:${revision}`,
    () => unwrap(listTargetsService({ userUid: userUid!, timeZone, include: ['progress'], query: { filter: { archived: false } } }, {}))
      .then(data => {
        const progress = new Map(((data.targetProgresses ?? []) as TargetProgress[]).map(p => [p.targetUid, p]));
        return ((data.items ?? []) as ListedTarget[]).map(target => ({ ...target, progress: progress.get(target.uid) }));
      }),
    userUid && `targets:${userUid}:${timeZone}`,
  );
  const data = useMemo(() => {
    if (!listed.data) return undefined;
    const byUid = new Map((library.data ?? []).map(book => [book.uid, book]));
    return listed.data.map(target => joinTarget(target, byUid));
  }, [listed.data, library.data]);
  return { ...listed, data };
}

// A target as the app uses it: its scope (filled in for old ones), its books
// (from `byUid`: the library's, or a getTarget's own), and for one book its
// pages as positions.
function joinTarget(listedTarget: ListedTarget & { progress?: TargetProgress }, byUid: ReadonlyMap<string, LibraryBook>): LearningTarget {
  const target = withScope(listedTarget);
  const parts = target.scope.books;
  const books = parts.map(part => byUid.get(part.bookUid) ?? { uid: part.bookUid }) as TargetBookInfo[];
  if (parts.length !== 1) return { ...target, books };
  const at = partPositions(parts[0], byUid.get(parts[0].bookUid));
  return { ...target, books, bookUid: parts[0].bookUid, book: books[0], fromPageIndex: at?.from, toPageIndex: at?.to };
}

// --- One plan, with its milestones (the plan page) -------------------------------------

// A milestone: an island on the plan's trail (docs/plan-trail.md; the
// backend decides them: a section of a book, or a topic when the plan is two
// sections or fewer). Written out as the domain's.
export type TargetMilestone = GetTarget['Data'] extends { milestones?: (infer M)[] } ? M : never;

export type PlanPage = { target: LearningTarget; milestones: TargetMilestone[]; books: LibraryBook[] };

const getTargetService = createRestService<GetTarget>('getTarget', params => ({
  method: 'POST',
  path: '/api/getTarget',
  body: { params },
}));

// One plan with its progress, its books and its milestones (getTarget), as
// the plan page shows it. Asked again when a plan changes (the targets'
// revision) and when the page comes back (cached: what was shown stays
// while it loads).
export function usePlan(uid: string | undefined): Load<PlanPage> {
  const userUid = useLearnerUid();
  const timeZone = learnerTimeZone();
  const revision = useSyncExternalStore(subscribeTargets, () => _targetsRevision);
  return useCachedLoad(
    userUid && uid && `plan:${userUid}:${uid}:${timeZone}:${revision}`,
    () => unwrap(getTargetService({ uid: uid!, timeZone, include: ['progress', 'milestones'] }, {})).then(data => {
      const books = (data.books ?? []) as LibraryBook[];
      const byUid = new Map(books.map(book => [book.uid, book]));
      const target = joinTarget({ ...(data.item as ListedTarget), progress: data.targetProgress as TargetProgress | undefined }, byUid);
      return { target, milestones: (data.milestones ?? []) as TargetMilestone[], books };
    }),
    userUid && uid && `plan:${userUid}:${uid}:${timeZone}`,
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

// A plan's name: trimmed, at most this long; empty is none.
export const PLAN_TITLE_MAX = 60;
export const cleanPlanTitle = (title: string | null | undefined): string | undefined => title?.trim().slice(0, PLAN_TITLE_MAX) || undefined;

export type NewTarget = {
  title?: string;
  scope: TargetScope;
  duration: { value: number; unit: TargetDurationUnit };
};

export async function createTarget(profileUid: string, target: NewTarget): Promise<string> {
  const start = new Date();
  const data = await unwrap(createTargetService({
    profileUid,
    ...(cleanPlanTitle(target.title) && { title: cleanPlanTitle(target.title) }),
    scope: target.scope,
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

// A plan's new pages (one book's, as positions) or how long it runs. The
// scope is sent whole (updateTarget asks for it): its one book's part
// becomes the page range; no pages given, it stays as it is.
export type TargetChanges = {
  // Its name: a string to set, null to clear (named by its books again);
  // left out, unchanged.
  title?: string | null;
  fromPageIndex?: number;
  toPageIndex?: number;
  duration: { value: number; unit: TargetDurationUnit };
};

// Changes a target's pages or how long it runs: it keeps its start, its due
// date following (start + the new duration, the end of that day). Nothing
// changed (`NoChanges`) is no error.
export async function updateTarget(target: LearningTarget, changes: TargetChanges): Promise<void> {
  const dueAt = targetDueAt(new Date(target.startAt), changes.duration.value, changes.duration.unit);
  const pages = changes.fromPageIndex !== undefined && changes.toPageIndex !== undefined && target.scope.books.length === 1;
  const scope: TargetScope = pages
    ? { ...target.scope, books: [{ bookUid: target.scope.books[0].bookUid, fromPageIndex: changes.fromPageIndex, toPageIndex: changes.toPageIndex }] }
    : target.scope;
  try {
    await unwrap(updateTargetService({
      uid: target.uid,
      ...(changes.title !== undefined && { title: (cleanPlanTitle(changes.title) ?? null) as string | undefined }),
      scope,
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

// One book's plans (the book page's خططي): the plans list home loads,
// narrowed to the book, so the two share one request and cache.
export function useBookPlans(bookUid: string | undefined): Load<LearningTarget[]> {
  const targets = useTargets();
  const data = useMemo(() => targets.data?.filter(target => target.scope.books.some(part => part.bookUid === bookUid)), [targets.data, bookUid]);
  return { ...targets, data };
}

// One book's practice sessions (the book page's تماريني), the newest first:
// carried on and ended ones apart with homePractices (lib/practiceList).
export function useBookPractices(bookUid: string | undefined, limit = 20): Load<PracticeSession[]> {
  const userUid = useLearnerUid();
  const revision = useSyncExternalStore(subscribePractices, () => _practicesRevision);
  return useCachedLoad(
    userUid && bookUid && `bookPractices:${userUid}:${bookUid}:${limit}:${revision}`,
    () => listPractices(userUid!, { bookUid }, limit).then(page => page.items),
    userUid && bookUid && `bookPractices:${userUid}:${bookUid}:${limit}`,
  );
}

// The pages an item is on, for the item view's buttons (one per page, in
// book order): each with its number as printed in the book (the library's
// copy of the book), else its position counted from 1. `enabled` false: the
// library isn't asked for yet.
export type ItemPage = { pageIndex: number; label: string };
export function useItemPages(item: Pick<KnowledgeItem, 'pageReferences' | 'resourceUid'> | undefined, enabled = true): ItemPage[] {
  const books = useMyBooks(enabled && !!item?.resourceUid);
  return useMemo(() => {
    if (!item?.resourceUid) return [];
    const book = (books.data ?? []).find(b => b.uid === item.resourceUid);
    // The domain's book types resolve loosely here: the two fields read, written out.
    const pages: { index?: number; pageNumber?: string }[] = book?.pages ?? [];
    return itemPageIndexes(item).map(pageIndex => {
      const printed = pages.find(page => page.index === pageIndex)?.pageNumber ?? pages[pageIndex]?.pageNumber;
      return { pageIndex, label: printed || String(pageIndex + 1) };
    });
  }, [item, books.data]);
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
