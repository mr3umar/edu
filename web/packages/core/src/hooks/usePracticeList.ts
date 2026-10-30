import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLearnerUid } from '../api/knowledge';
import { practicesRevision, subscribePractices } from '../api/learning';
import { listPractices, type PracticeKind, type PracticeSession } from '../api/practice';
import { errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import { isCompleted } from '../lib/practiceList';
import { sameData } from '../lib/sameData';

// Every practice session (docs/practice.md, See all my practice), for every
// platform: newest first, a page at a time (Show more), all or one kind;
// split into those to carry on and those completed (lib/practiceList's
// rules; one left at once with nothing done isn't listed). Loaded again
// when a session changes (practicesChanged), what shows kept meanwhile.

const PAGE_SIZE = 20;

export type PracticeListLoad =
  | { status: 'loading' }
  | { status: 'ready'; items: PracticeSession[]; next?: string; loadingMore?: boolean; moreError?: string }
  | { status: 'error'; message: string };

const listed = (session: PracticeSession) => session.status !== 'failed' && (session.status !== 'abandoned' || isCompleted(session));

export function usePracticeList({ kind, lang }: { kind?: PracticeKind; lang: AppLang }) {
  const userUid = useLearnerUid();
  const revision = useSyncExternalStore(subscribePractices, practicesRevision);
  const [load, setLoad] = useState<PracticeListLoad>({ status: 'loading' });
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    if (!userUid) return;
    let cancelled = false;
    setLoad(current => (current.status === 'ready' ? current : { status: 'loading' }));
    listPractices(userUid, kind ? { kind } : {}, PAGE_SIZE).then(
      data => {
        if (cancelled) return;
        setLoad(current => (current.status === 'ready' && sameData(current.items, data.items) && current.next === data.next
          ? current
          : { status: 'ready', items: data.items, next: data.next }));
      },
      err => {
        if (cancelled) return;
        console.warn('[practice] list failed', err);
        setLoad(current => (current.status === 'ready' ? current : { status: 'error', message: errorMessage(err, lang) }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [userUid, kind, lang, revision, retries]);

  // Another kind: from the start (not the other kind's list).
  const [shownKind, setShownKind] = useState(kind);
  if (shownKind !== kind) {
    setShownKind(kind);
    setLoad({ status: 'loading' });
  }

  const loadMore = () => {
    if (!userUid || load.status !== 'ready' || !load.next || load.loadingMore) return;
    const offset = load.next;
    setLoad({ ...load, loadingMore: true, moreError: undefined });
    listPractices(userUid, kind ? { kind } : {}, PAGE_SIZE, offset).then(
      data => setLoad(current => (current.status === 'ready' && current.next === offset
        ? { status: 'ready', items: [...current.items, ...data.items], next: data.next }
        : current)),
      err => setLoad(current => (current.status === 'ready' ? { ...current, loadingMore: false, moreError: errorMessage(err, lang) } : current)),
    );
  };

  const items = load.status === 'ready' ? load.items.filter(listed) : [];
  return {
    load,
    unfinished: items.filter(session => !isCompleted(session)),
    completed: items.filter(isCompleted),
    loadMore,
    retry: () => setRetries(n => n + 1),
  };
}
