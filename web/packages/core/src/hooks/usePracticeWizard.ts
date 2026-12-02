import { useState } from 'react';
import type { PracticeKind, PracticeScope } from '../api/practice';
import { useSubjects } from '../api/subjects';
import type { AppLang } from '../lang';
import { subjectName, topicLabel } from '../lib/learningNames';
import { usePracticeStart } from './usePracticeStart';
import { SCOPE_STEPS, useScopeSteps, type ScopeEntry, type ScopeStep } from './useScopeSteps';

// The practice wizard (docs/plan-wizard.md), for every platform: first the
// type (a quiz or cards), then what it covers as a new plan's
// (useScopeSteps), then the session's options (which items, how many: the
// start sheet's, usePracticeStart); Start makes the session. Opened from
// home or all practice (the subject), a subject's page (its books), a book
// (its sections), a topic (straight to the options after the type, that
// topic picked; Edit opens the book's sections), or with its scope already
// given (a plan: `targetUid`; a subject's topic: type, then options). Mount
// it afresh each time it opens.

export type PracticeStep = 'kind' | ScopeStep | 'options';
export const PRACTICE_STEPS: PracticeStep[] = ['kind', ...SCOPE_STEPS, 'options'];

export type PracticeEntry = (ScopeEntry | { from: 'scope'; scope: PracticeScope; what: string }) & { kind?: PracticeKind };

export function usePracticeWizard({ entry, lang, onStarted }: {
  entry: PracticeEntry;
  lang: AppLang;
  onStarted: (uid: string, kind: PracticeKind, what: string) => void;
}) {
  const fixed = entry.from === 'scope' ? entry : undefined;
  const scope = useScopeSteps({ entry: fixed ? { from: 'home' } : (entry as ScopeEntry), lang, enabled: !fixed });
  const subjects = useSubjects();
  // The type given where it was opened (the panel's + menu: Flashcards,
  // Quiz): not asked again.
  const kindGiven = !!entry.kind;
  const [editing, setEditing] = useState(false);
  // A topic's page skips the scope until Edit opens it.
  const skipScope = !!fixed || (entry.from === 'topic' && !editing);
  const [step, setStep] = useState<PracticeStep>(() => (!kindGiven ? 'kind' : skipScope ? 'options' : scope.firstStep));
  const [firstStep] = useState(step);

  // Its name (the session's title): given, else the one topic, else the one
  // book, else the subject.
  const what = fixed?.what
    ?? (scope.oneTopic ? topicLabel(scope.oneTopic, lang) : undefined)
    ?? (scope.books.length === 1 ? scope.books[0].book.title : undefined)
    ?? subjectName(scope.subjectKey, lang, subjects);
  const practiceScope: PracticeScope = fixed?.scope ?? scope.scope ?? {};
  const form = usePracticeStart({
    scope: practiceScope,
    lang,
    initialKind: entry.kind,
    onStarted: (uid, kind) => onStarted(uid, kind, what),
  });

  // --- Steps ---------------------------------------------------------------------
  // Only the steps it shows count (the bar, "step n of m"): the type (not
  // when given), the
  // scope's from where it starts (none from a topic, an island or a plan),
  // a skipped one left out, the options. Steps already settled by where it
  // was opened aren't shown as steps.
  const firstScope = SCOPE_STEPS.indexOf(scope.firstStep);
  const counted: PracticeStep[] = (skipScope
    ? ['kind', 'options'] as PracticeStep[]
    : PRACTICE_STEPS.filter(s => s === 'kind' || s === 'options' || (!scope.skipped.includes(s as ScopeStep) && SCOPE_STEPS.indexOf(s as ScopeStep) >= firstScope)))
    .filter(s => !(kindGiven && s === 'kind'));
  // Where Next and Back go: the same steps.
  const route = counted;
  const at = counted.indexOf(step);
  const here = route.indexOf(step);
  const canNext = step === 'kind' || (step !== 'options' && scope.canLeave(step as ScopeStep));
  const next = () => {
    if (canNext) setStep(route[here + 1] ?? 'options');
  };
  const canBack = here > 0;
  const back = () => {
    if (canBack) setStep(route[here - 1]);
  };
  // The scope again, from where it starts (a topic's page: its book's sections).
  const canEdit = !fixed;
  const edit = () => {
    if (!canEdit) return;
    setEditing(true);
    setStep(scope.firstStep);
  };

  return {
    ...scope,
    loading: scope.loading, fixedScope: !!fixed,
    step, steps: counted, at, canBack, back, canNext, next, canEdit, edit,
    what,
    // The type and the session's options, and Start.
    form,
    canStart: form.canStart && (!!fixed || scope.scopeReady),
    // Something picked or changed: closing asks first (lib/discard; the user, 2026-11-30). Not while starting (it closes
    // itself into the session).
    dirty: !form.starting && (scope.picksChanged || step !== firstStep || editing || form.changed),
  };
}

export type PracticeWizard = ReturnType<typeof usePracticeWizard>;
