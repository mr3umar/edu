import { Flame, TrendingDown, TrendingUp, Minus, Check } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import type { HistoryGranularity, LearningHistory, LearningProgress } from '@edu-ai/core/api/learning';
import { formatDay, formatMonth, weekdayInitial } from '../../lib/learningLabels';
import { journeyBars } from '@edu-ai/core/hooks/useLearningPage';
import { cn } from '../../lib/utils';

const COPY = {
  en: {
    thisWeek: 'This week you learned',
    items: (n: number) => (n === 1 ? 'item' : 'items'),
    more: (n: number) => `+${n} vs last week`,
    less: (n: number) => `${n} fewer than last week`,
    same: 'Same as last week',
    streak: (n: number) => (n === 1 ? '1-day streak' : `${n}-day streak`),
    noStreak: 'Learn something today to start a streak',
    best: (n: number) => `Best: ${n}`,
    learnedOn: (day: string, n: number) => `${day}: ${n} learned`,
    activeDay: 'learned something',
    idleDay: 'nothing learned',
  },
  ar: {
    thisWeek: 'تعلّمت هذا الأسبوع',
    items: (n: number) => (n === 1 ? 'عنصراً' : n === 2 ? 'عنصرين' : n <= 10 ? 'عناصر' : 'عنصراً'),
    more: (n: number) => `+${n} عن الأسبوع الماضي`,
    less: (n: number) => `أقل بـ${n} من الأسبوع الماضي`,
    same: 'مثل الأسبوع الماضي',
    streak: (n: number) => `سلسلة ${n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : `${n} ${arDays(n)}`}`,
    noStreak: 'تعلّم شيئاً اليوم لتبدأ سلسلة أيامك',
    best: (n: number) => `الأفضل: ${n}`,
    learnedOn: (day: string, n: number) => `${day}: تعلّمت ${n}`,
    activeDay: 'تعلّمت شيئاً',
    idleDay: 'لم تتعلّم شيئاً',
  },
} as const;

function arDays(n: number): string {
  if (n === 1) return 'يوم';
  if (n === 2) return 'يومان';
  if (n <= 10) return 'أيام';
  return 'يوماً';
}

// The week: what was learned, against the week before, and the streak with a
// mark per day. On the accent, the page's one strong card.
export function WeekCard({ progress, lang, className }: { progress: LearningProgress; lang: AppLang; className?: string }) {
  const t = COPY[lang];
  const { learned, previous } = progress.week;
  const diff = learned - previous;
  const { current, best, days } = progress.streak;
  const TrendIcon = diff > 0 ? TrendingUp : diff < 0 ? TrendingDown : Minus;

  return (
    <section className={cn('flex flex-col justify-between gap-5 rounded-xl bg-accent-600 p-5 text-accent-foreground shadow-e2', className)}>
      {/* The count, and under it how it compares: a short line, not a pill
          (a pill wrapped beside the number in Arabic). */}
      <div className="flex flex-col gap-1">
        <p className="text-[13px] font-semibold opacity-85">{t.thisWeek}</p>
        <p className="flex items-baseline gap-2">
          <span className="text-[44px] font-extrabold leading-none tracking-tight tabular-nums">{learned}</span>
          <span className="text-[15px] font-semibold opacity-90">{t.items(learned)}</span>
        </p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold opacity-90">
          <TrendIcon className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" strokeWidth={2.5} aria-hidden="true" />
          {diff > 0 ? t.more(diff) : diff < 0 ? t.less(-diff) : t.same}
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3 text-[13px]">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Flame className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {current > 0 ? t.streak(current) : t.noStreak}
          </span>
          {best > 0 && <span className="shrink-0 text-xs opacity-80">{t.best(best)}</span>}
        </div>
        {days.length > 0 && (
          <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
            {days.map(day => (
              <li key={day.date} className="flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full',
                    day.active ? 'bg-white text-accent-600' : 'bg-white/15',
                  )}
                >
                  {day.active && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
                  <span className="sr-only">
                    {formatDay(day.date, lang)}, {day.active ? t.activeDay : t.idleDay}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[11px] font-semibold opacity-85">{weekdayInitial(day.date, lang)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

// Learned per week or month, oldest first, the latest (or the selected one)
// in the accent. With `onSelect`, each bar is a button.
export function JourneyBars({
  history,
  granularity,
  lang,
  selected,
  onSelect,
  compact,
}: {
  history: LearningHistory;
  granularity: HistoryGranularity;
  lang: AppLang;
  selected?: string;
  onSelect?: (start: string) => void;
  compact?: boolean;
}) {
  const t = COPY[lang];
  const buckets = history.buckets;
  if (buckets.length === 0) return null;
  // Their heights and which is highlighted: core's (shared with the mobile app).
  const bars = journeyBars(buckets, selected);
  const label = (start: string) => (granularity === 'month' ? formatMonth(start, lang) : formatDay(start, lang));
  const barArea = compact ? 40 : 120;

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn('grid items-end', compact ? 'gap-1' : 'gap-2')}
        style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))`, height: barArea + (compact ? 0 : 20) }}
      >
        {bars.map(bucket => {
          const { on, empty } = bucket;
          // An empty period a faint stub (no "0" over it); a bar at most 24px
          // wide, so one busy week doesn't read as a block.
          const height = empty ? 4 : Math.max(6, Math.round(bucket.share * barArea));
          const bar = (
            <span
              className={cn(
                'block w-full max-w-6 rounded-md transition-colors duration-150',
                empty ? 'bg-surface-3' : on ? 'bg-accent-600' : 'bg-accent-100',
              )}
              style={{ height }}
            />
          );
          const count = !compact && (
            <span className={cn('mb-1 h-4 text-[11px] font-bold tabular-nums', on ? 'text-text' : 'text-text-muted')}>
              {empty ? '' : bucket.learned}
            </span>
          );
          const name = t.learnedOn(label(bucket.start), bucket.learned);
          if (!onSelect) {
            return (
              <span key={bucket.start} className="flex h-full flex-col items-center justify-end" title={compact ? undefined : name}>
                {count}
                {bar}
              </span>
            );
          }
          return (
            <button
              key={bucket.start}
              type="button"
              onClick={() => onSelect(bucket.start)}
              aria-pressed={selected === bucket.start}
              aria-label={name}
              className="group flex h-full flex-col items-center justify-end rounded-md active:scale-[0.97]"
            >
              {count}
              {bar}
            </button>
          );
        })}
      </div>
      {!compact && (
        <div className="flex justify-between text-[11px] text-text-faint">
          <span>{label(buckets[0].start)}</span>
          <span>{label(buckets[buckets.length - 1].start)}</span>
        </div>
      )}
    </div>
  );
}

// A segmented switch (Weeks / Months, …).
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 gap-0.5 rounded-xl bg-surface-2 p-[3px]">
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-8 rounded-[9px] px-3 text-xs font-semibold transition-colors duration-150',
            option.value === value ? 'bg-surface text-text shadow-e1' : 'text-text-muted hover:text-text',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
