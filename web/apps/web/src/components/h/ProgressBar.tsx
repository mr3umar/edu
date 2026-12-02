import { cn } from '../../lib/utils';

// A thin bar on its track; `fill` is the fill's colour class (the phone's).
export function ProgressBar({ percent, fill = 'bg-live', label }: { percent: number; fill?: string; label?: string }) {
  const value = Math.min(Math.max(percent, 0), 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-1.5 overflow-hidden rounded-full bg-surface-3">
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-[var(--ease-enter)]', fill)} style={{ width: `${value}%` }} />
    </div>
  );
}
