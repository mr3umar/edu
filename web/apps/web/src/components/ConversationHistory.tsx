import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { Image, Maximize2, Mic, Play, RefreshCw } from 'lucide-react';
import type { BoardData, BoardLines } from '../types/book';
import { lineDirection } from '@edu-ai/core/lib/textDirection';
import { inlineHtml, looksLikeHtml } from '../lib/inlineHtml';
import { useBoardFit } from '../lib/useBoardFit';
import { useKeepScroll } from '../lib/useKeepScroll';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import BoardView from './board/BoardView';
import { CaptionWords } from './CaptionText';
import MathText from './MathText';
import type { ChatImage } from '@edu-ai/core/api/conversationImages';
import { type HistoryStep } from '@edu-ai/core/lib/conversationEntries';
import { feedEntryKey, useConversationFeed } from '@edu-ai/core/hooks/useConversationFeed';
export type { HistoryStep } from '@edu-ai/core/lib/conversationEntries';




// The loading placeholder's bubbles, oldest first: the tutor's (start side)
// and the user's (end side), in sizes like a real exchange.
const SKELETON: { side: 'tutor' | 'user'; width: string; height: number }[] = [
  { side: 'tutor', width: '72%', height: 52 },
  { side: 'user', width: '44%', height: 34 },
  { side: 'tutor', width: '80%', height: 74 },
  { side: 'user', width: '36%', height: 34 },
  { side: 'tutor', width: '62%', height: 42 },
];


const TEXT = {
  en: {
    title: 'Conversation',
    empty: COMPANION_WORDS.en.chatEmpty,
    loading: 'Loading conversation…',
    retry: 'Try again',
    voice: 'Voice message',
    image: 'Image',
    board: 'Board',
    openBoard: 'Play',
    showLive: 'Back to the live answer',
  },
  ar: {
    title: 'المحادثة',
    empty: COMPANION_WORDS.ar.chatEmpty,
    loading: 'جارٍ تحميل المحادثة…',
    retry: 'حاول مرة أخرى',
    voice: 'رسالة صوتية',
    image: 'صورة',
    board: 'السبورة',
    openBoard: 'تشغيل',
    showLive: 'العودة إلى الإجابة المباشرة',
  },
};

type Props = {
  // Bumped each time the history is opened from the panel, to load it afresh.
  loadKey: number;
  // The conversation to show (the current one); none before the first message.
  conversationUid: string | undefined;
  lang: 'ar' | 'en';
  // Following the conversation as it goes (the history, or a step from it, is
  // showing): reloads it when the user asks something and when an answer is
  // complete, and adds the tutor's steps as they stream in meanwhile.
  following: boolean;
  // The Chat tab is showing (laid out): its scroll offset is kept while it
  // isn't, and put back.
  visible: boolean;
  // The step last opened from here, to mark it and scroll back to it.
  selectedKey: string | undefined;
  onSelect: (step: HistoryStep) => void;
  // Opens the conversation's images in the viewer, at the one tapped.
  onOpenImage: (images: ChatImage[], index: number) => void;
  // The conversation's steps in order, whenever they change (loaded or
  // streamed in), for going from one to the next in the step view.
  onStepsChange: (steps: HistoryStep[]) => void;
  // The live answer, while it plays (or is paused): the line being spoken,
  // and where its board is. The step it's in shows it as it goes: that line's
  // words highlighted as in the captions, its board revealed line by line as
  // on the live board, and a button back to the live answer on the board.
  playing?: { caption: string; boardLines?: BoardLines };
  onShowLive: () => void;
  // Answers the question the conversation ends on with one of its options
  // (as tapping it on the board does). Earlier questions' options only show.
  onAnswerOption: (option: string) => void;
};

