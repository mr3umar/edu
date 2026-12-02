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

// Older than a month (its last day: finished, else started) goes to the archive (the user, 2026-11-30): the list shows
// the month's sessions, the archive the older ones; the list is newest first, so the archive's start where it ends.
export const PRACTICE_ARCHIVE_DAYS = 30;
const archived = (session: PracticeSession, now: number) => {
  const at = Date.parse(session.finishedAt ?? session.createdAt ?? '');
  return !Number.isNaN(at) && now - at > PRACTICE_ARCHIVE_DAYS * 86_400_000;
};

const listed = (session: PracticeSession) => session.status !== 'failed' && (session.status !== 'abandoned' || isCompleted(session));

export function usePracticeList({ kind, lang, archive = false }: { kind?: PracticeKind; lang: AppLang; archive?: boolean }) {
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

  const now = Date.now();
  const all = load.status === 'ready' ? load.items.filter(listed) : [];
  const items = all.filter(session => archived(session, now) === archive);
  // the list: reached the older ones, nothing more to load here (the archive has them)
  const reachedOld = !archive && all.some(session => archived(session, now));
  // the archive: a page with none of the older ones yet, the next loaded on its own
  const waiting = archive && load.status === 'ready' && !!load.next && !load.moreError && items.length === 0;
  useEffect(() => {
    if (waiting) loadMore();
  });
  const shown: PracticeListLoad = load.status !== 'ready'
    ? load
    : waiting ? { status: 'loading' } : reachedOld ? { ...load, next: undefined } : load;
  return {
    load: shown,
    // the list: whether there may be older ones (to offer the archive)
    hasArchive: !archive && load.status === 'ready' && (reachedOld || !!load.next),
    unfinished: items.filter(session => !isCompleted(session)),
    completed: items.filter(isCompleted),
    loadMore,
    retry: () => setRetries(n => n + 1),
  };
}
