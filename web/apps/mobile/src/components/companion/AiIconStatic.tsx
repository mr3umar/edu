import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { AiAgentStatus } from '@edu-ai/core/types/book';
import tokens from '@edu-ai/tokens/tokens.json';
import { useShownStatus } from '../../companion/useShownStatus';

// A still stand-in for the AI icon, for an app built without the web view
// (AiIcon shows the web's own). The companion's icon as drawn in look H (HPanelBar): the dark tile (a
// rounded square, its warm lamp from above and a cool bounce from below),
// the face's teal→violet eyes and lens, a soft glow of the face's colours
// behind it. It moves by status, one at a time without flicker
// (useShownStatus): breathing while listening, a slow pulse while
// thinking, a quick one while speaking, dimmed while paused; still with
// reduced motion. The web's live icon (AiCharacter: blinks, lean, hop) is
// the reference for a fuller one (Skia, later).
const TILE = 'M31.52 0.00 L31.49 4.41 L31.40 6.99 L31.26 9.15 L31.06 11.06 L30.80 12.80 L30.48 14.41 L30.11 15.90 L29.68 17.30 L29.19 18.62 L28.64 19.86 L28.03 21.02 L27.37 22.12 L26.64 23.15 L25.86 24.11 L25.02 25.02 L24.11 25.86 L23.15 26.64 L22.12 27.37 L21.02 28.03 L19.86 28.64 L18.62 29.19 L17.30 29.68 L15.90 30.11 L14.41 30.48 L12.80 30.80 L11.06 31.06 L9.15 31.26 L6.99 31.40 L4.41 31.49 L0.00 31.52 L-4.41 31.49 L-6.99 31.40 L-9.15 31.26 L-11.06 31.06 L-12.80 30.80 L-14.41 30.48 L-15.90 30.11 L-17.30 29.68 L-18.62 29.19 L-19.86 28.64 L-21.02 28.03 L-22.12 27.37 L-23.15 26.64 L-24.11 25.86 L-25.02 25.02 L-25.86 24.11 L-26.64 23.15 L-27.37 22.12 L-28.03 21.02 L-28.64 19.86 L-29.19 18.62 L-29.68 17.30 L-30.11 15.90 L-30.48 14.41 L-30.80 12.80 L-31.06 11.06 L-31.26 9.15 L-31.40 6.99 L-31.49 4.41 L-31.52 0.00 L-31.49 -4.41 L-31.40 -6.99 L-31.26 -9.15 L-31.06 -11.06 L-30.80 -12.80 L-30.48 -14.41 L-30.11 -15.90 L-29.68 -17.30 L-29.19 -18.62 L-28.64 -19.86 L-28.03 -21.02 L-27.37 -22.12 L-26.64 -23.15 L-25.86 -24.11 L-25.02 -25.02 L-24.11 -25.86 L-23.15 -26.64 L-22.12 -27.37 L-21.02 -28.03 L-19.86 -28.64 L-18.62 -29.19 L-17.30 -29.68 L-15.90 -30.11 L-14.41 -30.48 L-12.80 -30.80 L-11.06 -31.06 L-9.15 -31.26 L-6.99 -31.40 L-4.41 -31.49 L-0.00 -31.52 L4.41 -31.49 L6.99 -31.40 L9.15 -31.26 L11.06 -31.06 L12.80 -30.80 L14.41 -30.48 L15.90 -30.11 L17.30 -29.68 L18.62 -29.19 L19.86 -28.64 L21.02 -28.03 L22.12 -27.37 L23.15 -26.64 L24.11 -25.86 L25.02 -25.02 L25.86 -24.11 L26.64 -23.15 L27.37 -22.12 L28.03 -21.02 L28.64 -19.86 L29.19 -18.62 L29.68 -17.30 L30.11 -15.90 L30.48 -14.41 L30.80 -12.80 L31.06 -11.06 L31.26 -9.15 L31.40 -6.99 L31.49 -4.41Z';

