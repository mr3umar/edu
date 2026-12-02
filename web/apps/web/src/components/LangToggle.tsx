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
    <div dir="ltr" className="relative flex items-center rounded-full bg-surface-2 p-1">
      <span
        aria-hidden="true"
        className="absolute inset-y-1 start-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-sm transition-transform ease-[var(--ease-enter)] motion-reduce:transition-none"
        style={{ transitionDuration: `${SLIDE_MS}ms`, transform: shown === 'en' ? 'translateX(100%)' : 'none' }}
      />
      {(['ar', 'en'] as const).map(option => (
        <button
          key={option}
          type="button"
          onClick={() => pick(option)}
          aria-pressed={shown === option}
          className={cn(
            'relative z-10 h-8 w-11 rounded-full text-xs transition-colors',
            shown === option ? 'font-semibold text-text' : 'font-medium text-text-muted hover:text-text',
          )}
          style={{ transitionDuration: `${SLIDE_MS}ms` }}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
