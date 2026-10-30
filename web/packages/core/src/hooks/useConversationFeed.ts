import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, errorMessage } from '../api/rest/apiError';
import { getConversationLite } from '../api/rest/services/conversations';
import type { ChatImage } from '../api/conversationImages';
import { answerComplete, requestSent, stepAnnounced, streamAnnounced } from '../lib/conversationEvents';
import { lineOrder, sortLiveSteps, toEntries, type Entry, type HistoryStep } from '../lib/conversationEntries';
import { textDirection } from '../lib/textDirection';

// The current conversation as the chat shows it, for every platform (moved
// from the web's ConversationHistory, where it was tested): what was saved
// (getConversationLite), then the companion's steps as they stream in, until
// a load has them. Each line of a step comes as a stream of its own; they're
// joined into the step, as a load shows it, in their places whatever order
// they came in. A live step goes once its own answer has it saved (matched by
// step id among the answers saved since the request: ids repeat across
// answers). While following, the conversation loads again a moment after a
// question (the server has saved it by then), at each new step (the one
// before it is saved, with its audio), and once the answer is complete.

// How long after the user asks something to reload the conversation, so the
// server has saved their message by then.
const REFRESH_AFTER_REQUEST_MS = 700;

export type FeedLoad =
  | { status: 'loading' }
  // `loadKey`: for a conversation not started yet, which load it was (one
  // getting its uid by the same load is starting, not another opened).
  // `askedAt`: when it was asked for (what was sent before it is in it).
  | { status: 'ready'; entries: Entry[]; conversationUid: string | undefined; loadKey?: number; askedAt: number }
  | { status: 'error'; message: string; conversationUid: string | undefined };

// What the chat shows: the user's messages, and between them the
// companion's answers, each answer's steps together in one bubble, the
// options it ended on last.
export type FeedBlock =
  | { kind: 'user'; entry: Extract<Entry, { kind: 'user' }> }
  | { kind: 'answer'; key: string; steps: HistoryStep[]; options?: { key: string; options: string[] } };

const LOADING: FeedLoad = { status: 'loading' };

export type ConversationFeed = {
  // What shows: a conversation switched to counts as loading at once, so the
  // one left behind never shows for a frame.
  load: FeedLoad;
  // Saved, then streamed in since (undefined while loading or failed).
  entries: Entry[] | undefined;
  // The conversation's steps in order, for going from one to the next.
  steps: HistoryStep[];
  blocks: FeedBlock[];
  images: ChatImage[];
  // The step the live answer is speaking: the latest one with that line.
  playingKey: string | undefined;
  // When the load shown was asked for: a message sent before then is in it
  // (for a platform that shows the user's messages before they're saved).
  loadedAt: number;
  retry: () => void;
};

