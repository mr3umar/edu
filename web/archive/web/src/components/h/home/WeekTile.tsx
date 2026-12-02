import type { LearningProgress } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { HOME_WORDS } from '@edu-ai/core/lib/homeWords';
import { formatDay, parseLocalDate, weekdayInitial } from '@edu-ai/core/lib/learningNames';
import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import { useCountUp } from '../useCountUp';

// This week (home's one coloured card, on the accent's tint): learned this
// week as the display number (counting up), against last week, the streak
// and a mark per day (teal when something was learned). Opens the learning
// page on this week (`link`; the learning page's own isn't a link). The
// phone's components/home/WeekTile.
export function WeekTile({ progress, lang, className, link = true }: { progress: LearningProgress; lang: AppLang; className?: string; link?: boolean }) {
  const t = HOME_WORDS[lang];
  const { learned, previous, start } = progress.week;
  const counted = useCountUp(learned);
  const diff = learned - previous;
  const { current, best, days } = progress.streak;
  const today = new Date().toDateString();
  const box = cn('flex flex-col gap-4 rounded-2xl bg-accent-tint p-4.5 sm:p-5.5', link && 'transition-transform duration-100 active:scale-[0.99]', className);
  const content = (
    <>
      <span className="flex flex-col">
        <span className="text-[13px] text-text-muted">{t.thisWeek}</span>
        <span className="font-title text-[80px] font-medium leading-[80px] tracking-tighter text-text tabular-nums">{counted}</span>
        <span className="text-[13px] text-text-muted">{diff > 0 ? t.more(diff) : diff < 0 ? t.less(-diff) : t.same}</span>
      </span>
      <span className="mt-auto flex flex-col gap-2.5 border-t border-black/5 pt-3.5 dark:border-white/10">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-medium text-text">{current > 0 ? t.streak(current) : t.noStreak}</span>
          {best > 0 && <span className="text-xs text-text-faint">{t.best(best)}</span>}
        </span>
        <span className="flex justify-between">
          {days.map(day => {
            const isToday = parseLocalDate(day.date).toDateString() === today;
            return (
              <span key={day.date} className="flex flex-col items-center gap-1.5" aria-label={`${formatDay(day.date, lang)}: ${day.active ? t.activeDay : t.idleDay}`} role="img">
                <span className={cn('size-7 rounded-full', day.active ? 'bg-live' : 'bg-white/70 dark:bg-white/10')} />
                <span className={cn('text-[11px]', isToday ? 'font-semibold text-text' : 'text-text-faint')}>{weekdayInitial(day.date, lang)}</span>
              </span>
            );
          })}
        </span>
      </span>
    </>
  );
  return link ? <Link to={`/learning?period=${encodeURIComponent(start)}`} className={box}>{content}</Link> : <div className={box}>{content}</div>;
}
