import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useLoadingPlaceholder } from '@edu-ai/core/lib/useLoadingPlaceholder';
import { cn } from '../../lib/utils';

// Look H's buttons (docs/design-system.md, Components; the phone's
// components/ui/button): primary (ink), secondary (surface with a 1px edge),
// tonal (surface-2), link (accent text); danger for a destructive choice.
// Press: a 0.97 scale and a slight tint, never a ring; hover a tint only
// where there's a pointer (Tailwind's hover: is @media (hover: hover)).
export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'link' | 'danger';

const BOX: Record<ButtonVariant, string> = {
  primary: 'h-13 rounded-button bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:opacity-90',
  secondary: 'h-13 rounded-button border border-border bg-surface px-5 text-[15px] font-medium text-text hover:bg-surface-2',
  tonal: 'h-13 rounded-button bg-surface-2 px-5 text-[15px] font-medium text-text hover:bg-surface-3',
  link: 'min-h-11 px-2 text-[14px] font-medium text-accent hover:underline',
  danger: 'h-13 rounded-button bg-danger px-5 text-[15px] font-semibold text-white hover:opacity-90',
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  // Busy: it can't be pressed again, and a spinner shows if it takes a while
  // (not straight away, then kept up a moment: useLoadingPlaceholder).
  loading?: boolean;
  children: ReactNode;
}>(function Button({ variant = 'primary', loading = false, disabled, className, children, type = 'button', ...props }, ref) {
  const spinner = useLoadingPlaceholder(loading) !== 'hidden';
  const inactive = disabled || loading;
  return (
    <button
      ref={ref}
      type={type}
      disabled={inactive}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap transition-[transform,opacity,background-color] duration-100 active:scale-97 disabled:pointer-events-none',
        BOX[variant],
        disabled && 'opacity-45',
        className,
      )}
      {...props}
    >
      {spinner && <Spinner />}
      {children}
    </button>
  );
});

// A small turning ring in the text's colour.
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden className={cn('inline-block size-4 animate-spin rounded-full border-2 border-current border-e-transparent opacity-80', className)} />;
}
