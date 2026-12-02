import { Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import type { HistoryGranularity, LearningHistory } from '@edu-ai/core/api/learning';
import { journeyBars } from '@edu-ai/core/hooks/useLearningPage';
import type { AppLang } from '@edu-ai/core/lang';
import { formatDay, formatMonth } from '@edu-ai/core/lib/learningNames';
import { LEARNING_WORDS } from '@edu-ai/core/lib/learningWords';

// The journey (the web's JourneyBars; their heights and highlight core's):
// learned per week or month, oldest first, the latest (or the chosen one) in
// the accent, its count over it; an empty one a faint stub. With
// `onSelect`, a bar narrows the list to its period. `compact`: home's tile
// (short, no counts or dates).
export function JourneyChart({ history, granularity, lang, selected, onSelect, compact = false }: {
  history: LearningHistory;
  granularity: HistoryGranularity;
  lang: AppLang;
  selected?: string;
  onSelect?: (start: string) => void;
  compact?: boolean;
}) {
  const t = LEARNING_WORDS[lang];
  const bars = journeyBars(history.buckets, selected);
  if (bars.length === 0) return null;
  const area = compact ? 18 : 120;
  const label = (start: string) => (granularity === 'month' ? formatMonth(start, lang) : formatDay(start, lang));
  return (
    <View className="gap-2">
      <View className={`flex-row items-end ${compact ? 'gap-1' : 'gap-2'}`} style={{ height: area + (compact ? 0 : 20) }}>
        {bars.map(bar => {
          const height = bar.empty ? (compact ? 3 : 4) : Math.max(compact ? 4 : 6, Math.round(bar.share * area));
          const content = (
            <>
              {!compact && (
                <Text className={`mb-1 h-4 font-body-semibold text-11 ${bar.on ? 'text-text' : 'text-text-muted'}`} style={{ fontVariant: ['tabular-nums'] }}>
                  {bar.empty ? '' : bar.learned}
                </Text>
              )}
              <View
                className={`w-full rounded-md ${bar.empty ? 'bg-surface-3' : bar.on ? 'bg-accent-fill' : 'bg-accent-tint'}`}
                style={{ height, maxWidth: compact ? undefined : 24 }}
              />
            </>
          );
          return onSelect ? (
            <Pressable
              key={bar.start}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === bar.start }}
              accessibilityLabel={t.learnedOn(label(bar.start), bar.learned)}
              onPress={() => onSelect(bar.start)}
              className="h-full flex-1 items-center justify-end active:scale-97"
            >
              {content}
            </Pressable>
          ) : (
            <View key={bar.start} className="h-full flex-1 items-center justify-end">
              {content}
            </View>
          );
        })}
      </View>
      {!compact && (
        <View className="flex-row justify-between">
          <Text className="font-body text-11 text-text-faint">{label(bars[0].start)}</Text>
          <Text className="font-body text-11 text-text-faint">{label(bars[bars.length - 1].start)}</Text>
        </View>
      )}
    </View>
  );
}
