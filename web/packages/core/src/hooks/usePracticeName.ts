import { useCallback, useMemo } from 'react';
import { useTargets } from '../api/learning';
import type { PracticeSession } from '../api/practice';
import { useSubjects } from '../api/subjects';
import type { AppLang } from '../lang';
import { subjectName } from '../lib/learningNames';
import { planTitle } from '../lib/planWords';
import { practiceWhat } from '../lib/practiceList';

// A session's name for lists (home's, all practice): its plan's book title,
// else its subject's name, else a few items, else everything (practiceWhat).
export function usePracticeName(lang: AppLang): (session: PracticeSession) => string {
  const targets = useTargets();
  const subjects = useSubjects();
  const planTitles = useMemo(() => new Map((targets.data ?? []).map(target => [target.uid, planTitle(target, lang) || undefined])), [targets.data, lang]);
  return useCallback(
    (session: PracticeSession) => practiceWhat(session.scope, { plan: uid => planTitles.get(uid), subject: key => subjectName(key, lang, subjects) }, lang),
    [planTitles, subjects, lang],
  );
}
