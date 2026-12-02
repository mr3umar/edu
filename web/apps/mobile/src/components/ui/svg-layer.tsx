import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { type SvgProps } from 'react-native-svg';

// A drawing laid over (or under) a box's content, pinned to the box's edges by `place` (inset 0 by default).
// Why not an absolute <Svg width="100%">: in React Native's default layout, an absolute child's percentage size is
// measured against its parent's content box (less the parent's padding), so on a padded card the drawing stopped short
// of one edge. An absolute View without a width takes the full box; the drawing fills that View.
export function SvgLayer({ place, children, ...svg }: Omit<SvgProps, 'width' | 'height' | 'style'> & { place?: ViewStyle; children: ReactNode }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, place]}>
      <Svg width="100%" height="100%" {...svg}>{children}</Svg>
    </View>
  );
}
