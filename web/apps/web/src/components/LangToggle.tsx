import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/utils';
import type { AppLang } from '../lib/appLanguage';

// How long the highlight slides to the language picked, before the switch.
const SLIDE_MS = 200;

// The AR / EN switch. Picking one slides the highlight across first, then
// switches the language (which redraws the whole page in the other
// direction), so the toggle's own movement is seen through. Always AR on the
// left and EN on the right (dir="ltr"), so the two don't swap sides as the
// page's direction flips.
export function LangToggle({ lang, onChange }: { lang: AppLang; onChange: (lang: AppLang) => void }) {
  // Where the highlight is: the language picked, ahead of the switch.
  const [shown, setShown] = useState(lang);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Following the language when it changes from elsewhere.
  const [last, setLast] = useState(lang);
  if (lang !== last) {
    setLast(lang);
    setShown(lang);
  }

  useEffect(() => () => clearTimeout(pending.current), []);

  const pick = (next: AppLang) => {
    if (next === shown) return;
    setShown(next);
    clearTimeout(pending.current);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pending.current = setTimeout(() => onChange(next), reduce ? 0 : SLIDE_MS);
  };

  return (
    <div dir="ltr" className="relative flex items-center rounded-full border border-border bg-surface-2 p-0.5">
      <span
        aria-hidden="true"
        className="absolute inset-y-0.5 start-0.5 w-[calc(50%-2px)] rounded-full bg-accent-600 transition-transform ease-out motion-reduce:transition-none"
        style={{ transitionDuration: `${SLIDE_MS}ms`, transform: shown === 'en' ? 'translateX(100%)' : 'none' }}
      />
      {(['ar', 'en'] as const).map(option => (
        <button
          key={option}
          type="button"
          onClick={() => pick(option)}
          aria-pressed={shown === option}
          className={cn(
            'relative z-10 w-10 rounded-full py-1 text-xs font-semibold transition-colors',
            shown === option ? 'text-accent-foreground' : 'text-text-muted hover:text-text',
          )}
          style={{ transitionDuration: `${SLIDE_MS}ms` }}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
