import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleHelp, Layers, Minus, Plus } from 'lucide-react';
import type { PracticeFocus, PracticeKind } from '@edu-ai/core/api/practice';
import type { GemFill } from '@edu-ai/core/api/bookDetails';
import type { AppLang } from '@edu-ai/core/lang';
import { SCOPE_STEPS, type ScopeStep } from '@edu-ai/core/hooks/useScopeSteps';
import { usePracticeWizard, type PracticeEntry, type PracticeWizard as Wizard } from '@edu-ai/core/hooks/usePracticeWizard';
import { PLAN_WIZARD_WORDS } from '@edu-ai/core/lib/planWizardWords';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import { practiceOptionsLine } from '@edu-ai/core/lib/scopeLines';
import { useDocumentLang } from '../../../lib/useDocumentLang';
import { cn } from '../../../lib/utils';
import { Button } from '../Button';
import { Segmented } from '../Chip';
import { GemIcon } from '../GemIcon';
import { Sheet } from '../Sheet';
import { useSubjectInfo } from '../useSubjectInfo';
import { Ask, ScopeCard, ScopeStepView, ScopeSummary, StepButton, Tick, WizardFrame } from '../scope/ScopeSteps';
import { useSailor, useStepperClass, useWizardButtonClass } from '../scope/wizardStyle';
import { SailorIcon } from '../../sailor/SailorIcon';
import { scopeFooter, scopeTitle } from '../scope/scopeLines';
import { closePracticeStart, practicePath, useOpenedPractice } from './practiceStart';

const KINDS: PracticeKind[] = ['quiz', 'flashcards'];
const FOCUSES: PracticeFocus[] = ['weak', 'learned', 'all'];
const FOCUS_GEM: Partial<Record<PracticeFocus, GemFill>> = { weak: 'half', learned: 'full' };

// The practice wizard (docs/plan-wizard.md, docs/practice.md): the wizards'
// frame (scope/ScopeSteps) in H's sheet, first the type (a quiz or cards, as
// the start sheet's tiles), then the scope's steps as a new plan's, then the
// session's options (which items, how many) and Start; the session's page
// takes over. A failure (nothing to practise, out of energy) shows on the
// last step. Mounted once (App), opened by openPracticeStart; what's offered
// and done is core's (usePracticeWizard).
export function PracticeStartHost() {
  const opened = useOpenedPractice();
  // The last one kept while the sheet animates closed; a new one starts afresh.
  const [shown, setShown] = useState(opened);
  if (opened && opened !== shown) setShown(opened);
  const [dirty, setDirty] = useState(false);
  return (
    // (something picked: closing asks first, core's lib/discard)
    <Sheet open={!!opened} onOpenChange={open => { if (!open) { setDirty(false); closePracticeStart(); } }} confirmClose={!!opened && dirty} className="sm:w-[min(600px,calc(100vw-64px))]">
      {shown && <WizardBody key={JSON.stringify(shown)} entry={shown} onDirty={setDirty} />}
    </Sheet>
  );
}

function WizardBody({ entry, onDirty }: { entry: PracticeEntry; onDirty: (dirty: boolean) => void }) {
  const lang = useDocumentLang();
  const t = PLAN_WIZARD_WORDS[lang];
  const pw = PRACTICE_WORDS[lang];
  const navigate = useNavigate();
  const info = useSubjectInfo(lang);
  const wiz = usePracticeWizard({
    entry,
    lang,
    onStarted: (uid, kind, what) => {
      closePracticeStart();
      navigate(practicePath(uid, what, kind));
    },
  });
  const { form } = wiz;
  useEffect(() => onDirty(wiz.dirty), [wiz.dirty, onDirty]);
  const buttonClass = useWizardButtonClass();
  const scopeStep = wiz.step === 'kind' || wiz.step === 'options' ? undefined : (wiz.step as ScopeStep);
  // The bar: only the steps it shows (none for what was settled by where it
  // was opened); a skipped scope step (sections, with several books) still
  // drawn, hatched, in its place.
  const scopeShown = SCOPE_STEPS.filter(step => wiz.steps.includes(step) || (wiz.skipped.includes(step) && SCOPE_STEPS.indexOf(step) >= SCOPE_STEPS.indexOf(wiz.firstStep)));
  const groups = [
    { label: t.kindPart, steps: ['kind'] },
    ...(scopeShown.length ? [{ label: t.scopePart, steps: scopeShown }] : []),
    { label: t.practicePart, steps: ['options'] },
  ];
  const title = scopeStep ? scopeTitle(wiz, scopeStep, lang) : t.practiceStepTitle[wiz.step as 'kind' | 'options'];
  const footer = wiz.step === 'kind'
    ? pw.kinds[form.kind].name
    : scopeStep
      ? scopeFooter(wiz, scopeStep, lang, info.name)
      : practiceOptionsLine(form, lang);

  return (
    <WizardFrame
      lang={lang}
      stepLine={t.practiceStepOf(wiz.at + 1, wiz.steps.length)}
      title={title}
      canBack={wiz.canBack}
      onBack={wiz.back}
      groups={groups}
      current={wiz.step}
      skipped={wiz.skipped}
      // The type needs nothing loaded; the scope's steps wait for the books.
      loading={wiz.step !== 'kind' && wiz.loading}
      error={wiz.step !== 'kind' && !wiz.fixedScope && !!wiz.error && !wiz.subjectRows.length}
      onRetry={wiz.reload}
      empty={wiz.step !== 'kind' && wiz.noBooks}
      footer={footer}
      action={wiz.step === 'options' ? (
        <Button className={buttonClass} disabled={!wiz.canStart} loading={form.starting} onClick={form.start}>
          {form.starting ? pw.starting : pw.start}
        </Button>
      ) : (
        <Button className={buttonClass} disabled={!wiz.canNext} onClick={wiz.next}>{t.next}</Button>
      )}
    >
      {wiz.step === 'kind' ? (
        <KindStep wiz={wiz} lang={lang} />
      ) : scopeStep ? (
        <ScopeStepView wiz={wiz} step={scopeStep} lang={lang} />
      ) : (
        <OptionsStep wiz={wiz} lang={lang} />
      )}
    </WizardFrame>
  );
}

