import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, errorMessage } from '../api/rest/apiError';
import { getConversationLite } from '../api/rest/services/conversations';
import { getAnswerPage } from '../api/books';
import type { ChatImage } from '../api/conversationImages';
import { answerComplete, answerHeard, lineHeard, requestSent, streamAnnounced } from '../lib/conversationEvents';
import { onThinkingStarted } from '../lib/aiThinking';
import { lineOrder, sortLiveSteps, toEntries, type Entry, type HistoryStep } from '../lib/conversationEntries';
import { textDirection } from '../lib/textDirection';
import { stripTashkeelDeep, useHideTashkeel } from '../lib/tashkeel';
import { rememberStepBoard } from '../lib/stepBoards';

// The current conversation as the chat shows it, for every platform (moved
// from the web's ConversationHistory, where it was tested): what was saved
// (getConversationLite), then the companion's steps as they stream in, until
// a load has them. Each line of a step comes as a stream of its own; they're
// joined into the step, as a load shows it, in their places whatever order
// they came in. A live step goes once its own answer has it saved (matched by
// step id among the answers saved since the request; step ids are unique
// across the conversation, 2026-10-31, but they once repeated, so the
// narrower match stays as a safeguard). While following, the conversation
// loads again a moment after a question (the server has saved it by then:
// the learner's message shows from it), and once the answer is complete, to
// reconcile the live steps with the saved ones (their audio, for play). Not
// at each step (2026-11-20, the user's call): each load of the whole
// conversation was parsed, drawn and its boards fitted again, while the live
// steps already showed all of it. A load keeps what came back unchanged
// (keepUnchanged), so only what changed is drawn again.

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

