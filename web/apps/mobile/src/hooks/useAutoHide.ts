import { useCallback, useEffect, useRef, useState } from 'react';

// Something shown for a while, then hidden by itself (the reader's header,
// as the web's useAutoHideHeader): shown at first; `show` brings it back for
// another while; `toggle` (a tap on the page) shows it, or hides it if shown.
const SHOWN_MS = 3000;

export function useAutoHide(): { shown: boolean; show: () => void; toggle: () => void } {
  const [shown, setShown] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const arm = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), SHOWN_MS);
  }, []);
  useEffect(() => {
    arm();
    return () => clearTimeout(timer.current);
  }, [arm]);
  const show = useCallback(() => {
    setShown(true);
    arm();
  }, [arm]);
  const toggle = useCallback(() => {
    setShown(current => {
      if (current) clearTimeout(timer.current);
      else arm();
      return !current;
    });
  }, [arm]);
  return { shown, show, toggle };
}