// --- 1 · The type ----------------------------------------------------------------

function KindStep({ wiz, lang }: { wiz: Wizard; lang: AppLang }) {
  const t = PLAN_WIZARD_WORDS[lang];
  const pw = PRACTICE_WORDS[lang];
  const { form } = wiz;
  const sailor = useSailor();
  return (
    <>
      <Ask>{t.kindAsk}</Ask>
      {/* Two tiles, the chosen one on the accent's tint. */}
      <div role="radiogroup" className="grid grid-cols-2 gap-2.5">
        {KINDS.map(kind => {
          const selected = kind === form.kind;
          const Icon = kind === 'quiz' ? CircleHelp : Layers;
          if (sailor) {
            // The kids' theme: picture tiles (the quiz on the sea's tint, cards on sand); chosen, its tint, raised, a tick.
            const tint = kind === 'quiz' ? 'sailor-start-quiz' : 'sailor-start-cards';
            return (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => form.setKind(kind)}
                className={cn('relative flex flex-col items-start gap-2 rounded-3xl p-4 text-start transition-transform duration-100 active:scale-97', selected ? cn(tint, 'shadow-[var(--sailor-shadow-float)]') : 'bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)]')}
              >
                {selected && <span className="absolute end-3 top-3"><Tick state="on" ink /></span>}
                <span className={cn('flex size-21 items-center justify-center rounded-[22px]', selected ? 'bg-surface' : tint)}>
                  <SailorIcon name={kind === 'quiz' ? 'quiz' : 'cards'} size={64} />
                </span>
                <span className="text-[17px] font-semibold">{pw.kinds[kind].name}</span>
                <span className="text-[13px] leading-5 opacity-85">{pw.kinds[kind].line}</span>
              </button>
            );
          }
          return (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => form.setKind(kind)}
              className={cn('flex flex-col items-start gap-2.5 rounded-[22px] p-4 text-start transition-transform duration-100 active:scale-97', selected ? 'bg-accent-tint' : 'bg-surface-2')}
            >
              <span className="flex size-10 items-center justify-center rounded-[14px] bg-surface">
                <Icon className={cn('size-[22px]', selected ? 'text-accent' : 'text-text')} strokeWidth={2} />
              </span>
              <span className={cn('text-[16px] font-semibold', selected ? 'text-subject-violet-ink' : 'text-text')}>{pw.kinds[kind].name}</span>
              <span className={cn('text-[13px] leading-5', selected ? 'text-subject-violet-ink' : 'text-text-muted')}>{pw.kinds[kind].line}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

// --- Last · The session's options ----------------------------------------------------

function OptionsStep({ wiz, lang }: { wiz: Wizard; lang: AppLang }) {
  const pw = PRACTICE_WORDS[lang];
  const { form } = wiz;
  const sailor = useSailor();
  const stepper = useStepperClass();
  const labelClass = cn('font-semibold text-text-muted', sailor ? 'text-[15px]' : 'text-[14px]');
  return (
    <>
      {wiz.fixedScope
        ? <ScopeSummary lang={lang} tags={[wiz.what]} />
        : <ScopeCard wiz={wiz} lang={lang} onEdit={wiz.canEdit ? wiz.edit : undefined} />}

      {/* Which items. */}
      <div className="flex flex-col gap-2">
        <span className={labelClass}>{pw.focusLabel}</span>
        {/* The weakest and the learned with the knowledge gem they mean (half,
            full: as items show it); all of them mixes every state, so no icon. */}
        <Segmented
          label={pw.focusLabel}
          value={form.focus}
          onChange={form.setFocus}
          options={FOCUSES.map(focus => ({
            value: focus,
            label: FOCUS_GEM[focus] ? (
              <span className="inline-flex items-center justify-center gap-1.5"><GemIcon size={16} fill={FOCUS_GEM[focus]} />{pw.focus[focus]}</span>
            ) : pw.focus[focus],
          }))}
        />
      </div>

      {/* How many: − n +. */}
      <div className="flex items-center justify-between">
        <span className={labelClass}>{pw.countLabel[form.kind]}</span>
        <span className={stepper}>
          <StepButton label={pw.fewer} disabled={!form.canFewer} onClick={form.fewer}><Minus className="size-4" strokeWidth={2.25} /></StepButton>
          <span aria-live="polite" className="min-w-12 text-center font-title text-[22px] font-semibold tabular-nums text-text">{form.count}</span>
          <StepButton label={pw.more} disabled={!form.canMore} onClick={form.more}><Plus className="size-4" strokeWidth={2.25} /></StepButton>
        </span>
      </div>

      {!!form.error && <p aria-live="polite" className={cn('bg-warning-tint p-3.5 leading-6 text-warning-ink', sailor ? 'rounded-[18px] text-[15px]' : 'rounded-lg text-[14px]')}>{form.error}</p>}
    </>
  );
}
