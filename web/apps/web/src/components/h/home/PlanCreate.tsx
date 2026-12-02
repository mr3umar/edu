import { ChevronRight } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import { PLAN_KIND_BOX, PLAN_KIND_READY, PLAN_KIND_TILE_BOX, PLAN_KINDS, SAILOR_PLAN_INK, planKindArt, type PlanKind, type PlanKindInk } from '@edu-ai/core/lib/planKinds';
import { usePlanWords } from '@edu-ai/core/lib/planWords';
import { useAppStyle } from '../../../lib/appStyle';
import { cn } from '../../../lib/utils';

// The kinds of plan to start, on home's «خططي» (core lib/planKinds; the user, 2026-11-30, the canvas's Plan tasks page,
// "Plans · create"): with no plans the three as cards (practice's start cards' size and rules), with plans one grouped
// list under them. Exam and custom open the plan wizard; daily isn't built yet (routines): shown with «قريباً», not
// tappable.

// H's drawing colours: the theme's (styles.css), so dark follows; violet only for the flag, the ticks and today.
const H_INK: PlanKindInk = {
  sheet: 'var(--color-surface)', sheetEdge: 'var(--color-surface-3)',
  route: 'var(--color-text-faint)', start: 'var(--color-border-strong)', startRing: 'var(--color-surface)', pole: 'var(--color-text)', flag: 'var(--color-accent)',
  header: 'var(--color-border-strong)', binding: 'var(--color-text-faint)', done: 'var(--color-accent-tint)', doneMark: 'var(--color-accent)',
  today: 'var(--color-accent)', todayFill: 'var(--color-surface)', empty: 'var(--color-surface-2)',
  boxOn: 'var(--color-accent-tint)', boxOnMark: 'var(--color-accent)', boxOff: 'var(--color-border-strong)', lines: 'var(--color-border-strong)',
  pencil: 'var(--color-border-strong)', pencilEnd: 'var(--color-text-faint)', pencilTip: 'var(--color-surface-3)', lead: 'var(--color-text)',
};

// Sailor: each kind on a tint of its world (sea, sand, the goal's green), as practice's start cards.
const SAILOR_TINT: Record<PlanKind, string> = {
  exam: 'sailor-start-quiz',
  daily: 'sailor-start-cards',
  custom: 'bg-[var(--sailor-week-goal-tint)] text-[var(--sailor-week-goal-ink)]',
};

function KindArt({ kind, box = PLAN_KIND_BOX }: { kind: PlanKind; box?: string }) {
  const sailor = useAppStyle() === 'sailor';
  return <svg aria-hidden viewBox={box} width="100%" height="100%" className="block" dangerouslySetInnerHTML={{ __html: planKindArt(kind, sailor ? SAILOR_PLAN_INK : H_INK) }} />;
}

// No plans yet: the three as cards in one row (the user, 2026-11-30), edge to edge, scrolling sideways where they don't
// fit (a phone: the third peeking); practice's start cards' size (136, 20% smaller than before).
export function PlanCreateCards({ lang, onCreate }: { lang: AppLang; onCreate: (kind: PlanKind) => void }) {
  const t = usePlanWords(lang);
  const sailor = useAppStyle() === 'sailor';
  return (
    <div className="-mx-3.5 flex gap-3 overflow-x-auto px-3.5 [scrollbar-width:none] sm:-mx-8 sm:px-8">
      {PLAN_KINDS.map(kind => {
        const ready = PLAN_KIND_READY[kind];
        return (
          <button
            key={kind}
            type="button"
            disabled={!ready}
            onClick={() => onCreate(kind)}
            className={cn('flex w-[136px] shrink-0 flex-col gap-2 rounded-3xl px-3 pb-3.5 pt-3 text-start transition-transform duration-100 enabled:active:scale-[0.98]', sailor ? SAILOR_TINT[kind] : 'bg-surface text-text')}
          >
            <span className={cn('block', sailor ? 'h-[80px]' : 'h-[76px] rounded-[14px] bg-surface-2 px-1 py-1.5')}><KindArt kind={kind} /></span>
            <span className="px-1 text-[15px] font-semibold">{t.kinds[kind].title}</span>
            <span className={cn('px-1 text-[13px]', !sailor && 'text-text-muted')}>{t.kinds[kind].line}</span>
            {!ready && <span className="mx-1 self-start rounded-full bg-surface px-2.5 py-0.5 text-[13px] text-text-muted shadow-[0_0_0_1px_var(--color-card-ring)]">{t.soon}</span>}
          </button>
        );
      })}
    </div>
  );
}

// With plans: the three as one grouped list under them (a white box, rows between dividers; kept to 400 wider, as the
// start cards and the week card).
export function PlanCreateList({ lang, onCreate }: { lang: AppLang; onCreate: (kind: PlanKind) => void }) {
  const t = usePlanWords(lang);
  const sailor = useAppStyle() === 'sailor';
  return (
    // (set apart from the plans above it: the 10 between blocks and 20 more, both looks; the user, 2026-11-30: 10 more
    // read as too close)
    // (each row's press edge to edge, the card clipping its corners; the line between from where the text starts: the platforms' grouped lists; the user, 2026-11-30, every look, over a little room each side)
    <div className={cn('mt-5 flex flex-col overflow-hidden rounded-3xl bg-surface sm:w-[400px]', sailor && 'shadow-[0_0_0_1px_var(--color-card-ring)]')}>
      {PLAN_KINDS.map((kind, i) => {
        const ready = PLAN_KIND_READY[kind];
        return (
          <div key={kind} className={cn('relative', i > 0 && cn("before:absolute before:end-0 before:top-0 before:h-px before:content-['']", sailor ? 'before:start-[82px] before:bg-[var(--color-card-ring)]' : 'before:start-[78px] before:bg-surface-3'))}>
            <button
              type="button"
              disabled={!ready}
              onClick={() => onCreate(kind)}
              className="flex min-h-17 w-full items-center gap-3 px-4.5 py-2.5 text-start transition-colors duration-100 enabled:active:bg-surface-2"
            >
              <span className={cn('block shrink-0', sailor ? cn('size-13 rounded-[16px] p-1', SAILOR_TINT[kind]) : 'size-12 rounded-[15px] bg-surface-2 p-1')}>
                <KindArt kind={kind} box={PLAN_KIND_TILE_BOX} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[15px] font-semibold text-text">{t.kinds[kind].title}</span>
                <span className="truncate text-[13px] text-text-muted">{t.kinds[kind].line}{!ready && ` · ${t.soon}`}</span>
              </span>
              {ready && <ChevronRight className="size-[18px] shrink-0 text-text-muted rtl:-scale-x-100" strokeWidth={2} aria-hidden="true" />}
            </button>
          </div>
        );
      })}
    </div>
  );
}
