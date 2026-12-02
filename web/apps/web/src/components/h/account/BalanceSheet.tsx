import * as Dialog from '@radix-ui/react-dialog';
import { BatteryMedium } from 'lucide-react';
import { useUserBalance } from '@edu-ai/core/api/balance';
import { errorMessage } from '@edu-ai/core/api/rest/apiError';
import type { AppLang } from '@edu-ai/core/lang';
import { BALANCE_LOW_PERCENT, BALANCE_WORDS, weeklyLeft } from '@edu-ai/core/lib/balanceWords';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { cn } from '../../../lib/utils';
import { Notice } from '../Notice';
import { ProgressBar } from '../ProgressBar';
import { Sheet } from '../Sheet';

// The energy balance's sheet (docs/profiles.md, See my energy balance; the
// phone's app/balance.tsx), from the account sheet's row: shared by the
// account and its profiles, loaded as it opens (core's useUserBalance):
// what's left of this week's, large, its bar (orange at 20% or less), what
// was used. More details will go under it.
export function BalanceSheet({ open, onOpenChange, lang }: { open: boolean; onOpenChange: (open: boolean) => void; lang: AppLang }) {
  const t = BALANCE_WORDS[lang];
  const { balance, error, loading, retry } = useUserBalance(open);
  const placeholder = useLoadingPlaceholder(loading && !balance);
  const left = balance ? weeklyLeft(balance.weeklyUsagePercent) : undefined;
  const low = left !== undefined && left <= BALANCE_LOW_PERCENT;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <div className="flex flex-col gap-4.5 px-5 pb-6 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-full bg-surface-2 text-text"><BatteryMedium className="size-5" strokeWidth={2} /></span>
          <Dialog.Title className="text-[22px] font-semibold leading-8 text-text">{t.balance}</Dialog.Title>
        </div>
        {balance && left !== undefined ? (
          <div className="flex flex-col gap-3 rounded-xl bg-surface-2 p-4.5">
            <span className="text-[13px] font-medium text-text-muted">{t.thisWeek}</span>
            <span aria-live="polite" className={cn('font-title text-[34px] font-medium leading-10 tabular-nums', low ? 'text-warning-ink' : 'text-text')}>{t.left(left)}</span>
            <ProgressBar percent={left} fill={low ? 'bg-warning' : 'bg-live'} label={t.left(left)} />
            <span className="text-[13px] leading-5 text-text-muted">{low ? t.low : t.used(Math.round(Math.min(100, Math.max(0, balance.weeklyUsagePercent))))}</span>
          </div>
        ) : error && !loading ? (
          <Notice text={errorMessage(error, lang)} action={{ label: t.retry, onClick: retry }} />
        ) : (
          <div className={cn('flex flex-col gap-3 rounded-xl bg-surface-2 p-4.5 transition-opacity', placeholder === 'shown' ? 'opacity-100' : 'opacity-0')}>
            <span className="h-4 w-1/4 rounded-md bg-surface-3" />
            <span className="h-10 w-1/2 rounded-md bg-surface-3" />
            <span className="h-1.5 rounded-full bg-surface-3" />
            <span className="h-4 w-11/12 rounded-md bg-surface-3" />
          </div>
        )}
      </div>
    </Sheet>
  );
}
