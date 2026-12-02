import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '../ui/text';
import type { LevelCounts } from '@edu-ai/core/api/bookDetails';
import type { KnowledgeLevel } from '@edu-ai/core/api/knowledgeItem';
import type { AppLang } from '@edu-ai/core/lang';
import { BOOK_WORDS } from '@edu-ai/core/lib/bookWords';
import { LEVEL_NAMES } from '@edu-ai/core/lib/learningNames';
import { useSailorColors, useSailorTheme, useThemeColors } from '../../lib/theme';
import { GemIcon } from '../learning/GemIcon';

// What's learned (the web's LearnedPanel, the canvas's HeaderB): the gem,
// the learned count large, "learned of N", a topic's average level or
// `action` at the end; then one bar split by level (mastered to not
// started, the accent's shades) and a legend of the counts.
const SEGMENTS: { key: keyof LevelCounts; tone: (c: ReturnType<typeof useThemeColors>) => { backgroundColor: string; opacity?: number } }[] = [
  { key: 'high', tone: c => ({ backgroundColor: c.accent }) },
  { key: 'medium', tone: c => ({ backgroundColor: c['accent-fill'], opacity: 0.65 }) },
  { key: 'low', tone: c => ({ backgroundColor: c['accent-fill'], opacity: 0.3 }) },
  { key: 'none', tone: c => ({ backgroundColor: c['surface-3'] }) },
];

export function LearnedPanel({ counts, lang, level, action }: {
  counts: LevelCounts;
  lang: AppLang;
  // A topic's average level (undefined: none shown, a book has none).
  level?: KnowledgeLevel | null;
  // At the end of the top row instead (the book page: a link to its items).
  action?: ReactNode;
}) {
  const t = BOOK_WORDS[lang];
  const colors = useThemeColors();
  // The kids' theme (docs/kids-theme.md, The book page): the panel on the sea's tint, its bar by level in the sea's
  // shades (tokens' sailor.levels), rounder.
  const sailor = useSailorTheme(), sc = useSailorColors();
  const tone = (key: keyof LevelCounts) => sailor ? { backgroundColor: sc.levels[key] } : SEGMENTS.find(seg => seg.key === key)!.tone(colors);
  const total = counts.high + counts.medium + counts.low + counts.none;
  const learned = counts.high + counts.medium;
  if (!total) return null;
  return (
    <View className={`gap-2.5 px-4 py-3.5 ${sailor ? 'rounded-[20px]' : 'rounded-[22px] bg-surface-2'}`} style={sailor ? { backgroundColor: sc.pairs['sea-tint'] } : undefined}>
      <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <View className="flex-row items-center gap-2">
          <GemIcon size={sailor ? 24 : 22} />
          <Text className="font-title text-[28px] leading-8 text-text" style={{ fontVariant: ['tabular-nums'] }}>{learned}</Text>
          <Text className="font-body text-sm text-text-muted">{t.learnedOfShort(total)}</Text>
        </View>
        {action}
        {level !== undefined && (
          <Text className="font-body text-[13px] text-text-muted">
            {t.averageLevel}: <Text className="font-body-semibold text-text">{LEVEL_NAMES[level ?? 'none'][lang]}</Text>
          </Text>
        )}
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={SEGMENTS.map(seg => `${LEVEL_NAMES[seg.key][lang]} ${counts[seg.key]}`).join('، ')}
        className={`flex-row overflow-hidden rounded-full ${sailor ? 'h-3 gap-[3px]' : 'h-2.5 gap-0.5'}`}
      >
        {SEGMENTS.filter(seg => counts[seg.key] > 0).map(seg => (
          <View key={seg.key} className={`h-full ${sailor ? 'rounded-full' : ''}`} style={[{ flexGrow: counts[seg.key] }, tone(seg.key)]} />
        ))}
      </View>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden className="flex-row flex-wrap gap-x-4 gap-y-1.5">
        {SEGMENTS.map(seg => (
          <View key={seg.key} className="flex-row items-center gap-1.5">
            <View className="size-2.5 rounded-[3px]" style={tone(seg.key)} />
            <Text className={`font-body text-text-muted ${sailor ? 'text-[13px]' : 'text-12h'}`}>
              {LEVEL_NAMES[seg.key][lang]} <Text className="font-body-semibold text-text" style={{ fontVariant: ['tabular-nums'] }}>{counts[seg.key]}</Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// "12/40": learned of all (the web's Fraction).
export function Fraction({ value, total }: { value: number | string; total: number }) {
  return (
    <Text className="font-body text-[13px]" style={{ fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>
      <Text className="font-body-semibold text-text">{value}</Text>
      <Text className="text-text-faint">/{total}</Text>
    </Text>
  );
}