export function AiIconStatic({ status, size = tokens.ai.iconSize.bar }: { status: AiAgentStatus; size?: number }) {
  const shown = useShownStatus(status);
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const glow = useSharedValue(0.35);

  useEffect(() => {
    cancelAnimation(scale);
    cancelAnimation(glow);
    scale.value = 1;
    glow.value = 0.35;
    if (reduced) return;
    const loop = (value: typeof scale, to: number, from: number, ms: number) =>
      (value.value = withRepeat(
        withSequence(withTiming(to, { duration: ms, easing: Easing.inOut(Easing.quad) }), withTiming(from, { duration: ms, easing: Easing.inOut(Easing.quad) })),
        -1,
      ));
    if (shown === 'listening') {
      loop(scale, 1.05, 1, 900);
      loop(glow, 0.6, 0.35, 900);
    } else if (shown === 'thinking') {
      loop(glow, 0.65, 0.25, 700);
    } else if (shown === 'speaking') {
      loop(scale, 1.06, 1, 240);
      loop(glow, 0.55, 0.4, 240);
    }
  }, [shown, reduced, scale, glow]);

  const body = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value }));
  const id = `ai${size}`;

  return (
    <View accessible accessibilityLabel={shown} style={{ width: size, height: size, opacity: shown === 'paused' ? 0.6 : 1 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: -size * 0.18 }, halo]}>
        <Svg width="100%" height="100%" viewBox="-1 -1 2 2">
          <Defs>
            <RadialGradient id={`${id}glow`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
              <Stop offset="0.55" stopColor={tokens.ai.gradientTo} stopOpacity="0.9" />
              <Stop offset="1" stopColor={tokens.ai.gradientFrom} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="0" cy="0" r="1" fill={`url(#${id}glow)`} />
        </Svg>
      </Animated.View>
      <Animated.View style={body}>
        <Svg width={size} height={size} viewBox="-32 -32 64 64">
          <Defs>
            <ClipPath id={`${id}clip`}>
              <Path d={TILE} />
            </ClipPath>
            <RadialGradient id={`${id}tile`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="32">
              <Stop offset="0" stopColor="rgb(38,40,52)" />
              <Stop offset="1" stopColor="rgb(18,19,26)" />
            </RadialGradient>
            <RadialGradient id={`${id}lamp`} gradientUnits="userSpaceOnUse" cx="-4.8" cy="-30.4" r="33.6">
              <Stop offset="0" stopColor="rgb(255,196,128)" stopOpacity="0.26" />
              <Stop offset="1" stopColor="rgb(255,196,128)" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={`${id}bounce`} gradientUnits="userSpaceOnUse" cx="0" cy="32" r="24">
              <Stop offset="0" stopColor="rgb(235,238,250)" stopOpacity="0.12" />
              <Stop offset="1" stopColor="rgb(235,238,250)" stopOpacity="0" />
            </RadialGradient>
            <LinearGradient id={`${id}face`} gradientUnits="userSpaceOnUse" x1="-28.8" y1="28.8" x2="28.8" y2="-28.8">
              <Stop offset="0" stopColor={tokens.ai.gradientFrom} />
              <Stop offset="1" stopColor={tokens.ai.gradientTo} />
            </LinearGradient>
          </Defs>
          <G clipPath={`url(#${id}clip)`}>
            <Rect x={-32} y={-32} width={64} height={64} fill={`url(#${id}tile)`} />
            <Rect x={-32} y={-32} width={64} height={64} fill={`url(#${id}lamp)`} />
            <Rect x={-32} y={-32} width={64} height={64} fill={`url(#${id}bounce)`} />
            <Rect x={-15.12} y={-7.2} width={5.28} height={10.56} rx={2.64} fill={`url(#${id}face)`} />
            <Rect x={9.84} y={-7.2} width={5.28} height={10.56} rx={2.64} fill={`url(#${id}face)`} />
            <G opacity={0.6} fill="none" stroke={`url(#${id}face)`} strokeLinecap="round">
              <Circle cx={12.48} cy={-1.92} r={9.12} strokeWidth={1.68} />
              <Path d="M18.72 4.80 Q23.04 19.68 32.64 22.08" strokeWidth={1.06} />
            </G>
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}
