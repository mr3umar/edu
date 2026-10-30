import { useSyncExternalStore } from 'react';
import { getCurrentBookUid, getCurrentPageIndex, subscribeCurrentContext } from '@edu-ai/core/api/books';

// The open book and page (core's current context, which the reader sets), for
// what follows them outside the reader: the panel's knowledge tab.
const snapshot = () => `${getCurrentBookUid() ?? ''}|${getCurrentPageIndex() ?? ''}`;

export function useReaderContext(): { bookUid?: string; pageIndex?: number } {
  const key = useSyncExternalStore(subscribeCurrentContext, snapshot);
  const [bookUid, page] = key.split('|');
  return { bookUid: bookUid || undefined, pageIndex: page === '' ? undefined : Number(page) };
}
