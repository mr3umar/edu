import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type { HistoryStep } from '../lib/conversationEntries';
import { LINE_ENDED, nextReached, scrolledBoard, type ReachedLines } from '../lib/chatScrollBoard';
import { feedEntryKey } from './useConversationFeed';

// The chat's boards as far as they've got, for both apps (lib/chatScrollBoard):
// a board stuck at the chat's top goes on with the reading (only forward);
// a step the live answer has played through keeps its end (2026-11-25, the
// user's call: not back to its start once the answer moved on); out of view
// below, each starts again. By the step's entry key (feedEntryKey: the same
// live and saved, so what it reached outlives the answer's reload).
// `report(key, at)`: what a step's board sees, by its entry key: -2 out of
// view below, -3 its text wholly above the chat (read past: at its end, so a
// board scrolled back up to comes in as it ended), -1 not stuck, else the line
// it's at. `seen(stuck, below, above)`: the same for the whole chat at once
// (the web measures it so).
// Kept in a store (`useChatBoardsReadStore`), each answer reading its own steps (`useReadBoards`): a line going under
// a board renders only its answer, not the whole chat (the phone's chat re-rendered whole with each, 50–150ms in
// development while scrolling; 2026-11-26). `useChatBoardsRead` gives them all at once (`boards`), as before.

// A board as far as it got; `ended`: at its end — read past, or the live answer played it through — not being read
// line by line: the apps draw it at once, not animated to it (2026-11-26).
export type ReadBoard = NonNullable<ReturnType<typeof scrolledBoard>> & { ended: boolean };

export type ChatBoardsStore = {
  // Its board as far as it got, by entry key (the same object while its line stays, for the memoised boards).
  get: (key: string) => ReadBoard | undefined;
  // Every key with one (`useChatBoardsRead`'s `boards`).
  keys: () => string[];
  subscribe: (listener: () => void) => () => void;
  // Changes each time anything does.
  version: () => number;
};

export function useChatBoardsReadStore(steps: HistoryStep[], playingKey: string | undefined) {
  const reached = useRef<ReachedLines>({});
  const stepsNow = useRef(steps);
  const cache = useRef(new Map<string, ReadBoard>());
  const listeners = useRef(new Set<() => void>());
  const version = useRef(0);
  const notify = useCallback(() => {
    version.current += 1;
    listeners.current.forEach(listener => listener());
  }, []);
  // The steps changing (an answer coming in, the feed's reload): worked out afresh.
  if (stepsNow.current !== steps) {
    stepsNow.current = steps;
    cache.current = new Map();
  }
  useEffect(() => {
    notify();
  }, [steps, notify]);
  const store = useMemo<ChatBoardsStore>(() => ({
    get: key => {
      const line = reached.current[key];
      if (line === undefined) return undefined;
      const id = `${key}:${line}`;
      let entry = cache.current.get(id);
      if (!entry) {
        const step = stepsNow.current.find(item => feedEntryKey(item) === key);
        const board = step ? scrolledBoard(step, stepsNow.current, line) : undefined;
        if (!board) return undefined;
        entry = { ...board, ended: line === LINE_ENDED };
        cache.current.set(id, entry);
      }
      return entry;
    },
    keys: () => Object.keys(reached.current),
    subscribe: listener => {
      listeners.current.add(listener);
      return () => listeners.current.delete(listener);
    },
    version: () => version.current,
  }), []);
  const update = useCallback((next: (prev: ReachedLines) => ReachedLines) => {
    const was = reached.current;
    const now = next(was);
    if (now === was) return;
    reached.current = now;
    notify();
  }, [notify]);
  // The live answer leaving a step (on to the next, or done): that one ended.
  const playing = useRef<string | undefined>(undefined);
  useEffect(() => {
    const was = playing.current;
    const step = playingKey ? steps.find(item => item.key === playingKey) : undefined;
    playing.current = step ? feedEntryKey(step) : undefined;
    if (was && was !== playing.current) update(prev => nextReached(prev, { key: was, line: LINE_ENDED }, []));
  }, [playingKey, steps, update]);
  const report = useCallback((key: string, at: number) => {
    if (at === -2) update(prev => nextReached(prev, undefined, [key]));
    else if (at === -3) update(prev => nextReached(prev, undefined, [], [key]));
    else if (at >= 0) update(prev => nextReached(prev, { key, line: at }, []));
  }, [update]);
  const seen = useCallback((stuck: { key: string; line: number } | undefined, below: string[], above: string[] = []) => {
    update(prev => nextReached(prev, stuck, below, above));
  }, [update]);
  return { store, report, seen };
}

// An answer's own steps' boards, by key: renders again only when one of them changes.
export function useReadBoards(store: ChatBoardsStore, keys: string[]): Record<string, ReadBoard> {
  const last = useRef<{ entries: (ReadBoard | undefined)[]; value: Record<string, ReadBoard> }>({ entries: [], value: {} });
  const snapshot = () => {
    const entries = keys.map(key => store.get(key));
    const was = last.current;
    if (entries.length === was.entries.length && entries.every((entry, i) => entry === was.entries[i])) return was.value;
    const value: Record<string, ReadBoard> = {};
    keys.forEach((key, i) => {
      if (entries[i]) value[key] = entries[i]!;
    });
    last.current = { entries, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, snapshot);
}

// Them all at once (the web's chat measures and draws the whole chat together).
export function useChatBoardsRead(steps: HistoryStep[], playingKey: string | undefined) {
  const { store, report, seen } = useChatBoardsReadStore(steps, playingKey);
  const version = useSyncExternalStore(store.subscribe, store.version);
  const boards = useMemo(() => {
    const all: Record<string, ReadBoard> = {};
    for (const key of store.keys()) {
      const entry = store.get(key);
      if (entry) all[key] = entry;
    }
    return all;
    // (by its version: what's in the store changed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, version]);
  return { boards, report, seen };
}
