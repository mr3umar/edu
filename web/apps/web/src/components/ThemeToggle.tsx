import { READER_WORDS } from '@edu-ai/core/lib/readerWords';
import { Moon, Sun } from 'lucide-react';
import { resolveAppTheme, setAppTheme, useAppTheme } from '../lib/appTheme';

// A quick switch between light and dark (for the reader's header, where the
// profile menu's full choice isn't at hand). It sets the theme explicitly, so
// it stops following the device until "System" is picked again in the menu.
export function ThemeToggle({ isEnglish }: { isEnglish: boolean }) {
  const resolved = resolveAppTheme(useAppTheme());
  const next = resolved === 'dark' ? 'light' : 'dark';
  const w = READER_WORDS[isEnglish ? 'en' : 'ar'];
  const label = next === 'light' ? w.light : w.dark;
  const Icon = next === 'light' ? Sun : Moon;

  return (
    <button
      onClick={() => setAppTheme(next)}
      aria-label={label}
      title={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)] transition-transform duration-100 active:scale-97"
    >
      <Icon className="size-5" strokeWidth={2} />
    </button>
  );
}
