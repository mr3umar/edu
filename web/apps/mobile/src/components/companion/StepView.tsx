import { memo } from 'react';
import { View } from 'react-native';
import { getCurrentBookDirection } from '@edu-ai/core/api/books';
import { stepBoardLines } from '@edu-ai/core/hooks/useStepReplay';
import { useCompanion } from '../../companion/CompanionProvider';
import { getAppLang } from '../../lib/appLanguage';
import { BoardStage } from './BoardStage';
import { COMPANION_COPY } from './copy';

// A saved step played back on the board tab (the web's step view,
// docs/tutor-panel.md; which step, and its playback, are core's usePanelFlow
// and useStepReplay): its board (a step without one shows the one before it,
// dimmed, as it was left up), revealed line by line as its replay goes, with
// its playback over it (BoardStage: Previous / Play / Next through the
// conversation's steps while paused, a tap pausing while it plays; its place,
// "Step 3 of 7", while paused); the line being said under it only with
// captions on (muted), that line alone.
export const StepView = memo(function StepView({ height }: { height: number }) {
  const lang = getAppLang();
  const t = COMPANION_COPY[lang];
  const { flow, replay, feed, muted } = useCompanion();
  const step = flow.shownStep;
  if (!step) return null;
  const dir = step.lang === 'en' ? 'ltr' : step.lang === 'ar' ? 'rtl' : getCurrentBookDirection() ?? (lang === 'ar' ? 'rtl' : 'ltr');
  // The line heard (or the first, before play).
  const audio = step.audio ?? [];
  const line = audio.length ? audio[Math.min(replay.line ?? 0, audio.length - 1)].caption : undefined;

  return (
    <View className="flex-1 pt-3">
      <BoardStage
        board={flow.shownBoardOwner?.board}
        dir={dir}
        height={height}
        earlier={flow.boardIsEarlier}
        lines={stepBoardLines(step, flow.shownBoardOwner, replay)}
        playing={replay.playing || replay.loading || replay.starting}
        onToggle={audio.length && !replay.loading ? () => void replay.toggle() : undefined}
        onPrevious={flow.previousStep ? () => flow.setBoardStep(flow.previousStep) : undefined}
        onNext={flow.nextStep ? () => flow.setBoardStep(flow.nextStep) : undefined}
        position={flow.stepIndex >= 0 ? t.stepOf(flow.stepIndex + 1, feed.steps.length) : undefined}
        caption={muted ? line : undefined}
      />
    </View>
  );
});
