import { useRef } from 'react';
import { ChevronLeft, ChevronRight, MessageSquare, Paperclip, Plus } from 'lucide-react';
import { CONVERSATION_TABS as TABS, tabId, tabPanelId, type ConversationTab } from '../lib/conversationTabs';

const TEXT = {
  en: { all: 'All Conversations', new: 'New Conversation', tabs: 'Conversation', chat: 'Chat', files: 'Files' },
  ar: { all: 'المحادثات', new: 'محادثة جديدة', tabs: 'المحادثة', chat: 'المحادثة', files: 'المرفقات' },
};

const ICONS = { chat: MessageSquare, files: Paperclip };

type Props = {
  lang: 'ar' | 'en';
  tab: ConversationTab;
  onTab: (tab: ConversationTab) => void;
  onShowAll: () => void;
  onNew: () => void;
};

// Above the conversation: back to all conversations and starting a new one,
// then its tabs (Chat, Files), all inside the area's fixed height.
export default function ConversationHeader({ lang, tab, onTab, onShowAll, onNew }: Props) {
  const t = TEXT[lang];
  const tabRefs = useRef(new Map<ConversationTab, HTMLButtonElement>());

  // Arrow keys move between tabs in reading order (mirrored in Arabic), as
  // in any tab list; Home and End go to the first and last.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = TABS.indexOf(tab);
    const forward = lang === 'en' ? 'ArrowRight' : 'ArrowLeft';
    const back = lang === 'en' ? 'ArrowLeft' : 'ArrowRight';
    const next =
      event.key === forward ? TABS[(index + 1) % TABS.length]
      : event.key === back ? TABS[(index - 1 + TABS.length) % TABS.length]
      : event.key === 'Home' ? TABS[0]
      : event.key === 'End' ? TABS[TABS.length - 1]
      : undefined;
    if (!next) return;
    event.preventDefault();
    onTab(next);
    tabRefs.current.get(next)?.focus();
  };

  return (
    <div className='conv-head'>
      <div className='conv-header'>
        <button type='button' className='conv-header-back' onClick={onShowAll}>
          {lang === 'en'
            ? <ChevronLeft strokeWidth={2.25} aria-hidden='true' />
            : <ChevronRight strokeWidth={2.25} aria-hidden='true' />}
          <span className='conv-header-label'>{t.all}</span>
        </button>
        <button type='button' className='conv-header-new' onClick={onNew}>
          <Plus strokeWidth={2.25} aria-hidden='true' />
          <span className='conv-header-label'>{t.new}</span>
        </button>
      </div>

      <div className='conv-tabs' role='tablist' aria-label={t.tabs} onKeyDown={onKeyDown}>
        {TABS.map(name => {
          const Icon = ICONS[name];
          const selected = name === tab;
          return (
            <button
              key={name}
              ref={el => { if (el) tabRefs.current.set(name, el); else tabRefs.current.delete(name); }}
              type='button'
              role='tab'
              id={tabId(name)}
              aria-selected={selected}
              aria-controls={tabPanelId(name)}
              tabIndex={selected ? 0 : -1}
              className={`conv-tab ${selected ? 'selected' : ''}`}
              onClick={() => onTab(name)}
            >
              <Icon strokeWidth={2} aria-hidden='true' />
              {t[name]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
