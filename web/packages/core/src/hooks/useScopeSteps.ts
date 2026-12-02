import { useMemo, useState } from 'react';
import { useBooksDetails, type BookDetails } from '../api/bookDetails';
import { useLearningProgress, useMyBooks, type TargetScope } from '../api/learning';
import { useSubjects } from '../api/subjects';
import type { AppLang } from '../lang';
import { PLAN_WORDS } from '../lib/planWords';
import {
  bookSubjects, pageCount, partRanges, printedPage, rangesPages, scopeCounts, scopeItems, scopeSections, scopeTopicGroups, topicKey,
  type BookPart, type PageRange, type ScopeSection,
} from '../lib/planScope';

// What a new plan or practice session covers, a step at a time
// (docs/plan-wizard.md), for every platform: the subject, its books (one or
// more), in one book its sections or a page range, then the topics in that.
// The plan wizard (usePlanWizard) and the practice wizard (usePracticeWizard)
// put their own steps around these. Where it starts depends on where it's
// opened: home (the subject), a subject's page (its books), a book's page
// (its sections), a topic's page (that topic picked, the whole book).
// `scope`: the plan's (TargetScope) and practice's (PracticeScope) shape:
// the subject, the books (several: each whole; one: its sections or its
// page range, none: whole), and the topics when some are left out.

export type ScopeStep = 'subject' | 'books' | 'sections' | 'topics';
// The topics step: hidden for now (the user, 2026-11-30: may be used later), every topic in the scope taken (a topic's
// or a sub-section's own picks still apply); kept in code. Off, a section's entry starts at the sections, that one picked.
export const SCOPE_TOPICS_STEP = false;
// The subject step: hidden for now (the user, 2026-11-30); kept in code. Off, the books step lists every ready book and
// the subject is the one the picked books are mostly in (each book's main subject: bookSubjects).
export const SCOPE_SUBJECT_STEP = false;
export const SCOPE_STEPS: ScopeStep[] = (['subject', 'books', 'sections', 'topics'] as ScopeStep[])
  .filter(step => (step !== 'subject' || SCOPE_SUBJECT_STEP) && (step !== 'topics' || SCOPE_TOPICS_STEP));

export type ScopeEntry =
  | { from: 'home' }
  | { from: 'subject'; subjectKey: string }
  | { from: 'book'; bookUid: string }
  | { from: 'topic'; bookUid: string; topicUid: string }
  // The reader's open section (the panel's + menu): its book and section
  // settled, straight to its topics (`topicUids` picked: the sub-section's
  // when the page is in one), to filter.
  | { from: 'section'; bookUid: string; sectionIndex: number; topicUids?: string[] };

