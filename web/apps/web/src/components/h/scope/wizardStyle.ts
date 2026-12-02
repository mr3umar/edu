import { useAppStyle } from '../../../lib/appStyle';
import { cn } from '../../../lib/utils';

// The wizards' kids' theme «البحّار» helpers (docs/kids-theme.md; the
// canvas's "Sailor · practice and plan wizards"; used by scope/ScopeSteps,
// practice/PracticeWizard, plan/PlanWizard).
export const useSailor = () => useAppStyle() === 'sailor';
export const RING = 'shadow-[0_0_0_1px_var(--color-card-ring)]';
// The wizards' main button (Next, Start, Create).
export function useWizardButtonClass(): string {
  return useSailor() ? 'h-14 min-w-[150px] rounded-[18px] px-5.5 text-[17px] font-semibold' : 'min-w-45';
}
// A stepper's box (− n +).
export function useStepperClass(): string {
  return useSailor() ? cn('flex items-center gap-1.5 rounded-full bg-surface p-1.5', RING) : 'flex items-center gap-1.5 rounded-2xl bg-surface-2 p-1.5';
}

