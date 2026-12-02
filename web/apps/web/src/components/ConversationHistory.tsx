import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { COMPANION_WORDS } from '@edu-ai/core/lib/companionWords';
import { Image, Maximize2, Mic, Pause, Play, RefreshCw } from 'lucide-react';
import type { BoardData, BoardLines } from '../types/book';
import { lineDirection, textDirection } from '@edu-ai/core/lib/textDirection';
import type { SpeechProgress } from '@edu-ai/core/lib/captionTiming';
import { htmlText, inlineHtml, looksLikeHtml } from '../lib/inlineHtml';
import { useBoardFit } from '../lib/useBoardFit';
import { useKeepScroll } from '../lib/useKeepScroll';
import { useChatFollow } from '../lib/useChatFollow';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import BoardView from './board/BoardView';
import { CaptionWords } from './CaptionText';
import MathText from './MathText';
import type { ChatImage } from '@edu-ai/core/api/conversationImages';
import { isSaidLine, stepWithBoard, type HistoryStep } from '@edu-ai/core/lib/conversationEntries';
import { stripTashkeel, useHideTashkeel } from '@edu-ai/core/lib/tashkeel';
import { stepBoardAt } from '@edu-ai/core/hooks/useStepReplay';
import { lineUnderBoard } from '@edu-ai/core/lib/chatScrollBoard';
import { useChatBoardsRead } from '@edu-ai/core/hooks/useChatBoardsRead';
import { chatBoardPlace } from '../lib/chatBoardPlace';
import { CHAT_SKELETON } from '@edu-ai/core/lib/chatSkeleton';
import { feedEntryKey, feedLineKey, useConversationFeed } from '@edu-ai/core/hooks/useConversationFeed';
export type { HistoryStep } from '@edu-ai/core/lib/conversationEntries';




// The loading placeholder's bubbles (core's, the phone's too).
const SKELETON = CHAT_SKELETON;


