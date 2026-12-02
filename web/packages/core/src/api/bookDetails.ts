import { useMemo } from 'react';
import { createRestService } from './rest/createRestService';
import { getBook } from './rest/services/books';
import { unwrap } from './auth';
import { averageProgress, refreshKnowledge, useLearnerUid, usePageKnowledge, useResourceSummary, withKnownLevel, type PageKnowledge, type PageKnowledgeItem } from './knowledge';
import { cachedRequest, useCachedLoad, type Load } from './learning';
import { itemPageIndexes, type KnowledgeLevel, type KnowledgeTopic } from './knowledgeItem';
import type { BookM, GetResourceAssessmentSummary } from '../domain';
import { sectionAt, sectionStarts, sortedSections } from '../lib/bookSections';

// The book page (docs/book-details.md): the book (getBook: its sections and
// pages) and what the learner knows of it (getResourceAssessmentSummary, with
// its topics and each topic's summary: count, learned, average level, worked
// out by the backend), put together as the page shows them: the sections in
// order, each with its pages and its topics (a topic's `sectionIndexes`),
// and the totals. Shared by every platform; the apps only draw it.

const getResourceAssessmentSummary = createRestService<GetResourceAssessmentSummary>('getResourceAssessmentSummary', params => ({
  method: 'POST',
  path: '/api/getResourceAssessmentSummary',
  body: { params },
}));

export type TopicSummary = {
  topicUid: string;
  itemsCount: number;
  learnedCount: number;
  // null: nothing in it started yet.
  averageLevel: KnowledgeLevel | null;
};

export type BookKnowledge = {
  items: PageKnowledgeItem[];
  topics: ReadonlyMap<string, KnowledgeTopic>;
  summaries: ReadonlyMap<string, TopicSummary>;
};

export type BookTopic = { topic: KnowledgeTopic; summary?: TopicSummary };

export type BookSection = {
  // The section's position in the book's sections (a topic's sectionIndexes).
  index: number;
  title: string;
  // Its pages as printed, first and last ("8", "41"); undefined when the
  // book doesn't say where it starts.
  fromPage?: string;
  toPage?: string;
  // Its first page's position in the book (opening the section in the
  // reader: ?at=); undefined as above.
  startIndex?: number;
  // Every topic in it, its children's included (practice, the topic page's
  // path); `ownTopics` its own only, and `children` its child sections, each
  // with its own topics (the book page shows them in the parent's card).
  topics: BookTopic[];
  ownTopics?: BookTopic[];
  children?: BookSection[];
};

export type BookDetails = {
  book: BookM;
  sections: BookSection[];
  // Topics no section claims (none listed, or a book without sections).
  otherTopics: BookTopic[];
  // Every section before child sections are folded in, each with its own
  // topics only (the panel's knowledge tab, "in this section").
  leafSections: BookSection[];
  // Every item of the book (with the learner's level), and how many are
  // learned (medium or high).
  items: PageKnowledgeItem[];
  total: number;
  learned: number;
};

// One book, as getBook gives it (cached per book: going back to the page
// shows it at once and loads again quietly).
const loadBook = (bookUid: string) => unwrap(getBook({ uid: bookUid }, {})).then(data => data.item as BookM);

export function useBook(bookUid: string | undefined): Load<BookM> {
  return useCachedLoad(bookUid && `book:${bookUid}`, () => loadBook(bookUid!));
}

// What the learner knows of a book: every item with its level, its topics,
// and each topic's summary.
const loadBookKnowledge = (userUid: string, bookUid: string): Promise<BookKnowledge> =>
  unwrap(getResourceAssessmentSummary({ userUid, resourceUid: bookUid, include: ['topics', 'topicSummaries'] }, {})).then(data => ({
    items: ((data.knowledgeItems ?? []) as PageKnowledgeItem[]).map(withKnownLevel),
    topics: new Map(((data.topics ?? []) as KnowledgeTopic[]).map(topic => [topic.uid, topic])),
    summaries: new Map(((data.topicSummaries ?? []) as TopicSummary[]).map(summary => [
      summary.topicUid,
      // The level as one of ours (the backend's may differ in case or spelling).
      { ...summary, averageLevel: withKnownLevel({ level: summary.averageLevel ?? undefined }).level ?? null },
    ])),
  }));

