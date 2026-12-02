import { useCallback, useLayoutEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { swipeCloses, swipeOffset } from '@edu-ai/core/lib/swipeToClose';

// Swiping a bottom sheet down to close it (core's lib/swipeToClose): a drag
// on its grab strip (`bind`, spread on it) moves the sheet (`sheet`, its
// element) down with the pointer; let go past a quarter of its height or
// flicked, it slides the rest of the way and `onClose` runs (the sheet marked
// `data-swiped`, so its own exit animation doesn't play again from the top);
// else it settles back. `enabled`: only where it's a sheet from the bottom.
// `guard`: when it says so (a form with changes), a swipe past the line settles back and `onClose` runs to ask first.
export function useSwipeToClose(enabled: () => boolean, onClose: () => void, guard?: () => boolean): [(el: HTMLDivElement | null) => void, SwipeHandlers] {
  const sheet = useRef<HTMLDivElement | null>(null);
  const setSheet = useCallback((el: HTMLDivElement | null) => {
    sheet.current = el;
  }, []);
  const latest = useRef({ enabled, onClose, guard });
  useLayoutEffect(() => {
    latest.current = { enabled, onClose, guard };
  });
  const drag = useRef<{ y: number; lastY: number; lastT: number; speed: number } | undefined>(undefined);
  const place = (el: HTMLElement, offset: number, ms: number) => {
    el.style.transition = ms ? `bottom ${ms}ms cubic-bezier(0.2, 0, 0, 1)` : 'none';
    el.style.bottom = `${-offset}px`;
  };
  const bind = useMemo<SwipeHandlers>(() => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (!latest.current.enabled() || !sheet.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { y: e.clientY, lastY: e.clientY, lastT: e.timeStamp, speed: 0 };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || !sheet.current) return;
      const dt = Math.max(1, e.timeStamp - d.lastT);
      d.speed = (e.clientY - d.lastY) / dt;
      d.lastY = e.clientY;
      d.lastT = e.timeStamp;
      place(sheet.current, swipeOffset(e.clientY - d.y), 0);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      const d = drag.current;
      const el = sheet.current;
      drag.current = undefined;
      if (!d || !el) return;
      const dy = e.clientY - d.y;
      if (swipeCloses(dy, el.offsetHeight, d.speed) && latest.current.guard?.()) {
        place(el, 0, 200);
        latest.current.onClose();
      } else if (swipeCloses(dy, el.offsetHeight, d.speed)) {
        el.dataset.swiped = '';
        place(el, el.offsetHeight, 200);
        window.setTimeout(() => latest.current.onClose(), 200);
      } else if (dy > 0) {
        place(el, 0, 200);
      }
    },
    onPointerCancel: () => {
      drag.current = undefined;
      if (sheet.current) place(sheet.current, 0, 200);
    },
  }), []);
  return [setSheet, bind];
}

type SwipeHandlers = {
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
};