const TEXT = {
  en: {
    title: 'Conversation',
    empty: COMPANION_WORDS.en.chatEmpty,
    loading: 'Loading conversation…',
    retry: 'Try again',
    voice: 'Voice message',
    image: 'Image',
    board: 'Board',
    openBoard: 'Full size',
    play: 'Play',
    pause: 'Pause',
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
    openBoard: 'عرض كامل',
    play: 'تشغيل',
    pause: 'إيقاف مؤقت',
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
  playing?: { caption: string; stepId?: string; lineId?: string; boardLines?: BoardLines };
  onShowLive: () => void;
  // A step playing in place here (its board's play button, see Panel's
  // useChatStepPlay): its board as it goes, revealed line by line, and its
  // line's words highlighted as they're said, as for the live answer.
  replay?: {
    key: string;
    board: BoardData | undefined;
    boardLines: BoardLines | undefined;
    caption: string | undefined;
    getProgress: () => SpeechProgress | undefined;
    playing: boolean;
  };
  // Play or pause a step in place.
  onPlay: (step: HistoryStep) => void;
  // Answers the question the conversation ends on with one of its options
  // (as tapping it on the board does). Earlier questions' options only show.
  onAnswerOption: (option: string) => void;
};

// The current conversation's messages: the panel's Chat tab. Picking one of
// the tutor's steps shows it in the step view.
export default function ConversationHistory({ loadKey, conversationUid, following, visible, lang, selectedKey, onSelect, onOpenImage, onStepsChange, playing, replay, onPlay, onShowLive, onAnswerOption }: Props) {
  // The conversation, saved and streaming in (core's, shared with the
  // mobile app).
  const { load, entries, steps, blocks, images, playingKey, retry } = useConversationFeed({
    loadKey, conversationUid, following, lang, playingCaption: playing?.caption, playingStepId: playing?.stepId,
  });
  // The placeholder bubbles: only once loading takes a moment, then held a
  // little and faded out before the messages come (see useLoadingPlaceholder).
  // What was loaded shows only once it's gone.
  const placeholder = useLoadingPlaceholder(load.status === 'loading');
  // (The line being said, from its caption: without Arabic's marks too when they're hidden, as the rest.)
  const hideTashkeel = useHideTashkeel();
  // The board a step shows: its own, or (none of its own) the board of the
  // step its lines switch to (`showVisualOfStepId`), as it leaves it.
  // Its own: as it will be the moment it starts (core's stepBoardAt), not
  // all of it shown until played.
  const boardOf = (step: HistoryStep) => {
    const shown = stepBoardAt(step, step.board ? step : undefined, (of, id) => stepWithBoard(steps, of, id), { midway: false, line: undefined });
    return shown.owner?.board ? { board: shown.owner.board, lines: shown.lines } : undefined;
  };
  const contentShown = placeholder === 'hidden';
  // What the boards' and options' buttons do, the same functions every
  // render (they read the latest props), so the memoised boards and options
  // (BoardThumbnail, ChatOptions) render again only when what they show
  // changes, not with each caption.
  const latest = useRef({ onSelect, onPlay, onShowLive, onAnswerOption, steps, playingKey });
  latest.current = { onSelect, onPlay, onShowLive, onAnswerOption, steps, playingKey };
  const actions = useMemo(() => ({
    open: (key: string) => {
      const now = latest.current;
      if (key === now.playingKey) return now.onShowLive();
      const step = now.steps.find(item => item.key === key);
      if (step) now.onSelect(step);
    },
    play: (key: string) => {
      const now = latest.current;
      const step = now.steps.find(item => item.key === key);
      if (step) now.onPlay(step);
    },
    answer: (option: string) => latest.current.onAnswerOption(option),
  }), []);
  const listRef = useRef<HTMLDivElement>(null);
  const t = TEXT[lang];

  const reportSteps = useRef(onStepsChange);
  useLayoutEffect(() => {
    reportSteps.current = onStepsChange;
  });
  useEffect(() => {
    reportSteps.current(steps);
  }, [steps]);

  const entryCount = entries?.length ?? 0;
  // Back on the Chat tab, where the user had scrolled to (a fresh open goes
  // to the latest message or the picked step instead, above).
  const hasList = entryCount > 0 && contentShown;
  useKeepScroll(listRef, visible, hasList, loadKey);
  // Where it's scrolled to: opened at its end (or the step picked), and
  // following what comes in while at the bottom (lib/useChatFollow).
  const follow = useChatFollow(listRef, { openKey: loadKey, contentKey: entryCount, shown: hasList, selectedKey });

  // The chat's boards as far as they've got (core's useChatBoardsRead):
  // "Above (sticky)" (Design lab "Chat boards", the default): the board
  // stuck at the chat's top follows its step's text as it scrolls under
  // it, only forward; a step the live answer played through keeps its end;
  // out of view below, each starts again. Measured here at most once a
  // frame as the chat scrolls: the step whose board is stuck (its top gone
  // above the chat's) and the line its board is at, and the steps below.
  const boardPlace = chatBoardPlace.use() ?? 'above';
  const { boards: scrolled, seen: boardsSeen } = useChatBoardsRead(steps, playingKey);
  useEffect(() => {
    const list = listRef.current;
    if (!list || !hasList) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const area = list.getBoundingClientRect();
      let stuck: { key: string; line: number } | undefined;
      const below: string[] = [];
      // (its text wholly above the chat: read past, at its end — core's nextReached)
      const above: string[] = [];
      for (const step of list.querySelectorAll<HTMLElement>('.conv-history-step.has-board')) {
        const key = step.dataset.entryKey;
        if (!key) continue;
        const box = step.getBoundingClientRect();
        const band = step.querySelector<HTMLElement>('.conv-history-step-band');
        const boardBox = (boardPlace === 'above' && band ? band : step.querySelector<HTMLElement>('.conv-history-step-board') ?? step).getBoundingClientRect();
        if (boardBox.top >= area.bottom) {
          below.push(key);
          continue;
        }
        if (box.bottom <= area.top) {
          above.push(key);
          continue;
        }
        if (boardPlace !== 'above' || stuck || box.top >= area.top - 1 || box.bottom <= area.top) continue;
        const lines = [...step.querySelectorAll<HTMLElement>('.conv-history-step-line')].map(line => {
          const rect = line.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom };
        });
        if (band && lines.length) stuck = { key, line: lineUnderBoard(lines, band.getBoundingClientRect().bottom) };
      }
      boardsSeen(stuck, below, above);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    list.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener('scroll', schedule);
    };
  }, [boardPlace, hasList, boardsSeen]);

  // A message (the user's, or the tutor's answer, or a step added to it)
  // appended while the chat shows comes in from below, as in a chat app:
  // rising 12px and fading in. What's there as a conversation is opened (or
  // shown again after loading) just shows; a conversation just started
  // (no uid until its first message) keeps coming in that way as it gets
  // one. Within something coming in, its parts don't move on their own.
  // A line added to a step already showing comes in the same way, lighter.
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
      // A line added to a step already there (the answer going on): a
      // lighter rise, as the chat glides down to it (lib/useChatFollow).
      const line = item.classList.contains('conv-history-step-line');
      item.animate(
        [{ opacity: 0, transform: `translateY(${line ? 6 : 12}px)` }, { opacity: 1, transform: 'none' }],
        { duration: line ? 300 : 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
      );
      // Its board after it: faded in once the text is in (it also fades in
      // as it's ready, see Panel.css).
      item.querySelectorAll<HTMLElement>('.conv-history-step-board').forEach(board => {
        board.animate(
          [{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }],
          { duration: 480, delay: 160, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'backwards' },
        );
      });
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
        // Nothing said yet: what to do, and a few ways to start, each sent as
        // the learner's question (stand-ins until the backend suggests them:
        // docs/waiting.md; the user's call, 2026-11-16, both themes).
        <div className='conv-history-state conv-starters-state'>
          <span>{t.empty}</span>
          <div className='conv-starters'>
            {COMPANION_WORDS[lang].starters.map(starter => (
              <button key={starter} type='button' className='conv-starter' onClick={() => onAnswerOption(starter)}>{starter}</button>
            ))}
          </div>
        </div>
      )}

      {hasList && entries && (
        <div
          ref={listRef}
          className='conv-history-list'
          aria-live='polite'
          {...follow}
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
            // Keyed by what stays the same from live to saved (feedEntryKey:
            // from its lines' ids, the same on the socket and when loaded):
            // by its feed key (live:… while it
            // streamed, then its message's), each reload during an answer
            // swapped it for a new bubble, its boards loaded and fitted
            // again, and the chat jumped as its height went and came back.
            <Fragment key={block.steps[0] ? entryKey(block.steps[0]) : block.options?.key ?? block.key}>
            <div data-entry-key={block.steps[0] ? entryKey(block.steps[0]) : block.options?.key ?? block.key} className={`conv-history-answer ${block.steps.some(step => boardOf(step)) ? 'has-board' : ''}`}>
              {block.steps.map(step => {
                const live = step.key === playingKey;
                const replaying = !live && replay?.key === step.key ? replay : undefined;
                const shownBoard = replaying?.board ? { board: replaying.board, lines: replaying.boardLines }
                  : !live && !replaying && scrolled[entryKey(step)] ? scrolled[entryKey(step)]!
                  : boardOf(step);
                return (
                <div
                  key={entryKey(step)}
                  data-key={step.key}
                  data-entry-key={entryKey(step)}
                  className={`conv-history-step static ${shownBoard ? 'has-board' : ''} ${step.key === selectedKey ? 'selected' : ''} ${live || replaying ? 'playing' : ''}`}
                  aria-current={step.key === selectedKey ? 'true' : undefined}
                >
                  {/* The board first: it floats to the end, and the text wraps
                      beside it and on under it. Only the text follows its
                      language (the step's is the conversation's, not
                      necessarily the text's); the bubble keeps the panel's
                      direction, like the live caption. */}
                  {shownBoard && (
                    // The live answer at it: revealed line by line as the
                    // live board is, and maximize goes back to the live
                    // answer (no play: it's playing). Otherwise maximize
                    // opens it full size, and play plays it here.
                    <BoardThumbnail
                      board={shownBoard.board}
                      dir={step.lang === 'en' ? 'ltr' : 'rtl'}
                      label={t.board}
                      openLabel={live ? t.showLive : t.openBoard}
                      lines={live ? playing?.boardLines : shownBoard.lines}
                      // (at its end — read past, or come to from above — a source of its own: drawn at once as it gets
                      // there, not animated; the user, 2026-11-26, the phone's too)
                      source={!live && !replaying && 'ended' in shownBoard && shownBoard.ended ? `${step.key}|end` : step.key}
                      stepKey={step.key}
                      actions={actions}
                      canPlay={!live && !!step.audio?.length}
                      playing={!!replaying?.playing}
                      playLabel={replaying?.playing ? t.pause : t.play}
                    />
                  )}
                  {step.lines?.length
                    // Each line on its own, in its own direction.
                    ? (
                      <span className='conv-history-step-text'>
                        {step.lines.map((line, i) => (
                          <span key={i} data-entry-key={feedLineKey(step, i)} className='conv-history-step-line' dir={lineDirection(line.lang)}>
                            {/* The line being spoken: its words highlighted
                                as they're said, as in the captions. */}
                            {/* (By its line's id: the saved line's text is what's spoken, not always the caption's;
                                said, the caption's words light up, as they did live.) */}
                            {live && playing && isSaidLine(line, { text: playing.caption, lineId: playing.lineId })
                              ? <CaptionWords text={hideTashkeel ? stripTashkeel(playing.caption) : playing.caption} />
                              : replaying && line.text === replaying.caption
                                ? <CaptionWords text={line.text} getProgress={replaying.getProgress} />
                                : <MathText text={line.text} rtl={line.lang === 'ar'} />}
                          </span>
                        ))}
                      </span>
                    )
                    : step.text && <span className='conv-history-step-text' dir='auto'><MathText text={step.text} /></span>}
                </div>
              ); })}
              {/* The question it ended on: its options, last in the bubble.
                  Those of the question the conversation ends on (nothing
                  after it yet) answer it; earlier ones only show what was
                  offered. */}
              {block.options && (
                <ChatOptions
                  entryKey={block.options.key}
                  options={block.options.options}
                  answerable={block === blocks[blocks.length - 1]}
                  onAnswer={actions.answer}
                />
              )}
            </div>
            </Fragment>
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

// The step's board, 70% of the bubble (beside its text on wide screens,
// above it on phones): a picture of it
// (what's drawn takes no taps) that opens the step, which shows it full size,
// when tapped anywhere; while the live answer is at this step, it goes back
// to the live answer. Two buttons in its corner: maximize (the board's tap,
// what the keyboard reaches; its click bubbles up to it), and play, which
// plays the step here (its board revealed line by line, its words lit up in
// its text) and pauses it.
// (Memoised: renders again only when what it shows changes.)
const BoardThumbnail = memo(function BoardThumbnail({ board, dir, label, openLabel, lines, source, stepKey, actions, canPlay, playing, playLabel }: {
  board: BoardData;
  // Whose board (BoardView's): a new one is drawn at once.
  source: string;
  dir: 'rtl' | 'ltr';
  label: string;
  openLabel: string;
  // Where its board is as it plays (live or here), to reveal it line by line.
  lines?: BoardLines;
  stepKey: string;
  // Maximize (`open`: full size, or back to the live answer at it) and
  // play (`play`: here, or pause), by the step's key.
  actions: { open: (key: string) => void; play: (key: string) => void };
  // Play shows (not while the live answer is at it, nor with no audio).
  canPlay: boolean;
  playing: boolean;
  playLabel: string;
}) {
  const onOpen = () => actions.open(stepKey);
  const play = canPlay ? { playing, label: playLabel, onToggle: () => actions.play(stepKey) } : undefined;
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // Its height fixed, in the boards' shape at its full width (Panel.css), so the chat never moves as a board renders,
  // its fonts load or it's re-fitted, and comes back the same once visited (the user, 2026-11-26); its width hugs the
  // board fitted in that height, between half its full width and all of it (Panel.css's min-width: a tall board hugged
  // without one came out narrow), centred. Was: the width kept, the height following the board (it jumped).
  useBoardFit(containerRef, contentRef, board, { shrinkToBoard: true });

  // (In a band: no box of its own unless the board is above the text and
  // sticky, Design lab "Chat boards"; then the band, in the bubble's colour,
  // keeps the text scrolling under it from showing round the board.)
  return (
    <div className='conv-history-step-band'>
    <div ref={containerRef} className='conv-history-step-board' onClick={onOpen}>
      <div ref={contentRef} className='panel-content-whiteboard-content' role='img' aria-label={label} inert>
        <BoardView board={board} dir={dir} lines={lines} source={source} />
      </div>
      <div className='conv-history-board-buttons'>
        {play && (
          <button
            type='button'
            className='conv-history-board-open conv-history-board-play'
            aria-label={play.label}
            title={play.label}
            aria-pressed={play.playing}
            onClick={event => {
              // Not the board's tap (that's maximize).
              event.stopPropagation();
              play.onToggle();
            }}
          >
            {play.playing
              ? <Pause strokeWidth={2.25} fill='currentColor' aria-hidden='true' />
              : <Play strokeWidth={2.25} fill='currentColor' aria-hidden='true' />}
          </button>
        )}
        <button type='button' className='conv-history-board-open conv-history-board-max' aria-label={openLabel} title={openLabel}>
          <Maximize2 strokeWidth={2.25} aria-hidden='true' />
        </button>
      </div>
    </div>
    </div>
  );
});

// What the user sent, as written: HTML (e.g. an answer option they picked,
// with its maths or drawing), cleaned of anything that could run or load, or
// else plain text. Only the text follows its language; the bubble keeps the
// panel's direction. Its direction is its first letter's; with no letters
// (a sign or a number picked from the options, a lone >), the panel's, as
// on the board: dir="auto" made it left to right, the sign unmirrored.
function UserText({ text, className }: { text: string; className?: string }) {
  const html = looksLikeHtml(text);
  const dir = textDirection(html ? htmlText(text) : text);
  if (!html) return <span className={className} dir={dir}>{text}</span>;
  return (
    <span
      className={`conv-history-html ${className ?? ''}`}
      dir={dir}
      dangerouslySetInnerHTML={{ __html: inlineHtml(text, { keepLines: true }) }}
    />
  );
}

// The question an answer ended on: its options, last in the bubble. Those of
// the question the conversation ends on (`answerable`: nothing after it yet)
// answer it; earlier ones only show what was offered. (Memoised: their HTML
// is cleaned once, not with each caption.)
const ChatOptions = memo(function ChatOptions({ entryKey, options, answerable, onAnswer }: {
  entryKey: string;
  options: string[];
  answerable: boolean;
  onAnswer: (option: string) => void;
}) {
  return (
    <div data-entry-key={entryKey} className='conv-history-options'>
      {options.map((option, i) => (
        answerable ? (
          <button
            key={i}
            type='button'
            // Its first letter's direction, else the panel's (see
            // CompanionBubble's options).
            dir={textDirection(htmlText(option))}
            className='pannel-message-option conv-history-option'
            onClick={() => onAnswer(option)}
            dangerouslySetInnerHTML={{ __html: inlineHtml(option) }}
          />
        ) : (
          <span
            key={i}
            dir={textDirection(htmlText(option))}
            className='pannel-message-option conv-history-option past'
            dangerouslySetInnerHTML={{ __html: inlineHtml(option) }}
          />
        )
      ))}
    </div>
  );
});
