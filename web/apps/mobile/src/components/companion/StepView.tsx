import { memo } from 'react';
import { View } from 'react-native';
import { getCurrentBookDirection } from '@edu-ai/core/api/books';
import { stepBoardAt } from '@edu-ai/core/hooks/useStepReplay';
import { useCompanion } from '../../companion/CompanionProvider';
import { requireConnection } from '../../lib/connection';
import type { StepId } from '@edu-ai/core/types/book';
import { getAppLang } from '../../lib/appLanguage';
import { BoardStage } from './BoardStage';
import { PlaybackControls } from './PlaybackControls';

// A saved step played back on the board tab (the web's step view,
// docs/tutor-panel.md; which step, and its playback, are core's usePanelFlow
// and useStepReplay): its board (a step without one: none opened from the
// chat, the board showing kept up gone to with Previous / Next), revealed line
// by line as its replay goes (a tap pausing while it plays, a button on the
// board asking about it); its Previous / Play / Next through the
// conversation's steps under it (StepControls; the web's); the line being said under it only with
// captions on (muted), that line alone.
export const StepView = memo(function StepView({ height }: { height: number }) {
  const lang = getAppLang();
  const { flow, replay, muted, clickBoardElement } = useCompanion();
  const step = flow.shownStep;
  if (!step) return null;
  const dir = step.lang === 'en' ? 'ltr' : step.lang === 'ar' ? 'rtl' : getCurrentBookDirection() ?? (lang === 'ar' ? 'rtl' : 'ltr');
  // The line heard (or the first, before play).
  const audio = step.audio ?? [];
  const line = audio.length ? audio[Math.min(replay.line ?? 0, audio.length - 1)].caption : undefined;
  // Its board as the replay goes (a line may switch to another step's, see
  // core's lib/boardVisuals), and the line it's at.
  const shown = stepBoardAt(step, flow.shownBoardOwner, flow.stepById, replay, flow.boardEffects(step));

  return (
    <View className="flex-1 pt-3">
      <BoardStage
        board={shown.owner?.board}
        dir={dir}
        height={height}
        lines={shown.lines}
        playing={replay.playing || replay.loading || replay.starting}
        onToggle={audio.length && !replay.loading ? () => void replay.toggle() : undefined}
        // Under the board (the web's, 2026-11-20: no row in the bar for them).
        controls={<StepControls />}
        caption={muted ? line : undefined}
        // A button on its board asks about it, of the step whose board it is.
        onElementClick={(id, text) => requireConnection() && clickBoardElement(id, text, shown.owner?.stepId as StepId | undefined)}
        sounds={!muted}
        source={step.key}
      />
    </View>
  );
});

// A saved step's Previous / Play / Next (the web's step controls): through
// the conversation's steps; Play only for a step with audio.
export function StepControls() {
  const { flow, replay } = useCompanion();
  const step = flow.shownStep;
  if (!step) return null;
  return (
    <PlaybackControls
      onPrevious={flow.previousStep ? () => flow.setBoardStep(flow.previousStep) : undefined}
      onNext={flow.nextStep ? () => flow.setBoardStep(flow.nextStep) : undefined}
      toggle={!!step.audio?.length}
      onToggle={() => void replay.toggle()}
      playing={replay.playing || replay.starting}
      loading={replay.loading}
    />
  );
}
