import { I18nManager, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { useAppScheme } from '../../lib/theme';

// Look H's aurora, reserved for the companion (design-system.md: behind its
// banner and the plan box): two soft blobs, teal 28% and violet 30% (half in
// dark), in the box's top start corner. It fills its parent, behind the content.
export function Aurora() {
  const dark = useAppScheme() === 'dark';
  const k = dark ? 0.5 : 1;
  // From the start side: the right in Arabic.
  const at = (fromStart: number) => `${I18nManager.isRTL ? 100 - fromStart : fromStart}%`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="auroraTeal" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="rgb(96,225,210)" stopOpacity={0.26 * k} />
            <Stop offset="1" stopColor="rgb(96,225,210)" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="auroraViolet" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="rgb(168,150,255)" stopOpacity={0.28 * k} />
            <Stop offset="1" stopColor="rgb(168,150,255)" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={at(12)} cy="-5%" rx="100" ry="75" fill="url(#auroraTeal)" />
        <Ellipse cx={at(45)} cy="0%" rx="100" ry="75" fill="url(#auroraViolet)" />
      </Svg>
    </View>
  );
}