export function useBookKnowledge(bookUid: string | undefined): Load<BookKnowledge> {
  const userUid = useLearnerUid();
  return useCachedLoad(userUid && bookUid && `bookKnowledge:${userUid}:${bookUid}`, () => loadBookKnowledge(userUid!, bookUid!));
}

// Several books' details at once (the plan wizard: which subjects each book
// is in, its sections and topics), each book's two requests shared and
// cached with useBook and useBookKnowledge (its page then opens at once).
// A book that fails is left out; loading until all are back.
export function useBooksDetails(bookUids: readonly string[] | undefined): Load<BookDetails[]> {
  const userUid = useLearnerUid();
  const uids = bookUids ? [...bookUids].sort() : undefined;
  return useCachedLoad(
    userUid && uids && `booksDetails:${userUid}:${uids.join(',')}`,
    () =>
      Promise.all(uids!.map(uid =>
        Promise.all([
          cachedRequest(`book:${uid}`, () => loadBook(uid)),
          cachedRequest(`bookKnowledge:${userUid}:${uid}`, () => loadBookKnowledge(userUid!, uid)),
        ]).then(([book, knowledge]) => bookDetailsOf(book, knowledge), error => {
          console.warn('[plan] book left out', uid, error);
          return undefined;
        }),
      )).then(all => all.filter((details): details is BookDetails => !!details)),
  );
}

// The page's data, once both are in: one Load, loading until both are back,
// failing if either does (Try again loads both again).
export function useBookDetails(bookUid: string | undefined): Load<BookDetails> {
  const book = useBook(bookUid);
  const knowledge = useBookKnowledge(bookUid);
  const data = useMemo(
    () => (book.data && knowledge.data ? bookDetailsOf(book.data, knowledge.data) : undefined),
    [book.data, knowledge.data],
  );
  const { reload: reloadBook, refresh: refreshBook } = book;
  const { reload: reloadKnowledge, refresh: refreshKnowledge } = knowledge;
  return {
    data,
    loading: book.loading || knowledge.loading,
    error: data ? undefined : book.error ?? knowledge.error,
    reload: () => {
      reloadBook();
      reloadKnowledge();
    },
    refresh: () => {
      refreshBook();
      refreshKnowledge();
    },
  };
}

const byOrder = (a: BookTopic, b: BookTopic) =>
  (a.topic.order ?? Number.MAX_SAFE_INTEGER) - (b.topic.order ?? Number.MAX_SAFE_INTEGER) || a.topic.name.localeCompare(b.topic.name);

