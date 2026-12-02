import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

// A card in place of a section's content: empty, or a failed load with
// Try again (the phone's components/ui/notice).
// `icon`: a picture beside it (the kids' theme's empty states).
export function Notice({ text, action, icon }: { text: string; action?: { label: string; onClick: () => void }; icon?: ReactNode }) {
  return (
    <div className={cn('h-notice flex rounded-xl bg-surface p-4', icon ? 'items-center gap-4' : 'flex-col items-start gap-3')}>
      {icon}
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm leading-6 text-text-muted">{text}</p>
        {action && <Button variant="tonal" onClick={action.onClick}>{action.label}</Button>}
      </div>
    </div>
  );
}