export function useConversationFeed({ loadKey, conversationUid, following, lang, playingCaption }: {
  // Bumped each time the chat is opened afresh (0: not opened yet, nothing loads).
  loadKey: number;
  // The current conversation; none before its first message.
  conversationUid: string | undefined;
  // Following the conversation as it goes: reloads, and live steps.
  following: boolean;
  lang: 'ar' | 'en';
  // The line the live answer is speaking, while it plays or is paused.
  playingCaption?: string;
}): ConversationFeed {
  const [loaded, setLoad] = useState<FeedLoad>(LOADING);
  // A conversation just started (no uid until its first message) isn't
  // another one: what shows stays (its live answer), no placeholder.
  // (Opening another from the list loads afresh: a new loadKey.)
  const started = loaded.status === 'ready' && loaded.conversationUid === undefined && loaded.loadKey === loadKey;
  const load: FeedLoad = loaded.status !== 'loading' && loaded.conversationUid !== conversationUid && !started ? LOADING : loaded;
  const [retries, setRetries] = useState(0);
  // Bumped to reload the conversation while following it.
  const [refreshKey, setRefreshKey] = useState(0);
  // The steps that have streamed in since the last load, until a load has
  // them (matched by step id). After an answer is complete, the load has
  // them all, so any left without an id go too.
  const [liveSteps, setLiveSteps] = useState<HistoryStep[]>([]);
  const refreshForCompleteAnswer = useRef(false);
  // The saved answers (their messages' uids), and those saved when the last
  // request was sent (see requestSent below); the live steps' keys then.
  const savedAnswerUids = useRef(new Set<string>());
  const answersBefore = useRef<Set<string> | undefined>(undefined);
  const liveKeys = useRef<string[]>([]);
  const liveBefore = useRef(new Set<string>());

  // Another conversation's live steps don't belong in this one, and opening
  // the chat afresh loads everything said so far. (Not a conversation just
  // started getting its uid: its answer is streaming in.)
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
        // against answers saved after this. Live steps from before it go at
        // the next load.
        answersBefore.current = new Set(savedAnswerUids.current);
        liveBefore.current = new Set(liveKeys.current);
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => setRefreshKey(key => key + 1), REFRESH_AFTER_REQUEST_MS);
      }),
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
      setLoad({ status: 'ready', entries: [], conversationUid, loadKey, askedAt: Date.now() });
      return;
    }
    let cancelled = false;
    const askedAt = Date.now();
    // Keep what's showing while the same conversation reloads, or one just
    // started gets its uid; another one, or an empty list, waits visibly.
    setLoad(current => (current.status === 'ready'
      && ((current.conversationUid === conversationUid && current.entries.length > 0)
        || (current.conversationUid === undefined && current.loadKey === loadKey))
      ? current
      : LOADING));
    getConversationLite({ conversationUid }, {})
      .then(result => {
        if (cancelled) return;
        if (result.error) throw new ApiError(result.error.code, result.error.description);
        const entries = toEntries(result.data?.messages ?? []);
        // Before any request (nothing to tell answers apart by), all count.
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
        setLoad({ status: 'ready', entries, conversationUid, askedAt });
      })
      .catch(err => {
        // The same conversation showing stays (its refresh failed); else why.
        if (!cancelled) setLoad(current => (current.status === 'ready' && current.conversationUid === conversationUid && current.entries.length > 0
          ? current
          : { status: 'error', message: errorMessage(err, lang), conversationUid }));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadKey, retries, conversationUid, refreshKey]);

  useEffect(() => {
    liveKeys.current = liveSteps.map(step => step.key);
  }, [liveSteps]);

  const entries = useMemo(() => (load.status === 'ready'
    ? [...load.entries, ...liveSteps.map((step): Entry => ({ kind: 'step', step }))]
    : undefined), [load, liveSteps]);

  const steps = useMemo(
    () => (entries ?? []).flatMap(entry => (entry.kind === 'step' ? [entry.step] : [])),
    [entries],
  );
  const images = useMemo(
    () => (entries ?? []).flatMap(entry => (entry.kind === 'user' && entry.image ? [entry.image] : [])),
    [entries],
  );
  const playingKey = useMemo(() => {
    if (playingCaption === undefined) return undefined;
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (step.lines?.some(line => line.text === playingCaption) || (!step.lines?.length && step.text.includes(playingCaption))) return step.key;
    }
    return undefined;
  }, [playingCaption, steps]);

  const blocks = useMemo(() => {
    const result: FeedBlock[] = [];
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

  const loadedAt = load.status === 'ready' ? load.askedAt : 0;
  return { load, entries, steps, blocks, images, playingKey, loadedAt, retry: () => setRetries(n => n + 1) };
}

// A step as the chat's entrance animation knows it: the same whether it's
// the live copy, streamed in, or the saved one a load replaces it with
// (their keys differ): its step id and first line.
export function feedEntryKey(step: HistoryStep) {
  return `step:${step.stepId ?? ''}:${step.lines?.[0]?.text ?? step.text.slice(0, 80)}`;
}
