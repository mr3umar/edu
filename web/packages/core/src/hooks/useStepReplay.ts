import { useCallback, useEffect, useRef, useState } from 'react';
import { showLaser } from '../api/books';
import type { SpeechProgress } from '../lib/captionTiming';
import type { HistoryStep } from '../lib/conversationEntries';
import type { BoardLines } from '../types/book';

// A saved step's recorded audio played back in the step view, for every
// platform (moved from the web's Panel, where it was tested): its lines one
// after another, with the pause the live answer leaves between them, at the
// app's speed; at the end of the step's last line, play goes on into the next
// step with audio (the platform opens it), until paused or the last one ends.
// It stops when another step shows or the step is left, and pauses when the
// companion starts on a new answer. The platform plays a line's audio
// (ReplayAudio: an <audio> element on the web, a buffer source on mobile);
// this decides what plays when.

// After each line, and before going on to the next step, as the live
// answer's pause between its lines and steps (the player's STREAM_GAP_S).
export const STEP_LINE_PAUSE_MS = 1080;

export type ReplayLine = NonNullable<HistoryStep['audio']>[number];

export type ReplayAudio = {
  // Fetches the lines' audio (once each: kept for the session), ready to play.
  load: (urls: string[]) => Promise<void>;
  // Plays line `index` of those loaded last: from where it was paused if it's
  // the one paused, else from its start. Resolves once it's heard; `onEnded`
  // when it has played to its end, `onError` if it can't play.
  play: (index: number, rate: number, callbacks: { onEnded: () => void; onError: (err: unknown) => void }) => Promise<void>;
  // Holds where it is.
  pause: () => void;
  // Lets go of it all (another step).
  stop: () => void;
  setRate: (rate: number) => void;
  // Seconds into the line heard, and its length (0 not known yet).
  position: () => { elapsed: number; total: number } | undefined;
};

export type StepReplay = {
  // Playing, through the pause after a line too.
  playing: boolean;
  // Fetching its audio the first time: the button waits.
  loading: boolean;
  // Asked to play, not heard yet.
  starting: boolean;
  // The line playing (or paused part-way, or the last one once it has
  // ended), whose caption shows; undefined before play.
  line: number | undefined;
  ended: boolean;
  // Part-way through: playing, loading, or paused mid-step.
  midway: boolean;
  toggle: () => Promise<void>;
  pause: () => void;
  getProgress: () => SpeechProgress | undefined;
};

