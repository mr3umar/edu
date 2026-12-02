import { useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, Clock, Minus, Plus } from 'lucide-react';
import type { AppLang } from '@edu-ai/core/lang';
import { SCOPE_STEPS, type ScopeStep } from '@edu-ai/core/hooks/useScopeSteps';
import { usePlanWizard, type PlanEntry, type PlanWizard as Wizard } from '@edu-ai/core/hooks/usePlanWizard';
import { PLAN_WORDS } from '@edu-ai/core/lib/planWords';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { formatTargetDate } from '@edu-ai/core/lib/targetLabels';
import { Button } from '../Button';
import { Field, fieldClass } from '../Field';
import { textDirection } from '@edu-ai/core/lib/textDirection';
import { Segmented } from '../Chip';
import { Sheet } from '../Sheet';
import { useSubjectInfo } from '../useSubjectInfo';
import { ScopeCard, ScopeStepView, StepButton, WizardFrame } from '../scope/ScopeSteps';
import { useSailor, useStepperClass, useWizardButtonClass } from '../scope/wizardStyle';
import { PlanCardStrip } from './PlanCardStrip';
import { GemIcon } from '../GemIcon';
import { cn } from '../../../lib/utils';
import { PLAN_TASKS_WORDS } from '@edu-ai/core/lib/planTasks';
import { PlanTasksCard, PlanTasksStep } from './PlanTasksStep';
import { scopeFooter, scopeTitle } from '../scope/scopeLines';

// The new-plan wizard (docs/plan-wizard.md; the canvas's PlanScope* boards):
// H's sheet, a little wider, the wizards' frame (scope/ScopeSteps) with the
// scope's four steps, then the plan's own (how long, the date, the pace).
// What each step offers and does is core's (usePlanWizard); this draws it.
// Mounted afresh each time it opens.
export function PlanWizard({ open, entry, lang, onClose }: { open: boolean; entry: PlanEntry; lang: AppLang; onClose: () => void }) {
  // (something picked: closing asks first, core's lib/discard)
  const [dirty, setDirty] = useState(false);
  return (
    <Sheet open={open} onOpenChange={next => { if (!next) { setDirty(false); onClose(); } }} confirmClose={open && dirty} className="sm:w-[min(600px,calc(100vw-64px))]" lang={lang}>
      {open && <WizardBody entry={entry} lang={lang} onClose={onClose} onDirty={setDirty} />}
    </Sheet>
  );
}

function WizardBody({ entry, lang, onClose, onDirty }: { entry: PlanEntry; lang: AppLang; onClose: () => void; onDirty: (dirty: boolean) => void }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const wiz = usePlanWizard({ entry, lang, onSaved: onClose, withTasks: true });
  useEffect(() => onDirty(wiz.dirty), [wiz.dirty, onDirty]);
  const buttonClass = useWizardButtonClass();
  const info = useSubjectInfo(lang);
  const scopeStep = wiz.step === 'plan' || wiz.step === 'tasks' ? undefined : (wiz.step as ScopeStep);
  return (
    <WizardFrame
      lang={lang}
      stepLine={t.stepOf(wiz.at + 1, wiz.steps.length)}
      title={scopeStep ? scopeTitle(wiz, scopeStep, lang) : t.stepTitle[wiz.step]}
      canBack={wiz.canBack}
      onBack={wiz.back}
      // The bar: only the steps it shows (none for what was settled by where
      // it was opened); a skipped one (sections, with several books) hatched.
      groups={[
        { label: t.scopePart, steps: SCOPE_STEPS.filter(s => wiz.steps.includes(s) || (wiz.skipped.includes(s) && SCOPE_STEPS.indexOf(s) >= SCOPE_STEPS.indexOf(wiz.firstStep))) },
        { label: t.planPart, steps: ['tasks', 'plan'] },
      ]}
      current={wiz.step}
      skipped={wiz.skipped}
      loading={wiz.loading}
      error={!!wiz.error && !wiz.subjectRows.length}
      onRetry={wiz.reload}
      empty={wiz.noBooks}
      footer={scopeStep ? scopeFooter(wiz, scopeStep, lang, info.name) : wiz.step === 'tasks' ? PLAN_TASKS_WORDS[lang].footer(wiz.tasks) : t.durationUntil(p.duration(wiz.value, wiz.unit), formatTargetDate(wiz.due, lang))}
      action={wiz.step === 'plan' ? (
        <Button className={buttonClass} disabled={!wiz.canSave} loading={wiz.saving} onClick={() => void wiz.save()}>
          {wiz.saving ? p.creating : p.create}
        </Button>
      ) : (
        <Button className={buttonClass} disabled={!wiz.canNext} onClick={wiz.next}>{t.next}</Button>
      )}
    >
      {scopeStep ? <ScopeStepView wiz={wiz} step={scopeStep} lang={lang} />
        : wiz.step === 'tasks' ? <PlanTasksStep tasks={wiz.tasks} onChange={wiz.setTasks} lang={lang} />
        : <PlanOptions wiz={wiz} lang={lang} />}
    </WizardFrame>
  );
}

