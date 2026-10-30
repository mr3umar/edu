import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { LearningProgress } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { formatDay, parseLocalDate, weekdayInitial } from '@edu-ai/core/lib/learningNames';
import { useCountUp } from '../../hooks/useCountUp';

const COPY = {
  ar: {
    thisWeek: 'تعلّمت هذا الأسبوع',
    more: (n: number) => `+${n} عن الأسبوع الماضي`,
    less: (n: number) => `أقل بـ${n} من الأسبوع الماضي`,
    same: 'مثل الأسبوع الماضي',
    streak: (n: number) => `سلسلة ${n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : `${n} ${n <= 10 ? 'أيام' : 'يوماً'}`}`,
    noStreak: 'تعلّم شيئاً اليوم لتبدأ سلسلة أيامك',
    best: (n: number) => `الأفضل: ${n}`,
    activeDay: 'تعلّمت شيئاً',
    idleDay: 'لم تتعلّم شيئاً',
  },
  en: {
    thisWeek: 'This week you learned',
    more: (n: number) => `+${n} vs last week`,
    less: (n: number) => `${n} fewer than last week`,
    same: 'Same as last week',
    streak: (n: number) => (n === 1 ? '1-day streak' : `${n}-day streak`),
    noStreak: 'Learn something today to start a streak',
    best: (n: number) => `Best: ${n}`,
    activeDay: 'learned something',
    idleDay: 'nothing learned',
  },
} as const;

// This week (the hero tile, on the accent's tint as the web's "accent card":
// the one coloured card on home): learned this week as the display number,
// how it compares with the week before, the streak and a mark per day (teal
// when something was learned that day).
// `onPress`: home's opens the learning page on this week.
// Memoised (home re-rendered every section with any change, a book list
// refresh every 4s while one processes included).
// `fill`: as tall as its row (a tablet's, beside the companion's banner).
export const WeekTile = memo(function WeekTile({ progress, lang, onPress, fill = false }: { progress: LearningProgress; lang: AppLang; onPress?: () => void; fill?: boolean }) {
  const t = COPY[lang];
  const { learned, previous } = progress.week;
  const counted = useCountUp(learned);
  const diff = learned - previous;
  const { current, best, days } = progress.streak;
  const today = new Date().toDateString();

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className={`gap-4 rounded-2xl bg-accent-tint p-4.5 active:scale-[0.99] ${fill ? 'flex-1 justify-between' : ''}`}
    >
      <View>
        <Text className="font-body text-[13px] text-text-muted">{t.thisWeek}</Text>
        <Text
          className="font-title-medium text-[80px] leading-[80px] tracking-tighter text-text"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {counted}
        </Text>
        <Text className="font-body text-[13px] text-text-muted">{diff > 0 ? t.more(diff) : diff < 0 ? t.less(-diff) : t.same}</Text>
      </View>

      <View className="gap-2.5 border-t border-black/5 pt-3.5 dark:border-white/10">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="shrink font-body-medium text-sm text-text">{current > 0 ? t.streak(current) : t.noStreak}</Text>
          {best > 0 && <Text className="font-body text-xs text-text-faint">{t.best(best)}</Text>}
        </View>
        <View className="flex-row justify-between">
          {days.map(day => {
            const isToday = parseLocalDate(day.date).toDateString() === today;
            return (
              <View
                key={day.date}
                accessible
                accessibilityLabel={`${formatDay(day.date, lang)}: ${day.active ? t.activeDay : t.idleDay}`}
                className="items-center gap-1.5"
              >
                <View className={`size-7 rounded-full ${day.active ? 'bg-live' : 'bg-white/70 dark:bg-white/10'}`} />
                <Text className={`text-[11px] ${isToday ? 'font-body-semibold text-text' : 'font-body text-text-faint'}`}>
                  {weekdayInitial(day.date, lang)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </Pressable>
  );
});
