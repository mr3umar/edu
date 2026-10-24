import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, Maximize2, Mic, Play, RefreshCw } from 'lucide-react';
import type { GetConversationLite } from '../domain';
import type { BoardData, BoardLines } from '../types/book';
import type { StreamInfo } from '../audioStreamPlayer';
import { getConversationLite } from '../api/rest/services/conversations';
import { ApiError, errorMessage } from '../api/rest/apiError';
import { lineDirection, textDirection } from '../lib/textDirection';
import { inlineHtml, looksLikeHtml } from '../lib/inlineHtml';
import { useBoardFit } from '../lib/useBoardFit';
import { useKeepScroll } from '../lib/useKeepScroll';
import { useLoadingPlaceholder } from '../lib/useLoadingPlaceholder';
import BoardView from './board/BoardView';
import { parseBoardData } from '../lib/boardData';
import { CaptionWords } from './CaptionText';
import MathText from './MathText';
import { resolveUploadUrl, type ChatImage } from '../api/conversationImages';
import { answerComplete, requestSent, stepAnnounced, streamAnnounced } from '../lib/conversationEvents';

type LiteMessage = GetConversationLite['Data']['messages'][number];
type Step = NonNullable<LiteMessage['assistant']>['steps'][number];

// One step of an answer, as the panel shows it when picked from the history:
// what the tutor said beside what it put on the board.
export type HistoryStep = {
  key: string;
  // The lesson step it was, to match a step shown live with the saved one.
  stepId?: string;
  // Its lines' recorded audio, in order, with what each says (its caption
  // while it plays), to play from the step view (a play button shows only
  // for a step that has some), and the page's part it's about (in the
  // spotlight as it plays, as live). Lines without audio are left out.
  audio?: { url: string; caption: string; lineId: string; lang: 'ar' | 'en'; partId?: string }[];
  // What it says line by line, each in its language (for its direction).
  lines?: { text: string; lang: 'ar' | 'en' }[];
  // Its lines' ids and class names in order, for revealing its board's
  // parts line by line.
  lineIds?: string[];
  lineClassNames?: string[];
  text: string;
  lang: 'ar' | 'en';
  board: BoardData | undefined;
  // The book and page (its position, as getCurrentPageIndex) it was about,
  // if the answer says (see the tutor panel's page button).
  bookUid?: string;
  pageIndex?: number;
  // A live step's lines so far, so a line announced twice isn't added twice.
  lineKeys?: string[];
  // A live step's: its answer (request), its place in it, and its lines with
  // their places in the step, so steps and lines show in order whatever
  // order they're announced in.
  requestId?: string;
  stepIndex?: number;
  liveLines?: { order: number; text: string; lang: 'ar' | 'en' }[];
  // A saved step's message (its answer), to tell answers apart.
  messageUid?: string;
};

// A live line's place in its step (the step's line ids, from 'new-step');
// unknown, after the known ones, in the order they come.
const lineOrder = (info: StreamInfo) => {
  const index = info.lineId && info.stepLineIds ? info.stepLineIds.indexOf(info.lineId) : -1;
  return index >= 0 ? index : Number.MAX_SAFE_INTEGER;
};

// An answer's live steps by their place in it (stepIndex), the answers in
// the order they came; steps without a place keep theirs.
function sortLiveSteps(steps: HistoryStep[]): HistoryStep[] {
  const answers: string[] = [];
  for (const step of steps) if (!answers.includes(step.requestId ?? '')) answers.push(step.requestId ?? '');
  return answers.flatMap(answer => {
    const own = steps.filter(step => (step.requestId ?? '') === answer);
    return own
      .map((step, i) => ({ step, i }))
      .sort((a, b) => (a.step.stepIndex ?? a.i) - (b.step.stepIndex ?? b.i) || a.i - b.i)
      .map(({ step }) => step);
  });
}

// What the history lists: what the user sent, and the tutor's answers step by
// step. The rest (page images, analyses, instructions) is the tutor's own
// context, not part of the conversation as the user saw it.
type Entry =
  | { kind: 'user'; key: string; text: string | undefined; source: 'text' | 'audio' | 'image'; image?: ChatImage }
  | { kind: 'step'; step: HistoryStep }
  // The question an answer ended on: its options (simple HTML, as live).
  | { kind: 'options'; key: string; options: string[] };

