import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { LearningHistory } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { formatMonth } from '@edu-ai/core/lib/learningNames';
import { LEARNING_WORDS } from '@edu-ai/core/lib/learningWords';
import { JourneyChart } from '../learning/JourneyChart';

// The journey on home (look H's HomeV2: «منذ أغسطس», the total, «رحلتك»):
// since when, everything learned as the number, the last weeks as small
// bars; it opens the learning page.
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
export const JourneyTile = memo(function JourneyTile({ history, lang }: { history: LearningHistory; lang: AppLang }) {
  const t = LEARNING_WORDS[lang];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t.journey}: ${t.totalAll(history.total)}`}
      onPress={() => router.push('/learning')}
      className="gap-2.5 rounded-xl bg-surface p-4 active:scale-[0.99]"
    >
      <Text className="font-body text-[13px] text-text-muted">{history.since ? t.sinceShort(formatMonth(history.since, lang)) : t.journey}</Text>
      <View className="flex-row items-end justify-between gap-4">
        <Text className="font-title-medium text-[44px] leading-[46px] tracking-tight text-text" style={{ fontVariant: ['tabular-nums'] }}>
          {history.total}
        </Text>
        <View className="mb-2 flex-1" style={{ maxWidth: 160 }}>
          <JourneyChart history={history} granularity="week" lang={lang} compact />
        </View>
      </View>
      <Text className="font-body-medium text-xs text-accent">{t.journey}</Text>
    </Pressable>
  );
});
