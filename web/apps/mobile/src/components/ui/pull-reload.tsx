import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useSailor } from '../../lib/appStyle';
import { useSailorColors, useThemeColors } from '../../lib/theme';

// Pull to reload with the page moving (the user, 2026-11-28; home, every look). iOS: its native RefreshControl, its
// bounce moving the page. Android: a band of room above the page's top (PULL_ROOM) that it rests scrolled past: pulling
// down scrolls into it — a real scroll, so it's smooth, taps are untouched (reading the drag beside the scroll lost it
// to the scroll view; the gesture library on it swallowed taps) and a fling up runs into it as a native bounce — then
// it glides back to its rest (the page's snap). Past PULL, letting go reloads, with a spinner of our own at the top
// that fades in as it's pulled and stays while reloading. The page reports its scroll less the band, so at rest it's 0
// and a pull is negative, as iOS's.
export const PULL_RELOAD_NATIVE = Platform.OS === 'ios';
export const PULL_ROOM = PULL_RELOAD_NATIVE ? 0 : 240;
// The pull's weight (the user, 2026-11-28: "heavy, like before"): the cards move half the finger's travel, shifted back
// by a transform (a frame after the native scroll; with the hero and greeting behind the page, only the cards feel it).
// PULL, the reload's distance in the cards' travel.
export const PULL_RESIST = 0.5;
export const PULL = 70;

// The spinner at the top (2026-11-28, the user: "make it better"): a ring in a small white disc. Pulled, its arc fills
// and turns with the pull, full once letting go would reload (a little pop then); reloading, the arc spins; done, it
// stays a moment (at least MIN_SHOWN, the loading rule: never a flash) and fades out. In the look's colour: Sailor's
// progress, the standard look's accent.
const SIZE = 40, R = 13, STROKE = 3, C = 2 * Math.PI * R, MIN_SHOWN = 500;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function PullReloadSpinner({ scroll, reloading, top }: { scroll: SharedValue<number>; reloading: boolean; top: number }) {
  const colors = useThemeColors();
  const sailor = useSailor();
  const sailorInk = useSailorColors().progress;
  const ink = sailor ? sailorInk : colors['accent-fill'];
  // Reloading as shown: on at once, off only after MIN_SHOWN from when it came on.
  const [spinning, setSpinning] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (reloading) { since.current = Date.now(); setSpinning(true); return; }
    if (!spinning) return;
    const left = Math.max(0, MIN_SHOWN - (Date.now() - since.current));
    const timer = setTimeout(() => setSpinning(false), left);
    return () => clearTimeout(timer);
  }, [reloading, spinning]);
  const turn = useSharedValue(0);
  const shownSpin = useSharedValue(0);
  useEffect(() => {
    if (spinning) {
      shownSpin.value = 1;
      turn.value = 0;
      turn.value = withRepeat(withTiming(1, { duration: 850, easing: Easing.linear }), -1, false);
    } else {
      shownSpin.value = withTiming(0, { duration: 220 });
      cancelAnimation(turn);
    }
  }, [spinning, turn, shownSpin]);
  const box = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, -scroll.value) * PULL_RESIST / PULL);
    const shown = Math.max(p, shownSpin.value);
    const pop = p >= 1 && shownSpin.value === 0 ? 1.06 : 1;
    return { opacity: shown, transform: [{ scale: (0.6 + 0.4 * shown) * pop }, { rotate: `${shownSpin.value ? turn.value * 360 : p * 270}deg` }] };
  });
  const arc = useAnimatedProps(() => {
    const p = Math.min(1, Math.max(0, -scroll.value) * PULL_RESIST / PULL);
    const length = shownSpin.value ? 0.72 : 0.04 + 0.96 * p;   // (a full ring exactly when letting go would reload)
    return { strokeDasharray: [C * length, C] };
  });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: top + 8, left: 0, right: 0, alignItems: 'center', zIndex: 20 }}>
      <Animated.View style={[{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px -4px rgba(18,20,28,0.35)' }, box]}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={colors['surface-3']} strokeWidth={STROKE} />
          <AnimatedCircle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={ink} strokeWidth={STROKE} strokeLinecap="round" animatedProps={arc} />
        </Svg>
      </Animated.View>
    </View>
  );
}
