import { SvgLayer } from '../ui/svg-layer';
import { useEffect } from 'react';
import { I18nManager, View } from 'react-native';
import { Text } from '../ui/text';
import Svg, { Path } from 'react-native-svg';
import { useSailor } from '../../lib/appStyle';
import { useSailorColors } from '../../lib/theme';
import { Boat, CompanionFace } from '../sailor/SeaMarks';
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

  const sailor = useSailor(), p = useSailorColors().practice;
  // The kids' theme (docs/kids-theme.md, Practice): being written, the companion over the sea, a bubble of dots, the
  // boat rocking (still with reduced motion).
  const dot = (k: number) => { 'worklet'; return { opacity: 0.3 + 0.7 * Math.max(0, Math.sin((sweep.value - k * 0.15) * Math.PI * 2)) }; };
  const d0 = useAnimatedStyle(() => dot(0)), d1 = useAnimatedStyle(() => dot(1)), d2 = useAnimatedStyle(() => dot(2));
  const rock = useAnimatedStyle(() => ({ transform: [{ rotate: `${reduced ? 0 : Math.sin(sweep.value * Math.PI * 2) * 4}deg` }, { scaleX: I18nManager.isRTL ? 1 : -1 }] }));
  if (sailor) {
    return (
      <View className="flex-1 gap-3.5 pt-4">
        <View className="h-56 items-center overflow-hidden rounded-[28px]" style={{ backgroundColor: p['scene-sky-to'] }}>
          <View className="mt-6 flex-row items-center gap-3">
            <CompanionFace size={64} />
            <View className="flex-row gap-1.5 rounded-full bg-surface px-3.5 py-3">
              {[d0, d1, d2].map((st, k) => <Animated.View key={k} className="size-2.5 rounded-full" style={[{ backgroundColor: p['wave-3'] }, st]} />)}
            </View>
          </View>
          <SvgLayer viewBox="0 0 358 70" preserveAspectRatio="none" place={{ top: undefined, height: 80 }}>
            <Path d="M0 22 C50 10 90 34 140 22 S230 10 270 24 S330 30 358 20 V70 H0Z" fill={p['wave-2']} />
            <Path d="M0 42 C60 32 100 52 160 42 S250 32 300 44 S340 46 358 40 V70 H0Z" fill={p['wave-3']} />
          </SvgLayer>
          <Animated.View className="absolute bottom-10" style={rock}><Boat width={52} /></Animated.View>
        </View>
        <View accessibilityLiveRegion="polite" className="items-center gap-1 pt-1.5">
          <Text className="text-center font-title text-[17px] text-text">{title}</Text>
          <Text className="text-center font-body text-[15px] text-text-muted">{line}</Text>
        </View>
      </View>
    );
  }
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
