import { useEffect, useState } from 'react';
import type { BookM, PageM } from '../../domain';
import { setBooksDelegate, setCurrentContext, type BooksDelegate } from '../books';
import { BookContext } from './context';
import { getBook } from '../rest/services/books';
import { BOOK_PROCESSING_POLL_MS, bookProcessingInfo } from '../../lib/bookStatus';
import { bookDirection } from '../../lib/bookDirection';
import { onPageAnalysisEvent } from '../pageAnalysis';

export type LaserZone = {x: number; y: number; width: number; height: number}

// The open book and page. The tutor itself (conversation, board, mic) lives
// in TutorProvider for the whole app; this adds what it needs while reading.
export function BookProvider({
  children,
  bookId,
  pageIndex,
  startAt,
  openTutorial,
  changeTutrialStep,
}: {
  children: React.ReactNode;
  bookId: string,
  pageIndex?: string,
  // Without a page in the URL, the page at this position (as the tutor
  // knows pages: see getCurrentPageIndex), e.g. from a step of another book.
  startAt?: number,
  openTutorial: BooksDelegate["openTutorial"],
  changeTutrialStep: BooksDelegate["changeTutrialStep"],
}) {
    const [currentPageIndex, setCurrentPageIndex] = useState<number>(undefined);
    const [book, setBook] = useState<BookM | null>(null);
    const [loadError, setLoadError] = useState<{ code: string; description?: string }>();
    const [analyzingPages, setAnalyzingPages] = useState<number[]>([]);
    const [analysisRevisions, setAnalysisRevisions] = useState<Record<number, number>>({});
    const [zoomed, setZoomed] = useState(false);


  useEffect(() => {
    // A late answer for a book the user has since left is ignored.
    let cancelled = false;
    setLoadError(undefined);
    setAnalyzingPages([]);

    async function load() {
      // Failures come back as { error: { code, description } } (see CLAUDE.md),
      // not as exceptions; GetBook's own code is NotFound. Anything thrown
      // (e.g. unreadable response) is reported as UnknownError.
      try {
        const result = await getBook({ uid: bookId! }, {});
        if (cancelled) return;

        const item = result.data?.item;
        if (result.error || !item) {
          setLoadError({ code: result.error?.code ?? 'NotFound', description: result.error?.description });
          return;
        }

        // Set the index in the same update as the book, so there's never a
        // render (or a getCurrentPageIndex() read) with a book but no page.
        setBook(item);
        setCurrentPageIndex(initialPageIndex(item, pageIndex, startAt));
      } catch (err) {
        if (!cancelled) setLoadError({ code: 'UnknownError', description: (err as Error)?.message });
      }
    }
    void load();

    return () => { cancelled = true; };
  }, [bookId]);


  
  // The page itself too: its uid and analysis task, for the tutor panel.
  const currentPage = book?.pages[currentPageIndex];
  useEffect(() => {
    setCurrentContext(book?.uid, currentPageIndex, currentPage ? { uid: currentPage.uid, analysisTaskUid: currentPage.analysisTaskUid } : undefined, book ? bookDirection(book) : undefined);
  }, [book, currentPageIndex, currentPage?.uid, currentPage?.analysisTaskUid]);

  // Don't leave the previous book's context behind for non-React readers.
  useEffect(() => () => setCurrentContext(undefined, undefined), []);

  useEffect(() => {
    if (!book) return;
    // The reader writes the current page back into the URL, so only follow
    // the URL when it points somewhere other than the page already shown.
    if (pageIndex && String(book.pages[currentPageIndex]?.index) === pageIndex) return;
    setCurrentPageIndex(initialPageIndex(book, pageIndex, startAt));
    // Keyed on the uid so the polling refresh below doesn't reset the page.
  }, [book?.uid, pageIndex]);

  // While the backend is still processing the book, re-fetch it so the
  // status/progress (and newly parsed pages/sections) stay current.
  const processing = bookProcessingInfo(book).processing;

  useEffect(() => {
    if (!processing) return;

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

  // Book-only actions the server can trigger; outside the reader they do nothing.
  useEffect(() => {
    setBooksDelegate({
      goToPage: (id: string) => {
        if (!book) return
        const index = book.pages.findIndex(p => p.pageNumber == id)
        if (index >= 0) setCurrentPageIndex(index)
      },
      goToPageIndex: (index: number) => {
        if (book && index >= 0 && index < book.pages.length) setCurrentPageIndex(index)
      },
      openTutorial,
      changeTutrialStep,
      // Page analysis progress: the page shows a scan while it runs; the
      // panel's page-analysis state follows it (its ring circles, its
      // knowledge tab), and once it completes the page takes its task and
      // fetches its analysis (pageAnalyzed, below). Without a taskUid (older
      // backends), the analysis is just fetched again.
      onAiTask: ({ task, pageIndex, status, taskUid }) => {
        if (task !== 'page-analysis' || typeof pageIndex !== 'number') return
        setAnalyzingPages(current => {
          const others = current.filter(index => index !== pageIndex)
          return status === 'started' ? [...others, pageIndex] : others
        })
        const page = book?.pages[pageIndex]
        if (book && page) onPageAnalysisEvent({ pageUid: page.uid, pageIndex, bookUid: book.uid }, status, taskUid)
        if (status === 'completed' && !taskUid) {
          setAnalysisRevisions(current => ({ ...current, [pageIndex]: (current[pageIndex] ?? 0) + 1 }))
        }
      },
      // Analysed from the panel: the page now has its analysis task, so it
      // loads the analysis (fetched again, as when a task completes).
      pageAnalyzed: (pageIndex, analysisTaskUid) => {
        setBook((current: BookM | null) => current && {
          ...current,
          pages: current.pages.map((page: PageM, index: number) => (index === pageIndex ? { ...page, analysisTaskUid } : page)),
        })
        setAnalysisRevisions(current => ({ ...current, [pageIndex]: (current[pageIndex] ?? 0) + 1 }))
      },
    })
  }, [book, openTutorial, changeTutrialStep]);

  useEffect(() => () => { void setBooksDelegate(undefined) }, []);


  return (
    <BookContext.Provider
      value={{
        currentPageIndex,
        setCurrentPageIndex,
        book,
        loadError,
        analyzingPages,
        analysisRevisions,
        zoomed,
        setZoomed,
      }}
    >
      {children}
    </BookContext.Provider>
  );
}

// Position of the page whose `index` is in the URL, or the first page when
// none was requested or no page has that index; with none in the URL, the
// page at `startAt` if there's one.
function initialPageIndex(book: BookM, pageIndex?: string, startAt?: number): number {
  if (!pageIndex) return startAt !== undefined && startAt >= 0 && startAt < book.pages.length ? startAt : 0;
  const index = book.pages.findIndex(p => String(p.index) === pageIndex);
  return index >= 0 ? index : 0;
}
