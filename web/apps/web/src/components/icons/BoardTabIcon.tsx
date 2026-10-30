import { useState } from 'react';
import { useDelayedFlag } from '@edu-ai/core/lib/useDelayedFlag';

// The board tab: a board on its stand, a line written on it. While the tutor
// explains on the live board (`drawing`) the line draws itself over and over
// (Panel.css, "Board tab icon"), paced as the status rules say (docs/theme.md,
// "Status changes"): it starts only once drawing has gone on a moment (a
// blip doesn't flash it), and stopping lets the cycle it's in finish.
const START_AFTER_MS = 350;

export function BoardTabIcon({ drawing }: { drawing: boolean }) {
  const asked = useDelayedFlag(drawing, START_AFTER_MS);
  // A cycle under way: it plays to its end even once drawing has stopped.
  const [inCycle, setInCycle] = useState(false);
  const running = asked || inCycle;

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3.5" width="18" height="13" rx="2" />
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
