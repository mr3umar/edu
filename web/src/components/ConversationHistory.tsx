import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, Mic, RefreshCw } from 'lucide-react';
import type { GetConversationLite } from '../domain';
import type { BoardData } from '../types/book';
import { getConversationLite } from '../api/rest/services/conversations';
import { ApiError, errorMessage } from '../api/rest/apiError';
import { textDirection } from '../lib/textDirection';
import { inlineHtml, looksLikeHtml } from '../lib/inlineHtml';
import { useBoardFit } from '../lib/useBoardFit';
import { useKeepScroll } from '../lib/useKeepScroll';
import { useLoadingPlaceholder } from '../lib/useLoadingPlaceholder';
import BoardView from './board/BoardView';
import { resolveUploadUrl, type ChatImage } from '../api/conversationImages';
import { answerComplete, requestSent, streamAnnounced } from '../lib/conversationEvents';

type LiteMessage = GetConversationLite['Data']['messages'][number];
type Step = NonNullable<LiteMessage['assistant']>['steps'][number];

// One step of an answer, as the panel shows it when picked from the history:
// what the tutor said beside what it put on the board.
export type HistoryStep = {
  key: string;
  // The lesson step it was, to match a step shown live with the saved one.
  stepId?: string;
  // Its recorded audio, to play from the step view (a play button shows only
  // for a step that has it).
  audioUrl?: string;
  text: string;
  lang: 'ar' | 'en';
  board: BoardData | undefined;
};

// What the history lists: what the user sent, and the tutor's answers step by
// step. The rest (page images, analyses, instructions) is the tutor's own
// context, not part of the conversation as the user saw it.
type Entry =
  | { kind: 'user'; key: string; text: string | undefined; source: 'text' | 'audio' | 'image'; image?: ChatImage }
  | { kind: 'step'; step: HistoryStep };

const toEntries = (messages: LiteMessage[]): Entry[] =>
  messages.flatMap((message): Entry[] => {
    switch (message.type) {
      case 'user-text':
        return message.userText ? [{ kind: 'user', key: message.uid, text: message.userText, source: 'text' }] : [];
      case 'user-audio':
        return [{ kind: 'user', key: message.uid, text: message.userText, source: 'audio' }];
      case 'user-uploaded-image':
        return [{
          kind: 'user',
          key: message.uid,
          text: message.userText,
          source: 'image',
          image: message.userUpload?.type === 'image' && message.userUpload.url
            ? { key: message.uid, uploadUid: message.userUpload.uid, url: resolveUploadUrl(message.userUpload.url), text: message.userText }
            : undefined,
        }];
      case 'assistant':
        return (message.assistant?.steps ?? [])
          .filter((step: Step) => step.textToSay || step.boardContent?.richHtmlWithSVGAndMathML)
          .map((step: Step, i: number) => ({
            kind: 'step',
            step: {
              key: `${message.uid}:${step.stepId ?? i}`,
              stepId: step.stepId != null ? String(step.stepId) : undefined,
              audioUrl: step.audioUrl ? resolveUploadUrl(step.audioUrl) : undefined,
              text: step.textToSay,
              lang: step.language,
              // Every board kind comes back as its rendered HTML.
              board: step.boardContent?.richHtmlWithSVGAndMathML
                ? { type: 'html', content: { html: step.boardContent.richHtmlWithSVGAndMathML } }
                : undefined,
            },
          }));
      default:
        return [];
    }
  });

// How long after the user asks something to reload the conversation, so the
// backend has saved their message by then.
const REFRESH_AFTER_REQUEST_MS = 700;


// The loading placeholder's bubbles, oldest first: the tutor's (start side)
// and the user's (end side), in sizes like a real exchange.
const SKELETON: { side: 'tutor' | 'user'; width: string; height: number }[] = [
  { side: 'tutor', width: '72%', height: 52 },
  { side: 'user', width: '44%', height: 34 },
  { side: 'tutor', width: '80%', height: 74 },
  { side: 'user', width: '36%', height: 34 },
  { side: 'tutor', width: '62%', height: 42 },
];

type Load =
  | { status: 'loading' }
  | { status: 'ready'; entries: Entry[]; conversationUid: string | undefined }
  | { status: 'error'; message: string; conversationUid: string | undefined };

const LOADING: Load = { status: 'loading' };

