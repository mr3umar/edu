import { useRef } from 'react';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { useKeepScroll } from '../lib/useKeepScroll';
import { LoaderCircle, MessageSquare, Plus, RefreshCw } from 'lucide-react';
import { CONVERSATION_DAY_WORDS, LIST_REFRESH_WORDS, conversationDate, conversationDays, conversationWhen, useConversationList } from '@edu-ai/core/hooks/useConversationList';

const TEXT = {
  en: {
    title: 'All Conversations',
    new: 'New Conversation',
    current: 'Current',
    untitled: 'Conversation',
    empty: COMPANION_WORDS.en.noConversations,
    loading: 'Loading conversations…',
    retry: 'Try again',
    more: 'Show more',
  },
  ar: {
    title: 'المحادثات',
    new: 'محادثة جديدة',
    current: 'الحالية',
    untitled: 'محادثة',
    empty: COMPANION_WORDS.ar.noConversations,
    loading: 'جارٍ تحميل المحادثات…',
    retry: 'حاول مرة أخرى',
    more: 'عرض المزيد',
  },
};

const formatDate = conversationDate;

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

// The user's conversations, newest first and by day, in the tutor panel's history area.
// Opening one continues it; "New" starts a fresh one.
export default function ConversationList({ loadKey, active, lang, currentUid, onOpen, onNew }: Props) {
  // Loaded and paged (core's, shared with the mobile app).
  const { load, loadMore, retry } = useConversationList({ loadKey, lang });
  const t = TEXT[lang];
  // Where it was scrolled, back after switching tabs (a hidden list is reset
  // to its top); opening it afresh starts at the top.
  const listRef = useRef<HTMLDivElement>(null);
  useKeepScroll(listRef, active, load.status === 'ready' && load.items.length > 0, loadKey);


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
          <button type='button' className='conv-history-retry' onClick={retry}>
            <RefreshCw strokeWidth={2.25} aria-hidden='true' />
            {t.retry}
          </button>
        </div>
      )}

      {/* A list showing whose refresh failed: kept, with Try again (core's refreshError). */}
      {load.status === 'ready' && load.refreshError && (
        <div className='conv-list-refresh' role='alert'>
          <span>{LIST_REFRESH_WORDS[lang]}</span>
          <button type='button' className='conv-history-retry' onClick={retry}>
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
          {/* By day (core's conversationDays): today, yesterday, earlier,
              each its heading; a row says when it was last active. */}
          {conversationDays(load.items).map(group => (
            <section key={group.day} className='conv-list-day' aria-label={CONVERSATION_DAY_WORDS[lang][group.day]}>
              <h3 className='conv-list-day-title'>{CONVERSATION_DAY_WORDS[lang][group.day]}</h3>
              <div className='conv-list-day-items'>
                {group.items.map(conversation => {
                  const date = formatDate(conversation.createdAt, lang);
                  const title = conversation.title?.trim() || date || t.untitled;
                  const when = conversationWhen(conversation, group.day, lang);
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
                        {/* When it was last active, under a real title (an untitled one is named by its date already). */}
                        {conversation.title?.trim() && when && <span className='conv-list-item-date'>{when}</span>}
                      </span>
                      {isCurrent && <span className='conv-list-item-badge'>{t.current}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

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
