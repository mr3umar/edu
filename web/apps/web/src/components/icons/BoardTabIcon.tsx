import { useState } from 'react';
import { useDelayedFlag } from '@edu-ai/core/lib/useDelayedFlag';
import { BOARD_ICON_START_AFTER_MS } from '@edu-ai/core/lib/boardTabIcon';

// The board tab: a board on its stand, a line written on it. While the tutor
// explains on the live board (`drawing`) the line draws itself over and over
// (Panel.css, "Board tab icon"), paced as the status rules say (docs/theme.md,
// "Status changes"): it starts only once drawing has gone on a moment (a
// blip doesn't flash it), and stopping lets the cycle it's in finish.
// (Its pacing and tint: core's lib/boardTabIcon, the phone's too.)
const START_AFTER_MS = BOARD_ICON_START_AFTER_MS;

export function BoardTabIcon({ drawing }: { drawing: boolean }) {
  const asked = useDelayedFlag(drawing, START_AFTER_MS);
  // A cycle under way: it plays to its end even once drawing has stopped.
  const [inCycle, setInCycle] = useState(false);
  const running = asked || inCycle;

  return (
    <svg className="board-tab-icon" data-drawing={running ? '' : undefined} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {/* Its face, tinted in the accent with each cycle while drawing. */}
      <rect className="board-icon-face" x="3" y="3.5" width="18" height="13" rx="2" />
      <path d="M9 16.5 7 21M15 16.5l2 4.5" />
      <path
        className="board-icon-line"
        data-drawing={running ? '' : undefined}
        pathLength={1}
        d="M7 11c1.2-2.4 2.4-2.4 3.2 0s2 2.4 3.2 0 2.2-2.2 3.6-.4"
        onAnimationStart={() => setInCycle(true)}
        // Each cycle's end: carries on while still drawing, else stops here.
        onAnimationIteration={() => {
          if (!asked) setInCycle(false);
        }}
      />
    </svg>
  );
}
