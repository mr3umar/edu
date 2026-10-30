import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

// One sweep down the lines, then the next (ms).
const SWEEP_MS = 1600;
// The rows of the placeholder (the canvas's PracticePreparing): a title, two
// lines of question, four answers.
const ROWS = [
  'h-6.5 w-1/3 rounded-md bg-surface-3',
  'h-5 w-11/12 rounded-md bg-surface-3',
  'h-5 w-2/3 rounded-md bg-surface-3',
  'h-15 rounded-[18px] bg-surface-2',
  'h-15 rounded-[18px] bg-surface-2',
  'h-15 rounded-[18px] bg-surface-2',
  'h-15 rounded-[18px] bg-surface-2',
];

// While the session is prepared (the canvas's PracticePreparing): the shape
// of a question, its lines lighting up one after another as though being
// written, and what's happening. With reduced motion, a slow breath of the
// whole card instead.
export function PracticePreparing({ title, line }: { title: string; line: string }) {
  const reduced = useReducedMotion();
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.value = 0;
    sweep.value = withRepeat(withTiming(1, { duration: reduced ? SWEEP_MS * 2 : SWEEP_MS, easing: Easing.linear }), -1);
  }, [reduced, sweep]);

  return (
    <View className="flex-1 gap-3.5 pt-4">
      <View className="gap-3.5 rounded-2xl bg-surface p-5">
        {ROWS.map((row, i) => (
          <Row key={i} className={row} at={reduced ? 0.5 : i / ROWS.length} sweep={sweep} />
        ))}
      </View>
      <View accessibilityLiveRegion="polite" className="items-center gap-1 pt-1.5">
        <Text className="text-center font-title text-[17px] text-text">{title}</Text>
        <Text className="text-center font-body text-[14px] text-text-muted">{line}</Text>
      </View>
    </View>
  );
}

// A row bright as the sweep passes it, dim otherwise.
function Row({ className, at, sweep }: { className: string; at: number; sweep: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    // How near the sweep is (wrapping round), 0..0.5.
    const d = Math.abs(sweep.value - at);
    const near = Math.min(d, 1 - d);
    return { opacity: 0.45 + 0.55 * Math.max(0, 1 - near / 0.22) };
  });
  return <Animated.View className={className} style={style} />;
}