const TEXT = {
  en: {
    title: 'Conversation',
    empty: 'No messages yet. Ask the tutor anything to get started.',
    loading: 'Loading conversation…',
    retry: 'Try again',
    voice: 'Voice message',
    image: 'Image',
    board: 'Board',
  },
  ar: {
    title: 'المحادثة',
    empty: 'لا توجد رسائل بعد. اسأل المعلم أي سؤال للبدء.',
    loading: 'جارٍ تحميل المحادثة…',
    retry: 'حاول مرة أخرى',
    voice: 'رسالة صوتية',
    image: 'صورة',
    board: 'السبورة',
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
};

// The current conversation's messages: the panel's Chat tab. Picking one of
// the tutor's steps shows it in the step view.
export default function ConversationHistory({ loadKey, conversationUid, following, visible, lang, selectedKey, onSelect, onOpenImage, onStepsChange }: Props) {
  const [loaded, setLoad] = useState<Load>(LOADING);
  // What was loaded belongs to one conversation: right after switching to
  // another (before its load has even started), it counts as loading, so the
  // one left behind never shows for a frame.
  const load: Load = loaded.status !== 'loading' && loaded.conversationUid !== conversationUid ? LOADING : loaded;
  // The placeholder bubbles: only once loading takes a moment, then held a
  // little and faded out before the messages come (see useLoadingPlaceholder).
  // What was loaded shows only once it's gone.
  const placeholder = useLoadingPlaceholder(load.status === 'loading');
  const contentShown = placeholder === 'hidden';
  const [retries, setRetries] = useState(0);
  // Bumped to reload the conversation while following it.
  const [refreshKey, setRefreshKey] = useState(0);
  // The tutor's steps that have streamed in since the last load, until a
  // load has them (matched by step id). After an answer is complete, the
  // load has them all, so any left without an id go too.
  const [liveSteps, setLiveSteps] = useState<HistoryStep[]>([]);
  const refreshForCompleteAnswer = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const t = TEXT[lang];

  // Another conversation's live steps don't belong in this one, and opening
  // the history afresh loads everything said so far.
  useEffect(() => {
    setLiveSteps([]);
  }, [conversationUid, loadKey]);

  useEffect(() => {
    if (!following || loadKey === 0) return;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribers = [
      requestSent.subscribe(() => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => setRefreshKey(key => key + 1), REFRESH_AFTER_REQUEST_MS);
      }),
      streamAnnounced.subscribe(({ key, info }) => {
        if (!info.caption && !info.board) return;
        const step: HistoryStep = {
          key: `live:${key}`,
          stepId: info.stepId != null ? String(info.stepId) : undefined,
          text: info.caption ?? '',
          lang: info.caption ? (textDirection(info.caption) === 'rtl' ? 'ar' : 'en') : lang,
          board: info.board,
        };
        setLiveSteps(current => (current.some(other => other.key === step.key) ? current : [...current, step]));
      }),
      answerComplete.subscribe(() => {
        clearTimeout(refreshTimer);
        refreshForCompleteAnswer.current = true;
        setRefreshKey(key => key + 1);
      }),
    ];
    return () => {
      clearTimeout(refreshTimer);
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [following, loadKey, lang]);

  useEffect(() => {
    if (loadKey === 0) return;
    // Nothing asked yet in this conversation, so there's nothing to load.
    if (!conversationUid) {
      setLoad({ status: 'ready', entries: [], conversationUid });
      return;
    }

    let cancelled = false;
    // Keep what's showing while the same conversation reloads; another one,
    // or an empty list, waits visibly.
    setLoad(current => (current.status === 'ready' && current.conversationUid === conversationUid && current.entries.length > 0
      ? current
      : { status: 'loading' }));
    getConversationLite({ conversationUid }, {})
      .then(result => {
        if (cancelled) return;
        if (result.error) {
          throw new ApiError(result.error.code, result.error.description);
        }
        const entries = toEntries(result.data?.messages ?? []);
        const saved = new Set(entries.flatMap(entry => (entry.kind === 'step' && entry.step.stepId ? [entry.step.stepId] : [])));
        const answerSaved = refreshForCompleteAnswer.current;
        refreshForCompleteAnswer.current = false;
        setLiveSteps(current => current.filter(step => (step.stepId ? !saved.has(step.stepId) : !answerSaved)));
        setLoad({ status: 'ready', entries, conversationUid });
      })
      .catch(err => {
        if (!cancelled) setLoad({ status: 'error', message: errorMessage(err, lang), conversationUid });
      });
    return () => {
      cancelled = true;
    };
  }, [loadKey, retries, conversationUid, refreshKey]);

  // What was loaded, then what has streamed in since (and isn't saved yet).
  const entries = useMemo(() => (load.status === 'ready'
    ? [...load.entries, ...liveSteps.map((step): Entry => ({ kind: 'step', step }))]
    : undefined), [load, liveSteps]);

  const steps = useMemo(
    () => (entries ?? []).flatMap(entry => (entry.kind === 'step' ? [entry.step] : [])),
    [entries],
  );
  const reportSteps = useRef(onStepsChange);
  useLayoutEffect(() => {
    reportSteps.current = onStepsChange;
  });
  useEffect(() => {
    reportSteps.current(steps);
  }, [steps]);
  const images = (entries ?? []).flatMap(entry => (entry.kind === 'user' && entry.image ? [entry.image] : []));

  // What the chat shows: the user's messages, and between them the tutor's
  // answers, each answer's steps together in one bubble.
  const blocks = useMemo(() => {
    const result: ({ kind: 'user'; entry: Extract<Entry, { kind: 'user' }> } | { kind: 'answer'; key: string; steps: HistoryStep[] })[] = [];
    for (const entry of entries ?? []) {
      if (entry.kind === 'user') {
        result.push({ kind: 'user', entry });
        continue;
      }
      const last = result[result.length - 1];
      if (last?.kind === 'answer') last.steps.push(entry.step);
      else result.push({ kind: 'answer', key: entry.step.key, steps: [entry.step] });
    }
    return result;
  }, [entries]);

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
          <button type='button' className='conv-history-retry' onClick={() => setRetries(n => n + 1)}>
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
                url={block.entry.image.url}
                text={block.entry.text}
                label={t.image}
                onOpen={() => onOpenImage(images, images.indexOf(block.entry.image!))}
              />
            ) : (
              // Only the text follows its language; the bubble keeps the
              // panel's direction, so its corner stays on the user's side.
              <div key={block.entry.key} className='conv-history-user'>
                {block.entry.source === 'audio' && <Mic className='conv-history-user-icon' strokeWidth={2.25} aria-label={t.voice} />}
                {block.entry.source === 'image' && <Image className='conv-history-user-icon' strokeWidth={2.25} aria-label={t.image} />}
                {block.entry.text ? <UserText text={block.entry.text} /> : <span dir='auto'>{block.entry.source === 'audio' ? t.voice : t.image}</span>}
              </div>
            )
          ) : (
            // The tutor's answer: its steps in one bubble, each its own
            // section, opened on its own.
            <div key={block.key} className={`conv-history-answer ${block.steps.some(step => step.board) ? 'has-board' : ''}`}>
              {block.steps.map(step => (
                // Not a <button>: the board inside is a frame, which a button
                // can't hold.
                <div
                  key={step.key}
                  role='button'
                  tabIndex={0}
                  data-key={step.key}
                  className={`conv-history-step ${step.board ? 'has-board' : ''} ${step.key === selectedKey ? 'selected' : ''}`}
                  aria-current={step.key === selectedKey ? 'true' : undefined}
                  onClick={() => onSelect(step)}
                  // A tap or click doesn't focus it (Chrome on Android would
                  // ring it as if by keyboard); Tab still does.
                  onMouseDown={event => event.preventDefault()}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelect(step);
                    }
                  }}
                >
                  {/* The board first: it floats to the end, and the text wraps
                      beside it and on under it. Only the text follows its
                      language (the step's is the conversation's, not
                      necessarily the text's); the bubble keeps the panel's
                      direction, like the live caption. */}
                  {step.board && (
                    <BoardThumbnail board={step.board} dir={step.lang === 'en' ? 'ltr' : 'rtl'} label={t.board} />
                  )}
                  {step.text && <span className='conv-history-step-text' dir='auto'>{step.text}</span>}
                </div>
              ))}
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
function UserImage({ url, text, label, onOpen }: { url: string; text: string | undefined; label: string; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className='conv-history-user'>
        <Image className='conv-history-user-icon' strokeWidth={2.25} aria-hidden='true' />
        {text ? <UserText text={text} /> : <span dir='auto'>{label}</span>}
      </div>
    );
  }

  return (
    <div className='conv-history-user has-image'>
      <button type='button' className='conv-history-user-image' onClick={onOpen} aria-label={label}>
        <img src={url} alt={text ?? label} loading='lazy' onError={() => setFailed(true)} />
      </button>
      {text && <UserText text={text} className='conv-history-user-caption' />}
    </div>
  );
}

// The step's board, at half the panel's whiteboard, under its text. Only a
// picture of it: tapping goes to the step, which shows it full size.
function BoardThumbnail({ board, dir, label }: { board: BoardData; dir: 'rtl' | 'ltr'; label: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useBoardFit(containerRef, contentRef, board);

  return (
    <div ref={containerRef} className='conv-history-step-board' role='img' aria-label={label} inert>
      <div ref={contentRef} className='panel-content-whiteboard-content'>
        <BoardView board={board} dir={dir} />
      </div>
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

