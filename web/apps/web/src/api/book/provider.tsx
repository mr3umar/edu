import { useState } from 'react';
import type { BookM } from '@edu-ai/core/domain';
import { useOpenBook } from '@edu-ai/core/hooks/useOpenBook';
import type { BooksDelegate } from '../books';
import { BookContext } from './context';

export type LaserZone = {x: number; y: number; width: number; height: number}

// The open book and page (core's useOpenBook, shared with the mobile app:
// loading it, following it while it's processed, telling the tutor what's
// open, and what the server can do in the reader). The tutor itself
// (conversation, board, mic) lives in TutorProvider for the whole app.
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
  const open = useOpenBook(bookId, { pageIndex, startAt, openTutorial, changeTutrialStep });
  const [zoomed, setZoomed] = useState(false);

  return (
    <BookContext.Provider
      value={{
        currentPageIndex: open.currentPageIndex as number,
        setCurrentPageIndex: open.setCurrentPageIndex as React.Dispatch<React.SetStateAction<number>>,
        book: open.book as BookM,
        loadError: open.loadError,
        analyzingPages: open.analyzingPages,
        analysisRevisions: open.analysisRevisions,
        zoomed,
        setZoomed,
      }}
    >
      {children}
    </BookContext.Provider>
  );
}