// Child sections folded into their top-level section (`parentSectionIndex`,
// 2026-11-06): a top-level section lists its own topics then its children's
// (in book order, each once), and spans from its first page (its own or a
// child's) to just before the next top-level section. The parent's number is
// a section's `index`; a loop or a missing parent: top level.
function rollUp(sorted: ReturnType<typeof sortedSections>, all: BookSection[], pageCount: number, printed: (pageIndex: number) => string): BookSection[] {
  const parents = sorted.map(section => (section as { parentSectionIndex?: number }).parentSectionIndex);
  if (parents.every(parent => parent === undefined || parent === null)) return all;
  const byIndex = new Map(all.map((section, i) => [section.index, i]));
  // The parent's number is its `index` (confirmed, 2026-11-07).
  const parentPos = (i: number): number | undefined => {
    const parent = parents[i];
    if (parent === undefined || parent === null) return undefined;
    const pos = byIndex.get(parent);
    return pos === i ? undefined : pos;
  };
  const rootOf = (i: number): number => {
    const seen = new Set<number>();
    let at = i;
    for (let up = parentPos(at); up !== undefined && !seen.has(up); up = parentPos(at)) {
      seen.add(at);
      at = up;
    }
    return at;
  };
  const roots: { at: number; members: number[] }[] = [];
  const byRoot = new Map<number, { at: number; members: number[] }>();
  all.forEach((_, i) => {
    const root = rootOf(i);
    let group = byRoot.get(root);
    if (!group) {
      group = { at: root, members: [] };
      byRoot.set(root, group);
      roots.push(group);
    }
    group.members.push(i);
  });
  // Top-level sections in book order (the first member's position).
  roots.sort((a, b) => Math.min(...a.members) - Math.min(...b.members));
  const startOf = (group: { members: number[] }) => {
    const starts = group.members.map(i => all[i].startIndex).filter((v): v is number => v !== undefined);
    return starts.length ? Math.min(...starts) : undefined;
  };
  const groupStarts = roots.map(startOf);
  return roots.map((group, g) => {
    const root = all[group.at];
    const start = groupStarts[g];
    const later = groupStarts.filter((v): v is number => v !== undefined && start !== undefined && v > start);
    const end = start === undefined ? undefined : (later.length ? Math.min(...later) : pageCount) - 1;
    const seen = new Set<string>();
    const topics: BookTopic[] = [];
    const childPositions = group.members.filter(m => m !== group.at).sort((a, b) => a - b);
    for (const i of [group.at, ...childPositions]) {
      for (const entry of all[i].topics) {
        if (seen.has(entry.topic.uid)) continue;
        seen.add(entry.topic.uid);
        topics.push(entry);
      }
    }
    // Its children as they are (their own pages and topics), every one: each
    // is a line that opens the book there, topics or not.
    const children = childPositions.map(i => all[i]);
    return {
      index: root.index,
      title: root.title,
      fromPage: start === undefined ? undefined : printed(start),
      toPage: end === undefined || start === undefined || end < start ? undefined : printed(end),
      startIndex: start,
      topics,
      ownTopics: root.topics,
      children,
    };
  });
}

export function bookDetailsOf(book: BookM, knowledge: BookKnowledge): BookDetails {
  const sorted = sortedSections(book);
  const starts = sectionStarts(book, sorted);
  const pages = (book.pages ?? []) as { pageNumber?: string }[];
  const printed = (pageIndex: number) => pages[pageIndex]?.pageNumber || String(pageIndex + 1);

  // Each section's pages: from where it starts to just before the next one.
  const startList = sorted.map(section => starts.get(section.id)).filter((start): start is number => start !== undefined).sort((a, b) => a - b);
  const sections: BookSection[] = sorted.map(section => {
    const start = starts.get(section.id);
    const next = start === undefined ? undefined : startList.find(other => other > start);
    const end = start === undefined ? undefined : (next ?? pages.length) - 1;
    return {
      index: section.index,
      title: section.title?.trim() || '',
      fromPage: start === undefined ? undefined : printed(start),
      toPage: end === undefined || end < (start ?? 0) ? undefined : printed(end),
      startIndex: start,
      topics: [],
    };
  });
  // Which sections a topic is in: its `sectionIndexes` are the sections'
  // `index` (confirmed by the backend, 2026-11-07). A topic without any goes
  // where its items' pages are (the section most of its items' first page is in).
  const byIndex = new Map(sections.map(section => [section.index, section]));
  const topics = [...knowledge.topics.values()];
  const listed = (indexes: number[] | undefined) => (indexes ?? []).map(n => byIndex.get(n)).filter((s): s is BookSection => !!s);

  const sectionsByPage = (topic: KnowledgeTopic): BookSection[] => {
    const votes = new Map<BookSection, number>();
    for (const item of knowledge.items) {
      if (item.topicUid !== topic.uid) continue;
      const first = Math.min(...(item.pageReferences ?? []).map(ref => ref.pageIndex), Number.MAX_SAFE_INTEGER);
      if (first === Number.MAX_SAFE_INTEGER) continue;
      const at = sectionAt(sorted, starts, first);
      const home = at && sections.find(section => section.index === at.index);
      if (home) votes.set(home, (votes.get(home) ?? 0) + 1);
    }
    const best = [...votes.entries()].sort((x, y) => y[1] - x[1])[0];
    return best ? [best[0]] : [];
  };

  // A topic the backend sent no summary for: its counts from the book's
  // items (how many, how many learned); its average level unknown.
  const countedSummary = (topicUid: string): TopicSummary | undefined => {
    const items = knowledge.items.filter(item => item.topicUid === topicUid);
    if (!items.length) return undefined;
    return {
      topicUid,
      itemsCount: items.length,
      learnedCount: items.filter(item => item.level === 'medium' || item.level === 'high').length,
      averageLevel: null,
    };
  };

  const otherTopics: BookTopic[] = [];
  for (const topic of topics) {
    const entry: BookTopic = { topic, summary: knowledge.summaries.get(topic.uid) ?? countedSummary(topic.uid) };
    let homes = listed(topic.sectionIndexes);
    if (homes.length === 0 && sections.length) homes = sectionsByPage(topic);
    if (homes.length === 0) otherTopics.push(entry);
    for (const home of homes) home.topics.push(entry);
  }
  for (const section of sections) section.topics.sort(byOrder);
  otherTopics.sort(byOrder);

  const items = knowledge.items;
  return {
    book,
    // Every section, topics or not (its pages open the book there).
    sections: rollUp(sorted, sections, pages.length, printed),
    leafSections: sections,
    otherTopics,
    items,
    total: items.length,
    learned: items.filter(item => item.level === 'medium' || item.level === 'high').length,
  };
}

