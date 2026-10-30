import { ArrowLeft } from 'lucide-react';

// The bar across the top (its background and line full width), its contents
// in the same column as the page's body (the profile pages': 440px, 24px
// in), so the back arrow lines up with the cards under it. `wide`: the
// learning page's column (48rem).
export function PageHeader({ title, onBack, wide }: { title: string; onBack: () => void; wide?: boolean }) {
  return (
    <header className="flex h-16 shrink-0 items-center border-b border-border bg-surface">
      <div className={`mx-auto flex w-full items-center gap-4 px-6 ${wide ? 'max-w-3xl' : 'max-w-[440px]'}`}>
      <button
        onClick={onBack}
        aria-label="Back"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-text rtl:-scale-x-100"
      >
        <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
      </button>
      <p className="truncate text-[15px] font-semibold text-text">{title}</p>
      </div>
    </header>
  );
}
