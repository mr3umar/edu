import type { ReactNode } from 'react';
import type { AppLang } from '@edu-ai/core/lang';
import type { ScopeStep, ScopeSteps } from '@edu-ai/core/hooks/useScopeSteps';
import { scopeFooter as footerOf } from '@edu-ai/core/lib/scopeLines';
import { GemIcon } from '../GemIcon';

export { scopeTitle } from '@edu-ai/core/lib/scopeLines';

// What's picked so far, under a scope step (core's words; the topics' count
// after the knowledge icon).
export function scopeFooter(wiz: ScopeSteps, step: ScopeStep, lang: AppLang, subjectName: (key: string) => string): ReactNode {
  const footer = footerOf(wiz, step, lang, subjectName);
  if (!footer) return null;
  return footer.gem ? <><GemIcon size={14} /> {footer.text}</> : footer.text;
}
