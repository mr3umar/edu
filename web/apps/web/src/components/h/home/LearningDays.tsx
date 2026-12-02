import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { LearningProgress } from '@edu-ai/core/api/learning';
import type { AppLang } from '@edu-ai/core/lang';
import { useHomeWords } from '@edu-ai/core/lib/homeWords';
import { WEEK_GOAL, learningDays, useWeekCelebration } from '@edu-ai/core/lib/learningDays';
import { formatDay, weekdayInitial } from '@edu-ai/core/lib/learningNames';
import { cn } from '../../../lib/utils';
import { useAppStyle, useAppStylePicked } from '../../../lib/appStyle';
import { sailorV2Hero } from '../../../lib/sailorV2Archive';
import { useScheme } from '../useScheme';
import { LEARNING_TOTALS_WORDS, useLearningTotals } from '@edu-ai/core/lib/learningTotals';
import { GemIcon } from '../GemIcon';

// Home's learning days (the user's call, 2026-10-31; the phone's
// components/home/LearningDays): this week's days learned against a light
// goal of 3, no streak. Laid out as the kids' theme's boards in both looks
// (H since 2026-11-25): the title with one line under it (the count, then
// encouragement until the goal, praise once there), the goal's tag beside;
// a mark a day (today's letter underlined, the days to come faint); this
// week's learned count at the foot (core's useLearningTotals: dummy until
// the backend's). Reaching the goal celebrates once a week (core's
// useWeekCelebration): the tag and the line rise in, the learned days pop
// one after another. Opens the learning page on this week.
// What's shown and when: core's lib/learningDays.
// `link`: home's opens the learning page; the learning page's own isn't a link.
// H: a white card, a round mark a day (learned the live teal with a check,
// missed on surface-2, the days to come dashed). The kids' theme «البحّار»
// (docs/kids-theme.md): the sunrise (the night sky in dark mode) behind, a
// star a day (the learned gold), the goal's tag green, a few gold sparks
// round today's star as it celebrates.
const STAR = 'M20 3.5l4.9 10 11 1.6-8 7.8 1.9 10.9L20 28.6l-9.8 5.2 1.9-10.9-8-7.8 11-1.6z';
const TILTS = [-8, 6, -4, 8, -6, 4, -2];
const SPARKS = [[-18, -16, 1], [18, -14, 0.8], [-20, 12, 0.7], [20, 14, 0.9]] as const;

