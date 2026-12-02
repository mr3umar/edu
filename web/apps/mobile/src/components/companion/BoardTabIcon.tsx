import { useEffect, useRef, useState } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import Animated, { Easing, interpolate, runOnJS, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useDelayedFlag } from '@edu-ai/core/lib/useDelayedFlag';
import {
  BOARD_ICON_CYCLE_MS, BOARD_ICON_DRAWN_AT, BOARD_ICON_HELD_TO, BOARD_ICON_START_AFTER_MS, BOARD_ICON_TINT, BOARD_ICON_TINT_STILL,
} from '@edu-ai/core/lib/boardTabIcon';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

// The line on the board, about this long (viewBox units): its dash.
const LINE_LENGTH = 16;
const stroke = { fill: 'none', strokeWidth: 2.1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

// The board tab's icon (icons.tsx's BoardIcon, drawn the same): while the
// companion explains on the live board (`drawing`), its line draws itself in
// the accent and the board's face washes in it, cycle after cycle (the web's
// BoardTabIcon; core's lib/boardTabIcon for its pacing): it starts once
// drawing has gone on a moment, and stopping lets the cycle in hand finish.
export function BoardTabIcon({ color, accent, drawing, size = 20 }: { color: string; accent: string; drawing: boolean; size?: number }) {
  const asked = useDelayedFlag(drawing, BOARD_ICON_START_AFTER_MS);
  const reduced = useReducedMotion();
  const [running, setRunning] = useState(false);
  const askedRef = useRef(asked);
  askedRef.current = asked;
  const progress = useSharedValue(0);

  // One cycle, then another while still asked (each to its end).
  const cycle = () => {
    progress.value = 0;
    progress.value = withTiming(1, { duration: BOARD_ICON_CYCLE_MS, easing: Easing.bezier(0.4, 0, 0.2, 1) }, done => {
      if (done) runOnJS(cycleEnded)();
    });
  };
  const cycleEnded = () => {
    if (askedRef.current) cycle();
    else setRunning(false);
  };
  useEffect(() => {
    if (!asked || running || reduced) return;
    setRunning(true);
    cycle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, reduced]);

  const lineProps = useAnimatedProps(() => {
    const t = progress.value;
    return {
      strokeDashoffset: interpolate(t, [0, BOARD_ICON_DRAWN_AT, 1], [LINE_LENGTH, 0, 0]),
      strokeOpacity: interpolate(t, [0, BOARD_ICON_HELD_TO, 1], [1, 1, 0]),
    };
  });
  const faceProps = useAnimatedProps(() => {
    const t = progress.value;
    return { fillOpacity: interpolate(t, [0, BOARD_ICON_DRAWN_AT, BOARD_ICON_HELD_TO, 1], [0, BOARD_ICON_TINT, BOARD_ICON_TINT, 0]) };
  });

  // Reduced motion: the face held lightly tinted, the line in the accent.
  const still = reduced && asked;
  const live = running || still;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {live && !still
        ? <AnimatedRect x={3} y={4} width={18} height={13} rx={2} fill={accent} animatedProps={faceProps} />
        : still ? <Rect x={3} y={4} width={18} height={13} rx={2} fill={accent} fillOpacity={BOARD_ICON_TINT_STILL} /> : null}
      <Rect x={3} y={4} width={18} height={13} rx={2} {...stroke} stroke={color} />
      {live && !still
        ? <AnimatedPath d="M7 13c2-3 4 1 6-2s3-1 4-2" {...stroke} stroke={accent} strokeDasharray={[LINE_LENGTH, LINE_LENGTH]} animatedProps={lineProps} />
        : <Path d="M7 13c2-3 4 1 6-2s3-1 4-2" {...stroke} stroke={still ? accent : color} />}
      <Path d="M9 21l3-4 3 4" {...stroke} stroke={color} />
    </Svg>
  );
}
