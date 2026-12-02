import { useSailorColors, useSailorTheme } from '../../lib/theme';
import { sailorTypeTint } from '@edu-ai/core/lib/sailorTypeTint';
import { View } from 'react-native';
import { Text } from '../ui/text';
import type { AppLang } from '@edu-ai/core/lang';
import { itemTypeName } from '@edu-ai/core/lib/learningNames';

// A tint and ink per item type, from look H's soft set; an unknown type is
// neutral.
const TONES: Record<string, { bg: string; ink: string }> = {
  term: { bg: 'bg-subject-blue-tint', ink: 'text-subject-blue-ink' },
  concept: { bg: 'bg-warning-tint', ink: 'text-warning-ink' },
  formula: { bg: 'bg-subject-teal-tint', ink: 'text-subject-teal-ink' },
  rule: { bg: 'bg-subject-violet-tint', ink: 'text-subject-violet-ink' },
  skill: { bg: 'bg-live-tint', ink: 'text-live-ink' },
  process: { bg: 'bg-danger-tint', ink: 'text-danger-ink' },
};

export function TypeBadge({ type, lang }: { type: string; lang: AppLang }) {
  const tone = TONES[type] ?? { bg: 'bg-surface-3', ink: 'text-text-muted' };
  // The kids' theme: the world's tints (core's sailorTypeTint: what it is on the sea's tint, rules on sand, how to on
  // violet; the web's), a step larger.
  const sailor = useSailorTheme(), pairs = useSailorColors().pairs;
  if (sailor) {
    const tint = sailorTypeTint(type);
    return (
      <View className="rounded-lg px-2 py-0.5" style={{ backgroundColor: pairs[`${tint}-tint`] }}>
        <Text className="font-body-semibold text-[13px]" style={{ color: pairs[`${tint}-ink`] }}>{itemTypeName(type, lang)}</Text>
      </View>
    );
  }
  return (
    <View className={`rounded-sm px-1.5 py-0.5 ${tone.bg}`}>
      <Text className={`font-body-semibold text-11 ${tone.ink}`}>{itemTypeName(type, lang)}</Text>
    </View>
  );
}
