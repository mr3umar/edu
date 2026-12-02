import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { knowledgeGemFill, useSectionKnowledge, type GemFill } from '@edu-ai/core/api/bookDetails';
import { toggleKnowledgeCard, useKnowledgeCardOpen } from '@edu-ai/core/lib/knowledgeCard';
import { KNOWLEDGE_WORDS } from '@edu-ai/core/lib/knowledgeWords';
import type { AppLang } from '@edu-ai/core/lang';
import { motion } from '../../lib/motion';
import Svg, { Circle } from 'react-native-svg';
import { useSailorShadows } from '../../lib/sailor';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { GemIcon } from '../learning/GemIcon';

// The knowledge's gem in the reader's header (the web's KnowledgeCardButton):
// its fill the section's items as every gem shows them (core's
// knowledgeGemFill), shining once as it rises on the same page (a quick
// swell), how many items on its corner; toggles the docked sheet (core's
// knowledgeCard). Solid while the sheet is open.
const RANK: Record<GemFill, number> = { empty: 0, half: 1, full: 2 };

export function KnowledgeGemButton({ bookUid, pageIndex, lang }: { bookUid: string | undefined; pageIndex: number | undefined; lang: AppLang }) {
  const colors = useThemeColors();
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs, shadows = useSailorShadows();
  const reduced = useReducedMotion();
  const open = useKnowledgeCardOpen();
  const knowledge = useSectionKnowledge(bookUid, pageIndex);
  const count = knowledge?.total ?? 0;
  const fill = knowledgeGemFill(knowledge?.items);
  const pageKey = `${bookUid}:${pageIndex}`;

  // A rise on the same page shines it.
  const [seen, setSeen] = useState({ fill, pageKey });
  const [shone, setShone] = useState(0);
  if (seen.fill !== fill || seen.pageKey !== pageKey) {
    if (seen.pageKey === pageKey && seen.fill && fill && RANK[fill] > RANK[seen.fill]) setShone(n => n + 1);
    setSeen({ fill, pageKey });
  }
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!shone || reduced) return;
    scale.value = withSequence(
      withTiming(1.3, { duration: 270, easing: motion.enter }),
      withTiming(0.95, { duration: 270, easing: motion.enter }),
      withTiming(1, { duration: 360, easing: motion.enter }),
    );
  }, [shone, reduced, scale]);
  const shine = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const t = KNOWLEDGE_WORDS[lang];
  const label = t.title(!!knowledge?.sectionTitle);
  if (sailor) {
    // The kids' theme (the canvas's "Sailor · docked sheet"; the web's): a violet sticker, its ring the section's
    // progress (learned of all: medium or high), its gem on white (violet's tint while the sheet is open), the count
    // on its corner.
    const learned = (knowledge?.items ?? []).filter(item => item.level === 'medium' || item.level === 'high').length;
    const part = count ? learned / count : 0;
    const R = 19.5, L = 2 * Math.PI * R;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `${label} (${count})` : label}
        accessibilityState={{ selected: open }}
        onPress={toggleKnowledgeCard}
        className="size-11 items-center justify-center rounded-full active:scale-97"
        style={{ backgroundColor: colors['surface-3'], boxShadow: shadows.sticker }}
      >
        <Svg width={44} height={44} viewBox="0 0 44 44" style={{ position: 'absolute' }}>
          {part > 0 && <Circle cx={22} cy={22} r={R} stroke={colors.done} strokeWidth={5} fill="none" strokeDasharray={`${L * part} ${L}`} transform="rotate(-90 22 22)" />}
        </Svg>
        <Animated.View className="size-9 items-center justify-center rounded-full" style={[{ backgroundColor: open ? pairs['violet-tint'] : colors.surface }, shine]}>
          <GemIcon size={20} fill={fill ?? 'empty'} ink={colors.text} />
        </Animated.View>
        {count > 0 && (
          <View
            className="absolute h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5"
            style={{ top: -6, end: -8, borderWidth: 2, borderColor: colors.surface, backgroundColor: pairs['violet-tint'] }}
          >
            <Text className="font-body-semibold text-12" style={{ color: pairs['violet-ink'], fontVariant: ['tabular-nums'] }}>
              {count.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en')}
            </Text>
          </View>
        )}
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label} (${count})` : label}
      accessibilityState={{ selected: open }}
      onPress={toggleKnowledgeCard}
      className={`size-11 items-center justify-center rounded-full active:scale-97 ${open ? 'bg-primary' : 'bg-surface'}`}
      style={open ? undefined : { borderWidth: 1, borderColor: colors['card-ring'] }}
    >
      <Animated.View style={shine}>
        {/* Nothing learned: its outline in the button's ink. */}
        <GemIcon size={19} fill={fill ?? 'empty'} ink={open ? colors['primary-foreground'] : colors.text} />
      </Animated.View>
      {count > 0 && (
        <View
          className="absolute h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1"
          style={{ top: -2, end: -4, borderWidth: 2, borderColor: colors.bg }}
        >
          <Text className="font-body-semibold text-[10px] leading-3 text-white" style={{ fontVariant: ['tabular-nums'] }}>
            {count.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en')}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
