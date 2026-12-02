import { useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Flag, TrendingUp } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_DEMO, demoDate, planDemoTotals, stopKind, tasksDone } from '@edu-ai/core/lib/planDemo';
import { PLAN_PATH_WORDS } from '@edu-ai/core/lib/planPathWords';
import { GemIcon } from '../GemIcon';
import { SmallSheet } from '../SmallSheet';
import { StopDetails } from './StopDetails';
import { cn } from '../../../lib/utils';

// The standard look's plan page (docs/plan-trail.md; the canvas's "Plan page · A · Milestone path, sheet version",
// 2026-11-28): the plan's name with its date line (when it ends, days left, stops done) and its pace, Continue and
// Read; «المحطات» in any order, with the tasks done and what's learned beside it; then the stops down a path (done,
// the current one, ahead, the finish line), each a card that opens its details in a small-sheet (StopDetails). The
// whole plan is core's sample (lib/planDemo) until the backend sends stops' tasks.
export function MilestonePath({ lang }: { lang: AppLang }) {
  const t = PLAN_PATH_WORDS[lang];
  const stops = PLAN_DEMO.stops;
  const totals = planDemoTotals(stops);
  const [opened, setOpened] = useState<number>();
  const Chevron = lang === 'ar' ? ChevronLeft : ChevronRight;
  return (
    <div className="mx-auto flex w-full max-w-[834px] flex-col gap-3 px-3.5 pb-28 sm:px-8">
      <PathHeader lang={lang} />
      <div className="flex items-start justify-between gap-3 px-0.5 pt-5">
        <span className="flex flex-col gap-1">
          <h2 className="font-title text-[19px] font-semibold text-text">{t.stops}</h2>
          <span className="text-[13px] text-text-faint">{t.anyOrder}</span>
        </span>
        <span className="flex flex-col items-start gap-1 text-[13px] text-text-muted tabular-nums">
          <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-done" strokeWidth={2.6} aria-hidden="true" />{t.tasksOf(totals.tasksDone, totals.tasks)}</span>
          <span className="inline-flex items-center gap-1.5"><GemIcon size={16} />{t.itemsOf(totals.learned, totals.items)}</span>
        </span>
      </div>
      <ol className="flex flex-col gap-3 pt-1">
        {stops.map((stop, i) => {
          const kind = stopKind(stops, i);
          const sub = kind === 'done' ? `${t.doneOn(demoDate(-(stop.doneDaysAgo ?? 0), lang))} · ${t.tasksOf(tasksDone(stop), stop.tasks.length)}`
            : kind === 'current' ? `${t.next} · ${t.tasksOf(tasksDone(stop), stop.tasks.length)}`
            : `${t.tasksOf(tasksDone(stop), stop.tasks.length)} · ${t.itemsOf(stop.learned, stop.items)}`;
          return (
            <li key={i} className="relative flex items-start gap-3">
              <span aria-hidden="true" className={cn('absolute bottom-[-12px] start-[15px] top-[34px] w-0.5 rounded-full', kind === 'done' ? 'bg-done' : 'bg-surface-3')} />
              <Node kind={kind} />
              <button
                type="button"
                onClick={() => setOpened(i)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-[24px] bg-surface px-4 py-3.5 text-start transition-transform duration-100 active:scale-[0.99]"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn('font-title font-semibold text-text', kind === 'current' ? 'text-[19px]' : 'text-[15.5px]')}>{stop.name[lang]}</span>
                  <span className={cn('text-[12.5px] tabular-nums', kind === 'done' ? 'text-done-ink' : kind === 'current' ? 'text-live-ink' : 'text-text-muted')}>{sub}</span>
                </span>
                <Chevron className="size-[18px] shrink-0 text-text-faint" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </li>
          );
        })}
        <li className="relative flex items-start gap-3">
          <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-text text-surface"><Flag className="size-4" strokeWidth={2.2} /></span>
          <span className="flex flex-col gap-0.5 pt-1">
            <span className="text-[15px] font-semibold text-text">{t.finish}</span>
            <span className="text-[12.5px] text-text-muted">{t.finishWhen(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays)}</span>
          </span>
        </li>
      </ol>
      <SmallSheet open={opened !== undefined} onOpenChange={open => { if (!open) setOpened(undefined); }} lang={lang}>
        {opened !== undefined && <StopDetails stops={stops} index={opened} lang={lang} sailor={false} />}
      </SmallSheet>
    </div>
  );
}

function Node({ kind }: { kind: 'done' | 'current' | 'ahead' }) {
  if (kind === 'done') return <span aria-hidden="true" className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-done text-white"><Check className="size-[18px]" strokeWidth={2.8} /></span>;
  if (kind === 'current') return <span aria-hidden="true" className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-surface shadow-[inset_0_0_0_3px_var(--color-live)]"><span className="size-3 rounded-full bg-live" /></span>;
  return <span aria-hidden="true" className="relative size-8 shrink-0 rounded-full bg-surface shadow-[inset_0_0_0_2px_var(--color-border-strong)]" />;
}

// The plan's name, its subject and status, the date line and the pace (no Continue / Read buttons and no sample-data
// line: the user, 2026-11-29, every look). Sailor 2 (`sailor`): compact (the user, 2026-11-29): Sailor's 20 title, the
// date and the pace on one line, tighter gaps; nothing else taken out.
export function PathHeader({ lang, sailor = false }: { lang: AppLang; sailor?: boolean }) {
  const t = PLAN_PATH_WORDS[lang];
  const totals = planDemoTotals();
  const date = <span className="flex items-center gap-1.5 text-[13.5px] text-text-muted tabular-nums"><CalendarDays className="size-[15px] shrink-0" strokeWidth={2} aria-hidden="true" />{t.endsLine(demoDate(PLAN_DEMO.dueInDays, lang), PLAN_DEMO.dueInDays, totals.stopsDone, totals.stops)}</span>;
  const pace = <span className={cn('flex items-center gap-1.5 text-[13.5px] font-medium', sailor ? 'text-[var(--sailor-sea-ink)]' : 'text-live-ink')}><TrendingUp className="size-[15px] shrink-0" strokeWidth={2.2} aria-hidden="true" />{t.ahead(PLAN_DEMO.aheadDays)}</span>;
  return (
    <section className="flex flex-col gap-3">
      <div className={cn('flex flex-col px-0.5', sailor ? 'gap-1' : 'gap-2')}>
        <span className="flex gap-1.5">
          <span className={cn('rounded-full px-2.5 py-0.5 text-[13px] font-medium', sailor ? 'bg-[var(--sailor-sea-tint)] text-[var(--sailor-sea-ink)]' : 'bg-accent-tint text-accent')}>{PLAN_DEMO.subject[lang]}</span>
          <span className="rounded-full bg-live-tint px-2.5 py-0.5 text-[13px] font-medium text-live-ink">{lang === 'ar' ? 'في الموعد' : 'On track'}</span>
        </span>
        <h1 className={cn('font-title font-semibold text-text', sailor ? 'text-[20px] leading-tight' : 'text-[26px] leading-snug')}>{PLAN_DEMO.title[lang]}</h1>
        {sailor ? <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{date}{pace}</span> : <>{date}{pace}</>}
      </div>
    </section>
  );
}
