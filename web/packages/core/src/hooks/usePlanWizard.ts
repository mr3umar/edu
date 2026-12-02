import { useState } from 'react';
import { useLearnerUid } from '../api/knowledge';
import { PLAN_TITLE_MAX, cleanPlanTitle, createTarget, targetDueAt, type TargetDurationUnit } from '../api/learning';
import { useSubjects } from '../api/subjects';
import { subjectName } from '../lib/learningNames';
import { errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import { SCOPE_STEPS, useScopeSteps, type ScopeStep } from './useScopeSteps';
import { PLAN_TASKS_FREE, type PlanTasks } from '../lib/planTasks';

// The new-plan wizard (docs/plan-wizard.md), for every platform: what the
// plan covers (useScopeSteps: subject → books → one book's sections or pages
// → topics), then the plan's own options (how long). Opened from home (from
// the subject) or a book's page (at its sections); a topic's page has no
// plan option, only Practise. The apps draw the steps; what each step
// offers, what's picked, the counts and what's sent are here. Mount it
// afresh each time it opens. Saved as createTarget's scope.

export type PlanStep = ScopeStep | 'tasks' | 'plan';
// The Tasks step (lib/planTasks) sits between the scope and Your plan; an app shows it once it draws it (`withTasks`:
// the web, 2026-11-28; the phone after its rollout).
export const PLAN_STEPS: PlanStep[] = [...SCOPE_STEPS, 'tasks', 'plan'];

export type PlanEntry = { from: 'home' } | { from: 'book'; bookUid: string };

const LIMIT: Record<TargetDurationUnit, number> = { day: 90, week: 26, month: 12 };
const DAY = 24 * 60 * 60 * 1000;

export function usePlanWizard({ entry, lang, onSaved, withTasks = false }: { entry: PlanEntry; lang: AppLang; onSaved: () => void; withTasks?: boolean }) {
  const profileUid = useLearnerUid();
  const scope = useScopeSteps({ entry, lang });
  const [step, setStep] = useState<PlanStep>(scope.firstStep);
  const [firstStep] = useState(step);
  const [value, setValue] = useState(2);
  const [unit, setUnitState] = useState<TargetDurationUnit>('week');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  // What the learner does at each stop (lib/planTasks): picked here, not sent yet (the backend has no field for it;
  // it will make the tasks for every stop from it).
  const [tasks, setTasks] = useState<PlanTasks>(PLAN_TASKS_FREE);
  // Its name: suggested (the one book's title, else the subject's name) until
  // the learner types one; cleared, the suggestion again.
  const subjects = useSubjects();
  const [typedTitle, setTypedTitle] = useState<string>();
  const suggestedTitle = (scope.books.length === 1 ? scope.books[0].book.title : undefined) || subjectName(scope.subjectKey, lang, subjects);
  const title = typedTitle ?? suggestedTitle;

  // --- The plan's options ---------------------------------------------------------
  const due = targetDueAt(new Date(), value, unit);
  const days = Math.max(1, Math.ceil((due.getTime() - Date.now()) / DAY));
  const max = LIMIT[unit];
  const setUnit = (next: TargetDurationUnit) => {
    setUnitState(next);
    setValue(v => Math.min(v, LIMIT[next]));
  };

  // --- Steps ---------------------------------------------------------------------
  // Only the steps it shows count (the bar, "step n of m"): from where it
  // starts (a book's page: its sections), a skipped one left out. Steps
  // settled by where it was opened aren't shown as steps.
  const first = PLAN_STEPS.indexOf(scope.firstStep);
  const steps = PLAN_STEPS.filter(s => !scope.skipped.includes(s as ScopeStep) && PLAN_STEPS.indexOf(s) >= first && (withTasks || s !== 'tasks'));
  const at = steps.indexOf(step);
  const canNext = step === 'tasks' || (step !== 'plan' && scope.canLeave(step));
  const next = () => {
    if (canNext) setStep(steps[at + 1] ?? 'plan');
  };
  const canBack = at > 0 && PLAN_STEPS.indexOf(steps[at - 1]) >= first;
  const back = () => {
    if (canBack) setStep(steps[at - 1]);
  };
  const edit = () => setStep(scope.firstStep);
  const editTasks = () => setStep('tasks');

  // --- Saving ----------------------------------------------------------------------
  const canSave = !!profileUid && scope.scopeReady && !saving;
  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setSaveError(undefined);
    try {
      await createTarget(profileUid!, { title: cleanPlanTitle(title) ?? cleanPlanTitle(suggestedTitle), scope: scope.scope!, duration: { value, unit } });
      onSaved();
    } catch (err) {
      setSaveError(errorMessage(err, lang));
    } finally {
      setSaving(false);
    }
  };

  // Something picked or changed: closing asks first (lib/discard; the user, 2026-11-30). Not while saving (it closes
  // itself once saved).
  const dirty = !saving && (scope.picksChanged || step !== firstStep || typedTitle !== undefined || value !== 2 || unit !== 'week' || tasks !== PLAN_TASKS_FREE);

  return {
    ...scope,
    dirty,
    step, steps, at, canBack, back, canNext, next, edit, editTasks,
    // The plan
    value, less: () => setValue(v => Math.max(1, v - 1)), more: () => setValue(v => Math.min(max, v + 1)), canLess: value > 1, canMore: value < max,
    unit, setUnit, due, perDay: scope.counts.items / days,
    // Its name
    title, setTitle: (next: string) => setTypedTitle(next.slice(0, PLAN_TITLE_MAX)), suggestedTitle, titleMax: PLAN_TITLE_MAX,
    // What's done at each stop
    tasks, setTasks,
    // Saving
    canSave, saving, saveError, save,
  };
}

export type PlanWizard = ReturnType<typeof usePlanWizard>;