export function useConversationFeed({ loadKey, conversationUid, following, lang, playingCaption, playingStepId }: {
  // Bumped each time the chat is opened afresh (0: not opened yet, nothing loads).
  loadKey: number;
  // The current conversation; none before its first message.
  conversationUid: string | undefined;
  // Following the conversation as it goes: reloads, and live steps.
  following: boolean;
  lang: 'ar' | 'en';
  // The line the live answer is speaking, while it plays or is paused, and the step it's of.
  playingCaption?: string;
  playingStepId?: string;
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
  // The live answer shows in the order it's said, as the board and captions
  // follow it (2026-11-01, the user's call: lines arrive ahead of the voice,
  // and a reload brought saved steps not said yet): a line announced live
  // shows only once it's heard (lineHeard), saved or live, and the options
  // once all of it is; played to its end or stopped (answerHeard), all of it.
  // By line id (unique across the conversation, as step ids).
  const announcedLines = useRef(new Set<string>());
  const heardLines = useRef(new Set<string>());
  const [heardVersion, setHeardVersion] = useState(0);

  // Another conversation's live steps don't belong in this one, and opening
  // the chat afresh loads everything said so far. (Not a conversation just
  // started getting its uid: its answer is streaming in.)
  const last = useRef({ uid: conversationUid, loadKey });
  useEffect(() => {
    const justStarted = last.current.uid === undefined && conversationUid !== undefined && last.current.loadKey === loadKey;
    last.current = { uid: conversationUid, loadKey };
    if (!justStarted) {
      setLiveSteps([]);
      announcedLines.current = new Set();
      heardLines.current = new Set();
    }
  }, [conversationUid, loadKey]);

  // What's been announced and heard of the live answer, followed from the
  // start (not only once the chat's been opened: opened mid-answer, lines
  // that had come but weren't said yet showed at once).
  useEffect(() => {
    const unsubscribers = [
      streamAnnounced.subscribe(({ info }) => {
        if (info.lineId) announcedLines.current.add(info.lineId);
      }),
      lineHeard.subscribe(({ lineId }) => {
        if (!lineId || heardLines.current.has(lineId)) return;
        heardLines.current.add(lineId);
        setHeardVersion(n => n + 1);
      }),
      answerHeard.subscribe(() => {
        let changed = false;
        for (const lineId of announcedLines.current) {
          if (heardLines.current.has(lineId)) continue;
          heardLines.current.add(lineId);
          changed = true;
        }
        if (changed) setHeardVersion(n => n + 1);
      }),
    ];
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, []);

  useEffect(() => {
    if (!following || loadKey === 0) return;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    // A new question: the answers saved so far (the new one's steps are matched only against answers saved after
    // this; live steps from before it go at the next load), and a reload a moment later, which brings the question.
    const questionAsked = () => {
      answersBefore.current = new Set(savedAnswerUids.current);
      liveBefore.current = new Set(liveKeys.current);
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => setRefreshKey(key => key + 1), REFRESH_AFTER_REQUEST_MS);
    };
    const unsubscribers = [
      requestSent.subscribe(questionAsked),
      // Also as the server starts thinking about one (its status): a spoken question (hands-free voice) sends no
      // request message, so the learner's question came only with a later load, e.g. opening the conversation again
      // (2026-12-01, the user: the question by the AI's status; its answer streams as a typed one's).
      onThinkingStarted(questionAsked),
      streamAnnounced.subscribe(({ key, info }) => {
        if (!info.caption && !info.board) return;
        // (Step and line ids are unique across answers, `<message uid>-s-…`;
        // the request in the key is kept from when they weren't.)
        const stepKey = info.stepId !== undefined ? `live:${info.requestId ?? ''}:${info.stepId}` : `live:${key}`;
        const lineKey = key;
        const answerPage = getAnswerPage();
        setLiveSteps(current => {
          const lang0 = info.lang ?? (info.caption ? (textDirection(info.caption) === 'rtl' ? 'ar' as const : 'en' as const) : lang);
          const line = info.caption ? { order: lineOrder(info), text: info.caption, lang: lang0, lineId: info.lineId } : undefined;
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
            lines: liveLines.map(item => ({ text: item.text, lang: item.lang, lineId: item.lineId })),
            liveLines,
            board: existing?.board ?? info.board,
            lineIds: existing?.lineIds ?? info.stepLineIds,
            lineKeys: [...(existing?.lineKeys ?? []), lineKey],
            requestId: existing?.requestId ?? info.requestId,
            stepIndex: existing?.stepIndex ?? info.stepIndex,
            // The page asked about, as a saved step's (not yet saved, the
            // answer doesn't say).
            bookUid: existing ? existing.bookUid : answerPage?.bookUid,
            pageIndex: existing ? existing.pageIndex : answerPage?.pageIndex,
          };
          return sortLiveSteps(existing ? current.map(other => (other === existing ? step : other)) : [...current, step]);
        });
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
        // Saved boards, for a live line switching to one (see lib/stepBoards).
        for (const entry of entries) {
          const step = entry.kind === 'step' ? entry.step : undefined;
          if (!step?.stepId || !step.board) continue;
          const lineIds = step.lineIds ?? [];
          const lineVisuals = new Map(lineIds.flatMap((id, i) => (step.lineVisuals?.[i] ? [[id, step.lineVisuals[i]!] as const] : [])));
          rememberStepBoard(step.stepId, { board: step.board, lineIds, lineVisuals });
        }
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
        // What came back unchanged keeps its objects (shared), so what's drawn
        // from it isn't drawn again (the chat's memoised parts, its boards'
        // fits): a reload costs only what changed.
        setLoad(current => ({
          status: 'ready',
          entries: current.status === 'ready' && current.conversationUid === conversationUid ? keepUnchanged(current.entries, entries) : entries,
          conversationUid,
          askedAt,
        }));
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

  // The history without Arabic's marks when the learner hides them (lib/tashkeel): the saved and the live answer's
  // steps alike, before a line is shown (the live one kept them until its saved copy came, 2026-12-01; its words still
  // light up as said, the caption matched with or without marks, core's useCaptionWord).
  const hideTashkeel = useHideTashkeel();
  const saved = useMemo(
    () => (load.status !== 'ready' ? undefined : hideTashkeel ? stripTashkeelDeep(load.entries) : load.entries),
    [load, hideTashkeel],
  );
  const live = useMemo(() => (hideTashkeel ? liveSteps.map(stripTashkeelDeep) : liveSteps), [liveSteps, hideTashkeel]);
  const entries = useMemo(() => {
    if (load.status !== 'ready' || !saved) return undefined;
    const all = [...saved, ...live.map((step): Entry => ({ kind: 'step', step }))];
    // Not heard yet (see announcedLines): left out, a step with none heard
    // with it, and the options while any of it is still to come.
    const announced = announcedLines.current;
    const heard = heardLines.current;
    const waiting = (lineId: string | undefined) => !!lineId && announced.has(lineId) && !heard.has(lineId);
    const stillToCome = [...announced].some(lineId => !heard.has(lineId));
    if (!stillToCome) return all;
    // Only the options of the answer still coming: those the learner has
    // just answered (an option picked, a new answer on its way) stay (the
    // user, 2026-11-20; they were hidden until the new answer was all heard).
    const lastOptions = all.map(entry => entry.kind).lastIndexOf('options');
    const answerStart = all.slice(0, lastOptions).map(entry => entry.kind).lastIndexOf('user') + 1;
    const optionsWaiting = lastOptions >= 0 && all.slice(answerStart, lastOptions).some(entry => entry.kind === 'step'
      && ((entry.step.lineIds ?? []).some(waiting) || !!entry.step.lines?.some(line => waiting(line.lineId))));
    return all.flatMap((entry, i): Entry[] => {
      if (entry.kind === 'options') return i === lastOptions && optionsWaiting ? [] : [entry];
      if (entry.kind !== 'step') return [entry];
      const step = entry.step;
      const ids = step.lineIds ?? step.lines?.map(line => line.lineId).filter((id): id is string => !!id) ?? [];
      if (!ids.some(waiting) && !step.lines?.some(line => waiting(line.lineId))) return [entry];
      if (ids.length && ids.every(waiting)) return [];
      const lines = step.lines?.filter(line => !waiting(line.lineId));
      if (step.lines?.length && !lines?.length) return [];
      return [{ ...entry, step: { ...step, lines, text: lines?.map(line => line.text).join('\n') ?? step.text } }];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, saved, live, heardVersion]);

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
    // By its step's id, the same live and saved (by the line's text alone, the saved copy coming in mid-answer lost
    // it: its text not the caption's exactly, its board then shown at its end, 2026-12-01); else by the text.
    if (playingStepId !== undefined) {
      for (let i = steps.length - 1; i >= 0; i--) if (steps[i].stepId !== undefined && String(steps[i].stepId) === playingStepId) return steps[i].key;
    }
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (step.lines?.some(line => line.text === playingCaption) || (!step.lines?.length && step.text.includes(playingCaption))) return step.key;
    }
    return undefined;
  }, [playingCaption, playingStepId, steps]);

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

// A step as the chat knows it (its React key, its entrance): the same
// whether it's the live copy, streamed in, or the saved one a load replaces
// it with (their feed keys differ). Its step id, the same on the socket and
// in getConversationLite (`<message uid>-s-<step>`); without one, the part
// its lines' ids share (`<message uid>-s-<step>-l-<line>`), else its first
// line.
export function feedEntryKey(step: HistoryStep) {
  if (step.stepId) return `step:${step.stepId}`;
  const lineId = step.lineIds?.[0] ?? step.lines?.find(line => line.lineId)?.lineId ?? step.audio?.[0]?.lineId;
  const stepPart = lineId?.replace(/-l-\d+$/, '');
  return stepPart ? `step:${stepPart}` : `step::${step.lines?.[0]?.text ?? step.text.slice(0, 80)}`;
}

// A line as the chat knows it: its id (the same live and saved), else its
// step's and its place.
export const feedLineKey = (step: HistoryStep, index: number) =>
  step.lines?.[index]?.lineId ?? `${feedEntryKey(step)}:line:${index}`;

// `next`, with each entry the same as one in `previous` (same key, same
// content) replaced by that one.
function keepUnchanged<T extends { kind: string }>(previous: T[], next: T[]): T[] {
  const keyOf = (entry: T) => {
    const value = entry as unknown as { key?: string; step?: { key: string } };
    return `${entry.kind}:${value.step?.key ?? value.key ?? ''}`;
  };
  const before = new Map(previous.map(entry => [keyOf(entry), entry]));
  return next.map(entry => {
    const old = before.get(keyOf(entry));
    return old && JSON.stringify(old) === JSON.stringify(entry) ? old : entry;
  });
}
