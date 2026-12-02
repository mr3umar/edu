import { useEffect, useRef, useState } from 'react';
import type { HistoryStep } from '../lib/conversationEntries';
import type { BoardData, BoardEffect, BoardLines } from '../types/book';
import { stepBoardAt, type StepReplay } from './useStepReplay';

// A saved step played in place, in the chat (its board thumbnail's play
// button), for every platform: the step whose lines the step replay
// (useStepReplay) plays while the chat shows, the step view not open. Its
// board reveals line by line in the thumbnail and its line's words light up
// in its text, as the live answer's do there.
// - Play on another step: that one becomes the chat's, and starts once the
//   replay has its lines (`start`, called each render after the replay).
// - Play on the one playing (or paused): play / pause it.
// - The chat no longer showing (another tab, the step view, the panel
//   closed): no step, so the replay stops. Opening the same step full size
//   (maximize) keeps its audio going there: the step view's lines are the
//   same step's.
export function useChatStepPlay(showing: boolean) {
  const [step, setStep] = useState<HistoryStep>();
  const pending = useRef(false);
  useEffect(() => {
    if (!showing) {
      setStep(undefined);
      pending.current = false;
    }
  }, [showing]);
  const current = showing ? step : undefined;

  const play = (next: HistoryStep, toggle: () => void) => {
    if (current?.key === next.key) {
      toggle();
      return;
    }
    pending.current = true;
    setStep(next);
  };

  // After the replay has the new step's lines: starts it (once).
  const start = (toggle: () => void) => {
    if (!pending.current || !current) return;
    pending.current = false;
    toggle();
  };

  return {
    step: current,
    lines: current?.audio?.length ? current.audio : undefined,
    play,
    start,
  };
}

// What the step playing in the chat shows there, for both apps: its board as
// its replay goes (a line may switch to another step's board), revealed line
// by line, and the line being said (its words lit, by `replay.getProgress`).
export type ChatReplay = {
  key: string;
  board: BoardData | undefined;
  boardLines: BoardLines | undefined;
  caption: string | undefined;
  playing: boolean;
};
export function chatReplayOf(
  step: HistoryStep | undefined,
  replay: StepReplay,
  flow: {
    boardOwner: (step: HistoryStep) => HistoryStep | undefined;
    stepById: (step: HistoryStep, stepId: string) => HistoryStep | undefined;
    boardEffects: (step: HistoryStep) => BoardEffect[] | undefined;
  },
): ChatReplay | undefined {
  if (!step) return undefined;
  const at = stepBoardAt(step, flow.boardOwner(step), flow.stepById, replay, flow.boardEffects(step));
  const line = replay.line !== undefined ? step.audio?.[replay.line] : undefined;
  return {
    key: step.key,
    board: at.owner?.board,
    boardLines: at.lines,
    caption: replay.midway ? line?.caption : undefined,
    playing: replay.playing || replay.loading,
  };
}
