import { useEffect, useState } from 'react';
import type { ListConversations } from '../domain';
import { ApiError, errorMessage } from '../api/rest/apiError';
import { listConversations } from '../api/rest/services/conversations';
import { getActiveProfileUid } from '../api/rest/token';
import { sameData } from '../lib/sameData';

// The user's conversations, newest first, a page at a time, for every
// platform (moved from the web's ConversationList): loaded afresh each time
// the list is opened (`loadKey`), what shows kept while it reloads (only an
// empty list waits visibly); Show more appends the next page. The last list
// is kept per profile (`_lastList`), so the list opened again shows it at
// once and refreshes in the background, changing only if something did (a
// failed refresh keeps it).

export type Conversation = ListConversations['Data']['items'][number];

const PAGE_SIZE = 20;

export type ConversationListLoad =
  | { status: 'loading' }
  | { status: 'ready'; items: Conversation[]; next?: string; loadingMore?: boolean; moreError?: string }
  | { status: 'error'; message: string };

// Most recent first: by last activity, else by when it started.
const timeOf = (conversation: Conversation): number => {
  for (const value of [conversation.updatedAt, conversation.createdAt]) {
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const time = new Date(value).getTime();
    if (!Number.isNaN(time)) return time;
  }
  return 0;
};
const byRecent = (items: Conversation[]) => [...items].sort((a, b) => timeOf(b) - timeOf(a));

const fetchPage = async (offset?: string) => {
  const result = await listConversations({ query: { limit: PAGE_SIZE, sort: 'DESC', ...(offset ? { offset } : {}) } }, {});
  if (result.error) throw new ApiError(result.error.code, result.error.description);
  return result.data;
};

// When a conversation was started, as its name when it has no title (the
// server's timestamp may be a number or a date string); Western digits, as
// the design system's.
export function conversationDate(value: unknown, lang: 'ar' | 'en'): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

// The last first page loaded, per profile (the active one's uid, '' for the
// account), with what follows it.
const _lastList = new Map<string, { items: Conversation[]; next?: string }>();
const profileKey = () => getActiveProfileUid() ?? '';

export function useConversationList({ loadKey, lang }: { loadKey: number; lang: 'ar' | 'en' }) {
  const [load, setLoad] = useState<ConversationListLoad>(() => {
    const last = _lastList.get(profileKey());
    return last ? { status: 'ready', ...last } : { status: 'loading' };
  });
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    if (loadKey === 0) return;
    let cancelled = false;
    setLoad(current => (current.status === 'ready' && current.items.length > 0 ? current : { status: 'loading' }));
    const key = profileKey();
    fetchPage()
      .then(data => {
        if (cancelled) return;
        const items = byRecent(data?.items ?? []);
        const last = _lastList.get(key);
        _lastList.set(key, { items, next: data?.next });
        // Unchanged: what shows stays as it is (more pages loaded included).
        if (last && sameData(last.items, items)) {
          setLoad(current => (current.status === 'ready' ? current : { status: 'ready', items, next: data?.next }));
          return;
        }
        setLoad({ status: 'ready', items, next: data?.next });
      })
      .catch(err => {
        // A list showing stays (its refresh failed); else why.
        if (!cancelled) setLoad(current => (current.status === 'ready' && current.items.length > 0 ? current : { status: 'error', message: errorMessage(err, lang) }));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey, retries]);

  const loadMore = () => {
    if (load.status !== 'ready' || !load.next || load.loadingMore) return;
    const offset = load.next;
    setLoad({ ...load, loadingMore: true, moreError: undefined });
    fetchPage(offset)
      .then(data => setLoad(current => (current.status === 'ready' && current.next === offset
        ? { status: 'ready', items: byRecent([...current.items, ...(data?.items ?? [])]), next: data?.next }
        : current)))
      .catch(err => setLoad(current => (current.status === 'ready'
        ? { ...current, loadingMore: false, moreError: errorMessage(err, lang) }
        : current)));
  };

  return { load, loadMore, retry: () => setRetries(n => n + 1) };
}
