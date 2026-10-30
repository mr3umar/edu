import { useEffect } from 'react';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import tokens from '@edu-ai/tokens/tokens.json';

// The page while it's being analysed (the web's scan): a soft line of the
// companion's teal sweeping down the page and back, over and over; with
// reduced motion, a still tint.
const SWEEP_MS = 1800;

export function ScanOverlay({ height }: { height: number }) {
  const reduced = useReducedMotion();
  const at = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    at.value = withRepeat(withTiming(1, { duration: SWEEP_MS, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(at);
  }, [reduced, at]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: at.value * (height - 40) }] }));
  const teal = tokens.ai.gradientFrom.replace('rgb(', 'rgba(').replace(')', ',');

  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: `${teal}0.06)` }}>
      {!reduced && (
        <Animated.View
          style={[
            { position: 'absolute', left: 0, right: 0, height: 40, backgroundColor: `${teal}0.16)`, borderBottomWidth: 2, borderBottomColor: `${teal}0.8)` },
            line,
          ]}
        />
      )}
    </Animated.View>
  );
}
