import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { motion } from '../lib/motion';

// A big number counting up to its value (design-system.md, Motion: rings and
// big numbers count up once when first shown, and later only when the value
// changes), 600ms, easing out; reduced motion: the value at once.
export function useCountUp(value: number): number {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    let frame = 0;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (cancelled) return;
      if (reduced) return setShown(value);
      const start = Date.now();
      const begin = from.current;
      const step = () => {
        const k = Math.min(1, (Date.now() - start) / motion.slow);
        const eased = 1 - (1 - k) ** 3;
        setShown(Math.round(begin + (value - begin) * eased));
        if (k < 1) frame = requestAnimationFrame(step);
        else from.current = value;
      };
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return shown;
}
