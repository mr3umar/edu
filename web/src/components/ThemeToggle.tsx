import { Moon, Sun } from 'lucide-react';
import { resolveAppTheme, setAppTheme, useAppTheme } from '../lib/appTheme';

// A quick switch between light and dark (for the reader's header, where the
// profile menu's full choice isn't at hand). It sets the theme explicitly, so
// it stops following the device until "System" is picked again in the menu.
export function ThemeToggle({ isEnglish }: { isEnglish: boolean }) {
  const resolved = resolveAppTheme(useAppTheme());
  const next = resolved === 'dark' ? 'light' : 'dark';
  const label = next === 'light'
    ? (isEnglish ? 'Light mode' : 'الوضع الفاتح')
    : (isEnglish ? 'Dark mode' : 'الوضع الداكن');
  const Icon = next === 'light' ? Sun : Moon;

  return (
    <button
      onClick={() => setAppTheme(next)}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-text focus-visible:outline-none"
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
    </button>
  );
}