// --- The book's items page --------------------------------------------------

// Its filters: a type (any when none) and a level ('none': not started).
export type BookItemFilter = { type?: string; level?: KnowledgeLevel | 'none' };

// The types the book's items have, in a fixed order (unknown ones last, as met).
const TYPE_ORDER = ['term', 'concept', 'formula', 'rule', 'skill', 'process'];
export function bookItemTypes(items: PageKnowledgeItem[]): string[] {
  const present = [...new Set(items.map(item => item.type).filter(Boolean))];
  return present.sort((a, b) => {
    const ia = TYPE_ORDER.indexOf(a);
    const ib = TYPE_ORDER.indexOf(b);
    return (ia < 0 ? TYPE_ORDER.length : ia) - (ib < 0 ? TYPE_ORDER.length : ib);
  });
}

export function matchesFilter(item: PageKnowledgeItem, filter: BookItemFilter): boolean {
  if (filter.type && item.type !== filter.type) return false;
  if (filter.level === 'none') return !item.level;
  if (filter.level && item.level !== filter.level) return false;
  return true;
}

export type BookItemGroup = {
  topic: KnowledgeTopic;
  // The section it's listed under first (none for an unclaimed topic).
  sectionTitle?: string;
  summary?: TopicSummary;
  items: PageKnowledgeItem[];
};

// The items that pass the filter, a group per topic, in the book's order (its
// sections', then the unclaimed topics'); within a topic, by the first page
// it's on. Topics with nothing left are left out; every item shows (no
// paging: one request has the whole book).
export function bookItemGroups(details: BookDetails, filter: BookItemFilter): BookItemGroup[] {
  const firstPage = (item: PageKnowledgeItem) => Math.min(...(item.pageReferences ?? []).map(ref => ref.pageIndex), Number.MAX_SAFE_INTEGER);
  const byTopic = new Map<string, PageKnowledgeItem[]>();
  for (const item of details.items) {
    if (!item.topicUid || !matchesFilter(item, filter)) continue;
    const list = byTopic.get(item.topicUid);
    if (list) list.push(item);
    else byTopic.set(item.topicUid, [item]);
  }
  const ordered: { entry: BookTopic; sectionTitle?: string }[] = [];
  const seen = new Set<string>();
  for (const section of details.sections) {
    for (const entry of section.topics) {
      if (seen.has(entry.topic.uid)) continue;
      seen.add(entry.topic.uid);
      ordered.push({ entry, sectionTitle: section.title || undefined });
    }
  }
  for (const entry of details.otherTopics) if (!seen.has(entry.topic.uid)) ordered.push({ entry });
  return ordered
    .map(({ entry, sectionTitle }) => ({
      topic: entry.topic,
      sectionTitle,
      summary: entry.summary,
      items: (byTopic.get(entry.topic.uid) ?? []).sort((a, b) => firstPage(a) - firstPage(b)),
    }))
    .filter(group => group.items.length > 0);
}