// --- 6 · The plan (5 · Tasks: PlanTasksStep) --------------------------------------------------------------

function PlanOptions({ wiz, lang }: { wiz: Wizard; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const p = PLAN_WORDS[lang];
  const sailor = useSailor();
  const stepper = useStepperClass();
  const due = formatTargetDate(wiz.due, lang);
  const name = wiz.title.trim() || wiz.suggestedTitle;
  return (
    <>
      {sailor && (
        // The kids' theme (the canvas's "Sailor · plan wizard: your plan"):
        // the plan's own card as it will look, its name as typed.
        <div aria-hidden="true" className="relative h-[132px] shrink-0 overflow-hidden rounded-3xl sailor-plan-card">
          <PlanCardStrip fill uid={`new-${wiz.subjectKey ?? ''}`} percent={0} color="var(--color-live)" label="" />
          <span className="sailor-plan-words absolute inset-x-4 top-3 flex flex-col gap-0.5">
            <span dir={textDirection(name)} className="line-clamp-1 text-[17px] font-semibold">{name}</span>
            <span className="sailor-plan-details flex items-center gap-1.5 text-[13px] font-medium">
              {wiz.counts.items > 0 && <><GemIcon size={14} />{t.itemsCount(wiz.counts.items)} ·</>}
              {t.durationUntil(p.duration(wiz.value, wiz.unit), due)}
            </span>
          </span>
        </div>
      )}
      {/* Its name: the suggestion filled in (the book's title, else the
          subject's), the learner's own once typed; empty, the suggestion. */}
      <Field label={p.nameLabel}>
        <input
          value={wiz.title}
          onChange={e => wiz.setTitle(e.target.value)}
          placeholder={wiz.suggestedTitle}
          maxLength={wiz.titleMax}
          dir={textDirection(wiz.title || wiz.suggestedTitle)}
          className={fieldClass}
        />
      </Field>

      <ScopeCard wiz={wiz} lang={lang} onEdit={wiz.edit} />
      <PlanTasksCard tasks={wiz.tasks} lang={lang} onEdit={wiz.editTasks} />

      <div className="flex flex-col gap-2">
        <span className={cn('font-semibold text-text-muted', sailor ? 'text-[15px]' : 'text-[14px]')}>{t.howLong}</span>
        <div className="flex flex-wrap items-stretch gap-2.5">
          <span className={stepper}>
            <StepButton label={p.less} disabled={!wiz.canLess} onClick={wiz.less}><Minus className="size-4" strokeWidth={2.25} /></StepButton>
            <span aria-live="polite" className="min-w-12 text-center font-title text-[22px] font-semibold tabular-nums text-text">{wiz.value}</span>
            <StepButton label={p.more} disabled={!wiz.canMore} onClick={wiz.more}><Plus className="size-4" strokeWidth={2.25} /></StepButton>
          </span>
          <div className="min-w-48 flex-1 self-end">
            <Segmented label={p.unit} value={wiz.unit} onChange={wiz.setUnit} options={(['day', 'week', 'month'] as const).map(u => ({ value: u, label: p.units[u] }))} />
          </div>
        </div>
      </div>

      {sailor ? (
        // The kids' theme: each line with its small tile (the date on sand, the pace on the sea's tint).
        <div className="flex flex-col gap-2 text-[15px] text-text">
          <span className="flex items-center gap-2.5"><span className="sailor-start-cards flex size-9 items-center justify-center rounded-[12px]"><CalendarDays className="size-[18px]" strokeWidth={2} aria-hidden="true" /></span>{t.endsOn(due)}</span>
          {wiz.counts.items > 0 && <span className="flex items-center gap-2.5"><span className="sailor-start-quiz flex size-9 items-center justify-center rounded-[12px]"><Clock className="size-[18px]" strokeWidth={2} aria-hidden="true" /></span>{t.perDay(wiz.perDay)}</span>}
        </div>
      ) : (
        <div className="flex flex-col gap-2 text-[14px] text-text-muted">
          <span className="flex items-center gap-2"><CalendarDays className="size-4" strokeWidth={2} aria-hidden="true" /> {t.endsOn(due)}</span>
          {wiz.counts.items > 0 && <span className="flex items-center gap-2"><Clock className="size-4" strokeWidth={2} aria-hidden="true" /> {t.perDay(wiz.perDay)}</span>}
        </div>
      )}
      {wiz.saveError && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-tint px-3 py-2.5 text-[13px] text-danger-ink">
          <AlertCircle className="mt-px size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          {p.createError}: {wiz.saveError}
        </p>
      )}
    </>
  );
}