// `enabled` false: nothing to pick (a practice on a plan or given items).
export function useScopeSteps({ entry, lang, enabled = true }: { entry: ScopeEntry; lang: AppLang; enabled?: boolean }) {
  const w = PLAN_WORDS[lang];
  const subjects = useSubjects();
  const progress = useLearningProgress();
  const fixedBook = entry.from === 'book' || entry.from === 'topic' || entry.from === 'section' ? entry.bookUid : undefined;
  const fixedSubject = entry.from === 'subject' ? entry.subjectKey : undefined;

  // The library's books that are ready (from home or a subject), or the one book.
  const library = useMyBooks(enabled && !fixedBook);
  const readyUids = useMemo(
    () => (!enabled ? undefined : fixedBook ? [fixedBook] : library.data?.filter(book => book.status === 'completed' || book.pages?.length).map(book => book.uid)),
    [enabled, fixedBook, library.data],
  );
  const loaded = useBooksDetails(readyUids);
  const all = useMemo(() => loaded.data ?? [], [loaded.data]);
  const byUid = useMemo(() => new Map(all.map(details => [details.book.uid, details])), [all]);
  const loading = enabled && ((!fixedBook && library.loading && !library.data) || (loaded.loading && !loaded.data));
  const error = enabled ? library.error ?? loaded.error : undefined;

  // --- Picks -----------------------------------------------------------------
  const firstStep: ScopeStep = entry.from === 'section' ? (SCOPE_TOPICS_STEP ? 'topics' : 'sections') : fixedBook ? 'sections' : fixedSubject || !SCOPE_SUBJECT_STEP ? 'books' : 'subject';
  const [chosenSubject, setSubject] = useState<string | undefined>(fixedSubject);
  const [chosenBooks, setBooks] = useState<string[]>();
  const [sectionIndexes, setSectionIndexes] = useState<number[]>(() => (entry.from === 'section' ? [entry.sectionIndex] : []));
  const [byPages, setByPages] = useState(false);
  const [fromText, setFromText] = useState<string>();
  const [toText, setToText] = useState<string>();
  // Topics picked, by book (topicKey); undefined: all in the scope. A
  // topic's page starts with that one.
  const [picked, setPicked] = useState<ReadonlySet<string> | undefined>(() =>
    entry.from === 'topic' ? new Set([topicKey(entry.bookUid, entry.topicUid)])
    : entry.from === 'section' && entry.topicUids?.length ? new Set(entry.topicUids.map(uid => topicKey(entry.bookUid, uid)))
    : undefined,
  );
  // (what it opened with: a pick since is a change, the wizards' `dirty`)
  const [opened] = useState(() => ({ sectionIndexes, picked }));
  const picksChanged = chosenSubject !== fixedSubject || chosenBooks !== undefined || sectionIndexes !== opened.sectionIndexes
    || byPages || fromText !== undefined || toText !== undefined || picked !== opened.picked;

  // --- Subjects --------------------------------------------------------------
  const subjectOrder = (key: string) => subjects.byKey.get(key.toLowerCase())?.order ?? Number.MAX_SAFE_INTEGER;
  const subjectRows = useMemo(() => {
    const keys = new Set(all.flatMap(bookSubjects));
    return [...keys]
      .sort((a, b) => subjectOrder(a) - subjectOrder(b) || a.localeCompare(b))
      .map(key => ({ subjectKey: key, learned: progress.data?.subjects.find(s => s.subjectKey === key)?.learned ?? 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subjectOrder follows subjects
  }, [all, subjects, progress.data]);
  // Given (a subject's page), else from a book or topic: the book's main subject; alone: that one.
  const fixedDetails = fixedBook ? byUid.get(fixedBook) : undefined;
  // A topic's page: the topic's own subject.
  const topicSubject = entry.from === 'topic' && fixedDetails
    ? [...fixedDetails.sections.flatMap(section => section.topics), ...fixedDetails.otherTopics].find(e => e.topic.uid === entry.topicUid)?.topic.subjectKey
    : undefined;
  const givenSubject = chosenSubject
    ?? topicSubject
    ?? (fixedDetails ? bookSubjects(fixedDetails)[0] : undefined)
    ?? (subjectRows.length === 1 ? subjectRows[0].subjectKey : undefined);

  // --- Books -----------------------------------------------------------------
  // The books to pick from: the subject's; with no subject step (and none given), every ready one.
  const everyBook = !SCOPE_SUBJECT_STEP && !fixedSubject;
  const subjectBooks = useMemo(
    () => (everyBook ? all : givenSubject ? all.filter(details => bookSubjects(details).includes(givenSubject)) : []),
    [all, givenSubject, everyBook],
  );
  const bookUids = fixedBook ? [fixedBook] : chosenBooks ?? (subjectBooks.length === 1 ? [subjectBooks[0].book.uid] : []);
  const books = bookUids.map(uid => byUid.get(uid)).filter((d): d is BookDetails => !!d);
  // No subject step: the subject the picked books are mostly in (a topic's own, from its page); else the given one.
  const mainOfBooks = (() => {
    const tally = new Map<string, number>();
    for (const details of books) {
      const key = bookSubjects(details)[0];
      if (key) tally.set(key, (tally.get(key) ?? 0) + 1);
    }
    return [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
  })();
  const subjectKey = everyBook ? topicSubject ?? mainOfBooks ?? givenSubject : givenSubject;
  const single = books.length === 1 ? books[0] : undefined;
  const bookRows = subjectBooks.map(details => ({
    uid: details.book.uid,
    title: details.book.title || '',
    thumbnailUrl: details.book.thumbnailUrl,
    pages: pageCount(details),
    ...(() => {
      // Its items in the subject, and how many of them are learned (the gem's fill).
      const rowSubject = everyBook ? bookSubjects(details)[0] : subjectKey;
      const items = rowSubject ? scopeItems(details, rowSubject, partRanges(details, { kind: 'whole' }), true) : [];
      return { items: items.length, learned: items.filter(item => item.level === 'medium' || item.level === 'high').length };
    })(),
    picked: bookUids.includes(details.book.uid),
  }));

  // --- One book's sections or pages --------------------------------------------
  const sections: ScopeSection[] = useMemo(() => (single ? scopeSections(single) : []), [single]);
  // A book without sections goes by pages.
  const pagesMode = byPages || (!!single && sections.length === 0);
  const pagePrinted = (index: number) => (single ? printedPage(single, index) : String(index + 1));
  const positionOf = (text: string | undefined) => {
    if (!single || text === undefined) return -1;
    const pages = (single.book.pages ?? []) as { pageNumber?: string | null }[];
    const t = text.trim();
    const at = pages.findIndex((page, i) => (page?.pageNumber || String(i + 1)) === t);
    return at;
  };
  const lastPage = single ? pageCount(single) - 1 : 0;
  const fromShown = fromText ?? (single && lastPage >= 0 ? pagePrinted(0) : '');
  const toShown = toText ?? (single && lastPage >= 0 ? pagePrinted(lastPage) : '');
  const fromPos = positionOf(fromShown);
  const toPos = positionOf(toShown);
  const pageProblem = !pagesMode || !single
    ? undefined
    : fromPos < 0 ? w.noPage(fromShown) : toPos < 0 ? w.noPage(toShown) : fromPos > toPos ? w.badRange : undefined;
  const stepPage = (which: 'from' | 'to', by: number) => {
    const at = which === 'from' ? fromPos : toPos;
    const next = Math.max(0, Math.min(lastPage, (at < 0 ? 0 : at) + by));
    (which === 'from' ? setFromText : setToText)(pagePrinted(next));
    setPicked(undefined);
  };
  const sectionAtPage = (pos: number) => [...sections].reverse().find(section => section.from <= pos);

  // From a topic's page, the whole book until sections or pages are picked.
  const part: BookPart | undefined = !single
    ? undefined
    : pagesMode
      ? (pageProblem ? undefined : { kind: 'pages', from: fromPos, to: toPos })
      : sectionIndexes.length
        ? { kind: 'sections', indexes: sectionIndexes }
        : entry.from === 'topic' ? { kind: 'whole' } : undefined;

  // --- The scope's items and topics ----------------------------------------------
  const scoped = useMemo(() => {
    if (!subjectKey) return [];
    if (books.length > 1) return books.map(details => ({ details, bookUid: details.book.uid, ranges: partRanges(details, { kind: 'whole' }), items: scopeItems(details, subjectKey, partRanges(details, { kind: 'whole' }), true) }));
    if (!single || !part) return [];
    const ranges = partRanges(single, part);
    return [{ details: single, bookUid: single.book.uid, ranges, items: scopeItems(single, subjectKey, ranges, part.kind === 'whole') }];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- books and part follow the picks below
  }, [subjectKey, bookUids.join(','), single, part?.kind, sectionIndexes.join(','), fromPos, toPos]);
  const topicGroups = useMemo(() => scopeTopicGroups(scoped), [scoped]);
  const allKeys = useMemo(() => topicGroups.flatMap(g => g.topics.map(t => topicKey(g.bookUid, t.topic.uid))), [topicGroups]);
  // Picks no longer in the scope don't count; all of them picked is "all".
  const pickedNow = picked && new Set(allKeys.filter(key => picked.has(key)));
  const allPicked = !pickedNow || allKeys.every(key => pickedNow.has(key));
  const effective = allPicked ? undefined : pickedNow;
  const isPicked = (bookUid: string, topicUid: string) => !pickedNow || pickedNow.has(topicKey(bookUid, topicUid));
  const groupState = (group: (typeof topicGroups)[number]): 'on' | 'part' | 'off' => {
    const n = group.topics.filter(t => isPicked(group.bookUid, t.topic.uid)).length;
    return n === 0 ? 'off' : n === group.topics.length ? 'on' : 'part';
  };
  const groupCount = (group: (typeof topicGroups)[number]) => group.topics.filter(t => isPicked(group.bookUid, t.topic.uid)).length;
  const toggleTopic = (bookUid: string, topicUid: string) => {
    const next = new Set(pickedNow ?? allKeys);
    const key = topicKey(bookUid, topicUid);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setPicked(next);
  };
  const toggleGroup = (group: (typeof topicGroups)[number]) => {
    const next = new Set(pickedNow ?? allKeys);
    const on = groupState(group) === 'on';
    for (const t of group.topics) {
      const key = topicKey(group.bookUid, t.topic.uid);
      if (on) next.delete(key);
      else next.add(key);
    }
    setPicked(next);
  };
  const counts = scopeCounts(scoped, effective);
  const ranges: PageRange[] = scoped[0]?.ranges ?? [];


  const chooseSubject = (key: string) => {
    if (key === subjectKey && chosenSubject) return;
    setSubject(key);
    setBooks(undefined);
    setSectionIndexes([]);
    setPicked(undefined);
  };
  const toggleBook = (uid: string) => {
    const now = new Set(bookUids);
    if (now.has(uid)) now.delete(uid);
    else now.add(uid);
    setBooks(subjectBooks.map(d => d.book.uid).filter(u => now.has(u)));
    setSectionIndexes([]);
    setFromText(undefined);
    setToText(undefined);
    setPicked(undefined);
  };
  const pickAllBooks = () => {
    setBooks(subjectBooks.map(d => d.book.uid));
    setPicked(undefined);
  };
  const toggleSection = (index: number) => {
    setSectionIndexes(now => (now.includes(index) ? now.filter(i => i !== index) : [...now, index]));
    setPicked(undefined);
  };
  const setPagesMode = (on: boolean) => {
    setByPages(on);
    setPicked(undefined);
    // From the sections picked, their pages to start with.
    if (on && single && sectionIndexes.length) {
      const r = partRanges(single, { kind: 'sections', indexes: sectionIndexes });
      if (r.length) {
        setFromText(pagePrinted(r[0].from));
        setToText(pagePrinted(r[r.length - 1].to));
      }
    }
  };

  // --- What it covers ---------------------------------------------------------
  const scope: TargetScope | undefined = !subjectKey || !books.length
    ? undefined
    : books.length > 1
      ? { subjectKey, books: books.map(details => ({ bookUid: details.book.uid })) }
      : !part
        ? undefined
        : {
            subjectKey,
            books: [part.kind === 'pages'
              ? { bookUid: books[0].book.uid, fromPageIndex: part.from, toPageIndex: part.to }
              : part.kind === 'sections' ? { bookUid: books[0].book.uid, sectionIndexes: [...part.indexes].sort((a, b) => a - b) } : { bookUid: books[0].book.uid }],
            ...(effective && { topicUids: [...new Set([...effective].map(key => key.split('|')[1]))] }),
          };
  const scopeReady = !!scope && !(effective && effective.size === 0);

  // Its steps: the sections skipped with several books; whether a step can go on.
  const skipped: ScopeStep[] = books.length > 1 ? ['sections'] : [];
  const canLeave = (step: ScopeStep) => {
    if (step === 'subject') return !!subjectKey;
    if (step === 'books') return books.length > 0;
    if (step === 'sections') return !!part;
    return topicGroups.length === 0 || !pickedNow || pickedNow.size > 0;
  };

  // A name for it (a practice session's title): the one topic picked, else
  // the one book, else the subject (the app names a subject).
  const pickedTopics = topicGroups.flatMap(g => g.topics.filter(e => isPicked(g.bookUid, e.topic.uid)));
  const oneTopic = effective && pickedTopics.length === 1 ? pickedTopics[0].topic : undefined;

  const pickedSections = sections.filter(s => sectionIndexes.includes(s.index));
  return {
    loading, error, reload: () => { library.reload(); loaded.reload(); },
    noBooks: enabled && !loading && !error && all.length === 0,
    entry, firstStep, skipped, canLeave, picksChanged,
    // Subject
    subjectRows, subjectKey, chooseSubject,
    // Books
    bookRows, books, bookUids, toggleBook, pickAllBooks, allBooksPicked: subjectBooks.length > 0 && bookUids.length === subjectBooks.length,
    // Sections or pages
    sections, sectionIndexes, toggleSection, pickedSections, hasSections: sections.length > 0,
    pagesMode, setPagesMode, fromShown, toShown, setFromText: (t: string) => { setFromText(t); setPicked(undefined); }, setToText: (t: string) => { setToText(t); setPicked(undefined); },
    stepPage, canPageLess: (which: 'from' | 'to') => (which === 'from' ? fromPos : toPos) > 0, canPageMore: (which: 'from' | 'to') => { const p = which === 'from' ? fromPos : toPos; return p >= 0 && p < lastPage; },
    pageProblem,
    pageSpan: !pageProblem && pagesMode && single ? { pages: toPos - fromPos + 1, fromSection: sectionAtPage(fromPos)?.title, toSection: sectionAtPage(toPos)?.title } : undefined,
    ranges: ranges.map(r => ({ from: pagePrinted(r.from), to: pagePrinted(r.to) })), rangePages: rangesPages(ranges),
    // Topics
    topicGroups, isPicked, groupState, groupCount, toggleTopic, toggleGroup, pickAllTopics: () => setPicked(undefined), allTopicsPicked: allPicked,
    noTopicsPicked: !!pickedNow && pickedNow.size === 0 && allKeys.length > 0,
    pickedTopics, oneTopic, counts, topicsLeftOut: !!effective,
    // What it covers
    scope, scopeReady,
  };
}

export type ScopeSteps = ReturnType<typeof useScopeSteps>;