// --- A topic's page -------------------------------------------------------------

export type BookTopicPage = {
  topic: KnowledgeTopic;
  summary?: TopicSummary;
  // The sections it's in, in book order (none: unclaimed).
  sectionTitles: string[];
  // Its items (every one, before filters), and those that pass the filter,
  // by the first page they're on.
  all: PageKnowledgeItem[];
  items: PageKnowledgeItem[];
  // The pages its items are on, in book order, each with its printed number
  // (the page's own, else its position + 1): the topic page's page buttons.
  pages: { pageIndex: number; label: string }[];
};

// One topic of the book, for its page; undefined when the book has no such
// topic (a stale link).
export function bookTopicPage(details: BookDetails, topicUid: string, filter: BookItemFilter): BookTopicPage | undefined {
  let found: BookTopic | undefined;
  const sectionTitles: string[] = [];
  for (const section of details.sections) {
    const entry = section.topics.find(candidate => candidate.topic.uid === topicUid);
    if (!entry) continue;
    found = entry;
    if (section.title) sectionTitles.push(section.title);
  }
  found ??= details.otherTopics.find(candidate => candidate.topic.uid === topicUid);
  if (!found) return undefined;
  const firstPage = (item: PageKnowledgeItem) => Math.min(...(item.pageReferences ?? []).map(ref => ref.pageIndex), Number.MAX_SAFE_INTEGER);
  const all = details.items.filter(item => item.topicUid === topicUid).sort((a, b) => firstPage(a) - firstPage(b));
  const pages = topicPages(all, pageLabelOf(details.book));
  return { topic: found.topic, summary: found.summary, sectionTitles, all, items: all.filter(item => matchesFilter(item, filter)), pages };
}

// A section's items learned of all, its topics' summed (its children's
// included): the contents' section line ("12/40" and its gem, as a topic's).
export function sectionCounts(section: Pick<BookSection, 'topics'>): { learned: number; total: number } {
  let learned = 0;
  let total = 0;
  for (const entry of section.topics) {
    learned += entry.summary?.learnedCount ?? 0;
    total += entry.summary?.itemsCount ?? 0;
  }
  return { learned, total };
}

// The pages a topic's items are on, in book order, each with its printed
// number (the topic page's Pages, the panel's knowledge tab).
export type TopicPage = { pageIndex: number; label: string };
export function pageLabelOf(book: { pages?: unknown } | undefined): (pageIndex: number) => string {
  const pages = (book?.pages ?? []) as { pageNumber?: string | null }[];
  return pageIndex => pages[pageIndex]?.pageNumber || String(pageIndex + 1);
}
export function topicPages(items: readonly Pick<PageKnowledgeItem, 'pageReferences'>[], label: (pageIndex: number) => string): TopicPage[] {
  return [...new Set(items.flatMap(item => itemPageIndexes(item)))]
    .sort((a, b) => a - b)
    .map(pageIndex => ({ pageIndex, label: label(pageIndex) }));
}

// --- The panel's knowledge tab: what's in the open page's section ---------------

