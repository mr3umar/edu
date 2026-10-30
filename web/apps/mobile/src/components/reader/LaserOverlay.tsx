import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { gaps, toMarks, type Box } from '@edu-ai/core/lib/laserMarks';
import tokens from '@edu-ai/tokens/tokens.json';

// The laser and the spotlight over a page (docs/reader.md, Laser vs
// spotlight): the laser marks the words being said, the spotlight the whole
// part being discussed, twice as strong. Close boxes become one mark
// (laserMarks). In the companion's teal, faded in and out. `scale`: screen
// points per page unit.
const TEAL = tokens.ai.gradientFrom.replace('rgb(', 'rgba(').replace(')', ',');

export function LaserOverlay({ laser, spotlight, scale, rtl }: { laser: Box[]; spotlight: Box[]; scale: number; rtl: boolean }) {
  const near = (a: Box, b: Box) => {
    const gap = gaps(a, b);
    const unit = Math.min(a.height, b.height);
    return gap.y < unit * 0.6 && gap.x < unit * 1.2;
  };
  const draw = (boxes: Box[], strong: boolean) =>
    toMarks(boxes, rtl, near).map(mark => {
      const pad = 3;
      return (
        <Animated.View
          key={`${strong}:${mark.x}:${mark.y}:${mark.width}:${mark.height}`}
          entering={FadeIn.duration(180).delay(mark.order * 40)}
          exiting={FadeOut.duration(160)}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: mark.x * scale - pad,
            top: mark.y * scale - pad,
            width: mark.width * scale + pad * 2,
            height: mark.height * scale + pad * 2,
            borderRadius: 6,
            backgroundColor: `${TEAL}${strong ? 0.16 : 0.08})`,
            borderWidth: strong ? 2 : 1,
            borderColor: `${TEAL}${strong ? 0.9 : 0.7})`,
          }}
        />
      );
    });

  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      {draw(spotlight, true)}
      {draw(laser, false)}
    </View>
  );
}
