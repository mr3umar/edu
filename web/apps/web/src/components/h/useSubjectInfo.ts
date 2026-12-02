import tokens from '@edu-ai/tokens/tokens.json';
import { subjectFallbackIndex, subjectLook, useSubjects } from '@edu-ai/core/api/subjects';
import type { AppLang } from '@edu-ai/core/lang';
import { subjectName } from '@edu-ai/core/lib/learningNames';
import { useScheme } from './useScheme';

// The subjects' names and colours (core's listSubjects, in the theme shown);
// a subject it doesn't list gets a tint from the tokens by its key, so it
// keeps one everywhere (the phone's lib/subjects).
export function useSubjectInfo(lang: AppLang) {
  const subjects = useSubjects();
  const scheme = useScheme();
  return {
    name: (key: string) => subjectName(key, lang, subjects),
    tint: (key: string): { fill: string; ink: string; dot: string } => {
      const look = subjectLook(subjects, key, scheme);
      if (look) return { fill: look.tint, ink: look.ink, dot: look.color };
      const own = tokens.color.subjects[subjectFallbackIndex(key, tokens.color.subjects.length)][scheme];
      return { fill: own.tint, ink: own.ink, dot: own.tint };
    },
  };
}
