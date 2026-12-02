import type { ReactNode } from 'react';
import { useAppStyle } from '../../lib/appStyle';
import { cn } from '../../lib/utils';

// A home section's title (19/600), 32 above it (36 from 640: sections
// apart, each title near its own cards), a line under it if given
// (`subtitle`, 13 muted); `action` at its end (the phone's
// components/ui/section-header).
export function SectionHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: string; action?: ReactNode }) {
  // The kids' theme: titles a step larger (20).
  const sailor = useAppStyle() === 'sailor';
  return (
    <div className="flex items-center justify-between gap-3 px-1 pt-8 sm:pt-9">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className={cn('font-semibold text-text', sailor ? 'text-[20px]' : 'text-[19px]')}>{title}</h2>
        {subtitle && <p className="text-[13px] leading-5 text-text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
