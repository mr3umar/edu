import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { motion } from '../../lib/motion';
import { useThemeColors } from '../../lib/theme';

// The knowledge tab's icon, as the web's (PageKnowledge's KnowledgeTabIcon,
// Panel.css "knowledge-tab-icon", "bulb-lit"): the ring (empty with nothing
// on the page) and a small bulb in its middle. When the progress goes up on
// the same page, the bulb lights up: it leans one way and the other from its
// base, swaying less each time, glowing warm, holds the glow, and settles
// (2.8s, once per rise); the ring keeps its old value until the bulb has
// settled (1.8s), then fills to the new one; a first load, another page or a
// drop show at once. `busy` (the page being analysed): the ring circles
// instead, an arc going round it, paced as loading indicators are (after
// 300ms), the bulb staying. Reduced motion: the glow only, a slower arc.
const SIZE = 24;
const STROKE = 2.5;
const R = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * R;
const BULB = 12;
const LIT_MS = 2800;
const RING_AFTER_BULB_MS = 1800;
// The warm glow: oklch(88% 0.17 92) filled, oklch(86% 0.18 90) the halo.
const WARM = '#F5D24A';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export function KnowledgeTabIcon({ progress, pageKey, busy = false, color }: { progress: number | undefined; pageKey: string; busy?: boolean; color: string }) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const spinner = useLoadingPlaceholder(busy, { delayMs: 300 });
  const [seen, setSeen] = useState({ progress, pageKey });
  const [lit, setLit] = useState(0);
  const [ring, setRing] = useState(progress);
  if (seen.progress !== progress || seen.pageKey !== pageKey) {
    const rose = seen.pageKey === pageKey && seen.progress !== undefined && progress !== undefined && progress > seen.progress;
    if (rose) setLit(count => count + 1);
    else setRing(progress);
    setSeen({ progress, pageKey });
  }
  // Caught up once the bulb has settled (a rise during it starts the wait over).
  useEffect(() => {
    if (ring === progress) return;
    const timer = setTimeout(() => setRing(progress), RING_AFTER_BULB_MS);
    return () => clearTimeout(timer);
  }, [progress, ring]);

  // The ring's fill, moving to its value (500ms, the enter ease).
  const fill = useSharedValue(ring ?? 0);
  useEffect(() => {
    fill.value = withTiming(ring ?? 0, { duration: reduced ? 0 : 500, easing: motion.enter });
  }, [ring, reduced, fill]);
  const fillProps = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - fill.value) }));

  // The arc going round while busy (1s a turn; 2.4s with reduced motion), fading out as it goes.
  const turn = useSharedValue(0);
  useEffect(() => {
    if (spinner === 'hidden') return cancelAnimation(turn);
    turn.value = 0;
    turn.value = withRepeat(withTiming(360, { duration: reduced ? 2400 : 1000, easing: Easing.linear }), -1);
  }, [spinner === 'hidden', reduced, turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }], opacity: withTiming(spinner === 'leaving' ? 0 : 1, { duration: 180 }) }));

  // The bulb lighting up: bulb-lit's keyframes (as % of 2.8s).
  const rotate = useSharedValue(0);
  const scale = useSharedValue(1);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (lit === 0) return;
    const at = (from: number, to: number) => ((to - from) / 100) * LIT_MS;
    const ease = motion.enter;
    if (!reduced) {
      rotate.value = withSequence(
        withTiming(-16, { duration: at(0, 10), easing: ease }),
        withTiming(11, { duration: at(10, 22), easing: ease }),
        withTiming(-7, { duration: at(22, 34), easing: ease }),
        withTiming(4, { duration: at(34, 46), easing: ease }),
        withTiming(-1, { duration: at(46, 58), easing: ease }),
        withTiming(0, { duration: at(58, 68), easing: ease }),
      );
      scale.value = withSequence(
        withTiming(1.25, { duration: at(0, 10), easing: ease }),
        withTiming(1.22, { duration: at(10, 22) }),
        withTiming(1.18, { duration: at(22, 34) }),
        withTiming(1.14, { duration: at(34, 46) }),
        withTiming(1.08, { duration: at(46, 58) }),
        withTiming(1, { duration: at(58, 68) }),
      );
      glow.value = withSequence(
        withTiming(1, { duration: at(0, 10), easing: ease }),
        withTiming(1, { duration: at(10, 82) }),
        withTiming(0, { duration: at(82, 100), easing: ease }),
      );
    } else {
      glow.value = withSequence(withTiming(1, { duration: at(0, 15) }), withTiming(1, { duration: at(15, 80) }), withTiming(0, { duration: at(80, 100) }));
    }
  }, [lit, reduced, rotate, scale, glow]);
  // Leaning from its base (transform-origin 50% 85%): about a point under the
  // bulb's centre, by translating there, turning, and back.
  const pivot = BULB * 0.35;
  const bulb = useAnimatedStyle(() => ({
    transform: [{ translateY: pivot }, { rotate: `${rotate.value}deg` }, { translateY: -pivot }, { scale: scale.value }],
  }));
  const glass = useAnimatedProps(() => ({ fillOpacity: glow.value }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      {spinner === 'hidden' ? (
        <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={STROKE} />
          {(ring ?? 0) > 0 && (
            <AnimatedCircle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              stroke={colors['accent-fill']}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${LENGTH}`}
              animatedProps={fillProps}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          )}
        </Svg>
      ) : (
        <Animated.View style={[{ position: 'absolute', width: SIZE, height: SIZE }, spin]}>
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={STROKE} />
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={colors['accent-fill']} strokeWidth={STROKE} strokeLinecap="round" strokeDasharray={`${LENGTH * 0.28} ${LENGTH}`} />
          </Svg>
        </Animated.View>
      )}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: WARM, opacity: 0, shadowColor: WARM, shadowOpacity: 1, shadowRadius: 4 }, halo, { transform: [{ scale: 0.9 }] }]} />
      <Animated.View style={bulb}>
        {/* lucide's Lightbulb, as the web's (strokeWidth 2.25). */}
        <Svg width={BULB} height={BULB} viewBox="0 0 24 24">
          <AnimatedPath
            d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"
            fill={WARM}
            animatedProps={glass}
            stroke={color}
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path d="M9 18h6M10 22h4" stroke={color} strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}