// What a step says: its lines, each on a line of its own.
const stepText = (step: Step) => (step.lines ?? []).map(line => line.textToSay).filter(Boolean).join('\n');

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
      case 'assistant': {
        const lineAudio = new Map((message.linesAudio ?? []).map(audio => [audio.lineId, audio.url]));
        const options = (message.assistant?.options ?? []).filter(option => option?.trim());
        const steps: Entry[] = (message.assistant?.steps ?? [])
          .filter((step: Step) => stepText(step) || step.boardContent)
          .map((step: Step, i: number) => ({
            kind: 'step',
            step: {
              key: `${message.uid}:${step.stepId ?? i}`,
              stepId: step.stepId != null ? String(step.stepId) : undefined,
              audio: (step.lines ?? []).flatMap(line => {
                const url = lineAudio.get(line.lineId);
                return url ? [{ url: resolveUploadUrl(url), caption: line.textToSay, lineId: line.lineId, lang: line.lang, partId: line.partId != null && line.partId !== '' ? String(line.partId) : undefined }] : [];
              }),
              lines: (step.lines ?? []).filter(line => line.textToSay).map(line => ({ text: line.textToSay, lang: line.lang })),
              lineIds: (step.lines ?? []).map(line => line.lineId),
              lineClassNames: (step.lines ?? []).map(line => line.className),
              text: stepText(step),
              lang: step.lines?.[0]?.lang ?? 'ar',
              // Its HTML, or a maths board's parts (long division…, see
              // parseBoardData).
              board: parseBoardData(step.boardContent),
              bookUid: message.assistant?.bookUid || undefined,
              pageIndex: message.assistant?.pageIndex ?? undefined,
              messageUid: message.uid,
            },
          }));
        return options.length ? [...steps, { kind: 'options', key: `${message.uid}:options`, options }] : steps;
      }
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
  // `loadKey`: for a conversation not started yet, which load it was (one
  // getting its uid by the same load is starting, not another opened).
  | { status: 'ready'; entries: Entry[]; conversationUid: string | undefined; loadKey?: number }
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
    openBoard: 'Play',
    showLive: 'Back to the live answer',
  },
  ar: {
    title: 'المحادثة',
    empty: 'لا توجد رسائل بعد. اسأل المعلم أي سؤال للبدء.',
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
  const [loaded, setLoad] = useState<Load>(LOADING);
  // What was loaded belongs to one conversation: right after switching to
  // another (before its load has even started), it counts as loading, so the
  // one left behind never shows for a frame.
  // A conversation just started (no uid until its first message) isn't
  // another one: what shows stays (its live answer), no placeholder.
  // (Opening another from the list loads afresh: a new loadKey.)
  const started = loaded.status === 'ready' && loaded.conversationUid === undefined && loaded.loadKey === loadKey;
  const load: Load = loaded.status !== 'loading' && loaded.conversationUid !== conversationUid && !started ? LOADING : loaded;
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
  // The saved answers (their messages' uids), and those saved when the last
  // request was sent (see requestSent below); the live steps' keys then.
  const savedAnswerUids = useRef(new Set<string>());
  const answersBefore = useRef<Set<string> | undefined>(undefined);
  const liveKeys = useRef<string[]>([]);
  const liveBefore = useRef(new Set<string>());
  const listRef = useRef<HTMLDivElement>(null);
  const t = TEXT[lang];

  // Another conversation's live steps don't belong in this one, and opening
  // the history afresh loads everything said so far.
  // (Not a conversation just started getting its uid: its answer is
  // streaming in.)
  const last = useRef({ uid: conversationUid, loadKey });
  useEffect(() => {
    const justStarted = last.current.uid === undefined && conversationUid !== undefined && last.current.loadKey === loadKey;
    last.current = { uid: conversationUid, loadKey };
    if (!justStarted) setLiveSteps([]);
  }, [conversationUid, loadKey]);

  useEffect(() => {
    if (!following || loadKey === 0) return;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribers = [
      requestSent.subscribe(() => {
        // The answers saved so far: the new one's steps are matched only
        // against answers saved after this (step ids repeat from answer to
        // answer). Live steps from before it go at the next load.
        answersBefore.current = new Set(savedAnswerUids.current);
        liveBefore.current = new Set(liveKeys.current);
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => setRefreshKey(key => key + 1), REFRESH_AFTER_REQUEST_MS);
      }),
      // Each line of a step comes as a stream of its own; they're joined
      // into the step's entry, as a load shows it.
      streamAnnounced.subscribe(({ key, info }) => {
        if (!info.caption && !info.board) return;
        // Answers reuse step and line ids: told apart by the request.
        const stepKey = info.stepId !== undefined ? `live:${info.requestId ?? ''}:${info.stepId}` : `live:${key}`;
        const lineKey = key;
        setLiveSteps(current => {
          const lang0 = info.lang ?? (info.caption ? (textDirection(info.caption) === 'rtl' ? 'ar' as const : 'en' as const) : lang);
          const line = info.caption ? { order: lineOrder(info), text: info.caption, lang: lang0 } : undefined;
          const existing = current.find(other => other.key === stepKey);
          if (existing?.lineKeys?.includes(lineKey)) return current;
          // Its lines in their places in the step, whatever order they came in.
          const liveLines = [...(existing?.liveLines ?? []), ...(line ? [line] : [])]
            .map((item, i) => ({ item, i }))
            .sort((x, y) => x.item.order - y.item.order || x.i - y.i)
            .map(({ item }) => item);
          const step: HistoryStep = {
            key: stepKey,
            stepId: existing?.stepId ?? (info.stepId != null ? String(info.stepId) : undefined),
            text: liveLines.map(item => item.text).join('\n'),
            lang: liveLines[0]?.lang ?? existing?.lang ?? lang0,
            lines: liveLines.map(item => ({ text: item.text, lang: item.lang })),
            liveLines,
            board: existing?.board ?? info.board,
            lineIds: existing?.lineIds ?? info.stepLineIds,
            lineKeys: [...(existing?.lineKeys ?? []), lineKey],
            requestId: existing?.requestId ?? info.requestId,
            stepIndex: existing?.stepIndex ?? info.stepIndex,
          };
          return sortLiveSteps(existing ? current.map(other => (other === existing ? step : other)) : [...current, step]);
        });
      }),
      // A new step announced: the one before it is saved, so the chat
      // reloads to have it (with its audio) step by step, not only once the
      // whole answer is in.
      stepAnnounced.subscribe(() => {
        clearTimeout(refreshTimer);
        setRefreshKey(key => key + 1);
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
      setLoad({ status: 'ready', entries: [], conversationUid, loadKey });
      return;
    }

    let cancelled = false;
    // Keep what's showing while the same conversation reloads, or one just
    // started gets its uid (no placeholder as its first message is sent);
    // another one, or an empty list, waits visibly.
    setLoad(current => (current.status === 'ready'
      && ((current.conversationUid === conversationUid && current.entries.length > 0)
        || (current.conversationUid === undefined && current.loadKey === loadKey))
      ? current
      : { status: 'loading' }));
    getConversationLite({ conversationUid }, {})
      .then(result => {
        if (cancelled) return;
        if (result.error) {
          throw new ApiError(result.error.code, result.error.description);
        }
        const entries = toEntries(result.data?.messages ?? []);
        // A live step goes once its own answer has it: matched by step id
        // among the answers saved since the request (ids repeat across
        // answers; matched against all of them, the new answer's steps went
        // as soon as a reload came back, the earlier answer having the same
        // ids). Before any request (nothing to tell them apart by), all.
        const before = answersBefore.current;
        const saved = new Set(entries.flatMap(entry => (
          entry.kind === 'step' && entry.step.stepId && !(before && entry.step.messageUid && before.has(entry.step.messageUid))
            ? [entry.step.stepId]
            : [])));
        savedAnswerUids.current = new Set(entries.flatMap(entry => (entry.kind === 'step' && entry.step.messageUid ? [entry.step.messageUid] : [])));
        const answerSaved = refreshForCompleteAnswer.current;
        refreshForCompleteAnswer.current = false;
        const older = liveBefore.current;
        liveBefore.current = new Set();
        setLiveSteps(current => current.filter(step => !older.has(step.key) && (step.stepId ? !saved.has(step.stepId) : !answerSaved)));
        setLoad({ status: 'ready', entries, conversationUid });
      })
      .catch(err => {
        if (!cancelled) setLoad({ status: 'error', message: errorMessage(err, lang), conversationUid });
      });
    return () => {
      cancelled = true;
    };
  }, [loadKey, retries, conversationUid, refreshKey]);

  useEffect(() => {
    liveKeys.current = liveSteps.map(step => step.key);
  }, [liveSteps]);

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
  // The step the live answer is speaking: the latest one with the line being
  // spoken.
  const playingKey = useMemo(() => {
    if (!playing) return undefined;
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (step.lines?.some(line => line.text === playing.caption) || (!step.lines?.length && step.text.includes(playing.caption))) return step.key;
    }
    return undefined;
  }, [playing, steps]);

  // What the chat shows: the user's messages, and between them the tutor's
  // answers, each answer's steps together in one bubble.
  const blocks = useMemo(() => {
    const result: ({ kind: 'user'; entry: Extract<Entry, { kind: 'user' }> } | { kind: 'answer'; key: string; steps: HistoryStep[]; options?: { key: string; options: string[] } })[] = [];
    for (const entry of entries ?? []) {
      if (entry.kind === 'user') {
        result.push({ kind: 'user', entry });
        continue;
      }
      const last = result[result.length - 1];
      // Options go at the end of their answer's bubble.
      if (entry.kind === 'options') {
        const options = { key: entry.key, options: entry.options };
        if (last?.kind === 'answer') last.options = options;
        else result.push({ kind: 'answer', key: entry.key, steps: [], options });
        continue;
      }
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
// A step as the chat's animation knows it (see `seen`): the same whether
// it's the live copy, streamed in, or the saved one a load replaces it with
// (their keys differ): its step id and first line.
function entryKey(step: HistoryStep) {
  return `step:${step.stepId ?? ''}:${step.lines?.[0]?.text ?? step.text.slice(0, 80)}`;
}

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