export function LearningDays({ progress, lang, className, link = true }: { progress: LearningProgress; lang: AppLang; className?: string; link?: boolean }) {
  const t = useHomeWords(lang);
  // this week's learned items at the foot (core's useLearningTotals: dummy until the backend's)
  const totals = useLearningTotals(), tw = LEARNING_TOTALS_WORDS[lang];
  const sailor = useAppStyle() === 'sailor';
  // Sailor 2 by day with the N hero: the white sticker (styles.css .sailor-week-n).
  const picked = useAppStylePicked();
  const heroPick = sailorV2Hero.use() ?? 'n';
  const scheme = useScheme();
  const nWeek = sailor && picked === 'sailorV2' && heroPick === 'n' && scheme !== 'dark';
  const week = learningDays(progress);
  const celebrating = useWeekCelebration(week.weekStart, week.reached);
  let learned = 0;
  // One layout for both looks (Sailor's boards; H's since 2026-11-25, the canvas's "Home hero · H"): the title with
  // one line under it, the goal's tag beside; a mark a day; this week's learned count at the foot. Only the look differs.
  // Sailor's spacing refined (the user, 2026-11-29: then "the height is high"): tighter rows, smaller stars, the days'
  // marks close to their initials.
  const box = cn('flex flex-col justify-center rounded-3xl', sailor ? 'gap-3 px-4 py-3.5' : 'gap-3.5 p-4', sailor ? cn('sailor-week text-[var(--sailor-week-ink)]', nWeek && 'sailor-week-n') : 'bg-surface text-text', link && 'transition-transform duration-100 active:scale-[0.99]', celebrating && 'h-days-celebrate', celebrating && sailor && 'sailor-week-celebrate', className);
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className={cn('flex min-w-0 flex-col', sailor ? 'gap-1' : 'gap-0.5')}>
          <span className={cn('text-[17px] font-semibold', !sailor && 'font-title')}>{t.daysTitle}</span>
          <span className={cn('h-days-line text-[13px]', sailor ? 'text-[var(--sailor-week-muted)]' : 'text-text-muted')}>
            {week.count === 0 ? t.noneYet : `${week.count} ${t.dayUnit(week.count)} · `}
            {week.count > 0 && week.reached ? (week.beyond ? t.beyondGoal : t.goalReached) : week.learnedToday ? t.todayKeepGoing(week.left) : t.keepGoing(week.left, WEEK_GOAL)}
          </span>
        </span>
        {week.reached && (
          <span className={cn('h-days-tag inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold', sailor ? 'bg-[var(--sailor-week-goal-tint)] text-[var(--sailor-week-goal-ink)]' : 'bg-live-tint text-live-ink')}>
            <Check className="size-3.5" strokeWidth={2.6} aria-hidden />
            {t.goalTag}
          </span>
        )}
      </span>
      <span className="grid grid-cols-7 gap-1">
        {week.days.map((day, i) => {
          const delay = day.state === 'learned' ? learned++ * 120 : 0;
          const on = day.state === 'learned';
          const later = day.state === 'later';
          return (
            <span key={day.date} role="img" aria-label={`${formatDay(day.date, lang)}: ${on ? t.activeDay : t.idleDay}`} className={cn('relative flex flex-col items-center', sailor ? 'gap-1' : 'gap-1.5')}>
              {sailor ? (
                <>
                  <svg aria-hidden width="34" height="34" viewBox="0 0 40 40" className={cn(on && 'sailor-star-on', later && 'opacity-45')}
                    style={{ ['--r' as string]: `${TILTS[i % 7]}deg`, transform: `rotate(${TILTS[i % 7]}deg)`, ...(celebrating && on ? { animationDelay: `${delay}ms` } : {}) }}>
                    <path d={STAR} fill={on ? 'var(--sailor-sun)' : 'var(--sailor-week-star-off)'} stroke={on ? 'var(--sailor-week-star-edge)' : 'var(--sailor-week-star-off-edge)'} strokeWidth="3" strokeLinejoin="round" />
                  </svg>
                  {celebrating && on && day.today && (
                    <svg aria-hidden width="60" height="60" viewBox="-36 -36 72 72" className="sailor-sparks pointer-events-none absolute start-1/2 top-[17px] -ms-[30px] -mt-[30px]" style={{ animationDelay: `${delay + 260}ms` }}>
                      {SPARKS.map(([x, y, k]) => (
                        <path key={`${x}${y}`} d="M0 -7c.6 3.4 2.6 5.4 6 6-3.4.6-5.4 2.6-6 6-.6-3.4-2.6-5.4-6-6 3.4-.6 5.4-2.6 6-6z" fill="var(--sailor-sun)" transform={`translate(${x} ${y}) scale(${k})`} />
                      ))}
                    </svg>
                  )}
                </>
              ) : (
                // H: a round mark, learned in the live teal with a check, missed on surface-2, the days to come dashed.
                <svg aria-hidden width="34" height="34" viewBox="0 0 34 34" className={cn(on && 'h-days-on')} style={celebrating && on ? { animationDelay: `${delay}ms` } : undefined}>
                  {on ? (
                    <>
                      <circle cx="17" cy="17" r="16" fill="var(--color-live)" />
                      <path d="M10.5 17.5l4.2 4.2 8-8.4" fill="none" stroke="var(--color-primary-foreground)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  ) : later ? (
                    <circle cx="17" cy="17" r="15.25" fill="none" stroke="var(--color-text-faint)" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 4" />
                  ) : (
                    <circle cx="17" cy="17" r="15.25" fill="var(--color-surface-2)" stroke="var(--color-border)" strokeWidth="1.5" />
                  )}
                </svg>
              )}
              <span className={cn('text-[13px]', day.today ? cn('font-semibold text-current', !sailor && 'underline decoration-2 underline-offset-4') : sailor ? 'text-[var(--sailor-week-faint)]' : 'text-text-faint', later && 'opacity-55')}>{weekdayInitial(day.date, lang)}</span>
            </span>
          );
        })}
      </span>
      {!!totals?.learnedThisWeek && (
        <span aria-label={tw.thisWeekLabel(totals.learnedThisWeek)} className={cn('flex items-center gap-2 rounded-2xl px-3 text-[14px]', sailor ? 'sailor-week-learned py-2' : 'bg-surface-2 py-2.5 text-text')}>
          <b aria-hidden className={cn('text-[17px] font-semibold tabular-nums', !sailor && 'font-title')} dir="ltr">+{totals.learnedThisWeek}</b>
          <GemIcon size={18} />
          <span aria-hidden className={cn(!sailor && 'text-text-muted')}>{tw.thisWeek(totals.learnedThisWeek)}</span>
        </span>
      )}
    </>
  );
  return link ? <Link to={`/learning?period=${encodeURIComponent(week.weekStart)}`} className={box}>{content}</Link> : <div className={box}>{content}</div>;
}

