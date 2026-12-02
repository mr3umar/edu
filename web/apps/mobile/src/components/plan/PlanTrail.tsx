import { memo, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming, type SharedValue } from 'react-native-reanimated';
import { gemFill } from '@edu-ai/core/api/bookDetails';
import type { TargetMilestone } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_PAGE_WORDS } from '@edu-ai/core/lib/planPageWords';
import { TRAIL, trailLabelRoom, trailTagScale, type TrailLayout } from '@edu-ai/core/lib/planTrail';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { motion } from '../../lib/motion';
import { useTrailColors } from '../../lib/theme';
import { GemIcon } from '../learning/GemIcon';
import Svg, { Polygon } from 'react-native-svg';
import { textDirStyle } from '../../lib/textDir';

// A plan's trail's labels and taps (docs/plan-trail.md; the web's
// PlanTrail): over its paper world (TrailCanvas, Skia, behind the page's
// scroll), each island's label (a scrap of map paper: its name, the gem,
// learned of how many; a violet stamp once done), the names on the sea, and
// the islands' buttons (any island, any order: `onOpen`). The lifted island
// (`lifted`: the page's, the one in the middle of the view; a finger on an
// island lifts it instead, `pointer`) lifts its label with it, on the UI thread.
export const PlanTrail = memo(function PlanTrail({ layout, lang, width, onOpen, lifted, pointer, middle }: {
  layout: TrailLayout;
  lang: AppLang;
  width: number;
  onOpen: (milestone: TargetMilestone) => void;
  lifted: SharedValue<number>;
  pointer: SharedValue<number>;
  middle: SharedValue<number>;
}) {
    const t = PLAN_PAGE_WORDS[lang];
    const c = useTrailColors();
    const scale = width / layout.width;
    // The labels' size by the trail's width (core's trailTagScale, the web's).
    const tagScale = trailTagScale(width);
    const height = Math.round(layout.height * scale);
    const point = useCallback((index: number) => {
      pointer.value = index;
      lifted.value = index >= 0 ? index : middle.value;
    }, [lifted, pointer, middle]);

    return (
      // Laid out left to right whatever the app's language: every place here
      // is the drawing's, in physical px (an Arabic app's layout would flip
      // left and right, putting each label on the mirrored side: over the
      // wrong island, or off the screen). Each tag reads in its own direction.
      <View style={{ width, height, direction: 'ltr' }}>

        {/* Names on the sea: where a book (several books) or a section (topic islands) begins. */}
        {layout.pills.map((pill, i) => (
          <View
            key={i}
            className="absolute rounded-full px-3.5 py-1"
            style={{
              top: pill.y * scale,
              maxWidth: width * 0.4,
              backgroundColor: c.pill,
              ...(pill.side === 'right' ? { right: width - pill.x * scale } : { left: pill.x * scale }),
              transform: [{ scale: tagScale }],
              transformOrigin: pill.side === 'right' ? 'right top' : 'left top',
              shadowColor: '#12141C',
              shadowOpacity: 0.25,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 4 },
            }}
          >
            <Text numberOfLines={1} className="font-title text-[13px] text-text" style={textDirStyle(textDirection(pill.title))}>{pill.title}</Text>
          </View>
        ))}

        {layout.islands.map((island, i) => {
          const m = island.milestone;
          const right = island.labelSide === 'right';
          const r = (TRAIL.R + 14) * scale;
          return (
            <View key={m.id} pointerEvents="box-none" style={{ position: 'absolute', inset: 0 }}>
              {/* The island is the button (its shape's box). */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.islandLabel(m.title, m.learnedCount, m.itemsCount, m.done)}
                onPress={() => onOpen(m)}
                onPressIn={() => point(i)}
                onPressOut={() => point(-1)}
                style={{ position: 'absolute', left: (island.x - 80) * scale, top: (island.y - 55) * scale, width: 160 * scale, height: 110 * scale, borderRadius: 999 }}
              />
              {/* Its label beside it, on the side away from its object (opens it too). */}
              <View
                pointerEvents="box-none"
                // Scaled from its edge by the island (trailTagScale), no wider
                // than the room to the trail's side (trailLabelRoom: a long
                // name wraps rather than running out of the trail).
                style={{
                  position: 'absolute',
                  top: (island.y - 34) * scale,
                  maxWidth: trailLabelRoom(right ? island.x * scale + r : island.x * scale - r, island.labelSide, width, tagScale, 200),
                  transform: [{ scale: tagScale }],
                  transformOrigin: right ? 'left top' : 'right top',
                  ...(right ? { left: island.x * scale + r } : { right: width - (island.x * scale - r) }),
                }}
              >
                <Tag milestone={m} index={i} lifted={lifted} lang={lang} onOpen={onOpen} onPoint={point} />
              </View>
            </View>
          );
        })}
      </View>
    );
});

