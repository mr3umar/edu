import { useRef } from 'react';
import { ChevronLeft, ChevronRight, MessageSquare, Paperclip } from 'lucide-react';
import { CONVERSATION_TABS as TABS, tabId, tabPanelId, type ConversationTab } from '../lib/conversationTabs';

const TEXT = {
  en: { all: 'All Conversations', tabs: 'Conversation', chat: 'Chat', files: 'Files' },
  ar: { all: 'المحادثات', tabs: 'المحادثة', chat: 'المحادثة', files: 'المرفقات' },
};

const ICONS = { chat: MessageSquare, files: Paperclip };

// The panel's board as a tab here, between Chat and Files (the compact
// layout's, lib/panelLayout: no Board icon in the bar there).
type BoardTab = {
  label: string;
  icon: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
};

type Props = {
  lang: 'ar' | 'en';
  tab: ConversationTab;
  onTab: (tab: ConversationTab) => void;
  onShowAll: () => void;
  board?: BoardTab;
};

// Above the conversation, on one row: back to all conversations (where a new
// one is started) as just an arrow at the start, then its tabs (Chat, Files)
// filling the rest, all inside the area's fixed height.
export default function ConversationHeader({ lang, tab, onTab, onShowAll, board }: Props) {
  const t = TEXT[lang];
  type Name = ConversationTab | 'board';
  const tabRefs = useRef(new Map<Name, HTMLButtonElement>());
  // With the board: Chat, Board, Files.
  const names: Name[] = board ? [TABS[0], 'board', ...TABS.slice(1)] : TABS;
  const current: Name = board?.selected ? 'board' : tab;
  const pick = (name: Name) => (name === 'board' ? board?.onSelect() : onTab(name));

  // Arrow keys move between tabs in reading order (mirrored in Arabic), as
  // in any tab list; Home and End go to the first and last.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = names.indexOf(current);
    const forward = lang === 'en' ? 'ArrowRight' : 'ArrowLeft';
    const back = lang === 'en' ? 'ArrowLeft' : 'ArrowRight';
    const next =
      event.key === forward ? names[(index + 1) % names.length]
      : event.key === back ? names[(index - 1 + names.length) % names.length]
      : event.key === 'Home' ? names[0]
      : event.key === 'End' ? names[names.length - 1]
      : undefined;
    if (!next) return;
    event.preventDefault();
    pick(next);
    tabRefs.current.get(next)?.focus();
  };

  return (
    <div className='conv-head'>
      <button type='button' className='conv-header-back icon-only' onClick={onShowAll} aria-label={t.all} title={t.all}>
        {lang === 'en'
          ? <ChevronLeft strokeWidth={2.25} aria-hidden='true' />
          : <ChevronRight strokeWidth={2.25} aria-hidden='true' />}
      </button>

      <div className='conv-tabs' role='tablist' aria-label={t.tabs} onKeyDown={onKeyDown}>
        {names.map(name => {
          const selected = name === current;
          const ref = (el: HTMLButtonElement | null) => { if (el) tabRefs.current.set(name, el); else tabRefs.current.delete(name); };
          if (name === 'board') {
            return (
              <button
                key={name}
                ref={ref}
                type='button'
                role='tab'
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                className={`conv-tab ${selected ? 'selected' : ''}`}
                onClick={() => pick(name)}
              >
                {board?.icon}
                {board?.label}
              </button>
            );
          }
          const Icon = ICONS[name];
          return (
            <button
              key={name}
              ref={ref}
              type='button'
              role='tab'
              id={tabId(name)}
              aria-selected={selected}
              aria-controls={tabPanelId(name)}
              tabIndex={selected ? 0 : -1}
              className={`conv-tab ${selected ? 'selected' : ''}`}
              onClick={() => pick(name)}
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
