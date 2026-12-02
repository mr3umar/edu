import type { ReactNode } from 'react';
import { BookOpen, Check, Layers, CircleHelp, Minus, Plus, Sparkles } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import {
  PLAN_TASK_KINDS, PLAN_TASKS_WORDS, TASK_COUNT, isFreeReading, setCompanionDepth, stepCount, toggleTask,
  type PlanTaskKind, type PlanTasks,
} from '@edu-ai/core/lib/planTasks';
import { Segmented } from '../Chip';
import { StepButton } from '../scope/ScopeSteps';
import { useSailor } from '../scope/wizardStyle';
import { cn } from '../../../lib/utils';

// The plan wizard's Tasks step (docs/plan-wizard.md; the canvas's "Plan tasks" boards): «قراءة ذاتية» on its own,
// or one or more tasks, each opening its options under it once picked. What's picked and how it changes is core's
// (lib/planTasks); this draws it, in every look (its tokens).
const ICONS: Record<PlanTaskKind, ReactNode> = {
  companion: <Sparkles className="size-[22px]" strokeWidth={2} />,
  cards: <Layers className="size-[22px]" strokeWidth={2} />,
  quiz: <CircleHelp className="size-[22px]" strokeWidth={2} />,
};

export function PlanTasksStep({ tasks, onChange, lang }: { tasks: PlanTasks; onChange: (next: PlanTasks) => void; lang: AppLang }) {
  const t = PLAN_TASKS_WORDS[lang];
  const sailor = useSailor();
  const free = isFreeReading(tasks);
  const card = cn('flex flex-col rounded-[18px] bg-surface px-3.5 py-0.5 shadow-[0_0_0_1px_var(--color-card-ring)]', sailor && 'rounded-[22px]');
  return (
    <>
      <p className={cn('leading-6 text-text-muted', sailor ? 'text-[15px]' : 'text-[14.5px]')}>{t.ask}</p>
      <div className={card} role="radiogroup" aria-label={t.free}>
        <Row
          role="radio"
          on={free}
          icon={<BookOpen className="size-[22px]" strokeWidth={2} />}
          name={t.free}
          line={t.freeLine}
          // Read on your own: every task off.
          onClick={() => onChange({})}
          control={<Radio on={free} />}
        />
      </div>
      <span className="ps-1 text-[13px] font-semibold text-text-faint">{t.orAdd}</span>
      <div className={card}>
        {PLAN_TASK_KINDS.map((kind, i) => {
          const on = tasks[kind] !== undefined;
          return (
            <div key={kind} className={cn('flex flex-col', i > 0 && 'border-t border-surface-3')}>
              <Row
                role="checkbox"
                on={on}
                icon={ICONS[kind]}
                accent={kind === 'companion'}
                name={t.names[kind]}
                line={t.lines[kind]}
                onClick={() => onChange(toggleTask(tasks, kind))}
                control={<Box on={on} />}
              />
              {on && (
                // Its options, lined up with its name (past the icon tile).
                <div className="flex flex-col gap-2 pb-4 pe-1 ps-[62px]">
                  {kind === 'companion' ? (
                    <>
                      <Segmented value={tasks.companion!} onChange={depth => onChange(setCompanionDepth(tasks, depth))} options={(['quick', 'detailed'] as const).map(d => ({ value: d, label: t.depth[d] }))} />
                      <span className="text-[13px] leading-5 text-text-faint">{t.depthLines[tasks.companion!]}</span>
                    </>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="flex-1 text-[13.5px] font-medium text-text-muted">{t.countLabel[kind]}</span>
                      <span className="flex w-48 items-center gap-1.5 rounded-2xl bg-surface-2 p-1.5">
                        <StepButton label={t.less} disabled={tasks[kind]! <= TASK_COUNT.min} onClick={() => onChange(stepCount(tasks, kind, -1))}><Minus className="size-4" strokeWidth={2.25} /></StepButton>
                        <span aria-live="polite" className="flex-1 text-center font-title text-[20px] font-semibold tabular-nums text-text">{tasks[kind]}</span>
                        <StepButton label={t.more} disabled={tasks[kind]! >= TASK_COUNT.max} onClick={() => onChange(stepCount(tasks, kind, 1))}><Plus className="size-4" strokeWidth={2.25} /></StepButton>
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Row({ role, on, icon, accent = false, name, line, onClick, control }: {
  role: 'radio' | 'checkbox'; on: boolean; icon: ReactNode; accent?: boolean; name: string; line: string; onClick: () => void; control: ReactNode;
}) {
  return (
    <button type="button" role={role} aria-checked={on} onClick={onClick} className="flex items-center gap-3.5 px-1 py-3.5 text-start transition-transform duration-100 active:scale-[0.99]">
      <span aria-hidden="true" className={cn('flex size-11 shrink-0 items-center justify-center rounded-[14px]', accent ? 'bg-accent-tint text-accent' : 'bg-surface-2 text-text-muted')}>{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15.5px] font-semibold text-text">{name}</span>
        <span className="text-[13px] leading-5 text-text-muted">{line}</span>
      </span>
      {control}
    </button>
  );
}

function Radio({ on }: { on: boolean }) {
  return on
    ? <span aria-hidden="true" className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-text"><span className="size-2 rounded-full bg-surface" /></span>
    : <span aria-hidden="true" className="size-[22px] shrink-0 rounded-full shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]" />;
}

function Box({ on }: { on: boolean }) {
  return on
    ? <span aria-hidden="true" className="flex size-[22px] shrink-0 items-center justify-center rounded-[7px] bg-text text-surface"><Check className="size-3.5" strokeWidth={3} /></span>
    : <span aria-hidden="true" className="size-[22px] shrink-0 rounded-[7px] shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]" />;
}

// On Your plan: the tasks picked, as chips (Edit goes back to Tasks).
export function PlanTasksCard({ tasks, lang, onEdit }: { tasks: PlanTasks; lang: AppLang; onEdit: () => void }) {
  const t = PLAN_TASKS_WORDS[lang];
  const sailor = useSailor();
  const free = isFreeReading(tasks);
  const kinds = PLAN_TASK_KINDS.filter(kind => tasks[kind] !== undefined);
  return (
    <div className={cn('flex flex-col gap-2 px-3.5 py-3', sailor ? 'sailor-start-cards rounded-[22px]' : 'rounded-[18px] bg-surface-2')}>
      <span className="flex min-h-8 items-center justify-between">
        <span className={cn('font-semibold', sailor ? 'text-[13px]' : 'text-[12.5px] text-text-faint')}>{t.card}</span>
        <button type="button" onClick={onEdit} className={cn('h-8 px-1 transition-opacity duration-100 active:opacity-70', sailor ? 'text-[15px] font-semibold underline underline-offset-4' : 'text-[13.5px] font-medium text-accent')}>{t.edit}</button>
      </span>
      <div className="flex flex-wrap gap-1.5">
        {free ? (
          <Chip icon={<BookOpen className="size-[15px]" strokeWidth={2} />}>{t.free}</Chip>
        ) : kinds.map(kind => (
          <Chip key={kind} icon={<span className={kind === 'companion' ? 'text-accent' : 'text-text-muted'}>{ICONS[kind]}</span>}>{t.chip(kind, tasks)}</Chip>
        ))}
      </div>
    </div>
  );
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex h-7.5 items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] text-text [&_svg]:size-[15px]">
      {icon}{children}
    </span>
  );
}
