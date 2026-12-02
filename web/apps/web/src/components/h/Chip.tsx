import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { useAppStyle } from '../../lib/appStyle';

// A chip (design-system.md: a pill, selected in ink; the phone's): a dot,
// its label and count; `small` for second-level filters.
export function Chip({ on, small = false, onClick, dot, label, count, role = 'button' }: {
  on: boolean;
  small?: boolean;
  onClick: () => void;
  dot?: string;
  label: ReactNode;
  count?: number;
  role?: 'button' | 'radio';
}) {
  return (
    <button
      type="button"
      role={role === 'radio' ? 'radio' : undefined}
      aria-checked={role === 'radio' ? on : undefined}
      aria-pressed={role === 'button' ? on : undefined}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full transition-transform duration-100 active:scale-97',
        small ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-[13.5px]',
        on ? 'bg-primary font-semibold text-primary-foreground' : cn('font-medium text-text', small ? 'bg-surface-2 hover:bg-surface-3' : 'bg-surface hover:bg-surface-2'),
      )}
    >
      {dot && <span className="size-2 rounded-full" style={{ backgroundColor: dot }} />}
      <span>{label}</span>
      {count !== undefined && <span className="tabular-nums opacity-70">{count}</span>}
    </button>
  );
}

// A segmented track (the account's appearance and language): the chosen one
// raised on the surface. Concentric corners: the track's 14, each choice's 10.
// `onPage`: on the page's colour (not a sheet or card), the track a step darker, as surface-2 is the page's own grey.
export function Segmented<T extends string>({ value, options, onChange, label, onPage = false }: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  label?: string;
  onPage?: boolean;
}) {
  // The kids' theme «البحّار» (docs/kids-theme.md): one pill, the chosen a raised white pill.
  const sailor = useAppStyle() === 'sailor';
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex gap-1 p-1', sailor ? 'rounded-full bg-surface-3' : cn('rounded-field', onPage ? 'bg-surface-3' : 'bg-surface-2'))}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 font-title transition-transform duration-100 active:scale-97',
              sailor ? 'h-11 rounded-full text-[15px]' : 'h-10 rounded-[10px] text-[13.5px]',
              selected ? cn('bg-surface font-semibold text-text', sailor ? 'shadow-[var(--sailor-shadow-sticker)]' : 'shadow-sm') : cn('text-text-muted hover:text-text', sailor ? 'font-semibold' : 'font-medium'),
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
