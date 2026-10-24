import { useEffect, useRef, useState } from 'react';
import { useKeepScroll } from '../lib/useKeepScroll';
import { LoaderCircle, MessageSquare, Plus, RefreshCw } from 'lucide-react';
import type { ListConversations } from '../domain';
import { listConversations } from '../api/rest/services/conversations';
import { ApiError, errorMessage } from '../api/rest/apiError';

type Conversation = ListConversations['Data']['items'][number];

const PAGE_SIZE = 20;

type Load =
  | { status: 'loading' }
  | { status: 'ready'; items: Conversation[]; next?: string; loadingMore?: boolean; moreError?: string }
  | { status: 'error'; message: string };

const TEXT = {
  en: {
    title: 'All Conversations',
    new: 'New Conversation',
    current: 'Current',
    untitled: 'Conversation',
    empty: 'No conversations yet. Ask the tutor anything to start one.',
    loading: 'Loading conversations…',
    retry: 'Try again',
    more: 'Show more',
  },
  ar: {
    title: 'المحادثات',
    new: 'محادثة جديدة',
    current: 'الحالية',
    untitled: 'محادثة',
    empty: 'لا توجد محادثات بعد. اسأل المعلم أي سؤال لبدء محادثة.',
    loading: 'جارٍ تحميل المحادثات…',
    retry: 'حاول مرة أخرى',
    more: 'عرض المزيد',
  },
};

// When the conversation was started, as its name when it has no title. The
// backend's timestamp may be a number or a date string.
const formatDate = (value: unknown, lang: 'ar' | 'en'): string | undefined => {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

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

type Props = {
  // Bumped each time the list is opened, to load it afresh.
  loadKey: number;
  // Showing (its tab open on it): keeps its scroll while hidden.
  active: boolean;
  lang: 'ar' | 'en';
  currentUid: string | undefined;
  onOpen: (uid: string) => void;
  onNew: () => void;
};

// The user's conversations, newest first, in the tutor panel's history area.
// Opening one continues it; "New" starts a fresh one.
export default function ConversationList({ loadKey, active, lang, currentUid, onOpen, onNew }: Props) {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [retries, setRetries] = useState(0);
  const t = TEXT[lang];
  // Where it was scrolled, back after switching tabs (a hidden list is reset
  // to its top); opening it afresh starts at the top.
  const listRef = useRef<HTMLDivElement>(null);
  useKeepScroll(listRef, active, load.status === 'ready' && load.items.length > 0, loadKey);

  useEffect(() => {
    if (loadKey === 0) return;
    let cancelled = false;
    // Keep what's showing while it reloads; only an empty list waits visibly.
    setLoad(current => (current.status === 'ready' && current.items.length > 0 ? current : { status: 'loading' }));
    fetchPage()
      .then(data => {
        if (!cancelled) setLoad({ status: 'ready', items: byRecent(data?.items ?? []), next: data?.next });
      })
      .catch(err => {
        if (!cancelled) setLoad({ status: 'error', message: errorMessage(err, lang) });
      });
    return () => {
      cancelled = true;
    };
  }, [loadKey, retries]);

  const loadMore = () => {
    if (load.status !== 'ready' || !load.next || load.loadingMore) return;
    const offset = load.next;
    setLoad({ ...load, loadingMore: true, moreError: undefined });
    fetchPage(offset)
      .then(data => setLoad(current => current.status === 'ready' && current.next === offset
        ? { status: 'ready', items: byRecent([...current.items, ...(data?.items ?? [])]), next: data?.next }
        : current))
      .catch(err => setLoad(current => current.status === 'ready'
        ? { ...current, loadingMore: false, moreError: errorMessage(err, lang) }
        : current));
  };

  return (
    <div className='conv-history' role='region' aria-label={t.title}>
      <div className='conv-header'>
        <h2 className='conv-header-title'>{t.title}</h2>
        <button type='button' className='conv-header-new' onClick={onNew}>
          <Plus strokeWidth={2.25} aria-hidden='true' />
          <span className='conv-header-label'>{t.new}</span>
        </button>
      </div>

      {load.status === 'loading' && (
        <div className='conv-history-state' role='status'>
          <LoaderCircle className='conv-history-spinner' strokeWidth={2.25} aria-hidden='true' />
          {t.loading}
        </div>
      )}

      {load.status === 'error' && (
        <div className='conv-history-state' role='alert'>
          <span>{load.message}</span>
          <button type='button' className='conv-history-retry' onClick={() => setRetries(n => n + 1)}>
            <RefreshCw strokeWidth={2.25} aria-hidden='true' />
            {t.retry}
          </button>
        </div>
      )}

      {load.status === 'ready' && load.items.length === 0 && (
        <div className='conv-history-state'>{t.empty}</div>
      )}

      {load.status === 'ready' && load.items.length > 0 && (
        <div ref={listRef} className='conv-history-list conv-list'>
          {load.items.map(conversation => {
            const date = formatDate(conversation.createdAt, lang);
            const title = conversation.title?.trim() || date || t.untitled;
            const isCurrent = conversation.uid === currentUid;
            return (
              <button
                key={conversation.uid}
                type='button'
                className={`conv-list-item ${isCurrent ? 'current' : ''}`}
                aria-current={isCurrent ? 'true' : undefined}
                onClick={() => onOpen(conversation.uid)}
              >
                <MessageSquare className='conv-list-item-icon' strokeWidth={2} aria-hidden='true' />
                <span className='conv-list-item-body'>
                  <span className='conv-list-item-title' dir='auto'>{title}</span>
                  {/* The date under a real title; a dated one is already it. */}
                  {conversation.title?.trim() && date && <span className='conv-list-item-date'>{date}</span>}
                </span>
                {isCurrent && <span className='conv-list-item-badge'>{t.current}</span>}
              </button>
            );
          })}

          {load.next && (
            <button type='button' className='conv-history-retry conv-list-more' onClick={loadMore} disabled={load.loadingMore}>
              {load.loadingMore
                ? <LoaderCircle className='conv-history-spinner' strokeWidth={2.25} aria-hidden='true' />
                : load.moreError ? <RefreshCw strokeWidth={2.25} aria-hidden='true' /> : null}
              {load.moreError ? t.retry : t.more}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
