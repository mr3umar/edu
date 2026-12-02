import { useEffect, useRef, useState } from 'react';
import type { BookM, PageM } from '../domain';
import { setBooksDelegate, setCurrentContext, type BooksDelegate } from '../api/books';
import { onPageAnalysisEvent } from '../api/pageAnalysis';
import { getBook } from '../api/rest/services/books';
import { BOOK_PROCESSING_POLL_MS, bookProcessingInfo } from '../lib/bookStatus';
import { bookDirection } from '../lib/bookDirection';
import { lastReadPageIndex, noteReadingPosition } from '../api/readingPosition';

// The book open in the reader and its page, for every platform (moved from
// the web's BookProvider, where it was tested): the book loaded (getBook; a
// failure keeps its code, GetBook's own is NotFound, anything thrown is
// UnknownError), loaded again while the server still processes it (new pages
// and sections come in); the companion told which book and page are open
// (setCurrentContext, sent with every question) until the reader closes;
// and what the server can do in the reader (the books delegate): turn the
// page, and a page's analysis running and done (the page shows a scan
// meanwhile, the panel's analysis state follows it, and once done the page
// takes its task and loads its analysis again).

// How long a page the reader showed counts as its own (the URL catching up
// with it), not a page asked for.
const ECHO_MS = 4000;

export type BookLoadError = { code: string; description?: string };

