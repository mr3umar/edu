import { useEffect } from 'react';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import tokens from '@edu-ai/tokens/tokens.json';

// The page while it's being analysed (as the web's scan): a soft glow sweeps
// one way, top to bottom, then starts again from the top, trailing a faint
// gradient tail that fades in towards it. No hard line sits over the text.
// With reduced motion, a still tint.
const SWEEP_MS = 2600;
// The beam (tail + glow) is this share of the page tall.
const BEAM_SHARE = 0.28;

export function ScanOverlay({ height }: { height: number }) {
  const reduced = useReducedMotion();
  const at = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    at.value = 0;
    at.value = withRepeat(withTiming(1, { duration: SWEEP_MS, easing: Easing.bezier(0.45, 0, 0.55, 1) }), -1, false);
    return () => cancelAnimation(at);
  }, [reduced, at]);
  const beamH = height * BEAM_SHARE;
  // From just above the page (all hidden) to just below it.
  const beam = useAnimatedStyle(() => ({ transform: [{ translateY: -beamH + at.value * (height + beamH) }] }));
  const teal = tokens.ai.gradientFrom.replace('rgb(', 'rgba(').replace(')', ',');

  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: reduced ? `${teal}0.06)` : undefined }}>
      {!reduced && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: beamH,
              backgroundImage: `linear-gradient(to bottom, ${teal}0) 0%, ${teal}0.16) 100%)`,
            },
            beam,
          ]}
        >
          {/* The leading edge: a soft glow, not a crisp line */}
          <Animated.View
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: `${teal}0.25)`, boxShadow: `0 0 10px 2px ${teal}0.35)` }}
          />
        </Animated.View>
      )}
    </Animated.View>
  );
}
