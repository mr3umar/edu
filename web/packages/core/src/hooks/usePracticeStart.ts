import { useState } from 'react';
import { useLearnerUid } from '../api/knowledge';
import { learnerTimeZone, practicesChanged } from '../api/learning';
import { FLASHCARDS_COUNT, QUIZ_COUNT, restartPractice, startFlashcards, startQuiz, type PracticeFocus, type PracticeKind, type PracticeScope } from '../api/practice';
import { ApiError, errorMessage } from '../api/rest/apiError';
import type { AppLang } from '../lang';
import { PRACTICE_WORDS } from '../lib/practiceWords';

// The start sheet (docs/practice.md, Start practice), for every platform: a
// quiz or cards, which items (the weakest, the learned, all) and how many;
// Start makes the session and hands its uid on (the session's screen then
// waits for it while it's prepared). A quiz focuses on the weakest by
// default; cards on all ('due' isn't in the API yet).

export const PRACTICE_COUNT_MIN = 5;
export const PRACTICE_COUNT_MAX = 50;
export const PRACTICE_COUNT_STEP = 5;
const DEFAULT_COUNT: Record<PracticeKind, number> = { quiz: QUIZ_COUNT, flashcards: FLASHCARDS_COUNT };
const DEFAULT_FOCUS: Record<PracticeKind, PracticeFocus> = { quiz: 'weak', flashcards: 'all' };

export async function startPractice(kind: PracticeKind, params: { userUid: string; scope: PracticeScope; focus?: PracticeFocus; count?: number; lang: AppLang }): Promise<string> {
  const start = kind === 'quiz' ? startQuiz : startFlashcards;
  const session = await start({ userUid: params.userUid, scope: params.scope, focus: params.focus, count: params.count, language: params.lang, timeZone: learnerTimeZone() });
  practicesChanged();
  return session.uid;
}

// Test me (an item's view): a short quiz on that one item, at once (no
// start sheet); its session's uid.
export const TEST_ME_COUNT = 3;
export function startTestMe(userUid: string, itemUid: string, lang: AppLang): Promise<string> {
  return startPractice('quiz', { userUid, scope: { knowledgeItemUids: [itemUid] }, count: TEST_ME_COUNT, lang });
}

// Do it again (an ended session's summary): the same cards or questions in
// a new session, nothing answered (the server's copy); its uid.
export async function redoPractice(uid: string, kind: PracticeKind): Promise<string> {
  const session = await restartPractice(uid, kind);
  console.log(`[practice] restarted ${uid} → ${session.uid}: ${session.status}, finishedAt ${session.finishedAt ?? '-'}`);
  practicesChanged();
  return session.uid;
}

// The error's words: NoItems and LOCKED (out of energy, or not in the
// subscription) in practice's own; others as everywhere.
export function practiceErrorText(error: unknown, lang: AppLang): string {
  const w = PRACTICE_WORDS[lang];
  if (error instanceof ApiError && error.code === 'NoItems') return w.noItems;
  if (error instanceof ApiError && error.code === 'LOCKED') return w.locked;
  return errorMessage(error, lang);
}

export function usePracticeStart({ scope, lang, initialKind = 'quiz', onStarted }: {
  scope: PracticeScope;
  lang: AppLang;
  initialKind?: PracticeKind;
  onStarted: (uid: string, kind: PracticeKind) => void;
}) {
  const userUid = useLearnerUid();
  const [kind, setKindState] = useState<PracticeKind>(initialKind);
  const [focus, setFocus] = useState<PracticeFocus>(DEFAULT_FOCUS[initialKind]);
  const [count, setCount] = useState(DEFAULT_COUNT[initialKind]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string>();

  // Another kind: its own defaults.
  const setKind = (next: PracticeKind) => {
    if (next === kind) return;
    setKindState(next);
    setFocus(DEFAULT_FOCUS[next]);
    setCount(DEFAULT_COUNT[next]);
    setError(undefined);
  };
  const step = (by: 1 | -1) => setCount(n => Math.min(PRACTICE_COUNT_MAX, Math.max(PRACTICE_COUNT_MIN, n + by * PRACTICE_COUNT_STEP)));

  const start = () => {
    if (!userUid || starting) return;
    setStarting(true);
    setError(undefined);
    startPractice(kind, { userUid, scope, focus, count, lang }).then(
      uid => {
        setStarting(false);
        onStarted(uid, kind);
      },
      (err: unknown) => {
        console.warn('[practice] start failed', err);
        setStarting(false);
        setError(practiceErrorText(err, lang));
      },
    );
  };

  return {
    kind, setKind, focus, setFocus, count,
    fewer: () => step(-1), more: () => step(1),
    canFewer: count > PRACTICE_COUNT_MIN, canMore: count < PRACTICE_COUNT_MAX,
    starting, error, start, canStart: !!userUid && !starting,
    // (changed from what it opened with: closing it then asks first, lib/discard)
    changed: kind !== initialKind || focus !== DEFAULT_FOCUS[initialKind] || count !== DEFAULT_COUNT[initialKind],
  };
}