// The current conversation's messages: the panel's Chat tab. Picking one of
// the tutor's steps shows it in the step view.
export default function ConversationHistory({ loadKey, conversationUid, following, visible, lang, selectedKey, onSelect, onOpenImage, onStepsChange, playing, onShowLive, onAnswerOption }: Props) {
  // The conversation, saved and streaming in (core's, shared with the
  // mobile app).
  const { load, entries, steps, blocks, images, playingKey, retry } = useConversationFeed({
    loadKey, conversationUid, following, lang, playingCaption: playing?.caption,
  });
  // The placeholder bubbles: only once loading takes a moment, then held a
  // little and faded out before the messages come (see useLoadingPlaceholder).
  // What was loaded shows only once it's gone.
  const placeholder = useLoadingPlaceholder(load.status === 'loading');
  const contentShown = placeholder === 'hidden';
  const listRef = useRef<HTMLDivElement>(null);
  const t = TEXT[lang];

  const reportSteps = useRef(onStepsChange);
  useLayoutEffect(() => {
    reportSteps.current = onStepsChange;
  });
  useEffect(() => {
    reportSteps.current(steps);
  }, [steps]);

  // Opens at the latest message, or back at the step that was opened from
  // here. After that, new messages keep it at the bottom if it was there,
  // and leave it alone if the user has scrolled up to read.
  const atBottom = useRef(true);
  const positionedFor = useRef<number | undefined>(undefined);
  const entryCount = entries?.length ?? 0;
  // Back on the Chat tab, where the user had scrolled to (a fresh open goes
  // to the latest message or the picked step instead, above).
  const hasList = entryCount > 0 && contentShown;
  useKeepScroll(listRef, visible, hasList, loadKey);

  // A message (the user's, or the tutor's answer, or a step added to it)
  // appended while the chat shows comes in from below, as in a chat app:
  // rising 12px and fading in. What's there as a conversation is opened (or
  // shown again after loading) just shows; a conversation just started
  // (no uid until its first message) keeps coming in that way as it gets
  // one. Within something coming in, its parts don't move on their own.
  const seen = useRef<{ keys: Set<string>; uid: string | undefined | null; ready: boolean }>({ keys: new Set(), uid: null, ready: false });
  useLayoutEffect(() => {
    const was = seen.current;
    const list = listRef.current;
    if (!entries || (entries.length > 0 && !list)) {
      was.ready = false;
      return;
    }
    const seed = !was.ready && was.uid !== undefined;
    if (seed) was.keys = new Set();
    was.ready = true;
    was.uid = conversationUid;
    if (!list) return;
    const animate = !seed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coming: Element[] = [];
    list.querySelectorAll<HTMLElement>('[data-entry-key]').forEach(item => {
      const key = item.dataset.entryKey!;
      if (was.keys.has(key)) return;
      was.keys.add(key);
      if (!animate || coming.some(parent => parent.contains(item))) return;
      coming.push(item);
      item.animate(
        [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
    });
  }, [entries, blocks, conversationUid, hasList]);

  // A conversation's messages ease in when they first arrive (after loading,
  // or the placeholder), instead of popping in; refreshing one that's already
  // showing just updates it.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!hasList || !list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    list.animate(
      [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    );
  }, [hasList, conversationUid]);
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !entries) return;
    if (positionedFor.current !== loadKey) {
      positionedFor.current = loadKey;
      const selected = selectedKey
        ? list.querySelector<HTMLElement>(`[data-key="${CSS.escape(selectedKey)}"]`)
        : null;
      if (selected) selected.scrollIntoView({ block: 'nearest' });
      else list.scrollTop = list.scrollHeight;
    } else if (atBottom.current && list.clientHeight > 0) {
      list.scrollTop = list.scrollHeight;
    }
    // Only measured while showing: hidden, it measures 0 and would read as
    // at the bottom.
    if (list.clientHeight > 0) atBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 24;
  }, [entryCount, load, loadKey, hasList]);

  return (
    <div className='conv-history' aria-label={t.title} role='region'>
      {/* Loading: the shape of a chat, the tutor's bubbles on one side and
          the user's on the other, pulsing in turn. */}
      {placeholder !== 'hidden' && (
        <div className={`conv-skeleton ${placeholder === 'leaving' ? 'leaving' : ''}`} role='status' aria-label={t.loading}>
          {SKELETON.map((bubble, i) => (
            <span
              key={i}
              className={`conv-skeleton-bubble ${bubble.side}`}
              style={{ '--w': bubble.width, '--h': `${bubble.height}px`, '--i': i } as React.CSSProperties}
            />
          ))}
        </div>
      )}

      {contentShown && load.status === 'error' && (
        <div className='conv-history-state' role='alert'>
          <span>{load.message}</span>
          <button type='button' className='conv-history-retry' onClick={retry}>
            <RefreshCw strokeWidth={2.25} aria-hidden='true' />
            {t.retry}
          </button>
        </div>
      )}

      {contentShown && entries && entries.length === 0 && (
        <div className='conv-history-state'>{t.empty}</div>
      )}

      {hasList && entries && (
        <div
          ref={listRef}
          className='conv-history-list'
          aria-live='polite'
          onScroll={event => {
            const list = event.currentTarget;
            if (list.clientHeight > 0) atBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 24;
          }}
        >
          {blocks.map(block => block.kind === 'user' ? (
            block.entry.image ? (
              <UserImage
                key={block.entry.key}
                entryKey={block.entry.key}
                url={block.entry.image.url}
                text={block.entry.text}
                label={t.image}
                onOpen={() => onOpenImage(images, images.indexOf(block.entry.image!))}
              />
            ) : (
              // Only the text follows its language; the bubble keeps the
              // panel's direction, so its corner stays on the user's side.
              <div key={block.entry.key} data-entry-key={block.entry.key} className='conv-history-user'>
                {block.entry.source === 'audio' && <Mic className='conv-history-user-icon' strokeWidth={2.25} aria-label={t.voice} />}
                {block.entry.source === 'image' && <Image className='conv-history-user-icon' strokeWidth={2.25} aria-label={t.image} />}
                {block.entry.text ? <UserText text={block.entry.text} /> : <span dir='auto'>{block.entry.source === 'audio' ? t.voice : t.image}</span>}
              </div>
            )
          ) : (
            // The tutor's answer: its steps in one bubble, each its own
            // section. A step isn't tapped as a whole: one with a board opens
            // (in the board view) from the button on its board.
            <div key={block.key} data-entry-key={block.steps[0] ? entryKey(block.steps[0]) : block.options?.key ?? block.key} className={`conv-history-answer ${block.steps.some(step => step.board) ? 'has-board' : ''}`}>
              {block.steps.map(step => (
                <div
                  key={step.key}
                  data-key={step.key}
                  data-entry-key={entryKey(step)}
                  className={`conv-history-step static ${step.board ? 'has-board' : ''} ${step.key === selectedKey ? 'selected' : ''} ${step.key === playingKey ? 'playing' : ''}`}
                  aria-current={step.key === selectedKey ? 'true' : undefined}
                >
                  {/* The board first: it floats to the end, and the text wraps
                      beside it and on under it. Only the text follows its
                      language (the step's is the conversation's, not
                      necessarily the text's); the bubble keeps the panel's
                      direction, like the live caption. */}
                  {step.board && (
                    // Playing: revealed line by line as the live board is,
                    // and its button goes back to the live answer.
                    <BoardThumbnail
                      board={step.board}
                      dir={step.lang === 'en' ? 'ltr' : 'rtl'}
                      label={t.board}
                      openLabel={step.key === playingKey ? t.showLive : t.openBoard}
                      playing={step.key === playingKey}
                      lines={step.key === playingKey ? playing?.boardLines : undefined}
                      onOpen={step.key === playingKey ? onShowLive : () => onSelect(step)}
                    />
                  )}
                  {step.lines?.length
                    // Each line on its own, in its own direction.
                    ? (
                      <span className='conv-history-step-text'>
                        {step.lines.map((line, i) => (
                          <span key={i} className='conv-history-step-line' dir={lineDirection(line.lang)}>
                            {/* The line being spoken: its words highlighted
                                as they're said, as in the captions. */}
                            {step.key === playingKey && line.text === playing?.caption
                              ? <CaptionWords text={line.text} />
                              : <MathText text={line.text} rtl={line.lang === 'ar'} />}
                          </span>
                        ))}
                      </span>
                    )
                    : step.text && <span className='conv-history-step-text' dir='auto'><MathText text={step.text} /></span>}
                </div>
              ))}
              {/* The question it ended on: its options, last in the bubble.
                  Those of the question the conversation ends on (nothing
                  after it yet) answer it; earlier ones only show what was
                  offered. */}
              {block.options && (
                <div data-entry-key={block.options.key} className='conv-history-options'>
                  {block.options.options.map((option, i) => (
                    block === blocks[blocks.length - 1] ? (
                      <button
                        key={i}
                        type='button'
                        dir='auto'
                        className='pannel-message-option conv-history-option'
                        onClick={() => onAnswerOption(option)}
                        dangerouslySetInnerHTML={{ __html: inlineHtml(option) }}
                      />
                    ) : (
                      <span
                        key={i}
                        dir='auto'
                        className='pannel-message-option conv-history-option past'
                        dangerouslySetInnerHTML={{ __html: inlineHtml(option) }}
                      />
                    )
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// An image the user sent, in their bubble with any text they sent with it.
// Tapping it opens it in the viewer; if it can't load, the bubble says it was
// an image instead.
const entryKey = feedEntryKey;

function UserImage({ entryKey, url, text, label, onOpen }: { entryKey: string; url: string; text: string | undefined; label: string; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div data-entry-key={entryKey} className='conv-history-user'>
        <Image className='conv-history-user-icon' strokeWidth={2.25} aria-hidden='true' />
        {text ? <UserText text={text} /> : <span dir='auto'>{label}</span>}
      </div>
    );
  }

  return (
    <div data-entry-key={entryKey} className='conv-history-user has-image'>
      <button type='button' className='conv-history-user-image' onClick={onOpen} aria-label={label}>
        <img src={url} alt={text ?? label} loading='lazy' onError={() => setFailed(true)} />
      </button>
      {text && <UserText text={text} className='conv-history-user-caption' />}
    </div>
  );
}

// The step's board, beside its text: a picture of it (what's drawn takes no
// taps) that opens the step, which shows it full size, when tapped anywhere;
// while the live answer is at this step, it goes back to the live answer.
// The button in its corner says so, and is what the keyboard reaches; its
// click is the board's (it bubbles up to it). On a phone a tall board,
// shrunk to fit, takes only its own width.
function BoardThumbnail({ board, dir, label, openLabel, playing = false, lines, onOpen }: {
  board: BoardData;
  dir: 'rtl' | 'ltr';
  label: string;
  openLabel: string;
  // The live answer is at this step: maximize (back to it) in place of play.
  playing?: boolean;
  // Where its board is in the live answer, to reveal it line by line.
  lines?: BoardLines;
  onOpen: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // Wide screens: half the step's width, as tall as the board needs. Phones:
  // the whiteboard's 16:10, hugging a narrow board (see Panel.css).
  useBoardFit(containerRef, contentRef, board, { shrinkToBoard: true, growWhen: '(min-width: 601px)' });

  return (
    <div ref={containerRef} className='conv-history-step-board' onClick={onOpen}>
      <div ref={contentRef} className='panel-content-whiteboard-content' role='img' aria-label={label} inert>
        <BoardView board={board} dir={dir} lines={lines} />
      </div>
      <button type='button' className='conv-history-board-open' aria-label={openLabel} title={openLabel}>
        {playing
          ? <Maximize2 strokeWidth={2.25} aria-hidden='true' />
          : <Play strokeWidth={2.25} fill='currentColor' aria-hidden='true' />}
      </button>
    </div>
  );
}

// What the user sent, as written: HTML (e.g. an answer option they picked,
// with its maths or drawing), cleaned of anything that could run or load, or
// else plain text. Only the text follows its language; the bubble keeps the
// panel's direction.
function UserText({ text, className }: { text: string; className?: string }) {
  if (!looksLikeHtml(text)) return <span className={className} dir='auto'>{text}</span>;
  return (
    <span
      className={`conv-history-html ${className ?? ''}`}
      dir='auto'
      dangerouslySetInnerHTML={{ __html: inlineHtml(text, { keepLines: true }) }}
    />
  );
}

