import { useEffect, useRef, useState } from 'react';
import type { AiAgentStatus } from '@edu-ai/core/types/book';

// The status the companion's icon shows, without flicker (CLAUDE.md, Status
// changes; docs/theme.md): a new status shows only once it has lasted a
// moment (a blip never flashes), and a status shown stays long enough for
// its animation to read, before the next.
const SETTLE_MS = 250;
const HOLD_MS = 900;

export function useShownStatus(status: AiAgentStatus): AiAgentStatus {
  const [shown, setShown] = useState(status);
  const shownAt = useRef(Date.now());

  useEffect(() => {
    if (status === shown) return;
    const wait = Math.max(SETTLE_MS, shownAt.current + HOLD_MS - Date.now());
    const timer = setTimeout(() => {
      shownAt.current = Date.now();
      setShown(status);
    }, wait);
    return () => clearTimeout(timer);
  }, [status, shown]);

  return shown;
}