export function useOpenBook(bookId: string | undefined, {
  pageIndex, startAt, goTo, openTutorial, changeTutrialStep,
}: {
  // The page in the URL (its `index`), if any (the web's).
  pageIndex?: string;
  // Without one, the page at this position (0-based), e.g. from a step of
  // another book.
  startAt?: number;
  // How the companion turns the page (a platform scrolling to it, which then
  // reports the new page); by default the current page is just set.
  goTo?: (index: number) => void;
  openTutorial?: BooksDelegate['openTutorial'];
  changeTutrialStep?: BooksDelegate['changeTutrialStep'];
} = {}) {
  const [currentPageIndex, setCurrentPageIndex] = useState<number | undefined>(undefined);
  const [book, setBook] = useState<BookM | null>(null);
  const [loadError, setLoadError] = useState<BookLoadError>();
  // Pages being analysed now, and how often each was analysed again (to load
  // its analysis afresh).
  const [analyzingPages, setAnalyzingPages] = useState<number[]>([]);
  const [analysisRevisions, setAnalysisRevisions] = useState<Record<number, number>>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!bookId) return;
    // A late answer for a book the user has since left is ignored.
    let cancelled = false;
    setLoadError(undefined);
    setAnalyzingPages([]);
    (async () => {
      try {
        const result = await getBook({ uid: bookId }, {});
        if (cancelled) return;
        const item = result.data?.item;
        if (result.error || !item) {
          setLoadError({ code: result.error?.code ?? 'NotFound', description: result.error?.description });
          return;
        }
        // The index in the same update as the book, so there's never a
        // render (or a getCurrentPageIndex() read) with a book but no page.
        setBook(item);
        setCurrentPageIndex(initialPageIndex(item, pageIndex, startAt));
      } catch (err) {
        if (!cancelled) setLoadError({ code: 'UnknownError', description: (err as Error)?.message });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, attempt]);

  // The page itself too: its uid and analysis task, for the companion's panel.
  const currentPage: PageM | undefined = currentPageIndex !== undefined ? book?.pages[currentPageIndex] : undefined;
  useEffect(() => {
    setCurrentContext(book?.uid, currentPageIndex, currentPage ? { uid: currentPage.uid, analysisTaskUid: currentPage.analysisTaskUid } : undefined, book ? bookDirection(book) : undefined);
  }, [book, currentPageIndex, currentPage?.uid, currentPage?.analysisTaskUid]);
  // Where the learner is, saved as they read (once the page settles).
  useEffect(() => {
    if (book?.uid && currentPageIndex !== undefined) noteReadingPosition(book.uid, currentPageIndex);
  }, [book?.uid, currentPageIndex]);
  // The previous book's context isn't left behind.
  useEffect(() => () => setCurrentContext(undefined, undefined), []);

  // The page asked for changed (the URL, or a step of this book opened at
  // another page). The reader writes the current page back into the URL, so
  // it's only followed when it points somewhere other than the page shown.
  // Keyed on the uid so the refresh while processing doesn't reset the page.
  // The URL lags the reader (the web writes it in a transition), so while
  // paging quickly it can arrive at a page already left behind: that echo of
  // the reader's own page isn't a request to go back there (it jumped back,
  // then on again). A page shown in the last ECHO_MS is taken as an echo.
  const shownAt = useRef(new Map<string, number>());
  useEffect(() => {
    const index = currentPageIndex !== undefined ? book?.pages[currentPageIndex]?.index : undefined;
    if (index !== undefined) shownAt.current.set(String(index), Date.now());
  }, [book, currentPageIndex]);
  useEffect(() => {
    if (!book) return;
    if (pageIndex && currentPageIndex !== undefined && String(book.pages[currentPageIndex]?.index) === pageIndex) return;
    const shown = pageIndex ? shownAt.current.get(pageIndex) : undefined;
    if (shown !== undefined && Date.now() - shown < ECHO_MS) return;
    setCurrentPageIndex(initialPageIndex(book, pageIndex, startAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.uid, pageIndex]);

  // While the server is still processing the book, it's fetched again so its
  // status and progress (and newly parsed pages and sections) stay current.
  const processing = bookProcessingInfo(book).processing;
  useEffect(() => {
    if (!bookId || !processing) return;
    const interval = setInterval(() => {
      getBook({ uid: bookId }, {})
        .then(result => {
          const item = result.data?.item;
          if (!result.error && item) setBook(item);
        })
        .catch(() => {});
    }, BOOK_PROCESSING_POLL_MS);
    return () => clearInterval(interval);
  }, [bookId, processing]);

  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  const turnTo = (index: number) => (goToRef.current ?? setCurrentPageIndex)(index);
  // Book-only actions the server can trigger; outside the reader they do nothing.
  useEffect(() => {
    setBooksDelegate({
      goToPage: (id: string) => {
        if (!book) return;
        const index = book.pages.findIndex((p: PageM) => p.pageNumber == id);
        if (index >= 0) turnTo(index);
      },
      goToPageIndex: (index: number) => {
        if (book && index >= 0 && index < book.pages.length) turnTo(index);
      },
      openTutorial: openTutorial ?? (() => {}),
      changeTutrialStep: changeTutrialStep ?? (() => {}),
      // Without a taskUid (older servers), the analysis is just fetched again.
      onAiTask: ({ task, pageIndex: index, status, taskUid }) => {
        if (task !== 'page-analysis' || typeof index !== 'number') return;
        setAnalyzingPages(current => {
          const others = current.filter(other => other !== index);
          return status === 'started' ? [...others, index] : others;
        });
        const page = book?.pages[index];
        if (book && page) onPageAnalysisEvent({ pageUid: page.uid, pageIndex: index, bookUid: book.uid }, status, taskUid);
        if (status === 'completed' && !taskUid) {
          setAnalysisRevisions(current => ({ ...current, [index]: (current[index] ?? 0) + 1 }));
        }
      },
      // Analysed from the panel: the page now has its analysis task, so it
      // loads the analysis (fetched again, as when a task completes).
      pageAnalyzed: (index, analysisTaskUid) => {
        setBook((current: BookM | null) => current && {
          ...current,
          pages: current.pages.map((page: PageM, i: number) => (i === index ? { ...page, analysisTaskUid } : page)),
        });
        setAnalysisRevisions(current => ({ ...current, [index]: (current[index] ?? 0) + 1 }));
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, openTutorial, changeTutrialStep]);
  useEffect(() => () => { void setBooksDelegate(undefined); }, []);

  return {
    book,
    loadError,
    loading: !!bookId && !book && !loadError,
    currentPageIndex,
    setCurrentPageIndex,
    analyzingPages,
    analysisRevisions,
    // Tried again after a failure.
    reload: () => {
      setBook(null);
      setLoadError(undefined);
      setAttempt(n => n + 1);
    },
  };
}

// Position of the page whose `index` is in the URL, or the first page when
// no page has that index; with none in the URL, the page at `startAt` if
// there's one.
// Neither: where the learner left off in it (api/readingPosition), else the
// first page.
function initialPageIndex(book: BookM, pageIndex?: string, startAt?: number): number {
  const inBook = (index: number | undefined): index is number => index !== undefined && index >= 0 && index < book.pages.length;
  if (!pageIndex) {
    if (inBook(startAt)) return startAt;
    const lastRead = lastReadPageIndex(book.uid);
    return inBook(lastRead) ? lastRead : 0;
  }
  const index = book.pages.findIndex((p: PageM) => String(p.index) === pageIndex);
  return index >= 0 ? index : 0;
}
