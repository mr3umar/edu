import { View } from 'react-native';
import { Text } from './ui/text';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { UserBalance } from '@edu-ai/core/api/balance';
import type { AppLang } from '@edu-ai/core/lang';
import { BALANCE_LOW_PERCENT, BALANCE_WORDS, weeklyLeft } from '@edu-ai/core/lib/balanceWords';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { Notice } from './ui/notice';
import { ProgressBar } from './ui/progress-bar';
import { Skeleton } from './ui/loaded';

// The energy balance (docs/profiles.md, See my energy balance) as its sheet
// shows it: what's left of this week's, large, its bar (orange once low),
// how much was used. Loading: a placeholder after a moment; an error with
// Try again. More details will go under it.
export function BalanceView({ balance, error, loading, retry, lang }: {
  balance: UserBalance | undefined;
  error: unknown;
  loading: boolean;
  retry: () => void;
  lang: AppLang;
}) {
  const t = BALANCE_WORDS[lang];
  const placeholder = useLoadingPlaceholder(loading && !balance);
  if (balance) {
    const left = weeklyLeft(balance.weeklyUsagePercent);
    const low = left <= BALANCE_LOW_PERCENT;
    return (
      <View className="gap-3 rounded-xl bg-surface-2 p-4.5">
        <Text className="font-body-medium text-[13px] text-text-muted">{t.thisWeek}</Text>
        <Text accessibilityLiveRegion="polite" className={`font-title-medium text-[34px] leading-10 ${low ? 'text-warning-ink' : 'text-text'}`} style={{ fontVariant: ['tabular-nums'] }}>
          {t.left(left)}
        </Text>
        <ProgressBar percent={left} fill={low ? 'bg-warning' : 'bg-live'} label={t.left(left)} />
        <Text className="font-body text-[13px] leading-5 text-text-muted">
          {low ? t.low : t.used(Math.round(Math.min(100, Math.max(0, balance.weeklyUsagePercent))))}
        </Text>
      </View>
    );
  }
  if (error && !loading) return <Notice text={errorMessage(error, lang)} action={{ label: t.retry, onPress: retry }} />;
  return (
    <View className="gap-3 rounded-xl bg-surface-2 p-4.5" style={{ opacity: placeholder === 'shown' ? 1 : 0 }}>
      <Skeleton className="h-4 w-1/4 rounded-md bg-surface-3" />
      <Skeleton className="h-10 w-1/2 rounded-md bg-surface-3" />
      <Skeleton className="h-1.5 rounded-full bg-surface-3" />
      <Skeleton className="h-4 w-11/12 rounded-md bg-surface-3" />
    </View>
  );
}
