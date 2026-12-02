import { CircleHelp } from 'lucide-react';
import type { PracticeEntry } from '@edu-ai/core/hooks/usePracticeWizard';
import { PRACTICE_WORDS } from '@edu-ai/core/lib/practiceWords';
import type { AppLang } from '../../lib/appLanguage';
import { cn } from '../../lib/utils';
import { openPracticeStart } from '../h/practice/practiceStart';

// Practise what's in a scope (a subject, a topic, a plan): opens the
// practice wizard there (components/h/practice/PracticeWizard; the phone's
// PracticeButton). `what` names the scope (screen readers). Look H's pill:
// on the surface's second tone, or on the surface over a tint (`onTint`).
// `before`: what to do first (a sheet it's in closing).
export function PracticeButton({
  lang,
  what,
  entry,
  onTint = false,
  before,
  className,
}: {
  lang: AppLang;
  what: string;
  entry: PracticeEntry;
  onTint?: boolean;
  before?: () => void;
  className?: string;
}) {
  const t = PRACTICE_WORDS[lang];
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold text-text transition-transform duration-100 active:scale-97',
        onTint ? 'bg-surface hover:bg-surface-2' : 'bg-surface-2 hover:bg-surface-3',
        className,
      )}
      aria-label={t.practiceLabel(what)}
      onClick={event => {
        // Inside a card that opens on tap: practise, don't open it too.
        event.stopPropagation();
        before?.();
        openPracticeStart(entry);
      }}
    >
      <CircleHelp className="size-[17px]" strokeWidth={2.25} aria-hidden="true" />
      {t.practice}
    </button>
  );
}
