import type { ReactNode } from 'react';

// Look H's field (the phone's components/ui/field): 48 tall on the surface's
// second tone, the field's corners (14), a hairline edge; typing in it, a
// neutral cue (its edge a step stronger, its fill the surface), never the
// accent (CLAUDE.md, Design Rules).
export const fieldClass =
  'h-12 w-full rounded-field border border-border bg-surface-2 px-3.5 text-[15px] text-text placeholder:text-text-faint outline-none transition-colors duration-150 focus:border-border-strong focus:bg-surface disabled:opacity-60';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="px-1 text-[13px] font-medium text-text-muted">{label}</span>
      {children}
    </label>
  );
}