// The tag's cut edge, in percent of its box (the web's trail-tag clip-path).
const TAG_EDGE: [number, number][] = [
  [0, 6], [6, 0], [22, 3], [40, 0], [58, 2], [76, 0], [94, 3], [100, 9], [98, 30], [100, 52], [97, 74], [100, 92],
  [93, 100], [74, 97], [55, 100], [36, 97], [18, 100], [4, 96], [1, 76], [3, 52], [0, 30],
];

// An island's label (the web's trail-tag): a scrap of map paper (warm
// parchment, a dashed chart frame just inside it, a paper shadow, a slight
// tilt, alternating); the name, then the gem and learned of how many (a
// violet stamp once the island's done). Lifts with its island. (Out of the
// screen reader's way: the island's button says it all.)
// Drawn again only when its own island lifts or settles (stable callbacks).
const Tag = memo(function Tag({ milestone, index, lifted, lang, onOpen, onPoint }: {
  milestone: TargetMilestone;
  index: number;
  lifted: SharedValue<number>;
  lang: AppLang;
  onOpen: (milestone: TargetMilestone) => void;
  onPoint: (index: number) => void;
}) {
  const { title, learnedCount: learned, itemsCount: total, done } = milestone;
  const tilt = index % 2 ? -2 : 1.6;
  const onPress = () => onOpen(milestone);
  const onPressIn = () => onPoint(index);
  const onPressOut = () => onPoint(-1);
  return <TagView title={title} learned={learned} total={total} done={done} tilt={tilt} lifted={lifted} index={index} lang={lang} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} />;
});

function TagView({ title, learned, total, done, tilt, lifted, index, lang, onPress, onPressIn, onPressOut }: {
  title: string;
  learned: number;
  total: number;
  done: boolean;
  tilt: number;
  lifted: SharedValue<number>;
  index: number;
  lang: AppLang;
  onPress: () => void;
  onPressIn: () => void;
  onPressOut: () => void;
}) {
  const t = PLAN_PAGE_WORDS[lang];
  const c = useTrailColors();
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const config = { duration: reduced ? 0 : motion.emphasized, easing: motion.enter };
    return {
      transform: [{ translateY: withTiming(lifted.value === index ? -9 : 0, config) }, { rotate: `${tilt}deg` }],
    };
  });
  // Its paper drawn to its size: the web's wavy cut edge (TAG_EDGE, its clip-path).
  const [box, setBox] = useState({ w: 0, h: 0 });
  return (
    <Animated.View style={style}>
      <Pressable
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        className="min-w-24 items-start gap-1 px-3.5 pb-2.5 pt-2 active:scale-97"
        style={{
          // (Its name, then the gem and the count, in the page's direction: the web's.)
          direction: lang === 'ar' ? 'rtl' : 'ltr', shadowColor: '#12141C', shadowOpacity: 0.3, shadowRadius: 3, shadowOffset: { width: 0, height: 3 } }}
      >
        {box.w > 0 && (
          <Svg width={box.w} height={box.h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            <Polygon points={TAG_EDGE.map(([x, y]) => `${(x / 100) * box.w},${(y / 100) * box.h}`).join(' ')} fill={c.tag} />
          </Svg>
        )}
        <View pointerEvents="none" style={{ position: 'absolute', inset: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c['tag-frame'], borderRadius: 4 }} />
        <Text className="font-title text-[15px] leading-5" style={{ color: c['tag-ink'], ...textDirStyle(textDirection(title)) }}>{title}</Text>
        <View className="flex-row items-center gap-1.5">
          <GemIcon size={15} fill={gemFill(learned, total)} />
          <Text
            className={`font-body-semibold text-12h ${done ? 'overflow-hidden rounded-full px-2 py-px text-white' : ''}`}
            style={[{ fontVariant: ['tabular-nums'] }, done ? { backgroundColor: '#7C5CFA' } : { color: c['tag-soft'] }]}
          >
            {t.learnedOf(learned, total)}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