export function useStepReplay(audio: ReplayAudio, {
  lines, rate, busy, nextStepWithAudio, openStep, beforePlay, onError, onItsPage,
}: {
  // The step is about the page open (or says no page): its lines' parts
  // light up as they play. Not on another page: its parts aren't there (it
  // lit up the wrong place); going to its page brings it back.
  onItsPage: boolean;
  // The step shown's lines with audio (none: nothing to play).
  lines: ReplayLine[] | undefined;
  rate: number;
  // The companion is thinking or speaking a new answer: the replay pauses.
  busy: boolean;
  // Where play goes on to, and how it gets there (the step view opens it).
  nextStepWithAudio: HistoryStep | undefined;
  openStep: (step: HistoryStep) => void;
  // Before it starts: the live answer pauses, if it's speaking.
  beforePlay: () => void;
  onError: (reason: unknown) => void;
}): StepReplay {
  const key = lines?.map(line => line.url).join(' ');
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [line, setLine] = useState<number>();
  const lineRef = useRef<number | undefined>(undefined);
  // The last line has ended: its caption stays as it was left.
  const ended = useRef(false);
  const linesRef = useRef(lines);
  linesRef.current = lines;
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const next = useRef(nextStepWithAudio);
  next.current = nextStepWithAudio;
  const callbacks = useRef({ openStep, beforePlay, onError });
  callbacks.current = { openStep, beforePlay, onError };
  // The step it's for, so audio that arrives after the step was left
  // doesn't start.
  const keyRef = useRef(key);
  keyRef.current = key;
  // Loaded and started for this step (the platform holds the audio).
  const started = useRef(false);
  // The next line to play, and whether it's heard now.
  const current = useRef(0);
  const audible = useRef(false);
  // The pause after a line (or before the next step), while it runs: still
  // playing, as far as the controls go.
  const gap = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clearGap = () => {
    clearTimeout(gap.current);
    gap.current = undefined;
  };
  const showLine = (value: number | undefined) => {
    lineRef.current = value;
    setLine(value);
  };

  // Another step (or none): what played stops.
  useEffect(() => () => {
    clearGap();
    audio.stop();
    started.current = false;
    audible.current = false;
    current.current = 0;
    ended.current = false;
    setPlaying(false);
    setLoading(false);
    setStarting(false);
    showLine(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const failed = (reason: unknown) => {
    clearGap();
    audio.stop();
    started.current = false;
    audible.current = false;
    setPlaying(false);
    setStarting(false);
    setLoading(false);
    showLine(undefined);
    callbacks.current.onError(reason);
  };

  // Plays line `index`, then on: the pause, the next line, or at the step's
  // end the next step with audio (opened, and played once it shows).
  const playLine = (index: number, forKey: string | undefined) => {
    current.current = index;
    setStarting(true);
    audio.play(index, rateRef.current, {
      onEnded: () => {
        if (keyRef.current !== forKey) return;
        audible.current = false;
        const count = linesRef.current?.length ?? 0;
        const following = (index + 1) % Math.max(1, count);
        current.current = following;
        if (following === 0) {
          const step = next.current;
          if (step) {
            gap.current = setTimeout(() => {
              gap.current = undefined;
              continuePlaying.current = true;
              callbacks.current.openStep(step);
            }, STEP_LINE_PAUSE_MS);
            return;
          }
          setPlaying(false);
          ended.current = true;
          return;
        }
        gap.current = setTimeout(() => {
          gap.current = undefined;
          playLine(following, forKey);
        }, STEP_LINE_PAUSE_MS);
      },
      onError: err => keyRef.current === forKey && failed(err),
    }).then(() => {
      if (keyRef.current !== forKey) return;
      audible.current = true;
      setPlaying(true);
      setStarting(false);
      ended.current = false;
      showLine(index);
    }, err => {
      if (keyRef.current !== forKey) return;
      console.warn('[step audio] could not start', err);
      setPlaying(false);
      setStarting(false);
    });
  };

  const toggle = async () => {
    const urls = linesRef.current?.map(item => item.url);
    const forKey = keyRef.current;
    if (!urls || loading) return;
    // Paused in the pause between lines: the next line waits there, and play
    // goes on with it.
    if (gap.current) {
      clearGap();
      setPlaying(false);
      return;
    }
    if (playing && audible.current) {
      audio.pause();
      audible.current = false;
      setPlaying(false);
      return;
    }
    callbacks.current.beforePlay();
    if (!started.current) {
      setLoading(true);
      try {
        await audio.load(urls);
      } catch (err) {
        if (keyRef.current === forKey) failed(err);
        return;
      }
      setLoading(false);
      // Left the step meanwhile: don't start it.
      if (keyRef.current !== forKey) return;
      started.current = true;
      current.current = 0;
    }
    playLine(current.current, forKey);
  };
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;

  // Played on into this step: it plays as it shows.
  const continuePlaying = useRef(false);
  useEffect(() => {
    if (!continuePlaying.current) return;
    continuePlaying.current = false;
    if (lines?.length) void toggleRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const pause = () => {
    clearGap();
    if (audible.current) audio.pause();
    audible.current = false;
    setPlaying(false);
  };
  useEffect(() => {
    if (busy) pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy]);
  useEffect(() => {
    audio.setRate(rate);
  }, [audio, rate]);

  // How far into its line the replay is, for highlighting the caption.
  const getProgress = useCallback((): SpeechProgress | undefined => {
    const at = lineRef.current;
    const caption = at !== undefined ? linesRef.current?.[at]?.caption : undefined;
    const position = audio.position();
    if (!position || caption === undefined || ended.current) return undefined;
    return { caption, elapsed: position.elapsed, total: position.total, complete: position.total > 0 };
  }, [audio]);

  const midway = playing || loading || (line !== undefined && !ended.current);

  // The spotlight on the part the replayed line is about, as live: while its
  // line plays, through the pause after it (so the next line on the same part
  // keeps it), and while paused part-way; cleared once the step ends or is
  // left. Only changes are sent, so the live answer's own part isn't cleared
  // by a step that never played.
  const spotlight = midway && line !== undefined && onItsPage ? lines?.[line]?.partId : undefined;
  const sentSpotlight = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (spotlight === sentSpotlight.current) return;
    // Its audio loading (e.g. playing on into the next step): the spotlight
    // stays until a line plays, so a next step on the same part doesn't blink it.
    if (!spotlight && loading) return;
    sentSpotlight.current = spotlight;
    void showLaser(undefined, { spotlight: spotlight ?? null }, { replay: true });
  }, [spotlight, loading]);
  return { playing, loading, starting, line, ended: ended.current, midway, toggle, pause, getProgress };
}

// The line a step's board is at as its replay goes, for revealing its parts
// line by line: all of it before it's played and after it ends; its own
// board, the line the replay is at; an earlier step's board standing in
// (`owner`, see usePanelFlow's boardOwner), as its last line left it.
export function stepBoardLines(step: HistoryStep, owner: HistoryStep | undefined, replay: Pick<StepReplay, 'midway' | 'line'>): BoardLines | undefined {
  if (!replay.midway) return undefined;
  const lineIds = owner?.lineIds;
  const classNames = owner?.lineClassNames;
  if (!lineIds?.length || !classNames) return undefined;
  if (owner !== step) return { classNames, activeIndex: lineIds.length - 1 };
  const audio = step.audio;
  if (!audio?.length) return undefined;
  return { classNames, activeIndex: lineIds.indexOf(audio[Math.min(replay.line ?? 0, audio.length - 1)].lineId) };
}
