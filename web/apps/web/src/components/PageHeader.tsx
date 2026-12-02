import { ArrowLeft } from 'lucide-react';

// A page's top bar in look H: on the page's colour (no line), its contents in
// the page's column (the profile pages' 440, `wide` the learning pages' 770,
// as home's), the back button a round on the surface (its edge a hairline
// ring), the title beside it (none: the page shows it itself, the book page);
// `action`: a round button at the end (the book page's ⋯).
export function PageHeader({ title, onBack, wide, backLabel = 'Back', action }: { title?: string; onBack: () => void; wide?: boolean; backLabel?: string; action?: React.ReactNode }) {
  return (
    <header className="shrink-0">
      <div className={`mx-auto flex h-16 w-full items-center gap-3 ${wide ? 'max-w-[834px] px-3.5 sm:px-8' : 'max-w-[440px] px-6'}`}>
        <button
          onClick={onBack}
          aria-label={backLabel}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-text shadow-[0_0_0_1px_var(--color-card-ring)] transition-transform duration-100 active:scale-97"
        >
          <ArrowLeft className="size-5 rtl:-scale-x-100" strokeWidth={2} />
        </button>
        {title && <h1 className="truncate text-[19px] font-semibold text-text">{title}</h1>}
        {action && <div className="ms-auto">{action}</div>}
      </div>
    </header>
  );
}
