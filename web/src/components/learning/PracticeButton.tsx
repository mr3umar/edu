import { Dumbbell } from 'lucide-react';
import type { AppLang } from '../../lib/appLanguage';
import { showMessage } from '../ui/message-dialog';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

const COPY = {
  en: {
    practice: 'Practice',
    label: (what: string) => `Practice: ${what}`,
    soonTitle: 'Practice is coming soon',
    soonText: 'Flashcards and quick questions on what you learned will be here, to keep it fresh.',
    ok: 'OK',
  },
  ar: {
    practice: 'تدرّب',
    label: (what: string) => `تدرّب: ${what}`,
    soonTitle: 'التدريب قريباً',
    soonText: 'ستجد هنا بطاقات وأسئلة سريعة على ما تعلّمته، لتبقى معلوماتك حاضرة.',
    ok: 'حسناً',
  },
} as const;

// Practice what's in a scope (a subject, a topic, a target): a placeholder
// for now, in the places it will live (the subject's header, a topic's
// header, the target sheet). It says practice is coming. To implement: start
// a practice session for the scope (flashcards or quick questions) instead of
// the message; `what` names the scope for screen readers.
export function PracticeButton({
  lang,
  what,
  size = 'sm',
  className,
}: {
  lang: AppLang;
  what: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const t = COPY[lang];
  return (
    <Button
      variant="secondary"
      size={size}
      className={cn('shrink-0', className)}
      aria-label={t.label(what)}
      onClick={event => {
        // Inside a card that opens on tap: practise, don't open it too.
        event.stopPropagation();
        void showMessage({ tone: 'info', title: t.soonTitle, description: t.soonText, actions: [{ id: 'ok', label: t.ok }] });
      }}
    >
      <Dumbbell className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
      {t.practice}
    </Button>
  );
}
