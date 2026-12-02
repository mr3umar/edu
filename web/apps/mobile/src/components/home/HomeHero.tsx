import { I18nManager, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useAppScheme, useThemeColors } from '../../lib/theme';

// H's home hero (the user's pick 2026-11-25, option O of the canvas's "Home hero · H"; the web's .h-hero): the page's
// colour at the top, the accent's light (on the name's side) and a soft blue (the other side) rising to the band's
// foot, a straight edge showing there; the weekly card over that edge, as Sailor's over its scene. Depth as Sailor's
// scene: the edge scrolls with the page, the light inside lags behind (half the scroll); still with reduced motion.
// The accent follows the chosen accent colour. `pullResist`: home pulled down past its top (its scroll below 0, times this): kept at the screen's
// top while the cards move down, grown a little from its top keeping its proportions (as Sailor's scene, 2026-11-28).
export function HomeHero({ scroll, height, pullResist }: { scroll: SharedValue<number>; height: number; pullResist?: number }) {
  const colors = useThemeColors();
  const dark = useAppScheme() === 'dark';
  const reduced = useReducedMotion();
  const light = mix(colors['accent-fill'], colors['accent-tint'], dark ? 0.1 : 0.14);
  const blue = dark ? '#1C2A46' : '#D3E4FF';
  // (the name's side: the start, the right in Arabic)
  const rtl = I18nManager.isRTL;
  const lag = useAnimatedStyle(() => ({ transform: [{ translateY: reduced ? 0 : Math.max(0, scroll.value) * 0.5 }] }));
  const opened = useAnimatedStyle(() => {
    const e = pullResist !== undefined ? Math.max(0, -scroll.value) * pullResist : 0;   // (from the scroll itself: a derived value came a frame late)
    return { transformOrigin: 'top', transform: [{ scale: 1 + Math.min(0.2, (e / height) / 3) }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height, overflow: 'hidden' }, opened]}>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, lag]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="heroBase" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.bg} />
              <Stop offset="1" stopColor={colors['accent-tint']} />
            </LinearGradient>
            <RadialGradient id="heroBlue" cx={rtl ? '10%' : '90%'} cy="90%" rx="80%" ry="80%" fx={rtl ? '10%' : '90%'} fy="90%">
              <Stop offset="0" stopColor={blue} />
              <Stop offset="1" stopColor={blue} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="heroLight" cx={rtl ? '85%' : '15%'} cy="100%" rx="95%" ry="95%" fx={rtl ? '85%' : '15%'} fy="100%">
              <Stop offset="0" stopColor={light} />
              <Stop offset="1" stopColor={light} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#heroBase)" />
          <Rect width="100%" height="100%" fill="url(#heroBlue)" />
          <Rect width="100%" height="100%" fill="url(#heroLight)" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// `a` mixed into `b` by `t` (the web's color-mix in srgb), both #rrggbb.
function mix(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map(i => Math.round(ch(a, i) * t + ch(b, i) * (1 - t)).toString(16).padStart(2, '0')).join('')}`;
}
