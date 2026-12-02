import { useState, type ReactNode } from 'react';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { cn } from '../../lib/utils';

// A section that loads without flicker (CLAUDE.md; design-system.md, Waiting
// and status; the phone's components/ui/loaded): nothing for the first
// 150ms (a quick load goes straight to the content), then the placeholder,
// kept up at least 300ms and faded out; content after a placeholder fades in
// once.
export function Loaded({ loading, placeholder, children }: { loading: boolean; placeholder: ReactNode; children: ReactNode }) {
  const phase = useLoadingPlaceholder(loading);
  // Once a placeholder showed, the content fades in after it (noted as it
  // shows, while rendering).
  const [afterPlaceholder, setAfterPlaceholder] = useState(false);
  if (phase === 'shown' && !afterPlaceholder) setAfterPlaceholder(true);
  if (phase !== 'hidden') {
    return <div className={cn('transition-opacity duration-150', phase === 'leaving' && 'opacity-0')}>{placeholder}</div>;
  }
  if (loading) return null;
  return afterPlaceholder ? <div className="animate-[h-fade-in_220ms_var(--ease-enter)]">{children}</div> : <>{children}</>;
}

// A placeholder block: the shape of what's coming, empty.
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('rounded-2xl bg-surface', className)} />;
}