// The items of the section the open page is in (the most specific one: a
// sub-section when the page is in one), grouped by topic in the section's
// order; a sub-section with no topics of its own: its top-level section's.
// A book without sections, or a page in none with topics: the page's own items
// (usePageKnowledge). Same shape as the page's, with the section's title.
export function useSectionKnowledge(bookUid: string | undefined, pageIndex: number | undefined): PageKnowledge | undefined {
  const { userUid, summary } = useResourceSummary(bookUid);
  const book = useBook(bookUid);
  const page = usePageKnowledge(bookUid, pageIndex);
  return useMemo(() => {
    if (!summary || !userUid || !bookUid || pageIndex === undefined || !book.data) return page;
    // Its pages' printed numbers (a topic's pages in the tab).
    const pageLabel = pageLabelOf(book.data);
    const details = bookDetailsOf(book.data, { items: summary.items, topics: summary.topics, summaries: new Map() });
    const sorted = sortedSections(book.data);
    const at = sectionAt(sorted, sectionStarts(book.data, sorted), pageIndex);
    if (!at) return page && { ...page, pageLabel };
    const leaf = details.leafSections.find(section => section.index === at.index);
    const root = details.sections.find(section => section.index === at.index || section.children?.some(child => child.index === at.index));
    const placeTitle = (leaf?.title || root?.title) || undefined;
    const sectionIndex = root?.index;
    const pageWithPlace = page ? { ...page, placeTitle, pageLabel, sectionIndex } : page;
    const holder = leaf?.topics.length ? leaf : root;
    if (!holder?.topics.length) return pageWithPlace;
    const order = holder.topics.map(entry => entry.topic.uid);
    const inSection = new Set(order);
    const items = summary.items.filter(item => !!item.topicUid && inSection.has(item.topicUid));
    if (!items.length) return pageWithPlace;
    return {
      placeTitle,
      pageLabel,
      sectionIndex,
      items,
      topics: summary.topics,
      total: items.length,
      progress: averageProgress(items),
      refresh: () => void refreshKnowledge(userUid, bookUid),
      sectionTitle: (leaf?.topics.length ? leaf.title : root?.title) || undefined,
      topicOrder: order,
    };
  }, [summary, userUid, bookUid, pageIndex, book.data, page]);
}

// A topic's (or any group's) progress as the gem shows it (docs/gems.md,
// docs/book-details.md): nothing learned yet an outline ('empty'), some
// learned half filled ('half'), every item learned full ('full'). Learned:
// medium or high, the backend's count.
export type GemFill = 'empty' | 'half' | 'full';
export function gemFill(learned: number, total: number): GemFill {
  if (total <= 0 || learned <= 0) return 'empty';
  return learned >= total ? 'full' : 'half';
}

// An item's own gem, its level shown exactly (2026-11-12): not started or
// low a faint outline, medium its coloured outline, high full.
export function itemGemFill(level: KnowledgeLevel | null | undefined): GemFill {
  return level === 'high' ? 'full' : level === 'medium' ? 'half' : 'empty';
}

// How many items are at each level (the headers' level bar), not started apart.
export type LevelCounts = { high: number; medium: number; low: number; none: number };
export function levelCounts(items: readonly { level?: KnowledgeLevel }[]): LevelCounts {
  const counts: LevelCounts = { high: 0, medium: 0, low: 0, none: 0 };
  for (const item of items) counts[item.level ?? 'none'] += 1;
  return counts;
}

// The reader's knowledge gem (its top bar's, every platform): the section's
// items as every gem shows them, learned being medium or high (gemFill).
export function knowledgeGemFill(items: readonly { level?: KnowledgeLevel }[] | undefined): GemFill | undefined {
  if (!items) return undefined;
  const counts = levelCounts(items);
  return gemFill(counts.medium + counts.high, items.length);
}

// The level filter's choices (every platform), in order: mastered to not started.
export const ITEM_FILTER_LEVELS: (KnowledgeLevel | 'none')[] = ['high', 'medium', 'low', 'none'];
